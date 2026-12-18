import AppKit
import WebKit
import SwiftUI

@MainActor
final class Application: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    private let smoke = CommandLine.arguments.contains("--smoke-test")
    private var window: NSWindow!
    private var web: WKWebView!
    private var audio: Studio!
    private var home: URL!
    private let progressKey = "practice.v1"
    private let sidebar = SidebarState()
    private var sidebarWidth: NSLayoutConstraint!
    private var isCompact = false
    private let appearanceMenu = NSMenu(title: "Appearance")

    private func trace(_ event: String) {
        if smoke { FileHandle.standardError.write(Data("Sayloop test • \(event)\n".utf8)) }
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        trace("Launching")
        guard let url = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Web") else {
            NSLog("Missing Web/index.html. Use Scripts/build.sh to create the app bundle.")
            exit(1)
        }
        home = url
        isCompact = !smoke && UserDefaults.standard.bool(forKey: "sidebarHidden")
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(self, name: "studio")
        let saved = smoke ? "" : UserDefaults.standard.string(forKey: progressKey) ?? ""
        let state = Data(saved.utf8).base64EncodedString()
        config.userContentController.addUserScript(WKUserScript(
            source: "window.sayloopState = '\(state)'; window.nativeSidebar = true; window.sidebarHidden = \(isCompact);",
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
        window.backgroundColor = .windowBackgroundColor
        trace("Creating sidebar")
        buildSplitView()
        trace("Placing window")
        window.center()
        if !smoke {
            window.setFrameAutosaveName("PracticeWindow")
        }
        trace("Configuring menu")
        configureMenu()
        let preferences = try? JSONSerialization.jsonObject(with: Data(saved.utf8)) as? [String: Any]
        applyAppearance(preferences?["appearance"] as? String ?? "system")
        trace("Showing window")
        window.makeKeyAndOrderFront(nil)
        if !smoke { NSApp.activate(ignoringOtherApps: true) }
        trace("Loading interface")
        web.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
    }

    private func buildSplitView() {
        let container = NSView(frame: window.contentView!.bounds)
        window.contentView = container
        let material = NSVisualEffectView()
        material.material = .sidebar
        material.blendingMode = .behindWindow
        material.state = .followsWindowActiveState
        let panel = NSHostingView(rootView: PracticeSidebar(model: sidebar).ignoresSafeArea())
        material.addSubview(panel)
        for view: NSView in [material, web!] {
            view.translatesAutoresizingMaskIntoConstraints = false
            container.addSubview(view)
            view.topAnchor.constraint(equalTo: container.topAnchor).isActive = true
            view.bottomAnchor.constraint(equalTo: container.bottomAnchor).isActive = true
        }
        panel.translatesAutoresizingMaskIntoConstraints = false
        sidebarWidth = web.leadingAnchor.constraint(equalTo: container.leadingAnchor, constant: isCompact ? 0 : 210)
        NSLayoutConstraint.activate([
            sidebarWidth,
            web.trailingAnchor.constraint(equalTo: container.trailingAnchor),
            material.trailingAnchor.constraint(equalTo: web.leadingAnchor),
            material.widthAnchor.constraint(equalToConstant: 210),
            panel.topAnchor.constraint(equalTo: material.topAnchor),
            panel.bottomAnchor.constraint(equalTo: material.bottomAnchor),
            panel.leadingAnchor.constraint(equalTo: material.leadingAnchor),
            panel.trailingAnchor.constraint(equalTo: material.trailingAnchor)
        ])
        material.isHidden = isCompact
        sidebar.choose = { [weak self, weak material] page in
            guard let self = self else { return }
            if page == "toggle" {
                self.isCompact.toggle()
                self.sidebarWidth.constant = self.isCompact ? 0 : 210
                material?.isHidden = self.isCompact
                if !self.smoke { UserDefaults.standard.set(self.isCompact, forKey: "sidebarHidden") }
                self.send(["type": "sidebar", "hidden": self.isCompact])
            } else {
                self.send(["type": "open", "page": page])
                self.window.makeFirstResponder(self.web)
            }
        }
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
                trace("WebKit ready")
                web.evaluateJavaScript("window.smokeTest()") { result, error in
                    if result as? Bool == true {
                        print("WebKit smoke test passed")
                        Task {
                            do {
                                try await AccentModel().smokeTest()
                                print("Accent smoke test passed")
                                exit(0)
                            } catch {
                                NSLog("Accent test failed: \(error)")
                                exit(1)
                            }
                        }
                        return
                    }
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
        case "sidebar":
            sidebar.update(payload)
        case "toggle":
            sidebar.choose("toggle")
        case "appearance":
            if let mode = payload["mode"] as? String { applyAppearance(mode) }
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
        let view = menu("View")
        let toggle = view.addItem(withTitle: "Toggle Sidebar", action: #selector(toggleSidebar), keyEquivalent: "s")
        toggle.keyEquivalentModifierMask = [.control, .command]
        toggle.target = self
        view.addItem(withTitle: "Search Lessons and Phrases…", action: #selector(search), keyEquivalent: "k").target = self
        let appearance = view.addItem(withTitle: "Appearance", action: nil, keyEquivalent: "")
        appearance.submenu = appearanceMenu
        for label in ["System", "Light", "Dark", "OLED"] {
            let option = appearanceMenu.addItem(withTitle: label, action: #selector(chooseAppearance(_:)), keyEquivalent: "")
            option.target = self
        }
        view.addItem(.separator())
        for (i, page) in Destination.pages.enumerated() {
            let item = view.addItem(withTitle: page.title, action: #selector(openPage(_:)), keyEquivalent: String(i + 1))
            item.target = self
            item.representedObject = page.id
        }
        let win = menu("Window")
        NSApp.windowsMenu = win
        win.addItem(withTitle: "Minimize", action: #selector(NSWindow.miniaturize(_:)), keyEquivalent: "m")
        win.addItem(withTitle: "Close", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
    }

    @objc private func settings() { send(["type": "settings"]) }
    @objc private func chooseAppearance(_ sender: NSMenuItem) {
        send(["type": "appearance", "mode": sender.title.lowercased()])
    }

    private func applyAppearance(_ mode: String) {
        trace("Appearance \(mode)")
        switch mode {
        case "light": NSApp.appearance = NSAppearance(named: .aqua)
        case "dark", "oled": NSApp.appearance = NSAppearance(named: .darkAqua)
        default: NSApp.appearance = nil
        }
        sidebar.oled = mode == "oled"
        window.backgroundColor = sidebar.oled ? .black : .windowBackgroundColor
        web.underPageBackgroundColor = sidebar.oled ? .black : nil
        for item in appearanceMenu.items {
            item.state = item.title.lowercased() == mode ? .on : .off
        }
    }
    @objc private func toggleSidebar() { sidebar.choose("toggle") }
    @objc private func search() { sidebar.choose("search") }
    @objc private func openPage(_ sender: NSMenuItem) {
        if let page = sender.representedObject as? String { sidebar.choose(page) }
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func applicationWillTerminate(_ notification: Notification) { audio?.reset() }
}

@main
enum Launcher {
    @MainActor
    static func main() {
        if CommandLine.arguments.contains("--smoke-test") {
            FileHandle.standardError.write(Data("Starting Sayloop smoke test\n".utf8))
            DispatchQueue.global().asyncAfter(deadline: .now() + 45) {
                FileHandle.standardError.write(Data("Smoke test timed out\n".utf8))
                _exit(1)
            }
        }
        let app = NSApplication.shared
        let delegate = Application()
        app.delegate = delegate
        app.setActivationPolicy(.regular)
        withExtendedLifetime(delegate) { app.run() }
    }
}
