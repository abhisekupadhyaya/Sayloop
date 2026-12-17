import AppKit
import WebKit

final class Application: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    private let smoke = CommandLine.arguments.contains("--smoke-test")
    private var window: NSWindow!
    private var web: WKWebView!
    private var audio: Studio!
    private var home: URL!
    private let progressKey = "practice.v1"

    func applicationDidFinishLaunching(_ notification: Notification) {
        guard let url = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Web") else {
            NSLog("Missing Web/index.html. Use Scripts/build.sh to create the app bundle.")
            exit(1)
        }
        home = url
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(self, name: "studio")
        let saved = smoke ? "" : UserDefaults.standard.string(forKey: progressKey) ?? ""
        let state = Data(saved.utf8).base64EncodedString()
        config.userContentController.addUserScript(WKUserScript(
            source: "window.sayloopState = '\(state)';",
            injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.allowsBackForwardNavigationGestures = false
        audio = Studio { [weak self] event in
            self?.send(event)
        }

        let size = NSSize(width: 1130, height: 780)
        window = NSWindow(contentRect: NSRect(origin: .zero, size: size),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                          backing: .buffered, defer: false)
        window.title = "Sayloop"
        window.titlebarAppearsTransparent = true
        window.titleVisibility = .hidden
        window.titlebarSeparatorStyle = .none
        window.isReleasedWhenClosed = false
        window.contentMinSize = NSSize(width: 830, height: 590)
        window.backgroundColor = .white
        window.contentView = web
        window.center()
        if !smoke {
            window.setFrameAutosaveName("PracticeWindow")
            window.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
        } else {
            DispatchQueue.main.asyncAfter(deadline: .now() + 20) {
                NSLog("Sayloop failed to start in time")
                exit(1)
            }
        }
        configureMenu()
        web.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(navigationAction.request.url == home && navigationAction.targetFrame?.isMainFrame == true ? .allow : .cancel)
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame,
              let payload = message.body as? [String: Any], let action = payload["action"] as? String else { return }
        switch action {
        case "ready":
            if smoke {
                web.evaluateJavaScript("window.smokeTest()") { result, error in
                    if result as? Bool == true { print("WebKit smoke test passed"); exit(0) }
                    NSLog("WebKit test failed: \(String(describing: error))")
                    exit(1)
                }
            }
        case "save":
            if !smoke, let value = payload["value"] as? String, value.utf8.count <= 2_000_000 {
                UserDefaults.standard.set(value, forKey: progressKey)
            }
        case "clear":
            if !smoke { UserDefaults.standard.removeObject(forKey: progressKey) }
        default:
            if !smoke { audio.handle(action, payload: payload) }
        }
    }

    private func send(_ event: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: event),
              let json = String(data: data, encoding: .utf8) else { return }
        web.evaluateJavaScript("window.studioEvent(\(json))", completionHandler: nil)
    }

    private func configureMenu() {
        let bar = NSMenu()
        NSApp.mainMenu = bar
        func menu(_ title: String) -> NSMenu {
            let submenu = NSMenu(title: title)
            let item = NSMenuItem()
            item.submenu = submenu
            bar.addItem(item)
            return submenu
        }
        let app = menu("Sayloop")
        app.addItem(withTitle: "About Sayloop", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        app.addItem(.separator())
        app.addItem(withTitle: "Settings…", action: #selector(settings), keyEquivalent: ",").target = self
        app.addItem(.separator())
        app.addItem(withTitle: "Hide Sayloop", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        app.addItem(withTitle: "Quit Sayloop", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let edit = menu("Edit")
        for (label, key) in [("Undo","z"), ("Cut","x"), ("Copy","c"), ("Paste","v"), ("Select All","a")] {
            edit.addItem(withTitle: label, action: Selector(label.prefix(1).lowercased() + label.dropFirst().replacingOccurrences(of: " ", with: "") + ":"), keyEquivalent: key)
        }
        let win = menu("Window")
        NSApp.windowsMenu = win
        win.addItem(withTitle: "Minimize", action: #selector(NSWindow.miniaturize(_:)), keyEquivalent: "m")
        win.addItem(withTitle: "Close", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
    }

    @objc private func settings() { send(["type": "settings"]) }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func applicationWillTerminate(_ notification: Notification) { audio?.reset() }
}

let app = NSApplication.shared
let delegate = Application()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
