# Video Rush

A native macOS video editor inspired by Adobe Premiere Rush. Built with
SwiftUI and AVFoundation.

## Features

- Drag-and-drop media import (video and audio)
- Media bin with thumbnails and durations
- Timeline with separate video and audio tracks
- Zoomable ruler and red playhead indicator
- Trim handles on every clip (drag edges to shrink/extend)
- Split at playhead (⌘B)
- Delete selected clip (Delete key)
- Live preview via `AVPlayer` with periodic playhead sync
- Inspector panel for per-clip volume and trim info
- Export to MP4 in 720p / 1080p / 4K via `AVAssetExportSession`
- Keyboard shortcuts: Space (play/pause), ⌘I (import), ⌘E (export), ⌘B (split)

## Requirements

- macOS 13 Ventura or later
- Xcode 15+ (for SwiftUI, AVFoundation, async APIs)

## Run

```bash
# From the repo root:
open Package.swift      # opens the package in Xcode
# then press ⌘R to build and run.
```

Or from the command line:

```bash
swift run VideoRush
```

The first launch may ask you to allow file access when importing media.

## Project layout

```
Sources/VideoRush/
├── App/                 App entry point and menu commands
├── Models/              Project, Track, Clip, MediaAsset
├── Services/            Media import, AVComposition building, Exporter
├── ViewModels/          EditorViewModel (main state holder)
└── Views/               EditorView, Toolbar, MediaBin, Preview,
                         Timeline, Inspector
```

## Architecture

- `Project` holds the video and audio tracks and the render settings.
- `CompositionBuilder` turns a `Project` into an `AVMutableComposition` +
  `AVMutableVideoComposition` + `AVMutableAudioMix` so the same pipeline
  is used for both preview (`AVPlayerItem`) and export
  (`AVAssetExportSession`). Any edit triggers a rebuild of the player item.
- `EditorViewModel` is the `ObservableObject` that owns the project,
  media bin, playhead, and player. SwiftUI views bind directly to it.

## Roadmap

This is a functional starting point — good places to extend:

- Multi-track video (overlays, PIP)
- Transitions (cross-dissolve, dip-to-black)
- Title / text clips via `CALayer` overlays in `AVVideoComposition`
- Color / LUT adjustments
- Speed ramping (`scaleTimeRange`)
- Project save/load as JSON
- Waveform rendering on audio clips
