import { defineConfig } from "vite";

export default defineConfig({
  // Relative asset URLs, so the site works under https://<user>.github.io/<repo>/.
  base: "./",
  // ffmpeg.wasm spawns its worker with new URL(..., import.meta.url), which
  // dependency pre-bundling breaks.
  optimizeDeps: { exclude: ["@ffmpeg/ffmpeg", "@ffmpeg/util"] },
});
