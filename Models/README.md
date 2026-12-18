# Speech assets

## Accent check

Sayloop ships a Core ML conversion of the [CommonAccent ECAPA-TDNN classifier](https://huggingface.co/Jzuluaga/accent-id-commonaccent_ecapa) by Juan Pablo Zuluaga and collaborators. The upstream model card specifies the [MIT license](LICENSE). The [paper](https://arxiv.org/abs/2305.18283) describes the Common Voice data and methodology. The build compiles the included model with Xcode. There is no runtime Python environment, download or inference service.

The model compares English speech against 16 broad training labels. These labels are incomplete and uneven in scope. They can group many different speakers together. A result describes similarities in this recording only. It cannot establish a speaker’s origin, distinguish local accents within the US or measure how well someone speaks. Background noise, room acoustics, microphone, word choice and individual voice characteristics can all affect the result. Use the paired examples to practice specific sounds.

The input is a mono 16 kHz waveform, with 64,000 float32 samples per window. The export includes a fixed Fourier convolution, 80 log mel filters, sentence mean subtraction, the encoder and the cosine classification head. Only the encoder convolutions use reduced precision. The app checks audio levels and duration, then averages the output across up to five four-second windows spread across the recording. A two-second target stride includes speech across window boundaries. These level checks can still admit music and other non-speech sounds. The output order matches the pinned model’s `accent_encoder.txt`.

The interface withholds a match below a maximum similarity of 0.32 and shows two close matches when the gap is under 0.08. These are display heuristics. The scores are uncalibrated and the UI never converts them to percentages. The US rank only describes the order of the 16 similarities. Timing feedback comes from the measured audio span, independent of the classifier.

### Rebuild the model

The checked-in model is ready to build. To export it again, use Python 3.11 in a separate environment from the app. The following commands run from the repository root. The CPU builds of PyTorch and torchaudio were used for the original export.

```sh
python3.11 -m venv /tmp/sayloop-export
source /tmp/sayloop-export/bin/activate
python -m pip install torch==2.6.0 torchaudio==2.6.0 numpy==1.26.4 speechbrain==1.0.3 coremltools==8.3.0 huggingface-hub==0.33.4
assets="$(mktemp -d)"
base=https://huggingface.co/Jzuluaga/accent-id-commonaccent_ecapa/resolve/14bebf44b7e7a34204d0acc2c897935945fb5c51
for name in embedding_model.ckpt classifier.ckpt accent_encoder.txt; do
    curl -fsSL "$base/$name" -o "$assets/$name"
done
python Scripts/export_accent.py "$assets"
```

The exporter checks the input digests and compares its feature extraction with SpeechBrain before conversion. On macOS, the packaged smoke test compares all 16 Core ML outputs for the first four seconds of the included passage with SpeechBrain reference values. It writes the full example through the same CAF format used for microphone recordings and checks all 16 averaged outputs against the original network. It also checks rejection of short, silent and constant input. These tests validate conversion. They do not measure accuracy on new voices.

## Spoken examples

The 194 local clips are synthetic performances of original lesson text. The paired readings use the same synthetic voice and separate phoneme sequences so you can hear changes in R, vowels, contractions, linking and stress. A second voice reads conversation prompts. The examples illustrate specific choices and cannot capture every nuance of a native speaker.

Sayloop uses [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) by hexgrad, with [ONNX Community’s conversion](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX), as an offline production tool. The Apache-2.0 model and voice files are not part of the app or repository. The included audio, phonetic scripts and rendering code are distributed under Sayloop’s MIT license.

To render the clips again, install FFmpeg with libmp3lame, then run the following in a Python 3.11 environment.

```sh
python -m pip install numpy==1.26.4 onnxruntime==1.32.0
assets="$(mktemp -d)"
base=https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/1939ad2a8e416c0acfeecc08a694d14ef25f2231
for name in onnx/model.onnx voices/af_heart.bin voices/am_michael.bin tokenizer.json; do
    curl -fsSL "$base/$name" -o "$assets/$(basename "$name")"
done
python Scripts/render_clips.py "$assets"
```

Edit `Scripts/pronunciations.txt` alongside the lesson text. Each section lists the coached line, general US line, sentence builder line, conversation prompt, example reply and three choices in order. The passage has two readings. If the passage changes, refresh its reference scores and timing in the Mac test and practice feedback.
