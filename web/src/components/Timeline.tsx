import { useRef } from 'react';
import { useEditor } from '../store';
import { totalDuration, type Clip } from '../types';

export function Timeline() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const {
    project,
    timelineScale,
    playhead,
    setPlayhead,
    selectedClipId,
    selectClip
  } = useEditor();

  const totalSec = Math.max(30, totalDuration(project.videoTrack) + 10);
  const contentWidth = totalSec * timelineScale;

  const onRulerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    setPlayhead(x / timelineScale);
  };

  return (
    <div className="h-full flex flex-col">
      <div
        ref={scrollRef}
        className="flex-1 overflow-x-auto overflow-y-auto relative"
        onClick={() => selectClip(null)}
      >
        <div style={{ width: contentWidth }} className="relative select-none">
          <Ruler totalSec={totalSec} pxPerSec={timelineScale} onClick={onRulerClick} />

          <Lane kind="video" clips={project.videoTrack.clips} pxPerSec={timelineScale} selected={selectedClipId} />
          <Lane kind="audio" clips={project.audioTrack.clips} pxPerSec={timelineScale} selected={selectedClipId} />

          <div
            className="absolute top-0 bottom-0 w-0.5 bg-red-500 pointer-events-none"
            style={{ left: playhead * timelineScale }}
          />
        </div>
      </div>
    </div>
  );
}

function Ruler({
  totalSec,
  pxPerSec,
  onClick
}: {
  totalSec: number;
  pxPerSec: number;
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}) {
  const step = pxPerSec > 160 ? 0.5 : pxPerSec > 80 ? 1 : pxPerSec > 40 ? 2 : pxPerSec > 20 ? 5 : 10;
  const ticks: number[] = [];
  for (let t = 0; t <= totalSec; t += step) ticks.push(t);

  return (
    <div
      onClick={onClick}
      className="h-6 border-b border-rush-edge bg-rush-panel relative cursor-pointer"
    >
      {ticks.map((t) => (
        <div key={t} className="absolute top-0 bottom-0" style={{ left: t * pxPerSec }}>
          <div className="w-px h-2 bg-neutral-500 mt-auto" style={{ marginTop: 16 }} />
          <div className="text-[10px] text-neutral-400 pl-0.5">
            {Math.floor(t / 60)}:{Math.floor(t % 60).toString().padStart(2, '0')}
          </div>
        </div>
      ))}
    </div>
  );
}

function Lane({
  kind,
  clips,
  pxPerSec,
  selected
}: {
  kind: 'video' | 'audio';
  clips: Clip[];
  pxPerSec: number;
  selected: string | null;
}) {
  let offset = 0;
  return (
    <div
      className={`relative border-b border-rush-edge ${kind === 'video' ? 'h-[72px]' : 'h-[48px]'} bg-neutral-900/40`}
    >
      {clips.map((clip) => {
        const left = offset * pxPerSec;
        const width = clip.sourceDuration * pxPerSec;
        offset += clip.sourceDuration;
        return (
          <ClipBlock
            key={clip.id}
            clip={clip}
            left={left}
            width={width}
            kind={kind}
            pxPerSec={pxPerSec}
            isSelected={clip.id === selected}
          />
        );
      })}
    </div>
  );
}

function ClipBlock({
  clip,
  left,
  width,
  kind,
  pxPerSec,
  isSelected
}: {
  clip: Clip;
  left: number;
  width: number;
  kind: 'video' | 'audio';
  pxPerSec: number;
  isSelected: boolean;
}) {
  const { selectClip, trimClip } = useEditor();

  const onTrim = (side: 'left' | 'right', startEvent: React.PointerEvent) => {
    startEvent.preventDefault();
    startEvent.stopPropagation();
    const startX = startEvent.clientX;
    const startSourceStart = clip.sourceStart;
    const startDuration = clip.sourceDuration;

    const onMove = (e: PointerEvent) => {
      const dx = (e.clientX - startX) / pxPerSec;
      if (side === 'left') {
        trimClip(clip.id, startSourceStart + dx, startDuration - dx);
      } else {
        trimClip(clip.id, startSourceStart, startDuration + dx);
      }
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const gradient =
    kind === 'video'
      ? 'bg-gradient-to-br from-indigo-500/80 to-purple-600/80'
      : 'bg-gradient-to-br from-emerald-500/70 to-teal-600/70';

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        selectClip(clip.id);
      }}
      className={`absolute top-1 bottom-1 rounded border ${
        isSelected ? 'border-yellow-300 ring-1 ring-yellow-300' : 'border-white/10'
      } ${gradient} cursor-pointer overflow-hidden`}
      style={{ left, width }}
    >
      <div className="px-2 py-1 text-xs text-white truncate">{clip.name}</div>
      <div
        onPointerDown={(e) => onTrim('left', e)}
        className="absolute left-0 top-0 bottom-0 w-1.5 cursor-ew-resize bg-white/40 hover:bg-white/70"
      />
      <div
        onPointerDown={(e) => onTrim('right', e)}
        className="absolute right-0 top-0 bottom-0 w-1.5 cursor-ew-resize bg-white/40 hover:bg-white/70"
      />
    </div>
  );
}
