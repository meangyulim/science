/* G1-09 각운동량 보존: 팔을 오므리는 피겨 선수, 회전 의자에서 뒤집는 자전거 바퀴. 계산은 G1-09-model.js
   사람은 관절의 자리(m)를 입체로 돌려 화면에 옮긴다. x 오른쪽, y 위, z 보는 사람 쪽. 위에서 보아 반시계로 도는 각이 + */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G1_09;
  const {min, max, abs, round, PI, sin, cos, sqrt, hypot, atan2} = Math, RAD = PI / 180;
  const ARM = '#2b7f86', INR = '#7b5a2e', ANG = C.green, SPIN = C.plum, EN = C.orange, ENT = C.orangeT, GREY = '#76838f';
  const SKIN = '#f1c7a1', SKIN2 = '#e3b08a', HAIR = '#4a3324', DRESS = '#c8427b', DRESS2 = '#e58bb0';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const at = (g, x, y, a, z, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(z, z); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w, a0 = 0, a1 = 7) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash([]); g.stroke(); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,70,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 50, 0, x + 40, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 49, h);
    g.fillStyle = s; g.fillRect(x - 50, 0, 90, h);
  };

  /* ══ 입체 ══ */
  /* 보는 자리: (x, y) 는 발밑, z 는 1 m 의 화소, e 는 내려다보는 각, a 는 물체가 돈 각 */
  const eye = (x, y, z, e, a = 0) => {
    const c = cos(a), s = sin(a), ce = cos(e), se = sin(e);
    const V = p => { const X = p[0] * c + p[2] * s, Z = -p[0] * s + p[2] * c; return [x + X * z, y - (p[1] * ce - Z * se) * z, Z * ce + p[1] * se]; };
    V.z = z; V.e = e; V.a = a;
    return V;
  };
  const taper = (g, A, B, ra, rb, c, hi = .2) => {
    const L = hypot(B[0] - A[0], B[1] - A[1]);
    if (L > abs(ra - rb) + .2) {
      const f = atan2(B[1] - A[1], B[0] - A[0]), k = Math.acos(clamp((ra - rb) / L, -1, 1)), P = (O, r, q) => [O[0] + cos(q) * r, O[1] + sin(q) * r];
      pen.area(g, [P(A, ra, f + k), P(B, rb, f + k), P(B, rb, f - k), P(A, ra, f - k)], c);
    }
    pen.dot(g, A[0], A[1], ra, c); pen.dot(g, B[0], B[1], rb, c);
    if (hi) pen.line(g, [[A[0] - ra * .32, A[1] - ra * .3], [B[0] - rb * .32, B[1] - rb * .3]], `rgba(255,255,255,${hi})`, min(ra, rb) * .6);
  };
  const cap = (Q, V, a, b, ra, rb, c, o = 0, hi) => { const A = V(a), B = V(b); Q.push([(A[2] + B[2]) / 2 + o, g => taper(g, A, B, ra * V.z, rb * V.z, c, hi)]); };
  const orb = (Q, V, p, r, c, o = 0, f) => { const A = V(p); Q.push([A[2] + o, g => { pen.dot(g, A[0], A[1], r * V.z, c); if (f) f(g, A); }]); };
  /* 관절: a 와 b 를 길이 l 인 두 마디로 잇고 p 쪽으로 굽힌다 */
  const joint = (a, b, l, p) => {
    const d = b.map((v, i) => v - a[i]), D = hypot(...d), h = sqrt(max(0, l * l - D * D / 4)), u = d.map(v => v / (D || 1)), k = p[0] * u[0] + p[1] * u[1] + p[2] * u[2], q = p.map((v, i) => v - k * u[i]), n = hypot(...q) || 1;
    return a.map((v, i) => v + d[i] / 2 + q[i] / n * h);
  };
  const flush = (g, Q) => { Q.sort((a, b) => a[0] - b[0]); for (const q of Q) q[1](g); };
  /* 바닥에 누운 동그라미의 한 토막 */
  const hoop = (V, r, y, a0, a1, n = 40) => Array.from({length: n + 1}, (_, i) => { const q = a0 + (a1 - a0) * i / n; return V([cos(q) * r, y, -sin(q) * r]); });
  const head = (Q, V, x, y, z, o = {}) => {
    orb(Q, V, [x, y + .03, z - .035], .112, o.hair || HAIR, 0);
    if (o.bun) orb(Q, V, [x, y + .1, z - .13], .052, o.hair || HAIR, 0);
    orb(Q, V, [x, y - .005, z + .022], .098, SKIN, .01, g => {
      for (const q of [-1, 1]) { const E = V([x + q * .038, y + .004, z + .112]), O = V([x + q * .038, y + .004, z + .02]); if (E[2] > O[2] + .02) pen.dot(g, E[0], E[1], max(1, .013 * V.z), '#2c2320'); }
      const m = V([x, y - .045, z + .106]), O = V([x, y - .045, z + .02]);
      if (m[2] > O[2] + .03) pen.line(g, [[m[0] - .02 * V.z, m[1]], [m[0], m[1] + .008 * V.z], [m[0] + .02 * V.z, m[1]]], '#a4504a', max(1, .01 * V.z));
    });
  };

  /* ══ 1. 피겨 선수 ══ */
  const Iof = s => M.inertia(s.r), Lof = s => M.angmom(s.w0), Wof = s => M.omega(s.r, s.w0), Kof = s => M.energy(s.r, s.w0);
  const SLOW = .22;
  const handAt = (r, q) => { const f = 128 * RAD * (1 - q) ** 1.5; return [cos(f) * r, 1.34 - .15 * (1 - q), sin(f) * r]; };
  const skater = (Q, V, r) => {
    const q = clamp((r - .2) / .6, 0, 1);
    /* 디딘 다리와 든 다리 */
    const hip = [-.05, .84, 0], kn = [-.03, .47, .03], an = [0, .1, 0];
    cap(Q, V, hip, kn, .078, .056, '#f3d2b4', -.02); cap(Q, V, kn, an, .054, .036, '#f3d2b4', -.02);
    cap(Q, V, [0, .1, -.05], [0, .06, .09], .042, .034, '#fdfdfd', 0); const bl = [V([0, .012, -.12]), V([0, .012, .13])]; Q.push([-.5, g => pen.line(g, bl, '#8c9aa6', .022 * V.z)]);
    const k2 = [mix(.07, .12, q), mix(.52, .55, q), mix(.1, -.1, q)], a2 = [mix(.02, .1, q), mix(.2, .36, q), mix(.07, -.46, q)];
    cap(Q, V, [.05, .84, 0], k2, .078, .056, SKIN, -.01); cap(Q, V, k2, a2, .054, .036, SKIN, -.01);
    cap(Q, V, [a2[0], a2[1], a2[2] - .03], [a2[0], a2[1] - .05, a2[2] + .08], .042, .034, '#fdfdfd', 0);
    /* 치마 */
    const T = V([0, 1.0, 0]), B = V([0, .74, 0]), rt = .118 * V.z, rb = .3 * V.z, bot = hoop(V, .3, .74, 0, 2 * PI, 36), top = hoop(V, .118, 1.0, 0, 2 * PI, 36);
    Q.push([V([0, .86, 0])[2] + .06, g => {
      pen.area(g, bot, DRESS); pen.area(g, [[T[0] - rt, T[1]], [T[0] + rt, T[1]], [B[0] + rb, B[1]], [B[0] - rb, B[1]]], DRESS);
      for (let i = 0; i < 36; i += 3) if (bot[i][2] > B[2] - .02) pen.line(g, [bot[i], [mix(bot[i][0], top[i][0], .6), mix(bot[i][1], top[i][1], .6)]], 'rgba(255,255,255,.28)', max(.8, .01 * V.z));
      pen.line(g, bot.filter(p => p[2] > B[2] - .01).sort((a, b) => a[0] - b[0]), DRESS2, max(1, .014 * V.z));
    }]);
    cap(Q, V, [0, .97, 0], [0, 1.25, 0], .112, .138, DRESS, .08, .14);
    cap(Q, V, [-.1, 1.3, 0], [.1, 1.3, 0], .062, .062, DRESS, .085, 0);
    cap(Q, V, [0, 1.32, 0], [0, 1.42, 0], .046, .042, SKIN2, .02, 0);
    head(Q, V, 0, 1.51, 0, {bun: 1});
    const H = handAt(r, q), out = [];
    for (const k of [-1, 1]) {
      const h = [H[0] * k, H[1] + (q < .35 ? k * .025 : 0), H[2]], sh = [.155 * k, 1.3, 0], el = joint(sh, h, .33, [k * .6, -.8, -.1]);
      cap(Q, V, sh, el, .046, .038, DRESS2, .02); cap(Q, V, el, h, .038, .027, SKIN, .03); orb(Q, V, h, .036, SKIN, .035);
      out.push(h);
    }
    return out;
  };
  const rink = (g, w, h, m, y) => {
    const {A, small} = m, x0 = A.x0 ? A.x0 - 50 : 0, W = w - x0, z = small ? .5 : 1;
    pen.fade(g, 0, 0, w, y, '#e4e9f5', '#f3f5fb');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 26; i++) { const x = x0 + W * (i + (j % 2) * .5) / 26, Y = y - (66 + j * 30) * z; pen.dot(g, x, Y, 9 * z, ['#e3d9e6', '#d5deee', '#e8e0d6', '#d8e4e2'][(i * 3 + j) % 4]); oval(g, x, Y + 20 * z, 14 * z, 13 * z, ['#d5dcec', '#e3dbe8', '#dbe6e6', '#ebe4da'][(i + j * 2) % 4]); }
    pen.box(g, x0, y - 44 * z, W, 44 * z, 0, '#fbfcfe'); pen.box(g, x0, y - 44 * z, W, 5 * z, 0, '#5f8fc9'); pen.box(g, x0, y - 7 * z, W, 7 * z, 0, '#f0c95a');
    pen.fade(g, 0, y, w, h - y, '#d3e7f3', '#eef7fb');
    for (let i = 0; i < 6; i++) { const X = x0 + W * (i * .19 + .02), Y = y + (h - y) * (.2 + (i * 37 % 60) / 80); pen.line(g, [[X, Y], [X + 90 * z, Y - 6 * z]], 'rgba(255,255,255,.85)', 1.6 * z + .6); }
    veil(g, m, h, '249,250,252');
  };
  const geo = m => {
    const {w, h, A, small, ui} = m, W = w - A.x0, fl = h - (small ? 16 : 46), z = (fl - A.y0 - (small ? 4 : 10)) / 1.78, side = ui.rect || ui.en || ui.sum;
    return {fl, z, x: A.x0 + W * (small ? (side ? .27 : .42) : side ? .29 : .43), e: 13 * RAD, W};
  };
  /* 도는 선수: 발밑의 자국, 손이 그리는 자취 */
  const spin = (g, m, x, y, z, e, r, w0, a, o = {}) => {
    const {small, fs} = m, V = eye(x, y, z, e, a), Q = [], q = clamp((r - .2) / .6, 0, 1), H = handAt(r, q), W = M.omega(r, w0), f0 = atan2(-H[2], H[0]), arc = min(2.6, W * .085);
    const F = eye(x, y, z, e, 0);
    pen.area(g, hoop(F, .3, 0, 0, 2 * PI), 'rgba(90,120,150,.16)');
    for (const R of [.09, .14]) pen.line(g, hoop(F, R, 0, 0, 2 * PI), 'rgba(255,255,255,.9)', small ? 1 : 1.8);
    const hs = skater(Q, V, r);
    if (o.trail !== 0) for (const k of [0, PI]) {
      const p = hoop(F, r, H[1], a + f0 + k - arc, a + f0 + k - .06, 26);
      p.forEach((b, i) => { if (!i) return; Q.push([(b[2] + p[i - 1][2]) / 2 - .02, g => pen.line(g, [p[i - 1], b], `rgba(160,58,148,${.75 * i / 26})`, z * (.008 + .024 * i / 26))]); });
    }
    if (o.ghost) pen.line(g, hoop(F, o.ghost, 1.34, 0, 2 * PI), 'rgba(110,125,140,.6)', small ? 1.4 : 2, [5, 5]);
    flush(g, Q);
    return {V, F, hs, W, y: H[1]};
  };
  const RPS = v => `1초에 약 ${num(v / 2 / PI, 1)}바퀴`;
  /* 넓이가 그대로인 직사각형: 가로 회전 관성, 세로 빠르기 */
  const rect = (g, m, G, r) => {
    const {w, small, fs, s, A} = m, x0 = A.x0 + G.W * (small ? .52 : .53), x1 = w - (small ? 6 : 34), y0 = A.y0 + (small ? 0 : 8), y1 = G.fl + (small ? 8 : 14), l = small ? 27 : 48, b = small ? 32 : 50;
    card(g, x0, y0, x1 - x0, y1 - y0);
    const X = i => x0 + l + (x1 - x0 - l - (small ? 10 : 24)) * i / 4.3, Y = v => y1 - b - (y1 - y0 - b - (small ? 22 : 40)) * v / 25, I = M.inertia(r), W = M.omega(r, s.w0), L = Lof(s);
    pen.line(g, Array.from({length: 50}, (_, i) => { const k = .96 + 3.3 * i / 49; return [X(k), Y(L / k)]; }), 'rgba(31,127,76,.35)', small ? 1.6 : 2.4, [5, 5]);
    pen.box(g, X(0), Y(W), X(I) - X(0), Y(0) - Y(W), 3, 'rgba(31,127,76,.24)'); g.strokeStyle = ANG; g.lineWidth = small ? 2 : 3; g.setLineDash([]); g.strokeRect(X(0), Y(W), X(I) - X(0), Y(0) - Y(W));
    pen.line(g, [[X(0), y0 + (small ? 16 : 28)], [X(0), Y(0)], [X(4.35), Y(0)]], '#8b97a2', 1.8);
    pen.text(g, small ? '빠르기' : '도는 빠르기 (rad/s)', x0 + (small ? 6 : 14), y0 + (small ? 9 : 17), small ? 13 : 15, {al: 'left', halo: 0, c: SPIN, w: 600});
    pen.text(g, small ? '회전 관성' : '회전 관성 (kg·m²)', x1 - (small ? 6 : 16), y1 - (small ? 9 : 15), small ? 13 : 15, {al: 'right', halo: 0, c: INR, w: 600});
    pen.text(g, trim(W), X(0) - (small ? 4 : 8), Y(W), fs, {al: 'right', halo: 0, c: SPIN, w: 600});
    pen.text(g, trim(I), X(I), Y(0) + (small ? 9 : 14), fs, {halo: 0, c: INR, w: 600});
    const cx = max(X(I / 2), X(0) + (small ? 26 : 40)), cy = (Y(0) + Y(W)) / 2;
    pen.text(g, small ? '24' : '넓이 24', I > 1.9 ? cx : X(I) + (small ? 8 : 14), cy, fs + 2, {al: I > 1.9 ? 'center' : 'left', c: ANG, w: 600});
  };
  /* 회전 운동 에너지 기둥 */
  const bars = (g, m, G, r) => {
    const {w, small, fs, s, A} = m, x0 = A.x0 + G.W * (small ? .52 : .53), x1 = w - (small ? 6 : 34), y0 = A.y0 + (small ? 0 : 8), y1 = G.fl + (small ? 8 : 14), K0 = M.energy(.8, s.w0), K = M.energy(r, s.w0);
    card(g, x0, y0, x1 - x0, y1 - y0);
    const base = y1 - (small ? 26 : 46), k = (base - y0 - (small ? 26 : 56)) / 288, bw = small ? 38 : 82, xa = x0 + (x1 - x0) * .27, xb = x0 + (x1 - x0) * .7;
    pen.line(g, [[x0 + 12, base], [x1 - 12, base]], '#8b97a2', 1.8);
    pen.box(g, xa - bw / 2, base - K0 * k, bw, K0 * k, 3, '#a9b4be');
    if (m.ui.q) { g.strokeStyle = EN; g.lineWidth = 2; g.setLineDash([6, 5]); g.strokeRect(xb - bw / 2, base - K0 * k, bw, K0 * k); g.setLineDash([]); pen.text(g, '?', xb, base - K0 * k / 2, small ? 18 : 28, {halo: 0, c: ENT, w: 600}); }
    else pen.box(g, xb - bw / 2, base - K0 * k, bw, K0 * k, 3, EN);
    if (K > K0 + 1) { pen.box(g, xb - bw / 2, base - K * k, bw, (K - K0) * k - 2, 3, '#f0a868'); if (K - K0 > 60) { pen.text(g, small ? '팔이' : '팔을 당긴 일', xb, base - (K + K0) / 2 * k - (small ? 8 : 12), small ? 13 : 15, {halo: 0, c: '#6d3300', w: 600}); pen.text(g, small ? '한 일' : `${num(K - K0)} J`, xb, base - (K + K0) / 2 * k + (small ? 8 : 12), small ? 13 : 17, {halo: 0, c: '#6d3300', w: 600}); } }
    pen.text(g, `${num(K0)} J`, xa, base - K0 * k - (small ? 10 : 16), fs, {halo: 0, c: C.soft, w: 600}); if (!m.ui.q) pen.text(g, `${num(K)} J`, xb, base - K * k - (small ? 10 : 16), fs + (small ? 0 : 2), {halo: 0, c: ENT, w: 600});
    pen.text(g, small ? '벌림' : '벌렸을 때', xa, base + (small ? 12 : 20), small ? 13 : 15, {halo: 0, c: C.soft}); pen.text(g, small ? '오므림' : '오므렸을 때', xb, base + (small ? 12 : 20), small ? 13 : 15, {halo: 0, c: C.ink, w: 600});
  };
  /* 실에 맨 공: 위에서 본 모습 */
  const tether = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, R = min((h - A.y0) * .43, W * .3), cx = A.x0 + W * (small ? .36 : .36), cy = A.y0 + (h - A.y0) * .5 - (small ? 3 : 0), all = 10, t = still ? 8.6 : (m.t * .85) % all, P = q => { const r = M.rope(q) * R, a = -M.swept(q) - .6; return [cx + cos(a) * r, cy + sin(a) * r]; };
    pen.fade(g, 0, 0, w, h, '#e9eef4', '#f7f8f9'); veil(g, m, h, '249,250,251');
    oval(g, cx, cy + (small ? 3 : 6), R * 1.14, R * 1.14, 'rgba(60,80,100,.12)'); oval(g, cx, cy, R * 1.13, R * 1.13, '#e6d2ae'); ring(g, cx, cy, R * 1.13, '#c9ad7c', small ? 2 : 4);
    for (const q of [1, .5]) { g.beginPath(); g.arc(cx, cy, R * q, 0, 7); g.strokeStyle = 'rgba(120,95,55,.35)'; g.lineWidth = 1.4; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); }
    /* 같은 시간에 쓸고 간 넓이 */
    const fan = (a, b, c) => { const p = [[cx, cy]]; for (let i = 0; i <= 30; i++) p.push(P(a + (b - a) * i / 30)); pen.area(g, p, c); };
    const D = .55;
    if (t > 2) { const e = clamp(t - 2, 0, D); fan(2, 2 + e, 'rgba(31,127,76,.36)'); }
    if (t > 7.4) { const e = clamp(t - 7.4, 0, D); fan(7.4, 7.4 + e, 'rgba(31,127,76,.55)'); }
    if (t > M.T1) pen.line(g, Array.from({length: 90}, (_, i) => P(M.T1 + (min(t, M.T2) - M.T1) * i / 89)), 'rgba(160,58,148,.55)', small ? 2 : 3.4);
    const p = P(t), q = P(t + .004), v = [(q[0] - p[0]) / .004, (q[1] - p[1]) / .004], sp = hypot(...v) / R, pull = t > M.T1 && t < M.T2, u = small ? 26 : 58;
    pen.line(g, [[cx, cy], p], '#7b8894', small ? 1.4 : 2.2);
    pen.dot(g, cx, cy, small ? 4 : 7, '#39434d');
    if (pull) { const d = hypot(cx - p[0], cy - p[1]); pen.arrow(g, p[0], p[1], p[0] + (cx - p[0]) / d * u * .8, p[1] + (cy - p[1]) / d * u * .8, C.red, small ? 4 : 7); }
    pen.arrow(g, p[0], p[1], p[0] + v[0] / R * u, p[1] + v[1] / R * u, SPIN, small ? 4 : 7);
    pen.ball(g, p[0], p[1], small ? 7 : 13, C.blue);
    const x = cx + R * 1.13 + (small ? 10 : 34), x1 = w - (small ? 6 : 34), yy = A.y0 + (small ? 4 : 40);
    if (small) {
      [['거리', `${num(M.rope(t), 2)} m`, ARM], ['속력', `${num(sp, 1)} m/s`, SPIN]].forEach(([n, a, c], i) => { pen.text(g, n, x, yy + 14 + i * 24, 13, {al: 'left', c: C.soft, halo: 0}); pen.text(g, a, x1, yy + 14 + i * 24, 14, {al: 'right', c, w: 600, halo: 0}); });
      pen.text(g, pull ? '당기는 중' : t < M.T1 ? '고르게 돌아요' : '2배 빨라요', x, yy + 68, 13.5, {al: 'left', c: pull ? C.red : C.ink, w: 600});
      pen.text(g, t > 7.95 ? '초록 넓이가' : '', x, yy + 104, 13, {al: 'left', c: ANG, w: 600}); pen.text(g, t > 7.95 ? '서로 같아요' : '', x, yy + 122, 13, {al: 'left', c: ANG, w: 600});
    } else {
      card(g, x, yy, x1 - x, 150);
      [['가운데까지 거리', `${num(M.rope(t), 2)} m`, ARM], ['공의 속력', `${num(sp, 1)} m/s`, SPIN], ['거리 × 속력(옆쪽)', '1 그대로', ANG]].forEach(([n, a, c], i) => { pen.text(g, n, x + 18, yy + 30 + i * 45, 15, {al: 'left', c: C.soft, halo: 0}); pen.text(g, a, x1 - 18, yy + 30 + i * 45, 18, {al: 'right', c, w: 600, halo: 0}); });
      pen.chip(g, pull ? '실을 당기는 중' : t < M.T1 ? '거리 1 m에서 고르게 돌아요' : '절반 거리에서 2배로 빨라졌어요', x, yy + 190, fs, {al: 'left', c: pull ? C.red : C.ink, W: w});
      if (t > 7.95) pen.chip(g, '초록 넓이가 서로 같아요', x, yy + 232, fs, {al: 'left', c: ANG, W: w});
    }
  };
  /* 공중제비를 도는 다이빙 선수. q 0 웅크림, 1 쭉 폄 */
  const diver = (g, x, y, z, a, q) => at(g, x, y, a, z, () => {
    const J = (p, k) => [mix(p[0], k[0], q), mix(p[1], k[1], q)], T = (a, b, ra, rb, c, hi) => taper(g, a, b, ra, rb, c, hi);
    const hip = J([-14, 12], [0, 12]), neck = J([-2, -20], [0, -34]), hd = J([12, -28], [0, -56]), kn = J([18, -6], [1, 48]), an = J([4, 24], [0, 84]), toe = J([13, 30], [0, 96]), el = J([14, -2], [3, -62]), ha = J([14, 12], [1, -92]);
    T(hip, kn, 9.5, 7, SKIN2); T(kn, an, 7, 4.6, SKIN2); T(an, toe, 4.4, 3, SKIN2);
    T(hip, neck, 10.5, 10, SKIN); T(hip, J([-8, 2], [0, 2]), 10.8, 10.8, '#2360c4');
    T(neck, hd, 5, 5, SKIN2, 0); pen.dot(g, hd[0], hd[1], 10, SKIN); g.beginPath(); g.arc(hd[0], hd[1], 10.6, mix(-PI * .95, -PI, q), mix(PI * .12, 0, q)); g.closePath(); g.fillStyle = HAIR; g.fill();
    T(neck, el, 5, 4.4, SKIN); T(el, ha, 4.4, 3.6, SKIN);
  });
  const pool = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, yw = h - (small ? 34 : 84), z = small ? .42 : .92;
    pen.fade(g, 0, 0, w, yw, '#dcecf7', '#f4f9fb'); pen.fade(g, 0, yw, w, h - yw, '#7cc0de', '#4d9cc4'); veil(g, m, h, '249,251,252');
    for (let i = 0; i < 7; i++) pen.line(g, Array.from({length: 13}, (_, k) => [A.x0 + W * (i + k / 12) / 7, yw + 5 + sin(k / 12 * 2 * PI) * (small ? 1.6 : 3)]), 'rgba(255,255,255,.6)', small ? 1.4 : 2.4);
    const bx = A.x0 + W * .1, by = A.y0 + (small ? 40 : 96);
    pen.box(g, A.x0 - 40, by, bx - A.x0 + (small ? 56 : 120), small ? 5 : 10, 3, '#5f8fc9'); pen.box(g, A.x0 - 40, by + (small ? 5 : 10), bx - A.x0 + 10, h, 0, '#c6d1db');
    const T = ui.dive === 2 ? 4.4 : 2.4, t = still ? (ui.dive === 2 ? 3 : 1.1) : m.t % T, x0 = A.x0 + W * (small ? .26 : .27), X = q => x0 + W * .62 * q, Y = q => by - (small ? 16 : 34) - (small ? 34 : 60) * 4 * q * (1 - q) * .6 + (yw - by) * .97 * q * q;
    if (ui.dive !== 2) { const a = still ? .8 : m.t * 5; pen.line(g, Array.from({length: 40}, (_, i) => [X(i / 39 * .8), Y(i / 39 * .8)]), 'rgba(90,110,130,.4)', 1.6, [5, 5]); diver(g, X(.4), Y(.4), z * 1.25, a, 0); return; }
    const q = t / T, o = ease((q - .42) / .14), a = q < .5 ? q * T * 5.6 : .5 * T * 5.6 + (q - .5) * T * 1.54;
    for (const k of [.02, .2, .38, .58, .78]) { const b = k < .5 ? k * T * 5.6 : .5 * T * 5.6 + (k - .5) * T * 1.54; if (k < q - .04) { g.save(); g.globalAlpha = .26; diver(g, X(k * .92), Y(k * .92), z, b, ease((k - .42) / .14)); g.restore(); } }
    diver(g, X(q * .92), Y(q * .92), z * 1.1, a, o);
    pen.chip(g, o < .5 ? '웅크리면 빨리' : '펴면 천천히', w - (small ? 8 : 40), A.y0 + (small ? 16 : 26), fs, {al: 'right', c: SPIN, W: w});
  };
  /* 오그라드는 별 */
  const star = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, cy = A.y0 + (h - A.y0) * .5, k = small ? .5 : 1, R = min(150 * k, (h - A.y0) * .38), x1 = A.x0 + W * .3, x2 = A.x0 + W * .76;
    pen.box(g, A.x0 + (small ? 6 : 10), A.y0 + (small ? 0 : 6), W - (small ? 12 : 44), h - A.y0 - (small ? 8 : 26), small ? 10 : 16, '#16203a');
    for (let i = 0; i < 60; i++) pen.dot(g, A.x0 + W * (.03 + .9 * (i * 61 % 97) / 97), A.y0 + (h - A.y0) * (.05 + .85 * (i * 37 % 89) / 89), i % 5 ? .8 : 1.5, 'rgba(255,255,255,.55)');
    const s = g.createRadialGradient(x1, cy, R * .1, x1, cy, R); s.addColorStop(0, '#fff3c4'); s.addColorStop(.6, '#ffb54a'); s.addColorStop(1, '#e8722a'); pen.dot(g, x1, cy, R, s);
    for (const q of [-.5, 0, .5]) { const a = still ? .4 : m.t * .25; g.beginPath(); g.ellipse(x1, cy + q * R, R * sqrt(1 - q * q), R * .16, 0, 0, PI); g.strokeStyle = 'rgba(150,50,10,.28)'; g.lineWidth = 2; g.stroke(); for (let j = 0; j < 4; j++) { const z = a + j * PI / 2 + q; if (sin(z) > 0) oval(g, x1 + cos(z) * R * sqrt(1 - q * q) * .96, cy + q * R + sin(z) * R * .16, 7 * k * sin(z) + 1, 5 * k, 'rgba(150,50,10,.45)'); } }
    pen.arrow(g, x1 + R + 14 * k, cy, x2 - (ui.ans ? 90 : 56) * k, cy, '#8fa3c9', small ? 3 : 5);
    const r = small ? 5 : 9;
    if (ui.ans) { const a = still ? .5 : m.t * 9; for (const q of [0, PI]) { g.save(); g.translate(x2, cy); g.rotate(-.5 + .34 * sin(a)); g.rotate(q); const b = g.createLinearGradient(0, 0, 0, -90 * k); b.addColorStop(0, 'rgba(150,205,255,.85)'); b.addColorStop(1, 'rgba(150,205,255,0)'); pen.area(g, [[-2, 0], [2, 0], [17 * k, -90 * k], [-17 * k, -90 * k]], b); g.restore(); } }
    pen.dot(g, x2, cy, r * 2.2, 'rgba(170,215,255,.28)'); pen.dot(g, x2, cy, r, '#eef7ff');
    pen.text(g, '큰 별의 속', x1, cy + R + (small ? 13 : 24), fs, {halo: 0, c: '#ffd9a0', w: 600}); pen.text(g, small ? '중성자별' : '중성자별 (크게 그렸어요)', x2, cy + (small ? 50 : 104), fs, {halo: 0, c: '#cfe6ff', w: 600});
    if (ui.ans) pen.text(g, '1만 배 빨리', x2, cy - (small ? 58 : 112), fs + 2, {halo: 0, c: '#fff', w: 600});
  };

  const skate = {
    k: '피겨 선수', nick: '피겨 선수', s: {r: .8, w0: 6}, b: {r: .8, w0: 6}, act: 'r', cols: '1.05fr 1.05fr 1.15fr 1.15fr',
    n: {
      r: {i: 1, at: [0, 0], n: '팔을 벌린 거리', u: 'm', d: 1, min: .2, max: .8, step: .1, x0: .2, c: ARM},
      w0: {i: 1, at: [0, 1], n: '팔을 벌렸을 때 빠르기', u: 'rad/s', min: 3, max: 9, step: 1, x0: 0, c: '#46596a'},
      I: {at: [1, 0], n: '회전 관성', u: 'kg·m²', d: 2, fmt: v => trim(v, 2), c: INR, f: Iof, lo: () => 0, e: s => `0.8 + 5 × (${tint(ARM, num(s.r, 1) + ' m')})²`},
      L: {at: [1, 1], n: '각운동량', u: 'kg·m²/s', c: ANG, f: Lof, lo: () => 0, e: s => `벌렸을 때 4 × ${tint('#46596a', num(s.w0))}`},
      w: {at: [2, .5], n: '도는 빠르기', u: 'rad/s', d: 1, fmt: v => trim(v), c: SPIN, f: Wof, lo: () => 0, e: s => `${tint(ANG, num(Lof(s)))} ÷ ${tint(INR, trim(Iof(s), 2))}`},
      K: {at: [3, .5], n: '회전 운동 에너지', u: 'J', c: EN, t: ENT, f: Kof, lo: () => 0, e: s => `½ × ${tint(INR, trim(Iof(s), 2))} × ${tint(SPIN, trim(Wof(s)))}²`},
    },
    l: [['r', 'I', '오므리면 작아요'], ['w0', 'L', '그대로 이어져요'], ['I', 'w', '작을수록 빨라요'], ['L', 'w'], ['w', 'K']],
    steps: [
      {
        k: '예상', h: '돌던 선수가 팔을 오므리면<br>도는 빠르기는 어떻게 될까요?', p: '팔을 벌리고 1초에 한 바퀴쯤 돌고 있어요. 얼음이 미끄러워서 바깥에서 돌리거나 막는 힘은 거의 없어요.',
        show: [], fix: 1, ui: {}, ask: ['느려진다', '그대로다', '빨라진다'],
        a: {h: '4배나<br>빨리 돌아요', show: ['w'], s: {r: .2}, ui: {rps: 1}, p: ['팔을 당기는 데 힘이 드니 느려질 것 같지요. 실제로는 훨씬 빨라져요.', '아무도 돌려 주지 않았으니 그대로일 것 같지요. 그런데 다른 것이 그대로예요.', '맞아요. 아무도 돌려 주지 않았는데 빨라졌어요. 무엇이 달라졌을까요?']},
        go: '왜 빨라질까요?',
      },
      {
        k: '당기기', h: '가운데로 당기면<br>같은 넓이를 쓸며 빨라져요', p: '실에 맨 공을 위에서 본 모습이에요. 실은 가운데로만 당겨서 옆으로 돌려 주지 않아요. 그런데 공이 안으로 휘어 들어가는 길을 따라 끌리니 빨라져요. 행성이 해에 가까울 때 빨라지는 <b>케플러 제2법칙</b>도 같은 까닭이에요.',
        s: {r: .8, w0: 6}, show: [], lit: ['r'], fix: 1, ui: {rope: 1},
      },
      {
        k: '곱', h: '회전 관성과 빠르기를<br>곱하면 그대로예요', p: '팔을 벌리면 4 × 6, 오므리면 1 × 24, 언제나 24예요. 이 곱이 <b>각운동량</b>이에요. 바깥에서 비트는 돌림힘이 없으면 각운동량은 변하지 않아요. <b>L = Iω</b>',
        s: {r: .8, w0: 6}, show: ['I', 'L', 'w'], lit: ['I', 'L', 'w'], fix: 1, ui: {rect: 1, sway: 1},
      },
      {
        k: '에너지', h: '팔을 오므리면 회전 운동<br>에너지는 어떻게 될까요?', p: '각운동량은 24 그대로예요. 회전 관성은 4분의 1, 빠르기는 4배가 돼요.',
        s: {r: .8, w0: 6}, show: ['I', 'L', 'w'], fix: 1, ui: {en: 1, q: 1}, ask: ['그대로다', '줄어든다', '늘어난다'],
        a: {h: '에너지는<br>4배로 늘어요', show: ['I', 'L', 'w', 'K'], s: {r: .2}, ui: {en: 1}, p: ['각운동량이 그대로라고 에너지도 그대로인 것은 아니에요. 빙글 도는 팔을 안으로 끌어당기려면 힘이 들어요. 그 일 216 J이 더해졌어요.', '빠르기는 두 번 곱해지니 회전 관성이 줄어도 에너지는 늘어요. 팔을 끌어당기느라 한 일 216 J이 더해졌어요.', '맞아요. 빙글 도는 팔을 안으로 끌어당기려면 힘이 들어요. 그렇게 한 일 216 J이 더해졌어요.']},
      },
      {
        k: '합치기', h: '0.4 m까지 오므리면<br>15 rad/s로 돌아요', p: '회전 관성이 1.6 kg·m²로 줄어서 24 ÷ 1.6 = 15 rad/s, 1초에 약 2.4바퀴예요. 에너지는 ½ × 1.6 × 15² = 180 J이에요. 점선은 팔을 벌렸을 때 손이 지나던 자리예요.',
        s: {r: .4, w0: 6}, fix: 1, ui: {top: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, b}) => (abs(s.r - b.r) < .01 ? `팔을 벌리면<br>${trim(Wof(s))} rad/s로 천천히 돌아요` : `회전 관성이 ${trim(Iof(s), 2)}가 되어<br>${trim(Wof(s))} rad/s로 돌아요`), p: '선수의 손을 끌어 팔을 오므리고 벌려 보세요. 실제보다 천천히 보여 줘요. <b>I₁ω₁ = I₂ω₂</b>',
        s: {r: .6, w0: 6}, b: {r: .8, w0: 6}, ui: {rect: 1, k: 1, rps: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '16 rad/s로 돌게<br>팔을 맞춰 보세요', p: '팔을 벌렸을 때 5 rad/s로 돌아서 각운동량은 20 kg·m²/s예요. 회전 관성이 얼마여야 할까요? 손을 끌어 맞춰 보세요.',
            s: {r: .8, w0: 5}, b: {r: .8, w0: 5}, show: ['I', 'L'], fix: ['w0'], ui: {k: 1}, btn: '돌아 보기', throw: m => { Object.assign(m.ui, {k: 0, rps: 1}); return 1.8; }, after: {k: 0, rps: 1},
            ok: m => abs(m.s.r - .3) < .01, yes: '맞았어요. 0.3 m예요', yp: '20 ÷ 16 = 1.25 kg·m²여야 해요. 손이 0.3 m 자리에 있으면 0.8 + 5 × 0.3² = 1.25예요.',
            no: m => { Object.assign(m.ui, {k: 1, rps: 0}); return `${trim(Wof(m.s))} rad/s로 돌았어요. 팔을 ${Wof(m.s) < 16 ? '더 오므려' : '조금 벌려'} 보세요.`; },
          },
          {
            h: '돌던 다이빙 선수가<br>몸을 쭉 펴면 어떻게 될까요?', p: '몸을 웅크리고 빙글빙글 돌다가, 물에 들어가기 전에 몸을 쭉 폈어요. 공중에서는 바깥에서 비트는 힘이 없어요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {dive: 1}, after: {dive: 2}, then: m => { m.t = 0; }, ask: ['회전이 멈춘다', '느리게 계속 돈다', '그대로 빨리 돈다'], ok: 1,
            yes: '맞았어요. 느리게 계속 돌아요', yp: '각운동량은 그대로 남아 있어요. 몸을 펴면 회전 관성이 커진 만큼 느려질 뿐, 0이 되지는 않아요. 그래서 선수는 천천히 도는 동안 손끝부터 물에 들어가요.',
            why: ['멈추려면 각운동량이 0이 되어야 해요. 공중에는 그것을 가져갈 물체가 없어요.', '', '질량이 축에서 멀어지면 회전 관성이 커져요. 곱이 그대로면 빠르기는 어떻게 될까요?'],
          },
          {
            h: '별의 속이 지름 100분의 1로<br>오그라들면 몇 배 빨리 돌까요?', p: '큰 별은 죽을 때 속이 오그라들어 중성자별이 돼요. 질량은 그대로이고 바깥에서 비트는 힘은 없다고 봐요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {star: 1}, after: {ans: 1}, ask: ['100배', '1만 배', '그대로'], ok: 1,
            yes: '맞았어요. 1만 배예요', yp: '회전 관성은 지름의 제곱에 비례해서 1만분의 1이 되고, 빠르기는 1만 배가 돼요. 게성운 속의 중성자별은 1초에 약 30바퀴를 돌아요.',
            why: ['지름이 100분의 1이면 회전 관성은 그 제곱만큼 줄어요.', '', '각운동량이 그대로인 거예요. 회전 관성이 줄면 빠르기가 늘어야 곱이 같아요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem.a = m.mem.a || .5; },
    tick(m, e) {
      if (m.ui.sway && !m.tw) { const r = still ? .2 : skate.sway(m); if (abs(r - m.s.r) > 1e-6) { m.s.r = r; m.dirty = true; } }
      const r = m.s.r;
      m.mem.a = (m.mem.a || 0) + M.omega(r, m.s.w0) * SLOW * e;
    },
    sway(m) { const t = m.t % 7.4; return mix(.8, .2, ease((t - 1.2) / 1.4) - ease((t - 5.2) / 1.4)); },
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo(m), {s} = m;
      return [{id: 'r', x: G.x + s.r * G.z, y: G.fl - 1.34 * G.z * cos(G.e), r: 36}];
    },
    pull(m, id, x) { const G = geo(m); m.set({r: clamp(round((x - G.x) / G.z * 10) / 10, .2, .8)}, 'r'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, G = geo(m), a = m.mem.a || .5;
      if (ui.rope) return tether(g, w, h, m);
      if (ui.dive) return pool(g, w, h, m);
      if (ui.star) return star(g, w, h, m);
      if (ui.top) {
        /* 비스듬히 위에서 */
        const y = A.y0 + (h - A.y0) * (small ? .86 : .84), z = (h - A.y0) / (small ? 2.02 : 1.98), x = A.x0 + G.W * (small ? .3 : .33);
        rink(g, w, h, m, A.y0 + (small ? -8 : 20));
        spin(g, m, x, y, z, 48 * RAD, s.r, s.w0, a, {ghost: .8});
        const X = A.x0 + G.W * (small ? .6 : .6), x1 = w - (small ? 6 : 34), R = [['회전 관성', '1.6 kg·m²', INR], ['각운동량', '24 kg·m²/s', ANG], ['도는 빠르기', '15 rad/s', SPIN], ['에너지', '180 J', ENT]], rh = small ? 30 : 62, Y = A.y0 + (small ? 40 : 66);
        card(g, X, Y, x1 - X, rh * 4 + (small ? 8 : 16));
        R.forEach(([n, v, c], i) => { const q = Y + (small ? 4 : 8) + rh * (i + .5); if (i) pen.line(g, [[X + 12, q - rh / 2], [x1 - 12, q - rh / 2]], '#e8edf1', 1.2); if (small) { pen.text(g, n, X + 8, q - 7, 13, {al: 'left', halo: 0, c: C.soft}); pen.text(g, v, x1 - 8, q + 7, 13.5, {al: 'right', halo: 0, c, w: 600}); } else { pen.text(g, n, X + 18, q, 16, {al: 'left', halo: 0, c: C.soft}); pen.text(g, v, x1 - 18, q, 20, {al: 'right', halo: 0, c, w: 600}); } });
        return;
      }
      rink(g, w, h, m, G.fl - (small ? 24 : 52));
      const r = s.r, o = spin(g, m, G.x, G.fl, G.z, G.e, r, s.w0, a);
      if (ui.rps) pen.chip(g, RPS(o.W), small && ui.rect ? G.x : G.x + (ui.rect ? 0 : (small ? 84 : 190)), ui.rect ? A.y0 + (small ? 7 : 12) : A.y0 + (small ? 26 : 60), small ? 13 : fs, {al: ui.rect ? 'center' : 'left', c: SPIN, W: w});
      if (!ui.rect && !ui.en && !small) pen.text(g, '실제보다 천천히 보여 줘요', w - 34, A.y0 + 16, 13, {al: 'right', c: C.soft, w: 400});
      if (ui.rect) rect(g, m, G, r);
      if (ui.en) bars(g, m, G, r);
      for (const k of skate.knobs(m)) { pen.line(g, [[G.x, k.y], [k.x, k.y]], 'rgba(43,127,134,.75)', small ? 1.6 : 2.4, [5, 4]); pen.knob(g, k.x, k.y, ARM, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14); }
    },
  };

  /* ══ 2. 회전 의자와 바퀴 ══ */
  const WHL = C.blue, MAN = C.orange, MANT = C.orangeT, SUM = C.green, TILT = '#8a3a6e';
  const LOOK = .62;   // 처음에 살짝 옆을 보고 앉는다
  const L0 = s => M.wheelL(s.ww), Uz = s => M.upL(s.th, s.ww), Ml = s => M.manL(s.th, s.ww), Om = s => M.chair(s.th, s.ww);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const n = hypot(...v) || 1; return v.map(q => q / n); };
  const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
  /* 입체 바퀴: 가운데 c, 축 n, 반지름 R, 돈 각 f */
  const tyre = (Q, V, c, n, R, f) => {
    const u = unit(cross(n, abs(n[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), v = cross(n, u), P = (a, r) => V(add(add(c, u, cos(a) * r), v, sin(a) * r)), N = 44, A = V(add(c, n, -.2)), B = V(add(c, n, .2)), z = V.z, rim = Array.from({length: N + 1}, (_, i) => P(i / N * 2 * PI, R));
    Q.push([V(c)[2], g => {
      pen.area(g, rim, 'rgba(120,150,180,.16)');
      for (let i = 0; i < 12; i++) pen.line(g, [V(c), P(f + i * PI / 6, R * .94)], 'rgba(120,135,150,.75)', max(1, z * .005));
      pen.line(g, Array.from({length: N + 1}, (_, i) => P(i / N * 2 * PI, R * .91)), '#c8d1d9', max(1, z * .012));
      pen.line(g, rim, '#2d3741', max(3, z * .034));
      for (const q of [0, PI]) pen.line(g, Array.from({length: 7}, (_, i) => P(f + q + i * .07, R)), '#f4c04a', max(2, z * .02));
    }]);
    const T = V(add(c, n, .03)), D = V(add(c, n, -.03));
    Q.push([(T[2] + B[2]) / 2 + .001, g => pen.line(g, [T, B], '#6b7884', max(2.4, z * .026))]);
    Q.push([(D[2] + A[2]) / 2 - .001, g => pen.line(g, [D, A], '#6b7884', max(2.4, z * .026))]);
    return {P, R};
  };
  /* 회전 의자에 앉은 사람. n 은 바퀴 축의 방향 */
  const sitter = (Q, V, n) => {
    const P = '#3d5a80', S = '#e8a13a', S2 = '#f0b65e', c = [0, .97, .47];
    for (const k of [-1, 1]) { const hp = [.09 * k, .6, 0], kn = [.12 * k, .61, .4], an = [.1 * k, .24, .4]; cap(Q, V, hp, kn, .078, .06, P, -.01, .14); cap(Q, V, kn, an, .056, .042, P, 0, .14); cap(Q, V, [an[0], .21, .38], [an[0], .19, .52], .044, .036, '#f6f7f8', .01); }
    cap(Q, V, [0, .62, 0], [0, 1.0, 0], .125, .14, S, 0, .16);
    cap(Q, V, [-.11, 1.05, 0], [.11, 1.05, 0], .07, .07, S, .02, 0);
    cap(Q, V, [0, 1.08, 0], [0, 1.2, .01], .048, .044, SKIN2, .01, 0);
    head(Q, V, 0, 1.3, .01, {hair: '#2f2a2a'});
    for (const k of [1, -1]) {
      const h = add(c, n, .2 * k), sh = [.17 * k, 1.05, 0], el = joint(sh, h, .29, [k * .9, -.7, -.1]);
      cap(Q, V, sh, el, .05, .042, S2, .02); cap(Q, V, el, h, .038, .03, SKIN, .03); orb(Q, V, h, .04, SKIN, .035);
    }
    return c;
  };
  const stool = (g, Q, V, F) => {
    /* 바닥의 다리와 기둥 */
    pen.area(g, hoop(F, .4, 0, 0, 2 * PI), 'rgba(70,85,100,.13)');
    for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5 + .3, p = F([cos(a) * .3, .06, -sin(a) * .3]), c = F([0, .1, 0]); pen.line(g, [c, p], '#55616d', max(3, F.z * .034)); pen.dot(g, p[0], p[1] + F.z * .02, max(2, F.z * .026), '#2d3741'); }
    pen.line(g, [F([0, .1, 0]), F([0, .5, 0])], '#9aa6b1', max(4, F.z * .05));
    Q.push([-9, g => { pen.line(g, hoop(V, .24, .17, 0, 2 * PI), '#8b97a2', max(2, F.z * .018)); }]);
    Q.push([-8, g => { pen.area(g, hoop(V, .2, .47, 0, 2 * PI), '#2f3b47'); pen.area(g, hoop(V, .2, .51, 0, 2 * PI), '#4a5a69'); }]);
  };
  const lab = (g, w, h, m, y) => {
    const {A, small} = m, x0 = A.x0 ? A.x0 - 50 : 0, W = w - x0, z = small ? .5 : 1;
    pen.fade(g, 0, 0, w, y, '#edf1ee', '#f9faf7');
    if (!m.ui.hand && !m.ui.twist) {
      const X = x0 + W * (small ? .02 : .1), Y = small ? 18 : 92;
      pen.box(g, X, Y, 150 * z, 92 * z, 4, '#dfe9e2'); g.strokeStyle = '#c4d2c8'; g.lineWidth = 3 * z; g.setLineDash([]); g.strokeRect(X, Y, 150 * z, 92 * z);
      pen.line(g, [[X + 22 * z, Y + 30 * z], [X + 96 * z, Y + 30 * z]], '#bccbc1', 3 * z); pen.line(g, [[X + 22 * z, Y + 48 * z], [X + 74 * z, Y + 48 * z]], '#bccbc1', 3 * z); ring(g, X + 116 * z, Y + 58 * z, 17 * z, '#bccbc1', 3 * z);
    }
    pen.box(g, 0, y - 12 * z, w, 12 * z, 0, '#dfe4e0');
    pen.fade(g, 0, y, w, h - y, '#d9cdb9', '#ece4d6');
    for (let i = 1; i < 5; i++) { const q = y + (h - y) * (i / 5) ** 1.4; pen.line(g, [[0, q], [w, q]], 'rgba(120,95,60,.12)', 1); }
    veil(g, m, h, '250,250,249');
  };
  const geoW = m => { const {w, h, A, small, ui} = m, W = w - A.x0, side = ui.scale || ui.k || ui.proj, fl = h - (small ? 26 : 62), z0 = (fl - A.y0 - (small ? 2 : 0)) / 1.58, z = small && (side || ui.twist) ? min(z0, W * .265) : z0; return {W, fl, z, x: A.x0 + W * (side ? (small ? .22 : .27) : ui.twist ? (small ? .205 : .25) : .44), e: 20 * RAD}; };
  /* 사람과 의자와 바퀴. th 축을 기울인 각, a 의자가 돈 각, f 바퀴가 돈 각 */
  const seat = (g, m, G, th, a, f, o = {}) => {
    const {small} = m, V = eye(G.x, G.fl, G.z, G.e, a), F = eye(G.x, G.fl, G.z, G.e, 0), n = [sin(th * RAD), cos(th * RAD), 0], Q = [], q = [];
    stool(g, q, V, F); flush(g, q);
    const c = sitter(Q, V, n), T = tyre(Q, V, c, n, .27, f);
    /* 바퀴의 각운동량 화살표: 축을 따라 */
    const l = .21 + .2 + L0(m.s) * .068, P0 = V(add(c, n, .21)), P1 = V(add(c, n, l));
    Q.push([(P0[2] + P1[2]) / 2 + .05, g => pen.arrow(g, P0[0], P0[1], P1[0], P1[1], WHL, small ? 4.5 : 8)]);
    /* 도는 쪽을 알리는 화살표 */
    Q.push([V(c)[2] + .02, g => { const p = Array.from({length: 18}, (_, i) => T.P(-2.2 + 1.5 * i / 17, .33)); pen.line(g, p.slice(0, 16), 'rgba(35,96,196,.7)', small ? 2.4 : 4); pen.arrow(g, p[14][0], p[14][1], p[17][0], p[17][1], C.blue, small ? 2.6 : 4.4); }]);
    flush(g, Q);
    if (o.turn) {
      /* 의자가 도는 쪽: 바닥에 누운 화살표 */
      const r = .5, k = o.turn, p = hoop(F, r, .02, -2.35, -2.35 + min(2.2, .5 + k * .75), 30);
      pen.line(g, p.slice(0, -2), MAN, small ? 3.4 : 6); const A = p[p.length - 5], B = p[p.length - 1]; pen.arrow(g, A[0], A[1], B[0], B[1], MAN, small ? 4 : 7);
    }
    return {V, F, c};
  };
  /* 각운동량을 위아래 화살표로 견주는 판. 위가 + */
  const scale = (g, m, G, L) => {
    const {w, small, A, fs, h} = m, x0 = A.x0 + G.W * (small ? .47 : .53), x1 = w - (small ? 6 : 34), y0 = A.y0 + (small ? 0 : 8), y1 = h - (small ? 8 : 26), max0 = 12, k = (y1 - y0 - (small ? 60 : 132)) / (max0 * 1.5), zero = y0 + (small ? 16 : 48) + max0 * k + (small ? 8 : 10), cw = (x1 - x0) / 3;
    card(g, x0, y0, x1 - x0, y1 - y0);
    pen.line(g, [[x0 + 10, zero], [x1 - 10, zero]], '#8b97a2', 1.8);
    const V = [['바퀴', L.wheel, WHL, WHL], [small ? '사람' : '사람과 의자', L.man, MAN, MANT], ['모두 더하면', L.wheel + L.man, SUM, SUM]];
    V.forEach(([n, v, c, ct], i) => {
      const x = x0 + cw * (i + .5);
      if (i === 2) { pen.box(g, x0 + cw * 2 + 3, y0 + 5, cw - 9, y1 - y0 - 10, 8, 'rgba(31,127,76,.08)'); pen.line(g, [[x0 + cw * 2 + 8, zero], [x1 - 10, zero]], '#8b97a2', 1.8); }
      if (abs(v) > .15) pen.arrow(g, x, zero, x, zero - v * k, c, small ? 6 : 12); else pen.dot(g, x, zero, small ? 3.5 : 6, c);
      pen.text(g, trim(v), x, zero - v * k + (v < -.05 ? 1 : -1) * (small ? 10 : 18), fs + (small ? 1 : 3), {halo: 0, c: ct, w: 600});
      pen.text(g, small && i === 2 ? '합' : n, x, y1 - (small ? 11 : 20), small ? 13 : 16, {halo: 0, c: ct, w: 600});
    });
    if (!small) pen.text(g, '위로 향하는 각운동량 (kg·m²/s)', x0 + 16, y0 + 18, 14, {al: 'left', halo: 0, c: C.soft});
  };
  /* 오른손 주먹: 엄지가 위, 네 손가락이 앞으로 말린 모습. (x, y) 는 주먹의 가운데 */
  const fist = (g, x, y, z, rot) => at(g, x, y, rot, z, () => {
    pen.line(g, [[56, 20], [150, 44]], '#3f78b5', 44); pen.line(g, [[50, 18], [66, 22]], '#dbe8f5', 46);
    pen.box(g, -40, -30, 86, 76, 26, '#e8b88f');
    /* 엄지 */
    pen.line(g, [[24, -14], [2, -34], [0, -74]], '#f1c7a1', 21); pen.box(g, -7, -84, 13, 15, 6, '#fbe2cf');
    /* 손가락: 왼쪽 마디에서 오른쪽으로 말려 들어온다 */
    for (let i = 0; i < 4; i++) { const Y = -20 + i * 18.5, l = [30, 34, 30, 20][i]; pen.line(g, [[-36, Y], [l, Y + 1]], '#d89f73', 19); pen.line(g, [[-36, Y - 1], [l, Y]], '#f1c7a1', 16); pen.box(g, l - 6, Y - 6, 11, 11, 5, '#fbe2cf'); }
  });
  const hands = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0 - (small ? 12 : 44), gap = small ? 6 : 18, cw = (W - gap) / 2, y0 = A.y0 + (small ? 0 : 6), H = h - y0 - (small ? 8 : 24), t = still ? .6 : m.t;
    pen.fade(g, 0, 0, w, h, '#edf1ee', '#f9faf7'); veil(g, m, h, '250,250,249');
    [[1, '위에서 보아 반시계', '각운동량은 위로'], [-1, '위에서 보아 시계', '각운동량은 아래로']].forEach(([k, n, d], i) => {
      const x = A.x0 + (small ? 6 : 12) + i * (cw + gap), cx = x + cw * .5, z = small ? 176 : min(330, H * .86), cy = y0 + H * (i ? .4 : .66), V = eye(cx, cy, z, 24 * RAD, 0), Q = [];
      card(g, x, y0, cw, H);
      const T = tyre(Q, V, [0, 0, 0], [0, 1, 0], .27, t * 2.2 * k);
      flush(g, Q);
      const p = Array.from({length: 22}, (_, j) => T.P(-2.3 + 1.6 * (k > 0 ? j : 21 - j) / 21, .335)), q = p.length;
      pen.line(g, p.slice(0, q - 2), WHL, small ? 2.6 : 5); pen.arrow(g, p[q - 5][0], p[q - 5][1], p[q - 1][0], p[q - 1][1], WHL, small ? 3 : 5.5);
      const L = z * .5, y1 = cy - k * L;
      pen.line(g, [[cx, cy], [cx, cy - k * L * .5]], '#6b7884', small ? 5 : 9);
      pen.arrow(g, cx, cy - k * L * .72, cx, y1 - k * (small ? 4 : 10), WHL, small ? 6 : 11);
      fist(g, cx, cy - k * z * .235, z / 560, i ? PI : 0);
      pen.text(g, n, cx, y0 + (small ? 14 : 26), small ? 13 : 17, {halo: 0, w: 600});
      pen.text(g, d, cx, y0 + H - (small ? 13 : 24), small ? 13 : 17, {halo: 0, c: WHL, w: 600});
    });
  };
  /* 기울인 화살표의 위쪽 몫 */
  const proj = (g, m, G) => {
    const {w, small, A, fs, s, h} = m, x0 = A.x0 + G.W * (small ? .47 : .53), x1 = w - (small ? 6 : 34), y0 = A.y0 + (small ? 0 : 8), y1 = h - (small ? 8 : 26), cx = x0 + (x1 - x0) * .4, cy = (y0 + y1) / 2 + (small ? 0 : 4), R = min((y1 - y0) * .36, (x1 - x0) * .3), th = still ? 60 : [60, 90, 120][Math.floor(m.t / 2.2) % 3], q = still ? 60 : m.mem.p == null ? 60 : m.mem.p, L = L0(s);
    m.mem.p = still ? 60 : mix(q, th, .09);
    const a = m.mem.p, X = cx + sin(a * RAD) * R, Y = cy - cos(a * RAD) * R;
    card(g, x0, y0, x1 - x0, y1 - y0);
    ring(g, cx, cy, R, '#dbe2e8', small ? 1.4 : 2);
    pen.line(g, [[cx, cy - R * 1.16], [cx, cy + R * 1.16]], '#8b97a2', 1.6); pen.line(g, [[cx - R * 1.1, cy], [cx + R * 1.1, cy]], '#dbe2e8', 1.4);
    pen.line(g, [[X, Y], [cx, Y]], '#8b97a2', 1.6, [5, 4]);
    if (abs(cy - Y) > 4) pen.arrow(g, cx, cy, cx, Y, C.plum, small ? 6 : 11); else pen.dot(g, cx, cy, small ? 4 : 7, C.plum);
    pen.arrow(g, cx, cy, X, Y, WHL, small ? 4 : 7);
    const v = L * cos(a * RAD), x = small ? x1 - 8 : x1 - 18;
    pen.text(g, `${num(a)}°`, x, cy - R - (small ? 0 : -6), fs + (small ? 0 : 3), {al: 'right', halo: 0, c: TILT, w: 600});
    pen.text(g, '위쪽 몫', cx - (small ? 7 : 14), (cy + Y) / 2 - (small ? 8 : 11), small ? 13 : 15, {al: 'right', c: C.plum, w: 600}); pen.text(g, trim(v), cx - (small ? 7 : 14), (cy + Y) / 2 + (small ? 8 : 12), fs + 2, {al: 'right', c: C.plum, w: 600});
    if (!small) { pen.text(g, `4 × cos ${num(a)}°`, x, cy - R + 36, 16, {al: 'right', halo: 0, c: C.soft}); }
    return a;
  };
  /* 뒤집는 데 걸린 시간과 돌림힘: 사람이 받은 각운동량이 느는 모습 */
  const twist = (g, m, G) => {
    const {w, small, A, fs, h} = m, x0 = A.x0 + G.W * (small ? .43 : .47), x1 = w - (small ? 6 : 34), y0 = A.y0 + (small ? 0 : 8), y1 = h - (small ? 8 : 26), l = small ? 24 : 58, X = t => x0 + l + (x1 - x0 - l - (small ? 10 : 34)) * t / 2.5, Y = v => y1 - (small ? 24 : 48) - (y1 - y0 - (small ? 56 : 116)) * v / 8, t = still ? 2.4 : min(2.5, (m.t % 5.4) * .8), f = (q, T) => 4 * (1 - cos(PI * clamp(q / T, 0, 1)));
    card(g, x0, y0, x1 - x0, y1 - y0);
    for (const v of [4, 8]) { pen.line(g, [[X(0), Y(v)], [X(2.5), Y(v)]], '#e5eaee', 1.2); pen.text(g, `${v}`, X(0) - (small ? 5 : 10), Y(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
    for (const v of [1, 2]) pen.text(g, `${v}초`, X(v), Y(0) + (small ? 11 : 19), small ? 13 : 15, {halo: 0, c: C.soft});
    pen.text(g, small ? '사람의 각운동량' : '사람과 의자의 각운동량', x0 + (small ? 7 : 16), y0 + (small ? 11 : 22), small ? 13 : 15, {al: 'left', halo: 0, c: MANT, w: 600});
    pen.line(g, [[X(0), Y(8.7)], [X(0), Y(0)], [X(2.55), Y(0)]], '#8b97a2', 1.8);
    for (const [T, c, n] of [[1, C.plum, '8 N·m'], [2, MAN, '4 N·m']]) {
      const p = []; for (let q = 0; q <= t + 1e-6; q += .04) p.push([X(q), Y(f(q, T))]);
      if (t >= T) { pen.line(g, [[X(0), Y(0)], [X(T), Y(8)]], c, small ? 1.4 : 2, [6, 5]); }
      if (p.length > 1) pen.line(g, p, c, small ? 2.8 : 4.6);
      if (t >= T) pen.chip(g, small ? n : `평균 ${n}`, X(T * (T === 1 ? .28 : .84)), Y(T === 1 ? 5.4 : 3.1), small ? 13 : 16, {c: c === MAN ? MANT : c, W: w});
    }
    return t;
  };

  const flip = {
    k: '뒤집기', nick: '바퀴 뒤집기', s: {th: 180, ww: 20}, b: {th: 180, ww: 20}, act: 'th', cols: '1.05fr 1.1fr 1.15fr 1.1fr',
    n: {
      th: {i: 1, at: [0, 0], n: '바퀴를 기울인 각', u: '°', min: 0, max: 180, step: 10, x0: 0, c: TILT},
      ww: {i: 1, at: [0, 1], n: '바퀴가 도는 빠르기', u: 'rad/s', min: 10, max: 30, step: 5, x0: 0, c: '#46596a'},
      U: {at: [1, 0], n: '바퀴의 위쪽 몫', u: 'kg·m²/s', d: 1, fmt: v => trim(v), c: C.plum, f: Uz, lo: s => -L0(s) * 1.1, hi: s => L0(s) * 1.1, e: s => `${tint(WHL, trim(L0(s)))} × cos ${tint(TILT, num(s.th) + '°')}`},
      L: {at: [1, 1], n: '처음의 각운동량', u: 'kg·m²/s', d: 1, fmt: v => trim(v), c: WHL, f: L0, lo: () => 0, e: s => `0.2 kg·m² × ${tint('#46596a', num(s.ww) + ' rad/s')}`},
      P: {at: [2, .5], n: '사람과 의자의 몫', u: 'kg·m²/s', d: 1, fmt: v => trim(v), c: MAN, t: MANT, f: Ml, lo: () => 0, e: s => `${tint(WHL, trim(L0(s)))} − ${Uz(s) < -.04 ? `(${tint(C.plum, trim(Uz(s)))})` : tint(C.plum, trim(Uz(s)))}`},
      o: {at: [3, .5], n: '의자가 도는 빠르기', u: 'rad/s', d: 2, fmt: v => trim(v, 2), c: SPIN, f: Om, lo: () => 0, e: s => `${tint(MANT, trim(Ml(s)))} ÷ 4 kg·m²`},
    },
    l: [['th', 'U', '뒤집으면 아래로'], ['ww', 'U'], ['ww', 'L'], ['U', 'P'], ['L', 'P', '합은 그대로'], ['P', 'o']],
    touch(m) { if (m.ui.wait === 1) m.mem.v = 0; },
    steps: [
      {
        k: '예상', h: '도는 바퀴를 뒤집으면<br>의자에 앉은 사람은요?', p: '잘 도는 의자에 가만히 앉아, 위에서 보아 반시계 방향으로 도는 바퀴를 들고 있어요. 발이 바닥에 닿지 않은 채로 바퀴를 위아래로 뒤집어요.',
        s: {th: 0, ww: 20}, b: {th: 0, ww: 20}, show: [], fix: 1, ui: {}, ask: ['그대로 멈춰 있다', '반시계로 돈다', '시계로 돈다'],
        a: {h: '사람과 의자가<br>반시계로 돌아요', show: [], s: {th: 180}, ui: {go: 1, ar: 1}, p: ['바깥에서 아무도 밀지 않으니 그대로일 것 같지요. 그런데 바퀴가 반대로 돌게 되었어요.', '맞아요. 바퀴가 처음에 돌던 쪽으로 사람이 돌아요. 왜 그럴까요?', '바퀴가 시계 방향이 되었으니 따라 돌 것 같지요. 실제로는 바퀴가 처음에 돌던 쪽으로 돌아요.']},
        go: '왜 돌까요?',
      },
      {
        k: '방향', h: '각운동량에는<br>방향이 있어요', p: '오른손의 네 손가락을 바퀴가 도는 쪽으로 감아쥐면 엄지가 가리키는 쪽이 각운동량의 방향이에요. 바퀴를 뒤집으면 화살표도 거꾸로 서요.',
        s: {th: 0, ww: 20}, b: {th: 0, ww: 20}, show: ['L'], lit: ['ww', 'L'], fix: 1, ui: {hand: 1},
      },
      {
        k: '합', h: '모두 더한 각운동량은<br>언제나 위로 4예요', p: '바퀴를 뒤집으면 바퀴의 몫이 +4에서 −4가 돼요. 의자를 바깥에서 비트는 힘이 없으니 합은 그대로 4여야 해요. 그래서 사람과 의자가 8을 받아요. 8 ÷ 4 = 2 rad/s로 돌아요.',
        s: {th: 180, ww: 20}, b: {th: 180, ww: 20}, fix: 1, ui: {scale: 1, sway: 1, ar: 1},
      },
      {
        k: '돌림힘', h: '빨리 뒤집을수록<br>더 세게 비틀어야 해요', p: '손이 바퀴를 비틀면 바퀴도 손을 거꾸로 비틀어요. 그 돌림힘이 사람의 각운동량을 바꿔요. 8을 2초에 바꾸면 평균 4 N·m, 1초에 바꾸면 8 N·m예요. <b>돌림힘 = 각운동량의 변화 ÷ 걸린 시간</b>',
        s: {th: 180, ww: 20}, b: {th: 180, ww: 20}, lit: ['P'], fix: 1, ui: {twist: 1, ar: 1},
      },
      {
        k: '기울기', h: '비스듬히 기울이면<br>위쪽 몫만 세요', p: '의자는 위아래로 선 축으로만 돌아요. 그래서 화살표의 위쪽 몫만 견줘요. 바퀴를 90°로 세우면 위쪽 몫이 0이라서 사람이 4를 받고, 의자는 1 rad/s로 돌아요.',
        s: {th: 90, ww: 20}, b: {th: 180, ww: 20}, fix: 1, ui: {proj: 1, ar: 1, go: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.th < 1 ? '바퀴를 세워 들면<br>의자는 가만히 있어요' : `${num(s.th)}° 기울이면<br>의자가 ${trim(Om(s), 2)} rad/s로 돌아요`), p: '파란 화살표를 잡고 바퀴를 기울여 보세요. 사람과 의자의 회전 관성은 4 kg·m²로 셈했어요. <b>L = L cos θ + 4Ω</b>',
        s: {th: 60, ww: 20}, b: {th: 180, ww: 20}, ui: {scale: 1, k: 1, ar: 1, go: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '더 빨리 도는 바퀴를 뒤집으면<br>의자의 빠르기는 얼마일까요?', p: '바퀴의 각운동량은 0.2 × 30 = 6 kg·m²/s이고, 사람과 의자의 회전 관성은 4 kg·m²예요. 처음에는 멈춰 있었어요.',
            s: {th: 0, ww: 30}, b: {th: 0, ww: 30}, act: 'ww', show: ['L'], fix: 1, ui: {}, after: {go: 1, ar: 1, scale: 1}, then: m => { m.to({th: 180}, 1100); }, ask: ['1.5 rad/s', '3 rad/s', '6 rad/s'], ok: 1,
            yes: '맞았어요. 3 rad/s예요', yp: '바퀴의 몫이 +6에서 −6이 되니 사람과 의자가 12를 받아요. 12 ÷ 4 = 3 rad/s예요.',
            why: ['6 ÷ 4로 셈한 값이에요. 위로 6이던 바퀴가 아래로 6이 되면 모두 얼마나 바뀐 걸까요?', '', '각운동량을 그대로 적은 값이에요. 회전 관성으로 나눠야 빠르기가 돼요.'],
          },
          {
            h: '뒤집었던 바퀴를 처음처럼<br>세우면 의자는 어떻게 될까요?', p: '바퀴를 뒤집어 의자가 반시계로 2 rad/s로 돌고 있어요. 앉은 채로 바퀴를 다시 처음 모습으로 돌려놓아요.',
            s: {th: 180, ww: 20}, b: {th: 180, ww: 20}, show: [], fix: 1, ui: {go: 1, ar: 1}, after: {scale: 1}, then: m => { m.to({th: 0}, 1300); }, ask: ['다시 멈춘다', '2배로 빨라진다', '그대로 돈다'], ok: 0,
            yes: '맞았어요. 다시 멈춰요', yp: '합은 언제나 위로 4예요. 바퀴가 다시 4를 가지면 사람과 의자의 몫은 0이에요. 우주 정거장도 도는 바퀴를 기울여 몸의 방향을 바꾸거나 붙잡아 둬요.',
            why: ['', '처음과 거꾸로 비틀게 돼요. 바퀴가 다시 위로 4를 가지면 사람에게는 얼마가 남을까요?', '바퀴의 몫이 바뀌면 사람의 몫도 바뀌어야 합이 그대로예요.'],
          },
          {
            h: '의자가 1.5 rad/s로 돌게<br>바퀴를 기울여 보세요', p: '바퀴의 각운동량은 4 kg·m²/s, 사람과 의자의 회전 관성은 4 kg·m²예요. 각을 정하고 확인해 보세요.',
            s: {th: 40, ww: 20}, b: {th: 40, ww: 20}, show: ['L'], fix: ['ww'], ui: {k: 2, wait: 1}, btn: '확인하기', throw: m => { Object.assign(m.ui, {go: 1, ar: 1, k: 0}); return 1.6; }, after: {wait: 0, scale: 1, go: 1, ar: 1, k: 0},
            ok: m => m.s.th === 120, yes: '맞았어요. 120°예요', yp: '의자의 몫은 4 × 1.5 = 6이어야 해요. 바퀴의 위쪽 몫은 4 − 6 = −2, 4 × cos θ가 −2이니 cos θ는 −½이고, 그런 각은 120°예요.',
            no: m => { Object.assign(m.ui, {k: 2, go: 0, ar: 0}); return `${trim(Om(m.s), 2)} rad/s였어요. 바퀴를 ${Om(m.s) < 1.5 ? '더 기울여' : '조금 덜 기울여'} 보세요.`; },
          },
        ],
      },
    ],
    enter(m) { m.mem.a = m.mem.a || LOOK; m.mem.f = m.mem.f || 0; m.mem.p = null; if (!m.ui.go && !m.ui.sway && !m.ui.twist) m.mem.a = LOOK; },
    /* 넘기는 동안의 각: 세우고 있기 → 뒤집기 → 돌기 */
    sway(m) { const t = m.t % 7.2; return 180 * (ease((t - 1.3) / 1.4) - (t > 6.7 ? 1 : 0)); },
    tilt(m) {
      const {ui, s} = m;
      if (ui.twist) return still ? 180 : 180 * clamp((m.t % 5.4) * .8 / 2, 0, 1);
      if (ui.sway) return still ? 180 : flip.sway(m);
      if (ui.proj) return m.mem.p ?? 90;
      return s.th;
    },
    tick(m, e) {
      const {s, ui, mem} = m, th = flip.tilt(m);
      mem.f = (mem.f || 0) + s.ww * .16 * e;
      if (ui.sway && m.t % 7.2 < 1.2 || ui.twist && m.t % 5.4 < .1) mem.a = LOOK;
      /* 손잡이를 가리키거나 잡고 있으면 멈춰 기다린다 */
      if (ui.go || ui.sway || ui.twist) { if (!m.hold && !(ui.k && m.hot === 'th')) mem.a += M.chair(th, s.ww) * .8 * e; } else mem.a = LOOK;
    },
    knobs(m) {
      const k = m.ui.k;
      if (!k) return [];
      const P = flip.point(m, m.s.th);
      return [{id: 'th', x: P[0], y: P[1], r: 42}];
    },
    /* 파란 화살표의 끝보다 조금 바깥 */
    point(m, th) { const G = geoW(m); return eye(G.x, G.fl, G.z, G.e, m.mem.a ?? LOOK)([sin(th * RAD) * (.44 + L0(m.s) * .068), .97 + cos(th * RAD) * (.44 + L0(m.s) * .068), .47]); },
    pull(m, id, x, y) {
      let best = 0, d = 1e9;
      for (let t = 0; t <= 180; t += 10) { const P = flip.point(m, t), q = hypot(P[0] - x, P[1] - y); if (q < d) { d = q; best = t; } }
      m.set({th: best}, 'th');
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, G = geoW(m);
      if (ui.hand) return hands(g, w, h, m);
      lab(g, w, h, m, G.fl - (small ? 20 : 48));
      if (ui.proj) proj(g, m, G);
      if (ui.twist) twist(g, m, G);
      const th = flip.tilt(m), a = ui.proj ? 0 : m.mem.a ?? LOOK, mv = M.manL(th, s.ww);
      seat(g, m, G, th, a, m.mem.f || 0, {turn: ui.ar && mv > .3 ? M.chair(th, s.ww) : 0});
      if (ui.scale) scale(g, m, G, {wheel: M.upL(th, s.ww), man: mv});
      else if (!ui.proj && !ui.twist && ui.ar && mv > .3) pen.chip(g, `의자 ${trim(M.chair(th, s.ww), 2)} rad/s`, G.x + G.z * (small ? .5 : .62), G.fl - (small ? 4 : 6), fs, {al: 'left', c: MANT, W: w});
      else if (!mv && !ui.go) pen.chip(g, small ? '반시계로 도는 바퀴' : '위에서 보아 반시계로 도는 바퀴', G.x + G.z * (small ? .72 : .78), G.fl - G.z * .82, small ? 13 : fs, {al: 'left', c: WHL, W: w});
      if (ui.ar && !small && (ui.scale || ui.proj)) pen.chip(g, `${trim(M.chair(th, s.ww), 2)} rad/s`, G.x, G.fl + 40, 15, {c: MANT, W: w});
      for (const k of flip.knobs(m)) pen.knob(g, k.x, k.y, WHL, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };
  Flow.add('G1-09', {parts: [skate, flip]});
})();
