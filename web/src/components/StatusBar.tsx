import { useEditor } from '../store';
import { totalDuration } from '../types';

export function StatusBar() {
  const { statusMessage, playhead, project } = useEditor();

  return (
    <div className="h-7 border-t border-rush-edge bg-rush-panel flex items-center px-3 text-xs text-neutral-400 gap-2">
      <span className="truncate">{statusMessage ?? 'Ready'}</span>
      <div className="flex-1" />
      <span className="font-mono">{formatTimecode(playhead)}</span>
      <span className="text-neutral-600">/</span>
      <span className="font-mono">{formatTimecode(totalDuration(project.videoTrack))}</span>
    </div>
  );
}

function formatTimecode(seconds: number) {
  const total = Math.max(0, seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total / 60) % 60);
  const s = Math.floor(total % 60);
  const f = Math.floor((total - Math.floor(total)) * 30);
  return `${pad(h)}:${pad(m)}:${pad(s)}:${pad(f)}`;
}
function pad(n: number) { return n.toString().padStart(2, '0'); }
