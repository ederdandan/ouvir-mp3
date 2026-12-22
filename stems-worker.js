// Fase 3: separação de instrumentos com HTDemucs 6 trilhas, no aparelho.
// O modelo (136 MB) baixa uma vez e fica no Cache API; o áudio nunca sai daqui.
import * as ort from "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/ort.webgpu.min.mjs";

ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/";
ort.env.wasm.numThreads = self.crossOriginIsolated
  ? Math.max(1, Math.min(8, navigator.hardwareConcurrency || 4))
  : 1;

const MODEL_URL = "https://huggingface.co/StemSplitio/htdemucs-6s-onnx/resolve/main/htdemucs_6s_fp16weights.onnx";
const SEG = 343980; // 7,8 s a 44,1 kHz
let session = null;

async function loadModel() {
  if (session) return session;
  let bytes = null;
  try {
    const cache = await caches.open("ouvir-mp3-modelos-v1");
    const hit = await cache.match(MODEL_URL);
    if (hit) {
      self.postMessage({ type: "status", text: "Modelo já guardado no aparelho. Preparando…" });
      bytes = await hit.arrayBuffer();
    } else {
      const resp = await fetch(MODEL_URL);
      if (!resp.ok) throw new Error("download do modelo falhou (" + resp.status + ")");
      const total = Number(resp.headers.get("content-length")) || 136428532;
      const reader = resp.body.getReader();
      const parts = [];
      let loaded = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        loaded += value.length;
        self.postMessage({ type: "download", loaded, total });
      }
      bytes = await new Blob(parts).arrayBuffer();
      try { await cache.put(MODEL_URL, new Response(bytes.slice(0))); } catch (e) {}
    }
  } catch (e) {
    if (!bytes) throw e;
  }
  let ep = "wasm";
  if (navigator.gpu) {
    try {
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
      if (adapter && ort.env.webgpu) ort.env.webgpu.adapter = adapter;
    } catch (e) {}
    for (const level of ["basic", "disabled"]) {
      try {
        session = await ort.InferenceSession.create(bytes, {
          graphOptimizationLevel: level,
          executionProviders: ["webgpu"],
        });
        ep = "webgpu";
        break;
      } catch (e) { session = null; }
    }
  }
  if (!session) {
    session = await ort.InferenceSession.create(bytes, {
      graphOptimizationLevel: "disabled",
      executionProviders: ["wasm"],
    });
  }
  self.postMessage({ type: "ready", ep, threads: ort.env.wasm.numThreads });
  return session;
}

self.onmessage = async (e) => {
  const { left, right, hopRatio } = e.data;
  try {
    const sess = await loadModel();
    const len = left.length;
    const hop = Math.floor(SEG * (hopRatio || 0.75));
    const starts = [];
    for (let s = 0; s < len; s += hop) {
      starts.push(Math.min(s, Math.max(0, len - SEG)));
      if (s + SEG >= len) break;
    }
    const uniqueStarts = [...new Set(starts)];
    const acc = [];
    for (let i = 0; i < 6; i++) acc.push(new Float32Array(2 * len));
    const weight = new Float32Array(len);
    const win = new Float32Array(SEG);
    for (let i = 0; i < SEG; i++) win[i] = Math.min(1, Math.min(i, SEG - 1 - i) / (SEG / 4) + 0.001);
    let doneSegs = 0;
    for (const start of uniqueStarts) {
      const mix = new Float32Array(2 * SEG);
      const n = Math.min(SEG, len - start);
      mix.set(left.subarray(start, start + n), 0);
      mix.set(right.subarray(start, start + n), SEG);
      const out = await sess.run({ mix: new ort.Tensor("float32", mix, [1, 2, SEG]) });
      const data = out.stems.data;
      for (let s = 0; s < 6; s++) {
        const base = s * 2 * SEG;
        for (let i = 0; i < n; i++) {
          const w = win[i];
          acc[s][start + i] += data[base + i] * w;
          acc[s][len + start + i] += data[base + SEG + i] * w;
        }
      }
      for (let i = 0; i < n; i++) weight[start + i] += win[i];
      doneSegs++;
      self.postMessage({ type: "progress", done: doneSegs, total: uniqueStarts.length });
    }
    // normaliza e converte pra PCM 16 bits entrelaçado (metade da memória)
    const stems = acc.map((a) => {
      const pcm = new Int16Array(2 * len);
      for (let i = 0; i < len; i++) {
        const w = weight[i] || 1;
        const l = Math.max(-1, Math.min(1, a[i] / w));
        const r = Math.max(-1, Math.min(1, a[len + i] / w));
        pcm[i * 2] = Math.round(l * 32767);
        pcm[i * 2 + 1] = Math.round(r * 32767);
      }
      return pcm;
    });
    self.postMessage(
      { type: "done", stems, length: len },
      stems.map((s) => s.buffer)
    );
  } catch (err) {
    self.postMessage({ type: "error", message: String(err && err.message ? err.message : err) });
  }
};
