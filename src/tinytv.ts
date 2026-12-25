// Converts video for the TinyTV 2 with the official TinyTVConverterApp's defaults:
// AVI container, "Contain/Letterbox" scaling, normalized audio.
// https://github.com/TinyCircuits/TinyTVConverterApp (FFMPEGCommands.py, TinyTVConverter.py)
import type { FFmpeg, LogEvent } from "@ffmpeg/ffmpeg";

const VIDEO_FILTER =
  "scale=210:135:force_original_aspect_ratio=decrease,format=yuv444p," +
  "pad=210:135:(ow-iw)/2:(oh-ih)/2,format=yuv420p,hqdn3d";

// Used by both passes, so the measured peak matches the converted audio.
const AUDIO_FILTER = "aresample=10000,aresample=async=1000,aresample=osf=u8,asetnsamples=n=210:p=0";

async function exec(ffmpeg: FFmpeg, args: string[]): Promise<{ code: number; log: string[] }> {
  const log: string[] = [];
  const listener = ({ message }: LogEvent) => log.push(message);
  ffmpeg.on("log", listener);
  try {
    return { code: await ffmpeg.exec(args), log };
  } finally {
    ffmpeg.off("log", listener);
  }
}

/** Converts `input` (already in ffmpeg's filesystem) to a TinyTV 2 AVI at `output`. */
export async function convertToTinyTV(ffmpeg: FFmpeg, input: string, output: string): Promise<void> {
  // Pass 1: measure the peak audio level. Fails harmlessly when there is no audio stream.
  const detect = await exec(ffmpeg, [
    "-i", input, "-vn", "-ac", "1", "-af", `${AUDIO_FILTER},volumedetect`, "-f", "null", "-",
  ]);
  const maxVolume = detect.log
    .map((line) => /max_volume: (-?[\d.]+) dB/.exec(line)?.[1])
    .findLast((v) => v !== undefined);
  const gainDb = maxVolume === undefined ? 0 : -Number(maxVolume) * 0.95;

  // Pass 2: convert.
  const { code, log } = await exec(ffmpeg, [
    "-i", input,
    "-r", "24",
    "-pix_fmt", "yuv420p",
    "-strict", "unofficial",
    "-vf", VIDEO_FILTER,
    "-b:v", "1500k",
    "-c:v", "mjpeg",
    "-ac", "1",
    "-acodec", "pcm_u8",
    "-af", `volume=${gainDb.toFixed(1)}dB,${AUDIO_FILTER}`,
    output,
  ]);
  if (code !== 0) {
    throw new Error(`FFmpeg exited with code ${code}\n${log.slice(-8).join("\n")}`);
  }
}

export function outputName(inputName: string): string {
  const dot = inputName.lastIndexOf(".");
  return (dot > 0 ? inputName.slice(0, dot) : inputName) + ".avi";
}
