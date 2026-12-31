/* G4-06 콤프턴 효과: X선 광자와 전자의 부딪힘, 그리고 1923년의 측정.
   부딪힘 그림에서 물결의 간격은 파장에, 화살표의 길이는 운동량에 비례한다(처음 광자를 늘 같은 크기로 그린다). 원자와 장치의 크기는 과장했다.
   계산은 G4-06-model.js, 빛의 색은 kit/photon.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still, light} = Flow, M = window.G4_06;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot, exp} = Math, RAD = PI / 180;
  const ANG = C.green, IN = C.blue, ADD = C.red, OUT = C.plum, EL = C.orange, ELT = C.orangeT, REL = '#46596a';
  const ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(50,50,80,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const room = (g, w, h, m) => {
    pen.fade(g, 0, 0, w, h, '#eceef7', '#fafafd');
    const x = m.A.x0; if (!x) return;
    const s = g.createLinearGradient(x - 80, 0, x + 12, 0); s.addColorStop(0, 'rgba(252,252,254,1)'); s.addColorStop(1, 'rgba(252,252,254,0)');
    g.fillStyle = '#fcfcfe'; g.fillRect(0, 0, x - 79, h); g.fillStyle = s; g.fillRect(x - 80, 0, 92, h);
  };
  const area = m => { const {A, w, h, small} = m, x = A.x0 + (small ? 6 : 16), y = A.y0 + (small ? 0 : 12); return {x, y, w: w - (small ? 6 : 26) - x, h: h - (small ? 6 : 16) - y}; };
  const cut = (r, ks, gap) => { const s = ks.reduce((a, b) => a + b, 0), W = r.w - gap * (ks.length - 1); let x = r.x; return ks.map(k => { const q = {x, y: r.y, w: W * k / s, h: r.h}; x += q.w + gap; return q; }); };
  const arc = (g, x, y, r, a0, a1, c, w) => { g.beginPath(); g.arc(x, y, max(0, r), min(a0, a1), max(a0, a1)); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash([]); g.stroke(); };
  const elec = (g, x, y, r, a = 1) => { pen.ball(g, x, y, r, '#f0a13c', a); g.save(); g.globalAlpha *= a; pen.text(g, '−', x, y + r * .05, r * 1.7, {halo: 0, c: '#5c3205', w: 700}); g.restore(); };
  /* 물결 묶음: 가운데가 (x, y), a 방향으로 간다. wl 은 물결의 간격(px) */
  const wave = (g, x, y, a, len, wl, amp, c, lw, ph = 0) => {
    const p = [], n = round(len / 1.6);
    for (let i = 0; i <= n; i++) { const u = (i / n - .5) * len, d = sin((u / wl) * 2 * PI - ph) * amp * exp(-((u / len * 2.5) ** 4)); p.push([x + cos(a) * u - sin(a) * d, y + sin(a) * u + cos(a) * d]); }
    pen.line(g, p, 'rgba(255,255,255,.85)', lw + 3); pen.line(g, p, c, lw);
    const e = len / 2 + (lw * 3.4); pen.area(g, [[x + cos(a) * (e + lw * 1.4), y + sin(a) * (e + lw * 1.4)], [x + cos(a) * (e - lw * 3) - sin(a) * lw * 2.2, y + sin(a) * (e - lw * 3) + cos(a) * lw * 2.2], [x + cos(a) * (e - lw * 3) + sin(a) * lw * 2.2, y + sin(a) * (e - lw * 3) - cos(a) * lw * 2.2]], c);
  };
  const axes = (g, m, r, o) => {
    const {small} = m, px = small ? 13 : 15, F = {x0: r.x + (small ? o.l ?? 30 : (o.l ?? 34) + 18), x1: r.x + r.w - (small ? 12 : 26), y0: r.y + (small ? 27 : 48), y1: r.y + r.h - (small ? 30 : 46)};
    card(g, r.x, r.y, r.w, r.h);
    F.X = v => F.x0 + (F.x1 - F.x0) * (v - o.xa) / (o.xb - o.xa); F.Y = v => F.y1 - (F.y1 - F.y0) * (v - (o.ya || 0)) / (o.yb - (o.ya || 0));
    for (const v of o.yt || []) { pen.line(g, [[F.x0, F.Y(v)], [F.x1, F.Y(v)]], '#e6e8f0', 1.2); pen.text(g, `${v}`, F.x0 - (small ? 5 : 9), F.Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    pen.line(g, [[F.x0, F.y0 - 5], [F.x0, F.y1], [F.x1, F.y1]], '#8f97a8', 1.7);
    for (const v of o.xt || []) { pen.line(g, [[F.X(v), F.y1], [F.X(v), F.y1 + 5]], '#8f97a8', 1.5); pen.text(g, `${v}`, F.X(v), F.y1 + (small ? 14 : 20), px, {halo: 0, c: C.soft}); }
    pen.text(g, o.xn, F.x1, F.y1 + (small ? 14 : 20), px, {al: 'right', halo: 0, c: o.xc, w: 600});
    pen.text(g, o.yn, r.x + (small ? 8 : 16), r.y + (small ? 13 : 24), px, {al: 'left', halo: 0, c: o.yc, w: 600});
    return F;
  };

  /* ══ 1. 부딪히기 ══ */
  const D = s => M.shift(s.th), W = s => M.after(s.L, s.th), K = s => M.hit(s.L, s.th).K;
  /* 부딪힘 그림의 자리. O 는 전자가 멈춰 있던 곳 */
  const spot = (m, r) => { const {small} = m, R = min(r.h * (small ? .4 : .385), r.w * .34); return {O: [r.x + r.w * (r.w / r.h > 1.35 ? .46 : .55), r.y + r.h * .575], R, wl: small ? 9 : clamp(R * .125, 14, 21), amp: small ? 6 : 13, len: small ? 46 : clamp(R * .68, 84, 118)}; };
  /* 흑연의 탄소 원자들. 옅은 바탕 */
  const lattice = (g, r, a) => {
    const w = a * sqrt(3), rows = Math.ceil(r.h / (a * 1.5)) + 1;
    for (let j = -1; j < rows; j++) for (let i = -1; i * w < r.w + w; i++) {
      const x = r.x + (i + (j & 1 ? .5 : 0)) * w, y = r.y + j * a * 1.5, A = [x, y], B = [x + w / 2, y - a / 2], D = [x, y + a], E = [x - w / 2, y - a / 2];
      pen.line(g, [E, A, B], '#e6e9f1', 1.8); pen.line(g, [A, D], '#e6e9f1', 1.8); pen.dot(g, ...A, a * .11, '#d5dae6'); pen.dot(g, ...B, a * .11, '#d5dae6'); pen.dot(g, ...D, a * .11, '#d5dae6'); pen.dot(g, ...E, a * .11, '#d5dae6');
    }
  };
  /* 납으로 만든 좁은 틈: X선이 나오는 곳 */
  const muzzle = (g, r, y, small) => { const z = small ? .5 : 1; pen.box(g, r.x - 10, y - 34 * z, 34 * z + 10, 68 * z, 6 * z, '#5a6877'); pen.box(g, r.x - 10, y - 34 * z, 34 * z + 10, 16 * z, 6 * z, '#7b8998'); for (const q of [-1, 1]) pen.box(g, r.x + 27 * z, y + (q < 0 ? -30 : 9) * z, 11 * z, 21 * z, 2, '#333d49'); };
  const catcher = (g, x, y, a, small) => { const z = small ? .5 : .95; g.save(); g.translate(x, y); g.rotate(a); pen.box(g, 0, -17 * z, 46 * z, 34 * z, 7 * z, '#6a5a94'); pen.box(g, 0, -17 * z, 46 * z, 10 * z, 6 * z, '#8b7bb8'); pen.box(g, -5 * z, -9 * z, 8 * z, 18 * z, 2, '#efeaf8'); g.restore(); };
  const smash = (g, m, r, o = {}) => {
    const {s, small} = m, {O, R, wl, amp, len} = spot(m, r), h = M.hit(s.L, s.th), th = -s.th * RAD, ph = h.phi * RAD, lw = small ? 2.4 : 3.8, T = 4.2, t = still ? 9 : o.once ? 9 : m.t % T, go = clamp((t - 1.1) / 1.5, 0, 1), inn = clamp(t / 1.1, 0, 1), P = still ? 0 : m.t * 9, px = small ? 13 : 16;
    card(g, r.x, r.y, r.w, r.h);
    g.save(); g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 12); g.clip();
    lattice(g, r, small ? 26 : 52);
    pen.line(g, [[r.x + 6, O[1]], [r.x + r.w - 6, O[1]]], '#c9cede', small ? 1.4 : 2, [6, 6]); muzzle(g, r, O[1], small);
    const back = abs(s.th) > 150 ? amp * 2.4 : 0, at = (a, d) => [O[0] + cos(a) * d, O[1] + sin(a) * d - (a === th ? back : 0)];
    if (!o.ask) {
      pen.line(g, [O, at(th, R * 1.3)], 'rgba(160,58,148,.3)', small ? 1.4 : 2, [6, 6]); catcher(g, ...at(th, R * 1.36), th, small);
      if (h.pe > .5) pen.line(g, [O, at(ph, R * 1.1)], 'rgba(224,112,28,.35)', small ? 1.4 : 2, [6, 6]);
      if (s.th > (small ? 12 : 7)) { const q = R * (small ? .34 : .3); arc(g, O[0], O[1], q, th, 0, ANG, small ? 2.4 : 4); const A = th / 2; pen.chip(g, `${num(s.th)}°`, O[0] + cos(A) * (q + (small ? 17 : 26)), O[1] + sin(A) * (q + (small ? 13 : 20)), px, {c: ANG, W: m.w}); }
    }
    /* 들어오는 광자: 다가와서 부딪힌 뒤에는 옅게 남는다 */
    const far = min(R * 1.32, O[0] - r.x - (small ? 24 : 46) - len / 2), x = O[0] - mix(far, len * .62, go > 0 || o.ask && still ? .25 : ease(inn) * (o.ask ? .55 : 1));
    g.save(); g.globalAlpha *= go > 0 && !o.ask ? .42 : 1; wave(g, x, O[1], 0, len, wl, amp, IN, lw, P); g.restore();
    if (o.lab !== 0) pen.text(g, small ? `${trim(s.L)} pm` : `처음 ${trim(s.L)} pm`, O[0] - far, O[1] + (small ? 17 : 31), px, {c: IN, w: 600});
    if (o.ask) { elec(g, O[0], O[1], small ? 9 : 16); pen.text(g, '멈춘 전자', O[0], O[1] + (small ? 21 : 36), px, {c: ELT, w: 600}); const q = at(-55 * RAD, R * .9); pen.line(g, [O, q], '#aab1c4', small ? 1.6 : 2.4, [6, 6]); pen.text(g, '?', q[0] + (small ? 10 : 18), q[1] + (small ? 3 : 4), small ? 34 : 58, {halo: 0, c: '#8d96ab', w: 600}); } else {
      if (go > 0) {
        /* 스쳐 갈수록(각이 0) 전자는 거의 움직이지 않는다 */
        const k = ease(go), d = mix(len * .6, R * .98, k), e = at(ph, R * .9 * k * clamp(h.pe / h.p * 1.4, 0, 1)), q = at(th, d);
        wave(g, q[0], q[1], th, len, wl * h.W / s.L, amp, OUT, lw, P * s.L / h.W);
        elec(g, e[0], e[1], small ? 8.5 : 15);
        if (go > .85 || o.once) {
          const t = `${num(h.W, 2)} pm`, wd = pen.wide(g, t, px) + px * 1.1, flat = abs(sin(th)) < .55, side = s.th > 100 ? -1 : 1, lx = clamp(flat ? q[0] - wd / 2 : side < 0 ? q[0] - wd - (small ? 13 : 24) : q[0] + (small ? 13 : 24), r.x + 5, r.x + r.w - wd - 5), ly = q[1] - (flat ? (small ? 18 : 40) : 0);
          if (o.lab !== 0 && r.w < 260) pen.chip(g, t, s.th > 100 ? r.x + r.w - 5 : r.x + 5, r.y + 15, px, {al: s.th > 100 ? 'right' : 'left', c: OUT}); else if (o.lab !== 0) pen.chip(g, t, lx, clamp(ly, r.y + (small ? 14 : 22), r.y + r.h - 20), px, {al: 'left', c: OUT});
          if (o.lab !== 0 && h.K > .05) { const t = small ? `${num(h.K, 1)} keV` : `전자 ${num(h.K, 1)} keV`, wd = pen.wide(g, t, px) + px * 1.1, X = min(e[0] + (small ? 12 : 22), r.x + r.w - wd - 5); pen.chip(g, t, X, e[1] + (X < e[0] + 10 ? (small ? 20 : 34) : 3), px, {al: 'left', c: ELT}); }
        }
      } else { elec(g, O[0], O[1], small ? 8.5 : 15); }
      if (go > 0 && go < .3) { pen.dot(g, O[0], O[1], (small ? 26 : 52) * (.4 + go), `rgba(255,205,90,${.5 * (1 - go / .3)})`); }
    }
    g.restore();
  };
  /* 운동량 삼각형. 처음 광자의 화살표를 늘 같은 길이로 그린다 */
  const triangle = (g, m, r, o = {}) => {
    const {s, small} = m, h = M.hit(s.L, s.th), px = small ? 13 : 16, wd = small ? 4 : 7, th = s.th * RAD, q = h.q / h.p, lo = min(0, q * cos(th)), hi = max(1, q * cos(th)), tall = q * sin(th);
    const y0 = r.y + (small ? 22 : 44), H = r.h - (small ? 60 : 112), Z = min((r.w - (small ? 40 : 110)) / (hi - lo), H / max(.45, tall)), x0 = r.x + (r.w - (hi - lo) * Z) / 2 - lo * Z, yb = y0 + (H + tall * Z) / 2 + (small ? 6 : 8), A = [x0, yb], B = [x0 + Z, yb], Q = [x0 + q * cos(th) * Z, yb - tall * Z], flat = s.th > 172, zero = s.th < 4;
    card(g, r.x, r.y, r.w, r.h);
    pen.text(g, small ? '운동량 화살표' : '운동량의 화살표 (keV/c)', r.x + (small ? 8 : 18), r.y + (small ? 14 : 26), px, {al: 'left', halo: 0, w: 600});
    if (s.th > 6 && !flat) arc(g, A[0], A[1], Z * .16, -th, 0, ANG, small ? 2.4 : 4);
    pen.arrow(g, ...A, ...B, IN, wd);
    const k = flat || zero ? wd * 2.4 : 0;
    pen.arrow(g, A[0], A[1] - k, Q[0], Q[1] - k, OUT, wd);
    if (h.pe > 1) pen.arrow(g, Q[0], Q[1] - k * 2, B[0], B[1] - k * 2, EL, wd);
    const put = (t, x, y, c) => { const w = pen.wide(g, t, px); pen.text(g, t, clamp(x, r.x + w / 2 + 6, r.x + r.w - w / 2 - 6), y, px, {c, w: 600}); };
    put(small ? '처음 광자' : `처음 광자 ${num(h.p, 1)}`, (A[0] + B[0]) / 2, yb + (small ? 16 : 27), IN);
    if (zero) put(small ? '튕긴 광자' : `튕긴 광자 ${num(h.q, 1)}`, (A[0] + Q[0]) / 2, yb - k - (small ? 14 : 24), OUT); else if (flat) { put(small ? '튕긴 광자' : `튕긴 광자 ${num(h.q, 1)}`, (A[0] + Q[0]) / 2 - (small ? 0 : 10), yb + (small ? 32 : 52), OUT); put(small ? '전자' : `전자 ${num(h.pe, 1)}`, (Q[0] + B[0]) / 2, Q[1] - k * 2 - (small ? 14 : 24), ELT); } else if (s.th > 25) {
      const nw = pen.wide(g, small ? '튕긴 광자' : '튕긴 광자 100.0', px) / 2;
      if (s.th > 105 || mix(A[0], Q[0], .62) - nw * 2 - (small ? 5 : 12) < r.x + 2) put(small ? '튕긴 광자' : `튕긴 광자 ${num(h.q, 1)}`, Q[0] - (small ? 4 : 10), Q[1] - (small ? 14 : 24), OUT); else put(small ? '튕긴 광자' : `튕긴 광자 ${num(h.q, 1)}`, mix(A[0], Q[0], .62) - nw - (small ? 5 : 12), mix(A[1], Q[1], .62) - (small ? 6 : 10), OUT);
      const ew = pen.wide(g, small ? '전자' : '전자 100.0', px) / 2; put(small ? '전자' : `전자 ${num(h.pe, 1)}`, mix(Q[0], B[0], .45) + ew + (small ? 7 : 14), mix(Q[1], B[1], .45) - (small ? 9 : 16), ELT);
    }
  };
  /* 에너지 막대: 부딪히기 전과 뒤 */
  const bars = (g, m, r) => {
    const {s, small} = m, h = M.hit(s.L, s.th), px = small ? 13 : 16, y1 = r.y + r.h - (small ? 26 : 46), H = r.h - (small ? 58 : 104), bw = min(r.w * .26, 74), xa = r.x + r.w * .27, xb = r.x + r.w * .7, k = h.K / h.p, up = still ? 1 : ease(clamp((m.t % 4.2 - 1.1) / .8, 0, 1)), y0 = y1 - H;
    card(g, r.x, r.y, r.w, r.h);
    pen.text(g, small ? '에너지 (keV)' : '에너지 (keV)', r.x + (small ? 8 : 18), r.y + (small ? 13 : 26), px, {al: 'left', halo: 0, w: 600});
    pen.box(g, xa - bw / 2, y0, bw, H, 5, IN); pen.text(g, num(h.p, 1), xa, y0 + H * .5, px + (small ? 0 : 1), {halo: 0, c: '#fff', w: 600});
    const He = H * k * up; pen.box(g, xb - bw / 2, y0 + He, bw, H - He, 5, OUT); if (He > 1) pen.box(g, xb - bw / 2, y0, bw, max(1, He - 2), min(5, He / 2), EL);
    pen.text(g, num(h.p - h.K * up, 1), xb, y0 + He + (H - He) * .5, px + (small ? 0 : 1), {halo: 0, c: '#fff', w: 600});
    if (up > .5) pen.text(g, `${num(h.K * up, 1)}`, He > 20 ? xb : xb + bw / 2 + 4, y0 + max(He / 2, small ? 7 : 9), px + (small ? 0 : 1), {al: He > 20 ? 'center' : 'left', halo: 0, c: He > 20 ? '#5c2c03' : ELT, w: 600});
    pen.line(g, [[r.x + 10, y1], [r.x + r.w - 10, y1]], '#8f97a8', 1.7);
    pen.text(g, '전', xa, y1 + (small ? 12 : 20), px, {halo: 0, w: 600}); pen.text(g, '후', xb, y1 + (small ? 12 : 20), px, {halo: 0, w: 600});
    if (!small) { pen.line(g, [[xa + bw / 2, y0], [xb - bw / 2, y0]], '#b9c0d2', 1.5, [5, 4]); }
  };
  const panes = (m, k = m.ui.tri ? 1.2 : 1.5) => cut(area(m), [k, 1], m.small ? 6 : 14);

  const hitX = {
    k: '부딪히기', nick: '광자와 전자의 부딪힘', s: {th: 90, L: 10}, b: {th: 90, L: 10}, act: 'th', cols: '1.05fr 1.1fr 1.05fr 1.15fr',
    n: {
      th: {i: 1, at: [0, 0], n: '튕겨 나온 각 θ', u: '°', min: 0, max: 180, step: 5, c: ANG},
      L: {i: 1, at: [0, 1], n: '처음 파장', u: 'pm', min: 5, max: 70, step: 5, x0: 0, c: IN},
      D: {at: [1, 0], n: '늘어난 파장', u: 'pm', d: 2, c: ADD, f: D, e: s => `2.426(1 − cos ${tint(ANG, num(s.th) + '°')})`, hi: () => 5.3},
      W: {at: [2, .5], n: '튕긴 빛의 파장', u: 'pm', d: 2, c: OUT, f: W, e: s => `${tint(IN, trim(s.L))} + ${tint(ADD, num(D(s), 2))}`},
      K: {at: [3, .5], n: '전자가 얻은 에너지', u: 'keV', d: 1, c: EL, t: ELT, f: K, e: s => `${tint(IN, num(M.energy(s.L), 1))} − ${tint(OUT, num(M.energy(W(s)), 1))} keV`},
    },
    l: [['th', 'D', '각만 정해요'], ['D', 'W'], ['L', 'W', '더해요'], ['W', 'K', '잃은 만큼']],
    steps: [
      {
        k: '예상', h: '전자에 부딪혀 튕긴 X선은<br>파장이 어떻게 될까요?', p: '파장이 10 pm인 X선을 멈춰 있는 전자에 쏘아요. 물결이라면 전자를 같은 박자로 흔들고, 흔들린 전자는 같은 박자의 물결을 다시 내보내겠지요.',
        s: {th: 90, L: 10}, show: [], fix: 1, ui: {hit: 1, ask: 1}, ask: ['그대로다', '길어진다', '짧아진다'],
        a: {h: '파장이 길어져서<br>12.43 pm로 튕겨 나와요', show: ['W'], ui: {hit: 1}, p: ['물결로만 보면 그래야 해요. 그런데 실제로는 물결의 간격이 벌어졌어요. 전자도 가만히 있지 않고 튀어 나갔어요.', '맞아요. 튕긴 물결의 간격이 더 넓어요. 그리고 전자도 가만히 있지 않고 튀어 나갔어요.', '짧아지려면 에너지를 더 얻어야 해요. 실제로는 전자가 에너지를 얻어 튀어 나가고 물결은 길어졌어요.']},
        go: '왜 길어질까요?',
      },
      {
        k: '당구공', h: '광자가 전자에게<br>에너지를 나눠 줬어요', p: '빛을 알갱이로 보면 당구공처럼 부딪힌 거예요. 광자는 124.0 keV를 갖고 와서 전자에 24.2를 주고 99.8을 갖고 떠나요. 에너지가 줄면 파장은 길어져요. <b>E = hc/λ</b>',
        s: {th: 90, L: 10}, show: ['W', 'K'], lit: ['W', 'K'], fix: 1, ui: {hit: 1, bar: 1},
      },
      {
        k: '운동량', h: '나눠 가진 운동량을 이으면<br>처음 화살표와 만나요', p: '광자도 운동량 h/λ를 가져요. 튕긴 광자의 화살표에 전자의 화살표를 이어 붙이면 처음 광자의 화살표 끝에 꼭 닿아요. 각을 바꿔도 삼각형은 늘 닫혀요.',
        s: {th: 60, L: 10}, b: {th: 90, L: 10}, show: ['W', 'K'], lit: ['th', 'W', 'K'], fix: ['L'], ui: {hit: 1, tri: 1, k: 1},
      },
      {
        k: '두 조건', h: '에너지와 운동량이 함께 맞는<br>파장은 하나뿐이에요', p: '튕긴 파장을 여러 값으로 넣어 봤어요. 주황 선은 운동량이 맞으려면 전자가 가져야 할 에너지, 보라 선은 광자가 잃은 에너지예요. 두 선은 12.43 pm에서 한 번만 만나요.',
        s: {th: 90, L: 10}, show: ['W', 'K'], lit: ['W', 'K'], fix: 1, ui: {fit: 1},
      },
      {
        k: '각도', h: ({s}) => (s.th < 5 ? '스쳐 지나가면<br>파장이 그대로예요' : `${num(s.th)}°로 튕기면<br>${num(D(s), 2)} pm만큼 늘어나요`), p: '두 조건을 풀면 늘어난 파장이 원 하나로 그려져요. 반지름은 2.43 pm예요. 튕긴 방향에서 수선을 내리면 cos θ가 잘리고, 남은 빨간 토막이 늘어난 파장이에요.',
        s: {th: 120, L: 10}, b: {th: 90, L: 10}, show: ['D', 'W'], lit: ['th', 'D'], fix: ['L'], ui: {circ: 1, k: 1},
      },
      {
        k: '처음 파장', h: '처음 파장이 달라도<br>늘어난 길이는 똑같아요', p: '2.43 pm는 h/mc예요. 전자의 질량과 두 상수만 들어 있고 빛의 파장은 없어요. 이 길이를 전자의 <b>콤프턴 파장</b>이라고 해요. 다만 짧은 빛일수록 늘어난 몫이 커서 에너지를 많이 잃어요.',
        s: {th: 90, L: 40}, b: {th: 90, L: 10}, act: 'L', lit: ['L', 'D', 'W'], fix: 1, ui: {rows: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => s.th < 3 ? '스쳐 지나가면 에너지를<br>나눠 주지 않아요' : `광자가 에너지의<br>${num(K(s) / M.energy(s.L) * 100, K(s) / M.energy(s.L) < .0995 ? 1 : 0)}%를 전자에 줬어요`, p: '튕긴 물결을 끌어 각을 바꾸고 처음 파장도 바꿔 보세요. 화살표의 길이는 처음 광자를 1로 보고 그렸어요. <b>λ′ − λ = (h/mc)(1 − cos θ)</b>',
        s: {th: 135, L: 10}, b: {th: 90, L: 10}, ui: {hit: 1, tri: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '파장이 3.64 pm 늘어나게<br>튕긴 각을 맞춰 보세요', p: '3.64는 2.43의 1.5배예요. 1 − cos θ = 1.5가 되는 각은 몇 도일까요?',
            s: {th: 30, L: 20}, b: {th: 30, L: 20}, show: [], fix: ['L'], ui: {hit: 1, k: 1, nolab: 1}, after: {hit: 0, circ: 1, nolab: 0}, btn: '확인', ok: m => m.s.th === 120,
            yes: '맞았어요. 120°예요', yp: 'cos θ = −0.5가 되는 각이에요. 2.426 × 1.5 = 3.64 pm이지요. 90°를 넘으면 뒤로 튕기는 것이라 늘어난 길이가 2.43 pm보다 커요.',
            no: ({s}) => `지금은 ${num(D(s), 2)} pm 늘어나요. ${s.th < 120 ? '더 크게 꺾여야 해요.' : '너무 많이 꺾였어요.'}`,
          },
          {
            h: '10 pm 광자가 정면으로<br>되튕기면 파장은 얼마일까요?', p: '부딪힌 뒤 온 길로 되돌아갔어요. θ = 180°이고 cos 180° = −1이에요.',
            s: {th: 90, L: 10}, b: {th: 90, L: 10}, show: [], fix: 1, ui: {hit: 1, ask: 1}, after: {ask: 0, tri: 1}, then: m => { m.t = 0; m.set({th: 180}); }, ask: ['10 pm', '12.43 pm', '14.85 pm'], ok: 2,
            yes: '맞았어요. 14.85 pm예요', yp: '1 − (−1) = 2이니 2.426 × 2 = 4.85 pm가 늘어요. 10 + 4.85 = 14.85 pm예요. 이때 전자가 에너지를 가장 많이 받아요.',
            why: ['그대로인 것은 스쳐 지나가는 0°일 때예요.', '옆으로 90° 튕겼을 때의 값이에요. 1 − cos 180°는 얼마일까요?', ''],
          },
          {
            h: '에너지를 잃은 광자는<br>더 느리게 날아갈까요?', p: '당구공이라면 부딪힌 뒤에 느려져요. 광자는 에너지의 5분의 1쯤을 잃었어요.',
            s: {th: 90, L: 10}, b: {th: 90, L: 10}, show: [], fix: 1, lit: [], keep: 1, ui: {race: 1}, after: {race: 2}, then: m => { m.t = 0; }, ask: ['조금 느려진다', '여전히 빛의 속력이다', '더 빨라진다'], ok: 1,
            yes: '맞았어요.<br>여전히 빛의 속력이에요', yp: '광자는 언제나 빛의 속력으로 날아요. 에너지를 잃으면 느려지지 않고 진동수가 줄어 파장이 길어져요. 당구공과 다른 점이에요.',
            why: ['당구공은 그래요. 그런데 진공에서 속력이 다른 빛이 있을까요?', '', '에너지를 잃었는데 빨라질 까닭은 없어요.'],
          },
        ],
      },
    ],
    touch(m) { m.mem.live = 1; },
    enter(m) { m.mem.live = 0; },
    knobs(m) {
      if (!m.ui.k) return [];
      const th = -m.s.th * RAD;
      if (m.ui.circ) { const q = this.ring(m); return [{id: 'th', x: q.x + q.R * cos(th), y: q.y + q.R * sin(th), r: 36}]; }
      const r = m.ui.tri ? panes(m)[0] : area(m), {O, R} = spot(m, r);
      return [{id: 'th', x: O[0] + cos(th) * R * 1.38, y: O[1] + sin(th) * R * 1.38 * (m.s.th > 150 ? 1 : 1), r: 36}].map(k => ({...k, x: clamp(k.x, r.x + 14, r.x + r.w - 14), y: clamp(k.y, r.y + 14, r.y + r.h - 14)}));
    },
    pull(m, id, x, y) { const O = m.ui.circ ? (q => [q.x, q.y])(this.ring(m)) : spot(m, m.ui.tri ? panes(m)[0] : area(m)).O; m.mem.live = 1; m.set({th: clamp(round(Math.atan2(O[1] - y, x - O[0]) / RAD / 5) * 5, y > O[1] ? (x < O[0] ? 180 : 0) : 0, 180)}, 'th'); },
    ring(m) { const r = panes(m, 1.15)[0], R = min(r.w * .4, r.h * (m.small ? .36 : .36)); return {r, R, x: r.x + r.w / 2, y: r.y + r.h * (m.small ? .47 : .48)}; },
    draw(g, w, h, m) {
      const {s, ui, small} = m, once = m.mem.live || m.hold;
      room(g, w, h, m);
      if (ui.fit) this.fit(g, m, area(m));
      else if (ui.circ) this.circle(g, m);
      else if (ui.rows) this.rows(g, m, area(m));
      else if (ui.race) this.race(g, m, area(m), ui.race > 1);
      else if (ui.bar || ui.tri) { const [a, b] = panes(m); smash(g, m, a, {once, ask: ui.ask}); (ui.bar ? bars : triangle)(g, m, b); } else smash(g, m, area(m), {once, ask: ui.ask, lab: ui.nolab ? 0 : 1});
      for (const k of hitX.knobs(m)) pen.knob(g, k.x, k.y, ANG, (m.s.th - 90) * -RAD + (0), m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
    /* 튕긴 파장을 여러 값으로 넣어 보기 */
    fit(g, m, r) {
      const {s, small} = m, F = axes(g, m, r, {xa: 10, xb: 16, yb: 40, yt: [10, 20, 30, 40], xt: small ? [10, 12] : [10, 11, 12, 13, 14], xn: small ? '튕긴 파장 (pm)' : '넣어 본 튕긴 파장', yn: '전자의 에너지 (keV)', xc: OUT, yc: ELT}), px = small ? 13 : 16, A = [], B = [], lost = v => M.energy(s.L) - M.energy(v), need = v => M.need(s.L, s.th, v).K, W0 = W(s);
      for (let i = 0; i <= 80; i++) { const v = 10 + 6 * i / 80; A.push([F.X(v), F.Y(need(v))]); if (lost(v) <= 40.5) B.push([F.X(v), F.Y(lost(v))]); }
      pen.line(g, A, EL, small ? 3 : 4.6); pen.line(g, B, OUT, small ? 3 : 4.6);
      const t = still ? 0 : m.t % 9, v = still || t > 6 ? W0 : 12.7 + 2.3 * cos(t / 6 * 2 * PI), a = need(v), b = lost(v), ok = abs(v - W0) < .06, x = F.X(v);
      if (!ok && b < 40) { pen.line(g, [[x, F.Y(a)], [x, F.Y(b)]], '#8d96ab', small ? 2 : 3, [5, 4]); pen.dot(g, x, F.Y(a), small ? 5 : 8, EL); pen.dot(g, x, F.Y(b), small ? 5 : 8, OUT); const side = v > 13.4 ? 'right' : 'left'; pen.chip(g, b < a ? '아직 모자라요' : '너무 많이 잃어요', x + (side === 'left' ? 1 : -1) * (small ? 8 : 14), (F.Y(a) + F.Y(b)) / 2, small ? 13 : 15, {al: side, c: C.soft, W: m.w}); }
      if (ok) { const y = F.Y(a); pen.line(g, [[x, y], [x, F.y1]], ADD, small ? 2 : 3, [6, 5]); pen.dot(g, x, y, small ? 7 : 11, '#fff'); pen.dot(g, x, y, small ? 5 : 8, ADD); pen.chip(g, `${num(W0, 2)} pm`, x + (small ? 7 : 12), F.y1 - (small ? 16 : 26), px, {al: 'left', c: ADD}); pen.chip(g, `${num(a, 1)} keV`, x, y - (small ? 17 : 28), px, {c: ELT}); }
      pen.text(g, small ? '운동량이 맞으려면' : '운동량이 맞으려면 필요한 에너지', F.X(small ? 13.9 : 14.2), F.Y(need(14.2)) + (small ? 14 : 24), small ? 13 : 15, {c: ELT, w: 600});
      pen.text(g, small ? '광자가 잃은 것' : '광자가 잃은 에너지', F.X(14.25) - (small ? 8 : 14), F.Y(37), small ? 13 : 15, {al: 'right', c: OUT, w: 600});
    },
    circle(g, m) {
      const {s, small} = m, q = this.ring(m), {r, R, x, y} = q, b = panes(m, 1.15)[1], th = s.th * RAD, px = small ? 13 : 16, c = cos(th);
      card(g, r.x, r.y, r.w, r.h);
      pen.dot(g, x, y, R, 'rgba(47,127,208,.06)'); arc(g, x, y, R, 0, 7, '#a9b3c9', small ? 2 : 3);
      pen.line(g, [[x - R, y], [x + R, y]], '#a9b3c9', small ? 1.6 : 2);
      pen.line(g, [[x + R * c, y], [x + R * c, y - R * sin(th)]], '#8d96ab', small ? 1.6 : 2.2, [5, 4]);
      if (s.th > 6) arc(g, x, y, R * .24, -th, 0, ANG, small ? 2.4 : 4);
      pen.arrow(g, x, y, x + R * c * .96, y - R * sin(th) * .96, OUT, small ? 3.4 : 5.4);
      pen.arrow(g, r.x + (small ? 4 : 12), y + (small ? 0 : 0), x - R - (small ? 2 : 5), y, IN, small ? 3 : 4.6);
      const ty = y + R + (small ? 12 : 22);
      if (s.th > 2) { pen.line(g, [[x + R * c, y], [x + R, y]], ADD, small ? 6 : 10); for (const v of [c, 1]) pen.line(g, [[x + R * v, y + 4], [x + R * v, ty]], 'rgba(194,58,43,.4)', 1.5, [4, 4]); pen.span(g, x + R * c, ty, x + R, ty, ADD, small ? 2.4 : 3.6, small ? 4 : 6); }
      elec(g, x, y, small ? 6 : 10);
      pen.text(g, `늘어난 ${num(D(s), 2)} pm`, clamp(x + R * (c + 1) / 2, r.x + (small ? 54 : 80), r.x + r.w - (small ? 54 : 80)), ty + (small ? 14 : 22), px, {halo: 4, c: ADD, w: 600});
      if (!small) pen.text(g, '반지름 2.43 pm', r.x + 18, r.y + 26, 15, {al: 'left', halo: 0, c: C.soft});
      /* 처음 물결과 튕긴 물결을 나란히 */
      card(g, b.x, b.y, b.w, b.h);
      const x0 = b.x + (small ? 9 : 24), wd = b.w - (small ? 18 : 48), k = wd / (2.02 * 14.86);
      [[s.L, IN, '처음 물결', .3], [W(s), OUT, '튕긴 물결', .68]].forEach(([l, col, t, f]) => {
        const Y = b.y + b.h * f, a = small ? 13 : 28, p = []; for (let i = 0; i <= 160; i++) { const u = wd * i / 160; p.push([x0 + u, Y - a * cos(u / (l * k) * 2 * PI)]); } pen.line(g, p, col, small ? 2.6 : 4.2);
        pen.text(g, t, x0, Y - a - (small ? 10 : 18), px, {al: 'left', halo: 0, c: col, w: 600});
        const Y2 = Y + a + (small ? 9 : 16); pen.span(g, x0, Y2, x0 + l * k, Y2, col, small ? 2.2 : 3.2, small ? 4 : 6); if (l > s.L + .02) pen.line(g, [[x0 + s.L * k, Y2], [x0 + l * k, Y2]], ADD, small ? 5 : 8);
        pen.text(g, `${num(l, 2)} pm`, x0 + l * k / 2, Y2 + (small ? 12 : 19), px, {halo: 4, c: col, w: 600});
      });
    },
    rows(g, m, r) {
      const {small} = m, px = small ? 13 : 16, x0 = r.x + (small ? 12 : 30), wd = r.w - (small ? 24 : 60), k = wd / 78;
      card(g, r.x, r.y, r.w, r.h);
      [10, 40, 70].forEach((L, i) => {
        const y = r.y + r.h * (small ? .2 : .19) + i * r.h * (small ? .315 : .31), H = small ? 15 : 34, n = 2.426;
        pen.box(g, x0, y, L * k, H, small ? 3 : 6, IN); g.save(); g.beginPath(); g.rect(x0, y, L * k, H); g.clip(); const p = []; for (let u = 0; u <= L * k; u += 1.5) p.push([x0 + u, y + H / 2 - H * .28 * sin(u / (small ? 9 : 17))]); pen.line(g, p, 'rgba(255,255,255,.55)', small ? 1.6 : 2.6); g.restore();
        pen.box(g, x0 + L * k, y, n * k, H, 2, ADD);
        pen.text(g, `처음 ${L} pm`, x0, y - (small ? 10 : 17), px, {al: 'left', halo: 0, c: IN, w: 600});
        const X = x0 + (L + n) * k; pen.line(g, [[x0 + L * k, y + H + 3], [x0 + L * k, y + H + (small ? 7 : 12)]], ADD, 2); pen.line(g, [[X, y + H + 3], [X, y + H + (small ? 7 : 12)]], ADD, 2);
        const right = L > 60, tx = right ? x0 + L * k - (small ? 5 : 8) : X + (small ? 6 : 12);
        pen.text(g, '+2.43 pm', right ? X : tx, right ? y - (small ? 10 : 17) : y + H / 2, px, {al: right ? 'right' : 'left', halo: 4, c: ADD, w: 600});
        pen.text(g, small ? `에너지 ${num((1 - L / (L + n)) * 100, 0)}% 잃음` : `광자가 에너지의 ${num((1 - L / (L + n)) * 100, 0)}%를 잃어요`, right ? x0 + (small ? 92 : 150) : tx + (small ? 66 : 96), right ? y - (small ? 10 : 17) : y + H / 2, px, {al: 'left', halo: 4, c: ELT});
      });
    },
    /* 부딪히기 전과 뒤의 광자를 나란히 달리게 한다 */
    race(g, m, r, on) {
      const {small} = m, px = small ? 13 : 16, t = still ? .7 : (m.t % 4) / 3.4, x0 = r.x + (small ? 40 : 90), wd = r.w - (small ? 84 : 190), k = on ? clamp(t, 0, 1) : .06;
      card(g, r.x, r.y, r.w, r.h);
      [['부딪히기 전 10 pm', IN, 1, .32], ['부딪힌 뒤 12.43 pm', OUT, 1.243, .7]].forEach(([n, c, l, f]) => {
        const y = r.y + r.h * f; pen.box(g, r.x + 8, y - (small ? 13 : 28), r.w - 16, small ? 26 : 56, 8, '#dfe3ee'); for (let i = 1; i < 6; i++) pen.line(g, [[x0 + wd * i / 5, y - (small ? 13 : 28)], [x0 + wd * i / 5, y + (small ? 13 : 28)]], '#fff', 2);
        wave(g, x0 + wd * k, y, 0, small ? 62 : 118, (small ? 11 : 20) * l, small ? 8 : 16, c, small ? 2.6 : 4, still ? 0 : m.t * 8 / l);
        pen.text(g, n, r.x + (small ? 12 : 24), y - (small ? 25 : 48), px, {al: 'left', halo: 0, c, w: 600});
      });
      if (on) pen.chip(g, '둘 다 1초에 약 30만 km', r.x + r.w / 2, r.y + r.h * .51, px, {c: C.ink, W: m.w}); else pen.text(g, '?', r.x + r.w * .6, r.y + r.h * .7, small ? 34 : 56, {halo: 0, c: '#8d96ab', w: 600});
    },
  };

  /* ══ 2. 재어 보기 ══ */
  const XMIN = 69.2, XMAX = 77.2, GREEN = '#1f8f4a', L0 = s => (round(s.src) ? 500000 : M.MO), R0 = s => M.shift(s.th) / L0(s) * 100;
  const HIST = [45, 90, 135];
  /* 위에서 본 장치: X선관, 흑연, 돌아가는 팔 위의 틈새 · 결정 · 검출기 */
  const rig = (m, r) => { const {small} = m, L = min(r.h * .72, r.w * .45); return {C: [r.x + r.w * .52, r.y + min(r.h * .84, r.h / 2 + L * .5)], L}; };
  const setup = (g, m, r, o = {}) => {
    const {s, small} = m, {C: [x, y], L} = rig(m, r), a = -s.th * RAD, px = small ? 13 : 15, z = L / 270, vis = round(s.src), c1 = vis ? GREEN : IN;
    card(g, r.x, r.y, r.w, r.h);
    g.save(); g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 12); g.clip();
    arc(g, x, y, L * .98, -150 * RAD, 0, '#dfe3ee', small ? 9 : 18);
    for (let d = 0; d <= 150; d += 15) { const q = -d * RAD, k = d % 45 === 0; pen.line(g, [[x + cos(q) * L * .945, y + sin(q) * L * .945], [x + cos(q) * L * (k ? 1.015 : .985), y + sin(q) * L * (k ? 1.015 : .985)]], '#8f97a8', k ? 2 : 1.2); }
    /* X선관 또는 초록 레이저 */
    const tx = r.x + (small ? 5 : 14), tw = x - tx - L * .34, th = 62 * z;
    pen.line(g, [[tx + tw, y], [x, y]], c1, small ? 3 : 5);
    pen.line(g, [[x, y], [min(r.x + r.w - 4, x + L * .8), y]], vis ? 'rgba(31,143,74,.3)' : 'rgba(35,96,196,.3)', small ? 2 : 3.4, [6, 5]);
    pen.box(g, tx, y - th / 2, tw, th, 8 * z, '#5a6877'); pen.box(g, tx, y - th / 2, tw, th * .26, 8 * z, '#7b8998');
    if (!vis) { g.beginPath(); g.ellipse(tx + tw * .5, y + 2 * z, tw * .36, th * .27, 0, 0, 7); g.fillStyle = 'rgba(205,225,245,.75)'; g.fill(); pen.line(g, [[tx + tw * .22, y + 2 * z], [tx + tw * .46, y + 2 * z]], '#b9793a', 5 * z); pen.area(g, [[tx + tw * .6, y - 10 * z], [tx + tw * .72, y - 10 * z], [tx + tw * .72, y + 14 * z], [tx + tw * .68, y + 14 * z]], '#8b97a4'); } else pen.dot(g, tx + tw - 6 * z, y, 6 * z, GREEN);
    pen.box(g, tx + tw + 5 * z, y - 44 * z, 12 * z, 38 * z, 2, '#3f4a57'); pen.box(g, tx + tw + 5 * z, y + 6 * z, 12 * z, 38 * z, 2, '#3f4a57');
    /* 돌아가는 팔 */
    g.save(); g.translate(x, y); g.rotate(a);
    pen.box(g, 0, 26 * z, L * .98, 9 * z, 4 * z, '#c3cad8');
    const Cx = L * .58, B = 2 * 6.7 * 2.2 * RAD, dx = L * .3;
    pen.line(g, [[20 * z, 0], [Cx, 0]], OUT, small ? 2.6 : 4.2); pen.line(g, [[Cx, 0], [Cx + cos(B) * dx, sin(B) * dx]], OUT, small ? 2.6 : 4.2);
    for (const q of [.2, .4]) for (const v of [-1, 1]) pen.box(g, L * q, v > 0 ? 5 * z : -27 * z, 9 * z, 22 * z, 1.5, '#3f4a57');
    g.save(); g.translate(Cx, 0); g.rotate(B / 2); pen.box(g, -26 * z, -23 * z, 52 * z, 22 * z, 2, '#9fd3ea'); for (let i = 1; i < 4; i++) pen.line(g, [[-26 * z, -(1 + i * 5.5) * z], [26 * z, -(1 + i * 5.5) * z]], 'rgba(20,80,120,.35)', 1.4); pen.line(g, [[-26 * z, -1 * z], [26 * z, -1 * z]], '#3f87ab', small ? 1.6 : 2.6); g.restore();
    g.save(); g.translate(Cx + cos(B) * dx, sin(B) * dx); g.rotate(B); pen.box(g, -4 * z, -19 * z, 62 * z, 38 * z, 8 * z, '#6a5a94'); pen.box(g, -4 * z, -19 * z, 62 * z, 10 * z, 6 * z, '#8b7bb8'); pen.box(g, -8 * z, -8 * z, 8 * z, 16 * z, 2, '#efeaf8'); g.restore();
    g.restore();
    /* 흑연 덩어리 */
    pen.box(g, x - 19 * z, y - 19 * z, 38 * z, 38 * z, 5 * z, '#33383f'); for (let i = 0; i < 6; i++) { const X = x + (i % 3 - 1) * 11.5 * z + (i > 2 ? 5 * z : 0), Y = y + (i > 2 ? 7 : -7) * z; g.beginPath(); for (let k = 0; k <= 6; k++) { const q = k * PI / 3 + PI / 6; g[k ? 'lineTo' : 'moveTo'](X + 6 * z * cos(q), Y + 6 * z * sin(q)); } g.strokeStyle = 'rgba(200,210,220,.45)'; g.lineWidth = 1; g.stroke(); }
    if (s.th > 12) { arc(g, x, y, L * .27, a, 0, ANG, small ? 2.4 : 4); }
    g.restore();
    const A = s.th > 12 ? a / 2 : -.35; pen.chip(g, `${num(s.th)}°`, x + cos(A) * L * (small ? .42 : .38), y + sin(A) * L * (small ? .42 : .38), small ? 13 : 16, {c: ANG, W: m.w});
    if (!small && o.lab !== 0) { pen.text(g, vis ? '초록 레이저' : 'X선관', tx + tw / 2, y - th / 2 - 14, px, {c: C.soft}); pen.text(g, '흑연', x, y + 38 * z + 6, px, {c: C.soft}); if (s.th > 30) { const n = -a, q = L * .58; pen.text(g, '결정', x + cos(a) * q - sin(n) * 34, y + sin(a) * q - cos(n) * 26, px, {c: '#2f7ca1'}); } }
  };
  /* 파장마다의 세기. to 가 있으면 그 파장까지만 그린다 */
  const spect = (g, m, r, o = {}) => {
    const {s, small} = m, px = small ? 13 : 15, th = o.th ?? s.th, F = axes(g, m, r, {l: small ? 2 : -6, xa: XMIN, xb: XMAX, yb: 1.12, xt: small ? [71, 73] : r.w > 420 ? [70, 71, 72, 73, 74, 75] : [70, 72, 74], xn: '파장 (pm)', yn: '세기', xc: OUT, yc: C.ink}), end = o.to ?? XMAX, p = [], p2 = [];
    const dense = (f, b) => { const a = []; for (let v = XMIN; v <= b + 1e-9; v += .05) a.push([F.X(v), F.Y(f(v))]); return a; };
    if (o.ghost != null) { const q = dense(v => M.scan(v, M.MO, o.ghost), XMAX); pen.area(g, [[F.x0, F.y1], ...q, [F.x1, F.y1]], 'rgba(120,132,145,.2)'); pen.line(g, q, '#7c8893', small ? 2 : 3, [6, 5]); }
    if (!o.only) {
      const fr = th < .5 ? 0 : M.FREE(th), bump = (c, k) => v => k * exp(-.5 * ((v - c) / M.WID) ** 2);
      if (th >= .5) { const q = dense(bump(M.after(M.MO, th), fr), end); pen.area(g, [[F.x0, F.y1], ...q, [q.at(-1)[0], F.y1]], 'rgba(160,58,148,.26)'); }
      const q = dense(bump(M.MO, 1 - fr), end); pen.area(g, [[F.x0, F.y1], ...q, [q.at(-1)[0], F.y1]], 'rgba(35,96,196,.24)');
      pen.line(g, dense(v => M.scan(v, M.MO, th), end), C.ink, small ? 2.4 : 3.6);
      if (o.to) pen.dot(g, F.X(end), F.Y(M.scan(end, M.MO, th)), small ? 4.5 : 7, OUT);
    } else pen.line(g, dense(v => M.scan(v, M.MO, 0), XMAX), IN, small ? 2.4 : 3.6);
    if (o.mark && th > 20) {
      const y = F.Y(1.03), a = F.X(M.MO), b = F.X(M.after(M.MO, th)); for (const [X, c] of [[a, IN], [b, OUT]]) pen.line(g, [[X, y - 5], [X, F.y1]], c, 1.6, [5, 4]);
      pen.span(g, a, y, b, y, ADD, small ? 2.4 : 3.4, small ? 4 : 6); pen.chip(g, `${num(M.shift(th), 2)} pm`, (a + b) / 2, y - (small ? 1 : 2), small ? 13 : 15, {c: ADD, W: m.w});
      if (!small) { pen.text(g, '그대로', a, F.Y(1 - M.FREE(th) + .1), 15, {c: IN, w: 600}); pen.text(g, '옮겨 간 것', b, F.Y(M.FREE(th) + .1), 15, {c: OUT, w: 600}); }
    }
    return F;
  };
  const atom = (g, x, y, R, m, o) => {
    const {small} = m, inn = [2.6, -.6], out = [.5, 2.2, 3.7, 5.35];
    for (const q of [.4, .92]) arc(g, x, y, R * q, 0, 7, 'rgba(120,130,160,.4)', small ? 1.3 : 2);
    pen.ball(g, x, y, R * .15, '#5f6b7b');
    for (const a of inn) elec(g, x + cos(a) * R * .4, y + sin(a) * R * .4, small ? 4.6 : 8);
    for (const a of out) if (!(o.off && a === out[3])) elec(g, x + cos(a) * R * .92, y + sin(a) * R * .92, small ? 4.6 : 8);
  };

  const meas = {
    k: '재어 보기', nick: '콤프턴의 측정', s: {th: 90, src: 0}, b: {th: 90, src: 0}, act: 'th', cols: '1.05fr 1fr 1.1fr 1.15fr',
    n: {
      th: {i: 1, at: [0, 0], n: '검출기의 각 θ', u: '°', min: 0, max: 150, step: 15, c: ANG},
      src: {i: 1, at: [0, 1], n: '쏜 빛', opts: ['X선', '초록빛'], c: IN},
      c: {at: [1, 0], n: '1 − cos θ', d: 2, c: REL, f: s => M.less(s.th), e: s => { const v = num(cos(s.th * RAD), 2); return v[0] === '−' ? `1 − (${v})` : `1 − ${v}`; }, hi: () => 2.05},
      D: {at: [2, 0], n: '늘어난 파장', u: 'pm', d: 2, c: ADD, f: s => M.shift(s.th), e: s => `2.426 pm × ${tint(REL, num(M.less(s.th), 2))}`, hi: () => 5},
      R: {at: [3, .5], n: '파장이 변한 비율', u: '%', c: EL, t: ELT, f: R0, fmt: v => (v < 1e-9 ? '0' : v < .01 ? num(v, v < .0001 ? 5 : 4) : num(v, 1)), tag: () => '', e: s => `${tint(ADD, num(M.shift(s.th), 2))} ÷ ${tint(IN, round(s.src) ? '500,000 pm' : '70.8 pm')}`},
    },
    l: [['th', 'c'], ['c', 'D', '곧은 비례'], ['D', 'R'], ['src', 'R', '처음 파장으로 나눠요']],
    enter(m) { m.mem.pt = new Set(still && m.ui.line ? [0, 45, 90, 135] : []); m.mem.w = 0; },
    tick(m, e) {
      if (m.ui.line !== 1 && m.ui.line !== 2) return;
      const q = m.mem; if (!q.pt) q.pt = new Set();
      if (q.at !== m.s.th) { q.at = m.s.th; q.w = 0; }
      q.w = (q.w || 0) + e;
      if (!m.tw && (q.w > .3 || still) && m.s.th % 15 === 0) q.pt.add(m.s.th);
    },
    steps: [
      {
        k: '예상', h: '흑연에서 옆으로 튕긴 X선을<br>재면 봉우리는 몇 개일까요?', p: '몰리브데넘에서 나온 70.8 pm의 X선을 흑연에 쏘고, 90° 옆에서 파장마다의 세기를 재요. 파란 선은 쏘기 전의 X선이에요.',
        s: {th: 90, src: 0}, show: [], fix: 1, ui: {set: 1, sp: 1, only: 1}, ask: ['처음 자리에 하나', '옮겨 간 자리에 하나', '두 자리에 하나씩'],
        a: {h: '처음 자리에 하나,<br>옮겨 간 자리에 하나예요', show: ['D'], ui: {set: 1, sp: 1, mark: 1}, p: ['처음 자리에도 있지만 더 긴 파장에 하나가 또 생겼어요. 1923년 콤프턴이 잰 값은 73.0 pm로, 셈한 73.2 pm와 거의 같아요.', '옮겨 간 봉우리가 있어요. 그런데 처음 자리에도 하나가 남아 있어요. 1923년 콤프턴이 잰 값은 73.0 pm로, 셈한 73.2 pm와 거의 같아요.', '맞아요. 1923년 콤프턴이 잰 옮겨 간 봉우리는 73.0 pm로, 셈한 73.2 pm와 거의 같아요. 두 봉우리의 높이는 모형으로 정했어요.']},
        go: '파장은 어떻게 쟀을까요?',
      },
      {
        k: '분광기', h: '결정을 조금씩 돌리면<br>파장이 하나씩 골라져요', p: '결정의 원자 면들이 튕긴 X선은 결정의 각마다 한 파장만 마루끼리 맞아 세져요. 결정을 돌리며 세기를 재면 그래프가 그려져요. 빛이 물결처럼 겹치는 성질을 쓰는 거예요.',
        s: {th: 90, src: 0}, show: ['D'], lit: ['D'], fix: 1, ui: {bragg: 1},
      },
      {
        k: '두 봉우리', h: '꽉 묶인 전자에 맞으면<br>원자가 통째로 받아요', p: '바깥 전자는 헐겁게 묶여 있어 홀로 튀어 나가고 파장이 길어져요. 안쪽 전자는 꽉 묶여 있어 원자가 함께 받아요. 탄소 원자는 전자보다 약 2만 2천 배 무거워서 0.0001 pm만 늘어요.',
        s: {th: 90, src: 0}, show: ['D'], lit: ['th', 'D'], fix: 1, ui: {atoms: 1},
      },
      {
        k: '각마다', h: '각을 키우면<br>한 봉우리만 걸어가요', p: '콤프턴은 45°, 90°, 135°에서 쟀어요. 처음 자리의 봉우리는 늘 그 자리인데, 전자에 맞은 봉우리는 각이 클수록 긴 파장 쪽으로 옮겨 가요.',
        s: {th: 135, src: 0}, b: {th: 45, src: 0}, show: ['c', 'D'], lit: ['th', 'c', 'D'], fix: 1, ui: {stack: 1},
      },
      {
        k: '직선', h: '검출기를 돌려<br>네 곳에서 재어 보세요', p: '각을 바꾸고 잠깐 멈추면 점이 하나 찍혀요. 가로는 1 − cos θ, 세로는 늘어난 파장이에요. 점은 공식으로 셈한 값이에요.',
        s: {th: 0, src: 0}, b: {th: 90, src: 0}, show: ['c', 'D'], lit: ['th', 'c', 'D'], fix: ['src'], ui: {line: 1, k: 1}, need: m => m.mem.pt && m.mem.pt.size >= 4 && !m.hold,
        a: {h: '점이 모두<br>한 직선 위에 있어요', p: '기울기는 2.43 pm예요. 이 값이 h/mc와 같으니 거꾸로 전자의 질량을 셈할 수 있어요. h ÷ (2.43 pm × c) = 9.1×10⁻³¹ kg이에요. 저울 없이 전자의 질량이 나왔어요.', show: ['c', 'D'], ui: {line: 2, k: 1}},
      },
      {
        k: '초록빛', h: '눈에 보이는 빛으로는<br>왜 안 보였을까요?', p: '초록빛의 파장은 500 nm, 곧 500,000 pm예요. 똑같이 2.43 pm가 늘어도 0.0005%뿐이에요. 500 m 길이 2.4 mm 길어진 셈이라 알아챌 수 없어요. 그래서 파장이 짧은 X선이 필요했어요.',
        s: {th: 90, src: 1}, b: {th: 90, src: 0}, act: 'src', fix: 1, lit: ['src', 'D', 'R'], ui: {road: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (round(s.src) ? '초록빛은 어느 각에서도<br>옮겨 간 것이 안 보여요' : s.th < 5 ? '정면에서는<br>봉우리가 하나예요' : `${num(s.th)}°에서는 두 봉우리가<br>${num(M.shift(s.th), 2)} pm 떨어져요`), p: '팔을 끌어 검출기를 돌리고 쏜 빛도 바꿔 보세요. 두 봉우리의 높이와 폭은 보기 쉽게 정한 모형이에요. <b>λ′ − λ = (h/mc)(1 − cos θ)</b>',
        s: {th: 60, src: 0}, b: {th: 90, src: 0}, ui: {set: 1, sp: 1, mark: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '회색 그래프를 얻은<br>검출기의 각을 맞춰 보세요', p: '두 봉우리의 사이는 4.14 pm예요. 4.14 ÷ 2.43 = 1.7이니 1 − cos θ가 1.7인 각이에요.',
            s: {th: 45, src: 0}, b: {th: 45, src: 0}, show: [], fix: ['src'], ui: {set: 1, sp: 1, ghost: 135, k: 1}, after: {ghost: 0, mark: 1}, btn: '확인', ok: m => m.s.th === 135,
            yes: '맞았어요. 135°예요', yp: 'cos 135° = −0.71이니 1 − cos θ = 1.71이에요. 뒤쪽으로 튕긴 X선일수록 파장이 많이 길어져요.',
            no: ({s}) => `지금은 ${num(M.shift(s.th), 2)} pm 떨어져 있어요. ${s.th < 135 ? '더 돌려야 해요.' : '너무 돌렸어요.'}`,
          },
          {
            h: '90°에서 2.43 pm 늘었어요.<br>60°에서는 얼마나 늘까요?', p: 'cos 60° = 0.5예요. 늘어난 파장은 무엇에 비례했는지 떠올려 보세요.',
            s: {th: 90, src: 0}, b: {th: 90, src: 0}, show: [], fix: 1, ui: {line: 3}, after: {line: 4}, then: m => m.to({th: 60}), ask: ['1.21 pm', '1.62 pm', '2.43 pm'], ok: 0,
            yes: '맞았어요. 1.21 pm예요', yp: '1 − 0.5 = 0.5이니 2.426 × 0.5 = 1.21 pm예요. 각이 아니라 1 − cos θ에 비례해요.',
            why: ['', '각에 비례한다고 본 값이에요. 60 ÷ 90을 곱했지요. 직선이 된 가로축은 무엇이었나요?', '각이 달라지면 늘어난 길이도 달라졌어요.'],
          },
          {
            h: '이 장치에서 빛이<br>물결처럼 구는 곳은 어디일까요?', p: 'X선은 흑연에서 튕기고, 결정에서 파장별로 나뉘고, 검출기로 들어가요.',
            s: {th: 60, src: 0}, b: {th: 60, src: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {set: 1, two: 1}, after: {two: 2}, ask: ['전자에 부딪힐 때', '결정에서 나뉠 때', '물결인 곳은 없다'], ok: 1,
            yes: '맞았어요.<br>결정에서 나뉠 때예요', yp: '결정에서는 마루끼리 겹쳐 세지는 물결이고, 흑연에서는 전자와 부딪히는 알갱이예요. 한 장치 안에서 두 모습이 다 필요해요. 이것이 <b>빛의 이중성</b>이에요.',
            why: ['그때는 당구공처럼 에너지와 운동량을 주고받았어요.', '', '파장을 재려면 마루와 마루가 겹치는 성질이 필요했어요.'],
          },
        ],
      },
    ],
    split(m) { return cut(area(m), m.small ? [1.06, 1] : [1.2, 1], m.small ? 6 : 14); },
    knobs(m) { if (!m.ui.k) return []; const {C: [x, y], L} = rig(m, this.split(m)[0]), a = -m.s.th * RAD; return [{id: 'th', x: x + cos(a) * L * .98, y: y + sin(a) * L * .98, r: 40}]; },
    pull(m, id, X, Y) { const {C: [x, y]} = rig(m, this.split(m)[0]); m.set({th: clamp(round(Math.atan2(max(0, y - Y), X - x) / RAD / 15) * 15, 0, 150)}, 'th'); },
    draw(g, w, h, m) {
      const {s, ui, small} = m, r = area(m);
      room(g, w, h, m);
      if (ui.bragg) this.bragg(g, m, r);
      else if (ui.atoms) this.atoms(g, m, r);
      else if (ui.stack) this.stack(g, m, r);
      else if (ui.road) this.road(g, m, r);
      else {
        const [a, b] = this.split(m);
        setup(g, m, a);
        if (ui.line) this.line(g, m, b);
        else if (ui.two) this.both(g, m, b, ui.two > 1);
        else if (round(s.src)) this.green(g, m, b);
        else spect(g, m, b, {only: ui.only, mark: ui.mark, ghost: ui.ghost || null});
      }
      for (const k of meas.knobs(m)) pen.knob(g, k.x, k.y, ANG, (m.s.th - 90) * -RAD, m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
    /* 결정의 원자 면과 골라진 파장 */
    bragg(g, m, r) {
      const {small} = m, [a, b] = cut(r, [1, 1.12], small ? 6 : 14), T = 8, t = still ? 1 : clamp((m.t % T) / 6.4, 0, 1), L = mix(XMIN + .3, 75, t), px = small ? 13 : 15, tilt = 14 + (L - 72) * 2.6, I = M.scan(L, M.MO, 90);
      card(g, a.x, a.y, a.w, a.h);
      g.save(); g.beginPath(); g.roundRect(a.x, a.y, a.w, a.h, 12); g.clip();
      const cx = a.x + a.w * .5, cy = a.y + a.h * .52, q = tilt * RAD, d = small ? 15 : 31;
      g.save(); g.translate(cx, cy); g.rotate(-q);
      pen.box(g, -a.w * .33, -d * .4, a.w * .66, d * 3.1, 5, 'rgba(159,211,234,.45)');
      for (let i = 0; i < 4; i++) { pen.line(g, [[-a.w * .33, i * d * .82], [a.w * .33, i * d * .82]], 'rgba(47,124,161,.45)', 1.4); for (let k = -4; k <= 4; k++) pen.dot(g, k * a.w * .076, i * d * .82, small ? 2.6 : 5, '#2f7ca1'); }
      g.restore();
      /* 들어오는 X선은 늘 가로로 오고, 결정이 돈 각의 2배로 꺾여 나간다 */
      const len = a.w * .5, up = 2 * q;
      wave(g, cx - len * .52, cy - 2, 0, len * .8, small ? 9 : 16, small ? 5 : 10, IN, small ? 2.2 : 3.4, still ? 0 : m.t * 7);
      g.save(); g.globalAlpha = .1 + .9 * clamp(I * 1.7, 0, 1); wave(g, cx + cos(-up) * len * .5, cy - 2 + sin(-up) * len * .5, -up, len * .8, small ? 9 : 16, (small ? 6 : 12) * clamp(.25 + I * 1.4, 0, 1), OUT, small ? 2.4 : 3.8, still ? 0 : m.t * 7); g.restore();
      g.restore();
      pen.text(g, I > .3 ? '마루끼리 맞아 세져요' : '서로 어긋나 지워져요', a.x + a.w / 2, a.y + (small ? 15 : 28), px + 1, {halo: 0, c: I > .3 ? OUT : C.soft, w: 600});
      pen.text(g, small ? '돌린 각은 크게 그림' : '결정이 돌아가는 각은 크게 그렸어요', a.x + a.w / 2, a.y + a.h - (small ? 12 : 22), small ? 13 : 14, {halo: 0, c: C.soft});
      spect(g, m, b, {to: L});
    },
    /* 안쪽 전자와 바깥 전자 */
    atoms(g, m, r) {
      const {small} = m, px = small ? 13 : 16, t = still ? 1 : ease(clamp((m.t % 4 - .8) / 1.4, 0, 1));
      cut(r, [1, 1], small ? 6 : 14).forEach((c, i) => {
        card(g, c.x, c.y, c.w, c.h);
        g.save(); g.beginPath(); g.roundRect(c.x, c.y, c.w, c.h, 12); g.clip();
        const R = min(c.w * .27, c.h * .26), x = c.x + c.w * .5, y = c.y + c.h * (small ? .5 : .5), hit = i ? [x + cos(5.35) * R * .92, y + sin(5.35) * R * .92] : [x + cos(-.6) * R * .4, y + sin(-.6) * R * .4], wl = small ? 7 : 13, a = small ? 4 : 8, len = small ? 38 : 80, lw = small ? 2 : 3.2;
        atom(g, x, y, R, m, {off: i && t > .02});
        wave(g, c.x + len * .62 + 4, hit[1], 0, len, wl, a, IN, lw, still ? 0 : m.t * 7);
        pen.line(g, [[c.x + len * 1.2 + 6, hit[1]], hit], 'rgba(35,96,196,.35)', 1.6, [5, 4]);
        const up = hit[1] - len * .75 - (small ? 8 : 16);
        pen.line(g, [hit, [hit[0], up + len * .5]], 'rgba(160,58,148,.35)', 1.6, [5, 4]);
        wave(g, hit[0], max(c.y + len * .62 + (small ? 18 : 34), up), -PI / 2, len, i ? wl * 1.3 : wl, a, i ? OUT : IN, lw, still ? 0 : m.t * 7);
        if (i) { const e = [mix(hit[0], c.x + c.w - (small ? 14 : 30), t), mix(hit[1], hit[1] + c.h * .3, t)]; pen.line(g, [hit, e], 'rgba(224,112,28,.5)', small ? 2 : 3, [5, 4]); elec(g, e[0], e[1], small ? 6 : 10); } else for (const k of [1, 1.12]) arc(g, x, y, R * 1.08 * k, .5, 2.6, 'rgba(95,107,123,.4)', small ? 1.4 : 2.4);
        g.restore();
        pen.text(g, i ? '바깥 전자에 맞으면' : '안쪽 전자에 맞으면', c.x + (small ? 8 : 18), c.y + (small ? 14 : 26), px, {al: 'left', halo: 4, w: 600});
        pen.chip(g, i ? '전자 혼자 튀어 나감' : '원자가 통째로 받음', c.x + c.w / 2, c.y + c.h - (small ? 34 : 60), px, {c: i ? ELT : '#46596a'});
        pen.text(g, i ? '파장 +2.43 pm' : '파장 그대로', c.x + c.w / 2, c.y + c.h - (small ? 12 : 26), px, {halo: 4, c: i ? OUT : IN, w: 600});
      });
    },
    /* 네 각에서 잰 그래프를 층층이 */
    stack(g, m, r) {
      const {small} = m, px = small ? 13 : 16, x0 = r.x + (small ? 44 : 92), x1 = r.x + r.w - (small ? 10 : 30), X = v => x0 + (x1 - x0) * (v - XMIN) / (XMAX - XMIN), y0 = r.y + (small ? 24 : 40), y1 = r.y + r.h - (small ? 28 : 48), H = (y1 - y0) / 4, t = still ? 4 : clamp(m.t * 1.1, 0, 4);
      card(g, r.x, r.y, r.w, r.h);
      pen.line(g, [[X(M.MO), y0 - 6], [X(M.MO), y1]], IN, small ? 1.6 : 2.4, [6, 5]);
      [0, ...HIST].forEach((a, i) => {
        const b = y0 + H * (i + 1), k = clamp(t - i, 0, 1), p = []; for (let v = XMIN; v <= XMAX; v += .05) p.push([X(v), b - M.scan(v, M.MO, a) * H * .86 * k]);
        pen.area(g, [[x0, b], ...p, [x1, b]], 'rgba(160,58,148,.14)'); pen.line(g, [[x0, b], [x1, b]], '#c9cede', 1.5); pen.line(g, p, C.ink, small ? 2.2 : 3.4);
        pen.text(g, a ? `${a}°` : small ? '0°' : '쏜 것 0°', x0 - (small ? 6 : 14), b - H * .3, px, {al: 'right', halo: 0, c: ANG, w: 600});
        if (a && k > .5) { const xx = X(M.after(M.MO, a)); pen.dot(g, xx, b - M.scan(M.after(M.MO, a), M.MO, a) * H * .86 * k, small ? 4 : 7, ADD); pen.text(g, `+${num(M.shift(a), 2)} pm`, xx + (small ? 12 : 26), b - H * (small ? .56 : .56), px, {al: 'left', c: ADD, w: 600}); }
      });
      if (t > 3.5) pen.line(g, HIST.map(a => [X(M.after(M.MO, a)), y0 + H * (HIST.indexOf(a) + 2) - M.scan(M.after(M.MO, a), M.MO, a) * H * .86]), 'rgba(194,58,43,.45)', small ? 2 : 3, [6, 5]);
      for (const v of small ? [71, 73, 75] : [70, 71, 72, 73, 74, 75]) pen.text(g, `${v}`, X(v), y1 + (small ? 13 : 20), small ? 13 : 15, {halo: 0, c: C.soft});
      pen.text(g, small ? 'pm' : '파장 (pm)', x1, y1 + (small ? 13 : 20), small ? 13 : 15, {al: 'right', halo: 0, c: OUT, w: 600});
    },
    /* 1 − cos θ 와 늘어난 파장 */
    line(g, m, r) {
      const {s, ui, small, mem} = m, u = ui.line, F = axes(g, m, r, {xa: 0, xb: 2.05, yb: 5, yt: small ? [2, 4] : [1, 2, 3, 4, 5], xt: small ? [1] : r.w < 420 ? [.5, 1] : [.5, 1, 1.5], xn: '1 − cos θ', yn: small ? '늘어난 파장 (pm)' : '늘어난 파장 (pm)', xc: REL, yc: ADD, l: small ? 22 : 30}), px = small ? 13 : 15, on = u === 2 || u === 4;
      if (on) { pen.line(g, [[F.X(0), F.Y(0)], [F.X(2), F.Y(M.LC * 2)]], 'rgba(194,58,43,.5)', small ? 3 : 5); if (u === 2) { pen.line(g, [[F.X(0), F.Y(0)], [F.X(1), F.Y(0)], [F.X(1), F.Y(M.LC)]], C.ink, small ? 1.8 : 2.6, [6, 5]); pen.chip(g, '2.43 pm', F.X(1) + (small ? 6 : 10), F.Y(1.05), px, {al: 'left', c: ADD, W: m.w}); } }
      const pts = u > 2 ? [90, ...(u === 4 ? [60] : [])] : [...(mem.pt || [])];
      for (const a of pts) { pen.dot(g, F.X(M.less(a)), F.Y(M.shift(a)), small ? 6 : 9.5, '#fff'); pen.dot(g, F.X(M.less(a)), F.Y(M.shift(a)), small ? 4.6 : 7, ADD); if (!small || u > 2) pen.text(g, `${a}°`, F.X(M.less(a)) - (small ? 8 : 13), F.Y(M.shift(a)) - (small ? 9 : 15), small ? 13 : 14, {al: 'right', c: ANG, w: 600}); }
      if (u === 1) { const x = F.X(M.less(s.th)), y = F.Y(M.shift(s.th)); g.beginPath(); g.arc(x, y, small ? 9 : 14, 0, 7); g.strokeStyle = 'rgba(194,58,43,.45)'; g.lineWidth = 2; g.setLineDash([]); g.stroke(); pen.chip(g, `잰 곳 ${pts.length}`, F.x1, F.y0 + (small ? 8 : 12), px, {al: 'right', c: C.ink}); }
      if (u === 4) pen.chip(g, '1.21 pm', F.X(.5) + (small ? 9 : 16), F.Y(1.0), px, {al: 'left', c: ADD, W: m.w});
    },
    /* 500 m 길 끝의 2.4 mm */
    road(g, m, r) {
      const {small} = m, px = small ? 13 : 16, rgb = [47, 160, 88].join();
      card(g, r.x, r.y, r.w, r.h);
      g.save(); g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 12); g.clip();
      const y = r.y + r.h * .36, x0 = r.x + (small ? 10 : 26), x1 = r.x + r.w * (small ? .66 : .7), H = small ? 22 : 46;
      /* 길 */
      pen.fade(g, r.x, y - H * 1.7, r.w, H * 1.7, '#dcecf8', '#f2f8f2'); g.fillStyle = '#cfe3c4'; g.fillRect(r.x, y, r.w, H * 1.3);
      pen.box(g, x0, y + H * .1, x1 - x0, H * .8, 4, '#7d8794'); for (let i = 0; i < 14; i++) pen.box(g, x0 + (x1 - x0) * (i + .25) / 14, y + H * .47, (x1 - x0) / 28, H * .08, 1, '#fff');
      for (const k of [.06, .2, .37, .52, .7, .86]) { const X = mix(x0, x1, k), z = (small ? 9 : 19) * (1 + (k * 7 % 1) * .4); pen.line(g, [[X, y + 2], [X, y - z * .8]], '#8a6b4a', small ? 2 : 4); pen.dot(g, X, y - z * 1.3, z * .72, '#79b06a'); }
      pen.span(g, x0, y + H * 1.12, x1, y + H * 1.12, IN, small ? 2.2 : 3.2, small ? 4 : 6); pen.chip(g, '500 m', (x0 + x1) / 2, y + H * 1.12, px, {c: IN});
      /* 돋보기 */
      const R = min(r.h * .29, r.w * .17), X = r.x + r.w - R - (small ? 8 : 26), Y = y + H * .1;
      pen.line(g, [[X + R * .6, Y + R * .7], [X + R * 1.02, Y + R * 1.4]], '#6b5440', small ? 6 : 12); pen.line(g, [[x1, y + H * .5], [X - R, Y]], 'rgba(90,100,120,.4)', 1.5, [4, 4]);
      pen.dot(g, X, Y, R, '#fdfdff'); g.save(); g.beginPath(); g.arc(X, Y, R, 0, 7); g.clip(); pen.box(g, X - R, Y - R * .1, R * .62, R * .62, 0, '#7d8794'); const mm = R * .4, a = X - R * .38; pen.box(g, a, Y - R * .1, mm * 2.43, R * .62, 0, ADD); for (let i = 0; i < 8; i++) pen.line(g, [[a + mm * (i - 2), Y + R * .52], [a + mm * (i - 2), Y + R * .72]], C.ink, 1.4); g.restore(); arc(g, X, Y, R, 0, 7, '#6b7686', small ? 3 : 6);
      pen.text(g, '2.4 mm', X, Y - R * .42, px, {halo: 4, c: ADD, w: 600});
      g.restore();
      /* 두 빛의 비율 */
      const by = r.y + r.h * (small ? .74 : .72), bw = r.w * (small ? .42 : .5), bx = r.x + r.w * (small ? .27 : .24);
      [['X선 70.8 pm', IN, .0343, '3.4%'], ['초록빛 500,000 pm', GREEN, 0, '0.0005%']].forEach(([n, c, k, t], i) => {
        const Y1 = by + i * r.h * .15, h = small ? 13 : 26; pen.text(g, small ? (i ? '초록빛' : 'X선') : n, bx - (small ? 8 : 16), Y1 + h / 2, px, {al: 'right', halo: 0, c, w: 600});
        pen.box(g, bx, Y1, bw, h, 3, c); if (k) pen.box(g, bx + bw, Y1, bw * k, h, 1, ADD); else pen.line(g, [[bx + bw, Y1], [bx + bw, Y1 + h]], ADD, 1);
        pen.text(g, small ? t : `늘어난 몫 ${t}`, bx + bw * 1.035 + (small ? 5 : 12), Y1 + h / 2, px, {al: 'left', halo: 0, c: ELT, w: 600});
      });
    },
    green(g, m, r) {
      const {small} = m, F = axes(g, m, r, {l: small ? 2 : -6, xa: 400, xb: 700, yb: 1.12, xt: small ? [450, 550] : [450, 500, 550, 600], xn: '파장 (nm)', yn: '세기', xc: OUT, yc: C.ink}), px = small ? 13 : 15;
      for (let v = 400; v < 700; v += 4) { g.fillStyle = light.css(light.rgb(1239.84 / v)); g.fillRect(F.X(v), F.y1 + 2, F.X(v + 4) - F.X(v) + .6, small ? 3 : 5); }
      const p = []; for (let v = 400; v <= 700; v += .5) p.push([F.X(v), F.Y(exp(-.5 * ((v - 500) / 3) ** 2))]); pen.area(g, [[F.x0, F.y1], ...p, [F.x1, F.y1]], 'rgba(31,143,74,.3)'); pen.line(g, p, GREEN, small ? 2.6 : 4);
      pen.chip(g, small ? '하나로 보여요' : '두 봉우리가 하나로 보여요', F.X(516), F.Y(.8), px, {al: 'left', c: GREEN, W: m.w});
      pen.text(g, small ? `차이 ${num(M.shift(m.s.th), 2)} pm` : `${num(M.shift(m.s.th), 2)} pm는 ${r.w < 420 ? '너무 짧아요' : '이 눈금에 보이지 않아요'}`, F.x1, F.Y(.52), small ? 13 : 14, {al: 'right', c: ADD, w: 600});
    },
    both(g, m, r, on) {
      const {small} = m, px = small ? 13 : 16, H = (r.h - (small ? 6 : 14)) / 2, t = still ? 0 : m.t * 6;
      [0, 1].forEach(i => {
        const y = r.y + i * (H + (small ? 6 : 14)), cy = y + H * .58, x = r.x + r.w * .5; card(g, r.x, y, r.w, H);
        pen.text(g, i ? '결정에서' : '흑연에서', r.x + (small ? 9 : 18), y + (small ? 14 : 26), px, {al: 'left', halo: 0, w: 600});
        if (on) pen.chip(g, i ? '물결' : '알갱이', r.x + r.w - (small ? 7 : 16), y + (small ? 15 : 28), px, {al: 'right', c: i ? OUT : ELT});
        if (i) { for (let k = 0; k < 3; k++) for (let j = -4; j <= 4; j++) pen.dot(g, x + j * r.w * .085, cy + k * (small ? 10 : 22) - 2, small ? 2.4 : 4.6, '#2f7ca1'); const q = .42; for (const d of [0, 1]) { const Y0 = cy + d * (small ? 10 : 22) - 2, l = r.w * .3; wave(g, x - cos(q) * l * .55, Y0 - sin(q) * l * .55, q, l, small ? 8 : 15, small ? 3.4 : 6, IN, small ? 1.8 : 2.8, t); wave(g, x + cos(q) * l * .55, Y0 - sin(q) * l * .55, -q, l, small ? 8 : 15, small ? 3.4 : 6, OUT, small ? 1.8 : 2.8, t); } } else { const l = r.w * .2; pen.ball(g, x - r.w * .3, cy, small ? 7 : 13, '#3a78d4'); pen.arrow(g, x - r.w * .3 + (small ? 9 : 17), cy, x - r.w * .06, cy, IN, small ? 3 : 5); elec(g, x + r.w * .02, cy, small ? 7 : 13); const u = -.75; pen.arrow(g, x + r.w * .05, cy - 6, x + r.w * .05 + cos(u) * l, cy - 6 + sin(u) * l * .8, OUT, small ? 3 : 5); pen.arrow(g, x + r.w * .05, cy + 6, x + r.w * .05 + cos(.5) * l, cy + 6 + sin(.5) * l * .8, EL, small ? 3 : 5); }
      });
    },
  };
  Flow.add('G4-06', {parts: [hitX, meas]});
})();
