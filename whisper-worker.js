// Fase 2: Whisper no aparelho via Transformers.js. O áudio nunca sai daqui;
// só o modelo é baixado uma vez e fica em cache do navegador.
import { pipeline, env } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";

if (self.crossOriginIsolated) {
  env.backends.onnx.wasm.numThreads = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 2) - 1));
}

let asr = null, asrModel = null;

async function getASR(model) {
  if (asr && asrModel === model) return asr;
  asrModel = model;
  asr = await pipeline("automatic-speech-recognition", model, {
    device: "wasm",
    dtype: "q8",
    progress_callback: (data) => {
      if (data.status === "progress" && data.total) {
        self.postMessage({ type: "download", file: data.file, loaded: data.loaded, total: data.total });
      }
    },
  });
  return asr;
}

self.onmessage = async (e) => {
  const { model, audio } = e.data;
  try {
    self.postMessage({ type: "status", text: "Preparando o modelo de letra…" });
    const transcriber = await getASR(model);
    const RATE = 16000, BLOCK = 60 * RATE;
    const chunks = [];
    for (let start = 0; start < audio.length; start += BLOCK) {
      const block = audio.subarray(start, Math.min(audio.length, start + BLOCK));
      const offset = start / RATE;
      self.postMessage({ type: "progress", done: offset, total: audio.length / RATE });
      const out = await transcriber(block, {
        language: "portuguese",
        task: "transcribe",
        return_timestamps: true,
        chunk_length_s: 30,
        stride_length_s: 5,
      });
      for (const c of out.chunks || []) {
        const s = c.timestamp && c.timestamp[0] != null ? c.timestamp[0] : 0;
        let end = c.timestamp && c.timestamp[1] != null ? c.timestamp[1] : Math.min(block.length / RATE, s + 5);
        if (end < s) end = s + 2;
        const text = (c.text || "").replace(/[♪♫]/g, "").trim();
        const prev = chunks[chunks.length - 1];
        if (text && !(prev && prev.text === text && offset + s - prev.end < 2)) {
          chunks.push({ start: offset + s, end: offset + end, text });
        }
      }
      self.postMessage({ type: "partial", chunks });
    }
    self.postMessage({ type: "done", chunks });
  } catch (err) {
    self.postMessage({ type: "error", message: String(err && err.message ? err.message : err) });
  }
};
