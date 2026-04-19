import { useEffect } from 'react';
import { Toolbar } from './components/Toolbar';
import { MediaBin } from './components/MediaBin';
import { Preview } from './components/Preview';
import { Timeline } from './components/Timeline';
import { Inspector } from './components/Inspector';
import { StatusBar } from './components/StatusBar';
import { useEditor } from './store';

export default function App() {
  const { splitAtPlayhead, deleteSelectedClip, setPlaying, isPlaying } = useEditor();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying(!isPlaying);
      } else if (e.key === 'b' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        splitAtPlayhead();
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        deleteSelectedClip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [splitAtPlayhead, deleteSelectedClip, setPlaying, isPlaying]);

  return (
    <div className="flex flex-col h-full w-full bg-rush-bg text-neutral-100">
      <Toolbar />
      <div className="flex flex-1 min-h-0">
        <aside className="w-64 border-r border-rush-edge bg-rush-panel flex-shrink-0">
          <MediaBin />
        </aside>
        <main className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 min-h-0 bg-black">
            <Preview />
          </div>
          <div className="h-[260px] border-t border-rush-edge bg-rush-panel">
            <Timeline />
          </div>
        </main>
        <aside className="w-72 border-l border-rush-edge bg-rush-panel flex-shrink-0">
          <Inspector />
        </aside>
      </div>
      <StatusBar />
    </div>
  );
}
