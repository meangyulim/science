/* X15-04 해밀턴 방정식: ① 진자의 각과 운동량을 두 축으로 한 지형도 위의 흐름 ② 조금씩 다른 진자 무리의 넓이.
   지형의 높이는 에너지 H, 점은 H 의 등고선을 따라 흐른다. 따로 밝히지 않으면 실제 빠르기다. 계산은 X15-04-model.js (ml² = 1 kg·m², mgl = 4 J) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X15_04;
  const {min, max, abs, round, floor, ceil, PI, cos, sin, sqrt, hypot, atan2} = Math, TAU = 2 * PI, RAD = PI / 180;
  const QC = C.green, PC = C.blue, WC = '#2a7f86', FC = C.red, HC = C.plum, AC = C.orange, AT = C.orangeT, GREY = '#7a8691', DOT = '#1d3d73';
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …]. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  const sheet = (g, b, small, c = '#fff') => { g.save(); g.shadowColor = 'rgba(60,55,40,.2)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, b.x, b.y, b.w, b.h, small ? 8 : 12, c); g.restore(); };
  const loop = (g, x, y, r, c, w = 2, dash) => { g.beginPath(); g.arc(x, y, max(0, r), 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const force = (g, x, y, X, Y, c, w = 6) => {
    const L = hypot(X - x, Y - y); if (L < 4) return;
    const u = [(X - x) / L, (Y - y) / L], n = [-u[1], u[0]], a = min(w * 2.4, L * .6), q = w / 2, b = w * 1.45, at = (d, e) => [x + u[0] * d + n[0] * e, y + u[1] * d + n[1] * e], P = [at(0, -q), at(L - a, -q), at(L - a, -b), at(L, 0), at(L - a, b), at(L - a, q), at(0, q)];
    pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3.2); pen.area(g, P, c);
  };
  const stage = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 8), y0 = A.y0 + (small ? 0 : 6); return {x: x0, y: y0, w: w - (small ? 6 : 24) - x0, h: h - y0 - (small ? 8 : 22)}; };
  const cut = (m, ...q) => { const S = stage(m), gap = m.small ? 6 : 16, W = S.w - gap * (q.length - 1), sum = q.reduce((a, b) => a + b); let x = S.x; return q.map(k => { const b = {x, y: S.y, w: W * k / sum, h: S.h}; x += b.w + gap; return b; }); };
  const D1 = '\u0307';
  const H = t => t.replace(/(.)\u0307/g, (_, a) => `<span style="position:relative">${a}<span aria-hidden="true" style="position:absolute;left:50%;top:${/[xyrpq]/.test(a) ? '.36em' : '.17em'};width:.14em;height:.14em;border-radius:50%;background:currentColor;margin-left:-.05em"></span></span>`);
  const room = (g, w, h) => pen.fade(g, 0, 0, w, h, '#eceae2', '#faf8f1');
  const note = (g, m, t, x, y, al = 'left') => pen.text(g, t, x, y, m.small ? 13 : 14, {al, c: C.soft, halo: 4});

  /* ══ 위상 평면 = 에너지의 지형도 ══ */
  const QM = 3.45, PM = 5.4, Hof = M.H, GROUND = [[0, [196, 224, 210]], [4, [226, 236, 208]], [8, [246, 238, 208]], [13, [240, 214, 184]], [22, [224, 182, 156]]];
  const tone = e => { let i = 0; while (i < GROUND.length - 2 && e >= GROUND[i + 1][0]) i++; const [a, A] = GROUND[i], [b, B] = GROUND[i + 1], k = clamp((e - a) / (b - a), 0, 1); return A.map((v, j) => v + (B[j] - v) * k); };
  /* 축과 눈금의 자리. o: q0, q1, p0, p1 보이는 범위 */
  const frame = (m, Q, o = {}) => { const {small} = m, q0 = o.q0 ?? -QM, q1 = o.q1 ?? QM, p0 = o.p0 ?? -PM, p1 = o.p1 ?? PM, l = Q.x + (small ? 25 : 46), r = Q.x + Q.w - (small ? 6 : 16), t = Q.y + (small ? 24 : 44), b = Q.y + Q.h - (small ? 34 : 56); return {l, r, t, b, q0, q1, p0, p1, kx: (r - l) / (q1 - q0), ky: (b - t) / (p1 - p0), X: q => l + (r - l) * (q - q0) / (q1 - q0), Y: p => b - (b - t) * (p - p0) / (p1 - p0)}; };
  const kept = new Map(), DPR = () => min(2, window.devicePixelRatio || 1);
  /* 바탕 그림은 한 번만 그려 두고 찍는다. kind: H 등고선과 흐름의 종류(field w, f, all) */
  const ground = (m, Q, o) => {
    const {small} = m, id = [Q.w.toFixed(1), Q.h.toFixed(1), small, o.kind, o.field, o.edge, o.q0, o.q1, o.p0, o.p1].join(); if (kept.has(id)) return kept.get(id); if (kept.size > 16) kept.clear();
    const d = DPR(), c = document.createElement('canvas'); c.width = round(Q.w * d); c.height = round(Q.h * d); const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); const F = frame(m, {x: 0, y: 0, w: Q.w, h: Q.h}, o), {l, r, t, b, X, Y} = F, px = small ? 13 : 15;
    pen.box(g, 0, 0, Q.w, Q.h, small ? 8 : 12, '#fff'); g.save(); g.beginPath(); g.rect(l, t, r - l, b - t); g.clip();
    const n = 64, i = document.createElement('canvas'); i.width = i.height = n; const v = i.getContext('2d'), D = v.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = F.q0 + (F.q1 - F.q0) * (x + .5) / n, p = F.p1 - (F.p1 - F.p0) * (y + .5) / n, z = o.kind === 'plain' ? [241, 243, 240] : tone(o.kind === 'K' ? p * p / 2 : Hof(q, p)), k = 4 * (y * n + x); D.data[k] = z[0]; D.data[k + 1] = z[1]; D.data[k + 2] = z[2]; D.data[k + 3] = 255; }
    v.putImageData(D, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(i, l, t, r - l, b - t);
    const row = E => { for (const s of [1, -1]) for (let k = -1; k <= 1; k++) { const L = []; if (o.kind === 'K') L.push([X(F.q0), Y(s * sqrt(2 * E))], [X(F.q1), Y(s * sqrt(2 * E))]); else { const a = M.reach(E); for (let j = 0; j <= 80; j++) { const q = -a + 2 * a * j / 80; L.push([X(q + TAU * k), Y(s * sqrt(max(0, 2 * (E - Hof(q, 0)))))]); } } pen.line(g, L, E === 8 && o.kind !== 'K' && o.edge ? HC : 'rgba(110,95,60,.4)', E === 8 && o.kind !== 'K' && o.edge ? (small ? 2 : 3.4) : small ? .9 : 1.4); } };
    if (o.kind !== 'plain') for (const E of o.kind === 'K' ? [.5, 2, 4.5, 8, 12.5] : [.5, 2, 4, 6, 8, 11, 15, 20]) row(E);
    if (o.field) { const nx = small ? 9 : 13, ny = small ? 7 : 9, dt = .095; for (let a = 0; a < nx; a++) for (let e = 0; e < ny; e++) { const q = F.q0 + (F.q1 - F.q0) * (a + .5) / nx, p = F.p0 + (F.p1 - F.p0) * (e + .5) / ny, dx = o.field === 'f' ? 0 : p * dt * F.kx, dy = o.field === 'w' ? 0 : -M.pdot(q) * dt * F.ky * -1, x = X(q), y = Y(p), L = hypot(dx, dy); if (L > 2) { const col = o.field === 'w' ? 'rgba(42,127,134,.75)' : o.field === 'f' ? 'rgba(194,58,43,.65)' : 'rgba(70,85,100,.55)'; pen.arrow(g, x - dx / 2, y + dy / 2, x + dx / 2, y - dy / 2, col, small ? 1.3 : 2.1); } } }
    pen.line(g, [[X(0), t], [X(0), b]], 'rgba(80,85,90,.55)', 1.3); pen.line(g, [[l, Y(0)], [r, Y(0)]], 'rgba(80,85,90,.55)', 1.3); g.restore(); g.strokeStyle = '#a7a58f'; g.lineWidth = 1.4; g.strokeRect(l, t, r - l, b - t);
    const deg = o.deg !== 0; if (deg) for (const v of small ? [-180, 0, 180] : [-180, -90, 0, 90, 180]) { const q = v * RAD; if (q >= F.q0 && q <= F.q1) pen.text(g, `${num(v)}°`, clamp(X(q), l + (small ? 12 : 8), r - (small ? 13 : 8)), b + (small ? 9 : 14), px, {halo: 0, c: C.soft}); }
    if (deg) for (const v of [-4, -2, 0, 2, 4]) if (v >= F.p0 && v <= F.p1) pen.text(g, num(v), l - (small ? 4 : 8), Y(v), px, {al: 'right', halo: 0, c: C.soft});
    pen.text(g, o.yn || (small ? '운동량 p' : '운동량 p (kg·m²/s)'), small ? 6 : 14, small ? 12 : 22, px, {al: 'left', halo: 0, w: 600, c: PC}); pen.text(g, o.xn || '각 θ', r, b + (small ? 23 : 38), px, {al: 'right', halo: 0, w: 600, c: QC}); kept.set(id, c); return c;
  };
  const plane = (g, m, Q, o = {}) => { g.save(); g.shadowColor = 'rgba(60,55,40,.2)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, Q.x, Q.y, Q.w, Q.h, m.small ? 8 : 12, '#fff'); g.restore(); g.drawImage(ground(m, Q, {kind: 'H', ...o}), Q.x, Q.y, Q.w, Q.h); return frame(m, Q, o); };
  const inside = (g, F, f) => { g.save(); g.beginPath(); g.rect(F.l, F.t, F.r - F.l, F.b - F.t); g.clip(); f(); g.restore(); };
  const spot = (g, m, F, q, p, c = DOT, a = 1) => { const r = m.small ? 5 : 8.5; for (const k of [0, -1, 1]) { const x = M.wrap(q) + TAU * k; if (x < F.q0 - .1 || x > F.q1 + .1) continue; g.save(); g.globalAlpha *= a; pen.dot(g, F.X(x), F.Y(p), r + 1.8, '#fff'); pen.dot(g, F.X(x), F.Y(p), r, c); g.restore(); } };
  /* 지나온 길. f(t) = [θ, p] */
  const trail = (g, m, F, f, a, b, c, w) => { const n = max(12, min(220, ceil((b - a) * 40))), L = [[]]; let last = null; for (let i = 0; i <= n; i++) { const [q, p] = f(a + (b - a) * i / n), k = round(q / TAU); if (last !== null && k !== last) { L[L.length - 1].push([F.X(q - TAU * last), F.Y(p)]); L.push([]); } last = k; L[L.length - 1].push([F.X(q - TAU * k), F.Y(p)]); } inside(g, F, () => { for (const P of L) if (P.length > 1) pen.line(g, P, c, w || (m.small ? 2.2 : 3.6)); }); };
  const contour = (g, m, F, E, c, w, one) => inside(g, F, () => { const a = M.reach(E); for (const s of one ? [one] : [1, -1]) for (let k = -1; k <= 1; k++) { if (abs(k) && E < 8) continue; const L = []; for (let j = 0; j <= 90; j++) { const q = -a * cos(PI * j / 90); L.push([F.X(q + TAU * k), F.Y(s * sqrt(max(0, 2 * (E - Hof(q, 0)))))]); } pen.line(g, L, c, w || (m.small ? 1.8 : 3)); } });
  /* 바탕을 흐르는 알갱이. 저마다 실제 운동 방정식대로 간다 */
  const spray = m => { const k = m.mem; if (!k.tr) { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; k.tr = Array.from({length: 84}, () => ({q: (r() * 2 - 1) * QM, p: (r() * 2 - 1) * PM, a: r() * 4, r})); } return k.tr; };
  const blow = (m, e) => { if (still || !m.mem.tr) return; for (const o of m.mem.tr) { [o.q, o.p] = M.step(o.q, o.p, e, 0); o.a += e; if (o.a > 4 || abs(o.q) > QM + .2) { o.q = (o.r() * 2 - 1) * QM; o.p = (o.r() * 2 - 1) * PM; o.a = 0; } } };
  const drops = (g, m, F) => { const {small} = m; inside(g, F, () => { for (const o of spray(m)) { const a = still ? .55 : min(1, o.a / .5, (4 - o.a) / .5) * .62; if (a <= 0) continue; const d = .11, q = o.q - o.p * d, p = o.p - M.pdot(o.q) * d; g.strokeStyle = `rgba(60,75,95,${a.toFixed(2)})`; g.lineWidth = small ? 1.4 : 2.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(F.X(q), F.Y(p)); g.lineTo(F.X(o.q), F.Y(o.p)); g.stroke(); } }); };

  /* ══ 진자 ══ 한 바퀴를 도는 막대 진자. θ 는 오른쪽이 + */
  const dial = (g, m, B, q, o = {}) => {
    const {small} = m, R = min(B.w, B.h) / 2 - (small ? 2 : 4), cx = B.x + B.w / 2, cy = B.y + B.h / 2, r = o.r || clamp(R * .13, 5, 17), L = R - r - (small ? 3 : 8), at = (a, l = L) => [cx + sin(a) * l, cy + cos(a) * l];
    g.save(); g.shadowColor = 'rgba(60,55,40,.24)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.dot(g, cx, cy, R, '#fffdf6'); g.restore(); loop(g, cx, cy, R - 1, '#c8b98f', small ? 2 : 4); for (let i = 0; i < 24; i++) { const a = i * PI / 12, k = i % 6 === 0; pen.line(g, [at(a, R - (small ? 3 : 5)), at(a, R - (k ? R * .1 : R * .06) - (small ? 3 : 5))], k ? '#8d7c4d' : '#cfc3a0', k ? (small ? 1.6 : 2.4) : 1); }
    pen.line(g, [at(0, R * .16), at(0, L)], 'rgba(140,125,80,.45)', small ? 1 : 1.6, [4, 4]);
    if (o.arc) { const n = 24, a = o.arc, P = []; for (let i = 0; i <= n; i++) P.push(at(a * i / n, R * .3)); pen.line(g, P, QC, small ? 2 : 3.4); }
    for (const [a, al, c] of o.ghost || []) { pen.line(g, [[cx, cy], at(a)], `rgba(110,95,60,${al})`, small ? 1 : 1.8); pen.dot(g, ...at(a), r * .62, c || `rgba(29,61,115,${al})`); }
    if (q != null) { const p = at(q); pen.line(g, [at(q + PI, R * .1), p], '#8d6f3a', small ? 3 : 5.4); pen.line(g, [at(q + PI, R * .1), p], '#d3b16a', small ? 1.4 : 2.6); pen.ball(g, ...p, r, o.c || '#3b5f9e'); }
    pen.dot(g, cx, cy, small ? 3.4 : 6, '#5d5136'); pen.dot(g, cx, cy, small ? 1.3 : 2.4, '#f2e6c4');
    /* 접선 쪽 화살표. v 가 + 면 θ 가 커지는 쪽 */
    if (o.v) for (const [v, c, d] of o.v) { const p = at(q, L + (d || 0)), l = v * (small ? 1 : 1); force(g, ...p, p[0] + cos(q) * l, p[1] - sin(q) * l, c, small ? 3.4 : 6); }
    return {at, cx, cy, R, L, r};
  };
  const degs = q => `${num(M.wrap(q) / RAD)}°`;

  /* 시간에 따라 적히는 줄 */
  const strips = (g, m, Q, W, u, rows) => {
    const {small} = m, px = small ? 13 : 15, n = rows.length; sheet(g, Q, small); const l = Q.x + (small ? 9 : 20), r = Q.x + Q.w - (small ? 9 : 20), rh = (Q.h - (small ? 6 : 14)) / n;
    rows.forEach((R, i) => {
      const y0 = Q.y + (small ? 3 : 7) + rh * i, t = y0 + (small ? 21 : clamp(rh * .42, 28, 40)), b = y0 + rh - (small ? 5 : 10), Y = v => b - (b - t) * (clamp(v, R.lo, R.hi) - R.lo) / (R.hi - R.lo), X = q => l + (r - l) * q / W, y1 = y0 + (small ? 11 : clamp(rh * .22, 14, 20)); g.save(); g.globalAlpha = R.a ?? 1;
      if (i) pen.line(g, [[l, y0], [r, y0]], '#e3e8ee', 1.4); pen.text(g, R.n, l, y1, px, {al: 'left', halo: 0, w: 600, c: R.c}); if (R.v) pen.text(g, R.v, r, y1, px, {al: 'right', halo: 0, w: 600, c: R.vc || C.ink}); pen.box(g, l, t - 2, r - l, b - t + 4, 3, '#f6f5ef'); if (R.lo < 0) pen.line(g, [[l, Y(0)], [r, Y(0)]], '#cbc8ba', 1.3, [4, 4]);
      const L = [], N = 110; for (let j = 0; j <= N; j++) { const q = W * j / N; if (q > u) break; L.push([X(q), Y(R.f(q))]); } L.push([X(u), Y(R.f(u))]); pen.line(g, L, R.c, small ? 2.4 : 3.8); pen.dot(g, X(u), Y(R.f(u)), small ? 4 : 6.5, R.c); g.restore();
    });
  };

  /* ══ 1. 위상 그림 ══ */
  const Eof = s => M.H(s.q * RAD, s.p), sg = (x, d = 1) => (abs(x) < .5 * 10 ** -d ? '0' : trim(x, d)), over = s => Eof(s) > 8 + 1e-9;
  const TRIO = [[sqrt(12), '#2360c4', '6 J'], [4, HC, '8 J'], [sqrt(20), AC, '10 J']], RACE = [[30, '#2a7f86'], [90, '#2360c4'], [150, HC], [170, AC]];
  const map = {
    k: '위상 그림', nick: '위상 평면',
    s: {q: 60, p: 0}, b: {q: 60, p: 0}, act: 'p', cols: '1.1fr .95fr 1fr 1.15fr',
    n: {
      q: {i: 1, at: [0, 0], n: '처음 각 θ', u: '°', min: -180, max: 180, step: 5, x0: -180, c: QC, tag: () => ''},
      p: {i: 1, at: [0, 1], n: '처음 운동량 p', u: 'kg·m²/s', min: -5, max: 5, step: .1, d: 1, x0: -5, fmt: x => trim(x, 1), c: PC, tag: () => ''},
      H: {at: [1, .5], n: '에너지 H', u: 'J', d: 1, fmt: x => trim(x, 1), c: HC, f: Eof, lo: () => 0, hi: () => 21, tag: () => '', e: s => `${tint(PC, sg(s.p))}² ÷ 2 + 4 × (1 − cos ${tint(QC, num(s.q) + '°')})`},
      w: {at: [2, 0], n: H(`출발할 때 각속도 θ${D1}`), u: 'rad/s', d: 1, fmt: x => sg(x), c: WC, f: s => M.qdot(s.p), lo: () => -5.5, hi: () => 5.5, tag: () => '', e: s => `∂H/∂p = ${tint(PC, sg(s.p))} ÷ ml²`},
      f: {at: [2, 1], n: H(`출발할 때 돌림힘 p${D1}`), u: 'N·m', d: 1, fmt: x => sg(x), c: FC, f: s => M.pdot(s.q * RAD), lo: () => -4.6, hi: () => 4.6, tag: () => '', e: s => `−∂H/∂θ = −4 sin ${tint(QC, num(s.q) + '°')}`},
      A: {at: [3, .5], n: '가장 크게 벌어지는 각', un: s => (over(s) ? '' : '°'), c: AC, t: AT, f: s => (over(s) ? 200 : M.reach(Eof(s)) / RAD), fmt: (x, s) => (x > 180.01 ? '계속 돌아요' : num(x)), lo: () => 0, hi: () => 215, tag: () => '', e: s => (abs(Eof(s) - 8) < .05 ? '딱 8 J이라 끝없이 다가가요' : over(s) ? '8 J을 넘어 꼭대기를 지나요' : `8 J보다 ${sg(8 - Eof(s))} J 모자라요`)},
    },
    l: [['q', 'H'], ['p', 'H', '지도 위의 한 점'], ['H', 'w', '세로 기울기'], ['H', 'f', ''], ['w', 'A', '흐름을 따라가면'], ['f', 'A']],
    enter(m) { m.mem.own = 0; if (m.ui.flow || m.ui.free) spray(m); }, touch(m) { m.mem.own = 1; m.t = 0; if (m.ui.push) m.ui.wait = null; },
    tick(m, e) { blow(m, e); },
    steps: [
      {
        k: '예상', h: '진자를 세게 밀어 꼭대기를<br>넘기면 점은 어떤 길을 갈까요?', p: '가로는 각, 세로는 운동량인 평면이에요. 진자의 한순간이 점 하나가 돼요. 살짝 민 왼쪽 진자의 점은 고리를 돌아요. 가운데 진자는 꼭대기를 넘길 만큼 세게 밀어요.',
        s: {q: 0, p: 4.5}, show: [], fix: 1, ui: {two: 1}, ask: ['더 큰 고리를 돈다', '물결치며 한쪽으로 간다', '바깥으로 퍼지는 소용돌이를 그린다'],
        a: {h: '돌아오지 않고<br>한쪽으로 물결쳐 가요', show: ['A'], ui: {two: 2}, p: ['고리는 갔다가 돌아오는 진자의 길이에요. 꼭대기를 넘으면 운동량이 한 번도 0이 되지 않아 돌아올 수 없어요.', '맞아요. 꼭대기에서 느려졌다가 다시 빨라져요. 180°와 −180°는 같은 자리라 다시 왼쪽에서 나와요.', '소용돌이가 되려면 에너지가 계속 늘어야 해요. 한 번 밀고 두었으니 에너지는 그대로예요.']},
        go: '화살표를 읽어 봐요',
      },
      {
        k: '옆으로', h: '위에 있을수록<br>오른쪽으로 빨리 가요', p: H(`먼저 옆으로 가는 몫만 봐요. 운동량이 +면 각이 커지고 −면 작아져요. 그래서 위 절반은 오른쪽, 아래 절반은 왼쪽으로 가고 운동량이 클수록 빨라요. H를 세로로 잰 기울기예요. <b>θ${D1} = ∂H/∂p</b>`),
        s: {q: 0, p: 3}, show: ['w'], lit: ['p', 'w'], fix: 1, ui: {side: 1},
      },
      {
        k: '위아래로', h: '오른쪽에 있으면<br>아래로 밀려요', p: H(`이번에는 위아래로 가는 몫이에요. 오른쪽으로 벌어진 진자는 중력이 왼쪽으로 돌려서 운동량이 깎여요. 90°에서 가장 세고 맨 아래와 꼭대기에서는 0이에요. <b>p${D1} = −∂H/∂θ</b>`),
        s: {q: 90, p: 0}, act: 'q', show: ['w', 'f'], lit: ['q', 'f'], fix: 1, ui: {up: 1},
      },
      {
        k: '등고선', h: '둘을 더하면<br>높이가 같은 길을 따라가요', p: '바탕의 색과 선은 에너지 H의 높이를 그린 지도예요. 옆으로 갈 때 오르는 만큼 위아래로 갈 때 내려가서, 점은 늘 같은 높이의 선 위에 있어요. 그래서 에너지가 그대로예요.',
        s: {q: 100, p: 0}, show: ['H', 'w', 'f'], lit: ['H', 'w', 'f'], fix: 1, ui: {flow: 1},
      },
      {
        k: '갈림선', h: '8 J을 사이에 두고<br>길의 모양이 갈려요', p: '꼭대기에 가만히 세워 둔 진자의 에너지가 8 J이에요. 6 J이면 돌아오고 10 J이면 넘어가요. 딱 8 J인 자주색 선이 <b>갈림선</b>이에요. 이 선 위의 점은 꼭대기로 다가갈수록 끝없이 느려져요.',
        s: {q: 0, p: 4}, b: {q: 0, p: 4}, show: ['H', 'w', 'f', 'A'], lit: ['H', 'A'], fix: 1, ui: {edge: 1},
      },
      {
        k: '합치기', h: '갈림선에 가까운 고리일수록<br>한 바퀴가 오래 걸려요', p: '30°에서 놓으면 3.2초, 90°면 3.7초, 170°면 7.7초예요. 바깥 고리는 꼭대기 근처를 지날 때 두 화살표가 모두 짧아져서 거의 멈춰 있어요. 진자의 모든 움직임이 이 지도 한 장에 있어요.',
        s: {q: 170, p: 0}, b: {q: 30, p: 0}, act: 'q', fix: 1, ui: {race: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const E = Eof(s); return abs(E - 8) < .05 ? '갈림선 바로 위예요.<br>꼭대기에서 거의 멈춰요' : E > 8 ? '꼭대기를 넘어<br>한쪽으로 계속 돌아요' : E < .001 ? '맨 아래에 가만히 있으면<br>점도 멈춰 있어요' : `${num(M.reach(E) / RAD)}°까지 벌어지는<br>고리를 돌아요`; }, p: H(`지도 위의 점을 끌어 처음 상태를 정해 보세요. 점이 놓인 높이가 앞으로의 길을 모두 정해요. <b>θ${D1} = ∂H/∂p, p${D1} = −∂H/∂θ</b>`),
        s: {q: 120, p: 0}, b: {q: 60, p: 0}, act: 'q', ui: {free: 1, c: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '60°에서 밀어 꼭대기를<br>겨우 넘어가게 해 보세요', p: '60° 자리에 있는 진자를 밀어요. H = p²/2 + 4(1 − cos θ)이고, 꼭대기에 가만히 서 있을 때의 H와 견주면 돼요. 너무 세게 밀지는 마세요.',
            s: {q: 60, p: 2}, b: {q: 60, p: 2}, act: 'p', show: [], fix: ['q'], ui: {push: 1, c: 1}, btn: '밀기', throw: () => 4.4, after: {done: 1, push: 2},
            ok: ({s}) => Eof(s) > 8 && Eof(s) < 8.6, yes: ({s}) => `맞았어요. ${sg(s.p)}이면<br>겨우 넘어가요`, yp: '60°에서 이미 4 × (1 − 0.5) = 2 J이에요. 8 J까지 p²/2 = 6이 모자라니 p = √12 ≈ 3.5예요.',
            no: ({s}) => (Eof(s) < 8 ? `${num(M.reach(Eof(s)) / RAD)}°까지 갔다가 돌아왔어요. 꼭대기의 H는 몇 J일까요?` : `넘어가기는 했는데 꼭대기를 ${num(sqrt(2 * (Eof(s) - 8)), 1)} rad/s로 휙 지나갔어요. 조금 더 살살 밀어 보세요.`),
          },
          {
            h: '용수철에 매단 물체가 그리는<br>고리의 넓이는 얼마일까요?', p: '질량 2 kg, 용수철 상수 8 N/m, 에너지 4 J이에요. 가로는 자리 x, 세로는 운동량 p이고 마찰은 없어요.',
            s: {q: 0, p: 0}, b: {q: 0, p: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {spring: 1}, after: {spring: 2}, then: m => { m.t = 0; }, ask: ['2π J·s', '4π J·s', '8π J·s'], ok: 1,
            yes: '맞았어요. 4π J·s예요', yp: 'x의 끝은 √(2E/k) = 1 m, p의 끝은 √(2mE) = 4 kg·m/s라서 타원의 넓이가 π × 1 × 4예요. 일반으로는 2πE/ω이고 ω = √(8 ÷ 2) = 2예요.',
            why: ['타원의 반쪽 길이 하나를 절반으로 잡았어요. ½kx² = 4 J에서 x는 몇 m일까요?', '', '2πE에서 멈췄어요. x와 p의 끝을 따로 구해서 타원의 넓이를 셈해 보세요.'],
          },
          {
            h: '점이 고리를 도는 방향은<br>어떻게 정해질까요?', p: '흔들리는 진자의 점은 고리를 돌아요. 진자를 왼쪽으로 밀어 출발시키면 도는 방향도 바뀔까요?',
            s: {q: 0, p: -3}, b: {q: 0, p: -3}, show: [], lit: [], keep: 1, fix: 1, ui: {turn: 1}, after: {turn: 2}, then: m => { m.t = 0; }, ask: ['언제나 시계 방향이다', '민 쪽에 따라 바뀐다', '언제나 시계 반대 방향이다'], ok: 0,
            yes: '맞았어요. 언제나 시계 방향이에요', yp: '왼쪽으로 밀면 고리의 아래쪽에서 출발할 뿐이에요. 위 절반은 언제나 오른쪽으로, 아래 절반은 언제나 왼쪽으로 흘러요.',
            why: ['', '민 쪽이 바뀌면 출발하는 점이 바뀌어요. 그 점에 깔린 화살표도 바뀔까요?', '위 절반은 운동량이 +예요. 그러면 각은 커질까요, 작아질까요?'],
          },
          {
            h: '딱 8 J로 밀면 꼭대기에는<br>언제 닿을까요?', p: '맨 아래에서 p = 4로 밀었어요. 마찰은 없고 에너지는 꼭대기에 서 있을 때와 똑같은 8 J이에요.',
            s: {q: 0, p: 4}, b: {q: 0, p: 4}, show: [], lit: [], keep: 1, fix: 1, ui: {last: 1}, after: {last: 2}, then: m => { m.t = 0; }, ask: ['작은 흔들림 반 주기인 1.6초 뒤', '그 두 배인 3.1초 뒤', '다가가기만 하고 닿지 못한다'], ok: 2,
            yes: '맞았어요. 끝내 닿지 못해요', yp: '남은 각이 1초마다 e² ≈ 7.4분의 1로 줄어요. 가까워질수록 두 화살표가 함께 0이 되기 때문이에요. 그래서 갈림선의 주기는 끝없이 길어요.',
            why: ['작은 흔들림의 주기는 맨 아래 근처에서만 맞아요. 꼭대기에 다가가면 속력이 어떻게 될까요?', '꼭대기에서 속력이 딱 0이 되는 에너지예요. 다가가는 속력도 점점 0에 가까워져요.', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const F = frame(m, half(m)[1]); return [{id: 's', x: F.X(m.s.q * RAD), y: F.Y(m.s.p), r: 34}]; },
    pull(m, id, x, y) { const F = frame(m, half(m)[1]), p = clamp(round(((F.b - y) / F.ky + F.p0) * 10) / 10, -5, 5); map.touch(m); m.set(m.ui.push ? {p} : {p, q: clamp(round(((x - F.l) / F.kx + F.q0) / RAD / 5) * 5, -180, 180)}, m.ui.push ? 'p' : 'q'); },
    draw(g, w, h, m) { room(g, w, h); const {ui} = m; if (ui.two) duo(g, w, h, m); else if (ui.edge) edge(g, w, h, m); else if (ui.race) race(g, w, h, m); else if (ui.spring) spring(g, w, h, m); else if (ui.last) last(g, w, h, m); else solo(g, w, h, m); },
  };
  const half = m => cut(m, .8, 1.15);
  const duo = (g, w, h, m) => {
    const {small, ui, t} = m, on = ui.two === 2, [P, R, Q] = cut(m, .55, .55, 1.05), px = small ? 13 : 16, F = plane(g, m, Q, on ? {} : {kind: 'plain'}), A = M.track(0, 1.7), B = M.track(0, 4.5), u = still ? 2.4 : t, a = A.at(u), b = on ? B.at(u) : [0, 4.5], D = min(P.w, S0(P) - (small ? 24 : 40)), box = X => ({x: X.x, y: X.y + (X.h - D) / 2 + (small ? 8 : 14), w: X.w, h: D});
    contour(g, m, F, A.E, 'rgba(35,96,196,.5)', small ? 1.6 : 2.6); if (on) trail(g, m, F, x => B.at(x), max(0, u - B.T * .92), u, AC); dial(g, m, box(P), a[0], {c: '#2360c4'}); const z = dial(g, m, box(R), b[0], {c: '#d9640c', v: on ? null : [[(small ? 26 : 50) * (still ? 1 : .75 + .25 * sin(t * 2.6)), AC]]});
    pen.text(g, '살짝 밀기', P.x + P.w / 2, z.cy - z.R - (small ? 11 : 20), px, {w: 600, c: '#2360c4'}); pen.text(g, '세게 밀기', R.x + R.w / 2, z.cy - z.R - (small ? 11 : 20), px, {w: 600, c: AT}); spot(g, m, F, ...a, '#2360c4'); spot(g, m, F, ...b, AC); if (!on) pen.text(g, '?', F.X(1.5), F.Y(3.9), small ? 26 : 46, {c: AT, w: 600});
  };
  const S0 = B => B.h;
  /* 진자 하나와 지도 */
  const solo = (g, w, h, m) => {
    const {small, ui, s, t} = m, [P, Q] = half(m), px = small ? 13 : 16, held = m.hold === 's', field = ui.side ? 'w' : ui.up ? 'f' : ui.flow && still ? 'all' : '', F = plane(g, m, Q, {field, kind: ui.push === 1 ? 'plain' : 'H', edge: ui.free || ui.flow || ui.push === 2 ? 1 : 0});
    /* 한쪽 몫만: 네 점(다섯 점)이 저마다의 빠르기로 옆으로만, 위아래로만 간다. 3배 느리게 */
    if (ui.side || ui.up) {
      const T = 6.2, x = still ? 3.4 : t % T, u = clamp((x - .5) / 3, 0, 1) * (ui.side ? .93 : 1), a = still ? 1 : min(1, x / .3, (T - x) / .3), D = dial(g, m, P, null), lw = small ? 3 : 5.4; g.save(); g.globalAlpha = a;
      if (ui.side) { pen.line(g, [[F.X(0), F.Y(-4.2)], [F.X(0), F.Y(4.2)]], PC, small ? 1.6 : 2.6); for (const p of [-3, -1.5, 1.5, 3]) { const q = p * u, y = F.Y(p), z = D.at(q), c = p === 3 ? DOT : '#7d9ac4'; pen.line(g, [[D.cx, D.cy], z], '#8d6f3a', lw * .7); pen.ball(g, ...z, D.r * .82, c); if (abs(q) > .1) force(g, F.X(0), y, F.X(q), y, WC, small ? 3.4 : 6); spot(g, m, F, q, p, c); } }
      else { const y = F.Y(0); pen.line(g, [[F.X(-PI), y], [F.X(PI), y]], QC, small ? 1.6 : 2.6); for (const d of [-135, -90, -30, 0, 30, 90, 135]) { const q = d * RAD, f = M.pdot(q), z = D.at(q), c = d === 90 ? DOT : '#7d9ac4', l = f * (small ? 7 : 14); pen.line(g, [[D.cx, D.cy], z], '#8d6f3a', lw * .7); pen.ball(g, ...z, D.r * .82, c); if (d) { const e = Math.sign(f) * D.r * .7; force(g, z[0] + cos(q) * e, z[1] - sin(q) * e, z[0] + cos(q) * (l + e), z[1] - sin(q) * (l + e), FC, small ? 3 : 5.2); } if (d && u > .03) force(g, F.X(q), y, F.X(q), F.Y(f * u), FC, small ? 3.4 : 6); spot(g, m, F, q, f * u, c); } }
      g.restore(); pen.dot(g, D.cx, D.cy, small ? 3.4 : 6, '#5d5136'); pen.dot(g, D.cx, D.cy, small ? 1.3 : 2.4, '#f2e6c4'); note(g, m, small ? '3배 느리게' : '실제보다 3배 느리게', P.x + P.w / 2, P.y + (small ? 11 : 14), 'center');
      if (ui.side) { pen.chip(g, small ? '각이 커져요' : '운동량 +: 각이 커져요', F.l + (small ? 4 : 10), F.Y(4.62), px, {al: 'left', c: WC, W: w}); pen.chip(g, small ? '작아져요' : '운동량 −: 각이 작아져요', F.r - (small ? 4 : 10), F.Y(-4.62), px, {al: 'right', c: WC, W: w}); } return;
    }
    const q0 = s.q * RAD, R = ui.flow ? M.track(100 * RAD, 0) : ui.turn ? M.track(0, -3) : M.track(q0, s.p), idle = held || (ui.push === 1 && ui.wait == null) || ui.turn === 1, go = !idle, run = ui.turn === 1 || go, u = still ? (ui.push ? 0 : R.T * .16) : m.t, z = run ? R.at(u) : [q0, s.p];
    if (ui.flow || ui.free) drops(g, m, F); if (ui.flow || ui.free || ui.turn) contour(g, m, F, R.E, ui.turn ? '#2360c4' : DOT, small ? 1.8 : 3, R.spin ? Math.sign(s.p) : 0); if (ui.push && go) trail(g, m, F, x => R.at(x), max(0, u - 6), u, AC);
    const D = dial(g, m, P, z[0], {arc: M.wrap(z[0]), v: ui.push === 1 && !go ? [[s.p * (small ? 8 : 15), PC]] : ui.turn || ui.push ? null : [[z[1] * (small ? 7 : 13), PC]]}); void D;
    if (ui.turn === 1) { for (const [q, p] of [[0, 3], [0, -3]]) pen.text(g, '?', F.X(q) + (small ? 12 : 22), F.Y(p), small ? 22 : 38, {c: '#2360c4', w: 600}); return; }
    if (ui.turn) for (const [q, p, d] of [[0, 3, 1], [0, -3, -1]]) force(g, F.X(q) - d * (small ? 16 : 30), F.Y(p), F.X(q) + d * (small ? 16 : 30), F.Y(p), '#2360c4', small ? 4 : 7);
    if (ui.flow) { const [q, p] = z, x = F.X(q), y = F.Y(p), dx = p * .34 * F.kx, dy = -M.pdot(q) * .34 * F.ky; pen.line(g, [[x + dx, y], [x + dx, y + dy], [x, y + dy]], 'rgba(90,95,100,.6)', small ? 1 : 1.6, [4, 4]); force(g, x, y, x + dx, y, WC, small ? 3.4 : 5.6); force(g, x, y, x, y + dy, FC, small ? 3.4 : 5.6); force(g, x, y, x + dx, y + dy, DOT, small ? 3.8 : 6.4); }
    spot(g, m, F, ...z); if (ui.free && go) loop(g, F.X(q0), F.Y(s.p), small ? 6 : 10, DOT, small ? 1.6 : 2.4);
    if (ui.free) pen.text(g, `H = ${trim(R.E, 1)} J`, F.r - (small ? 5 : 12), Q.y + (small ? 12 : 22), px, {al: 'right', c: HC, w: 600, halo: 0}); if (ui.flow) pen.text(g, small ? '자주색: 8 J' : '자주색 선은 8 J', F.r - (small ? 5 : 12), Q.y + (small ? 12 : 22), px, {al: 'right', c: HC, w: 600, halo: 0});
    for (const n of map.knobs(m)) { const r = small ? 11 : 14; if (go && !held && ui.free && !still && m.hot !== 's') { g.save(); g.globalAlpha = .85; } else g.save(); pen.knob(g, n.x, n.y, PC, 'y', m.hot === 's' || held, r); if (!ui.push) for (const d of [1, -1]) pen.area(g, [[n.x + d * r * .62, n.y], [n.x + d * r * .24, n.y - r * .3], [n.x + d * r * .24, n.y + r * .3]], PC); g.restore(); }
  };
  /* 6, 8, 10 J 의 세 진자 */
  const edge = (g, w, h, m) => {
    const {small, t} = m, [P, Q] = cut(m, small ? .42 : .36, 1.6), px = small ? 13 : 16, F = plane(g, m, Q, {edge: 1}), T = 6.4, x = still ? 1.05 : t % T, u = min(x, 5.4), a = still ? 1 : min(1, x / .3, (T - x) / .3), H3 = P.h / 3;
    TRIO.forEach(([p0, c, n], i) => { const f = i === 1 ? y => M.edge(y) : y => M.track(0, p0).at(y), z = f(u); trail(g, m, F, f, 0, u, c); spot(g, m, F, z[0], z[1], c, a); const lw = small ? 32 : 46, D = dial(g, m, {x: P.x + lw, y: P.y + H3 * i + 2, w: P.w - lw, h: H3 - 4}, z[0], {c}); void D; pen.text(g, n, P.x + (small ? 0 : 4), P.y + H3 * (i + .5), px, {al: 'left', w: 600, c: c === AC ? AT : c}); });
  };
  const race = (g, w, h, m) => {
    const {small, t} = m, [P, Q] = cut(m, .85, 1.15), px = small ? 13 : 15, F = plane(g, m, Q, {edge: 1}), T = 9.4, x = still ? 7.7 : t % T, u = min(x, 7.9), a = still ? 1 : min(1, x / .3, (T - x) / .3);
    const l = P.x + (small ? 24 : 48), r = P.x + P.w - (small ? 8 : 20), y0 = P.y + P.h - (small ? 34 : 58), y1 = P.y + (small ? 26 : 50), X = d => l + (r - l) * d / 180, Y = v => y0 - (y0 - y1) * v / 9; sheet(g, P, small); for (const v of [2, 4, 6, 8]) { pen.line(g, [[l, Y(v)], [r, Y(v)]], '#ebe8dc', 1.2); pen.text(g, `${v}`, l - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); } for (const d of [0, 90, 180]) pen.text(g, `${d}°`, clamp(X(d), l, r - (small ? 9 : 4)), y0 + (small ? 9 : 14), px, {halo: 0, c: C.soft});
    pen.line(g, [[X(180), y1], [X(180), y0]], HC, small ? 1.4 : 2.2, [5, 4]); pen.line(g, [[l, y1 - 4], [l, y0], [r, y0]], '#a7a58f', 1.6); pen.text(g, small ? '주기 (초)' : '한 바퀴의 시간 (초)', P.x + (small ? 6 : 14), P.y + (small ? 12 : 22), px, {al: 'left', halo: 0, w: 600, c: AT}); pen.text(g, small ? '놓은 각' : '가만히 놓은 각', r, y0 + (small ? 23 : 38), px, {al: 'right', halo: 0, w: 600, c: QC});
    const L = []; for (let d = 2; d < 179; d += 1.5) { const v = M.period(M.H(d * RAD, 0)); if (v < 9.2) L.push([X(d), Y(v)]); } pen.line(g, L, 'rgba(217,100,12,.3)', small ? 2 : 3.2);
    RACE.forEach(([d, c], i) => { const R = M.track(d * RAD, 0), z = R.at(u), v = min(u, R.T); trail(g, m, F, y => R.at(y), 0, min(u, R.T), c, small ? 1.8 : 3); spot(g, m, F, ...z, c, a); pen.line(g, [[X(d), y0], [X(d), Y(v)]], c, small ? 2.4 : 4); if (u >= R.T - .02) { pen.dot(g, X(d), Y(R.T), small ? 5.6 : 9, '#fff'); pen.dot(g, X(d), Y(R.T), small ? 4.2 : 7, c); pen.text(g, `${num(R.T, 1)}`, X(d) - (i > 1 ? (small ? 13 : 24) : 0), Y(R.T) - (small ? 12 : 19), px, {w: 600, c: c === AC ? AT : c}); } });
  };
  /* 용수철 진자와 그 고리 */
  const spring = (g, w, h, m) => {
    const {small, ui, t} = m, on = ui.spring === 2, [P, Q] = cut(m, 1, 1), px = small ? 13 : 16, F = plane(g, m, Q, {kind: 'plain', deg: 0, q0: -1.5, q1: 1.5, p0: -5.6, p1: 5.6, xn: '자리 x (m)', yn: small ? '운동량 p' : '운동량 p (kg·m/s)'}), u = still ? .5 : t, x = cos(2 * u), p = -4 * sin(2 * u);
    const y = P.y + P.h * .58, z = small ? .5 : 1, wall = P.x + (small ? 6 : 12), k = P.w * .24, cx = P.x + P.w * .58, X = cx + x * k, W = small ? 34 : 70, H1 = small ? 28 : 58; pen.box(g, wall, y - H1 * 1.5, small ? 6 : 12, H1 * 1.5 + 6 * z, 2, '#9aa093'); pen.box(g, wall, y, P.w - (small ? 10 : 20), 9 * z, 3, '#b9b49c'); pen.line(g, [[cx, y + 9 * z], [cx, y + 20 * z]], '#8d8a78', 1.6); pen.text(g, 'x = 0', cx, y + (small ? 20 : 36), px, {c: C.soft});
    const a = wall + (small ? 6 : 12), b = X - W / 2, N = 16, L = [[a, y - H1 / 2]]; for (let i = 0; i < N; i++) L.push([a + (b - a) * (i + .5) / N, y - H1 / 2 + (i % 2 ? 1 : -1) * 10 * z]); L.push([b, y - H1 / 2]); pen.line(g, L, '#7d8a97', small ? 1.6 : 2.8); pen.box(g, b, y - H1, W, H1, 6 * z, '#c98a4b'); pen.box(g, b, y - H1, W, 9 * z, 5 * z, 'rgba(255,255,255,.28)'); pen.text(g, '2 kg', X, y - H1 / 2, small ? 13 : 17, {c: '#fff', halo: 0, w: 600}); pen.text(g, '8 N/m', (a + b) / 2 < a + 26 ? a + 26 : (a + b) / 2, y - H1 - (small ? 8 : 12), px, {c: '#5c6976', w: 600}); pen.text(g, '에너지 4 J', cx, P.y + (small ? 16 : 40), px, {c: HC, w: 600});
    const E = Array.from({length: 73}, (_, i) => [F.X(cos(TAU * i / 72)), F.Y(4 * sin(TAU * i / 72))]); if (on) { const n = still ? 72 : round(72 * key(t, [[0, 0], [.4, 0], [3.4, 1], [7.6, 1], [8.4, 0]])); if (n > 1) pen.area(g, [[F.X(0), F.Y(0)], ...E.slice(0, n + 1)], 'rgba(160,58,148,.26)'); pen.line(g, [[F.X(0), F.Y(0)], [F.X(1), F.Y(0)]], QC, small ? 2.6 : 4.4); pen.line(g, [[F.X(0), F.Y(0)], [F.X(0), F.Y(4)]], PC, small ? 2.6 : 4.4); pen.text(g, '1 m', F.X(.56), F.Y(0) + (small ? 11 : 18), px, {c: QC, w: 600}); pen.text(g, '4', F.X(0) - (small ? 9 : 15), F.Y(2), px, {c: PC, w: 600}); pen.text(g, 'π × 1 × 4', F.X(0), F.Y(-1.9), small ? 14 : 20, {c: HC, w: 600}); } pen.line(g, E, HC, small ? 2 : 3.4); spot(g, m, F, x, p);
  };
  /* 딱 8 J 로 민 진자 */
  const last = (g, w, h, m) => {
    const {small, ui, t} = m, on = ui.last === 2, [P, Q] = half(m), px = small ? 13 : 16, F = plane(g, m, Q, on ? {edge: 1} : {kind: 'plain'}), T = on ? 7.6 : 3.4, x = still ? (on ? 2 : .5) : t % T, u = on ? min(x, 6.6) : min(.5, x / 3), a = still ? 1 : min(1, x / .3, (T - x) / .3), z = M.edge(u); trail(g, m, F, M.edge, 0, max(.01, u), HC); spot(g, m, F, ...z, HC, a); dial(g, m, P, z[0], {arc: z[0], c: HC, v: on ? null : [[z[1] * (small ? 7 : 13), PC]]});
    if (on) { const d = z[0] / RAD; pen.chip(g, `${num(u, 1)}초`, P.x + (small ? 2 : 10), P.y + (small ? 13 : 24), px, {al: 'left', W: w}); pen.chip(g, `${d > 179.99 ? '179.99' : num(d, d > 179 ? 2 : 1)}°`, P.x + P.w - (small ? 2 : 10), P.y + (small ? 13 : 24), px, {al: 'right', c: HC, W: w}); } else { pen.text(g, '?', F.X(2.6), F.Y(1.6), small ? 26 : 46, {c: HC, w: 600}); note(g, m, small ? '3배 느리게' : '실제보다 3배 느리게', P.x + P.w / 2, P.y + (small ? 11 : 14), 'center'); }
  };
  /* ══ 2. 진자 무리 ══ */
  const SPOTS = ['바닥', '비탈', '갈림선'], A0 = M.AREA0, BC = '#e8873a', areaT = (c, g, t) => trim(A0 * M.shrink(g, t), 2);
  /* 되풀이: 0 → T 까지 흐르고 hold 초 머문 뒤 사라졌다 다시 나온다 */
  const roll = (m, T, hold = 1.8, sp = 1, st = 1) => { if (still) return {u: T * st, a: 1}; const W = T / sp + hold, x = m.t % W; return {u: min(T, x * sp), a: min(1, x / .3, (W - x) / .3)}; };
  /* 무리의 둘레를 칠한다. 한 바퀴 돌아 나간 쪽은 반대편에서 다시 그린다 */
  const blob = (g, m, F, P, o = {}) => {
    const {small} = m; let lo = 1e9, hi = -1e9; for (const [q] of P) { if (q < lo) lo = q; if (q > hi) hi = q; }
    inside(g, F, () => { g.save(); g.globalAlpha *= o.a ?? 1; for (let k = o.once ? 0 : ceil((F.q0 - hi) / TAU); k <= (o.once ? 0 : floor((F.q1 - lo) / TAU)); k++) { const L = F.q0 - .3 - TAU * k, R = F.q1 + .3 - TAU * k; g.beginPath(); let was = null, held = null; P.forEach(([q, p], i) => { const side = q < L ? -1 : q > R ? 1 : 0, x = F.X(clamp(q, L, R) + TAU * k), y = F.Y(p); if (side && side === was) { held = [x, y]; return; } if (held) { g.lineTo(...held); held = null; } if (i) g.lineTo(x, y); else g.moveTo(x, y); was = side; }); if (held) g.lineTo(...held); g.closePath(); if (!o.line) { g.fillStyle = o.f || 'rgba(232,135,58,.62)'; g.fill(); } g.strokeStyle = o.c || AT; g.lineWidth = o.w || (small ? 1.4 : 2.2); g.lineJoin = 'round'; g.setLineDash(o.dash || []); g.stroke(); g.setLineDash([]); } g.restore(); });
  };
  const seeds = (g, m, F, L, a = 1) => inside(g, F, () => { g.save(); g.globalAlpha *= a; const r = m.small ? 1.3 : 2.1; for (const [q, p] of L) pen.dot(g, F.X(M.wrap(q)), F.Y(p), r, '#7a3a06'); g.restore(); });
  /* 무리의 진자를 한 축에 겹쳐 그린다 */
  const fan = (g, m, B, L, a = 1) => { const D = dial(g, m, B, null), r = clamp(D.R * .065, 2.6, 8); g.save(); g.globalAlpha *= a; for (const [q] of L) pen.line(g, [[D.cx, D.cy], D.at(q)], 'rgba(141,111,58,.34)', m.small ? 1 : 1.8); for (const [q] of L) { pen.dot(g, ...D.at(q), r + 1, '#fff'); pen.dot(g, ...D.at(q), r, BC); } g.restore(); pen.dot(g, D.cx, D.cy, m.small ? 3.4 : 6, '#5d5136'); pen.dot(g, D.cx, D.cy, m.small ? 1.3 : 2.4, '#f2e6c4'); return D; };
  const head = (g, m, F, Q, t, c = AT) => pen.text(g, t, F.r - (m.small ? 1 : 2), Q.y + (m.small ? 12 : 22), m.small ? 13 : 16, {al: 'right', c, w: 600, halo: 0});
  const flock = {
    k: '진자 무리', nick: '그대로인 넓이',
    s: {c: 1, t: 4, g: 0}, b: {c: 1, t: 4, g: 0}, act: 't', cols: '1.1fr 1.05fr 1.15fr',
    n: {
      c: {i: 1, at: [0, 0], n: '무리가 출발한 곳', opts: SPOTS, c: DOT},
      t: {i: 1, at: [0, 1], n: '흐른 시간', u: '초', min: 0, max: M.TMAX, step: .5, d: 1, fmt: x => trim(x, 1), c: QC, tag: () => ''},
      N: {at: [1, 0], n: '무리의 둘레', u: '배', d: 1, fmt: x => trim(x, 1), c: PC, f: s => M.stretch(s.c, s.g, s.t), lo: () => 0, hi: s => (s.c === 2 ? 60 : 5), tag: () => '', e: () => '처음 네모의 둘레와 견준 값'},
      g: {i: 1, at: [1, 1], n: '저항 γ', u: '1/s', min: 0, max: .4, step: .05, d: 2, fmt: x => trim(x, 2), c: FC, tag: () => ''},
      A: {at: [2, .5], n: '무리의 넓이', u: 'J·s', d: 2, fmt: x => trim(x, 2), c: AC, t: AT, f: s => A0 * M.shrink(s.g, s.t), lo: () => 0, hi: () => .6, tag: () => '', e: s => (s.g ? `0.5 × e<sup>−${tint(FC, trim(s.g, 2))} × ${tint(QC, trim(s.t, 1))}</sup>` : '저항이 없으면 처음 넓이 그대로예요')},
    },
    l: [['c', 'N'], ['t', 'N', ''], ['N', 'A', '길어진 만큼 가늘게'], ['g', 'A', '저항만 줄여요']],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; m.t = 0; if (m.ui.half) m.ui.wait = null; },
    steps: [
      {
        k: '예상', h: '조금씩 다르게 놓은 진자 무리,<br>지도 위의 넓이는 어떻게 될까요?', p: '각과 운동량이 조금씩 다른 진자가 네모 하나를 가득 채웠어요. 한꺼번에 흔들리면 진자들은 제각각 흩어져요. 이 무리가 지도에서 차지하는 넓이는요?',
        s: {c: 1, t: 4, g: 0}, show: [], fix: 1, ui: {ask: 1}, ask: ['흩어지면서 넓어진다', '모여들면서 좁아진다', '모양만 바뀌고 그대로다'],
        a: {h: '모양은 길게 휘어도<br>넓이는 0.5 그대로예요', show: ['A'], ui: {ask: 2}, p: ['진자들은 흩어지는데 넓이는 늘지 않아요. 길어지는 만큼 가늘어지기 때문이에요.', '한쪽이 가늘어지기는 하지만 그만큼 길어져요. 그래서 넓이는 줄지 않아요.', '맞아요. 길어지는 만큼 가늘어져요. 왜 꼭 그만큼일까요?']},
        go: '왜 그대로일까요',
      },
      {
        k: '옆으로', h: '옆으로 흐를 때는<br>카드 한 벌을 미는 것과 같아요', p: '운동량이 같은 가로줄은 모두 같은 빠르기로 옆으로 가요. 줄마다 너비가 그대로이고 높이도 그대로예요. 카드 한 벌을 비스듬히 밀어도 옆넓이가 같은 것처럼 무리의 넓이도 같아요.',
        s: {c: 1, t: 4, g: 0}, show: ['A'], lit: ['A'], fix: 1, ui: {card: 1},
      },
      {
        k: '번갈아', h: '번갈아 잘게 밀면<br>그게 바로 진짜 흐름이에요', p: '위아래로 밀 때도 각이 같은 세로줄이 한 덩어리로 움직여서 넓이가 그대로예요. 두 가지 밀기를 잘게 번갈아 할수록 점선으로 그린 진짜 흐름에 가까워져요. 그래서 흐르는 내내 넓이가 같아요.',
        s: {c: 1, t: 1.5, g: 0}, show: ['A'], lit: ['A'], fix: 1, ui: {split: 1},
      },
      {
        k: '실처럼', h: '갈림선에 걸친 무리는<br>가는 실처럼 늘어나요', p: '절반은 꼭대기를 넘어가고 절반은 되돌아와요. 8초 뒤에는 둘레가 처음의 45배쯤이지만 그만큼 가늘어져서 넓이는 여전히 0.5예요. 이것을 <b>리우빌 정리</b>라고 해요.',
        s: {c: 2, t: 8, g: 0}, act: 'c', show: ['c', 't', 'N', 'A'], lit: ['N', 'A'], fix: 1, ui: {thread: 1},
      },
      {
        k: '저항', h: '저항이 있으면<br>넓이가 줄어들어요', p: H(`저항이 있으면 p${D1}에 −γp가 더해져요. 운동량이 큰 줄일수록 많이 깎여서 무리가 위아래로 눌려요. 그래서 모두 맨 아래로 모여들어요. <b>넓이 = 처음 넓이 × e<sup>−γt</sup></b>`),
        s: {c: 1, t: 8, g: .2}, b: {c: 1, t: 8, g: 0}, act: 'g', lit: ['g', 'A'], fix: 1, ui: {drag: 1},
      },
      {
        k: '합치기', h: '흐름이 등고선을 넘으면 변하고<br>따라가면 그대로예요', p: '같은 점의 길을 두 지도에 그렸어요. 운동 에너지 K의 선은 넘나들어서 K가 오르내리고, H의 선은 따라가서 H는 그대로예요. 선을 넘는 빠르기가 <b>푸아송 괄호</b>예요. 양 A에 시간이 따로 없으면 <b>dA/dt = {A, H}</b>예요.',
        s: {c: 1, t: 4, g: 0}, b: {c: 1, t: 4, g: 0}, fix: 1, ui: {cross: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.t < .05 ? '방금 출발한 무리는<br>네모 그대로예요' : s.g ? `넓이가 처음의<br>${num(M.shrink(s.g, s.t) * 100)}%로 줄었어요` : `둘레는 ${num(M.stretch(s.c, 0, s.t), 1)}배가 됐지만<br>넓이는 그대로예요`), p: '출발한 곳과 시간, 저항을 바꿔 보세요. 저항이 0이면 무엇을 바꾸어도 넓이가 0.5예요. <b>넓이 = 처음 넓이 × e<sup>−γt</sup></b>',
        s: {c: 2, t: 4, g: 0}, b: {c: 1, t: 4, g: 0}, act: 't', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '무리의 넓이가 처음의 절반이<br>될 때까지 흘려 보내세요', p: '저항 γ가 0.1이에요. 넓이는 처음의 e<sup>−γt</sup>배가 되고 ln 2는 0.69예요.',
            s: {c: 1, t: 2, g: .1}, b: {c: 1, t: 2, g: .1}, act: 't', show: [], fix: ['c', 'g'], ui: {half: 1}, btn: '흘려 보내기', throw: m => m.s.t / 2 + .5, after: {half: 2},
            ok: ({s}) => s.t > 6.4 && s.t < 7.1, yes: ({s}) => `맞았어요. ${trim(s.t, 1)}초면<br>거의 절반이에요`, yp: 'e<sup>−0.1t</sup> = 1/2에서 t = 0.69 ÷ 0.1 = 6.9초예요. 무리가 어떤 모양이었는지는 상관없어요.',
            no: ({s}) => `${trim(s.t, 1)}초 뒤에는 처음의 ${num(M.shrink(.1, s.t) * 100)}%예요. ${s.t < 6.4 ? '아직 절반보다 넓어요.' : '절반보다 좁아졌어요.'}`,
          },
          {
            h: '3초 뒤에 이 무리의<br>넓이는 얼마일까요?', p: '힘을 받지 않는 1 kg 수레 여러 대예요. 처음에는 자리가 2 m, 운동량이 1 kg·m/s 폭으로 네모를 채웠어요. 3초 뒤에는 수레들이 5 m에 걸쳐 흩어져 있어요.',
            s: {c: 1, t: 3, g: 0}, b: {c: 1, t: 3, g: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {carts: 1}, after: {carts: 2}, then: m => { m.t = 0; }, ask: ['2 J·s', '3.5 J·s', '5 J·s'], ok: 0,
            yes: '맞았어요. 2 J·s 그대로예요', yp: '운동량이 같은 줄은 길이 2 m 그대로 옆으로 갈 뿐이에요. 네모가 평행사변형이 되니 밑변 2, 높이 1로 넓이가 같아요.',
            why: ['', '처음 폭과 나중 폭의 평균을 셈했어요. 한 줄의 너비가 얼마나 달라지는지 보세요.', '5 m × 1로 셈했어요. 3초 뒤에도 무리가 네모를 가득 채울까요?'],
          },
          {
            h: '흔들리는 진자에서 H와의<br>푸아송 괄호가 0인 양은요?', p: '마찰이 없는 진자예요. 등고선이 어떤 모양인지, 흐름이 그 선을 넘는지 떠올려 보세요.',
            s: {c: 1, t: 4, g: 0}, b: {c: 1, t: 4, g: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {zero: 1}, after: {zero: 2}, then: m => { m.t = 0; }, ask: ['운동량 p', 'H의 제곱', '위치 에너지'], ok: 1,
            yes: '맞았어요. H의 제곱이에요', yp: 'H²의 등고선은 H의 등고선과 같은 선이라 흐름이 넘지 않아요. H로만 만든 양은 모두 푸아송 괄호가 0이고 그대로 보존돼요.',
            why: ['p의 등고선은 가로로 뻗은 선이에요. 점이 고리를 돌면서 그 선을 넘지 않을까요?', '', '위치 에너지의 등고선은 세로로 선 줄이에요. 각이 변해도 그 줄을 넘지 않을까요?'],
          },
          {
            h: '모든 진자의 속도를<br>한꺼번에 뒤집으면요?', p: '6초 동안 흘러 길게 늘어난 무리예요. 이 순간 모든 진자의 속도를 거꾸로 뒤집고 다시 6초를 기다려요. 저항은 없어요.',
            s: {c: 1, t: 6, g: 0}, b: {c: 1, t: 6, g: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {back: 1}, after: {back: 2}, then: m => { m.t = 0; }, ask: ['더 길고 가늘게 늘어난다', '처음의 네모로 다시 모인다', '맨 아래로 모여든다'], ok: 1,
            yes: '맞았어요. 네모로 다시 모여요', yp: '진자마다 온 길을 그대로 되짚어 가요. 넓이가 줄지 않으니 처음의 모양을 잃어버리지 않아요. 저항이 있었다면 되돌아오지 못해요.',
            why: ['앞으로만 흐를 때의 이야기예요. 흔들리는 진자 하나의 속도를 뒤집으면 어느 길로 갈까요?', '', '한곳으로 모이면 넓이가 줄어야 해요. 저항이 없는데 줄 수 있을까요?'],
          },
        ],
      },
    ],
    knobs() { return []; }, pull() {},
    draw(g, w, h, m) { room(g, w, h); const {ui} = m; if (ui.card) card(g, w, h, m); else if (ui.split) split2(g, w, h, m); else if (ui.drag) drag(g, w, h, m); else if (ui.cross) cross(g, w, h, m); else if (ui.carts) carts(g, w, h, m); else if (ui.zero) zero(g, w, h, m); else herd(g, w, h, m); },
  };
  /* 무리 하나: 왼쪽은 겹쳐 그린 진자, 오른쪽은 지도 */
  const herd = (g, w, h, m) => {
    const {small, ui, s, t} = m, [P, Q] = cut(m, .8, 1.15), px = small ? 13 : 16, wide = ui.thread || (ui.free && s.c === 2), F = plane(g, m, Q, {edge: wide || ui.free ? 1 : 0}), C2 = ui.thread ? 2 : ui.free ? s.c : 1, G = ui.free || ui.half ? s.g : 0, S = M.swarm(C2, G), K = M.crew(C2, G);
    let u, a = 1, flip = 0;
    if (ui.ask === 1) { const R = roll(m, 5, .6, 1, .5); blob(g, m, F, S.at(0)); seeds(g, m, F, K.at(0)); fan(g, m, P, K.at(R.u), R.a); pen.text(g, '?', F.X(-1.4), F.Y(2.6), small ? 26 : 46, {c: AT, w: 600}); return; }
    if (ui.half) { const z = ui.wait == null && ui.half === 1; u = z ? 0 : still ? s.t : min(s.t, m.t * 2); note(g, m, small ? '2배 빠르게' : '실제보다 2배 빠르게', P.x + P.w / 2, P.y + (small ? 11 : 14), 'center'); }
    else if (ui.back === 1) { const R = roll(m, 6, 2.4); u = R.u; a = R.a; }
    else if (ui.back === 2) { const x = still ? 9 : t % 9.4; flip = x > .9 ? 1 : 0; u = 6 - clamp(x - 1.2, 0, 6); a = still ? 1 : min(1, x / .3, (9.4 - x) / .3); }
    else if (ui.free && m.mem.own) u = s.t; else { const R = roll(m, ui.free ? s.t : ui.thread ? 8 : 5, 1.8); u = R.u; a = R.a; }
    let B = S.at(u), L = K.at(u); if (ui.back === 2 && flip) { B = B.map(([q, p]) => [q, -p]); L = L.map(([q, p]) => [q, -p]); }
    if (ui.free || ui.half || ui.back) blob(g, m, F, S.at(0), {line: 1, c: 'rgba(90,80,60,.75)', w: small ? 1.2 : 1.8, dash: [5, 4]});
    blob(g, m, F, B, {a, w: (small ? 1.4 : 2.2) * (wide ? clamp(1.1 - u * .16, .55, 1) : 1)}); if (wide) note(g, m, small ? '실제보다 굵게' : '가는 실은 보이도록 실제보다 굵게 그렸어요', P.x + P.w / 2, P.y + P.h - (small ? 9 : 12), 'center'); if (!(wide && u > 2.5)) seeds(g, m, F, L, a); fan(g, m, P, L, a);
    if (ui.thread || ui.free || ui.ask === 2) head(g, m, F, Q, small ? `넓이 ${areaT(C2, G, u)}` : `넓이 ${areaT(C2, G, u)} J·s`); if (ui.half === 2) head(g, m, F, Q, `넓이 ${num(M.shrink(G, u) * 100)}%`);
    if (ui.thread || ui.free || ui.back) pen.chip(g, ui.back ? (flip ? `뒤집고 ${num(6 - u, 1)}초` : `${num(u, 1)}초`) : small ? `둘레 ${num(M.stretch(C2, G, u), 1)}배` : `${num(u, 1)}초 뒤, 둘레 ${num(M.stretch(C2, G, u), 1)}배`, P.x + P.w / 2, P.y + (small ? 13 : 22), px, {c: ui.back ? QC : PC, W: w});
  };
  /* 카드 한 벌: 운동량이 같은 줄은 통째로 옆으로 간다 */
  const card = (g, w, h, m) => {
    const {small, t} = m, Q = stage(m), px = small ? 13 : 16, F = plane(g, m, Q, {kind: 'plain', q0: -.6, q1: 2.8, p0: .28, p1: 2.6}), n = 8, z = still ? .8 : key(t, [[0, 0], [.7, 0], [3.3, 1], [5.8, 1], [6.8, 0]]), hh = 1 / n;
    const box = [[-.25, 1], [.25, 1], [.25, 2], [-.25, 2], [-.25, 1]].map(([q, p]) => [F.X(q), F.Y(p)]); pen.line(g, box, 'rgba(90,80,60,.75)', small ? 1.2 : 1.8, [5, 4]);
    for (let i = 0; i < n; i++) { const p = 1 + hh * (i + .5), x0 = F.X(-.25 + p * z), x1 = F.X(.25 + p * z), y0 = F.Y(1 + hh * (i + 1)), y1 = F.Y(1 + hh * i); pen.box(g, x0, y0 + .8, x1 - x0, y1 - y0 - 1.6, small ? 2 : 4, i % 2 ? '#f0a566' : '#e8873a'); g.strokeStyle = '#a94d08'; g.lineWidth = small ? .8 : 1.3; g.strokeRect(x0, y0 + .8, x1 - x0, y1 - y0 - 1.6); if ((i === 0 || i === n - 1) && z > .02) force(g, F.X(-.25) + (small ? 2 : 4), (y0 + y1) / 2 + (i ? -1 : 1) * (y1 - y0) * 1.1, x0 + (small ? 2 : 4), (y0 + y1) / 2 + (i ? -1 : 1) * (y1 - y0) * 1.1, WC, small ? 2.6 : 4.4); }
    const xa = F.X(-.25 + 1.0625 * z), xb = F.X(.25 + 1.0625 * z), y = F.Y(1) + (small ? 20 : 34), xs = F.X(.25 + 1.9375 * z) + (small ? 9 : 18); pen.arrow(g, (xa + xb) / 2, y, xa, y, QC, small ? 1.4 : 2.2); pen.arrow(g, (xa + xb) / 2, y, xb, y, QC, small ? 1.4 : 2.2); pen.text(g, '너비 0.5', (xa + xb) / 2, y + (small ? 10 : 17), px, {c: QC, w: 600});
    pen.arrow(g, xs, F.Y(1.5), xs, F.Y(1), PC, small ? 1.4 : 2.2); pen.arrow(g, xs, F.Y(1.5), xs, F.Y(2), PC, small ? 1.4 : 2.2); pen.text(g, '높이 1', xs + (small ? 6 : 10), F.Y(1.5), px, {al: 'left', c: PC, w: 600}); head(g, m, F, Q, '넓이 0.5 × 1 = 0.5');
  };
  /* 옆으로, 위아래로 번갈아 밀기: 4번과 16번 */
  const split2 = (g, w, h, m) => {
    const {small, t} = m, px = small ? 13 : 16, T = 1.5, x = still ? .5 : key(t, [[0, 0], [.4, 0], [6.4, 1], [8.4, 1]]), W = 8.4, a = still ? 1 : min(1, (t % W) / .3, (W - t % W) / .3), v = still ? .5 : clamp((t % W - .4) / 6, 0, 1), S = M.swarm(1, 0); void x;
    cut(m, 1, 1).forEach((Q, j) => {
      const F = plane(g, m, Q, {kind: 'plain', q0: -2.1, q1: 2.7, p0: -5, p1: 1.4}), n = j ? 16 : 4, u = v * n, i = min(n, floor(u + 1e-9)), f = u - i, tau = T / n; let P = M.split(M.square(1, 200), tau * i, max(1, i)); if (i === 0) P = M.square(1, 200); const side = f > 1e-6 && f < .5; if (f > 1e-6) { P = M.slideQ(P, tau * ease(min(1, f * 2))); if (f > .5) P = M.slideP(P, tau * ease(f * 2 - 1)); }
      blob(g, m, F, P, {a}); blob(g, m, F, S.at(T * v), {a, line: 1, c: DOT, w: small ? 1.4 : 2.2, dash: [5, 4]});
      head(g, m, F, Q, j ? '잘게 16번' : '크게 4번'); if (!j) pen.text(g, i >= n || v === 0 ? '' : side ? '옆으로' : '위아래로', F.l + (small ? 6 : 14), F.b - (small ? 12 : 20), px, {al: 'left', c: side ? WC : FC, w: 600}); else pen.text(g, small ? '점선: 진짜' : '점선: 진짜 흐름', F.l + (small ? 6 : 14), F.b - (small ? 12 : 20), px, {al: 'left', c: DOT, w: 600});
    });
  };
  const drag = (g, w, h, m) => { const R = roll(m, 8, 1.4); cut(m, 1, 1).forEach((Q, j) => { const G = j ? .2 : 0, F = plane(g, m, Q, {q0: -2.9, q1: 2.9}); blob(g, m, F, M.swarm(1, G).at(0), {line: 1, c: 'rgba(90,80,60,.75)', w: m.small ? 1.2 : 1.8, dash: [5, 4]}); blob(g, m, F, M.swarm(1, G).at(R.u), {a: R.a}); head(g, m, F, Q, `넓이 ${areaT(1, G, R.u)}`); pen.text(g, j ? '저항 0.2' : '저항 없음', F.l + (m.small ? 6 : 14), F.b - (m.small ? 12 : 20), m.small ? 13 : 16, {al: 'left', c: j ? FC : C.ink, w: 600}); }); };
  /* 같은 점의 길을 K 와 H 의 지도에 */
  const cross = (g, w, h, m) => {
    const {small, t} = m, R = M.track(100 * RAD, 0), u = still ? R.T * .18 : t % R.T, z = R.at(u), px = small ? 13 : 16;
    cut(m, 1, 1).forEach((Q, j) => {
      const F = plane(g, m, Q, {kind: j ? 'H' : 'K', q0: -2.6, q1: 2.6, p0: -5, p1: 4.2}), c = j ? HC : WC; contour(g, m, F, R.E, DOT, small ? 1.8 : 3); head(g, m, F, Q, j ? `H = ${trim(R.E, 1)} J` : `K = ${trim(z[1] * z[1] / 2, 1)} J`, c);
      if (!j) for (const p of [-3, -2, -1, 1, 2, 3]) for (const d of [-1, 1]) { const q = d * M.reach(R.E - p * p / 2), near = max(0, 1 - hypot(q - z[0], (p - z[1])) / .7); pen.dot(g, F.X(q), F.Y(p), (small ? 3 : 4.6) + near * (small ? 3 : 5), '#fff'); loop(g, F.X(q), F.Y(p), (small ? 3 : 4.6) + near * (small ? 3 : 5), c, small ? 1.6 : 2.6); }
      const [q, p] = z, k = .3, X = F.X(q), Y = F.Y(p); force(g, X, Y, X + p * k * F.kx, Y - M.pdot(q) * k * F.ky, DOT, small ? 3.6 : 6); spot(g, m, F, q, p); pen.text(g, j ? (small ? 'H의 선' : 'H의 등고선: 따라가요') : small ? 'K의 선' : 'K의 등고선: 넘나들어요', F.l + (small ? 6 : 14), F.b - (small ? 12 : 20), px, {al: 'left', c, w: 600});
    });
  };
  /* 힘을 받지 않는 수레 무리 */
  const carts = (g, w, h, m) => {
    const {small, ui} = m, on = ui.carts === 2, S = stage(m), top = S.h * (small ? .31 : .3), Q = {x: S.x, y: S.y + top, w: S.w, h: S.h - top}, px = small ? 13 : 16, F = plane(g, m, Q, {kind: 'plain', deg: 0, q0: -.6, q1: 9.2, p0: 0, p1: 2.8, xn: '자리 x (m)', yn: '운동량 p (kg·m/s)'}), R = roll(m, 3, 2.2), u = R.u, y = S.y + top * (small ? .46 : .5);
    for (const x of [0, 2, 4, 6, 8]) pen.text(g, `${x}`, F.X(x), F.b + (small ? 9 : 14), px, {halo: 0, c: C.soft}); for (const p of [1, 2]) { pen.text(g, `${p}`, F.l - (small ? 4 : 8), F.Y(p), px, {al: 'right', halo: 0, c: C.soft}); pen.line(g, [[F.l, F.Y(p)], [F.r, F.Y(p)]], 'rgba(120,125,130,.3)', 1, [4, 4]); }
    pen.box(g, F.l, y, F.r - F.l, small ? 4 : 8, 3, '#b9b49c'); g.save(); g.globalAlpha = R.a; const cw = small ? 11 : 22, ch = small ? 8 : 15; for (let i = 0; i < 15; i++) { const a = i / 14, b = i === 14 ? 1 : (i * .618) % 1, p = 1 + b, x = F.X(2 * a + p * u); pen.box(g, x - cw / 2, y - ch - (small ? 3 : 5), cw, ch, 3, i % 2 ? '#f0a566' : BC); g.strokeStyle = '#a94d08'; g.lineWidth = 1; g.strokeRect(x - cw / 2, y - ch - (small ? 3 : 5), cw, ch); for (const d of [-1, 1]) pen.dot(g, x + d * cw * .28, y - (small ? 2 : 3.4), small ? 2 : 3.6, '#4b4538'); if (on || u < .02) pen.dot(g, x, F.Y(p), small ? 1.8 : 3.2, '#7a3a06'); }
    const wd = 2 + u, xa = F.X(u), yb = y + (small ? 13 : 24); pen.line(g, [[xa, yb], [F.X(u + wd), yb]], QC, small ? 1.6 : 2.6); for (const x of [xa, F.X(u + wd)]) pen.line(g, [[x, yb - 5], [x, yb + 5]], QC, small ? 1.6 : 2.6); pen.text(g, `${trim(wd, 1)} m`, (xa + F.X(u + wd)) / 2, yb + (small ? 10 : 16), px, {c: QC, w: 600}); g.restore();
    const box = [[0, 1], [2, 1], [2, 2], [0, 2]]; if (!on) { blob(g, m, F, box, {once: 1}); pen.text(g, '?', F.X(5.5), F.Y(1.5), small ? 26 : 46, {c: AT, w: 600}); } else { blob(g, m, F, box, {line: 1, c: 'rgba(90,80,60,.75)', w: 1.6, dash: [5, 4], once: 1}); blob(g, m, F, M.slideQ(box, u), {a: R.a, once: 1}); head(g, m, F, Q, '넓이 2 × 1 = 2'); }
  };
  /* H 로만 만든 양 */
  const zero = (g, w, h, m) => {
    const {small, ui, t} = m, on = ui.zero === 2, R = M.track(100 * RAD, 0), W = 6, u = still ? 4 : t % 6.8, z = R.at(min(u, W)); const [P, Q] = cut(m, .85, 1.15), F = plane(g, m, Q, on ? {} : {kind: 'plain'}); contour(g, m, F, R.E, DOT, small ? 1.8 : 3); spot(g, m, F, ...z); if (!on) { dial(g, m, P, z[0], {arc: z[0]}); return; }
    const U = q => M.H(q, 0), f1 = x => R.at(x)[1], f2 = x => U(R.at(x)[0]), v = min(u, W); strips(g, m, P, W, v, [{n: '운동량 p', c: PC, f: f1, lo: -3.4, hi: 3.4, v: sg(f1(v))}, {n: small ? '위치 에너지' : '위치 에너지 (J)', c: QC, f: f2, lo: 0, hi: 5.4, v: small ? '' : trim(f2(v), 1)}, {n: 'H의 제곱', c: HC, f: () => R.E ** 2, lo: 0, hi: 30, v: trim(R.E ** 2, 0)}]);
  };
  Flow.add('X15-04', {parts: [map, flock]});
})();
