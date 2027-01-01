/* X23-01 나란한 전류 사이의 힘: ① 두 도선(포일 두 줄, 자기장, 힘의 방향, 자기력선) ② 여러 도선(네 귀퉁이, 한 줄, 다발, 번개가 조인 관).
   포일이 휘는 정도는 크게 그렸다. 도선은 끝없이 길고 가늘다고 본다. 계산은 X23-01-model.js (전류 A, 거리 cm, 자기장 μT, 힘 mN/m) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X23_01;
  const {min, max, abs, floor, round, PI, sin, cos, exp, sqrt, atan2, hypot, sign} = Math, TAU = PI * 2, RAD = PI / 180;
  const MAG = C.orange, MAGT = C.orangeT, FOR = C.plum, LEN = C.green, GREY = '#8b97a2', CU = '#c87941', CUD = '#8a4b22', CUL = '#f0b482';
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const oval = (g, x, y, a, b, c, q = 0) => { g.beginPath(); g.ellipse(x, y, max(0, a), max(0, b), q, 0, 7); g.fillStyle = c; g.fill(); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const faint = (g, a, f) => { if (a < .01) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  /* 넓은 화면에서 글이 놓이는 쪽을 바탕색으로 덮는다 */
  const veil = (g, m, c) => {
    const x0 = m.A.x0, h = m.h;
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 8, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 78, h);
  };
  /* 그림이 들어갈 자리 */
  const room = m => { const {w, h, A, small} = m, x = A.x0 + (small ? 6 : 14), y = A.y0 + (small ? 2 : 12); return {x, y, w: w - (small ? 6 : 24) - x, h: h - (small ? 8 : 22) - y}; };
  /* 비스듬히 보는 눈: x 오른쪽, y 위, z 보는 사람 쪽. 셋째 값은 보는 사람에게 가까운 정도 */
  const cam = (cx, cy, k, az, el) => { const ca = cos(az * RAD), sa = sin(az * RAD), ce = cos(el * RAD), se = sin(el * RAD); return (x, y, z) => { const d = z * ca - x * sa; return [cx + k * (x * ca + z * sa), cy - k * (y * ce - d * se), d * ce + y * se]; }; };
  const head = (g, x, y, a, r, c) => pen.area(g, [[x + cos(a) * r, y + sin(a) * r], [x + cos(a + 2.45) * r, y + sin(a + 2.45) * r], [x + cos(a - 2.45) * r, y + sin(a - 2.45) * r]], c);
  /* 도선의 단면: 나오는 전류 ⊙ (d > 0), 들어가는 전류 ⊗ (d < 0) */
  const cut = (g, x, y, r, d, rim = CUD) => {
    pen.dot(g, x, y, r + max(1.5, r * .16), rim); pen.dot(g, x, y, r, CUL);
    if (d > 0) pen.dot(g, x, y, r * .36, '#4a2508');
    if (d < 0) for (const q of [-1, 1]) pen.line(g, [[x - r * .5, y - q * r * .5], [x + r * .5, y + q * r * .5]], '#4a2508', max(1.6, r * .24));
  };
  const copper = (g, P, wd) => { pen.line(g, P, CUD, wd); pen.line(g, P, CU, wd * .74); pen.line(g, P.map(p => [p[0] - wd * .16, p[1]]), 'rgba(255,236,214,.75)', wd * .18); };
  const bead = (g, x, y, r) => { pen.dot(g, x, y, r, '#a86f00'); pen.dot(g, x, y, r * .76, '#ffcb3d'); };
  const note = (g, m, t, x, y, al = 'right') => pen.text(g, t, x, y, m.small ? 13 : 14, {al, c: C.soft, halo: 4});
  const ONE = '#8a5f00', TWO = '#1d6f7a', BG = '244,241,251';
  const F2 = s => M.pull(s.I1, s.I2, s.d);

  const bench = (g, w, h, m, yb) => { pen.fade(g, 0, 0, w, h, '#ece8f7', '#faf9fd'); if (yb) { pen.fade(g, 0, yb, w, h - yb, '#d9cdbb', '#c8b99f'); pen.box(g, 0, yb, w, m.small ? 2 : 4, 0, '#b8a686'); } };

  /* ══ 1. 두 도선 ══ */
  /* 포일이 가운데에서 휘는 정도(cm). + 는 서로 다가간다. 보기 좋게 과장한 값이라 화면에 밝힌다 */
  const bowOf = (F, d) => { const l = F >= 0 ? (d - .5) / 2 * .95 : 1.7; return l * Math.tanh(.5 * F / l); };
  /* 포일 두 줄이 걸린 틀 */
  const strips = (g, m, B, q, o = {}) => {
    const {small, mem} = m, z = o.z, cx = B.x + B.w / 2, yT = B.y + (small ? 14 : 26), sh = small ? 24 : 46, yB = B.y + B.h - sh - (small ? 6 : 14), wd = max(small ? 5 : 8, z * .24), fw = min(B.w - (small ? 4 : 10), max(q.d, o.dm || q.d) * z + (small ? 54 : 150));
    const X = (i, u) => cx + (i ? 1 : -1) * (q.d / 2 - q.b * 4 * u * (1 - u)) * z, Y = u => mix(yB, yT, u);
    /* 틀 */
    for (const e of [-1, 1]) { const x = cx + e * fw / 2; pen.line(g, [[x, B.y + B.h], [x, yT - (small ? 6 : 12)]], '#8f9aa8', small ? 4 : 8); pen.line(g, [[x - (small ? 1 : 2), B.y + B.h], [x - (small ? 1 : 2), yT - (small ? 6 : 12)]], '#c6ced8', small ? 1.2 : 2.4); }
    pen.box(g, cx - fw / 2 - (small ? 4 : 8), yT - (small ? 11 : 21), fw + (small ? 8 : 16), small ? 8 : 15, small ? 3 : 5, '#7d8998'); pen.box(g, cx - fw / 2 - (small ? 4 : 8), yT - (small ? 11 : 21), fw + (small ? 8 : 16), small ? 3 : 5, small ? 2 : 4, '#aab4c0');
    [0, 1].forEach(i => {
      const I = i ? q.I2 : q.I1, c = i ? TWO : ONE, x = X(i, 0), P = Array.from({length: 33}, (_, k) => [X(i, k / 32), Y(k / 32)]), on = abs(I) > .2;
      /* 전원 장치: 화면에 전류와 방향 */
      const sw = small ? min(54, max(50, q.d * z - 4)) : min(112, max(74, q.d * z - 10)), sx = q.d * z < sw + 4 ? (i ? cx + 2 : cx - sw - 2) : x - sw / 2;
      pen.box(g, sx, yB + (small ? 6 : 12), sw, sh, small ? 4 : 7, '#4b5866'); pen.box(g, sx + (small ? 3 : 6), yB + (small ? 9 : 18), sw - (small ? 6 : 12), sh - (small ? 7 : 20), small ? 2 : 4, '#dff0e6');
      pen.text(g, `${num(abs(I))} A${on ? (I > 0 ? ' ↑' : ' ↓') : ''}`, sx + sw / 2, yB + (small ? 9 : 18) + (sh - (small ? 7 : 20)) / 2 + .5, small ? 13 : 16, {halo: 0, w: 600, c});
      pen.line(g, P, '#7f8b99', wd + (small ? 1.6 : 2.6)); pen.line(g, P, '#dfe5ec', wd); pen.line(g, P.map(p => [p[0] - wd * .22, p[1]]), 'rgba(255,255,255,.9)', wd * .22);
      for (const y of [yT, yB]) { pen.box(g, x - wd * .9, y - (small ? 5 : 9), wd * 1.8, small ? 10 : 18, 2, CUD); pen.box(g, x - wd * .9, y - (small ? 5 : 9), wd * 1.8, small ? 7 : 13, 2, CU); }
      if (on) for (let k = 0; k < 7; k++) { const u = (((mem['p' + i] || 0) + k / 7) % 1 + 1) % 1; faint(g, min(1, u * 9, (1 - u) * 9), () => bead(g, X(i, u), Y(u), small ? 2.6 : 4.4)); }
    });
    /* 붙들고 있는 막대 */
    if (o.hold > .01) faint(g, o.hold * 1.4, () => { const y = Y(.5) + (1 - o.hold) * (small ? 14 : 30), a = X(0, .5) - (small ? 16 : 34), b = X(1, .5) + (small ? 16 : 34); pen.box(g, a, y - (small ? 5 : 9), b - a, small ? 10 : 18, small ? 3 : 5, '#a9875a'); pen.box(g, a, y - (small ? 5 : 9), b - a, small ? 4 : 7, small ? 2 : 4, '#cfae7f'); for (const i of [0, 1]) { const x = X(i, .5); pen.box(g, x - wd * .85, y - (small ? 8 : 14), wd * 1.7, small ? 16 : 28, 3, '#e7cfa6'); pen.line(g, [[x, y - (small ? 6 : 11)], [x, y + (small ? 6 : 11)]], '#7f8b99', small ? 1.4 : 2); } });
    /* 힘: 값에 비례하는 길이 */
    if (o.f) { const L = q.F * o.f, y = Y(.5); for (const i of [0, 1]) { const x = X(i, .5), e = i ? -1 : 1; if (abs(L) > 3) pen.arrow(g, x, y, x + e * L, y, FOR, small ? 3.6 : 6); } }
    if (o.dl) { const y = yT + (small ? 20 : 34); pen.span(g, X(0, 0), y, X(1, 0), y, LEN, small ? 2 : 3, small ? 4 : 6); const wide = q.d * z > (small ? 64 : 90); pen.chip(g, `${trim(q.d, 1)} cm`, wide ? cx : X(1, 0) + (small ? 10 : 16), y, small ? 13 : 15, {al: wide ? 'center' : 'left', c: LEN, W: m.w}); }
    return {X, Y, cx, yT, yB, wd};
  };
  /* 놓으면 휘었다가 흔들리며 자리 잡는 포일. 장면이 정한 목표(bt)를 따라간다 */
  const sway = (m, e) => {
    const q = m.mem, n = 4;
    q.p0 = ((q.p0 || 0) + e * (q.c0 || 0) * .018) % 1; q.p1 = ((q.p1 || 0) + e * (q.c1 || 0) * .018) % 1;
    if (q.bt == null) return;
    if (still || q.grip) { q.b = still ? q.bt : q.b + ((q.grip ? 0 : q.bt) - q.b) * min(1, e * 9); q.bv = 0; return; }
    for (let i = 0; i < n; i++) { const d = e / n; q.bv += (64 * (q.bt - q.b) - 3.4 * q.bv) * d; q.b += q.bv * d; }
  };
  /* 자기력선 그림을 값마다 한 번만 셈한다 */
  const fieldOf = (m, W, X, Y, h, step) => { const k = [X, Y, h, step, ...W.flatMap(w => [w.I, w.x, w.y].map(v => round(v * 20)))].join(), c = m.mem.maps || (m.mem.maps = new Map()); if (!c.has(k)) { if (c.size > 60) c.clear(); c.set(k, M.contours(W.filter(w => abs(w.I) > .2), X, Y, h, step)); } return c.get(k); };
  const field = (g, m, B, W, z, o = {}) => {
    const {small} = m, cx = B.x + B.w / 2, cy = o.cy ?? B.y + B.h / 2, X = B.w / 2 / z, Y = max(cy - B.y, B.y + B.h - cy) / z, step = o.step || 2, L = fieldOf(m, W, round(X * 10) / 10 + .1, round(Y * 10) / 10 + .1, (small ? 5 : 7) / z, step), T = (x, y) => [cx + x * z, cy - y * z];
    g.save(); g.beginPath(); g.roundRect(B.x, B.y, B.w, B.h, 12); g.clip();
    g.beginPath(); for (const p of L) { g.moveTo(cx + p[0] * z, cy - p[1] * z); g.lineTo(cx + p[2] * z, cy - p[3] * z); } g.strokeStyle = o.c || MAG; g.lineWidth = small ? 1.2 : 1.8; g.lineCap = 'round'; g.setLineDash([]); g.stroke();
    /* 방향을 나타내는 촉: 몇 줄기를 따라가며 자기력선과 만나는 곳에 */
    const V = W.filter(w => abs(w.I) > .2);
    if (V.length) for (const [ax, ay, bx, by] of o.rays || []) {
      let a = M.psi(V, ax, ay) / step;
      for (let i = 1; i <= 160; i++) { const x = mix(ax, bx, i / 160), y = mix(ay, by, i / 160), b = M.psi(V, x, y) / step; if (floor(a) !== floor(b) && abs(a - b) < 1 && (max(floor(a), floor(b)) % 2 + 2) % 2 === 0 && V.every(w => hypot(x - w.x, y - w.y) > (small ? 15 : 24) / z)) { const f = M.B(V, x, y); if (hypot(...f) > 4) head(g, ...T(x, y), atan2(-f[1], f[0]), small ? 4 : 6.5, MAGT); } a = b; }
    }
    g.restore();
    return T;
  };
  const topTag = (g, m, B, t) => pen.chip(g, t, B.x + B.w - (m.small ? 5 : 12), B.y + (m.small ? 15 : 24), m.small ? 13 : 14, {al: 'right', c: C.soft, W: m.w});
  const rays2 = d => [[-d / 2, 0, -d / 2 - 5, .3], [d / 2, 0, d / 2 + 5, .3], [0, 0, 0, 5], [0, 0, 0, -5], [-d / 2, 0, 0, 0], [d / 2, 0, 0, 0]];

  /* ── 비스듬히 본 두 도선 ── */
  const wire3 = (g, m, P, x, c, ph, I, y0 = -1.75, y1 = 2.45, bow = 0) => {
    const {small} = m, k = small ? 5 : 11, L = Array.from({length: 25}, (_, i) => { const u = i / 24, y = mix(y0, y1, u); return P(x - bow * 4 * u * (1 - u), y, 0); });
    copper(g, L, k);
    if (abs(I) > .2) for (let i = 0; i < 7; i++) { const u = ((ph + i / 7) % 1 + 1) % 1; faint(g, min(1, u * 9, (1 - u) * 9), () => bead(g, ...P(x - bow * 4 * u * (1 - u), mix(y0, y1, u), 0).slice(0, 2), small ? 2.6 : 4.8)); }
  };
  const ringR = Array.from({length: 9}, (_, i) => .62 * 1.34 ** i);
  const halfRing = (g, m, P, r, front, a, dir) => {
    const s = front ? 0 : PI, pts = Array.from({length: 41}, (_, i) => { const t = s + PI * i / 40; return P(r * cos(t), 0, r * sin(t)); });
    faint(g, a, () => {
      pen.line(g, pts, MAG, m.small ? 1.4 : 2.2);
      /* 전류가 위로 흐르면 위에서 보아 시계 반대 방향: +x 에서 −z 쪽으로 */
      if (front) { const t = PI * .5, p = P(r * cos(t + dir * .05), 0, r * sin(t + dir * .05)), q = P(r * cos(t - dir * .05), 0, r * sin(t - dir * .05)); head(g, q[0], q[1], atan2(q[1] - p[1], q[0] - p[0]), m.small ? 4 : 7, MAGT); }
    });
  };
  const view3 = m => { const R = room(m), {small} = m, k = small ? R.h / 5.1 : min(R.h / 4.9, R.w / 8.4); return {R, k, P: cam(R.x + R.w * .36, R.y + R.h * .51, k, -28, 24)}; };
  const arrow3 = (g, P, a, b, c, wd) => { const p = P(...a), q = P(...b); pen.arrow(g, p[0], p[1], q[0], q[1], c, wd); return q; };
  /* 전류를 켜면 자기장이 둘레로 퍼지고, 도선 2 가 4 cm 에서 2 cm 로 다가온다 */
  const around = (g, m) => {
    const {small} = m, {R, P} = view3(m), t = still ? 5 : m.t % 9, on = still ? 1 : clamp(t / 1.1, 0, 1) * (1 - ease((t - 8.3) / .7)), d = still ? 2 : key(t, [[0, 4], [2.6, 4], [4.4, 2], [8.2, 2], [9, 4]]), B = M.field(10, d), px = small ? 13 : 16, wob = 1.15;
    m.mem.c0 = 10; m.mem.c1 = 0;
    const al = i => clamp(on * (ringR.length + 2) - i, 0, 1) * (i % 2 ? .75 : .9);
    ringR.forEach((r, i) => halfRing(g, m, P, r, 0, al(i), 1));
    wire3(g, m, P, 0, ONE, m.mem.p0 || 0, 10 * on);
    faint(g, .9, () => wire3(g, m, P, d, TWO, 0, 0));
    ringR.forEach((r, i) => halfRing(g, m, P, r, 1, al(i), 1));
    const L = B / 100 * wob * on, a = P(d, 0, 0); pen.dot(g, a[0], a[1], small ? 4 : 7, MAGT);
    if (L > .1) { const q = arrow3(g, P, [d, 0, 0], [d, 0, -L * 1.5], MAGT, small ? 4.5 : 8); pen.chip(g, `${num(B)} μT`, q[0] + (small ? 8 : 16), q[1] - (small ? 9 : 16), px + (small ? 0 : 2), {al: 'left', c: MAGT, W: m.w}); }
    /* 거리: 도선 아래쪽에서 잰다 */
    const e = P(0, -1.3, 0), f = P(d, -1.3, 0); pen.span(g, e[0], e[1], f[0], f[1], LEN, small ? 2.2 : 3.4, small ? 4 : 7); pen.chip(g, `${trim(d, 1)} cm`, (e[0] + f[0]) / 2, (e[1] + f[1]) / 2 + (small ? 1 : 2), px, {c: LEN, W: m.w});
    tags(g, m, P, d);
  };
  const tags = (g, m, P, d) => { const px = m.small ? 13 : 15, a = P(0, 2.45, 0), b = P(d, 2.45, 0); pen.chip(g, '도선 1', a[0] - (m.small ? 8 : 16), a[1] + (m.small ? 8 : 14), px, {al: 'right', c: ONE, W: m.w}); pen.chip(g, '도선 2', b[0] + (m.small ? 8 : 16), b[1] + (m.small ? 8 : 14), px, {al: 'left', c: TWO, W: m.w}); };
  /* 전류 화살표를 자기장 쪽으로 감아쥐면 힘 */
  const grip3 = (g, m) => {
    const {small} = m, {P} = view3(m), t = still ? 5 : m.t % 8, sw = ease((t - 1) / 1.5), fo = ease((t - 2.5) / .9) * (1 - ease((t - 7.4) / .6)), al = still ? 1 : 1 - ease((t - 7.4) / .6), px = small ? 14 : 18, d = 2, bow = .5 * ease((t - 3.2) / 1) * (1 - ease((t - 7.2) / .8));
    m.mem.c0 = 10; m.mem.c1 = 10;
    ringR.forEach((r, i) => halfRing(g, m, P, r, 0, .32, 1));
    wire3(g, m, P, 0, ONE, m.mem.p0 || 0, 10);
    wire3(g, m, P, d, TWO, m.mem.p1 || 0, 10, -1.75, 2.45, bow);
    ringR.forEach((r, i) => halfRing(g, m, P, r, 1, .32, 1));
    const x = d - bow, o = [x, 0, 0];
    if (fo > .02) { const q = arrow3(g, P, o, [x - 1.25 * fo, 0, 0], FOR, small ? 5.5 : 10); if (fo > .6) pen.chip(g, '힘 F', q[0] + (small ? 24 : 48), q[1] + (small ? 29 : 38), px, {c: FOR, W: m.w}); }
    arrow3(g, P, o, [x, 0, -1.7], MAGT, small ? 5 : 9); arrow3(g, P, o, [x, 1.7, 0], TWO, small ? 5 : 9);
    faint(g, al, () => { const n = 26, pts = []; for (let i = 0; i <= n; i++) { const a = PI / 2 * (still ? 1 : sw) * i / n; pts.push(P(x, 1.15 * cos(a), -1.15 * sin(a))); } if (pts.length && (still || sw > .05)) { pen.line(g, pts, '#46596a', small ? 2 : 3.4, [small ? 5 : 8, small ? 3 : 5]); const a = pts[n], b = pts[n - 3]; head(g, a[0], a[1], atan2(a[1] - b[1], a[0] - b[0]), small ? 6 : 10, '#46596a'); } });
    const i2 = P(x, 1.7, 0), b1 = P(x, 0, -1.7);
    pen.chip(g, 'I₂', i2[0] - (small ? 10 : 20), i2[1] + (small ? 2 : 6), px, {al: 'right', c: TWO, W: m.w}); pen.chip(g, 'B₁', b1[0] + (small ? 8 : 14), b1[1] - (small ? 2 : 4), px, {al: 'left', c: MAGT, W: m.w});
    tags(g, m, P, d);
  };

  /* 위에서 본 두 도선. I₂ 를 뒤집으면 자기력선이 모습을 바꾼다 */
  const flip = (g, m) => {
    const {small} = m, R = room(m), z = small ? 36 : min(R.h / 5.6, R.w / 9), I2 = still ? 10 : round(key(m.t, [[0, 10], [3, 10], [4.3, -10], [7.7, -10], [9, 10]])), B = {x: R.x, y: R.y, w: R.w, h: R.h}, d = 2, W = [{I: 10, x: -1, y: 0}, {I: I2, x: 1, y: 0}];
    m.mem.c0 = 10; m.mem.c1 = I2;
    card(g, B.x, B.y, B.w, B.h, 12, '#fffdf9');
    const T = field(g, m, B, W, z, {rays: rays2(d), step: 2}), r = small ? 11 : 19, F = M.pull(10, I2, d), L = F * (small ? 30 : 62);
    W.forEach((w, i) => { const [x, y] = T(w.x, 0), e = i ? -1 : 1; if (abs(L) > 4) pen.arrow(g, x, y, x + e * L + e * sign(L) * r * .5, y, FOR, small ? 5 : 9); cut(g, x, y, r, abs(w.I) < .5 ? 0 : w.I, i ? TWO : ONE); });
    const px = small ? 14 : 19, c = B.x + B.w / 2; if (abs(I2) > 4) pen.chip(g, I2 > 0 ? '같은 쪽: 당겨요' : '반대쪽: 밀어요', c, B.y + B.h - (small ? 18 : 34), px, {c: FOR, W: m.w});
    pen.chip(g, '도선 1', T(-1, 0)[0] - (small ? 4 : 0), T(0, 0)[1] - r - (small ? 15 : 24), small ? 13 : 15, {c: ONE, W: m.w}); pen.chip(g, '도선 2', T(1, 0)[0] + (small ? 4 : 0), T(0, 0)[1] - r - (small ? 15 : 24), small ? 13 : 15, {c: TWO, W: m.w});
    topTag(g, m, B, '위에서 본 자기력선');
  };

  /* 두 네모: 상대가 만든 자기장 × 내 전류 */
  const areas = (g, m) => {
    const {small} = m, R = room(m), I1 = still || m.mem.own ? m.s.I1 : key(m.t, [[0, 5], [1.2, 5], [3.4, 20], [7.6, 20], [8.8, 5]]), I2 = 5, d = 2, B1 = M.field(I1, d), B2 = M.field(I2, d), F = M.pull(I1, I2, d), th = small ? 62 : 128, gap = small ? 6 : 16, cw = (R.w - gap) / 2, cy = R.y + th / 2, px = small ? 13 : 16;
    m.mem.c0 = I1; m.mem.c1 = I2;
    card(g, R.x, R.y, R.w, th, 12, '#fffdf9');
    const r = small ? 12 : 21, xs = [R.x + R.w * .3, R.x + R.w * .7], L = F * (small ? 34 : 88);
    xs.forEach((x, i) => { const e = i ? -1 : 1; pen.arrow(g, x, cy, x + e * (L + r), cy, FOR, small ? 5 : 9); cut(g, x, cy, r, 1, i ? TWO : ONE); pen.text(g, `도선 ${i + 1}`, x - e * (r + (small ? 8 : 14)), cy - (small ? 9 : 12), px, {al: i ? 'left' : 'right', c: i ? TWO : ONE, w: 600, halo: 0}); pen.text(g, `${num(i ? I2 : I1)} A`, x - e * (r + (small ? 8 : 14)), cy + (small ? 9 : 12), px, {al: i ? 'left' : 'right', c: i ? TWO : ONE, halo: 0}); });
    const y = R.y + th + gap, H = R.h - th - gap;
    [[B2, I1, TWO, ONE, '도선 1의 힘', 2], [B1, I2, ONE, TWO, '도선 2의 힘', 1]].forEach(([b, I, cb, ci, t, n], i) => {
      const x = R.x + i * (cw + gap), l = small ? 30 : 58, bt = small ? 24 : 42, tp = small ? 25 : 50, W = cw - l - (small ? 10 : 26), K = H - bt - tp, x0 = x + l, y0 = y + H - bt, w = W * b / 200, h = K * I / 20;
      card(g, x, y, cw, H);
      pen.line(g, [[x0, y0 - K], [x0, y0], [x0 + W, y0]], '#c3ccd5', 1.5);
      pen.box(g, x0, y0 - h, w, h, 2, 'rgba(160,58,148,.28)'); pen.line(g, [[x0, y0], [x0 + w, y0]], MAG, small ? 3 : 5); pen.line(g, [[x0, y0], [x0, y0 - h]], ci, small ? 3 : 5);
      pen.text(g, t, x + (small ? 7 : 14), y + (small ? 13 : 24), small ? 13 : 17, {al: 'left', halo: 0, w: 600, c: FOR}); pen.text(g, `${num(F, 2)} mN/m`, x + cw - (small ? 7 : 14), y + (small ? 13 : 24), small ? 13 : 17, {al: 'right', halo: 0, w: 600, c: FOR});
      pen.text(g, `B${n ? (n === 1 ? '₁' : '₂') : ''} ${num(b)} μT`, clamp(x0 + w / 2, x0 + (small ? 30 : 42), x0 + W - (small ? 28 : 40)), y0 + (small ? 12 : 21), small ? 13 : 15, {halo: 0, w: 600, c: MAGT});
      pen.text(g, `${num(I)}`, x0 - (small ? 6 : 10), y0 - h / 2 - (small ? 7 : 9), small ? 13 : 15, {al: 'right', halo: 0, w: 600, c: ci}); pen.text(g, 'A', x0 - (small ? 6 : 10), y0 - h / 2 + (small ? 7 : 9), small ? 13 : 15, {al: 'right', halo: 0, w: 600, c: ci});
    });
  };

  /* 거리에 따른 힘 */
  const curveD = (g, m, B, d, I1, I2, trace) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 28 : 50, pb = small ? 32 : 52, pt = small ? 28 : 50, hi = 2.1, X = v => B.x + l + (B.w - l - (small ? 10 : 24)) * v / 8, Y = f => B.y + B.h - pb - (B.h - pt - pb) * f / hi, f = v => M.pull(I1, I2, v);
    card(g, B.x, B.y, B.w, B.h);
    pen.text(g, '1 m마다 받는 힘 (mN)', B.x + (small ? 7 : 14), B.y + (small ? 13 : 23), px, {al: 'left', halo: 0, w: 600, c: FOR}); pen.text(g, '거리 (cm)', B.x + B.w - (small ? 7 : 14), B.y + B.h - (small ? 9 : 15), px, {al: 'right', halo: 0, w: 600, c: LEN});
    for (const v of [1, 2]) { pen.line(g, [[X(0), Y(v)], [X(8), Y(v)]], '#edf0f4', 1.2); pen.text(g, `${v}`, X(0) - (small ? 6 : 10), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const v of [2, 4, 6]) pen.text(g, `${v}`, X(v), Y(0) + (small ? 9 : 14), px, {halo: 0, c: C.soft});
    pen.line(g, [[X(0), Y(hi)], [X(0), Y(0)], [X(8), Y(0)]], '#8b97a2', 1.8);
    const pts = (a, b) => Array.from({length: 90}, (_, i) => { const v = mix(a, b, i / 89); return [X(v), Y(min(hi, f(v)))]; });
    pen.line(g, pts(I1 * I2 * .02 / hi, 8), 'rgba(160,58,148,.3)', small ? 2 : 3);
    if (trace && trace > d + .01) pen.line(g, pts(d, trace), FOR, small ? 3 : 4.6);
    pen.line(g, [[X(d), Y(0)], [X(d), Y(f(d))], [X(0), Y(f(d))]], GREY, 1.4, [4, 4]); pen.dot(g, X(d), Y(f(d)), small ? 5 : 8, FOR);
    const away = ease((d - 2) / 3); pen.chip(g, `${num(f(d), 2)} mN`, X(d) + mix(small ? 8 : 16, small ? -42 : -40, away), Y(f(d)) - mix(small ? 11 : 18, small ? 19 : 30, away), small ? 13 : 16, {al: 'left', c: FOR, W: m.w});
  };
  const split = (m, k) => { const R = room(m), gap = m.small ? 6 : 16, a = R.w * k; return [{...R, w: a}, {x: R.x + a + gap, y: R.y, w: R.w - a - gap, h: R.h}]; };
  const join = (g, m) => {
    const {small, mem} = m, [L, Q] = split(m, small ? .46 : .46), t = m.t % 8.4, d = still ? 2 : key(t, [[0, 6], [1, 6], [3.4, 2], [7.4, 2], [8.4, 6]]), F = M.pull(10, 10, d), z = small ? 20 : min(42, (L.w - 110) / 6.4);
    mem.c0 = mem.c1 = 10; mem.b = mem.bt = bowOf(F, d); mem.bv = 0;
    strips(g, m, L, {I1: 10, I2: 10, d, b: mem.b, F}, {z, f: small ? 9 : 18, dl: 1, dm: 6});
    curveD(g, m, Q, d, 10, 10, t < 7.4 ? 6 : 0);
  };

  /* 떠 있는 도선: 앞에서 본 모습. 실제보다 6배 느리게 */
  const float = (g, m, done) => {
    const {small, mem} = m, R = room(m), yb = R.y + R.h - (small ? 30 : 66), z = (yb - R.y - (small ? 20 : 40)) / 3.6, x0 = R.x + (small ? 44 : 110), x1 = R.x + R.w - (small ? 20 : 60), px = small ? 13 : 16;
    bench(g, m.w, m.h, m, yb + (small ? 9 : 18));
    if (!mem.bob) mem.bob = M.bob(50, 10, .5, 3, 5);
    const t = m.t, S = mem.bob, y = !done ? 3 : still ? 2 : t < .6 ? 3 : S.P[min(S.P.length - 1, round((t - .6) / 6 / S.dt))], Y = v => yb - v * z, rest = done && (still || t > 7.4);
    /* 눈금자 */
    const rx = x0 - (small ? 26 : 60); pen.box(g, rx - (small ? 9 : 16), Y(3.5), small ? 18 : 32, yb - Y(3.5), 3, '#f3e3bf'); for (let i = 0; i <= 7; i++) { const b = i % 2 === 0; pen.line(g, [[rx + (small ? 9 : 16), Y(i / 2)], [rx + (small ? (b ? 1 : 5) : (b ? 2 : 9)), Y(i / 2)]], '#9a7a45', b ? 1.8 : 1.2); if (b && i) pen.text(g, `${i / 2}`, rx - (small ? 3 : 6), Y(i / 2), px, {halo: 0, c: '#6b4d2c', w: 600}); }
    pen.text(g, 'cm', rx, Y(3.5) - (small ? 8 : 12), px, {halo: 3, c: '#6b4d2c', w: 600});
    /* 세로 홈이 있는 기둥 둘 */
    for (const x of [x0 + (small ? 8 : 18), x1 - (small ? 8 : 18)]) { pen.box(g, x - (small ? 6 : 13), Y(3.55), small ? 12 : 26, yb - Y(3.55), 3, '#b9c4d0'); pen.box(g, x - (small ? 2 : 4), Y(3.45), small ? 4 : 8, yb - Y(3.45) - 4, 2, '#7f8c9a'); }
    /* 바닥 도선 50 A 는 오른쪽, 위 도선 10 A 는 왼쪽으로 */
    const beads = (yy, n, v, r) => { for (let i = 0; i < n; i++) { const u = (((v > 0 ? 1 : -1) * (m.t * abs(v)) + i / n) % 1 + 1) % 1; faint(g, min(1, u * 12, (1 - u) * 12), () => bead(g, mix(x0, x1, u), yy, r)); } };
    const rod = (yy, wd) => { pen.line(g, [[x0 - (small ? 6 : 14), yy], [x1 + (small ? 6 : 14), yy]], CUD, wd); pen.line(g, [[x0 - (small ? 6 : 14), yy], [x1 + (small ? 6 : 14), yy]], CU, wd * .74); pen.line(g, [[x0 - (small ? 6 : 14), yy - wd * .2], [x1 + (small ? 6 : 14), yy - wd * .2]], 'rgba(255,236,214,.7)', wd * .16); };
    rod(yb, small ? 8 : 15); beads(yb, 11, .16, small ? 2.8 : 5); rod(Y(y), small ? 4 : 7); beads(Y(y), 11, -.05, small ? 2 : 3.6);
    if (!done) for (const k of [.3, .7]) { const x = mix(x0, x1, k); pen.line(g, [[x, Y(3) - (small ? 10 : 24)], [x, Y(3) + (small ? 2 : 4)]], '#55636f', small ? 2.4 : 4); pen.line(g, [[x, Y(3) + (small ? 3 : 6)], [x + (small ? 7 : 13), Y(3) + (small ? 3 : 6)]], '#55636f', small ? 2.4 : 4); }
    const cx = (x0 + x1) / 2, K = small ? 17 : 34;
    if (done) { const w = .5 * 10, f = .02 * 500 / y; pen.arrow(g, cx, Y(y), cx, Y(y) - f / w * K, FOR, small ? 4 : 7); pen.arrow(g, cx, Y(y), cx, Y(y) + K, '#46596a', small ? 4 : 7); pen.text(g, '미는 힘', cx + (small ? 9 : 16), Y(y) - K * .62, px, {al: 'left', c: FOR, w: 600}); pen.text(g, '무게', cx + (small ? 9 : 16), Y(y) + K * .62, px, {al: 'left', c: '#46596a', w: 600}); note(g, m, '6배 느리게', x1 + (small ? 14 : 40), R.y + (small ? 8 : 10)); }
    if (rest) pen.chip(g, '2 cm', mix(x0, x1, .2), Y(2) - (small ? 16 : 28), small ? 14 : 18, {c: LEN, W: m.w});
    pen.text(g, '50 A →', mix(x0, x1, .8), yb + (small ? 17 : 32), px, {c: '#6b4a12', w: 600, halo: 3}); pen.text(g, '← 10 A', mix(x0, x1, .8), Y(y) - (small ? 13 : 20), px, {c: TWO, w: 600});
  };

  /* 같은 교류를 흘린 두 줄 */
  const swing2 = (g, m, done) => {
    const {small, mem} = m, R = room(m), P = 3.2, t = still ? P : m.t, I = 10 * cos(TAU * t / P), F = M.pull(I, I, 2), L = done ? split(m, .44) : [{x: R.x + R.w * .2, y: R.y, w: R.w * .6, h: R.h}], z = small ? 24 : 46;
    mem.c0 = mem.c1 = I; mem.b = mem.bt = done ? bowOf(F, 2) : 0; mem.bv = 0;
    strips(g, m, L[0], {I1: I, I2: I, d: 2, b: mem.b, F}, {z, hold: done ? 0 : 1, f: done ? (small ? 11 : 26) : 0, dm: 2});
    if (!done) return note(g, m, '아주 느리게 보여 줘요', R.x + R.w, R.y + (small ? 8 : 10));
    const B = L[1], px = small ? 13 : 15, l = small ? 10 : 20, hh = (B.h - (small ? 8 : 16)) / 2, n = 2.5, end = still ? n * P : min(n * P, m.t % (n * P + 2));
    [['전류', v => cos(TAU * v / P), ONE, 1], ['힘', v => cos(TAU * v / P) ** 2, FOR, 0]].forEach(([name, f, c, sg], i) => {
      const y = B.y + i * (hh + (small ? 8 : 16)), H = hh - (small ? 34 : 62), y0 = sg ? y + (small ? 24 : 44) + H / 2 : y + (small ? 24 : 44) + H, k = sg ? H / 2 : H, X = v => B.x + l + (B.w - 2 * l) * v / (n * P);
      card(g, B.x, y, B.w, hh); pen.text(g, name, B.x + (small ? 8 : 16), y + (small ? 12 : 22), px + 1, {al: 'left', halo: 0, w: 600, c}); pen.text(g, sg ? '왔다 갔다 해요' : '늘 당겨요', B.x + B.w - (small ? 8 : 16), y + (small ? 12 : 22), px, {al: 'right', halo: 0, c: C.soft});
      pen.line(g, [[X(0), y0], [X(n * P), y0]], '#c3ccd5', 1.5);
      const e = max(.02, end), pts = Array.from({length: 121}, (_, j) => { const v = e * j / 120; return [X(v), y0 - k * f(v)]; }); pen.line(g, pts, c, small ? 2.4 : 4); pen.dot(g, X(e), y0 - k * f(e), small ? 4 : 7, c);
    });
  };

  /* 나란히 날아가는 두 전자 줄기(빛의 절반 속력) */
  const beams = (g, m, done) => {
    const {small} = m, R = room(m), cy = R.y + R.h * .5, px = small ? 13 : 16, gx = R.x + (small ? 50 : 120), ex = R.x + R.w - (small ? 8 : 20), d0 = small ? 20 : 40, v = small ? 60 : 130;
    pen.box(g, R.x, R.y, R.w, R.h, small ? 10 : 16, '#1d2433');
    const yOf = (x, e) => cy + e * (d0 + (done ? (small ? 46 : 96) * ((x - gx) / (ex - gx)) ** 2 : 0));
    for (const e of [-1, 1]) {
      const y = cy + e * d0; pen.box(g, R.x + (small ? 6 : 14), y - (small ? 9 : 17), gx - R.x - (small ? 12 : 30), small ? 18 : 34, 5, '#7c8a9b'); pen.box(g, R.x + (small ? 6 : 14), y - (small ? 9 : 17), gx - R.x - (small ? 12 : 30), small ? 6 : 11, 4, '#a9b5c3'); pen.box(g, gx - (small ? 10 : 20), y - (small ? 5 : 10), small ? 10 : 20, small ? 10 : 20, 2, '#566374');
      const n = small ? 11 : 15; for (let i = 0; i < n; i++) { const x = gx + (((still ? 0 : m.t) * v + i * (ex - gx) / n) % (ex - gx)); pen.ball(g, x, yOf(x, e), small ? 4 : 7, '#4f8fe0'); pen.line(g, [[x - (small ? 2 : 3.4), yOf(x, e)], [x + (small ? 2 : 3.4), yOf(x, e)]], '#fff', small ? 1.2 : 2); }
      if (done) { const x = mix(gx, ex, .42), yy = yOf(x, e), L = small ? 34 : 72; pen.arrow(g, x, yy, x, yy + e * L, '#ff8a75', small ? 4 : 7); pen.arrow(g, x, yy, x, yy - e * L * .25, '#f0a6ec', small ? 4 : 7); }
    }
    if (!done) { const bx = mix(gx, ex, .3); pen.box(g, bx, R.y + R.h * .12, ex - bx, R.h * .76, small ? 8 : 14, '#333e52'); pen.text(g, '?', (bx + ex) / 2, cy, small ? 40 : 76, {c: '#c7d3e6', halo: 0, w: 600}); }
    else { const x = mix(gx, ex, .42); pen.text(g, '전기력', x - (small ? 8 : 14), cy - d0 - (small ? 34 : 74), px, {al: 'right', c: '#ffb3a5', halo: 0, w: 600}); pen.text(g, '자기력 ¼', x + (small ? 8 : 14), cy, px, {al: 'left', c: '#efb9ec', halo: 0, w: 600}); }
    pen.text(g, '빛의 절반 속력인 전자들', R.x + R.w - (small ? 10 : 20), R.y + R.h - (small ? 13 : 24), small ? 13 : 14, {al: 'right', c: '#aebbd0', halo: 0});
  };
  const way2 = v => (abs(v) < .005 ? '' : v > 0 ? '당겨요' : '밀어요');
  const two = {
    k: '두 도선', nick: '두 도선',
    s: {I1: 10, I2: 10, d: 2}, b: {I1: 10, I2: 10, d: 2}, act: 'd', cols: '1.1fr 1.15fr 1.1fr',
    n: {
      I1: {i: 1, at: [0, 0], n: '도선 1의 전류 I₁', u: 'A', min: -20, max: 20, step: 1, c: ONE},
      d: {i: 1, at: [0, 1], n: '두 도선의 거리 d', u: 'cm', min: 1, max: 10, step: .5, d: 1, fmt: v => trim(v, 1), x0: 1, c: LEN},
      I2: {i: 1, at: [1, 1], n: '도선 2의 전류 I₂', u: 'A', min: -20, max: 20, step: 1, c: TWO},
      B: {at: [1, 0], n: '도선 2 자리의 자기장 B₁', u: 'μT', c: MAG, t: MAGT, fmt: v => num(abs(v)), f: s => M.field(s.I1, s.d), e: s => `20 × ${tint(ONE, num(abs(s.I1)) + ' A')} ÷ ${tint(LEN, trim(s.d, 1) + ' cm')}`},
      F: {at: [2, .5], n: '1 m마다 받는 힘', u: 'mN', d: 2, c: FOR, fmt: v => num(abs(v), 2), tag: s => way2(F2(s)), f: F2, e: s => `${tint(MAGT, num(abs(M.field(s.I1, s.d))) + ' μT')} × ${tint(TWO, num(abs(s.I2)) + ' A')} ÷ 1000`},
    },
    l: [['I1', 'B', '둘레에 만들어요'], ['d', 'B'], ['B', 'F', '그 속의 전류가 힘을 받아요'], ['I2', 'F']],
    enter(m) { const q = m.mem; q.own = 0; if (q.b == null) { q.b = 0; q.bv = 0; } q.bt = null; q.grip = 0; q.c0 = q.c1 = 0; },
    tick: sway,
    touch(m) { m.mem.own = 1; if (m.ui.fit) m.ui.wait = 1; },
    knobs(m) { if (!m.ui.k) return []; const G = panel(m); return [{id: 'd', x: G.cx + (m.s.d / 2 - (m.mem.b || 0)) * G.z, y: G.y, r: m.small ? 28 : 40}]; },
    pull(m, id, x) { const G = panel(m); m.mem.own = 1; m.set({d: clamp(round(((x - G.cx) / G.z + (m.mem.b || 0)) * 4) / 2, 1, 10)}, 'd'); },
    steps: [
      {
        k: '예상', h: '같은 쪽으로 전류를 흘리면<br>두 줄은 어떻게 될까요?', p: '얇은 포일 두 줄을 나란히 걸고 저마다 10 A를 위로 흘려요. 지금은 나무집게가 가운데를 붙들고 있어요. 집게를 놓으면요?',
        s: {I1: 10, I2: 10, d: 2}, show: [], fix: 1, ui: {hang: 1, held: 1}, ask: ['서로 밀어낸다', '서로 당긴다', '움직이지 않는다'],
        a: {h: '서로 당겨서<br>안쪽으로 휘어요', show: ['F'], ui: {hang: 1, loose: 1}, p: ['같은 것끼리 미는 것은 전하예요. 전류는 거꾸로 같은 쪽끼리 당겨요. 까닭을 하나씩 볼까요?', '맞아요. 전하와 거꾸로 같은 쪽 전류끼리 당겨요. 왜 그런지 하나씩 볼까요?', '닿지 않아도 힘을 주고받아요. 한 줄이 만든 자기장을 다른 줄이 느끼거든요.']},
        go: '왜 당길까요?',
      },
      {
        k: '자기장', h: '도선 1이 도선 2의 자리에<br>자기장을 만들어요', p: '아주 긴 도선 1을 자기장이 빙 둘러요. 도선 2는 그 속에 서 있는 셈이지요. 2 cm 떨어지면 100 μT, 4 cm로 멀어지면 절반인 50 μT예요.',
        s: {I1: 10, I2: 10, d: 2}, show: ['B'], lit: ['I1', 'd', 'B'], fix: 1, ui: {ring: 1},
      },
      {
        k: '힘', h: '그 자기장 속의 전류가<br>도선 1 쪽으로 힘을 받아요', p: '오른손 네 손가락을 전류 I₂에서 자기장 B₁ 쪽으로 감아쥐면 엄지가 도선 1을 가리켜요. 그쪽이 힘의 방향이에요. 100 μT × 10 A라서 1 m마다 1 mN이지요.',
        s: {I1: 10, I2: 10, d: 2}, show: ['B', 'F'], lit: ['B', 'I2', 'F'], fix: 1, ui: {grip: 1},
      },
      {
        k: '방향', h: '전하와 거꾸로<br>같은 쪽끼리 당겨요', p: '같은 쪽이면 두 자기장이 사이에서 지워지고 바깥에서 둘을 함께 감싸요. 도선 2를 거꾸로 흘리면 사이에 자기장이 몰리면서 서로 밀어내요.',
        s: {I1: 10, I2: 10, d: 2}, show: ['B', 'F'], lit: ['I2', 'F'], fix: 1, ui: {map: 1},
      },
      {
        k: '두 힘', h: '전류가 달라도<br>두 힘은 똑같아요', p: '네모의 가로는 상대가 만든 자기장, 세로는 내 전류예요. 20 A 도선은 큰 전류로 약한 자기장을, 5 A 도선은 작은 전류로 센 자기장을 느껴서 넓이가 같아요.',
        s: {I1: 20, I2: 5, d: 2}, b: {I1: 20, I2: 5, d: 2}, show: ['B', 'F'], lit: ['I1', 'I2', 'F'], fix: 1, ui: {area: 1},
      },
      {
        k: '합치기', h: '100 μT × 10 A,<br>그래서 1 m마다 1 mN이에요', p: '6 cm 떨어져 있던 두 줄이 2 cm로 다가가면 자기장이 3배가 되고 힘도 3배가 돼요. 포일이 휘는 정도는 크게 그렸어요.',
        s: {I1: 10, I2: 10, d: 2}, b: {I1: 10, I2: 10, d: 6}, show: null, fix: 1, ui: {join: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(F2(s)) < .005 ? '한쪽 전류가 없으면<br>힘도 없어요' : `${F2(s) > 0 ? '같은 쪽이라' : '반대쪽이라'} 1 m마다<br>${num(abs(F2(s)), 2)} mN으로 ${F2(s) > 0 ? '당겨요' : '밀어요'}`), p: '도선 2를 옆으로 끌어 보세요. 1 A씩 1 m 떨어지면 1 m마다 2 × 10⁻⁷ N이에요. 2019년까지는 이 힘으로 1 A를 정했어요. <b>F/L = μ₀I₁I₂/2πd</b>',
        s: {I1: 20, I2: -10, d: 2}, b: {I1: 10, I2: 10, d: 2}, ui: {both: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '1 m마다 0.6 mN으로<br>서로 밀게 하세요', p: '도선 1에는 위로 8 A가 흐르고, 두 도선은 4 cm 떨어져 있어요. 도선 2의 전류를 정하고 집게를 놓아 보세요.',
            s: {I1: 8, I2: 5, d: 4}, b: {I1: 8, I2: 5, d: 4}, act: 'I2', show: ['B'], lit: ['I2', 'B', 'F'], fix: ['I1', 'd'], ui: {fit: 1, wait: 1}, after: {wait: 0}, btn: '집게 놓기', throw: () => 1.9,
            ok: ({s}) => round(s.I2) === -15, yes: '맞았어요. 거꾸로 15 A예요', yp: '도선 1의 자기장은 20 × 8 ÷ 4 = 40 μT예요. 40 μT × 15 A = 600 μN = 0.6 mN이고, 밀려면 반대쪽으로 흘러야 해요.',
            no: ({s}) => (s.I2 >= 0 ? (s.I2 ? '서로 당겼어요. 밀어내려면 전류가 어느 쪽이어야 할까요?' : '도선 2에 전류가 없어서 힘도 없어요.') : `${num(abs(F2(s)), 2)} mN으로 밀어요. ${s.I2 > -15 ? '조금 더 세게 밀어야 해요.' : '너무 세요.'}`),
          },
          {
            h: '위의 도선은 몇 cm 높이에<br>떠 있을까요?', p: '바닥에 고정한 도선에 50 A, 그 위의 가는 도선에 거꾸로 10 A를 흘려요. 가는 도선은 1 m에 0.5 g이고 g = 10 m/s²이에요. 양 끝은 세로 홈에 끼웠어요.',
            s: {I1: 10, I2: 10, d: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {up: 1}, after: {up: 2}, then: m => { m.t = 0; }, ask: ['1 cm', '2 cm', '4 cm'], ok: 1,
            yes: '맞았어요. 2 cm예요', yp: '무게는 1 m마다 5 mN이에요. 0.02 × 50 × 10 ÷ d = 5에서 d = 2 cm예요. 내려가면 더 세게 밀고 올라가면 약해져서, 오르내리다가 이 높이에 멈춰요.',
            why: ['1 cm에서는 1 m마다 10 mN으로 밀어요. 무게보다 센가요, 약한가요?', '', '4 cm에서는 1 m마다 2.5 mN밖에 못 밀어요. 무게를 견딜 수 있을까요?'],
          },
          {
            h: '두 줄에 똑같은 교류를<br>흘리면 어떻게 될까요?', p: '한 전원에 나란히 이어서, 방향이 바뀔 때도 두 줄이 늘 함께 바뀌어요. 지금은 집게로 붙들고 있어요.',
            s: {I1: 10, I2: 10, d: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {ac: 1}, after: {ac: 2}, then: m => { m.t = 0; }, ask: ['당겼다 밀었다 해요', '늘 당기기만 해요', '평균이 0이라 그대로예요'], ok: 1,
            yes: '맞았어요. 늘 당겨요', yp: '둘이 함께 뒤집히니 전류의 곱은 언제나 +예요. 힘은 0과 가장 센 값 사이를 전류보다 2배 자주 오가요.',
            why: ['밀려면 두 전류가 서로 반대여야 해요. 둘이 반대인 순간이 있나요?', '', '전류의 평균은 0이 맞아요. 두 전류를 곱한 값의 평균도 0일까요?'],
          },
          {
            h: '도선 없이 나란히 날아가는<br>두 전자 줄기라면요?', p: '진공 속에서 전자들이 빛의 절반 속력으로 나란히 날아가요. 전자의 흐름도 같은 쪽으로 흐르는 전류예요.',
            s: {I1: 10, I2: 10, d: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {beam: 1}, after: {beam: 2}, ask: ['서로 당긴다', '서로 밀어낸다', '나란히 그대로 간다'], ok: 1,
            yes: '맞았어요. 밀어내요', yp: '도선에는 전자와 짝을 이루는 +이온이 있어 전기력이 지워져요. 빔에는 없어서 전기력이 남고, 자기력은 그 (v/c)² = ¼배뿐이에요. 빛의 속력에 가까울수록 둘이 비슷해져요.',
            why: ['도선이라면 맞아요. 도선 속에는 전자의 전하를 지우는 +이온이 있지요. 빔에도 있나요?', '', '당기는 자기력과 미는 전기력이 꼭 같아야 그대로 가요. 둘의 크기가 같을까요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s, small, mem, t} = m, R = room(m);
      mem.grip = 0;
      if (ui.beam) { bench(g, w, h, m); return beams(g, m, ui.beam > 1), veil(g, m, BG); }
      if (ui.up) return float(g, m, ui.up > 1), veil(g, m, BG);
      bench(g, w, h, m, ui.hang || ui.fit || ui.join || ui.both || ui.ac ? R.y + R.h - (small ? 16 : 30) : 0);
      const note2 = () => (small ? [['휜 정도는', 0], ['과장했어요', 17]].forEach(([q, y]) => note(g, m, q, R.x + R.w, R.y + R.h * .42 + y)) : note(g, m, '휜 정도는 과장했어요', R.x + R.w, R.y + R.h - 2));
      if (ui.ring) around(g, m);
      else if (ui.grip) grip3(g, m);
      else if (ui.map) flip(g, m);
      else if (ui.area) areas(g, m);
      else if (ui.join) join(g, m);
      else if (ui.ac) swing2(g, m, ui.ac > 1);
      else if (ui.both) {
        const [L, Q] = split(m, small ? .5 : .5), G = panel(m), d = s.d, F = F2(s); mem.c0 = s.I1; mem.c1 = s.I2; mem.bt = bowOf(F, d);
        if (mem.b > (d - .5) / 2) mem.b = (d - .5) / 2;
        strips(g, m, L, {I1: s.I1, I2: s.I2, d, b: mem.b, F}, {z: G.z, f: small ? 7 : 16});
        card(g, Q.x, Q.y, Q.w, Q.h, 12, '#fffdf9');
        const z = Q.w / (small ? 12.5 : 13), T = field(g, m, Q, [{I: s.I1, x: -d / 2, y: 0}, {I: s.I2, x: d / 2, y: 0}], z, {rays: rays2(d), step: small ? 4 : 2.5}), r = small ? 7 : 12;
        [-1, 1].forEach((e, i) => { const [x, y] = T(e * d / 2, 0), L2 = -e * F * (small ? 9 : 22), yy = y + e * (r + (small ? 7 : 12)); if (abs(L2) > 4) pen.arrow(g, x, yy, x + L2, yy, FOR, small ? 4 : 6); cut(g, x, y, r, i ? s.I2 : s.I1, i ? TWO : ONE); });
        topTag(g, m, Q, '위에서 본 모습');
        const K = two.knobs(m)[0]; pen.knob(g, K.x, K.y, LEN, 'x', m.hot === 'd' || m.hold === 'd', small ? 11 : 14);
        pen.chip(g, `${trim(d, 1)} cm`, K.x + (small ? 16 : 24), K.y + (small ? 18 : 30), small ? 13 : 15, {al: 'left', c: LEN, W: L.x + L.w});
      } else {
        /* 예상과 맞춰 보기 */
        const z = small ? 30 : 58, fit = ui.fit, F = F2(s), d = s.d, zz = fit ? (small ? 26 : 50) : z;
        let hold = 0;
        if (ui.held || (fit && ui.wait)) hold = 1; else if (ui.loose) hold = still ? 0 : key(t, [[0, 1], [.5, 1], [.9, 0], [6.4, 0], [7.2, 1], [7.6, 1]]); else if (fit) hold = still ? 0 : 1 - ease(t / .4);
        mem.grip = hold > .5 ? 1 : 0; mem.c0 = s.I1; mem.c1 = s.I2; mem.bt = mem.grip ? 0 : bowOf(F, d); if (still) mem.b = mem.bt;
        strips(g, m, R, {I1: s.I1, I2: s.I2, d, b: mem.b, F}, {z: zz, hold, f: hold < .2 ? (small ? 14 : 30) : 0, dl: fit ? 1 : 0, dm: 4});
        if (fit && hold < .2) pen.chip(g, abs(F) < .005 ? '힘이 없어요' : `${num(abs(F), 2)} mN ${F > 0 ? '당겨요' : '밀어요'}`, R.x + R.w / 2, R.y + R.h * .28, small ? 13 : 16, {c: FOR, W: w});
        if (hold < .2) note2();
      }
      veil(g, m, BG);
    },
  };
  const panel = m => { const [L] = split(m, .5), z = m.small ? (L.w - 50) / 10 : (L.w - 70) / 10.3, yT = L.y + (m.small ? 14 : 26), yB = L.y + L.h - (m.small ? 30 : 60); return {z, cx: L.x + L.w / 2, y: (yT + yB) / 2}; };

  /* ══ 2. 여러 도선 ══ 나는 10 A. 네모 한 변 2 cm, 한 줄이면 두 도선 사이 6 cm */
  const S2 = 2, DL = 6, NB = '#2a6f9e', OP = '#8a5f00', MEC = '#1f7f4c';
  const lin = s => round(s.q) === 1, Fn = s => (lin(s) ? M.pull(10, s.In, s.x) : M.nearSum(s.In, S2)), Fo = s => (lin(s) ? M.pull(10, s.Io, DL - s.x) : M.far(s.Io, S2)), Ft = s => (lin(s) ? Fo(s) - Fn(s) : Fn(s) + Fo(s));
  const POSQ = [[-1, 1], [1, -1], [-1, -1]];                          // 이웃 둘, 맞은편(내 자리는 [1, 1])

  /* 네 귀퉁이에 걸린 줄: 비스듬히 본 모습 */
  const cords = (g, m, loose) => {
    const {small, mem, t} = m, R = room(m), k = R.h / (small ? 5.5 : 5.75), P = cam(R.x + R.w / 2, R.y + R.h * .5, k, -24, 15), hold = !loose ? 1 : still ? 0 : key(t, [[0, 1], [.6, 1], [1, 0], [6.4, 0], [7.2, 1], [7.6, 1]]);
    mem.c0 = mem.c1 = 10; mem.grip = hold > .5 ? 1 : 0; mem.bt = mem.grip ? 0 : .78; if (still) mem.b = mem.bt;
    const H = 2.1, pl = (y, a, c1, c2) => { const q = [[-a, -a], [a, -a], [a, a], [-a, a]].map(v => P(v[0], y, v[1])), th = small ? 5 : 10; pen.area(g, [q[3], q[2], [q[2][0], q[2][1] + th], [q[3][0], q[3][1] + th]], c2); pen.area(g, [q[1], q[2], [q[2][0], q[2][1] + th], [q[1][0], q[1][1] + th]], c2); pen.area(g, q, c1); };
    pl(-H, 1.75, '#c9d2dc', '#97a4b2');
    const C4 = [[-1, -1], [1, -1], [-1, 1], [1, 1]].sort((a, b) => P(a[0], 0, a[1])[2] - P(b[0], 0, b[1])[2]);
    const cord = ([x, z]) => { const b = mem.b, at = u => { const q = 1 - b * 4 * u * (1 - u) * .92; return P(x * q, mix(-H, H, u), z * q); }; copper(g, Array.from({length: 29}, (_, i) => at(i / 28)), small ? 5 : 10); for (let i = 0; i < 7; i++) { const u = ((mem.p0 + i / 7) % 1 + 1) % 1; faint(g, min(1, u * 9, (1 - u) * 9), () => bead(g, ...at(u).slice(0, 2), small ? 2.4 : 4.4)); } };
    const spacer = () => faint(g, hold * 1.3, () => { const y = (1 - hold) * -.5; pl(y, 1.45, 'rgba(226,203,160,.96)', '#b0905f'); for (const [x, z] of C4) { const p = P(x, y, z); oval(g, p[0], p[1], small ? 5 : 9, small ? 2.6 : 4.6, '#7d6138'); } });
    C4.forEach(cord);
    if (hold > .01) { spacer(); /* 구멍을 지나 위로 나온 줄을 다시 그린다 */ g.save(); g.beginPath(); g.rect(0, 0, m.w, P(0, 0, 0)[1]); g.clip(); C4.forEach(([x, z]) => { g.save(); const p = P(x, 0, z), b = mem.b; g.beginPath(); g.rect(p[0] - 40, 0, 80, p[1]); g.clip(); const at = u => { const q = 1 - b * 4 * u * (1 - u) * .92; return P(x * q, mix(-H, H, u), z * q); }; copper(g, Array.from({length: 15}, (_, i) => at(.5 + i / 28)), small ? 5 : 10); for (let i = 0; i < 7; i++) { const u = ((mem.p0 + i / 7) % 1 + 1) % 1; if (u > .5) bead(g, ...at(u).slice(0, 2), small ? 2.4 : 4.4); } g.restore(); }); g.restore(); }
    pl(H + (small ? .12 : .12), 1.75, '#dbe2ea', '#a9b5c2');
    if (loose && hold < .2) { const o = P(0, 0, 0); for (const [x, z] of C4) { const q = 1 - mem.b * .92 + .12, a = P(x * (q + .75), 0, z * (q + .75)), b = P(x * (q + .15), 0, z * (q + .15)); pen.arrow(g, a[0], a[1], b[0], b[1], FOR, small ? 4 : 7); } void o; }
  };

  /* 위에서 본 네모꼴. 화살표를 옮겨 이어 붙인다: c 는 0(저마다) ~ 1(이어 붙음) */
  const quad = (g, m, B, q, o = {}) => {
    const {small} = m, z = o.z || min(B.h / 3.5, B.w / 3.6), cx = B.x + B.w * .47, cy = B.y + B.h / 2, T = (x, y) => [cx + x * z, cy - y * z], r = o.r || (small ? 11 : 18), K = o.k || z * .6, me = [1 + (o.dx || 0), 1 + (o.dx || 0)];
    for (const [a, b] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) pen.line(g, [T(...a), T(...b)], '#d8d2e6', small ? 1.6 : 2.4, [6, 5]);
    pen.line(g, [T(-1, -1), T(1, 1)], '#e3deee', small ? 1.4 : 2, [4, 5]);
    const V = [[q.In, -1, 1], [q.In, 1, -1], [q.Io, -1, -1]].map(([I, x, y]) => { const f = M.from(10, 1, 1, {I, x, y}); return [f[0] * K, -f[1] * K]; }), p = T(...me), c = o.c ?? 0, on = o.on || [1, 1, 1];
    /* 이어 붙이기: 둘째는 첫째의 끝에서, 셋째는 둘째의 끝에서 */
    const S = [[0, 0], [V[0][0] * c, V[0][1] * c], [(V[0][0] + V[1][0]) * c, (V[0][1] + V[1][1]) * c]], sum = [V[0][0] + V[1][0] + V[2][0], V[0][1] + V[1][1] + V[2][1]], net = hypot(...sum);
    /* 바깥으로 짧게 남으면 도선에 가려진다: 도선의 가장자리에서 출발시킨다 */
    const out = sum[0] > 0 && net < r * 4 ? r * .9 / net : 0;
    if (o.sum > .02 && net > 2) pen.arrow(g, p[0] + sum[0] * out, p[1] + sum[1] * out, p[0] + sum[0] * (o.sum + out), p[1] + sum[1] * (o.sum + out), FOR, out ? (small ? 4.5 : 8) : small ? 7 : 13);
    V.forEach((v, i) => { if (on[i] * hypot(...v) > 3) pen.arrow(g, p[0] + S[i][0], p[1] + S[i][1], p[0] + S[i][0] + v[0] * on[i], p[1] + S[i][1] + v[1] * on[i], i < 2 ? NB : OP, small ? 3.4 : 5.5); });
    POSQ.forEach(([x, y], i) => { const [X, Y] = T(x, y), I = i < 2 ? q.In : q.Io; cut(g, X, Y, r, abs(I) < .5 ? 0 : I, i < 2 ? NB : OP); });
    cut(g, p[0], p[1], r * .85, 1, MEC);
    { const px = small ? 13 : 15, d = r + (o.spin ? (small ? 18 : 27) : small ? 14 : 18), t = (x, y, e, s, col) => { const [X, Y] = T(x, y); pen.chip(g, s, X + e * 0, Y + (y > 0 ? -d : d), px, {c: col, W: m.w}); }; t(-1, 1, 0, `${num(q.In)} A`, NB); t(1, -1, 0, `${num(q.In)} A`, NB); t(-1, -1, 0, o.ask ? '? A' : `${num(q.Io)} A`, OP); pen.chip(g, small ? '나' : '나 10 A', p[0] + r * .7, p[1] + r + (small ? 9 : 15), px, {al: 'left', c: MEC, W: m.w}); }
    return {T, p, V, sum, net, r, z};
  };
  /* 저울: 이웃 둘의 합과 맞은편을 한 줄에 놓고 더한다. 안쪽이 + */
  const tally = (g, m, B, q, o = {}) => {
    const {small} = m, px = small ? 13 : 16, n = M.nearSum(q.In, S2), f = M.far(q.Io, S2), t = n + f, hi = o.hi || 2.4, l = small ? 8 : 20, X0 = (small && o.zs) || (o.zero ?? .5), X = v => B.x + l + (B.w - 2 * l) * (X0 + v / hi * (v < 0 ? X0 : 1 - X0)), a = o.a || [1, 1, 1];
    card(g, B.x, B.y, B.w, B.h);
    pen.text(g, '← 바깥', B.x + (small ? 7 : 16), B.y + (small ? 13 : 24), px, {al: 'left', halo: 0, c: C.soft}); pen.text(g, '안쪽 →', B.x + B.w - (small ? 7 : 16), B.y + (small ? 13 : 24), px, {al: 'right', halo: 0, c: C.soft});
    const rows = [['이웃 둘', 0, n, NB], ['맞은편', n, f, OP], ['알짜힘', 0, t, FOR]], top = B.y + (small ? 28 : 50), rh = (B.h - (small ? 34 : 64)) / 3;
    pen.line(g, [[X(0), top - 4], [X(0), B.y + B.h - (small ? 6 : 14)]], '#c3ccd5', 1.5);
    rows.forEach(([nm, s, v, c], i) => { const y = top + rh * (i + .68), e = s + v * a[i]; faint(g, a[i] > .02 ? 1 : .35, () => pen.text(g, nm, B.x + (small ? 8 : 18), top + rh * i + (small ? 9 : 16), px, {al: 'left', halo: 0, w: 600, c})); if (a[i] > .02 && abs(X(e) - X(s)) > 3) pen.arrow(g, X(s), y, X(e), y, c, small ? 6 : 11); if (a[i] > .9) pen.text(g, `${num(abs(v), 2)}${small ? '' : ' mN'}`, B.x + B.w - (small ? 8 : 18), top + rh * i + (small ? 9 : 16), px, {al: 'right', halo: 0, w: 600, c}); if (i === 1 && a[0] > .95) pen.line(g, [[X(n), top + rh * .5], [X(n), y + (small ? 4 : 8)]], '#c3ccd5', 1.2, [3, 3]); });
  };
  const add = (g, m) => {
    const {small} = m, [L, Q] = split(m, small ? .56 : .52), t = still ? 6 : m.t % 9.5, f = 1 - ease((t - 8.8) / .7), on = [0, 1, 2].map(i => ease((t - .3 - i * .55) / .5) * f), c = ease((t - 2.6) / 1.3) * f, s = ease((t - 4.2) / 1) * f;
    card(g, L.x, L.y, L.w, L.h, 12, '#fffdf9');
    quad(g, m, L, {In: 10, Io: 10}, {on, c, sum: s});
    tally(g, m, Q, {In: 10, Io: 10}, {zero: .24, zs: .33, a: [ease((t - 2.8) / .8) * f, ease((t - 3.5) / .6) * f, s]});
  };
  const turnIn = (g, m) => {
    const {small} = m, [L, Q] = split(m, small ? .56 : .52), In = still ? -10 : round(key(m.t, [[0, 10], [2, 10], [3.2, -10], [8, -10], [9.2, 10]]));
    card(g, L.x, L.y, L.w, L.h, 12, '#fffdf9');
    quad(g, m, L, {In, Io: 10}, {c: 0, sum: 1, k: min(L.h / 3.5, L.w / 3.6) * .62});
    tally(g, m, Q, {In, Io: 10}, {zero: .42, hi: 2.3});
  };

  /* 한 줄: 가운데 도선의 자리와 알짜힘 */
  const row = (g, m, o) => {
    const {small, mem} = m, R = room(m), px = small ? 13 : 15, lo = o.lo, hi = o.hi, gh = o.graph ? R.h * (small ? .52 : .54) : 0, l = small ? 14 : 34, X = v => R.x + l + (R.w - 2 * l) * (v - lo) / (hi - lo), yw = R.y + gh + (R.h - gh) * (o.graph ? .56 : .45), r = small ? 12 : o.graph ? 21 : 24, f = v => M.line(o.I1, o.I2, DL, v);
    if (o.graph) {
      const B = {x: R.x, y: R.y, w: R.w, h: gh - (small ? 2 : 6)}, y0 = B.y + B.h * .54, k = B.h * (small ? .36 : .38) / 2.2; card(g, B.x, B.y, B.w, B.h);
      pen.line(g, [[X(lo) + 2, y0], [X(hi) - 2, y0]], '#8b97a2', 1.6);
      const cut2 = v => clamp(v, -2.2, 2.2), P = []; for (let i = 0; i <= 200; i++) { const v = mix(.72, DL - .72, i / 200); if (abs(f(v)) <= 2.2) P.push([X(v), y0 - k * cut2(f(v))]); } pen.line(g, P, 'rgba(160,58,148,.45)', small ? 2.4 : 4);
      pen.text(g, small ? '오른쪽 힘' : '오른쪽으로 받는 힘', B.x + (small ? 7 : 16), B.y + (small ? 12 : 22), px, {al: 'left', halo: 3, c: FOR, w: 600}); pen.text(g, small ? '왼쪽 힘' : '왼쪽으로 받는 힘', B.x + B.w - (small ? 7 : 16), B.y + B.h - (small ? 11 : 20), px, {al: 'right', halo: 3, c: FOR, w: 600});
      const e = clamp(f(o.x), -2.2, 2.2); pen.line(g, [[X(o.x), y0], [X(o.x), y0 - k * e]], FOR, small ? 2 : 3, [4, 3]); pen.dot(g, X(o.x), y0 - k * e, small ? 5 : 8, FOR);
      pen.dot(g, X(2), y0, small ? 3.4 : 5, '#fff'); g.beginPath(); g.arc(X(2), y0, small ? 3.4 : 5, 0, 7); g.strokeStyle = C.green; g.lineWidth = 2; g.stroke();
    }
    pen.box(g, X(lo) - (small ? 6 : 14), yw - (small ? 3 : 5), X(hi) - X(lo) + (small ? 12 : 28), small ? 6 : 10, 4, '#d9d3e6');
    if (o.rule) { const y = yw + r + (small ? 30 : 58), hh = small ? 20 : 34; pen.box(g, X(lo) - (small ? 4 : 10), y, X(hi) - X(lo) + (small ? 8 : 20), hh, 4, '#f3e3bf'); for (let v = lo; v <= hi; v++) { const b = v % 3 === 0; pen.line(g, [[X(v), y], [X(v), y + (b ? hh * .36 : hh * .22)]], '#9a7a45', b ? 1.8 : 1.2); if (b) pen.text(g, `${abs(v)}${v === hi && !small ? ' cm' : ''}`, X(v) + (v === hi && !small ? 8 : 0), y + hh * .68, px, {al: v === hi && !small ? 'right' : 'center', halo: 0, c: '#6b4d2c', w: 600}); } }
    const F = f(o.x), K = small ? 24 : 52;
    if (o.parts) { const a = M.from(10, o.x, 0, {I: o.I1, x: 0, y: 0})[0], b = M.from(10, o.x, 0, {I: o.I2, x: DL, y: 0})[0], lim = v => clamp(v * K * (o.rule ? 3 : 1), -(small ? 80 : 170), small ? 80 : 170), up = r + (small ? 9 : 16), u2 = a * b > 0 ? (small ? 7 : 12) : 0; pen.arrow(g, X(o.x), yw - up, X(o.x) + lim(a), yw - up, NB, small ? 3.6 : 6); pen.arrow(g, X(o.x), yw - up - u2, X(o.x) + lim(b), yw - up - u2, OP, small ? 3.6 : 6); }
    else if (o.net && abs(F) > .02) { const L = clamp(F * K, -(small ? 70 : 150), small ? 70 : 150); pen.arrow(g, X(o.x), yw - r - (small ? 9 : 16), X(o.x) + L, yw - r - (small ? 9 : 16), FOR, small ? 4 : 7); }
    cut(g, X(0), yw, r, o.I1, NB); cut(g, X(DL), yw, r, o.I2, OP); cut(g, X(o.x), yw, r * .8, 1, MEC);
    const yl = yw + r + (small ? 13 : 24); pen.text(g, `${num(abs(o.I1))} A`, X(0), yl, px + 1, {c: NB, w: 600}); pen.text(g, `${num(abs(o.I2))} A${o.I2 < 0 && !small ? ' 거꾸로' : ''}`, X(DL), yl, px + 1, {c: OP, w: 600});
    return {X, yw, r};
  };
  const tip = (g, m) => {
    const {mem} = m; if (!mem.sl) mem.sl = [M.slide(10, 20, DL, 1.8), M.slide(10, 20, DL, 2.25)];
    const c = 5.2, n = floor(m.t / c) % 2, t = m.t % c, S = mem.sl[n], fast = S.T / 1.9, u = clamp((t - 1) * fast, 0, S.T), x = still ? 2 : t < .5 ? mix(mem.x0 ?? 2, S.P[0], ease(t / .5)) : S.P[min(S.P.length - 1, round(u / S.dt))]; if (t > c - .1) mem.x0 = x;
    row(g, m, {I1: 10, I2: 20, lo: -.9, hi: 6.9, graph: 1, x, parts: 1});
  };

  /* 여러 가닥이 서로 당겨 모인다 */
  const many = (g, m) => {
    const {small, mem} = m, R = room(m), z = small ? 15.5 : min(R.h / 12.6, 35), cx = R.x + R.w * (small ? .5 : .5), cy = R.y + R.h * .5;
    if (!mem.bun) { const P = []; for (let i = 0; i < 31; i++) { const a = i * 2.39996 + .3, r = 1.06 * sqrt(i) * (1 + .08 * sin(i * 5)); P.push([r * cos(a) * (small ? 1.55 : 1.3), r * sin(a) * 1.02]); } const a = [0, 1].map(c => P.reduce((s, p) => s + p[c], 0) / P.length); mem.bun = M.bundle(P.map(p => [p[0] - a[0], p[1] - a[1]]), 110, 12); }
    const t = still ? 9 : m.t % 7.4, k = clamp((t - .9) / 3.6, 0, 1) * 110, i = min(109, floor(k)), f = k - i, back = ease((t - 6.7) / .7), P = mem.bun[i].map((p, j) => { const q = mem.bun[i + 1][j], a = mem.bun[0][j]; return [0, 1].map(c => mix(mix(p[c], q[c], f), a[c], back)); });
    const A = P.map(p => [0, 0]); P.forEach((p, i) => P.forEach((q, j) => { if (i !== j) { const a = q[0] - p[0], b = q[1] - p[1], r2 = a * a + b * b; A[i][0] += a / r2; A[i][1] += b / r2; } }));
    const fa = (1 - ease((t - 2.4) / 1)) * 1;
    P.forEach((p, i) => { const x = cx + p[0] * z, y = cy - p[1] * z, L = z * .3; if (fa > .02 && i) faint(g, fa, () => pen.arrow(g, x, y, x + A[i][0] * L, y - A[i][1] * L, FOR, small ? 2.6 : 4.5)); });
    P.forEach(p => cut(g, cx + p[0] * z, cy - p[1] * z, z * .43, 1));
    if (!small) note(g, m, '단면으로 본 전선 31가닥', R.x + R.w, R.y + R.h - 4);
  };

  /* 번개가 지나간 피뢰침의 구리 관 */
  const SKW = [0, .9, 2.1, 3.3, 4.6, 5.5].map((a, i) => [a, [1, .7, .9, .6, 1, .75][i]]);
  const squash = (a, c) => 1 - c * (.2 + .46 * cos(1.5 * (a - .5)) ** 2 + .1 * sin(5 * a + 1));
  const bolt = (m, A, B, n) => { const k = m.mem; if (!k.bolt || k.bw !== m.w) { k.bw = m.w; let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; k.bolt = Array.from({length: n + 1}, (_, i) => [mix(A[0], B[0], i / n) + (i && i < n ? (r() - .5) * abs(B[1] - A[1]) * .26 : 0), mix(A[1], B[1], i / n)]); } return k.bolt; };
  const pinch = (g, m, o = {}) => {
    const {small} = m, [L, Q] = split(m, small ? .42 : .42), t = still ? 5 : m.t % 7.6, hit = o.pre ? 0 : 1, fl = hit * (still ? .5 : t < 1.2 ? 0 : t < 1.35 ? (t - 1.2) / .15 : max(0, 1 - (t - 1.35) / 1.5)), c = hit * (still ? 1 : ease((t - 1.35) / .8) * (1 - ease((t - 7) / .6))), px = small ? 13 : 16;
    /* 왼쪽: 지붕과 피뢰침 */
    card(g, L.x, L.y, L.w, L.h); g.save(); g.beginPath(); g.roundRect(L.x, L.y, L.w, L.h, 12); g.clip(); pen.fade(g, L.x, L.y, L.w, L.h, '#2b3350', '#57607f');
    for (const [a, b, r] of [[.2, .1, .22], [.5, .05, .3], [.8, .1, .24]]) oval(g, L.x + L.w * a, L.y + L.h * b, L.w * r, L.h * .1, '#39425f');
    const rx = L.x + L.w * .62, tp = L.y + L.h * .36, gy = L.y + L.h; pen.area(g, [[L.x, gy], [L.x, gy - L.h * .22], [L.x + L.w * .5, gy - L.h * .4], [L.x + L.w, gy - L.h * .22], [L.x + L.w, gy]], '#8a5148'); pen.line(g, [[L.x, gy - L.h * .22], [L.x + L.w * .5, gy - L.h * .4], [L.x + L.w, gy - L.h * .22]], '#b0705f', small ? 3 : 6);
    if (fl > .01) { g.fillStyle = `rgba(214,226,255,${.28 * fl})`; g.fillRect(L.x, L.y, L.w, L.h); const P = bolt(m, [L.x + L.w * .34, L.y], [rx, tp], 7); faint(g, fl, () => { pen.line(g, P, 'rgba(170,190,255,.6)', small ? 7 : 15); pen.line(g, P, '#fff', small ? 2.4 : 4.6); }); }
    /* 관의 옆모습: 가운데가 쭈그러든다 */
    const wd = small ? 5 : 10, side = e => Array.from({length: 41}, (_, i) => { const u = i / 40, q = 1 - c * .55 * sin(PI * u) ** 2 * (1 + .3 * sin(u * 19)); return [rx + e * wd * q, mix(tp, gy - L.h * .05, u)]; }), a = side(-1), b = side(1); pen.area(g, [...a, ...b.slice().reverse()], CU); pen.line(g, a, CUD, small ? 1.4 : 2); pen.line(g, b, CUD, small ? 1.4 : 2); pen.line(g, a.map((p, i) => [mix(p[0], b[i][0], .3), p[1]]), 'rgba(255,236,214,.7)', small ? 1.6 : 3); pen.area(g, [[rx - wd, tp], [rx + wd, tp], [rx, tp - wd * 2.2]], CUD);
    g.restore();
    /* 오른쪽: 관의 단면 */
    card(g, Q.x, Q.y, Q.w, Q.h, 12, '#fffdf9');
    const cx = Q.x + Q.w / 2, cy = Q.y + Q.h * (small ? .5 : .5), R0 = min(Q.w, Q.h) * .3, rim = (k, f) => Array.from({length: 97}, (_, i) => { const a = TAU * i / 96, q = R0 * k * f(a); return [cx + q * cos(a), cy - q * sin(a)]; }), sq = a => squash(a, c), out = rim(1, sq), inn = rim(.84, a => sq(a) - .02 * c);
    g.beginPath(); out.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); inn.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fillStyle = CU; g.fill('evenodd'); pen.line(g, out, CUD, small ? 1.6 : 2.6); pen.line(g, inn, CUD, small ? 1.2 : 2);
    const nn = small ? 10 : 14; for (let i = 0; i < nn; i++) { const a = TAU * i / nn + .2, q = R0 * (.92 * sq(a) - .01), x = cx + q * cos(a), y = cy - q * sin(a), rr = small ? 4 : 7; if (fl > .05) { pen.dot(g, x, y, rr, '#fff3c4'); pen.dot(g, x, y, rr * .4, '#6b4200'); } const F = o.pre ? 0 : still ? .8 : t < 1.2 ? 0 : clamp(fl * 1.6, 0, 1), L2 = F * R0 * .42; if (L2 > 4) { const s = R0 * sq(a) + (small ? 5 : 9) + L2, u = R0 * sq(a) + (small ? 4 : 7); pen.arrow(g, cx + s * cos(a), cy - s * sin(a), cx + u * cos(a), cy - u * sin(a), FOR, small ? 3.4 : 6); } }
    pen.text(g, '관의 단면', Q.x + (small ? 8 : 16), Q.y + (small ? 13 : 24), px, {al: 'left', halo: 0, c: C.soft, w: 600});
    return {L, Q, cx, cy, t};
  };
  /* 압력은 전류의 제곱: 두 관의 안쪽 화살표 */
  const press = (g, m, done) => {
    const {small} = m, R = room(m), gap = small ? 6 : 16, W = (R.w - gap) / 2, px = small ? 14 : 18, k = still ? 1 : .55 + .45 * sin(m.t * 1.7 - PI / 2), q = done ? k * 1 : 0;
    [[1, '번개 전류 I'], [2, '번개 전류 2I']].forEach(([n, t], i) => {
      const x = R.x + i * (W + gap), cx = x + W / 2, cy = R.y + R.h * .52, R0 = small ? 24 : 46; card(g, x, R.y, W, R.h, 12, '#fffdf9');
      pen.dot(g, cx, cy, R0, CUD); pen.dot(g, cx, cy, R0 * .96, CU); pen.dot(g, cx, cy, R0 * .8, CUD); pen.dot(g, cx, cy, R0 * .78, '#fffdf9');
      const N = 12; for (let j = 0; j < N; j++) { const a = TAU * j / N + .26, b = R0 * .88; const br = small ? 2.6 : 4.6; pen.dot(g, cx + b * cos(a), cy - b * sin(a), br * sqrt(n), '#ffdf7a'); pen.dot(g, cx + b * cos(a), cy - b * sin(a), br * .4, '#6b4200'); const L = (small ? 13 : 25) * n * n * q * (small ? .9 : 1); if (L > 3) pen.arrow(g, cx + (R0 + 4 + L) * cos(a), cy - (R0 + 4 + L) * sin(a), cx + (R0 + 4) * cos(a), cy - (R0 + 4) * sin(a), FOR, small ? 3 : 5.5); }
      pen.text(g, t, cx, R.y + (small ? 14 : 26), px - 1, {halo: 3, w: 600, c: ONE}); pen.text(g, i ? (done ? '압력 4배' : '압력 ?') : '압력 1배', cx, R.y + R.h - (small ? 13 : 24), px, {halo: 4, w: 600, c: FOR});
    });
  };

  const way = v => (abs(v) < .005 ? '' : v > 0 ? '안쪽으로' : '바깥으로');
  const rowX = m => { const R = room(m), l = m.small ? 14 : 34; return {lo: -9, hi: 9, X: v => R.x + l + (R.w - 2 * l) * (v + 9) / 18, inv: x => (x - R.x - l) / (R.w - 2 * l) * 18 - 9, y: R.y + R.h * .45}; };
  const four = {
    k: '여러 도선', nick: '여러 도선',
    s: {In: 10, Io: 10, q: 0, x: 2}, b: {In: 10, Io: 10, q: 0, x: 2}, act: 'Io', cols: '1.15fr 1.15fr 1.1fr',
    n: {
      In: {i: 1, at: [0, 0], n: s => (lin(s) ? '왼쪽 도선의 전류' : '이웃 둘의 전류'), u: 'A', min: -20, max: 20, step: 1, c: NB},
      Io: {i: 1, at: [0, 1], n: s => (lin(s) ? '오른쪽 도선의 전류' : '맞은편의 전류'), u: 'A', min: -20, max: 20, step: 1, c: OP},
      Fn: {at: [1, 0], n: s => (lin(s) ? '왼쪽이 당기는 힘' : '이웃 둘의 힘'), u: 'mN/m', d: 2, c: NB, f: Fn, fmt: v => num(abs(v), 2), tag: s => (lin(s) ? '' : way(Fn(s))), e: s => (lin(s) ? `0.02 × 10 A × ${tint(NB, num(abs(s.In)) + ' A')} ÷ ${trim(s.x, 1)} cm` : `√2 × 0.1 × ${tint(NB, num(abs(s.In)) + ' A')}`)},
      Fo: {at: [1, 1], n: s => (lin(s) ? '오른쪽이 당기는 힘' : '맞은편의 힘'), u: 'mN/m', d: 2, c: OP, f: Fo, fmt: v => num(abs(v), 2), tag: s => (lin(s) ? '' : way(Fo(s))), e: s => (lin(s) ? `0.02 × 10 A × ${tint(OP, num(abs(s.Io)) + ' A')} ÷ ${trim(DL - s.x, 1)} cm` : `0.1 × ${tint(OP, num(abs(s.Io)) + ' A')} ÷ √2`)},
      F: {at: [2, .5], n: '내가 받는 알짜힘', u: 'mN/m', d: 2, c: FOR, f: Ft, fmt: v => num(abs(v), 2), tag: s => (lin(s) ? '' : way(Ft(s))), e: s => `${tint(NB, num(Fn(s), 2))} ${lin(s) ? '−' : Fo(s) < 0 ? '−' : '+'} ${tint(OP, num(lin(s) ? Fo(s) : abs(Fo(s)), 2))}`},
    },
    l: [['In', 'Fn', s => (lin(s) ? '2 cm 떨어져 있어요' : '가까워서 세요')], ['Io', 'Fo', s => (lin(s) ? '4 cm 떨어져 있어요' : '1.41배 멀어요')], ['Fn', 'F'], ['Fo', 'F']],
    enter(m, st) { const q = m.mem; q.own = 0; if (q.b == null) q.b = 0; q.bv = 0; q.bt = null; q.grip = 0; q.c0 = q.c1 = 0; q.x0 = null; if (!st.s || st.s.x == null) m.s.x = 2; },
    tick: sway,
    touch(m) { m.mem.own = 1; if (m.ui.zero) m.ui.wait = 1; },
    knobs(m) { if (!m.ui.drag) return []; const G = rowX(m); return [{id: 'x', x: G.X(m.s.x), y: G.y, r: m.small ? 30 : 40}]; },
    pull(m, id, x) { const G = rowX(m); let v = clamp(round(G.inv(x) * 2) / 2, -9, 9); if (abs(v) < 1) v = v < 0 ? -1 : 1; if (abs(v - DL) < 1) v = v < DL ? DL - 1 : DL + 1; m.mem.own = 1; m.ui.wait = 1; m.set({x: v}); },
    steps: [
      {
        k: '예상', h: '네 귀퉁이의 도선에<br>모두 위로 흘리면요?', p: '도선 넷이 네모꼴의 귀퉁이에 걸려 있고, 저마다 10 A가 위로 흘러요. 가운데의 나무판이 간격을 지키고 있어요. 판을 빼면 어떻게 움직일까요?',
        s: {In: 10, Io: 10, q: 0, x: 2}, show: [], fix: 1, ui: {cord: 1}, ask: ['이웃끼리 둘씩 붙는다', '모두 가운데로 모인다', '모두 바깥으로 벌어진다'],
        a: {h: '넷이 모두<br>가운데로 모여요', show: ['F'], ui: {cord: 2}, p: ['양옆의 이웃이 똑같이 당기니 어느 한쪽으로 치우치지 않아요. 두 힘을 더하면 가운데를 가리켜요.', '맞아요. 세 도선이 당기는 힘을 더하면 꼭 가운데를 가리켜요. 어떻게 더하는지 볼까요?', '같은 쪽 전류는 서로 당겨요. 벌어지려면 거꾸로 흐르는 이웃이 있어야 해요.']},
        go: '힘을 더해 볼까요?',
      },
      {
        k: '더하기', h: '세 힘을 이어 붙이면<br>가운데를 가리켜요', p: '한 변은 2 cm예요. 이웃은 1 mN씩 직각으로 당기니 합은 1.41 mN이에요. 맞은편은 √2⁠배 멀어서 0.71 mN이고요. 둘이 같은 쪽이라 모두 2.12 mN이에요.',
        s: {In: 10, Io: 10, q: 0, x: 2}, fix: 1, ui: {add: 1},
      },
      {
        k: '뒤집기', h: '이웃만 뒤집으면<br>힘이 바깥을 향해요', p: '이웃 둘은 밀고 맞은편은 당겨요. 가까운 이웃의 힘이 2배라서 미는 쪽이 이겨요. 1.41 − 0.71 = 0.71 mN이 바깥으로 남아요.',
        s: {In: -10, Io: 10, q: 0, x: 2}, b: {In: 10, Io: 10, q: 0, x: 2}, act: 'In', fix: 1, ui: {turn: 1},
      },
      {
        k: '한 줄', h: '비기는 자리에서<br>조금만 비켜도 끌려가요', p: '10 A에서 2 cm, 20 A에서 4 cm인 곳에서 두 힘이 비겨요. 하지만 왼쪽으로 비키면 왼쪽이 더 세지고, 오른쪽도 마찬가지예요. 그래서 그 자리에 머물지 못해요.',
        s: {In: 10, Io: 20, q: 1, x: 2}, b: {In: 10, Io: 20, q: 1, x: 2}, jump: 1, fix: 1, ui: {tip: 1},
      },
      {
        k: '다발', h: '같은 쪽으로 흐르면<br>여러 가닥이 한데 뭉쳐요', p: '31가닥이 서로를 당겨요. 가장자리 가닥일수록 안쪽으로 세게 끌려요. 굵은 전류 한 줄기도 나란한 전류의 다발이라 스스로를 조여요. 이것을 <b>핀치</b>라고 해요.',
        s: {In: 10, Io: 10, q: 0, x: 2}, jump: 1, show: [], lit: [], fix: 1, ui: {many: 1},
      },
      {
        k: '번개', h: '번개의 전류는<br>구리 관도 찌그러뜨려요', p: '번개가 지나간 피뢰침의 구리 관이 납작하게 쭈그러든 일이 1905년에 보고됐어요. 10만 A가 반지름 9 mm 관에 흐르면 약 20기압으로 조이는 셈이에요.',
        s: {In: 10, Io: 10, q: 0, x: 2}, show: [], lit: [], fix: 1, ui: {pin: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(Ft(s)) < .005 ? '세 힘이 비겨서<br>알짜힘이 0이에요' : `알짜힘이 ${way(Ft(s))}<br>${num(abs(Ft(s)), 2)} mN이에요`), p: '초록 테두리가 나예요. 나에게는 늘 10 A가 나오는 쪽으로 흘러요. 한 변은 2 cm이고, −는 들어가는 전류예요. <b>F = F₁ + F₂ + F₃</b>',
        s: {In: 20, Io: -10, q: 0, x: 2}, b: {In: 10, Io: 10, q: 0, x: 2}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '맞은편에 얼마를 흘려야<br>내가 힘을 받지 않을까요?', p: '이웃 둘에는 나와 같은 쪽으로 5 A씩 흘러요. 맞은편 전류를 정하고 나를 놓아 보세요.',
            s: {In: 5, Io: 5, q: 0, x: 2}, b: {In: 5, Io: 5, q: 0, x: 2}, act: 'Io', show: ['Fn'], lit: ['Io', 'Fn', 'F'], fix: ['In'], ui: {zero: 1, wait: 1}, after: {wait: 0}, btn: '놓기', throw: () => 1.8,
            ok: ({s}) => round(s.Io) === -10, yes: '맞았어요. 거꾸로 10 A예요', yp: '이웃 둘은 √2 × 5에, 맞은편은 전류 ÷ √2에 비례해요. 비기려면 맞은편이 이웃의 2배를 거꾸로 흘려야 해요. 네모의 크기와는 관계없어요.',
            no: ({s}) => (Ft(s) > 0 ? `안쪽으로 ${num(Ft(s), 2)} mN에 끌려갔어요. ${s.Io > 0 ? '맞은편이 밀어 줘야 해요.' : '더 세게 밀어 줘야 해요.'}` : `바깥으로 ${num(abs(Ft(s)), 2)} mN에 밀려났어요. 너무 세요.`),
          },
          {
            h: '알짜힘은 어느 쪽으로<br>1 m마다 몇 mN일까요?', p: '한 변은 2 cm, 나는 10 A예요. 이웃 둘에는 거꾸로 20 A씩, 맞은편에는 나와 같은 쪽으로 20 A가 흘러요.',
            s: {In: -20, Io: 20, q: 0, x: 2}, b: {In: -20, Io: 20, q: 0, x: 2}, show: [], fix: 1, ui: {calc: 1}, after: {calc: 2}, then: m => { m.t = 0; }, ask: ['안쪽으로 1.4 mN', '바깥으로 1.4 mN', '바깥으로 4.2 mN'], ok: 1,
            yes: '맞았어요. 바깥으로 1.4 mN이에요', yp: '이웃마다 0.02 × 10 × 20 ÷ 2 = 2 mN, 둘을 더해 바깥으로 2.83 mN이에요. 맞은편은 안쪽으로 1.41 mN이니 1.41 mN이 바깥으로 남아요.',
            why: ['크기는 맞아요. 거꾸로 흐르는 이웃은 나를 당길까요, 밀까요?', '', '맞은편의 힘까지 바깥으로 더한 값이에요. 맞은편은 나와 같은 쪽으로 흘러요.'],
          },
          {
            h: '나란한 전류를 놓아도<br>힘이 0인 자리를 찾으세요', p: '왼쪽은 나오는 10 A, 오른쪽은 들어가는 20 A이고 6 cm 떨어져 있어요. 초록 테두리 도선을 끌어 놓고 확인해 보세요.',
            s: {In: 10, Io: -20, q: 1, x: 3}, b: {In: 10, Io: -20, q: 1, x: 3}, show: [], lit: [], keep: 1, fix: 1, ui: {drag: 1, wait: 1}, after: {wait: 0}, btn: '놓기', throw: () => 1.5,
            ok: ({s}) => abs(s.x + 6) < .2, yes: '맞았어요. 왼쪽 바깥 6 cm예요', yp: '사이에서는 한쪽이 당기고 한쪽이 밀어 두 힘이 같은 쪽이에요. 바깥에서는 반대쪽이 되고, 약한 10 A에 더 가까워야 비겨요. 10/6 = 20/12이에요.',
            no: ({s}) => (s.x > 0 && s.x < DL ? '두 도선 사이에서는 당기는 힘과 미는 힘이 같은 쪽을 향해서 지워지지 않아요.' : s.x > DL ? '센 20 A에 더 가까워서 비길 수 없어요. 어느 쪽 바깥이어야 할까요?' : `아직 ${M.line(10, -20, DL, s.x) > 0 ? '오른쪽' : '왼쪽'}으로 끌려가요. 두 도선까지의 거리와 전류의 비를 견주어 보세요.`),
          },
          {
            h: '번개의 전류가 2배면<br>관을 조이는 압력은?', p: '같은 구리 관에 2배의 전류가 흘렀어요. 관의 겉면에 생기는 자기장도 함께 생각해 보세요.',
            s: {In: 10, Io: 10, q: 0, x: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {press: 1}, after: {press: 2}, then: m => { m.t = 0; }, ask: ['그대로', '2배', '4배'], ok: 2,
            yes: '맞았어요. 4배예요', yp: '전류가 2배면 그 전류가 만드는 자기장도 2배예요. 힘은 자기장 × 전류라 2 × 2 = 4배가 돼요. 압력은 B²/2μ₀예요.',
            why: ['힘을 받는 것도, 자기장을 만드는 것도 이 전류예요.', '전류가 2배인 것만 셈했어요. 자기장은 그대로일까요?', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s, small, mem, t} = m, R = room(m);
      bench(g, w, h, m);
      if (ui.cord) cords(g, m, ui.cord > 1);
      else if (ui.add) add(g, m);
      else if (ui.turn) turnIn(g, m);
      else if (ui.tip) tip(g, m);
      else if (ui.many) many(g, m);
      else if (ui.pin) pinch(g, m);
      else if (ui.press) press(g, m, ui.press > 1);
      else if (ui.drag) {
        const go = !ui.wait, F = M.line(10, -20, DL, s.x), mv = go && !still ? clamp(F * .9, -1.6, 1.6) * ease(t / 1.2) : 0, x = s.x + (abs(F) < .02 ? 0 : clamp(mv, s.x > 0 && s.x < DL ? .9 - s.x : -9, s.x > 0 && s.x < DL ? DL - .9 - s.x : 9));
        const G = row(g, m, {I1: 10, I2: -20, lo: -9, hi: 9, x, rule: 1, parts: go});
        const K = four.knobs(m)[0]; if (!go) pen.knob(g, K.x, K.y, MEC, 'x', m.hot === 'x' || m.hold === 'x', small ? 11 : 15);
        else if (abs(F) < .02) pen.chip(g, '비겨서 그대로예요', G.X(s.x) + (small ? 30 : 30), G.yw - G.r - (small ? 29 : 54), small ? 13 : 17, {c: FOR, W: w});
        pen.text(g, small ? '나' : '나 10 A', go ? G.X(x) : K.x, G.yw + G.r + (small ? 13 : 24), small ? 13 : 16, {c: MEC, w: 600});
        flow3(g, m, G);
      } else {
        /* 바꿔 보기, 맞춰 보기, 계산 */
        const sp = split(m, small ? .58 : .54), full = ui.zero || ui.calc === 1, L = full ? {x: R.x + R.w * (small ? .2 : .2), y: R.y, w: R.w * .6, h: R.h} : sp[0], go = ui.zero && !ui.wait, z = min(L.h / 3.5, L.w / 3.6), F = Ft(s), u = go && !still ? ease(t / 1.3) : go ? 1 : 0;
        card(g, L.x, L.y, L.w, L.h, 12, '#fffdf9');
        const k = ui.calc ? z * .3 : ui.zero ? z * .8 : z * .38, two2 = ui.calc === 2 ? (still ? 1 : ease((m.t % 7 - .8) / 1)) : 1;
        g.save(); g.beginPath(); g.roundRect(L.x, L.y, L.w, L.h, 12); g.clip(); quad(g, m, L, s, {c: 0, k, spin: 1, sum: ui.free || go || ui.calc === 2 ? two2 : 0, on: ui.calc === 1 || (ui.zero && ui.wait) ? [0, 0, 0] : [1, 1, 1], dx: go ? -clamp(F * .32, -.28, .5) * u : 0}); spin(g, m, L, s); g.restore();
        if (ui.free || ui.calc === 2) tally(g, m, sp[1], s, ui.calc ? {zero: .72, hi: 3} : {zero: .5, hi: 4.4});
      }
      veil(g, m, BG);
    },
  };
  /* 위에서 본 도선의 전류는 ⊙ ⊗ 로만 보인다. 도선마다 자기장이 도는 쪽을 작은 촉이 따라간다 */
  const spin = (g, m, L, s) => {
    const {small} = m, z = min(L.h / 3.5, L.w / 3.6), cx = L.x + L.w * .47, cy = L.y + L.h / 2, r = (small ? 11 : 18) + (small ? 5 : 8);
    [[s.In, -1, 1], [s.In, 1, -1], [s.Io, -1, -1]].forEach(([I, x, y]) => { if (abs(I) < .5) return; const X = cx + x * z, Y = cy - y * z, d = sign(I), a0 = -m.t * d * (.25 + abs(I) * .05); faint(g, .85, () => { for (let k = 0; k < 3; k++) { const a = a0 + k * TAU / 3, P = Array.from({length: 9}, (_, i) => { const b = a + d * i * .07; return [X + r * cos(b), Y + r * sin(b)]; }); pen.line(g, P, MAG, small ? 1.6 : 2.6); head(g, P[0][0], P[0][1], atan2(P[0][1] - P[1][1], P[0][0] - P[1][0]), small ? 4 : 6.5, MAGT); } }); });
  };
  const flow3 = (g, m, G) => {
    const {small} = m, r = G.r + (small ? 5 : 8);
    [[10, 0], [-20, DL]].forEach(([I, x]) => { const X = G.X(x), d = sign(I), a0 = -m.t * d * (.25 + abs(I) * .05); for (let k = 0; k < 3; k++) { const a = a0 + k * TAU / 3, P = Array.from({length: 9}, (_, i) => { const b = a + d * i * .07; return [X + r * cos(b), G.yw + r * sin(b)]; }); pen.line(g, P, MAG, small ? 1.6 : 2.6); head(g, P[0][0], P[0][1], atan2(P[0][1] - P[1][1], P[0][0] - P[1][0]), small ? 4 : 6.5, MAGT); } });
  };

  Flow.add('X23-01', {parts: [two, four]});
})();
