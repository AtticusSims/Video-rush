import AVFoundation
import AppKit
import UniformTypeIdentifiers

enum MediaImporter {
    static let supportedTypes: [UTType] = [
        .movie, .quickTimeMovie, .mpeg4Movie, .audio, .mp3, .wav
    ]

    static func openPanel() -> [URL] {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = true
        panel.canChooseDirectories = false
        panel.canChooseFiles = true
        panel.allowedContentTypes = supportedTypes
        panel.message = "Choose video or audio files to import"
        return panel.runModal() == .OK ? panel.urls : []
    }

    static func loadAsset(from url: URL) async throws -> MediaAsset {
        let asset = AVURLAsset(url: url)
        let duration = try await asset.load(.duration).seconds
        let videoTracks = try await asset.loadTracks(withMediaType: .video)
        let audioTracks = try await asset.loadTracks(withMediaType: .audio)
        var size: CGSize = .zero
        if let v = videoTracks.first {
            let natural = try await v.load(.naturalSize)
            let transform = try await v.load(.preferredTransform)
            size = natural.applying(transform)
            size = CGSize(width: abs(size.width), height: abs(size.height))
        }
        let thumbnail = await generateThumbnail(asset: asset)
        return MediaAsset(
            url: url,
            duration: duration.isFinite ? duration : 0,
            hasVideo: !videoTracks.isEmpty,
            hasAudio: !audioTracks.isEmpty,
            naturalSize: size,
            thumbnail: thumbnail
        )
    }

    private static func generateThumbnail(asset: AVAsset) async -> NSImage? {
        let generator = AVAssetImageGenerator(asset: asset)
        generator.appliesPreferredTrackTransform = true
        generator.maximumSize = CGSize(width: 320, height: 180)
        let time = CMTime(seconds: 0.5, preferredTimescale: 600)
        return await withCheckedContinuation { continuation in
            generator.generateCGImagesAsynchronously(forTimes: [NSValue(time: time)]) { _, cgImage, _, _, _ in
                if let cgImage {
                    let image = NSImage(cgImage: cgImage, size: .zero)
                    continuation.resume(returning: image)
                } else {
                    continuation.resume(returning: nil)
                }
            }
        }
    }
}
