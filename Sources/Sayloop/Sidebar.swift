import AppKit
import SwiftUI

struct Destination: Identifiable {
    let id: String
    let title: String
    let symbol: String

    static let pages = [
        Destination(id: "today", title: "Today", symbol: "sun.max"),
        Destination(id: "course", title: "Course", symbol: "book"),
        Destination(id: "review", title: "Review", symbol: "clock.arrow.circlepath"),
        Destination(id: "phrases", title: "Phrasebook", symbol: "bookmark"),
        Destination(id: "progress", title: "Progress", symbol: "chart.bar"),
        Destination(id: "accent", title: "Accent check", symbol: "waveform")
    ]
    static let settings = Destination(id: "settings", title: "Settings", symbol: "gearshape")
}

final class SidebarState: ObservableObject {
    @Published var oled = false
    @Published var selection = "today"
    @Published var reviews = 0
    @Published var completed = 0
    @Published var goal = 4
    var choose: (String) -> Void = { _ in }

    func update(_ data: [String: Any]) {
        selection = data["selection"] as? String ?? ""
        reviews = data["reviews"] as? Int ?? 0
        completed = data["completed"] as? Int ?? 0
        goal = max(1, data["goal"] as? Int ?? 4)
    }
}

private struct SidebarRow: View {
    let link: Destination
    @ObservedObject var model: SidebarState
    @State private var hovered = false

    var body: some View {
        let selected = model.selection == link.id
        Button {
            model.choose(link.id)
        } label: {
            HStack(spacing: 9) {
                Image(systemName: link.symbol)
                    .font(.system(size: 15, weight: .medium))
                    .frame(width: 21)
                    .foregroundStyle(selected ? Color.blue : Color.primary.opacity(0.78))
                Text(link.title).font(.system(size: 14, weight: selected ? .semibold : .regular))
                Spacer()
                if link.id == "review" && model.reviews > 0 {
                    Text(String(model.reviews)).font(.caption.weight(.medium))
                        .padding(.horizontal, 6).padding(.vertical, 1)
                        .background(.quaternary, in: Capsule())
                }
                if link.id == "settings" {
                    Text("⌘,").font(.system(size: 12)).foregroundStyle(.secondary)
                }
            }
            .foregroundStyle(selected ? Color.blue : Color.primary)
            .padding(.horizontal, 10).frame(height: 35)
            .background(selected ? Color.blue.opacity(0.13) : Color.primary.opacity(hovered ? 0.06 : 0),
                        in: RoundedRectangle(cornerRadius: 9, style: .continuous))
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? .isSelected : [])
        .onHover { hovered = $0 }
    }
}

struct PracticeSidebar: View {
    @ObservedObject var model: SidebarState
    @State private var hovering = false
    // Loading a bundled raster avoids an Icon Services lookup on the main thread.
    private static let mark = Bundle.main.url(forResource: "SidebarMark", withExtension: "png")
        .flatMap { NSImage(contentsOf: $0) }

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            HStack(spacing: 6) {
                Button { model.choose("today") } label: {
                    HStack(spacing: 6) {
                        if let mark = Self.mark {
                            Image(nsImage: mark).resizable().frame(width: 36, height: 36)
                        } else {
                            Image(systemName: "waveform").frame(width: 36, height: 36)
                        }
                        Text("Sayloop").font(.system(size: 19, weight: .bold)).tracking(-0.55)
                    }
                }.buttonStyle(.plain)
                Spacer()
                Button { model.choose("toggle") } label: {
                    Image(systemName: "sidebar.left").font(.system(size: 15))
                        .foregroundStyle(.secondary).frame(width: 24, height: 28).contentShape(Rectangle())
                }.buttonStyle(.plain).help("Hide Sidebar (⌃⌘S)").accessibilityLabel("Hide sidebar")
            }
            .padding(.horizontal, 7).padding(.bottom, 23)
            section("Practice")
            ForEach(Destination.pages.filter { ["today", "course", "review", "accent"].contains($0.id) }) { link in
                SidebarRow(link: link, model: model)
            }
            section("Library").padding(.top, 18)
            ForEach(Destination.pages.filter { ["phrases", "progress"].contains($0.id) }) { link in
                SidebarRow(link: link, model: model)
            }
            Spacer()
            Button { model.choose("progress") } label: {
                HStack(spacing: 10) {
                    ZStack {
                        Circle().stroke(Color.blue.opacity(0.16), lineWidth: 3.5)
                        Circle()
                            .trim(from: 0, to: min(1, CGFloat(model.completed) / CGFloat(model.goal)))
                            .stroke(Color.blue, style: StrokeStyle(lineWidth: 3.5, lineCap: .round))
                            .rotationEffect(.degrees(-90))
                        Image(systemName: model.completed >= model.goal ? "checkmark" : "flag.fill")
                            .font(.system(size: 12, weight: .semibold)).foregroundStyle(.blue)
                    }.frame(width: 32, height: 32)
                    VStack(alignment: .leading, spacing: 3) {
                        Text(model.completed >= model.goal ? "Goal met" : "Daily goal").font(.system(size: 13, weight: .semibold))
                        Text("\(model.completed) of \(model.goal) exercises").font(.system(size: 11)).foregroundStyle(.secondary)
                    }
                    Spacer()
                    Image(systemName: "chevron.right").font(.caption.weight(.semibold)).foregroundStyle(.tertiary)
                }
                .padding(.horizontal, 12).frame(height: 58)
                .background(Color.primary.opacity(hovering ? 0.09 : 0.04), in: RoundedRectangle(cornerRadius: 13))
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain).padding(.bottom, 10)
            .onHover { hovering = $0 }
            SidebarRow(link: Destination.settings, model: model)
        }
        .padding(.horizontal, 12).padding(.top, 40).padding(.bottom, 14)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(model.oled ? Color.black : Color.clear)
    }

    private func section(_ title: String) -> some View {
        Text(title).font(.system(size: 11, weight: .semibold)).foregroundStyle(.secondary)
            .padding(.leading, 11).padding(.bottom, 4)
    }
}
