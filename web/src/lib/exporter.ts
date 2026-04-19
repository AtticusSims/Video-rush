import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import type { Project, MediaAsset } from '../types';

const FFMPEG_BASE = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';

let ffmpegInstance: FFmpeg | null = null;

async function getFFmpeg(onLog?: (line: string) => void): Promise<FFmpeg> {
  if (ffmpegInstance) return ffmpegInstance;
  const ff = new FFmpeg();
  if (onLog) ff.on('log', ({ message }) => onLog(message));
  await ff.load({
    coreURL: await toBlobURL(`${FFMPEG_BASE}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${FFMPEG_BASE}/ffmpeg-core.wasm`, 'application/wasm')
  });
  ffmpegInstance = ff;
  return ff;
}

export interface ExportOptions {
  preset: '720p' | '1080p' | '4K';
  onProgress?: (ratio: number) => void;
  onLog?: (line: string) => void;
}

const presetSize: Record<ExportOptions['preset'], { w: number; h: number; bitrate: string }> = {
  '720p': { w: 1280, h: 720, bitrate: '4M' },
  '1080p': { w: 1920, h: 1080, bitrate: '8M' },
  '4K': { w: 3840, h: 2160, bitrate: '30M' }
};

/**
 * Export the project to an MP4 blob.
 *
 * Strategy: write every source file into the ffmpeg virtual FS,
 * use `-ss` / `-t` to trim each clip, then concatenate via the
 * `concat` filter with `scale` + `setsar` normalisation so clips of
 * different sizes line up. Audio uses `volume` + `amix`/`concat`.
 */
export async function exportProject(
  project: Project,
  assets: MediaAsset[],
  options: ExportOptions
): Promise<Blob> {
  const ff = await getFFmpeg(options.onLog);
  const { w, h, bitrate } = presetSize[options.preset];

  const videoClips = project.videoTrack.clips;
  if (videoClips.length === 0) {
    throw new Error('Timeline is empty — add a clip before exporting.');
  }

  ff.on('progress', ({ progress }) => {
    options.onProgress?.(Math.max(0, Math.min(1, progress)));
  });

  // Write inputs to the virtual FS, de-duplicated by asset id.
  const assetInputIndex = new Map<string, number>();
  let nextIdx = 0;
  for (const clip of videoClips) {
    if (assetInputIndex.has(clip.assetId)) continue;
    const asset = assets.find((a) => a.id === clip.assetId);
    if (!asset) throw new Error(`Missing asset for clip ${clip.name}`);
    const fileName = `input_${nextIdx}.${guessExtension(asset.file.name)}`;
    await ff.writeFile(fileName, await fetchFile(asset.file));
    assetInputIndex.set(clip.assetId, nextIdx);
    nextIdx++;
  }

  // Build the filter graph.
  const args: string[] = [];
  const filterParts: string[] = [];
  const concatInputs: string[] = [];

  for (let i = 0; i < videoClips.length; i++) {
    const clip = videoClips[i];
    const idx = assetInputIndex.get(clip.assetId)!;
    const fileName = `input_${idx}.${guessExtension(
      assets.find((a) => a.id === clip.assetId)!.file.name
    )}`;
    args.push('-ss', clip.sourceStart.toFixed(3), '-t', clip.sourceDuration.toFixed(3), '-i', fileName);
  }

  videoClips.forEach((clip, i) => {
    const v = `v${i}`;
    const a = `a${i}`;
    filterParts.push(
      `[${i}:v]scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:black,setsar=1,fps=${project.fps}[${v}]`
    );
    // Normalise audio to stereo 48k and apply per-clip gain.
    filterParts.push(
      `[${i}:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=${clip.muted ? 0 : clip.volume.toFixed(2)}[${a}]`
    );
    // concat wants streams interleaved per segment: [v0][a0][v1][a1]…
    concatInputs.push(`[${v}][${a}]`);
  });

  filterParts.push(
    `${concatInputs.join('')}concat=n=${videoClips.length}:v=1:a=1[vout][aout]`
  );

  const filterComplex = filterParts.join(';');
  const output = 'output.mp4';

  const runArgs = [
    ...args,
    '-filter_complex', filterComplex,
    '-map', '[vout]',
    '-map', '[aout]',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-preset', 'veryfast',
    '-b:v', bitrate,
    '-c:a', 'aac',
    '-b:a', '192k',
    '-movflags', '+faststart',
    output
  ];

  await ff.exec(runArgs);
  const data = (await ff.readFile(output)) as Uint8Array;

  // Cleanup on the virtual FS.
  try {
    await ff.deleteFile(output);
    for (let i = 0; i < nextIdx; i++) {
      const anyExt = ['mp4', 'mov', 'webm', 'mkv', 'm4v', 'mp3', 'wav', 'm4a', 'aac'];
      for (const ext of anyExt) {
        try { await ff.deleteFile(`input_${i}.${ext}`); } catch { /* noop */ }
      }
    }
  } catch {
    /* cleanup is best-effort */
  }

  return new Blob([data.buffer as ArrayBuffer], { type: 'video/mp4' });
}

function guessExtension(name: string): string {
  const m = name.toLowerCase().match(/\.([a-z0-9]+)$/);
  return m ? m[1] : 'mp4';
}
