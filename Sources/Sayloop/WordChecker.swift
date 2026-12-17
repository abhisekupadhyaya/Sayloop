import Foundation
import Speech

/// Optional, local-only recognition. Jobs expire when the learner leaves a take.
final class WordChecker {
    private var job: SFSpeechRecognitionTask?
    private var recognizer: SFSpeechRecognizer?
    private var generation = 0
    private var input: URL?

    func cancel() {
        generation += 1
        job?.cancel()
        job = nil
        recognizer = nil
        if let url = input { try? FileManager.default.removeItem(at: url) }
        input = nil
    }

    func check(_ take: Data, file: URL, completion: @escaping ([String: String]) -> Void) {
        cancel()
        let current = generation
        let unavailable = "On-device US English recognition is unavailable. Play your take and compare it by ear."
        func finish(_ value: [String: String]) {
            guard current == self.generation else { return }
            self.cancel()
            completion(value)
        }
        SFSpeechRecognizer.requestAuthorization { [weak self] status in
            DispatchQueue.main.async {
                guard let self = self, current == self.generation else { return }
                guard status == .authorized else {
                    finish(["message": "You can enable Speech Recognition in System Settings → Privacy & Security, or compare by ear."])
                    return
                }
                guard let engine = SFSpeechRecognizer(locale: Locale(identifier: "en-US")),
                      engine.supportsOnDeviceRecognition, engine.isAvailable else {
                    finish(["message": unavailable])
                    return
                }
                do {
                    try take.write(to: file, options: .atomic)
                    self.input = file
                } catch {
                    finish(["message": "Couldn’t read this take. Please record again."])
                    return
                }
                self.recognizer = engine
                let request = SFSpeechURLRecognitionRequest(url: file)
                request.requiresOnDeviceRecognition = true
                request.shouldReportPartialResults = false
                self.job = engine.recognitionTask(with: request) { result, error in
                    DispatchQueue.main.async {
                        if let result = result, result.isFinal {
                            finish(["text": result.bestTranscription.formattedString])
                        } else if error != nil {
                            finish(["message": "No clear words came through. Try a quieter spot or compare by ear."])
                        }
                    }
                }
                DispatchQueue.main.asyncAfter(deadline: .now() + 20) { finish(["message": unavailable]) }
            }
        }
    }
}
