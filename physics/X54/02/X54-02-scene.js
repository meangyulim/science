/* X54-02 수소의 지름 방향 확률: 밀도에 껍질의 넓이를 곱해 막대로 세우고(가장 잘 발견되는 거리), 마디와 스며듦으로 상태를 견준다.
   길이는 모두 보어 반지름 a₀ 로 잰다. 계산은 X54-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X54_02;
  const {min, max, abs, round, floor, sqrt, PI, sin, cos, exp} = Math, TAU = PI * 2;
  const DIST = C.blue, DEN = C.plum, AR = C.green, PR = C.orange, PRT = C.orangeT, NODE = C.red, CORE = '#d2453a', GREY = '#77838f';

  /* 되풀이하는 움직임: [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    const k = clamp((u - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1);
    return mix(K[i][1], K[i + 1][1], k * k * (3 - 2 * k));
  };
  const clock = m => max(0, m.t - (m.mem.t0 || 0));
  const bank = new Map(), kept = (k, f) => { if (!bank.has(k)) { if (bank.size > 600) bank.clear(); bank.set(k, f()); } return bank.get(k); };
  const LOT = Array.from({length: 1400}, (_, i) => { const v = sin(i * 12.9898 + 4.1) * 43758.5453; return v - floor(v); });
  const ANG = Array.from({length: 1400}, (_, i) => { const v = sin(i * 78.233 + 1.7) * 24634.6345; return (v - floor(v)) * TAU; });
  const finds = o => kept('f' + o, () => M.finds(M.ST[o].n, M.ST[o].l, 1000));
  /* 핵을 지나는 얇은 단면에 찍힌 1s 의 점: 면 밀도가 exp(−2r) 을 따른다 */
  const SLICE = (() => { const N = 1000, c = r => 1 - (1 + 2 * r) * exp(-2 * r); return Array.from({length: N}, (_, i) => { const u = ((i + 1) * .6180339887 % 1); let a = 0, b = 12; for (let k = 0; k < 40; k++) { const q = (a + b) / 2; if (c(q) < u) a = q; else b = q; } return a; }); })();

  /* ── 바탕과 도구 ── */
  const room = (g, w, h, m, a = '#f1f1f8', b = '#fcfcfe') => {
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
  const head = (g, m, R, t, c = C.ink) => say(g, t, R.x + (m.small ? 8 : 16), R.y + (m.small ? 13 : 23), m.small ? 13 : 16, {al: 'left', c, w: 600});
  const fine = (g, m, R, t) => say(g, t, R.x + (m.small ? 8 : 16), R.y + R.h - (m.small ? 10 : 16), m.small ? 13 : 14, {al: 'left'});
  const ring = (g, x, y, r, c, w, dash) => { g.beginPath(); g.arc(x, y, max(.1, r), 0, TAU); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const core = (g, m, x, y, k = 1) => pen.ball(g, x, y, (m.small ? 3.4 : 5.5) * k, CORE);

  /* 원자 자리: 가운데에 핵. L 은 카드 끝까지의 거리(a₀) */
  const seat = (m, R, L) => { const {small} = m, y0 = R.y + (small ? 24 : 42), y1 = R.y + R.h - (small ? 20 : 34), cx = R.x + R.w / 2, cy = (y0 + y1) / 2, rad = min((y1 - y0) / 2, R.w / 2 - (small ? 4 : 10)); return {cx, cy, rad, k: rad / L, L}; };
  /* 밀도의 짙기를 둥근 번짐으로. mode 가 'P' 이면 껍질별 확률 */
  const haze = (g, S, o, Z, mode) => {
    const q = M.ST[o], f = mode === 'P' ? r => M.P(q.n, q.l, r, Z) : r => M.D(q.n, q.l, r, Z), N = 40;
    const V = kept(`h${o}|${Z.toFixed(2)}|${mode}|${S.L.toFixed(1)}`, () => { const a = Array.from({length: N + 1}, (_, i) => f(S.L * i / N)), c = max(...a); return a.map(v => v / c); });
    const s = g.createRadialGradient(S.cx, S.cy, 0, S.cx, S.cy, S.rad), rgb = mode === 'P' ? '230,120,30' : '150,52,150';
    V.forEach((v, i) => s.addColorStop(i / N, `rgba(${rgb},${(.82 * (mode === 'P' ? v : sqrt(v))).toFixed(3)})`));
    g.beginPath(); g.arc(S.cx, S.cy, S.rad, 0, TAU); g.fillStyle = s; g.fill();
  };
  const specks = (g, m, S, F, n, c, o = {}) => { const r = m.small ? 1.3 : 2.1; for (let i = 0; i < n; i++) { const d = F[i] * (o.flat ? 1 : sqrt(max(0, 1 - (2 * LOT[i] - 1) ** 2))) * S.k; if (d > S.rad) continue; pen.dot(g, S.cx + d * cos(ANG[i]), S.cy + d * sin(ANG[i]), r, o.col ? o.col(F[i]) : c); } };

  /* 그래프 자리: 가로는 거리 */
  const plot = (g, m, R, o) => {
    const {small} = m, x0 = R.x + (small ? 10 : 26), x1 = R.x + R.w - (small ? 8 : 24), b = R.y + R.h - (small ? 22 : 42), t = R.y + (o.pad ?? (small ? 32 : 62)), X = v => x0 + (x1 - x0) * (v - (o.a || 0)) / (o.L - (o.a || 0)), Y = v => b - (b - t) * v / o.top;
    if (!o.bare) card(g, R);
    const px = small ? 13 : 14, unit = small ? 'a₀' : '핵에서 잰 거리 (a₀)', uw = pen.wide(g, unit, px, 500);
    pen.line(g, [[x0, b], [x1, b]], '#8b97a2', 1.8);
    for (let v = o.a || 0; v <= o.L + .001; v += o.tick) { if (X(v) > x1 - uw - (small ? 8 : 16)) break; pen.line(g, [[X(v), b], [X(v), b + (small ? 4 : 6)]], '#8b97a2', 1.4); say(g, trim(v, 1), X(v), b + (small ? 13 : 20), px); }
    say(g, unit, x1, b + (small ? 13 : 20), px, {al: 'right'});
    return {X, Y, b, t, x0, x1, R, L: o.L, top: o.top};
  };
  const curve = (g, m, V, f, c, o = {}) => { const to = min(V.L, o.to ?? V.L), P = path(r => [V.X(r), V.Y(f(r))], o.from || 0, to, o.n || 220); if (o.fill) pen.area(g, [[P[0][0], V.b], ...P, [P[P.length - 1][0], V.b]], o.fill); if (o.line !== 0) pen.line(g, P, c, (m.small ? 2.2 : 3.6) * (o.wd || 1), o.dash); return P[P.length - 1]; };
  const bar = (g, m, V, a, b, v, c) => { const x = V.X(a), w = V.X(b) - x, y = V.Y(v); pen.box(g, x + .6, y, max(1, w - 1.2), max(0, V.b - y), m.small ? 1 : 2, c); };
  const p1 = r => 4 * r * r * exp(-2 * r);

  /* 1. 예상: 단면의 점 → 1000번 잰 거리의 막대 */
  const guess = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small} = m, R = area(m), T = show ? 9 : 8, u = still ? 6 : m.t % T, al = still ? 1 : clamp((T - u) / .5, 0, 1), n = clamp(round(1000 * clamp((u + .25) / 5.6, 0, 1) ** 1.3), 1, 1000);
    if (!show) {
      card(g, R); const S = seat(m, R, 2.9);
      g.save(); g.globalAlpha = al; specks(g, m, S, SLICE, n, 'rgba(160,58,148,.7)', {flat: 1}); g.restore();
      core(g, m, S.cx, S.cy); head(g, m, R, small ? '얇은 단면에 찍힌 전자의 자리' : '핵을 지나는 얇은 단면에서 전자를 찾은 자리');
      return;
    }
    const [L, Q] = cut(R, .44, m), S = seat(m, L, 3.6), F = finds(0); card(g, L);
    g.save(); g.globalAlpha = al; specks(g, m, S, F, n, 'rgba(160,58,148,.6)'); g.restore(); core(g, m, S.cx, S.cy); head(g, m, L, small ? '찾은 자리' : '원자 전체에서 찾은 자리');
    const V = plot(g, m, Q, {L: 5, top: 148, tick: 1}), B = new Array(20).fill(0); for (let i = 0; i < n; i++) { const k = floor(F[i] * 4); if (k < 20) B[k]++; }
    g.save(); g.globalAlpha = al; B.forEach((c, i) => bar(g, m, V, i / 4, (i + 1) / 4, c, i === 3 || i === 4 ? PR : 'rgba(217,100,12,.5)')); g.restore();
    head(g, m, Q, small ? `${n}번 잰 거리` : `${n}번 잰 거리를 모은 막대`, PRT);
  };
  /* 2. 같은 크기의 상자를 옮기며 밀도를 센다 */
  const probe = (g, w, h, m) => {
    room(g, w, h, m);
    const {small} = m, R = area(m), [L, Q] = cut(R, .48, m), r = still ? 1 : key(m.t, [[0, 0], [1, 0], [4.4, 2.4], [6, 2.4], [8, 0]]), S = seat(m, L, 2.9), a = .4 * S.k;
    card(g, L); specks(g, m, S, SLICE, 1000, 'rgba(160,58,148,.6)', {flat: 1}); core(g, m, S.cx, S.cy);
    g.strokeStyle = C.ink; g.lineWidth = small ? 2 : 3; g.beginPath(); g.roundRect(S.cx + r * S.k - a / 2, S.cy - a / 2, a, a, 3); g.stroke();
    head(g, m, L, small ? '같은 크기의 상자' : '같은 크기의 상자를 옮겨요');
    const V = plot(g, m, Q, {L: 3, top: .33, tick: 1}), f = x => exp(-2 * x) / PI; curve(g, m, V, f, DEN, {fill: 'rgba(160,58,148,.12)'});
    pen.line(g, [[V.X(r), V.b], [V.X(r), V.Y(f(r))]], DEN, 1.6, [4, 4]); pen.dot(g, V.X(r), V.Y(f(r)), small ? 5 : 8, DEN);
    head(g, m, Q, small ? '밀도 |ψ|²' : '상자 하나에서 발견될 확률: 밀도 |ψ|²', DEN);
  };
  /* 3. 껍질의 넓이를 펼친다 */
  const globe = (g, S, r, c) => {
    const R = r * S.k, s = g.createRadialGradient(S.cx - R * .35, S.cy - R * .4, R * .1, S.cx, S.cy, R); s.addColorStop(0, 'rgba(226,244,230,.96)'); s.addColorStop(1, 'rgba(122,190,142,.9)');
    g.beginPath(); g.arc(S.cx, S.cy, R, 0, TAU); g.fillStyle = s; g.fill(); ring(g, S.cx, S.cy, R, c, 2);
    g.strokeStyle = 'rgba(31,110,66,.45)'; g.lineWidth = 1.2;
    for (const a of [-.62, -.3, 0, .3, .62]) { const q = sqrt(1 - a * a); g.beginPath(); g.ellipse(S.cx, S.cy + a * R, q * R, q * R * .16, 0, 0, PI); g.stroke(); }
    for (const a of [0, .5, .87]) { g.beginPath(); g.ellipse(S.cx, S.cy, max(.1, a * R), R, 0, 0, TAU); g.stroke(); }
  };
  const spread = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), [L, Q] = cut(R, .5, m), r = still ? 2 : key(m.t, [[0, .5], [.7, .5], [2, 1], [3, 1], [4.8, 2], [7.4, 2], [8.6, .5]]), S = seat(m, L, 2.25);
    card(g, L); globe(g, S, r, AR); head(g, m, L, `거리 ${num(r, 1)}a₀인 껍질`, DIST);
    card(g, Q); const O = seat(m, Q, 2.25), a = O.rad * 2 / 4.3, n = 2 * r, x = O.cx - a * 2, y = O.cy + a * 2;
    pen.box(g, x, y - n * a, n * a, n * a, 2, 'rgba(31,138,76,.22)');
    for (let i = 0; i <= 4; i++) { if (i > n + .01) break; pen.line(g, [[x + i * a, y], [x + i * a, y - n * a]], AR, small ? 1.2 : 2); pen.line(g, [[x, y - i * a], [x + n * a, y - i * a]], AR, small ? 1.2 : 2); }
    pen.line(g, [[x, y - n * a], [x + n * a, y - n * a], [x + n * a, y]], AR, small ? 2 : 3);
    head(g, m, Q, small ? `넓이 ${num(M.area(r), 1)}a₀²` : `납작하게 펼친 넓이 4πr² = ${num(M.area(r), 1)}a₀²`, AR);
  };
  /* 4. 껍질을 벗겨 막대로 세운다 */
  const peel = (g, w, h, m) => {
    room(g, w, h, m);
    const {small} = m, R = area(m), [L, Q] = cut(R, .46, m), S = seat(m, L, 4.15), N = 16, d = .25, gap = .36, fly = .9, T = 9.4, t = still ? 8 : m.t % T, al = still ? 1 : clamp((T - t) / .5, 0, 1);
    card(g, L); haze(g, S, 0, 1, 'D'); core(g, m, S.cx, S.cy, .8);
    const V = plot(g, m, Q, {L: 4.15, top: .6, tick: 1});
    head(g, m, L, small ? '껍질 벗기기' : '핵에서부터 한 겹씩 벗겨요'); head(g, m, Q, small ? '껍질마다 막대' : '껍질에서 발견될 확률', PRT);
    g.save(); g.globalAlpha = al;
    for (let i = 0; i < N; i++) {
      const u = (t + .3 - i * gap) / fly; if (u <= 0) break;
      const r = (i + .5) * d, v = p1(r), top = i === 3 || i === 4;
      if (u >= 1) { bar(g, m, V, i * d, (i + 1) * d, v, top && t > N * gap + .4 ? PR : 'rgba(217,100,12,.55)'); continue; }
      const k = u * u * (3 - 2 * u), hw = (V.X(d) - V.X(0)) / 2, x = V.X(r), y0 = V.b - hw, y1 = min(y0 - 1, V.Y(v) + hw), Pt = []; for (let j = 0; j <= 48; j++) { const a = j / 48 * TAU, q = 1 - abs(j / 24 - 1); Pt.push([mix(S.cx + r * S.k * sin(a), x, k), mix(S.cy + r * S.k * cos(a), mix(y0, y1, q), k)]); }
      pen.line(g, Pt, PR, mix(d * S.k * .8, max(2, V.X(d) - V.X(0) - 1.2), k));
    }
    g.restore();
  };
  /* 5. 두 비율이 비기는 곳 */
  const tie = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), [L, Q] = cut(R, .54, m), r = still ? 1 : key(m.t, [[0, .55], [.8, .55], [2.6, 2.2], [3.4, 2.2], [4.8, 1], [8, 1], [9, .55]]);
    const V = plot(g, m, L, {L: 3.4, top: .6, tick: 1}); curve(g, m, V, p1, PR, {fill: 'rgba(217,100,12,.16)'});
    const s = p1(r) * (2 / r - 2), dx = .42 / (1 + .9 * abs(s)), y = p1(r); pen.line(g, [[V.X(r - dx), V.Y(y - s * dx)], [V.X(r + dx), V.Y(y + s * dx)]], C.ink, small ? 2 : 3); pen.line(g, [[V.X(r), V.b], [V.X(r), V.Y(y)]], DIST, 1.6, [4, 4]); pen.dot(g, V.X(r), V.Y(y), small ? 5 : 8, PRT);
    head(g, m, L, `거리 ${num(r, 2)}a₀`, DIST);
    card(g, Q); const mid = Q.y + Q.h * .54, un = Q.h * (small ? .085 : .088), x1 = Q.x + Q.w * .3, x2 = Q.x + Q.w * .7, bw = Q.w * .24, up = 2 / r, dn = 2;
    pen.box(g, x1 - bw / 2, mid - up * un, bw, up * un, 3, 'rgba(31,138,76,.72)'); pen.box(g, x2 - bw / 2, mid, bw, dn * un, 3, 'rgba(160,58,148,.72)'); pen.line(g, [[Q.x + 12, mid], [Q.x + Q.w - 12, mid]], '#8b97a2', 1.8);
    say(g, '넓이', x1, mid + (small ? 12 : 20), small ? 13 : 16, {c: AR, w: 600}); say(g, '밀도', x2, mid - (small ? 12 : 20), small ? 13 : 16, {c: DEN, w: 600});
    say(g, '+' + num(up, 1), x1, mid - up * un - (small ? 9 : 14), small ? 13 : 16, {c: AR, w: 600}); say(g, '−2.0', x2, mid + dn * un + (small ? 11 : 16), small ? 13 : 16, {c: DEN, w: 600});
    head(g, m, Q, small ? '바뀌는 비율' : '조금 나갈 때 바뀌는 비율 (1/a₀)'); say(g, abs(r - 1) < .03 ? '비겼어요' : r < 1 ? '넓이가 이겨요' : '밀도가 이겨요', Q.x + Q.w / 2, Q.y + Q.h - (small ? 12 : 22), small ? 13 : 17, {w: 600, c: abs(r - 1) < .03 ? PRT : C.ink});
  };
  /* 6. 막대를 널빤지에 얹어 받친다 */
  const plank = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), f = still ? 1.5 : key(m.t, [[0, 1], [2.2, 1], [3.8, 1.5], [8, 1.5], [9, 1]]), tilt = .2 * clamp((1.5 - f) * 2, 0, 1), L = 5.5, x0 = R.x + R.w * .06, k = R.w * .88 / L, b = R.y + R.h * (small ? .68 : .7), hi = R.h * (small ? .42 : .46), d = .25;
    card(g, R); const px = x0 + f * k;
    g.save(); g.translate(px, b); g.rotate(tilt); g.translate(-px, -b);
    for (let i = 0; i < L / d; i++) { const r = (i + .5) * d, v = p1(r) / .55 * hi; pen.box(g, x0 + i * d * k + .8, b - v, d * k - 1.6, v, small ? 1 : 2, i === 3 || i === 4 ? PR : 'rgba(217,100,12,.5)'); }
    pen.box(g, x0 - 6, b, L * k + 12, small ? 5 : 9, 3, '#a98353'); g.restore();
    const th = small ? 5 : 9, q = small ? 13 : 24; pen.area(g, [[px, b + th], [px - q, b + th + q * 1.5], [px + q, b + th + q * 1.5]], DIST);
    const ty = R.y + R.h - (small ? 11 : 24); say(g, f < 1.02 ? '1a₀를 받침' : f > 1.48 ? '1.5a₀를 받침' : `${num(f, 2)}a₀`, px, min(ty, b + th + q * 1.5 + (small ? 10 : 20)), small ? 13 : 17, {c: DIST, w: 600});
    head(g, m, R, f > 1.48 ? '평균 거리에서 받치면 나란해요' : f < 1.02 ? (small ? '가장 높은 곳을 받치면 기울어요' : '가장 높은 막대를 받치면 먼 쪽으로 기울어요') : '받침을 밖으로 옮겨요');
  };
  /* 7. 바꿔 보기와 문제 1: 껍질을 끌어 본다 */
  const OF = [0, 2, 5], RNG = [5, 13, 18.5], st = s => OF[clamp(round(s.st), 0, 2)], q1 = s => M.ST[st(s)], PT = [.6, .22, .13];
  const view = s => { const a = clamp(s.st, 0, 2), i = floor(a), L = mix(RNG[i], RNG[min(2, i + 1)], a - i); return max(L, s.r * 1.16); };
  const lay = m => { const R = area(m), [L, Q] = cut(R, .46, m); return {L, Q, S: seat(m, L, view(m.s))}; };
  const handle = m => { const {S} = lay(m), r = (m.mem.v ?? m.s.r) * S.k, a = -.7; return {id: 'r', x: S.cx + r * cos(a), y: S.cy + r * sin(a), r: 32}; };
  const explore = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, s, ui, mem} = m, {L, Q, S} = lay(m), o = st(s), q = M.ST[o], r = mem.v ?? s.r, Lx = view(s), f = x => M.P(q.n, q.l, x);
    card(g, L); haze(g, S, o, 1, 'D'); core(g, m, S.cx, S.cy, .8); ring(g, S.cx, S.cy, r * S.k, DIST, small ? 2.4 : 4); head(g, m, L, small ? `${q.k}의 밀도` : `${q.k}의 밀도와 껍질 하나`, DEN);
    const H = handle(m); pen.knob(g, H.x, H.y, DIST, '', m.hot === 'r' || m.hold === 'r', small ? 10 : 14);
    const V = plot(g, m, Q, {L: Lx, top: PT[clamp(round(s.st), 0, 2)] * (ui.hunt ? 1.15 : 1), tick: Lx < 7 ? 1 : Lx < 14 ? 2 : 4}), d = o ? .5 : .25;
    if (ui.hunt) { for (const v of mem.seen || []) bar(g, m, V, max(0, v - .25), v + .25, f(v), 'rgba(217,100,12,.42)'); bar(g, m, V, max(0, r - .25), r + .25, f(r), PR); head(g, m, Q, small ? '지나간 껍질' : '지나간 껍질의 막대가 남아요', PRT); return; }
    for (let i = 0; i * d < Lx - d / 2; i++) bar(g, m, V, i * d, min(Lx, (i + 1) * d), f((i + .5) * d), 'rgba(217,100,12,.3)');
    curve(g, m, V, f, PR); pen.line(g, [[V.X(r), V.b], [V.X(r), V.Y(f(r))]], DIST, small ? 2 : 3); pen.dot(g, V.X(r), V.Y(f(r)), small ? 5 : 8, DIST);
    head(g, m, Q, small ? '발견될 확률' : '껍질에서 발견될 확률', PRT);
  };
  /* 문제 2: a₀ 안의 넓이 */
  const fill = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), [L, Q] = cut(R, .44, m), S = seat(m, L, 3.4), u = still ? 1 : show ? key(clock(m), [[0, 0], [.5, 0], [3, 1], [7, 1], [8, 0]]) : key(m.t, [[0, 0], [.4, 0], [2.6, 1], [5, 1], [6, 0]]);
    card(g, L); haze(g, S, 0, 1, 'D'); core(g, m, S.cx, S.cy, .8); ring(g, S.cx, S.cy, u * S.k, DIST, small ? 2.4 : 4); head(g, m, L, small ? 'a₀까지' : '핵에서 a₀까지', DIST);
    const V = plot(g, m, Q, {L: 4.2, top: .6, tick: 1}); if (show) curve(g, m, V, p1, PR, {to: max(.01, u), fill: 'rgba(217,100,12,.55)', line: 0}); curve(g, m, V, p1, PR, {fill: 'rgba(217,100,12,.12)'});
    pen.line(g, [[V.X(u), V.b], [V.X(u), V.Y(p1(u))]], DIST, small ? 2 : 3); head(g, m, Q, show ? `여기까지 ${num(M.in1s(u) * 100, 0)}%` : small ? '1s의 확률' : '1s에서 발견될 확률', PRT);
  };
  /* 문제 3: 보어의 궤도인가 */
  const bohr = (g, w, h, m, show) => {
    room(g, w, h, m); const {small} = m, R = area(m);
    if (!show) { card(g, R); const S = seat(m, R, 1.35), a = still ? -.7 : m.t * 1.5; ring(g, S.cx, S.cy, S.k, GREY, small ? 2 : 3); core(g, m, S.cx, S.cy, 1.6); pen.line(g, [[S.cx + (small ? 7 : 12), S.cy], [S.cx + S.k - 2, S.cy]], DIST, 1.8, [5, 4]); say(g, 'a₀', S.cx + S.k * .5, S.cy - (small ? 10 : 15), small ? 14 : 18, {c: DIST, w: 600}); pen.ball(g, S.cx + S.k * cos(a), S.cy + S.k * sin(a), small ? 6 : 10, '#2f6fd0'); head(g, m, R, small ? '이렇게 돌까요?' : '전자가 이렇게 원을 돌까요?'); return; }
    const [L, Q] = cut(R, .5, m), F = finds(0), T = 8, u = still ? 6 : clock(m) % T, al = still ? 1 : clamp((T - u) / .5, 0, 1), n = clamp(round(1000 * clamp((u + .2) / 4.6, 0, 1)), 1, 1000), S = seat(m, L, 3.6); let out = 0; for (let i = 0; i < n; i++) if (F[i] > 1) out++;
    card(g, L); const col = r => (r > 1 ? 'rgba(217,100,12,.72)' : 'rgba(47,111,208,.7)'); g.save(); g.globalAlpha = al; specks(g, m, S, F, n, 0, {flat: 1, col}); g.restore(); ring(g, S.cx, S.cy, S.k, C.ink, small ? 1.8 : 2.6); core(g, m, S.cx, S.cy, .8); head(g, m, L, small ? '거리만 맞게 찍음' : '거리는 그대로, 방향은 평면에 폈어요');
    card(g, Q); const b = Q.y + Q.h - (small ? 24 : 46), t = Q.y + (small ? 50 : 86), bw = Q.w * .26; g.save(); g.globalAlpha = al; [[n - out, .28, 'a₀ 안', DIST], [out, .72, 'a₀ 밖', PRT]].forEach(([v, x, k, c]) => { const X = Q.x + Q.w * x, y = b - (b - t) * v / 700; pen.box(g, X - bw / 2, y, bw, b - y, 3, c); say(g, `${v}번`, X, y - (small ? 10 : 16), small ? 13 : 17, {c, w: 600}); }); g.restore();
    say(g, 'a₀ 안', Q.x + Q.w * .28, b + (small ? 12 : 22), small ? 13 : 16); say(g, 'a₀ 밖', Q.x + Q.w * .72, b + (small ? 12 : 22), small ? 13 : 16); pen.line(g, [[Q.x + 12, b], [Q.x + Q.w - 12, b]], '#8b97a2', 1.8); head(g, m, Q, small ? `${n}번 가운데` : `${n}번 찾은 가운데`);
  };

  const dens = s => M.D(q1(s).n, q1(s).l, s.r), prob = s => M.P(q1(s).n, q1(s).l, s.r) * 10, ON = ['r', 'st'];
  const d4 = v => (v >= .01 ? num(v, 3) : num(v, 5));
  const steps1 = {
    k: '거리', nick: '가장 잘 발견되는 거리', s: {r: 1, st: 0}, b: {r: 1, st: 0}, act: 'r', cols: '1fr 1.1fr 1.15fr',
    n: {
      r: {i: 1, at: [0, 0], n: '핵에서 잰 거리', u: 'a₀', d: 1, fmt: v => trim(v, 1), min: 0, max: 16, step: .5, x0: 0, c: DIST, tag: () => ''},
      st: {i: 1, at: [0, 1], n: '전자의 상태', opts: ['1s', '2p', '3d'], c: GREY},
      D: {at: [1, 0], n: '밀도 |ψ|²', u: '/a₀³', c: DEN, f: dens, fmt: v => d4(v), tag: () => '', lo: () => 0, e: () => '방향을 평균한 값'},
      A: {at: [1, 1], n: '껍질의 넓이', u: 'a₀²', d: 1, c: AR, f: s => M.area(s.r), tag: () => '', e: s => `4π × (${tint(DIST, trim(s.r, 1))})²`},
      P: {at: [2, .5], n: '발견될 확률', u: '%', d: 2, c: PR, t: PRT, f: prob, tag: () => '', lo: () => 0, e: s => `${tint(DEN, d4(dens(s)))} × ${tint(AR, num(M.area(s.r), 1))} × 두께 0.1`},
    },
    l: [['r', 'D', '멀면 줄어요'], ['r', 'A'], ['st', 'D'], ['D', 'P', '곱하기'], ['A', 'P', '곱하기']],
    steps: [
      {
        k: '예상', h: '전자를 1000번 찾으면<br>어느 거리에서 가장 많이 나올까요?', p: '에너지가 가장 낮은 1s 상태의 수소예요. 단면을 보면 점은 핵 둘레에 가장 빽빽해요. 찾을 때마다 핵에서 잰 거리를 적으면 어떤 거리가 가장 많을까요?',
        s: {r: 1, st: 0}, show: [], lit: [], fix: 1, ui: {guess: 1}, ask: ['핵 바로 옆', '핵에서 조금 떨어진 곳', '어느 거리나 똑같다'],
        a: {h: '핵에서 조금 떨어진<br>1a₀ 둘레가 가장 많아요', show: [], ui: {guess: 2}, p: ['점은 핵 둘레가 가장 빽빽해요. 그런데 거리를 적어 모으면 핵 바로 옆은 아주 적어요. a₀는 0.0529 nm예요.', '맞아요. 점은 핵 둘레가 가장 빽빽한데도, 거리를 모으면 핵 바로 옆은 아주 적어요. a₀는 0.0529 nm예요.', '막대의 높이가 서로 많이 달라요. 1a₀ 둘레에서 가장 높아요. a₀는 0.0529 nm예요.']},
        go: '왜 그럴까요?',
      },
      {
        k: '밀도', h: '같은 크기로 재면<br>핵 바로 옆이 가장 잘 나와요', p: '작은 상자를 핵에서 밖으로 옮기며 그 안의 점을 세요. 상자가 멀어질수록 점이 줄어요. 이것이 파동 함수의 제곱, 곧 <b>확률 밀도</b>예요. 1a₀마다 약 7분의 1이 돼요.',
        s: {r: 1, st: 0}, show: ['D'], lit: ['r', 'D'], fix: 1, ui: {probe: 1},
      },
      {
        k: '넓이', h: '거리가 2배가 되면<br>껍질은 4배로 넓어져요', p: '핵에서 거리가 같은 곳을 모두 모으면 공 껍질이에요. 껍질을 납작하게 펴 보면 4πr²만큼 넓어요. 멀리 있는 껍질일수록 전자를 찾을 자리가 많아요.',
        s: {r: 2, st: 0}, b: {r: 1, st: 0}, show: ['D', 'A'], lit: ['r', 'A'], fix: 1, ui: {spread: 1},
      },
      {
        k: '막대', h: '껍질을 하나씩 벗겨<br>막대로 세워요', p: '막대의 높이는 <b>밀도 × 껍질의 넓이</b>예요. 핵 바로 옆은 밀도가 커도 껍질이 너무 작고, 아주 먼 곳은 껍질이 커도 밀도가 거의 없어요. 그래서 그 사이에서 가장 높아요.',
        s: {r: 1, st: 0}, show: ['D', 'A', 'P'], lit: ['D', 'A', 'P'], fix: 1, ui: {peel: 1},
      },
      {
        k: '비김', h: '넓이가 느는 비율과<br>밀도가 주는 비율이 a₀에서 비겨요', p: '조금 밖으로 나갈 때 넓이는 2/r의 비율로 늘고, 밀도는 2/a₀의 비율로 줄어요. 둘이 같아지는 곳은 r\u00a0=\u00a0a₀예요. 보어가 구한 궤도 반지름과 같은 값이라 <b>보어 반지름</b>이라고 해요.',
        s: {r: 1, st: 0}, show: ['D', 'A', 'P'], lit: ['r', 'P'], fix: 1, ui: {tie: 1},
      },
      {
        k: '평균', h: '평균 거리는 1.5a₀로<br>가장 잘 나오는 곳보다 멀어요', p: '막대를 널빤지에 얹고 한 점으로 받쳐 봐요. 먼 쪽으로 꼬리가 길어서 1a₀를 받치면 기울고, 1.5a₀를 받쳐야 나란해요. 이 받침 자리가 평균 거리예요.',
        s: {r: 1.5, st: 0}, show: ['D', 'A', 'P'], lit: ['r', 'P'], fix: 1, ui: {plank: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const q = q1(s), t = M.top(q.n, q.l); return abs(s.r - t) < .01 ? `${q.k} 전자는 ${trim(t, 1)}a₀에서<br>가장 잘 발견돼요` : `${q.k}에서 ${trim(s.r, 1)}a₀ 껍질의 확률은<br>${num(prob(s), 2)}%예요`; }, p: '파란 껍질을 끌거나 막대를 움직여 보세요. 가장 잘 발견되는 거리는 1s, 2p, 3d에서 1, 4, 9a₀로 보어의 궤도와 같아요. 숫자는 두께 0.1a₀인 껍질의 확률이에요. <b>P(r) = r²|R|²</b>',
        s: {r: 1, st: 0}, b: {r: 1, st: 0}, ui: {free: 1, grip: 1, sway: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '2p 전자가 가장 잘 발견되는<br>껍질을 찾아보세요', p: '2p의 확률은 r⁴ × e^(−r/a₀)에 비례해요. 껍질을 끌어 막대가 가장 높은 거리에 두고 확인을 누르세요.',
            s: {r: 1.5, st: 1}, b: {r: 1.5, st: 1}, act: 'r', show: [], lit: ['r'], fix: ['st'], ui: {free: 1, grip: 1, hunt: 1}, after: {hunt: 0}, btn: '확인',
            ok: ({s}) => s.r === 4, yes: '맞았어요.<br>4a₀예요', yp: 'r⁴이 느는 비율은 4/r, 지수 함수가 주는 비율은 1/a₀예요. 둘이 같은 곳은 r = 4a₀로, 보어의 둘째 궤도 반지름 n²a₀와 같아요.',
            no: ({s}) => (s.r < 4 ? '아직 밖으로 나갈수록 막대가 높아져요.' : '가장 높은 곳을 지나쳤어요. 막대가 다시 낮아지고 있어요.'),
          },
          {
            h: '1s 전자가 a₀ 안에서<br>발견될 확률은?', p: '핵에서 거리 r까지의 확률을 모두 더하면 1 − (1 + 2x + 2x²)e^(−2x)예요. x는 r ÷ a₀이고, e⁻²은 약 0.135예요.',
            s: {r: 1, st: 0}, b: {r: 1, st: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {fill: 1}, after: {fill: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['약 32%', '50%', '약 68%'], ok: 0,
            yes: '맞았어요. 약 32%예요', yp: 'x = 1을 넣으면 1 − 5e⁻² = 1 − 0.677 = 0.323이에요. 가장 잘 발견되는 거리보다 안쪽이 오히려 적어요.',
            why: ['', '가장 높은 곳이 가운데는 아니에요. 봉우리의 왼쪽과 오른쪽 넓이를 견주어 보세요.', '5e⁻²만 셈한 값이에요. 그건 a₀ 밖에서 발견될 확률이에요.'],
          },
          {
            h: '그럼 전자는 반지름 a₀인<br>원을 따라 돌까요?', p: '가장 잘 발견되는 거리가 보어의 궤도 반지름과 꼭 같아요. 그렇다면 보어의 그림이 그대로 맞는 걸까요?',
            s: {r: 1, st: 0}, b: {r: 1, st: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {bohr: 1}, after: {bohr: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['a₀인 원 위에만 있다', '여러 거리에서 발견된다', '늘 a₀ 안쪽에 있다'], ok: 1,
            yes: '맞았어요.<br>여러 거리에서 발견돼요', yp: '약 68%는 a₀보다 먼 곳에서 나와요. a₀는 확률이 가장 큰 거리일 뿐이에요. 게다가 1s는 각운동량이 0이라 도는 운동도 아니에요.',
            why: ['그렇다면 1000번 찾은 거리가 모두 a₀여야 해요. 처음에 모은 막대는 어땠나요?', '', '앞 문제에서 a₀ 안쪽은 약 32%였어요.'],
          },
        ],
      },
    ],
    enter(m) { Object.assign(m.mem, {own: 0, t0: 0, seen: [], v: null}); },
    touch(m) { m.mem.own = 1; m.mem.v = null; },
    grab(m) { m.mem.own = 1; m.mem.v = null; },
    tick(m) { const q = m.mem; if (!q.seen) q.seen = []; q.v = m.ui.sway && !still && !q.own && !m.hold && !m.tw ? max(.05, m.s.r + (1 - cos((m.t - .3) * 1.1)) * .5 * (q1(m.s).n === 1 ? 1.4 : 3) * clamp(m.t - .3, 0, 1)) : null; if (m.ui.hunt && !m.tw && !q.seen.includes(m.s.r)) { q.seen.push(m.s.r); m.dirty = true; } },
    knobs(m) { return m.ui.grip ? [handle(m)] : []; },
    pull(m, id, x, y) { const {S} = lay(m), d = sqrt((x - S.cx) ** 2 + (y - S.cy) ** 2) / S.k; m.mem.own = 1; m.mem.v = null; m.set({r: clamp(round(d * 2) / 2, 0, 16)}, 'r'); },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.guess) return guess(g, w, h, m, ui.guess > 1);
      if (ui.probe) return probe(g, w, h, m);
      if (ui.spread) return spread(g, w, h, m);
      if (ui.peel) return peel(g, w, h, m);
      if (ui.tie) return tie(g, w, h, m);
      if (ui.plank) return plank(g, w, h, m);
      if (ui.fill) return fill(g, w, h, m, ui.fill > 1);
      if (ui.bohr) return bohr(g, w, h, m, ui.bohr > 1);
      explore(g, w, h, m);
    },
  };

  /* ═════ 2. 마디와 모양 ═════ */
  const oi = s => clamp(round(s.o), 0, 5), q2 = s => M.ST[oi(s)], S2C = DEN, P2C = DIST, zz = s => +s.Z.toFixed(2);
  const nodesOf = (o, Z) => kept(`n${o}|${Z}`, () => M.nodes(M.ST[o].n, M.ST[o].l, Z)), topOf = (o, Z) => kept(`t${o}|${Z}`, () => M.top(M.ST[o].n, M.ST[o].l, Z)), innOf = (o, Z) => kept(`i${o}|${Z}`, () => 100 * M.within(M.ST[o].n, M.ST[o].l, 1, Z));
  const PP = (o, Z = 1) => r => M.P(M.ST[o].n, M.ST[o].l, r, Z), pc = v => (v >= 10 ? num(v, 0) : v >= 1 ? num(v, 1) : v >= .1 ? num(v, 2) : num(v, 3));
  /* 1. 예상: 평균은 2p 가 가까운데 핵 곁은? */
  const near2 = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small} = m, R = area(m), T = show ? 8 : 6, u = still ? 4.5 : m.t % T, al = still ? 1 : clamp((T - u) / .5, 0, 1);
    cut(R, .5, m).forEach((K, i) => {
      const o = i + 1, c = i ? P2C : S2C, nm = M.ST[o].k, S = seat(m, K, show ? 1.3 : 7.4); card(g, K);
      if (!show) { const r = M.mean(2, i) * clamp(.08 + u / 2.6, 0, 1) ** .7; pen.line(g, [[S.cx, S.cy], [S.cx + r * S.k, S.cy]], c, 2, [5, 4]); ring(g, S.cx, S.cy, r * S.k, c, small ? 2.4 : 4); ring(g, S.cx, S.cy, S.k, C.ink, small ? 1.6 : 2.4); core(g, m, S.cx, S.cy, .8); head(g, m, K, small ? `${nm}의 평균 ${6 - i}a₀` : `${nm}의 평균 거리 ${6 - i}a₀`, c); fine(g, m, K, small ? '검은 원은 a₀' : '가운데의 검은 원이 a₀예요'); return; }
      const F = finds(o), n = clamp(round(1000 * clamp((u + .3) / 5, 0, 1)), 1, 1000); let k = 0;
      ring(g, S.cx, S.cy, S.k, C.ink, small ? 1.8 : 2.8); g.save(); g.globalAlpha = al; for (let j = 0; j < n; j++) if (F[j] <= 1) { k++; pen.dot(g, S.cx + F[j] * S.k * cos(ANG[j]), S.cy + F[j] * S.k * sin(ANG[j]), small ? 2.6 : 4.5, c); } g.restore();
      core(g, m, S.cx, S.cy); head(g, m, K, small ? `${nm}: ${k}번` : `${nm}: a₀ 안에서 ${k}번`, c); fine(g, m, K, small ? `${n}번 가운데` : `${n}번 찾은 가운데`);
    });
  };
  /* 2. 2s 를 이어 그린다 */
  const trace = (g, w, h, m) => {
    room(g, w, h, m);
    const {small} = m, R = area(m), [L, Q] = cut(R, .42, m), to = still ? 14 : key(m.t, [[0, .4], [.5, .4], [2.2, 2], [3, 2], [5, 14], [8.4, 14], [9, .4]]), S = seat(m, L, 12);
    card(g, L); haze(g, S, 1, 1, 'P'); core(g, m, S.cx, S.cy, .8); ring(g, S.cx, S.cy, 2 * S.k, NODE, small ? 1.6 : 2.4, [5, 4]); if (to < 12) ring(g, S.cx, S.cy, to * S.k, C.ink, small ? 1.4 : 2); head(g, m, L, small ? '2s의 껍질' : '2s: 짙을수록 잘 발견돼요', PRT);
    const V = plot(g, m, Q, {L: 14, top: .21, tick: 2, pad: Q.h * .58}), z = Q.y + Q.h * (small ? .27 : .25), a = Q.h * .3, f = r => r * M.R(2, 0, r);
    pen.line(g, [[V.x0, z], [V.x1, z]], '#a9b3bd', 1.5); const E = path(r => [V.X(r), z - a * f(r)], 0, to, 200); pen.line(g, E, DEN, small ? 2.4 : 4); pen.dot(g, ...E[200], small ? 4 : 6.5, DEN);
    const B = curve(g, m, V, PP(1), PR, {to, fill: 'rgba(217,100,12,.2)'}); pen.dot(g, ...B, small ? 4 : 6.5, PR);
    if (to >= 1.99) { pen.line(g, [[V.X(2), z], [V.X(2), V.b]], NODE, 1.6, [4, 4]); pen.dot(g, V.X(2), z, small ? 4.5 : 7, NODE); pen.dot(g, V.X(2), V.b, small ? 4.5 : 7, NODE); }
    say(g, small ? '파동 함수 × 거리' : '파동 함수에 거리를 곱한 모양', V.x1, Q.y + (small ? 14 : 26), small ? 13 : 16, {al: 'right', c: DEN, w: 600}); say(g, small ? '제곱' : '제곱한 확률', V.x1, Q.y + Q.h * .62, small ? 13 : 16, {al: 'right', c: PRT, w: 600});
  };
  /* 3. 여섯 상태 */
  const six = (g, w, h, m) => {
    room(g, w, h, m);
    const {small} = m, R = area(m), on = still ? 3 : floor(m.t / 1.5) % 6, gp = small ? 5 : 12, cw = (R.w - gp * 2) / 3, ch = (R.h - gp * 2) / 3, u = still ? 1 : clamp((m.t % 1.5) / .9, 0, 1);
    M.ST.forEach((q, o) => {
      const K = {x: R.x + q.l * (cw + gp), y: R.y + (q.n - 1) * (ch + gp), w: cw, h: ch}, L = q.n * q.n * 2.75, hit = o === on, b = K.y + K.h - (small ? 8 : 16), t = K.y + (small ? 24 : 42), x0 = K.x + (small ? 7 : 16), x1 = K.x + K.w - (small ? 7 : 16), X = r => x0 + (x1 - x0) * r / L, c = PP(o)(topOf(o, 1)), Y = r => b - (b - t) * PP(o)(r) / c, N = q.n - q.l - 1;
      card(g, K, hit ? '#fff8f1' : '#fff'); if (hit) { g.strokeStyle = PR; g.lineWidth = small ? 1.6 : 2.4; g.beginPath(); g.roundRect(K.x + 1, K.y + 1, K.w - 2, K.h - 2, 11); g.stroke(); }
      const A = kept(`s${o}`, () => path(r => [r, 0], 0, L, 140).map(p => p[0])).map(r => [X(r), Y(r)]), k = hit ? max(2, round(140 * u)) : 140;
      pen.area(g, [[x0, b], ...A, [x1, b]], hit ? 'rgba(217,100,12,.14)' : 'rgba(119,131,143,.13)'); pen.line(g, [[x0, b], [x1, b]], '#9aa5b0', 1.4); pen.line(g, hit ? A.slice(0, k + 1) : A, hit ? PR : '#9aa5b0', small ? 2 : 3.2);
      for (const r of nodesOf(o, 1)) if (!hit || r / L <= u) pen.dot(g, X(r), b, small ? 4 : 6.5, NODE);
      say(g, small ? `${q.k}: ${N}개` : `${q.k}: ${q.n} − ${q.l} − 1 = ${N}개`, K.x + (small ? 7 : 16), K.y + (small ? 12 : 23), small ? 13 : 16, {al: 'left', w: 600, c: hit ? PRT : C.ink});
    });
    const tx = R.x + cw + gp + (small ? 4 : 14); pen.dot(g, tx + 5, R.y + ch * (small ? .28 : .32), small ? 4 : 6.5, NODE); say(g, small ? '마디: 확률이 0인 거리' : '마디: 확률이 0인 거리', tx + (small ? 14 : 20), R.y + ch * (small ? .28 : .32), small ? 13 : 16, {al: 'left', c: NODE, w: 600}); say(g, '줄마다 가로 눈금이 달라요', tx, R.y + ch * (small ? .62 : .62), small ? 13 : 15, {al: 'left'});
  };
  /* 4. 유효 퍼텐셜 속의 공(고전으로 그린 비유) */
  const wall = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), lo = 13, u = still ? .17 : m.t / 5;
    cut(R, .5, m).forEach((K, l) => {
      const V = plot(g, m, K, {L: 9, top: lo + 3, tick: 2, pad: small ? 30 : 56}), c = l ? P2C : S2C, f = r => M.veff(l, r) + lo, y = V.Y(lo - 3.4), r = M.swing(2, l, u), a = M.swing(2, l, 0), b = M.swing(2, l, .5), br = small ? 6 : 10;
      inside(g, {x: V.x0, y: V.t - (small ? 2 : 6), w: V.x1 - V.x0, h: V.b - V.t + (small ? 2 : 6)}, () => { const Pt = path(x => [V.X(x), V.Y(clamp(f(x), -3, lo + 9))], .05, 9, 320); pen.area(g, [[V.x0, l ? V.t - 30 : V.b + 30], ...(l ? [] : []), ...Pt, [V.x1, V.b + 30], [V.x0, V.b + 30]], 'rgba(119,131,143,.16)'); pen.line(g, Pt, '#5f7690', small ? 2.2 : 3.6); });
      pen.line(g, [[V.X(a), y], [V.X(b), y]], EN2, small ? 2 : 3.2); pen.ball(g, max(V.X(r), V.x0 + br * .6), y, br, c);
      if (l) pen.line(g, [[V.X(a), y + br + 2], [V.X(a), V.b]], NODE, 1.6, [4, 4]);
      head(g, m, K, small ? (l ? '2p: 벽이 막아요' : '2s: 핵까지 가요') : l ? '2p: 1.17a₀에서 되돌아와요' : '2s: 막는 벽이 없어 핵까지 가요', c);
      if (!small) say(g, '에너지 −3.40 eV', V.X(l ? 4.4 : 5), y - 24, 14, {c: EN2, w: 600});
    });
  };
  const EN2 = '#1f8a4c';
  /* 5. 핵 가까이를 확대한다 */
  const zoom = (g, w, h, m) => {
    room(g, w, h, m);
    const {small} = m, R = area(m), k = still ? 1 : key(m.t, [[0, 0], [1.2, 0], [3.6, 1], [8, 1], [9, 0]]), L = 13 * (1.7 / 13) ** k, a2 = PP(1), b2 = PP(2), top = max(...path(r => max(a2(r), b2(r)), 0, L, 60)) * 1.03, V = plot(g, m, R, {L, top, tick: L > 6 ? 2 : L > 3 ? 1 : .5, pad: small ? 46 : 78});
    for (const [o, c, f] of [[2, P2C, 'rgba(35,96,196,.5)'], [1, S2C, 'rgba(160,58,148,.45)']]) { curve(g, m, V, PP(o), c, {to: min(1, L), fill: f, line: 0, n: 80}); curve(g, m, V, PP(o), c); }
    pen.line(g, [[V.X(1), V.b], [V.X(1), V.t - (small ? 4 : 10)]], C.ink, 1.6, [5, 4]); say(g, 'a₀', V.X(1) + (small ? 6 : 10), V.t + (small ? 2 : 0), small ? 13 : 16, {al: 'left', w: 600, c: C.ink});
    head(g, m, R, k > .98 ? (small ? 'a₀ 안을 확대' : '핵 가까이를 확대했어요') : k < .02 ? '껍질에서 발견될 확률' : '확대하는 중');
    const x = R.x + R.w - (small ? 8 : 16); say(g, small ? '2s: 3.4%' : '2s: a₀ 안에 3.4%', x, R.y + (small ? 13 : 23), small ? 13 : 17, {al: 'right', c: S2C, w: 600}); say(g, small ? '2p: 0.37%' : '2p: a₀ 안에 0.37%', x, R.y + (small ? 30 : 48), small ? 13 : 17, {al: 'right', c: P2C, w: 600});
  };
  /* 6. 리튬: 안쪽 전자 둘이 핵을 가린다 */
  const shade = (g, w, h, m) => {
    room(g, w, h, m);
    const {small} = m, R = area(m), [L, Q] = cut(R, .54, m), E = still ? .35 : m.t / 5.5 * TAU + .8, r = 4 * (1 - cos(E)), e = M.ecc(2, 1), y0L = L.y + (small ? 24 : 44), y1L = L.y + L.h - (small ? 22 : 40);
    card(g, L); const k = min(L.w * .93 / 9.6, (y1L - y0L) / 8.4), cx = L.x + L.w / 2 - 3 * k, cy = (y0L + y1L) / 2 + .5 * k, gr = g.createRadialGradient(cx, cy, 0, cx, cy, 1.5 * k); gr.addColorStop(0, 'rgba(119,131,143,.75)'); gr.addColorStop(.45, 'rgba(119,131,143,.5)'); gr.addColorStop(1, 'rgba(119,131,143,0)'); g.beginPath(); g.arc(cx, cy, 1.5 * k, 0, TAU); g.fillStyle = gr; g.fill(); core(g, m, cx, cy, 1);
    const at = a => { const X = 4 * (cos(a) - e), Y = 4 * sqrt(1 - e * e) * sin(a), t = .36; return [cx - (X * cos(t) - Y * sin(t)) * k, cy + (X * sin(t) + Y * cos(t)) * k]; };
    pen.line(g, Array.from({length: 73}, (_, i) => at(i / 72 * TAU)), 'rgba(35,96,196,.35)', small ? 1.4 : 2); const q = .46; pen.line(g, [[cx, cy], [cx + 7.9 * k * cos(q), cy + 7.9 * k * sin(q)]], 'rgba(160,58,148,.35)', small ? 1.4 : 2);
    const br = small ? 5.5 : 9; pen.ball(g, ...at(E), br, P2C); pen.ball(g, cx + r * k * cos(q), cy + r * k * sin(q), br, S2C);
    const rp = 4 * (1 - e * cos(E)); head(g, m, L, small ? `2s가 보는 핵 +${num(M.seen(r), 1)}` : `2s가 느끼는 핵의 전하 +${num(M.seen(r), 1)}`, S2C); say(g, small ? `2p가 보는 핵 +${num(M.seen(rp), 1)}` : `2p가 느끼는 핵의 전하 +${num(M.seen(rp), 1)}`, L.x + (small ? 8 : 16), L.y + L.h - (small ? 10 : 18), small ? 13 : 16, {al: 'left', c: P2C, w: 600});
    card(g, Q); const a = still ? 1 : key(m.t, [[0, 0], [1, 0], [3, 1], [8.4, 1], [9.6, 0]]), y0 = Q.y + (small ? 62 : 112), y1 = Q.y + Q.h - (small ? 34 : 64), Y = v => mix(y0, y1, (-3.4 - v) / 2), x = f => Q.x + Q.w * f, ys = Y(mix(-3.4, -5.39, a)), yp = Y(mix(-3.4, -3.54, a)), lw = small ? 2.6 : 4.5;
    pen.line(g, [[x(.07), y0], [x(.37), y0]], GREY, lw); pen.line(g, [[x(.37), y0], [x(.5), ys]], '#b6bfc8', 1.5, [4, 4]); pen.line(g, [[x(.37), y0], [x(.5), yp]], '#b6bfc8', 1.5, [4, 4]); pen.line(g, [[x(.5), ys], [x(.93), ys]], S2C, lw); pen.line(g, [[x(.5), yp], [x(.93), yp]], P2C, lw);
    say(g, '수소', x(.22), y0 - (small ? 11 : 18), small ? 13 : 16, {w: 600}); say(g, '−3.40', x(.22), y0 + (small ? 12 : 20), small ? 13 : 16); g.save(); g.globalAlpha = clamp((a - .55) / .35, 0, 1); say(g, '2p −3.54', x(.715), min(yp, y0) - (small ? 11 : 18), small ? 13 : 16, {c: P2C, w: 600, al: 'center'}); say(g, '2s −5.39', x(.715), ys + (small ? 13 : 22), small ? 13 : 16, {c: S2C, w: 600}); say(g, '리튬', x(.715), (ys + yp) / 2, small ? 13 : 16, {w: 600}); g.restore(); head(g, m, Q, small ? '에너지(eV)' : '수소와 리튬의 에너지 (eV)');
  };
  /* 7. 핵의 전하를 키운다 */
  const squeeze = (g, w, h, m) => {
    room(g, w, h, m);
    const {small} = m, R = area(m), [L, Q] = cut(R, .44, m), Z = still ? 2 : round(key(m.t, [[0, 1], [1.2, 1], [3.2, 2], [7.6, 2], [8.8, 1]]) * 50) / 50, S = seat(m, L, 3.4);
    card(g, L); haze(g, S, 0, Z, 'P'); ring(g, S.cx, S.cy, S.k / Z, PRT, small ? 1.8 : 2.8, [6, 4]); core(g, m, S.cx, S.cy, .7 + .35 * Z); head(g, m, L, Z < 1.02 ? '수소' : Z > 1.98 ? 'He⁺' : '핵의 전하를 키워요', C.ink); fine(g, m, L, small ? '점선: 봉우리' : '점선은 가장 잘 발견되는 거리');
    const V = plot(g, m, Q, {L: 4, top: 1.14, tick: 1}); curve(g, m, V, PP(0), '#9aa5b0', {dash: [6, 5]}); curve(g, m, V, PP(0, Z), PR, {fill: 'rgba(217,100,12,.2)'}); pen.dot(g, V.X(1 / Z), V.Y(PP(0, Z)(1 / Z)), small ? 5 : 8, PRT);
    head(g, m, Q, small ? `봉우리 ${num(1 / Z, 2)}a₀` : `봉우리는 ${num(1 / Z, 2)}a₀, 넓이는 그대로 1`, PRT);
  };
  /* 8. 바꿔 보기 */
  const gallery = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, s, ui} = m, o = oi(s), q = M.ST[o], Z = max(1, zz(s)), R = area(m), [L, Q] = cut(R, .44, m), Lx = q.n * q.n * 2.75 / Z, S = seat(m, L, Lx), f = PP(o, Z), F = finds(o), T = 8, u = still ? 6 : m.t % T, n = clamp(round(600 * clamp((u + .5) / 5, 0, 1)), 1, 600), al = still ? 1 : clamp((T - u) / .5, 0, 1), r0 = small ? 1.3 : 2.1;
    card(g, L); haze(g, S, o, Z, 'P'); g.save(); g.globalAlpha = al; g.beginPath(); for (let i = 0; i < n; i++) { const d = F[i] / Z * S.k, x = S.cx + d * cos(ANG[i]), y = S.cy + d * sin(ANG[i]); if (d < S.rad) { g.moveTo(x + r0, y); g.arc(x, y, r0, 0, TAU); } } g.fillStyle = 'rgba(120,46,8,.6)'; g.fill(); g.restore();
    for (const r of nodesOf(o, Z)) ring(g, S.cx, S.cy, r * S.k, NODE, small ? 1.4 : 2.2, [5, 4]); core(g, m, S.cx, S.cy, .8); head(g, m, L, `${['', 'H', 'He⁺', 'Li²⁺'][round(Z)]}의 ${q.k}`); if (q.n - q.l > 1) fine(g, m, L, small ? '붉은 점선: 마디' : '붉은 점선이 마디예요');
    const V = plot(g, m, Q, {L: Lx, top: f(topOf(o, Z)) * 1.06, tick: Lx < 2 ? .5 : Lx < 7 ? 1 : Lx < 14 ? 2 : 5}); curve(g, m, V, f, PR, {fill: 'rgba(217,100,12,.18)', n: 300}); for (const r of nodesOf(o, Z)) pen.dot(g, V.X(r), V.b, small ? 4.5 : 7, NODE);
    head(g, m, Q, small ? '발견될 확률' : '껍질에서 발견될 확률', PRT);
  };
  /* 문제 2: He⁺ 의 2p */
  const twin = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), [L, Q] = cut(R, .5, m), u = still ? 1 : show ? key(clock(m), [[0, 0], [.6, 0], [2.4, 1], [6.4, 1], [7.4, 0]]) : 0, V = plot(g, m, L, {L: 11, top: .43, tick: 2}), W = plot(g, m, Q, {L: 11, top: .43, tick: 2}), to = show || still ? 11 : key(m.t, [[0, 1], [.2, 1], [2.4, 11], [6, 11], [7, 1]]);
    curve(g, m, V, PP(2), P2C, {fill: 'rgba(35,96,196,.14)'}); const x = show || still ? 4 : min(4, to); pen.line(g, [[V.X(x), V.b], [V.X(x), V.Y(PP(2)(x))]], C.ink, 1.6, [4, 4]); pen.dot(g, V.X(x), V.Y(PP(2)(x)), small ? 5 : 8, P2C); head(g, m, L, small ? '수소의 2p: 4a₀' : '수소의 2p: 4a₀에서 가장 잘 발견돼요', P2C);
    if (show) { const Z = 1 + u; curve(g, m, W, PP(2), '#9aa5b0', {dash: [6, 5]}); curve(g, m, W, PP(2, Z), PR, {fill: 'rgba(217,100,12,.18)'}); pen.dot(g, W.X(4 / Z), W.Y(PP(2, Z)(4 / Z)), small ? 5 : 8, PRT); head(g, m, Q, `He⁺의 2p: ${num(4 / Z, 1)}a₀`, PRT); } else { const cy = (W.t + W.b) / 2 - 4; core(g, m, Q.x + Q.w / 2, cy, 2.6); ring(g, Q.x + Q.w / 2, cy, (small ? 24 : 46) + (still ? 0 : 5 * sin(m.t * 2)), GREY, 2, [5, 5]); say(g, '전하 +2', Q.x + Q.w / 2, cy + (small ? 44 : 78), small ? 13 : 17, {w: 600, c: CORE}); head(g, m, Q, 'He⁺의 2p: ?'); }
  };
  /* 문제 3: 수소에서는 같은 높이 */
  const same = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small} = m, R = area(m);
    if (!show) { const T = 7, u = still ? 5 : m.t % T, n = clamp(round(800 * clamp((u + .4) / 5, 0, 1)), 1, 800), al = still ? 1 : clamp((T - u) / .5, 0, 1); cut(R, .5, m).forEach((K, i) => { const S = seat(m, K, 11), c = i ? P2C : S2C; card(g, K); g.save(); g.globalAlpha = al; specks(g, m, S, finds(i + 1), n, c, {flat: 1}); g.restore(); core(g, m, S.cx, S.cy, .8); head(g, m, K, `수소의 ${M.ST[i + 1].k}`, c); }); return; }
    card(g, R); const u = still ? 1 : key(clock(m), [[0, 0], [.4, 0], [1.8, 1], [6.6, 1], [7.6, 0]]), y0 = R.y + (small ? 42 : 76), y1 = R.y + R.h - (small ? 26 : 50), Y = e => mix(y0, y1, sqrt((-e - 1.3) / 12.3)), lw = small ? 3 : 5, X = l => R.x + R.w * (.1 + l * .24), bw = R.w * .17;
    for (const q of M.ST) { const y = Y(M.level(q.n)), on = q.n === 2; pen.line(g, [[X(q.l), y], [X(q.l) + bw, y]], on ? (q.l ? P2C : S2C) : '#9aa5b0', lw); say(g, q.k, X(q.l) + bw / 2, y - (small ? 10 : 17), small ? 13 : 16, {w: 600, c: on ? (q.l ? P2C : S2C) : C.soft}); }
    const y = Y(-3.4), a = X(1) + bw, b = R.x + R.w * .84; pen.line(g, [[a, y], [mix(a, b - (small ? 34 : 50), u), y]], EN2, 1.8, [5, 4]); pen.line(g, [[X(0) + bw, y], [mix(X(0) + bw, X(1), u), y]], EN2, 1.8, [5, 4]); [[1, '−13.6 eV'], [2, '−3.40 eV'], [3, '−1.51 eV']].forEach(([n, t]) => say(g, t, R.x + R.w * .9, Y(M.level(n)), small ? 13 : 16, {w: 600, c: n === 2 ? EN2 : C.soft})); head(g, m, R, small ? '수소의 에너지' : '수소의 에너지: n만으로 정해져요');
  };

  /* 작은 그래프: 상태는 띄엄띄엄한 값이라 이어진 곡선 대신 여섯 막대로 */
  const bars = (f, c) => (g, w, h, m) => {
    if (m.act !== 'o') return false;
    const v = M.ST.map((_, i) => f({...m.s, o: i})), hi = max(...v, 1e-9), k = (w - 12) / 6, b = h - 22, now = oi(m.s);
    pen.line(g, [[4, b], [w - 4, b]], C.line, 1.6);
    v.forEach((y, i) => { const H = (b - 8) * y / hi; pen.box(g, 6 + k * i + k * .22, b - max(H, 1.5), k * .56, max(H, 1.5), 2, i === now ? c : '#d3d9df'); if (k > 18 || i === now) pen.text(g, M.ST[i].k, 6 + k * (i + .5), h - 9, 13, {halo: 0, c: i === now ? C.ink : '#8a959f', w: i === now ? 600 : 500}); });
  };
  const fN = s => q2(s).n - q2(s).l - 1, fK = s => topOf(oi(s), zz(s)), fI = s => innOf(oi(s), zz(s)), fV = s => M.mean(q2(s).n, q2(s).l, s.Z);
  const steps2 = {
    k: '마디', nick: '마디와 모양', s: {o: 1, Z: 1}, b: {o: 0, Z: 1}, act: 'o', cols: '1fr 1.1fr 1.15fr',
    n: {
      o: {i: 1, at: [0, 0], n: '전자의 상태', u: '', min: 0, max: 5, step: 1, x0: 0, c: GREY, fmt: v => M.ST[clamp(round(v), 0, 5)].k, tag: () => ''},
      Z: {i: 1, at: [0, 1], n: '핵의 전하', u: 'e', d: 0, min: 1, max: 3, step: 1, x0: 1, c: CORE, fmt: v => '+' + trim(v, 1), tag: () => ''},
      N: {at: [1, 0], n: '마디의 수', u: '개', d: 0, c: NODE, f: fN, pic: bars(fN, NODE), tag: () => '', lo: () => 0, hi: () => 2.4, e: s => `${q2(s).n} − ${q2(s).l} − 1`},
      K: {at: [1, 1], n: '가장 잘 발견되는 거리', u: 'a₀', d: 1, c: PR, t: PRT, f: fK, pic: bars(fK, PR), tag: () => '', lo: () => 0, e: s => (q2(s).l === q2(s).n - 1 ? `${q2(s).n}² ÷ ${tint(CORE, trim(s.Z, 1))}` : '가장 높은 봉우리')},
      I: {at: [2, 0], n: 'a₀ 안에서 발견될 확률', u: '%', c: DEN, f: fI, pic: bars(fI, DEN), fmt: v => pc(v), tag: () => '', lo: () => 0, e: () => '0부터 a₀까지의 넓이'},
      V: {at: [2, 1], n: '평균 거리', u: 'a₀', d: 2, fmt: v => trim(v, 2), c: DIST, f: fV, pic: bars(fV, DIST), tag: () => '', lo: () => 0, e: s => `(3 × ${q2(s).n}² − ${q2(s).l} × ${q2(s).l + 1}) ÷ (2 × ${tint(CORE, trim(s.Z, 1))})`},
    },
    l: [['o', 'N', 'l이 크면 줄어요'], ['o', 'K'], ['Z', 'K', '셀수록 가까워요'], ['N', 'I', '안쪽 봉우리'], ['K', 'V', '꼬리만큼 더 멀어요']],
    steps: [
      {
        k: '예상', h: '핵 바로 곁에는<br>어느 전자가 더 자주 올까요?', p: '수소의 2s 전자는 평균 6a₀, 2p 전자는 평균 5a₀ 떨어져 있어요. 그럼 핵에서 a₀ 안에서 더 자주 발견되는 쪽은 어디일까요?',
        s: {o: 1, Z: 1}, show: [], lit: [], fix: 1, ui: {near: 1}, ask: ['평균이 가까운 2p', '평균이 먼 2s', '둘이 똑같다'],
        a: {h: '평균이 더 먼 2s가<br>핵 곁에는 9배쯤 자주 와요', show: [], ui: {near: 2}, p: ['평균만 보면 그럴 것 같아요. 그런데 1000번 가운데 2s는 34번쯤, 2p는 4번쯤 a₀ 안에서 나와요.', '맞아요. 1000번 가운데 2s는 34번쯤, 2p는 4번쯤 a₀ 안에서 나와요.', '꽤 많이 달라요. 1000번 가운데 2s는 34번쯤, 2p는 4번쯤 a₀ 안에서 나와요.']},
        go: '모양을 볼까요?',
      },
      {
        k: '마디', h: '2s는 2a₀에서 0을 지나<br>봉우리가 둘로 나뉘어요', p: '파동 함수가 0을 지나는 거리에서는 전자가 발견되지 않아요. 이런 곳을 <b>마디</b>라고 해요. 마디 안쪽에 작은 봉우리, 바깥쪽에 큰 봉우리가 생겨요.',
        s: {o: 1, Z: 1}, show: ['N'], lit: ['o', 'N'], fix: 1, ui: {trace: 1},
      },
      {
        k: '개수', h: 'n이 같으면 l이 클수록<br>마디가 줄어들어요', p: 's, p, d는 각운동량을 나타내는 수 l이 0, 1, 2인 상태예요. 지름 방향의 마디는 <b>n − l − 1</b>개예요. 그래서 2p와 3d처럼 l이 가장 크면 봉우리가 하나뿐이에요.',
        s: {o: 3, Z: 1}, show: ['N', 'K'], lit: ['o', 'N'], fix: 1, ui: {six: 1},
      },
      {
        k: '장벽', h: '각운동량이 있으면<br>핵 곁에 벽이 생겨요', p: '2p는 각운동량이 있어 핵에 다가갈수록 밀려나요. 공은 같은 에너지를 가진 고전 입자로 그린 비유예요. 실제 2p 전자는 벽 안에도 조금 스며들지만 아주 드물어요.',
        s: {o: 2, Z: 1}, show: ['N', 'K', 'V'], lit: ['o', 'K'], fix: 1, ui: {wall: 1},
      },
      {
        k: '스밈', h: '2s의 안쪽 작은 봉우리가<br>핵 곁까지 스며들어요', p: 'a₀ 안쪽의 넓이만 견주면 2s는 3.4%, 2p는 0.37%예요. 전체로 보면 작은 봉우리지만 핵 가까이에서는 2s가 훨씬 커요.',
        s: {o: 1, Z: 1}, show: ['N', 'K', 'V', 'I'], lit: ['N', 'I'], fix: 1, ui: {zoom: 1},
      },
      {
        k: '가림', h: '전자가 여럿이면<br>스며드는 2s가 더 낮아져요', p: '리튬에서는 안쪽 전자 둘이 핵을 가려요. 2s는 그 안으로 스며들어 센 핵을 느끼고, 2p는 거의 가려진 핵만 느껴요. 그래서 리튬의 셋째 전자는 2s에 들어가요. 움직이는 길은 비유이고 느끼는 전하는 어림값이에요. 핵 곁은 느리게 보여 줘요.',
        s: {o: 1, Z: 1}, show: ['N', 'K', 'V', 'I'], lit: ['I'], fix: 1, ui: {shade: 1},
      },
      {
        k: '헬륨', h: '핵의 전하가 2배면<br>거리는 모두 절반이에요', p: '전자를 하나 잃은 헬륨 He⁺는 전자가 하나라서 수소와 모양이 같아요. 거리만 절반으로 줄고 봉우리는 2배로 높아져요. 모두 더한 넓이는 그대로 1이에요.',
        s: {o: 0, Z: 2}, b: {o: 0, Z: 1}, act: 'Z', show: ['N', 'K', 'V', 'I'], lit: ['Z', 'K', 'V'], fix: ['o'], ui: {squeeze: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const q = q2(s), N = q.n - q.l - 1; return `${q.k}는 마디가 ${N}개,<br>평균 거리는 ${trim(M.mean(q.n, q.l, max(1, round(s.Z))), 2)}a₀예요`; }, p: '상태와 핵의 전하를 바꿔 보세요. 방향은 고르게 펴서 거리만 보이게 그렸고, 크기에 맞춰 화면의 눈금이 바뀌어요. <b>⟨r⟩ = (3n² − l(l+1))a₀/2Z</b>',
        s: {o: 3, Z: 1}, b: {o: 3, Z: 1}, ui: {gallery: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '마디가 1개이고<br>평균 거리가 12.5a₀인 상태는?', p: '평균 거리는 (3n² − l(l+1))a₀/2Z이고, 마디는 n − l − 1개예요. 상태와 핵의 전하를 맞추고 확인을 누르세요.',
            s: {o: 1, Z: 2}, b: {o: 1, Z: 2}, show: ['N'], lit: ['o', 'Z', 'N'], ui: {gallery: 1}, btn: '확인',
            ok: ({s}) => oi(s) === 4 && round(s.Z) === 1, yes: '맞았어요.<br>수소의 3p예요', yp: 'n = 3, l = 1이면 마디는 3 − 1 − 1 = 1개예요. 평균 거리는 (27 − 2) ÷ 2 = 12.5a₀예요.',
            no: ({s}) => (q2(s).n - q2(s).l - 1 !== 1 ? `마디가 ${q2(s).n - q2(s).l - 1}개예요. 1개인 상태부터 골라 보세요.` : `마디는 1개가 맞아요. 평균 거리는 ${trim(M.mean(q2(s).n, q2(s).l, round(s.Z)), 2)}a₀예요.`),
          },
          {
            h: 'He⁺의 2p 전자가<br>가장 잘 발견되는 거리는?', p: '수소의 2p 전자는 4a₀에서 가장 잘 발견돼요. He⁺는 핵의 전하가 2배이고 전자는 하나예요.',
            s: {o: 2, Z: 2}, b: {o: 2, Z: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {twin: 1}, after: {twin: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['1a₀', '2a₀', '8a₀'], ok: 1,
            yes: '맞았어요. 2a₀예요', yp: 'n²a₀ ÷ Z = 4a₀ ÷ 2 = 2a₀예요. 전하는 거리를 1/Z로 줄이고, 에너지는 Z²배로 깊게 만들어요.',
            why: ['전하를 두 번 나누었어요. Z²은 거리가 아니라 에너지에 들어가요.', '', '핵이 더 세게 당기면 전자는 어느 쪽으로 옮겨 갈까요?'],
          },
          {
            h: '수소에서는 2s와 2p 중<br>어느 쪽의 에너지가 더 낮을까요?', p: '리튬에서는 2s가 더 낮았어요. 전자가 하나뿐인 수소에서도 그럴까요? 아주 작은 차이는 무시해요.',
            s: {o: 1, Z: 1}, b: {o: 1, Z: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {same: 1}, after: {same: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['2s가 더 낮다', '2p가 더 낮다', '둘이 같다'], ok: 2,
            yes: '맞았어요. 둘이 같아요', yp: '수소에는 핵을 가릴 다른 전자가 없어요. 에너지는 −13.6 eV ÷ n²이라 n이 같으면 l이 달라도 −3.40 eV로 같아요.',
            why: ['리튬에서 2s가 낮아진 까닭은 안쪽 전자의 가림이었어요. 수소에는 가릴 전자가 있나요?', '평균 거리만 견주었어요. 2s가 핵 곁까지 왔을 때 낮아지는 몫도 함께 세어 보세요.', ''],
          },
        ],
      },
    ],
    enter(m) { Object.assign(m.mem, {own: 0, t0: 0}); },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.near) return near2(g, w, h, m, ui.near > 1);
      if (ui.trace) return trace(g, w, h, m);
      if (ui.six) return six(g, w, h, m);
      if (ui.wall) return wall(g, w, h, m);
      if (ui.zoom) return zoom(g, w, h, m);
      if (ui.shade) return shade(g, w, h, m);
      if (ui.squeeze) return squeeze(g, w, h, m);
      if (ui.twin) return twin(g, w, h, m, ui.twin > 1);
      if (ui.same) return same(g, w, h, m, ui.same > 1);
      gallery(g, w, h, m);
    },
  };

  Flow.add('X54-02', {parts: [steps1, steps2]});
})();
