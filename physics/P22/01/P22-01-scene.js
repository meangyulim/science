/* P22-01 저항의 연결과 소비 전력
   ① 전구: 6 V 전지에 똑같은 6 Ω 전구를 직렬 또는 병렬로 하나씩 더 단다.
   ② 집 안의 콘센트: 220 V 멀티탭에 기구를 꽂을수록 멀티탭의 전선에 전류가 모인다. 기구 위를 눌러 켜고 끌 수 있다.
   계산은 P22-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.P22_01;
  const {min, max, abs, round, floor, PI, sin, cos, hypot} = Math;
  const VOL = C.blue, CUR = C.orange, CURT = C.orangeT, RES = '#7b5a2e', PW = C.plum, GREY = '#76838f', WIRE = '#5d6a76', HOTC = C.red;
  const won = v => num(v).replace(/\B(?=(\d{3})+$)/g, ',');
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, m, h, c = '252,251,254') => {
    const {A} = m;
    if (!A.x0) return;
    const s = g.createLinearGradient(A.x0 - 80, 0, A.x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, A.x0 - 79, h);
    g.fillStyle = s; g.fillRect(A.x0 - 80, 0, 90, h);
  };
  const desk = (g, w, h, m, y) => {
    pen.fade(g, 0, 0, w, h, '#e4def5', '#f7f4fd');
    pen.fade(g, 0, y, w, h - y, '#e6d8c3', '#d9c8ad');
    g.fillStyle = '#c8b392'; g.fillRect(0, y, w, m.small ? 2 : 3);
    veil(g, m, h);
  };
  /* 꺾은 전선을 따라 움직이는 전하 */
  const flow = (g, pts, c, small) => {
    const seg = pts.slice(1).map((p, i) => hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = seg.reduce((a, b) => a + b, 0), n = max(1, round(tot / (small ? 22 : 38)));
    for (let i = 0; i < n; i++) {
      let a = ((i * tot / n + c) % tot + tot) % tot, z = 0;
      while (a > seg[z] && z < seg.length - 1) a -= seg[z++];
      const u = a / (seg[z] || 1), x = mix(pts[z][0], pts[z + 1][0], u), y = mix(pts[z][1], pts[z + 1][1], u);
      pen.dot(g, x, y, small ? 3 : 5, CUR); pen.dot(g, x, y, small ? 1.6 : 3, '#ffe9d2');
    }
  };

  /* ═══ ① 전구 ═══ */
  /* 소켓에 꽂은 전구. (x, y) 는 소켓의 가운데, b 밝기 0~1, up 빠져나온 정도 */
  const bulb = (g, x, y, r, b, up = 0, t = '') => {
    const cy = y - 1.85 * r - up;
    pen.box(g, x - 1.08 * r, y - .34 * r, 2.16 * r, .68 * r, r * .16, '#4a5663');
    pen.box(g, x - .5 * r, y - .62 * r, r, .36 * r, r * .08, '#2f3a44');
    if (t) pen.text(g, t, x, y + .02 * r, max(13, r * .42), {halo: 0, c: '#fff', w: 600});
    if (b > .02) {
      const G = r * (1.5 + 1.75 * b), s = g.createRadialGradient(x, cy, r * .3, x, cy, G);
      s.addColorStop(0, `rgba(255,206,64,${.3 + .6 * b})`); s.addColorStop(.5, `rgba(255,214,92,${.08 + .34 * b})`); s.addColorStop(1, 'rgba(255,220,110,0)');
      pen.dot(g, x, cy, G, s);
    }
    /* 나사 */
    pen.box(g, x - .4 * r, y - 1.12 * r - up, .8 * r, .62 * r, r * .1, '#b9c2cb');
    for (let i = 0; i < 3; i++) pen.line(g, [[x - .4 * r, y - (.98 - i * .17) * r - up], [x + .4 * r, y - (1.04 - i * .17) * r - up]], '#8794a0', max(1, r * .05));
    /* 유리 */
    const s = g.createRadialGradient(x - r * .3, cy - r * .35, r * .1, x, cy, r);
    s.addColorStop(0, '#fff'); s.addColorStop(1, b > .02 ? `rgb(255,${round(mix(246, 212, b))},${round(mix(226, 92, b))})` : '#e2e7ee');
    g.beginPath(); g.arc(x, cy, r, .68 * PI, 2.32 * PI); g.lineTo(x + .34 * r, y - 1.08 * r - up); g.lineTo(x - .34 * r, y - 1.08 * r - up); g.closePath();
    g.fillStyle = s; g.fill(); g.strokeStyle = '#8794a0'; g.lineWidth = max(1.6, r * .06); g.stroke();
    pen.line(g, [[x - .2 * r, y - 1.1 * r - up], [x - .42 * r, cy]], '#9aa6b0', max(1, r * .05)); pen.line(g, [[x + .2 * r, y - 1.1 * r - up], [x + .42 * r, cy]], '#9aa6b0', max(1, r * .05));
    pen.line(g, Array.from({length: 25}, (_, i) => [x - r * .42 + i / 24 * r * .84, cy + sin(i / 24 * PI * 6) * r * .18]), b > .02 ? `rgb(${round(mix(190, 235, b))},${round(mix(110, 120, b))},20)` : '#7b8792', max(1.5, r * .075));
  };
  const pack = (g, x, y, r) => {
    const w = 2.7 * r, h = 1.15 * r;
    pen.box(g, x, y - h / 2, w, h, r * .14, '#33414d');
    for (let i = 0; i < 2; i++) { const yy = y - h / 2 + h * (.09 + i * .44); pen.box(g, x + w * .06, yy, w * .84, h * .38, r * .08, i ? '#e0a63a' : '#3f8f6b'); pen.box(g, x + w * (i ? .9 : .02), yy + h * .1, w * .045, h * .18, 1, '#c4ced6'); }
    pen.text(g, '6 V', x + w * .5, y, max(13.5, r * .5), {c: C.ink, w: 600, halo: r > 24 ? 6 : 4});
  };
  /* 전구 회로 하나. R {x0, x1, y, r, d 칸 사이}. o {c 연결, n 개수, p 전구마다의 전력, on, out 뺀 전구, t 소켓 글, key 전하 셈} */
  const circuit = (g, m, R, o) => {
    const {small} = m, {x0, y, r, d} = R, {c, n, on = 1, out = -1} = o, par = c === 1, sx = i => x0 + 3.9 * r + i * d, yt = y - 4.35 * r, yb = y + 1.75 * r, w = small ? 2.6 : 4.4, last = sx(n - 1), xr = par ? last + 1.75 * r : last + 1.9 * r, live = on && (par || out < 0);
    const bx = x0 + .55 * r, be = bx + 2.7 * r, W = p => pen.line(g, p, WIRE, w);
    const open = !on;
    /* 전선 */
    const L = [];
    if (par) {
      W([[bx, yb], [x0, yb], [x0, yt], [sx(n - 1) - 1.4 * r, yt]]); W([[be, yb], [sx(n - 1) + 1.4 * r, yb]]);
      for (let i = 0; i < n; i++) {
        W([[sx(i) - 1.4 * r, yt], [sx(i) - 1.4 * r, y], [sx(i) - r, y]]); W([[sx(i) + r, y], [sx(i) + 1.4 * r, y], [sx(i) + 1.4 * r, yb]]);
        if (i !== out) L.push([[bx, yb], [x0, yb], [x0, yt], [sx(i) - 1.4 * r, yt], [sx(i) - 1.4 * r, y], [sx(i) + 1.4 * r, y], [sx(i) + 1.4 * r, yb], [be, yb]]);
      }
    } else {
      W([[bx, yb], [x0, yb], [x0, y], [sx(0) - r, y]]);
      for (let i = 1; i < n; i++) W([[sx(i - 1) + r, y], [sx(i) - r, y]]);
      W([[last + r, y], [xr, y], [xr, yb], [be, yb]]);
      L.push([[bx, yb], [x0, yb], [x0, y], [xr, y], [xr, yb], [be, yb]]);
    }
    /* 전하는 굵기 대신 빠르기로 전류를 보여 준다 */
    const k = m.mem.c || 0;
    if (live) for (const p of L) flow(g, p, k * o.i * (small ? 26 : 48), small);
    /* 스위치 */
    const sy = y + .86 * r, q = r * .5;
    pen.line(g, [[x0, sy - q], [x0, sy + q]], '#f0ebfa', w + (small ? 5 : 8));
    const a = open ? -.62 : 0;
    pen.line(g, [[x0, sy + q], [x0 + sin(a) * 2 * q, sy + q - cos(a) * 2 * q]], '#c8402f', w * 1.15);
    pen.dot(g, x0, sy - q, w * .85, C.ink); pen.dot(g, x0, sy + q, w * .85, C.ink);
    pack(g, bx, yb, r);
    /* 전구 */
    for (let i = 0; i < n; i++) {
      const p = live && i !== out ? o.p[i % o.p.length] : 0, b = clamp((p / 6) ** .8, 0, 1);
      if (i === out) { pen.box(g, sx(i) - 1.08 * r, y - .34 * r, 2.16 * r, .68 * r, r * .16, '#4a5663'); pen.box(g, sx(i) - .5 * r, y - .62 * r, r, .36 * r, r * .08, '#2f3a44'); g.save(); g.beginPath(); g.rect(sx(i) - 2 * r, 0, 4 * r, y - .62 * r); g.clip(); bulb(g, sx(i), y, r, 0, r * 1.15 * (o.lift || 0)); g.restore(); }
      else bulb(g, sx(i), y, r, b, 0, o.t ? o.t[i] : '');
      if (o.chip && i !== out) pen.chip(g, o.chip(p, i), sx(i), y - 3.3 * r - (small ? 5 : 10), m.fs, {c: PW, W: m.w});
    }
    if (o.amp) pen.chip(g, o.amp, small ? be + .3 * r : x0 + 16, small ? yb + 1 : y + .72 * r - 6, m.fs, {al: 'left', c: CURT, W: m.w});
    return {sx, yt, yb, xr};
  };
  const geo = m => {
    const {w, h, A, small, ui} = m, x0 = A.x0 + (small ? 14 : 34), x1 = w - (small ? 10 : 30), H = h - A.y0, r = small ? clamp(H * .088, 15, 21) : clamp(H * .088, 30, 44);
    return {x0, x1, r, d: (x1 - x0 - 5.7 * r) / 3, y: A.y0 + H * (small ? .635 : .64)};
  };
  /* 좁은 문이 있는 길: 저항이 큰 곳을 좁은 통로로 */
  const lanes = (g, m, b, c) => {
    const {small} = m, [x, y, w, h] = b, par = c === 1, t = still ? 1 : m.t, px = small ? 13 : 16;
    card(g, x, y, w, h);
    pen.text(g, par ? '길이 둘' : small ? '좁은 곳이 둘' : '길 하나에 좁은 곳이 둘', x + w / 2, y + (small ? 15 : 26), px, {halo: 0, w: 600});
    const n = par ? 2 : 1, z = par ? 1 : 2, hh = small ? (par ? 25 : 40) : par ? 52 : 92, top = y + (small ? 32 : 58), gap = (h - (small ? 62 : 112)) / n;
    for (let i = 0; i < n; i++) {
      const cy = top + gap * (i + .5), a = x + (small ? 10 : 20), e = x + w - (small ? 10 : 20), nar = hh * .3, P = u => { let q = 1; for (let j = 0; j < z; j++) { const v = abs(u - (j + 1) / (z + 1)); q = min(q, clamp((v - .07) / .07, 0, 1)); } return mix(nar, hh, q) / 2; };
      const U = Array.from({length: 61}, (_, j) => j / 60);
      pen.area(g, [...U.map(u => [mix(a, e, u), cy - P(u)]), ...U.slice().reverse().map(u => [mix(a, e, u), cy + P(u)])], '#f3e2cb');
      for (const s of [-1, 1]) pen.line(g, U.map(u => [mix(a, e, u), cy + s * P(u)]), RES, small ? 2 : 3);
      const N = par ? 7 : 5;
      for (let j = 0; j < N; j++) { const u = (t * (par ? .22 : .11) + j / N + i * .06) % 1; pen.dot(g, mix(a, e, u), cy, small ? 3.4 : 6, CUR); }
      for (let j = 0; j < z; j++) pen.text(g, '6 Ω', mix(a, e, (j + 1) / (z + 1)), cy + hh * .5 + (small ? 4 : 6), small ? 13 : 15, {c: RES, w: 600, halo: 0});
    }
    pen.text(g, par ? '합치면 3 Ω' : '합치면 12 Ω', x + w / 2, y + h - (small ? 13 : 24), px + (small ? 0 : 1), {halo: 0, w: 600, c: RES});
  };
  /* 가로 전류, 세로 전압, 넓이가 전력 */
  const areas = (g, m, b, c) => {
    const {small} = m, [x, y, w, h] = b, par = c === 1, px = small ? 13 : 15, X0 = x + (small ? 34 : 62), Y0 = y + h - (small ? 34 : 56), uA = (w - (small ? 44 : 86)) / (par ? 2.05 : 1.15), uV = (h - (small ? 62 : 108)) / 6.2;
    card(g, x, y, w, h);
    pen.text(g, '넓이가 전력', x + w / 2, y + (small ? 14 : 25), px + (small ? 0 : 1), {halo: 0, w: 600, c: PW});
    const R = (a, v, i, col, st, dash) => { const p = [[X0 + a * uA, Y0], [X0 + (a + i) * uA, Y0], [X0 + (a + i) * uA, Y0 - v * uV], [X0 + a * uA, Y0 - v * uV]]; pen.area(g, p, col); pen.line(g, [...p, p[0]], st, small ? 1.6 : 2.4, dash); return [X0 + (a + i / 2) * uA, Y0 - v * uV / 2]; };
    if (par) {
      for (let i = 0; i < 2; i++) { const p = R(i, 6, 1, i ? 'rgba(160,58,148,.24)' : 'rgba(160,58,148,.36)', PW); pen.text(g, '6 W', p[0], p[1], small ? 15 : 20, {c: PW, w: 600, halo: 0}); }
      pen.text(g, small ? '1 A' : '전구 하나에 1 A', X0 + uA * .5, Y0 + (small ? 11 : 18), px, {halo: 0, c: CURT, w: 600}); pen.text(g, '1 A', X0 + uA * 1.5, Y0 + (small ? 11 : 18), px, {halo: 0, c: CURT, w: 600});
    } else {
      const q = R(0, 6, 1, 'rgba(120,132,145,.16)', '#9aa5af', [5, 4]); pen.text(g, small ? '하나 6 W' : '하나일 때 6 W', X0 + uA * (small ? .5 : .62), Y0 - 6 * uV + (small ? 14 : 26), px, {c: GREY, w: 600, halo: 0});
      const p = R(0, 3, .5, 'rgba(160,58,148,.36)', PW); pen.text(g, '1.5 W', p[0], p[1], small ? 13 : 18, {c: PW, w: 600, halo: 0});
      pen.text(g, '0.5 A', X0 + uA * .5, Y0 + (small ? 11 : 18), px, {halo: 0, c: CURT, w: 600}); pen.text(g, '1 A', X0 + uA, Y0 + (small ? 11 : 18), px, {halo: 0, c: GREY, w: 600});
      pen.text(g, '3 V', X0 - (small ? 5 : 9), Y0 - 3 * uV, px, {al: 'right', halo: 0, c: VOL, w: 600});
    }
    pen.text(g, '6 V', X0 - (small ? 5 : 9), Y0 - 6 * uV, px, {al: 'right', halo: 0, c: par ? VOL : GREY, w: 600});
    pen.line(g, [[X0, Y0 - 6.2 * uV], [X0, Y0], [x + w - (small ? 7 : 14), Y0]], '#8b97a2', 1.6);
  };
  /* 헤어드라이어의 속 */
  const dryer = (g, w, h, m) => {
    const {A, small, fs, ui} = m, hi = ui.dry === 2, t = still ? .4 : m.t, W = w - A.x0, z = small ? .5 : clamp(W / 840, .8, 1.05), x = A.x0 + W * (small ? .56 : .55), y = A.y0 + (h - A.y0) * (small ? .4 : .4), X = v => x + v * z, Y = v => y + v * z;
    desk(g, w, h, m, h - (small ? 18 : 40));
    /* 손잡이와 통 */
    pen.area(g, [[X(70), Y(60)], [X(158), Y(60)], [X(176), Y(236)], [X(98), Y(236)]], '#d6738f');
    pen.box(g, X(-190), Y(-86), 400 * z, 172 * z, 46 * z, '#e58aa3');
    pen.box(g, X(-206), Y(-70), 380 * z, 140 * z, 30 * z, '#fff6f8');
    for (let i = 0; i < 6; i++) pen.line(g, [[X(196), Y(-50 + i * 20)], [X(206), Y(-50 + i * 20)]], '#b9566f', 4 * z);
    /* 바람개비 */
    for (let i = 0; i < 3; i++) { const a = t * (hi ? 22 : 11) + i * 2.1; pen.line(g, [[X(118), Y(0)], [X(118 + 10 * cos(a)), Y(54 * sin(a))]], '#6b7884', 11 * z); }
    pen.dot(g, X(118), Y(0), 12 * z, '#3f4d59');
    /* 열선 둘 */
    [-34, 34].forEach((dy, i) => {
      const on = hi || i === 0, P = Array.from({length: 121}, (_, k) => { const u = k / 120; return [X(-150 + u * 200), Y(dy + 17 * sin(u * PI * 18))]; });
      if (on) pen.line(g, P, `rgba(255,120,60,${.3 + .08 * sin(t * 6)})`, 13 * z);
      pen.line(g, P, on ? '#e2502c' : '#9aa5af', 4.6 * z);
    });
    /* 전선: 강풍이면 둘 다 같은 220 V 에 */
    const lw = 4 * z;
    pen.line(g, [[X(50), Y(-34)], [X(82), Y(-34)], [X(82), Y(150)]], CUR, lw); pen.line(g, [[X(-150), Y(-34)], [X(-168), Y(-34)], [X(-168), Y(60)], [X(100), Y(60)], [X(100), Y(150)]], CUR, lw);
    pen.line(g, [[X(50), Y(34)], [X(82), Y(34)]], hi ? CUR : '#b8c1c9', lw, hi ? 0 : [6, 5]); pen.line(g, [[X(-150), Y(34)], [X(-168), Y(34)]], hi ? CUR : '#b8c1c9', lw, hi ? 0 : [6, 5]);
    /* 스위치 */
    pen.box(g, X(112), Y(118), 40 * z, 70 * z, 8 * z, '#fff'); pen.box(g, X(116), Y(hi ? 122 : 154), 32 * z, 30 * z, 6 * z, '#c23a2b'); if (!small) { pen.text(g, '강', X(168), Y(137), 15, {al: 'left', w: 600}); pen.text(g, '약', X(168), Y(170), 15, {al: 'left', w: 600}); }
    /* 바람 */
    for (let i = 0; i < 5; i++) { const q = (t * (hi ? 1.5 : .8) + i * .37) % 1, yy = Y(-52 + i * 26), l = (hi ? 74 : 44) * z, xx = X(-222) - q * 40 * z; g.save(); g.globalAlpha = 1 - q; pen.arrow(g, xx, yy, xx - l, yy, hi ? '#e2502c' : '#e79a72', hi ? 6 * z : 4 * z); g.restore(); }
    pen.chip(g, small ? '열선 둘' : '똑같은 열선 두 개', X(-50), Y(-86) - (small ? 14 : 24), fs, {c: '#b8422a', W: w});
    pen.chip(g, hi ? '강풍 2배' : '약풍 하나만', X(-236), Y(small ? 124 : 112), fs + (small ? 0 : 2), {al: small ? 'center' : 'left', c: PW, W: w});
  };

  /* 배수는 「3분의 1」처럼 읽히게 */
  const part = k => { const i = 1 / k; return i > 2.5 && abs(i - round(i)) < .01 ? `${round(i)}분의 1` : Flow.times(k); };
  const ratio = f => (s, b) => (s.n === b.n && s.c === b.c ? '' : part(f(s) / f(b)));
  const nice = v => trim(v, 2), cnt = s => max(1, s.n), P1 = s => M.each(s.c, cnt(s)), I = s => M.current(s.c, cnt(s));
  const lamps = {
    k: '전구', nick: '전구를 더 잇기',
    s: {c: 1, n: 2}, b: {c: 1, n: 1}, act: 'n', cols: '1.05fr .95fr 1fr 1.15fr', fork: 'I',
    n: {
      c: {i: 1, at: [0, 0], n: '잇는 방법', opts: ['직렬', '병렬'], c: '#5d6a76'},
      n: {i: 1, at: [0, 1], n: '전구의 수', u: '개', min: 1, max: 4, step: 1, x0: 1, c: '#a86a00'},
      R: {at: [1, .5], n: '합성 저항', u: 'Ω', d: 1, fmt: v => trim(v, 1), c: RES, f: s => M.total(s.c, cnt(s)), tag: ratio(s => M.total(s.c, cnt(s))), e: s => (s.n < 1.5 ? '전구 하나 6 Ω' : s.c ? `6 Ω ÷ ${num(s.n)}` : `6 Ω × ${num(s.n)}`)},
      I: {at: [2, .5], n: '전지에서 나오는 전류', u: 'A', d: 2, fmt: nice, c: CUR, t: CURT, f: I, tag: ratio(s => I(s)), e: s => `${tint(VOL, '6 V')} ÷ ${tint(RES, trim(M.total(s.c, cnt(s)), 1) + ' Ω')}`},
      p: {at: [3, 0], n: '전구 하나의 소비 전력', u: 'W', d: 2, fmt: nice, c: PW, f: P1, e: s => { const q = M.part(s.c, cnt(s)); return `${tint(VOL, trim(q.V, 1) + ' V')} × ${tint(CURT, nice(q.I) + ' A')}`; }, tag: ratio(s => P1(s))},
      P: {at: [3, 1], n: '전체 소비 전력', u: 'W', d: 1, fmt: v => trim(v, 1), c: C.green, f: s => M.all(s.c, cnt(s)), tag: ratio(s => M.all(s.c, cnt(s))), e: s => `${tint(VOL, '6 V')} × ${tint(CURT, nice(I(s)) + ' A')}`},
    },
    l: [['c', 'R'], ['n', 'R'], ['R', 'I', '작을수록 많이'], ['I', 'p', '전구마다 받는 몫'], ['I', 'P']],
    steps: [
      {
        k: '예상', h: '전구를 하나 더 이으면<br>처음 전구는 어두워질까요?', p: '6 V 전지에 전구 하나를 켜 두었어요. 똑같은 전구를 하나 더, 전지에 나란히(병렬로) 이으면 처음 전구의 밝기는 어떻게 될까요?',
        s: {c: 1, n: 1}, b: {c: 1, n: 1}, show: [], fix: 1, ui: {add: 1}, ask: ['어두워진다', '그대로다', '더 밝아진다'],
        a: {h: '병렬이면 그대로인데<br>직렬이면 어두워져요', show: ['p'], s: {n: 2}, ui: {chip: 1}, try: [['병렬로 이은 모습', {c: 1}], ['직렬로 이은 모습', {c: 0}]], p: ['직렬이면 맞아요. 아래 단추로 두 가지를 견주어 보세요.', '맞아요. 병렬이면 그대로예요. 그런데 직렬이면 달라요. 아래 단추로 견주어 보세요.', '더 밝아지지는 않아요. 아래 단추로 두 가지 이은 모습을 견주어 보세요.']},
        go: '왜 다를까요?',
      },
      {
        k: '직렬', h: '직렬은 길이 하나라<br>저항이 더해져요', p: '전류가 전구 둘을 차례로 지나가야 해요. 저항이 6 + 6 = 12 Ω으로 2배가 되니 전류는 1 A에서 0.5 A로 절반이 돼요.',
        s: {c: 0, n: 2}, b: {c: 0, n: 1}, show: ['R', 'I'], lit: ['c', 'n', 'R', 'I'], fix: 1, ui: {lane: 1, amp: 1},
      },
      {
        k: '4분의 1', h: '전류도 절반, 전압도 절반<br>그래서 4분의 1이에요', p: '전지의 6 V도 두 전구가 3 V씩 나눠 가져요. 소비 전력은 전압과 전류를 곱한 값이에요. 3 V × 0.5 A = 1.5 W라 훨씬 어두워요. <b>P = VI</b>',
        s: {c: 0, n: 2}, b: {c: 0, n: 1}, show: ['R', 'I', 'p'], lit: ['I', 'p'], fix: 1, ui: {area: 1, chip: 1},
      },
      {
        k: '병렬', h: '병렬은 길이 하나 더 생겨<br>전류가 더 나와요', p: '길이 둘이니 합성 저항은 오히려 3 Ω으로 작아져요. 전지에서는 2 A가 나와 두 갈래로 1 A씩 나뉘어요. 전구마다 6 V를 그대로 받아요.',
        s: {c: 1, n: 2}, b: {c: 1, n: 1}, show: ['R', 'I'], lit: ['c', 'n', 'R', 'I'], fix: 1, ui: {lane: 1, amp: 1},
      },
      {
        k: '전체', h: '둘 다 밝은 대신<br>전기를 2배로 써요', p: '전구마다 6 W를 그대로 쓰니 모두 12 W예요. 공짜가 아니라서 전지가 2배로 빨리 닳아요. 직렬로 이으면 모두 3 W만 써요.',
        s: {c: 1, n: 2}, b: {c: 1, n: 1}, lit: ['I', 'p', 'P'], fix: 1, ui: {area: 1, chip: 1},
      },
      {
        k: '빼기', h: '하나를 빼면 직렬은 다 꺼지고<br>병렬은 그대로예요', p: '직렬은 길이 하나뿐이라 끊기면 전류가 못 흘러요. 병렬은 다른 길이 남아 있어요. 집 안의 전등과 콘센트를 모두 병렬로 잇는 까닭이에요.',
        s: {c: 1, n: 2}, b: {c: 1, n: 2}, show: [], lit: [], fix: 1, ui: {split: 1, pull: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.n < 1.5 ? '하나뿐이면 직렬도 병렬도<br>똑같이 6 W예요' : s.c ? `병렬로 ${num(s.n)}개를 이으면<br>하나는 그대로, 전체는 ${num(s.n)}배예요` : `직렬로 ${num(s.n)}개를 이으면<br>전체도 ${num(s.n)}분의 1로 줄어요`), p: '마지막 전구 밑의 손잡이를 옆으로 끌면 전구를 더 이을 수 있어요. 전구의 저항은 늘 6 Ω이라고 보았어요. <b>P = VI = V²/R</b>',
        s: {c: 0, n: 3}, b: {c: 0, n: 1}, ui: {chip: 1, amp: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '4 Ω과 8 Ω 전구를 직렬로<br>이으면 어느 쪽이 밝을까요?', p: '저항이 다른 두 전구를 6 V 전지에 차례로 이었어요. 스위치를 닫으면 어떻게 될까요?',
            s: {c: 0, n: 2}, b: {c: 0, n: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {two: 1}, after: {two: 0, split: 1, duo: 1}, then: m => { m.t = 0; }, ask: ['4 Ω 전구', '8 Ω 전구', '똑같다'], ok: 1,
            yes: '맞았어요. 8 Ω 전구예요', yp: '직렬이면 전류가 같으니 저항이 큰 쪽이 전압을 더 많이 받아요. 병렬로 이으면 전압이 같아서 거꾸로 전류가 많이 흐르는 4 Ω 쪽이 밝아요.',
            why: ['병렬일 때라면 맞아요. 직렬에서 두 전구에 똑같은 것은 전류일까요, 전압일까요?', '', '전류는 똑같아요. 그런데 전압도 똑같이 나눠 가질까요?'],
          },
          {
            h: '헤어드라이어의 강풍은<br>열선을 어떻게 이은 걸까요?', p: '똑같은 열선 두 개가 든 헤어드라이어예요. 약풍에서는 하나에만 전류가 흘러요. 강풍에서는 소비 전력이 2배가 돼요.',
            s: {c: 1, n: 2}, b: {c: 1, n: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {dry: 1}, after: {dry: 2}, then: m => { m.t = 0; }, ask: ['두 개를 직렬로', '두 개를 병렬로'], ok: 1,
            yes: '맞았어요. 병렬이에요', yp: '병렬이면 열선마다 220 V를 그대로 받아 소비 전력이 2배가 돼요. 직렬로 이으면 하나일 때의 절반으로 오히려 약해져요.',
            why: ['직렬로 이으면 저항이 2배가 돼요. 전류와 소비 전력은 어떻게 될까요?', ''],
          },
          {
            h: '전지에서 3 A가 나오게<br>전구를 이어 보세요', p: '6 V 전지와 6 Ω 전구들이 있어요. 잇는 방법과 전구의 수를 정하고 스위치를 닫아 보세요.',
            s: {c: 0, n: 3}, b: {c: 0, n: 3}, show: [], ui: {wait: 1, k: 1, amp: 1, goal: 1}, btn: '스위치 닫기', throw: () => 1.6, after: {wait: 0, k: 0, chip: 1},
            ok: m => m.s.c === 1 && m.s.n === 3, yes: '맞았어요. 병렬로 셋이에요', yp: '전구 하나에 1 A씩 흐르니 길이 셋이면 3 A예요. 합성 저항은 6 ÷ 3 = 2 Ω이고 6 V ÷ 2 Ω = 3 A예요.',
            no: ({s}) => `${nice(I(s))} A가 나왔어요. ${s.c ? (s.n < 3 ? '전류가 지나갈 길을 더 만들어 보세요.' : '길이 너무 많아요.') : '직렬로는 이을수록 전류가 줄어들어요.'}`,
          },
        ],
      },
    ],
    tick(m, e) { m.mem.c = (m.mem.c || 0) + e; },
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 'n', x: G.x0 + 3.9 * G.r + (max(1, m.s.n) - 1) * G.d, y: G.y + 1.02 * G.r, r: 32}]; },
    pull(m, id, x) { const G = geo(m); m.set({n: clamp(round((x - G.x0 - 3.9 * G.r) / G.d) + 1, 1, 4)}, 'n'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m;
      if (ui.dry) return dryer(g, w, h, m);
      const G = geo(m), n = clamp(round(s.n), 1, 4), {x0, x1, r, d, y} = G;
      desk(g, w, h, m, y + r * (small ? 2.1 : 2.2) - (small ? 2 : 0) - r * 1.2);
      if (ui.split) {
        /* 직렬과 병렬을 나란히 */
        const W = (x1 - x0) / 2, q = min(r, (W - (small ? 16 : 40)) / 9.6), t = still ? 3 : m.t % 6, lift = ui.pull ? clamp((t - 1.3) / .5, 0, 1) * clamp((5.7 - t) / .4, 0, 1) : 0, out = lift > .15 ? 1 : -1;
        [0, 1].forEach(c => {
          const p = ui.duo ? M.pair(c, 4, 8) : [M.each(c, 2)], i = ui.duo ? (c ? 2.25 : .5) : c ? (out < 0 ? 2 : 1) : .5;
          circuit(g, m, {x0: x0 + c * (W + (small ? 4 : 14)), y: y + r * .1, r: q, d: q * 3.6}, {c, n: 2, p, i: ui.duo ? .8 : c ? 1 : .5, out, lift, t: ui.duo ? ['4 Ω', '8 Ω'] : 0, chip: v => (v ? `${trim(v, 1)} W` : '0 W')});
          pen.chip(g, c ? '병렬' : '직렬', x0 + c * (W + (small ? 4 : 14)) + (small ? 0 : 6) + q * 1.7, A.y0 + (small ? 14 : 26), fs + (small ? 0 : 2), {W: w});
        });
        return;
      }
      if (ui.two) { circuit(g, m, {...G, d: min(d, r * 5)}, {c: 0, n: 2, p: [0], i: .5, on: 0, t: ['4 Ω', '8 Ω']}); return; }
      const on = !ui.wait, half = ui.lane || ui.area;
      const p = [M.each(s.c, n)];
      circuit(g, m, half ? {...G, d: min(d, r * (small ? 3.3 : 4))} : ui.add ? {...G, d: min(d, r * 5)} : G, {c: s.c, n: ui.add ? 1 : n, p: ui.add ? [6] : p, i: ui.add ? 1 : M.part(s.c, n).I, on, chip: ui.chip && on ? v => `${nice(v)} W` : 0, amp: ui.amp && on ? `${nice(M.current(s.c, n))} A` : 0});
      if (ui.add) {
        /* 더 이을 전구가 옆에서 기다린다 */
        const X = x0 + 3.9 * r + min(d, r * 5) * 1, Y = y + (still ? 0 : sin(m.t * 2.2) * r * .08);
        g.save(); g.globalAlpha = .8; bulb(g, X + r * .5, Y, r, 0); g.restore();
        pen.chip(g, '하나 더', X + r * .5, y - 3.3 * r - (small ? 2 : 8), fs, {c: C.soft, W: w});
      }
      if (half) {
        const cx = x0 + 3.9 * r + r * (small ? 3.3 : 4) + r * 2.1 + (small ? 4 : 26), B = [cx, A.y0 + (small ? 4 : 18), min(x1 - cx + (small ? 4 : 0), 430), h - A.y0 - (small ? 14 : 46)];
        (ui.lane ? lanes : areas)(g, m, B, s.c);
      }
      if (ui.goal) pen.chip(g, '목표 3 A', x1, A.y0 + (small ? 14 : 22), fs, {al: 'right', c: CURT, W: w});
      for (const k of lamps.knobs(m)) pen.knob(g, k.x, k.y, '#a86a00', 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };

  /* ═══ ② 집 안의 콘센트 ═══ */
  const GEAR = M.GEAR, SHORT = ['선풍기', '노트북', '밥솥', '난로', '드라이어'], NG = GEAR.length;
  const mask = s => (Number.isInteger(s.on) && s.on > 0 && M.count(s.on) === s.n ? s.on : (1 << clamp(round(s.n), 0, NG)) - 1);
  const watt = s => (Number.isInteger(s.on) && s.on > 0 && M.count(s.on) === s.n ? M.watt(s.on) : M.first(s.n)), amps = s => M.amp(watt(s));
  /* 기구 그림: (x, y) 바닥 가운데, z 배율 */
  const DRAW = [
    (g, x, y, z, on, t) => {
      oval(g, x, y - 4 * z, 30 * z, 7 * z, '#7fb0d8'); pen.line(g, [[x, y - 8 * z], [x, y - 60 * z]], '#9cc3e2', 7 * z);
      pen.dot(g, x, y - 78 * z, 38 * z, 'rgba(255,255,255,.8)');
      for (let i = 0; i < 3; i++) { const a = (on ? t * 13 : .4) + i * 2 * PI / 3; g.save(); g.translate(x, y - 78 * z); g.rotate(a); g.beginPath(); g.ellipse(17 * z, 0, 17 * z, 10 * z, .35, 0, 7); g.fillStyle = on ? 'rgba(70,140,205,.62)' : '#8fb6d8'; g.fill(); g.restore(); }
      for (let i = 0; i < 12; i++) { const a = i * PI / 6; pen.line(g, [[x + 7 * z * cos(a), y - 78 * z + 7 * z * sin(a)], [x + 37 * z * cos(a), y - 78 * z + 37 * z * sin(a)]], 'rgba(90,120,150,.4)', 1.3 * z); }
      g.beginPath(); g.arc(x, y - 78 * z, 38 * z, 0, 7); g.strokeStyle = '#5b8fbd'; g.lineWidth = 3.4 * z; g.stroke(); pen.dot(g, x, y - 78 * z, 7 * z, '#4b7eac');
    },
    (g, x, y, z, on) => {
      pen.box(g, x - 40 * z, y - 72 * z, 80 * z, 56 * z, 5 * z, '#56636f'); pen.box(g, x - 35 * z, y - 67 * z, 70 * z, 45 * z, 2 * z, on ? '#bfe0fb' : '#2d3943');
      if (on) { pen.box(g, x - 28 * z, y - 59 * z, 34 * z, 6 * z, 2, '#5f93d0'); for (let i = 0; i < 3; i++) pen.box(g, x - 28 * z, y - (47 - i * 9) * z, (52 - i * 9) * z, 4 * z, 1.5, '#fff'); }
      pen.area(g, [[x - 42 * z, y - 16 * z], [x + 42 * z, y - 16 * z], [x + 52 * z, y - 2 * z], [x - 52 * z, y - 2 * z]], '#8b97a2'); pen.box(g, x - 52 * z, y - 3 * z, 104 * z, 4 * z, 2 * z, '#6b7884');
    },
    (g, x, y, z, on, t) => {
      pen.box(g, x - 40 * z, y - 58 * z, 80 * z, 56 * z, 17 * z, '#f4f1ec'); pen.box(g, x - 41 * z, y - 74 * z, 82 * z, 28 * z, 14 * z, '#d9d3c8'); pen.box(g, x - 12 * z, y - 80 * z, 24 * z, 9 * z, 4 * z, '#9b9385');
      pen.box(g, x - 17 * z, y - 40 * z, 34 * z, 22 * z, 4 * z, on ? '#39434c' : '#aab3bb'); if (on) pen.text(g, '취사', x, y - 29 * z, max(9, 11 * z), {halo: 0, c: '#ffb36b', w: 600});
      if (on) for (let i = 0; i < 2; i++) { const q = (t * .5 + i * .5) % 1; pen.line(g, Array.from({length: 9}, (_, k) => [x + (i * 16 - 8) * z + 5 * z * sin(k * .9 + t * 3), y - (82 + q * 14 + k * 3) * z]), `rgba(140,155,170,${.55 * (1 - q)})`, 3.4 * z); }
    },
    (g, x, y, z, on, t) => {
      for (const s of [-1, 1]) pen.line(g, [[x + s * 26 * z, y - 8 * z], [x + s * 36 * z, y]], '#5d6a76', 6 * z);
      pen.box(g, x - 43 * z, y - 94 * z, 86 * z, 86 * z, 8 * z, '#6d7a87'); pen.box(g, x - 36 * z, y - 87 * z, 72 * z, 64 * z, 5 * z, on ? '#4a2a22' : '#39434c');
      for (let i = 0; i < 3; i++) { const yy = y - (77 - i * 21) * z; if (on) pen.line(g, [[x - 30 * z, yy], [x + 30 * z, yy]], `rgba(255,120,50,${.45 + .1 * sin(t * 5 + i)})`, 15 * z); pen.line(g, [[x - 30 * z, yy], [x + 30 * z, yy]], on ? '#ff9a4a' : '#8b97a2', 6 * z); }
      pen.dot(g, x + 30 * z, y - 15 * z, 4 * z, on ? '#ff7a4a' : '#39434c');
    },
    (g, x, y, z, on, t) => {
      pen.area(g, [[x + 4 * z, y - 44 * z], [x + 32 * z, y - 44 * z], [x + 38 * z, y], [x + 14 * z, y]], '#cf6a88');
      pen.box(g, x - 28 * z, y - 86 * z, 72 * z, 46 * z, 20 * z, '#e58aa3'); pen.box(g, x - 40 * z, y - 80 * z, 26 * z, 34 * z, 4 * z, '#5d4a55');
      if (on) for (let i = 0; i < 3; i++) { const q = (t * 1.6 + i * .33) % 1; pen.line(g, [[x - (44 + q * 8) * z, y - (73 - i * 10) * z], [x - (54 + q * 12) * z, y - (73 - i * 10) * z]], `rgba(226,80,44,${.85 * (1 - q)})`, 4 * z); }
    },
  ];
  const lay = m => {
    const {w, h, A, small} = m, X0 = A.x0 + (small ? 4 : 20), x0 = X0 + (small ? 58 : 158), x1 = w - (small ? 4 : 20), d = (x1 - x0) / NG, H = h - A.y0, ys = A.y0 + H * (small ? .8 : .81), sh = small ? 34 : 62, z = min(d / (small ? 106 : 112), H / (small ? 300 : 370)), ya = A.y0 + H * (small ? .535 : .52);
    return {X0, x0, x1, d, H, ys, sh, z, ya, X: i => x0 + d * (i + .5)};
  };
  const curve = (g, p, c, w) => { g.beginPath(); g.moveTo(p[0], p[1]); g.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
  const bez = (p, u) => { const a = (1 - u) ** 3, b = 3 * u * (1 - u) ** 2, c = 3 * u * u * (1 - u), d = u ** 3; return [a * p[0] + b * p[2] + c * p[4] + d * p[6], a * p[1] + b * p[3] + c * p[5] + d * p[7]]; };
  /* 작은 그림: 기구마다의 전력을 쌓은 막대 / 전력과 전류의 곧은 선 / 전류와 열의 굽은 선 */
  const GC = ['#5b8fbd', '#56636f', '#b39f7c', '#6d7a87', '#e58aa3'];
  const stack = (g, w, h, m) => {
    const {s} = m, k = (w - 10) / 5000, on = Number.isInteger(s.on) && s.on > 0 && M.count(s.on) === s.n ? s.on : 0;
    let x = 5;
    pen.box(g, 5, h * .3, w - 10, h * .4, 3, '#eceff2');
    GEAR.forEach(([, W], i) => { const v = W * (on ? on >> i & 1 : clamp(s.n - i, 0, 1)) * k; if (v > .3) { g.fillStyle = GC[i]; g.fillRect(x, h * .3, v, h * .4); g.fillStyle = '#fff'; g.fillRect(x + v - 1, h * .3, 1, h * .4); x += v; } });
    const L = 5 + M.LIMIT * M.HOME * k; pen.line(g, [[L, h * .14], [L, h * .86]], HOTC, 2);
  };
  const graph = (f, x1, y1, at, lx, ly) => (g, w, h, m) => {
    const X = x => 7 + (w - 16) * x / x1, Y = y => h - 8 - (h - 16) * y / y1, a = at(m.s), over = amps(m.s) > M.LIMIT, c = over ? HOTC : CUR;
    if (lx) { g.fillStyle = 'rgba(226,80,44,.10)'; g.fillRect(X(lx), 4, X(x1) - X(lx), h - 12); }
    pen.line(g, [[X(0), 5], [X(0), Y(0)], [w - 7, Y(0)]], C.line, 1.6);
    pen.line(g, [[X(0), Y(ly)], [w - 7, Y(ly)]], HOTC, 1.4, [4, 3]);
    pen.line(g, Array.from({length: 41}, (_, i) => [X(x1 * i / 40), Y(f(x1 * i / 40))]), c, 3);
    pen.line(g, [[X(a), Y(f(a))], [X(a), Y(0)]], c, 1.2, [3, 3]);
    pen.dot(g, X(a), Y(f(a)), 7, '#fff'); pen.dot(g, X(a), Y(f(a)), 5.2, c);
  };
  const strip = {
    k: '집 안의 콘센트', nick: '멀티탭에 꽂은 기구들',
    s: {n: 4, on: 0}, b: {n: 4, on: 0}, act: 'n', cols: '1.05fr 1fr 1.1fr 1.1fr',
    n: {
      n: {i: 1, at: [0, 0], n: '켜 둔 기구', u: '개', min: 0, max: NG, step: 1, tag: () => '', c: '#a86a00'},
      P: {at: [1, 0], n: '모두 더한 소비 전력', u: 'W', fmt: v => won(round(v)), c: PW, f: watt, pic: stack, tag: () => '', e: s => (Number.isInteger(s.n) ? GEAR.filter((_, i) => mask(s) >> i & 1).map(q => won(q[1])).join(' + ') || '켠 것이 없어요' : '')},
      I: {at: [2, .5], n: '멀티탭 전선의 전류', u: 'A', d: 1, c: CUR, t: CURT, col: s => (amps(s) > M.LIMIT ? HOTC : CUR), f: amps, pic: graph(M.amp, 5000, 23, watt, 0, M.LIMIT), e: s => `${tint(PW, won(round(watt(s))) + ' W')} ÷ ${tint(VOL, '220 V')}`},
      H: {at: [3, .5], n: '전선에서 나는 열', c: HOTC, f: s => M.heat(amps(s)), pic: graph(M.heat, 23, 215, amps, M.LIMIT, 100), e: () => '16 A일 때가 100이에요'},
    },
    l: [['n', 'P', '켤수록 더해져요'], ['P', 'I', '220 V로 나눠요'], ['I', 'H', '제곱으로 커져요']],
    steps: [
      {
        k: '예상', h: '모두 한꺼번에 켜면<br>어디가 가장 뜨거워질까요?', p: '멀티탭 하나에 다섯 기구를 꽂아 두었어요. 지금은 모두 꺼져 있어요.',
        s: {n: 0, on: 0}, b: {n: 0, on: 0}, show: [], fix: 1, ui: {ask: 1}, ask: ['선풍기의 전선', '헤어드라이어의 전선', '벽에 꽂은 멀티탭의 전선'],
        a: {h: '모두 모이는<br>멀티탭의 전선이에요', show: ['I'], s: {n: 5, on: 0}, ui: {flow: 1}, p: ['선풍기는 전류를 조금만 써요. 다섯 기구의 전류가 모두 지나가는 곳은 어디일까요?', '전류를 많이 쓰는 것은 맞아요. 그런데 난로와 밥솥의 전류까지 함께 지나가는 곳이 있어요.', '맞아요. 다섯 기구의 전류가 모두 이 전선을 지나가요.']},
      },
      {
        k: '220 V', h: '구멍마다 똑같이<br>220 V를 받아요', p: '멀티탭 속에는 긴 금속판 두 줄이 있고 구멍마다 나란히 이어져 있어요. 모두 병렬이라 하나를 꺼도 다른 기구는 그대로예요.',
        s: {n: 2, on: 0}, b: {n: 2, on: 0}, show: [], lit: ['n'], fix: 1, ui: {bus: 1, flow: 1, volt: 1},
      },
      {
        k: '기구마다', h: '열을 내는 기구가<br>전류를 많이 써요', p: '전압이 220 V로 같으니 소비 전력이 클수록 전류가 많이 흘러요. 약 50 W인 선풍기는 0.2 A, 약 2,000 W인 난로는 9.1 A예요.',
        s: {n: 4, on: 0}, b: {n: 4, on: 0}, show: ['P'], lit: ['n', 'P'], fix: 1, ui: {flow: 1, each: 1},
      },
      {
        k: '모이기', h: '멀티탭의 전선에는<br>모든 전류가 더해져요', p: '병렬로 이은 갈래의 전류가 모두 이 전선에서 만나요. 네 기구를 켜면 14.1 A예요. 기구를 켤수록 합성 저항이 작아지는 셈이에요.',
        s: {n: 4, on: 0}, b: {n: 4, on: 0}, show: ['P', 'I'], lit: ['n', 'P', 'I'], fix: 1, ui: {flow: 1, gauge: 1},
      },
      {
        k: '한계', h: '16 A를 넘으면<br>전선이 위험하게 뜨거워져요', p: '전선에서 나는 열은 전류의 제곱에 비례해요. 이 멀티탭은 16 A까지만 견뎌요. 열을 내는 기구는 한꺼번에 켜지 말고 벽의 콘센트에 나눠 꽂아요.',
        s: {n: 5, on: 0}, b: {n: 4, on: 0}, lit: ['n', 'I', 'H'], fix: 1, ui: {flow: 1, gauge: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (amps(s) > M.LIMIT ? `${num(amps(s), 1)} A라서<br>멀티탭이 견디지 못해요` : `${num(amps(s), 1)} A라서<br>${amps(s) > 12.8 ? '아슬아슬하게 견뎌요' : '넉넉히 견뎌요'}`), p: '기구 그림을 누르면 켜고 끌 수 있어요. 소비 전력은 흔한 제품의 어림값이라 제품마다 달라요. <b>전류 = 소비 전력 ÷ 220 V</b>',
        s: {n: 3, on: 0b10011}, b: {n: 3, on: 0b10011}, ui: {flow: 1, gauge: 1, k: 1, each: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '난로와 밥솥을 켜 두었어요.<br>헤어드라이어도 켜도 될까요?', p: '모두 같은 멀티탭에 꽂혀 있고, 이 멀티탭은 16 A까지 견뎌요. 소비 전력은 그림에 어림값으로 적혀 있어요.',
            s: {n: 2, on: 0b01100}, b: {n: 2, on: 0b01100}, show: [], fix: 1, ui: {flow: 1, each: 2}, after: {gauge: 1}, then: m => { m.to({n: 3, on: 0b11100}); }, ask: ['된다. 전압은 그대로니까', '된다. 세 개뿐이니까', '안 된다. 16 A를 넘으니까'], ok: 2,
            yes: '맞았어요. 켜면 안 돼요', yp: '모두 더하면 4,600 W이고 4,600 ÷ 220 = 20.9 A예요. 개수가 아니라 소비 전력을 더한 값으로 따져야 해요.',
            why: ['전압이 그대로인 것은 맞아요. 그래서 전류가 모두 더해져요. 몇 A일까요?', '개수보다 소비 전력이 중요해요. 세 기구의 W를 더해 220으로 나눠 보세요.', ''],
          },
          {
            h: '구멍이 모자라 멀티탭에<br>멀티탭을 또 꽂으면?', p: '16 A까지 견디는 멀티탭 두 개를 이었어요. 이제 32 A까지 쓸 수 있을까요?',
            s: {n: 4, on: 0}, b: {n: 4, on: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {flow: 1, chain: 1}, after: {chain: 2}, ask: ['32 A까지 쓸 수 있다', '모두 합쳐 16 A까지다', '전압이 절반이 되어 괜찮다'], ok: 1,
            yes: '맞았어요. 그대로 16 A예요', yp: '두 번째 멀티탭의 전류도 모두 첫 번째 전선을 지나가요. 구멍만 늘었을 뿐 견디는 전류는 늘지 않아요.',
            why: ['두 번째 멀티탭의 전류는 어느 전선을 지나 벽까지 갈까요?', '', '멀티탭끼리도 병렬로 이어져서 어디서나 220 V예요.'],
          },
          {
            h: '16 A를 넘지 않으면서<br>가장 많이 켜 보세요', p: '기구 그림을 누르거나 막대를 옮겨 보세요. 소비 전력을 모두 더한 값이 가장 커야 해요.',
            s: {n: 2, on: 0}, b: {n: 2, on: 0}, show: [], ui: {flow: 1, each: 2, k: 1}, btn: '확인하기', after: {gauge: 1, k: 0},
            ok: m => mask(m.s) === 0b01111, yes: '맞았어요. 3,110 W예요', yp: '드라이어만 빼고 넷을 켜면 14.1 A예요. 견딜 수 있는 전력은 16 × 220 = 3,520 W라서 난로와 드라이어를 함께 켜는 3,600 W는 넘어요.',
            no: ({s}) => (amps(s) > M.LIMIT ? `${num(amps(s), 1)} A라 16 A를 넘었어요. 무엇을 꺼야 할까요?` : `${won(round(watt(s)))} W예요. 아직 더 켤 수 있어요.`),
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = lay(m); return GEAR.map((_, i) => ({id: 'g' + i, x: G.X(i), y: G.ya - 48 * G.z, w: G.d * .48, h: 62 * G.z})); },
    grab(m, id) { const i = +id[1], on = mask(m.s) ^ 1 << i; m.set({on, n: M.count(on)}, 'n'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, G = lay(m), {X0, x0, x1, d, ys, sh, z, ya, X} = G, on = mask(s), t = still ? 1 : m.t, Itot = amps(s), hot = clamp((Itot - 11) / 8, 0, 1), over = Itot > M.LIMIT;
      /* 벽과 선반 */
      pen.fade(g, 0, 0, w, h, '#ece6f7', '#f8f5fd');
      pen.fade(g, 0, h - (small ? 14 : 30), w, small ? 14 : 30, '#dccbb0', '#d2bf9f');
      veil(g, m, h);
      pen.box(g, x0 - (small ? 4 : 10), ya, x1 - x0 + (small ? 8 : 20), small ? 6 : 11, 3, '#c9ad83'); pen.box(g, x0 - (small ? 4 : 10), ya + (small ? 5 : 9), x1 - x0 + (small ? 8 : 20), small ? 2 : 4, 1, '#ab8e63');
      /* 벽의 콘센트 */
      const ox = X0 + (small ? 25 : 62), oy = A.y0 + G.H * (small ? .3 : .33), os = small ? 19 : 38;
      pen.box(g, ox - os, oy - os, os * 2, os * 2, os * .28, '#fff'); g.strokeStyle = '#cfc7e0'; g.lineWidth = 2; g.stroke();
      pen.dot(g, ox, oy, os * .7, '#e8e4f1'); pen.dot(g, ox, oy, os * .48, '#4a5663');
      if (!small) pen.text(g, '벽의 콘센트', ox, oy - os - 16, 15, {c: C.soft, w: 600});
      /* 굵은 전선: 전류가 많을수록 붉게 */
      const main = [ox, oy + os * .4, ox - (small ? 6 : 14), oy + G.H * .3, ox - (small ? 8 : 20), ys + (small ? 2 : 4), x0 - (small ? 4 : 10), ys];
      const mw = small ? 9 : 17, col = `rgb(${round(mix(92, 206, hot))},${round(mix(106, 60, hot))},${round(mix(120, 44, hot))})`;
      if (hot > .1) curve(g, main, `rgba(226,80,44,${.28 * hot})`, mw * 2.3);
      curve(g, main, col, mw);
      if (ui.flow && Itot > .05) { curve(g, main, 'rgba(255,214,160,.95)', clamp(Itot * (small ? .24 : .5), 1.2, mw * .72)); for (let i = 0; i < 9; i++) { const p = bez(main, (i / 9 + t * .12) % 1); pen.dot(g, p[0], p[1], small ? 2 : 3.6, CUR); } }
      if (over) for (let i = 0; i < 4; i++) { const q = (t * .5 + i * .25) % 1, p = bez(main, .35 + i * .15); pen.dot(g, p[0] + 6 * sin(t * 2 + i) * (small ? .5 : 1), p[1] - q * (small ? 24 : 50), (small ? 4 : 9) * (.5 + q), `rgba(120,120,130,${.4 * (1 - q)})`); }
      /* 멀티탭. 사슬이면 오른쪽 둘은 두 번째 멀티탭에 */
      const body = (a, b) => { g.save(); g.shadowColor = 'rgba(60,45,110,.2)'; g.shadowBlur = 8; g.shadowOffsetY = 3; pen.box(g, a, ys - sh / 2, b - a, sh, sh * .24, over ? '#fff1ec' : '#fff'); g.restore(); };
      const cut = ui.chain ? 2 : NG, xe = i => x0 + d * i;
      if (ui.chain) {
        body(xe(0), xe(2) + d * .55 - (small ? 1 : 0)); body(xe(2) + d * .95, x1);
        pen.line(g, [[xe(2) + d * .28, ys], [xe(2) + d * 1, ys]], col, mw * .8); pen.dot(g, xe(2) + d * .28, ys, sh * .3, '#4a5663');
      } else body(x0 - (small ? 2 : 6), x1);
      if (ui.bus) for (const q of [-1, 1]) { pen.line(g, [[x0 + 4, ys + q * sh * .36], [x1 - 6, ys + q * sh * .36]], q < 0 ? '#d9a441' : '#b98a34', small ? 3 : 6); for (let i = 0; i < NG; i++) pen.line(g, [[X(i) + q * sh * .1, ys + q * sh * .36], [X(i) + q * sh * .1, ys + q * sh * .06]], '#d9a441', small ? 2 : 4); }
      const slot = i => (ui.chain && i >= cut ? xe(2) + d * .95 + (x1 - xe(2) - d * .95) * (i - cut + .5) / (NG - cut) : ui.chain ? xe(0) + d * (i + .5) : X(i));
      for (let i = 0; i < NG; i++) {
        const lit = on >> i & 1, x = slot(i), r = sh * (ui.bus ? .24 : .33), W = GEAR[i][1], a = M.amp(W);
        pen.dot(g, x, ys, r, '#e3deee'); pen.dot(g, x, ys, r * .78, '#4a5663');
        /* 기구의 전선 */
        const c = [X(i) + (i === 4 ? 26 * z : 0), ya - (i === 4 ? 2 : 0), X(i) + (i === 4 ? 26 * z : 0), ya + (ys - ya) * .55, x, ya + (ys - ya) * .35, x, ys - r * .2];
        curve(g, c, '#5d6a76', small ? 4 : 7);
        if (ui.flow && lit) { curve(g, c, 'rgba(255,214,160,.95)', clamp(a * (small ? .24 : .5), 1, small ? 3 : 5)); for (let k = 0; k < 3; k++) { const p = bez(c, (k / 3 + t * .16 * 2) % 1); pen.dot(g, p[0], p[1], small ? 1.9 : 3.2, CUR); } }
        pen.dot(g, x, ys, r * .5, '#2b3640');
        g.save(); if (!lit) g.globalAlpha = .55; DRAW[i](g, X(i), ya, z, lit, t); g.restore();
        /* 이름은 늘 위에, 숫자는 선반 아래에 */
        const px = small ? 13 : 15, num2 = ui.each === 2 ? [`${small ? '' : '약 '}${won(W)} W`, PW] : ui.each ? (lit ? [`${num(a, 1)} A`, CURT] : ['꺼짐', C.soft]) : ui.volt ? ['220 V', VOL] : 0;
        pen.text(g, small ? SHORT[i] : GEAR[i][0], X(i), ya - 118 * z - (small ? 9 : 14), px, {w: 600, c: lit ? C.ink : C.soft, halo: 4});
        if (num2) pen.chip(g, num2[0], X(i), ya + (small ? 18 : 27), small && ui.each === 2 ? 12 : px, {c: num2[1], W: w});
      }
      /* 전류계: 16 A 가 넘으면 붉은 구역 */
      if (ui.gauge) {
        const gx = X0 + (small ? 28 : 66), gy = ys - (small ? 2 : 6) - (small ? 30 : 64), r = small ? 24 : 50;
        card(g, gx - r - (small ? 4 : 10), gy - r - (small ? 5 : 10), (r + (small ? 4 : 10)) * 2, r + (small ? 27 : 50), small ? 7 : 12);
        const an = v => PI + PI * clamp(v / 24, 0, 1), arc = (a, b, c) => { g.beginPath(); g.arc(gx, gy, r * .84, an(a), an(b)); g.strokeStyle = c; g.lineWidth = small ? 5 : 10; g.lineCap = 'butt'; g.stroke(); };
        arc(0, 16, '#bfe0cb'); arc(16, 24, '#f0a99c');
        const a = an(Itot); pen.line(g, [[gx, gy], [gx + r * .74 * cos(a), gy + r * .74 * sin(a)]], over ? HOTC : C.ink, small ? 2.4 : 4); pen.dot(g, gx, gy, small ? 3 : 5, C.ink);
        pen.text(g, `${num(Itot, 1)} A`, gx, gy + (small ? 11 : 22), small ? 13 : 18, {halo: 0, w: 600, c: over ? HOTC : CURT});
        if (!small) pen.text(g, '16', gx + r * .5 * cos(an(16)) + 2, gy + r * .56 * sin(an(16)), 14, {halo: 0, c: C.soft});
      } else if (ui.flow && !ui.volt && !ui.each && !ui.chain) pen.chip(g, `${num(Itot, 1)} A`, ox + (small ? 0 : 6), mix(oy, ys, .62), fs + (small ? 0 : 1), {c: over ? HOTC : CURT, W: w});
      if (ui.chain === 2) pen.chip(g, small ? '모두 여기로' : '전류가 모두 여기로', ox - (small ? 24 : 40), mix(oy, ys, small ? .5 : .6), fs, {al: 'left', c: HOTC, W: w});
      if (over) pen.chip(g, '16 A를 넘었어요', (x0 + x1) / 2, ys + sh / 2 + (small ? 9 : 22), fs, {c: HOTC, W: w});
    },
  };

  Flow.add('P22-01', {parts: [lamps, strip]});
})();
