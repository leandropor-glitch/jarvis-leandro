import AVFoundation

/// Grava com o motor de áudio do sistema: troca de arquivo sem perder trecho e segue com a tela bloqueada.
final class Gravador {
    private var motor = AVAudioEngine()
    private var arquivo: AVAudioFile?
    private let trava = NSLock()
    private var ligado = false
    var aviso: (String) -> Void = { _ in }

    static let pasta: URL = {
        let p = FileManager.default.temporaryDirectory.appendingPathComponent("gravacao", isDirectory: true)
        try? FileManager.default.createDirectory(at: p, withIntermediateDirectories: true); return p
    }()
    static func url(_ id: String) -> URL { pasta.appendingPathComponent(id.filter { $0.isHexDigit || $0 == "-" } + ".m4a") }

    init() {
        let c = NotificationCenter.default
        c.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] n in
            guard let t = n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt else { return }
            self?.aviso(AVAudioSession.InterruptionType(rawValue: t) == .began ? "caiu" : "voltou")
        }
        c.addObserver(forName: .AVAudioEngineConfigurationChange, object: nil, queue: .main) { [weak self] n in
            guard let s = self, s.ligado, (n.object as? AVAudioEngine) === s.motor else { return }
            s.aviso("caiu"); DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { s.aviso("voltou") }
        }
    }

    func gravar(_ id: String) throws {
        if !ligado {
            let s = AVAudioSession.sharedInstance()
            try s.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .mixWithOthers])
            try s.setAllowHapticsAndSystemSoundsDuringRecording(true)
            try s.setActive(true)
            motor = AVAudioEngine()
        }
        let f = motor.inputNode.outputFormat(forBus: 0)
        guard f.sampleRate > 0, f.channelCount > 0 else { throw NSError(domain: "Scopo", code: 1, userInfo: [NSLocalizedDescriptionKey: "microfone indisponível"]) }
        let novo = try AVAudioFile(forWriting: Self.url(id), settings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: f.sampleRate, AVNumberOfChannelsKey: 1, AVEncoderBitRateKey: 64000], commonFormat: .pcmFormatFloat32, interleaved: false)
        trava.lock(); arquivo = novo; trava.unlock() // o anterior fecha aqui
        guard !ligado else { return }
        let mono = AVAudioFormat(commonFormat: .pcmFormatFloat32, sampleRate: f.sampleRate, channels: 1, interleaved: false)!
        motor.inputNode.installTap(onBus: 0, bufferSize: 4096, format: f) { [weak self] b, _ in
            guard let s = self, let e = b.floatChannelData, let m = AVAudioPCMBuffer(pcmFormat: mono, frameCapacity: b.frameLength), let d = m.floatChannelData else { return }
            m.frameLength = b.frameLength; memcpy(d[0], e[0], Int(b.frameLength) * MemoryLayout<Float>.size)
            s.trava.lock(); try? s.arquivo?.write(from: m); s.trava.unlock()
        }
        motor.prepare(); try motor.start(); ligado = true
    }

    func parar() {
        if ligado { motor.inputNode.removeTap(onBus: 0); motor.stop() }
        ligado = false; trava.lock(); arquivo = nil; trava.unlock()
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }
}
