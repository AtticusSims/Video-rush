import { useRef } from 'react';
import { useEditor } from '../store';
import { importFile } from '../lib/mediaImport';

export function MediaBin() {
  const fileRef = useRef<HTMLInputElement>(null);
  const { mediaBin, addAsset, addClipFromAsset, setStatus } = useEditor();

  const onFiles = async (list: FileList | null) => {
    if (!list) return;
    for (const file of Array.from(list)) {
      try {
        const asset = await importFile(file);
        addAsset(asset);
      } catch (e) {
        setStatus(`Import failed: ${(e as Error).message}`);
      }
    }
  };

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    await onFiles(e.dataTransfer.files);
  };

  return (
    <div
      className="h-full flex flex-col"
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
    >
      <div className="flex items-center justify-between px-3 h-10 border-b border-rush-edge">
        <span className="font-semibold text-sm">Media</span>
        <button
          onClick={() => fileRef.current?.click()}
          className="text-neutral-300 hover:text-white px-2"
          aria-label="Add media"
        >
          +
        </button>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="video/*,audio/*"
          className="hidden"
          onChange={(e) => onFiles(e.target.files)}
        />
      </div>

      {mediaBin.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-4 text-neutral-500 text-sm">
          <div className="text-3xl mb-2">🎞️</div>
          Drag videos here, or click +
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-2 grid grid-cols-2 gap-2 content-start">
          {mediaBin.map((asset) => (
            <button
              key={asset.id}
              onDoubleClick={() => addClipFromAsset(asset.id)}
              className="group text-left bg-rush-bg border border-rush-edge rounded overflow-hidden hover:border-rush-accent"
              title="Double-click to add to timeline"
            >
              <div className="aspect-video bg-black flex items-center justify-center relative">
                {asset.thumbnail ? (
                  <img src={asset.thumbnail} alt={asset.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl">{asset.kind === 'video' ? '🎬' : '🔊'}</span>
                )}
                <span className="absolute bottom-1 right-1 text-[10px] bg-black/70 px-1 rounded">
                  {formatTime(asset.duration)}
                </span>
              </div>
              <div className="px-2 py-1 text-xs truncate">{asset.name}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}
