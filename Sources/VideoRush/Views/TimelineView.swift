import SwiftUI

struct TimelineView: View {
    @EnvironmentObject var editor: EditorViewModel

    var pixelsPerSecond: Double { editor.timelineScale }

    var body: some View {
        ScrollView([.horizontal, .vertical]) {
            VStack(alignment: .leading, spacing: 6) {
                TimeRuler(pixelsPerSecond: pixelsPerSecond,
                          totalDuration: max(30, editor.project.videoTrack.totalDuration + 10))
                    .frame(height: 24)
                    .overlay(alignment: .topLeading) {
                        PlayheadLine(
                            offset: editor.playhead * pixelsPerSecond,
                            height: 220
                        )
                    }

                ClipLane(kind: .video)
                ClipLane(kind: .audio)

                Spacer(minLength: 20)
            }
            .padding(12)
            .frame(minWidth: 800, alignment: .leading)
            .contentShape(Rectangle())
            .gesture(
                DragGesture(minimumDistance: 0)
                    .onEnded { value in
                        let seconds = max(0, (value.location.x - 12) / pixelsPerSecond)
                        editor.seek(to: seconds)
                    }
            )
        }
        .background(Color(nsColor: .underPageBackgroundColor))
    }
}

private struct TimeRuler: View {
    let pixelsPerSecond: Double
    let totalDuration: Double

    var body: some View {
        Canvas { ctx, size in
            let step = niceStep(for: pixelsPerSecond)
            var t: Double = 0
            while t <= totalDuration {
                let x = t * pixelsPerSecond
                var path = Path()
                path.move(to: CGPoint(x: x, y: size.height))
                path.addLine(to: CGPoint(x: x, y: size.height - 8))
                ctx.stroke(path, with: .color(.secondary))
                let label = formatTime(t)
                ctx.draw(Text(label).font(.caption2).foregroundStyle(.secondary),
                         at: CGPoint(x: x + 2, y: 8), anchor: .leading)
                t += step
            }
        }
    }

    private func niceStep(for pps: Double) -> Double {
        if pps > 160 { return 0.5 }
        if pps > 80 { return 1 }
        if pps > 40 { return 2 }
        if pps > 20 { return 5 }
        return 10
    }

    private func formatTime(_ s: Double) -> String {
        let m = Int(s) / 60
        let sec = Int(s) % 60
        return String(format: "%d:%02d", m, sec)
    }
}

private struct PlayheadLine: View {
    let offset: Double
    let height: Double

    var body: some View {
        Rectangle()
            .fill(Color.red)
            .frame(width: 1.5, height: height)
            .offset(x: offset, y: 0)
            .allowsHitTesting(false)
    }
}

private struct ClipLane: View {
    @EnvironmentObject var editor: EditorViewModel
    let kind: Track.Kind

    var clips: [Clip] {
        kind == .video ? editor.project.videoTrack.clips : editor.project.audioTrack.clips
    }

    var body: some View {
        HStack(alignment: .center, spacing: 0) {
            Image(systemName: kind == .video ? "film" : "waveform")
                .frame(width: 20)
                .foregroundStyle(.secondary)
            HStack(spacing: 2) {
                ForEach(Array(clips.enumerated()), id: \.element.id) { _, clip in
                    ClipBlock(clip: clip, kind: kind)
                }
            }
        }
        .frame(height: kind == .video ? 72 : 48)
    }
}

private struct ClipBlock: View {
    @EnvironmentObject var editor: EditorViewModel
    let clip: Clip
    let kind: Track.Kind

    @State private var dragTrimLeft: Double = 0
    @State private var dragTrimRight: Double = 0

    var isSelected: Bool { editor.selectedClipID == clip.id }

    var width: Double {
        max(24, (clip.trimmedDuration + dragTrimRight - dragTrimLeft) * editor.timelineScale)
    }

    var body: some View {
        ZStack(alignment: .leading) {
            RoundedRectangle(cornerRadius: 6)
                .fill(kind == .video
                      ? LinearGradient(colors: [.blue.opacity(0.7), .purple.opacity(0.6)], startPoint: .topLeading, endPoint: .bottomTrailing)
                      : LinearGradient(colors: [.green.opacity(0.6), .teal.opacity(0.6)], startPoint: .topLeading, endPoint: .bottomTrailing))

            Text(clip.name)
                .font(.caption)
                .foregroundStyle(.white)
                .lineLimit(1)
                .padding(.horizontal, 8)

            HStack {
                TrimHandle()
                    .gesture(DragGesture()
                        .onChanged { v in dragTrimLeft = v.translation.width / editor.timelineScale }
                        .onEnded { v in
                            let delta = v.translation.width / editor.timelineScale
                            editor.trim(
                                clipID: clip.id,
                                newStart: clip.sourceStart + delta,
                                newDuration: clip.sourceDuration - delta
                            )
                            dragTrimLeft = 0
                        })
                Spacer()
                TrimHandle()
                    .gesture(DragGesture()
                        .onChanged { v in dragTrimRight = v.translation.width / editor.timelineScale }
                        .onEnded { v in
                            let delta = v.translation.width / editor.timelineScale
                            editor.trim(
                                clipID: clip.id,
                                newStart: clip.sourceStart,
                                newDuration: clip.sourceDuration + delta
                            )
                            dragTrimRight = 0
                        })
            }
        }
        .overlay(
            RoundedRectangle(cornerRadius: 6)
                .stroke(isSelected ? Color.yellow : Color.white.opacity(0.1), lineWidth: isSelected ? 2 : 1)
        )
        .frame(width: width)
        .contentShape(Rectangle())
        .onTapGesture { editor.selectedClipID = clip.id }
    }
}

private struct TrimHandle: View {
    var body: some View {
        Rectangle()
            .fill(Color.white.opacity(0.75))
            .frame(width: 6)
            .cornerRadius(1)
            .padding(.vertical, 6)
            .onHover { inside in
                if inside { NSCursor.resizeLeftRight.push() } else { NSCursor.pop() }
            }
    }
}
