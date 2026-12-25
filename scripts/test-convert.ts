// End-to-end check with ffmpeg.wasm (the same core the browser loads): generates a
// clip, converts it, and verifies the output's streams with ffprobe.
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { convertToTinyTV } from "../src/tinytv.ts";

const ffmpeg = new FFmpeg();
await ffmpeg.load();
const generated = await ffmpeg.exec([
  "-f", "lavfi", "-i", "testsrc2=size=640x360:rate=30:duration=5",
  "-f", "lavfi", "-i", "sine=frequency=440:duration=5",
  "-c:v", "libx264", "-c:a", "aac", "-shortest", "sample.mp4",
]);
if (generated !== 0) throw new Error("could not generate sample clip");

await convertToTinyTV(ffmpeg, "sample.mp4", "out.avi");
await ffmpeg.ffprobe(["-v", "error", "-show_streams", "-show_format", "-of", "json", "out.avi", "-o", "probe.json"]);
const probe = JSON.parse((await ffmpeg.readFile("probe.json", "utf8")) as string);
ffmpeg.terminate();

const v = probe.streams.find((s: any) => s.codec_type === "video");
const a = probe.streams.find((s: any) => s.codec_type === "audio");
const checks: [string, boolean][] = [
  ["container is AVI", probe.format.format_name === "avi"],
  ["video is mjpeg", v?.codec_name === "mjpeg"],
  ["video is 210x135", v?.width === 210 && v?.height === 135],
  ["video is 24 fps", v?.r_frame_rate === "24/1"],
  ["audio is pcm_u8", a?.codec_name === "pcm_u8"],
  ["audio is mono 10 kHz", a?.channels === 1 && a?.sample_rate === "10000"],
];
let ok = true;
for (const [name, pass] of checks) {
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}`);
  ok &&= pass;
}
process.exit(ok ? 0 : 1);
