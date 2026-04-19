import { useEffect, useMemo, useRef } from 'react';
import { useEditor } from '../store';
import { totalDuration } from '../types';

/**
 * Sequential preview: keeps one <video> per unique video asset
 * pre-loaded, then shows the one whose clip is currently under the
 * playhead and syncs its `currentTime` to `sourceStart + (playhead - clipStart)`.
 * A rAF loop advances the playhead while playing so the UI stays in sync.
 */
export function Preview() {
  const { project, mediaBin, playhead, isPlaying, setPlayhead, setPlaying } = useEditor();
  const videoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  const videoAssets = useMemo(
    () => mediaBin.filter((a) => a.kind === 'video'),
    [mediaBin]
  );

  // Figure out which clip is active for the current playhead.
  const active = useMemo(() => {
    let offset = 0;
    for (const clip of project.videoTrack.clips) {
      const end = offset + clip.sourceDuration;
      if (playhead >= offset && playhead < end) {
        return {
          clip,
          localTime: playhead - offset,
          sourceTime: clip.sourceStart + (playhead - offset)
        };
      }
      offset = end;
    }
    return null;
  }, [project.videoTrack.clips, playhead]);

  const timelineDuration = totalDuration(project.videoTrack);

  // Sync the active video element's currentTime and play state.
  useEffect(() => {
    videoRefs.current.forEach((el) => {
      if (!el.paused) el.pause();
    });
    if (!active) return;
    const asset = mediaBin.find((a) => a.id === active.clip.assetId);
    if (!asset) return;
    const el = videoRefs.current.get(asset.id);
    if (!el) return;
    if (Math.abs(el.currentTime - active.sourceTime) > 0.1) {
      el.currentTime = active.sourceTime;
    }
    el.volume = active.clip.muted ? 0 : Math.min(1, active.clip.volume);
    if (isPlaying) {
      el.play().catch(() => { /* autoplay blocked; user gesture needed */ });
    }
  }, [active, isPlaying, mediaBin]);

  // rAF loop to advance the playhead while playing.
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastTsRef.current = null;
      return;
    }
    const tick = (ts: number) => {
      if (lastTsRef.current != null) {
        const dt = (ts - lastTsRef.current) / 1000;
        const next = playhead + dt;
        if (next >= timelineDuration) {
          setPlayhead(0);
          setPlaying(false);
          return;
        }
        setPlayhead(next);
      }
      lastTsRef.current = ts;
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastTsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, timelineDuration]);

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {project.videoTrack.clips.length === 0 && (
        <div className="text-neutral-500 text-sm">
          Add a clip to the timeline to preview
        </div>
      )}

      {videoAssets.map((asset) => {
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
