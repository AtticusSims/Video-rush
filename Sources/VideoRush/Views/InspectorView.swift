import SwiftUI

struct InspectorView: View {
    @EnvironmentObject var editor: EditorViewModel

    var selectedClip: Clip? {
        guard let id = editor.selectedClipID else { return nil }
        return editor.project.videoTrack.clips.first { $0.id == id }
            ?? editor.project.audioTrack.clips.first { $0.id == id }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text("Inspector")
                .font(.headline)
                .padding(.horizontal, 12)
                .padding(.vertical, 10)
            Divider()

            if let clip = selectedClip {
                ClipInspector(clip: clip)
            } else {
                ProjectInspector()
            }
            Spacer()
        }
        .background(.background)
    }
}

private struct ClipInspector: View {
    @EnvironmentObject var editor: EditorViewModel
    let clip: Clip

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Group {
                    Text("Clip").font(.subheadline).foregroundStyle(.secondary)
                    LabeledContent("Name", value: clip.name)
                    LabeledContent("Source", value: clip.sourceURL.lastPathComponent)
                    LabeledContent("Duration", value: String(format: "%.2fs", clip.trimmedDuration))
                }

                Divider()

                Group {
                    Text("Audio").font(.subheadline).foregroundStyle(.secondary)
                    HStack {
                        Image(systemName: "speaker.wave.2")
                        Slider(value: Binding(
                            get: { Double(clip.volume) },
                            set: { editor.setVolume(Float($0), for: clip.id) }
                        ), in: 0...2)
                    }
                }

                Divider()

                Group {
                    Text("Trim").font(.subheadline).foregroundStyle(.secondary)
                    HStack {
                        Text("Start")
                        Spacer()
                        Text(String(format: "%.2fs", clip.sourceStart))
                            .monospacedDigit()
                    }
                    HStack {
                        Text("Length")
                        Spacer()
                        Text(String(format: "%.2fs", clip.sourceDuration))
                            .monospacedDigit()
                    }
                }
            }
            .padding(12)
        }
    }
}

private struct ProjectInspector: View {
    @EnvironmentObject var editor: EditorViewModel

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Project").font(.subheadline).foregroundStyle(.secondary)
            LabeledContent("Name", value: editor.project.name)
            LabeledContent("Frame rate", value: String(format: "%.0f fps", editor.project.frameRate))
            LabeledContent("Size",
                value: "\(Int(editor.project.renderSize.width))×\(Int(editor.project.renderSize.height))")
            LabeledContent("Duration",
                value: String(format: "%.2fs", editor.project.videoTrack.totalDuration))
            Divider()
            Text("Select a clip to edit its properties.")
                .font(.caption)
                .foregroundStyle(.secondary)
        }
        .padding(12)
    }
}
