import AVFoundation
import Foundation
import Speech

/// The current exercise owns one short take. Playback uses memory after recording.
@MainActor
final class Studio: NSObject, AVSpeechSynthesizerDelegate, AVAudioPlayerDelegate {
    private let send: ([String: Any]) -> Void
    private let synth = AVSpeechSynthesizer()
    private var utterance: AVSpeechUtterance?
    private var recorder: AVAudioRecorder?
    private var timer: Timer?
    private var take: Data?
    private var player: AVAudioPlayer?
    private let checker = WordChecker()
    private var request = 0
    private var token = 0
    private let file = FileManager.default.temporaryDirectory.appendingPathComponent("sayloop-\(UUID()).caf")

    init(send: @escaping ([String: Any]) -> Void) {
        self.send = send
        super.init()
        synth.delegate = self
    }

    private func report(_ type: String, _ values: [String: Any] = [:]) {
        var info = values
        info["type"] = type
        info["id"] = token
        send(info)
    }

    func handle(_ action: String, payload: [String: Any]) {
        if action == "finish" {
            if recorder != nil { finish() } else { stop(); report("idle") }
            return
        }
        stop()
        token = payload["id"] as? Int ?? 0
        switch action {
        case "reset": take = nil
        case "speak": speak(payload)
        case "record": askToRecord()
        case "transcribe":
            guard let take = take else { return }
            let current = request
            checker.check(take, file: file) { [weak self] result in
                guard let self = self, self.request == current else { return }
                self.report("transcript", result)
            }
        case "replay":
            do {
                guard let take = take else { throw StudioError.noTake }
                let playback = try AVAudioPlayer(data: take)
                playback.delegate = self
                player = playback
                guard playback.play() else { throw StudioError.noTake }
                timer = Timer.scheduledTimer(withTimeInterval: 0.05, repeats: true) { [weak self] _ in
                    DispatchQueue.main.async {
                        guard let self = self, let active = self.player, active.duration > 0 else { return }
                        self.report("position", ["fraction": active.currentTime / active.duration])
                    }
                }
            } catch { report("error", ["message": "Couldn’t play this take. Please record again."]) }
        default: break
        }
    }

    private enum StudioError: Error { case noTake, noInput }

    private func stop() {
        request += 1
        checker.cancel()
        timer?.invalidate()
        timer = nil
        recorder?.stop()
        recorder = nil
        try? FileManager.default.removeItem(at: file)
        player?.stop()
        player = nil
        utterance = nil
        synth.stopSpeaking(at: .immediate)
    }

    func reset() {
        stop()
        take = nil
    }

    private func speak(_ payload: [String: Any]) {
        guard let text = payload["text"] as? String, !text.isEmpty, text.count <= 500,
              let voice = AVSpeechSynthesisVoice(language: "en-US") else {
            report("error", ["message": "Please install a US English system voice in macOS Accessibility settings."])
            return
        }
        let line = NSMutableAttributedString(string: text)
        if let hints = payload["hints"] as? [String: String] {
            for (word, ipa) in hints where !word.isEmpty && ipa.count < 64 {
                let range = (text as NSString).range(of: word, options: .caseInsensitive)
                if range.location != NSNotFound {
                    line.addAttribute(NSAttributedString.Key(rawValue: AVSpeechSynthesisIPANotationAttribute),
                                      value: ipa, range: range)
                }
            }
        }
        let phrase = AVSpeechUtterance(attributedString: line)
        phrase.voice = voice
        let rate = max(0.65, min(1.2, payload["rate"] as? Double ?? 1.0))
        phrase.rate = AVSpeechUtteranceDefaultSpeechRate * Float(rate)
        utterance = phrase
        synth.speak(phrase)
    }

    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        let completed = ObjectIdentifier(utterance)
        DispatchQueue.main.async {
            guard let active = self.utterance, ObjectIdentifier(active) == completed else { return }
            self.utterance = nil
            self.report("idle")
        }
    }

    nonisolated func audioPlayerDidFinishPlaying(_ player: AVAudioPlayer, successfully flag: Bool) {
        let completed = ObjectIdentifier(player)
        DispatchQueue.main.async {
            guard let active = self.player, ObjectIdentifier(active) == completed else { return }
            self.timer?.invalidate()
            self.timer = nil
            self.player = nil
            self.report("idle")
        }
    }

    private func askToRecord() {
        let current = request
        AVCaptureDevice.requestAccess(for: .audio) { [weak self] allowed in
            DispatchQueue.main.async {
                guard let self = self, current == self.request else { return }
                guard allowed else {
                    self.report("error", ["message": "Allow Sayloop in System Settings → Privacy & Security → Microphone, or practice aloud without recording."])
                    return
                }
                self.start()
            }
        }
    }

    private func start() {
        do {
            let input = try AVAudioRecorder(url: file, settings: [
                AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: 22050,
                AVNumberOfChannelsKey: 1, AVLinearPCMBitDepthKey: 16,
                AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false
            ])
            input.isMeteringEnabled = true
            guard input.record(forDuration: 30) else { throw StudioError.noInput }
            recorder = input
            report("recording")
            timer = Timer.scheduledTimer(withTimeInterval: 0.08, repeats: true) { [weak self] _ in
                DispatchQueue.main.async { self?.updateMeter() }
            }
        } catch {
            stop()
            report("error", ["message": "Check your microphone in Sound settings and try again."])
        }
    }

    private func updateMeter() {
        guard let input = recorder else { return }
        guard input.isRecording else { finish(); return }
        input.updateMeters()
        report("level", ["db": input.averagePower(forChannel: 0), "seconds": input.currentTime])
    }

    private func finish() {
        timer?.invalidate()
        timer = nil
        recorder?.stop()
        recorder = nil
        defer { try? FileManager.default.removeItem(at: file) }
        guard let bytes = try? Data(contentsOf: file), bytes.count > 512 else {
            report("error", ["message": "No sound captured. Check your input and try again."])
            return
        }
        take = bytes
        report("take")
    }
}
