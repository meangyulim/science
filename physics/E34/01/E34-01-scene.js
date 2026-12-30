/* E34-01 불확정성과 원자모형: 전자의 위치를 좁히면 속력이 퍼진다. 그래서 원자 속 전자는 궤도가 아니라 구름으로 그린다.
   위치의 폭은 ±Δx 로 그린다. 계산은 E34-01-model.js (퍼짐은 원리가 허락하는 가장 작은 값, 원자의 크기는 어림셈) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.E34_01;
  const {min, max, abs, round, floor, PI, sin, cos, exp, hypot} = Math;
  const POS = C.blue, MOM = C.orange, MOMT = C.orangeT, WID = C.plum, CLOCK = '#7b5a2e', GREY = '#77838f', NUC = '#d2402f';
  const ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
  const Z = M.bells(400), PTS = M.finds(1000, 67);

  /* ── 바탕과 도구 ── */
  const room = (g, w, h, m) => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, '#f3f1fb', '#fdfcff');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 10, 0); s.addColorStop(0, 'rgba(253,252,255,1)'); s.addColorStop(1, 'rgba(253,252,255,0)'); g.fillStyle = '#fdfcff'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 80, h); }
  };
  const area = m => { const {A, w, h, small} = m; return {x0: A.x0 + (small ? 6 : 16), x1: w - (small ? 6 : 26), y0: A.y0 + (small ? 0 : 10), y1: h - (small ? 6 : 18)}; };
  const card = (g, x, y, w, h, c = '#fff') => { g.save(); g.shadowColor = 'rgba(60,40,110,.13)'; g.shadowBlur = 10; g.shadowOffsetY = 2; pen.box(g, x, y, w, h, 12, c); g.restore(); };
  const elec = (g, x, y, r, a = 1) => { pen.ball(g, x, y, r, POS, a); if (r > 5) { g.save(); g.globalAlpha = a; pen.text(g, '−', x, y + .5, r * 1.7, {halo: 0, c: '#fff', w: 700}); g.restore(); } };
  const nucleus = (g, x, y, r) => { pen.ball(g, x, y, r, NUC); if (r > 5) pen.text(g, '+', x, y + .5, r * 1.7, {halo: 0, c: '#fff', w: 700}); };
  const soft = (g, x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const s = g.createRadialGradient(0, 0, 0, 0, 0, 1); s.addColorStop(0, `rgba(35,96,196,${a})`); s.addColorStop(.55, `rgba(35,96,196,${a * .55})`); s.addColorStop(1, 'rgba(35,96,196,0)'); g.fillStyle = s; g.fillRect(-1, -1, 2, 2); g.restore(); };

  /* ── 1-1. 넓은 상자와 좁은 상자. 여섯 번 찾아 본 자리와 속력 ── */
  const boxes = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = (x1 - x0) / 2, N = small ? 5 : 6, z = W * (small ? .7 : .62) / 1, top = y0 + (small ? 26 : 54), bot = y1 - (small ? 20 : 34), r = small ? 6 : 10;
    [.5, .1].forEach((dx, i) => {
      const cx = x0 + W * (i + .5), hw = dx * z, wall = small ? 5 : 9, k = W * (small ? .2 : .22) / M.dv(.1), T = 5.2, turn = still ? 0 : floor(m.t / T), t = still ? 99 : m.t % T;
      pen.box(g, cx - hw - r - wall, top, wall, bot - top, 3, '#8d7cc9'); pen.box(g, cx + hw + r, top, wall, bot - top, 3, '#8d7cc9');
      pen.box(g, cx - hw - r - wall, bot, (hw + r + wall) * 2, wall, 3, '#8d7cc9');
      g.fillStyle = 'rgba(141,124,201,.1)'; g.fillRect(cx - hw - r, top, (hw + r) * 2, bot - top);
      soft(g, cx, (top + bot) / 2, hw + r * 1.6, (bot - top) * .62, .3);
      for (let n = 0; n < N; n++) {
        const on = clamp((t - n * .45) / .3, 0, 1); if (!on) continue;
        const q = Z[(turn * N + n) * 2 + i], y = mix(top + r * 1.6, bot - r * 1.6, n / (N - 1)), x = cx + clamp(q[0] * .55, -1, 1) * hw, v = [1.5, -.8, 1.15, -1.7, .7, -1.25][(n + turn * 2 + i) % 6] * M.dv(dx) * k;
        if (open && abs(v) > 3) pen.arrow(g, x, y, x + v * on + Math.sign(v) * r, y, MOM, small ? 2.6 : 4.4);
        elec(g, x, y, r, on);
      }
      pen.chip(g, `${small ? '' : '폭 '}±${trim(dx, 1)} nm`, cx, top - (small ? 13 : 24), fs, {c: POS, W: w});
      const nm = i ? '좁은 상자' : '넓은 상자', sp = `속력 ±${num(M.dv(dx))} km/s`;
      pen.text(g, open ? (small ? sp : `${nm}, ${sp}`) : nm, cx, bot + (small ? 13 : 24), small ? 13 : 16, {halo: 0, w: 600, c: open ? MOMT : C.ink});
      if (!open && i) pen.text(g, '?', cx + hw + W * .24, (top + bot) / 2, small ? 34 : 60, {halo: 0, c: MOMT, w: 600});
    });
  };

  /* ── 1-2. 파장을 섞어 물결 묶음 만들기 ── */
  const waves = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), R = [[1, 0, '파장 하나', '어디에나 있어요'], [3, .07, '비슷한 파장 셋', '이쯤에 있어요'], [7, .3, '온갖 파장', '바로 여기 있어요']], H = (y1 - y0) / 3, lw = (x1 - x0) * (small ? .3 : .28), k0 = 2 * PI / (small ? 15 : 30), t = still ? 0 : m.t * 1.6;
    R.forEach(([n, wide, a, b], i) => {
      const y = y0 + H * i, on = still ? 1 : clamp(m.t * 1.1 - i * .9, 0, 1); if (!on) return;
      g.save(); g.globalAlpha = on;
      card(g, x0, y + 2, lw, H - (small ? 7 : 14)); card(g, x0 + lw + (small ? 20 : 44), y + 2, x1 - x0 - lw - (small ? 20 : 44), H - (small ? 7 : 14));
      const bx = x0 + lw + (small ? 20 : 44), bw = x1 - bx, cy = y + (H - (small ? 7 : 14)) / 2 + (small ? 8 : 12), top = y + (small ? 22 : 34), hh = H - (small ? 34 : 56);
      for (let j = 0; j < n; j++) {
        const d = n > 1 ? wide * (j / (n - 1) * 2 - 1) : 0, k = k0 * (1 + d * 1.5), Y = top + hh * (n > 1 ? j / (n - 1) : .5), amp = (n > 1 ? min(hh / n * .55, small ? 4 : 7) : small ? 7 : 13) * (n > 3 ? .8 + .5 * (1 - abs(j - 3) / 3) : 1), p = [];
        for (let u = 0; u <= lw - (small ? 12 : 24); u += 2) p.push([x0 + (small ? 6 : 12) + u, Y - amp * cos(k * (u - lw / 2) - t)]);
        pen.line(g, p, `hsl(${mix(28, 18, n > 1 ? j / (n - 1) : .5)},${n > 1 ? mix(55, 88, j / (n - 1)) : 80}%,${n > 1 ? mix(66, 44, j / (n - 1)) : 50}%)`, small ? 1.4 : 2.2);
      }
      const sg = i === 0 ? 1e9 : i === 1 ? bw * .2 : bw * .055, A = (H - (small ? 38 : 70)) / 2, p = [], e1 = [], e2 = [];
      for (let u = 0; u <= bw - (small ? 12 : 28); u += 1.5) { const X = bx + (small ? 6 : 14) + u, q = X - (bx + bw / 2), e = A * exp(-q * q / 2 / sg / sg); p.push([X, cy - e * cos(k0 * q - t)]); e1.push([X, cy - e]); e2.unshift([X, cy + e]); }
      pen.area(g, [...e1, ...e2], 'rgba(35,96,196,.11)'); pen.line(g, p, POS, small ? 1.8 : 3);
      pen.text(g, a, x0 + lw / 2, y + (small ? 12 : 19), small ? 13 : 15, {halo: 0, w: 600, c: MOMT}); pen.text(g, b, bx + bw / 2, y + (small ? 12 : 19), small ? 13 : 15, {halo: 0, w: 600, c: POS});
      pen.arrow(g, x0 + lw + (small ? 4 : 10), cy, bx - (small ? 4 : 10), cy, GREY, small ? 2.4 : 4);
      g.restore();
    });
  };

  /* ── 1-3. 풍선: 가로는 위치, 세로는 운동량 ── */
  const bgeo = m => { const {small} = m, {x0, x1, y0, y1} = area(m), cx = (x0 + x1) / 2 + (small ? 6 : 10), cy = (y0 + y1) / 2 - (small ? 3 : 4); return {x0, x1, y0, y1, cx, cy, sx: ((x1 - x0) / 2 - (small ? 34 : 74)) / 1.02, sy: ((y1 - y0) / 2 - (small ? 13 : 20)) / 5.5}; };
  const skin = (g, x, y, a, b) => {
    g.save(); g.shadowColor = 'rgba(90,50,130,.25)'; g.shadowBlur = 12; g.shadowOffsetY = 4;
    g.beginPath(); g.ellipse(x, y, max(1, a), max(1, b), 0, 0, 7); const s = g.createRadialGradient(x - a * .35, y - b * .4, min(a, b) * .1, x, y, max(a, b) * 1.05); s.addColorStop(0, '#efd9f3'); s.addColorStop(.5, '#cf9bd6'); s.addColorStop(1, '#a95fb2'); g.fillStyle = s; g.fill(); g.restore();
    g.beginPath(); g.ellipse(x - a * .34, y - b * .4, a * .22, b * .16, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.65)'; g.fill();
  };
  const balloon = (g, w, h, m, o = {}) => {
    const {s, b, small, fs} = m, G = bgeo(m), {cx, cy, sx, sy, x0, x1, y0, y1} = G, wob = still ? 1 : 1 + .015 * sin(m.t * 3), a = s.x * sx, q = M.dp(s.x) * sy;
    pen.line(g, [[x0 + (small ? 2 : 6), cy], [x1 - (small ? 2 : 6), cy]], '#b8c1cc', small ? 1.6 : 2.2); pen.line(g, [[cx, y0 + 2], [cx, y1 - 2]], '#b8c1cc', small ? 1.6 : 2.2);
    pen.text(g, '위치', x1 - (small ? 2 : 8), cy + (small ? 13 : 20), small ? 13 : 16, {al: 'right', c: POS, w: 600}); pen.text(g, '운동량', cx + (small ? 7 : 12), y1 - (small ? 7 : 10), small ? 13 : 16, {al: 'left', c: MOMT, w: 600});
    if (abs(b.x - s.x) > .01) { g.beginPath(); g.ellipse(cx, cy, b.x * sx, M.dp(b.x) * sy, 0, 0, 7); g.strokeStyle = GREY; g.lineWidth = small ? 1.6 : 2.4; g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]); }
    skin(g, cx, cy, a * wob, q / wob);
    /* 양옆에서 누르는 판 */
    const pw = small ? 7 : 13, ph = small ? 46 : 92;
    for (const d of [-1, 1]) {
      const X = cx + d * (a * wob + 1) + (d < 0 ? -pw : 0);
      pen.box(g, X, cy - ph / 2, pw, ph, 4, '#5b6a78');
      if (s.x < b.x - .01 || o.push) pen.arrow(g, X + pw / 2 + d * (small ? 40 : 84), cy - ph * .3, X + pw / 2 + d * (small ? 11 : 18), cy - ph * .3, '#5b6a78', small ? 3 : 5);
    }
    pen.chip(g, `±${trim(s.x, 2)} nm`, cx - a - (small ? 12 : 24), cy + (small ? 16 : 32), fs, {al: 'right', c: POS, W: w});
    if (o.hide) pen.text(g, '?', cx, cy + 1, small ? 30 : 54, {halo: 6, hc: 'rgba(150,80,160,.8)', c: '#fff', w: 600});
    else pen.chip(g, `±${num(M.dp(s.x), 1)}`, cx + max(small ? 8 : 16, min(a, small ? 46 : 90)), cy - max(q * .78, small ? 20 : 34), fs, {al: 'left', c: MOMT, W: w});
    if (o.knob) pen.knob(g, cx + a + (small ? 4 : 7), cy, POS, 'x', m.hot || m.hold, small ? 12 : 15);
  };

  /* ── 1-4. 전자와 야구공 ── */
  const versus = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), gap = small ? 6 : 16, W = (x1 - x0 - gap) / 2, H = y1 - y0;
    [0, 1].forEach(i => {
      const x = x0 + (W + gap) * i, cx = x + W / 2, cy = y0 + H * (small ? .42 : .42), px = small ? 13 : 16;
      card(g, x, y0, W, H, i ? '#fffdf8' : '#fafbff');
      pen.text(g, i ? '야구공' : '전자', cx, y0 + (small ? 14 : 26), small ? 14 : 18, {halo: 0, w: 600});
      if (i) {
        const r = small ? 28 : 62; pen.ball(g, cx, cy, r, '#f3ece0'); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = '#cfc2ac'; g.lineWidth = 1.6; g.setLineDash([]); g.stroke();
        for (const d of [-1, 1]) { g.beginPath(); g.arc(cx + d * r * 1.35, cy, r * .95, d > 0 ? PI * .76 : -PI * .24, d > 0 ? PI * 1.24 : PI * .24); g.strokeStyle = '#c8402f'; g.lineWidth = small ? 1.6 : 2.6; g.stroke(); for (let k = -2; k <= 2; k++) { const a = (d > 0 ? PI : 0) + k * .19, X = cx + d * r * 1.35 + cos(a) * r * .95, Y = cy + sin(a) * r * .95; pen.line(g, [[X - r * .09, Y - r * .06], [X + r * .09, Y + r * .06]], '#c8402f', small ? 1.2 : 2); } }
      } else {
        const T = 1.5, u = still ? .5 : m.t % T / T, n = floor(m.t / T), d = n % 2 ? -1 : 1, X = cx + d * (u - .5) * W * .86;
        for (let k = 10; k > 0; k--) pen.dot(g, X - d * k * (small ? 5 : 11), cy, (small ? 7 : 12) * (1 - k / 12), `rgba(35,96,196,${.24 * (1 - k / 11)})`);
        pen.arrow(g, X, cy, X + d * (small ? 34 : 76), cy, MOM, small ? 3 : 5); elec(g, X, cy, small ? 8 : 14);
      }
      const L = i ? (small ? ['우주의 나이만큼', '기다려도', '0.0016 mm'] : ['우주의 나이만큼 기다려도', '0.0016 mm밖에 안 어긋나요']) : small ? ['1초에', '580 km를 갈', '만큼 퍼져요'] : ['1초에 580 km를 갈 만큼', '속력이 퍼져요'], y = y0 + H * (small ? .71 : .75);
      L.forEach((t, k) => pen.text(g, t, cx, y + k * (small ? 17 : 25), px, {halo: 0, c: i ? '#7a5a22' : MOMT, w: 600}));
    });
    pen.chip(g, '둘 다 ±0.1 nm', (x0 + x1) / 2, y0 + (small ? 34 : 62), fs, {c: POS, W: w});
  };

  /* ── 1-5. 놓아 주기: 흩어지는 전자들 ── */
  const fgeo = (m, n) => { const {small} = m, {x0, x1, y0, y1} = area(m), H = (y1 - y0 - (small ? 18 : 30)) / n; return {x0, x1, y0, H, yb: y0 + H * n, cx: (x0 + x1) / 2, z: (x1 - x0) / 2 / 2.05}; };
  const clock = m => { const T = 6.4, t = m.t % T; return still ? 1 : m.hold || m.ui.wait === 1 ? 0 : m.ui.goal && m.ui.wait === 0 ? ease(clamp(m.t / 2, 0, 1)) : ease(clamp((t - .9) / 2.2, 0, 1)); };
  const release = (g, w, h, m, rows, goal) => {
    const {small, fs} = m, G = fgeo(m, rows.length), {cx, z, H} = G, k = clock(m), px = small ? 13 : 15;
    rows.forEach(([dx, t, c, name], i) => {
      const y = G.y0 + H * i, yb = y + H - (small ? 5 : 10), top = y + (small ? 4 : 8), now = t * k, W = M.later(dx, now), v = M.dv(dx) * 1e-3, col = i && rows.length > 1 && name === '처음' ? GREY : c, hh = yb - top;
      card(g, G.x0, top - 2, G.x1 - G.x0, hh + 4);
      g.save(); g.beginPath(); g.roundRect(G.x0, top - 2, G.x1 - G.x0, hh + 4, 12); g.clip();
      g.fillStyle = 'rgba(141,124,201,.13)'; g.fillRect(cx - dx * z, top - 2, 2 * dx * z, hh + 4);
      for (const d of [-1, 1]) pen.line(g, [[cx + d * dx * z, top], [cx + d * dx * z, yb]], '#8d7cc9', k > .02 ? 1.6 : small ? 3 : 5, k > .02 ? [5, 5] : null);
      /* 종 모양: 넓이는 그대로라 퍼지면 낮아진다 */
      const A = hh * .62 * min(1, .32 / W + .06), P = []; for (let u = G.x0; u <= G.x1; u += 3) P.push([u, yb - 2 - A * exp(-(((u - cx) / z / W) ** 2) / 2)]);
      pen.area(g, [...P, [G.x1, yb], [G.x0, yb]], name === '처음' ? 'rgba(119,131,143,.16)' : 'rgba(160,58,148,.14)'); pen.line(g, P, col, small ? 1.8 : 3);
      const N = small ? 70 : 120; for (let n = 0; n < N; n++) { const [a, b] = Z[n + 130 * i], X = cx + (a * dx + b * v * now) * z, Y = yb - 6 - ((n * .618) % 1) * (hh * (small ? .5 : .62)); pen.dot(g, X, Y, small ? 2 : 3.4, name === '처음' ? 'rgba(119,131,143,.7)' : 'rgba(35,96,196,.62)'); }
      g.restore();
      const ys = top + (small ? 15 : 28);
      pen.span(g, cx - W * z, ys, cx + W * z, ys, col, small ? 2.2 : 3.4, small ? 4 : 7);
      const lab = `±${num(W, 2)} nm`, room = W * z * 2 > pen.wide(g, lab, fs) + 40;
      pen.chip(g, lab, room ? cx : cx + W * z + (small ? 8 : 14), ys + (room ? (small ? 14 : 24) : 0), fs, {al: room ? 'center' : 'left', c: col, W: w});
      if (name) pen.text(g, name, G.x0 + (small ? 8 : 16), top + (small ? 13 : 22), px, {al: 'left', halo: 4, w: 600, c: col});
    });
    if (goal) for (const d of [-1, 1]) { const X = cx + d * goal * z; pen.line(g, [[X, G.y0 + 4], [X, G.yb - 4]], C.green, small ? 2.4 : 3.6, [7, 5]); }
    if (goal) pen.chip(g, `±${goal} nm 안쪽`, cx + goal * z + (small ? 8 : 14), G.yb - (small ? 20 : 34), small ? 13 : 15, {al: 'left', c: C.green, W: w});
    const y = G.yb + (small ? 9 : 14);
    pen.text(g, `놓은 지 ${num(rows[0][1] * k, 1)} fs`, cx, y, small ? 13 : 16, {halo: 0, w: 600, c: CLOCK});
    if (!small) pen.text(g, '1 fs는 1000조분의 1초', G.x1, y, 14, {al: 'right', halo: 0, c: C.soft});
  };

  const X1 = {
    k: '좁히기', nick: '전자를 좁은 곳에 가두기', s: {x: .1, t: 1}, b: {x: .5, t: 1}, act: 'x', cols: '1.05fr 1.05fr 1fr 1.1fr',
    n: {
      x: {i: 1, at: [0, 0], n: '위치의 폭 Δx', u: 'nm', min: .1, max: 1, step: .05, x0: .05, d: 2, fmt: v => `±${trim(v, 2)}`, c: POS},
      t: {i: 1, at: [0, 1], n: '놓아둔 시간', u: 'fs', min: 0, max: 2, step: .25, x0: 0, d: 2, fmt: v => trim(v, 2), c: CLOCK},
      p: {at: [1, 0], n: '운동량의 퍼짐 Δp', un: () => '×10⁻²⁵ kg·m/s', d: 1, fmt: v => `±${num(v, 1)}`, c: MOM, t: MOMT, f: s => M.dp(s.x), e: s => `h ÷ (4π × ${tint(POS, trim(s.x, 2) + ' nm')})`, lo: () => 0, hi: () => 6},
      v: {at: [2, 0], n: '속력의 퍼짐', u: 'km/s', fmt: v => `±${num(v)}`, c: '#b3372c', f: s => M.dv(s.x), e: s => `${tint(MOMT, num(M.dp(s.x), 1) + '×10⁻²⁵')} ÷ 전자의 질량`, lo: () => 0, hi: () => 660},
      W: {at: [3, .5], n: '전자가 퍼진 폭', u: 'nm', d: 2, fmt: v => `±${num(v, 2)}`, c: WID, f: s => M.later(s.x, s.t), lo: () => 0, hi: () => 1.25},
    },
    l: [['x', 'p', '좁힐수록 넓게'], ['p', 'v', '가벼울수록 크게'], ['v', 'W', '속력이 제각각'], ['t', 'W', '오래 둘수록']],
    steps: [
      {
        k: '예상', h: '전자를 더 좁은 곳에 가두면<br>얌전해질까요?', p: '똑같이 준비한 전자를 여러 번 찾아서 자리를 찍었어요. 이번에는 속력도 함께 잴 거예요. 1 nm는 10억분의 1 m예요.',
        s: {x: .1, t: 1}, show: [], lit: [], fix: 1, ui: {box: 1}, ask: ['더 얌전해진다', '그대로이다', '더 세게 날뛴다'],
        a: {h: '좁게 가둘수록<br>더 세게 날뛰어요', show: [], ui: {box: 2}, p: ['꽉 잡으면 멈출 것 같지요. 그런데 잴 때마다 속력이 훨씬 크고 제각각이에요.', '상자만 좁혔는데 속력은 5배나 넓게 퍼졌어요.', '맞아요. 상자를 5분의 1로 좁히니 속력은 5배 넓게 퍼졌어요.']},
        go: '왜 그럴까요?',
      },
      {
        k: '물결', h: '여러 파장을 섞어야<br>한곳에 모여요', p: '전자는 물결의 성질이 있어요. 파장이 하나면 물결이 끝없이 이어져 어디 있는지 알 수 없어요. 여러 파장을 겹치면 서로 지워지고 한곳에만 남아요.',
        s: {x: .1, t: 1}, show: [], lit: [], fix: 1, ui: {waves: 1},
      },
      {
        k: '풍선', h: '위치를 누르면<br>운동량이 부풀어요', p: '파장이 여러 가지면 운동량도 여러 가지예요. 풍선을 누른 것처럼 한쪽이 줄면 다른 쪽이 늘어요. 이것이 <b>불확정성 원리</b>예요. <b>Δx · Δp ≥ h/4π</b>',
        s: {x: .2, t: 1}, b: {x: .6, t: 1}, show: ['p'], lit: ['x', 'p'], fix: 1, ui: {bal: 1},
      },
      {
        k: '속력', h: '가벼운 전자라서<br>티가 크게 나요', p: '운동량을 질량으로 나누면 속력이에요. 야구공도 똑같이 퍼지지만 전자보다 10²⁹배 넘게 무거워서 우리가 알아챌 수 없어요.',
        s: {x: .1, t: 1}, b: {x: .1, t: 1}, show: ['p', 'v'], lit: ['p', 'v'], fix: 1, ui: {ball: 1},
      },
      {
        k: '흩어짐', h: '놓아 주면 좁게 가둔 쪽이<br>더 넓게 흩어져요', p: '점 하나가 전자를 한 번 찾은 자리예요. 1 fs만 지나도 차례가 뒤집혀요. ±0.1 nm에 있던 전자가 ±0.5 nm에 있던 전자보다 더 퍼져 있어요.',
        s: {x: .1, t: 1}, b: {x: .5, t: 1}, fix: 1, ui: {fly: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `±${trim(s.x, 2)} nm에 가두면<br>${trim(s.t, 2)} fs 뒤에는 ±${num(M.later(s.x, s.t), 2)} nm예요`, p: '보라색 벽을 끌어 가두는 폭을 바꿔 보세요. 가장 덜 퍼지는 폭도 찾아보세요. <b>Δx · Δp ≥ h/4π</b>',
        s: {x: .2, t: 1}, b: {x: .5, t: 1}, ui: {fly: 1, grip: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '위치의 폭을 절반으로 줄이면<br>운동량의 퍼짐은?', p: '회색 점선이 ±0.4 nm일 때의 풍선이에요. 양옆에서 ±0.2 nm까지 눌렀어요.',
            s: {x: .2, t: 1}, b: {x: .4, t: 1}, show: [], lit: ['x', 'p'], fix: 1, ui: {bal: 1, hide: 1}, after: {hide: 0}, ask: ['절반이 된다', '그대로이다', '2배가 된다'], ok: 2,
            yes: '맞았어요. 2배가 돼요', yp: '두 폭을 곱한 값이 h/4π보다 작아질 수 없어요. 하나가 절반이면 다른 하나는 적어도 2배예요.',
            why: ['풍선 양옆을 누르면 위아래는 어떻게 될까요?', '그러면 두 폭을 곱한 값이 절반으로 줄어요. 더 줄일 수 없는 값이었지요.', ''],
          },
          {
            h: '아주 좋은 현미경이 나오면<br>둘 다 정확히 알 수 있을까요?', p: '위치와 운동량을 한꺼번에 정확히 재고 싶어요.',
            s: {x: .1, t: 1}, b: {x: .6, t: 1}, show: ['p'], lit: ['x', 'p'], fix: 1, ui: {bal: 1}, ask: ['기계가 좋아지면 알 수 있다', '아무리 좋아져도 알 수 없다', '전자를 세워 두면 알 수 있다'], ok: 1,
            yes: '맞았어요.<br>자연이 원래 그래요', yp: '재는 솜씨가 모자라서가 아니에요. 물결의 성질을 가진 전자에게는 정확한 위치와 정확한 운동량이 함께 있지 않아요.',
            why: ['눈금이 아니라 물결의 성질에서 나온 한계예요. 한곳에 모으려면 여러 파장이 필요했지요.', '', '속력이 정확히 0이면 운동량을 정확히 아는 거예요. 그때 위치는 어떻게 될까요?'],
          },
          {
            h: '1 fs 뒤에도 전자가<br>초록 선 안에 있게 하세요', p: '처음에 가두는 폭을 정하고 놓아 보세요. 1 fs 뒤의 폭이 ±0.4 nm보다 좁아야 해요.',
            s: {x: .6, t: 1}, b: {x: .6, t: 1}, show: ['p'], fix: ['t'], ui: {fly: 1, grip: 1, goal: .4, wait: 1}, btn: '놓아 보기', throw: () => 2.4, after: {wait: 0},
            ok: ({s}) => M.later(s.x, 1) < .4, yes: '맞았어요.<br>너무 좁지도 넓지도 않아요', yp: ({s}) => `±${trim(s.x, 2)} nm에 가두면 1 fs 뒤에 ±${num(M.later(s.x, 1), 2)} nm예요. 더 좁히면 속력이 크게 퍼지고, 더 넓히면 처음부터 넓어요.`,
            no: ({s}) => (s.x < .25 ? `±${num(M.later(s.x, 1), 2)} nm로 흩어졌어요. 너무 좁게 가둬서 속력이 크게 퍼졌어요.` : `±${num(M.later(s.x, 1), 2)} nm예요. 처음 폭이 이미 넓어요.`),
          },
        ],
      },
    ],
    touch(m) { m.t = m.ui.goal ? 0 : .5; if (m.ui.goal) m.ui.wait = 1; },
    knobs(m) {
      if (!m.ui.grip) return [];
      const G = fgeo(m, m.ui.goal ? 1 : 2);
      return [{id: 'x', x: G.cx + m.s.x * G.z, y: G.y0 + G.H * .74, r: 34}];
    },
    pull(m, id, x) { const G = fgeo(m, m.ui.goal ? 1 : 2); m.set({x: clamp(round((x - G.cx) / G.z * 20) / 20, .1, 1)}, 'x'); if (m.ui.goal) m.ui.wait = 1; },
    drop(m) { m.t = m.ui.goal ? 0 : .5; },
    draw(g, w, h, m) {
      const {s, b, ui, small} = m;
      room(g, w, h, m);
      if (ui.box) return boxes(g, w, h, m, ui.box > 1);
      if (ui.waves) return waves(g, w, h, m);
      if (ui.ball) return versus(g, w, h, m);
      if (ui.bal) return balloon(g, w, h, m, {hide: ui.hide, push: 1});
      release(g, w, h, m, ui.goal ? [[s.x, s.t, WID, '']] : [[s.x, s.t, WID, `±${trim(s.x, 2)} nm에서`], [b.x, s.t, GREY, ui.grip ? '처음' : `±${trim(b.x, 2)} nm에서`]], ui.goal);
      for (const k of X1.knobs(m)) pen.knob(g, k.x, k.y, '#6350b4', 'x', m.hot || m.hold, small ? 11 : 14);
    },
  };

  /* ── 2. 원자 ── */
  const R0 = M.A0;
  /* 원자 하나: 둘레 R 픽셀이 lim nm */
  const cloud = (g, x, y, R, n, o = {}) => {
    const lim = o.lim || .2, z = R / lim, q = o.r || 1;
    if (o.ring) { g.beginPath(); g.arc(x, y, R0 * z, 0, 7); g.strokeStyle = o.ring; g.lineWidth = o.lw || 2; g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]); }
    for (let i = 0; i < n; i++) { const p = PTS[i], X = p.x * q * z, Y = p.y * q * z; if (hypot(X, Y) < R) pen.dot(g, x + X, y + Y, o.d || 2, o.c || 'rgba(35,96,196,.42)'); }
    nucleus(g, x, y, o.nr || 5);
  };
  const orbit = (g, x, y, R, m, o = {}) => {
    const z = R / (o.lim || .2), r = R0 * z, a = still ? -.7 : m.t * 1.5 - .7, X = x + cos(a) * r, Y = y + sin(a) * r, small = m.small;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = '#8d7cc9'; g.lineWidth = small ? 2.2 : 3.6; g.setLineDash([]); g.stroke();
    nucleus(g, x, y, o.nr || 5);
    if (o.v) pen.arrow(g, X, Y, X - sin(a) * o.v, Y + cos(a) * o.v, MOM, small ? 3 : 5);
    elec(g, X, Y, small ? 6 : 10);
    return {r};
  };
  /* 거리마다 몇 번 찾았는지 */
  const hist = (g, x, y, w, h, n, m, o = {}) => {
    const {small} = m, px = small ? 13 : 14, B = 20, lim = .2, cnt = Array(B).fill(0); for (let i = 0; i < n; i++) { const k = floor(PTS[i].r / lim * B); if (k < B) cnt[k]++; }
    const x0 = x + (small ? 8 : 16), x1 = x + w - (small ? 10 : 18), yb = y + h - (small ? 34 : 50), top = y + (small ? 26 : 44), X = r => x0 + (x1 - x0) * r / lim, k = (yb - top) / max(4, n * .118, ...cnt);
    card(g, x, y, w, h);
    pen.text(g, '찾은 횟수', x + (small ? 8 : 16), y + (small ? 13 : 22), px, {al: 'left', halo: 0, w: 600, c: POS});
    cnt.forEach((c, i) => pen.box(g, X(i * lim / B) + 1, yb - min(c * k, yb - top + 8), (x1 - x0) / B - (small ? 1.4 : 2.4), min(c * k, yb - top + 8), 2, i === 5 || i === 4 ? '#5b8ce0' : '#b4caef'));
    if (n > 300) { const P = []; for (let r = 0; r <= lim; r += .002) P.push([X(r), yb - M.often(r) * (yb - top) * .87]); pen.line(g, P, WID, small ? 2 : 3); }
    pen.line(g, [[x0, yb], [x1, yb]], '#8b97a2', 1.8);
    pen.line(g, [[X(R0), top - 4], [X(R0), yb + 5]], '#6350b4', small ? 1.8 : 2.4, [5, 4]);
    pen.text(g, `${num(R0, 3)}${small ? '' : ' nm'}`, X(R0), yb + (small ? 13 : 17), px, {halo: 0, w: 600, c: '#6350b4'});
    pen.text(g, small ? '0.2 nm' : '0.2 nm', x1, yb + (small ? 13 : 17), px, {al: 'right', halo: 0, c: C.soft});
    pen.text(g, '원자핵까지의 거리', small ? (x0 + x1) / 2 : x1, yb + (small ? 27 : 37), px, {al: small ? 'center' : 'right', halo: 0, c: C.soft});
  };
  const shot = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, wide = W > H * 1.35, S = wide ? min(H, W * .5) : W, lw = open ? S : min(W, H * 1.6), xl = open ? x0 : (x0 + x1 - lw) / 2, cx = xl + lw / 2, cy = y0 + H / 2, R = min(lw, H) / 2 - 4;
    const q = still || m.ui.shot > 2 ? 1000 : open ? min(1000, round(10 ** clamp((m.t - .4) * .62, 0, 3))) : 0;
    card(g, xl, y0, lw, H); g.save(); g.beginPath(); g.roundRect(xl, y0, lw, H, 12); g.clip();
    if (open) cloud(g, cx, cy, R, q, {d: q < 30 ? (small ? 3.4 : 5) : small ? 1.7 : 2.7, c: q < 30 ? 'rgba(35,96,196,.85)' : 'rgba(35,96,196,.45)', nr: small ? 5 : 8});
    else { nucleus(g, cx, cy, small ? 7 : 12); const a = still ? 0 : m.t * .6; for (const [r, e] of [[.6, 0], [.75, 2], [.88, 4]]) pen.text(g, '?', cx + cos(a + e) * R * r * 1.4, cy + sin(a + e) * R * r, small ? 24 : 42, {halo: 0, c: 'rgba(35,96,196,.55)', w: 600}); }
    g.restore();
    if (open) { pen.chip(g, `${num(q)}번째`, xl + (small ? 5 : 14), y0 + (small ? 15 : 28), fs, {al: 'left', c: POS, W: w}); hist(g, x0 + S + (small ? 6 : 14), y0, W - S - (small ? 6 : 14), H, q, m); }
    else pen.text(g, '원자핵', cx, cy + (small ? 20 : 34), small ? 13 : 16, {w: 600, c: NUC});
  };
  /* 보어의 궤도: 위치와 운동량을 둘 다 정확히 아는 셈 */
  const bohr = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, S = min(H * 1.1, W * .52), cx = x0 + S / 2, cy = y0 + H / 2, R = min(S, H) / 2 - (small ? 14 : 40);
    card(g, x0, y0, S, H);
    const {r} = orbit(g, cx, cy, R, m, {lim: .06, nr: small ? 7 : 11, v: small ? 38 : 76});
    pen.span(g, cx, cy + (small ? 0 : 0), cx - r, cy, '#6350b4', small ? 2 : 3, small ? 4 : 6); pen.chip(g, '0.053 nm', cx - r / 2, cy + (small ? 15 : 24), small ? 13 : 16, {c: '#6350b4', W: w});
    const bx = x0 + S + (small ? 6 : 16), bw = x1 - bx, by = y0 + H * (small ? .55 : .52), bcx = bx + bw / 2; card(g, bx, y0, bw, H);
    [['거리의 퍼짐', '0', POS], ['멀어지는 속력의 퍼짐', '0', MOMT]].forEach(([t, v, c], i) => { const y = y0 + (small ? 16 : 30) + i * (small ? 20 : 32); pen.text(g, small && i ? '속력의 퍼짐' : t, bx + (small ? 8 : 20), y, small ? 13 : 16, {al: 'left', halo: 0, c}); pen.text(g, v, x1 - (small ? 12 : 24), y, small ? 15 : 20, {al: 'right', halo: 0, c, w: 600}); });
    const yy = y0 + H * (small ? .62 : .6), a = small ? 38 : 84, q = small ? 26 : 56;
    pen.line(g, [[bcx - a * 1.35, yy], [bcx + a * 1.35, yy]], '#b8c1cc', 2); pen.line(g, [[bcx, yy - q * 1.3], [bcx, yy + q * 1.3]], '#b8c1cc', 2);
    g.beginPath(); g.ellipse(bcx, yy, a * .8, q, 0, 0, 7); g.strokeStyle = GREY; g.lineWidth = small ? 1.8 : 2.6; g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]);
    const z = small ? 9 : 17; pen.dot(g, bcx, yy, small ? 3 : 5, WID); for (const d of [-1, 1]) pen.line(g, [[bcx - z, yy - z * d], [bcx + z, yy + z * d]], C.red, small ? 4 : 7);
    pen.text(g, small ? '넓이 0은 안 돼요' : '풍선의 넓이가 0일 수는 없어요', bcx, y1 - (small ? 13 : 28), small ? 13 : 16, {halo: 0, w: 600, c: C.red});
  };
  /* 두 모형 나란히. 거리 눈금이 같다 */
  const pair = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), gap = small ? 6 : 16, W = (x1 - x0 - gap) / 2, H = y1 - y0, foot = small ? 38 : 66, R = min(W / 2 - 4, (H - foot) / 2 - 2), cy = y0 + (H - foot) / 2 + (small ? 1 : 4), lim = small ? .145 : .15;
    [0, 1].forEach(i => {
      const x = x0 + (W + gap) * i, cx = x + W / 2;
      card(g, x, y0, W, H); g.save(); g.beginPath(); g.roundRect(x, y0, W, H, 12); g.clip();
      if (i) cloud(g, cx, cy, W, 1000, {lim: lim * W / R, ring: '#6350b4', lw: small ? 2 : 3, d: small ? 1.6 : 2.6, nr: small ? 5 : 8, c: 'rgba(35,96,196,.4)'}); else orbit(g, cx, cy, R, m, {lim, nr: small ? 5 : 8});
      g.fillStyle = 'rgba(255,255,255,.94)'; g.fillRect(x, y1 - foot, W, foot); g.restore();
      pen.text(g, i ? '지금의 모형' : '보어의 모형', cx, y1 - foot + (small ? 11 : 20), small ? 14 : 18, {halo: 0, w: 600, c: i ? POS : '#6350b4'});
      pen.text(g, i ? (small ? '있을 확률을 말해요' : '어디에 얼마나 자주 있는지 말해요') : small ? '도는 길을 말해요' : '어느 길로 도는지 말해요', cx, y1 - foot + (small ? 28 : 46), small ? 13 : 16, {halo: 0, c: C.soft});
    });
    /* 두 그림을 잇는 같은 거리 */
    const z = R / lim, a = x0 + W / 2 + R0 * z, b = x0 + W * 1.5 + gap - R0 * z;
    pen.line(g, [[a + (small ? 8 : 14), cy], [b - (small ? 3 : 6), cy]], '#6350b4', small ? 1.6 : 2.4, [5, 5]);
    pen.chip(g, small ? '같은 거리' : '0.053 nm로 같아요', (x0 + x1) / 2, cy, small ? 13 : 16, {c: '#6350b4', W: w});
  };
  /* 누른 원자와 에너지 골짜기 */
  const wgeo = m => { const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, S = small ? W * .4 : W * .42, gx = x0 + S + (small ? 6 : 16), l = small ? 30 : 46, X0 = gx + l, X1 = x1 - (small ? 10 : 24), top = y0 + (small ? 14 : 30), bot = y1 - (small ? 21 : 52); return {x0, x1, y0, y1, S, gx, X0, X1, top, bot, X: r => X0 + (X1 - X0) * r / .2, Y: e => bot - (bot - top) * (clamp(e, -46, 62) + 42) / 104}; };
  const well = (g, w, h, m) => {
    const {s, b, ui, small, fs} = m, G = wgeo(m), {x0, y0, y1, S, gx, X, Y, top, bot} = G, H = y1 - y0, cx = x0 + S / 2, cy = y0 + H / 2, lim = ui.v ? .22 : ui.u ? .24 : .13, R = min(S, H) / 2 - 2, r = s.r, px = small ? 13 : 15, jig = still ? 0 : 1;
    card(g, x0, y0, S, H); g.save(); g.beginPath(); g.roundRect(x0, y0, S, H, 12); g.clip();
    /* 점이 떨리는 정도가 속력. 좁힐수록 크게 떤다 */
    const z = R / lim * r / R0, sh = jig * min(small ? 5 : 10, (small ? 1 : 2) * R0 / r);
    for (let i = 0; i < 320; i++) { const p = PTS[i], X = cx + p.x * z + sh * sin(m.t * (9 + i % 7) + i * 2.4), Y = cy + p.y * z + sh * cos(m.t * (8 + i % 5) + i * 1.7); pen.dot(g, X, Y, small ? 1.8 : 2.8, 'rgba(35,96,196,.5)'); }
    nucleus(g, cx, cy, small ? 5 : 8);
    g.beginPath(); g.arc(cx, cy, r * R / lim, 0, 7); g.strokeStyle = '#6350b4'; g.lineWidth = small ? 2.2 : 3.4; g.setLineDash([]); g.stroke();
    const q0 = r * R / lim, aw = small ? 2.4 : 4;
    if (abs(b.r - r) > .002 && !ui.grip) { g.beginPath(); g.arc(cx, cy, b.r * R / lim, 0, 7); g.strokeStyle = GREY; g.lineWidth = small ? 1.6 : 2.4; g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]); }
    /* 좁힐수록 길어지는 속력 화살표, 핵이 끄는 화살표 */
    if (ui.k && !ui.v) for (let i = 0; i < 5; i++) { const a = i * PI * .4 + .5, d = i % 2 ? 1 : -1, L = (small ? 13 : 27) * clamp(Math.sqrt(M.kin(r) / 13.6), .3, 2.4), X = cx + cos(a) * q0, Y = cy + sin(a) * q0; pen.arrow(g, X, Y, X + cos(a + d * 1.2) * L, Y + sin(a + d * 1.2) * L, MOM, aw); elec(g, X, Y, small ? 4 : 6); }
    if (ui.u) for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, q = q0 + (small ? 3 : 6), L = small ? 17 : 34; pen.arrow(g, cx + cos(a) * (q + L), cy + sin(a) * (q + L), cx + cos(a) * q, cy + sin(a) * q, POS, aw); }
    g.restore();
    pen.chip(g, `${num(r, 3)} nm`, cx, min(y1 - (small ? 13 : 24), cy + max(r * R / lim, R * .4) + (small ? 14 : 24)), fs, {c: '#6350b4', W: w});
    /* 에너지 그래프 */
    card(g, gx, y0, G.x1 - gx, H);
    pen.text(g, '에너지 (eV)', small ? G.x1 - 8 : gx + 14, y0 + (small ? 12 : 17), px, {al: small ? 'right' : 'left', halo: 0, w: 600, c: C.soft});
    for (const e of [40, 20, 0, -20, -40]) { if (small && abs(e) === 20) continue; pen.line(g, [[G.X0, Y(e)], [G.X1, Y(e)]], e ? '#ebeef3' : '#9aa6b2', e ? 1.2 : 1.8); pen.text(g, num(e), G.X0 - (small ? 4 : 8), Y(e), px, {al: 'right', halo: 0, c: C.soft}); }
    g.save(); g.beginPath(); g.rect(G.X0, y0 + (small ? 20 : 30), G.X1 - G.X0 + 4, H - (small ? 20 : 30)); g.clip();
    const curve = (f, c, lw, a = 1) => { const P = []; for (let q = .012; q <= .2001; q += .002) { const e = f(q); if (e < 75 && e > -60) P.push([X(q), Y2(e)]); } g.globalAlpha = a; pen.line(g, P, c, lw); g.globalAlpha = 1; }, Y2 = e => bot - (bot - top) * (e + 42) / 104, lw = small ? 2.4 : 3.6;
    if (ui.k) curve(M.kin, MOM, lw, ui.v ? .5 : 1);
    if (ui.u) curve(M.pot, POS, lw, ui.v ? .5 : 1);
    if (ui.v) curve(M.sum, WID, lw * 1.5);
    g.restore();
    const f = ui.v ? M.sum : ui.u && !ui.k ? M.pot : M.kin, c = ui.v ? WID : ui.u && !ui.k ? POS : MOM, ct = c === MOM ? MOMT : c, e = f(r), Yb = clamp(Y2(e), top + 4, bot);
    pen.line(g, [[X(r), Yb], [X(r), bot + (small ? 3 : 6)]], '#6350b4', small ? 1.4 : 2, [4, 4]);
    if (ui.u && ui.k && !ui.v || ui.v) for (const [q, cc] of ui.v ? [[M.kin, MOM], [M.pot, POS]] : []) pen.dot(g, X(r), clamp(Y2(q(r)), top + 4, bot), small ? 3 : 5, cc);
    if (abs(b.r - r) > .002 && !ui.v) { const q = Y2(f(b.r)); pen.dot(g, X(b.r), q, small ? 4.4 : 7, '#fff'); g.beginPath(); g.arc(X(b.r), q, small ? 4.4 : 7, 0, 7); g.strokeStyle = GREY; g.lineWidth = 2.4; g.stroke(); }
    if (ui.v && ui.low) { const q = Y2(-13.6); pen.chip(g, '−13.6 eV', X(R0) + (small ? 4 : 8), q + (small ? 15 : 27), small ? 13 : 16, {al: 'left', c: WID, W: w}); }
    pen.ball(g, X(r), Yb - (small ? 5 : 9), small ? 6 : 10, c);
    if (!(ui.v && ui.low) && !ui.goal) { const right = X(r) < G.X1 - (small ? 74 : 120); pen.chip(g, `${num(e, 1)} eV`, X(r) + (right ? 1 : -1) * (small ? 12 : 20), max(Yb - (small ? 8 : 14), top + (small ? 16 : 26)), fs, {al: right ? 'left' : 'right', c: ct, W: w}); }
    pen.text(g, '0.1', X(.1), bot + (small ? 10 : 15), px, {halo: 0, c: C.soft}); pen.text(g, '0.2 nm', G.X1, bot + (small ? 10 : 15), px, {al: 'right', halo: 0, c: C.soft});
    if (!small) pen.text(g, '원자의 크기', (G.X0 + G.X1) / 2, bot + 36, 15, {halo: 0, w: 600, c: '#6350b4'});
    if (ui.grip) { const k = X2.knobs(m)[0]; pen.knob(g, k.x, k.y, '#6350b4', 'x', m.hot || m.hold, small ? 10 : 13); }
  };

  const X2 = {
    k: '원자', nick: '원자 속의 전자', s: {r: R0}, b: {r: R0}, act: 'r', fork: 'r', cols: '1.1fr 1.15fr 1.2fr',
    n: {
      r: {i: 1, at: [0, .5], n: '원자의 크기', u: 'nm', min: .02, max: .2, step: .001, x0: .015, d: 3, fmt: v => num(v, 3), c: '#6350b4'},
      K: {at: [1, 0], n: '운동 에너지', u: 'eV', d: 1, c: MOM, t: MOMT, f: s => M.kin(s.r), lo: () => 0, hi: () => 95, e: s => `가둔 폭 ${tint('#6350b4', num(s.r, 3) + ' nm')}로 어림`},
      U: {at: [1, 1], n: '전기 에너지', u: 'eV', d: 1, c: POS, f: s => M.pot(s.r), lo: () => -75, hi: () => 8, tag: () => '', e: s => `−1.44 ÷ ${tint('#6350b4', num(s.r, 3))}`},
      E: {at: [2, .5], n: '원자의 에너지', u: 'eV', d: 1, c: WID, f: s => M.sum(s.r), lo: () => -18, hi: () => 26, tag: s => (abs(s.r - R0) < .003 ? '가장 낮아요' : ''), e: s => `${tint(MOMT, num(M.kin(s.r), 1))} − ${tint(POS, num(-M.pot(s.r), 1))}`},
    },
    l: [['r', 'K', '크기가 둘 다 바꿔요'], ['r', 'U'], ['K', 'E'], ['U', 'E']],
    steps: [
      {
        k: '예상', h: '수소 원자의 전자를<br>1000번 찾아 점을 찍으면?', p: '똑같은 수소 원자를 1000개 준비해서 원자마다 전자를 한 번씩 찾아요. 찾은 자리를 한 그림에 겹쳐 찍을 거예요.',
        s: {r: R0}, show: [], lit: [], fix: 1, ui: {shot: 1}, ask: ['둥근 궤도 위에만 찍힌다', '핵 둘레에 구름처럼 퍼진다', '핵 위에만 찍힌다'],
        a: {h: '핵 둘레에<br>구름처럼 퍼져요', show: [], ui: {shot: 2}, p: ['태양을 도는 행성처럼 생각하기 쉬워요. 그런데 찾을 때마다 거리도 방향도 달라요.', '맞아요. 어디서 나올지는 몰라도, 어디서 자주 나오는지는 알 수 있어요.', '핵이 끌어당기지만 핵에 붙어 있지는 않아요. 왜 그런지는 잠시 뒤에 볼게요.']},
        go: '궤도는 왜 안 될까요?',
      },
      {
        k: '궤도', h: '정해진 궤도를 돈다면<br>둘 다 정확히 아는 셈이에요', p: '보어의 모형에서 전자는 핵까지 0.053 nm를 딱 지켜요. 멀어지거나 다가오는 속력은 꼭 0이고요. 위치와 운동량의 퍼짐이 모두 0이니 불확정성 원리에 어긋나요.',
        s: {r: R0}, show: [], lit: [], fix: 1, ui: {bohr: 1},
      },
      {
        k: '구름', h: '궤도는 사라졌지만<br>0.053 nm는 남았어요', p: '가장 자주 발견되는 거리가 보어의 궤도 반지름과 같아요. 수소의 에너지 준위도 보어의 값 그대로예요. 달라진 것은 길 대신 <b>확률</b>로 말한다는 점이에요.',
        s: {r: R0}, show: [], lit: [], fix: 1, ui: {pair: 1}, go: '왜 이 크기일까요?',
      },
      {
        k: '좁히면', h: '원자를 절반으로 누르면<br>전자가 더 세게 움직여요', p: '좁은 곳에 가두면 운동량이 넓게 퍼지지요. 크기를 절반으로 줄이면 속력은 2배, 운동 에너지는 4배가 돼요. 전자는 눌리지 않으려고 버텨요.',
        s: {r: .026}, b: {r: .052}, show: ['K'], lit: ['r', 'K'], fix: 1, ui: {k: 1},
      },
      {
        k: '넓히면', h: '원자가 커지면<br>전기 에너지가 높아져요', p: '전자는 원자핵에 끌려요. 멀리 떼어 놓으려면 공을 들어 올릴 때처럼 에너지를 들여야 해요. 그래서 원자는 마냥 커지지도 않아요.',
        s: {r: .106}, b: {r: R0}, show: ['K', 'U'], lit: ['r', 'U'], fix: 1, ui: {u: 1},
      },
      {
        k: '합치기', h: '둘을 더하면 0.053 nm에<br>골짜기가 생겨요', p: '더 작아지면 운동 에너지가, 더 커지면 전기 에너지가 늘어요. 그 사이 가장 낮은 자리가 원자의 크기예요. 그래서 원자는 찌부러지지 않아요.',
        s: {r: R0}, b: {r: R0}, fix: 1, ui: {k: 1, u: 1, v: 1, low: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(s.r - R0) < .003 ? '0.053 nm에서<br>에너지가 가장 낮아요' : s.r < R0 ? `${num(s.r, 3)} nm는 너무 좁아서<br>운동 에너지가 커요` : `${num(s.r, 3)} nm는 너무 멀어서<br>전기 에너지가 높아요`), p: '원자의 크기를 끌어 바꿔 보세요. 공이 골짜기 바닥에 오는 크기가 실제 수소 원자예요. 전자를 가둔 폭으로 어림한 셈이에요.',
        s: {r: .035}, b: {r: R0}, ui: {k: 1, u: 1, v: 1, grip: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '지금의 모형에서 0.053 nm는<br>무엇을 뜻할까요?', p: '수소 원자의 전자를 1000번 찾은 그림이에요.',
            s: {r: R0}, b: {r: R0}, show: [], lit: [], fix: 1, keep: 1, ui: {shot: 3}, ask: ['전자가 도는 궤도의 반지름', '전자가 가장 자주 발견되는 거리', '전자가 넘어갈 수 없는 벽'], ok: 1,
            yes: '맞았어요.<br>가장 자주 나오는 거리예요', yp: '더 가까운 곳에서도 더 먼 곳에서도 발견돼요. 점을 세어 보면 0.053 nm보다 먼 곳에서 나온 것이 세 번 가운데 두 번쯤이에요.',
            why: ['궤도가 있다면 점이 동그라미 위에만 찍혀야 해요.', '', '0.053 nm 바깥에도 점이 많이 있어요.'],
          },
          {
            h: '원자가 가장 편안한 크기로<br>맞춰 보세요', p: '공이 골짜기의 가장 낮은 곳에 오게 원자의 크기를 바꿔 보세요.',
            s: {r: .12}, b: {r: .12}, show: ['K', 'U'], ui: {k: 1, u: 1, v: 1, grip: 1, goal: 1}, btn: '여기예요', after: {goal: 0},
            ok: ({s}) => s.r >= .049 && s.r <= .057, yes: '맞았어요.<br>약 0.053 nm예요', yp: ({s}) => `운동 에너지 ${num(M.kin(s.r), 1)} eV에 전기 에너지 ${num(M.pot(s.r), 1)} eV를 더해 ${num(M.sum(s.r), 1)} eV예요. 보어가 구한 수소의 바닥 에너지 −13.6 eV와 거의 같아요.`,
            no: ({s}) => (s.r < .049 ? '너무 작게 눌렀어요. 전자가 세게 움직여서 에너지가 높아요.' : '너무 커요. 전자를 핵에서 멀리 떼어 놓느라 에너지가 높아요.'),
          },
          {
            h: '두 모형이 똑같이<br>맞히는 것은 무엇일까요?', p: '왼쪽은 보어의 모형, 오른쪽은 지금의 모형이에요.',
            s: {r: R0}, b: {r: R0}, show: [], lit: [], fix: 1, keep: 1, ui: {pair: 1}, ask: ['전자가 지나가는 길', '수소의 에너지 준위', '전자를 다음에 찾을 자리'], ok: 1,
            yes: '맞았어요.<br>에너지 준위예요', yp: '두 모형 모두 수소의 에너지 준위를 맞히니 선 스펙트럼의 자리도 같아요. 전자가 여럿인 원자는 지금의 모형만 제대로 설명해요.',
            why: ['지금의 모형에는 전자가 지나가는 길이 없어요.', '', '지금의 모형도 다음 자리는 몰라요. 어디서 자주 나오는지만 알려 줘요.'],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.grip) return [];
      const G = wgeo(m);
      return [{id: 'r', x: G.X(m.s.r), y: G.bot, r: 34}];
    },
    pull(m, id, x) { const G = wgeo(m); m.set({r: clamp(round((x - G.X0) / (G.X1 - G.X0) * 200) / 1000, .02, .2)}, 'r'); },
    draw(g, w, h, m) {
      const {ui} = m;
      room(g, w, h, m);
      if (ui.shot) return shot(g, w, h, m, ui.shot > 1);
      if (ui.bohr) return bohr(g, w, h, m);
      if (ui.pair) return pair(g, w, h, m);
      well(g, w, h, m);
    },
  };
  Flow.add('E34-01', {parts: [X1, X2]});
})();
