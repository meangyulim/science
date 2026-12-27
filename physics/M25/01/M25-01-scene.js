/* M25-01 엔트로피: ① 퍼지는 향기와 배열의 수 ② 열의 이동과 엔트로피. 기다리는 시간은 1초에 한 번 새로 섞인다고 셈한다. 계산은 M25-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.M25_01;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, log10} = Math, TAU = PI * 2;
  const HOT = C.orange, HOTT = C.orangeT, COLD = C.blue, WAYS = C.green, ODDS = C.orange, WAIT = C.plum, LOSS = C.red, GAIN = C.green, SUM = C.plum, SCENT = '#a03a94', GREY = '#76838f';
  const at = (g, x, y, s, f, a = 0) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(s, s); f(); g.restore(); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(60,45,70,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const frame = (g, x, y, w, h, r, c, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); };
  const ring = (g, x, y, r, c, w, a = 0, b = 7) => { g.beginPath(); g.arc(x, y, r, a, b); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const lerp = (p, q, k) => `rgb(${[0, 1, 2].map(i => round(mix(p[i], q[i], clamp(k, 0, 1)))).join()})`;
  const heat = T => (T < 300 ? lerp([70, 130, 210], [120, 130, 205], (T - 200) / 100) : T < 450 ? lerp([120, 130, 205], [214, 96, 96], (T - 300) / 150) : lerp([214, 96, 96], [240, 120, 30], (T - 450) / 150));
  const rnd = (i, k) => { const v = sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - floor(v); };
  const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const veil = (g, x0, h, c) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 80, 0, x0 + 6, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 79, h); g.fillStyle = s; g.fillRect(x0 - 80, 0, 86, h);
  };
  const back = (g, w, h, a = '#f3ecf6', b = '#fdfbfc') => pen.fade(g, 0, 0, w, h, a, b);
  const zone = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 0 : 6), y1 = h - (small ? 6 : 20); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };

  /* 큰 수 읽기: 만, 억, 조, 그 위는 10의 거듭제곱 */
  const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = n => String(n).split('').map(d => UP[d]).join('');
  const lead = v => (v < 9.95 ? trim(v, 1) : num(v));
  const big = x => { if (x < 1e4) return num(x); for (const [u, n] of [[1e4, '만'], [1e8, '억'], [1e12, '조']]) if (x < u * 1e4) return `${lead(x / u)}${n}`; let e = floor(log10(x) + 1e-9), a = round(x / 10 ** e); if (a === 10) { a = 1; e++; } return a === 1 ? `10${sup(e)}` : `${a}×10${sup(e)}`; };
  const span = t => (t < 60 ? [num(t), '초'] : t < 3600 ? [num(t / 60), '분'] : t < 86400 ? [lead(t / 3600), '시간'] : t < M.YEAR ? [num(t / 86400), '일'] : [big(t / M.YEAR), '년']), said = t => { const [a, b] = span(t); return `${a}${b === '년' && t >= 1e4 * M.YEAR ? ' ' : ''}${b}`; };
  const cnt = s => max(2, round(s.N));

  /* ══ 1. 퍼지는 향기 ══ */
  const BALL = ['#c23a2b', '#2360c4', '#d99a1c', '#1f7f4c'];
  /* 두 칸 상자 */
  const box = (g, x, y, w, h, o = {}) => {
    const k = o.k || 6; pen.box(g, x - k, y - k, w + k * 2, h + k * 2, k * 1.4, o.rim || '#b59ab8'); pen.box(g, x, y, w / 2, h, 2, o.hit ? '#ffe9d3' : '#fffdf8'); pen.box(g, x + w / 2, y, w / 2, h, 2, '#f6f8fc');
    if (o.wall != null && o.wall < 1) { const H = h + k; pen.box(g, x + w / 2 - k * .6, y - k - H * o.wall, k * 1.2, H, 2, '#7d5f83'); pen.box(g, x + w / 2 - k * 1.8, y - k * 1.8 - H * o.wall, k * 3.6, k * 1.4, k * .5, '#7d5f83'); } else pen.line(g, [[x + w / 2, y], [x + w / 2, y + h]], '#cbbdd0', max(1.2, k * .28), [k, k * .8]);
  };
  const hand = n => Array.from({length: n}, () => { const L = Math.random() < .5, x = (L ? .035 : .535) + Math.random() * .43; return {L, x, y: .06 + Math.random() * .88}; });
  const deal = (q, n) => { if (q.n === n) return; q.n = n; q.c = 0; q.i = 0; q.turn = 0; q.hit = 0; q.z = still ? Array.from({length: n}, (_, i) => ({L: rnd(i, 1) < .5, x: (rnd(i, 1) < .5 ? .035 : .535) + rnd(i, 2) * .43, y: .06 + rnd(i, 3) * .88})) : hand(n); q.a = q.z; };
  const shuffle = (q, e, v) => { if (still || !q.z) return; q.c += e * v; if (floor(q.c) !== q.i) { q.i = floor(q.c); q.a = q.z; q.z = hand(q.n); q.turn++; if (q.z.every(p => p.L)) q.hit++; } };
  const seat = (q, j) => { const u = ease((q.c - q.i) / .42), a = q.a[j], b = q.z[j]; return [mix(a.x, b.x, u), mix(a.y, b.y, u)]; };
  const balls = (g, q, x, y, w, h, r, c) => { for (let j = 0; j < q.n; j++) { const [a, b] = seat(q, j); pen.dot(g, x + clamp(a * w, r, w - r), y + clamp(b * h, r, h - r), r, c || BALL[j]); if (r > 5) pen.dot(g, x + clamp(a * w, r, w - r) - r * .3, y + clamp(b * h, r, h - r) - r * .3, r * .28, 'rgba(255,255,255,.55)'); } };
  const code = L => L.reduce((s, p, j) => s + (p.L ? 1 << j : 0), 0);

  /* 칸막이를 빼면 */
  const spread = (g, w, h, m) => {
    const {small, fs} = m, Z = zone(m), q = m.mem, bw = Z.W * (small ? .56 : .56), bh = Z.H * (small ? .74 : .74), x = Z.x0 + (small ? 8 : 12), y = Z.y1 - bh - (small ? 14 : 20), t = still ? 9 : m.t, up = ease((t - 1.8) / .9); back(g, w, h);
    box(g, x, y, bw, bh, {k: small ? 4 : 8, wall: still ? 1 : up});
    /* 향수병 */
    const s = small ? .5 : 1, X = x + bw * .2, Y = y + bh; pen.box(g, X - 19 * s, Y - 38 * s, 38 * s, 38 * s, 6 * s, '#e3b7dd'); pen.box(g, X - 14 * s, Y - 26 * s, 28 * s, 22 * s, 4 * s, '#c678bb'); pen.box(g, X - 7 * s, Y - 52 * s, 14 * s, 15 * s, 3 * s, '#8a6a90');
    const P = q.p || []; for (const p of P) pen.dot(g, x + clamp(p.x, .01, .99) * bw, y + clamp(p.y, .02, .98) * bh, small ? 2.2 : 4.4, SCENT);
    const n = P.filter(p => p.x < .5).length; pen.chip(g, `왼쪽 ${n}개`, x + bw * .25, y - (small ? 14 : 24), small ? 13 : 18, {c: SCENT}); pen.chip(g, `오른쪽 ${P.length - n}개`, x + bw * .76, y - (small ? 14 : 24), small ? 13 : 18, {c: GREY});
    /* 왼쪽에 있는 수의 기록 */
    const gx = x + bw + (small ? 14 : 34), gw = Z.x1 - gx, gy = Z.y0 + (small ? 2 : 4), gh = Z.H - (small ? 4 : 6); card(g, gx, gy, gw, gh, small ? 8 : 12);
    const l = gx + (small ? 25 : 46), r = gx + gw - (small ? 8 : 18), a = gy + (small ? 36 : 62), b = gy + gh - (small ? 20 : 36), V = v => mix(b, a, v / 60), px = small ? 13 : 15; pen.text(g, small ? '왼쪽에 있는 수' : '왼쪽에 있는 입자의 수', gx + gw / 2, gy + (small ? 15 : 28), px, {halo: 0, w: 600, c: SCENT});
    for (const v of [0, 30, 60]) { pen.line(g, [[l, V(v)], [r, V(v)]], v === 30 ? '#c9d1d8' : '#e6eaee', 1.4, v === 30 ? [5, 4] : null); pen.text(g, v, l - (small ? 4 : 8), V(v), px, {al: 'right', halo: 0, c: C.soft}); } pen.text(g, '시간', r, b + (small ? 10 : 18), px, {al: 'right', halo: 0, c: C.soft});
    const H = still ? Array.from({length: 121}, (_, i) => (i < 14 ? 60 : 30 + 30 * Math.exp(-(i - 14) / 14) + sin(i * 1.7) * 2)) : q.log || []; pen.line(g, H.map((v, i) => [mix(l, r, i / 120), V(v)]), SCENT, small ? 2.2 : 3.4); if (H.length) pen.dot(g, mix(l, r, (H.length - 1) / 120), V(H.at(-1)), small ? 3.6 : 6, SCENT);
  };
  /* 배열 하나를 작은 상자로 */
  const tile = (g, x, y, w, h, bits, o = {}) => {
    pen.box(g, x, y, w, h, min(6, h * .18), o.all ? '#ffe3c6' : '#fff'); frame(g, x, y, w, h, min(6, h * .18), o.on ? C.ink : o.all ? HOT : '#d6cbd9', o.on ? (h > 40 ? 3.6 : 2.4) : 1.4); pen.line(g, [[x + w / 2, y + h * .12], [x + w / 2, y + h * .88]], '#cbbdd0', 1.2, [4, 3]);
    const n = bits.length, r = n > 2 ? min(h * .17, w * .078) : min(h * .2, w * .09); bits.forEach((L, j) => { const c = (n > 2 ? j % 2 : 0) - (n > 2 ? .5 : 0), d = (n > 2 ? floor(j / 2) : j) - .5; pen.dot(g, x + w * (L ? .25 : .75) + c * r * 2.5, y + h / 2 + d * r * 2.5, r, BALL[j]); });
  };
  const two = (g, w, h, m) => {
    const {small} = m, Z = zone(m), q = m.mem, bw = Z.W * (small ? .42 : .44), bh = Z.H * (small ? .6 : .58), x = Z.x0 + (small ? 6 : 10), y = Z.y0 + (Z.H - bh) / 2 + (small ? 8 : 14); deal(q, 2); back(g, w, h); const z = q.z.map(p => (p.L ? 1 : 0)), done = still || q.c - q.i > .42, all = done && z[0] && z[1];
    box(g, x, y, bw, bh, {k: small ? 4 : 8, hit: all}); balls(g, q, x, y, bw, bh, small ? 9 : 20); pen.text(g, small ? '1초쯤마다 새로 섞여요' : '돌아다니며 계속 새로 섞여요', x + bw / 2, y - (small ? 16 : 30), small ? 13 : 17, {c: C.soft});
    const gx = x + bw + (small ? 14 : 40), gw = Z.x1 - gx, gap = small ? 8 : 18, cw = (gw - gap) / 2, ch = (Z.H - gap) / 2; [[1, 1, '둘 다 왼쪽'], [1, 0, '하나씩'], [0, 1, '하나씩'], [0, 0, '둘 다 오른쪽']].forEach(([a, b, n], i) => { const X = gx + i % 2 * (cw + gap), Y = Z.y0 + floor(i / 2) * (ch + gap), H = ch - (small ? 20 : 34); tile(g, X, Y, cw, H, [a, b], {all: !i, on: done && z[0] === a && z[1] === b}); pen.text(g, n, X + cw / 2, Y + H + (small ? 11 : 19), small ? 13 : 16, {w: 600, c: i ? C.ink : HOTT}); });
  };
  const four = (g, w, h, m) => {
    const {small} = m, Z = zone(m), q = m.mem; deal(q, 4); back(g, w, h); const done = still || q.c - q.i > .42, now = done ? code(q.z) : -1, gw = small ? Z.W : Z.W * .7, cw = gw / 5, base = Z.y1 - (small ? 32 : 52), th = min((base - Z.y0) / 6, small ? 40 : 62), tw = cw - (small ? 8 : 14), px = small ? 13 : 16, L = M.list(4);
    for (let k = 4; k >= 0; k--) { const A = L.filter(b => b[0] + b[1] + b[2] + b[3] === k), X = Z.x0 + (4 - k) * cw; if (k === 2) pen.box(g, X + (small ? 0 : 1), base - th * 6 - 3, cw - (small ? 0 : 2), th * 6 + (small ? 34 : 54), small ? 6 : 12, 'rgba(31,127,76,.13)'); A.forEach((b, i) => tile(g, X + (cw - tw) / 2, base - (i + 1) * th + 2, tw, th - (small ? 4 : 7), b, {all: k === 4, on: now === b.reduce((s, v, j) => s + (v << j), 0)})); pen.text(g, `${A.length}가지`, X + cw / 2, base + (small ? 11 : 17), px, {w: 600, c: k === 4 ? HOTT : k === 2 ? WAYS : C.ink}); pen.text(g, k === 4 ? (small ? '왼쪽 4' : '왼쪽 4개') : small ? k : `${k}개`, X + cw / 2, base + (small ? 26 : 40), px, {c: C.soft}); }
    if (small) return;
    const x = Z.x0 + gw + 30, bw = Z.x1 - x - 8, bh = bw * .74, y = Z.y0 + 60; box(g, x, y, bw, bh, {k: 7, hit: now === 15}); balls(g, q, x, y, bw, bh, 12); pen.text(g, '지금 배열', x + bw / 2, y - 26, 17, {w: 600}); const k = q.z.filter(p => p.L).length; if (done) pen.chip(g, `왼쪽에 ${k}개`, x + bw / 2, y + bh + 34, 18, {c: k === 4 ? HOTT : k === 2 ? WAYS : C.ink});
  };
  /* 왼쪽에 몇 개 있나: 입자 4, 20, 100개 */
  const bell = (g, x, y, w2, h2, N, m, o = {}) => {
    const {small} = m, px = small ? 13 : 15, l = x + (small ? 8 : 18), r = x + w2 - (small ? 8 : 18), t = y + (small ? (o.lone ? 28 : 56) : o.lone ? 54 : 92), b = y + h2 - (small ? 20 : 36), hi = M.share(N, N / 2), d = (r - l) / (N + 1), X = k => l + (k + .5) * d, up = still || o.lone ? 1 : ease(m.t / 1.2); card(g, x, y, w2, h2, small ? 8 : 12);
    pen.box(g, l + (r - l) * .4, t - 6, (r - l) * .2, b - t + 6, 0, 'rgba(31,127,76,.13)');
    for (let k = 0; k <= N; k++) { const H = (b - t) * M.share(N, k) / hi * up; if (H < .2 && k !== N) continue; const mid = abs(k / N - .5) <= .1 + 1e-9; pen.box(g, X(k) - d * .42, b - max(H, k === N ? 1.6 : 0), max(1, d * .84), max(H, k === N ? 1.6 : 0), min(3, d * .2), k === N ? HOT : mid ? WAYS : '#a9b8c6'); }
    pen.line(g, [[l, b], [r, b]], '#8b97a2', 1.6); pen.text(g, small ? '0' : '모두 오른쪽', l, b + (small ? 10 : 18), px, {al: 'left', halo: 0, c: C.soft}); pen.text(g, small ? '왼쪽 모두' : '모두 왼쪽', r, b + (small ? 10 : 18), px, {al: 'right', halo: 0, c: HOTT, w: 600}); if (!small && !o.lone && w2 > 300 || o.lone && !small) pen.text(g, '반반', (l + r) / 2, b + 18, px, {halo: 0, c: WAYS, w: 600});
    return {X, l, r, t, b};
  };
  const many = (g, w, h, m) => {
    const {small} = m, Z = zone(m), gap = small ? 5 : 16, cw = (Z.W - gap * 2) / 3; back(g, w, h);
    [4, 20, 100].forEach((N, i) => { const x = Z.x0 + i * (cw + gap); bell(g, x, Z.y0, cw, Z.H, N, m); pen.text(g, `${N}개`, x + cw / 2, Z.y0 + (small ? 14 : 26), small ? 15 : 22, {halo: 0, w: 600, c: COLD}); pen.text(g, `${small ? '골고루' : '골고루일 확률'} ${num(M.even(N) * 100)}%`, x + cw / 2, Z.y0 + (small ? 34 : 58), small ? 13 : 17, {halo: 0, w: 600, c: WAYS}); });
  };
  /* 기다리는 시간: 한 칸이 1000배 */
  const ladder = (g, w, h, m) => {
    const {small} = m, Z = zone(m), L = small ? [4, 10, 30, 60, 100] : [4, 10, 20, 30, 60, 100], px = small ? 13 : 16, l = Z.x0 + (small ? 74 : 122), r = Z.x1 - (small ? 4 : 16), t = Z.y0 + (small ? 26 : 46), b = Z.y1 - (small ? 20 : 34), Y = v => mix(b, t, v / 30.2), cw = (r - l) / L.length; back(g, w, h, '#efeaf6'); card(g, Z.x0, Z.y0, Z.W, Z.H, small ? 8 : 12);
    for (let e = 0; e <= 30; e += 3) pen.line(g, [[l, Y(e)], [r, Y(e)]], '#f0f1f4', 1.2);
    L.forEach((N, i) => { const e = log10(M.wait(N)), k = still ? 1 : ease((m.t - .2 - i * .45) / .8), X = l + (i + .5) * cw, y = Y(e * k), far = N > 57; pen.box(g, X - cw * .3, y, cw * .6, b - y, small ? 3 : 6, far ? WAIT : '#c79cc3'); if (k > .95) pen.text(g, said(M.wait(N)), min(X, r - (small ? 28 : 40)), y - (small ? 10 : 16), small ? 13 : 18, {w: 600, c: far ? WAIT : C.ink}); pen.text(g, `${N}개`, X, b + (small ? 10 : 17), px, {halo: 0, w: 600, c: COLD}); });
    for (const [n, s, c] of [['하루', 86400, C.soft], ['80년', 80 * M.YEAR, C.soft], [small ? '우주 나이' : '우주의 나이', M.AGE * M.YEAR, HOTT]]) { const y = Y(log10(s)); pen.line(g, [[l - 4, y], [r, y]], c === HOTT ? HOT : '#8b97a2', c === HOTT ? 2.4 : 1.6, [7, 5]); pen.text(g, n, l - (small ? 8 : 12), y, px, {al: 'right', halo: 0, w: 600, c}); }
    pen.text(g, small ? '눈금 한 칸이 1000배' : '눈금 한 칸이 1000배예요', Z.x0 + (small ? 8 : 16), Z.y0 + (small ? 13 : 24), px, {al: 'left', halo: 0, c: C.soft});
  };
  /* 거꾸로 돌린 영화 세 편 */
  const beaker = (g, x, y, s, ink, t, o = {}) => {
    /* x: 가운데, y: 바닥, s: 높이. ink 0 = 한 방울로 모인 때, 1 = 다 퍼진 때 */
    const W = s * .78, wy = y - s * .8; pen.box(g, x - W / 2, wy, W, s * .8, s * .06, '#dcecf8'); pen.box(g, x - W / 2, wy, W, s * .8, s * .06, `rgba(72,80,170,${(.2 * ink * ink).toFixed(3)})`); const cx = x, cy = wy + s * .16;
    const n = o.n || 70; for (let i = 0; i < n; i++) { const X = x + (rnd(i, 1) - .5) * W * .9, Y = wy + s * .05 + rnd(i, 2) * s * .7, k = ease(clamp(ink * 1.35 - rnd(i, 3) * .35, 0, 1)), wob = still ? 0 : sin(t * 2 + i) * s * .008; const q = rnd(i, 4) * TAU, R = sqrt(rnd(i, 5)) * s * .04; pen.dot(g, mix(cx + cos(q) * R, X, k) + wob, mix(cy + sin(q) * R, Y, k) + wob, s * .019, `rgba(58,63,143,${(1 - k * .38).toFixed(2)})`); }
    pen.line(g, [[x - W / 2, y - s], [x - W / 2, y - s * .05], [x - W / 2 + s * .05, y], [x + W / 2 - s * .05, y], [x + W / 2, y - s * .05], [x + W / 2, y - s]], '#8fa3b5', max(2, s * .022));
  };
  const film = (g, w, h, m, on) => {
    const {small} = m, Z = zone(m), gap = small ? 6 : 16, cw = (Z.W - gap * 2) / 3, t = still ? .6 : m.t, px = small ? 13 : 17, H = Z.H - (small ? 24 : 44); back(g, w, h, '#e9e6f0');
    ['시계추', '물에 넣은 잉크', '해를 도는 행성'].forEach((n, i) => {
      const x = Z.x0 + i * (cw + gap), y = Z.y0, ho = small ? 11 : 24, k = small ? .5 : 1, cx = x + cw / 2, cy = y + H / 2; pen.box(g, x, y, cw, H, small ? 5 : 9, '#2b2f3a'); for (let j = 0; j < (small ? 7 : 10); j++) for (const Y of [y + ho * .28, y + H - ho * .72]) pen.box(g, x + (j + .28) * cw / (small ? 7 : 10), Y, cw / (small ? 7 : 10) * .46, ho * .44, 2, '#f3f1f6');
      const a = y + ho, b = y + H - ho; g.save(); g.beginPath(); g.rect(x + (small ? 3 : 6), a, cw - (small ? 6 : 12), b - a); g.clip(); pen.fade(g, x, a, cw, b - a, i === 2 ? '#1d2547' : '#fff8ee', i === 2 ? '#2f3a68' : '#f6e8d6');
      if (i === 0) { const L = (b - a) * .56, q = -sin(t * 2.4) * .3, Y = a + (b - a) * .14; pen.box(g, cx - cw * .3, a, cw * .6, (b - a) * .14, 3, '#8a5b34'); pen.line(g, [[cx, Y], [cx + sin(q) * L, Y + cos(q) * L]], '#6b4526', small ? 3 : 6); pen.dot(g, cx + sin(q) * L, Y + cos(q) * L, 26 * k, '#d9a13c'); pen.dot(g, cx + sin(q) * L - 7 * k, Y + cos(q) * L - 8 * k, 7 * k, '#f5d58c'); }
      else if (i === 1) { const u = still ? .5 : (t * .2) % 1, s = min((b - a) * .66, cw * .98), Y = b - (b - a) * .12; pen.box(g, x, Y, cw, b - Y, 0, '#c79c72'); beaker(g, cx, Y, s, 1 - clamp(u / .72, 0, 1), t); const d = clamp((u - .74) / .2, 0, 1), dy = mix(Y - s * .64, Y - s * 1.12, ease(d)); if (u > .74) { pen.dot(g, cx, dy, s * .04, '#3a3f8f'); } pen.area(g, [[cx - s * .05, a - 4], [cx + s * .05, a - 4], [cx + s * .022, Y - s * 1.16], [cx - s * .022, Y - s * 1.16]], '#b9cfe0'); }
      else { const R = min(cw * .36, (b - a) * .33), q = -t * 1.1; for (let j = 0; j < 26; j++) pen.dot(g, x + rnd(j, 6) * cw, a + rnd(j, 7) * (b - a), small ? .8 : 1.4, 'rgba(255,255,255,.7)'); ring(g, cx, (a + b) / 2, R, 'rgba(255,255,255,.35)', small ? 1.2 : 2); pen.dot(g, cx, (a + b) / 2, 21 * k, '#ffc94a'); pen.dot(g, cx, (a + b) / 2, 28 * k, 'rgba(255,201,74,.25)'); pen.dot(g, cx + cos(q) * R, (a + b) / 2 + sin(q) * R, 11 * k, '#6db3ee'); }
      g.restore(); if (!small || !on) pen.chip(g, small ? '거꾸로' : '거꾸로 재생', cx, a + (small ? 13 : 24), small ? 13 : 15, {c: C.ink}); if (on && i === 1) frame(g, x - 2, y - 2, cw + 4, H + 4, small ? 7 : 11, C.red, small ? 3 : 5);
      pen.text(g, on ? (i === 1 ? (small ? '이상해요' : '저절로는 안 일어나요') : small ? '자연스러워요' : '거꾸로도 자연스러워요') : small ? ['시계추', '잉크', '행성'][i] : n, cx, y + H + (small ? 13 : 26), px, {w: 600, c: on ? (i === 1 ? C.red : C.soft) : C.ink});
    });
  };
  /* 직접 섞어 보기 */
  const mixer = (g, w, h, m) => {
    const {s, small} = m, Z = zone(m), q = m.mem, N = cnt(s); deal(q, N); back(g, w, h); const bw = Z.W * (small ? .46 : .47), bh = Z.H * (small ? .62 : .66), x = Z.x0 + (small ? 6 : 10), y = Z.y0 + (small ? 26 : 46), done = still || q.c - q.i > .42, k = q.z.filter(p => p.L).length, r = clamp(sqrt(bw * bh / N) * .11, small ? 2 : 3.6, small ? 8 : 17); box(g, x, y, bw, bh, {k: small ? 4 : 8, hit: done && k === N}); balls(g, q, x, y, bw, bh, r, N > 4 ? SCENT : null);
    pen.text(g, small ? '1초에 한 번 섞어요' : '1초에 한 번씩 새로 섞어요', x + bw / 2, Z.y0 + (small ? 9 : 18), small ? 13 : 16, {c: C.soft}); pen.text(g, `${small ? '' : '섞은 횟수 '}${num(q.turn)}번 가운데 모두 왼쪽 ${num(q.hit)}번`, x + bw / 2, y + bh + (small ? 20 : 36), small ? 13 : 17, {w: 600, c: q.hit ? HOTT : C.ink});
    const gx = x + bw + (small ? 12 : 34), K = bell(g, gx, Z.y0, Z.x1 - gx, Z.H, N, m, {lone: 1}); pen.text(g, small ? '왼쪽에 있는 수' : '왼쪽에 있는 입자의 수와 배열의 수', (gx + Z.x1) / 2, Z.y0 + (small ? 14 : 26), small ? 13 : 16, {halo: 0, w: 600, c: WAYS}); if (done) { const X = K.X(k), Y = K.b - (K.b - K.t) * M.share(N, k) / M.share(N, N / 2); pen.dot(g, X, Y, small ? 5 : 8, '#fff'); pen.dot(g, X, Y, small ? 3.6 : 6, C.ink); if (!small) pen.text(g, `지금 ${k}개`, clamp(X, K.l + 40, K.r - 40), max(K.t - 14, Y - 18), 15, {w: 600}); }
  };
  const inkq = (g, w, h, m, on) => {
    const {small} = m, Z = zone(m), t = still ? 1 : m.t, s = Z.H * (small ? .8 : .8), yb = Z.y1 - (small ? 8 : 20); back(g, w, h, '#eaf0f8', '#fbf8f6'); pen.box(g, 0, yb, w, h - yb, 0, '#d3ae88'); veil(g, m.A.x0, h, '248,248,249'); const cx = on ? Z.x0 + Z.W * .24 : Z.x0 + Z.W * .42; beaker(g, cx, yb, s, 1, t, {n: 130});
    if (!on) { pen.chip(g, '다시 한 방울로?', cx + s * (small ? .92 : .8), yb - s * .5, small ? 14 : 22, {c: '#2f3478'}); return; }
    const x = Z.x0 + Z.W * .5, W = Z.x1 - x, px = small ? 13 : 17; card(g, x, Z.y0, W, Z.H, small ? 8 : 12); pen.text(g, '배열의 수를 넓이로 그리면', x + W / 2, Z.y0 + (small ? 15 : 30), px, {halo: 0, w: 600}); const a = Z.y0 + (small ? 34 : 62), H = Z.y1 - a - (small ? 8 : 18); pen.dot(g, x + W * .14, a + H / 2, small ? 1.6 : 2.4, HOT); pen.text(g, '모인 것', x + W * .14, a + H / 2 + (small ? 18 : 30), px, {halo: 0, w: 600, c: HOTT}); pen.box(g, x + W * .3, a, W * .7 - (small ? 8 : 18), H, small ? 6 : 10, 'rgba(31,127,76,.8)'); pen.text(g, '퍼진 것', x + W * .64, a + H / 2 - (small ? 9 : 14), small ? 15 : 22, {halo: 0, w: 600, c: '#fff'}); pen.text(g, small ? '화면보다 훨씬 커요' : '사실은 화면보다 훨씬 커요', x + W * .64, a + H / 2 + (small ? 11 : 18), px, {halo: 0, c: '#fff'});
  };
  const CARD = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const poker = (g, x, y, w2, n, a = 0) => at(g, x, y, w2, () => { g.save(); g.shadowColor = 'rgba(40,30,20,.28)'; g.shadowBlur = 5; g.shadowOffsetY = 2; pen.box(g, -.5, -.7, 1, 1.4, .1, '#fff'); g.restore(); const c = n % 26 < 13 ? '#23303b' : '#c23a2b'; g.fillStyle = c; g.font = '600 .5px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(CARD[n % 13], 0, -.27); if (n % 26 < 13) { pen.dot(g, -.13, .3, .13, c); pen.dot(g, .13, .3, .13, c); pen.area(g, [[-.25, .26], [.25, .26], [0, 0]], c); pen.area(g, [[0, .3], [.1, .52], [-.1, .52]], c); } else { pen.dot(g, -.12, .2, .13, c); pen.dot(g, .12, .2, .13, c); pen.area(g, [[-.24, .24], [.24, .24], [0, .52]], c); } }, a);
  const cards = (g, w, h, m, on) => {
    const {small} = m, Z = zone(m), n = 13, cw = Z.W / (n * .74 + .6) * .98, t = still ? 5 : m.t, r1 = Z.y0 + Z.H * (small ? .25 : .26), r2 = Z.y0 + Z.H * (small ? .7 : .72), px = small ? 13 : 17; pen.fade(g, 0, 0, w, h, '#dcebdf', '#f6faf5'); const X = i => Z.x0 + (Z.W - cw * .74 * (n - 1)) / 2 + i * cw * .74;
    pen.text(g, '새 카드의 순서', Z.x0 + 4, r1 - cw * .7 - (small ? 12 : 22), px, {al: 'left', w: 600}); for (let i = 0; i < n; i++) poker(g, X(i), r1, cw * .92, i);
    const T = 1.6, q = floor(t / T), u = ease((t / T - q) / .5), ord = z => (z < 0 ? Array.from({length: n}, (_, i) => i) : Array.from({length: n}, (_, i) => i).sort((a, b) => rnd(a, z + 11) - rnd(b, z + 11))), A = ord(q - 1), B = ord(q); pen.text(g, `계속 섞은 카드`, Z.x0 + 4, r2 - cw * .7 - (small ? 12 : 22), px, {al: 'left', w: 600}); for (let i = 0; i < n; i++) { const c = B[i], a = A.indexOf(c); poker(g, X(mix(a, i, u)), r2 - sin(u * PI) * cw * .22 * (c % 2 ? 1 : -1), cw * .92, c * 3 % 52); }
    if (on) pen.chip(g, small ? '방법의 수는 8 뒤에 0이 67개' : '52장을 늘어놓는 방법의 수는 8 뒤에 0이 67개', Z.x1 - 4, r2 - cw * .7 - (small ? 12 : 24), small ? 13 : 18, {al: 'right', c: WAYS}); else pen.text(g, '열세 장만 그렸어요', Z.x1 - 4, r1 - cw * .7 - (small ? 12 : 22), px, {al: 'right', c: C.soft});
  };
  const crowd = () => Array.from({length: 60}, (_, i) => ({x: .04 + rnd(i, 1) * .42, y: .05 + rnd(i, 2) * .9, a: rnd(i, 3) * TAU}));

  const ladderPic = (g, w, h, m) => { const e = log10(M.wait(cnt(m.s))), X = v => 5 + (w - 10) * v / 31, y = h * .62; pen.box(g, X(0), y - 5, w - 10, 10, 5, '#ebe4ec'); pen.box(g, X(0), y - 5, max(6, X(e) - X(0)), 10, 5, WAIT); const u = log10(M.AGE * M.YEAR); pen.line(g, [[X(u), y - 14], [X(u), y + 12]], HOT, 2.4); pen.text(g, '우주의 나이', X(u), y - 23, 12, {halo: 0, c: HOTT, w: 600}); };
  const scent = {
    k: '퍼지는 향기', nick: '퍼지는 향기',
    s: {N: 100}, b: {N: 100}, act: 'N', cols: '1.05fr 1fr 1.15fr 1.15fr',
    n: {
      N: {i: 1, at: [0, 0], n: '입자의 수', u: '개', min: 2, max: 100, step: 2, x0: 0, c: COLD, fmt: x => num(round(x)), tag: () => ''},
      W: {at: [1, 0], n: '배열의 수', u: '가지', c: WAYS, plain: 1, f: s => M.ways(cnt(s)), fmt: big, tag: () => '', e: s => `2를 ${tint(COLD, cnt(s))}번 곱해요`},
      P: {at: [2, 0], n: '모두 왼쪽일 확률', u: '', c: ODDS, t: HOTT, plain: 1, f: s => M.all(cnt(s)), fmt: x => `${big(1 / x)}분의 1`, tag: () => '', e: () => '그 가운데 한 가지예요'},
      T: {at: [3, 0], n: '다시 모이기까지', u: '', c: WAIT, f: s => M.wait(cnt(s)), fmt: said, tag: () => '', pic: ladderPic, e: () => '1초에 한 번 섞을 때'},
    },
    l: [['N', 'W', '하나 늘 때마다 2배'], ['W', 'P', '많을수록 드물어요'], ['P', 'T', '드물수록 오래']],
    steps: [
      {
        k: '예상', h: '거꾸로 돌린 영화 세 편이에요<br>이상한 것은 어느 것일까요?', p: '셋 다 필름을 거꾸로 돌렸어요. 보자마자 거꾸로인 줄 알 수 있는 것을 골라 보세요.',
        s: {N: 100}, show: [], fix: 1, ui: {film: 1}, ask: ['시계추', '물에 넣은 잉크', '해를 도는 행성'],
        a: {h: '퍼진 잉크가 저절로<br>모이는 것은 본 적이 없어요', show: [], ui: {film: 2}, p: ['시계추는 거꾸로 돌려도 똑같이 흔들려요. 이상한 것은 잉크예요.', '맞아요. 시계추와 행성은 거꾸로 돌려도 자연스러운데 잉크만 이상해요. 되돌릴 수 없는 변화이기 때문이에요.', '행성이 반대로 돌아도 힘의 법칙에 어긋나지 않아요. 이상한 것은 잉크예요.']},
        go: '왜 다시 모이지 않을까요?',
      },
      {
        k: '칸막이', h: '칸막이를 빼면 퍼지고<br>다시 모이지 않아요', p: '향수 알갱이는 아무 방향으로나 날아다녀요. 오른쪽으로 가라고 시킨 것도 아니고, 돌아오지 못하게 막은 것도 없어요.',
        s: {N: 100}, show: [], lit: [], fix: 1, ui: {open: 1},
      },
      {
        k: '둘', h: '입자가 둘이면<br>네 번에 한 번은 모여요', p: '입자 하나마다 왼쪽 아니면 오른쪽이에요. 있을 수 있는 배열은 네 가지뿐이고, 어느 배열이나 똑같이 자주 나와요.',
        s: {N: 2}, b: {N: 2}, show: ['W', 'P'], lit: ['N', 'W', 'P'], fix: 1, ui: {two: 1},
      },
      {
        k: '넷', h: '넷이면 열여섯 가지 가운데<br>반반인 배열이 여섯이에요', p: '모두 왼쪽인 배열은 하나뿐이에요. 자연이 골고루를 좋아하는 게 아니라, 골고루인 배열이 더 많을 뿐이에요.',
        s: {N: 4}, b: {N: 2}, show: ['W', 'P'], lit: ['N', 'W', 'P'], fix: 1, ui: {four: 1},
      },
      {
        k: '많이', h: '100개쯤 되면<br>거의 언제나 골고루예요', p: '초록 띠는 왼쪽에 40~60%가 있을 때예요. 배열의 수가 많은 정도를 <b>엔트로피</b>라고 해요. 저절로 일어나는 변화는 엔트로피가 커지는 쪽이에요.',
        s: {N: 100}, b: {N: 4}, show: ['W', 'P'], lit: ['N', 'W', 'P'], fix: 1, ui: {many: 1},
      },
      {
        k: '기다리기', h: '100개가 다시 모이려면<br>우주의 나이로도 모자라요', p: '1초에 한 번씩 새로 섞인다고 쳐도 우주의 나이를 3조 번쯤 되풀이해야 해요. 진짜 향수 한 방울에는 입자가 10²⁰개 넘게 들어 있어요.',
        s: {N: 100}, b: {N: 4}, lit: ['N', 'P', 'T'], fix: 1, ui: {wait: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${cnt(s)}개가 모두 모이려면<br>평균 ${said(M.wait(cnt(s)))} 걸려요`, p: '입자의 수를 바꾸고 기다려 보세요. 두 개, 네 개는 금방 모여요. 열 개면 어떨까요?',
        s: {N: 4}, b: {N: 100}, ui: {mix: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '모두 왼쪽일 확률을<br>약 1000분의 1로 맞춰 보세요', p: '입자의 수를 정하고 확인을 눌러 보세요. 2를 몇 번 곱하면 1000쯤 될까요?',
            s: {N: 4}, b: {N: 4}, show: [], ui: {mix: 1}, btn: '확인', ok: m => cnt(m.s) === 10, yes: '맞았어요. 1024분의 1이에요', yp: '2를 열 번 곱하면 1024예요. 스무 개면 그것의 1024배라서 104만 번에 한 번이에요. 조금만 늘려도 금세 드물어져요.',
            no: ({s}) => (cnt(s) < 10 ? `${big(M.ways(cnt(s)))}분의 1이에요. 아직 자주 모여요.` : `${big(M.ways(cnt(s)))}분의 1이에요. 너무 드물어요.`),
          },
          {
            h: '물에 퍼진 잉크는<br>왜 다시 모이지 않을까요?', p: '잉크 알갱이도 물속에서 아무 방향으로나 움직여요.',
            s: {N: 100}, b: {N: 100}, show: [], lit: [], keep: 1, fix: 1, ui: {ink: 1}, after: {ink: 2}, ask: ['에너지가 모자라서', '그럴 확률이 너무 작아서', '물이 밀어내서'], ok: 1,
            yes: '맞았어요. 확률이 너무 작아서예요', yp: '모이는 것을 막는 힘은 없어요. 모인 배열이 퍼진 배열에 견주면 없는 것이나 마찬가지라서 일어나지 않아요.',
            why: ['퍼질 때 에너지를 쓰지 않았어요. 모일 때도 에너지는 모자라지 않아요.', '', '물 분자는 모든 방향에서 똑같이 부딪쳐요. 한쪽으로만 밀지 않아요.'],
          },
          {
            h: '새 카드 52장을 계속 섞으면<br>처음 순서로 돌아올까요?', p: '새로 산 카드는 A부터 K까지 순서대로 있어요.',
            s: {N: 100}, b: {N: 100}, show: [], lit: [], keep: 1, fix: 1, ui: {deck: 1}, after: {deck: 2}, ask: ['52번쯤 섞으면 돌아온다', '섞을수록 순서에 가까워진다', '사실상 돌아오지 않는다'], ok: 2,
            yes: '맞았어요. 사실상 돌아오지 않아요', yp: '순서대로인 배열은 한 가지인데 뒤섞인 배열은 셀 수 없이 많아요. 방이 저절로 어질러지기만 하는 것도 비슷해요.',
            why: ['장수와 섞는 횟수는 상관이 없어요. 늘어놓는 방법이 몇 가지인지 생각해 보세요.', '섞는 손은 순서를 알지 못해요. 순서대로인 배열이 특별히 잘 나올 까닭이 없어요.', ''],
          },
        ],
      },
    ],
    enter(m) { const q = m.mem; q.n = 0; q.p = crowd(); q.log = []; q.clk = 0; if (still) q.p.forEach((p, i) => { p.x = rnd(i, 8); }); },
    tick(m, e) {
      const q = m.mem, {ui} = m; if (ui.two || ui.four) shuffle(q, e, .62); if (ui.mix) shuffle(q, e, 1);
      if (ui.open && q.p) {
        const shut = m.t < 2.3, v = .4; for (const p of q.p) { p.x += cos(p.a) * v * e; p.y += sin(p.a) * v * 1.5 * e; if (rnd(p.x * 99, p.y * 99) < e * .8) p.a = Math.random() * TAU; const hi = shut ? .485 : .99; if (p.x < .01 || p.x > hi) { p.a = PI - p.a; p.x = clamp(p.x, .01, hi); } if (p.y < .02 || p.y > .98) { p.a = -p.a; p.y = clamp(p.y, .02, .98); } }
        q.clk += e; if (q.clk > .12) { q.clk = 0; q.log.push(q.p.filter(p => p.x < .5).length); if (q.log.length > 121) q.log.shift(); }
      }
    },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.film) film(g, w, h, m, ui.film === 2); else if (ui.open) spread(g, w, h, m); else if (ui.two) two(g, w, h, m); else if (ui.four) four(g, w, h, m); else if (ui.many) many(g, w, h, m); else if (ui.wait) ladder(g, w, h, m); else if (ui.ink) inkq(g, w, h, m, ui.ink === 2); else if (ui.deck) cards(g, w, h, m, ui.deck === 2); else mixer(g, w, h, m);
    },
  };

  /* ══ 2. 열의 이동 ══ */
  const sg = v => `${v > .04 ? '+' : v < -.04 ? '−' : ''}${abs(v).toFixed(1)}`, f1 = v => v.toFixed(1), deg = K => `${num(K - 273)} °C`;
  const X1 = s => M.lose(s.a), Y1 = s => M.gain(s.z), S1 = s => M.total(s.a, s.z), flows = s => s.a > s.z + 1, stuck = s => abs(s.a - s.z) <= 1;
  /* 떨리는 알갱이가 든 덩어리 */
  const lump = (g, x, y, w2, h2, T, m, n) => {
    const {small} = m, d = small ? 7 : 16, c = heat(T); pen.area(g, [[x, y], [x + d, y - d], [x + w2 + d, y - d], [x + w2, y]], 'rgba(120,110,130,.35)'); pen.area(g, [[x + w2, y], [x + w2 + d, y - d], [x + w2 + d, y + h2 - d], [x + w2, y + h2]], 'rgba(90,80,100,.35)'); pen.box(g, x, y, w2, h2, 3, c.replace('rgb', 'rgba').replace(')', ',.2)')); frame(g, x, y, w2, h2, 3, c, small ? 2 : 3);
    const nx = 5, ny = 4, a = (T / 600) ** .8 * min(w2 / nx, h2 / ny) * .24, r = min(w2 / nx, h2 / ny) * .25; for (let i = 0; i < nx * ny; i++) { const f = still ? i : m.t * (9 + rnd(i, 3) * 4) + i * 2.1; pen.dot(g, x + (i % nx + .5) * w2 / nx + sin(f) * a, y + (floor(i / nx) + .5) * h2 / ny + cos(f * 1.13 + i) * a, r, c); }
    pen.chip(g, `${num(T)} K`, x + w2 / 2, y - d - (small ? 14 : 24), small ? 14 : 20, {c}); if (!small) pen.text(g, `${n} · ${deg(T)}`, x + w2 / 2, y + h2 + 24, 16, {c: C.soft}); else pen.text(g, n, x + w2 / 2, y + h2 + 12, 13, {c: C.soft});
  };
  /* 줄고 늘어난 엔트로피 막대 */
  const tally = (g, x, y, w2, h2, m, o) => {
    const {small} = m, px = small ? 13 : 16; card(g, x, y, w2, h2, small ? 8 : 12); const t = y + (small ? 26 : 44), b = y + h2 - (small ? 8 : 16), mid = (t + b) / 2, H = (b - t) / 2 - (small ? 15 : 24), Y = v => mid - v / 6 * H, n = o.L.length, cw = (w2 - (small ? 10 : 28)) / n, k = still ? 1 : ease((m.t - .3) / .9); pen.text(g, small ? '엔트로피(J/K)' : '엔트로피의 변화 (J/K)', x + w2 / 2, y + (small ? 13 : 24), px, {halo: 0, w: 600, c: C.ink});
    o.L.forEach(([v, c, name], i) => { const X = x + (small ? 5 : 14) + (i + .5) * cw, V = v * k, bw = min(cw * .62, small ? 34 : 62); if (v == null) return; pen.box(g, X - bw / 2, min(mid, Y(V)), bw, max(2, abs(Y(V) - mid)), 3, c); pen.text(g, sg(v), X, Y(V) + (v < 0 ? 1 : -1) * (small ? 9 : 15), small ? 14 : 20, {halo: 0, w: 600, c}); pen.text(g, name, X, mid + (v < 0 ? -1 : 1) * (small ? 10 : 16), px, {halo: 0, c: C.soft}); }); pen.line(g, [[x + (small ? 5 : 14), mid], [x + w2 - (small ? 5 : 14), mid]], '#8b97a2', 1.8);
  };
  const pair = (g, w, h, m) => {
    const {s, ui, small} = m, Z = zone(m); pen.fade(g, 0, 0, w, h, '#fbece2', '#fffaf6'); const tw = small ? 132 : 246, gx = Z.x1 - tw, W = gx - Z.x0 - (small ? 14 : 44), lw = W * .4, lh = Z.H * (small ? .46 : .5), y = Z.y0 + Z.H * (small ? .3 : .3), x1 = Z.x0 + (small ? 2 : 6), x2 = Z.x0 + W - lw, a = s.a, z = s.z; lump(g, x1, y, lw, lh, a, m, '주는 쪽'); lump(g, x2, y, lw, lh, z, m, '받는 쪽');
    pen.box(g, x1 + lw, y + lh * .3, x2 - x1 - lw, lh * .4, 0, '#e3d5cb'); const g0 = x1 + lw * .55, g1 = x2 + lw * .45, ok = flows(s) || ui.force, n = 6; if (ok) for (let i = 0; i < n; i++) { const u = (i / n + (still ? 0 : m.t * .22)) % 1; pen.dot(g, mix(g0, g1, u), y + lh * .5 + sin(i * 2.4 + u * 5) * lh * .08, small ? 4 : 8, '#fff'); pen.dot(g, mix(g0, g1, u), y + lh * .5 + sin(i * 2.4 + u * 5) * lh * .08, small ? 3 : 6.4, HOT); }
    const cx = (x1 + lw + x2) / 2; pen.chip(g, stuck(s) ? '멈춤' : '1200 J', cx, y + lh * .5 - (small ? 26 : 50), small ? 13 : 18, {c: HOTT}); if (!flows(s) && !stuck(s)) { const r = small ? 13 : 26, Y = y + lh * .5; for (const d of [-1, 1]) pen.line(g, [[cx - r, Y - r * d], [cx + r, Y + r * d]], '#fff', small ? 8 : 15); for (const d of [-1, 1]) pen.line(g, [[cx - r, Y - r * d], [cx + r, Y + r * d]], C.red, small ? 4.4 : 9); pen.text(g, small ? '저절로는 안 돼요' : '저절로는 일어나지 않아요', cx + (small ? 0 : 6), y + lh + (small ? 28 : 56), small ? 13 : 18, {w: 600, c: C.red}); }
    const L = [[-X1(s), LOSS, small ? '주는' : '주는 쪽'], [Y1(s), GAIN, small ? '받는' : '받는 쪽'], [S1(s), SUM, '전체']]; tally(g, gx, Z.y0, tw, Z.H, m, {L: ui.n === 1 ? [L[0]] : ui.n === 2 ? L.slice(0, 2) : L});
  };
  /* 시장과 도서관의 재채기 */
  const person = (g, x, y, s, c, hair, o = {}) => { pen.area(g, [[x - s * .5, y], [x - s * .4, y - s * .62], [x + s * .4, y - s * .62], [x + s * .5, y]], c); pen.dot(g, x, y - s * .92, s * .32, '#f3cba6'); g.beginPath(); g.arc(x, y - s * .97, s * .33, PI * (o.turn ? .92 : 1.02), PI * (o.turn ? 1.85 : 1.98)); g.fillStyle = hair; g.fill(); if (s > 20) for (const d of [-.1, .12]) pen.dot(g, x + s * (d + (o.look || 0) * .08), y - s * .9, s * .035, '#3a2b24'); };
  const noisy = (g, w, h, m) => {
    const {small} = m, Z = zone(m), gap = small ? 6 : 18, cw = (Z.W - gap) / 2, t = still ? .7 : m.t, px = small ? 13 : 17, u = still ? .45 : (t % 2.6) / 2.6, H = Z.H - (small ? 22 : 40); pen.fade(g, 0, 0, w, h, '#f6efe8', '#fffdfb');
    [0, 1].forEach(i => {
      const x = Z.x0 + i * (cw + gap), y = Z.y0, yb = y + H, k = small ? .52 : 1; g.save(); g.beginPath(); g.roundRect(x, y, cw, H, small ? 8 : 14); g.clip(); pen.fade(g, x, y, cw, H, i ? '#e6edf6' : '#ffe6cd', i ? '#f3f0ea' : '#fff4e3'); pen.box(g, x, yb - H * .16, cw, H * .16, 0, i ? '#cdb698' : '#e0b98c'); const cx = x + cw * .5, cy = yb - H * .34;
      if (!i) {
        for (let j = 0; j < 3; j++) { const X = x + cw * (.03 + j * .33), W = cw * .29; pen.box(g, X, y + H * .2, W, H * .2, 0, '#fff7ea'); for (let q = 0; q < 6; q++) pen.box(g, X + q * W / 6, y + H * .12, W / 6, H * .1, 0, q % 2 ? '#fff' : ['#d9534a', '#3f8f5b', '#e0962b'][j]); for (let q = 0; q < 5; q++) pen.dot(g, X + W * (.14 + q * .18), y + H * .37, 6 * k, ['#e2703a', '#d23b3b', '#79b04e'][(q + j) % 3]); }
        for (let r = 0; r < 3; r++) for (let j = 0; j < 7 - r % 2; j++) { const q = r * 7 + j, X = x + cw * ((j + .5 + r % 2 * .5) / 7), Y = yb - H * (.27 - r * .11) + sin(t * 5 + q * 1.9) * 2.4 * k; person(g, X, Y, 32 * k, ['#5f86c4', '#c8674f', '#6fa06a', '#b98a3a', '#8a6bb0'][q % 5], ['#3a2b24', '#6b4a2f', '#1f1a18'][q % 3], {look: sin(q * 3)}); if (!((q * 7) % 5)) { const P = [X + 16 * k, Y - 52 * k + sin(t * 3 + q) * 2]; pen.box(g, P[0] - 11 * k, P[1] - 8 * k, 24 * k, 15 * k, 6 * k, '#fff'); for (const d of [-5, 1, 7]) pen.dot(g, P[0] + d * k, P[1], 1.7 * k, '#7c8b97'); } }
      } else {
        for (let j = 0; j < 2; j++) { const X = x + cw * (.05 + j * .5), W = cw * .4; pen.box(g, X, y + H * .07, W, H * .36, 3, '#a9794f'); for (let r = 0; r < 2; r++) { const Y = y + H * (.1 + r * .165); pen.box(g, X + 5 * k, Y, W - 10 * k, H * .14, 1, '#7d5433'); for (let q = 0; q < 11; q++) { const bh = H * (.09 + rnd(q + r * 11, j + 2) * .04); pen.box(g, X + 8 * k + q * (W - 16 * k) / 11, Y + H * .14 - bh, (W - 16 * k) / 11 - 1.6, bh, 1, ['#c8674f', '#5f86c4', '#6fa06a', '#d9b04a', '#8a6bb0'][(q * 3 + r + j) % 5]); } } }
        const see = u > .22 && u < .92; for (const [a, d] of [[.16, 1], [.84, -1]]) { person(g, x + cw * a, yb - H * .16, 42 * k, d > 0 ? '#5f86c4' : '#6fa06a', d > 0 ? '#3a2b24' : '#6b4a2f', {look: see ? d * 1.4 : 0}); if (see) pen.text(g, '!', x + cw * a, yb - H * .16 - 74 * k, small ? 20 : 34, {w: 600, c: C.red}); } pen.box(g, x + cw * .04, yb - H * .2, cw * .26, H * .05, 3, '#b98a5a'); pen.box(g, x + cw * .7, yb - H * .2, cw * .26, H * .05, 3, '#b98a5a');
      }
      /* 재채기하는 사람 */
      person(g, cx, yb - H * .06, 46 * k, '#d9640c', '#3a2b24', {}); if (u < .75) for (let j = 0; j < 3; j++) { const R = (u * 1.5 - j * .14) * cw * .55; if (R > 4) { g.save(); g.globalAlpha = (i ? .75 : .3) * clamp(1 - u, 0, 1); ring(g, cx, yb - H * .06 - 42 * k, R, HOT, small ? 2 : 4); g.restore(); } } if (u < .5) pen.chip(g, '에취!', cx, yb - H * .06 - 84 * k, small ? 13 : 18, {c: HOTT}); g.restore();
      pen.text(g, i ? (small ? '도서관: 모두 놀라요' : '조용한 도서관에서는 모두 놀라요') : small ? '시장: 아무도 몰라요' : '시끄러운 시장에서는 아무도 몰라요', cx, yb + (small ? 13 : 24), px, {w: 600, c: i ? COLD : HOTT});
    });
  };
  /* 커피 한 잔 */
  const coffee = (g, w, h, m, on) => {
    const {small} = m, Z = zone(m), k = small ? .5 : 1, t = still ? 1 : m.t, cx = Z.x0 + Z.W * .5, yb = Z.y1 - (small ? 12 : 26); pen.fade(g, 0, 0, w, yb, '#e6ecf4', '#fbf7f2'); pen.fade(g, 0, yb - 12 * k, w, h - yb + 12 * k, '#d3ae88', '#c29a72'); veil(g, m.A.x0, h, '248,249,251');
    for (let i = 0; i < 46; i++) { const X = Z.x0 + rnd(i, 1) * Z.W + sin(t * 1.3 + i) * 7 * k, Y = Z.y0 + rnd(i, 2) * (yb - Z.y0 - 30 * k) + cos(t * 1.1 + i * 2) * 7 * k; pen.dot(g, X, Y, 4 * k, '#a9bccd'); }
    oval(g, cx, yb + 1, 150 * k, 15 * k, 'rgba(70,40,20,.2)'); oval(g, cx, yb - 5 * k, 138 * k, 13 * k, '#fff'); ring(g, cx + 96 * k, yb - 82 * k, 34 * k, '#d8d2c8', 18 * k); ring(g, cx + 96 * k, yb - 82 * k, 34 * k, '#fdfdfb', 14 * k); g.beginPath(); g.moveTo(cx - 100 * k, yb - 150 * k); g.bezierCurveTo(cx - 98 * k, yb - 40 * k, cx - 66 * k, yb - 8 * k, cx - 40 * k, yb - 8 * k); g.lineTo(cx + 40 * k, yb - 8 * k); g.bezierCurveTo(cx + 66 * k, yb - 8 * k, cx + 98 * k, yb - 40 * k, cx + 100 * k, yb - 150 * k); g.closePath(); g.fillStyle = '#fdfdfb'; g.fill(); g.strokeStyle = '#d8d2c8'; g.lineWidth = 2; g.stroke(); oval(g, cx, yb - 150 * k, 100 * k, 17 * k, '#efe9df'); oval(g, cx, yb - 149 * k, 88 * k, 13 * k, '#6b4326');
    if (on) for (const d of [-44, 44]) { const P = []; for (let i = 0; i <= 14; i++) P.push([cx + d * k + sin(i * .55 + d - t * 2.4) * 9 * k, yb - (168 + i * 5) * k]); pen.line(g, P, 'rgba(150,140,140,.4)', 6 * k); }
    for (const [a, b] of [[-1, .35], [-1, -.35], [1, .35], [1, -.35], [0, -1]]) { const L = Math.hypot(a, b), d = [a / L, b / L], p = [cx + d[0] * 118 * k, yb - 105 * k + d[1] * 80 * k], q = [cx + d[0] * 215 * k, yb - 105 * k + d[1] * 175 * k], f = still ? 0 : sin(t * 3) * 6 * k; on ? pen.arrow(g, p[0], p[1], q[0] + d[0] * f, q[1] + d[1] * f, HOT, 8 * k) : pen.arrow(g, q[0], q[1], p[0] + d[0] * f, p[1] + d[1] * f, '#9a8fb8', 8 * k); }
    pen.chip(g, on ? '열은 언제나 커피에서 공기로' : '공기의 열이 커피로?', cx, Z.y0 + (small ? 13 : 24), small ? 14 : 20, {c: on ? HOTT : C.ink}); pen.text(g, on ? (small ? '뜨거운 커피' : '뜨거운 커피') : '식은 커피', cx, yb - 78 * k, small ? 14 : 22, {halo: 0, w: 600, c: on ? HOTT : C.soft});
  };
  const wave = (g, a, b, c, wd, m, n = 5, amp = .07) => { const d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d), u = [-d[1] / L, d[0] / L], Q = []; for (let i = 0; i <= 36; i++) { const k = i / 36, z = sin(k * n * 2.2 - (still ? 0 : m.t * 5)) * L * amp * (1 - (k > .85 ? (k - .85) / .15 : 0)); Q.push([a[0] + d[0] * k * .9 + u[0] * z, a[1] + d[1] * k * .9 + u[1] * z]); } pen.line(g, Q, c, wd); pen.arrow(g, Q.at(-2)[0], Q.at(-2)[1], b[0], b[1], c, wd); };
  /* 부엌의 냉장고. ajar 는 문을 연 모습 */
  const kitchen = (g, w, h, m, on, ajar) => {
    const {small} = m, Z = zone(m), k = small ? .5 : 1, yb = Z.y1 - (small ? 10 : 24), H = min(yb - Z.y0 - (small ? 2 : 10), 420), fw = H * .5, fx = Z.x0 + Z.W * (ajar ? .52 : .4) - fw / 2, y = yb - H, F = M.FRIDGE, px = small ? 13 : 18, warm = ajar && on;
    pen.fade(g, 0, 0, w, yb, warm ? '#ffd9b8' : '#f1ece4', warm ? '#fff0e2' : '#fdfbf8'); for (let i = 1; i < 6; i++) pen.line(g, [[0, Z.y0 + (yb - Z.y0) * i / 6], [w, Z.y0 + (yb - Z.y0) * i / 6]], 'rgba(160,140,120,.13)', 1.4); pen.fade(g, 0, yb, w, h - yb, '#d9c3a6', '#c9b08f'); veil(g, m.A.x0, h, warm ? '255,241,228' : '250,247,243');
    if (!ajar) { const X = fx - (small ? 52 : 120), Y = y + H * .62; pen.line(g, [[X, Y], [X + 6 * k, Y + 60 * k], [fx - 34 * k, yb - 16 * k], [fx, yb - 22 * k]], '#76838f', 5 * k); pen.box(g, X - 19 * k, Y - 22 * k, 38 * k, 40 * k, 6 * k, '#fff'); frame(g, X - 19 * k, Y - 22 * k, 38 * k, 40 * k, 6 * k, '#c9d1d8', 1.6); pen.box(g, X - 9 * k, Y - 11 * k, 18 * k, 18 * k, 4 * k, '#5d6a76'); }
    pen.box(g, fx, y, fw, H, 10 * k, '#dfe5ea'); pen.box(g, fx + 9 * k, y + 9 * k, fw - 18 * k, H - 24 * k, 6 * k, '#cfe4f5'); pen.box(g, fx + 9 * k, y + 9 * k, fw - 18 * k, H * .22, 4 * k, '#e9f4fc'); for (const r of [.24, .46, .68]) pen.box(g, fx + 9 * k, y + H * r, fw - 18 * k, 4 * k, 0, '#9db8cc');
    const S = (X, Y) => [fx + fw * X, y + H * Y]; for (const [X, Y, c, r] of [[.22, .43, '#79b04e', 11], [.36, .43, '#d23b3b', 10], [.72, .43, '#e0962b', 11]]) { const p = S(X, Y); pen.dot(g, p[0], p[1], r * k, c); } { const p = S(.5, .68); pen.box(g, p[0] - 11 * k, p[1] - 44 * k, 22 * k, 44 * k, 3 * k, '#fff'); pen.box(g, p[0] - 11 * k, p[1] - 28 * k, 22 * k, 13 * k, 0, '#4d8fd1'); const r = S(.24, .68); pen.box(g, r[0] - 16 * k, r[1] - 18 * k, 34 * k, 18 * k, 3 * k, '#e7b56a'); } { const p = S(.25, .92); pen.box(g, p[0] - 18 * k, p[1] - 30 * k, 110 * k, 30 * k, 4 * k, '#8fb96a'); }
    /* 뒤쪽 방열판 */
    const bx = fx + fw + 4 * k; pen.box(g, bx, y + H * .2, 14 * k, H * .7, 3 * k, '#6b7885'); for (let i = 0; i < 9; i++) pen.line(g, [[bx + 2 * k, y + H * (.24 + i * .075)], [bx + 24 * k, y + H * (.24 + i * .075)]], '#c8553d', 4 * k);
    if (ajar) { pen.area(g, [[fx, y], [fx - fw * .34, y + 16 * k], [fx - fw * .34, yb + 6 * k], [fx, yb]], '#eef2f5'); pen.line(g, [[fx, y], [fx - fw * .34, y + 16 * k], [fx - fw * .34, yb + 6 * k], [fx, yb]], '#b9c3cc', 2); wave(g, S(.3, .56), [fx - fw * .95, y + H * .62], '#4d8fd1', small ? 4 : 8, m); pen.text(g, '찬 공기', max(Z.x0 + (small ? 24 : 34), fx - fw * .95), y + H * .62 + (small ? 18 : 32), px, {w: 600, c: COLD}); } else { pen.chip(g, `안 −${f1(F.dc)} J/K`, fx + fw * .5, y + H * .13, small ? 14 : 20, {c: LOSS}); if (!small) pen.text(g, `${num(F.Qc)} J을 빼내요`, fx + fw * .5, y + H * .3, 16, {w: 600, c: '#2b5f9e'}); }
    const tx = bx + (small ? 56 : 120), W = Z.x1 - bx - 30 * k; if (on || ajar) { wave(g, [bx + 30 * k, y + H * .62], [bx + 30 * k + W * .5, y + H * .42], HOT, small ? 5 : 10, m); }
    if (ajar) { if (on) { pen.chip(g, small ? `뒤로 ${num(F.Qh)} J` : `뒤로 나온 열 ${num(F.Qh)} J`, min(tx + (small ? 10 : 30), Z.x1 - (small ? 46 : 100)), y + H * .3, px, {c: HOTT}); pen.chip(g, small ? `안에서 ${num(F.Qc)} J` : `안에서 빼낸 열 ${num(F.Qc)} J`, max(Z.x0 + (small ? 52 : 110), fx - fw * .6), y + H * .3, px, {c: COLD}); } else pen.text(g, '방은?', Z.x0 + (small ? 28 : 60), y + H * .2, small ? 18 : 32, {w: 600, c: C.ink}); }
    else if (on) { pen.chip(g, `밖 +${f1(F.dh)} J/K`, min(tx + (small ? 12 : 36), Z.x1 - (small ? 48 : 76)), y + H * .22, small ? 14 : 20, {c: GAIN}); pen.text(g, small ? `${num(F.Qh)} J` : `뒤로 ${num(F.Qh)} J을 내보내요`, min(tx + (small ? 12 : 36), Z.x1 - (small ? 40 : 108)), y + H * .22 + (small ? 22 : 36), px, {w: 600, c: HOTT}); pen.chip(g, `전체 +${f1(F.dh - F.dc)}`, min(tx + (small ? 12 : 36), Z.x1 - (small ? 40 : 60)), y + H * .85, px, {c: SUM}); pen.text(g, `${small ? '' : '전기 '}${num(F.W)} J`, fx - (small ? 52 : 120), y + H * .62 - (small ? 22 : 42), px, {w: 600, c: '#8a6410'}); }
    else pen.text(g, '밖은?', min(tx + (small ? 6 : 20), Z.x1 - 40), y + H * .45, small ? 20 : 36, {w: 600, c: HOTT});
  };

  const heatway = {
    k: '열의 이동', nick: '열과 엔트로피',
    s: {a: 400, z: 300}, b: {a: 400, z: 300}, act: 'a', cols: '1.1fr 1.1fr 1.15fr',
    n: {
      a: {i: 1, at: [0, 0], n: '열을 주는 쪽', u: 'K', min: 200, max: 600, step: 50, x0: 200, c: HOT, t: HOTT, tag: () => ''},
      z: {i: 1, at: [0, 1], n: '열을 받는 쪽', u: 'K', min: 200, max: 600, step: 50, x0: 200, c: COLD, tag: () => ''},
      x: {at: [1, 0], n: '잃은 엔트로피', u: 'J/K', d: 1, fmt: f1, c: LOSS, f: X1, lo: () => 0, tag: () => '', e: s => `1200 J ÷ ${tint(HOTT, `${num(s.a)} K`)}`},
      y: {at: [1, 1], n: '얻은 엔트로피', u: 'J/K', d: 1, fmt: f1, c: GAIN, f: Y1, lo: () => 0, tag: () => '', e: s => `1200 J ÷ ${tint(COLD, `${num(s.z)} K`)}`},
      S: {at: [2, .5], n: '전체 엔트로피 변화', u: 'J/K', d: 1, fmt: sg, c: SUM, f: S1, lo: () => -4.4, hi: () => 4.4, tag: () => '', e: s => `${tint(GAIN, f1(Y1(s)))} − ${tint(LOSS, f1(X1(s)))}`},
    },
    l: [['a', 'x', '온도로 나누면'], ['z', 'y', '차가울수록 커요'], ['x', 'S', '잃은 만큼 빼고'], ['y', 'S', '얻은 만큼 더해요']],
    steps: [
      {
        k: '예상', h: '식은 커피가 공기의 열을 모아<br>저절로 뜨거워질 수 있을까요?', p: '방 안의 공기도 열에너지를 갖고 있어요. 그 열이 커피로 조금만 옮겨 오면 돼요.',
        s: {a: 400, z: 300}, show: [], fix: 1, ui: {cup: 1}, ask: ['에너지가 모자라서 안 된다', '에너지는 되지만 저절로는 안 된다', '오래 두면 언젠가 된다'],
        a: {h: '에너지는 충분한데<br>저절로는 안 돼요', show: [], ui: {cup: 2}, p: ['방 안 공기의 에너지는 커피를 데우고도 남아요. 그래도 그쪽으로는 흐르지 않아요.', '맞아요. 에너지는 그대로 보존되니까 어긋나지 않아요. 방향을 정하는 것은 다른 것이에요.', '아무리 오래 두어도 방 온도에서 멈춰요. 에너지가 모자라서는 아니에요.']},
        go: '무엇이 방향을 정할까요?',
      },
      {
        k: '주는 쪽', h: '열을 준 쪽은<br>엔트로피가 줄어요', p: '열을 잃으면 알갱이의 움직임이 줄어서 배열의 수도 적어져요. 옮겨 간 열을 그쪽 온도로 나누면 엔트로피가 얼마나 변했는지 나와요.',
        s: {a: 400, z: 300}, show: ['x'], lit: ['a', 'x'], fix: 1, ui: {n: 1},
      },
      {
        k: '받는 쪽', h: '같은 재채기라도<br>조용한 곳에서 더 크게 들려요', p: '뜨거운 쪽은 이미 시끄러운 시장이고 차가운 쪽은 조용한 도서관이에요. 똑같은 1200 J이 들어와도 차가운 쪽의 엔트로피가 더 크게 변해요.',
        s: {a: 400, z: 300}, act: 'z', show: ['x', 'y'], lit: ['x', 'y', 'z'], fix: 1, ui: {ach: 1},
      },
      {
        k: '더하기', h: '잃은 것보다 얻은 것이 커서<br>전체는 늘어나요', p: '3.0을 잃고 4.0을 얻었어요. 열이 뜨거운 곳에서 찬 곳으로 흐르면 언제나 전체 엔트로피가 늘어나요.',
        s: {a: 400, z: 300}, lit: ['x', 'y', 'S'], fix: 1, ui: {n: 3},
      },
      {
        k: '거꾸로', h: '찬 곳에서 뜨거운 곳으로 가면<br>전체가 줄어들어요', p: '저절로 일어나는 변화에서 전체 엔트로피는 줄어들지 않아요. 이것을 <b>열역학 제2법칙</b>이라고 해요. 그래서 식은 커피는 저절로 뜨거워지지 않아요.',
        s: {a: 300, z: 400}, b: {a: 300, z: 400}, lit: ['a', 'z', 'S'], fix: 1, ui: {n: 3},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (stuck(s) ? '온도가 같으면<br>열이 저절로 흐르지 않아요' : flows(s) ? `전체가 ${f1(S1(s))} J/K 늘어서<br>저절로 일어나요` : `전체가 ${f1(-S1(s))} J/K 줄어서<br>저절로 일어나지 않아요`), p: '두 온도를 바꿔 보세요. 덩어리가 아주 커서 1200 J이 옮겨 가도 온도는 거의 그대로라고 봐요.',
        s: {a: 500, z: 250}, b: {a: 400, z: 300}, ui: {n: 3},
      },
      {
        k: '문제', tasks: [
          {
            h: '전체 엔트로피가 2.0 J/K<br>늘어나게 해 보세요', p: '받는 쪽은 300 K 그대로예요. 주는 쪽의 온도를 정하고 확인을 눌러 보세요.',
            s: {a: 350, z: 300}, b: {a: 350, z: 300}, show: ['y'], fix: ['z'], ui: {n: 2}, after: {n: 3}, btn: '확인', ok: m => abs(S1(m.s) - 2) < .05, yes: '맞았어요. 600 K이에요', yp: '받는 쪽이 4.0을 얻으니 주는 쪽은 2.0만 잃어야 해요. 1200 J을 600 K으로 나누면 2.0이에요.',
            no: ({s}) => `전체 변화가 ${sg(S1(s))} J/K이에요. ${S1(s) < 2 ? '주는 쪽이 덜 잃어야 해요.' : '주는 쪽이 더 잃어야 해요.'}`,
          },
          {
            h: '냉장고 안은 엔트로피가 줄어요<br>법칙에 어긋날까요?', p: '냉장고는 찬 안쪽의 열을 더운 부엌으로 옮겨요. 전기를 써서요.',
            s: {a: 300, z: 400}, b: {a: 300, z: 400}, show: [], lit: [], keep: 1, fix: 1, ui: {ref: 1}, after: {ref: 2}, ask: ['전기를 쓰면 법칙이 안 통한다', '밖의 엔트로피가 더 많이 늘어난다', '안이 좁아서 세지 않아도 된다'], ok: 1,
            yes: '맞았어요. 밖이 더 많이 늘어요', yp: '뒤쪽으로 빼낸 열에 전기로 쓴 열까지 더해서 내보내요. 안에서 4.0이 줄어도 밖에서 4.4가 늘어서 전체는 늘어나요.',
            why: ['전기를 써도 법칙은 그대로예요. 냉장고 뒤쪽을 만져 보세요.', '', '크기와 상관없이 다 세어야 해요. 냉장고 바깥도 함께 세어 보세요.'],
          },
          {
            h: '냉장고 문을 열어 두면<br>방이 시원해질까요?', p: '문과 창문을 꼭 닫은 부엌에서 냉장고 문만 활짝 열어 두었어요.',
            s: {a: 300, z: 400}, b: {a: 300, z: 400}, show: [], lit: [], keep: 1, fix: 1, ui: {ref: 1, ajar: 1}, after: {ref: 2, ajar: 1}, ask: ['시원해진다', '그대로이다', '오히려 더워진다'], ok: 2,
            yes: '맞았어요. 오히려 더워져요', yp: '앞으로 1080 J을 빼앗고 뒤로 1320 J을 내놓아요. 전기로 쓴 240 J만큼 방이 더워져요. 에어컨은 뒤쪽을 집 밖에 두어서 시원한 거예요.',
            why: ['앞은 시원하지요. 뒤쪽에서 나오는 열도 같은 방으로 들어와요.', '빼낸 열과 내놓은 열이 똑같지 않아요. 전기로 쓴 에너지도 어디론가 가야 해요.', ''],
          },
        ],
      },
    ],
    touch() {},
    draw(g, w, h, m) { const {ui} = m; if (ui.cup) coffee(g, w, h, m, ui.cup === 2); else if (ui.ach) noisy(g, w, h, m); else if (ui.ref) kitchen(g, w, h, m, ui.ref === 2, ui.ajar); else pair(g, w, h, m); },
  };
  Flow.add('M25-01', {parts: [scent, heatway]});
})();
