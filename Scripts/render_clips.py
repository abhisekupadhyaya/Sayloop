"""Render the coached and comparison lines with the pinned Kokoro ONNX files."""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort

source = Path(sys.argv[1])
script = Path(__file__).resolve()
target = script.parents[1] / "Resources/Web/Clips"
target.mkdir(exist_ok=True)
for name, expected in {
    "model.onnx": "8fbea51ea711f2af382e88c833d9e288c6dc82ce5e98421ea61c058ce21a34cb",
    "tokenizer.json": "77a02c8e164413299b4b4c403b14f8e0e1c1b727db4d46a09d6327b861060a34",
    "af_heart.bin": "d583ccff3cdca2f7fae535cb998ac07e9fcb90f09737b9a41fa2734ec44a8f0b",
    "am_michael.bin": "1d1f21dd8da39c30705cd4c75d039d265e9bc4a2a93ed09bc9e1b1225eb95ba1",
}.items():
    if hashlib.sha256((source / name).read_bytes()).hexdigest() != expected:
        raise ValueError(f"Unexpected input file {name}")

vocab = json.loads((source / "tokenizer.json").read_text())["model"]["vocab"]
opts = ort.SessionOptions()
opts.intra_op_num_threads = 3
opts.inter_op_num_threads = 1
opts.log_severity_level = 3
model = ort.InferenceSession(str(source / "model.onnx"), opts, providers=["CPUExecutionProvider"])
styles = {voice: np.fromfile(source / f"{voice}.bin", dtype="<f4").reshape(-1, 256)
          for voice in ("af_heart", "am_michael")}


def render(lesson, key, phones):
    ids = [vocab[ch] for ch in phones]
    style = styles["am_michael" if key == "prompt" else "af_heart"]
    samples = model.run(None, {
        "input_ids": np.array([[0, *ids, 0]], np.int64),
        "style": style[len(ids):len(ids) + 1],
        "speed": np.array([1.0], np.float32)
    })[0].reshape(-1)
    active = np.where(np.abs(samples) > 0.006)[0]
    samples = samples[max(0, active[0] - 2160):active[-1] + 3840]
    samples *= 0.89 / np.max(np.abs(samples))
    fade = np.linspace(0, 1, 96)
    samples[:96] *= fade
    samples[-96:] *= fade[::-1]
    wav = (lesson, key) == ("passage", "model")
    encoding = ["-ar", "16000", "-c:a", "pcm_s16le"] if wav else ["-c:a", "libmp3lame", "-b:a", "80k"]
    filename = f"{lesson}-{key}." + ("wav" if wav else "mp3")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", "24000",
                    "-ac", "1", "-i", "-", "-map_metadata", "-1", *encoding, target / filename],
                   input=samples.astype("<f4").tobytes(), check=True)


keys = ["model", "plain", "frame", "prompt", "sample", "answer0", "answer1", "answer2"]
lessons = {}
for line in script.with_name("pronunciations.txt").read_text().splitlines():
    if line.startswith("["):
        lesson = line[1:-1]
        lessons[lesson] = []
    elif line and not line.startswith("#"):
        lessons[lesson].append(line.strip())
for lesson in sorted(lessons, key=lambda name: name != "passage"):
    if len(lessons[lesson]) != (2 if lesson == "passage" else 8):
        raise ValueError(lesson)
    for key, phones in zip(keys, lessons[lesson]):
        render(lesson, key, phones)
    print(lesson, flush=True)
