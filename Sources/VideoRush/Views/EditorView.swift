import SwiftUI

struct EditorView: View {
    @EnvironmentObject var editor: EditorViewModel

    var body: some View {
        VStack(spacing: 0) {
            ToolbarView()
                .padding(.horizontal, 12)
                .padding(.vertical, 8)
                .background(.thinMaterial)
            Divider()
            HSplitView {
                MediaBinView()
                    .frame(minWidth: 220, idealWidth: 260)
                VSplitView {
                    PreviewView()
                        .frame(minHeight: 260)
                    TimelineView()
                        .frame(minHeight: 220)
                }
                InspectorView()
                    .frame(minWidth: 240, idealWidth: 280)
            }
            Divider()
            StatusBar()
        }
        .onDrop(of: [.fileURL], isTargeted: nil) { providers in
            Task {
                var urls: [URL] = []
                for p in providers {
                    if let url = await Self.loadURL(from: p) { urls.append(url) }
                }
                await editor.importURLs(urls)
            }
            return true
        }
    }

    private static func loadURL(from provider: NSItemProvider) async -> URL? {
        await withCheckedContinuation { (cont: CheckedContinuation<URL?, Never>) in
            _ = provider.loadDataRepresentation(forTypeIdentifier: "public.file-url") { data, _ in
                if let data, let url = URL(dataRepresentation: data, relativeTo: nil) {
                    cont.resume(returning: url)
                } else {
                    cont.resume(returning: nil)
                }
            }
        }
    }
}

private struct StatusBar: View {
    @EnvironmentObject var editor: EditorViewModel
    var body: some View {
        HStack(spacing: 12) {
            if editor.exporter.isExporting {
                ProgressView(value: editor.exporter.progress)
                    .progressViewStyle(.linear)
                    .frame(width: 180)
                Text("Exporting \(Int(editor.exporter.progress * 100))%")
                    .font(.caption)
            } else if let message = editor.statusMessage {
                Text(message).font(.caption).foregroundStyle(.secondary)
            } else {
                Text("Ready").font(.caption).foregroundStyle(.secondary)
            }
            Spacer()
            Text(timeString(editor.playhead)).font(.caption.monospacedDigit())
            Text("/").font(.caption).foregroundStyle(.tertiary)
            Text(timeString(editor.project.videoTrack.totalDuration))
                .font(.caption.monospacedDigit())
                .foregroundStyle(.secondary)
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 6)
        .background(.bar)
    }

    private func timeString(_ seconds: Double) -> String {
        let total = max(0, Int(seconds))
        let h = total / 3600
        let m = (total / 60) % 60
        let s = total % 60
        let f = Int((seconds - Double(total)) * 30)
        return String(format: "%02d:%02d:%02d:%02d", h, m, s, f)
    }
}
