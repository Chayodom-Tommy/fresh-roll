/* Finds the main subject of a photo on this device (U2-Netp, Apache-2.0, on ONNX Runtime Web, MIT). */
importScripts('ort.js');
ort.env.wasm.numThreads = 1; ort.env.wasm.simd = true; ort.env.wasm.proxy = false;
ort.env.wasm.wasmPaths = new URL('.', self.location.href).href;
let session = null;
onmessage = async e => {
  try {
    if (!session) session = await ort.InferenceSession.create(e.data.model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
    const { px } = e.data, n = 320 * 320, x = new Float32Array(n * 3), M = [.485, .456, .406], D = [.229, .224, .225];
    let top = 1; for (let i = 0; i < px.length; i++) if (i % 4 < 3 && px[i] > top) top = px[i];
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (px[i * 4 + c] / top - M[c]) / D[c];
    const out = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, 320, 320]) }), y = out[session.outputNames[0]].data;
    let lo = 1e9, hi = -1e9; for (const v of y) { if (v < lo) lo = v; if (v > hi) hi = v }
    const mask = new Float32Array(n); for (let i = 0; i < n; i++) mask[i] = (y[i] - lo) / (hi - lo + 1e-6);
    postMessage({ mask, peak: hi }, [mask.buffer]);
  } catch (err) { postMessage({ error: String(err && err.message || err) }) }
};
