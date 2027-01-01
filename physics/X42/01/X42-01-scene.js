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
    const {small, t} = m, px = P(small), ph = still ? .9 : t * TAU / 2.6, k = B.h * .27 / (o.dm || 200), y0 = B.y + B.h * .52, yb = y0 + o.d * k, W = B.w, q = TAU * k / 1, kk = TAU / (o.lam * k), b = o.b || M.NS, U = W * .085;
    sheet(g, B, small); inside(g, B, small, () => {
      g.fillStyle = glass(b); g.fillRect(B.x, yb, W, B.h); if (yb > y0 + .5) { g.fillStyle = FILM; g.fillRect(B.x, y0, W, yb - y0); pen.line(g, [[B.x, y0], [B.x + W, y0]], '#7a74c8', small ? 1.6 : 2.4); } pen.line(g, [[B.x, yb], [B.x + W, yb]], '#5b7cb0', small ? 1.6 : 2.4);
      const lane = (x, y1, y2, A, f, c) => { const L = []; for (let y = y1; y <= y2 + 1; y += 2.5) L.push([x + A * f(min(y, y2)), min(y, y2)]); pen.line(g, L, c, small ? 2.2 : 3.6); }, top = B.y + (small ? 30 : 56), w1 = kk * o.n * (yb - y0), down = y => (y < y0 ? kk * (y - y0) : y < yb ? kk * o.n * (y - y0) : w1 + kk * b * (y - yb));
      const x1 = B.x + W * .2, x2 = B.x + W * .5, x3 = B.x + W * .8, e = small ? 4 : 7;
      lane(x1, top, B.y + B.h - (small ? 14 : 26), U, y => cos(down(y) - ph), IN); pen.arrow(g, x1, B.y + B.h - (small ? 16 : 30), x1, B.y + B.h - (small ? 5 : 10), IN, small ? 2.2 : 3.6);
      if (!o.only) { lane(x2, top, y0, U, y => -cos(-kk * (y - y0) - ph), A1); pen.arrow(g, x2, top + 1, x2, top - (small ? 11 : 20), A1, small ? 2.2 : 3.6); lane(x3, top, yb, U * .7, y => -(o.n > b ? -1 : 1) * cos((y < y0 ? 2 * w1 - kk * (y - y0) : 2 * w1 - kk * o.n * (y - y0)) - ph), A2); pen.arrow(g, x3, top + 1, x3, top - (small ? 11 : 20), A2, small ? 2.2 : 3.6); pen.dot(g, x2 - U * cos(-ph), y0, e, A1); if (yb - y0 > 1) pen.dot(g, x3 - (o.n > b ? -1 : 1) * U * .7 * cos(w1 - ph), yb, e * .85, A2); }
      const ty = B.y + (small ? 11 : 20); T(g, '들어온 빛', x1 + (small ? 6 : 0), ty, small ? 12.5 : px, INT); if (!o.only) { T(g, '윗면', x2, ty, px, A1); T(g, '아랫면', x3, ty, px, A2); }
      const yl = B.y + B.h - (small ? 12 : 24); pen.chip(g, o.base || '유리 1.5', B.x + W - (small ? 5 : 12), yl, px, {al: 'right', c: '#2c4f8c'}); const fm = o.film || (small ? `막 ${nf(o.d, 0)} nm` : `막 ${nf(o.n)}, ${nf(o.d, 0)} nm`); if (yb - y0 > 2) { const fy = min(yb + (small ? 15 : 26), yl - (small ? 26 : 38)); pen.chip(g, fm, B.x + W * (small ? .36 : .34), fy, px, {al: 'left', c: FN}); }
    });
  };
  /* 화살표 둘을 이어 붙인다. 왼쪽은 더한 길이. o: {n, d, lam, b, cap 아래 글, scale} */
  const join2 = (g, B, m, o) => {
    const {small} = m, px = P(small), b = o.b || M.NS, [p, q] = M.two(o.n, o.d, o.lam, b), R = M.filmR(o.n, o.d, o.lam, b) * 100, bare = abs(M.r(1, b)), lp = abs(p[0]), lq = hypot(...q), y0 = B.y + B.h - (small ? 36 : 68), yt = B.y + (small ? 32 : 60), S = (y0 - yt) / max(bare * 1.02, lp + lq), x0 = B.x + B.w * (small ? .55 : .56), xs = B.x + B.w * .2, lw = small ? 7 : 12, tip = [x0, y0 - lp * S], end = [tip[0] + q[1] * S, tip[1] + q[0] * S], sum = hypot(p[0] + q[0], q[1]);
    sheet(g, B, small); T(g, '더한 길이', xs + (small ? 6 : 0), B.y + (small ? 13 : 25), px, RI); T(g, small ? '두 화살표' : '이어 붙인 두 화살표', x0 + (small ? 14 : 16), B.y + (small ? 13 : 25), px, C.soft);
    pen.line(g, [[B.x + B.w * .06, y0], [B.x + B.w * .94, y0]], '#c3cad4', 1.4); const yb = y0 - bare * S; pen.line(g, [[xs - B.w * .13, yb], [xs + B.w * .13, yb]], '#8b97a2', 1.6, [5, 4]); T(g, '막이 없을 때', xs + B.w * (small ? .02 : 0), yb - (small ? 9 : 14), small ? 12.5 : 14, C.soft, {w: 500, halo: 4});
    force(g, xs, y0, xs, y0 - sum * S, RI, lw * 1.15); if (sum * S < 1.5) pen.dot(g, xs, y0, small ? 3 : 5, RI);
    if (lq > .002) { g.beginPath(); g.arc(tip[0], tip[1], lq * S, 0, 7); g.strokeStyle = 'rgba(35,96,196,.28)'; g.lineWidth = 1.4; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); }
    force(g, x0, y0, tip[0], tip[1], A1, lw); force(g, tip[0], tip[1], end[0], end[1], A2, lw * .82); pen.dot(g, tip[0], tip[1], small ? 2.6 : 4.2, '#fff');
    pen.chip(g, '윗면', x0 + lw + (small ? 3 : 8), y0 - (small ? 14 : 26), px, {al: 'left', c: A1}); pen.chip(g, '아랫면', min(x0 + lq * S + (small ? 7 : 14), B.x + B.w - px * 4.4), tip[1], px, {al: 'left', c: A2});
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
      const y = B.y + B.h - (small ? 15 : 30); pen.chip(g, small ? '그냥 유리 4%' : '그냥 유리: 4%가 비쳐요', X[0], y, px, {c: C.soft}); pen.chip(g, on ? (small ? '막 입힌 유리 1.4%' : '막을 입힌 유리: 1.4%만 비쳐요') : small ? '막 입힌 유리' : '막을 한 겹 입힌 유리', X[1], y, px, {c: FN, W: w}); T(g, '비친 창문은 밝게 나타냈어요', B.x + (small ? 8 : 18), B.y + (small ? 13 : 25), small ? 12.5 : 14, C.soft, {al: 'left', w: 500});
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
  const nSweep = t => (still ? 1.2247 : key(t, [[0, 1.38], [1, 1.38], [2.8, 1.2247], [5.8, 1.2247], [7.2, 1.08], [8, 1.08], [9.6, 1.38]]));
  const lSweep = t => (still ? 420 : key(t, [[0, 550], [1, 550], [3.2, 410], [5, 410], [8, 700], [9.6, 700], [11, 550]]));
  const lensc = (g, B, m) => { const {small} = m, c = css(vivid(M.tone(l => M.filmR(1.38, 100, l), 1))), r = small ? 13 : 26, x = B.x + B.w - r - (small ? 8 : 18), y = B.y + (small ? 44 : 74) + r; return {c, r, x, y}; };
  const one = (g, w, h, m) => {
    const {s, ui, t, small} = m;
    if (ui.slab === 1) { const [B, Q] = cut(m, 1, 1); slab(g, B, m, {n: 1.38, d: 100, lam: 550}); /* 뒤집힘: 줄의 물결 */
      const px = P(small); sheet(g, Q, small); T(g, small ? '둘 다 뒤집혀요' : '둘 다 뒤집혀서 되돌아와요', Q.x + Q.w / 2, Q.y + (small ? 13 : 25), px, C.ink); const T0 = 5.2, x = still ? 3.5 : t % T0, H = (Q.h - (small ? 26 : 50)) / 2; inside(g, Q, small, () => [[1, 1.38, '공기', '막', A1, .16], [1.38, 1.5, '막', '유리', A2, .042]].forEach(([a, b, na, nb, c], i) => { const y0 = Q.y + (small ? 26 : 50) + H * (i + .56), xb = Q.x + Q.w * .58, U = H * .36, u = x - 2, f = v => exp(-((v / .26) ** 2)), sp = Q.w * .24, al = still ? 1 : min(1, x / .3, (T0 - x) / .3); g.fillStyle = i ? glass(1.5) : FILM; g.fillRect(xb, y0 - H * .5, Q.w, H * .94); if (i) { g.fillStyle = FILM; g.fillRect(Q.x, y0 - H * .5, xb - Q.x, H * .94); } pen.line(g, [[xb, y0 - H * .5], [xb, y0 + H * .44]], '#5b7cb0', small ? 1.6 : 2.4); const L = [], K = []; for (let X = Q.x; X <= xb; X += 2.5) { L.push([X, y0 - U * (X > xb + 99 ? 0 : f(u - (X - xb) / sp))]); K.push([X, y0 + U * .6 * f(u + (X - xb) / sp)]); } g.save(); g.globalAlpha = al; if (u < .5) pen.line(g, L, IN, small ? 2.4 : 4); if (u > -.5) pen.line(g, K, c, small ? 2.4 : 4); g.restore(); T(g, na, Q.x + (small ? 7 : 16), y0 + H * .33, px, i ? FN : C.soft, {al: 'left', halo: 3}); T(g, nb, Q.x + Q.w - (small ? 7 : 16), y0 + H * .33, px, i ? '#2c4f8c' : FN, {al: 'right', halo: 3}); })); return; }
    if (ui.slab === 2) { const [B, Q] = cut(m, 1, 1.15), d = dSweep(t), o = {n: 1.38, d, lam: 550}; slab(g, B, m, o); join2(g, Q, m, o); return; }
    if (ui.slab === 3) { const [B, Q] = cut(m, 1, 1.15), n = nSweep(t), o = {n, d: QD(n), lam: 550, film: `막 ${nf(n)}`}; slab(g, B, m, o); join2(g, Q, m, o); return; }
    if (ui.slab === 4) { const [B, Q] = cut(m, 1.25, 1), l = lSweep(t), z = lensc(g, B, m); spec(g, B, m, {k: 'c100', f: v => M.filmR(1.38, 100, v), top: 6, lam: l, bare: 1}); join2(g, Q, m, {n: 1.38, d: 100, lam: l}); pen.dot(g, z.x, z.y - (small ? 12 : 18), z.r * .8, '#3b4250'); pen.dot(g, z.x, z.y - (small ? 12 : 18), z.r * .66, z.c); return; }
    if (ui.slab === 5) { const q = {n: s.n, d: s.d, lam: s.lam}, f = {k: `f${s.n.toFixed(3)}-${s.d.toFixed(1)}`, f: v => M.filmR(s.n, s.d, v), top: s.n > 1.52 ? 40 : 6, lam: s.lam, bare: 1}; if (small) { const [B, Q] = cut(m, 1, 1.05); join2(g, B, m, q); spec(g, Q, m, f); } else { const [A, B, Q] = cut(m, .8, 1, 1.15); slab(g, A, m, {...q, dm: 300}); join2(g, B, m, q); spec(g, Q, m, f); } return; }
    if (ui.slab === 6) { const [B, Q] = cut(m, 1, 1.1), q = {n: s.n, d: s.d, lam: s.lam, dm: 300}; slab(g, B, m, q); if (ui.hide) quiz(g, Q, m, small ? '가장 적게 되돌아오게' : '되돌아온 빛이 가장 적게 해 보세요'); else join2(g, Q, m, q); return; }
    if (ui.ge) { const [B, Q] = cut(m, 1, 1.1), on = ui.ge === 2, n = on ? (still ? 2 : once(t, [[0, 1.2], [.5, 1.2], [2.8, 2], [3, 2]])) : 2, l = 800, q = {n, d: QD(n, l), lam: l, b: 4, base: '바닥 4', film: on ? `막 ${nf(n)}` : '막 ?', dm: 200}; slab(g, B, m, {...q, d: on ? q.d : 110, only: !on}); if (on) join2(g, Q, m, q); else quiz(g, Q, m, '막의 굴절률은?'); return; }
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
//PART2
  Flow.add('X42-01', {parts: [film]});
})();
