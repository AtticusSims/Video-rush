export type MediaKind = 'video' | 'audio';

export interface MediaAsset {
  id: string;
  name: string;
  kind: MediaKind;
  duration: number;        // seconds
  width: number;
  height: number;
  url: string;             // object URL
  file: File;
  thumbnail?: string;      // data URL
}

export interface Clip {
  id: string;
  assetId: string;
  name: string;
  sourceStart: number;     // trim-in within the asset
  sourceDuration: number;  // length used
  volume: number;          // 0..2
  muted: boolean;
}

export interface Track {
  id: string;
  kind: MediaKind;
  clips: Clip[];
}

export interface Project {
  name: string;
  width: number;
  height: number;
  fps: number;
  videoTrack: Track;
  audioTrack: Track;
}

export const totalDuration = (t: Track): number =>
  t.clips.reduce((sum, c) => sum + c.sourceDuration, 0);
