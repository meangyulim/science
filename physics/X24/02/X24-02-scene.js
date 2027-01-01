/* X24-02 사이클로이드와 표류: ① 수직인 전기장과 자기장 속에 가만히 놓은 전하(구르는 바퀴, 함께 움직이며 보기, 2E/B) ② 쏜 전하(처음 속도와 부호가 바뀌어도 그대로인 표류).
   전기장은 위로(초록), 자기장은 화면 밖으로(⊙, 주황). 50만 배 느리게 보여 준다. 길은 모두 로런츠 힘의 정확한 해다. 계산은 X24-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X24_02;
  const {min, max, abs, floor, round, PI, sin, cos, exp, sqrt, hypot, atan2} = Math, TAU = PI * 2;
  const EF = C.green, MAG = C.orange, MAGT = C.orangeT, DR = C.blue, HI = C.plum, MASS = '#4d6275', FAST = '#1f7a84', POS = '#d2443a', NEG = '#2f6fc4', GREY = '#8b97a2', INK = '#36304d';
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,40,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const ring = (g, x, y, r, c, w, a = 0, b = TAU) => { g.beginPath(); g.arc(x, y, max(0, r), a, b); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
  const room = (g, w, h, m) => {
    const x = m.A.x0; pen.fade(g, 0, 0, w, h, '#e6e1f5', '#f6f3fc'); if (!x) return;
    const s = g.createLinearGradient(x - 80, 0, x + 8, 0); s.addColorStop(0, 'rgba(252,251,255,1)'); s.addColorStop(1, 'rgba(252,251,255,0)'); g.fillStyle = '#fcfbff'; g.fillRect(0, 0, x - 79, h); g.fillStyle = s; g.fillRect(x - 80, 0, 88, h);
  };

  /* ── 두 극판 사이의 방 ── o.y o.b 위아래 끝, o.x o.r 좌우 끝, o.cm 보이는 폭, o.mid 출발 높이의 자리(0 위 ~ 1 아래 극판), o.in 출발점의 x(cm), o.rule 0 이면 자 없음 */
  const hall = (m, o = {}) => {
    const {w, h, A, small} = m, x0 = o.x ?? A.x0 + (small ? 6 : 18), x1 = o.r ?? w - (small ? 6 : 26), top = o.y ?? A.y0 + (small ? 1 : A.x0 ? 10 : 22), bot = o.b ?? h - (small ? 5 : 15), pl = small ? 9 : 16, rl = o.rule === 0 ? 0 : small ? 18 : 27, yb = bot - rl - pl, yt = top + pl, r = small ? 6.5 : 11, pad = small ? 10 : 26;
    const z = min((x1 - x0 - pad * 2) / (o.cm || 140), o.tall ? (yb - yt - r * 2 - (small ? 2 : 6)) / o.tall : 1e9), base = o.mid == null ? yb - r : mix(yt, yb, o.mid), x = x0 + pad + (o.in || 0) * z;
    return {x0, x1, top, bot, yb, yt, pl, rl, r, z, base, W: x1 - x0, X: c => x + c * z, Y: c => base - c * z, small, cm: (x1 - x0 - pad * 2) / z, in: o.in || 0};
  };
  /* 방의 그림: 유리 속, 전기장의 선, ⊙ 표시, 두 극판, 자. E 나 B 가 0 이면 그 표시를 지운다. o.slide 는 표시를 옆으로 미는 거리 */
  const chamber = (g, m, H, E, B, o = {}) => {
    const {small, x0, x1, yt, yb, pl, top} = H, W = x1 - x0;
    g.save(); g.shadowColor = 'rgba(60,40,110,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x0, top, W, yb + pl - top, small ? 5 : 9, '#fbfaff'); g.restore();
    g.save(); g.beginPath(); g.rect(x0, yt, W, yb - yt); g.clip();
    const p = small ? 27 : 48, n = max(1, floor(W / p / 2));
    if (E) for (let i = 0; i < n; i++) {
      const X = x0 + W * (i + .5) / n, a = clamp(.16 + .2 * E, .2, .5), c = `rgba(31,127,76,${a})`; pen.line(g, [[X, yb], [X, yt]], c, small ? 1.3 : 2);
      for (const q of yb - yt > (small ? 90 : 190) ? [.3, .72] : [.5]) { const Y = mix(yt, yb, q), s = small ? 4 : 7; pen.area(g, [[X, Y - s], [X - s * .7, Y + s * .6], [X + s * .7, Y + s * .6]], `rgba(31,127,76,${a + .15})`); }
    }
    if (B) { const r = (small ? 3.4 : 5.6) * (.7 + .3 * min(1.6, B / 10)), a = clamp(.24 + .022 * B, .2, .75), of = (((o.slide || 0) % p) + p) % p; g.strokeStyle = `rgba(217,100,12,${a})`; g.fillStyle = g.strokeStyle; g.lineWidth = small ? 1.1 : 1.7; g.beginPath(); const P = []; for (let X = x0 + p * .5 - of; X < x1 + p; X += p) for (let Y = yt + p * .45; Y < yb - 3; Y += p) { g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU); P.push([X, Y]); } g.stroke(); g.beginPath(); for (const [X, Y] of P) { g.moveTo(X + r * .32, Y); g.arc(X, Y, r * .32, 0, TAU); } g.fill(); }
    g.restore();
    if (o.plates !== 0) for (const [y, s, c] of [[yb, 1, POS], [top, -1, NEG]]) {
      const s1 = g.createLinearGradient(0, y, 0, y + pl); s1.addColorStop(0, '#dfe5eb'); s1.addColorStop(1, '#97a3af'); pen.box(g, x0, y, W, pl, small ? 2 : 4, s1);
      if (E) { const k = small ? 24 : 44, N = floor(W / k); for (let i = 0; i < N; i++) { const X = x0 + W * (i + .5) / N, q = small ? 2.6 : 4.6, Y = y + pl / 2; pen.line(g, [[X - q, Y], [X + q, Y]], c, small ? 1.5 : 2.6); if (s > 0) pen.line(g, [[X, Y - q], [X, Y + q]], c, small ? 1.5 : 2.6); } }
    }
    if (H.rl && o.rule !== 0) { const y = yb + pl + (small ? 2 : 4), st = H.cm > 90 ? 20 : H.cm > 30 ? 10 : 5; g.strokeStyle = '#8d86a8'; g.lineWidth = 1.2; g.beginPath(); for (let c = ceil5(-H.in, st); c <= H.cm - H.in; c += st) { g.moveTo(H.X(c), y); g.lineTo(H.X(c), y + 4); } g.stroke(); for (let c = ceil5(-H.in, st); c <= H.cm - H.in; c += st) if (c >= 0 && (c / st % 2 === 0 || !small)) pen.text(g, c === st * 2 || !small ? `${c} cm` : `${c}`, clamp(H.X(c), x0 + 12, x1 - 20), y + (small ? 10 : 14), 13, {halo: 0, c: C.soft}); }
  };
  const ceil5 = (a, s) => Math.ceil(a / s) * s;
  const ion = (g, x, y, r, s = 1) => { pen.ball(g, x, y, r, s > 0 ? POS : NEG); const q = r * .52; pen.line(g, [[x - q, y], [x + q, y]], '#fff', max(1.5, r * .26)); if (s > 0) pen.line(g, [[x, y - q], [x, y + q]], '#fff', max(1.5, r * .26)); };
  /* 지나온 길. f(t) 는 [x, y] cm */
  const trail = (g, H, f, a, b, c, o = {}) => { if (b - a < 1e-3) return; const n = o.n || clamp(round((b - a) * 22), 12, 420), p = Array.from({length: n + 1}, (_, i) => { const q = f(mix(a, b, i / n)); return [H.X(q.x), H.Y(q.y)]; }); if (!o.thin) pen.line(g, p, `rgba(${c},.16)`, H.small ? 6 : 11); pen.line(g, p, `rgba(${c},${o.a ?? .95})`, o.w || (H.small ? 2 : 3.4), o.dash); };
  const RED = '210,68,58', BLU = '47,111,196', GRY = '170,178,188';
  /* T μs 동안 가고 잠깐 쉰 뒤 처음부터. k 는 화면 1초에 지나는 μs (2 면 50만 배 느리게) */
  const lap = (m, T, o = {}) => {
    const k = o.k || 2, H = o.h ?? .4, go = T / k, R = o.rest ?? .7, F = .4, all = H + go + R + F, t = o.once ? min(m.t, H + go + R) : m.t % all;
    if (still) return {u: T * (o.still ?? .62), al: 1};
    if (t < H) return {u: 0, al: o.once ? 1 : ease(t / .3)};
    if (t < H + go + R) return {u: min(T, (t - H) * k), al: 1};
    return {u: T, al: 1 - ease((t - H - go - R) / F)};
  };
  /* 아래 극판을 따라 E/B 로 가는 표시 */
  const marker = (g, H, x, c = DR) => { const X = H.X(x), y = H.yb + H.pl, s = H.small ? 6 : 10; pen.area(g, [[X, y - s * .6], [X - s * .8, y + s * .9], [X + s * .8, y + s * .9]], '#fff'); pen.area(g, [[X, y - s * .2], [X - s * .55, y + s * .7], [X + s * .55, y + s * .7]], c); };
  const slow = (g, m, t = '50만 배 느리게 보여 줘요', x, y) => { if (m.small) { if (x !== 0) pen.text(g, t.replace(' 보여 줘요', ''), m.w - 10, m.A.y0 + 21, 13, {al: 'right', c: C.soft}); } else pen.text(g, t, x ?? m.w - (m.A.x0 ? 30 : 34), y ?? (m.A.x0 ? m.A.y0 - 2 : m.A.y0 + 7), 14, {al: 'right', c: C.soft}); };
  const EB = s => M.drift(s.E ?? 1, s.B ?? 10), W = s => M.spin(s.B ?? 10, (s.m || 0) + 1), H1 = s => M.height(s.E, s.B, s.m + 1);
  const base = {E: 1, B: 10, m: 0};

  /* ══ 1. 가만히 놓은 전하 ══ */
  const three = (g, w, h, m, L) => {
    /* 방 셋을 나란히. L: [이름, E, B, 길 f(t) 또는 0, 걸리는 시간] */
    const {small, A} = m, x0 = A.x0 + (small ? 6 : 18), x1 = w - (small ? 6 : 26), gp = small ? 5 : 16, W1 = (x1 - x0 - gp * 2) / 3, px = small ? 13 : 17, ALL = max(...L.map(([, , , f, T, o = {}]) => (f ? T / (o.k || 2) : 0))) + 1.7; room(g, w, h, m);
    L.forEach(([t, E, B, f, T, o = {}], i) => {
      const H = hall(m, {x: x0 + i * (W1 + gp), r: x0 + i * (W1 + gp) + W1, y: A.y0 + (small ? 22 : 46), cm: o.cm || 46, in: o.in ?? 16, rule: 0}); chamber(g, m, H, E, B);
      pen.text(g, t, (H.x0 + H.x1) / 2, A.y0 + (small ? 11 : 26), px, {w: 600, c: o.c || INK});
      if (f) {
        const q = still ? {u: T * .7, al: 1} : (t1 => ({u: clamp((t1 - .6) * (o.k || 2), 0, T), al: min(ease(t1 / .25), 1 - ease((t1 - ALL + .35) / .35))}))(m.t % ALL), Ym = (H.base - H.yt - H.r) / H.z; let U = q.u; while (f(U).y > Ym) U -= .02;
        const p = f(U);
        g.save(); g.beginPath(); g.rect(H.x0, H.yt, H.x1 - H.x0, H.yb - H.yt); g.clip(); g.globalAlpha = q.al; trail(g, H, f, 0, U, RED); ion(g, H.X(p.x), H.Y(p.y), H.r); g.restore();
      } else { ion(g, H.X(0), H.Y(0), H.r); pen.text(g, '?', (H.x0 + H.x1) / 2, mix(H.yt, H.yb, .45), small ? 34 : 68, {w: 700, c: HI}); }
    });
  };
  const ask1 = (g, w, h, m) => three(g, w, h, m, [['전기장만', 1, 0, t => ({x: 0, y: M.lift(t, 1, 1)}), 2.9, {c: EF}], ['자기장만', 0, 10, () => ({x: 0, y: 0}), 2.9, {c: MAGT}], ['둘 다', 1, 10, 0, 0, {c: HI}]]);
  const hop = (g, w, h, m, o = {}) => {
    /* 방 하나에서 튀며 가는 전하. 예상의 답과 여러 문제에서 쓴다 */
    const {small} = m, s = o.s || base, v = EB(s), T = o.T || 1300 / v, H = hall(m, {cm: o.cm || 140, tall: o.tall}), q = lap(m, T, {k: o.k, still: o.still ?? .87}), f = t => M.go(t, v, W(s)), p = f(q.u);
    room(g, w, h, m); chamber(g, m, H, s.E, s.B); g.save(); g.globalAlpha = q.al; trail(g, H, f, 0, q.u, RED); marker(g, H, v * q.u / 10); ion(g, H.X(p.x), H.Y(p.y), H.r * (s.m ? 1.25 : 1)); g.restore();
    if (!o.bare) { slow(g, m); pen.text(g, small ? '파란 표시는 E/B' : '파란 표시는 늘 E/B로 가요', small ? H.X(0) : H.x0 + 6, small ? H.yt + 14 : m.A.x0 ? m.A.y0 - 2 : m.A.y0 + 7, small ? 13 : 15, {al: 'left', w: 600, c: DR}); } return {H, q, p, f, v};
  };
  /* 한 번 튀는 동안의 두 힘 */
  const forces = (g, w, h, m) => {
    const {small} = m, H = hall(m, {cm: small ? 76 : 78, in: 4}), T = M.turn(10, 1), q = lap(m, T, {k: 1, rest: .9, still: .5}), f = t => M.go(t, 100, W(base)), p = f(q.u), x = H.X(p.x), y = H.Y(p.y), U = small ? 23 : 46, px = small ? 13 : 16, v = hypot(p.vx, p.vy) / 100;
    room(g, w, h, m); chamber(g, m, H, 1, 10); g.save(); g.globalAlpha = q.al; trail(g, H, f, 0, T, GRY, {thin: 1, a: .55, dash: [6, 5]}); trail(g, H, f, 0, q.u, RED);
    /* 자기력 qv×B: 속도를 시계 방향으로 90° 돌린 쪽 */
    pen.arrow(g, x, y, x, y - U, EF, small ? 4 : 8); if (v > .06) pen.arrow(g, x, y, x + p.vy / 100 * U, y + p.vx / 100 * U, MAG, small ? 4 : 8);
    ion(g, x, y, H.r); g.restore();
    /* 막대 */
    const bw = small ? 150 : 300, bh = small ? 58 : 112, bx = H.x1 - bw - (small ? 4 : 14), by = H.yt + (small ? 3 : 12), l = small ? 46 : 78, k = (bw - l - (small ? 8 : 20)) / 2, rh = (bh - (small ? 6 : 16)) / 3; card(g, bx, by, bw, bh, 8);
    [['속력', v, INK], ['전기력', 1, EF], ['자기력', v, MAG]].forEach(([t, a, c], i) => { const Y = by + (small ? 3 : 8) + rh * (i + .5); pen.text(g, t, bx + (small ? 6 : 14), Y, px, {al: 'left', halo: 0, w: 600, c: i === 2 ? MAGT : c}); pen.box(g, bx + l, Y - rh * .26, k * 2, rh * .52, 2, '#eeebf6'); if (a * k > 1) pen.box(g, bx + l, Y - rh * .26, a * k, rh * .52, 2, c); });
    pen.line(g, [[bx + l + k, by + rh + (small ? 3 : 8)], [bx + l + k, by + bh - (small ? 4 : 10)]], 'rgba(54,48,77,.5)', 1.4, [3, 3]);
    if (!m.small) slow(g, m, '100만 배 느리게 보여 줘요');
  };
  const wheelAt = (g, x, y, r, a, c, sp = 6) => {
    pen.dot(g, x, y, r, 'rgba(35,96,196,.1)'); ring(g, x, y, r - 1, c, max(2, r * .06)); for (let i = 0; i < sp; i++) { const q = a + i * TAU / sp; pen.line(g, [[x, y], [x + cos(q) * (r - 3), y + sin(q) * (r - 3)]], 'rgba(35,96,196,.4)', max(1.4, r * .025)); } pen.dot(g, x, y, max(2.6, r * .08), c);
  };
  /* 구르는 바퀴 */
  const wheel = (g, w, h, m) => {
    const {small} = m, H = hall(m, {cm: small ? 104 : 100, in: small ? 11 : 11}), T = M.turn(10, 1), q = lap(m, T * 1.2, {still: .55, rest: 1.4}), f = t => M.go(t, 100, W(base)), p = f(q.u), R = M.radius(100, 10, 1), px = small ? 13 : 16, cx = H.X(10 * q.u), cy = H.Y(R), al = q.al;
    room(g, w, h, m); chamber(g, m, H, 1, 10); g.save(); g.globalAlpha = al;
    wheelAt(g, cx, cy, R * H.z, PI / 2 + W(base) * q.u, DR); trail(g, H, f, 0, q.u, RED); pen.arrow(g, cx, cy, cx + (small ? 32 : 66), cy, DR, small ? 3.6 : 7); ion(g, H.X(p.x), H.Y(p.y), H.r); g.restore();
    const on = ease((q.u - T * .55) / .5) * al; if (on > 0) { g.save(); g.globalAlpha = on; const X = H.X(5 * T), y = H.Y(R * 2); pen.span(g, X, y + 2, X, H.Y(0), HI, small ? 2 : 3, small ? 4 : 6); pen.chip(g, `높이 ${num(R * 2)} cm`, X, y - (small ? 15 : 28), px, {c: HI, W: w}); g.restore(); }
    const o2 = ease((q.u - T * 1.02) / .5) * al; if (o2 > 0) { g.save(); g.globalAlpha = o2; const y = H.Y(R * 2) - (small ? 40 : 76); pen.span(g, H.X(0), y, H.X(10 * T), y, DR, small ? 2 : 3, small ? 4 : 6); pen.chip(g, small ? '한 바퀴 65 cm' : '한 바퀴에 둘레만큼 65 cm', H.X(3.2 * T), y, px, {c: DR}); g.restore(); }
    slow(g, m);
  };
  /* 위: 실험실에서, 아래: E/B 로 함께 움직이며 */
  const ride = (g, w, h, m) => {
    const {small, A} = m, top = A.y0 + (small ? 1 : 10), bot = h - (small ? 5 : 15), mid = mix(top, bot, small ? .46 : .45), H = hall(m, {cm: 150, b: mid, in: 11, rule: 0}), T = 12.6, q = lap(m, T, {k: 1.6, still: .6}), f = t => M.go(t, 100, W(base)), p = f(q.u), px = small ? 13 : 16, R = M.radius(100, 10, 1);
    room(g, w, h, m); chamber(g, m, H, 1, 10); g.save(); g.globalAlpha = q.al;
    const fx = H.X(10 * q.u), fr = R * H.z * 1.24; g.strokeStyle = DR; g.lineWidth = small ? 1.8 : 3; g.beginPath(); g.roundRect(fx - fr, H.Y(R) - fr, fr * 2, fr * 2 - H.r * .2, small ? 4 : 8); g.stroke(); trail(g, H, f, 0, q.u, RED); ion(g, H.X(p.x), H.Y(p.y), H.r); g.restore();
    pen.text(g, '실험실에서', H.x1 - (small ? 8 : 16), H.yt + (small ? 12 : 22), px, {al: 'right', w: 600, c: INK}); pen.arrow(g, fx + fr + 4, H.Y(R), fx + fr + (small ? 22 : 46), H.Y(R), DR, small ? 3 : 6);
    /* 따라가며 본 모습: 전기장이 사라진다 */
    const gp = small ? 6 : 14, lw = H.W * (small ? .56 : .55), L = hall(m, {y: mid + gp, b: bot, r: H.x0 + lw, rule: 0, cm: small ? 46 : 52}), cx = (L.x0 + L.x1) / 2, cy = (L.top + L.bot) / 2 + (small ? 7 : 8), rr = min((L.bot - L.top) * .33, lw * .24), a = PI / 2 + W(base) * q.u, X = cx + cos(a) * rr, Y = cy + sin(a) * rr;
    chamber(g, m, {...L, yt: L.top, yb: L.bot, pl: 0}, 0, 10, {plates: 0, slide: 10 * q.u * L.z}); ring(g, cx, cy, rr, 'rgba(210,68,58,.35)', small ? 2 : 3.4); g.save(); g.globalAlpha = q.al; if (q.u > .05) ring(g, cx, cy, rr, POS, small ? 2.4 : 4, q.u * W(base) < TAU ? PI / 2 : 0, q.u * W(base) < TAU ? a : TAU); pen.arrow(g, X, Y, X - sin(a) * rr * .8, Y + cos(a) * rr * .8, FAST, small ? 3.6 : 7); ion(g, X, Y, H.r); g.restore();
    pen.text(g, small ? 'E/B로 따라가면' : 'E/B로 함께 가며 보면', L.x0 + (small ? 8 : 16), L.top + (small ? 12 : 22), px, {al: 'left', w: 600, c: DR}); if (!small) pen.text(g, '전기장이 사라져요', L.x0 + 16, L.top + 46, 14, {al: 'left', c: C.soft});
    /* 속도 더하기 */
    const bx = L.x1 + gp, bw = H.x1 - bx, U = min(bw * (small ? .36 : .34), (L.bot - L.top) * (small ? .33 : .29)), ox = bx + bw * .22, oy = L.top + (L.bot - L.top) * (small ? .57 : .53); card(g, bx, L.top, bw, L.bot - L.top, 8); pen.text(g, '속도 더하기', bx + (small ? 7 : 16), L.top + (small ? 12 : 22), px, {al: 'left', halo: 0, w: 600, c: INK});
    ring(g, ox + U, oy, U, '#dfe4ec', small ? 1.6 : 2.4); const tx = ox + U - sin(a) * U, ty = oy + cos(a) * U; pen.arrow(g, ox, oy, ox + U, oy, DR, small ? 4 : 8); pen.arrow(g, ox + U, oy, tx, ty, FAST, small ? 3.4 : 7); pen.arrow(g, ox, oy, tx, ty, POS, small ? 3.4 : 6); pen.dot(g, ox, oy, small ? 2.6 : 4.5, INK);
    if (!small) pen.text(g, '파랑 E/B + 청록 원운동 = 빨강', bx + bw / 2, L.bot - 18, 14, {halo: 0, c: C.soft});
  };
  /* 에너지 */
  const power = (g, w, h, m) => {
    const {small} = m, bw = small ? 118 : 226, H = hall(m, {cm: 100, in: 6, r: w - (small ? 6 : 26) - bw - (small ? 6 : 16)}), T = M.turn(10, 1) * 1.4, q = lap(m, T, {k: 1.25, still: .357, rest: .5}), f = t => M.go(t, 100, W(base)), p = f(q.u), px = small ? 13 : 16, v = hypot(p.vx, p.vy), K = M.energy(v, 1), Q = M.work(1, p.y), x = H.X(p.x), y = H.Y(p.y);
    room(g, w, h, m); chamber(g, m, H, 1, 10); g.save(); g.globalAlpha = q.al; trail(g, H, f, 0, q.u, RED); if (p.y > .6) pen.line(g, [[x, y], [x, H.yb]], 'rgba(31,127,76,.55)', small ? 2 : 3.4); if (v > 5) pen.arrow(g, x, y, x + p.vx * (small ? .2 : .4), y - p.vy * (small ? .2 : .4), FAST, small ? 3.8 : 7.5); ion(g, x, y, H.r); g.restore();
    pen.chip(g, `${num(v)} km/s`, H.X(5 * M.turn(10, 1)), H.Y(M.height(1, 10, 1)) - (small ? 28 : 56), small ? 14 : 20, {c: FAST, W: H.x1 + 20});
    const B = {x: H.x1 + (small ? 6 : 16), y: H.top, h: H.bot - H.top}, y0 = B.y + B.h - (small ? 34 : 56), k = (y0 - B.y - (small ? 34 : 64)) / 207.5; card(g, B.x, B.y, bw, B.h);
    pen.text(g, small ? '에너지 (eV)' : '에너지 (eV)', B.x + bw / 2, B.y + (small ? 12 : 24), px, {halo: 0, w: 600}); pen.line(g, [[B.x + 8, y0], [B.x + bw - 8, y0]], GREY, 1.6);
    [[.28, Q, EF, '전기장이', '한 일'], [.72, K, FAST, '운동', '에너지']].forEach(([a, e, c, t, u]) => { const X = B.x + bw * a, W1 = small ? 30 : 56, hh = e * k; if (hh > 1) pen.box(g, X - W1 / 2, y0 - hh, W1, hh, 3, c); pen.text(g, num(e), X, y0 - hh - (small ? 9 : 15), px, {w: 600, c}); pen.text(g, t, X, y0 + (small ? 10 : 16), 13, {halo: 0, c: C.soft}); pen.text(g, u, X, y0 + (small ? 24 : 34), 13, {halo: 0, c: C.soft}); });
    if (!small) slow(g, m, '80만 배 느리게 보여 줘요');
  };
  /* 셋을 견주기 */
  const lanes = (g, w, h, m, L, o = {}) => {
    const {small, A} = m, y0 = A.y0 + (small ? 1 : A.x0 ? 8 : 22), y1 = h - (small ? 4 : 14), gp = small ? 5 : 11, ex = small ? 32 : 58, tot = L.reduce((a, l) => a + l.up + (l.dn || 0), 0), cm = o.cm || 150, x0 = A.x0 + (small ? 6 : 18), x1 = w - (small ? 6 : 26), z = min((x1 - x0 - (small ? 20 : 52)) / cm, (y1 - y0 - gp * (L.length - 1) - ex * L.length) / tot), q = lap(m, o.T, {still: o.still ?? .55, rest: o.rest ?? 1, k: o.k}), px = small ? 13 : 16; room(g, w, h, m); let y = y0;
    const out = L.map(l => { const hh = (l.up + (l.dn || 0)) * z + ex, H = hall(m, {y, b: y + hh, rule: 0, cm: (x1 - x0 - (small ? 20 : 52)) / z, in: o.in || 0}); H.base = H.yb - H.r - (l.dn || 0) * z - 1; H.Y = c => H.base - c * z; chamber(g, m, H, l.E ?? 1, l.B ?? 10); y += hh + gp; return H; });
    L.forEach((l, i) => { const H = out[i], p = l.f(q.u); g.save(); g.globalAlpha = q.al; trail(g, H, l.f, 0, q.u, l.s < 0 ? BLU : RED); marker(g, {...H, yb: H.yb - H.pl * .15}, l.v * q.u / 10); ion(g, H.X(p.x), H.Y(p.y), H.r * (l.big || 1), l.s || 1); g.restore(); });
    L.forEach((l, i) => pen.chip(g, l.n, out[i].x1 - (small ? 4 : 12), out[i].yt + (small ? 12 : 20), px, {al: 'right', c: l.c || INK, W: w})); return {out, q, z};
  };
  const compare = (g, w, h, m) => { const {small} = m, mk = (B, ms) => t => M.go(t, M.drift(1, B), M.spin(B, ms)); lanes(g, w, h, m, [{n: small ? '처음' : '처음: 높이 21 cm', f: mk(10, 1), v: 100, up: 21, B: 10}, {n: small ? 'B 2배: 높이 1/4' : 'B 2배: 높이는 1/4인 5 cm, 옆으로는 절반 빠르기', f: mk(20, 1), v: 50, up: 7, B: 20, c: MAGT}, {n: small ? '질량 2배: 높이 2배' : '질량 2배: 높이는 2배인 42 cm, 옆으로는 그대로', f: mk(10, 2), v: 100, up: 42, B: 10, big: 1.25, c: MASS}], {T: 13.05, cm: 150}); };
  /* 바꿔 보기 */
  const fgeo = m => hall(m, {cm: 196, tall: 64, in: 2}), free1 = (g, w, h, m) => {
    const {s, b, small} = m, H = fgeo(m), v = EB(s), T = min(H.cm * 9.3 / v, 16), hold = m.hold, q = hold ? {u: T, al: 1} : lap(m, T, {still: .8}), f = t => M.go(t, v, W(s)), p = f(q.u), px = small ? 13 : 16; room(g, w, h, m); chamber(g, m, H, s.E, s.B);
    if (b.E !== s.E || b.B !== s.B || b.m !== s.m) trail(g, H, t => M.go(t, EB(b), W(b)), 0, min(T, H.cm * 9.3 / EB(b)), GRY, {thin: 1, a: .7, dash: [6, 5]});
    g.save(); g.globalAlpha = q.al; trail(g, H, f, 0, q.u, RED); marker(g, H, v * q.u / 10); ion(g, H.X(p.x), H.Y(p.y), H.r * (s.m ? 1.25 : 1)); g.restore(); slow(g, m);
    const K = part1.knobs(m)[0]; if (K) { pen.line(g, [[K.x, K.y], [K.x, H.Y(0)]], 'rgba(160,58,148,.45)', small ? 1.4 : 2, [5, 4]); pen.knob(g, K.x, K.y, HI, 'y', m.hot === 'h' || hold === 'h', small ? 11 : 14); pen.chip(g, `${num(H1(s), 1)} cm`, K.x + (small ? 16 : 26), K.y - (small ? 12 : 20), px, {al: 'left', c: HI, W: w}); }
  };
  /* 문제 그림들 */
  const calc1 = (g, w, h, m, done) => { const {small} = m, s = {E: 1.2, B: 20, m: 0}, r = hop(g, w, h, m, {s, cm: 46, T: 7.1, k: 1, still: .23, bare: 1}), {H} = r, T = M.turn(20, 1), hh = M.height(1.2, 20, 1), px = small ? 14 : 18, x = H.X(3 * T), y = H.Y(hh) - (small ? 26 : 50); if (done) { const X = x, Y = H.Y(hh); pen.arrow(g, X, Y, X + (small ? 52 : 110), Y, FAST, small ? 4 : 8); pen.chip(g, '가장 빠를 때 120 km/s', X, y, px, {c: FAST, W: w}); } else pen.chip(g, '가장 빠를 때 ? km/s', x, y, px, {c: FAST, W: w}); slow(g, m, '100만 배 느리게 보여 줘요'); };
  const gap = (g, w, h, m) => {
    /* 위 극판까지 20 cm */
    const {small, s, ui} = m, Hq = hall(m, {cm: small ? 86 : 78, in: 3}), H0 = hall(m, {cm: small ? 86 : 78, in: 3, b: Hq.bot - max(0, Hq.Y(20) - Hq.r - Hq.pl - m.A.y0 - (small ? 28 : 46)) / 2}), yt = H0.Y(20) - H0.r, H = {...H0, yt, top: yt - H0.pl}, v = EB(s), T = 9, wait = ui.wait === 1 || m.hold, q = wait ? {u: 0, al: 1} : lap(m, T, {once: 1, still: .5, h: .2}), f = t => M.go(t, v, W(s)), hh = H1(s), th = hh > 20 ? Math.acos(1 - 40 / hh) / W(s) : 1e9, u = min(q.u, th), p = f(u), px = small ? 13 : 16; room(g, w, h, m); chamber(g, m, H, 1, s.B);
    trail(g, H, f, 0, u, RED); if (q.u >= th) for (let i = 0; i < 7; i++) { const a = PI * (i + .5) / 7, x = H.X(p.x), y = H.Y(p.y) - H.r; pen.line(g, [[x + cos(a) * 6, y + sin(a) * 6], [x + cos(a) * (small ? 15 : 28), y + sin(a) * (small ? 15 : 28)]], '#f0a020', small ? 2 : 3.6); } ion(g, H.X(p.x), H.Y(p.y), H.r * 1.1);
    const X = H.x1 - (small ? 20 : 44); pen.span(g, X, H.yt + 2, X, H.yb - 2, HI, small ? 2 : 3, small ? 4 : 6); pen.chip(g, '20 cm', X - (small ? 8 : 14), (H.yt + H.yb) / 2, px, {al: 'right', c: HI}); pen.text(g, small ? '중수소 이온, 1 kV/m' : '중수소 이온, 전기장 1 kV/m', H.x0 + 4, H.top - (small ? 13 : 24), px, {al: 'left', w: 600, c: INK}); pen.chip(g, `자기장 ${trim(s.B)} mT`, H.x1 - 4, H.top - (small ? 14 : 26), px, {al: 'right', c: MAGT, W: w});
  };
  const cusp = (g, w, h, m, done) => {
    const {small} = m, H = hall(m, {cm: 112, in: 4}), T = M.turn(10, 1), u = still ? T : key(m.t, [[0, 0], [.3, 0], [3.1, T], [done ? 6.2 : 4.4, T], [done ? 8.4 : 6.6, T * 1.62], [done ? 8.8 : 7, T * 1.62]]), TT = done ? 8.8 : 7, al = still ? 1 : min(ease(m.t % TT / .3), 1 - ease((m.t % TT - TT + .4) / .4)), f = t => M.go(t, 100, W(base)), p = f(u), at = abs(u - T) < .02, X = H.X(10 * T), px = small ? 14 : 18, Y = H.Y(0);
    room(g, w, h, m); chamber(g, m, H, 1, 10); g.save(); g.globalAlpha = al; trail(g, H, f, 0, u, RED); if (at) { ring(g, X, Y, H.r * 2, HI, small ? 2 : 3.4); if (done) { pen.arrow(g, X, Y, X, Y - (small ? 48 : 104), EF, small ? 5 : 10); pen.chip(g, '가속도 qE/m', X + (small ? 14 : 26), Y - (small ? 42 : 84), px, {al: 'left', c: EF, W: w}); pen.chip(g, '속도 0', X + (small ? 16 : 32), Y - (small ? 10 : 18), px, {al: 'left', c: FAST, W: w}); } else pen.chip(g, '바로 이 순간', X + (small ? 18 : 34), Y - (small ? 10 : 20), px, {al: 'left', c: HI, W: w}); } ion(g, H.X(p.x), H.Y(p.y), H.r); g.restore();
  };
  const weak = (g, w, h, m, done) => { const mk = B => t => M.go(t, M.drift(1, B), M.spin(B, 1)); three(g, w, h, m, [['10 mT', 1, 10, mk(10), 6.3, {cm: 76, in: 4, all: 5.6}], ['5 mT', 1, 5, mk(5), 6.3, {cm: 76, in: 4, all: 5.6}], done ? ['0.5 mT', 1, .5, mk(.5), 4.3, {cm: 76, in: 30, all: 5.6, c: HI}] : ['거의 0', 1, .5, 0, 0, {cm: 76, in: 30, c: HI}]]); };

  const part1 = {
    k: '놓은 전하', nick: '가만히 놓은 전하',
    s: {...base}, b: {...base}, act: 'B', cols: '1.1fr 1.1fr 1fr',
    n: {
      E: {i: 1, at: [0, 0], n: '전기장 E', u: 'kV/m', d: 1, min: .5, max: 1.5, step: .1, x0: 0, c: EF},
      B: {i: 1, at: [0, 1], n: '자기장 B', u: 'mT', fmt: x => trim(x), min: 10, max: 20, step: .5, x0: 8, c: MAG, t: MAGT},
      v: {at: [1, 0], n: '옆으로 가는 빠르기', u: 'km/s', c: DR, f: EB, lo: () => 0, e: s => `${tint(EF, num(s.E, 1) + ' kV/m')} ÷ ${tint(MAGT, trim(s.B) + ' mT')}`},
      m: {i: 1, at: [1, 1], n: '이온의 질량', opts: ['수소', '중수소'], c: MASS},
      p: {at: [2, 0], n: '가장 빠른 속력', u: 'km/s', c: FAST, f: s => 2 * EB(s), lo: () => 0, e: s => `2 × ${tint(DR, num(EB(s)) + ' km/s')}`},
      h: {at: [2, 1], n: '튀어 오르는 높이', u: 'cm', d: 1, c: HI, f: H1, lo: () => 0, e: s => `2 × ${tint(DR, trim(EB(s) / 10, 1) + ' cm/μs')} ÷ ${num(W(s), 2)} /μs`},
    },
    l: [['E', 'v', '세게 밀수록'], ['B', 'v'], ['v', 'p'], ['v', 'h'], ['m', 'h', '무거울수록 크게 돌아요']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; },
    knobs(m) { if (!m.ui.k) return []; const H = fgeo(m), {s} = m; return [{id: 'h', x: H.X(EB(s) * M.turn(s.B, s.m + 1) / 20), y: H.Y(H1(s)), r: m.small ? 30 : 40}]; },
    pull(m, id, x, y) { const H = fgeo(m), {s} = m, hh = max(1, (H.base - y) / H.z), B = sqrt(M.height(s.E, 10, s.m + 1) * 100 / hh); m.mem.own = 1; m.set({B: clamp(round(B * 2) / 2, 10, 20)}, 'B'); },
    steps: [
      {
        k: '예상', h: '둘 다 걸린 곳에 놓은<br>+전하는 어디로 갈까요?', p: '초록 선은 위로 향하는 전기장, ⊙는 화면 밖으로 나오는 자기장이에요. 전기장만 있으면 위로 가고, 자기장만 있으면 가만히 있어요.',
        s: base, show: [], fix: 1, ui: {q: 1}, ask: ['위로 곧장 올라간다', '제자리에서 돈다', '튀어 오르며 옆으로 간다'],
        a: {h: '통통 튀어 오르며<br>옆으로 가요', show: ['v'], ui: {q: 2}, p: ['올라가면서 빨라지고, 빨라지면 자기력이 옆으로 꺾어요. 결국 다시 내려와 멈춰요.', '자기장만 있고 움직이던 전하라면 그래요. 여기서는 전기장이 계속 밀어 한쪽으로 나아가요.', '맞아요. 전기장은 위로 미는데 나아가는 쪽은 오른쪽이에요.']},
        go: '왜 꺾일까요?',
      },
      {
        k: '꺾임', h: '빨라질수록<br>자기력이 세게 꺾어요', p: '초록 전기력은 늘 그대로인데 주황 자기력은 속력에 비례해요. 꼭대기에서는 전기력의 2배가 되어 전하를 다시 끌어내려요. 내려오면서 느려져 바닥에서 멈춰요.',
        s: base, show: ['v'], lit: [], fix: 1, ui: {f: 1},
      },
      {
        k: '바퀴', h: '바닥을 구르는 바퀴의<br>한 점과 똑같아요', p: '바퀴의 축은 E/B = 100 km/s로 곧게 가요. 높이는 바퀴의 지름 21 cm, 한 바퀴에 가는 거리는 둘레 65 cm예요. 이런 길을 <b>사이클로이드</b>라고 해요.',
        s: base, show: ['v', 'h'], lit: ['v', 'h'], fix: 1, ui: {wheel: 1},
      },
      {
        k: '따라가기', h: '함께 움직이며 보면<br>그냥 원운동이에요', p: 'E/B로 따라가며 보면 전기장이 사라지고 자기장만 남아요. 그래서 전하는 일정한 속력으로 돌 뿐이에요. 바닥에서는 두 속도가 지워져 0, 꼭대기에서는 더해져 2배예요.',
        s: base, show: ['v', 'h'], lit: ['E', 'B', 'v'], fix: 1, ui: {ride: 1},
      },
      {
        k: '속력', h: '꼭대기에서 가장 빨라<br>200 km/s예요', p: '자기력은 늘 옆으로만 밀어 일을 하지 않아요. 그래서 전기장이 한 일 qEy가 그대로 운동 에너지예요. 꼭대기의 208 eV가 꼭 200 km/s, 곧 <b>2E/B</b>가 돼요.',
        s: base, show: ['v', 'p', 'h'], lit: ['v', 'p'], fix: 1, ui: {pow: 1},
      },
      {
        k: '견주기', h: '자기장이 2배면<br>높이는 4분의 1이에요', p: 'B가 2배면 E/B도 절반, 도는 시간도 절반이라 높이는 4분의 1이 돼요. 질량을 2배로 하면 크게 돌지만, 옆으로 가는 빠르기 E/B는 그대로예요.',
        s: base, fix: 1, lit: ['B', 'v', 'm', 'h'], ui: {cmp: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(H1(s))} cm까지 튀며<br>${num(EB(s))} km/s로 흘러가요`, p: '꼭대기를 위아래로 끌면 자기장이 바뀌어요. 점선은 처음의 길이에요. <b>높이 = 2mE / qB²</b>',
        s: {E: 1, B: 12, m: 0}, b: base, ui: {k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '가장 빠를 때의 속력은<br>몇 km/s일까요?', p: '전기장 1.2 kV/m, 자기장 20 mT가 서로 수직인 곳에 수소 이온을 가만히 놓았어요.',
            s: {E: 1.2, B: 20, m: 0}, b: {E: 1.2, B: 20, m: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {calc: 1}, after: {calc: 2}, ask: ['60 km/s', '120 km/s', '240 km/s'], ok: 1,
            yes: '맞았어요. 120 km/s예요', yp: 'E/B = 1200 ÷ 0.02 = 60000 m/s = 60 km/s예요. 꼭대기에서는 표류와 원운동이 더해져 2배예요.',
            why: ['평균해서 옆으로 가는 빠르기예요. 꼭대기에서는 원운동의 속도까지 더해져요.', '', 'E/B는 1200 ÷ 0.02예요. 그 2배를 다시 셈해 보세요.'],
          },
          {
            h: '위 극판에 닿지 않을 만큼만<br>자기장을 거세요', p: '중수소 이온을 아래 극판에 가만히 놓아요. 두 극판 사이는 20 cm, 전기장은 1 kV/m예요. 필요한 만큼만 가장 약하게 걸어 보세요.',
            s: {E: 1, B: 10, m: 1}, b: {E: 1, B: 10, m: 1}, act: 'B', show: [], lit: ['B'], fix: ['E', 'm'], ui: {tune: 1, wait: 1}, after: {wait: 0}, btn: '이온 놓기', throw: () => 4.2, then: m => { m.set({B: 14.5}); m.t = 0; },
            ok: ({s}) => s.B > 14.4 && s.B < 15.1, yes: '맞았어요. 약 14.5 mT예요', yp: '높이 2mE/qB²은 10 mT에서 41.5 cm예요. 20 cm로 줄이려면 B²이 2.08배, B는 1.44배여야 해요. 마이크로파를 만드는 마그네트론도 이 경계 근처에서 일해요.',
            no: ({s}) => (s.B < 14.4 ? '위 극판에 부딪혔어요. 더 세게 꺾어야 해요.' : `닿지는 않지만 ${num(H1(s))} cm까지만 올라요. 더 약해도 돼요.`),
          },
          {
            h: '바닥에 내려와 닿는 순간<br>전하의 속도와 가속도는?', p: '튀던 전하가 바닥에 내려왔다가 다시 튀어 오르는 뾰족한 점이에요.',
            s: base, show: [], lit: [], keep: 1, fix: 1, ui: {cusp: 1}, after: {cusp: 2}, then: m => { m.t = 0; }, ask: ['둘 다 0이다', '속도만 0이다', '가속도만 0이다'], ok: 1,
            yes: '맞았어요. 속도만 0이에요', yp: '속도가 0이니 자기력은 없지만 전기력 qE는 그대로예요. 그래서 처음 놓았을 때처럼 가속도 qE/m으로 다시 튀어 올라요.',
            why: ['둘 다 0이면 영영 그 자리에 머물러요. 무엇이 다시 올려 보낼까요?', '', '가속도가 0이면 속도가 바뀌지 않아요. 전기력은 사라졌나요?'],
          },
          {
            h: '자기장을 0에 가깝게 줄이면<br>전하는 어떻게 갈까요?', p: 'E/B는 끝없이 커져요. 그럼 전하도 옆으로 끝없이 빨리 날아갈까요? 10 mT와 5 mT의 길을 먼저 보세요.',
            s: base, show: [], lit: [], keep: 1, fix: 1, ui: {weak: 1}, after: {weak: 2}, then: m => { m.t = 0; }, ask: ['옆으로 아주 빨리 간다', '위로 거의 곧장 간다', '움직이지 않는다'], ok: 1,
            yes: '맞았어요. 위로 거의 곧장 가요', yp: '한 바퀴 도는 시간 2πm/qB도 끝없이 길어져요. 꺾이기도 전이라 전기장만 있을 때의 길 y = qEt²/2m과 같아요.',
            why: ['E/B는 한 바퀴를 평균한 값이에요. 한 바퀴 도는 데 얼마나 걸릴까요?', '', '전기장은 그대로 있어요. 멈춘 전하도 밀어요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.q === 1) return ask1(g, w, h, m);
      if (ui.q) return hop(g, w, h, m);
      if (ui.f) return forces(g, w, h, m);
      if (ui.wheel) return wheel(g, w, h, m);
      if (ui.ride) return ride(g, w, h, m);
      if (ui.pow) return power(g, w, h, m);
      if (ui.cmp) return compare(g, w, h, m);
      if (ui.calc) return calc1(g, w, h, m, ui.calc > 1);
      if (ui.tune) return gap(g, w, h, m);
      if (ui.cusp) return cusp(g, w, h, m, ui.cusp > 1);
      if (ui.weak) return weak(g, w, h, m, ui.weak > 1);
      free1(g, w, h, m);
    },
  };

  /* ══ 2. 쏘아 보낸 전하 ══ 처음 속도는 오른쪽이 + */
  const SG = s => (s.q ? -1 : 1), CV = s => abs(s.v - EB(s)), RV = s => M.radius(CV(s), s.B ?? 10, 1), PATH = (v0, q = 1, E = 1, B = 10) => t => M.go(t, M.drift(E, B), M.spin(B, 1), v0, q), T1 = M.turn(10, 1);
  const shot = (g, w, h, m, done) => {
    /* 왼쪽으로 쏘는 순간만 되풀이 */
    const {small} = m, H = hall(m, {cm: done ? 150 : 130, tall: 50, in: done ? 30 : 62}), f = PATH(-100), q = lap(m, done ? 10.4 : 1.35, {k: done ? 2 : .8, rest: done ? .8 : .5, still: .9}), p = f(q.u), px = small ? 14 : 18;
    room(g, w, h, m); chamber(g, m, H, 1, 10); g.save(); g.globalAlpha = q.al; if (done) trail(g, H, f, 0, 10.4, GRY, {thin: 1, a: .45, dash: [6, 5]}); trail(g, H, f, 0, q.u, RED); if (done) marker(g, H, 10 * q.u); else if (q.u < .6) pen.arrow(g, H.X(0), H.Y(0), H.X(0) - (small ? 42 : 92), H.Y(0), FAST, small ? 4 : 8); ion(g, H.X(p.x), H.Y(p.y), H.r); g.restore();
    if (!done) { pen.chip(g, small ? '왼쪽으로 100 km/s' : '왼쪽으로 100 km/s로 쏘아요', H.X(0), H.Y(0) - (small ? 62 : 128), px - 1, {c: FAST, W: w}); pen.text(g, '?', H.X(0) + (small ? 110 : 210), H.Y(10), small ? 36 : 76, {w: 700, c: HI}); } slow(g, m, done ? undefined : '125만 배 느리게 보여 줘요');
  };
  /* 세 모양: 한 바퀴마다 같은 자리 */
  const shapes = (g, w, h, m) => {
    const {small} = m, r = lanes(g, w, h, m, [{n: small ? '살짝 앞으로' : '살짝 앞으로 50 km/s', f: PATH(50), v: 100, up: 11, c: DR}, {n: '가만히 놓기', f: PATH(0), v: 100, up: 21}, {n: small ? '뒤로' : '뒤로 100 km/s', f: PATH(-100), v: 100, up: 42, c: FAST}], {T: T1 * 2, cm: 158, in: 15, rest: 1.6});
    for (const k of [1, 2]) if (r.q.u > k * T1 - .02 || still) { g.save(); g.globalAlpha = r.q.al * .8; const a = r.out[0], b = r.out[2]; pen.line(g, [[a.X(10 * T1 * k), a.Y(0)], [b.X(10 * T1 * k), b.Y(0)]], DR, small ? 1.6 : 2.6, [6, 5]); g.restore(); } if (!small) slow(g, m);
  };
  /* 속도 평면 */
  const hodo = (g, w, h, m) => {
    const {small} = m, ps = small ? 150 : 300, H = hall(m, {cm: 112, tall: 48, in: 24, r: w - (small ? 6 : 26) - ps - (small ? 6 : 16)}), V = [0, -100, 50], all = T1 / 2 + .9, i = still ? 0 : floor(m.t / all) % 3, t = still ? T1 * .3 : clamp((m.t % all - .3) * 2, 0, T1), al = still ? 1 : min(ease(m.t % all / .25), 1 - ease((m.t % all - all + .3) / .3)), v0 = V[i], f = PATH(v0), p = f(t), px = small ? 13 : 16, k = small ? .2 : .42, x = H.X(p.x), y = H.Y(p.y);
    room(g, w, h, m); chamber(g, m, H, 1, 10); g.save(); g.globalAlpha = al; trail(g, H, f, 0, t, RED); if (hypot(p.vx, p.vy) * k > 4) pen.arrow(g, x, y, x + p.vx * k, y - p.vy * k, FAST, small ? 3.8 : 7.5); ion(g, x, y, H.r); g.restore();
    pen.chip(g, v0 ? (v0 > 0 ? '앞으로 50 km/s' : '뒤로 100 km/s') : '가만히 놓기', H.x0 + (small ? 5 : 14), H.yt + (small ? 14 : 26), px, {al: 'left', c: FAST});
    const P = {x: H.x1 + (small ? 6 : 16), y: H.top, w: ps, h: H.bot - H.top}, u = (ps - (small ? 22 : 44)) / 430, ox = P.x + (small ? 10 : 20) + 110 * u, oy = P.y + P.h * .54, X = v => ox + v * u, Y = v => oy - v * u; card(g, P.x, P.y, P.w, P.h);
    pen.line(g, [[X(-112), oy], [X(318), oy]], GREY, 1.5); pen.line(g, [[ox, Y(215)], [ox, Y(-215)]], GREY, 1.5); pen.text(g, small ? '속도 화살표' : '속도 화살표만 모아 보면', P.x + P.w / 2, P.y + (small ? 12 : 26), px, {halo: 0, w: 600, c: INK}); pen.text(g, small ? '가로는 오른쪽' : '가로는 오른쪽으로, 세로는 위로 가는 속도', P.x + P.w / 2, P.y + P.h - (small ? 12 : 24), 13, {halo: 0, c: C.soft});
    for (const v of V) ring(g, X(100), oy, abs(v - 100) * u, v === v0 ? 'rgba(31,122,132,.5)' : '#e3e7ee', small ? 1.6 : 2.6); g.save(); g.globalAlpha = al; const a0 = v0 < 100 ? PI : 0; if (t > .05) ring(g, X(100), oy, abs(v0 - 100) * u, FAST, small ? 2.6 : 4.4, a0, a0 + TAU * t / T1); pen.arrow(g, ox, oy, X(p.vx), Y(p.vy), FAST, small ? 3.8 : 7.5); g.restore();
    pen.dot(g, X(100), oy, small ? 4 : 7, DR); pen.text(g, 'E/B', X(100) + (small ? 3 : 6), oy + (small ? 13 : 22), px, {w: 600, c: DR}); pen.dot(g, ox, oy, small ? 2.6 : 4.4, INK);
  };
  /* 구멍 뚫린 벽: E/B 로 쏜 것만 지나간다 */
  const sieve = (g, w, h, m, o = {}) => {
    const {small, s, ui} = m, tune = o.tune, E = tune ? s.E : 1, v1 = M.drift(E, 10), H = hall(m, {cm: tune ? 66 : 62, in: 8, mid: .5, rule: small ? 0 : 1}), L = (tune ? 1 : 1) * 30, wait = tune && (ui.wait === 1 || m.hold), k = 1, all = 5.6, t = still ? 2.4 : tune ? m.t : m.t % all, px = small ? 13 : 16, wx = H.X(L), hole = 1.5 * H.z, al = tune || still ? 1 : 1 - ease((t - all + .4) / .4);
    room(g, w, h, m); chamber(g, m, H, E, 10);
    for (const [a, b] of [[H.yt, H.base - hole], [H.base + hole, H.yb]]) pen.box(g, wx - (small ? 4 : 7), a, small ? 8 : 14, b - a, 2, '#6f7b88');
    /* 이온총 */
    const gx = H.X(0), gz = small ? 1 : 1.8; pen.box(g, gx - 24 * gz, H.base - 9 * gz, 22 * gz, 18 * gz, 4 * gz, '#8b98a8'); pen.box(g, gx - 24 * gz, H.base - 9 * gz, 22 * gz, 5 * gz, 4 * gz, '#c9d2dc'); pen.box(g, gx - 4 * gz, H.base - 6 * gz, 6 * gz, 12 * gz, 2, '#c99a4e');
    const shots = tune ? [[s.v, 0]] : [[50, 0, DR], [150, 0, C.red], [100, 0, C.green]];
    shots.forEach(([v]) => {
      const f = PATH(v, 1, E), go = clamp((t - .35) * (tune ? 1.6 : 1.1), 0, 20); let T = 0; while (T < 14 && f(T).x < L - .6) { const q = f(T); if (q.x < -1 || H.Y(q.y) < H.yt + H.r || H.Y(q.y) > H.yb - H.r || T > 9) break; T += .02; }
      const p1 = f(T), pass = p1.x >= L - .7 && abs(p1.y) < 1.1, u = wait ? 0 : min(go, pass ? 99 : T), out = pass && f(u).x > H.cm - 12, U = out ? (H.cm - 12) / v * 10 : u, p = f(U); g.save(); g.globalAlpha = al; trail(g, H, f, 0, U, RED); ion(g, H.X(p.x), H.Y(p.y), H.r);
      if (!pass && u >= T && !wait) for (let i = 0; i < 6; i++) { const a = PI / 2 + PI * (i + .5) / 6, x = H.X(p.x) + H.r, y = H.Y(p.y); pen.line(g, [[x + cos(a) * H.r * 1.5, y + sin(a) * H.r * 1.5], [x + cos(a) * H.r * 2.5, y + sin(a) * H.r * 2.5]], '#f0a020', small ? 1.8 : 3); } g.restore();
    });
    if (!tune) { const X = H.X(13); pen.chip(g, small ? '느리면 위로' : '50 km/s: 전기력이 이겨요', X, max(H.yt + (small ? 14 : 24), H.Y(10.5) - (small ? 10 : 34)), px, {c: EF, W: wx}); pen.chip(g, small ? '빠르면 아래로' : '150 km/s: 자기력이 이겨요', X, min(H.yb - (small ? 14 : 24), H.Y(-10.5) + (small ? 10 : 34)), px, {c: MAGT, W: wx}); pen.chip(g, small ? '100 km/s만' : '100 km/s만 지나가요', H.X(44), H.Y(0) - (small ? 24 : 44), px, {c: DR, W: w}); slow(g, m, '90만 배 느리게 보여 줘요'); }
    else { const y = H.base + (small ? 0 : 0), K = part2.knobs(m)[0]; if (K) { pen.arrow(g, gx, y + (small ? 24 : 44), K.x - (small ? 9 : 12), K.y, FAST, small ? 4 : 8); pen.knob(g, K.x, K.y, FAST, 'x', m.hot === 'v' || m.hold === 'v', small ? 11 : 14); pen.chip(g, `${num(s.v)} km/s`, max(K.x, gx + 30), K.y + (small ? 24 : 38), px, {c: FAST, W: w}); } pen.chip(g, 'E = 1.5 kV/m, B = 10 mT', H.x0 + (small ? 4 : 12), H.yt + (small ? 14 : 26), px, {al: 'left', c: INK, W: w}); }
  };
  /* 부호가 다른 두 이온 */
  const mirror = (g, w, h, m) => {
    const {small} = m, H = hall(m, {cm: 140, mid: .5, tall: 0, in: 2}), q = lap(m, 13.05, {still: .62, rest: 1}), px = small ? 13 : 16; room(g, w, h, m); chamber(g, m, H, 1, 10); pen.line(g, [[H.x0 + 6, H.base], [H.x1 - 6, H.base]], 'rgba(54,48,77,.25)', 1.5, [6, 5]);
    g.save(); g.globalAlpha = q.al; for (const [s, c] of [[1, RED], [-1, BLU]]) { const f = PATH(0, s), p = f(q.u); trail(g, H, f, 0, q.u, c); ion(g, H.X(p.x), H.Y(p.y), H.r, s); } const X = H.X(10 * q.u); pen.dot(g, X, H.base, small ? 4 : 7, DR); if (q.u < 12.4) pen.arrow(g, X, H.base, X + (small ? 28 : 56), H.base, DR, small ? 3.4 : 6.5); g.restore();
    pen.text(g, small ? '+이온' : '+이온은 위로 튀어요', H.X(3.27 * 10 * 1) - 0, H.Y(21) - (small ? 14 : 26), px, {w: 600, c: POS}); pen.text(g, small ? '−이온' : '−이온은 아래로 튀어요', H.X(32.7), H.Y(-21) + (small ? 14 : 26), px, {w: 600, c: NEG}); slow(g, m);
  };
  /* 플라스마 덩어리: 저마다 돌지만 함께 흐른다 */
  const CLOUD = (() => { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, L = []; for (let i = 0; i < 44; i++) { const a = r() * TAU, d = sqrt(r()); L.push({x: 15 * d * cos(a), y: 13 * d * sin(a), R: i % 2 ? .9 + r() * .9 : 2.4 + r() * 2.4, a: r() * TAU, s: i % 2 ? -1 : 1, w: i % 2 ? 5 : 1}); } return L; })();
  const plasma = (g, w, h, m) => {
    const {small} = m, H = hall(m, {cm: 112, mid: .52, in: 20, rule: 0}), q = lap(m, 7.4, {k: 1.25, still: .5, rest: .9, h: .6}), px = small ? 13 : 16, cx = H.X(10 * q.u), W0 = W(base); room(g, w, h, m); chamber(g, m, H, 1, 10);
    g.save(); g.globalAlpha = q.al; const s = g.createRadialGradient(cx, H.base, 4, cx, H.base, 24 * H.z); s.addColorStop(0, 'rgba(190,90,200,.34)'); s.addColorStop(.65, 'rgba(160,110,220,.18)'); s.addColorStop(1, 'rgba(160,110,220,0)'); g.fillStyle = s; g.beginPath(); g.ellipse(cx, H.base, 24 * H.z, 21 * H.z, 0, 0, 7); g.fill();
    for (const c of CLOUD) { const pos = t => { const a = c.a + c.s * c.w * W0 * t; return [H.X(10 * t + c.x + c.R * cos(a)), H.base - c.y * H.z + c.R * H.z * sin(a)]; }, L = c.s > 0 ? 1.5 : .8, P = Array.from({length: 13}, (_, i) => pos(max(0, q.u - L * (1 - i / 12)))); pen.line(g, P, c.s > 0 ? 'rgba(210,68,58,.45)' : 'rgba(47,111,196,.45)', small ? 1.2 : 2); const [x, y] = P[12]; if (c.s > 0) ion(g, x, y, small ? 4.6 : 8, 1); else ion(g, x, y, small ? 3 : 5.2, -1); }
    const X = cx + 24 * H.z; if (q.u < 7) pen.arrow(g, X, H.base, min(H.x1 - 6, X + (small ? 30 : 70)), H.base, DR, small ? 4 : 9); g.restore();
    pen.chip(g, small ? '전자의 원은 크게 그렸어요' : '전자가 도는 원은 실제보다 크게, 도는 빠르기는 느리게 그렸어요', H.x1 - (small ? 4 : 12), H.yb - (small ? 13 : 22), 13, {al: 'right', c: C.soft, W: w}); pen.chip(g, small ? '이온과 전자가 함께' : '이온과 전자가 같은 빠르기로: 전류 0', H.x0 + (small ? 5 : 14), H.yt + (small ? 14 : 26), px, {al: 'left', c: HI, W: w});
  };
  /* 바꿔 보기 */
  const vgeo = m => hall(m, {cm: 168, mid: .5, in: 42}), VU = m => (m.small ? .3 : .62), free2 = (g, w, h, m) => {
    const {s, b, small} = m, H = vgeo(m), q0 = m.hold ? {u: 13.05, al: 1} : lap(m, 12.4, {still: .8, rest: .9}), n = SG(s), f = PATH(s.v, n), p = f(q0.u), px = small ? 13 : 16, zc = min(1, (H.base - H.yt - H.r - 4) / (2 * RV(s) + .01) / H.z), G = {...H, z: H.z * zc, X: c => H.X(0) + c * H.z * zc, Y: c => H.base - c * H.z * zc};
    room(g, w, h, m); chamber(g, m, H, 1, 10, {rule: 0}); if (b.v !== s.v || b.q !== s.q) trail(g, G, PATH(b.v, SG(b)), 0, 13.05, GRY, {thin: 1, a: .6, dash: [6, 5]}); pen.line(g, [[H.X(0), H.base], [H.x1 - 8, H.base]], 'rgba(35,96,196,.28)', 1.5, [6, 5]);
    g.save(); g.globalAlpha = q0.al; trail(g, G, f, 0, q0.u, n > 0 ? RED : BLU); pen.dot(g, G.X(10 * q0.u), H.base, small ? 3.6 : 6, DR); ion(g, G.X(p.x), G.Y(p.y), H.r, n); g.restore(); slow(g, m);
    const K = part2.knobs(m)[0]; if (K) { if (abs(s.v) > 12) pen.arrow(g, H.X(0), K.y, K.x - (s.v > 0 ? 1 : -1) * (small ? 9 : 12), K.y, FAST, small ? 4 : 8); pen.knob(g, K.x, K.y, FAST, 'x', m.hot === 'v' || m.hold === 'v', small ? 11 : 14); pen.chip(g, `처음 ${num(s.v)} km/s`, K.x, K.y + (small ? 1 : 2) + (small ? 23 : 34) * (K.y > H.base ? 1 : -1), px, {c: FAST, W: w}); }
  };
  /* 문제: 3E/B */
  const triple = (g, w, h, m, done) => {
    const {small} = m, H = hall(m, {cm: done ? 150 : 150, mid: small ? .36 : .36, in: done ? 2 : 2}), T = 13.05, q = lap(m, done ? T : 1.1, {k: done ? 2 : .7, still: .7, rest: done ? 1 : .5}), px = small ? 13 : 16, f = PATH(300), f0 = PATH(0), p = f(q.u), p0 = f0(done ? q.u : 0), R = M.radius(100, 10, 1); room(g, w, h, m); chamber(g, m, H, 1, 10);
    if (!done) { trail(g, H, f0, 0, T1, GRY, {thin: 1, a: .8, dash: [6, 5]}); pen.text(g, small ? '가만히 놓을 때' : '가만히 놓을 때의 길', H.X(33), H.Y(8), px, {w: 600, c: '#7d8894'}); }
    g.save(); g.globalAlpha = q.al; if (done) { trail(g, H, f0, 0, q.u, GRY, {thin: 1}); pen.ball(g, H.X(p0.x), H.Y(p0.y), H.r * .8, GREY); ring(g, H.X(10 * q.u), H.Y(R), R * H.z, '#aab2bc', small ? 1.6 : 2.6); ring(g, H.X(10 * q.u), H.Y(-2 * R), 2 * R * H.z, 'rgba(31,122,132,.6)', small ? 1.6 : 2.6); pen.line(g, [[H.X(10 * q.u), H.Y(-2 * R)], [H.X(p.x), H.Y(p.y)]], FAST, small ? 2.4 : 4); pen.line(g, [[H.X(10 * q.u), H.Y(R)], [H.X(p0.x), H.Y(p0.y)]], GREY, small ? 2 : 3.4); }
    trail(g, H, f, 0, q.u, RED); ion(g, H.X(p.x), H.Y(p.y), H.r); g.restore(); if (!done) pen.arrow(g, H.X(0), H.Y(-13), H.X(0) + (small ? 86 : 180), H.Y(-13), FAST, small ? 4 : 8), pen.chip(g, '3E/B로 쏘기', H.X(0) + (small ? 44 : 92), H.Y(-13) + (small ? 20 : 34), px, {c: FAST, W: w});
    if (done) pen.chip(g, '반지름 2배', H.x1 - (small ? 4 : 12), H.yb - (small ? 14 : 24), px, {al: 'right', c: FAST, W: w});
  };
  /* 문제: 중력이 미는 곳 */
  const heavy = (g, w, h, m, done) => {
    const {small} = m, H = hall(m, {cm: 150, mid: .3, in: 75, rule: 0}), q = lap(m, done ? 9.4 : .9, {k: done ? 1.6 : .5, still: .62, rest: done ? 1 : .5}), px = small ? 13 : 17, w1 = .96, gp = small ? 8 : 9; room(g, w, h, m); chamber(g, m, H, 0, 10, {plates: 0});
    for (const u of [.065, .935]) { const X = mix(H.x0, H.x1, u); pen.arrow(g, X, H.yt + (small ? 30 : 60), X, H.yt + (small ? 76 : 160), '#6b5a86', small ? 4 : 9); pen.text(g, '중력', X, H.yt + (small ? 18 : 40), px, {w: 600, c: '#6b5a86'}); }
    g.save(); g.globalAlpha = q.al; for (const [s, c] of [[1, RED], [-1, BLU]]) { const f = t => { const p = M.go(t, -s * 54, w1, 0, s); return {x: p.x - s * gp, y: p.y}; }, p = f(q.u); trail(g, H, f, 0, q.u, c); ion(g, H.X(p.x), H.Y(p.y), H.r * 1.1, s); } g.restore();
    if (done) { pen.chip(g, '+는 왼쪽', H.X(-36), H.Y(0) - (small ? 24 : 48), px, {c: POS, W: w}); pen.chip(g, '−는 오른쪽', H.X(36), H.Y(0) - (small ? 24 : 48), px, {c: NEG, W: w}); } else pen.text(g, '?', H.X(0), H.Y(-46), small ? 34 : 70, {w: 700, c: HI});
    pen.chip(g, small ? '움직임은 크게 그렸어요' : '중력의 몫은 아주 크게 키워 그렸어요', H.x1 - (small ? 4 : 12), H.yb - (small ? 13 : 22), 13, {al: 'right', c: C.soft, W: w});
  };
  /* 문제: E 가 cB 를 넘을 때. 상대론으로 적분한 길을 한 번만 셈해 담아 둔다 */
  let REL = null;
  const extreme = (g, w, h, m, done) => {
    const {small} = m; if (!REL) REL = [M.rel(.5, 26), M.rel(1.25, 26)];
    const bw = small ? 92 : 170, H = hall(m, {cm: done ? 30 : 13, in: .6, rule: 0, r: w - (small ? 6 : 26) - bw - (small ? 6 : 16)}), T = done ? 24 : 22, q = lap(m, T, {k: 5, still: .8, rest: 1}), px = small ? 13 : 16; room(g, w, h, m); chamber(g, m, H, 1, 10);
    const i = min(2599, floor(q.u * 100)), L = done ? [[REL[0], GRY, GREY, 'E = 0.5cB'], [REL[1], RED, POS, 'E = 1.25cB']] : [[REL[0], GRY, GREY, 'E = 0.5cB']]; g.save(); g.beginPath(); g.rect(H.x0, H.yt, H.x1 - H.x0, H.yb - H.yt); g.clip(); g.globalAlpha = q.al;
    L.forEach(([R, c]) => { const pts = []; for (let j = 0; j <= i; j += 8) pts.push([H.X(R[j][0]), H.Y(R[j][1])]); pts.push([H.X(R[i][0]), H.Y(R[i][1])]); if (pts.length > 1) pen.line(g, pts, `rgb(${c})`, small ? 2.2 : 3.8); if (c === GRY) pen.ball(g, H.X(R[i][0]), H.Y(R[i][1]), H.r, GREY); else ion(g, H.X(R[i][0]), H.Y(R[i][1]), H.r); }); g.restore();
    const B = {x: H.x1 + (small ? 6 : 16), y: H.top, h: H.bot - H.top}, y0 = B.y + B.h - (small ? 30 : 50), K = y0 - B.y - (small ? 44 : 84); card(g, B.x, B.y, bw, B.h); pen.text(g, '속력', B.x + bw / 2, B.y + (small ? 12 : 24), px, {halo: 0, w: 600}); pen.line(g, [[B.x + 6, y0 - K], [B.x + bw - 6, y0 - K]], C.red, small ? 1.6 : 2.4, [5, 4]); pen.text(g, small ? '빛 c' : '빛의 속력 c', B.x + bw / 2, y0 - K - (small ? 10 : 16), 13, {halo: 0, w: 600, c: C.red}); pen.line(g, [[B.x + 8, y0], [B.x + bw - 8, y0]], GREY, 1.6);
    [[.3, REL[0], '#a9b1bb', '0.5cB'], [.7, REL[1], POS, '1.25cB']].forEach(([a, R, c, t], j) => { const X = B.x + bw * a, W1 = small ? 24 : 42, hh = j && !done ? 0 : R[i][2] * K * q.al; if (hh > 1) pen.box(g, X - W1 / 2, y0 - hh, W1, hh, 2, c); if (j && !done) pen.text(g, '?', X, y0 - K * .4, small ? 26 : 50, {halo: 0, w: 700, c: HI}); pen.text(g, small ? t.replace('cB', '') : t, X, y0 + (small ? 13 : 20), 13, {halo: 0, c: C.soft}); });
  };

  const part2 = {
    k: '쏜 전하', nick: '쏘아 보낸 전하',
    s: {v: 0, q: 0, E: 1, B: 10}, b: {v: 0, q: 0, E: 1, B: 10}, act: 'v', cols: '1.15fr 1.1fr 1fr',
    n: {
      v: {i: 1, at: [0, 0], n: '처음 속도 v₀', u: 'km/s', min: -100, max: 300, step: 10, x0: -100, c: FAST},
      q: {i: 1, at: [0, 1], n: '전하의 부호', opts: ['+ 이온', '− 이온'], c: '#7d57c2'},
      c: {at: [1, 0], n: '원운동의 속력', u: 'km/s', c: MAG, t: MAGT, f: CV, lo: () => 0, e: s => `|${tint(FAST, num(s.v))} − ${tint(DR, num(EB(s)))}|`},
      R: {at: [2, 0], n: '원의 반지름', u: 'cm', d: 1, c: HI, f: RV, lo: () => 0, e: s => `${tint(MAGT, trim(CV(s) / 10, 1) + ' cm/μs')} ÷ 0.96 /μs`},
      D: {at: [2, 1], n: '평균 속도', u: 'km/s', c: DR, f: EB, lo: () => 0, hi: () => 200, tag: () => '', e: s => `${trim(s.E, 1)} kV/m ÷ ${num(s.B)} mT, 오른쪽`},
    },
    l: [['v', 'c', 'E/B를 뺀 나머지'], ['c', 'R'], ['q', 'D', '부호와 상관없이 E/B']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; m.t = 0; },
    knobs(m) { if (!m.ui.k) return []; if (m.ui.tune) { const H = hall(m, {cm: 66, in: 8, mid: .5, rule: m.small ? 0 : 1}); return [{id: 'v', x: H.X(0) + m.s.v * VU(m), y: H.base + (m.small ? 24 : 44), r: m.small ? 30 : 40}]; } const H = vgeo(m), up = (m.s.v < EB(m.s)) === !m.s.q; return [{id: 'v', x: H.X(0) + m.s.v * VU(m), y: H.base + (up ? 1 : -1) * (m.small ? 24 : 42), r: m.small ? 30 : 40}]; },
    pull(m, id, x) { const H = m.ui.tune ? hall(m, {cm: 66, in: 8, mid: .5, rule: m.small ? 0 : 1}) : vgeo(m); m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; m.set({v: clamp(round((x - H.X(0)) / VU(m) / 10) * 10, -100, 300)}, 'v'); m.t = 0; },
    steps: [
      {
        k: '예상', h: '왼쪽으로 쏘면<br>결국 어느 쪽으로 갈까요?', p: '전기장은 위로, 자기장은 화면 밖으로예요. 가만히 놓으면 오른쪽으로 흘러갔어요. 이번에는 왼쪽으로 100 km/s로 쏘아요.',
        s: {v: -100, q: 0}, show: [], fix: 1, ui: {q: 1}, ask: ['왼쪽으로 계속 간다', '제자리에서 돈다', '그래도 오른쪽으로 간다'],
        a: {h: '고리를 그리며 돌아와<br>그래도 오른쪽으로 가요', show: ['D'], ui: {q: 2}, p: ['왼쪽으로 가던 것은 잠깐이에요. 크게 돌아와 한 바퀴마다 65 cm씩 오른쪽으로 옮겨 가요.', '전기장이 없다면 그래요. 전기장이 있으면 한 바퀴마다 65 cm씩 오른쪽으로 옮겨 가요.', '맞아요. 더 크게 돌 뿐, 한 바퀴마다 똑같이 65 cm씩 오른쪽으로 옮겨 가요.']},
        go: '왜 똑같을까요?',
      },
      {
        k: '모양', h: '길의 모양은 달라도<br>한 바퀴마다 나란히 만나요', p: '살짝 앞으로 쏘면 납작한 물결, 뒤로 쏘면 겹친 고리가 돼요. 하지만 한 바퀴 도는 시간도, 그동안 간 거리도 같아요. 이 평균 이동을 <b>표류</b>라고 해요.',
        s: {v: -100, q: 0}, show: ['D'], lit: ['v', 'D'], fix: 1, ui: {shape: 1},
      },
      {
        k: '화살표', h: '속도 화살표의 끝은<br>E/B를 가운데 두고 돌아요', p: '속도 화살표의 꼬리를 한 점에 모으면 끝이 원을 그려요. 처음 속도는 그 원의 크기만 바꾸고, 가운데는 늘 E/B예요. 평균하면 원은 지워지고 가운데만 남아요.',
        s: {v: 0, q: 0}, show: ['c', 'D'], lit: ['v', 'c'], fix: 1, ui: {hodo: 1},
      },
      {
        k: '곧게', h: '꼭 E/B로 쏘면<br>돌지 않고 곧게 가요', p: '전기력과 자기력이 비겨 원의 크기가 0이 돼요. 느리면 전기력이, 빠르면 자기력이 이겨 구멍을 놓쳐요. 한 속력만 골라내는 <b>속도 선택기</b>예요.',
        s: {v: 100, q: 0}, show: ['c', 'R', 'D'], lit: ['v', 'c', 'R'], fix: 1, ui: {sel: 1},
      },
      {
        k: '부호', h: '−전하도<br>같은 쪽으로 흘러요', p: '전기력의 방향이 뒤집히지만 자기력이 꺾는 방향도 함께 뒤집혀요. 그래서 위아래만 바뀌고 오른쪽으로 가는 빠르기 E/B는 똑같아요.',
        s: {v: 0, q: 1}, b: {v: 0, q: 1}, act: 'q', fix: 1, lit: ['q', 'D'], ui: {sign: 1},
      },
      {
        k: '플라스마', h: '그래서 플라스마는<br>통째로 흘러가요', p: '이온과 전자가 섞인 뜨거운 기체예요. 질량도 속도도 부호도 저마다 다르지만 모두 E/B로 함께 흘러요. +와 −가 나란히 가니 전류는 생기지 않아요.',
        s: {v: 0, q: 0}, fix: 1, lit: ['D'], ui: {plasma: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(s.v - 100) < 1 ? '꼭 E/B라서<br>곧게 가요' : s.v < 0 || s.v > 200 ? '고리를 그리지만<br>평균은 늘 100 km/s예요' : '물결치며 가지만<br>평균은 늘 100 km/s예요'), p: '처음 속도 화살표를 좌우로 끌고 부호도 바꿔 보세요. 점선은 가만히 놓았을 때예요. <b>v 평균 = E/B</b>',
        s: {v: 50, q: 0}, b: {v: 0, q: 0}, ui: {k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: 'E/B의 3배로 쏘면<br>원의 반지름은 몇 배일까요?', p: '가만히 놓았을 때 도는 원의 반지름과 견줘요. 오른쪽으로 3E/B로 쏘아요.',
            s: {v: 300, q: 0}, b: {v: 300, q: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {tri: 1}, after: {tri: 2}, then: m => { m.t = 0; }, ask: ['2배', '3배', '4배'], ok: 0,
            yes: '맞았어요. 2배예요', yp: 'E/B로 따라가며 보면 가만히 놓은 전하는 E/B로, 쏜 전하는 3E/B − E/B = 2E/B로 돌아요. 반지름 mv/qB도 2배예요.',
            why: ['', '실험실에서 본 속도예요. 원운동의 속력은 E/B를 빼고 남은 만큼이에요.', '오른쪽으로 쏘았으니 E/B를 더할까요, 뺄까요?'],
          },
          {
            h: '이온이 구멍을 지나도록<br>처음 속도를 맞추세요', p: '이번에는 전기장이 1.5 kV/m, 자기장이 10 mT예요. 화살표를 끌어 속도를 정하고 쏘아 보세요.',
            s: {v: 60, q: 0, E: 1.5, B: 10}, b: {v: 60, q: 0, E: 1.5, B: 10}, show: [], lit: ['v'], fix: ['q'], ui: {tune: 1, k: 1, wait: 1}, after: {k: 0, wait: 0}, btn: '쏘기', throw: () => 4.2, then: m => { m.set({v: 150}); m.t = 0; },
            ok: ({s}) => abs(s.v - 150) < 6, yes: '맞았어요. 150 km/s예요', yp: 'qE = qvB이면 비겨요. v = 1500 V/m ÷ 0.01 T = 150000 m/s = 150 km/s예요. 전하량도 질량도 상관없어요.',
            no: ({s}) => (s.v <= 0 ? '오른쪽으로 쏘아야 구멍에 닿아요.' : s.v < 150 ? '전기력이 이겨 위로 휘었어요. 자기력이 더 필요해요.' : '자기력이 이겨 아래로 휘었어요. 조금 느리게 쏘세요.'),
          },
          {
            h: '전기장 대신 중력이 밀면<br>두 이온은 어디로 흐를까요?', p: '질량이 같은 +이온과 −이온을 가만히 놓아요. 자기장은 화면 밖으로 나오고, 중력은 둘 다 아래로 당겨요.',
            s: {v: 0, q: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {grav: 1}, after: {grav: 2}, then: m => { m.t = 0; }, ask: ['둘 다 같은 쪽으로', '서로 반대쪽으로', '둘 다 아래로 곧장'], ok: 1,
            yes: '맞았어요. 서로 반대쪽이에요', yp: '미는 힘은 같은데 자기력은 부호에 따라 반대로 꺾어요. 표류는 F/qB라서 q의 부호가 남아요. 전기장일 때는 F = qE라 q가 지워졌어요.',
            why: ['전기장일 때는 힘의 방향도 부호를 따라 뒤집혔어요. 중력도 그럴까요?', '', '떨어지며 빨라지면 자기력이 옆으로 꺾어요.'],
          },
          {
            h: 'E가 cB보다 커지면<br>전하는 어떻게 될까요?', p: '자기장 1 mT에 전기장 375 kV/m를 걸면 E/B는 빛의 속력의 1.25배예요. 회색은 E/B가 빛의 속력의 절반일 때의 길이에요.',
            s: {v: 0, q: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {rel: 1}, after: {rel: 2}, then: m => { m.t = 0; }, ask: ['빛보다 빠르게 표류한다', '되돌아오지 않고 계속 빨라진다', '제자리에서 돈다'], ok: 1,
            yes: '맞았어요. 계속 빨라져요', yp: '따라잡을 수 없는 빠르기라서 전기장이 사라지는 기준이 없어요. 전하는 되돌아오지 않고 빛의 속력에 끝없이 다가가요. v = E/B는 E < cB일 때만 맞아요.',
            why: ['어떤 전하도 빛보다 빠를 수 없어요. 식이 깨지는 곳이에요.', '', '제자리 원은 전기장이 없을 때예요. 여기서는 전기장이 아주 세요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.q) return shot(g, w, h, m, ui.q > 1);
      if (ui.shape) return shapes(g, w, h, m);
      if (ui.hodo) return hodo(g, w, h, m);
      if (ui.sel) return sieve(g, w, h, m);
      if (ui.sign) return mirror(g, w, h, m);
      if (ui.plasma) return plasma(g, w, h, m);
      if (ui.tri) return triple(g, w, h, m, ui.tri > 1);
      if (ui.tune) return sieve(g, w, h, m, {tune: 1});
      if (ui.grav) return heavy(g, w, h, m, ui.grav > 1);
      if (ui.rel) return extreme(g, w, h, m, ui.rel > 1);
      free2(g, w, h, m);
    },
  };

  Flow.add('X24-02', {parts: [part1, part2]});
})();
