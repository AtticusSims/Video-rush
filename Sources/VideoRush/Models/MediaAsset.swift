import AVFoundation
import AppKit

struct MediaAsset: Identifiable {
    let id = UUID()
    let url: URL
    let duration: Double
    let hasVideo: Bool
    let hasAudio: Bool
    let naturalSize: CGSize
    let thumbnail: NSImage?

    var displayName: String { url.deletingPathExtension().lastPathComponent }
}
