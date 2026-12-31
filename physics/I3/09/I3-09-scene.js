/* I3-09 상대론적 운동량과 에너지: ① 전자를 전압으로 밀기(베르토치 1964)와 네모의 넓이로 본 운동량 ② 에너지 삼각형 E² = (pc)² + (mc²)².
   전자와 양성자의 크기는 크게 그렸고, 날아가는 시간은 1억 배쯤 느리게 보여 준다. 계산은 I3-09-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.I3_09;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot, atan2} = Math;
  const EN = C.orange, ENT = C.orangeT, GAM = '#8a5a00', VEL = C.blue, MOM = C.plum, REST = C.green, OLD = '#76838f', WALL = '#c23a2b', PHO = '#c98a00', NEG = '#3f7fd6', POS = '#d9432f', ME = M.ME;
  const BG = '252,251,254', ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
  const room = (g, w, h, m, a = '#efeef9', b = '#fcfbfe') => {
    const {A} = m; pen.fade(g, 0, 0, w, h, a, b);
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 10, 0); s.addColorStop(0, `rgba(${BG},1)`); s.addColorStop(1, `rgba(${BG},0)`); g.fillStyle = `rgb(${BG})`; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 80, h); }
  };
  const area = m => { const {A, w, h, small} = m; return {x0: A.x0 + (small ? 8 : 18), x1: w - (small ? 8 : 26), y0: A.y0 + (small ? 2 : 14), y1: h - (small ? 6 : 20)}; };
  const card = (g, x, y, w, h, c = '#fff', r = 12) => { g.save(); g.shadowColor = 'rgba(60,50,110,.14)'; g.shadowBlur = 10; g.shadowOffsetY = 2; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const glow = (g, x, y, r, c, a) => { const s = g.createRadialGradient(x, y, 0, x, y, max(1, r)); s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(1, `rgba(${c},0)`); pen.dot(g, x, y, max(1, r), s); };
  const bit = (g, x, y, r, c, t) => {
    const s = g.createRadialGradient(x - r * .4, y - r * .5, r * .05, x, y, r * 1.05); s.addColorStop(0, 'rgba(255,255,255,.55)'); s.addColorStop(.6, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(0,0,0,.14)'); pen.dot(g, x, y, r, c); pen.dot(g, x, y, r, s);
    const q = r * .5, d = max(1.4, r * .2); pen.line(g, [[x - q, y], [x + q, y]], '#fff', d); if (t === '+') pen.line(g, [[x, y - q], [x, y + q]], '#fff', d);
  };
  const elec = (g, x, y, r) => bit(g, x, y, r, NEG, '−'), posi = (g, x, y, r) => bit(g, x, y, r, POS, '+');
  /* 감마선 광자: 짧은 물결 묶음 */
  const gamma = (g, x, y, a, t, z = 1) => { const p = [], L = 46 * z; for (let i = 0; i <= 50; i++) { const u = (i / 50 - .5) * L, d = sin(u / (6.2 * z) * 2 * PI - t * 14) * 7 * z * Math.exp(-((u / L * 3) ** 2)); p.push([x + cos(a) * u - sin(a) * d, y + sin(a) * u + cos(a) * d]); } pen.line(g, p, 'rgba(255,255,255,.8)', 6 * z); pen.line(g, p, PHO, 2.8 * z); };
  const vc = x => (x > .9999995 ? 'c' : x > .9 ? `${trim(x, x > .99995 ? 6 : x > .995 ? 4 : 3)}c` : x < .02 ? `${trim(x, 4)}c` : `${trim(x, 3)}c`);
  const MeV = (v, d = 2) => `${trim(v, d)} MeV`;

  /* ══ 1. 전자 밀기 ══ */
  /* 1-1. 8.4 m 경주 */
  const dash = (g, w, h, m, ans) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), H = y1 - y0, W = x1 - x0, px = small ? 13 : 16, a = x0 + (small ? 14 : 34), b = x1 - (small ? 30 : 74), D = b - a, S = 3.4 / 32.5, T = (m.t % 5.6) - .5, ns = still ? 27 : clamp(T / S, 0, 40);
    room(g, w, h, m);
    const L = [['빛', 1, PHO, 0], ['0.5 MeV를 준 전자', M.beta(.5), VEL, .5], ['15 MeV를 준 전자', M.beta(15), VEL, 15]], rh = H * .29;
    L.forEach(([n, v, c, K], i) => {
      const y = y0 + H * (small ? .13 : .12) + i * rh, th = small ? 20 : 40, q = !ans && i === 2;
      pen.box(g, a, y - th / 2 + (small ? 9 : 16), D, th, th / 2, '#e2e6f4'); pen.box(g, a, y - th / 2 + (small ? 9 : 16) + 2, D, th * .3, th / 4, 'rgba(255,255,255,.75)'); const Y = y + (small ? 9 : 16);
      pen.text(g, small ? n.replace('를 준', '') : n, a + 2, y - th / 2 + (small ? 1 : 0) - (K ? (small ? 1 : 5) : 0), px, {al: 'left', w: 600, c, halo: 0});
      if (K) for (let j = 0; j < (K > 1 ? 4 : 1); j++) { const X = a - (small ? 4 : 10) + j * (small ? 5 : 11); pen.box(g, X, Y - th * .52, small ? 3 : 6, th * 1.04, 2, EN); }
      const f = q ? 0 : min(1, ns * 1e-9 * v * M.C / M.TRACK), X = a + D * f; if (f > 0) pen.line(g, [[a, Y], [X, Y]], c === PHO ? 'rgba(201,138,0,.35)' : 'rgba(35,96,196,.28)', small ? 3 : 6);
      if (i === 0) { glow(g, X, Y, small ? 14 : 26, '255,196,60', .9); pen.dot(g, X, Y, small ? 4.5 : 8, '#ffe9a8'); } else elec(g, X, Y, small ? 7 : 13);
      if (q) pen.text(g, '?', (a + b) / 2, Y, small ? 22 : 38, {w: 600, c: VEL});
      const tx = M.flight(v); if (!q && f >= 1) pen.chip(g, `${num(tx, 1)} ns`, b - (small ? 6 : 14), Y, px, {al: 'right', c, W: w}); else if (i === 1 && !ans) pen.chip(g, vc(v), X, Y - (small ? 0 : 0) + (small ? 20 : 36), px, {c, W: w});
      if (ans && i === 2) { const fn = ns * 1e-9 * M.newton(15) * M.C / M.TRACK; if (fn > 0 && fn < 1) { g.beginPath(); g.arc(a + D * fn, Y, small ? 7 : 13, 0, 7); g.setLineDash([4, 4]); g.strokeStyle = OLD; g.lineWidth = 2; g.stroke(); g.setLineDash([]); } pen.text(g, small ? '뉴턴대로면 7.7c, 4 ns 만에 도착' : '뉴턴의 식대로면 7.7c라서 4 ns 만에 도착해요', b, y - th / 2 + (small ? 1 : 3), px, {al: 'right', c: C.soft, halo: 0}); }
    });
    pen.box(g, b, y0 + H * .1, small ? 8 : 16, H * .78, 3, '#a9b3c0'); if (!small) pen.text(g, '알루미늄판', b + 8, y0 + H * .1 - 12, 14, {c: C.soft, halo: 0});
    const yy = y1 - (small ? 8 : 16); pen.span(g, a, yy, b, yy, C.soft, small ? 2 : 3, small ? 4 : 6); pen.chip(g, '8.4 m', (a + b) / 2, yy, px, {W: w});
  };
  /* 1-2. 시간을 재는 장치와 오실로스코프 */
  const scope = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), H = y1 - y0, W = x1 - x0, px = small ? 13 : 16, yb = y0 + H * .15, a = x0 + (small ? 54 : 128), b = x1 - (small ? 22 : 54), n = M.DATA.length, STEP = 1.25, cyc = n * STEP + 2.4, t = still ? 99 : m.t % cyc, now = min(n - 1, floor(t / STEP)), f = still ? 1 : clamp((t - now * STEP) / 1, 0, 1);
    room(g, w, h, m);
    pen.box(g, x0, yb - (small ? 14 : 32), small ? 46 : 112, small ? 28 : 64, 6, '#5c6b7a'); pen.text(g, small ? '가속기' : '전자 가속기', x0 + (small ? 23 : 56), yb, small ? 13 : 16, {halo: 0, c: '#fff', w: 600});
    pen.box(g, a - 6, yb - (small ? 5 : 10), b - a + 6, small ? 10 : 20, 4, '#dfe4f1'); for (const X of [a + (small ? 8 : 20)]) pen.box(g, X, yb - (small ? 10 : 21), small ? 8 : 16, small ? 20 : 42, 3, REST); pen.box(g, b, yb - (small ? 13 : 28), small ? 9 : 18, small ? 26 : 56, 3, '#a9b3c0');
    pen.text(g, small ? '출발 감지' : '지나간 때를 알려 주는 관', a + (small ? 12 : 28), yb + (small ? 18 : 36), small ? 13 : 14, {c: REST, w: 600, al: 'left', halo: 0}); pen.text(g, small ? '도착' : '알루미늄판에 도착', b + (small ? 9 : 18), yb + (small ? 21 : 40), small ? 13 : 14, {c: C.soft, w: 600, al: 'right', halo: 0});
    elec(g, mix(a, b, f), yb, small ? 6 : 11);
    /* 화면 */
    const sx = x0, sy = y0 + H * (small ? .34 : .35), sh = y1 - sy, sw = W; pen.box(g, sx, sy, sw, sh, small ? 8 : 14, '#3d4853'); const gx = sx + (small ? 72 : 128), gw = sw - (small ? 126 : 226), gy = sy + (small ? 20 : 34), gh = sh - (small ? 26 : 46); pen.box(g, sx + 5, sy + 5, sw - 10, sh - 10, small ? 6 : 10, '#0f2a22');
    const X = q => gx + gw * q / 34, rh = gh / n; for (let q = 0; q <= 30; q += 10) { pen.line(g, [[X(q), gy], [X(q), gy + gh]], 'rgba(150,220,180,.2)', 1); pen.text(g, `${q}${q === 30 && !small ? ' ns' : ''}`, X(q), sy + (small ? 13 : 20), small ? 13 : 14, {halo: 0, c: '#a9d9bf'}); }
    const c0 = M.flight(1); pen.line(g, [[X(c0), gy - 4], [X(c0), gy + gh]], '#ffd25e', 1.8, [5, 4]);
    M.DATA.forEach(([K, v2], i) => {
      if (i > now) return; const y = gy + rh * (i + .72), tt = M.flight(sqrt(v2)), on = i < now || f >= 1, amp = rh * .55, p = []; for (let q = -.8; q <= 34; q += .2) { if (!on && q > tt * f) break; p.push([X(q), y - amp * (Math.exp(-((q / .55) ** 2)) + Math.exp(-(((q - tt) / .55) ** 2)))]); } pen.line(g, p, i === now ? '#8dffb0' : '#4fb883', small ? 1.8 : 2.6);
      pen.text(g, `${trim(K, 1)} MeV`, gx - (small ? 9 : 26), y - rh * .16, small ? 13 : 15, {al: 'right', halo: 0, c: '#ffb27a', w: 600}); if (on) pen.text(g, `${num(tt, 1)}${small ? '' : ' ns'}`, gx + gw + (small ? 8 : 14), y - rh * .16, small ? 13 : 16, {al: 'left', halo: 0, c: '#d8ffe4', w: 600});
    });
    if (!small) pen.text(g, '빛 28.0', X(c0) - 8, sy + 20, 14, { al: 'right', halo: 0, c: '#ffd25e', w: 600});
  };
  /* 1-3. 준 에너지와 속력의 그래프 */
  const plot = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), px = small ? 13 : 15, l = small ? 40 : 66, pt = small ? 22 : 34, pb = small ? 38 : 50, W = x1 - x0, H = y1 - y0, X = K => x0 + l + (W - l - (small ? 12 : 30)) * K / 16, Y = v => y1 - pb - (H - pt - pb) * v / 1.9, k = still ? 99 : m.t % 7.5;
    room(g, w, h, m); card(g, x0, y0, W, H);
    for (const v of [.5, 1, 1.5]) { pen.line(g, [[X(0), Y(v)], [X(16), Y(v)]], v === 1 ? 'rgba(194,58,43,.7)' : '#e8ebf2', v === 1 ? 2.4 : 1.2, v === 1 ? [7, 5] : undefined); pen.text(g, v === 1 ? 'c' : `${v}c`, X(0) - 7, Y(v), px, {al: 'right', halo: 0, c: v === 1 ? WALL : C.soft, w: v === 1 ? 600 : 500}); }
    for (const K of [5, 10, 15]) { pen.line(g, [[X(K), Y(0)], [X(K), Y(0) + 5]], '#8b97a2', 1.6); pen.text(g, `${K}`, X(K), Y(0) + (small ? 12 : 17), px, {halo: 0, c: C.soft}); }
    pen.line(g, [[X(0), Y(1.86)], [X(0), Y(0)], [X(16), Y(0)]], '#8b97a2', 1.8); pen.text(g, '속력', x0 + (small ? 8 : 14), y0 + (small ? 11 : 18), px, {al: 'left', halo: 0, c: VEL, w: 600}); pen.text(g, small ? '준 에너지 (MeV)' : '전자에게 준 에너지 (MeV)', X(16), y1 - (small ? 9 : 14), px, {al: 'right', halo: 0, c: ENT, w: 600});
    const C1 = [], C2 = []; for (let i = 0; i <= 90; i++) { const K = 16 * (i / 90) ** 2; C2.push([X(K), Y(M.beta(K))]); if (M.newton(K) < 1.86) C1.push([X(K), Y(M.newton(K))]); }
    pen.line(g, C1, OLD, small ? 2.4 : 3.6, [8, 6]); pen.text(g, small ? '뉴턴의 식' : '뉴턴의 식 ½mv² = K', X(1) + (small ? 3 : 8), Y(1.68), px, {al: 'left', c: C.soft, w: 600, halo: 0});
    const q = clamp((k - 3.6) / 1.4, 0, 1); if (q > 0) pen.line(g, C2.slice(0, max(2, round(C2.length * q))), VEL, small ? 3 : 4.6); if (q >= 1) pen.text(g, small ? '상대론의 계산' : '상대성 이론의 계산', X(8), Y(1) + (small ? 15 : 26), px, {c: VEL, w: 600, halo: 0});
    M.DATA.forEach(([K, v2], i) => { if (k < .4 + i * .6) return; const x = X(K), y = Y(sqrt(v2)); pen.dot(g, x, y, small ? 6 : 10, '#fff'); pen.dot(g, x, y, small ? 4.4 : 7.4, EN); }); if (k > .4) { const y = Y(.52); pen.dot(g, X(6.6), y, small ? 4.4 : 7.4, EN); pen.text(g, small ? '베르토치가 잰 값' : '1964년 베르토치가 잰 값 (오차 약 10%)', X(6.6) + (small ? 9 : 16), y, px, {al: 'left', c: ENT, w: 600, halo: 0}); }
  };
  /* 1-4. 넓이 = 운동량인 네모: 폭은 속력, 높이는 γ */
  const TONE = ['#d9a8d2', '#c684bd', '#b564aa', '#a24a97', '#8d3582'];
  const sheet = (g, X, Y, q, n, o = {}) => { for (let i = min(n, Math.ceil(q - 1e-9)); i > 0; i--) { const p = min(q, i), b = M.betaP(p), G = M.gamP(p); g.fillStyle = TONE[(i - 1) % 5]; g.fillRect(X(0), Y(G), X(b) - X(0), Y(0) - Y(G)); if (o.line !== 0) pen.line(g, [[X(0), Y(G)], [X(b), Y(G)], [X(b), Y(0)]], '#fff', 1.6); } };
  const rect = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, px = small ? 13 : 15, n = 5, t = still ? 99 : m.t % 9.5, q = min(n, max(0, floor(t / 1.4) + ease(clamp((t % 1.4) / .8, 0, 1)))), cw = W * (small ? .5 : .47), l = small ? 26 : 50, ax = x0 + l, U = (cw - l) / 1.28, X = v => ax + v * U, pb = small ? 30 : 46, ys = (H - pb - (small ? 14 : 24)) / 5.3, Y = G => y1 - pb - G * ys;
    room(g, w, h, m); card(g, x0 - (small ? 4 : 6), y0 - 4, cw + (small ? 8 : 14), H + 8);
    sheet(g, X, Y, q, n); pen.line(g, [[X(1), Y(5.3)], [X(1), Y(0)]], WALL, small ? 2.4 : 4); pen.text(g, small ? 'c' : '빛의 속력', X(1) + (small ? 5 : 8), Y(small ? 4.9 : 3.9), px, {al: 'left', c: WALL, w: 600, halo: 0});
    if (q > 1.05) { g.setLineDash([5, 4]); g.strokeStyle = OLD; g.lineWidth = 1.8; g.strokeRect(X(0), Y(1), min(q, 1.26) * U, Y(0) - Y(1)); g.setLineDash([]); }
    pen.line(g, [[X(0), Y(5.3)], [X(0), Y(0)], [X(1.26), Y(0)]], '#8b97a2', 1.8); for (const G of [1, 3, 5]) pen.text(g, `${G}`, X(0) - (small ? 5 : 9), Y(G), px, {al: 'right', halo: 0, c: C.soft}); pen.text(g, 'γ', X(0) - (small ? 10 : 24), y0 + (small ? 9 : 12), small ? 15 : 20, {halo: 0, c: GAM, w: 600});
    pen.text(g, '속력', X(small ? .3 : .5), y1 - (small ? 10 : 18), px + 1, {halo: 0, c: VEL, w: 600}); if (q > 1.05) pen.text(g, '점선: 뉴턴', X(1.26), y1 - (small ? 10 : 18), px, {al: 'right', halo: 0, c: C.soft}); if (q > 1.4) pen.text(g, small ? '넓이' : '넓이 = 운동량', X(M.betaP(q) / 2), Y(.5), small ? 13 : 17, {c: '#fff', halo: 0, w: 600});
    /* 오른쪽: 똑같이 다섯 번 밀기 */
    const bx = x0 + cw + (small ? 14 : 40), bw = x1 - bx, rh = (H - (small ? 26 : 44)) / n, k = min(n, Math.ceil(q)); pen.text(g, small ? '똑같이 밀 때마다' : '같은 힘으로 같은 시간만큼 밀 때마다', bx, y0 + (small ? 6 : 8), small ? 13 : 16, {al: 'left', halo: 0, w: 600});
    for (let i = 1; i <= n; i++) {
      const y = y0 + (small ? 26 : 44) + rh * (i - .5), on = i <= k; pen.box(g, bx, y - rh * .4, bw, rh * .8, 6, on ? '#fff' : '#f3f2f8'); if (!on) continue; pen.box(g, bx, y - rh * .4, small ? 5 : 9, rh * .8, 3, TONE[i - 1]);
      const b = M.betaP(i), b0 = M.betaP(i - 1), ex = bx + (small ? 16 : 34), W2 = bw - (small ? 74 : 178); pen.line(g, [[ex, y], [ex + W2, y]], '#e2e5ee', small ? 5 : 10); pen.line(g, [[ex, y], [ex + W2 * b0, y]], 'rgba(35,96,196,.35)', small ? 5 : 10); pen.line(g, [[ex + W2 * b0, y], [ex + W2 * b, y]], VEL, small ? 5 : 10); elec(g, ex + W2 * b, y, small ? 6 : 12);
      pen.text(g, small ? vc(round(b * 100) / 100) : `${trim(b, 2)}c   운동량 ${i}칸`.replace('   ', ', '), bx + bw - (small ? 4 : 12), y, small ? 13 : 15, {al: 'right', halo: 0, w: 600, c: VEL});
    }
  };
  /* 1-5. 속력 × 늘어난 운동량을 조금씩 더한다 */
  const work = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, px = small ? 13 : 15, l = small ? 34 : 56, pb = small ? 38 : 50, Q = 5, N = 20, X = p => x0 + l + (W - l - (small ? 10 : 24)) * p / Q, Y = v => y1 - pb - (H - pb - (small ? 20 : 34)) * v / 1.55, S = M.strips(Q, N), t = still ? 99 : m.t % 8, k = clamp(floor((t - .5) / .24), 0, N);
    room(g, w, h, m); card(g, x0, y0, W, H);
    for (let i = 0; i < k; i++) { const [p, d, b] = S[i]; g.fillStyle = i % 2 ? 'rgba(224,112,28,.62)' : 'rgba(224,112,28,.42)'; g.fillRect(X(p) + .5, Y(b), X(p + d) - X(p) - 1, Y(0) - Y(b)); }
    pen.line(g, [[X(0), Y(1)], [X(Q), Y(1)]], 'rgba(194,58,43,.7)', small ? 2 : 2.8, [7, 5]); pen.line(g, [[X(0), Y(0)], [X(1.5), Y(1.5)]], OLD, small ? 2 : 3, [7, 5]); pen.text(g, small ? '뉴턴' : '뉴턴의 식', X(1.5) + (small ? 6 : 12), Y(1.44), px, {al: 'left', c: C.soft, w: 600, halo: 0});
    pen.line(g, Array.from({length: 61}, (_, i) => [X(Q * i / 60), Y(M.betaP(Q * i / 60))]), VEL, small ? 3 : 4.6); pen.line(g, [[X(0), Y(1.52)], [X(0), Y(0)], [X(Q), Y(0)]], '#8b97a2', 1.8);
    pen.text(g, 'c', X(0) - 8, Y(1), px, {al: 'right', halo: 0, c: WALL, w: 600}); pen.text(g, '속력', x0 + (small ? 7 : 14), y0 + (small ? 11 : 18), px, {al: 'left', halo: 0, c: VEL, w: 600}); pen.text(g, small ? '운동량 (mc)' : '운동량 (mc의 몇 배)', X(Q), y1 - (small ? 9 : 14), px, {al: 'right', halo: 0, c: MOM, w: 600}); for (const p of [1, 2, 3, 4]) pen.text(g, `${p}`, X(p), Y(0) + (small ? 11 : 16), px, {halo: 0, c: C.soft});
    if (k) { const [p, d, b, sum] = S[k - 1]; pen.chip(g, `조각을 더한 일 ${num(sum, 2)} mc²`, X(Q) - (small ? 2 : 10), y0 + (small ? 14 : 28), small ? 13.5 : 18, {al: 'right', c: ENT, W: w}); if (k >= 3 && k < N) { pen.span(g, X(p), Y(0) + 5, X(p + d), Y(0) + 5, MOM, 2.4, 4); } if (k >= N) pen.text(g, small ? 'γ − 1 = 4.1과 같아요' : 'γ = 5.1일 때 γ − 1 = 4.1과 같아요', X(2.8), Y(.42), small ? 14 : 19, {c: '#7a3c06', w: 600}); else if (k >= 3) pen.text(g, small ? '한 조각 = 속력 × 운동량' : '한 조각 = 그때의 속력 × 늘어난 운동량', X(small ? 2.75 : 2.8), Y(.42), px + 1, {c: '#7a3c06', w: 600}); void b; }
  };
  /* 1-6 · 1-7. 가속기와 계기판 */
  const linac = (g, w, h, m, o) => {
    const {small, s} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, px = small ? 13 : 16, pr = round(s.m), mc = pr ? M.MP : ME, K = s.K, v = M.beta(K, mc), G = M.gam(K, mc), P = M.mom(K, mc), Nw = M.newton(K, mc), yb = y0 + H * (small ? .13 : .18), a = x0 + (small ? 16 : 40), D = W - (small ? 30 : 76), N = 30, n = round(K / .5), R = small ? 11 : 28;
    room(g, w, h, m); pen.box(g, a, yb - R * .42, D, R * .84, R * .4, '#e4e8f4');
    for (let i = 0; i < N; i++) { const X = a + D * (i + .6) / N, on = i < n; g.beginPath(); g.ellipse(X, yb, R * .26, R, 0, 0, 7); g.strokeStyle = on ? EN : '#c3cad6'; g.lineWidth = small ? 2 : 4; g.stroke(); }
    const u = still ? .7 : (m.t * .55) % 1.25; let X = a; if (n && !o.q) X = a + D * min(1, u) ** .7; if (pr) bit(g, X, yb, small ? 9 : 18, POS, '+'); else elec(g, X, yb, small ? 6.5 : 13);
    pen.text(g, abs(K - n / 2) > .001 ? `밀어 준 에너지 ${MeV(K, 3)}` : small ? `${MeV(K, 3)} (0.5 MeV씩 ${n}칸)` : `전극 한 칸마다 0.5 MeV씩, 모두 ${MeV(K, 3)}`, a, yb + R + (small ? 13 : 20), px, {al: 'left', c: ENT, w: 600, halo: 0});
    /* 속력계: 왼쪽 0 에서 오른쪽 c 까지 */
    const r = min(W * (small ? .235 : .22), H * (small ? .4 : .42)), cx = x0 + r + (small ? 10 : 30), cy = y1 - (small ? 23 : 36), ang = q => PI + PI * .8 * min(q, 1.25), at = (q, d) => [cx + cos(ang(q)) * d, cy + sin(ang(q)) * d];
    g.beginPath(); g.arc(cx, cy, r, PI, 2 * PI); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#7d8798'; g.lineWidth = small ? 3 : 6; g.stroke(); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r * .93, ang(1), 2 * PI); g.closePath(); g.fillStyle = 'rgba(194,58,43,.22)'; g.fill();
    for (let i = 0; i <= 10; i++) pen.line(g, [at(i / 10, r * .92), at(i / 10, r * (i % 5 ? .84 : .76))], i === 10 ? WALL : '#4b5866', i % 5 ? 1.4 : small ? 2.2 : 3.4); pen.text(g, '0', ...at(.05, r * .64), px, {halo: 0, c: C.soft}); pen.text(g, '0.5', ...at(.5, r * .6), px, {halo: 0, c: C.soft}); pen.text(g, 'c', ...at(1.09, r * .8), px + 3, {halo: 0, c: WALL, w: 600});
    if (o.goal) { const q = at(o.goal, r * 1.02); pen.dot(g, ...q, small ? 5 : 9, REST); if (!small) pen.text(g, '0.99c', ...at(.93, r * 1.17), px, {c: REST, w: 600}); }
    if (!o.q) { pen.line(g, [[cx, cy], at(min(Nw, 1.22), r * .74)], 'rgba(118,131,143,.75)', small ? 2 : 4, [5, 4]); pen.line(g, [[cx, cy], at(v, r * .84)], VEL, small ? 3.4 : 6); } else pen.line(g, [[cx, cy], at(0, r * .84)], 'rgba(35,96,196,.4)', small ? 3.4 : 6); pen.dot(g, cx, cy, small ? 5 : 10, '#4b5866');
    pen.chip(g, o.q ? '속력 ?' : `속력 ${vc(v)}`, cx, cy + (small ? 15 : 18), px, {c: VEL, W: w});
    /* 오른쪽: γ 와 운동량 */
    const bx = cx + r + (small ? 14 : 40), bw = x1 - bx, y2 = y0 + H * (small ? .49 : .47), top = pr ? 170 : 16; if (o.q) { pen.text(g, small ? '속력을 재기 전이에요' : '전자를 쏘아야 속력이 나와요', bx + bw / 2, y2 + H * .2, px, {c: C.soft, halo: 0}); return; }
    pen.text(g, 'γ', bx, y2, small ? 17 : 26, {al: 'left', halo: 0, c: GAM, w: 600}); pen.text(g, trim(G, pr ? 3 : 1), bx + (small ? 16 : 30), y2, small ? 17 : 26, {al: 'left', halo: 0, w: 600, c: GAM}); if (!small) pen.text(g, `1 + ${trim(K, 3)} ÷ ${trim(mc, 3)}`, bx + bw, y2, 15, {al: 'right', halo: 0, c: C.soft});
    const y3 = y2 + H * (small ? .17 : .17); pen.text(g, small ? `운동량 ${trim(P, 1)}` : `운동량 ${trim(P, 1)} MeV/c`, bx, y3, px, {al: 'left', halo: 0, c: MOM, w: 600}); pen.box(g, bx, y3 + (small ? 10 : 18), bw, small ? 14 : 30, 4, '#ece9f4'); pen.box(g, bx, y3 + (small ? 10 : 18), max(2, bw * P / top), small ? 14 : 30, 4, MOM); if (!small) for (let i = 1; i < 16; i++) pen.line(g, [[bx + bw * i / 16, y3 + 18], [bx + bw * i / 16, y3 + 48]], 'rgba(255,255,255,.5)', 1.4);
    pen.text(g, small ? `뉴턴대로면 ${Nw < 1 ? trim(Nw, 3) : num(Nw, 1)}c` : `점선 바늘: 뉴턴의 식대로면 ${Nw < 1 ? trim(Nw, 3) : num(Nw, 1)}c`, bx, y1 - (small ? 10 : 18), px, {al: 'left', halo: 0, c: C.soft});
  };
  /* 문제: 전자를 받아 뜨거워지는 두 판 */
  const heat = (g, w, h, m, ans) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, px = small ? 13.5 : 18, k = ans ? (still ? 1 : ease(clamp(m.t / 1.8, 0, 1))) : 0; room(g, w, h, m);
    [[15, .27, 1], [30, .75, 2]].forEach(([K, f, q]) => {
      const y = y0 + H * f, a = x0 + (small ? 8 : 20), b = x1 - (small ? 108 : 226), R = small ? 32 : 66; pen.box(g, a, y - (small ? 6 : 12), b - a, small ? 12 : 24, small ? 6 : 12, '#e2e6f4'); pen.chip(g, `${K} MeV 전자`, a, y - (small ? 24 : 46), px, {al: 'left', c: ENT, W: w}); pen.text(g, vc(M.beta(K)), a + 4, y + (small ? 19 : 36), px, {al: 'left', c: VEL, w: 600, halo: 0});
      for (let i = 0; i < 5; i++) { const u = still ? i / 5 : (m.t * .5 + i / 5) % 1; elec(g, mix(a, b, u), y, small ? 5.5 : 10); }
      const hot = k * q / 2; if (hot > 0) glow(g, b + (small ? 8 : 16), y, R * 1.7, '255,150,60', .75 * hot); pen.box(g, b, y - R, small ? 16 : 32, R * 2, 4, `rgb(${round(mix(168, 242, hot))},${round(mix(178, 132, hot))},${round(mix(190, 66, hot))})`);
      const tx = b + (small ? 50 : 112), tw = small ? 10 : 18, tb = y + R * .72, th = R * 1.5; pen.box(g, tx - tw / 2 - 2, tb - th - 2, tw + 4, th + 6, tw / 2 + 2, '#fff'); pen.dot(g, tx, tb, tw * .95 + 2, '#fff'); pen.dot(g, tx, tb, tw * .95, POS); const lv = th * (.12 + .4 * k * q); pen.box(g, tx - tw / 2, tb - lv, tw, lv, 2, POS); g.strokeStyle = '#9aa6b2'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(tx - tw / 2 - 2, tb - th - 2, tw + 4, th + 2, tw / 2 + 2); g.stroke();
      pen.text(g, ans ? (q > 1 ? '열 2배' : '열 1배') : '?', tx + (small ? 14 : 28), y - (small ? 6 : 10), small ? 14 : 20, {al: 'left', w: 600, c: ENT, halo: 0});
    });
  };

  const mass = s => (round(s.m) ? M.MP : ME), NAME = ['전자', '양성자'], push = {
    k: '전자 밀기', nick: '전자 밀기',
    s: {K: .5, m: 0}, b: {K: .5, m: 0}, act: 'K', cols: '1.1fr 1.05fr 1.35fr',
    n: {
      K: {i: 1, at: [0, 0], n: '밀어 준 에너지', u: 'MeV', min: .5, max: 15, step: .5, x0: 0, c: EN, t: ENT, d: 1, fmt: x => trim(x, 3)},
      m: {i: 1, at: [0, 1], n: '미는 입자', opts: NAME, c: REST},
      G: {at: [1, .5], n: '커진 정도 γ', d: 2, fmt: x => (x < 1.1 ? trim(x, 4) : trim(x, 2)), c: GAM, f: s => M.gam(s.K, mass(s)), lo: () => 0, e: s => `1 + ${tint(ENT, trim(s.K, 3))} ÷ ${tint(REST, trim(mass(s), 3))}`},
      V: {at: [2, 0], n: '속력', c: VEL, fmt: vc, f: s => M.beta(s.K, mass(s)), lo: () => 0, hi: s => (round(s.m) ? .3 : 1.6), e: s => `√(1 − 1 ÷ ${tint(GAM, M.gam(s.K, mass(s)) < 1.1 ? trim(M.gam(s.K, mass(s)), 4) : trim(M.gam(s.K, mass(s)), 2))}²)`,
        under(g, x, y, w, h, m) { const p = [], q = mass(m.s); for (let i = 0; i <= 80; i++) { const K = 15 * (i / 80) ** 2, v = M.newton(K, q); if (v < (round(m.s.m) ? .3 : 1.6)) p.push([x(K), y(v)]); } if (p.length > 1) pen.line(g, p, '#aab4be', 1.8, [4, 3]); }},
      P: {at: [2, 1], n: '운동량', u: 'MeV/c', d: 2, fmt: x => trim(x, x > 100 ? 0 : x > 10 ? 1 : 2), c: MOM, f: s => M.mom(s.K, mass(s)), lo: () => 0, e: s => `${tint(GAM, M.gam(s.K, mass(s)) < 1.1 ? trim(M.gam(s.K, mass(s)), 4) : trim(M.gam(s.K, mass(s)), 2))} × ${tint(REST, trim(mass(s), 3))} × ${tint(VEL, trim(M.beta(s.K, mass(s)), 3))}`},
    },
    l: [['K', 'G', '민 만큼 늘어요'], ['m', 'G'], ['G', 'V', '속력은 c에서 막혀요'], ['G', 'P']], fork: 'G',
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '전자를 30배 세게 밀면<br>빛보다 빨라질까요?', p: '전자에게 0.5 MeV를 주면 0.86c로 날아요. 1 MeV는 100만 V로 밀 때 전자 하나가 얻는 에너지예요. 30배인 15 MeV를 주면 얼마나 빨라질까요?',
        s: {K: 15, m: 0}, b: {K: .5, m: 0}, show: [], fix: 1, ui: {race: 1}, ask: ['빛보다 훨씬 빨라진다', '빛과 똑같아진다', '빛보다 조금 느리다'],
        a: {h: '0.9995c예요.<br>빛을 넘지 못해요', show: ['V'], ui: {race: 1, ans: 1}, p: ['½mv²으로 셈하면 7.7c가 나와요. 그런데 실제로는 빛을 따라잡지도 못해요. 밀어 준 에너지는 어디로 갔을까요?', '거의 같지만 아주 조금 느려요. 아무리 밀어도 이 틈은 없어지지 않아요. 밀어 준 에너지는 어디로 갔을까요?', '맞아요. 빛에 바짝 다가갈 뿐 닿지는 못해요. 밀어 준 에너지는 어디로 갔을까요?']},
        go: '어디로 갔을까요?',
      },
      {
        k: '실험', h: '더 세게 밀어도 8.4 m를<br>28 ns보다 빨리 못 가요', p: '1964년 베르토치의 실험이에요. 전자가 출발할 때와 도착할 때 신호가 하나씩 떠요. 에너지를 30배로 올려도 그 사이가 빛의 28.0 ns에서 멈춰요. (1 ns는 10억분의 1초. 그가 잰 속력으로 다시 그렸어요)',
        s: {K: 15, m: 0}, b: {K: .5, m: 0}, show: ['V'], lit: ['K', 'V'], fix: 1, ui: {scope: 1},
      },
      {
        k: '점 찍기', h: '잰 점들은 c를 넘지 않고<br>눌러앉아요', p: '뉴턴의 식은 0.26 MeV에서 벌써 c를 넘어요. 잰 점은 오차 안에서 c를 넘지 않아요. 전자가 부딪힌 판이 뜨거워진 정도를 재 보니 에너지는 제대로 전해졌어요.',
        s: {K: 15, m: 0}, b: {K: .5, m: 0}, show: ['V'], lit: ['K', 'V'], fix: 1, ui: {plot: 1},
      },
      {
        k: '운동량', h: '속력이 막히면<br>운동량은 위로 자라요', p: '똑같이 밀 때마다 같은 넓이의 띠가 붙어요. 폭(속력)은 c에서 막히니 높이 γ가 커져요. <b>운동량 = γmv</b>예요. 예전에는 γm을 질량이라 부르며 「질량이 늘어난다」고도 했어요.',
        s: {K: 2.095, m: 0}, b: {K: .5, m: 0}, show: ['G', 'P'], lit: ['G', 'P'], fix: 1, ui: {rect: 1},
      },
      {
        k: '한 일', h: '민 일을 조금씩 더하면<br>(γ − 1)mc²이 돼요', p: '힘 × 거리는 늘어난 운동량 × 속력과 같아요. 느릴 때는 세모 넓이 ½mv²이에요. 속력이 c에 막히면 조각의 높이가 같아져서, 운동량이 느는 만큼 에너지도 고르게 늘어요.',
        s: {K: 2.095, m: 0}, b: {K: .5, m: 0}, show: ['G', 'P', 'V'], lit: ['K', 'G'], fix: 1, ui: {work: 1},
      },
      {
        k: '합치기', h: '15 MeV를 주면 γ가<br>1에서 30.4로 커져요', p: 'mc²은 전자가 0.511 MeV예요. γ = 1 + 15 ÷ 0.511 = 30.4이고, 속력은 √(1 − 1 ÷ 30.4²) = 0.9995c예요. 속력계는 c 앞에 붙어 있는데 운동량은 계속 늘어요.',
        s: {K: 15, m: 0}, b: {K: .5, m: 0}, fix: 1, ui: {lin: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (round(s.m) ? `양성자는 ${trim(s.K, 1)} MeV를 줘도<br>${trim(M.beta(s.K, M.MP), 3)}c밖에 안 돼요` : `${trim(s.K, 3)} MeV를 주면<br>전자는 ${vc(M.beta(s.K))}예요`), p: '양성자는 1836배 무거워서 이 정도 에너지로는 γ가 거의 1이에요. 그래서 뉴턴의 식과 잘 맞아요. 두 식이 갈라지는 곳은 준 에너지가 mc²과 비슷해질 때예요. <b>K = (γ − 1)mc²</b>',
        s: {K: 3, m: 0}, b: {K: .5, m: 0}, ui: {lin: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전자에게 0.511 MeV를 주면<br>속력은 얼마일까요?', p: '준 에너지가 전자의 mc²과 똑같아요. 먼저 γ를 구해 보세요.',
            s: {K: .511, m: 0}, b: {K: .511, m: 0}, show: [], fix: 1, ui: {lin: 1, q: 1}, after: {q: 0}, ask: ['0.866c', '1.41c', '0.5c'], ok: 0,
            yes: '맞았어요. 0.866c예요', yp: 'γ = 1 + 0.511 ÷ 0.511 = 2예요. 속력은 √(1 − 1 ÷ 2²) = √0.75 = 0.866c예요.',
            why: ['', '½mv² = mc²으로 풀어 √2가 나온 값이에요. c를 넘으니 이 식을 쓸 수 없어요.', 'γ가 2라서 속력을 반으로 본 것 같아요. γ = 1 ÷ √(1 − v²/c²)에서 v를 구해요.'],
          },
          {
            h: '가장 적은 에너지로<br>0.99c를 넘겨 보세요', p: '초록 점이 0.99c예요. 전극은 0.5 MeV씩 늘릴 수 있어요. 0.99c일 때 γ = 1 ÷ √(1 − 0.99²)은 약 7.1이에요.',
            s: {K: 1, m: 0}, b: {K: 1, m: 0}, show: [], fix: ['m'], ui: {lin: 1, goal: 1, wait: 1}, btn: '쏘기', throw: m => { m.t = 0; return 1.6; }, after: {goal: 0, wait: 0},
            ok: m => abs(m.s.K - 3.5) < .01, yes: '맞았어요. 3.5 MeV예요', yp: '(7.1 − 1) × 0.511 = 3.1 MeV가 있어야 해요. 3 MeV로는 0.989c라 모자라고, 3.5 MeV면 0.992c예요.',
            no: ({s}) => (s.K < 3.5 ? `${vc(M.beta(s.K))}예요. 아직 모자라요.` : `${vc(M.beta(s.K))}예요. 넘었지만 더 적은 에너지로도 돼요.`),
          },
          {
            h: '속력이 거의 같은 두 전자,<br>판을 데우는 정도도 같을까요?', p: '15 MeV 전자와 30 MeV 전자의 속력은 거의 똑같아요. 30 MeV 전자는 판을 얼마나 더 데울까요? 1초에 같은 수의 전자가 판에 부딪혀 멈춰요.',
            s: {K: 15, m: 0}, b: {K: 15, m: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {heat: 1}, after: {ans: 1}, then: m => { m.t = 0; }, ask: ['속력이 같으니 똑같다', '2배 데운다', '4배 데운다'], ok: 1,
            yes: '맞았어요. 2배예요', yp: '속력이 거의 같아도 가진 에너지는 2배예요. 준 에너지는 사라지지 않고 전자가 그대로 지니고 있다가 판에 내놓아요. 베르토치도 이렇게 확인했어요.',
            why: ['빠르기만 보면 그래요. 그런데 밀어 준 에너지가 2배였지요. 그 에너지는 어디에 있을까요?', '', '속력이 2배일 때 4배라고 본 것 같아요. 여기서는 준 에너지가 그대로 열이 돼요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.race) dash(g, w, h, m, ui.ans); else if (ui.scope) scope(g, w, h, m); else if (ui.plot) plot(g, w, h, m); else if (ui.rect) rect(g, w, h, m); else if (ui.work) work(g, w, h, m); else if (ui.heat) heat(g, w, h, m, ui.ans);
      else linac(g, w, h, m, {q: ui.q || ui.wait, goal: ui.goal !== undefined && .99});
    },
  };

  /* ══ 2. 질량도 에너지 ══ */
  const PN = ['광자', '전자', '양성자'], RM = s => M.REST[round(s.m)], OUT = '#3b4a78';
  /* 2-1. 만나서 사라지기 */
  const meet = (g, w, h, m, ans) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, cx = (x0 + x1) / 2, cy = y0 + H * .46, r = small ? 13 : 28, px = small ? 13.5 : 18, T = 4.6, t = still ? (ans ? 3 : .6) : m.t % T; room(g, w, h, m);
    if (!ans) { const d = (small ? 78 : 190) - (small ? 8 : 18) * sin(t * 2); posi(g, cx - d, cy, r); elec(g, cx + d, cy, r); pen.arrow(g, cx - d + r * 1.4, cy, cx - d + r * 3, cy, POS, small ? 4 : 7); pen.arrow(g, cx + d - r * 1.4, cy, cx + d - r * 3, cy, NEG, small ? 4 : 7); pen.text(g, '?', cx, cy, small ? 34 : 64, {w: 600, c: PHO}); pen.chip(g, '양전자', cx - d, cy + r + (small ? 17 : 32), px, {c: POS, W: w}); pen.chip(g, '전자', cx + d, cy + r + (small ? 17 : 32), px, {c: NEG, W: w}); pen.text(g, small ? '양전자: 전하만 +인 전자의 쌍둥이' : '양전자는 전하만 +이고 나머지는 전자와 똑같은 입자예요', cx, y1 - (small ? 12 : 26), small ? 13 : 16, {halo: 0, c: C.soft}); return; }
    if (t < 1.1) { const d = (small ? 80 : 200) * (1 - t / 1.1); posi(g, cx - d - r * .6, cy, r); elec(g, cx + d + r * .6, cy, r); } else { const u = t - 1.1, f = u * (small ? 78 : 200); if (u < .7) glow(g, cx, cy, r * (2 + 4 * u), '255,190,70', .85 * (1 - u / .7)); const d = min(f, W * .36); pen.line(g, [[cx - d, cy], [cx + d, cy]], 'rgba(201,138,0,.25)', small ? 2.4 : 4, [6, 6]); for (const z of [-1, 1]) gamma(g, cx + z * d, cy, z < 0 ? PI : 0, still ? 0 : m.t, small ? .8 : 1.5); if (u > .7) for (const z of [-1, 1]) { pen.chip(g, '0.511 MeV', cx + z * min(d, W * .3), cy - (small ? 26 : 48), px, {c: GAM, W: w}); pen.text(g, '감마선', cx + z * min(d, W * .3), cy + (small ? 24 : 44), small ? 13 : 16, {c: PHO, w: 600}); } }
    pen.text(g, small ? '둘은 사라지고 빛 둘만 남아요' : '전자와 양전자는 사라지고 감마선(빛) 둘만 반대쪽으로 날아가요', cx, y1 - (small ? 12 : 26), small ? 13 : 17, {halo: 0, w: 600});
  };
  /* 2-2. γ 개의 mc² 덩어리 */
  const blocks = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, px = small ? 13 : 16, yb = y0 + H * .74, bh = (H * .74 - (small ? 20 : 42)) / 3, k = still ? 1 : ease(clamp((m.t % 6 - .6) / 1.6, 0, 1)), cw = W * (small ? .56 : .58); room(g, w, h, m);
    card(g, x0 - 2, y0 - 2, cw, H + 4); pen.line(g, [[x0 + (small ? 6 : 16), yb], [x0 + cw - (small ? 10 : 20), yb]], '#8b97a2', 2);
    [1, 2, 3].forEach((G, i) => {
      const cx = x0 + cw * (i + .5) / 3 - 2, bw = min(cw / 3 - (small ? 10 : 34), small ? 54 : 104), v = sqrt(1 - 1 / G / G); for (let j = 0; j < G; j++) { const f = j ? clamp(k * 2 - (j - 1), 0, 1) : 1; if (f <= 0) continue; const y = yb - bh * j; pen.box(g, cx - bw / 2, y - bh * f + 2, bw, max(1, bh * f - 3), 5, j ? EN : REST); if (f > .9) pen.text(g, small ? '0.511' : '0.511 MeV', cx, y - bh / 2, small ? 13 : 15, {halo: 0, c: '#fff', w: 600}); }
      elec(g, cx - (i ? (small ? 9 : 18) : 0), yb + (small ? 17 : 32), small ? 7 : 13); if (i) pen.arrow(g, cx + (small ? 2 : 4), yb + (small ? 17 : 32), cx + (small ? 2 + 22 * v : 4 + 46 * v), yb + (small ? 17 : 32), VEL, small ? 3.4 : 6); pen.text(g, i ? `γ = ${G}` : '멈춤', cx, yb + (small ? 37 : 66), px, {halo: 0, w: 600, c: i ? GAM : REST});
    });
    if (!small) { pen.text(g, '초록: 멈춰 있어도 가진 mc²', x0 + 14, y0 + 16, 15, {al: 'left', halo: 0, c: REST, w: 600}); pen.text(g, '주황: 밀어 준 에너지 K', x0 + 14, y0 + 40, 15, {al: 'left', halo: 0, c: ENT, w: 600}); } else { pen.text(g, '멈춘 몫', x0 + 6, y0 + 8, 13, {al: 'left', halo: 0, c: REST, w: 600}); pen.text(g, '민 몫', x0 + 6, y0 + 24, 13, {al: 'left', halo: 0, c: ENT, w: 600}); }
    /* 증거: 멈춘 둘이 사라지며 낸 빛 */
    const bx = x0 + cw + (small ? 8 : 24), bw = x1 - bx, mx = bx + bw / 2; pen.text(g, small ? '증거' : '정말 가지고 있다는 증거', mx, y0 + (small ? 8 : 14), px, {halo: 0, w: 600});
    const q = small ? 46 : 92, hh = bh * .82, ya = y0 + H * .32, yc = y0 + H * .8; for (const z of [-1, 1]) { pen.box(g, mx + z * (q * .54) - q / 2, ya - hh / 2, q, hh, 5, REST); (z < 0 ? posi : elec)(g, mx + z * q * .54, ya - hh / 2 - (small ? 0 : 4), small ? 8 : 15); pen.text(g, '0.511', mx + z * q * .54, ya + (small ? 3 : 6), small ? 13 : 16, {halo: 0, c: '#fff', w: 600}); }
    pen.arrow(g, mx, ya + hh * .62, mx, yc - hh * .62, C.ink, small ? 3 : 5); for (const z of [-1, 1]) { gamma(g, mx + z * q * .6, yc - (small ? 9 : 18), z < 0 ? PI : 0, still ? 0 : m.t, small ? .7 : 1.3); pen.text(g, '0.511', mx + z * q * .6, yc + (small ? 10 : 18), small ? 13 : 16, {halo: 0, c: GAM, w: 600}); } pen.text(g, small ? '빛 둘의 에너지' : '잰 빛의 에너지 (MeV)', mx, y1 - (small ? 8 : 14), small ? 13 : 15, {halo: 0, c: C.soft});
  };
  /* 2-3. 왜 둘인가와 PET */
  const pet = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, px = small ? 13 : 16, lw = W * (small ? .46 : .44), gap = small ? 5 : 12, ph = (H - gap) / 2, t = still ? 1.4 : m.t; room(g, w, h, m);
    [['하나라면', 0], ['둘이라면', 1]].forEach(([n, two], i) => {
      const y = y0 + i * (ph + gap), cy = y + ph * .5, cx = x0 + lw * .5, A = lw * .3; card(g, x0, y, lw, ph); pen.text(g, n, x0 + (small ? 7 : 14), y + (small ? 12 : 21), px, {al: 'left', halo: 0, w: 600}); pen.dot(g, cx, cy, small ? 4 : 7, '#8b97a2');
      const u = still ? .7 : (t % 2.4) / 2.4; gamma(g, cx + A * u, cy - (small ? 11 : 22), 0, still ? 0 : m.t, small ? .5 : .9); if (two) gamma(g, cx - A * u, cy - (small ? 11 : 22), PI, still ? 0 : m.t, small ? .5 : .9);
      pen.arrow(g, cx + (small ? 5 : 10), cy + (small ? 4 : 8), cx + A, cy + (small ? 4 : 8), MOM, small ? 4 : 7); if (two) pen.arrow(g, cx - (small ? 5 : 10), cy + (small ? 4 : 8), cx - A, cy + (small ? 4 : 8), MOM, small ? 4 : 7);
      pen.text(g, two ? (small ? '운동량 합 0 ○' : '운동량의 합이 0. 처음과 같아요 ○') : (small ? '운동량이 생김 ✕' : '없던 운동량이 생겨 버려요 ✕'), cx, y + ph - (small ? 12 : 24), px, {halo: 0, w: 600, c: two ? REST : C.red});
    });
    /* 양전자 단층 촬영 */
    const R = min((x1 - x0 - lw - gap * 2) / 2, H * .43), cx = x1 - R - (small ? 0 : 6), cy = y0 + H * .46, n = 26; for (let i = 0; i < n; i++) { const a = i * 2 * PI / n; g.save(); g.translate(cx + cos(a) * R * .94, cy + sin(a) * R * .94); g.rotate(a); pen.box(g, -R * .055, -R * .095, R * .13, R * .19, 2, '#7d8ba0'); g.restore(); }
    g.beginPath(); g.ellipse(cx, cy, R * .5, R * .64, 0, 0, 7); g.fillStyle = '#f3dcc8'; g.fill(); g.strokeStyle = '#d3ab8b'; g.lineWidth = 2; g.stroke(); g.beginPath(); g.ellipse(cx, cy - R * .02, R * .4, R * .52, 0, 0, 7); g.fillStyle = '#f8ece2'; g.fill(); pen.line(g, [[cx, cy - R * .5], [cx, cy + R * .44]], '#dcbfa8', 1.6);
    const sx = cx + R * .16, sy = cy - R * .17, N = still ? 9 : min(9, floor((t % 7) / .55) + 1); for (let i = 0; i < N; i++) { const a = i * 2.399 + .4, hit = d => { const vx = cos(a) * d, vy = sin(a) * d, ox = sx - cx, oy = sy - cy, b = ox * vx + oy * vy, q = -b + sqrt(b * b - (ox * ox + oy * oy) + (R * .88) ** 2); return [sx + vx * q, sy + vy * q]; }, p = hit(1), q = hit(-1); pen.line(g, [p, q], i === N - 1 && !still ? PHO : 'rgba(201,138,0,.45)', i === N - 1 ? (small ? 2 : 3) : 1.4); for (const e of [p, q]) pen.dot(g, ...e, small ? 2.6 : 5, POS); }
    glow(g, sx, sy, R * .16, '255,120,60', .9); pen.dot(g, sx, sy, small ? 3 : 5, POS); pen.text(g, small ? '선이 만나는 곳이 병든 곳' : '반대쪽 두 곳을 이은 선들이 만나는 데를 찾아요', small ? cx : min(cx, x1 - 170), y1 - (small ? 7 : 10), small ? 13 : 15, {halo: 0, w: 600, c: C.soft});
  };
  /* 직각삼각형: 왼쪽 아래가 직각이 아니라 오른쪽. 가로 pc, 세로 mc², 빗변 E */
  const tgeo = (m, big) => { const {small} = m, {x0, x1, y0, y1} = area(m), l = small ? 54 : 104, W = x1 - x0 - l - (small ? 60 : 120), H = y1 - y0 - (small ? 74 : 150); return {X0: x0 + l, Y0: y1 - (small ? 26 : 52), W, H, U: min(W / (big || 3), H / (big > 2 ? .82 : .56)), x0, x1, y0, y1}; };
  const tri = (g, w, h, m, o) => {
    const {small, s} = m, mc = o.mc ?? RM(s), P = o.p ?? s.p, T = tgeo(m, o.big), px = small ? 13.5 : 18, ph = mc === 0, pr = mc > 100, U = T.U, X = q => T.X0 + q * U, Yt = pr ? T.y0 + (small ? 34 : 66) : T.Y0 - mc * U, E = M.total(P, mc), ex = X(P), oy = T.Y0;
    /* 세로 mc² 은 왼쪽, 가로 pc 는 아래, 빗변 E 는 둘을 잇는다 */
    pen.line(g, [[T.X0, oy], [T.x1 - 4, oy]], '#d5dae4', 1.6); for (let q = 1; q * U < T.x1 - T.X0 - 10; q++) { pen.line(g, [[X(q), oy - 3], [X(q), oy + 5]], '#aab3c0', 1.6); if (!o.quiet && abs(q - P / 2) * U > (small ? 34 : 60)) pen.text(g, `${q}`, X(q), oy + (small ? 13 : 20), small ? 13 : 14, {halo: 0, c: C.mute}); }
    if (!ph) pen.area(g, [[T.X0, oy], [ex, oy], [T.X0, Yt]], pr ? 'rgba(217,67,47,.12)' : 'rgba(63,127,214,.14)');
    if (!ph) { pen.line(g, [[T.X0, oy], [T.X0, Yt]], REST, small ? 5 : 9); if (pr) { const y = mix(oy, Yt, .5); pen.area(g, [[T.X0 - 14, y + 5], [T.X0 + 14, y - 3], [T.X0 + 14, y - 11], [T.X0 - 14, y - 3]], '#fbfafe'); } const q = small ? 7 : 13; pen.line(g, [[T.X0 + q, oy], [T.X0 + q, oy - q], [T.X0, oy - q]], '#8b97a2', 1.6); }
    pen.line(g, [[T.X0, oy], [ex, oy]], MOM, small ? 5 : 9);
    if (!ph) {
      pen.line(g, [[ex, oy], [T.X0, Yt]], OUT, small ? 5 : 9);
      /* 빗변에서 mc² 만큼을 떼고 남은 것이 운동 에너지 */
      if (o.arc && !pr) { const L = hypot(ex - T.X0, oy - Yt), r = mc * U, d = [(ex - T.X0) / L, (oy - Yt) / L], c = [T.X0 + d[0] * r, Yt + d[1] * r]; g.beginPath(); g.arc(T.X0, Yt, r, PI / 2, atan2(d[1], d[0]), true); g.setLineDash([5, 4]); g.strokeStyle = REST; g.lineWidth = small ? 1.8 : 2.6; g.stroke(); g.setLineDash([]); if (L - r > 3) { pen.line(g, [c, [ex, oy]], EN, small ? 5 : 9); if (L - r > (small ? 30 : 60)) { const e = [(c[0] + ex) / 2, (c[1] + oy) / 2]; pen.chip(g, `K ${trim(E - mc, 2)}`, e[0] + (small ? 6 : 12), e[1] - (small ? 17 : 30), small ? 13 : 16, {al: 'left', c: ENT, W: w}); } } }
    } else pen.line(g, [[T.X0, oy - (small ? 7 : 12)], [ex, oy - (small ? 7 : 12)]], OUT, small ? 5 : 9);
    if (!o.quiet) {
      pen.chip(g, ph ? (small ? 'mc² 0' : 'mc² = 0') : `${small ? '' : 'mc² '}${trim(mc, 3)}`, T.X0 - (small ? 5 : 12), ph ? oy - (small ? 26 : 44) : (oy + Yt) / 2 - (pr ? (small ? 28 : 50) : 0), small ? 13 : 16, {al: 'right', c: REST, W: w}); pen.chip(g, `pc ${trim(P, 1)}`, (T.X0 + ex) / 2, oy + (small ? 14 : 28), px, {c: MOM, W: w});
      const mx = mix(T.X0, ex, .5); pen.chip(g, `E ${trim(E, pr ? 3 : 2)}${small ? '' : ' MeV'}`, ph ? mx : pr ? mx + (small ? 8 : 18) : T.X0 + (small ? 8 : 18), ph ? oy - (small ? 27 : 48) : pr ? Yt + (small ? 40 : 80) : Yt - (small ? 12 : 24), px, {al: ph ? 'center' : 'left', c: OUT, W: w});
    }
    return {T, X, U};
  };
  /* 0 과 c 사이 어디쯤으로 나는지 */
  const lane = (g, w, m, v, mc) => { const {small} = m, {x0, x1, y0} = area(m), a = x0 + (small ? 62 : 104), b = x1 - (small ? 58 : 100), y = y0 + (small ? 12 : 26), px = small ? 13 : 16; pen.text(g, '속력', x0 + (small ? 6 : 12), y, px, {al: 'left', c: VEL, w: 600, halo: 0}); pen.box(g, a, y - (small ? 3 : 5), b - a, small ? 6 : 10, 5, '#dde2f0'); pen.box(g, a, y - (small ? 3 : 5), max(4, (b - a) * v), small ? 6 : 10, 5, 'rgba(35,96,196,.55)'); pen.line(g, [[b, y - (small ? 9 : 18)], [b, y + (small ? 9 : 18)]], WALL, small ? 2.4 : 4); const X = a + (b - a) * v; if (mc === 0) gamma(g, X, y, 0, still ? 0 : m.t, small ? .5 : .9); else (mc > 100 ? posi : elec)(g, X, y, small ? 7 : 13); pen.text(g, vc(v), x1 - (small ? 2 : 4), y, px, {al: 'right', c: VEL, w: 600, halo: 0}); };
  const paper = (g, w, h, m) => { room(g, w, h, m, '#f1f0fa', '#fcfbfe'); const {x0, x1, y0, y1} = area(m), d = m.small ? 18 : 30; for (let x = x0; x <= x1; x += d) pen.line(g, [[x, y0], [x, y1]], 'rgba(150,150,200,.13)', 1); for (let y = y1; y >= y0; y -= d) pen.line(g, [[x0, y], [x1, y]], 'rgba(150,150,200,.13)', 1); };
  const triOne = (g, w, h, m) => { paper(g, w, h, m); const k = still ? 1 : ease(clamp((m.t % 6.5 - .5) / 2.4, 0, 1)), p = max(.02, m.s.p * k); tri(g, w, h, m, {p, arc: 1, big: 1.35}); lane(g, w, m, M.speed(p, ME), ME); };
  /* 2-5. 눕지만 끝내 눕지 못하는 빗변 */
  const lay = (g, w, h, m) => {
    const {small} = m, L = [.3, .9, 1.8, 2.8], T = tgeo(m, 3), {X0, Y0} = T, U = T.U, hh = ME * U * 1, px = small ? 13 : 16, n = still ? 4 : min(4, floor((m.t % 8) / 1.1) + 1), sy = min(2, (T.H * .92) / hh); paper(g, w, h, m);
    const top = Y0 - hh * sy; L.slice(0, n).forEach((p, i) => { const ex = X0 + p * U, v = M.speed(p, ME), c = ['#8fa8dc', '#6b8bd0', '#456bbf', OUT][i]; pen.line(g, [[X0, top], [ex, Y0]], c, small ? 3.4 : 6); pen.dot(g, ex, Y0, small ? 4 : 7, MOM); pen.chip(g, vc(round(v * 1000) / 1000), ex, Y0 + (small ? 14 : 28), px, {c: VEL, W: w}); });
    pen.line(g, [[X0, Y0], [X0, top]], REST, small ? 5 : 9); pen.line(g, [[X0, Y0], [T.x1 - 6, Y0]], '#aab3c0', 1.8); pen.chip(g, small ? 'mc²' : 'mc²은 늘 그대로', X0 - (small ? 6 : 12), (Y0 + top) / 2, small ? 13 : 15, {al: 'right', c: REST, W: w}); pen.line(g, [[X0, top], [T.x1 - 6, top]], WALL, small ? 2 : 3, [7, 5]); pen.text(g, small ? '완전히 누우면 c' : '빗변이 완전히 누워야 c가 돼요', T.x1 - 8, top - (small ? 11 : 18), px, {al: 'right', c: WALL, w: 600, halo: 0}); pen.text(g, small ? '속력 = 밑변 ÷ 빗변' : '속력 ÷ c = 밑변 pc ÷ 빗변 E', T.x1 - 8, mix(top, Y0, .32), small ? 14 : 20, {al: 'right', c: VEL, w: 600, halo: 0}); if (!small) pen.text(g, '세로를 두 배로 늘려 그렸어요', T.x1 - 8, mix(top, Y0, .32) + 30, 14, {al: 'right', c: C.soft, halo: 0});
    if (small) pen.text(g, '세로는 늘려 그림', T.x1 - 8, mix(top, Y0, .32) + 19, 13, {al: 'right', c: C.soft, halo: 0});
  };
  /* 2-6. 세 입자, 세 모양 */
  const three = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, px = small ? 13 : 16, gap = small ? 5 : 12, cw = (W - gap * 2) / 3; paper(g, w, h, m);
    [['광자', 0, PHO], ['전자', ME, NEG], ['양성자', M.MP, POS]].forEach(([n, mc, c], i) => {
      const x = x0 + i * (cw + gap), U = cw * .62, a = x + cw * .2, yb = y0 + H * .62, th = small ? 4.5 : 8; card(g, x, y0, cw, H); pen.text(g, n, x + cw / 2, y0 + H * .92, px + 1, {halo: 0, w: 600, c: i === 0 ? GAM : c}); g.save(); g.beginPath(); g.rect(x, y0, cw, H * .7); g.clip();
      if (i === 0) { pen.line(g, [[a, yb], [a + U, yb]], MOM, th); pen.line(g, [[a, yb - th * 1.4], [a + U, yb - th * 1.4]], OUT, th); gamma(g, a + U * (still ? .5 : (m.t * .7) % 1), yb - (small ? 34 : 70), 0, still ? 0 : m.t, small ? .7 : 1.3); }
      else { const top = mc > 100 ? y0 - 20 : yb - mc * U; if (mc > 100) { pen.area(g, [[a, yb], [a + U, yb], [a + U * .9, top], [a, top]], 'rgba(217,67,47,.12)'); pen.line(g, [[a + U, yb], [a + U * .9, top]], OUT, th); pen.line(g, [[a, yb], [a, top]], REST, th); } else { pen.area(g, [[a, yb], [a + U, yb], [a, top]], 'rgba(63,127,214,.14)'); pen.line(g, [[a, yb], [a, top]], REST, th); pen.line(g, [[a + U, yb], [a, top]], OUT, th); } pen.line(g, [[a, yb], [a + U, yb]], MOM, th); }
      g.restore(); if (i === 2) { for (const X of [a + (small ? 14 : 30), a + (small ? 25 : 52)]) pen.arrow(g, X, y0 + H * .3, X, y0 + H * .1, REST, small ? 2.6 : 4); if (!small) pen.text(g, '그림보다 수백 배 높아요', x + cw / 2 + 14, y0 + H * .4, 14, {c: C.soft, halo: 4}); }
      pen.text(g, 'pc 1', a + U / 2, yb + (small ? 12 : 21), px, {halo: 0, c: MOM, w: 600}); pen.text(g, `${small ? '' : '속력 '}${i === 0 ? 'c' : vc(round(M.speed(1, mc) * 1000) / 1000)}`, x + cw / 2, y0 + H * .8, small ? 14 : 19, {halo: 0, c: VEL, w: 600});
    });
  };
  /* 문제: 감마선 하나가 전자와 양전자로 */
  const pair = (g, w, h, m, o) => {
    const {small, s} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, px = small ? 13.5 : 17, cy = y0 + H * .46, cx = x0 + W * .46, on = s.p >= M.PAIR, u = o.wait ? .25 : still ? 1 : clamp(m.t / 1.3, 0, 1), f = o.wait ? 0 : still ? 1 : clamp((m.t - 1.2) / 1.3, 0, 1); room(g, w, h, m);
    pen.box(g, x0, y0, W, H * .88, 12, '#e6ebf5'); g.strokeStyle = '#b8c2d4'; g.lineWidth = small ? 2 : 4; g.beginPath(); g.roundRect(x0, y0, W, H * .88, 12); g.stroke(); const d = 26; for (let i = 0; i < d; i++) pen.dot(g, x0 + 10 + (i * 97.3) % (W - 20), y0 + 10 + (i * 53.7) % (H * .88 - 20), small ? 1.3 : 2.2, 'rgba(120,135,170,.35)');
    glow(g, cx, cy, small ? 22 : 46, '140,150,170', .45); for (const [a, b, c] of [[-1, -.4, '#c96a5a'], [.6, -.9, '#97a3b0'], [.9, .5, '#c96a5a'], [-.3, .9, '#97a3b0'], [0, 0, '#97a3b0']]) pen.ball(g, cx + a * (small ? 5 : 10), cy + b * (small ? 5 : 10), small ? 5 : 10, c); if (!small) pen.text(g, '무거운 원자핵', cx, cy + 40, 14, {c: C.soft});
    const X = mix(x0 + W * .1, cx, u); if (f <= 0 || !on) { const X2 = on || f <= 0 ? X : mix(cx, x1 - 10, f); if (X2 < x1 - 12) gamma(g, X2, cy - (on || f <= 0 ? 0 : small ? 16 : 30) * min(1, f * 6), 0, still ? 0 : m.t, small ? .8 : 1.5); }
    if (on && f > 0) for (const z of [-1, 1]) { const p = [], R = small ? 150 : 330, L = 1.25 * f; for (let i = 0; i <= 40; i++) { const q = L * i / 40, r = R * (1 - q * .38); p.push([cx + r * sin(q) * .95, cy + z * r * (1 - cos(q)) * .85]); } const c = z < 0 ? POS : NEG; pen.line(g, p, c, small ? 2.4 : 4); const e = p.at(-1); (z < 0 ? posi : elec)(g, ...e, small ? 7 : 13); if (f >= 1) pen.text(g, z < 0 ? '양전자' : '전자', e[0] + (small ? 11 : 22), e[1], px, {al: 'left', c, w: 600}); }
    pen.chip(g, `감마선 ${MeV(s.p, 1)}`, x0 + (small ? 6 : 16), y0 + (small ? 14 : 26), px, {al: 'left', c: GAM, W: w}); if (f >= 1 && !on) pen.chip(g, '에너지가 모자라 그냥 지나가요', x1 - (small ? 6 : 16), y0 + H * .88 - (small ? 16 : 30), small ? 13 : 16, {al: 'right', c: C.red, W: w}); pen.text(g, small ? '필요한 에너지 0.511 × 2' : '만들 것: 전자 0.511 MeV + 양전자 0.511 MeV', (x0 + x1) / 2, y1 - (small ? 4 : 8), small ? 13 : 16, {halo: 0, c: C.soft, w: 600});
  };
  /* 문제: 태양 돛 */
  const sail = (g, w, h, m, ans) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, z = small ? .5 : 1, px = small ? 13.5 : 17, dx = ans ? (still ? 30 : min(1, m.t / 5) * W * .12) : 0, sx = x0 + W * .56 + dx, cy = y0 + H * .47; pen.fade(g, 0, 0, w, h, '#c3caee', '#efeaf6', '#fdf3e8'); for (let i = 0; i < 44; i++) pen.dot(g, (i * .618 % 1) * w, (i * .7549 % 1) * h * .7, i % 5 ? 1.1 : 1.9, 'rgba(255,255,255,.9)');
    glow(g, x0 - W * .02, cy, H * .5, '255,206,96', .95); pen.dot(g, x0 - W * .02, cy, H * .2, '#ffe9ac');
    for (let i = 0; i < 6; i++) { const Y = cy + (i - 2.5) * H * .11, u = still ? .3 + i * .1 : (m.t * .5 + i * .37) % 1, a = x0 + W * .16; if (u < .6 || !ans) gamma(g, mix(a, sx - 26 * z, min(1, u / .6)), Y, 0, still ? 0 : m.t, small ? .5 : .9); else gamma(g, mix(sx - 26 * z, a, (u - .6) / .4), Y + (small ? 7 : 13), PI, still ? 0 : m.t, small ? .5 : .9); }
    /* 비스듬히 본 네모 돛 */
    const S = H * .37, q = S * .3; pen.area(g, [[sx - q, cy - S * .8], [sx + q, cy - S], [sx + q, cy + S * .8], [sx - q, cy + S]], '#dfe6f2'); pen.line(g, [[sx - q, cy - S * .8], [sx + q, cy - S], [sx + q, cy + S * .8], [sx - q, cy + S], [sx - q, cy - S * .8]], '#8a97b4', small ? 2 : 3); pen.line(g, [[sx - q, cy - S * .8], [sx + q, cy + S * .8]], '#a7b2c9', 1.6); pen.line(g, [[sx + q, cy - S], [sx - q, cy + S]], '#a7b2c9', 1.6); pen.box(g, sx - 9 * z, cy - 13 * z, 26 * z, 26 * z, 4, '#c9a24e'); 
    if (ans) { pen.arrow(g, sx + q + 12 * z, cy, sx + q + (small ? 52 : 120), cy, MOM, small ? 5 : 9); pen.chip(g, '빛의 운동량', sx + q + (small ? 30 : 70), cy - (small ? 20 : 38), px, {c: MOM, W: w}); } pen.chip(g, '햇빛', x0 + W * .2, cy - H * .37, px, {c: GAM, W: w}); pen.chip(g, '얇은 거울 같은 돛', sx, cy + S + (small ? 16 : 30), px, {W: w});
  };
  /* 문제: LHC 의 양성자와 빛 */
  const lhc = (g, w, h, m, ans) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, px = small ? 13.5 : 17, cx = x0 + W * .5, cy = y0 + H * (ans ? .33 : .42), a = W * .42, b = H * (ans ? .24 : .34); pen.fade(g, 0, 0, w, h, '#dcebd6', '#f6faf1'); for (const [u, v] of [[.12, .06], [.3, .62], [.72, .55], [.95, .12], [.9, .9]]) { g.beginPath(); g.ellipse(x0 + u * W, y0 + v * H, small ? 24 : 54, small ? 8 : 17, 0, 0, 7); g.fillStyle = '#cfe2c6'; g.fill(); }
    if (m.A.x0) { const s = g.createLinearGradient(m.A.x0 - 70, 0, m.A.x0 + 10, 0); s.addColorStop(0, `rgba(${BG},1)`); s.addColorStop(1, `rgba(${BG},0)`); g.fillStyle = `rgb(${BG})`; g.fillRect(0, 0, m.A.x0 - 69, h); g.fillStyle = s; g.fillRect(m.A.x0 - 70, 0, 80, h); }
    for (const [c, l] of [['#8896a5', small ? 8 : 16], ['#dfe6ee', small ? 4 : 9]]) { g.beginPath(); g.ellipse(cx, cy, a, b, 0, 0, 7); g.strokeStyle = c; g.lineWidth = l; g.stroke(); } const t = still ? .6 : m.t * 1.5, P = q => [cx + cos(q) * a, cy + sin(q) * b]; const l = P(t + .1), p = P(t); glow(g, ...l, small ? 13 : 24, '255,190,60', .95); pen.dot(g, ...l, small ? 4 : 7, '#fff1bf'); posi(g, ...p, small ? 7 : 13); pen.text(g, small ? '둘레 27 km' : '둘레 27 km의 가속기', cx, cy - (small ? 9 : 16), px, {w: 600}); pen.text(g, '양성자 6.8 TeV', cx, cy + (small ? 11 : 18), px, {w: 600, c: POS});
    if (ans) { const y = y0 + H * .84; card(g, x0, y - H * .17, W, H * .32); pen.text(g, small ? '1초 뒤 (빛은 30만 km)' : '1초 뒤, 빛이 30만 km를 갔을 때', x0 + (small ? 8 : 20), y - H * .09, small ? 13 : 16, {al: 'left', halo: 0, c: C.soft}); const X1 = x1 - (small ? 26 : 70), X0 = X1 - W * .4, yy = y + H * .06; pen.line(g, [[x0 + (small ? 10 : 24), yy], [X1, yy]], '#d9dee8', small ? 4 : 7); posi(g, X0, yy, small ? 7 : 13); glow(g, X1, yy, small ? 14 : 26, '255,190,60', .95); pen.dot(g, X1, yy, small ? 4.5 : 8, '#ffe7a0'); pen.span(g, X0, yy - (small ? 13 : 25), X1, yy - (small ? 13 : 25), VEL, small ? 2 : 3, small ? 3 : 5); pen.chip(g, '약 3 m', (X0 + X1) / 2, yy - (small ? 13 : 25), px, {c: VEL, W: w}); }
  };

  const energy = {
    k: '질량 에너지', nick: '질량 에너지',
    s: {m: 1, p: .7}, b: {m: 1, p: .7}, act: 'p', cols: '1.1fr 1.15fr 1.25fr',
    n: {
      p: {i: 1, at: [0, 0], n: '운동량', u: 'MeV/c', min: .1, max: 3, step: .1, x0: 0, d: 1, fmt: x => trim(x, 1), c: MOM},
      m: {i: 1, at: [0, 1], n: '입자', opts: PN, c: REST},
      E: {at: [1, .5], n: '전체 에너지 E', u: 'MeV', d: 3, fmt: x => (x > 100 ? trim(x, 3) : trim(x, 2)), c: OUT, f: s => M.total(s.p, RM(s)), lo: s => (round(s.m) === 2 ? 938.29 : 0), hi: s => (round(s.m) === 2 ? 938.306 : 3.4), e: s => `√(${tint(MOM, trim(s.p, 1))}² + ${tint(REST, trim(RM(s), 3))}²)`},
      K: {at: [2, 0], n: '운동 에너지', u: 'MeV', d: 3, fmt: x => trim(x, x < .1 ? 4 : 2), c: EN, t: ENT, f: s => M.kin(s.p, RM(s)), lo: () => 0, e: s => `${tint('#3b4a78', M.total(s.p, RM(s)) > 100 ? trim(M.total(s.p, RM(s)), 4) : trim(M.total(s.p, RM(s)), 2))} − ${tint(REST, trim(RM(s), 3))}`},
      V: {at: [2, 1], n: '속력', c: VEL, fmt: vc, f: s => M.speed(s.p, RM(s)), lo: () => 0, hi: s => (round(s.m) === 2 ? .004 : 1.1), e: s => `${tint(MOM, trim(s.p, 1))} ÷ ${tint('#3b4a78', M.total(s.p, RM(s)) > 100 ? trim(M.total(s.p, RM(s)), 1) : trim(M.total(s.p, RM(s)), 2))}`},
    },
    l: [['p', 'E', '밑변'], ['m', 'E', '높이'], ['E', 'K', '빼거나 나눠요'], ['E', 'V']], fork: 'E',
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '전자와 양전자가 만나<br>사라지면 무엇이 남을까요?', p: '거의 멈춰 있던 전자와 양전자가 만나면 둘 다 없어져요. 그 자리에는 무엇이 남을까요?',
        s: {m: 1, p: .7}, show: [], lit: [], fix: 1, ui: {meet: 1}, ask: ['아무것도 안 남는다', '빛만 남는다', '작은 알갱이가 남는다'],
        a: {h: '빛 둘만 남아요.<br>저마다 0.511 MeV예요', show: [], ui: {meet: 1, ans: 1}, p: ['물질은 없어지지만 빛이 남아요. 멈춰 있던 둘에게서 에너지가 나왔으니, 멈춘 물체도 에너지를 지니고 있었던 거예요.', '맞아요. 멈춰 있던 둘에게서 에너지가 나왔으니, 멈춘 물체도 에너지를 지니고 있었던 거예요.', '알갱이는 하나도 남지 않고 감마선이라는 빛만 남아요. 멈춘 물체도 에너지를 지니고 있었던 거예요.']},
      },
      {
        k: '멈춤', h: '멈춰 있어도<br>mc²만큼은 가지고 있어요', p: '밀어 준 에너지가 (γ − 1)mc²이었지요. 멈춘 몫 하나를 더하면 전체가 딱 <b>E = γmc²</b>이 돼요. 전자의 멈춘 몫은 0.511 MeV이고, 사라질 때 나온 빛의 에너지와 꼭 같아요.',
        s: {m: 1, p: .7}, show: [], lit: ['m'], fix: 1, ui: {rest: 1},
      },
      {
        k: '왜 둘', h: '하나만 나오면<br>운동량이 맞지 않아요', p: '빛도 운동량이 있어요. 처음에 0이었으니 반대쪽으로 둘이 나와야 해요. 병원의 PET는 이 두 빛을 양쪽에서 잡아, 양전자를 내는 약이 모인 곳을 찾아내요.',
        s: {m: 0, p: .5}, show: [], lit: ['p'], fix: 1, ui: {pet: 1},
      },
      {
        k: '세모', h: '운동량과 멈춘 에너지는<br>직각으로 더해져요', p: '밑변 pc, 높이 mc²인 직각삼각형의 빗변이 전체 에너지예요. pc = γmvc이고 γ²(1 − v²/c²) = 1이라서 피타고라스의 식이 돼요. 빗변에서 mc²을 뺀 주황이 운동 에너지예요. <b>E² = (pc)² + (mc²)²</b>',
        s: {m: 1, p: .7}, show: ['E', 'K'], lit: ['p', 'm', 'E', 'K'], fix: 1, ui: {tri: 1},
      },
      {
        k: '빗변', h: '아무리 밀어도 빗변은<br>완전히 눕지 못해요', p: '속력은 빗변이 누운 정도예요. 운동량을 늘리면 점점 눕지만 높이 mc²이 남아 있어요. 그래서 질량이 있는 것은 c에 닿지 못해요.',
        s: {m: 1, p: 2.8}, b: {m: 1, p: .7}, show: ['E', 'K', 'V'], lit: ['p', 'E', 'V'], fix: 1, ui: {lay: 1},
      },
      {
        k: '세 모양', h: '같은 운동량이어도<br>세모의 모양이 달라요', p: '빛은 질량이 없어 납작해요. 그래서 E = pc이고 언제나 c로 가요. 양성자는 바늘처럼 뾰족해서 에너지가 거의 모두 mc²이고 느려요.',
        s: {m: 1, p: 1}, b: {m: 1, p: .7}, fix: 1, ui: {three: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => [`빛은 운동량이 곧 에너지예요.<br>언제나 c로 가요`, `전체 ${trim(M.total(s.p, ME), 2)} MeV 가운데<br>0.511은 멈춘 몫이에요`, '양성자의 에너지는<br>거의 모두 멈춘 몫이에요'][round(s.m)], p: '밑변의 끝을 끌거나 막대를 움직여 보세요. 양성자의 높이는 너무 길어서 가운데를 잘라 그렸어요. <b>E² = (pc)² + (mc²)²</b>',
        s: {m: 1, p: 1.5}, b: {m: 1, p: .7}, ui: {tri2: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: 'pc가 1.2 MeV인 전자의<br>전체 에너지는?', p: '전자의 mc²은 약 0.5 MeV예요.',
            s: {m: 1, p: 1.2}, b: {m: 1, p: 1.2}, show: [], fix: 1, ui: {tri2: 1, quiet: 1}, after: {quiet: 0}, ask: ['0.7 MeV', '1.3 MeV', '1.7 MeV'], ok: 1,
            yes: '맞았어요. 1.3 MeV예요', yp: '1.2² + 0.5² = 1.44 + 0.25 = 1.69이고 √1.69 = 1.3이에요. 운동 에너지는 1.3 − 0.5 = 0.8 MeV예요.',
            why: ['두 값을 뺀 것 같아요. 빗변은 두 변보다 길어요.', '', '두 값을 그냥 더했어요. 직각으로 놓인 두 변이라 제곱해서 더해요.'],
          },
          {
            h: '감마선으로 전자와 양전자를<br>만들어 보세요', p: '이번에는 거꾸로예요. 무거운 원자핵 곁에서 빛이 물질로 바뀌어요. 핵이 남는 운동량을 받아 줘요. 필요한 가장 적은 에너지를 맞춰 보세요.',
            s: {m: 0, p: .5}, b: {m: 0, p: .5}, show: [], fix: ['m'], ui: {pair: 1, wait: 1}, btn: '감마선 쏘기', throw: m => { m.t = 0; return 2.7; }, after: {pair: 1, wait: 0}, then: m => { m.t = 9; },
            ok: m => abs(m.s.p - 1.1) < .01, yes: '맞았어요. 1.1 MeV예요', yp: '전자와 양전자의 멈춘 에너지는 0.511 × 2 = 1.022 MeV예요. 1.0으로는 모자라고 1.1이면 돼요. 남는 0.078 MeV는 둘의 운동 에너지가 돼요.',
            no: ({s}) => (s.p < M.PAIR ? `${trim(s.p, 1)} MeV로는 두 입자의 멈춘 에너지에 못 미쳐요.` : '만들어졌지만 에너지가 남아요. 더 적은 에너지로도 돼요.'),
          },
          {
            h: '질량이 없는 빛이<br>돛을 밀 수 있을까요?', p: '우주에서 커다란 거울 같은 돛을 펴고 햇빛을 받아요. 공기는 없어요.',
            s: {m: 0, p: 1}, b: {m: 0, p: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {sail: 1}, after: {ans: 1}, then: m => { m.t = 0; }, ask: ['질량이 없어 못 민다', '운동량이 있어 민다', '돛이 뜨거워져야 민다'], ok: 1,
            yes: '맞았어요. 빛도 밀어요', yp: '빛은 p = E/c만큼 운동량이 있어요. 되튕기면 2배를 줘요. 2010년 일본의 이카로스가 한 변 14 m인 돛으로 정말 빨라졌어요. 미는 힘은 약 0.001 N으로 아주 작아요.',
            why: ['p = mv로만 보면 그래요. 납작한 세모에서 밑변의 길이는 0이었나요?', '', '뜨거워지지 않아도 빛이 튕기는 것만으로 운동량을 받아요.'],
          },
          {
            h: 'LHC의 양성자는 빛과 1초를<br>겨루면 얼마나 뒤질까요?', p: '에너지가 6.8 TeV(680만 MeV)예요. 멈춘 에너지 938 MeV로 나누면 γ가 나와요. 1 − v/c는 1 ÷ 2γ²쯤이에요.',
            s: {m: 2, p: 3}, b: {m: 2, p: 3}, show: [], lit: [], keep: 1, fix: 1, ui: {lhc: 1}, after: {ans: 1}, ask: ['약 3 m', '약 3 km', '약 300 km'], ok: 0,
            yes: '맞았어요. 약 3 m예요', yp: 'γ = 6,800,000 ÷ 938 = 약 7250이에요. 1 ÷ (2 × 7250²) = 9.5×10⁻⁹이니, 30만 km에 곱하면 2.9 m쯤이에요.',
            why: ['', '1000배 크게 셈했어요. 30만 km는 3×10⁸ m예요.', 'γ를 제곱하지 않은 것 같아요. 7250을 두 번 곱해서 나눠요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const T = tgeo(m, 3.05); return [{id: 'p', x: T.X0 + m.s.p * T.U, y: T.Y0, r: 32}]; },
    pull(m, id, x) { const T = tgeo(m, 3.05); m.set({p: clamp(round((x - T.X0) / T.U * 10) / 10, .1, 3)}, 'p'); },
    draw(g, w, h, m) {
      const {ui, small} = m;
      if (ui.meet) meet(g, w, h, m, ui.ans); else if (ui.rest) blocks(g, w, h, m); else if (ui.pet) pet(g, w, h, m); else if (ui.tri) triOne(g, w, h, m); else if (ui.lay) lay(g, w, h, m); else if (ui.three) three(g, w, h, m);
      else if (ui.pair) pair(g, w, h, m, ui); else if (ui.sail) { sail(g, w, h, m, ui.ans); if (m.A.x0) { const x = m.A.x0, s = g.createLinearGradient(x - 70, 0, x + 10, 0); s.addColorStop(0, `rgba(${BG},1)`); s.addColorStop(1, `rgba(${BG},0)`); g.fillStyle = `rgb(${BG})`; g.fillRect(0, 0, x - 69, h); g.fillStyle = s; g.fillRect(x - 70, 0, 80, h); } } else if (ui.lhc) lhc(g, w, h, m, ui.ans);
      else { paper(g, w, h, m); const B = ui.k ? 3.05 : 1.7; tri(g, w, h, m, {arc: !ui.quiet, big: B, quiet: ui.quiet}); if (!ui.quiet) lane(g, w, m, M.speed(m.s.p, RM(m.s)), RM(m.s)); if (ui.quiet) { const T = tgeo(m, B); pen.text(g, '1.2', T.X0 + .6 * T.U, T.Y0 + (small ? 15 : 28), small ? 14 : 18, {c: MOM, w: 600}); pen.text(g, '0.5', T.X0 - (small ? 18 : 30), T.Y0 - .25 * T.U, small ? 14 : 18, {c: REST, w: 600}); pen.text(g, 'E = ?', T.X0 + .72 * T.U, T.Y0 - .33 * T.U - (small ? 10 : 20), small ? 15 : 22, {al: 'left', c: OUT, w: 600}); } }
      for (const k of energy.knobs(m)) pen.knob(g, k.x, k.y, MOM, 'x', m.hot === k.id || m.hold === k.id, small ? 10 : 13);
    },
  };
  Flow.add('I3-09', {parts: [push, energy]});
})();
