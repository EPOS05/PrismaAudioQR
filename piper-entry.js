// Piper (neurale stem) in de browser: eSpeak-fonemen + onnxruntime. Alles komt van de eigen site.
import * as ortNS from "onnxruntime-web/wasm";
const ort = ortNS.env ? ortNS : ortNS.default;
import createPiperPhonemize from "@diffusionstudio/piper-wasm/build/piper_phonemize.js";

const MAP = (document.currentScript && document.currentScript.src) || location.href;
const BASIS = new URL("piper/", MAP).href;           // map met piper_phonemize.* en ort-wasm-simd.wasm

// Downloadt een bestand één keer en bewaart het in de cache van de telefoon (Cache API).
async function haal(url, voortgang) {
  let cache = null;
  try { cache = await caches.open("pz-stem-v1"); const t = await cache.match(url); if (t) return await t.blob(); } catch (e) {}
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + " " + res.status);
  const totaal = +(res.headers.get("Content-Length") || 0);
  const lezer = res.body && res.body.getReader();
  let blob;
  if (lezer) {
    const delen = []; let binnen = 0;
    for (;;) {
      const { done, value } = await lezer.read();
      if (done) break;
      delen.push(value); binnen += value.length;
      if (voortgang) voortgang(binnen, totaal);
    }
    blob = new Blob(delen);
  } else blob = await res.blob();
  try { if (cache) await cache.put(url, new Response(blob)); } catch (e) {}
  return blob;
}

let sessie = null, config = null, urls = null, ladenP = null;

function laad(modelUrl, jsonUrl, voortgang) {
  if (ladenP) return ladenP;
  ladenP = (async () => {
    const delen = { model: [0, 1], data: [0, 1] };
    const meld = () => voortgang && voortgang((delen.model[0] + delen.data[0]) / (delen.model[1] + delen.data[1]));
    const [cfgBlob, wasmBlob, phWasm, phData, modelBlob] = await Promise.all([
      haal(jsonUrl),
      haal(BASIS + "ort-wasm-simd.wasm"),
      haal(BASIS + "piper_phonemize.wasm"),
      haal(BASIS + "piper_phonemize.data", (a, t) => { delen.data = [a, t || 18077249]; meld(); }),
      haal(modelUrl, (a, t) => { delen.model = [a, t || 63201294]; meld(); })
    ]);
    config = JSON.parse(await cfgBlob.text());
    urls = { wasm: URL.createObjectURL(new Blob([phWasm], { type: "application/wasm" })), data: URL.createObjectURL(phData) };
    ort.env.wasm.numThreads = 1;                      // GitHub Pages kan geen extra threads aanzetten
    ort.env.wasm.proxy = false;
    ort.env.wasm.wasmPaths = { "ort-wasm-simd.wasm": URL.createObjectURL(new Blob([wasmBlob], { type: "application/wasm" })) };
    sessie = await ort.InferenceSession.create(await modelBlob.arrayBuffer(), { executionProviders: ["wasm"] });
  })();
  ladenP.catch(() => { ladenP = null; });
  return ladenP;
}

function fonemen(tekst) {
  return new Promise(async (ok, fout) => {
    try {
      const m = await createPiperPhonemize({
        print: d => { try { ok(JSON.parse(d).phoneme_ids); } catch (e) { fout(e); } },
        printErr: () => {},
        locateFile: u => (u.endsWith(".wasm") ? urls.wasm : u.endsWith(".data") ? urls.data : u)
      });
      m.callMain(["-l", config.espeak.voice, "--input", JSON.stringify([{ text: tekst.trim() }]), "--espeak_data", "/espeak-ng-data"]);
    } catch (e) { fout(e); }
  });
}

function naarWav(pcm, rate) {
  const v = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const t = (o, s) => { for (let k = 0; k < s.length; k++) v.setUint8(o + k, s.charCodeAt(k)); };
  t(0, "RIFF"); v.setUint32(4, 36 + pcm.length * 2, true); t(8, "WAVE"); t(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  t(36, "data"); v.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) { const x = Math.max(-1, Math.min(1, pcm[i])); v.setInt16(44 + i * 2, x < 0 ? x * 32768 : x * 32767, true); }
  return v.buffer;
}

async function maak(tekst) {
  const ids = await fonemen(tekst);
  const inf = config.inference || {};
  const feeds = {
    input: new ort.Tensor("int64", BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
    input_lengths: new ort.Tensor("int64", BigInt64Array.from([BigInt(ids.length)]), [1]),
    scales: new ort.Tensor("float32", Float32Array.from([inf.noise_scale ?? 0.667, inf.length_scale ?? 1, inf.noise_w ?? 0.8]), [3])
  };
  if (config.num_speakers > 1) feeds.sid = new ort.Tensor("int64", BigInt64Array.from([0n]), [1]);
  const uit = await sessie.run(feeds);
  return naarWav(uit.output.data, config.audio.sample_rate);
}

window.PZPiper = { laad, maak };
