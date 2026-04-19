import { useRef, useState } from 'react';
import { useEditor } from '../store';
import { importFile } from '../lib/mediaImport';
import { exportProject, type ExportOptions } from '../lib/exporter';

export function Toolbar() {
  const fileRef = useRef<HTMLInputElement>(null);
  const {
    addAsset,
    setStatus,
    splitAtPlayhead,
    deleteSelectedClip,
    isPlaying,
    setPlaying,
    setPlayhead,
    timelineScale,
    setTimelineScale,
    project,
    mediaBin,
    selectedClipId
  } = useEditor();

  const [preset, setPreset] = useState<ExportOptions['preset']>('1080p');
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  const onImport = () => fileRef.current?.click();

  const onFiles = async (list: FileList | null) => {
    if (!list) return;
    setStatus('Importing…');
    for (const file of Array.from(list)) {
      try {
        const asset = await importFile(file);
        addAsset(asset);
      } catch (e) {
        setStatus(`Import failed: ${(e as Error).message}`);
        return;
      }
    }
    setStatus(`Imported ${list.length} file(s)`);
  };

  const onExport = async () => {
    if (project.videoTrack.clips.length === 0) {
      setStatus('Add a clip to the timeline before exporting.');
      return;
    }
    setExporting(true);
    setExportProgress(0);
    setStatus('Exporting… this runs entirely in your browser.');
    try {
      const blob = await exportProject(project, mediaBin, {
        preset,
        onProgress: setExportProgress
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name}-${preset}.mp4`;
      a.click();
      URL.revokeObjectURL(url);
      setStatus('Export complete.');
    } catch (e) {
      setStatus(`Export failed: ${(e as Error).message}`);
    } finally {
      setExporting(false);
      setExportProgress(0);
    }
  };

  return (
    <div className="flex items-center gap-2 px-3 h-12 border-b border-rush-edge bg-rush-panel text-sm">
      <input
        ref={fileRef}
        type="file"
        multiple
        accept="video/*,audio/*"
        className="hidden"
        onChange={(e) => onFiles(e.target.files)}
      />
      <ToolbarBtn onClick={onImport}>Import</ToolbarBtn>

      <Divider />

      <ToolbarBtn onClick={() => setPlayhead(0)}>⏮</ToolbarBtn>
      <ToolbarBtn onClick={() => setPlaying(!isPlaying)} wide>
        {isPlaying ? '❚❚' : '▶'}
      </ToolbarBtn>

      <Divider />

      <ToolbarBtn onClick={splitAtPlayhead}>Split</ToolbarBtn>
      <ToolbarBtn onClick={deleteSelectedClip} disabled={!selectedClipId}>
        Delete
      </ToolbarBtn>

      <div className="flex-1" />

      <div className="flex items-center gap-2 mr-2">
        <span className="text-neutral-400">Zoom</span>
        <input
          type="range"
          min={20}
          max={240}
          value={timelineScale}
          onChange={(e) => setTimelineScale(Number(e.target.value))}
          className="w-28 accent-rush-accent"
        />
      </div>

      <select
        value={preset}
        onChange={(e) => setPreset(e.target.value as ExportOptions['preset'])}
        className="bg-rush-bg border border-rush-edge rounded px-2 py-1 text-neutral-100"
      >
        <option>720p</option>
        <option>1080p</option>
        <option>4K</option>
      </select>

      <button
        onClick={onExport}
        disabled={exporting}
        className="bg-rush-accent hover:bg-rush-accent/80 disabled:opacity-40 text-white rounded px-3 py-1.5 font-medium"
      >
        {exporting ? `Exporting ${(exportProgress * 100).toFixed(0)}%` : 'Export MP4'}
      </button>
    </div>
  );
}

function ToolbarBtn({
  onClick,
  disabled,
  wide,
  children
}: {
  onClick: () => void;
  disabled?: boolean;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${wide ? 'w-10' : ''} bg-rush-bg hover:bg-rush-edge disabled:opacity-40 border border-rush-edge rounded px-3 py-1.5 text-neutral-200`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <div className="w-px h-6 bg-rush-edge" />;
}
