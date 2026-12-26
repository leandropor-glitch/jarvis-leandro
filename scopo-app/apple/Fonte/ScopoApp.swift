import SwiftUI
import WebKit
import AVFoundation
import UniformTypeIdentifiers

@main
struct ScopoApp: App {
    var body: some Scene { WindowGroup { Caderno().ignoresSafeArea().background(Color(uiColor: .systemBackground)) } }
}

struct Caderno: UIViewRepresentable {
    func makeCoordinator() -> Ponte { Ponte() }
    func makeUIView(context: Context) -> WKWebView {
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(Pacote(), forURLScheme: "scopo")
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        c.userContentController.addScriptMessageHandler(context.coordinator, contentWorld: .page, name: "scopo")
        let w = WKWebView(frame: .zero, configuration: c)
        w.navigationDelegate = context.coordinator; w.uiDelegate = context.coordinator
        w.isOpaque = false; w.backgroundColor = .clear
        w.scrollView.contentInsetAdjustmentBehavior = .never; w.scrollView.bounces = false; w.scrollView.isScrollEnabled = false
        w.scrollView.pinchGestureRecognizer?.isEnabled = false
        #if DEBUG
        w.isInspectable = true
        #endif
        context.coordinator.ligar(w)
        w.load(URLRequest(url: URL(string: "scopo://localhost/index.html")!)); return w
    }
    func updateUIView(_ v: WKWebView, context: Context) {}
}

/// Entrega à página os arquivos que vêm dentro do app e os trechos recém-gravados. Nada vem da internet.
final class Pacote: NSObject, WKURLSchemeHandler {
    private var vivos = Set<ObjectIdentifier>()
    func webView(_ w: WKWebView, start t: WKURLSchemeTask) {
        let id = ObjectIdentifier(t); vivos.insert(id)
        let u = t.request.url!, p = u.path
        let base = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL
        let a = p.hasPrefix("/_gravacao/") ? Gravador.url(String(p.dropFirst(11).dropLast(4))) : base.appendingPathComponent(p == "/" ? "index.html" : p).standardizedFileURL
        DispatchQueue.global(qos: .userInitiated).async {
            let d = p.hasPrefix("/_gravacao/") || a.path.hasPrefix(base.path) ? try? Data(contentsOf: a, options: .mappedIfSafe) : nil
            let tipos = ["html": "text/html; charset=utf-8", "js": "text/javascript", "mjs": "text/javascript", "css": "text/css", "json": "application/json", "wasm": "application/wasm", "woff2": "font/woff2", "png": "image/png", "m4a": "audio/mp4"]
            let h = ["Content-Type": tipos[a.pathExtension] ?? "application/octet-stream", "Content-Length": "\(d?.count ?? 0)", "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp", "Cross-Origin-Resource-Policy": "same-origin", "Cache-Control": "no-cache"]
            DispatchQueue.main.async {
                guard self.vivos.remove(id) != nil else { return }
                t.didReceive(HTTPURLResponse(url: u, statusCode: d == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: h)!); if let d { t.didReceive(d) }; t.didFinish()
            }
        }
    }
    func webView(_ w: WKWebView, stop t: WKURLSchemeTask) { vivos.remove(ObjectIdentifier(t)) }
}

final class Ponte: NSObject, WKScriptMessageHandlerWithReply, WKNavigationDelegate, WKUIDelegate {
    private weak var web: WKWebView?
    private let grav = Gravador()
    private let leve = UIImpactFeedbackGenerator(style: .light), firme = UIImpactFeedbackGenerator(style: .medium)

    func ligar(_ w: WKWebView) { web = w; leve.prepare(); grav.aviso = { [weak w] e in w?.evaluateJavaScript("window.scopoAudio?.('\(e)')") } }
    private func entrega(_ id: String) -> URL { FileManager.default.temporaryDirectory.appendingPathComponent("entrega-" + id.filter { $0.isHexDigit || $0 == "-" }, isDirectory: true) }
    private func nome(_ n: String) -> String { n.replacingOccurrences(of: "/", with: "-") }

    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage, replyHandler r: @escaping (Any?, String?) -> Void) {
        guard m.frameInfo.isMainFrame, m.frameInfo.securityOrigin.protocol == "scopo", let d = m.body as? [String: Any], let a = d["acao"] as? String else { return r(nil, "recusado") }
        let id = d["id"] as? String ?? ""
        switch a {
        case "tatil": ((d["forte"] as? Bool ?? false) ? firme : leve).impactOccurred(); r(true, nil)
        case "tema": web?.window?.overrideUserInterfaceStyle = (d["escuro"] as? Bool ?? true) ? .dark : .light; r(true, nil)
        case "permitir": AVAudioApplication.requestRecordPermission { ok in DispatchQueue.main.async { r(ok ? true : nil, ok ? nil : "microfone bloqueado") } }
        case "gravar": do { try grav.gravar(id); UIApplication.shared.isIdleTimerDisabled = true; r(true, nil) } catch { r(nil, error.localizedDescription) }
        case "parar": grav.parar(); UIApplication.shared.isIdleTimerDisabled = false; r(true, nil)
        case "apagar": try? FileManager.default.removeItem(at: Gravador.url(id)); r(true, nil)
        case "juntar":
            do {
                let p = entrega(id), f = p.appendingPathComponent(nome(d["nome"] as? String ?? "arquivo")); try FileManager.default.createDirectory(at: p, withIntermediateDirectories: true)
                let b = Data(base64Encoded: d["b64"] as? String ?? "") ?? Data()
                if let h = try? FileHandle(forWritingTo: f) { try h.seekToEnd(); try h.write(contentsOf: b); try h.close() } else { try b.write(to: f) }
                r(true, nil)
            } catch { r(nil, error.localizedDescription) }
        case "compartilhar":
            let p = entrega(id), us = (d["nomes"] as? [String] ?? []).map { p.appendingPathComponent(nome($0)) }
            let v = UIActivityViewController(activityItems: us, applicationActivities: nil)
            v.popoverPresentationController?.sourceView = web; v.popoverPresentationController?.sourceRect = CGRect(x: (web?.bounds.midX ?? 0), y: (web?.bounds.maxY ?? 0) - 60, width: 1, height: 1)
            v.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: p); r(true, nil) }
            guard var topo = web?.window?.rootViewController else { return r(nil, "sem tela") }
            while let x = topo.presentedViewController { topo = x }
            topo.present(v, animated: true)
        default: r(nil, "ação desconhecida")
        }
    }
    func webView(_ w: WKWebView, requestMediaCapturePermissionFor o: WKSecurityOrigin, initiatedByFrame f: WKFrameInfo, type: WKMediaCaptureType, decisionHandler h: @escaping (WKPermissionDecision) -> Void) { h(o.protocol == "scopo" ? .grant : .deny) }
    func webView(_ w: WKWebView, decidePolicyFor n: WKNavigationAction, decisionHandler h: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let u = n.request.url, let e = u.scheme else { return h(.cancel) }
        if e == "scopo" || e == "blob" || e == "about" { return h(.allow) }
        h(.cancel); if ["https", "obsidian", "mailto"].contains(e) { UIApplication.shared.open(u) }
    }
    #if DEBUG
    // só na versão de teste: roda um roteiro e escreve o resultado no registro
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        guard let js = ProcessInfo.processInfo.environment["SCOPO_TESTE"] else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { w.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { r in print("TESTE", r); fflush(stdout) } }
    }
    #endif
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { grav.parar(); w.reload() }
}
