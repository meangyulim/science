/* G3-02 이중 슬릿 무늬의 밝기: ① 두 빛의 도는 화살표를 이어 붙인 길이와 그 제곱 ② 슬릿의 폭이 만드는 덮개와 빠진 줄. 계산은 G3-02-model.js, 빛의 색은 kit/photon.js
   실험대는 위에서 본 모습이고 슬릿 사이와 파장은 크게 그린다. 스크린의 무늬는 밝기를 식으로 셈해 칠한다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still, light} = Flow, M = window.G3_02;
  const {min, max, abs, round, PI, sin, cos, sqrt, hypot, floor} = Math, TAU = PI * 2, RAD = PI / 180;
  const PLACE = '#3f5468', ONE = C.blue, TWO = C.plum, SUM = C.orange, SUMT = C.orangeT, ANG = C.green, WIDE = '#7b5a2e', GAPC = '#2b7f86', GREY = '#76838f';
  const RGB = light.rgb(1239.84 / 600), css = light.css, LAMP = css(RGB);
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(40,60,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const veil = (g, m, h, c = '250,252,254') => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 70, 0, x + 14, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 69, h);
    g.fillStyle = s; g.fillRect(x - 70, 0, 84, h);
  };
  const room = (g, w, h, m) => { pen.fade(g, 0, 0, w, h, '#e2ebf4', '#f5f8fb'); veil(g, m, h); };
  /* 구멍이 줄지어 난 광학 실험대(위에서 본 모습) */
  const table = (g, x, y, w, h, small) => {
    card(g, x, y, w, h, small ? 7 : 12, '#e6ecf1');
    const p = small ? 13 : 24;
    for (let i = p * .7; i < w - 4; i += p) for (let j = p * .7; j < h - 4; j += p) pen.dot(g, x + i, y + j, small ? 1 : 1.9, '#cbd4dc');
  };
  const laser = (g, x, y, z) => {
    pen.box(g, x + 3 * z, y - 15 * z, 74 * z, 34 * z, 6 * z, 'rgba(40,55,70,.18)');
    const s = g.createLinearGradient(0, y - 16 * z, 0, y + 16 * z); s.addColorStop(0, '#5b6874'); s.addColorStop(.4, '#3b4651'); s.addColorStop(1, '#2a333c');
    pen.box(g, x, y - 16 * z, 76 * z, 32 * z, 6 * z, s);
    pen.box(g, x + 12 * z, y - 9 * z, 30 * z, 18 * z, 3 * z, '#f3c23c'); pen.area(g, [[x + 27 * z, y - 6.5 * z], [x + 34 * z, y + 6 * z], [x + 20 * z, y + 6 * z]], '#3b4651');
    pen.box(g, x + 75 * z, y - 8 * z, 7 * z, 16 * z, 2 * z, '#94a1ad');
  };
  const glow = k => `rgb(${RGB.map((v, i) => round(mix([15, 21, 28][i], min(255, v * 1.08 + 12), clamp(k, 0, 1)))).join()})`;
  /* 스크린에 비친 빛. f(q) 는 가로(또는 세로) 0~1 자리의 밝기 */
  const film = (g, x, y, w, h, f, up, r = 5) => {
    pen.box(g, x - 3, y - 3, w + 6, h + 6, r + 3, '#8b98a4'); pen.box(g, x, y, w, h, r, '#0f151c');
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip();
    const L = up ? h : w, st = max(1.5, L / 420);
    for (let i = 0; i < L; i += st) { const k = f((i + st / 2) / L); if (k > .004) { g.fillStyle = glow(k ** .66); if (up) g.fillRect(x, y + i, w, st + .7); else g.fillRect(x + i, y, st + .7, h); } }
    g.restore();
  };
  const P = (a, r, x, y) => [x + cos(a) * r, y - sin(a) * r];

  /* ══ 1. 화살표 ══ */
  const Fi = s => M.phase(s.x), Ro = s => M.arrow(s.r, Fi(s)), Io = s => M.bright(s.r, Fi(s)), SPAN = 13.2;
  const half = f => { const q = ((f % 360) + 360) % 360; return min(q, 360 - q); };
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 14), bot = h - (small ? 7 : 24), H = bot - top, cut = x0 + (x1 - x0) * (small ? .53 : .54), pw = small ? 30 : 62, px = cut - pw - (small ? 6 : 14), sx = px - (small ? 14 : 34);
    return {x0, x1, top, bot, H, cut, pw, px, sx, bx: x0 + (small ? 54 : 140), cy: (top + bot) / 2, hh: H / 2 - (small ? 7 : 20), u: (H / 2 - (small ? 7 : 20)) / SPAN, dp: small ? 14 : 32, kx: cut + (small ? 7 : 16)};
  };
  /* 밝기 센서: 스크린을 따라 오르내린다 */
  const sensor = (g, x, y, z, v) => {
    pen.box(g, x - 3 * z, y - 9 * z, 20 * z, 18 * z, 4 * z, '#f0b32e'); pen.box(g, x - 5 * z, y - 6 * z, 5 * z, 12 * z, 2 * z, '#fff');
    pen.dot(g, x + 9 * z, y, 3.4 * z, glow(v / 4));
  };
  const beam = (g, a, b, lam, T, c, W, am) => {
    const n = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / n, (b[1] - a[1]) / n], N = max(40, round(n / 2)), p = [];
    for (let i = 0; i <= N; i++) { const r = n * i / N, q = am * sin(TAU * (r / lam - T)) * min(1, r / 6, (n - r) / 5 + .25); p.push([a[0] + u[0] * r - u[1] * q, a[1] + u[1] * r + u[0] * q]); }
    pen.line(g, p, 'rgba(255,255,255,.8)', W + 2.4); pen.line(g, p, c, W);
  };
  const bench = (g, m, G, o = {}) => {
    const {s, small, fs, w} = m, {x0, top, H, cut, pw, px, sx, bx, cy, hh, u, dp} = G, T = still ? .1 : m.t * .7, q = small ? .5 : 1, r = o.cap ? 0 : s.r, Y = v => cy - v * u, y = Y(s.x);
    table(g, x0, top, cut - x0, H, small);
    /* 레이저에서 슬릿까지 */
    pen.area(g, [[x0 + 84 * q, cy - 5 * q], [bx, cy - dp - 9 * q], [bx, cy + dp + 9 * q], [x0 + 84 * q, cy + 5 * q]], css(RGB, .4));
    laser(g, x0 + 5 * q, cy, q);
    if (o.fan !== 0) for (const [k, on] of [[-1, 1], [1, !o.cap]]) if (on) pen.area(g, [[bx, cy + k * dp], [sx, cy - hh], [sx, cy + hh]], css(RGB, .13));
    /* 빛의 길 */
    if (o.P) {
      const S = [[bx, cy - dp], [bx, cy + dp]], E = [sx - 4 * q, y], R = S.map(a => hypot(E[0] - a[0], E[1] - a[1])), ex = R[1] - R[0], k = s.x / 6, y6 = Y(6), lam = k > .1 ? ex / k : hypot(E[0] - bx, y6 - cy - dp) - hypot(E[0] - bx, y6 - cy + dp);
      if (ex > 2) { const z = [S[1][0] + (E[0] - S[1][0]) / R[1] * ex, S[1][1] + (E[1] - S[1][1]) / R[1] * ex]; pen.line(g, [S[1], z], 'rgba(255,196,60,.95)', small ? 11 : 20); pen.line(g, [S[0], z], 'rgba(63,84,104,.5)', 1.4, [4, 4]); }
      beam(g, S[0], E, lam, T, ONE, small ? 1.6 : 2.6, small ? 2.4 : 5); beam(g, S[1], E, lam, T, TWO, small ? 1.6 : 2.6, small ? 2.4 : 5);
      if (o.more && ex > 2) pen.chip(g, `${trim(s.x / 6, 2)}파장 더`, bx + (small ? 6 : 14), cy + dp + (small ? 20 : 36), fs, {al: 'left', c: '#8a5a00', W: w});
    }
    /* 슬릿 판 */
    const W = small ? 6 : 11, gp = small ? 3.2 : 6, bar = (a, b) => pen.box(g, bx - W / 2, a, W, b - a, 2, '#4b5864');
    pen.box(g, bx - W * 1.3, cy - hh * .62, W * 2.6, hh * 1.24, 3, 'rgba(60,75,90,.16)');
    bar(cy - hh * .6, cy - dp - gp); bar(cy - dp + gp, cy + dp - gp); bar(cy + dp + gp, cy + hh * .6);
    if (o.cap) pen.box(g, bx + W / 2, cy + dp - gp * 2.6, small ? 6 : 10, gp * 5.2, 2, '#1f2830');
    if (o.dim) pen.box(g, bx - W / 2 - (small ? 7 : 12), cy + dp - gp * 2.6, small ? 5 : 8, gp * 5.2, 2, 'rgba(40,52,66,.7)');
    /* 스크린과 앞에서 본 모습 */
    pen.box(g, sx, cy - hh, small ? 5 : 8, hh * 2, 2, '#fdfefe'); g.strokeStyle = '#a5b1bc'; g.lineWidth = 1.2; g.setLineDash([]); g.strokeRect(sx, cy - hh, small ? 5 : 8, hh * 2);
    film(g, px, cy - hh, pw, hh * 2, v => (o.q ? 0 : M.bright(r, M.phase((.5 - v) * 2 * SPAN)) / 4), 1);
    if (o.q) pen.text(g, '?', px + pw / 2, cy, small ? 20 : 36, {halo: 0, c: '#fff', w: 600});
    if (o.P || o.sen) { pen.line(g, [[px - 2, y], [px + pw + 2, y]], 'rgba(255,255,255,.9)', 1.6, [4, 3]); sensor(g, sx, y, small ? .62 : 1.1, M.bright(r, Fi(s))); }
    if (o.k) pen.knob(g, sx + (small ? 6 : 10), y, PLACE, 'y', m.hot || m.hold, small ? 11 : 14);
    if (!small) { pen.text(g, '두 슬릿', bx, cy + hh * .6 + 16, 14, {c: C.soft, halo: 4}); pen.text(g, '스크린', px + pw / 2, cy + hh + 11, 13, {c: C.soft, halo: 3}); }
  };
  /* 손에 드는 밝기 측정기 */
  const meter = (g, cx, cy, z, v, t) => {
    g.save(); g.shadowColor = 'rgba(40,50,70,.3)'; g.shadowBlur = 14; g.shadowOffsetY = 5; pen.box(g, cx - 66 * z, cy - 104 * z, 132 * z, 208 * z, 18 * z, '#f0b32e'); g.restore();
    pen.box(g, cx - 58 * z, cy - 96 * z, 116 * z, 192 * z, 13 * z, '#333f4a');
    pen.box(g, cx - 48 * z, cy - 80 * z, 96 * z, 64 * z, 6 * z, '#dce8d6');
    pen.text(g, v, cx - 2 * z, cy - 47 * z, 34 * z, {halo: 0, c: '#1f2a22', w: 600});
    pen.text(g, t, cx, cy + 6 * z, max(13, 15 * z), {halo: 0, c: '#e8edf2', w: 500});
    pen.dot(g, cx, cy + 54 * z, 25 * z, '#1f2830'); pen.dot(g, cx, cy + 54 * z, 19 * z, '#5a6875'); pen.line(g, [[cx, cy + 54 * z], [cx + 10 * z, cy + 42 * z]], '#fff', 3 * z);
    for (const q of [-1, 1]) pen.dot(g, cx + q * 42 * z, cy + 80 * z, 5 * z, q < 0 ? '#d9573f' : '#8fa0ae');
  };
  const disc = (g, x, y, R, small) => { pen.dot(g, x, y, R, '#f4f8fb'); g.beginPath(); g.arc(x, y, R, 0, 7); g.strokeStyle = '#cdd8e1'; g.lineWidth = small ? 1.4 : 2.2; g.setLineDash([]); g.stroke(); for (let i = 0; i < 12; i++) pen.line(g, [P(i * PI / 6, R, x, y), P(i * PI / 6, R - (i % 3 ? 5 : 9) * (small ? .6 : 1), x, y)], '#b3c0cc', small ? 1.1 : 1.8); };
  /* 가운데에서 함께 도는 두 화살표. f 는 어긋난 각 */
  const dial = (g, m, x, y, R, f, r, rot) => {
    const {small} = m, a = rot, b = rot - f * RAD, w = small ? 3.4 : 6;
    disc(g, x, y, R, small);
    const n = f % 360 === 0 && f ? 360 : f % 360;
    if (n > .5) { const p = Array.from({length: 49}, (_, i) => P(a - n * RAD * i / 48, R * .42, x, y)); pen.area(g, [[x, y], ...p], 'rgba(31,127,76,.2)'); pen.line(g, p, ANG, small ? 1.8 : 3); }
    pen.arrow(g, x, y, ...P(a, R * .92, x, y), ONE, n < 8 || n > 352 ? w * 1.9 : w); if (r > .02) pen.arrow(g, x, y, ...P(b, R * .92 * r, x, y), TWO, w);
    pen.dot(g, x, y, small ? 3 : 5, C.ink);
  };
  /* 이어 붙인 화살표. (x, y) 에서 첫째가 오른쪽으로 떠난다. L 은 길이 1 */
  const join = (g, m, x, y, L, f, r, o = {}) => {
    const {small} = m, t = [x + L, y], e = P(-f * RAD, L * r, ...t), w = o.w || (small ? 3.4 : 6), len = hypot(e[0] - x, e[1] - y);
    if (o.ring) { g.beginPath(); g.arc(...t, max(1, L * r), 0, 7); g.strokeStyle = 'rgba(160,58,148,.3)'; g.lineWidth = small ? 1.2 : 1.8; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); }
    const q = f % 360, up = small ? 7 : 13, back = abs(q - 180) < 6 ? up : 0, k = q < 1 || q > 359 ? up : back ? -up : 0;
    pen.arrow(g, x, y, ...t, ONE, w); if (r > .02) pen.arrow(g, t[0], t[1] + back, e[0], e[1] + back, TWO, w);
    if (len > 5) pen.arrow(g, x, y + k, e[0], e[1] + k, SUM, w * 1.45); else { pen.dot(g, x, y, w * 1.5, SUM); }
    return e;
  };
  /* 자리마다의 밝기 곡선 */
  const curve = (g, m, x, y, w, h, o = {}) => {
    const {small, s} = m, l = small ? 14 : 30, b = small ? 16 : 28, t = small ? 6 : 12, X = v => x + l + (w - l - (small ? 6 : 14)) * v / 12, Y = v => y + h - b - (h - b - t) * v / 4.2, px = small ? 13 : 14;
    for (const v of [2, 4]) { pen.line(g, [[X(0), Y(v)], [X(12), Y(v)]], v === 2 ? 'rgba(217,100,12,.5)' : '#e6ebf0', v === 2 ? 1.6 : 1.2, v === 2 ? [5, 4] : 0); pen.text(g, `${v}`, X(0) - (small ? 6 : 12), Y(v), px, {halo: 0, c: C.soft}); }
    pen.line(g, [[X(0), y + 2], [X(0), Y(0)], [X(12), Y(0)]], '#8b97a2', 1.6);
    const line = (r, c, wd, dash) => pen.line(g, Array.from({length: 121}, (_, i) => [X(i / 10), Y(M.bright(r, M.phase(i / 10)))]), c, wd, dash);
    if (o.old) line(1, 'rgba(120,132,145,.7)', small ? 1.4 : 2, [5, 4]);
    line(s.r, SUM, small ? 2.2 : 3.6);
    for (const v of [6, 12]) pen.text(g, `${v}`, X(v), Y(0) + (small ? 9 : 14), px, {halo: 0, c: C.soft});
    if (!small) pen.text(g, 'mm', X(12) - 24, Y(0) + 14, px, {halo: 0, c: C.soft, al: 'right'});
    pen.line(g, [[X(s.x), Y(0)], [X(s.x), Y(Io(s))]], PLACE, 1.4, [3, 3]); pen.dot(g, X(s.x), Y(Io(s)), small ? 4.6 : 7, '#fff'); pen.dot(g, X(s.x), Y(Io(s)), small ? 3.4 : 5.4, SUMT);
  };

  /* 도는 화살표가 그리는 물결 */
  const turning = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 2 : 16), H = h - top - (small ? 8 : 26), R = small ? 62 : min(128, H * .33), x = x0 + R + (small ? 14 : 34), y = top + H * .5 + (small ? 2 : 0), T = still ? .14 : m.t * .22, a = T * TAU, tip = P(a, R * .92, x, y), X = x + R + (small ? 22 : 60), X2 = x1 - (small ? 10 : 34), lam = (X2 - X) / 2;
    card(g, x0, top, x1 - x0, H);
    disc(g, x, y, R, small);
    pen.line(g, [[X, y], [X2, y]], '#d5dde3', 1.4);
    const n = 160, p = Array.from({length: n + 1}, (_, i) => { const q = (X2 - X) * i / n; return [X + q, y - sin(a - q / lam * TAU) * R * .92]; });
    pen.line(g, p, 'rgba(35,96,196,.95)', small ? 3 : 5);
    pen.line(g, [tip, [X, tip[1]]], SUMT, small ? 1.4 : 2, [5, 4]); pen.dot(g, X, tip[1], small ? 5 : 8, SUMT);
    pen.arrow(g, x, y, ...tip, ONE, small ? 5 : 9); pen.dot(g, x, y, small ? 4 : 6, C.ink);
    /* 도는 쪽 */
    const q = Array.from({length: 12}, (_, i) => P(a + .25 + i * .05, R * 1.09, x, y)); pen.line(g, q, 'rgba(35,96,196,.55)', small ? 2 : 3); pen.arrow(g, ...q[9], ...q[11], 'rgba(35,96,196,.55)', small ? 2 : 3.4);
    const sy = min(top + H - (small ? 14 : 30), y + R + (small ? 16 : 40)); pen.span(g, X + lam * .5, sy, X + lam * 1.5, sy, ANG, small ? 2 : 3, small ? 4 : 6); pen.chip(g, small ? '한 파장 = 한 바퀴' : '한 파장 가는 동안 한 바퀴', X + lam, sy - (small ? 0 : 0), fs, {c: ANG, W: w});
    pen.chip(g, small ? '길이 = 진폭' : '화살표의 길이 = 진폭', small ? x0 + 6 : x, top + (small ? 14 : 30), small ? 13 : fs, {al: small ? 'left' : 'center', c: ONE, W: w}); if (!small) pen.text(g, '끝의 높이가 지금 흔들린 정도예요', X + 4, top + 30, 15, {al: 'left', halo: 0, c: SUMT, w: 600});
  };
  /* 세 자리에서 이어 붙인 화살표 */
  const three = (g, w, h, m, sq) => {
    const {A, small, fs, ui} = m, x0 = A.x0 + (small ? 5 : 10), x1 = w - (small ? 5 : 28), gap = small ? 5 : 14, W = (x1 - x0 - gap * 2) / 3, top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), L = min(W * .39, H * (small ? .27 : .24)), k = still ? 1 : ease((m.t - .3) / 1.1);
    (sq ? [['빛 하나', 0, 0], ['직각으로 만나면', 90, 1], ['같은 쪽이면', 0, 1]] : [['같은 쪽', 0, 1], ['직각', 90, 1], ['반대쪽', 180, 1]]).forEach(([t, f, r], i) => {
      const x = x0 + i * (W + gap), cx = x + W / 2;
      card(g, x, top, W, H, small ? 7 : 12);
      pen.text(g, small && sq ? ['하나', '직각', '같은 쪽'][i] : t, cx, top + (small ? 14 : 28), small ? 13.5 : 18, {halo: 0, w: 600});
      if (!sq) {
        const a = small ? L * .82 : L * .78, dy = top + H * (small ? .3 : .28), rot = still ? 1.1 : m.t * 1.4 + .6;
        dial(g, m, cx, dy, small ? 23 : 52, f, 1, rot);
        const ox = f === 90 ? cx - a * .5 : cx - (f === 0 ? a : a * .5), oy = top + H * (small ? .64 : .62) - (f === 90 ? a * .32 : 0), v = M.arrow(1, f);
        join(g, m, ox, oy, a, f, 1); pen.text(g, `길이 ${trim(v, 1)}`, cx, top + H - (small ? 13 : 28), small ? 14.5 : 21, {halo: 0, w: 600, c: SUMT});
        return;
      }
      /* 합친 화살표를 한 변으로 하는 정사각형 */
      const u = min(W * .295, H * .23), by = top + H * (small ? .74 : .75), I = M.bright(r, f), tile = (p, q, c, n) => { pen.box(g, p + 1.5, q - u + 1.5, u - 3, u - 3, 3, c); if (n) pen.text(g, n, p + u / 2, q - u / 2, small ? 13 : 18, {halo: 0, c: '#fff', w: 600}); };
      if (i === 0) { tile(cx - u / 2, by, 'rgba(35,96,196,.55)', '1'); pen.arrow(g, cx - u / 2, by + (small ? 5 : 9), cx + u / 2, by + (small ? 5 : 9), ONE, small ? 3.4 : 6); }
      if (i === 1) {
        /* 직각 삼각형의 세 변 위에 선 정사각형: 1 + 1 = 2 */
        const v = u, ox = cx - v * .5, oy = top + H * (small ? .47 : .46), a = [ox, oy], b = [ox + v, oy], c = [ox + v, oy + v];
        pen.area(g, [a, b, [b[0], b[1] - v], [a[0], a[1] - v]].map((q, j) => (j < 2 ? q : [q[0], mix(oy, q[1], k)])), 'rgba(35,96,196,.45)'); pen.area(g, [b, c, [c[0] + v * k, c[1]], [b[0] + v * k, b[1]]], 'rgba(160,58,148,.42)');
        pen.area(g, [a, c, [c[0] - v * k, c[1] + v * k], [a[0] - v * k, a[1] + v * k]], 'rgba(224,112,28,.6)');
        pen.arrow(g, ...a, ...b, ONE, small ? 3 : 5); pen.arrow(g, ...b, ...c, TWO, small ? 3 : 5); pen.arrow(g, ...a, ...c, SUM, small ? 4.4 : 8);
        pen.text(g, '1', ox + v / 2, oy - v * .5, small ? 13 : 18, {halo: 0, c: '#fff', w: 600}); pen.text(g, '1', ox + v * 1.5, oy + v * .5, small ? 13 : 18, {halo: 0, c: '#fff', w: 600}); pen.text(g, '2', ox, oy + v, small ? 16 : 26, {halo: 0, c: '#fff', w: 600});
      }
      if (i === 2) { let n = 0; for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (still || m.t > .5 + n++ * .45) tile(cx - u + p * u, by - q * u, 'rgba(224,112,28,.72)', '1'); pen.arrow(g, cx - u, by + (small ? 5 : 9), cx, by + (small ? 5 : 9), ONE, small ? 3.4 : 6); pen.arrow(g, cx, by + (small ? 5 : 9), cx + u, by + (small ? 5 : 9), TWO, small ? 3.4 : 6); }
      pen.text(g, `밝기 ${num(I)}`, cx, top + H - (small ? 13 : 28), small ? 14.5 : 21, {halo: 0, w: 600, c: i ? SUMT : ONE});
    });
  };
  /* 2를 넘는 언덕으로 골짜기를 메우기 */
  const level = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), l = small ? 22 : 50, X = v => x0 + l + (x1 - x0 - l - (small ? 10 : 26)) * (v + 7.5) / 15, sh = small ? 34 : 74, y1 = top + H - sh - (small ? 16 : 34), Y = v => y1 - (y1 - top - (small ? 18 : 44)) * v / 4.1;
    card(g, x0, top, x1 - x0, H);
    const t = still ? 9 : m.t % 8, k = ease((t - 1.6) / 2.2), f = v => M.bright(1, M.phase(v)), hills = [-6, 0, 6];
    const clip = () => { g.save(); g.beginPath(); g.rect(X(-7.5), top, X(7.5) - X(-7.5), H); g.clip(); };
    clip();
    pen.area(g, [[X(-7.5), Y(0)], ...Array.from({length: 151}, (_, i) => [X(-7.5 + i / 10), Y(min(2, f(-7.5 + i / 10)))]), [X(7.5), Y(0)]], 'rgba(224,112,28,.28)');
    for (const c of hills) pen.area(g, Array.from({length: 41}, (_, i) => { const q = -1.5 + 3 * i / 40; return [X(c + q + 3 * k), Y(2 + (f(c + q) - 2) * (1 - 2 * k))]; }), k > .98 ? 'rgba(224,112,28,.28)' : 'rgba(224,112,28,.75)');
    pen.area(g, Array.from({length: 41}, (_, i) => { const q = -1.5 + 3 * i / 40; return [X(-12 + q + 3 * k), Y(2 + (f(q) - 2) * (1 - 2 * k))]; }), 'rgba(224,112,28,.75)');
    pen.line(g, Array.from({length: 151}, (_, i) => [X(-7.5 + i / 10), Y(f(-7.5 + i / 10))]), SUM, small ? 2.4 : 4, k > .3 ? [6, 5] : 0);
    g.restore();
    for (const v of [0, 1, 2, 4]) pen.text(g, `${v}`, X(-7.5) - (small ? 9 : 18), Y(v), small ? 13 : 16, {halo: 0, c: v === 2 ? SUMT : v === 1 ? ONE : C.soft, w: v === 2 ? 600 : 400});
    pen.line(g, [[X(-7.5), Y(4.2)], [X(-7.5), Y(0)], [X(7.5), Y(0)]], '#8b97a2', 1.7);
    pen.line(g, [[X(-7.5), Y(1)], [X(7.5), Y(1)]], 'rgba(35,96,196,.5)', 1.4, [3, 4]); pen.line(g, [[X(-7.5), Y(2)], [X(7.5), Y(2)]], SUMT, small ? 2 : 3);
    pen.chip(g, '평균 2', X(7.5) - (small ? 2 : 6), Y(2) - (small ? 14 : 22), fs, {al: 'right', c: SUMT, W: w}); if (!small) pen.text(g, '빛 하나', X(7.5) - 8, Y(1) - 11, 14, {al: 'right', c: ONE, halo: 3});
    film(g, X(-7.5), top + H - sh - (small ? 6 : 14), X(7.5) - X(-7.5), sh, v => f(-7.5 + v * 15) / 4);
  };
  /* 전구 두 개가 비추는 벽 */
  const bulbs = (g, w, h, m) => {
    const {A, small, ui, fs} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), cut = x0 + (x1 - x0) * (ui.done ? .55 : 1), W = cut - x0, z = small ? .52 : 1.15;
    g.save(); g.beginPath(); g.roundRect(x0, top, W, H, small ? 8 : 14); g.clip();
    pen.fade(g, x0, top, W, H, '#f7ecd4', '#efe0c2');
    for (const k of [.34, .66]) { const x = x0 + W * k, y = top + H * .34, s = g.createRadialGradient(x, y, 4, x, y, H * .9); s.addColorStop(0, 'rgba(255,238,170,.95)'); s.addColorStop(.35, 'rgba(255,228,150,.45)'); s.addColorStop(1, 'rgba(255,224,150,0)'); g.fillStyle = s; g.fillRect(x0, top, W, H); }
    pen.box(g, x0, top + H * .84, W, H * .16, 0, '#a8825a'); pen.box(g, x0, top + H * .84, W, 4 * z, 0, '#8d6a46');
    g.restore();
    for (const k of [.34, .66]) {
      const x = x0 + W * k, y = top + H * .34, by = top + H * .84;
      pen.box(g, x - 34 * z, by - 9 * z, 68 * z, 9 * z, 4 * z, '#5a6671'); pen.line(g, [[x, by - 8 * z], [x, y + 52 * z]], '#76838f', 6 * z);
      pen.box(g, x - 13 * z, y + 28 * z, 26 * z, 25 * z, 4 * z, '#8f9ba6'); for (let i = 0; i < 3; i++) pen.line(g, [[x - 13 * z, y + (34 + i * 7) * z], [x + 13 * z, y + (31 + i * 7) * z]], '#6d7985', 1.6 * z);
      pen.dot(g, x, y, 34 * z, '#fff6d2'); pen.dot(g, x, y, 34 * z, 'rgba(255,214,92,.45)'); g.beginPath(); g.arc(x, y, 34 * z, 0, 7); g.strokeStyle = '#e2b13c'; g.lineWidth = 2 * z; g.setLineDash([]); g.stroke();
      pen.line(g, [[x - 9 * z, y + 28 * z], [x - 8 * z, y + 4 * z], [x - 3 * z, y - 6 * z], [x, y + 4 * z], [x + 4 * z, y - 6 * z], [x + 8 * z, y + 4 * z], [x + 9 * z, y + 28 * z]], '#d9640c', 2.4 * z);
    }
    if (!ui.done) return;
    /* 마구 어긋나는 화살표 */
    const cx = (cut + x1) / 2 + (small ? 3 : 7), W2 = x1 - cut - (small ? 6 : 14), rnd = i => (sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1, n = still ? 9 : floor(m.t * 5), L = min(W2 * .22, H * .2);
    card(g, cut + (small ? 6 : 14), top, W2, H);
    const oy = top + H * (small ? .42 : .43), ox = cx - L;
    for (let i = 0; i < 26; i++) { const f = 360 * rnd(n - i), e = P(-f * RAD, L, ox + L, oy); pen.line(g, [[ox, oy], e], `rgba(224,112,28,${.34 * (1 - i / 26)})`, small ? 1.6 : 2.6); }
    join(g, m, ox, oy, L, 360 * rnd(n), 1);
    pen.text(g, small ? '계속 바뀌어요' : '어긋난 각이 마구 바뀌어요', cx, top + (small ? 14 : 30), small ? 13 : 17, {halo: 0, w: 600});
    pen.text(g, small ? '평균 밝기 2' : '밝기의 평균은 2', cx, top + H - (small ? 14 : 32), small ? 14 : 20, {halo: 0, w: 600, c: SUMT});
  };

  const arrows = {
    k: '화살표', nick: '두 빛의 화살표', s: {x: 0, r: 1}, b: {x: 0, r: 1}, act: 'x', cols: '1.05fr 1.05fr 1.1fr 1.1fr',
    n: {
      x: {i: 1, at: [0, 0], n: '가운데에서 옆으로', u: 'mm', d: 1, min: 0, max: 12, step: .5, c: PLACE},
      r: {i: 1, at: [0, 1], n: '둘째 빛의 진폭', u: '배', d: 1, min: 0, max: 1, step: .1, c: TWO},
      f: {at: [1, 0], n: '어긋난 각', u: '°', c: ANG, f: Fi, e: s => `360° × ${tint(PLACE, num(s.x, 1))} ÷ 6`},
      R: {at: [2, .5], n: '합친 화살표', u: '배', d: 2, fmt: v => trim(v, 2), c: SUM, t: SUMT, f: Ro, lo: () => 0, hi: () => 2.2, e: s => (abs(s.r - 1) < .01 ? `2 × cos ${tint(ANG, trim(half(Fi(s)) / 2) + '°')}` : `길이 1과 ${tint(TWO, num(s.r, 1))}을 이어요`)},
      I: {at: [3, .5], n: '밝기', u: '배', d: 2, fmt: v => trim(v, 2), c: C.red, f: Io, lo: () => 0, hi: () => 4.4, e: s => `${tint(SUMT, trim(Ro(s), 2))} × ${tint(SUMT, trim(Ro(s), 2))}`},
    },
    l: [['x', 'f', '1 mm마다 60°씩'], ['r', 'R', '화살표의 길이'], ['f', 'R'], ['R', 'I', '제곱해요']],
    steps: [
      {
        k: '예상', h: '똑같은 빛을 하나 더 더하면<br>가장 밝은 곳은 몇 배일까요?', p: '슬릿 하나만 열었더니 스크린이 고르게 밝고, 측정기는 1을 가리켰어요. 가려 둔 슬릿도 열어서 똑같은 빛을 하나 더 보내요.',
        show: [], fix: 1, ui: {cap: 1}, ask: ['그대로', '2배', '4배'],
        a: {h: '가장 밝은 줄은<br>4배로 밝아요', show: ['I'], ui: {open: 1}, p: ['빛이 늘었으니 그대로일 수는 없어요. 가장 밝은 줄은 4배, 가장 어두운 줄은 0이 됐어요.', '빛이 두 줄기니 2배일 것 같지요. 그런데 밝은 줄은 4배이고, 대신 0인 줄이 생겼어요.', '맞아요. 빛은 두 줄기인데 4배예요. 대신 아주 어두운 줄도 생겼어요. 왜 그럴까요?']},
        go: '왜 4배일까요?',
      },
      {
        k: '화살표', h: '빛의 흔들림을<br>도는 화살표로 그려요', p: '화살표 끝의 높이가 그 순간 빛이 흔들린 정도예요. 빛이 한 파장 가는 동안 화살표는 한 바퀴 돌아요. 화살표가 길수록 크게 흔들리는 빛이에요.',
        show: [], lit: [], fix: 1, ui: {turn: 1},
      },
      {
        k: '위상차', h: '한 파장 더 오면<br>한 바퀴 뒤처져요', p: '아래 슬릿의 빛은 먼 길을 더 와서 화살표가 그만큼 늦게 돌아요. 이 무늬에서는 옆으로 1 mm 갈 때마다 60°씩 더 뒤처져요. 이 어긋난 각이 <b>위상차</b>예요.',
        s: {x: 1, r: 1}, b: {x: 1, r: 1}, show: ['f'], lit: ['x', 'f'], fix: 1, ui: {P: 1, dial: 1, sway: 1, nt: 1},
      },
      {
        k: '잇기', h: '두 빛을 더하려면<br>화살표를 이어 붙여요', p: '같은 쪽을 보면 길이 2, 직각이면 약 1.4, 반대쪽이면 떠난 자리로 돌아와 0이에요. 둘은 언제나 함께 도니까 합친 길이는 변하지 않아요.',
        s: {x: 0, r: 1}, show: ['f', 'R'], lit: ['f', 'R'], fix: 1, ui: {three: 1},
      },
      {
        k: '제곱', h: '밝기는 합친 화살표를<br>제곱한 값이에요', p: '화살표가 2배로 길면 밝기는 2 × 2 = 4배예요. 직각으로 만나면 피타고라스 정리대로 1 + 1 = 2배예요. 두 빛을 따로 비춘 것과 같아요.',
        s: {x: 0, r: 1}, lit: ['R', 'I'], fix: 1, ui: {square: 1},
      },
      {
        k: '평균', h: '넘치는 만큼 모자라서<br>평균은 2배예요', p: '2보다 높은 언덕을 잘라 어두운 골짜기에 넣으면 꼭 맞아요. 빛에너지가 새로 생긴 것이 아니라, 어두운 줄로 갈 몫이 밝은 줄로 옮겨 갔어요.',
        s: {x: 0, r: 1}, lit: ['I'], fix: 1, ui: {level: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `가운데에서 ${trim(s.x)} mm 옆은<br>${Io(s) < .005 ? '아주 깜깜해요' : `${trim(Io(s), 2)}배로 밝아요`}`, p: '스크린의 센서를 위아래로 끌고, 둘째 빛의 진폭도 줄여 보세요. 슬릿은 아주 좁다고 봤어요. 두 빛이 똑같으면 <b>I = 4I₀ cos²(φ/2)</b>',
        s: {x: 1.5, r: 1}, b: {x: 0, r: 1}, ui: {P: 1, k: 1, join: 1, curve: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '120° 어긋난 두 빛을<br>합치면 몇 배로 밝을까요?', p: '빛 하나만 왔을 때의 밝기가 1이에요. 길이가 같은 두 화살표를 이어 붙여 보세요.',
            s: {x: 2, r: 1}, b: {x: 2, r: 1}, show: ['f'], fix: 1, ui: {P: 1, dial: 1, stop: 1}, after: {dial: 0, join: 1, curve: 1}, ask: ['0.5배', '1배', '2배'], ok: 1,
            yes: '맞았어요. 1배예요', yp: '두 화살표와 합친 화살표가 정삼각형을 이뤄요. 합친 길이가 1이니 밝기도 1이에요. 식으로는 4 × cos² 60° = 4 × ¼ = 1이에요.',
            why: ['cos 60° = 0.5를 그대로 적은 값이에요. 합친 길이는 그 2배이고, 밝기는 다시 제곱해요.', '', '직각으로 만났을 때의 값이에요. 120°면 더 많이 지워져요.'],
          },
          {
            h: '밝기가 꼭 3배인 곳에<br>센서를 놓아 보세요', p: '가운데 줄은 4배예요. 1 mm 갈 때마다 60°씩 어긋난다는 것을 떠올려 보세요.',
            s: {x: 0, r: 1}, b: {x: 0, r: 1}, show: ['f'], fix: ['r'], ui: {P: 1, k: 1, stop: 1, dial: 1}, btn: '밝기 재기', after: {k: 0, dial: 0, join: 1, curve: 1},
            ok: m => abs(Io(m.s) - 3) < .01, yes: '맞았어요. 60° 어긋난 곳이에요', yp: '2 × cos 30° = 1.73이고, 1.73을 제곱하면 3이에요. 밝은 줄마다 양쪽으로 1 mm 떨어진 곳이 모두 3배예요.',
            no: m => `측정기는 ${trim(Io(m.s), 2)}배를 가리켜요. ${Io(m.s) > 3 ? '밝은 줄에서 조금 더 멀리' : '밝은 줄 쪽으로 더 가까이'} 옮겨 보세요.`,
          },
          {
            h: '한쪽 빛을 어둡게 하면<br>어두운 줄은 어떻게 될까요?', p: '둘째 슬릿 앞에 검은 필름을 대서 그 빛의 밝기를 4분의 1로 줄였어요. 화살표의 길이는 절반이 돼요.',
            s: {x: 3, r: 1}, b: {x: 3, r: 1}, act: 'r', show: [], fix: 1, ui: {P: 1, dimq: 1}, after: {join: 1, curve: 1, old: 1}, then: m => { m.to({r: .5}); }, ask: ['더 깜깜해진다', '그대로 깜깜하다', '조금 밝아진다'], ok: 2,
            yes: '맞았어요. 0.25배가 남아요', yp: '1 − 0.5 = 0.5가 남아서 밝기는 0.5² = 0.25배예요. 밝은 줄은 1.5² = 2.25배로 줄어요. 두 빛의 세기가 같아야 서로 다 지워요.',
            why: ['이미 0이었으니 더 어두워질 수는 없어요. 화살표 하나가 짧아지면 무엇이 남을까요?', '길이가 같을 때만 떠난 자리로 돌아와요. 길이가 1과 0.5라면 어떨까요?', ''],
          },
          {
            h: '전구 두 개를 켜면<br>왜 줄무늬가 안 보일까요?', p: '전구 하나를 더 켜면 벽은 어디나 고르게 2배로 밝아져요. 4배인 줄도, 깜깜한 줄도 없어요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {bulb: 1}, after: {done: 1}, then: m => { m.t = 0; }, ask: ['어긋난 각이 마구 바뀌어서', '전구 빛은 물결이 아니라서', '벽이 너무 멀어서'], ok: 0,
            yes: '맞았어요. 너무 빨리 바뀌어요', yp: '전구 속의 수많은 원자가 저마다 빛을 내서 두 빛의 어긋난 각이 쉴 새 없이 바뀌어요. 눈에는 0배부터 4배까지의 평균인 2배만 보여요. 두 슬릿의 빛은 한 레이저에서 갈라져서 어긋난 각이 늘 같아요.',
            why: ['', '전구 빛도 물결이에요. 비누막의 색도 이런 빛이 겹쳐서 생겨요.', '가까이 대어도 줄무늬는 없어요. 두 화살표가 늘 같은 각으로 만날지 생각해 보세요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 'x', x: G.sx + (m.small ? 6 : 10), y: G.cy - m.s.x * G.u, r: 38}]; },
    pull(m, id, x, y) { const G = geo(m); m.set({x: clamp(round((G.cy - y) / G.u * 2) / 2, 0, 12)}, 'x'); },
    /* 위상차 단계: 가운데에서 한 줄 옆까지 천천히 오간다 */
    sway(t) { const k = t % 11; return k < 1 ? 1 : k < 5.6 ? 1 + 5 * (k - 1) / 4.6 : k < 7.4 ? 6 : k < 10 ? 6 - 5 * (k - 7.4) / 2.6 : 1; },
    tick(m) { if (m.ui.sway && !m.tw && !still) { m.s.x = arrows.sway(m.t); m.dirty = true; } },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m;
      room(g, w, h, m);
      if (ui.turn) return turning(g, w, h, m);
      if (ui.three) return three(g, w, h, m, 0);
      if (ui.square) return three(g, w, h, m, 1);
      if (ui.level) return level(g, w, h, m);
      if (ui.bulb) return bulbs(g, w, h, m);
      const G = geo(m), {kx, x1, top, H, cut} = G, W = x1 - kx, cx = kx + W / 2, f = Fi(s);
      bench(g, m, G, {P: ui.P, cap: ui.cap, sen: !ui.P, more: ui.dial, k: ui.k, dim: ui.dimq && s.r < .999, fan: ui.P ? 0 : 1});
      if (ui.cap || ui.open || (!ui.dial && !ui.join)) {
        if (!small) { pen.line(g, [[G.sx + 20, G.cy - s.x * G.u], [G.sx + 22, G.bot + 6], [kx + 30, G.bot + 6], [cx, top + H * .5 + 108]], '#5a6671', 2.4); }
        const v = ui.cap ? 1 : ui.dimq ? 0 : Io(s); meter(g, cx, top + H * .5 - (small ? 0 : 8), small ? .92 : 1.5, trim(v, 2), ui.cap ? '한 슬릿만' : '두 슬릿 모두');
        return;
      }
      card(g, kx, top, W, H, small ? 8 : 12);
      if (ui.dial) {
        const R = min(W * .37, H * .34), y = top + H * .47, rot = still ? 1.2 : ui.stop ? 1.35 : m.t * 1.1 + 1.2;
        dial(g, m, cx, y, R, f, s.r, rot);
        pen.text(g, small ? '센서에 온 두 빛' : '센서에 온 두 빛의 화살표', cx, top + (small ? 13 : 28), small ? 13 : 17, {halo: 0, w: 600});
        pen.text(g, `${num(f)}° 늦어요`, cx, top + H - (small ? 14 : 34), small ? 15 : 22, {halo: 0, w: 600, c: ANG});
        return;
      }
      if (ui.join) {
        const cv = ui.curve, yh = cv ? H * (small ? .54 : .56) : H, L = min(W * .235, yh * (small ? .33 : .33)), ox = cx - L, oy = top + yh * (small ? .5 : .5);
        join(g, m, ox, oy, L, f, s.r, {ring: 1});
        pen.text(g, `길이 ${trim(Ro(s), 2)}`, kx + (small ? 7 : 18), top + (small ? 13 : 26), small ? 13.5 : 18, {al: 'left', halo: 0, w: 600, c: SUMT}); pen.text(g, `밝기 ${trim(Io(s), 2)}`, x1 - (small ? 7 : 18), top + (small ? 13 : 26), small ? 13.5 : 18, {al: 'right', halo: 0, w: 600, c: C.red});
        if (cv) { pen.line(g, [[kx + 10, top + yh], [x1 - 10, top + yh]], '#e6ebf0', 1.4); curve(g, m, kx + (small ? 2 : 8), top + yh + (small ? 2 : 6), W - (small ? 4 : 16), H - yh - (small ? 4 : 10), {old: ui.old}); }
      }
    },
  };

  /* ══ 2. 슬릿의 폭 ══ */
  const View = 20, Wc = s => M.cover(s.a), Gp = s => M.gap(s.d), Ln = s => M.lines(s.a, s.d);
  const geoB = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 5 : 10), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), pw = small ? 118 : 232, X0 = x0 + pw + (small ? 7 : 18);
    return {x0, x1, top, H, pw, X0, W: x1 - X0, cx: x0 + pw / 2, z: small ? 150 : 300, sy: top + H * (small ? .2 : .19), sh: H * (small ? .44 : .48)};
  };
  /* 검은 필름에 난 두 슬릿을 크게 본 모습. cover: 1 왼쪽, 2 오른쪽을 가림 */
  const plate = (g, m, G, a, d, o = {}) => {
    const {small, w} = m, {x0, top, H, pw, cx, z, sy, sh} = G, px = small ? 13 : 16;
    card(g, x0, top, pw, H, small ? 8 : 12, '#c9d2da'); pen.box(g, x0 + (small ? 4 : 8), top + (small ? 4 : 8), pw - (small ? 8 : 16), H - (small ? 8 : 16), small ? 6 : 9, '#1d252d');
    for (const [q, r] of [[0, 0], [1, 0], [0, 1], [1, 1]]) pen.dot(g, x0 + (small ? 10 : 20) + q * (pw - (small ? 20 : 40)), top + (small ? 10 : 20) + r * (H - (small ? 20 : 40)), small ? 2.4 : 5, '#7b8894');
    [-1, 1].forEach((q, i) => {
      const x = cx + q * d / 2 * z, W = a * z, on = o.cover !== i + 1, s = g.createLinearGradient(x - W / 2, 0, x + W / 2, 0);
      s.addColorStop(0, css(RGB, .85)); s.addColorStop(.5, '#ffe9c4'); s.addColorStop(1, css(RGB, .85));
      pen.box(g, x - W / 2, sy, W, sh, 2, on ? s : '#39434d');
      if (!on) { g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 8; pen.box(g, x - (small ? 15 : 30), sy - 6, small ? 30 : 60, sh + 12, 3, '#c39a66'); g.restore(); pen.line(g, [[x - (small ? 9 : 18), sy + 8], [x - (small ? 9 : 18), sy + sh - 8]], 'rgba(120,85,40,.35)', 2); }
    });
    const y1 = sy + sh + (small ? 11 : 22), y2 = sy - (small ? 9 : 18), xr = cx + d / 2 * z;
    pen.span(g, cx - d / 2 * z, y1, xr, y1, '#6fd0d8', small ? 1.8 : 2.6, small ? 3.5 : 6); pen.text(g, `간격 ${trim(d, 2)} mm`, cx, y1 + (small ? 14 : 24), px, {halo: 0, c: '#9fe3e8', w: 600});
    pen.span(g, xr - a / 2 * z, y2, xr + a / 2 * z, y2, '#f0c27a', small ? 1.8 : 2.6, small ? 3.5 : 6); pen.text(g, `폭 ${trim(a, 2)} mm`, min(xr, x0 + pw - (small ? 45 : 66)), y2 - (small ? 11 : 20), px, {halo: 0, c: '#f7d9a8', w: 600});
  };
  const photo = (g, m, x, y, w, h, f) => film(g, x, y, w, h, q => f((q - .5) * 2 * View));
  /* 자: 가운데에서 잰 mm */
  const ruler = (g, m, x, y, w) => { const {small} = m, X = v => x + w * (v + View) / 2 / View; pen.box(g, x - 3, y, w + 6, small ? 16 : 24, 2, '#f3e2b4'); for (let v = -20; v <= 20; v++) pen.line(g, [[X(v), y], [X(v), y + (v % 5 ? (small ? 3 : 5) : small ? 5 : 9)]], '#8a6a2e', v % 5 ? .9 : 1.5); for (const v of small ? [-10, 0, 10] : [-15, -10, -5, 0, 5, 10, 15]) pen.text(g, `${abs(v)}`, X(v), y + (small ? 10.5 : 16), 13, {halo: 0, c: '#6b4f1c'}); };
  /* 밝기 곡선과 덮개 */
  const profile = (g, m, x, y, w, h, s, o = {}) => {
    const {small} = m, X = v => x + w * (v + View) / 2 / View, Y = k => y + h - (h - (small ? 4 : 10)) * k, N = small ? 200 : 420, L = f => Array.from({length: N + 1}, (_, i) => { const v = -View + 2 * View * i / N; return [X(v), Y(f(v))]; });
    if (o.real !== 0) { const p = L(v => M.real(v, s.a, s.d)); pen.area(g, [[X(-View), Y(0)], ...p, [X(View), Y(0)]], css(RGB, .28)); pen.line(g, p, SUM, small ? 1.6 : 2.6); }
    if (o.env) pen.line(g, L(v => M.env(v, s.a)), WIDE, small ? 1.8 : 3, o.real === 0 ? 0 : [6, 5]);
    pen.line(g, [[X(-View), Y(0)], [X(View), Y(0)]], '#8b97a2', 1.5);
    return {X, Y};
  };
  /* 폭을 열두 조각으로 나눈 화살표 */
  const TINT = i => `rgb(${[0, 1, 2].map(j => round(mix([35, 96, 196][j], [176, 58, 130][j], i / 11))).join()})`;
  const pieces = (g, w, h, m) => {
    const {A, small, fs, s} = m, x0 = A.x0 + (small ? 5 : 10), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16), H = h - top - (small ? 7 : 26), sh = small ? 30 : 56, h1 = H - sh - (small ? 23 : 46), W = x1 - x0, wl = W * (small ? .4 : .38);
    const T = 12, t = still ? 8.4 : m.t % T, x = still ? 12 : t < 1.4 ? 0 : t < 6.6 ? 12 * (t - 1.4) / 5.2 : t < 9.4 ? 12 : 12 + 6 * min(1, (t - 9.4) / 1.6), th = x / 12 * .3;
    card(g, x0, top, wl, h1, small ? 8 : 12); card(g, x0 + wl + (small ? 6 : 14), top, W - wl - (small ? 6 : 14), h1, small ? 8 : 12);
    /* 슬릿 하나를 크게 */
    const sx = x0 + wl * .24, a = h1 * .54, cy = top + h1 * .55, wt = small ? 7 : 14;
    pen.box(g, sx - wt / 2, top + (small ? 6 : 14), wt, cy - a / 2 - top - (small ? 6 : 14), 2, '#4b5864'); pen.box(g, sx - wt / 2, cy + a / 2, wt, top + h1 - cy - a / 2 - (small ? 6 : 14), 2, '#4b5864');
    g.save(); g.beginPath(); g.rect(x0, top, wl - (small ? 3 : 8), h1); g.clip();
    for (let i = 0; i < 12; i++) { const y = cy + a * ((i + .5) / 12 - .5), late = a * (i + .5) / 12 * sin(th), e = wl; pen.line(g, [[sx + wt * .7, y], [sx + e * cos(th), y - e * sin(th)]], TINT(i).replace('rgb', 'rgba').replace(')', ',.4)'), small ? 1.1 : 1.8); if (late > 1) pen.line(g, [[sx + wt * .7, y], [sx + wt * .7 + late * cos(th), y - late * sin(th)]], '#e0a21c', small ? 2.4 : 4.6); pen.box(g, sx - wt * .55, cy + a * (i / 12 - .5) + .8, wt * 1.1, a / 12 - 1.6, 1.5, TINT(i)); }
    g.restore();
    pen.text(g, small ? '12조각' : '폭을 12조각으로', x0 + wl * (small ? .62 : .63), top + (small ? 13 : 24), small ? 13 : 16, {halo: 3, w: 600});
    if (x > .5) pen.chip(g, `끝과 끝 ${trim(x / 12, 1)}파장`, x0 + wl / 2 + (small ? 6 : 16), top + h1 - (small ? 13 : 24), small ? 13 : 15, {c: '#8a5a00', W: w});
    /* 이어 붙인 작은 화살표들 */
    const kx = x0 + wl + (small ? 6 : 14), kw = x1 - kx, Lh = min(kw * .8, small ? 150 : 330), Q = M.chain(x, .1), lo = Q.reduce((q, p) => [min(q[0], p[0]), min(q[1], p[1])], [9, 9]), hi = Q.reduce((q, p) => [max(q[0], p[0]), max(q[1], p[1])], [-9, -9]), ox = kx + kw / 2 - (lo[0] + hi[0]) / 2 * Lh, oy = top + h1 * .55 + (lo[1] + hi[1]) / 2 * Lh, pt = p => [ox + p[0] * Lh, oy - p[1] * Lh], len = hypot(Q[12][0], Q[12][1]);
    for (let i = 0; i < 12; i++) pen.arrow(g, ...pt(Q[i]), ...pt(Q[i + 1]), TINT(i), small ? 2.6 : 5);
    if (len > .04) { const A0 = pt(Q[0]), B0 = pt(Q[12]), d = x < .4 ? (small ? 10 : 20) : 0; pen.arrow(g, A0[0], A0[1] + d, B0[0], B0[1] + d, SUM, small ? 4.6 : 9); } else pen.dot(g, ...pt(Q[0]), small ? 5 : 9, SUM);
    pen.text(g, x < .4 ? (small ? '가운데: 똑바로' : '가운데: 모두 같은 쪽') : abs(x - 12) < .2 ? (small ? '한 바퀴 말려 0' : '12 mm: 한 바퀴 말려서 0') : small ? '조금씩 휘어요' : '옆으로 갈수록 휘어요', kx + kw / 2, top + (small ? 13 : 24), small ? 13 : 17, {halo: 0, w: 600});
    pen.text(g, `합 ${num(len * 12, 1)}`, kx + kw / 2, top + h1 - (small ? 13 : 24), small ? 14 : 19, {halo: 0, w: 600, c: SUMT});
    /* 스크린 */
    const fy = top + h1 + (small ? 7 : 16), X = v => x0 + 3 + (W - 6) * (v + View) / 2 / View; photo(g, m, x0 + 3, fy, W - 6, sh, v => M.env(v, .1)); ruler(g, m, x0 + 3, fy + sh + 3, W - 6);
    pen.line(g, [[X(x), fy - 4], [X(x), fy + sh + 4]], '#fff', small ? 2.4 : 4); pen.area(g, [[X(x), fy + 3], [X(x) - (small ? 5 : 9), fy - (small ? 6 : 12)], [X(x) + (small ? 5 : 9), fy - (small ? 6 : 12)]], SUMT);
  };
  /* 촘촘한 줄 × 덮개 = 실제 무늬 */
  const product = (g, w, h, m) => {
    const {A, small, s} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 7 : 30), top = A.y0 + (small ? 2 : 14), H = h - top - (small ? 6 : 22), rh = H / 3, W = x1 - x0, k = still ? 1 : ease((m.t - 1) / 1.4);
    [[small ? '아주 좁은 두 슬릿' : '아주 좁은 두 슬릿의 줄무늬', v => M.comb(v, s.d), GAPC], [small ? '슬릿 하나의 무늬(덮개)' : '슬릿 하나의 무늬가 덮개가 되어 곱해지면', v => M.env(v, s.a), WIDE], ['실제 무늬', v => M.real(v, s.a, s.d) * k, SUMT]].forEach(([t, f, c], i) => {
      const y = top + i * rh, th = small ? 19 : 32, sh = rh - th - (small ? 5 : 12), X = v => x0 + W * (v + View) / 2 / View;
      if (i) pen.text(g, i === 1 ? '×' : '=', x0 + (small ? 7 : 14), y + th / 2, small ? 17 : 28, {halo: 0, w: 600, c: C.ink});
      pen.text(g, t, x0 + (i ? (small ? 20 : 38) : 0), y + th / 2, small ? 13 : 17, {al: 'left', halo: 0, w: 600, c});
      photo(g, m, x0, y + th, W, sh, f);
      const n = small ? 200 : 400; pen.line(g, Array.from({length: n + 1}, (_, j) => { const v = -View + 2 * View * j / n; return [X(v), y + th + sh - 3 - (sh - 7) * f(v)]; }), 'rgba(255,255,255,.92)', small ? 1.4 : 2.2);
      if (i === 2) pen.line(g, Array.from({length: n + 1}, (_, j) => { const v = -View + 2 * View * j / n; return [X(v), y + th + sh - 3 - (sh - 7) * M.env(v, s.a)]; }), 'rgba(246,214,160,.9)', small ? 1.2 : 1.8, [5, 4]);
    });
  };

  const width = {
    k: '슬릿 폭', nick: '슬릿의 폭과 덮개', s: {a: .1, d: .3}, b: {a: .1, d: .3}, act: 'a', cols: '1.05fr 1.1fr 1.25fr',
    n: {
      a: {i: 1, at: [0, 0], n: '슬릿 하나의 폭', u: 'mm', d: 2, min: .06, max: .16, step: .02, x0: .04, c: WIDE},
      d: {i: 1, at: [0, 1], n: '두 슬릿 사이 간격', u: 'mm', d: 2, min: .2, max: .6, step: .05, x0: .1, c: GAPC},
      W: {at: [1, 0], n: '덮개의 첫 어둠까지', u: 'mm', d: 1, fmt: v => trim(v), c: C.plum, f: Wc, lo: () => 0, e: s => `0.0006 × 2000 ÷ ${tint(WIDE, num(s.a, 2))}`},
      g: {at: [1, 1], n: '밝은 줄 사이', u: 'mm', d: 1, fmt: v => trim(v), c: C.green, f: Gp, lo: () => 0, e: s => `0.0006 × 2000 ÷ ${tint(GAPC, num(s.d, 2))}`},
      n: {at: [2, .5], n: '덮개 안의 밝은 줄', u: '줄', c: SUM, t: SUMT, f: Ln, lo: () => 0, e: s => { const k = M.missing(s.a, s.d); return `${tint(C.plum, trim(Wc(s)))} ÷ ${tint(C.green, trim(Gp(s)))} = ${trim(s.d / s.a, 1)}${k ? `, ${k}번째 줄이 빠져요` : ''}`; }},
    },
    l: [['a', 'W', '넓을수록 덮개가 좁아요'], ['d', 'g', '멀수록 촘촘해요'], ['W', 'n'], ['g', 'n']],
    steps: [
      {
        k: '예상', h: '슬릿 하나하나를 넓히면<br>밝은 줄은 몇 개가 될까요?', p: '두 슬릿 사이 간격 0.3 mm는 그대로 두고, 슬릿의 폭만 0.06 mm에서 0.12 mm로 넓혀요. 빛은 더 많이 들어와요. 지금은 밝은 줄이 9개예요.',
        s: {a: .06, d: .3}, b: {a: .06, d: .3}, show: [], fix: 1, ui: {pre: 1}, ask: ['9개보다 많아진다', '그대로 9개다', '9개보다 줄어든다'],
        a: {h: '줄 사이는 그대로인데<br>5개로 줄었어요', show: ['n'], s: {a: .12}, ui: {pre: 2}, p: ['빛이 늘었으니 줄도 늘 것 같지요. 그런데 옆쪽 줄이 사라지고 가운데로 빛이 몰렸어요.', '줄 사이가 그대로인 것은 맞아요. 그런데 옆쪽 줄이 사라졌어요.', '맞아요. 줄 사이는 그대로인데 옆쪽 줄이 사라졌어요. 누가 지웠을까요?']},
        go: '누가 지웠을까요?',
      },
      {
        k: '하나만', h: '슬릿 하나만 열면<br>넓은 띠 하나가 생겨요', p: '왼쪽만 열어도 오른쪽만 열어도 거의 같은 자리에 같은 띠가 비쳐요. 폭이 있는 슬릿은 저마다 빛을 이만큼만 퍼뜨려요. 12 mm 옆에는 빛을 보내지 않아요.',
        s: {a: .1, d: .3}, show: ['W'], lit: ['a', 'W'], fix: 1, ui: {single: 1},
      },
      {
        k: '조각', h: '슬릿을 잘게 나눠<br>작은 화살표를 이어 봐요', p: '가운데에서는 12개가 똑바로 이어져요. 옆으로 갈수록 조금씩 휘다가, 슬릿의 양 끝이 한 파장 어긋나는 곳에서 한 바퀴 말려 0이 돼요.',
        s: {a: .1, d: .3}, show: ['W'], lit: ['a', 'W'], fix: 1, ui: {piece: 1},
      },
      {
        k: '덮개', h: '줄무늬에 넓은 띠를<br>곱한 것이 실제 무늬예요', p: '두 슬릿이 만드는 줄무늬는 본래 어디나 똑같이 밝아요. 그 위를 슬릿 하나의 넓은 띠가 덮어서, 가운데는 밝고 옆으로 갈수록 어두워요.',
        s: {a: .1, d: .3}, show: ['W', 'g'], lit: ['a', 'd', 'W', 'g'], fix: 1, ui: {product: 1},
      },
      {
        k: '빠진 줄', h: '덮개가 0인 곳에 걸린<br>세 번째 줄은 빠져요', p: '덮개는 12 mm에서 0이 되고, 밝은 줄은 4 mm마다 생겨요. 12 ÷ 4 = 3이니 세 번째 줄이 꼭 어두운 곳에 걸려요. 가운데 하나와 양옆 두 줄씩, 5줄이 남아요.',
        s: {a: .1, d: .3}, fix: 1, ui: {plate: 1, miss: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const k = M.missing(s.a, s.d); return `덮개 안에 밝은 줄이<br>${Ln(s)}개 들어가요${k ? `. ${k}번째는 빠져요` : ''}`; }, p: '필름의 슬릿을 끌어 폭과 간격을 바꿔 보세요. 가장 밝은 곳을 같은 밝기로 맞춰 그렸어요. <b>빠지는 줄 = 간격 ÷ 폭</b>',
        s: {a: .08, d: .3}, b: {a: .1, d: .3}, ui: {plate: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '폭 0.1 mm, 간격 0.4 mm면<br>몇 번째 줄이 빠질까요?', p: '파장 600 nm인 빛을 2 m 앞의 스크린에 비췄어요.',
            s: {a: .1, d: .4}, b: {a: .1, d: .4}, show: [], fix: 1, ui: {plate: 1, q: 1}, after: {q: 0, miss: 1}, ask: ['세 번째', '네 번째', '다섯 번째'], ok: 1,
            yes: '맞았어요. 네 번째 줄이에요', yp: '파장 × 거리는 0.0006 × 2000 = 1.2예요. 덮개는 1.2 ÷ 0.1 = 12 mm에서 0이 되고, 줄은 1.2 ÷ 0.4 = 3 mm마다 생겨요. 12 ÷ 3 = 4예요.',
            why: ['간격이 0.3 mm일 때의 답이에요. 간격이 넓어지면 줄이 더 촘촘해져요.', '', '간격이 폭의 몇 배인지 다시 나눠 보세요.'],
          },
          {
            h: '빠진 줄의 자리에서는<br>무슨 일이 일어났을까요?', p: '폭 0.1 mm, 간격 0.3 mm일 때 세 번째 줄의 자리예요. 두 슬릿에서 온 길은 꼭 세 파장 차이가 나요.',
            s: {a: .1, d: .3}, b: {a: .1, d: .3}, show: [], fix: 1, ui: {plate: 1, spot: 1}, after: {miss: 1, zero: 1}, ask: ['두 슬릿의 빛이 서로 지웠다', '슬릿마다 빛이 오지 않았다', '빛이 벽에 막혔다'], ok: 1,
            yes: '맞았어요. 더할 빛이 없어요', yp: '세 파장 차이면 두 화살표는 같은 쪽을 봐요. 하지만 슬릿 하나 안에서 이미 한 바퀴 말려 화살표의 길이가 0이에요. 0에 0을 더하면 0이지요.',
            why: ['꼭 세 파장 차이면 두 화살표는 같은 쪽을 보는 자리예요.', '', '스크린까지 막는 것은 없어요. 슬릿 하나만 열었을 때를 떠올려 보세요.'],
          },
          {
            h: '찍은 사진과 똑같은<br>무늬를 만들어 보세요', p: '위가 찍은 사진, 아래가 지금 무늬예요. 줄 사이는 1.2 ÷ 간격, 덮개의 첫 어둠은 1.2 ÷ 폭이에요. 자로 읽어서 맞춰 보세요.',
            s: {a: .12, d: .25}, b: {a: .12, d: .25}, show: [], ui: {match: 1}, btn: '견주어 보기', after: {ans: 1},
            ok: ({s}) => abs(s.a - .08) < .005 && abs(s.d - .4) < .005, yes: '맞았어요. 똑같은 무늬예요', yp: '줄 사이가 3 mm이니 간격은 1.2 ÷ 3 = 0.4 mm예요. 15 mm에서 덮개가 0이 되니 폭은 1.2 ÷ 15 = 0.08 mm예요. 다섯 번째 줄이 빠졌어요.',
            no: ({s}) => (abs(s.d - .4) > .005 ? `줄 사이가 ${trim(Gp(s))} mm예요. 사진은 3 mm니까 간격을 ${s.d < .4 ? '넓혀' : '좁혀'} 보세요.` : `줄 사이는 맞았어요. 덮개가 ${trim(Wc(s))} mm에서 0이 되니 폭을 ${s.a > .08 ? '좁혀' : '넓혀'} 보세요.`),
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geoB(m), {s} = m, x = G.cx + s.d / 2 * G.z;
      return [{id: 'a', x: x + s.a / 2 * G.z + (m.small ? 3 : 4), y: G.sy + G.sh * .28, r: m.small ? 24 : 28}, {id: 'd', x: G.cx - s.d / 2 * G.z, y: G.sy + G.sh * .76, r: m.small ? 26 : 30}];
    },
    pull(m, id, x) {
      const G = geoB(m), {s} = m;
      if (id === 'a') m.set({a: clamp(round((x - (m.small ? 3 : 4) - G.cx - s.d / 2 * G.z) / G.z * 2 / .02) * .02, .06, .16)}, 'a');
      else m.set({d: clamp(round((G.cx - x) / G.z * 2 / .05) * .05, .2, .6)}, 'd');
    },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs, A} = m;
      room(g, w, h, m);
      if (ui.piece) return pieces(g, w, h, m);
      if (ui.product) return product(g, w, h, m);
      const G = geoB(m), {X0, W, top, H, x0, x1} = G, X = v => X0 + W * (v + View) / 2 / View;
      if (ui.match) {
        /* 위: 찍은 사진, 아래: 지금 무늬 */
        const L = x0 + (small ? 4 : 8), R = x1 - (small ? 4 : 8), ww = R - L, th = small ? 20 : 34, rl = small ? 18 : 26, sh = (H - th * 2 - rl - (small ? 8 : 20)) / 2, Z = v => L + ww * (v + View) / 2 / View;
        pen.text(g, '찍은 사진', L, top + th / 2, small ? 13 : 17, {al: 'left', halo: 0, w: 600}); photo(g, m, L, top + th, ww, sh, v => M.real(v, .08, .4)); ruler(g, m, L, top + th + sh + (small ? 3 : 5), ww);
        const y = top + th + sh + rl + (small ? 4 : 10); pen.text(g, `지금: 폭 ${num(s.a, 2)}, 간격 ${num(s.d, 2)} mm`, L, y + th / 2, small ? 13 : 17, {al: 'left', halo: 0, w: 600, c: SUMT}); photo(g, m, L, y + th, ww, sh, v => M.real(v, s.a, s.d));
        if (ui.ans) for (const q of [-15, 15]) for (const yy of [top + th, y + th]) { g.beginPath(); g.ellipse(Z(q), yy + sh / 2, small ? 7 : 14, sh * .42, 0, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = small ? 1.6 : 2.4; g.setLineDash([4, 3]); g.stroke(); g.setLineDash([]); }
        return;
      }
      const cover = ui.single ? (still ? 2 : m.t % 5 < 2.5 ? 2 : 1) : 0;
      plate(g, m, G, s.a, s.d, {cover});
      if (ui.pre) {
        const n = ui.pre, th = small ? 20 : 36, sh = n === 2 ? (H - th * 2 - (small ? 4 : 14)) / 2 : H * .5, y = n === 2 ? top : top + H * .2;
        pen.text(g, `폭 0.06 mm: 9줄`, X0, y + th / 2, small ? 13 : 17, {al: 'left', halo: 0, w: 600, c: n === 2 ? C.soft : C.ink}); photo(g, m, X0, y + th, W, sh, v => M.real(v, .06, .3));
        const tick = (Y, k, c) => { for (let i = -k; i <= k; i++) pen.dot(g, X(i * 4), Y, small ? 2.6 : 4.4, c); };
        tick(y + th + (small ? 6 : 12), 4, '#fff');
        if (n === 2) { const y2 = top + th + sh + (small ? 4 : 14); pen.text(g, `폭 0.12 mm: 5줄`, X0, y2 + th / 2, small ? 13 : 17, {al: 'left', halo: 0, w: 600, c: SUMT}); photo(g, m, X0, y2 + th, W, sh, v => M.real(v, s.a, s.d)); tick(y2 + th + (small ? 6 : 12), 2, '#fff'); }
        return;
      }
      const sh = small ? 46 : 92, rl = small ? 18 : 26, py = top + H - sh - rl - (small ? 1 : 4), ph = py - top - (small ? 5 : 12);
      card(g, X0 - (small ? 2 : 6), top, W + (small ? 4 : 12), ph, small ? 7 : 12);
      if (ui.q) pen.text(g, '?', X0 + W / 2, top + ph / 2, small ? 34 : 60, {halo: 0, c: '#8fa5bb', w: 600});
      else {
        const Z = profile(g, m, X0, top, W, ph - (small ? 6 : 12), s, {env: 1, real: ui.single ? 0 : 1}), c = Wc(s);
        if (c < View) pen.chip(g, `${trim(c)} mm`, clamp(Z.X(c) + (ui.spot && !ui.zero ? (small ? -31 : 42) : 0), X0 + 30, x1 - (small ? 26 : 40)), Z.Y(0) - (ui.miss ? (small ? 21 : 34) : ui.spot && small ? 40 : small ? 14 : 24), small ? 13 : 15, {c: C.plum, W: w});
        if (!ui.single) { const n = floor(View / Gp(s) + 1e-6), k0 = M.missing(s.a, s.d); for (let k = 1; k <= n; k++) if (X(Gp(s)) - X(0) > (small ? 16 : 20) || k % 2 === 0) { const miss = k && k0 && k % k0 === 0; if (!miss || !ui.miss) { if (k < n || Z.X(k * Gp(s)) < x1 - 10) pen.text(g, `${k}`, Z.X(-k * Gp(s)), top + (small ? 12 : 20), 13, {halo: 3, c: C.soft}); } } }
        if (ui.miss) { const k = M.missing(s.a, s.d); if (k) for (const q of [-1, 1]) { const xx = Z.X(q * k * Gp(s)); g.beginPath(); g.arc(xx, Z.Y(0) - (small ? 0 : 0), small ? 7 : 13, 0, 7); g.strokeStyle = C.red; g.lineWidth = small ? 2 : 3; g.setLineDash([]); g.stroke(); if (q < 0) { const y = Z.Y(0) - (small ? 50 : 96); pen.line(g, [[xx, y], [xx, Z.Y(0) - (small ? 8 : 14)]], C.red, small ? 1.4 : 2); pen.chip(g, small ? `${k}번째 없음` : `${k}번째 줄이 빠졌어요`, small ? max(xx, X0 + 44) : xx - 6, y, small ? 13 : 15, {c: C.red, W: w}); } } }
        if (ui.single) pen.text(g, cover === 2 ? '왼쪽 슬릿만' : '오른쪽 슬릿만', X0 + (small ? 8 : 16), top + (small ? 14 : 26), small ? 13 : 17, {al: 'left', halo: 3, w: 600, c: WIDE});
        else if (!small && !ui.miss) { pen.line(g, [[x1 - 116, top + 24], [x1 - 88, top + 24]], WIDE, 3, [6, 5]); pen.text(g, '덮개', x1 - 80, top + 24, 15, {al: 'left', halo: 3, c: WIDE, w: 600}); }
        if (ui.spot && !ui.zero) { const xx = Z.X(12); pen.line(g, [[xx, top + 8], [xx, py + sh]], C.red, small ? 1.6 : 2.4, [5, 4]); }
      }
      if (ui.q) { film(g, X0, py, W, sh, () => 0); pen.text(g, '?', X0 + W / 2, py + sh / 2, small ? 20 : 34, {halo: 0, c: '#fff', w: 600}); } else photo(g, m, X0, py, W, sh, v => (ui.single ? M.env(v - (cover === 2 ? -.15 : .15), s.a) * .7 : M.real(v, s.a, s.d)));
      ruler(g, m, X0, py + sh + 3, W);
      for (const k of width.knobs(m)) pen.knob(g, k.x, k.y, k.id === 'a' ? WIDE : GAPC, 'x', m.hot === k.id || m.hold === k.id, small ? 10 : 13);
    },
  };
  Flow.add('G3-02', {parts: [arrows, width]});
})();
