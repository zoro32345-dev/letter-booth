// 롤링네컷(인생네컷 + 롤링페이퍼): 사진은 이 기기 안에서만 다룬다. 친구 한마디를 받을 때 반 코드와 번호만 보낸다.
import { api, why, box, rude } from './api.js';
import { ACCS, STICKERS, DEMO } from './assets.js';
import { LOOKS, beautify } from './look.js';
import { PLACES, place, setMine, dropMine, canCut, loadCut, cutMask, behind } from './place.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
const el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const imgs = {}, load = src => imgs[src] ??= new Promise(r => { const i = new Image(); i.onload = () => { imgs[src].img = i; r(i); }; let n = 0; i.onerror = () => n++ < 3 ? setTimeout(() => i.src = src + (src.startsWith('data') ? '' : '?r=' + n), 500 * n) : r(null); i.src = src; });
const pic = src => imgs[src]?.img;
const S = { step: 0, layout: 'hero', theme: 'paper', acc: { g: 'g-star', h: null, f: null }, rand: null, plain: false, quick: false, one: false, shots: [], picks: [], hero: 0, look: 'clear', power: 1, bg: null, stk: [], sel: -1, msgs: [], got: [], mode: 'letter', demo: false };
let rest; let toastT; const toast = t => { $('#toast').textContent = t; $('#toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('#toast').classList.remove('on'), 2400); };

/* ---------- 틀 ---------- */
const LAY = {
  hero: { n: '주인공 네 컷', w: 1200, h: 1800, s: [[43, 200, 549, 350], [607, 200, 549, 350], [43, 1170, 549, 350], [607, 1170, 549, 350]], hero: [600, 860, 270], t: [600, 108, 104, 900], note: [170, 1550, 860, 185] },
  grid: { n: '네모 네 컷', w: 1200, h: 1800, s: [[43, 425, 549, 377], [607, 425, 549, 377], [43, 819, 549, 377], [607, 819, 549, 377]], t: [600, 232, 118, 900], note: [135, 1290, 930, 430] },
  strip: { n: '길쭉 네 컷', w: 800, h: 2400, s: [0, 1, 2, 3].map(i => [50, 196 + i * 520, 700, 502]), t: [400, 100, 88, 600], note: [50, 2284, 700, 92] },
  big: { n: '크게 한 컷', w: 1200, h: 1800, s: [[50, 250, 1100, 800], [50, 1068, 356, 262], [422, 1068, 356, 262], [794, 1068, 356, 262]], t: [600, 132, 112, 900], note: [135, 1420, 930, 300] }
};
const stripes = (c, w, h, a, b, step) => { c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; for (let x = 0; x < w; x += step * 2) c.fillRect(x, 0, step, h); };
const check = (a, b) => (c, w, h) => { stripes(c, w, h, a, b, 50); c.globalAlpha = .55; for (let y = 0; y < h; y += 100) c.fillRect(0, y, w, 50); c.globalAlpha = 1; };
const cover = (c, i, w, h) => { const r = Math.max(w / i.width, h / i.height); c.drawImage(i, (w - i.width * r) / 2, (h - i.height * r) / 2, i.width * r, i.height * r); };
const pictured = src => (c, w, h) => { const i = pic(src); if (!i) { c.fillStyle = '#dbe7ee'; return c.fillRect(0, 0, w, h); } if (h / w > 2) { const H = w * i.height / i.width; c.drawImage(i, 0, 0, w, H); c.drawImage(i, 0, h - H, w, H); } else cover(c, i, w, h); };
const TH = {
  paper: { n: '다이어리', ink: '#4a3a30', pt: '#d8623f', bg: (c, w, h, l) => { const i = pic('img/frame.webp'); if (l === 'grid' && i) return c.drawImage(i, 0, 0, w, h); c.fillStyle = '#fbe9d6'; c.fillRect(0, 0, w, h); c.fillStyle = '#f3d9bd'; for (let y = 14; y < h; y += 34) for (let x = (y / 34 | 0) % 2 * 17; x < w; x += 34) c.fillRect(x, y, 3, 3); }, deco: ['s1', 's2', 's3', 's4'] },
  night: { n: '우주 여행', ink: '#fff6d8', pt: '#ffd45e', dark: 1, img: 'img/bg-night.webp' },
  snow: { n: '눈 오는 날', ink: '#2f4d63', pt: '#d8623f', img: 'img/bg-snow.webp' },
  board: { n: '교실 칠판', ink: '#fffbe9', pt: '#ffd97a', dark: 1, edge: '#0c2f1fcc', img: 'img/bg-board.webp' },
  peach: { n: '살구 체크', ink: '#5a3a2c', pt: '#d8623f', bg: check('#fff4e8', '#f9cdb3'), deco: ['s5', 's2', 's6', 's14'], plate: 1 },
  sky: { n: '하늘 체크', ink: '#2f4d63', pt: '#d8623f', bg: check('#f4fbfd', '#bcdfe9'), deco: ['s9', 's3', 's10', 's16'], plate: 1 },
  ...Object.fromEntries([['lilac', '연보라', '#d9cdf0', '#4d3f6b'], ['mint', '민트', '#bfe6d4', '#2c5a49'], ['cherry', '체리', '#c8344a', '#fff4ec', 1]].map(([k, n, bg, ink, dark]) => [k, { n, ink, pt: ink, dark, clean: 1, bg: (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); } }])),
  film: { n: '검정 필름', ink: '#fff', pt: '#ffd45e', dark: 1, bg: (c, w, h) => { c.fillStyle = '#1e1c1d'; c.fillRect(0, 0, w, h); c.fillStyle = '#f7f1e6'; for (let y = 16; y < h; y += 52) for (const x of [9, w - 31]) { c.beginPath(); c.roundRect(x, y, 22, 30, 6); c.fill(); } } },
  white: { n: '깔끔 하양', clean: 1, ink: '#3a3432', pt: '#d8623f', bg: (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e6ddd2'; c.lineWidth = 4; c.strokeRect(16, 16, w - 32, h - 32); } },
  rain: { n: '무지개', ink: '#5a4a55', pt: '#d0587a', bg: (c, w, h) => { ['#ffc9c9', '#ffdfb8', '#fff2b8', '#cfeecb', '#c4e4f5', '#d9cdf2'].forEach((k, i) => { c.fillStyle = k; c.fillRect(0, h * i / 6, w, h / 6 + 1); }); }, deco: ['s11', 's12', 's1', 's5'], plate: 1 },
  dot: { n: '노랑 땡땡이', ink: '#5a4322', pt: '#d8623f', bg: (c, w, h) => { c.fillStyle = '#fbdc83'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff6da'; for (let j = 0, y = 20; y < h + 40; y += 62, j++) for (let x = j % 2 * 40; x < w + 40; x += 80) { c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); } }, deco: ['s7', 's6', 's14', 's4'], plate: 1 }
};
for (const t of Object.values(TH)) if (t.img) t.bg = pictured(t.img);
const fit = (c, txt, font, size, max) => { do c.font = `${size}px ${font}`; while (c.measureText(txt).width > max && (size -= 2) > 12); };

// 양 끝이 말린 종이
function roll(c, x, y, w, h, k) { const l = x - w / 2, t = y - h / 2; c.save(); c.shadowColor = '#0004'; c.shadowBlur = 14 * k; c.shadowOffsetY = 6 * k; c.fillStyle = '#fff6df'; c.fillRect(l, t, w, h); c.shadowColor = 'transparent'; c.strokeStyle = '#ecd9b4'; c.lineWidth = 3; for (const d of [12, h - 12]) { c.beginPath(); c.moveTo(l + 16, t + d); c.lineTo(l + w - 16, t + d); c.stroke(); }
  for (const s of [-1, 1]) { const X = x + s * w / 2, g = c.createLinearGradient(X - 21, 0, X + 21, 0); g.addColorStop(0, '#e3c48f'); g.addColorStop(.4, '#fff3d3'); g.addColorStop(1, '#cfa86c'); c.shadowColor = '#0004'; c.shadowBlur = 8 * k; c.fillStyle = g; c.beginPath(); c.roundRect(X - 21, t - 11, 42, h + 22, 12); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = '#b98f55'; for (const q of [t - 5, t + h + 5]) { c.beginPath(); c.ellipse(X, q, 14, 5, 0, 0, 7); c.fill(); } } c.restore(); }
function drawFrame(c, k) { // k: 배율
  const L = LAY[S.layout], T = TH[S.theme], own = S.theme === 'paper' && S.layout === 'grid';
  c.save(); c.scale(k, k); T.bg(c, L.w, L.h, S.layout);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const title = $('#titleIn').value.trim(), note = $('#noteIn').value.trim(), [tx, ty, ts, tm] = L.t, [nx, ny, nw, nh] = T.img && S.layout !== 'strip' && !L.hero ? S.layout === 'big' ? [300, 1360, 575, 185] : [170, 1226, 860, 185] : L.note;
  const scroll = !own && !T.clean && !S.plain; fit(c, title, 'G', T.clean ? ts * .66 : ts, own ? 620 : T.img ? S.layout === 'strip' ? 430 : 640 : scroll ? Math.min(tm - 110, 720) : tm);
  if (title) {
    const tw = c.measureText(title).width;
    if (scroll) { roll(c, tx, ty, tw + 90, ts * 1.34, k); }
    else if (T.plate) { c.fillStyle = '#fffdf7'; c.beginPath(); c.roundRect(tx - tw / 2 - 45, ty - ts * .75, tw + 90, ts * 1.45, 30); c.fill(); }
    else if (T.img) { c.lineJoin = 'round'; c.lineWidth = 20; c.strokeStyle = T.dark ? T.edge || '#1d2b45cc' : '#fffffff0'; c.strokeText(title, tx, ty); }
    c.fillStyle = scroll ? '#4a3a30' : T.ink; c.fillText(title, tx, ty);
  }
  if (S.layout !== 'strip') {
    if (!own) { c.save(); c.shadowColor = '#0003'; c.shadowBlur = 14 * k; c.shadowOffsetY = 5 * k; c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(nx, ny, nw, nh, 16); c.fill(); c.restore(); c.save(); c.globalAlpha = .85; c.fillStyle = '#b9dbe4'; c.translate(nx + 40, ny + 4); c.rotate(-.35); c.fillRect(-75, -24, 150, 48); c.restore(); c.save(); c.globalAlpha = .85; c.fillStyle = '#f6b08e'; c.translate(nx + nw - 40, ny + 4); c.rotate(.35); c.fillRect(-75, -24, 150, 48); c.restore(); }
    const cy = own ? 1505 : ny + nh / 2; fit(c, note, 'N', 76, nw - 90); c.fillStyle = '#4a3a30'; c.fillText(note, 600, cy - 24);
    const d = new Date(); c.font = '40px N'; c.fillStyle = own ? '#d8623f' : '#b0583c'; c.fillText(`${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`, 600, cy + (T.img ? 48 : 62));
  } else {
    fit(c, note, 'N', 50, nw - 40); const w = c.measureText(note).width;
    if (T.plate || T.img) { c.fillStyle = T.dark ? T.edge || '#1d2b45cc' : '#fffdf7'; c.beginPath(); c.roundRect(400 - w / 2 - 30, ny + 2, w + 60, 84, 24); c.fill(); }
    c.fillStyle = T.ink; c.fillText(note, 400, ny + 46);
  }
  if (T.deco && !own && !S.plain) { const P = S.layout === 'strip' ? [[62, 74, 105, -.2], [738, 74, 105, .2], [66, 2322, 95, .15], [734, 2322, 95, -.15]] : [[105, 125, 165, -.18], [1095, 125, 165, .18], [90, L.note[1] + nh - 20, 150, .15], [1110, L.note[1] + nh - 30, 150, -.15]]; T.deco.forEach((id, i) => { const im = pic(`img/${id}.webp`); if (im) sprite(c, im, ...P[i]); }); }
  c.restore();
}
function sprite(c, im, x, y, size, r) { const m = size / Math.max(im.width, im.height); c.save(); c.translate(x, y); c.rotate(r); c.drawImage(im, -im.width * m / 2, -im.height * m / 2, im.width * m, im.height * m); c.restore(); }
// 주인공 둘레: 햇살, 잎, 꽃, 왕관, 이름 리본
const tinted = {}; const flower = col => tinted[col] ??= (() => { const i = pic('img/s6.webp'); if (!i) return null; const o = mk(i.width, i.height), x = o.getContext('2d'); x.drawImage(i, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, o.width, o.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(i, 0, 0); return o; })();
function heroBack(c, k) { if (S.plain || TH[S.theme].clean) return; const [x, y, R] = LAY[S.layout].hero, T = TH[S.theme]; c.save(); c.scale(k, k); c.beginPath(); c.rect(0, 550, 1200, 620); c.clip(); c.translate(x, y); c.fillStyle = T.dark ? '#ffe9a02e' : '#ffd65c55'; for (let i = 0; i < 24; i++) { c.rotate(Math.PI / 12); c.beginPath(); c.moveTo(0, 0); c.lineTo(-52, -720); c.lineTo(52, -720); c.fill(); } c.restore(); }
function heroFront(c, k) {
  const [x, y, R] = LAY[S.layout].hero, at = (deg, d) => [x + Math.cos(deg * Math.PI / 180) * d, y + Math.sin(deg * Math.PI / 180) * d]; c.save(); c.scale(k, k);
  c.strokeStyle = '#fffaf0'; c.lineWidth = 22; c.beginPath(); c.arc(x, y, R + 6, 0, 7); c.stroke();
  c.shadowColor = '#0004'; c.shadowBlur = 7 * k; c.shadowOffsetY = 4 * k;
  for (let i = 0; i < 40; i++) { const g = i * 9 + 4, [lx, ly] = at(g, R + (i % 2 ? 34 : 8)); c.save(); c.translate(lx, ly); c.rotate(g * Math.PI / 180 + (i % 2 ? .5 : 2.2)); c.fillStyle = ['#8fbf7f', '#6ea56b', '#b4d398'][i % 3]; c.beginPath(); c.ellipse(0, 0, 40, 17, 0, 0, 7); c.fill(); c.restore(); }
  c.shadowColor = 'transparent';
  const C = ['#ffb3b8', '#ffffff', '#ffd27a', '#ff9f86', '#d9c2f2', '#ffffff', '#ffc9dc'], Z = [128, 92, 112, 84, 120, 98, 88, 116]; for (let i = 0; i < 20; i++) { const g = -90 + (i + .5) * 18, f = flower(C[i % 7]); if (f) sprite(c, f, ...at(g, R + 18 + (i % 3) * 7), Z[i % 8], i); }
  const im = n => pic(`img/${n}.webp`); if (im('h-crown') && !S.shots[S.hero]?.crown) { c.shadowColor = '#0005'; c.shadowBlur = 9 * k; c.shadowOffsetY = 5 * k; sprite(c, im('h-crown'), x, y - R - 28, 210, 0); }
  if (!S.plain && !TH[S.theme].clean) for (const [n, a, b, s, q] of [['s1', 120, 700, 120, -.2], ['s2', 1085, 715, 112, .2], ['s16', 118, 1010, 130, -.15], ['s1', 1090, 1015, 120, .25]]) if (im(n)) sprite(c, im(n), a, b, s, q);
  const t = $('#heroIn').value.trim(); if (t) { fit(c, t, 'G', 58, 380); const w = c.measureText(t).width / 2 + 46, v = y + R + 14; c.fillStyle = '#b8472a'; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x + d * (w - 30), v - 26); c.lineTo(x + d * (w + 58), v - 26); c.lineTo(x + d * (w + 32), v + 18); c.lineTo(x + d * (w + 58), v + 62); c.lineTo(x + d * (w - 30), v + 62); c.fill(); } c.fillStyle = '#e2694a'; c.beginPath(); c.roundRect(x - w, v - 48, w * 2, 96, 12); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, v + 3); }
  c.restore();
}
function heroCell(c, k, letter, empty) { const [x, y, R] = LAY[S.layout].hero, sh = S.shots.length ? S.shots[S.hero] : null, D = R * 2; let p = null;
  if (sh) { p = slotCrop(sh, [0, 0, D, D], k); if (letter) p = mosaic(p, [...S.got.map(g => g.t), ...S.msgs], 11.5 * k, [(x - R) * k, (y - R) * k]); } else if (empty && pic(DEMO[0].src)) { const i = pic(DEMO[0].src), w = i.width * .3; p = mk(D * k, D * k); p.getContext('2d').drawImage(i, i.width * .5 - w / 2, i.height * .6 - w / 2, w, w, 0, 0, p.width, p.height); }
  heroBack(c, k); c.save(); c.beginPath(); c.arc(x * k, y * k, R * k, 0, 7); c.clip(); c.fillStyle = '#cfe3e8'; c.fillRect((x - R) * k, (y - R) * k, D * k, D * k); if (p) c.drawImage(p, Math.round((x - R) * k), Math.round((y - R) * k)); c.restore(); }
function slotCrop(im, [, , w, h], k, tone) { const o = mk(w * k, h * k); cover(o.getContext('2d'), im, o.width, o.height); return o; }

/* ---------- 글자로 사진 만들기 ---------- */
let spots = []; function mosaic(o, msgs, fs, at) {
  const { width: W, height: H } = o, c = o.getContext('2d'), src = c.getImageData(0, 0, W, H), hi = new ImageData(W, H), a = src.data, b = hi.data;
  for (let i = 0; i < a.length; i += 4) { const l = (a[i] + a[i + 1] + a[i + 2]) / 3, z = v => Math.min(255, Math.max(0, l + (v - l) * 1.3)), p = [z(a[i]), z(a[i + 1]), z(a[i + 2])], light = l > 158, d = Math.max(0, (150 - l) / 150) * .55; // 밝은 곳은 진한 글자, 어두운 곳은 밝은 글자
    for (let n = 0; n < 3; n++) { const v = p[n]; b[i + n] = light ? v * .6 : (v * (1 - d) + [255, 225, 190][n] * d) * 1.12; a[i + n] = light ? v * 1.03 + 3 : v * .76; } b[i + 3] = 255; }
  c.putImageData(src, 0, 0); const H2 = mk(W, H); H2.getContext('2d').putImageData(hi, 0, 0);
  const T = mk(W, H), t = T.getContext('2d'); t.font = `${fs}px N`; t.textBaseline = 'top'; let bag = [];
  for (let y = -fs * .1; y < H; y += fs * 1.06) for (let x = -Math.random() * fs * 9; x < W;) { if (!bag.length) bag = [...msgs].sort(() => Math.random() - .5); const m = bag.pop(), s = m + ' ♥ '; t.fillText(s, x, y); if (at) spots.push([m, at[0] + x, at[1] + y, t.measureText(m).width, fs]); x += t.measureText(s).width; }
  t.globalCompositeOperation = 'source-in'; t.drawImage(H2, 0, 0); c.drawImage(T, 0, 0); return o;
}
function compose(k, { letter = false, stickers = true, empty = false } = {}) {
  const L = LAY[S.layout], o = mk(L.w * k, L.h * k), c = o.getContext('2d'); drawFrame(c, k); if (L.hero) heroCell(c, k, letter, empty);
  L.s.forEach((s, i) => { const sh = S.picks[i] != null ? S.shots[S.picks[i]] : null; if (sh) { let p = slotCrop(sh, s, k); if (letter) p = mosaic(p, [...S.got.map(g => g.t), ...S.msgs], 11.5 * k, [s[0] * k, s[1] * k]); c.drawImage(p, Math.round(s[0] * k), Math.round(s[1] * k)); }
    else { c.fillStyle = '#cfe3e8'; c.fillRect(s[0] * k, s[1] * k, s[2] * k, s[3] * k); const d = empty && pic(DEMO[i % 4].src); if (d) c.drawImage(slotCrop(d, s, k), s[0] * k, s[1] * k); else { c.fillStyle = '#fff'; c.font = `${120 * k}px G`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, (s[0] + s[2] / 2) * k, (s[1] + s[3] / 2) * k); } } });
  if (L.hero) heroFront(c, k); if (stickers) drawStk(c, k); return o;
}
const paint = (cv, o) => { cv.width = o.width; cv.height = o.height; cv.getContext('2d').drawImage(o, 0, 0); };

/* ---------- 고르는 단추 ---------- */
const opts = (box, list, cur, cb) => { box.replaceChildren(...list.map(([id, name, pv]) => { const b = el('button', { className: 'opt' + (id === cur() ? ' on' : ''), onclick: () => { cb(id); opts(box, list, cur, cb); } }, ...(pv ? [pv] : []), name); b.setAttribute('aria-pressed', id === cur()); return b; })); };
function layIcon(l) { const L = LAY[l], c = mk(120, 100), x = c.getContext('2d'), k = 96 / L.h, ox = (120 - L.w * k) / 2; x.fillStyle = '#f6d36b'; x.fillRect(ox, 2, L.w * k, 96); x.fillStyle = '#7fbcd0'; L.s.forEach(s => x.fillRect(ox + s[0] * k, 2 + s[1] * k, s[2] * k, s[3] * k)); if (L.hero) { x.fillStyle = '#d8623f'; x.beginPath(); x.arc(ox + L.hero[0] * k, 2 + L.hero[1] * k, L.hero[2] * k, 0, 7); x.fill(); } return c; }
function themeIcon(t) { const c = mk(150, 100), x = c.getContext('2d'); x.save(); x.scale(.125, .125); TH[t].bg(x, 1200, 800, 'x'); x.restore(); return c; }
function setup0() { opts($('#layouts'), Object.keys(LAY).map(l => [l, LAY[l].n, layIcon(l)]), () => S.layout, v => { S.layout = v; prev0(); }); opts($('#themes'), Object.keys(TH).map(t => [t, TH[t].n, themeIcon(t)]), () => S.theme, v => { S.theme = v; prev0(); }); prev0(); }
const prev0 = () => paint($('#framePrev'), compose(.6, { empty: true, stickers: false }));

/* ---------- 소품 ---------- */
let tab = 'p'; const TABS = { p: '예쁘게', b: '배경', g: '안경', h: '모자', f: '얼굴' };
const icon = src => el('img', { src, alt: '' });
function setupAcc() {
  $('#accTabs').replaceChildren(...Object.entries(TABS).map(([k, n]) => el('button', { textContent: n, className: k === tab ? 'on' : '', onclick: () => { tab = k; setupAcc(); } })));
  $('#power').hidden = tab !== 'p' || S.look === 'none'; $('#accBtns').hidden = tab === 'p' || tab === 'b'; $('#bgTip').hidden = tab !== 'b'; if (tab === 'b') return places($('#accs'), setupAcc); if (tab === 'p') { powers($('#power'), setupAcc); return opts($('#accs'), lookList(), () => S.look, v => { S.look = v; setupAcc(); }); }
  opts($('#accs'), [[null, '없음'], ...Object.entries(ACCS).filter(([, a]) => a.t === tab).map(([id, a]) => [id, a.n, icon(a.src)])], () => S.rand ? '-' : S.acc[tab], v => { S.rand = null; S.acc[tab] = v; });
}
$('#randBtn').onclick = () => { const mix = t => Object.keys(ACCS).filter(k => ACCS[k].t === t).sort(() => Math.random() - .5), G = mix('g'), H = mix('h'), F = mix('f'); S.rand = [0, 1, 2, 3, 4, 5].map(i => ({ g: Math.random() < .7 ? G[i % G.length] : null, h: H[i % H.length], f: Math.random() < .4 ? F[i % F.length] : null })); setupAcc(); toast('사람마다 다른 소품이 붙어요!'); };
$('#clearAcc').onclick = () => { S.rand = null; S.acc = { g: null, h: null, f: null }; setupAcc(); };
// 뒤 배경 고르기. '내 사진 넣기'는 파일을 골라 이 기기에서만 쓴다
function places(box, cb) { const small = id => { const p = place(id); if (!p) return id === 'mine' ? el('span', { className: 'plus', textContent: '+' }) : el('span', { className: 'plus soft2', textContent: id ? '흐림' : '' }); const c = mk(150, 112); c.getContext('2d').drawImage(p, 0, 0, 150, 112); return c; };
  opts(box, [[null, '원래대로', small(null)], ...Object.entries(PLACES).map(([k, n]) => [k, n, small(k)])], () => S.bg, async v => { if (v === 'mine' && (!place('mine') || S.bg === 'mine')) { const f = $('#bgFile'); f.value = ''; f.onchange = async () => { const x = f.files[0]; if (!x) return; if (await setMine(x)) { S.bg = 'mine'; cb(); } else toast('이 사진은 열 수 없어요. 다른 사진을 골라 주세요.'); V.play?.().catch(() => {}); }; f.click(); return; }
    S.bg = v; if (v && !S.demo && !canCut()) { toast('배경을 준비하는 중이에요. 잠깐만요!'); await loadFace(); await cutting; if (!canCut()) { S.bg = null; toast('이 기기에서는 배경을 바꿀 수 없어요'); } } cb(); }); }
const maskNow = mk(960, 720), maskRaw = mk(256, 256); let hasMask = false, cutN = 0;
const scene = o => !S.bg ? o ? o.raw : raw : o ? behind(o.raw, o.mask ??= cutMask(o.raw, mk(256, 256)), S.bg) : hasMask ? behind(raw, maskNow, S.bg) : raw;
// 필터 고르는 그림: 지금 화면(또는 고른 사진)의 얼굴로 보여 준다
function lookList(sh) { const o = mk(960, 720), x = o.getContext('2d'), fs = sh ? sh.faces : faces, src = scene(sh), f = fs[0], e = f ? Math.hypot(f.r.x - f.l.x, f.r.y - f.l.y) : 0, w = Math.min(960, f ? Math.max(e * 3.4, 200) : 720), h = w * .8, cx = f ? f.n.x : 480, cy = f ? f.n.y : 360;
  return Object.entries(LOOKS).map(([k, L]) => { const c = mk(150, 120); beautify(x, src, fs, k, S.power); c.getContext('2d').drawImage(o, Math.min(960 - w, Math.max(0, cx - w / 2)), Math.min(720 - h, Math.max(0, cy - h / 2)), w, h, 0, 0, 150, 120); return [k, L.n, c]; }); }
const powers = (box, cb) => { box.replaceChildren(...[[.5, '살짝'], [1, '보통'], [1.5, '많이']].map(([v, n]) => el('button', { textContent: n, className: S.power === v ? 'on' : '', onclick: () => { S.power = v; cb(); } }))); };
// 찍은 사진을 고른 필터로 다시 그린다 (원래 사진, 얼굴 자리, 소품을 따로 갖고 있다)
function relook(o) { const x = o.getContext('2d'); beautify(x, scene(o), o.faces, S.look, S.power); o.faces.forEach((p, i) => wear(x, p, o.sets[i])); }
function wear(c, p, set) { // p: 화면 좌표의 얼굴 점
  const e = Math.hypot(p.r.x - p.l.x, p.r.y - p.l.y), ang = Math.atan2(p.r.y - p.l.y, p.r.x - p.l.x);
  for (const k of ['h', 'f', 'g']) { const a = ACCS[set[k]], im = a && pic(a.src); if (!im) continue; const at = p[a.at], w = e * a.w, h = w * im.height / im.width; c.save(); c.translate(at.x, at.y); c.rotate(ang); c.drawImage(im, -w / 2, -h * a.ay + e * (a.dy || 0), w, h); c.restore(); }
}

/* ---------- 카메라 ---------- */
const plan = () => LAY[S.layout].hero ? S.quick ? [1, 4] : [3, 6] : [0, S.quick ? 4 : 8], solo = () => S.shots.length < plan()[0];
const label = () => { const [a, b] = plan(), n = S.shots.length; if (n >= a + b) return '사진 고르러 가기'; if (S.one) return n < a ? `주인공 ${n + 1}번째 찍기 (${a}장)` : `${n - a + 1}번째 찍기 (${b}장)`; if (n && n !== a) return `이어서 ${(n < a ? a : a + b) - n}번 찍기`; return !a ? `${b}번 찍기 시작` : S.shots.length === a ? `${b}번 더 찍기` : `주인공 혼자 ${a}번 찍기`; };
// 찍는 방법: 이어서 찍기 / 한 장씩 찍기, 방금 사진 다시 찍기
const ways = () => { $('#ways').replaceChildren(...[[false, '이어서 찍기'], [true, '한 장씩 찍기']].map(([v, n]) => { const b = el('button', { textContent: n, className: S.one === v ? 'on' : '', disabled: shooting, onclick: () => { S.one = v; ways(); $('#shootBtn').disabled || ($('#shootBtn').textContent = label()); } }); b.setAttribute('aria-pressed', S.one === v); return b; })); $('#redo').hidden = !S.shots.length || shooting; };
$('#redo').onclick = () => { if (shooting) return; S.shots.pop(); film(); who(); ways(); $('#shootBtn').textContent = label(); };
const who = () => { const a = plan()[0], s = a && solo(); $('#guide').classList.toggle('on', !!s); $('#who').textContent = !a ? '' : s ? '주인공만 동그라미 안으로!' : '이제 친구와 함께! 혼자라면 다른 표정으로!'; };
const raw = mk(960, 720), rc = raw.getContext('2d'); const V = $('#video'), live = $('#live'), lc = live.getContext('2d'); let landmarker, take = 0, running = false, shooting = false, faces = [], lastT = -1, pose = 0;
let cutting, facing; const loadFace = () => facing ??= loadFace1().finally(() => { if (!landmarker) facing = null; });
async function loadFace1() { const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  try { const M = await import(base + '/vision_bundle.mjs'), { FaceLandmarker, FilesetResolver } = M; const v = await FilesetResolver.forVisionTasks(base + '/wasm');
    const opt = d => ({ baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task', delegate: d }, runningMode: 'VIDEO', numFaces: 6 });
    landmarker = await FaceLandmarker.createFromOptions(v, opt('GPU')).catch(() => FaceLandmarker.createFromOptions(v, opt('CPU'))); if (!cutting) cutting = sleep(S.bg ? 0 : 1500).then(() => loadCut(M, v)).catch(e => { console.warn(e); cutting = null; }); 
  } catch (e) { console.error(e); if (S.step === 1 && !S.demo) $('#camMsg').textContent = '소품을 불러오지 못했어요. 사진은 그대로 찍을 수 있어요.'; }
}
async function startCam() {
  S.demo = false; $('#camMsg').textContent = '카메라를 켜는 중이에요'; $('#shootBtn').disabled = true; $('#shootBtn').textContent = '카메라 켜는 중';
  try { const st = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 960 }, facingMode: 'user' }, audio: false }); if (S.step !== 1) return st.getTracks().forEach(t => t.stop()); V.srcObject = st; await V.play(); }
  catch (e) { console.warn(e); $('#camMsg').textContent = ''; S.demo = true; $('#shootBtn').disabled = false; $('#shootBtn').textContent = label(); toast('카메라가 안 켜져요. 선생님을 불러요! (카메라 허용 확인)'); return loop(); }
  loop(); const B = $('#shootBtn'); B.disabled = false; B.textContent = label(); if (!landmarker) { $('#camMsg').textContent = '소품을 준비하는 중이에요. 처음 한 번만 기다려 주세요.'; B.disabled = true; B.textContent = '소품 준비 중'; await Promise.race([loadFace(), sleep(40000)]); if (!landmarker && S.step === 1) $('#camMsg').textContent = '소품을 불러오지 못했어요. 사진은 그대로 찍을 수 있어요.'; if (!shooting) { B.disabled = false; B.textContent = label(); } } if (landmarker) $('#camMsg').textContent = '';
}
const stopCam = () => { running = false; V.srcObject?.getTracks().forEach(t => t.stop()); V.srcObject = null; };
function loop() { if (running) return; running = true; const f = t => { if (!running) return; frame(t); requestAnimationFrame(f); }; requestAnimationFrame(f); }
const sets = i => S.rand ? S.rand[i % 6] : { ...S.acc }; let lookT = 0, lookN = -1, prevT = 0, slow = 16, lite = false; // 느린 태블릿에서는 미리보기만 가볍게
function frame(t) {
  if (S.demo) { const D = DEMO[pose % 4], one = plan()[0] && solo(), z = one ? 2.1 : 1, W = 984 * z, H = 738 * z, ox = 480 - W / 2 + Math.sin(t / 600) * 8, oy = one ? 390 - .6 * H : -9; rc.fillStyle = '#cfe8f5'; rc.fillRect(0, 0, 960, 720); rc.drawImage(pic(D.src), ox, oy, W, H); const g = p => ({ x: p[0] * W + ox, y: p[1] * H + oy }); { const x = maskNow.getContext('2d'), m = pic(D.src.replace('.jpg', 'm.webp')); x.clearRect(0, 0, 960, 720); if (hasMask = !!m) x.drawImage(m, ox, oy, W, H); } faces = D.faces.filter((_, i) => !one || i === 1).map(f => Object.fromEntries(Object.entries(f).map(([k, p]) => [k, g(p)]))); }
  else if (V.readyState >= 2) {
    const vw = V.videoWidth, vh = V.videoHeight, r = Math.min(vw / 4, vh / 3), sw = r * 4, sh = r * 3, sx = (vw - sw) / 2, sy = (vh - sh) / 2;
    rc.save(); rc.translate(960, 0); rc.scale(-1, 1); rc.drawImage(V, sx, sy, sw, sh, 0, 0, 960, 720); rc.restore();
    if (!S.bg) hasMask = false; else if (canCut() && V.currentTime !== lastT && (!lite || cutN++ % 2 === 0 || !hasMask)) try { const x = maskNow.getContext('2d'); if (cutMask(raw, maskRaw, hasMask)) { x.globalCompositeOperation = 'copy'; x.drawImage(maskRaw, 0, 0, 960, 720); hasMask = true; } } catch (e) { console.warn(e); }
    if (landmarker && V.currentTime !== lastT && (!lite || !S.bg || cutN % 2 === 0)) { lastT = V.currentTime; try { const R = landmarker.detectForVideo(V, performance.now()).faceLandmarks || []; const g = p => ({ x: 960 - (p.x * vw - sx) / sw * 960, y: (p.y * vh - sy) / sh * 720 });
      const nf = R.map(m => ({ l: g(m[263]), r: g(m[33]), b: g(m[168]), t: g(m[10]), n: g(m[1]), m: g(m[13]), c: g(m[152]) })).sort((a, b) => a.b.x - b.b.x);
      if (nf.length === faces.length) nf.forEach((f, i) => { for (const k in f) { const o = faces[i][k], jump = Math.hypot(o.x - f[k].x, o.y - f[k].y) > 60, q = jump ? 1 : .55; f[k] = { x: o.x + (f[k].x - o.x) * q, y: o.y + (f[k].y - o.y) * q }; } }); faces = nf; } catch (e) { console.warn(e); } }
  } else return;
  if (prevT && t - prevT < 400) { slow += ((t - prevT) - slow) * .05; if (slow > 60) lite = true; } prevT = t; beautify(lc, scene(), faces, S.look, S.power, lite); faces.forEach((p, i) => wear(lc, p, sets(i)));
  if (tab === 'p' && S.step === 1 && !shooting && t - lookT > 2500 && faces.length !== lookN) { lookT = t; lookN = faces.length; setupAcc(); }
}
let ac; const beep = (f, d = .12, v = .15) => { try { ac ??= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch {} };
const film = () => $('#film').replaceChildren(...[...Array(plan()[0] + plan()[1])].map((_, i) => { const e = el('i', { className: i < plan()[0] ? 'solo' : '' }); if (S.shots[i]) { const m = mk(160, 120); m.getContext('2d').drawImage(S.shots[i], 0, 0, 160, 120); e.style.backgroundImage = `url(${m.toDataURL('image/jpeg', .7)})`; e.style.borderStyle = 'solid'; } return e; }));
const testing = new URLSearchParams(location.search).has('test'), fast = new URLSearchParams(location.search).has('fast'); // 시험용: 초 세기를 빠르게
$('#shootBtn').onclick = async () => {
  if (shooting || !running) return; if (S.shots.length >= plan()[0] + plan()[1]) return done1(); shooting = true; ways(); const me = ++take, here = () => S.step === 1 && me === take; $('#shootBtn').disabled = true; const [a, b] = plan(); film(); who();
  const from = S.shots.length, to = S.one ? from + 1 : from < a ? a : a + b;
  for (let i = from; i < to && here(); i++) { $('#shootBtn').textContent = `${i - from + 1}번째 사진`; for (let n = S.one ? 3 : i > from ? S.quick ? 3 : 4 : 5; n && here(); n--) { $('#count').textContent = n; beep(660); await sleep(fast ? 40 : 1000); } $('#count').textContent = ''; if (!here()) break;
    const o = mk(960, 720); o.raw = mk(960, 720); o.raw.getContext('2d').drawImage(raw, 0, 0); if (S.demo) { o.mask = mk(960, 720); o.mask.getContext('2d').drawImage(maskNow, 0, 0); } o.faces = faces.map(f => ({ ...f })); o.sets = o.faces.map((_, n) => sets(n)); relook(o); o.crown = i < a && (S.rand ? S.rand[0].h : S.acc.h) === 'h-crown'; S.shots.push(o); pose++; beep(1500, .06, .25); $('#flash').classList.remove('go2'); void $('#flash').offsetWidth; $('#flash').classList.add('go2'); film(); await sleep(fast ? 60 : 500); }
  if (!here()) return; shooting = false; $('#shootBtn').disabled = false; $('#shootBtn').textContent = label(); who(); ways(); if (S.shots.length === a + b && !S.one) done1(); else if (!S.one || S.shots.length === a) beep(990, .3, .12);
};
const done1 = () => { const a = plan()[0]; if (S.quick) S.picks = [0, 1, 2, 3].map(i => i + a); go(2); };

/* ---------- 고르기 ---------- */
function setup2() {
  const A = plan()[0]; $('#heroBox').hidden = !A; $('#pickH').textContent = A ? '친구들과 찍은 사진 4장' : '사진 4장';
  $('#heroPicks').replaceChildren(...S.shots.slice(0, A).map((s, i) => { const c = mk(180, 180); cover(c.getContext('2d'), s, 180, 180); const b = el('button', { className: S.hero === i ? 'on' : '', onclick: () => { S.hero = i; setup2(); } }, c); b.setAttribute('aria-label', `주인공 사진 ${i + 1}${S.hero === i ? ' 고름' : ''}`); return b; }));
  $('#picks').replaceChildren(...S.shots.map((s, i) => { if (i < A) return ''; const c = mk(240, 180); c.getContext('2d').drawImage(s, 0, 0, 240, 180); const n = S.picks.indexOf(i), b = el('button', { className: n >= 0 ? 'on' : '', onclick: () => { n >= 0 ? S.picks.splice(n, 1) : S.picks.length < 4 ? S.picks.push(i) : toast('4장을 다 골랐어요. 하나를 다시 누르면 빠져요.'); setup2(); } }, c, ...(n >= 0 ? [el('b', { textContent: n + 1 })] : [])); b.setAttribute('aria-label', `${i - A + 1}번째 사진${n >= 0 ? ' 고름' : ''}`); return b; }));
  looks2(); prev2(); const need = 4 - S.picks.length; $('#toDeco').disabled = need > 0; $('#skipDeco').hidden = need > 0; $('#toDeco').textContent = need ? `${need}장 더 골라요` : '꾸미러 가기';
}
function looks2() { opts($('#filters'), lookList(S.shots[A2() ? S.hero : S.picks[0] ?? 0]), () => S.look, v => { S.look = v; again2(); }); $('#power2').hidden = S.look === 'none'; powers($('#power2'), again2); places($('#places2'), again2); }
const A2 = () => plan()[0]; const again2 = () => { S.shots.forEach(relook); setup2(); };
const prev2 = () => paint($('#pickPrev'), compose(.6, { stickers: false }));

/* ---------- 스티커 ---------- */
const D = $('#deco'), DK = .8; let base, drag;
const size = s => { const im = pic(s.src), m = s.s / Math.max(im.width, im.height); return [im.width * m, im.height * m]; };
function drawStk(c, k) { c.save(); c.scale(k, k); for (const s of S.stk) sprite(c, pic(s.src), s.x, s.y, s.s, s.r); c.restore(); }
function decoDraw() { const c = D.getContext('2d'); c.drawImage(base, 0, 0); drawStk(c, DK); const s = S.stk[S.sel]; if (!s) return; const [w, h] = size(s); c.save(); c.scale(DK, DK); c.translate(s.x, s.y); c.rotate(s.r); c.strokeStyle = '#d8623f'; c.lineWidth = 5; c.setLineDash([14, 10]); c.strokeRect(-w / 2 - 10, -h / 2 - 10, w + 20, h + 20); c.setLineDash([]); for (const [x, y, f, t] of [[w / 2 + 10, h / 2 + 10, '#f6d36b', ''], [-w / 2 - 10, -h / 2 - 10, '#d8623f', '×']]) { c.fillStyle = f; c.beginPath(); c.arc(x, y, 27, 0, 7); c.fill(); c.stroke(); if (t) { c.fillStyle = '#fff'; c.font = '44px N'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y + 2); } } c.restore(); }
const rebase = () => { base = compose(DK, { stickers: false }); D.width = base.width; D.height = base.height; decoDraw(); };
const clean = (i, was) => { if (!rude(i.value)) return true; i.value = was; toast('고운 말로 바꿔 주세요'); return false; };
for (const id of ['heroIn', 'noteIn', 'titleIn']) { const i = $('#' + id), was = i.value; i.oninput = () => { if (S.step === 3 && !rude(i.value)) rebase(); }; i.onchange = () => { clean(i, was); if (S.step === 3) rebase(); }; }
$('#plain').onchange = e => { S.plain = e.target.checked; rebase(); };
$('#bubble').onsubmit = e => { e.preventDefault(); const i = $('#bubIn'), v = i.value.trim(); if (!v || !clean(i, '')) return; const src = talk(v, ['#f6d36b', '#f6b08e', '#b9dbe4', '#fff3cf'][S.stk.length % 4]); load(src).then(() => { stick(src); i.value = ''; }); };
const stick = src => { const L = LAY[S.layout], H = L.hero ? [[.12, .47], [.88, .47], [.13, .3], [.87, .3], [.13, .8], [.87, .8], [.5, .3], [.5, .8], [.1, .62], [.9, .62]] : [[.2, .3], [.8, .3], [.2, .62], [.8, .62], [.5, .46], [.3, .5], [.7, .5]], [x, y] = H[S.stk.length % H.length], j = () => (Math.random() - .5) * .05; S.stk.push({ src, x: L.w * (x + j()), y: L.h * (y + j()), s: 190, r: (Math.random() - .5) * .4 }); S.sel = S.stk.length - 1; beep(880, .08, .08); decoDraw(); };
function setup3() { base = compose(DK, { stickers: false }); D.width = base.width; D.height = base.height; S.sel = -1; decoDraw();
  $('#stickers').replaceChildren(...STICKERS.map(src => { const b = el('button', { className: 'opt', onclick: () => stick(src) }, icon(pic(src).src)); b.setAttribute('aria-label', '스티커 붙이기'); return b; })); }
const pos = e => { const r = D.getBoundingClientRect(), L = LAY[S.layout]; return { x: (e.clientX - r.left) / r.width * L.w, y: (e.clientY - r.top) / r.height * L.h, u: L.w / r.width }; };
const local = (s, p) => { const x = p.x - s.x, y = p.y - s.y, c = Math.cos(-s.r), n = Math.sin(-s.r); return [x * c - y * n, x * n + y * c]; };
D.onpointerdown = e => { const p = pos(e), s = S.stk[S.sel]; D.setPointerCapture(e.pointerId);
  if (s) { const [x, y] = local(s, p), [w, h] = size(s), R = Math.max(40, 26 * p.u); if (Math.hypot(x - w / 2 - 10, y - h / 2 - 10) < R) { drag = { m: 1, s, d: Math.hypot(p.x - s.x, p.y - s.y), a: Math.atan2(p.y - s.y, p.x - s.x), s0: s.s, r0: s.r }; return; } if (Math.hypot(x + w / 2 + 10, y + h / 2 + 10) < R) { S.stk.splice(S.sel, 1); S.sel = -1; return decoDraw(); } }
  S.sel = S.stk.findLastIndex(q => { const [x, y] = local(q, p), [w, h] = size(q); return Math.abs(x) < w / 2 + 8 && Math.abs(y) < h / 2 + 8; }); const q = S.stk[S.sel]; if (q) drag = { s: q, dx: q.x - p.x, dy: q.y - p.y }; decoDraw(); };
D.onpointermove = e => { if (!drag) return; const p = pos(e), s = drag.s; if (drag.m) { s.s = Math.min(700, Math.max(70, drag.s0 * Math.hypot(p.x - s.x, p.y - s.y) / drag.d)); s.r = drag.r0 + Math.atan2(p.y - s.y, p.x - s.x) - drag.a; } else { s.x = p.x + drag.dx; s.y = p.y + drag.dy; } decoDraw(); };
D.onpointerup = D.onpointercancel = () => drag = null;
$('#undoSt').onclick = () => { S.stk.splice(S.sel >= 0 ? S.sel : -1, 1); S.sel = -1; decoDraw(); }; $('#clearSt').onclick = () => { S.stk = []; S.sel = -1; decoDraw(); };

/* ---------- 한마디 ---------- */
const ASK = { '고마웠던 일': '함께해서 고마웠던 일은 뭐예요?', '웃겼던 일': '같이 웃었던 순간이 있나요?', '잘하는 것': '친구들이 잘하는 건 뭐예요?', '새 학년 응원': '새 학년이 되는 친구에게 응원 한마디!' };
const SAMPLE = ['발표할 때 진짜 멋있었어', '지우개 빌려줘서 고마워', '체육 시간에 같이 뛰어서 신났어', '너는 우리 반 웃음 버튼이야', '모르는 문제 알려 줘서 고마웠어', '급식 줄에서 한 얘기 안 잊을게', '네 그림 볼 때마다 감탄했어', '내가 울 때 옆에 있어 줘서 고마워', '새 학년 가도 인사하자', '너랑 짝일 때 제일 많이 웃었어'];
function msgs() { $('#msgs').replaceChildren(...(S.msgs.length ? S.msgs.map((m, i) => el('li', {}, m, el('button', { textContent: '×', ariaLabel: '지우기', onclick: () => { S.msgs.splice(i, 1); msgs(); } }))) : [el('p', { className: 'tip', textContent: '아직 한마디가 없어요. 한 줄만 있어도 사진을 만들 수 있어요.' })])); $('#toDone').disabled = !S.msgs.length && !S.got.length; const g = S.got.length > 0; $('#gotBox').classList.toggle('full', g); $('#gotT').textContent = g ? '친구들의 한마디가 도착했어요!' : '번호표가 있으면 받은 한마디를 가져와요'; $('#gotF').hidden = g; $('#moreBtn').hidden = !g || S.more; $('#own').hidden = g && !S.more; $('#msgs').classList.toggle('sealed', g);
  if (g) $('#msgs').prepend(el('li', { className: 'seal' }, icon('img/s3.webp'), el('b', { textContent: '무슨 말이 왔을까요?' }), '사진 속에 숨어 있어요. 사진을 만들고 찾아보세요!')); if (g && !S.msgs.length) $('#msgs p')?.remove(); }
$('#moreBtn').onclick = () => { S.more = true; msgs(); };
const ask2 = (text, yes, no) => new Promise(res => { const d = $('#ask2'); d.querySelector('p').textContent = text; const [n, y] = d.querySelectorAll('button'); n.textContent = no; y.textContent = yes; d.returnValue = ''; n.onclick = () => d.close('no'); y.onclick = () => d.close('yes'); d.onclose = () => res(d.returnValue); d.showModal(); });
const lastCode = () => { try { return localStorage.getItem('letter-code') || ''; } catch { return ''; } }; $('#gC').value = lastCode();
async function askMe() { const m = box.get('me'); if (!m || S.got.length) return; const y = await ask2(`${m.no}번 친구 맞아요?\n${m.no}번에게 온 한마디를 사진에 담을게요.`, `네, ${m.no}번이에요`, '아니에요'); if (y === 'yes') { $('#gC').value = m.code; $('#gN').value = m.no; $('#gP').value = m.pin; $('#gotF').requestSubmit($('#gotF button')); } else if (y === 'no') { box.set('me', null); $('#gN').value = $('#gP').value = ''; } }
$('#gotF').onsubmit = async e => { e.preventDefault(); const b = e.submitter, m = { code: $('#gC').value.trim().toUpperCase(), no: +$('#gN').value, pin: $('#gP').value.trim() }; b.disabled = true; const g = await api('mine', { p_code: m.code, p_no: m.no, p_pin: m.pin }); b.disabled = false; if (g.error) return toast(why(g)); if (!g.notes.length) return toast('아직 받은 한마디가 없어요. 아래에 직접 써도 돼요.'); box.set('me', m); try { localStorage.setItem('letter-code', m.code); } catch {} S.got = g.notes; msgs(); [660, 880, 1100].forEach((n, i) => setTimeout(() => beep(n, .2, .1), i * 90)); };
$('#asks').replaceChildren(...Object.entries(ASK).map(([k, q]) => el('button', { className: 'soft', textContent: k, onclick: () => { $('#ask').textContent = q; $('#msgIn').focus(); } }))); $('#ask').textContent = '친구에게 하고 싶은 말을 한 줄씩 넣어 주세요.';
const add = () => { const v = $('#msgIn').value.trim(); if (!v || !clean($('#msgIn'), v)) return; S.msgs.push(v); $('#msgIn').value = ''; msgs(); $('#msgs').scrollTop = 1e6; }; $('#addMsg').onclick = add; $('#msgIn').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) add(); };
$('#sample').onclick = () => { S.msgs = [...new Set([...S.msgs, ...SAMPLE])]; msgs(); };

/* ---------- 완성 ---------- */
let out = {}, anim = 0; const DN = $('#done');
async function finish() { toast('친구들의 한마디로 사진을 그리는 중이에요'); await sleep(60); spots = []; out = { letter: compose(2, { letter: true }), plain: compose(2) }; S.mode = 'letter'; modes(); fly(); }
const modes = () => $('#modes').replaceChildren(...[['letter', '글자 사진'], ['plain', '그냥 사진']].map(([k, n]) => el('button', { textContent: n, className: S.mode === k ? 'on' : '', onclick: () => { S.mode = k; anim++; modes(); show(); } })));
const show = () => { const L = LAY[S.layout], k = 1000 / L.w; DN.width = 1000; DN.height = L.h * k; const c = DN.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(out[S.mode], 0, 0, DN.width, DN.height); };
function fly() { // 한마디 조각이 봉투에서 나와 제자리로 날아간다
  const L = LAY[S.layout], k = 1000 / L.w, me = ++anim, c = DN.getContext('2d'); S.mode = 'letter'; modes(); show();
  const fin = mk(DN.width, DN.height); fin.getContext('2d').drawImage(DN, 0, 0); const bg = mk(DN.width, DN.height), b = bg.getContext('2d'); b.drawImage(fin, 0, 0); b.fillStyle = '#fff6e6'; L.s.forEach(s => b.fillRect(s[0] * k, s[1] * k, s[2] * k, s[3] * k)); const h = L.hero, cells = h ? [...L.s, [h[0] - h[2], h[1] - h[2], h[2] * 2, h[2] * 2]] : L.s; if (h) { b.beginPath(); b.arc(h[0] * k, h[1] * k, h[2] * k, 0, 7); b.fill(); }
  const P = []; cells.forEach((s, q) => { const rows = Math.round(s[3] / 24), cols = Math.max(2, Math.round(s[2] / 180)), w = s[2] * k / cols, h = s[3] * k / rows; for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) P.push({ x: s[0] * k + i * w, y: s[1] * k + r * h, w, h, d: Math.random() * 1500 + q * 350, a: (Math.random() - .5) * 5, sx: DN.width / 2 + (Math.random() - .5) * 300, sy: DN.height * .9 }); });
  const t0 = performance.now(), D = 1100, end = 1500 + 350 * (cells.length - 1) + D; const f = now => { if (me !== anim) return; const t = now - t0; c.drawImage(bg, 0, 0); const up = []; for (const p of P) { const u = (t - p.d) / D; if (u <= 0) continue; u >= 1 ? c.drawImage(fin, p.x, p.y, p.w, p.h, p.x, p.y, p.w, p.h) : up.push([p, 1 - (1 - u) ** 3]); }
    for (const [p, e] of up) { const x = p.sx + (p.x + p.w / 2 - p.sx) * e, y = p.sy + (p.y + p.h / 2 - p.sy) * e - Math.sin(e * Math.PI) * 160, z = 1.5 - .5 * e; c.save(); c.translate(x, y); c.rotate(p.a * (1 - e)); c.scale(z, z); c.drawImage(fin, p.x, p.y, p.w, p.h, -p.w / 2, -p.h / 2, p.w, p.h); c.restore(); }
    if (t < end) requestAnimationFrame(f); else { show(); [523, 659, 784].forEach((n, i) => setTimeout(() => beep(n, .35, .1), i * 110)); } }; requestAnimationFrame(f); }
$('#readBtn').onclick = () => { $('#readL').replaceChildren(...[...S.got, ...S.msgs.map(t => ({ t, own: 1 }))].map(g => el('li', { className: g.teacher ? 'teacher' : '' }, (g.teacher ? '선생님: ' : g.own && S.got.length ? '내가 쓴 말: ' : '') + g.t))); $('#read').showModal(); };
const blob = () => new Promise(r => out[S.mode].toBlob(r, 'image/jpeg', .93));
$('#save').onclick = async () => { const d = new Date(), z = n => String(n).padStart(2, '0'), a = el('a', { href: URL.createObjectURL(await blob()), download: `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_글자인생네컷.jpg` }); a.click(); saved = true; toast('사진을 저장했어요'); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$('#print').onclick = async () => { const i = $('#printImg'); i.src = URL.createObjectURL(await blob()); await i.decode(); saved = true; print(); };
$('#replay').onclick = fly; const zi = $('#zoom img'), quest = $('#quest'), Z = $('#zoom'); let hunt = null, found = new Set(), foundFor = null;
const openZoom = async () => { zi.src = URL.createObjectURL(await blob()); Z.classList.remove('near'); Z.classList.add('on'); }, closeZoom = () => { Z.classList.remove('on'); quest.textContent = ''; $('#card').classList.remove('on'); hunt = null; URL.revokeObjectURL(zi.src); };
DN.onclick = openZoom; $('#zoom > button').onclick = closeZoom;
const burst = (x, y, n) => { for (let i = 0; i < n; i++) { const s = el('i', { className: 'pop', textContent: i % 3 ? '★' : '♥' }), d = 90 + Math.random() * 130; s.style.cssText = `left:${x}px;top:${y}px;--x:${Math.cos(i * 6.28 / n) * d}px;--y:${Math.sin(i * 6.28 / n) * d}px`; Z.append(s); setTimeout(() => s.remove(), 900); } };
const tell = () => quest.textContent = found.size === hunt.length ? `한마디 ${hunt.length}개를 모두 찾았어요!` : found.size ? `♥ ${hunt.length}개 가운데 ${found.size}개 찾음` : Z.classList.contains('near') ? '글자를 눌러 숨은 한마디를 찾아요!' : '사진을 누르면 가까이 보여요!';
$('#findBtn').onclick = async e => { const b = e.currentTarget; b.disabled = true; S.mode = 'letter'; anim++; modes(); show(); hunt = [...new Set([...S.got.map(g => g.t), ...S.msgs])]; if (foundFor !== out) { found = new Set(); foundFor = out; } await openZoom(); b.disabled = false; tell(); };
zi.onclick = e => { const r = zi.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height, L = LAY[S.layout];
  if (!Z.classList.contains('near')) { Z.classList.add('near'); const w = $('#zoom div'); w.scrollTo(zi.offsetWidth * fx - w.clientWidth / 2 + zi.offsetLeft, zi.offsetHeight * fy - w.clientHeight / 2); if (hunt) tell(); return; }
  if (!hunt) return Z.classList.remove('near'); const x = fx * L.w * 2, y = fy * L.h * 2, on = spots.findLast(([, a, b, w, h]) => x > a - 8 && x < a + w + 8 && y > b - 4 && y < b + h + 4); if (!on) return beep(300, .08, .05);
  const m = on[0], first = !found.has(m), g = S.got.find(g => g.t === m); found.add(m); tell(); const K = $('#card'); K.textContent = (g?.teacher ? '선생님: ' : '') + m; K.classList.remove('on'); void K.offsetWidth; K.classList.add('on');
  if (first) { burst(e.clientX, e.clientY, 14); [660, 880, 1100].forEach((n, i) => setTimeout(() => beep(n, .22, .1), i * 80)); if (found.size === hunt.length) { for (let i = 0; i < 6; i++) setTimeout(() => burst(innerWidth * (.15 + Math.random() * .7), innerHeight * (.2 + Math.random() * .5), 18), i * 220); [523, 659, 784, 1047].forEach((n, i) => setTimeout(() => beep(n, .4, .12), 300 + i * 130)); } } else beep(520, .08, .05); };

/* ---------- 순서 ---------- */
const NAMES = ['틀', '찍기', '고르기', '꾸미기', '한마디', '완성'];
function go(n) { S.step = n; take++; shooting = false; $('#count').textContent = ''; $('#shootBtn').disabled = false; $$('section').forEach((s, i) => s.classList.toggle('on', i === n)); $('#steps').replaceChildren(...NAMES.map((t, i) => el('li', { textContent: t, className: i === n ? 'on' : i < n ? 'ok' : '' }))); if (n !== 1) stopCam(); anim++; scrollTo(0, 0);
  if (n && history.state !== 1) history.pushState(1, ''); if (n === 1) saved = false; if (n === 0) setup0(); $('#heroRow').hidden = !LAY[S.layout].hero; if (n === 1) { S.shots = []; S.picks = []; S.hero = 0; setupAcc(); film(); who(); ways(); $('#shootBtn').textContent = label(); } if (n === 2) setup2(); if (n === 3) setup3(); if (n === 4) { msgs(); askMe(); } if (n === 5) finish(); }
const ready = async b => { if (document.body.dataset.ready) return true; const n = b.textContent; b.textContent = '소품을 받는 중이에요'; $('#camBtn').disabled = $('#demoBtn').disabled = true; await rest; b.textContent = n; $('#camBtn').disabled = $('#demoBtn').disabled = false; return S.step === 0; };
$('#camBtn').onclick = async e => { if (!await ready(e.currentTarget)) return; go(1); startCam(); }; $('#demoBtn').onclick = async e => { if (!await ready(e.currentTarget)) return; go(1); S.demo = true; $('#camMsg').textContent = ''; loop(); };
$$('[data-back]').forEach(b => b.onclick = () => go(S.step - 1)); $('#again').onclick = () => { S.stk = []; const d = S.demo; go(1); d ? loop() : startCam(); }; $('#toDeco').onclick = async () => { $('#toDeco').disabled = true; await rest; go(3); }; $('#toMsg').onclick = () => go(4); $('#skipDeco').onclick = async () => { await rest; go(4); }; $('#quick').onchange = e => S.quick = e.target.checked; $('#toDone').onclick = () => go(5);
let saved = false; addEventListener('beforeunload', e => { if (S.step > 1 && !saved && !testing) e.preventDefault(); });
history.replaceState(0, ''); addEventListener('popstate', () => { if (S.step === 0) return; history.pushState(1, ''); if (document.querySelector('dialog[open]')) return document.querySelector('dialog[open]').close(); if (S.step === 2) return toast('다시 찍으려면 “다시 찍기”를 눌러요'); go(S.step - 1); });
$$('#titles button').forEach(b => b.onclick = () => { $('#titleIn').value = b.textContent; rebase(); }); const DEF = Object.fromEntries(['heroIn', 'noteIn'].map(k => [k, $('#' + k).value]));
const fresh = keep => { Object.assign(S, { shots: [], picks: [], stk: [], look: 'clear', power: 1, bg: keep ? S.bg : null, rand: null, plain: false }); if (!keep) dropMine(); $('#plain').checked = false; if (!keep) { Object.assign(S, { msgs: [], got: [], more: false }); box.set('me', null); for (const k in DEF) $('#' + k).value = DEF[k]; $('#gN').value = $('#gP').value = $('#msgIn').value = ''; $('#gC').value = lastCode(); } go(0); };
const sure = async () => saved || testing || await ask2('아직 사진을 저장하지 않았어요.\n지금 나가면 이 사진은 사라져요.', '돌아가서 저장할래요', '그냥 나가기') === 'no';
$('#restart').onclick = async () => { if (await sure()) fresh(false); }; $('#oneMore').onclick = async () => { if (await sure()) fresh(true); };

/* 글씨 스티커는 여기서 그린다 */
function talk(t, col) { const c = mk(420, 250), x = c.getContext('2d'); x.fillStyle = col; x.strokeStyle = '#fffdf7'; x.lineWidth = 16; x.lineJoin = 'round'; x.beginPath(); x.roundRect(14, 14, 392, 176, 60); x.moveTo(110, 185); x.lineTo(100, 236); x.lineTo(175, 188); x.stroke(); x.fill(); x.fillStyle = '#4a3a30'; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, t, 'G', 84, 330); x.fillText(t, 210, 106); return c.toDataURL(); }
// 첫 화면에 필요한 것만 먼저 받아 열고, 나머지는 틀을 고르는 동안 받는다
await Promise.all([document.fonts.load('40px N', '가'), ...['img/s6.webp', 'img/h-crown.webp', ...DEMO.map(d => d.src)].map(load)]); DEMO.forEach(d => load(d.src.replace('.jpg', 'm.webp')));
if (new URLSearchParams(location.search).has('test')) window.T = { S, TH, LAY, compose };
go(0); document.body.classList.remove('wait');
rest = Promise.all([document.fonts.load('40px G', '가').catch(() => {}).then(() => { [['고마워', '#f6d36b'], ['최고야!', '#f6b08e'], ['또 만나', '#b9dbe4'], ['찰칵!', '#fff3cf'], ['우리 반 짱', '#f6b08e'], ['방학이다!', '#b9dbe4']].forEach(([t, c]) => STICKERS.push(talk(t, c))); return Promise.all(STICKERS.map(load)); }), 'img/frame.webp', ...Object.values(TH).map(t => t.img).filter(Boolean), ...Object.values(ACCS).map(a => a.src)].map(x => typeof x === 'string' ? load(x) : x)).then(() => {
  for (const k in ACCS) if (!pic(ACCS[k].src)) delete ACCS[k]; for (let i = STICKERS.length; i--;) if (!pic(STICKERS[i])) STICKERS.splice(i, 1);
  for (const k in TH) if (TH[k].img && !pic(TH[k].img)) { delete TH[k]; if (S.theme === k) S.theme = 'paper'; }
  document.body.dataset.ready = 1; loadFace(); if (S.step === 0) setup0(); if (S.step === 1) setupAcc(); if (S.step === 2) prev2();
});
