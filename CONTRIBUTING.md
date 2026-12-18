# Contributing to Sayloop

Small fixes, new examples and accessibility improvements are welcome. Open an issue for a change you want to discuss, or send a focused pull request with the reason and your test results. Include a screenshot when changing the interface. Use invented examples and keep recordings and personal information out of reports.

## Project map

- `Sources/Sayloop/Application.swift` creates the AppKit window, loads local WebKit content and handles preferences.
- `Sidebar.swift` renders the native SwiftUI sidebar over the system sidebar material. The browser preview supplies a matching HTML sidebar.
- `Studio.swift` manages AVFoundation playback, the level meter and one temporary recording. `WordChecker.swift` handles optional on-device speech recognition. `AccentModel.swift` runs separate Core ML analysis. See [speech assets](Models/README.md) for model details, clip sources and regeneration instructions.
- `Resources/Web/app.js` renders the interface. `audio.js` sends commands to Swift and supports a browser preview. Audio events are paired with a request ID so old callbacks can be ignored.
- `Resources/Web/course.js` contains the curriculum. `practice.js` has the independent review, calendar and feedback logic.
- `Resources/Web/art` contains the generated waveform. Run `node Scripts/render-wave.cjs` from the project root to regenerate the artwork with Node 22.2 or later. `Resources/AppIcon.svg` is the source for the transparent 1024 px icon used by the build.

## Write a lesson

Pick a concrete situation with a listener and an intention. Write a short line a person might actually say. Mark the exact part to practice and give one physical or rhythmic cue. If an example uses a pronunciation variant, make its use optional. Add the phonetic readings in `Scripts/pronunciations.txt` and render the corresponding clips. Check both readings at normal and slow playback.

Use a stable lowercase ID, four distinct sentence chunks, and three plausible replies. Mark the best fit with one leading asterisk. Explain why each response might or might not fit the situation. The final prompt should make it possible to improvise without copying the model. Keep lesson text free of markup. Course units currently group four lessons each. When adding a unit, update the counts in the tests and README.

## Run checks

Use Node.js 22 or later for the dependency-free tests.

```sh
node --test Tests/*.test.cjs
```

For quick iteration open `Resources/Web/index.html` in a desktop browser. The browser preview uses its own local storage, bundled examples and browser media support. Accent analysis and word checks require the Mac app. No server is needed.

For the complete macOS build and WebKit smoke test run the following on a Mac with Xcode.

```sh
./Scripts/build.sh
dist/Sayloop.app/Contents/MacOS/Sayloop --smoke-test
open dist/Sayloop.app
```

The smoke test checks OLED, search a lesson with temporary state and the bundled Core ML model on a fixed recording. Before a release, check these interactions manually on a Mac.

- Use the View menu to change appearance, toggle the sidebar and open search. Check the smallest window and the default size. Confirm your preferred appearance survives a relaunch.
- Play both speeds, switch quickly between phrases, then close the exercise during playback.
- Deny microphone permission and finish a lesson aloud. Grant permission and verify recording, replay, the time limit and stopping when leaving a take.
- Record the reading passage and check the result, playback and clearing on navigation. Try a short take and a quiet take.
- Try a word check offline. Verify a Mac without recognition support still permits replay and completing the lesson.
- Try an incorrect chunk order and each tone choice. Confirm the feedback, reset a puzzle, resume a lesson and schedule a review.
- Change a goal, save a phrase, quit and reopen. Verify persistence, then reset test data.

Keep practice local. Avoid adding analytics, external fonts, remote audio or service credentials. Contributions are distributed under the project’s MIT license.
