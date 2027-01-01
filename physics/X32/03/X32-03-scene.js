/* X32-03 두 준위 계: ① 자석들(전자석 사이의 작은 자석, 나란하거나 반대이거나 둘뿐. 온도, 에너지, 둘의 비, 퀴리) ② 비열(낮은 바닥과 높은 바닥에서 튀는 구슬, 불룩한 비열, 봉우리로 간격 재기, 음의 온도).
   에너지는 k 로 나눠 K 로 적는다. 자석끼리는 서로 밀고 당기지 않는다고 본다. 계산은 X32-03-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X32_03;
  const {min, max, abs, floor, round, PI, sin, cos, exp, log, sqrt, hypot} = Math, TAU = PI * 2;
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const faint = (g, a, f) => { if (a < .01) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(110,60,50,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  /* 그림이 들어갈 자리와 좌우로 나누기 */
  const room = m => { const {w, h, A, small} = m, x = A.x0 + (small ? 6 : 14), y = A.y0 + (small ? 2 : 12); return {x, y, w: w - (small ? 6 : 24) - x, h: h - (small ? 8 : 22) - y}; };
  const split = (m, k, R = room(m)) => { const gap = m.small ? 6 : 16, a = R.w * k; return [{...R, w: a}, {x: R.x + a + gap, y: R.y, w: R.w - a - gap, h: R.h}]; };
  const stack = (m, k, R = room(m)) => { const gap = m.small ? 6 : 14, a = R.h * k; return [{...R, h: a}, {x: R.x, y: R.y + a + gap, w: R.w, h: R.h - a - gap}]; };
  const pill = (g, m, t, x, y, c, o = {}) => pen.chip(g, t, x, y, m.small ? 13 : o.px || 16, {c, W: m.w, al: o.al, bg: o.bg});
  const word = (g, m, t, x, y, c = C.soft, o = {}) => pen.text(g, t, x, y, m.small ? o.ps || 13 : o.px || 15, {al: o.al, c, halo: o.halo ?? 0, w: o.w ?? 600, hc: o.hc});
  const poly = (f, a, b, n = 60) => Array.from({length: n + 1}, (_, i) => f(a + (b - a) * i / n));
  const rnd = (i, j = 0) => { const v = sin(i * 127.1 + j * 311.7 + 7) * 43758.5453; return v - floor(v); };
  const DC = C.green, KC = C.orange, KT = C.orangeT, RC = C.plum, PC = C.blue, TC = C.red, AX = '#8b97a2';
  const back = (g, w, h) => pen.fade(g, 0, 0, w, h, '#f5efe9', '#fdfbf8');
  const hex = (c, a) => { const v = parseInt(c.slice(1), 16); return `rgba(${v >> 16},${v >> 8 & 255},${v & 255},${a})`; };
  const pc = (v, d) => `${num(v * 100, d ?? (v < .0995 ? 1 : 0))}%`, deg = T => num(T, T < 9.95 ? 1 : 0), E1 = M.gap(1);
  const clock = (m, K) => (still ? null : key(m.t, K));
  /* 여러 개 가운데 몇 개가 위에 있는지: 수는 식대로 맞추고 누가 있는지만 계속 바뀐다 */
  const flock = (m, n, p, nm = 'q') => { const e = m.mem; if (!e[nm] || e[nm].length !== n) { const o = Array.from({length: n}, (_, i) => i).sort((a, b) => rnd(a, 3) - rnd(b, 3)), k = round(n * p), q = Array.from({length: n}, () => ({s: 0})); o.slice(0, k).forEach(i => { q[i].s = 1; }); q.forEach((z, i) => { z.a = z.s; z.f = rnd(i, 5); z.e = .1 + 1.7 * rnd(i, 9); }); e[nm] = q; } return e[nm]; };
  const live = (m, q, p, rate = 5) => {
    const e = clamp(m.t - (q.t ?? m.t), 0, .05), n = q.length, want = round(n * p); q.t = m.t; q.dt = e; const up = [], dn = []; q.forEach((z, i) => (z.s ? up : dn).push(i)); const pick = L => L.splice(floor(Math.random() * L.length), 1)[0], go = (i, s) => { if (i == null) return; q[i].s = s; q[i].at = m.t; };
    if (still) { while (up.length < want) { const i = pick(dn); go(i, 1); up.push(i); } while (up.length > want) { const i = pick(up); go(i, 0); dn.push(i); } q.forEach(z => { z.a = z.s; }); return q; }
    q.c = (q.c || 0) + e * max(rate * min(1, 4 * p * (1 - p)), abs(want - up.length) * 7 + (want !== up.length ? 3 : 0)); while (q.c >= 1) { q.c--; if (up.length < want) go(pick(dn), 1); else if (up.length > want) go(pick(up), 0); else if (want && want < n) { go(pick(dn), 1); go(pick(up), 0); } } const f = 1 - exp(-e * 9); q.forEach(z => { z.a += (z.s - z.a) * f; }); return q;
  };
  /* 나침반 바늘. 한꺼번에 칠한다. L = [[x, y, 기운 각(0 이면 위)], …] */
  const needles = (g, L, len) => {
    const w = len * .2, part = (s, c, k = 1) => { g.beginPath(); for (const [x, y, a] of L) { const u = sin(a), v = -cos(a); g.moveTo(x + u * s * len * k / 2, y + v * s * len * k / 2); g.lineTo(x - v * w, y + u * w); g.lineTo(x + v * w, y - u * w); g.closePath(); } g.fillStyle = c; g.fill(); }; part(-1, '#9fadb9'); part(1, '#cf3f2e');
    g.beginPath(); for (const [x, y] of L) { g.moveTo(x + len * .07, y); g.arc(x, y, len * .07, 0, 7); } g.fillStyle = '#fff'; g.fill();
  };
  /* 전자석의 한쪽 극 */
  const iron = (g, x, y, w, h, up) => {
    const f = h * .34, yf = up ? y + h - f : y, yc = up ? y : y + f, n = max(6, round(w / (h * .36))); pen.box(g, x + w * .12, yc, w * .76, h - f, 4, '#6f7c89'); const cx = x + w * .17, cw = w * .66 / n; for (let i = 0; i < n; i++) { pen.box(g, cx + cw * i + 1, yc + (h - f) * .08, cw - 2, (h - f) * .84, cw * .4, '#c9803f'); pen.box(g, cx + cw * (i + .2) + 1, yc + (h - f) * .14, cw * .22, (h - f) * .72, 2, '#e9b27c'); } pen.box(g, x, yf, w, f, 3, '#8794a1'); pen.box(g, x, yf, w, max(1.5, f * .22), 2, 'rgba(255,255,255,.35)');
  };
  const slab = T => { const u = clamp(log(T / .3) / log(30), 0, 1), a = [214, 227, 243], b = [250, 226, 206]; return `rgb(${a.map((v, i) => round(mix(v, b[i], u))).join()})`; };
  /* 극 사이에 끼운 시료. 작은 자석 q 를 nx 줄로. o.top 위 이름표, o.hide 자석을 가린다 */
  const yoke = (g, m, R, B, T, q, nx, o = {}) => {
    const {small} = m, sm = small ? 30 : 64, ph = small ? 25 : 46, x = R.x + sm, w = R.w - sm, gp = small ? 3 : 6, y = R.y + ph + gp, h = R.h - 2 * ph - 2 * gp; iron(g, x, R.y, w, ph, true); iron(g, x, R.y + R.h - ph, w, ph, false); pen.box(g, x + 2, y, w - 4, h, small ? 5 : 9, slab(T));
    const hx = R.x + (small ? 13 : 30), L = h * .74 * clamp(B / 5, 0, 1) ** .6, yb = y + h * .8; if (B > .04) pen.arrow(g, hx, yb, hx, yb - L, DC, small ? 3.4 : 6); pen.text(g, `${trim(B)} T`, hx, yb + (small ? 11 : 20), small ? 13 : 17, {halo: 0, c: DC, w: 700});
    if (q) { const ny = q.length / nx, px = (w - 4) / nx, py = h / ny, len = o.len || min(px * 1.6, py * .92, small ? 30 : 54), L2 = []; q.forEach((z, i) => { const X = x + 2 + px * (i % nx + .5), Y = y + py * (floor(i / nx) + .5); if (z.a > .03 && !o.len) pen.box(g, X - px * .46, Y - py * .46, px * .92, py * .92, min(5, px * .2), hex(RC, .2 * z.a)); L2.push([X, Y, PI * z.a]); }); needles(g, L2, len); } else pen.text(g, '?', x + w / 2, y + h / 2, small ? 52 : 96, {halo: 0, c: RC, w: 700});
    if (o.top) pill(g, m, o.top, x + w / 2, R.y + ph * .5, RC, {px: 17}); pill(g, m, o.bot || `온도 ${deg(T)} K`, x + w / 2, R.y + R.h - ph * .5, TC, {px: 17}); return {x, y, w, h};
  };
  /* 그래프의 축. o = {x:[a,b], y:[a,b], xs:[눈금], ys:[눈금], xn, yn, xf, yf} */
  const axes = (g, m, Q, o) => {
    const {small} = m, px = small ? 13 : 15, pl = o.pl ?? (small ? 34 : 62), pt = small ? 28 : 54, pb = small ? 34 : 58, x0 = Q.x + pl, y0 = Q.y + Q.h - pb, x1 = Q.x + Q.w - (o.pr ?? (small ? 10 : 26)), y1 = Q.y + pt, X = v => x0 + (x1 - x0) * (v - o.x[0]) / (o.x[1] - o.x[0]), Y = v => y0 - (y0 - y1) * (v - o.y[0]) / (o.y[1] - o.y[0]); card(g, Q.x, Q.y, Q.w, Q.h); for (const v of o.ys || []) { if (v) pen.line(g, [[x0, Y(v)], [x1, Y(v)]], '#edf0f2', 1.4); pen.text(g, o.yf ? o.yf(v) : `${v}`, x0 - (small ? 5 : 10), Y(v), px, {al: 'right', halo: 0, c: C.soft}); } pen.line(g, [[x0, y1 - (small ? 4 : 10)], [x0, y0], [x1 + 4, y0]], AX, 1.7); for (const v of o.xs || []) { pen.line(g, [[X(v), y0 - 3], [X(v), y0 + 3]], AX, 1.5); pen.text(g, o.xf ? o.xf(v) : `${v}`, X(v), y0 + (small ? 10 : 16), px, {halo: 0, c: C.soft}); } word(g, m, o.yn, Q.x + (small ? 8 : 18), Q.y + (small ? 13 : 25), o.yc, {al: 'left'}); word(g, m, o.xn, x1 + 4, Q.y + Q.h - (small ? 10 : 18), o.xc, {al: 'right'}); return {X, Y, x0, x1, y0, y1};
  };
  const mark = (g, m, x, y, c) => { pen.dot(g, x, y, m.small ? 5.8 : 9.5, '#fff'); pen.dot(g, x, y, m.small ? 4.4 : 7.4, c); };
  const curve = (g, m, K, f, a, b, c, o = {}) => pen.line(g, poly(v => [K.X(v), K.Y(f(v))], a, b, 90), c, o.w || (m.small ? 2.6 : 4.2), o.dash);

  /* 1-1. 데우면 뒤집힌다 */
  const first = (g, m, done) => { const T = still ? (done ? 300 : 1.2) : exp(key(m.t, done ? [[0, log(.5)], [1, log(.5)], [4.6, log(300)], [200, log(300)]] : [[0, log(.3)], [1, log(.3)], [3.6, log(1.5)], [5, log(1.5)], [6.6, log(.3)]])), p = M.up(E1, T), q = live(m, flock(m, 100, p), p, 7); yoke(g, m, room(m), 1, T, q, 20, {top: done ? `거꾸로 선 자석 ${q.filter(z => z.s).length}개` : '작은 자석 100개'}); };
  /* 1-2. 나란하거나 거꾸로이거나 */
  const pair = (g, m) => {
    const {small} = m, [L, Q] = split(m, .38), t = still ? 5.4 : m.t % 9, B = key(t, [[0, .5], [.8, .5], [3.2, 3], [8.2, 3], [9, .5]]), a = clamp(ease((t - 4.1) / .7) - ease((t - 6.6) / .7), 0, 1); yoke(g, m, L, B, 1, [{s: 0, a}], 1, {top: small ? (a > .5 ? '거꾸로' : '나란히') : a > .5 ? '자기장과 거꾸로' : '자기장과 나란히', bot: '자석 하나', len: small ? 64 : 140});
    const K = axes(g, m, Q, {x: [0, 4.4], y: [-3, 3], xs: [0, 1, 2, 3, 4], ys: [], pl: small ? 12 : 30, xn: '자기장 (T)', xc: DC, yn: '에너지', yc: C.ink}), ln = s => pen.line(g, [[K.X(0), K.Y(0)], [K.X(4.3), K.Y(s * 4.3 * .65)]], s > 0 ? RC : PC, small ? 3 : 5); pen.line(g, [[K.X(0), K.Y(0)], [K.X(4.3), K.Y(0)]], '#dfe5ea', 1.4, [5, 5]); ln(1); ln(-1); const e = B * .65; word(g, m, '거꾸로', K.X(1.5), K.Y(1.5 * .65) - (small ? 17 : 32), RC, {px: 18}); word(g, m, '나란히', K.X(1.5), K.Y(-1.5 * .65) + (small ? 17 : 32), PC, {px: 18});
    pen.span(g, K.X(B), K.Y(-e), K.X(B), K.Y(e), DC, small ? 2.4 : 4, small ? 4 : 8); needles(g, [[K.X(B) - (small ? 13 : 26), K.Y(mix(-e, e, a)) + 0, PI * a]], small ? 22 : 42); pill(g, m, `${num(M.gap(B), 1)} K`, K.X(B) + (small ? 7 : 14), K.Y(0), DC, {al: 'left', px: 19});
  };
  /* 온도에 따른 위 칸의 비율 */
  const pcurve = (g, m, Q, B, T, o = {}) => { const {small} = m, g0 = M.gap(B), K = axes(g, m, Q, {x: [0, o.x1 || 8], y: [0, .6], xs: o.xs || [0, 2, 4, 6, 8], ys: [0, .25, .5], yf: v => `${num(v * 100)}%`, yn: '거꾸로 선 비율', yc: RC, xn: '온도 (K)', xc: TC}), f = v => (v < .02 ? 0 : M.up(g0, v)); pen.line(g, [[K.x0, K.Y(.5)], [K.x1, K.Y(.5)]], RC, small ? 1.6 : 2.4, [6, 5]); curve(g, m, K, f, 0, o.x1 || 8, RC); pen.line(g, [[K.X(T), K.Y(f(T))], [K.X(T), K.y0]], TC, 1.5, [4, 4]); mark(g, m, K.X(T), K.Y(f(T)), RC); return K; };
  const warm = (g, m) => { const [L, Q] = split(m, m.small ? .53 : .5), T = clock(m, [[0, .3], [1.2, .3], [5, 7.6], [7.4, 7.6], [9, .3]]) ?? 2.5, p = M.up(E1, T), q = live(m, flock(m, 100, p), p, 8); yoke(g, m, L, 1, T, q, 10, {top: `거꾸로 ${q.filter(z => z.s).length}개`}); const K = pcurve(g, m, Q, 1, T); word(g, m, '절반', K.x1, K.Y(.5) - (m.small ? 9 : 16), RC, {al: 'right'}); };
  /* 1-4. 두 칸에 선 자석과 모은 에너지 */
  const two = (g, m, R, q, o = {}) => {
    const {small} = m, n = q.length, len = small ? 30 : 56, yb = R.y + R.h - (small ? 27 : 46), yu = o.yu ?? R.y + R.h * .36, px = R.w / n, e = clamp(q.dt || 0, 0, .05), f = still ? 1 : 1 - exp(-e * 8); for (const [y, c] of [[yu, RC], [yb, PC]]) pen.line(g, [[R.x, y], [R.x + R.w, y]], c, small ? 3 : 5); const L = []; q.forEach((z, i) => { const ty = z.s ? yu : yb; z.y = z.y == null || still || q.ry !== yb ? ty : z.y + (ty - z.y) * f; L.push([R.x + px * (i + .5), z.y - len * .52 - (small ? 2 : 4), PI * clamp((yb - z.y) / (yb - yu), 0, 1)]); }); q.ry = yb; needles(g, L, min(len, px * 3.2)); return {yb, yu, len};
  };
  const energy = (g, m, o = {}) => {
    const {small} = m, T = o.T ?? 1, p = M.up(E1, T), [L, Q] = split(m, small ? .68 : .7), q = live(m, flock(m, 20, p), p, 3), Z = two(g, m, {x: L.x + (small ? 2 : 10), y: L.y, w: L.w - (small ? 34 : 80), h: L.h}, q), xs = L.x + L.w - (small ? 24 : 56); pen.span(g, xs, Z.yb, xs, Z.yu, DC, small ? 2.4 : 4, small ? 4 : 8); pen.text(g, 'ε', xs + (small ? 11 : 20), (Z.yb + Z.yu) / 2, small ? 17 : 26, {halo: 0, c: DC, w: 700}); pill(g, m, o.tl || `온도 ${deg(T)} K`, L.x + (small ? 2 : 10), L.y + L.h - (small ? 11 : 18), TC, {al: 'left', px: 17});
    card(g, Q.x, Q.y, Q.w, Q.h); const yb = Q.y + Q.h - (small ? 10 : 22), yt = Q.y + (small ? 32 : 62), bw = min(Q.w * .36, 90), x = Q.x + Q.w * .16, Y = v => yb - (yb - yt) * v; word(g, m, '모두의 에너지', Q.x + Q.w / 2, Q.y + (small ? 15 : 28), KT, {px: 17}); pen.box(g, x - 2, yt - 2, bw + 4, yb - yt + 4, 5, '#d7c6b4'); pen.box(g, x, yt, bw, yb - yt, 3, '#fdfaf6'); if (!o.hide) pen.box(g, x, Y(p), bw, yb - Y(p), 3, KC); else pen.text(g, '?', x + bw / 2, (yb + yt) / 2, small ? 26 : 46, {halo: 0, c: KT, w: 700}); for (const [v, s] of [[1, 'Nε'], [.5, 'Nε/2'], [0, '0']]) { if (o.hide && v === .5) continue; pen.line(g, [[x + bw + 2, Y(v)], [x + bw + (small ? 6 : 12), Y(v)]], AX, 1.7); pen.text(g, s, x + bw + (small ? 9 : 17), Y(v) + (v === 1 ? 3 : v ? 0 : -3), small ? 13.5 : 18, {al: 'left', halo: 0, c: v === .5 ? KT : C.soft, w: v === .5 ? 700 : 500}); }
  };
  /* 1-5. 자기장도 온도도 세 배 */
  const ratio = (g, m) => { const [L, Q] = split(m, .5), t = still ? 7 : m.t % 11, B = key(t, [[0, 1], [1, 1], [2.2, 3], [4.4, 3], [5.8, 3], [10, 3], [11, 1]]), T = key(t, [[0, 1], [4.4, 1], [6, 3], [10, 3], [11, 1]]), p0 = M.up(E1, 1), p = M.up(M.gap(B), T), a = live(m, flock(m, 100, p0), p0, 5), b = live(m, flock(m, 100, p, 'r'), p, 5); yoke(g, m, L, 1, 1, a, 10, {top: `거꾸로 ${a.filter(z => z.s).length}개`}); yoke(g, m, Q, B, T, b, 10, {top: `거꾸로 ${b.filter(z => z.s).length}개`}); };
  /* 1-6. 1/T 에 비례 */
  const curie = (g, m) => {
    const {small} = m, [L, Q] = split(m, small ? .5 : .48), x = clock(m, [[0, .14], [1, .14], [3.4, .6], [4.6, .6], [7, 2.3], [8.6, 2.3], [9.8, .14]]) ?? .6, T = 1 / x, p = M.up(E1, T), q = live(m, flock(m, 100, p), p, 8); yoke(g, m, L, 1, T, q, 10); const K = axes(g, m, Q, {x: [0, 2.5], y: [0, 1], xs: [0, 1, 2], ys: [0, .5, 1], yf: v => `${num(v * 100)}%`, yn: '나란한 정도', yc: PC, pl: small ? 42 : 66, xn: '1/T (1/K)', xc: TC}); pen.line(g, [[K.X(0), K.Y(0)], [K.X(1.44), K.Y(1.44 * E1 / 2)]], KC, small ? 2 : 3.2, [7, 5]); curve(g, m, K, v => (v ? M.align(E1, 1 / v) : 0), 0, 2.48, PC); mark(g, m, K.X(x), K.Y(M.align(E1, T)), PC); word(g, m, '1/T에 비례', K.X(1.3) - (small ? 2 : 4), K.Y(.96), KT, {al: 'right', px: 17}); word(g, m, '실제', K.X(2.42), K.Y(.72), PC, {al: 'right', px: 17});
  };
  /* 바꿔 보기 */
  const play = (g, m, o = {}) => {
    const {small, s, mem} = m, [L, Q] = split(m, small ? .53 : .5), p = M.up(M.gap(s.B), s.T), q = o.hide ? null : live(m, flock(m, 100, p), p, 8); yoke(g, m, L, s.B, s.T, q, 10, {top: o.hide ? '거꾸로 ?' : `거꾸로 ${q.filter(z => z.s).length}개`});
    if (o.aim) { card(g, Q.x, Q.y, Q.w, Q.h); const yb = Q.y + Q.h - (small ? 34 : 60), k = (yb - Q.y - (small ? 38 : 70)) / 10, bw = Q.w * .24, e = M.gap(s.B); word(g, m, '에너지를 K로 적으면', Q.x + Q.w / 2, Q.y + (small ? 15 : 28), C.ink, {px: 17}); pen.line(g, [[Q.x + Q.w * .1, yb], [Q.x + Q.w * .9, yb]], AX, 1.7); [[.3, e, DC, '칸의 간격'], [.7, s.T, TC, '온도']].forEach(([u, v, c, nm]) => { const x = Q.x + Q.w * u; pen.box(g, x - bw / 2, yb - v * k, bw, v * k, 4, c); pen.text(g, num(v, v === e ? 2 : 1), x, yb - v * k - (small ? 10 : 17), small ? 15 : 21, {halo: 0, c, w: 700}); word(g, m, nm, x, yb + (small ? 15 : 26), c, {px: 17}); }); return; }
    const K = pcurve(g, m, Q, s.B, s.T, {x1: 10, xs: [0, 5, 10]}); if (o.knob) { mem.at = {x: K.X(s.T), y: K.Y(p), a: K.x0, b: K.x1}; pen.knob(g, mem.at.x, mem.at.y, RC, 'x', m.hot || m.hold, small ? 11 : 14); }
  };
  /* 문제 2: 아래 넷에 위 하나 */
  const quart = (g, m, done) => { const {small} = m, R = room(m), q = live(m, flock(m, 15, .2), .2, 1.1), Z = two(g, m, {x: R.x + (small ? 18 : 40), y: R.y, w: R.w * (small ? .62 : .62), h: R.h - (small ? 4 : 10)}, q), xs = R.x + R.w * (small ? .72 : .74), Y = v => Z.yb - (Z.yb - Z.yu) * v; pen.span(g, xs, Y(0), xs, Y(1), DC, small ? 2.4 : 4, small ? 5 : 9); pen.text(g, 'ε', xs + (small ? 13 : 24), Y(.62), small ? 18 : 28, {halo: 0, c: DC, w: 700}); word(g, m, '4', R.x + (small ? 7 : 20), Z.yb - Z.len * .5, PC, {px: 24, ps: 16, w: 700}); word(g, m, '1', R.x + (small ? 7 : 20), Z.yu - Z.len * .5, RC, {px: 24, ps: 16, w: 700}); const k = done ? (still ? 1 : ease((m.t - .4) / 1.2)) : 0; if (done) { const y = Y(.2 * k); pen.line(g, [[xs + (small ? 8 : 16), y], [xs + (small ? 24 : 50), y]], KC, small ? 3.4 : 6); pill(g, m, '평균 ε/5', xs + (small ? 28 : 58), y, KT, {al: 'left', px: 19}); } else pill(g, m, '평균 ?', xs + (small ? 28 : 58), Y(.5), KT, {al: 'left', px: 19}); };
  /* 문제 4: 1만 개 */
  const room300 = (g, m, done) => {
    const {small} = m, R = room(m), yb = R.y + R.h - (small ? 26 : 46), yt = R.y + (small ? 26 : 50), H = yb - yt, t = still ? 9 : m.t, bw = R.w * (small ? .17 : .15), xa = R.x + R.w * .12, xb = R.x + R.w * .36; pen.line(g, [[R.x, yb], [R.x + R.w * .6, yb]], AX, 1.8); [[xa, PC, '나란히', 5011, .5011, 0], [xb, RC, '거꾸로', 4989, .4989, 1]].forEach(([x, c, nm, n, f, s]) => { const hh = H * f * 1.72 * (done ? ease(t / 1.2) : 1); if (done) { pen.box(g, x, yb - hh, bw, hh, 4, c); pen.text(g, `${n}개`, x + bw / 2, yb - hh - (small ? 11 : 20), small ? 15 : 21, {halo: 0, c, w: 700}); } else { pen.box(g, x, yb - H, bw, H, 4, hex(c, .12)); pen.text(g, '?', x + bw / 2, yb - H * .5, small ? 26 : 46, {halo: 0, c, w: 700}); } needles(g, [[x + bw / 2 - (small ? 30 : 54), yb + (small ? 14 : 26), PI * s]], small ? 18 : 32); word(g, m, nm, x + bw / 2 - (small ? 18 : 34), yb + (small ? 14 : 26), c, {al: 'left', px: 18}); });
    const Q = {x: R.x + R.w * .64, y: R.y + (small ? 6 : 16), w: R.w * .36, h: R.h * .86}; card(g, Q.x, Q.y, Q.w, Q.h); if (!done) { const p = .5, q = live(m, flock(m, 25, .48), p, 9); const s = min(Q.w, Q.h * .78) / 5.4, ox = Q.x + Q.w / 2 - s * 2, oy = Q.y + Q.h * .56 - s * 2; needles(g, q.map((z, i) => [ox + s * (i % 5), oy + s * floor(i / 5), PI * z.a]), s * .95); word(g, m, '300 K, 1 T', Q.x + Q.w / 2, Q.y + (small ? 15 : 28), TC, {px: 18}); return; }
    const a = clamp((t - 1.3) / .8, 0, 1), top = Q.y + Q.h * .42, z = ease(a), d = Q.h * .3 * z, w2 = Q.w * .3, base = Q.y + Q.h - 3; word(g, m, '꼭대기를 키우면', Q.x + Q.w / 2, Q.y + (small ? 15 : 28), C.soft, {px: 17}); pen.box(g, Q.x + Q.w * .12, top, w2, base - top, 3, PC); pen.box(g, Q.x + Q.w * .58, top + d, w2, base - top - d, 3, RC); if (z > .9) { const x = Q.x + Q.w * .5; pen.span(g, x, top, x, top + d, KC, small ? 2.4 : 4, small ? 4 : 7); pen.text(g, '22개', Q.x + Q.w * .58 + w2 / 2, top + d / 2, small ? 16 : 23, {halo: 0, c: KT, w: 700}); }
  };

  const spins = {
    k: '자석들', nick: '자기장 속의 작은 자석들', s: {T: 1, B: 1}, b: {T: 1, B: 1}, act: 'T', fork: 'p', cols: '1fr 1fr 1.15fr 1.15fr',
    n: {
      T: {i: 1, at: [0, 0], n: '온도', u: 'K', d: 1, min: .2, max: 10, step: .1, x0: 0, c: TC},
      B: {i: 1, at: [0, 1], n: '자기장', u: 'T', d: 1, min: 0, max: 5, step: .1, x0: 0, c: DC},
      e: {at: [1, 1], n: '칸의 간격 ε/k', u: 'K', d: 2, c: DC, lo: () => 0, hi: () => 7.4, f: s => M.gap(s.B), e: s => `1.343 × ${tint(DC, num(s.B, 1) + ' T')}`},
      p: {at: [2, .5], n: '거꾸로 선 비율', u: '%', d: 1, c: RC, lo: () => 0, hi: () => 55, f: s => 100 * M.up(M.gap(s.B), max(s.T, .02)), e: s => `1 ÷ (e<sup>${num(M.gap(s.B) / s.T, 2)}</sup> + 1)`},
      U: {at: [3, 0], n: '자석 하나의 평균 에너지', u: 'K', d: 2, c: KC, t: KT, lo: () => 0, hi: s => max(.7, M.gap(s.B) * .55), f: s => M.gap(s.B) * M.up(M.gap(s.B), max(s.T, .02)), e: s => `${tint(DC, num(M.gap(s.B), 2))} × ${tint(RC, num(M.up(M.gap(s.B), s.T), 3))}`},
      M: {at: [3, 1], n: '나란한 정도', u: '%', d: 1, c: PC, lo: () => 0, hi: () => 104, f: s => 100 * M.align(M.gap(s.B), max(s.T, .02)), e: s => `100 − 2 × ${tint(RC, num(100 * M.up(M.gap(s.B), s.T), 1))}`},
    },
    l: [['T', 'p'], ['B', 'e'], ['e', 'p', '간격을 kT로 나눠요'], ['p', 'U'], ['p', 'M']],
    steps: [
      {
        k: '예상', h: '끝없이 데우면 거꾸로 선<br>자석은 얼마나 될까요?', p: '자기장 속에 작은 자석이 100개 있어요. 아주 차가우면 모두 자기장과 나란해요. 데우면 거꾸로 서는 자석이 생겨요.',
        s: {T: 1, B: 1}, show: [], lit: [], fix: 1, ui: {first: 1}, ask: ['결국 모두 거꾸로 선다', '절반까지만 늘어난다', '늘다가 다시 줄어든다'],
        a: {h: '300 K으로 데워도<br>절반에서 멈춰요', show: [], ui: {first: 2}, p: ['거꾸로 서는 만큼 다시 나란해지는 자석도 있어요. 둘이 같아지는 절반에서 멈춰요.', '맞아요. 거꾸로 서는 만큼 다시 나란해지는 자석도 있어서 절반에서 멈춰요.', '줄어들지는 않아요. 거꾸로 서는 수와 다시 나란해지는 수가 같아지는 절반에서 멈춰요.']}, go: '왜 절반일까요?',
      },
      {
        k: '두 칸', h: '자기장이 셀수록<br>두 칸의 간격이 벌어져요', p: '이 자석은 전자 하나예요. 재면 나란하거나 거꾸로이거나 둘뿐이라 에너지 칸도 둘이에요. 간격을 k로 나눠 K로 적으면 1 T마다 1.34 K(0.116 meV)예요. <b>ε = 2μ<sub>B</sub>B</b>',
        s: {T: 1, B: 3}, act: 'B', show: ['e'], lit: ['B', 'e'], fix: 1, ui: {pair: 1},
      },
      {
        k: '온도', h: '차가우면 나란하고<br>뜨거우면 반반이에요', p: '거꾸로 선 비율은 바닥에 대한 막대 e<sup>−ε/kT</sup>을 두 칸의 합으로 나눈 값이에요. 뜨거우면 이 막대가 1에 가까워져 두 칸이 똑같아져요. 그래서 절반이에요.',
        s: {T: 1, B: 1}, show: ['e', 'p'], lit: ['T', 'e', 'p'], fix: 1, ui: {warm: 1},
      },
      {
        k: '에너지', h: '에너지도 꼭 절반만<br>채우고 멈춰요', p: '거꾸로 선 자석만 ε씩 갖고 있어요. 그래서 모두의 에너지는 <b>U = Nε ÷ (e<sup>ε/kT</sup> + 1)</b>이에요. 아무리 데워도 Nε/2를 넘지 못해요.',
        s: {T: 1, B: 1}, show: ['e', 'p', 'U'], lit: ['T', 'e', 'p', 'U'], fix: 1, ui: {en: 1},
      },
      {
        k: '둘의 비', h: '자기장도 온도도 3배면<br>비율은 그대로예요', p: '오른쪽은 먼저 자기장만 3배로 올려요. 거꾸로 선 자석이 21개에서 2개로 줄지요. 온도까지 3배로 올리면 다시 21개예요. 비율은 ε와 kT의 비만 따라요.',
        s: {T: 3, B: 3}, act: 'T', show: ['e', 'p'], lit: ['T', 'B', 'e', 'p'], fix: 1, ui: {ratio: 1},
      },
      {
        k: '퀴리', h: '뜨거운 동안에는 나란한 정도가<br>1/T에 비례해요', p: '나란한 정도는 나란한 비율에서 거꾸로 선 비율을 뺀 값이에요. kT가 간격의 3배를 넘으면 점선과 1% 안쪽으로 맞아요. <b>퀴리 법칙</b>이에요. 더 식히면 모두 나란해져 멈춰요.',
        s: {T: 4, B: 1}, show: ['e', 'p', 'M'], lit: ['T', 'p', 'M'], fix: 1, ui: {curie: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const p = M.up(M.gap(s.B), s.T); return s.B < .05 ? '자기장이 없으면<br>두 칸이 똑같아요' : p < .005 ? '거의 모두<br>자기장과 나란해요' : `100개 가운데 ${num(p * 100)}개가<br>거꾸로 서 있어요`; }, p: '곡선의 손잡이로 온도를, 막대로 자기장을 바꿔 보세요. 자석끼리는 서로 밀고 당기지 않는다고 보았어요. <b>p = 1 ÷ (e<sup>ε/kT</sup> + 1)</b>',
        s: {T: 2, B: 2}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '거꾸로 선 자석이 10%가 되도록<br>온도를 맞춰 보세요', p: '자기장은 3.6 T이고 1 T마다 간격은 1.34 K이에요. 나란한 것과 거꾸로 선 것은 몇 대 몇일까요? ln 9 = 2.20이에요.',
            s: {T: 5, B: 3.6}, b: {T: 5, B: 3.6}, show: ['e'], fix: ['B'], ui: {aim: 1}, after: {aim: 2}, btn: '확인하기', ok: m => abs(M.up(M.gap(m.s.B), m.s.T) - .1) < .004, no: m => (M.up(M.gap(m.s.B), m.s.T) > .1 ? '거꾸로 선 자석이 아직 10%보다 많아요. 더 식혀 보세요.' : '너무 차가워서 거꾸로 선 자석이 10%보다 적어요.'),
            yes: '맞았어요. 2.2 K이에요', yp: '90 대 10은 9 대 1이라서 e<sup>ε/kT</sup> = 9예요. ε/k = 1.34 × 3.6 = 4.84 K이니 T = 4.84 ÷ 2.20 = 2.2 K이 나와요.',
          },
          {
            h: '위 칸이 아래 칸의 4분의 1이면<br>평균 에너지는 얼마일까요?', p: '아래 칸에 4개가 설 때 위 칸에 1개가 서는 온도예요. 아래 칸의 에너지는 0, 위 칸은 ε이에요.',
            s: {T: 1, B: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {quart: 1}, after: {quart: 2}, then: m => { m.t = 0; }, ask: ['ε/5', 'ε/4', 'ε/2'], ok: 0,
            yes: '맞았어요. ε/5이에요', yp: '위 칸에 있는 비율은 1 ÷ (4 + 1) = 1/5이에요. 공식에 e<sup>ε/kT</sup> = 4를 넣어도 ε ÷ (4 + 1)이지요. kT = ε ÷ ln 4일 때예요.',
            why: ['', '4분의 1은 아래 칸에 견준 비예요. 평균은 모두의 수로 나눠야 해요.', '두 칸이 똑같이 찼을 때의 값이에요. 지금은 아래가 훨씬 많아요.'],
          },
          {
            h: '아주 뜨겁게 하면 자석 하나의<br>평균 에너지는 어디로 갈까요?', p: '칸은 0과 ε 둘뿐이에요. kT를 ε보다 훨씬 크게 만들어요.',
            s: {T: 1, B: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {lim: 1}, after: {lim: 2}, then: m => { m.t = 0; }, ask: ['kT에 가까워진다', 'ε에 가까워진다', 'ε/2에 가까워진다'], ok: 2,
            yes: '맞았어요. ε/2이에요', yp: '300 K에서는 kT가 간격의 200배가 넘지만 위로 더 오를 칸이 없어요. 두 칸이 반반이 되고 평균은 0과 ε의 가운데에서 멈춰요.',
            why: ['칸이 위로 끝없이 이어질 때의 값이에요. 이 자석은 ε보다 많이 가질 수 없어요.', '모두 위로 올라가야 나오는 값이에요. 뜨거워도 내려오는 자석이 있어요.', ''],
          },
          {
            h: '방 안의 1 T 자석 사이에서는<br>나란한 쪽이 몇 개 더 많을까요?', p: '300 K에서 전자 자석 1만 개를 재요. 평균으로 나란한 수에서 거꾸로 선 수를 뺀 값을 어림해 보세요. 간격은 1.34 K이에요.',
            s: {T: 1, B: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {hall: 1}, after: {hall: 2}, then: m => { m.t = 0; }, ask: ['약 22개', '약 2200개', '1만 개 모두'], ok: 0,
            yes: '맞았어요. 약 22개뿐이에요', yp: '뜨거울 때 나란한 정도는 ε/2kT예요. 1.34 ÷ 600 = 0.0022이니 1만 개에서 22개예요. 막대의 차이가 잘 안 보여서 꼭대기를 키워 그렸어요.',
            why: ['', '100배 많아요. ε/2kT = 1.34 ÷ 600을 다시 셈해 보세요.', '아주 차가울 때의 모습이에요. 300 K은 간격 1.34 K보다 훨씬 뜨거워요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {}; },
    knobs(m) { const k = m.mem.at; return m.ui.free && k ? [{id: 'T', x: k.x, y: k.y, r: 40}] : []; },
    pull(m, id, x) { const k = m.mem.at; m.set({T: clamp(round((x - k.a) / (k.b - k.a) * 100) / 10, .2, 10)}, 'T'); },
    draw(g, w, h, m) {
      const {ui} = m; back(g, w, h); if (ui.first) first(g, m, ui.first === 2); else if (ui.pair) pair(g, m); else if (ui.warm) warm(g, m); else if (ui.en) energy(g, m, {T: still ? 1.5 : exp(key(m.t, [[0, log(.3)], [1, log(.3)], [4.6, log(40)], [7.4, log(40)], [9, log(.3)]]))}); else if (ui.ratio) ratio(g, m); else if (ui.curie) curie(g, m); else if (ui.quart) quart(g, m, ui.quart === 2);
      else if (ui.lim) { const d = ui.lim === 2; energy(g, m, {hide: !d, T: still ? (d ? 300 : 1) : exp(key(m.t, d ? [[0, log(1)], [3, log(300)], [200, log(300)]] : [[0, log(.4)], [1, log(.4)], [3.2, log(1.4)], [4.6, log(1.4)], [6, log(.4)]]))}); } else if (ui.hall) room300(g, m, ui.hall === 2); else if (ui.aim) play(g, m, {aim: 1, hide: ui.aim === 1}); else play(g, m, {knob: ui.free});
    },
  };
  /* ══ 2. 비열 ══ 구슬이 낮은 바닥과 높은 바닥에서 튄다. 튀는 높이가 kT 쯤 */
  const ROCK = '#8b7a68', ROCKL = '#d9cbb9';
  /* R 안에 두 바닥. H 는 높은 바닥의 높이(px), amp 는 튀는 높이(px), q 는 구슬 */
  const pit = (g, m, R, q, o) => {
    const {small} = m, n = q.length, yb = R.y + R.h - (small ? 13 : 26), H = o.H, yu = yb - H, xm = R.x + R.w * (o.cut || .5), r = o.r || (small ? 4.2 : 8), e = still ? 0 : clamp(q.dt || 0, 0, .05), GR = small ? 420 : 800;
    pen.area(g, [[R.x, yb], [xm, yb], [xm, yu], [R.x + R.w, yu], [R.x + R.w, yb + (small ? 11 : 22)], [R.x, yb + (small ? 11 : 22)]], ROCKL); pen.line(g, [[R.x, yb], [xm, yb], [xm, yu], [R.x + R.w, yu]], ROCK, small ? 2.6 : 4.4);
    g.save(); g.beginPath(); g.rect(R.x - 2, R.y, R.w + 4, R.h); g.clip(); const A = [[], []], X = (i, s) => { const u = (i * .618034 + .31) % 1; return s ? xm + r * 1.3 + (R.x + R.w - xm - r * 2.6) * u : R.x + r * 1.3 + (xm - R.x - r * 2.6) * u; };
    q.forEach((z, i) => {
      const top = z.s ? yu : yb, amp = max(.6, o.amp); if (z.was == null) { z.was = z.s; z.j = 1; } if (z.was !== z.s) { z.j = still ? 1 : 0; z.x0 = z.x ?? X(i, z.was); z.y0 = z.y ?? (z.was ? yu : yb) - r; z.was = z.s; z.f = 0; }
      const gx = X(i, z.s); if (z.j < 1) { z.j = min(1, z.j + e / .55); const ap = min(z.y0, yu - r) - (small ? 9 : 18), y1 = top - r, k = z.j, a = 2 * (z.y0 + y1 - 2 * (ap - 0)), b = 4 * ap - 3 * z.y0 - y1; z.x = mix(z.x0, gx, k); z.y = a * k * k + b * k + z.y0; if (z.j >= 1) z.f = 0; } else { let h = amp * z.e; if (e) { z.f += e / max(.14, 2 * sqrt(2 * h / GR)); if (z.f >= 1) { z.f = 0; z.e = min(4, -log(1 - Math.random())); h = amp * z.e; } } z.x = gx; z.y = top - r - 4 * h * z.f * (1 - z.f); }
      A[z.s].push(z);
    });
    [PC, RC].forEach((c, s) => { const cc = o.col || c; g.beginPath(); for (const z of A[s]) { g.moveTo(z.x + r, z.y); g.arc(z.x, z.y, r, 0, 7); } g.fillStyle = cc; g.fill(); g.beginPath(); for (const z of A[s]) { g.moveTo(z.x - r * .32 + r * .26, z.y - r * .34); g.arc(z.x - r * .32, z.y - r * .34, r * .26, 0, 7); } g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); }); g.restore(); void n; return {yb, yu, xm};
  };
  /* 바닥 밑의 열판. on 은 켠 정도 */
  const hob = (g, m, x, y, w, on) => { const h = m.small ? 7 : 13; pen.box(g, x, y, w, h, h / 2, '#6f7c89'); if (on > .01) { pen.box(g, x, y, w, h, h / 2, `rgba(233,104,32,${.95 * on})`); pen.box(g, x + w * .03, y + h * .2, w * .94, h * .28, 2, `rgba(255,222,150,${on})`); } };
  const rule = (g, m, x, y, k, c, t) => { const {small} = m; pen.span(g, x, y, x, y - k, c, small ? 2.4 : 4, small ? 4 : 7); pen.text(g, t, x + (small ? 7 : 13), y - k / 2, small ? 14 : 19, {al: 'left', halo: 3, c, w: 700}); };
  const many = (m, p, rate, nm, n = 60) => live(m, flock(m, n, p, nm), p, rate);
  const capAxes = (g, m, Q, o = {}) => axes(g, m, Q, {x: [0, o.x1 || 20], y: [0, .55], xs: o.xs || [0, 5, 10, 15, 20], ys: [0, .2, .4], yn: '비열 (k)', yc: TC, xn: '온도 (K)', xc: KT, ...o});

  /* 2-1. 데우는 열 */
  const ask2 = (g, m, done) => {
    const {small} = m, [L, Q] = split(m, .47), T = clock(m, [[0, 1], [1, 1], [6, 19], [7.6, 19], [9, 1]]) ?? 4.2, p = M.up(10, T), q = many(m, p, 6), H = L.h * .3, hh = small ? 9 : 18; pit(g, m, {...L, h: L.h - hh - 2}, q, {H, amp: H * T / 10}); hob(g, m, L.x + L.w * .06, L.y + L.h - hh, L.w * .88, still ? .6 : key(m.t, [[0, 0], [1, 0], [1.5, 1], [5.8, 1], [6.4, 0], [9, 0]])); pill(g, m, `${num(T)} K`, L.x + (small ? 2 : 6), L.y + (small ? 13 : 24), KT, {al: 'left', px: 20});
    const K = capAxes(g, m, Q); if (!done) { pen.text(g, '?', (K.x0 + K.x1) / 2, (K.y0 + K.y1) / 2, small ? 52 : 96, {halo: 0, c: TC, w: 700}); return; } const f = v => (v < .3 ? 0 : M.heat(10, v)); if (!still && m.t < 6) curve(g, m, K, f, 0, max(.2, T), TC); else curve(g, m, K, f, 0, 20, TC); mark(g, m, K.X(T), K.Y(f(T)), TC);
  };
  /* 2-2. 1 K 씩 데우며 새로 올라간 구슬 */
  const slice = (g, m) => {
    const {small} = m, [L, Q] = split(m, .45), t = still ? 99 : m.t % 9.4, N = 14, k = min(N, floor(max(0, t - .5) / .44)), T = max(1, k), v = M.slices(10, N), p = still ? M.up(10, 5) : M.up(10, t > 8.8 ? 1 : T), q = many(m, p, 2), H = L.h * .3, hh = small ? 9 : 18; pit(g, m, {...L, h: L.h - hh - 2}, q, {H, amp: H * (still ? .5 : min(T, 14) / 10)}); hob(g, m, L.x + L.w * .06, L.y + L.h - hh, L.w * .88, t > .5 && t < 6.7 ? .6 + .4 * sin(t * 4) ** 2 : 0); pill(g, m, `${still ? 5 : T} K`, L.x + (small ? 2 : 6), L.y + (small ? 13 : 24), KT, {al: 'left', px: 20});
    const K = axes(g, m, Q, {x: [0, N + .6], y: [0, .052], xs: [0, 5, 10], ys: [0, .02, .04], yf: a => `${num(a * 100)}%`, yn: small ? '새로 올라간 구슬' : '1 K 데울 때 새로 올라간 구슬', yc: RC, xn: '온도 (K)', xc: KT}), w = K.X(1) - K.X(0); v.forEach((a, i) => { const u = i + 1 < k ? 1 : i + 1 === k ? (still ? 1 : ease((t - .5 - k * .44) / .3 + (k === N ? 0 : 0))) : 0; if (u > 0) pen.box(g, K.X(i) + w * .1, K.Y(a * u), w * .8, K.y0 - K.Y(a * u), 2, i === 4 || i === 3 ? RC : hex(RC, .5)); });
  };
  /* 2-3. 양 끝 */
  const ends = (g, m) => {
    const {small} = m, t = still ? 5 : m.t % 7.5, k = key(t, [[0, 0], [1.6, 0], [3, 1], [6.8, 1], [7.5, 0]]), on = key(t, [[0, 0], [1.2, 0], [1.6, 1], [3, 1], [3.4, 0], [7.5, 0]]), hh = small ? 9 : 18; split(m, .5).forEach((R, i) => { const T = (i ? 50 : 1) + k, p = M.up(10, T), q = many(m, p, i ? 11 : 2, i ? 'r' : 'q'), pt = small ? 31 : 58, pb = small ? 29 : 52, P = {x: R.x + (small ? 5 : 14), y: R.y + pt, w: R.w - (small ? 10 : 28), h: R.h - pt - pb}, H = P.h * .34; card(g, R.x, R.y, R.w, R.h); pit(g, m, {...P, h: P.h - hh - 2}, q, {H, amp: H * T / 10}); hob(g, m, P.x + P.w * .05, P.y + P.h - hh, P.w * .9, on); pen.text(g, `${i ? 50 : 1} K에서 1 K 데우기`, R.x + R.w / 2, R.y + (small ? 16 : 30), small ? 14 : 19, {halo: 0, c: KT, w: 700}); const d = M.up(10, (i ? 50 : 1) + 1) - M.up(10, i ? 50 : 1); pen.text(g, k > .95 ? `새로 올라간 구슬 ${num(d * 100, 1)}%` : '새로 올라간 구슬 …', R.x + R.w / 2, R.y + R.h - (small ? 14 : 27), small ? 13.5 : 18, {halo: 0, c: RC, w: 700}); });
  };
  /* 2-4. 간격과 봉우리 */
  const shift = (g, m, o = {}) => {
    const {small} = m, [L, Q] = split(m, .42), g0 = o.g ?? clock(m, [[0, 5], [1.2, 5], [3.2, 10], [4.4, 10], [6.6, 20], [8.4, 20], [9.6, 5]]) ?? 10, T = g0 * M.PEAK, q = many(m, .0833, 3), top = small ? 24 : 46, k = (L.h - top) * .72 / 20, H = g0 * k, P = pit(g, m, {x: L.x, y: L.y + top, w: L.w - (small ? 36 : 74), h: L.h - top}, q, {H, amp: T * k}); rule(g, m, L.x + L.w - (small ? 30 : 60), P.yb, H, DC, `${num(g0)}`); word(g, m, '칸의 간격 (K)', L.x + L.w, L.y + (small ? 11 : 20), DC, {al: 'right', px: 17});
    const K = capAxes(g, m, Q, {x1: 20}); for (const a of [5, 10, 20]) curve(g, m, K, v => (v < .3 ? 0 : M.heat(a, v)), 0, 20, hex(TC, .22), {w: small ? 1.8 : 2.8}); curve(g, m, K, v => (v < .2 ? 0 : M.heat(g0, v)), 0, 20, TC); const y = K.Y(M.heat(1, M.PEAK)); pen.line(g, [[K.X(T), y], [K.X(T), K.y0]], KT, small ? 1.8 : 2.6, [5, 4]); mark(g, m, K.X(T), y, TC); pill(g, m, `${num(T, 1)} K`, max(K.X(T), K.x0 + (small ? 28 : 46)), y - (small ? 18 : 32), KT, {px: 18});
  };
  /* 섞는 방법의 언덕: 위 칸의 비율에 따른 S */
  const hill = (g, m, Q, w, o = {}) => {
    const {small} = m, K = axes(g, m, Q, {x: [0, 1], y: [0, .78], xs: [0, .5, 1], ys: [], xf: v => `${num(v * 100)}%`, pl: small ? 15 : 30, pr: small ? 19 : 34, yn: '엔트로피 S', yc: PC, xn: small ? '위 칸' : '위 칸의 비율', xc: RC}); pen.box(g, K.X(.5), K.y1, K.X(1) - K.X(.5), K.y0 - K.y1, 2, hex(TC, .07)); curve(g, m, K, M.S, 0, 1, PC); if (o.tan !== 0) { const sl = log((1 - w) / w), sx = (K.X(1) - K.X(0)), sy = (K.Y(0) - K.Y(1)), L = (small ? 38 : 78) / hypot(sx, sl * sy); pen.line(g, [[K.X(w - L), K.Y(M.S(w) - sl * L)], [K.X(w + L), K.Y(M.S(w) + sl * L)]], TC, small ? 2.6 : 4.2); } mark(g, m, K.X(w), K.Y(M.S(w)), PC); return K;
  };
  const ttext = (w, g0 = 10) => { const T = M.temp(g0, w); return abs(T) > 400 ? '무한대' : `${num(T, abs(T) < 99.5 ? 1 : 0)} K`; };
  const over = (g, m) => { const {small} = m, w = clock(m, [[0, .1], [1, .1], [3.4, .5], [4.6, .5], [7, .9], [9, .9], [10.4, .1]]) ?? .8, [L, Q] = split(m, .42), q = many(m, w, 4), H = L.h * .36; pit(g, m, {x: L.x, y: L.y + (small ? 24 : 46), w: L.w, h: L.h - (small ? 24 : 46)}, q, {H, amp: small ? 9 : 18}); pill(g, m, `위 칸 ${num(w * 100)}%`, L.x + L.w / 2, L.y + (small ? 12 : 22), RC, {px: 18}); const K = hill(g, m, Q, w); pill(g, m, `T = ${ttext(w)}`, (K.x0 + K.x1) / 2, K.Y(.2), TC, {px: 20}); };
  /* 온도를 뜨거운 차례로 놓은 자 */
  const scale = (g, m, R, L) => {
    const {small} = m, h = small ? 21 : 36, y = R.y + (R.h - h) / 2, X = w => R.x + R.w * w, s = g.createLinearGradient(R.x, 0, R.x + R.w, 0); [[0, '#3f74bd'], [.3, '#8a86b4'], [.5, '#c96a5c'], [.72, '#c03a2c'], [1, '#7d1d1a']].forEach(([a, c]) => s.addColorStop(a, c)); pen.box(g, R.x, y, R.w, h, h * .3, s); for (const [T, t] of [[5, '5'], [10, '10'], [0, '±무한대'], [-10, '−10'], [-5, '−5']]) { const w = T ? M.up(10, T) : .5; pen.text(g, t, X(w), y + h / 2 + .5, small ? 13 : 16, {halo: 0, c: '#fff', w: 600}); } pen.text(g, '0', R.x + (small ? 9 : 16), y + h / 2 + .5, small ? 13 : 16, {halo: 0, c: '#fff', w: 600}); pen.text(g, '−0', R.x + R.w - (small ? 12 : 20), y + h / 2 + .5, small ? 13 : 16, {halo: 0, c: '#fff', w: 600});
    L.forEach(([w, c, up]) => { const x = X(clamp(w, .012, .988)), d = small ? 9 : 15, yy = up ? y - 2 : y + h + 2, v = up ? -1 : 1; pen.area(g, [[x, yy], [x - d * .7, yy + v * d], [x + d * .7, yy + v * d]], c); });
  };
  const HA = '#b8323a', HB = '#2f6fc6';
  /* 두 덩어리를 붙인다. a, b 는 위 칸의 비율 */
  const touch2 = (g, m, a0, b0, o = {}) => {
    const {small} = m, R = room(m), hr = small ? 46 : 84, mid = (a0 + b0) / 2, k = o.still0 ? 0 : still ? .25 : key(m.t, o.once ? [[0, 0], [.8, 0], [5, .97], [300, .97]] : [[0, 0], [1.6, 0], [5.6, 1], [8.6, 1], [9.8, 0]]), a = mix(a0, mid, k), b = mix(b0, mid, k), B = {x: R.x, y: R.y, w: R.w, h: R.h - hr - (small ? 2 : 6)}, [L, Q] = split(m, .5, B), pt = small ? 26 : 50; [[L, a, HA, 'q'], [Q, b, HB, 'r']].forEach(([P, w, c, nm], i) => { const q = many(m, w, 4, nm), H = (P.h - pt) * .44, x = P.x + (i ? -(small ? 3 : 8) : 0), W = P.w + (small ? 3 : 8); pit(g, m, {x, y: P.y + pt, w: W, h: P.h - pt}, q, {H, amp: small ? 8 : 16, col: c}); pill(g, m, o.names ? o.names[i] : ttext(w), P.x + P.w / 2, P.y + (small ? 12 : 23), c, {px: 20}); }); const xm = (L.x + L.w + Q.x) / 2; pen.line(g, [[xm, B.y + pt], [xm, B.y + B.h - 2]], '#5b6975', small ? 3 : 5);
    const f = o.still0 ? 0 : still ? 1 : clamp(k * 12, 0, 1) * clamp((1 - k) * 6, 0, 1) * (m.t % (o.once ? 1e9 : 9.8) < 6 ? 1 : 0); faint(g, f, () => { const y = B.y + (small ? 12 : 23), d = small ? 20 : 42; pen.arrow(g, xm - d, y, xm + d, y, KC, small ? 5 : 9); }); if (o.ask) pen.text(g, '?', xm, B.y + (small ? 13 : 24), small ? 22 : 40, {halo: 0, c: KT, w: 700}); if (o.scale !== 0) scale(g, m, {x: R.x + (small ? 2 : 20), y: R.y + R.h - hr, w: R.w - (small ? 4 : 40), h: hr}, [[a, HA, 1], [b, HB, 0]]);
  };
  /* 바꿔 보기와 맞추기 */
  const play2 = (g, m, o = {}) => {
    const {small, s, mem} = m, w = s.w / 100, hr = o.aim ? 0 : small ? 46 : 84, R = room(m), B = {...R, h: R.h - hr}, [L, Q] = split(m, .42, B), q = many(m, w, 4), top = small ? 24 : 46, k = (L.h - top) * .62 / 20; pit(g, m, {x: L.x, y: L.y + top, w: L.w - (small ? 32 : 66), h: L.h - top}, q, {H: s.g * k, amp: small ? 8 : 16}); pill(g, m, `위 칸 ${num(s.w)}%`, L.x + (small ? 2 : 6), L.y + (small ? 12 : 22), RC, {al: 'left', px: 18}); rule(g, m, L.x + L.w - (small ? 27 : 54), L.y + L.h - (small ? 13 : 26), s.g * k, DC, num(s.g)); const K = hill(g, m, Q, w, {tan: o.hide ? 0 : 1}); if (o.aim) pill(g, m, o.hide ? '목표 −5 K' : `T = ${ttext(w, s.g)}`, (K.x0 + K.x1) / 2, K.Y(.2), TC, {px: 20}); else scale2(g, m, {x: R.x + (small ? 2 : 20), y: R.y + R.h - hr, w: R.w - (small ? 4 : 40), h: hr}, w, s.g); if (o.knob) { mem.at = {x: K.X(w), y: K.Y(M.S(w)), a: K.x0, b: K.x1}; pen.knob(g, mem.at.x, mem.at.y, RC, 'x', m.hot || m.hold, small ? 11 : 14); }
  };
  const scale2 = (g, m, R, w, g0) => { const {small} = m, h = small ? 21 : 36, y = R.y + R.h - h - (small ? 0 : 6), X = v => R.x + R.w * v, s = g.createLinearGradient(R.x, 0, R.x + R.w, 0); [[0, '#3f74bd'], [.3, '#8a86b4'], [.5, '#c96a5c'], [.72, '#c03a2c'], [1, '#7d1d1a']].forEach(([a, c]) => s.addColorStop(a, c)); pen.box(g, R.x, y, R.w, h, h * .3, s); word(g, m, '차가움', R.x + (small ? 8 : 16), y + h / 2, '#fff', {al: 'left'}); word(g, m, '뜨거움', R.x + R.w - (small ? 8 : 16), y + h / 2, '#fff', {al: 'right'}); word(g, m, '무한대', X(.5), y + h / 2, '#fff'); const x = X(w); pen.area(g, [[x, y - 1], [x - (small ? 6 : 10), y - (small ? 9 : 15)], [x + (small ? 6 : 10), y - (small ? 9 : 15)]], TC); pen.text(g, ttext(w, g0), clamp(x, R.x + (small ? 26 : 44), R.x + R.w - (small ? 26 : 44)), y - (small ? 17 : 27), small ? 13.5 : 18, {halo: 3, c: TC, w: 700}); };
  /* 문제 2: 잰 비열 곡선에서 간격 */
  const probe = (g, m, done) => {
    const {small} = m, R = room(m), Q = done ? split(m, .6)[0] : R, K = capAxes(g, m, Q), f = v => (v < .3 ? 0 : M.heat(10.07, v)), T = done || still ? 4.2 : key(m.t, [[0, .6], [3, 4.2], [4, 4.2], [7, 18], [7.6, 18], [9, .6]]), pts = poly(v => v, 1, 19.5, 26); for (const v of pts) pen.dot(g, K.X(v), K.Y(f(v)), small ? 2.6 : 4.4, hex(TC, .55)); pen.line(g, [[K.X(T), K.Y(f(T))], [K.X(T), K.y0]], KT, small ? 1.8 : 2.6, [5, 4]); mark(g, m, K.X(T), K.Y(f(T)), TC); if (abs(T - 4.2) < .1) pill(g, m, '4.2 K', K.X(4.2), K.Y(f(4.2)) - (small ? 17 : 30), KT, {px: 18}); if (!done) return;
    const P = split(m, .6)[1], q = many(m, .0833, 4, 'q', 36), u = still ? 1 : ease((m.t - .3) / 1.4), H = (P.h - (small ? 40 : 80)) * .62 * max(.05, u); pit(g, m, {x: P.x, y: P.y + (small ? 24 : 46), w: P.w - (small ? 24 : 44), h: P.h - (small ? 24 : 46)}, q, {H, amp: H * M.PEAK}); pen.span(g, P.x + P.w - (small ? 14 : 24), P.y + P.h - (small ? 13 : 26), P.x + P.w - (small ? 14 : 24), P.y + P.h - (small ? 13 : 26) - H, DC, small ? 2.4 : 4, small ? 4 : 7); pill(g, m, '0.86 meV', P.x + P.w / 2, P.y + (small ? 12 : 23), DC, {px: 19});
  };
  /* 문제 4: 기체에는 언덕이 없다 */
  const nohill = (g, m, done) => {
    const {small} = m, [L, Q] = split(m, .5), t = still ? (done ? 9 : 3) : m.t, u = still ? .6 : key(t, [[0, .12], [1, .12], [4.6, .92], [6.6, .92], [8, .12]]); const A = axes(g, m, L, {x: [0, 1], y: [0, .78], xs: [], ys: [], pl: small ? 14 : 30, yn: '두 칸뿐인 자석의 S', yc: PC, xn: '에너지', xc: KT}); curve(g, m, A, M.S, 0, 1, PC); mark(g, m, A.X(u), A.Y(M.S(u)), PC); const K = axes(g, m, Q, {x: [0, 1], y: [0, 3.2], xs: [], ys: [], pl: small ? 14 : 30, yn: '움직이는 기체의 S', yc: RC, xn: '에너지', xc: KT}), f = v => max(0, 1.5 * log(1 + 7 * v)); if (!done) { pen.text(g, '?', (K.x0 + K.x1) / 2, (K.y0 + K.y1) / 2, small ? 46 : 84, {halo: 0, c: RC, w: 700}); return; } const v = still ? 1 : ease(t / 1.6); curve(g, m, K, f, 0, max(.02, v), RC); if (v > .99) { const x = clamp(u, .03, 1), sl = 10.5 / (1 + 7 * x), d = min(.11, x * .8); pen.line(g, [[K.X(x - d), K.Y(f(x) - sl * d)], [K.X(min(1.02, x + d)), K.Y(f(x) + sl * (min(1.02, x + d) - x))]], TC, small ? 2.6 : 4.2); mark(g, m, K.X(x), K.Y(f(x)), RC); word(g, m, '늘 오르막', K.X(.62), K.Y(.9), TC, {px: 18}); } word(g, m, '꼭대기가 있어요', A.X(.5), A.Y(.28), TC, {px: 18});
  };

  const bump = {
    k: '비열', nick: '불룩한 비열과 음의 온도', s: {w: 10, g: 10}, b: {w: 10, g: 10}, act: 'w', fork: 'w', cols: '1fr 1.1fr 1.2fr',
    n: {
      w: {i: 1, at: [0, 0], n: '위 칸의 비율', u: '%', min: 1, max: 99, step: 1, x0: 0, c: RC},
      g: {i: 1, at: [0, 1], n: '칸의 간격 ε/k', u: 'K', min: 2, max: 20, step: 1, x0: 0, c: DC},
      S: {at: [1, 0], n: '엔트로피', u: 'k', d: 3, c: PC, lo: () => 0, hi: () => .76, f: s => M.S(s.w / 100), e: s => `ln 2 = 0.693에서 ${Math.round(s.w) === 50 ? '가장 커요' : `${num(Math.LN2 - M.S(s.w / 100), 3)} 모자라요`}`},
      T: {at: [1, 1], n: '온도', u: 'K', c: KC, t: KT, plain: 1, un: s => (abs(s.w - 50) < .3 ? '' : 'K'), fmt: (x, s) => (abs(s.w - 50) < .3 ? '무한대' : num(x, abs(x) < 99.5 ? 1 : 0)), tag: () => '', f: s => { const v = M.temp(s.g, clamp(s.w / 100, 1e-6, 1 - 1e-6)); return isFinite(v) ? v : 1e9; }, e: s => `${tint(DC, num(s.g))} ÷ ln(${num(100 - s.w)} ÷ ${tint(RC, num(s.w))})`},
      C: {at: [2, .5], n: '비열', u: 'k', d: 3, c: TC, lo: () => 0, hi: () => .48, f: s => M.heatW(s.w / 100), e: s => { const x = log((100 - s.w) / s.w); return `(ε/kT)² × ${num(s.w / 100, 2)} × ${num(1 - s.w / 100, 2)} (ε/kT = ${num(x, 2)})`; }},
    },
    l: [['w', 'S'], ['w', 'T'], ['g', 'T', '아래와 위의 비를 로그로'], ['T', 'C']],
    steps: [
      {
        k: '예상', h: '1 K 데우는 데 드는 열은<br>언제 가장 클까요?', p: '칸이 둘뿐인 자석을 이번에는 구슬로 그렸어요. 낮은 바닥과 높은 바닥이 두 칸이고 튀는 높이가 kT쯤이에요. 칸의 간격은 10 K이에요.',
        s: {w: 10, g: 10}, show: [], lit: [], fix: 1, ui: {ask: 1}, ask: ['뜨거울수록 계속 커진다', '중간 온도에서 가장 크다', '온도와 상관없이 같다'],
        a: {h: '4.2 K 근처에서만<br>불룩하게 커요', show: [], ui: {ask: 2}, p: ['뜨거워지면 오히려 거의 0이 돼요. 중간에서만 열을 많이 받아요.', '맞아요. 양쪽 끝에서는 거의 0이고 중간에서만 열을 많이 받아요.', '같지 않아요. 양쪽 끝에서는 거의 0이고 중간에서만 열을 많이 받아요.']}, go: '왜 중간에서만 클까요?',
      },
      {
        k: '한 단씩', h: '4 K 언저리에서<br>가장 많이 올라가요', p: '1 K씩 똑같이 데우며 새로 올라간 구슬만 세었어요. 구슬 하나가 올라갈 때마다 ε만큼 열을 받아요. 그래서 이 막대가 곧 비열이에요.',
        s: {w: 12, g: 10}, show: ['T'], lit: ['w', 'g', 'T'], fix: 1, ui: {slice: 1},
      },
      {
        k: '양 끝', h: '너무 차도 너무 뜨거워도<br>열을 거의 못 받아요', p: '1 K에서는 튀는 힘이 모자라 턱을 못 넘어요. 50 K에서는 마음껏 넘지만 이미 반반이라 오르는 만큼 내려와요. 4 K에서 데우면 4.3%나 새로 올라가요.',
        s: {w: 8, g: 10}, show: ['T', 'C'], lit: ['w', 'T', 'C'], fix: 1, ui: {ends: 1},
      },
      {
        k: '간격', h: '봉우리의 온도를 재면<br>칸의 간격을 알 수 있어요', p: '봉우리는 늘 <b>kT = 0.42ε</b>에 서요. 간격이 2배면 봉우리도 2배 뜨거운 곳으로 가고 높이는 그대로예요. 이런 불룩한 비열을 쇼트키 비열이라고 해요.',
        s: {w: 8, g: 20}, act: 'g', show: ['T', 'C'], lit: ['g', 'T', 'C'], fix: 1, ui: {shift: 1},
      },
      {
        k: '절반 너머', h: '절반을 넘겨 올려 보내면<br>온도가 음수가 돼요', p: '1/T은 에너지를 줄 때 S가 느는 기울기예요. 절반을 넘으면 S가 줄어 기울기가 뒤집혀요. 1951년에 결정 속 원자핵 자석으로 처음 확인했어요. 구슬은 이제 모두 비슷한 높이로 튀게 그렸어요.',
        s: {w: 90, g: 10}, show: ['S', 'T'], lit: ['w', 'S', 'T'], fix: 1, ui: {over: 1},
      },
      {
        k: '더 뜨겁다', h: '음의 온도는 어떤 온도보다<br>뜨거워요', p: '−7.2 K과 4.6 K을 붙이면 열은 −7.2 K 쪽에서 나와요. 그쪽은 식으면서 무한대를 지나고 둘은 50 K에서 만나요. 아래 자가 찬 쪽부터 놓은 차례예요.',
        s: {w: 80, g: 10}, show: ['S', 'T'], lit: ['w', 'T'], fix: 1, ui: {meet: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(s.w - 50) < .5 ? '꼭 반반이면<br>온도는 무한대예요' : s.w > 50 ? `위 칸이 더 많아서<br>${ttext(s.w / 100, s.g)}이에요` : M.heatW(s.w / 100) > .41 ? '비열이 가장 큰<br>언저리예요' : `위 칸이 ${num(s.w)}%면<br>${ttext(s.w / 100, s.g)}이에요`), p: '언덕 위의 손잡이를 끌어 구슬을 올려 보내세요. 꼭대기를 넘으면 온도의 부호가 바뀌어요. <b>C = k(ε/kT)² e<sup>ε/kT</sup> ÷ (e<sup>ε/kT</sup> + 1)²</b>',
        s: {w: 25, g: 10}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '이 계의 온도를<br>−5 K으로 맞춰 보세요', p: '칸의 간격은 5 K이에요. 위 칸의 비율을 몇 %로 해야 할까요? e = 2.72예요.',
            s: {w: 30, g: 5}, b: {w: 30, g: 5}, show: [], fix: ['g'], ui: {aim: 1}, after: {aim: 2}, btn: '확인하기', ok: m => abs(M.temp(m.s.g, m.s.w / 100) + 5) < .1, no: m => (m.s.w <= 50 ? '아직 양의 온도예요. 위 칸이 아래 칸보다 많아야 해요.' : m.s.w < 73 ? '음의 온도이지만 0에서 너무 멀어요. 위 칸을 더 채워 보세요.' : '위 칸이 너무 많아요. 온도가 −0 쪽으로 지나갔어요.'),
            yes: '맞았어요. 73%예요', yp: 'e<sup>−ε/kT</sup>에 T = −5 K을 넣으면 e = 2.72예요. 위와 아래가 2.72 대 1이니 2.72 ÷ 3.72 = 73%예요.',
          },
          {
            h: '비열의 봉우리가 4.2 K이면<br>칸의 간격은 얼마일까요?', p: '두 칸뿐인 자석이 든 결정의 비열을 잰 그림이에요. k = 0.0862 meV/K예요.',
            s: {w: 10, g: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {probe: 1}, after: {probe: 2}, then: m => { m.t = 0; }, ask: ['약 0.15 meV', '약 0.36 meV', '약 0.86 meV'], ok: 2,
            yes: '맞았어요. 약 0.86 meV예요', yp: '봉우리는 kT = 0.42ε에 서요. kT = 0.0862 × 4.2 = 0.36 meV이니 0.42로 나누면 0.86 meV예요.',
            why: ['0.42를 곱했어요. 봉우리의 kT가 간격보다 작다는 것을 떠올려 보세요.', '봉우리에서의 kT예요. 간격은 이보다 커요.', ''],
          },
          {
            h: '−1 K인 자석과 −10 K인 자석을<br>붙이면 열은 어디로 흐를까요?', p: '똑같은 자석이 같은 수만큼 들었고 칸의 간격은 둘 다 10 K이에요.',
            s: {w: 10, g: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {minus: 1}, after: {minus: 2}, then: m => { m.t = 0; }, ask: ['−1 K 쪽에서 −10 K 쪽으로', '−10 K 쪽에서 −1 K 쪽으로', '흐르지 않는다'], ok: 0,
            yes: '맞았어요. −1 K 쪽에서 나와요', yp: '−1 K에서는 거의 모두 위 칸에 있고 −10 K에서는 73%만 위에 있어요. 0에 가까운 음의 온도일수록 에너지가 많고 더 뜨거워요.',
            why: ['', '숫자의 크기만 보았어요. 어느 쪽이 위 칸에 더 많이 있을까요?', '위 칸의 비율이 달라요. 비율이 같아질 때까지 열이 흘러요.'],
          },
          {
            h: '움직이는 기체는 왜<br>음의 온도가 될 수 없을까요?', p: '왼쪽은 칸이 둘뿐인 자석의 S예요. 기체 분자는 얼마든지 더 빨라질 수 있어요.',
            s: {w: 10, g: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {gas: 1}, after: {gas: 2}, then: m => { m.t = 0; }, ask: ['분자가 서로 부딪쳐서', '에너지에 위 끝이 없어서', '분자가 너무 가벼워서'], ok: 1,
            yes: '맞았어요. 위 끝이 없어서예요', yp: '에너지를 줄수록 방법의 수가 끝없이 늘어 S가 언제나 오르막이에요. 음의 온도는 자석처럼 에너지의 꼭대기가 있을 때만 나와요.',
            why: ['부딪치는 것은 에너지를 나눠 갖게 할 뿐이에요. S가 줄어들게 하지는 않아요.', '', '무거운 분자도 마찬가지예요. 에너지를 더 받을 수 있는지가 중요해요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {}; },
    knobs(m) { const k = m.mem.at; return m.ui.free && k ? [{id: 'w', x: k.x, y: k.y, r: 40}] : []; },
    pull(m, id, x) { const k = m.mem.at; m.set({w: clamp(round((x - k.a) / (k.b - k.a) * 100), 1, 99)}, 'w'); },
    draw(g, w, h, m) {
      const {ui} = m; back(g, w, h); if (ui.ask) ask2(g, m, ui.ask === 2); else if (ui.slice) slice(g, m); else if (ui.ends) ends(g, m); else if (ui.shift) shift(g, m); else if (ui.over) over(g, m); else if (ui.meet) touch2(g, m, .8, .1); else if (ui.probe) probe(g, m, ui.probe === 2); else if (ui.minus) touch2(g, m, .99995, M.up(10, -10), ui.minus === 2 ? {once: 1} : {still0: 1, ask: 1, scale: 0, names: ['−1 K', '−10 K']}); else if (ui.gas) nohill(g, m, ui.gas === 2); else if (ui.aim) play2(g, m, {aim: 1, hide: ui.aim === 1}); else play2(g, m, {knob: ui.free});
    },
  };
  Flow.add('X32-03', {parts: [spins, bump]});
})();
