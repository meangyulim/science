/* X53-04 양자 조화 진동자: 에너지를 돌려 꼬리가 가라앉는 값을 찾고(고른 사다리), 큰 n 에서 고전 진동자와 견주고, CO 의 흡수선에서 용수철 상수를 얻는다.
   파동 함수는 저마다의 에너지 선을 0 으로 삼아 그린다(화면에 밝힌다). 계산은 X53-04-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X53_04;
  const {min, max, abs, round, floor, sqrt, PI, sin, cos, exp} = Math, TAU = PI * 2;
  const PSI = C.plum, RHO = C.orange, RHOT = C.orangeT, EN = C.green, KC = C.blue, OUT = C.red, GREY = '#77838f', BOWL = '#5f7690';

  /* 되풀이하는 움직임: [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    const k = clamp((u - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1);
    return mix(K[i][1], K[i + 1][1], k * k * (3 - 2 * k));
  };
  const clock = m => max(0, m.t - (m.mem.t0 || 0));
  const LOT = Array.from({length: 1000}, (_, i) => { const v = sin(i * 12.9898 + 4.1) * 43758.5453; return v - floor(v); });
  const F0 = M.finds(0, 1000);

  /* ── 바탕과 도구 ── */
  const room = (g, w, h, m, a = '#eef1f9', b = '#fcfcfe') => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, a, b);
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(253,253,254,1)'); s.addColorStop(1, 'rgba(253,253,254,0)'); g.fillStyle = '#fdfdfe'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const area = m => { const {A, w, h, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 26), y0 = A.y0 + (small ? 0 : 8), y1 = h - (small ? 6 : 16); return {x: x0, y: y0, w: x1 - x0, h: y1 - y0}; };
  const cut = (R, k, m, down) => { const gap = m.small ? 6 : 14; if (down) { const a = (R.h - gap) * k; return [{...R, h: a}, {...R, y: R.y + a + gap, h: R.h - a - gap}]; } const a = (R.w - gap) * k; return [{...R, w: a}, {...R, x: R.x + a + gap, w: R.w - a - gap}]; };
  const card = (g, R, c = '#fff') => { g.save(); g.shadowColor = 'rgba(40,50,90,.15)'; g.shadowBlur = 11; g.shadowOffsetY = 2; pen.box(g, R.x, R.y, R.w, R.h, 12, c); g.restore(); };
  const inside = (g, R, f) => { g.save(); g.beginPath(); g.roundRect(R.x, R.y, R.w, R.h, 12); g.clip(); f(); g.restore(); };
  const say = (g, t, x, y, px, o = {}) => pen.text(g, t, x, y, px, {halo: 0, c: C.soft, ...o});
  const path = (f, a, b, n = 160) => Array.from({length: n + 1}, (_, i) => f(mix(a, b, i / n)));
  const head = (g, m, R, t, c = C.ink) => say(g, t, R.x + (m.small ? 8 : 16), R.y + (m.small ? 13 : 23), m.small ? 13 : 16, {al: 'left', c, w: 600});
  const fine = (g, m, R, t) => say(g, t, R.x + R.w - (m.small ? 8 : 16), R.y + R.h - (m.small ? 10 : 15), m.small ? 13 : 14, {al: 'right'});
  const part = (g, x, y, r, c = '#2f6fd0') => pen.ball(g, x, y, r, c);

  /* 골짜기: 가로는 nm, 세로는 eV. 그릇 모양의 면과 에너지 자리 */
  const HX = 1.05;
  const bowl = (g, m, R, k, o = {}) => {
    const {small} = m, top = o.top ?? 6.6, base = R.y + R.h - (small ? 20 : 36), band = small ? 24 : 42, y1 = R.y + (o.pad ?? (small ? 28 : 50)), V = {...R, y: R.y + band, h: R.h - band}, cx = R.x + R.w / 2, sx = (R.w / 2 - (small ? 4 : 10)) / HX, X = v => cx + v * sx, Y = e => base - (base - y1) * e / top, W = M.hw(k), a = M.unit(k), U = x => .5 * W * (x / a) ** 2;
    card(g, R, o.c || '#fff');
    inside(g, V, () => {
      const P = path(x => [X(x), max(R.y - 30, Y(U(x)))], -HX, HX, 120), s = g.createLinearGradient(0, R.y, 0, base);
      s.addColorStop(0, 'rgba(150,172,200,.5)'); s.addColorStop(1, 'rgba(182,198,218,.28)');
      pen.area(g, [[X(-HX) - 20, P[0][1]], ...P, [X(HX) + 20, P[120][1]], [X(HX) + 20, R.y + R.h], [X(-HX) - 20, R.y + R.h]], s);
      pen.line(g, P, BOWL, small ? 2 : 3.2);
    });
    return {X, Y, W, a, U, base, top, R, V, V2: {...V, h: base - V.y + 2}, cx};
  };
  const axis = (g, m, B) => { for (const v of [-.5, 0, .5]) { pen.line(g, [[B.X(v), B.base + (m.small ? 2 : 4)], [B.X(v), B.base + (m.small ? 6 : 10)]], '#98a3af', 1.4); say(g, v === .5 ? '0.5 nm' : trim(v, 1).replace('-', '−'), B.X(v), B.base + (m.small ? 13 : 21), m.small ? 13 : 14); } };
  /* 이어 그린 파동 함수: 가장 높은 곳을 1로 맞춘다 */
  const bank = new Map(), kept = (k, f) => { if (!bank.has(k)) { if (bank.size > 900) bank.clear(); bank.set(k, f()); } return bank.get(k); };
  const wave = e => kept('w' + e.toFixed(3), () => {
    const n = M.near(e), P = n != null ? path(x => [x, M.phi(n, x) * (n % 2 ? -1 : 1)], -5, 5, 250) : M.shoot(e, 5, .04), tp = sqrt(2 * e);
    let c = 0; for (const [x, y] of P) if (abs(x) <= tp + .1) c = max(c, abs(y));
    return P.map(([x, y]) => [x, y / c]);
  });
  const ladder = (g, m, B, upto, o = {}) => { for (let n = 0; n <= upto; n++) { const e = (n + .5) * B.W, y = B.Y(e), x = B.a * M.edge(n); if (y < B.V.y + 6) break; pen.line(g, [[B.X(-x), y], [B.X(x), y]], o.c || 'rgba(31,138,76,.34)', m.small ? 1.6 : 2.4); } };
  /* 에너지 선 위에 그린 파동 함수. to 는 어디까지 그렸는지(ξ) */
  const ride = (g, m, B, e, o = {}) => {
    const {small} = m, P = wave(e), y0 = B.Y(e * B.W), amp = (o.amp ?? .78) * (B.base - B.Y(M.hw(4))), to = o.to ?? 5, c = o.c || PSI, H = B.R.h * 3, Q = [];
    for (const [x, y] of P) { if (x > to) break; Q.push([B.X(x * B.a), y0 - clamp(y * amp, -H, H)]); }
    if (!Q.length) return;
    inside(g, B.V2, () => {
      if (!o.bare) { pen.line(g, [[B.X(-HX), y0], [B.X(HX), y0]], 'rgba(31,138,76,.3)', small ? 1.4 : 2); pen.line(g, [[B.X(-B.a * sqrt(2 * e)), y0], [B.X(B.a * sqrt(2 * e)), y0]], EN, small ? 2.2 : 3.4); }
      if (o.fill) pen.area(g, [[Q[0][0], y0], ...Q, [Q[Q.length - 1][0], y0]], 'rgba(160,58,148,.14)');
      pen.line(g, Q, c, (small ? 2.6 : 4.2) * (o.wd || 1), o.dash);
      if (to < 4.9) pen.dot(g, ...Q[Q.length - 1], small ? 4 : 6.5, c);
    });
  };
  const fate = e => kept('f' + e.toFixed(3), () => (M.near(e) != null ? 0 : M.tail(e) > 0 ? 1 : -1)), FT = ['아래로 터짐', '가라앉음', '위로 터짐'];

  /* 찾은 점들이 확률대로 쌓인다 */
  const pile = (g, m, B, n, al = 1, o = {}) => {
    const k = (o.h ?? .62) * (B.base - B.R.y - (m.small ? 30 : 56)) / M.rho(0, 0), r = m.small ? 1.5 : 2.5;
    g.save(); g.globalAlpha = al;
    for (let i = 0; i < n; i++) { const x = F0[i]; pen.dot(g, B.X(x * B.a), B.base - k * M.rho(0, x) * (.02 + .95 * LOT[i]), r, 'rgba(217,100,12,.7)'); }
    g.restore();
    return v => B.base - k * v;
  };

  /* 1. 예상 */
  const cool = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), T = show ? 9 : 7, u = still ? (show ? 6 : 1.1) : m.t % T, A = .8 * exp(-u * .75), one = (B, v) => { const x = B.a * 0 + v, r = small ? 7 : 13; part(g, B.X(x), B.Y(B.U(x)) - r - 1, r); };
    if (!show) {
      const B = bowl(g, m, R, 4, {pad: small ? 32 : 58}), x = .88 * exp(-u * .62) * cos(u * 5), fade = still ? 1 : clamp(min(u / .4, (T - u) / .5), 0, 1);
      g.save(); g.globalAlpha = fade; one(B, x); g.restore();
      head(g, m, R, small ? '에너지를 조금씩 빼앗아요' : '용수철이 만든 골짜기에서 에너지를 조금씩 빼앗아요');
      if (u > 5.2) pen.chip(g, '작은 입자라면?', B.cx, B.Y(2.4), fs, {W: w});
      return;
    }
    const [L, Q] = cut(R, .5, m), B = bowl(g, m, L, 4), D = bowl(g, m, Q, 4, {c: '#fffdfa'}), n = still ? 700 : clamp(round(700 * clamp(u / 6, 0, 1) ** 1.6), 1, 700), al = still ? 1 : clamp((T - u) / .5, 0, 1);
    one(B, A * cos(u * 5)); head(g, m, L, small ? '큰 공' : '큰 공: 바닥에 멈춰요');
    pile(g, m, D, n, al); head(g, m, Q, small ? '작은 입자' : '작은 입자: 찾을 때마다 다른 자리', RHOT);
    fine(g, m, Q, `${n}번 찾은 자리`);
  };
  /* 2. 이어 그리기 */
  const TRY = [[.4, '#c2410c'], [.6, '#2360c4'], [.5, PSI]];
  const trace3 = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), B = bowl(g, m, R, 4, {top: 3.4}), t = still ? 7.4 : m.t % 9;
    head(g, m, R, small ? '왼쪽 끝에서 이어 그려요' : '왼쪽 끝에서 출발해 규칙대로 이어 그려요');
    TRY.forEach(([e, c], i) => {
      const u = (t - i * 2) / 1.9; if (u <= 0) return;
      const to = mix(-4.4, 3.9, clamp(u, 0, 1)), old = u > 1.06 && i < 2, B2 = {...B, Y: v => B.Y(.5 * B.W) - (B.Y(0) - B.Y(v)) + (B.Y(0) - B.Y(e * B.W))};
      g.save(); g.globalAlpha = old ? .6 : 1; ride(g, m, B2, e, {to: u >= 1 ? 5 : to, c, amp: 1.05, bare: i < 2, wd: old ? .8 : 1}); g.restore();
    });
    const y = B.Y(.5 * B.W), px = B.X(small ? .84 : .82), L = [[.4, 2, '위로 터져요'], [.6, 4, '아래로 터져요'], [.5, 6, '가라앉아요']];
    const at = [[px, R.y + R.h * .36], [px, B.base - (small ? 2 : 6)], [B.X(-.66), y - (small ? 30 : 56)]];
    L.forEach(([e, s, tx], i) => { if (t > s - .1) pen.chip(g, small ? `${trim(e, 1)} ħω` : `${trim(e, 1)} ħω: ${tx}`, at[i][0], at[i][1], fs, {c: TRY[i][1], W: w}); });
  };
  /* 3 · 7. 맞추기 */
  const tune = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, s, ui, fs} = m, R = area(m), k = s.k, B = bowl(g, m, R, k), hit = M.near(s.E), e = s.E;
    if (ui.keep) for (const n of m.mem.found || []) pen.line(g, [[B.X(-HX + .02), B.Y((n + .5) * B.W)], [B.X(-HX + .16), B.Y((n + .5) * B.W)]], EN, small ? 3 : 5);
    if (ui.all) ladder(g, m, B, 7);
    /* 만지기 전에는 에너지를 조금 흔들어 꼬리가 터지는 쪽을 보여 준다 */
    const v = m.mem.v ?? e, lead = ui.all && !still && !m.mem.own && !m.hold ? key(m.t, [[0, 5], [.6, 5], [.7, -5], [3.4, 5], [7, 5]]) : 5, o = {fill: v === e && hit != null};
    if (lead < 4.9) { g.save(); g.globalAlpha = .25; ride(g, m, B, e); g.restore(); ride(g, m, B, e, {to: max(-4.4, lead)}); } else ride(g, m, B, v === e && hit != null ? hit + .5 : v, o);
    axis(g, m, B);
    head(g, m, R, small ? '초록 선이 에너지예요' : '초록 선이 에너지이고, 그 선이 파동 함수의 0이에요', EN);
    const f = fate(v); say(g, `꼬리: ${FT[f + 1]}`, R.x + R.w - (small ? 8 : 16), R.y + (small ? 13 : 23), small ? 13 : 17, {al: 'right', c: f ? OUT : EN, w: 600});
    for (const q of tune.knobs(m)) pen.knob(g, q.x, q.y, EN, 'y', m.hot === q.id || m.hold === q.id, small ? 10 : 14);
  };
  const frame = m => { const R = area(m), {small} = m, base = R.y + R.h - (small ? 20 : 36), y1 = R.y + (small ? 28 : 50), sx = (R.w / 2 - (small ? 4 : 10)) / HX; return {R, base, y1, X: v => R.x + R.w / 2 + v * sx, Y: e => base - (base - y1) * e / 6.6}; };
  tune.knobs = m => { const f = frame(m); return [{id: 'E', x: f.X(-.9), y: f.Y((m.mem.v ?? m.s.E) * M.hw(m.s.k)), r: 34}]; };
  /* 4. 사다리 둘: 상자는 벌어지고 진동자는 고르다 */
  const rungs = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), [L, Q] = cut(R, .5, m), T = 9, t = still ? 6.2 : m.t % T, pos = still ? 3 : key(m.t, [[0, 0], [.8, 0], [1.7, 1], [2.3, 1], [3.2, 2], [3.8, 2], [4.7, 3], [8, 3], [9, 0]]);
    const box = (() => { const base = L.y + L.h - (small ? 14 : 28), y1 = L.y + (small ? 42 : 78); card(g, L); return {Y: n => base - (base - y1) * (n + 1) ** 2 / 16, base, x0: L.x + L.w * .2, x1: L.x + L.w * .66}; })();
    pen.box(g, box.x0 - (small ? 7 : 14), L.y + (small ? 24 : 44), small ? 7 : 14, box.base - L.y - (small ? 24 : 44), 2, '#9fb2c8'); pen.box(g, box.x1, L.y + (small ? 24 : 44), small ? 7 : 14, box.base - L.y - (small ? 24 : 44), 2, '#9fb2c8'); pen.line(g, [[box.x0, box.base], [box.x1, box.base]], BOWL, small ? 2 : 3);
    const B = bowl(g, m, Q, 4, {top: 5.2, pad: small ? 36 : 66});
    const lad = (Y, xl, xr, gx, lab) => {
      for (let n = 0; n < 4; n++) pen.line(g, [[xl(n), Y(n)], [xr(n), Y(n)]], EN, small ? 2.2 : 3.6);
      for (let n = 0; n < 3; n++) { const on = pos >= n + .5, c = on ? C.ink : '#a9b3bd'; pen.span(g, gx, Y(n) - 1, gx, Y(n + 1) + 1, c, small ? 1.4 : 2.2, small ? 3 : 5); say(g, lab[n], gx + (small ? 5 : 11), (Y(n) + Y(n + 1)) / 2, small ? 13 : 16, {al: 'left', w: 600, c}); }
      const i = min(2, floor(pos)), f = pos - i, y = mix(Y(i), Y(i + 1), f); part(g, (xl(0) + xr(0)) / 2, y - (small ? 6 : 11), small ? 6 : 11);
    };
    lad(box.Y, () => box.x0, () => box.x1, box.x1 + (small ? 14 : 30), small ? ['3', '5', '7'] : ['3배', '5배', '7배']);
    lad(n => B.Y((n + .5) * B.W), n => B.X(-B.a * M.edge(n)), n => B.X(B.a * M.edge(n)), B.X(small ? .75 : .74), ['ħω', 'ħω', 'ħω']);
    head(g, m, L, small ? '벽 사이' : '벽 사이에 갇히면'); head(g, m, Q, small ? '용수철' : '용수철에 매이면', EN);
  };
  /* 5. 폭을 바꾸면 운동과 위치의 몫이 비긴다 */
  const trade = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), [L, Q] = cut(R, small ? .46 : .48, m), z = still ? 1 : key(m.t, [[0, 2.2], [.5, 2.2], [2.2, .46], [3, .46], [4.6, 1], [8.2, 1], [9, 2.2]]), q = M.cost(z), B = bowl(g, m, L, 4, {top: 4.4}), y0 = B.base;
    const amp = (L.h * (small ? .36 : .4)) / sqrt(max(z, .46) / .46) * 1, H = path(x => [B.X(x * B.a), y0 - amp * exp(-x * x / (z * z))], -4.4, 4.4, 120);
    inside(g, B.V, () => { pen.area(g, [[H[0][0], y0], ...H, [H[120][0], y0]], 'rgba(217,100,12,.26)'); pen.line(g, H, RHO, small ? 2.4 : 4); });
    head(g, m, L, small ? '종 모양 확률' : '종 모양으로 퍼진 확률', RHOT);
    say(g, abs(z - 1) < .02 ? '비긴 곳' : z < 1 ? '좁힘' : '넓힘', B.cx, B.base + (small ? 10 : 18), small ? 13 : 16, {w: 600, c: C.ink});
    card(g, Q);
    const l = Q.x + (small ? 14 : 36), r = Q.x + Q.w - (small ? 10 : 26), b = Q.y + Q.h - (small ? 22 : 40), tp = Q.y + (small ? 46 : 66), X = v => l + (r - l) * (v - .3) / 2.1, Y = v => b - (b - tp) * min(v, 1.5) / 1.5;
    pen.line(g, [[l, tp - 6], [l, b], [r, b]], '#8b97a2', 1.8);
    const cur = (f, c, wd, a0) => pen.line(g, path(v => [X(v), Y(f(v))], a0, 2.4, 140), c, wd);
    cur(v => .25 / v / v, C.blue, small ? 1.8 : 3, .41); cur(v => .25 * v * v, GREY, small ? 1.8 : 3, .3); cur(v => M.cost(v).E, EN, small ? 2.6 : 4.4, .42);
    pen.line(g, [[X(z), b], [X(z), Y(q.E)]], 'rgba(90,100,115,.5)', 1.5, [4, 4]);
    pen.dot(g, X(z), Y(q.K), small ? 3.4 : 5.5, C.blue); pen.dot(g, X(z), Y(q.U), small ? 3.4 : 5.5, GREY); pen.dot(g, X(z), Y(q.E), small ? 5 : 8, EN);
    head(g, m, Q, small ? `모두 ${num(q.E, 2)} ħω` : `모두 더한 에너지 ${num(q.E, 2)} ħω`, EN);
    say(g, '운동', X(.5) + (small ? 10 : 16), tp - (small ? 12 : 12), small ? 13 : 15, {al: 'left', c: C.blue, w: 600}); say(g, '위치', r, tp - (small ? 12 : 12), small ? 13 : 15, {al: 'right', c: '#5d6872', w: 600});
    say(g, small ? '폭 →' : '확률의 폭 →', r, b + (small ? 11 : 19), small ? 13 : 14, {al: 'right'});
  };
  /* 6. 용수철을 세게 */
  const stiff = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs, s} = m, R = area(m), k = still || m.mem.own || m.hold ? s.k : key(m.t, [[0, 1.5], [1.2, 1.5], [3.4, s.k], [7.6, s.k], [9, 1.5]]), B = bowl(g, m, R, k);
    ladder(g, m, B, 3, {c: EN});
    inside(g, B.V, () => { const y = B.Y(.5 * B.W), a = (B.base - B.Y(M.hw(4))) * .62, P = path(x => [B.X(x), y - a * exp(-((x / B.a) ** 2) / 2)], -HX, HX, 100); pen.area(g, [[P[0][0], y], ...P, [P[100][0], y]], 'rgba(160,58,148,.16)'); pen.line(g, P, PSI, small ? 2.4 : 4); });
    const x = B.X(B.a * M.edge(1) + .1), y0 = B.Y(.5 * B.W), y1 = B.Y(1.5 * B.W);
    pen.span(g, x, y0 - 1, x, y1 + 1, C.ink, small ? 1.6 : 2.6, small ? 3 : 6); if (small) say(g, `한 칸 ${num(B.W, 2)} eV`, R.x + R.w - 8, R.y + 13, 13, {al: 'right', w: 600, c: C.ink}); else pen.chip(g, `한 칸 ${num(B.W, 2)} eV`, x + 16, (y0 + y1) / 2, fs, {al: 'left', W: w});
    head(g, m, R, `용수철 상수 ${num(k, 1)} N/m`, KC); axis(g, m, B);
  };
  /* 문제 2: 바닥만 아는 사다리 */
  const climb = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), B = bowl(g, m, R, 4, {top: 4.2}), Y = n => B.Y((n + .5) * B.W), p = show ? (still ? 1 : key(clock(m), [[0, 0], [.8, 0], [2, 1], [5.5, 1], [6.5, 0]])) : 0, hop = show || still ? 0 : .12 * abs(sin(m.t * 2)), r = small ? 7 : 12;
    for (let n = 0; n < 3; n++) pen.line(g, [[B.X(-B.a * M.edge(n)), Y(n)], [B.X(B.a * M.edge(n)), Y(n)]], n && !show ? 'rgba(31,138,76,.35)' : EN, small ? 2.4 : 4);
    part(g, B.cx, mix(Y(0), Y(1), p + hop) - r, r);
    const x = B.X(-.72), lx = B.X(-.86); pen.span(g, x, B.Y(0), x, Y(0), C.ink, small ? 1.6 : 2.6, small ? 3 : 5); pen.chip(g, '0.30 eV', x - (small ? 6 : 12), B.Y(0) - (small ? 8 : 16), fs, {al: 'right', W: w});
    const x2 = B.X(.6); pen.span(g, x2, Y(0), x2, Y(1), show ? EN : GREY, small ? 1.6 : 2.6, small ? 3 : 5); pen.chip(g, show ? '0.60 eV' : '?', x2 + (small ? 7 : 14), (Y(0) + Y(1)) / 2, fs, {al: 'left', c: show ? EN : C.ink, W: w});
    head(g, m, R, '가장 낮은 칸에서 한 칸 위로');
  };
  /* 문제 3: 바닥 상태는 오가지 않는다 */
  const stay = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), t = still ? .5 : m.t;
    if (!show) { const B = bowl(g, m, R, 4, {top: 3}), y = B.Y(.5 * B.W), x = B.a * cos(t * 2.4), r = small ? 7 : 12; pen.line(g, [[B.X(-B.a), y], [B.X(B.a), y]], EN, small ? 2.4 : 4); part(g, B.X(x), y - r, r); pen.chip(g, '이렇게 오갈까요?', B.cx, y - (small ? 42 : 80), fs, {W: w}); head(g, m, R, '가장 낮은 칸의 입자'); return; }
    const [L, Q] = cut(R, .5, m), one = (S, f, c, fill, t1) => { card(g, S); const b = S.y + S.h * .55, X = v => S.x + S.w / 2 + v * (S.w / 2 - 8) / 3.6, k = S.h * .3, P = path(v => [X(v), b - k * f(v)], -3.5, 3.5, 120); pen.area(g, [[P[0][0], b], ...P, [P[120][0], b]], fill); pen.line(g, [[X(-3.5), b], [X(3.5), b]], '#8b97a2', 1.8); pen.line(g, P, c, small ? 2.6 : 4.4); head(g, m, S, t1, c); };
    one(L, v => exp(-v * v / 2) * cos(t * 2.2), PSI, 'rgba(160,58,148,.14)', small ? '파동 함수(실수부)' : '파동 함수의 실수부: 제자리에서 오르내림'); one(Q, v => exp(-v * v), RHOT, 'rgba(217,100,12,.26)', small ? '확률 밀도' : '확률 밀도: 그대로'); fine(g, m, L, small ? '느리게 그림' : '빠르기는 아주 느리게 그렸어요');
  };
  const Wk = s => M.hw(s.k);
  const steps1 = {
    k: '사다리', nick: '고른 사다리', s: {E: .8, k: 4}, b: {E: .5, k: 4}, act: 'E', cols: '1fr 1.05fr 1.15fr',
    n: {
      E: {i: 1, at: [0, 0], n: '맞춰 볼 에너지', u: 'ħω', d: 2, fmt: v => trim(v, 2), min: .1, max: 3.7, step: .05, x0: 0, c: EN, tag: () => ''},
      k: {i: 1, at: [0, 1], n: '용수철 상수', u: 'N/m', d: 1, fmt: v => trim(v, 1), min: 1, max: 6, step: .5, x0: 0, c: KC, tag: () => ''},
      T: {at: [1, 0], n: '파동 함수의 꼬리', u: '', c: PSI, f: s => fate(s.E), fmt: v => FT[clamp(round(v), -1, 1) + 1], tag: () => '', lo: () => -1.4, hi: () => 1.4, e: s => (fate(s.E) ? '넓이를 1로 만들 수 없어요' : '양쪽 끝이 0으로 가요')},
      W: {at: [1, 1], n: '한 칸 ħω', u: 'eV', d: 2, c: RHO, t: RHOT, f: Wk, tag: () => '', hi: () => 1.8, e: s => `ħ√(${tint(KC, trim(s.k, 1))} ÷ 전자의 질량)`},
      V: {at: [2, .5], n: '입자의 에너지', u: 'eV', d: 2, c: C.ink, f: s => s.E * Wk(s), tag: () => '', hi: () => 6.6, e: s => `${tint(EN, trim(s.E, 2))} × ${tint(RHOT, num(Wk(s), 2) + ' eV')}`},
    },
    l: [['E', 'T', '너무 크면 너무 굽어요'], ['k', 'W', '셀수록 넓어요'], ['T', 'V', '가라앉아야 진짜'], ['W', 'V']],
    steps: [
      {
        k: '예상', h: '에너지를 끝까지 빼앗으면<br>입자는 바닥에 멈출까요?', p: '용수철에 매인 물체는 늘어난 만큼 세게 되돌아와요. 그래서 골짜기 속을 오가는 공처럼 그렸어요. 공 대신 전자처럼 아주 작은 입자라면 어떨까요?',
        s: {E: .5, k: 4}, show: [], lit: [], fix: 1, ui: {cool: 1}, ask: ['한가운데에 멈춘다', '퍼진 채로 남는다', '한쪽 벽에 붙는다'],
        a: {h: '가장 낮은 에너지에서도<br>퍼진 채로 남아요', show: [], ui: {cool: 2}, p: ['큰 공이라면 그래요. 작은 입자는 가장 낮은 에너지에서도 찾을 때마다 다른 자리에서 나와요.', '맞아요. 가장 낮은 에너지에서도 찾을 때마다 다른 자리에서 나와요.', '골짜기는 양쪽이 똑같아요. 찾은 자리는 한가운데를 중심으로 양쪽에 고르게 퍼져요.']},
        go: '왜 그럴까요?',
      },
      {
        k: '잇기', h: '에너지가 조금만 어긋나도<br>꼬리가 터져 나가요', p: '골짜기 안에서는 0 쪽으로, 벽 너머에서는 0에서 먼 쪽으로 굽어요. 왼쪽 끝에서 이어 그리면 0.5 ħω일 때만 오른쪽 끝도 0으로 가라앉아요. ħω는 떨리는 빠르기 ω에 ħ를 곱한 에너지예요.',
        s: {E: .5, k: 4}, show: ['T'], lit: ['E', 'T'], fix: 1, ui: {trace: 1},
      },
      {
        k: '맞추기', h: '에너지를 돌려서<br>꼬리를 가라앉혀 보세요', p: '초록 손잡이나 막대로 에너지를 바꿔 보세요. 꼬리가 위로 터지다가 아래로 터지는 곳, 그 사이에 답이 있어요.',
        s: {E: .8, k: 4}, show: ['T'], lit: ['E', 'T'], fix: ['k'], ui: {tune: 1, grip: 1, keep: 1, sway: 1}, need: m => !m.hold && !m.tw && m.mem.own && M.near(m.s.E) != null,
        a: {h: '딱 맞는 값에서만<br>양쪽이 가라앉아요', p: ({s}) => `${trim(s.E, 2)} ħω를 찾았어요. 모두 더한 넓이가 1이 되려면 양쪽 끝이 0이어야 해요. 다른 값도 더 찾아보세요. 찾은 곳은 왼쪽에 초록 표시로 남아요.`, show: ['T'], ui: {tune: 1, grip: 1, keep: 1}},
      },
      {
        k: '고른 칸', h: '용수철의 에너지 칸은<br>간격이 모두 같아요', p: '벽 사이에 갇히면 칸이 3배, 5배, 7배로 벌어져요. 용수철의 골짜기는 위로 갈수록 넓어져서, 0.5, 1.5, 2.5 ħω처럼 <b>ħω씩 고르게</b> 올라가요. 숫자는 벽 사이의 첫 칸 에너지의 몇 배인지예요.',
        s: {E: 2.5, k: 4}, show: ['T', 'W', 'V'], lit: ['W', 'V'], fix: 1, ui: {rungs: 1},
      },
      {
        k: '영점', h: '좁혀도 넓혀도 에너지가 들어서<br>0이 될 수 없어요', p: '한가운데로 좁히면 운동량이 크게 퍼져 운동 에너지가 커지고, 넓히면 벽을 올라 위치 에너지가 커져요. 둘이 비긴 곳의 ½ħω가 가장 작은 값이에요. 이것이 <b>영점 에너지</b>예요.',
        s: {E: .5, k: 4}, show: ['T', 'W', 'V'], lit: ['V'], fix: 1, ui: {trade: 1},
      },
      {
        k: '세게', h: '용수철이 4배 세지면<br>한 칸은 2배가 돼요', p: '1.5 N/m에서 6 N/m로 세게 했어요. 칸은 0.84 eV에서 1.69 eV로 넓어지고, 파동 함수는 더 좁은 곳에 모여요. 한 칸은 용수철 상수의 제곱근을 따라가요.',
        s: {E: .5, k: 6}, b: {E: .5, k: 1.5}, act: 'k', show: ['T', 'W', 'V'], lit: ['k', 'W', 'V'], fix: ['E'], ui: {stiff: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (M.near(s.E) != null ? `${trim(s.E, 2)} ħω는 딱 맞아요.<br>0을 ${M.near(s.E)}번 지나요` : `${trim(s.E, 2)} ħω에서는<br>${fate(s.E) > 0 ? '위로' : '아래로'} 터져 나가요`), p: '옅은 초록 선이 맞는 에너지예요. 용수철 상수를 바꾸면 골짜기와 칸이 함께 바뀌어요. <b>E = (n + ½)ħω</b>',
        s: {E: 1.5, k: 4}, b: {E: .5, k: 4}, ui: {tune: 1, grip: 1, all: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '0을 두 번 지나는<br>파동 함수를 만들어 보세요', p: '양쪽 꼬리가 가라앉으면서 가운데에서 0을 두 번 지나야 해요. 에너지를 바꾸고 확인을 누르세요.',
            s: {E: .9, k: 4}, b: {E: .9, k: 4}, show: ['T'], fix: ['k'], ui: {tune: 1, grip: 1, sway: 1}, after: {sway: 0}, btn: '확인',
            ok: ({s}) => M.near(s.E) === 2, yes: '맞았어요.<br>2.5 ħω예요', yp: '0.5에서 시작해 0을 지나는 곳이 하나 늘 때마다 1 ħω씩 커져요. n번 지나면 (n + ½)ħω예요.',
            no: ({s}) => (M.near(s.E) === 0 ? '가라앉기는 해요. 그런데 0을 한 번도 지나지 않아요.' : M.near(s.E) != null ? `가라앉기는 해요. 그런데 0을 ${M.near(s.E)}번 지나요.` : `꼬리가 ${fate(s.E) > 0 ? '위로' : '아래로'} 터졌어요. 에너지를 ${s.E < 2.5 ? '더 키워' : '조금 줄여'} 보세요.`),
          },
          {
            h: '바닥 상태가 0.30 eV이면<br>한 칸 오르는 데 얼마가 들까요?', p: '용수철에 매인 입자의 가장 낮은 에너지가 골짜기 바닥에서 0.30 eV 위에 있어요.',
            s: {E: .5, k: 4}, b: {E: .5, k: 4}, show: [], lit: [], keep: 1, fix: 1, ui: {climb: 1}, after: {climb: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['0.30 eV', '0.60 eV', '0.90 eV'], ok: 1,
            yes: '맞았어요. 0.60 eV예요', yp: '½ħω = 0.30 eV이니 ħω = 0.60 eV예요. 첫 칸 위의 에너지는 0.30 + 0.60 = 0.90 eV예요.',
            why: ['바닥에서 첫 선까지의 높이예요. 그 높이는 한 칸의 절반이에요.', '', '한 칸 올라간 뒤의 에너지예요. 올라가는 데 든 만큼만 세어 보세요.'],
          },
          {
            h: '가장 낮은 칸의 입자는<br>조금씩 왔다 갔다 할까요?', p: '영점 에너지가 있으니 공이 작게 흔들린다고 생각한 그림이에요. 이 생각은 맞을까요?',
            s: {E: .5, k: 4}, b: {E: .5, k: 4}, show: [], lit: [], keep: 1, fix: 1, ui: {stay: 1}, after: {stay: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['작게 왔다 갔다 한다', '확률의 모양이 그대로다', '점점 한가운데로 모인다'], ok: 1,
            yes: '맞았어요.<br>확률의 모양이 그대로예요', yp: '에너지가 정해진 상태에서는 파동 함수의 위상만 돌아요. 제곱한 확률 밀도는 시간이 지나도 변하지 않아요.',
            why: ['공이라면 그래요. 시간이 지날 때 찾을 확률의 모양이 움직이나요?', '', '더 모이면 운동 에너지가 커져요. 에너지를 주지 않으면 그럴 수 없어요.'],
          },
        ],
      },
    ],
    enter(m) { Object.assign(m.mem, {own: 0, t0: 0, found: [], v: null}); },
    touch(m) { m.mem.own = 1; m.mem.v = null; },
    grab(m) { const v = m.mem.v; m.mem.own = 1; m.mem.v = null; if (v != null) m.set({E: clamp(round(v * 20) / 20, .1, 3.7)}, 'E'); },
    tick(m) { const q = m.mem, n = M.near(m.s.E); if (!q.found) q.found = []; q.v = m.ui.sway && !still && !q.own && !m.hold && !m.tw ? round((m.s.E + .2 * sin((m.t - .4) * 1.2) * clamp(m.t - .4, 0, 1)) * 250) / 250 : null; if (m.ui.keep && q.own && n != null && !m.tw && !q.found.includes(n)) { q.found.push(n); m.dirty = true; } },
    knobs(m) { return m.ui.grip ? tune.knobs(m) : []; },
    pull(m, id, x, y) { const f = frame(m); m.mem.own = 1; m.mem.v = null; m.set({E: clamp(round((f.base - y) / (f.base - f.y1) * 6.6 / M.hw(m.s.k) * 20) / 20, .1, 3.7)}, 'E'); },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.cool) return cool(g, w, h, m, ui.cool > 1);
      if (ui.trace) return trace3(g, w, h, m);
      if (ui.rungs) return rungs(g, w, h, m);
      if (ui.trade) return trade(g, w, h, m);
      if (ui.stiff) return stiff(g, w, h, m);
      if (ui.climb) return climb(g, w, h, m, ui.climb > 1);
      if (ui.stay) return stay(g, w, h, m, ui.stay > 1);
      tune(g, w, h, m);
    },
  };

  /* ═════ 2. 큰 수에서 ═════ */
  const Ax = n => M.edge(round(n)), mo = s => M.MOL[round(s.mol)], mU = s => { const q = mo(s); return M.mu(q.ma, q.mb); }, sz = s => M.size(mo(s).v, mU(s)), tens = v => (round(v / 10) * 10).toLocaleString('en-US');
  const ATOM = {C: '#4c5967', O: '#d2453a', N: '#3b62c9', H: '#dfe5ec', Cl: '#3d9a50'}, ASZ = {C: 1, O: .95, N: .97, H: .66, Cl: 1.25};
  const springy = (g, x0, x1, y, amp, c, wd, n = 7) => { const P = [[x0, y], [mix(x0, x1, .08), y]]; for (let i = 0; i < n * 2; i++) P.push([mix(x0, x1, .08 + .84 * (i + .5) / (n * 2)), y + (i % 2 ? amp : -amp)]); P.push([mix(x0, x1, .92), y], [x1, y]); pen.line(g, P, c, wd); };
  /* |ψ|² 그림: 가로는 바닥 상태의 자 a 로 잰 것 */
  const rhoP = (g, m, R, n, o = {}) => {
    const {small} = m, A = M.edge(n), L = o.L || A * 1.18 + 1.5, b = R.y + R.h - (small ? 22 : 38), t = R.y + (small ? 32 : 58), X = v => R.x + R.w / 2 + v * (R.w / 2 - (small ? 8 : 20)) / L, N = 400;
    const D = kept('r' + n, () => { const P = path(x => [x, M.rho(n, x)], -A * 1.18 - 1.5, A * 1.18 + 1.5, N); return {P, c: max(...P.map(p => p[1]))}; }), top = o.peak || D.c, Y = v => b - (b - t) * min(v / top, 1.04), P = D.P.map(([x, y]) => [X(x), Y(y)]);
    if (!o.bare) card(g, R);
    if (!o.empty) {
      pen.area(g, [[P[0][0], b], ...P, [P[N][0], b]], 'rgba(217,100,12,.2)');
      if (o.out) for (const s of [-1, 1]) { const E = path(v => [X(s * v), Y(M.rho(n, v))], A, L, 60); pen.area(g, [[X(s * A), b], ...E, [X(s * L), b]], 'rgba(200,55,45,.5)'); }
      pen.line(g, P, RHO, small ? 2.2 : 3.6);
    }
    if (o.cl) { const q = .985, C1 = path(v => { const x = A * q * sin(v); return [X(x), Y(M.classic(n, x)), M.classic(n, x)]; }, -PI / 2, PI / 2, 240).filter(p => p[2] <= top * 1.04); pen.line(g, C1, KC, small ? 1.8 : 3, [7, 5]); }
    if (o.edge !== 0) for (const s of [-1, 1]) pen.line(g, [[X(s * A), b + 4], [X(s * A), t - (small ? 4 : 8)]], OUT, small ? 1.4 : 2.2, [5, 4]);
    pen.line(g, [[R.x + (small ? 6 : 14), b], [R.x + R.w - (small ? 6 : 14), b]], '#8b97a2', small ? 1.5 : 2);
    return {X, Y, b, t, A, L};
  };
  /* 1. 예상 */
  const where = (g, w, h, m, show) => {
    room(g, w, h, m, '#faf3ec', '#fdfcfb');
    const {small, fs} = m, R = area(m), T = 9;
    if (show) { const t = still ? 7 : m.t % T, n = clamp(round(700 * clamp(t / 6, 0, 1) ** 1.6), 1, 700), Q = rhoP(g, m, R, 0, {edge: 0, L: 3}), al = still ? 1 : clamp((T - t) / .5, 0, 1); g.save(); g.globalAlpha = al; for (let i = 0; i < n; i++) pen.dot(g, Q.X(clamp(F0[i], -2.95, 2.95)), Q.Y(M.rho(0, F0[i]) * (.02 + .95 * LOT[i])), small ? 1.5 : 2.5, 'rgba(217,100,12,.72)'); g.restore(); head(g, m, R, `똑같이 준비한 입자를 ${n}번 찾은 자리`, RHOT); return; }
    card(g, R); head(g, m, R, '용수철에 매인 입자의 가장 낮은 에너지 상태');
    const cx = R.x + R.w / 2, y = R.y + R.h * .5, D = R.w * .3, x0 = R.x + (small ? 10 : 24), r = small ? 11 : 20, z = still ? 1 : floor((m.t % 6.6) / 2.2), sp = ['가', '나', '다'];
    pen.box(g, x0, y - r * 2, small ? 6 : 10, r * 4, 2, '#8fa2b6');
    const tx = still ? cx - D / 2 : cx + [-1, 0, 1][z] * D, q = m.mem; q.x = still || q.x == null ? tx : q.x; q.x += (tx - q.x) * .08;
    springy(g, x0 + (small ? 6 : 10), q.x - r, y, small ? 7 : 13, '#8494a5', small ? 1.8 : 3, 8);
    g.save(); g.globalAlpha = .55; part(g, q.x, y, r, '#d9640c'); g.restore(); pen.text(g, '?', q.x, y, r * 1.1, {halo: 0, c: '#fff', w: 700});
    sp.forEach((s, i) => { const x = cx + (i - 1) * D; pen.line(g, [[x, y + r * 1.5], [x, y + r * 2.1]], GREY, 2); pen.chip(g, s, x, y + r * 2.1 + (small ? 13 : 24), fs, {c: C.ink, W: w}); });
  };
  /* 2. 고전: 같은 시간마다 찍으면 양 끝에 쌓인다 */
  const classicV = (g, w, h, m) => {
    room(g, w, h, m, '#edf2fa', '#fcfcfe');
    const {small, fs} = m, R = area(m), [U, D] = cut(R, .36, m, 1), T = 9, t = still ? 8 : m.t % T, cx = R.x + R.w / 2, A = R.w * .34, x0 = R.x + (small ? 8 : 20), r = small ? 9 : 17, y = U.y + U.h * (small ? .62 : .6), om = 4.4, x = cx + A * sin(om * t - PI / 2);
    card(g, U); pen.box(g, x0, y - r * 1.6, small ? 5 : 9, r * 3.2, 2, '#8fa2b6'); springy(g, x0 + (small ? 5 : 9), x - r, y, small ? 6 : 11, '#8494a5', small ? 1.8 : 3, 8); part(g, x, y, r); head(g, m, U, '용수철에 매달린 공');
    card(g, D); const b = D.y + D.h - (small ? 10 : 20), NB = 20, H = Array(NB).fill(0), dt = .018, N = floor(min(t, 7.14) / dt); for (let i = 0; i < N; i++) H[clamp(floor((sin(om * i * dt - PI / 2) + 1) / 2 * NB), 0, NB - 1)]++;
    const bw = 2 * A / NB, k = (D.h - (small ? 38 : 72)) / 62; H.forEach((v, i) => pen.box(g, cx - A + i * bw + 1, b - v * k, bw - 2, v * k, 2, 'rgba(35,96,196,.62)')); pen.line(g, [[cx - A - 14, b], [cx + A + 14, b]], '#8b97a2', 2);
    head(g, m, D, small ? '머문 시간' : '같은 시간마다 찍은 자리를 쌓으면', KC);
  };
  /* 3. 스며들기 */
  const leak = (g, w, h, m) => {
    room(g, w, h, m, '#faf3ec', '#fdfcfb');
    const {small, fs} = m, R = area(m), T = 9, t = still ? 7 : m.t % T, Q = rhoP(g, m, R, 0, {L: 3, out: 1}), n = clamp(round(1000 * clamp(t / 6, 0, 1) ** 1.8), 1, 1000), al = still ? 1 : clamp((T - t) / .5, 0, 1); let c = 0;
    g.save(); g.globalAlpha = al; for (let i = 0; i < n; i++) { const o = abs(F0[i]) > 1; c += o; pen.dot(g, Q.X(clamp(F0[i], -2.95, 2.95)), Q.Y(M.rho(0, F0[i]) * (.02 + .95 * LOT[i])), small ? 1.5 : 2.4, o ? '#b3261e' : 'rgba(150,110,80,.4)'); } g.restore();
    head(g, m, R, small ? `${n.toLocaleString('en-US')}번 가운데 밖에서 ${c}번` : `${n.toLocaleString('en-US')}번 찾아서 점선 밖에서 나온 것은 ${c}번`, OUT);
    for (const s of [-1, 1]) pen.chip(g, small ? '공은 못 감' : '공은 갈 수 없는 곳', Q.X(s * (small ? 2.05 : 2.1)), Q.Y(.3), small ? 13 : 16, {c: OUT, W: w});
    for (const s of [-1, 1]) say(g, small ? '공의 끝' : '공이 되돌아오는 끝', Q.X(s), Q.b + (small ? 12 : 20), small ? 13 : 14);
  };
  /* 4 · 7. n 을 키우면 */
  const NS = [0, 1, 2, 4, 8, 20];
  const grow = (g, w, h, m) => {
    room(g, w, h, m, '#faf3ec', '#fdfcfb');
    const {small, fs, s, ui} = m, R = area(m), auto = ui.grow && !still && !m.mem.own && !m.hold, t = m.t % 9, n = auto ? NS[min(5, floor(t / .95))] : round(s.n), Q = rhoP(g, m, R, n, {cl: 1, out: ui.free || ui.hunt});
    head(g, m, R, small ? `n = ${n}` : `n = ${n}: 주황은 입자, 파란 점선은 공`, RHOT);
    if (small) say(g, '점선은 공', R.x + R.w - 8, R.y + 13, 13, {al: 'right', c: KC, w: 600});
    /* 되풀이해 오가는 공: 파란 점선의 확률이 나온 까닭 */
    const u = still ? .6 : sin(m.t * 1.7), y = Q.b - (small ? 6 : 10); part(g, Q.X(Q.A * u), y, small ? 5 : 9);
    say(g, small ? '눈금은 칸마다 맞춤' : '가로와 세로 눈금은 칸마다 다시 맞췄어요', R.x + (small ? 8 : 16), R.y + R.h - (small ? 9 : 17), small ? 13 : 14, {al: 'left'});
    if (ui.free) { const a = Q.A * sz(s); say(g, small ? `${num(a, 1)} pm` : `공의 끝 ${num(a, 1)} pm`, Q.X(Q.A) + (small ? 0 : 0), Q.b + (small ? 12 : 20), small ? 13 : 14, {c: OUT}); }
  };
  /* 분자 하나: 길이 늘임 q (-1 ~ 1) */
  const molec = (g, cx, y, q, sc, M1, fat = 2.4) => { const L = sc * 3.3, f = M1.mb / (M1.ma + M1.mb), d = q * sc * .55, x0 = cx - L / 2 - d * f, x1 = cx + L / 2 + d * (1 - f), r0 = sc * ASZ[M1.a], r1 = sc * ASZ[M1.b]; springy(g, x0 + r0 * .8, x1 - r1 * .8, y, sc * .32, '#7c8a99', fat, 5); part(g, x0, y, r0, ATOM[M1.a]); part(g, x1, y, r1, ATOM[M1.b]); pen.text(g, M1.a, x0, y, sc * .8, {halo: 0, c: M1.a === 'H' ? C.ink : '#fff', w: 700}); pen.text(g, M1.b, x1, y, sc * .8, {halo: 0, c: '#fff', w: 700}); };
  /* 5. CO 의 흡수선: 적외선의 파수를 훑으면 한 곳에서 크게 떨고 빛이 준다 */
  const dip = (v, v0) => 1 / (1 + ((v - v0) / 9) ** 2);
  const scan = (g, w, h, m) => {
    room(g, w, h, m, '#f6eef1', '#fdfcfd');
    const {small, fs} = m, R = area(m), [U, D] = cut(R, .42, m, 1), v0 = 2143, t = still ? 3.4 : m.t % 9, v = still ? v0 : key(m.t, [[0, 2000], [.4, 2000], [3, 2143], [6.4, 2143], [8.4, 2280], [8.7, 2280], [9, 2000]]), a = dip(v, v0), y = U.y + U.h * (small ? .62 : .6), sc = small ? 13 : 25, cx = U.x + U.w / 2;
    card(g, U); head(g, m, U, '적외선을 쬔 일산화탄소 분자');
    const wv = (x0, x1, amp, c) => pen.line(g, path(x => [x, y + amp * sin((x - x0) / (small ? 5 : 9) * (v / 2143) - m.t * 7)], x0, x1, 160), c, small ? 2 : 3.2);
    const ps = still ? .6 : m.t; wv(U.x + (small ? 8 : 18), cx - sc * 3.3, small ? 8 : 15, '#b5362c'); wv(cx + sc * 3.3, U.x + U.w - (small ? 8 : 18), (small ? 8 : 15) * (1 - .8 * a), '#b5362c');
    molec(g, cx, y, (.06 + .8 * a) * sin(ps * 7), sc, M.MOL[0], small ? 2 : 3.4);
    card(g, D); const l = D.x + (small ? 14 : 34), r = D.x + D.w - (small ? 14 : 30), b = D.y + D.h - (small ? 22 : 38), tp = D.y + (small ? 32 : 58), X = q => l + (r - l) * (q - 2000) / 280, Y = q => tp + (b - tp) * .84 * dip(q, v0);
    pen.line(g, [[l, b], [r, b]], '#8b97a2', 2); pen.line(g, path(q => [X(q), Y(q)], 2000, 2280, 240), 'rgba(160,58,148,.25)', small ? 2 : 3); pen.line(g, path(q => [X(q), Y(q)], 2000, max(2000.5, v), 240), PSI, small ? 2.6 : 4.2); pen.dot(g, X(v), Y(v), small ? 4 : 7, PSI);
    for (const q of [2000, 2100, 2200]) { pen.line(g, [[X(q), b], [X(q), b + 5]], '#98a3af', 1.4); say(g, q.toLocaleString('en-US') + (q === 2200 && !small ? ' cm⁻¹' : ''), X(q) + (q === 2000 ? (small ? 6 : 8) : 0), b + (small ? 13 : 20), small ? 13 : 14); }
    head(g, m, D, small ? '지나온 빛' : '분자를 지나온 빛의 세기', PSI); if (a > .5) pen.chip(g, '2,143 cm⁻¹', X(v0) + (small ? 14 : 28), mix(tp, b, .62), fs, {al: 'left', c: PSI, W: w});
  };
  /* 6. 세 분자: 떨리는 빠르기의 비는 실제대로 */
  const trio = (g, w, h, m) => {
    room(g, w, h, m, '#f6eef1', '#fdfcfd');
    const {small, s} = m, R = area(m), gap = small ? 5 : 12, H = (R.h - gap * 2) / 3;
    M.MOL.forEach((q, i) => { const S = {x: R.x, y: R.y + i * (H + gap), w: R.w, h: H}, u = M.mu(q.ma, q.mb), k = M.spring(q.v, u), sc = min(H * .3, small ? 15 : 30), y = S.y + H / 2; card(g, S, '#fff'); molec(g, S.x + S.w * (small ? .3 : .3), y, .75 * sin((still ? .5 : m.t) * 5 * q.v / 2143), sc, q, mix(1.4, small ? 4 : 7, k / 1860)); const tx = S.x + S.w * (small ? .55 : .56); say(g, `${q.v.toLocaleString('en-US')} cm⁻¹`, tx, y - (small ? 15 : 15), small ? 13 : 17, {al: 'left', c: PSI, w: 600}); say(g, `약 ${tens(k)} N/m`, tx, y + (small ? 2 : 15), small ? 14 : 20, {al: 'left', c: KC, w: 600}); if (i === 2) fine(g, m, S, small ? '크고 느리게 그림' : '떨림은 크고 느리게 그렸어요. 빠르기의 비는 실제와 같아요'); });
  };
  /* 문제 2: 산소를 무거운 것으로 바꾸기 */
  const heavy = (g, w, h, m, show) => {
    room(g, w, h, m, '#f6eef1', '#fdfcfd');
    const {small, fs} = m, R = area(m), P = cut(R, .5, m, 1), v2 = M.shift(2143, M.mu(12, 15.9949), M.mu(12, 17.9992)), t = still ? .5 : clock(m);
    [[16, 2143], [18, v2]].forEach(([a, v], i) => { const S = P[i], y = S.y + S.h * (small ? .58 : .56), sc = min(S.h * .24, small ? 18 : 34); card(g, S); head(g, m, S, `산소 ${a}`); molec(g, S.x + S.w * (small ? .32 : .34), y, .75 * sin(t * 5 * (show ? v / 2143 : 1)) * (i && !show ? 0 : 1), sc * (i ? 1.04 : 1), {...M.MOL[0], mb: a}, small ? 3 : 5); pen.chip(g, i ? (show ? '약 2,092 cm⁻¹' : '? cm⁻¹') : '2,143 cm⁻¹', S.x + S.w * (small ? .62 : .64), y, fs, {al: 'left', c: PSI, W: w}); if (i) fine(g, m, S, small ? '크고 느리게 그림' : '떨림은 크고 느리게 그렸어요'); });
  };

  const steps2 = {
    k: '큰 수', nick: '큰 수에서', s: {n: 0, mol: 0}, b: {n: 0, mol: 0}, act: 'n', cols: '1fr 1.1fr 1.15fr',
    n: {
      n: {i: 1, at: [0, 0], n: '칸의 번호 n', u: '', d: 0, min: 0, max: 30, step: 1, x0: 0, c: EN, tag: () => ''},
      mol: {i: 1, at: [0, 1], n: '분자', opts: ['CO', 'NO', 'HCl'], c: GREY, tag: () => ''},
      A: {at: [1, 0], n: '공이 되돌아오는 끝', u: 'pm', d: 1, c: RHO, t: RHOT, f: s => Ax(s.n) * sz(s), tag: () => '', lo: () => 0, hi: () => 90, e: s => `√(2×${tint(EN, round(s.n))} + 1) × ${num(sz(s), 1)} pm`},
      W: {at: [1, 1], n: '빛을 흡수하는 곳', u: 'cm⁻¹', d: 0, c: PSI, f: s => mo(s).v, tag: () => '', lo: () => 0, hi: () => 3200, e: () => '적외선으로 잰 값'},
      O: {at: [2, 0], n: '공이 못 가는 곳의 확률', u: '%', d: 1, c: OUT, f: s => M.outside(s.n) * 100, tag: () => '', lo: () => 0, hi: () => 18, e: () => '끝보다 바깥의 넓이를 더한 값'},
      K: {at: [2, 1], n: '용수철 상수', u: 'N/m', c: KC, f: s => M.spring(mo(s).v, mU(s)), fmt: v => `약 ${tens(v)}`, tag: () => '', lo: () => 0, hi: () => 2100, e: s => `환산 질량 ${num(mU(s), 2)} u × ${tint(PSI, 'ω')}²`},
    },
    l: [['n', 'A', '높을수록 멀리'], ['mol', 'A'], ['mol', 'W'], ['A', 'O'], ['W', 'K', '빠를수록 세요']],
    steps: [
      {
        k: '예상', h: '가장 낮은 에너지의 입자는<br>어디에서 가장 자주 나올까요?', p: '용수철에 매인 입자를 똑같이 준비하고 찾는 일을 되풀이해요. 가와 다는 공이라면 되돌아오는 양 끝이고, 나는 한가운데예요.',
        s: {n: 0, mol: 0}, show: [], lit: [], fix: 1, ui: {where: 1}, ask: ['양 끝인 가와 다', '한가운데인 나', '어디나 똑같다'],
        a: {h: '한가운데에서<br>가장 자주 나와요', show: [], ui: {where: 2}, p: ['공이라면 양 끝이 맞아요. 그런데 가장 낮은 칸의 입자는 거꾸로 한가운데에 몰려요.', '맞아요. 공과는 정반대예요. 공은 양 끝에서 더 오래 머물러요.', '똑같지 않아요. 한가운데가 가장 높고 바깥으로 갈수록 줄어요.']},
        go: '공은 어땠을까요?',
      },
      {
        k: '공', h: '공은 양 끝에서<br>가장 오래 머물러요', p: '공은 한가운데를 가장 빠르게 지나고 양 끝에서는 잠깐 멈췄다가 돌아와요. 같은 시간마다 자리를 찍어 쌓으면 양 끝이 높아요.',
        s: {n: 0, mol: 0}, show: [], lit: [], fix: 1, ui: {classic: 1},
      },
      {
        k: '스며들기', h: '공이 못 가는 곳에서도<br>약 16%나 나와요', p: '점선은 같은 에너지의 공이 멈췄다가 되돌아오는 끝이에요. 입자의 파동 함수는 거기서 끊기지 않고 잦아들어서, 1,000번이면 157번쯤 점선 밖에서 나와요.',
        s: {n: 0, mol: 0}, show: ['n', 'A', 'O'], lit: ['A', 'O'], fix: 1, ui: {leak: 1},
      },
      {
        k: '높은 칸', h: '칸이 높아질수록<br>공의 모습을 닮아 가요', p: 'n이 커지면 물결이 촘촘해져요. 촘촘한 물결을 고르게 펴 보면 양 끝이 높은 파란 점선, 곧 공의 확률과 같아져요. 그래서 큰 물체에서는 칸도 물결도 보이지 않아요.',
        s: {n: 20, mol: 0}, show: ['n', 'A', 'O'], lit: ['n', 'O'], ui: {grow: 1},
      },
      {
        k: '흡수선', h: '분자는 한 칸에 꼭 맞는<br>적외선만 골라 흡수해요', p: '두 원자를 잇는 결합은 용수철 같아요. 일산화탄소는 2,143 cm⁻¹에서 빛을 흡수하고 한 칸 올라가요. 분자가 돌면서 갈라지는 줄은 빼고 한 줄로 그렸고, 떨림은 아주 크고 느리게 그렸어요.',
        s: {n: 0, mol: 0}, show: ['n', 'mol', 'A', 'W', 'O'], lit: ['mol', 'W'], fix: 1, ui: {scan: 1},
      },
      {
        k: '세기', h: '떨리는 빠르기와 질량에서<br>용수철 상수가 나와요', p: '흡수한 빛의 진동수가 떨리는 빠르기예요. 거기에 두 원자의 환산 질량을 넣으면 k = μω²이에요. HCl은 가장 빠르게 떨지만 수소가 가벼워서 그럴 뿐, 용수철은 가장 약해요.',
        s: {n: 0, mol: 0}, act: 'mol', lit: ['mol', 'W', 'K'], ui: {trio: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${mo(s).n} 분자가 ${round(s.n)}번 칸이면<br>${num(M.outside(s.n) * 100, 1)}%가 점선 밖이에요`, p: '칸의 번호와 분자를 바꿔 보세요. 실제 분자는 높은 칸으로 갈수록 간격이 조금씩 좁아져요. 여기서는 완전한 용수철로 셈했어요. <b>k = μω²</b>',
        s: {n: 5, mol: 0}, b: {n: 0, mol: 0}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '점선 밖의 확률이 처음으로<br>10% 아래가 되는 칸은?', p: '가장 낮은 칸에서는 약 15.7%였어요. n을 하나씩 올려 보고 확인을 누르세요.',
            s: {n: 0, mol: 0}, b: {n: 0, mol: 0}, show: ['n', 'A', 'O'], fix: ['mol'], ui: {hunt: 1}, btn: '확인',
            ok: ({s}) => round(s.n) === 2, yes: '맞았어요.<br>n = 2에서 9.5%예요', yp: '15.7%, 11.2%, 9.5%로 줄어요. 처음에는 빨리 줄지만 갈수록 더디게 줄고, n이 아주 커야 0에 가까워져요.',
            no: ({s}) => (s.n < 2 ? `아직 ${num(M.outside(s.n) * 100, 1)}%예요. 칸을 더 올려 보세요.` : `${num(M.outside(s.n) * 100, 1)}%이니 10% 아래예요. 그런데 더 낮은 칸에서도 그럴까요?`),
          },
          {
            h: '산소 16을 산소 18로 바꾸면<br>흡수선은 어디로 갈까요?', p: '중성자만 둘 늘어서 결합의 용수철 상수는 그대로예요. 탄소 12와 묶은 환산 질량은 6.86 u에서 7.20 u로 커져요.',
            s: {n: 0, mol: 0}, b: {n: 0, mol: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {heavy: 1}, after: {heavy: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['약 2,092 cm⁻¹', '2,143 cm⁻¹ 그대로', '약 2,196 cm⁻¹'], ok: 0,
            yes: '맞았어요.<br>약 2,092 cm⁻¹예요', yp: 'ω = √(k/μ)이니 2,143 × √(6.86 ÷ 7.20) = 2,092예요. 무거울수록 느리게 떨어요. 이렇게 흡수선의 자리로 동위 원소를 가려내요.',
            why: ['', '용수철은 그대로지만 매달린 질량이 달라졌어요.', '질량의 비를 거꾸로 곱한 값이에요. 무거워지면 더 빠르게 떨까요?'],
          },
        ],
      },
    ],
    enter(m) { Object.assign(m.mem, {own: 0, t0: 0, x: null}); },
    touch(m) { m.mem.own = 1; },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.where) return where(g, w, h, m, ui.where > 1);
      if (ui.classic) return classicV(g, w, h, m);
      if (ui.leak) return leak(g, w, h, m);
      if (ui.scan) return scan(g, w, h, m);
      if (ui.trio) return trio(g, w, h, m);
      if (ui.heavy) return heavy(g, w, h, m, ui.heavy > 1);
      grow(g, w, h, m);
    },
  };
  Flow.add('X53-04', {parts: [steps1, steps2]});
})();
