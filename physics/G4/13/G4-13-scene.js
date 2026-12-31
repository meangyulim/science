/* G4-13 기본 상호작용: 힘을 전하는 입자의 질량이 힘이 닿는 거리를 정하고, 네 가지 힘이 거리에 따라 다르게 나선다.
   배의 움직임과 입자의 크기는 알아보기 쉽게 꾸몄다. 닿는 거리는 ħc/mc² 로 어림한 값이고, 강한 힘은 유카와 꼴 모형이다. 계산은 G4-13-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G4_13, L = Flow.light;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot, log10, exp, atan2} = Math;
  const PRO = '#d0402c', NEU = '#7f8b97', ELE = '#2b62c0', SC = C.green, EC = '#2360c4', WC = '#7d57c2', GC = '#8a5c08', MC = C.plum, INK = '#33404c', TIME = '#287d8a';
  const ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2), run = (m, d, t0 = 0) => (still ? 1 : ease(clamp((m.t - t0) / d, 0, 1)));
  const P10 = v => 10 ** v, SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = n => (n < 0 ? '⁻' : '') + String(abs(n)).replace(/\d/g, d => SUP[d]);
  const sci = (v, d = 1) => { let n = floor(log10(v) + 1e-9), a = v / 10 ** n; if (a >= 10 - .5 * 10 ** -d) { a = 1; n++; } return `${a.toFixed(d)}×10${sup(n)}`; };
  const mev = v => (v < 1000 ? num(v) : num(v / 1000, v < 99500 ? 1 : 0)), mu = v => (v < 1000 ? 'MeV' : 'GeV'), mass = v => `${mev(v)} ${mu(v)}`;
  const fm = v => (v >= 10 ? num(v) : v >= 1 ? num(v, 1) : v >= .1 ? num(v, 2) : v >= .01 ? num(v, 3) : num(v, 4));
  const newton = v => (v >= 1000 ? (round(v / 100) * 100).toLocaleString('en-US') : v >= 10 ? num(v) : v >= .1 ? num(v, 1) : v >= 1e-3 ? num(v, 3) : sci(v));

  /* 그림 속 지수: 위 첨자를 작은 글자로 올려 쓴다 */
  const sp = (g, t, x, y, px, o = {}) => {
    const q = t.split(/([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/).filter(Boolean).map(k => (/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(k) ? [k.replace(/⁻/g, '−').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, d => SUP.indexOf(d)), px * .72, -px * .34] : [k, px, 0])), W = q.map(([k, z]) => pen.wide(g, k, z, o.w || 500)), all = W.reduce((a, b) => a + b, 0);
    let X = o.al === 'left' ? x : o.al === 'right' ? x - all : x - all / 2; q.forEach(([k, z, d], i) => { pen.text(g, k, X, y + d, z, {...o, al: 'left'}); X += W[i]; });
  };

  /* ── 바탕과 도구 ── */
  const room = (g, w, h, m) => {
    const {A} = m; pen.fade(g, 0, 0, w, h, '#e9f1f7', '#fcfdfe');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 8, 0); s.addColorStop(0, 'rgba(252,253,254,1)'); s.addColorStop(1, 'rgba(252,253,254,0)'); g.fillStyle = '#fcfdfe'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 78, h); }
  };
  const area = m => { const {A, w, h, small} = m; return {x0: A.x0 + (small ? 6 : 14), x1: w - (small ? 6 : 26), y0: A.y0 + (small ? 0 : 10), y1: h - (small ? 6 : 18)}; };
  const box = m => { const {x0, x1, y0, y1} = area(m); return {x0, x1, y0, y1, T: x1 - x0, H: y1 - y0, px: m.small ? 13 : 16}; };
  const card = (g, x, y, w, h, c = '#fff') => { g.save(); g.shadowColor = 'rgba(40,70,100,.15)'; g.shadowBlur = 10; g.shadowOffsetY = 2; pen.box(g, x, y, w, h, 12, c); g.restore(); };
  const inside = (g, x, y, w, h, f) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, 12); g.clip(); f(); g.restore(); };
  const glow = (g, x, y, r, c, a) => { const s = g.createRadialGradient(x, y, 0, x, y, max(1, r)); s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.beginPath(); g.arc(x, y, max(1, r), 0, 7); g.fill(); };
  const ion = (g, x, y, r, c, t) => { pen.ball(g, x, y, r, c); if (t && r > 5) pen.text(g, t, x, y + 1, max(13, r * 1.1), {halo: 0, w: 700, c: '#fff'}); };
  const arr = (g, x, y, d, l, c, w) => { if (abs(l) < 1) return; if (abs(l) < w * 2.4) return pen.line(g, [[x, y], [x + d * l, y]], c, w); pen.arrow(g, x, y, x + d * l, y, c, w); };

  /* ── 1-1. 배 두 척과 공 ── */
  const boats = (g, w, h, m, go) => {
    const {small} = m, {x0, x1, y0, y1, T, H, px} = box(m), u = min(T / 560, H / 300), wy = y0 + H * .7; card(g, x0, y0, T, H);
    inside(g, x0, y0, T, H, () => {
      pen.fade(g, x0, y0, T, H * .7, '#cfe6f5', '#f2f8fb'); pen.area(g, [[x0, wy], ...Array.from({length: 13}, (_, i) => [x0 + T * i / 12, wy - H * (.1 + .07 * sin(i * 1.7) + .04 * sin(i * 3.1))]), [x1, wy]], '#a9c8b0'); pen.fade(g, x0, wy, T, H * .3, '#7db4d6', '#4f8fbb');
      const t = still ? 3.6 : m.t % 7, t0 = .9, t1 = 2.1, [va, vb] = M.boats(200, 10, 6), k = 62 * u, a = go ? max(0, t - t0) * va * k : 0, b = go ? max(0, t - t1) * vb * k : 0, cx = x0 + T / 2, D = min(T * .2, 130 * u), bob = i => (still ? 0 : sin(m.t * 1.7 + i) * 2 * u);
      const boat = (x, y, d, c, hold) => {
        pen.area(g, [[x - 66 * u, y - 14 * u], [x + 66 * u, y - 14 * u], [x + 46 * u, y + 16 * u], [x - 46 * u, y + 16 * u]], '#a8683a'); pen.box(g, x - 70 * u, y - 19 * u, 140 * u, 8 * u, 3, '#c98a55'); pen.line(g, [[x - 52 * u, y + 2 * u], [x + 52 * u, y + 2 * u]], 'rgba(255,255,255,.35)', 2);
        pen.box(g, x - 13 * u, y - 62 * u, 26 * u, 44 * u, 9 * u, c); pen.dot(g, x, y - 76 * u, 13 * u, '#f0c39c'); g.beginPath(); g.arc(x, y - 79 * u, 13.5 * u, PI, 2 * PI); g.fillStyle = '#4b3526'; g.fill(); pen.line(g, [[x + d * 4 * u, y - 52 * u], [x + d * 24 * u, y - (hold ? 50 : 58) * u]], '#f0c39c', 8 * u);
      };
      const ya = wy + 6 * u, xa = cx - D + a, xb = cx + D + b, f = clamp((t - t0) / (t1 - t0), 0, 1), fly = go && t >= t0 && t < t1;
      if (go && (a || b)) for (const [x, v] of [[cx - D, a], [cx + D, b]]) { g.save(); g.globalAlpha = .22; if (abs(v) > 8 * u) pen.area(g, [[x - 66 * u, ya - 14 * u], [x + 66 * u, ya - 14 * u], [x + 46 * u, ya + 16 * u], [x - 46 * u, ya + 16 * u]], '#fff'); g.restore(); }
      boat(xa, ya + bob(0), 1, '#e0713a', !go || t < t0); boat(xb, ya + bob(1.4), -1, '#3f8f6b', go && t >= t1);
      const hx = 32 * u, bx = fly ? mix(cx - D + hx, cx + D - hx, f) : !go || t < t0 ? xa + hx : xb - hx, by = ya - 52 * u - (fly ? sin(f * PI) * 42 * u : 0); pen.ball(g, bx, by, 13 * u, '#c23a2b');
      if (go && t > t0 + .3) pen.arrow(g, xa + 6 * u, ya + 36 * u, xa - 58 * u, ya + 36 * u, '#ffd98a', small ? 5 : 9); if (go && t > t1 + .2) pen.arrow(g, xb - 6 * u, ya + 36 * u, xb + 58 * u, ya + 36 * u, '#ffd98a', small ? 5 : 9);
      pen.line(g, [[x0, wy + 22 * u], [x1, wy + 22 * u]], 'rgba(255,255,255,.25)', 2, [18, 22]); if (go) pen.text(g, '움직임은 크게 그렸어요', x1 - (small ? 8 : 18), y1 - (small ? 10 : 18), small ? 13 : 14, {al: 'right', halo: 0, c: '#fff'});
    });
  };

  /* ── 1-2. 공 비유가 맞는 때와 안 맞는 때 ── */
  const limit = (g, w, h, m) => {
    const {small, fs} = m, {x0, y0, y1, T, H, px} = box(m), gap = small ? 5 : 14, a = (T - gap) / 2;
    [[ELE, '−', ELE, '−', 1, '전자와 전자', '밀어요: 공 비유가 맞아요'], [PRO, '+', ELE, '−', -1, '양성자와 전자', '당겨요: 공으로는 안 돼요']].forEach(([c1, s1, c2, s2, d, n, t], i) => {
      const x = x0 + i * (a + gap), cy = y0 + H * .46, q = still ? .5 : (sin(m.t * 1.1) + 1) / 2, D = a * (.22 + d * .035 * q), cx = x + a / 2, r = small ? 14 : min(H * .1, a * .1); card(g, x, y0, a, H, i ? '#fdf7f2' : '#fff');
      const f = still ? .45 : (m.t * .55) % 1, back = still ? 0 : floor(m.t * .55) % 2; L.packet(g, cx + (back ? 1 - 2 * f : 2 * f - 1) * (D - r * 1.5), cy, back ? PI : 0, 2.16, still ? 0 : m.t, small);
      ion(g, cx - D, cy, r, c1, s1); ion(g, cx + D, cy, i ? r * .8 : r, c2, s2); const l = small ? 22 : 48, y = cy; if (d > 0) { arr(g, cx - D - r - 4, y, -1, l, C.orange, small ? 4 : 8); arr(g, cx + D + r + 4, y, 1, l, C.orange, small ? 4 : 8); } else { arr(g, cx - D - r - 6 - l, y, 1, l, C.orange, small ? 4 : 8); arr(g, cx + D + r + 6 + l, y, -1, l, C.orange, small ? 4 : 8); }
      pen.text(g, n, cx, y0 + (small ? 15 : 34), px, {halo: 0, w: 600, c: C.soft}); const [p, q2] = t.split(': '); pen.text(g, small ? p : t, cx, y1 - (small ? 32 : 40), fs, {halo: 0, w: 600, c: d > 0 ? SC : PRO}); if (small) pen.text(g, q2, cx, y1 - 14, 13, {halo: 0, w: 600, c: d > 0 ? SC : PRO});
    });
  };

  /* ── 1-3. 빌린 에너지 × 시간: 넓이가 같은 네모 셋 ── */
  const loan = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1, T, H, px} = box(m), E = [100, 200, 400], L0 = x0 + (small ? 34 : 74), bt = y1 - (small ? 40 : 74), top = y0 + (small ? 30 : 58), gap = small ? 20 : 48, W = (x1 - (small ? 26 : 50) - L0 - gap * 2) / (1 + .5 + .25), hh = (bt - top) / 4, cyc = still ? .62 : (m.t % 5) / 4; card(g, x0, y0, T, H);
    pen.line(g, [[L0 - 6, top - 10], [L0 - 6, bt], [x1 - 12, bt]], '#9aa6b1', 1.8); let x = L0;
    E.forEach((e, i) => { const ww = W * 100 / e, H1 = hh * e / 100, f = clamp(cyc * 1.15 * e / 100 * .55, 0, 1), y = bt - H1, r = (small ? 7 : 13) * (1 + i * .28); pen.box(g, x, y, ww, H1, 3, 'rgba(217,98,11,.17)'); pen.box(g, x, y, max(2, ww * f), H1, 3, 'rgba(217,98,11,.5)'); g.strokeStyle = C.orange; g.lineWidth = small ? 1.6 : 2.4; g.setLineDash([]); g.strokeRect(x, y, ww, H1);
      if (f < 1) pen.ball(g, x + ww * f, y - r - 2, r, MC); else pen.text(g, '사라져요', x + ww / 2, y - (small ? 10 : 16), small ? 13 : 15, {halo: 3, c: C.soft}); pen.text(g, small ? `${e}` : `${e} MeV`, x + ww / 2 + (i === 2 && small ? 3 : 0), y + H1 / 2, i === 2 && small ? 13 : px, {halo: 3, w: 600, c: C.orangeT}); pen.text(g, `${num(M.time(e) * 1e24, 1)}`, x + ww / 2, bt + (small ? 11 : 20), px, {halo: 0, w: 600, c: TIME}); x += ww + gap; });
    pen.text(g, small ? '빌린 에너지 (MeV)' : '빌린 에너지', L0 - (small ? 26 : 56), y0 + (small ? 12 : 26), px, {al: 'left', halo: 0, w: 600, c: C.orangeT}); sp(g, small ? '갚기까지의 시간 (10⁻²⁴초)' : '갚아야 하는 시간 (10⁻²⁴초)', x1 - (small ? 8 : 20), y1 - (small ? 11 : 24), px, {al: 'right', halo: 0, w: 600, c: TIME}); pen.text(g, '세 네모의 넓이가 같아요', L0 + (small ? 4 : 10), y0 + H * .3, small ? 13 : 18, {al: 'left', halo: 0, w: 600, c: INK});
  };

  /* ── 1-4. 그 시간에 갈 수 있는 거리 ── */
  const proton = (g, x, y, r) => { const s = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); s.addColorStop(0, 'rgba(255,240,235,.95)'); s.addColorStop(1, 'rgba(208,64,44,.42)'); pen.dot(g, x, y, r, s); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = 'rgba(208,64,44,.8)'; g.lineWidth = max(1.3, r * .03); g.setLineDash([]); g.stroke(); };
  const flight = (g, w, h, m) => {
    const {small, s, b, fs} = m, {x0, x1, y0, y1, T, H, px} = box(m), N = 4.5, l = x0 + (small ? 68 : 134), k = (x1 - (small ? 14 : 40) - l) / N, cy = y0 + H * .4, ry = y0 + H * .8, R = M.reach(P10(s.m)), Rb = M.reach(P10(b.m)), sec = 1.5, t = still ? 1.2 : m.t % 3.6; card(g, x0, y0, T, H);
    inside(g, x0, y0, T, H, () => {
      const r = min(k * .84, H * .37), bw = min(R, N + 1) * k; const q = g.createLinearGradient(l, 0, l + max(2, bw * 1.4), 0); q.addColorStop(0, 'rgba(160,58,148,.34)'); q.addColorStop(.7, 'rgba(160,58,148,.14)'); q.addColorStop(1, 'rgba(160,58,148,0)'); g.fillStyle = q; g.fillRect(l, cy - H * .12, max(2, bw * 1.4), H * .24);
      proton(g, l, cy, r); g.save(); g.globalAlpha = R > 1.15 ? 1 : .45; proton(g, l + 2 * k, cy, r); g.restore(); const f = clamp(t / sec, 0, 1), X = l + min(R, N + 2) * k * f, out = R > N; if (t < sec) pen.ball(g, X, cy, small ? 7 : 13, MC); else if (!out) { const z = clamp((t - sec) / .6, 0, 1); if (z < 1) for (let i = 0; i < 9; i++) { const a = i * .7; pen.dot(g, X + cos(a) * 26 * z * (small ? .6 : 1), cy + sin(a) * 26 * z * (small ? .6 : 1), 3 * (1 - z) + .5, MC); } }
      if (!out) { pen.line(g, [[l + bw, cy - H * .2], [l + bw, ry]], MC, small ? 2 : 3, [6, 5]); } if (abs(R / Rb - 1) > .02 && Rb < N) pen.line(g, [[l + Rb * k, cy - H * .12], [l + Rb * k, ry]], '#a5b0ba', small ? 1.6 : 2.4, [3, 5]);
    });
    pen.line(g, [[l, ry], [x1 - 6, ry]], '#7d8a96', small ? 1.8 : 2.6); for (let i = 0; i <= 4; i++) { pen.line(g, [[l + i * k, ry - 5], [l + i * k, ry + 5]], '#7d8a96', 2); pen.text(g, i === 4 ? `${i} fm` : `${i}`, l + i * k, ry + (small ? 15 : 22), px, {halo: 0, c: C.soft}); }
    const X = l + min(R, N) * k; pen.chip(g, R > N ? `${fm(R)} fm까지` : `${fm(R)} fm`, clamp(X, x0 + 40, x1 - 46), y0 + (small ? 16 : 32), fs, {c: MC, W: w}); for (const q of [-.42, 2]) pen.text(g, '양성자', l + q * k, cy + (q > 0 ? H * .2 : 0), small ? 13 : 16, {halo: 3, w: 600, c: PRO});
  };

  /* ── 1-5. 유카와의 예언과 사진 건판 ── */
  const yukawa = (g, w, h, m) => {
    const {small, fs} = m, {x0, y0, y1, T, H, px} = box(m), a = T * .47, gap = small ? 5 : 14, X = x0 + a + gap, B = T - a - gap; card(g, x0, y0, a, H, '#fffdf4');
    for (let i = 1; i < 9; i++) pen.line(g, [[x0 + 8, y0 + H * i / 9], [x0 + a - 8, y0 + H * i / 9]], 'rgba(80,120,160,.16)', 1); const cx = x0 + a / 2; pen.text(g, '1935년, 종이 위', cx, y0 + H * .1, px, {halo: 0, w: 600, c: C.soft});
    const u = min(a / 300, H / 300), ny = y0 + H * .3; ion(g, cx - 42 * u, ny, 21 * u, PRO); ion(g, cx + 42 * u, ny, 21 * u, NEU); pen.line(g, [[cx - 42 * u, ny + 31 * u], [cx + 42 * u, ny + 31 * u]], INK, 1.6); for (const d of [-1, 1]) pen.line(g, [[cx + d * 42 * u, ny + 25 * u], [cx + d * 42 * u, ny + 37 * u]], INK, 1.6);
    pen.text(g, small ? '2 fm까지 닿으니' : '핵 속의 힘은 2 fm쯤 닿으니', cx, y0 + H * .52, px, {halo: 0, w: 600}); pen.text(g, small ? '197 ÷ 2 ≈ 100 MeV' : '질량은 197 ÷ 2 ≈ 100 MeV', cx, y0 + H * .66, px, {halo: 0, w: 600, c: MC}); pen.text(g, small ? '전자의 200배쯤!' : '전자의 200배쯤인 입자가 있다!', cx, y0 + H * .82, small ? 14 : 19, {halo: 0, w: 700, c: MC});
    card(g, X, y0, B, H, '#efe9da'); inside(g, X, y0, B, H, () => {
      const rr = i => { const v = sin(i * 127.1 + 311.7) * 43758.5453; return v - floor(v); }; for (let i = 0; i < 170; i++) pen.dot(g, X + rr(i) * B, y0 + rr(i + 500) * H, .7 + rr(i + 900) * 1.1, 'rgba(60,50,40,.3)');
      const A = [X + B * .1, y0 + H * .3], K = [X + B * .4, y0 + H * .72], Z = [X + B * .92, y0 + H * .3], f = still ? 1 : clamp((m.t % 8) / 3.2, 0, 1), n1 = 30, n2 = 40; for (let i = 0; i < n1 + n2; i++) { if (i / (n1 + n2) > f) break; const p = i < n1, q = p ? (i / n1) ** .75 : (i - n1) / n2, [P, Q] = p ? [A, K] : [K, Z]; pen.dot(g, mix(P[0], Q[0], q) + (rr(i + 40) - .5) * 3, mix(P[1], Q[1], q) + (rr(i + 80) - .5) * 3 + (p ? 0 : sin(q * 5) * 3), (small ? 1.7 : 3) * (p ? .8 + q * .6 : 1), '#2a211a'); }
      if (f > .4) { pen.text(g, '파이온', X + B * .15, y0 + H * .62, px, {halo: 4, w: 700, c: MC}); } if (f > .85) pen.text(g, small ? '뮤온' : '뮤온으로 바뀌어 나가요', X + B * .75, y0 + H * (small ? .62 : .7), px, {halo: 4, w: 600, c: INK});
    });
    pen.text(g, small ? '1947년, 사진 건판' : '1947년, 산꼭대기에 두었던 사진 건판', X + B / 2, y0 + H * .1, px, {halo: 4, w: 600, c: C.soft}); pen.text(g, small ? '실제는 273배' : '재어 보니 전자의 273배였어요', X + B / 2, y0 + H * .9, small ? 14 : 18, {halo: 4, w: 700, c: MC});
  };

  /* ── 1-6. 무거운 심부름꾼, 가벼운 심부름꾼, 질량 없는 심부름꾼 ── */
  const three = (g, w, h, m) => {
    const {small, fs} = m, {x0, y0, y1, T, H, px} = box(m), gap = small ? 4 : 12, a = (T - gap * 2) / 3, cy = y0 + H * .42;
    [['W 입자', '80.4 GeV', '0.0025 fm', '닿은 것끼리만', WC], ['파이온', '140 MeV', '1.4 fm', '바로 옆 이웃까지', SC], ['광자', '질량 0', '끝없이', '별에서 눈까지', EC]].forEach(([n, ms, rg, t, c], i) => {
      const x = x0 + i * (a + gap), cx = x + a / 2, r = min(a * .4, H * .25); card(g, x, y0, a, H, i === 2 ? '#1d2836' : '#fff'); const lt = i === 2, q = still ? .55 : (m.t * .5 + i * .2) % 1;
      inside(g, x, y0, a, H, () => {
        if (!i) { proton(g, cx, cy, r); const f = still ? 0 : m.t * .7; for (const [k, z] of [[0, PRO], [2.1, ELE], [4.2, ELE]]) pen.ball(g, cx + cos(f + k) * r * .5, cy + sin(f + k) * r * .5, r * .13, z); const p = [cx + cos(f) * r * .5, cy + sin(f) * r * .5]; if (still || (m.t * .9) % 1 < .5) { glow(g, ...p, r * .32, '125,87,194', .8); pen.dot(g, ...p, max(2, r * .045), WC); } }
        if (i === 1) { const R = r * .37, d = R * 1.86, P = [[0, 0], ...Array.from({length: 6}, (_, j) => [cos(j * PI / 3) * d, sin(j * PI / 3) * d])]; [2, 3, 4, 5, 6, 0, 1].forEach(j => ion(g, cx + P[j][0], cy + P[j][1], R, j % 2 ? NEU : PRO)); const f = q < .5 ? q * 2 : 2 - q * 2; glow(g, cx + d * f, cy, R * .9, '31,127,76', .7); pen.ball(g, cx + d * f, cy, R * .36, SC); }
        if (lt) { for (let j = 0; j < 26; j++) pen.dot(g, x + ((j * .618) % 1) * a, y0 + ((j * .7549) % 1) * H * .62, j % 5 ? .8 : 1.5, 'rgba(255,255,255,.7)'); glow(g, x + a * .2, y0 + H * .2, r * .8, '255,220,140', .9); pen.dot(g, x + a * .2, y0 + H * .2, r * .13, '#fff'); const ex = x + a * .8, ey = y0 + H * .58, e = r * .32; pen.area(g, [[ex - e * 1.4, ey], [ex - e * .6, ey - e * .7], [ex + e * .6, ey - e * .7], [ex + e * 1.4, ey], [ex + e * .6, ey + e * .7], [ex - e * .6, ey + e * .7]], '#fff'); pen.dot(g, ex - e * .15, ey, e * .55, '#5a8fc0'); pen.dot(g, ex - e * .15, ey, e * .25, '#1c2732'); const f = q; L.packet(g, mix(x + a * .28, ex - e * 2, f), mix(y0 + H * .26, ey - e * .8, f), atan2(H * .3, a * .45), 2.16, still ? 0 : m.t, small); }
      });
      pen.text(g, `${n}`, cx, y0 + (small ? 14 : 28), small ? 14 : 19, {halo: 0, w: 700, c: lt ? '#fff' : c}); pen.text(g, ms, cx, y0 + H * .77, px, {halo: 0, w: 600, c: lt ? '#cfd9e4' : C.soft}); pen.text(g, rg, cx, y0 + H * .855, small ? 14 : 19, {halo: 0, w: 700, c: lt ? '#ffd98a' : c}); pen.text(g, t, cx, y0 + H * .94, small ? 13 : 15, {halo: 0, c: lt ? '#fff' : INK});
    });
  };

  /* ── 1-7. 거리 자에서 힘이 남은 몫 ── */
  const rgeo = m => { const B = box(m), l = B.x0 + (m.small ? 26 : 60), r = B.x1 - (m.small ? 20 : 48); return {...B, l, r, X: v => mix(l, r, (v + 3) / 4), cy: B.y0 + B.H * .45, ry: B.y0 + B.H * .73}; };
  const ladder = (g, w, h, m, o = {}) => {
    const {small, s, b, fs} = m, G = rgeo(m), {x0, x1, y0, y1, T, H, px, l, r, X, cy, ry} = G, R = M.reach(P10(s.m)), K = M.keep(P10(s.r), P10(s.m)), xr = X(s.r), lr = log10(R), rad = small ? 12 : 22; card(g, x0, y0, T, H);
    { const q = g.createLinearGradient(l, 0, r, 0); for (let i = 0; i <= 40; i++) q.addColorStop(i / 40, `rgba(160,58,148,${(.32 * M.keep(P10(-3 + i / 10), P10(s.m))).toFixed(4)})`); g.fillStyle = q; g.fillRect(l, cy - H * .19, r - l, H * .38); }
    pen.line(g, [[l, ry], [r, ry]], '#7d8a96', small ? 1.8 : 2.6); for (let i = -3; i <= 1; i++) { pen.line(g, [[X(i), ry - 5], [X(i), ry + 5]], '#7d8a96', 2); pen.text(g, i === 1 ? '10 fm' : num(P10(i), max(0, -i)), X(i), ry + (small ? 14 : 22), px, {halo: 0, c: C.soft}); }
    const pr = X(log10(.84)); pen.line(g, [[pr, ry - 7], [pr, ry + 7]], PRO, 3); pen.text(g, small ? '양성자' : '양성자의 반지름', pr - (small ? 4 : 8), y1 - (small ? 10 : 22), small ? 13 : 15, {halo: 0, w: 600, c: PRO}); pen.line(g, [[pr, ry + (small ? 20 : 34)], [pr - (small ? 2 : 4), y1 - (small ? 18 : 34)]], PRO, 1.4);
    const xx = clamp(X(lr), l, r); pen.line(g, [[xx, cy - H * .25], [xx, ry]], MC, small ? 2 : 3.4, [7, 5]); pen.chip(g, `닿는 거리 ${fm(R)} fm`, xx, y0 + (small ? 14 : 30), small ? 13 : 17, {c: MC, W: x1}); if (o.goal) { const q = X(log10(o.goal)); pen.area(g, [[q, ry - 7], [q - 8, ry - 22], [q + 8, ry - 22]], C.orange); pen.text(g, `${o.goal} fm`, q, ry - (small ? 31 : 36), px, {halo: 4, w: 700, c: C.orangeT}); }
    ion(g, l - (small ? 4 : 8), cy, rad, GC); if (m.ui.pull) pen.knob(g, xx, cy, MC, 'x', m.hot || m.hold, small ? 12 : 15); if (o.goal) return; ion(g, xr, cy, rad, GC); if (m.ui.grip) pen.knob(g, xr, cy, EC, 'x', m.hot || m.hold, small ? 11 : 14);
    /* 화살표: 빈 것은 질량 없는 입자가 전할 때 */
    const L0 = small ? 56 : 120, d = xr - L0 - rad < l + rad ? 1 : -1, ay = cy + rad + (small ? 9 : 17), hw = small ? 5 : 9, bx = d > 0 ? xr : xr; pen.box(g, d > 0 ? bx : bx - L0, ay, L0, hw * 1.4, 4, '#e3e9ee'); pen.box(g, d > 0 ? bx : bx - L0 * K, ay, max(0, L0 * K), hw * 1.4, 4, C.orange); pen.text(g, `힘이 ${pct(K)} 남아요`, d > 0 ? bx + L0 + (small ? 5 : 10) : bx - L0 - (small ? 5 : 10), ay + hw * .7, px, {al: d > 0 ? 'left' : 'right', halo: 4, w: 600, c: C.orangeT});
  };
  const pct = K => (K < 5e-5 ? '거의 0%' : K < .1 ? `${trim(K * 100, K < .001 ? 2 : 1)}%` : `${num(K * 100)}%`);

  const carry = {
    k: '주고받기', nick: '주고받기', s: {m: 2.145, r: 0}, b: {m: 2.145, r: 0}, act: 'm', cols: '1.15fr 1fr 1fr 1.05fr',
    n: {
      m: {i: 1, at: [0, 0], n: '전하는 입자의 질량', min: 1, max: 5.1, step: .005, x0: 1, c: MC, fmt: v => mev(P10(v)), un: s => mu(P10(s.m)), tag: (s, b) => (abs(s.m - b.m) > .004 ? Flow.times(P10(s.m - b.m)) : '')},
      r: {i: 1, at: [0, 1], n: '떨어진 거리', u: 'fm', min: -3, max: 1, step: .02, x0: -3, c: EC, fmt: v => fm(P10(v)), tag: () => ''},
      t: {at: [1, 0], n: '빌릴 수 있는 시간(초)', c: TIME, f: s => log10(M.time(P10(s.m))), fmt: v => sci(P10(v)), lo: () => -27, hi: () => -22, plain: 1, tag: (s, b) => (abs(s.m - b.m) > .004 ? Flow.times(P10(b.m - s.m)) : ''), e: s => `ħ ÷ ${tint(MC, mass(P10(s.m)))}`},
      R: {at: [2, 0], n: '힘이 닿는 거리', u: 'fm', c: MC, f: s => log10(M.reach(P10(s.m))), fmt: v => fm(P10(v)), lo: () => -3, hi: () => 1.4, tag: (s, b) => (abs(s.m - b.m) > .004 ? Flow.times(P10(b.m - s.m)) : ''), e: () => `빛의 빠르기 × ${tint(TIME, '시간')}`},
      K: {at: [3, .5], n: '남은 힘', u: '%', c: C.orange, t: C.orangeT, f: s => M.keep(P10(s.r), P10(s.m)) * 100, fmt: v => pct(v / 100).replace('%', ''), lo: () => 0, hi: () => 105, tag: () => '', e: () => '질량 없는 입자가 전할 때를 100%로'},
    },
    l: [['m', 't'], ['t', 'R', '빛의 빠르기로'], ['R', 'K'], ['r', 'K']],
    steps: [
      {
        k: '예상', h: '배에서 공을 주고받으면<br>두 배는 어떻게 될까요?', p: '잔잔한 호수에 배 두 척이 나란히 떠 있어요. 한 사람이 무거운 공을 던지고 다른 사람이 받아요.',
        s: {m: 2.145, r: 0}, show: [], lit: [], fix: 1, ui: {boat: 1}, ask: ['서로 멀어져요', '서로 가까워져요', '받은 배만 움직여요'],
        a: {h: '닿지 않았는데도<br>서로 멀어져요', show: [], ui: {boat: 2}, p: ['맞아요. 던진 배는 뒤로 밀리고, 받은 배는 공에 떠밀려요. 떨어진 두 물체가 무언가를 주고받으며 힘을 전한 거예요.', '공을 던지면 몸이 뒤로 밀려요. 받은 쪽은 공이 날아온 쪽으로 떠밀려서 두 배가 멀어져요.', '던진 배도 움직여요. 공을 앞으로 밀 때 공도 사람을 뒤로 밀기 때문이에요.']},
      },
      {
        k: '빛 알갱이', h: '전자끼리는<br>광자를 주고받아요', p: '떨어진 전하는 광자를 주고받으며 힘을 전해요. 하지만 공 비유는 밀어낼 때만 맞아요. 당기는 힘은 공 던지기로는 설명할 수 없고, 양자론으로 셈해야 나와요. 여기서 오가는 광자는 눈에 보이지 않아요.',
        s: {m: 2.145, r: 0}, show: [], lit: [], fix: 1, ui: {limit: 1},
      },
      {
        k: '빌리기', h: '무거운 입자일수록<br>짧게만 나타나요', p: '없던 입자를 만들려면 질량만큼 에너지가 들어요. 아주 짧은 시간이라면 에너지가 잠깐 모자라도 돼요. <b>에너지 × 시간</b>이 ħ쯤까지예요. 빌린다는 말은 비유예요.',
        s: {m: 2.145, r: 0}, show: ['t'], lit: ['m', 't'], fix: 1, ui: {loan: 1},
      },
      {
        k: '닿는 거리', h: '그 시간에 갈 수 있는<br>거리까지만 닿아요', p: '아무리 빨라도 빛보다 빠를 수 없어요. 그래서 닿는 거리는 빛의 빠르기 × 시간쯤이에요. 질량을 바꿔서 옆 양성자에 닿게 해 보세요. 꼭 맞는 값이 아니라 어림이에요.',
        s: {m: 2.6, r: 0}, b: {m: 2.6, r: 0}, show: ['t', 'R'], lit: ['m', 't', 'R'], fix: ['r'], ui: {fly: 1}, need: m => M.reach(P10(m.s.m)) > 1.15,
        a: {h: ({s}) => (M.reach(P10(s.m)) > 1.15 ? '가벼워지니<br>이웃까지 닿았어요' : '무거우면 이웃에<br>닿기 전에 사라져요'), p: '질량이 절반이 되면 시간도 거리도 2배예요. 옆 양성자까지 힘이 닿으려면 약 170 MeV보다 가벼운 입자가 오가야 해요.', show: ['t', 'R'], ui: {fly: 1}},
      },
      {
        k: '거꾸로', h: '닿는 거리에서<br>입자의 질량을 맞혔어요', p: '1935년 유카와는 핵 속의 힘이 닿는 거리로 아무도 본 적 없는 입자의 질량을 셈했어요. 12년 뒤 하늘에서 온 입자의 자취에서 <b>파이온</b>이 나왔어요.',
        s: {m: 2.145, r: 0}, b: {m: 2.145, r: 0}, show: ['t', 'R'], lit: ['m', 'R'], fix: 1, ui: {yuk: 1},
      },
      {
        k: '세 입자', h: '질량이 없으면<br>끝없이 닿아요', p: '무거운 W 입자는 약한 힘을 닿은 것끼리만 전해요. 파이온은 핵 속의 이웃까지 닿아요. 질량이 없는 광자는 별빛처럼 끝없이 가요.',
        s: {m: 2.145, r: 0}, show: [], lit: [], fix: 1, ui: {three: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const K = M.keep(P10(s.r), P10(s.m)); return K > .8 ? '닿는 거리 안쪽이라<br>힘이 거의 그대로예요' : K > .1 ? '닿는 거리 가까이에서<br>힘이 줄어들어요' : '닿는 거리 밖이라<br>힘이 거의 없어요'; }, p: '질량과 거리를 바꿔 보세요. <b>닿는 거리 ≈ ħ/mc</b>, 그 너머에서는 힘이 e<sup>−r/R</sup>처럼 뚝 떨어져요.',
        s: {m: 2.145, r: 0}, b: {m: 2.145, r: 0}, ui: {grip: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '힘이 0.2 fm까지만 닿으려면<br>입자가 얼마나 무거워야 할까요?', p: '질량을 바꾸거나 점선을 끌어서 주황 화살표에 맞춰 보세요.',
            s: {m: 2, r: 0}, b: {m: 2, r: 0}, show: [], fix: ['r'], ui: {goal: .2, pull: 1}, btn: '확인하기', ok: ({s}) => abs(log10(M.reach(P10(s.m)) / .2)) < .041, after: {goal: .2, pull: 0},
            yes: '맞았어요.<br>약 1000 MeV예요', yp: '197 ÷ 0.2로 셈하면 987 MeV예요. 양성자보다 조금 무거운 입자가 오가야 해요.',
            no: ({s}) => (M.reach(P10(s.m)) > .2 ? '아직 더 멀리 닿아요. 질량을 키워 보세요.' : '너무 짧게 닿아요. 질량을 줄여 보세요.'),
          },
          {
            h: '질량이 125 GeV인<br>힉스 입자는 어디까지 닿을까요?', p: '질량이 80.4 GeV인 W 입자는 0.0025\u00a0fm까지 닿아요.',
            s: {m: 5.0969, r: -2}, b: {m: 5.0969, r: -2}, show: [], lit: [], fix: 1, keep: 1, ui: {cmp: 1}, after: {cmp: 2}, ask: ['약 0.0016 fm', '약 0.0039 fm', '약 1.4 fm'], ok: 0,
            yes: '맞았어요.<br>약 0.0016 fm예요', yp: '질량이 125 ÷ 80.4 = 1.55배이니 거리는 1.55분의 1이에요. 0.0025 ÷ 1.55 = 0.0016이에요.',
            why: ['', '질량이 커졌는데 거리도 늘었어요. 무거울수록 짧게 닿아요.', '파이온이 닿는 거리예요. 힉스 입자는 파이온보다 900배쯤 무거워요.'],
          },
          {
            h: '공 주고받기 비유로<br>설명할 수 없는 것은?', p: '떨어진 두 물체가 공을 던지고 받으면 어느 쪽으로 움직였는지 떠올려 보세요.',
            s: {m: 2.145, r: 0}, b: {m: 2.145, r: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {boat: 1}, after: {boat: 0, limit: 1}, ask: ['전자끼리 서로 밀기', '양성자가 전자를 당기기', '떨어져서도 힘을 전하기'], ok: 1,
            yes: '맞았어요.<br>당기는 힘이에요', yp: '공을 주고받으면 언제나 멀어지기만 해요. 광자를 주고받는다는 말은 맞지만, 공처럼 부딪혀서 힘이 생기는 것은 아니에요.',
            why: ['두 배가 멀어진 것처럼, 밀어내는 힘에는 비유가 들어맞아요.', '', '배가 닿지 않고도 움직였어요. 이 점은 비유가 잘 보여 줘요.'],
          },
        ],
      },
    ],
    knobs(m) { const G = rgeo(m), R = m.small ? 26 : 34; return m.ui.pull ? [{id: 'm', x: clamp(G.X(log10(M.reach(P10(m.s.m)))), G.l, G.r), y: G.cy, r: R}] : m.ui.grip ? [{id: 'r', x: G.X(m.s.r), y: G.cy, r: R}] : []; },
    pull(m, id, x) { const G = rgeo(m), v = -3 + 4 * (x - G.l) / (G.r - G.l); if (id === 'm') m.set({m: clamp(round((log10(M.HBARC) - v) * 200) / 200, 1, 5.1)}, 'm'); else m.set({r: clamp(round(v * 50) / 50, -3, 1)}, 'r'); },
    draw(g, w, h, m) {
      const {ui} = m; room(g, w, h, m);
      if (ui.boat) return boats(g, w, h, m, ui.boat > 1);
      if (ui.limit) return limit(g, w, h, m);
      if (ui.loan) return loan(g, w, h, m);
      if (ui.fly) return flight(g, w, h, m);
      if (ui.yuk) return yukawa(g, w, h, m);
      if (ui.three) return three(g, w, h, m);
      if (ui.cmp) return cmp(g, w, h, m, ui.cmp > 1);
      ladder(g, w, h, m, {goal: ui.goal});
    },
  };
  /* 문제: W 와 힉스 견주기 */
  const cmp = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1, T, H, px} = box(m), l = x0 + (small ? 98 : 210), k = (x1 - (small ? 16 : 40) - l) / .0034; card(g, x0, y0, T, H);
    [['W 입자', 80.4, WC], ['힉스 입자', 125, SC]].forEach(([n, e, c], i) => { const y = y0 + H * (.27 + i * .4), R = M.reach(e * 1000), r = (small ? 13 : 24) * (i ? 1.2 : 1); ion(g, x0 + (small ? 36 : 70), y - (small ? 6 : 8), r, c); pen.text(g, n, x0 + (small ? 36 : 70), y + r + (small ? 10 : 16), px, {halo: 0, w: 600, c}); pen.text(g, `${e} GeV`, x0 + (small ? 36 : 70), y + r + (small ? 25 : 38), small ? 13 : 15, {halo: 0, c: C.soft}); if (i && !open) { pen.box(g, l, y - (small ? 16 : 28), x1 - l - (small ? 14 : 30), small ? 28 : 44, 8, '#eef2f5'); pen.text(g, '?', (l + x1) / 2, y - 4, small ? 18 : 28, {halo: 0, w: 700, c: MC}); return; } pen.box(g, l, y - (small ? 16 : 28), R * k, small ? 28 : 44, 5, c); pen.text(g, `${num(R, 4)} fm`, l + R * k - (small ? 8 : 16), y - (small ? 2 : 6), fs, {al: 'right', halo: 0, w: 700, c: '#fff'}); });
  };

  /* ══ 2. 네 가지 힘: 두 양성자 사이 ══ */
  const rr = s => P10(s.r), CR = M.CROSS;

  /* ── 2-1. 자석 하나와 지구 ── */
  const magnet = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1, T, H, px} = box(m), a = T * (open ? .46 : 1), u = min(a / 330, H / 300), cx = x0 + a / 2; card(g, x0, y0, T, H);
    inside(g, x0, y0, T, H, () => {
      pen.fade(g, x0, y0, T, H, '#dcebf6', '#fbfdfe'); const gy = y0 + H * .8, Rr = T * 1.5; pen.dot(g, x0 + T / 2, gy + Rr, Rr, '#6fae7e'); pen.dot(g, x0 + T / 2, gy + Rr + 16 * u, Rr, '#4f8fbb'); pen.text(g, '지구', x0 + (small ? 26 : 52), y1 - (small ? 14 : 24), fs, {halo: 0, w: 700, c: '#fff'});
      const bob = still ? 0 : sin(m.t * 1.6) * 3 * u, my = y0 + H * .1 + bob, r = 34 * u, t = 19 * u; g.lineWidth = t; g.lineCap = 'butt'; g.setLineDash([]); g.beginPath(); g.arc(cx, my + r + t / 2, r, PI, 2 * PI); g.strokeStyle = '#c8372a'; g.stroke(); for (const d of [-1, 1]) { pen.box(g, cx + d * r - t / 2, my + r + t / 2 - 1, t, 26 * u, 0, '#c8372a'); pen.box(g, cx + d * r - t / 2, my + r + t / 2 + 25 * u, t, 17 * u, 2, '#d5dbe0'); }
      const ny = my + r + t / 2 + 43 * u, nail = (x, y, rot) => { g.save(); g.translate(x, y); g.rotate(rot); pen.box(g, -8 * u, 0, 16 * u, 5 * u, 2, '#7d8993'); pen.box(g, -2.8 * u, 4 * u, 5.6 * u, 46 * u, 1, '#98a4ae'); pen.area(g, [[-2.8 * u, 50 * u], [2.8 * u, 50 * u], [0, 58 * u]], '#98a4ae'); g.restore(); };
      nail(cx - r - 3 * u, ny, .06); nail(cx - r + 9 * u, ny, -.16); nail(cx + r, ny, .03); nail(cx + r - 11 * u, ny, .2); const ax = cx + r + (small ? 34 : 62) * (open ? .8 : 1); pen.arrow(g, ax, ny + 30 * u, ax, ny + 4 * u, EC, small ? 5 : 9); pen.arrow(g, ax, ny + 38 * u, ax, ny + 56 * u, GC, small ? 4 : 7); if (!open) { pen.text(g, '자석이 당기는 힘', ax + (small ? 12 : 22), ny + 14 * u, px, {al: 'left', halo: 4, w: 600, c: EC}); pen.text(g, small ? '지구가 당기는 힘' : '지구 전체가 당기는 힘', ax + (small ? 12 : 22), ny + 50 * u, px, {al: 'left', halo: 4, w: 600, c: GC}); }
    });
    if (!open) return;
    const X = x0 + a + (small ? 2 : 6), B = T - a - (small ? 8 : 22), k = run(m, 1.4), n = floor(37 * k), s = min(B / 13 / .66, small ? 15 : 27), D = '1' + '0'.repeat(36), top = y0 + H * .2; card(g, X, y0 + (small ? 6 : 18), B, H - (small ? 12 : 36)); g.save(); for (let i = 0; i < n; i++) { const row = i < 1 ? 0 : floor((i + 2) / 12), col = i < 1 ? 2 : (i + 2) % 12; pen.text(g, D[i], X + B * .07 + (col + floor(col / 3) * .35 + .5) * B * .86 / 13.1, top + row * s * 1.5, s, {halo: 0, w: 700, c: i ? EC : C.orange}); } g.restore();
    pen.text(g, small ? '배쯤 세요' : '배쯤 전기력이 더 세요', X + B / 2, top + s * 6.1, fs, {halo: 0, w: 600}); pen.text(g, small ? '두 양성자 사이에서' : '양성자 둘 사이에서 견준 값', X + B / 2, y1 - (small ? 20 : 48), small ? 13 : 15, {halo: 0, c: C.soft});
  };

  /* ── 2-2. 화살표를 그려 보면 ── */
  const far = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1, T, H, px} = box(m), l = x0 + (small ? 26 : 56), r = x1 - (small ? 26 : 60), X = v => mix(l, r, (v + 10) / 36.1), cy = y0 + H * .5, top = '#0f1b33'; card(g, x0, y0, T, H, top);
    inside(g, x0, y0, T, H, () => {
      const s = g.createLinearGradient(x0, 0, x1, 0); s.addColorStop(0, '#f3f8fc'); s.addColorStop(.42, '#b9d6ea'); s.addColorStop(.6, '#2b4a78'); s.addColorStop(1, '#0b1224'); g.fillStyle = s; g.fillRect(x0, y0, T, H); for (let i = 0; i < 70; i++) { const q = ((i * .7549) % 1); pen.dot(g, x0 + T * (.6 + .4 * q), y0 + H * ((i * .5698) % 1), .6 + (i % 4) * .4, `rgba(255,255,255,${.3 + .6 * q})`); }
      const u = small ? .5 : 1, iy = cy - H * .22, ic = {
        '-10': x => { for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x, iy, 22 * u, 8 * u, i * PI / 3, 0, 7); g.strokeStyle = ELE; g.lineWidth = 1.5; g.setLineDash([]); g.stroke(); } pen.ball(g, x, iy, 5 * u, PRO); },
        '-4.1': x => pen.line(g, Array.from({length: 12}, (_, i) => [x - 22 * u + 4 * u * i, iy + sin(i * .6) * 14 * u]), '#4b3526', 5 * u),
        '2': x => { pen.box(g, x - 24 * u, iy - 10 * u, 48 * u, 24 * u, 2, '#e8c79a'); for (let i = 0; i < 4; i++) pen.box(g, x - 20 * u + i * 11 * u, iy - 5 * u, 6 * u, 7 * u, 1, '#5b86a8'); pen.area(g, [[x - 28 * u, iy - 10 * u], [x + 28 * u, iy - 10 * u], [x, iy - 24 * u]], '#b5583c'); },
        '8.6': x => { pen.ball(g, x - 13 * u, iy, 13 * u, '#3f86c4'); pen.ball(g, x + 20 * u, iy - 7 * u, 4.5 * u, '#c8ced4'); },
        '13': x => { for (const q of [12, 19, 27]) { g.beginPath(); g.ellipse(x, iy, q * u, q * .45 * u, 0, 0, 7); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.2; g.stroke(); } glow(g, x, iy, 13 * u, '255,215,110', 1); },
        '21': x => { glow(g, x, iy, 14 * u, '255,235,190', 1); for (let a = 0; a < 2; a++) for (let i = 0; i < 34; i++) { const q = i * .13 + a * PI, d = 5 + i * .75; pen.dot(g, x + cos(q) * d * u, iy + sin(q) * d * .5 * u, 1.5 * u, 'rgba(190,215,255,.9)'); } },
        '26.1': x => { for (let i = 0; i < 7; i++) glow(g, x + ((i * .618) % 1 - .5) * 40 * u, iy + ((i * .7549) % 1 - .5) * 34 * u, (4 + i % 3 * 2) * u, '255,200,170', 1); }};
      for (const k in ic) ic[k](X(+k)); const f = still ? 1 : run(m, 4.5, .4), e = mix(-9.9, 26.1, f), yy = [cy, cy + H * .15];
      pen.dot(g, l, yy[1], small ? 4 : 7, GC); pen.dot(g, l, yy[0], small ? 4 : 7, '#ffb23e'); pen.arrow(g, l, yy[0], X(e), yy[0], '#ffb23e', small ? 6 : 11);
      pen.text(g, '중력', l + (small ? 8 : 16), yy[1], small ? 14 : 18, {al: 'left', halo: 4, w: 700, c: GC}); pen.text(g, '전기력', l + (small ? 8 : 16), yy[0] - (small ? 13 : 24), small ? 14 : 18, {al: 'left', halo: 4, w: 700, c: '#a35a00'});
    });
    const nm = small ? [[-10, '원자', 0], [2, '학교', 0], [13, '태양계', 1], [26.1, '먼 은하', 1]] : [[-10, '원자', 0], [-4.1, '머리카락', 0], [2, '학교', 0], [8.6, '달까지', 1], [13, '태양계', 1], [21, '우리은하', 1], [26.1, '먼 은하', 1]]; for (const [v, t, d] of nm) pen.text(g, t, clamp(X(v), x0 + 20, x1 - (small ? 24 : 34)), y0 + H * (small ? .14 : .13), px, {halo: 0, w: 600, c: d ? '#fff' : INK});
    sp(g, small ? '10⁻¹⁰ m' : '원자 하나, 10⁻¹⁰ m', x0 + (small ? 10 : 22), y1 - (small ? 13 : 28), px, {al: 'left', halo: 0, w: 600, c: INK}); pen.text(g, '약 130억 광년', x1 - (small ? 10 : 22), y1 - (small ? 13 : 28), fs, {al: 'right', halo: 0, w: 700, c: '#ffd98a'}); pen.chip(g, small ? '갈수록 큰 눈금' : '오른쪽으로 갈수록 눈금이 훨씬 커져요', x0 + T * (small ? .44 : .47), y1 - (small ? 13 : 28), small ? 13 : 15, {c: INK}); 
  };

  /* ── 2-3. 지워지는 전기, 쌓이는 중력 ── */
  const pile = (g, w, h, m) => {
    const {small, fs} = m, {x0, y0, y1, T, H, px} = box(m), gap = small ? 5 : 14, a = (T - gap) / 2, N = still ? 110 : clamp(round(2 * 1.75 ** (m.t % 9.5)), 2, 110), rr0 = small ? 5.2 : 9.5; 
    ['전기', '중력'].forEach((t, i) => {
      const x = x0 + i * (a + gap), cx = x + a * .5, cy = y0 + H * .47; card(g, x, y0, a, H); pen.text(g, t, x + (small ? 9 : 20), y0 + (small ? 14 : 28), small ? 14 : 19, {al: 'left', halo: 0, w: 700, c: i ? GC : EC}); const D = sqrt(N) * rr0 * .92; if (i) glow(g, cx, cy, D + (small ? 26 : 60) * sqrt(N / 110), '200,150,60', .45);
      for (let j = N - 1; j >= 0; j--) { const q = j * 2.39996, d = sqrt(j + .4) * rr0 * .92, X = cx + cos(q) * d, Y = cy + sin(q) * d; if (i) pen.ball(g, X, Y, rr0 * .92, '#b98a4a'); else ion(g, X, Y, rr0 * .92, j % 2 ? ELE : PRO, small ? '' : j % 2 ? '−' : '+'); }
      if (i) for (let j = 0; j < 4; j++) { const q = PI / 4 + j * PI / 2, l = (small ? 5 : 8) + (small ? 26 : 52) * N / 110, d = D + (small ? 8 : 16) + l; if (l > 9) pen.arrow(g, cx + cos(q) * d, cy + sin(q) * d * .82, cx + cos(q) * (d - l), cy + sin(q) * (d - l) * .82, GC, (small ? 3 : 5) + (small ? 2 : 4) * N / 110); }
      pen.text(g, i ? (small ? '모일수록 커져요' : '당기기만 해서 모일수록 커져요') : small ? '서로 지워져요' : '+와 −가 똑같이 있어서 지워져요', cx, y1 - (small ? 13 : 28), small ? 13.5 : 17, {halo: 3, w: 600, c: i ? GC : EC});
    });
  };


  /* ── 2-4. 1 fm 에서 ── */
  const hug = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1, T, H, px} = box(m), a = T * .6, gap = small ? 5 : 14, k = min(a * .17, H * .27), cx = x0 + a / 2, cy = y0 + H * .39, r = k * .84, z = still ? 0 : sin(m.t * 5) * k * .015; card(g, x0, y0, a, H); for (const d of [-1, 1]) proton(g, cx + d * (k / 2 + z), cy, r); for (const d of [-1, 1]) ion(g, cx + d * (k / 2 + z), cy, small ? 4 : 7, PRO); glow(g, cx, cy, r * .8, '31,127,76', .55);
    pen.line(g, [[cx - k / 2, cy - r - 8], [cx + k / 2, cy - r - 8]], INK, 1.8); for (const d of [-1, 1]) pen.line(g, [[cx + d * k / 2, cy - r - 13], [cx + d * k / 2, cy - r - 3]], INK, 1.8); pen.text(g, '1 fm', cx, cy - r - (small ? 18 : 24), px, {halo: 3, w: 600});
    const La = a * (small ? .2 : .22), S = La, E = La * M.elec(1) / M.strong(1); for (const d of [-1, 1]) { const X = cx + d * (k / 2 + r + (small ? 5 : 10)); pen.arrow(g, X + d * S, cy, X, cy, SC, small ? 6 : 12); pen.line(g, [[X, cy + (small ? 18 : 34)], [X + d * max(1.6, E), cy + (small ? 18 : 34)]], EC, small ? 6 : 12); }
    pen.text(g, small ? `강한 힘 ${newton(M.strong(1))} N` : `강한 힘 ${newton(M.strong(1))} N으로 끌어당겨요`, cx, y0 + H * .8, px, {halo: 0, w: 600, c: SC}); pen.text(g, small ? '전기력 231 N(점처럼 작음)' : '전기력 231 N으로 밀어요(점처럼 짧은 막대)', cx, y0 + H * .91, small ? 13 : 16, {halo: 0, w: 600, c: EC});
    const X = x0 + a + gap, B = T - a - gap; card(g, X, y0, B, H, '#f4f8fb'); inside(g, X, y0, B, H, () => { const c = X + B / 2, u = min(B / 200, H / 290), sw = still ? 0 : sin(m.t * 1.2) * 4 * u, cy2 = y0 + H * .56; pen.box(g, X, y0, B, 16 * u, 0, '#7d8a96'); pen.line(g, [[c, y0 + 16 * u], [c + sw, cy2 - 66 * u]], '#55616c', 4 * u); g.beginPath(); g.arc(c + sw, cy2 - 60 * u, 8 * u, 0, 7); g.strokeStyle = '#d9881c'; g.lineWidth = 5 * u; g.setLineDash([]); g.stroke(); for (const d of [-1, 1]) pen.line(g, [[c + sw, cy2 - 52 * u], [c + sw + d * 58 * u, cy2 - 4 * u]], '#55616c', 2.6 * u);
      const p = c + sw; pen.area(g, [[p - 46 * u, cy2 - 2 * u], [p - 34 * u, cy2 - 30 * u], [p + 30 * u, cy2 - 30 * u], [p + 50 * u, cy2 - 2 * u]], '#3f7fb5'); pen.area(g, [[p - 38 * u, cy2 - 4 * u], [p - 29 * u, cy2 - 25 * u], [p - 3 * u, cy2 - 25 * u], [p - 3 * u, cy2 - 4 * u]], '#d7ebf7'); pen.area(g, [[p + 3 * u, cy2 - 4 * u], [p + 3 * u, cy2 - 25 * u], [p + 26 * u, cy2 - 25 * u], [p + 40 * u, cy2 - 4 * u]], '#d7ebf7'); pen.box(g, p - 72 * u, cy2 - 3 * u, 144 * u, 30 * u, 8 * u, '#3f7fb5'); pen.box(g, p + 62 * u, cy2 + 5 * u, 9 * u, 8 * u, 2, '#ffe39a'); for (const d of [-1, 1]) { pen.dot(g, p + d * 42 * u, cy2 + 28 * u, 15 * u, '#2a323a'); pen.dot(g, p + d * 42 * u, cy2 + 28 * u, 7 * u, '#b8c2cb'); } });
    pen.text(g, small ? '2.5톤짜리' : '2.5톤짜리 차를', X + B / 2, y0 + H * .84, px, {halo: 3, w: 600}); pen.text(g, small ? '차를 드는 힘' : '들어 올리는 힘', X + B / 2, y0 + H * .93, px, {halo: 3, w: 600});
  };

  /* ── 2-5. 거리와 두 힘. 오른쪽은 우라늄 원자핵 ── */
  const NUC = (() => { const Q = []; for (let i = 0; i < 97; i++) { const a = i * 2.39996, d = sqrt((i + .5) / 97) * 6.75; Q.push([cos(a) * d, sin(a) * d, abs(sin(i * 91.7 + 3) * 4375.85) % 1 < .387]); } return Q; })();
  const duel = (g, w, h, m, o = {}) => {
    const {small, s, fs} = m, {x0, x1, y0, y1, T, H, px} = box(m), a = o.wide ? T : T * .54, gap = small ? 5 : 14, R = rr(s), S = M.strong(R), E = M.elec(R), top = max(S, E), cx = x0 + a / 2, cy = y0 + H * .36, La = a * (small ? .15 : .17), kk = (a - 2 * La - (small ? 40 : 84)) / 11, sep = min(R, 10.4) * kk, r = clamp(.84 * kk, 5, small ? 11 : 24), cut = R > 10.4; card(g, x0, y0, a, H);
    pen.line(g, [[cx - sep / 2, cy], [cx + sep / 2, cy]], '#b5bfc8', 1.6, [4, 5]); if (cut) { pen.box(g, cx - 9, cy - 8, 18, 16, 0, '#fff'); for (const d of [-4, 4]) pen.line(g, [[cx + d - 3, cy + 8], [cx + d + 3, cy - 8]], '#8b97a2', 2); }
    for (const d of [-1, 1]) { const X = cx + d * sep / 2; proton(g, X, cy, r); ion(g, X, cy, max(3, r * .3), PRO); const X2 = X + d * (r + (small ? 4 : 8)), l1 = La * S / top, l2 = La * E / top, y1a = cy - (small ? 7 : 13), y2a = cy + (small ? 9 : 16); if (!o.hide) { if (l1 > 1.5) arr(g, X2 + d * l1, y1a, -d, l1, SC, small ? 5 : 9); if (l2 > 1) arr(g, X2, y2a, d, l2, EC, small ? 5 : 9); } }
    pen.chip(g, `${fm(R)} fm`, cx, y0 + (small ? 14 : 30), fs, {c: INK}); const win = S > E, close = abs(log10(S / E)) < .12, yt = y0 + H * .68, bw = a * .8, bx = cx - bw / 2;
    if (!o.hide) { pen.text(g, small ? '긴 쪽을 같은 길이로 맞췄어요' : '화살표는 긴 쪽을 같은 길이로 맞춰 그렸어요', cx, y0 + H * .55, small ? 13 : 14, {halo: 0, c: C.soft}); [['강한 힘', S, SC], ['전기력', E, EC]].forEach(([n, v, c], i) => { const y = yt + i * H * .1; pen.text(g, n, bx, y, px, {al: 'left', halo: 0, w: 600, c}); sp(g, `${newton(v)} N`, bx + bw, y, px, {al: 'right', halo: 0, w: 600, c}); }); pen.text(g, close ? '거의 비겼어요' : win ? '서로 끌어당겨요' : '서로 밀어내요', cx, y0 + H * .92, small ? 14 : 19, {halo: 0, w: 700, c: close ? C.orangeT : win ? SC : EC}); }
    else { pen.text(g, '두 힘이 비기는 거리는 어디일까요?', cx, y0 + H * .8, fs, {halo: 0, w: 600, c: C.orangeT}); for (const d of [-1, 1]) { const X = cx + d * sep / 2 + d * (r + (small ? 6 : 10)), v = clamp((S - E) / top, -1, 1), l = La * abs(v); if (l > 2) v > 0 ? arr(g, X + d * l, cy, -d, l, INK, small ? 6 : 11) : arr(g, X, cy, d, l, INK, small ? 6 : 11); } pen.text(g, close ? '화살표가 거의 사라졌어요' : S > E ? '아직 끌어당겨요' : '이제 밀어내요', cx, y0 + H * .62, px, {halo: 0, w: 600, c: C.soft}); }
    if (o.wide) return;
    const X = x0 + a + gap, B = T - a - gap, k = min(B * .46, H * .37) / 7.6, nx = X + B / 2, ny = y0 + H * .46; card(g, X, y0, B, H); pen.text(g, small ? '우라늄 핵 지름 15 fm' : '우라늄 원자핵, 지름 15 fm', nx, y0 + (small ? 14 : 28), px, {halo: 0, w: 600, c: C.soft}); const me = NUC[52]; g.save(); NUC.forEach(([x, y, p], i) => { const d = hypot(x - me[0], y - me[1]), near = d < 2.2; ion(g, nx + x * k, ny + y * k, .82 * k, i === 52 ? C.orange : near ? '#3aa06a' : p ? '#e2988c' : '#c6cdd4'); }); g.restore();
    const M0 = [nx + me[0] * k, ny + me[1] * k]; NUC.forEach(([x, y, p], i) => { if (i === 52) return; const d = hypot(x - me[0], y - me[1]); if (d >= 2.2 && p && i % 2 === 0) pen.line(g, [[nx + x * k, ny + y * k], M0], 'rgba(35,96,196,.5)', 1.2); }); g.beginPath(); g.arc(...M0, 2.3 * k, 0, 7); g.strokeStyle = SC; g.lineWidth = small ? 2 : 3; g.setLineDash([]); g.stroke(); ion(g, ...M0, .9 * k, C.orange);
    pen.text(g, small ? '이웃만 당겨요' : '강한 힘은 초록 이웃만 당겨요', nx, y0 + H * .885, small ? 13 : 15, {halo: 3, w: 600, c: SC}); pen.text(g, small ? '전기력은 모두 밀어요' : '전기력은 멀리 있는 양성자도 밀어요', nx, y0 + H * .955, small ? 13 : 15, {halo: 3, w: 600, c: EC});
  };

  /* ── 2-6. 약한 힘: 중성자가 양성자로 ── */
  const beta = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1, T, H, px} = box(m), t = still ? 6 : m.t % 8, cy = y0 + H * .46, r = min(H * .27, T * .15), cx = x0 + T * .3, ch = t > 1.8, f = clamp((t - 1.8) / .5, 0, 1), q = clamp((t - 2.4) / 2.2, 0, 1); card(g, x0, y0, T, H);
    const s = g.createRadialGradient(cx - r * .3, cy - r * .3, r * .1, cx, cy, r); s.addColorStop(0, 'rgba(255,255,255,.95)'); s.addColorStop(1, ch ? 'rgba(208,64,44,.4)' : 'rgba(110,125,140,.4)'); pen.dot(g, cx, cy, r, s); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = ch ? PRO : NEU; g.lineWidth = small ? 2 : 3.4; g.setLineDash([]); g.stroke();
    const Q = [[-.42, .3, 0], [.42, .3, 1], [0, -.45, 1]]; Q.forEach(([x, y, d], i) => { const up = i === 2 ? ch : !d; const X = cx + x * r, Y = cy + y * r; if (i === 2 && f > 0 && f < 1) glow(g, X, Y, r * .7, '125,87,194', .8); pen.ball(g, X, Y, r * .27, up ? PRO : ELE); pen.text(g, up ? '+⅔' : '−⅓', X, Y + 1, max(13, r * .24), {halo: 0, w: 700, c: '#fff'}); });
    const wx = mix(cx, cx + r * 1.25, f), wy = mix(cy - r * .45, cy - r * .75, f); if (ch && q <= 0) pen.ball(g, wx, wy, small ? 8 : 15, WC); if (t > 1.9) { if (q > 0) { pen.line(g, [[cx + r * .28, cy - r * .5], [cx + r * 1.25, cy - r * .75]], 'rgba(125,87,194,.5)', small ? 3 : 5, [4, 5]); pen.text(g, 'W', cx + r * .98, cy - r * .97, small ? 14 : 19, {halo: 4, w: 700, c: WC}); } }
    if (q > 0) { const o = [cx + r * 1.25, cy - r * .75], e = [mix(o[0], x0 + T * .84, q), mix(o[1], y0 + H * .2, q)], n = [mix(o[0], x0 + T * .84, q), mix(o[1], y0 + H * .62, q)]; pen.line(g, [o, e], 'rgba(43,98,192,.5)', 2); pen.line(g, [o, n], 'rgba(120,130,140,.6)', 2, [3, 5]); ion(g, ...e, small ? 9 : 16, ELE, '−'); pen.ball(g, ...n, small ? 5 : 8, '#93a0ab'); if (q > .9) { pen.text(g, '전자', e[0], e[1] + (small ? 20 : 34), px, {halo: 4, w: 600, c: ELE}); pen.text(g, small ? '반중성미자' : '중성미자의 짝(반중성미자)', n[0] - (small ? 4 : 10), n[1] + (small ? 17 : 28), px, {halo: 4, w: 600, c: '#5d6975'}); } }
    pen.text(g, ch ? '양성자가 됐어요' : '중성자', cx, cy + r + (small ? 15 : 28), fs, {halo: 0, w: 700, c: ch ? PRO : INK}); pen.text(g, '아래 쿼크 하나가 위 쿼크로 바뀌었어요', x0 + T / 2, y1 - (small ? 13 : 26), px, {halo: 0, w: 600, c: WC});
  };

  /* ── 2-7. 네 힘을 한 눈금에 ── */
  const lgeo = m => { const B = box(m), a = B.T * (m.small ? .4 : .38), l = B.x0 + (m.small ? 26 : 52), r = B.x0 + a - (m.small ? 26 : 52); return {...B, a, l, r, cy: B.y0 + B.H * .42}; };
  const scale4 = (g, w, h, m) => {
    const {small, s, fs} = m, G = lgeo(m), {x0, x1, y0, y1, T, H, px, a, l, r, cy} = G, R = rr(s), gap = small ? 5 : 14, X2 = mix(l + (small ? 22 : 42), r, s.r / 2), rad = small ? 10 : 20; card(g, x0, y0, a, H);
    pen.line(g, [[l, cy], [X2, cy]], '#b5bfc8', 1.8, [4, 5]); ion(g, l, cy, rad, PRO, '+'); ion(g, X2, cy, rad, PRO, '+'); if (m.ui.grip) pen.knob(g, X2, cy, C.ink, 'x', m.hot || m.hold, small ? 11 : 14); pen.chip(g, `${fm(R)} fm`, x0 + a / 2, cy - rad - (small ? 20 : 38), fs, {c: INK}); pen.text(g, small ? '두 양성자' : '두 양성자 사이', x0 + a / 2, cy + rad + (small ? 17 : 32), px, {halo: 0, w: 600, c: C.soft}); const net = M.net(R); pen.text(g, net > 0 ? '끌어당겨요' : '밀어내요', x0 + a / 2, y0 + H * .8, small ? 15 : 21, {halo: 0, w: 700, c: net > 0 ? SC : EC});
    const X = x0 + a + gap, B = T - a - gap, L0 = X + (small ? 56 : 104), L1 = X + B - (small ? 12 : 28), V = v => mix(L0, L1, (clamp(v, -40, 6) + 40) / 46), bt = y1 - (small ? 26 : 48); card(g, X, y0, B, H); for (const v of [-40, -30, -20, -10, 0]) { pen.line(g, [[V(v), y0 + (small ? 8 : 18)], [V(v), bt]], '#e3e9ee', 1.4); if (!small || v % 20 === 0) sp(g, v ? `10${sup(v)}` : '1 N', V(v), bt + (small ? 11 : 20), small ? 13 : 15, {halo: 0, c: C.soft}); }
    [['강한 힘', M.strong(R), SC], ['전기력', M.elec(R), EC], ['약한 힘', M.weak(R), WC], ['중력', M.grav(R), GC]].forEach(([n, v, c], i) => { const y = y0 + (bt - y0) * (.14 + .245 * i), z = v > 0 ? log10(v) : -400, hh = small ? 17 : 30, none = z < -40; pen.text(g, n, L0 - (small ? 7 : 14), y, small ? 13 : 17, {al: 'right', halo: 0, w: 600, c}); if (none) return pen.text(g, i === 2 ? (small ? '닿지 않아요' : '너무 짧게 닿아서 여기까지 못 와요') : '거의 0이에요', L0 + 8, y, small ? 13 : 15, {al: 'left', halo: 3, c}); pen.box(g, L0, y - hh / 2, max(3, V(z) - L0), hh, 4, c); const t = `${newton(v)} N`, in1 = V(z) - L0 > pen.wide(g, t, px, 600) + 16; sp(g, t, in1 ? V(z) - 8 : V(z) + 7, y, px, {al: in1 ? 'right' : 'left', halo: in1 ? 0 : 3, w: 600, c: in1 ? '#fff' : c}); });
  };

  /* ── 문제: 양성자와 전자 · 책상과 책 ── */
  const pairQ = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, y0, y1, T, H, px} = box(m), gap = small ? 5 : 14, a = (T - gap) / 2; [[PRO, '+', 1, '양성자와 양성자', '1.2×10³⁶배'], [ELE, '−', .5, '양성자와 전자', open ? '2.3×10³⁹배' : '?']].forEach(([c, t, k, n, v], i) => { const x = x0 + i * (a + gap), cx = x + a / 2, cy = y0 + H * .4, r = small ? 20 : 40, D = a * .23; card(g, x, y0, a, H); pen.line(g, [[cx - D, cy], [cx + D, cy]], '#b5bfc8', 1.8, [4, 5]); ion(g, cx - D, cy, r, PRO, '+'); ion(g, cx + D, cy, r * k, c, t); pen.text(g, n, cx, y0 + (small ? 16 : 34), px, {halo: 0, w: 600}); pen.text(g, i ? (small ? '전자는 1836분의 1' : '전자의 질량은 양성자의 1836분의 1') : '질량이 같아요', cx, y0 + H * .68, small ? 13 : 15, {halo: 0, c: C.soft}); sp(g, v, cx, y0 + H * .85, small ? 16 : 25, {halo: 0, w: 700, c: i ? C.orangeT : EC}); });
  };
  const desk = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1, T, H, px} = box(m), u = min(T / 560, H / 300), cx = x0 + T * (open ? .3 : .5), ty = y0 + H * .55; card(g, x0, y0, T, H, '#fdfbf6'); inside(g, x0, y0, T, H, () => {
      pen.box(g, cx - 140 * u, ty, 280 * u, 16 * u, 3, '#b77f4a'); for (const d of [-1, 1]) pen.box(g, cx + d * 118 * u - 8 * u, ty + 16 * u, 16 * u, 140 * u, 2, '#9a6838'); pen.box(g, cx - 62 * u, ty - 36 * u, 124 * u, 36 * u, 4, '#3f7fb5'); pen.box(g, cx - 56 * u, ty - 31 * u, 118 * u, 26 * u, 2, '#fbf7ec'); for (let i = 1; i < 5; i++) pen.line(g, [[cx - 54 * u, ty - 31 * u + i * 5.2 * u], [cx + 60 * u, ty - 31 * u + i * 5.2 * u]], '#d9d2bf', 1); pen.box(g, cx - 62 * u, ty - 36 * u, 9 * u, 36 * u, 3, '#2f6592');
      pen.arrow(g, cx - 26 * u, ty - 20 * u, cx - 26 * u, ty + 52 * u, GC, 8 * u); pen.arrow(g, cx + 26 * u, ty, cx + 26 * u, ty - 82 * u, C.orange, 8 * u); pen.text(g, '중력', cx - 26 * u, ty + 66 * u, px, {halo: 4, w: 600, c: GC}); pen.text(g, open ? '받치는 힘' : '받치는 힘은?', cx + 26 * u, ty - 96 * u, px, {halo: 4, w: 600, c: C.orangeT}); });
    if (!open) return; const r = min(H * .36, T * .19), X = x0 + T * .77, Y = y0 + H * .46; for (const d of [-1, 1]) pen.line(g, [[cx + 40 * u, ty], [X - r * .4, Y + d * r * .92]], 'rgba(80,100,120,.4)', 1.4, [4, 4]); pen.dot(g, X, Y, r, '#fff'); g.save(); g.beginPath(); g.arc(X, Y, r, 0, 7); g.clip(); g.fillStyle = '#eaf3fa'; g.fillRect(X - r, Y - r, 2 * r, r); g.fillStyle = '#f6ead9'; g.fillRect(X - r, Y, 2 * r, r); for (let j = -2; j < 2; j++) for (let i = -3; i <= 3; i++) { const q = r * .36, x = X + (i + (j & 1) / 2) * q, y = Y + (j + .5) * q * 1.06 + (j < 0 ? -1 : 1) * r * .04; glow(g, x, y, q * .56, '43,98,192', .55); pen.ball(g, x, y, q * .13, PRO); } g.restore(); g.beginPath(); g.arc(X, Y, r, 0, 7); g.strokeStyle = '#7d8a96'; g.lineWidth = small ? 2 : 3; g.setLineDash([]); g.stroke(); pen.text(g, small ? '원자의 전자끼리 밀어요' : '맞닿은 원자의 전자끼리 밀어요', X - (small ? 4 : 0), min(y1 - 13, Y + r + (small ? 16 : 32)), small ? 13 : 16, {halo: 0, w: 600, c: EC});
  };

  const four = {
    k: '네 가지 힘', nick: '네 가지 힘', s: {r: 0}, b: {r: 0}, act: 'r', cols: '1.1fr 1fr 1.05fr',
    n: {
      r: {i: 1, at: [0, .5], n: '두 양성자의 거리', u: 'fm', min: 0, max: 2, step: .01, x0: 0, c: C.ink, t: C.ink, fmt: v => fm(P10(v)), tag: (s, b) => (abs(s.r - b.r) > .004 ? Flow.times(P10(s.r - b.r)) : '')},
      S: {at: [1, 0], n: '강한 힘', u: 'N', c: SC, f: s => max(-12, log10(max(1e-12, M.strong(rr(s))))), fmt: v => (v < -11.9 ? '거의 0' : newton(P10(v))), un: s => (M.strong(rr(s)) < 1.3e-12 ? '' : 'N'), lo: () => -12, hi: () => 5.5, tag: () => '', e: () => '파이온 같은 입자를 주고받아요'},
      E: {at: [1, 1], n: '전기력', u: 'N', c: EC, f: s => log10(M.elec(rr(s))), fmt: v => newton(P10(v)), lo: () => -12, hi: () => 5.5, tag: (s, b) => (abs(s.r - b.r) > .004 ? Flow.times(P10(2 * (b.r - s.r))) : ''), e: s => `231 ÷ ${fm(rr(s))}²`},
      T: {at: [2, 0], n: '합친 힘', u: 'N', c: C.orange, t: C.orangeT, f: s => M.net(rr(s)), fmt: v => newton(max(1e-9, abs(v))), tag: () => '', plain: 1, e: s => (M.net(rr(s)) > 0 ? '서로 끌어당겨요' : '서로 밀어내요')},
      G: {at: [2, 1], n: '중력', u: 'N', c: GC, f: s => log10(M.grav(rr(s))), fmt: v => sci(P10(v)), lo: () => -40, hi: () => -32, tag: () => '', plain: 1, e: () => `${tint(EC, '전기력')} ÷ 1.2×10³⁶`},
    },
    l: [['r', 'S'], ['r', 'E'], ['S', 'T'], ['E', 'T'], ['E', 'G']],
    steps: [
      {
        k: '예상', h: '전기력은 중력의<br>몇 배나 될까요?', p: '작은 자석 하나가 지구 전체를 이기고 못을 들어 올려요. 자석의 힘은 전기력과 한 가족이에요. 양성자 둘 사이에서 두 힘을 견주면 어떨까요?',
        s: {r: 0}, show: [], lit: [], fix: 1, ui: {mag: 1}, ask: ['100배쯤', '1억 배쯤', '1 뒤에 0이 36개'],
        a: {h: '1 뒤에 0이 36개,<br>10³⁶배예요', show: [], ui: {mag: 2}, p: ['훨씬 더 커요. 0이 36개나 붙어요. 원자 하나의 세계에서 중력은 없는 것과 같아요.', '1억은 0이 8개예요. 실제로는 0이 36개나 붙어요. 원자 하나의 세계에서 중력은 없는 것과 같아요.', '맞아요. 원자 하나의 세계에서 중력은 없는 것과 같아요.']},
      },
      {
        k: '크기 비교', h: '중력을 원자 하나로 그리면<br>전기력은 우주 끝까지 가요', p: '두 힘은 모두 거리의 제곱에 반비례해요. 그래서 거리를 바꿔도 몇 배인지는 그대로 <b>약 1.2×10³⁶</b>이에요.',
        s: {r: 0}, show: ['E', 'G'], lit: ['E', 'G'], fix: 1, ui: {far: 1},
      },
      {
        k: '쌓이는 힘', h: '그런데 별은 왜<br>중력이 다스릴까요?', p: '전하는 +와 −가 있어서 물질이 모이면 서로 지워져요. 중력은 당기기만 해서 질량이 모일수록 계속 쌓여요. 그래서 지구나 별처럼 크면 중력이 이겨요.',
        s: {r: 0}, show: [], lit: [], fix: 1, ui: {pile: 1},
      },
      {
        k: '강한 힘', h: '1 fm에서는 강한 힘이<br>전기력의 100배쯤이에요', p: '양성자끼리는 밀어내요. 그런데도 원자핵이 흩어지지 않는 것은 더 센 힘이 붙잡기 때문이에요. 이 값은 실험에 맞춰 만든 모형으로 셈했고, 0.8 fm보다 가까우면 오히려 밀어내요.',
        s: {r: 0}, show: ['S', 'E', 'T'], lit: ['S', 'E', 'T'], fix: 1, ui: {hug: 1},
      },
      {
        k: '멀어지면', h: '강한 힘은 멀어지면<br>금세 사라져요', p: '거리를 늘려서 전기력이 이기는 곳을 찾아보세요. 두 힘이 얼마나 빨리 줄어드는지 견주어 보세요.',
        s: {r: .3}, b: {r: 0}, show: ['S', 'E', 'T'], lit: ['r', 'S', 'E', 'T'], ui: {duel: 1}, need: m => M.net(rr(m.s)) < 0,
        a: {h: ({s}) => (M.net(rr(s)) > 0 ? '가까운 이웃은<br>강하게 당겨요' : '멀어지자 전기력이<br>이겼어요'), p: '우라늄처럼 큰 원자핵에서는 이웃만 당기는데 양성자끼리는 모두 밀어요. 그래서 아슬아슬하게 버티다 쪼개지기도 해요.', show: ['S', 'E', 'T'], ui: {duel: 1}},
      },
      {
        k: '약한 힘', h: '약한 힘은<br>입자를 바꿔 놓아요', p: '홀로 있는 중성자는 양성자로 바뀌면서 전자를 내보내요. 태양에서 핵융합이 시작될 때도 이 힘이 양성자를 중성자로 바꿔요. 무거운 W 입자가 전해서 거의 닿아야만 일어나요.',
        s: {r: 0}, show: [], lit: [], fix: 1, ui: {beta: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (rr(s) < CR ? '원자핵 안에서는<br>강한 힘이 이겨요' : '원자핵 밖에서는<br>전기력이 이겨요'), p: '눈금 한 칸이 100억 배예요. 강한 힘과 약한 힘은 <b>e<sup>−r/R</sup></b>처럼 줄고, 전기력과 중력은 <b>1/r²</b>처럼 줄어요. 약한 힘은 어림한 값이에요. 중력을 전하는 입자는 아직 찾지 못했어요.',
        s: {r: .3}, b: {r: 0}, ui: {grip: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '두 힘이 비기는<br>거리를 찾아보세요', p: '화살표는 강한 힘과 전기력을 합친 힘이에요. 화살표가 사라지는 거리에서 확인하세요.',
            s: {r: .3}, b: {r: .3}, show: [], ui: {find: 1}, btn: '확인하기', ok: ({s}) => abs(s.r - log10(CR)) < .022, after: {duel: 1},
            yes: '맞았어요.<br>약 5.6 fm예요', yp: '우라늄 원자핵의 지름은 약 15 fm이에요. 반대쪽 끝에 있는 양성자끼리는 밀어내기만 해요. 이 거리는 모형으로 셈한 값이에요.',
            no: ({s}) => (rr(s) < CR ? '아직 끌어당겨요. 더 멀리 떼어 보세요.' : '벌써 밀어내요. 조금 가까이 해 보세요.'),
          },
          {
            h: '양성자와 전자 사이라면<br>전기력은 중력의 몇 배일까요?', p: '전하의 크기는 같고, 전자의 질량은 양성자의 1836분의 1이에요.',
            s: {r: 0}, b: {r: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {pair: 1}, after: {pair: 2}, ask: ['약 6.5×10³²배', '약 1.2×10³⁶배', '약 2.3×10³⁹배'], ok: 2,
            yes: '맞았어요.<br>1836배 더 벌어져요', yp: '전기력은 그대로인데 중력만 1836분의 1이 돼요. 1.24×10³⁶ × 1836 = 2.3×10³⁹이에요.',
            why: ['1836으로 나눴어요. 중력이 약해지면 비는 커질까요, 작아질까요?', '양성자끼리일 때의 값이에요. 질량이 바뀌면 중력도 바뀌어요.', ''],
          },
          {
            h: '책상이 책을 받치는 힘은<br>네 힘 가운데 어느 것일까요?', p: '책은 중력으로 내려가려고 하는데 책상을 뚫지 못해요.',
            s: {r: 0}, b: {r: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {desk: 1}, after: {desk: 2}, ask: ['중력', '전자기력', '강한 힘'], ok: 1,
            yes: '맞았어요.<br>전자기력이에요', yp: '책과 책상의 원자가 가까워지면 겉의 전자끼리 더 다가가지 못해요. 밀고, 당기고, 문지르는 힘은 거의 모두 전자기력이에요.',
            why: ['중력은 책을 아래로 당겨요. 위로 받치는 힘은 다른 힘이에요.', '', '강한 힘은 원자핵 안에서만 닿아요. 책과 책상의 원자핵은 서로 훨씬 멀리 있어요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.grip) return []; const G = lgeo(m); return [{id: 'r', x: mix(G.l + (m.small ? 22 : 42), G.r, m.s.r / 2), y: G.cy, r: m.small ? 24 : 34}]; },
    pull(m, id, x) { const G = lgeo(m), l = G.l + (m.small ? 22 : 42); m.set({r: clamp(round(200 * (x - l) / (G.r - l)) / 100, 0, 2)}, 'r'); },
    draw(g, w, h, m) {
      const {ui} = m; room(g, w, h, m);
      if (ui.mag) return magnet(g, w, h, m, ui.mag > 1);
      if (ui.far) return far(g, w, h, m);
      if (ui.pile) return pile(g, w, h, m);
      if (ui.hug) return hug(g, w, h, m);
      if (ui.duel) return duel(g, w, h, m);
      if (ui.find) return duel(g, w, h, m, {hide: 1, wide: 1});
      if (ui.beta) return beta(g, w, h, m);
      if (ui.pair) return pairQ(g, w, h, m, ui.pair > 1);
      if (ui.desk) return desk(g, w, h, m, ui.desk > 1);
      scale4(g, w, h, m);
    },
  };
  Flow.add('G4-13', {parts: [carry, four]});
})();
