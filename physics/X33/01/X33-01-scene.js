/* X33-01 페르미 분포와 보스 분포: ① 알갱이 둘과 칸 셋으로 세 규칙을 세고, 한 칸의 평균 채움 n̄ = 1/(e^{(ε−μ)/kT} ± 1) 까지 ② 식은 보손이 바닥 칸에 몰리는 온도와 비율.
   칸이 차고 비는 모습은 그 평균에 맞춘 난수로 그린다. ②는 고른 상자에 든 서로 밀지 않는 루비듐 기체. 계산은 X33-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.X33_01;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, exp, hypot} = Math, TAU = PI * 2;
  const SHADE = 'rgba(110,84,40,.17)', BGA = '247,238,220', BGB = '253,251,246';
  const TEMP = C.red, FILL = C.orange, FILLT = C.orangeT, MU = C.green, GREY = '#8b97a2', KINDC = '#7b5a2e', XC = C.plum, EC = C.blue;
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = SHADE; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const frame = (g, x, y, w, h, r, c, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); };
  const oval = (g, x, y, a, b, c, q = 0) => { g.beginPath(); g.ellipse(x, y, max(0, a), max(0, b), q, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w, dash) => { g.beginPath(); g.arc(x, y, max(0, r), 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const faint = (g, a, f) => { if (a < .01) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  const lerp = (p, q, k) => `rgb(${[0, 1, 2].map(i => round(mix(p[i], q[i], clamp(k, 0, 1)))).join()})`;
  /* 바탕. 넓은 화면에서 글이 놓이는 쪽은 아래 색으로 덮는다 */
  const back = (g, w, h, m, a = BGA, b = BGB) => {
    pen.fade(g, 0, 0, w, h, `rgb(${a})`, `rgb(${b})`);
    const x0 = m.A.x0;
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 8, 0);
    s.addColorStop(0, `rgba(${b},1)`); s.addColorStop(1, `rgba(${b},0)`);
    g.fillStyle = `rgb(${b})`; g.fillRect(0, 0, x0 - 69, h); g.fillStyle = s; g.fillRect(x0 - 70, 0, 78, h);
  };
  /* 그림이 들어갈 자리. tall 은 판을 그리는 높이의 위 끝(넓은 화면에서 너무 길쭉해지지 않게) */
  const room = (m, tall = 999) => { const {w, h, A, small} = m, x = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 26), y0 = A.y0 + (small ? 0 : 14), y1 = h - (small ? 6 : 24), H = min(tall, y1 - y0); return {x, y: y0 + (y1 - y0 - H) / 2, w: x1 - x, h: H}; };
  const split = (R, m, k) => { const gap = m.small ? 6 : 16, a = (R.w - gap) * k; return [{...R, w: a}, {x: R.x + a + gap, y: R.y, w: R.w - a - gap, h: R.h}]; };
  const px = m => (m.small ? 13 : 15);
  /* 위첨자가 있는 글: 10^{23}, 아래첨자: T_{c} */
  const cut = t => t.split(/([\^_]\{[^}]*\})/).filter(Boolean).map(a => (/^[\^_]\{/.test(a) ? {t: a.slice(2, -1), up: a[0] === '^' ? -1 : 1} : {t: a}));
  const richW = (g, t, p, w = 600) => cut(t).reduce((z, a) => z + pen.wide(g, a.t, a.up ? p * .7 : p, w), 0);
  const rich = (g, t, x, y, p, o = {}) => {
    const W = richW(g, t, p, o.w || 400), L = cut(t);
    let X = o.al === 'left' ? x : o.al === 'right' ? x - W : x - W / 2;
    for (const a of L) { const q = a.up ? p * .7 : p; pen.text(g, a.t, X, a.up ? y + p * (a.up < 0 ? -.34 : .28) : y, q, {...o, al: 'left'}); X += pen.wide(g, a.t, q, o.w || 400); }
    return W;
  };
  const pill = (g, m, t, x, y, c, o = {}) => {
    const p = m.small ? o.ps || 13 : o.px || 16, W = richW(g, t, p) + p * 1.1, h = p * 1.75;
    let X = o.al === 'left' ? x : o.al === 'right' ? x - W : x - W / 2;
    X = clamp(X, 5, m.w - W - 5);
    g.save(); g.shadowColor = SHADE; g.shadowBlur = 6; g.shadowOffsetY = 1.5; pen.box(g, X, y - h / 2, W, h, h * .26, '#fff'); g.restore();
    rich(g, t, X + p * .55, y + .5, p, {al: 'left', w: 600, halo: 0, c});
    return {x: X, w: W, h};
  };
  const note = (g, m, t, x, y, al = 'right') => rich(g, t, x, y, m.small ? 13 : 14, {al, c: C.soft, halo: 4});
  /* 그래프 판. o: x [처음, 끝], y [처음, 끝], xt·yt 눈금 [[값, 글]], xn·yn 축 이름, xc·yc 색 */
  const axes = (g, m, Q, o) => {
    const {small} = m, p = px(m), l = o.l ?? (small ? 30 : 54), r = small ? 12 : 26, t = o.t ?? (small ? 27 : 50), b = o.b ?? (small ? 36 : 54), [x0, x1] = o.x, [y0, y1] = o.y;
    const X = v => Q.x + l + (Q.w - l - r) * (v - x0) / (x1 - x0), Y = v => Q.y + Q.h - b - (Q.h - t - b) * (v - y0) / (y1 - y0);
    if (!o.bare) card(g, Q.x, Q.y, Q.w, Q.h);
    for (const [v, s] of o.yt || []) { pen.line(g, [[X(x0), Y(v)], [X(x1), Y(v)]], '#ebeaee', 1.2); rich(g, s, X(x0) - (small ? 5 : 9), Y(v), p, {al: 'right', halo: 0, c: C.soft}); }
    for (const [v, s] of o.xt || []) { pen.line(g, [[X(v), Y(y0)], [X(v), Y(y0) + 4]], '#98a2ac', 1.4); rich(g, s, X(v), Y(y0) + (small ? 11 : 17), p, {halo: 0, c: C.soft}); }
    pen.line(g, [[X(x0), Y(y1)], [X(x0), Y(y0)], [X(x1), Y(y0)]], '#8b97a2', 1.8);
    if (o.yn) rich(g, o.yn, Q.x + (small ? 7 : 14), Q.y + (small ? 13 : 24), p, {al: 'left', halo: 0, w: 600, c: o.yc || C.soft});
    if (o.xn) rich(g, o.xn, Q.x + Q.w - (small ? 7 : 14), Q.y + Q.h - (small ? 9 : 15), p, {al: 'right', halo: 0, w: 600, c: o.xc || C.soft});
    /* f 를 a 부터 b 까지 촘촘히 잇는다 */
    const path = (f, a, c, n = 160) => Array.from({length: n + 1}, (_, i) => { const v = a + (c - a) * i / n; return [X(v), Y(f(v))]; });
    return {X, Y, path, x0: X(x0), x1: X(x1), y0: Y(y0), y1: Y(y1)};
  };
  const mark = (g, m, x, y, c, r = 1) => { const q = (m.small ? 5 : 8.5) * r; pen.dot(g, x, y, q, '#fff'); pen.dot(g, x, y, q * .74, c); };
  /* 탄성 충돌하는 알갱이들(질량이 같은 공). v 는 대표 빠르기(px/초), now 는 장면의 시각. wall 이 1 이면 가운데에 칸막이가 있다 */
  const swarm = (m, id, W, H, n, r, v, now, wall) => {
    const k = `${n}|${round(r)}|${m.small}`, rn = (i, q) => { const z = sin(i * 12.9898 + q * 78.233 + 4.1) * 43758.5453; return z - floor(z); };
    let G = m.mem[id];
    if (!G || G.k !== k) {
      const c = wall ? n / 2 : max(1, round(sqrt(n * W / H))), q = Math.ceil(n / c);
      G = m.mem[id] = {k, t: now, L: Array.from({length: n}, (_, i) => { const a = rn(i, 3) * 6.2832, s = .55 + .9 * rn(i, 4); return {x: clamp(W * ((i % c) + .5 + .5 * (rn(i, 1) - .5)) / c, r, max(r, W - r)), y: clamp(H * (floor(i / c) + .5 + .5 * (rn(i, 2) - .5)) / q, r, max(r, H - r)), u: cos(a) * s, w: sin(a) * s, i}; })};
    }
    let e = clamp(now - G.t, 0, .06);
    G.t = now;
    for (; e > 1e-6; e -= .02) {
      const d = min(e, .02) * v;
      for (const p of G.L) { p.x += p.u * d; p.y += p.w * d; if (p.x < r) { p.x = r; p.u = abs(p.u); } if (p.x > W - r) { p.x = W - r; p.u = -abs(p.u); } if (p.y < r) { p.y = r; p.w = abs(p.w); } if (p.y > H - r) { p.y = H - r; p.w = -abs(p.w); } if (wall) { if (!p.s) p.s = p.x < W / 2 ? -1 : 1; if (p.s < 0 && p.x > W / 2 - r) { p.x = W / 2 - r; p.u = -abs(p.u); } if (p.s > 0 && p.x < W / 2 + r) { p.x = W / 2 + r; p.u = abs(p.u); } } else p.s = 0; }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = G.L[i], b = G.L[j], x = b.x - a.x, y = b.y - a.y, D = x * x + y * y; if (D > 4 * r * r || D < 1e-6) continue; const s = sqrt(D), nx = x / s, ny = y / s, q = (a.u - b.u) * nx + (a.w - b.w) * ny, o = (2 * r - s) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; if (q > 0) { a.u -= q * nx; a.w -= q * ny; b.u += q * nx; b.w += q * ny; } }
    }
    return G.L;
  };
  const KN = ['페르미온', '보손', '고전'], KC = ['#2f6fc4', '#d9640c', '#6d7a86'], KT = ['#2a63b0', FILLT, '#5d6974'];
  const rn = (i, q) => { const z = sin(i * 12.9898 + q * 78.233 + 1.7) * 43758.5453; return z - floor(z); };
  const rgba = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
  const cell = (g, x, y, w, h, c = '#d9cfba', f = '#fffdf8') => { pen.box(g, x, y, w, h, min(w, h) * .16, f); frame(g, x, y, w, h, min(w, h) * .16, c, max(1.2, min(w, h) * .05)); };
  const AB = ['가', '나'], ABC = ['#2f6fc4', '#c23a2b'], SAME = '#8a7350';
  /* 한 칸에서 k 개 가운데 j 째 알갱이의 자리 */
  const spot = (x, w, j, k) => x + w / 2 + (k > 1 ? (j - (k - 1) / 2) * w * .42 : 0);
  /* 칸 셋에 알갱이 둘: a = [첫째의 칸, 둘째의 칸]. tag 는 이름표의 진하기 */
  const trio = (g, x, y, s, a, tag, o = {}) => {
    const r = o.r || s * .25, both = a[0] === a[1]; for (let i = 0; i < 3; i++) cell(g, x + i * s * 1.08, y - s / 2, s, s, both && i === a[0] && o.hi ? FILL : '#d9cfba', both && i === a[0] && o.hi ? '#fdeeda' : '#fffdf8');
    [0, 1].forEach(j => { const X = spot(x + a[j] * s * 1.08, s, j, both ? 2 : 1); pen.ball(g, X, y, r, SAME); faint(g, tag, () => { pen.ball(g, X, y, r, ABC[j]); if (r > 8) pen.text(g, AB[j], X, y + .5, r * 1.15, {halo: 0, c: '#fff', w: 700}); }); });
  };

  /* ══ 1. 칸 채우기 ══ */
  const X1 = s => M.gapE(s.e, round(s.kind)) / (M.KM * s.T), F1 = s => M.fill(X1(s), round(s.kind));
  /* 1-1. 이름표가 있는 둘과 없는 둘 */
  const meeting = (g, m, done) => {
    const {small, mem} = m, R = room(m, 570), gap = small ? 6 : 18, W = (R.w - gap) / 2, t = still ? 7.5 : mem.ph % 9;
    [0, 1].forEach(i => {
      const x = R.x + i * (W + gap), L = i ? M.ways(1) : M.ROWS, n = L.length, step = i ? 1.05 : .7, q = clamp(t / step, 0, n - .001), j = floor(q), v = ease((q - j) * 2.6), hid = i && !done, cx = x + W / 2; card(g, x, R.y, W, R.h); pen.text(g, i ? '이름표 없음' : '이름표 있음', cx, R.y + (small ? 15 : 30), small ? 14 : 20, {halo: 0, w: 600, c: i ? SAME : ABC[0]});
      const s = min(W / (small ? 3.7 : 4), R.h * .24), x0 = cx - s * 1.58, y = R.y + R.h * .31, cur = L[j], old = L[max(0, j - 1)];
      for (let c = 0; c < 3; c++) cell(g, x0 + c * s * 1.08, y - s / 2, s, s, !hid && v > .9 && cur[0] === cur[1] && c === cur[0] ? FILL : '#d9cfba', !hid && v > .9 && cur[0] === cur[1] && c === cur[0] ? '#fdeeda' : '#fffdf8');
      const r = s * .24; if (hid) { [0, 1].forEach(k => pen.ball(g, cx + (k ? 1 : -1) * s * (.5 + .1 * sin(mem.ph * 1.7)), y + s * (.78 + .05 * sin(mem.ph * 2.6 + k * 2)) + r, r, SAME)); }
      else [0, 1].forEach(k => { const at = a => spot(x0 + a[k] * s * 1.08, s, k, a[0] === a[1] ? 2 : 1), A = at(old), B = at(cur), X = mix(A, B, v), Y = y - sin(PI * v) * (abs(A - B) > s * .6 ? s * .34 : 0); pen.ball(g, X, Y, r, i ? SAME : ABC[k]); if (!i && r > 9) pen.text(g, AB[k], X, Y + .5, r * 1.1, {halo: 0, c: '#fff', w: 700}); });
      const ty = R.y + R.h * .53, rows = 3, cw = (W - (small ? 8 : 40)) / 3, rh = (R.h * .32) / rows, ms = min(cw / 3.6, rh * .8);
      if (!hid) L.forEach((a, k) => { const on = still || q >= k + .4 || t > step * n - .1, X = cx + ((k % 3) - 1) * cw - ms * 1.58, Y = ty + (floor(k / 3) + .5) * rh; if (on) trio(g, X, Y, ms, a, i ? 0 : 1, {hi: 1, r: ms * .25}); }); else { pen.text(g, '몇 번이나 만날까요?', cx, ty + rh * 1.5, small ? 13 : 18, {halo: 0, c: C.soft}); }
      const all = t > step * n - .1 || still; pen.text(g, hid ? '?가지 가운데 ?가지' : all ? `${n}가지 가운데 3가지` : `지금까지 ${j + 1}가지`, cx, R.y + R.h - (small ? 15 : 34), small ? 13.5 : 21, {halo: 0, w: 600, c: hid || !all ? C.soft : FILLT});
    });
  };
  /* 1-2. 9 → 6 → 3 */
  const counting = (g, m) => {
    const {small} = m, R = room(m, 590), gap = small ? 5 : 16, W = (R.w - gap * 2) / 3, t = still ? 8 : m.t % 9.6, tag = 1 - ease((t - 1.5) / .9), join = ease((t - 2.6) / 1.2), drop = ease((t - 4.4) / 1), back1 = ease((t - 9.1) / .5), top = small ? 27 : 52, bot = small ? 27 : 54, rh = (R.h - top - bot) / 9, s = min(W / 3.9, rh * .82);
    [2, 1, 0].forEach((k, c) => {
      const x = R.x + c * (W + gap), x0 = x + W / 2 - s * 1.58, y0 = R.y + top; card(g, x, R.y, W, R.h); pen.text(g, ['구별되는 둘', '보손', '페르미온'][c], x + W / 2, R.y + (small ? 14 : 28), small ? 13 : 19, {halo: 0, w: 600, c: KT[k]});
      faint(g, 1 - back1 * .999, () => M.ROWS.forEach((a, i) => { const pair = i > 2, second = pair && !(i % 2), same = !pair; let y = y0 + (i + .5) * rh, al = 1; if (k < 2) { if (second) { y -= rh * join; al = 1 - join; } if (pair) { const slot = 3 + floor((i - 3) / 2); y = mix(y, y0 + (slot + .5) * rh, join); } if (k === 0 && same) al = 1 - drop; if (k === 0 && pair) y -= rh * 3 * ease((t - 5.2) / .8); } if (second && al < .02) return; faint(g, al, () => trio(g, x0, y, s, a, k === 2 ? 1 : tag, {hi: k === 2 || tag < .5, r: s * (small ? .27 : .26)})); }));
      const n = k === 2 || join < .9 ? 9 : k === 1 || drop < .9 ? 6 : 3, on = k === 2 || (k === 1 ? join > .9 : drop > .9); pen.text(g, `${n}가지`, x + W / 2, R.y + R.h - (small ? 14 : 28), small ? 17 : 27, {halo: 0, w: 700, c: on ? KT[k] : '#b9b1a1'});
    });
  };
  /* 1-3. 한 칸을 들락날락하는 입자와 가중치 */
  const draws = (i, k, w) => { const u = rn(i, 40 + k); if (!k) return u < w / (1 + w) ? 1 : 0; return min(5, floor(Math.log(1 - u) / Math.log(w))); };
  const weigh = (g, m) => {
    const {small, mem} = m, R = room(m, 590), gap = small ? 8 : 18, hh = (R.h - gap) / 2, w = .5, step = .95, j = floor(mem.ph / step), v = ease((mem.ph / step - j) * 2.2);
    [0, 1].forEach(k => {
      const y = R.y + k * (hh + gap), N = k ? 6 : 2, n1 = still ? 1 : draws(j + 1, k, w), n0 = still ? 1 : draws(j, k, w), bw = min(hh * .62, R.w * .2), bx = R.x + (small ? 64 : 150), by = y + hh - bw - (small ? 9 : 22); card(g, R.x, y, R.w, hh); pen.text(g, KN[k], R.x + (small ? 8 : 24), y + (small ? 14 : 30), small ? 14 : 20, {al: 'left', halo: 0, w: 600, c: KT[k]}); pen.text(g, '칸 하나', R.x + (small ? 8 : 24), by + bw / 2, px(m), {al: 'left', halo: 0, c: C.soft});
      pen.box(g, bx, by, bw, bw, 6, '#fffaf0'); pen.line(g, [[bx, by], [bx, by + bw], [bx + bw, by + bw], [bx + bw, by]], '#b49a6a', small ? 2.4 : 4); const r = bw * (k ? .145 : .2), pos = i => (k ? [bx + bw * (.24 + .26 * (i % 3)), by + bw - r * 1.5 - floor(i / 3) * r * 2.3] : [bx + bw / 2, by + bw * .56]);
      for (let i = 0; i < 6; i++) { const a = i < n0 ? 1 : 0, b = i < n1 ? 1 : 0, q = mix(a, b, v); if (q < .02) continue; const [X, Y] = pos(i); faint(g, q, () => pen.ball(g, X, Y - (1 - q) * bw * .9, r, KC[k])); }
      const gx = bx + bw + (small ? 20 : 70), gw = R.x + R.w - gx - (small ? 72 : 190), gy = y + hh - (small ? 21 : 46), gh = hh - (small ? 42 : 84), cw = gw / 6, now = v > .5 ? n1 : n0; pen.line(g, [[gx, gy], [gx + gw, gy]], '#8b97a2', 1.6);
      for (let i = 0; i < N; i++) { const h = gh * w ** i, X = gx + cw * (i + .5); pen.box(g, X - cw * .33, gy - h, cw * .66, h, 3, i === now ? KC[k] : rgba(KC[k], .3)); pen.text(g, `${i}`, X, gy + (small ? 11 : 20), px(m), {halo: 0, c: i === now ? KT[k] : C.soft, w: i === now ? 700 : 400}); pen.text(g, ['1', '½', '¼', '⅛', '', ''][i], X, gy - h - (small ? 9 : 16), small ? 13 : 17, {halo: 0, w: 600, c: KT[k]}); }
      if (!k) pen.text(g, '둘은 안 돼요', gx + cw * 2.2, gy - (small ? 12 : 22), px(m), {al: 'left', halo: 0, c: C.soft}); pen.text(g, '개', gx + gw + (small ? 3 : 8), gy + (small ? 11 : 20), px(m), {al: 'left', halo: 0, c: C.soft});
      const ax = R.x + R.w - (small ? 30 : 78); pen.text(g, '평균', ax, y + hh * .34, px(m), {halo: 0, c: C.soft}); pen.text(g, k ? '1개' : '⅓개', ax, y + hh * .6, small ? 19 : 32, {halo: 0, w: 700, c: KT[k]});
    });
  };
  /* 1-4. 전자가 찬 칸들과 그 비율. o: T, hide, row(눈여겨볼 에너지), span */
  const electrons = (g, m, T, o = {}) => {
    const {small, mem} = m, R = room(m, 590), [L, Q] = split(R, m, small ? .5 : .52), E = o.span || 170, n = o.rows || (small ? 15 : 17), nc = small ? 11 : 16, D = axes(g, m, Q, {x: [0, 1.06], y: [-E, E], xt: [[0, '0'], [.5, '½'], [1, '1']], yt: [], yn: small ? '칸의 에너지' : '칸의 에너지 ε', xn: '찬 비율', xc: FILLT, l: small ? 12 : 24}); card(g, L.x, L.y, L.w, L.h);
    const l = small ? 20 : 46, w = (L.w - l - (small ? 8 : 22)) / nc, dy = (D.y0 - D.y1) / n, r = min(w, dy) * .4, step = .8, x0 = L.x + l, Ym = D.Y(0);
    pen.line(g, [[L.x + (small ? 16 : 36), Ym], [L.x + L.w, Ym]], MU, small ? 1.6 : 2.4, [6, 4]);
    for (let i = 0; i < n; i++) { const e = E * (1 - 2 * (i + .5) / n), f = M.fill(e / (M.KM * T), 0), y = D.Y(e), sel = o.row != null && abs(e - o.row) < E / n + .01; if (sel) pen.box(g, L.x + 3, y - dy * .5, L.w - 6, dy, 4, 'rgba(217,100,12,.16)'); for (let c = 0; c < nc; c++) { const k = i * 31 + c, p = mem.ph / step + rn(k, 2), j = floor(p), v = still ? 1 : ease((p - j) * 2), a = rn(k, 11 + j % 97) < f ? 1 : 0, b = rn(k, 12 + j % 97) < f ? 1 : 0, q = o.hide && sel ? 0 : mix(a, b, v), X = x0 + (c + .5) * w; pen.dot(g, X, y, r, '#efe8da'); if (q > .02) faint(g, q, () => pen.ball(g, X, y, r, KC[0])); } if (o.hide && sel) pen.text(g, '몇 칸이 찰까요?', x0 + nc * w / 2, y, small ? 13 : 17, {w: 600, c: FILLT, halo: 5}); }
    pen.text(g, 'μ', L.x + (small ? 9 : 20), Ym, small ? 15 : 22, {halo: 0, w: 700, c: MU}); pen.line(g, [[D.x0, Ym], [D.x1, Ym]], MU, small ? 1.6 : 2.4, [6, 4]);
    const P = []; for (let i = 0; i <= 160; i++) { const e = -E + 2 * E * i / 160; P.push([D.X(M.fill(e / (M.KM * T), 0)), D.Y(e)]); } if (!o.hide) { pen.area(g, [[D.x0, D.y0], ...P, [D.x0, D.y1]], 'rgba(47,111,196,.12)'); pen.line(g, P, KC[0], small ? 2.6 : 4.2); }
    const kt = M.KM * T, kx = D.X(.8); if (!o.bare) { const h = Ym - D.Y(kt); pen.line(g, [[kx, Ym], [kx, Ym - h]], TEMP, small ? 3 : 5); pen.text(g, 'kT', kx + (small ? 7 : 12), Ym - max(h / 2, small ? 13 : 22), small ? 13 : 18, {al: 'left', w: 600, c: TEMP, halo: 4}); } return {D, L, Ym};
  };
  const warm = (g, m) => { const T = still ? 600 : key(m.t, [[0, 60], [1, 60], [4.2, 900], [7, 900], [8.4, 60]]), {D} = electrons(g, m, T); pill(g, m, `${num(round(T / 10) * 10)} K`, D.X(.66), D.Y(138), TEMP, {px: 20, ps: 15}); };
  /* 1-5. μ 가 바닥 칸에 다가갈 때의 보손 */
  const crowd = (g, m) => {
    const {small} = m, R = room(m, 590), mu = still ? -4 : key(m.t, [[0, -90], [.9, -90], [5, -4], [7.8, -4], [8.9, -90]]), kt = M.KM * 300, n = 6, de = 30, l = small ? 40 : 96, E0 = -97, E1 = 168, Y = e => R.y + R.h - (small ? 12 : 26) - (R.h - (small ? 42 : 88)) * (e - E0) / (E1 - E0), x0 = R.x + l, dy = Y(0) - Y(de), r = min(dy * .38, (R.w - l - 60) / 9 / 2.2), x1 = R.x + R.w - (small ? 52 : 120); card(g, R.x, R.y, R.w, R.h);
    pen.text(g, small ? '칸의 에너지' : '칸의 에너지 ε', R.x + (small ? 8 : 22), R.y + (small ? 13 : 28), px(m), {al: 'left', halo: 0, w: 600, c: C.soft}); pen.text(g, small ? '평균' : '평균 개수', R.x + R.w - (small ? 10 : 26), R.y + (small ? 13 : 28), px(m), {al: 'right', halo: 0, w: 600, c: FILLT});
    for (let i = 0; i < n; i++) { const e = i * de, v = M.fill((e - mu) / kt, 1), y = Y(e); pen.line(g, [[x0, y + r * 1.15], [x1, y + r * 1.15]], i ? '#cdbf9f' : '#8a7350', i ? 1.6 : small ? 2.4 : 4); for (let j = 0; j < Math.ceil(v); j++) faint(g, min(1, v - j), () => pen.ball(g, x0 + r * 1.5 + j * r * 2.3, y, r, KC[1])); pen.text(g, num(v, v < .095 ? 2 : 1), R.x + R.w - (small ? 12 : 30), y, small ? 13 : 18, {al: 'right', halo: 0, w: i ? 400 : 700, c: i ? C.soft : FILLT}); }
    pen.text(g, small ? '바닥' : '바닥 칸', x0 - (small ? 5 : 14), Y(0), px(m), {al: 'right', halo: 0, w: 600, c: '#7b5a2e'}); const ym = max(Y(mu), Y(0) + r * 1.15 + 2); pen.line(g, [[x0, ym], [x1, ym]], MU, small ? 2 : 3.2, [7, 5]); pen.text(g, 'μ', x1 + (small ? 9 : 20), ym + (small ? 3 : 4), small ? 16 : 24, {halo: 0, w: 700, c: MU});
  };
  /* 1-6. 셋이 같아지는 곳 */
  const merge = (g, m) => {
    const {small} = m, R = room(m, 580), [Q, L] = split(R, m, small ? .58 : .6), x = still ? 3 : key(m.t, [[0, .5], [1.2, .5], [5.4, 4], [7.8, 4], [8.8, .5]]), D = axes(g, m, Q, {x: [0, 5], y: [0, 2], xt: [1, 2, 3, 4, 5].map(v => [v, `${v}`]), yt: [[1, '1'], [2, '2']], yn: '평균 채움', yc: FILLT, xn: '(ε − μ) ÷ kT', xc: XC, l: small ? 20 : 42});
    g.save(); g.beginPath(); g.rect(D.x0, D.y1, D.x1 - D.x0, D.y0 - D.y1); g.clip(); [2, 0, 1].forEach(k => pen.line(g, D.path(v => min(9, M.fill(max(.03, v), k)), .03, 5, 220), KC[k], small ? 2.4 : 4)); g.restore(); pen.line(g, [[D.X(x), D.y1], [D.X(x), D.y0]], XC, 1.6, [5, 4]); [2, 0, 1].forEach(k => mark(g, m, D.X(x), D.Y(M.fill(x, k)), KC[k], .8));
    card(g, L.x, L.y, L.w, L.h); pen.text(g, small ? '고전을 1로' : '고전 입자를 1로 보면', L.x + L.w / 2, L.y + (small ? 14 : 28), px(m), {halo: 0, w: 600, c: C.soft}); const b = L.y + L.h - (small ? 28 : 58), H = b - L.y - (small ? 42 : 86), cw = L.w / 3.3, c0 = M.fill(x, 2), Z = v => b - H * v / 2.6; pen.line(g, [[L.x + 8, b], [L.x + L.w - 8, b]], '#8b97a2', 1.6); pen.line(g, [[L.x + 8, Z(1)], [L.x + L.w - 8, Z(1)]], GREY, 1.4, [4, 4]);
    [0, 2, 1].forEach((k, i) => { const X = L.x + L.w / 2 + (i - 1) * cw, v = M.fill(x, k) / c0; pen.box(g, X - cw * .34, Z(v), cw * .68, b - Z(v), 3, rgba(KC[k], .78)); pen.text(g, num(v, 2), X, Z(v) - (small ? 9 : 17), small ? 13 : 18, {halo: 4, w: 600, c: KT[k]}); pen.text(g, small ? ['페르미', '보손', '고전'][k] : KN[k], X, b + (small ? 13 : 27), small ? 13 : 17, {halo: 0, w: 600, c: KT[k]}); });
  };
  /* 1-7. 바꿔 보기 */
  const pview = m => { const R = room(m, 590), [L, Q] = split(R, m, m.small ? .3 : .3); return {L, Q}; };
  const ytop = s => (round(s.kind) === 0 ? 1.1 : max(2.4, F1(s) * 1.14));
  const pgrip = m => { const {Q} = pview(m), {small, s} = m, l = small ? 24 : 46, r = small ? 12 : 26, t = small ? 27 : 50, b = small ? 36 : 54, k = round(s.kind), w = Q.w - l - r, e = M.gapE(s.e, k); return {id: 'e', x: Q.x + l + w * (e + 200) / 600, y: max(Q.y + t, Q.y + Q.h - b - (Q.h - t - b) * F1(s) / ytop(s)), r: small ? 30 : 42, E: x => (x - Q.x - l) / w * 600 - 200}; };
  const play1 = (g, m) => {
    const {s, small, mem} = m, {L, Q} = pview(m), k = round(s.kind), yt = ytop(s), D = axes(g, m, Q, {x: [-200, 400], y: [0, yt], xt: (small ? [[0, 'μ'], [200, 'μ + 200']] : [[-200, '−200'], [0, 'μ'], [200, 'μ + 200'], [400, '+400']]), yt: k ? (yt > 3 ? [2, 4, 6] : [1, 2]).filter(v => v < yt).map(v => [v, `${v}`]) : [[.5, '½'], [1, '1']], yn: '평균 채움', yc: FILLT, xn: small ? 'ε (meV)' : '칸의 에너지 ε (meV)', xc: EC, l: small ? 24 : 46}), f = (e, q) => min(20, M.fill(e / (M.KM * s.T), q));
    pen.line(g, [[D.X(0), D.y1], [D.X(0), D.y0]], MU, 1.6, [5, 4]); g.save(); g.beginPath(); g.rect(D.x0, D.y1, D.x1 - D.x0, D.y0 - D.y1); g.clip(); [2, 0, 1].forEach(q => { if (q !== k) pen.line(g, D.path(e => f(e, q), q ? 4 : -200, 400, 200), rgba(KC[q], .3), small ? 1.6 : 2.4); }); pen.line(g, D.path(e => f(e, k), k ? 4 : -200, 400, 260), KC[k], small ? 2.8 : 4.6); g.restore();
    /* 같은 칸 열둘: 평균에 맞춘 난수로 저마다 드나든다 */
    const nb = F1(s), step = 1.1, w = nb / (1 + nb), one = (i, c) => { const u = rn(i, 61 + c * 7); if (k === 0) return u < nb ? 1 : 0; if (k === 1) return min(16, floor(Math.log(1 - u) / Math.log(w))); let p = exp(-nb), a = p, n = 0; while (u > a && n < 6) { n++; p *= nb / n; a += p; } return n; };
    card(g, L.x, L.y, L.w, L.h); pen.text(g, small ? '같은 칸 12개' : '같은 칸 열두 개', L.x + L.w / 2, L.y + (small ? 14 : 30), px(m), {halo: 0, w: 600, c: KT[k]}); const bw = min(L.w * .86 / 3.3, (L.h - (small ? 78 : 160)) / 4.3), by = L.y + (small ? 28 : 56), r = bw * (k ? .105 : .26);
    for (let c = 0; c < 12; c++) { const x = L.x + L.w / 2 + (c % 3 - 1) * bw * 1.1 - bw / 2, y = by + floor(c / 3) * bw * 1.1, p = mem.ph / step + rn(c, 3), j = floor(p), v = still ? 1 : ease((p - j) * 2.2), n0 = one(j, c), n1 = one(j + 1, c); cell(g, x, y, bw, bw, '#c9b58a', '#fffaf0'); for (let i = 0; i < max(n0, n1); i++) { const q = mix(i < n0 ? 1 : 0, i < n1 ? 1 : 0, v); if (q > .02) faint(g, q, () => pen.ball(g, x + bw * (k ? .17 + .22 * (i % 4) : .5), y + bw * (k ? .83 - .22 * floor(i / 4) : .5), r, KC[k])); } }
    pen.text(g, '평균', L.x + L.w / 2, L.y + L.h - (small ? 33 : 72), px(m), {halo: 0, c: C.soft}); pen.text(g, `${two(nb)}개`, L.x + L.w / 2, L.y + L.h - (small ? 14 : 34), small ? 17 : 28, {halo: 0, w: 700, c: FILLT}); const G = pgrip(m); pen.knob(g, G.x, G.y, KC[k], 'x', m.hot === 'e' || m.hold === 'e', small ? 11 : 14);
  };
  const two = v => (v >= .995 ? num(v, 1) : v >= .1 ? num(v, 2) : v >= .001 ? num(v, 3) : '<0.001');
  /* 문제 1: 190 meV 위의 칸 */
  const heat = (g, m) => { const {s, ui} = m, T = s.T, hide = ui.wait, {D} = electrons(g, m, T, {row: 190, span: 247, rows: 13, hide, bare: 1}); if (!hide) { const f = M.fill(190 / (M.KM * T), 0); pen.line(g, [[D.x0, D.Y(190)], [D.X(f), D.Y(190)]], FILL, m.small ? 3 : 5); mark(g, m, D.X(f), D.Y(190), FILL); pill(g, m, `${num(f * 100)}%`, D.X(f) + (m.small ? 12 : 24), D.Y(190), FILLT, {al: 'left', px: 20, ps: 15}); } else pen.text(g, '+190 meV', D.X(.36), D.Y(190), px(m), {al: 'left', c: FILLT, w: 600}); };
  /* 문제 2: 보손 둘, 칸 둘 */
  const pairUp = (g, m, done) => {
    const {small, mem} = m, R = room(m, 560), W = R.w / 3, q = done ? (still ? 1 : ease((m.t - .2) / 1.3)) : 0, j = floor(mem.ph / 1.4) % 3; card(g, R.x, R.y, R.w, R.h); const yb = R.y + R.h * .42, ye = R.y + R.h * .2, P = [[2, 0], [1, 1], [0, 2]], base = R.y + R.h - (small ? 30 : 62), H = R.h * .2;
    P.forEach(([a, b], i) => { const cx = R.x + W * (i + .5), lw = W * .58, r = small ? 8 : 15, on = done || still || i === j; faint(g, on ? 1 : .42, () => { pen.line(g, [[cx - lw / 2, yb], [cx + lw / 2, yb]], '#8a7350', small ? 2.6 : 4); pen.line(g, [[cx - lw / 2, ye], [cx + lw / 2, ye]], '#8a7350', small ? 2.6 : 4); [[a, yb], [b, ye]].forEach(([n, y]) => { for (let c = 0; c < n; c++) pen.ball(g, cx + (n > 1 ? (c - .5) * r * 2.5 : 0), y - r - 2, r, KC[1]); }); });
      if (!i) { pen.text(g, '0', cx - lw / 2 - (small ? 7 : 14), yb, px(m), {al: 'right', halo: 0, c: C.soft}); pen.text(g, 'ε', cx - lw / 2 - (small ? 7 : 14), ye, px(m) + 2, {al: 'right', halo: 0, c: C.soft}); }
      if (done) { const h = H * q * [1, .5, .25][i]; pen.box(g, cx - W * .2, base - h, W * .4, h, 4, i ? rgba(KC[1], .4) : KC[1]); pen.text(g, ['1', '½', '¼'][i], cx, base - h - (small ? 11 : 20), small ? 15 : 24, {halo: 0, w: 600, c: FILLT}); pen.text(g, ['4/7', '2/7', '1/7'][i], cx, base + (small ? 14 : 30), small ? 15 : 24, {halo: 0, w: 700, c: i ? C.soft : FILLT}); } });
    if (!done) pen.text(g, small ? 'ε만큼 더 높으면 가능성은 절반' : 'kT = ε/ln 2: 에너지가 ε만큼 더 크면 가능성은 절반', R.x + R.w / 2, R.y + R.h * .74, small ? 14 : 21, {halo: 0, w: 600, c: TEMP});
  };
  /* 문제 3: 꼭 절반이 찬 칸 */
  const pivot = (g, m, done) => { const T = done ? (still ? 900 : key(m.t, [[0, 300], [.8, 300], [3, 900], [6, 900], [7, 300]])) : 300, {D} = electrons(g, m, T, {row: 0, bare: 1, rows: 15}); mark(g, m, D.X(.5), D.Y(0), FILL); pill(g, m, `${num(round(T / 10) * 10)} K`, D.X(.66), D.Y(138), TEMP, {px: 20, ps: 15}); };

  /* ══ 2. 바닥 칸으로 몰리기 ══ */
  const UP = '#5f7fb5', G0 = '#d9640c', CAP = C.plum, CAPC = '#8b5a86', NC = C.blue, TC = s => M.crit(s.n), GR = s => M.ground(s.T, s.n), pc = v => num(v, v > 99.45 && v < 100 ? 1 : 0), pct = v => `${pc(v * 100)}%`, HI = e => 1 - exp(-e / 480);
  /* 원자들의 사다리: 높이가 에너지. 위 칸의 원자는 그 온도의 분포에서 고른 에너지에, 넘친 원자는 바닥 칸에 */
  const RANK = {}, rank = N => RANK[N] || (RANK[N] = (() => { const A = Array.from({length: N}, (_, i) => i).sort((a, b) => rn(a, 9) - rn(b, 9)), L = []; A.forEach((i, k) => { L[i] = (k + .5) / N; }); return L; })());
  const ladder = (g, m, B, T, d, o = {}) => {
    const {small, mem} = m, N = small ? 28 : B.w < 560 ? 30 : 44, L = rank(N), t = T / M.crit(d), F = min(1, t ** 1.5), a = M.depth(t), yb = B.y + B.h - (small ? 30 : 62), top = B.y + (small ? 28 : 56), H = yb - top, x0 = B.x + (small ? 9 : 24), w = B.w - (small ? 18 : 48), r = min(w / N * .46, small ? 4 : 7.5); card(g, B.x, B.y, B.w, B.h); pen.text(g, small ? '원자의 에너지' : '원자마다의 에너지', B.x + (small ? 8 : 20), B.y + (small ? 13 : 28), px(m), {al: 'left', halo: 0, w: 600, c: C.soft});
    for (let i = 1; i < 16; i++) { const y = yb - r * 2 - (H - r * 3) * HI(i * 90); pen.line(g, [[x0, y], [x0 + w, y]], '#eee6d6', 1.2); } pen.box(g, x0 - 4, yb - r * 2.3, w + 8, r * 2.6, 4, 'rgba(217,100,12,.13)'); pen.line(g, [[x0 - 4, yb + 1], [x0 + w + 4, yb + 1]], '#8a7350', small ? 2.6 : 4.4);
    for (let i = 0; i < N; i++) { const k = L[i], up = k < F, e = up ? M.energy(1 - k / F, a) * T : 0, y = up ? yb - r * 3.1 - (H - r * 3) * HI(e) : yb - r, x = x0 + w * (i + .5) / N + (up ? w / N * .7 * sin(mem.ph * (1 + rn(i, 5)) + i * 2) : 0); if (!up && o.hide) continue; pen.ball(g, x, y, r, up ? UP : G0); }
    const f = M.ground(T, d); pen.text(g, o.hide ? '바닥 칸 ?' : `바닥 칸 ${pct(f)}`, B.x + B.w / 2, yb + (small ? 16 : 34), small ? 14 : 21, {halo: 0, w: 700, c: f > 0 || o.hide ? FILLT : C.soft});
  };
  const TK = [[0, 400], [.9, 400], [5.8, 30], [7.9, 30], [9, 400]];
  const tpill = (g, m, B, T) => pill(g, m, `${num(round(T / 5) * 5)} nK`, B.x + B.w - (m.small ? 6 : 16), B.y + (m.small ? 15 : 30), TEMP, {al: 'right', px: 19, ps: 14});
  const fgraph = (g, m, Q, d, T, o = {}) => { const {small} = m, c = M.crit(d), D = axes(g, m, Q, {x: [0, 420], y: [0, 1.08], xt: [[0, '0'], [200, '200'], [400, '400']], yt: [[.5, '50%'], [1, '100%']], yn: small ? '바닥 칸' : '바닥 칸의 비율', yc: FILLT, xn: '온도 (nK)', xc: TEMP, l: small ? 43 : 60}), f = v => M.ground(v, d); if (c < 420) { pen.line(g, [[D.X(c), D.y1], [D.X(c), D.y0]], MU, 1.6, [5, 4]); rich(g, 'T_{c}', D.X(c) + (small ? 6 : 10), D.y1 + (small ? 8 : 12), small ? 15 : 21, {al: 'left', w: 700, c: MU, halo: 4}); } pen.line(g, D.path(f, 0, 420, 300), rgba(G0, .3), small ? 2.2 : 3.6); if (!o.bare) { pen.line(g, D.path(f, T, 420, 260), G0, small ? 2.8 : 4.6); mark(g, m, D.X(T), D.Y(f(T)), G0); } return D; };
  const falling = (g, m, done) => { const R = room(m, 590), T = still ? (done ? 85 : 300) : done ? key(m.t, TK) : key(m.t, [[0, 400], [.9, 400], [3.6, 215], [5.2, 215], [6.4, 400]]); ladder(g, m, R, T, 2.8); tpill(g, m, R, T); };
  /* 2-2. 위 칸의 정원 */
  const seats = (g, m, T, d, o = {}) => {
    const {small} = m, R = o.R || room(m, 590), N = 40, cap = N * (T / M.crit(d)) ** 1.5, nc = small ? 16 : 18, nr = 5, W = R.w - (small ? 20 : 60), s = min(W / nc, (R.h - (small ? 78 : 160)) / (nr + 2.6)), x0 = R.x + R.w / 2 - s * nc / 2, y0 = R.y + (small ? 30 : 62), r = s * .36, ty = y0 + s * nr + (small ? 24 : 50); card(g, R.x, R.y, R.w, R.h);
    pen.text(g, '위 칸들의 자리', x0, R.y + (small ? 15 : 32), small ? 13.5 : 19, {al: 'left', halo: 0, w: 600, c: CAPC}); pen.text(g, `${num(round(cap))}자리`, x0 + s * nc, R.y + (small ? 15 : 32), small ? 14 : 21, {al: 'right', halo: 0, w: 700, c: cap < N ? CAPC : C.soft});
    const at = i => [x0 + s * (i % nc + .5), y0 + s * (floor(i / nc) + .5)]; for (let i = 0; i < nc * nr; i++) { const q = clamp(cap - i, 0, 1); if (q > .01) { const [x, y] = at(i); faint(g, q, () => { pen.dot(g, x, y, r * 1.14, '#f4ecf4'); ring(g, x, y, r * 1.14, '#c9a9c6', small ? 1.2 : 1.8); }); } }
    pen.box(g, x0 - 4, ty - s * .12, s * nc + 8, s * 2.5, 6, 'rgba(217,100,12,.12)'); pen.line(g, [[x0 - 4, ty + s * 2.42], [x0 + s * nc + 4, ty + s * 2.42]], '#8a7350', small ? 2.6 : 4.4);
    for (let i = 0; i < N; i++) { const q = ease(clamp((i + 1 - cap) / 2.4, 0, 1)), a = at(i), j = N - 1 - i, b = [x0 + s * (j % nc + .5), ty + s * (2.42 - .4 - floor(j / nc) * .76)]; pen.ball(g, mix(a[0], b[0], q), mix(a[1], b[1], q), r, q > .5 ? G0 : UP); }
    const n = max(0, N - round(cap)), yl = R.y + R.h - (small ? 13 : 30); pen.text(g, '바닥 칸', x0, yl, small ? 13.5 : 19, {al: 'left', halo: 0, w: 600, c: FILLT}); pen.text(g, `${n}개`, x0 + s * nc, yl, small ? 14 : 21, {al: 'right', halo: 0, w: 700, c: n ? FILLT : C.soft}); pill(g, m, `${num(round(T / 5) * 5)} nK`, R.x + R.w / 2, R.y + (small ? 15 : 32), TEMP, {px: 20, ps: 15});
  };
  const capacity = (g, m) => seats(g, m, still ? 110 : key(m.t, [[0, 265], [.9, 265], [5.6, 60], [7.8, 60], [8.9, 265]]), 2.8);
  /* 2-3. μ 가 올라오다 멈춘다 */
  let MUT; const muAt = v => { MUT = MUT || Array.from({length: 122}, (_, i) => -M.depth(i * 3 / M.crit(2.8)) * i * 3); const i = min(120, floor(v / 3)); return mix(MUT[i], MUT[i + 1], v / 3 - i); };
  const climb = (g, m) => {
    const {small} = m, R = room(m, 590), [Q, L] = split(R, m, small ? .68 : .7), d = 2.8, c = M.crit(d), T = still ? 100 : key(m.t, [[0, 340], [.8, 340], [5.6, 50], [7.9, 50], [9, 340]]), f = muAt, D = axes(g, m, Q, {x: [0, 360], y: [-215, 55], xt: [0, 100, 200, 300].map(v => [v, `${v}`]), yt: [], yn: small ? 'μ' : 'μ의 높이', yc: MU, xn: '온도 (nK)', xc: TEMP, l: small ? 12 : 26});
    pen.line(g, [[D.x0, D.Y(0)], [D.x1, D.Y(0)]], '#8a7350', small ? 2.4 : 4); pen.text(g, small ? '바닥 칸' : '바닥 칸의 에너지', D.x1, D.Y(0) - (small ? 11 : 20), px(m), {al: 'right', w: 600, c: '#7b5a2e', halo: 4}); pen.line(g, [[D.X(c), D.y1], [D.X(c), D.y0]], MU, 1.4, [5, 4]); rich(g, 'T_{c}', D.X(c) + (small ? 6 : 10), D.y0 - (small ? 11 : 20), small ? 15 : 21, {al: 'left', w: 700, c: MU, halo: 4});
    const y = v => D.Y(f(v)) + (small ? 1.6 : 2.6); pen.line(g, Array.from({length: 161}, (_, i) => { const v = 360 * i / 160; return [D.X(v), y(v)]; }), rgba('#1f7f4c', .3), small ? 2 : 3.4); pen.line(g, Array.from({length: 161}, (_, i) => { const v = T + (360 - T) * i / 160; return [D.X(v), y(v)]; }), MU, small ? 2.8 : 4.6); mark(g, m, D.X(T), y(T), MU);
    card(g, L.x, L.y, L.w, L.h); const yb = D.Y(0), x0 = L.x + (small ? 8 : 18), x1 = L.x + L.w - (small ? 20 : 44), n = round(40 * M.ground(T, d)), nc = small ? 7 : 8, s = (x1 - x0) / nc; pen.line(g, [[x0, yb], [x1, yb]], '#8a7350', small ? 2.6 : 4.4); pen.line(g, [[x0, y(T)], [x1, y(T)]], MU, small ? 2.4 : 4, [6, 4]); pen.text(g, 'μ', x1 + (small ? 9 : 20), y(T) + (small ? 2 : 3), small ? 16 : 23, {halo: 0, w: 700, c: MU});
    pen.text(g, '바닥 칸', L.x + L.w / 2, L.y + L.h - (small ? 30 : 60), px(m) + (small ? 0 : 2), {halo: 0, w: 600, c: n ? FILLT : C.soft}); pen.text(g, pct(M.ground(T, d)), L.x + L.w / 2, L.y + L.h - (small ? 12 : 26), small ? 15 : 24, {halo: 0, w: 700, c: n ? FILLT : C.soft}); const hh = yb - L.y - (small ? 4 : 10), rr = min(s * .42, hh / 2.3 / Math.ceil(40 / nc) * 1.9); for (let i = 0; i < n; i++) pen.ball(g, x0 + s * (i % nc + .5), yb - rr - 1 - floor(i / nc) * min(rr * 1.9, (hh - rr * 2) / 5), rr, G0);
  };
  const portion = (g, m) => { const R = room(m, 590), [L, Q] = split(R, m, .5), T = still ? 85 : key(m.t, [[0, 400], [.8, 400], [6.4, 20], [7.8, 20], [8.9, 400]]); ladder(g, m, L, T, 2.8); tpill(g, m, L, T); fgraph(g, m, Q, 2.8, T); };
  /* 2-5. 속도 분포. 위 칸의 원자는 넓은 언덕, 바닥 칸의 원자는 가운데 봉우리 */
  const g2 = w => w * (1 + w * (.25 + w * (.1111 + w * (.0625 + w * (.04 + w * (.0278 + w * .0204))))));
  const peaks = (g, m) => {
    const {small} = m, R = room(m, 590), d = 2.8, T = still ? 60 : key(m.t, [[0, 300], [1, 300], [6, 40], [8, 40], [9, 300]]), c = M.crit(d), f = M.ground(T, d), z = exp(-M.depth(T / c)), s = sqrt(T / 170), NR = small ? 24 : 30, NP = small ? 84 : 120, cx = R.x + R.w / 2, y0 = R.y + R.h * .34, y1 = R.y + R.h - (small ? 34 : 70), W = R.w * (small ? .84 : .74); card(g, R.x, R.y, R.w, R.h); const A = (1 - f) / (s * s) * .34, B = f * 2.5, top = R.y + (small ? 32 : 64), hmax = (y0 + y1) / 2 - top;
    for (let i = 0; i < NR; i++) { const v = (i / (NR - 1) - .5) * 5.2, y = mix(y0, y1, i / (NR - 1)), k = mix(.78, 1, i / (NR - 1)), P = []; let H = 0; for (let j = 0; j <= NP; j++) { const u = (j / NP - .5) * 7, q = u * u + v * v, h = (A * g2(z * exp(-q / (2 * s * s))) + B * exp(-q / .11)) / 2.55 * hmax; H = max(H, h); P.push([cx + u / 7 * W * k, y - h]); } const xa = P[0][0], xb = P[NP][0]; pen.area(g, [[xa, y + 3], ...P, [xb, y + 3]], '#fffdf9'); const q = clamp(H / hmax * 1.3, 0, 1); const G = g.createLinearGradient(xa, 0, xb, 0), c0 = 'rgb(95,127,181)'; G.addColorStop(0, c0); G.addColorStop(.36, c0); G.addColorStop(.5, lerp([95, 127, 181], [217, 90, 12], q)); G.addColorStop(.64, c0); G.addColorStop(1, c0); pen.line(g, P, G, small ? 1.3 : 2.2); }
    pen.text(g, small ? '느린 원자가 가운데' : '가운데가 멈춘 원자, 가장자리가 빠른 원자', cx, R.y + R.h - (small ? 12 : 28), px(m) + (small ? 0 : 1), {halo: 0, c: C.soft}); pill(g, m, `${num(round(T / 5) * 5)} nK`, R.x + (small ? 7 : 18), R.y + (small ? 16 : 32), TEMP, {al: 'left', px: 20, ps: 15}); pen.text(g, `바닥 칸 ${pct(f)}`, R.x + R.w - (small ? 9 : 22), R.y + (small ? 16 : 32), small ? 14 : 20, {al: 'right', halo: 0, w: 700, c: f ? FILLT : C.soft});
  };
  /* 2-6. 상자를 줄여 촘촘하게 */
  const boxed = (g, m, x, y, a, T, d, id, n, h) => { const {small, mem} = m, F = min(1, (T / M.crit(d)) ** 1.5), r = small ? 4.4 : 7.5; pen.box(g, x - a / 2 - 5, y - a / 2 - 5, a + 10, a + 10, 8, '#cdb98f'); pen.box(g, x - a / 2, y - a / 2, a, a, 5, '#fffdf8'); swarm(m, id, a, a, n, r, h, mem.ph).forEach((p, i) => pen.ball(g, x - a / 2 + clamp(p.x, r, a - r), y - a / 2 + clamp(p.y, r, a - r), r, (i * 7 % n + .5) / n < F ? UP : G0)); };
  const tight = (g, m) => {
    const {small} = m, R = room(m, 590), [L, Q] = split(R, m, .54), q = still ? 1 : key(m.t, [[0, 0], [1, 0], [5, 1], [7.8, 1], [8.9, 0]]), side = 1 - q / 2, d = 1.2 / side ** 3, a0 = min(L.w * .84, L.h - (small ? 40 : 76)), c = M.crit(d), T = 170; card(g, L.x, L.y, L.w, L.h); boxed(g, m, L.x + L.w / 2, L.y + (L.h - (small ? 24 : 48)) / 2 + 3, a0 * side, T, d, 'tight', small ? 18 : 24, a0 * .3); pen.text(g, `1 cm³에 ${num(d, 1)} × 10¹³개`, L.x + L.w / 2, L.y + L.h - (small ? 13 : 28), small ? 13 : 18, {halo: 0, w: 600, c: NC});
    card(g, Q.x, Q.y, Q.w, Q.h); const yb = Q.y + Q.h - (small ? 22 : 46), H = Q.h - (small ? 50 : 104), Y = v => yb - H * v / 430, bx = Q.x + (small ? 34 : 64), bw = small ? 22 : 40; pen.text(g, '온도 (nK)', Q.x + (small ? 7 : 16), Q.y + (small ? 13 : 28), px(m), {al: 'left', halo: 0, w: 600, c: TEMP}); pen.box(g, bx, Y(430), bw, yb - Y(430), 4, '#f1ebdd'); pen.box(g, bx, Y(c), bw, yb - Y(c), 4, rgba(G0, .75)); [0, 200, 400].forEach(v => pen.text(g, `${v}`, bx - (small ? 4 : 9), Y(v), px(m), {al: 'right', halo: 0, c: C.soft}));
    const X = bx + bw, near = abs(Y(c) - Y(T)) < (small ? 34 : 56), up = c > T; pen.line(g, [[bx - 2, Y(c)], [X + (small ? 8 : 16), Y(c)]], MU, small ? 2.4 : 4); pen.line(g, [[bx - 2, Y(T)], [X + (small ? 8 : 16), Y(T)]], TEMP, small ? 2.4 : 4); const yc = near ? Y(T) + (up ? -1 : 1) * (small ? 20 : 34) : Y(c); rich(g, `T_{c} ${num(c)}`, X + (small ? 13 : 26), near ? mix(yc, yc, 1) : yc, small ? 14.5 : 21, {al: 'left', halo: 0, w: 700, c: MU}); pen.text(g, small ? '170' : '지금 170', X + (small ? 13 : 26), Y(T), small ? 14 : 20, {al: 'left', halo: 0, w: 600, c: TEMP});
  };
  /* 2-7. 바꿔 보기 */
  const fview = m => split(room(m, 590), m, .5);
  const fgrip = m => { const Q = fview(m)[1], {small, s} = m, l = small ? 43 : 60, r = small ? 12 : 26, t = small ? 27 : 50, b = small ? 36 : 54, w = Q.w - l - r; return {id: 'T', x: Q.x + l + w * s.T / 420, y: Q.y + Q.h - b - (Q.h - t - b) * GR(s) / 1.08, r: small ? 30 : 42, T: x => (x - Q.x - l) / w * 420}; };
  const play2 = (g, m) => { const {s, small} = m, [L, Q] = fview(m); ladder(g, m, L, s.T, s.n); fgraph(g, m, Q, s.n, s.T, {bare: 1}); const G = fgrip(m); pen.knob(g, G.x, G.y, TEMP, 'x', m.hot === 'T' || m.hold === 'T', small ? 11 : 14); };
  /* 문제 1 */
  const freeze = (g, m) => { const R = room(m, 590), {ui, s, small} = m, W = R.w * (small ? 1 : .8), B = {...R, x: R.x + (R.w - W) / 2, w: W}; ladder(g, m, B, s.T, 2.8, {hide: ui.wait}); tpill(g, m, B, s.T); };
  /* 문제 2: 밀도가 8배 */
  const eight = (g, m, done) => {
    const {small} = m, R = room(m, 560), W = R.w / 2, q = done ? (still ? 1 : ease((m.t - .3) / 1.8)) : 0, H = R.h - (small ? 62 : 112), a0 = min(H * .9, W * .7); card(g, R.x, R.y, R.w, R.h); [0, 1].forEach(i => { const cx = R.x + W * (i + .5), a = i ? a0 / 2 : a0, n = small ? 16 : 20; boxed(g, m, cx, R.y + (small ? 8 : 20) + H / 2, a, 999, 1, 'oct' + i, n, a0 * .22); const y = R.y + H + (small ? 18 : 38); pen.text(g, i ? '부피 ⅛, 밀도 8배' : '같은 수의 원자', cx, y, small ? 13.5 : 19, {halo: 0, w: 600, c: NC}); const u = (W * .74) / 4, bx = cx - u * 2, by = y + (small ? 12 : 22), bh = small ? 13 : 22; pen.box(g, bx, by, u * 4, bh, 4, '#f1ebdd'); pen.box(g, bx, by, u * (i ? (done ? mix(1, 4, q) : 0) : 1), bh, 4, MU); rich(g, `T_{c}`, bx - (small ? 4 : 10), by + bh / 2, small ? 14 : 20, {al: 'right', halo: 0, w: 700, c: MU}); pen.text(g, i ? (done ? (q > .97 ? '4배' : '') : '?') : '1', i && done ? bx + u * 3.4 : bx + u * (i ? 2 : .5), by + bh / 2 + .5, small ? 13 : 18, {halo: 0, w: 700, c: i && !done ? FILLT : '#fff'}); });
  };
  /* 문제 3: kT 와 칸 사이 */
  const comb = (g, m, done) => {
    if (done) { seats(g, m, still ? 90 : key(m.t, [[0, 230], [.7, 230], [4.6, 70], [7, 70], [8, 230]]), 2.8); return; }
    const {small, mem} = m, R = room(m, 560), x0 = R.x + R.w * .15, w = R.w * .2, yb = R.y + R.h - (small ? 26 : 54), top = R.y + (small ? 28 : 60), H = yb - top; card(g, R.x, R.y, R.w, R.h); const s = g.createLinearGradient(0, top, 0, yb); s.addColorStop(0, '#d9ccb0'); s.addColorStop(1, '#a78f63'); g.fillStyle = s; g.fillRect(x0, top, w, H); pen.line(g, [[x0 - 4, yb], [x0 + w + 4, yb]], '#8a7350', small ? 2.6 : 4.4); pen.text(g, '바닥 칸', x0 + w / 2, yb + (small ? 13 : 28), px(m), {halo: 0, w: 600, c: '#7b5a2e'}); pen.text(g, '빽빽한 위 칸들', x0 + w / 2, top - (small ? 13 : 28), px(m), {halo: 0, w: 600, c: '#7b5a2e'});
    const kx = x0 - (small ? 13 : 30); pen.span(g, kx, yb, kx, top + 4, TEMP, small ? 2.4 : 4, small ? 5 : 8); pen.text(g, 'kT', kx - (small ? 8 : 16), (yb + top) / 2, small ? 14 : 21, {al: 'right', halo: 0, w: 700, c: TEMP});
    const u = .5 + .32 * sin(mem.ph * .8), ly = yb - H * u, cx = R.x + R.w * .66, cy = R.y + R.h * .46, r = min(R.w * .2, R.h * .33), lr = small ? 7 : 12; pen.line(g, [[x0 + w / 2, ly - lr], [cx, cy - r]], '#b9a67f', 1.4); pen.line(g, [[x0 + w / 2, ly + lr], [cx, cy + r]], '#b9a67f', 1.4); pen.dot(g, cx, cy, r, '#fffdf8'); ring(g, x0 + w / 2, ly, lr, C.ink, small ? 1.6 : 2.4); g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); const dy = r * .5, off = (mem.ph ? ((u * 200) % 1) : 0) * dy; for (let i = -4; i <= 4; i++) pen.line(g, [[cx - r, cy + i * dy + off], [cx + r, cy + i * dy + off]], '#a78f63', small ? 2 : 3.2); g.restore(); ring(g, cx, cy, r, C.ink, small ? 2 : 3.2); pen.text(g, small ? '칸 사이 0.8 nK' : '칸 사이는 0.8 nK, kT는 170 nK', cx, cy + r + (small ? 20 : 40), small ? 14 : 20, {halo: 0, w: 600, c: FILLT});
  };
  /* 문제 4: 칼륨-40 */
  const stack = (g, m, done) => {
    const {small, mem} = m, R = room(m, 580), gap = small ? 6 : 18, W = (R.w - gap) / 2, n = 10, lv = 12; [0, 1].forEach(i => { const x = R.x + i * (W + gap), yb = R.y + R.h - (small ? 16 : 36), top = R.y + (small ? 34 : 68), dy = (yb - top) / lv, r = min(dy * .42, W / 2 / n * .8), x0 = x + W * .12, w = W * .76; card(g, x, R.y, W, R.h); pen.text(g, i ? '칼륨-40' : '루비듐-87', x + W / 2, R.y + (small ? 15 : 32), small ? 14 : 20, {halo: 0, w: 600, c: i ? KT[0] : KT[1]}); for (let j = 0; j < lv; j++) pen.line(g, [[x0, yb - j * dy], [x0 + w, yb - j * dy]], j ? '#d8cbb0' : '#8a7350', j ? 1.4 : small ? 2.4 : 4);
      for (let j = 0; j < n; j++) { const X = x0 + w * (j + .5) / n; if (!i) { pen.ball(g, X, yb - r - 1, r, KC[1]); continue; } const h = 3 + 7.6 * rn(j, 8) + .5 * sin(mem.ph * 1.3 + j * 2), q = done ? (still ? 1 : ease((m.t - .4 - j * .28) / .8)) : 0, mid = x0 + w / 2; pen.ball(g, mix(X, mid, q), yb - r - 1 - dy * mix(h, j, q), r, KC[0]); } if (i && !done) pill(g, m, '식히면?', x0 + w / 2, yb - dy * 1.5, FILLT, {px: 19, ps: 14}); });
  };

  const seat = {
    k: '칸 채우기', nick: '칸을 채우는 세 규칙',
    s: {kind: 0, e: 30, T: 300}, b: {kind: 0, e: 30, T: 300}, act: 'e', cols: '1.1fr 1fr 1fr',
    n: {
      e: {i: 1, at: [0, 0], n: 'μ에서 잰 높이 ε − μ', u: 'meV', min: -200, max: 400, step: 10, x0: 0, c: EC, tag: () => ''},
      T: {i: 1, at: [0, 1], n: '온도 T', u: 'K', min: 100, max: 1500, step: 50, x0: 100, c: TEMP},
      x: {at: [1, 0], n: 'kT로 나눈 높이', c: XC, f: X1, fmt: v => num(v, abs(v) < 9.95 ? 2 : 1), lo: () => -8, hi: () => 8, e: s => `${tint(EC, num(M.gapE(s.e, round(s.kind))))} ÷ kT ${tint(TEMP, num(M.KM * s.T, 1))} meV`, tag: () => ''},
      kind: {i: 1, at: [1, 1], n: '입자', opts: KN, c: KINDC, tag: () => ''},
      f: {at: [2, .5], n: '칸 하나의 평균 채움', c: FILL, t: FILLT, f: F1, fmt: two, lo: () => 0, e: (s => ['1 ÷ (eˣ + 1)', '1 ÷ (eˣ − 1)', 'e⁻ˣ'][round(s.kind)]), tag: () => ''},
    },
    l: [['e', 'x'], ['T', 'x', '뜨거우면 작아지고'], ['x', 'f'], ['kind', 'f', '규칙']],
    enter(m) { m.mem.ph = m.mem.ph ?? 0; },
    tick(m, e) { if (!still) m.mem.ph = (m.mem.ph || 0) + e; if (round(m.s.kind) && m.s.e < M.LOW && !m.tw) m.set({e: M.LOW}, 'kind'); },
    touch(m) { if (m.ui.heat) m.ui.wait = 1; },
    knobs: m => (m.ui.play ? [pgrip(m)] : []),
    pull(m, id, x) { m.set({e: clamp(round(pgrip(m).E(x) / 10) * 10, round(m.s.kind) ? M.LOW : -200, 400)}, 'e'); },
    steps: [
      {
        k: '예상', h: '가릴 수 없는 알갱이 둘은<br>같은 칸에서 더 자주 만날까요?', p: '이름표가 있는 둘을 칸 셋에 넣는 방법은 아홉 가지예요. 이름표가 없어 둘을 가릴 수 없고, 한 칸에 여럿 들어갈 수 있는 알갱이라면 어떨까요?',
        s: {kind: 0, e: 30, T: 300}, show: [], fix: 1, ui: {meet: 1}, ask: ['더 자주 만난다', '똑같이 만난다', '덜 만난다'],
        a: {h: '가릴 수 없으면<br>더 자주 만나요', show: [], ui: {meet: 2}, p: ['맞아요. 방법이 여섯 가지로 줄었는데 같은 칸에 든 것은 그대로 세 가지예요. 만나는 비율이 ⅓에서 ½로 커져요.', '이름표가 없으면 「가나」와 「나가」가 한 가지가 돼요. 여섯 가지 가운데 세 가지라 ½이에요.', '거꾸로예요. 이름표가 없으면 여섯 가지 가운데 세 가지라 ⅓이 아니라 ½이에요.'], enter: m => { m.mem.ph = 0; }},
        go: '모두 세어 볼까요?',
      },
      {
        k: '세기', h: '이름표를 떼면 6가지, 한 칸에<br>하나만 되면 3가지예요', p: '한 칸에 몇 개든 들어가는 입자가 <b>보손</b>, 한 칸에 하나뿐인 입자가 <b>페르미온</b>이에요. 전자는 페르미온이고 빛 알갱이는 보손이에요. 칸의 에너지가 같으면 모든 방법이 똑같이 일어나요.',
        s: {kind: 0, e: 30, T: 300}, show: ['kind'], lit: ['kind'], fix: 1, ui: {count: 1},
      },
      {
        k: '가중치', h: '하나 넣을 때마다<br>가능성이 e<sup>−(ε−μ)/kT</sup>배예요', p: '여기서는 절반씩이 되는 칸이에요. 모두 더해 평균을 내면 페르미온은 ⅓개, 보손은 1개예요. μ는 <b>화학 퍼텐셜</b>, 곧 입자 하나를 내어 줄 때 기준이 되는 에너지예요.',
        s: {kind: 1, e: 30, T: 500}, b: {kind: 1, e: 30, T: 500}, show: ['x', 'f', 'kind'], lit: ['x', 'f', 'kind'], fix: 1, ui: {weigh: 1},
      },
      {
        k: '전자', h: '전자는 μ까지 꽉 차고<br>데우면 μ 근처만 흐트러져요', p: '한 줄이 에너지가 같은 칸들이에요. 차가우면 계단처럼 차고, 데우면 μ의 위아래로 kT쯤 되는 곳에서만 전자가 옮겨 다녀요. μ에 있는 칸은 늘 절반이 차요.',
        s: {kind: 0, e: 0, T: 900}, b: {kind: 0, e: 0, T: 900}, act: 'T', fix: 1, ui: {warm: 1},
      },
      {
        k: '보손', h: '보손은 μ가 바닥 칸에<br>다가갈수록 바닥에 몰려요', p: '보손의 μ는 언제나 바닥 칸보다 아래에 있어요. μ가 90 meV 아래에서 4 meV 아래까지 올라오면 바닥 칸의 평균이 0.03개에서 6개로 늘어요. 300 K이에요.',
        s: {kind: 1, e: 20, T: 300}, b: {kind: 0, e: 20, T: 300}, act: 'kind', fix: 1, ui: {crowd: 1},
      },
      {
        k: '같아지기', h: 'μ보다 kT의 몇 배 높은 칸에서는<br>셋이 모두 같아져요', p: '칸이 거의 비어 있으면 둘이 한 칸에서 만날 일이 없어서 규칙이 달라도 표가 나지 않아요. 3 kT만 높아도 차이가 5%예요. 공기를 고전 기체로 셈해도 되는 까닭이에요.',
        s: {kind: 2, e: 80, T: 300}, b: {kind: 2, e: 80, T: 300}, fix: 1, ui: {merge: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const k = round(s.kind); return `${KN[k]}${k === 2 ? ' 입자가' : '이'} 이 칸을<br>${F1(s) < .001 ? '거의 채우지 않아요' : `평균 ${two(F1(s))}개 채워요`}`; }, p: '점을 끌어 칸의 높이를 바꾸고, 온도와 입자도 바꿔 보세요. 보손과 고전 입자는 μ보다 위의 칸만 보여요. <b>평균 채움 = 1/(e<sup>(ε−μ)/kT</sup> ± 1)</b>, 페르미온이 +, 보손이 −예요.',
        s: {kind: 0, e: 20, T: 300}, b: {kind: 0, e: 20, T: 300}, ui: {play: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: 'μ보다 190 meV 높은 칸이<br>10% 차도록 데워 보세요', p: '전자가 드나드는 칸이에요. 온도를 맞춰 보세요. kT는 300 K에서 26 meV이고, ln 9는 2.2예요.',
            s: {kind: 0, e: 190, T: 300}, b: {kind: 0, e: 190, T: 300}, show: [], fix: ['kind', 'e'], ui: {heat: 1, wait: 1}, btn: '확인하기', throw: m => { m.ui.wait = 0; return .9; }, ok: m => round(F1(m.s) * 100) === 10,
            yes: '맞았어요. 1000 K이에요', yp: '1/(eˣ + 1) = 0.1이면 eˣ = 9라서 x = 2.2예요. 190 meV ÷ 2.2 = 86 meV가 kT이니 300 K의 3.3배, 1000 K이에요.',
            no: m => `${num(F1(m.s) * 100, F1(m.s) < .01 ? 1 : 0)}%가 찼어요. ${F1(m.s) < .1 ? '더 뜨거워야' : '덜 뜨거워야'} 해요.`,
          },
          {
            h: '보손 둘이 모두 바닥 칸에<br>있을 확률은 얼마일까요?', p: '칸은 에너지가 0과 ε인 둘뿐이고 kT = ε/ln 2예요. 그림의 세 가지가 전부예요.',
            s: {kind: 1, e: 20, T: 300}, show: [], lit: [], keep: 1, fix: 1, ui: {pair: 1}, after: {pair: 2}, then: m => { m.t = 0; }, ask: ['4/9', '4/7', '2/3'], ok: 1,
            yes: '맞았어요. 4/7이에요', yp: '가중치는 e⁰ = 1, e<sup>−ln 2</sup> = ½, e<sup>−2 ln 2</sup> = ¼이에요. 모두 더하면 7/4이니 1 ÷ 7/4 = 4/7이에요. 이름표가 있다면 가운데가 두 가지라 4/9예요.',
            why: ['이름표가 있는 둘의 값이에요. 가릴 수 없는 보손은 하나씩 나눠 든 방법이 한 가지뿐이에요.', '', '입자 하나가 바닥에 있을 확률이에요. 둘의 세 가지 방법을 모두 더해 보세요.'],
          },
          {
            h: '300 K에서 꼭 절반이 찬 칸은<br>900 K에서 얼마나 찰까요?', p: '금속 속의 전자예요. μ는 그대로라고 봐요.',
            s: {kind: 0, e: 0, T: 300}, show: [], lit: [], keep: 1, fix: 1, ui: {pivot: 1}, after: {pivot: 2}, then: m => { m.t = 0; }, ask: ['절반보다 많이', '그대로 절반', '절반보다 적게'], ok: 1,
            yes: '맞았어요. 그대로 절반이에요', yp: '절반이 찼다면 그 칸의 에너지가 바로 μ예요. ε − μ = 0이면 온도와 상관없이 1/(1 + 1) = ½이에요. 위 칸이 차는 만큼 아래 칸이 비어요.',
            why: ['뜨거워지면 μ보다 위의 칸이 더 차요. 이 칸은 어디에 있을까요?', '', '뜨거워지면 μ보다 아래의 칸이 비어요. 이 칸은 어디에 있을까요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui} = m; back(g, w, h, m); if (ui.meet) meeting(g, m, ui.meet === 2); else if (ui.count) counting(g, m); else if (ui.weigh) weigh(g, m); else if (ui.warm) warm(g, m); else if (ui.crowd) crowd(g, m); else if (ui.merge) merge(g, m); else if (ui.heat) heat(g, m); else if (ui.pair) pairUp(g, m, ui.pair === 2); else if (ui.pivot) pivot(g, m, ui.pivot === 2); else play1(g, m); },
  };

  const cold = {
    k: '몰리기', nick: '바닥 칸에 몰리는 보손',
    s: {T: 300, n: 2.8}, b: {T: 300, n: 2.8}, act: 'T', cols: '1fr 1.15fr 1.2fr',
    n: {
      T: {i: 1, at: [0, 0], n: '온도 T', u: 'nK', min: 10, max: 400, step: 5, x0: 0, c: TEMP},
      n: {i: 1, at: [0, 1], n: '1 cm³에 든 원자', u: '× 10¹³개', min: .4, max: 12, step: .4, x0: 0, d: 1, c: NC},
      cap: {at: [1, 0], n: '위 칸들의 정원', u: '× 10¹³개', fmt: v => num(v, v < .95 ? 2 : 1), c: CAP, f: s => M.room(s.T), lo: () => 0, e: s => `2.612 ÷ (${tint(CAP, num(M.lam(s.T) * 1e9))} nm)³`},
      Tc: {at: [1, 1], n: '몰리는 온도 T<sub>c</sub>', u: 'nK', c: MU, f: TC, lo: () => 0, e: () => '정원 = 원자 수'},
      f: {at: [2, .5], n: '바닥 칸의 비율', u: '%', c: FILL, t: FILLT, f: s => GR(s) * 100, fmt: pc, lo: () => 0, hi: () => 100, e: s => (s.T < TC(s) ? `1 − (${tint(TEMP, num(s.T))} ÷ ${tint(MU, num(TC(s)))})<sup>3/2</sup>` : '정원이 남아서 몰리지 않음'), tag: () => ''},
    },
    l: [['T', 'cap', '식히면 줄고'], ['n', 'Tc', '촘촘하면 높고'], ['cap', 'f', '넘친 만큼'], ['Tc', 'f']],
    enter(m) { m.mem.ph = m.mem.ph ?? 2; },
    tick(m, e) { if (!still) m.mem.ph = (m.mem.ph || 0) + e; },
    touch(m) { if (m.ui.freeze) m.ui.wait = 1; },
    knobs: m => (m.ui.play ? [fgrip(m)] : []),
    pull(m, id, x) { m.set({T: clamp(round(fgrip(m).T(x) / 5) * 5, 10, 400)}, 'T'); },
    steps: [
      {
        k: '예상', h: '보손 기체를 계속 식히면<br>바닥 칸의 원자는 어떻게 늘까요?', p: '루비듐 원자들이에요. 높이가 에너지이고, 맨 아래 줄이 에너지가 가장 낮은 바닥 칸이에요. 더 식혀 볼게요.',
        s: {T: 300, n: 2.8}, show: [], fix: 1, ui: {fall: 1}, ask: ['고르게 조금씩 는다', '어느 온도부터 확 는다', '0 K에서야 찬다'],
        a: {h: '어느 온도부터<br>한꺼번에 몰려요', show: [], ui: {fall: 2}, p: ['그럴 것 같지만 170 nK까지는 바닥 칸이 거의 비어 있어요. 그 아래에서 갑자기 차기 시작해요.', '맞아요. 170 nK까지는 바닥 칸이 거의 비어 있다가 그 아래에서 갑자기 차기 시작해요.', '0 K까지 가지 않아도 돼요. 170 nK 아래에서 갑자기 차기 시작해요.'], enter: m => { m.t = 0; }},
        go: '왜 갑자기 몰릴까요?',
      },
      {
        k: '정원', h: '위 칸들에 앉을 자리는<br>식힐수록 줄어들어요', p: '보손은 한 칸에 몇 개든 들어가지만, 위 칸들을 모두 더한 평균에는 끝이 있어요. 1 cm³에 <b>2.612/λ³</b>개예요. 자리가 모자라면 넘친 원자는 바닥 칸으로 가요. 원자 수를 40개로 줄여 그렸어요.',
        s: {T: 110, n: 2.8}, b: {T: 300, n: 2.8}, fix: 1, lit: ['T', 'cap', 'f'], ui: {seats: 1},
      },
      {
        k: 'μ 멈춤', h: '식힐수록 μ가 올라오다가<br>바닥 칸에 닿으면 멈춰요', p: '원자 수를 지키려면 식힐수록 μ가 올라와야 해요. 그런데 보손의 μ는 바닥 칸을 넘을 수 없어요. 멈춘 뒤에는 남는 원자를 바닥 칸이 모두 받아요. 그 온도가 T<sub>c</sub>예요.',
        s: {T: 110, n: 2.8}, b: {T: 300, n: 2.8}, fix: 1, lit: ['n', 'Tc', 'f'], ui: {climb: 1},
      },
      {
        k: '비율', h: '바닥 칸의 비율은<br>1 − (T/T<sub>c</sub>)<sup>3/2</sup>이에요', p: '정원은 T<sup>3/2</sup>에 비례해 줄어요. 반으로 식히면 정원이 35%로 줄어 65%가 바닥 칸에 있어요. 이것이 <b>보스–아인슈타인 응축</b>이에요.',
        s: {T: 85, n: 2.8}, b: {T: 170, n: 2.8}, fix: 1, ui: {ratio: 1},
      },
      {
        k: '봉우리', h: '속도를 재면 가운데에<br>뾰족한 봉우리가 솟아요', p: '1995년에 루비듐 원자를 약 170 nK까지 식혀 이 봉우리를 처음 보았어요. 바닥 칸의 원자는 거의 멈춰 있어서 가운데에 모여요. 봉우리의 폭은 보기 좋게 정했어요.',
        s: {T: 40, n: 2.8}, b: {T: 300, n: 2.8}, fix: 1, lit: ['T', 'f'], ui: {peak: 1},
      },
      {
        k: '밀도', h: '촘촘할수록 덜 식혀도<br>몰리기 시작해요', p: '온도는 170 nK 그대로 두고 상자를 줄였어요. 물질파가 이웃에 닿으면(nλ³ = 2.612) 몰리기 시작하니 T<sub>c</sub>는 밀도의 ⅔제곱에 비례해요. 주황색이 바닥 칸의 원자예요.',
        s: {T: 170, n: 9.6}, b: {T: 170, n: 1.2}, act: 'n', fix: 1, lit: ['n', 'Tc', 'f'], ui: {tight: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (GR(s) > .004 ? `${num(TC(s) - s.T)} nK만큼 더 식혀서<br>${pct(GR(s))}가 바닥 칸에 있어요` : s.T - TC(s) < 1 ? '꼭 몰리기 시작하는<br>온도예요' : `${num(s.T - TC(s))} nK만큼 더 식혀야<br>몰리기 시작해요`), p: '점을 끌어 온도를 바꾸고 밀도도 바꿔 보세요. 고른 상자에 든, 서로 밀지 않는 루비듐 기체로 셈했어요. 실제 실험은 덫에 모은 원자라 값이 조금 달라요.',
        s: {T: 120, n: 2.8}, b: {T: 170, n: 2.8}, ui: {play: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '원자의 65%가 바닥 칸에<br>몰리도록 식혀 보세요', p: '이 기체는 170 nK에서 몰리기 시작해요. 0.35를 ⅔제곱하면 0.5예요.',
            s: {T: 300, n: 2.8}, b: {T: 170, n: 2.8}, show: [], fix: ['n'], ui: {freeze: 1, wait: 1}, btn: '확인하기', throw: m => { m.ui.wait = 0; return .9; }, ok: m => round(GR(m.s) * 100) === 65,
            yes: '맞았어요. 85 nK이에요', yp: '위 칸에 35%가 남으려면 (T/T<sub>c</sub>)<sup>3/2</sup> = 0.35예요. T/T<sub>c</sub> = 0.5이니 170 nK의 절반인 85 nK이에요.',
            no: m => `바닥 칸에 ${pct(GR(m.s))}가 있어요. ${GR(m.s) < .65 ? '더 식혀야' : '덜 식혀야'} 해요.`,
          },
          {
            h: '원자를 부피 ⅛에 가두면<br>T<sub>c</sub>는 몇 배가 될까요?', p: '원자 수는 그대로예요. 밀도가 8배예요.',
            s: {T: 300, n: 1.2}, show: [], lit: [], keep: 1, fix: 1, ui: {eight: 1}, after: {eight: 2}, then: m => { m.t = 0; }, ask: ['2배', '4배', '8배'], ok: 1,
            yes: '맞았어요. 4배예요', yp: 'nλ³ = 2.612에서 λ³은 1/T<sup>3/2</sup>에 비례해요. n이 8배면 T<sub>c</sub><sup>3/2</sup>도 8배, T<sub>c</sub>는 8<sup>2/3</sup> = 4배예요.',
            why: ['원자 사이의 거리는 절반이에요. 물질파도 절반이 되면 온도는 몇 배일까요?', '', 'T<sub>c</sub>가 아니라 T<sub>c</sub>의 3/2제곱이 밀도에 비례해요.'],
          },
          {
            h: 'kT가 칸 사이의 200배인데도<br>왜 바닥 칸에 몰릴까요?', p: '한 변이 10 μm인 상자에서 바닥 칸과 바로 위 칸의 차이는 0.8 nK이에요. 원자들은 170 nK에서 몰리기 시작해요.',
            s: {T: 170, n: 2.8}, show: [], lit: [], keep: 1, fix: 1, ui: {comb: 1}, after: {comb: 2}, then: m => { m.t = 0; }, ask: ['위 칸에 오를 에너지가 모자라서', '위 칸들의 정원이 다 차서', '원자들이 서로 끌어당겨서'], ok: 1,
            yes: '맞았어요. 정원이 다 찼어요', yp: '원자 하나라면 얼마든지 위 칸에 있을 수 있어요. 그러나 위 칸들을 모두 합친 정원이 원자 수보다 적어지면, 넘친 원자는 갈 곳이 바닥 칸뿐이에요.',
            why: ['kT가 칸 사이보다 200배나 커요. 에너지는 넉넉해요.', '', '이 셈에는 끌어당기는 힘을 넣지 않았는데도 몰려요.'],
          },
          {
            h: '칼륨-40 원자를 똑같이 식히면<br>어떻게 될까요?', p: '칼륨-40은 페르미온이에요. 스핀이 모두 같은 원자들만 모았어요.',
            s: {T: 20, n: 2.8}, show: [], lit: [], keep: 1, fix: 1, ui: {stack: 1}, after: {stack: 2}, then: m => { m.t = 0; }, ask: ['바닥 칸에 함께 몰린다', '아래 칸부터 하나씩 찬다', '고르게 흩어져 있다'], ok: 1,
            yes: '맞았어요. 하나씩 차곡차곡 차요', yp: '페르미온은 한 칸에 하나뿐이라 아래 칸부터 찰 수밖에 없어요. 다 식어도 맨 위 원자는 큰 에너지를 지녀요. 그 에너지가 다음 실험의 페르미 에너지예요.',
            why: ['한 칸에 둘이 들어갈 수 없는 원자예요.', '', '식으면 낮은 칸이 비어 있을 까닭이 없어요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui} = m; back(g, w, h, m); if (ui.fall) falling(g, m, ui.fall === 2); else if (ui.seats) capacity(g, m); else if (ui.climb) climb(g, m); else if (ui.ratio) portion(g, m); else if (ui.peak) peaks(g, m); else if (ui.tight) tight(g, m); else if (ui.freeze) freeze(g, m); else if (ui.eight) eight(g, m, ui.eight === 2); else if (ui.comb) comb(g, m, ui.comb === 2); else if (ui.stack) stack(g, m, ui.stack === 2); else play2(g, m); },
  };

  Flow.add('X33-01', {parts: [seat, cold]});
})();
