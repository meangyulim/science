/* M15-02 우주선의 발사: ① 가스를 내뿜어 빨라지는 까닭 ② 누워서 궤도에 오르기와 단 분리.
   고시에서 정성적으로 다루므로 힘과 빠르기는 「몇 배」와 「궤도에 필요한 빠르기의 몇 %」로만 보여 준다. 높이와 지구의 크기는 비율이 다르다. 계산은 M15-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.M15_02;
  const {min, max, abs, floor, round, PI, sin, cos, sqrt, atan2} = Math;
  const GAS = C.orange, GAST = C.orangeT, FAST = C.plum, PUSH = C.red, VEL = C.blue, SHELL = '#76838f', GO = C.green, TURN = '#2f7f86', SKY = '247,249,254';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.96)'); g.restore(); };
  const veil = (g, x0, h, c) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  /* 별. dx 만큼 흘러가고, 빠르면 길게 늘어난다 */
  const stars = (g, w, h, dx = 0, len = 0) => { for (let i = 0; i < 54; i++) { const p = i % 3 ? .55 : 1, x = ((i * 137.5 + 40 - dx * p) % (w + 60) + w + 60) % (w + 60) - 30, y = (i * 71.3 + 13) % h; if (len > 2) pen.line(g, [[x, y], [x + len * p, y]], 'rgba(255,255,255,.75)', i % 5 ? 1.2 : 2); else pen.dot(g, x, y, i % 5 ? 1.2 : 2, 'rgba(255,255,255,.95)'); } };
  const person = (g, x, gy, s, o = {}) => {
    const L = (a, b, c, wd) => pen.line(g, [[x + a[0] * s, gy - a[1] * s], [x + b[0] * s, gy - b[1] * s]], c, wd * s), c = o.suit ? '#ee935a' : o.c || '#5aa9dc', lg = o.suit ? '#d97b42' : '#34506e', q = o.face || 1;
    L([-.1, .02], [-.05, .36], lg, o.suit ? .14 : .11); L([.1, .02], [.05, .36], lg, o.suit ? .14 : .11);
    pen.box(g, x - .15 * s, gy - .68 * s, .3 * s, .36 * s, .08 * s, c); if (o.suit) pen.box(g, x - .24 * s * q - .04 * s, gy - .66 * s, .12 * s, .32 * s, .03 * s, '#8f9bb0');
    L([-.08, .62], [-.28, o.arm || .5], o.suit ? '#ee935a' : '#f0c39c', .09); L([.08, .62], [.26, o.arm2 || .5], o.suit ? '#ee935a' : '#f0c39c', .09);
    pen.dot(g, x, gy - .8 * s, .115 * s, '#f0c39c');
    if (o.suit) { g.beginPath(); g.arc(x, gy - .8 * s, .165 * s, 0, 7); g.fillStyle = 'rgba(190,216,246,.5)'; g.fill(); g.strokeStyle = '#a9b6c9'; g.lineWidth = .045 * s; g.stroke(); }
    else { g.beginPath(); g.arc(x, gy - .82 * s, .12 * s, PI, 0); g.fillStyle = '#4b3526'; g.fill(); }
  };

  /* 옆으로 누운 로켓. (x, y) 는 가운데, fuel 은 남은 몫, dim 이면 흐리게 */
  const rocket = (g, x, y, L, o = {}) => {
    const H = L * .24, a = x - L / 2, P = (u, v) => [a + u * L, y + v * H / 2];
    g.save(); if (o.dim) g.globalAlpha = .55;
    pen.area(g, [P(.02, -1.5), P(.2, -1), P(.3, -1), P(.1, -2)], '#c95a3a'); pen.area(g, [P(.02, 1.5), P(.2, 1), P(.3, 1), P(.1, 2)], '#ad4a2e');
    pen.area(g, [P(-.05, -.85), P(.07, -.4), P(.07, .4), P(-.05, .85)], '#66727f');
    g.beginPath(); g.moveTo(...P(.06, -.86)); g.lineTo(...P(.68, -1)); g.quadraticCurveTo(...P(.9, -.85), ...P(1, 0)); g.quadraticCurveTo(...P(.9, .85), ...P(.68, 1)); g.lineTo(...P(.06, .86)); g.closePath();
    const s = g.createLinearGradient(0, y - H / 2, 0, y + H / 2); s.addColorStop(0, '#fff'); s.addColorStop(.6, '#eceff5'); s.addColorStop(1, '#c4ccd9'); g.fillStyle = s; g.fill(); g.strokeStyle = '#aab5c5'; g.lineWidth = max(1.1, L * .006); g.stroke();
    /* 속이 보이는 연료통 */
    const [tx, ty] = P(.13, -.56), tw = .46 * L, th = .56 * H; pen.box(g, tx, ty, tw, th, th * .25, '#dfe6ef'); const f = clamp(o.fuel == null ? 1 : o.fuel, 0, 1); if (f > .02) pen.box(g, tx, ty, tw * f, th, th * .25, '#f3a24a'); g.strokeStyle = '#9dabbd'; g.lineWidth = max(1, L * .005); g.beginPath(); g.roundRect(tx, ty, tw, th, th * .25); g.stroke();
    pen.dot(g, ...P(.78, 0), H * .2, '#8fb4dd'); pen.dot(g, ...P(.77, -.08), H * .09, '#d9eafa');
    g.restore();
  };
  /* 뒤로 나가는 가스: q 는 양, u 는 빠르기 */
  const plume = (g, x, y, q, u, t, R, Lmax, small) => {
    const sp = (small ? 62 : 120) * u, L = min(Lmax, (small ? 74 : 150) * sqrt(u)), n = clamp(round(q * 15 * L / ((small ? 74 : 150) * u)), 4, 46);
    const s = g.createLinearGradient(x, 0, x - L, 0); s.addColorStop(0, 'rgba(255,196,84,.8)'); s.addColorStop(1, 'rgba(255,160,70,0)'); pen.area(g, [[x, y - R * .55], [x - L, y - R * 1.5], [x - L, y + R * 1.5], [x, y + R * .55]], s);
    for (let i = 0; i < n; i++) { const k = ((still ? .3 : t * sp / L) + i / n) % 1, a = ((i * .618) % 1 - .5) * 2; pen.dot(g, x - k * L, y + a * R * mix(.5, 1.5, k), (small ? 1.7 : 3.1) * (1 - k * .3), `rgba(${round(mix(235, 200, k))},${round(mix(110, 120, k))},${round(mix(20, 100, k))},${.95 - k * .75})`); }
  };

  /* ── ① ── */
  const space = (g, w, h, m, o) => {
    const {A, small, s} = m, x0 = A.x0 + (small ? 6 : 10), W = w - x0 - (small ? 6 : 22), T = 5, cyc = T + 1.4, t = still ? 3.4 : o.off ? 0 : min(m.t % cyc, T), v = M.speed(s.q, s.u, t), vmax = M.speed(3, 3, T), V1 = M.speed(1, 1, T);
    m.mem.d = still || o.off ? 0 : (m.mem.d || 0) + min(.05, max(0, m.t - (m.mem.t0 || 0))) * (30 + v * 900); m.mem.t0 = m.t;
    pen.fade(g, 0, 0, w, h, '#9aa8e0', '#c9cdf0', '#e9e6f6'); stars(g, w, h, m.mem.d || 0, o.off ? 0 : v * (small ? 26 : 60));
    const L = small ? 126 : 270, x = x0 + W * (small ? .6 : .6), y = A.y0 + (h - A.y0) * (o.graph ? (small ? .3 : .27) : .48), fire = o.off ? 0 : 1, px = small ? 13 : 16;
    if (fire && (t < T || o.q)) plume(g, x - L * .55, y, s.q, s.u, m.t, L * .085, x - L * .55 - x0 + 30, small);
    rocket(g, x, y, L, {fuel: M.mass(s.q, t) > .2 ? (M.mass(s.q, t) - .45) / .55 : 0});
    if (o.arrows && fire) {
      const F = M.push(s.q, s.u), l = (small ? 30 : 70) * (.4 + F * .3), yy = y + L * .27;
      pen.arrow(g, x - L * .56, yy, x - L * .56 - l, yy, GAST, small ? 4 : 7); pen.arrow(g, x + L * .1, yy, x + L * .1 + l, yy, PUSH, small ? 4 : 7);
      pen.chip(g, small ? '가스는 뒤로' : '가스를 뒤로 밀고', x - L * .56 - l / 2, yy + (small ? 17 : 30), px, {c: GAST, W: w}); pen.chip(g, small ? '로켓은 앞으로' : '그만큼 앞으로 밀려요', x + L * .1 + l / 2, yy + (small ? 17 : 30), px, {c: PUSH, W: w});
    }
    if (o.graph) {
      /* 빠르기 그래프: 회색은 처음(1배, 1배) */
      const cx = x0 + (small ? 0 : 40), cw = W - (small ? 0 : 60), ch = (h - A.y0) * (small ? .47 : .44), cy = h - ch - (small ? 6 : 16), a = cx + (small ? 46 : 84), z = cx + cw - (small ? 74 : 150), b = cy + ch - (small ? 20 : 36), tp = cy + (small ? 12 : 20), top = max(V1 * 3.2, M.speed(s.q, s.u, T) * 1.08), X = q => a + (z - a) * q / T, Y = q => b - (b - tp) * q / top;
      card(g, cx, cy, cw, ch); pen.text(g, '빠르기', a - (small ? 7 : 14), tp + (small ? 6 : 8), px, {al: 'right', halo: 0, w: 600, c: VEL}); pen.text(g, '시간', z, b + (small ? 11 : 19), px, {al: 'right', halo: 0, c: C.soft}); pen.line(g, [[a, tp], [a, b], [z, b]], '#8b97a2', 1.8);
      const line = (q, u, e) => Array.from({length: 31}, (_, i) => [X(e * i / 30), Y(M.speed(q, u, e * i / 30))]);
      const same = s.q === 1 && s.u === 1; if (!same) { pen.line(g, line(1, 1, T), '#9aa6b1', small ? 2 : 3); }
      if (o.str) pen.line(g, [[X(0), Y(0)], [X(T), Y(T * M.speed(s.q, s.u, .01) / .01)]], '#9aa6b1', small ? 1.6 : 2.4, [6, 5]);
      const P = line(s.q, s.u, t); pen.line(g, P, VEL, small ? 3 : 5); pen.dot(g, ...P[30], small ? 4 : 7, VEL);
      if (o.str && !small) pen.text(g, '가벼워지지 않는다면', X(T) + 8, Y(T * M.speed(s.q, s.u, .01) / .01), 14, {al: 'left', halo: 0, c: C.soft});
      const e = M.speed(s.q, s.u, T); if (!same) { pen.text(g, '처음 1배', X(T) + (small ? 5 : 10), Y(V1) + (abs(Y(V1) - Y(e)) < 18 ? 9 : 0), px, {al: 'left', halo: 0, c: C.soft}); if (t >= T - .02 || still) pen.text(g, `${trim(e / V1, 1)}배`, X(T) + (small ? 5 : 10), Y(e) - (abs(Y(V1) - Y(e)) < 18 ? 9 : 0), small ? 15 : 20, {al: 'left', halo: 0, w: 600, c: VEL}); }
    }
  };
  /* 얼음판 위에서 공 던지기. n 번 */
  const ice = (g, w, h, m, n) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 22), W = x1 - x0, yb = A.y0 + (h - A.y0) * (small ? .56 : .58), px = small ? 13 : 16, S = small ? 58 : 118, vs = M.throws(60, 5, 4, n), gap = n > 1 ? 1.5 : 2.6, T = n > 1 ? gap * n + 1.6 : 4.2, t = still ? (n > 1 ? gap * n : 2) : m.t % (T + .5);
    pen.fade(g, 0, 0, w, yb, '#cfe2f7', '#f2f8fd'); for (let i = 0; i < 6; i++) { const q = small ? .5 : 1, x = x0 + W * (i * .19 + .02), r = (60 + (i % 3) * 22) * q; pen.area(g, [[x - r * .55, yb], [x, yb - r * 1.5], [x + r * .55, yb]], i % 2 ? '#b9d2c4' : '#a9c7b6'); pen.area(g, [[x - r * .24, yb - r * .85], [x, yb - r * 1.5], [x + r * .24, yb - r * .85]], '#fff'); }
    pen.fade(g, 0, yb, w, h - yb, '#dcecf8', '#f7fbfe'); for (let i = 0; i < 7; i++) pen.line(g, [[x0 + W * i * .16, yb + (small ? 9 : 18) + (i % 3) * (small ? 6 : 12)], [x0 + W * (i * .16 + .07), yb + (small ? 9 : 18) + (i % 3) * (small ? 6 : 12)]], '#fff', small ? 1.6 : 3);
    const k = small ? 26 : 58, cx = i => { let d = 0; for (let j = 0; j < n; j++) { const a = .7 + j * gap; if (t > a) d += vs[j + 1] * (min(t, j < n - 1 ? a + gap : 99) - a) * (j < n - 1 ? 1 : 1); } return d; };
    const X = x0 + W * (n > 1 ? .4 : .46) + cx() * k * (n > 1 ? .55 : 1.5), done = clamp(floor((t - .7) / gap) + 1, 0, n), left = 5 - done;
    /* 썰매 */
    pen.line(g, [[X - S * .5, yb - S * .02], [X + S * .52, yb - S * .02], [X + S * .62, yb - S * .12]], '#8c5a35', S * .05); pen.box(g, X - S * .46, yb - S * .19, S * .94, S * .09, 3, '#c98a52'); for (const q of [-.3, .3]) pen.line(g, [[X + q * S, yb - S * .03], [X + q * S, yb - S * .12]], '#8c5a35', S * .05);
    person(g, X + S * .02, yb - S * .19, S * .86, {arm: t % gap < .95 && t > .4 && done < n + 1 ? .74 : .5, c: '#e07a5f'});
    for (let i = 0; i < min(left, 4); i++) pen.ball(g, X + S * (.24 + (i % 2) * .17), yb - S * (.28 + floor(i / 2) * .16), S * .085, '#4f86c6');
    /* 던진 공들 */
    for (let j = 0; j < done; j++) { const e = t - .7 - j * gap, bx = X - cx() * k * (n > 1 ? .55 : 1.5) + (() => { let d = 0; for (let q = 0; q < j; q++) d += vs[q + 1] * gap; return d; })() * k * (n > 1 ? .55 : 1.5) - S * .3 - e * (4 - vs[j]) * k * (n > 1 ? .8 : .9), by = yb - S * .72 + min(e, 1) ** 2 * S * .62; if (bx > x0 - 60) pen.ball(g, bx, by, S * .085, '#4f86c6'); }
    if (n === 1 && done) { const yy = yb - S * 1.35; pen.arrow(g, X - S * .3, yy, X - S * .3 - (small ? 48 : 104), yy, GAST, small ? 4 : 7); pen.arrow(g, X + S * .1, yy, X + S * .1 + (small ? 48 : 104), yy, PUSH, small ? 4 : 7); }
    /* 아래 판 */
    const cy = yb + (small ? 24 : 52), ch = h - cy - (small ? 6 : 16), mx = x0 + W / 2; card(g, x0 + (small ? 0 : 40), cy, W - (small ? 0 : 80), ch);
    if (n === 1) {
      const p = done ? 1 : 0, l = (small ? 92 : 190) * p, yy = cy + ch * .62, hh = small ? 15 : 26; pen.text(g, done ? '방향이 반대인 두 운동량을 더하면 0' : '던지기 전에는 운동량이 0', mx, cy + ch * .24, px, {halo: 0, w: 600});
      pen.line(g, [[mx, yy - hh * .9], [mx, yy + hh * .9]], '#8b97a2', 2); if (p) { pen.box(g, mx - l, yy - hh / 2, l - 2, hh, 3, GAS); pen.box(g, mx + 2, yy - hh / 2, l - 2, hh, 3, PUSH); pen.text(g, '공', mx - l / 2, yy, px, {halo: 0, w: 600, c: '#fff'}); pen.text(g, small ? '썰매와 아이' : '썰매와 아이', mx + l / 2, yy, px, {halo: 0, w: 600, c: '#fff'}); }
    } else {
      const a = x0 + (small ? 62 : 150), z = x1 - (small ? 12 : 90), b = cy + ch - (small ? 21 : 36), tp = cy + (small ? 8 : 14), bw = (z - a) / n, top = vs[n] * 1.06; pen.text(g, '빠르기', a - (small ? 9 : 18), (tp + b) / 2, px, {al: 'right', halo: 0, w: 600, c: VEL}); pen.line(g, [[a, tp], [a, b], [z, b]], '#8b97a2', 1.8);
      for (let j = 0; j < n; j++) if (done > j) { const y1 = b - (b - tp) * vs[j + 1] / top, y0 = b - (b - tp) * vs[j] / top; pen.box(g, a + j * bw + 3, y1, bw - 6, b - y1, 2, 'rgba(35,96,196,.22)'); pen.box(g, a + j * bw + 3, y1, bw - 6, y0 - y1, 2, VEL); }
      for (let j = 0; j < n; j++) pen.text(g, small ? `${j + 1}개` : `공 ${j + 1}개`, a + (j + .5) * bw, b + (small ? 11 : 18), small ? 13 : 15, {halo: 0, w: 600, c: done > j ? C.ink : '#a7b0b9'});
    }
  };
  /* 엔진 속 */
  const engine = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 22), W = x1 - x0, cy = A.y0 + (h - A.y0) * (small ? .5 : .5), H = (h - A.y0) * (small ? .56 : .6), px = small ? 13 : 16;
    pen.fade(g, 0, 0, w, h, '#9aa8e0', '#c9cdf0', '#e9e6f6'); stars(g, w, h);
    /* 오른쪽이 앞. 연료통 · 산소통 · 연소실 · 노즐 */
    const X = q => x0 + W * q, Y = q => cy + H / 2 * q;
    g.beginPath(); g.moveTo(X(.3), Y(-1)); g.lineTo(X(.84), Y(-1)); g.quadraticCurveTo(X(.97), Y(-.8), X(1.02), Y(0)); g.quadraticCurveTo(X(.97), Y(.8), X(.84), Y(1)); g.lineTo(X(.3), Y(1)); g.closePath(); g.fillStyle = '#f5f7fb'; g.fill(); g.strokeStyle = '#aab5c5'; g.lineWidth = small ? 2 : 3.4; g.stroke();
    const tank = (y0, y1, c, n) => { pen.box(g, X(.66), Y(y0), X(.9) - X(.66), Y(y1) - Y(y0), small ? 8 : 16, c); pen.text(g, n, X(.78), (Y(y0) + Y(y1)) / 2, px, {halo: 0, w: 600, c: '#fff'}); }; tank(-.8, -.08, '#d98a3a', '연료'); tank(.08, .8, '#4f8fc6', '산소');
    for (const q of [-1, 1]) { pen.line(g, [[X(.66), Y(q * .44)], [X(.63), Y(q * .44)], [X(.63), Y(q * .24)], [X(.6), Y(q * .24)]], q < 0 ? '#d98a3a' : '#4f8fc6', small ? 5 : 10); }
    g.beginPath(); g.moveTo(X(.6), Y(-.5)); g.lineTo(X(.42), Y(-.5)); g.quadraticCurveTo(X(.36), Y(-.5), X(.33), Y(-.2)); g.lineTo(X(.16), Y(-.72)); g.lineTo(X(.16), Y(.72)); g.lineTo(X(.33), Y(.2)); g.quadraticCurveTo(X(.36), Y(.5), X(.42), Y(.5)); g.lineTo(X(.6), Y(.5)); g.closePath();
    const s = g.createLinearGradient(X(.6), 0, X(.1), 0); s.addColorStop(0, '#ffe3a0'); s.addColorStop(.6, '#ffc877'); s.addColorStop(1, 'rgba(255,190,120,.35)'); g.fillStyle = s; g.fill();
    pen.line(g, [[X(.16), Y(-.72)], [X(.33), Y(-.2)], [X(.36), Y(-.42)], [X(.42), Y(-.5)], [X(.6), Y(-.5)], [X(.6), Y(.5)], [X(.42), Y(.5)], [X(.36), Y(.42)], [X(.33), Y(.2)], [X(.16), Y(.72)]], '#5d6977', small ? 3.4 : 6);
    /* 연소실의 알갱이와 나가는 가스 */
    const r = small ? 2.4 : 4.4; for (let i = 0; i < (small ? 16 : 26); i++) { const t = still ? i : m.t * (1.4 + (i % 4) * .3) + i * 1.7, a = abs(((t * .9 + i * .7549) % 2) - 1), b = abs(((t * 1.3 + i * .5698) % 2) - 1); pen.dot(g, X(mix(.4, .585, a)), Y(mix(-.42, .42, b)), r, '#d9531e'); }
    for (let i = 0; i < (small ? 14 : 24); i++) { const k = ((still ? 0 : m.t * .9) + i / 24 * 1.7) % 1, a = ((i * .618) % 1 - .5) * 2, x = mix(.34, .0, k); pen.dot(g, X(x), Y(a * mix(.16, .95, k)), r, `rgba(217,83,30,${.95 - k * .7})`); }
    /* 앞 벽이 밀린다 */
    for (const q of [-.3, 0, .3]) pen.arrow(g, X(.53), Y(q), X(.598), Y(q), PUSH, small ? 3.4 : 6);
    pen.arrow(g, X(.17), Y(0), X(.17) - (small ? 40 : 84), Y(0), GAST, small ? 4 : 8);
    pen.chip(g, small ? '앞 벽을 밀어요' : '앞 벽을 때려 로켓을 밀어요', X(.52), Y(-.76), px, {c: PUSH, W: w}); pen.chip(g, small ? '열린 뒤로 나가요' : '뒤는 열려 있어 그냥 나가요', X(.2), Y(.72) + (small ? 15 : 28), px, {c: GAST, W: w});
  };
  /* 세 로켓 견주기 */
  const fleet = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 20), W = x1 - x0, top = A.y0, H = (h - top - (small ? 4 : 12)) / 3, px = small ? 13 : 16, T = 3.4, t = still ? 2.4 : m.t % (T + 1), k = min(t, T) / T, L = small ? 62 : 128;
    pen.fade(g, 0, 0, w, h, '#9aa8e0', '#c9cdf0', '#e9e6f6'); stars(g, w, h);
    [['처음', 1, 1], [small ? '가스 2배' : '가스를 2배로', 2, 1], [small ? '빠르기 2배' : '빠르기를 2배로', 1, 2]].forEach(([n, q, u], i) => {
      const y = top + H * (i + .5), a = x0 + (small ? 92 : 210), d = (x1 - a - L * .6) * .5 * q * u * k * k, x = a + d;
      pen.box(g, x0, y - H * .44, W, H * .88, small ? 7 : 14, 'rgba(255,255,255,.28)'); if (t < T) plume(g, x - L * .55, y + (small ? 2 : 0), q, u, m.t, L * .085, small ? 60 : 130, small); rocket(g, x, y, L, {dim: 0, fuel: 1 - .5 * q * k});
      pen.chip(g, n, x0 + (small ? 4 : 10), y - H * .26, px, {al: 'left', c: i ? (i > 1 ? FAST : GAST) : C.soft, W: w});
    });
  };
  /* 우주에서 엔진을 켤 때와 땅 가까이에서 켤 때 */
  const twoPlace = (g, w, h, m, done) => {
    const {A, small} = m, x0 = A.x0 + (small ? 0 : 6), W = w - x0, md = A.y0 + (h - A.y0) * .5, px = small ? 13.5 : 17, T = 3.2, t = still ? 2 : done ? m.t % (T + 1) : 0, k = min(t, T) / T, L = small ? 78 : 160;
    pen.fade(g, 0, 0, w, md, '#9aa8e0', '#cfd3f2'); stars(g, w, md); pen.fade(g, 0, md, w, h - md, '#a9cdf2', '#e8f3fb'); pen.box(g, 0, h - (small ? 10 : 22), w, 30, 0, '#a9c98e');
    for (const [y0, y1, n, f] of [[A.y0, md, '우주', 1], [md, h - (small ? 10 : 22), '땅 가까이', .45]]) { const y = (y0 + y1) / 2 + (small ? 4 : 6), x = x0 + W * .24 + (W * .72 - L * .5) * f * k * k; if (f < 1) for (let i = 0; i < 12; i++) { const a = x + L * .55 + ((i * 37) % 40) * (small ? .5 : 1), b = y + ((i % 5) - 2) * (small ? 6 : 12); pen.dot(g, a, b, small ? 2 : 3.4, 'rgba(70,120,180,.55)'); } if (done) plume(g, x - L * .55, y, 1.4, 1.4, m.t, L * .085, small ? 70 : 150, small); rocket(g, x, y, L, {}); pen.chip(g, n, x0 + (small ? 8 : 50), y0 + (small ? 16 : 28), px, {al: 'left', c: f < 1 ? '#235fa0' : '#5a4fa0', W: w}); if (f < 1 && done) pen.arrow(g, x + L * .56 + (small ? 34 : 70), y, x + L * .56 + 4, y, '#4a7fb5', small ? 3 : 5); }
  };
  /* 줄이 끊어진 우주인 */
  const drift = (g, w, h, m, done) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), W = w - x0 - (small ? 6 : 22), y = A.y0 + (h - A.y0) * .56, S = small ? 86 : 180, t = still ? 1.6 : done ? min(m.t % 6, 4.6) : 0, px = small ? 13 : 16, X = x0 + W * .42 + (t > .6 ? (t - .6) * W * .085 : 0), dx = x0 + W * .86, L = small ? 130 : 280;
    pen.fade(g, 0, 0, w, h, '#9aa8e0', '#c9cdf0', '#e9e6f6'); stars(g, w, h);
    /* 우주선 */
    g.save(); g.translate(dx, y - S * .3); pen.box(g, -L * .16, -L * .2, L * .5, L * .4, L * .06, '#eef1f6'); pen.box(g, -L * .2, -L * .11, L * .06, L * .22, 3, '#7b8794'); pen.dot(g, L * .02, -L * .03, L * .06, '#8fb4dd'); pen.box(g, -L * .05, L * .2, L * .06, L * .2, 2, '#4d6fb0'); pen.box(g, -L * .05, -L * .4, L * .06, L * .2, 2, '#4d6fb0'); g.restore();
    const a = sin((still ? 0 : m.t) * .7) * .05; g.save(); g.translate(X, y); g.rotate(-.14 + a); person(g, 0, S * .5, S, {suit: 1, arm: .72}); g.restore();
    const tool = (p, q) => { g.save(); g.translate(p, q); g.rotate(m.t * (done ? 2 : 0) + .6); pen.box(g, -S * .15, -S * .025, S * .24, S * .05, 2, '#6b7785'); pen.dot(g, S * .12, 0, S * .06, '#6b7785'); pen.dot(g, S * .15, 0, S * .03, '#c9cdf0'); g.restore(); };
    const go = max(0, t - .6), bx = X - S * .34 - go * W * .23, by = y - S * .24; tool(done ? bx : X - S * .32, by); if (done && t > .7) { pen.arrow(g, bx - S * .16, by, bx - S * .5, by, GAST, small ? 3.4 : 6); pen.arrow(g, X + S * .3, y - S * .05, X + S * .66, y - S * .05, PUSH, small ? 3.4 : 6); }
    if (!done) pen.chip(g, '공구', X - S * .36, by - (small ? 18 : 34), px, {c: C.soft, W: w}); pen.chip(g, '우주선', dx + L * .06, y - S * .3 + L * .46 + (small ? 8 : 16), px, {c: C.soft, W: w});
  };

  const bae = x => `${trim(x, 1)}`;
  const gasP = {
    k: '가스', nick: '가스 내뿜기',
    s: {q: 1, u: 1}, b: {q: 1, u: 1}, act: 'q', cols: '1.1fr 1fr 1.15fr',
    n: {
      q: {i: 1, at: [0, 0], n: '1초에 내뿜는 가스', u: '배', d: 1, fmt: bae, min: 1, max: 3, step: .5, x0: 0, c: GAS, t: GAST, tag: () => ''},
      u: {i: 1, at: [0, 1], n: '가스가 나가는 빠르기', u: '배', d: 1, fmt: bae, min: 1, max: 3, step: .5, x0: 0, c: FAST, tag: () => ''},
      F: {at: [1, .5], n: '로켓을 미는 힘', u: '배', d: 2, fmt: x => trim(x, 2), c: PUSH, f: s => M.push(s.q, s.u), lo: () => 0, tag: () => '', e: s => `${tint(GAST, bae(s.q))} × ${tint(FAST, bae(s.u))}`},
      V: {at: [2, .5], n: '다 쓴 뒤의 빠르기', u: '배', d: 1, fmt: bae, c: VEL, f: s => M.speed(s.q, s.u, 5) / M.speed(1, 1, 5), lo: () => 0, tag: () => '', e: () => '같은 시간 동안 내뿜은 뒤'},
    },
    l: [['q', 'F', '많이 밀어낼수록'], ['u', 'F', '세게 밀어낼수록'], ['F', 'V', '가벼워지며 점점 더']],
    touch(m) { m.t = 0; }, enter(m) { m.mem.d = 0; m.mem.t0 = 0; },
    steps: [
      {
        k: '예상', h: '공기도 없는 우주에서<br>로켓은 빨라질 수 있을까요?', p: '우주에는 바퀴로 밀 땅도, 날개로 밀 공기도 없어요. 엔진을 켜면 어떻게 될까요?',
        s: {q: 1, u: 1}, show: [], fix: 1, ui: {sp: 1, off: 1}, ask: ['밀 것이 없어 못 빨라진다', '내뿜은 가스에 밀려 빨라진다', '햇빛에 밀려 빨라진다'],
        a: {h: '가스를 뒤로 밀면<br>가스도 로켓을 앞으로 밀어요', show: [], ui: {sp: 1, off: 0, arrows: 1}, p: ['바깥에는 밀 것이 없지만, 밀어낼 가스를 로켓이 싣고 가요.', '맞아요. 바깥의 공기를 미는 것이 아니라 싣고 간 가스를 밀어내요.', '햇빛도 아주 약하게 밀기는 해요. 로켓은 싣고 간 가스를 밀어내며 빨라져요.']},
        go: '얼음판에서 해 볼까요?',
      },
      {
        k: '던지기', h: '공을 뒤로 던지면<br>썰매는 앞으로 밀려요', p: '미끄러운 얼음판에서 공을 던졌어요. 던지기 전의 운동량이 0이니, 공이 뒤로 가져간 만큼 썰매가 앞으로 가져야 해요. 운동량 보존이에요.',
        s: {q: 1, u: 1}, show: [], lit: [], fix: 1, ui: {ice: 1},
      },
      {
        k: '되풀이', h: '계속 던지면<br>점점 더 빨라져요', p: '공을 던질 때마다 썰매가 조금씩 빨라져요. 공이 줄어 썰매가 가벼워지니 뒤에 던진 공이 더 많이 밀어 줘요.',
        s: {q: 1, u: 1}, show: [], lit: [], fix: 1, ui: {ice: 4},
      },
      {
        k: '엔진', h: '로켓은 공 대신<br>뜨거운 가스를 던져요', p: '연료를 태우면 뜨거운 가스가 사방으로 벽을 때려요. 뒤는 뚫려 있어서 앞 벽만 밀리고, 가스는 뒤로 쏟아져 나가요. 우주에는 산소가 없으니 태울 산소도 싣고 가요.',
        s: {q: 1, u: 1}, show: [], lit: [], fix: 1, ui: {eng: 1},
      },
      {
        k: '더 세게', h: '2배 많이, 또는 2배 빠르게<br>내뿜으면 2배로 밀려요', p: '1초 동안 뒤로 나간 운동량이 로켓을 미는 힘이에요. 연료를 아끼려면 많이 내뿜기보다 빠르게 내뿜는 쪽이 좋아요.',
        s: {q: 1, u: 2}, act: 'u', show: ['q', 'u', 'F'], lit: ['q', 'u', 'F'], fix: 1, ui: {flt: 1},
      },
      {
        k: '가벼워짐', h: '연료를 쓸수록 가벼워져서<br>더 빨리 빨라져요', p: '미는 힘은 그대로인데 로켓이 가벼워지니 가속도가 커져요. 그래서 빠르기가 곧은 선보다 위로 휘어 올라가요.',
        s: {q: 3, u: 1}, show: ['q', 'u', 'F', 'V'], fix: 1, ui: {sp: 1, graph: 1, str: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.q * s.u === 1 ? '아래에서 가스의 양과<br>빠르기를 바꿔 보세요' : `로켓을 ${trim(s.q * s.u, 2)}배로 밀면<br>${trim(M.speed(s.q, s.u, 5) / M.speed(1, 1, 5), 1)}배 빨라져요`), p: '가스를 많이 내뿜으면 로켓이 더 가벼워져서 조금 더 이득이에요. 대신 연료가 빨리 떨어져요. <b>m₁v₁ + m₂v₂ = 0</b>',
        s: {q: 2, u: 1.5}, ui: {sp: 1, graph: 1, q: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '같은 엔진을 켜면<br>어디에서 더 빨리 빨라질까요?', p: '우주에서 켤 때와 땅 가까이에서 켤 때를 견주어요. 둘 다 옆으로 날아가요.',
            s: {q: 1, u: 1}, b: {q: 1, u: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {two: 1}, after: {two: 2}, ask: ['밀 공기가 있는 땅 가까이', '공기가 없는 우주', '둘이 똑같다'], ok: 1,
            yes: '맞았어요. 우주가 더 좋아요', yp: '공기는 로켓을 밀어 주지 않고 오히려 앞을 가로막아요. 가스도 공기가 없을 때 더 시원하게 빠져나가요.',
            why: ['로켓이 미는 것은 공기가 아니라 싣고 간 가스예요.', '', '땅 가까이에서는 앞에 있는 공기를 헤치고 가야 해요.'],
          },
          {
            h: '로켓을 6배로 밀도록<br>엔진을 맞춰 보세요', p: '내뿜는 양과 빠르기를 정하고 엔진을 켜 보세요.',
            s: {q: 1, u: 1}, b: {q: 1, u: 1}, show: ['q', 'u'], ui: {sp: 1, off: 1}, btn: '켜기', throw: m => { m.ui.off = 0; m.ui.arrows = 1; m.t = 0; return 1.6; }, after: {off: 0, arrows: 0, graph: 1},
            ok: m => abs(m.s.q * m.s.u - 6) < .01, yes: '맞았어요. 2배와 3배로 6배예요', yp: '많이 내뿜는 몫과 빠르게 내뿜는 몫을 곱해요. 어느 쪽을 3배로 해도 미는 힘은 같아요.',
            no: ({s}) => `${trim(s.q * s.u, 2)}배로 밀렸어요. ${s.q * s.u < 6 ? '더 세게 밀어야 해요.' : '조금 약하게 해 보세요.'}`,
          },
          {
            h: '줄이 끊어진 우주인은<br>어떻게 돌아갈까요?', p: '우주선은 오른쪽에 있고, 손에는 무거운 공구가 하나 있어요.',
            s: {q: 1, u: 1}, b: {q: 1, u: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {ast: 1}, after: {ast: 2}, ask: ['팔을 저어 헤엄친다', '공구를 우주선 쪽으로 던진다', '공구를 우주선 반대쪽으로 던진다'], ok: 2,
            yes: '맞았어요. 반대쪽으로 던져요', yp: '공구가 왼쪽으로 운동량을 가져가면 우주인은 오른쪽으로 똑같이 얻어요. 우주인이 등에 메는 장치도 가스를 내뿜어 움직여요.',
            why: ['헤엄은 물을 밀어서 나아가요. 우주에는 밀 물이 없어요.', '공구가 우주선 쪽으로 가면 우주인은 어느 쪽으로 밀릴까요?', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.ice) ice(g, w, h, m, ui.ice);
      else if (ui.eng) engine(g, w, h, m);
      else if (ui.flt) fleet(g, w, h, m);
      else if (ui.two) twoPlace(g, w, h, m, ui.two === 2);
      else if (ui.ast) drift(g, w, h, m, ui.ast === 2);
      else space(g, w, h, m, {off: ui.off, arrows: ui.arrows, graph: ui.graph, str: ui.str, q: ui.q});
      veil(g, A.x0, h, SKY);
    },
  };

  /* ── ② 궤도까지 ── */
  const CUT = [[0, 1], [0, .58, 1], [0, .48, .8, 1]];                          // 단의 경계(위성 덮개 아래의 몸통을 1 로)
  /* 선 로켓. (x, y) 는 꼬리, ang 은 머리의 방향(위가 0, 오른쪽이 +), from 단부터 남아 있다. fuel(i) 는 남은 몫 */
  const stack = (g, x, y, L, ang, n, from, fuel, o = {}) => {
    const cut = CUT[n - 1], B = L * .8, R = L * .062;
    g.save(); g.translate(x, y); g.rotate(ang);
    const y0 = -B * cut[from];
    for (let i = from; i < n; i++) {
      const a = -B * cut[i], b = -B * cut[i + 1], r = R * (n > 1 && i === n - 1 ? .8 : 1);
      pen.area(g, [[-r * .62, a + L * .035], [r * .62, a + L * .035], [r * .4, a], [-r * .4, a]], '#5f6b78');
      const s = g.createLinearGradient(-r, 0, r, 0); s.addColorStop(0, '#fff'); s.addColorStop(.6, '#eef1f6'); s.addColorStop(1, '#bcc6d4'); pen.box(g, -r, b, r * 2, a - b, r * .2, s); g.strokeStyle = '#a3afbf'; g.lineWidth = max(.8, L * .004); g.beginPath(); g.roundRect(-r, b, r * 2, a - b, r * .2); g.stroke();
      if (o.open) { const H = (a - b) * .8, f = clamp(fuel(i), 0, 1); pen.box(g, -r * .72, b + (a - b) * .1, r * 1.44, H, r * .3, '#dfe6ef'); if (f > .02) pen.box(g, -r * .72, b + (a - b) * .1 + H * (1 - f), r * 1.44, H * f, r * .3, '#f3a24a'); }
      else { pen.box(g, -r, a - (a - b) * .16, r * 2, (a - b) * .06, 0, '#3f6fbf'); }
    }
    const r = R * (n > 1 ? .8 : 1), t = -B; g.beginPath(); g.moveTo(-r, t); g.lineTo(-r, t - L * .1); g.quadraticCurveTo(-r * .8, t - L * .17, 0, t - L * .2); g.quadraticCurveTo(r * .8, t - L * .17, r, t - L * .1); g.lineTo(r, t); g.closePath(); g.fillStyle = '#4f9a6b'; g.fill();
    if (o.fire) { const f = still ? 1 : 1 + .15 * sin(m0.t * 34), q = R * (from === n - 1 && n > 1 ? .6 : 1); pen.area(g, [[-q * .7, y0 + L * .035], [q * .7, y0 + L * .035], [q * .35, y0 + L * .15 * f], [0, y0 + L * .24 * f], [-q * .35, y0 + L * .15 * f]], '#f59a3a'); pen.area(g, [[-q * .35, y0 + L * .035], [q * .35, y0 + L * .035], [0, y0 + L * .15 * f]], '#ffe08a'); }
    g.restore();
  };
  let m0 = {t: 0};
  /* 버려진 단 */
  const spent = (g, x, y, L, ang, n, i, a = 1) => { const cut = CUT[n - 1], B = L * .8, R = L * .062, l = B * (cut[i + 1] - cut[i]); g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(ang); pen.box(g, -R, -l / 2, R * 2, l, R * .2, '#cfd6e0'); g.strokeStyle = '#8f9cad'; g.lineWidth = max(.8, L * .004); g.strokeRect(-R, -l / 2, R * 2, l); pen.area(g, [[-R * .6, l / 2 + L * .035], [R * .6, l / 2 + L * .035], [R * .4, l / 2], [-R * .4, l / 2]], '#5f6b78'); g.restore(); };
  const satellite = (g, x, y, q, a) => { g.save(); g.translate(x, y); g.rotate(a); for (const e of [-1, 1]) pen.box(g, e < 0 ? -34 * q : 10 * q, -7 * q, 24 * q, 14 * q, 1, '#3e63b8'); pen.box(g, -9 * q, -9 * q, 18 * q, 18 * q, 2, '#e8c56a'); g.restore(); };

  /* 지구 둘레를 옆에서 본 모습 */
  const earth = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 - (small ? 0 : 20), W = w - x0, R = small ? 330 : 720, cx = x0 + W * .46, yb = h - (small ? 58 : 124), cy = yb + R;
    pen.fade(g, 0, 0, w, h, '#8f9fdd', '#c6cdf2', '#e4ebfb'); stars(g, w, h * .7);
    const s = g.createRadialGradient(cx, cy, R - 2, cx, cy, R + (small ? 26 : 54)); s.addColorStop(0, 'rgba(150,205,250,.95)'); s.addColorStop(1, 'rgba(150,205,250,0)'); pen.dot(g, cx, cy, R + (small ? 26 : 54), s);
    const e = g.createRadialGradient(cx, cy, R * .8, cx, cy, R); e.addColorStop(0, '#2f6fb4'); e.addColorStop(1, '#69acdf'); pen.dot(g, cx, cy, R, e);
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); const el = (a, d, rx, ry, c) => { const t = -PI / 2 + a; g.beginPath(); g.ellipse(cx + cos(t) * (R - d), cy + sin(t) * (R - d), rx, ry, a, 0, 7); g.fillStyle = c; g.fill(); }, q = small ? .5 : 1;
    for (const [a, d, rx, ry] of [[-.36, 30, 90, 26], [-.05, 60, 110, 24], [.3, 36, 100, 26]]) el(a, d * q, rx * q, ry * q, '#74b77d'); for (const [a, d, rx] of [[-.2, 16, 60], [.12, 24, 70], [.44, 14, 50]]) el(a, d * q, rx * q, 7 * q, 'rgba(255,255,255,.75)'); g.restore();
    return {cx, cy, R, at: (th, alt) => [cx + sin(th) * (R + alt), cy - cos(th) * (R + alt)]};
  };
  /* 비행. side 옆으로 눕기, n 단 수. 되돌려 주는 것: 길(θ, 높이)와 단을 버리는 때 */
  const T0 = 3.6, TH0 = -.3;
  const route = (n, side, small) => {
    const H = small ? 84 : 184, ok = M.reach(n, side), k = M.rocket(n).k;
    if (!side) return {H, ok, end: 7.4, f: t => { const u = t / T0; return [TH0, t < T0 ? H * 1.05 * (1 - (1 - u) ** 2) : max(0, H * 1.05 * (1 - ((t - T0) / (T0 * .95)) ** 2))]; }};
    if (ok) return {H, ok, end: 9.5, f: t => { const u = min(1, t / T0); return [TH0 + .34 * u * u + max(0, t - T0) * .19, H * (1 - (1 - u) ** 2)]; }};
    return {H, ok, end: 7.6, f: t => { const u = min(1, t / T0), d = max(0, t - T0); return [TH0 + .34 * u * u * k + d * .19 * k, max(0, H * k * (1 - (1 - u) ** 2) - H * k * (d / 3.1) ** 2)]; }};
  };
  const flight = (g, w, h, m, o) => {
    const {small} = m, n = o.n, E = earth(g, w, h, m), r = route(n, o.side, small), px = small ? 13 : 16, t = o.off ? 0 : still ? T0 * .8 : o.once ? min(m.t, r.end) : m.t % (r.end + .6), L = small ? 50 : 100;
    m0 = m;
    const [px0, py0] = E.at(TH0, 0); g.save(); g.translate(px0, py0); g.rotate(TH0); pen.box(g, small ? -11 : -22, small ? -3 : -6, small ? 22 : 44, small ? 4 : 8, 2, '#5b6673'); pen.box(g, small ? -11 : -23, small ? -20 : -44, small ? 3 : 6, small ? 20 : 44, 1, '#8a6a55'); g.restore();
    /* 도는 길 */
    g.beginPath(); g.arc(E.cx, E.cy, E.R + r.H, -PI / 2 - .62, -PI / 2 + .9); g.setLineDash([7, 7]); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = small ? 1.6 : 2.4; g.stroke(); g.setLineDash([]);
    if (o.orbit !== 0) { const [a, b] = E.at(small ? .36 : .4, r.H); pen.chip(g, '위성이 도는 길', a, b - (small ? 14 : 26), px, {c: GO, W: w}); }
    const P = []; for (let q = 0; q <= 60; q++) P.push(E.at(...r.f(t * q / 60))); pen.line(g, P, 'rgba(255,255,255,.9)', small ? 4 : 7); pen.line(g, P, o.side ? TURN : PUSH, small ? 2 : 3.4);
    /* 단을 버리는 자리 */
    for (let i = 0; i < n - 1; i++) { const ti = T0 * (i + 1) / n; if (t > ti) { const e = t - ti, [a, b] = r.f(ti), alt = b * (1 + .12 * e) - (small ? 16 : 34) * e * e; if (alt > 0) { const [x, y] = E.at(a + .03 * e, alt); spent(g, x, y, L, .9 + e * 1.6 + a, n, i, 1); } if (o.mark) { const [x, y] = E.at(a, b); pen.dot(g, x, y, small ? 4 : 6, '#fff'); pen.dot(g, x, y, small ? 2.6 : 4, PUSH); pen.chip(g, o.mark[i], x + (small ? 10 : 20), y + (small ? 7 : 14), px, {al: 'left', c: '#8a3a2c', W: w}); } } }
    const [a, b] = r.f(t), [x, y] = E.at(a, b), [x2, y2] = E.at(...r.f(t + .04)), burn = t < T0, ang = t < .05 ? TH0 : atan2(x2 - x, -(y2 - y));
    if (t > T0 + .3 && r.ok) satellite(g, x, y, small ? .5 : .95, a); else if (b > 0 || burn) { const from = min(n - 1, floor(t / T0 * n)), B = L * .8 * CUT[n - 1][from]; stack(g, x + (burn ? 0 : 0) - sin(ang) * B * 1, y + cos(ang) * B, L, burn || o.side ? ang : TH0 + (t > T0 ? PI * clamp((t - T0) / 1.4, 0, 1) : 0), n, from, () => 1, {fire: burn && !o.off}); }
    if (!burn && t > T0 + .6 && !r.ok) { if (b <= 0) { pen.dot(g, x, y, small ? 8 : 16, 'rgba(255,150,70,.6)'); pen.dot(g, x, y, small ? 4 : 8, 'rgba(255,220,130,.9)'); } pen.chip(g, '도로 떨어져요', E.cx + (small ? 0 : 20), h - (small ? 18 : 36), px + (small ? .5 : 2), {c: PUSH, W: w}); }
    if (!burn && t > T0 + .6 && r.ok) pen.chip(g, '떨어지지 않고 돌아요', E.cx + (small ? 0 : 20), h - (small ? 18 : 36), px + (small ? .5 : 2), {c: GO, W: w});
    if (o.mark && t > T0 + .3) { const [q, z] = E.at(...r.f(T0)); pen.dot(g, q, z, small ? 4 : 6, '#fff'); pen.dot(g, q, z, small ? 2.6 : 4, GO); pen.chip(g, o.mark[n - 1], q, z - (small ? 15 : 27), px, {c: GO, W: w}); }
  };
  /* 떨어지는 만큼 땅도 굽는다 */
  const curve = (g, w, h, m) => {
    const {small} = m, E = earth(g, w, h, m), H = small ? 84 : 184, px = small ? 13 : 16, T = 5, t = still ? 2.6 : m.t % T, a = -.4 + t * .19, [x, y] = E.at(a, H);
    g.beginPath(); g.arc(E.cx, E.cy, E.R + H, -PI / 2 - .62, -PI / 2 + .9); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = small ? 2 : 3; g.stroke();
    const l = small ? 74 : 160; pen.line(g, [[x, y], [x + cos(a) * l, y + sin(a) * l]], 'rgba(60,80,140,.45)', small ? 1.6 : 2.4, [6, 5]);
    pen.arrow(g, x, y, x + cos(a) * l * .62, y + sin(a) * l * .62, VEL, small ? 4 : 7); pen.arrow(g, x, y, x - sin(a) * l * .42, y + cos(a) * l * .42, FAST, small ? 4 : 7);
    satellite(g, x, y, small ? .6 : 1.1, a); pen.chip(g, small ? '옆으로 7.5 km/s' : '옆으로 1초에 7.5 km', x + cos(a) * l * .6, y + sin(a) * l * .6 - (small ? 17 : 32), px, {c: VEL, W: w}); pen.chip(g, '중력', x - sin(a) * l * .42 + (small ? 9 : 18), y + cos(a) * l * .42, px, {al: 'left', c: FAST, W: w});
    pen.chip(g, '떨어지는 만큼 땅도 굽어요', E.cx + (small ? 0 : 20), h - (small ? 18 : 36), px + (small ? .5 : 2), {c: GO, W: w});
  };
  /* 연료를 태우며 빨라지기. 오른쪽 기둥은 궤도에 필요한 빠르기의 몇 % */
  const burn = (g, w, h, m, n, o = {}) => {
    const {A, small} = m, r = M.rocket(n), x0 = A.x0 + (small ? 4 : 14), W = w - x0 - (small ? 6 : 22), T = 5.4, t = still ? T : m.t % (T + 1.8), px = small ? 13 : 16, u = min(1, t / T) * n, i = min(n - 1, floor(u)), f = u >= n ? 0 : 1 - (u - i), S = r.stages[i], mm = S.end + S.fuel * f, V = (S.v0 + M.U * Math.log(S.m / mm)) * (r.v / (r.v + M.LOSS)) / M.NEED, L = (h - A.y0 - (small ? 40 : 84)), X = x0 + W * (small ? .2 : .22), Y = h - (small ? 26 : 56) - (still ? 0 : 3 * sin(m.t * 5));
    m0 = m;
    pen.fade(g, 0, 0, w, h, '#8f9fdd', '#c6cdf2', '#e9ecfa'); stars(g, w, h);
    for (let j = 0; j < i; j++) { const e = (u - j - 1) * T / n, l = L * .8 * CUT[n - 1][j]; if (e < 2.4) spent(g, X - (small ? 10 : 24) * e * 1.6, Y - l - L * .2 + (small ? 40 : 90) * e * e, L, -.2 - e * .8, n, j, 1); }
    stack(g, X, Y, L, 0, n, i, j => (j === i ? f : 1), {open: 1, fire: f > 0});
    /* 지금 밀고 가는 무게 */
    const cx = x0 + W * (small ? .38 : .4), cw = small ? W * .34 : W * .3, cy = A.y0 + (small ? 4 : 14), ch = h - cy - (small ? 8 : 24), b = cy + ch - (small ? 40 : 66), z = (ch - (small ? 74 : 124)) / 18.5; card(g, cx, cy, cw, ch);
    pen.text(g, small ? '남은 무게' : '지금 밀고 가는 무게', cx + cw / 2, cy + (small ? 13 : 24), px, {halo: 0, w: 600}); const fl = r.stages.slice(i + 1).reduce((a, q) => a + q.fuel, 0) + S.fuel * f, sh = r.stages.slice(i).reduce((a, q) => a + q.shell, 0), bw = cw * .4, bx = cx + (small ? 12 : 28), tp = cy + (small ? 28 : 48);
    const hs = max(3, sh * z), hl = max(3, M.LOAD * z), hf = min(fl * z, b - hs - hl - tp); pen.box(g, bx, b - hl, bw, hl, 2, GO); pen.box(g, bx, b - hl - hs, bw, hs, 2, SHELL); if (hf > 1) { pen.box(g, bx, b - hl - hs - hf, bw, hf, 2, GAS); if (fl * z > hf + 1) for (const q of [0, 1]) pen.line(g, [[bx - 3, tp + 12 + q * 7], [bx + bw / 2, tp + 7 + q * 7], [bx + bw + 3, tp + 12 + q * 7]], '#fff', small ? 2 : 3); }
    const tx = bx + bw + (small ? 5 : 12), lab = (y, s, c) => pen.text(g, s, tx, y, px, {al: 'left', halo: 0, w: 600, c}); lab(b - hl / 2 + (small ? 3 : 4), '위성', '#2c6b47'); lab(min(b - hl - hs / 2, b - (small ? 15 : 22)), '빈 통', '#56626e'); if (hf > (small ? 20 : 30)) lab(b - hl - hs - hf / 2 - (small ? 8 : 6), '연료', GAST);
    pen.text(g, `${num(mm, mm < 20 ? 1 : 0)}톤`, cx + cw / 2, b + (small ? 20 : 34), small ? 16 : 24, {halo: 0, w: 600});
    /* 빠르기 */
    const vx = x0 + W * (small ? .75 : .75), vw = x0 + W - vx; card(g, vx, cy, vw, ch); pen.text(g, '빠르기', vx + vw / 2, cy + (small ? 13 : 24), px, {halo: 0, w: 600, c: VEL}); const vb = b, vH = b - tp - (small ? 4 : 10), vz = vH / 1.4, gw = vw * .36, gx = vx + (small ? 10 : 24); pen.box(g, gx, vb - vH, gw, vH, 3, '#e9edf2'); const q = clamp(V, 0, 1.4); pen.box(g, gx, vb - q * vz, gw, q * vz, 3, V >= 1 ? GO : VEL);
    const ly = vb - vz; pen.line(g, [[gx - (small ? 4 : 8), ly], [vx + vw - (small ? 5 : 10), ly]], GO, small ? 2 : 3, [6, 4]); pen.text(g, small ? '궤도' : '궤도에 남는', gx + gw + (small ? 5 : 12), ly + (small ? 11 : 16), px, {al: 'left', halo: 0, c: '#2c6b47'}); if (!small) pen.text(g, '빠르기', gx + gw + 12, ly + 36, px, {al: 'left', halo: 0, c: '#2c6b47'});
    pen.text(g, `${num(max(0, V) * 100)}%`, vx + vw / 2, b + (small ? 20 : 34), small ? 16 : 24, {halo: 0, w: 600, c: V >= 1 ? GO : VEL});
  };
  /* 도는 지구를 북극 위에서 본 모습 */
  const spin = (g, w, h, m, done) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, cx = x0 + W * .5, cy = A.y0 + (h - A.y0) * .54, R = (h - A.y0) * (small ? .33 : .33), px = small ? 13 : 16, a = still ? .4 : m.t * .35;
    pen.fade(g, 0, 0, w, h, '#8f9fdd', '#c6cdf2', '#e9ecfa'); stars(g, w, h); const s = g.createRadialGradient(cx, cy, R * .2, cx, cy, R); s.addColorStop(0, '#8cc4ee'); s.addColorStop(1, '#4d92cf'); pen.dot(g, cx, cy, R, s);
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.translate(cx, cy); g.rotate(-a); for (const [u, v, p, q, r] of [[.45, .1, .34, .2, .5], [-.4, .3, .3, .26, 1], [-.1, -.55, .4, .18, .2]]) { g.beginPath(); g.ellipse(u * R, v * R, p * R, q * R, r, 0, 7); g.fillStyle = '#74b77d'; g.fill(); } g.beginPath(); g.arc(0, 0, R * .18, 0, 7); g.fillStyle = '#fff'; g.fill(); g.restore(); if (!small) pen.text(g, '북극', cx, cy, 14, {c: C.soft, halo: 0});
    g.beginPath(); g.arc(cx, cy, R * 1.16, -PI * .1, -PI * .42, true); g.strokeStyle = VEL; g.lineWidth = small ? 3 : 5; g.stroke(); const e = -PI * .42, X = cx + cos(e) * R * 1.16, Y = cy + sin(e) * R * 1.16; pen.arrow(g, X + (small ? 6 : 12), Y + 1, X - (small ? 10 : 20), Y - (small ? 1 : 2), VEL, small ? 3.4 : 6); pen.chip(g, '지구가 도는 쪽', cx + R * 1.1, cy - R * 1.02, px, {al: 'left', c: VEL, W: w});
    const L = small ? 40 : 84, yy = cy - R * 0; m0 = m; for (const [q, n, c, len] of done ? [[1, '동쪽으로', GO, 1.5], [-1, '서쪽으로', PUSH, .55]] : [[1, '?', C.soft, 1], [-1, '?', C.soft, 1]]) { const bx = cx + (q > 0 ? R * 1.02 : -R * 1.02), up = q > 0 ? -1 : -1; pen.arrow(g, bx + q * (small ? 12 : 26), yy, bx + q * (small ? 12 : 26), yy + up * L * len, c, small ? 4 : 8); pen.chip(g, n, bx + q * (small ? 22 : 46), yy - L * .3, px, {al: q > 0 ? 'left' : 'right', c, W: w}); }
  };

  const orbit = {
    k: '궤도까지', nick: '궤도에 오르기',
    s: {n: 2, a: 1}, b: {n: 2, a: 1}, act: 'n', cols: '1.05fr 1.1fr 1.15fr 1fr',
    n: {
      n: {i: 1, at: [0, 0], n: '로켓의 단', opts: ['1단', '2단', '3단'], c: GAS, t: GAST},
      a: {i: 1, at: [0, 1], n: '가는 길', opts: ['위로만', '옆으로'], c: TURN},
      w: {at: [1, 0], n: '끝까지 끌고 간 빈 통', u: '톤', d: 1, c: SHELL, f: s => M.rocket(round(s.n) + 1).shell, lo: () => 0, tag: () => '', plain: 1, e: () => '전체 200톤 가운데'},
      V: {at: [2, 0], n: '다 쓴 뒤 빠르기', u: '%', d: 0, c: VEL, f: s => 100 * M.rocket(round(s.n) + 1).k, lo: () => 0, tag: () => '', plain: 1, e: () => '100%면 궤도에 남아요'},
      r: {at: [3, .5], n: '그다음에는', u: '', c: GO, col: s => (M.reach(round(s.n) + 1, round(s.a)) ? GO : PUSH), f: s => M.reach(round(s.n) + 1, round(s.a)), fmt: x => (x > .5 ? '돌아요' : '떨어져요'), tag: () => '', plain: 1, e: s => (round(s.a) ? (M.rocket(round(s.n) + 1).ok ? '옆으로 충분히 빨라요' : '빠르기가 모자라요') : '옆으로 가는 빠르기가 없어요')},
    },
    l: [['n', 'w', '나누어 버릴수록'], ['w', 'V', '가벼워서 더 빨라져요'], ['V', 'r', '100%를 넘어야 해요'], ['a', 'r']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '위성을 실은 로켓은<br>어떤 길로 올라갈까요?', p: '700 km 위에서 지구를 도는 위성이에요. 어떻게 쏘아야 할까요?',
        s: {n: 2, a: 1}, show: [], fix: 1, ui: {fly: 1, off: 1}, ask: ['곧장 위로만 간다', '위로 가다가 옆으로 눕는다', '처음부터 옆으로 간다'],
        a: {h: '위로 가다가<br>점점 옆으로 누워요', show: ['a'], ui: {fly: 1, off: 0}, p: ['처음에는 위로 가지만 곧 옆으로 누워요. 왜 그런지 볼까요?', '맞아요. 공기가 짙은 곳은 위로 빨리 벗어나고, 그다음에는 옆으로 달려요.', '처음에는 공기가 짙은 곳을 벗어나려고 위로 가요. 그다음에 옆으로 누워요.']},
        go: '위로만 가면요?',
      },
      {
        k: '위로만', h: '위로만 가면 우주에 닿아도<br>도로 떨어져요', p: '700 km까지 올라가도 중력은 땅에서의 80%나 돼요. 엔진이 꺼지면 위로 던진 공처럼 떨어져요.',
        s: {n: 2, a: 0}, show: ['a', 'r'], lit: ['a', 'r'], fix: 1, ui: {fly: 1},
      },
      {
        k: '옆으로', h: '옆으로 아주 빠르게 달리면<br>떨어져도 땅에 닿지 않아요', p: '1초에 7.5 km로 달리면 떨어지는 만큼 둥근 땅도 굽어 내려가요. 그래서 로켓은 연료를 거의 다 옆으로 빨라지는 데 써요.',
        s: {n: 2, a: 1}, show: ['a', 'r'], lit: ['a', 'r'], fix: 1, ui: {bend: 1},
      },
      {
        k: '빈 통', h: '한 덩이로 만들면<br>빈 통까지 끌고 가야 해요', p: '200톤짜리 로켓은 거의 다 연료예요. 다 쓰고 나면 2톤짜리 위성을 위해 16톤의 빈 통을 밀고 있어요. 그래서 빠르기가 모자라요.',
        s: {n: 0, a: 1}, b: {n: 0, a: 1}, show: ['n', 'w', 'V'], lit: ['n', 'w', 'V'], fix: 1, ui: {burn: 1},
      },
      {
        k: '단 분리', h: '다 쓴 통을 버리면<br>같은 연료로 더 빨라져요', p: '무게는 똑같이 200톤인데 세 덩이로 나누었어요. 다 쓴 통을 버릴 때마다 가벼워져서 남은 연료가 더 많이 빠르게 해 줘요.',
        s: {n: 2, a: 1}, b: {n: 2, a: 1}, show: ['n', 'w', 'V'], lit: ['n', 'w', 'V'], fix: 1, ui: {burn: 1},
      },
      {
        k: '누리호', h: '누리호도 세 단을<br>차례로 버리며 올라갔어요', p: '2022년 두 번째 발사에서 59 km쯤에서 1단을, 258 km에서 2단을 버리고 700 km에 위성을 올려놓았어요. 그림의 높이는 실제 비율이 아니에요.',
        s: {n: 2, a: 1}, fix: 1, ui: {fly: 1, nuri: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (!round(s.a) ? '위로만 가면<br>몇 단이라도 떨어져요' : M.rocket(round(s.n) + 1).ok ? `${round(s.n) + 1}단으로 옆으로 누우면<br>지구를 돌아요` : '1단으로는<br>빠르기가 모자라 떨어져요'), p: '단의 수와 가는 길을 바꿔 보세요. 200톤짜리 로켓을 어림한 모형이에요. 단을 더 늘리면 조금 더 빨라지지만 만들기가 복잡해져요.',
        s: {n: 0, a: 1}, b: {n: 0, a: 1}, ui: {fly: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '단을 가장 적게 써서<br>궤도에 올려 보세요', p: '단이 적을수록 만들기 쉬워요. 단의 수와 길을 정하고 쏘아 보세요.',
            s: {n: 0, a: 0}, b: {n: 0, a: 0}, show: ['n', 'a'], ui: {fly: 1, off: 1}, btn: '발사', throw: m => { m.ui.off = 0; m.ui.once = 1; m.t = 0; return 6; }, after: {off: 0, once: 0},
            ok: m => round(m.s.n) === 1 && round(m.s.a) === 1, yes: '맞았어요. 2단이면 돼요', yp: '한 번만 버려도 끝까지 끌고 가는 빈 통이 16톤에서 1.4톤으로 줄어요. 실제로도 2단 로켓이 많이 쓰여요.',
            no: ({s}) => (!round(s.a) ? '우주에 닿았다가 도로 떨어졌어요. 길을 바꿔 보세요.' : round(s.n) === 0 ? '빠르기가 모자라 떨어졌어요. 빈 통을 버려 보세요.' : '궤도에 올랐어요. 그런데 단을 하나 줄여도 돼요.'),
          },
          {
            h: '로켓은 왜 적도 가까이에서<br>동쪽으로 많이 쏠까요?', p: '프랑스의 발사장은 남아메리카의 적도 가까이에 있어요.',
            s: {n: 2, a: 1}, b: {n: 2, a: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {spin: 1}, after: {spin: 2}, ask: ['적도의 하늘이 더 맑아서', '지구가 도는 빠르기를 얻으려고', '적도에는 중력이 없어서'], ok: 1,
            yes: '맞았어요. 지구가 밀어 줘요', yp: '지구는 동쪽으로 돌고, 적도의 땅은 1초에 460 m쯤 움직여요. 동쪽으로 쏘면 이만큼을 거저 얻어서 연료를 아껴요.',
            why: ['날씨도 중요하지만 동쪽인 까닭은 아니에요.', '', '적도에도 중력이 있어요. 없다면 사람도 떠올라요.'],
          },
          {
            h: '3단 엔진은 1단보다 훨씬<br>약한데 왜 괜찮을까요?', p: '누리호의 1단은 75톤을 드는 엔진이 네 개, 3단은 7톤을 드는 엔진이 하나예요.',
            s: {n: 2, a: 1}, b: {n: 2, a: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {burn: 1}, ask: ['아주 가벼워진 뒤에 켜서', '우주에는 중력이 없어서', '3단의 가스가 더 많아서'], ok: 0,
            yes: '맞았어요. 훨씬 가벼워졌어요', yp: '3단을 켤 때는 1단과 2단을 버린 뒤예요. 가벼우니 약하게 밀어도 충분히 빨라져요. 벌써 옆으로 빠르게 달리고 있어서 무게를 다 들어 올릴 필요도 없어요.',
            why: ['', '700 km 위에도 땅에서의 80%쯤 되는 중력이 있어요.', '엔진이 작으니 내뿜는 가스도 적어요. 밀어야 할 무게를 견주어 보세요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A, s} = m, n = clamp(round(s.n) + 1, 1, 3);
      if (ui.bend) curve(g, w, h, m);
      else if (ui.burn) burn(g, w, h, m, n);
      else if (ui.spin) spin(g, w, h, m, ui.spin === 2);
      else flight(g, w, h, m, {n, side: round(s.a), off: ui.off, once: ui.once, mark: ui.nuri ? ['1단 분리 59 km', '2단 분리 258 km', '위성 700 km'] : null, orbit: ui.nuri ? 0 : 1});
      veil(g, A.x0, h, SKY);
    },
  };
  Flow.add('M15-02', {parts: [gasP, orbit]});
})();
