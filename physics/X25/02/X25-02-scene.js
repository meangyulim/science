/* X25-02 경계면의 반사율: ① 유리창에서 되돌아오는 빛 ② 굴절률이 같으면 사라지는 유리.
   파와 광선은 모두 모형의 식으로 그리고, 파장과 빠르기만 화면에 맞게 키우고 늦췄다. 계산은 X25-02-model.js (수직으로 들어온 빛) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X25_02;
  const {min, max, abs, round, floor, ceil, PI, cos, sin, sqrt, hypot, atan2, exp} = Math, TAU = 2 * PI;
  const IN = C.orange, INT = C.orangeT, RE = C.plum, TR = C.blue, RI = C.red, TI = '#2a7f86', N1 = '#55636f', N2 = C.green, OK = C.green;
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
  const room = (g, w, h) => pen.fade(g, 0, 0, w, h, '#ebe7f5', '#faf9fd');
  const T = (g, t, x, y, px, c, o = {}) => pen.text(g, t, x, y, px, {halo: 0, w: 600, c, ...o});
  const rgb = (a, b, k) => `rgb(${a.map((v, i) => round(mix(v, b[i], clamp(k, 0, 1)))).join()})`;
  /* 굴절률이 클수록 진한 푸른빛 */
  const glass = n => `rgba(84,128,196,${(clamp((n - 1) / 1.6, 0, 1) * .5).toFixed(3)})`;
  const pc = v => (v >= 9.95 ? num(v) : trim(v, v < 1 ? 2 : 1)), sg = (x, d = 2) => trim(x, d).replace('-', '−');
  /* 빛 덩어리 하나 */
  const pack = (g, x, y, a, L, A, c, w, al = 1) => {
    if (al <= .02) return; const ca = cos(a), sa = sin(a), P = [];
    for (let i = 0; i <= 22; i++) { const u = -1 + i / 11, X = u * L / 2, Y = A * exp(-u * u * 3.2) * sin(u * PI * 3.2); P.push([x + X * ca - Y * sa, y + X * sa + Y * ca]); }
    g.save(); g.globalAlpha *= al; pen.line(g, P, c, w); const q = L / 2 + w * 2.4, z = w * 1.9, tip = (d, e) => [x + d * ca - e * sa, y + d * sa + e * ca]; pen.area(g, [tip(q, 0), tip(q - z * 1.7, -z), tip(q - z * 1.7, z)], c); g.restore();
  };

  /* ══ 1. 유리창 ══ */
  /* 사람: k = 0 뒷모습, 1 유리에 비친 앞모습. wv 는 흔드는 손 */
  const person = (g, x, y, s, k, wv) => {
    const P = (a, b) => [x + a * s, y + b * s], d = 1; /* 거울상이라 든 손은 같은 쪽에 비친다 */
    pen.area(g, [P(-.62, 1.5), P(-.56, .72), P(-.3, .52), P(.3, .52), P(.56, .72), P(.62, 1.5)], '#3f8f8a'); pen.line(g, [P(d * .5, .8), P(d * .86, .5), P(d * (.84 + .1 * wv), -.02)], '#3f8f8a', s * .2); pen.dot(g, ...P(d * (.85 + .12 * wv), -.12), s * .12, '#eec39f');
    pen.box(g, x - .13 * s, y + .3 * s, .26 * s, .3 * s, .08 * s, '#e2b28c'); pen.dot(g, x, y, s * .44, k ? '#f0c7a4' : '#4a3428');
    if (k) { g.beginPath(); g.arc(x, y - .05 * s, .46 * s, PI * .96, PI * 2.04); g.quadraticCurveTo(x + .1 * s, y - .34 * s, x - .4 * s, y - .05 * s); g.fillStyle = '#4a3428'; g.fill(); for (const q of [-1, 1]) pen.dot(g, ...P(q * .16, .03), s * .042, '#33241b'); g.beginPath(); g.arc(x, y + .1 * s, .15 * s, .25 * PI, .75 * PI); g.strokeStyle = '#a4593f'; g.lineWidth = max(1, s * .035); g.lineCap = 'round'; g.stroke(); }
    else { g.beginPath(); g.ellipse(x, y + .12 * s, .42 * s, .42 * s, 0, 0, 7); g.fillStyle = '#4a3428'; g.fill(); pen.line(g, [P(-.2, -.25), P(-.26, .25)], 'rgba(255,255,255,.14)', s * .07); }
  };
  const night = (g, w, h, m) => {
    const {small, t, ui} = m, [B, Q] = cut(m, 1.85, 1), on = ui.win === 2, px = small ? 13 : 16, D = still ? 0 : key(t, [[0, 1], [1.1, 1], [3.7, 0], [6.6, 0], [8.4, 1]]), out = 10 ** (-2.2 * (1 - D)), ref = .06, al = ref / (out + ref), wv = still ? .5 : sin(t * 4);
    sheet(g, B, small, '#e7d9c3'); inside(g, B, small, () => {
      pen.fade(g, B.x, B.y, B.w, B.h, '#efe3cf', '#dccab0'); const f = small ? 8 : 16, V = {x: B.x + B.w * .08, y: B.y + B.h * (small ? .1 : .09), w: B.w * .84, h: B.h * .74}; pen.box(g, V.x - f, V.y - f, V.w + 2 * f, V.h + 2 * f, 4, '#fbf7ef'); g.save(); g.beginPath(); g.rect(V.x, V.y, V.w, V.h); g.clip();
      const L = (a, b) => rgb(b, a, D); pen.fade(g, V.x, V.y, V.w, V.h, L([116, 184, 238], [7, 12, 32]), L([222, 240, 250], [26, 34, 68])); pen.dot(g, V.x + V.w * .8, V.y + V.h * mix(.95, .2, D), V.h * .075, '#ffe08a'); if (D < .5) for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(235,240,255,${(1 - 2 * D) * .8})`; g.fillRect(V.x + V.w * ((i * .377) % 1), V.y + V.h * ((i * .23) % .45), 1.6, 1.6); }
      const hill = (y, k, c) => pen.area(g, [[V.x, V.y + V.h], ...Array.from({length: 25}, (_, i) => [V.x + V.w * i / 24, V.y + V.h * (y + .05 * sin(i * .5 + k) + .03 * sin(i * .9 + 2 * k))]), [V.x + V.w, V.y + V.h]], c); hill(.66, 1, L([150, 196, 160], [18, 28, 44])); hill(.8, 3, L([104, 166, 112], [12, 21, 32]));
      [[.1, .2, .13], [.28, .15, .1], [.62, .24, .12], [.86, .17, .12]].forEach(([x, hh, ww], i) => { const X = V.x + V.w * x, W = V.w * ww, H = V.h * hh, Y = V.y + V.h * .84 - H; g.fillStyle = L([[228, 196, 170], [214, 208, 226], [236, 222, 186], [206, 218, 224]][i], [20, 26, 44]); g.fillRect(X, Y, W, H + V.h * .2); pen.area(g, [[X - W * .08, Y], [X + W / 2, Y - H * .4], [X + W * 1.08, Y]], L([188, 104, 84], [14, 18, 34])); for (let a = 0; a < 2; a++) { g.fillStyle = D < .45 ? `rgba(255,214,120,${1 - 2 * D})` : 'rgba(110,140,165,.7)'; g.fillRect(X + W * (.18 + .4 * a), Y + H * .22, W * .22, H * .2); } });
      /* 유리에 비친 나와 전등: 되돌아온 빛은 늘 같지만 바깥 빛에 견준 몫이 달라진다 */
      g.globalAlpha = al * .86; const s = V.h * .34; person(g, V.x + V.w * .22, V.y + V.h * .46, s, 1, wv); const z = g.createRadialGradient(V.x + V.w * .07, V.y + V.h * .22, 1, V.x + V.w * .07, V.y + V.h * .22, V.h * .28); z.addColorStop(0, 'rgba(255,226,150,.95)'); z.addColorStop(1, 'rgba(255,226,150,0)'); pen.dot(g, V.x + V.w * .07, V.y + V.h * .22, V.h * .28, z); g.restore();
      for (const q of [.5]) { pen.box(g, V.x + V.w * q - f * .3, V.y, f * .6, V.h, 1, '#fbf7ef'); } pen.box(g, V.x - f * 1.7, V.y + V.h + f * .7, V.w + f * 3.4, f * 1.1, 3, '#f4ecdd'); pen.line(g, [[V.x - f * 1.7, V.y + V.h + f * 1.8], [V.x + V.w + f * 1.7, V.y + V.h + f * 1.8]], '#c9b594', 1.5);
      person(g, B.x + B.w * .72, B.y + B.h * .66, B.h * .3, 0, wv);
    });
    sheet(g, Q, small); const bx = Q.x + Q.w * .5, bw = Q.w * (small ? .36 : .34), y0 = Q.y + Q.h - (small ? 14 : 30), y1 = Q.y + (small ? 54 : 92), c1 = '#6fa9dc', c2 = '#3f8f8a';
    T(g, small ? '눈에 들어온' : '눈에 들어오는', bx, Q.y + (small ? 14 : 28), px, C.ink); T(g, '빛의 몫', bx, Q.y + (small ? 31 : 52), px, C.ink); pen.box(g, bx - bw / 2 - 2, y1 - 2, bw + 4, y0 - y1 + 4, 5, '#dfe5ec');
    if (!on) { T(g, '?', bx, (y0 + y1) / 2, small ? 30 : 52, C.soft); return; }
    const k = out / (out + ref), ym = mix(y0, y1, k); g.fillStyle = c1; g.fillRect(bx - bw / 2, ym, bw, y0 - ym); g.fillStyle = c2; g.fillRect(bx - bw / 2, y1, bw, ym - y1); if (y0 - ym > 34) { T(g, '바깥', bx, (y0 + ym) / 2, px, '#fff'); } if (ym - y1 > 34) T(g, '내 모습', bx, (ym + y1) / 2, px, '#fff');
  };
  /* 되돌아오는 파가 있을 때와 없을 때, 경계에서 이어지는지 */
  const join = (g, w, h, m) => {
    const B = stage(m), {small, t} = m, px = small ? 13 : 16, q = still ? 1 : key(t, [[0, 0], [3.1, 0], [4.5, 1], [8.8, 1], [9.6, 0]]), ph = still ? .5 : t * TAU / 2.7, xb = B.x + B.w * .5, K = TAU / (B.w * (small ? .25 : .23)), a = 1, b = 1.5, ra = -.2 * q, ta = 1 - .2 * q;
    sheet(g, B, small); inside(g, B, small, () => {
      g.fillStyle = glass(1.9); g.fillRect(xb, B.y, B.w / 2, B.h); pen.line(g, [[xb, B.y], [xb, B.y + B.h]], '#5b7cb0', small ? 1.6 : 2.4); T(g, '공기', B.x + B.w * .25, B.y + (small ? 12 : 22), px, N1); T(g, small ? '유리' : '유리 1.5', B.x + B.w * .75, B.y + (small ? 12 : 22), px, '#2c4f8c');
      const U = B.h * .117, Y = [B.y + B.h * .3, B.y + B.h * .775], yc = [B.y + (small ? 15 : 24), B.y + B.h * .505];
      [['E', '전기장', IN, INT], ['B', '자기장', '#3f78d6', C.blue]].forEach(([id, n, c, ct], i) => {
        const y0 = Y[i], lft = [], rgt = [], f = x => M.field(x, ph, a, b, K, ra, ta)[id]; pen.line(g, [[B.x + 8, y0], [B.x + B.w - 8, y0]], '#c5ccd6', 1.3);
        for (let x = B.x; x < xb; x += 3) lft.push([x, y0 - U * f(x - xb)]); const e0 = f(0), e1 = f(1e-9); lft.push([xb, y0 - U * e0]); rgt.push([xb, y0 - U * e1]); for (let x = xb + 3; x <= B.x + B.w; x += 3) rgt.push([x, y0 - U * f(x - xb)]);
        for (const L of [lft, rgt]) { pen.area(g, [[L[0][0], y0], ...L, [L[L.length - 1][0], y0]], i ? 'rgba(63,120,214,.13)' : 'rgba(217,100,12,.13)'); pen.line(g, L, c, small ? 2.4 : 4); }
        const bad = i && q < .55; if (abs(e1 - e0) * U > 2) { pen.line(g, [[xb, y0 - U * e0], [xb, y0 - U * e1]], RI, small ? 4 : 7); } pen.dot(g, xb, y0 - U * e0, small ? 3.6 : 6, bad ? RI : OK); pen.dot(g, xb, y0 - U * e1, small ? 3.6 : 6, bad ? RI : OK);
        pen.chip(g, n, B.x + (small ? 6 : 14), yc[i], px, {al: 'left', c: ct}); pen.chip(g, bad ? '끊겨요' : '이어져요', B.x + B.w - (small ? 6 : 14), yc[i], px, {al: 'right', c: bad ? RI : OK, W: w});
      });
      pen.chip(g, q < .5 ? (small ? '되돌아오는 파 없음' : '되돌아오는 파가 없다면') : small ? '되돌아오는 파 있음' : '되돌아오는 파가 있으면', xb, yc[1], px, {c: q < .5 ? C.soft : RE, W: w});
    });
  };
  /* 세 화살표 맞추기: 되돌아온 진폭 x 를 바꾸며 두 조건을 본다 */
  const fit = (g, w, h, m) => {
    const {small, t} = m, px = small ? 13 : 16, x = still ? -.2 : key(t, [[0, 0], [1, 0], [3, -.36], [4.6, -.2], [8.6, -.2], [9.6, 0]]), V = M.match(x, 1, 1.5), good = abs(x + .2) < .004;
    cut(m, 1, 1).forEach((B, i) => {
      const y0 = B.y + B.h - (small ? 30 : 56), yc = B.y + (small ? 33 : 60), U = (y0 - yc - (small ? 15 : 26)) / 1.5, xb = B.x + B.w * .62, x1 = B.x + B.w * (small ? .17 : .2), x2 = B.x + B.w * (small ? .45 : .42), x3 = B.x + B.w * .8, Y = v => y0 - U * v, lw = small ? 6 : 11, [l, r] = i ? V.B : V.E, ok = i ? good : 1;
      sheet(g, B, small); inside(g, B, small, () => { g.fillStyle = glass(1.9); g.fillRect(xb, B.y, B.w, B.h); pen.line(g, [[xb, B.y], [xb, B.y + B.h]], '#5b7cb0', small ? 1.4 : 2); });
      T(g, i ? (small ? '자기장 (n × E)' : '자기장 조건 (n × E)') : small ? '전기장' : '전기장 조건', B.x + (small ? 7 : 16), B.y + (small ? 12 : 22), px, i ? C.blue : INT, {al: 'left', halo: 3}); pen.line(g, [[B.x + 8, y0], [B.x + B.w - 8, y0]], '#aab4c0', 1.6);
      pen.line(g, [[x1, Y(1)], [x2 + lw, Y(1)]], 'rgba(120,130,145,.7)', 1.3, [4, 4]); force(g, x1, y0, x1, Y(1), IN, lw); force(g, x2, Y(1), x2, Y(l), RE, lw); if (abs(l - 1) < .02) pen.dot(g, x2, Y(1), small ? 3 : 5, RE); force(g, x3, y0, x3, Y(r), TR, lw);
      pen.line(g, [[x2 - lw, Y(l)], [xb, Y(l)]], ok ? OK : RI, small ? 2 : 3, ok ? 0 : [6, 4]); pen.line(g, [[xb, Y(r)], [x3 + lw, Y(r)]], ok ? OK : RI, small ? 2 : 3, ok ? 0 : [6, 4]); if (!ok) pen.span(g, xb, Y(l), xb, Y(r), RI, small ? 2.4 : 4, small ? 4 : 7);
      const yn = y0 + (small ? 15 : 27); T(g, '들어온', x1, yn, px, INT); T(g, '되돌아온', x2, yn, px, RE); T(g, '지나간', x3, yn, px, TR);
      const a = i ? `1 + ${trim(-x, 2) || 0}` : `1 − ${trim(-x, 2) || 0}`, s = trim(1 + x, 2), z = v => (small ? v.replace(/ /g, '') : v); pen.chip(g, z(`${a} = ${trim(l, 2)}`), B.x + B.w * .31, yc, px, {c: ok ? OK : RI}); pen.chip(g, z(i ? `1.5 × ${s}${small ? '' : ` = ${trim(r, 2)}`}` : s), B.x + B.w * .81, yc, px, {c: ok ? OK : RI, W: w});
    });
  };
  /* 뒤집히는 되돌아온 파 */
  const flip = (g, w, h, m) => {
    const B = stage(m), {small, t} = m, px = small ? 13 : 16, gap = small ? 6 : 14, H = (B.h - gap) / 2, T0 = 7.2, x = still ? 5 : t % T0, hit = 2.5, W = B.w, v = W * .17, sg = .36, al = still ? 1 : min(1, x / .25, (T0 - x) / .3);
    [[1, 1.5], [1.5, 1]].forEach(([a, b], i) => {
      const Q = {x: B.x, y: B.y + i * (H + gap), w: W, h: H}, xb = Q.x + W * .5, y0 = Q.y + H * .71, U = H * (small ? .33 : .34), u = min(x - hit, 1.95), f = q => exp(-((q / sg) ** 2)), L = [], R = [], r = M.r(a, b), tt = M.t(a, b), va = v / a * 1.2, vb = v / b * 1.2; sheet(g, Q, small);
      inside(g, Q, small, () => { g.fillStyle = glass(1.9); g.fillRect(i ? Q.x : xb, Q.y, W / 2, H); pen.line(g, [[xb, Q.y], [xb, Q.y + H]], '#5b7cb0', small ? 1.6 : 2.4); pen.line(g, [[Q.x + 8, y0], [Q.x + W - 8, y0]], '#c5ccd6', 1.3); g.save(); g.globalAlpha = al;
        for (let X = Q.x; X <= xb; X += 2.5) L.push([X, y0 - U * (f(u - (X - xb) / va) + r * f(u + (X - xb) / va))]); for (let X = xb; X <= Q.x + W; X += 2.5) R.push([X, y0 - U * tt * f(u - (X - xb) / vb)]); pen.area(g, [[L[0][0], y0], ...L, [xb, y0]], u < 0 ? 'rgba(217,100,12,.16)' : 'rgba(160,58,148,.2)'); pen.area(g, [[xb, y0], ...R, [Q.x + W, y0]], 'rgba(35,96,196,.16)'); pen.line(g, L, u < .25 ? IN : RE, small ? 2.6 : 4.4); pen.line(g, R, TR, small ? 2.6 : 4.4); g.restore();
        T(g, i ? '유리' : '공기', Q.x + (small ? 8 : 18), Q.y + H - (small ? 10 : 20), px, i ? '#2c4f8c' : N1, {al: 'left'}); T(g, i ? '공기' : '유리', Q.x + W - (small ? 8 : 18), Q.y + H - (small ? 10 : 20), px, i ? N1 : '#2c4f8c', {al: 'right'});
        if (u > .75) { const X = xb - va * u; pen.chip(g, i ? '그대로예요' : '뒤집혀요', max(X, Q.x + (small ? 40 : 60)), y0 - U * (small ? .78 : .68), px, {c: RE, W: w}); const X2 = xb + vb * u; if (X2 < Q.x + W - (small ? 40 : 60)) pen.chip(g, '지나간 파', X2, y0 - U * tt - (small ? 14 : 20), px, {c: TR, W: w}); } });
    });
  };
  /* 진폭의 제곱을 칸으로 센다 */
  const count = (g, w, h, m) => {
    const B = stage(m), {small, t, ui} = m, px = small ? 13 : 16, ask = ui.count === 2, done = ui.count === 3, T0 = 10, x = still ? (ask ? 0 : 9) : ask ? 0 : (done ? min(t, 9) : t % T0), c = min((B.w - (small ? 20 : 56)) / 36.5, (B.h - (small ? 76 : 150)) / 10), al = still || ask || done ? 1 : min(1, x / .2 + .999, (T0 - x) / .3), k = (a, b) => ease((x - a) / (b - a));
    sheet(g, B, small); const X = [B.x + (B.w - 36.5 * c) / 2 + c * 1.1, 0, 0], yt = B.y + max(0, (B.h - 10 * c - (small ? 76 : 138)) / 2); X[1] = X[0] + 11.9 * c; X[2] = X[1] + 11.9 * c; const yb = yt + (small ? 30 : 56) + 10 * c, lw = small ? 3.6 : 7;
    const grid = (x0, col) => { g.strokeStyle = '#e1e6ed'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= 10; i++) { g.moveTo(x0, yb - i * c); g.lineTo(x0 + col * c, yb - i * c); } for (let i = 0; i <= col; i++) { g.moveTo(x0 + i * c, yb); g.lineTo(x0 + i * c, yb - 10 * c); } g.stroke(); }, fill = (x0, nx, ny, col, a = 1) => { g.save(); g.globalAlpha *= a; g.fillStyle = col; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) g.fillRect(x0 + i * c + .8, yb - (j + 1) * c + .8, c - 1.6, c - 1.6); g.restore(); };
    const full = ask || done, a1 = full ? 1 : k(.7, 1.5), b1 = full ? 1 : k(1.6, 2.4), a2 = ask ? 1 : done ? 1 : k(3.2, 4), b2 = ask ? 0 : done ? k(.3, 1.2) : k(4.1, 5), c2 = ask ? 0 : done ? k(1.8, 2.8) : k(5.7, 6.7), cap = (x0, n, t1, t2, col, nx = 10) => { const mx = x0 + nx * c / 2; T(g, n, mx, yt + (small ? 13 : 28), px, col); T(g, t1, mx, yb + (small ? 13 : 24), px, C.soft, {w: 500}); T(g, t2, mx, yb + (small ? 31 : 52), small ? 14 : 20, col); };
    grid(X[0], 10); grid(X[1], 10); grid(X[2], 12); fill(X[0], 10, 10, '#e88a45'); force(g, X[0] - c * .55, yb, X[0] - c * .55, yb - 10 * c, IN, lw); cap(X[0], '들어온 빛', '진폭 1', '100칸', INT); cap(X[1], '되돌아온 빛', '진폭 0.2', b1 > .5 ? '4칸' : ' ', RE); cap(X[2], '지나간 빛', '진폭 0.8', ask ? '?' : c2 > .5 ? '96칸' : b2 > .5 ? '64칸' : ' ', TR, 12);
    g.save(); g.globalAlpha = al; if (a1 > 0) force(g, X[1] - c * .55, yb, X[1] - c * .55, yb - 2 * c * a1, RE, lw); if (b1 > 0) fill(X[1], 2, 2, RE, b1); if (a2 > 0) force(g, X[2] - c * .55, yb, X[2] - c * .55, yb - 8 * c * a2, TR, lw); if (b2 > 0) fill(X[2], 8, 8, '#4f86dc', b2); if (c2 > 0) { g.save(); g.beginPath(); g.rect(X[2] + 8 * c, yb - 10 * c, 4 * c * c2, 10 * c); g.clip(); fill(X[2], 12, 8, '#8fb4ee'); g.restore(); if (c2 > .9) T(g, small ? '× 1.5' : '유리라서 × 1.5', X[2] + (small ? 9.9 : 9) * c, yb - 9 * c, px, TR); } g.restore();
  };
  /* 빛 알갱이의 흐름. L 의 경계마다 정해진 번호의 알갱이가 되돌아온다. o: {x0, x1, face: [[x, 번호]], slow(x), n 줄} */
  const shower = (g, m, b, o) => {
    const {small} = m, V = small ? 62 : 118, n = o.n || (small ? 8 : 11), dt = small ? .82 : .62, t = (still ? 5 : m.t) + 30, r = small ? 2 : 3.2, seg = [[o.x0, 1]]; o.face.forEach((f, i) => seg.push([f[0], f[2]]));
    const reach = []; let acc = 0; for (let i = 0; i < seg.length; i++) { const X = i + 1 < seg.length ? seg[i + 1][0] : o.x1; reach.push([acc, seg[i][0], X, seg[i][1]]); acc += (X - seg[i][0]) * seg[i][1] / V; }
    const at = s => { for (const [a, x, X, q] of reach) { const d = (s - a) * V / q; if (x + d <= X) return x + d; } return null; }, when = i => reach[i + 1][0];
    for (let i = 0; i < n; i++) { const y = b.y + b.h * (i + .5) / n, off = (i * .618) % 1 * dt, k0 = floor((t - off) / dt); for (let j = k0; j > k0 - 60 && j >= 0; j--) { const s = t - off - j * dt, id = (j * n + i * 7) % 25; let hit = -1; o.face.forEach((f, q) => { if (f[1].includes(id)) hit = q; });
      let x = null, bk = 0; if (hit >= 0 && s > when(hit)) { const s2 = 2 * when(hit) - s; if (s2 < 0) continue; x = at(s2); bk = 1; } else { x = at(s); if (x == null) break; } if (o.veil && x > o.veil) continue;
      const y2 = y + (bk ? r * 2.1 : 0); if (bk) { pen.line(g, [[x + (small ? 7 : 13), y2], [x, y2]], 'rgba(194,58,43,.4)', r); pen.dot(g, x, y2, r * 1.45, RI); } else { pen.line(g, [[x - (small ? 6 : 11), y2], [x, y2]], 'rgba(217,100,12,.32)', r * .9); pen.dot(g, x, y2, r, IN); } } }
  };
  const window2 = (g, w, h, m) => {
    const B = stage(m), {small} = m, px = small ? 13 : 16, x1 = B.x + B.w * (small ? .4 : .42), x2 = B.x + B.w * (small ? .58 : .56), b = {x: B.x, y: B.y + (small ? 34 : 66), w: B.w, h: B.h - (small ? 68 : 124)};
    sheet(g, B, small); inside(g, B, small, () => { const q = g.createLinearGradient(x1, 0, x2, 0); q.addColorStop(0, 'rgba(104,146,208,.42)'); q.addColorStop(.5, 'rgba(150,184,228,.26)'); q.addColorStop(1, 'rgba(104,146,208,.42)'); g.fillStyle = q; g.fillRect(x1, B.y, x2 - x1, B.h); for (const x of [x1, x2]) pen.line(g, [[x, B.y], [x, B.y + B.h]], '#5b7cb0', small ? 1.6 : 2.4); shower(g, m, b, {x0: B.x, x1: B.x + B.w, face: [[x1, [7], 1.5], [x2, [19], 1]]}); });
    const y = B.y + (small ? 15 : 30), y2 = B.y + B.h - (small ? 15 : 28); pen.chip(g, '들어온 빛 100%', B.x + (small ? 6 : 16), y, px, {al: 'left', c: INT}); pen.chip(g, '지나간 빛 92%', B.x + B.w - (small ? 6 : 16), y, px, {al: 'right', c: TI, W: w}); T(g, '유리', (x1 + x2) / 2, y, px, '#2c4f8c'); pen.chip(g, small ? '앞면 4%' : '앞면에서 4%', x1 - (small ? 4 : 10), y2, px, {al: 'right', c: RI}); pen.chip(g, small ? '뒷면 4%' : '뒷면에서 4%', x2 + (small ? 4 : 10), y2, px, {al: 'left', c: RI, W: w});
  };
  /* 굴절률 자: 손잡이 둘 */
  const MAT = [[1, '공기'], [1.33, '물'], [1.5, '유리'], [2.42, '다이아']];
  const ngeo = m => { const B = stage(m), {small} = m, l = B.x + (small ? 20 : 44), r = B.x + B.w - (small ? 20 : 44), y = B.y + B.h - (small ? 33 : 62); return {B, l, r, y, d: small ? 15 : 25, X: n => l + (r - l) * (n - 1) / 1.6, N: x => 1 + 1.6 * (x - l) / (r - l)}; };
  const border = (g, w, h, m) => {
    const {small, s, t, ui} = m, G = ngeo(m), {B} = G, px = small ? 13 : 16, a = s.n1, b = s.n2, xb = B.x + B.w * .5, ph = still ? .6 : t * TAU / 2.4, hid = ui.hide === 1, r = M.r(a, b), tt = M.t(a, b), Rv = M.R(a, b) * 100, wh = B.h * (small ? .5 : .55), y1 = B.y + wh * (small ? .35 : .32), y2 = B.y + wh * .85, U = wh * (small ? .145 : .155), K = TAU / (B.w * (small ? .15 : .13));
    sheet(g, B, small); inside(g, B, small, () => {
      g.fillStyle = glass(a); g.fillRect(B.x, B.y, B.w / 2, wh); g.fillStyle = glass(b); g.fillRect(xb, B.y, B.w / 2, wh); pen.line(g, [[xb, B.y], [xb, B.y + wh]], '#5b7cb0', small ? 1.6 : 2.4);
      const wave = (x0, x1, y, A, f, c) => { const L = []; for (let x = x0; x <= x1; x += 2.5) L.push([x, y - U * A * f(x - xb)]); pen.line(g, [[x0, y], [x1, y]], 'rgba(120,130,145,.35)', 1.2); pen.line(g, L, c, small ? 2.2 : 3.6); }, e = small ? 10 : 24;
      wave(B.x + e, xb, y1, 1, x => cos(K * a * x - ph), IN); pen.arrow(g, xb - (small ? 42 : 88), y1 - U * 1.5, xb - (small ? 14 : 30), y1 - U * 1.5, IN, small ? 2.4 : 4); if (!hid) { wave(B.x + e, xb, y2, r, x => cos(K * a * x + ph), RE); wave(xb, B.x + B.w - e, y1, tt, x => cos(K * b * x - ph), TR); if (abs(r) > .004) pen.arrow(g, xb - (small ? 14 : 30), y2 - U * 1.15, xb - (small ? 42 : 88), y2 - U * 1.15, RE, small ? 2.4 : 4); }
      T(g, '들어온 파', B.x + e, B.y + (small ? 11 : 20), px, INT, {al: 'left'}); if (!hid) { T(g, `되돌아온 파 ${sg(r)}`, B.x + e, y2 - U * (small ? 1.25 : 1.5), px, RE, {al: 'left'}); T(g, `지나간 파 ${sg(tt)}`, B.x + B.w - e, B.y + (small ? 11 : 20), px, TR, {al: 'right'}); } else T(g, '?', xb + B.w * .25, y1 + U * .4, small ? 30 : 52, TR);
    });
    const yb = B.y + wh + (small ? 9 : 22), bh = small ? 17 : 30, l = B.x + (small ? 10 : 24), W = B.w - (small ? 20 : 48); if (hid) { pen.box(g, l, yb, W, bh, 5, '#e6ebf1'); pen.box(g, l, yb, W * .09, bh, 4, RI); T(g, small ? '되돌아온 빛 9%' : '되돌아온 빛 9%가 되게 해 보세요', l + W * .09 + (small ? 7 : 14), yb + bh / 2, px, RI, {al: 'left'}); } else { pen.box(g, l, yb, W, bh, 5, '#4d9aa0'); if (Rv > .05) pen.box(g, l, yb, max(2, W * Rv / 100), bh, Rv > 2 ? 4 : 1, RI); T(g, `되돌아온 빛 ${pc(Rv)}%`, l + W * Rv / 100 + (small ? 7 : 14), yb + bh / 2, px, '#fff', {al: 'left'}); T(g, `지나간 빛 ${pc(100 - Rv)}%`, l + W - (small ? 7 : 14), yb + bh / 2, px, '#fff', {al: 'right'}); }
    pen.line(g, [[G.l, G.y], [G.r, G.y]], '#b4bdc8', small ? 3 : 5); for (const [n, q] of MAT) { const x = G.X(n); pen.line(g, [[x, G.y - 5], [x, G.y + 5]], '#7c8893', 2); if (abs(G.X(s.n2) - x) >= (small ? 28 : 42)) T(g, q, clamp(x, G.l - 4, G.r), G.y + (small ? 15 : 24), small ? 13 : 14, C.soft, {w: 500}); }
    for (const k of pane.knobs(m)) { const c = k.id === 'n1' ? N1 : N2; pen.line(g, [[k.x, G.y], [k.x, k.y]], c, 2); pen.knob(g, k.x, k.y, c, 'x', m.hot === k.id || m.hold === k.id, small ? 9 : 12); }
  };
  /* 들어갈 때와 나갈 때 */
  const inout = (g, w, h, m) => {
    const B = stage(m), {small, ui} = m, px = small ? 13 : 16, on = ui.inout === 2, gap = small ? 6 : 14, H = (B.h - gap) / 2;
    [0, 1].forEach(i => { const Q = {x: B.x, y: B.y + i * (H + gap), w: B.w, h: H}, xb = Q.x + Q.w * .5, b = {x: Q.x, y: Q.y + (small ? 24 : 44), w: Q.w, h: H - (small ? 30 : 56)}; sheet(g, Q, small); inside(g, Q, small, () => { g.fillStyle = glass(1.9); g.fillRect(i ? Q.x : xb, Q.y, Q.w / 2, H); pen.line(g, [[xb, Q.y], [xb, Q.y + H]], '#5b7cb0', small ? 1.6 : 2.4); shower(g, m, b, {x0: Q.x, x1: Q.x + Q.w, n: small ? 4 : 6, veil: i && !on ? xb - (small ? 20 : 50) : 0, face: [[xb, i && !on ? [] : i ? [11] : [7], i ? 1 / 1.5 : 1.5]]}); if (i && !on) T(g, '?', xb + Q.w * .2, Q.y + H * .56, small ? 30 : 52, RI); });
      T(g, i ? '유리 → 공기' : '공기 → 유리', Q.x + (small ? 8 : 18), Q.y + (small ? 12 : 22), px, '#2c4f8c', {al: 'left'}); if (!i || on) pen.chip(g, small ? '4%' : '되돌아온 빛 4%', xb - (small ? 8 : 16), Q.y + (small ? 13 : 24), px, {al: 'right', c: RI}); });
  };
  /* n₂ 가 아주 커지면 왼쪽은 제자리에서 흔들리고 경계의 전기장은 0 이 된다 */
  const limit = (g, w, h, m) => {
    const B = stage(m), {small, t, ui} = m, px = small ? 13 : 16, on = ui.limit === 2, n = on ? 1.5 * (still ? 200 : 133 ** ease((t - .5) / 4)) : 1.5, xb = B.x + B.w * .62, K = TAU / (B.w * .2), ph = still ? .4 : t * TAU / 2.5, r = M.r(1, n), y0 = B.y + B.h * .53, U = B.h * .18, L = [], R = [], top = [], bot = [];
    sheet(g, B, small); inside(g, B, small, () => { g.fillStyle = glass(1 + min(1.6, (n - 1) * .8)); g.fillRect(xb, B.y, B.w, B.h); pen.line(g, [[xb, B.y], [xb, B.y + B.h]], '#5b7cb0', small ? 2 : 3); pen.line(g, [[B.x + 8, y0], [B.x + B.w - 8, y0]], '#c5ccd6', 1.3);
      for (let x = B.x; x <= xb; x += 2.5) { const u = x - xb, e = sqrt(1 + r * r + 2 * r * cos(2 * K * u)); L.push([x, y0 - U * M.field(u, ph, 1, n, K).E]); top.push([x, y0 - U * e]); bot.push([x, y0 + U * e]); } const a = M.t(1, n), kk = K * min(n, 6); for (let x = xb; x <= B.x + B.w; x += 2) R.push([x, y0 - U * a * cos(kk * (x - xb) - ph)]);
      pen.line(g, top, 'rgba(217,100,12,.4)', 1.4, [5, 4]); pen.line(g, bot, 'rgba(217,100,12,.4)', 1.4, [5, 4]); pen.line(g, L, IN, small ? 2.6 : 4.4); pen.line(g, R, TR, small ? 2.4 : 4); pen.dot(g, xb, y0 - U * M.field(0, ph, 1, n, K).E, small ? 4.6 : 7.5, on ? OK : RI); });
    T(g, '공기', B.x + (small ? 8 : 18), B.y + (small ? 12 : 22), px, N1, {al: 'left'}); T(g, `n₂ = ${n < 9.95 ? num(n, 1) : num(n)}`, B.x + B.w - (small ? 8 : 18), B.y + (small ? 12 : 22), px, N2, {al: 'right'}); T(g, small ? '더한 전기장' : '들어온 파와 되돌아온 파를 더한 전기장', B.x + (small ? 8 : 18), B.y + B.h - (small ? 12 : 22), px, INT, {al: 'left'}); if (!on) T(g, '?', xb + (small ? 24 : 46), y0 - U * 1.5, small ? 28 : 48, RI); else if (n > 150) pen.chip(g, small ? '경계는 0' : '경계에서는 늘 0', xb - (small ? 6 : 12), y0 - U * 2.3, px, {al: 'right', c: OK});
  };

  const P4 = s => M.R(s.n1, s.n2) * 100, nf = x => trim(x, 2);
  const pane = {
    k: '유리창', nick: '유리창',
    s: {n1: 1, n2: 1.5}, b: {n1: 1, n2: 1.5}, act: 'n2', cols: '1.05fr 1.2fr 1.2fr',
    n: {
      n1: {i: 1, at: [0, 0], n: '왼쪽의 굴절률 n₁', d: 2, fmt: nf, min: 1, max: 2.6, step: .01, x0: 1, c: N1, tag: () => ''},
      n2: {i: 1, at: [0, 1], n: '오른쪽의 굴절률 n₂', d: 2, fmt: nf, min: 1, max: 2.6, step: .01, x0: 1, c: N2, tag: () => ''},
      r: {at: [1, 0], n: '되돌아온 전기장', un: () => '배', d: 2, fmt: x => sg(x), c: RE, f: s => M.r(s.n1, s.n2), lo: () => -.5, hi: () => .5, tag: () => '', e: s => `(${tint(N1, nf(s.n1))} − ${tint(N2, nf(s.n2))}) ÷ ${nf(s.n1 + s.n2)}`},
      t: {at: [1, 1], n: '지나간 전기장', un: () => '배', d: 2, fmt: nf, c: TR, f: s => M.t(s.n1, s.n2), lo: () => 0, hi: () => 1.5, tag: () => '', e: s => `2 × ${tint(N1, nf(s.n1))} ÷ ${nf(s.n1 + s.n2)}`},
      R: {at: [2, 0], n: '되돌아온 빛', u: '%', d: 1, fmt: pc, c: RI, f: P4, lo: () => 0, hi: () => 20, e: s => { const r = M.r(s.n1, s.n2); return r < -.004 ? `(${tint(RE, sg(r))})²` : `${tint(RE, sg(abs(r)))}²`; }},
      T: {at: [2, 1], n: '지나간 빛', u: '%', d: 1, fmt: pc, c: TI, f: s => 100 - P4(s), lo: () => 0, hi: () => 105, tag: () => '', e: s => `${tint(N2, nf(s.n2))} ÷ ${tint(N1, nf(s.n1))} × ${tint(TR, nf(M.t(s.n1, s.n2)))}²`},
    },
    l: [['n1', 'r', '굴절률의 차'], ['n2', 'r'], ['n1', 't'], ['n2', 't'], ['r', 'R', '제곱해요'], ['t', 'T', '제곱하고 굴절률의 비를 곱해요']],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; },
    steps: [
      {
        k: '예상', h: '낮에는 안 보이던 내 모습이<br>밤에는 왜 유리창에 비칠까요?', p: '방에는 늘 같은 전등을 켜 두었어요. 해가 지면 투명한 유리창에 내 모습이 나타나요.',
        show: [], fix: 1, ui: {win: 1}, ask: ['유리가 더 되돌려서', '밖이 어두워져서', '유리가 덜 투명해서'],
        a: {h: '되돌아오는 빛은 늘 같고<br>바깥 빛이 사라져요', show: [], ui: {win: 2}, p: ['유리가 되돌리는 몫은 낮이나 밤이나 같아요. 낮에는 훨씬 밝은 바깥 빛에 묻혀서 안 보일 뿐이에요.', '맞아요. 낮에는 바깥 빛에 묻혀 있었어요. 유리창 한 장은 빛의 8%쯤을 늘 되돌려 보내요. 그림의 밝기는 어림이에요.', '유리의 투명한 정도는 그대로예요. 달라진 것은 밖에서 들어오는 빛이에요.']},
        go: '왜 되돌아올까요?',
      },
      {
        k: '이어짐', h: '되돌아오는 파가 있어야<br>둘 다 끊기지 않아요', p: '경계에 나란한 전기장과 자기장은 경계에서 끊기지 않아야 해요. 그런데 유리 속에서는 같은 전기장에 1.5배의 자기장이 따라다녀요. 들어온 파와 지나간 파만으로는 둘을 함께 이을 수 없어요.',
        show: [], lit: [], fix: 1, ui: {join: 1},
      },
      {
        k: '맞추기', h: '되돌아온 파가 −0.2일 때<br>딱 맞아떨어져요', p: '전기장은 더하고, 방향이 뒤집힌 파의 자기장은 거꾸로 더해요. 되돌아온 진폭을 바꿔 보면 두 조건이 함께 맞는 값은 하나뿐이에요. <b>E<sub>I</sub> + E<sub>R</sub> = E<sub>T</sub>, n₁(E<sub>I</sub> − E<sub>R</sub>) = n₂E<sub>T</sub></b>',
        show: ['r', 't'], lit: ['n1', 'n2', 'r', 't'], fix: 1, ui: {fit: 1},
      },
      {
        k: '뒤집기', h: '굴절률이 큰 쪽으로 들어가면<br>뒤집혀서 되돌아와요', p: '공기에서 유리로 들어갈 때는 되돌아온 진폭이 −0.2, 유리에서 공기로 나갈 때는 +0.2예요. 무거운 줄에 부딪힌 파동이 뒤집히는 것과 같아요. 유리 속에서는 느려져서 파가 짧아져요.',
        show: ['r', 't'], lit: ['r'], fix: 1, ui: {flip: 1},
      },
      {
        k: '제곱', h: '진폭은 20%가 되돌아와도<br>빛은 4%예요', p: '빛의 세기는 진폭의 제곱이에요. 100칸 가운데 2 × 2 = 4칸이에요. 지나간 빛은 8 × 8 = 64칸인데, 유리 속에서는 같은 진폭이 1.5배의 빛을 날라서 96칸이 돼요. 4 + 96 = 100이에요.',
        show: ['r', 't', 'R', 'T'], lit: ['r', 't', 'R', 'T'], fix: 1, ui: {count: 1},
      },
      {
        k: '합치기', h: '유리창 한 장이면 두 면에서<br>8%쯤 되돌아와요', p: '들어갈 때 4%, 나갈 때 또 4%쯤이에요. 빛 25개 가운데 하나꼴로 되돌아와요. 이 8%가 밤마다 내 모습을 비춰요. 두 면 사이를 오가는 아주 적은 빛은 그리지 않았어요.',
        fix: 1, ui: {pane: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(s.n1 - s.n2) < .006 ? '굴절률이 같으면<br>경계가 없는 것과 같아요' : `되돌아온 빛은 ${pc(P4(s))}%이고<br>파는 ${s.n2 > s.n1 ? '뒤집혀요' : '뒤집히지 않아요'}`), p: '아래 자에서 두 손잡이를 끌어 보세요. 회색은 왼쪽, 초록은 오른쪽 물질이에요. <b>R = ((n₁ − n₂)/(n₁ + n₂))²</b>',
        s: {n1: 1, n2: 2.42}, b: {n1: 1, n2: 1.5}, ui: {free: 1, c: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '빛의 9%를 되돌려 보내는<br>물질을 찾아보세요', p: '공기에서 수직으로 들어간 빛의 9%가 한 면에서 되돌아왔어요. 이 물질의 굴절률은 얼마일까요?',
            s: {n1: 1, n2: 1.3}, b: {n1: 1, n2: 1.3}, act: 'n2', show: [], fix: ['n1'], ui: {free: 1, hide: 1, c: 1}, btn: '이 굴절률이에요', after: {hide: 0}, ok: ({s}) => abs(s.n2 - 1.857) < .025,
            yes: ({s}) => `맞았어요. 약 ${nf(s.n2)}이에요`, yp: '세기가 0.09이니 진폭은 0.3이에요. (n − 1) ÷ (n + 1) = 0.3을 풀면 n = 1.3 ÷ 0.7 ≈ 1.86이에요.',
            no: ({s}) => `이 물질이면 ${pc(P4(s))}%가 되돌아와요. ${P4(s) < 9 ? '굴절률의 차가 더 커야' : '굴절률의 차가 더 작아야'} 해요.`,
          },
          {
            h: '지나간 전기장이 0.8배면<br>지나간 빛은 몇 %일까요?', p: '공기에서 유리(1.5)로 수직으로 들어가요. 유리가 빛을 흡수하지는 않아요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {count: 2}, after: {count: 3}, then: m => { m.t = 0; }, ask: ['64%', '80%', '96%'], ok: 2,
            yes: '맞았어요. 96%예요', yp: '세기는 굴절률 × 진폭²에 비례해요. 1.5 × 0.8² = 0.96이에요. 되돌아온 4%와 더하면 꼭 100%가 돼요.',
            why: ['진폭만 제곱했어요. 되돌아온 4%와 더하면 100%가 될까요?', '진폭을 세기로 읽었어요. 세기는 진폭의 제곱에 비례해요.', ''],
          },
          {
            h: '유리에서 공기로 나갈 때는<br>몇 %가 되돌아올까요?', p: '공기에서 유리로 들어갈 때는 4%였어요. 이번에는 유리 속의 빛이 수직으로 나가요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {inout: 1}, after: {inout: 2}, then: m => { m.t = 0; }, ask: ['되돌아오지 않는다', '똑같이 4%', '1.5배인 6%'], ok: 1,
            yes: '맞았어요. 똑같이 4%예요', yp: '두 굴절률을 바꾸면 진폭이 −0.2에서 +0.2가 될 뿐이에요. 제곱하면 부호가 사라져서 반사율은 어느 쪽에서 들어가든 같아요.',
            why: ['굴절률이 작은 쪽으로 나가더라도 두 값이 다르면 경계예요. 진폭을 구해 보세요.', '', '세기에 1.5를 곱할 까닭이 없어요. (1.5 − 1) ÷ (1.5 + 1)을 제곱해 보세요.'],
          },
          {
            h: '오른쪽의 굴절률이 끝없이 크면<br>경계의 전기장은 어떻게 될까요?', p: '왼쪽은 공기예요. 붉은 점은 경계에서의 전기장이에요. 들어온 파와 되돌아온 파를 더한 값이에요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {limit: 1}, after: {limit: 2}, then: m => { m.t = 0; }, ask: ['두 배로 커진다', '들어온 파와 같아진다', '늘 0이 된다'], ok: 2,
            yes: '맞았어요. 늘 0이에요', yp: '(1 − n₂)/(1 + n₂)는 −1에 다가가요. 모두 뒤집혀 되돌아오니 경계에서 1 − 1 = 0이에요. 끝을 묶은 줄처럼 제자리에서 흔들리는 파가 생겨요.',
            why: ['되돌아온 파가 그대로라면 그래요. 굴절률이 큰 쪽에 부딪히면 어떻게 되돌아왔나요?', '되돌아온 파가 없을 때의 값이에요. 이때는 거의 모두 되돌아와요.', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const G = ngeo(m), {s} = m; return [...(m.ui.hide ? [] : [{id: 'n1', x: G.X(s.n1), y: G.y - G.d, r: m.small ? 22 : 30}]), {id: 'n2', x: G.X(s.n2), y: G.y + G.d, r: m.small ? 22 : 30}]; },
    pull(m, id, x) { const G = ngeo(m); m.mem.own = 1; m.set({[id]: clamp(round(G.N(x) * 100) / 100, 1, 2.6)}, id); },
    draw(g, w, h, m) { room(g, w, h); const {ui} = m; if (ui.win) night(g, w, h, m); else if (ui.join) join(g, w, h, m); else if (ui.fit) fit(g, w, h, m); else if (ui.flip) flip(g, w, h, m); else if (ui.count) count(g, w, h, m); else if (ui.pane) window2(g, w, h, m); else if (ui.inout) inout(g, w, h, m); else if (ui.limit) limit(g, w, h, m); else border(g, w, h, m); },
  };

  /* ══ 2. 숨는 유리 ══ */
  const LC = '#a67a12', FC = C.blue, NG = [1.47, 1.5, 2.42], NAME = ['유리 막대', '렌즈', '다이아몬드'], gi = s => clamp(round(s.g), 0, 2), ng = s => NG[gi(s)], R1 = s => M.R(s.nl, ng(s)) * 100, KP = s => M.keep(R1(s) / 100, round(s.N)) * 100;
  /* 둘레의 빛깔: 공기 → 물 → 기름 → 더 진한 기름 */
  const LIQ = [[1, [246, 249, 253]], [1.33, [196, 224, 243]], [1.47, [250, 232, 170]], [1.8, [240, 196, 110]]], liq = n => { let i = 0; while (i < 2 && n > LIQ[i + 1][0]) i++; return rgb(LIQ[i][1], LIQ[i + 1][1], (n - LIQ[i][0]) / (LIQ[i + 1][0] - LIQ[i][0])); };
  /* 얼마나 또렷이 보이는가: 공기 속에서를 1 로 (되돌아온 진폭의 비) */
  const seen = (a, b) => clamp(abs(M.r(a, b)) / .19, 0, 1) ** .7;
  const rod = (g, x, y0, y1, d, v) => { if (v < .015 || y1 <= y0) return; g.save(); g.globalAlpha *= v; const q = g.createLinearGradient(x - d / 2, 0, x + d / 2, 0); for (const [k, c] of [[0, 'rgba(70,110,130,.95)'], [.14, 'rgba(170,205,218,.55)'], [.34, 'rgba(255,255,255,.95)'], [.5, 'rgba(200,226,234,.45)'], [.86, 'rgba(150,190,205,.6)'], [1, 'rgba(60,100,120,.95)']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(x - d / 2, y0, d, y1 - y0); g.restore(); };
  /* 비커. f 는 액체 속의 그림 */
  const beaker = (g, x, y, w, h, n, f) => {
    const e = w * .1, top = y + h * .16; g.save(); g.beginPath(); g.moveTo(x - w / 2, top); g.lineTo(x - w / 2, y + h - e); g.ellipse(x, y + h - e, w / 2, e, 0, PI, 0, 1); g.lineTo(x + w / 2, top); g.closePath(); const k = clamp((n - 1) / .12, 0, 1); if (n > 1.004) { g.globalAlpha = .92 * k; g.fillStyle = liq(n); g.fill(); g.globalAlpha = 1; } g.clip(); if (f) f(top); g.restore();
    if (n > 1.004) { g.save(); g.globalAlpha *= k; g.beginPath(); g.ellipse(x, top, w / 2, e * .8, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.4)'; g.fill(); g.strokeStyle = 'rgba(110,110,90,.35)'; g.lineWidth = 1.2; g.stroke(); g.restore(); }
    g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y + h - e); g.ellipse(x, y + h - e, w / 2, e, 0, PI, 0, 1); g.lineTo(x + w / 2, y); g.strokeStyle = '#8fa3b2'; g.lineWidth = max(1.6, w * .018); g.stroke(); g.beginPath(); g.ellipse(x, y, w / 2, e * .8, 0, 0, 7); g.stroke(); pen.line(g, [[x - w * .4, y + h * .24], [x - w * .4, y + h * .8]], 'rgba(255,255,255,.7)', w * .025); return top;
  };
  const table = (g, B, small) => { pen.fade(g, B.x, B.y, B.w, B.h, '#e6eef4', '#f8fafc'); const y = B.y + B.h - (small ? 26 : 52); pen.fade(g, B.x, y, B.w, B.h, '#d8c19c', '#c2a67c'); pen.line(g, [[B.x, y], [B.x + B.w, y]], '#b0956b', 2); return y; };
  const clampR = (g, x, y, d) => { pen.box(g, x - d * .9, y - d * 1.1, d * 1.8, d * 1.1, 3, '#5d6976'); pen.box(g, x - d * .9, y - d * 1.1, d * 1.8, d * .36, 3, '#8b98a6'); pen.line(g, [[x, y - d * 1.1], [x, y - d * 9]], '#8b98a6', max(2, d * .28)); };
  /* 물과 기름에 막대를 담근다 */
  const dip = (g, w, h, m) => {
    const B = stage(m), {small, t, ui} = m, on = ui.dip === 2, px = small ? 13 : 16; sheet(g, B, small); inside(g, B, small, () => {
      const yt = table(g, B, small), bh = B.h * .58, bw = min(B.w * .27, bh * .85), y = yt + (small ? 8 : 16) - bh, d = bw * .17, L = bh * 1.18, drop = still ? 1 : key(t, [[0, 0], [.9, 0], [2.9, 1], [6.6, 1], [8.2, 0]]), y1 = mix(y - bh * .02, y + bh * .9, drop);
      [[1.33, '물'], [1.47, '기름']].forEach(([n, q], i) => { const x = B.x + B.w * (i ? .73 : .27), v = seen(n, 1.47); beaker(g, x, y, bw, bh, n, top => rod(g, x, max(y1 - L, top), y1, d, v)); const top = y + bh * .16; rod(g, x, y1 - L, min(y1, top), d, 1); clampR(g, x, y1 - L, d);
        if (i && !on) { pen.box(g, x - bw * .66, y - (small ? 2 : 5), bw * 1.32, bh + (small ? 2 : 6), 5, '#b98d57'); for (let k = 0; k < 5; k++) pen.line(g, [[x - bw * .6, y + bh * (.13 + .18 * k)], [x + bw * .6, y + bh * (.13 + .18 * k)]], 'rgba(110,76,36,.28)', 1.4); T(g, '?', x, y + bh * .52, small ? 34 : 60, '#fff'); }
        pen.chip(g, `${q} ${n}`, x, B.y + B.h - (small ? 12 : 24), px, {c: i ? LC : C.blue}); });
      pen.chip(g, '유리 막대 1.47', B.x + B.w / 2, B.y + (small ? 16 : 30), px, {c: '#2c4f8c'}); });
  };
  /* 단계마다 둘레의 굴절률이 바뀌는 차례. 아래 정거장의 값도 이것을 따른다 */
  const nTop = (k, t) => (k === 2 ? 1.47 : k === 3 ? (still ? 1.6 : 1.47 + .13 * ease((t - .5) / 1.6)) : still ? 1.33 : key(t, [[0, 1], [1.5, 1], [2.9, 1.33], [4.5, 1.33], [5.9, 1.47], [8.6, 1.47], [9.8, 1]]));
  const nDiff = t => (still ? 1.33 : key(t, [[0, 1], [.9, 1], [3.3, 1.33], [4.2, 1.33], [6, 1.47], [8.4, 1.47], [9.6, 1]]));
  const uGem = t => (still ? 1 : key(t, [[0, 0], [1.1, 0], [3, 1], [7, 1], [8.6, 0]]));
  /* 위에서 본 막대와 나란한 광선 */
  const top = (g, w, h, m) => {
    const B = stage(m), {small, t, ui} = m, px = small ? 13 : 16, n = nTop(ui.top, t), RR = B.h * .3, cx = B.x + B.w * .42, cy = B.y + B.h * (small ? .54 : .53), v = seen(n, 1.47), N = small ? 11 : 13, al = clamp(M.R(n, 1.47) / .036, 0, 1) ** .5;
    sheet(g, B, small); inside(g, B, small, () => { g.fillStyle = liq(n); g.fillRect(B.x, B.y, B.w, B.h); pen.dot(g, cx, cy, RR, `rgba(84,128,196,${.3 * v})`); g.beginPath(); g.arc(cx, cy, RR, 0, 7); g.strokeStyle = `rgba(44,79,140,${max(.16, v)})`; g.lineWidth = small ? 1.6 : 3; g.setLineDash(v < .1 ? [5, 6] : []); g.stroke(); g.setLineDash([]);
      for (let i = 0; i < N; i++) { const hh = mix(-1.22, 1.22, i / (N - 1)) + .012, z = M.trace(hh, n, 1.47), S = ([a, b]) => [cx + a * RR, cy + b * RR], far = B.w / RR; let P; if (!z || !z.d2) P = [S([-far, hh]), S([far, hh])]; else { P = [S([-far, hh]), S(z.p), S(z.q), S([z.q[0] + z.d2[0] * far, z.q[1] + z.d2[1] * far])]; if (al > .02) { const a = S(z.p), b = S([z.p[0] + z.back[0] * .75, z.p[1] + z.back[1] * .75]); g.save(); g.globalAlpha = al * .85; pen.arrow(g, a[0], a[1], b[0], b[1], RI, small ? 1.3 : 2.2); g.restore(); } }
        pen.line(g, P, 'rgba(217,100,12,.8)', small ? 1.5 : 2.4); const len = [0]; for (let k = 1; k < P.length; k++) len.push(len[k - 1] + hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); const gap = small ? 74 : 130; for (let s = ((still ? .5 : t) * (small ? 55 : 95) + i * 17) % gap; s < len[len.length - 1]; s += gap) { let k = 1; while (k < len.length - 1 && len[k] < s) k++; const f = (s - len[k - 1]) / (len[k] - len[k - 1]), x = mix(P[k - 1][0], P[k][0], f), y = mix(P[k - 1][1], P[k][1], f), a = atan2(P[k][1] - P[k - 1][1], P[k][0] - P[k - 1][0]), e = small ? 4 : 6.5; if (x > B.x + B.w + 8 || x < B.x - 8) continue; pen.area(g, [[x + cos(a) * e, y + sin(a) * e], [x + cos(a + 2.5) * e, y + sin(a + 2.5) * e], [x + cos(a - 2.5) * e, y + sin(a - 2.5) * e]], INT); } } });
    const q = n < 1.005 ? '둘레는 공기 1' : abs(n - 1.33) < .005 ? '둘레는 물 1.33' : abs(n - 1.47) < .004 ? '둘레는 기름 1.47' : ui.top === 3 ? `둘레는 기름 ${trim(n, 2)}` : `둘레 ${trim(n, 2)}`; pen.chip(g, q, B.x + (small ? 6 : 16), B.y + (small ? 15 : 26), px, {al: 'left', c: n > 1.4 ? LC : N1}); pen.chip(g, '막대 1.47', cx, cy, px, {c: '#2c4f8c'}); T(g, '위에서 본 모습', B.x + B.w - (small ? 8 : 18), B.y + (small ? 14 : 26), px, C.soft, {al: 'right', w: 500, halo: 4}); if (ui.top === 2) T(g, '?', B.x + B.w * .84, B.y + B.h * .5, small ? 32 : 56, RI, {halo: 5}); else if (al > .05) pen.chip(g, '붉은 화살표는 되돌아온 빛', B.x + (small ? 6 : 16), B.y + B.h - (small ? 13 : 24), px, {al: 'left', c: RI, W: w});
  };
  /* 굴절률의 차와 반사율 */
  const diff = (g, w, h, m) => {
    const {small, t} = m, [B, Q] = cut(m, 1, 1.35), px = small ? 13 : 16, n = nDiff(t), v = M.R(n, 1.47) * 100;
    sheet(g, B, small); inside(g, B, small, () => { const yt = table(g, B, small), bh = B.h * (small ? .62 : .64), bw = min(B.w * .56, bh * .78), y = yt + (small ? 8 : 16) - bh, x = B.x + B.w / 2, d = bw * .2, y1 = y + bh * .88; beaker(g, x, y, bw, bh, n, a => rod(g, x, a, y1, d, seen(n, 1.47))); rod(g, x, y - bh * .1, y + bh * .16, d, 1); clampR(g, x, y - bh * .1, d); });
    pen.chip(g, `둘레 ${trim(n, 2)}`, B.x + B.w / 2, B.y + B.h - (small ? 12 : 24), px, { c: n > 1.4 ? LC : N1}); sheet(g, Q, small); const l = Q.x + (small ? 26 : 52), r = Q.x + Q.w - (small ? 14 : 34), y0 = Q.y + Q.h - (small ? 36 : 66), y1 = Q.y + (small ? 30 : 58), X = a => l + (r - l) * (a - 1) / .5, Y = a => y0 - (y0 - y1) * a / 4;
    T(g, small ? '되돌아온 빛 (%)' : '한 면에서 되돌아온 빛 (%)', Q.x + (small ? 7 : 16), Q.y + (small ? 12 : 24), px, RI, {al: 'left'}); for (const a of [0, 1, 2, 3, 4]) { pen.line(g, [[l, Y(a)], [r, Y(a)]], '#edf0f5', 1.2); T(g, `${a}`, l - (small ? 5 : 10), Y(a), px, C.soft, {al: 'right', w: 500}); } for (const [a, q] of [[1, '공기'], [1.33, '물'], [1.47, '기름']]) { pen.line(g, [[X(a), y0], [X(a), y0 + 5]], '#8b97a2', 1.5); T(g, q, X(a), y0 + (small ? 12 : 18), px, C.soft, {w: 500}); } T(g, '둘레의 굴절률', r, y0 + (small ? 27 : 42), px, LC, {al: 'right'});
    pen.line(g, [[l, y1 - 4], [l, y0], [r, y0]], '#aab4c0', 1.6); pen.line(g, Array.from({length: 61}, (_, i) => { const a = 1 + .47 * i / 60; return [X(a), Y(M.R(a, 1.47) * 100)]; }), RI, small ? 2.6 : 4.4); pen.line(g, [[X(n), y0], [X(n), Y(v)]], 'rgba(166,122,18,.7)', 1.4, [4, 4]); pen.dot(g, X(n), Y(v), small ? 4.6 : 7.6, RI); pen.chip(g, `${v < .004 ? 0 : trim(v, 2)}%`, clamp(X(n) + (small ? 8 : 16), l, r - (small ? 34 : 50)), Y(v) - (small ? 18 : 28), px, {al: 'left', c: RI, W: w});
  };
  /* 다이아몬드와 유리구슬 */
  const gem = (g, x, y, s, v) => { const P = [[-1, -.32], [-.55, -.72], [.55, -.72], [1, -.32], [0, 1]].map(([a, b]) => [x + a * s, y + b * s]), G = [[-1, -.32], [-.42, -.32], [.42, -.32], [1, -.32]].map(([a, b]) => [x + a * s, y + b * s]); g.save(); g.globalAlpha *= v; pen.area(g, P, 'rgba(214,236,250,.92)'); pen.area(g, [G[0], G[1], P[4]], 'rgba(150,196,228,.85)'); pen.area(g, [G[2], G[3], P[4]], 'rgba(120,172,214,.85)'); pen.area(g, [P[1], G[1], [x, P[1][1]]], '#fff'); pen.area(g, [[x, P[1][1]], G[2], P[2]], 'rgba(170,210,238,.9)'); pen.line(g, [...P, P[0]], '#4f7f9f', max(1.2, s * .05)); pen.line(g, [G[0], G[3]], '#4f7f9f', max(1, s * .035)); pen.line(g, [P[1], G[1], P[4], G[2], P[2]], 'rgba(79,127,159,.75)', max(1, s * .03)); g.restore(); };
  const spark = (g, x, y, r, a) => { g.save(); g.globalAlpha *= a; const P = []; for (let i = 0; i < 8; i++) { const q = i * PI / 4, d = i % 2 ? r * .2 : r; P.push([x + cos(q) * d, y + sin(q) * d]); } pen.area(g, P, '#fff'); pen.line(g, [...P, P[0]], 'rgba(90,150,200,.5)', .8); g.restore(); };
  const bead = (g, x, y, s, v) => { if (v < .015) return; g.save(); g.globalAlpha *= v; const q = g.createRadialGradient(x - s * .3, y - s * .35, s * .05, x, y, s); q.addColorStop(0, '#fff'); q.addColorStop(.3, 'rgba(214,234,240,.75)'); q.addColorStop(.8, 'rgba(150,190,205,.75)'); q.addColorStop(1, 'rgba(70,110,130,.95)'); pen.dot(g, x, y, s, q); g.restore(); };
  const bars = (g, Q, m, rows, title, mx, c = RI) => { const {small} = m, px = small ? 13 : 16, y0 = Q.y + Q.h - (small ? 44 : 78), y1 = Q.y + (small ? 42 : 78), Y = a => y0 - (y0 - y1) * a / mx, bw = min(small ? 30 : 58, Q.w / rows.length * .5); sheet(g, Q, small); T(g, title, Q.x + (small ? 7 : 16), Q.y + (small ? 12 : 24), px, c, {al: 'left'}); pen.line(g, [[Q.x + 8, y0], [Q.x + Q.w - 8, y0]], '#aab4c0', 1.6); rows.forEach(([a, b, v, k, q], i) => { const x = Q.x + Q.w * (i + .5) / rows.length; if (q) { T(g, '?', x, mix(y0, y1, .3), small ? 28 : 46, k); } else { pen.box(g, x - bw / 2, Y(v), bw, max(1.5, y0 - Y(v)), min(3, max(0, (y0 - Y(v)) / 2)), k); T(g, `${v < .004 ? 0 : pc(v)}%`, x, Y(v) - (small ? 9 : 16), px, k); } T(g, a, x, y0 + (small ? 13 : 22), px, C.ink); T(g, b, x, y0 + (small ? 30 : 46), px, C.soft, {w: 500}); }); };
  const gems = (g, w, h, m) => {
    const {small, t} = m, [B, Q] = cut(m, 1.25, 1), px = small ? 13 : 16, u = uGem(t), n = u > .55 ? 1.47 : 1; sheet(g, B, small);
    inside(g, B, small, () => { const yt = table(g, B, small), bh = B.h * .56, bw = B.w * .78, y = yt + (small ? 8 : 16) - bh, tp = y + bh * .16, x = B.x + B.w / 2, s = bh * .17, yy = mix(y - s * 1.35, y + bh * .62, u), a = x - bw * .21, b = x + bw * .21, in1 = clamp((yy + s - tp) / (2 * s), 0, 1); for (const q of [a, b]) pen.line(g, [[q, B.y + (small ? 21 : 36)], [q, yy - s * .7]], '#8b97a2', small ? 1 : 1.6);
      const wob = still ? 0 : sin(t * 1.3) * s * .05, draw = (clipIn, k1, k2) => { gem(g, a + wob, yy, s, k1); bead(g, b + wob, yy, s * .86, k2); void clipIn; }; beaker(g, x, y, bw, bh, 1.47, () => draw(1, .74, seen(1.47, 1.47))); g.save(); g.beginPath(); g.rect(B.x, B.y, B.w, tp - B.y); g.clip(); draw(0, 1, 1); g.restore(); const sp = still ? .8 : abs(sin(t * 2.1)); spark(g, a - s * .5, yy - s * .35, s * .42, sp); spark(g, a + s * .42, yy + s * .15, s * .28, still ? .6 : abs(cos(t * 2.1))); void in1; });
    T(g, small ? '다이아' : '다이아몬드', B.x + B.w * .336, B.y + (small ? 12 : 24), px, '#2f6f96', {halo: 4}); T(g, '유리구슬', B.x + B.w * .664, B.y + (small ? 12 : 24), px, '#2c4f8c', {halo: 4}); pen.chip(g, '기름 1.47', B.x + B.w / 2, B.y + B.h - (small ? 12 : 24), px, {c: LC});
    bars(g, Q, m, [['다이아', '', M.R(n, 2.42) * 100, '#3f86b4'], [small ? '유리' : '유리구슬', '', M.R(n, 1.47) * 100, '#1c7a84']], small ? '되돌아온 빛' : '한 면에서 되돌아온 빛', 18); T(g, n > 1.2 ? '기름 속' : '공기 속', Q.x + Q.w / 2, Q.y + Q.h - (small ? 14 : 30), small ? 14 : 18, n > 1.2 ? LC : N1);
  };
  /* 렌즈 여러 장 */
  const lensP = (x, y, H, W) => { const P = [], k = 14; for (let i = 0; i <= k; i++) { const a = -1 + 2 * i / k; P.push([x + W * (1 - a * a), y + a * H]); } for (let i = k; i >= 0; i--) { const a = -1 + 2 * i / k; P.push([x - W * (1 - a * a), y + a * H]); } return P; };
  const stack = (g, w, h, m) => {
    const B = stage(m), {small, t} = m, px = small ? 13 : 16, T0 = 8, x = still ? 7 : t % T0, front = clamp((x - .5) / 4.6, 0, 1), al = still ? 1 : min(1, x / .3, (T0 - x) / .3), top1 = B.h * .5, cy = B.y + top1 * .59, H = top1 * (small ? .28 : .3), x0 = B.x + B.w * .12, dx = B.w * .76 / 4, W = min(dx * .2, small ? 11 : 24), fx = mix(B.x, B.x + B.w, front); sheet(g, B, small);
    inside(g, B, small, () => { pen.box(g, x0 - dx * .36, cy - H * 1.28, dx * 4.72, H * 2.56, small ? 6 : 12, '#dfe4ec'); pen.box(g, x0 - dx * .36, cy - H * 1.12, dx * 4.72, H * 2.24, small ? 4 : 8, '#f6f7fb'); const F = []; for (let i = 0; i < 5; i++) F.push(x0 + i * dx - W, x0 + i * dx + W);
      for (let i = 0; i < 5; i++) { const P = lensP(x0 + i * dx, cy, H, W); pen.area(g, P, 'rgba(128,166,220,.42)'); pen.line(g, [...P, P[0]], '#5b7cb0', small ? 1.4 : 2.2); } g.save(); g.globalAlpha = al; const E = [B.x, ...F, B.x + B.w]; for (let i = 0; i < E.length - 1; i++) { const a = E[i], b = min(E[i + 1], fx), k = .96 ** i; if (b <= a) break; const q = H * .62; g.fillStyle = `rgba(240,160,40,${.1 + .75 * (k - .6) / .4 * .8})`; g.fillRect(a, cy - q, b - a, q * 2); }
      const sp = B.w / 4.6; F.forEach((f, i) => { const tt = .5 + (f - B.x) / sp, age = x - tt; if (age > 0 && age < 1.3) { const X = f - age * sp * .45; pack(g, X, cy - H * (.9 - (i % 2) * .0), PI, small ? 15 : 26, small ? 2.6 : 4.4, RI, small ? 1.4 : 2.2, 1 - age / 1.3); } });
      for (let i = 0; i < 4; i++) { const yy = cy - H * .46 + H * .92 * i / 3; for (let X = ((still ? .5 : t) * sp + i * 31) % (small ? 62 : 112) + B.x; X < fx; X += small ? 62 : 112) pen.arrow(g, X - (small ? 9 : 16), yy, X, yy, 'rgba(160,80,0,.75)', small ? 1.6 : 2.4); }
      const y0 = B.y + B.h - (small ? 23 : 40), y1 = B.y + top1 + (small ? 18 : 36), Y = v => y0 - (y0 - y1) * v / 100; pen.line(g, [[B.x + 8, y0], [B.x + B.w - 8, y0]], '#aab4c0', 1.6); const bw = min(W * 1.5, small ? 15 : 32), at = [x0 - dx * .24 - W, ...F]; F.forEach((f, i) => { if (fx < f) return; const v = 100 * .96 ** (i + 1), X = f + (i % 2 ? 1 : -1) * bw * .18; pen.box(g, X - bw / 2, Y(v), bw, y0 - Y(v), 2, i === 9 ? RI : '#eda13e'); if (!small || i % 3 === 0) T(g, `${num(v)}${i === 9 || i === 0 ? '%' : ''}`, X, Y(v) - (small ? 9 : 13), small ? 13 : 14, i === 9 ? RI : INT, {halo: 3}); T(g, `${i + 1}`, X, y0 + (small ? 10 : 16), small ? 13 : 14, C.soft, {w: 500}); }); void at; g.restore(); });
    T(g, small ? '렌즈 5장, 면 10개' : '렌즈 5장, 면은 모두 10개', B.x + (small ? 7 : 16), B.y + (small ? 11 : 20), px, '#2c4f8c', {al: 'left'}); T(g, '면을 지난 뒤 남은 빛', B.x + B.w - (small ? 7 : 16), B.y + (small ? 11 : 20), px, INT, {al: 'right'});
  };
  /* 얇은 막의 두 면에서 되돌아온 두 물결 */
  const coat = (g, w, h, m) => {
    const {small, t, ui} = m, two = ui.coat > 1, [B, Q] = cut(m, 1.9, two ? 1 : .8), px = small ? 13 : 16, nf1 = sqrt(1.5), d = two ? .25 : still ? .25 : key(t, [[0, 0], [1, 0], [4, .25], [7.8, .25], [9.2, 0]]), ph = (still ? .4 : t) * TAU / 2.2, xb = B.x + B.w * .66, full = B.w * .2, th = d / .25 * full, r1 = M.r(1, nf1), r2 = M.r(nf1, 1.5), z = M.film(1, nf1, 1.5, d), R = z[0] ** 2 + z[1] ** 2, K = TAU / (B.w * .2), Y = [.27, .51, .81].map(k => B.y + B.h * k), U = B.h * .4;
    sheet(g, B, small); inside(g, B, small, () => { g.fillStyle = glass(1.9); g.fillRect(xb + th, B.y, B.w, B.h); if (th > 1) { g.fillStyle = 'rgba(160,90,200,.2)'; g.fillRect(xb, B.y, th, B.h); pen.line(g, [[xb, B.y], [xb, B.y + B.h]], '#9a5bc0', small ? 1.6 : 2.4); } pen.line(g, [[xb + th, B.y], [xb + th, B.y + B.h]], '#5b7cb0', small ? 1.6 : 2.4);
      const w1 = (y, A, c, wd) => { const L = []; for (let x = B.x + (small ? 8 : 18); x <= xb; x += 2.5) { const u = K * (x - xb) + ph; L.push([x, y - U * (A[0] * cos(u) + A[1] * sin(u))]); } pen.line(g, [[B.x + 8, y], [xb, y]], '#d5dbe3', 1.2); pen.line(g, L, c, wd); }, ww = 4 * PI * d; w1(Y[0], [r1, 0], RE, small ? 2.2 : 3.6); const A2 = [r2 * cos(ww), -r2 * sin(ww)]; w1(Y[1], A2, '#8a5a10', small ? 2.2 : 3.6); const L = []; for (let x = xb; x <= xb + th; x += 2) { const u = K * 1.0 * (x - xb) * (th > 1 ? (ww / 2) / (K * th) : 1), q = ph - ww + u; L.push([x, Y[1] - U * r2 * cos(ph - ww + u * 1)]); void q; } if (L.length > 1) pen.line(g, L, 'rgba(138,90,16,.55)', small ? 2 : 3.2); w1(Y[2], z, RI, small ? 3 : 5); for (const y of Y) { const X = B.x + B.w * .2; pen.arrow(g, X + (small ? 16 : 30), y + B.h * (y === Y[2] ? .125 : .075), X, y + B.h * (y === Y[2] ? .125 : .075), 'rgba(90,100,115,.6)', small ? 1.6 : 2.6); } });
    [['앞면에서', RE], ['뒷면에서', '#8a5a10'], ['둘을 더하면', RI]].forEach(([q, c], i) => T(g, q, B.x + (small ? 8 : 18), Y[i] - B.h * (i === 2 ? .135 : .085) - (small ? 2 : 6), px, c, {al: 'left', halo: 4})); T(g, '유리', B.x + B.w - (small ? 6 : 14), B.y + (small ? 12 : 22), px, '#2c4f8c', {al: 'right'}); T(g, '공기', B.x + (small ? 8 : 18), B.y + (small ? 12 : 22), px, N1, {al: 'left'}); if (th > full * .9) pen.chip(g, small ? '막 λ/4' : '막의 두께 λ/4', xb + th / 2, B.y + B.h - (small ? 12 : 22), px, {c: '#7a3fa0', W: w});
    if (!two) bars(g, Q, m, [['유리 면', small ? '하나' : '하나에서', R * 100, RI]], '되돌아온 빛', 4.4); else bars(g, Q, m, [['되돌아온', '빛', 0, RI], ['지나간', '빛', ui.coat === 3 ? 96 + 4 * (still ? 1 : ease((t - .5) / 1.6)) : 0, TI, ui.coat === 2]], small ? '막이 있으면' : '막을 입힌 유리', 104, C.ink);
  };
  /* 물속의 다이아몬드 */
  const wet = (g, w, h, m) => {
    const {small, t, ui} = m, [B, Q] = cut(m, 1.25, 1), px = small ? 13 : 16, on = ui.wet === 2; sheet(g, B, small); inside(g, B, small, () => { const yt = table(g, B, small), bh = B.h * .66, bw = min(B.w * .6, bh * .95), y = yt + (small ? 8 : 16) - bh, x = B.x + B.w / 2, s = bh * .2, dx = still ? 0 : sin(t * 1.2) * s * .22, yy = y + bh * .56; pen.line(g, [[x, B.y], [x + dx, yy - s * .7]], '#8b97a2', small ? 1 : 1.6); beaker(g, x, y, bw, bh, 1.33, () => { pen.line(g, [[x, B.y], [x + dx, yy - s * .7]], '#8b97a2', small ? 1 : 1.6); gem(g, x + dx, yy, s, .85); for (let i = 0; i < 4; i++) { const k = ((still ? .3 : t) * .22 + i * .27) % 1; pen.dot(g, x + bw * (-.3 + .2 * i) + sin(k * 9 + i) * 3, y + bh * (.9 - .7 * k), small ? 1.6 : 3, 'rgba(255,255,255,.8)'); } }); spark(g, x + dx - s * .5, yy - s * .35, s * .4, still ? .8 : abs(sin(t * 2))); });
    pen.chip(g, '물 1.33', B.x + B.w / 2, B.y + B.h - (small ? 12 : 24), px, {c: C.blue}); T(g, '다이아몬드 2.42', B.x + (small ? 7 : 16), B.y + (small ? 12 : 24), px, '#2f6f96', {al: 'left', halo: 4}); bars(g, Q, m, [['공기 속', '', M.R(1, 2.42) * 100, '#8ba9bd'], ['물속', '', on ? M.R(1.33, 2.42) * 100 * (still ? 1 : ease(t / 1.2)) : 0, '#3f86b4', !on]], small ? '되돌아온 빛' : '한 면에서 되돌아온 빛', 18);
  };
  /* 바꿔 보기: 왼쪽은 담근 모습, 오른쪽은 면마다 남은 빛 */
  const pick = m => { const Q = m.ui.solo ? [stage(m)] : cut(m, 1, 1.15), B = Q[0], {small} = m, l = B.x + (small ? 16 : 34), r = B.x + B.w - (small ? 16 : 34), y = B.y + B.h - (small ? 17 : 34); return {B, Q: Q[1], l, r, y, X: n => l + (r - l) * (n - 1) / .8, N: x => 1 + .8 * (x - l) / (r - l)}; };
  const bath = (g, w, h, m) => {
    const {small, s, t, ui} = m, G = pick(m), {B, Q} = G, px = small ? 13 : 16, i = gi(s), n = ng(s), v = seen(s.nl, n), N = round(s.N), k = R1(s) / 100; sheet(g, B, small);
    inside(g, B, small, () => { const yt = table(g, {...B, h: B.h - (small ? 36 : 56)}, small); pen.box(g, B.x, B.y + B.h - (small ? 40 : 62), B.w, small ? 42 : 64, 0, '#fff'); const bh = B.h * .58, bw = min(B.w * .62, bh * .9), y = yt + (small ? 6 : 12) - bh, x = B.x + B.w / 2, tp = y + bh * .16, bob = still ? 0 : sin(t * 1.3); if (i) pen.line(g, [[x, B.y], [x + bob * 3, y + bh * .4]], '#8b97a2', small ? 1 : 1.6);
      const yr = y + bh * (.86 + .03 * bob), d = bw * .19; beaker(g, x, y, bw, bh, s.nl, () => { if (!i) rod(g, x, tp, yr, d, v); else { pen.line(g, [[x, B.y], [x + bob * 3, y + bh * .4]], '#8b97a2', small ? 1 : 1.6); if (i === 2) gem(g, x + bob * 3, y + bh * .58, bh * .19, max(.3, v)); else { const P = lensP(x + bob * 3, y + bh * .6, bh * .24, bh * .085); g.save(); g.globalAlpha = v; pen.area(g, P, 'rgba(128,166,220,.55)'); pen.line(g, [...P, P[0]], '#3f7f8b', small ? 1.6 : 2.6); pen.line(g, [[x + bob * 3 - bh * .03, y + bh * .48], [x + bob * 3 - bh * .03, y + bh * .7]], '#fff', small ? 1.4 : 2.4); g.restore(); } } }); if (!i) { rod(g, x, y - bh * .2 + bob * 2, tp, d, 1); clampR(g, x, y - bh * .2 + bob * 2, d); } });
    T(g, `${NAME[i]} ${n}`, B.x + (small ? 7 : 16), B.y + (small ? 12 : 24), px, '#2c4f8c', {al: 'left', halo: 4}); if (!ui.c) T(g, `둘레의 굴절률 ${nf(s.nl)}`, B.x + B.w / 2, G.y - (small ? 2 : 1), px, LC); else pen.line(g, [[G.l, G.y], [G.r, G.y]], '#c9b98a', small ? 3 : 5); if (ui.c) for (const [a, q] of [[1, '공기'], [1.33, '물'], [1.47, '기름']]) { pen.line(g, [[G.X(a), G.y - 4], [G.X(a), G.y + 4]], '#7c8893', 2); if (abs(G.X(s.nl) - G.X(a)) > (small ? 20 : 34) && !(small && a === 1.47 && abs(s.nl - 1.33) < .01)) T(g, q, clamp(G.X(a), G.l, G.r), G.y - (small ? 12 : 17), small ? 13 : 14, C.soft, {w: 500}); } if (ui.c) pen.knob(g, G.X(s.nl), G.y, LC, 'x', m.hot === 'nl' || m.hold === 'nl', small ? 10 : 13);
    if (!Q) return; sheet(g, Q, small); const l = Q.x + (small ? 30 : 56), r = Q.x + Q.w - (small ? 10 : 24), y0 = Q.y + Q.h - (small ? 34 : 60), y1 = Q.y + (small ? 32 : 62), Y = a => y0 - (y0 - y1) * a / 100, bw = (r - l) / 40, hid = ui.hide === 1; T(g, '면을 지날 때마다 남은 빛', Q.x + (small ? 7 : 16), Q.y + (small ? 12 : 24), px, INT, {al: 'left'}); for (const a of [0, 50, 100]) { pen.line(g, [[l, Y(a)], [r, Y(a)]], a === 50 && ui.half ? RI : '#edf0f5', a === 50 && ui.half ? 2 : 1.2, a === 50 && ui.half ? [6, 5] : 0); T(g, `${a}${small ? '' : '%'}`, l - (small ? 4 : 8), Y(a), small ? 13 : 14, C.soft, {al: 'right', w: 500}); } for (const a of [10, 20, 30, 40]) T(g, `${a}`, l + bw * (a - .5), y0 + (small ? 10 : 15), small ? 13 : 14, C.soft, {w: 500}); T(g, '면의 수', r, y0 + (small ? 24 : 38), px, N1, {al: 'right'}); pen.line(g, [[l, y0], [r, y0]], '#aab4c0', 1.6);
    const run = still || ui.still ? 99 : m.mem.own ? 99 : (t % 7) / 3.2 * N; for (let a = 1; a <= N; a++) { const p = 100 * M.keep(k, a), on = a <= run + .5; if (hid) { pen.box(g, l + bw * (a - 1) + bw * .14, Y(100), bw * .72, y0 - Y(100), 1, a <= (still ? 0 : (t * 9) % (N + 8)) ? '#e6dccb' : '#efe9df'); continue; } pen.box(g, l + bw * (a - 1) + bw * .14, Y(p), bw * .72, y0 - Y(p), 1, a === N ? RI : on ? '#eda13e' : '#f6d9ae'); } if (hid) T(g, '?', l + (r - l) * .6, mix(y0, y1, .55), small ? 32 : 54, RI, {halo: 5}); else { const p = 100 * M.keep(k, N), X = l + bw * (N - .5); pen.chip(g, `${pc(p)}%`, clamp(X + (small ? 6 : 12), l, r - (small ? 34 : 50)), Y(p) - (small ? 14 : 24), px, {al: 'left', c: RI, W: w}); }
  };

  const hide = {
    k: '숨는 유리', nick: '기름 속의 유리',
    s: {nl: 1, g: 0, N: 2}, b: {nl: 1, g: 0, N: 2}, act: 'nl', cols: '1.05fr 1.1fr 1.2fr',
    n: {
      nl: {i: 1, at: [0, 0], n: '둘레의 굴절률', d: 2, fmt: nf, min: 1, max: 1.8, step: .01, x0: 1, c: LC, tag: () => ''},
      g: {i: 1, at: [0, 1], n: '담근 것', opts: ['막대', '렌즈', '다이아'], c: N2, tag: () => ''},
      R: {at: [1, 0], n: '한 면에서 되돌아온 빛', u: '%', d: 2, fmt: x => trim(x, x < 1 ? 2 : 1), c: RI, f: R1, lo: () => 0, e: s => `((${tint(LC, nf(s.nl))} − ${tint(N2, ng(s))}) ÷ ${nf(s.nl + ng(s))})²`},
      N: {i: 1, at: [1, 1], n: '지나는 면의 수', u: '면', min: 2, max: 40, step: 1, x0: 0, c: N1},
      T: {at: [2, 1], n: '끝까지 지나간 빛', u: '%', d: 1, fmt: pc, c: TI, f: KP, lo: () => 0, hi: () => 105, tag: () => '', e: s => `${trim(1 - R1(s) / 100, 4)}을 ${tint(N1, num(s.N) + '번')} 곱해요`},
    },
    l: [['nl', 'R', '차이가 작을수록 적게'], ['g', 'R'], ['R', 'T'], ['N', 'T', '면마다 조금씩 잃어요']],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; },
    tick(m) { const {ui, t, s} = m, n = ui.top === 1 ? nTop(1, t) : ui.diff ? nDiff(t) : ui.gems ? (uGem(t) > .55 ? 1.47 : 1) : 0, v = round(n * 100) / 100; if (v && v !== s.nl) { s.nl = v; m.dirty = true; } },
    steps: [
      {
        k: '예상', h: '유리 막대를 기름에 담그면<br>어떻게 보일까요?', p: '왼쪽은 물, 오른쪽은 식용유 같은 기름이에요. 물에 담근 부분은 조금 흐리게 보여요. 기름은 판자로 가려 두었어요.',
        show: [], fix: 1, ui: {dip: 1}, ask: ['물에서보다 또렷하다', '담근 부분이 안 보인다', '거울처럼 반짝인다'],
        a: {h: '기름에 담근 부분이<br>사라져 버려요', show: [], ui: {dip: 2}, p: ['물보다 걸쭉하니 그럴 것 같지요. 유리가 보이려면 경계에서 빛이 되돌아오거나 꺾여야 하는데, 기름에서는 그런 일이 없어요.', '맞아요. 이 유리와 기름은 굴절률이 둘 다 1.47쯤이에요. 빛은 경계가 있는 줄도 모르고 지나가요.', '되돌아오는 빛은 굴절률의 차가 클 때 많아져요. 이 유리와 기름은 굴절률이 거의 같아요.']},
        go: '왜 사라질까요?',
      },
      {
        k: '까닭', h: '투명한 것이 보이는 까닭은<br>꺾이고 되돌아온 빛이에요', p: '막대를 위에서 내려다본 모습이에요. 공기 속에서는 빛이 크게 꺾이고 일부가 되돌아와요. 물속에서는 덜하고, 기름 속에서는 곧게 지나가서 막대가 있는 줄 알 수 없어요.',
        show: ['R'], lit: ['nl', 'R'], fix: 1, ui: {top: 1},
      },
      {
        k: '차이', h: '둘레와 굴절률이 비슷할수록<br>덜 되돌아와요', p: '공기 속 유리 막대는 한 면에서 3.6%를 되돌려요. 물속에서는 0.25%뿐이고 기름 속에서는 0이에요. 반사를 정하는 것은 유리의 굴절률이 아니라 <b>두 굴절률의 차</b>예요.',
        show: ['R'], lit: ['nl', 'g', 'R'], fix: 1, ui: {diff: 1},
      },
      {
        k: '다이아', h: '다이아몬드는 기름 속에서도<br>반짝여요', p: '다이아몬드의 굴절률은 2.42로 아주 커요. 공기 속에서 17%를 되돌리고, 기름에 담가도 6%를 되돌려요. 같은 기름에 담근 유리구슬은 사라져요.',
        s: {nl: 1.47, g: 2, N: 2}, b: {nl: 1, g: 2, N: 2}, show: ['R'], lit: ['nl', 'g', 'R'], fix: 1, ui: {gems: 1},
      },
      {
        k: '여러 면', h: '렌즈 다섯 장이면<br>빛의 3분의 1을 잃어요', p: '사진기 안에는 렌즈가 여러 장이에요. 한 면에서는 4%뿐이지만 면이 10개면 0.96을 열 번 곱해 66%만 남아요. 되돌아온 빛은 사진을 뿌옇게 만들기도 해요.',
        s: {nl: 1, g: 1, N: 10}, b: {nl: 1, g: 1, N: 2}, act: 'N', show: ['R', 'T'], lit: ['R', 'N', 'T'], fix: 1, ui: {stack: 1},
      },
      {
        k: '합치기', h: '얇은 막을 입히면<br>되돌아온 빛끼리 지워져요', p: '막의 앞뒤에서 조금씩 되돌아온 같은 색의 두 빛이 반 파장 어긋나 지워져요. 막의 굴절률이 √1.5 ≈ 1.22이고 두께가 막 속 파장의 4분의 1일 때예요. 실제로 많이 쓰는 1.38짜리 막은 면마다 1.4%쯤 남겨요. 그래도 열 면에서 잃는 빛이 34%에서 13%로 줄어요.',
        s: {nl: 1, g: 1, N: 10}, b: {nl: 1, g: 1, N: 2}, act: 'N', fix: 1, ui: {coat: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const r = R1(s); return r < .01 ? `${NAME[gi(s)].replace('다이아몬드', '다이아')}가<br>감쪽같이 숨었어요`.replace('막대가', '막대가').replace('렌즈가', '렌즈가') : `${num(s.N)}면을 지나면<br>${pc(KP(s))}%가 남아요`; }, p: '비커 아래의 손잡이를 끌어 둘레의 굴절률을 바꿔 보세요. 여러 번 되돌아온 빛이 다시 오는 것은 세지 않았어요. <b>남은 빛 = (1 − R)ᴺ</b>',
        s: {nl: 1, g: 1, N: 20}, b: {nl: 1, g: 1, N: 2}, act: 'N', ui: {free: 1, c: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '면을 몇 개 지나면<br>빛이 절반만 남을까요?', p: '굴절률 1.5인 렌즈가 공기 속에 늘어서 있어요. 한 면에서 4%씩 되돌아와요. 면의 수를 맞춰 보세요.',
            s: {nl: 1, g: 1, N: 6}, b: {nl: 1, g: 1, N: 6}, act: 'N', show: ['R'], fix: ['nl', 'g'], ui: {free: 1, hide: 1, half: 1}, btn: '이만큼이에요', after: {hide: 0}, ok: ({s}) => round(s.N) === 17,
            yes: '맞았어요. 17면이에요', yp: '0.96을 몇 번 곱하면 0.5가 되는지 찾아요. ln 0.5 ÷ ln 0.96 = 0.693 ÷ 0.0408 ≈ 17이에요. 4%씩 빼면 12.5면이지만, 남은 빛의 4%씩이라 더 걸려요.',
            no: ({s}) => `${num(s.N)}면이면 ${pc(KP(s))}%가 남아요. ${KP(s) > 50 ? '면이 더 많아야' : '면이 더 적어야'} 해요.`,
          },
          {
            h: '물속에 담근 다이아몬드는<br>한 면에서 몇 %를 되돌릴까요?', p: '물은 1.33, 다이아몬드는 2.42예요. 빛은 수직으로 들어가요. 공기 속에서는 17%였어요.',
            s: {nl: 1.33, g: 2, N: 2}, b: {nl: 1, g: 2, N: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {wet: 1}, after: {wet: 2}, then: m => { m.t = 0; }, ask: ['약 29%', '약 17%', '약 8%'], ok: 2,
            yes: '맞았어요. 약 8%예요', yp: '진폭은 (2.42 − 1.33) ÷ (2.42 + 1.33) = 0.29예요. 세기는 제곱이라 0.29² ≈ 0.084예요. 물속에서도 유리창보다 많이 되돌려요.',
            why: ['0.29는 전기장의 진폭이에요. 빛의 세기는 진폭을 어떻게 한 값인가요?', '둘레가 물로 바뀌면 굴절률의 차가 작아져요. 1 대신 1.33을 넣어 보세요.', ''],
          },
          {
            h: '굴절률이 1.6인 기름이라면<br>유리 막대는 어떻게 될까요?', p: '막대의 굴절률은 1.47이에요. 지금은 둘레도 1.47이라 빛이 곧게 지나가요. 둘레의 기름만 1.6짜리로 바꿔요.',
            s: {nl: 1.6, g: 0, N: 2}, b: {nl: 1.47, g: 0, N: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {top: 2}, after: {top: 3}, then: m => { m.t = 0; }, ask: ['더 감쪽같이 숨는다', '다시 보인다', '모든 빛을 되튕긴다'], ok: 1,
            yes: '맞았어요. 다시 보여요', yp: '어느 쪽이 크든 두 값이 다르면 경계가 생겨요. 이번에는 빛이 반대로 꺾여 바깥으로 벌어져요. 한 면의 반사는 (0.13 ÷ 3.07)² ≈ 0.2%예요.',
            why: ['기름의 굴절률이 커서 숨은 것이 아니에요. 1.47일 때는 무엇이 같았나요?', '', '두 값의 차는 0.13뿐이에요. 반사율을 어림해 보세요.'],
          },
          {
            h: '막을 입혀 되돌아온 빛을 지우면<br>그 빛은 어디로 갈까요?', p: '막과 유리는 빛을 흡수하지 않아요. 막이 없을 때는 4%가 되돌아오고 96%가 지나갔어요.',
            s: {nl: 1, g: 1, N: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {coat: 2}, after: {coat: 3}, then: m => { m.t = 0; }, ask: ['막 속에서 사라진다', '지나간 빛에 더해진다', '막을 데운다'], ok: 1,
            yes: '맞았어요. 모두 지나가요', yp: '두 물결이 지워졌다고 에너지가 없어지지는 않아요. 되돌아온 빛이 0%면 지나간 빛은 100%예요. 그래서 막을 입힌 렌즈는 더 밝게 보여 줘요.',
            why: ['빛의 에너지는 없어지지 않아요. 흡수하지 않는다면 나갈 길은 둘뿐이에요.', '', '막은 빛을 흡수하지 않는다고 했어요. 남은 길은 어느 쪽일까요?'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const G = pick(m); return [{id: 'nl', x: G.X(m.s.nl), y: G.y, r: 32}]; },
    pull(m, id, x) { const G = pick(m); m.mem.own = 1; m.set({nl: clamp(round(G.N(x) * 100) / 100, 1, 1.8)}, 'nl'); },
    draw(g, w, h, m) { room(g, w, h); const {ui} = m; if (ui.dip) dip(g, w, h, m); else if (ui.top) top(g, w, h, m); else if (ui.diff) diff(g, w, h, m); else if (ui.gems) gems(g, w, h, m); else if (ui.stack) stack(g, w, h, m); else if (ui.coat) coat(g, w, h, m); else if (ui.wet) wet(g, w, h, m); else bath(g, w, h, m); },
  };

  /* 값을 적지 않은 단계는 처음 값에서 시작한다 (바꿔 보던 값이 남지 않게) */
  for (const X of [pane, hide]) for (const q of X.steps.flatMap(q => q.tasks || [q])) q.s = q.s || {...X.s};
  Flow.add('X25-02', {parts: [pane, hide]});
})();
