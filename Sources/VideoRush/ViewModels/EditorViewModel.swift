import AVFoundation
import Combine
import SwiftUI
import CoreMedia

@MainActor
final class EditorViewModel: ObservableObject {
    // MARK: Project
    @Published var project = Project()
    @Published var mediaBin: [MediaAsset] = []
    @Published var selectedClipID: UUID?

    // MARK: Playback
    @Published var isPlaying = false
    @Published var playhead: Double = 0

    // MARK: UI
    @Published var timelineScale: Double = 80  // pixels per second
    @Published var statusMessage: String?

    let player = AVPlayer()
    let exporter = Exporter()

    private var timeObserver: Any?
    private var cancellables = Set<AnyCancellable>()

    init() {
        timeObserver = player.addPeriodicTimeObserver(
            forInterval: CMTime(seconds: 1.0 / 30.0, preferredTimescale: 600),
            queue: .main
        ) { [weak self] time in
            guard let self else { return }
            self.playhead = time.seconds
        }

        NotificationCenter.default.publisher(for: .AVPlayerItemDidPlayToEndTime)
            .sink { [weak self] _ in
                self?.isPlaying = false
                self?.player.seek(to: .zero)
            }
            .store(in: &cancellables)
    }

    deinit {
        if let timeObserver { player.removeTimeObserver(timeObserver) }
    }

    // MARK: Project commands

    func newProject() {
        project = Project()
        mediaBin.removeAll()
        selectedClipID = nil
        playhead = 0
        rebuildPlayerItem()
    }

    // MARK: Import

    func importMedia() async {
        let urls = MediaImporter.openPanel()
        await importURLs(urls)
    }

    func importURLs(_ urls: [URL]) async {
        for url in urls {
            do {
                let asset = try await MediaImporter.loadAsset(from: url)
                mediaBin.append(asset)
            } catch {
                statusMessage = "Import failed: \(error.localizedDescription)"
            }
        }
    }

    // MARK: Timeline edits

    func addToTimeline(_ asset: MediaAsset) {
        let clip = Clip(
            name: asset.displayName,
            sourceURL: asset.url,
            sourceStart: 0,
            sourceDuration: max(0.1, asset.duration)
        )
        if asset.hasVideo {
            project.videoTrack.append(clip)
        } else {
            project.audioTrack.append(clip)
        }
        rebuildPlayerItem()
    }

    func splitAtPlayhead() {
        var offset = 0.0
        for (index, clip) in project.videoTrack.clips.enumerated() {
            let clipEnd = offset + clip.trimmedDuration
            if playhead > offset + 0.05 && playhead < clipEnd - 0.05 {
                let splitPoint = playhead - offset
                var left = clip
                left.sourceDuration = splitPoint
                var right = clip
                right.id = UUID()
                right.sourceStart = clip.sourceStart + splitPoint
                right.sourceDuration = clip.sourceDuration - splitPoint
                project.videoTrack.clips[index] = left
                project.videoTrack.insert(right, at: index + 1)
                rebuildPlayerItem()
                return
            }
            offset = clipEnd
        }
    }

    func deleteSelectedClip() {
        guard let id = selectedClipID else { return }
        project.videoTrack.remove(id: id)
        project.audioTrack.remove(id: id)
        selectedClipID = nil
        rebuildPlayerItem()
    }

    func trim(clipID: UUID, newStart: Double, newDuration: Double) {
        if let idx = project.videoTrack.clips.firstIndex(where: { $0.id == clipID }) {
            var clip = project.videoTrack.clips[idx]
            clip.sourceStart = max(0, newStart)
            clip.sourceDuration = max(0.1, newDuration)
            project.videoTrack.clips[idx] = clip
        }
        rebuildPlayerItem()
    }

    func setVolume(_ volume: Float, for clipID: UUID) {
        if let idx = project.videoTrack.clips.firstIndex(where: { $0.id == clipID }) {
            project.videoTrack.clips[idx].volume = volume
            rebuildPlayerItem()
        }
    }

    func move(clipID: UUID, to newIndex: Int) {
        guard let idx = project.videoTrack.clips.firstIndex(where: { $0.id == clipID }) else { return }
        let clip = project.videoTrack.clips.remove(at: idx)
        project.videoTrack.insert(clip, at: newIndex)
        rebuildPlayerItem()
    }

    // MARK: Playback

    func togglePlayback() {
        if isPlaying {
            player.pause()
        } else {
            if player.currentItem == nil { rebuildPlayerItem() }
            player.play()
        }
        isPlaying.toggle()
    }

    func seek(to seconds: Double) {
        let time = CMTime(seconds: seconds, preferredTimescale: 600)
        player.seek(to: time, toleranceBefore: .zero, toleranceAfter: .zero)
    }

    // MARK: Export

    func runExport(preset: ExportPreset) async {
        guard let url = exporter.savePanel() else { return }
        await exporter.export(project: project, preset: preset, to: url)
        if let error = exporter.lastError {
            statusMessage = error
        } else {
            statusMessage = "Exported to \(url.lastPathComponent)"
        }
    }

    // MARK: Internal

    private func rebuildPlayerItem() {
        Task {
            do {
                let built = try await CompositionBuilder.build(from: project)
                let item = AVPlayerItem(asset: built.composition)
                item.videoComposition = built.videoComposition
                item.audioMix = built.audioMix
                player.replaceCurrentItem(with: item)
            } catch {
                statusMessage = "Preview build failed: \(error.localizedDescription)"
            }
        }
    }
}
