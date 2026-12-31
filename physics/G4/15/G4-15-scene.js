/* G4-15 플라스마와 핵융합로: ① 자기력선에 감아 도넛 속에 가두기 ② 새는 열보다 많이 얻어 불붙이기.
   이온과 전자의 크기, 도넛 속 쏠림과 꼬임은 과장해 그렸다. 이득은 고르게 뜨겁고 불순물이 없는 이상적인 플라스마로 셈한 모형이다. 계산은 G4-15-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G4_15;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot, log10, exp, log} = Math, TAU = 2 * PI;
  const HOT = '#c2442d', FLD = '#5a47a8', VEL = C.orange, VELT = C.orangeT, RAD = C.plum, FREE = C.green, ION = '#d9432f', ELE = '#2f6fd0', KEEP = '#46596a', WIN = C.orange, WINT = C.orangeT, LOSE = C.blue, GAIN = C.green, STEEL = '#8794a1', PINK = '236,96,170';
  const ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
  const dice = seed => { let x = (seed * 48271 + 11) % 2147483647; return () => (x = x * 16807 % 2147483647) / 2147483647; };
  const sig = v => (v >= 100 ? num(v) : v >= 10 ? trim(v, 1) : v >= 1 ? trim(v, 2) : v >= .1 ? trim(v, 2) : v >= .001 ? trim(v, 3) : '0.001보다 작음');

  /* ── 바탕과 도구 ── */
  const room = (g, w, h, m) => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, '#f3eff8', '#fdfcfe');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(253,252,254,1)'); s.addColorStop(1, 'rgba(253,252,254,0)'); g.fillStyle = '#fdfcfe'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const area = m => { const {A, w, h, small} = m; return {x0: A.x0 + (small ? 6 : 14), x1: w - (small ? 6 : 26), y0: A.y0 + (small ? 0 : 10), y1: h - (small ? 6 : 18)}; };
  const card = (g, x, y, w, h, c = '#fff', r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,95,.15)'; g.shadowBlur = 10; g.shadowOffsetY = 2; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const inside = (g, x, y, w, h, f) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, 12); g.clip(); f(); g.restore(); };
  const glow = (g, x, y, r, c, a) => { if (r < 1 || a <= 0) return; const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(${c},${min(1, a)})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const ion = (g, x, y, r) => { pen.ball(g, x, y, r, ION); if (r > 5.5) pen.text(g, '+', x, y + .5, r * 1.5, {halo: 0, c: '#fff', w: 700}); };
  const elec = (g, x, y, r) => { pen.ball(g, x, y, r, ELE); if (r > 4.5) pen.text(g, '−', x, y + .5, r * 1.5, {halo: 0, c: '#fff', w: 700}); };
  const cross = (g, x, y, r, c = FLD, w = 1.6) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash([]); g.stroke(); const q = r * .62; pen.line(g, [[x - q, y - q], [x + q, y + q]], c, w); pen.line(g, [[x - q, y + q], [x + q, y - q]], c, w); };
  const flash = (g, x, y, r, a = 1) => { glow(g, x, y, r * 2, '255,180,60', .8 * a); g.save(); g.globalAlpha *= a; g.beginPath(); for (let i = 0; i < 16; i++) { const q = i * PI / 8, e = i % 2 ? r * .45 : r; g[i ? 'lineTo' : 'moveTo'](x + cos(q) * e, y + sin(q) * e); } g.closePath(); g.fillStyle = '#f28a2c'; g.fill(); pen.dot(g, x, y, r * .36, '#fff3c9'); g.restore(); };
  /* D 자 모양 단면. a 는 반너비, k 는 세로로 늘어난 정도 */
  const dee = (cx, cy, a, k, d = .4, n = 60) => Array.from({length: n}, (_, i) => { const q = i / n * TAU; return [cx + a * cos(q + d * sin(q)), cy - k * a * sin(q)]; });
  const plasma = (g, cx, cy, a, k, L, t, d = .4) => { if (L <= .01) return; g.save(); g.globalAlpha *= min(1, .25 + L * .75); for (const [s, c] of [[1, `rgba(${PINK},.35)`], [.86, `rgba(${PINK},.45)`], [.68, 'rgba(246,140,200,.6)'], [.48, 'rgba(255,190,225,.75)'], [.28, 'rgba(255,236,246,.9)']]) pen.area(g, dee(cx, cy, a * s * (1 + (still ? 0 : .012 * sin(t * 5 + s * 9))), k, d), c); g.restore(); };
  /* 비스듬히 본 도넛. 코일은 가려지는 곳과 보이는 곳을 나눠 그린다 */
  const TILT = .5, ST = sin(TILT), CT = cos(TILT);
  const ring3 = (cx, cy, S, R, r, f, q) => [cx + S * (R + r * cos(q)) * cos(f), cy + S * ((R + r * cos(q)) * sin(f) * ST - r * sin(q) * CT)];
  const shown = (f, q) => cos(q) * sin(f) * CT + sin(q) * ST > 0;
  const tokamak = (g, cx, cy, S, o) => {
    const {t = 0, L = 1, coils = 16, R = 1, r = .28, ink = '#7c8ca0', cover = '#a5b2bf'} = o, segs = [[], [], []];
    for (let i = 0; i < coils; i++) { const f = (i + .5) / coils * TAU, front = sin(f) > 0; let run = null, kind = -1; for (let j = 0; j <= 40; j++) { const q = j / 40 * TAU, v = shown(f, q) ? (front ? 2 : 1) : 0, p = ring3(cx, cy, S, R, r * 1.42, f, q); if (v !== kind) { if (run) run.push(p); run = [p]; segs[v].push(run); kind = v; } else run.push(p); } }
    const coil = n => { for (const p of segs[n]) { pen.line(g, p, n ? '#52616f' : '#93a0ad', S * .085); pen.line(g, p, n ? cover : '#b4bfc9', S * .055); } };
    const half = back => { g.save(); g.lineCap = 'butt'; for (const [w, c, a] of [[r * 2.12, '#5b6978', .28], [r * 1.9, `rgb(${PINK})`, .2 + .3 * L], [r * 1.45, '#f284c0', .15 + .4 * L], [r * .95, '#ffb6dc', .1 + .55 * L], [r * .42, '#fff0f8', .75 * L]]) { g.globalAlpha = a; g.beginPath(); g.ellipse(cx, cy, S * R, S * R * ST, 0, back ? PI : 0, back ? TAU : PI); g.strokeStyle = c; g.lineWidth = S * w * (CT * .5 + .5); g.setLineDash([]); g.stroke(); } g.restore(); };
    coil(0); half(1); coil(1); half(0); coil(2);
    if (L > .3) for (let i = 0; i < 26; i++) { const f = (i / 26 * TAU + t * (.9 + i % 3 * .15)) % TAU, q = i * 2.4 + t * 1.3; const [x, y] = ring3(cx, cy, S, R, r * .55, f, q); if (sin(f) > 0) pen.dot(g, x, y, max(1.2, S * .012), i % 2 ? '#fff' : '#ffe3f3'); }
  };

  /* ── 1-1. 벽에 닿으면 ── */
  const touch = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, gw = small ? 100 : 190, cw = W - gw - (small ? 6 : 16), a = min(cw * .27, H * .187), k = 1.68, cx = x0 + cw * .48, cy = y0 + H * .5, t = still ? 3.4 : open ? m.t % 8 : m.t, u = open ? clamp((t - .8) / 1.1, 0, 1) : 0, L = open ? (t < 1.9 ? 1 : exp(-(t - 1.9) * 1.25)) : 1;
    card(g, x0, y0, cw, H, '#2c3240'); inside(g, x0, y0, cw, H, () => {
      /* 진공 그릇의 벽: 타일을 붙인 두꺼운 테두리 */
      pen.area(g, dee(cx, cy, a * 1.5, k * .96, .3), '#8d99a6'); pen.area(g, dee(cx, cy, a * 1.4, k * .96, .3), '#4d5866'); const T = dee(cx, cy, a * 1.34, k * .96, .3, 44); T.forEach((p, i) => { const q = T[(i + 1) % 44]; pen.line(g, [[mix(p[0], q[0], .1), mix(p[1], q[1], .1)], [mix(p[0], q[0], .9), mix(p[1], q[1], .9)]], i % 2 ? '#a7b0ba' : '#98a2ad', a * .085); }); pen.area(g, dee(cx, cy, a * 1.27, k * .96, .3), '#171b26');
      const px = cx + ease(u) * a * .3 + (still || open ? 0 : sin(m.t * 1.3) * a * .03); glow(g, px, cy, a * 2, PINK, .4 * L); plasma(g, px, cy, a, k, L, m.t);
      if (open && t > 1.8) { const s = clamp(1 - (t - 1.8) / 2.6, 0, 1), X = cx + a * 1.27; glow(g, X, cy, a * .8, '255,190,80', s); for (let i = 0; i < 16; i++) { const q = PI + (i / 15 - .5) * 2.6, e = ((m.t * 1.7 + i * .31) % 1) * a * .9; pen.line(g, [[X + cos(q) * e, cy + sin(q) * e], [X + cos(q) * (e + a * .1), cy + sin(q) * (e + a * .1)]], `rgba(255,214,120,${s * (1 - e / a / .95)})`, small ? 1.6 : 2.6); } }
      if (!open) { pen.arrow(g, cx + a * .55, cy, cx + a * 1.12, cy, '#fff', small ? 3 : 5); pen.text(g, '?', cx + a * 1.78, cy, small ? 22 : 38, {halo: 0, c: '#fff', w: 700}); }
    });
    pen.text(g, '플라스마', cx - a * .1, cy - a * k * .5, small ? 13 : 16, {halo: 0, w: 600, c: L > .5 ? '#8a1f5f' : 'rgba(255,255,255,.75)'}); pen.chip(g, '그릇의 벽', x0 + (small ? 6 : 14), y0 + (small ? 15 : 26), small ? 13 : 15, {al: 'left', c: C.soft});
    const X = x1 - gw, top = y0 + (small ? 38 : 70), bot = y1 - (small ? 36 : 64), tx = X + gw / 2 - (small ? 26 : 44), tw = small ? 12 : 22; card(g, X, y0, gw, H); pen.text(g, small ? '온도' : '플라스마의 온도', X + gw / 2, y0 + (small ? 16 : 30), fs, {halo: 0, w: 600}); pen.box(g, tx - tw / 2 - 3, top - 5, tw + 6, bot - top + 14, tw, '#ece8f2'); pen.dot(g, tx, bot + tw * .5, tw * .95, HOT); const Y = mix(bot, top, L); pen.box(g, tx - tw / 2, Y, tw, bot - Y + tw * .4, tw / 2, HOT); pen.text(g, `${trim(max(L, 0), L < .1 ? 2 : 1)}억 도`, tx + (small ? 14 : 28), Y + 2, small ? 14 : 20, {al: 'left', halo: 0, w: 600, c: HOT});
    if (open && L < .2) pen.text(g, '꺼졌어요', X + gw / 2, y1 - (small ? 8 : 18), small ? 13 : 16, {halo: 0, w: 600, c: C.soft});
  };

  /* ── 1-2. 전자가 떨어져 나온 플라스마 ── */
  const bolt = (g, x, y, s) => { const P = [[0, -30], [-7, -14], [2, -12], [-9, 6], [1, 6], [-6, 30]]; glow(g, x, y, 34 * s, '190,200,255', .8); pen.line(g, P.map(p => [x + p[0] * s, y + p[1] * s]), '#cfd6ff', 6 * s); pen.line(g, P.map(p => [x + p[0] * s, y + p[1] * s]), '#fff', 2.6 * s); pen.line(g, [[x + 2 * s, y - 12 * s], [x + 13 * s, y + 1 * s], [x + 9 * s, y + 13 * s]], '#dfe4ff', 2 * s); };
  const lampTube = (g, x, y, s) => { glow(g, x, y, 40 * s, '240,250,255', .95); pen.box(g, x - 34 * s, y - 6 * s, 68 * s, 12 * s, 6 * s, '#fbffff'); for (const d of [-1, 1]) { pen.box(g, x + d * 34 * s - 5 * s, y - 8 * s, 10 * s, 16 * s, 2 * s, '#9aa7b3'); pen.box(g, x + d * 34 * s - 3 * s, y - 17 * s, 6 * s, 10 * s, 1, '#6c7a87'); } pen.box(g, x - 42 * s, y - 22 * s, 84 * s, 7 * s, 3 * s, '#77848f'); };
  const sunny = (g, x, y, r) => { glow(g, x, y, r * 1.8, '255,190,70', .8); const s = g.createRadialGradient(x - r * .2, y - r * .2, r * .1, x, y, r); s.addColorStop(0, '#fffbe2'); s.addColorStop(.6, '#ffd257'); s.addColorStop(1, '#f59a23'); pen.dot(g, x, y, r, s); };
  const examples = (g, x, y, w, h, m, list) => {
    const {small} = m, gap = small ? 5 : 12, n = list.length, rh = (h - gap * (n - 1)) / n; list.forEach(([kind, name, ok], i) => { const Y = y + (rh + gap) * i, cx = x + w * (small ? .3 : .3), cy = Y + rh / 2, s = min(rh / 74, w / 200) * (small ? 1.05 : 1.1); card(g, x, Y, w, rh, '#2b3146'); inside(g, x, Y, w, rh, () => { pen.fade(g, x, Y, w, rh, kind === 'iron' ? '#4a3a36' : '#232a44', kind === 'iron' ? '#6d5248' : '#39426a'); if (kind === 'bolt') bolt(g, cx, cy, s); if (kind === 'lamp') lampTube(g, cx, cy + 4 * s, s * .92); if (kind === 'sun') sunny(g, cx, cy, 21 * s); if (kind === 'iron') { pen.area(g, [[-34, 12], [34, 12], [30, 20], [14, 23], [14, 34], [26, 40], [-26, 40], [-14, 34], [-14, 23], [-24, 20]].map(q => [cx + q[0] * s, cy + q[1] * s]), '#262c33'); glow(g, cx + 14 * s, cy + 4 * s, 40 * s, '255,120,40', .75); const f = g.createLinearGradient(cx - 62 * s, 0, cx + 34 * s, 0); f.addColorStop(0, '#5a626b'); f.addColorStop(.4, '#7d4a40'); f.addColorStop(.62, '#ff5a22'); f.addColorStop(1, '#ffc56e'); pen.box(g, cx - 62 * s, cy - 2 * s, 96 * s, 13 * s, 3 * s, f); } }); pen.text(g, name, x + w * (small ? .74 : .72), cy, small ? 13 : 16, {halo: 0, c: '#fff', w: 600}); if (ok != null) pen.chip(g, ok ? '플라스마' : '고체', x + w - (small ? 4 : 10), Y + (small ? 13 : 20), small ? 13 : 14, {al: 'right', c: ok ? '#a4307a' : KEEP, W: m.w}); });
  };
  const BITS = (() => { const d = dice(8); return Array.from({length: 26}, (_, i) => ({x: d(), y: d(), a: d() * TAU, b: d() * TAU, t: .15 + .7 * (i / 25)})); })();
  const zig = v => abs(((v % 2) + 2) % 2 - 1);                               // 벽 사이를 고르게 오가는 길
  const ionize = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, rw = small ? 142 : clamp(W * .34, 200, 280), bw = W - rw - (small ? 6 : 16), T = 11, u = still ? 1 : clamp((m.t % T - .8) / 5, 0, 1), t = still ? 1 : m.t, r = small ? 5 : 9.5, n = small ? 15 : 24;
    const q = u, bg = [round(mix(232, 255, q)), round(mix(238, 218, q)), round(mix(248, 236, q))]; card(g, x0, y0, bw, H, `rgb(${bg.join()})`); inside(g, x0, y0, bw, H, () => {
      glow(g, x0 + bw / 2, y0 + H * .5, bw * .6, PINK, .3 * q); const top = y0 + (small ? 34 : 60), bh = H - (small ? 72 : 122);
      for (let i = 0; i < n; i++) { const o = BITS[i], sp = .25 + 1.3 * u, X = x0 + r * 2.4 + (bw - r * 4.8) * zig(i * .618 * 2 + t * sp * (.08 + o.x * .1)), Y = top + bh * zig((i + .5) / n * 2 + t * sp * (.1 + o.y * .12) * (i % 2 ? 1 : -1)), f = clamp((u - o.t) / .12, 0, 1); ion(g, X, Y, r); const orb = r * 2.05; if (f < 1) { g.beginPath(); g.arc(X, Y, orb, 0, 7); g.strokeStyle = `rgba(47,111,208,${.35 * (1 - f)})`; g.lineWidth = 1.2; g.stroke(); } const ex = X + cos(t * 5 + o.a) * orb, ey = Y + sin(t * 5 + o.a) * orb, FX = x0 + r + (bw - r * 2) * zig(o.b + t * (.5 + o.y * .4)), FY = top + bh * zig(o.a + t * (.55 + o.x * .4)); elec(g, mix(ex, FX, f), mix(ey, FY, f), r * .56); }
    });
    const lab = u < .15 ? '원자: 전자가 핵에 묶여 있어요' : u < .85 ? '뜨거워지며 전자가 떨어져요' : small ? '핵과 전자가 따로 다녀요' : '플라스마: 핵과 전자가 따로 다녀요'; pen.chip(g, lab, x0 + bw / 2, y0 + (small ? 16 : 28), small ? 13 : fs, {c: u < .85 ? C.ink : '#a4307a', W: x0 + bw}); pen.text(g, u < .15 ? '방 안 온도' : u < .85 ? '수천 도' : '1만 도 넘게', x0 + bw / 2, y1 - (small ? 15 : 28), small ? 14 : 18, {halo: 4, w: 600, c: HOT});
    examples(g, x1 - rw, y0, rw, H, m, [['bolt', '번개'], ['lamp', small ? '형광등' : '형광등 속'], ['sun', '태양']]);
  };

  /* ── 1-3. 자기장이 없을 때와 있을 때 ── */
  const lens = (g, m, x, y, R, B, T, t, o = {}) => {
    const {small} = m; pen.dot(g, x, y, R, '#fff'); g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); const s = R / (o.z || (small ? 3.4 : 3.6)), k = clamp(11 / sqrt(B * 3), 2, 9); for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) { const z = R * 2 / (B * 1.4 + 2); if (abs(i * z) < R * 1.1 && abs(j * z) < R * 1.1) cross(g, x + i * z, y + j * z, small ? 3 : 5, 'rgba(90,71,168,.35)', small ? 1 : 1.4); }
    const r = M.radius(B, T), pr = r * s, a = -t * 2.6, cx = x + (o.dx || 0) * R, cy = y; g.beginPath(); g.arc(cx, cy, pr, 0, 7); g.strokeStyle = 'rgba(217,67,47,.55)'; g.lineWidth = small ? 1.6 : 2.6; g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]); if (o.ghost) { g.beginPath(); g.arc(cx, cy, o.ghost * s, 0, 7); g.strokeStyle = '#8a96a1'; g.lineWidth = small ? 1.4 : 2; g.setLineDash([3, 4]); g.stroke(); g.setLineDash([]); }
    pen.line(g, [[cx, cy], [cx + pr, cy]], RAD, small ? 2 : 3); pen.dot(g, cx, cy, small ? 2 : 3, RAD); ion(g, cx + cos(a) * pr, cy + sin(a) * pr, small ? 6 : 10); g.restore(); g.beginPath(); g.arc(x, y, R, 0, 7); g.strokeStyle = STEEL; g.lineWidth = small ? 3 : 5; g.stroke(); return {pr, cx, cy};
  };
  const SWARM = (() => { const d = dice(21); return Array.from({length: 70}, () => ({q: d() * TAU, r: sqrt(d()), a: d() * TAU, v: .8 + d() * .4})); })();
  /* 자기력선을 따라 들여다본 관. 반지름 50 cm 인 벽과 이온들을 같은 자로 그린다 */
  const tube = (g, m, x, y, R, B, T, t, o = {}) => {
    const {small} = m; pen.dot(g, x, y, R * 1.1, '#8d99a6'); pen.dot(g, x, y, R * 1.03, '#5a6673'); pen.dot(g, x, y, R, '#fbf3f9'); g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); glow(g, x, y, R, PINK, o.off ? .12 : .4);
    if (!o.off) { const z = R * 2 / (B * 1.3 + 2.4), n = 8; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (hypot(i * z, j * z) < R) cross(g, x + i * z, y + j * z, small ? 2.6 : 4.4, 'rgba(90,71,168,.28)', small ? .9 : 1.3); }
    const pr = M.radius(B, T) / M.WALL * R;
    if (o.off) for (let i = 0; i < 12; i++) { const s = SWARM[i], k = ((t * .55 + i / 12) % 1), X = x + cos(s.a) * R * k, Y = y + sin(s.a) * R * k; pen.line(g, [[x + cos(s.a) * R * max(0, k - .22), y + sin(s.a) * R * max(0, k - .22)], [X, Y]], 'rgba(217,67,47,.35)', small ? 2 : 3.4); pen.dot(g, X, Y, small ? 2.6 : 4.4, ION); if (k > .9) glow(g, x + cos(s.a) * R, y + sin(s.a) * R, R * .16, '255,170,60', (k - .9) * 9); }
    else for (const s of SWARM) { const e = s.r * (.82 - pr / R * .5), X = x + cos(s.q) * R * e, Y = y + sin(s.q) * R * e, a = s.a - t * 2.6 * s.v; g.beginPath(); g.arc(X, Y, pr, 0, 7); g.strokeStyle = 'rgba(217,67,47,.5)'; g.lineWidth = small ? .8 : 1.2; g.stroke(); pen.dot(g, X + cos(a) * pr, Y + sin(a) * pr, small ? 1.3 : 2.2, ION); }
    g.restore(); return pr;
  };
  const wind = (g, w, h, m) => {
    const {small, fs, s} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, gap = small ? 6 : 16, wa = W * .4, wb = W - wa - gap, t = still ? .7 : m.t, foot = small ? 38 : 72, R = min(wa * .42, (H - foot) * .42); card(g, x0, y0, wa, H); card(g, x0 + wa + gap, y0, wb, H);
    const cy = y0 + (H - foot) / 2 + (small ? 2 : 6), ca = x0 + wa / 2, cb = x0 + wa + gap + wb * .315, Rb = min(R, wb * .27); tube(g, m, ca, cy, R, s.B, s.T, t, {off: 1}); tube(g, m, cb, cy, Rb, s.B, s.T, t);
    const lx = x0 + wa + gap + wb * .8, lr = min(wb * .175, H * .24); pen.line(g, [[cb + Rb * .32, cy - Rb * .2], [lx - lr * .7, cy - lr * .72]], '#a9b4bf', 1.4, [4, 4]); pen.line(g, [[cb + Rb * .32, cy + Rb * .06], [lx - lr * .7, cy + lr * .72]], '#a9b4bf', 1.4, [4, 4]); const o = lens(g, m, lx, cy, lr, s.B, s.T, t, {z: 1.15}); void o; pen.text(g, `${num(M.radius(s.B, s.T), 2)} cm`, lx, cy + lr + (small ? 13 : 24), small ? 13 : 17, {w: 600, c: RAD}); pen.text(g, '크게 보면', lx, cy - lr - (small ? 11 : 18), small ? 13 : 15, {halo: 0, c: C.soft});
    pen.text(g, '자기장이 없으면', ca, y1 - (small ? 26 : 50), small ? 13 : 16, {halo: 0, w: 600}); pen.text(g, '곧장 벽으로 가요', ca, y1 - (small ? 10 : 25), small ? 13 : 16, {halo: 0, c: HOT, w: 600}); pen.text(g, small ? '자기장이 있으면' : '화면으로 들어가는 자기장이 있으면', x0 + wa + gap + wb / 2, y1 - (small ? 26 : 50), small ? 13 : 16, {halo: 0, w: 600}); pen.text(g, small ? '작은 원에 묶여요' : '자기력선을 감고 돌아 멀리 가지 못해요', x0 + wa + gap + wb / 2, y1 - (small ? 10 : 25), small ? 13 : 16, {halo: 0, c: FLD, w: 600});
    const X = ca - R, yy = cy; pen.span(g, ca, yy, X, yy, KEEP, small ? 1.6 : 2.4, small ? 4 : 6); pen.chip(g, '50 cm', ca - R / 2, yy - (small ? 11 : 17), small ? 13 : 14, {c: KEEP, W: w});
  };

  /* ── 1-4. 도넛에서는 쏠린다 ── */
  const UP = M.drift(1), DN = M.drift(-1);
  const lean = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, t = still ? 6.6 : m.t % 9, k = clamp(t / 6, 0, 1), px = small ? 13 : 16, tw = small ? 92 : 190; card(g, x0, y0, W, H);
    /* 왼쪽 작은 그림: 도넛의 어디를 보는지 */
    const mx = x0 + tw / 2 + (small ? 2 : 8), my = y0 + H * .46, S = tw * .33; tokamak(g, mx, my, S, {t: m.t, L: .8, coils: 12}); const qx = mx + S, qy = my; g.beginPath(); g.ellipse(qx, qy, S * .34, S * .42, 0, 0, 7); g.strokeStyle = HOT; g.lineWidth = small ? 1.8 : 3; g.setLineDash([]); g.stroke(); pen.text(g, '도넛의 단면', mx, my + S * 1.15, small ? 13 : 15, {halo: 0, c: C.soft});
    const X0 = x0 + tw + (small ? 8 : 24), X1 = x1 - (small ? 8 : 22), bw = X1 - X0, top = y0 + (small ? 26 : 50), bot = y1 - (small ? 30 : 54); pen.line(g, [[qx + S * .3, qy - S * .3], [X0, top]], 'rgba(194,68,45,.4)', 1.4, [4, 4]); pen.line(g, [[qx + S * .3, qy + S * .3], [X0, bot]], 'rgba(194,68,45,.4)', 1.4, [4, 4]);
    inside(g, X0, top, bw, bot - top, () => { pen.box(g, X0, top, bw, bot - top, 10, '#f7f3fb'); for (let c = 0, x = X0 + (small ? 7 : 14), st = small ? 13 : 24; x < X1; c++, x += st, st *= 1.075) for (let y = top + (small ? 9 : 16) + (c & 1) * (small ? 8 : 15); y < bot; y += small ? 17 : 31) cross(g, x, y, small ? 2.8 : 5, 'rgba(90,71,168,.36)', small ? 1 : 1.5); });
    pen.text(g, small ? '안쪽은 촘촘' : '도넛의 안쪽: 자기장이 세요', X0 + (small ? 2 : 6), y0 + (small ? 14 : 26), px, {al: 'left', halo: 0, w: 600, c: FLD}); pen.text(g, small ? '바깥은 성김' : '바깥쪽: 약해요', X1 - (small ? 2 : 6), y0 + (small ? 14 : 26), px, {al: 'right', halo: 0, w: 600, c: FLD});
    const z = (bot - top) / 2 / 3.75, my2 = (top + bot) / 2, draw = (P, x, c, f, d) => { const n = max(2, floor(P.length * k)), L = []; for (let i = 0; i < n; i += 6) L.push([x + P[i][0] * z, my2 - P[i][1] * z + d * z * 1.05]); L.push([x + P[n - 1][0] * z, my2 - P[n - 1][1] * z + d * z * 1.05]); pen.line(g, L, c, small ? 1.8 : 3); f(g, ...L[L.length - 1], small ? 6 : 11); };
    draw(UP, X0 + bw * .29, 'rgba(217,67,47,.55)', ion, 1); draw(DN, X0 + bw * .68, 'rgba(47,111,208,.55)', elec, -1);
    pen.arrow(g, X0 + bw * .29 + z * 2.1, my2 + z * 1.4, X0 + bw * .29 + z * 2.1, my2 - z * 1.4, ION, small ? 3 : 6); pen.arrow(g, X0 + bw * .68 + z * 2.1, my2 - z * 1.4, X0 + bw * .68 + z * 2.1, my2 + z * 1.4, ELE, small ? 3 : 6); pen.text(g, '이온은 위로', X0 + bw * .29, bot + (small ? 13 : 24), px, {halo: 0, w: 600, c: ION}); pen.text(g, '전자는 아래로', X0 + bw * .7, bot + (small ? 13 : 24), px, {halo: 0, w: 600, c: ELE});
    if (!small) pen.text(g, '쏠림과 전자의 원은 크게 과장했어요', x0 + tw / 2 + 12, y1 - 26, 13, {halo: 0, c: C.soft, w: 400});
  };

  /* ── 1-5. 자기력선 꼬기 ── */
  const twist = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), gap = small ? 6 : 16, W = (x1 - x0 - gap) / 2, H = y1 - y0, t = still ? 6 : m.t % 10, px = small ? 13 : 17;
    [0, 1].forEach(i => {
      const x = x0 + (W + gap) * i, cx = x + W / 2, cy = y0 + H * .5, S = min(W * .345, H * .52), R = 1, r = .36; card(g, x, y0, W, H);
      const lines = back => { for (let j = 0; j < (i ? 6 : 8); j++) { let L = []; const base = j / (i ? 6 : 8) * TAU; for (let n = 0; n <= 160; n++) { const f = n / 160 * TAU, q = base + (i ? f * .5 : 0), v = shown(f, q); if (v === !back) L.push(ring3(cx, cy, S, R, r, f, q)); else { if (L.length > 1) pen.line(g, L, back ? 'rgba(90,71,168,.2)' : 'rgba(90,71,168,.75)', small ? 1.3 : 2.2); L = []; } } if (L.length > 1) pen.line(g, L, back ? 'rgba(90,71,168,.2)' : 'rgba(90,71,168,.75)', small ? 1.3 : 2.2); } };
      g.save(); g.lineCap = 'butt'; for (const [wd, c, a] of [[r * 2, `rgb(${PINK})`, .13], [r * 1.2, `rgb(${PINK})`, .14]]) { g.globalAlpha = a; g.beginPath(); g.ellipse(cx, cy, S, S * ST, 0, 0, 7); g.strokeStyle = c; g.lineWidth = S * wd; g.setLineDash([]); g.stroke(); } g.restore(); lines(true); lines(false);
      /* 이온 하나가 자기력선을 따라 도는 길. 곧은 줄에서는 조금씩 위로 쏠려 벽에 닿는다 */
      const P = [], N = 240, lost = 6.4, tt = i ? t : min(t, lost); for (let n = 0; n <= N; n++) { const u = tt - (N - n) * .012; if (u < 0) continue; const f = u * 2.1 + .4; if (i) P.push(ring3(cx, cy, S, R, r, f, f * .5)); else { const z = -.3 * r + u / lost * r * 1.32, c = sqrt(max(0, r * r - z * z)) * .45; P.push([cx + S * (R + c) * cos(f), cy + S * ((R + c) * sin(f) * ST - z * CT), 1]); } }
      for (let n = 1; n < P.length; n++) pen.line(g, [P[n - 1].slice(0, 2), P[n].slice(0, 2)], `rgba(217,67,47,${.75 * n / P.length})`, small ? 2 : 3.6); if (P.length) { const e = P[P.length - 1], hit = !i && t >= lost; if (hit) flash(g, e[0], e[1], S * .16, clamp(1.6 - (t - lost) * .7, 0, 1)); if (!hit || t < lost + .6) ion(g, e[0], e[1], small ? 6 : 10); }
      pen.text(g, i ? '꼬인 자기력선' : '곧은 자기력선', cx, y0 + (small ? 15 : 28), fs, {halo: 0, w: 600, c: FLD}); pen.text(g, i ? '쏠림이 서로 지워져요' : t > 6.4 ? '위쪽 벽에 닿았어요' : '돌 때마다 위로 쏠려요', cx, y1 - (small ? 14 : 28), px, {halo: 0, w: 600, c: i ? FREE : HOT});
    });
  };

  /* ── 1-6. KSTAR 의 기록 ── */
  const record = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, gap = small ? 6 : 16, wa = W * (small ? .42 : .46), wb = W - wa - gap, px = small ? 13 : 16, k = still ? 1 : clamp(m.t / 2.6, 0, 1); card(g, x0, y0, wa, H, '#eef0f6'); tokamak(g, x0 + wa / 2, y0 + H * .5, min(wa * .325, H * .55), {t: m.t, L: .85 + (still ? 0 : .15 * sin(m.t * 3))}); pen.text(g, 'KSTAR', x0 + wa / 2, y0 + (small ? 15 : 30), fs + (small ? 0 : 2), {halo: 0, w: 600}); pen.text(g, small ? '대전, 한국' : '대전에 있는 핵융합 장치', x0 + wa / 2, y1 - (small ? 13 : 26), small ? 13 : 15, {halo: 0, c: C.soft});
    const X = x0 + wa + gap, l = small ? 40 : 66, bx = X + l, bw = wb - l - (small ? 40 : 74), top = y0 + (small ? 26 : 54), rh = (y1 - top - (small ? 6 : 14)) / M.LONG.length; card(g, X, y0, wb, H); pen.text(g, small ? '1억 도를 지킨 시간' : '이온 온도 1억 도를 지킨 시간', X + wb / 2, y0 + (small ? 15 : 30), px, {halo: 0, w: 600});
    M.LONG.forEach(([y, v], i) => { const Y = top + rh * (i + .5), bh = min(rh * .56, 32), u = clamp(k * 6 - i, 0, 1), last = i === M.LONG.length - 1; pen.text(g, `${y}`, bx - (small ? 5 : 12), Y, px, {al: 'right', halo: 0, c: C.soft}); pen.box(g, bx, Y - bh / 2, max(2, bw * v / 48 * ease(u)), bh, 4, last ? '#d84a97' : 'rgba(216,74,151,.45)'); if (u > .5) pen.text(g, `${trim(v, 1)}초`, bx + bw * v / 48 + (small ? 4 : 10), Y, last ? px + 2 : px, {al: 'left', halo: 0, w: 600, c: last ? '#a4307a' : C.ink}); });
  };

  /* ── 1-7. 바꿔 보기 ── */
  const fgeo = m => { const {small} = m, a = area(m), W = a.x1 - a.x0, H = a.y1 - a.y0, foot = small ? 34 : 62; return {...a, W, H, foot, R: min((H - foot) * .43, W * .24), cx: a.x0 + W * (small ? .27 : .28), cy: a.y0 + (H - foot) / 2 + (small ? 0 : 4), rx0: a.x0 + W * (small ? .2 : .2), rx1: a.x1 - (small ? 40 : 90), ry: a.y1 - (small ? 13 : 26)}; };
  const free1 = (g, w, h, m, o = {}) => {
    const {small, fs, s, b, ui} = m, G = fgeo(m), {cx, cy, R, W, x0, x1, y0, H} = G, t = still ? .7 : m.t, r = M.radius(s.B, s.T); card(g, x0, y0, W, H); tube(g, m, cx, cy, R, s.B, s.T, t); pen.span(g, cx, cy, cx + R, cy, KEEP, small ? 1.6 : 2.4, small ? 4 : 6); pen.chip(g, '50 cm', cx + R / 2, cy - (small ? 11 : 17), small ? 13 : 14, {c: KEEP, W: w});
    const lx = x0 + W * (small ? .75 : .74), lr = min(R * (small ? .84 : .9), W * .22); pen.line(g, [[cx + R * .42, cy - R * .4], [lx - lr * .8, cy - lr * .6]], '#a9b4bf', 1.4, [4, 4]); pen.line(g, [[cx + R * .42, cy + R * .3], [lx - lr * .8, cy + lr * .6]], '#a9b4bf', 1.4, [4, 4]); const q = lens(g, m, lx, cy, lr, s.B, s.T, t, {ghost: ui.ghost ? M.radius(b.B, b.T) : 0}); if (!o.hide) pen.chip(g, `${num(r, 2)} cm`, q.cx, cy - min(q.pr, lr * .5) - (small ? 14 : 22), fs, {c: RAD, W: w});
    pen.text(g, '크게 본 이온', lx, cy - lr - (small ? 11 : 17), small ? 13 : 15, {halo: 0, c: C.soft}); if (ui.goal) { g.beginPath(); g.arc(q.cx, cy, ui.goal * lr / (small ? 3.4 : 3.6), 0, 7); g.strokeStyle = FREE; g.lineWidth = small ? 2 : 3.4; g.setLineDash([]); g.stroke(); pen.chip(g, `${ui.goal} cm`, q.cx, cy + lr * .72, small ? 13 : 15, {c: FREE, W: w}); }
    if (ui.k) { pen.text(g, '자기장', x0 + (small ? 8 : 20), G.ry, small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: FLD}); pen.box(g, G.rx0, G.ry - (small ? 3 : 4), G.rx1 - G.rx0, small ? 6 : 8, 4, '#dcd6ec'); const X = mix(G.rx0, G.rx1, (s.B - 1) / 5); pen.box(g, G.rx0, G.ry - (small ? 3 : 4), X - G.rx0, small ? 6 : 8, 4, FLD); pen.text(g, `${trim(s.B, 1)} T`, x1 - (small ? 6 : 18), G.ry, small ? 13 : 16, {al: 'right', halo: 0, w: 600, c: FLD}); }
  };
  /* 문제: 자기장이 하는 일 */
  const bend = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, cx = x0 + W / 2, cy = y0 + H * .5, R = min(H * .33, W * .3), t = still ? .5 : m.t, a = -t * .9; card(g, x0, y0, W, H); inside(g, x0, y0, W, H, () => { const z = small ? 26 : 50; for (let x = x0 + z / 2; x < x1; x += z) for (let y = y0 + z / 2; y < y1; y += z) cross(g, x, y, small ? 3.4 : 6, 'rgba(90,71,168,.25)', small ? 1 : 1.5); });
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = 'rgba(217,67,47,.45)'; g.lineWidth = small ? 2 : 3; g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]); const X = cx + cos(a) * R, Y = cy + sin(a) * R, L = small ? 42 : 84; pen.arrow(g, X, Y, X + sin(a) * L, Y - cos(a) * L, VEL, small ? 4 : 7); if (open) pen.arrow(g, X, Y, X - cos(a) * L * .8, Y - sin(a) * L * .8, FLD, small ? 4 : 7); ion(g, X, Y, small ? 11 : 20); pen.text(g, '빠르기', X + sin(a) * L * 1.3, Y - cos(a) * L * 1.2, small ? 13 : 16, {w: 600, c: VELT}); pen.text(g, open ? '힘은 언제나 옆으로' : '?', cx, cy, open ? (small ? 13 : 17) : (small ? 30 : 56), {w: 600, c: open ? FLD : '#a7b1bb'});
  };

  const rr = s => M.radius(s.B, s.T);
  const P1 = {
    k: '가두기', nick: '도넛 속에 가두기', s: {T: 1, B: 3.5}, b: {T: 1, B: 3.5}, act: 'B', cols: '1.05fr 1fr 1.05fr 1.05fr',
    n: {
      T: {i: 1, at: [0, 0], n: '플라스마의 온도', u: '억 도', d: 1, min: .1, max: 2, step: .1, x0: 0, c: HOT},
      B: {i: 1, at: [0, 1], n: '자기장의 세기', u: 'T', d: 1, min: 1, max: 6, step: .5, x0: 1, c: FLD},
      v: {at: [1, 0], n: '이온의 빠르기', u: 'km/s', c: VEL, t: VELT, f: s => M.speed(s.T), e: () => '중수소의 핵으로 셈해요'},
      r: {at: [2, .5], n: '감도는 반지름', u: 'cm', d: 2, c: RAD, f: rr, e: s => `${tint(VELT, '빠르기')}에 비례, ${tint(FLD, '자기장')}에 반비례`},
      X: {at: [3, .5], n: '벽까지의 거리는', un: () => '배', c: FREE, f: s => M.turns(s.B, s.T), tag: () => '', e: s => `50 cm ÷ ${tint(RAD, num(rr(s), 2) + ' cm')}`},
    },
    l: [['T', 'v', '뜨거울수록 빨라요'], ['v', 'r', '빠를수록 크게'], ['B', 'r', '셀수록 작게'], ['r', 'X', '몇 배나 먼가']],
    steps: [
      {
        k: '예상', h: '1억 도의 플라스마가<br>벽에 닿으면 무슨 일이 생길까요?', p: 'KSTAR라는 핵융합 장치 속에는 1억 도의 기체가 떠 있어요. 그런데 모두 합쳐도 3 mg쯤이에요.',
        s: {T: 1, B: 3.5}, show: [], lit: [], fix: 1, ui: {wall: 1}, ask: ['그릇이 통째로 녹는다', '플라스마가 꺼진다', '크게 폭발한다'],
        a: {h: '플라스마가<br>먼저 식어 꺼져요', show: [], ui: {wall: 2}, p: ['닿은 곳은 상하지만 그릇이 통째로 녹지는 않아요. 쌀알보다 가벼운 플라스마가 먼저 식어 버려요.', '맞아요. 닿은 벽도 조금 상해요. 그래도 쌀알보다 가벼운 플라스마가 먼저 식어요. 그래서 벽에 닿지 않게 띄워 두어야 해요.', '식으면 핵융합이 멈춰요. 저절로 번지는 반응이 아니라서 폭발로 이어지지 않아요.']},
        go: '플라스마가 뭐예요?',
      },
      {
        k: '플라스마', h: '아주 뜨거워지면<br>전자가 핵에서 떨어져요', p: '원자핵과 전자가 따로 돌아다니는 상태를 <b>플라스마</b>라고 해요. 번개, 켜진 형광등 속, 태양이 모두 플라스마예요. 전기를 띠고 있어서 자기장으로 붙잡을 수 있어요.',
        s: {T: 1, B: 3.5}, show: [], lit: ['T'], fix: 1, ui: {ion: 1},
      },
      {
        k: '감돌기', h: '벽까지 50 cm인데<br>1 cm도 안 되는 원에 묶여요', p: '1억 도의 이온은 1초에 약 1,100 km를 달려요. 자기장에 수직으로 달리면 힘을 옆으로 받아 원을 그려요. 전자는 더 가벼워 원이 60분의 1쯤이에요.',
        s: {T: 1, B: 3.5}, show: ['v', 'r'], lit: ['T', 'B', 'v', 'r'], fix: 1, ui: {wind: 1},
      },
      {
        k: '쏠림', h: '도넛으로 이으면<br>이온이 위로 쏠려요', p: '자기력선을 둥글게 이으면 끝으로 새지 않아요. 그런데 안쪽 자기장이 더 세서 원이 어긋나요. 이온과 전자가 위아래로 갈리고, 둘이 만든 전기가 플라스마를 바깥 벽으로 밀어내요.',
        s: {T: 1, B: 3.5}, show: ['v', 'r'], lit: ['B', 'r'], fix: 1, ui: {lean: 1}, go: '어떻게 막을까요?',
      },
      {
        k: '꼬기', h: '자기력선을 꼬아 주면<br>쏠림이 지워져요', p: '꼬인 줄을 따라가면 이온이 도넛의 위와 아래를 번갈아 지나요. 위에서는 벗어난 만큼 아래에서 되돌아와요. <b>토카막</b>은 플라스마에 전류를 흘려 줄을 꼬아요.',
        s: {T: 1, B: 3.5}, show: ['v', 'r'], lit: ['B', 'r'], fix: 1, ui: {twist: 1},
      },
      {
        k: '기록', h: 'KSTAR는 1억 도를<br>48초 동안 지켰어요', p: '2024년에 발표한 기록이에요. 1.5초에서 여섯 해 만에 30배쯤 길어졌어요. 벽까지의 거리는 이온이 감도는 반지름의 75배예요. 300초가 다음 목표예요.',
        s: {T: 1, B: 3.5}, lit: ['r', 'X'], fix: 1, ui: {rec: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `벽까지의 거리가<br>감도는 반지름의 ${num(M.turns(s.B, s.T))}배예요`, p: '온도와 자기장을 바꿔 보세요. 원이 작을수록 벽에 잘 닿지 않아요. 실제로는 부딪힘과 소용돌이 때문에 이보다 훨씬 많이 새요. <b>r = mv ÷ qB</b>',
        s: {T: 1, B: 2}, b: {T: 1, B: 3.5}, ui: {k: 1, ghost: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '온도 4배, 자기장 2배면<br>감도는 반지름은?', p: '0.5억 도에 2.5 T이던 것을 2억 도에 5 T로 바꿨어요. 회색 원이 처음 크기예요.',
            s: {T: 2, B: 5}, b: {T: .5, B: 2.5}, show: [], lit: ['T', 'B', 'r'], fix: 1, ui: {quiz: 1}, after: {quiz: 0, ghost: 1}, ask: ['절반이 된다', '그대로다', '2배가 된다'], ok: 1,
            yes: '맞았어요.<br>그대로예요', yp: '이온의 에너지가 4배면 빠르기는 √4, 곧 2배예요. 자기장도 2배라 2 ÷ 2, 1배예요.',
            why: ['자기장만 센 값이에요. 온도가 오르면 이온도 빨라져요.', '', '빠르기만 본 값이에요. 자기장이 세지면 원은 작아져요.'],
          },
          {
            h: '1.5억 도에서도 초록 원 안에<br>이온을 가두세요', p: '감도는 반지름이 0.6 cm를 넘지 않아야 해요. 필요한 가장 약한 자기장을 찾아보세요.',
            s: {T: 1.5, B: 2}, b: {T: 1.5, B: 2}, show: ['v'], fix: ['T'], ui: {k: 1, goal: .6}, btn: '이만큼요', ok: ({s}) => abs(s.B - 5) < .01,
            yes: '맞았어요.<br>5 T면 0.57 cm예요', yp: '짓고 있는 핵융합 장치 ITER도 1.5억 도에 5.3 T를 쓰려고 해요. 지구 자기장의 10만 배쯤이에요.',
            no: ({s}) => (s.B < 5 ? `아직 ${num(M.radius(s.B, 1.5), 2)} cm예요. 자기장을 더 세게 해 보세요.` : '초록 원보다 작아요. 조금 더 약한 자기장으로도 돼요.'),
          },
          {
            h: '자기장은 어떻게<br>이온을 붙잡아 둘까요?', p: '이온은 자기장 속에서도 1초에 1,000 km가 넘게 달려요.',
            s: {T: 1, B: 3.5}, b: {T: 1, B: 3.5}, show: [], lit: [], keep: 1, fix: 1, ui: {bend: 1}, after: {bend: 2}, ask: ['이온을 느리게 만든다', '달리는 길을 계속 휘게 한다', '이온을 차갑게 식힌다'], ok: 1,
            yes: '맞았어요.<br>길만 휘게 해요', yp: '자기장의 힘은 언제나 달리는 방향의 옆으로 작용해요. 그래서 빠르기와 온도는 그대로이고 방향만 바뀌어요.',
            why: ['느려지면 온도도 내려가 핵융합이 멈춰요. 힘이 어느 쪽으로 작용하는지 생각해 보세요.', '', '뜨거운 채로 가두는 것이 목표예요. 힘이 어느 쪽으로 작용하는지 생각해 보세요.'],
          },
          {
            h: '이 가운데 플라스마가<br>아닌 것은?', p: '원자핵과 전자가 떨어져 따로 돌아다니는지 생각해 보세요.',
            s: {T: 1, B: 3.5}, b: {T: 1, B: 3.5}, show: [], lit: [], keep: 1, fix: 1, ui: {which: 1}, after: {which: 2}, ask: ['번쩍이는 번개', '켜진 형광등 속', '빨갛게 달군 쇠'], ok: 2,
            yes: '맞았어요.<br>달군 쇠는 고체예요', yp: '쇠는 빛날 만큼 뜨거워도 원자들이 제자리에 묶여 있어요. 번개와 형광등에서는 기체가 이온과 전자로 갈라져 있어요.',
            why: ['번개가 지나간 공기는 3만 도쯤까지 뜨거워져 전자가 떨어져 나와요.', '형광등 속 기체는 전기로 전자가 떨어져 나온 상태예요. 온도가 낮아도 플라스마예요.', ''],
          },
        ],
      },
    ],
    touch(m) { if (!m.ui.k) m.t = 0; },
    knobs(m) { if (!m.ui.k) return []; const G = fgeo(m); return [{id: 'B', x: mix(G.rx0, G.rx1, (m.s.B - 1) / 5), y: G.ry, r: 32}]; },
    pull(m, id, x) { const G = fgeo(m); m.set({B: clamp(round((1 + (x - G.rx0) / (G.rx1 - G.rx0) * 5) * 2) / 2, 1, 6)}, 'B'); },
    draw(g, w, h, m) {
      const {ui, small} = m;
      room(g, w, h, m);
      if (ui.wall) return touch(g, w, h, m, ui.wall > 1);
      if (ui.ion) return ionize(g, w, h, m);
      if (ui.wind) return wind(g, w, h, m);
      if (ui.lean) return lean(g, w, h, m);
      if (ui.twist) return twist(g, w, h, m);
      if (ui.rec) return record(g, w, h, m);
      if (ui.bend) return bend(g, w, h, m, ui.bend > 1);
      if (ui.which) { const {x0, x1, y0, y1} = area(m), d = ui.which > 1; return examples(g, x0 + (x1 - x0) * .12, y0, (x1 - x0) * .76, y1 - y0, m, [['bolt', '번개', d ? 1 : null], ['lamp', '형광등 속', d ? 1 : null], ['iron', '달군 쇠', d ? 0 : null]]); }
      free1(g, w, h, m, {hide: ui.quiz});
      for (const k of P1.knobs(m)) pen.knob(g, k.x, k.y, FLD, 'x', m.hot || m.hold, small ? 10 : 13);
    },
  };

  /* ── 2-1. 가열을 끄면 ── */
  const TK = .1;                                                             // KSTAR 의 가두는 시간쯤(초)
  const beamIn = (g, x, y, x2, y2, w, a) => { g.save(); g.globalAlpha *= a; pen.line(g, [[x, y], [x2, y2]], 'rgba(255,176,60,.35)', w * 2.2); pen.line(g, [[x, y], [x2, y2]], '#ffb03c', w); g.restore(); };
  const quench = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, gap = small ? 6 : 16, wa = W * (small ? .44 : .52), wb = W - wa - gap, t = still ? 2.2 : m.t % 6, on = open ? t < 1.2 : 1, slow = max(0, t - 1.2) * TK, L = open && t > 1.2 ? M.cool(1, slow * 1.25, TK) : 1; card(g, x0, y0, wa, H, '#eef0f6'); const cx = x0 + wa * .5, cy = y0 + H * .5, S = min(wa * .33, H * .5);
    tokamak(g, cx, cy, S, {t: m.t, L}); const ex = cx - S * .82, ey = cy + S * .5; beamIn(g, x0 + (small ? 26 : 74), y1 - (small ? 34 : 64), ex, ey, small ? 3 : 7, on ? .8 + (still ? 0 : .2 * sin(m.t * 20)) : 0); g.save(); g.translate(x0 + (small ? 22 : 62), y1 - (small ? 32 : 58)); g.rotate(-.55); pen.box(g, small ? -14 : -30, small ? -8 : -15, small ? 28 : 60, small ? 16 : 30, 4, '#5d6b79'); pen.box(g, small ? 12 : 26, small ? -5 : -9, small ? 6 : 12, small ? 10 : 18, 2, '#8d99a6'); g.restore();
    pen.chip(g, on ? '가열 켬' : '가열 끔', x0 + wa / 2, y0 + (small ? 15 : 28), small ? 13 : fs, {c: on ? WINT : C.soft, W: w});
    const X = x0 + wa + gap; card(g, X, y0, wb, H); const l = small ? 12 : 30, bx = X + l, bw = wb - l - (small ? 10 : 26), top = y0 + (small ? 40 : 78), by = y1 - (small ? 30 : 56), bh = by - top; pen.text(g, '플라스마의 온도', X + wb / 2, y0 + (small ? 15 : 30), small ? 13 : 16, {halo: 0, w: 600, c: HOT}); pen.line(g, [[bx, top - 6], [bx, by], [bx + bw, by]], '#8b98a5', 1.6);
    const px = v => bx + bw * v, off = .22, f = v => (v < off ? 1 : M.cool(1, (v - off) / (1 - off) * .6, TK)); pen.line(g, [[px(off), top - 6], [px(off), by]], '#a7b1bb', 1.4, [4, 4]); pen.text(g, open ? '끔' : '끄면?', px(off), by + (small ? 14 : 22), small ? 13 : 15, {halo: 0, c: C.soft});
    if (!open) { pen.line(g, [[bx, top], [px(off), top]], HOT, small ? 3 : 5); [[1.02, 0], [.9, .4], [.6, .98]].forEach(([a, b], i) => { const P = []; for (let q = 0; q <= 20; q++) { const u = q / 20; P.push([px(mix(off, .92, u)), i === 1 ? top + bh * .45 * u : i === 2 ? by - bh * (.06 + .94 * exp(-u * 5)) : top - bh * .0]); } pen.line(g, P, 'rgba(194,68,45,.45)', small ? 2 : 3, [6, 5]); }); pen.text(g, '?', px(.72), top + bh * .3, small ? 26 : 46, {halo: 0, c: '#a7b1bb', w: 700}); }
    else { const e = still ? 1 : clamp(off * min(t / 1.2, 1) + max(0, t - 1.2) / 4.4 * (1 - off), .01, 1), P = []; for (let q = 0; q <= 60; q++) { const v = q / 60; if (v > e) break; P.push([px(v), by - bh * f(v)]); } pen.line(g, P, HOT, small ? 3 : 5); if (P.length) pen.dot(g, ...P[P.length - 1], small ? 4 : 7, HOT); const v1 = off + (1 - off) * TK / .6; pen.line(g, [[px(v1), by], [px(v1), by - bh * f(v1)]], '#a7b1bb', 1.4, [4, 4]); pen.text(g, '0.1초', px(v1) + (small ? 6 : 10), by + (small ? 14 : 22), small ? 13 : 15, {halo: 0, w: 600}); if (e > v1) pen.text(g, small ? '3분의 1쯤' : '3분의 1쯤으로 식어요', px(v1) + (small ? 7 : 14), by - bh * f(v1) - (small ? 6 : 10), small ? 13 : 15, {al: 'left', w: 600, c: HOT}); }
  };

  /* ── 2-2. 중수소와 삼중수소 ── */
  const NP = {D: [[-.5, 0, 1], [.5, 0, 0]], T: [[-.52, .32, 0], [.52, .32, 1], [0, -.56, 0]], He: [[-.5, -.5, 1], [.5, -.5, 0], [-.5, .5, 0], [.5, .5, 1]], n: [[0, 0, 0]]};
  const nuc = (g, x, y, r, k, rot = 0) => { const c = cos(rot), s = sin(rot); for (const [a, b, p] of NP[k]) { const X = x + (a * c - b * s) * r * 1.9, Y = y + (a * s + b * c) * r * 1.9; pen.ball(g, X, Y, r, p ? ION : '#8d99a5'); if (p && r > 5.5) pen.text(g, '+', X, Y + .5, r * 1.4, {halo: 0, c: '#fff', w: 700}); } };
  const react = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, t = still ? 4 : m.t % 6, wall = small ? 40 : 96, X1 = x1 - wall, cx = x0 + (X1 - x0) * .46, cy = y0 + H * .5, r = small ? 9 : 17, px = small ? 13 : 16; card(g, x0, y0, W, H, '#fdf3f9');
    inside(g, x0, y0, W, H, () => {
      glow(g, cx, cy, W * .45, PINK, .22); const z = small ? 30 : 58; for (let y = y0 + z / 2; y < y1; y += z) for (let x = x0 + z / 2; x < X1 - 6; x += z) cross(g, x, y, small ? 3 : 5.5, 'rgba(90,71,168,.16)', small ? 1 : 1.5);
      const s = g.createLinearGradient(X1, 0, x1, 0); s.addColorStop(0, '#8f9ba7'); s.addColorStop(.25, '#c6ccd2'); s.addColorStop(1, '#a8b2bc'); g.fillStyle = s; g.fillRect(X1, y0, wall, H); for (let y = y0; y < y1; y += small ? 26 : 48) pen.line(g, [[X1, y], [x1, y]], 'rgba(255,255,255,.5)', 1.5);
      const a = clamp(t / 1.5, 0, 1), D0 = [x0 + (small ? 30 : 80), y0 + H * .27], T0 = [x0 + (small ? 34 : 90), y0 + H * .78];
      if (a < 1) { const e = a * a; nuc(g, mix(D0[0], cx, e), mix(D0[1], cy, e), r, 'D', t); nuc(g, mix(T0[0], cx, e), mix(T0[1], cy, e), r, 'T', -t); }
      else { const u = t - 1.5; if (u < .7) flash(g, cx, cy, (small ? 40 : 84) * min(1, u / .12), 1 - u / .7); const n = min(1, u * .85), nx = mix(cx + r * 2, X1 + wall * .5, n), ny = mix(cy, cy - H * .16, n); pen.line(g, [[cx, cy], [nx, ny]], 'rgba(92,106,120,.45)', small ? 2 : 4, [7, 6]); const R = H * .135, b = u * 1.15, hx = cx - R * sin(b), hy = cy + R * (1 - cos(b)) * 1, P = []; for (let q = 0; q <= 40; q++) { const v = b * q / 40; P.push([cx - R * sin(v), cy + R * (1 - cos(v))]); } pen.line(g, P, 'rgba(217,67,47,.4)', small ? 2 : 4, [7, 6]); nuc(g, nx, ny, r, 'n'); if (n >= 1) glow(g, X1 + wall * .5, ny, wall * .9, '255,150,50', .75); nuc(g, hx, hy, r, 'He', u); }
    });
    pen.text(g, '벽', X1 + wall / 2, y1 - (small ? 13 : 26), fs, {halo: 0, w: 600, c: '#3f4a55'});
    if (t < 1.5) { pen.text(g, '중수소', x0 + (small ? 34 : 84), y0 + H * .27 - r * (small ? 2.5 : 2.6), px, {w: 600}); pen.text(g, '삼중수소', x0 + (small ? 38 : 92), y0 + H * .78 + r * (small ? 3 : 2.9), px, {w: 600}); }
    else { pen.chip(g, small ? '중성자 14.1 MeV' : '중성자 14.1 MeV: 곧장 벽으로 나가요', X1 - (small ? 4 : 14), y0 + (small ? 16 : 32), px, {al: 'right', c: '#4a5865'}); pen.chip(g, small ? '헬륨 3.5 MeV' : '헬륨 3.5 MeV: 자기장에 남아 플라스마를 데워요', x0 + (small ? 6 : 16), y1 - (small ? 15 : 30), px, {al: 'left', c: HOT}); }
  };

  /* ── 2-3. 온도와 반응 ── */
  const PAIRS = (() => { const d = dice(5); return Array.from({length: 12}, (_, i) => ({a: d() * PI, p: d(), u: d(), i})); })();
  const collide = (g, w, h, m) => {
    const {small, fs, s} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, gap = small ? 6 : 16, wa = W * (small ? .56 : .6), wb = W - wa - gap, px = small ? 13 : 16, col = small ? 3 : 4, row = small ? 3 : 3, n = col * row, v = sqrt(s.T), t = still ? 0 : m.t, r = small ? 4 : 7; card(g, x0, y0, wa, H, '#fdf3f9');
    /* 칸마다 이온 한 쌍이 마주 달린다. 느리면 밀려 되돌아가고, 빠를수록 합치는 쌍이 많다. 비율은 줄여 그린 것 */
    const top = y0 + (small ? 28 : 52), ch = (H - (small ? 32 : 62)) / row, cw = wa / col, hit = clamp(round(M.rate(s.T) / M.rate(2) * 9), s.T >= .45 ? (s.T < .9 ? 0 : 1) : 0, 11);
    pen.text(g, small ? '마주 달리는 이온' : '마주 달리는 이온 (빠르기는 비율대로)', x0 + wa / 2, y0 + (small ? 15 : 28), px, {halo: 0, w: 600});
    for (let i = 0; i < n; i++) { const o = PAIRS[i], X = x0 + cw * (i % col + .5), Y = top + ch * (floor(i / col) + .5), half = min(cw, ch) * .46, k = still ? .52 : (t * v * .55 + o.p) % 1, yes = (i * 5 + 2) % n < hit, ux = cos(o.a), uy = sin(o.a) * .8, gapN = half * clamp(.62 - .2 * v, .24, .6); let d; if (k < .5) d = mix(half, yes ? 0 : gapN, k * 2); else d = yes ? null : mix(gapN, half, (k - .5) * 2);
      if (d != null) { nuc(g, X - ux * d, Y - uy * d, r, 'D', o.a); nuc(g, X + ux * d, Y + uy * d, r, 'T', -o.a); } else { const u = (k - .5) * 2; flash(g, X, Y, min(half * .62, r * 4), clamp(1.15 - u, 0, 1)); } }
    const X = x0 + wa + gap, V = [.5, 1, 2], hi = M.fusion(2) * 1.12, by = y1 - (small ? 40 : 78), th = by - y0 - (small ? 44 : 84), bw = wb / 3; card(g, X, y0, wb, H); pen.text(g, small ? '융합으로 나오는 열' : '1 m³에서 나오는 열', X + wb / 2, y0 + (small ? 15 : 28), px, {halo: 0, w: 600, c: WINT}); pen.line(g, [[X + 8, by], [X + wb - 8, by]], '#8b98a5', 1.5);
    V.forEach((T, i) => { const on = abs(s.T - T) < .06, past = s.T >= T - .06, cx = X + bw * (i + .5), bh = th * M.fusion(T) / hi; if (past) { pen.box(g, cx - bw * .3, by - bh, bw * .6, bh, 4, on ? WIN : 'rgba(224,122,31,.4)'); pen.text(g, num(M.fusion(T), 2), cx, by - bh - (small ? 9 : 14), px, {halo: 0, w: 600, c: WINT}); } else pen.text(g, '?', cx, by - (small ? 14 : 26), fs + 4, {halo: 0, c: '#a7b1bb', w: 700}); pen.text(g, `${trim(T, 1)}`, cx, by + (small ? 12 : 22), px, {halo: 0, w: on ? 600 : 500, c: on ? HOT : C.soft}); }); pen.text(g, '억 도', X + wb / 2, by + (small ? 28 : 48), px, {halo: 0, c: C.soft});
  };

  /* ── 2-4. 새는 열을 물통으로 ── */
  const tank = (g, m, x, y, W, H, tau, T) => {
    const {small} = m, t = still ? .4 : m.t, tw = W * .5, tx = x + W * .2, top = y + H * .3, bot = y + H * .78, th = bot - top, lev = mix(bot, top, .74), out = M.leak(T, tau), q = clamp(sqrt(out / 6.5), .1, 1), k = (small ? 14 : 28) * q; 
    /* 수도꼭지와 떨어지는 물 */
    pen.box(g, tx + tw * .12, y + H * .1, tw * .46, small ? 9 : 17, 3, '#8a96a2'); pen.box(g, tx + tw * .46, y + H * .1, small ? 14 : 26, small ? 16 : 30, 3, '#74818e'); const fx = tx + tw * .46 + (small ? 7 : 13); pen.box(g, fx - k / 2, y + H * .1 + (small ? 16 : 30), k, lev - y - H * .1 - (small ? 16 : 30), 1, 'rgba(230,110,50,.8)');
    pen.box(g, tx, lev, tw, bot - lev, 2, 'rgba(230,110,50,.55)'); if (!still) for (let i = 0; i < 3; i++) pen.line(g, [[tx + 4, lev + 3 + i * 3], [tx + tw - 4, lev + 3 + i * 3 + sin(t * 4 + i) * 1.5]], 'rgba(255,255,255,.25)', 1); pen.line(g, [[tx, top - 6], [tx, bot], [tx + tw, bot], [tx + tw, top - 6]], '#5d6b79', small ? 3 : 5);
    /* 옆 구멍에서 새는 물 */
    const hy = bot - k / 2 - (small ? 5 : 9); pen.box(g, tx + tw - 3, hy - k / 2, small ? 6 : 10, k, 1, '#f2a36f'); const P = [], Q = [], L = W * .13, dy = y + H * .9 - hy; for (let i = 0; i <= 16; i++) { const u = i / 16; P.push([tx + tw + 4 + L * u + k * .35 * u, hy - k / 2 + dy * u * u * .96]); Q.unshift([tx + tw + 4 + L * u - k * .35 * u, hy + k / 2 + dy * u * u * .96]); } pen.area(g, [...P, ...Q], 'rgba(230,110,50,.72)'); if (!still) for (let i = 0; i < 4; i++) { const u = (t * 1.3 + i / 4) % 1; pen.dot(g, tx + tw + 4 + L * u, hy + dy * u * u * .96, small ? 1.2 : 2.2, 'rgba(255,255,255,.75)'); }
    return {tx, tw, top, bot, lev, hy, out};
  };
  const leaky = (g, w, h, m) => {
    const {small, fs, s} = m, {x0, x1, y0, y1} = area(m), gap = small ? 6 : 16, W = (x1 - x0 - gap) / 2, H = y1 - y0, px = small ? 13 : 16;
    [[.1, '가두는 시간 0.1초', HOT], [1, '가두는 시간 1초', FREE]].forEach(([tau, name, c], i) => { const x = x0 + (W + gap) * i; card(g, x, y0, W, H); const o = tank(g, m, x, y0 + (small ? 4 : 10), W, H - (small ? 18 : 40), tau, 1); pen.text(g, small ? name : name, x + W / 2, y0 + (small ? 14 : 28), small ? 13 : fs, {halo: 0, w: 600, c}); pen.text(g, small ? '1억 도' : '물 높이: 1억 도', o.tx + o.tw * .5, (o.lev + o.bot) / 2, small ? 13 : 16, {halo: 0, w: 600, c: '#7a2a10'}); pen.text(g, `1 m³에서 ${num(o.out, 1)} MW가 새요`, x + W / 2, y1 - (small ? 12 : 26), small ? 13 : 17, {halo: 0, w: 600, c: LOSE}); });
  };

  /* ── 2-5. 로슨 조건 ── */
  const YEAR = {'T-3': '1969', PLT: '1976', KSTAR: '2014', JET: '1997', ITER: '목표'};
  const lawson = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, l = small ? 40 : 74, bx = x0 + l, bw = W - l - (small ? 12 : 34), top = y0 + (small ? 30 : 56), by = y1 - (small ? 32 : 58), bh = by - top, px = small ? 13 : 15, lo = 15.6, hi = 23.2, a = -1.6, b = .85, X = T => bx + bw * (log10(T) - a) / (b - a), Y = v => by - bh * (log10(v) - lo) / (hi - lo), kT = k => k / M.kev(1), u = still ? 9 : m.t * 1.6; card(g, x0, y0, W, H);
    pen.box(g, bx, top, bw, bh, 4, '#faf8fd'); const E = []; for (let q = 0; q <= 60; q++) { const T = 10 ** mix(-.35, b, q / 60), v = M.triple(T, Infinity); if (v < 10 ** hi) E.push([X(T), Y(v)]); } pen.area(g, [[E[0][0], top], ...E, [E[E.length - 1][0], top]], 'rgba(255,170,60,.3)');
    for (const v of [16, 18, 20, 22]) { pen.line(g, [[bx, Y(10 ** v)], [bx + bw, Y(10 ** v)]], '#e6e1ee', 1); const e = bx - (small ? 3 : 9), q = small ? 10 : 11; pen.text(g, `${v}`, e, Y(10 ** v) - px * .32, q, {al: 'right', halo: 0, c: C.soft}); pen.text(g, '10', e - pen.wide(g, `${v}`, q) - 1, Y(10 ** v) + 1, px, {al: 'right', halo: 0, c: C.soft}); } for (const [T, n] of [[.1, '1천만'], [1, '1억'], [5, '5억']]) { pen.line(g, [[X(T), top], [X(T), by]], '#e6e1ee', 1); pen.text(g, `${n} 도`, X(T), by + (small ? 13 : 20), px, {halo: 0, c: C.soft}); }
    const O = []; for (let q = 0; q <= 60; q++) { const T = 10 ** mix(-.6, b, q / 60), v = M.triple(T, 1); if (v < 10 ** hi) O.push([X(T), Y(v)]); } pen.line(g, O, FREE, small ? 2 : 3, [6, 5]); pen.line(g, E, WIN, small ? 3 : 4.5); pen.line(g, [[bx, top], [bx, by], [bx + bw, by]], '#8b98a5', 1.6);
    pen.text(g, small ? '밀도 × 온도 × 시간' : '밀도 × 온도 × 가두는 시간 (keV·초/m³)', x0 + (small ? 8 : 18), y0 + (small ? 14 : 28), small ? 13 : 16, {al: 'left', halo: 0, w: 600}); pen.text(g, small ? '저절로 타는 곳' : '밖에서 데우지 않아도 타는 곳', bx + bw - (small ? 4 : 12), top + (small ? 9 : 15), px, {al: 'right', halo: 0, w: 600, c: WINT}); pen.text(g, small ? '넣은 만큼' : '넣은 만큼 얻는 선', O[8][0] - (small ? 6 : 18), O[8][1], px, {al: 'right', w: 600, c: FREE});
    const P = M.SPOT.map(([n, , k, v]) => [n, X(kT(k)), Y(v)]); M.SPOT.forEach(([n], i) => { if (u < i * .8 || (small && n === 'PLT')) return; const [, x, y] = P[i], plan = n === 'ITER', c = n === 'KSTAR' ? '#d84a97' : plan ? '#fff' : KEEP; if (plan) { pen.dot(g, x, y, small ? 6 : 9, WINT); pen.dot(g, x, y, small ? 3.6 : 5.6, '#fff'); } else pen.dot(g, x, y, small ? 5 : 8, c); const L = n === 'ITER' || n === 'JET'; pen.text(g, `${n} ${YEAR[n]}`, x + (L ? -1 : 1) * (small ? 9 : 15), y + (n === 'JET' ? (small ? 14 : 18) : 0), px, {al: L ? 'right' : 'left', halo: 4, w: 600, c: n === 'KSTAR' ? '#a4307a' : plan ? WINT : C.ink}); });
  };

  /* ── 2-6. 크기 ── */
  const sizes = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, px = small ? 13 : 16, foot = small ? 54 : 92, k = min((H - foot - (small ? 18 : 40)) / (2 * 2 * 1.85 * 1.12), (W - (small ? 34 : 120)) / 9.6), by = y1 - foot; card(g, x0, y0, W, H); pen.line(g, [[x0 + 10, by], [x1 - 10, by]], '#c3bccf', 1.5);
    const gap = (W - 9.6 * k) / 4; let x = x0 + gap * .8; pen.ball(g, x + k * .3, by - k * 1.52, k * .19, '#6b7886'); pen.line(g, [[x + k * .3, by - k * 1.25], [x + k * .3, by - k * .75]], '#6b7886', k * .3); pen.line(g, [[x + k * .22, by - k * .8], [x + k * .2, by]], '#6b7886', k * .13); pen.line(g, [[x + k * .38, by - k * .8], [x + k * .4, by]], '#6b7886', k * .13); pen.text(g, small ? '사람' : '사람 1.7 m', x + k * .3, by + (small ? 14 : 24), px, {halo: 0, c: C.soft}); x += k * .8 + gap;
    M.DEV.forEach((d, i) => { const cx = x + d.a * 1.12 * k, cy = by - d.a * d.k * k * 1.1; pen.area(g, dee(cx, cy, d.a * k * 1.14, d.k * .97, .4), '#9aa6b2'); pen.area(g, dee(cx, cy, d.a * k * 1.06, d.k * .97, .4), '#2c3240'); plasma(g, cx, cy, d.a * k, d.k, .92, m.t + i); pen.text(g, d.n, cx, by + (small ? 14 : 24), px + (small ? 0 : 2), {halo: 0, w: 600, c: i === 0 ? '#a4307a' : C.ink}); pen.text(g, `${trim(d.tau, 1)}초`, cx, by + (small ? 30 : 48), px, {halo: 0, w: 600, c: FREE}); if (!small || d.Q) pen.text(g, d.Q === 10 ? (small ? '목표 10배' : '이득 10배가 목표') : d.Q ? (small ? '0.67배' : '이득 0.67배 (1997년)') : '중수소로 연구', cx, by + (small ? 45 : 72), small ? 13 : 15, {halo: 0, c: d.Q ? WINT : C.soft, w: 600}); x += d.a * 2.24 * k + gap; });
    pen.text(g, small ? '도넛을 자른 면' : '도넛을 세로로 자른 플라스마의 크기', x0 + (small ? 8 : 20), y0 + (small ? 14 : 28), px, {al: 'left', halo: 0, w: 600}); pen.text(g, small ? '시간' : '가두는 시간', x0 + (small ? 6 : 20), by + (small ? 30 : 48), small ? 13 : 15, {al: 'left', halo: 0, c: FREE, w: 600});
  };

  /* ── 2-7. 바꿔 보기: 온도와 가두는 시간의 지도 ── */
  const mgeo = m => { const {small} = m, a = area(m), W = a.x1 - a.x0, H = a.y1 - a.y0, gap = small ? 6 : 16, wa = W * (small ? .4 : .44), l = small ? 36 : 62; return {...a, W, H, gap, wa, mx: a.x0 + wa + gap, mw: W - wa - gap, px0: a.x0 + wa + gap + l, px1: a.x1 - (small ? 14 : 28), py0: a.y0 + (small ? 33 : 54), py1: a.y1 - (small ? 38 : 56)}; };
  const LAND = (() => { let c = null; return () => { if (c) return c; const n = 210, k = 180; c = document.createElement('canvas'); c.width = n; c.height = k; const q = c.getContext('2d'); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const T = mix(.5, 4, (i + .5) / n), t = M.tau(9 * (1 - (j + .5) / k)), Q = M.gain(T, t); q.fillStyle = Q >= M.TOP ? '#ffc46b' : Q >= 10 ? '#ffe0ab' : Q >= 1 ? '#d9efdf' : '#e8ebf5'; q.fillRect(i, j, 1, 1); } return c; }; })();
  const reactor = (g, m, x, y, W, H) => {
    const {small, s} = m, F = M.fusion(s.T), L = M.leak(s.T, M.tau(s.t)), Q = M.gain(s.T, M.tau(s.t)), add = max(0, L - F / 5), cx = x + W / 2, cy = y + H * .43, S = min(W * .34, H * .36), px = small ? 13 : 16, th = v => clamp((small ? 5 : 9) * sqrt(v) * 1.25, small ? 1.5 : 2.5, small ? 14 : 30); card(g, x, y, W, H, '#f1eff7'); tokamak(g, cx, cy, S, {t: m.t, L: clamp(.35 + .22 * s.T, 0, 1)});
    const bx = x + W * .5, rows = [['넣을 열', add, HOT], ['융합 열', F, WINT]], hi = max(add, F, 1e-9), top = y + H * (small ? .74 : .76), rh = small ? 20 : 36, l = small ? 50 : 86; rows.forEach(([n, v, c], i) => { const Y = top + rh * i; pen.text(g, n, x + (small ? 6 : 18), Y, px, {al: 'left', halo: 0, w: 600, c}); const bw = (W - l - (small ? 48 : 96)) * v / hi; pen.box(g, x + l + (small ? 4 : 14), Y - rh * .28, max(1.5, bw), rh * .56, 3, i ? WIN : HOT); pen.text(g, v < .005 ? '0' : sig(v), x + l + (small ? 8 : 22) + bw, Y, px, {al: 'left', halo: 0, w: 600, c}); });
    pen.chip(g, Q >= M.TOP ? '저절로 타요' : Q >= 1 ? '넣은 열보다 많아요' : '넣은 열보다 적어요', cx, y + (small ? 15 : 28), small ? 13 : m.fs, {c: Q >= M.TOP ? WINT : Q >= 1 ? FREE : C.soft, W: x + W});
  };
  const free2 = (g, w, h, m) => {
    const {small, fs, s, b, ui} = m, G = mgeo(m), px = small ? 13 : 15, X = T => mix(G.px0, G.px1, (T - .5) / 3.5), Y = i => mix(G.py1, G.py0, i / 9); reactor(g, m, G.x0, G.y0, G.wa, G.H); card(g, G.mx, G.y0, G.mw, G.H);
    g.save(); g.imageSmoothingEnabled = true; g.drawImage(LAND(), G.px0, G.py0, G.px1 - G.px0, G.py1 - G.py0); g.restore(); pen.line(g, [[G.px0, G.py0], [G.px0, G.py1], [G.px1, G.py1]], '#8b98a5', 1.6); [0, 3, 6, 9].forEach(i => { pen.text(g, `${trim(M.STEP[i], 2)}초`, G.px0 - (small ? 4 : 10), Y(i), px, {al: 'right', halo: 0, c: C.soft}); }); [1, 2, 3, 4].forEach(T => pen.text(g, `${T}`, X(T), G.py1 + (small ? 11 : 18), px, {halo: 0, c: C.soft}));
    pen.text(g, '가두는 시간', G.mx + (small ? 6 : 16), G.y0 + (small ? 13 : 26), px, {al: 'left', halo: 0, w: 600, c: FLD}); pen.text(g, '온도(억 도)', G.px1, G.y1 - (small ? 9 : 17), px, {al: 'right', halo: 0, w: 600, c: HOT}); 
    const xb = X(s.T), yb = Y(s.t), e = G.px1 - (small ? 4 : 12); if (!ui.hide) [[small ? '저절로 탐' : '저절로 타는 곳', small ? 8 : 8.2, WINT], [small ? '1배 넘음' : '1배보다 커요', 5.42, FREE], [small ? '1배 안 됨' : '1배가 안 돼요', 2.2, C.soft]].forEach(([n, i, c]) => { if (xb < e - pen.wide(g, n, px) - (small ? 14 : 20) || abs(yb - Y(i)) > (small ? 17 : 24)) pen.text(g, n, e, Y(i), px, {al: 'right', halo: 0, w: 600, c}); });
    pen.line(g, [[G.px0, yb], [xb, yb], [xb, G.py1]], 'rgba(60,45,95,.45)', 1.4, [4, 4]); if (ui.ghost && (abs(b.T - s.T) > .01 || abs(b.t - s.t) > .01)) pen.dot(g, X(b.T), Y(b.t), small ? 4 : 6, '#9aa5b0');
    return [xb, yb];
  };
  /* 문제: 17.6 MeV 를 나누기 */
  const split = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, cx = x0 + W * .32, cy = y0 + H * .36, r = small ? 10 : 20, px = small ? 13 : 16, u = still ? .7 : clamp(m.t % 3.4 / 2.4, 0, 1), l = W * .8, bx = x0 + W * .1, by = y0 + H * .74, bh = small ? 26 : 46; card(g, x0, y0, W, H); if (u < .16) flash(g, cx, cy, small ? 30 : 60, 1 - u / .16); const vx = W * .11; nuc(g, cx - vx * u - r * 2, cy, r, 'He'); nuc(g, cx + vx * 4 * u + r * 2, cy, r, 'n'); pen.arrow(g, cx - vx * u - r * 4, cy, cx - vx * u - r * 4 - (small ? 12 : 24), cy, VEL, small ? 3 : 6); pen.arrow(g, cx + vx * 4 * u + r * 3.4, cy, cx + vx * 4 * u + r * 3.4 + (small ? 48 : 96), cy, VEL, small ? 3 : 6); pen.text(g, '헬륨', cx - vx * u - r * 2, cy - r * 3 - (small ? 6 : 10), px, {halo: 0, w: 600}); pen.text(g, '중성자', cx + vx * 4 * u + r * 2.4, cy - r * 3 - (small ? 6 : 10), px, {halo: 0, w: 600});
    for (let i = 0; i < 5; i++) { pen.box(g, bx + l / 5 * i + 1.5, by, l / 5 - 3, bh, 4, i ? '#aeb8c2' : ION); } pen.text(g, `17.6 MeV`, x0 + W / 2, by - (small ? 13 : 24), fs, {halo: 0, w: 600, c: WINT}); pen.text(g, open ? '3.5' : '?', bx + l / 10, by + bh / 2, fs, {halo: 0, c: '#fff', w: 700}); pen.text(g, open ? '14.1' : '중성자의 몫', bx + l * .6, by + bh / 2, fs, {halo: 0, c: '#26313c', w: 600});
  };
  /* 문제: 고장이 나면 */
  const trouble = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, L = open ? max(0, exp(-(still ? 2 : m.t) * 1.4)) : .95, px = small ? 13 : 16; card(g, x0, y0, W, H, '#eef0f6'); const cx = x0 + W * .29, cy = y0 + H * (open ? .5 : .54); tokamak(g, cx, cy, min(W * (small ? .175 : .19), H * .5), {t: m.t, L}); if (!open) pen.text(g, '고장!', cx, y0 + (small ? 18 : 34), fs + 2, {halo: 0, w: 700, c: HOT});
    (open ? [['플라스마가 식어 멈춰요', FREE], [small ? '벽은 방사성을 띠어요' : '중성자를 맞은 벽은 방사성을 띠어요', WINT], [small ? '삼중수소도 가둬야 해요' : '삼중수소도 새지 않게 가둬야 해요', WINT]] : [['폭발할까?', C.soft], ['방사성 물질은?', C.soft], ['저절로 멈출까?', C.soft]]).forEach(([t, c], i) => { pen.chip(g, t, small ? x0 + W * .985 : x0 + W * .78, y0 + H * (.24 + .26 * i), px, {al: small ? 'right' : 'center', c, W: x1}); });
  };

  const Fu = s => M.fusion(s.T), Le = s => M.leak(s.T, M.tau(s.t)), Qe = s => M.gain(s.T, M.tau(s.t)), sec = i => `${trim(M.tau(i), M.tau(i) < .1 ? 2 : M.tau(i) < 1 ? 2 : 1)}초`;
  const P2 = {
    k: '불붙이기', nick: '넣은 열보다 많이 얻기', s: {T: 1.5, t: 6}, b: {T: 1.5, t: 6}, act: 't', cols: '1.05fr 1fr 1.1fr',
    n: {
      T: {i: 1, at: [0, 0], n: '플라스마의 온도', u: '억 도', d: 1, min: .5, max: 4, step: .5, x0: 0, c: HOT},
      t: {i: 1, at: [0, 1], n: '가두는 시간', min: 0, max: 9, step: 1, x0: 0, c: FLD, fmt: sec, tag: () => ''},
      F: {at: [1, 0], n: '융합으로 나오는 열', u: 'MW/m³', d: 2, c: WIN, t: WINT, f: Fu, e: () => '1 m³에서 1초마다'},
      L: {at: [1, 1], n: '새는 열', u: 'MW/m³', d: 2, c: LOSE, f: Le, e: () => '밖으로 빠져나가요'},
      Q: {at: [2, .5], n: '에너지 이득', c: GAIN, f: Qe, fmt: v => (v >= M.TOP * .98 ? '저절로 타요' : sig(v)), un: s => (Qe(s) >= M.TOP * .98 ? '' : '배'), tag: () => '', lo: () => 0, hi: () => 20, e: s => { const a = Fu(s), b = Le(s); return Qe(s) >= M.TOP * .98 ? '헬륨이 데우는 열만으로 버텨요' : `${tint(WINT, num(a, 2))} ÷ (${tint(LOSE, num(b, 2))} − ${num(a / 5, 2)})`; }},
    },
    l: [['T', 'F', '뜨거울수록 둘 다 늘어요'], ['T', 'L', ''], ['t', 'L', '길수록 적게'], ['F', 'Q', '얻는 열'], ['L', 'Q', '채워 줄 열']],
    steps: [
      {
        k: '예상', h: '플라스마를 데우던<br>가열 장치를 끄면 어떻게 될까요?', p: '1억 도로 뜨거운 플라스마가 자기장에 갇혀 벽에 닿지 않고 떠 있어요.',
        s: {T: 1, t: 3}, b: {T: 1, t: 3}, show: [], lit: [], fix: 1, ui: {off: 1}, ask: ['계속 뜨겁다', '금방 식어 꺼진다', '점점 더 뜨거워진다'],
        a: {h: '1초도 안 돼<br>식어 꺼져요', show: [], ui: {off: 2}, p: ['띄워 두어도 열은 계속 새요. KSTAR만 한 장치라면 0.1초쯤에 3분의 1로 식어요.', '맞아요. 자기장에 가두어도 열은 새요. KSTAR만 한 장치라면 0.1초쯤에 3분의 1로 식어요.', '핵융합으로 나오는 열이 새는 열보다 많아야 그래요. 아직은 새는 열이 훨씬 많아요.']},
        go: '열은 어디서 나와요?',
      },
      {
        k: '반응', h: '중수소와 삼중수소가 합쳐져<br>헬륨과 중성자가 돼요', p: '헬륨은 전하를 띠어 자기장에 남고, 전하가 없는 중성자는 벽까지 나가 열을 전해요. 삼중수소는 자연에 거의 없어서, 중성자를 벽의 리튬에 맞혀 만들 계획이에요.',
        s: {T: 1.5, t: 6}, show: [], lit: [], fix: 1, ui: {react: 1},
      },
      {
        k: '온도', h: '온도를 2억 도까지 올려 보세요<br>나오는 열이 얼마나 늘까요?', p: '두 핵은 모두 +전하라서 서로 밀어내요. 느리면 닿기 전에 되돌아가요.',
        s: {T: .5, t: 6}, b: {T: .5, t: 6}, act: 'T', show: ['F'], lit: ['T', 'F'], ui: {hot: 1}, need: ({s}) => s.T >= 2,
        a: {h: '온도가 4배 오르니<br>나오는 열이 44배가 돼요', show: ['F'], ui: {hot: 1}, p: '빠를수록 두 핵이 닿을 만큼 가까워져요. 그래서 1억 도가 넘게 데워요. 태양의 중심은 약 1,500만 도지만, 장치에서는 훨씬 빨리 반응시켜야 해요.'},
      },
      {
        k: '새는 열', h: '10배 오래 가두면<br>새는 열이 10분의 1이에요', p: '<b>가두는 시간</b>은 열이 새는 데 걸리는 시간이에요. 물통의 구멍이 작을수록 물을 조금만 부어도 돼요. 플라스마를 켜 둔 시간과는 달라요.',
        s: {T: 1, t: 6}, b: {T: 1, t: 3}, show: ['F', 'L'], lit: ['t', 'L'], fix: 1, ui: {leak: 1},
      },
      {
        k: '로슨', h: '밀도, 온도, 시간을 곱한 값이<br>선을 넘어야 불이 붙어요', p: '셋 가운데 하나만 커서는 모자라고 곱이 커야 해요. 이것을 <b>로슨 조건</b>이라고 해요. 불붙는 선은 1.6억 도쯤에서 가장 낮고, 그때 값이 3 × 10²¹이에요.',
        s: {T: 1.5, t: 6}, b: {T: 1.5, t: 6}, lit: ['T', 't', 'Q'], fix: 1, ui: {law: 1},
      },
      {
        k: '크기', h: '장치가 크면 열이<br>더 오래 갇혀 있어요', p: '열이 벽까지 나가는 길이 길어져서예요. 짓고 있는 ITER는 50 MW를 넣어 500 MW를 얻는 것이 목표예요. 중수소와 삼중수소를 쓰는 운전은 2039년으로 잡혀 있어요(2024년 발표).',
        s: {T: 1.5, t: 6}, b: {T: 1.5, t: 6}, lit: ['t', 'L', 'Q'], fix: 1, ui: {size: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (Qe(s) >= M.TOP * .98 ? '밖에서 데우지 않아도<br>저절로 타요' : `넣은 열의 ${sig(Qe(s))}배를<br>얻어요`), p: '점을 끌어 온도와 가두는 시간을 바꿔 보세요. 밀도는 1 m³에 이온 10²⁰개로 두고, 불순물이 없다고 셈한 값이에요. <b>nTτ > 3 × 10²¹ keV·s/m³</b>',
        s: {T: 1.5, t: 5}, b: {T: 1.5, t: 6}, ui: {map: 1, ghost: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '1.5억 도에서 넣은 열의<br>10배를 넘게 얻어 보세요', p: '필요한 가장 짧은 가두는 시간을 찾아보세요.',
            s: {T: 1.5, t: 4}, b: {T: 1.5, t: 4}, fix: ['T'], ui: {map: 1, hide: 1}, btn: '이만큼요', ok: ({s}) => abs(s.t - 7) < .01,
            yes: '맞았어요.<br>2초면 넘어요', yp: '1초로는 4.1배, 2초면 35배예요. 헬륨이 데우는 열이 커지면서 넣을 열이 빠르게 줄어요.',
            no: ({s}) => (s.t < 7 ? `아직 ${sig(Qe(s))}배예요. 더 오래 가두어 보세요.` : '10배를 훌쩍 넘었어요. 더 짧은 시간으로도 돼요.'),
          },
          {
            h: '17.6 MeV 가운데<br>헬륨이 갖는 에너지는?', p: '헬륨의 질량이 중성자의 4배예요. 반대쪽으로 튀어나올 때 에너지는 가벼운 쪽이 4배 많이 가져요.',
            s: {T: 1.5, t: 6}, b: {T: 1.5, t: 6}, show: [], lit: [], keep: 1, fix: 1, ui: {split: 1}, after: {split: 2}, ask: ['약 3.5 MeV', '약 8.8 MeV', '약 14.1 MeV'], ok: 0,
            yes: '맞았어요.<br>약 3.5 MeV예요', yp: '17.6을 1대 4로 나누면 17.6 ÷ 5, 약 3.5 MeV예요. 이 에너지만 플라스마에 남아 스스로를 데워요.',
            why: ['', '절반씩 나눈 값이에요. 가벼운 쪽이 더 빨리 튀어나가요.', '중성자가 갖는 에너지예요. 무거운 쪽은 느려서 적게 가져요.'],
          },
          {
            h: '밀도가 절반이 되면<br>가두는 시간은 몇 배여야 할까요?', p: '온도는 그대로 두고, 밀도 × 온도 × 시간의 값을 같게 맞추려고 해요.',
            s: {T: 1.5, t: 7}, b: {T: 1.5, t: 7}, show: [], lit: [], keep: 1, fix: 1, ui: {law: 1}, ask: ['절반', '그대로', '2배'], ok: 2,
            yes: '맞았어요.<br>2배여야 해요', yp: '½ × 1 × 2 = 1이에요. 1 m³에 10²⁰개이고 1.7억 도(15 keV)일 때 2초가 필요했다면, 밀도가 절반이면 4초예요.',
            why: ['둘 다 절반이면 곱은 4분의 1로 줄어요.', '밀도만 절반이면 곱도 절반으로 줄어요.', ''],
          },
          {
            h: '핵융합로가 고장 났을 때를<br>바르게 말한 것은?', p: '플라스마의 열은 계속 새고, 반응에는 1억 도가 넘는 온도가 필요해요.',
            s: {T: 1.5, t: 6}, b: {T: 1.5, t: 6}, show: [], lit: [], keep: 1, fix: 1, ui: {bad: 1}, after: {bad: 2}, ask: ['연쇄 반응으로 폭발한다', '방사성 물질이 전혀 없다', '플라스마가 식어 멈춘다'], ok: 2,
            yes: '맞았어요.<br>저절로 멈춰요', yp: '그렇다고 아무 위험이 없는 것은 아니에요. 중성자를 맞은 벽은 방사성을 띠고, 삼중수소도 방사성이라 새지 않게 다뤄야 해요.',
            why: ['반응이 반응을 부르는 방식이 아니에요. 식으면 곧 멈춰요.', '삼중수소는 방사성이고, 중성자를 맞은 벽도 방사성을 띠게 돼요.', ''],
          },
        ],
      },
    ],
    touch(m) { if (!m.ui.map && !m.ui.hot) m.t = 0; },
    knobs(m) { if (!m.ui.map) return []; const G = mgeo(m); return [{id: 'p', x: mix(G.px0, G.px1, (m.s.T - .5) / 3.5), y: mix(G.py1, G.py0, m.s.t / 9), r: 32}]; },
    pull(m, id, x, y) { const G = mgeo(m), t = clamp(round((G.py1 - y) / (G.py1 - G.py0) * 9), 0, 9), T = clamp(round((.5 + (x - G.px0) / (G.px1 - G.px0) * 3.5) * 2) / 2, .5, 4), lock = m.fixed && m.fixed('T'); if (lock || m.ui.hide) m.set({t}, 't'); else m.set({t, T}, abs(T - m.s.T) > .01 ? 'T' : 't'); },
    draw(g, w, h, m) {
      const {ui, small} = m;
      room(g, w, h, m);
      if (ui.off) return quench(g, w, h, m, ui.off > 1);
      if (ui.react) return react(g, w, h, m);
      if (ui.hot) return collide(g, w, h, m);
      if (ui.leak) return leaky(g, w, h, m);
      if (ui.law) return lawson(g, w, h, m);
      if (ui.size) return sizes(g, w, h, m);
      if (ui.split) return split(g, w, h, m, ui.split > 1);
      if (ui.bad) return trouble(g, w, h, m, ui.bad > 1);
      free2(g, w, h, m);
      for (const k of P2.knobs(m)) { const q = small ? 10 : 13; pen.knob(g, k.x, k.y, FLD, ui.hide ? 'y' : 'x', m.hot || m.hold, q); if (!ui.hide) for (const d of [-1, 1]) pen.area(g, [[k.x, k.y + d * q * .56], [k.x - q * .32, k.y + d * q * .16], [k.x + q * .32, k.y + d * q * .16]], FLD); }
    },
  };
  Flow.add('G4-15', {parts: [P1, P2]});
})();
