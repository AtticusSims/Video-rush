import SwiftUI
import AVKit

struct PreviewView: View {
    @EnvironmentObject var editor: EditorViewModel

    var body: some View {
        ZStack {
            Color.black
            if editor.project.videoTrack.clips.isEmpty {
                VStack(spacing: 10) {
                    Image(systemName: "play.rectangle.on.rectangle")
                        .font(.system(size: 44))
                        .foregroundStyle(.white.opacity(0.4))
                    Text("Add a clip to the timeline to preview")
                        .foregroundStyle(.white.opacity(0.6))
                }
            } else {
                PlayerContainer(player: editor.player)
            }
        }
    }
}

private struct PlayerContainer: NSViewRepresentable {
    let player: AVPlayer

    func makeNSView(context: Context) -> AVPlayerView {
        let view = AVPlayerView()
        view.player = player
        view.controlsStyle = .inline
        view.showsFullScreenToggleButton = true
        view.videoGravity = .resizeAspect
        return view
    }

    func updateNSView(_ nsView: AVPlayerView, context: Context) {
        nsView.player = player
    }
}
