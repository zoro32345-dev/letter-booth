// 얼굴이 예쁘게 나오는 필터. 얼굴 모양은 바꾸지 않고, 피부 결과 빛, 색만 다듬는다. 모두 이 기기 안에서 한다.
// s 피부 부드럽게, b 밝게, c 또렷하게, v 색 진하게, w 따뜻하게(-는 시원하게), p 분홍빛, f 바랜 느낌, m 흑백, cheek 볼 색
export const LOOKS = {
  none: { n: '그대로' },
  clear: { n: '맑은 피부', s: .75, b: .16, c: .04, v: .04, p: .02, cheek: .10 },
  soft: { n: '뽀샤시', s: 1, b: .30, c: -.05, v: -.02, p: .04, glow: .22, cheek: .14 },
  rosy: { n: '생기 볼', s: .7, b: .14, c: .04, v: .10, w: .02, p: .03, cheek: .34 },
  peach: { n: '복숭아', s: .75, b: .18, v: .06, w: .07, p: .03, cheek: .24, tone: '#ff8a5c' },
  milk: { n: '우윳빛', s: .9, b: .42, c: -.02, v: -.06, p: .02, cheek: .14 },
  sky: { n: '맑은 하늘', s: .6, b: .16, c: .05, v: .08, w: -.06, cheek: .12 },
  film: { n: '필름', s: .45, b: .06, c: -.04, v: -.12, w: .06, f: .09, cheek: .10 },
  mono: { n: '흑백', s: .7, b: .14, c: .12, m: 1 }
};
const VS = 'attribute vec2 a;varying vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform float N,s,b,c,v,w,p,f,m,glow;
float L(vec3 k){return dot(k,vec3(.299,.587,.114));}
void main(){vec3 o=texture2D(t,u).rgb,sum=o,g=vec3(0.);float W=1.;
 for(int i=0;i<28;i++){float n=float(i)+1.,a=n*2.39996,r=sqrt(n/N);if(n>N)break;vec2 d=vec2(cos(a),sin(a))*r;vec3 q=texture2D(t,u+d*px*11.).rgb;float e=distance(q,o),k=exp(-e*e*70.);sum+=q*k;W+=k;g+=texture2D(t,u+d*px*26.).rgb;}
 vec3 blur=sum/W;g/=N;float cb=.5-.169*o.r-.331*o.g+.5*o.b,cr=.5+.5*o.r-.419*o.g-.081*o.b;
 float skin=smoothstep(.0,.035,cr-.515)*smoothstep(.235,.20,cr-.5)*smoothstep(.0,.04,.53-cb)*smoothstep(.12,.28,L(o));
 vec3 x=mix(o,blur+(o-blur)*.12,s*mix(.12,1.,skin));x=1.-(1.-x)*(1.-g*g*glow);
 x=pow(clamp(x,0.,1.),vec3(1./(1.+b*(1.+.35*skin))));x=(x-.5)*(1.+c)+.5;float l=L(x);x=mix(vec3(l),x,1.+v);x+=vec3(w,w*.15,-w)*.8*(w<0.?1.-.8*skin:1.)+vec3(p,-p*.25,p*.45)*(.5+.5*skin);
 x=mix(x,vec3(L(x)),m);x=x*(1.-f)+f*.85;gl_FragColor=vec4(clamp(x,0.,1.),1.);}`;
let G; function init() { const cv = document.createElement('canvas'); cv.width = 960; cv.height = 720; const g = cv.getContext('webgl', { preserveDrawingBuffer: true, antialias: false, alpha: false }); if (!g) return null;
  const P = g.createProgram(); for (const [k, src] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const h = g.createShader(k); g.shaderSource(h, src); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) { console.warn(g.getShaderInfoLog(h)); return null; } g.attachShader(P, h); }
  g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return null; g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(P, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
  g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const [k, x] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, x); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
  cv.addEventListener('webglcontextlost', () => G = undefined); return { cv, g, u: Object.fromEntries(['px', 'N', 's', 'b', 'c', 'v', 'w', 'p', 'f', 'm', 'glow'].map(k => [k, g.getUniformLocation(P, k)])) }; }
// k0: 미리보기는 작게 그려 가볍게 (찍은 사진은 1)
// src: 그림, faces: 얼굴 점, power: 0.5 살짝, 1 보통, 1.5 많이. c 에 그린다.
export function beautify(c, src, faces, id, power = 1, k0 = 1) {
  const L = LOOKS[id] || LOOKS.none; if (id !== 'none' && G === undefined) G = init(); const W = src.width, H = src.height; if (id === 'none' || !G) { c.drawImage(src, 0, 0); return; }
  const { g, u, cv } = G; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, src); g.uniform1f(u.N, k0 < 1 ? 14 : 28); const w = Math.round(W * k0), h = Math.round(H * k0); g.viewport(0, H - h, w, h); g.uniform2f(u.px, 1 / W, 1 / H); for (const k of ['s', 'b', 'c', 'v', 'w', 'p', 'f', 'glow']) g.uniform1f(u[k], k === 's' ? Math.min(1, (L[k] || 0) * power) : (L[k] || 0) * power); g.uniform1f(u.m, L.m || 0); g.drawArrays(g.TRIANGLES, 0, 3); c.drawImage(cv, 0, 0, w, h, 0, 0, W, H);
  if (L.cheek) for (const p of faces) { const ex = p.r.x - p.l.x, ey = p.r.y - p.l.y, e = Math.hypot(ex, ey), dx = p.m.x - p.b.x, dy = p.m.y - p.b.y; c.save(); c.globalCompositeOperation = 'soft-light'; for (const o of [p.l, p.r]) { const s = o === p.l ? -1 : 1, x = o.x + dx * .52 + ex * .02 * s, y = o.y + dy * .52 + ey * .02 * s, R = e * .3, q = c.createRadialGradient(x, y, 0, x, y, R), a = Math.min(1, L.cheek * power * 2.2), h = L.tone || '#ff5f7e'; q.addColorStop(0, h + Math.round(a * 255).toString(16).padStart(2, '0')); q.addColorStop(.45, h + Math.round(a * 150).toString(16).padStart(2, '0')); q.addColorStop(1, h + '00'); c.fillStyle = q; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); } c.restore(); }
}
