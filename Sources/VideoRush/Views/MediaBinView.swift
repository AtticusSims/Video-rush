import SwiftUI

struct MediaBinView: View {
    @EnvironmentObject var editor: EditorViewModel

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                Text("Media").font(.headline)
                Spacer()
                Button {
                    Task { await editor.importMedia() }
                } label: {
                    Image(systemName: "plus")
                }
                .buttonStyle(.borderless)
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 10)

            Divider()

            if editor.mediaBin.isEmpty {
                VStack(spacing: 8) {
                    Image(systemName: "film.stack")
                        .font(.system(size: 36))
                        .foregroundStyle(.tertiary)
                    Text("Drag videos here or click +")
                        .font(.callout)
                        .foregroundStyle(.secondary)
                        .multilineTextAlignment(.center)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .padding()
            } else {
                ScrollView {
                    LazyVGrid(
                        columns: [GridItem(.flexible()), GridItem(.flexible())],
                        spacing: 10
                    ) {
                        ForEach(editor.mediaBin) { asset in
                            MediaTile(asset: asset) {
                                editor.addToTimeline(asset)
                            }
                        }
                    }
                    .padding(10)
                }
            }
        }
        .background(.background)
    }
}

private struct MediaTile: View {
    let asset: MediaAsset
    let onAdd: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            ZStack {
                RoundedRectangle(cornerRadius: 6).fill(.black)
                if let thumb = asset.thumbnail {
                    Image(nsImage: thumb)
                        .resizable()
                        .scaledToFill()
                        .clipShape(RoundedRectangle(cornerRadius: 6))
                } else {
                    Image(systemName: asset.hasVideo ? "video" : "waveform")
                        .foregroundStyle(.white)
                }
                VStack { Spacer(); HStack {
                    Spacer()
                    Text(timecode(asset.duration))
                        .font(.caption2.monospacedDigit())
                        .padding(.horizontal, 4).padding(.vertical, 2)
                        .background(.black.opacity(0.6))
                        .foregroundStyle(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 3))
                        .padding(4)
                }}
            }
            .aspectRatio(16/9, contentMode: .fit)

            Text(asset.displayName).font(.caption).lineLimit(1)
        }
        .contentShape(Rectangle())
        .onTapGesture(count: 2, perform: onAdd)
        .contextMenu {
            Button("Add to Timeline", action: onAdd)
        }
    }

    private func timecode(_ seconds: Double) -> String {
        let total = Int(seconds)
        return String(format: "%02d:%02d", total / 60, total % 60)
    }
}
