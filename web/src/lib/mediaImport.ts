import type { MediaAsset } from '../types';

const uid = () => Math.random().toString(36).slice(2, 10);

export async function importFile(file: File): Promise<MediaAsset> {
  const url = URL.createObjectURL(file);
  const isVideo = file.type.startsWith('video/') || /\.(mp4|mov|m4v|webm)$/i.test(file.name);
  const isAudio = file.type.startsWith('audio/') || /\.(mp3|wav|m4a|aac)$/i.test(file.name);

  if (!isVideo && !isAudio) {
    throw new Error(`Unsupported file: ${file.name}`);
  }

  if (isVideo) {
    const { duration, width, height } = await probeVideo(url);
    const thumbnail = await generateThumbnail(url);
    return {
      id: uid(),
      name: file.name,
      kind: 'video',
      duration,
      width,
      height,
      url,
      file,
      thumbnail
    };
  }

  const duration = await probeAudio(url);
  return {
    id: uid(),
    name: file.name,
    kind: 'audio',
    duration,
    width: 0,
    height: 0,
    url,
    file
  };
}

function probeVideo(url: string): Promise<{ duration: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.src = url;
    video.onloadedmetadata = () => {
      resolve({
        duration: isFinite(video.duration) ? video.duration : 0,
        width: video.videoWidth,
        height: video.videoHeight
      });
    };
    video.onerror = () => reject(new Error('Failed to load video metadata'));
  });
}

function probeAudio(url: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const audio = document.createElement('audio');
    audio.preload = 'metadata';
    audio.src = url;
    audio.onloadedmetadata = () => resolve(isFinite(audio.duration) ? audio.duration : 0);
    audio.onerror = () => reject(new Error('Failed to load audio metadata'));
  });
}

function generateThumbnail(url: string): Promise<string | undefined> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.muted = true;
    video.crossOrigin = 'anonymous';
    video.src = url;
    video.currentTime = 0.1;
    video.onloadeddata = () => {
      try {
        const canvas = document.createElement('canvas');
        const w = 320;
        const h = Math.round((video.videoHeight / video.videoWidth) * w) || 180;
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(video, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      } catch {
        resolve(undefined);
      }
    };
    video.onerror = () => resolve(undefined);
  });
}
