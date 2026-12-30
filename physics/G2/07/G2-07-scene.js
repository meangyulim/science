/* G2-07 비오–사바르 법칙
   ① 곧은 도선: 1 cm 조각으로 나누어 저마다 보태는 자기장을 더한다. 전류는 오른쪽으로, 센서는 도선 아래(자기장은 화면 속으로 ⊗).
   ② 고리: 가운데와 축 위. 축은 오른쪽(x), 위(y), 보는 사람 쪽(n). 계산은 G2-07-model.js, 길이 cm · 자기장 μT */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G2_07;
  const {min, max, abs, round, PI, sin, cos, sqrt, hypot, atan2, floor} = Math, TAU = PI * 2;
  const POS = C.blue, DIST = C.green, AMP = '#9a6b00', FAR = '#1d7c86', MAG = C.orange, MAGT = C.orangeT, SUM = C.plum, GREY = '#8b97a2', CU = '#c97d47', CUD = '#8a4f22', GO = '#ffd34d';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w, a0 = 0, a1 = TAU, dash) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const head = (g, x, y, a, r, c) => pen.area(g, [[x + cos(a) * r, y + sin(a) * r], [x + cos(a + 2.45) * r, y + sin(a + 2.45) * r], [x + cos(a - 2.45) * r, y + sin(a - 2.45) * r]], c);
  /* 자기장의 방향: 나오면(d > 0) ⊙, 들어가면 ⊗ */
  const mark = (g, x, y, r, d) => { pen.dot(g, x, y, r, '#fff'); ring(g, x, y, r, MAG, max(1.6, r * .2)); if (d > 0) pen.dot(g, x, y, r * .36, MAG); else for (const q of [-1, 1]) pen.line(g, [[x - r * .5, y - q * r * .5], [x + r * .5, y + q * r * .5]], MAG, max(1.6, r * .2)); };
  const cut = (g, x, y, r, d) => { pen.dot(g, x, y, r + max(1.5, r * .16), CUD); pen.dot(g, x, y, r, '#f0b482'); if (d > 0) pen.dot(g, x, y, r * .36, '#4a2508'); else for (const q of [-1, 1]) pen.line(g, [[x - r * .55, y - q * r * .55], [x + r * .55, y + q * r * .55]], '#4a2508', max(1.6, r * .24)); };
  const cable = (g, P, wd) => { pen.line(g, P, CUD, wd); pen.line(g, P, CU, wd * .72); };
  const veil = (g, m, h, c = '250,249,254') => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 22, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 82, h);
  };
  /* 실험대: 벽과 나무 상판 */
  const room = (g, w, h, y) => {
    pen.fade(g, 0, 0, w, h, '#ebe6f8', '#faf8fe');
    if (y >= h) return;
    pen.fade(g, 0, y, w, h - y, '#dcc7a2', '#c9ae80');
    g.fillStyle = '#b8986a'; g.fillRect(0, y, w, 2.4);
  };
  /* 자기장 센서: (x, y) 가 재는 자리, fl 은 실험대 */
  const probe = (g, x, y, fl, k) => {
    pen.line(g, [[x, y + 12 * k], [x, fl - 4 * k]], '#8794a0', 5 * k); pen.line(g, [[x - 1.2 * k, y + 14 * k], [x - 1.2 * k, fl - 5 * k]], 'rgba(255,255,255,.55)', 1.4 * k);
    pen.box(g, x - 24 * k, fl - 8 * k, 48 * k, 9 * k, 4 * k, '#4d5966');
    pen.box(g, x - 7 * k, y - 3 * k, 14 * k, 30 * k, 4 * k, '#2f6f9f'); pen.box(g, x - 4.6 * k, y - 8 * k, 9.2 * k, 10 * k, 3 * k, '#e8eef4'); pen.box(g, x - 4 * k, y + 8 * k, 8 * k, 11 * k, 2 * k, '#cfe3f3');
  };
  /* 모인 자기장: 아래에서 위로 쌓이는 기둥. full 은 끝없이 긴 도선 */
  const gauge = (g, m, x, W, v, full, o = {}) => {
    const {small, A, h, fs} = m, y0 = A.y0 + (small ? 2 : 10), y1 = h - (small ? 8 : 26), px = small ? 13 : 15, bw = small ? 26 : 50, X = x + (W - bw) / 2, b = y1 - (small ? 26 : 46), t = y0 + (small ? 50 : 84), Y = u => b - (b - t) * u / full;
    card(g, x, y0, W, y1 - y0);
    pen.text(g, small ? '더한 값' : '더한 자기장', x + W / 2, y0 + (small ? 13 : 24), px, {halo: 0, c: SUM, w: 600});
    pen.box(g, X, t, bw, b - t, 5, '#efeaf6');
    if (v > 0) { g.save(); g.beginPath(); g.roundRect(X, t, bw, b - t, 5); g.clip(); g.fillStyle = SUM; g.fillRect(X, Y(v), bw, b - Y(v)); (o.cuts || []).forEach(c => { if (c < v - full * .004) pen.line(g, [[X, Y(c)], [X + bw, Y(c)]], 'rgba(255,255,255,.75)', small ? .9 : 1.5); }); g.restore(); }
    pen.line(g, [[X - (small ? 7 : 14), t], [X + bw + (small ? 7 : 14), t]], '#6d5f86', small ? 1.6 : 2.4, [5, 4]);
    pen.text(g, `${o.top || ''}${trim(full)}`, x + W / 2, t - (small ? 11 : 15), px, {halo: 0, c: '#5e5177', w: 600});
    if (o.half) { pen.line(g, [[X - (small ? 5 : 10), Y(full / 2)], [X + bw + (small ? 5 : 10), Y(full / 2)]], C.ink, small ? 1.6 : 2.4); if (!small) pen.text(g, '절반', X - 12, Y(full / 2), 14, {al: 'right', halo: 0, w: 600}); }
    if (o.aim) { pen.line(g, [[X - (small ? 7 : 14), Y(o.aim)], [X + bw + (small ? 7 : 14), Y(o.aim)]], C.red, small ? 2 : 3); if (!o.done) pen.text(g, `${o.aim}`, X + bw / 2, Y(o.aim) + (small ? 11 : 16), small ? 14 : 18, {halo: 0, c: C.red, w: 600}); }
    pen.text(g, o.q ? '?' : `${trim(v)} μT`, x + W / 2, b + (small ? 13 : 23), small ? 14 : 19, {halo: 0, c: SUM, w: 600});
  };

  /* 곱하기를 위에서 아래로: [이름, 값, 색] */
  const chain = (g, m, x, W, R) => {
    const {small, A, h} = m, y0 = A.y0 + (small ? 2 : 10), y1 = h - (small ? 8 : 26), H = (y1 - y0) / R.length;
    card(g, x, y0, W, y1 - y0);
    R.forEach(([n, v, c], i) => {
      const y = y0 + H * (i + .5);
      if (i) pen.line(g, [[x + (small ? 8 : 18), y - H / 2], [x + W - (small ? 8 : 18), y - H / 2]], i === R.length - 1 ? '#8b97a2' : '#e6e1f0', i === R.length - 1 ? 2 : 1.2);
      pen.text(g, n, x + W / 2, y - (small ? 10 : 16), small ? 13 : 15, {halo: 0, c: C.soft}); pen.text(g, v, x + W / 2, y + (small ? 10 : 14), small ? 15 : 22, {halo: 0, c, w: 600});
    });
  };

  /* ═══ ① 곧은 도선 ═══ */
  const geo = m => {
    const {w, h, A, small, ui} = m, H = h - A.y0, gw = small ? 72 : 140, x0 = A.x0 + (small ? 0 : 6), x1 = w - gw - (small ? 8 : 40), z = (x1 - x0) / 42 * (ui.shade ? 1.55 : 1);
    return {gw, x0, x1, z, cx: (x0 + x1) / 2, yw: A.y0 + (ui.shade ? (small ? 24 : 56) : H * .46), fl: h - (small ? 12 : 30), gx: w - gw - (small ? 5 : 24), top: H * (small ? .3 : .34)};
  };
  const LONG = s => M.long(s.I, s.r), UP = s => M.upto(s.I, s.r, s.x), BIT = s => M.bit(s.I, s.r, s.x), D = s => M.dist(s.r, s.x);
  const post = (g, x, y, fl, k) => { pen.box(g, x - 4 * k, y + 5 * k, 8 * k, fl - y - 5 * k, 0, '#a4afba'); pen.box(g, x - 4 * k, y + 5 * k, 2.6 * k, fl - y - 5 * k, 0, '#cfd7de'); pen.box(g, x - 26 * k, fl - 8 * k, 52 * k, 9 * k, 4 * k, '#5b6875'); pen.box(g, x - 9 * k, y - 11 * k, 18 * k, 22 * k, 5 * k, '#e9e2d2'); pen.box(g, x - 9 * k, y + 4 * k, 18 * k, 7 * k, 3 * k, '#cbbf9f'); };
  /* 1 cm 마다 금을 그은 도선. on 은 밝힐 반길이 */
  const line = (g, m, G, on) => {
    const {small, w} = m, {cx, yw, z} = G, wd = small ? 7 : 13;
    if (!m.ui.shade) for (const q of [-1, 1]) post(g, cx + q * z * 20.4, yw, G.fl, small ? .55 : 1);
    cable(g, [[(m.A.x0 || 0) - 60, yw], [w + 20, yw]], wd);
    if (on > .01) { pen.line(g, [[cx - on * z, yw], [cx + on * z, yw]], '#f08a2c', wd * .8); }
    for (let i = -22; i <= 22; i++) pen.line(g, [[cx + (i + .5) * z, yw - wd * .42], [cx + (i + .5) * z, yw + wd * .42]], 'rgba(74,37,8,.65)', small ? .9 : 1.5);
    pen.line(g, [[(m.A.x0 || 0) - 60, yw - wd * .22], [w, yw - wd * .22]], 'rgba(255,244,228,.5)', wd * .14);
    for (let i = 0; i < 5; i++) { const u = still ? (i + .5) / 5 : (m.t * .07 + i / 5) % 1, x = mix(cx - 20.5 * z, cx + 20.5 * z, u); g.save(); g.globalAlpha = min(1, 9 * u, 9 * (1 - u)); head(g, x, yw, 0, wd * .55, GO); g.restore(); }
  };
  /* 조각마다 보태는 자기장. X 까지는 주황, 나머지는 회색 */
  const bars = (g, m, G, X, o = {}) => {
    const {small, s, fs} = m, {cx, yw, z, top} = G, b0 = M.bit(s.I, s.r, 0), k = min(top / 2.6, top / b0), y = yw - (small ? 8 : 15);
    for (let i = -20; i <= 20; i++) {
      const b = M.bit(s.I, s.r, i) * k, x = cx + (i - .5) * z + z * .08, W = z * .84;
      if (o.rest !== 0) pen.box(g, x, y - b, W, b, min(2, b / 2), 'rgba(120,125,150,.24)');
      const a = max(-X, i - .5), e = min(X, i + .5), f = clamp(e - a, 0, 1);
      if (f > .02) pen.box(g, x + W * clamp(a - i + .5, 0, 1), y - b, W * f, b, min(2, b / 2, W * f / 2), MAG);
    }
    pen.line(g, [[cx - 20.5 * z, y], [cx + 20.5 * z, y]], 'rgba(90,80,120,.4)', 1.2);
    pen.text(g, `${trim(b0, 1)} μT`, cx, y - b0 * k - (small ? 9 : 14), fs, {c: MAGT, w: 600});
    if (o.name !== 0) pen.text(g, small ? '조각마다' : '1 cm 조각마다 보탠 자기장', cx - 20 * z, y - b0 * k * .72 - (small ? 4 : 16), small ? 13 : 15, {al: 'left', c: MAGT, w: 600});
    return {k, y};
  };
  const sight = (g, m, G, x, c, o = {}) => {
    const {small, s, fs} = m, {cx, yw, z} = G, P = [cx, yw + s.r * z], Q = [cx + x * z, yw + (small ? 5 : 8)];
    pen.line(g, [P, Q], c, small ? 2 : 3.4);
    if (o.t) { const a = atan2(P[1] - Q[1], P[0] - Q[0]), k = .5; pen.chip(g, o.t, mix(Q[0], P[0], k) + (x ? sin(a) * -(small ? 0 : 0) + (small ? 26 : 46) : -(small ? 7 : 12)), mix(Q[1], P[1], k) + (x ? (small ? 9 : 14) : 0), fs, {al: x ? 'center' : 'right', c, W: m.w}); }
  };
  /* 센서에서 본 조각: 비스듬하면 좁아 보인다 */
  const loupe = (g, m, G) => {
    const {small, s, fs, h} = m, {cx, yw, z} = G, R = small ? 41 : 92, x = small ? 52 : max(m.A.x0 + 104, cx - 13.2 * z), y = min(yw + (small ? 58 : 112), h - R - 8), a = atan2(s.r, s.x), q = sin(a), L = R * 1.18, ux = cos(a), uy = -sin(a);
    g.save(); g.shadowColor = 'rgba(60,45,110,.25)'; g.shadowBlur = 12; pen.dot(g, x, y, R, '#fff'); g.restore();
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
    /* 시선은 아래 왼쪽에서 위 오른쪽으로 간다. 조각은 옆으로 누워 있다 */
    for (const k of [-1, 1]) { const px = x + k * L / 2; pen.line(g, [[px - ux * R * 2, y - uy * R * 2], [px + ux * R * .02, y]], 'rgba(29,124,134,.45)', small ? 1.4 : 2.2, [5, 4]); }
    pen.line(g, [[x - L / 2, y], [x + L / 2, y]], CUD, small ? 8 : 15); pen.line(g, [[x - L / 2, y], [x + L / 2, y]], '#f08a2c', small ? 5.6 : 11); head(g, x + L * .2, y, 0, small ? 4.6 : 9, GO);
    /* 시선에 수직인 폭 */
    const d = L * q, mx = x - ux * R * .46, my = y - uy * R * .46, vx = -uy, vy = ux;
    pen.span(g, mx - vx * -d / 2, my - vy * -d / 2, mx - vx * d / 2, my - vy * d / 2, MAG, small ? 3 : 5.5, small ? 4 : 8);
    g.restore();
    ring(g, x, y, R, '#8d7fb0', small ? 3 : 6);
    pen.text(g, '1 cm', x + (small ? 2 : 6), y - (small ? 14 : 27), fs, {c: CUD, w: 600}); pen.text(g, `${trim(q, 2)} cm`, x + (small ? 14 : 34), y + (small ? 23 : 52), fs + (small ? 0 : 2), {c: MAGT, w: 600});
  };
  /* 도선과 센서가 놓인 면을 비스듬히 본 모습: 조각마다 만든 자기장이 모두 면에 수직이다 */
  const cam = (cx, cy, z, a, e) => (x, y, n) => { const d = x * sin(a) + n * cos(a); return [cx + (x * cos(a) - n * sin(a)) * z, cy - (y * cos(e) - d * sin(e)) * z, d]; };
  const plane = (g, w, h, m, G) => {
    const {A, small, s, fs} = m, W = w - A.x0, H = h - A.y0, z = min(H / 14.2, W / 27), V = cam(A.x0 + W * (small ? .42 : .42), A.y0 + H * .34, z, .98, .24), P = V(0, -6, 0), at = (x, y) => V(x, y, 0);
    pen.fade(g, 0, 0, w, h, '#ebe6f8', '#faf8fe');
    const F = [at(-10, 2), at(10, 2), at(10, -9.5), at(-10, -9.5)];
    pen.area(g, F, 'rgba(255,255,255,.72)'); pen.line(g, [...F, F[0]], '#b9aeda', small ? 1.6 : 2.6);
    for (let i = -8; i <= 8; i += 2) pen.line(g, [at(i, 2), at(i, -9.5)], 'rgba(150,135,195,.2)', 1.1);
    for (let i = 0; i > -9; i -= 2) pen.line(g, [at(-10, i), at(10, i)], 'rgba(150,135,195,.2)', 1.1);
    const L = [[0, '#d9640c'], [-4, '#e98a34'], [8, '#f3ae62']], t = still ? 9 : m.t % 7.5, u = small ? 2.1 : 2.3;
    cable(g, [V(-26, 0, 0), V(26, 0, 0)], small ? 7 : 13);
    let n = 0;
    L.forEach(([x, c], i) => {
      const k = ease((t - .5 - i * 1.5) / .9); if (!k) return;
      const Q = at(x, 0), a = at(x - .7, 0), b = at(x + .7, 0);
      pen.line(g, [Q, [mix(Q[0], P[0], k), mix(Q[1], P[1], k)]], c, small ? 1.6 : 2.6, [6, 4]);
      pen.line(g, [a, b], '#fff', small ? 9 : 17); pen.line(g, [a, b], c, small ? 7 : 13);
    });
    for (const x of [-7, 5]) { const q = at(x, 0), r = at(x + 1, 0); head(g, q[0], q[1], atan2(r[1] - q[1], r[0] - q[0]), small ? 5 : 9, GO); }
    L.forEach(([x, c], i) => {
      const k = ease((t - 1.4 - i * 1.5) / .6); if (!k) return;
      const l = M.bit(s.I, s.r, x) * u * k, a = V(0, -6, -n), b = V(0, -6, -n - l);
      pen.arrow(g, a[0], a[1], b[0], b[1], c, small ? 5 : 10); n += l;
    });
    pen.dot(g, P[0], P[1], small ? 5 : 9, '#2f6f9f'); pen.dot(g, P[0], P[1], small ? 2 : 3.6, '#fff');
    pen.chip(g, '센서', P[0] - (small ? 9 : 18), P[1] + (small ? 9 : 16), fs, {al: 'right', c: '#2f6f9f', W: w});
    if (n > 4) { const e = V(0, -6, -n); pen.chip(g, '모두 같은 쪽', e[0] + (small ? 6 : 14), e[1] - (small ? 13 : 22), fs, {c: MAGT, W: w}); }
    veil(g, m, h);
  };
  /* 센서 둘레의 원으로 옮긴 그림자 */
  const shade = (g, m, G, X) => {
    const {small, s, fs, w} = m, {cx, yw, z} = G, r = s.r * z, py = yw + r, S = x => M.share(s.r, x) * r;
    pen.dot(g, cx, py, r, 'rgba(255,255,255,.75)'); ring(g, cx, py, r, '#a99bcf', small ? 1.6 : 2.6);
    const lim = min(X, 20), n = 20;
    for (const q of [-1, 1]) for (let i = 0; i < n; i++) {
      const a = i, b = min(i + 1, lim); if (b <= a) break;
      const f = v => { const u = M.share(s.r, v), c = s.r / M.dist(s.r, v); return [cx + q * u * r, py - c * r]; }, A = f(a), B = f(b), c = i % 2 ? 'rgba(160,58,148,.8)' : 'rgba(160,58,148,.5)';
      const ln = i < (small ? 7 : 10) ? .34 : .16;
      pen.line(g, [[cx + q * b * z, yw], [B[0], B[1]]], `rgba(29,124,134,${ln + .1})`, small ? .9 : 1.4);
      pen.area(g, [A, B, [B[0], py], [A[0], py]], i % 2 ? 'rgba(160,58,148,.24)' : 'rgba(160,58,148,.11)');
      pen.line(g, [A, B], c, small ? 3 : 5);
      g.fillStyle = c; g.fillRect(min(A[0], B[0]), py - (small ? 4 : 7), abs(B[0] - A[0]), small ? 8 : 14);
    }
    pen.line(g, [[cx - r, py + (small ? 6 : 10)], [cx - r, py - (small ? 6 : 10)]], C.ink, small ? 1.4 : 2); pen.line(g, [[cx + r, py + (small ? 6 : 10)], [cx + r, py - (small ? 6 : 10)]], C.ink, small ? 1.4 : 2);
    const y = py + (small ? 17 : 30);
    pen.span(g, cx - S(lim), y, cx + S(lim), y, SUM, small ? 2.2 : 3.4, small ? 4 : 6);
    pen.chip(g, `그림자 ${trim(2 * s.r * M.share(s.r, lim), 1)} cm`, cx, y + (small ? 15 : 26), fs, {c: SUM, W: w});
    pen.dot(g, cx, py, small ? 3.6 : 6, '#2f6f9f');
    pen.chip(g, `${num(s.r)} cm`, cx + (small ? 5 : 9), mix(yw, py, .45), small ? 13 : 15, {al: 'left', c: DIST, W: w}); pen.line(g, [[cx, yw + 5], [cx, py - 5]], DIST, small ? 1.8 : 3);
  };
  /* 같은 거리에 놓인 세 조각 */
  const three = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, cx = A.x0 + W * .47, R = min((h - A.y0) * .6, W * .3), cy = A.y0 + (h - A.y0) * .82, on = ui.three > 1, L = small ? 38 : 72, wd = small ? 9 : 17;
    pen.fade(g, 0, 0, w, h, '#ebe6f8', '#faf8fe');
    ring(g, cx, cy, R, '#b9aeda', small ? 1.4 : 2.2, PI, TAU, [6, 6]);
    [['가', PI / 2, 1], ['나', PI / 4, .707], ['다', 0, 0]].forEach(([n, a, k]) => {
      const x = cx + cos(a) * R, y = cy - sin(a) * R;
      pen.line(g, [[cx, cy], [x, y]], on ? 'rgba(29,124,134,.6)' : 'rgba(29,124,134,.4)', small ? 1.6 : 2.4, [6, 5]);
      cable(g, [[x - L / 2, y], [x + L / 2, y]], wd); head(g, x + L * .12, y, 0, wd * .6, GO);
      pen.chip(g, `조각 ${n}`, x + (n === '가' ? 0 : L * .1), y - (small ? 19 : 34), fs, {W: w});
      if (on) { const t = k === 1 ? '온전히 1배' : k ? '약 0.71배' : '0'; pen.chip(g, t, x + (n === '가' ? 0 : L * .1), y + (small ? 19 : 34), fs, {c: k ? MAGT : C.red, W: w}); }
    });
    probe(g, cx, cy, h - (small ? 6 : 20), small ? .6 : 1.05);
    pen.dot(g, cx, cy, small ? 4 : 7, '#2f6f9f'); pen.chip(g, '센서', cx - (small ? 14 : 26), cy + (small ? 4 : 6), fs, {al: 'right', c: '#2f6f9f', W: w});
    veil(g, m, h);
  };

  const straight = {
    k: '곧은 도선', nick: '곧은 도선', s: {x: 8, r: 6, I: 9}, b: {x: 8, r: 6, I: 9}, act: 'x', cols: '.92fr .95fr 1.4fr 1.15fr',
    n: {
      x: {i: 1, at: [0, 0], n: '조각의 자리', u: 'cm', fmt: v => trim(v), min: 0, max: 20, step: .5, x0: 0, c: POS},
      r: {i: 1, at: [0, 1], n: '센서까지의 거리', u: 'cm', min: 4, max: 12, step: 1, x0: 3, c: DIST},
      d: {at: [1, 0], n: '조각과 센서 사이', u: 'cm', d: 1, fmt: v => trim(v), c: FAR, f: D, lo: () => 0, e: s => `√(${num(s.r)}² + ${trim(s.x)}²)`},
      I: {i: 1, at: [1, 1], n: '전류', u: 'A', min: 3, max: 12, step: 3, x0: 0, c: AMP},
      b: {at: [2, .5], n: '조각 하나의 자기장', u: 'μT', d: 2, fmt: v => trim(v, 2), c: MAG, t: MAGT, f: BIT, lo: () => 0, e: s => `10⁻⁷ × ${tint(AMP, num(s.I))} × 0.01 × ${trim(M.sine(s.r, s.x), 2)} ÷ ${tint(FAR, trim(D(s) / 100, 3))}²`},
      B: {at: [3, .5], n: '양쪽을 여기까지 더하면', u: 'μT', d: 1, fmt: v => trim(v), c: SUM, f: UP, lo: () => 0, e: s => `긴 도선 ${trim(LONG(s))} × ${tint(POS, trim(s.x))} ÷ ${tint(FAR, trim(D(s)))}`},
    },
    l: [['x', 'd'], ['r', 'd'], ['d', 'b', '멀수록 약해요'], ['I', 'b'], ['b', 'B', '차곡차곡 더해요']],
    steps: [
      {
        k: '예상', h: '긴 도선이 만드는 자기장의<br>절반은 어디에서 나올까요?', p: '아주 긴 도선에서 6 cm 떨어진 곳을 센서로 재니 30 μT예요. 도선을 잘게 나누면 조각마다 자기장을 조금씩 보태요. 가운데 몇 cm가 절반을 만들까요?',
        s: {x: 0, r: 6, I: 9}, b: {x: 0, r: 6, I: 9}, show: [], lit: [], fix: 1, ui: {guess: 1, full: 1}, ask: ['약 7 cm', '약 15 cm', '약 30 cm'],
        a: {h: '가운데 약 7 cm가<br>절반을 만들어요', show: [], s: {x: 3.5}, ui: {bars: 1, half: 1}, p: ['맞아요. 센서에 가까운 조각이 훨씬 크게 보태요. 얼마나 더 큰지 하나씩 볼까요?', '생각보다 훨씬 좁은 곳이에요. 센서에 가까운 조각이 아주 크게 보태거든요.', '멀리까지 골고루 보탠다고 보면 그렇지요. 그런데 센서에 가까운 조각이 훨씬 크게 보태요.']},
        go: '왜 그럴까요?',
      },
      {
        k: '거리', h: '멀어지면 거리의 제곱만큼<br>약하게 보태요', p: '바로 앞 조각은 6 cm, 8 cm 옆의 조각은 10 cm 떨어져 있어요. 거리만 세면 0.6 × 0.6, 약 0.36배로 줄어요. 전하가 만드는 전기장과 같은 꼴이에요.',
        s: {x: 8, r: 6, I: 9}, b: {x: 0, r: 6, I: 9}, show: ['d'], lit: ['x', 'r', 'd'], fix: 1, ui: {one: 1, slide: 1},
      },
      {
        k: '각도', h: '비스듬히 놓인 조각은<br>더 조금 보태요', p: '센서에서 보면 옆으로 누운 1 cm 조각이 0.6 cm로 보여요. 자기장도 보이는 만큼만 만들어요. 그래서 2.5 × 0.36 × 0.6, 약 0.54 μT예요.',
        s: {x: 8, r: 6, I: 9}, b: {x: 0, r: 6, I: 9}, show: ['d', 'b'], lit: ['d', 'I', 'b'], fix: 1, ui: {one: 1, ang: 1},
      },
      {
        k: '방향', h: '자기장이 모두 같은 쪽이라<br>그냥 더하면 돼요', p: '조각이 만드는 자기장은 도선과 센서가 놓인 면에 수직이에요. 어느 조각이든 면이 같으니 방향도 같아요. 이렇게 조각마다 셈해 더하는 것이 <b>비오–사바르 법칙</b>이에요.',
        s: {x: 8, r: 6, I: 9}, b: {x: 8, r: 6, I: 9}, show: ['d', 'b'], lit: ['b'], fix: 1, ui: {plane: 1},
      },
      {
        k: '더하기', h: '조금씩 더할수록<br>30 μT에 다가가요', p: '가운데에서 양쪽으로 한 조각씩 더해요. 처음에는 쑥쑥 늘다가 갈수록 더뎌져요. 8 cm까지 더하면 24 μT, 20 cm까지는 약 28.7 μT예요.',
        s: {x: 20, r: 6, I: 9}, b: {x: 20, r: 6, I: 9}, lit: ['x', 'b', 'B'], fix: 1, ui: {bars: 1, sweep: 1, nt: 1},
      },
      {
        k: '그림자', h: '조각의 그림자를 이으면<br>원의 지름이 꽉 차요', p: '조각을 센서 둘레의 원으로 옮겨 아래로 비추면, 그림자의 길이가 보태는 몫이에요. 끝없이 긴 도선은 6 cm 앞에 놓인 12 cm 토막 하나와 같아요. 10⁻⁷ × 9 × 0.12 ÷ 0.06² = 30 μT예요.',
        s: {x: 20, r: 6, I: 9}, b: {x: 20, r: 6, I: 9}, lit: ['x', 'B'], fix: 1, ui: {shade: 1, sweep: 1, nt: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.x < .3 ? '아직 하나도<br>더하지 않았어요' : `양쪽 ${trim(s.x)} cm씩 더하면<br>긴 도선의 ${num(M.share(s.r, s.x) * 100)}%예요`), p: '도선 위의 손잡이로 더할 길이를, 센서의 손잡이로 거리를 바꿔 보세요. 가까이서 재면 짧은 도선도 긴 도선 같아요. 긴 도선은 <b>B = μ₀I/2πr</b>, μ₀/4π = 10⁻⁷ T·m/A예요.',
        s: {x: 8, r: 6, I: 9}, b: {x: 8, r: 6, I: 9}, ui: {bars: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '거리가 같은 세 조각 가운데<br>자기장을 못 만드는 것은?', p: '세 조각의 길이와 전류, 센서까지의 거리는 모두 같아요. 전류는 오른쪽으로 흘러요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {three: 1}, after: {three: 2}, ask: ['조각 가', '조각 나', '조각 다'], ok: 2,
            yes: '맞았어요. 조각 다예요', yp: '조각 다는 센서를 똑바로 겨누고 있어서, 센서에서 보면 길이가 0인 점으로 보여요. 그래서 가까이 있어도 자기장을 하나도 만들지 못해요.',
            why: ['센서에서 볼 때 1 cm가 모두 보이는 조각이에요. 셋 가운데 가장 크게 보태요.', '비스듬하지만 센서에서 보면 폭이 남아 있어요. 폭이 아예 사라지는 조각을 찾아보세요.', ''],
          },
          {
            h: '더할 길이를 정해<br>16 μT를 만들어 보세요', p: '센서까지 9 cm이고 전류는 9 A예요. 끝없이 긴 도선이라면 20 μT가 되는 자리예요. 양쪽으로 몇 cm씩 더하면 될까요?',
            s: {x: 4, r: 9, I: 9}, b: {x: 4, r: 9, I: 9}, show: ['d'], fix: ['r', 'I'], ui: {k: 2, aim: 16, wait: 1}, btn: '더해 보기', throw: m => { m.ui.bars = 1; return 1.2; }, after: {bars: 1, wait: 0, k: 0},
            ok: m => abs(m.s.x - 12) < .01, yes: '맞았어요. 12 cm예요', yp: '20의 0.8배여야 해요. 조각까지의 거리가 √(9² + 12²) = 15 cm이고 12 ÷ 15 = 0.8이에요. 20 × 0.8 = 16 μT예요.',
            no: m => { m.ui.bars = 0; return `${trim(UP(m.s))} μT였어요. ${UP(m.s) < 16 ? '더 먼 조각까지' : '더 가까운 조각까지만'} 더해 보세요.`; },
          },
          {
            h: '12 A가 흐르는 긴 도선에서<br>8 cm 떨어진 곳의 자기장은?', p: '도선이 끝없이 길다고 보아요. 지구 자기장은 빼고 셈해요.',
            s: {x: 0, r: 8, I: 12}, b: {x: 0, r: 8, I: 12}, show: [], lit: [], keep: 1, fix: 1, ui: {full: 1, q: 1}, after: {q: 0}, ask: ['15 μT', '30 μT', '375 μT'], ok: 1,
            yes: '맞았어요. 30 μT예요', yp: '2 × 10⁻⁷ × 12 ÷ 0.08 = 3 × 10⁻⁵ T, 곧 30 μT예요. 나침반을 돌리는 지구 자기장과 비슷한 세기예요.',
            why: ['한쪽 절반만 더한 값이에요. 도선은 양쪽으로 뻗어 있어요.', '', '0.08을 두 번 나눈 값이에요. 제곱으로 나누는 것은 조각 하나일 때예요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem.x = 0; },
    tick(m, e) {
      const {ui} = m;
      if (m.tw || still) return;
      if (ui.sweep) { const t = m.t % 8.5, x = round(20 * ease(t / 6) * 10) / 10; if (x !== m.s.x) { m.s.x = x; m.dirty = true; } }
      if (ui.slide) { const t = m.t % 6.4, x = round(8 * (ease((t - .8) / 1.6) - ease((t - 5) / 1.2)) * 10) / 10; if (x !== m.s.x) { m.s.x = x; m.dirty = true; } }
    },
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo(m), k = [{id: 'x', x: G.cx + m.s.x * G.z, y: G.yw, r: 32}];
      if (m.ui.k === 1) k.push({id: 'r', x: G.cx, y: G.yw + m.s.r * G.z, r: 32});
      return k;
    },
    pull(m, id, x, y) { const G = geo(m); m.set(id === 'x' ? {x: clamp(round((x - G.cx) / G.z * 2) / 2, 0, 20)} : {r: clamp(round((y - G.yw) / G.z), 4, 12)}, id); },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m;
      if (ui.three) return three(g, w, h, m);
      const G = geo(m), {cx, yw, z} = G, P = [cx, yw + s.r * z];
      if (ui.plane) return plane(g, w, h, m, G);
      room(g, w, h, ui.shade ? h : G.fl);
      if (ui.shade) shade(g, m, G, s.x);
      line(g, m, G, ui.bars || ui.shade ? s.x : ui.wait || ui.k ? s.x : 0);
      if (ui.guess) [[3.5, 0], [7.5, 1], [15, 2]].forEach(([q, i]) => { const y = yw - (small ? 20 : 36) * (i + 1) + (small ? 2 : 6); pen.span(g, cx - q * z, y, cx + q * z, y, '#6d5f86', small ? 1.6 : 2.6, small ? 4 : 6); pen.chip(g, `${q * 2} cm`, small && !i ? cx + q * z + 7 : cx, y, small ? 13 : 15, {c: '#5e5177', al: small && !i ? 'left' : 'center'}); });
      if (ui.bars) bars(g, m, G, s.x);
      if (ui.one) {
        const top = G.top, b0 = M.bit(s.I, s.r, 0), k = top / 2.6, y = yw - (small ? 8 : 15), only = v => M.piece(s.I, M.dist(s.r, v)) * k, real = v => M.bit(s.I, s.r, v) * k, bw = z * .84, cv = f => Array.from({length: 81}, (_, i) => [cx + (i / 2 - 20) * z, y - f(i / 2 - 20)]);
        pen.line(g, [[cx - 20.5 * z, y], [cx + 20.5 * z, y]], 'rgba(90,80,120,.4)', 1.2);
        pen.line(g, cv(only), 'rgba(29,124,134,.6)', small ? 1.6 : 2.4, [6, 5]);
        if (ui.ang) pen.line(g, cv(real), MAG, small ? 2 : 3.2);
        pen.box(g, cx - bw / 2, y - b0 * k, bw, b0 * k, 2, ui.ang ? MAG : FAR); pen.chip(g, '2.5 μT', cx - (small ? 8 : 14), y - b0 * k + (small ? 9 : 14), fs, {al: 'right', c: ui.ang ? MAGT : FAR, W: w});
        const X = cx + s.x * z, H1 = only(s.x), H2 = real(s.x);
        if (s.x > .8) {
          if (ui.ang) { g.strokeStyle = FAR; g.lineWidth = small ? 1.4 : 2; g.setLineDash([3, 3]); g.strokeRect(X - bw / 2, y - H1, bw, H1); g.setLineDash([]); pen.box(g, X - bw / 2, y - H2, bw, H2, 2, MAG); }
          else pen.box(g, X - bw / 2, y - H1, bw, H1, 2, FAR);
          if (s.x > 6) pen.chip(g, ui.ang ? '0.54 μT' : `${trim(M.piece(s.I, D(s)), 2)} μT`, X + (small ? 4 : 8), y - H1 - (small ? 13 : 22), fs, {al: 'left', c: ui.ang ? MAGT : FAR, W: G.gx - 4});
        }
        for (const x of s.x > .3 ? [0, s.x] : [0]) { pen.line(g, [[cx + (x - .5) * z, yw], [cx + (x + .5) * z, yw]], '#f08a2c', small ? 6 : 11); }
        sight(g, m, G, 0, DIST, {t: '6 cm'});
        if (s.x > .8) sight(g, m, G, s.x, FAR, {t: s.x > 3 ? `${trim(D(s))} cm` : ''});
        if (ui.ang) loupe(g, m, G);
      }
      if (!ui.shade) {
        if (!ui.one && (ui.full || ui.k)) { pen.line(g, [[cx, yw + (small ? 5 : 9)], P], DIST, small ? 2 : 3.4); pen.chip(g, `${num(s.r)} cm`, cx - (small ? 7 : 12), mix(yw, P[1], .5), fs, {al: 'right', c: DIST, W: w}); }
        if (ui.k && s.x > .4) { const x = cx + s.x * z; for (const q of [-1, 1]) pen.line(g, [P, [cx + q * s.x * z, yw + 4]], 'rgba(29,124,134,.55)', small ? 1.4 : 2.2, [6, 5]); if (s.x * z > (small ? 44 : 80)) pen.chip(g, `${trim(D(s))} cm`, mix(P[0], x, .55) + (small ? 18 : 34), mix(P[1], yw, .55) + (small ? 9 : 14), small ? 13 : 15, {c: FAR, W: G.gx - 4}); }
        probe(g, P[0], P[1], G.fl, small ? .62 : 1.1);
        mark(g, P[0], P[1] - (small ? 1 : 2), small ? 6.5 : 11, -1);
        if (!small && !ui.k) pen.text(g, '⊗는 화면 속으로 들어가는 자기장', P[0] + 40, G.fl - 16, 14, {al: 'left', c: C.soft});
      }
      veil(g, m, h);
      const L = LONG(s), cuts = Array.from({length: 20}, (_, i) => M.upto(s.I, s.r, i + .5));
      if (ui.full) gauge(g, m, G.gx, G.gw, ui.q ? 0 : L, L, {half: ui.guess, q: ui.q, top: ui.q ? '' : ''});
      else if (ui.one) chain(g, m, G.gx, G.gw, [['바로 앞', '2.5 μT', ui.ang ? MAGT : FAR], ['거리', `× ${trim((s.r / D(s)) ** 2, 2)}`, FAR], ...(ui.ang ? [['각도', `× ${trim(M.sine(s.r, s.x), 2)}`, MAGT]] : []), [small ? '이 조각' : '옆의 조각', `${trim(ui.ang ? BIT(s) : M.piece(s.I, D(s)), 2)} μT`, ui.ang ? MAGT : FAR]]);
      else gauge(g, m, G.gx, G.gw, ui.wait && !ui.bars ? 0 : UP(s), L, {cuts, half: ui.half, aim: ui.aim, done: !ui.wait, q: ui.wait && !ui.bars});
      for (const k of straight.knobs(m)) pen.knob(g, k.x, k.y, k.id === 'x' ? POS : DIST, k.id === 'x' ? 'x' : 'y', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };

  /* ═══ ② 고리: 전류 10 A ═══ */
  const I0 = 10, RB = s => M.ringBit(I0, s.R, s.x), KP = s => M.keep(s.R, s.x), RT = s => M.ring(I0, s.R, s.x), KPC = '#1d7c86';
  /* 나무 받침과 단자 */
  const base = (g, x, y, W, k) => { pen.box(g, x - W / 2, y - 15 * k, W, 16 * k, 4 * k, '#b98c56'); pen.box(g, x - W / 2, y - 15 * k, W, 5 * k, 3 * k, '#d3ab77'); for (const [q, c] of [[-1, C.red], [1, '#2b3640']]) { pen.box(g, x + q * 17 * k - 4 * k, y - 25 * k, 8 * k, 11 * k, 2 * k, '#c9a04c'); pen.dot(g, x + q * 17 * k, y - 27 * k, 6 * k, c); } };
  /* 앞에서 본 고리. on 은 밝힐 조각의 수, half 는 윗반원 */
  const front = (g, m, x, y, z, R, fl, on, o = {}) => {
    const {small} = m, r = R * z, wd = small ? 7 : 14, n = round(M.around(R)), k = small ? .55 : 1;
    if (o.half) {
      cable(g, [[o.half[0], y], [x - r, y]], wd); cable(g, [[x + r, y], [o.half[1], y]], wd);
      ring(g, x, y, r, CUD, wd, PI, TAU); ring(g, x, y, r, CU, wd * .72, PI, TAU);
      for (const q of [-1, 1]) { pen.dot(g, x + q * r, y, wd / 2, CUD); pen.dot(g, x + q * r, y, wd * .36, CU); }
    } else {
      base(g, x, fl, min(150 * k, r * 1.5 + 40 * k), k);
      pen.line(g, [[x - 6 * k, y + r], [x - 17 * k, fl - 24 * k]], '#8a4f22', 4 * k); pen.line(g, [[x + 6 * k, y + r], [x + 17 * k, fl - 24 * k]], '#8a4f22', 4 * k);
      pen.box(g, x - 11 * k, y + r - 4 * k, 22 * k, max(1, fl - 15 * k - y - r + 4 * k), 3 * k, '#d8c6a6');
      ring(g, x, y, r, CUD, wd); ring(g, x, y, r, CU, wd * .72);
      for (let i = 0; i < n; i++) {
        const a = PI / 2 - i / n * TAU, b = a - TAU / n;
        if (i < on) ring(g, x, y, r, '#f08a2c', wd * .82, b + .06 / n * TAU, a - .06 / n * TAU);
        const c = (a + b) / 2 - PI / n; pen.line(g, [[x + cos(c) * (r - wd * .42), y + sin(c) * (r - wd * .42)], [x + cos(c) * (r + wd * .42), y + sin(c) * (r + wd * .42)]], 'rgba(74,37,8,.6)', small ? .9 : 1.5);
      }
    }
    /* 전류는 위에서 왼쪽으로: 반시계 */
    for (let i = 0; i < 4; i++) { const a = -(still ? .4 : m.t * .22) - i * PI / 2, u = ((-a) % TAU + TAU) % TAU; if (o.half && u > PI) continue; head(g, x + cos(a) * r, y + sin(a) * r, a - PI / 2, wd * .52, GO); }
  };
  const eyeR = (m, o) => m.small ? {...o[1]} : {...o[0]};
  const side2 = m => { const W = m.w - m.A.x0, gw = m.small ? 88 : 172; return {gw, gx: m.w - gw - (m.small ? 5 : 24), x0: m.A.x0, W: W - gw - (m.small ? 8 : 40), fl: m.h - (m.small ? 10 : 28), H: m.h - m.A.y0}; };
  /* 입체로 본 고리. 뒤쪽 반과 앞쪽 반을 나눠 그린다 */
  const hoop3 = (g, V, x, R, wd, back) => {
    const N = 48; let P = [];
    const flush = () => { if (P.length > 1) cable(g, P, wd); P = []; };
    for (let i = 0; i <= N; i++) { const a = i / N * TAU, p = V(x, R * cos(a), R * sin(a)), b = R * sin(a) < 0; if (b === back) P.push(p); else flush(); }
    flush();
  };
  /* 축과 고리를 나란히 옆에서 본 장치: 레일 · 받침 · 고리들 · 축 위의 세기 */
  const track = (g, m, o) => {
    const {small, fs, s, w} = m, S = side2(m), z = min(S.H / 27.4, S.W / (o.b - o.a + 1.5)), cy = m.A.y0 + S.H * .47, X0 = S.x0 + S.W / 2 - (o.a + o.b) / 2 * z, X = v => X0 + v * z, V = cam(X0, cy, z, .3, .1), k = small ? .6 : 1.05, W = (x, y, n) => { const p = V(x, y, n); return [X(x) - n * sin(.3) * z, p[1] - x * sin(.3) * sin(.1) * z]; };
    room(g, w, m.h, S.fl);
    pen.box(g, X(o.a) - 6 * k, S.fl - 9 * k, (o.b - o.a) * z + 12 * k, 8 * k, 3 * k, '#a9b4be'); pen.box(g, X(o.a) - 6 * k, S.fl - 9 * k, (o.b - o.a) * z + 12 * k, 2.6 * k, 2 * k, '#dbe2e8');
    for (const q of o.rings) { const x = X(q); pen.box(g, x - 5 * k, cy + s.R * z, 10 * k, max(1, S.fl - 8 * k - cy - s.R * z), 2, '#d8c6a6'); pen.box(g, x - 18 * k, S.fl - 15 * k, 36 * k, 10 * k, 3 * k, '#b98c56'); hoop3(g, W, q, s.R, small ? 6 : 12, true); }
    /* 세기의 곡선: 축을 바닥으로 */
    const f = x => o.rings.reduce((v, q) => v + M.ring(I0, s.R, x - q), 0), top = max(...Array.from({length: 81}, (_, i) => f(mix(o.a, o.b, i / 80)))), hk = (o.top || S.H * .32) / max(top, o.full || 0), C1 = Array.from({length: 121}, (_, i) => { const x = mix(o.a, o.b, i / 120); return [X(x), cy - f(x) * hk]; });
    pen.area(g, [...C1, [X(o.b), cy], [X(o.a), cy]], 'rgba(160,58,148,.16)');
    pen.line(g, [[X(o.a), cy], [X(o.b), cy]], '#8b97a2', small ? 1.2 : 1.8, [7, 5]);
    if (o.rings.length > 1) for (const q of o.rings) pen.line(g, Array.from({length: 121}, (_, i) => { const x = mix(o.a, o.b, i / 120); return [X(x), cy - M.ring(I0, s.R, x - q) * hk]; }), 'rgba(217,100,12,.75)', small ? 1.4 : 2.2, [6, 4]);
    pen.line(g, C1, SUM, small ? 2.6 : 4.4);
    for (const q of o.rings) hoop3(g, W, q, s.R, small ? 6 : 12, false);
    return {S, X, cy, z, hk, f, k};
  };
  const loopPart = {
    k: '고리', nick: '동그란 고리', s: {x: 0, R: 10}, b: {x: 0, R: 10}, act: 'x', cols: '1fr 1.25fr 1.3fr',
    n: {
      x: {i: 1, at: [0, 0], n: '축 위의 자리', u: 'cm', min: 0, max: 20, step: 1, x0: 0, c: POS},
      R: {i: 1, at: [0, 1], n: '고리의 반지름', u: 'cm', min: 3, max: 12, step: 1, x0: 2, c: DIST},
      b: {at: [1, 0], n: '조각 하나의 자기장', u: 'μT', d: 2, fmt: v => trim(v, 2), c: MAG, t: MAGT, f: RB, lo: () => 0, e: s => `10⁻⁷ × 10 × 0.01 ÷ ${trim(hypot(s.R, s.x) / 100, 3)}²`},
      k: {at: [1, 1], n: '축 쪽으로 남는 몫', u: '배', d: 2, fmt: v => trim(v, 2), c: KPC, f: KP, lo: () => 0, e: s => `${tint(DIST, num(s.R))} ÷ ${trim(hypot(s.R, s.x))}`, tag: () => ''},
      B: {at: [2, .5], n: '고리의 자기장', u: 'μT', d: 1, fmt: v => trim(v), c: SUM, f: RT, lo: () => 0, e: s => `${tint(MAGT, trim(RB(s), 2))} × ${tint(KPC, trim(KP(s), 2))} × 조각 ${trim(M.around(s.R))}개`},
    },
    l: [['x', 'b'], ['R', 'b'], ['x', 'k'], ['R', 'k'], ['b', 'B', '조각마다 똑같아요'], ['k', 'B']],
    steps: [
      {
        k: '예상', h: '고리를 2배로 키우면<br>가운데 자기장은 어떻게 될까요?', p: '도선을 동그랗게 말아 10 A를 흘려요. 반지름 5 cm인 고리의 한가운데는 약 126 μT예요. 전류는 그대로 두고 반지름만 10 cm로 키워요.',
        s: {x: 0, R: 5}, b: {x: 0, R: 5}, act: 'R', show: [], fix: 1, ui: {front: 1, pre: 1}, ask: ['2배가 된다', '그대로다', '절반이 된다'],
        a: {h: '조각은 2배인데<br>하나하나가 4분의 1이에요', show: ['b', 'B'], s: {R: 10}, ui: {front: 1}, p: ['도선이 길어져 조각이 2배인 것은 맞아요. 그런데 거리도 2배라서 조각 하나의 몫이 4분의 1로 줄어요. 그래서 절반이에요.', '조각이 많아지는 것보다 멀어지는 효과가 더 커요. 2배 × 4분의 1, 그래서 절반이에요.', '맞아요. 조각은 2배로 늘지만 거리가 2배라 하나하나는 4분의 1이에요. 그래서 절반이에요.']},
        go: '조각을 세어 볼까요?',
      },
      {
        k: '가운데', h: '한가운데에서는<br>조각이 모두 똑같이 보태요', p: '어느 조각이든 10 cm 떨어져 있고, 센서에서 보면 1 cm가 온전히 보여요. 둘레 62.8 cm를 1 cm씩 나누니 1 μT가 62.8번 더해져요. <b>B = μ₀I/2R</b>',
        s: {x: 0, R: 10}, b: {x: 0, R: 10}, show: ['b', 'B'], lit: ['R', 'b', 'B'], fix: 1, ui: {front: 1, fill: 1},
      },
      {
        k: '축 위', h: '축을 따라 나오면<br>옆쪽은 서로 지워져요', p: '조각이 만든 자기장이 비스듬히 기울어요. 맞은편 조각은 반대로 기울어서, 둘을 더하면 옆쪽은 지워지고 축 쪽만 남아요. 한 바퀴를 돌면 모두 그래요.',
        s: {x: 8, R: 6}, b: {x: 8, R: 6}, show: ['b'], lit: ['x', 'R', 'b'], fix: 1, ui: {cone: 1},
      },
      {
        k: '남는 몫', h: '기울어진 만큼<br>6 ÷ 10만 남아요', p: '반지름 6 cm, 축으로 8 cm면 조각까지는 10 cm예요. 자기장은 이 빗변에 수직이라, 색칠한 두 세모가 닮았어요. 1 μT 가운데 0.6 μT만 축 쪽이에요.',
        s: {x: 8, R: 6}, b: {x: 8, R: 6}, show: ['b', 'k'], lit: ['x', 'R', 'k'], fix: 1, ui: {tri: 1},
      },
      {
        k: '합치기', h: '1 μT × 0.6 × 37.7조각<br>그래서 22.6 μT예요', p: '보라색 언덕은 축 위 자리마다의 자기장이에요. 가운데의 105 μT에서 멀어질수록 빨리 줄어요. 조각도 약해지고 남는 몫도 작아지기 때문이에요.',
        s: {x: 8, R: 6}, b: {x: 0, R: 6}, fix: 1, ui: {track: 1, pin: 1},
      },
      {
        k: '두 고리', h: '반지름을 바꿔서<br>언덕을 평평하게 해 보세요', p: '똑같은 고리 둘을 10 cm 띄워 나란히 세웠어요. 주황 점선은 고리 하나씩, 보라색은 둘을 더한 값이에요. 반지름을 얼마로 하면 가운데가 고르게 될까요?',
        s: {x: 0, R: 5}, b: {x: 0, R: 5}, act: 'R', show: [], lit: ['R'], fix: ['x'], ui: {two: 1, kR: 1}, need: m => m.mem.flat > .5,
        a: {h: '반지름만큼 띄우면<br>가운데가 고르게 돼요', p: '반지름도 10 cm일 때예요. 이렇게 세운 두 고리를 <b>헬름홀츠 코일</b>이라고 해요. 지구 자기장을 지우거나, 고른 자기장 속에서 전자가 도는 모습을 볼 때 써요.', show: [], ui: {two: 1, kR: 1, ok: 1}},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.x ? `가운데에서 ${num(s.x)} cm 나오면<br>${trim(RT(s))} μT예요` : `반지름 ${num(s.R)} cm인 고리의<br>한가운데는 ${trim(RT(s))} μT예요`), p: '센서를 축을 따라 끌고, 고리의 크기도 바꿔 보세요. 전류는 10 A예요. 멀리 나가면 큰 고리가 오히려 더 세요. <b>B = μ₀IR²/2(R² + x²)<sup>3/2</sup></b>',
        s: {x: 8, R: 6}, b: {x: 8, R: 6}, ui: {track: 1, pin: 1, k: 1, kR: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '한가운데가 약 79 μT인<br>고리를 만들어 보세요', p: '전류는 10 A예요. 반지름이 10 cm면 약 63 μT, 5 cm면 약 126 μT였어요.',
            s: {x: 0, R: 12}, b: {x: 0, R: 12}, act: 'R', show: [], fix: ['x'], ui: {front: 1, kR: 1, wait: 1}, btn: '재어 보기', after: {wait: 0, kR: 0, fill: 2},
            ok: m => m.s.R === 8, yes: '맞았어요. 8 cm예요', yp: '반지름과 자기장의 곱이 언제나 같아요. 10 × 62.8 = 628이니 628 ÷ 79는 약 8이에요. 조각 50.3개가 1.56 μT씩 보태요.',
            no: ({s}) => `${trim(RT(s))} μT였어요. 고리를 ${RT(s) < 79 ? '더 작게' : '더 크게'} 해 보세요.`,
          },
          {
            h: '100번 감은 고리에 2 A를<br>흘리면 가운데 자기장은?', p: '반지름은 10 cm이고, 100번 감은 도선이 거의 같은 자리에 모여 있어요. 1 mT는 1000 μT예요.',
            s: {x: 0, R: 10}, b: {x: 0, R: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {front: 1, turns: 1}, after: {turns: 2}, ask: ['약 0.013 mT', '약 0.4 mT', '약 1.26 mT'], ok: 2,
            yes: '맞았어요. 약 1.26 mT예요', yp: '100번 감으면 200 A가 한 번 도는 것과 같아요. 4π × 10⁻⁷ × 200 ÷ (2 × 0.1), 약 1.26 × 10⁻³ T예요.',
            why: ['한 번만 감았을 때의 값이에요. 100번 감은 고리는 저마다 자기장을 보태요.', '곧은 도선의 식으로 셈한 값이에요. 고리의 한가운데는 μ₀I/2R이에요.', ''],
          },
          {
            h: '고리를 반만 남기고<br>곧은 도선으로 이으면요?', p: '반지름은 10 cm, 전류는 10 A예요. 온전한 고리일 때 가운데는 약 63 μT였어요.',
            s: {x: 0, R: 10}, b: {x: 0, R: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {half: 1}, after: {half: 2}, ask: ['절반보다 세다', '딱 절반이다', '0이 된다'], ok: 1,
            yes: '맞았어요. 딱 절반이에요', yp: '남은 조각은 절반인 31.4개, 모두 1 μT씩이라 약 31 μT예요. 곧은 부분은 가운데를 똑바로 겨누고 있어서 아무리 길어도 0이에요.',
            why: ['곧은 부분도 보탠다고 본 거예요. 곧은 부분은 가운데를 똑바로 겨누고 있어요.', '', '지워지려면 반대로 향하는 자기장이 있어야 해요. 반원의 조각은 모두 같은 쪽으로 보태요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem.flat = 0; },
    tick(m, e) { if (m.ui.two) m.mem.flat = m.s.R === 10 && !m.tw ? (m.mem.flat || 0) + e : 0; },
    knobs(m) {
      const {ui, s, small} = m, k = [], G = m.mem.T;
      if (!G) return k;
      if (ui.front && ui.kR) k.push({id: 'R', x: G.x + s.R * G.z * cos(.7), y: G.y - s.R * G.z * sin(.7), r: 34});
      if ((ui.track || ui.two) && ui.kR) k.push({id: 'R', x: G.X(ui.two ? -5 : 0), y: G.cy - s.R * G.z, r: 34});
      if (ui.track && ui.k) k.push({id: 'x', x: G.X(s.x), y: G.cy, r: 32});
      return k;
    },
    pull(m, id, x, y) {
      const G = m.mem.T, {ui} = m; if (!G) return;
      if (id === 'x') return m.set({x: clamp(round((x - G.X(0)) / G.z), 0, 20)}, 'x');
      m.set({R: clamp(round(ui.front ? hypot(x - G.x, y - G.y) / G.z : (G.cy - y) / G.z), 3, 12)}, 'R');
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, S = side2(m), k = small ? .55 : 1;
      if (ui.front || ui.half) {
        const z = min((S.H - (small ? 30 : 66)) / 26, S.W / 27), x = S.x0 + S.W * (small ? .5 : .52), y = S.fl - (small ? 26 : 50) - 12.6 * z;
        m.mem.T = {x, y, z};
        room(g, w, h, S.fl);
        const n = M.around(s.R), on = ui.half ? 0 : ui.fill === 1 && !still ? min(n, max(0, m.t % 8 - .6) * n / 5.2) : ui.fill ? n : 0;
        if (ui.half) { const yy = y - 12.6 * z * .12 + 40 * k; m.mem.T.y = yy; probe(g, x, yy, S.fl, small ? .62 : 1.1); front(g, m, x, yy, z * 1.05, s.R, S.fl, 0, {half: [S.x0 - 70, w + 20]}); mark(g, x, yy, small ? 7 : 13, 1);
          if (ui.half > 1) for (const q of [-1, 1]) pen.chip(g, '0', x + q * (s.R * z * 1.05 + (small ? 30 : 60)), yy + (small ? 19 : 34), fs + 2, {c: C.red, W: S.gx - 4});
          pen.chip(g, `${num(s.R)} cm`, x + (small ? 24 : 44), yy - (small ? 40 : 76), small ? 13 : 15, {al: 'left', c: DIST}); pen.line(g, [[x, yy], [x + cos(-1.1) * s.R * z, yy + sin(-1.1) * s.R * z]], DIST, small ? 1.8 : 3);
        } else {
          pen.line(g, [[x, y + 10 * k], [x, S.fl - 10 * k]], '#9aa6b1', 4 * k);
          front(g, m, x, y, z, s.R, S.fl, on);
          if (ui.turns) { for (const q of [-1, 1]) ring(g, x, y, s.R * z + q * (small ? 5 : 10), CUD, small ? 1.2 : 2); pen.chip(g, '100번', x, y - s.R * z - (small ? 0 : 4), fs, {c: CUD, W: w}); }
          if (on > 1) { const N = round(n), a = PI / 2 - (min(on, n) / n - .5 / N) * TAU; for (let i = 0; i < 12; i++) { const q = i / 12 * TAU; if (PI / 2 - q > a - TAU + 0 && i / 12 * n < on) pen.line(g, [[x, y], [x + cos(PI / 2 - q) * s.R * z, y + sin(PI / 2 - q) * s.R * z]], 'rgba(29,124,134,.22)', small ? 1 : 1.6); } pen.line(g, [[x, y], [x + cos(a) * s.R * z, y + sin(a) * s.R * z]], KPC, small ? 1.8 : 3); }
          else { pen.line(g, [[x, y], [x + cos(-.7) * s.R * z, y + sin(-.7) * s.R * z]], DIST, small ? 1.8 : 3); if (!ui.kR || s.R * z > 60) pen.chip(g, `${num(s.R)} cm`, x + cos(-.7) * s.R * z * .5 + (small ? 6 : 10), y + sin(-.7) * s.R * z * .5 + (small ? 12 : 18), small ? 13 : 15, {al: 'left', c: DIST}); }
          pen.dot(g, x, y, small ? 9 : 17, '#2f6f9f'); mark(g, x, y, small ? 6.5 : 12, 1);
        }
        veil(g, m, h);
        const full = ui.turns ? 0 : M.ring(I0, 5, 0);
        if (ui.half) gauge(g, m, S.gx, S.gw, ui.half > 1 ? RT(s) / 2 : 0, RT(s), {half: ui.half > 1, q: ui.half < 2, top: small ? '' : '고리 '});
        else if (ui.fill === 1) gauge(g, m, S.gx, S.gw, on / n * RT(s), RT(s), {cuts: Array.from({length: 12}, (_, i) => (i + 1) * 5)});
        else chain(g, m, S.gx, S.gw, ui.turns ? [['감은 수', '100번', CUD], ['전류', '2 A', AMP], ['가운데', ui.turns > 1 ? '1.26 mT' : '?', SUM]] : [['조각 하나', ui.wait || ui.pre ? '?' : `${trim(RB(s), 2)} μT`, MAGT], [small ? '조각의 수' : '1 cm 조각의 수', ui.wait || ui.pre ? '?' : `${trim(n)}개`, CUD], ['가운데', ui.wait ? '?' : `${trim(RT(s))} μT`, SUM]]);
      } else if (ui.cone) {
        const z = min(S.H / 16.6, (w - A.x0) / (small ? 25 : 27)), V = cam(A.x0 + (w - A.x0) * (small ? .27 : .28), A.y0 + S.H * .49, z, .62, .22), P = V(s.x, 0, 0), L = 4.6, a = still ? .5 : m.t * .6 + .5;
        pen.fade(g, 0, 0, w, h, '#ebe6f8', '#faf8fe');
        pen.line(g, [V(-14, 0, 0), V(19, 0, 0)], '#8b97a2', small ? 1.4 : 2.2, [8, 6]);
        hoop3(g, V, 0, s.R, small ? 8 : 15, true);
        const Q = f => V(0, s.R * cos(f), s.R * sin(f)), d = hypot(s.R, s.x), T = f => V(s.x + s.R / d * L, s.x / d * L * cos(f), s.x / d * L * sin(f));
        for (let i = 0; i < 24; i++) { const f = i / 24 * TAU, t = T(f); pen.line(g, [P, t], 'rgba(217,100,12,.2)', small ? 1.2 : 2); }
        pen.line(g, Array.from({length: 49}, (_, i) => T(i / 48 * TAU)), 'rgba(217,100,12,.35)', small ? 1.2 : 2);
        hoop3(g, V, 0, s.R, small ? 8 : 15, false);
        for (let i = 0; i < 5; i++) { const f = (still ? .3 : m.t * .25) + i * TAU / 5, p = Q(f), q = Q(f + .1); head(g, p[0], p[1], atan2(q[1] - p[1], q[0] - p[0]), small ? 4.6 : 8.5, GO); }
        const tip = V(s.x + s.R / d * L, 0, 0), sum = V(s.x + 2 * s.R / d * L, 0, 0);
        [[a, MAG], [a + PI, '#b5488f']].forEach(([f, c]) => {
          const q = Q(f), t = T(f); pen.line(g, [q, P], c, small ? 1.6 : 2.6, [6, 5]);
          pen.line(g, Array.from({length: 7}, (_, i) => Q(f + (i - 3) * .028)), '#fff', small ? 11 : 20); pen.line(g, Array.from({length: 7}, (_, i) => Q(f + (i - 3) * .028)), c, small ? 8 : 15);
          pen.line(g, [t, tip], '#8b97a2', small ? 1.4 : 2.2, [4, 4]);
          pen.arrow(g, P[0], P[1], t[0], t[1], c, small ? 4 : 7);
        });
        pen.arrow(g, P[0], P[1], sum[0], sum[1], SUM, small ? 5 : 9);
        pen.dot(g, P[0], P[1], small ? 5 : 8, '#2f6f9f');
        pen.chip(g, '둘을 더하면 축 쪽', sum[0] + (small ? 8 : 30), sum[1] + (small ? 20 : 34), fs, {c: SUM, W: w});
        pen.chip(g, '센서', P[0] - (small ? 2 : 4), P[1] - (small ? 21 : 36), small ? 13 : 15, {c: '#2f6f9f', W: w});
        if (!small) pen.text(g, '기울어진 화살표 하나가 1 μT', w - 34, A.y0 + 22, 14, {al: 'right', c: C.soft});
        veil(g, m, h);
      } else if (ui.tri) {
        const W = w - A.x0, z = min(S.H / 15.4, W / 19), x0 = A.x0 + W * (small ? .14 : .17), cy = A.y0 + S.H * .52, P = [x0 + s.x * z, cy], T = [x0, cy - s.R * z], B = [x0, cy + s.R * z], d = hypot(s.R, s.x), L = 5.2 * z, ax = s.R / d * L, ay = s.x / d * L;
        pen.fade(g, 0, 0, w, h, '#ebe6f8', '#faf8fe');
        pen.line(g, [[x0 - 3 * z, cy], [w, cy]], '#8b97a2', small ? 1.4 : 2.2, [8, 6]);
        pen.area(g, [T, [x0, cy], P], 'rgba(31,127,76,.16)'); pen.area(g, [P, [P[0] + ax, cy], [P[0] + ax, cy - ay]], 'rgba(217,100,12,.2)');
        g.save(); g.beginPath(); g.ellipse(x0, cy, z * .9, s.R * z, 0, 0, 7); g.strokeStyle = 'rgba(138,79,34,.35)'; g.lineWidth = small ? 5 : 9; g.stroke(); g.restore();
        pen.line(g, [T, [x0, cy]], DIST, small ? 2.6 : 4.4); pen.line(g, [[x0, cy], P], POS, small ? 2.6 : 4.4); pen.line(g, [T, P], FAR, small ? 2.6 : 4.4);
        pen.line(g, [P, [P[0] + ax, cy]], KPC, small ? 3 : 5);
        const u = small ? 9 : 16, vx = (T[0] - P[0]) / d / z, vy = (T[1] - P[1]) / d / z; pen.line(g, [[P[0] + vx * u, P[1] + vy * u], [P[0] + vx * u - vy * u, P[1] + vy * u + vx * u], [P[0] - vy * u, P[1] + vx * u]], C.soft, small ? 1.4 : 2);
        pen.line(g, [[P[0] + ax, cy], [P[0] + ax, cy - ay]], '#8b97a2', small ? 1.6 : 2.6, [5, 4]);
        pen.arrow(g, P[0], P[1], P[0] + ax, cy - ay, MAG, small ? 4.5 : 8); pen.arrow(g, P[0], P[1], P[0] + ax, cy, KPC, small ? 4.5 : 8);
        cut(g, T[0], T[1], small ? 9 : 16, 1); cut(g, B[0], B[1], small ? 9 : 16, -1); pen.dot(g, P[0], P[1], small ? 5 : 9, '#2f6f9f');
        pen.chip(g, '6 cm', x0 - (small ? 8 : 16), cy - s.R * z * .45, fs, {al: 'right', c: DIST, W: w}); pen.chip(g, '8 cm', x0 + s.x * z * .45, cy + (small ? 15 : 26), fs, {c: POS, W: w}); pen.chip(g, '10 cm', x0 + s.x * z * .56, cy - s.R * z * .56 - (small ? 10 : 16), fs, {al: 'left', c: FAR, W: w});
        pen.chip(g, '1 μT', P[0] + ax * .45 - (small ? 8 : 14), cy - ay * .55, fs, {al: 'right', c: MAGT, W: w}); pen.chip(g, '0.6 μT', P[0] + ax * .5, cy + (small ? 15 : 26), fs, {c: KPC, W: w}); pen.chip(g, small ? '지워져요' : '맞은편 조각과 지워져요', P[0] + ax + (small ? 6 : 12), cy - ay * .5, small ? 13 : 15, {al: 'left', c: C.soft, W: w});
        veil(g, m, h);
      } else {
        const two = ui.two, T = track(g, m, two ? {a: -15, b: 15, rings: [-5, 5], top: S.H * .36} : {a: -7, b: 21, rings: [0], full: M.ring(I0, 4.5, 0), top: S.H * .36}), {X, cy, hk, k} = T;
        m.mem.T = T;
        if (two) {
          pen.span(g, X(-5), T.S.fl - (small ? 24 : 44), X(5), T.S.fl - (small ? 24 : 44), C.ink, small ? 1.6 : 2.6, small ? 4 : 6); pen.chip(g, '10 cm', X(0), T.S.fl - (small ? 24 : 44), small ? 13 : 15);
          if (ui.ok) pen.chip(g, '평평해요', X(0), cy - T.f(0) * hk - (small ? 15 : 26), fs, {c: SUM});
        } else {
          pen.line(g, [[X(0), cy], [X(s.x), cy]], POS, small ? 2.4 : 4); pen.line(g, [[X(0), cy], [X(0), cy - s.R * T.z]], DIST, small ? 2.4 : 4); if (s.x) pen.line(g, [[X(0), cy - s.R * T.z], [X(s.x), cy]], FAR, small ? 1.6 : 2.6, [6, 5]);
          const y = cy - T.f(s.x) * hk; pen.line(g, [[X(s.x), cy], [X(s.x), y]], SUM, small ? 2 : 3); probe(g, X(s.x), cy, T.S.fl - 8 * k, small ? .55 : 1); pen.dot(g, X(s.x), y, small ? 4.5 : 8, SUM);
          pen.chip(g, `${trim(RT(s))} μT`, X(s.x) + (small ? 6 : 12), y - (small ? 12 : 18), fs, {al: 'left', c: SUM, W: T.S.gx - 4});
          if (s.x > 2) pen.chip(g, `${num(s.x)} cm`, X(s.x / 2), cy + (small ? 14 : 24), small ? 13 : 15, {c: POS});
          pen.chip(g, `${num(s.R)} cm`, X(0) - (small ? 11 : 24), cy - s.R * T.z * .5, small ? 13 : 15, {al: 'right', c: DIST});
        }
        veil(g, m, h);
        if (two) chain(g, m, S.gx, S.gw, [['반지름', `${num(s.R)} cm`, DIST], [small ? '가운데' : '한가운데', `${num(M.pair(I0, s.R, 10, 0))} μT`, SUM], [small ? '3 cm 옆' : '3 cm 옆으로 가면', `${num(M.pair(I0, s.R, 10, 3))} μT`, SUM]]);
        else chain(g, m, S.gx, S.gw, [['조각 하나', `${trim(RB(s), 2)} μT`, MAGT], ['남는 몫', `× ${trim(KP(s), 2)}`, KPC], ['조각의 수', `× ${trim(M.around(s.R))}`, CUD], ['모두', `${trim(RT(s))} μT`, SUM]]);
      }
      for (const q of loopPart.knobs(m)) pen.knob(g, q.x, q.y, q.id === 'x' ? POS : DIST, q.id === 'x' ? 'x' : ui.front ? -.7 : 'y', m.hot === q.id || m.hold === q.id, small ? 11 : 14);
    },
  };
  Flow.add('G2-07', {parts: [straight, loopPart]});
})();
