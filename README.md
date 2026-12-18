# Sayloop

[![Test and build](https://github.com/abhisekupadhyaya/Sayloop/actions/workflows/build.yml/badge.svg)](https://github.com/abhisekupadhyaya/Sayloop/actions/workflows/build.yml)
[![License](https://img.shields.io/badge/license-MIT-0875ea)](LICENSE)

Practice everyday American English on a Mac. Sayloop pairs the sound of a sentence with the way you put it together and the impression it leaves. No account, subscription or network connection is required for practice.

![Preview of Today with the coffee run lesson and three quick exercises](Docs/Today.png)

## Hear how your speech compares

Open **Accent check** with **⌘6**. Listen to **Coached** and **General US**, then record the entire passage at your usual pace. Stop recording to run the analysis on your Mac. Use **Model then me** to compare your take with the example. Listen for how the R joins the words in “door is” and how the vowel in “dark” carries into the K.

You can also choose **Check accent** after recording a lesson line or free response. Record for at least four seconds. Repeat short lines a few times in one take.

The [CommonAccent model](Models/README.md) compares a recording with 16 broad English accent patterns. It shows close alternatives and where US English ranks. It can misclassify voices and cannot identify a specific regional accent within the US. Use the result as a listening prompt. A higher rank does not measure fluency.

## Make it yours

Open **View → Appearance** or **Settings**. Choose System to follow your Mac, Light for a bright canvas, Dark for charcoal, or OLED for true black. Your choice stays on this Mac between sessions.

<details>
<summary>Preview OLED mode</summary>

![Sayloop’s OLED interface with true black backgrounds](Docs/OLED.png)
</details>

| Shortcut | Action |
| --- | --- |
| ⌘K | Search lessons and phrases. Use the arrow keys and Return to open a match. |
| ⌘1 through ⌘6 | Switch sections or jump to Accent check with ⌘6 |
| ⌃⌘S | Show or hide the sidebar |
| ⌘, | Open Settings |
| Escape | Dismiss search, stop playback or leave an exercise |


## Try one lesson

Open **Today** and choose **Start lesson**. A first session takes about five minutes.

1. **Listen and repeat.** Try “Can I get an iced coffee to go?” at two speeds. Link the sounds in “get an iced.” Record a take and choose **Model then me** to hear both versions back to back.
2. **Build a sentence.** Arrange a different order in chunks. Check it and listen to how the pieces fit together.
3. **Read the room.** Pick a reply for a busy counter. Each choice explains how it might land.
4. **Answer out loud.** The barista has run out of oat milk. Improvise a response before revealing one possible answer.

Rate how that felt. The next review starts one or three days out. Comfortable lessons gradually move up to a 60-day interval. **Needs work** brings a lesson back tomorrow.

## Get the app

Sayloop runs on macOS 13 or later on Apple silicon and Intel. Download [Sayloop for macOS](https://github.com/abhisekupadhyaya/Sayloop/releases/latest/download/Sayloop-macOS.zip), unzip the archive and move Sayloop to Applications. You can also find development builds in [GitHub Actions](https://github.com/abhisekupadhyaya/Sayloop/actions/workflows/build.yml).

The community build is ad hoc signed and has no Apple notarization. macOS may block a downloaded copy. You can inspect the source and build it locally with Xcode installed and selected as your active developer directory.

```sh
git clone https://github.com/abhisekupadhyaya/Sayloop.git
cd Sayloop
./Scripts/build.sh
open dist/Sayloop.app
```

The script also produces `dist/Sayloop-macOS.zip`. No external packages are needed to build the app.

## Practice at your own pace

The six units contain 24 lessons and 96 exercises. Start anywhere in **Course**. **Today** resumes your last unfinished lesson at the current exercise.

| Unit | Practice |
| --- | --- |
| First exchanges | Coffee orders, introductions, delays and plans |
| Find your sound | Open vowels, a lighter R before consonants, and linking into vowels |
| Out and about | Directions, checkout, fixing an order and confirming details by phone |
| Around friends | Reactions, stories, playful understatement and listening |
| At work | Status updates, clarification, disagreement and joining a discussion |
| Think on your feet | Boundaries, apologies, negotiation and a change of plans |

Use quick practice for extra repetitions. Save model lines to the searchable phrasebook. Change the daily goal or model speed in **Settings**. Press Escape to stop audio or leave an exercise.

American English varies by speaker and situation. Try the sound variations that fit your voice. The 194 bundled [synthetic examples](Models/README.md#spoken-examples) include two readings of every pronunciation line. Slow playback preserves the same recording.

## What happens to your audio

Recording is optional. Sayloop requests microphone access when you record. A take lasts up to 30 seconds. The app uses a temporary local file during capture, holds the finished take in memory and discards it when you replace it or leave the exercise. The meter estimates speaking time and pauses from audio levels. Accent analysis runs locally with Core ML and needs no speech recognition permission. Results are discarded along with the recording.

**Check words** requests speech recognition access only if you use it. It temporarily writes the take for the local recognizer, requires offline US English recognition and skips the check when that feature is unavailable. Transcripts can miss words. Use the result to decide where to listen again.

Progress, reviews, bookmarks and preferences are stored in local app preferences. **Settings → Reset data** clears them. The app has no analytics, remote content or sign-in.

## Contribute

Read the [contribution guide](CONTRIBUTING.md) for instructions on writing a lesson, running the tests and checking changes on macOS. See the [MIT license](LICENSE) for permission to reuse and modify the code, lessons and original illustrations.
