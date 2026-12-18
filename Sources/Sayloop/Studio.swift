import AVFoundation
import Foundation
import Speech

/// The current exercise owns one short take. Playback uses memory after recording.
@MainActor
final class Studio: NSObject, AVAudioPlayerDelegate {
    private let send: ([String: Any]) -> Void
    private let accent = AccentModel()
    private var samples: [Float] = []
    private var analysis: Task<Void, Never>?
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
        case "reset": take = nil; samples = []
        case "analyze": analyze()
        case "speak": speak(payload)
        case "record":
            take = nil
            samples = []
            askToRecord()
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
        analysis?.cancel()
        analysis = nil
    }

    func reset() {
        stop()
        take = nil
        samples = []
    }

    private func analyze() {
        let current = request
        analysis = Task { [weak self, samples, accent] in
            do {
                let result = try await accent.analyze(samples)
                guard let self, !Task.isCancelled, current == self.request else { return }
                self.report("accent", ["scores": result.scores, "windows": result.windows, "seconds": result.seconds])
            } catch {
                guard let self, !Task.isCancelled, current == self.request else { return }
                let reason = error as? AccentModel.Failure ?? .unavailable
                self.report("accent", ["message": reason.instruction])
            }
        }
    }

    private func speak(_ payload: [String: Any]) {
        do {
            guard let name = payload["clip"] as? String, name.count < 60,
                  name.range(of: #"^[a-z]+-(model|plain|frame|prompt|sample|answer[0-2])\.(wav|mp3)$"#,
                             options: .regularExpression) != nil,
                  let url = Bundle.main.url(forResource: name, withExtension: nil, subdirectory: "Web/Clips")
            else { throw StudioError.noInput }
            let playback = try AVAudioPlayer(contentsOf: url)
            playback.enableRate = true
            playback.rate = Float(max(0.65, min(1.2, payload["rate"] as? Double ?? 1.0)))
            playback.delegate = self
            player = playback
            guard playback.play() else { throw StudioError.noInput }
        } catch {
            report("error", ["message": "Couldn’t play this example. Check your audio output and app installation."])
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
                AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: 16000,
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
        samples = (try? AccentModel.read(file)) ?? []
        take = bytes
        report("take")
    }
}
