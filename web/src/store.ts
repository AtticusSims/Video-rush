import { create } from 'zustand';
import type { Clip, MediaAsset, Project, Track } from './types';

const uid = () => Math.random().toString(36).slice(2, 10);

const emptyTrack = (kind: 'video' | 'audio'): Track => ({
  id: uid(),
  kind,
  clips: []
});

const emptyProject = (): Project => ({
  name: 'Untitled',
  width: 1920,
  height: 1080,
  fps: 30,
  videoTrack: emptyTrack('video'),
  audioTrack: emptyTrack('audio')
});

interface EditorState {
  project: Project;
  mediaBin: MediaAsset[];
  selectedClipId: string | null;
  playhead: number;           // seconds
  isPlaying: boolean;
  timelineScale: number;      // px per second
  statusMessage: string | null;

  // media
  addAsset: (asset: MediaAsset) => void;
  removeAsset: (id: string) => void;

  // timeline edits
  addClipFromAsset: (assetId: string) => void;
  selectClip: (id: string | null) => void;
  deleteSelectedClip: () => void;
  splitAtPlayhead: () => void;
  trimClip: (id: string, newStart: number, newDuration: number) => void;
  setClipVolume: (id: string, volume: number) => void;

  // playback
  setPlayhead: (t: number) => void;
  setPlaying: (p: boolean) => void;

  // ui
  setTimelineScale: (s: number) => void;
  setStatus: (msg: string | null) => void;

  newProject: () => void;
  findAsset: (id: string) => MediaAsset | undefined;
  findClip: (id: string) => Clip | undefined;
}

export const useEditor = create<EditorState>((set, get) => ({
  project: emptyProject(),
  mediaBin: [],
  selectedClipId: null,
  playhead: 0,
  isPlaying: false,
  timelineScale: 80,
  statusMessage: null,

  addAsset: (asset) => set((s) => ({ mediaBin: [...s.mediaBin, asset] })),
  removeAsset: (id) =>
    set((s) => ({ mediaBin: s.mediaBin.filter((a) => a.id !== id) })),

  addClipFromAsset: (assetId) => {
    const asset = get().mediaBin.find((a) => a.id === assetId);
    if (!asset) return;
    const clip: Clip = {
      id: uid(),
      assetId: asset.id,
      name: asset.name,
      sourceStart: 0,
      sourceDuration: Math.max(0.1, asset.duration),
      volume: 1,
      muted: false
    };
    set((s) => {
      const track = asset.kind === 'video' ? s.project.videoTrack : s.project.audioTrack;
      const nextTrack = { ...track, clips: [...track.clips, clip] };
      return {
        project: {
          ...s.project,
          [asset.kind === 'video' ? 'videoTrack' : 'audioTrack']: nextTrack
        } as Project
      };
    });
  },

  selectClip: (id) => set({ selectedClipId: id }),

  deleteSelectedClip: () => {
    const id = get().selectedClipId;
    if (!id) return;
    set((s) => ({
      project: {
        ...s.project,
        videoTrack: { ...s.project.videoTrack, clips: s.project.videoTrack.clips.filter((c) => c.id !== id) },
        audioTrack: { ...s.project.audioTrack, clips: s.project.audioTrack.clips.filter((c) => c.id !== id) }
      },
      selectedClipId: null
    }));
  },

  splitAtPlayhead: () => {
    const { playhead, project } = get();
    let offset = 0;
    const clips = [...project.videoTrack.clips];
    for (let i = 0; i < clips.length; i++) {
      const clip = clips[i];
      const end = offset + clip.sourceDuration;
      if (playhead > offset + 0.05 && playhead < end - 0.05) {
        const splitAt = playhead - offset;
        const left: Clip = { ...clip, sourceDuration: splitAt };
        const right: Clip = {
          ...clip,
          id: uid(),
          sourceStart: clip.sourceStart + splitAt,
          sourceDuration: clip.sourceDuration - splitAt
        };
        clips.splice(i, 1, left, right);
        set({ project: { ...project, videoTrack: { ...project.videoTrack, clips } } });
        return;
      }
      offset = end;
    }
  },

  trimClip: (id, newStart, newDuration) => {
    set((s) => {
      const map = (c: Clip) =>
        c.id === id
          ? { ...c, sourceStart: Math.max(0, newStart), sourceDuration: Math.max(0.1, newDuration) }
          : c;
      return {
        project: {
          ...s.project,
          videoTrack: { ...s.project.videoTrack, clips: s.project.videoTrack.clips.map(map) },
          audioTrack: { ...s.project.audioTrack, clips: s.project.audioTrack.clips.map(map) }
        }
      };
    });
  },

  setClipVolume: (id, volume) => {
    set((s) => {
      const map = (c: Clip) => (c.id === id ? { ...c, volume } : c);
      return {
        project: {
          ...s.project,
          videoTrack: { ...s.project.videoTrack, clips: s.project.videoTrack.clips.map(map) },
          audioTrack: { ...s.project.audioTrack, clips: s.project.audioTrack.clips.map(map) }
        }
      };
    });
  },

  setPlayhead: (t) => set({ playhead: Math.max(0, t) }),
  setPlaying: (p) => set({ isPlaying: p }),
  setTimelineScale: (s) => set({ timelineScale: Math.max(20, Math.min(240, s)) }),
  setStatus: (msg) => set({ statusMessage: msg }),

  newProject: () =>
    set({
      project: emptyProject(),
      mediaBin: [],
      selectedClipId: null,
      playhead: 0,
      isPlaying: false
    }),

  findAsset: (id) => get().mediaBin.find((a) => a.id === id),
  findClip: (id) => {
    const { project } = get();
    return (
      project.videoTrack.clips.find((c) => c.id === id) ??
      project.audioTrack.clips.find((c) => c.id === id)
    );
  }
}));
