import AVFoundation
import CoreML
import Foundation

/// All model loading and inference happen off the main actor. Only the model
/// survives an analysis. Audio and predictions belong to the current take.
actor AccentModel {
    struct Reading: Sendable {
        let scores: [Double]
        let windows: Int
        let seconds: Double
    }

    enum Failure: Error {
        case input, short, quiet, noisy, clipped, unavailable, invalidOutput, mismatch

        var instruction: String {
            switch self {
            case .short: return "Read for at least four seconds. For a short line, repeat it a few times in one take."
            case .quiet: return "Very little speech came through. Move closer to your mic and read the whole passage."
            case .noisy: return "Try again in a quieter space. Leave a little room between phrases."
            case .clipped: return "The mic overloaded. Move back a little and try again."
            case .input: return "Couldn’t read this recording. Check your microphone and try again."
            default: return "The accent model couldn’t run. Please check that you have the complete app."
            }
        }
    }

    private var model: MLModel?
    private static let rate = 16_000
    private static let length = 4 * rate
    private static let categories = 16

    static var recordingSettings: [String: Any] {
        [AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: rate,
         AVNumberOfChannelsKey: 1, AVLinearPCMBitDepthKey: 16,
         AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false]
    }

    static func read(_ url: URL) throws -> [Float] {
        let file = try AVAudioFile(forReading: url)
        let format = file.processingFormat
        guard format.sampleRate == Double(rate), format.channelCount == 1,
              file.length > 0, file.length <= Int64(31 * rate),
              let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(file.length))
        else { throw Failure.input }
        try file.read(into: buffer)
        guard let channel = buffer.floatChannelData?[0] else { throw Failure.input }
        return Array(UnsafeBufferPointer(start: channel, count: Int(buffer.frameLength)))
    }

    private func predict(_ window: ArraySlice<Float>) throws -> [Double] {
        guard window.count == Self.length else { throw Failure.short }
        if model == nil {
            guard let url = Bundle.main.url(forResource: "Accent", withExtension: "mlmodelc") else {
                throw Failure.unavailable
            }
            let config = MLModelConfiguration()
            config.computeUnits = .cpuOnly
            model = try MLModel(contentsOf: url, configuration: config)
        }
        let input = try MLMultiArray(shape: [1, 1, NSNumber(value: Self.length)], dataType: .float32)
        window.withUnsafeBufferPointer { samples in
            input.dataPointer.assumingMemoryBound(to: Float.self).update(from: samples.baseAddress!, count: samples.count)
        }
        let features = try MLDictionaryFeatureProvider(dictionary: ["waveform": MLFeatureValue(multiArray: input)])
        guard let output = try model?.prediction(from: features).featureValue(for: "similarity")?.multiArrayValue,
              output.count == Self.categories else { throw Failure.invalidOutput }
        let scores = (0..<Self.categories).map { output[$0].doubleValue }
        guard scores.allSatisfy({ $0.isFinite && abs($0) <= 1.01 }) else { throw Failure.invalidOutput }
        return scores
    }

    func analyze(_ samples: [Float]) throws -> Reading {
        try Task.checkCancellation()
        guard !samples.isEmpty else { throw Failure.input }
        guard samples.count >= Self.length else { throw Failure.short }

        // 40 ms RMS frames provide a basic level and duration check. Ignore
        // long leading/trailing pauses and skip windows with too little sound.
        let frame = Self.rate / 25
        let levels: [Float] = stride(from: 0, through: samples.count - frame, by: frame).map { start in
            let power = samples[start..<(start + frame)].reduce(Float.zero) { $0 + $1 * $1 }
            return (power / Float(frame)).squareRoot()
        }
        let sorted = levels.sorted()
        let peak = sorted[sorted.count * 95 / 100]
        guard peak > 0.004 else { throw Failure.quiet }
        guard sorted[sorted.count / 5] < peak * 0.6 else { throw Failure.noisy }
        let gate = max(0.002, peak * 0.10)
        let active = levels.indices.filter { levels[$0] >= gate }
        guard let first = active.first, let last = active.last, active.count >= 40 else { throw Failure.quiet }
        let span = (last - first + 1) * frame
        guard span >= Self.rate * 3 else { throw Failure.short }
        guard samples.lazy.filter({ abs($0) > 0.999 }).count < samples.count / 100 else { throw Failure.clipped }

        let start = min(max(0, first * frame - frame * 2), samples.count - Self.length)
        let end = max(start, min(samples.count, (last + 3) * frame) - Self.length)
        // Overlap adjacent windows to include words across a four-second boundary.
        let hop = Self.length / 2
        let count = min(5, 1 + (end - start + hop - 1) / hop)
        var sum = Array(repeating: 0.0, count: Self.categories)
        var valid = 0
        for i in 0..<count {
            try Task.checkCancellation()
            let offset = start + (end - start) * i / max(1, count - 1)
            let range = offset..<(offset + Self.length)
            guard active.filter({ range.contains($0 * frame) }).count >= 35 else { continue }
            let scores = try predict(samples[range])
            for k in scores.indices { sum[k] += scores[k] }
            valid += 1
        }
        guard valid > 0 else { throw Failure.quiet }
        return Reading(scores: sum.map { $0 / Double(valid) }, windows: valid, seconds: Double(span) / Double(Self.rate))
    }

    func smokeTest() throws {
        guard let url = Bundle.main.url(forResource: "passage-model", withExtension: "wav", subdirectory: "Web/Clips")
        else { throw Failure.input }
        let pcm = try Self.read(url)
        // Frozen SpeechBrain scores for the first four seconds of our bundled WAV.
        let reference = [-0.08392, 0.58157, 0.41083, 0.15010, 0.22715, 0.22589, 0.15527, 0.19216,
                          0.07162, 0.16261, 0.18382, 0.04142, 0.06811, 0.14235, 0.14120, 0.14054]
        let scores = try predict(pcm.prefix(Self.length))
        let delta = zip(scores, reference).map { abs($0 - $1) }.max() ?? 1
        print("Core ML max difference from SpeechBrain: \(delta)")
        // Round-trip the entire example through the microphone's actual CAF format.
        let file = FileManager.default.temporaryDirectory.appendingPathComponent("test-\(UUID()).caf")
        defer { try? FileManager.default.removeItem(at: file) }
        try autoreleasepool {
            let source = try AVAudioFile(forReading: url)
            let recorder = try AVAudioFile(forWriting: file, settings: Self.recordingSettings)
            guard let buffer = AVAudioPCMBuffer(pcmFormat: source.processingFormat,
                                                frameCapacity: AVAudioFrameCount(source.length))
            else { throw Failure.input }
            try source.read(into: buffer)
            try recorder.write(from: buffer)
        }
        let reading = try analyze(Self.read(file))
        // Mean of the original network at sample offsets 1920, 29760 and 57600.
        // Similar dialects can trade places, so compare every output numerically.
        let full = [-0.076265, 0.512985, 0.467350, 0.153474, 0.230959, 0.194232, 0.164073, 0.220899,
                     0.072332, 0.139487, 0.140171, 0.038153, 0.077455, 0.145646, 0.112484, 0.125538]
        let difference = zip(reading.scores, full).map { abs($0 - $1) }.max() ?? 1
        print("Full recording max difference from SpeechBrain: \(difference) over \(reading.windows) windows")
        guard delta < 0.04, reading.windows == 3, difference < 0.04 else { throw Failure.mismatch }
        do { _ = try analyze([0.1]); throw Failure.mismatch } catch Failure.short {}
        do { _ = try analyze(Array(repeating: 0, count: Self.length)); throw Failure.mismatch } catch Failure.quiet {}
        do { _ = try analyze(Array(repeating: 0.1, count: Self.length)); throw Failure.mismatch } catch Failure.noisy {}
    }
}
