import { FFmpeg, FFFSType } from "@ffmpeg/ffmpeg";
import coreURL from "@ffmpeg/core?url";
import wasmURL from "@ffmpeg/core/wasm?url";
import { convertToTinyTV, outputName } from "./tinytv.ts";

const fileInput = document.querySelector<HTMLInputElement>("#file")!;
const spinner = document.querySelector<HTMLSpanElement>("#spinner")!;
const message = document.querySelector<HTMLSpanElement>("#message")!;
const errorBox = document.querySelector<HTMLPreElement>("#error")!;

function show(text: string, working = false) {
  message.textContent = text;
  spinner.hidden = !working;
}

function download(data: Uint8Array, name: string) {
  const url = URL.createObjectURL(new Blob([data as BlobPart], { type: "video/x-msvideo" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const loadWasm = (function () {
  let wasm: Promise<string> | undefined;
  return (): Promise<string> => {
    wasm ??= fetch(wasmURL).then(async (res) => {
      if (!res.ok) throw new Error(`Could not download the converter (HTTP ${res.status})`);
      return URL.createObjectURL(await res.blob());
    });
    wasm.catch(() => (wasm = undefined));
    return wasm;
  };
})();

async function convert(file: File) {
  const ffmpeg = new FFmpeg();
  try {
    show("Loading converter…", true);
    await ffmpeg.load({
      coreURL: new URL(coreURL, location.href).href,
      wasmURL: await loadWasm(),
    });
    show(`Converting ${file.name}…`, true);
    await ffmpeg.createDir("/input");
    await ffmpeg.mount(FFFSType.WORKERFS, { files: [file] }, "/input");
    await convertToTinyTV(ffmpeg, `/input/${file.name}`, "/output.avi");
    download((await ffmpeg.readFile("/output.avi")) as Uint8Array, outputName(file.name));
    show(`Done: ${outputName(file.name)} downloaded.`);
  } finally {
    ffmpeg.terminate();
  }
}

fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  fileInput.disabled = true;
  errorBox.hidden = true;
  try {
    await convert(file);
  } catch (err) {
    show("Conversion failed.");
    errorBox.textContent = err instanceof Error ? err.message : String(err);
    errorBox.hidden = false;
  } finally {
    fileInput.value = "";
    fileInput.disabled = false;
  }
});

loadWasm().catch(() => {});
