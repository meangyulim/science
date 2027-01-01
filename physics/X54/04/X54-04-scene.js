/* X54-04 각운동량의 합성: ① 두 스핀(위아래의 합, 셋과 하나, 더하기와 빼기 부호, 수소의 21 cm 전파) ② 노란 두 줄(나트륨의 위 칸이 둘인 까닭, L·S, 제자리, 세기 2:1).
   원뿔과 화살의 약속은 X54-01 과 같다: 원뿔은 도는 모습이 아니라 옆 방향이 정해지지 않았다는 뜻. 계산은 X54-04-model.js */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still, light: LT} = Flow, M = window.X54_04;
  const {min, max, abs, floor, ceil, round, PI, sin, cos, sqrt, exp, acos} = Math, TAU = PI * 2, RAD = PI / 180, NB = '\u00a0', Q2 = Math.SQRT1_2;
  const AC = C.blue, BC = C.orangeT, EC = C.plum, GC = C.green, SC = '#5d6b80', NC = C.red, BG = '242,241,250';
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const faint = (g, a, f) => { if (a < .01) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  const veil = (g, m, c) => {
    const x0 = m.A.x0, h = m.h;
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 8, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 78, h);
  };
  const back = (g, w, h) => pen.fade(g, 0, 0, w, h, '#eae9f6', '#faf9ff');
  const room = m => { const {w, h, A, small} = m, x = A.x0 + (small ? 6 : 14), y = A.y0 + (small ? 2 : 12); return {x, y, w: w - (small ? 6 : 24) - x, h: h - (small ? 8 : 22) - y}; };
  const cut = (m, R, k) => { const gap = m.small ? 6 : 16, a = R.w * k; return [{...R, w: a}, {x: R.x + a + gap, y: R.y, w: R.w - a - gap, h: R.h}]; };
  const split = (m, k) => cut(m, room(m), k);
  const cols = (m, R, n) => { const gap = m.small ? 6 : 14, w = (R.w - gap * (n - 1)) / n; return Array.from({length: n}, (_, i) => ({x: R.x + i * (w + gap), y: R.y, w, h: R.h})); };
  const pill = (g, m, t, x, y, c, o = {}) => pen.chip(g, t, x, y, m.small ? 13 : o.px || 16, {c, W: m.w, al: o.al});
  const say = (g, m, t, x, y, o = {}) => pen.text(g, t, x, y, m.small ? 13 : o.px || 15, {al: o.al, c: o.c || C.soft, w: o.w || 600, halo: o.halo ?? 4});
  /* 반으로 떨어지는 수를 분수로 */
  const frac = x => { const n = round(2 * x), s = n < 0 ? '−' : '', a = abs(n); return a % 2 ? (a === 1 ? s + '½' : `${s}${a}/2`) : `${s}${a / 2}`; };

  /* ── 원뿔 ── 옆에서 조금 위로 본 눈. 점은 [x, y, z], 단위 ħ */
  const EL = 15 * RAD, CE = cos(EL), SE = sin(EL);
  const stage = (Q, L, H, o = {}) => { const k = min(Q.w / (2 * L), Q.h / (2 * H)), cx = Q.x + Q.w * (o.at ?? .5), cy = Q.y + Q.h * (o.up ?? .5), P = v => [cx + k * v[0], cy - k * (v[2] * CE + v[1] * SE)]; P.k = k; P.cx = cx; P.cy = cy; return P; };
  const vec = (a, z) => [Q2 * cos(a), Q2 * sin(a), z];                 // 스핀 ½ 화살: 옆 길이 √½, 높이 ±½
  const plus = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
  const ring = (P, a, b, z, r, o = [0, 0, 0]) => Array.from({length: 41}, (_, i) => { const f = mix(a, b, i / 40); return P(plus(o, [r * cos(f), r * sin(f), z])); });
  const AZ = Array.from({length: 8}, (_, i) => (.35 + (i + 1) * 2.39996) % TAU).sort((a, b) => sin(b) - sin(a));
  const axis = (g, m, P, L, t) => { const a = P([0, 0, -L]), b = P([0, 0, L]); pen.arrow(g, a[0], a[1], b[0], b[1], '#a3abb9', m.small ? 1.6 : 2.4); if (t) say(g, m, t, b[0] - (m.small ? 7 : 11), b[1] + (m.small ? 4 : 7), {al: 'right'}); };
  const arr = (g, m, P, a, b, c, w = m.small ? 3.4 : 6) => { const p = P(a), q = P(b); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 3) pen.arrow(g, p[0], p[1], q[0], q[1], c, w); };
  const cone = (g, m, P, z, c, o = {}) => {
    const r = o.r ?? Q2, O = P([0, 0, 0]), w = m.small ? 1.6 : 2.4;
    pen.line(g, ring(P, 0, PI, z, r), c + '70', w, [5, 4]); pen.area(g, [O, ...ring(P, -PI, 0, z, r)], c + '16');
    if (o.fan) AZ.forEach(f => faint(g, .42, () => arr(g, m, P, [0, 0, 0], [r * cos(f), r * sin(f), z], c, w)));
    pen.line(g, ring(P, -PI, 0, z, r), c + 'b0', w);
  };
  /* 두 화살을 이어 붙인다. k 0 은 둘 다 가운데에서, 1 은 둘째가 첫째의 끝에서. sum 합의 진하기 */
  const join = (g, m, P, a, b, k, sum) => {
    const e = plus(a, b), O = [0, 0, 0], o = [a[0] * k, a[1] * k, a[2] * k];
    arr(g, m, P, O, a, AC); arr(g, m, P, o, plus(o, b), BC);
    faint(g, sum, () => { if (Math.hypot(...e) > .05) arr(g, m, P, O, e, EC, m.small ? 4.4 : 8); else { const p = P(O); g.beginPath(); g.arc(p[0], p[1], m.small ? 7 : 13, 0, 7); g.strokeStyle = EC; g.lineWidth = m.small ? 2.4 : 4; g.stroke(); } });
    const p = P(O); pen.dot(g, p[0], p[1], m.small ? 2.6 : 4.5, '#4b5566');
  };
  const NOTE = m => (m.small ? '원뿔: 옆 방향은 안 정해져요' : '원뿔은 도는 모습이 아니라, 옆 방향이 정해지지 않았다는 뜻이에요');

  /* 1-1. 위와 아래를 더하면 */
  const guess = (g, m, done) => {
    const {small} = m, R = room(m), low = small ? 20 : 34;
    if (!done) {
      const Q = {...R, h: R.h - low}, P = stage(Q, 2.05, .95), d = still ? .95 : key(m.t, [[0, 1.05], [1.2, 1.05], [3, 0], [5.2, 0], [7, 1.05]]);
      for (const [s, z, c, t] of [[-1, .5, AC, '첫째'], [1, -.5, BC, '둘째']]) { const p = x => P([x[0] + s * d, x[1], x[2]]); axis(g, m, p, .86); cone(g, m, p, z, c, {fan: 1}); const q = p([0, 0, z]); faint(g, clamp((d - .82) / .12, 0, 1), () => pill(g, m, `${t} ${z > 0 ? '위 +½ħ' : '아래 −½ħ'}`, p([0, 0, 0])[0], P([0, 0, z > 0 ? -.3 : .35])[1], c)); }
      const on = still ? 1 : clamp(1 - d * 3, 0, 1); faint(g, on, () => pill(g, m, '합의 크기 ?', P.cx + P.k * (still ? 0 : 1.35), P.cy, EC, {px: 20})); say(g, m, NOTE(m), R.x + R.w / 2, R.y + R.h - (small ? 8 : 12)); return;
    }
    const t = still ? 5 : m.t, k = ease((t - .6) / 1), s = clamp((t - 1.7) / .4, 0, 1);
    cols(m, R, 2).forEach((B, i) => { card(g, B.x, B.y, B.w, B.h); const P = stage({x: B.x, y: B.y + (small ? 24 : 46), w: B.w, h: B.h - (small ? 54 : 96)}, 1.6, .95, {at: i ? .5 : .32}); axis(g, m, P, .88); cone(g, m, P, .5, AC); cone(g, m, P, -.5, BC); join(g, m, P, vec(0, .5), vec(i ? PI : 0, -.5), k, s); say(g, m, i ? '옆이 반대쪽' : '옆이 같은 쪽', B.x + B.w / 2, B.y + (small ? 13 : 26), {halo: 0, px: 17, c: C.ink}); faint(g, s, () => pill(g, m, i ? '합의 크기 0' : '합의 크기 √2 ħ', B.x + B.w / 2, B.y + B.h - (small ? 15 : 28), EC, {px: 18})); });
  };

  /* 스핀 짝 하나를 그린 작은 표. s 는 [첫째, 둘째] 의 위아래 */
  const pairAt = (g, m, x, y, h, s) => { const w = m.small ? 2.6 : 4.4, d = h * .3; [[s[0], -d, AC], [s[1], d, BC]].forEach(([u, dx, c]) => pen.arrow(g, x + dx, y + u * h * .36, x + dx, y - u * h * .36, c, w)); };
  const PAIR = [[1, 1], [1, -1], [-1, 1], [-1, -1]], SUM = [1, 0, 0, -1];
  const tile = (g, x, y, w, h, c, al = 1) => faint(g, al, () => { card(g, x - w / 2, y - h / 2, w, h, 9, '#fff'); g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - h / 2, w, h, 9) : g.rect(x - w / 2, y - h / 2, w, h); g.stroke(); });
  /* 1-2. 네 상태를 위아래의 합으로 나누기 */
  const count = (g, m) => {
    const {small} = m, R = room(m), t = still ? 9 : m.t % 9.5, al = still ? 1 : 1 - ease((t - 9) / .45), low = small ? 26 : 46, h = (R.h - low - (small ? 30 : 60)) / 3, th = h * .88, w = min(R.w / 4.6, th * 1.5), xs = i => R.x + R.w * (i + .5) / 4, X = M => R.x + R.w * (.5 + .3 * M), y0 = R.y + (small ? 22 : 40) + h * .5, yb = R.y + R.h - low;
    for (const q of [-1, 0, 1]) { pen.box(g, X(q) - w * .62, yb, w * 1.24, small ? 3 : 5, 2, '#aab2c4'); say(g, m, q ? `${num(q)}ħ` : '0', X(q), yb + (small ? 14 : 24), {c: EC, px: 18}); }
    say(g, m, small ? '위아래 성분의 합' : '아래 숫자는 위아래 성분의 합이에요', R.x + R.w / 2, R.y + (small ? 9 : 16));
    PAIR.forEach((s, i) => { const u = ease((t - 1.2 - i * 1.1) / .9), y1 = yb - h * (i === 2 ? 1.5 : .5) - (small ? 1 : 2), x = mix(xs(i), X(SUM[i]), u), y = mix(y0, y1, u); tile(g, x, y, w, th, '#c9cfdd', al); faint(g, al, () => pairAt(g, m, x, y, th * .86, s)); });
  };
  /* 1-3. 0 칸의 둘을 섞어 셋과 하나로 */
  const peel = (g, m) => {
    const {small} = m, R = room(m), t = still ? 9 : m.t % 9.5, al = still ? 1 : 1 - ease((t - 9) / .45), mixd = ease((t - 1.1) / 1), go = ease((t - 2.9) / .9), dn = ease((t - 3.7) / .7), low = small ? 26 : 46, H = R.h - low, h = min(H * .44, small ? 92 : 190), w = min(R.w * .225, h * 1.5), W = R.w, yb = R.y + R.h - low;
    const X = q => R.x + W * mix(.5 + .3 * q, .375 + .24 * q, go), Xs = R.x + W * mix(.5, .873, go), y1 = mix(yb - h * .56, R.y + H * .56, dn), y2 = mix(yb - h * 1.66, R.y + H * .56, dn), fx = (a, b, y, c, t1, t2) => faint(g, clamp(dn * 3 - 2, 0, 1) * al, () => { const yy = y - h / 2 - (small ? 30 : 62); pen.box(g, a, yy, b - a, h + (small ? 38 : 78), 14, c + '14'); say(g, m, t1, (a + b) / 2, yy + (small ? 14 : 29), {c, px: 20, halo: 0}); });
    fx(X(-1) - w * .55, X(1) + w * .55, y1, EC, small ? 'S = 1, 셋' : 'S = 1인 상태 셋'); fx(Xs - w * .55, Xs + w * .55, y2, SC, small ? 'S = 0, 하나' : 'S = 0, 하나');
    const mixed = (x, y, c, sg) => { tile(g, x, y, w, h * .92, mixd > .5 ? c : '#c9cfdd', al); faint(g, al, () => { const k = min(h * .5, w * .4); faint(g, 1, () => pairAt(g, m, x - w * .275 * mixd, y, mix(h * .8, k, mixd), sg > 0 ? [1, -1] : mixd < .5 ? [-1, 1] : [1, -1])); faint(g, clamp(mixd * 2 - 1, 0, 1), () => { pairAt(g, m, x + w * .275, y, k, [-1, 1]); pen.text(g, sg > 0 ? '+' : '−', x, y, small ? 15 : 30, {c, w: 700, halo: 0}); }); }); };
    for (const q of [-1, 1]) { tile(g, X(q), y1, w, h * .92, go > .5 ? EC : '#c9cfdd', al); faint(g, al, () => pairAt(g, m, X(q), y1, h * .8, [q, q])); }
    mixed(X(0), y1, EC, 1); mixed(Xs, y2, SC, -1);
    for (const q of [-1, 0, 1]) say(g, m, q ? `${num(q)}ħ` : '0', X(q), yb + (small ? 14 : 24), {c: EC, px: 18}); faint(g, clamp(dn * 3 - 2, 0, 1), () => say(g, m, '0', Xs, yb + (small ? 14 : 24), {c: SC, px: 18}));
  };
  /* 1-4. 셋 모두 크기 √2 */
  const SHOW = [[1, -85 * RAD, .5, 5 * RAD, .5, '둘 다 위'], [0, 0, .5, 0, -.5, '위와 아래, 더하기 짝'], [-1, -85 * RAD, -.5, 5 * RAD, -.5, '둘 다 아래']];
  const trio = (g, m) => {
    const {small} = m, R = room(m), t = still ? 6 : m.t % 8.5, low = small ? 20 : 34;
    cols(m, {...R, h: R.h - low}, 3).forEach((B, i) => { const [q, a, za, b, zb, nm] = SHOW[i], u = t - 1 - i * .9, k = ease(u / .9) * (1 - ease((t - 8) / .45)), s = clamp((u - 1) / .4, 0, 1) * (1 - ease((t - 8) / .3)); card(g, B.x, B.y, B.w, B.h); const P = stage({x: B.x, y: B.y + (small ? 30 : 56), w: B.w, h: B.h - (small ? 62 : 110)}, 1.2, 1.28, {at: .34}); axis(g, m, P, 1.2); cone(g, m, P, za, AC); cone(g, m, P, zb, BC); join(g, m, P, vec(a, za), vec(b, zb), k, s); say(g, m, small ? ['둘 다 위', '위 + 아래', '둘 다 아래'][i] : nm, B.x + B.w / 2, B.y + (small ? 14 : 27), {halo: 0, c: C.ink}); faint(g, s, () => pill(g, m, small ? '√2 ħ' : '크기 √2 ħ', B.x + B.w / 2, B.y + B.h - (small ? 16 : 28), EC, {px: 17})); });
    say(g, m, small ? '비스듬히 보아 길이가 달라 보여요' : '셋의 길이는 같아요. 비스듬히 본 그림이라 조금 달라 보여요', R.x + R.w / 2, R.y + R.h - (small ? 7 : 10));
  };
  /* 1-5. 옆으로 재기: + 는 늘 같은 쪽, − 는 늘 반대쪽 */
  const SIDE = [1, -1, -1, 1, 1, -1, 1, -1];
  const sign = (g, m) => {
    const {small} = m, R = room(m), low = small ? 20 : 34, t = still ? 8 : m.t % 9, al = still ? 1 : 1 - ease((t - 8.5) / .45), n = still ? 8 : clamp((t - .6) / .7, 0, 8);
    cols(m, {...R, h: R.h - low}, 2).forEach((B, i) => {
      const c = i ? SC : EC, top = small ? 58 : 112, x = B.x + B.w / 2, yy = B.y + (small ? 32 : 64), hh = small ? 38 : 72, d = small ? 34 : 70; card(g, B.x, B.y, B.w, B.h); pairAt(g, m, x - d, yy, hh, [1, -1]); pairAt(g, m, x + d, yy, hh, [-1, 1]); pen.text(g, i ? '−' : '+', x, yy, small ? 20 : 34, {c, w: 700, halo: 0});
      pen.line(g, [[B.x + 12, B.y + top], [B.x + B.w - 12, B.y + top]], C.line, 1.4); const rh = (B.h - top - (small ? 30 : 54)) / 4, a = min(B.w * .09, small ? 15 : 30);
      for (let j = 0; j < ceil(n); j++) { const X = B.x + B.w * (j % 2 ? .74 : .26), Y = B.y + top + rh * (floor(j / 2) + .55), s1 = SIDE[j] * (i ? -1 : 1), s2 = i ? -s1 : s1, u = clamp((n - j) * 2.5, 0, 1); faint(g, al * u, () => { [[s1, -a * 1.15, AC], [s2, a * 1.15, BC]].forEach(([s, dx, cc]) => pen.arrow(g, X + dx - s * a * .9, Y, X + dx + s * a * .9, Y, cc, small ? 3 : 5)); }); }
      faint(g, al * clamp(n - 3, 0, 1), () => say(g, m, i ? '늘 반대쪽' : '늘 같은 쪽', x, B.y + B.h - (small ? 13 : 24), {halo: 0, c, px: 18}));
    });
    say(g, m, small ? '두 스핀을 함께 옆으로 잰 값' : '똑같이 준비한 짝을 하나씩, 두 스핀을 함께 옆으로 잰 값이에요', R.x + R.w / 2, R.y + R.h - (small ? 7 : 10));
  };
  /* 1-6. 수소의 21 cm 전파 */
  const ball = (g, x, y, r, c, hi) => { const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r * 1.1); q.addColorStop(0, hi); q.addColorStop(.8, c); q.addColorStop(1, c); pen.dot(g, x, y, r, q); };
  const atom = (g, m, x, y, R, a) => {
    const {small} = m, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(35,96,196,.42)'); q.addColorStop(.45, 'rgba(35,96,196,.17)'); q.addColorStop(1, 'rgba(35,96,196,0)'); pen.dot(g, x, y, R, q);
    const L = R * .52, xe = x - R * .46, w = small ? 3.6 : 6.5; pen.arrow(g, x + R * .12, y + L * .62, x + R * .12, y - L * .62, BC, w); ball(g, x + R * .12, y, R * .13, '#cf4436', '#f2998c');
    pen.arrow(g, xe - L * .62 * sin(a), y + L * .62 * cos(a), xe + L * .62 * sin(a), y - L * .62 * cos(a), AC, w); ball(g, xe, y, R * .085, '#2f6fce', '#9cc1f5');
  };
  const wave = (g, x0, x1, y, A, L, c, w, ph = 0, env) => { const q = []; for (let x = x0; x <= x1; x += 2) q.push([x, y - A * (env ? env(x) : 1) * sin(TAU * (x - ph) / L)]); if (q.length > 1) pen.line(g, q, c, w); };
  const radio = (g, m) => {
    const {small} = m, R = room(m), sh = small ? 58 : 112, [L, Q] = cut(m, {...R, h: R.h - sh - (small ? 6 : 14)}, .5), T = 9, t = still ? 5 : m.t % T, a = (still ? 1 : ease((t - 1.1) / .7) * (1 - ease((t - 8.3) / .5))) * PI, dn = still ? 1 : ease((t - 1.1) / .7) * (1 - ease((t - 8.3) / .5));
    card(g, L.x, L.y, L.w, L.h); const r = min(L.w * .42, L.h * .5), cx = L.x + L.w * .52, cy = L.y + L.h * .52; atom(g, m, cx, cy, r, a); say(g, m, '수소 원자', L.x + (small ? 8 : 16), L.y + (small ? 13 : 25), {al: 'left', halo: 0, px: 16}); say(g, m, '전자', cx - r * .46, cy + r * .5, {c: AC, px: 16}); say(g, m, '양성자', cx + r * .2, cy + r * .5, {c: BC, px: 16, al: small ? 'left' : 'center'});
    card(g, Q.x, Q.y, Q.w, Q.h); const ya = Q.y + Q.h * .36, yb = Q.y + Q.h * .78, x0 = Q.x + Q.w * .1, x1 = Q.x + Q.w * .9; say(g, m, '에너지', Q.x + (small ? 8 : 16), Q.y + (small ? 13 : 25), {al: 'left', halo: 0, px: 16});
    pen.line(g, [[x0, ya], [x1, ya]], EC, small ? 3 : 5); pen.line(g, [[x0, yb], [x1, yb]], SC, small ? 3 : 5); say(g, m, small ? '나란히, 셋' : '나란히 S = 1, 셋', x1, ya - (small ? 11 : 20), {al: 'right', halo: 0, c: EC, px: 16}); say(g, m, small ? '반대, 하나' : '반대 S = 0, 하나', x1, yb + (small ? 12 : 22), {al: 'right', halo: 0, c: SC, px: 16});
    const bx = x0 + Q.w * .09; pen.ball(g, bx, mix(ya, yb, dn) - (small ? 7 : 12), small ? 5.5 : 9.5, NC); pen.span(g, x0 + Q.w * .3, ya + 4, x0 + Q.w * .3, yb - 4, NC, small ? 1.6 : 2.6, small ? 3 : 6); say(g, m, small ? '5.87 µeV' : '차이 5.87 µeV', x0 + Q.w * .35, (ya + yb) / 2, {al: 'left', halo: 0, c: NC, px: 17});
    const W = {x: R.x, y: R.y + R.h - sh, w: R.w, h: sh}; card(g, W.x, W.y, W.w, W.h); const y = W.y + W.h * .4, wl = W.w * (small ? .3 : .24), A = W.h * .2, c = '#7a4bb0', hd = W.x + 14 + (t - 1.5) * W.w * .42, e1 = min(W.x + W.w - 14, hd), f = still ? 1 : 1 - ease((t - 7.8) / .5);
    if (t > 1.5) { faint(g, f, () => wave(g, W.x + 14, e1, y, A, wl, c, small ? 2.6 : 4.4, still ? 0 : t * W.w * .1)); faint(g, f * clamp((t - 3.4) / .4, 0, 1), () => { const s0 = small ? W.x + 18 : W.x + W.w * .5 - wl / 2, ys = y + A + (small ? 9 : 16); pen.span(g, s0, ys, s0 + wl, ys, C.ink, small ? 1.5 : 2.4, small ? 2.5 : 5); say(g, m, '파장 21 cm, 1420 MHz', s0 + wl + (small ? 7 : 14), ys, {al: 'left', halo: 0, c, px: 16}); }); }
    if (t < 3.4 || f < .05) say(g, m, '나오는 전파', W.x + (small ? 12 : 18), W.y + W.h - (small ? 12 : 22), {al: 'left', halo: 0});
  };
  /* ── j 마다 색 ── */
  const JC = ['#a03a94', '#2360c4', '#1f7f4c', '#b34f05', '#5d6b80'];
  /* 상태를 m 마다 쌓은 상자. 큰 j 가 아래. on 은 밝힐 줄(−1 이면 모두) */
  const grid = (g, m, Q, a, b, on, o = {}) => {
    const {small} = m, J = M.js(a, b).reverse(), jm = a + b, n = round(2 * jm) + 1, y1 = Q.y + Q.h - (small ? 34 : 58), top = Q.y + (small ? 28 : 52), d = min(Q.w * .74 / max(n, 4), (y1 - top) / max(J.length, 3)), X = v => Q.x + Q.w * .41 + v * d;
    card(g, Q.x, Q.y, Q.w, Q.h); say(g, m, o.t || '상자 하나가 상태 하나', Q.x + Q.w / 2, Q.y + (small ? 13 : 26), {halo: 0, px: 16});
    J.forEach((j, i) => { const c = JC[i % 5], hit = on < 0 || on === i, y = y1 - d * (i + .5); faint(g, hit ? 1 : .22, () => { for (let v = -j; v <= j + .01; v++) pen.box(g, X(v) - d * .44, y - d * .44, d * .88, d * .88, min(6, d * .16), c); if (!o.hide) say(g, m, `${round(2 * j + 1)}개`, Q.x + Q.w - (small ? 5 : 14), y, {al: 'right', halo: 0, c, px: 16}); }); });
    pen.line(g, [[X(-jm - .6), y1 + 1], [X(jm + .6), y1 + 1]], '#aab2c4', small ? 1.6 : 2.4); for (let i = 0; i < n; i++) { const v = i - jm; if (d > (small ? (n % 2 ? 21 : 33) : 30) || i % 2 === 0) say(g, m, frac(v), X(v), y1 + (small ? 11 : 19), {halo: 0, px: 15}); } say(g, m, small ? '위쪽 성분 (ħ)' : '합의 위쪽 성분 (ħ)', X(0), y1 + (small ? 26 : 43), {halo: 0});
  };
  /* 첫째 화살 끝에 둘째 화살을 붙여 만들 수 있는 합 */
  const fan = (g, m, Q, a, b, on, o = {}) => {
    const {small} = m, J = M.js(a, b).reverse(), A = M.len(a), B = M.len(b), K = min(Q.w / (2 * max(B, .9) + .5), Q.w * .385 / B, (Q.h - (small ? 42 : 74)) / (A + B + max(0, B - A) + .2)), cx = Q.x + Q.w * .42, cy = Q.y + Q.h - (small ? 22 : 36) - K * max(0, B - A), T = [cx, cy - K * A];
    card(g, Q.x, Q.y, Q.w, Q.h); g.beginPath(); g.arc(T[0], T[1], K * B, 0, 7); g.strokeStyle = BC + '60'; g.lineWidth = small ? 1.4 : 2.2; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]);
    const E = J.map(j => { const th = M.angle(a, b, j) * RAD; return [T[0] + K * B * sin(th), T[1] - K * B * cos(th)]; });
    J.forEach((j, i) => { const c = JC[i % 5], hit = on < 0 || on === i; faint(g, hit ? 1 : .2, () => { if (on === i) pen.arrow(g, T[0], T[1], E[i][0], E[i][1], BC, small ? 3 : 5); if (Math.hypot(E[i][0] - cx, E[i][1] - cy) > 6) pen.arrow(g, cx, cy, E[i][0], E[i][1], c, small ? 3.4 : 6); else { g.beginPath(); g.arc(cx, cy, small ? 6 : 11, 0, 7); g.strokeStyle = c; g.lineWidth = small ? 2.4 : 4; g.stroke(); } }); });
    pen.arrow(g, cx, cy, T[0], T[1], AC, small ? 3.4 : 6); pen.dot(g, cx, cy, small ? 2.6 : 4.5, '#4b5566');
    if (!o.hide) J.forEach((j, i) => { if (on < 0 || on === i) say(g, m, small ? frac(j) : `j${NB}=${NB}${frac(j)}`, E[i][0] + (small ? 6 : 12), E[i][1] + (i === J.length - 1 && J.length > 1 && E[i][0] - cx < 8 ? (small ? 12 : 20) : 0), {al: 'left', c: JC[i % 5], px: 16}); });
    say(g, m, small ? '이어 붙인 합' : '이어 붙여 만들 수 있는 합', Q.x + Q.w / 2, Q.y + (small ? 13 : 26), {halo: 0, px: 16});
  };
  const ab = s => [clamp(M.half(s.a), .5, 2), clamp(M.half(s.b), .5, 2)];
  const which = (m, n) => (still || m.mem.own ? -1 : floor(m.t / 1.3) % (n + 1) === n ? -1 : floor(m.t / 1.3) % (n + 1));
  const free = (g, m) => { const [L, Q] = split(m, .42), [a, b] = ab(m.s), on = which(m, M.kinds(a, b)); fan(g, m, L, a, b, on); grid(g, m, Q, a, b, on); };
  /* 문제 1 */
  const build = (g, m) => {
    const {small, ui} = m, R = room(m), [a, b] = ab(m.s), go = !ui.wait;
    if (go) { const [L, Q] = split(m, .42), on = still ? -1 : which({...m, mem: {}}, M.kinds(a, b)); fan(g, m, L, a, b, on); grid(g, m, Q, a, b, on); return; }
    const bob = still ? 0 : sin(m.t * 1.6), D = cols(m, {...R, h: R.h - (small ? 34 : 64)}, 2);
    [[a, AC, '첫째'], [b, BC, '둘째']].forEach(([j, c, nm], i) => { const B = D[i], n = round(2 * j), z = n ? j - floor((still ? 0 : m.t / .9) % (n + 1)) : 0, P = stage({x: B.x, y: B.y + (small ? 26 : 50), w: B.w, h: B.h - (small ? 34 : 64)}, M.len(j) * 1.15, M.len(j) * 1.06); card(g, B.x, B.y, B.w, B.h); axis(g, m, P, M.len(j) * 1.02); for (let v = -j; v <= j + .01; v++) cone(g, m, P, v, c, {r: sqrt(max(0, j * (j + 1) - v * v))}); arr(g, m, P, [0, 0, 0], [sqrt(max(0, j * (j + 1) - z * z)), 0, z], c); say(g, m, `${nm} ${frac(j)}, 상태 ${n + 1}개`, B.x + B.w / 2, B.y + (small ? 13 : 26), {halo: 0, c, px: 17}); });
    pill(g, m, '목표: j는 ½, 3/2, 5/2 셋', R.x + R.w / 2, R.y + R.h - (small ? 14 : 26), EC, {px: 18});
  };
  /* 문제 2: 스핀 ½ 셋 */
  const three = (g, m, done) => {
    const {small} = m, R = room(m), t = still ? 9 : m.t;
    if (!done) { const P = PAIR.flatMap(p => [[...p, 1], [...p, -1]]), n = still ? 8 : floor(m.t / .55) % 9, w = R.w / 4, h = (R.h - (small ? 20 : 40)) / 2; P.forEach((s, i) => { const x = R.x + w * (i % 4 + .5), y = R.y + h * (floor(i / 4) + .5), hh = min(h * .8, w * .95); tile(g, x, y, min(w * .88, hh * 1.15), hh, '#c9cfdd'); [AC, BC, GC].forEach((c, k) => { const dx = (k - 1) * hh * .3; pen.arrow(g, x + dx, y + s[k] * hh * .3, x + dx, y - s[k] * hh * .3, c, small ? 2.6 : 4.4); }); if (i === n && !still) { g.strokeStyle = EC; g.lineWidth = small ? 2.4 : 4; g.beginPath(); g.rect(x - min(w * .88, hh * 1.15) / 2, y - hh / 2, min(w * .88, hh * 1.15), hh); g.stroke(); } }); say(g, m, '모두 2 × 2 × 2 = 8상태', R.x + R.w / 2, R.y + R.h - (small ? 7 : 14), {px: 16}); return; }
    card(g, R.x, R.y, R.w, R.h); const y = [.16, .5, .84].map(k => R.y + R.h * k), d = min(small ? 17 : 32, R.w / 15, R.h / 9), X = R.x + R.w / 2, row = (cx, cy, n, c, al, tx) => faint(g, al, () => { for (let i = 0; i < n; i++) pen.box(g, cx + (i - n / 2) * d + 1.5, cy - d / 2, d - 3, d - 3, 4, c); say(g, m, tx, cx, cy + d / 2 + (small ? 9 : 16), {halo: 0, c, px: 16}); }), u = k => still ? 1 : ease((t - k) / .7), A = [X - R.w * .2, X + R.w * .24], ln = (x1, y1, x2, y2, al) => faint(g, al, () => pen.line(g, [[x1, y1 + d * .5 + (small ? 18 : 30)], [x2, y2 - d * .5 - (small ? 3 : 8)]], '#aab2c4', small ? 1.6 : 2.6));
    ln(X, y[0], A[0], y[1], u(.4)); ln(X, y[0], A[1], y[1], u(.4)); ln(A[0], y[1], A[0] - R.w * .15, y[2], u(1.8)); ln(A[0], y[1], A[0] + R.w * .15, y[2], u(1.8)); ln(A[1], y[1], A[1], y[2], u(1.8));
    row(X, y[0], 4, C.soft, 1, '스핀 둘, 4상태'); row(A[0], y[1], 3, EC, u(.6), 'S = 1'); row(A[1], y[1], 1, SC, u(.6), 'S = 0'); row(A[0] - R.w * .15, y[2], 4, GC, u(2), small ? '3/2' : 'S = 3/2, 4상태'); row(A[0] + R.w * .15, y[2], 2, BC, u(2), small ? '½' : 'S = ½, 2상태'); row(A[1], y[2], 2, BC, u(2), small ? '½' : 'S = ½, 2상태'); faint(g, u(1.6), () => say(g, m, '½ 하나 더', R.x + R.w * .9, (y[1] + y[2]) / 2 + 4, {halo: 0, al: 'right'}));
  };
  /* 문제 3: 따뜻한 수소 구름 */
  const warm = (g, m, done) => {
    const {small} = m, R = room(m), [L, Q] = cut(m, R, .56), t = still ? 2 : m.t, N = 48; g.save(); pen.box(g, L.x, L.y, L.w, L.h, 14, '#1d2140'); const nx = small ? 8 : 8, ny = N / nx, r = min(L.w / nx, (L.h - (small ? 20 : 40)) / ny) * .3;
    for (let i = 0; i < N; i++) { const a = (i * .618034) % 1, b = (i * .7548777) % 1, x = L.x + L.w * ((i % nx + .5 + .22 * (a - .5)) / nx) + (still ? 0 : sin(t * (.9 + a) + i) * r * .35), y = L.y + (small ? 4 : 10) + (L.h - (small ? 24 : 44)) * ((floor(i / nx) + .5 + .22 * (b - .5)) / ny) + (still ? 0 : cos(t * (.8 + b) + i * 2) * r * .35), up = (i * 7 + floor(i / 4)) % 4 !== 0; if (!done) { pen.dot(g, x, y, r * .55, 'rgba(190,205,240,.75)'); } else { const c = up ? '#ff9ae8' : '#9fb2cf', k = r * .9, w = small ? 1.8 : 3; pen.arrow(g, x - r * .35, y + k, x - r * .35, y - k, c, w); up ? pen.arrow(g, x + r * .35, y + k, x + r * .35, y - k, c, w) : pen.arrow(g, x + r * .35, y - k, x + r * .35, y + k, c, w); } }
    pen.text(g, '100 K의 수소 구름', L.x + L.w / 2, L.y + L.h - (small ? 10 : 18), small ? 13 : 16, {c: '#dfe4f7', w: 600, halo: 0}); g.restore();
    card(g, Q.x, Q.y, Q.w, Q.h); const ya = Q.y + Q.h * .36, yb = Q.y + Q.h * .74, x0 = Q.x + Q.w * .1, x1 = Q.x + Q.w * .9, d = Q.w * .17, u = done ? (still ? 1 : ease(t / .8)) : 0; say(g, m, '나란히 S = 1', Q.x + Q.w / 2, ya - (small ? 24 : 46), {halo: 0, c: EC, px: 16}); say(g, m, '반대 S = 0', Q.x + Q.w / 2, yb + (small ? 24 : 42), {halo: 0, c: SC, px: 16});
    for (let i = 0; i < 3; i++) pen.line(g, [[x0 + i * Q.w * .28, ya], [x0 + i * Q.w * .28 + Q.w * .23, ya]], EC, small ? 3 : 5); pen.line(g, [[x0 + Q.w * .28, yb], [x0 + Q.w * .51, yb]], SC, small ? 3 : 5);
    if (done) { faint(g, u, () => { pill(g, m, '4개 가운데 3개', Q.x + Q.w / 2, ya + (small ? 18 : 34), EC, {px: 18}); pill(g, m, '1개', Q.x + Q.w / 2, yb - (small ? 18 : 34), SC, {px: 18}); }); } else say(g, m, '몇 개씩?', Q.x + Q.w / 2, (ya + yb) / 2, {halo: 0, c: C.ink, px: 18});
  };

  const A_ = s => ab(s)[0], B_ = s => ab(s)[1], opt = {i: 1, min: .5, max: 2, step: .5, x0: .5, u: '', tag: () => '', fmt: x => frac(M.half(x))};
  const spins = {
    k: '두 스핀', nick: '두 스핀 더하기',
    s: {a: .5, b: .5}, b: {a: .5, b: .5}, act: 'a', cols: '1fr 1.1fr 1.15fr',
    n: {
      a: {...opt, at: [0, 0], n: '첫째 각운동량 j₁', c: AC},
      b: {...opt, at: [0, 1], n: '둘째 각운동량 j₂', c: BC},
      N: {at: [1, 0], n: '모든 상태 수', u: '개', d: 0, c: C.ink, f: s => M.states(...ab(s)), lo: () => 0, hi: () => 27, e: s => `${tint(AC, round(2 * A_(s) + 1))} × ${tint(BC, round(2 * B_(s) + 1))}`},
      J: {at: [1, 1], n: '나올 수 있는 j', u: '', d: 0, c: EC, tag: () => '', f: s => M.kinds(...ab(s)), fmt: (x, s) => M.js(...ab(s)).map(frac).join(', '), lo: () => 0, hi: () => 5.6, e: s => `${frac(abs(A_(s) - B_(s)))}부터 ${frac(A_(s) + B_(s))}까지 1씩`},
      K: {at: [2, .5], n: 'j마다 나눈 상태 수', u: '', d: 0, c: GC, tag: () => '', f: s => M.states(...ab(s)), fmt: (x, s) => M.split(...ab(s)).join(' + '), lo: () => 0, hi: () => 27, e: s => `모두 더하면 ${tint(C.ink, M.states(...ab(s)) + '개')}`},
    },
    l: [['a', 'N', '2j₁ + 1'], ['b', 'N', '2j₂ + 1'], ['a', 'J'], ['b', 'J'], ['J', 'K', '2j + 1개씩'], ['N', 'K', '같은 개수']],
    touch(m) { m.mem.own = 1; if (m.ui.build) m.ui.wait = 1; },
    enter(m) { m.mem.own = 0; },
    steps: [
      {
        k: '예상', h: '하나는 위, 하나는 아래.<br>더하면 크기는 0일까요?', p: '스핀은 전자가 가진 작은 각운동량이에요. 한 방향으로 재면 위 +½ħ 아니면 아래 −½ħ예요. 위쪽 성분을 더하면 0인데, 합의 크기도 0일까요?',
        show: [], fix: 1, ui: {guess: 1}, ask: ['언제나 0이다', '0일 때도 있다', '0일 수 없다'],
        a: {h: '옆이 같은 쪽이면<br>합이 남아 있어요', show: [], ui: {guess: 2}, p: ['위쪽 성분은 지워져도 옆 성분이 같은 쪽이면 √2 ħ가 남아요. 반대쪽일 때만 0이에요.', '맞아요. 옆 성분이 같은 쪽이면 √2 ħ가 남고, 반대쪽이면 모두 지워져 0이에요.', '옆 성분까지 반대쪽이면 모두 지워져요. 그때는 0이에요.']},
        go: '몇 가지나 될까요?',
      },
      {
        k: '세기', h: '두 스핀이 만드는 상태는<br>모두 네 가지예요', p: '첫째가 둘, 둘째가 둘이라 2 × 2 = 4예요. 위쪽 성분의 합은 1ħ, 0, 0, −1ħ예요. 0이 되는 길만 <b>둘</b>이에요.',
        show: ['a', 'b', 'N'], lit: ['a', 'b', 'N'], fix: 1, ui: {count: 1},
      },
      {
        k: '나누기', h: '넷은 셋과 하나로<br>나뉘어요', p: '합이 0인 둘은 섞어서 더하기 짝과 빼기 짝으로 다시 나눠요. 더하기 짝은 1ħ, −1ħ와 한 묶음(<b>S = 1</b>), 빼기 짝은 혼자(<b>S = 0</b>)예요. 그래서 4 = 3 + 1이에요.',
        show: ['a', 'b', 'N', 'J', 'K'], lit: ['N', 'J', 'K'], fix: 1, ui: {peel: 1},
      },
      {
        k: '나란히', h: '셋은 방향만 다르고<br>크기가 모두 √2 ħ예요', p: '「하나는 위, 하나는 아래」도 더하기 짝이면 옆으로 누운 합이 돼요. 크기는 √(1 × 2) ħ로 셋이 같아요. 나란하다고 해도 두 화살은 70.5° 벌어져 있어요.',
        show: ['a', 'b', 'N', 'J', 'K'], lit: ['J'], fix: 1, ui: {trio: 1},
      },
      {
        k: '부호', h: '더하기와 빼기는<br>옆으로 재면 드러나요', p: '위아래로 재면 두 짝은 똑같아 보여요. 그런데 옆으로 재면 더하기 짝은 늘 같은 쪽, 빼기 짝은 늘 반대쪽이에요. 빼기 짝은 어느 방향으로 재어도 반대라서 합이 0이에요.',
        show: ['a', 'b', 'N', 'J', 'K'], lit: ['J', 'K'], fix: 1, ui: {sign: 1},
      },
      {
        k: '전파', h: '수소의 두 스핀이 뒤집히면<br>21 cm 전파가 나와요', p: '수소는 전자와 양성자의 스핀이 <b>나란한 쪽의 에너지가 조금 높아요</b>. 반대쪽으로 바뀌며 전파를 내요. 저절로 바뀌는 데 평균 1100만 년쯤 걸려서, 여기서는 아주 빠르게 그렸어요.',
        show: ['a', 'b', 'N', 'J', 'K'], lit: ['J', 'K'], fix: 1, ui: {radio: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${frac(A_(s))}${A_(s) === 2 ? '와' : '과'} ${frac(B_(s))}${B_(s) === 2 ? '를' : '을'} 더하면<br>${M.kinds(...ab(s))}가지 j가 나와요`, p: '막대로 두 각운동량을 바꿔 보세요. 가장 작은 j는 둘의 차, 가장 큰 j는 둘의 합이에요. <b>j = |j₁ − j₂|, …, j₁ + j₂</b>',
        s: {a: 1, b: .5}, b: {a: .5, b: .5}, act: 'a', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '합이 ½, 3/2, 5/2 셋만 되는<br>짝을 만들어 보세요', p: '가장 큰 합과 가장 작은 합을 함께 맞춰 보세요.',
            s: {a: .5, b: .5}, b: {a: .5, b: .5}, act: 'a', show: ['a', 'b', 'N'], lit: ['a', 'b'], ui: {build: 1, wait: 1}, after: {wait: 0}, btn: '더해 보기', throw: () => 1,
            ok: ({s}) => A_(s) + B_(s) === 2.5 && abs(A_(s) - B_(s)) === .5, yes: '맞았어요. 1과 3/2예요', yp: '더하면 5/2, 빼면 ½이에요. 상태는 3 × 4 = 12개이고 6 + 4 + 2로 나뉘어요.',
            no: ({s}) => { const u = A_(s) + B_(s), d = abs(A_(s) - B_(s)); return u < 2.5 ? `가장 큰 합이 ${frac(u)}이라 모자라요.` : u > 2.5 ? `가장 큰 합이 ${frac(u)}이라 넘쳐요.` : `가장 큰 합은 맞아요. 그런데 가장 작은 합이 ${frac(d)}예요.`; },
          },
          {
            h: '스핀 ½ 셋을 더하면 S = ½인<br>묶음은 몇 개일까요?', p: '먼저 둘을 더하고, 그 결과에 하나를 더 얹어 보세요.',
            s: {a: .5, b: .5}, b: {a: .5, b: .5}, show: [], lit: [], keep: 1, fix: 1, ui: {three: 1}, after: {three: 2}, then: m => { m.t = 0; }, ask: ['없어요', '한 묶음', '두 묶음'], ok: 2,
            yes: '맞았어요. 두 묶음이에요', yp: 'S = 1에 ½을 더하면 3/2과 ½, S = 0에 ½을 더하면 ½이에요. 세어 보면 8 = 4 + 2 + 2예요.',
            why: ['S = 1에 ½을 거꾸로 더하면 얼마가 될까요?', '한 길만 셌어요. 둘을 더한 결과가 S = 0인 때도 있어요.', ''],
          },
          {
            h: '100 K 수소 구름에서 에너지가<br>높은 쪽에 있는 원자는?', p: '높은 쪽은 나란한 S = 1이에요. 두 칸의 차이 5.87 µeV는 100 K의 열에너지 8.6 meV보다 1000배 넘게 작아요.',
            s: {a: .5, b: .5}, b: {a: .5, b: .5}, show: [], lit: [], keep: 1, fix: 1, ui: {warm: 1}, after: {warm: 2}, then: m => { m.t = 0; }, ask: ['거의 없어요', '절반이에요', '4분의 3이에요'], ok: 2,
            yes: '맞았어요. 4분의 3이에요', yp: '칸의 차이가 아주 작으면 네 상태에 고르게 나뉘어요. 나란한 쪽이 세 상태라 3 ÷ 4예요.',
            why: ['열에너지가 칸의 차이보다 훨씬 커서 위 칸에도 쉽게 올라가요.', '칸은 둘이지만 상태의 수가 서로 달라요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      back(g, w, h);
      if (ui.guess) guess(g, m, ui.guess > 1);
      else if (ui.count) count(g, m);
      else if (ui.peel) peel(g, m);
      else if (ui.trio) trio(g, m);
      else if (ui.sign) sign(g, m);
      else if (ui.radio) radio(g, m);
      else if (ui.build) build(g, m);
      else if (ui.three) three(g, m, ui.three > 1);
      else if (ui.warm) warm(g, m, ui.warm > 1);
      else free(g, m);
      veil(g, m, BG);
    },
  };

  /* ══ 2. 노란 두 줄 ══ 파장은 nm(공기에서 잰 값) */
  const YE = M.eV(589.3), YR = LT.rgb(YE), YEL = LT.css(YR), YT = LT.dark(YE), LC = C.blue, NB_ = C.orangeT, UPC = C.green, DNC = C.red;
  const L2 = '589.0', L1 = '589.6';
  /* 스펙트럼: 파장 범위 [lo, hi] 를 어두운 띠로 */
  const spec = (g, m, Q, lo, hi, o = {}) => {
    const {small} = m, y1 = Q.y + Q.h - (small ? 32 : 56), X = v => Q.x + Q.w * (v - lo) / (hi - lo), wd = hi - lo; pen.box(g, Q.x, Q.y, Q.w, y1 - Q.y, small ? 6 : 10, '#0d0f16');
    if (wd > 20) { g.save(); g.beginPath(); g.rect(Q.x, Q.y, Q.w, y1 - Q.y); g.clip(); g.globalAlpha = .2 * clamp((wd - 20) / 150, 0, 1); const q = g.createLinearGradient(Q.x, 0, Q.x + Q.w, 0); for (let i = 0; i <= 24; i++) q.addColorStop(i / 24, LT.css(LT.rgb(M.eV(mix(lo, hi, i / 24))))); g.fillStyle = q; g.fillRect(Q.x, Q.y, Q.w, y1 - Q.y); g.restore(); }
    const lw = small ? 4 : 7, one = X(M.D1) - X(M.D2) < lw * .6; [[M.D2, o.a2 ?? 1, L2], [M.D1, o.a1 ?? .55, L1]].forEach(([v, a, t], i) => { const x = one ? X(589.3) : X(v); if (one && i) return; faint(g, one ? 1 : a, () => { const q = g.createLinearGradient(x - lw * 2.4, 0, x + lw * 2.4, 0); q.addColorStop(0, LT.css(YR, 0)); q.addColorStop(.5, LT.css(YR, .55)); q.addColorStop(1, LT.css(YR, 0)); g.fillStyle = q; g.fillRect(x - lw * 2.4, Q.y, lw * 4.8, y1 - Q.y); pen.box(g, x - lw / 2, Q.y, lw, y1 - Q.y, 1, '#ffe08a'); }); if (o.tag && !one) pen.text(g, t, x + (i ? 1 : -1) * (small ? 9 : 16), Q.y + (small ? 12 : 24), small ? 13 : 17, {c: '#ffe9ae', w: 600, halo: 0, al: i ? 'left' : 'right'}); });
    const st = wd > 150 ? 100 : wd > 30 ? 20 : wd > 8 ? 5 : wd > 3 ? 1 : .5; for (let v = ceil(lo / st) * st; v <= hi + 1e-6; v += st) { const x = X(v); if (x < Q.x + (small ? 14 : 22) || x > Q.x + Q.w - (small ? 14 : 22)) continue; pen.line(g, [[x, y1], [x, y1 + 5]], '#9aa6b5', 1.6); say(g, m, num(v, st < 1 ? 1 : 0), x, y1 + (small ? 12 : 20), {halo: 0}); } say(g, m, '파장 (nm)', Q.x + Q.w / 2, y1 + (small ? 25 : 42), {halo: 0});
    return X;
  };
  /* 나트륨 등 */
  const lamp = (g, m, x, y, z) => { const f = still ? 1 : .94 + .06 * sin(m.t * 5), q = g.createRadialGradient(x, y, 4 * z, x, y, 92 * z); q.addColorStop(0, LT.css(YR, .5 * f)); q.addColorStop(1, LT.css(YR, 0)); pen.dot(g, x, y, 92 * z, q); pen.box(g, x - 48 * z, y - 21 * z, 96 * z, 42 * z, 21 * z, '#fff6d8'); pen.box(g, x - 40 * z, y - 12 * z, 80 * z, 24 * z, 12 * z, '#ffd257'); pen.box(g, x - 32 * z, y - 5 * z, 64 * z, 10 * z, 5 * z, '#fff4c4'); for (const s of [-1, 1]) { pen.box(g, x + s * 52 * z - 9 * z, y - 17 * z, 18 * z, 34 * z, 4 * z, '#5b6676'); pen.box(g, x + s * 64 * z - 4 * z, y - 7 * z, 8 * z, 14 * z, 2 * z, '#8b96a6'); } };
  const ask2 = (g, m, done) => {
    const {small} = m, R = room(m), hT = small ? 74 : 150, T = {...R, h: hT}, B = {...R, y: R.y + hT + (small ? 2 : 8), h: R.h - hT - (small ? 2 : 8)}, z = small ? .58 : 1, y = T.y + T.h * .5, xl = T.x + 82 * z, xg = T.x + T.w * .56, t = still ? 5 : m.t; lamp(g, m, xl, y, z); say(g, m, '나트륨 등', xl, y + 21 * z + (small ? 11 : 24), {c: YT});
    g.save(); g.translate(xg, y); g.rotate(-.18); pen.box(g, -5 * z, -50 * z, 10 * z, 100 * z, 3, '#b9cbe2'); for (let i = -8; i <= 8; i++) pen.line(g, [[-5 * z, i * 5.6 * z], [5 * z, i * 5.6 * z]], '#6f86a8', 1); g.restore(); say(g, m, '회절격자', xg + (small ? 12 : 22), y - (small ? 24 : 40), {al: 'left'});
    const x2 = T.x + T.w * .96, y2 = T.y + T.h * .93; pen.line(g, [[xl + 74 * z, y], [xg - 8 * z, y]], LT.css(YR, .28), small ? 6 : 12); pen.line(g, [[xg + 8 * z, y], [x2, y2]], LT.css(YR, .28), small ? 6 : 12);
    for (let i = 0; i < 4; i++) { const u = ((still ? .3 : t * .3) + i / 4) % 1, a = xl + 88 * z, w = xg - a, L = w + Math.hypot(x2 - xg, y2 - y), d = u * L; if (d < w - 22 * z) LT.packet(g, a + d, y, 0, YE, t, small); else if (d > w + 24 * z && d < L - 14) { const k = (d - w) / (L - w), an = Math.atan2(y2 - y, x2 - xg); LT.packet(g, mix(xg, x2, k), mix(y, y2, k), an, YE, t, small); } }
    if (!done) { spec(g, m, B, 400, 700); return; }
    const k = still ? 1 : ease((t - .5) / 3.2), W = 300 * (1.8 / 300) ** k, c = mix(550, 589.3, 1 - (1 - k) ** 6), lo = clamp(c - W / 2, 400, 700 - W); spec(g, m, B, k < 1 ? lo : 588.4, k < 1 ? lo + W : 590.2, {tag: k > .98});
    if (k > .98) say(g, m, small ? '색은 눈으로 못 가려요' : '색 차이는 눈으로 가릴 수 없어요', B.x + B.w, B.y + B.h - (small ? 7 : 14), {al: 'right', halo: 0, c: YT});
  };
  /* 칸과 빛 */
  const rail = (g, m, x0, x1, y, c, w) => pen.line(g, [[x0, y], [x1, y]], c, w || (m.small ? 3 : 5));
  const levels = (g, m) => {
    const {small} = m, [L, Q] = split(m, .5), D = 3.4, t = still ? 1.9 : m.t, n = floor(t / D), u = t - n * D, up = n % 2 === 0, px = 16;
    card(g, L.x, L.y, L.w, L.h); card(g, Q.x, Q.y, Q.w, Q.h); say(g, m, '나트륨의 바깥 전자', L.x + L.w / 2, L.y + (small ? 13 : 26), {halo: 0, px});
    const ya = L.y + L.h * .26, yb = L.y + L.h * .84, x0 = L.x + L.w * .2, x1 = L.x + L.w * .66; rail(g, m, x0, x1, ya, EC); rail(g, m, x0, x1, yb, SC); say(g, m, '3p', x0 - (small ? 6 : 14), ya, {al: 'right', halo: 0, c: EC, px: 18}); say(g, m, '3s', x0 - (small ? 6 : 14), yb, {al: 'right', halo: 0, c: SC, px: 18});
    const xs = x1 - L.w * .07; pen.span(g, xs, ya + 5, xs, yb - 5, '#9aa3b5', small ? 1.5 : 2.4, small ? 3 : 5); say(g, m, '2.1 eV', xs + (small ? 5 : 11), (ya + yb) / 2 + (small ? 14 : 26), {al: 'left', halo: 0, c: C.ink, px: 17});
    const Y2 = Q.y + Q.h * .36, Y1 = Q.y + Q.h * .7, X0 = Q.x + Q.w * .1, X1 = Q.x + Q.w * .9; pen.area(g, [[x1 + 4, ya - 4], [Q.x, Q.y + Q.h * .2], [Q.x, Q.y + Q.h * .86], [x1 + 4, ya + 4]], 'rgba(160,58,148,.07)'); say(g, m, small ? '3p를 크게' : '3p 칸을 크게 늘여 보면', Q.x + Q.w / 2, Q.y + (small ? 13 : 26), {halo: 0, px});
    rail(g, m, X0, X1, Y2, UPC); rail(g, m, X0, X1, Y1, DNC); say(g, m, `j = 3/2`, X1, Y2 - (small ? 11 : 21), {al: 'right', halo: 0, c: UPC, px}); say(g, m, `j = ½`, X1, Y1 + (small ? 12 : 23), {al: 'right', halo: 0, c: DNC, px}); pen.span(g, X0 + Q.w * .36, Y2 + 5, X0 + Q.w * .36, Y1 - 5, C.ink, small ? 1.6 : 2.6, small ? 3 : 6); say(g, m, '2.1 meV', X0 + Q.w * .36 + (small ? 6 : 13), (Y1 + Y2) / 2, {al: 'left', halo: 0, c: C.ink, px: 17});
    const fall = ease((u - .8) / .5), a = clamp(u / .25, 0, 1) * (1 - ease((u - D + .3) / .28)), c = up ? UPC : DNC, r = small ? 5.5 : 9.5; faint(g, a, () => { pen.ball(g, x0 + L.w * .12, mix(ya, yb, fall) - r - 2, r, c); faint(g, 1 - fall, () => pen.ball(g, X0 + Q.w * .12, (up ? Y2 : Y1) - r - 2, r, c)); if (fall > .6) { const k = clamp((u - 1.15) / 1.6, 0, 1), x = mix(x0 + L.w * .2, xs - (small ? 30 : 46), still ? .5 : min(1, k * 1.2)); faint(g, still ? 1 : 1 - ease((k - .7) / .3), () => LT.packet(g, x, (ya + yb) / 2 - (small ? 8 : 10), 0, YE, t, small)); pill(g, m, `${up ? L2 : L1} nm`, Q.x + Q.w / 2, Q.y + Q.h - (small ? 14 : 26), YT, {px: 18}); } });
  };
  /* 전자의 자리에서 보면 핵이 돈다 */
  const EL2 = .34, nuc = (g, x, y, r) => { ball(g, x, y, r, '#cf4436', '#f2998c'); pen.text(g, '+', x, y, r * 1.5, {c: '#fff', w: 700, halo: 0}); }, ele = (g, x, y, r) => { ball(g, x, y, r, '#2f6fce', '#9cc1f5'); pen.text(g, '−', x, y, r * 1.6, {c: '#fff', w: 700, halo: 0}); };
  const field = (g, m) => {
    const {small} = m, R = room(m), low = small ? 20 : 34, [L, Q] = cut(m, {...R, h: R.h - low}, .46), t = still ? 2 : m.t, f = still ? -.5 : t * 1.5, orb = (B, cx, cy, rx, mid, mv, rm, rv, lab) => { const ell = (a, b, al) => { g.beginPath(); g.ellipse(cx, cy, rx, rx * EL2, 0, a, b); g.strokeStyle = `rgba(90,104,130,${al})`; g.lineWidth = small ? 1.6 : 2.6; g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]); }; ell(PI, TAU, .35); const p = [cx + rx * cos(f), cy - rx * EL2 * sin(f)], bk = sin(f) > 0; if (bk) mv(g, ...p, rv); lab(); mid(g, cx, cy, rm); ell(0, PI, .75); if (!bk) mv(g, ...p, rv); };
    for (const B of [L, Q]) card(g, B.x, B.y, B.w, B.h); say(g, m, small ? '핵에서 보면' : '핵에서 보면 전자가 돌아요', L.x + L.w / 2, L.y + (small ? 13 : 26), {halo: 0, px: 16, c: C.ink}); say(g, m, small ? '전자에서 보면' : '전자에서 보면 핵이 돌아요', Q.x + Q.w / 2, Q.y + (small ? 13 : 26), {halo: 0, px: 16, c: C.ink});
    const rn = small ? 10 : 20, re = small ? 7.5 : 14, cyL = L.y + L.h * .66, tl = L.y + L.h * .25, cx = L.x + L.w / 2; orb(L, cx, cyL, L.w * .36, nuc, ele, rn, re, () => { pen.arrow(g, cx, cyL, cx, tl, LC, small ? 4 : 7); }); say(g, m, '궤도 L', cx + (small ? 8 : 14), tl + (small ? 6 : 10), {al: 'left', halo: 0, c: LC, px: 17});
    const c2 = Q.x + Q.w * .36, cy = Q.y + Q.h * .62, rx = Q.w * .28, th = (still ? 0 : key(t, [[0, 0], [2.6, 0], [3.4, 1], [6.2, 1], [7, 0]])), T2 = Q.y + Q.h * .2, a = th * PI, ls = Q.h * .25;
    orb(Q, c2, cy, rx, (g, x, y, r) => { pen.arrow(g, x - ls * .9 * sin(a), y + ls * .9 * cos(a), x + ls * sin(a), y - ls * cos(a), NB_, small ? 4 : 7); ele(g, x, y, r); }, nuc, small ? 9 : 17, small ? 9 : 17, () => { for (const d of [-1, 1]) { const x = c2 + d * rx * .48; pen.arrow(g, x, Q.y + Q.h * .86, x, T2, '#4a9a63', small ? 2 : 3.4); } }); say(g, m, small ? '자기장' : '핵이 만든 자기장', c2 - rx * .48, T2 - (small ? 9 : 16), {halo: 0, c: GC, px: 16}); say(g, m, '스핀 S', c2, Q.y + Q.h * .94, {halo: 0, c: NB_, px: 16});
    const ex = Q.x + Q.w * .71, e1 = Q.x + Q.w * .97, xl = Q.x + Q.w * .87, yh = Q.y + Q.h * .36, yl = Q.y + Q.h * .74; say(g, m, '에너지', (ex + e1) / 2, Q.y + Q.h * .22, {halo: 0}); rail(g, m, ex, e1, yh, UPC); rail(g, m, ex, e1, yl, DNC); say(g, m, '나란히', xl, yh + (small ? 12 : 22), {halo: 0, c: UPC, px: 16}); say(g, m, '거꾸로', xl, yl + (small ? 12 : 22), {halo: 0, c: DNC, px: 16}); pen.ball(g, Q.x + Q.w * .74, mix(yh, yl, th) - (small ? 7 : 12), small ? 5 : 8.5, NB_);
    say(g, m, small ? '크기와 빠르기는 실제와 달라요' : '크기와 빠르기는 실제와 달라요. 도는 모습은 고전적으로 그린 거예요', R.x + R.w / 2, R.y + R.h - (small ? 7 : 10));
  };
  /* L 을 세우고 그 끝에 S 를 붙인다. th 는 둘 사이의 각(도) */
  const tri = (g, m, Q, l, th, o = {}) => {
    const {small} = m, A = M.len(l), B = M.len(.5), J = sqrt(max(0, A * A + B * B + 2 * A * B * cos(th * RAD))), K = min(Q.w / 2.5, (Q.h - (small ? 34 : 62)) / (A + B + .15)), cx = Q.x + Q.w * .4, cy = Q.y + Q.h - (small ? 14 : 24), T = [cx, cy - K * A], E = [T[0] + K * B * sin(th * RAD), T[1] - K * B * cos(th * RAD)];
    g.beginPath(); g.arc(T[0], T[1], K * B, 0, 7); g.strokeStyle = NB_ + '55'; g.lineWidth = small ? 1.3 : 2; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); pen.arrow(g, cx, cy, E[0], E[1], EC, small ? 4.4 : 8); pen.arrow(g, cx, cy, T[0], T[1], LC, small ? 3.4 : 6); pen.arrow(g, T[0], T[1], E[0], E[1], NB_, small ? 3.4 : 6); pen.dot(g, cx, cy, small ? 2.6 : 4.5, '#4b5566');
    say(g, m, 'L', cx - (small ? 9 : 17), (cy + T[1]) / 2, {c: LC, px: 20}); say(g, m, 'S', (T[0] + E[0]) / 2 - cos(th * RAD) * (small ? 12 : 21), (T[1] + E[1]) / 2 - sin(th * RAD) * (small ? 12 : 21), {c: NB_, px: 20}); if (o.J !== 0) say(g, m, 'J', mix(cx, E[0], .6) + (small ? 8 : 16), mix(cy, E[1], .6) + (small ? 6 : 12), {c: EC, px: 20, al: 'left'}); return {J, E, T, K, cx, cy};
  };
  const TU = M.angle(1, .5, 1.5), TD = M.angle(1, .5, .5);
  const dots = (g, m) => {
    const {small} = m, [L, Q] = split(m, .46), w = still ? 0 : key(m.t, [[0, 0], [3.2, 0], [4, 1], [7.2, 1], [8, 0]]), th = mix(TU, TD, w), ok = w < .01 || w > .99, up = w < .5; card(g, L.x, L.y, L.w, L.h); const V = tri(g, m, {...L, y: L.y + (small ? 22 : 40), h: L.h - (small ? 22 : 40)}, 1, th), jj = V.J * V.J; say(g, m, up ? (small ? '나란한 쪽' : '나란한 쪽, 사이 각 66°') : small ? '거꾸로인 쪽' : '거꾸로인 쪽, 사이 각 145°', L.x + L.w / 2, L.y + (small ? 13 : 26), {halo: 0, c: up ? UPC : DNC, px: 17});
    card(g, Q.x, Q.y, Q.w, Q.h); const y0 = Q.y + Q.h * .61, K = Q.h * .4 / 4, bw = Q.w * .2, X = i => Q.x + Q.w * (.2 + .3 * i), px = 16; say(g, m, small ? '남는 것의 절반' : 'J²에서 L²과 S²을 빼고 남는 것', Q.x + Q.w / 2, Q.y + (small ? 13 : 26), {halo: 0, px, c: C.ink}); pen.line(g, [[Q.x + Q.w * .06, y0], [Q.x + Q.w * .94, y0]], '#aab2c4', small ? 1.6 : 2.4);
    pen.box(g, X(0) - bw / 2, y0 - K * jj, bw, K * jj, 3, EC); pen.box(g, X(1) - bw / 2, y0 - K * 2, bw, K * 2, 3, LC); pen.box(g, X(1) - bw / 2, y0 - K * 2.75, bw, K * .75 - 1.5, 3, NB_); const d = jj - 2.75, hh = abs(d) * K; pen.box(g, X(2) - bw / 2, d > 0 ? y0 - hh : y0, bw, max(1, hh), 3, d > 0 ? UPC : DNC); pen.line(g, [[X(0) + bw / 2, y0 - K * jj], [X(1) - bw / 2, y0 - K * jj]], '#8f98a8', 1.6, [4, 4]);
    say(g, m, 'J²', X(0), y0 + (small ? 12 : 22), {halo: 0, c: EC, px}); say(g, m, small ? 'L²+S²' : 'L² + S²', X(1), y0 + (small ? 12 : 22), {halo: 0, c: LC, px}); say(g, m, '남는 것', X(2), d > 0 ? y0 + (small ? 12 : 22) : y0 - (small ? 11 : 20), {halo: 0, c: d > 0 ? UPC : DNC, px});
    if (ok) { say(g, m, up ? '3.75' : '0.75', X(0), y0 - K * jj - (small ? 10 : 18), {halo: 0, c: EC, px}); say(g, m, '2.75', X(1), y0 - K * 2.75 - (small ? 10 : 18), {halo: 0, c: LC, px}); say(g, m, up ? '1' : '−2', X(2), d > 0 ? y0 - hh - (small ? 10 : 18) : y0 + hh + (small ? 10 : 18), {halo: 0, c: up ? UPC : DNC, px}); } pill(g, m, ok ? `L·S = ${up ? '½' : '−1'} ħ²` : '사이 값은 없어요', Q.x + Q.w * (small ? .5 : .42), Q.y + Q.h - (small ? 14 : 24), ok ? (up ? UPC : DNC) : C.soft, {px: 18});
  };
  /* 무게 중심은 제자리 */
  const mid = (g, m) => {
    const {small} = m, [L, Q] = split(m, .42), T = 9, t = still ? 7 : m.t % T, sp = ease((t - .5) / 1.1) * (1 - ease((t - 8.4) / .5)), px = 16; card(g, L.x, L.y, L.w, L.h); card(g, Q.x, Q.y, Q.w, Q.h); const yc = L.y + L.h * .46, K = L.h * .3, x0 = L.x + L.w * .1, x1 = L.x + L.w * .9; say(g, m, '3p의 여섯 상태', L.x + L.w / 2, L.y + (small ? 13 : 26), {halo: 0, px, c: C.ink}); pen.line(g, [[x0, yc], [x1, yc]], '#9aa3b5', small ? 1.6 : 2.4, [6, 5]);
    const yu = yc - K * .5 * sp, yd = yc + K * sp; rail(g, m, x0, x1, yu, sp > .05 ? UPC : EC); rail(g, m, x0, x1, yd, sp > .05 ? DNC : EC); const r = min(L.w * .055, small ? 6 : 12); for (let i = 0; i < 6; i++) pen.ball(g, x0 + (x1 - x0) * (i + .5) / 6, (i < 4 ? yu : yd) - r - (small ? 2 : 3), r, sp < .05 ? EC : i < 4 ? UPC : DNC); faint(g, clamp(sp * 3 - 2, 0, 1), () => { say(g, m, small ? 'j = 3/2, 넷' : 'j = 3/2, 상태 넷', (x0 + x1) / 2, yu - r * 2 - (small ? 15 : 24), {halo: 0, c: UPC, px}); say(g, m, small ? 'j = ½, 둘' : 'j = ½, 상태 둘', (x0 + x1) / 2, yd + (small ? 12 : 23), {halo: 0, c: DNC, px}); });
    const Y = Q.y + Q.h * .5, u = Q.h * .28, w = Q.w * .125, X = i => Q.x + Q.w * .5 + (i - 2.5) * Q.w * .15; say(g, m, small ? '상태마다 옮겨 간 만큼' : '상태마다 옮겨 간 에너지', Q.x + Q.w / 2, Q.y + (small ? 13 : 26), {halo: 0, px, c: C.ink}); pen.line(g, [[Q.x + Q.w * .05, Y], [Q.x + Q.w * .95, Y]], '#9aa3b5', small ? 1.6 : 2.4, [6, 5]);
    if (sp > .02) for (const i of [4, 5]) { pen.box(g, X(i) - w / 2, Y, w, max(.5, u * sp), 3, DNC + '33'); g.strokeStyle = DNC; g.lineWidth = small ? 1.6 : 2.6; g.strokeRect(X(i) - w / 2, Y, w, u * sp); }
    for (let i = 0; i < 4; i++) { const k = ease((t - 3.2 - i * .55) / .7) * (1 - ease((t - 8.3) / .2)), a = [X(i) - w / 2, Y - u * .5 * sp], b = [X(4 + (i >> 1)) - w / 2, Y + u * .5 * (i % 2)]; pen.box(g, mix(a[0], b[0], k), mix(a[1], b[1], k) - sin(PI * k) * u * .35, w, max(.5, u * .5 * sp - 1.5), 3, UPC); }
    faint(g, clamp(sp * 3 - 2, 0, 1), () => { if (t < 3.1) say(g, m, '+½씩 넷', X(1.5), Y - u * .5 - (small ? 11 : 20), {halo: 0, c: UPC, px}); say(g, m, '−1씩 둘', X(4.5), Y + u + (small ? 12 : 22), {halo: 0, c: DNC, px}); }); faint(g, clamp((t - 5.7) / .4, 0, 1) * (1 - ease((t - 8.2) / .3)), () => pill(g, m, '4 × ½ − 2 × 1 = 0', Q.x + Q.w / 2, Q.y + Q.h - (small ? 14 : 27), C.ink, {px: 18}));
  };
  /* 세기 2:1 */
  const ORD = [0, 4, 2, 1, 3, 5];
  const bright = (g, m) => {
    const {small} = m, [L, Q] = split(m, .44), rate = 2.6, T = 18 / rate + 3, t = still ? 9 : m.t % T, al = still ? 1 : 1 - ease((t - T + .5) / .45), px = 16; card(g, L.x, L.y, L.w, L.h); const x0 = L.x + L.w * .08, x1 = L.x + L.w * .92, xm = mix(x0, x1, .645), yu = L.y + L.h * .3, yd = L.y + L.h * .44, yb = L.y + L.h * .88, r = min(L.w * .05, small ? 5.5 : 11), X = i => mix(x0, x1, (i + .5) / 6); rail(g, m, x0, xm, yu, UPC); rail(g, m, xm + 6, x1, yd, DNC); rail(g, m, x0, x1, yb, SC);
    say(g, m, small ? '넷' : '상태 넷', (x0 + xm) / 2, yu - r * 2 - (small ? 11 : 20), {halo: 0, c: UPC, px}); say(g, m, small ? '둘' : '상태 둘', (xm + x1) / 2, yu - r * 2 - (small ? 11 : 20), {halo: 0, c: DNC, px}); say(g, m, '3s', x1, yb + (small ? 12 : 22), {al: 'right', halo: 0, c: SC, px}); for (let i = 0; i < 6; i++) pen.ball(g, X(i), (i < 4 ? yu : yd) - r - 3, r, i < 4 ? UPC : DNC, .35);
    const cn = [0, 0]; for (let k = 0; k < 18; k++) { const v = t - k / rate, i = ORD[k % 6], a = i < 4 ? 0 : 1; if (v < 0) break; if (v > .5) cn[a]++; if (still || v > 1.3) continue; const y0 = a ? yd : yu; if (v < .5) pen.ball(g, X(i), mix(y0, yb, ease(v / .45)) - r - 3, r, a ? DNC : UPC); else { const q = (v - .5) / .8; faint(g, 1 - ease((q - .75) / .25), () => LT.packet(g, mix(X(i), L.x + L.w, q), (y0 + yb) / 2 + (a ? 12 : -12), 0, YE, t, small)); } }
    const B = {x: Q.x, y: Q.y, w: Q.w, h: Q.h * .46}; spec(g, m, B, 588.4, 590.2, {tag: 1, a2: .12 + .88 * cn[0] / 12 * al, a1: .12 + .88 * cn[1] / 12 * al}); const D = {x: Q.x, y: Q.y + Q.h * .46 + (small ? 4 : 12), w: Q.w, h: Q.h * .54 - (small ? 4 : 12)}; card(g, D.x, D.y, D.w, D.h); const bh = D.h * .24, bx = D.x + (small ? 46 : 82), bw = D.w - (small ? 82 : 150); [[L2, UPC], [L1, DNC]].forEach(([s, c], i) => { const y = D.y + D.h * (.2 + .36 * i); say(g, m, s, bx - (small ? 6 : 12), y + bh / 2, {al: 'right', halo: 0, c: YT, px}); pen.box(g, bx, y, bw, bh, 4, '#eceef5'); if (cn[i]) pen.box(g, bx, y, bw * cn[i] / 12 * (al > .05 ? 1 : 0), bh, 4, c); say(g, m, `${cn[i]}개`, bx + bw + (small ? 5 : 10), y + bh / 2, {al: 'left', halo: 0, c, px}); }); say(g, m, small ? '나온 광자 수' : '나온 광자의 수', D.x + D.w / 2, D.y + D.h - (small ? 8 : 14), {halo: 0});
  };
  /* 바꿔 보기와 문제 1 */
  const Lo = s => clamp(round(s.l), 1, 3), Up = s => (s.p > .5 ? 1 : 0);
  const free2 = (g, m, hide) => {
    const {small} = m, [L, Q] = split(m, .44), l = Lo(m.s), p = Up(m.s), th = mix(M.angle(l, .5, l - .5), M.angle(l, .5, l + .5), clamp(m.s.p, 0, 1)), px = 16; card(g, L.x, L.y, L.w, L.h); say(g, m, `l${NB}=${NB}${l}, ${p ? '나란히' : '거꾸로'}`, L.x + L.w / 2, L.y + (small ? 13 : 26), {halo: 0, px: 17, c: C.ink}); tri(g, m, {...L, y: L.y + (small ? 20 : 38), h: L.h - (small ? 20 : 38)}, l, th);
    card(g, Q.x, Q.y, Q.w, Q.h); const yc = Q.y + Q.h * .46, K = Q.h * .36 / 2, x0 = Q.x + Q.w * .07, x1 = Q.x + Q.w * (small ? .66 : .7), n1 = M.num2(l, 1), n0 = M.num2(l, 0), r = min((x1 - x0) / 18, small ? 5 : 11), yu = yc - K * M.LS(l, 1), yd = yc - K * M.LS(l, 0); pen.line(g, [[x0, yc], [x1, yc]], '#9aa3b5', small ? 1.6 : 2.4, [6, 5]);
    if (hide) { say(g, m, 'L·S가 얼마일까요?', Q.x + Q.w / 2, Q.y + (small ? 13 : 26), {halo: 0, px, c: C.ink}); const yy = yc - K * (still ? .6 : .25 + 1.05 * sin(m.t * 1.3)); pen.line(g, [[x0, yy], [x1, yy]], EC, small ? 3 : 5, [8, 7]); pen.text(g, '?', x1 + (small ? 16 : 30), yy, small ? 22 : 36, {c: EC, w: 700, halo: 0}); pen.line(g, [[x0, yc + K * 1.5], [x1, yc + K * 1.5]], GC, small ? 1.8 : 3, [4, 4]); say(g, m, small ? '목표' : '목표 −3/2', x1 + (small ? 5 : 12), yc + K * 1.5, {al: 'left', halo: 0, c: GC, px}); return; }
    say(g, m, small ? '갈라진 칸' : '갈라진 칸과 상태 수', Q.x + Q.w / 2, Q.y + (small ? 13 : 26), {halo: 0, px, c: C.ink}); [[yu, n1, UPC, 1, l + .5], [yd, n0, DNC, 0, l - .5]].forEach(([y, n, c, q, j]) => faint(g, p === q ? 1 : .32, () => { rail(g, m, x0, x1, y, c); const hi = p === q && !still ? floor(m.t / .45) % (n + 2) : -1; for (let i = 0; i < n; i++) { const e = i === hi; pen.ball(g, mix(x0, x1, (i + .5) / n), y - r - 3 - (e ? r * .7 : 0), r, c); } say(g, m, small ? frac(M.LS(l, q)) : `${frac(M.LS(l, q))} ħ²`, x1 + (small ? 6 : 14), y, {al: 'left', halo: 0, c, px: 18}); say(g, m, `j${NB}=${NB}${frac(j)}, ${n}개`, (x0 + x1) / 2, y + (small ? 12 : 22), {halo: 0, c, px}); }));
  };
  /* 문제 2: 0.6 nm → 에너지 */
  const conv = (g, m, done) => {
    const {small} = m, R = room(m), [A, B] = [{...R, h: R.h * .46}, {...R, y: R.y + R.h * .46 + (small ? 4 : 12), h: R.h * .54 - (small ? 4 : 12)}], t = still ? 3 : m.t, tw = still ? 1 : .8 + .2 * sin(t * 2), X = spec(g, m, A, 588.4, 590.2, {tag: 1, a2: tw, a1: .6 * tw}), y = A.y + (A.h - (small ? 32 : 56)) * .68; pen.span(g, X(M.D2) + 5, y, X(M.D1) - 5, y, '#fff', small ? 1.6 : 2.4, small ? 3 : 5); pen.text(g, '0.6 nm', (X(M.D2) + X(M.D1)) / 2, y - (small ? 10 : 18), small ? 13 : 17, {c: '#fff', w: 600, halo: 0});
    card(g, B.x, B.y, B.w, B.h); const x0 = B.x + B.w * .12, x1 = B.x + B.w * .46, yb = B.y + B.h * .84, u = done ? (still ? 1 : ease(t / .8)) : 0, y2 = B.y + B.h * .24, y1 = B.y + B.h * .46; rail(g, m, x0, mix(x0, x1, .48), y2, UPC); rail(g, m, mix(x0, x1, .52), x1, y1, DNC); rail(g, m, x0, x1, yb, SC); const k = still ? .5 : (t * .5) % 1, a = floor(t * .5) % 2; pen.ball(g, x0 + (x1 - x0) * (a ? .76 : .24), mix(a ? y1 : y2, yb, ease(min(1, k * 1.5))) - (small ? 7 : 12), small ? 5 : 9, a ? DNC : UPC);
    pen.span(g, x1 + (small ? 10 : 20), y2, x1 + (small ? 10 : 20), y1, C.ink, small ? 1.6 : 2.6, small ? 3 : 6); if (!done) pen.text(g, '?', x1 + (small ? 26 : 48), (y1 + y2) / 2, small ? 24 : 40, {c: EC, w: 700, halo: 0}); else faint(g, u, () => pill(g, m, '2.1 meV', x1 + (small ? 18 : 36), (y1 + y2) / 2, EC, {px: 20, al: 'left'})); say(g, m, small ? '칸 사이는 과장했어요' : '위 두 칸의 사이는 크게 늘여 그렸어요', B.x + B.w * .97, yb, {al: 'right', halo: 0});
  };
  /* 문제 3: l = 0 */
  const sOrb = (g, m, done) => {
    const {small} = m, [L, Q] = split(m, .5), t = still ? 2 : m.t, x = L.x + L.w / 2, y = L.y + L.h * .52, r = min(L.w, L.h) * .4 * (still ? 1 : 1 + .03 * sin(t * 2)); card(g, L.x, L.y, L.w, L.h); card(g, Q.x, Q.y, Q.w, Q.h); const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(35,96,196,.5)'); q.addColorStop(.5, 'rgba(35,96,196,.2)'); q.addColorStop(1, 'rgba(35,96,196,0)'); pen.dot(g, x, y, r, q); ball(g, x, y, small ? 4 : 7, '#cf4436', '#f2998c'); const a = still ? 0 : key(t, [[0, 0], [1.6, 0], [2.3, PI], [4, PI], [4.7, 0]]), s = r * .55, ex = x + r * .45; pen.arrow(g, ex - s * .6 * sin(a), y + s * .6 * cos(a), ex + s * .6 * sin(a), y - s * .6 * cos(a), NB_, small ? 4 : 7); ele(g, ex, y, small ? 7 : 12); say(g, m, 'l = 0인 전자', x, L.y + (small ? 13 : 26), {halo: 0, px: 17, c: C.ink}); say(g, m, '궤도 각운동량 0', x, L.y + L.h - (small ? 12 : 24), {halo: 0, c: LC, px: 16});
    const x0 = Q.x + Q.w * .14, x1 = Q.x + Q.w * .8, yc = Q.y + Q.h * .5; say(g, m, '에너지 칸', Q.x + Q.w / 2, Q.y + (small ? 13 : 26), {halo: 0, px: 16}); if (!done) { const d = still ? 0 : Q.h * .1 * (1 + sin(t * 1.5)); faint(g, .8, () => { pen.line(g, [[x0, yc - d], [x1, yc - d]], EC, small ? 3 : 5, [8, 7]); pen.line(g, [[x0, yc + d], [x1, yc + d]], EC, small ? 3 : 5, [8, 7]); }); pen.text(g, '?', x1 + (small ? 12 : 26), yc, small ? 24 : 40, {c: EC, w: 700, halo: 0}); return; } const d = still ? 0 : Q.h * .1 * (1 - ease(t / .8)); rail(g, m, x0, x1, yc - d, EC); rail(g, m, x0, x1, yc + d, EC); say(g, m, 'j = ½ 하나, 상태 둘', (x0 + x1) / 2, yc + (small ? 18 : 32), {halo: 0, c: EC, px: 17}); for (const i of [0, 1]) pen.ball(g, mix(x0, x1, .36 + .28 * i), yc - d - (small ? 8 : 15), small ? 6 : 11, EC); faint(g, still ? 1 : clamp((t - .8) / .4, 0, 1), () => pill(g, m, 'L·S = 0', (x0 + x1) / 2, yc - (small ? 32 : 62), LC, {px: 18}));
  };

  /* 스핀의 쪽을 바꿀 때의 작은 그래프: 아래로 내려가는 막대도 그린다 */
  const signed = (g, w, h, m) => {
    if (m.act !== 'p') return false;
    const l = Lo(m.s), z = (h - 18) * .46, K = (h - 24) * .46 / 2, bw = min(34, w / 4); pen.line(g, [[7, z], [w - 8, z]], C.line, 1.6);
    [0, 1].forEach(q => { const v = M.LS(l, q), x = w * (q ? .74 : .28), me = Up(m.s) === q, y = abs(v) * K; pen.box(g, x - bw / 2, v > 0 ? z - y : z, bw, y, 3, me ? (q ? UPC : DNC) : '#cfd8df'); pen.text(g, q ? '나란히' : '거꾸로', x, h - 8, 13, {halo: 0, c: me ? C.ink : C.soft, w: me ? 600 : 400}); });
  };
  const jv = s => Lo(s) + (Up(s) ? .5 : -.5), sodium = {
    k: '노란 두 줄', nick: '나트륨의 노란 두 줄',
    s: {l: 1, p: 1}, b: {l: 1, p: 1}, act: 'l', cols: '1fr 1.1fr 1.15fr',
    n: {
      l: {i: 1, at: [0, 0], n: '궤도 양자수 l', u: '', min: 1, max: 3, step: 1, x0: 1, c: LC, tag: () => ''},
      p: {i: 1, at: [0, 1], n: '스핀의 쪽', opts: ['거꾸로', '나란히'], c: NB_},
      j: {at: [1, .5], n: '합 j', u: '', c: EC, tag: () => '', f: jv, fmt: (x, s) => frac(jv(s)), lo: () => 0, hi: () => 4, e: s => `${tint(LC, Lo(s))} ${Up(s) ? '+' : '−'} ${tint(NB_, '½')}`},
      X: {at: [2, 0], n: '에너지 이동 L·S', u: 'ħ²', c: UPC, col: s => (Up(s) ? UPC : DNC), tag: () => '', f: s => M.LS(Lo(s), Up(s)), fmt: (x, s) => frac(M.LS(Lo(s), Up(s))), lo: () => -2.3, hi: () => 1.8, pic: signed, e: s => { const l = Lo(s), j = jv(s); return `(${tint(EC, num(j * (j + 1), 2))} − ${tint(LC, l * (l + 1))} − ${tint(NB_, '0.75')}) ÷ 2`; }},
      N: {at: [2, 1], n: '상태 수', u: '개', d: 0, c: C.ink, tag: () => '', f: s => M.num2(Lo(s), Up(s)), lo: () => 0, hi: () => 9, e: s => `2 × ${tint(EC, frac(jv(s)))} + 1`},
    },
    l: [['l', 'j'], ['p', 'j', '½을 더하거나 빼요'], ['j', 'X'], ['j', 'N', '2j + 1']],
    touch(m) { if (m.ui.goal) m.ui.wait = 1; },
    steps: [
      {
        k: '예상', h: '나트륨 등의 노란 줄 하나,<br>크게 확대하면 어떨까요?', p: '터널이나 길가의 노란 등에 쓰이던 나트륨 빛이에요. 회절격자로 펼치면 노란 줄 하나가 보여요. 589 nm 근처를 100배 넘게 확대해 볼게요.',
        show: [], fix: 1, ui: {ask2: 1}, ask: ['그대로 한 줄', '나란한 두 줄', '넓은 띠'],
        a: {h: '589.0과 589.6 nm,<br>아주 가까운 두 줄이에요', show: [], ui: {ask2: 2}, p: ['한 줄로 보였지만 0.6 nm 떨어진 두 줄이에요. 둘 다 같은 노란빛으로 보이고 자리만 달라요.', '맞아요. 0.6 nm 떨어진 두 줄이에요. 둘 다 같은 노란빛으로 보이고 자리만 달라요.', '띠처럼 이어지지 않아요. 0.6 nm 떨어진 가는 두 줄이고, 둘 다 같은 노란빛으로 보여요.']},
        go: '왜 둘일까요?',
      },
      {
        k: '두 칸', h: '위 칸이 둘이라<br>빛도 둘이에요', p: '바깥 전자가 3p에서 3s로 내려오며 빛을 내요. 그런데 3p가 <b>2.1 meV</b> 떨어진 두 칸이에요. 전체 높이 2.1 eV의 1000분의 1이라 오른쪽에 크게 늘여 그렸어요.',
        show: [], fix: 1, ui: {levels: 1},
      },
      {
        k: '까닭', h: '전자가 보기에는<br>핵이 자기 둘레를 돌아요', p: '도는 핵은 자기장을 만들고, 스핀은 작은 자석이에요. 전자는 음전하라서 스핀이 궤도와 <b>나란하면 에너지가 높고</b>, 거꾸로면 낮아요. 이것이 <b>스핀 궤도 상호작용</b>이에요. 상대론까지 넣은 실제 크기는 이 그림으로 셈한 값의 절반이에요.',
        show: ['l', 'p', 'j'], lit: ['l', 'p', 'j'], fix: 1, ui: {field: 1},
      },
      {
        k: '세 변', h: '합의 크기를 알면<br>L·S가 나와요', p: '세 화살은 삼각형이에요. J² = L² + S² + 2L·S이니, J²에서 L²과 S²을 빼고 반으로 나누면 돼요. 나란하면 ½, 거꾸로면 −1이고, 옮겨 가는 에너지는 이 값에 비례해요.',
        show: ['l', 'p', 'j', 'X'], lit: ['j', 'X'], fix: 1, ui: {dots: 1},
      },
      {
        k: '제자리', h: '넷은 조금 오르고<br>둘은 많이 내려가요', p: '오른 만큼과 내린 만큼을 상태마다 모두 더하면 0이에요. 갈라져도 평균은 제자리예요. 그래서 상태가 적은 쪽이 더 멀리 가요.',
        show: ['l', 'p', 'j', 'X', 'N'], lit: ['X', 'N'], fix: 1, ui: {mid: 1},
      },
      {
        k: '밝기', h: '589.0 nm 줄이<br>두 배 밝아요', p: '상태마다 고르게 나뉘어 있다가 내려오면 4 대 2, 곧 <b>2 대 1</b>이에요. 기체가 옅어서 나온 빛이 다시 흡수되지 않을 때의 비예요.',
        show: ['l', 'p', 'j', 'X', 'N'], lit: ['N'], fix: 1, ui: {bright: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `l = ${Lo(s)}에 ${Up(s) ? '나란한' : '거꾸로인'} 스핀은<br>${Up(s) ? '위로' : '아래로'} ${frac(abs(M.LS(Lo(s), Up(s))))}만큼 옮겨 가요`, p: 'l과 스핀의 쪽을 바꿔 보세요. <b>L·S = (j(j + 1) − l(l + 1) − s(s + 1)) ħ² ÷ 2</b>',
        s: {l: 2, p: 1}, b: {l: 1, p: 1}, act: 'l', ui: {free2: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: 'L·S가 −3/2 ħ²이 되는<br>짝을 만들어 보세요', p: '부호를 먼저 보고 스핀의 쪽을 고르세요. 그다음 l을 맞춰 보세요.',
            s: {l: 1, p: 1}, b: {l: 1, p: 1}, act: 'l', show: ['l', 'p', 'j'], lit: ['l', 'p', 'j'], ui: {goal: 1, wait: 1}, after: {wait: 0}, btn: '계산하기', throw: () => .8,
            ok: ({s}) => Lo(s) === 2 && !Up(s), yes: '맞았어요. l = 2, j = 3/2이에요', yp: '(3.75 − 6 − 0.75) ÷ 2 = −1.5예요. 나란한 쪽은 l\u00a0÷\u00a02, 거꾸로인 쪽은 −(l\u00a0+\u00a01)\u00a0÷\u00a02예요.',
            no: ({s}) => (Up(s) ? `${frac(M.LS(Lo(s), 1))}이라 위로 올라갔어요. 부호를 다시 보세요.` : `${frac(M.LS(Lo(s), 0))}이에요. 아래쪽은 맞으니 l을 바꿔 보세요.`),
          },
          {
            h: '두 줄의 차이 0.6 nm는<br>에너지로 얼마일까요?', p: 'E = hc ÷ λ이니 차이는 hc × Δλ ÷ λ²이에요. hc = 1240 eV·nm, λ = 589 nm예요.',
            s: {l: 1, p: 1}, b: {l: 1, p: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {conv: 1}, after: {conv: 2}, then: m => { m.t = 0; }, ask: ['2.1 µeV', '2.1 meV', '2.1 eV'], ok: 1,
            yes: '맞았어요. 2.1 meV예요', yp: '1240 × 0.6 ÷ 589² = 0.0021 eV = 2.1 meV예요. 빛 하나의 에너지 2.1 eV의 1000분의 1쯤이에요.',
            why: ['단위를 다시 세어 보세요. 0.0021 eV는 몇 meV일까요?', '', '그건 빛 하나의 에너지예요. 두 줄의 차이는 훨씬 작아요.'],
          },
          {
            h: 'l = 0인 칸은 스핀 때문에<br>몇 칸으로 갈라질까요?', p: '나트륨의 아래 칸 3s가 바로 l = 0이에요. 나올 수 있는 j를 세어 보세요.',
            s: {l: 1, p: 1}, b: {l: 1, p: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {sOrb: 1}, after: {sOrb: 2}, then: m => { m.t = 0; }, ask: ['그대로 한 칸', '두 칸', '세 칸'], ok: 0,
            yes: '맞았어요. 그대로 한 칸이에요', yp: '0과 ½을 더하면 j = ½ 하나뿐이고 L·S = 0이에요. 그래서 노란 줄은 위 칸의 수대로 둘이에요.',
            why: ['', '스핀의 쪽은 둘이지만 나란할 궤도가 없어요.', 'j는 |l − ½|부터 l + ½까지예요. 몇 개인가요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      back(g, w, h);
      if (ui.ask2) ask2(g, m, ui.ask2 > 1);
      else if (ui.levels) levels(g, m);
      else if (ui.field) field(g, m);
      else if (ui.dots) dots(g, m);
      else if (ui.mid) mid(g, m);
      else if (ui.bright) bright(g, m);
      else if (ui.conv) conv(g, m, ui.conv > 1);
      else if (ui.sOrb) sOrb(g, m, ui.sOrb > 1);
      else free2(g, m, ui.goal && ui.wait);
      veil(g, m, BG);
    },
  };
  Flow.add('X54-04', {parts: [spins, sodium]});
})();
