import AVFoundation
import AppKit

enum ExportPreset: String, CaseIterable, Identifiable {
    case p1080 = "1080p"
    case p720 = "720p"
    case p4K = "4K"

    var id: String { rawValue }

    var avPreset: String {
        switch self {
        case .p1080: return AVAssetExportPreset1920x1080
        case .p720: return AVAssetExportPreset1280x720
        case .p4K: return AVAssetExportPreset3840x2160
        }
    }
}

@MainActor
final class Exporter: ObservableObject {
    @Published var progress: Double = 0
    @Published var isExporting = false
    @Published var lastError: String?

    func savePanel() -> URL? {
        let panel = NSSavePanel()
        panel.allowedContentTypes = [.mpeg4Movie]
        panel.nameFieldStringValue = "Export.mp4"
        return panel.runModal() == .OK ? panel.url : nil
    }

    func export(project: Project, preset: ExportPreset, to url: URL) async {
        isExporting = true
        lastError = nil
        progress = 0
        defer { isExporting = false }

        do {
            let built = try await CompositionBuilder.build(from: project)
            guard let session = AVAssetExportSession(
                asset: built.composition,
                presetName: preset.avPreset
            ) else {
                lastError = "Unable to create export session."
                return
            }
            session.outputURL = url
            session.outputFileType = .mp4
            session.videoComposition = built.videoComposition
            session.audioMix = built.audioMix
            session.shouldOptimizeForNetworkUse = true

            let progressTask = Task { [weak session] in
                while let session, session.status == .waiting || session.status == .exporting {
                    await MainActor.run { self.progress = Double(session.progress) }
                    try? await Task.sleep(nanoseconds: 150_000_000)
                }
            }

            await withCheckedContinuation { (cont: CheckedContinuation<Void, Never>) in
                session.exportAsynchronously { cont.resume() }
            }
            progressTask.cancel()

            switch session.status {
            case .failed:
                lastError = session.error?.localizedDescription ?? "Export failed."
            case .completed:
                progress = 1
            default:
                break
            }
        } catch {
            lastError = error.localizedDescription
        }
    }
}
