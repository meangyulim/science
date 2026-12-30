/* G2-15 리액턴스와 임피던스: 저항·코일·축전기에서 전류가 전압과 어긋나는 까닭(어긋남), 돌아가는 화살표로 더하기(합치기). 계산은 G2-15-model.js
   전류의 + 방향은 전원의 위쪽 단자에서 나와 소자를 위에서 아래로 지나는 쪽. 전압의 + 는 소자의 위쪽이 +일 때. 200배 느리게 보인다 */
(() => {
  'use strict';
  const {C, pen, num, tint, times, clamp, mix, still} = Flow, M = window.G2_15;
  const {min, max, abs, round, floor, ceil, PI, sin, cos, hypot, sqrt} = Math, TAU = 2 * PI;
  const RC = '#7b5a2e', LC = C.orange, LT = C.orangeT, CC = C.green, VC = '#c8402f', IC = C.blue, FQ = C.plum, ZC = '#33424f', TC = '#4d6275', HEAT = '#d2453a', POS = '#dd5644', NEG = '#2f6fc4', WIRE = '#6b7884', EL = [RC, LC, CC], ET = [RC, LT, CC], NAME = ['저항', '코일', '축전기'], SIZE = ['38 Ω', '0.1 H', '70 μF'], SLOW = 200;
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const edge = (g, x, y, w, h, r, c, wd, dash) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.strokeStyle = c; g.lineWidth = wd; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const curve = (g, f, a, b, c, w, n = 70, dash) => pen.line(g, Array.from({length: n + 1}, (_, i) => f(mix(a, b, i / n))), c, w, dash);
  const veil = (g, m, h, c = '252,251,254') => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 70, 0, x + 14, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 69, h);
    g.fillStyle = s; g.fillRect(x - 70, 0, 84, h);
  };
  const plain = (g, w, h, m) => { pen.fade(g, 0, 0, w, h, '#ebe6f7', '#f9f7fd'); veil(g, m, h); };
  const room = m => { const {w, h, A, small} = m, x = A.x0 + (small ? 8 : 14), y = A.y0 + (small ? 0 : 10); return {x, y, w: w - x - (small ? 8 : 32), h: h - y - (small ? 8 : 24)}; };
  const split = (m, k) => { const B = room(m), gap = m.small ? 8 : 26, a = B.w * k; return [{x: B.x, y: B.y, w: a, h: B.h}, {x: B.x + a + gap, y: B.y, w: B.w - a - gap, h: B.h}]; };
  const sign = (g, x, y, r, k) => { pen.dot(g, x, y, r, k > 0 ? POS : NEG); const u = r * .52, w = max(1.1, r * .28); pen.line(g, [[x - u, y], [x + u, y]], '#fff', w); if (k > 0) pen.line(g, [[x, y - u], [x, y + u]], '#fff', w); };
  const run = (g, pts, c, r, gap, col) => {
    const seg = pts.slice(1).map((p, i) => hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = seg.reduce((a, b) => a + b, 0), n = max(1, round(tot / gap));
    for (let i = 0; i < n; i++) {
      let a = ((i * tot / n + c) % tot + tot) % tot, z = 0;
      while (a > seg[z] && z < seg.length - 1) a -= seg[z++];
      const u = a / (seg[z] || 1);
      pen.dot(g, mix(pts[z][0], pts[z + 1][0], u), mix(pts[z][1], pts[z + 1][1], u), r, '#fff'); g.strokeStyle = col; g.lineWidth = r * .62; g.setLineDash([]); g.stroke();
    }
  };
  const resistor = (g, x, y, len, H, hot = 0, up) => {
    g.save(); g.translate(x, y); if (up) g.rotate(PI / 2);
    if (hot > .02) { const s = g.createRadialGradient(0, 0, 0, 0, 0, len * .85); s.addColorStop(0, `rgba(255,110,50,${.6 * hot})`); s.addColorStop(1, 'rgba(255,110,50,0)'); pen.dot(g, 0, 0, len * .85, s); }
    pen.box(g, -len / 2, -H / 2, len, H, H * .45, '#ead9b6'); ['#7b4a24', '#1f2529', '#e08a1e'].forEach((c, i) => { g.fillStyle = c; g.fillRect(-len * .24 + i * len * .16, -H / 2, len * .075, H); });
    g.restore();
  };
  /* 세로로 선 코일. i 전류의 몫(+면 위에서 아래로), N 감은 수, core 속에 든 철심의 몫(0~1) */
  const coil = (g, x, y, w, h, i, N, o = {}) => {
    const a = w / 2, t = h / 2, k = abs(i), th = max(2.2, min(h / N * .5, w * .13));
    if (k > .03 && o.field !== 0) for (const s of [-1, 1]) for (let j = 1; j <= 3; j++) {
      const D = a * (1.25 + j * .62) * (o.wide || 1), H = t * (1.12 + .2 * j), x0 = x + s * a * .24 * j, c = `rgba(217,100,12,${.75 * k * (1.12 - j * .16)})`, wd = max(1.2, w * .035);
      g.beginPath(); g.moveTo(x0, y); g.bezierCurveTo(x0, y - H * .9, x0 + s * a * .2, y - H * 1.18, x + s * (D * .62), y - H * 1.02); g.bezierCurveTo(x + s * D, y - H * .86, x + s * D, y + H * .86, x + s * (D * .62), y + H * 1.02); g.bezierCurveTo(x0 + s * a * .2, y + H * 1.18, x0, y + H * .9, x0, y); g.strokeStyle = c; g.lineWidth = wd; g.setLineDash([]); g.stroke();
      if (j !== 2) { const X = x + s * (D * .905), q = i > 0 ? 1 : -1, z = max(4, w * .1); pen.area(g, [[X, y + q * z], [X - z * .62, y - q * z * .5], [X + z * .62, y - q * z * .5]], c); }
    }
    for (let n = 0; n < N; n++) { const Y = y - t + h * (n + .5) / N, d = h / N; pen.line(g, [[x + a, Y + d * .25], [x - a, Y + d * .75]], '#8f4a22', th); }
    if (o.core != null) { const top = y - t - h * .42 * (1 - o.core) - h * .1, len = h * 1.12; pen.box(g, x - a * .55, top, a * 1.1, len, a * .2, '#59646f'); pen.box(g, x - a * .42, top + 2, a * .2, len - 4, a * .1, '#7d8994'); }
    for (let n = 0; n < N; n++) { const Y = y - t + h * (n + .5) / N, d = h / N; pen.line(g, [[x - a, Y - d * .25], [x + a, Y + d * .25]], '#b9683a', th * 1.25); pen.line(g, [[x - a, Y - d * .25], [x + a, Y + d * .25]], '#e09a66', th * .7); }
    if (k > .03 && o.field !== 0) pen.arrow(g, x, y + t * .62 * k * (i > 0 ? 1 : -1), x, y - t * .75 * k * (i > 0 ? 1 : -1), LC, max(2.4, w * .1));
  };
  /* 가로로 누운 두 극판. q 윗판 전하의 몫, n 가득일 때 그리는 개수 */
  const plates = (g, x, y, w, gap, q, n, small) => {
    const k = abs(q), ph = small ? 5 : 11, r = min(small ? 4 : 8, w / n * .46), c = q > 0 ? ['221,86,68', '47,111,196'] : ['47,111,196', '221,86,68'];
    const s = g.createLinearGradient(0, y - gap / 2, 0, y + gap / 2); s.addColorStop(0, `rgba(${c[0]},${.34 * k})`); s.addColorStop(1, `rgba(${c[1]},${.34 * k})`); g.fillStyle = s; g.fillRect(x - w / 2, y - gap / 2, w, gap);
    for (const z of [-1, 1]) {
      pen.box(g, x - w / 2, y + z * gap / 2 - ph / 2, w, ph, 2, '#8c99a5'); g.fillStyle = '#c4ced6'; g.fillRect(x - w / 2 + 2, y + z * gap / 2 - ph / 2 + 1.2, w - 4, small ? 1.2 : 2.2);
      const N = n * k; for (let i = 0; i < ceil(N - .02); i++) { g.save(); g.globalAlpha = clamp(N - i, 0, 1); sign(g, x - w / 2 + w * (i + .5) / n, y + z * (gap / 2 - ph / 2 - r - .5), r, -z * (q > 0 ? 1 : -1)); g.restore(); }
    }
  };
  /* 교류 전원 장치. 화면에 글 한두 줄과 물결 */
  const supply = (g, m, x, y, w, h, t, a, c = FQ) => {
    const {small} = m, r = small ? 6 : 11;
    pen.box(g, x - w / 2, y - h / 2 + 3, w, h, r, 'rgba(60,50,90,.18)'); pen.box(g, x - w / 2, y - h / 2, w, h, r, '#dfe5ec'); edge(g, x - w / 2 + 1, y - h / 2 + 1, w - 2, h - 2, r, '#a9b5c0', small ? 1.4 : 2.2);
    const sw = w * .84, sh = h * .58, sy = y - h * .42; pen.box(g, x - sw / 2, sy, sw, sh, r * .6, '#fff'); edge(g, x - sw / 2, sy, sw, sh, r * .6, '#c3ccd6', 1.2);
    pen.text(g, t, x, sy + sh * .3, small ? 13 : 18, {halo: 0, c, w: 600}); curve(g, u => [x - sw * .4 + sw * .8 * u, sy + sh * .72 - sh * .17 * sin(TAU * u * 2 - (a || 0))], 0, 1, VC, small ? 1.6 : 2.6, 40);
    for (const s of [-1, 0, 1]) { pen.dot(g, x + s * w * .27, y + h * .33, h * .075, s ? '#7a8895' : '#46545f'); }
  };
  const element = (g, m, k, x, y, B, o) => {
    const {small} = m, z = o.z || 1;
    if (k === 0) resistor(g, x, y, B.h * .34 * z, B.w * .1 * z, o.hot || 0, 1);
    if (k === 1) coil(g, x, y, B.w * .15 * z, B.h * .42 * z, o.i, 8, {field: o.field});
    if (k === 2) plates(g, x, y, B.w * .3 * z, min(B.h * .22, B.w * .2) * z, o.v, o.n || (small ? 4 : 5), small);
  };
  const halfOf = (k, B, z = 1) => (k === 0 ? B.h * .17 : k === 1 ? B.h * .21 : min(B.h * .22, B.w * .2) / 2) * z;
  /* 전원과 소자 하나. v, i 최댓값의 몫. amp 전류의 세기 */
  const loop = (g, m, B, o) => {
    const {small} = m, xs = B.x + B.w * .2, xl = B.x + B.w * .74, yT = B.y + B.h * .13, yB = B.y + B.h * .87, ym = (yT + yB) / 2, sw = B.w * (small ? .37 : .36), sh = B.h * .42, hh = halfOf(o.k, B, o.z);
    const A = [[xs, ym - sh / 2], [xs, yT], [xl, yT], [xl, ym - hh]], Z = [[xl, ym + hh], [xl, yB], [xs, yB], [xs, ym + sh / 2]], amp = B.w * .07 * (o.amp ?? 1);
    for (const p of [A, Z]) { pen.line(g, p, WIRE, small ? 2.8 : 5); if (!o.idle) run(g, p, amp * o.d, small ? 2.5 : 4.3, small ? 18 : 33, IC); }
    supply(g, m, xs, ym, sw, sh, o.t, o.a); element(g, m, o.k, xl, ym, B, o);
    if (!o.idle && abs(o.i) > .08) { const l = B.w * .16 * abs(o.i), s = o.i > 0 ? 1 : -1, x = (xs + xl) / 2, y = yT + (small ? 12 : 22); pen.arrow(g, x - s * l / 2, y, x + s * l / 2, y, IC, small ? 3.4 : 6.5); }
    pen.text(g, small ? NAME[o.k] : `${NAME[o.k]} ${SIZE[o.k]}`, xl, yB + (small ? 11 : 20), small ? 13 : 16, {c: ET[o.k], w: 600});
    if (!o.idle) pen.text(g, '200배 느리게', small ? B.x : xs, yB + (small ? 11 : 20), small ? 13 : 14, {al: small ? 'left' : 'center', c: C.soft, w: 400});
    return {xs, xl, yT, yB, ym, sw, sh};
  };
  /* 전압과 전류의 시간 그래프. lag 전류가 늦는 시간(ms) */
  const graph = (g, m, P, o) => {
    const {small} = m, px = small ? 13 : 16, T = 1000 / o.f, TM = o.TM || 30, l = small ? 9 : 20, X = t => P.x + l + (P.w - l * 2) * t / TM, y = P.y + P.h * (o.mark ? .58 : .55), H = P.h * (o.mark ? .31 : .33), hv = H * .86, hi = H * (o.I ?? 2.6) / 5.4, fv = t => [X(t), y - hv * sin(TAU * t / T)], fi = t => [X(t), y - hi * sin(TAU * (t - o.lag) / T)];
    card(g, P.x, P.y, P.w, P.h); pen.line(g, [[X(0), y], [X(TM), y]], '#c3bcd2', 1.4); pen.line(g, [[X(0), y - H], [X(0), y + H]], '#c3bcd2', 1.4);
    if (o.goal) { const d = H * o.goal / 5.4; for (const s of [-1, 1]) pen.line(g, [[X(0), y + s * d], [X(TM), y + s * d]], FQ, small ? 1.8 : 2.8, [7, 5]); }
    if (o.v !== 0) curve(g, fv, 0, TM, VC, small ? 2.4 : 4, 160);
    if (o.i !== 0) curve(g, fi, 0, TM, IC, small ? 2.4 : 4, 160); else if (o.v !== 0) pen.text(g, '전류 ?', P.x + P.w - l, P.y + (small ? 11 : 20), px, {al: 'right', halo: 3, c: FQ, w: 600}); else pen.text(g, '?', X(TM * .5), y - 1, small ? 28 : 50, {halo: 4, c: FQ, w: 600});
    if (o.mark && o.i !== 0) { const t1 = T / 4, t2 = t1 + o.lag, yy = y - H - (small ? 4 : 10); for (const [t, h, c] of [[t1, hv, VC], [t2, hi, IC]]) pen.line(g, [[X(t), yy], [X(t), y - h]], c, small ? 1.3 : 2, [3, 3]); if (abs(o.lag) > .15) { pen.span(g, X(min(t1, t2)), yy, X(max(t1, t2)), yy, TC, small ? 1.8 : 2.8, small ? 3 : 5); pen.text(g, `${num(abs(o.lag), 1)} ms`, X(max(t1, t2)) + (small ? 5 : 10), yy, px, {al: 'left', halo: 3, c: TC, w: 600}); } else pen.text(g, '함께', X(t1) + (small ? 5 : 10), yy, px, {al: 'left', halo: 3, c: TC, w: 600}); }
    if (o.a != null && o.v !== 0) { const t = (o.a / TAU * T) % TM; pen.dot(g, ...fv(t), small ? 4 : 7, VC); if (o.i !== 0) pen.dot(g, ...fi(t), small ? 4 : 7, IC); }
    const yh = P.y + (small ? 11 : 20); if (o.v !== 0) pen.text(g, small ? '전압' : '전압 100 V', P.x + l, yh, px, {al: 'left', halo: 3, c: VC, w: 600}); else pen.text(g, `목표 ${num(o.goal, 1)} A`, P.x + l, yh, px, {al: 'left', halo: 3, c: FQ, w: 600});
    if (o.i !== 0) pen.text(g, o.I == null ? '전류' : `전류 ${num(o.I, 1)} A`, P.x + P.w - l, yh, px, {al: 'right', halo: 3, c: IC, w: 600});
    pen.text(g, `${num(TM)} ms`, P.x + P.w - l, P.y + P.h - (small ? 8 : 14), 13, {al: 'right', halo: 3, c: C.soft, w: 400});
  };
  /* 위 곡선의 기울기가 아래 곡선 */
  const twin = (g, m, P, u, o) => {
    const {small} = m, px = small ? 13 : 16, gy = small ? 5 : 14, hh = (P.h - gy) / 2, l = small ? 10 : 22, N = TAU * 1.25, X = v => P.x + l + (P.w - l * 2) * v / N, H = hh * .29, y1 = P.y + hh * .6, y2 = y1 + hh + gy, t = u % N, [c1, c2] = o.c;
    for (const y of [P.y, P.y + hh + gy]) card(g, P.x, y, P.w, hh);
    for (const y of [y1, y2]) pen.line(g, [[X(0), y], [X(N), y]], '#c3bcd2', 1.4);
    pen.line(g, [[X(t), y1 - H * 1.2], [X(t), y2 + H * 1.2]], 'rgba(100,110,125,.45)', 1.6, [5, 4]);
    curve(g, v => [X(v), y1 - H * sin(v)], 0, N, c1, small ? 2.4 : 4, 90); if (!o.hide) { curve(g, v => [X(v), y2 - H * cos(v)], 0, N, c2, small ? 2.4 : 4, 90); pen.dot(g, X(t), y2 - H * cos(t), small ? 4.4 : 7.5, c2); } else pen.text(g, '?', X(t), y2, small ? 26 : 46, {halo: 4, c: FQ, w: 600});
    const k = X(1) - X(0), d = (small ? 30 : 66) / hypot(k, H * cos(t)); if (!o.hide) { g.save(); g.beginPath(); g.rect(P.x + 2, P.y, P.w - 4, hh); g.clip(); } if (!o.hide) pen.line(g, [[X(t) - d * k, y1 - H * sin(t) + d * H * cos(t)], [X(t) + d * k, y1 - H * sin(t) - d * H * cos(t)]], FQ, small ? 2.8 : 4.6); if (!o.hide) g.restore();
    pen.dot(g, X(t), y1 - H * sin(t), small ? 4.4 : 7.5, FQ);
    pen.text(g, o.n[0], P.x + l * .8, P.y + (small ? 11 : 20), px, {al: 'left', halo: 3, c: c1, w: 600}); pen.text(g, o.n[1], P.x + l * .8, P.y + hh + gy + (small ? 11 : 20), px, {al: 'left', halo: 3, c: c2, w: 600});
  };

  /* ══ 1. 어긋남 ══ */
  const Xk = s => M.oppose(s.k, s.f), Ik = s => M.alone(s.k, s.f), Lk = s => M.lag(s.k, s.f);
  /* 발전기. a 는 자기력선과 코일 면이 이루는 각. 자기력선은 왼쪽 N에서 오른쪽 S로 */
  const dyno = (g, m, P, a) => {
    const {small} = m, z = min(P.w / 366, P.h / 268), cx = P.x + P.w / 2, cy = P.y + P.h * .47, pr = (x, y, d) => [cx + (x + d * .42) * z, cy + (-y - d * .3) * z], R = 62, D = 62, ox = 96, bw = 50, bh = 74, bd = 78;
    const block = (s, c1, c2, c3, t) => { const x0 = s < 0 ? -ox - bw : ox, x1 = x0 + bw; pen.area(g, [pr(x0, bh, -bd), pr(x1, bh, -bd), pr(x1, bh, bd), pr(x0, bh, bd)], c2); if (s < 0) pen.area(g, [pr(x1, bh, -bd), pr(x1, bh, bd), pr(x1, -bh, bd), pr(x1, -bh, -bd)], c3); pen.area(g, [pr(x0, bh, -bd), pr(x1, bh, -bd), pr(x1, -bh, -bd), pr(x0, -bh, -bd)], c1); const [tx, ty] = pr((x0 + x1) / 2, 0, -bd); pen.text(g, t, tx, ty, small ? 17 : 28, {halo: 0, c: '#fff', w: 600}); };
    block(-1, '#d9604f', '#ec9386', '#b84a3b', 'N');
    for (const [y, d] of [[44, 34], [0, 34], [-44, 34], [44, -34], [0, -34], [-44, -34]]) { const p = pr(-ox, y, d), q = pr(ox, y, d); pen.arrow(g, p[0], p[1], q[0], q[1], 'rgba(122,82,176,.42)', small ? 1.6 : 2.6); }
    const c = cos(a), s = sin(a), pt = (r, d) => pr(r * c * R, r * s * R, d), Q = [pt(1, -D), pt(1, D), pt(-1, D), pt(-1, -D)], e = M.emf(a);
    const f0 = pr(0, 0, -D - 46), f1 = pr(0, 0, D + 10); pen.line(g, [f0, f1], '#7b8894', 6 * z); pen.area(g, Q, `rgba(122,82,176,${.1 + .3 * abs(s)})`);
    const near = [pt(1, -D), pt(.12, -D), pr(0, 0, -D - 30)], far = [pt(-1, -D), pt(-.12, -D), pr(0, 0, -D - 30)]; pen.line(g, [near[1], Q[0], Q[1], Q[2], Q[3], far[1]], '#a85a2c', (small ? 9 : 8) * z); pen.line(g, [near[1], Q[0], Q[1], Q[2], Q[3], far[1]], '#e8a56c', (small ? 5 : 4.4) * z);
    for (const d of [-D - 12, -D - 26]) { const o = pr(0, 0, d); g.beginPath(); g.ellipse(o[0], o[1], 7 * z, 10 * z, 0, 0, 7); g.fillStyle = '#d6a23c'; g.fill(); g.strokeStyle = '#99701f'; g.lineWidth = 1.4; g.setLineDash([]); g.stroke(); }
    block(1, '#4b7fd0', '#7fa6e2', '#3a68b0', 'S');
    /* 꼬마전구 */
    const bx = cx, by = cy + 122 * z, h1 = pr(0, 0, -D - 12), h2 = pr(0, 0, -D - 26), gl = m.ui.dark ? 0 : e * e; for (const [h, q] of [[h1, 9], [h2, -9]]) pen.line(g, [h, [bx + q * z + (q > 0 ? 24 * z : -10 * z), h[1] + 22 * z], [bx + q * z, by + 4 * z]], WIRE, small ? 1.8 : 3);
    if (gl > .02) { const r = 40 * z, G = g.createRadialGradient(bx, by - 8 * z, 0, bx, by - 8 * z, r); G.addColorStop(0, `rgba(255,205,60,${.85 * gl})`); G.addColorStop(1, 'rgba(255,205,60,0)'); pen.dot(g, bx, by - 8 * z, r, G); }
    pen.dot(g, bx, by - 8 * z, 15 * z, gl > .02 ? `rgba(255,${round(mix(245, 214, gl))},${round(mix(225, 110, gl))},1)` : '#f3f1ea'); g.beginPath(); g.arc(bx, by - 8 * z, 15 * z, 0, 7); g.strokeStyle = '#a8a294'; g.lineWidth = 1.3; g.stroke(); pen.box(g, bx - 7 * z, by + 5 * z, 14 * z, 11 * z, 2, '#97a2ac');
  };
  const spin = (g, m) => {
    const {small, ui, mem} = m, [L, P] = split(m, small ? .54 : .58), a = still ? .5 : mem.g || 0; dyno(g, m, L, a);
    if (ui.dark) {
      const gy = small ? 6 : 14, hh = (P.h - gy) / 2, px = small ? 13 : 16;
      [[PI / 2, '많이 지날 때'], [0, '하나도 안 지날 때']].forEach(([b, t], i) => {
        const y = P.y + i * (hh + gy), cx = P.x + P.w / 2, cy = y + hh * .42, R = min(hh * .27, P.w * .24); card(g, P.x, y, P.w, hh);
        for (const j of [-1, -.33, .33, 1]) { const q = cy + j * R * .85 + (i ? 0 : 0); pen.arrow(g, cx - P.w * .36, q, cx + P.w * .36, q, i ? 'rgba(122,82,176,.5)' : 'rgba(122,82,176,.75)', small ? 2 : 3); }
        pen.line(g, [[cx - cos(b) * R, cy + sin(b) * R], [cx + cos(b) * R, cy - sin(b) * R]], '#c77a42', small ? 5 : 9); for (const s of [-1, 1]) pen.dot(g, cx + s * cos(b) * R, cy - s * sin(b) * R, small ? 5 : 8, '#a85a2c');
        pen.text(g, t, cx, y + hh - (small ? 12 : 22), px, {halo: 3, c: C.ink, w: 600});
      });
    } else twin(g, m, P, a, {c: ['#7a52b0', VC], n: ['지나는 자기력선', small ? '기울기 = 전압' : '자기력선의 기울기 = 전압']});
  };
  /* 축전기: 전류를 막대로, 전압을 선으로 */
  const fillUp = (g, m, P, a) => {
    const {small} = m, px = small ? 13 : 16, l = small ? 10 : 22, N = TAU * 1.25, X = v => P.x + l + (P.w - l * 2) * v / N, y = P.y + P.h * .54, H = P.h * .3, t = a % N, n = 20, T0 = P.y + (small ? 24 : 42), T1 = P.y + P.h - (small ? 8 : 16);
    card(g, P.x, P.y, P.w, P.h);
    for (const [p, q, up] of [[0, PI / 2, 1], [PI / 2, PI * 1.5, 0], [PI * 1.5, N, 1]]) { g.fillStyle = up ? 'rgba(221,86,68,.1)' : 'rgba(47,111,196,.1)'; g.fillRect(X(p), T0, X(q) - X(p), T1 - T0); }
    for (let i = 0; i < n; i++) { const v = N * (i + .5) / n, h = H * .82 * cos(v), w = (X(N) - X(0)) / n * .66, on = v <= t; pen.box(g, X(v) - w / 2, min(y, y - h), w, max(1, abs(h)), 2, on ? 'rgba(35,96,196,.9)' : 'rgba(35,96,196,.24)'); }
    pen.line(g, [[X(0), y], [X(N), y]], '#a9a2b8', 1.6); curve(g, v => [X(v), y - H * sin(v)], 0, N, 'rgba(200,64,47,.32)', small ? 2.4 : 4, 90); if (t > .01) curve(g, v => [X(v), y - H * sin(v)], 0, t, VC, small ? 3 : 5, 80); pen.dot(g, X(t), y - H * sin(t), small ? 4.4 : 7.5, VC);
    pen.text(g, '올라요', X(PI / 4), T1 - (small ? 8 : 14), 13, {halo: 3, c: HEAT, w: 600}); pen.text(g, '전압이 내려요', X(PI), T0 + (small ? 9 : 14), 13, {halo: 3, c: NEG, w: 600}); if (!small) pen.text(g, '올라요', X(PI * 1.82), T1 - 14, 13, {halo: 3, c: HEAT, w: 600});
    pen.text(g, '축전기의 전압', P.x + l, P.y + (small ? 11 : 20), px, {al: 'left', halo: 3, c: VC, w: 600}); pen.text(g, '전류', P.x + P.w - l, P.y + (small ? 11 : 20), px, {al: 'right', halo: 3, c: IC, w: 600});
  };
  /* 같은 전류를 2배 빠르게 */
  const faster = (g, m, a) => {
    const {small} = m, [L, P] = split(m, small ? .52 : .56), gy = small ? 6 : 14, hh = (L.h - gy) / 2, px = small ? 13 : 16, l = small ? 10 : 22;
    [[1, '60 Hz'], [2, '120 Hz']].forEach(([n, t], i) => {
      const y = L.y + i * (hh + gy), X = u => L.x + l + (L.w - l * 2) * u, ym = y + hh * .6, H = hh * .27, f = u => [X(u), ym - H * sin(TAU * n * u)]; card(g, L.x, y, L.w, hh);
      pen.line(g, [[X(0), ym], [X(1), ym]], '#c3bcd2', 1.4); curve(g, f, 0, 1, IC, small ? 2.4 : 4, 120);
      const u0 = .5, k = X(1) - X(0), s = (i ? 1 : -1) * TAU * n * H, d = (small ? 26 : 56) / hypot(k, s); pen.line(g, [[X(u0) - d * k, ym + d * s], [X(u0) + d * k, ym - d * s]], FQ, small ? 2.8 : 5); pen.dot(g, X(u0), ym, small ? 4 : 7, FQ); if (!still) pen.dot(g, ...f((a / TAU / 2 * 1) % 1), small ? 4 : 7, IC);
      pen.text(g, small ? t : `${t} 전류`, L.x + l * .8, y + (small ? 11 : 20), px, {al: 'left', halo: 3, c: IC, w: 600}); pen.text(g, i ? '기울기 2배' : '기울기', L.x + L.w - l * .8, y + (small ? 11 : 20), px, {al: 'right', halo: 3, c: FQ, w: 600});
    });
    card(g, P.x, P.y, P.w, P.h); pen.text(g, small ? '방해 (Ω)' : '전류를 방해하는 정도 (Ω)', P.x + P.w / 2, P.y + (small ? 12 : 22), px, {halo: 0, c: ZC, w: 600});
    const y1 = P.y + P.h - (small ? 36 : 60), HH = P.h - (small ? 72 : 124), bw = min(P.w * .15, 44), top = M.XL(120);
    [[1, 60, .15], [1, 120, .37], [2, 60, .65], [2, 120, .87]].forEach(([k, f, q], i) => { const v = M.oppose(k, f), x = P.x + P.w * q, h = HH * v / top; pen.box(g, x - bw / 2, y1 - h, bw, h, 3, EL[k]); if (f === 60) { g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x - bw / 2, y1 - h, bw, h); } pen.text(g, num(v), x, y1 - h - (small ? 9 : 14), small ? 14 : 19, {halo: 3, c: ET[k], w: 600}); pen.text(g, small ? `${f}` : `${f} Hz`, x, y1 + (small ? 10 : 17), small ? 13 : 14, {halo: 0, c: C.soft}); if (i % 2) pen.text(g, NAME[k], x - P.w * .11, y1 + (small ? 25 : 41), px, {halo: 0, c: ET[k], w: 600}); });
    pen.line(g, [[P.x + 8, y1], [P.x + P.w - 8, y1]], '#8b97a2', 1.8);
  };
  /* 높은 소리용 스피커와 축전기 */
  const tweeter = (g, m) => {
    const {small, ui} = m, B = room(m), gy = small ? 6 : 16, sw = B.w * (small ? .24 : .26), W = B.w - sw - (small ? 6 : 18), hh = (B.h - gy) / 2, px = small ? 13 : 17, t = still ? 0 : m.t;
    [['2 kHz', 14, 1, '8 Ω', 1], ['100 Hz', 1.4, ui.ans ? .06 : 0, ui.ans ? '160 Ω' : '?', 0]].forEach(([nm, n, out, om, ok], i) => {
      const y = B.y + i * (hh + gy), cy = y + hh * .56, H = hh * .2, cx = B.x + W * .5, a0 = B.x + (small ? 9 : 20), a1 = B.x + W * .38, b0 = B.x + W * .62, b1 = B.x + W - (small ? 9 : 20); card(g, B.x, y, W, hh);
      curve(g, u => [mix(a0, a1, u), cy - H * sin(TAU * (n * .5 * u - t * (i ? .25 : 1)))], 0, 1, IC, small ? 2 : 3.6, 220); pen.line(g, [[a1, cy], [cx - (small ? 5 : 9), cy]], WIRE, small ? 2.4 : 4); pen.line(g, [[cx + (small ? 5 : 9), cy], [b0, cy]], WIRE, small ? 2.4 : 4);
      for (const s of [-1, 1]) pen.box(g, cx + s * (small ? 6 : 11) - (small ? 2.5 : 4), cy - hh * .2, small ? 5 : 8, hh * .4, 2, CC);
      if (out) curve(g, u => [mix(b0, b1, u), cy - H * out * sin(TAU * (n * .5 * u - t * (i ? .25 : 1)))], 0, 1, IC, small ? 2 : 3.6, 220); else pen.text(g, '?', (b0 + b1) / 2, cy, small ? 26 : 44, {halo: 0, c: FQ, w: 600});
      pen.text(g, nm, a0, y + (small ? 12 : 24), px, {al: 'left', halo: 0, c: IC, w: 600}); pen.text(g, om, cx, y + (small ? 12 : 24), small ? 14 : 20, {halo: 0, c: ok || ui.ans ? CC : FQ, w: 600});
    });
    const x = B.x + B.w - sw / 2, z = min(sw / 130, B.h / 290), y = B.y + B.h / 2, hot = !still ? sin(t * 60) * 1.6 : 0; pen.box(g, x - 62 * z, y - 140 * z, 124 * z, 280 * z, 12 * z, '#7a563c'); pen.box(g, x - 53 * z, y - 131 * z, 106 * z, 262 * z, 7 * z, '#8d6648');
    for (const [q, r, me] of [[-76, 30, 1], [46, 48, 0]]) { pen.dot(g, x, y + q * z, r * z, '#2d3740'); pen.dot(g, x, y + q * z, r * .84 * z, me ? '#5b6976' : '#46535f'); pen.dot(g, x, y + q * z, (r * .34 + (me ? hot : 0)) * z, '#1d252c'); } g.beginPath(); g.arc(x, y - 76 * z, 35 * z, 0, 7); g.strokeStyle = CC; g.lineWidth = small ? 2 : 3.4; g.setLineDash([]); g.stroke();
    if (!small) { pen.text(g, '높은 소리용', x, y - 28 * z, 14, {halo: 0, c: '#fff', w: 600}); pen.text(g, '낮은 소리용', x, y + 112 * z, 14, {halo: 0, c: '#fff', w: 600}); }
  };
  const lone = {
    k: '어긋남', nick: '꼭대기의 어긋남', s: {k: 0, f: 60}, b: {k: 0, f: 60}, act: 'k', cols: '1fr 1.15fr 1.1fr',
    n: {
      k: {i: 1, at: [0, 0], n: '이은 것', opts: ['저항', '코일', '축전기'], c: C.ink},
      f: {i: 1, at: [0, 1], n: '전원의 진동수', u: 'Hz', min: 30, max: 120, step: 5, x0: 0, c: FQ},
      t: {at: [1, 0], n: s => (s.k === 2 ? '전류가 앞선 시간' : '전류가 늦은 시간'), u: 'ms', d: 1, fmt: v => (v < .05 ? '0' : num(v, 1)), c: TC, f: s => abs(Lk(s)), lo: () => 0, tag: (s, b) => (s.k === b.k && s.k && s.f !== b.f ? times(b.f / s.f) : ''), e: s => (s.k ? `한 번 ${tint(FQ, num(1000 / s.f, 1) + ' ms')} ÷ 4` : '함께 오르내려요')},
      X: {at: [1, 1], n: s => ['저항', '코일의 방해', '축전기의 방해'][s.k], u: 'Ω', c: ZC, f: Xk, lo: () => 0, tag: (s, b) => (s.k === b.k && s.f !== b.f ? times(Xk(s) / Xk(b)) : ''), e: s => [`진동수가 달라도 그대로`, `2π × ${tint(FQ, num(s.f) + ' Hz')} × 0.1 H`, `1 ÷ (2π × ${tint(FQ, num(s.f) + ' Hz')} × 70 μF)`][s.k]},
      I: {at: [2, 1], n: '전류의 최댓값', u: 'A', d: 1, c: IC, f: Ik, lo: () => 0, tag: (s, b) => (s.k === b.k && s.f !== b.f ? times(Ik(s) / Ik(b)) : ''), e: s => `100 V ÷ ${tint(ZC, num(Xk(s)) + ' Ω')}`},
    },
    l: [['k', 't', '무엇을 잇느냐에 따라'], ['f', 't'], ['k', 'X'], ['f', 'X', '빠르게 흔들수록'], ['X', 'I', '클수록 약해요']],
    steps: [
      {
        k: '예상', h: '발전기의 전압은<br>언제 가장 클까요?', p: '자석 사이에서 코일을 돌리면 교류 전압이 생겨요. 코일을 지나는 자기력선의 수가 돌 때마다 달라지거든요. 어느 순간에 전압이 가장 클까요?',
        s: {k: 0, f: 60}, show: [], fix: 1, lit: [], ui: {gen: 1, dark: 1}, ask: ['많이 지날 때', '하나도 안 지날 때', '언제나 같다'],
        a: {h: '하나도 지나지 않는 순간에<br>가장 커요', show: [], ui: {gen: 1}, enter: m => { m.mem.g = 0; }, p: ['가장 많이 지나는 순간에는 그 수가 잠깐 멈춰요. 변하지 않으니 전압이 0이에요.', '맞아요. 바로 그 순간에 지나는 수가 가장 빠르게 변해요. 그래프의 기울기가 전압이에요.', '돌아가는 동안 전구가 밝아졌다 어두워졌다 해요. 지나는 수가 변하는 빠르기가 달라져서예요.']},
        go: '교류를 이어 볼까요?',
      },
      {
        k: '저항', h: '저항에서는 전압과 전류가<br>함께 오르내려요', p: '저항에서는 전압이 클수록 전류도 커요. 그래서 둘이 같은 순간에 꼭대기에 닿아요. 전압의 최댓값 100 V를 38 Ω으로 나누면 전류의 최댓값은 2.6 A예요.',
        s: {k: 0, f: 60}, show: ['t', 'X', 'I'], lit: ['k', 't', 'X', 'I'], fix: 1, ui: {pair: 1},
      },
      {
        k: '코일', h: '코일의 전압은<br>전류의 기울기예요', p: '코일에는 전류가 변할 때만 전압이 걸려요. 전류가 꼭대기에서 평평하면 0이고, 0을 지나며 가장 가파를 때 가장 커요. 그래서 전류가 전압보다 4분의 1박자 늦어요.',
        s: {k: 1, f: 60}, show: ['t', 'X', 'I'], lit: ['k', 't'], fix: 1, ui: {twin: 1},
      },
      {
        k: '축전기', h: '축전기는 거꾸로<br>전류가 먼저예요', p: '전압이 오르려면 먼저 전하가 들어와야 해요. 전압이 가파르게 오를 때 전류가 가장 세고, 꼭대기에서는 전류가 0이에요. 그래서 전류가 4분의 1박자 앞서요.',
        s: {k: 2, f: 60}, show: ['t', 'X', 'I'], lit: ['k', 't'], fix: 1, ui: {fill: 1},
      },
      {
        k: '빠르기', h: '빠른 교류를 코일은 막고<br>축전기는 잘 보내요', p: '같은 전류를 2배 빠르게 흔들면 기울기가 2배라 코일에는 2배의 전압이 필요해요. 축전기는 2배 자주 채우고 비우니 절반이면 돼요. 이렇게 방해하는 정도를 <b>리액턴스</b>라고 해요.',
        s: {k: 1, f: 120}, b: {k: 1, f: 60}, act: 'f', show: ['t', 'X', 'I'], lit: ['f', 'X', 'I'], fix: 1, ui: {fast: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.k ? `${num(s.f)} Hz에서 ${NAME[s.k]}${s.k === 1 ? '은' : '는'}<br>${num(Xk(s))} Ω만큼 방해해요` : '저항은 진동수가 달라도<br>38 Ω이에요'), p: '이은 것과 진동수를 바꾸며 전류의 크기와 어긋난 시간을 보세요. 전원의 손잡이를 돌려도 돼요. 코일은 <b>2πfL</b>, 축전기는 <b>1/(2πfC)</b>만큼 방해해요.',
        s: {k: 1, f: 60}, b: {k: 1, f: 60}, act: 'f', ui: {pair: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '코일의 전류가 꼭대기일 때<br>전압은 몇 V일까요?', p: '코일에 최댓값 100 V, 60 Hz의 교류를 이었어요. 전류의 최댓값은 2.7 A예요. 전류가 바로 2.7 A가 된 순간이에요.',
            s: {k: 1, f: 60}, b: {k: 1, f: 60}, show: ['X', 'I'], fix: 1, ui: {top: 1}, after: {ans: 1}, then: m => { m.t = 0; }, ask: ['100 V', '71 V', '0 V'], ok: 2,
            yes: '맞았어요. 0 V예요', yp: '꼭대기에서는 전류가 늘지도 줄지도 않아요. 기울기가 0이니 코일의 전압도 0이에요. 전압 100 V는 전류가 0을 지나는 순간에 걸려요.',
            why: ['저항이라면 맞아요. 코일은 전류의 크기가 아니라 변하는 빠르기를 봐야 해요.', '71 V는 교류 전압의 실효값이에요. 이 순간의 기울기를 보세요.', ''],
          },
          {
            h: '100 Hz의 낮은 소리에<br>축전기는 몇 Ω일까요?', p: '높은 소리용 스피커 앞에는 축전기를 이어요. 이 축전기는 2 kHz의 높은 소리에 8 Ω이에요.',
            s: {k: 2, f: 100}, b: {k: 2, f: 100}, show: [], keep: 1, lit: [], fix: 1, ui: {tw: 1}, after: {ans: 1}, ask: ['0.4 Ω', '8 Ω', '160 Ω'], ok: 2,
            yes: '맞았어요. 160 Ω이에요', yp: '100 Hz는 2000 Hz의 20분의 1이에요. 축전기의 방해는 진동수에 반비례해서 20배, 8 × 20 = 160 Ω이에요. 낮은 소리의 전류는 막혀서 작은 스피커가 상하지 않아요.',
            why: ['코일이라면 20분의 1이 맞아요. 축전기는 거꾸로예요.', '저항이라면 그대로예요. 축전기는 진동수에 따라 달라져요.', ''],
          },
          {
            h: '코일의 전류가 4.0 A가 되게<br>진동수를 맞춰 보세요', p: '전압의 최댓값은 100 V, 코일은 0.1 H예요. 60 Hz에서는 2.7 A였어요.',
            s: {k: 1, f: 60}, b: {k: 1, f: 60}, act: 'f', show: [], fix: ['k'], ui: {pair: 1, k: 1, goal: 1, hide: 1}, btn: '전류 흘리기', throw: m => { m.ui.hide = 0; return 1.8; }, after: {hide: 0},
            ok: m => abs(Ik(m.s) - 4) < .15, yes: '맞았어요. 40 Hz예요', yp: '100 V ÷ 4 A = 25 Ω이 필요해요. 2πfL = 25이니 f = 25 ÷ (2π × 0.1) = 40 Hz예요. 60 Hz에서 38 Ω이었으니 3분의 2로 줄인 셈이에요.',
            no: m => { m.ui.hide = 1; const v = Ik(m.s); return `${num(v, 1)} A가 흘렀어요. ${v < 4 ? '방해가 더 작아야 해요.' : '방해가 더 커야 해요.'}`; },
          },
        ],
      },
    ],
    enter(m) { m.mem.a = 0; m.mem.g = 0; },
    tick(m, e) { m.mem.a = (m.mem.a || 0) + TAU * m.s.f / SLOW * e; m.mem.g = (m.mem.g || 0) + .9 * e; },
    dial(m) { const {small} = m, B = split(m, small ? .5 : .5)[0], xs = B.x + B.w * .2, ym = B.y + B.h * .5, sh = B.h * .42, r = small ? 14 : 23, a = mix(-2.2, 2.2, (m.s.f - 30) / 90) - PI / 2; return {x: xs, y: ym + sh * .33, r, a}; },
    knobs(m) { if (!m.ui.k) return []; const d = lone.dial(m); return [{id: 'f', x: d.x + cos(d.a) * d.r, y: d.y + sin(d.a) * d.r, r: m.small ? 30 : 34}]; },
    pull(m, id, x, y) { const d = lone.dial(m); let a = Math.atan2(y - d.y, x - d.x) + PI / 2; if (a > PI) a -= TAU; m.set({f: clamp(round(mix(30, 120, (clamp(a, -2.2, 2.2) + 2.2) / 4.4) / 5) * 5, 30, 120)}, 'f'); },
    draw(g, w, h, m) {
      const {s, ui, small} = m, a = still ? .9 : m.mem.a || 0, I = Ik(s), w1 = M.wave(s.k, a / TAU), L0 = s.k === 1 ? 1 : s.k === 2 ? -1 : 0;
      plain(g, w, h, m);
      if (ui.gen) return spin(g, m);
      if (ui.fast) return faster(g, m, a);
      if (ui.tw) return tweeter(g, m);
      const [L, P] = split(m, .5), o = {k: s.k, a, t: `${num(s.f)} Hz`, v: w1.v, i: w1.i, d: -cos(a - L0 * PI / 2), amp: clamp(I / 2.6, .4, 2), hot: w1.i ** 2 * .9};
      if (ui.top) { const u = still || !ui.ans ? PI / 2 : PI / 2 + max(0, m.t - 2.5) * .9; loop(g, m, L, {...o, idle: !ui.ans, i: sin(u), v: cos(u), d: -cos(u), a: u, hot: 0}); return twin(g, m, P, ui.ans ? u : PI / 2, {c: [IC, VC], n: ['코일의 전류', '코일의 전압'], hide: !ui.ans}); }
      if (ui.twin) { loop(g, m, L, {...o, i: sin(a), v: cos(a), d: -cos(a)}); return twin(g, m, P, a, {c: [IC, VC], n: ['전류', small ? '기울기 = 전압' : '전류의 기울기 = 전압']}); }
      if (ui.fill) { loop(g, m, L, {...o, z: 1.25}); return fillUp(g, m, P, a); }
      loop(g, m, L, {...o, idle: ui.hide});
      graph(g, m, P, {f: s.f, I: ui.k || ui.goal ? I : 2.6, lag: Lk(s), a: ui.goal ? null : a, mark: !ui.goal, i: ui.hide ? 0 : 1, v: ui.goal ? 0 : 1, goal: ui.goal ? 4 : 0});
      if (ui.k) { const d = lone.dial(m), k = lone.knobs(m)[0]; pen.dot(g, d.x, d.y, d.r * 1.05, '#8b98a5'); pen.dot(g, d.x, d.y, d.r * .8, '#46545f'); pen.line(g, [[d.x, d.y], [d.x + cos(d.a) * d.r * .7, d.y + sin(d.a) * d.r * .7]], '#ffd36b', small ? 3 : 5); pen.knob(g, k.x, k.y, FQ, d.a + PI / 2, m.hot === 'f' || m.hold === 'f', small ? 10 : 13); }
    },
  };

  /* ══ 2. 합치기 ══ */
  const Dn = s => M.net(s.f), Zn = s => M.Z(s.f, s.R), In = s => M.I(s.f, s.R), Ph = s => M.phase(s.f, s.R), VP = M.parts(100, 30);
  const VAL = [60, 125, 45];
  const meter = (g, m, x, y, t, c, ends) => { const {small} = m, w = small ? 50 : 84, h = small ? 22 : 38; for (const [a, b] of ends) pen.line(g, [[x + a[0] * w / 2 * .7, y + a[1] * h / 2], b], c, small ? 1.4 : 2.2); pen.box(g, x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, small ? 5 : 8, c); pen.box(g, x - w / 2, y - h / 2, w, h, small ? 3 : 5, '#fff'); pen.text(g, t, x, y + .5, small ? 14 : 20, {halo: 0, c, w: 600}); };
  const board = (g, m, a) => {
    const {small, ui} = m, B = room(m), x0 = B.x + B.w * .13, x1 = B.x + B.w * .9, xm = B.x + B.w * .5, yT = B.y + B.h * .13, yB = B.y + B.h * .87, ym = (yT + yB) / 2, rl = B.w * .17, rh = B.h * .1, cw = B.w * .085, ch = B.h * .4, pg = small ? 13 : 26, ph = B.h * .24, i = sin(a), q = -cos(a), sw = B.w * .23, sh = B.h * .4;
    const seg = [[[x0, ym - sh / 2], [x0, yT], [xm - rl / 2, yT]], [[xm + rl / 2, yT], [x1, yT], [x1, ym - ch / 2]], [[x1, ym + ch / 2], [x1, yB], [xm + pg / 2, yB]], [[xm - pg / 2, yB], [x0, yB], [x0, ym + sh / 2]]], d = still ? 0 : -cos(a) * B.w * .035;
    for (const p of seg) { pen.line(g, p, WIRE, small ? 2.8 : 5); run(g, p, d, small ? 2.5 : 4.3, small ? 18 : 33, IC); }
    supply(g, m, x0, ym, sw, sh, ui.ans ? '100 V' : '? V', a, VC); resistor(g, xm, yT, rl, rh, i * i * .8); coil(g, x1, ym, cw, ch, i, 8, {field: 0});
    /* 바로 선 두 극판. 전류는 오른쪽에서 왼쪽으로 드니 오른쪽 판이 먼저 +가 된다 */
    for (const s of [-1, 1]) { const pw = small ? 5 : 9, X = xm + s * pg / 2; pen.box(g, X - pw / 2, yB - ph / 2, pw, ph, 2, '#8c99a5'); const n = small ? 3 : 4, k = abs(q); for (let j = 0; j < n; j++) { g.save(); g.globalAlpha = k; sign(g, X + s * (pw / 2 + (small ? 4.5 : 9)), yB - ph / 2 + ph * (j + .5) / n, small ? 3.6 : 7, s * (q > 0 ? 1 : -1)); g.restore(); } }
    const off = B.h * .2; meter(g, m, xm, yT + off + rh * .2, '60 V', RC, [[[-1, -1], [xm - rl * .56, yT]], [[1, -1], [xm + rl * .56, yT]]]); meter(g, m, x1 - B.w * .2, ym, '125 V', LC, [[[1, -1], [x1 - 1, ym - ch * .56]], [[1, 1], [x1 - 1, ym + ch * .56]]]); meter(g, m, xm, yB - off - (small ? 4 : 10), '45 V', CC, [[[-1, 1], [xm - pg / 2 - (small ? 14 : 34), yB]], [[1, 1], [xm + pg / 2 + (small ? 14 : 34), yB]]]);
    const px = small ? 13 : 16; pen.text(g, '저항', xm + rl / 2 + (small ? 8 : 12), yT + (small ? 11 : 20), px, {al: 'left', c: RC, w: 600}); pen.text(g, '코일', x1 - (small ? 12 : 22), yB - (small ? 11 : 20), px, {al: 'right', c: LT, w: 600}); pen.text(g, '축전기', xm + (small ? 22 : 48), yB + (small ? 11 : 20), px, {al: 'left', c: CC, w: 600}); pen.text(g, '전원', x0, yT - (small ? 10 : 18), px, {c: VC, w: 600});
  };
  /* 순간마다 더하기 */
  const waves = (g, m, a) => {
    const {small} = m, [L, P] = split(m, small ? .62 : .66), px = small ? 13 : 16, l = small ? 9 : 20, N = TAU * 1.5, X = u => L.x + l + (L.w - l * 2) * u / N, y = L.y + L.h * .5, k = L.h * .4 / 130, t = a % N, F = [u => VP.R * sin(u), u => VP.L * cos(u), u => -VP.C * cos(u)];
    card(g, L.x, L.y, L.w, L.h); pen.line(g, [[X(0), y], [X(N), y]], '#c3bcd2', 1.4);
    F.forEach((f, i) => curve(g, u => [X(u), y - k * f(u)], 0, N, EL[i], small ? 1.8 : 3, 110)); curve(g, u => [X(u), y - k * F.reduce((q, f) => q + f(u), 0)], 0, N, VC, small ? 3.4 : 6, 110);
    pen.line(g, [[X(t), L.y + 6], [X(t), L.y + L.h - 6]], 'rgba(80,90,105,.6)', 1.8, [5, 4]); F.forEach((f, i) => pen.dot(g, X(t), y - k * f(t), small ? 3.6 : 6, EL[i])); pen.dot(g, X(t), y - k * F.reduce((q, f) => q + f(t), 0), small ? 4.6 : 8, VC);
    card(g, P.x, P.y, P.w, P.h); const v = F.map(f => round(f(t))), sg = x => (x > 0 ? '+' : '') + num(x), rows = [...v.map((x, i) => [NAME[i], sg(x), ET[i]]), ['모두', sg(v[0] + v[1] + v[2]), VC]], rh = (P.h - (small ? 24 : 40)) / 4; pen.text(g, '이 순간 (V)', P.x + P.w / 2, P.y + (small ? 12 : 22), px, {halo: 0, c: C.soft, w: 600});
    rows.forEach(([n, x, c], i) => { const Y = P.y + (small ? 22 : 36) + rh * (i + .5); if (i === 3) pen.line(g, [[P.x + 8, Y - rh / 2], [P.x + P.w - 8, Y - rh / 2]], '#8b97a2', 1.8); pen.text(g, n, P.x + (small ? 8 : 16), Y, px, {al: 'left', halo: 0, c, w: 600}); pen.text(g, x, P.x + P.w - (small ? 8 : 16), Y, small ? 15 : 21, {al: 'right', halo: 0, c, w: 600}); });
  };
  /* 돌아가는 화살표와 높이 */
  const spinners = (g, m, a) => {
    const {small} = m, [L, P] = split(m, small ? .46 : .5), R = min(L.w, L.h) / 2 - (small ? 8 : 16), cx = L.x + L.w / 2, cy = L.y + L.h / 2, k = R / 130, A = [[VP.R, 0], [VP.L, PI / 2], [VP.C, -PI / 2]], N = TAU * 1.25, l = small ? 8 : 18, X = u => P.x + l + (P.w - l * 2) * u / N, px = small ? 13 : 16;
    card(g, L.x, L.y, L.w, L.h); card(g, P.x, P.y, P.w, P.h);
    pen.line(g, [[cx - R, cy], [cx + R, cy]], '#d5cfe2', 1.4); pen.line(g, [[P.x + l, cy], [P.x + P.w - l, cy]], '#c3bcd2', 1.4);
    A.forEach(([v, q], i) => { g.beginPath(); g.arc(cx, cy, v * k, 0, 7); g.strokeStyle = tone(EL[i], .3); g.lineWidth = small ? 1.4 : 2; g.setLineDash([]); g.stroke(); });
    A.forEach(([v, q], i) => { const b = a + q, x = cx + cos(b) * v * k, y = cy - sin(b) * v * k; pen.line(g, [[x, y], [X(0), y]], tone(EL[i], .75), small ? 1.4 : 2, [4, 4]); curve(g, u => [X(u), cy - sin(b - u) * v * k], 0, N, EL[i], small ? 2.2 : 3.8, 100); });
    A.forEach(([v, q], i) => { const b = a + q; pen.arrow(g, cx, cy, cx + cos(b) * v * k, cy - sin(b) * v * k, EL[i], small ? 4.4 : 8); pen.dot(g, X(0), cy - sin(b) * v * k, small ? 4 : 6.5, EL[i]); }); pen.dot(g, cx, cy, small ? 3.5 : 6, C.ink);
    [['저항 60', RC], ['코일 125', LT], ['축전기 45', CC]].forEach(([t, c], i) => pen.text(g, t, small ? P.x + P.w * [.17, .47, .8][i] : P.x + P.w * [.18, .48, .8][i], P.y + (small ? 11 : 20), px, {halo: 4, c, w: 600}));
  };
  const tone = (c, a) => { const h = c.replace('#', ''), v = parseInt(h.length === 3 ? [...h].map(q => q + q).join('') : h, 16); return `rgba(${v >> 16},${v >> 8 & 255},${v & 255},${a})`; };
  /* 화살표 잇기 */
  const chain = (g, m) => {
    const {small} = m, [L, P] = split(m, small ? .6 : .6), px = small ? 13 : 17, n = still ? 4 : min(4, m.t % 9 / 1.1), e = i => ease(n - i), k = (L.h - (small ? 40 : 76)) / 130, ox = L.x + L.w * (small ? .2 : .22), oy = L.y + L.h - (small ? 24 : 44), off = small ? 9 : 18, w = small ? 5 : 9;
    card(g, L.x, L.y, L.w, L.h); for (let v = 0; v <= 120; v += 20) pen.line(g, [[L.x + 8, oy - v * k], [L.x + L.w - 8, oy - v * k]], '#eeeaf6', 1.2);
    const x = ox + 60 * k, y1 = oy - 125 * k, y2 = oy - 80 * k;
    if (e(0) > .02) { pen.arrow(g, ox, oy, mix(ox, x, e(0)), oy, RC, w); pen.text(g, '저항 60 V', (ox + x) / 2, oy + (small ? 13 : 24), px, {halo: 3, c: RC, w: 600}); }
    if (e(1) > .02) { pen.arrow(g, x, oy, x, mix(oy, y1, e(1)), LC, w); pen.text(g, '코일 125 V', x + (small ? 9 : 16), oy - 32 * k, px, {al: 'left', halo: 3, c: LT, w: 600}); }
    if (e(2) > .02) { pen.arrow(g, x + off, y1, x + off, mix(y1, y2, e(2)), CC, w); pen.text(g, '축전기 45 V', x + off + (small ? 9 : 16), (y1 + y2) / 2, px, {al: 'left', halo: 3, c: CC, w: 600}); pen.line(g, [[x, y2], [x + off, y2]], '#9aa4ae', small ? 1.4 : 2, [3, 3]); }
    if (e(3) > .02) { pen.arrow(g, ox, oy, mix(ox, x, e(3)), mix(oy, y2, e(3)), VC, w * 1.25); g.beginPath(); g.arc(ox, oy, 24 * k, -.927, 0); g.strokeStyle = FQ; g.lineWidth = small ? 1.8 : 3; g.setLineDash([]); g.stroke(); pen.text(g, '전원 100 V', ox + 14 * k, oy - 55 * k, px, {al: small ? 'center' : 'right', halo: 4, c: VC, w: 600}); }
    card(g, P.x, P.y, P.w, P.h); const y0 = P.y + P.h - (small ? 40 : 60), H = P.h - (small ? 74 : 114), bw = min(P.w * .3, 70), bx = P.x + P.w * .28, cx = P.x + P.w * .74; let q = y0;
    VAL.forEach((v, i) => { const h = H * v / 230; pen.box(g, bx - bw / 2, q - h, bw, h - 1.5, 2, EL[i]); if (h > 15) pen.text(g, `${v}`, bx, q - h / 2, px, {halo: 0, c: '#fff', w: 600}); q -= h; }); pen.text(g, '230 V', bx, q - (small ? 10 : 16), px, {halo: 0, c: C.soft, w: 600});
    if (e(3) > .02) { const h = H * 100 / 230 * e(3); pen.box(g, cx - bw / 2, y0 - h, bw, h, 2, VC); pen.text(g, '100 V', cx, y0 - h - (small ? 10 : 16), px, {halo: 0, c: VC, w: 600}); } pen.line(g, [[P.x + 8, y0], [P.x + P.w - 8, y0]], '#8b97a2', 1.8);
    [['그냥', bx, C.soft], ['화살표로', cx, VC]].forEach(([t, X, c]) => { pen.text(g, t, X, y0 + (small ? 12 : 20), px, {halo: 0, c, w: 600}); pen.text(g, '더하면', X, y0 + (small ? 27 : 41), px, {halo: 0, c, w: 600}); });
  };
  /* 직각삼각형. o: R, D(+ 위), u 단위, t 이름표 셋 */
  const tri = (g, m, ox, oy, k, R, D, t, o = {}) => {
    const {small} = m, w = o.w || (small ? 4 : 7), px = o.px || (small ? 14 : 19), x = ox + R * k, y = oy - D * k, dn = D < 0 ? 1 : -1;
    if (abs(D * k) > 3) pen.area(g, [[ox, oy], [x, oy], [x, y]], 'rgba(160,58,148,.08)');
    pen.line(g, [[ox, oy], [x, oy]], RC, w); if (abs(D * k) > 3) { pen.line(g, [[x, oy], [x, y]], D > 0 ? LC : CC, w); const q = small ? 7 : 12; if (abs(D * k) > q * 2) pen.line(g, [[x - q, oy], [x - q, oy + dn * q], [x, oy + dn * q]], '#8b97a2', 1.4); } pen.line(g, [[ox, oy], [x, y]], o.q ? FQ : ZC, w * 1.15, o.q ? [8, 6] : undefined);
    if (t[0]) pen.text(g, t[0], (ox + x) / 2, oy - dn * (small ? 12 : 21), px, {halo: 3, c: RC, w: 600}); if (t[1]) pen.text(g, t[1], x + (small ? 7 : 12), (oy + y) / 2, px, {al: 'left', halo: 3, c: D > 0 ? LT : CC, w: 600}); if (t[2]) pen.text(g, t[2], (ox + x) / 2 - (small ? 7 : 12), (oy + y) / 2 + dn * (small ? 9 : 15), px, {al: 'right', halo: 3, c: o.q ? FQ : ZC, w: 600});
  };
  const divide = (g, m) => {
    const {small} = m, B = room(m), gx = small ? 26 : 76, w = (B.w - gx) / 2, px = small ? 13 : 17, k = min((B.h - (small ? 62 : 118)) / 80, w * .4 / 60);
    [['전압의 최댓값', 60, 80, ['60 V', '80 V', '100 V'], k], ['방해하는 정도', 30, 40, ['30 Ω', '40 Ω', '50 Ω'], k]].forEach(([t, R, D, l, q], i) => { const x = B.x + i * (w + gx); card(g, x, B.y, w, B.h); pen.text(g, t, x + w / 2, B.y + (small ? 13 : 26), px, {halo: 0, c: i ? ZC : VC, w: 600}); const s = i ? q * 1.35 : q; tri(g, m, x + w * (i ? .34 : .3), B.y + B.h - (small ? 26 : 50), s, R, D, l, {}); });
    const cx = B.x + B.w / 2, cy = B.y + B.h * .5; pen.arrow(g, cx - gx * .42, cy, cx + gx * .42, cy, IC, small ? 5 : 9); pen.chip(g, small ? '÷2 A' : '÷ 2.0 A', cx, cy - (small ? 20 : 32), px, {c: IC, W: B.x + B.w});
  };
  /* 진동수 셋 견주기 */
  const three = (g, m) => {
    const {small} = m, B = room(m), gx = small ? 6 : 14, w = (B.w - gx * 2) / 3, px = small ? 13 : 17, zone = B.h * .6, k = min(zone * .84 / 76, w * .42 / 30);
    [40, 60, 100].forEach((f, i) => {
      const x = B.x + i * (w + gx), D = M.net(f), I = M.I(f, 30), base = B.y + (small ? 22 : 40) + zone * .84 * .54, me = f === 60; card(g, x, B.y, w, B.h); if (me) edge(g, x + 1.5, B.y + 1.5, w - 3, B.h - 3, 11, FQ, small ? 2.2 : 3.4);
      pen.text(g, `${f} Hz`, x + w / 2, B.y + (small ? 12 : 22), px, {halo: 0, c: FQ, w: 600}); const ox = x + w * (small ? .34 : .32); tri(g, m, ox, base, k, 30, me ? 0 : D, ['', '', ''], {w: small ? 3.4 : 6});
      if (me) { pen.text(g, small ? '30 Ω' : '전체 30 Ω', x + w / 2, base - (small ? 12 : 20), px, {halo: 0, c: ZC, w: 600}); } else pen.text(g, small ? `${num(M.Z(f, 30))} Ω` : `전체 ${num(M.Z(f, 30))} Ω`, x + w / 2, D < 0 ? base - (small ? 12 : 20) : base + (small ? 13 : 22), px, {halo: 0, c: ZC, w: 600});
      if (!me) pen.text(g, D < 0 ? '축전기' : '코일', small && D < 0 ? x + w / 2 : ox + 30 * k + (small ? 5 : 10), small && D < 0 ? base - D * k + 11 : base - D * k * .5, small ? 13 : 15, {al: small && D < 0 ? 'center' : 'left', halo: 3, c: D < 0 ? CC : LT, w: 600});
      const by = B.y + B.h - (small ? 34 : 64), bx = x + w * (small ? .27 : .32), r = small ? 11 : 24, q = (I / 3.33) ** 2, G = g.createRadialGradient(bx, by, 0, bx, by, r * 2.4); G.addColorStop(0, `rgba(255,196,50,${.95 * q})`); G.addColorStop(1, 'rgba(255,196,50,0)'); pen.dot(g, bx, by, r * 2.4, G);
      pen.dot(g, bx, by, r, `rgb(255,${round(mix(244, 212, q))},${round(mix(226, 96, q))})`); g.beginPath(); g.arc(bx, by, r, 0, 7); g.strokeStyle = '#b3a883'; g.lineWidth = 1.4; g.setLineDash([]); g.stroke(); curve(g, u => [bx + (u - .5) * r * .9, by - sin(u * TAU * 2) * r * .22 + r * .1], 0, 1, q > .6 ? '#e4631c' : '#9a8b6a', small ? 1.4 : 2.4, 24); pen.box(g, bx - r * .42, by + r * .86, r * .84, r * .72, 2, '#8c98a3');
      pen.text(g, `${num(I, 1)} A`, x + w * (small ? .68 : .7), by, small ? 15 : 23, {halo: 0, c: IC, w: 600});
    });
  };
  /* 콘센트와 견디는 전압 */
  const outlet = (g, m) => {
    const {small, ui} = m, B = room(m), [L, P] = split(m, small ? .3 : .3), z = min(L.w / 150, L.h / 290), cx = L.x + L.w / 2, cy = L.y + L.h * .3, px = small ? 13 : 16;
    pen.box(g, cx - 66 * z, cy - 66 * z, 132 * z, 132 * z, 14 * z, '#fbfaf7'); edge(g, cx - 66 * z, cy - 66 * z, 132 * z, 132 * z, 14 * z, '#cfc8bb', 2); pen.dot(g, cx, cy, 48 * z, '#e9e4da'); pen.dot(g, cx, cy, 41 * z, '#f7f4ee'); for (const s of [-1, 1]) { pen.dot(g, cx + s * 19 * z, cy, 7 * z, '#3c444c'); pen.box(g, cx - 5 * z, cy + s * 41 * z - 6 * z, 10 * z, 12 * z, 2, '#c39a3e'); }
    pen.text(g, '220 V', cx, cy + 84 * z + (small ? 4 : 0), px, {halo: 3, c: VC, w: 600});
    [['250', 0], ['400', 1], ['630', 2]].forEach(([v, i]) => { const w = L.w * .29, x = L.x + L.w * (.18 + .32 * i), y = L.y + L.h * (small ? .8 : .8), h = L.h * .16, ok = ui.ans && i === 1; for (const s of [-1, 1]) pen.line(g, [[x + s * w * .25, y + h * .4], [x + s * w * .25, y + h * .5 + L.h * .08]], '#8c98a3', small ? 1.6 : 3); pen.box(g, x - w / 2, y - h / 2, w, h, small ? 3 : 6, ok ? CC : ui.ans && !i ? '#c9736a' : '#5b8f74'); if (!small || L.w > 90) pen.text(g, v, x, y, 13, {halo: 0, c: '#fff', w: 600}); });
    const l = small ? 34 : 56, X = u => P.x + l + (P.w - l - (small ? 8 : 20)) * u, y = P.y + P.h * .53, k = P.h * .4 / 440; card(g, P.x, P.y, P.w, P.h); pen.line(g, [[X(0), y], [X(1), y]], '#c3bcd2', 1.4); pen.line(g, [[X(0), y - 440 * k], [X(0), y + 440 * k]], '#c3bcd2', 1.4);
    if (ui.ans) { for (const [v, c] of [[250, HEAT], [400, CC]]) { for (const s of [-1, 1]) pen.line(g, [[X(0), y - s * v * k], [X(1), y - s * v * k]], c, small ? 1.8 : 2.8, [7, 5]); pen.text(g, `${v}`, X(0) - (small ? 5 : 9), y - v * k, px, {al: 'right', halo: 0, c, w: 600}); } }
    curve(g, u => [X(u), y - 311 * k * sin(TAU * 2 * u)], 0, 1, VC, small ? 2.8 : 5, 140); if (ui.ans) for (let i = 0; i < 4; i++) { const s = i % 2 ? -1 : 1, a = Math.asin(250 / 311), c = i / 4, p = Array.from({length: 21}, (_, j) => { const q = mix(a, PI - a, j / 20); return [X(c + q / TAU / 2), y - s * 311 * k * sin(q)]; }); pen.area(g, p, 'rgba(210,69,58,.55)'); }
    pen.text(g, small ? '콘센트의 전압 (V)' : '콘센트의 순간 전압 (V)', P.x + (small ? 8 : 16), P.y + (small ? 11 : 20), px, {al: 'left', halo: 3, c: VC, w: 600}); pen.text(g, '0', X(0) - (small ? 5 : 9), y, px, {al: 'right', halo: 0, c: C.soft}); pen.chip(g, ui.ans ? '최댓값 311 V' : '최댓값 ? V', X(.375), y - (ui.ans ? 325 : 311) * k, px, {c: VC, W: P.x + P.w});
    if (B.w < 0) return;
  };
  const span4 = {R: [20, 60], f: [40, 120]};
  const solveF = D => (D + sqrt(D * D + 4 * M.L / M.C)) / (2 * TAU * M.L);
  const all = {
    k: '합치기', nick: '방해 합치기', s: {f: 100, R: 30}, b: {f: 100, R: 30}, act: 'f', cols: '1fr 1fr 1.05fr 1fr',
    n: {
      f: {i: 1, at: [0, 0], n: '전원의 진동수', u: 'Hz', min: 40, max: 120, step: 1, x0: 40, c: FQ},
      R: {i: 1, at: [0, 1], n: '저항', u: 'Ω', min: 20, max: 60, step: 5, x0: 0, c: RC},
      D: {at: [1, 0], n: '코일 − 축전기', u: 'Ω', c: LC, t: LT, f: Dn, lo: () => -40, hi: () => 62, tag: () => '', e: s => `${tint(LT, num(M.XL(s.f)))} − ${tint(CC, num(M.XC(s.f)))}`},
      Z: {at: [2, 0], n: '전체 방해', u: 'Ω', c: ZC, f: Zn, lo: () => 0, e: s => `√(${tint(RC, num(s.R) + '²')} + ${tint(LT, num(abs(Dn(s))) + '²')})`},
      I: {at: [3, 0], n: '전류의 최댓값', u: 'A', d: 1, c: IC, f: In, lo: () => 0, e: s => `100 V ÷ ${tint(ZC, num(Zn(s)) + ' Ω')}`},
      p: {at: [3, 1], n: s => (abs(Ph(s)) < 1.5 ? '어긋난 각' : Dn(s) < 0 ? '전류가 앞선 각' : '전류가 늦은 각'), u: '°', c: TC, f: s => abs(Ph(s)), lo: () => 0, hi: () => 90, tag: () => '', e: s => `높이 ${num(abs(Dn(s)))}, 밑변 ${tint(RC, num(s.R))}`},
    },
    l: [['f', 'D', '빠를수록 코일이 커요'], ['D', 'Z'], ['R', 'Z', '직각으로 더해요'], ['Z', 'I'], ['Z', 'p']],
    steps: [
      {
        k: '예상', h: '60 V, 125 V, 45 V가 걸렸어요<br>전원은 몇 V일까요?', p: '저항, 코일, 축전기를 한 줄로 잇고 100 Hz 교류를 걸었어요. 저마다 걸린 전압의 최댓값을 쟀어요.',
        s: {f: 100, R: 30}, show: [], fix: 1, ui: {board: 1}, ask: ['230 V', '100 V', '125 V'],
        a: {h: '전원은 100 V뿐이에요<br>저마다 때가 달라요', show: [], ui: {board: 1, ans: 1}, p: ['셋을 그냥 더한 값이에요. 그런데 셋은 같은 순간에 최댓값이 되지 않아요.', '맞아요. 셋이 최댓값이 되는 때가 달라서 그냥 더할 수 없어요.', '가장 큰 것만 남지는 않아요. 셋이 최댓값이 되는 때가 달라서 서로 지우기도 해요.']},
        go: '때가 다르다고요?',
      },
      {
        k: '박자', h: '꼭대기에 닿는 때가<br>셋 모두 달라요', p: '한 줄로 이으면 전류는 어디서나 같아요. 그 전류보다 코일의 전압은 4분의 1박자 먼저, 축전기의 전압은 4분의 1박자 늦게 꼭대기에 닿아요. 순간마다 더하면 전원의 전압이 돼요.',
        s: {f: 100, R: 30}, show: [], lit: [], fix: 1, ui: {waves: 1},
      },
      {
        k: '화살표', h: '돌아가는 화살표의 높이가<br>순간의 전압이에요', p: '최댓값만큼 긴 화살표를 돌려요. 4분의 1박자 차이는 직각으로 벌어진 화살표가 돼요. 그래서 코일과 축전기의 화살표는 늘 정반대를 가리켜요.',
        s: {f: 100, R: 30}, show: [], lit: [], fix: 1, ui: {arrows: 1},
      },
      {
        k: '잇기', h: '화살표를 이으면<br>100 V가 나와요', p: '옆으로 60, 위로 125, 다시 아래로 45를 가면 높이가 80이에요. 밑변 60, 높이 80인 직각삼각형의 빗변이 100이에요. 보라색 각 53°만큼 전류가 전압보다 늦어요.',
        s: {f: 100, R: 30}, show: ['p'], lit: ['p'], fix: 1, ui: {chain: 1},
      },
      {
        k: '임피던스', h: '전류로 나누면<br>방해의 삼각형이 돼요', p: '전류는 셋 모두 2.0 A예요. 전압을 2로 나누면 저항 30 Ω, 코일과 축전기의 차 40 Ω, 빗변 50 Ω이에요. 회로 전체가 교류를 방해하는 정도를 <b>임피던스</b>라고 해요.',
        s: {f: 100, R: 30}, show: ['D', 'Z', 'I', 'p'], lit: ['R', 'D', 'Z', 'I'], fix: 1, ui: {div: 1},
      },
      {
        k: '공진', h: '둘의 방해가 같으면<br>저항만 남아요', p: '60 Hz에서는 코일과 축전기가 약 38 Ω으로 같아서 서로 지워요. 전체 방해가 저항 30 Ω뿐이라 전류가 3.3 A로 가장 세요. 전압과 전류의 꼭대기도 이때 겹쳐요.',
        s: {f: 60, R: 30}, b: {f: 100, R: 30}, show: ['D', 'Z', 'I', 'p'], lit: ['f', 'D', 'Z', 'I'], fix: 1, ui: {three: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `전체 방해는 ${num(Zn(s))} Ω,<br>전류는 ${num(In(s), 1)} A예요`, p: '삼각형의 손잡이를 위아래로 끌면 진동수가, 옆으로 끌면 저항이 바뀌어요. 코일과 축전기의 차를 X라고 하면 <b>Z = √(R² + X²)</b>이에요.',
        s: {f: 80, R: 40}, b: {f: 100, R: 30}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전체 방해는<br>몇 Ω일까요?', p: '89 Hz에서 저항이 40 Ω, 코일이 56 Ω, 축전기가 26 Ω이에요.',
            s: {f: 89, R: 40}, b: {f: 89, R: 40}, show: ['D'], fix: 1, ui: {calc: 1}, after: {ans: 1}, ask: ['50 Ω', '70 Ω', '122 Ω'], ok: 0,
            yes: '맞았어요. 50 Ω이에요', yp: '코일과 축전기는 서로 지워서 56 − 26 = 30 Ω이 남아요. √(40² + 30²) = 50 Ω이에요. 100 V를 걸면 전류의 최댓값은 2.0 A예요.',
            why: ['', '30 Ω이 남는 것까지는 맞아요. 저항 40 Ω과는 직각으로 더해야 해요.', '셋을 모두 그냥 더했어요. 코일과 축전기는 화살표가 정반대예요.'],
          },
          {
            h: '220 V 콘센트에 쓸<br>축전기를 골라 보세요', p: '축전기마다 견디는 전압이 적혀 있어요. 콘센트에 이어도 되는 것 가운데 가장 작은 것은 어느 것일까요?',
            s: {f: 60, R: 30}, b: {f: 60, R: 30}, show: [], keep: 1, lit: [], fix: 1, ui: {outlet: 1}, after: {ans: 1}, ask: ['250 V까지', '400 V까지', '630 V까지'], ok: 1,
            yes: '맞았어요. 400 V까지예요', yp: '220 V는 열을 내는 힘이 같은 직류의 전압, 곧 실효값이에요. 순간의 최댓값은 220 × √2 = 311 V라서 250 V까지 견디는 축전기는 1초에 120번 견디는 전압을 넘어요.',
            why: ['220 V보다 크지만 순간 전압은 더 높이 올라가요. 최댓값을 구해 보세요.', '', '견디기는 해요. 최댓값 311 V보다 큰 것 가운데 더 작은 것이 있어요.'],
          },
          {
            h: '전압과 전류의 꼭대기를<br>겹쳐 보세요', p: '100 Hz에서는 전류가 53° 늦어요. 코일은 0.1 H, 축전기는 70 μF이에요. 진동수를 정하고 전류를 흘려 보세요.',
            s: {f: 100, R: 30}, b: {f: 100, R: 30}, show: [], fix: ['R'], ui: {phase: 1, hide: 1}, btn: '전류 흘리기', throw: m => { m.ui.hide = 0; return 1.8; }, after: {hide: 0},
            ok: m => abs(m.s.f - M.f0()) < 1.5, yes: ({s}) => `맞았어요. ${num(s.f)} Hz에서 겹쳐요`, yp: '코일과 축전기의 방해가 같아지는 진동수예요. 1/(2π√(LC)) = 60 Hz지요. 이때 전체 방해가 가장 작아서 전류도 3.3 A로 가장 세요.',
            no: m => { m.ui.hide = 1; const p = Ph(m.s); return `전류가 ${num(abs(p))}° ${p > 0 ? '늦어요. 코일의 방해가 더 커요.' : '앞서요. 축전기의 방해가 더 커요.'}`; },
          },
        ],
      },
    ],
    enter(m) { m.mem.a = 0; },
    tick(m, e) { m.mem.a = (m.mem.a || 0) + TAU * (m.ui.board || m.ui.waves || m.ui.arrows ? .2 : m.s.f / SLOW) * e; },
    face(m) { const {small} = m, P = split(m, small ? .52 : .52)[0], k = min((P.h - (small ? 44 : 84)) / 108, (P.w * .6) / 60), ox = P.x + P.w * (small ? .12 : .13), oy = P.y + (small ? 24 : 44) + 75.4 * k; return {P, k, ox, oy, off: small ? 10 : 20}; },
    knobs(m) { if (!m.ui.k) return []; const {k, ox, oy, off} = all.face(m), {s} = m, D = Dn(s), z = m.small ? 1 : 1.5; return [{id: 'R', x: ox + s.R * k, y: oy + (D >= 0 ? 20 : -20) * z, r: 30}, {id: 'f', x: ox + s.R * k + off + 24 * z, y: oy - D * k, r: 32}]; },
    pull(m, id, x, y) { const {k, ox, oy} = all.face(m); if (id === 'R') m.set({R: clamp(round((x - ox) / k / 5) * 5, ...span4.R)}, 'R'); else m.set({f: clamp(round(solveF((oy - y) / k)), ...span4.f)}, 'f'); },
    draw(g, w, h, m) {
      const {s, ui, small} = m, a = still ? .9 : m.mem.a || 0, px = small ? 13 : 16;
      plain(g, w, h, m);
      if (ui.board) return board(g, m, a);
      if (ui.waves) return waves(g, m, a);
      if (ui.arrows) return spinners(g, m, a);
      if (ui.chain) return chain(g, m);
      if (ui.div) return divide(g, m);
      if (ui.three) return three(g, m);
      if (ui.outlet) return outlet(g, m);
      if (ui.calc) { const B = room(m), k = min((B.h - (small ? 60 : 120)) / 58, B.w * .5 / 40), ox = B.x + B.w * .27, oy = B.y + B.h - (small ? 26 : 50), x = ox + 40 * k, off = small ? 9 : 20; card(g, B.x, B.y, B.w, B.h); tri(g, m, ox, oy, k, 40, 30, ['저항 40 Ω', '', ui.ans ? '50 Ω' : '? Ω'], {q: !ui.ans}); pen.arrow(g, x, oy, x, oy - 56 * k, LC, small ? 4 : 7); pen.arrow(g, x + off, oy - 56 * k, x + off, oy - 30 * k, CC, small ? 4 : 7); pen.text(g, '코일 56 Ω', x + (small ? 8 : 14), oy - 13 * k, small ? 14 : 19, {al: 'left', halo: 3, c: LT, w: 600}); pen.text(g, '축전기 26 Ω', x + off + (small ? 8 : 14), oy - 43 * k, small ? 14 : 19, {al: 'left', halo: 3, c: CC, w: 600}); return; }
      const lag = Ph(s) / 360 * 1000 / s.f;
      if (ui.phase) { const B = room(m); graph(g, m, B, {f: s.f, I: In(s), lag, a: ui.hide ? null : a, mark: !ui.hide, i: ui.hide ? 0 : 1, TM: 30}); return; }
      /* 바꿔 보기: 방해의 삼각형과 전압·전류 */
      const {P, k, ox, oy, off} = all.face(m), G = split(m, .52)[1], D = Dn(s), x = ox + s.R * k, yL = oy - M.XL(s.f) * k; card(g, P.x, P.y, P.w, P.h);
      if (m.b.R !== s.R || m.b.f !== s.f) { const bx = ox + m.b.R * k, by = oy - Dn(m.b) * k; pen.line(g, [[ox, oy], [bx, oy], [bx, by], [ox, oy]], '#b4bcc6', small ? 1.4 : 2.2, [5, 4]); }
      if (abs(D * k) > 2) pen.area(g, [[ox, oy], [x, oy], [x, oy - D * k]], 'rgba(160,58,148,.08)'); pen.arrow(g, x, oy, x, yL, LC, small ? 3.6 : 6.5); pen.arrow(g, x + off, yL, x + off, oy - D * k, CC, small ? 3.6 : 6.5); pen.line(g, [[x, oy - D * k], [x + off + (small ? 14 : 22), oy - D * k]], '#9aa4ae', 1.4, [3, 3]); pen.line(g, [[ox, oy], [x, oy]], RC, small ? 4 : 7); pen.line(g, [[ox, oy], [x, oy - D * k]], ZC, small ? 4.6 : 8); pen.dot(g, ox, oy, small ? 3 : 5, ZC);
      pen.text(g, `전체 ${num(Zn(s))} Ω`, P.x + (small ? 8 : 16), P.y + (small ? 11 : 20), px, {al: 'left', halo: 3, c: ZC, w: 600}); if (!small) { pen.text(g, `코일 ${num(M.XL(s.f))}`, x + off + 14, yL + 4, 15, {al: 'left', halo: 3, c: LT, w: 600}); } else pen.text(g, `코일 ${num(M.XL(s.f))}`, P.x + P.w - 8, P.y + 11, px, {al: 'right', halo: 3, c: LT, w: 600}); pen.text(g, `축전기 ${num(M.XC(s.f))}`, P.x + P.w - (small ? 8 : 16), P.y + P.h - (small ? 11 : 20), px, {al: 'right', halo: 3, c: CC, w: 600}); pen.text(g, `저항 ${num(s.R)}`, P.x + (small ? 8 : 16), P.y + P.h - (small ? 11 : 20), px, {al: 'left', halo: 3, c: RC, w: 600});
      graph(g, m, G, {f: s.f, I: In(s), lag, a, mark: 1, TM: small ? 20 : 30});
      for (const q of all.knobs(m)) pen.knob(g, q.x, q.y, q.id === 'R' ? RC : FQ, q.id === 'R' ? 'x' : 'y', m.hot === q.id || m.hold === q.id, small ? 11 : 14);
    },
  };
  Flow.add('G2-15', {parts: [lone, all]});
})();
