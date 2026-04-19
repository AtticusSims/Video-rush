# Video Rush — Web

A browser-based video editor inspired by Adobe Premiere Rush. Runs
100% client-side: no server, no account, no upload. Import clips,
trim / split on a timeline, preview, and export to MP4 — all from the
browser, powered by **FFmpeg.wasm**.

## Live (GitHub Pages)

After the `Deploy Web App` workflow completes on the default branch,
the app is live at:

```
https://<your-github-user>.github.io/Video-rush/
```

Send that URL to anyone. They click, it loads, it works — nothing to
install. You can wrap the URL in a `.webloc` shortcut (macOS) or
`.url` shortcut (Windows) if you want a literal "double-click to open"
file.

### Enabling GitHub Pages

In the repo on GitHub: **Settings → Pages → Build and deployment →
Source = GitHub Actions**. That's it — future pushes to `main` that
touch `web/**` will auto-deploy.

## Local development

```bash
cd web
npm install
npm run dev
```

Open the printed `http://localhost:5173` URL. Vite sets the required
cross-origin isolation headers for dev.

## How export works

- On GitHub Pages we can't set `Cross-Origin-Opener-Policy` /
  `Cross-Origin-Embedder-Policy` response headers, which
  `SharedArrayBuffer` (and therefore FFmpeg.wasm) requires.
- `public/coi-serviceworker.js` works around this: a service worker
  registered on first load that re-writes the response headers on
  every same-origin request. After the first page load the app becomes
  "cross-origin isolated" and FFmpeg.wasm can run.
- Export builds a single filter graph that scales / pads each clip to
  the chosen preset (720p / 1080p / 4K), applies per-clip volume,
  concatenates, and encodes with `libx264 + aac` into MP4 at ~30 fps.

## Browser support

- Chrome / Edge / Arc 90+ — full support.
- Safari 16.4+ — works, slightly slower export.
- Firefox 112+ — works.

First export downloads ~30 MB of WASM from `unpkg`; subsequent
exports reuse the cached worker.
