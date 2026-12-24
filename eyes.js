// 얼굴 자리와 사람 자리를 찾는 일꾼. 화면과 따로 돌아서 찾는 동안에도 화면이 멈추지 않는다. 사진은 이 기기 안에서만 다룬다.
const EB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', EM = 'https://storage.googleapis.com/mediapipe-models/';
self.EYES = async tell => {
  // 필요한 파일을 한꺼번에 받고, 한 번 받은 것은 기기에 넣어 두어 다음에는 바로 켠다
  const model = async p => { const u = EM + p; let box = null; try { box = await caches.open('eyes-1'); const h = await box.match(u); if (h) return new Uint8Array(await h.arrayBuffer()); } catch {} const r = await fetch(u); if (!r.ok) throw new Error('model ' + r.status); if (box) box.put(u, r.clone()).catch(() => {}); return new Uint8Array(await r.arrayBuffer()); };
  fetch(EB + '/wasm/vision_wasm_internal.wasm').then(r => r.arrayBuffer()).catch(() => {});
  const fm = model('face_landmarker/face_landmarker/float16/1/face_landmarker.task'), cm = model('image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite'); cm.catch(() => {}); fm.catch(() => {});
  const M = await import(EB + '/vision_bundle.mjs'), files = await M.FilesetResolver.forVisionTasks(EB + '/wasm');
  const cv = (w, h) => typeof document === 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }), sq = cv(256, 256), sc = sq.getContext('2d');
  let face, seg, clock = 0, old;
  const run = (src, { face: wantFace, cut, still }) => { clock = Math.max(clock + 1, performance.now()); const out = { faces: null, mask: null };
    if (wantFace && face) out.faces = (face.detectForVideo(src, clock).faceLandmarks || []).map(m => [33, 263, 168, 10, 1, 13, 152].map(i => [m[i].x, m[i].y]));
    if (cut && seg) sc.drawImage(src, 0, 0, 256, 256), seg.segmentForVideo(sq, clock, r => { const m = r.confidenceMasks?.at(-1); if (!m) return; const w = m.width, h = m.height, a = m.getAsFloat32Array(), d = new Uint8ClampedArray(w * h * 4), keep = !still && old?.length === a.length; for (let i = 0; i < a.length; i++) { const v = keep ? a[i] * .65 + old[i] * .35 : a[i], q = Math.min(1, Math.max(0, (v - .35) / .4)); d[i * 4 + 3] = q * q * (3 - 2 * q) * 255; if (!still) a[i] = v; } if (!still) old = a.slice(); out.mask = { w, h, d }; });
    return out; };
  face = await M.FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetBuffer: await fm, delegate: 'CPU' }, runningMode: 'VIDEO', numFaces: 6 });
  const warm = cv(64, 48); warm.getContext('2d').fillRect(0, 0, 64, 48); run(warm, { face: true }); tell('face');
  cm.then(b => M.ImageSegmenter.createFromOptions(files, { baseOptions: { modelAssetBuffer: b, delegate: 'CPU' }, runningMode: 'VIDEO', outputConfidenceMasks: true, outputCategoryMask: false })).then(s => { seg = s; tell('cut'); }).catch(e => { console.warn(e); tell('nocut'); });
  return run;
};
if (typeof importScripts === 'function') {
  const up = self.EYES(s => postMessage({ state: s })); up.catch(e => postMessage({ state: 'fail', why: String(e) }));
  onmessage = async e => { const { id, bmp, o } = e.data; let r = null; try { r = (await up)(bmp, o); } catch (x) { console.warn(x); } bmp.close?.(); postMessage({ id, r }, r?.mask ? [r.mask.d.buffer] : []); };
}
