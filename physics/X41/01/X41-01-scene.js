/* X41-01 줄의 파동과 이음매: ① 줄 위의 속력 ② 굵기가 다른 줄의 이음매.
   줄의 모양은 모두 모형의 식 f(x − vt) 와 이음매의 두 진폭으로 그린다. 높이는 크게, 빠르기는 느리게 그리고 화면에 밝힌다. 계산은 X41-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X41_01;
  const {min, max, abs, round, PI, sin, cos, sqrt, hypot, exp, atan} = Math, TAU = 2 * PI;
  const FC = C.blue, MC = '#9a6128', AC = C.red, VC = C.plum, IN = C.orange, INT = C.orangeT, RE = C.plum, TR = C.blue, OK = C.green, BAD = C.red, M2 = '#4b6180';
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …]. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  const sheet = (g, b, small, c = '#fff') => { g.save(); g.shadowColor = 'rgba(50,45,90,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, b.x, b.y, b.w, b.h, small ? 8 : 12, c); g.restore(); };
  const inside = (g, b, small, f) => { g.save(); g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, small ? 8 : 12); g.clip(); f(); g.restore(); };
  const force = (g, x, y, X, Y, c, w = 6, edge = 'rgba(255,255,255,.92)') => {
    const L = hypot(X - x, Y - y); if (L < 3) return;
    const u = [(X - x) / L, (Y - y) / L], n = [-u[1], u[0]], a = min(w * 2.4, L * .6), q = min(w, L) / 2, b = min(w * 1.45, L * .6), at = (d, e) => [x + u[0] * d + n[0] * e, y + u[1] * d + n[1] * e], P = [at(0, -q), at(L - a, -q), at(L - a, -b), at(L, 0), at(L - a, b), at(L - a, q), at(0, q)];
    pen.line(g, [...P, P[0]], edge, 3); pen.area(g, P, c);
  };
  const stage = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 8), y0 = A.y0 + (small ? 0 : 6); return {x: x0, y: y0, w: w - (small ? 6 : 24) - x0, h: h - y0 - (small ? 8 : 22)}; };
  const cut = (m, ...q) => { const S = stage(m), gap = m.small ? 6 : 16, W = S.w - gap * (q.length - 1), sum = q.reduce((a, b) => a + b); let x = S.x; return q.map(k => { const b = {x, y: S.y, w: W * k / sum, h: S.h}; x += b.w + gap; return b; }); };
  const room = (g, w, h) => pen.fade(g, 0, 0, w, h, '#ece8f6', '#faf9fd');
  const T = (g, t, x, y, px, c, o = {}) => pen.text(g, t, x, y, px, {halo: 0, w: 600, c, ...o});
  const sg = (x, d = 2) => trim(x, d).replace('-', '−'), PX = m => (m.small ? 13 : 16);
  /* 과장한 것을 밝히는 글. 상자의 오른쪽 아래 */
  const note = (g, m, B, k, al = 'right') => T(g, m.small ? `높이는 크게, ${k ? k + '배 ' : ''}느리게` : `높이는 크게, 움직임은 ${k ? k + '배 ' : ''}느리게 그렸어요`, al === 'left' ? B.x + (m.small ? 8 : 16) : B.x + B.w - (m.small ? 8 : 16), B.y + B.h - (m.small ? 10 : 18), 13, C.soft, {al, w: 500});

  /* ══ 줄 ══ */
  const HEMP = ['#8f5f2c', '#c9924f', '#efcf9d'], SLATE = ['#3d5069', '#7289a8', '#c9d6e6'];
  const thick = (m, mu) => (m.small ? 3.3 : 5.2) * sqrt(mu / 10);          // 재질이 같으면 지름은 √μ 에 비례한다
  /* 꼬아 만든 줄. 꼬임 무늬는 줄에 붙어 있어서 세로로만 움직인다. off 는 무늬가 흘러간 거리(함께 가며 볼 때) */
  const rope = (g, P, d, c = HEMP, off = 0) => {
    if (P.length < 2) return; pen.line(g, P, c[0], d + 1.4); pen.line(g, P, c[1], max(1, d - .6));
    const st = max(6, d * 1.25), x0 = P[0][0], dx = (P[P.length - 1][0] - x0) / (P.length - 1); g.beginPath();
    for (let X = ((off % st) + st) % st; X < P[P.length - 1][0] - x0; X += st) { const i = min(P.length - 2, X / dx | 0), k = X / dx - i, y = mix(P[i][1], P[i + 1][1], k), s = (P[i + 1][1] - P[i][1]) / dx, e = d * .26; g.moveTo(x0 + X - e, y + d * .32 - s * e); g.lineTo(x0 + X + e, y - d * .32 + s * e); }
    g.strokeStyle = c[2]; g.lineWidth = max(1, d * .2); g.lineCap = 'round'; g.stroke();
  };
  const curve = (x0, x1, f, st = 2.5) => { const n = max(2, round((x1 - x0) / st)); return Array.from({length: n + 1}, (_, i) => { const x = x0 + (x1 - x0) * i / n; return [x, f(x)]; }); };
  /* 줄을 쥔 손 */
  const hand = (g, x, y, s) => {
    pen.line(g, [[x - s * 3.4, y + s * 2.3], [x - s * 1.3, y + s * .75]], '#4f79b8', s * 1.7); pen.line(g, [[x - s * 1.5, y + s * .25], [x - s * .85, y + s * 1.25]], '#dbe6f5', s * .5);
    pen.dot(g, x - s * .1, y + s * .1, s * 1.02, '#c98d62'); pen.dot(g, x - s * .1, y + s * .1, s * .9, '#f0c7a4'); g.beginPath(); for (let i = 0; i < 3; i++) { const q = x - s * .35 + i * s * .36; g.moveTo(q, y - s * .5); g.lineTo(q + s * .06, y + s * .38); } g.strokeStyle = '#c98d62'; g.lineWidth = max(1, s * .13); g.lineCap = 'round'; g.stroke(); pen.line(g, [[x - s * .75, y - s * .35], [x + s * .1, y - s * .78]], '#f0c7a4', s * .5);
  };
  /* 도르래와 추. 추의 넓이가 당기는 힘에 비례한다 */
  const pulley = (g, m, x, y, F, d, drop, k = 1) => {
    const rp = m.small ? 7 : 12, c = (m.small ? 2.5 : 4.2) * k, a = c * sqrt(F), X = x + rp, y1 = y + rp + drop;
    g.beginPath(); g.arc(x, y + rp, rp, -PI / 2, 0); g.lineTo(X, y1); g.strokeStyle = HEMP[0]; g.lineWidth = d + 1.2; g.lineCap = 'round'; g.stroke(); g.strokeStyle = HEMP[1]; g.lineWidth = max(1, d - .6); g.stroke();
    pen.dot(g, x, y + rp, rp - d / 2, '#8b98a6'); pen.dot(g, x, y + rp, rp * .32, '#55636f'); pen.line(g, [[x, y + rp], [x - rp * 1.1, y + rp * 2.6]], '#55636f', m.small ? 2.4 : 4);
    pen.box(g, X - a / 2, y1, a, a, min(4, a * .2), '#5a6b85'); pen.box(g, X - a / 2, y1, a, a * .24, min(3, a * .2), '#8294b0'); return {x: X, y: y1 + a / 2, a};
  };
  const A0 = .014, B0 = .016;                                              // 손이 올라가고 내려오는 시간(초)
  /* 줄 하나: 손 → 줄 6 m → 도르래. xc 는 마루가 간 거리(m), 음수면 아직 손이 올리는 중. tau 는 손이 움직이기 시작한 뒤의 시간 */
  const lane = (g, m, Q, y0, o) => {
    const {small} = m, L = o.L || 6, s = small ? 7 : 12, d = thick(m, o.mu), x0 = Q.x + (small ? 30 : 54), x1 = Q.x + Q.w - (small ? 30 : 58), k = (x1 - x0) / L, u = M.v(o.F, o.mu), H = o.H * (o.q ?? 1), y = X => y0 - H * (M.go((X - x0) / k, o.tau, u, A0, B0) - M.go(2 * L - (X - x0) / k, o.tau, u, A0, B0)), P = curve(x0, x1, y);
    rope(g, P, d); if (o.end !== 0) pulley(g, m, x1, y0 - d / 2, o.F, d, o.drop ?? (small ? 5 : 12), o.k); hand(g, x0, y(x0), s);
    return {x0, x1, k, xc: x0 + k * max(0, u * (o.tau - A0)), yc: y0 - H};
  };

  /* ══ 1. 줄 위의 속력 ══ */
  const tag = (g, m, B, y, t, c) => pen.chip(g, t, B.x + (m.small ? 42 : 76), y, PX(m), {al: 'left', c});
  /* 높이가 다른 두 펄스 */
  const two = (g, w, h, m) => {
    const B = stage(m), {small, t, ui} = m, on = ui.two === 2, K = 25, px = PX(m), T0 = on ? 6.4 : 2, u = t % T0, tau = still ? (on ? .13 : .012) : min(u / K, A0 + 4.7 / 40), q = still ? 1 : min(1, (T0 - u) / .35), yy = [B.y + B.h * .37, B.y + B.h * .8], HH = [B.h * .24, B.h * .12]; let Z;
    sheet(g, B, small); yy.forEach((y, i) => { Z = lane(g, m, B, y, {F: 16, mu: 10, H: HH[i], tau, q}); });
    if (!on) { const X = Z.x0 + (Z.x1 - Z.x0) * .13, W = (Z.x1 - Z.x0) * .74, Y = B.y + (small ? 8 : 18), H = B.h - (small ? 30 : 56); pen.box(g, X, Y, W, H, 8, '#c9d3e2'); pen.box(g, X + 3, Y + 3, W - 6, H - 6, 6, '#dfe6f0'); T(g, '?', X + W / 2, Y + H / 2, small ? 40 : 72, '#7f8da3'); }
    else if (tau > .05) pen.line(g, [[Z.xc, B.y + (small ? 10 : 20)], [Z.xc, yy[1] + (small ? 8 : 16)]], C.soft, 1.6, [5, 5]);
    if (on && (still || u / K > A0 + 4.7 / 40)) pen.chip(g, '나란히 가요', Z.xc - (small ? 8 : 16), B.y + (small ? 18 : 32), px, {al: 'right', c: VC});
    if (on) { tag(g, m, B, yy[0] + (small ? 17 : 32), '높게 흔든 펄스', INT); tag(g, m, B, yy[1] + (small ? 17 : 32), '낮게 흔든 펄스', INT); } note(g, m, B, K);
  };
  /* 조각 하나를 확대해서 양 끝을 당기는 두 힘을 본다 */
  const zoom = (g, w, h, m) => {
    const [B, Q] = cut(m, 1, 1.15), {small, t} = m, px = PX(m), U = still ? 0 : key(t, [[0, 2.7], [1.3, 1.25], [2.6, 1.25], [3.7, .707], [5.2, .707], [6.4, 0], [8.4, 0], [10.4, -2.7]]), y = u => exp(-u * u), s1 = u => -2 * u * exp(-u * u), s2 = u => (4 * u * u - 2) * exp(-u * u);
    sheet(g, B, small); const xp = B.x + B.w * .52, y0 = B.y + B.h * .66, H = B.h * .32, W = B.w * .17, xc = xp - U * W, R = small ? 13 : 24, yp = y0 - H * y(U);
    inside(g, B, small, () => { rope(g, curve(B.x - 4, B.x + B.w + 4, X => y0 - H * y((X - xc) / W)), thick(m, 10)); pen.line(g, [[xp, B.y + B.h * .2], [xp, y0 + (small ? 6 : 12)]], 'rgba(90,100,120,.45)', 1.3, [4, 4]); g.beginPath(); g.arc(xp, yp, R, 0, 7); g.strokeStyle = C.ink; g.lineWidth = small ? 2 : 3; g.stroke(); pen.line(g, [[xp + R * .72, yp + R * .72], [xp + R * 1.5, yp + R * 1.5]], C.ink, small ? 3.4 : 6); });
    T(g, small ? '줄 조각 하나' : '줄 조각 하나를 들여다봐요', B.x + B.w / 2, B.y + (small ? 14 : 28), px, C.ink);
    sheet(g, Q, small, '#fbfaff'); const p = s1(U) * .5, k = s2(U) * .2, cx = Q.x + Q.w / 2, cy = Q.y + Q.h * .55, a = Q.w * .17, f = small ? 46 : Q.w * .2, lw = small ? 5 : 9, yy = X => cy - a * (p * ((X - cx) / a) + k * ((X - cx) / a) ** 2), e1 = p - 2 * k, e2 = p + 2 * k, A1 = atan(e1), A2 = atan(e2), L = [cx - a, yy(cx - a)], Z = [cx + a, yy(cx + a)], net = f * (sin(A2) - sin(A1));
    inside(g, Q, small, () => { rope(g, curve(L[0], Z[0], yy, 2), small ? 11 : 22); force(g, ...L, L[0] - f * cos(A1), L[1] + f * sin(A1), FC, lw); force(g, ...Z, Z[0] + f * cos(A2), Z[1] - f * sin(A2), FC, lw); if (abs(net) > 3) force(g, cx, yy(cx), cx, yy(cx) - net, AC, lw * 1.15); });
    const up = k > .012, dn = k < -.012, flat = abs(p) < .03; pen.chip(g, up ? '위로 굽음: 위로 당겨요' : dn ? '아래로 굽음: 아래로 당겨요' : flat ? '곧은 줄: 알짜힘 0' : '기울어도 곧으면 알짜힘 0', Q.x + Q.w / 2, Q.y + (small ? 16 : 30), px, {c: up || dn ? AC : C.soft, W: w});
    T(g, small ? '굽은 정도는 크게 그림' : '굽은 정도는 크게 그렸어요', Q.x + Q.w / 2, Q.y + Q.h - (small ? 11 : 20), 13, C.soft, {w: 500});
  };
  /* 펄스 위의 곳곳에 걸리는 알짜힘 */
  const push = (g, w, h, m) => {
    const B = stage(m), {small, t} = m, px = PX(m), y0 = B.y + B.h * .68, H = B.h * .36, W = B.w * .085, D = B.w * .62, V = B.w * .12, xs = still ? B.w * .5 : (B.w * .3 + t * V) % D, cs = [xs - D, xs, xs + D], f = X => cs.reduce((a, c) => a + exp(-(((X - B.x - c) / W) ** 2)), 0), ff = X => cs.reduce((a, c) => { const u = (X - B.x - c) / W; return a + (4 * u * u - 2) * exp(-u * u); }, 0), lw = small ? 4 : 7, xb = B.x + B.w * .5;
    sheet(g, B, small); inside(g, B, small, () => {
      pen.line(g, [[B.x, y0], [B.x + B.w, y0]], '#d4d9e2', 1.3, [5, 5]); rope(g, curve(B.x - 4, B.x + B.w + 4, X => y0 - H * f(X)), thick(m, 10));
      pen.line(g, [[xb, y0 - H], [xb, y0]], 'rgba(40,50,70,.3)', small ? 2 : 3, [3, 4]); const st = W * .62, n = round(B.w / st); for (let i = 0; i <= n; i++) { const X = xb + (i - round(n / 2)) * st, a = ff(X), Y = y0 - H * f(X); if (abs(a) > .1) force(g, X, Y, X, Y - H * .34 * a, AC, lw); } pen.dot(g, xb, y0 - H * f(xb), small ? 5 : 8, C.ink);
      for (const c of cs) { const X = B.x + c; if (X > B.x + 40 && X < B.x + B.w - 40) pen.chip(g, '마루는 아래로', X, y0 - H - (small ? 17 : 28), px, {c: AC, W: w}); const q = X + W * 1.5; if (q > B.x + (small ? 50 : 70) && q < B.x + B.w - (small ? 50 : 70)) pen.chip(g, '앞쪽은 위로', q, y0 + (small ? 18 : 32), px, {c: AC, W: w}); }
    }); T(g, '검은 점은 늘 세로로만 움직여요', B.x + (small ? 8 : 16), B.y + (small ? 12 : 22), 13, C.soft, {al: 'left', w: 500}); note(g, m, B, 40);
  };
  /* 펄스와 함께 가며 본다: 줄이 주는 힘과 그 빠르기로 갈 때 필요한 힘 */
  const SH = [[-.55, .42, 1], [.62, .55, .58]], sf = x => SH.reduce((a, [c, s, h]) => a + h * exp(-(((x - c) / s) ** 2)), 0), sff = x => SH.reduce((a, [c, s, h]) => { const u = (x - c) / s; return a + h / (s * s) * (4 * u * u - 2) * exp(-u * u); }, 0);
  const vTry = t => (still ? 40 : key(t, [[0, 24], [1, 24], [3.4, 56], [4.4, 56], [6, 40], [10, 40], [11, 24]]));
  const match = (g, w, h, m) => {
    const B = stage(m), {small, t} = m, px = PX(m), v = vTry(t), good = abs(v - 40) < .6, K = B.w / 4.6, cx = B.x + B.w * .5, y1 = B.y + B.h * .4, H = B.h * .2, y2 = B.y + B.h * .66, U = B.h * .0105, k = (v / 40) ** 2;
    sheet(g, B, small); inside(g, B, small, () => {
      rope(g, curve(B.x - 4, B.x + B.w + 4, X => y1 - H * sf((X - cx) / K)), thick(m, 10), HEMP, -(m.mem.off || 0) * K); pen.line(g, [[B.x + 8, y2], [B.x + B.w - 8, y2]], '#c5ccd6', 1.3);
      const a = curve(B.x, B.x + B.w, X => y2 - U * sff((X - cx) / K)), b = a.map(([x, y]) => [x, y2 + (y - y2) * k]); pen.area(g, [[B.x, y2], ...a, [B.x + B.w, y2]], 'rgba(200,50,60,.14)'); pen.line(g, a, AC, small ? 2.6 : 4.4); pen.line(g, b, good ? OK : VC, small ? 2.6 : 4.4, [small ? 7 : 11, small ? 5 : 8]);
    });
    const yt = B.y + (small ? 16 : 30); T(g, small ? '함께 가며 본 줄, 60배 느리게' : '펄스와 함께 가며 본 줄 (60배 느리게)', B.x + (small ? 8 : 18), yt, px, C.ink, {al: 'left'}); pen.chip(g, `${num(v)} m/s로 간다면`, B.x + B.w - (small ? 8 : 18), yt, px, {al: 'right', c: VC});
    const yb = B.y + B.h - (small ? 14 : 26); T(g, '실선: 줄이 주는 힘', B.x + (small ? 8 : 18), yb, px, AC, {al: 'left'}); if (!small) T(g, '점선: 이 빠르기에 필요한 힘', B.x + 190, yb, px, VC, {al: 'left'}); else T(g, '점선: 필요한 힘', B.x + 134, yb, px, VC, {al: 'left'});
    pen.chip(g, good ? '딱 맞아요' : v < 40 ? '힘이 남아요' : '힘이 모자라요', B.x + B.w - (small ? 8 : 18), yb, px, {al: 'right', c: good ? OK : BAD});
  };
  /* 모양이 다른 세 펄스 */
  const SHAPE = [x => exp(-((x / .55) ** 2)), x => M.bump(.5 - x, .28, 1.35), x => exp(-((x / .62) ** 2)) * sin(x * 4.6) * 1.15];
  const shapes = (g, w, h, m) => {
    const B = stage(m), {small, t} = m, H = (B.h - (small ? 22 : 36)) / 3, K = B.w / 7.5, D = 7.6, x = still ? 4.9 : (2 + t * 1.6) % D; sheet(g, B, small);
    inside(g, B, small, () => SHAPE.forEach((f, i) => { const y0 = B.y + H * (i + (i === 2 ? .62 : .84)), U = H * (i === 2 ? .46 : .62), at = c => X => y0 - U * f((X - B.x) / K - c), all = X => y0 - U * (f((X - B.x) / K - x) + f((X - B.x) / K - x - D) + f((X - B.x) / K - x + D));
      for (const z of [0, D]) for (let j = 2; j > 0; j--) { const c = x + z - 1.9 * j; if (c < -1.3 || c > 8.8) continue; const P = curve(B.x + K * (c - 1.3), B.x + K * (c + 1.3), at(c)); pen.area(g, [[P[0][0], y0], ...P, [P[P.length - 1][0], y0]], `rgba(217,100,12,${j === 1 ? .2 : .11})`); }
      rope(g, curve(B.x - 4, B.x + B.w + 4, all), thick(m, 10)); }));
    T(g, small ? '옅은 색은 지나온 모습' : '옅은 색은 조금 전의 모습이에요', B.x + (small ? 8 : 16), B.y + B.h - (small ? 10 : 18), 13, INT, {al: 'left', w: 500}); note(g, m, B, 25);
  };
  /* 세 줄의 달리기 */
  const race = (g, w, h, m) => {
    const B = stage(m), {small, t} = m, px = PX(m), K = 45, T0 = 7.4, u = t % T0, tf = A0 + 4.6 / 80, tau = still ? tf : min(u / K, tf), q = still ? 1 : min(1, (T0 - u) / .35), H = (B.h - (small ? 16 : 30)) / 3, hold = tau >= tf; sheet(g, B, small);
    [[16, 10, '16 N, 10 g/m', '기준'], [64, 10, '64 N, 10 g/m', '2배'], [16, 40, '16 N, 40 g/m', '절반']].forEach(([F, mu, n, z], i) => {
      const y = B.y + H * (i + .56), Z = lane(g, m, B, y, {F, mu, H: H * (small ? .36 : .4), tau, q, k: .8, drop: small ? 3 : 8}), ys = y + (small ? 15 : 28), c = [C.soft, FC, MC][i]; pen.chip(g, small && i ? n.split(', ')[i - 1] : n, Z.x1 - (small ? 8 : 20), ys, px, {al: 'right', c: i === 1 ? FC : i ? MC : C.ink});
      if (tau > A0 + .004) { pen.span(g, Z.x0, ys, Z.xc, ys, VC, small ? 2 : 3, small ? 4 : 7); pen.line(g, [[Z.xc, Z.yc + 6], [Z.xc, ys]], 'rgba(120,60,140,.45)', 1.3, [4, 4]); } if (hold) pen.chip(g, z, i === 1 ? Z.x0 + (Z.x1 - Z.x0) * .3 : (Z.x0 + Z.xc) / 2, ys, px, {c: i ? VC : c}); });
    note(g, m, B, K);
  };
  /* 바꿔 보기: 처음 줄과 내 줄 */
  const fgeo = m => { const B = stage(m), {small} = m, y1 = B.y + B.h * .24, y2 = B.y + B.h * (small ? .58 : .6), x1 = B.x + B.w - (small ? 30 : 58), rp = small ? 7 : 12, lo = small ? 4 : 10, hi = small ? 26 : 62; const kn = F => y2 + rp + mix(lo, hi, (F - 4) / 60) + (small ? 2.5 : 4.2) * sqrt(F) + (small ? 12 : 17); return {B, y1, y2, kn, x: x1 + rp, Y: F => y2 + rp + mix(lo, hi, (F - 4) / 60), N: y => 4 + 60 * (y - y2 - rp - lo) / (hi - lo), lo, hi, rp}; };
  const freeK = 30;
  const mine = (g, w, h, m) => {
    const Z = fgeo(m), {B} = Z, {small, s} = m, px = PX(m), E = m.mem, q = E.q ?? 1, F = s.F, mu = s.mu, vv = M.v(F, mu), H = B.h * .15; sheet(g, B, small);
    { lane(g, m, B, Z.y1, {F: m.b.F, mu: m.b.mu, H, tau: min(E.tau || 0, A0 + 5.2 / M.v(m.b.F, m.b.mu)), q}); tag(g, m, B, Z.y1 + (small ? 16 : 30), `처음 줄: ${num(m.b.F)} N, ${num(m.b.mu)} g/m`, C.soft); }
    const d = thick(m, mu); lane(g, m, B, Z.y2, {F, mu, H, tau: min((E.x || 0) / vv + min(E.tau || 0, A0), A0 + 5.2 / vv), q, end: 0}); pulley(g, m, B.x + B.w - (small ? 30 : 58), Z.y2 - d / 2, F, d, Z.Y(F) - Z.y2 - Z.rp + d / 2);
    tag(g, m, B, Z.y2 + (small ? 18 : 34), `내 줄: ${num(F)} N, ${num(mu)} g/m`, INT); if (!small) T(g, '추를 아래로 끌면 더 세게 당겨요', B.x + B.w - 120, Z.y2 + 34, 14, C.soft, {al: 'right', w: 500});
    pen.knob(g, Z.x, Z.kn(F), FC, 'y', m.hot === 'F' || m.hold === 'F', small ? 10 : 13); note(g, m, B, freeK, 'left');
  };
  /* 12 m 줄에서 걸린 시간 */
  const clock = (g, w, h, m) => {
    const B = stage(m), {small, t, ui} = m, px = small ? 14 : 18, on = ui.clock === 2, K = 20, T0 = 6.6, u = t % T0, end = .2, tau = still ? (on ? end + A0 : .08) : on ? u / K : (u / K) % .165, q = still ? 1 : on ? min(1, (T0 - u) / .35) : clamp((.165 - tau) / .014, 0, 1), y0 = B.y + B.h * .5;
    sheet(g, B, small); const Z = lane(g, m, B, y0, {F: 18, mu: 5, H: B.h * .17, tau, q, L: 12}), ys = y0 + B.h * .17 + (small ? 15 : 24); pen.span(g, Z.x0, ys, Z.x1, ys, C.soft, 2, small ? 5 : 8); pen.chip(g, '12 m', (Z.x0 + Z.x1) / 2, ys, px, {c: C.ink}); pen.chip(g, '5 g/m', B.x + B.w * .3, B.y + (small ? 18 : 34), px, {c: MC}); pen.chip(g, '18 N', B.x + B.w * .7, B.y + (small ? 18 : 34), px, {c: FC});
    T(g, on ? `${tau - A0 < end ? '마루가 가는 시간' : '끝까지 가는 데'} ${num(clamp(tau - A0, 0, end), 2)}초` : '마루가 끝까지 가는 시간은?', B.x + B.w / 2, B.y + B.h - (small ? 34 : 60), small ? 16 : 24, VC); note(g, m, B, on ? K : 0);
  };
  /* 천장에 매달린 밧줄 */
  const hang = (g, w, h, m) => {
    const B = stage(m), {small, t, ui} = m, px = PX(m), on = ui.hang === 2, L = 4.9, yt = B.y + (small ? 18 : 34), yb = B.y + B.h - (small ? 30 : 56), K = (yb - yt) / L, cx = B.x + B.w * (small ? .36 : .4), yh = .4, t0 = M.hang.time(yh), Tt = M.hang.time(L) - t0, KS = 3, T0 = on ? 6.6 : 2.4, u = t % T0, s = still ? (on ? .9 : .3) : min(u / KS, Tt + .13), W = .075, H = (small ? 26 : 46) * (still ? 1 : min(1, (T0 - u) / .35)), gs = q => exp(-((q / W) ** 2)), f = y => { const q = M.hang.time(max(y, yh)) - t0; return H * (yh / max(yh, y)) ** .25 * (gs(s - .2 - q) - gs(s - .2 - 2 * Tt + q)); };
    sheet(g, B, small); inside(g, B, small, () => { pen.box(g, B.x, B.y, B.w, yt - B.y, 0, '#c8ccd6'); pen.line(g, [[B.x, yt], [B.x + B.w, yt]], '#8b98a6', 3); });
    const d = small ? 6 : 11, P = curve(0, L, y => f(y), .03).map(([y, x]) => [cx + x, yb - K * y]); pen.line(g, P, HEMP[0], d + 1.4); pen.line(g, P, HEMP[1], d - .6); g.beginPath(); for (let y = .08; y < L; y += d * 1.3 / K) { const x = cx + f(y), Y = yb - K * y; g.moveTo(x - d * .32, Y + d * .24); g.lineTo(x + d * .32, Y - d * .24); } g.strokeStyle = HEMP[2]; g.lineWidth = max(1, d * .2); g.stroke(); hand(g, cx + f(0), yb - K * yh, small ? 7 : 12);
    const xr = cx + (small ? 52 : 96);
    if (!on) { const Y = yt + (small ? 6 : 12), HH = (yb - yt) * .68; pen.box(g, cx - (small ? 44 : 80), Y, small ? 88 : 160, HH, 8, '#c9d3e2'); pen.box(g, cx - (small ? 41 : 77), Y + 3, small ? 82 : 154, HH - 6, 6, '#dfe6f0'); T(g, '?', cx, Y + HH / 2, small ? 40 : 72, '#7f8da3'); pen.chip(g, '무거운 밧줄', B.x + B.w * .76, yt + (small ? 40 : 90), px, {c: MC, W: w}); }
    else { const n = [0, .2, .4, .6, .8, 1].filter(q => q <= s - .2 + 1e-9); for (const q of n) { const Y = yb - K * M.hang.at(t0 + q); pen.dot(g, cx - (small ? 46 : 84), Y, small ? 4 : 6, VC); } T(g, '0.2초마다', cx - (small ? 54 : 98), yb - K * 2.2, px, VC, {al: 'right'});
      for (const y of [.8, 2.3, 3.9]) { const Y = yb - K * y, l = K * y * .25; force(g, xr, Y, xr, Y - max(8, l), FC, small ? 5 : 9); } T(g, '당기는 힘은', xr + (small ? 14 : 28), yb - K * 2.75, px, FC, {al: 'left'}); T(g, '위로 갈수록 커요', xr + (small ? 14 : 28), yb - K * 2.75 + px * 1.45, px, FC, {al: 'left'}); }
    T(g, small ? '폭은 크게, 3배 느리게' : '흔들린 폭은 크게, 움직임은 3배 느리게 그렸어요', B.x + B.w - (small ? 8 : 16), B.y + B.h - (small ? 10 : 18), 13, C.soft, {al: 'right', w: 500});
  };
  const VV = s => M.v(s.F, s.mu), KA = s => M.acc(s.F, s.mu, 1);
  const speed = {
    k: '속력', nick: '줄 위의 속력',
    s: {F: 16, mu: 10}, b: {F: 16, mu: 10}, act: 'F', cols: '1.05fr 1.2fr 1.1fr',
    n: {
      F: {i: 1, at: [0, 0], n: '당기는 힘 F', u: 'N', min: 4, max: 64, step: 4, c: FC},
      mu: {i: 1, at: [0, 1], n: '1 m의 질량 μ', u: 'g/m', min: 5, max: 40, step: 5, c: MC},
      a: {at: [1, .5], n: '굽은 곳의 가속도', u: 'm/s²', c: AC, f: KA, lo: () => 0, e: s => `${tint(FC, num(s.F) + ' N')} × 1/m ÷ ${tint(MC, trim(s.mu / 1000, 3) + ' kg/m')}`},
      v: {at: [2, .5], n: '파동의 속력 v', u: 'm/s', d: 1, fmt: x => trim(x, 1), c: VC, f: VV, lo: () => 0, e: s => `√(${tint(AC, num(KA(s)))} ÷ 1)`},
    },
    l: [['F', 'a', '굽은 만큼 당겨요'], ['mu', 'a', '무거우면 굼떠요'], ['a', 'v', '모양을 지키는 빠르기']],
    enter(m) { Object.assign(m.mem, {off: 0, tau: still ? .08 : 0, x: still ? 2.6 : 0, q: 1, end: 0}); },
    tick(m, e) {
      const E = m.mem; if (m.ui.match) E.off = (E.off || 0) + e * vTry(m.t) / 60; if (!m.ui.free || !e) return;
      E.tau += e / freeK; if (E.tau > A0) E.x = min(5.2, E.x + VV(m.s) * e / freeK); const b = M.v(m.b.F, m.b.mu); if (E.x >= 5.2 && E.tau > A0 + 5.2 / b) E.end += e; else E.end = 0;
      E.q = E.end > 1.2 ? clamp(1 - (E.end - 1.2) / .35, 0, 1) : 1; if (E.end > 1.6) Object.assign(E, {tau: 0, x: 0, end: 0, q: 1});
    },
    steps: [
      {
        k: '예상', h: '줄을 더 높이 흔들면<br>파동도 더 빨리 갈까요?', p: '똑같은 두 줄을 같은 시간 동안 한 번씩 흔들어요. 위는 2배 높이, 아래는 낮게 흔들었어요. 판자 뒤에서 어느 쪽이 먼저 나올까요?',
        show: [], fix: 1, ui: {two: 1}, ask: ['높게 흔든 쪽', '낮게 흔든 쪽', '둘이 함께'],
        a: {h: '높이가 달라도<br>나란히 가요', show: [], ui: {two: 2}, p: ['높게 흔들면 줄이 더 크게 움직일 뿐이에요. 앞으로 가는 빠르기는 같아요. 그럼 무엇이 빠르기를 정할까요?', '낮은 쪽이 덜 움직이지만 앞으로 가는 빠르기는 같아요. 그럼 무엇이 빠르기를 정할까요?', '맞아요. 손은 모양만 정해요. 앞으로 가는 빠르기는 줄이 정해요. 줄의 무엇이 정할까요?']},
        go: '줄을 들여다봐요',
      },
      {
        k: '조각', h: '줄 조각은 굽어 있을 때만<br>위아래로 당겨져요', p: '이웃한 줄이 조각의 양 끝을 같은 크기로 당겨요. 곧은 줄이면 기울어 있어도 두 힘이 지워져요. 굽어 있으면 두 힘의 방향이 달라서 굽은 안쪽으로 힘이 남아요.',
        show: [], fix: 1, ui: {zoom: 1},
      },
      {
        k: '가속도', h: '마루는 아래로, 그 앞은 위로<br>당겨져서 펄스가 나아가요', p: '많이 굽은 곳일수록 세게 당겨져요. 1 m 나아갈 때 기울기가 1만큼 바뀌는 곳이라면 가속도는 F ÷ μ예요. 16 N으로 당긴 10 g/m 줄이면 1600 m/s²이에요.',
        show: ['F', 'mu', 'a'], lit: ['F', 'mu', 'a'], fix: 1, ui: {push: 1},
      },
      {
        k: '딱 맞기', h: '모양을 지키며 갈 수 있는<br>빠르기는 하나뿐이에요', p: '빨리 가려면 줄을 더 급하게 꺾어야 해서 μv²만큼 힘이 필요해요. 줄이 주는 힘은 F만큼이에요. 둘 다 굽은 정도에 비례하니 어디서나 <b>F = μv²</b>이면 돼요.',
        show: ['F', 'mu', 'a', 'v'], lit: ['a', 'v'], fix: 1, ui: {match: 1},
      },
      {
        k: '모양', h: '그래서 어떤 모양이든<br>그대로 옮겨 가요', p: '굽은 정도가 식에서 지워졌으니 빠르기는 모양과 상관없어요. 처음 모양이 f(x)라면 t초 뒤에는 <b>y = f(x − vt)</b>예요. 잃는 에너지가 없고 기울기가 작은 줄로 봤어요.',
        show: ['F', 'mu', 'a', 'v'], lit: ['v'], fix: 1, ui: {shapes: 1},
      },
      {
        k: '견주기', h: '4배로 당기면 2배 빠르고<br>4배로 무거우면 절반이에요', p: '같은 시간 동안 마루가 간 거리를 재요. 속력은 √(F/μ)라서 힘이나 질량이 4배가 되면 2배로만 바뀌어요. 추의 넓이는 당기는 힘에 맞추었어요.',
        show: ['F', 'mu', 'a', 'v'], lit: ['F', 'mu', 'v'], fix: 1, ui: {race: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `내 줄의 파동은<br>1초에 ${trim(VV(s), 1)} m를 가요`, p: '추를 끌거나 아래 막대로 줄의 굵기를 바꿔 보세요. 위의 줄은 처음 값 그대로예요. <b>v = √(F/μ)</b>',
        s: {F: 36, mu: 10}, b: {F: 16, mu: 10}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '파동이 1초에 60 m를<br>가게 해 보세요', p: '10 g/m인 줄이에요. 추를 끌거나 막대를 움직여 당기는 힘을 정하세요.',
            s: {F: 16, mu: 10}, b: {F: 16, mu: 10}, act: 'F', show: ['F', 'mu'], fix: ['mu'], ui: {free: 1}, btn: '이 힘이에요', ok: ({s}) => s.F === 36,
            yes: '맞았어요. 36 N이에요', yp: 'F = μv² = 0.010 × 60² = 36 N이에요. 16 N일 때보다 1.5배 빨라지려면 힘은 1.5² = 2.25배가 되어야 해요.',
            no: ({s}) => `이 힘이면 ${trim(VV(s), 1)} m/s예요. ${s.F < 36 ? '더 세게' : '더 약하게'} 당겨야 해요.`,
          },
          {
            h: '12 m 줄의 끝까지 가는 데<br>얼마나 걸릴까요?', p: '1 m의 질량이 5 g인 줄을 18 N으로 당겼어요.',
            show: [], lit: [], keep: 1, fix: 1, s: {F: 16, mu: 10}, b: {F: 16, mu: 10}, ui: {clock: 1}, after: {clock: 2}, then: m => { m.t = 0; }, ask: ['약 0.003초', '0.2초', '약 6초'], ok: 1,
            yes: '맞았어요. 0.2초예요', yp: 'v = √(18 ÷ 0.005) = √(3600) = 60 m/s예요. 12 ÷ 60 = 0.2초가 걸려요.',
            why: ['F ÷ μ = 3600을 속력으로 썼어요. 이 값은 속력의 제곱이에요.', '', '5 g을 그대로 5로 넣었어요. N은 kg으로 센 힘이에요.'],
          },
          {
            h: '매달린 밧줄의 아래를 흔들면<br>펄스는 올라가며 어떻게 될까요?', p: '위쪽 끝은 천장에 묶였고 아래에는 아무것도 매달지 않았어요. 밧줄은 어디나 굵기가 같아요.',
            show: [], lit: [], keep: 1, fix: 1, s: {F: 16, mu: 10}, b: {F: 16, mu: 10}, ui: {hang: 1}, after: {hang: 2}, then: m => { m.t = 0; }, ask: ['점점 느려진다', '같은 빠르기로 간다', '점점 빨라진다'], ok: 2,
            yes: '맞았어요. 점점 빨라져요', yp: '높이 y인 곳은 그 아래에 매달린 줄의 무게 μgy를 버텨요. v = √(μgy ÷ μ) = √(gy)라서 줄의 굵기와 상관없이 위로 갈수록 빨라요.',
            why: ['던져 올린 공과 달라요. 그곳의 줄이 얼마나 세게 당겨지는지 생각해 보세요.', '굵기는 같지만 당기는 힘도 어디나 같을까요?', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.free) return []; const Z = fgeo(m), {F} = m.s; return [{id: 'F', x: Z.x, y: Z.kn(F), r: m.small ? 22 : 30}]; },
    pull(m, id, x, y) { const Z = fgeo(m); let F = 4; for (let q = 8; q <= 64; q += 4) if (abs(Z.kn(q) - y) < abs(Z.kn(F) - y)) F = q; m.mem.own = 1; m.set({F}, 'F'); },
    draw(g, w, h, m) { room(g, w, h); const {ui} = m; if (ui.two) two(g, w, h, m); else if (ui.zoom) zoom(g, w, h, m); else if (ui.push) push(g, w, h, m); else if (ui.match) match(g, w, h, m); else if (ui.shapes) shapes(g, w, h, m); else if (ui.race) race(g, w, h, m); else if (ui.clock) clock(g, w, h, m); else if (ui.hang) hang(g, w, h, m); else mine(g, w, h, m); },
  };

  /* ══ 2. 이음매 ══ */
  const FA = .01, FB = .022, F0 = 16, vs = mu => M.v(F0, mu);                // 펄스의 앞이 가파르고 뒤가 완만하다(초). 두 줄을 당기는 힘은 16 N
  const ramp = (x, a, b) => ease((x - a) / (b - a));
  const knot = (g, x, y, r) => { pen.dot(g, x, y, r + 1.5, '#fff'); pen.dot(g, x, y, r, '#2e3947'); };
  /* 이음매가 있는 줄. s 는 펄스의 맨 앞이 이음매에 닿은 뒤의 시간, k 는 1 m 의 길이(px) */
  const joined = (g, m, B, xj, y0, k, s, o) => {
    const p = vs(o.a), q = vs(o.b), H = o.H * (o.q ?? 1), rr = o.rr ?? M.r(p, q), tt = o.tt ?? M.t(p, q), y = X => y0 - H * M.joint((X - xj) / k, s, p, q, FA, FB, rr, tt).y, x0 = o.x0 ?? B.x - 4, L = curve(x0, xj, y, 2), Z = curve(xj + .01, B.x + B.w + 4, y, 2), z = ramp(s, FA * .6, FA + FB), d1 = thick(m, o.a), d2 = thick(m, o.b);
    const wash = (P, c, a) => { if (a < .02) return; g.save(); g.globalAlpha *= a; pen.area(g, [[P[0][0], y0], ...P, [P[P.length - 1][0], y0]], c); g.restore(); };
    pen.line(g, [[x0, y0], [B.x + B.w, y0]], '#d4d9e2', 1.2, [5, 5]); wash(L, 'rgba(217,100,12,.24)', 1 - z); wash(L, 'rgba(160,58,148,.26)', z); rope(g, L, d1, HEMP); if (!o.solo) { wash(Z, 'rgba(35,96,196,.2)', 1); rope(g, Z, d2, SLATE); knot(g, xj, y(xj), max(d1, d2) * .62 + (m.small ? 1 : 2)); }
    return {p, q, rr, tt, y, back: xj - k * p * (s - FA), on: xj + k * q * (s - FA), H};
  };
  /* 되풀이하는 시각: 왼쪽에서 와서 지나간 뒤 s1 에서 머문다. [시각, 높이의 배] */
  const pass = (m, K, s0, s1, rest) => { const T0 = (s0 + s1) * K + rest, u = m.t % T0; return still ? [s1, 1] : [min(-s0 + u / K, s1), min(1, u / .25, (T0 - u) / .35)]; };
  const names = (g, m, B, xj, y, a, b) => { const px = PX(m), {small} = m; T(g, small ? `${num(a)} g/m` : `${a <= b ? '가는' : '굵은'} 줄 ${num(a)} g/m`, (B.x + xj) / 2, y, px, MC); T(g, small ? `${num(b)} g/m` : `${b < a ? '가는' : '굵은'} 줄 ${num(b)} g/m`, (B.x + B.w + xj) / 2, y, px, M2); };
  const meet = (g, w, h, m) => {
    const B = stage(m), {small, ui} = m, px = PX(m), on = ui.meet === 2, xj = B.x + B.w * .52, y0 = B.y + B.h * .52, k = B.w / 6.2, [s, q] = on ? pass(m, 25, .085, .062, 2.4) : pass(m, 25, .085, -.001, .9); let Z;
    sheet(g, B, small); inside(g, B, small, () => { Z = joined(g, m, B, xj, y0, k, s, {a: 10, b: 40, H: B.h * .3, q}); }); names(g, m, B, xj, B.y + B.h - (small ? 34 : 62), 10, 40); note(g, m, B, 25);
    if (!on) { if (s > -.03) T(g, '?', xj - k * 1.4, y0 + (small ? 34 : 66), small ? 30 : 52, '#9aa6b8'); }
    else if (s > .045) { pen.chip(g, '뒤집혀 돌아와요', max(Z.back, B.x + (small ? 62 : 90)), y0 - (small ? 20 : 36), px, {c: RE, W: w}); pen.chip(g, '넘어가요', Z.on, y0 - Z.H * Z.tt - (small ? 18 : 30), px, {c: TR, W: w}); }
  };
  /* 이음매를 크게 본다: 돌아온 펄스가 없을 때와 있을 때의 기울기 */
  const join = (g, w, h, m) => {
    const B = stage(m), {small, t} = m, px = PX(m), K = 55, D = .088, TT = D * K, u = still ? TT + .037 * K : t % (2 * TT), mode = u >= TT ? 1 : 0, z = u % TT, s = z / K - .03, q = still ? 1 : min(1, z / .25, (TT - z) / .3), xj = B.x + B.w * .5, y0 = B.y + B.h * .68, k = B.w / 2.3, H = B.h * .34, o = mode ? {} : {rr: 0, tt: 1}; let Z;
    sheet(g, B, small); inside(g, B, small, () => { g.fillStyle = 'rgba(80,100,130,.06)'; g.fillRect(xj, B.y, B.w / 2, B.h); Z = joined(g, m, B, xj, y0, k, s, {a: 10, b: 40, H, q, ...o}); });
    const sl = M.joint(0, s, Z.p, Z.q, FA, FB, Z.rr, Z.tt).yx * Z.H / k, sr = M.joint(1e-9, s, Z.p, Z.q, FA, FB, Z.rr, Z.tt).yx * Z.H / k, yj = Z.y(xj), bad = abs(sl - sr) > .04, c = bad ? BAD : OK, l = small ? 42 : 84, live = s > .0015 && s < FA + FB - .001;
    if (live) for (const [v, d] of [[sl, -1], [sr, 1]]) { const n = l / hypot(1, v); pen.line(g, [[xj, yj], [xj + d * n, yj - d * n * v]], '#fff', small ? 7 : 11); pen.line(g, [[xj, yj], [xj + d * n, yj - d * n * v]], c, small ? 3.6 : 6); } if (live) knot(g, xj, yj, small ? 5 : 8);
    pen.chip(g, mode ? '돌아온 펄스가 있으면' : '돌아온 펄스가 없다면', B.x + (small ? 8 : 18), B.y + (small ? 17 : 32), px, {al: 'left', c: mode ? RE : C.ink}); pen.chip(g, live && bad ? '기울기가 꺾여요' : mode ? '매끈하게 이어져요' : '이음매를 봐요', B.x + B.w - (small ? 8 : 18), B.y + (small ? 17 : 32), px, {al: 'right', c: live && bad ? BAD : mode ? OK : C.soft});
    names(g, m, B, xj, B.y + B.h - (small ? 30 : 50), 10, 40); note(g, m, B, K);
  };
  /* 두 조건을 함께 지키는 높이 찾기 */
  const fit = (g, w, h, m) => {
    const [B, Q] = cut(m, 1.12, 1), {small, t} = m, px = PX(m), r = still ? -1 / 3 : key(t, [[0, 0], [1, 0], [3, -.66], [4.6, -1 / 3], [9, -1 / 3], [10, 0]]), good = abs(r + 1 / 3) < .006, a = 1 + r, b = .5 * (1 - r);
    sheet(g, B, small); const gx = B.x + (small ? 26 : 62), gw = B.w - (small ? 36 : 92), gy = B.y + B.h - (small ? 38 : 72), gh = B.h - (small ? 70 : 138), X = v => gx + (v + 1) / 2 * gw, Y = v => gy - v / 2 * gh;
    pen.line(g, [[gx, gy], [gx + gw, gy]], '#98a3b2', 1.6); pen.line(g, [[X(0), gy], [X(0), gy - gh]], '#d4d9e2', 1.3); for (const v of [-1, 0, 1]) T(g, sg(v), X(v), gy + (small ? 11 : 17), 13, C.soft, {w: 500}); for (const v of [1, 2]) { pen.line(g, [[gx, Y(v)], [gx + gw, Y(v)]], '#eceff4', 1.2); T(g, String(v), gx - (small ? 9 : 14), Y(v), 13, C.soft, {w: 500}); }
    T(g, small ? '돌아온 높이' : '돌아온 높이 (들어온 높이 = 1)', gx + gw / 2, B.y + B.h - (small ? 11 : 24), px, RE); T(g, '넘어간 높이', B.x + (small ? 8 : 18), B.y + (small ? 13 : 26), px, TR, {al: 'left'});
    pen.line(g, [[X(-1), Y(0)], [X(1), Y(2)]], MC, small ? 2.6 : 4); pen.line(g, [[X(-1), Y(1)], [X(1), Y(0)]], M2, small ? 2.6 : 4);
    pen.chip(g, small ? '높이' : '높이가 같다', X(small ? .36 : .42), Y(small ? 1.8 : 1.8), px, {al: small ? 'center' : 'right', c: MC}); pen.chip(g, small ? '기울기' : '기울기가 같다', X(small ? .5 : .52), Y(small ? .62 : .55), px, {c: M2});
    if (!good) pen.line(g, [[X(r), Y(a)], [X(r), Y(b)]], BAD, small ? 3 : 5); for (const v of [a, b]) pen.dot(g, X(r), Y(v), small ? 5 : 8, good ? OK : BAD); if (good) pen.chip(g, small ? '−1/3, 2/3' : '−1/3과 2/3', X(-1 / 3) - (small ? 2 : 8), Y(small ? 1.22 : 1.1), px, {c: OK});
    sheet(g, Q, small); const xj = Q.x + Q.w * .5, y0 = Q.y + Q.h * .66, k = Q.w / 1.15, H = Q.h * .5, s = FA * .5; let Z; inside(g, Q, small, () => { g.fillStyle = 'rgba(80,100,130,.06)'; g.fillRect(xj, Q.y, Q.w, Q.h); Z = joined(g, m, Q, xj, y0, k, s, {a: 10, b: 40, H, rr: r, tt: a}); });
    const sl = M.joint(0, s, Z.p, Z.q, FA, FB, r, a).yx * H / k, sr = M.joint(1e-9, s, Z.p, Z.q, FA, FB, r, a).yx * H / k, yj = Z.y(xj), l = small ? 34 : 70; for (const [v, d] of [[sl, -1], [sr, 1]]) { const n = l / hypot(1, v); pen.line(g, [[xj, yj], [xj + d * n, yj - d * n * v]], '#fff', small ? 7 : 11); pen.line(g, [[xj, yj], [xj + d * n, yj - d * n * v]], good ? OK : BAD, small ? 3.6 : 6); } knot(g, xj, yj, small ? 5 : 8);
    pen.chip(g, good ? '매끈해요' : r > -1 / 3 ? '꺾여요' : '반대로 꺾여요', Q.x + Q.w / 2, Q.y + (small ? 16 : 30), px, {c: good ? OK : BAD}); T(g, small ? '이음매의 한 순간' : '펄스가 이음매에 막 닿은 한 순간', Q.x + Q.w / 2, Q.y + Q.h - (small ? 11 : 24), small ? 13 : 15, C.soft, {w: 500});
  };
  /* 가는 줄에서 굵은 줄로, 굵은 줄에서 가는 줄로 */
  const both = (g, w, h, m) => {
    const B = stage(m), {small} = m, px = PX(m), gap = small ? 6 : 14, H = (B.h - gap) / 2, [s, q] = pass(m, 25, .08, .064, 2.8);
    [[10, 40], [40, 10]].forEach(([a, b], i) => {
      const Q = {x: B.x, y: B.y + i * (H + gap), w: B.w, h: H}, xj = Q.x + Q.w * .5, y0 = Q.y + H * (i ? .63 : .56), k = Q.w / 6; let Z; sheet(g, Q, small); inside(g, Q, small, () => { Z = joined(g, m, Q, xj, y0, k, s, {a, b, H: H * (i ? .36 : .38), q}); });
      const yb = Q.y + H - (small ? 11 : 22); T(g, `${i ? '굵은' : '가는'} 줄`, Q.x + (small ? 8 : 18), yb, px, MC, {al: 'left'}); if (i) T(g, '가는 줄', xj + (small ? 10 : 24), yb, px, M2, {al: 'left'}); else T(g, '굵은 줄', Q.x + Q.w - (small ? 8 : 18), Q.y + (small ? 12 : 24), px, M2, {al: 'right'});
      if (s > .05) { pen.chip(g, i ? '그대로 돌아와요' : '뒤집혀 돌아와요', Z.back, i ? y0 - Z.H * abs(Z.rr) - (small ? 15 : 26) : y0 - (small ? 15 : 28), px, {c: RE, W: w}); pen.chip(g, i ? '높이 4/3, 폭 2배' : '높이 2/3, 폭 절반', i ? Z.on - (small ? 20 : 30) : Z.on, y0 + (small ? 16 : 30), px, {c: TR, W: w}); }
      if (!i) note(g, m, Q, 25);
    });
  };
  /* 에너지를 나누어 센다. mode 0 설명, 1 닿기 전까지만, 2 펄스는 지나가지만 막대는 가림, 3 답 */
  const share = (g, w, h, m, a, b, mode) => {
    const B = stage(m), {small} = m, px = PX(m), stop = mode === 1, [s, q] = stop ? pass(m, 25, .085, -.001, .9) : pass(m, 25, .085, .07, 3), xj = B.x + B.w * .5, y0 = B.y + B.h * (small ? .38 : .36), k = B.w / 6.4; let Z;
    sheet(g, B, small); inside(g, B, small, () => { Z = joined(g, m, B, xj, y0, k, s, {a, b, H: B.h * (a > b || small ? .2 : .25), q}); }); const yl = y0 + (small ? 41 : 78); names(g, m, B, xj, yl, a, b);
    const f = M.passed(s, FA, FB), Re = M.R(Z.p, Z.q), x0 = B.x + B.w * .06, W = B.w * .88, y = B.y + B.h * (small ? .71 : .67), hh = small ? 24 : 46, S = [[1 - f, IN, '들어온'], [f * Re, RE, '돌아온'], [f * (1 - Re), TR, '넘어간']]; T(g, '펄스의 에너지', x0, y - (small ? 10 : 18), px, C.ink, {al: 'left'});
    pen.box(g, x0 - 2, y - 2, W + 4, hh + 4, 5, '#dfe5ec'); if (mode === 2) { T(g, '?', x0 + W / 2, y + hh / 2, small ? 22 : 34, C.soft); note(g, m, B, 25); return; }
    let x = x0; const done = f > .999; S.forEach(([v, c, n], i) => { const ww = W * v; if (ww < .5) return; g.fillStyle = c; g.fillRect(x, y, ww, hh); const z = `${n} ${num(v * 100)}%`, wd = pen.wide(g, z, px); if (ww > wd + 10) T(g, z, x + ww / 2, y + hh / 2, px, '#fff'); else if (done && i === 1) T(g, z, x0, y + hh + (small ? 13 : 24), px, RE, {al: 'left'}); x += ww; }); note(g, m, B, 25);
  };
  /* 벽에 묶은 끝과 막대를 타고 미끄러지는 고리 */
  const ends = (g, w, h, m) => {
    const B = stage(m), {small} = m, px = PX(m), gap = small ? 6 : 14, H = (B.h - gap) / 2, [s, q] = pass(m, 30, .085, .062, 2.4);
    [-1, 1].forEach((r, i) => {
      const Q = {x: B.x, y: B.y + i * (H + gap), w: B.w, h: H}, xj = Q.x + Q.w * .67, y0 = Q.y + H * (i ? .76 : .56), k = Q.w / 4.6, d = thick(m, 10); let Z; sheet(g, Q, small); inside(g, Q, small, () => {
        if (!i) { g.fillStyle = '#c98a6b'; g.fillRect(xj, Q.y, small ? 20 : 38, H); g.beginPath(); const u = small ? 9 : 16; for (let j = 0; j * u < H; j++) { g.moveTo(xj, Q.y + j * u); g.lineTo(xj + (small ? 20 : 38), Q.y + j * u); g.moveTo(xj + (j % 2 ? .3 : .7) * (small ? 20 : 38), Q.y + j * u); g.lineTo(xj + (j % 2 ? .3 : .7) * (small ? 20 : 38), Q.y + (j + 1) * u); } g.strokeStyle = '#f0d9cc'; g.lineWidth = 1.3; g.stroke(); }
        else { pen.line(g, [[xj, Q.y + 4], [xj, Q.y + H - 4]], '#8b98a6', small ? 4 : 7); pen.line(g, [[xj - 1, Q.y + 4], [xj - 1, Q.y + H - 4]], '#d5dce4', small ? 1.2 : 2); }
        Z = joined(g, m, {x: Q.x, w: xj - Q.x - 4}, xj, y0, k, s, {a: 10, b: 10, rr: r, tt: 1 + r, H: H * .36, q, solo: 1}); const yj = Z.y(xj); if (i) { g.beginPath(); g.ellipse(xj, yj, small ? 7 : 12, small ? 4 : 6.5, 0, 0, 7); g.strokeStyle = '#b8862b'; g.lineWidth = small ? 2.6 : 4.4; g.stroke(); } else knot(g, xj, yj, d * .8);
      });
      const X = Q.x + Q.w - (small ? 8 : 18), yt = Q.y + H * .42; T(g, i ? '고리' : '벽', X, yt - px * .7, px, C.ink, {al: 'right'}); T(g, i ? (small ? '아주 가벼운 줄' : '아주 가벼운 줄과 같아요') : small ? '아주 무거운 줄' : '아주 무거운 줄과 같아요', X, yt + px * .7, px, C.soft, {al: 'right', w: 500});
      if (s > .05) pen.chip(g, i ? '그대로 1배' : '뒤집혀 −1배', Z.back, i ? y0 - Z.H - (small ? 14 : 24) : y0 - (small ? 15 : 28), px, {c: RE, W: w}); if (i && s > .004 && s < FA + .012) T(g, '두 배까지', xj - (small ? 44 : 84), Q.y + (small ? 12 : 24), px, INT); if (i) note(g, m, Q, 30, 'left');
    });
  };
  /* 바꿔 보기 */
  const sgeo = m => { const B = stage(m), {small} = m, x0 = B.x + B.w * (small ? .07 : .09), x1 = B.x + B.w * (small ? .93 : .91); return {B, x0, x1, y: B.y + B.h * (small ? .8 : .8), d: small ? 15 : 24, X: v => mix(x0, x1, (v - 5) / 115), N: x => 5 + 115 * (x - x0) / (x1 - x0)}; };
  const freeJ = (g, w, h, m) => {
    const G = sgeo(m), {B} = G, {small, s: S, ui} = m, px = PX(m), a = S.m1, b = S.m2, xj = B.x + B.w * .5, y0 = B.y + B.h * .37, k = B.w / 6.2, [s, q] = ui.hide ? pass(m, 25, .085, -.001, .9) : pass(m, 25, .085, .064, 2.6); let Z;
    sheet(g, B, small); inside(g, B, small, () => { Z = joined(g, m, B, xj, y0, k, s, {a, b, H: B.h * .2, q}); });
    if (!ui.hide && s > .05) { if (abs(Z.rr) > .03) pen.chip(g, `돌아온 ${sg(Z.rr)}배`, clamp(Z.back, B.x + 60, xj - 60), Z.rr < 0 ? y0 - (small ? 17 : 30) : y0 + (small ? 18 : 30), px, {c: RE, W: w}); pen.chip(g, `넘어간 ${sg(Z.tt)}배`, clamp(Z.on, xj + 60, B.x + B.w - 60), y0 + (small ? 18 : 30), px, {c: TR, W: w}); }
    pen.line(g, [[G.x0, G.y], [G.x1, G.y]], '#98a3b2', small ? 2 : 3); for (const v of [5, 40, 80, 120]) { pen.line(g, [[G.X(v), G.y - 4], [G.X(v), G.y + 4]], '#98a3b2', 1.6); }
    for (const [v, c, d, n, id] of [[a, MC, -1, '왼쪽', 'm1'], [b, M2, 1, '오른쪽', 'm2']]) { const X = G.X(v), Y = G.y + d * G.d, hi = v > 62; pen.line(g, [[X, G.y], [X, Y]], c, 2); pen.knob(g, X, Y, c, 'x', m.hot === id || m.hold === id, small ? 10 : 13); T(g, `${n} ${num(v)} g/m`, X + (hi ? -1 : 1) * (small ? 16 : 24), Y, px, c, {al: hi ? 'right' : 'left'}); }
    T(g, small ? `25배 느리게` : '높이는 크게, 움직임은 25배 느리게 그렸어요', B.x + B.w - (small ? 8 : 16), B.y + (small ? 11 : 18), 13, C.soft, {al: 'right', w: 500});
  };
  const V1 = s => vs(s.m1), V2 = s => vs(s.m2), rj = s => M.r(V1(s), V2(s)), tj = s => M.t(V1(s), V2(s)), Rj = s => rj(s) ** 2 * 100, vf = x => trim(x, 1);
  const seam = {
    k: '이음매', nick: '이음매',
    s: {m1: 10, m2: 40}, b: {m1: 10, m2: 40}, act: 'm2', cols: '1fr .95fr 1.15fr 1fr',
    n: {
      m1: {i: 1, at: [0, 0], n: '왼쪽 줄 μ₁', u: 'g/m', min: 5, max: 120, step: 5, c: MC, tag: () => ''},
      m2: {i: 1, at: [0, 1], n: '오른쪽 줄 μ₂', u: 'g/m', min: 5, max: 120, step: 5, c: M2, tag: () => ''},
      v1: {at: [1, 0], n: '왼쪽 속력 v₁', u: 'm/s', d: 1, fmt: vf, c: INT, f: V1, lo: () => 0, hi: () => 75, tag: () => '', e: s => `√(16 ÷ ${tint(MC, trim(s.m1 / 1000, 3))})`},
      v2: {at: [1, 1], n: '오른쪽 속력 v₂', u: 'm/s', d: 1, fmt: vf, c: OK, f: V2, lo: () => 0, hi: () => 75, tag: () => '', e: s => `√(16 ÷ ${tint(M2, trim(s.m2 / 1000, 3))})`},
      r: {at: [2, 0], n: '돌아온 높이 r', un: () => '배', d: 2, fmt: x => sg(x), c: RE, f: rj, lo: () => -1, hi: () => 1, tag: () => '', e: s => `(${tint(OK, vf(V2(s)))} − ${tint(INT, vf(V1(s)))}) ÷ ${vf(V1(s) + V2(s))}`},
      t: {at: [2, 1], n: '넘어간 높이 t', un: () => '배', d: 2, fmt: x => sg(x), c: TR, f: tj, lo: () => 0, hi: () => 2, tag: () => '', e: s => `2 × ${tint(OK, vf(V2(s)))} ÷ ${vf(V1(s) + V2(s))}`},
      R: {at: [3, .5], n: '돌아온 에너지', u: '%', d: 1, fmt: vf, c: C.red, f: Rj, lo: () => 0, hi: () => 50, tag: () => '', e: s => { const r = rj(s); return r < -.004 ? `(${tint(RE, sg(r))})²` : `${tint(RE, sg(abs(r)))}²`; }},
    },
    l: [['m1', 'v1', '무거우면 느려요'], ['m2', 'v2'], ['v1', 'r', '속력의 차'], ['v2', 'r'], ['v1', 't'], ['v2', 't'], ['r', 'R', '제곱해요']],
    steps: [
      {
        k: '예상', h: '굵은 줄을 이어 붙이면<br>펄스는 어떻게 될까요?', p: '가는 줄에 4배 무거운 줄을 이었어요. 둘 다 16 N으로 당겨져 있어요. 위로 볼록한 펄스가 이음매로 가요. 가는 줄에는 무엇이 돌아올까요?',
        show: [], fix: 1, ui: {meet: 1}, ask: ['아무것도 안 온다', '위로 볼록한 펄스', '뒤집힌 펄스'],
        a: {h: '일부는 넘어가고<br>일부는 뒤집혀 돌아와요', show: [], ui: {meet: 2}, p: ['모두 넘어가지는 않아요. 줄의 무게가 바뀌면 일부가 꼭 돌아와요. 얼마나 돌아오는지 셈해 볼까요?', '돌아오기는 하지만 아래로 뒤집혀요. 왜 그런지, 얼마나 돌아오는지 셈해 볼까요?', '맞아요. 아래로 뒤집혀 돌아와요. 이번에는 얼마나 돌아오는지까지 셈해 볼까요?']},
        go: '이음매를 봐요',
      },
      {
        k: '이어짐', h: '돌아온 펄스가 있어야<br>기울기까지 이어져요', p: '이음매에서 줄은 끊기지도 꺾이지도 않아요. 꺾이면 무게가 거의 없는 이음매가 끝없이 세게 튕겨 나가요. 굵은 줄에서는 펄스가 좁고 가팔라져서, 넘어간 펄스만으로는 기울기가 어긋나요.',
        show: ['m1', 'm2', 'v1', 'v2'], lit: ['v1', 'v2'], fix: 1, ui: {join: 1},
      },
      {
        k: '맞추기', h: '돌아온 높이가 −1/3일 때<br>딱 맞아떨어져요', p: '높이는 1 + r = t, 기울기는 (1 − r)/v₁ = t/v₂여야 해요. 두 조건을 그린 직선은 한 점에서만 만나요. 그래서 얼마나 돌아올지가 하나로 정해져요.',
        show: ['m1', 'm2', 'v1', 'v2', 'r', 't'], lit: ['r', 't'], fix: 1, ui: {fit: 1},
      },
      {
        k: '모양', h: '느려지는 쪽으로 가면<br>뒤집혀서 돌아와요', p: '빨라지는 쪽으로 가면 그대로 돌아와요. 어느 쪽이든 가파른 앞이 돌아갈 때도 앞장서니 <b>좌우가 바뀌어</b> 보여요. 넘어간 펄스는 이음매를 지나는 시간이 같아서 느린 줄에서 좁고 빠른 줄에서 넓어요.',
        show: ['m1', 'm2', 'v1', 'v2', 'r', 't'], lit: ['r', 't'], fix: 1, ui: {both: 1},
      },
      {
        k: '에너지', h: '11%가 돌아오고<br>89%가 넘어가요', p: '같은 줄에서 에너지는 높이의 제곱에 비례해요. 돌아온 몫은 (1/3)² = 1/9이에요. 넘어간 펄스는 높이가 2/3이지만 굵은 줄이라 2배로 세어 (2/3)² × 2 = 8/9예요. 더하면 꼭 1이에요.',
        show: ['m1', 'm2', 'v1', 'v2', 'r', 't', 'R'], lit: ['r', 't', 'R'], fix: 1, ui: {share: 1},
      },
      {
        k: '두 끝', h: '벽에서는 모두 뒤집히고<br>고리에서는 그대로 돌아와요', p: '벽은 끝없이 무거운 줄과 같아서 v₂ = 0이고 r = −1이에요. 가볍고 매끄러운 고리는 끝없이 가벼운 줄과 같아서 r = +1이에요. 고리는 들어온 펄스의 두 배까지 올라가요.',
        show: ['m1', 'm2', 'v1', 'v2', 'r', 't', 'R'], lit: ['r'], fix: 1, ui: {ends: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.m1 === s.m2 ? '두 줄이 같으면<br>아무것도 돌아오지 않아요' : `에너지의 ${vf(Rj(s))}%가<br>${s.m2 > s.m1 ? '뒤집혀' : '그대로'} 돌아와요`), p: '아래의 두 손잡이로 줄의 굵기를 바꿔 보세요. 유리에서 되돌아온 빛을 셈한 식과 똑같은 꼴이에요. <b>r = (v₂ − v₁)/(v₂ + v₁)</b>',
        s: {m1: 10, m2: 80}, b: {m1: 10, m2: 40}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '절반 높이로 뒤집혀 돌아올<br>오른쪽 줄을 찾아보세요', p: '왼쪽 줄은 10 g/m예요. 돌아온 높이가 들어온 높이의 −0.5배가 되게 하세요.',
            s: {m1: 10, m2: 30}, b: {m1: 10, m2: 30}, act: 'm2', show: ['m1', 'm2'], fix: ['m1'], ui: {free: 1, hide: 1}, btn: '이 줄이에요', after: {hide: 0}, then: m => { m.t = 0; }, ok: ({s}) => s.m2 === 90,
            yes: '맞았어요. 90 g/m예요', yp: '(v₂ − v₁)/(v₂ + v₁) = −1/2을 풀면 v₂ = v₁/3이에요. 속력이 1/3이 되려면 1 m의 질량은 3² = 9배예요.',
            no: ({s}) => (s.m2 <= 10 ? '이 줄이면 뒤집히지 않아요. 왼쪽보다 무거워야 해요.' : `이 줄이면 ${sg(rj(s))}배로 돌아와요. ${s.m2 < 90 ? '더 무거워야' : '더 가벼워야'} 해요.`),
          },
          {
            h: '16배 무거운 줄을 이으면<br>에너지는 몇 % 넘어갈까요?', p: '10 g/m인 줄에 160 g/m인 줄을 이었어요. 당기는 힘은 같아요.',
            show: [], lit: [], keep: 1, fix: 1, s: {m1: 10, m2: 40}, b: {m1: 10, m2: 40}, ui: {calc: 1}, after: {calc: 3}, then: m => { m.t = 0; }, ask: ['16%', '40%', '64%'], ok: 2,
            yes: '맞았어요. 64%예요', yp: '속력이 1/4이니 r = (1 − 4)/(1 + 4) = −0.6이에요. 돌아온 몫이 0.6² = 36%라서 넘어간 몫은 64%예요.',
            why: ['넘어간 높이 0.4를 제곱하기만 했어요. 굵은 줄은 같은 높이에도 에너지가 더 많아요.', '넘어간 높이를 에너지로 읽었어요. 먼저 돌아온 몫을 구해 보세요.', ''],
          },
          {
            h: '넘어간 펄스가 더 높아졌어요.<br>에너지도 늘었을까요?', p: '굵은 줄에서 가는 줄로 갔더니 높이가 4/3배가 되었어요. 처음 들어온 에너지와 견주어 보세요.',
            show: [], lit: [], keep: 1, fix: 1, s: {m1: 10, m2: 40}, b: {m1: 10, m2: 40}, ui: {more: 2}, after: {more: 3}, then: m => { m.t = 0; }, ask: ['처음보다 많다', '처음과 같다', '처음보다 적다'], ok: 2,
            yes: '맞았어요. 89%로 줄었어요', yp: '가는 줄은 가벼워서 같은 높이라면 에너지가 절반이에요. (4/3)² × 1/2 = 8/9이고 나머지 1/9은 굵은 줄로 돌아갔어요.',
            why: ['높이만 보면 그래요. 가는 줄은 1 m가 얼마나 가벼운지도 세어 보세요.', '돌아온 펄스도 에너지를 가져갔어요.', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.free) return []; const G = sgeo(m), r = m.small ? 20 : 28; return [...(m.ui.hide ? [] : [{id: 'm1', x: G.X(m.s.m1), y: G.y - G.d, r}]), {id: 'm2', x: G.X(m.s.m2), y: G.y + G.d, r}]; },
    pull(m, id, x) { const G = sgeo(m); m.mem.own = 1; m.set({[id]: clamp(round(G.N(x) / 5) * 5, 5, 120)}, id); },
    draw(g, w, h, m) { room(g, w, h); const {ui} = m; if (ui.meet) meet(g, w, h, m); else if (ui.join) join(g, w, h, m); else if (ui.fit) fit(g, w, h, m); else if (ui.both) both(g, w, h, m); else if (ui.share) share(g, w, h, m, 10, 40, 0); else if (ui.ends) ends(g, w, h, m); else if (ui.calc) share(g, w, h, m, 10, 160, ui.calc); else if (ui.more) share(g, w, h, m, 40, 10, ui.more); else freeJ(g, w, h, m); },
  };

  Flow.add('X41-01', {parts: [speed, seam]});
})();
