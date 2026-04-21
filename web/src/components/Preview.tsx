import { useEffect, useMemo, useRef } from 'react';
import { useEditor } from '../store';
import { totalDuration } from '../types';

/**
 * Sequential preview.
 *
 * We keep one <video> per unique video asset pre-loaded and show the one
 * whose clip is currently under the playhead. Playback strategy:
 *
 *   - Switching clips / manual seeking writes `currentTime` on the
 *     underlying <video>. This only happens on real transitions, not
 *     every frame.
 *   - While playing we let the <video> play naturally and drive the
 *     timeline playhead *from* its `currentTime` via rAF, rather than
 *     advancing the playhead in code and forcing the video to follow.
 *   - When a clip ends we jump the playhead past its end so the next
 *     clip takes over.
 */
export function Preview() {
  const project = useEditor((s) => s.project);
  const mediaBin = useEditor((s) => s.mediaBin);
  const playhead = useEditor((s) => s.playhead);
  const isPlaying = useEditor((s) => s.isPlaying);
  const setPlayhead = useEditor((s) => s.setPlayhead);
  const setPlaying = useEditor((s) => s.setPlaying);

  const videoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());
  const seekingFromStateRef = useRef(false);

  const active = useMemo(() => {
    let offset = 0;
    for (const clip of project.videoTrack.clips) {
      const end = offset + clip.sourceDuration;
      if (playhead >= offset && playhead < end) {
        return {
          clip,
          clipStart: offset,
          sourceTime: clip.sourceStart + (playhead - offset)
        };
      }
      offset = end;
    }
    return null;
  }, [project.videoTrack.clips, playhead]);

  const activeClipId = active?.clip.id ?? null;
  const activeAssetId = active?.clip.assetId ?? null;

  // When the active CLIP changes, pause others and hard-sync the new video.
  useEffect(() => {
    videoRefs.current.forEach((el, assetId) => {
      if (assetId !== activeAssetId && !el.paused) el.pause();
    });
    if (!active) return;
    const el = videoRefs.current.get(active.clip.assetId);
    if (!el) return;
    seekingFromStateRef.current = true;
    el.currentTime = active.sourceTime;
    el.volume = active.clip.muted ? 0 : Math.min(1, active.clip.volume);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeClipId]);

  // React to play/pause toggles.
  useEffect(() => {
    if (!active) return;
    const el = videoRefs.current.get(active.clip.assetId);
    if (!el) return;
    if (isPlaying) {
      el.play().catch(() => { /* autoplay blocked until user gesture */ });
    } else {
      el.pause();
    }
  }, [isPlaying, activeAssetId, active]);

  // While playing, advance the timeline playhead from the <video>'s
  // real currentTime. Uses `getState()` to avoid stale closures.
  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    const tick = () => {
      const state = useEditor.getState();
      let offset = 0;
      let current: { clip: typeof state.project.videoTrack.clips[number]; start: number } | null = null;
      for (const c of state.project.videoTrack.clips) {
        const end = offset + c.sourceDuration;
        if (state.playhead >= offset && state.playhead < end) {
          current = { clip: c, start: offset };
          break;
        }
        offset = end;
      }

      if (!current) {
        setPlaying(false);
        setPlayhead(0);
        return;
      }

      const el = videoRefs.current.get(current.clip.assetId);
      if (el && !el.paused) {
        const localTime = el.currentTime - current.clip.sourceStart;
        if (localTime >= current.clip.sourceDuration - 0.02) {
          const nextPlayhead = current.start + current.clip.sourceDuration + 0.005;
          if (nextPlayhead >= totalDuration(state.project.videoTrack)) {
            setPlaying(false);
            setPlayhead(0);
          } else {
            setPlayhead(nextPlayhead);
          }
        } else if (localTime >= 0) {
          setPlayhead(current.start + localTime);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, setPlayhead, setPlaying]);

  // Manual seeks (playhead changes while paused): sync the <video>.
  useEffect(() => {
    if (isPlaying) return;
    if (!active) return;
    if (seekingFromStateRef.current) {
      seekingFromStateRef.current = false;
      return;
    }
    const el = videoRefs.current.get(active.clip.assetId);
    if (!el) return;
    if (Math.abs(el.currentTime - active.sourceTime) > 0.15) {
      el.currentTime = active.sourceTime;
    }
  }, [playhead, isPlaying, active]);

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {project.videoTrack.clips.length === 0 && (
        <div className="text-neutral-500 text-sm">
          Add a clip to the timeline to preview
        </div>
      )}

      {mediaBin
        .filter((a) => a.kind === 'video')
        .map((asset) => {
          const isActive = active && active.clip.assetId === asset.id;
          return (
            <video
              key={asset.id}
              ref={(el) => {
                if (el) videoRefs.current.set(asset.id, el);
                else videoRefs.current.delete(asset.id);
              }}
              src={asset.url}
              playsInline
              preload="auto"
              className={`max-w-full max-h-full ${isActive ? '' : 'hidden'}`}
            />
          );
        })}
    </div>
  );
}
