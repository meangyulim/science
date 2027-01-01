/* X33-03 플랑크 복사와 별의 온도: ① 모드 세기(상자에 꼭 맞는 빛을 세고 평균 에너지를 곱한다) ② 별과 지구(별의 색, 밝기, 행성의 평형 온도, 온실 효과).
   ① 한 변 1 μm 인 상자와 10¹⁴ Hz 너비로 센다. 막대는 정상파를 하나하나 센 수다. ② 별의 크기는 태양과 같고 그림 속 크기와 거리는 실제 비율이 아니다.
   별의 색은 플랑크 곡선에서 셈한 값이다. 계산은 X33-03-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X33_03;
  const {min, max, abs, floor, ceil, round, PI, sin, cos, sqrt, hypot, log10} = Math, TAU = PI * 2;
  const BGA = '250,241,228', BGB = '255,253,250', SHADE = 'rgba(95,65,30,.17)';
  const FC = '#5b4bb0', TC = C.red, GC = C.blue, EC = '#8a6100', UC = C.orange, UT = C.orangeT, GREY = '#8b97a2';
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = SHADE; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const ring = (g, x, y, r, c, w, dash) => { g.beginPath(); g.arc(x, y, max(0, r), 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const faint = (g, a, f) => { if (a < .01) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  const rn = (i, q = 0) => { const z = sin(i * 12.9898 + q * 78.233 + 4.1) * 43758.5453; return z - floor(z); };
  /* 바탕. 넓은 화면에서 글이 놓이는 쪽은 아래 색으로 덮는다 */
  const back = (g, w, h, m) => {
    pen.fade(g, 0, 0, w, h, `rgb(${BGA})`, `rgb(${BGB})`);
    const x0 = m.A.x0;
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 8, 0);
    s.addColorStop(0, `rgba(${BGB},1)`); s.addColorStop(1, `rgba(${BGB},0)`);
    g.fillStyle = `rgb(${BGB})`; g.fillRect(0, 0, x0 - 69, h); g.fillStyle = s; g.fillRect(x0 - 70, 0, 78, h);
  };
  /* 그림이 들어갈 자리와 좌우로 나누기 */
  const room = m => { const {w, h, A, small} = m, x = A.x0 + (small ? 6 : 14), y = A.y0 + (small ? 0 : 14); return {x, y, w: w - (small ? 6 : 26) - x, h: h - (small ? 6 : 24) - y}; };
  const split = (R, m, k) => { const gap = m.small ? 6 : 16, a = (R.w - gap) * k; return [{...R, w: a}, {x: R.x + a + gap, y: R.y, w: R.w - a - gap, h: R.h}]; };
  const px = m => (m.small ? 13 : 15);
  /* 첨자가 있는 글: 10^{23}, k_{F} */
  const cut = t => t.split(/([\^_]\{[^}]*\})/).filter(Boolean).map(a => (/^[\^_]\{/.test(a) ? {t: a.slice(2, -1), up: a[0] === '^' ? -1 : 1} : {t: a}));
  const richW = (g, t, p, w = 600) => cut(t).reduce((z, a) => z + pen.wide(g, a.t, a.up ? p * .7 : p, w), 0);
  const rich = (g, t, x, y, p, o = {}) => {
    const W = richW(g, t, p, o.w || 500), L = cut(t);
    let X = o.al === 'left' ? x : o.al === 'right' ? x - W : x - W / 2;
    for (const a of L) { const q = a.up ? p * .7 : p; pen.text(g, a.t, X, a.up ? y + p * (a.up < 0 ? -.34 : .28) : y, q, {...o, al: 'left'}); X += pen.wide(g, a.t, q, o.w || 500); }
    return W;
  };
  const pill = (g, m, t, x, y, c, o = {}) => {
    const p = m.small ? o.ps || 13 : o.px || 16, W = richW(g, t, p) + p * 1.1, h = p * 1.75;
    let X = o.al === 'left' ? x : o.al === 'right' ? x - W : x - W / 2;
    X = clamp(X, 5, m.w - W - 5);
    g.save(); g.shadowColor = SHADE; g.shadowBlur = 6; g.shadowOffsetY = 1.5; pen.box(g, X, y - h / 2, W, h, h * .26, '#fff'); g.restore();
    rich(g, t, X + p * .55, y + .5, p, {al: 'left', w: 600, halo: 0, c});
    return {x: X, w: W, h};
  };
  const note = (g, m, t, x, y, al = 'right', c = C.soft, halo = 4) => rich(g, t, x, y, m.small ? 13 : 14, {al, c, halo, w: 400});
  /* 그래프 판. o: x [처음, 끝], y [처음, 끝], xt·yt 눈금 [[값, 글]], xn·yn 축 이름, xc·yc 색 */
  const axes = (g, m, Q, o) => {
    const {small} = m, p = px(m), l = small ? o.ls ?? 30 : o.l ?? 54, r = small ? 12 : 26, t = o.t ?? (small ? 27 : 50), b = o.b ?? (small ? 36 : 56), [x0, x1] = o.x, [y0, y1] = o.y;
    const X = v => Q.x + l + (Q.w - l - r) * (v - x0) / (x1 - x0), Y = v => Q.y + Q.h - b - (Q.h - t - b) * (v - y0) / (y1 - y0);
    if (!o.bare) card(g, Q.x, Q.y, Q.w, Q.h);
    for (const [v, s] of o.yt || []) { pen.line(g, [[X(x0), Y(v)], [X(x1), Y(v)]], '#ebeaee', 1.2); rich(g, s, X(x0) - (small ? 5 : 9), Y(v), p, {al: 'right', halo: 0, c: C.soft, w: 400}); }
    for (const [v, s] of o.xt || []) { pen.line(g, [[X(v), Y(y0)], [X(v), Y(y0) + 4]], '#98a2ac', 1.4); rich(g, s, X(v), Y(y0) + (small ? 11 : 17), p, {halo: 0, c: C.soft, w: 400}); }
    pen.line(g, [[X(x0), Y(y1)], [X(x0), Y(y0)], [X(x1), Y(y0)]], '#8b97a2', 1.8);
    if (o.yn) rich(g, o.yn, Q.x + (small ? 7 : 14), Q.y + (small ? 13 : 24), p, {al: 'left', halo: 0, w: 600, c: o.yc || C.soft});
    if (o.xn) rich(g, o.xn, Q.x + Q.w - (small ? 7 : 14), Q.y + Q.h - (small ? 9 : 15), p, {al: 'right', halo: 0, w: 600, c: o.xc || C.soft});
    const path = (f, a, c, n = 160) => Array.from({length: n + 1}, (_, i) => { const v = a + (c - a) * i / n; return [X(v), Y(f(v))]; });
    return {X, Y, path, x0: X(x0), x1: X(x1), y0: Y(y0), y1: Y(y1)};
  };
  const mark = (g, m, x, y, c, r = 1) => { const q = (m.small ? 5 : 8.5) * r; pen.dot(g, x, y, q, '#fff'); pen.dot(g, x, y, q * .74, c); };
  /* 어두운 판과 별 */
  const sky = (g, x, y, w, h, n = 46, r = 12) => { g.save(); g.shadowColor = SHADE; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, '#141a33'); g.restore(); for (let i = 0; i < n; i++) pen.dot(g, x + 6 + rn(i, 1) * (w - 12), y + 6 + rn(i, 2) * (h - 12), .5 + rn(i, 3) * .9, `rgba(255,255,255,${.25 + rn(i, 4) * .4})`); };
  const glow = (g, x, y, r, c, a) => { const s = g.createRadialGradient(x, y, 0, x, y, max(1, r)); s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(.45, `rgba(${c},${a * .4})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.beginPath(); g.arc(x, y, max(1, r), 0, 7); g.fill(); };
  const LAND = [[-.35, -.3, .42, .26, .3], [-.18, .3, .2, .36, -.2], [.42, -.12, .26, .42, .25], [.62, .42, .18, .14, 0], [1.35, -.25, .5, .3, .1], [1.5, .38, .2, .2, .4], [-1.3, -.2, .4, .34, .1], [-1.2, .45, .24, .3, .1]];
  /* 지구. q 는 자전한 정도(바퀴) */
  const earth = (g, x, y, r, q = 0) => {
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
    const s = g.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r); s.addColorStop(0, '#8cc4f2'); s.addColorStop(.6, '#3b82c9'); s.addColorStop(1, '#245a96'); pen.dot(g, x, y, r, s);
    const sh = ((q * 3.2) % 3.2 + 3.2) % 3.2; for (const [a, b, u, v, k] of LAND) for (const d of [-3.2, 0, 3.2]) { const X = a + sh + d; if (abs(X) > 1.6) continue; g.beginPath(); g.ellipse(x + X * r * .95, y + b * r, u * r, v * r, k, 0, 7); g.fillStyle = '#6fa768'; g.fill(); }
    for (const e of [-1, 1]) { g.beginPath(); g.ellipse(x, y + e * r * .98, r * .5, r * .16, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill(); }
    g.restore();
  };
  const css = (c, a = 1) => `rgba(${c.map(round).join()},${a})`;
  /* 보이는 빛의 색: 파장(nm)마다 눈에 편하게 누른 빛깔 */
  const WV = [[380, 104, 66, 170], [425, 92, 80, 205], [460, 62, 120, 220], [490, 52, 150, 205], [520, 70, 168, 92], [560, 158, 190, 62], [580, 236, 194, 52], [600, 238, 146, 46], [630, 219, 78, 52], [680, 186, 52, 42], [750, 150, 42, 38]], hueL = L => { const v = clamp(L, 380, 750); let i = 0; while (i < WV.length - 2 && v > WV[i + 1][0]) i++; const a = WV[i], b = WV[i + 1], k = (v - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(j => mix(a[j], b[j], k)); }, seen = L => L >= 380 && L <= 750, LF = f => 2997.92 / f;
  const HT = new Map(), hue = T => { const k = round(T / 50); if (!HT.has(k)) HT.set(k, M.color(k * 50)); return HT.get(k); };
  const sun = (g, x, y, r, T, a = .6, z = 1.7) => { const c = hue(T); glow(g, x, y, r * z, c.map(round).join(), a); const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, css(c.map(v => mix(v, 255, .5)))); s.addColorStop(.7, css(c)); s.addColorStop(1, css(c.map(v => v * .9))); pen.dot(g, x, y, r, s); };
  /* 나아가는 물결: (x, y) 에서 a 방향으로 길이 L. 머리에 화살촉 */
  const wave = (g, x, y, a, L, amp, n, ph, c, w, head = 1) => { const P = [], N = max(12, round(n * 12)), E = L - (head ? w * 3 : 0); for (let i = 0; i <= N; i++) { const u = i / N, e = amp * sin(TAU * (n * u - ph)) * min(1, u * 6, (1 - u) * 6), d = E * u; P.push([x + cos(a) * d - sin(a) * e, y + sin(a) * d + cos(a) * e]); } pen.line(g, P, c, w); if (head) { const q = w * 3.2; pen.area(g, [[x + cos(a) * L, y + sin(a) * L], [x + cos(a) * (L - q) - sin(a) * q * .6, y + sin(a) * (L - q) + cos(a) * q * .6], [x + cos(a) * (L - q) + sin(a) * q * .6, y + sin(a) * (L - q) - cos(a) * q * .6]], c); } };

  /* ══ 1. 모드 세기 ══ */
  /* 위에서 본 상자 속의 정상파. q 는 지금의 세기(−1~1) */
  const field = (g, x, y, s, a, b, q, m) => {
    const n = m.small ? 26 : 40, d = s / n; pen.box(g, x, y, s, s, 2, '#fffefb'); /* 마디의 선: 물결이 0을 지나는 순간에도 어떤 물결인지 보이게 */ for (let i = 1; i < a; i++) pen.line(g, [[x + s * i / a, y], [x + s * i / a, y + s]], 'rgba(95,113,131,.3)', 1, [3, 4]); for (let i = 1; i < b; i++) pen.line(g, [[x, y + s * i / b], [x + s, y + s * i / b]], 'rgba(95,113,131,.3)', 1, [3, 4]); for (let i = 0; i < n; i++) { const X0 = round(x + d * i), X1 = round(x + d * (i + 1)); const u = sin(a * PI * (i + .5) / n) * q; if (abs(u) < .03) continue; for (let j = 0; j < n; j++) { const v = u * sin(b * PI * (j + .5) / n); if (abs(v) < .06) continue; g.fillStyle = v > 0 ? `rgba(217,100,12,${v * .85})` : `rgba(35,96,196,${-v * .85})`; const Y0 = round(y + d * j); g.fillRect(X0, Y0, X1 - X0, round(y + d * (j + 1)) - Y0); } }
    const w = m.small ? 4 : 8; g.strokeStyle = '#6d7886'; g.lineWidth = w; g.strokeRect(x - w / 2, y - w / 2, s + w, s + w);
  };
  /* 점들의 8분의 1 공: 원점은 뒤쪽 모서리 */
  const PT = (() => { const L = []; for (let a = 0; a <= 12; a++) for (let b = 0; b <= 12; b++) for (let c = 0; c <= 12; c++) { const z = (a === 0) + (b === 0) + (c === 0), r = hypot(a, b, c); if (z > 1 || r >= 12) continue; L.push([a, b, c, r, z ? 1 : 2]); } return L.sort((p, q) => (p[0] + p[1] + p[2]) - (q[0] + q[1] + q[2])); })();
  const eighth = (g, m, cx, cy, k, lo, hi, o = {}) => {
    const P = (a, b, c) => [cx + k * (b - a) * .84, cy + k * ((a + b) * .46 - c * .9)], top = o.top || 12, d = k * .26, ar = top + .9; for (const q of [[ar, 0, 0], [0, ar, 0], [0, 0, ar]]) pen.line(g, [P(0, 0, 0), P(...q)], '#a59a8c', m.small ? 1.2 : 2);
    for (const [a, b, c, r] of PT) { if (r >= top) continue; const [x, y] = P(a, b, c); if (r < lo) { if (o.was) pen.dot(g, x, y, d * .7, 'rgba(91,75,176,.18)'); } else if (r >= hi) pen.dot(g, x, y, d * .42, 'rgba(150,140,125,.33)'); }
    for (const [a, b, c, r] of PT) if (r >= lo && r < hi && r < top) { const [x, y] = P(a, b, c); pen.dot(g, x, y, d * 1.05, FC); }
    const arc = (f, r) => pen.line(g, Array.from({length: 25}, (_, i) => P(...f(PI / 2 * i / 24, r))), 'rgba(91,75,176,.55)', m.small ? 1.2 : 2); for (const f of [(u, r) => [r * cos(u), r * sin(u), 0], (u, r) => [r * cos(u), 0, r * sin(u)], (u, r) => [0, r * cos(u), r * sin(u)]]) arc(f, hi); return P;
  };
  const shell = (lo, hi) => PT.reduce((s, p) => s + (p[3] >= lo && p[3] < hi ? p[4] : 0), 0);
  const guess = (g, m, done) => {
    const {small} = m, W = split(room(m), m, .5), t = still ? .35 : m.t; if (!done) { const A = [[[2, 3], [3, 2], [1, 3], [3, 1]], [[4, 6], [6, 4], [2, 7], [7, 2]]]; W.forEach((Q, i) => { const s = min(Q.w - (small ? 20 : 60), Q.h - (small ? 46 : 84)), x = Q.x + (Q.w - s) / 2, y = Q.y + (small ? 8 : 16), k = floor(t / 1.6) % 4, [a, b] = A[i][k]; field(g, x, y, s, a, b, sin(PI * ((t / 1.6) % 1)) * cos(TAU * (i + 1) * ((t / 1.6) % 1)), m); pen.text(g, i ? '진동수 2f' : '진동수 f', Q.x + Q.w / 2, y + s + (small ? 20 : 36), small ? 15 : 20, {halo: 0, w: 700, c: FC}); }); return; }
    const u = still ? 1 : ease(t / 1.4); W.forEach((Q, i) => { const r = i ? 8 : 4, k = min(Q.w / 15.8, Q.h / 18.6), n = shell(r - .5, r + .5); eighth(g, m, Q.x + Q.w / 2, Q.y + Q.h * .52, k, r - .5, i && u < 1 ? mix(7.5, 8.5, u) : r + .5, {top: 9}); pill(g, m, `${i ? '2f' : 'f'} 둘레 ${n}가지`, Q.x + Q.w / 2, Q.y + Q.h - (small ? 12 : 24), FC, {px: 18}); });
  };
  const SEQ = [[1, 1], [2, 1], [2, 2], [3, 1], [3, 2], [1, 4], [4, 3]];
  const fits = (g, m) => {
    const {small} = m, [L, Q] = split(room(m), m, .5), D = 1.3, t = still ? D * 4 + .33 : m.t, i = floor(t / D) % SEQ.length, u = (t / D) % 1, [a, b] = SEQ[i], r = hypot(a, b), s = min(L.w - (small ? 18 : 50), L.h - (small ? 36 : 60)), x = L.x + (L.w - s) / 2, y = L.y + (small ? 5 : 12); field(g, x, y, s, a, b, still ? 1 : sin(TAU * u), m); note(g, m, small ? '위에서 본 상자' : '위에서 본 상자, 느리게 보여 줘요', L.x + L.w / 2, y + s + (small ? 17 : 30), 'center');
    card(g, Q.x, Q.y, Q.w, Q.h); const o = [Q.x + (small ? 30 : 64), Q.y + Q.h - (small ? 36 : 62)], k = min(Q.w - (small ? 44 : 96), Q.h - (small ? 62 : 120)) / 5.1, P = (p, q) => [o[0] + k * p, o[1] - k * q]; pen.line(g, [P(0, 5.1), o, P(5.1, 0)], '#a59a8c', 1.8); for (let p = 1; p < 6; p++) { if (p < 5.1) { pen.text(g, `${p}`, P(p, 0)[0], o[1] + (small ? 11 : 17), px(m), {halo: 0, c: C.soft}); pen.text(g, `${p}`, o[0] - (small ? 9 : 15), P(0, p)[1], px(m), {halo: 0, c: C.soft}); } for (let q = 1; q < 6; q++) pen.dot(g, ...P(p, q), small ? 2.6 : 4.4, '#d8d2c8'); } SEQ.forEach(([p, q], j) => { if (still ? j < i : j < i) pen.dot(g, ...P(p, q), small ? 4 : 7, 'rgba(91,75,176,.45)'); });
    ring(g, o[0], o[1], 0, FC, 1); pen.line(g, [o, P(a, b)], FC, small ? 2.4 : 4); mark(g, m, ...P(a, b), FC, 1.1); pen.text(g, '가로로 꺾인 수', Q.x + Q.w - (small ? 8 : 16), Q.y + Q.h - (small ? 10 : 20), px(m), {al: 'right', halo: 0, c: C.soft, w: 600}); pen.text(g, small ? '세로로' : '세로로 꺾인 수', Q.x + (small ? 7 : 16), Q.y + (small ? 13 : 25), px(m), {al: 'left', halo: 0, c: C.soft, w: 600}); pill(g, m, `진동수 ${num(r / sqrt(2), 1)}배`, Q.x + Q.w - (small ? 8 : 18), Q.y + (small ? 15 : 27), FC, {al: 'right'});
  };
  const CNT = M.count(12), SM = r => PI * (r * r + 1 / 12);
  const shells = (g, m) => {
    const {small} = m, [L, Q] = split(room(m), m, .47), t = still ? 7 : m.t, c = 9, q = t % c, r = still ? 8.5 : clamp(.6 + q * 1.7, 1, 11.999), i = min(11, floor(r)), end = q > 6.8, sh = end && !still ? 8 : still ? 8 : i, k = min(L.w / 20.8, L.h / 23.5); eighth(g, m, L.x + L.w / 2, L.y + L.h * .53, k, sh, sh + 1, {was: 1}); pill(g, m, `이 껍질에 ${CNT[sh]}가지`, L.x + L.w / 2, L.y + L.h - (small ? 10 : 18), FC);
    const ax = axes(g, m, Q, {x: [0, 12], y: [0, 430], xt: [[4, '4'], [8, '8'], [12, '12']], yt: [[200, '200'], [400, '400']], ls: 34, l: 54, yn: small ? '방법의 수' : '껍질마다 방법의 수', yc: GC, xn: '진동수', xc: FC}), n = end || still ? 12 : i + 1; for (let j = 1; j < n; j++) { const on = j === sh || (end && j === 4) || (still && j === 4); pen.box(g, ax.X(j) + 1, ax.Y(CNT[j]), ax.X(1) - ax.X(0) - 2, ax.y0 - ax.Y(CNT[j]), 1.5, on ? FC : '#b9b3dc'); } pen.line(g, ax.path(v => SM(v), .5, end || still ? 11.6 : max(.6, r), 120), UC, small ? 2.4 : 4); if (end || still) { pill(g, m, '4배', ax.X(6.5), ax.Y(SM(8.5)) - (small ? 14 : 26), GC); pill(g, m, small ? 'f²' : 'f²을 따르는 곡선', ax.X(small ? 9.4 : 6.2), ax.Y(small ? 385 : 370), UT); }
  };
  /* 1-4. 떨림 하나하나가 가진 덩어리. 412 는 처음 14초의 그림이 긴 시간의 평균과 가장 가까운 시작 번호 */
  const roll = (i, k, T, f) => { const q = Math.exp(-M.hf(f) / M.kT(T)), u = rn(i * 7 + k * 3.7, k % 97); let n = 0, p = 1 - q, s = p; while (u > s && n < 9) { n++; p *= q; s += p; } return n; };
  const chunks = (g, m) => {
    const {small} = m, R = room(m), T = 5800, t = still ? 3.3 : m.t, nf = 6, sub = small ? 5 : 7, ax = axes(g, m, R, {x: [.35, 6.65], y: [0, 2.9], xt: [1, 2, 3, 4, 5, 6].map(v => [v, `${v}`]), yt: [[1, '1'], [2, '2']], ls: 22, l: 46, yn: small ? '떨림 하나의 에너지 (eV)' : '떨림 하나하나가 가진 에너지 (eV)', yc: EC, xn: '진동수 (10^{14} Hz)', xc: FC}), w = (ax.X(1) - ax.X(0)) * .86 / sub;
    for (let f = 1; f <= nf; f++) for (let j = 0; j < sub; j++) { const id = f * 20 + j, P = 1.3 + .9 * rn(id, 2), z = t / P + rn(id, 5), k = floor(z), u = ease((z - k - .8) / .2), n0 = roll(id, k + 412, T, f), n1 = roll(id, k + 413, T, f), x = ax.X(f) + w * (j - sub / 2), e = M.hf(f); pen.line(g, [[x + w * .12, ax.y0], [x + w * .88, ax.y0]], '#8b97a2', small ? 2 : 3); for (let n = 0; n < max(n0, n1); n++) { const a = n < n0 ? (n < n1 ? 1 : 1 - u) : u, y = ax.Y(e * (n + 1)), h = ax.Y(0) - ax.Y(e); if (y < ax.y1 - 4) break; faint(g, a, () => { pen.box(g, x + w * .1, y + 1, w * .8, h - 2, min(3, w * .2), seen(LF(f)) ? css(hueL(LF(f)), .85) : LF(f) > 750 ? '#b5533f' : '#8a6bd0'); }); } }
    const kt = M.kT(T); pen.line(g, [[ax.x0, ax.Y(kt)], [ax.x1, ax.Y(kt)]], TC, small ? 1.6 : 2.4, [7, 5]); pen.line(g, ax.path(f => M.each(f, T), .36, 6.6), EC, small ? 2.6 : 4.6); pen.text(g, 'kT = 0.5 eV', ax.x1 - (small ? 2 : 6), ax.Y(kt) - (small ? 10 : 15), px(m), {al: 'right', c: TC, w: 600, halo: 5}); const hy = R.y + (small ? 13 : 24), tw = pen.wide(g, '긴 시간의 평균', px(m), 600); pen.text(g, '긴 시간의 평균', ax.x1, hy, px(m), {al: 'right', c: EC, w: 600, halo: 0}); pen.line(g, [[ax.x1 - tw - (small ? 24 : 42), hy], [ax.x1 - tw - (small ? 6 : 10), hy]], EC, small ? 2.6 : 4.6);
  };
  /* 1-5. 늘어나는 것 × 줄어드는 것. f 까지 그린다 */
  const product = (g, m, f, T, o = {}) => {
    const {small} = m, [L, Q] = split(room(m), m, small ? .4 : .38), gap = small ? 6 : 14, hh = (L.h - gap) / 2, F1 = o.end || 10, fs = o.all ? F1 : f, line = (ax, fn, c) => { pen.line(g, ax.path(fn, .02, F1), c + '33', small ? 2 : 3.2); pen.line(g, ax.path(fn, .02, max(.03, fs)), c, small ? 2.4 : 4); }; const xt = small ? [] : [[5, '5'], [10, '10']];
    const A = axes(g, m, {...L, h: hh}, {x: [0, F1], y: [0, M.ways(F1) * 1.12], ls: 10, l: 18, t: small ? 24 : 42, b: small ? 10 : 28, xt, yn: '방법의 수', yc: GC}), B = axes(g, m, {...L, y: L.y + hh + gap, h: hh}, {x: [0, F1], y: [0, (o.kt || M.kT(T)) * 1.15], ls: 10, l: 18, t: small ? 24 : 42, b: small ? 10 : 28, xt, yn: '평균 에너지', yc: EC}); line(A, M.ways, GC); line(B, v => M.each(v, T), EC);
    for (const [ax, fn, c] of [[A, M.ways, GC], [B, v => M.each(v, T), EC]]) { const x = ax.X(f), y = ax.Y(fn(f)); pen.line(g, [[x, ax.y0], [x, y]], c, small ? 2 : 3.4); mark(g, m, x, y, c, .9); }
    const P = axes(g, m, Q, {x: [0, F1], y: [0, o.top || 1.15], xt: [[2, '2'], [4, '4'], [6, '6'], [8, '8'], [10, '10']].slice(0, small ? 5 : 5), ls: 12, l: 24, yn: small ? '빛의 세기 u' : '빛의 세기 u(f) = 방법의 수 × 평균 에너지', yc: UT, xn: small ? '진동수' : '진동수 (10^{14} Hz)', xc: FC}), u = v => M.dens(v, T); return {A, B, P, Q, u};
  };
  /* 진동수 축 아래의 보이는 빛 */
  const band = (g, ax, y, h, F1) => { const a = 4, b = min(F1, 7.85), n = 40; for (let i = 0; i < n; i++) { const f = a + (b - a) * (i + .5) / n; g.fillStyle = css(hueL(LF(f))); g.fillRect(ax.X(a + (b - a) * i / n), y, (ax.X(b) - ax.X(a)) / n + .5, h); } };
  const under = (g, ax, fn, a, b, c, n = 90) => pen.area(g, [[ax.X(a), ax.y0], ...ax.path(fn, a, b, n), [ax.X(b), ax.y0]], c);
  const times = (g, m) => {
    const {small} = m, T = 5800, t = still ? 8 : m.t % 9, f = still ? 3.4 : key(t, [[0, .3], [.4, .3], [5.2, 10], [6, 3.4], [9, 3.4]]), all = still || t > 5.2, G = product(g, m, f, T, {all}), {P, u} = G, e = all ? 10 : f; under(g, P, u, .02, e, 'rgba(217,100,12,.13)'); pen.line(g, P.path(u, .02, e), UC, small ? 2.8 : 5); band(g, P, P.y0 + 1, small ? 4 : 6, 10); const x = P.X(f), y = P.Y(u(f)); pen.line(g, [[x, P.y0], [x, y]], UC, small ? 2.4 : 4); mark(g, m, x, y, UC);
    if (still || t > 6) pill(g, m, small ? 'hf = 2.8 kT' : '봉우리는 hf = 2.8 kT', P.X(small ? 6.4 : 6.2), P.Y(.97) - (small ? 2 : 4), UT);
  };
  /* 1-6. 폭 2배, 키 8배 */
  const grow = (g, m) => {
    const {small} = m, R = room(m), T = still ? 6000 : key(m.t, [[0, 3000], [1.2, 3000], [4.2, 6000], [7.6, 6000], [8.8, 3000]]), q = T / 3000, ax = axes(g, m, R, {x: [0, 13], y: [0, 1.2], xt: [[2, '2'], [4, '4'], [6, '6'], [8, '8'], [10, '10'], [12, '12']], ls: 12, l: 26, yn: '빛의 세기 u(f)', yc: UT, xn: '진동수 (10^{14} Hz)', xc: FC}), f0 = M.top(3000), f = M.top(T), u = v => M.dens(v, T), u0 = v => M.dens(v, 3000); band(g, ax, ax.y0 + 1, small ? 4 : 6, 13); under(g, ax, u, .02, 13, css(hue(T).map(v => mix(v, 217, .25)), .45)); pen.line(g, ax.path(u, .02, 13), UC, small ? 2.8 : 5); pen.line(g, ax.path(u0, .02, 13), C.ink, small ? 2 : 3.2);
    const y = ax.Y(u(f)), x = ax.X(f); pen.line(g, [[x, y], [x, ax.y0]], UC, 1.5, [5, 4]); pen.line(g, [[ax.X(f0), ax.Y(u0(f0))], [ax.X(f0), ax.y0]], C.ink, 1.5, [5, 4]); pill(g, m, `${num(T)} K`, x + (small ? 30 : 60), y - (small ? 2 : 4), TC, {al: 'left', px: 19}); const X = ax.x1 - (small ? 2 : 10), yy = ax.y1 + (small ? 26 : 44), dy = small ? 27 : 42; [['봉우리의 자리', num(q, 1), FC], ['봉우리의 키', num(q ** 3, 1), UT], ['넓이', num(q ** 4, 1), TC]].forEach(([n, v, c], i) => pill(g, m, `${n} ${v.replace('.0', '')}배`, X, yy + dy * i, c, {al: 'right'})); faint(g, (T - 3300) / 500, () => pen.text(g, '3000 K', ax.X(f0) - (small ? 2 : 4), ax.Y(u0(f0)) - (small ? 11 : 18), px(m), {w: 600}));
  };
  const freeP = m => { const Q = split(room(m), m, m.small ? .4 : .38)[1], l = m.small ? 12 : 24, r = m.small ? 12 : 26; return {x0: Q.x + l, x1: Q.x + Q.w - r, y0: Q.y + Q.h - (m.small ? 36 : 56), y1: Q.y + (m.small ? 27 : 50)}; };
  const topU = T => max(.35, M.dens(M.top(T), T) * 1.2);
  const grip = m => { const B = freeP(m), {s} = m; return {id: 'f', x: mix(B.x0, B.x1, s.f / 12), y: mix(B.y0, B.y1, M.dens(s.f, s.T) / topU(s.T)), r: m.small ? 28 : 38}; };
  /* 에너지가 몰린 곳일수록 많은 점: 세기의 누적에서 진동수를 고르게 뽑는다 */
  const swarm = (g, m, P, T, t) => {
    const n = 120, C0 = [0]; for (let i = 0; i < n; i++) C0.push(C0[i] + M.dens((i + .5) * .1, T)); const N = m.small ? 40 : 64, tot = C0[n]; let j = 0;
    for (let i = 0; i < N; i++) { const q = (i + .5) / N * tot; while (C0[j + 1] < q) j++; const f = (j + (q - C0[j]) / (C0[j + 1] - C0[j])) * .1, v = (rn(i, 3) + t * (.16 + .14 * rn(i, 5))) % 1, c = seen(LF(f)) ? hueL(LF(f)) : LF(f) > 750 ? [190, 80, 60] : [138, 107, 208]; pen.dot(g, P.X(f), mix(P.y0 - 4, P.Y(M.dens(f, T) * .94), v), m.small ? 2.2 : 4.2, css(c, .75 * min(1, v * 6, (1 - v) * 6))); }
  };
  const free = (g, m) => {
    const {s, small} = m, G = product(g, m, s.f, s.T, {all: 1, end: 12, top: topU(s.T), kt: .9}), {P, u} = G; under(g, P, u, .02, 12, css(hue(s.T).map(v => mix(v, 217, .25)), .42)); swarm(g, m, P, s.T, still ? 1.3 : m.t); pen.line(g, P.path(u, .02, 12), UC, small ? 2.8 : 5); band(g, P, P.y0 + 1, small ? 4 : 6, 12); const k = grip(m), n = M.many(s.f, s.T); pen.line(g, [[k.x, P.y0], [k.x, k.y]], UC, small ? 2 : 3.4); pen.knob(g, k.x, k.y, UC, 'x', m.hot === 'f' || m.hold === 'f', small ? 10 : 13); pill(g, m, n < .01 ? '광자가 거의 없어요' : `${small ? '' : '방법 하나에 '}광자 평균 ${num(n, n < .1 ? 2 : n < 10 ? 1 : 0)}개`, P.x1, P.y1 + (small ? 12 : 22), UT, {al: 'right'});
  };
  /* 1-8. 문제 */
  const seek = (g, m) => {
    const {s, ui, small} = m, go = !ui.wait, u1 = go ? (still ? 1 : ease(m.t / 1)) : 0, G = product(g, m, s.f, s.T, {all: 1, end: 8, top: .84}), {P, u} = G, win = go && abs(s.f - 3) < .01; band(g, P, P.y0 + 1, small ? 4 : 6, 8); if (win) { under(g, P, u, .02, 8, 'rgba(217,100,12,.13)'); pen.line(g, P.path(u, .02, 8), UC, small ? 2.4 : 4); } const x = P.X(s.f), w = small ? 12 : 24, y = mix(P.y0, P.Y(u(s.f)), u1); if (go) { pen.box(g, x - w / 2, y, w, max(1, P.y0 - y), 3, UC); if (u1 >= 1) pill(g, m, `${num(u(s.f), 3)} eV`, x, y - (small ? 15 : 26), UT, {px: 18}); } else { const q = still ? .5 : .5 + .12 * sin(m.t * 2), yy = mix(P.y0, P.y1, q); g.setLineDash([6, 5]); g.strokeStyle = UC; g.lineWidth = small ? 1.6 : 2.4; g.strokeRect(x - w / 2, yy, w, P.y0 - yy); g.setLineDash([]); pen.text(g, '?', x, yy - (small ? 14 : 24), small ? 22 : 34, {c: UT, w: 700}); }
  };
  /* 진동수로 자른 것과 파장으로 자른 것 */
  const cuts = (g, m, done) => {
    const {small} = m, R = room(m), gap = small ? 5 : 12, hh = (R.h - gap) / 2, T = 5800, l1 = 2400, yA = {x: [0, 10], y: [0, 1.18]}, A = axes(g, m, {...R, h: hh}, {...yA, ls: 10, l: 18, t: small ? 23 : 40, b: small ? 20 : 30, xt: [[2, '2'], [4, '4'], [6, '6'], [8, '8']], yn: '진동수로 나눈 세기', yc: FC, xn: ''}), bl = L => M.byLam(L, T), tp = bl(500), B = axes(g, m, {...R, y: R.y + hh + gap, h: hh}, {x: [0, l1], y: [0, tp * 1.18], ls: 10, l: 18, t: small ? 23 : 40, b: small ? 20 : 30, xt: [[500, '500'], [1000, '1000'], [1500, '1500'], [2000, '2000']], yn: '파장으로 나눈 세기', yc: UT, xn: ''}), u = f => M.dens(f, T), tl = {al: 'right', halo: 0, w: 400, c: C.soft}; pen.text(g, '10¹⁴ Hz', R.x + R.w - (small ? 8 : 16), R.y + (small ? 12 : 22), px(m), tl); pen.text(g, 'nm', R.x + R.w - (small ? 8 : 16), R.y + hh + gap + (small ? 12 : 22), px(m), tl);
    const col = L => (seen(L) ? css(hueL(L), .9) : L > 750 ? '#c98270' : '#a48ad8'); if (done) { const t = still ? 2.6 : m.t, df = .5, n = 17, i0 = floor(t / .55) % n; for (let i = 0; i < n; i++) { const a = 1.25 + df * i, b = a + df, f = a + df / 2, on = i === i0, ya = A.Y(u(f)), La = LF(b), Lb = LF(a), h = u(f) * df / (Lb - La), yb = B.Y(h), c = col(LF(f)); faint(g, on ? 1 : .42, () => { pen.box(g, A.X(a) + .7, ya, A.X(b) - A.X(a) - 1.4, A.y0 - ya, 1, c); pen.box(g, B.X(La) + .7, yb, max(1.2, B.X(Lb) - B.X(La) - 1.4), B.y0 - yb, 1, c); }); if (on) { g.strokeStyle = C.ink; g.lineWidth = small ? 1.6 : 2.6; g.strokeRect(A.X(a) + .7, ya, A.X(b) - A.X(a) - 1.4, A.y0 - ya); g.strokeRect(B.X(La) + .7, yb, max(1.2, B.X(Lb) - B.X(La) - 1.4), B.y0 - yb); } } }
    pen.line(g, A.path(u, .02, 10), FC, small ? 2.2 : 3.6); pen.line(g, B.path(L => (L < 60 ? 0 : bl(L)), 0, l1, 200), UC, small ? 2.2 : 3.6); pen.line(g, [[A.X(3.41), A.y0], [A.X(3.41), A.Y(u(3.41))]], FC, 1.6, [4, 3]); pen.line(g, [[B.X(500), B.y0], [B.X(500), B.Y(tp)]], UC, 1.6, [4, 3]); if (!done) { const L = still ? 700 : key(m.t, [[0, 330], [4, 1900], [8, 330]]), f = LF(L); mark(g, m, A.X(f), A.Y(u(f)), FC); mark(g, m, B.X(L), B.Y(bl(L)), UC); }
    pill(g, m, '880 nm에 해당', A.X(3.41) + (small ? 60 : 130), A.Y(1.02), FC, {al: 'left'}); pill(g, m, '500 nm', B.X(500) + (small ? 42 : 96), B.Y(tp * .96), UT, {al: 'left'});
  };
  /* 전파의 끝: 로그 눈금 */
  const dish = (g, x, y, z) => { pen.line(g, [[x - 16 * z, y + 34 * z], [x, y + 8 * z], [x + 16 * z, y + 34 * z]], '#6d7886', 4 * z); g.save(); g.translate(x, y); g.rotate(-.75); g.beginPath(); g.ellipse(0, 0, 34 * z, 12 * z, 0, 0, PI); g.closePath(); g.fillStyle = '#dfe4ea'; g.fill(); g.strokeStyle = '#6d7886'; g.lineWidth = 2.4 * z; g.stroke(); pen.line(g, [[-20 * z, 2 * z], [0, -24 * z], [20 * z, 2 * z]], '#6d7886', 2 * z); pen.dot(g, 0, -24 * z, 4 * z, UC); g.restore(); };
  const radio = (g, m, done) => {
    const {small} = m, R = room(m); if (!done) { const t = still ? 2 : m.t, T = still ? 3000 : key(t, [[0, 3000], [1.5, 3000], [3.2, 6000], [5.5, 6000], [7, 3000]]); sky(g, R.x, R.y, R.w, R.h, small ? 40 : 80); const sx = R.x + R.w * .2, sy = R.y + R.h * .42, r = R.h * .2; sun(g, sx, sy, r, T); pen.text(g, `${num(T)} K`, sx, sy + r + (small ? 20 : 34), small ? 14 : 19, {halo: 0, c: '#fff', w: 600}); const dx = R.x + R.w * .8, dy = R.y + R.h * .56, z = R.h / (small ? 190 : 200); wave(g, sx + r * 1.3, sy, .08, dx - sx - r * 1.3 - 40 * z, small ? 9 : 18, 3.2, t * .5, '#ffcf8a', small ? 2 : 3.4); dish(g, dx, dy, z * 1.5); pen.text(g, '1 GHz 전파', dx, R.y + R.h * .2, small ? 14 : 19, {halo: 0, c: '#ffcf8a', w: 600}); pen.box(g, R.x, R.y + R.h - 1, 0, 0, 0, '#000'); return; }
    const lg = (f, T) => log10(M.dens(f, T)), t = still ? 1 : m.t, v = still ? -5 : key(t, [[0, -5], [2, -5], [6, .95], [7.6, .95], [9, -5]]), f = 10 ** v, ax = axes(g, m, R, {x: [-5.4, 1.5], y: [-11.5, 1.3], xt: [[-5, '10^{9}'], [-3, '10^{11}'], [-1, '10^{13}'], [1, '10^{15}']], yt: [[-10, '10^{−10}'], [-5, '10^{−5}'], [0, '1']], ls: 40, l: 62, yn: '빛의 세기 u(f), 로그 눈금', yc: UT, xn: '진동수 (Hz)', xc: FC}); g.save(); g.beginPath(); g.rect(ax.x0, ax.y1, ax.x1 - ax.x0, ax.y0 - ax.y1); g.clip(); pen.line(g, ax.path(q => max(-14, lg(10 ** q, 3000)), -5.4, 1.5, 200), C.ink, small ? 2.2 : 3.6); pen.line(g, ax.path(q => max(-14, lg(10 ** q, 6000)), -5.4, 1.5, 200), UC, small ? 2.4 : 4); g.restore(); const ya = ax.Y(lg(f, 3000)), yb = ax.Y(lg(f, 6000)), x = ax.X(v); pen.line(g, [[x, ax.y0], [x, ax.y1]], 'rgba(91,75,176,.5)', 1.6, [5, 4]); pen.dot(g, x, ya, small ? 3.6 : 6, C.ink); pen.dot(g, x, yb, small ? 3.6 : 6, UC); const q = M.dens(f, 6000) / M.dens(f, 3000); pill(g, m, `${num(q, q > 99 ? 0 : 1)}배`, x + (v > -2 ? -1 : 1) * (small ? 10 : 20), ax.Y(-3) + (v > -2 ? 0 : 0) - (v < -2 ? (small ? 20 : 40) : 0), UT, {al: v > -2 ? 'right' : 'left', px: 19}); pen.text(g, '6000 K', ax.X(-3.1), ax.Y(lg(10 ** -3.1, 6000)) - (small ? 14 : 24), px(m), {al: 'right', c: UT, w: 600}); pen.text(g, '3000 K', ax.X(-2.2), ax.Y(lg(10 ** -2.2, 3000)) + (small ? 15 : 25), px(m), {al: 'left', w: 600});
  };

  const modes = {
    k: '봉우리', nick: '빛의 봉우리',
    s: {f: 3.4, T: 5800}, b: {f: 3.4, T: 5800}, act: 'f', cols: '1fr 1.15fr 1.1fr',
    n: {
      f: {i: 1, at: [0, 0], n: '빛의 진동수 f', u: '10¹⁴ Hz', d: 1, min: .2, max: 12, step: .1, x0: 0, c: FC},
      T: {i: 1, at: [0, 1], n: '벽의 온도 T', u: 'K', min: 2000, max: 10000, step: 100, x0: 2000, c: TC},
      g: {at: [1, 0], n: '들어가는 방법의 수', u: '가지', d: 1, c: GC, f: s => M.ways(s.f), e: s => `8π × ${tint(FC, 'f²')} ÷ c³ (1 μm³, 10¹⁴ Hz 너비)`},
      E: {at: [1, 1], n: '하나의 평균 에너지', u: 'eV', d: 3, c: EC, f: s => M.each(s.f, s.T), lo: () => 0, hi: s => M.kT(s.T) * 1.12, e: s => `${tint(FC, 'hf')} ${num(M.hf(s.f), 2)} eV, ${tint(TC, 'kT')} ${num(M.kT(s.T), 2)} eV`},
      u: {at: [2, .5], n: '빛의 세기 u(f)', u: 'eV', d: 2, c: UC, t: UT, f: s => M.dens(s.f, s.T), e: s => `${tint(GC, num(M.ways(s.f), 1) + '가지')} × ${tint(EC, num(M.each(s.f, s.T), 3) + ' eV')}`},
    },
    l: [['f', 'g', '제곱으로 늘어요'], ['f', 'E'], ['T', 'E', '벽이 나눠 줘요'], ['g', 'u', '방법마다'], ['E', 'u', '이만큼씩']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; if (m.ui.seek) m.ui.wait = 1; },
    knobs: m => (m.ui.free ? [grip(m)] : []),
    pull(m, id, x) { const B = freeP(m); m.mem.own = 1; m.set({f: clamp(round((x - B.x0) / (B.x1 - B.x0) * 120) / 10, .2, 12)}, 'f'); },
    steps: [
      {
        k: '예상', h: '진동수가 2배인 빛은<br>상자에 몇 배 많이 들어갈까요?', p: '벽이 거울인 상자 속에는 벽에 꼭 맞는 빛만 남아요. 진동수가 f쯤인 빛과 2f쯤인 빛을 같은 너비로 묶어 들어가는 방법의 수를 세어 보려고 해요.',
        s: {f: 3.4, T: 5800}, show: [], fix: 1, ui: {guess: 1}, ask: ['2배', '4배', '8배'],
        a: {h: '진동수가 2배면<br>방법은 약 4배예요', show: [], ui: {guess: 2}, p: ['한 줄로 늘어선 물결이라면 그래요. 상자는 세 방향이라 점들이 공 껍질처럼 늘어서고, 껍질은 4배 넓어져요.', '맞아요. 점 하나가 물결 한 가지예요. 진동수가 비슷한 점들은 공 껍질을 이루고, 껍질은 4배 넓어져요.', '진동수 2f 아래를 모두 세면 8배예요. 그 둘레만 세면 공 껍질의 넓이처럼 4배예요.']},
        go: '하나씩 세어 볼까요?',
      },
      {
        k: '꼭 맞는 빛', h: '벽에서 0이 되는<br>물결만 남아요', p: '가로와 세로로 몇 번 꺾이는지가 그 빛의 이름표예요. 이름표를 점으로 찍으면 가운데에서 잰 거리가 <b>진동수</b>예요. 높이까지 넣으면 점은 세 방향으로 늘어서요.',
        s: {f: 3.4, T: 5800}, show: [], lit: ['f'], fix: 1, ui: {fits: 1},
      },
      {
        k: '껍질 세기', h: '껍질이 커질수록<br>f²으로 늘어요', p: '막대는 점을 하나하나 센 수예요. 점 하나에 편광이 둘이라 두 번씩 세었어요. 빛의 진동수는 상자에 견주어 아주 커서, 실제로는 <b>모드 밀도 8πf²/c³</b>에 꼭 들어맞아요.',
        s: {f: 3.4, T: 5800}, show: ['g'], lit: ['f', 'g'], fix: 1, ui: {shell: 1},
      },
      {
        k: '평균 에너지', h: '큰 덩어리는<br>좀처럼 생기지 않아요', p: '방법 하나가 떨림 하나예요. 떨림은 에너지를 hf씩만 가질 수 있어요. 벽이 나눠 주는 열은 kT쯤이라, hf가 kT보다 크면 거의 늘 비어 있어요. 평균은 <b>hf ÷ (e<sup>hf/kT</sup> − 1)</b>이에요.',
        s: {f: 3.4, T: 5800}, show: ['g', 'E'], lit: ['f', 'T', 'E'], fix: 1, ui: {chunk: 1},
      },
      {
        k: '곱하기', h: '느는 것과 주는 것을<br>곱하면 봉우리가 돼요', p: '방법의 수에 하나의 평균 에너지를 곱하면 그 진동수의 빛이 얼마나 센지 나와요. 봉우리는 늘 hf가 kT의 2.8배인 곳이에요. 5800 K이면 3.4 × 10¹⁴ Hz지요.',
        s: {f: 3.4, T: 5800}, show: ['g', 'E', 'u'], lit: ['g', 'E', 'u'], fix: 1, ui: {times: 1},
      },
      {
        k: '온도', h: '온도가 2배면<br>폭은 2배, 키는 8배예요', p: '어느 온도의 곡선이든 모양은 같고 크기만 달라요. 그래서 넓이는 2 × 8 = 16배, 온도의 네제곱을 따라요. 봉우리의 자리도 온도를 그대로 따라가요.',
        s: {f: 3.4, T: 6000}, b: {f: 3.4, T: 3000}, show: ['g', 'E', 'u'], lit: ['T', 'u'], act: 'T', fix: 1, ui: {grow: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const q = M.hf(s.f) / M.kT(s.T); return q < .6 ? '덩어리가 작아서<br>모두 kT쯤 나눠 가져요' : abs(q - M.XP) < .16 ? '여기가 봉우리예요<br>hf가 kT의 2.8배예요' : q < M.XP ? `hf가 kT의 ${num(q, 1)}배,<br>아직 방법이 느는 쪽이 이겨요` : `hf가 kT의 ${num(q, 1)}배,<br>덩어리가 커서 거의 비어요`; }, p: '진동수와 온도를 바꿔 보세요. 점은 빛의 에너지가 몰린 곳을 보여 줘요. 진동수를 아주 낮추면 평균 에너지가 kT에 다가가요. 양자를 모르던 때의 답이지요. <b>u(f) = 8πf²/c³ × hf ÷ (e<sup>hf/kT</sup> − 1)</b>',
        s: {f: 5.2, T: 5800}, b: {f: 3.4, T: 5800}, act: 'f', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '5100 K에서 가장 센<br>진동수를 찾아보세요', p: '봉우리는 hf = 2.82 kT인 곳이에요. kT는 0.44 eV이고, hf는 진동수 10¹⁴ Hz마다 0.414 eV예요. 진동수를 정하고 재어 보세요.',
            s: {f: 1, T: 5100}, b: {f: 1, T: 5100}, act: 'f', show: ['g', 'E'], lit: ['f', 'u'], fix: ['T'], ui: {seek: 1, wait: 1}, after: {wait: 0}, btn: '재어 보기', throw: () => 1.1,
            ok: ({s}) => abs(s.f - 3) < .05, yes: '맞았어요. 3.0 × 10¹⁴ Hz예요', yp: '2.82 × 0.44 ÷ 0.414 = 3.0이에요. 온도가 정해지면 봉우리의 자리도 하나로 정해져요.',
            no: ({s}) => `${num(M.dens(s.f, s.T), 3)} eV가 나왔어요. ${s.f < 3 ? '조금 더 높은 진동수가 더 세요.' : '조금 더 낮은 진동수가 더 세요.'}`,
          },
          {
            h: '같은 햇빛인데 봉우리가<br>왜 두 군데일까요?', p: '진동수로 나눈 그래프의 봉우리는 3.4 × 10¹⁴ Hz, 파장으로는 880 nm예요. 그런데 파장으로 나눈 그래프의 봉우리는 500 nm예요.',
            s: {f: 3.4, T: 5800}, show: [], lit: [], keep: 1, fix: 1, ui: {cuts: 1}, after: {cuts: 2}, then: m => { m.t = 0; }, ask: ['하나는 잘못 쟀다', '자르는 너비가 다르다', '빛의 속력이 달라진다'], ok: 1,
            yes: '맞았어요. 자르는 너비예요', yp: '진동수로 고르게 자른 칸은 파장으로 옮기면 짧은 쪽에서 좁아져요. 같은 에너지를 좁은 칸에 담으니 짧은 파장이 높아져요. 넓이는 같아요. <b>dλ = c df/f²</b>',
            why: ['둘 다 맞게 잰 값이에요. 막대 하나의 너비를 무엇으로 잡았는지 보세요.', '', '진공에서 빛의 속력은 진동수와 상관없이 같아요.'],
          },
          {
            h: '온도가 2배면<br>1 GHz 전파는 몇 배 세질까요?', p: '별의 온도가 3000 K에서 6000 K이 됐어요. 1 GHz의 hf는 약 4 μeV로 kT의 10만분의 1도 안 돼요. 그 진동수의 세기 u(f)만 견주어요.',
            s: {f: 3.4, T: 3000}, show: [], lit: [], keep: 1, fix: 1, ui: {radio: 1}, after: {radio: 2}, then: m => { m.t = 0; }, ask: ['2배', '8배', '16배'], ok: 0,
            yes: '맞았어요. 2배예요', yp: 'hf가 kT보다 아주 작으면 평균 에너지가 kT가 돼요. u(f) = 8πf²kT/c³이라 온도에 그대로 비례해요. 전파 망원경이 세기를 온도로 적는 까닭이에요.',
            why: ['', '봉우리의 키가 커지는 배수예요. 1 GHz는 봉우리에서 아주 멀어요.', '모든 진동수를 더한 넓이의 배수예요. 여기서는 한 진동수만 보아요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      back(g, w, h, m);
      if (ui.guess) guess(g, m, ui.guess > 1);
      else if (ui.fits) fits(g, m);
      else if (ui.shell) shells(g, m);
      else if (ui.chunk) chunks(g, m);
      else if (ui.times) times(g, m);
      else if (ui.grow) grow(g, m);
      else if (ui.seek) seek(g, m);
      else if (ui.cuts) cuts(g, m, ui.cuts > 1);
      else if (ui.radio) radio(g, m, ui.radio > 1);
      else free(g, m);
    },
  };

  /* ══ 2. 별과 지구 ══ */
  const DC = C.green, LC = C.plum, SC = C.orange, AC = '#4f6b86', RC2 = C.red, COLD = C.blue, CEL = T => num(round(T) - 273);
  const Te = s => M.even(s.T, s.d, s.a), IR = '#c2412f';
  const within = (g, Q, f) => { g.save(); g.beginPath(); g.roundRect(Q.x, Q.y, Q.w, Q.h, 12); g.clip(); f(); g.restore(); };
  /* 아래쪽 눈금 글자에 별이 겹치지 않는 하늘 */
  const night = (g, m, R) => { sky(g, R.x, R.y, R.w, R.h, 0); for (let i = 0; i < (m.small ? 36 : 76); i++) pen.dot(g, R.x + 6 + rn(i, 1) * (R.w - 12), R.y + R.h * (.13 + .7 * rn(i, 2)), .5 + rn(i, 3) * .9, `rgba(255,255,255,${.25 + rn(i, 4) * .4})`); };
  const ray = (g, m, x0, x1, y, c = '#f0a020', w) => { pen.line(g, [[x0, y], [x1 - 6, y]], c, w || (m.small ? 1.8 : 3)); const q = m.small ? 6 : 10; pen.area(g, [[x1, y], [x1 - q * 1.3, y - q * .62], [x1 - q * 1.3, y + q * .62]], c); };
  const flow = (g, m, x0, x1, y, ph, c = '#fff3c4') => { const L = x1 - x0; for (let i = 0; i < 3; i++) { const u = (ph + i / 3) % 1; pen.dot(g, x0 + L * u, y, m.small ? 2 : 3.4, c); } };
  /* 온도계: 아래 끝 lo, 위 끝 hi (℃). marks [[값, 글, 색]] */
  const thermo = (g, m, x, y, h, v, lo, hi, marks, o = {}) => { const {small} = m, w = small ? 10 : 18, r = w * .95, by = y + h - r, ty = y + r * .7, Y = q => by - r - (by - r - ty) * (q - lo) / (hi - lo); pen.box(g, x - w / 2 - 2.5, y, w + 5, h - r, w / 2 + 2, '#c9c2b6'); pen.dot(g, x, by, r + 2.5, '#c9c2b6'); pen.box(g, x - w / 2, y + 2.5, w, h - r - 4, w / 2, '#fff'); pen.dot(g, x, by, r, '#fff'); const c = o.c || TC; pen.dot(g, x, by, r * .84, c); if (v != null) { const yy = Y(clamp(v, lo, hi)); pen.box(g, x - w * .28, yy, w * .56, by - yy, w * .2, c); if (o.mid != null && v > o.mid) pen.box(g, x - w * .28, yy, w * .56, Y(o.mid) - yy, w * .1, UC); } for (const [q, t, col] of marks) { pen.line(g, [[x + w / 2 + 4, Y(q)], [x + w / 2 + (small ? 7 : 13), Y(q)]], col, small ? 1.6 : 2.6); pen.text(g, t, x + w / 2 + (small ? 13 : 22), Y(q), small ? 13 : 16, {al: 'left', c: col, w: 600, halo: o.dark ? 0 : 4}); } return Y; };
  /* 2-1. 햇빛을 받는 지구 */
  const first = (g, m, done) => {
    const {small} = m, R = room(m), tw = small ? 104 : 200, S = {x: R.x, y: R.y, w: R.w - tw - (small ? 6 : 14), h: R.h}, t = still ? 5 : m.t, cy = S.y + S.h / 2, sr = S.h * .62; sky(g, S.x, S.y, S.w, S.h, small ? 40 : 80); g.save(); g.beginPath(); g.roundRect(S.x, S.y, S.w, S.h, 12); g.clip(); sun(g, S.x - sr * .5, cy, sr, 5772, .6, 1.6); g.restore(); const r = S.h * .2, ex = S.x + S.w * .74, x0 = S.x + sr * .62;
    for (let i = 0; i < 5; i++) { const y = cy + (i - 2) * r * .46, x1 = ex - sqrt(max(0, r * r - (y - cy) ** 2)) - 3; pen.line(g, [[x0, y], [x1, y]], 'rgba(255,214,110,.55)', small ? 1.6 : 2.6); flow(g, m, x0, x1, y, (t * .35 + i * .21) % 1); } earth(g, ex, cy, r, still ? 0 : t * .08); g.save(); g.beginPath(); g.arc(ex, cy, r, 0, 7); g.clip(); const s = g.createLinearGradient(ex - r * .1, 0, ex + r, 0); s.addColorStop(0, 'rgba(10,14,36,0)'); s.addColorStop(1, 'rgba(10,14,36,.75)'); g.fillStyle = s; g.fillRect(ex - r, cy - r, 2 * r, 2 * r); g.restore();
    const Q = {x: R.x + R.w - tw, w: tw}; card(g, Q.x, R.y, Q.w, R.h); const v = done ? (still ? 15 : key(t, [[0, -60], [2, -18.6], [3.6, -18.6], [5.2, 15], [8.4, 15], [9.4, -60]])) : null; thermo(g, m, Q.x + (small ? 20 : 44), R.y + (small ? 12 : 28), R.h - (small ? 22 : 54), v, -70, 40, done ? [[15, small ? '실제 15 ℃' : '실제 15 ℃', UT], [-18.6, small ? '셈 −18 ℃' : '햇빛만 −18 ℃', COLD]] : [], {c: done ? COLD : '#cfd6dd', mid: -18.6}); if (!done) pen.text(g, '? ℃', Q.x + Q.w * .64, R.y + R.h * .45, small ? 22 : 34, {halo: 0, w: 700, c: TC}); void cy;
  };
  /* 2-2. 별빛의 봉우리 */
  const STARS = [['베텔게우스', 3800], ['태양', 5772], ['시리우스', 9850]];
  const colors = (g, m) => {
    const {small} = m, R = room(m), gap = small ? 5 : 14, w = (R.w - 2 * gap) / 3, c = 9, t = still ? 8 : m.t % c; STARS.forEach(([n, T], i) => {
      const x = R.x + (w + gap) * i, L = M.peak(T), t0 = .3 + 2 * i, u = clamp((t - t0) / 2, 0, 1), hh = R.h * (small ? .36 : .4); sky(g, x, R.y, w, hh, 14); sun(g, x + w / 2, R.y + hh * .44, hh * .24, T, .7, 1.9); pen.text(g, n, x + w / 2, R.y + hh - (small ? 11 : 18), small ? 13 : 16, {halo: 0, c: '#fff', w: 600}); const Q = {x, y: R.y + hh + gap, w, h: R.h - hh - gap}, tp = M.byLam(L, T), f = v => (v < 60 ? 0 : M.byLam(v, T) / tp), ax = axes(g, m, Q, {x: [0, 1400], y: [0, small ? 1.75 : 1.5], ls: 8, l: 20, t: small ? 6 : 14, b: small ? 22 : 34, xt: small ? [[500, '500 nm']] : [[500, '500'], [1000, '1000 nm']]});
      for (let a = 380; a < 750; a += 10) pen.area(g, [[ax.X(a), ax.y0], [ax.X(a), ax.Y(f(a))], [ax.X(a + 10) + .5, ax.Y(f(a + 10))], [ax.X(a + 10) + .5, ax.y0]], css(hueL(a + 5), .7)); const go = 1400 * ease(u); pen.line(g, ax.path(f, 0, 1400), 'rgba(35,48,59,.2)', small ? 1.6 : 2.6); if (u > 0) pen.line(g, ax.path(f, 0, go), C.ink, small ? 2 : 3.4); if (u > 0 && u < 1) pen.line(g, [[ax.X(go), ax.y0], [ax.X(go), ax.y1]], LC, small ? 1.6 : 2.6); if (u >= 1) { const X = ax.X(L); pen.line(g, [[X, ax.y0], [X, ax.Y(1)]], LC, small ? 1.8 : 3, [5, 4]); pen.text(g, `${num(L)} nm`, x + w - (small ? 5 : 14), Q.y + (small ? 13 : 24), small ? 13 : 17, {al: 'right', halo: 4, c: LC, w: 700}); pen.text(g, `${num(T)} K`, x + w - (small ? 5 : 14), Q.y + (small ? 30 : 48), small ? 13 : 17, {al: 'right', halo: 4, c: TC, w: 700}); }
    });
  };
  /* 2-3. 멀어지며 퍼지는 빛 */
  const spread = (g, m) => {
    const {small} = m, R = room(m), t = still ? 4 : m.t, d = key(t, [[0, 1], [1.4, 1], [3, 2], [5, 2], [6.4, 3], [8.4, 3], [9.4, 1]]); sky(g, R.x, R.y, R.w, R.h, small ? 40 : 80); const sx = R.x + R.w * .1, cy = R.y + R.h * .5, r = R.h * .15, D = R.w * (small ? .235 : .25), a0 = R.h * .115, X = q => sx + D * q, half = q => a0 * q; sun(g, sx, cy, r, 5772); const sk = .34, quad = (q, u, v) => [X(q) + u * half(q) * sk, cy + v * half(q) - u * half(q) * .26];
    for (const q of [1, 2, 3]) pen.line(g, [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(p => quad(q, ...p)), 'rgba(255,255,255,.25)', 1.3, [5, 5]); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pen.line(g, [[sx, cy], quad(d, u, v)], 'rgba(255,214,110,.35)', small ? 1.2 : 2);
    for (let i = 0; i < 27; i++) { const u = (i % 3 - 1) * .66, v = (floor(i / 3) % 3 - 1) * .66, q = (((still ? .4 : t * .4) + floor(i / 9) / 3) % 1) * d, p = quad(q, u, v); if (q * D > r) pen.dot(g, p[0], p[1], small ? 1.8 : 3, '#ffe39a'); } const br = d ** -2; pen.area(g, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(p => quad(d, ...p)), css([255, 200 + 20 * br, 90], .18 + .66 * br)); const N = round(d), whole = abs(d - N) < .02; faint(g, whole ? 1 : .35, () => { for (let i = 0; i <= N; i++) { const z = -1 + 2 * i / N; pen.line(g, [quad(d, z, -1), quad(d, z, 1)], '#fff', small ? 1.4 : 2.4); pen.line(g, [quad(d, -1, z), quad(d, 1, z)], '#fff', small ? 1.4 : 2.4); } }); const yy = cy + half(d) + half(d) * .26 + (small ? 13 : 24); pen.text(g, `${trim(d, 1)} AU`, X(d), min(yy, R.y + R.h - (small ? 10 : 18)), small ? 13 : 18, {halo: 0, c: '#d3efab', w: 700}); pen.text(g, `1 m²에 ${num(M.sun(5772, d))} W`, R.x + (small ? 12 : 30), R.y + (small ? 16 : 32), small ? 15 : 22, {al: 'left', halo: 0, c: '#ffd98a', w: 700}); pen.text(g, `넓이 ${num(d * d, 1).replace('.0', '')}배`, R.x + (small ? 12 : 30), R.y + R.h - (small ? 14 : 30), small ? 13 : 18, {al: 'left', halo: 0, c: '#fff', w: 600});
  };
  /* 2-4. 원판만큼 받아 공 전체로 내보낸다 */
  const disc = (g, m) => {
    const {small} = m, [L, Q] = split(room(m), m, small ? .58 : .6), t = still ? 6.4 : m.t, u = key(t, [[0, 0], [1.4, 0], [3.2, 1], [7.6, 1], [8.8, 0]]), cy = L.y + L.h * .45, r = min(L.h * .25, L.w * .25), ex = L.x + L.w * .62, x0 = L.x + 4; sky(g, L.x, L.y, L.w, L.h, small ? 24 : 50); within(g, L, () => { for (let i = -4; i <= 4; i++) { const y = cy + i * r * .36, hit = abs(i * .36) < .99, x1 = hit ? ex - sqrt(max(0, r * r - (y - cy) ** 2)) - 2 : L.x + L.w - 4; pen.line(g, [[x0, y], [x1, y]], hit ? 'rgba(255,214,110,.75)' : 'rgba(255,214,110,.28)', small ? 1.6 : 2.6); flow(g, m, x0, x1, y, (t * .3 + i * .17 + 9) % 1, hit ? '#fff3c4' : 'rgba(255,243,196,.5)'); } });
    within(g, L, () => { for (let i = 0; i < 10; i++) { const a = TAU * i / 10 + .31, z = ((still ? .5 : t * .45) + i * .31) % 1, d = r * (1.06 + .35 * z); faint(g, sin(PI * z), () => wave(g, ex + cos(a) * d, cy + sin(a) * d, a, r * .36, small ? 2 : 4, 1.6, 0, '#ff8f7a', small ? 1.5 : 2.4, 0)); } }); earth(g, ex, cy, r, still ? 0 : t * .08); const dx = mix(L.x + L.w * .2, ex, u), sq = mix(.3, 1, u); g.save(); g.globalAlpha = mix(.9, .0, u); g.beginPath(); g.ellipse(dx, cy, r * sq, r, 0, 0, 7); g.fillStyle = 'rgba(255,190,60,.55)'; g.fill(); g.strokeStyle = '#ffd98a'; g.lineWidth = small ? 1.6 : 3; g.stroke(); g.restore(); pen.text(g, u < .5 ? '그림자만큼의 원판' : '받은 만큼 온몸으로', L.x + L.w / 2, L.y + L.h - (small ? 12 : 24), small ? 13 : 16, {halo: 0, c: '#fff', w: 600});
    card(g, Q.x, Q.y, Q.w, Q.h); const z = min(Q.w * .2, Q.h * .095), cx = Q.x + Q.w / 2, y1 = Q.y + Q.h * .2, y2 = Q.y + Q.h * .62; pen.text(g, small ? '받는 넓이 πR²' : '햇빛을 받는 넓이 πR²', cx, Q.y + (small ? 14 : 26), px(m), {halo: 0, c: UT, w: 600}); pen.dot(g, cx, y1 + (small ? 10 : 12), z, 'rgba(240,160,32,.85)'); pen.text(g, small ? '내보내는 넓이 4πR²' : '빛을 내보내는 넓이 4πR²', cx, Q.y + Q.h * .375, px(m), {halo: 0, c: IR, w: 600}); for (let i = 0; i < 4; i++) { const X = cx + (i % 2 ? 1 : -1) * z * 1.15, Y = y2 + (i > 1 ? 1 : -1) * z * 1.08 - (small ? 2 : 0), a = clamp(u * 4 - i * .4, 0, 1); pen.dot(g, X, Y, z, 'rgba(194,65,47,.12)'); faint(g, a, () => pen.dot(g, X, Y, z, 'rgba(194,65,47,.62)')); } pen.text(g, u < .6 ? '1361 W/m²' : '1361 ÷ 4 = 340 W/m²', cx, Q.y + Q.h - (small ? 14 : 30), small ? 13 : 19, {halo: 0, w: 700, c: UT});
  };
  /* 2-5. 평형에 다가가는 온도 */
  const DT = .012, HOT = M.relax(330, 254.6, 420, DT), ICE = M.relax(190, 254.6, 420, DT);
  const settle = (g, m) => {
    const {small} = m, [L, Q] = split(room(m), m, .46), c = 10, t = still ? 9 : m.t % c, B = still ? 0 : floor(m.t / c) % 2, P = B ? ICE : HOT, i = clamp(floor((t - .6) * 60), 0, 420), T = still ? 254.6 : P[i], r = min(L.h * .24, L.w * .25), cx = L.x + L.w * .52, cy = L.y + L.h * .46, q = (T / 254.6) ** 4, tt = still ? 1.5 : m.t; sky(g, L.x, L.y, L.w, L.h, small ? 20 : 46); for (const j of [-1, 0, 1]) { const y = cy + j * r * .5, x1 = cx - sqrt(r * r - (y - cy) ** 2) - 3; ray(g, m, L.x + 6, x1, y, '#ffc94d', small ? 3 : 6); } for (let j = 0; j < 7; j++) { const a = -1.9 + 3.8 * j / 6, len = (small ? 14 : 38) * clamp(q, .3, 2.1); wave(g, cx + cos(a) * (r + 4), cy + sin(a) * (r + 4), a, len, small ? 2.2 : 4, 1.6, tt * .8, '#ff8f7a', (small ? 1.6 : 2.8) * sqrt(clamp(q, .3, 2))); } earth(g, cx, cy, r, still ? 0 : tt * .05); pen.dot(g, cx, cy, r, T > 254.6 ? `rgba(226,72,40,${min(.5, (T - 254.6) / 130)})` : `rgba(190,225,255,${min(.65, (254.6 - T) / 90)})`);
    pen.text(g, small ? '받는 238 W' : '받는 것 238 W', L.x + (small ? 8 : 16), L.y + L.h - (small ? 12 : 24), small ? 13 : 16, {al: 'left', halo: 0, c: '#ffd98a', w: 600}); pen.text(g, `${small ? '내는' : '내는 것'} ${num(238 * q)} W`, L.x + L.w - (small ? 8 : 16), L.y + L.h - (small ? 12 : 24), small ? 13 : 16, {al: 'right', halo: 0, c: '#ffab9b', w: 600});
    const ax = axes(g, m, Q, {x: [0, 420 * DT], y: [180, 345], yt: [[200, '200'], [255, '255'], [300, '300']], ls: 34, l: 54, yn: '행성의 온도 (K)', yc: RC2, xn: '시간', b: small ? 26 : 44}), line = (S, n, col, w) => pen.line(g, S.slice(0, n + 1).map((v, k) => [ax.X(k * DT), ax.Y(v)]), col, w); pen.line(g, [[ax.x0, ax.Y(254.6)], [ax.x1, ax.Y(254.6)]], C.ink, 1.6, [6, 5]); line(HOT, 420, 'rgba(194,58,43,.3)', small ? 2 : 3.4); line(ICE, 420, 'rgba(35,96,196,.3)', small ? 2 : 3.4); if (still) { line(HOT, 420, C.red, small ? 2.6 : 4.4); line(ICE, 420, C.blue, small ? 2.6 : 4.4); } else { line(P, i, B ? C.blue : C.red, small ? 2.6 : 4.6); mark(g, m, ax.X(i * DT), ax.Y(T), B ? C.blue : C.red); } const g1 = m.small ? 15 : 26; pill(g, m, `${num(T)} K`, ax.x1, ax.Y(T > 262 ? 300 : 222) - (T > 262 ? g1 * .4 : -g1 * .4), T > 262 ? C.red : T < 247 ? C.blue : C.ink, {al: 'right', px: 19});
  };
  /* 2-6. 적외선을 붙잡는 공기 */
  const air = (g, m) => {
    const {small} = m, R = room(m), tw = small ? 92 : 190, S = {x: R.x, y: R.y, w: R.w - tw - (small ? 6 : 14), h: R.h}, t = still ? 5 : m.t, e = key(t, [[0, 0], [1.2, 0], [4, M.AIR], [8, M.AIR], [9.2, 0]]), T = M.green(254.6, e), gy = S.y + S.h * .84, ay = S.y + S.h * .36, ah = S.h * .15, ph = still ? .2 : t * .7; g.save(); g.beginPath(); g.roundRect(S.x, S.y, S.w, S.h, 12); g.clip(); pen.fade(g, S.x, S.y, S.w, S.h, '#1b2350', '#8fbfe6'); pen.box(g, S.x, gy, S.w, S.h, 0, '#6e9a5c'); pen.box(g, S.x, gy, S.w, small ? 4 : 8, 0, '#8dbb74'); pen.box(g, S.x, ay, S.w, ah, 0, `rgba(255,255,255,${.1 + .5 * e})`); g.restore();
    const w = small ? 2.4 : 4.6, am = small ? 3 : 6, sx = S.x + S.w * .14; pen.line(g, [[sx - S.w * .05, S.y + 8], [sx + S.w * .05, gy - 8]], '#ffd24d', w * 1.5); pen.area(g, [[sx + S.w * .05 + 1, gy - 2], [sx + S.w * .05 - w * 2, gy - w * 4], [sx + S.w * .05 + w * 1.6, gy - w * 4.4]], '#ffd24d'); pen.text(g, '햇빛', sx + S.w * .02 + (small ? 6 : 16), S.y + (small ? 16 : 32), small ? 13 : 16, {al: 'left', halo: 0, c: '#ffe39a', w: 600}); const up = (T / 254.6) ** 4; const X = [.4, .58]; X.forEach((x, i) => wave(g, S.x + S.w * x, gy - 2, -PI / 2, gy - ay - ah - 4, am, small ? 2.6 : 3.4, ph, '#ff6a50', w * sqrt(up))); wave(g, S.x + S.w * .49, ay - 3, -PI / 2, ay - S.y - 6, am, small ? 1.6 : 2, ph, '#ff8f7a', w * .8 * sqrt(1)); faint(g, e / M.AIR, () => { for (const x of [.74, .88]) wave(g, S.x + S.w * x, ay + ah + 3, PI / 2, gy - ay - ah - 6, am, small ? 2.6 : 3.4, ph, '#ffb26b', w * .85); pen.text(g, '되쏜 적외선', S.x + S.w * .81, S.y + S.h * .26, small ? 13 : 16, {halo: 0, c: '#ffd0a0', w: 600}); }); pen.text(g, '적외선을 붙잡는 공기', S.x + S.w * .49, ay + ah / 2, small ? 13 : 16, {halo: 0, c: e < .3 ? '#fff' : '#1d3557', w: 600}); pen.text(g, '땅이 내는 적외선', S.x + S.w * .49, gy + (S.y + S.h - gy) * .56, small ? 13 : 16, {halo: 0, c: '#fff', w: 600});
    card(g, R.x + R.w - tw, R.y, tw, R.h); const v = T - 273.15; thermo(g, m, R.x + R.w - tw + (small ? 20 : 46), R.y + (small ? 34 : 64), R.h - (small ? 44 : 90), v, -40, 30, [[15, '15 ℃', UT], [-18.6, '−18 ℃', COLD]], {c: COLD, mid: -18.6}); pen.text(g, `${num(T)} K`, R.x + R.w - tw / 2, R.y + (small ? 17 : 34), small ? 16 : 24, {halo: 0, w: 700, c: RC2});
  };
  /* 2-7. 바꿔 보기: 행성을 끌어 거리를 바꾼다 */
  const lane = m => { const R = room(m), x0 = R.x + R.w * (m.small ? .15 : .13), x1 = R.x + R.w - (m.small ? 18 : 40); return {R, x0, x1, X: d => x0 + (x1 - x0) * d / 2.05, cy: R.y + R.h * .5}; };
  const planet = (g, m, x, y, r, T, q = 0) => { earth(g, x, y, r, q); const a = T < 240 ? min(.92, (240 - T) / 40 + .3) : T > 320 ? min(.9, (T - 320) / 60 + .25) : 0; if (a) pen.dot(g, x, y, r, T < 240 ? `rgba(232,244,255,${a})` : `rgba(206,110,56,${a})`); };
  const grab = m => { const Z = lane(m); return {id: 'd', x: Z.X(m.s.d), y: Z.cy, r: m.small ? 30 : 42}; };
  const own = (g, m) => {
    const {s, small} = m, Z = lane(m), {R, X, cy} = Z, t = still ? 1 : m.t, T = Te(s), r = R.h * .1, sr = R.h * .17; night(g, m, R); g.save(); g.beginPath(); g.roundRect(R.x, R.y, R.w, R.h, 12); g.clip(); const d0 = X(M.far(s.T, s.a, 340)), d1 = X(min(2.6, M.far(s.T, s.a, 240))); pen.box(g, d0, R.y, d1 - d0, R.h, 0, 'rgba(150,200,80,.2)'); for (const x of [d0, d1]) pen.line(g, [[x, R.y], [x, R.y + R.h]], 'rgba(190,225,130,.6)', small ? 1.2 : 2, [6, 5]); g.restore(); const sx = Z.x0 - (small ? 26 : 40); within(g, R, () => sun(g, sx, cy, sr, s.T, .7, 1.9)); const x = X(s.d); for (const j of [-1, 0, 1]) { const y = cy + j * r * .55, a = sx + sr * 1.05, b = x - sqrt(r * r - (y - cy) ** 2) - 3; if (b > a + 6) { pen.line(g, [[a, y], [b, y]], css(hue(s.T), .3 + .0 * j), small ? 1.4 : 2.4); flow(g, m, a, b, y, (t * .4 + j * .2 + 2) % 1, css(hue(s.T).map(v => mix(v, 255, .5)))); } }
    planet(g, m, x, cy, r, T, still ? 0 : t * .07); for (let i = 0; i < 8; i++) { const a = TAU * i / 8 + .4, z = ((still ? .5 : t * .5) + i * .37) % 1; faint(g, sin(PI * z), () => wave(g, x + cos(a) * r * (1.1 + .4 * z), cy + sin(a) * r * (1.1 + .4 * z), a, r * .5, small ? 1.8 : 3, 1.5, 0, '#ff8f7a', small ? 1.4 : 2.2, 0)); } const k = grab(m); pen.knob(g, k.x, k.y, DC, 'x', m.hot === 'd' || m.hold === 'd', small ? 10 : 13); if (M.far(s.T, s.a, 340) < 1.55) pen.text(g, small ? '물이 있을 거리' : '물이 흐를 수 있는 거리', clamp((max(d0, Z.x0) + min(d1, Z.x1)) / 2, R.x + (small ? 60 : 110), R.x + R.w - (small ? 56 : 100)), R.y + (small ? 14 : 28), small ? 13 : 16, {halo: 0, c: '#d3efab', w: 600}); for (const d of [.5, 1, 1.5, 2]) pen.text(g, d === 1 ? '1 AU' : `${d}`, X(d), R.y + R.h - (small ? 11 : 20), px(m), {halo: 0, c: '#cfd8ea'}); pen.text(g, `${num(s.T)} K`, max(sx, R.x + (small ? 30 : 46)), cy - sr - (small ? 12 : 22), small ? 13 : 16, {halo: 0, c: '#fff', w: 600});
  };
  /* 2-8. 문제 */
  const home = (g, m) => {
    const {s, ui, small} = m, Z = lane(m), {R, X, cy} = Z, go = !ui.wait, u = go ? (still ? 1 : ease(m.t / 1.2)) : 0, t = still ? 1 : m.t, r = R.h * .11, sr = R.h * .17, sx = Z.x0 - (small ? 26 : 40), x = X(s.d), T = Te(s); night(g, m, R); within(g, R, () => sun(g, sx, cy, sr, s.T, .7, 1.9)); for (const j of [-1, 0, 1]) { const y = cy + j * r * .55, a = sx + sr * 1.05, b = x - sqrt(r * r - (y - cy) ** 2) - 3; if (b > a + 6) { pen.line(g, [[a, y], [b, y]], css(hue(s.T), .35), small ? 1.4 : 2.4); flow(g, m, a, b, y, (t * .4 + j * .2 + 2) % 1, css(hue(s.T).map(v => mix(v, 255, .5)))); } }
    if (go) { planet(g, m, x, cy, r, mix(262, T, u)); } else { pen.dot(g, x, cy, r, '#8592a6'); pen.text(g, '?', x, cy + 1, r * 1.3, {halo: 0, c: '#fff', w: 700}); } const k = grab(m); pen.knob(g, k.x, cy + r + (small ? 16 : 24), DC, 'x', m.hot === 'd' || m.hold === 'd', small ? 10 : 13); if (go && u >= 1) pill(g, m, `${num(T)} K`, x, cy - r - (small ? 18 : 32), abs(T - 255) < 5 ? DC : RC2, {px: 20}); for (const d of [.5, 1, 1.5, 2]) pen.text(g, d === 1 ? '1 AU' : `${d}`, X(d), R.y + R.h - (small ? 11 : 20), px(m), {halo: 0, c: '#cfd8ea'}); pen.text(g, '4084 K', max(sx, R.x + (small ? 30 : 46)), cy - sr - (small ? 12 : 22), small ? 13 : 16, {halo: 0, c: '#ffd9a8', w: 600}); pen.text(g, '목표 255 K', R.x + R.w - (small ? 10 : 24), R.y + (small ? 15 : 30), small ? 14 : 18, {al: 'right', halo: 0, c: '#d3efab', w: 600});
  };
  const giant = (g, m, done) => {
    const {small} = m, R = room(m), t = still ? 3 : m.t; sky(g, R.x, R.y, R.w, R.h, small ? 40 : 80); const r = R.h * (small ? .024 : .03), br = r * 10, a = [R.x + R.w * (small ? .1 : .14), R.y + R.h * .45], b = [R.x + R.w * (small ? .45 : .48), R.y + R.h * .45]; sun(g, a[0], a[1], r, 5772, .7, 3); sun(g, b[0], b[1], br, 2886, .45, 1.3); pen.text(g, '태양', a[0], a[1] + R.h * (small ? .2 : .19), small ? 13 : 17, {halo: 0, c: '#fff', w: 600}); for (const [p, q, n] of [[a, r, 6], [b, br, 12]]) for (let i = 0; i < n; i++) { const an = TAU * i / n + .2, z = ((still ? .5 : t * .45) + i * .37) % 1, d = q * 1.05 + R.h * (.02 + .05 * z); faint(g, sin(PI * z), () => pen.line(g, [[p[0] + cos(an) * d, p[1] + sin(an) * d], [p[0] + cos(an) * (d + R.h * .04), p[1] + sin(an) * (d + R.h * .04)]], css(hue(p === a ? 5772 : 2886)), small ? 1.6 : 2.6)); } pen.text(g, '온도 ½배, 반지름 10배', b[0], R.y + R.h - (small ? 13 : 26), small ? 13 : 17, {halo: 0, c: '#ffcf9a', w: 600});
    const x = R.x + R.w - (small ? 46 : 130), rows = [['1 m²마다', '1/16배', .0], ['겉넓이', '100배', .6], ['밝기', '6.25배', 1.2]]; if (!done) { pen.text(g, '밝기는', x, R.y + R.h * .38, small ? 14 : 20, {halo: 0, c: '#fff', w: 600}); pen.text(g, '몇 배?', x, R.y + R.h * .54, small ? 20 : 32, {halo: 0, c: '#ffe0a0', w: 700}); } else rows.forEach(([n, v, d], i) => faint(g, still ? 1 : ease((t - d) / .5), () => { const y = R.y + R.h * (.2 + .27 * i); pen.text(g, n, x, y, small ? 13 : 16, {halo: 0, c: '#cfd8ea'}); pen.text(g, v, x, y + (small ? 19 : 32), small ? 17 : 27, {halo: 0, c: i === 2 ? '#ffe0a0' : '#fff', w: 700}); }));
  };
  const venus = (g, m, done) => {
    const {small} = m, R = room(m), t = still ? 3 : m.t, W = split(R, m, .5), rows = [['금성', .72, .77], ['지구', 1, .3]]; W.forEach((Q, i) => { const [n, d, a] = rows[i]; sky(g, Q.x, Q.y, Q.w, Q.h, small ? 20 : 46); const r = Q.h * .2, cx = Q.x + Q.w * .58, cy = Q.y + Q.h * .42, N = i ? 5 : 9; for (let j = 0; j < N; j++) { const y = cy + (j / (N - 1) - .5) * 1.5 * r, x1 = cx - sqrt(r * r - (y - cy) ** 2) - 2, back0 = j % (i ? 3 : 4) !== (i ? 2 : 3); pen.line(g, [[Q.x + 6, y], [x1, y]], 'rgba(255,214,110,.5)', small ? 1.4 : 2.2); flow(g, m, Q.x + 6, x1, y, (t * .4 + j * .23) % 1); const refl = i ? j === 2 || j === 0 : j % 4 !== 1; if (refl && back0 !== null) { const an = Math.PI + (y - cy) / r * -1.0, z = ((still ? .5 : t * .5) + j * .19) % 1, q = r * (.1 + .9 * z); faint(g, 1 - z * .8, () => pen.line(g, [[x1 + cos(an) * q, y + sin(an) * q], [x1 + cos(an) * (q + r * .28), y + sin(an) * (q + r * .28)]], '#fff', small ? 1.6 : 2.6)); } } if (i) earth(g, cx, cy, r, still ? 0 : t * .06); else { const s = g.createRadialGradient(cx - r * .3, cy - r * .3, r * .1, cx, cy, r); s.addColorStop(0, '#fffbe9'); s.addColorStop(.7, '#f0dfae'); s.addColorStop(1, '#c9ae70'); pen.dot(g, cx, cy, r, s); g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); for (let j = 0; j < 5; j++) pen.line(g, Array.from({length: 15}, (_, z) => [cx - r + 2 * r * z / 14, cy - r * .7 + j * r * .35 + r * .06 * sin(z * .7 + j + (still ? 0 : t * .5))]), 'rgba(255,255,255,.45)', r * .1); g.restore(); } pen.text(g, n, cx, cy + r + (small ? 15 : 28), small ? 14 : 19, {halo: 0, c: '#fff', w: 700}); pen.text(g, `${d} AU, ${round(a * 100)}% 되비침`, Q.x + Q.w / 2, Q.y + (small ? 14 : 28), small ? 13 : 16, {halo: 0, c: '#ffe39a', w: 600}); pen.text(g, done ? `햇빛만 셈하면 ${num(M.even(5772, d, a))} K` : i ? '햇빛만 셈하면 255 K' : '햇빛만 셈하면 ?', Q.x + Q.w / 2, Q.y + Q.h - (small ? 14 : 30), small ? 13 : 18, {halo: 0, c: i ? '#d3efab' : '#a9d2ff', w: 700}); });
  };
  const stone = (g, m, done) => {
    const {small} = m, R = room(m), t = still ? 2 : m.t; sky(g, R.x, R.y, R.w, R.h, small ? 40 : 80); const ex = R.x + R.w * .36, cy = R.y + R.h * .56, r = R.h * .24, sx = R.x + R.w * .78, sy = R.y + R.h * .17, q = small ? 7 : 12, lit = (x1, y, k) => { pen.line(g, [[R.x + 6, y], [x1, y]], 'rgba(255,214,110,.5)', small ? 1.4 : 2.4); flow(g, m, R.x + 6, x1, y, (t * .35 + k * .19 + 3) % 1); };
    for (let i = -3; i <= 3; i++) { const y = cy + i * r * .3; lit(ex - sqrt(r * r - (y - cy) ** 2) - 2, y, i); } lit(sx - q - 2, sy, 1.5); earth(g, ex, cy, r, still ? 0 : t * .06); pen.area(g, [[-1, -.2], [-.5, -.9], [.3, -1], [1, -.3], [.8, .6], [0, 1], [-.8, .7]].map(([a, b]) => [sx + a * q, sy + b * q]), '#b9a48c'); pen.line(g, [[sx - q * .4, sy - q * .5], [sx + q * .2, sy - q * .6]], '#e0d2bf', small ? 1.4 : 2.4);
    if (done) for (const [x, y, z, c] of [[ex, cy, r, 8], [sx, sy, q, 6]]) for (let i = 0; i < c; i++) { const a = TAU * i / c + .3, k = ((still ? .5 : t * .5) + i * .37) % 1, d = z * 1.08 + (small ? 3 : 8) * (1 + 2 * k); faint(g, sin(PI * k), () => wave(g, x + cos(a) * d, y + sin(a) * d, a, small ? 12 : 24, small ? 2 : 3.4, 1.5, 0, '#ff8f7a', small ? 1.4 : 2.4, 0)); }
    const p = small ? 14 : 18, P = small ? 15 : 22, y1 = sy + (small ? 46 : 78), y2 = y1 + (small ? 22 : 36), e1 = R.y + R.h - (small ? 12 : 26); pen.text(g, '1 cm 돌멩이', sx, y1, p, {halo: 0, c: '#fff', w: 600}); pen.text(g, done ? '255 K' : '몇 K?', sx, y2, P, {halo: 0, c: done ? '#d3efab' : '#ffe0a0', w: 700}); pen.text(g, done ? '지구 255 K' : '지구', ex, e1, done ? P : p, {halo: 0, c: done ? '#d3efab' : '#fff', w: 700});
  };

  const world = {
    k: '별빛', nick: '별빛과 지구의 온도',
    s: {T: 5772, d: 1, a: .3}, b: {T: 5772, d: 1, a: .3}, act: 'T', cols: '1fr 1.05fr .85fr 1fr',
    n: {
      T: {i: 1, at: [0, 0], n: '별의 온도', u: 'K', min: 3000, max: 10000, step: 4, x0: 3000, c: TC},
      d: {i: 1, at: [0, 1], n: '별까지의 거리', u: 'AU', d: 2, min: .3, max: 2, step: .05, x0: .3, c: DC},
      lam: {at: [1, 0], n: '봉우리 파장', u: 'nm', c: LC, f: s => M.peak(s.T), e: s => `2,898,000 ÷ ${tint(TC, num(s.T))}`},
      S: {at: [1, 1], n: '닿는 햇빛', u: 'W/m²', c: SC, t: UT, f: s => M.sun(s.T, s.d), fmt: v => num(v < 1e4 ? v : round(v / 100) * 100), e: s => `σ${tint(TC, 'T')}⁴ × (R ÷ ${tint(DC, 'd')})²`},
      a: {i: 1, at: [2, 0], n: '되비치는 비율', u: '', d: 2, min: 0, max: .8, step: .05, c: AC},
      Te: {at: [3, .5], n: '행성의 평형 온도', u: 'K', c: RC2, f: Te, e: s => `${CEL(Te(s))} ℃, (${tint(UT, num(M.sun(s.T, s.d)))} × ${tint(AC, num(1 - s.a, 2))} ÷ 4σ)<sup>1/4</sup>`},
    },
    l: [['T', 'lam', '뜨거울수록 짧아요'], ['T', 'S'], ['d', 'S', '2배 멀면 ¼'], ['S', 'Te', '받은 만큼 내보내요'], ['a', 'Te', '나머지만 받아요']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; if (m.ui.home) m.ui.wait = 1; },
    knobs: m => (m.ui.own ? [grab(m)] : m.ui.home ? [{...grab(m), y: lane(m).cy + room(m).h * .11 + (m.small ? 16 : 24)}] : []),
    pull(m, id, x) { const Z = lane(m); m.mem.own = 1; if (m.ui.home) m.ui.wait = 1; m.set({d: clamp(round((x - Z.x0) / (Z.x1 - Z.x0) * 2.05 * 20) / 20, .3, 2)}, 'd'); },
    steps: [
      {
        k: '예상', h: '햇빛만으로 셈하면<br>지구는 평균 몇 도일까요?', p: '지구는 햇빛을 받은 만큼 스스로 빛을 내보내요. 30%는 구름과 얼음이 되비쳐요. 공기가 없다고 보고 셈하면 평균 온도는 얼마일까요? 실제 평균은 약 15 ℃예요.',
        s: {T: 5772, d: 1, a: .3}, show: [], fix: 1, ui: {first: 1}, ask: ['약 −18 ℃', '약 15 ℃', '약 50 ℃'],
        a: {h: '셈한 값은 −18 ℃,<br>실제는 15 ℃예요', show: [], ui: {first: 2}, p: ['맞아요. 햇빛만으로는 온 지구가 얼어붙어요. 모자란 33 ℃는 어디서 왔을까요? 별빛에서 출발해 차근차근 셈해 봐요.', '그건 실제로 잰 값이에요. 햇빛만으로 셈하면 33 ℃나 낮아요. 별빛에서 출발해 차근차근 셈해 봐요.', '생각보다 훨씬 차가워요. 실제보다도 33 ℃ 낮지요. 별빛에서 출발해 차근차근 셈해 봐요.']},
        go: '별빛부터 볼까요?',
      },
      {
        k: '색', h: '봉우리 파장을 재면<br>별의 온도를 알아요', p: '별빛을 파장으로 나누어 가장 센 곳을 찾아요. 봉우리 파장과 온도를 곱하면 늘 2,898,000 nm·K이에요. 이것이 <b>빈 변위 법칙</b>이에요. 붉은 별은 차갑고 푸른 별은 뜨거워요.',
        s: {T: 5772, d: 1, a: .3}, show: ['lam'], lit: ['T', 'lam'], fix: 1, ui: {colors: 1},
      },
      {
        k: '퍼지는 빛', h: '2배 멀어지면 같은 빛이<br>4배 넓게 퍼져요', p: '태양은 겉의 1 m²마다 σT⁴, 약 6300만 W를 내보내요. 1 AU까지 오면 4만 6000배로 퍼져 1361 W가 돼요. AU는 태양과 지구 사이의 거리예요. 그림의 크기와 거리는 실제 비율이 아니에요.',
        s: {T: 5772, d: 1, a: .3}, show: ['lam', 'S'], lit: ['T', 'd', 'S'], fix: 1, ui: {spread: 1},
      },
      {
        k: '원판과 공', h: '원판만큼 받아서<br>공 전체로 내보내요', p: '햇빛은 지구의 그림자만 한 원판 πR²으로 들어와요. 그런데 지구는 돌면서 둥근 겉 전체 4πR²으로 빛을 내보내요. 그래서 1361 W/m²를 4로 나누어 340 W/m²예요.',
        s: {T: 5772, d: 1, a: .3}, show: ['lam', 'S'], lit: ['S'], fix: 1, ui: {disc: 1},
      },
      {
        k: '평형', h: '어디서 시작해도<br>255 K에서 멈춰요', p: '되비친 30%를 빼면 1 m²마다 238 W를 받아요. 너무 뜨거우면 더 내보내서 식고, 차가우면 덜 내보내서 데워져요. 238 = σT⁴이 되는 255 K(−18 ℃)가 <b>평형 온도</b>예요.',
        s: {T: 5772, d: 1, a: .3}, show: ['lam', 'S', 'Te'], lit: ['S', 'a', 'Te'], fix: 1, ui: {settle: 1},
      },
      {
        k: '온실', h: '공기가 적외선을 붙잡아<br>33 ℃를 더 데워요', p: '햇빛은 공기를 잘 지나지만 땅이 내는 적외선은 붙잡혀요. 공기는 그 절반을 땅으로 되쏘아요. 공기 한 층이 적외선의 78%를 붙잡는다고 보면 288 K이 나와요. 실제 공기는 여러 층이에요.',
        s: {T: 5772, d: 1, a: .3}, show: ['lam', 'S', 'Te'], lit: ['Te'], fix: 1, ui: {air: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: s0 => { const s = s0.s, T = Te(s); return T > 340 ? `${num(T)} K, 물이 모두<br>끓어 버릴 거리예요` : T < 240 ? `${num(T)} K, 물이<br>꽁꽁 얼 거리예요` : `${num(T)} K, 물이<br>흐를 수 있는 거리예요`; }, p: '행성을 끌고 별의 온도와 되비치는 비율을 바꿔 보세요. 별의 크기는 태양과 같아요. 초록 띠는 온실 효과가 지구처럼 33 ℃일 때 땅이 0~100 ℃인 곳이에요. <b>T = T<sub>별</sub>√(R/2d)(1 − a)<sup>1/4</sup></b>',
        s: {T: 7000, d: 1, a: .3}, b: {T: 5772, d: 1, a: .3}, act: 'd', ui: {own: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '4084 K 별 둘레에서<br>지구만큼 따뜻한 곳은?', p: '별의 온도만 태양의 0.71배이고 크기는 같아요. 되비치는 비율도 지구와 같아요. 평형 온도가 255 K이 되는 거리에 행성을 놓아 보세요.',
            s: {T: 4084, d: 1, a: .3}, b: {T: 4084, d: 1, a: .3}, act: 'd', show: ['lam'], lit: ['d', 'Te'], fix: ['T', 'a'], ui: {home: 1, wait: 1}, after: {wait: 0}, btn: '온도 재기', throw: () => 1.4,
            ok: ({s}) => abs(s.d - .5) < .01, yes: '맞았어요. 0.5 AU예요', yp: '별의 밝기는 0.71⁴ ≈ ¼배예요. 같은 햇빛을 받으려면 거리가 √¼ = ½배여야 해요. 평형 온도는 T/√d에 비례하니 d는 T²을 따라요.',
            no: ({s}) => `${num(Te(s))} K이 나왔어요. ${s.d > .5 ? '더 가까이 가야 해요.' : '너무 가까워요.'}`,
          },
          {
            h: '온도는 절반, 반지름은 10배면<br>태양의 몇 배로 밝을까요?', p: '부풀어 오른 붉은 별이에요. 1초에 내보내는 에너지 전체를 태양과 견주어요.',
            s: {T: 5772, d: 1, a: .3}, show: [], lit: [], keep: 1, fix: 1, ui: {giant: 1}, after: {giant: 2}, then: m => { m.t = 0; }, ask: ['2.5배', '5배', '6.25배'], ok: 2,
            yes: '맞았어요. 6.25배예요', yp: '밝기는 4πR²σT⁴이에요. 1 m²마다 (½)⁴ = 1/16배로 어둡지만 겉넓이가 10² = 100배예요. 100 ÷ 16 = 6.25예요.',
            why: ['10 × (½)²이에요. 겉넓이는 반지름의 몇 제곱이고, 온도는 몇 제곱인가요?', '반지름과 온도를 그냥 곱한 값이에요. 둘 다 거듭제곱으로 들어가요.', ''],
          },
          {
            h: '금성은 햇빛만 셈하면<br>지구보다 따뜻할까요?', p: '금성은 태양에 더 가까워서 햇빛을 1.9배 세게 받아요. 그런데 두꺼운 구름이 77%를 되비쳐요. 지구는 30%예요.',
            s: {T: 5772, d: 1, a: .3}, show: [], lit: [], keep: 1, fix: 1, ui: {venus: 1}, after: {venus: 2}, then: m => { m.t = 0; }, ask: ['훨씬 따뜻하다', '지구와 같다', '오히려 더 차갑다'], ok: 2,
            yes: '맞았어요. 227 K이에요', yp: '받아들이는 빛은 1.9 × 0.23 ÷ 0.7 ≈ 0.63배뿐이에요. 그런데 실제 금성의 땅은 약 460 ℃예요. 이산화 탄소 공기의 온실 효과가 그만큼 커요.',
            why: ['가까운 것만 셈했어요. 들어온 빛 가운데 남는 몫도 견주어 보세요.', '1.9배 받아 23%만 남기는 것과, 1배 받아 70%를 남기는 것을 견주어 보세요.', ''],
          },
          {
            h: '지구 옆의 작은 돌멩이는<br>평균 온도가 어떨까요?', p: '크기는 1 cm이고 되비치는 비율은 지구와 같은 30%예요. 둘 다 햇빛만 받고 온도가 고르다고 보아요. 그림의 돌멩이는 아주 크게 그렸어요.',
            s: {T: 5772, d: 1, a: .3}, show: [], lit: [], keep: 1, fix: 1, ui: {stone: 1}, after: {stone: 2}, then: m => { m.t = 0; }, ask: ['훨씬 차갑다', '255 K으로 같다', '훨씬 뜨겁다'], ok: 1,
            yes: '맞았어요. 똑같이 255 K', yp: '받는 넓이 πR²과 내보내는 넓이 4πR²에 R²이 똑같이 들어 있어서 지워져요. 평형 온도는 크기와 상관없이 거리와 되비침으로 정해져요.',
            why: ['작아서 조금 받지만, 내보내는 넓이도 그만큼 작아요.', '', '작아서 빨리 데워지지만 식는 것도 빨라요. 멈추는 온도는 어떨까요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      back(g, w, h, m);
      if (ui.first) first(g, m, ui.first > 1);
      else if (ui.colors) colors(g, m);
      else if (ui.spread) spread(g, m);
      else if (ui.disc) disc(g, m);
      else if (ui.settle) settle(g, m);
      else if (ui.air) air(g, m);
      else if (ui.home) home(g, m);
      else if (ui.giant) giant(g, m, ui.giant > 1);
      else if (ui.venus) venus(g, m, ui.venus > 1);
      else if (ui.stone) stone(g, m, ui.stone > 1);
      else own(g, m);
    },
  };
  Flow.add('X33-03', {parts: [modes, world]});
})();
