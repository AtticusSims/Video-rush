import AVFoundation
import CoreMedia

/// Builds an `AVMutableComposition` from a `Project` so it can be played
/// in an `AVPlayer` or fed to an `AVAssetExportSession`.
enum CompositionBuilder {
    struct Output {
        let composition: AVMutableComposition
        let videoComposition: AVMutableVideoComposition?
        let audioMix: AVMutableAudioMix?
    }

    static func build(from project: Project) async throws -> Output {
        let composition = AVMutableComposition()
        let videoTrack = composition.addMutableTrack(
            withMediaType: .video,
            preferredTrackID: kCMPersistentTrackID_Invalid
        )
        let audioTrack = composition.addMutableTrack(
            withMediaType: .audio,
            preferredTrackID: kCMPersistentTrackID_Invalid
        )

        var cursor = CMTime.zero
        var layerInstructions: [AVMutableVideoCompositionLayerInstruction] = []
        var audioParams: [AVMutableAudioMixInputParameters] = []
        var renderSize = project.renderSize

        for clip in project.videoTrack.clips {
            let asset = AVURLAsset(url: clip.sourceURL)
            let range = clip.sourceRange

            if let srcV = try await asset.loadTracks(withMediaType: .video).first {
                try videoTrack?.insertTimeRange(range, of: srcV, at: cursor)
                if let videoTrack {
                    let instruction = AVMutableVideoCompositionLayerInstruction(assetTrack: videoTrack)
                    let transform = try await srcV.load(.preferredTransform)
                    let natural = try await srcV.load(.naturalSize)
                    let oriented = natural.applying(transform)
                    let size = CGSize(width: abs(oriented.width), height: abs(oriented.height))
                    if renderSize == .zero { renderSize = size }
                    let scale = min(renderSize.width / size.width, renderSize.height / size.height) * clip.transform.scale
                    let tx = (renderSize.width - size.width * scale) / 2 + clip.transform.offset.width
                    let ty = (renderSize.height - size.height * scale) / 2 + clip.transform.offset.height
                    var t = transform
                    t = t.concatenating(CGAffineTransform(scaleX: scale, y: scale))
                    t = t.concatenating(CGAffineTransform(translationX: tx, y: ty))
                    instruction.setTransform(t, at: cursor)
                    layerInstructions.append(instruction)
                }
            }

            if !clip.muted, let srcA = try await asset.loadTracks(withMediaType: .audio).first {
                try audioTrack?.insertTimeRange(range, of: srcA, at: cursor)
                if let audioTrack {
                    let p = AVMutableAudioMixInputParameters(track: audioTrack)
                    p.setVolume(clip.volume, at: cursor)
                    audioParams.append(p)
                }
            }

            cursor = cursor + range.duration
        }

        // Dedicated audio track clips (music, voiceover).
        for clip in project.audioTrack.clips {
            let asset = AVURLAsset(url: clip.sourceURL)
            if let srcA = try await asset.loadTracks(withMediaType: .audio).first {
                try audioTrack?.insertTimeRange(
                    clip.sourceRange,
                    of: srcA,
                    at: CMTime(seconds: clip.sourceStart, preferredTimescale: 600)
                )
            }
        }

        var videoComposition: AVMutableVideoComposition?
        if !layerInstructions.isEmpty {
            let vc = AVMutableVideoComposition()
            vc.frameDuration = CMTime(value: 1, timescale: CMTimeScale(project.frameRate))
            vc.renderSize = renderSize == .zero ? CGSize(width: 1920, height: 1080) : renderSize
            let instruction = AVMutableVideoCompositionInstruction()
            instruction.timeRange = CMTimeRange(start: .zero, duration: composition.duration)
            instruction.layerInstructions = layerInstructions
            vc.instructions = [instruction]
            videoComposition = vc
        }

        var audioMix: AVMutableAudioMix?
        if !audioParams.isEmpty {
            let mix = AVMutableAudioMix()
            mix.inputParameters = audioParams
            audioMix = mix
        }

        return Output(composition: composition, videoComposition: videoComposition, audioMix: audioMix)
    }
}
