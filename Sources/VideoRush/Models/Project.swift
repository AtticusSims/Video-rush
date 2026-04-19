import Foundation
import CoreMedia

struct Project: Identifiable, Codable {
    var id = UUID()
    var name: String = "Untitled"
    var frameRate: Double = 30.0
    var renderSize: CGSize = CGSize(width: 1920, height: 1080)
    var videoTrack: Track = Track(kind: .video)
    var audioTrack: Track = Track(kind: .audio)

    var duration: CMTime {
        let seconds = max(videoTrack.totalDuration, audioTrack.totalDuration)
        return CMTime(seconds: seconds, preferredTimescale: 600)
    }
}

struct Track: Identifiable, Codable {
    enum Kind: String, Codable { case video, audio }
    var id = UUID()
    var kind: Kind
    var clips: [Clip] = []

    var totalDuration: Double {
        clips.reduce(0.0) { $0 + $1.trimmedDuration }
    }

    mutating func append(_ clip: Clip) { clips.append(clip) }

    mutating func insert(_ clip: Clip, at index: Int) {
        clips.insert(clip, at: max(0, min(index, clips.count)))
    }

    mutating func remove(id: UUID) {
        clips.removeAll { $0.id == id }
    }
}

struct Clip: Identifiable, Codable, Equatable {
    var id = UUID()
    var name: String
    var sourceURL: URL
    /// Start time within the source asset.
    var sourceStart: Double
    /// Duration taken from the source asset.
    var sourceDuration: Double
    var volume: Float = 1.0
    var muted: Bool = false
    /// Optional transform (scale / offset) for video clips.
    var transform: ClipTransform = .identity

    var trimmedDuration: Double { sourceDuration }

    var sourceRange: CMTimeRange {
        CMTimeRange(
            start: CMTime(seconds: sourceStart, preferredTimescale: 600),
            duration: CMTime(seconds: sourceDuration, preferredTimescale: 600)
        )
    }
}

struct ClipTransform: Codable, Equatable {
    var scale: CGFloat
    var offset: CGSize

    static let identity = ClipTransform(scale: 1.0, offset: .zero)
}
