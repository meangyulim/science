/* X42-01 여러 겹의 막: ① 막 한 겹(화살표 둘의 합) ② 여러 겹 거울(화살표가 한 줄로).
   화살표와 곡선은 모두 모형의 식(전달 행렬)으로 그린다. 계산은 X42-01-model.js (수직으로 들어온 빛) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X42_01;
  const {min, max, abs, round, floor, PI, cos, sin, hypot, exp} = Math, TAU = 2 * PI;
  const IN = C.orange, INT = C.orangeT, A1 = C.plum, A2 = C.blue, RI = C.red, FN = '#5650b4', DC = '#55636f', HI = '#3f5fae', OK = C.green;
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …]. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  const once = (t, K) => key(min(t, K[K.length - 1][0] - 1e-6), K);
  const sheet = (g, b, small, c = '#fff') => { g.save(); g.shadowColor = 'rgba(50,45,90,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, b.x, b.y, b.w, b.h, small ? 8 : 12, c); g.restore(); };
  const inside = (g, b, small, f) => { g.save(); g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, small ? 8 : 12); g.clip(); f(); g.restore(); };
  const force = (g, x, y, X, Y, c, w = 6, edge = 'rgba(255,255,255,.92)') => {
    const L = hypot(X - x, Y - y); if (L < 1.5) return;
    const u = [(X - x) / L, (Y - y) / L], n = [-u[1], u[0]], a = min(w * 2.2, L * .6), q = min(w, L) / 2, b = min(w * 1.35, L * .6), at = (d, e) => [x + u[0] * d + n[0] * e, y + u[1] * d + n[1] * e], P = [at(0, -q), at(L - a, -q), at(L - a, -b), at(L, 0), at(L - a, b), at(L - a, q), at(0, q)];
    pen.line(g, [...P, P[0]], edge, 3); pen.area(g, P, c);
  };
  const stage = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 8), y0 = A.y0 + (small ? 0 : 6); return {x: x0, y: y0, w: w - (small ? 6 : 24) - x0, h: h - y0 - (small ? 8 : 22)}; };
  const cut = (m, ...q) => { const S = stage(m), gap = m.small ? 6 : 16, W = S.w - gap * (q.length - 1), sum = q.reduce((a, b) => a + b); let x = S.x; return q.map(k => { const b = {x, y: S.y, w: W * k / sum, h: S.h}; x += b.w + gap; return b; }); };
  const T = (g, t, x, y, px, c, o = {}) => pen.text(g, t, x, y, px, {halo: 0, w: 600, c, ...o});
  const P = small => (small ? 13 : 16);
  const pc = v => { v = max(0, v); return v >= 99.995 ? '100' : v > 99 ? num(v, 2) : v >= 9.95 ? num(v) : trim(v, v < 1 ? 2 : 1); };
  const css = (c, a = 1) => `rgba(${c.join()},${a})`, hue = l => css(M.hue(l)), nf = (x, d = 2) => trim(x, d);
  /* 색을 진하게: 흰 몫을 덜어 낸다 */
  const vivid = (c, k = .8) => { const lo = min(...c) * k, hi = max(...c); return c.map(v => round((v - lo) / (hi - lo) * 235)); };
  const glass = n => `rgba(84,128,196,${(clamp((n - 1) / 1.6, 0, 1) * .5).toFixed(3)})`, FILM = 'rgba(122,120,214,.3)';
  const memo = new Map(), keep = (k, f) => { let v = memo.get(k); if (!v) { if (memo.size > 300) memo.clear(); memo.set(k, v = f()); } return v; };

  /* ══ 함께 쓰는 그림 ══ */
  /* 막의 단면. 빛은 위에서 아래로. 세 물결은 겹치는 것을 옆으로 떼어 그린다. o: {n, d, lam, b, dm 가장 두꺼울 때, film 막 이름, base 바닥 이름, only 들어온 것만} */
  const slab = (g, B, m, o) => {
    const {small, t} = m, px = P(small), ph = still ? .9 : t * TAU / 2.6, k = B.h * .27 / (o.dm || 200), y0 = B.y + B.h * (small ? .46 : .52), yb = y0 + o.d * k, W = B.w, q = TAU * k / 1, kk = TAU / (o.lam * k), b = o.b || M.NS, U = W * .085;
    sheet(g, B, small); inside(g, B, small, () => {
      g.fillStyle = glass(b); g.fillRect(B.x, yb, W, B.h); if (yb > y0 + .5) { g.fillStyle = FILM; g.fillRect(B.x, y0, W, yb - y0); pen.line(g, [[B.x, y0], [B.x + W, y0]], '#7a74c8', small ? 1.6 : 2.4); } pen.line(g, [[B.x, yb], [B.x + W, yb]], '#5b7cb0', small ? 1.6 : 2.4);
      const lane = (x, y1, y2, A, f, c, dn) => { const L = []; for (let y = y1; y <= y2 + 2.4; y += 2.5) { const Y = min(y, y2), e = ease((Y - y1) / (small ? 24 : 44)) * (dn ? ease((y2 - Y) / (small ? 24 : 44)) : 1); L.push([x + A * e * f(Y), Y]); } pen.line(g, L, c, small ? 2.2 : 3.6); }, top = B.y + (small ? 30 : 56), w1 = kk * o.n * (yb - y0), down = y => (y < y0 ? kk * (y - y0) : y < yb ? kk * o.n * (y - y0) : w1 + kk * b * (y - yb));
      const x1 = B.x + W * .2, x2 = B.x + W * .5, x3 = B.x + W * .8, e = small ? 4 : 7;
      lane(x1, top, B.y + B.h - (small ? 14 : 26), U, y => cos(down(y) - ph), IN, 1); pen.arrow(g, x1, B.y + B.h - (small ? 16 : 30), x1, B.y + B.h - (small ? 5 : 10), IN, small ? 2.2 : 3.6);
      if (!o.only) { lane(x2, top, y0, U, y => -cos(-kk * (y - y0) - ph), A1); pen.arrow(g, x2, top + 1, x2, top - (small ? 11 : 20), A1, small ? 2.2 : 3.6); lane(x3, top, yb, U * .7, y => -(o.n > b ? -1 : 1) * cos((y < y0 ? 2 * w1 - kk * (y - y0) : 2 * w1 - kk * o.n * (y - y0)) - ph), A2); pen.arrow(g, x3, top + 1, x3, top - (small ? 11 : 20), A2, small ? 2.2 : 3.6); pen.dot(g, x2 - U * cos(-ph), y0, e, A1); if (yb - y0 > 1) pen.dot(g, x3 - (o.n > b ? -1 : 1) * U * .7 * cos(w1 - ph), yb, e * .85, A2); }
      const ty = B.y + (small ? 11 : 20); T(g, '들어온 빛', x1 + (small ? 6 : B.w < 250 ? 4 : 0), ty, small ? 12.5 : B.w < 250 ? 14 : px, INT); if (!o.only) { T(g, '윗면', x2, ty, px, A1); T(g, '아랫면', x3, ty, px, A2); }
      const yl = B.y + B.h - (small ? 12 : 24); pen.chip(g, o.base || '유리 1.5', B.x + W - (small ? 5 : 12), yl, px, {al: 'right', c: '#2c4f8c'}); const fm = o.film || (small || B.w < 250 ? `막 ${nf(o.d, 0)} nm` : `막 ${nf(o.n)}, ${nf(o.d, 0)} nm`); if (yb - y0 > 2) { const fy = min(yb + (small ? 15 : 26), yl - (small ? 24 : 38)); pen.chip(g, fm, B.x + W * (small ? .36 : .34), fy, px, {al: 'left', c: FN}); }
    });
  };
  /* 화살표 둘을 이어 붙인다. 왼쪽은 더한 길이. o: {n, d, lam, b, cap 아래 글, scale} */
  const join2 = (g, B, m, o) => {
    const {small} = m, px = P(small), b = o.b || M.NS, [p, q] = M.two(o.n, o.d, o.lam, b), R = M.filmR(o.n, o.d, o.lam, b) * 100, bare = abs(M.r(1, b)), lp = abs(p[0]), lq = hypot(...q), yt = B.y + (small ? 39 : 62), ym = B.y + B.h - (small ? 36 : 68), lo = max(0, lq - lp), S = (ym - yt) / (max(bare * 1.02, lp + lq) + lo), y0 = ym - lo * S, x0 = B.x + B.w * (small ? .55 : .56), xs = B.x + B.w * .2, lw = small ? 7 : 12, tip = [x0, y0 - lp * S], end = [tip[0] + q[1] * S, tip[1] + q[0] * S], sum = hypot(p[0] + q[0], q[1]), side = lw * 1.25 * ((1 - cos(M.turn(o.n, o.d, o.lam) * PI / 180)) / 2) ** 3;
    sheet(g, B, small); T(g, '더한 길이', xs + (small ? 6 : 0), B.y + (small ? 13 : 25), px, RI); T(g, small || B.w < 270 ? '두 화살표' : '이어 붙인 두 화살표', x0 + (small ? 14 : 16), B.y + (small ? 13 : 25), px, C.soft);
    pen.line(g, [[B.x + B.w * .06, y0], [B.x + B.w * .94, y0]], '#c3cad4', 1.4); const yb = y0 - bare * S; pen.line(g, [[xs - B.w * .13, yb], [xs + B.w * .13, yb]], '#8b97a2', 1.6, [5, 4]); T(g, '막이 없을 때', xs + B.w * (small ? .02 : 0), yb - (small ? 9 : 14), small ? 12.5 : 14, C.soft, {w: 500, halo: 4});
    force(g, xs, y0, xs, y0 - sum * S, RI, lw * 1.15); if (sum * S < 1.5) pen.dot(g, xs, y0, small ? 3 : 5, RI);
    if (lq > .002) { g.beginPath(); g.arc(tip[0], tip[1], lq * S, 0, 7); g.strokeStyle = 'rgba(35,96,196,.28)'; g.lineWidth = 1.4; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); }
    force(g, x0, y0, tip[0], tip[1], A1, lw); force(g, tip[0] + side, tip[1], end[0] + side, end[1], A2, lw * .82);
    pen.chip(g, '윗면', x0 - lw - (small ? 2 : 6), y0 - max(small ? 14 : 26, lp * S * .42), px, {al: 'right', c: A1}); const cx = x0 + lq * S + (small ? 7 : 14), cm = B.x + B.w - px * 4.4; g.save(); g.globalAlpha *= clamp(lq * S / (small ? 8 : 14), 0, 1); pen.chip(g, '아랫면', min(cx, cm), tip[1] - lq * S * .94 * ease((cx - cm) / (small ? 12 : 24)), px, {al: 'left', c: A2}); g.restore();
    T(g, o.cap ? o.cap(R) : `되돌아온 빛 ${pc(R)}%`, B.x + B.w / 2, B.y + B.h - (small ? 16 : 32), small ? 14 : 20, RI);
  };
  const quiz = (g, B, m, t1) => { sheet(g, B, m.small); T(g, '?', B.x + B.w / 2, B.y + B.h * .46, m.small ? 46 : 92, RI); T(g, t1, B.x + B.w / 2, B.y + B.h - (m.small ? 22 : 44), P(m.small), C.soft); };
  /* 파장마다의 반사율. o: {k 이름, f(λ) 0~1, top %, lam, ttl, marks} */
  const sg = (B, small) => ({l: B.x + (small ? 30 : 56), r: B.x + B.w - (small ? 12 : 28), y0: B.y + B.h - (small ? 37 : 68), y1: B.y + (small ? 32 : 58)});
  const spec = (g, B, m, o) => {
    const {small} = m, px = P(small), G = sg(B, small), X = l => G.l + (G.r - G.l) * (l - 400) / 300, Y = v => G.y0 - (G.y0 - G.y1) * min(1, v * 100 / o.top), L = keep(o.k, () => Array.from({length: 151}, (_, i) => [400 + 2 * i, o.f(400 + 2 * i)]));
    sheet(g, B, small); T(g, o.ttl || (small ? '되돌아온 빛 (%)' : '색마다 되돌아온 빛 (%)'), B.x + (small ? 7 : 16), B.y + (small ? 13 : 25), px, RI, {al: 'left'});
    for (let i = 0; i <= 4; i++) { const v = o.top * i / 4, y = Y(v / 100); pen.line(g, [[G.l, y], [G.r, y]], '#edf0f5', 1.2); if (i % 2 === 0) T(g, nf(v, 1), G.l - (small ? 5 : 10), y, small ? 12.5 : 14, C.soft, {al: 'right', w: 500}); }
    const q = g.createLinearGradient(G.l, 0, G.r, 0); for (let i = 0; i <= 12; i++) q.addColorStop(i / 12, hue(400 + 25 * i)); g.save(); g.globalAlpha = .34; pen.area(g, [[G.l, G.y0], ...L.map(([l, v]) => [X(l), Y(v)]), [G.r, G.y0]], q); g.restore(); pen.line(g, L.map(([l, v]) => [X(l), Y(v)]), '#43505c', small ? 2 : 3.2);
    g.fillStyle = q; g.fillRect(G.l, G.y0, G.r - G.l, small ? 5 : 8); for (const l of small ? [400, 550, 700] : [400, 500, 600, 700]) T(g, `${l}`, X(l), G.y0 + (small ? 15 : 24), small ? 12.5 : 14, C.soft, {w: 500}); T(g, small ? '파장 (nm)' : '빛의 파장 (nm)', (G.l + G.r) / 2, G.y0 + (small ? 29 : 48), small ? 12.5 : px, INT);
    if (o.bare) { pen.line(g, [[G.l, Y(.04)], [G.r, Y(.04)]], '#8b97a2', 1.6, [6, 5]); T(g, '막이 없을 때', G.r - 2, Y(.04) + (small ? 10 : 15), small ? 12.5 : 14, C.soft, {al: 'right', w: 500, halo: 4}); }
    if (o.lam) { const v = o.f(o.lam), x = X(o.lam), y = Y(v); pen.line(g, [[x, G.y0], [x, y]], 'rgba(40,50,60,.55)', 1.5, [4, 4]); pen.dot(g, x, y, small ? 6 : 9.5, '#fff'); pen.dot(g, x, y, small ? 4.4 : 7.4, hue(o.lam)); const up = y > G.y1 + (small ? 26 : 42); pen.chip(g, `${nf(o.lam, 0)} nm ${pc(v * 100)}%`, clamp(x, G.l + (small ? 46 : 70), G.r - (small ? 46 : 64)), up ? y - (small ? 18 : 28) : y + (small ? 20 : 32), px, {c: RI, W: m.w}); }
    return {X, Y, G};
  };

  /* ══ 1. 한 겹 ══ */
  /* 안경: 왼쪽 알은 그대로, 오른쪽 알에는 막을 입힌다 */
  const specs = (g, w, h, m) => {
    const B = stage(m), {small, t, ui} = m, px = P(small), on = ui.specs === 2, k = still ? 1 : on ? once(t, [[0, 0], [.5, 0], [2.6, 1], [3, 1]]) : key(t, [[0, 0], [1, 0], [3.4, 1], [6.4, 1], [7.4, 0]]), R = min(B.w * .2, B.h * .33), cy = B.y + B.h * .5, X = [B.x + B.w * .27, B.x + B.w * .73], sh = still ? 0 : sin(t * .8) * R * .07;
    sheet(g, B, small); inside(g, B, small, () => {
      pen.fade(g, B.x, B.y, B.w, B.h, '#eef0f8', '#dcdfee'); pen.line(g, [[X[0] + R, cy - R * .2], [B.x + B.w / 2, cy - R * .42], [X[1] - R, cy - R * .2]], '#3b4250', R * .13); pen.line(g, [[X[0] - R, cy - R * .3], [B.x - 9, cy - R * .5]], '#3b4250', R * .13); pen.line(g, [[X[1] + R, cy - R * .3], [B.x + B.w + 9, cy - R * .5]], '#3b4250', R * .13);
      X.forEach((x, i) => { g.save(); g.beginPath(); g.ellipse(x, cy, R, R * .84, 0, 0, 7); g.fillStyle = '#39435e'; g.fill(); g.clip(); const e = (dx, dy) => [x + dx * R, cy + dy * R]; g.beginPath(); g.ellipse(...e(0, .12), R * .5, R * .25, 0, 0, 7); g.fillStyle = '#e9e4dc'; g.fill(); pen.dot(g, ...e(.02, .12), R * .21, '#6b4a30'); pen.dot(g, ...e(.02, .12), R * .1, '#1d1612');
        /* 창문이 비친 자리. 밝기는 실제 몫(4%)보다 키웠다 */
        const pane = (c, a) => { if (a < .01) return; g.save(); g.globalAlpha *= a; for (const [a1, b1] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const u = -.62 + a1 * .33, v = -.5 + b1 * .33, s = -.12; pen.area(g, [[u, v], [u + .29, v + .29 * s], [u + .29, v + .29 * s + .28], [u, v + .28]].map(([p, q]) => [x + p * R + sh, cy + (q + a1 * .04 * -1) * R]), c); } g.restore(); };
        if (!i) pane('#fff', .86); else { const edge = x - R + 2 * R * k; g.save(); g.beginPath(); g.rect(edge, cy - R, 2 * R, 2 * R); g.clip(); pane('#fff', .86); g.restore(); g.save(); g.beginPath(); g.rect(x - R, cy - R, edge - x + R, 2 * R); g.clip(); g.fillStyle = 'rgba(122,120,214,.2)'; g.fillRect(x - R, cy - R, 2 * R, 2 * R); if (on) pane(css(vivid(M.tone(l => M.filmR(1.38, 100, l), 1))), .34); else { pen.box(g, x - R * .74, cy - R * .72, R * .86, R * .86, R * .1, '#6a6f9c'); T(g, '?', x - R * .31, cy - R * .28, R * .56, '#fff'); } g.restore(); if (k > .01 && k < .99) pen.line(g, [[edge, cy - R], [edge, cy + R]], '#b9b6f2', small ? 2 : 4); }
        g.restore(); g.beginPath(); g.ellipse(x, cy, R, R * .84, 0, 0, 7); g.strokeStyle = '#3b4250'; g.lineWidth = R * .13; g.stroke(); });
      const y = B.y + B.h - (small ? 15 : 30); pen.chip(g, small ? '그냥 유리 4%' : '그냥 유리: 4%가 비쳐요', X[0], y, px, {c: C.soft}); pen.chip(g, on && k > .9 ? (small ? '막 입힌 유리 1.4%' : '막을 입힌 유리: 1.4%만 비쳐요') : small ? '막 입힌 유리' : '막을 한 겹 입힌 유리', X[1], y, px, {c: FN, W: w}); T(g, '비친 창문은 밝게 나타냈어요', B.x + (small ? 8 : 18), B.y + (small ? 13 : 25), small ? 12.5 : 14, C.soft, {al: 'left', w: 500});
    });
  };
  /* 물결 ↔ 도는 화살표 */
  const wheel = (g, w, h, m) => {
    const B = stage(m), {small, t} = m, px = P(small), a = .62, b = .5, lag = key(still ? 3 : t, [[0, 0], [1, 0], [2.6, PI * .6], [5, PI * .6], [6.6, PI], [9, PI], [10.4, TAU]]), ph = still ? .9 : t * TAU / 2.6, R = min(B.h * .36, B.w * .2), cx = B.x + B.w * (small ? .21 : .22), cy = B.y + B.h * .53, x0 = B.x + B.w * .48, x1 = B.x + B.w - (small ? 10 : 24), lw = small ? 6 : 10, S = R / 1.14, sy = f => [a * sin(f), b * sin(f - lag)];
    sheet(g, B, small); g.beginPath(); g.arc(cx, cy, a * S, 0, 7); g.strokeStyle = 'rgba(160,58,148,.28)'; g.lineWidth = 1.4; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); pen.line(g, [[cx - R, cy], [x1, cy]], '#dfe3ea', 1.3);
    const p = [cx + a * S * cos(ph), cy - a * S * sin(ph)], e = [p[0] + b * S * cos(ph - lag), p[1] - b * S * sin(ph - lag)], W = (f, c, lw2) => pen.line(g, Array.from({length: 91}, (_, i) => [x0 + (x1 - x0) * i / 90, cy - S * f(ph - i / 90 * TAU * 1.7)]), c, lw2);
    W(f => sy(f)[0], css([150, 70, 150], .75), small ? 1.8 : 3); W(f => sy(f)[1], css([35, 96, 196], .75), small ? 1.8 : 3); W(f => sy(f)[0] + sy(f)[1], RI, small ? 3 : 5);
    pen.line(g, [e, [x0, e[1]]], 'rgba(194,58,43,.55)', 1.4, [4, 4]); force(g, cx, cy, ...p, A1, lw); force(g, ...p, ...e, A2, lw); pen.line(g, [[cx, cy], e], RI, small ? 2 : 3.4, [6, 4]); pen.dot(g, ...e, small ? 4 : 6.5, RI); pen.dot(g, x0, e[1], small ? 4 : 6.5, RI);
    const y = B.y + (small ? 14 : 26); T(g, '윗면', B.x + (small ? 8 : 20), y, px, A1, {al: 'left'}); T(g, '아랫면', B.x + (small ? 42 : 66), y, px, A2, {al: 'left'}); T(g, '더한 물결', x1, y, px, RI, {al: 'right'}); const z = abs(((lag / TAU) % 1)); T(g, z < .03 || z > .97 ? '박자가 같으면 가장 커요' : abs(z - .5) < .02 ? '반 바퀴 늦으면 거의 지워져요' : `아랫면이 ${round(z * 360)}° 늦어요`, B.x + B.w / 2, B.y + B.h - (small ? 13 : 26), px, C.ink);
  };
  const QD = (n, l = 550) => M.quarter(n, l);
  const dSweep = t => (still ? 99.64 : key(t, [[0, 0], [.7, 0], [3, 99.64], [5.6, 99.64], [7.4, 199.3], [8.6, 199.3], [10.2, 0]]));
  const nSweep = t => (still ? 1.2247 : key(t, [[0, 1.38], [1, 1.38], [2.8, 1.2247], [5.8, 1.2247], [7.2, 1.5], [8.4, 1.5], [9.8, 1.38]]));
  const lSweep = t => (still ? 420 : key(t, [[0, 550], [1, 550], [3.2, 410], [5, 410], [8, 700], [9.6, 700], [11, 550]]));
  const lensc = (g, B, m) => { const {small} = m, c = css(vivid(M.tone(l => M.filmR(1.38, 100, l), 1))), r = small ? 13 : 26, x = B.x + B.w - r - (small ? 8 : 18), y = B.y + (small ? 44 : 74) + r; return {c, r, x, y}; };
  const one = (g, w, h, m) => {
    const {s, ui, t, small} = m;
    if (ui.slab === 1) { const [B, Q] = cut(m, 1, 1); slab(g, B, m, {n: 1.38, d: 100, lam: 550}); /* 뒤집힘: 줄의 물결 */
      const px = P(small); sheet(g, Q, small); T(g, small ? '둘 다 뒤집혀요' : '둘 다 뒤집혀서 되돌아와요', Q.x + Q.w / 2, Q.y + (small ? 13 : 25), px, C.ink); const T0 = 4.7, x = still ? 3.5 : t % T0, H = (Q.h - (small ? 26 : 50)) / 2; inside(g, Q, small, () => [[1, 1.38, '공기', '막', A1, .16], [1.38, 1.5, '막', '유리', A2, .042]].forEach(([a, b, na, nb, c], i) => { const y0 = Q.y + (small ? 26 : 50) + H * (i + .56), xb = Q.x + Q.w * .58, U = H * .36, u = x - 2, f = v => exp(-((v / .26) ** 2)), sp = Q.w * .24, al = still ? 1 : min(1, x / .3, (T0 - x) / .3); g.fillStyle = i ? glass(1.5) : FILM; g.fillRect(xb, y0 - H * .5, Q.w, H * .94); if (i) { g.fillStyle = FILM; g.fillRect(Q.x, y0 - H * .5, xb - Q.x, H * .94); } pen.line(g, [[xb, y0 - H * .5], [xb, y0 + H * .44]], '#5b7cb0', small ? 1.6 : 2.4); const L = [], K = []; for (let X = Q.x; X <= xb; X += 2.5) { L.push([X, y0 - U * (X > xb + 99 ? 0 : f(u - (X - xb) / sp))]); K.push([X, y0 + U * .6 * f(u + (X - xb) / sp)]); } g.save(); g.globalAlpha = al; if (u < .5) pen.line(g, L, IN, small ? 2.4 : 4); if (u > -.5) pen.line(g, K, c, small ? 2.4 : 4); g.restore(); T(g, na, Q.x + (small ? 7 : 16), y0 + H * .33, px, i ? FN : C.soft, {al: 'left', halo: 3}); T(g, nb, Q.x + Q.w - (small ? 7 : 16), y0 + H * .33, px, i ? '#2c4f8c' : FN, {al: 'right', halo: 3}); })); return; }
    if (ui.slab === 2) { const [B, Q] = cut(m, 1, 1.15), d = dSweep(t), o = {n: 1.38, d, lam: 550}; slab(g, B, m, o); join2(g, Q, m, o); return; }
    if (ui.slab === 3) { const [B, Q] = cut(m, 1, 1.15), n = nSweep(t), o = {n, d: QD(n), lam: 550, film: `막 ${nf(n)}`}; slab(g, B, m, o); join2(g, Q, m, o); return; }
    if (ui.slab === 4) { const [B, Q] = cut(m, 1.25, 1), l = lSweep(t), z = lensc(g, B, m); spec(g, B, m, {k: 'c100', f: v => M.filmR(1.38, 100, v), top: 6, lam: l, bare: 1}); join2(g, Q, m, {n: 1.38, d: 100, lam: l}); pen.dot(g, z.x, z.y - (small ? 12 : 18), z.r * .8, '#3b4250'); pen.dot(g, z.x, z.y - (small ? 12 : 18), z.r * .66, z.c); return; }
    if (ui.slab === 5) { const q = {n: s.n, d: s.d, lam: s.lam}, f = {k: `f${s.n.toFixed(3)}-${s.d.toFixed(1)}`, f: v => M.filmR(s.n, s.d, v), top: s.n > 1.52 ? 40 : 6, lam: s.lam, bare: 1}; if (small) { const [B, Q] = cut(m, 1, 1.05); join2(g, B, m, q); spec(g, Q, m, f); } else { const [A, B, Q] = cut(m, .8, 1, 1.15); slab(g, A, m, {...q, dm: 300}); join2(g, B, m, q); spec(g, Q, m, f); } return; }
    if (ui.slab === 6) { const [B, Q] = cut(m, 1, 1.1), q = {n: s.n, d: s.d, lam: s.lam, dm: 300}; slab(g, B, m, q); if (ui.hide) quiz(g, Q, m, small ? '가장 적게 되돌아오게' : '되돌아온 빛이 가장 적게 해 보세요'); else join2(g, Q, m, q); return; }
    if (ui.ge) { const [B, Q] = cut(m, 1, 1.1), on = ui.ge === 2, n = on ? (still ? 2 : once(t, [[0, 2.6], [.5, 2.6], [2.8, 2], [3, 2]])) : 2, l = 800, q = {n, d: QD(n, l), lam: l, b: 4, base: '바닥 4', film: on ? `막 ${nf(n)}` : '막 ?', dm: 200}; slab(g, B, m, {...q, d: on ? q.d : 110, only: !on}); if (on) join2(g, Q, m, q); else quiz(g, Q, m, '막의 굴절률은?'); return; }
    if (ui.half) { const [B, Q] = cut(m, 1, 1.1), on = ui.half === 2, d = on ? (still ? 199.28 : once(t, [[0, 99.64], [.6, 99.64], [3, 199.28], [3.2, 199.28]])) : 199.28, q = {n: 1.38, d, lam: 550}; slab(g, B, m, {...q, only: !on, film: on ? 0 : small ? '막 속 반 파장' : '막 속 파장의 절반'}); if (on) join2(g, Q, m, q); else quiz(g, Q, m, '되돌아온 빛은?'); }
  };
  const fR = s => M.filmR(s.n, s.d, s.lam) * 100, ANG = s => M.turn(s.n, s.d, s.lam), deg = v => num(v);
  const film = {
    k: '한 겹', nick: '막 한 겹',
    s: {n: 1.38, d: 100, lam: 550}, b: {n: 1.38, d: 100, lam: 550}, act: 'd', cols: '1.05fr 1.2fr 1.1fr',
    n: {
      d: {i: 1, at: [0, 0], n: '막의 두께 d', u: 'nm', min: 0, max: 300, step: 5, x0: 0, c: DC, tag: () => ''},
      lam: {i: 1, at: [0, 1], n: '빛의 파장 λ', u: 'nm', min: 400, max: 700, step: 10, x0: 400, c: INT, tag: () => ''},
      ang: {at: [1, 0], n: '아랫면 화살표가 돈 각', un: () => '°', fmt: deg, c: A2, f: ANG, lo: () => 0, tag: () => '', e: s => `360° × 2 × ${tint(FN, nf(s.n))} × ${tint(DC, num(s.d))} ÷ ${tint(INT, num(s.lam))}`},
      n: {i: 1, at: [1, 1], n: '막의 굴절률 n₁', d: 2, fmt: v => nf(v), min: 1, max: 2.4, step: .01, x0: 1, c: FN, tag: () => ''},
      R: {at: [2, .5], n: '되돌아온 빛', u: '%', d: 1, fmt: pc, c: RI, f: fR, lo: () => 0, tag: () => '', e: s => `더한 길이 ${nf(Math.sqrt(fR(s) / 100), 3)}의 제곱`},
    },
    l: [['d', 'ang', '막을 다녀온 길'], ['lam', 'ang', '파장으로 나눠요'], ['ang', 'R', '화살표의 방향'], ['n', 'R', '화살표의 길이']],
    steps: [
      {
        k: '예상', h: '안경알에 투명한 막을 입히면<br>비치는 빛은 어떻게 될까요?', p: '유리 앞면은 빛의 4%를 되돌려요. 여기에 막을 한 겹 입히면 빛이 부딪히는 면이 하나 더 늘어요.',
        show: [], fix: 1, ui: {specs: 1}, ask: ['면이 늘어 더 많이 비친다', '투명하니 그대로다', '오히려 덜 비친다'],
        a: {h: '면이 늘었는데<br>덜 비쳐요', show: [], ui: {specs: 2}, p: ['면은 늘었지만 두 면에서 되돌아온 빛이 서로를 지워요.', '막도 빛을 되돌려요. 그런데 두 면에서 되돌아온 빛이 서로를 지워요.', '맞아요. 두 면에서 되돌아온 빛이 서로를 지워요. 남은 빛은 옅은 보랏빛이에요.']},
        go: '어떻게 지울까요?',
      },
      {k: '두 면', h: '막을 입히면<br>되돌아오는 빛이 둘이 돼요', p: '하나는 막의 윗면에서, 하나는 아랫면에서 와요. 둘 다 굴절률이 더 큰 쪽에 부딪혀 똑같이 뒤집혀요. 그래서 둘의 차이는 막을 다녀온 길뿐이에요. 물결은 옆으로 떼어 그렸고 크기는 비율대로가 아니에요.', show: [], fix: 1, ui: {slab: 1}},
      {k: '화살표', h: '물결 하나는<br>도는 화살표 하나예요', p: '화살표의 길이는 진폭, 방향은 박자예요. 늦게 온 물결은 그만큼 덜 돈 화살표예요. 두 화살표를 이어 붙인 끝이 더한 물결을 그려요. 아랫면 화살표의 길이는 보기 쉽게 정했어요.', show: [], fix: 1, ui: {wheel: 1}},
      {k: '두께', h: '막이 두꺼워지면<br>아랫면 화살표가 돌아요', p: '초록빛 550 nm와 굴절률 1.38인 막이에요. 두께가 100 nm면 막 속 파장의 4분의 1이에요. 다녀온 길은 절반이라 반 바퀴 돌아 반대로 서요. 더 두꺼우면 다시 한 바퀴가 돼요.', show: ['d', 'lam', 'ang'], lit: ['d', 'ang'], fix: 1, ui: {slab: 2}},
      {k: '굴절률', h: '길이까지 같으면<br>빛이 모두 지워져요', p: '막의 굴절률이 √1.5 ≈ 1.22면 두 화살표의 길이가 같아요. 이렇게 굴절률이 작고 단단한 물질은 드물어서 1.38인 플루오린화 마그네슘을 많이 써요. 그래도 4%가 1.4%로 줄어요.', show: ['d', 'lam', 'ang', 'n', 'R'], lit: ['n', 'R'], fix: 1, ui: {slab: 3}},
      {k: '색', h: '초록은 지워지고<br>보라와 빨강이 남아요', p: '막의 두께는 초록빛에 맞췄어요. 파장이 짧은 보랏빛은 반 바퀴를 넘게 돌고 긴 빨간빛은 덜 돌아요. 그래서 안경알이 옅은 보랏빛으로 보여요. 둥근 견본의 색은 진하게 나타냈어요.', show: ['d', 'lam', 'ang', 'n', 'R'], lit: ['lam', 'ang', 'R'], fix: 1, act: 'lam', ui: {slab: 4}},
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const a = ANG(s), R = fR(s); return s.n > 1.505 ? (R > 4.05 ? '굴절률이 유리보다 크면<br>오히려 더 많이 비쳐요' : '막이 없을 때와<br>같아졌어요') : R < .05 ? '거의 모두<br>지워졌어요' : `아랫면 화살표가 ${deg(a)}° 돌아<br>${pc(R)}%가 되돌아와요`; }, p: '곡선은 색마다 되돌아온 빛이에요. 막 속을 여러 번 오간 아주 적은 빛은 셈에만 넣고 화살표로 그리지 않았어요. 굴절률은 색이 달라도 같다고 봤어요. <b>n₁d = λ/4, n₁ = √(n₀n<sub>s</sub>)</b>',
        s: {n: 1.38, d: 100, lam: 550}, b: {n: 1.38, d: 100, lam: 550}, act: 'd', ui: {slab: 5, c: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '주황빛이 가장 적게 비치는<br>막의 두께를 찾아보세요', p: '빛의 파장은 600 nm, 막의 굴절률은 1.25예요. 아래 유리는 1.5예요.', s: {n: 1.25, d: 40, lam: 600}, b: {n: 1.25, d: 40, lam: 600}, act: 'd', show: [], fix: ['n', 'lam'], ui: {slab: 6, hide: 1}, btn: '이 두께예요', after: {hide: 0}, ok: ({s}) => abs(s.d - 120) < 2,
            yes: '맞았어요. 120 nm예요', yp: '막 속의 파장은 600 ÷ 1.25 = 480 nm예요. 그 4분의 1은 120 nm예요.', no: ({s}) => `아랫면 화살표가 ${deg(ANG(s))}° 돌았어요. ${ANG(s) < 180 ? '아직 반 바퀴가 안 돼요.' : '반 바퀴를 넘었어요.'}`,
          },
          {
            h: '굴절률 4인 바닥에서 빛을<br>모두 지우는 막은 무엇일까요?', p: '적외선 카메라의 렌즈는 굴절률이 약 4인 저마늄으로 만들어요. 두께는 막 속 파장의 4분의 1로 맞췄어요.', s: {n: 1.38, d: 100, lam: 550}, show: [], lit: [], keep: 1, fix: 1, ui: {ge: 1}, after: {ge: 2}, then: m => { m.t = 0; }, ask: ['굴절률 1.22', '굴절률 2', '굴절률 2.5'], ok: 1,
            yes: '맞았어요. 굴절률 2예요', yp: '(n₁ − 1)/(n₁ + 1) = (4 − n₁)/(4 + n₁)을 풀면 n₁ = √(1 × 4) = 2예요. 두 면의 진폭이 모두 ⅓이에요.', why: ['유리(1.5)에 맞는 값이에요. 바닥이 바뀌면 아랫면의 화살표 길이도 달라져요.', '', '두 굴절률의 평균이에요. 굴절률의 차가 아니라 비가 같아야 길이가 같아요.'],
          },
          {
            h: '두께가 막 속 파장의 절반이면<br>얼마나 비칠까요?', p: '굴절률 1.38인 막을 4분의 1 파장이 아니라 절반 파장 두께로 입혔어요. 빛은 초록빛 하나예요.', s: {n: 1.38, d: 200, lam: 550}, show: [], lit: [], keep: 1, fix: 1, ui: {half: 1}, after: {half: 2}, then: m => { m.t = 0; }, ask: ['모두 지워진다', '막이 없을 때와 같다', '막이 없을 때의 두 배'], ok: 1,
            yes: '맞았어요. 막이 없을 때와 같아요', yp: '다녀온 길이 꼭 한 파장이라 아랫면 화살표가 한 바퀴 돌아 제자리로 와요. 되돌아온 빛은 유리만 있을 때와 같은 4%예요.', why: ['반대로 서려면 반 바퀴를 돌아야 해요. 절반 파장 두께를 다녀오면 몇 바퀴일까요?', '', '두 화살표가 나란해지기는 해요. 그래도 막이 있으면 윗면 화살표가 유리만 있을 때보다 짧아요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const G = m.small ? cut(m, 1, 1.05)[1] : cut(m, .8, 1, 1.15)[2], q = sg(G, m.small); return [{id: 'lam', x: q.l, y: q.y0 - 30, w: q.r - q.l, h: 60}]; },
    pull(m, id, x) { const G = m.small ? cut(m, 1, 1.05)[1] : cut(m, .8, 1, 1.15)[2], q = sg(G, m.small); m.set({lam: clamp(round((400 + 300 * (x - q.l) / (q.r - q.l)) / 10) * 10, 400, 700)}, 'lam'); },
    draw(g, w, h, m) { pen.fade(g, 0, 0, w, h, '#ebe7f5', '#faf9fd'); const {ui} = m; if (ui.specs) specs(g, w, h, m); else if (ui.wheel) wheel(g, w, h, m); else one(g, w, h, m); },
  };
  /* ══ 2. 여러 겹 거울 ══ */
  const TH = M.LAM / 4 / M.NL, cH = '#7f9fdc', cL = '#dfe8f7', GR = hue(550);
  /* 세로로 선 막 더미. x0 에서 시작, k 는 px/nm, N 쌍 */
  const pile = (g, x0, y, h, k, N, nh, part = 1) => { const L = M.pairs(N, nh), a = clamp((nh - 1.45) / .95, 0, 1); let x = x0; L.slice(0, round(L.length * part)).forEach(([, d], i) => { g.fillStyle = i % 2 ? cL : `rgb(${[[223, 95], [232, 138], [247, 214]].map(([p, q]) => round(mix(p, q, .2 + .8 * a))).join()})`; g.fillRect(x, y, d * k + .6, h); x += d * k; }); pen.line(g, [[x0, y], [x0, y + h]], HI, 1.4); return x; };
  /* 빛줄기: 폭이 빛의 몫. 화살촉이 흘러간다. dir 1 오른쪽, −1 왼쪽 */
  const ray = (g, m, x1, x2, y, hh, q, c, dir) => { const H = max(1, hh * q); if (q < 1e-5) return; g.save(); g.globalAlpha *= .3; g.fillStyle = c; g.fillRect(x1, y - H / 2, x2 - x1, H); g.restore(); const gap = m.small ? 30 : 54, e = min(m.small ? 6 : 11, H * .5 + 2), t = still ? .5 : m.t; g.save(); g.beginPath(); g.rect(x1, y - hh, x2 - x1, 2 * hh); g.clip(); for (let u = (t * (m.small ? 34 : 62)) % gap; u < x2 - x1 + e; u += gap) { const x = dir > 0 ? x1 + u : x2 - u; pen.line(g, [[x - dir * e, y - e], [x, y], [x - dir * e, y + e]], c, m.small ? 2 : 3.2); } g.restore(); };
  /* 거울 한 장. o: {N, nh, lam, c 들어온 색, cr, ct, hide, note, part} */
  const mirror = (g, B, m, o) => {
    const {small} = m, px = P(small), R = o.hide ? 0 : o.q || M.mirR(o.N, o.nh, o.lam || 550), W = B.w * (o.narrow ? .3 : .36), n = max(8, o.N), per = (M.LAM / 4) * (1 / o.nh + 1 / M.NL), k = W / (n * per), w0 = o.N * per * k, x0 = B.x + B.w * .5 - w0 / 2, y = B.y + (small ? 26 : 50), h = B.h - (small ? 54 : 104), hb = h * .27, y1 = y + h * .27, y2 = y + h * .72, c = o.c || '#2fae2a';
    sheet(g, B, small); inside(g, B, small, () => { const x = pile(g, x0, y, h, k, o.N, o.nh), gl = small ? 9 : 18; g.fillStyle = 'rgba(122,160,214,.34)'; g.fillRect(x, y, gl, h); pen.line(g, [[x, y], [x, y + h], [x + gl, y + h], [x + gl, y], [x, y]], '#5b7cb0', 1.4); if (B.w > (small ? 300 : 480)) T(g, '유리', x + gl / 2, y + h + (small ? 14 : 27), px, '#2c4f8c');
      ray(g, m, B.x, x0, y1, hb, 1, c, 1); if (!o.hide) { ray(g, m, B.x, x0, y2, hb, R, o.cr || c, -1); ray(g, m, x + gl, B.x + B.w, y1, hb, 1 - R, o.ct || c, 1); } });
    const ty = B.y + (small ? 13 : 25), by = B.y + B.h - (small ? 14 : 27); T(g, o.in || '들어온 빛 100%', B.x + (small ? 7 : 16), ty, px, INT, {al: 'left'}); if (o.hide) { T(g, '?', B.x + B.w * .15, y2, small ? 32 : 58, RI); T(g, '?', B.x + B.w * .87, y1, small ? 32 : 58, A2); } else { T(g, `${small && B.w < 260 ? '돌아온 빛' : '되돌아온 빛'} ${o.rt || pc(R * 100) + '%'}`, B.x + (small ? 7 : 16), by, px, RI, {al: 'left'}); if (!o.nt) T(g, `${small ? '샌 빛' : '지나간 빛'} ${o.tt || pc((1 - R) * 100) + '%'}`, B.x + B.w - (small ? 7 : 16), by, px, A2, {al: 'right'}); } if (o.note !== 0) T(g, o.note || `${o.N}쌍, ${2 * o.N}겹`, B.x + B.w - (small ? 7 : 16), ty, px, HI, {al: 'right'});
  };
  const build = t => (still ? 8 : floor(key(t, [[0, 0], [.8, 0], [4.6, 8.4], [8, 8.4], [8.9, 0]])));
  /* 경계마다 화살표가 도는 까닭 */
  const flips = (g, w, h, m) => {
    const B = stage(m), {small, t} = m, px = P(small), T0 = 10.5, x = still ? 8 : t % T0, al = still ? 1 : min(1, x / .25 + .25, (T0 - x) / .35), a = ease((x - 1) / 1.3), b = ease((x - 2.9) / 2.8), yl = B.y + (small ? 28 : 54), lh = B.h * (small ? .3 : .34), W = B.w / 6, yd = yl + lh + (small ? 31 : 62), r = min(W * .36, small ? 20 : 42), nm = ['공기', '높음', '낮음', '높음', '낮음', '유리'], col = ['#fff', cH, cL, cH, cL, 'rgba(122,160,214,.34)'];
    sheet(g, B, small); inside(g, B, small, () => { nm.forEach((q, i) => { g.fillStyle = col[i]; g.fillRect(B.x + W * i, yl, W + .5, lh); T(g, q, B.x + W * (i + .5), yl + lh * .5, px, i % 2 && i < 5 ? '#fff' : HI); }); for (let i = 1; i < 6; i++) pen.line(g, [[B.x + W * i, yl], [B.x + W * i, yl + lh]], HI, small ? 1.4 : 2.2); });
    T(g, small ? '막은 모두 4분의 1 파장' : '막의 두께는 모두 막 속 파장의 4분의 1이에요', B.x + B.w / 2, B.y + (small ? 14 : 27), px, HI); g.save(); g.globalAlpha = al;
    for (let i = 0; i < 5; i++) { const X = B.x + W * (i + 1), flip = i % 2 === 0, turn = (flip ? a * PI : 0) + b * i * PI, c = [A1, A2][i % 2]; pen.dot(g, X, yd, r * 1.06, '#f2f3f9'); force(g, X - r * .86 * sin(turn), yd + r * .86 * cos(turn), X + r * .86 * sin(turn), yd - r * .86 * cos(turn), c, small ? 6 : 11); }
    g.restore(); const y1 = yd + r + (small ? 14 : 28), dy = small ? 17 : 29, half = ['0', '½', '1', '1½', '2']; for (let i = 0; i < 5; i++) { const X = B.x + W * (i + 1); g.save(); g.globalAlpha = .3 + .7 * a; T(g, i % 2 ? (small ? '0' : '그대로') : small ? '½' : '뒤집혀서 ½', X, y1, small ? 13 : 15, i % 2 ? C.soft : RI); g.restore(); g.save(); g.globalAlpha = .3 + .7 * b; T(g, small ? `+${half[i]}` : `길이 달라 ${half[i]}`, X, y1 + dy, small ? 13 : 15, C.orangeT); g.restore(); }
    T(g, '(바퀴)', B.x + B.w - (small ? 4 : 14), y1 + dy * .5, small ? 12.5 : 14, C.soft, {al: 'right', w: 500});
    T(g, x > 5.7 && x < T0 - .3 ? '모두 같은 쪽을 봐요' : x > 2.9 ? '막을 다녀온 만큼 더 돌아요' : x > 1 ? '굴절률이 큰 쪽에서 반 바퀴' : '경계마다 되돌아온 화살표', B.x + B.w / 2, B.y + B.h - (small ? 11 : 24), px, x > 5.7 && x < T0 - .3 ? OK : C.ink);
  };
  /* 쌍을 더할 때마다 늘어난 길이를 이어 붙인다 */
  const AMP = N => Math.sqrt(M.mirR(N, 2.4));
  const chain = (g, w, h, m) => {
    const B = stage(m), {small, t} = m, px = P(small), u = still ? 9 : key(t, [[0, 1], [.6, 1], [6.2, 9], [9.4, 9], [10.2, 1]]), l = B.x + (small ? 14 : 36), r = B.x + B.w - (small ? 14 : 36), L = r - l, y = B.y + B.h * .24, lw = small ? 9 : 17, n = min(8, floor(u) - 1);
    sheet(g, B, small); T(g, '이어 붙인 화살표', l, B.y + (small ? 13 : 26), px, A1, {al: 'left'}); pen.line(g, [[r, y - lw * 1.3], [r, y + lw * 1.3]], '#43505c', 2); T(g, '들어온 빛 1', r, B.y + (small ? 13 : 26), px, INT, {al: 'right'}); pen.line(g, [[l, y + lw * 1.3], [r, y + lw * 1.3]], '#d3d8e0', 1.3);
    for (let i = 0; i <= 8; i++) { const a = i ? AMP(i - 1) : 0, b = AMP(i), k = clamp(u - i, 0, 1); if (k > 0) force(g, l + L * a, y, l + L * mix(a, b, k), y, i % 2 ? A2 : A1, lw); }
    const y0 = B.y + B.h - (small ? 24 : 46), y1 = B.y + B.h * .47, W = L / 9; pen.line(g, [[l, y0], [r, y0]], '#aab4c0', 1.5); pen.line(g, [[l, y1], [r, y1]], '#d3d8e0', 1.3, [5, 4]); T(g, '빛의 세기 100%', l, y1 - (small ? 9 : 16), small ? 12.5 : 14, C.soft, {al: 'left', w: 500});
    for (let i = 0; i <= 8; i++) { const k = clamp(u - i, 0, 1), R = M.mirR(i, 2.4), H = (y0 - y1) * R * k, x = l + W * (i + .5); if (k > 0) pen.box(g, x - W * (small ? .46 : .32), y0 - H, W * (small ? .92 : .64), H, small ? 2 : 4, i === n ? RI : 'rgba(194,58,43,.5)'); T(g, small ? `${i}` : `${i}쌍`, x, y0 + (small ? 12 : 22), small ? 12.5 : 15, C.soft, {w: 500}); if (k > .9 && (!small || i < 6 || i === 8)) { const s = trim(R * 100, R > .99 ? 1 : 0) + (small && i && i < 8 ? '' : '%'), up = H < (small ? 20 : 40) || (small && i === 8); T(g, s, x - (small && i === 8 ? 5 : 0), up ? y0 - H - (small ? 9 : 14) : y0 - H + (small ? 11 : 20), small ? 12.5 : 15, up ? RI : '#fff'); } }
  };
  /* 막 더미 속의 전기장 */
  const fade = (g, w, h, m) => {
    const B = stage(m), {small, t} = m, px = P(small), N = 6, nh = 2.4, L = M.pairs(N, nh), Z = L.reduce((a, q) => a + q[1], 0), x0 = B.x + B.w * .3, k = B.w * .56 / Z, xe = x0 + Z * k, y0 = B.y + B.h * .53, U = B.h * .17, ph = still ? .5 : t * TAU / 2.8;
    const S = keep(`fade${small}-${round(B.w)}`, () => Array.from({length: 260}, (_, i) => { const x = B.x + B.w * i / 259; return [x, M.field(L, 1, M.NS, 550, (x - x0) / k)]; }));
    sheet(g, B, small); inside(g, B, small, () => { const y = B.y + (small ? 26 : 50), hh = B.h - (small ? 52 : 100); pile(g, x0, y, hh, k, N, nh); g.fillStyle = 'rgba(122,160,214,.34)'; g.fillRect(xe, y, B.w, hh); pen.line(g, [[B.x, y0], [B.x + B.w, y0]], 'rgba(90,100,115,.5)', 1.3); for (const s of [1, -1]) pen.line(g, S.map(([x, e]) => [x, y0 - s * U * hypot(...e)]), 'rgba(217,100,12,.65)', small ? 1.6 : 2.4, [6, 4]); pen.line(g, S.map(([x, e]) => [x, y0 - U * (e[0] * cos(ph) - e[1] * sin(ph))]), IN, small ? 2.8 : 4.8); });
    T(g, '공기', B.x + B.w * .15, B.y + (small ? 13 : 25), px, C.soft); T(g, small ? '막 12겹' : '막 12겹 (높은 것과 낮은 것)', (x0 + xe) / 2, B.y + (small ? 13 : 25), px, HI); T(g, '유리', (xe + B.x + B.w) / 2, B.y + (small ? 13 : 25), px, '#2c4f8c'); T(g, small ? '들어온 빛 + 되돌아온 빛' : '들어온 빛과 되돌아온 빛을 더한 전기장', B.x + (small ? 7 : 16), B.y + B.h - (small ? 13 : 25), px, INT, {al: 'left'}); T(g, `샌 빛 ${pc(M.mirT(N, nh) * 100)}%`, B.x + B.w - (small ? 7 : 16), B.y + B.h - (small ? 13 : 25), px, A2, {al: 'right'});
  };
  /* 색이 어긋나면 화살표가 말린다 */
  const band = (g, w, h, m) => {
    const [Q, B] = cut(m, 1, 1.15), {small, t} = m, px = P(small), N = 6, nh = 2.4, l = still ? 430 : key(t, [[0, 550], [1.2, 550], [3.4, 430], [5.2, 430], [7.6, 550], [8.4, 550], [10.4, 680], [11.6, 680], [13.4, 550]]), A = M.chain(N, nh, l), full = keep('full', () => [M.chain(N, nh, 550).reduce((s, q) => s + hypot(...q), 0)])[0], y0 = Q.y + Q.h - (small ? 34 : 64), S = (y0 - Q.y - (small ? 32 : 62)) / full, x0 = Q.x + Q.w * .45, lw = small ? 6 : 10;
    sheet(g, Q, small); T(g, small ? '경계 13곳의 화살표' : '경계 13곳에서 되돌아온 화살표', Q.x + Q.w / 2, Q.y + (small ? 13 : 25), px, C.ink); let x = x0, y = y0; A.forEach(([p, q], i) => { const X = x + q * S, Y = y + p * S; force(g, x, y, X, Y, i % 2 ? A2 : A1, lw); x = X; y = Y; }); pen.line(g, [[x0, y0], [x, y]], RI, small ? 1.8 : 3, [6, 4]); pen.dot(g, x0, y0, small ? 3.4 : 5.5, '#43505c'); T(g, abs(l - 550) < 12 ? '한 줄로 곧게 서요' : '둥글게 말려서 짧아요', Q.x + Q.w / 2, Q.y + Q.h - (small ? 14 : 28), px, abs(l - 550) < 12 ? OK : RI);
    spec(g, B, m, {k: 'band', f: v => M.mirR(N, nh, v), top: 100, lam: l});
  };
  /* 딱정벌레: 보는 각도가 커지면 짧은 파장 쪽으로 */
  const BT = Array.from({length: 31}, (_, i) => M.tone(l => M.bugR(l, 2 * i), .82)), bugc = a => { const i = clamp(a / 2, 0, 30), j = min(29, floor(i)); return BT[j].map((v, q) => round(mix(v, BT[j + 1][q], i - j))); };
  const bug = (g, w, h, m) => {
    const [B, Q] = cut(m, 1.15, 1), {small, t} = m, px = P(small), a = still ? 50 : key(t, [[0, 0], [1.2, 0], [4.2, 55], [6.8, 55], [9, 0]]), ra = a * PI / 180, c = bugc(a), dk = c.map(v => round(v * .5)), lt = c.map(v => round(mix(v, 255, .45)));
    sheet(g, B, small); inside(g, B, small, () => { pen.fade(g, B.x, B.y, B.w, B.h, '#f4efe6', '#e4dccd'); const s = min(B.w * .36, B.h * .46), f = mix(1, cos(ra), .85), cx = B.x + B.w * .5, cy = B.y + B.h * .5, E = (u, v) => [cx + u * s, cy + v * s * f], leg = '#3b3a35'; g.beginPath(); g.ellipse(cx, cy + s * .06 + s * .1, s * 1.1, s * .5 * f, 0, 0, 7); g.fillStyle = 'rgba(90,70,40,.16)'; g.fill();
      for (const q of [-1, 1]) for (const [u, e] of [[-.42, -.2], [0, .04], [.34, .3]]) pen.line(g, [E(u, q * .3), E(u + e * .5, q * .66), E(u + e * 1.3, q * .84)], leg, s * .05); for (const q of [-1, 1]) pen.line(g, [E(-.92, q * .08), E(-1.1, q * .22), E(-1.24, q * .26)], leg, s * .035);
      const body = (x, rx, ry, k) => { const G = g.createRadialGradient(...E(x - rx * .2, -ry * .35), s * .04, ...E(x, 0), s * rx * 1.25); G.addColorStop(0, css(k ? c : lt)); G.addColorStop(.45, css(c)); G.addColorStop(1, css(dk)); g.beginPath(); g.ellipse(...E(x, 0), rx * s, ry * s * f, 0, 0, 7); g.fillStyle = G; g.fill(); }; body(-.84, .17, .2, 1); body(-.55, .27, .34, 1); body(.22, .74, .4);
      pen.line(g, [E(-.46, 0), E(.95, 0)], css(dk), s * .018); for (const q of [-1, 1]) { g.beginPath(); g.ellipse(...E(.2, q * .2), s * .6, s * .045 * f, 0, 0, 7); g.fillStyle = 'rgba(150,40,70,.5)'; g.fill(); pen.dot(g, ...E(-.9, q * .15), s * .05, '#241f1c'); } });
    T(g, small ? '비단벌레의 겉날개' : '비단벌레의 겉날개 (색은 모형으로 셈했어요)', B.x + B.w / 2, B.y + (small ? 13 : 25), px, C.ink); T(g, `${round(a)}° 기울여 본 모습`, B.x + B.w / 2, B.y + B.h - (small ? 14 : 27), px, C.soft);
    sheet(g, Q, small); inside(g, Q, small, () => { const y0 = Q.y + Q.h * .56, H = Q.h * .27, n = 16; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#e9dfc9' : '#c9a877'; g.fillRect(Q.x, y0 + H * i / n, Q.w, H / n + .5); } g.fillStyle = '#6b5638'; g.fillRect(Q.x, y0 + H, Q.w, Q.h); const X = Q.x + Q.w / 2, len = min(Q.w * .52, (y0 - Q.y - (small ? 26 : 50))), dx = sin(ra) * len, dy = cos(ra) * len, off = (small ? 7 : 13) * cos(ra) * (1 - ease(a / 14)); pen.line(g, [[X, y0], [X, y0 - len]], '#aab4c0', 1.4, [5, 4]);
      const go = (x1, y1, x2, y2, col) => { pen.line(g, [[x1, y1], [x2, y2]], col, small ? 3 : 5); const k = still ? .5 : (t * .7) % 1, L = hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, e = small ? 6 : 10, px1 = mix(x1, x2, k), py1 = mix(y1, y2, k); pen.area(g, [[px1 + ux * e, py1 + uy * e], [px1 - ux * e * .6 - uy * e * .8, py1 - uy * e * .6 + ux * e * .8], [px1 - ux * e * .6 + uy * e * .8, py1 - uy * e * .6 - ux * e * .8]], col); }; go(X - off - dx, y0 - dy, X - off, y0, '#8b97a2'); go(X + off, y0, X + off + dx, y0 - dy, css(c)); });
    T(g, '흰빛', Q.x + (small ? 7 : 16), Q.y + (small ? 13 : 25), px, C.soft, {al: 'left'}); T(g, '되돌아온 색', Q.x + Q.w - (small ? 7 : 16), Q.y + (small ? 13 : 25), px, css(dk), {al: 'right'}); T(g, small ? '얇은 층 16겹' : '굴절률 1.68과 1.55의 얇은 층 16겹', Q.x + Q.w / 2, Q.y + Q.h - (small ? 14 : 27), px, '#fff');
  };
  /* 거울 뒤로 나간 빛 */
  const DN = {N: 15, nh: 1.75}, dR = l => M.mirR(DN.N, DN.nh, l), dq = Array.from({length: 61}, (_, i) => dR(400 + 5 * i)).reduce((a, b) => a + b) / 61;
  const behind = (g, w, h, m) => { const on = m.ui.behind === 2, cr = keep('cr', () => M.tone(dR, .85)), ct = keep('ct', () => M.tone(l => 1 - dR(l), .85)), o = {...DN, q: dq, c: '#a7adb5', hide: !on, in: '흰빛', cr: css(cr), ct: css(ct), rt: ' ', tt: ' ', note: 0}; if (on && !m.small) { const [B, Q] = cut(m, 1.15, 1); mirror(g, B, m, {...o, nt: 1}); spec(g, Q, m, {k: 'behind', f: dR, top: 100}); } else mirror(g, stage(m), m, {...o, nt: 1}); if (on) { const B = m.small ? stage(m) : cut(m, 1.15, 1)[0]; pen.chip(g, '보랏빛', B.x + B.w - (m.small ? 8 : 18), B.y + B.h * .52, P(m.small), {al: 'right', c: '#7a2f9a'}); } };
  /* 쌍마다 새는 빛 */
  const leak = (g, w, h, m) => {
    const B = stage(m), {small, t, ui} = m, px = P(small), on = ui.leak === 2, V = [5, 6, 7].map(N => (1 - M.closed(N, 2.8, 1.4)) * 100), W = B.w / 3, u = on ? (still ? 9 : t) : 0, y0 = B.y + B.h - (small ? 40 : 76), H = B.h - (small ? 84 : 158), bt = still ? .5 : (t * .8) % 1;
    sheet(g, B, small); V.forEach((v, i) => { const x = B.x + W * (i + .5), s = i === 0 ? 1 : on ? ease((u - .5 - (i - 1) * 1.4) / 1) : 0, nn = 5 + i, pw = W * .5, lh = H / 14; for (let j = 0; j < 2 * nn; j++) { g.fillStyle = j % 2 ? cL : cH; g.fillRect(x - pw / 2, y0 - (j + 1) * lh, pw, lh + .4); } g.strokeStyle = HI; g.lineWidth = 1.2; g.strokeRect(x - pw / 2, y0 - 2 * nn * lh, pw, 2 * nn * lh); const ay = y0 - 2 * nn * lh - (small ? 4 : 8); pen.arrow(g, x - pw * .2, ay - (small ? 15 : 30) - 4 * bt, x - pw * .2, ay - 4 * bt, IN, small ? 2.6 : 4.4); pen.arrow(g, x + pw * .2, ay - 4 + 4 * bt - 4, x + pw * .2, ay - (small ? 15 : 30) - 4 + 4 * bt - 4, RI, small ? 2.6 : 4.4);
      T(g, `${nn}쌍`, x - pw / 2 - (small ? 4 : 10), y0 - lh * nn, px, HI, {al: 'right'}); const txt = s > .5 ? `${i < 2 && v < .1 ? nf(v, 3) : trim(v, v < .1 ? 3 : 2)}%` : '?'; T(g, `샌 빛 ${txt}`, x, y0 + (small ? 17 : 32), small ? 13 : 18, i && s > .5 ? RI : C.ink); if (i && on && s > .5) T(g, small ? '× ¼' : '4분의 1로', x - W / 2, y0 + (small ? 31 : 58), small ? 13 : 15, OK); });
    T(g, '들어온 빛', B.x + (small ? 7 : 16), B.y + (small ? 12 : 24), px, INT, {al: 'left'}); T(g, '되돌아온 빛', B.x + (small ? 72 : 102), B.y + (small ? 12 : 24), px, RI, {al: 'left'});
  };
  const mN = s => clamp(round(s.N), 0, 15), mR = s => M.closed(s.N, s.nh) * 100, e1 = s => M.r(s.nh, M.NL);
  const multi = {
    k: '여러 겹 거울', nick: '여러 겹 거울',
    s: {N: 8, nh: 2.4}, b: {N: 1, nh: 2.4}, act: 'N', cols: '1.05fr 1.2fr 1.1fr',
    n: {
      N: {i: 1, at: [0, 0], n: '쌓은 쌍의 수 N', u: '쌍', min: 0, max: 15, step: 1, x0: 0, c: HI, tag: () => ''},
      nh: {i: 1, at: [0, 1], n: '높은 막의 굴절률', d: 2, fmt: v => nf(v), min: 1.5, max: 2.4, step: .05, x0: 1.5, c: FN, tag: () => ''},
      f: {at: [1, 0], n: '되돌리는 경계', u: '곳', c: A1, f: s => 2 * s.N + 1, lo: () => 0, tag: () => '', e: s => `2 × ${tint(HI, num(s.N))} + 1`},
      r: {at: [1, 1], n: '두 막의 경계 한 곳의 진폭', d: 2, fmt: v => nf(v, 3), c: A2, f: e1, lo: () => 0, tag: () => '', e: s => `(${tint(FN, nf(s.nh))} − 1.45) ÷ ${nf(s.nh + 1.45)}`},
      R: {at: [2, .5], n: '되돌아온 빛', u: '%', d: 1, fmt: pc, c: RI, f: mR, lo: () => 0, hi: () => 105, tag: () => '', e: s => `샌 빛 ${pc(100 - mR(s))}%`},
    },
    l: [['N', 'f', '경계가 늘어요'], ['nh', 'r', '낮은 막 1.45와의 차'], ['f', 'R', '화살표의 수'], ['r', 'R', '화살표의 길이']],
    steps: [
      {
        k: '예상', h: '투명한 막만 쌓아서 빛의 99.9%를<br>되돌릴 수 있을까요?', p: '유리 한 면은 4%만 되돌려요. 굴절률이 높은 막과 낮은 막을 번갈아 16겹 쌓고 초록빛을 비췄어요.',
        show: [], fix: 1, ui: {mir: 1}, ask: ['투명하니 거의 다 지나간다', '절반쯤 되돌아온다', '99.9%도 되돌아온다'],
        a: {h: '투명한 막 16겹이<br>거울이 돼요', show: [], ui: {mir: 2}, p: ['한 곳에서는 조금만 되돌아와요. 그 조금이 17곳에서 모두 더해지면 달라져요.', '더 많아요. 경계 17곳에서 되돌아온 빛이 모두 같은 박자로 더해져요.', '맞아요. 경계 17곳에서 되돌아온 빛이 모두 같은 박자로 더해져요. 막이 빛을 흡수하지 않는다고 봤어요.']},
        go: '왜 모두 더해질까요?',
      },
      {k: '반 바퀴', h: '번갈아 쌓으면<br>화살표가 모두 같은 쪽을 봐요', p: '굴절률이 높은 쪽에 부딪힌 화살표는 뒤집혀서 반 바퀴 돌아요. 막 하나를 다녀올 때마다 또 반 바퀴예요. 둘을 더하면 ½, ½, 1½, 1½, 2½바퀴라서 모두 반대쪽 하나를 봐요.', show: [], fix: 1, ui: {flips: 1}},
      {k: '더하기', h: '쌍을 더할수록 길어지지만<br>1을 넘지는 않아요', p: '첫 화살표는 유리뿐일 때, 그다음부터는 쌍을 하나 더할 때마다 늘어난 진폭이에요. 앞의 막이 빛을 되돌려서 뒤쪽에 닿는 빛이 줄어 화살표가 점점 짧아져요. 아래 막대는 진폭의 제곱이에요.', show: ['N', 'f', 'R'], lit: ['N', 'f', 'R'], fix: 1, ui: {chain: 1}},
      {k: '속', h: '막을 지날 때마다<br>빛이 줄어들어요', p: '막이 빛을 먹은 것이 아니에요. 되돌아간 빛만큼 앞으로 가는 빛이 줄었어요. 바깥에서는 들어온 빛과 되돌아온 빛이 겹쳐 제자리에서 흔들려요. 물결은 아주 느리게 나타냈어요.', show: ['N', 'f', 'R'], lit: ['R'], fix: 1, s: {N: 6, nh: 2.4}, ui: {fade: 1}},
      {k: '색', h: '두께에 맞는 색만<br>거울처럼 되돌아와요', p: '막의 두께는 550 nm 초록빛에 맞췄어요. 다른 색은 경계마다 조금씩 더 돌거나 덜 돌아서 화살표가 둥글게 말려요. 화살표는 한 번만 되돌아온 빛이고, 곡선은 여러 번 오간 빛까지 셈했어요.', show: ['N', 'nh', 'f', 'r', 'R'], lit: ['f', 'r', 'R'], fix: 1, s: {N: 6, nh: 2.4}, ui: {band: 1}},
      {k: '곤충', h: '비단벌레의 색도<br>여러 겹의 막이 만들어요', p: '겉날개의 얇은 층들이 초록빛을 되돌려요. 기울여 보면 두 면에서 온 빛의 길 차이가 줄어 더 짧은 파장이 살아나요. 그래서 푸르게 보여요. 층의 두께가 모두 고르다고 봤어요.', show: [], lit: [], fix: 1, s: {N: 8, nh: 2.4}, ui: {bug: 1}},
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const R = mR(s); return mN(s) === 0 ? '막이 없으면<br>유리의 4%뿐이에요' : `${2 * mN(s)}겹을 쌓으면<br>${pc(R)}%가 되돌아와요`; }, p: '굴절률의 차가 작으면 겹을 더 많이 쌓아야 하고, 거울이 되는 색의 폭도 좁아져요. 레이저의 거울은 이렇게 만들어요. Y는 막과 유리를 통틀어 굴절률 하나로 본 값이에요. <b>R = ((1 − Y)/(1 + Y))², Y = n<sub>s</sub>(n<sub>H</sub>/n<sub>L</sub>)<sup>2N</sup></b>',
        s: {N: 4, nh: 2.4}, b: {N: 1, nh: 2.4}, act: 'N', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '가장 적은 겹으로 빛의 99%를<br>되돌려 보세요', p: '높은 막은 2.4, 낮은 막은 1.45예요. 99%를 넘기는 가장 적은 쌍의 수를 찾으세요.', s: {N: 1, nh: 2.4}, b: {N: 1, nh: 2.4}, act: 'N', show: [], fix: ['nh'], ui: {free: 1, hide: 1}, btn: '이만큼 쌓을게요', after: {hide: 0}, ok: ({s}) => mN(s) === 6,
            yes: '맞았어요. 6쌍, 12겹이에요', yp: 'Y = 1.5 × (2.4/1.45)¹² ≈ 634이고 R = (633/635)² ≈ 99.4%예요. 5쌍은 98.3%라서 모자라요.', no: ({s}) => (mN(s) < 6 ? `${mN(s)}쌍이면 ${pc(mR(s))}%예요. 더 쌓아야 해요.` : `99%는 넘었어요(${pc(mR(s))}%). 더 적은 겹으로도 돼요.`),
          },
          {
            h: '막을 두 쌍 더 쌓으면<br>새는 빛은 얼마가 될까요?', p: '높은 막과 낮은 막의 굴절률 비가 2인 거울이에요. 5쌍일 때 빛의 0.26%가 새어 나가요. 7쌍이 되면 얼마일까요?', s: {N: 5, nh: 2.4}, show: [], lit: [], keep: 1, fix: 1, ui: {leak: 1}, after: {leak: 2}, then: m => { m.t = 0; }, ask: ['약 0.13%', '약 0.065%', '약 0.016%'], ok: 2,
            yes: '맞았어요. 약 0.016%예요', yp: '거의 모두 되돌릴 때 새는 빛은 약 4/Y예요. 한 쌍마다 Y가 2² = 4배라서 두 쌍이면 16분의 1이에요.', why: ['한 쌍마다 몇 배로 줄까요? 굴절률의 비를 제곱해 보세요.', '한 쌍만 더했을 때의 값이에요.', ''],
          },
          {
            h: '초록빛을 되돌리는 거울 뒤로<br>나간 빛은 무슨 색일까요?', p: '흰빛을 비췄어요. 막은 빛을 흡수하지 않아요. 높은 막 1.75와 낮은 막 1.45를 15쌍 쌓아 초록빛만 되돌리게 했어요.', s: {N: 8, nh: 2.4}, show: [], lit: [], keep: 1, fix: 1, ui: {behind: 1}, after: {behind: 2}, then: m => { m.t = 0; }, ask: ['똑같은 초록빛', '초록이 빠진 보랏빛', '빛이 나오지 않는다'], ok: 1,
            yes: '맞았어요. 보랏빛이에요', yp: '흡수가 없으면 R + T = 1이에요. 되돌아온 초록이 빠지고 파랑과 빨강이 지나가요. 영사기는 이런 거울로 흰빛을 세 색으로 갈라요.', why: ['초록은 이미 앞으로 되돌아갔어요. 나머지 색은 어디로 갔을까요?', '', '모든 색을 되돌리지는 않아요. 두께가 맞지 않는 색을 생각해 보세요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      pen.fade(g, 0, 0, w, h, '#ebe7f5', '#faf9fd'); const {ui, s, t, small} = m;
      if (ui.mir) { if (ui.mir === 2) mirror(g, stage(m), m, {N: 8, nh: 2.4}); else mirror(g, stage(m), m, {N: build(t), nh: 2.4, hide: 1}); }
      else if (ui.flips) flips(g, w, h, m); else if (ui.chain) chain(g, w, h, m); else if (ui.fade) fade(g, w, h, m); else if (ui.band) band(g, w, h, m); else if (ui.bug) bug(g, w, h, m); else if (ui.leak) leak(g, w, h, m); else if (ui.behind) behind(g, w, h, m);
      else { const [B, Q] = cut(m, 1.15, 1), N = mN(s); mirror(g, B, m, {N, nh: s.nh, hide: ui.hide, note: small ? `${N}쌍` : 0 || `${N}쌍, ${2 * N}겹`, in: small ? '들어온 빛' : 0}); if (ui.hide) quiz(g, Q, m, small ? '99%를 넘기려면?' : '99%를 넘기는 가장 적은 쌍은?'); else spec(g, Q, m, {k: `m${N}-${s.nh.toFixed(3)}`, f: v => M.mirR(N, s.nh, v), top: 100, lam: 550}); }
    },
  };
  Flow.add('X42-01', {parts: [film, multi]});
})();
