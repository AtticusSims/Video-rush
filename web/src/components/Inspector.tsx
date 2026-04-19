import { useEditor } from '../store';
import { totalDuration } from '../types';

export function Inspector() {
  const { selectedClipId, findClip, project, setClipVolume } = useEditor();
  const clip = selectedClipId ? findClip(selectedClipId) : null;

  return (
    <div className="h-full flex flex-col">
      <div className="px-3 h-10 flex items-center border-b border-rush-edge font-semibold text-sm">
        Inspector
      </div>
      <div className="flex-1 overflow-y-auto p-3 text-sm space-y-4">
        {clip ? (
          <>
            <section>
              <h4 className="text-xs uppercase tracking-wide text-neutral-400 mb-2">Clip</h4>
              <Row label="Name" value={clip.name} />
              <Row label="Trim in" value={`${clip.sourceStart.toFixed(2)}s`} />
              <Row label="Length" value={`${clip.sourceDuration.toFixed(2)}s`} />
            </section>
            <section>
              <h4 className="text-xs uppercase tracking-wide text-neutral-400 mb-2">Audio</h4>
              <label className="block">
                <div className="flex justify-between text-neutral-300 mb-1">
                  <span>Volume</span>
                  <span>{clip.volume.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.01}
                  value={clip.volume}
                  onChange={(e) => setClipVolume(clip.id, Number(e.target.value))}
                  className="w-full accent-rush-accent"
                />
              </label>
            </section>
          </>
        ) : (
          <section>
            <h4 className="text-xs uppercase tracking-wide text-neutral-400 mb-2">Project</h4>
            <Row label="Name" value={project.name} />
            <Row label="Resolution" value={`${project.width}×${project.height}`} />
            <Row label="FPS" value={project.fps.toString()} />
            <Row label="Duration" value={`${totalDuration(project.videoTrack).toFixed(2)}s`} />
            <p className="mt-4 text-xs text-neutral-500">
              Select a clip in the timeline to edit its properties.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-1 border-b border-rush-edge/60 last:border-b-0">
      <span className="text-neutral-400">{label}</span>
      <span className="text-neutral-200 truncate ml-2">{value}</span>
    </div>
  );
}
