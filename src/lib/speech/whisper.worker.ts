/**
 * Whisper small, running in its own thread so the room stays smooth. The model
 * files are downloaded to this browser. The audio never leaves it.
 */
import { env, pipeline, type AutomaticSpeechRecognitionPipeline } from "@huggingface/transformers";
import type { WhisperReply, WhisperRequest } from "./whisper";

const MODEL = "Xenova/whisper-small";

env.allowLocalModels = false;
// The engine is served by this app instead of a public CDN.
env.useWasmCache = false;
env.backends.onnx.wasm!.wasmPaths = {
  mjs: new URL("onnxruntime-web/ort-wasm-simd-threaded.mjs", import.meta.url).href,
  wasm: new URL("onnxruntime-web/ort-wasm-simd-threaded.wasm", import.meta.url).href,
};

let whisper: AutomaticSpeechRecognitionPipeline | null = null;

const reply = (message: WhisperReply) => self.postMessage(message);

self.onmessage = async ({ data }: MessageEvent<WhisperRequest>) => {
  try {
    if (data.type === "load") {
      whisper = await pipeline("automatic-speech-recognition", MODEL, {
        device: "wasm",
        dtype: "q8",
        progress_callback: (event) => {
          if (event.status === "progress_total") {
            reply({ type: "progress", share: event.progress / 100 });
          }
        },
      });
      reply({ type: "done", id: data.id, text: "" });
      return;
    }
    if (!whisper) throw new Error("The speech model is not ready.");
    const result = await whisper(data.samples, { language: "english", task: "transcribe" });
    reply({ type: "done", id: data.id, text: result.text });
  } catch (error) {
    reply({ type: "failed", id: data.id, reason: String(error) });
  }
};
