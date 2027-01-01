/* X22-04 홀 효과: ① 옆으로 쌓이는 전하(띠를 위에서 본 그림, 비김, 폭과 두께, 자기장에 비례) ② 나르는 것(전자와 양공이 같은 쪽으로 휜다, 부호, 농도, 구리, 휴대 전화의 나침반).
   전류는 오른쪽, 자기장은 이쪽으로 나오는 쪽(⊙)이 +. 둘이면 나르는 것은 늘 아래쪽으로 밀린다. 쌓이는 전하는 아주 크게 부풀려 그렸다. 계산은 X22-04-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X22_04;
  const {min, max, abs, floor, ceil, round, PI, sin, cos, sqrt, hypot, atan2, log10} = Math, TAU = PI * 2;
  const CUR = C.blue, MAG = C.orange, MAGT = C.orangeT, VEL = C.green, EF = C.plum, HV = '#1d6f80', THK = '#8a6410', DEN = '#4a5a8c', NEG = '#2f6fc4', POS = '#d2443a', GREY = '#8b97a2';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, x0, h, c = '249,250,254') => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  /* 되풀이하는 값 f(t) 의 넓이(지나간 거리)와, 조금 늦게 따라가는 값. 미리 셈해 둔다 */
  const sum = (f, T, n = 480) => { const L = [0]; for (let i = 0; i < n; i++) L.push(L[i] + f((i + .5) * T / n) * T / n); return t => { const c = floor(t / T), u = (t - c * T) / T * n, i = min(n - 1, floor(u)); return c * L[n] + mix(L[i], L[i + 1], u - i); }; };
  const lag = (f, T, d, n = 480) => { let s = f(0); const L = []; for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { L[i] = s; s += (f(i * T / n) - s) * (1 - Math.exp(-T / n / d)); } L[n] = L[0]; return t => { const u = (((t % T) + T) % T) / T * n, i = min(n - 1, floor(u)); return mix(L[i], L[i + 1], u - i); }; };
  const faded = (g, a, f) => { if (a <= .004) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  const ring = (g, x, y, r, c, w, dash) => { g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const sign = (g, x, y, r, c, plus) => { const w = max(1.1, r * .3); pen.line(g, [[x - r * .52, y], [x + r * .52, y]], c, w); if (plus) pen.line(g, [[x, y - r * .52], [x, y + r * .52]], c, w); };
  const el = (g, x, y, r, star) => { pen.dot(g, x, y, r, NEG); sign(g, x, y, r, '#fff'); if (star) ring(g, x, y, r + 2.5, '#f0b400', max(2, r * .34)); };
  const pos = (g, x, y, r) => { pen.dot(g, x, y, r, POS); sign(g, x, y, r, '#fff', 1); };
  /* 양공: 전자가 빠진 자리라 속이 빈 동그라미로 */
  const hole = (g, x, y, r, star) => { pen.dot(g, x, y, r, '#fff'); ring(g, x, y, r - .8, POS, max(1.6, r * .26)); sign(g, x, y, r * .86, POS, 1); if (star) ring(g, x, y, r + 2.5, '#f0b400', max(2, r * .34)); };
  const carrier = (g, q, x, y, r, star) => (q < 0 ? el : hole)(g, x, y, r, star);
  const room = (g, w, h, desk) => { pen.fade(g, 0, 0, w, h, '#e8eef4', '#fbfcfd'); if (desk) { pen.fade(g, 0, desk, w, h - desk, '#dcc8a6', '#cbb389'); g.fillStyle = '#b89c6e'; g.fillRect(0, desk, w, 2); } };
  /* 자기장의 표시: 나오는 쪽 ⊙, 들어가는 쪽 ⊗. 크기는 세기 */
  const into = (g, x, y, r, B, a = .46) => { const k = sqrt(min(1, abs(B))); if (k < .05) return; faded(g, a, () => { ring(g, x, y, r * k, MAG, max(1.2, r * .17)); if (B > 0) pen.dot(g, x, y, r * .3 * k, MAG); else for (const d of [-1, 1]) pen.line(g, [[x - r * .6 * k, y - d * r * .6 * k], [x + r * .6 * k, y + d * r * .6 * k]], MAG, max(1.2, r * .17)); }); };
  const field = (g, x0, x1, y0, y1, gap, B, r, a) => { const e = min(gap * .42, (y1 - y0) * .14); y0 += e; y1 -= e; const nx = max(1, round((x1 - x0) / gap)), ny = max(1, round((y1 - y0) / gap)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) into(g, mix(x0, x1, (i + .5) / nx), mix(y0, y1, (j + .5) / ny), r, B, a); };
  const body = (g, x0, x1, cy, hw, small) => { const e = small ? 8 : 15, s = g.createLinearGradient(0, cy - hw, 0, cy + hw); s.addColorStop(0, '#d5dcec'); s.addColorStop(.5, '#eef1f8'); s.addColorStop(1, '#cfd7e8'); g.fillStyle = s; g.fillRect(x0, cy - hw, x1 - x0, hw * 2); g.strokeStyle = '#8492b4'; g.lineWidth = small ? 1.4 : 2.2; g.strokeRect(x0, cy - hw, x1 - x0, hw * 2); for (const x of [x0 - e, x1]) { pen.fade(g, x, cy - hw - 1, e, hw * 2 + 2, '#ecd08a', '#c99b3c'); } };
  /* 띠 속을 흐르는 것. ph 는 오른쪽으로 간 거리(px), s 는 아래로 쏠린 몫(−1~1) */
  const run = (g, o) => { const {x0, x1, cy, hw, ph, q, n, er, k = .3} = o, s = o.s || 0, D = x1 - x0; for (let i = 0; i < n; i++) { const a = o.al ? o.al(i) : 1, u = (((i + .5) / n * D + ph) % D + D) % D, y = ((i * .618 + .3) % 1) * 1.4 - .7 + s * k, e = min(1, (1 - (abs(y) - .7) / .1)) * min(1, u / er, (D - u) / er); if (a * e > .01) faded(g, a * e, () => carrier(g, q, x0 + u, cy + y * hw, er)); } };
  /* 가장자리에 쌓인 것. q 가 아래쪽(s>0), 반대 부호가 위쪽 */
  const edges = (g, o) => { const {x0, x1, cy, hw, q, s, n = 10, er} = o, D = x1 - x0; for (let i = 0; i < n; i++) { const a = clamp(abs(s) * n - (i * 3 % n === 0 && i ? n - 1 : (i * 7) % n), 0, 1), x = x0 + D * (i + .5) / n; if (a > .01) faded(g, a, () => { const d = s > 0 ? 1 : -1; (q < 0 ? el : pos)(g, x, cy + d * (hw - er - 1), er); (q < 0 ? pos : el)(g, x, cy - d * (hw - er - 1), er); }); } };
  /* 가운데가 0인 전압계 */
  const gauge = (g, x, y, r, v, top, o = {}) => { const {small} = o, A = u => -PI / 2 + u * 1.05; pen.dot(g, x, y, r * 1.1, '#46525f'); pen.dot(g, x, y, r, '#fff'); for (let i = -4; i <= 4; i++) { const a = A(i / 4); pen.line(g, [[x + r * .74 * cos(a), y + r * .74 * sin(a)], [x + r * .9 * cos(a), y + r * .9 * sin(a)]], '#5f6c78', i % 4 ? 1.2 : 2.2); } if (o.aim != null) { const a = A(o.aim / top); pen.area(g, [[x + r * .96 * cos(a), y + r * .96 * sin(a)], [x + r * 1.3 * cos(a - .11), y + r * 1.3 * sin(a - .11)], [x + r * 1.3 * cos(a + .11), y + r * 1.3 * sin(a + .11)]], C.red); }
    if (o.hide) pen.text(g, '?', x, y - r * .06, r * 1.05, {halo: 0, c: HV, w: 700}); else { const a = A(clamp(v / top, -1.12, 1.12)); pen.line(g, [[x - r * .16 * cos(a), y - r * .16 * sin(a)], [x + r * .8 * cos(a), y + r * .8 * sin(a)]], C.red, max(2, r * .07)); pen.dot(g, x, y, r * .1, C.ink); } pen.text(g, o.hide ? 'mV' : o.text || `${num(round(v) || 0)} mV`, x, y + r * .53, max(13, r * .28), {halo: 0, c: o.hide ? C.soft : HV, w: 700}); };
  const leads = (g, xt, ya, yb, gx, gy, r, gap, small) => { const w = small ? 2 : 3.2, R = '#c8402f', K = '#3a4650'; pen.line(g, [[xt, ya], [xt, ya - gap], [gx, ya - gap], [gx, gy - r]], R, w); pen.line(g, [[xt, yb], [xt, yb + gap], [gx, yb + gap], [gx, gy + r]], K, w); pen.dot(g, xt, ya, small ? 3.4 : 5.4, R); pen.dot(g, xt, yb, small ? 3.4 : 5.4, K); };
  const amp = (g, x, y, small, t, d = 1, w) => { const L = small ? 30 : 54; pen.arrow(g, d > 0 ? x : x + L, y, d > 0 ? x + L : x, y, CUR, small ? 3.4 : 6); pen.chip(g, t, x + L + (small ? 7 : 14), y, small ? 13 : 16, {al: 'left', c: CUR, W: w}); };
  const sp = m => (m.small ? 30 : 56) / 25;   // 1 m/s 를 화면의 px/s 로
  const note = (g, m, t, side) => { const {A, small, w, h} = m; pen.text(g, t, side ? w - (small ? 8 : 22) : A.x0 + (small ? 8 : 20), h - (small ? 11 : 20), small ? 13 : 14, {al: side ? 'right' : 'left', c: C.soft}); };
  /* 띠 하나와 전압계의 자리 */
  const lay = m => { const {A, small, w, h} = m, W = w - A.x0, H = h - A.y0; return {x0: A.x0 + W * (small ? .05 : .07), x1: A.x0 + W * (small ? .69 : .69), cy: A.y0 + H * .46, hw: H * (small ? .2 : .2), gx: A.x0 + W * (small ? .86 : .855), r: small ? 34 : 64, er: small ? 5.6 : 9.6, gap: small ? 13 : 24, W, H}; };

  /* ══ 1. 옆으로 쌓이는 전하 ══ */
  const V1 = s => M.volt(s.I, s.B, s.t), S1 = s => M.speed(s.I, s.t), E1 = s => M.side(S1(s), s.B);

  /* 자석을 띠 밑으로 밀어 넣기 */
  const slideK = [[0, 0], [1, 0], [2.6, 1], [6.8, 1], [8.2, 0]], slideS = lag(t => key(t, slideK) ** 3, 8.2, .5);
  const under = (g, w, h, m) => {
    const {A, small, ui} = m, on = ui.under > 1, L = lay(m), {x0, x1, cy, hw, gx, r, er, gap} = L, t = still ? 5 : m.t, k = key(t, slideK), s = on ? slideS(t) : 0; room(g, w, h);
    const mh = hw * 2.4, my = mix(h + 10, cy - hw * 1.09, k); g.save(); g.shadowColor = 'rgba(40,50,90,.3)'; g.shadowBlur = 12; pen.box(g, x0 - (small ? 4 : 8), my, x1 - x0 + (small ? 8 : 16), mh, small ? 8 : 14, '#d9584a'); g.restore(); for (const f of [.2, .5]) pen.text(g, 'N', mix(x0, x1, f), my + mh - hw * .16, small ? 13 : 20, {halo: 0, c: '#fff', w: 700}); body(g, x0, x1, cy, hw, small); field(g, x0, x1, cy - hw, cy + hw, small ? 30 : 54, k ** 3, small ? 7 : 12); run(g, {x0, x1, cy, hw, ph: -(still ? 0 : m.t) * 25 * sp(m), q: -1, s, n: 20, er}); if (on) edges(g, {x0, x1, cy, hw, q: -1, s, er, n: 9});
    leads(g, mix(x0, x1, .86), cy - hw, cy + hw, gx, cy, r * 1.1, gap * (small ? 1.2 : 1.25), small); gauge(g, gx, cy, r, 40 * s, 100, {small, hide: !on}); amp(g, x0, cy - hw - gap * 1.25, small, '전류 10 mA', 1, w); veil(g, A.x0, h);
  };
  /* 휘어짐: 자기장이 켜진 뒤 전자의 길 */
  const bend = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, x0 = A.x0 + W * .05, x1 = A.x0 + W * .95, cy = A.y0 + H * .46, hw = H * .28, T = 8, t = still ? 4.2 : m.t % T, S = u => M.pile(u - 1.3, 1.5), s = S(t), on = ease((t - 1) / .5), fd = still ? 1 : min(1, t * 4, (T - t) * 3), er = small ? 6 : 10.4, D = x1 - x0, vp = D * .8 / 7, px = small ? 13 : 16; room(g, w, h); body(g, x0, x1, cy, hw, small); field(g, x0, x1, cy - hw, cy + hw, small ? 32 : 60, on, small ? 7 : 13);
    faded(g, fd, () => { run(g, {x0, x1, cy, hw, ph: -t * vp, q: -1, s, n: 22, er, k: .42}); edges(g, {x0, x1, cy, hw, q: -1, s, er, n: 12}); const P = [], at = u => [x1 - D * .08 - vp * u, cy + hw * (-.42 + .78 * S(u))]; for (let u = 0; u <= t; u += .08) P.push(at(u)); P.push(at(t)); pen.line(g, P, '#e0a400', small ? 2 : 3.2, [6, 4]); const [x, y] = at(t); if (on > .05) faded(g, on, () => pen.arrow(g, x, y + er, x, y + er + (small ? 24 : 44), MAG, small ? 3.4 : 6)); el(g, x, y, er * 1.15, 1); });
    amp(g, x0, cy - hw - (small ? 13 : 24), small, '전류', 1, w); const y = cy + hw + (small ? 17 : 32); pen.chip(g, small ? '⊙ 이쪽으로 나오는 자기장' : '⊙ 이쪽으로 나오는 자기장', x0, y, px, {al: 'left', c: MAGT, W: w}); pen.chip(g, '아래로 미는 힘', x1, y, px, {al: 'right', c: MAGT, W: w}); note(g, m, small ? '쏠림은 아주 크게 부풀렸어요' : '옆으로 쏠리는 것은 아주 크게 부풀려 그렸어요'); veil(g, A.x0, h);
  };
  /* 비김 */
  const even = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, x0 = A.x0 + W * .05, x1 = A.x0 + W * (small ? .57 : .6), cy = A.y0 + H * .46, hw = H * .25, T = 8.6, t = still ? 7 : m.t % T, s = M.pile(t - .7, 1.15), fd = still ? 1 : min(1, t * 4, (T - t) * 3), er = small ? 5.8 : 10, px = small ? 13 : 17; room(g, w, h); body(g, x0, x1, cy, hw, small); field(g, x0, x1, cy - hw, cy + hw, small ? 30 : 56, 1, small ? 7 : 12);
    faded(g, fd, () => { run(g, {x0, x1, cy, hw, ph: -t * 25 * sp(m), q: -1, s, n: 15, er}); edges(g, {x0, x1, cy, hw, q: -1, s, er, n: 9}); }); amp(g, x0, cy - hw - (small ? 13 : 24), small, '전류', 1, w);
    const X = A.x0 + W * (small ? .62 : .655), cw = w - X - (small ? 6 : 20), y0 = A.y0 + (small ? 4 : 16), ch = H - (small ? 12 : 40), cx = X + cw * (small ? .3 : .32), ce = y0 + ch * .53, R = small ? 13 : 24, Lm = ch * .25; card(g, X, y0, cw, ch); pen.text(g, small ? '전자가 받는 힘' : '전자 하나가 받는 힘', X + cw / 2, y0 + (small ? 14 : 24), px, {halo: 0, w: 600}); pen.arrow(g, cx, ce + R, cx, ce + R + Lm, MAG, small ? 5 : 9); faded(g, fd, () => { if (s > .04) pen.arrow(g, cx, ce - R, cx, ce - R - Lm * s, EF, small ? 5 : 9); }); el(g, cx, ce, R); const tx = cx + (small ? 15 : 30); pen.text(g, small ? '자기력' : '자기력 qvB', tx, ce + R + Lm * .6, px, {al: 'left', halo: 0, c: MAGT, w: 600}); pen.text(g, small ? '전기력' : '전기력 qE', tx, ce - R - Lm * .6, px, {al: 'left', halo: 0, c: EF, w: 600}); const e = clamp((s - .96) / .03, 0, 1) * fd; faded(g, e, () => pen.chip(g, '비겼어요', tx, ce, px, {al: 'left', c: C.ink, W: w})); note(g, m, small ? '쌓인 전하는 부풀려 그렸어요' : '쌓인 전하는 아주 크게 부풀려 그렸어요'); veil(g, A.x0, h);
  };
  /* 폭이 다른 두 띠 */
  const wide2 = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, x0 = A.x0 + W * (small ? .17 : .15), x1 = A.x0 + W * (small ? .66 : .66), er = small ? 5 : 8.6, px = small ? 13 : 17; room(g, w, h);
    [[.2, .105, 4, 25, 10], [.655, .21, 8, 12.5, 5]].forEach(([f, k, mm, v, E], i) => { const cy = A.y0 + H * f, hw = H * k, t = still ? 1 : m.t; body(g, x0, x1, cy, hw, small); field(g, x0, x1, cy - hw, cy + hw, small ? 25 : 43, .8, small ? 5.6 : 10, .4); run(g, {x0, x1, cy, hw, ph: -t * v * sp(m) * 1.15, q: -1, s: 1, n: i ? 22 : 11, er, k: .2}); edges(g, {x0, x1, cy, hw, q: -1, s: 1, er, n: 8}); const xs = x0 - (small ? 15 : 28); pen.span(g, xs, cy - hw, xs, cy + hw, THK, small ? 2 : 3, small ? 4 : 6); pen.chip(g, small ? `${mm}` : `${mm} mm`, xs - (small ? 15 : 12), cy, px, {al: small ? 'center' : 'right', c: THK, W: w}); const X = x1 + (small ? 16 : 32), d = small ? 21 : 34; pen.text(g, `${trim(v, 1)} m/s`, X, cy - d, px, {al: 'left', c: VEL, w: 600}); pen.text(g, `${E} V/m`, X, cy, px, {al: 'left', c: EF, w: 600}); if (!small) pen.text(g, `× ${mm} mm`, X + 74, cy, px, {al: 'left', c: THK, w: 600}); pen.chip(g, '40 mV', X, cy + d + (small ? 1 : 3), px + (small ? 1 : 3), {al: 'left', c: HV, W: w}); });
    note(g, m, small ? '폭의 단위는 mm예요. 둘 다 10 mA' : '두 띠 모두 전류는 10 mA, 두께는 0.5 mm예요'); veil(g, A.x0, h);
  };
  /* 비스듬히 본 판. u 오른쪽, v 앞(0)에서 뒤(1), z 위 */
  const slab = (g, m, o) => {
    const {A, small, w, h} = m, W = w - A.x0, H = h - A.y0, x0 = A.x0 + W * (small ? .05 : .06), D = W * (small ? .52 : .52), dx = W * .13, dy = H * (small ? .25 : .25), yf = A.y0 + H * (small ? .76 : .73), th = o.t / 1 * H * (small ? .24 : .24), P = (u, v, z = 1) => [x0 + D * u + dx * v, yf - dy * v - th * z], er = small ? 5.2 : 9, gx = A.x0 + W * (small ? .86 : .865), r = small ? 34 : 62, gy = A.y0 + H * (small ? .48 : .52);
    pen.area(g, [P(0, 0, 0), P(1, 0, 0), P(1, 0), P(0, 0)], '#b9c4dc'); pen.area(g, [P(1, 0, 0), P(1, 1, 0), P(1, 1), P(1, 0)], '#c99b3c'); pen.area(g, [P(0, 0), P(1, 0), P(1, 1), P(0, 1)], '#e6ebf5'); pen.line(g, [P(0, 0), P(1, 0), P(1, 1), P(0, 1), P(0, 0), P(0, 0, 0), P(1, 0, 0), P(1, 0)], '#8492b4', small ? 1.3 : 2); pen.line(g, [P(1, 0, 0), P(1, 1, 0), P(1, 1)], '#8a6a22', small ? 1.3 : 2); for (const u of [0, 1]) pen.line(g, [P(u, 0), P(u, 1)], '#c99b3c', small ? 4 : 7);
    const ya = min(P(0, 1)[1] - (small ? 12 : 22), gy - r * 1.1 - (small ? 7 : 13)), xb = P(.5, 1)[0], rl = P(.84, 1), bl = P(.84, 0), wl = small ? 2 : 3.2; pen.line(g, [rl, [rl[0], ya], [gx, ya], [gx, gy - r]], '#c8402f', wl); pen.dot(g, ...rl, small ? 3.4 : 5.4, '#c8402f');
    const N = 18, s = o.s, up = o.B; if (up > .01) for (const u of [.1, .26, .42, .58, .74]) { const p = P(u, 1), l = (small ? 34 : 64) * up; pen.arrow(g, p[0], p[1] - 2, p[0], p[1] - 2 - l, MAG, small ? 2.8 : 4.6); }
    for (let i = 0; i < N; i++) { const a = clamp(o.t * N - ((i * 5) % N), 0, 1), u = ((((i + .5) / N - o.ph / D) % 1) + 1) % 1, v = .2 + .6 * ((i * .618 + .3) % 1); faded(g, a * min(1, u / .03, (1 - u) / .03), () => el(g, ...P(u, v), er)); } const n = 10; for (let i = 0; i < n; i++) { const a = clamp(s * n - (i * 7) % n, 0, 1), u = (i + .5) / n * .96 + .02; faded(g, a, () => { const p = P(u, .05), q = P(u, .95); pos(g, q[0], q[1] + 1, er * .86); el(g, p[0], p[1] - 1, er * .86); }); }
    const yb = max(yf + (small ? 12 : 22), gy + r * 1.1 + (small ? 7 : 13)); pen.line(g, [[bl[0], bl[1]], [bl[0], yb], [gx, yb], [gx, gy + r]], '#3a4650', wl); pen.dot(g, ...bl, small ? 3.4 : 5.4, '#3a4650'); return {P, yf, x0, D, gx, gy, r, er, th, ya, yb, px: small ? 13 : 16};
  };
  const thinK = [[0, .5], [1.4, .5], [3.2, .1], [6.6, .1], [8.2, .5]], thinP = sum(t => .5 / key(t, thinK), 8.2);
  const thin = (g, w, h, m) => {
    const {A, small} = m, t = still ? 5 : m.t, d = key(t, thinK), v = M.speed(10, d), V = M.volt(10, .4, d); room(g, w, h); const L = slab(g, m, {t: d, B: .4, s: V / 200, ph: still ? 0 : thinP(t) * 25 * sp(m) * .7}); gauge(g, L.gx, L.gy, L.r, V, 250, {small}); pen.chip(g, `두께 ${num(d, d < .2 && d > .101 ? 2 : 1)} mm`, L.x0, L.yf + (small ? 17 : 32), L.px, {al: 'left', c: THK, W: w}); const ax = L.x0 + L.D * .78, al = (small ? 11 : 20) * v / 25; pen.arrow(g, ax, L.yf + (small ? 38 : 66), ax - al, L.yf + (small ? 38 : 66), VEL, small ? 3.4 : 6); pen.chip(g, `${num(v)} m/s`, ax + (small ? 7 : 14), L.yf + (small ? 38 : 66), L.px, {al: 'left', c: VEL, W: w}); pen.chip(g, '자기장 0.4 T', L.x0 + (small ? 2 : 0), A.y0 + (small ? 14 : 30), L.px, {al: 'left', c: MAGT, W: w}); veil(g, A.x0, h);
  };
  /* 자기장에 비례 */
  const line1 = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, T = 8, t = still ? 2 : m.t, k = sin(t * TAU / T), x0 = A.x0 + W * .05, x1 = A.x0 + W * (small ? .47 : .5), cy = A.y0 + H * .46, hw = H * .22, er = small ? 5.6 : 9.4, px = small ? 13 : 16; room(g, w, h); body(g, x0, x1, cy, hw, small); field(g, x0, x1, cy - hw, cy + hw, small ? 29 : 54, k, small ? 7.6 : 13); run(g, {x0, x1, cy, hw, ph: -(still ? 0 : m.t) * 25 * sp(m), q: -1, s: k, n: 13, er}); edges(g, {x0, x1, cy, hw, q: -1, s: k, er, n: 8}); amp(g, x0, cy - hw - (small ? 13 : 24), small, '10 mA', 1, w); pen.chip(g, `자기장 ${num(.4 * k, 1).replace('-', '−')} T`, x0, cy + hw + (small ? 17 : 32), px, {al: 'left', c: MAGT, W: w});
    const X = A.x0 + W * (small ? .52 : .55), cw = w - X - (small ? 6 : 20), y0 = A.y0 + (small ? 4 : 16), ch = H - (small ? 12 : 40), ox = X + cw / 2, oy = y0 + ch / 2, sx = cw * .36, sy = ch * .33; card(g, X, y0, cw, ch); pen.line(g, [[X + cw * .06, oy], [X + cw * .94, oy]], GREY, 1.8); pen.line(g, [[ox, y0 + ch * .07], [ox, y0 + ch * .93]], GREY, 1.8); for (const d of [-1, 1]) { pen.line(g, [[ox + d * sx, oy - 4], [ox + d * sx, oy + 4]], GREY, 1.8); pen.line(g, [[ox - 4, oy - d * sy], [ox + 4, oy - d * sy]], GREY, 1.8); pen.text(g, d > 0 ? '0.4' : '−0.4', ox + d * sx, oy + (small ? 13 : 21), px, {halo: 0, c: MAGT}); pen.text(g, d > 0 ? '40' : '−40', ox - d * (small ? 8 : 13), oy - d * sy, px, {al: d > 0 ? 'right' : 'left', halo: 0, c: HV}); } pen.text(g, '전압 (mV)', ox + (small ? 7 : 12), y0 + (small ? 13 : 22), px, {al: 'left', halo: 0, c: HV, w: 600}); pen.text(g, small ? 'T' : '자기장 (T)', X + cw - (small ? 8 : 14), oy - (small ? 11 : 18), px, {al: 'right', halo: 0, c: MAGT, w: 600}); pen.line(g, [[ox - sx, oy + sy], [ox + sx, oy - sy]], 'rgba(29,111,128,.3)', small ? 2.4 : 4); pen.line(g, [[ox, oy], [ox + sx * k, oy - sy * k]], HV, small ? 3 : 5); pen.dot(g, ox + sx * k, oy - sy * k, small ? 5 : 9, HV); veil(g, A.x0, h);
  };
  /* 바꿔 보기와 두 문제가 함께 쓰는 판 */
  const free1 = (g, w, h, m) => {
    const {A, small, s, ui} = m, q = ui.q1, a = ui.aim, on = q > 1 && !still ? key(m.t, [[0, 0], [.8, 0], [2.4, 1], [7, 1], [8.4, 0]]) : 1, go = a && (ui.wait === 0 || a > 1), k = a ? (go ? (still ? 1 : ease(m.t / 1.6)) : 0) : on, B = s.B * k, V = M.volt(s.I, B, s.t), v = S1(s), e = .016; if (!still) { const dt = clamp(m.t - (m.mem.pt ?? m.t), 0, .05); m.mem.ph = (m.mem.ph || 0) + dt * min(v, 125) * sp(m) * .8; m.mem.pt = m.t; } room(g, w, h); const top = a || q ? 200 : [50, 100, 200, 500].find(x => V <= x * 1.001) || 1000;
    const L = slab(g, m, {t: s.t, B, s: clamp(V / 200, 0, 1) ** .6, ph: still ? 0 : m.mem.ph || 0}); gauge(g, L.gx, L.gy, L.r, V, top, {small, hide: q === 1 || (a && !go), aim: a ? 90 : null}); if (!a && !q) { pen.text(g, `${top}`, L.gx + L.r * .62, L.gy + L.r * .07, 13, {halo: 0, c: C.soft}); }
    const px = L.px, y1 = L.yf + (small ? 17 : 32); pen.chip(g, `두께 ${trim(s.t, 1)} mm`, L.x0, y1, px, {al: 'left', c: THK, W: w}); const y2 = L.yf + (small ? 41 : 68); pen.chip(g, `전류 ${num(s.I)} mA`, L.x0, y2, px, {al: 'left', c: CUR, W: w}); pen.chip(g, a && !go ? '자기장을 켜기 전' : `자기장 ${trim(B, 1)} T`, L.x0 + (small ? 2 : 0), A.y0 + (small ? 14 : 30), px, {al: 'left', c: MAGT, W: w}); if (!q) pen.chip(g, `전자 ${trim(v, 1)} m/s`, L.x0 + (small ? 96 : 142), y2, px, {al: 'left', c: VEL, W: w}); veil(g, A.x0, h);
  };
  /* 전류와 자기장을 뒤집기 */
  const flip = (g, w, h, m) => {
    const {A, small, ui} = m, on = ui.flip > 1, L = lay(m), {x0, x1, cy, hw, gx, r, er, gap} = L, T = 9.5, t = still ? 8 : m.t % T, a = on ? 1 - 2 * ease((t - 1.5) / .7) + 2 * ease((t - T + .5) / .45) : 1, b = on ? 1 - 2 * ease((t - 4.8) / .7) + 2 * ease((t - T + .5) / .45) : 1, k = a * b, px = small ? 13 : 16; if (!still) { const dt = clamp(m.t - (m.mem.pt ?? m.t), 0, .05); m.mem.ph = (m.mem.ph || 0) - dt * a * 25 * sp(m); m.mem.pt = m.t; } room(g, w, h); body(g, x0, x1, cy, hw, small); field(g, x0, x1, cy - hw, cy + hw, small ? 30 : 54, b, small ? 7 : 12); run(g, {x0, x1, cy, hw, ph: m.mem.ph || 0, q: -1, s: k, n: 18, er}); edges(g, {x0, x1, cy, hw, q: -1, s: k, er, n: 9}); leads(g, mix(x0, x1, .86), cy - hw, cy + hw, gx, cy, r * 1.1, gap, small); gauge(g, gx, cy, r, 40 * k, 100, {small}); amp(g, x0, cy - hw - gap, small, '전류', a >= 0 ? 1 : -1, w);
    const s = !on ? '처음' : a > .9 && b > .9 ? '처음' : b > .9 ? '전류만 거꾸로' : '둘 다 거꾸로'; pen.chip(g, s, x0, cy + hw + gap * (small ? 1.4 : 1.4), px + (small ? 0 : 1), {al: 'left', c: C.ink, W: w}); veil(g, A.x0, h);
  };
  /* 띠를 기울이기: 전류가 이쪽으로 나오는 방향에서 본 단면 */
  const lean = (g, w, h, m) => {
    const {A, small, ui} = m, on = ui.lean > 1, W = w - A.x0, H = h - A.y0, cx = A.x0 + W * .36, cy = A.y0 + H * .47, hl = H * .32, th = small ? 17 : 30, t = still ? 5 : m.t, d = key(t, [[0, 0], [1.2, 0], [3.2, 60], [7, 60], [8.6, 0]]), a = d * PI / 180, px = small ? 13 : 16, er = small ? 5.4 : 9, V = M.tilt(40, d); room(g, w, h);
    for (let i = 0; i < 6; i++) { const x = cx + (i - 2.5) * (small ? 42 : 82); faded(g, .34, () => pen.arrow(g, x, A.y0 + H * .84, x, A.y0 + H * .05, MAG, small ? 3 : 5)); } pen.chip(g, '자기장', cx + 2.5 * (small ? 42 : 82), A.y0 + H * .91, px, {c: MAGT, W: w});
    const ux = cos(a), uy = sin(a), P = (p, q) => [cx + ux * p + uy * q, cy + uy * p - ux * q]; pen.area(g, [P(-hl, -th / 2), P(hl, -th / 2), P(hl, th / 2), P(-hl, th / 2)], '#dbe2f0'); pen.line(g, [P(-hl, -th / 2), P(hl, -th / 2), P(hl, th / 2), P(-hl, th / 2), P(-hl, -th / 2)], '#8492b4', small ? 1.5 : 2.4); const Ln = H * .36, n = 3; if (on) { const c = cos(a), q = P(0, Ln * c); pen.line(g, [[cx, cy - Ln], q], '#8b97a2', small ? 1.4 : 2.2, [4, 4]); pen.arrow(g, cx, cy, cx, cy - Ln, MAG, small ? 4 : 7); pen.arrow(g, ...P(0, th / 2), ...q, MAGT, small ? 4 : 7); }
    for (let i = 0; i < n; i++) { const al = on ? clamp(V / 40 * n - i, 0, 1) : 0; faded(g, al, () => { const o = i * er * 2.3; pos(g, ...P(hl - er - 3 - o, 0), er); el(g, ...P(-hl + er + 3 + o, 0), er); }); } const c0 = P(0, 0); pen.dot(g, ...c0, small ? 7 : 12, '#fff'); ring(g, ...c0, small ? 7 : 12, CUR, small ? 2 : 3.2); pen.dot(g, ...c0, small ? 2.4 : 4, CUR);
    const gx = A.x0 + W * .855, r = small ? 34 : 64; gauge(g, gx, cy, r, V, 100, {small, hide: !on}); pen.chip(g, `기울기 ${num(d)}°`, gx, A.y0 + H * (small ? .1 : .12), px, {c: THK, W: w}); note(g, m, small ? '파란 ⊙는 이쪽으로 오는 전류' : '파란 ⊙는 이쪽으로 흘러나오는 전류예요'); veil(g, A.x0, h);
  };

  const hall = {
    k: '홀 전압', nick: '옆으로 쌓이는 전하',
    s: {I: 10, t: .5, B: .4}, b: {I: 10, t: .5, B: .4}, act: 'B', cols: '1.05fr 1fr 1fr 1fr',
    n: {
      I: {i: 1, at: [0, 0], n: '전류 I', u: 'mA', min: 2, max: 20, step: 2, x0: 0, c: CUR},
      t: {i: 1, at: [0, 1], n: '두께 t', u: 'mm', d: 1, fmt: v => trim(v, 1), min: .1, max: 1, step: .1, x0: .1, c: THK},
      B: {i: 1, at: [1, 1], n: '자기장 B', u: 'T', d: 1, fmt: v => trim(v, 1), min: 0, max: 1, step: .1, x0: 0, c: MAG, t: MAGT},
      v: {at: [1, 0], n: '전자의 속력 v', u: 'm/s', d: 1, fmt: v => trim(v, 1), c: VEL, f: S1, e: s => `I ÷ (nq × 4 mm × ${tint(THK, trim(s.t, 1) + ' mm')})`},
      E: {at: [2, .5], n: '옆 전기장 E', u: 'V/m', d: 1, fmt: v => trim(v, 1), c: EF, f: E1, e: s => `${tint(VEL, trim(S1(s), 1) + ' m/s')} × ${tint(MAGT, trim(s.B, 1) + ' T')}`},
      V: {at: [3, .5], n: '홀 전압 V', u: 'mV', d: 0, c: HV, f: V1, e: s => `${tint(EF, trim(E1(s), 1) + ' V/m')} × 4 mm`},
    },
    l: [['I', 'v'], ['t', 'v', '얇을수록 빠르게'], ['v', 'E'], ['B', 'E'], ['E', 'V']],
    enter(m) { m.mem.own = 0; m.mem.pt = undefined; },
    touch(m) { m.mem.own = 1; if (m.ui.aim) m.ui.wait = 1; },
    steps: [
      {
        k: '예상', h: '전류가 흐르는 띠 밑에<br>자석을 밀어 넣으면?', p: '납작한 반도체 띠에 오른쪽으로 전류가 흘러요. 전압계는 전류를 가로지르는 두 옆면에 이었어요. 지금은 0 mV예요.',
        s: {I: 10, t: .5, B: .4}, b: {I: 10, t: .5, B: .4}, show: [], lit: [], fix: 1, ui: {under: 1}, ask: ['0 mV 그대로다', '전압이 생긴다', '전류가 끊긴다'],
        a: {h: '옆면 사이에<br>전압이 생겨요', show: ['V'], ui: {under: 2}, p: ['전압계가 전류의 방향이 아니라 옆으로 이어져 있는데도 바늘이 움직여요.', '맞아요. 1879년 에드윈 홀이 금박에서 처음 찾아낸 <b>홀 효과</b>예요.', '전류는 그대로 흘러요. 그런데 옆면 사이에 없던 전압이 생겨요.']},
        go: '이 전압은 어디서 올까요?',
      },
      {
        k: '휘어짐', h: '자기장이 달리는 전자를<br>한쪽 옆으로 밀어요', p: '전자는 전류와 반대인 왼쪽으로 달려요. 이쪽으로 나오는 자기장 속에서는 아래쪽으로 힘을 받아요. 옆은 막혀 있으니 아래 가장자리에 쌓이고, 위 가장자리에는 그만큼 +가 남아요.',
        s: {I: 10, t: .5, B: .4}, show: ['v'], lit: ['B', 'v'], fix: 1, ui: {bend: 1},
      },
      {
        k: '비김', h: '쌓인 전하가 되밀어<br>두 힘이 비기면 멈춰요', p: '쌓인 −전하는 뒤따라오는 전자를 위로 밀어내요. 이 힘이 자기력과 같아지면 더 쌓이지 않고 전자는 다시 곧게 가요. qE = qvB이니 <b>E = vB</b>예요.',
        s: {I: 10, t: .5, B: .4}, show: ['v', 'E'], lit: ['B', 'v', 'E'], fix: 1, ui: {even: 1},
      },
      {
        k: '폭', h: '폭이 2배여도<br>홀 전압은 그대로예요', p: '전압은 옆 전기장에 폭을 곱한 값이에요. 폭이 2배면 같은 전류를 나르는 전자가 절반의 빠르기로 가서 전기장도 절반이에요. 둘이 꼭 지워져요.',
        s: {I: 10, t: .5, B: .4}, show: ['v', 'E', 'V'], lit: ['v', 'E', 'V'], fix: 1, ui: {wide: 1},
      },
      {
        k: '두께', h: '얇게 만들수록<br>홀 전압이 커져요', p: '두께가 5분의 1이면 전자는 5배 빨리 달려야 같은 전류를 날라요. 빠를수록 세게 밀리니 전압도 5배예요. 그래서 홀 센서는 아주 얇은 막으로 만들어요.',
        s: {I: 10, t: .1, B: .4}, b: {I: 10, t: .5, B: .4}, act: 't', show: ['v', 'E', 'V'], lit: ['t', 'v', 'E', 'V'], fix: 1, ui: {thin: 1},
      },
      {
        k: '합치기', h: '전압을 읽으면<br>자기장을 알 수 있어요', p: '25 m/s × 0.4 T = 10 V/m, 여기에 폭 4 mm를 곱하면 40 mV예요. 자기장에 꼭 비례하고 방향이 뒤집히면 부호도 뒤집혀요. 전압은 위쪽이 높을 때를 +로 적어요. <b>V = IB / (nqt)</b>',
        s: {I: 10, t: .5, B: .4}, fix: 1, ui: {line: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `두 옆면 사이는<br>${num(V1(s))} mV예요`, p: '전류와 두께, 자기장을 바꿔 보세요. 전자의 빠르기와 쌓이는 전하가 어떻게 달라지나요? <b>V = IB / (nqt)</b>',
        s: {I: 16, t: .4, B: .6}, b: {I: 10, t: .5, B: .4}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '이 띠의 홀 전압은<br>얼마일까요?', p: '두께 0.2 mm, 폭 4 mm인 띠에 8 mA를 흘리고 0.5 T의 자기장을 수직으로 걸었어요. 이 반도체의 nq는 200 C/m³예요.',
            s: {I: 8, t: .2, B: .5}, b: {I: 8, t: .2, B: .5}, show: [], lit: ['I', 't', 'B'], keep: 1, fix: 1, ui: {free: 1, q1: 1}, after: {q1: 2}, then: m => { m.t = 0; }, ask: ['5 mV', '20 mV', '100 mV'], ok: 2,
            yes: '맞았어요. 100 mV예요', yp: 'V = IB/(nqt) = 0.008 × 0.5 ÷ (200 × 0.0002) = 0.1 V예요. 폭 4 mm는 쓰지 않아요.',
            why: ['두께가 들어갈 자리에 폭을 넣은 값이에요.', '폭과 두께 가운데 지워지는 것은 하나예요. 어느 쪽이 남았는지 보고 다시 셈해 보세요.', ''],
          },
          {
            h: '바늘이 붉은 표시에<br>오게 하려면 몇 T일까요?', p: '같은 반도체로 만든 두께 0.4 mm인 띠에 12 mA가 흘러요. 붉은 표시는 90 mV예요. 자기장을 정하고 켜 보세요.',
            s: {I: 12, t: .4, B: .2}, b: {I: 12, t: .4, B: .2}, show: [], lit: ['B'], keep: 1, fix: ['I', 't'], ui: {free: 1, aim: 1, wait: 1}, btn: '켜기', throw: () => 2, after: {aim: 2, wait: 0},
            ok: ({s}) => abs(s.B - .6) < .01, yes: '맞았어요. 0.6 T예요', yp: '1 T마다 0.012 ÷ (200 × 0.0004) = 0.15 V가 생겨요. 0.09 V가 되려면 0.09 ÷ 0.15 = 0.6 T예요.',
            no: ({s}) => `바늘이 ${num(V1(s))} mV에서 멈췄어요. ${s.B < .6 ? '더 센' : '더 약한'} 자기장이 필요해요.`,
          },
          {
            h: '전류와 자기장을<br>둘 다 뒤집으면?', p: '처음에는 홀 전압이 40 mV였어요. 전지를 거꾸로 잇고 자석도 뒤집어 넣어요.',
            s: {I: 10, t: .5, B: .4}, b: {I: 10, t: .5, B: .4}, show: [], lit: [], keep: 1, fix: 1, ui: {flip: 1}, after: {flip: 2}, then: m => { m.t = 0; }, ask: ['−40 mV가 된다', '0 mV가 된다', '40 mV 그대로다'], ok: 2,
            yes: '맞았어요. 그대로예요', yp: '전류만 뒤집으면 전자가 위로 밀려 −40 mV가 돼요. 자기장까지 뒤집으면 다시 아래로 밀려 처음으로 돌아와요. V = IB/(nqt)에서 I와 B의 부호가 함께 바뀌니까요.',
            why: ['하나만 뒤집었을 때의 값이에요. 두 번째로 뒤집으면 전자는 어느 쪽으로 밀리나요?', '힘이 지워지는 것이 아니에요. 하나씩 차례로 뒤집어 보세요.', ''],
          },
          {
            h: '띠를 60° 기울이면<br>홀 전압은 얼마일까요?', p: '자기장이 띠에 수직일 때 40 mV였어요. 전류의 방향은 그대로 두고 띠만 옆으로 기울여요.',
            s: {I: 10, t: .5, B: .4}, b: {I: 10, t: .5, B: .4}, show: [], lit: [], keep: 1, fix: 1, ui: {lean: 1}, after: {lean: 2}, then: m => { m.t = 0; }, ask: ['20 mV', '35 mV', '40 mV 그대로'], ok: 0,
            yes: '맞았어요. 20 mV예요', yp: '띠의 두 옆면 쪽으로 미는 것은 띠에 수직인 자기장뿐이에요. 40 × cos 60° = 20 mV예요. 90°로 세우면 0이 돼요.',
            why: ['', 'sin 60°를 곱한 값이에요. 기울이지 않았을 때(0°) 가장 크다는 것을 떠올려 보세요.', '전류와 자기장은 여전히 수직이지만, 밀리는 방향이 옆면 쪽에서 벗어나요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.under) return under(g, w, h, m);
      if (ui.bend) return bend(g, w, h, m);
      if (ui.even) return even(g, w, h, m);
      if (ui.wide) return wide2(g, w, h, m);
      if (ui.thin) return thin(g, w, h, m);
      if (ui.line) return line1(g, w, h, m);
      if (ui.flip) return flip(g, w, h, m);
      if (ui.lean) return lean(g, w, h, m);
      return free1(g, w, h, m);
    },
  };
  /* ══ 2. 나르는 것 ══ 10 mA, 0.4 T, 0.5 mm 로 잰다. 농도의 단위는 10²¹ /m³ */
  const VN = N => M.speed(10, .5, N * 1e21), V2 = s => M.volt(10, .4, .5, s.N * 1e21, s.K ? 1 : -1), mv = v => `${num(round(v) || 0)} mV`, CNT = 44;
  const roll = (m, v) => { if (still) return 0; const dt = clamp(m.t - (m.mem.pt ?? m.t), 0, .05); m.mem.pt = m.t; return m.mem.ph = (m.mem.ph || 0) + dt * v * sp(m); };
  /* 전자 띠와 양공 띠 */
  const bothK = [[0, 0], [.9, 0], [1.6, 1], [7, 1], [8.2, 0]], bothS = lag(t => key(t, bothK), 8.2, .55);
  const both = (g, w, h, m) => {
    const {A, small, ui} = m, on = ui.both > 1, W = w - A.x0, H = h - A.y0, x0 = A.x0 + W * (small ? .05 : .07), x1 = A.x0 + W * (small ? .69 : .69), gx = A.x0 + W * (small ? .86 : .855), r = small ? 30 : 52, er = small ? 5.2 : 9, px = small ? 13 : 16, hw = H * .125, t = still ? 5 : m.t, b = on ? key(t, bothK) : 1, s = on ? bothS(t) : 1, ph = (still ? 0 : m.t) * 25 * sp(m); room(g, w, h);
    [-1, 1].forEach((q, i) => { const cy = A.y0 + H * (i ? .71 : .245), hid = !on && i, S = hid ? 0 : s; body(g, x0, x1, cy, hw, small); field(g, x0, x1, cy - hw, cy + hw, small ? 28 : 50, b, small ? 6 : 11, .34); run(g, {x0, x1, cy, hw, ph: q * ph, q, s: S, n: 14, er, k: .22}); edges(g, {x0, x1, cy, hw, q, s: S, er, n: 8}); leads(g, mix(x0, x1, .88), cy - hw, cy + hw, gx, cy, r * 1.1, small ? 9 : 16, small); gauge(g, gx, cy, r, -q * 50 * S, 100, {small, hide: hid}); const y = cy - hw - (small ? 14 : 23), a = x0 + (small ? 86 : 138), L = small ? 26 : 46; pen.chip(g, q < 0 ? '전자(−)' : '양공(+)', x0, y, px, {al: 'left', c: q < 0 ? NEG : POS, W: w}); pen.arrow(g, q > 0 ? a : a + L, y, q > 0 ? a + L : a, y, VEL, small ? 3.4 : 6); });
    if (!small) pen.text(g, '전류는 둘 다 오른쪽으로 10 mA예요', mix(x0, x1, .88) - 9, A.y0 + H * .71 - hw - 23, 14, {al: 'right', c: CUR}); veil(g, A.x0, h);
  };
  /* 부호와 방향을 차례로 뒤집기 */
  const why = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, T = 10, t = still ? 8 : m.t % T, back = ease((t - T + .6) / .5), q = 1 - 2 * ease((t - 2.5) / .6) + 2 * back, v = 1 - 2 * ease((t - 5.8) / .6) + 2 * back, f = q * v, cx = A.x0 + W * .46, cy = A.y0 + H * .46, R = small ? 21 : 38, Lv = small ? 62 : 128, Lf = small ? 42 : 78, px = small ? 13 : 17, aw = small ? 6 : 11; room(g, w, h);
    field(g, A.x0 + W * .04, A.x0 + W * .96, A.y0 + H * .12, A.y0 + H * .84, small ? 44 : 78, 1, small ? 8 : 15, .3); if (abs(v) > .03) { const d = sign1(v); pen.arrow(g, cx + d * R, cy, cx + d * (R + Lv * abs(v)), cy, VEL, aw); pen.chip(g, '속도', cx + d * (R + Lv * abs(v) + (small ? 8 : 16)), cy, px, {al: d > 0 ? 'left' : 'right', c: VEL, W: w}); } if (abs(f) > .03) { const d = sign1(f), y = cy + d * (R + Lf * abs(f)); pen.arrow(g, cx, cy + d * R, cx, y, MAG, aw); pen.chip(g, '자기력', cx + (small ? 15 : 28), cy + d * (R + Lf * .45), px, {al: 'left', c: MAGT, W: w}); }
    faded(g, clamp(q * 2, 0, 1), () => pos(g, cx, cy, R)); faded(g, clamp(-q * 2, 0, 1), () => el(g, cx, cy, R)); const ix = A.x0 + W * .12, iy = A.y0 + H * (small ? .09 : .09), L = (small ? 30 : 54) * abs(f), d = sign1(f), mid = ix + (small ? 15 : 27); if (abs(f) > .05) pen.arrow(g, mid - d * L / 2, iy, mid + d * L / 2, iy, CUR, small ? 4 : 7); pen.chip(g, '전류', mid + (small ? 26 : 44), iy, px, {al: 'left', c: CUR, W: w});
    const s = t < 2.5 || back > .5 ? '+전하가 오른쪽으로 가요' : t < 5.8 ? '부호만 뒤집으면 힘도 뒤집혀요' : '방향까지 뒤집으면 힘은 다시 아래예요'; pen.chip(g, s, A.x0 + W * .5, h - (small ? 16 : 32), px + (small ? 0 : 1), {c: C.ink, W: w}); veil(g, A.x0, h);
  };
  const sign1 = x => (x < 0 ? -1 : 1);
  /* 처음 보는 조각을 재기 */
  const probe = (g, w, h, m) => {
    const {A, small} = m, L = lay(m), {x0, x1, cy, hw, gx, r, er, gap} = L, T = 9.4, t = still ? 7.4 : m.t % T, half = T / 2, i = t < half ? 0 : 1, u = t % half, q = i ? 1 : -1, y = cy + (1 - ease(u / .8)) * (h + hw * 2 - cy) - ease((u - half + .7) / .7) * (cy + hw * 1.4), on = clamp((u - .8) * 8, 0, 1) * clamp((half - .75 - u) * 8, 0, 1), s = u < half - .75 ? M.pile(u - .9, .4) : 0, see = ease((u - 1.9) / .6), px = small ? 13 : 17; room(g, w, h);
    pen.box(g, x0 - (small ? 13 : 24), cy - hw - (small ? 5 : 9), x1 - x0 + (small ? 26 : 48), hw * 2 + (small ? 10 : 18), small ? 8 : 14, '#dfe5ec'); g.strokeStyle = '#a9b5c0'; g.lineWidth = small ? 1.4 : 2.2; g.stroke(); field(g, x0, x1, cy - hw, cy + hw, small ? 30 : 54, 1, small ? 7 : 12); body(g, x0, x1, y, hw, small); faded(g, 1, () => field(g, x0, x1, y - hw, y + hw, small ? 30 : 54, on, small ? 7 : 12, .34)); faded(g, see * on, () => { run(g, {x0, x1, cy: y, hw, ph: q * (still ? 0 : m.t) * 25 * sp(m), q, s, n: 18, er}); edges(g, {x0, x1, cy: y, hw, q, s, er, n: 9}); }); faded(g, 1 - see * on, () => pen.text(g, '?', (x0 + x1) / 2, y, small ? 34 : 62, {c: DEN, w: 700}));
    leads(g, mix(x0, x1, .86), cy - hw, cy + hw, gx, cy, r * 1.1, gap, small); gauge(g, gx, cy, r, -q * 50 * s, 100, {small}); faded(g, ease((u - 2.3) / .4) * on, () => pen.chip(g, i ? '양공이 나르는 p형' : '전자가 나르는 n형', x0, cy + hw + gap * (small ? 1.5 : 1.5), px, {al: 'left', c: i ? POS : NEG, W: w})); amp(g, x0, cy - hw - gap * (small ? 1.5 : 1.25), small, '전류', 1, w); veil(g, A.x0, h);
  };
  /* 농도와 1/n 곡선 */
  const thinN = [[0, 4], [1.2, 4], [3.6, 1], [7, 1], [8.6, 4]], thinNP = sum(t => 1 / key(t, thinN), 8.6);
  const sparse = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, t = still ? 5 : m.t, N = key(t, thinN), V = 50 / N, x0 = A.x0 + W * .05, x1 = A.x0 + W * (small ? .5 : .52), cy = A.y0 + H * .45, hw = H * .23, er = small ? 5.4 : 9.2, px = small ? 13 : 16; room(g, w, h); body(g, x0, x1, cy, hw, small); field(g, x0, x1, cy - hw, cy + hw, small ? 30 : 56, 1, small ? 7 : 12, .34); run(g, {x0, x1, cy, hw, ph: -(still ? 0 : thinNP(t)) * 31.25 * sp(m), q: -1, s: .8, n: 24, er, al: i => clamp(N * 6 - (i * 7) % 24, 0, 1), k: .2}); edges(g, {x0, x1, cy, hw, q: -1, s: V / 50, er, n: 8}); amp(g, x0, cy - hw - (small ? 13 : 24), small, '10 mA 그대로', 1, w); pen.chip(g, `전자 ${num(31.25 / N)} m/s`, x0, cy + hw + (small ? 17 : 32), px, {al: 'left', c: VEL, W: w});
    const X = A.x0 + W * (small ? .55 : .57), cw = w - X - (small ? 6 : 20), y0 = A.y0 + (small ? 4 : 16), ch = H - (small ? 12 : 40), l = small ? 25 : 44, b = small ? 36 : 58, tp = small ? 27 : 44, PX = n => X + l + (cw - l - (small ? 9 : 18)) * n / 5, PY = v => y0 + ch - b - (ch - b - tp) * v / 60; card(g, X, y0, cw, ch); pen.line(g, [[PX(0), y0 + tp - 6], [PX(0), PY(0)], [PX(5), PY(0)]], GREY, 1.8); for (const v of [25, 50]) { pen.line(g, [[PX(0), PY(v)], [PX(5), PY(v)]], '#eceff3', 1.2); pen.text(g, `${v}`, PX(0) - (small ? 5 : 9), PY(v), px, {al: 'right', halo: 0, c: HV}); } for (const n of [1, 2, 3, 4]) pen.text(g, `${n}`, PX(n), PY(0) + (small ? 10 : 17), px, {halo: 0, c: DEN}); pen.text(g, '전압 (mV)', X + (small ? 7 : 14), y0 + (small ? 13 : 22), px, {al: 'left', halo: 0, c: HV, w: 600}); pen.text(g, small ? '농도(10²¹)' : '농도 (10²¹ /m³)', X + cw - (small ? 7 : 14), y0 + ch - (small ? 10 : 17), px, {al: 'right', halo: 0, c: DEN, w: 600}); const Q = []; for (let n = .84; n <= 5.001; n += .08) Q.push([PX(n), PY(50 / n)]); pen.line(g, Q, 'rgba(29,111,128,.35)', small ? 2.4 : 4); pen.line(g, [[PX(N), PY(0)], [PX(N), PY(V)]], DEN, 1.6, [4, 4]); pen.dot(g, PX(N), PY(V), small ? 5 : 9, HV); veil(g, A.x0, h);
  };
  /* 구리: 10분의 1씩 여덟 번 */
  const copper = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, T = 9, t = still ? 8 : m.t % T, V0 = 50, V1 = M.volt(10, .4, .5, M.CU), dec = log10(V0 / V1), u = clamp((t - .9) / 4.6, 0, 1) * dec, hw = H * .17, cy = A.y0 + H * .27, er = small ? 4.8 : 8.2, px = small ? 13 : 16, xa = [A.x0 + W * .05, A.x0 + W * .53], D = W * .42, fd = still ? 1 : 1 - ease((t - T + .45) / .4); room(g, w, h);
    [0, 1].forEach(i => { const x0 = xa[i], x1 = x0 + D; if (i) { const s = g.createLinearGradient(0, cy - hw, 0, cy + hw); s.addColorStop(0, '#e2ab7e'); s.addColorStop(.5, '#f6dcc3'); s.addColorStop(1, '#d99a68'); g.fillStyle = s; g.fillRect(x0, cy - hw, D, hw * 2); g.strokeStyle = '#a96a3c'; g.lineWidth = small ? 1.4 : 2.2; g.strokeRect(x0, cy - hw, D, hw * 2); const c = er * 2.25, nx = floor((D - 4) / c), ny = floor((hw * 2 - 4) / c); g.save(); g.beginPath(); g.rect(x0, cy - hw, D, hw * 2); g.clip(); for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) el(g, x0 + D * (a + .5) / nx, cy - hw + hw * 2 * (b + .5) / ny, er * .95); g.restore(); } else { body(g, x0, x1, cy, hw, small); run(g, {x0, x1, cy, hw, ph: -(still ? 0 : m.t) * 31.25 * sp(m), q: -1, s: .5, n: 7, er, k: .2}); edges(g, {x0, x1, cy, hw, q: -1, s: 1, er, n: 6}); } pen.chip(g, i ? '구리 띠' : '반도체 띠', x0, cy - hw - (small ? 13 : 23), px, {al: 'left', c: i ? '#a8581f' : DEN, W: w}); pen.text(g, i ? '거의 안 움직여요' : '31 m/s', x1, cy - hw - (small ? 13 : 23), px, {al: 'right', c: VEL, w: 600}); });
    const X0 = A.x0 + W * .07, X1 = A.x0 + W * .95, lx = v => mix(X0, X1, (2 - log10(v)) / 9.3), y = A.y0 + H * .76; pen.line(g, [[X0, y], [X1, y]], GREY, small ? 2 : 3); for (let e = 2; e >= -7; e--) { const x = lx(10 ** e), b = e % 3 === 0; pen.line(g, [[x, y - (b ? 7 : 4)], [x, y + (b ? 7 : 4)]], GREY, b ? 2.2 : 1.4); if (b) pen.text(g, {0: '1 mV', '-3': '1 μV', '-6': '1 nV'}[e], x, y + (small ? 17 : 28), px, {c: '#5b6773', w: 600}); }
    faded(g, fd, () => { const V = V0 / 10 ** u, k = floor(u + 1e-9), P = []; for (let j = 0; j <= k; j++) { const a = lx(V0 / 10 ** j), e = clamp((u - j) / max(.01, min(j + 1, dec) - j), 0, 1), b = lx(V0 / 10 ** min(j + 1, dec)); const L = []; for (let i = 0; i <= 10; i++) { const f = e * i / 10; L.push([mix(a, b, f), y - (small ? 15 : 27) * 4 * f * (1 - f)]); } if (e > .01) pen.line(g, L, 'rgba(29,111,128,.55)', small ? 1.8 : 3); P[0] = L[10]; } pen.dot(g, lx(V0), y, small ? 4.4 : 7, HV); pen.dot(g, ...P[0], small ? 5.6 : 10, HV); pen.chip(g, '50 mV', lx(V0) + (small ? 4 : 0), y - (small ? 32 : 56), px, {c: HV, W: w}); const e = ease((u / dec - .96) / .04); faded(g, e, () => pen.chip(g, '0.6 nV', lx(V1), y - (small ? 32 : 56), px, {c: HV, W: w})); if (u > .4) pen.text(g, `10분의 1씩 ${u > dec - .01 ? '약 8' : min(8, ceil(u))}번`, (X0 + X1) / 2, y - (small ? 32 : 56), px + (small ? 0 : 2), {c: C.ink, w: 600}); }); veil(g, A.x0, h);
  };
  /* 휴대 전화: 길이 방향과 폭 방향의 센서 */
  const cell = (g, cx, cy, l, a, f) => { g.save(); g.translate(cx, cy); g.rotate(a); const b = l * .5; g.save(); g.shadowColor = 'rgba(40,40,60,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 4; pen.box(g, -b / 2, -l / 2, b, l, l * .07, '#2c3440'); g.restore(); pen.box(g, -b / 2 + l * .025, -l / 2 + l * .035, b - l * .05, l * .93, l * .05, '#f4f8fb'); f(l, b); g.restore(); };
  const SA = '#1d6f80', SB = '#8a3f8f';
  const phone = (g, w, h, m) => {
    const {A, small, ui} = m, W = w - A.x0, H = h - A.y0, mag = ui.wallet, on = mag > 1, t = still ? 4 : m.t, cx = A.x0 + W * (small ? .3 : .3), cy = A.y0 + H * .53, l = H * (mag ? .74 : small ? .62 : .68), a = mag ? 0 : still ? .7 : key(t, [[0, 0], [1, 0], [2.6, 50], [4.6, 50], [6.6, -35], [8.4, -35], [9.8, 0]]) * PI / 180, px = small ? 13 : 16, R = l * (mag ? .2 : .34), aw = small ? 4 : 7; room(g, w, h, 0); pen.fade(g, 0, 0, w, h, '#eadcc3', '#d9c5a0'); const kx = !mag ? 0 : still ? 1 : key(t, [[0, 0], [1, 0], [3, 1], [7, 1], [8.6, 0]]);
    if (!mag) for (let i = 0; i < 2; i++) { const x = A.x0 + W * [.03, .57][i]; faded(g, .55, () => pen.arrow(g, x, A.y0 + H * .86, x, A.y0 + H * .2, MAG, small ? 3 : 5)); } pen.chip(g, '북쪽', mag ? cx : A.x0 + W * (small ? .08 : .07), A.y0 + H * (mag ? .07 : .09), px, {c: C.ink, W: w}); cell(g, cx, cy, l, a, () => {});
    if (!mag) { const c = cos(a), s = -sin(a), ax = [sin(a), -cos(a)], bx = [cos(a), sin(a)], E = [cx, cy - R]; pen.line(g, [[cx - ax[0] * l * .4, cy - ax[1] * l * .4], [cx + ax[0] * l * .4, cy + ax[1] * l * .4]], '#cfd8de', small ? 1.4 : 2.2); pen.line(g, [[cx - bx[0] * l * .2, cy - bx[1] * l * .2], [cx + bx[0] * l * .2, cy + bx[1] * l * .2]], '#cfd8de', small ? 1.4 : 2.2); const p = [cx + ax[0] * R * c, cy + ax[1] * R * c], q = [cx + bx[0] * R * s, cy + bx[1] * R * s]; pen.line(g, [p, E, q], '#9aa6b1', small ? 1.3 : 2, [4, 4]); pen.arrow(g, cx, cy, ...p, SA, aw); if (abs(s) > .03) pen.arrow(g, cx, cy, ...q, SB, aw); pen.arrow(g, cx, cy, ...E, MAG, aw); pen.dot(g, cx, cy, small ? 3.4 : 6, C.ink);
      const X = A.x0 + W * (small ? .62 : .64), cw = w - X - (small ? 6 : 20), y0 = A.y0 + (small ? 4 : 16), ch = H - (small ? 12 : 40), ym = y0 + ch * .5, U = ch * .28; card(g, X, y0, cw, ch); pen.text(g, small ? '두 센서의 전압' : '두 홀 센서의 전압', X + cw / 2, y0 + (small ? 14 : 24), px, {halo: 0, c: HV, w: 600}); pen.line(g, [[X + cw * .12, ym], [X + cw * .88, ym]], GREY, 1.8); [[.31, c, SA, '길이 쪽'], [.69, s, SB, '폭 쪽']].forEach(([f, v, k, n]) => { const x = X + cw * f, z = cw * .2; pen.box(g, x - z / 2, ym - U, z, U * 2, 3, 'rgba(226,232,238,.7)'); g.fillStyle = k; g.fillRect(x - z / 2, v > 0 ? ym - U * v : ym, z, U * abs(v)); pen.text(g, n, x, y0 + ch - (small ? 13 : 24), px, {halo: 0, c: k, w: 600}); }); pen.line(g, [[X + cw * .12, ym], [X + cw * .88, ym]], GREY, 1.8); }
    else { const B = 40 * kx ** 3, d = M.heading(30, B) * PI / 180, U = l * .36 / 50, sx = mix(w + (small ? 60 : 120), cx + l * .25 + (small ? 62 : 112), kx), sw = small ? 62 : 112, sh = small ? 40 : 74; ring(g, cx, cy, R * 1.12, '#b9c4cd', small ? 1.6 : 2.6); for (let i = 0; i < 12; i++) { const q = i * TAU / 12; pen.line(g, [[cx + R * 1.0 * cos(q), cy + R * 1.0 * sin(q)], [cx + R * 1.1 * cos(q), cy + R * 1.1 * sin(q)]], '#8b97a2', i % 3 ? 1.2 : 2.2); } if (on) { const X = cx + sin(d) * R * .92, Y = cy - cos(d) * R * .92; pen.arrow(g, 2 * cx - X, 2 * cy - Y, X, Y, C.red, small ? 4 : 7); pen.dot(g, cx, cy, small ? 3 : 5, C.ink); } else pen.text(g, '?', cx, cy, small ? 30 : 50, {halo: 0, c: C.red, w: 700});
      pen.box(g, sx - sw / 2, cy - sh / 2, sw, sh, small ? 6 : 10, '#7a4a35'); pen.box(g, sx - sw / 2, cy - sh * .22, sw * .5, sh * .44, 3, '#3f6fc0'); pen.box(g, sx, cy - sh * .22, sw * .5, sh * .44, 3, '#d9584a'); pen.text(g, 'S', sx - sw * .25, cy + 1, small ? 13 : 20, {halo: 0, c: '#fff', w: 700}); pen.text(g, 'N', sx + sw * .25, cy + 1, small ? 13 : 20, {halo: 0, c: '#fff', w: 700}); if (kx > .6) faded(g, (kx - .6) / .4, () => pen.chip(g, '자석 지갑', sx, cy + sh / 2 + (small ? 16 : 28), px, {c: '#7a4a35', W: w}));
      if (on) { const X = A.x0 + W * (small ? .76 : .79), cw = w - X - (small ? 5 : 16), ox = X + cw * .16, oy = A.y0 + H * (small ? .33 : .33), u = min(cw * .7 / 40, H * .2 / 30); card(g, X, A.y0 + H * .03, cw, H * .34); pen.arrow(g, ox, oy, ox, oy - 30 * u, MAG, small ? 3 : 5); if (B > 2) pen.arrow(g, ox, oy - 30 * u, ox + B * u, oy - 30 * u, '#7a4a35', small ? 3 : 5); pen.arrow(g, ox, oy, ox + B * u, oy - 30 * u, C.red, small ? 3 : 5); if (B > 38) { pen.text(g, '30', ox + (small ? 6 : 10), oy - 19 * u, px - (small ? 0 : 1), {al: 'left', halo: 0, c: MAGT, w: 600}); pen.text(g, '40', ox + 18 * u, oy - 30 * u - (small ? 9 : 15), px - (small ? 0 : 1), {halo: 0, c: '#7a4a35', w: 600}); } pen.chip(g, `북에서 ${num(M.heading(30, B))}°`, X + cw / 2, A.y0 + H * .37 + (small ? 17 : 28), px, {c: C.red, W: w}); } }
    if (!mag) pen.chip(g, '지구 자기장', A.x0 + W * (small ? .15 : .09), A.y0 + H * .93, px, {c: MAGT, W: w}); veil(g, A.x0, h, '234,220,195');
  };
  /* 바꿔 보기, 농도 재기, 표시에 맞추기 */
  const free2 = (g, w, h, m) => {
    const {A, small, s, ui} = m, L = lay(m), {x0, x1, cy, hw, gx, r, er, gap} = L, c = ui.cnt, a = ui.match, go = a && (ui.wait === 0 || a > 1), q = s.K ? 1 : -1, V = c ? 50 : V2(s), y = a && !go ? cy + (h - cy) * .0 : cy, kin = a ? (go ? (still ? 1 : ease(m.t / .9)) : 0) : 1, yy = mix(cy + hw * 2.35 + 4, cy, kin), S = a ? (go ? (still ? 1 : M.pile(m.t - 1, .35)) : 0) : 1, px = small ? 13 : 16, N = c ? 5 : s.N; room(g, w, h);
    const ph = roll(m, q * VN(N)); if (a) { pen.box(g, x0 - (small ? 13 : 24), cy - hw - (small ? 5 : 9), x1 - x0 + (small ? 26 : 48), hw * 2 + (small ? 10 : 18), small ? 8 : 14, '#dfe5ec'); g.strokeStyle = '#a9b5c0'; g.lineWidth = small ? 1.4 : 2.2; g.stroke(); field(g, x0, x1, cy - hw, cy + hw, small ? 30 : 54, 1, small ? 7 : 12); g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); }
    body(g, x0, x1, yy, hw, small); if (!a || S > 0) field(g, x0, x1, yy - hw, yy + hw, small ? 30 : 54, a ? 1 : 1, small ? 7 : 12, .34); const hid = c === 1; if (!hid) { run(g, {x0, x1, cy: yy, hw, ph, q, s: S * .8, n: CNT, er: er * .9, al: i => clamp(N * 4.4 - (i * 7) % CNT, 0, 1), k: .2}); edges(g, {x0, x1, cy: yy, hw, q, s: min(1, (abs(V) / 100) ** .7 * S), er, n: 10}); } else pen.text(g, '?', (x0 + x1) / 2, cy, small ? 40 : 74, {c: DEN, w: 700}); if (a) g.restore();
    if (!a || go) leads(g, mix(x0, x1, .86), cy - hw, cy + hw, gx, cy, r * 1.1, gap, small); gauge(g, gx, cy, r, V * S, 100, {small, hide: a && !go, aim: a ? -25 : null}); const y2 = cy + hw + gap * (small ? 1.5 : 1.45); amp(g, x0, cy - hw - gap * (a ? (small ? 1.5 : 1.25) : 1), small, c ? '8 mA' : '10 mA', 1, w); if (c) { pen.chip(g, c > 1 ? '1 m³에 5 × 10²¹개' : '0.5 T, 두께 0.1 mm', x0, y2, px, {al: 'left', c: c > 1 ? DEN : THK, W: w}); } else if (!a) pen.chip(g, `${s.K ? '양공' : '전자'} ${trim(VN(s.N), 1)} m/s`, x0, y2, px, {al: 'left', c: VEL, W: w}); veil(g, A.x0, h);
  };
  /* 전자와 양공이 똑같이 나를 때 */
  const mixed = (g, w, h, m) => {
    const {A, small, ui} = m, on = ui.mixed > 1, L = lay(m), {x0, x1, cy, hw, gx, r, er, gap} = L, t = still ? 5 : m.t, b = on ? key(t, bothK) : 0, s = on ? bothS(t) : 0, ph = (still ? 0 : m.t) * 25 * sp(m) * .8, px = small ? 13 : 16, D = x1 - x0; room(g, w, h); body(g, x0, x1, cy, hw, small); field(g, x0, x1, cy - hw, cy + hw, small ? 30 : 54, on ? b : 1, small ? 7 : 12, .34); run(g, {x0, x1, cy, hw, ph: -ph, q: -1, s, n: 11, er}); run(g, {x0: x0, x1, cy: cy, hw, ph: ph + D / 22, q: 1, s, n: 11, er}); if (on) for (let i = 0; i < 6; i++) { const u = ((still ? .3 : t * .7) + i * .37) % 1, x = x0 + D * (i + .5) / 6, d = er * (1 + 1.6 * (1 - ease(u * 1.6))), y = cy + hw - er - 1; faded(g, s * (1 - ease((u - .62) / .34)) * min(1, u * 8), () => { el(g, x - d, y, er); pos(g, x + d, y, er); }); }
    leads(g, mix(x0, x1, .86), cy - hw, cy + hw, gx, cy, r * 1.1, gap, small); gauge(g, gx, cy, r, 0, 100, {small, hide: !on}); amp(g, x0, cy - hw - gap, small, '전류', 1, w); const y = cy + hw + gap * (small ? 1.5 : 1.45); pen.chip(g, on ? (small ? '쌓이자마자 서로 지워져요' : '아래쪽에 모인 −와 +가 서로 지워져요') : '전자와 양공이 똑같이', x0, y, px, {al: 'left', c: C.ink, W: w}); veil(g, A.x0, h);
  };

  /* 나르는 것을 바꿀 때의 작은 그래프: 0 위아래로 선 두 막대 */
  const bars = (g, w, h, m) => { if (m.act !== 'K') return false; const z = (h - 20) / 2 + 2, u = (z - 4) / 100, bw = min(30, w * .24); pen.line(g, [[7, z], [w - 8, z]], C.line, 1.6); [0, 1].forEach(K => { const V = V2({K, N: m.s.N}), x = w * (.28 + .44 * K), me = m.s.K === K, H = max(2, abs(V) * u); pen.box(g, x - bw / 2, V > 0 ? z - H : z, bw, H, 2, me ? HV : '#cfd8df'); pen.text(g, K ? '양공' : '전자', x, h - 8, 13, {halo: 0, c: me ? C.ink : C.soft, w: me ? 600 : 400}); }); };

  const who = {
    k: '운반자', nick: '누가 나르나',
    s: {K: 0, N: 1}, b: {K: 0, N: 1}, act: 'N', cols: '1.1fr 1fr 1.1fr',
    n: {
      K: {i: 1, at: [0, 0], n: '나르는 것', opts: ['전자(−)', '양공(+)'], short: ['전자', '양공'], c: '#6a4a86'},
      N: {i: 1, at: [0, 1], n: '농도 n', u: '× 10²¹ /m³', d: 1, fmt: v => trim(v, 1), min: .5, max: 10, step: .5, x0: .5, c: DEN},
      v: {at: [1, 1], n: '가는 속력 v', u: 'm/s', d: 1, fmt: v => trim(v, 1), c: VEL, f: s => VN(s.N), e: s => `I ÷ (${tint(DEN, trim(s.N, 1) + ' × 10²¹')} × q × 폭 × 두께)`},
      V: {at: [2, .5], n: '홀 전압 V', u: 'mV', d: 0, c: HV, f: V2, lo: () => -100, hi: () => 100, pic: bars, e: s => `${tint(VEL, trim(VN(s.N), 1) + ' m/s')} × 0.4 T × 4 mm${s.K ? ', 부호는 −' : ''}`},
    },
    l: [['K', 'V', '부호를 정해요'], ['N', 'v', '드물수록 빠르게'], ['v', 'V']],
    enter(m) { m.mem.own = 0; m.mem.pt = undefined; },
    touch(m) { m.mem.own = 1; if (m.ui.match) m.ui.wait = 1; },
    steps: [
      {
        k: '예상', h: '+전하가 전류를 나르면<br>어느 쪽에 쌓일까요?', p: '위의 띠에서는 전자가 왼쪽으로 달리며 아래에 쌓였어요. 아래 띠에서는 같은 전류를 <b>양공</b>이 오른쪽으로 달리며 날라요. 양공은 전자가 빠진 빈자리인데 +전하처럼 움직여요.',
        s: {K: 0, N: 1}, b: {K: 0, N: 1}, show: [], lit: [], fix: 1, ui: {both: 1}, ask: ['위쪽에 쌓인다', '아래쪽에 쌓인다', '쌓이지 않는다'],
        a: {h: '똑같이 아래쪽에<br>쌓여요', show: [], ui: {both: 2}, p: ['부호가 반대라 반대쪽으로 갈 것 같지요. 그런데 달리는 방향도 반대예요.', '맞아요. 둘 다 아래로 밀려요. 그런데 쌓인 전하의 부호가 달라 바늘은 반대로 가요.', '양공도 자기장 속을 달리니 힘을 받아요. 전자와 똑같이 아래로 밀려요.']},
        go: '왜 같은 쪽일까요?',
      },
      {
        k: '같은 쪽', h: '부호도 방향도 반대라서<br>힘은 같은 쪽이에요', p: '자기력은 전하의 부호를 뒤집어도, 가는 방향을 뒤집어도 뒤집혀요. 같은 전류를 나르는 전자와 양공은 둘 다 반대이니 두 번 뒤집혀 제자리로 와요. 힘의 방향은 전류와 자기장만으로 정해져요.',
        s: {K: 0, N: 1}, show: [], lit: [], fix: 1, ui: {why: 1},
      },
      {
        k: '부호', h: '바늘의 방향을 보면<br>누가 나르는지 알아요', p: '아래에 −가 쌓이면 위쪽의 전압이 높아 바늘이 +로, 아래에 +가 쌓이면 −로 가요. 겉모습이 같은 반도체 조각도 이렇게 n형과 p형으로 가려내요.',
        s: {K: 1, N: 1}, b: {K: 0, N: 1}, act: 'K', show: ['V'], lit: ['K', 'V'], fix: 1, ui: {probe: 1},
      },
      {
        k: '농도', h: '나르는 전자가 드물수록<br>홀 전압이 커져요', p: '같은 10 mA를 4분의 1의 전자로 나르려면 4배 빨리 달려야 해요. 빨리 달릴수록 자기력이 커서 전압도 4배예요. 그래서 전압은 농도에 반비례해요.',
        s: {K: 0, N: 1}, b: {K: 0, N: 4}, show: ['v', 'V'], lit: ['N', 'v', 'V'], fix: 1, ui: {sparse: 1},
      },
      {
        k: '구리', h: '구리에는 전자가 너무 많아<br>전압이 거의 안 생겨요', p: '구리 1 m³에는 움직이는 전자가 8.5 × 10²⁸개나 있어요. 이 반도체보다 약 1억 배 많으니 같은 모양의 띠에 같은 전류를 흘려도 홀 전압이 약 1억분의 1이에요. 센서를 반도체로 만드는 까닭이에요.',
        s: {K: 0, N: 1}, show: ['v', 'V'], lit: [], fix: 1, ui: {copper: 1},
      },
      {
        k: '합치기', h: '휴대 전화는 홀 전압으로<br>북쪽을 찾아요', p: '나침반 칩에는 서로 수직인 홀 센서가 들어 있어요. 전화를 돌리면 저마다 느끼는 지구 자기장(약 0.00005 T)이 달라지고, 두 전압의 비로 북쪽을 알아내요.',
        s: {K: 0, N: 1}, show: [], lit: [], fix: 1, ui: {phone: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${s.K ? '양공이' : '전자가'} 나르니<br>${num(round(V2(s)))} mV예요`, p: '나르는 것과 농도를 바꿔 보세요. 쌓이는 쪽은 그대로인데 무엇이 달라지나요? 10 mA, 0.4 T, 두께 0.5 mm로 재요. <b>V = IB / (nqt)</b>',
        s: {K: 1, N: 2}, b: {K: 0, N: 1}, act: 'K', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '이 띠에는 전자가<br>1 m³에 몇 개 있을까요?', p: '두께 0.1 mm인 띠에 8 mA를 흘리고 0.5 T를 걸었더니 홀 전압이 50 mV였어요. 전자의 전하는 1.6 × 10⁻¹⁹ C이에요.',
            s: {K: 0, N: 5}, b: {K: 0, N: 5}, show: [], lit: [], keep: 1, fix: 1, ui: {cnt: 1}, after: {cnt: 2}, ask: ['8 × 10² 개', '5 × 10¹⁸ 개', '5 × 10²¹ 개'], ok: 2,
            yes: '맞았어요. 5 × 10²¹개예요', yp: 'n = IB/(qVt) = (0.008 × 0.5) ÷ (1.6 × 10⁻¹⁹ × 0.05 × 0.0001) = 5 × 10²¹ /m³예요. 전압 하나로 속에 든 전자를 센 셈이에요.',
            why: ['이것은 1 m³에 든 전하 nq(C)예요. 전자 하나의 전하로 한 번 더 나눠야 해요.', '두께 0.1 mm를 m로 바꾸지 않은 것 같아요.', ''],
          },
          {
            h: '바늘이 붉은 표시에<br>오는 조각을 고르세요', p: '붉은 표시는 −25 mV예요. 10 mA, 0.4 T, 두께 0.5 mm로 재요. 농도가 1 × 10²¹ /m³이면 크기가 50 mV예요. 나르는 것과 농도를 정하고 재어 보세요.',
            s: {K: 0, N: 1}, b: {K: 0, N: 1}, act: 'N', show: [], lit: ['K', 'N'], keep: 1, ui: {match: 1, wait: 1}, btn: '재기', throw: () => 2.6, after: {match: 2, wait: 0},
            ok: ({s}) => s.K === 1 && s.N === 2, yes: '맞았어요. 농도 2인 양공이에요', yp: '바늘이 −로 가려면 아래에 +가 쌓여야 하니 양공이 날라야 해요. 크기가 절반이 되려면 농도는 2배여야 해요.',
            no: ({s}) => (s.K ? (s.N < 2 ? '방향은 맞아요. 바늘이 너무 멀리 갔어요.' : '방향은 맞아요. 바늘이 표시까지 가지 못했어요.') : '바늘이 반대쪽으로 갔어요. 아래에 무엇이 쌓여야 할까요?'),
          },
          {
            h: '자석 지갑을 대면<br>나침반은 어디를 가리킬까요?', p: '이곳의 지구 자기장은 북쪽으로 30 μT예요. 자석 지갑을 오른쪽에 대니 휴대 전화 자리에 동쪽으로 40 μT가 더해졌어요.',
            s: {K: 0, N: 1}, b: {K: 0, N: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {wallet: 1}, after: {wallet: 2}, then: m => { m.t = 0; }, ask: ['북쪽 그대로', '북에서 동으로 약 53°', '정확히 동쪽'], ok: 1,
            yes: '맞았어요. 약 53° 돌아가요', yp: '센서는 지구 자기장만 골라 느끼지 못해요. 북 30과 동 40을 화살표로 더한 쪽을 가리키니 tan θ = 40/30, θ는 약 53°예요.',
            why: ['홀 센서는 자기장이 어디에서 왔는지 알지 못해요.', '', '자석이 더 세도 지구 자기장이 사라지지는 않아요.'],
          },
          {
            h: '전자와 양공이 똑같이<br>나르면 홀 전압은?', p: '순수한 반도체처럼 전자와 양공이 같은 수만큼 들어 있어요. 여기서는 둘이 똑같은 빠르기로 달린다고 보아요.',
            s: {K: 0, N: 1}, b: {K: 0, N: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {mixed: 1}, after: {mixed: 2}, then: m => { m.t = 0; }, ask: ['0이 된다', '2배가 된다', '하나일 때와 같다'], ok: 0,
            yes: '맞았어요. 0이 돼요', yp: '둘 다 아래로 밀리는데 부호가 반대라 쌓인 전하가 서로 지워져요. 실제로는 전자가 양공보다 잘 달리는 물질이 많아 0에서 조금 벗어나요.',
            why: ['', '같은 쪽으로 밀리는 것은 맞아요. 그런데 쌓이는 전하의 부호는 어떤가요?', '전자만 쌓였을 때와 견주어 아래쪽의 전하를 모두 더해 보세요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.both) return both(g, w, h, m);
      if (ui.why) return why(g, w, h, m);
      if (ui.probe) return probe(g, w, h, m);
      if (ui.sparse) return sparse(g, w, h, m);
      if (ui.copper) return copper(g, w, h, m);
      if (ui.phone || ui.wallet) return phone(g, w, h, m);
      if (ui.mixed) return mixed(g, w, h, m);
      return free2(g, w, h, m);
    },
  };

  Flow.add('X22-04', {parts: [hall, who]});
})();
