# TinyTV 2 Video Converter (browser)

Converts videos for the [TinyTV 2](https://tinytv.us/) entirely in the browser. Choose a
file and a TinyTV-ready `.avi` downloads. Nothing is uploaded, and there is no server:
the site is static files on GitHub Pages, and conversion runs in
[ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm).

It uses the same FFmpeg settings as the official
[TinyTVConverterApp](https://github.com/TinyCircuits/TinyTVConverterApp) defaults for the TinyTV 2:
210×135 MJPEG at 24 fps, 10 kHz mono 8-bit PCM audio, letterboxed, with audio normalized to the
source's peak level. These live in [`src/tinytv.ts`](src/tinytv.ts).

## Development

```sh
npm install
npm run dev      # local dev server
npm test         # converts a generated clip with ffmpeg.wasm in Node
npm run build    # static site in dist/
```

## Deploying

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `main`.
In the repository settings, under **Pages**, set **Source** to **GitHub Actions**.

## Limitations

- Pages can't send the headers multi-threaded ffmpeg.wasm needs, so conversion is
  single-threaded. It is slower than the desktop app.
- The page downloads a ~35 MB WebAssembly file when it opens. The browser caches it after the first visit.
- The finished `.avi` is held in memory before it downloads, so very long videos
  (multiple hours) may run out of memory.

## License

GPL-3.0-or-later, the same as the upstream app. ffmpeg.wasm's core is GPL-2.0-or-later.
