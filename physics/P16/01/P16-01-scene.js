/* P16-01 열효율과 영구기관: ① 증기 기관이 받은 열과 버린 열, 그리고 일 ② 영원히 돈다는 발명품들과 새어 나가는 에너지.
   띠의 두께와 물통의 물 높이가 에너지의 양이다. 계산은 P16-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.P16_01;
  const {min, max, abs, round, floor, PI, sin, cos, atan2} = Math, TAU = 2 * PI;
  const HOT = C.orange, HOTT = C.orangeT, LOST = C.plum, WORK = C.blue, GOOD = C.green, RUB = C.red, SHARE = '#46596a';
  const J = v => `${num(v)} J`;
  const at = (g, x, y, a, s, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(s, s); f(); g.restore(); };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 8), x1 = w - (small ? 6 : 22), top = A.y0 + (small ? 0 : 8), yb = h - (small ? 16 : 40);
    return {x0, x1, W: x1 - x0, top, yb, H: yb - top, q: small ? .5 : 1};
  };
  /* 공방: 벽돌 벽과 마루 */
  const room = (g, w, h, m, G, cold) => {
    const {A, small} = m, {yb, q} = G;
    pen.fade(g, 0, 0, w, yb, cold ? '#eaf1fa' : '#fdeee4', cold ? '#fbfdff' : '#fffaf5');
    for (let y = small ? 14 : 30, i = 0; y < yb - 8; y += 46 * q, i++) for (let x = A.x0 - 40 + (i % 2) * 48 * q; x < w; x += 96 * q) if ((i * 5 + round(x / 7)) % 7 < 2) pen.box(g, x, y, 42 * q, 15 * q, 3 * q, cold ? 'rgba(150,175,205,.14)' : 'rgba(205,140,105,.13)');
    pen.fade(g, 0, yb, w, h - yb, cold ? '#cfd9e4' : '#dcc0a6', cold ? '#bfcbd8' : '#cfae90');
    g.fillStyle = cold ? '#a9b8c8' : '#bd9674'; g.fillRect(0, yb, w, small ? 2 : 4);
    if (A.x0) {
      const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 10, 0);
      s.addColorStop(0, 'rgba(254,253,252,1)'); s.addColorStop(1, 'rgba(254,253,252,0)');
      g.fillStyle = '#fefdfc'; g.fillRect(0, 0, A.x0 - 69, h);
      g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 80, h);
    }
  };
  /* 에너지가 흐르는 띠: 가운데 선 P 를 따라 두께 t, 위에 점이 흐른다 */
  const band = (g, P, t, c, m, o = {}) => {
    if (t < .6) return;
    g.save();
    g.globalAlpha *= o.a ?? .82;
    pen.line(g, P, c, t);
    g.restore();
    if (o.go === 0) return;
    const L = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1])), all = L.reduce((a, b) => a + b, 0), gap = m.small ? 13 : 22, u = still ? 4 : (m.t * (m.small ? 32 : 62)) % gap, n = max(1, min(5, floor(t / (m.small ? 7 : 11))));
    for (let k = 0; k < n; k++) for (let d = u + (k % 2) * gap / 2; d < all; d += gap) {
      let i = 0, e = d;
      while (i < L.length - 1 && e > L[i]) e -= L[i++];
      const f = e / (L[i] || 1), a = P[i], b = P[i + 1], x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, z = atan2(b[1] - a[1], b[0] - a[0]), s = ((k + .5) / n - .5) * t * .82;
      pen.dot(g, x - sin(z) * s, y + cos(z) * s, m.small ? 1.3 : 2.2, 'rgba(255,255,255,.85)');
    }
  };
  const flame = (g, x, y, s, t) => { for (const [d, k, c] of [[0, 1, '#f0702c'], [-.32, .7, '#f58f33'], [.34, .74, '#f58f33'], [0, .58, '#ffd45c']]) { const h = s * k * (still ? 1 : 1 + sin(t * 9 + d * 9 + k * 5) * .12), X = x + d * s, r = s * .26 * k; g.beginPath(); g.moveTo(X, y - h); g.bezierCurveTo(X + r * 1.6, y - h * .45, X + r * 1.3, y, X, y); g.bezierCurveTo(X - r * 1.3, y, X - r * 1.6, y - h * .45, X, y - h); g.fillStyle = c; g.fill(); } };
  /* 옆에서 본 차. 앞 범퍼가 x, 바닥이 y, z 는 1 m (A2-02 와 같은 차) */
  const auto = (g, x, y, z, c, dark, roll, glass) => at(g, x, y, 0, z, () => {
    oval(g, -2.05, .02, 2.2, .1, 'rgba(25,35,50,.18)');
    g.beginPath(); g.moveTo(-4.1, -.36); g.quadraticCurveTo(-4.2, -.98, -3.75, -1.04); g.lineTo(-3.1, -1.08); g.quadraticCurveTo(-2.75, -1.58, -2.2, -1.6); g.quadraticCurveTo(-1.5, -1.62, -1.0, -1.04); g.quadraticCurveTo(-.1, -.98, -.03, -.62); g.lineTo(0, -.36); g.closePath(); g.fillStyle = c; g.fill();
    g.strokeStyle = dark; g.lineWidth = .035; g.stroke();
    for (const P of [[[-2.92, -1.08], [-2.65, -1.42], [-2.2, -1.48], [-2.02, -1.48], [-2.02, -1.06]], [[-1.9, -1.48], [-1.55, -1.42], [-1.18, -1.04], [-1.9, -1.06]]]) pen.area(g, P, glass || '#d7e9f5');
    pen.box(g, -.22, -.8, .2, .14, .05, '#fff2b8');
    for (const a of [-3.2, -.9]) { pen.dot(g, a, -.32, .34, '#26313b'); pen.dot(g, a, -.32, .18, '#cdd6dc'); for (let i = 0; i < 3; i++) pen.line(g, [[a - cos(roll + i * PI / 3) * .16, -.32 - sin(roll + i * PI / 3) * .16], [a + cos(roll + i * PI / 3) * .16, -.32 + sin(roll + i * PI / 3) * .16]], '#7c8b97', .04); }
  });

  /* ══ 1. 열기관 ══ */
  const cQ = s => M.waste(s.Q, s.r), cW = s => M.work(s.Q, s.r), cE = s => M.eff(s.Q, cW(s));
  const eng = m => {
    const G = geo(m), {x0, W, yb, H, top} = G, {small} = m, k = (small ? 44 : 88) / 1000, bw = small ? 66 : 128, cw = small ? 84 : 164, ch = small ? 52 : 100, yc = top + H * (small ? .37 : .38);
    return {...G, k, bw, cw, ch, yc, bx: x0 + (small ? 0 : 6), cx: x0 + W * (small ? .42 : .42), fx: x0 + W * (small ? .75 : .745), R: small ? 32 : 66, lx: x0 + W * (small ? .94 : .93), S: small ? 24 : 48};
  };
  const wave = (g, x, y, s, t, c, n = 3) => { for (let i = 0; i < n; i++) { const P = []; for (let j = 0; j <= 12; j++) P.push([x + (i - (n - 1) / 2) * s * .55 + sin(j * .9 + t * 3 + i) * s * .1, y - j * s * .1]); pen.line(g, P, c, max(1.6, s * .07)); } };
  const engine = (g, m) => {
    const {s, ui, small, fs, w} = m, G = eng(m), {k, bw, cw, ch, yc, bx, cx, fx, R, lx, S, yb, top, H, q} = G, Q = s.Q, c = cQ(s), W = cW(s);
    const zero = ui.zero === 2, t = ui.zero === 1 ? .35 : still ? (ui.flow === 2 && !ui.zero ? 2.6 : 1.05) : m.t, om = 2.4;
    /* a: 바퀴의 각. 0 에서 피스톤이 가장 안쪽(왼쪽), 반 바퀴 동안 밀려 나간다 */
    let a = om * t;
    if (zero) a = PI * (1 - Math.exp(-t * 1.5));
    const out = (1 - cos(a)) / 2, push = zero ? out < .97 : a % TAU < PI, xl = cx - cw / 2, xr = cx + cw / 2, wall = small ? 4 : 8;
    const px = xl + wall + (small ? 12 : 22) + out * (cw - wall * 2 - (small ? 24 : 46));
    const pin = [fx - cos(a) * S * .8, yc + sin(a) * S * .8];
    /* 띠: 받은 열 → 실린더 → 버린 열과 일 */
    const f1 = ui.flow, xb = bx + bw;
    if (f1) band(g, [[xb - 4, yc], [xl + 2, yc]], Q * k, HOT, m, {go: push ? 1 : 0, a: push ? .88 : .5});
    else pen.line(g, [[xb - 4, yc], [xl + 2, yc]], '#b98566', small ? 11 : 20);
    const tubY = yb - (small ? 36 : 74), tw = small ? 98 : 176;
    if (ui.cold !== 0) {
      if (zero || ui.zero) { pen.line(g, [[cx, yc + ch / 2], [cx, tubY + 6]], '#c4ccd5', small ? 12 : 22); pen.line(g, [[cx - (small ? 13 : 24), (yc + ch / 2 + tubY) / 2], [cx + (small ? 13 : 24), (yc + ch / 2 + tubY) / 2]], RUB, small ? 5 : 9); }
      else if (f1 >= 2) band(g, [[cx, yc + ch / 2 - 2], [cx, tubY + 6]], c * k, LOST, m, {go: push ? 0 : 1, a: push ? .45 : .85});
      else pen.line(g, [[cx, yc + ch / 2], [cx, tubY + 6]], '#c4ccd5', small ? 12 : 22);
      /* 찬물 통 */
      pen.box(g, cx - tw / 2, tubY, tw, yb - tubY, small ? 4 : 8, '#8fa6ba');
      pen.box(g, cx - tw / 2 + 3, tubY + 3, tw - 6, yb - tubY - 5, small ? 3 : 6, '#bfe0f3');
      for (let i = 0; i < 3; i++) pen.line(g, Array.from({length: 13}, (_, j) => [cx - tw / 2 + 10 + j * (tw - 20) / 12, tubY + (small ? 9 : 18) + i * (small ? 8 : 16) + sin(j + t * 1.5 + i) * (small ? 1 : 2)]), 'rgba(255,255,255,.75)', small ? 1.2 : 2);
      if (f1 >= 2 && !ui.zero && !push) wave(g, cx + tw * .36, tubY - 2, small ? 18 : 34, t, 'rgba(160,58,148,.4)', 2);
      pen.text(g, '찬물', cx - tw / 2 + (small ? 18 : 34), tubY + (yb - tubY) * .55, small ? 13 : 15, {c: '#2d5a7c', halo: 3});
    }
    if (f1 >= 3 && !ui.zero) band(g, [[xr - 2, yc], [fx, yc]], W * k, WORK, m, {a: .34, go: push ? 1 : 0});
    /* 보일러 */
    const by = yc - (small ? 36 : 74);
    pen.box(g, bx + bw * .64, by - (small ? 22 : 52), bw * .17, small ? 24 : 58, 2, '#6b5a52');
    pen.box(g, bx, by, bw, yb - by, small ? 8 : 16, '#7a4f42');
    pen.box(g, bx + 4 * q + 1, by + 4 * q + 1, bw - 8 * q - 2, (yb - by) * .5, small ? 6 : 12, '#dceef8');
    const wy = by + (yb - by) * .2;
    g.fillStyle = '#8cc3e2'; g.fillRect(bx + 4 * q + 1, wy, bw - 8 * q - 2, by + (yb - by) * .52 - wy);
    for (let i = 0; i < 9; i++) { const u = (i * .37 + t * .5) % 1; pen.dot(g, bx + bw * (.15 + (i * .618) % 1 * .7), wy + (1 - u) * (by + (yb - by) * .5 - wy), (small ? 1.6 : 3.4) * (.5 + u * .6), 'rgba(255,255,255,.8)'); }
    pen.box(g, bx + bw * .12, by + (yb - by) * .57, bw * .76, (yb - by) * .36, small ? 4 : 8, '#3c2a25');
    for (const d of [.3, .52, .74]) flame(g, bx + bw * d, by + (yb - by) * .92, (small ? 24 : 52) * (.75 + Q / 1000 * .35), t + d * 7);
    /* 실린더와 김 */
    const warm = zero ? 1 : push ? 1 : clamp(1 - (a % TAU - PI) * .75, 0, 1), mixc = (p, r) => `rgb(${p.map((v, i) => round(mix(r[i], v, warm))).join()})`;
    pen.box(g, xl, yc - ch / 2, cw, ch, small ? 5 : 10, '#8b98a5');
    pen.box(g, xl + wall, yc - ch / 2 + wall, cw - wall * 2, ch - wall * 2, small ? 3 : 5, '#eef3f7');
    g.fillStyle = mixc([255, 206, 164], [198, 224, 244]); g.fillRect(xl + wall, yc - ch / 2 + wall, px - xl - wall, ch - wall * 2);
    for (let i = 0; i < (small ? 12 : 22); i++) { const v = still ? 0 : t * (1.2 + warm * 2.6), X = xl + wall + 4 + (sin(i * 2.4 + v * (1 + i % 3 * .3)) * .5 + .5) * max(4, px - xl - wall - 14 * q), Y = yc + sin(i * 1.7 + v * .9) * (ch / 2 - wall - (small ? 5 : 9)); pen.dot(g, X, Y, small ? 1.9 : 3.6, mixc([226, 96, 30], [66, 124, 190])); }
    /* 피스톤 · 막대 · 바퀴 */
    pen.box(g, px - (small ? 4 : 8), yc - ch / 2 + wall, small ? 8 : 16, ch - wall * 2, 2, '#4f5c69');
    const xh = px + (fx - S * .8 - (xl + wall + (small ? 12 : 22))) * .55 + (small ? 14 : 26);
    ring(g, fx, yc, R, '#5a6673', small ? 6 : 12);
    for (let i = 0; i < 6; i++) pen.line(g, [[fx, yc], [fx - cos(a + i * PI / 3) * (R - 3), yc + sin(a + i * PI / 3) * (R - 3)]], '#7d8995', small ? 2 : 4);
    pen.line(g, [[px, yc], [xh, yc]], '#4f5c69', small ? 4 : 8);
    pen.line(g, [[xh, yc], pin], '#36424e', small ? 4 : 7);
    for (const p of [[xh, yc], pin]) { pen.dot(g, p[0], p[1], small ? 3.4 : 6, '#dfe5ea'); ring(g, p[0], p[1], small ? 3.4 : 6, '#36424e', small ? 1.4 : 2.4); }
    pen.dot(g, fx, yc, small ? 5 : 10, '#c8402f');
    pen.line(g, [[fx - R * .55, yb], [fx, yc + 6 * q], [fx + R * .55, yb]], '#a07e5e', small ? 4 : 8);
    /* 들어 올리는 상자: 높이가 한 일 */
    const pullY = top + (small ? 12 : 26), top6 = pullY + (small ? 36 : 74), per = (yb - top6) / 620, lift = zero ? 0 : ui.zero ? 0 : f1 >= 3 || !f1 ? W * per * (still || ui.lift === 1 ? 1 : ui.wait === 1 ? 0 : min(1, (m.t % 7) / 3.6)) : 0, bs = small ? 25 : 48, byy = yb - lift;
    pen.line(g, [[fx + R * .2, yc - R * .97], [lx, pullY]], '#8a6a46', small ? 1.6 : 2.6);
    pen.line(g, [[lx, pullY], [lx, byy - bs]], '#8a6a46', small ? 1.6 : 2.6);
    pen.dot(g, lx, pullY, small ? 6 : 11, '#5a6673'); pen.dot(g, lx, pullY, small ? 2 : 4, '#dfe5ea');
    pen.box(g, lx - bs / 2, byy - bs, bs, bs, 3, '#d9a562');
    pen.line(g, [[lx - bs / 2 + 2, byy - bs + 2], [lx + bs / 2 - 2, byy - 2]], '#b27f3f', small ? 1.6 : 3); pen.line(g, [[lx + bs / 2 - 2, byy - bs + 2], [lx - bs / 2 + 2, byy - 2]], '#b27f3f', small ? 1.6 : 3);
    if (ui.goal) { const y = yb - ui.goal * per; pen.line(g, [[lx - (small ? 34 : 72), y], [lx + bs * .62, y]], WORK, small ? 2 : 3, [6, 4]); pen.chip(g, `목표 ${ui.goal} J`, lx - (small ? 4 : 14), y + (small ? 14 : 20), fs, {al: 'right', c: WORK, W: w}); }
    /* 글자표 */
    if (f1) pen.chip(g, small ? J(Q) : `받은 열 ${J(Q)}`, (xb + xl) / 2, yc + (small ? Q * k / 2 + 13 : Q * k / 2 + 22), fs, {c: HOTT, W: w});
    if (f1 >= 2 && !ui.zero) pen.chip(g, `버린 열 ${J(c)}`, cx + (small ? c * k / 2 + 5 : c * k / 2 + 12), (yc + ch / 2 + tubY) / 2 + 2, fs, {al: 'left', c: LOST, W: w});
    if (f1 >= 3 && !ui.zero) pen.chip(g, `일 ${J(W)}`, small ? fx - 24 : (xr + fx) / 2 + 24, small ? yc - R - 14 : yc - max(R * .9, W * k / 2) - 20, fs, {c: WORK, W: w});
    if (ui.flow === 1 && !ui.zero) pen.chip(g, push ? '뜨거운 김이 밀어요' : '바퀴의 기세로 돌아와요', cx, yc - ch / 2 - (small ? 13 : 24), fs, {c: push ? HOTT : C.soft, W: w});
    if (ui.flow === 2) pen.chip(g, push ? '밀어내요' : '식으면 김이 물이 되어 쑥 들어와요', cx, yc - ch / 2 - (small ? 13 : 24), small ? 13 : fs, {c: push ? HOTT : '#2d5a7c', W: w});
    if (zero && t > 1.6) { pen.chip(g, '김이 그대로라 못 돌아와요', cx + (small ? 24 : 0), yc - ch / 2 - (small ? 13 : 24), fs, {c: RUB, W: w}); pen.chip(g, '바퀴도 멈췄어요', fx, yc + R + (small ? 13 : 24), fs, {c: RUB, W: w}); }
  };
  /* 휘발유 자동차 속의 열 */
  const petrol = (g, m) => {
    const {ui, small, fs, w} = m, {x0, W, yb, top, q} = geo(m), z = small ? W / 4.9 : W / 5.3, x = x0 + W * (small ? .93 : .92), y = yb + (small ? 1 : 3), t = still ? .6 : m.t, on = ui.car === 2;
    auto(g, x, y, z, on ? '#cfe0f3' : '#4a8ad4', '#2f62a6', on ? t * 5 : 0, on ? '#eef6fc' : '#d7e9f5');
    const X = u => x + u * z, Y = u => y + u * z, k = z * .0037;
    const ex = X(-.98), ey = Y(-.8);
    if (on) {
      band(g, [[X(-3.5), Y(-.79)], [X(-1.2), Y(-.79)]], 100 * k, HOT, m);
      /* 버리는 열: 엔진 위로, 배기관으로 */
      band(g, [[ex, ey], [ex + z * .02, Y(-1.22)], [ex + z * .1, Y(-1.95)]], 42 * k, LOST, m, {a: .7});
      band(g, [[X(-1.3), Y(-.5)], [X(-1.6), Y(-.27)], [X(-4.4), Y(-.25)]], 28 * k, LOST, m, {a: .7});
      band(g, [[ex + z * .05, Y(-.7)], [X(-.9), Y(-.32)]], 30 * k, WORK, m, {a: .95});
    }
    pen.box(g, X(-3.94), Y(-1), z * .54, z * .42, small ? 4 : 7, '#e9a43c');
    pen.text(g, '기름', X(-3.67), Y(-.79), small ? 13 : 16, {halo: 0, c: '#5a3a08', w: 600});
    pen.box(g, X(-1.28), Y(-.95), z * .56, z * .5, small ? 4 : 8, '#5a6673');
    for (let i = 0; i < 3; i++) pen.box(g, X(-1.2 + i * .16), Y(-1.02), z * .1, z * .1, 2, '#8b98a5');
    pen.text(g, '엔진', X(-1), Y(-.7), small ? 13 : 17, {halo: 0, c: '#fff', w: 600});
    if (on) {
      pen.chip(g, '기름이 낸 열 100', X(-2.4), Y(-.79) - 50 * k - (small ? 13 : 22), fs, {c: HOTT, W: w});
      pen.chip(g, '버린 열 70쯤', X(-1.05), Y(-1.95) - (small ? 6 : 12), fs, {al: small ? 'center' : 'center', c: LOST, W: w});
      pen.chip(g, '일 30쯤', X(-.42), Y(-.16), fs, {al: 'left', c: WORK, W: w});
    }
  };
  /* 기관마다의 열효율 */
  const compare = (g, m) => {
    const {small, fs, w} = m, {x0, W, top, H, yb} = geo(m), L = [['증기 기관차', 8, '일 10% 아래'], ['자동차 엔진', 30], ['최신 가스 발전소', 60]], rh = H / 3, bx = x0 + (small ? 122 : 236), bw = x0 + W - bx - (small ? 4 : 20), bh = small ? 24 : 48, t = still ? 9 : m.t;
    L.forEach(([n, e, word], i) => {
      const y = top + rh * (i + .5) + (small ? 6 : 8), k = clamp(t * 1.4 - i * .5, 0, 1), cx = x0 + (small ? 56 : 112), z = small ? 1 : 2;
      if (i === 0) at(g, cx, y + 13 * z, 0, z, () => { pen.box(g, -22, -20, 34, 11, 4, '#4f5c69'); pen.box(g, -30, -26, 12, 20, 2, '#a8432f'); pen.box(g, 4, -29, 5, 10, 1, '#36424e'); for (const a of [-24, -12, 0, 10]) pen.dot(g, a, -4, 4.6, '#2b3640'); pen.line(g, [[-24, -4], [0, -4]], '#c8402f', 1.6); for (let j = 0; j < 3; j++) pen.dot(g, 4 - j * 8 - (t * 3 % 6), -33 - j * 4, 3.4 + j, 'rgba(150,160,172,.45)'); });
      else if (i === 1) auto(g, cx + 30 * z, y + 12 * z, 15 * z, '#4a8ad4', '#2f62a6', t * 5);
      else at(g, cx, y + 13 * z, 0, z, () => { pen.box(g, -30, -15, 36, 15, 1, '#c8d3dd'); for (let j = 0; j < 4; j++) pen.box(g, -26 + j * 8, -11, 5, 4, 1, '#8fb3cf'); pen.area(g, [[8, 0], [11, -17], [10, -28], [26, -28], [25, -17], [28, 0]], '#dfe6ec'); for (let j = 0; j < 2; j++) pen.dot(g, 17 + j * 6, -33 - j * 4, 5 + j, 'rgba(170,185,200,.5)'); pen.box(g, -20, -30, 4, 16, 1, '#a9b7c4'); });
      pen.text(g, n, small ? x0 + 2 : cx, y - (small ? 27 : 62), small ? 13 : 16, {al: small ? 'left' : 'center', w: 600});
      pen.box(g, bx, y - bh / 2, bw, bh, small ? 4 : 8, 'rgba(160,58,148,.3)');
      if (k > .02) pen.box(g, bx, y - bh / 2, bw * e / 100 * k, bh, small ? 4 : 8, WORK);
      pen.text(g, word || `일 ${e}%쯤`, bx + (e > 25 ? bw * e / 200 : bw * e / 100 + (small ? 6 : 12)), y, small ? 13.5 : 18, {al: e > 25 ? 'center' : 'left', halo: 0, w: 600, c: e > 25 ? '#fff' : C.blue});
      pen.text(g, '버린 열', bx + bw - (small ? 7 : 14), y, small ? 13 : 16, {al: 'right', halo: 0, c: '#7a2a71'});
    });
  };
  /* hide: 예상에서는 버리는 몫을 가린다 */
  const S1 = o => ({Q: 1000, r: 70, hide: 0, ...o}), S2 = o => ({f: 10, u: 0, E: 100, ...o});
  const heat = {
    k: '열기관', nick: '열로 일하는 기계',
    s: S1(), b: {Q: 1000, r: 70}, act: 'r', cols: '1fr 1.1fr 1.1fr 1fr',
    n: {
      Q: {i: 1, at: [0, 0], n: '받은 열', u: 'J', min: 500, max: 1000, step: 100, x0: 0, c: HOT, t: HOTT},
      r: {i: 1, at: [0, 1], n: '버리는 몫', u: '%', un: s => (s.hide ? '' : '%'), fmt: (x, s) => (s.hide ? '?' : num(x)), min: 40, max: 90, step: 5, x0: 0, c: SHARE},
      c: {at: [1, 1], n: '버린 열', u: 'J', c: LOST, f: cQ, e: s => `${tint(HOTT, J(s.Q))}의 ${tint(SHARE, num(s.r) + '%')}`},
      W: {at: [2, .5], n: '할 수 있는 일', u: 'J', c: WORK, f: cW, e: s => `${tint(HOTT, J(s.Q))} − ${tint(LOST, J(cQ(s)))}`},
      e: {at: [3, .5], n: '열효율', u: '%', c: GOOD, f: cE, e: s => `${tint(WORK, J(cW(s)))} ÷ ${tint(HOTT, J(s.Q))}`},
    },
    l: [['Q', 'W', '들어온 만큼에서'], ['Q', 'c'], ['r', 'c'], ['c', 'W', '버린 만큼 빼요'], ['W', 'e']],
    steps: [
      {
        k: '예상', h: '기름이 낸 열 가운데<br>일이 되는 것은 얼마쯤일까요?', p: '자동차 엔진은 휘발유를 태워 나온 열로 차를 굴려요. 열이 모두 100이라면 그 가운데 얼마가 일이 될까요?',
        s: S1({hide: 1}), show: [], lit: [], fix: 1, ui: {car: 1}, ask: ['거의 100', '60쯤', '30쯤'],
        a: {h: '일이 되는 것은 30쯤이고<br>나머지는 열로 버려요', show: [], s: {hide: 0}, ui: {car: 2}, p: ['다 쓰일 것 같지만 달린 차의 앞덮개와 배기관은 뜨거워요. 그 열이 모두 버린 열이에요.', '최신 발전소라면 그쯤 돼요. 자동차 엔진은 그 절반쯤이에요.', '맞아요. 3분의 1쯤만 차를 굴리고 나머지는 라디에이터와 배기관으로 빠져나가요.']},
        go: '왜 버려야 할까요?',
      },
      {
        k: '밀기', h: '뜨거운 김이<br>피스톤을 밀어요', p: '열을 받아 일하는 기계를 <b>열기관</b>이라고 해요. 물을 끓여 생긴 김이 부풀며 피스톤을 밀고, 피스톤이 바퀴를 돌려요.',
        s: S1(), show: [], lit: ['Q'], fix: 1, ui: {flow: 1},
      },
      {
        k: '식히기', h: '다시 밀려면<br>김을 식혀야 해요', p: '피스톤이 처음 자리로 돌아와야 또 밀 수 있어요. 김을 찬물로 식히면 물로 줄어들어 피스톤이 쉽게 돌아와요. 이때 김이 가진 열을 찬물에 버려요.',
        s: S1(), show: ['c'], lit: ['Q', 'r', 'c'], fix: 1, ui: {flow: 2},
      },
      {
        k: '남은 일', h: '받은 열에서 버린 열을 뺀<br>300 J만 일이 돼요', p: '에너지는 사라지지 않아요. 들어온 1000 J은 버린 열 700 J과 상자를 들어 올린 일 300 J으로 나뉘어요. <b>일 = 받은 열 − 버린 열</b>',
        s: S1(), show: ['c', 'W'], lit: ['Q', 'c', 'W'], fix: 1, ui: {flow: 3},
      },
      {
        k: '열효율', h: '받은 열 가운데<br>일이 된 몫이 열효율이에요', p: '1000 J을 받아 300 J의 일을 하면 열효율은 30%&NoBreak;예요. 기술이 좋아지면서 열효율은 점점 높아졌지만, 100%&NoBreak;인 기관은 하나도 없어요.',
        s: S1(), lit: ['Q', 'W', 'e'], fix: 1, ui: {cmp: 1},
      },
      {
        k: '0으로?', h: '열을 하나도 버리지 않으면<br>열효율이 100%가 될까요?', p: '찬물로 가는 관을 막아 버렸어요. 이제 버리는 열이 0이에요. 기관은 어떻게 될까요?',
        s: S1(), lit: [], fix: 1, ui: {flow: 1, zero: 1, lift: 0}, ask: ['받은 열이 모두 일이 된다', '한 번 밀고 멈춘다'],
        a: {h: '한 번 밀고는<br>돌아오지 못해요', ui: {flow: 1, zero: 2}, p: ['처음 한 번은 잘 밀어요. 그런데 김이 뜨거운 채로 버티고 있어서 피스톤이 되돌아오지 못해요. 억지로 밀면 얻은 일을 다시 다 써야 해요.', '맞아요. 식지 않은 김을 억지로 밀어 넣으려면 얻은 일을 다시 다 써야 해요. 그래서 열을 모두 일로 바꾸는 열기관은 만들 수 없어요. <b>열역학 제2법칙</b>']},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `받은 열의 ${num(s.r)}%를 버리면<br>${num(cE(s))}%가 일이 돼요`, p: '받은 열과 버리는 몫을 바꿔 보세요. 열을 더 많이 넣으면 일은 늘지만 열효율은 그대로예요. <b>열효율 = 일 ÷ 받은 열</b>',
        s: S1({r: 60}), b: {Q: 1000, r: 80}, ui: {flow: 3, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '800 J을 받아 600 J을 버린<br>기관의 열효율은?', p: '열기관이 한 번 도는 동안 받은 열과 버린 열이에요.',
            s: S1({Q: 800, r: 75}), b: {Q: 800, r: 75}, show: ['c'], fix: 1, ui: {flow: 2}, after: {flow: 3}, then: m => { m.t = 0; }, ask: ['25%', '33%', '75%'], ok: 0,
            yes: '맞았어요. 25%예요', yp: '한 일은 800 − 600 = 200 J이에요. 받은 열 800 J으로 나누면 200 ÷ 800 = 0.25예요.',
            why: ['', '한 일을 버린 열로 나눈 값이에요. 받은 열로 나눠야 해요.', '버린 열의 몫이에요. 일이 된 몫을 구해 보세요.'],
          },
          {
            h: '열을 2배로 넣으면<br>열효율은 어떻게 될까요?', p: '버리는 몫은 70%로 똑같아요. 받은 열만 500 J에서 1000 J로 늘려요.',
            s: S1(), b: {Q: 500, r: 70}, act: 'Q', show: ['c', 'W'], fix: 1, ui: {flow: 3}, ask: ['2배가 된다', '그대로다', '절반이 된다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: '일은 150 J에서 300 J로 2배가 되지만 받은 열도 2배예요. 나눈 값은 똑같이 30%&NoBreak;예요.',
            why: ['2배가 되는 것은 한 일이에요. 열효율은 일을 받은 열로 나눈 값이에요.', '', '열을 많이 넣는다고 버리는 몫이 커지지는 않아요.'],
          },
          {
            h: '상자를 400 J 높이의<br>선반에 딱 맞춰 올리세요', p: '받은 열은 1000 J이에요. 버리는 몫을 맞추고 기관을 돌려 보세요.',
            s: S1({r: 80}), b: {Q: 1000, r: 80}, show: ['c'], fix: ['Q'], ui: {flow: 3, goal: 400, wait: 1, k: 1}, btn: '돌리기', throw: m => { m.t = 0; return 4; }, after: {wait: 0, lift: 1},
            ok: m => m.s.r === 60, yes: '맞았어요. 60%를 버려요', yp: '1000 − 600 = 400 J이에요. 열효율은 40%지요.',
            no: ({s}) => (s.r > 60 ? `${J(cW(s))}만 일이 되어 선반에 못 미쳤어요. 버리는 몫을 줄여 보세요.` : `${J(cW(s))}이나 일해서 선반을 지나쳤어요. 버리는 몫을 늘려 보세요.`),
          },
        ],
      },
    ],
    touch(m) { if (m.ui.lift !== 1) m.t = 0; },
    /* 찬물 관의 밸브를 옆으로 끌면 버리는 몫이 바뀐다 */
    knobs(m) { if (!m.ui.k) return []; const E = eng(m); return [{id: 'r', x: E.cx - cQ(m.s) * E.k / 2 - (m.small ? 14 : 22), y: (E.yc + E.ch / 2 + E.yb - (m.small ? 36 : 74)) / 2, r: 32}]; },
    pull(m, id, x) { const E = eng(m); m.set({r: clamp(round((E.cx - (m.small ? 14 : 22) - x) * 2 / E.k / m.s.Q * 20) * 5, 40, 90)}, 'r'); },
    draw(g, w, h, m) {
      const G = geo(m), {ui} = m;
      room(g, w, h, m, G, !!ui.car);
      if (ui.car) return petrol(g, m);
      if (ui.cmp) return compare(g, m);
      engine(g, m);
      for (const k of heat.knobs(m)) pen.knob(g, k.x, k.y, SHARE, 'x', m.hot === k.id || m.hold === k.id, m.small ? 11 : 14);
    },
  };

  /* ══ 2. 영구기관 ══ */
  const pD = s => M.drain(s.f, s.u), pN = s => (pD(s) ? M.turns(s.E, pD(s)) : 999), RATE = 2;
  const lay = m => { const G = geo(m), {small, ui} = m, tk = ui.tank ? (small ? 116 : 232) : 0; return {...G, mx: G.x0 + (G.W - tk) / 2, mw: G.W - tk, my: G.top + G.H * .5, jx: G.x1 - tk / 2 - (small ? 0 : 4), jw: small ? 76 : 136, jy: G.top + (small ? 6 : 18), jh: G.H * (small ? .5 : .54)}; };
  /* 에너지 물통: 꼭지 둘로 새어 나간다 */
  const jar = (g, m, L, left) => {
    const {s, small, fs, t, ui, w} = m, {jx, jw, jy, jh, yb, q} = L, x = jx - jw / 2, y1 = jy + jh, lv = left / 200, run = left > .4, Y = y1 - (jh - 8 * q) * lv;
    pen.box(g, x - 4 * q, jy - 5 * q, jw + 8 * q, 9 * q, 3, '#93a5b7');
    pen.box(g, x, jy, jw, jh, small ? 7 : 13, 'rgba(255,255,255,.75)');
    g.save(); g.beginPath(); g.roundRect(x + 2, jy + 2, jw - 4, jh - 4, small ? 6 : 11); g.clip();
    const P = [[x, y1]]; for (let i = 0; i <= 16; i++) P.push([x + jw * i / 16, Y + (run ? sin(i * .8 + t * 3) * 2 * q : 0)]); P.push([x + jw, y1]);
    pen.area(g, P, '#f2a63e');
    g.restore();
    g.strokeStyle = '#93a5b7'; g.lineWidth = small ? 2 : 3.4; g.beginPath(); g.roundRect(x, jy, jw, jh, small ? 7 : 13); g.stroke();
    pen.text(g, '남은 에너지', jx, jy + (small ? 14 : 24), small ? 13 : 15, {c: C.soft, halo: 4});
    pen.text(g, `${num(left)} J`, jx, max(jy + (small ? 32 : 52), min(y1 - (small ? 11 : 18), Y + (small ? 12 : 22))), small ? 15 : 21, {w: 600, c: '#7a4300', halo: 5});
    const taps = [['f', jx - jw * .3, RUB, '마찰'], ['u', jx + jw * .3, WORK, '일']];
    for (const [id, X, c, n] of taps) {
      const v = s[id], y = y1 + (small ? 9 : 20), d = v / 20 * (small ? 9 : 18);
      pen.line(g, [[X, y1], [X, y]], '#7d8995', small ? 8 : 15);
      pen.line(g, [[X - (small ? 6 : 11), y1 + (small ? 4 : 9)], [X + (small ? 6 : 11), y1 + (small ? 4 : 9)]], c, small ? 3 : 6);
      if (v && run) { pen.line(g, [[X, y + 2], [X, yb - 2]], c, max(1.4, d)); oval(g, X, yb, (small ? 12 : 26) * (.5 + v / 28), small ? 2.4 : 5, c); }
      const ty = ui.k ? y1 + (small ? 66 : 122) : y1 + (small ? 34 : 66);
      pen.chip(g, `${n} ${num(v)} J`, jx + (id === 'f' ? -1 : 1) * (small ? 2 : 6), min(ty, yb - (small ? 11 : 18)), small ? 13 : 15, {al: id === 'f' ? 'right' : 'left', c, W: w});
    }
  };
  /* 치우친 바퀴: a 는 돈 각 */
  const wheel = (g, m, L, a, o = {}) => {
    const {small, fs, w} = m, {mx, my, yb, top, H} = L, R = min(H * .3, L.mw * .27), cy = top + H * .5, n = 8, r = small ? 5.6 : 12;
    pen.line(g, [[mx - R * .55, yb], [mx, cy], [mx + R * .55, yb]], '#a07e5e', small ? 5 : 11);
    const P = i => { const q = a + i * TAU / n, b = M.ball(q); return [mx + sin(q) * R, cy - cos(q) * R, mx + b[0] * R, cy - b[1] * R]; };
    ring(g, mx, cy, R, '#8a6a46', small ? 5 : 10); ring(g, mx, cy, R * .3, '#8a6a46', small ? 3 : 5);
    for (let i = 0; i < n; i++) { const q = a + i * TAU / n; pen.line(g, [[mx, cy], [mx + sin(q) * R, cy - cos(q) * R]], '#b08d63', small ? 2.4 : 5); }
    if (o.trace) {
      const T = Array.from({length: 73}, (_, i) => { const b = M.ball(i * TAU / 72); return [mx + b[0] * R, cy - b[1] * R]; });
      pen.line(g, T.slice(0, 37), 'rgba(31,127,76,.45)', small ? 4 : 8); pen.line(g, T.slice(36), 'rgba(194,58,43,.4)', small ? 4 : 8);
      const x = R * 1.75; pen.arrow(g, mx + x, cy - R * .7, mx + x, cy + R * .7, GOOD, small ? 4 : 7); pen.arrow(g, mx - x, cy + R * .7, mx - x, cy - R * .7, RUB, small ? 4 : 7);
      pen.chip(g, '내려오며 얻어요', mx + x + (small ? 0 : 12), cy + R * .7 + (small ? 14 : 24), fs, {c: GOOD, W: w}); pen.chip(g, '올리며 다 써요', mx - x - (small ? 0 : 12), cy + R * .7 + (small ? 14 : 24), fs, {c: RUB, W: w});
    }
    for (let i = 0; i < n; i++) { const [x1, y1, x2, y2] = P(i), hot = o.trace && !i; pen.line(g, [[x1, y1], [x2, y2]], '#5a6673', small ? 2.4 : 5); pen.ball(g, x2, y2, r * (hot ? 1.25 : 1), hot ? '#e4523c' : '#7f8ea0'); pen.dot(g, x1, y1, small ? 2 : 4, '#36424e'); }
    pen.dot(g, mx, cy, small ? 5 : 10, '#c8402f');
    if (o.claim) {
      const b = M.ball(PI / 2), y = cy + (small ? 0 : 0);
      pen.span(g, mx, y, mx + b[0] * R, y, GOOD, small ? 2.4 : 4, small ? 4 : 7); pen.span(g, mx, y + (small ? 12 : 24), mx - R, y + (small ? 12 : 24), RUB, small ? 2.4 : 4, small ? 4 : 7);
      pen.chip(g, '멀어요', mx + b[0] * R + (small ? 8 : 18), y, fs, {al: 'left', c: GOOD, W: w}); pen.chip(g, '가까워요', mx - R - (small ? 10 : 20), y + (small ? 12 : 24), fs, {al: 'right', c: RUB, W: w});
      g.beginPath(); g.arc(mx, cy, R * 1.62, -PI * .42, -PI * .12); g.strokeStyle = HOT; g.lineWidth = small ? 3.6 : 7; g.stroke();
      const e = -PI * .12; pen.area(g, [[mx + R * 1.62 * cos(e) - (small ? 8 : 15), cy + R * 1.62 * sin(e) - 1], [mx + R * 1.62 * cos(e) + (small ? 6 : 12), cy + R * 1.62 * sin(e) - (small ? 3 : 6)], [mx + R * 1.62 * cos(e) + (small ? 2 : 4), cy + R * 1.62 * sin(e) + (small ? 9 : 17)]], HOT);
    }
  };
  /* 스스로 퍼 올리는 물레방아 */
  const mill = (g, m, L, a, o = {}) => {
    const {small, fs, w, t} = m, {mx, mw, yb, top, H, q} = L, R = min(H * .28, mw * .17), cx = mx - mw * .06, cy = yb - R - (small ? 24 : 50), ut = cy - R - (small ? 18 : 34), px = mx + mw * .3, wl = yb - (small ? 11 : 24), tt = still ? .5 : t;
    /* 아래 물 웅덩이와 위 물길 */
    pen.box(g, mx - mw * .42, wl - 4 * q, mw * .84, yb - wl + 4 * q, 4, '#a58a6d'); pen.box(g, mx - mw * .42 + 4 * q, wl, mw * .84 - 8 * q, yb - wl - 3 * q, 3, '#8cc3e2');
    pen.line(g, [[cx + R * .2, ut + (small ? 9 : 17)], [px + (small ? 9 : 18), ut + (small ? 9 : 17)]], '#a58a6d', small ? 4 : 8);
    pen.line(g, [[px + (small ? 9 : 18), ut - (small ? 3 : 6)], [px + (small ? 9 : 18), ut + (small ? 9 : 17)]], '#a58a6d', small ? 4 : 8);
    g.fillStyle = '#8cc3e2'; g.fillRect(cx + R * .22, ut + (small ? 1 : 3), px - cx - R * .22 + (small ? 6 : 13), small ? 6 : 11);
    /* 떨어지는 물 */
    const fx = cx + R * .1; pen.line(g, [[cx + R * .25, ut + (small ? 4 : 8)], [fx - R * .5, ut + (small ? 7 : 14)], [fx - R * .78, cy - R * .5]], '#74b5dd', small ? 6 : 13);
    pen.line(g, [[cx - R * 1.02, cy], [cx - R * .9, cy + R * .7], [cx - R * .75, wl]], 'rgba(116,181,221,.8)', small ? 6 : 13);
    /* 바퀴: 왼쪽으로 물이 떨어져 왼쪽이 내려간다 */
    ring(g, cx, cy, R, '#7b5a3a', small ? 4 : 8); ring(g, cx, cy, R * .74, '#7b5a3a', small ? 2.4 : 5);
    for (let i = 0; i < 10; i++) { const u = -a + i * TAU / 10, d = [cos(u), sin(u)]; pen.line(g, [[cx, cy], [cx + d[0] * R * .74, cy + d[1] * R * .74]], '#9c7a52', small ? 2 : 4); pen.line(g, [[cx + d[0] * R * .74, cy + d[1] * R * .74], [cx + d[0] * R * 1.02 + d[1] * R * .1, cy + d[1] * R * 1.02 - d[0] * R * .1]], '#7b5a3a', small ? 2.6 : 5); }
    pen.line(g, [[cx - R * .3, yb], [cx, cy], [cx + R * .3, yb]], '#a07e5e', small ? 4 : 8); pen.dot(g, cx, cy, small ? 5 : 10, '#c8402f');
    /* 퍼 올리는 나사 펌프와 벨트 */
    const y2 = wl - (small ? 4 : 8), r2 = small ? 8 : 16;
    for (const s of [-1, 1]) pen.line(g, [[cx, cy + s * (small ? 5 : 10)], [px, cy + s * r2 * .9]], '#5a6673', small ? 1.4 : 2.4);
    pen.box(g, px - (small ? 8 : 16), ut - 2, small ? 16 : 32, y2 - ut + (small ? 8 : 18), small ? 4 : 8, 'rgba(210,228,242,.9)');
    const hh = y2 - ut, st = small ? 15 : 30; for (let y = -((tt * (o.stop ? 0 : 30) * q) % st); y < hh; y += st) if (y > 0) { pen.line(g, [[px - (small ? 7 : 14), ut + y + st * .4], [px + (small ? 7 : 14), ut + y]], '#5a6673', small ? 2 : 4); pen.line(g, [[px - (small ? 5 : 10), ut + y + st * .22], [px + (small ? 3 : 7), ut + y + st * .02]], '#74b5dd', small ? 3 : 6); }
    pen.dot(g, px, cy, r2, '#8b98a5'); pen.dot(g, px, cy, small ? 3 : 6, '#dfe5ea');
    if (o.num) {
      const X = cx - R - (small ? 13 : 34); pen.arrow(g, X, ut + (small ? 6 : 12), X, wl, GOOD, small ? 4 : 7); pen.chip(g, '10 kg이 2 m 내려와요', X + (small ? 6 : 10), ut - (small ? 7 : 14), fs, {c: GOOD, W: w});
      const Z = px + (small ? 21 : 44); pen.arrow(g, Z, wl, Z, ut + (small ? 6 : 12), RUB, small ? 4 : 7); pen.chip(g, '9 kg만 올라가요', Z - (small ? 10 : 14), ut - (small ? 7 : 14), fs, {c: RUB, W: w});
      pen.chip(g, '얻은 일 200 J', cx, cy + R * .45, fs, {c: GOOD, W: w});
      pen.chip(g, '마찰 20 J', (cx + R + px) / 2 + (small ? 4 : 10), cy - (small ? 17 : 34), fs, {c: C.orangeT, W: w});
    }
  };
  /* 전동기와 발전기를 이은 장치 */
  const motor = (g, m, L, a, live, u) => {
    const {small, fs, w, t} = m, {mx, mw, yb, top, H, q} = L, cy = top + H * .56, bw = min(mw * .27, small ? 82 : 168), bh = small ? 56 : 116, xa = mx - mw * .25, xb = mx + mw * .25, on = live > .02;
    /* 받침과 축 */
    pen.box(g, mx - mw * .45, yb - (small ? 14 : 30), mw * .9, small ? 14 : 30, 4, '#b99a78');
    pen.box(g, xa, cy - (small ? 4 : 8), xb - xa, small ? 8 : 16, 2, '#9aa7b3');
    for (let i = 0; i < 9; i++) { const v = ((i / 9 + a / TAU * .5) % 1 + 1) % 1, x = xa + bw / 2 + (xb - xa - bw) * v; pen.line(g, [[x, cy - (small ? 4 : 8)], [x + (small ? 4 : 8), cy + (small ? 4 : 8)]], '#c8402f', small ? 2 : 4); }
    for (const [x, c, n] of [[xa, '#3f7fc0', '전동기'], [xb, '#3a9a68', '발전기']]) {
      pen.line(g, [[x - bw * .3, cy], [x - bw * .36, yb - (small ? 13 : 28)]], '#5a6673', small ? 5 : 10); pen.line(g, [[x + bw * .3, cy], [x + bw * .36, yb - (small ? 13 : 28)]], '#5a6673', small ? 5 : 10);
      pen.box(g, x - bw / 2, cy - bh / 2, bw, bh, small ? 9 : 18, c);
      for (let i = 0; i < 5; i++) pen.line(g, [[x - bw * .36 + i * bw * .18, cy - bh * .4], [x - bw * .36 + i * bw * .18, cy - bh * .24]], 'rgba(255,255,255,.4)', small ? 2 : 4);
      pen.text(g, n, x, cy + bh * .08, small ? 14 : 20, {halo: 0, c: '#fff', w: 600});
    }
    /* 전선: 발전기 → 전구 → 전동기 */
    const yw = cy - bh / 2 - (small ? 26 : 54), W = [[xb, cy - bh / 2], [xb, yw], [xa, yw], [xa, cy - bh / 2]];
    pen.line(g, W, '#4f5c69', small ? 2.4 : 4.6);
    if (on && !still) { const Lw = [cy - bh / 2 - yw, xb - xa, cy - bh / 2 - yw], all = Lw[0] * 2 + Lw[1]; for (let d = (t * 90 * q * (.3 + live)) % (26 * q); d < all; d += 26 * q) { const p = d < Lw[0] ? [xb, cy - bh / 2 - d] : d < Lw[0] + Lw[1] ? [xb - (d - Lw[0]), yw] : [xa, yw + d - Lw[0] - Lw[1]]; pen.dot(g, p[0], p[1], small ? 2 : 3.6, '#ffd24a'); } }
    const by = yw - (small ? 11 : 26), r = small ? 10 : 24, lit = u > 0 && on;
    if (lit) { const k = clamp(u / 20, .25, 1) * (.35 + live * .65), s = g.createRadialGradient(mx, by, r * .3, mx, by, r * 3.2); s.addColorStop(0, `rgba(255,214,80,${.75 * k})`); s.addColorStop(1, 'rgba(255,214,80,0)'); g.fillStyle = s; g.fillRect(mx - r * 3.3, by - r * 3.3, r * 6.6, r * 6.6); }
    pen.dot(g, mx, by, r, lit ? '#ffe486' : '#e4eaef'); ring(g, mx, by, r, '#9aa7b3', small ? 1.4 : 2.4); pen.box(g, mx - r * .42, by + r * .78, r * .84, r * .6, 2, '#7d8995');
    pen.line(g, [[mx - r * .35, by + r * .5], [mx - r * .15, by - r * .1], [mx + r * .15, by - r * .1], [mx + r * .35, by + r * .5]], lit ? '#d9820c' : '#9aa7b3', small ? 1.2 : 2.4);
  };
  /* 바퀴로 발전기를 돌리는 전기차 */
  const ev = (g, m, L, done) => {
    const {small, fs, w} = m, {x0, W, yb, q} = L, z = small ? W / 4.9 : W / 5.3, x = x0 + W * (small ? .95 : .94), y = yb + (small ? 1 : 3), t = still ? .5 : m.t, T = 9, k = done ? max(0, 1 - (t % (T + 2)) / T) : .8, X = v => x + v * z, Y = v => y + v * z;
    for (let i = 0; i < 6; i++) { const u = ((i / 6 - (done && k ? t * .16 : 0)) % 1 + 1) % 1; pen.box(g, x0 + W * u, yb + (small ? 7 : 18), W * .07, small ? 2 : 4, 1, '#fff'); }
    auto(g, x, y, z, '#d9ebe2', '#3a8a66', done && k ? t * 7 : 0, '#f1f8f4');
    pen.box(g, X(-2.75), Y(-.98), z * 1.15, z * .42, small ? 4 : 8, '#fff'); g.strokeStyle = '#4f5c69'; g.lineWidth = small ? 2 : 3.4; g.beginPath(); g.roundRect(X(-2.75), Y(-.98), z * 1.15, z * .42, small ? 4 : 8); g.stroke(); pen.box(g, X(-1.6), Y(-.85), z * .06, z * .16, 1, '#4f5c69');
    if (k > .02) pen.box(g, X(-2.75) + 3, Y(-.98) + 3, (z * 1.15 - 6) * k, z * .42 - 6, small ? 2 : 5, k > .3 ? '#5dbb7c' : '#e4523c');
    pen.text(g, `배터리 ${num(k * 100)}%`, X(-2.17), Y(-.77), small ? 13 : 16, {w: 600, halo: 4});
    const P1 = [[X(-1.62), Y(-.7)], [X(-1.3), Y(-.6)], [X(-.95), Y(-.42)]], P2 = [[X(-3.2), Y(-.45)], [X(-3.05), Y(-.72)], [X(-2.78), Y(-.78)]];
    band(g, P1, z * .15, WORK, m, {a: .8, go: done ? 1 : 0}); band(g, P2, z * (done ? .06 : .1), GOOD, m, {a: .85, go: done ? 1 : 0});
    pen.dot(g, X(-3.2), Y(-.5), z * .16, '#3a9a68'); ring(g, X(-3.2), Y(-.5), z * .16, '#fff', small ? 1.4 : 2.4);
    pen.chip(g, '발전기', X(-3.45), Y(-1.32), fs, {c: GOOD, W: w}); pen.line(g, [[X(-3.35), Y(-1.2)], [X(-3.22), Y(-.68)]], GOOD, small ? 1.4 : 2);
    if (done) { pen.chip(g, '나가는 전기', X(-.95), Y(-1.32), fs, {c: WORK, W: w}); pen.chip(g, '돌아오는 전기는 더 적어요', X(-2.6), Y(-1.82), fs, {c: GOOD, W: w}); }
  };
  /* 바닷물의 열로 간다는 배 */
  const ship = (g, w, h, m, done) => {
    const {A, small, fs} = m, x0 = A.x0, W = w - x0, sea = A.y0 + (h - A.y0) * .56, q = small ? .5 : 1, t = still ? .6 : m.t, cx = x0 + W * .5, bob = still ? 0 : sin(t * 1.3) * 3 * q;
    pen.fade(g, 0, 0, w, sea, '#d5e9f8', '#f7fbfe');
    for (const [k, y] of [[.15, .2], [.82, .32]]) for (const [a, b, r] of [[-22, 4, 12], [-6, -3, 17], [13, 0, 14]]) pen.dot(g, x0 + W * k + a * q, sea * y + 30 * q + b * q, r * q, '#fff');
    /* 배 */
    const Y = sea + bob, z = small ? .52 : 1.12, S = (a, b) => [cx + a * z, Y + b * z];
    pen.area(g, [S(-215, -48), S(225, -62), S(172, 46), S(-178, 46)], '#c8533f'); pen.area(g, [S(-190, 12), S(189, 12), S(172, 46), S(-178, 46)], '#8d3527');
    pen.box(g, S(-128, 0)[0], S(0, -112)[1], 170 * z, 60 * z, 4, '#fdf8f0'); pen.box(g, S(-96, 0)[0], S(0, -148)[1], 86 * z, 38 * z, 4, '#f3e6d2'); for (let i = 0; i < 5; i++) pen.dot(g, S(-104 + i * 31, 0)[0], S(0, -84)[1], 8 * z, '#8cc3e2');
    pen.box(g, S(66, 0)[0], S(0, -122)[1], 34 * z, 66 * z, 3, '#46596a');
    /* 바다 */
    const P = [[0, h]]; for (let x = 0; x <= w + 12; x += 12) P.push([x, sea + 14 * q + sin(x * .03 / q + t * 1.6) * 4 * q]); P.push([w, h]);
    g.save(); g.globalAlpha = .82; pen.area(g, P, '#4f9fcf'); g.restore();
    /* 기관과 프로펠러 */
    const ex = S(-10, 0)[0], ey = S(0, 34)[1], pr = S(-196, 0)[0], py = S(0, 40)[1], k = (small ? .5 : 1);
    band(g, [[ex + 6 * k, h - 8 * k], [ex + 6 * k, ey + 16 * k]], 54 * k, HOT, m, {a: .9});
    band(g, [[ex, ey], [pr + 8 * k, py]], (done ? 54 : 54) * k, WORK, m, {a: .8, go: 1});
    pen.box(g, ex - 46 * k, ey - 34 * k, 104 * k, 62 * k, 8 * k, '#5a6673'); pen.text(g, '기관', ex + 6 * k, ey - 3 * k, small ? 14 : 20, {halo: 0, c: '#fff', w: 600});
    for (const s of [0, PI]) oval(g, pr, py + sin(t * 9 + s) * 17 * k, 7 * k, 20 * k * abs(sin(t * 9 + s)) + 2, '#d9dfe5'); pen.dot(g, pr, py, 7 * k, '#8b98a5');
    pen.chip(g, '바닷물의 열 1000 J', ex + (small ? 24 : 52), h - (small ? 16 : 34), fs, {al: 'left', c: HOTT, W: w}); pen.chip(g, '일 1000 J', (ex + pr) / 2 - 10 * k, ey + (small ? 27 : 56), fs, {c: WORK, W: w});
    if (done) { const vx = ex + 118 * k; pen.line(g, [[ex + 56 * k, ey], [vx + 60 * k, ey]], '#c4ccd5', 14 * k); pen.text(g, '✕', vx + 74 * k, ey, small ? 17 : 32, {c: RUB, w: 700, hc: '#fff', halo: 6}); pen.chip(g, '버리는 열 0 J', vx + (small ? 40 : 84), ey - (small ? 26 : 50), fs, {c: LOST, W: w}); }
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 90, 0, A.x0, 0); s.addColorStop(0, 'rgba(254,254,254,1)'); s.addColorStop(1, 'rgba(254,254,254,0)'); g.fillStyle = '#fefefe'; g.fillRect(0, 0, A.x0 - 89, h); g.fillStyle = s; g.fillRect(A.x0 - 90, 0, 90, h); }
  };
  const forever = {
    k: '영구기관', nick: '영원히 도는 기계',
    s: S2(), b: S2(), act: 'f', cols: '1.1fr 1.15fr 1.2fr',
    n: {
      f: {i: 1, at: [0, 0], n: '한 바퀴마다 마찰로 잃는 에너지', u: 'J', min: 0, max: 20, step: 2, c: RUB},
      u: {i: 1, at: [0, 1], n: '한 바퀴마다 시키는 일', u: 'J', min: 0, max: 20, step: 2, c: WORK},
      p: {at: [1, 0], n: '한 바퀴마다 빠지는 에너지', u: 'J', c: LOST, f: pD, e: s => `${tint(RUB, J(s.f))} + ${tint(WORK, J(s.u))}`},
      E: {i: 1, at: [1, 1], n: '처음 준 에너지', u: 'J', min: 50, max: 200, step: 10, x0: 0, c: HOT, t: HOTT},
      N: {at: [2, .5], n: '멈출 때까지', u: '바퀴', un: s => (pD(s) ? '바퀴' : ''), d: 1, c: C.ink, f: pN, fmt: (v, s) => (pD(s) ? trim(v) : '안 멈춰요'), tag: (s, b) => (!pD(s) || !pD(b) || pN(s) === pN(b) ? '' : Flow.times(pN(s) / pN(b))), hi: s => max(24, s.E / 6), lo: () => 0, e: s => (pD(s) ? `${tint(HOTT, J(s.E))} ÷ ${tint(LOST, J(pD(s)))}` : '빠지는 에너지가 없어요')},
    },
    l: [['f', 'p'], ['u', 'p'], ['p', 'N', '바퀴마다 이만큼 줄어요'], ['E', 'N']],
    steps: [
      {
        k: '예상', h: '한쪽으로 치우친 이 바퀴는<br>영원히 돌까요?', p: '오른쪽 구슬은 축에서 멀고 왼쪽 구슬은 가까워요. 그래서 늘 오른쪽이 더 세게 끌어 내린다는 발명품이에요. 손으로 한 번 밀어 봤어요.',
        s: S2(), show: [], fix: 1, ui: {m: 0, claim: 1}, ask: ['영원히 돈다', '점점 빨라진다', '돌다가 멈춘다'],
        a: {h: '몇 바퀴 돌다가<br>멈춰 서요', show: ['N'], ui: {m: 0, tank: 1, run: 1}, p: ['오른쪽 구슬이 더 먼 것은 맞아요. 그런데 그 구슬도 왼쪽으로 돌아가 다시 올라와야 해요. 얻은 만큼 도로 써 버려요.', '빨라지려면 어디선가 에너지가 들어와야 해요. 이 바퀴에 들어온 것은 처음 손으로 민 100 J뿐이에요.', '맞아요. 800년도 더 전부터 많은 사람이 이런 바퀴를 생각해 냈지만 계속 돈 것은 하나도 없어요.']},
        go: '왜 멈출까요?',
      },
      {
        k: '한 바퀴', h: '한 바퀴 돌면 구슬은<br>처음 높이로 돌아와요', p: '내려온 구슬은 반드시 다시 올라와야 해요. 내려오며 얻은 에너지를 올리는 데 다 써서 남는 것이 없어요. 팔의 길이나 모양을 바꿔도 마찬가지예요.',
        s: S2(), show: [], lit: [], fix: 1, ui: {m: 0, trace: 1},
      },
      {
        k: '마찰', h: '그사이 마찰이<br>에너지를 조금씩 빼 가요', p: '처음 밀어 준 100 J에서 한 바퀴마다 10 J씩 열이 되어 새어 나가요. 10바퀴면 바닥나요. 물통에 새로 들어오는 것은 없어요.',
        s: S2(), show: ['p', 'N'], lit: ['f', 'p', 'N', 'E'], fix: 1, ui: {m: 0, tank: 1, run: 1},
      },
      {
        k: '물레방아', h: '내려온 물의 힘으로<br>그 물을 다 올릴 수는 없어요', p: '물 10 kg이 2 m 내려오며 하는 일은 200 J이고, 10 kg을 2 m 올리는 데도 꼭 200 J이 들어요. 마찰로 20 J을 잃으면 9 kg만 올라가요. 돌수록 위쪽 물이 말라요.',
        s: S2(), show: ['p'], lit: [], fix: 1, ui: {m: 1},
      },
      {
        k: '일 시키기', h: '마찰이 0이라고 해도<br>일을 시키면 멈춰요', p: '발전기의 전기로 전동기를 돌리고, 그 전동기로 다시 발전기를 돌려요. 전구를 켜면 한 바퀴마다 20 J씩 빠져나가 5바퀴 만에 멈춰요. 에너지를 받지 않고 일하는 기계는 없어요. <b>에너지 보존 법칙</b>',
        s: {f: 0, u: 20, E: 100}, b: {f: 0, u: 20, E: 100}, act: 'u', lit: ['u', 'p', 'E', 'N'], fix: 1, ui: {m: 2, tank: 1, run: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (pD(s) ? `한 바퀴마다 ${J(pD(s))}씩 빠지면<br>${trim(pN(s))}바퀴 만에 멈춰요` : '빠지는 에너지가 0이면<br>돌기만 하고 일은 못 해요'), p: '물통 꼭지의 손잡이를 끌어 보세요. 마찰을 줄이거나 처음에 세게 돌려도 멈추는 때가 늦어질 뿐이에요. 마찰이 꼭 0인 기계는 만들 수도 없어요.',
        s: {f: 6, u: 4, E: 100}, b: {f: 10, u: 10, E: 100}, ui: {m: 2, tank: 1, run: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '바퀴로 발전기를 돌려 충전하면<br>전기차는 계속 달릴까요?', p: '뒷바퀴에 발전기를 달아 달리면서 배터리를 채운다는 발명품이에요. 플러그를 꽂을 필요가 없대요.',
            s: S2(), show: [], lit: [], keep: 1, fix: 1, ui: {m: 3}, after: {m: 4}, then: m => { m.t = 0; }, ask: ['쓴 만큼 채워져 계속 달린다', '발전기를 더 크게 달면 계속 달린다', '배터리가 결국 바닥난다'], ok: 2,
            yes: '맞았어요.<br>결국 바닥나요', yp: '발전기를 돌리는 만큼 차를 미는 데 전기가 더 들어요. 되돌아오는 전기는 쓴 것보다 늘 적어요. 다만 브레이크를 밟을 때 열로 버릴 에너지를 되받는 것은 쓸모가 있어서 실제 전기차도 그렇게 해요.',
            why: ['발전기는 공짜로 돌지 않아요. 발전기를 돌리는 힘은 어디서 올까요?', '더 큰 발전기는 돌리기도 더 힘들어요. 차가 그만큼 더 무겁게 끌려요.', ''],
          },
          {
            h: '바닷물의 열을 모두 일로 바꿔<br>가는 배는 왜 안 될까요?', p: '바닷물에는 어마어마한 열이 있어요. 이 배는 바닷물의 열 1000 J을 받아 1000 J의 일을 한대요.',
            s: S2(), show: [], lit: [], keep: 1, fix: 1, ui: {m: 5}, after: {m: 6}, ask: ['없던 에너지를 만들어 내서', '버리는 열이 하나도 없어서', '바닷물에는 열이 없어서'], ok: 1,
            yes: '맞았어요. 열을 버리지 않는<br>열기관은 없어요', yp: '받은 만큼만 일하니 에너지 보존 법칙에는 맞아요. 하지만 열기관은 더 차가운 곳에 열을 버려야 돌아요. 배 둘레는 모두 온도가 같은 바닷물이라 버릴 곳이 없어요. <b>열역학 제2법칙</b>',
            why: ['1000 J을 받아 1000 J을 썼어요. 에너지의 양은 딱 맞아요.', '', '미지근한 물에도 열은 있어요. 양도 아주 많고요.'],
          },
          {
            h: '꼭 10바퀴 돌고 멈추게<br>마찰을 맞추세요', p: '처음 준 에너지는 100 J이고 전구가 한 바퀴마다 4 J씩 써요.',
            s: {f: 14, u: 4, E: 100}, b: {f: 14, u: 4, E: 100}, show: [], fix: ['u', 'E'], ui: {m: 2, tank: 1, run: 1, k: 2, wait: 1}, btn: '돌리기', throw: m => { m.t = 0; return 4.9; },
            ok: m => m.s.f === 6, yes: '맞았어요. 6 J이에요', yp: '10바퀴에 100 J을 다 쓰려면 한 바퀴마다 10 J씩 빠져야 해요. 전구가 4 J을 쓰니 마찰은 6 J이에요.',
            no: ({s}) => (s.f > 6 ? `${trim(pN(s))}바퀴 만에 멈췄어요. 마찰을 줄여 보세요.` : `${trim(pN(s))}바퀴나 돌았어요. 마찰을 늘려 보세요.`),
          },
        ],
      },
    ],
    touch(m) { m.t = 0; },
    knobs(m) {
      const {ui, small, s} = m;
      if (!ui.k) return [];
      const L = lay(m), y0 = L.jy + L.jh + (small ? 22 : 38), k = small ? 1.3 : 2.6, one = (id, d) => ({id, x: L.jx + d * (L.jw * .3 + (small ? 15 : 34)), y: y0 + s[id] * k, r: 30});
      return ui.k === 2 ? [one('f', -1)] : [one('f', -1), one('u', 1)];
    },
    pull(m, id, x, y) { const L = lay(m), y0 = L.jy + L.jh + (m.small ? 22 : 38), k = m.small ? 1.3 : 2.6; m.set({[id]: clamp(round((y - y0) / k / 2) * 2, 0, 20)}, id); m.t = 0; },
    drop(m) { m.t = 0; },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m;
      if (ui.m >= 5) return ship(g, w, h, m, ui.m === 6);
      const L = lay(m), D = pD(s), N = pN(s);
      room(g, w, h, m, L, ui.m === 3 || ui.m === 4);
      if (ui.m === 3 || ui.m === 4) return ev(g, m, L, ui.m === 4);
      /* 회전: 바퀴마다 같은 양이 빠지면 고르게 느려진다 */
      const n0 = ui.wait === 0 && D ? 2 * N / 4.5 : RATE, end = D ? 2 * N / n0 : 1e9;
      const wait = ui.wait === 1 || m.hold, tt = wait ? 0 : ui.wait === 0 ? m.t : D ? m.t % (end + 2.2) : m.t, S = ui.run ? M.spin(s.E, D, still && !wait ? end * .5 : tt, n0) : {n: 0, left: s.E, rate: 0};
      const a = ui.trace ? (still ? .9 : m.t * .8) : ui.claim ? .2 : S.n * TAU;
      if (ui.m === 1) mill(g, m, L, still ? .3 : m.t * 1.1, {num: 1});
      else if (ui.m === 2) motor(g, m, L, a, S.rate / n0, s.u);
      else wheel(g, m, L, a, ui);
      if (ui.tank) {
        jar(g, m, L, S.left);
        const stop = D && S.left < .4 && !wait;
        pen.chip(g, stop ? `${trim(N)}바퀴에서 멈췄어요` : `${num(floor(S.n + 1e-6))}바퀴`, L.mx, L.top + (small ? 12 : 22), fs + (small ? 0 : 2), {c: stop ? RUB : C.ink, W: w});
      }
      for (const k of forever.knobs(m)) pen.knob(g, k.x, k.y, k.id === 'f' ? RUB : WORK, 'y', m.hot === k.id || m.hold === k.id, small ? 10 : 13);
    },
  };
  Flow.add('P16-01', {parts: [heat, forever]});
})();
