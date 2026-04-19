import SwiftUI

struct ToolbarView: View {
    @EnvironmentObject var editor: EditorViewModel
    @State private var selectedPreset: ExportPreset = .p1080

    var body: some View {
        HStack(spacing: 10) {
            Button {
                Task { await editor.importMedia() }
            } label: {
                Label("Import", systemImage: "square.and.arrow.down")
            }

            Divider().frame(height: 18)

            Button { editor.seek(to: 0); editor.isPlaying = false; editor.player.pause() } label: {
                Image(systemName: "backward.end.fill")
            }
            Button { editor.togglePlayback() } label: {
                Image(systemName: editor.isPlaying ? "pause.fill" : "play.fill")
                    .frame(width: 24)
            }
            .keyboardShortcut(.space, modifiers: [])

            Divider().frame(height: 18)

            Button { editor.splitAtPlayhead() } label: {
                Label("Split", systemImage: "scissors")
            }
            Button(role: .destructive) { editor.deleteSelectedClip() } label: {
                Label("Delete", systemImage: "trash")
            }.disabled(editor.selectedClipID == nil)

            Spacer()

            HStack(spacing: 6) {
                Image(systemName: "minus.magnifyingglass")
                Slider(value: $editor.timelineScale, in: 20...240)
                    .frame(width: 120)
                Image(systemName: "plus.magnifyingglass")
            }

            Divider().frame(height: 18)

            Picker("", selection: $selectedPreset) {
                ForEach(ExportPreset.allCases) { preset in
                    Text(preset.rawValue).tag(preset)
                }
            }
            .frame(width: 100)

            Button {
                Task { await editor.runExport(preset: selectedPreset) }
            } label: {
                Label("Export", systemImage: "square.and.arrow.up")
            }
            .disabled(editor.project.videoTrack.clips.isEmpty || editor.exporter.isExporting)
        }
    }
}
