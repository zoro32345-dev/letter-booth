// 얼굴 자리와 사람 자리를 찾는 일꾼. 화면과 따로 돌아서 찾는 동안에도 화면이 멈추지 않는다. 사진은 이 기기 안에서만 다룬다.
const EB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', EM = 'https://storage.googleapis.com/mediapipe-models/';
self.EYES = async tell => {
  // 필요한 파일을 한꺼번에 받고, 한 번 받은 것은 기기에 넣어 두어 다음에는 바로 켠다
  const model = async p => { const u = EM + p; let box = null; try { box = await caches.open('eyes-1'); const h = await box.match(u); if (h) return new Uint8Array(await h.arrayBuffer()); } catch {} const r = await fetch(u); if (!r.ok) throw new Error('model ' + r.status); if (box) box.put(u, r.clone()).catch(() => {}); return new Uint8Array(await r.arrayBuffer()); };
  fetch(EB + '/wasm/vision_wasm_internal.wasm').then(r => r.arrayBuffer()).catch(() => {});
  const fm = model('face_landmarker/face_landmarker/float16/1/face_landmarker.task'), cm = model('image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite'); cm.catch(() => {}); fm.catch(() => {});
  const M = await import(EB + '/vision_bundle.mjs'), files = await M.FilesetResolver.forVisionTasks(EB + '/wasm');
  const cv = (w, h) => typeof document === 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }), sq = cv(256, 256), sc = sq.getContext('2d');
  let face, near, seg, clock = 0, old, known = [], turn = 0;
  // 넓은 화면을 통째로 보면 멀리 선 작은 얼굴을 놓친다. 그래서 조각으로 나눠 크게 한 번 더 보고, 놓친 친구는 방금 있던 자리를 다시 본다
  const pick = m => [33, 263, 168, 10, 1, 13, 152].map(i => [m[i].x, m[i].y]), bit = cv(320, 320), bc = bit.getContext('2d');
  const look = (src, [x, y, s]) => { bc.fillStyle = '#777'; bc.fillRect(0, 0, 320, 320); bc.drawImage(src, x, y, s, s, 0, 0, 320, 320); return (near.detect(bit).faceLandmarks || []).map(m => pick(m).map(([a, b]) => [(x + a * s) / src.width, (y + b * s) / src.height])); };
  const tiles = src => { const w = src.width, h = src.height, s = Math.min(w, h), l = Math.max(w, h) - s; return [0, .5, 1].map(q => w > h ? [l * q, 0, s] : [0, l * q, s]); };
  const same = (a, b, src) => { const d = (p, q) => Math.hypot((p[0] - q[0]) * src.width, (p[1] - q[1]) * src.height); return d(a[4], b[4]) < Math.max(d(a[0], a[1]), d(b[0], b[1])) * .9; };
  const all = (src, list, still) => {
    if (!near) return list; if (still) { const o = [...list]; for (const t of tiles(src)) for (const f of look(src, t)) if (!o.some(g => same(f, g, src))) o.push(f); return o.slice(0, 6); }
    const now = performance.now(), put = f => { const k = known.find(k => k.t !== now && same(k.f, f, src)); if (k) { k.f = f; k.t = now; } else if (!known.some(k => same(k.f, f, src))) known.push({ f, t: now }); }; list.forEach(put);
    const lost = known.filter(k => k.t !== now).sort((a, b) => a.t - b.t).slice(0, 2);
    for (const k of lost) { const [a, b] = k.f, s = Math.min(Math.min(src.width, src.height), Math.hypot((a[0] - b[0]) * src.width, (a[1] - b[1]) * src.height) * 4.5), x = k.f[4][0] * src.width - s / 2, y = k.f[4][1] * src.height - s / 2; look(src, [x, y, s]).forEach(put); }
    if (known.length < 6 && lost.length < 2) look(src, tiles(src)[turn++ % 3]).forEach(put);
    known = known.filter(k => now - k.t < 600).slice(0, 6); return known.map(k => k.f); };
  const run = (src, { face: wantFace, cut, still }) => { clock = Math.max(clock + 1, performance.now()); const out = { faces: null, mask: null };
    if (wantFace && face) out.faces = all(src, (face.detectForVideo(src, clock).faceLandmarks || []).map(pick), still);
    if (cut && seg) sc.drawImage(src, 0, 0, 256, 256), seg.segmentForVideo(sq, clock, r => { const m = r.confidenceMasks?.at(-1); if (!m) return; const w = m.width, h = m.height, a = m.getAsFloat32Array(), d = new Uint8ClampedArray(w * h * 4), keep = !still && old?.length === a.length; for (let i = 0; i < a.length; i++) { const v = keep ? a[i] * .65 + old[i] * .35 : a[i], q = Math.min(1, Math.max(0, (v - .35) / .4)); d[i * 4 + 3] = q * q * (3 - 2 * q) * 255; if (!still) a[i] = v; } if (!still) old = a.slice(); out.mask = { w, h, d }; });
    return out; };
  face = await M.FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetBuffer: await fm, delegate: 'CPU' }, runningMode: 'VIDEO', numFaces: 6 });
  const warm = cv(64, 48); warm.getContext('2d').fillRect(0, 0, 64, 48); run(warm, { face: true }); tell('face');
  fm.then(b => M.FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetBuffer: b, delegate: 'CPU' }, runningMode: 'IMAGE', numFaces: 4 })).then(n => { near = n; }).catch(e => console.warn(e));
  cm.then(b => M.ImageSegmenter.createFromOptions(files, { baseOptions: { modelAssetBuffer: b, delegate: 'CPU' }, runningMode: 'VIDEO', outputConfidenceMasks: true, outputCategoryMask: false })).then(s => { seg = s; tell('cut'); }).catch(e => { console.warn(e); tell('nocut'); });
  return run;
};
if (typeof importScripts === 'function') {
  const up = self.EYES(s => postMessage({ state: s })); up.catch(e => postMessage({ state: 'fail', why: String(e) }));
  onmessage = async e => { const { id, bmp, o } = e.data; let r = null; try { r = (await up)(bmp, o); } catch (x) { console.warn(x); } bmp.close?.(); postMessage({ id, r }, r?.mask ? [r.mask.d.buffer] : []); };
}
