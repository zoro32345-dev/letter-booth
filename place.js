// 사진 뒤 배경 바꾸기. 사람과 배경을 나누는 일도, 직접 넣은 사진도 모두 이 기기 안에서만 다룬다.
const W = 960, H = 720, mk = (w = W, h = H) => Object.assign(document.createElement('canvas'), { width: w, height: h });
// 배경 그림은 img/p-*.webp, 고르는 단추에는 작은 그림 p-*-s.webp를 쓴다. 큰 그림은 고를 때 받는다
const NAMES = { pink: '분홍 커튼', blue: '하늘 커튼', notes: '한마디 벽', snow: '눈 마을', bloom: '벚꽃길', sea: '바닷속', space: '우주', park: '놀이공원', rainbow: '무지개 구름', beach: '노을 바다' };
export const PLACES = { blur: '뒤만 흐리게', mine: '내 사진 넣기', ...NAMES };
const got = {}, wait = {}; let mine = null;
export const thumb = id => NAMES[id] ? `img/p-${id}-s.webp` : null;
export const ready = id => !NAMES[id] || got[id] ? Promise.resolve(true) : wait[id] ??= new Promise(r => { const i = new Image(); i.onload = () => { got[id] = i; r(true); }; i.onerror = () => { delete wait[id]; r(false); }; i.src = `img/p-${id}.webp`; });
export const place = id => id === 'mine' ? mine : got[id] || null;
export async function setMine(file) { const u = URL.createObjectURL(file), i = new Image(); i.src = u; try { await i.decode(); const o = mk(), r = Math.max(W / i.width, H / i.height); o.getContext('2d').drawImage(i, (W - i.width * r) / 2, (H - i.height * r) / 2, i.width * r, i.height * r); mine = o; return true; } catch { return false; } finally { URL.revokeObjectURL(u); } }
export const dropMine = () => mine = null;

// 사람만 남기고 뒤에 고른 배경을 놓는다
const mix = mk(), mx = mix.getContext('2d'), tiny = mk(48, 36), tiny2 = mk(192, 144);
export function behind(src, mask, id) { const w = src.width, h = src.height; let b = place(id); if (id === 'blur') { tiny.getContext('2d').drawImage(src, 0, 0, 48, 36); tiny2.getContext('2d').drawImage(tiny, 0, 0, 192, 144); b = tiny2; } if (!b || !mask) return src; if (mix.width !== w || mix.height !== h) { mix.width = w; mix.height = h; }
  mx.globalCompositeOperation = 'copy'; mx.imageSmoothingQuality = 'high'; mx.drawImage(mask, 0, 0, w, h); mx.globalCompositeOperation = 'source-in'; mx.drawImage(src, 0, 0); mx.globalCompositeOperation = 'destination-over'; if (id === 'blur') mx.drawImage(b, 0, 0, w, h); else { const r = Math.max(w / b.width, h / b.height); mx.drawImage(b, (w - b.width * r) / 2, (h - b.height * r) / 2, b.width * r, b.height * r); } return mix; }
