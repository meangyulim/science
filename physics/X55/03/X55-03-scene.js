/* X55-03 변분 원리: 고른 모양의 폭을 바꿔 평균 에너지(운동 + 위치)를 가장 낮추고(어떤 모양도 진짜 값 아래로 못 간다),
   헬륨에서 전자끼리 가려 작아 보이는 핵의 전하를 찾는다. 계산은 X55-03-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X55_03;
  const {min, max, abs, round, floor, sqrt, PI, sin, cos, exp, hypot} = Math, TAU = PI * 2;
  const PSI = C.plum, KC = C.blue, UC = '#64707c', EN = C.green, RC = C.orange, RCT = C.orangeT, BAD = C.red, BOWL = '#5f7690', INK = C.ink;

  /* 되풀이하는 움직임: [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    const k = clamp((u - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1);
    return mix(K[i][1], K[i + 1][1], k * k * (3 - 2 * k));
  };
  const clock = m => max(0, m.t - (m.mem.t0 || 0));
  const bank = new Map(), kept = (k, f) => { if (!bank.has(k)) { if (bank.size > 900) bank.clear(); bank.set(k, f()); } return bank.get(k); };
  const LOT = (a, b, n) => Array.from({length: n}, (_, i) => { const v = sin(i * a + b) * 43758.5453; return v - floor(v); });

  /* ── 바탕과 도구 ── */
  const room = (g, w, h, m, a = '#eff1f8', b = '#fcfcfe') => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, a, b);
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(253,253,254,1)'); s.addColorStop(1, 'rgba(253,253,254,0)'); g.fillStyle = '#fdfdfe'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const area = m => { const {A, w, h, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 26), y0 = A.y0 + (small ? 0 : 8), y1 = h - (small ? 6 : 16); return {x: x0, y: y0, w: x1 - x0, h: y1 - y0}; };
  const cut = (R, k, m) => { const gap = m.small ? 6 : 14, a = (R.w - gap) * k; return [{...R, w: a}, {...R, x: R.x + a + gap, w: R.w - a - gap}]; };
  const card = (g, R, c = '#fff') => { g.save(); g.shadowColor = 'rgba(40,50,90,.15)'; g.shadowBlur = 11; g.shadowOffsetY = 2; pen.box(g, R.x, R.y, R.w, R.h, 12, c); g.restore(); };
  const inside = (g, R, f) => { g.save(); g.beginPath(); g.roundRect(R.x, R.y, R.w, R.h, 12); g.clip(); f(); g.restore(); };
  const say = (g, t, x, y, px, o = {}) => pen.text(g, t, x, y, px, {halo: 0, c: C.soft, ...o});
  const path = (f, a, b, n = 160) => Array.from({length: n + 1}, (_, i) => f(mix(a, b, i / n)));
  const head = (g, m, R, t, c = INK) => say(g, t, R.x + (m.small ? 8 : 16), R.y + (m.small ? 13 : 23), m.small ? 13 : 16, {al: 'left', c, w: 600});
  const tail = (g, m, R, t, c = C.soft) => say(g, t, R.x + R.w - (m.small ? 8 : 16), R.y + (m.small ? 13 : 23), m.small ? 13 : 16, {al: 'right', c, w: 600});
  const fine = (g, m, R, t, c) => say(g, t, R.x + (m.small ? 8 : 16), R.y + R.h - (m.small ? 10 : 15), m.small ? 13 : 14, {al: 'left', c: c || C.soft});
  const part = (g, x, y, r, c = '#2f6fd0') => pen.ball(g, x, y, r, c);
  const ev = (v, d = 2) => `${num(v, d)} eV`;

  /* ═════ 1. 모양 맞추기 ═════ */
  const POT = ['용수철', '상자', '비탈'], SPAN = [[-1.08, 1.08], [-.72, .72], [-.24, 1.9]];
  /* 골짜기 카드. 가로는 nm, 세로는 eV. 상자와 비탈의 벽은 끝없이 높다고 본다 */
  const well = (g, m, R, pot, o = {}) => {
    const {small} = m, top = o.top ?? 2.2, base = R.y + R.h - (small ? 22 : 38), y1 = R.y + (o.pad ?? (small ? 28 : 52)), [a, b] = SPAN[pot], X = v => R.x + R.w * (v - a) / (b - a), Y = e => base - (base - y1) * e / top;
    card(g, R, o.c);
    const V = {...R, y: R.y + (small ? 23 : 42), h: R.h - (small ? 23 : 42)};
    inside(g, V, () => {
      const s = g.createLinearGradient(0, R.y, 0, base); s.addColorStop(0, 'rgba(150,172,200,.5)'); s.addColorStop(1, 'rgba(182,198,218,.3)');
      const P = pot === 0 ? path(x => [X(x), Y(M.V(0, x))], a, b, 120) : pot === 1 ? [[X(-.5), V.y - 20], [X(-.5), base], [X(.5), base], [X(.5), V.y - 20]] : [[X(0), V.y - 20], [X(0), base], [X(b), Y(b)]];
      pen.area(g, [[R.x - 20, pot === 0 ? P[0][1] : V.y - 20], ...P, [R.x + R.w + 20, P[P.length - 1][1]], [R.x + R.w + 20, R.y + R.h + 20], [R.x - 20, R.y + R.h + 20]], s);
      pen.line(g, P, BOWL, small ? 2 : 3.2);
    });
    return {X, Y, base, R, V, top, a, b, pot};
  };
  const axis = (g, m, B) => { for (const v of B.pot === 2 ? [0, .5, 1, 1.5] : B.pot === 1 ? [-.5, 0, .5] : [-.5, 0, .5]) { pen.line(g, [[B.X(v), B.base + 2], [B.X(v), B.base + (m.small ? 6 : 9)]], '#98a3af', 1.4); say(g, trim(v, 1).replace('-', '−') + (v === .5 ? ' nm' : ''), B.X(v), B.base + (m.small ? 14 : 22), m.small ? 13 : 14); } };
  /* 고른 모양: 확률의 넓이가 늘 1 이 되게 높이를 맞춘다 */
  const crest = [2.4, 2.4, 2.9];
  const trial = (g, m, B, sh, w, o = {}) => {
    const {small} = m, q = M.shape(B.pot, sh, w), k = (o.h ?? .8) * (B.base - B.V.y) / crest[B.pot], n = 1 / sqrt(M.area(B.pot, sh, w)), y0 = o.y0 ?? B.base, a = max(B.a, q.a), b = min(B.b, q.b);
    let P = path(x => [B.X(x), y0 - k * n * q.f(x)], a, b, 200); if (sh) P = [[B.X(a), y0 - k * n * q.f(a)], [B.X(q.mid), y0 - k * n], [B.X(b), y0 - k * n * q.f(b)]];
    inside(g, B.V, () => { if (o.fill !== 0) pen.area(g, [[P[0][0], y0], ...P, [P[P.length - 1][0], y0]], o.fill || 'rgba(160,58,148,.16)'); pen.line(g, P, o.c || PSI, (small ? 2.6 : 4.2) * (o.wd || 1), o.dash); });
  };
  const truth = (g, m, B, o = {}) => { const k = (o.h ?? .8) * (B.base - B.V.y) / crest[B.pot]; inside(g, B.V, () => pen.line(g, path(x => [B.X(x), B.base - k * M.real(B.pot, x)], B.pot ? (B.pot === 1 ? -.5 : 0) : B.a, B.pot === 1 ? .5 : B.b, 200), INK, m.small ? 1.6 : 2.4, [6, 5])); };
  const level = (g, m, B, e, c, wd = 1, dash) => { if (e > B.top * 1.2) return; const a = B.pot === 1 ? -.5 : B.pot === 2 ? 0 : B.a, b = B.pot === 1 ? .5 : B.b; pen.line(g, [[B.X(a), B.Y(e)], [B.X(b), B.Y(e)]], c, (m.small ? 2 : 3.2) * wd, dash); };

  /* 폭에 따른 에너지 그래프 */
  const HI = [1.6, 1.6, 2.4], frame = (m, R, pot) => { const {small} = m, l = R.x + (small ? 12 : 26), r = R.x + R.w - (small ? 12 : 26), b = R.y + R.h - (small ? 22 : 40), t = R.y + (small ? 28 : 54); return {l, r, b, t, X: w => l + (r - l) * (w - .1) / .7, Y: e => b - (b - t) * e / HI[pot], R}; };
  const slope = (g, m, R, pot, sh, w, o = {}) => {
    const {small} = m, V = frame(m, R, pot), q = M.mean(pot, sh, w), box = {x: V.l - 2, y: V.t - 4, w: V.r - V.l + 4, h: V.b - V.t + 8};
    card(g, R);
    pen.line(g, [[V.l, V.t - 4], [V.l, V.b], [V.r, V.b]], '#8b97a2', 1.8);
    for (const v of [.2, .4, .6]) { pen.line(g, [[V.X(v), V.b], [V.X(v), V.b + 5]], '#98a3af', 1.4); say(g, trim(v, 1), V.X(v), V.b + (small ? 13 : 21), small ? 13 : 14); }
    say(g, small ? '폭' : '폭 (nm)', V.r, V.b + (small ? 13 : 21), small ? 13 : 14, {al: 'right'});
    inside(g, box, () => {
      if (o.true) pen.line(g, [[V.l, V.Y(M.TRUE[pot])], [V.r, V.Y(M.TRUE[pot])]], INK, small ? 1.6 : 2.2, [6, 5]);
      const cur = (f, c, wd, dash) => pen.line(g, path(v => [V.X(v), V.Y(min(f(v), HI[pot] * 2))], .1, .8, 200), c, wd, dash);
      if (o.parts !== 0) { cur(v => M.mean(pot, sh, v).K, KC, small ? 1.7 : 2.6); cur(v => M.mean(pot, sh, v).U, UC, small ? 1.7 : 2.6); }
      if (o.also != null) cur(v => M.mean(pot, o.also, v).E, 'rgba(31,127,76,.35)', small ? 2 : 3.4);
      if (o.sum !== 0) cur(v => M.mean(pot, sh, v).E, EN, small ? 2.6 : 4.2);
      for (const v of o.seen || []) pen.dot(g, V.X(v), V.Y(M.mean(pot, sh, v).E), small ? 2.4 : 4, 'rgba(31,127,76,.45)');
      if (o.dots !== 0) { pen.line(g, [[V.X(w), V.b], [V.X(w), V.Y(min(q.E, HI[pot] * 1.2))]], 'rgba(90,100,115,.45)', 1.5, [4, 4]); if (o.parts !== 0) { pen.dot(g, V.X(w), V.Y(q.K), small ? 3.2 : 5.4, KC); pen.dot(g, V.X(w), V.Y(q.U), small ? 3.2 : 5.4, UC); } }
    });
    if (!o.grip && q.E < HI[pot]) pen.dot(g, V.X(w), V.Y(q.E), small ? 5 : 8, EN);
    const px = small ? 13 : 16; let x = R.x + R.w - (small ? 8 : 16);
    for (const [t, c] of o.parts === 0 ? [] : [['합', EN], ['위치', UC], ['운동', KC]]) { say(g, t, x, R.y + (small ? 13 : 23), px, {al: 'right', c, w: 600}); x -= pen.wide(g, t, px) + (small ? 6 : 14); }
    return V;
  };

  /* 1. 예상: 이 모양 저 모양을 넣어 본다 */
  const PICK = [[0, .16], [0, .5], [1, .4], [1, .29], [0, M.A0]];
  const guess = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), T = 1.6, t = show ? clock(m) : m.t, i = still ? (show ? 4 : 0) : show ? floor((t % 11) / T) : floor(t / T) % 5, j = min(4, i), u = still ? 1 : clamp(((show ? t % 11 : t) % T) / .5, 0, 1), [L, Q] = cut(R, show ? .6 : .62, m), B = well(g, m, L, 0);
    const [s0, w0] = PICK[(j + 4) % 5], [s1, w1] = PICK[j], past = i > 4;
    if (u < 1 && !past && (show ? i > 0 : t > T)) { g.save(); g.globalAlpha = 1 - u; trial(g, m, B, s0, w0); g.restore(); g.save(); g.globalAlpha = u; trial(g, m, B, s1, w1); g.restore(); } else trial(g, m, B, s1, w1);
    head(g, m, L, small ? '골짜기에 넣어 본 모양' : '용수철 골짜기에 넣어 본 그럴듯한 모양', PSI); axis(g, m, B);
    card(g, Q); const y0 = Q.y + Q.h - (small ? 30 : 56), y1 = Q.y + (small ? 32 : 62), Y = e => y0 - (y0 - y1) * (e - .4) / .56, cx = Q.x + Q.w * .5;
    head(g, m, Q, '평균 에너지', EN); pen.line(g, [[cx, show ? Y(.5) : y0], [cx, y1 - (small ? 4 : 8)]], '#b4bec8', small ? 3 : 5);
    if (!show) { const y = (y0 + y1) / 2 + (still ? 0 : (y0 - y1) * .32 * sin(m.t * 1.1)); pen.chip(g, '?', cx, y, fs * 1.2, {W: w, c: EN}); return; }
    pen.line(g, [[Q.x + (small ? 8 : 20), Y(.5)], [Q.x + Q.w - (small ? 8 : 20), Y(.5)]], INK, small ? 2 : 3, [7, 5]);
    say(g, small ? '진짜 0.50 eV' : '진짜 바닥 에너지 0.50 eV', cx, Y(.5) + (small ? 15 : 24), small ? 13 : 16, {c: INK, w: 600});
    for (let k = 0; k <= j; k++) { const e = M.mean(0, ...PICK[k]).E, a = k === j && !past ? u : 1; g.save(); g.globalAlpha = a; pen.dot(g, cx, Y(e), (small ? 5 : 8) * (k === j ? 1.15 : .9), EN); if (k < 4) say(g, num(e, 2), cx + (small ? 10 : 18), Y(e), small ? 13 : 16, {al: 'left', c: EN, w: 600}); g.restore(); }
  };
  /* 2. 좁히면 기울기가 가팔라진다: 기울기의 제곱의 넓이가 운동 에너지 */
  const narrow = (g, w, h, m) => {
    room(g, w, h, m);
    const {small} = m, R = area(m), v = still ? .18 : key(m.t, [[0, .5], [.7, .5], [3.4, .18], [6.6, .18], [8, .5]]), [L, Q] = cut(R, .5, m), B = well(g, m, L, 0), q = M.shape(0, 0, v), n = M.area(0, 0, v);
    trial(g, m, B, 0, v);
    const k = .8 * (B.base - B.V.y) / crest[0] / sqrt(n), sx = (B.X(1) - B.X(0)); for (const s of [-1, 1]) { const x = s * v, d = q.d(x) * k, f = B.base - k * q.f(x), L0 = (small ? 20 : 44) / hypot(1, d / sx); pen.line(g, [[B.X(x) - L0, f + d / sx * L0], [B.X(x) + L0, f - d / sx * L0]], KC, small ? 2.6 : 4.4); }
    head(g, m, L, `폭 ${num(v, 2)} nm`, PSI); axis(g, m, B);
    card(g, Q); const b = Q.y + Q.h - (small ? 22 : 38), t = Q.y + (small ? 32 : 60), X = x => Q.x + Q.w * (x + 1.08) / 2.16, f = x => M.H / 2 * q.d(x) ** 2 / n, top = 1.36, P = path(x => [X(x), b - (b - t) * f(x) / top], -1, 1, 240);
    pen.area(g, [[X(-1), b], ...P, [X(1), b]], 'rgba(35,96,196,.28)'); pen.line(g, P, KC, small ? 2.2 : 3.6); pen.line(g, [[X(-1), b], [X(1), b]], '#8b97a2', 1.8);
    head(g, m, Q, small ? `넓이 ${ev(v ? M.mean(0, 0, v).K : 0)}` : `칠한 넓이 = 운동 에너지 ${ev(M.mean(0, 0, v).K)}`, KC); fine(g, m, Q, small ? '기울기² × ħ²/2m' : '높이는 기울기를 제곱해 ħ²/2m을 곱한 값');
  };
  /* 3. 넓히면 벽을 높이 오른다 */
  const GA = (() => { const a = LOT(12.9898, 4.1, 90), b = LOT(78.233, 1.7, 90), r = a.map((v, i) => sqrt(-2 * Math.log(max(v, 1e-4))) * cos(TAU * b[i])), c = r.reduce((s, v) => s + v, 0) / 90, d = sqrt(r.reduce((s, v) => s + (v - c) ** 2, 0) / 90); return r.map(v => (v - c) / d); })();
  const widen = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), v = still ? .6 : key(m.t, [[0, .2], [.7, .2], [3.4, .6], [6.6, .6], [8, .2]]), B = well(g, m, R, 0, {top: 3}), U = M.mean(0, 0, v).U, r = small ? 3.4 : 6.5;
    inside(g, B.V, () => { trial(g, m, B, 0, v, {h: .5}); for (const z of GA) { const x = z * v / sqrt(2); part(g, B.X(x), B.Y(M.V(0, x)) - r, r); } });
    pen.line(g, [[B.X(-1), B.Y(U)], [B.X(1), B.Y(U)]], UC, small ? 2 : 3.2, [7, 5]);
    head(g, m, R, small ? '찾은 자리마다 벽의 높이' : '찾은 자리 90곳을 그 자리의 벽 높이에 놓았어요', '#2459a8'); tail(g, m, R, small ? `평균 ${ev(U)}` : `평균 높이 = 위치 에너지 ${ev(U)}`, UC); axis(g, m, B);
  };
  /* 4 · 8 · 문제 1. 폭 맞추기 */
  const panes = m => cut(area(m), m.small ? .47 : .5, m);
  const tune = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, s, ui, fs} = m, pot = round(s.pot), sh = round(s.sh || 0), [L, Q] = panes(m), v = m.mem.v ?? s.w, B = well(g, m, L, pot), E = M.mean(pot, sh, v).E;
    trial(g, m, B, sh, v); if (ui.true) truth(g, m, B); inside(g, B.V, () => { level(g, m, B, E, EN); if (ui.true) level(g, m, B, M.TRUE[pot], INK, .7, [6, 5]); if (ui.swap) { const u = still ? 24 : 12 + m.t / .36, r = small ? 4.6 : 9.5; for (let j = max(0, floor(u) - 13); j <= floor(u); j++) { const x = spot(pot, sh, v, j), a = still ? 1 : clamp(min((u - j) / .3, (14 - u + j) / 3), 0, 1); g.save(); g.globalAlpha = a; part(g, B.X(x), B.Y(M.V(pot, x)) - r, r); g.restore(); } } });
    head(g, m, L, small || ui.swap ? `평균 ${ev(E)}` : `초록 선이 평균 에너지 ${ev(E)}`, EN); axis(g, m, B);
    const V = slope(g, m, Q, pot, sh, v, {true: ui.true, grip: 1, sum: ui.hunt ? 0 : 1, parts: ui.hunt ? 0 : 1, seen: ui.hunt ? m.mem.seen : null});
    if (ui.hunt) { head(g, m, Q, small ? '지나온 점이 남아요' : '지나온 폭의 에너지가 점으로 남아요'); } else if (ui.true) head(g, m, Q, small ? '점선은 진짜' : `점선은 진짜 값 ${ev(M.TRUE[pot])}`); else if (!small) head(g, m, Q, '폭을 바꾸면');
    for (const k of tune.knobs(m)) if (k.id === 'w') pen.knob(g, k.x, k.y, EN, 'x', m.hot === k.id || m.hold === k.id, small ? 10 : 14); else { g.save(); pen.chip(g, k.t, k.x + k.w / 2, k.y + k.h / 2, k.px, {c: PSI, bg: m.hot === 'sh' ? '#f6e9f5' : '#fff'}); g.restore(); }
  };
  /* 고른 모양에서 전자를 찾은 자리를 확률대로 뽑는다 */
  const DICE = LOT(12.9898, 2.7, 400), spot = (pot, sh, w, i) => { const C0 = kept(`c${pot}|${sh}|${w.toFixed(3)}`, () => { const q = M.shape(pot, sh, w), N = 300, a = q.a, d = (q.b - q.a) / N, S = [0]; for (let j = 0; j < N; j++) S.push(S[j] + q.f(a + (j + .5) * d) ** 2); return {a, d, S}; }), u = DICE[i % 400] * C0.S[300]; let a = 0, b = 300; while (b - a > 1) { const c = (a + b) >> 1; if (C0.S[c] <= u) a = c; else b = c; } return C0.a + (a + (u - C0.S[a]) / (C0.S[b] - C0.S[a] || 1)) * C0.d; };
  tune.knobs = m => {
    const [L, Q] = panes(m), pot = round(m.s.pot), V = frame(m, Q, pot), v = m.mem.v ?? m.s.w, e = M.mean(pot, round(m.s.sh || 0), v).E, K = [{id: 'w', x: V.X(v), y: max(V.t, V.Y(e)), r: 34}];
    if (m.ui.swap) { const px = m.small ? 13 : 15, sh = round(m.s.sh || 0), t = m.small ? (sh ? '종 모양' : '세모로') : sh ? '종 모양으로 바꾸기' : '세모로 바꾸기', wd = px * (m.small ? 4.4 : 9.4), hh = px * 2; K.unshift({id: 'sh', x: L.x + L.w - wd - (m.small ? 2 : 6), y: L.y + (m.small ? 13 : 22) - hh / 2, w: wd, h: hh, px, t}); }
    return K;
  };
  /* 5. 까닭: 어떤 모양이든 진짜 상태들의 섞임 */
  const why = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), v = still ? .55 : key(m.t, [[0, .55], [2.2, .55], [4, M.A0], [5.4, M.A0], [7, .16], [8, .16], [9, .55]]), E = M.mean(0, 0, v).E, z = v / M.A0, sg = z > 1 ? 1 : -1;
    card(g, R); const b = R.y + R.h - (small ? 20 : 40), t = R.y + (small ? 50 : 96), Y = e => b - (b - t) * (e - .5) / 4, lx = R.x + R.w * (small ? .235 : .24), sx = R.w * (small ? .2 : .2) / 1.05, x0 = R.x + R.w * (small ? .6 : .59), bw = R.w * (small ? .25 : .29);
    for (const n of [0, 2, 4]) {
      const c = M.shareBell(n, v), y = Y(n + .5), a = (small ? 26 : 56) * sqrt(c) * (n % 4 === 2 && sg < 0 ? -1 : 1) * (1), P = path(x => [lx + x * sx, y - a * M.phi(n, x / M.A0) / .75], -1.05, 1.05, 160);
      pen.line(g, [[P[0][0], y], [P[160][0], y]], 'rgba(95,118,144,.45)', small ? 1.4 : 2); pen.area(g, [[P[0][0], y], ...P, [P[160][0], y]], 'rgba(160,58,148,.15)'); pen.line(g, P, PSI, small ? 2 : 3.2);
      const H = small ? 13 : 26; pen.box(g, x0, y - H / 2, bw, H, 3, 'rgba(160,58,148,.1)'); pen.box(g, x0, y - H / 2, max(1, bw * c), H, 3, n ? 'rgba(160,58,148,.55)' : PSI); say(g, `${round(c * 100)}%`, x0 + bw + (small ? 6 : 12), y, small ? 13 : 17, {al: 'left', c: PSI, w: 600});
      say(g, trim(n + .5, 1) + (small ? '' : ' eV'), x0 - (small ? 6 : 10), y, small ? 13 : 15, {al: 'right'});
    }
    const y = Y(E); pen.area(g, [[x0 - (small ? 32 : 76), y - 0], [x0 - (small ? 42 : 94), y - (small ? 5 : 9)], [x0 - (small ? 42 : 94), y + (small ? 5 : 9)]], EN); 
    head(g, m, R, small ? '모양 = 진짜 상태들의 섞임' : `폭 ${num(v, 2)} nm인 종 모양 = 진짜 상태들을 섞은 것`, PSI); tail(g, m, R, small ? `평균 ${ev(E)}` : `▶ 평균 ${ev(E)}`, EN);
    say(g, small ? '섞인 몫' : '섞인 몫 (더 높은 상태는 생략)', x0, R.y + (small ? 30 : 56), small ? 13 : 15, {al: 'left'});
  };
  /* 6. 세모 */
  const tri = (g, w, h, m) => {
    room(g, w, h, m);
    const {small} = m, [L, Q] = panes(m), v = still || m.mem.own ? m.s.w : key(m.t, [[0, .6], [.6, .6], [2.6, .18], [4.2, .29], [8, .29], [9, .6]]), B = well(g, m, L, 0), E = M.mean(0, 1, v).E;
    truth(g, m, B); trial(g, m, B, 1, v); inside(g, B.V, () => level(g, m, B, E, EN)); axis(g, m, B); head(g, m, L, small ? '점선은 진짜 모양' : '세모로 어림, 점선은 진짜 모양', PSI);
    slope(g, m, Q, 0, 1, v, {true: 1, also: 0, parts: 0}); head(g, m, Q, small ? `세모 ${num(E, 3)} eV` : `세모의 평균 에너지 ${num(E, 3)} eV`, EN); if (!small) tail(g, m, Q, '옅은 선은 종 모양');
  };
  /* 7. 상자와 비탈 */
  const others = (g, w, h, m) => {
    room(g, w, h, m);
    const {small} = m, R = area(m), P = cut(R, .5, m), z = still ? 1 : key(m.t, [[0, 0], [.6, 0], [3, 1], [7.6, 1], [8.6, 0]]);
    [1, 2].forEach((p, i) => { const v = mix(.17, M.BEST[p][0].w, z), e = M.mean(p, 0, v).E, B = well(g, m, P[i], p, {top: 2}); trial(g, m, B, 0, v); truth(g, m, B); inside(g, B.V, () => { level(g, m, B, e, EN); level(g, m, B, M.TRUE[p], INK, .7, [6, 5]); }); axis(g, m, B); const d = (e / M.TRUE[p] - 1) * 100; head(g, m, P[i], small ? `${POT[p]} ${num(e, 3)} eV` : `${POT[p]}: 평균 ${num(e, 3)} eV`, EN); if (!small) tail(g, m, P[i], `진짜보다 ${d < .01 ? '0.001' : num(d, d < 1 ? 2 : 0)}% 높음`); });
  };
  /* 문제 2: 두 막대 */
  const bars = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), [L, Q] = cut(R, .46, m), z2 = show ? (still ? 1.5 : key(clock(m), [[0, 1], [.6, 1], [2.6, 1.5], [7, 1.5], [8, 1]])) : 1, K = .9 / z2, U = .4 * z2, v = (show ? .2 * sqrt(z2) : .2) * 1.15, B = well(g, m, L, 0);
    if (show || still) trial(g, m, B, 0, v); else { trial(g, m, B, 0, v); }
    head(g, m, L, show ? '폭을 넓혀 비기게 해요' : '폭이 하나 정해진 모양', PSI); axis(g, m, B);
    card(g, Q); const b = Q.y + Q.h - (small ? 22 : 40), t = Q.y + (small ? 36 : 70), Y = e => b - (b - t) * e / 1.4, bw = Q.w * .2, on = show || still ? 1 : key(m.t, [[0, .25], [1.6, 1], [6, 1], [7, .25]]);
    pen.line(g, [[Q.x + 10, b], [Q.x + Q.w - 10, b]], '#8b97a2', 1.8);
    [[K, KC, '운동'], [U, UC, '위치']].forEach(([e, c, n], i) => { const x = Q.x + Q.w * (.1 + i * .28); pen.box(g, x, mix(b, Y(e), on), bw, (b - Y(e)) * on, 3, c); if (on > .95) say(g, num(e, 2), x + bw / 2, Y(e) - (small ? 9 : 14), small ? 13 : 17, {c, w: 600}); say(g, n, x + bw / 2, b + (small ? 12 : 20), small ? 13 : 15); });
    const x = Q.x + Q.w * .7; pen.box(g, x, mix(b, Y(U), on), bw, (b - Y(U)) * on, 3, UC); pen.box(g, x, mix(b, Y(K + U), on), bw, (b - Y(K)) * on, 3, KC); if (on > .95) say(g, num(K + U, 2), x + bw / 2, Y(K + U) - (small ? 9 : 14), small ? 13 : 17, {c: EN, w: 600}); say(g, '합', x + bw / 2, b + (small ? 12 : 20), small ? 13 : 15, {c: EN, w: 600});
    head(g, m, Q, small ? '용수철에서 (eV)' : '용수철에 매인 입자의 에너지 (eV)');
  };
  /* 문제 3: 0.55 eV 가 나왔을 때 진짜 값이 있을 곳 */
  const where = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m); card(g, R);
    const cx = R.x + R.w * .46, y0 = R.y + R.h - (small ? 16 : 34), y1 = R.y + (small ? 34 : 66), Y = e => y0 - (y0 - y1) * (e - .3) / .5, t = clock(m), u = show ? (still ? 1 : clamp(t / 1.2, 0, 1)) : 0;
    if (show) { pen.box(g, cx - (small ? 50 : 110), mix(Y(.55), Y(.3), u * 0), small ? 100 : 220, (Y(.3) - Y(.55)) * u, 4, 'rgba(31,127,76,.2)'); }
    pen.line(g, [[cx, y0], [cx, y1]], '#b4bec8', small ? 4 : 7); pen.line(g, [[cx - (small ? 60 : 130), Y(.55)], [cx + (small ? 60 : 130), Y(.55)]], EN, small ? 3 : 5);
    say(g, small ? '평균 0.55 eV' : '고른 모양의 평균 0.55 eV', cx + (small ? 68 : 146), Y(.55), small ? 13 : 18, {al: 'left', c: EN, w: 600});
    const s = still ? .2 : sin(m.t * 1.2), e = show ? .44 + .09 * (still ? 0 : sin(t * 1.1 - .5)) : .55 + .19 * s; pen.chip(g, '진짜?', cx, Y(e) + (!show && abs(Y(e) - Y(.55)) < 0 ? 0 : 0), fs, {c: INK, W: w});
    head(g, m, R, show ? '진짜 값은 이 선이거나 그 아래' : '진짜 바닥 에너지는 어디에 있을까요?');
  };

  const mw = s => M.mean(round(s.pot), round(s.sh || 0), s.w);
  const steps1 = {
    k: '맞추기', nick: '모양 맞추기', s: {w: .28, pot: 0, sh: 0}, b: {w: .28, pot: 0, sh: 0}, act: 'w', cols: '1fr 1.1fr 1.1fr',
    n: {
      w: {i: 1, at: [0, 0], n: '고른 모양의 폭', u: 'nm', d: 2, min: .1, max: .8, step: .01, x0: .1, c: PSI, tag: () => ''},
      pot: {i: 1, at: [0, 1], n: '골짜기', opts: POT, c: BOWL, tag: () => ''},
      K: {at: [1, 0], n: '운동 에너지', u: 'eV', d: 2, c: KC, f: s => mw(s).K, tag: () => '', lo: () => 0, hi: () => 2.4, e: () => '기울기를 제곱한 평균 × ħ²/2m'},
      U: {at: [1, 1], n: '위치 에너지', u: 'eV', d: 2, c: UC, f: s => mw(s).U, tag: () => '', lo: () => 0, hi: () => 2.4, e: s => (round(s.pot) === 1 ? '상자 바닥은 0이에요' : '자리마다 벽 높이 × 확률')},
      E: {at: [2, .5], n: '평균 에너지', u: 'eV', d: 2, c: EN, f: s => mw(s).E, tag: () => '', lo: () => 0, hi: () => 3, e: s => `${tint(KC, num(mw(s).K, 2))} + ${tint(UC, num(mw(s).U, 2))}`},
    },
    l: [['w', 'K', '좁으면 커져요'], ['w', 'U'], ['pot', 'U'], ['K', 'E'], ['U', 'E']],
    steps: [
      {
        k: '예상', h: '답을 모른 채 모양을 골라 넣으면<br>평균 에너지는 어떻게 나올까요?', p: '골짜기 속 전자의 진짜 바닥 상태를 모른다고 해요. 그럴듯한 모양을 아무거나 골라 평균 에너지를 셈해요. 진짜 바닥 에너지보다 낮게 나올 수도 있을까요?',
        s: {w: .28, pot: 0, sh: 0}, show: [], lit: [], fix: 1, ui: {guess: 1}, ask: ['낮을 때도 높을 때도 있다', '절대 더 낮아지지 않는다', '늘 진짜 값과 같다'], then: m => { m.mem.t0 = m.t; },
        a: {h: '어떤 모양을 넣어도<br>진짜 값 아래로는 안 내려가요', show: [], ui: {guess: 2}, p: ['모양을 다섯 번 바꿔 셈했어요. 모두 진짜 값 0.50 eV보다 높거나 딱 같아요.', '맞아요. 모양을 다섯 번 바꿔 셈해도 0.50 eV에 닿을 뿐, 그 아래로는 가지 않아요.', '모양마다 달라요. 진짜 모양과 같을 때만 진짜 값 0.50 eV가 나와요.']},
        go: '평균은 어떻게 셈할까요?',
      },
      {
        k: '좁히면', h: '모양을 좁히면 가팔라져서<br>운동 에너지가 커져요', p: '운동 에너지는 모양의 기울기를 제곱해서 모은 거예요. 폭을 0.50에서 0.18 nm로 좁히면 0.08 eV가 0.59 eV로 뛰어요. 폭은 꼭대기에서 높이가 0.61배로 낮아지는 곳까지의 거리예요.',
        s: {w: .18, pot: 0, sh: 0}, show: ['w', 'K'], lit: ['w', 'K'], fix: 1, ui: {narrow: 1},
      },
      {
        k: '넓히면', h: '모양을 넓히면 벽을 높이 올라<br>위치 에너지가 커져요', p: '넓게 퍼지면 전자를 벽의 높은 곳에서 찾을 때가 많아져요. 찾은 자리마다 벽의 높이를 읽어 평균하면 위치 에너지예요. 폭이 3배면 9배가 돼요.',
        s: {w: .6, pot: 0, sh: 0}, show: ['w', 'K', 'U'], lit: ['w', 'U'], fix: 1, ui: {widen: 1},
      },
      {
        k: '맞추기', h: '폭을 바꿔서 평균 에너지를<br>가장 낮게 만들어 보세요', p: '초록 손잡이나 막대를 움직여 보세요. 좁으면 운동 에너지가, 넓으면 위치 에너지가 커지니 그 사이 어딘가가 가장 낮아요.',
        s: {w: .5, pot: 0, sh: 0}, show: ['w', 'K', 'U', 'E'], lit: ['w', 'E'], fix: ['pot'], ui: {tune: 1, grip: 1, sway: 1}, need: m => !m.hold && !m.tw && m.mem.own && M.mean(0, 0, m.s.w).E < .501,
        a: {h: '가장 낮은 값이<br>진짜 값과 똑같아요', p: '폭 0.28 nm에서 운동과 위치가 비기고 평균은 0.50 eV예요. 용수철의 진짜 바닥 상태가 마침 종 모양이라 ½ħω(여기서는 ħω = 1 eV)와 딱 맞았어요. 검은 점선이 진짜 모양과 에너지예요.', show: ['w', 'K', 'U', 'E'], ui: {tune: 1, grip: 1, true: 1}},
      },
      {
        k: '까닭', h: '어떤 모양이든 진짜 상태들을<br>섞은 것이라 평균이 높아요', p: '고른 모양은 진짜 상태들을 알맞은 몫으로 더한 것과 같아요. 평균 에너지는 그 몫대로 낸 평균이에요. 가장 낮은 것이 0.5 eV이니 평균은 그보다 작을 수 없어요. 이것이 <b>변분 원리</b>예요.',
        s: {w: .55, pot: 0, sh: 0}, show: ['w', 'K', 'U', 'E'], lit: ['E'], fix: 1, ui: {why: 1},
      },
      {
        k: '세모', h: '모양이 꽤 다른 세모로도<br>에너지는 9.5%만 높아요', p: '뾰족한 세모는 진짜 모양과 달라 보여도 폭만 잘 맞추면 0.548 eV예요. 모양이 조금 틀리면 에너지는 그 제곱만큼만 틀려서, 모양보다 에너지가 훨씬 잘 맞아요.',
        s: {w: .29, pot: 0, sh: 1}, show: ['w', 'K', 'U', 'E'], lit: ['w', 'E'], fix: ['pot'], ui: {tri: 1},
      },
      {
        k: '다른 벽', h: '골짜기가 달라도 폭만 맞추면<br>진짜 값 바로 위까지 가요', p: '검은 점선이 진짜 모양과 에너지예요. 왼쪽은 너비 1 nm 상자, 오른쪽은 벽과 1 nm마다 1 eV씩 오르는 비탈이에요. 벽에서 0이 되게 다듬은 종 모양으로 상자는 0.001%, 비탈은 0.29% 높아요. 벽은 끝없이 높다고 했어요.',
        s: {w: .47, pot: 2, sh: 0}, act: 'pot', show: ['w', 'pot', 'K', 'U', 'E'], lit: ['pot', 'E'], fix: 1, ui: {others: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const p = round(s.pot), d = (mw(s).E / M.TRUE[p] - 1) * 100; return `${POT[p]} 골짜기에서 폭 ${num(s.w, 2)} nm이면<br>${d < .1 ? '진짜 값과 거의 같아요' : `진짜보다 ${d < 10 ? num(d, 1) : round(d)}% 높아요`}`; }, p: '폭과 골짜기를 바꾸고, 그림 속 단추로 종 모양과 세모도 바꿔 보세요. 파란 공은 그 모양에서 전자를 찾은 자리예요. <b>E₀ ≤ ⟨φ|Ĥ|φ⟩ ÷ ⟨φ|φ⟩</b>',
        s: {w: .4, pot: 0, sh: 0}, b: {w: .28, pot: 0, sh: 0}, ui: {tune: 1, grip: 1, true: 1, swap: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '비탈에서 평균 에너지를<br>가장 낮게 만드는 폭을 찾으세요', p: '벽에 튕기며 비탈을 오르내리는 전자예요. 지나온 폭의 에너지가 점으로 남아요. 가장 낮은 곳에서 확인을 누르세요.',
            s: {w: .25, pot: 2, sh: 0}, b: {w: .25, pot: 2, sh: 0}, show: ['w', 'K', 'U', 'E'], lit: ['w', 'E'], fix: ['pot'], ui: {tune: 1, grip: 1, hunt: 1, sway: 1}, after: {hunt: 0, true: 1, sway: 0}, btn: '확인',
            ok: ({s}) => abs(s.w - .466) < .016, yes: '맞았어요.<br>약 0.47 nm예요', yp: '이때 평균은 0.789 eV로 진짜 값 0.787 eV보다 0.3%쯤 높아요. 비탈에서는 운동 에너지가 위치 에너지의 절반일 때 가장 낮아요.',
            no: ({s}) => (s.w < .466 ? `${num(M.mean(2, 0, s.w).E, 3)} eV예요. 아직 운동 에너지가 커요. 조금 더 넓혀 보세요.` : `${num(M.mean(2, 0, s.w).E, 3)} eV예요. 비탈을 너무 높이 올랐어요. 조금 더 좁혀 보세요.`),
          },
          {
            h: '폭을 가장 알맞게 바꾸면<br>합은 얼마가 될까요?', p: '용수철에 매인 입자에 종 모양을 넣었더니 운동 에너지 0.90 eV, 위치 에너지 0.40 eV가 나왔어요. 운동은 폭의 제곱에 반비례하고 위치는 비례해요.',
            s: {w: .23, pot: 0, sh: 0}, b: {w: .23, pot: 0, sh: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {bars: 1}, after: {bars: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['0.80 eV', '1.20 eV', '1.30 eV'], ok: 1,
            yes: '맞았어요. 1.20 eV예요', yp: '폭을 바꿔도 둘의 곱 0.36은 그대로예요. 둘이 같아지는 0.60 + 0.60에서 합이 가장 작아요. 곧 2 × √(0.90 × 0.40) = 1.20이에요.',
            why: ['위치 에너지 0.40만 두 번 더했어요. 폭을 넓히면 위치 에너지도 함께 커져요.', '', '지금 폭에서의 합이에요. 두 에너지가 다르면 아직 더 낮출 수 있어요.'],
          },
          {
            h: '모양 하나를 넣어 0.55 eV를 얻었어요.<br>진짜 바닥 에너지는요?', p: '진짜 답을 모르는 골짜기예요. 셈에는 틀린 곳이 없고 운동과 위치 에너지를 빠짐없이 넣었어요.',
            s: {w: .28, pot: 0, sh: 0}, b: {w: .28, pot: 0, sh: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {where: 1}, after: {where: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['0.55 eV보다 크다', '0.55 eV이거나 더 작다', '아무 말도 할 수 없다'], ok: 1,
            yes: '맞았어요.<br>0.55 eV이거나 더 작아요', yp: '평균 에너지는 늘 진짜 값 이상이라 천장이 돼요. 여러 모양을 넣었다면 가장 낮게 나온 값이 진짜에 가장 가까워요.',
            why: ['거꾸로예요. 평균이 진짜 값보다 높거나 같아요.', '', '얼마나 떨어졌는지는 몰라도 어느 쪽에 있는지는 알 수 있어요.'],
          },
        ],
      },
    ],
    enter(m) { Object.assign(m.mem, {own: 0, t0: m.t || 0, v: null, seen: []}); },
    touch(m) { m.mem.own = 1; m.mem.v = null; },
    grab(m, id) { if (id === 'sh') { m.mem.own = 1; m.mem.v = null; m.set({sh: round(m.s.sh || 0) ? 0 : 1}, 'w'); return; } const v = m.mem.v; m.mem.own = 1; m.mem.v = null; if (v != null) m.set({w: clamp(round(v * 100) / 100, .1, .8)}, 'w'); },
    tick(m) { const q = m.mem; if (!q.seen) q.seen = []; q.v = m.ui.sway && !still && !q.own && !m.hold && !m.tw ? m.s.w + .07 * sin((m.t - .5) * 1.3) * clamp(m.t - .5, 0, 1) : null; if (m.ui.hunt && !m.tw) { const v = round(m.s.w * 100) / 100; if (!q.seen.includes(v)) q.seen.push(v); } },
    knobs(m) { return m.ui.grip ? tune.knobs(m) : []; },
    pull(m, id, x) { if (id !== 'w') return; const V = frame(m, panes(m)[1], round(m.s.pot)); m.mem.own = 1; m.mem.v = null; m.set({w: clamp(round((.1 + .7 * (x - V.l) / (V.r - V.l)) * 100) / 100, .1, .8)}, 'w'); },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.guess) return guess(g, w, h, m, ui.guess > 1);
      if (ui.narrow) return narrow(g, w, h, m);
      if (ui.widen) return widen(g, w, h, m);
      if (ui.why) return why(g, w, h, m);
      if (ui.tri) return tri(g, w, h, m);
      if (ui.others) return others(g, w, h, m);
      if (ui.bars) return bars(g, w, h, m, ui.bars > 1);
      if (ui.where) return where(g, w, h, m, ui.where > 1);
      tune(g, w, h, m);
    },
  };
  /* ═════ 2. 헬륨 ═════ 길이의 눈금은 보어 반지름 a₀ */
  const RED = '#d2453a', E1 = '#2f6fd0', E2 = '#e08a1e', NP = 500, ZB = 27 / 16;
  /* 전자 둘의 자리 500쌍 (Z = 1 로 뽑아 두고 Z 로 나눠 쓴다). 1/r₁₂ 의 평균이 5/8 인지는 테스트로 확인했다 */
  const PAIR = (() => { const s = 292, A = [1, 2, 3, 4, 5, 6].map(k => LOT(12.9898 + k * 7.1, s * .37 + k * 1.9, NP)), at = (u, c, f) => { const r = M.draw(u, 1), z = 2 * c - 1, q = sqrt(1 - z * z); return [r * q * cos(6.283185 * f), r * q * sin(6.283185 * f), r * z]; }; const Q = A[0].map((_, i) => ({a: at(A[0][i], A[1][i], A[2][i]), b: at(A[3][i], A[4][i], A[5][i])})); Q.forEach(p => { const f = q => hypot(q[0], q[2]); p.clear = f(p.a) > .8 && f(p.b) > .8 && max(f(p.a), f(p.b)) < 3 && hypot(p.a[0] - p.b[0], p.a[2] - p.b[2]) > .8; }); const five = Q.filter(p => p.clear).slice(0, 5), all = [...five, ...Q.filter(p => !five.includes(p))]; let sum = 0; all.forEach((p, i) => { sum += 1 / hypot(p.a[0] - p.b[0], p.a[1] - p.b[1], p.a[2] - p.b[2]); p.avg = sum / (i + 1); }); return all; })();
  /* 큰 공으로 그릴 짝: 핵이나 서로에게 가리지 않는 것만 */
  const SHOW = PAIR.filter(p => p.clear), DOTS = PAIR.slice(5);
  const eV1 = v => `${num(v, 1)} eV`;
  const seat = (m, R, L, o = {}) => { const {small} = m, y0 = R.y + (small ? 24 : 44), y1 = R.y + R.h - (small ? (o.foot ? 22 : 8) : (o.foot ? 36 : 16)), cx = R.x + R.w / 2, cy = (y0 + y1) / 2, rad = min((y1 - y0) / 2, R.w / 2 - 8); return {cx, cy, rad, k: rad / L, L, V: {x: R.x, y: y0 - 2, w: R.w, h: y1 - y0 + 4}}; };
  /* 전자 구름: 중심에서 본 밀도의 짙기 */
  const cloud = (g, S, Z, rgb, a = .55, x = S.cx, y = S.cy) => { const s = g.createRadialGradient(x, y, 0, x, y, S.rad * 1.25); for (let i = 0; i <= 16; i++) { const r = i / 16 * S.L * 1.25; s.addColorStop(i / 16, `rgba(${rgb},${(a * exp(-Z * r) * (i === 16 ? 0 : 1)).toFixed(3)})`); } pen.dot(g, x, y, S.rad * 1.25, s); };
  const core = (g, m, S, t = '2+', k = 1) => { const r = (m.small ? 9 : 16) * k; part(g, S.cx, S.cy, r, RED); pen.text(g, t, S.cx, S.cy + .5, m.small ? 13 * min(1, k) : 16 * k, {halo: 0, c: '#fff', w: 700}); };
  const ring = (g, x, y, r, c, w, dash) => { g.beginPath(); g.arc(x, y, max(.1, r), 0, TAU); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const put = (S, p, Z) => { let x = p[0] * S.k / Z, y = p[2] * S.k / Z; const d = hypot(x, y), q = S.rad * .96; if (d > q) { x *= q / d; y *= q / d; } return [S.cx + x, S.cy + y]; };
  /* 에너지 자: 세로 눈금 */
  const rail = (g, m, R, lo, hi, ticks) => { const {small} = m, b = R.y + R.h - (small ? 12 : 26), t = R.y + (small ? 34 : 64), Y = e => b - (b - t) * (e - lo) / (hi - lo), x = R.x + (small ? 40 : 62); pen.line(g, [[x, b], [x, t]], '#8b97a2', 1.8); for (const v of ticks) { pen.line(g, [[x - 5, Y(v)], [x, Y(v)]], '#8b97a2', 1.5); say(g, num(v), x - (small ? 7 : 10), Y(v), small ? 13 : 14, {al: 'right'}); } return {Y, x, b, t, x1: R.x + R.w - (small ? 8 : 18)}; };
  const realLine = (g, m, V, lab = 1) => { const y = V.Y(M.REAL); pen.line(g, [[V.x, y], [V.x1, y]], INK, m.small ? 1.6 : 2.4, [7, 5]); if (lab) say(g, m.small ? '실제 −79.0' : '실제 −79.0 eV', V.x1, y - lab * (m.small ? 9 : 13), m.small ? 13 : 16, {al: 'right', c: INK, w: 600}); };

  /* 1. 예상 */
  const two = (g, w, h, m, show) => {
    room(g, w, h, m, '#f4f1f7');
    const {small, fs} = m, R = area(m), [L, Q] = cut(R, .62, m), S = seat(m, L, 2.1, {foot: 1}), Z = ZB, u = still ? 40 : m.t / .9, i = floor(u), f = u - i;
    card(g, L); cloud(g, S, Z, '120,110,200', .4);
    for (let j = 0; j < min(NP - 5, i * 4 + 40); j++) { const p = DOTS[j]; pen.dot(g, ...put(S, p.a, Z), small ? 1.6 : 2.6, 'rgba(47,111,208,.4)'); pen.dot(g, ...put(S, p.b, Z), small ? 1.6 : 2.6, 'rgba(224,138,30,.45)'); }
    core(g, m, S); const p = SHOW[i % SHOW.length], q = still ? 1 : clamp(min(f / .18, (1 - f) / .18), 0, 1); g.save(); g.globalAlpha = q; part(g, ...put(S, p.a, Z), small ? 6 : 11, E1); part(g, ...put(S, p.b, Z), small ? 6 : 11, E2); g.restore();
    head(g, m, L, small ? '헬륨: 핵 2+, 전자 둘' : '헬륨 원자: 핵의 전하는 +2, 전자는 둘'); fine(g, m, L, small ? '핵과 전자는 크게 그림' : '핵과 전자는 실제보다 훨씬 크게 그렸어요');
    card(g, Q); head(g, m, Q, small ? '느끼는 전하' : '전자 하나가 느끼는 전하', RED); const b = Q.y + Q.h - (small ? 18 : 40), t = Q.y + (small ? 40 : 76), Y = z => b - (b - t) * (z - 1), x = Q.x + Q.w * .36;
    pen.line(g, [[x, b], [x, t]], '#b4bec8', small ? 4 : 7); for (const z of [1, 1.5, 2]) { pen.line(g, [[x - 8, Y(z)], [x, Y(z)]], '#8b97a2', 1.6); say(g, trim(z, 1), x - (small ? 12 : 16), Y(z), small ? 13 : 16, {al: 'right'}); }
    if (!show) { pen.chip(g, '?', x + (small ? 24 : 44), Y(1.5 + (still ? 0 : .42 * sin(m.t * 1.1))), fs * 1.15, {c: RED, W: w}); return; }
    const z = still ? ZB : key(clock(m), [[0, 2], [.7, 2], [2.6, ZB], [7.4, ZB], [8.4, 2]]); pen.line(g, [[x, b], [x, Y(z)]], RED, small ? 4 : 7); pen.dot(g, x, Y(z), small ? 6 : 10, RED); if (abs(z - ZB) < .01) pen.chip(g, '약 1.69', x + (small ? 12 : 22), Y(z), fs, {al: 'left', c: RED, W: w});
  };
  /* 2. 하나씩 떼어 낸다 */
  const strip = (g, w, h, m) => {
    room(g, w, h, m, '#f4f1f7');
    const {small} = m, R = area(m), [L, Q] = cut(R, .5, m), S = seat(m, L, 2.6), t = still ? 6.9 : m.t % 9, a = still ? .55 : key(t, [[0, 0], [.8, 0], [2.6, 1], [9, 1], [9.01, 1]]), b = still ? 0 : key(t, [[0, 0], [3.8, 0], [5.8, 1], [9, 1], [9.01, 1]]), al = still ? 1 : clamp(min(t / .4, (9 - t) / .4), 0, 1);
    const e = mix(mix(M.REAL, -M.ION[1], a), 0, b), d0 = .62 * S.k, far = L.w * .5 + 30, sp = still ? .8 : m.t;
    card(g, L); inside(g, L, () => { g.save(); g.globalAlpha = al; cloud(g, S, ZB, '120,110,200', .45 * (1 - .5 * a) * (1 - b)); core(g, m, S); part(g, S.cx + d0 * cos(sp) * (1 - a) + a * a * far, S.cy + d0 * sin(sp) * (1 - a) - a * S.rad * .45, small ? 6 : 11, E1); part(g, S.cx - d0 * cos(sp) * (1 - b) - b * b * far, S.cy - d0 * sin(sp) * (1 - b) + b * S.rad * .45, small ? 6 : 11, E2); g.restore(); });
    head(g, m, L, a < .5 ? '헬륨' : b < .5 ? '헬륨 이온 He⁺' : '핵과 전자 둘, 따로따로');
    card(g, Q); const V = rail(g, m, Q, -88, 4, [0, -40, -80]), x = mix(V.x, V.x1, .28); head(g, m, Q, small ? '에너지 (eV)' : '모두 떨어졌을 때를 0으로 잰 에너지 (eV)');
    for (const [v, c] of [[0, '#8b97a2'], [-M.ION[1], '#8b97a2'], [M.REAL, INK]]) pen.line(g, [[V.x, V.Y(v)], [V.x1, V.Y(v)]], c, small ? 1.5 : 2.2, v === M.REAL ? [7, 5] : null);
    const gone = [[M.REAL, a, `첫째 ${num(M.ION[0], 1)}`, E1], [-M.ION[1], b, `둘째 ${num(M.ION[1], 1)}`, '#b56a10']]; for (const [e0, k, s, c] of gone) if (k > .02) { const e1 = e0 === M.REAL ? -M.ION[1] : 0, y = V.Y(mix(e0, e1, k)); pen.arrow(g, x, V.Y(e0), x, y, c, small ? 3 : 5); if (k > .95) say(g, s, x + (small ? 10 : 20), (V.Y(e0) + V.Y(e1)) / 2, small ? 13 : 17, {al: 'left', c, w: 600}); }
    say(g, small ? '−79.0' : '실제 −79.0 eV', V.x1, V.Y(M.REAL) + (small ? 9 : 15), small ? 13 : 16, {al: 'right', c: INK, w: 600}); g.save(); g.globalAlpha = al; pen.dot(g, x, V.Y(e), small ? 4 : 7, EN); g.restore();
  };
  /* 3. 밀침을 빼고 세면 */
  const skip = (g, w, h, m) => {
    room(g, w, h, m, '#f4f1f7');
    const {small} = m, R = area(m), [L, Q] = cut(R, .46, m), S = seat(m, L, 2.2, {foot: 1}), t = still ? 6 : m.t % 9, sp = still ? .6 : m.t, a = still ? 1 : key(t, [[0, 0], [.6, 0], [1.9, 1], [8.3, 1], [9, 0]]), b = still ? 1 : key(t, [[0, 0], [2.4, 0], [3.8, 1], [8.3, 1], [9, 0]]);
    card(g, L); cloud(g, S, 2, '120,110,200', .5); core(g, m, S); const d = .75 * S.k; part(g, S.cx + d * cos(sp * 1.3), S.cy + d * sin(sp * 1.3), small ? 6 : 11, E1); part(g, S.cx + d * 1.25 * cos(-sp + 2), S.cy + d * 1.25 * sin(-sp + 2), small ? 6 : 11, E2);
    head(g, m, L, small ? '서로 모르는 전자 둘' : '서로를 모르는 상상의 전자 둘'); fine(g, m, L, small ? '도는 것은 표시' : '도는 모습은 둘이 있다는 표시예요');
    card(g, Q); const V = rail(g, m, Q, -118, 4, [0, -40, -80]), bw = (V.x1 - V.x) * (small ? .37 : .2), x = mix(V.x, V.x1, small ? .04 : .2), one = -2 * M.HA; head(g, m, Q, '에너지 (eV)');
    pen.line(g, [[V.x, V.Y(0)], [V.x1, V.Y(0)]], '#8b97a2', 1.8); pen.box(g, x, V.Y(0), bw, (V.Y(one) - V.Y(0)) * a, 2, E1); pen.box(g, x, V.Y(one), bw, (V.Y(one) - V.Y(0)) * b, 2, E2); realLine(g, m, V);
    if (a > .95) say(g, '−54.4', x + bw / 2, V.Y(one / 2), small ? 13 : 16, {c: '#fff', w: 700}); if (b > .95) { say(g, '−54.4', x + bw / 2, V.Y(-95), small ? 13 : 16, {c: '#3b2500', w: 700}); say(g, small ? '합 −108.8' : '합 −108.8 eV', x + bw + (small ? 7 : 14), V.Y(-106), small ? 13 : 17, {al: 'left', c: BAD, w: 700}); }
  };
  /* 4. 밀침을 더한다 */
  const shove = (g, w, h, m) => {
    room(g, w, h, m, '#f4f1f7');
    const {small} = m, R = area(m), [L, Q] = cut(R, .5, m), S = seat(m, L, 2.2, {foot: 1}), T = 10, t = still ? 8 : m.t % T, slow = t < 3 ? t / .6 : 4 + (t - 3) ** 2.2 * 42, n = still ? NP - 1 : min(NP - 1, floor(slow)), p = PAIR[t < 3 ? min(n, 4) : 4], ball = t < 3.7 || t > 6.2, A = put(S, p.a, 2), B = put(S, p.b, 2);
    card(g, L); cloud(g, S, 2, '120,110,200', .35); for (let j = max(0, n - 160); j < n; j++) { pen.dot(g, ...put(S, PAIR[j].a, 2), small ? 1.4 : 2.2, 'rgba(47,111,208,.35)'); pen.dot(g, ...put(S, PAIR[j].b, 2), small ? 1.4 : 2.2, 'rgba(224,138,30,.4)'); }
    core(g, m, S, '2+', .8); if (ball) { pen.line(g, [A, B], RC, small ? 2.4 : 4); part(g, ...A, small ? 6 : 10, E1); part(g, ...B, small ? 6 : 10, E2); }
    const av = PAIR[n].avg * 2 * M.HA, done = n >= NP - 1; head(g, m, L, small ? `밀침 ${done ? eV1(av) : '재는 중'}` : done ? `500쌍의 평균 밀침 ${eV1(av)}` : `지금까지 ${n + 1}쌍의 평균 ${eV1(av)}`, done ? RCT : C.soft); fine(g, m, L, small ? '가까울수록 큼' : '가까울수록 크게 밀어요');
    card(g, Q); const V = rail(g, m, Q, -114, -62, [-70, -90, -110]), k = still ? 1 : clamp((t - 6.2) / 1.2, 0, 1), e0 = M.energy(2, 0), e = mix(e0, M.energy(2), k * k * (3 - 2 * k)), x = mix(V.x, V.x1, .24); head(g, m, Q, '에너지 (eV)');
    realLine(g, m, V, -1); pen.line(g, [[x - (small ? 16 : 32), V.Y(e0)], [x + (small ? 16 : 32), V.Y(e0)]], GREY2, small ? 3 : 5); if (k > 0) pen.arrow(g, x, V.Y(e0), x, V.Y(e), RC, small ? 4 : 7);
    say(g, small ? '−108.8' : '밀침 없이 −108.8 eV', x + (small ? 20 : 42), V.Y(e0) + 0, small ? 13 : 16, {al: 'left', c: UC, w: 600});
    if (k > .97) { say(g, '+34.0', x + (small ? 9 : 18), V.Y(-93), small ? 13 : 17, {al: 'left', c: RCT, w: 700}); pen.line(g, [[x - (small ? 16 : 32), V.Y(e)], [x + (small ? 16 : 32), V.Y(e)]], EN, small ? 3 : 5); say(g, small ? '−74.8' : '합 −74.8 eV', x + (small ? 20 : 42), V.Y(e) - (small ? 5 : 8), small ? 13 : 17, {al: 'left', c: EN, w: 700}); }
  };
  const GREY2 = '#8a96a3';
  /* 5. 가림: 내 자리보다 안쪽에 든 구름만큼 핵이 가려진다 */
  const veil = (g, w, h, m) => {
    room(g, w, h, m, '#f4f1f7');
    const {small, fs} = m, R = area(m), [L, Q] = cut(R, .5, m), S = seat(m, L, 2.5, {foot: 1}), r = still ? .9 : key(m.t, [[0, .18], [.8, .18], [4.2, 2], [6.4, 2], [8.4, .18]]), Z = ZB, q = M.seen(r, Z), an = -.7;
    card(g, L); cloud(g, S, Z, '224,138,30', .28); PAIR.forEach((p, i) => { if (i > 260) return; const d = hypot(...p.b) / Z, c = put(S, p.b, Z), on = d < r; pen.dot(g, ...c, small ? 1.6 : 2.7, on ? '#c96f0c' : 'rgba(224,138,30,.3)'); });
    ring(g, S.cx, S.cy, r * S.k, E1, small ? 1.8 : 3, [7, 5]); core(g, m, S, '2+', .8); part(g, S.cx + r * S.k * cos(an), S.cy + r * S.k * sin(an), small ? 6 : 11, E1);
    head(g, m, L, small ? '점은 다른 전자의 자리' : '주황 점은 다른 전자를 찾은 자리', '#b56a10'); fine(g, m, L, small ? '진한 점만 가려요' : '원 안쪽의 진한 점만 핵을 가려요');
    card(g, Q); const b = Q.y + Q.h - (small ? 22 : 40), t = Q.y + (small ? 36 : 70), l = Q.x + (small ? 24 : 46), x1 = Q.x + Q.w - (small ? 10 : 24), X = v => l + (x1 - l) * v / 2.5, Y = v => b - (b - t) * (v - .8) / 1.3;
    pen.line(g, [[l, t - 6], [l, b], [x1, b]], '#8b97a2', 1.8); for (const v of [1, 2]) { pen.line(g, [[l, Y(v)], [x1, Y(v)]], 'rgba(139,151,162,.4)', 1.4, [4, 4]); say(g, `${v}`, l - (small ? 6 : 10), Y(v), small ? 13 : 16, {al: 'right'}); } for (const v of [1, 2]) { pen.line(g, [[X(v), b], [X(v), b + 5]], '#98a3af', 1.4); if (v < 2) say(g, `${v}`, X(v), b + (small ? 13 : 21), small ? 13 : 14); } say(g, small ? '거리 (a₀)' : '핵에서 잰 거리 (a₀)', x1, b + (small ? 13 : 21), small ? 13 : 14, {al: 'right'});
    pen.line(g, path(v => [X(v), Y(M.seen(v, Z))], 0, 2.5, 160), RED, small ? 2.4 : 4.2); pen.line(g, [[X(r), b], [X(r), Y(q)]], 'rgba(47,111,208,.5)', 1.6, [4, 4]); pen.dot(g, X(r), Y(q), small ? 5 : 8, E1); head(g, m, Q, small ? `느끼는 전하 ${num(q, 2)}` : `그 자리에서 느끼는 전하 ${num(q, 2)}`, RED);
  };
  /* 6 · 8 · 문제 3. Z 돌리기 */
  const RNG = m => (m.ui.zoom ? [-81, -62, [-65, -70, -75, -80]] : [-114, -60, [-70, -90, -110]]);
  const fr = (m, Q) => { const {small} = m, [lo, hi, tk] = RNG(m), l = Q.x + (small ? 41 : 60), r = Q.x + Q.w - (small ? 12 : 26), b = Q.y + Q.h - (small ? 22 : 40), t = Q.y + (small ? 30 : 58); return {l, r, b, t, tk, hi, lo, X: z => l + (r - l) * (z - 1) / 1.25, Y: e => b - (b - t) * (e - lo) / (hi - lo)}; };
  const turn = (g, w, h, m) => {
    room(g, w, h, m, '#f4f1f7');
    const {small, s, ui} = m, [L, Q] = panes(m), rep = round(s.rep) ? 0 : 1, z = m.mem.v ?? s.Z, e = M.energy(z, rep), S = seat(m, L, 2, {foot: 1}), V = fr(m, Q), sp = still ? 7 : floor(m.t / .9), f = still ? .5 : m.t / .9 - sp, p = SHOW[sp % SHOW.length], al = clamp(min(f / .18, (1 - f) / .18), 0, 1);
    card(g, L); inside(g, L, () => { cloud(g, S, z, '110,110,205', .62); PAIR.forEach((q, i) => { if (i < 130) { pen.dot(g, ...put(S, q.a, z), small ? 1.4 : 2.3, 'rgba(47,111,208,.4)'); pen.dot(g, ...put(S, q.b, z), small ? 1.4 : 2.3, 'rgba(224,138,30,.45)'); } }); }); core(g, m, S, '2+', .8); g.save(); g.globalAlpha = al; part(g, ...put(S, p.a, z), small ? 6 : 10, E1); part(g, ...put(S, p.b, z), small ? 6 : 10, E2); g.restore();
    head(g, m, L, small ? `Z = ${num(z, 2)}` : `전자마다 전하 ${num(z, 2)}인 핵만 보인다면`, RED); fine(g, m, L, small ? '클수록 좁은 구름' : 'Z가 클수록 구름이 핵 쪽으로 모여요');
    card(g, Q); pen.line(g, [[V.l, V.t - 4], [V.l, V.b], [V.r, V.b]], '#8b97a2', 1.8); for (const v of V.tk) { pen.line(g, [[V.l - 5, V.Y(v)], [V.l, V.Y(v)]], '#8b97a2', 1.5); say(g, num(v), V.l - (small ? 7 : 10), V.Y(v), small ? 13 : 14, {al: 'right'}); }
    for (const v of [1, 1.5, 2]) { pen.line(g, [[V.X(v), V.b], [V.X(v), V.b + 5]], '#98a3af', 1.4); say(g, trim(v, 1), V.X(v), V.b + (small ? 13 : 21), small ? 13 : 14); } say(g, 'Z', V.r, V.b + (small ? 13 : 21), small ? 13 : 16, {al: 'right', c: RED, w: 600});
    inside(g, {x: V.l - 2, y: V.t - 4, w: V.r - V.l + 4, h: V.b - V.t + 8}, () => { if (ui.both) pen.line(g, path(v => [V.X(v), V.Y(M.energy(v, 1 - rep))], 1, 2.25, 120), 'rgba(120,130,142,.45)', small ? 1.8 : 3); if (ui.true) pen.line(g, [[V.l, V.Y(M.REAL)], [V.r, V.Y(M.REAL)]], INK, small ? 1.6 : 2.4, [7, 5]); if (!ui.hunt) pen.line(g, path(v => [V.X(v), V.Y(M.energy(v, rep))], 1, 2.25, 140), rep ? EN : BAD, small ? 2.6 : 4.4); for (const v of ui.hunt ? m.mem.seen || [] : []) pen.dot(g, V.X(v), V.Y(M.energy(v, rep)), small ? 2.6 : 4.4, 'rgba(194,58,43,.5)'); });
    head(g, m, Q, small ? eV1(e) : `평균 에너지 ${eV1(e)}`, rep ? EN : BAD); if (ui.true) tail(g, m, Q, small ? '점선은 실제' : '점선은 실제 −79.0 eV', INK);
    for (const k of turn.knobs(m)) pen.knob(g, k.x, k.y, rep ? EN : BAD, 'x', m.hot === k.id || m.hold === k.id, small ? 10 : 14);
  };
  turn.knobs = m => { const V = fr(m, panes(m)[1]), z = m.mem.v ?? m.s.Z; return [{id: 'Z', x: V.X(z), y: clamp(V.Y(M.energy(z, round(m.s.rep) ? 0 : 1)), V.t, V.b), r: 34}]; };
  /* 7. 서로 피하는 모양: 한 전자를 세워 두고 다른 전자의 자리를 모은다 */
  const AWAY = (() => { const Q = LOT(39.346, 2.2, NP * 8), a = [.75, 0], free = [], shy = []; const U = LOT(12.9898, 9.1, NP * 8), T = LOT(78.233, 5.3, NP * 8), Z = M.SHY.Z; for (let i = 0; i < NP * 8 && shy.length < 420; i++) { const r = M.draw(U[i] * .985, Z), th = TAU * T[i], x = r * cos(th), y = r * sin(th), u = hypot(x - a[0], y - a[1]); if (free.length < 420) free.push([x, y]); if (Q[i] < ((1 + M.SHY.c * u) / (1 + M.SHY.c * 2.6)) ** 2) shy.push([x, y]); } return {a, free, shy}; })();
  const avoid = (g, w, h, m) => {
    room(g, w, h, m, '#f4f1f7');
    const {small} = m, R = area(m), [L, Q] = cut(R, .5, m), T = 9, t = still ? 7 : m.t % T, k = still ? 1 : key(m.t, [[0, 0], [1.6, 0], [3.6, 1], [8, 1], [9, 0]]), S = seat(m, L, 2, {foot: 1}), N = small ? 300 : 420;
    card(g, L); inside(g, L, () => { for (let i = 0; i < N; i++) { const a = AWAY.free[i], b = AWAY.shy[i] || a, r = mix(hypot(...a), hypot(...b), k), x = mix(a[0], b[0], k), y = mix(a[1], b[1], k); pen.dot(g, S.cx + x * S.k, S.cy + y * S.k, small ? 1.5 : 2.5, 'rgba(214,122,18,.62)'); } });
    core(g, m, S, '2+', .8); part(g, S.cx + AWAY.a[0] * S.k, S.cy, small ? 6 : 11, E1); head(g, m, L, k < .5 ? (small ? '서로 모르고 퍼짐' : '서로 모르는 척 퍼진 모양') : (small ? '서로 피하는 모양' : '서로 피하게 고친 모양'), k < .5 ? C.soft : RCT); fine(g, m, L, small ? '파란 전자를 세움' : '파란 전자를 세워 두고 다른 전자를 찾은 자리');
    card(g, Q); const V = rail(g, m, Q, -79.6, -74, [-75, -77, -79]), x = mix(V.x, V.x1, small ? .2 : .2), W = small ? 14 : 26; head(g, m, Q, '에너지 (eV)'); pen.line(g, [[V.x, V.Y(M.REAL)], [V.x1, V.Y(M.REAL)]], INK, small ? 1.6 : 2.4, [7, 5]); say(g, '실제 −79.0', V.x1, V.Y(M.REAL) + (small ? 9 : 14), small ? 13 : 16, {al: 'right', c: INK, w: 600});
    const G = [[M.energy(2), 'Z = 2', '−74.8', 1], [M.energy(ZB), 'Z = 1.69', '−77.5', 1], [M.SHY.E, small ? '피하면' : '서로 피하면', '−78.7', clamp(k * 2 - 1, 0, 1)]]; G.forEach(([e, n, v, a], i) => { g.save(); g.globalAlpha = a; pen.line(g, [[x - W, V.Y(e)], [x + W, V.Y(e)]], i === 2 ? RC : EN, small ? 3 : 5); say(g, `${n}: ${v}`, x + W + (small ? 6 : 12), V.Y(e) - (i === 2 ? (small ? 4 : 5) : 0), small ? 13 : 17, {al: 'left', c: i === 2 ? RCT : EN, w: 600}); g.restore(); });
    const y = V.Y(mix(M.energy(ZB), M.SHY.E, k)); pen.dot(g, x, y, small ? 5 : 8, k > .5 ? RC : EN);
  };
  /* 문제 1: 리튬 이온 */
  const lith = (g, w, h, m, show) => {
    room(g, w, h, m, '#f4f1f7');
    const {small, fs} = m, R = area(m), P = cut(R, .5, m), ps = still ? 30 : m.t / .9, i = floor(ps), al = still ? 1 : clamp(min((ps - i) / .18, (1 - ps + i) / .18), 0, 1);
    [['2+', ZB, '헬륨', '27/16 ≈ 1.69'], ['3+', 43 / 16, '리튬 이온 Li⁺', show ? '43/16 ≈ 2.69' : '?']].forEach(([t, z, n, a], j) => { const S = seat(m, P[j], 2, {foot: 1}), q = SHOW[(i + j * 7) % SHOW.length]; card(g, P[j]); cloud(g, S, z, '110,110,205', .6); for (let k = 0; k < 120; k++) { pen.dot(g, ...put(S, PAIR[k].a, z), small ? 1.4 : 2.3, 'rgba(47,111,208,.4)'); pen.dot(g, ...put(S, PAIR[k].b, z), small ? 1.4 : 2.3, 'rgba(224,138,30,.45)'); } core(g, m, S, t); g.save(); g.globalAlpha = al; part(g, ...put(S, q.a, z), small ? 6 : 10, E1); part(g, ...put(S, q.b, z), small ? 6 : 10, E2); g.restore(); head(g, m, P[j], n); say(g, small ? `Z = ${a}` : `보이는 전하 ${a}`, P[j].x + P[j].w / 2, P[j].y + P[j].h - (small ? 11 : 20), small ? 13 : 18, {c: RED, w: 600}); });
  };
  /* 문제 2: 왜 실제보다 낮나 */
  const below = (g, w, h, m, show) => {
    room(g, w, h, m, '#f4f1f7');
    const {small} = m, R = area(m), [L, Q] = cut(R, .46, m), S = seat(m, L, 2.2), t = still ? 5 : m.t, d = .8 * S.k; card(g, L); cloud(g, S, 2, '120,110,200', .5); core(g, m, S);
    const a = [S.cx + d * cos(t * .9), S.cy + d * sin(t * .9)], b = [S.cx + d * 1.1 * cos(-t * .7 + 2), S.cy + d * 1.1 * sin(-t * .7 + 2)], u = show ? (still ? 1 : key(clock(m), [[0, 0], [.8, 0], [2.6, 1], [7.4, 1], [8.4, 0]])) : 0;
    if (show) { const r = hypot(a[0] - b[0], a[1] - b[1]) || 1, k = (small ? 24 : 46) * u, x = (a[0] - b[0]) / r, y = (a[1] - b[1]) / r, q = small ? 7 : 12; pen.arrow(g, a[0] + x * q, a[1] + y * q, a[0] + x * (q + k), a[1] + y * (q + k), RC, small ? 3 : 5); pen.arrow(g, b[0] - x * q, b[1] - y * q, b[0] - x * (q + k), b[1] - y * (q + k), RC, small ? 3 : 5); }
    part(g, ...a, small ? 6 : 11, E1); part(g, ...b, small ? 6 : 11, E2); head(g, m, L, show ? (small ? '밀침을 넣으면' : '빠뜨린 밀침을 넣으면') : (small ? '밀침을 빼고 셈함' : '밀침을 빼고 셈한 헬륨'), show ? RCT : INK);
    card(g, Q); const V = rail(g, m, Q, -114, -62, [-70, -90, -110]), e = mix(M.energy(2, 0), M.energy(2), u), x = mix(V.x, V.x1, .24), W = small ? 16 : 32; head(g, m, Q, '에너지 (eV)'); realLine(g, m, V, -1); pen.line(g, [[x - W, V.Y(e)], [x + W, V.Y(e)]], u > .5 ? EN : BAD, small ? 4 : 6); const near = abs(V.Y(e) - V.Y(M.REAL)) < (small ? 10 : 16); if (!near || u > .98) say(g, num(e, 1), x + W + (small ? 5 : 12), V.Y(e) - (u > .98 ? (small ? 5 : 8) : 0), small ? 13 : 18, {al: 'left', c: u > .5 ? EN : BAD, w: 700});
  };

  const rp = s => (round(s.rep) ? 0 : 1), at = s => M.atom(s.Z);
  /* 작은 그래프: 밀침을 넣고 뺄 때는 음수 막대를 0에서 아래로 내린다 */
  const hang = (c, f) => (g, w, h, m) => {
    if (m.act !== 'rep') return false;
    const me = round(m.s.rep), b = h - 20, bw = min(34, w * .22);
    [0, 1].forEach(i => { const x = w * (.27 + .46 * i), y = (b - 8) * f({...m.s, rep: i}) / -115; pen.box(g, x - bw / 2, 8, bw, max(2, y), 3, i === me ? c : '#cfd8df'); pen.text(g, i ? '빼기' : '넣기', x, h - 9, 13, {halo: 0, c: i === me ? INK : C.soft, w: i === me ? 600 : 400}); });
    pen.line(g, [[6, 8], [w - 6, 8]], C.line, 1.6);
  };
  const steps2 = {
    k: '헬륨', nick: '헬륨의 두 전자', s: {Z: 2, rep: 0}, b: {Z: 2, rep: 0}, act: 'Z', cols: '1fr 1.15fr 1.1fr',
    n: {
      Z: {i: 1, at: [0, 0], n: '보이는 전하 Z', u: '', d: 2, min: 1, max: 2.25, step: .0625, x0: 1, c: RED, tag: () => ''},
      rep: {i: 1, at: [0, 1], n: '전자끼리의 밀침', opts: ['넣기', '빼기'], c: RC, t: RCT, tag: () => ''},
      H: {at: [1, 0], n: '운동 + 핵의 당김', u: 'eV', d: 1, c: KC, f: s => at(s).K + at(s).A, pic: hang(KC, s => at(s).K + at(s).A), tag: () => '', lo: () => -115, hi: () => 0, e: s => `${num(at(s).K, 1)} − ${num(+at(s).K.toFixed(1) - +(at(s).K + at(s).A).toFixed(1), 1)}`},
      R: {at: [1, 1], n: '밀침 에너지', u: 'eV', d: 1, c: RC, t: RCT, f: s => at(s).R * rp(s), tag: () => '', lo: () => 0, hi: () => 45, e: s => (rp(s) ? `⅝ × ${tint(RED, num(s.Z, 2))} × 27.2 eV` : '없다고 친 상상의 원자')},
      E: {at: [2, .5], n: '평균 에너지', u: 'eV', d: 1, c: EN, f: s => M.energy(s.Z, rp(s)), pic: hang(EN, s => M.energy(s.Z, rp(s))), tag: () => '', lo: () => -115, hi: () => 0, e: s => `${tint(KC, num(at(s).K + at(s).A, 1))} + ${tint(RCT, num(at(s).R * rp(s), 1))}`},
    },
    l: [['Z', 'H', '클수록 깊게'], ['Z', 'R'], ['rep', 'R'], ['H', 'E'], ['R', 'E']],
    steps: [
      {
        k: '예상', h: '헬륨의 전자 하나가 느끼는<br>핵의 전하는 얼마일까요?', p: '헬륨의 핵은 +2이고 전자는 둘이에요. 파란 전자에게 핵은 +2로 보일까요? 곁에는 음전하를 띤 주황 전자가 함께 있어요.',
        s: {Z: 2, rep: 0}, show: [], lit: [], fix: 1, ui: {two: 1}, ask: ['2 그대로', '2보다 조금 작다', '2보다 크다'], then: m => { m.mem.t0 = m.t; },
        a: {h: '서로 조금씩 가려서<br>약 1.69로 보여요', show: [], ui: {two: 2}, p: ['다른 전자가 핵 쪽에 있을 때는 핵의 전하를 조금 가려요. 1.69를 어떻게 찾았는지 볼게요.', '맞아요. 다른 전자가 핵 쪽에 있을 때 조금 가려요. 1.69를 어떻게 찾았는지 볼게요.', '다른 전자는 음전하라서 핵의 전하를 더하지 않고 가려요. 1.69를 어떻게 찾았는지 볼게요.']},
        go: '실제 에너지부터 볼까요?',
      },
      {
        k: '실제 값', h: '전자를 하나씩 떼어 보면<br>실제 에너지는 −79.0 eV예요', p: '첫 전자를 떼는 데 24.6 eV, 남은 전자를 떼는 데 54.4 eV가 들어요. 둘을 더한 79.0 eV만큼 낮은 곳이 헬륨의 진짜 바닥이에요. 이 값에 얼마나 다가갈 수 있을까요?',
        s: {Z: 2, rep: 0}, show: [], lit: [], fix: 1, ui: {strip: 1},
      },
      {
        k: '밀침 빼기', h: '밀침을 아예 빼면 −108.8 eV,<br>진짜보다 30 eV나 낮아요', p: '전자끼리 모른다고 치면 −54.4 eV가 둘이에요. 진짜보다 낮지만 <b>변분 원리의 어림이 아니에요.</b> 에너지의 한 항을 빼고 밀침이 없는 다른 원자를 셈한 값이기 때문이에요.',
        s: {Z: 2, rep: 1}, act: 'rep', show: ['Z', 'rep', 'H', 'E'], lit: ['rep', 'E'], fix: 1, ui: {skip: 1},
      },
      {
        k: '밀침', h: '밀침을 빠짐없이 넣으면<br>진짜 값보다 위로 올라와요', p: '같은 모양에서 두 전자의 자리를 500쌍 뽑아 서로 미는 에너지를 평균하면 34.0 eV예요. 더하면 −74.8 eV로, 이제 진짜 값보다 4.2 eV 높은 제대로 된 어림이에요.',
        s: {Z: 2, rep: 0}, b: {Z: 2, rep: 1}, act: 'rep', show: ['Z', 'rep', 'H', 'R', 'E'], lit: ['R', 'E'], fix: 1, ui: {shove: 1},
      },
      {
        k: '가림', h: '핵에서 멀어질수록<br>다른 전자가 핵을 더 가려요', p: '파란 전자보다 안쪽에 든 주황 구름만 핵을 가려요. 핵 곁에서는 2, 아주 멀리서는 1로 느껴요. 그래서 2보다 작은 전하 하나로 퉁쳐 보면 더 잘 맞을 것 같아요.',
        s: {Z: 2, rep: 0}, show: ['Z', 'rep', 'H', 'R', 'E'], lit: ['Z'], fix: 1, ui: {veil: 1},
      },
      {
        k: '맞추기', h: '보이는 전하를 바꿔서<br>에너지를 가장 낮춰 보세요', p: '모양은 수소의 바닥 상태 그대로 두고 핵의 전하만 Z로 바꿔 넣어요. 초록 손잡이나 막대를 움직여 가장 낮은 곳을 찾아보세요.',
        s: {Z: 2, rep: 0}, show: ['Z', 'rep', 'H', 'R', 'E'], lit: ['Z', 'E'], fix: ['rep'], ui: {turn: 1, grip: 1, zoom: 1, sway: 1}, need: m => !m.hold && !m.tw && m.mem.own && abs(m.s.Z - ZB) < .01,
        a: {h: '27/16에서 −77.5 eV,<br>진짜 값과 1.9% 차이예요', p: 'Z = 27/16 ≈ 1.69에서 가장 낮아요. 이 전하는 정해진 값이 아니라 에너지를 가장 낮춰서 찾은 값이에요. 그래도 검은 점선 아래로는 내려가지 않아요.', show: ['Z', 'rep', 'H', 'R', 'E'], ui: {turn: 1, grip: 1, zoom: 1, true: 1}},
      },
      {
        k: '모자람', h: '남은 1.5 eV는 두 전자가<br>서로 피하는 몫이에요', p: '지금까지는 한 전자가 어디 있든 다른 전자는 모르는 척 퍼졌어요. 서로 가까우면 덜 나오도록 모양을 고치면 −78.7 eV까지 내려가요. 모양을 고칠수록 위에서 진짜 값으로 다가가요. 아래 노선의 숫자는 고치기 전 값이에요.',
        s: {Z: ZB, rep: 0}, show: ['Z', 'rep', 'H', 'R', 'E'], lit: ['E'], fix: 1, ui: {avoid: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const e = M.energy(s.Z, rp(s)); return rp(s) ? `Z = ${num(s.Z, 2)}이면 ${num(e, 1)} eV,<br>진짜보다 ${num(e - M.REAL, 1)} eV 높아요` : `밀침을 빼면 ${num(e, 1)} eV,<br>실제와 견줄 수 없는 값이에요`; }, p: '밀침을 빼면 빨간 곡선이 점선 아래로 내려가요. 다른 원자의 곡선이라 그래요. <b>E(Z) = (Z² − 27Z/8) × 27.2 eV</b>',
        s: {Z: 1.5, rep: 0}, b: {Z: 2, rep: 0}, ui: {turn: 1, grip: 1, true: 1, both: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '핵이 +3인 리튬 이온에서는<br>보이는 전하가 얼마일까요?', p: 'Li⁺도 전자가 둘이에요. 같은 모양을 넣으면 평균 에너지는 (Z² − 6Z + ⅝Z) × 27.2 eV예요.',
            s: {Z: ZB, rep: 0}, b: {Z: ZB, rep: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {lith: 1}, after: {lith: 2}, ask: ['약 2.53', '약 2.69', '3.00'], ok: 1,
            yes: '맞았어요.<br>43/16 ≈ 2.69예요', yp: 'Z로 미분해 0으로 두면 2Z = 6 − ⅝, 곧 Z = 3 − 5/16이에요. 전자가 둘이면 핵이 무엇이든 5/16만큼 가려요.',
            why: ['헬륨의 1.69에 3/2을 곱한 값이에요. 가리는 몫도 핵의 전하에 비례할까요?', '', '밀침이 없을 때의 값이에요. ⅝Z 항이 가장 낮은 자리를 옮겨요.'],
          },
          {
            h: '−108.8 eV는 실제보다 낮아요.<br>변분 원리가 깨진 걸까요?', p: '헬륨에서 전자끼리의 밀침을 빼고 셈하면 −108.8 eV예요. 실제 바닥 에너지는 −79.0 eV예요.',
            s: {Z: 2, rep: 1}, b: {Z: 2, rep: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {below: 1}, after: {below: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['깨졌다', '밀침 없는 다른 원자의 값이다', '모양을 잘못 골라서 그렇다'], ok: 1,
            yes: '맞았어요.<br>다른 원자를 셈한 값이에요', yp: '천장이 되려면 에너지의 모든 항을 넣고 평균해야 해요. 같은 모양에 밀침 34.0 eV를 넣으면 −74.8 eV로 실제보다 높아져요.',
            why: ['어떤 에너지의 평균을 셈했는지 보세요. 빠진 항이 있지 않나요?', '', '모양을 잘못 고르면 더 높아질 뿐이에요. 낮아진 까닭은 다른 데 있어요.'],
          },
          {
            h: '밀침이 없는 상상의 헬륨에서<br>에너지가 가장 낮은 Z는요?', p: '전자끼리 밀지 않는다고 하고 셈했어요. 지나온 Z의 에너지가 점으로 남아요. 가장 낮은 곳에서 확인을 누르세요.',
            s: {Z: 1.5, rep: 1}, b: {Z: 1.5, rep: 1}, show: ['Z', 'rep', 'H', 'E'], lit: ['Z', 'E'], fix: ['rep'], ui: {turn: 1, grip: 1, hunt: 1}, after: {hunt: 0}, btn: '확인',
            ok: ({s}) => abs(s.Z - 2) < .01, yes: '맞았어요.<br>Z = 2에서 −108.8 eV예요', yp: '(Z² − 4Z) × 27.2 eV는 Z = 2에서 가장 낮아요. 가릴 까닭이 없으니 핵이 그대로 보여요. 이 상상의 원자에서는 고른 모양이 진짜 모양이라 딱 맞아요.',
            no: ({s}) => (s.Z < 2 ? `${num(M.energy(s.Z, 0), 1)} eV예요. 핵 쪽으로 더 모으면 더 낮아져요.` : `${num(M.energy(s.Z, 0), 1)} eV예요. 너무 모여서 운동 에너지가 커졌어요.`),
          },
        ],
      },
    ],
    enter(m) { Object.assign(m.mem, {own: 0, t0: m.t || 0, v: null, seen: []}); },
    touch(m) { m.mem.own = 1; m.mem.v = null; },
    grab(m) { const v = m.mem.v; m.mem.own = 1; m.mem.v = null; if (v != null) m.set({Z: clamp(round(v * 16) / 16, 1, 2.25)}, 'Z'); },
    tick(m) { const q = m.mem; if (!q.seen) q.seen = []; q.v = m.ui.sway && !still && !q.own && !m.hold && !m.tw ? m.s.Z + .13 * sin((m.t - .5) * 1.3) * clamp(m.t - .5, 0, 1) : null; if (m.ui.hunt && !m.tw) { const v = round(m.s.Z * 16) / 16; if (!q.seen.includes(v)) q.seen.push(v); } },
    knobs(m) { return m.ui.grip ? turn.knobs(m) : []; },
    pull(m, id, x) { const V = fr(m, panes(m)[1]); m.mem.own = 1; m.mem.v = null; m.set({Z: clamp(round((1 + 1.25 * (x - V.l) / (V.r - V.l)) * 16) / 16, 1, 2.25)}, 'Z'); },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.two) return two(g, w, h, m, ui.two > 1);
      if (ui.strip) return strip(g, w, h, m);
      if (ui.skip) return skip(g, w, h, m);
      if (ui.shove) return shove(g, w, h, m);
      if (ui.veil) return veil(g, w, h, m);
      if (ui.avoid) return avoid(g, w, h, m);
      if (ui.lith) return lith(g, w, h, m, ui.lith > 1);
      if (ui.below) return below(g, w, h, m, ui.below > 1);
      turn(g, w, h, m);
    },
  };
  Flow.add('X55-03', {parts: [steps1, steps2]});
})();
