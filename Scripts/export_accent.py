"""Export the pinned CommonAccent checkpoint. See Models/README.md for setup."""
import argparse
import hashlib
from pathlib import Path

import coremltools as ct
import torch
from numpy import float32
from speechbrain.lobes.features import Fbank
from speechbrain.lobes.models.ECAPA_TDNN import Classifier, ECAPA_TDNN
from torch import nn
from torch.nn import functional as F

FILES = {
    "embedding_model.ckpt": "7ffa5ac9c0ec21fd6677fa8a39b3b045f182236f5c312a8edca385dfa79e7e3c",
    "classifier.ckpt": "146a2c6cb236e387b24972797ed9aebb3b54b09b33a072bee87eb3576bd88c01",
    "accent_encoder.txt": "a74ac219335687eba66ba1a389a6e48cd83897c7efd4692f5fd36c3e04f4ef6c",
}
ROOT = Path(__file__).resolve().parents[1]


class Accent(nn.Module):
    """Accept four seconds of mono 16 kHz PCM. Return 16 cosine similarities."""

    def __init__(self, source):
        super().__init__()
        for filename, digest in FILES.items():
            if hashlib.sha256((source / filename).read_bytes()).hexdigest() != digest:
                raise ValueError(f"Unexpected checkpoint revision for {filename}")
        self.encoder = ECAPA_TDNN(
            input_size=80, activation=nn.LeakyReLU, channels=[1024] * 4 + [3072],
            kernel_sizes=[5, 3, 3, 3, 1], dilations=[1, 2, 3, 4, 1],
            attention_channels=128, lin_neurons=192,
        )
        self.classifier = Classifier(input_size=192, out_neurons=16)
        for name, layer in [("embedding_model", self.encoder), ("classifier", self.classifier)]:
            layer.load_state_dict(torch.load(source / (name + ".ckpt"), weights_only=True, map_location="cpu"))

        # Export the original SpeechBrain power spectrum without a complex FFT
        # operator. The fixed sine/cosine filters include the Hamming window.
        bank = Fbank(n_mels=80)
        basis = torch.fft.rfft(torch.eye(400), dim=0)
        dft = torch.cat([basis.real, basis.imag]) * bank.compute_STFT.window
        self.register_buffer("dft", dft[:, None, :])
        bank.compute_fbanks.log_mel = False
        self.register_buffer("filters", bank.compute_fbanks(torch.eye(201)[None])[0])

    def classify(self, features):
        centered = features - features.mean(dim=1, keepdim=True)
        return self.classifier(self.encoder(centered)).reshape(1, 16)

    def forward(self, pcm):
        spectrum = F.conv1d(pcm, self.dft, stride=160, padding=200)
        power = spectrum[:, :201, :].square() + spectrum[:, 201:, :].square()
        energy = torch.matmul(power.transpose(1, 2), self.filters)
        log = 10 * torch.log10(torch.clamp(energy, min=1e-10))
        return self.classify(torch.maximum(log, log.max() - 80))


def compress_conv(op):
    # Keep the spectral front end, statistics and cosine head in float32.
    return op.op_type == "conv" and op.weight.shape[-1] != 400


@torch.no_grad()
def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path, help="Directory with the three pinned model files")
    args = parser.parse_args()
    torch.set_num_threads(4)
    torch.manual_seed(42)
    model = Accent(args.source).eval()
    pcm = torch.randn(1, 1, 64000) * 0.05
    original = model.classify(Fbank(n_mels=80)(pcm[:, 0, :]))
    torch.testing.assert_close(model(pcm), original, atol=1e-5, rtol=1e-4)
    network = ct.convert(
        torch.jit.trace(model, pcm),
        inputs=[ct.TensorType(name="waveform", shape=pcm.shape, dtype=float32)],
        outputs=[ct.TensorType(name="similarity", dtype=float32)],
        convert_to="mlprogram", minimum_deployment_target=ct.target.macOS13,
        compute_precision=ct.transform.FP16ComputePrecision(op_selector=compress_conv),
        skip_model_load=True,
    )
    network.author = "CommonAccent contributors, converted by Sayloop Contributors"
    network.license = "MIT"
    network.short_description = "CommonAccent ECAPA-TDNN, four-second 16 kHz waveform to cosine similarities"
    network.save(str(ROOT / "Models/Accent.mlpackage"))


if __name__ == "__main__":
    main()
