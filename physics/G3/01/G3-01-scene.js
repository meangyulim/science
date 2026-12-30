/* G3-01 거울이 만드는 상: ① 욕실 선반의 화장 거울(오목)과 고무 오리 ② 볼록 거울, 자동차 옆 거울, 편의점 거울.
   광선 그림은 세로를 가로보다 2배쯤 크게 그린다. 계산은 G3-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G3_01;
  const {min, max, abs, round, PI, sin, cos, tan, asin, hypot} = Math;
  const OBJ = C.orange, OBJT = C.orangeT, CURVE = '#7b5a2e', FOC = '#2d6fb8', IMG = C.plum, SIZE = C.green, SEE = '#a87400';
  const RA = '#dd9a14', RB = '#3f7fd0', RC = '#cf5a86', HALF = 3, MH = 8.5, EYE = 100;
  const sg = P => (P.vex ? -1 : 1);
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,70,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash([]); g.stroke(); };
  const veil = (g, m, h, c = '252,253,254') => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 14, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 74, h);
  };
  /* 빛줄기: 앞에서부터 k 만큼, 그 위를 달리는 알갱이 */
  const ray = (g, P, m, c, o = {}) => {
    const w = o.w || (m.small ? 1.8 : 2.8), L = P.slice(1).map((p, i) => hypot(p[0] - P[i][0], p[1] - P[i][1])), all = L.reduce((a, b) => a + b, 0), end = all * (o.k ?? 1), Q = [P[0]];
    const spot = d => { for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const q = L[i] ? d / L[i] : 0; return [mix(P[i][0], P[i + 1][0], q), mix(P[i][1], P[i + 1][1], q)]; } d -= L[i]; } };
    let d = end;
    if (end <= 0) return;
    for (let i = 0; i < L.length && d > 0; i++) { Q.push(d >= L[i] ? P[i + 1] : [mix(P[i][0], P[i + 1][0], d / L[i]), mix(P[i][1], P[i + 1][1], d / L[i])]); d -= L[i]; }
    pen.line(g, Q, c, w);
    const q = m.small ? 36 : 70;
    if (!still && o.run !== 0) for (let e = m.t * (m.small ? 55 : 110) % q; e < end; e += q) { const p = spot(e); pen.dot(g, p[0], p[1], w * 1.05, c); }
  };

  /* ── 고무 오리 ── (x, y) 가 가운데, H 는 키. fx·fy 가 −1 이면 뒤집힌 모습 */
  const duck = (g, x, y, H, o = {}) => {
    g.save(); g.globalAlpha *= o.a ?? 1; g.translate(x, y); g.scale(H * (o.fx || 1), H * (o.fy || 1));
    const Y = '#f7c62f', Y2 = '#e5a81c', Y3 = '#ffe07a';
    g.beginPath(); g.moveTo(-.5, .06); g.quadraticCurveTo(-.36, .1, -.26, .1); g.quadraticCurveTo(.02, .1, .1, -.02); g.quadraticCurveTo(.42, .02, .43, .26); g.quadraticCurveTo(.42, .5, .06, .5); g.lineTo(-.14, .5); g.quadraticCurveTo(-.46, .48, -.5, .06); g.closePath(); g.fillStyle = Y; g.fill();
    g.beginPath(); g.moveTo(-.42, .3); g.quadraticCurveTo(-.3, .5, -.12, .5); g.lineTo(.08, .5); g.quadraticCurveTo(.36, .5, .42, .33); g.quadraticCurveTo(.2, .46, -.02, .44); g.quadraticCurveTo(-.28, .44, -.42, .3); g.closePath(); g.fillStyle = Y2; g.fill();
    pen.dot(g, .13, -.22, .245, Y); oval(g, .05, -.33, .1, .07, Y3, -.5);
    g.beginPath(); g.moveTo(.33, -.27); g.quadraticCurveTo(.5, -.24, .53, -.17); g.quadraticCurveTo(.44, -.1, .33, -.13); g.closePath(); g.fillStyle = '#ea7a24'; g.fill();
    pen.line(g, [[.35, -.19], [.51, -.175]], '#b9540f', .018);
    pen.dot(g, .21, -.28, .042, '#23303b'); pen.dot(g, .223, -.293, .014, '#fff');
    g.beginPath(); g.moveTo(-.24, .2); g.quadraticCurveTo(0, .12, .16, .24); g.quadraticCurveTo(.06, .4, -.12, .38); g.quadraticCurveTo(-.22, .34, -.24, .2); g.closePath(); g.fillStyle = Y2; g.fill();
    /* 모자: 꼭대기가 −.5 */
    g.beginPath(); g.moveTo(-.02, -.39); g.lineTo(.1, -.5); g.lineTo(.27, -.41); g.closePath(); g.fillStyle = '#d8483c'; g.fill(); pen.line(g, [[-.05, -.38], [.3, -.4]], '#b2352b', .035);
    g.restore();
  };
  /* 앞에서 본 오리(거울에 비친 모습). up 이 −1 이면 거꾸로 */
  const front = (g, x, y, H, up = 1, a = 1) => {
    g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(H * up, H * up);
    oval(g, 0, .27, .36, .235, '#f7c62f'); oval(g, 0, .4, .3, .1, '#e5a81c'); oval(g, -.33, .2, .09, .16, '#e5a81c', .4); oval(g, .33, .2, .09, .16, '#e5a81c', -.4);
    pen.dot(g, 0, -.17, .245, '#f7c62f'); oval(g, -.08, -.29, .09, .06, '#ffe07a', -.4);
    for (const q of [-1, 1]) { pen.dot(g, q * .1, -.21, .042, '#23303b'); pen.dot(g, q * .1 - .012, -.222, .014, '#fff'); }
    oval(g, 0, -.09, .12, .055, '#ea7a24'); pen.line(g, [[-.1, -.09], [.1, -.09]], '#b9540f', .016);
    g.beginPath(); g.moveTo(-.2, -.34); g.lineTo(-.06, -.5); g.lineTo(.15, -.39); g.closePath(); g.fillStyle = '#d8483c'; g.fill(); pen.line(g, [[-.21, -.33], [.17, -.38]], '#b2352b', .035);
    g.restore();
  };

  /* ══ 광선 그림의 자리: 거울 한가운데가 0 cm, 왼쪽이 앞 ══ */
  const geo = (m, P) => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 4 : 18), L = A.x0 ? 63 : 67, B = P.vex ? 38 : 25, z = (x1 - x0) / (L + B), xv = x0 + L * z, top = A.y0 + (small ? 0 : 6), yb = h - (small ? 25 : 46), ay = top + (yb - top) * .47;
    const zy = min((yb - top) * .47 / 9.1, z * 2);
    return {x0, x1, L, B, z, xv, top, yb, ay, zy, X: v => xv - v * z, Y: q => ay - q * zy};
  };
  const bath = (g, w, h, m, G, P) => {
    const {small, A} = m, {yb, x0, x1, X} = G, q = small ? 22 : 46;
    pen.fade(g, 0, 0, w, yb, P.vex ? '#eaf0f8' : '#e6f1f6', '#f8fbfc');
    for (let x = x1; x > A.x0 - q; x -= q) pen.line(g, [[x, 0], [x, yb]], 'rgba(120,150,170,.11)', 1.2);
    for (let y = yb - q * .4; y > 0; y -= q) pen.line(g, [[A.x0, y], [w, y]], 'rgba(120,150,170,.11)', 1.2);
    pen.fade(g, 0, yb, w, h - yb, '#eadfce', '#d9c9b1');
    pen.box(g, x0, yb - (small ? 3 : 6), x1 - x0, small ? 6 : 11, 3, '#a3aeb9');
    for (let v = -G.B + G.B % 10; v <= 60; v += 5) {
      const big = v % 10 === 0;
      pen.line(g, [[X(v), yb + (small ? 3 : 5)], [X(v), yb + (small ? (big ? 8 : 6) : big ? 13 : 9)]], '#7d6a50', big ? 1.8 : 1.1);
      if (big && !(small && v % 20)) pen.text(g, `${abs(v)}`, X(v), yb + (small ? 16 : 26), small ? 13 : 15, {halo: 0, c: '#6a573e'});
    }
    if (!small) pen.text(g, 'cm', X(60) + 26, yb + 26, 14, {halo: 0, c: '#6a573e'});
  };
  const sag = (P, R, y) => (R ? sg(P) * y * y / (2 * R) : 0);
  /* 거울의 단면. R 0 이면 평평한 거울 */
  const glass = (g, m, G, P, R) => {
    const {small} = m, {X, Y, yb} = G, n = 30, F = Array.from({length: n + 1}, (_, i) => { const y = MH * (1 - 2 * i / n); return [X(sag(P, R, y)), Y(y)]; }), t = small ? 5 : 10, B = F.map(p => [p[0] + t, p[1]]).reverse();
    const e = F[n], fr = small ? 3 : 6;
    pen.line(g, [[e[0] + t / 2, e[1]], [e[0] + t / 2, yb - (small ? 4 : 8)]], '#8f7b6d', small ? 3 : 6);
    pen.box(g, e[0] + t / 2 - (small ? 11 : 24), yb - (small ? 7 : 14), small ? 22 : 48, small ? 5 : 9, 4, '#c98f80');
    g.save(); g.shadowColor = 'rgba(40,60,90,.25)'; g.shadowBlur = 8; g.shadowOffsetX = 2; pen.area(g, [...F, ...B], P.vex ? '#9db2c8' : '#dba394'); g.restore();
    pen.line(g, F, '#ffffff', small ? 4 : 7); pen.line(g, F, '#4f7da8', small ? 1.8 : 2.8);
    for (const p of [F[0], F[n]]) pen.box(g, p[0] - fr / 2, p[1] - fr, t + fr, fr * 2, fr * .7, P.vex ? '#7f94ab' : '#c98f80');
  };
  const stand = (g, m, G, x) => {
    const {small} = m, y = G.Y(-HALF);
    pen.box(g, x - (small ? 1.8 : 3.5), y, small ? 3.6 : 7, G.yb - y - 3, 2, '#b99d7a'); pen.box(g, x - (small ? 9 : 20), y - 1, small ? 18 : 40, small ? 3.4 : 7, 3, '#a58763'); pen.box(g, x - (small ? 9 : 19), G.yb - (small ? 6 : 13), small ? 18 : 38, small ? 4 : 8, 3, '#a58763');
  };
  const dotF = (g, m, G, v, t, c, dy = 1) => { pen.dot(g, G.X(v), G.ay, m.small ? 3.4 : 5.5, c); pen.text(g, t, G.X(v), G.ay + dy * (m.small ? 13 : 21), m.small ? 13 : 15, {c, w: 600}); };
  /* 멀리서 본 거울 속 모습 */
  const inset = (g, m, G, P, s) => {
    const {small} = m, b = M.image(s.f, s.a), k = M.size(s.f, s.a), r = small ? 28 : 60, right = b > 0 || (P.vex && small), x = right ? G.x1 - r - (small ? 0 : 6) : G.x0 + r + (small ? 2 : 10), y = G.top + r + (small ? 0 : 4);
    g.save(); g.shadowColor = 'rgba(40,50,80,.28)'; g.shadowBlur = 10; g.shadowOffsetY = 3; pen.dot(g, x, y, r + (small ? 3 : 7), P.vex ? '#7f94ab' : '#d99c8c'); g.restore();
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
    pen.fade(g, x - r, y - r, 2 * r, 2 * r, '#dcebf3', '#f4fafc');
    const q = clamp(r * .9 / (tan(M.span(s.f, 2 * MH, EYE) * PI / 360) * 1.6), 5, r * 1.6);
    if (P.vex) for (let i = -9; i <= 9; i++) { pen.line(g, [[x + (i + .5) * q, y - r], [x + (i + .5) * q, y + r]], 'rgba(110,145,170,.28)', 1); pen.line(g, [[x - r, y + (i + .5) * q], [x + r, y + (i + .5) * q]], 'rgba(110,145,170,.28)', 1); }
    if (isFinite(b) && abs(k) < 40) front(g, x, y, r * .95 * min(abs(k), 6), k > 0 ? -1 : 1, 1); else pen.dot(g, x, y, r * .8, 'rgba(247,198,47,.35)');
    g.restore(); ring(g, x, y, r, 'rgba(255,255,255,.8)', small ? 1.4 : 2.4);
    if (!small) pen.text(g, '멀리서 본 거울 속', x, y + r + 21, 14, {c: C.soft, w: 600});
  };
  /* 물체 끝에서 나온 빛 하나. y 는 거울에 닿는 높이 */
  const beam = (g, m, G, P, s, y, c, o = {}) => {
    const b = M.image(s.f, s.a), R = o.R ?? s.R, e = o.to ?? (b > 0 && isFinite(b) ? min(62, b * 1.22 + 1) : 62), hh = o.h ?? HALF, A = [G.X(s.a), G.Y(hh)], Q = [G.X(sag(P, R, y)), G.Y(y)], f = x => M.at(s.f, s.a, hh, y, x);
    if (abs(y) > MH) return;
    ray(g, [A, Q, [G.X(e), G.Y(f(e))]], m, c, o);
    if (b < 0 && (o.k ?? 1) >= 1) pen.line(g, [Q, [G.X(b), G.Y(f(b))]], c, m.small ? 1.3 : 2, [6, 5]);
  };
  const image = (g, m, G, s, a) => {
    const b = M.image(s.f, s.a), k = M.size(s.f, s.a);
    if (!isFinite(b) || b > 75 || abs(k) > 8) return;
    duck(g, G.X(b), G.ay, 2 * HALF * G.zy * abs(k), {fx: -1, fy: k > 0 ? -1 : 1, a});
  };
  const inside = (g, m, G, f) => { g.save(); g.beginPath(); const y0 = m.A.y0 - 8, x0 = G.x0 - (m.A.x0 ? 60 : 6); g.rect(x0, y0, G.x1 + 6 - x0, G.yb - (m.small ? 3 : 6) - y0); g.clip(); f(); g.restore(); };
  /* 공 모양 거울의 초점은 왜 반지름의 절반인가. 여기서만 가로와 세로의 눈금이 같다 */
  const why = (g, w, h, m) => {
    const {small, fs, A} = m, x0 = A.x0 + (small ? 8 : 24), x1 = w - (small ? 14 : 50), top = A.y0 + (small ? 4 : 20), yb = h - (small ? 8 : 28), R = min((x1 - x0) * .8, (yb - top) * 1.72), xm = x1 - (small ? 8 : 24), ay = yb - (small ? 24 : 58), cx = xm - R;
    const T = still ? 5 : m.t, q = T < 7 ? 0 : ease(((T - 7) % 9) / 3.6) * (1 - ease((((T - 7) % 9) - 6.4) / 2)), th = mix(25, 11, q) * PI / 180, y = R * sin(th), F = M.cross(R, y), P = [cx + R * cos(th), ay - y], fx = xm - F, px = small ? 13 : 16;
    pen.fade(g, 0, 0, w, h, '#eef3f9', '#fbfcfd');
    /* 공 */
    g.beginPath(); g.arc(cx, ay, R, -.62, .13); g.strokeStyle = 'rgba(79,125,168,.35)'; g.lineWidth = small ? 9 : 18; g.stroke(); g.beginPath(); g.arc(cx, ay, R, -.62, .13); g.strokeStyle = '#4f7da8'; g.lineWidth = small ? 2 : 3.2; g.stroke();
    pen.line(g, [[x0, ay], [x1, ay]], 'rgba(110,125,145,.55)', 1.4, [7, 5]);
    const a = k => ease((T - k) / .8);
    if (T > 3) { g.save(); g.globalAlpha = a(3); pen.area(g, [[cx, ay], P, [fx, ay]], 'rgba(63,127,208,.2)'); g.restore(); }
    ray(g, [[x0, P[1]], P], m, RA, {k: ease(T / 1.1), run: 0});
    if (T > 1.1) pen.line(g, [[cx, ay], [mix(cx, P[0], a(1.1)), mix(ay, P[1], a(1.1))]], CURVE, small ? 1.6 : 2.4, [7, 5]);
    if (T > 2) ray(g, [P, [fx, ay], [fx - (P[0] - fx) * .5, ay + y * .5 * (small ? .5 : .7)].map((v, i) => (i ? min(v, h - 4) : v))], m, RA, {k: a(2), run: 0});
    /* 같은 각 셋 */
    const arc = (x, y, r, a0, a1) => { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a0, a1); g.closePath(); g.fillStyle = 'rgba(217,100,12,.5)'; g.fill(); }, r = small ? 22 : 46;
    if (T > 1.9) arc(...P, r, PI - th, PI);
    if (T > 2.6) arc(...P, r, PI - 2 * th, PI - th);
    if (T > 3) arc(cx, ay, r, -th, 0);
    if (T > 3.8) {
      const tick = (A, B) => { const X = mix(A[0], B[0], .5), Y = mix(A[1], B[1], .5), L = hypot(B[0] - A[0], B[1] - A[1]), u = -(B[1] - A[1]) / L * (small ? 5 : 9), v = (B[0] - A[0]) / L * (small ? 5 : 9); pen.line(g, [A, B], FOC, small ? 2.6 : 4.4); for (const d of [-1, 1]) { const e = d * (small ? 1.8 : 3); pen.line(g, [[X + u + e, Y + v], [X - u + e, Y - v]], FOC, small ? 1.6 : 2.6); } };
      tick([cx, ay], [fx, ay]); tick([fx, ay], P);
    }
    pen.dot(g, cx, ay, small ? 4 : 6, CURVE); pen.text(g, small ? '중심' : '공의 중심', cx, ay + (small ? 13 : 22), px, {c: CURVE, w: 600});
    if (T > 2.4) { pen.dot(g, fx, ay, small ? 4 : 6, FOC); pen.text(g, '초점', fx + (small ? 4 : 8), ay + (small ? 13 : 22), px, {c: FOC, w: 600}); }
    if (T > 3.8) pen.chip(g, `초점까지 반지름의 ${num(F / R, 2)}배`, small ? w - 6 : fx + (xm - fx) * .5, top + (small ? 8 : 6), fs, {al: 'right', c: FOC, W: w});
    if (!small) pen.text(g, '거울', xm + 26, ay - R * .13, 15, {c: '#4f7da8', w: 600});
    veil(g, m, h);
  };

  /* ══ 얼굴 ══ S 는 얼굴의 키(px). 머리핀은 한쪽에만 */
  const face = (g, x, y, S, o = {}) => {
    g.save(); g.translate(x, y); g.scale(S * (o.up || 1), S * (o.up || 1)); if (o.a) g.globalAlpha *= o.a;
    const H = '#4a3324', K = '#f3c9a2', K2 = '#e6b189';
    g.beginPath(); g.ellipse(0, -.05, .47, .53, 0, 0, 7); g.fillStyle = H; g.fill(); pen.box(g, -.47, -.05, .94, .56, .1, H);
    pen.box(g, -.13, .36, .26, .3, .08, K2); g.beginPath(); g.ellipse(0, .82, .62, .28, 0, 0, 7); g.fillStyle = '#7fb7c9'; g.fill();
    for (const q of [-1, 1]) oval(g, q * .385, .04, .06, .09, K2);
    oval(g, 0, .04, .37, .43, K);
    g.beginPath(); g.moveTo(-.38, .02); g.quadraticCurveTo(-.4, -.44, 0, -.44); g.quadraticCurveTo(.4, -.44, .38, .02); g.quadraticCurveTo(.3, -.2, .12, -.24); g.quadraticCurveTo(-.1, -.16, -.27, -.17); g.quadraticCurveTo(-.36, -.1, -.38, .02); g.closePath(); g.fillStyle = H; g.fill();
    for (const q of [-1, 1]) { oval(g, q * .155, .05, .062, .05, '#fff'); pen.dot(g, q * .155, .052, .042, '#5b3a24'); pen.dot(g, q * .155, .052, .02, '#1d2329'); pen.dot(g, q * .155 + .014, .038, .011, '#fff'); pen.line(g, [[q * .09, -.05], [q * .16, -.07], [q * .225, -.045]], H, .022); oval(g, q * .22, .17, .06, .035, 'rgba(232,130,120,.35)'); }
    pen.line(g, [[.005, .07], [.025, .16], [-.012, .172]], '#d59a72', .017);
    g.beginPath(); g.moveTo(-.1, .255); g.quadraticCurveTo(0, .34, .1, .255); g.quadraticCurveTo(0, .28, -.1, .255); g.closePath(); g.fillStyle = '#cf5a55'; g.fill();
    /* 별 머리핀 */
    pen.area(g, Array.from({length: 10}, (_, i) => { const r = i % 2 ? .038 : .085, a = -PI / 2 + i * PI / 5; return [.29 + r * cos(a), -.22 + r * sin(a)]; }), '#ffd23f');
    g.restore();
  };
  const softly = (g, m, px, f) => { g.save(); if (px > .6 && 'filter' in g) g.filter = `blur(${px * (m.q || 1)}px)`; f(); g.restore(); };
  /* 둥근 거울에 비친 얼굴. f 초점 거리, d 얼굴까지의 거리, r 거울의 반지름(px)이 rc cm */
  const mirrored = (g, m, x, y, r, rc, f, d) => {
    const u = r / rc, k = M.own(f, d), b = M.image(f, d), gap = abs(b - d), blur = d > f && d < 2 * f || (b > 0 && gap < 12) ? min(r * .5, .4 * d / max(gap, .4) * u * .5) : 0;
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
    pen.fade(g, x - r, y - r, 2 * r, 2 * r, '#d9e9f1', '#f3f8fa');
    softly(g, m, blur, () => face(g, x, y + (abs(k) > .7 ? .04 * r : 0), 20 * u * min(abs(k), 9), {up: k > 0 ? 1 : -1}));
    g.restore();
    g.save(); g.globalAlpha = .35; g.beginPath(); g.ellipse(x - r * .5, y - r * .52, r * .3, r * .1, -.75, 0, 7); g.fillStyle = '#fff'; g.fill(); g.restore();
    return k;
  };
  const spoon = (g, m, x, y, r, back) => {
    /* 손잡이는 아래로. 숟가락의 우묵한 곳은 반지름 r 인 동그라미로 본다 */
    const s = g.createLinearGradient(x - r, 0, x + r, 0); s.addColorStop(0, '#8d9aa6'); s.addColorStop(.35, '#eef3f7'); s.addColorStop(.7, '#c3cdd6'); s.addColorStop(1, '#7f8c98');
    g.save(); g.shadowColor = 'rgba(40,50,70,.25)'; g.shadowBlur = 12; g.shadowOffsetY = 4;
    g.beginPath(); g.moveTo(x - r * .2, y + r * 1.1); g.quadraticCurveTo(x - r * .1, y + r * 2, x - r * .15, y + r * 3.6); g.lineTo(x + r * .15, y + r * 3.6); g.quadraticCurveTo(x + r * .1, y + r * 2, x + r * .2, y + r * 1.1); g.closePath(); g.fillStyle = s; g.fill();
    g.beginPath(); g.ellipse(x, y, r * 1.12, r * 1.42, 0, 0, 7); g.fillStyle = s; g.fill(); g.restore();
    g.save(); g.beginPath(); g.ellipse(x, y, r * 1.02, r * 1.31, 0, 0, 7); g.clip();
    const b = g.createRadialGradient(x - r * .3, y - r * .5, r * .1, x, y, r * 1.5); b.addColorStop(0, back ? '#ffffff' : '#c7d6e0'); b.addColorStop(1, back ? '#a9bac7' : '#f2f7fa'); pen.box(g, x - r * 1.5, y - r * 1.5, r * 3, r * 3, 0, b);
    /* 약 25 cm 앞의 얼굴. 숟가락의 초점 거리는 약 2.5 cm, 우묵한 곳의 폭은 4 cm */
    if (back !== 2) { const k = M.own(back ? -2.5 : 2.5, 25); face(g, x, y, abs(k) * 20 * r / 2 * 1.02, {up: k > 0 ? 1 : -1}); } else pen.text(g, '?', x, y, r * .9, {halo: 0, c: '#8495a4', w: 600});
    g.restore(); g.beginPath(); g.ellipse(x, y, r * 1.02, r * 1.31, 0, 0, 7); g.strokeStyle = 'rgba(100,115,130,.45)'; g.lineWidth = m.small ? 1.2 : 2; g.stroke();
  };
  const vanity = (g, w, h, m) => {
    const {small, A, fs, ui} = m, x0 = A.x0, W = w - x0, yb = h - (small ? 16 : 52), q = small ? 22 : 46, top = A.y0;
    pen.fade(g, 0, 0, w, yb, '#e6f1f6', '#f8fbfc');
    for (let x = w; x > x0 - q; x -= q) pen.line(g, [[x, 0], [x, yb]], 'rgba(120,150,170,.11)', 1.2);
    for (let y = yb; y > 0; y -= q) pen.line(g, [[x0, y], [w, y]], 'rgba(120,150,170,.11)', 1.2);
    pen.fade(g, 0, yb, w, h - yb, '#eadfce', '#d9c9b1'); g.fillStyle = '#c9b699'; g.fillRect(0, yb, w, small ? 2 : 3);
    const r = min((yb - top) * (small ? .43 : .39), W * .23), x = x0 + W * (small ? .3 : .34), y = top + r + (small ? 3 : 22);
    /* 받침과 테 */
    pen.box(g, x - (small ? 3 : 7), y + r, small ? 6 : 14, yb - y - r, 2, '#c98f80'); oval(g, x, yb, r * .55, small ? 5 : 11, '#c98f80');
    g.save(); g.shadowColor = 'rgba(40,50,70,.25)'; g.shadowBlur = 14; g.shadowOffsetY = 4; pen.dot(g, x, y, r + (small ? 6 : 13), '#dba394'); g.restore(); ring(g, x, y, r + (small ? 3 : 6), '#f3cdbf', small ? 2 : 4);
    const T = ui.back ? (still ? 9 : m.t) : 0, d = ui.back ? mix(10, 100, ease(T / 5.4)) : 10;
    mirrored(g, m, x, y, r, 9, 20, d);
    /* 칫솔 컵이나 숟가락 */
    const cx = x0 + W * (small ? .76 : .77);
    if (ui.back) { const a = ease((T - 5.6) / .8); if (a > 0) { g.save(); g.globalAlpha = a; const R = small ? 30 : min(62, r * .5); spoon(g, m, cx, top + R * 1.42 + (small ? 4 : 14), R); g.restore(); if (a > .5) pen.chip(g, '숟가락 안쪽', cx, small ? yb - 8 : yb + 26, small ? 13 : fs, {W: w}); } }
    else {
      const z = small ? .5 : 1; pen.line(g, [[cx + 6 * z, yb - 60 * z], [cx + 26 * z, yb - 150 * z]], '#5aa9dc', 8 * z); pen.line(g, [[cx - 8 * z, yb - 60 * z], [cx - 20 * z, yb - 140 * z]], '#e58bb0', 8 * z); for (const [a, b] of [[26, 150], [-20, 140]]) pen.box(g, cx + (a - 8) * z, yb - (b + 20) * z, 14 * z, 24 * z, 3, '#fff');
      pen.box(g, cx - 34 * z, yb - 82 * z, 68 * z, 82 * z, 8 * z, 'rgba(178,214,228,.92)'); duck(g, cx + 92 * z, yb - 30 * z, 60 * z, {fx: -1});
    }
    pen.chip(g, `거울에서 ${num(d)} cm`, x, small ? yb + 2 : yb + 26, fs, {c: OBJT, W: w});
    veil(g, m, h);
  };
  const twoSpoons = (g, w, h, m) => {
    const {small, A, fs, ui} = m, x0 = A.x0, W = w - x0, H = h - A.y0, r = min(H * .2, W * .15), y = A.y0 + r * 1.42 + (small ? 6 : 16);
    pen.fade(g, 0, 0, w, h, '#f1efe9', '#fbfaf7');
    for (const [k, t, back] of [[.28, '안쪽', 0], [.72, '볼록한 뒷면', ui.back ? 1 : 2]]) { spoon(g, m, x0 + W * k, y, r, back); pen.chip(g, t, x0 + W * k, h - (small ? 16 : 40), fs, {c: k < .5 ? C.soft : IMG, W: w}); }
    veil(g, m, h);
  };

  const F = (P, s) => M.focus(s.R, sg(P));
  const full = (P, s) => ({a: s.a, R: s.R, f: F(P, s)});
  const gone = (P, s) => abs(s.a - F(P, s)) < .06;
  /* 상까지의 거리: 초점에서 끊어지므로 그래프를 두 토막으로 */
  const broken = P => (g, w, h, m) => {
    const {s, act} = m, A = P.n[act], x0 = A.x0 ?? A.min, l = 7, W = w - l - 8, lo = P.vex ? -32 : -45, hi = P.vex ? 0 : 75, y = v => 8 + (h - 16) * (hi - clamp(v, lo, hi)) / (hi - lo), x = v => l + W * (v - x0) / (A.max - x0), f = v => M.image(F(P, {...s, [act]: v}), act === 'a' ? v : s.a);
    pen.line(g, [[l, 5], [l, h - 8]], C.line, 1.6); pen.line(g, [[l, y(0)], [w - 8, y(0)]], C.line, 1.6);
    let p = [];
    const end = () => { if (p.length > 1) pen.line(g, p, IMG, 3); p = []; };
    for (let i = 0; i <= 120; i++) { const v = x0 + (A.max - x0) * i / 120, q = f(v); if (!isFinite(q) || q > hi || q < lo) { end(); continue; } p.push([x(v), y(q)]); }
    end();
    const q = f(s[act]);
    if (isFinite(q)) { pen.line(g, [[x(s[act]), y(q)], [x(s[act]), y(0)]], IMG, 1.2, [3, 3]); pen.dot(g, x(s[act]), y(q), 7, '#fff'); pen.dot(g, x(s[act]), y(q), 5.2, IMG); }
  };
  const inv = v => `1/${trim(abs(v), 1)}`;

  /* ══ 1. 오목 거울 ══ */
  const cave = {
    k: '오목 거울', nick: '오목 거울',
    s: {a: 30, R: 20}, b: {a: 30, R: 20}, act: 'a', cols: '1.05fr .95fr 1.2fr 1.1fr',
    n: {
      a: {i: 1, at: [0, 0], n: '물체까지의 거리', u: 'cm', min: 5, max: 60, step: 1, x0: 5, c: OBJ, t: OBJT},
      R: {i: 1, at: [0, 1], n: '거울의 반지름', u: 'cm', min: 20, max: 40, step: 10, x0: 20, c: CURVE},
      f: {at: [1, 1], n: '초점 거리', u: 'cm', d: 0, fmt: v => trim(v, 1), c: FOC, plain: 1, tag: () => '', f: s => F(cave, s), e: s => `${tint(CURVE, num(s.R) + ' cm')}의 절반`},
      b: {at: [2, .5], n: '상까지의 거리', un: s => (gone(cave, s) ? '' : 'cm'), d: 1, c: IMG, f: s => clamp(M.image(F(cave, s), s.a), -999, 999), fmt: (v, s) => (gone(cave, s) ? '없음' : trim(v, 1)), tag: () => '', e: s => { const f = F(cave, s), b = M.image(f, s.a); return gone(cave, s) ? '빛이 나란히 나가요' : `${tint(FOC, inv(f))} − ${tint(OBJT, inv(s.a))} = ${tint(IMG, (b < 0 ? '−' : '') + inv(b))}`; }},
      k: {at: [3, .5], n: '상의 크기', un: s => (gone(cave, s) ? '' : '배'), d: 2, c: SIZE, f: s => min(9, abs(M.size(F(cave, s), s.a))), fmt: (v, s) => (gone(cave, s) ? '없음' : trim(abs(M.size(F(cave, s), s.a)), 2)), tag: () => '', lo: () => 0, hi: () => 5, e: s => (gone(cave, s) ? '' : `${tint(IMG, trim(abs(M.image(F(cave, s), s.a)), 1) + ' cm')} ÷ ${tint(OBJT, num(s.a) + ' cm')}, ${s.a > F(cave, s) ? '거꾸로' : '바로'}`)},
    },
    l: [['a', 'b', '빛이 만나는 자리'], ['R', 'f'], ['f', 'b'], ['b', 'k']],
    steps: [
      {
        k: '예상', h: '화장 거울에서 멀어지면<br>얼굴은 어떻게 보일까요?', p: '가운데가 우묵한 화장 거울은 가까이 댄 얼굴을 크게 보여 줘요. 이 거울을 보면서 뒤로 1 m쯤 물러나요.',
        s: {a: 30, R: 20}, show: [], fix: 1, ui: {van: 1}, ask: ['점점 더 커진다', '점점 작아지기만 한다', '거꾸로 뒤집힌다'],
        a: {h: '흐릿하게 번지다가<br>거꾸로 뒤집혀요', show: [], ui: {van: 1, back: 1}, p: ['처음에는 커져요. 그런데 어느 자리를 지나면 번져서 안 보이다가 거꾸로 선 얼굴이 나타나요. 숟가락 안쪽에 비친 얼굴과 같아요.', '바닥에 댄 평평한 거울이라면 그래요. 우묵한 거울은 번져서 안 보이다가 거꾸로 선 얼굴이 나타나요. 숟가락 안쪽에 비친 얼굴과 같아요.', '맞아요. 숟가락 안쪽도 우묵한 거울이에요. 아주 많이 휘어서 얼굴을 웬만큼 대도 거꾸로 보여요.']},
        go: '왜 뒤집힐까요?',
      },
      {
        k: '초점', h: '초점까지의 거리는<br>반지름의 절반이에요', p: '공의 중심에서 그은 선이 들어온 빛과 되돌아간 빛의 가운데를 지나요. 그래서 파란 세모는 두 변이 같아요. 축에 가까이 들어온 빛일수록 두 변을 이은 길이가 반지름과 같아져요. <b>f = R/2</b>',
        s: {a: 30, R: 20}, show: ['f'], lit: ['R', 'f'], fix: 1, ui: {why: 1},
      },
      {
        k: '세 줄기', h: '길을 아는 세 줄기가<br>만나는 곳에 상이 생겨요', p: '나란한 빛은 초점을 지나고, 초점을 지난 빛은 나란히 돌아와요. 공의 중심을 지난 빛은 온 길로 되돌아와요. 셋이 만나는 15 cm 앞에 거꾸로 선 오리가 맺혀요.',
        s: {a: 30, R: 20}, show: ['f', 'b'], lit: ['a', 'f', 'b'], fix: 1, ui: {seq: 1},
      },
      {
        k: '세모', h: '닮은 세모 두 쌍이<br>거리와 크기를 알려 줘요', p: ({s}) => '거울 한가운데에 닿은 빛이 만든 세모로 보면 상은 15 ÷ 30 = 0.5배예요. 초점을 지난 빛이 만든 세모로 보아도 5 ÷ 10 = 0.5배예요. 둘이 언제나 같다는 뜻이 <b>1/a + 1/b = 1/f</b>예요.',
        s: {a: 30, R: 20}, fix: 1, ui: {tri: 1},
      },
      {
        k: '다가오기', h: '오리보다 큰 상을<br>거울 앞에 만들어 보세요', p: '오리는 30 cm 앞에, 거꾸로 선 절반 크기의 상은 15 cm 앞에 있어요. 오리를 거울 쪽으로 천천히 끌어 보세요. 상은 어디로 갈까요?',
        s: {a: 30, R: 20}, show: ['f', 'b'], fix: ['R'], ui: {two: 1, k: 1}, need: m => !m.tw && m.s.a < 19 && m.s.a > 10.5,
        a: {h: '다가갈수록 상은<br>멀어지면서 커져요', show: null, ui: {two: 1, k: 1, trail: 1}, p: '상의 꼭대기는 언제나 노란 빛 위에서 움직여요. 20 cm 앞에서는 크기가 같고, 초점에 가까워질수록 끝없이 멀어지며 커져요.'},
      },
      {
        k: '거울 뒤', h: '초점 안으로 들어오면<br>거울 뒤에 크게 서요', p: '초점에 닿는 순간 빛이 나란히 나가서 상이 없어요. 더 다가오면 빛이 퍼져 나가고, 눈은 그 빛이 거울 뒤에서 온다고 여겨요. 뒤쪽이면 거리에 −를 붙여요. 1/10 − 1/5 = −1/10이니 <b>−10 cm</b>예요.',
        s: {a: 5, R: 20}, b: {a: 5, R: 20}, fix: 1, ui: {two: 1, view: 1, slide: 1, nt: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const f = F(cave, s), k = M.size(f, s.a); return gone(cave, s) ? '초점에 두면 빛이 나란히 나가<br>상이 없어요' : k > 0 ? `${num(s.a)} cm 앞에 두면<br>거꾸로 선 ${trim(k, 2)}배 상이에요` : `${num(s.a)} cm 앞에 두면<br>바로 선 ${trim(-k, 2)}배 상이에요`; }, p: '오리를 좌우로 끌고 거울의 반지름도 바꿔 보세요. 많이 휜 거울일수록 초점이 거울에 가까워요. <b>1/a + 1/b = 1/f</b>',
        s: {a: 15, R: 20}, b: {a: 30, R: 20}, ui: {two: 1, foc: 1, view: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '60 cm 앞에 둔 오리의 상은<br>거울 앞 몇 cm에 맺힐까요?', p: '반지름이 30 cm인 오목 거울이에요. 초점 거리는 절반인 15 cm예요. 1/a + 1/b = 1/f에 넣어 보세요.',
            s: {a: 60, R: 30}, b: {a: 60, R: 30}, show: ['f'], fix: 1, ui: {}, after: {two: 1, foc: 1, view: 1, meas: 1}, ask: ['12 cm', '20 cm', '45 cm'], ok: 1,
            yes: '맞았어요. 20 cm 앞이에요', yp: '1/15 − 1/60 = 4/60 − 1/60 = 3/60 = 1/20이니 상까지의 거리는 20 cm예요. 크기는 20 ÷ 60, 곧 3분의 1배로 거꾸로 서요.',
            why: ['1/15과 1/60을 더한 값이에요. 1/b만 남기려면 1/15에서 1/60을 어떻게 해야 할까요?', '', '60에서 15를 뺀 값이에요. 거리끼리가 아니라 거리의 역수끼리 셈해요.'],
          },
          {
            h: '바로 선 4배 상이 보이게<br>오리를 옮겨 보세요', p: '반지름이 40 cm인 화장 거울이에요. 초점 거리는 20 cm예요. 자리를 정하고 확인해 보세요.',
            s: {a: 34, R: 40}, b: {a: 34, R: 40}, show: ['f'], fix: ['R'], ui: {k: 1, F: 1}, btn: '확인하기', after: {two: 1, view: 1, k: 0},
            ok: m => m.s.a === 15, yes: '맞았어요. 15 cm예요', yp: '바로 선 상은 거울 뒤에 있으니 b = −4a예요. 1/a + 1/b는 1/a의 4분의 3이 되고, 이것이 1/20과 같으니 a = 15 cm예요. 상은 60 cm 뒤에 있어요.',
            no: ({s}) => (s.a === 25 ? '크기는 4배가 맞아요. 그런데 거꾸로 섰어요. 바로 서려면 어느 안쪽에 두어야 할까요?' : s.a > 20 ? '초점보다 멀면 상이 거꾸로 서요. 더 가까이 두어 보세요.' : s.a === 20 ? '초점에 두면 상이 없어요.' : `${trim(abs(M.size(20, s.a)), 1)}배예요. 초점에 ${s.a < 15 ? '더 가까이' : '덜 가까이'} 두어 보세요.`),
          },
          {
            h: '거울 뒤에 보이는 큰 오리를<br>종이에 비출 수 있을까요?', p: '반지름 20 cm인 거울 앞 5 cm에 오리를 두었더니 거울 뒤 10 cm에 2배로 큰 오리가 보여요.',
            s: {a: 5, R: 20}, b: {a: 5, R: 20}, show: ['f', 'b', 'k'], fix: 1, ui: {two: 1, paper: 1, view: 1}, after: {paper: 2, view: 1}, ask: ['거울 뒤 10 cm에 비친다', '거울 앞 10 cm에 비친다', '어디에도 비치지 않는다'], ok: 2,
            yes: '맞았어요. 비치지 않아요', yp: '점선은 눈이 거꾸로 이어 본 선일 뿐, 거울 뒤로는 빛이 가지 않아요. 앞쪽에서도 빛이 퍼지기만 해서 모이는 곳이 없어요. 빛이 진짜로 모이는 상만 종이에 비쳐요.',
            why: ['거울 뒤로 간 빛이 있을까요? 점선과 실선을 견주어 보세요.', '거울 앞으로 나온 빛이 한 점에 모이나요, 퍼지나요?', ''],
          },
        ],
      },
    ],
    enter(m) {
      if (m.ui.slide && !still) { m.s.a = 16; m.to({a: 5}, 5200); }
    },
    knobs(m) { if (!m.ui.k) return []; const G = geo(m, cave); return [{id: 'a', x: G.X(m.s.a), y: G.yb - (m.small ? 1 : 2), r: 34}]; },
    pull(m, id, x) { const G = geo(m, cave); m.set({a: clamp(round((G.xv - x) / G.z), 5, 60)}, 'a'); },
    draw(g, w, h, m) {
      if (m.ui.van) return vanity(g, w, h, m);
      if (m.ui.why) return why(g, w, h, m);
      bench(g, w, h, m, cave);
    },
  };

  /* ══ 광선 그림 한 장 ══ */
  const bench = (g, w, h, m, P) => {
    const {ui, small, fs} = m, G = geo(m, P), {X, Y, yb, ay, top, x0, x1} = G, px = small ? 13 : 15, R0 = ui.flat ? m.s.R / max(1e-7, 1 - ease(m.t / 2.6)) : m.s.R, s = {...full(P, {...m.s, R: R0})}, b = M.image(s.f, s.a), k = M.size(s.f, s.a), T = ui.seq && !still ? m.t : 99, H = M.hit(s.f, s.a, HALF), none = gone(P, s) || (ui.slide && abs(s.a - s.f) < .5);
    bath(g, w, h, m, G, P);
    /* 보이는 범위 */
    if (ui.fan) {
      const be = abs(M.image(s.f, EYE)), sl = MH / be, e = sag(P, s.R, MH);
      inside(g, m, G, () => { pen.area(g, [[X(e), Y(MH)], [X(72), Y(MH + (72 - e) * sl)], [X(72), Y(-MH - (72 - e) * sl)], [X(e), Y(-MH)]], 'rgba(250,205,80,.2)'); for (const q of [-1, 1]) pen.line(g, [[X(e), Y(q * MH)], [X(72), Y(q * (MH + (72 - e) * sl))]], 'rgba(168,116,0,.5)', small ? 1.4 : 2, [6, 5]); });
    }
    if (ui.zone) { const a = X(0), c = X(s.f); inside(g, m, G, () => { g.fillStyle = 'rgba(160,58,148,.1)'; g.fillRect(min(a, c), Y(6.4), abs(c - a), Y(-6.4) - Y(6.4)); }); }
    pen.line(g, [[x0, ay], [x1, ay]], 'rgba(110,125,145,.6)', 1.3, [7, 5]);
    if (!ui.hide) { stand(g, m, G, X(s.a)); duck(g, X(s.a), ay, 2 * HALF * G.zy); }
    const lit = ui.two || ui.seq || ui.tri || ui.many;
    inside(g, m, G, () => {
      if (ui.trail) for (const a of [60, 30, 20, 15]) if (abs(a - s.a) > 1.4) { image(g, m, G, {...s, a}, .2); }
      if (ui.paper) {
        const x = X(-10), a = (small ? 2.6 : 2.2) * G.z, q = a * .3, r = 7.6 * G.zy, S = [[x - a, ay - r + q], [x + a, ay - r - q], [x + a, ay + r - q], [x - a, ay + r + q]];
        g.save(); g.shadowColor = 'rgba(40,50,80,.25)'; g.shadowBlur = 8; pen.area(g, S, '#fff'); g.restore(); pen.line(g, [...S, S[0]], '#aab6c1', small ? 1.4 : 2);
        if (ui.paper === 1) pen.text(g, '?', x, ay, small ? 26 : 44, {halo: 0, c: '#9aa7b3', w: 600});
      } else if (lit && !ui.hide && !none && T > 7.4) image(g, m, G, s, b < 0 ? .55 : .85);
      /* 닮은 세모 */
      if (ui.tri) {
        const one = still || m.t % 9 < 4.5, col = (P2, c) => pen.area(g, P2, c);
        if (one) { col([[X(0), ay], [X(s.a), ay], [X(s.a), Y(HALF)]], 'rgba(207,90,134,.25)'); col([[X(0), ay], [X(b), ay], [X(b), Y(-k * HALF)]], 'rgba(207,90,134,.45)'); beam(g, m, G, P, s, 0, RC); }
        else { col([[X(s.f), ay], [X(0), ay], [X(0), Y(HALF)]], 'rgba(221,154,20,.28)'); col([[X(s.f), ay], [X(b), ay], [X(b), Y(-k * HALF)]], 'rgba(221,154,20,.5)'); beam(g, m, G, P, s, HALF, RA); }
      }
      if (ui.two) { beam(g, m, G, P, s, H.flat, RA, {R: s.R}); beam(g, m, G, P, s, 0, RC, {R: s.R}); if (ui.foc && isFinite(H.foc)) beam(g, m, G, P, s, H.foc, RB, {R: s.R}); }
      if (ui.seq) [[H.flat, RA], [H.foc, RB], [H.mid, RC]].forEach(([y, c], i) => { const q = T - i * 2.4; if (q > 0) beam(g, m, G, P, s, y, c, {k: min(1, q / 1.8), run: T > 8 ? 1 : 0}); });
      if (ui.many) for (let y = -7; y <= 7; y += 2) {
        const Q = [X(sag(P, s.R, y)), Y(y)], f = x => y - y / s.f * x, e = 62;
        ray(g, [[X(e), Y(y)], Q, [X(e * .75), Y(f(e * .75))]], m, RA, {w: small ? 1.4 : 2.2, k: still ? 1 : clamp(m.t / 2, 0, 1)}); if (m.t > 2 || still) pen.line(g, [Q, [X(s.f), ay]], RA, small ? 1.1 : 1.6, [5, 5]);
      }
      if (lit && !ui.hide && !none && T > 7.4 && b < 70) pen.dot(g, X(b), Y(-k * HALF), small ? 3.4 : 5.5, IMG);
    });
    glass(g, m, G, P, ui.flat && s.R > 3000 ? 0 : s.R);
    /* 이름표 */
    if (lit || ui.F || ui.zone) { if (!ui.flat) dotF(g, m, G, s.f, '초점', FOC); }
    if (ui.seq) {
      if (T > 4.8 && !P.vex) dotF(g, m, G, s.R, '중심', CURVE);
      if (!small) {
        if (T > .9) pen.chip(g, '나란한 빛', X(s.a / 2 + (P.vex ? 5 : 7)), Y(HALF) - 21, px, {c: '#9a6a08'});
        if (T > 3.3) pen.chip(g, P.vex ? '초점 쪽으로 간 빛' : '초점을 지난 빛', X(P.vex ? 13 : 4.6), P.vex ? Y(H.foc) + 34 : Y(H.foc) + 24, px, {al: P.vex ? 'center' : 'right', c: RB});
        if (T > 5.7) pen.chip(g, P.vex ? '중심 쪽으로 간 빛' : '중심을 지난 빛', X(P.vex ? 46 : 6), P.vex ? Y(HALF) - 52 : Y(H.mid) + 4, px, {al: P.vex ? 'center' : 'right', c: '#b03d69'});
      }
    }
    if (ui.tri) {
      const one = still || m.t % 9 < 4.5, y1 = yb - (small ? 34 : 62), y2 = yb - (small ? 14 : 26), q = small ? 4 : 6, sp = (a, b, y, c, t, ct) => { pen.span(g, X(a), y, X(b), y, c, small ? 2 : 3, q); pen.chip(g, t, X((a + b) / 2), y, px, {c: ct || c, W: w}); };
      if (one) { sp(0, s.a, y2, OBJ, `${num(s.a)} cm`, OBJT); sp(0, b, y1, IMG, `${trim(b, 1)} cm`); } else { sp(0, s.f, y2, FOC, `${num(s.f)} cm`); sp(s.f, b, y2, IMG, `${trim(b - s.f, 1)} cm`); }
    }
    if (none && lit) pen.chip(g, '나란히 나가요. 상이 없어요', small ? w / 2 : X(38), top + (small ? 10 : 22), fs, {c: IMG, W: w});
    if (ui.meas || ui.zone || (ui.seq && T > 7.4)) { const y = P.vex ? Y(-6.4) + (small ? 6 : 14) : yb - (small ? 14 : 26); pen.span(g, X(0), y, X(b), y, IMG, small ? 2 : 3, small ? 4 : 6); pen.chip(g, `${trim(abs(b), 1)} cm`, X(b / 2), y, small ? 13 : fs, {c: IMG, W: w}); }
    if (ui.view) inset(g, m, G, P, s);
    if (lit && b > 60 && !none) pen.chip(g, `${num(min(b, 9999))} cm 앞, ${trim(k, 1)}배`, x0 + (small ? 2 : 12), top + (small ? 12 : 22), fs, {al: 'left', c: IMG, W: w});
    veil(g, m, h);
    for (const q of P.knobs(m)) pen.knob(g, q.x, q.y, OBJT, 'x', m.hot === q.id || m.hold === q.id, small ? 11 : 14);
  };

  /* ══ 자동차 옆 거울 ══ */
  /* 거울 하나에 비친 길. deg 는 보이는 범위(°), d 뒤차까지의 거리(m), ang 은 뒤차의 겉보기 폭(°) */
  const road = (g, m, x, y, W, H, deg, ang) => {
    const u = W / deg, hz = y + H * .4, X = x + W * .5;
    pen.fade(g, x, y, W, H * .4, '#9fcbe8', '#e3f1f7');
    for (let i = -4; i < 5; i++) oval(g, X + i * 9 * u + 3 * u, hz + 1, 6.4 * u, (2 + (i * i % 3)) * u * .9 + 2, '#a9c9a0');
    pen.fade(g, x, hz, W, y + H - hz, '#b9cfa6', '#9fbd8a');
    /* 길: 소실점에서 아래로 벌어진다 */
    const far = 60, L = (a, c, w) => pen.area(g, [[X, hz], [X + (a - w) * far * u, hz + 12 * u], [X + (a + w) * far * u, hz + 12 * u]], c);
    pen.area(g, [[X, hz], [X - .5 * far * u * 1.1, hz + 12 * u], [X + .95 * far * u * 1.1, hz + 12 * u]], '#79848e');
    L(-.28 * 1.1, '#fff', .018); L(.32 * 1.1, '#fff', .018);
    /* 뒤차 */
    const cw = ang * u, cx = X, cy = hz + cw * .42;
    g.save(); g.translate(cx, cy); g.scale(cw, cw);
    oval(g, 0, .3, .56, .07, 'rgba(30,40,50,.35)');
    pen.box(g, -.44, .16, .16, .18, .04, '#262e36'); pen.box(g, .28, .16, .16, .18, .04, '#262e36');
    pen.area(g, [[-.36, -.1], [-.27, -.42], [.27, -.42], [.36, -.1]], '#c23a2b'); pen.area(g, [[-.31, -.1], [-.24, -.37], [.24, -.37], [.31, -.1]], '#bfe0f0');
    pen.box(g, -.5, -.13, 1, .37, .1, '#d8483c'); pen.box(g, -.2, .02, .4, .12, .03, '#3a2320');
    for (const q of [-.36, .36]) { oval(g, q, .02, .09, .055, '#fff6cf'); } pen.box(g, -.12, .16, .24, .06, .01, '#fff');
    g.restore();
  };
  const carScene = (g, w, h, m) => {
    const {small, A, fs} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 4 : 16), H = h - top - (small ? 10 : 28), gap = small ? 8 : 22, W = (x1 - x0 - gap) / 2, px = small ? 13 : 16, f = -.6, d = 15, e = 1, w0 = .17;
    pen.fade(g, 0, 0, w, h, '#e8eef4', '#f8fafb');
    [[0, '평면 거울이라면', M.span(0, w0, e), 2 * Math.atan(.9 / (d + e)) * 180 / PI, `${d} m 뒤`], [1, '볼록한 옆 거울', M.span(f, w0, e), 2 * Math.atan(.9 / (M.seems(f, d, e) + e)) * 180 / PI, `${num(M.seems(f, d, e))} m 뒤인 듯`]].forEach(([i, t, deg, ang, t2]) => {
      const x = x0 + i * (W + gap), hh = min(H - (small ? 40 : 88), W * .74), y = top + (small ? 24 : 44), b = small ? 6 : 13;
      g.save(); g.shadowColor = 'rgba(30,40,60,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 5;
      g.beginPath(); g.moveTo(x + W * .1, y); g.lineTo(x + W * .94, y); g.quadraticCurveTo(x + W, y, x + W, y + hh * .2); g.lineTo(x + W * .97, y + hh * .84); g.quadraticCurveTo(x + W * .96, y + hh, x + W * .84, y + hh); g.lineTo(x + W * .12, y + hh); g.quadraticCurveTo(x, y + hh, x, y + hh * .82); g.lineTo(x, y + hh * .16); g.quadraticCurveTo(x, y, x + W * .1, y); g.closePath(); g.fillStyle = '#2d3741'; g.fill(); g.restore();
      g.save(); g.beginPath(); g.roundRect(x + b, y + b, W - 2 * b, hh - 2 * b, [W * .07, W * .05, W * .1, W * .1]); g.clip();
      road(g, m, x + b, y + b, W - 2 * b, hh - 2 * b, deg, ang);
      if (i && !small) pen.text(g, '사물이 거울에 보이는 것보다 가까이 있음', x + W / 2, y + hh - b - 16, clamp(W / 26, 11, 14), {halo: 0, c: 'rgba(255,255,255,.92)', w: 600});
      g.restore();
      pen.text(g, t, x + W / 2, top + (small ? 11 : 20), small ? 13.5 : 18, {halo: 0, w: 600, c: i ? IMG : C.ink});
      pen.chip(g, t2, x + W / 2, y + hh + (small ? 14 : 28), fs, {c: i ? IMG : OBJT, W: w});
    });
    veil(g, m, h);
  };

  /* ══ 편의점을 위에서 본 모습 ══ */
  const shop = (g, w, h, m) => {
    const {small, A, fs} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 2 : 8), H = h - top - (small ? 8 : 22), gap = small ? 8 : 22, W = (x1 - x0 - gap) / 2;
    pen.fade(g, 0, 0, w, h, '#eef1f5', '#fafbfc');
    [[0, '평면 거울', 0], [1, '볼록 거울', -.525]].forEach(([i, t, f]) => {
      const x = x0 + i * (W + gap), y = top + (small ? 20 : 38), hh = H - (small ? 20 : 38), u = hh / 5, cx = x + W / 2, ey = y + 3.5 * u, deg = M.span(f, .595, 3.5), sl = tan(deg * PI / 360), sw = still ? 1 : ease((m.t - .4) / 1.4);
      card(g, x, y, W, hh, small ? 7 : 12); g.save(); g.beginPath(); g.roundRect(x, y, W, hh, small ? 7 : 12); g.clip();
      pen.box(g, x, y, W, hh, 0, '#f4efe4'); for (let a = 0; a < W / u + 1; a++) pen.line(g, [[x + a * u, y], [x + a * u, y + hh]], 'rgba(150,130,90,.12)', 1); for (let a = 0; a < 6; a++) pen.line(g, [[x, y + a * u], [x + W, y + a * u]], 'rgba(150,130,90,.12)', 1);
      /* 거울에 비쳐 보이는 곳 */
      const p = .3 * u, D = hh, my = y + u * .1;
      pen.area(g, [[cx - p, my], [cx + p, my], [cx + p + D * sl * sw, my + D], [cx - p - D * sl * sw, my + D]], 'rgba(250,205,80,.45)');
      /* 진열대: 세로로 넷 */
      const col = ['#e7a08f', '#8fbfe0', '#a9cf97', '#f2cf72', '#c9a6d8'], sh = [-2.35, -1.25, 1.25, 2.35].map(q => cx + q * min(u, W / 6));
      sh.forEach((q, a) => { const bw = min(u, W / 6) * .5; pen.box(g, q - bw / 2, y + u * 1.15, bw, u * 2.1, 3, '#c9b08a'); for (let j = 0; j < 7; j++) for (const e of [-1, 1]) pen.box(g, q + (e < 0 ? -bw / 2 + 1.5 : 1), y + u * (1.2 + j * .29), bw / 2 - 2.5, u * .23, 2, col[(a * 3 + j + (e > 0 ? 2 : 0)) % 5]); });
      /* 거울 */
      const bow = f ? u * .13 : 0; g.beginPath(); g.moveTo(cx - p, y + 1); g.quadraticCurveTo(cx, y + 1 + bow * 2 + (f ? 0 : 1), cx + p, y + 1); g.lineTo(cx + p, y - 3); g.lineTo(cx - p, y - 3); g.closePath(); g.fillStyle = '#9db2c8'; g.fill(); g.strokeStyle = '#4f7da8'; g.lineWidth = small ? 3 : 5; g.beginPath(); g.moveTo(cx - p, y + 2); g.quadraticCurveTo(cx, y + 2 + bow * 2, cx + p, y + 2); g.stroke();
      /* 점원과 손님 */
      const man = (X, Y, c, hair) => { oval(g, X, Y, u * .24, u * .15, c); pen.dot(g, X, Y, u * .115, hair); };
      pen.box(g, cx - u * .7, ey + u * .28, u * 1.4, u * .3, 4, '#b9c4ce'); man(cx, ey, '#3f7fb5', '#33261c');
      const cs = min(u, W / 6), who = [[-1.8, 2.9, '#d8483c'], [1.8, 2.5, '#7a4fa0'], [0, 1.9, '#2f8f6a']];
      for (const [a, b, c] of who) { const qx = cx + a * cs, ok = abs(qx - cx) < p + (b * u - .1 * u) * sl * sw; g.save(); if (!ok) g.globalAlpha = .32; man(qx, y + b * u, c, '#4b3526'); g.restore(); if (ok && a) ring(g, qx, y + b * u, u * .34, SEE, small ? 2 : 3); }
      g.restore();
      pen.text(g, small ? t : `천장에 단 ${t}`, x + (small ? W / 2 : 4), top + (small ? 9 : 18), small ? 13.5 : 17, {al: small ? 'center' : 'left', halo: 0, w: 600, c: i ? IMG : C.ink});
      pen.chip(g, `약 ${num(deg)}°`, small ? x + W - 4 : x + W, small ? y + 14 : top + 18, small ? 13 : fs, {al: 'right', c: SEE, W: w});
      if (!small) pen.text(g, '점원', cx, ey + u * .43, 13, {halo: 0, c: C.ink, w: 600});
    });
    veil(g, m, h);
  };

  /* ══ 2. 볼록 거울 ══ */
  const bump = {
    k: '볼록 거울', nick: '볼록 거울', vex: 1,
    s: {a: 30, R: 30}, b: {a: 30, R: 30}, act: 'a', cols: '1.1fr 1.15fr 1.15fr',
    n: {
      a: {i: 1, at: [0, 0], n: '물체까지의 거리', u: 'cm', min: 5, max: 60, step: 1, x0: 5, c: OBJ, t: OBJT},
      R: {i: 1, at: [0, 1], n: '거울의 반지름', u: 'cm', min: 20, max: 60, step: 10, x0: 20, c: CURVE},
      b: {at: [1, 0], n: '상까지의 거리', u: 'cm', d: 1, c: IMG, f: s => M.image(F(bump, s), s.a), fmt: v => trim(v, 1), tag: () => '', e: s => { const f = F(bump, s); return `−${tint(FOC, inv(f))} − ${tint(OBJT, inv(s.a))} = ${tint(IMG, '−' + inv(M.image(f, s.a)))}`; }},
      k: {at: [2, 0], n: '상의 크기', u: '배', d: 2, c: SIZE, f: s => abs(M.size(F(bump, s), s.a)), fmt: v => trim(v, 2), tag: () => '', lo: () => 0, hi: () => 1, e: s => `${tint(IMG, trim(abs(M.image(F(bump, s), s.a)), 1) + ' cm')} ÷ ${tint(OBJT, num(s.a) + ' cm')}, 바로`},
      v: {at: [2, 1], n: '보이는 범위', u: '°', d: 0, c: SEE, f: s => M.span(F(bump, s), 2 * MH, EYE), lo: () => 0, hi: () => 100, tag: () => '', e: () => `평면거울이면 ${num(M.span(0, 2 * MH, EYE))}°`},
    },
    l: [['a', 'b', '언제나 거울 뒤에'], ['R', 'b'], ['b', 'k'], ['R', 'v', '많이 휠수록 넓게']],
    steps: [
      {
        k: '예상', h: '숟가락을 뒤집어 볼록한<br>뒷면을 보면 얼굴은요?', p: '숟가락 안쪽에는 얼굴이 거꾸로 비쳤어요. 이번에는 같은 숟가락을 뒤집어서 볼록하게 나온 쪽을 봐요.',
        s: {a: 30, R: 30}, show: [], fix: 1, ui: {spo: 1}, ask: ['이번에도 거꾸로 선다', '바로 선 작은 얼굴이다', '바로 선 큰 얼굴이다'],
        a: {h: '바로 선<br>작은 얼굴이에요', show: [], ui: {spo: 1, back: 1}, p: ['안쪽과 달리 뒷면에서는 얼굴이 바로 서요. 멀리 떨어져도 뒤집히지 않아요.', '맞아요. 멀리 떨어져도 뒤집히지 않고 작아지기만 해요. 왜 그런지 빛을 따라가 볼까요?', '바로 서는 것은 맞아요. 크게 보이는 것은 안쪽을 아주 가까이에서 볼 때뿐이에요.']},
        go: '왜 다를까요?',
      },
      {
        k: '퍼짐', h: '볼록 거울의 초점은<br>거울 뒤에 있어요', p: '나란히 들어온 빛이 되돌아가면서 퍼져요. 퍼진 빛을 거꾸로 이어 보면 거울 뒤 한 점에서 만나요. 여기도 반지름의 절반이라 15 cm예요. 뒤쪽이니 <b>−15 cm</b>로 적어요.',
        s: {a: 30, R: 30}, show: [], lit: ['R'], fix: 1, ui: {many: 1, hide: 1},
      },
      {
        k: '세 줄기', h: '세 줄기를 뒤로 이으면<br>거울 뒤에서 만나요', p: '빛은 거울 앞에서 퍼지기만 해요. 거꾸로 이은 점선 셋이 10 cm 뒤에서 만나고, 거기에 바로 선 작은 오리가 보여요. 식은 그대로 쓰고 부호만 붙여요. −1/15 − 1/30 = −1/10',
        s: {a: 30, R: 30}, show: ['b'], lit: ['a', 'R', 'b'], fix: 1, ui: {seq: 1},
      },
      {
        k: '멀어지기', h: '오리를 60 cm까지<br>멀리 밀어 보세요', p: '오목 거울이라면 상이 뒤집히고 멀리 달아났어요. 볼록 거울의 상은 어디까지 갈까요? 아래 손잡이를 왼쪽으로 끌어 보세요.',
        s: {a: 12, R: 30}, b: {a: 12, R: 30}, show: ['b', 'k'], fix: ['R'], ui: {two: 1, k: 1, zone: 1}, need: m => !m.tw && m.s.a > 54,
        a: {h: '아무리 멀어져도<br>초점을 넘지 못해요', show: ['b', 'k'], ui: {two: 1, k: 1, zone: 1}, p: '상은 언제나 거울과 초점 사이의 좁은 자리에 있어요. 그래서 늘 바로 서고, 늘 작아요. 먼 것일수록 더 작아요.'},
      },
      {
        k: '옆 거울', h: '작게 비친 차는<br>보이는 것보다 가까워요', p: '15 m 뒤의 차가 반지름 1.2 m인 옆 거울에는 평면 거울의 0.4배쯤으로 작게 비쳐요. 눈은 작은 것을 멀다고 여기니 40 m쯤 뒤에 있는 것처럼 느껴요.',
        s: {a: 30, R: 30}, show: ['b', 'k'], lit: [], fix: 1, ui: {car: 1},
      },
      {
        k: '넓게', h: '작게 비추는 대신<br>넓은 곳을 보여 줘요', p: '점원이 거울로 볼 수 있는 곳이 노란 자리예요. 폭 60 cm쯤인 거울을 볼록하게 바꾸면 진열대 사이의 손님까지 보여요. 편의점과 굽은 길의 거울이 볼록한 까닭이에요.',
        s: {a: 30, R: 30}, lit: ['R', 'v'], fix: 1, ui: {shop: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.a)} cm 앞에 두면<br>바로 선 ${trim(abs(M.size(F(bump, s), s.a)), 2)}배 상이에요`, p: '반지름을 줄여 많이 휠수록 상은 작아지고 노란 범위는 넓어져요. 노란 범위는 1 m 앞에서 볼 때예요. <b>1/a + 1/b = 1/f</b>',
        s: {a: 45, R: 30}, b: {a: 30, R: 30}, ui: {two: 1, k: 1, fan: 1, view: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '60 cm 앞에 둔 오리의 상은<br>어디에 있을까요?', p: '반지름이 40 cm인 볼록 거울이에요. 초점은 거울 뒤 20 cm에 있으니 f = −20 cm예요.',
            s: {a: 60, R: 40}, b: {a: 60, R: 40}, show: [], fix: 1, ui: {F: 1}, after: {two: 1, view: 1, meas: 1}, ask: ['거울 뒤 15 cm', '거울 뒤 30 cm', '거울 뒤 40 cm'], ok: 0,
            yes: '맞았어요. 거울 뒤 15 cm예요', yp: '−1/20 − 1/60 = −3/60 − 1/60 = −4/60 = −1/15이에요. 크기는 15 ÷ 60, 곧 4분의 1배로 바로 서요.',
            why: ['', '1/20에서 1/60을 뺀 값이에요. 초점이 뒤에 있어서 1/20에도 −가 붙어요.', '60에서 20을 뺀 값이에요. 볼록 거울의 상은 초점보다 멀리 갈 수 없어요.'],
          },
          {
            h: '상이 딱 절반 크기가 되게<br>오리를 옮겨 보세요', p: '반지름이 30 cm인 볼록 거울이에요. 초점은 거울 뒤 15 cm에 있어요. 자리를 정하고 확인해 보세요.',
            s: {a: 40, R: 30}, b: {a: 40, R: 30}, show: [], fix: ['R'], ui: {k: 1, F: 1}, btn: '확인하기', after: {two: 1, view: 1, k: 0},
            ok: m => m.s.a === 15, yes: '맞았어요. 15 cm예요', yp: '절반 크기면 b = −a/2예요. 1/a − 2/a = −1/a = −1/15이니 a = 15 cm예요. 볼록 거울에서는 초점 거리만큼 떨어지면 언제나 절반 크기예요.',
            no: ({s}) => `${trim(abs(M.size(-15, s.a)), 2)}배예요. ${s.a > 15 ? '더 다가가야 커져요.' : '조금 더 물러나 보세요.'}`,
          },
          {
            h: '볼록 거울을 점점 펴서<br>평평하게 만들면 상은 어디로?', p: '오리는 거울 앞 30 cm에 그대로 있어요. 지금 상은 거울 뒤 10 cm에 3분의 1 크기로 있어요.',
            s: {a: 30, R: 30}, b: {a: 30, R: 30}, show: [], keep: 1, fix: 1, ui: {two: 1}, after: {flat: 1, meas: 1}, then: m => { m.t = still ? 9 : 0; }, ask: ['거울 뒤 30 cm로 물러난다', '거울에 바짝 붙는다', '거울 앞으로 나온다'], ok: 0,
            yes: '맞았어요. 같은 거리만큼 뒤로 가요', yp: '평평한 거울은 반지름이 끝없이 큰 거울이에요. 1/f가 0이 되니 1/b = −1/30, 크기는 1배예요. 우리가 날마다 보는 거울의 모습이지요.',
            why: ['', '바짝 붙는 것은 더 많이 휘었을 때예요. 펴면 초점은 멀어질까요, 가까워질까요?', '빛이 퍼져 나가는 동안에는 상이 거울 앞으로 나올 수 없어요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo(m, bump); return [{id: 'a', x: G.X(m.s.a), y: G.yb - (m.small ? 1 : 2), r: 34}]; },
    pull(m, id, x) { const G = geo(m, bump); m.set({a: clamp(round((G.xv - x) / G.z), 5, 60)}, 'a'); },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.spo) return twoSpoons(g, w, h, m);
      if (ui.car) return carScene(g, w, h, m);
      if (ui.shop) return shop(g, w, h, m);
      bench(g, w, h, m, bump);
    },
  };
  for (const P of [cave, bump]) P.n.b.pic = broken(P);
  Flow.add('G3-01', {parts: [cave, bump]});
})();
