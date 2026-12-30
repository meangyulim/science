/* G2-14 LC 회로의 전기 진동: 축전기와 코일 사이를 오가는 전하(진동), 라디오 속 회로와 그네(잦아들기). 계산은 G2-14-model.js
   윗판이 +이면 전류는 코일을 위에서 아래로 지난다. 앞쪽 도선에서 전류가 오른쪽으로 흐르니 코일 속 자기장은 위를 향한다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G2_14;
  const {min, max, abs, round, floor, ceil, sqrt, PI, sin, cos, exp, hypot, atan2} = Math, TAU = 2 * PI;
  const LC = C.orange, LT = C.orangeT, CC = C.green, TC = '#4d6275', FQ = C.plum, QC = '#c8402f', IC = C.blue, RC = '#7b5a2e', HEAT = '#d2453a', POS = '#dd5644', NEG = '#2f6fc4', WIRE = '#6b7884', GREY = '#8b97a2';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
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
  /* 축전기와 코일의 한 바퀴. B 그릴 네모. o: q, i 의 몫, open 스위치, L, C 이름표, core, pw 극판 너비의 몫, R 저항(열) */
  const tank = (g, m, B, o) => {
    const {small} = m, mini = o.mini, lw = mini ? (small ? 2.2 : 3.6) : small ? 2.8 : 5, xc = B.x + B.w * (o.xc ?? .24), xl = B.x + B.w * (o.xl ?? .72), yT = B.y + B.h * (o.top ?? .16), yB = B.y + B.h * (o.bot ?? .9), ym = (yT + yB) / 2 + (o.core != null ? B.h * .04 : 0), pw = B.w * (mini ? .3 : .34) * (o.pw ?? 1), gap = min(B.h * .24, B.w * .22), cw = B.w * (mini ? .13 : .15), ch = B.h * (mini ? .4 : .42), {q, i} = o;
    const A = [[xc, ym - gap / 2], [xc, yT], [xl, yT], [xl, ym - ch / 2]], Z = [[xl, ym + ch / 2], [xl, yB], [xc, yB], [xc, ym + gap / 2]];
    if (o.core != null) { const X = xl + cw * .5 + B.w * .07; A.splice(2, 2, [X, yT], [X, ym - ch * .47], [xl + cw * .4, ym - ch * .47]); }
    for (const p of [A, Z]) pen.line(g, p, WIRE, lw);
    const d = -q * B.w * .16;
    if (!o.open) for (const p of [A, Z]) run(g, p, d, mini ? (small ? 1.9 : 3.2) : small ? 2.5 : 4.3, mini ? (small ? 14 : 25) : small ? 18 : 33, IC);
    if (o.sw !== 0) { const sx = mix(xc, xl, .42), sl = small ? 17 : 36, a = o.open ? -.6 : 0; pen.line(g, [[sx - sl / 2, yT], [sx + sl / 2, yT]], '#eee9f8', small ? 6 : 10); pen.line(g, [[sx - sl / 2, yT], [sx - sl / 2 + sl * cos(a), yT + sl * sin(a)]], '#c8402f', small ? 3 : 5.4); for (const z of [-1, 1]) pen.dot(g, sx + z * sl / 2, yT, small ? 3 : 5, C.ink); }
    if (o.R) resistor(g, mix(xc, xl, .5), yB, B.w * (small ? .2 : .19), small ? 12 : 24, o.hot || 0);
    coil(g, xl, ym, cw, ch, i, mini ? 6 : 8, {core: o.core, field: o.field}); plates(g, xc, ym, pw, gap, q, o.n || (small ? 5 : 6), small || mini);
    if (o.arrow !== 0 && abs(i) > .08) { const l = B.w * .13 * abs(i), s = i > 0 ? 1 : -1, x = mix(xc, xl, o.R ? .5 : .46), y = yT + (small ? 12 : 24); pen.arrow(g, x - s * l / 2, y, x + s * l / 2, y, IC, mini ? (small ? 2.6 : 4.5) : small ? 3.4 : 6.5); }
    return {xc, xl, yT, yB, ym, pw, gap, cw, ch};
  };
  const slow = (g, m, t, x, y, al = 'center') => pen.text(g, t, x, y, m.small ? 13 : 14, {al, halo: 3, c: C.soft, w: 400});

  /* ══ 1. 진동 ══ */
  const Tm = s => M.period(s.L, s.C), Fq = s => M.freq(s.L, s.C), Q0 = s => M.q0(s.C), I0 = s => M.i0(s.L, s.C);
  const quarters = (g, m) => {
    const {small} = m, B = room(m), gx = small ? 6 : 16, gy = small ? 6 : 14, cw = (B.w - gx) / 2, ch = (B.h - gy) / 2, on = still ? 1 : floor((m.t % 8.8) / 2.2), px = small ? 13 : 16;
    [[1, 0, '가득 찼어요', '전류 0'], [0, 1, '비었어요', '전류 최대'], [-1, 0, '거꾸로 찼어요', '전류 0'], [0, -1, '비었어요', '거꾸로 최대']].forEach(([q, i, t, u], n) => {
      const c = [0, 1, 1, 0][n], r = [0, 0, 1, 1][n], x = B.x + c * (cw + gx), y = B.y + r * (ch + gy), me = n === on;
      card(g, x, y, cw, ch); if (me) edge(g, x + 1.5, y + 1.5, cw - 3, ch - 3, 11, FQ, small ? 2.2 : 3.4);
      tank(g, m, {x: x + cw * (small ? .02 : .03), y: y + ch * .08, w: cw * (small ? .6 : .64), h: ch * .86}, {q, i, mini: 1, sw: 0, arrow: 0, n: 4, xc: .25, xl: .76});
      const X = x + cw * (small ? .63 : .7);
      pen.dot(g, X + (small ? 9 : 14), y + ch * .24, small ? 9 : 14, me ? FQ : '#cfc7e0'); pen.text(g, `${n + 1}`, X + (small ? 9 : 14), y + ch * .24 + .5, small ? 13 : 17, {halo: 0, c: '#fff', w: 600});
      pen.text(g, small ? t.replace('어요', '음').replace('찼음', '참').replace('비었음', '빔') : t, X, y + ch * .52, px, {al: 'left', halo: 0, w: 600, c: QC}); pen.text(g, u, X, y + ch * .72, px, {al: 'left', halo: 0, w: 600, c: IC});
    });
    const mx = B.x + B.w / 2, my = B.y + B.h / 2, u = small ? 9 : 17, wd = small ? 3.4 : 6, ex = mx + cw * .26 + gx / 2, wx = mx - cw * .26 - gx / 2, ny = my - ch * .3 - gy / 2, sy = my + ch * .3 + gy / 2;
    for (const [x, y, a, b] of [[mx, ny, 1, 0], [ex, my, 0, 1], [mx, sy, -1, 0], [wx, my, 0, -1]]) { pen.dot(g, x, y, u * 1.25, '#fff'); pen.arrow(g, x - a * u, y - b * u, x + a * u, y + b * u, FQ, wd); }
  };
  const cart = (g, m, a) => {
    const {small} = m, [L, P] = split(m, small ? .56 : .6), q = cos(a), v = -sin(a), px = small ? 13 : 16;
    /* 위: 용수철 수레 */
    const y = L.y + L.h * .36, z = small ? 1 : 2, x0 = L.x + (small ? 4 : 10), cx = L.x + L.w * .56 + q * L.w * .2, D = L.w * .2, hh = L.h * .16;
    card(g, L.x, L.y, L.w, L.h * .47);
    pen.box(g, x0, y - hh * 1.9, 7 * z, hh * 1.9, 2, '#8d99a6'); pen.box(g, x0, y, L.w - 20 * z / 2 - 4, 4 * z, 2, '#c4ced8');
    const n = 9, xa = x0 + 7 * z, xb = cx - D / 2, dy = hh * .34, yy = y - hh * .72; pen.line(g, [[xa, yy], ...Array.from({length: n * 2}, (_, i) => [mix(xa + 5, xb - 5, (i + .5) / (n * 2)), yy + (i % 2 ? dy : -dy)]), [xb, yy]], '#6c7a88', 2.1 * z * .7 + .6);
    pen.line(g, [[L.x + L.w * .56, y - hh * 1.75], [L.x + L.w * .56, y]], 'rgba(120,130,150,.5)', 1.4, [4, 4]);
    pen.box(g, cx - D / 2, y - hh * 1.28, D, hh, 4 * z, LC); pen.box(g, cx - D * .38, y - hh * 1.5, D * .76, hh * .3, 2, '#f1ad75'); for (const s of [-1, 1]) { pen.dot(g, cx + s * D * .3, y - hh * .18, hh * .2, '#2b3640'); pen.dot(g, cx + s * D * .3, y - hh * .18, hh * .08, '#dbe3ea'); }
    if (abs(v) > .08) pen.arrow(g, cx - v * L.w * .02, y - hh * 1.78, cx + v * L.w * .15, y - hh * 1.78, IC, small ? 3.4 : 6);
    if (abs(q) > .08) pen.line(g, [[L.x + L.w * .56, y + 7 * z], [cx, y + 7 * z]], QC, small ? 3 : 5);
    /* 아래: 회로 */
    card(g, L.x, L.y + L.h * .53, L.w, L.h * .47);
    tank(g, m, {x: L.x + L.w * .06, y: L.y + L.h * .54, w: L.w * .86, h: L.h * .44}, {q, i: sin(a), mini: 1, sw: 0, n: 5, xc: .24, xl: .76, top: .12, bot: .92, arrow: 1});
    /* 짝 */
    card(g, P.x, P.y, P.w, P.h);
    const R = [['늘어난 길이', '전하', QC], ['속도', '전류', IC], ['질량', '코일 L', LT], ['용수철의 세기', '1 ÷ C', CC]], rh = P.h / 4;
    R.forEach(([t, u, c], i) => {
      const Y = P.y + rh * (i + .5), x = P.x + P.w / 2; if (i) pen.line(g, [[P.x + 10, Y - rh / 2], [P.x + P.w - 10, Y - rh / 2]], '#ebe8f4', 1.2);
      pen.text(g, small && i === 3 ? '용수철 세기' : t, x, Y - rh * .2, px, {halo: 0, c: C.soft}); pen.text(g, u, x, Y + rh * .2, small ? 15 : 21, {halo: 0, c, w: 600});
    });
  };
  /* 전하 그래프의 기울기가 전류 */
  const slope = (g, m, a) => {
    const {small, w} = m, B = room(m), px = small ? 13 : 16, l = small ? 14 : 30, X = u => B.x + l + (B.w - l * 1.7) * u / (TAU * 1.25), hh = B.h * .45, H = hh * (small ? .3 : .32), y1 = B.y + hh * .58, y2 = B.y + B.h * .52 + hh * .58, u = still ? PI / 2 : (m.t * .62) % (TAU * 1.25), q = cos(u), s = -sin(u);
    for (const y of [B.y, B.y + B.h * .52]) card(g, B.x, y, B.w, B.h * .48);
    for (const y of [y1, y2]) pen.line(g, [[X(0), y], [X(TAU * 1.25), y]], '#c3bcd2', 1.4);
    pen.line(g, [[X(u), y1 - H * 1.2], [X(u), y2 + H * 1.25]], 'rgba(100,110,125,.45)', 1.6, [5, 4]);
    curve(g, v => [X(v), y1 - H * cos(v)], 0, TAU * 1.25, 'rgba(200,64,47,.3)', small ? 2 : 3.2, 90); curve(g, v => [X(v), y1 - H * cos(v)], 0, u, QC, small ? 3 : 5, 70);
    curve(g, v => [X(v), y2 + H * sin(v)], 0, TAU * 1.25, 'rgba(35,96,196,.25)', small ? 2 : 3.2, 90); curve(g, v => [X(v), y2 + H * sin(v)], 0, u, IC, small ? 3 : 5, 70);
    const k = (X(1) - X(0)) || 1, d = (small ? 34 : 74) / hypot(k, H * s) ; pen.line(g, [[X(u) - d * k, y1 - H * q + d * H * s], [X(u) + d * k, y1 - H * q - d * H * s]], FQ, small ? 2.6 : 4.4);
    pen.dot(g, X(u), y1 - H * q, small ? 4.4 : 7.5, FQ); pen.dot(g, X(u), y2 - H * s, small ? 4.4 : 7.5, IC);
    pen.text(g, small ? '윗판의 전하' : '윗판의 전하', B.x + (small ? 8 : 16), B.y + (small ? 11 : 20), px, {al: 'left', halo: 0, c: QC, w: 600}); pen.text(g, '전하의 기울기 = 전류', B.x + (small ? 8 : 16), B.y + B.h * .52 + (small ? 11 : 20), px, {al: 'left', halo: 0, c: IC, w: 600});
    const say = abs(q) < .3 ? '전하 0, 가장 가파르다' : abs(q) > .92 ? '기울기 0, 전류 0' : ''; if (say) pen.text(g, say, B.x + B.w - (small ? 8 : 18), B.y + (small ? 11 : 20), px, {al: 'right', halo: 0, c: FQ, w: 600});
    if (w < 0) return a;
  };
  /* 두 에너지가 오간다 */
  const energy = (g, m, P, a) => {
    const {small} = m, px = small ? 13 : 16, l = small ? 30 : 58, b = small ? 34 : 56, t = small ? 30 : 46, u = (a / TAU) % 1, X = v => P.x + l + (P.w - l - (small ? 10 : 24)) * v, Y = e => P.y + P.h - b - (P.h - t - b) * e;
    card(g, P.x, P.y, P.w, P.h);
    const p = Array.from({length: 61}, (_, i) => [X(i / 60), Y(cos(i / 60 * TAU) ** 2)]);
    pen.area(g, [[X(0), Y(0)], ...p, [X(1), Y(0)]], 'rgba(31,127,76,.4)'); pen.area(g, [[X(0), Y(1)], ...p, [X(1), Y(1)]], 'rgba(217,100,12,.32)'); pen.line(g, p, '#fff', 2);
    pen.line(g, [[X(0), Y(1)], [X(1), Y(1)]], FQ, small ? 2.4 : 3.6); pen.line(g, [[X(0), Y(1.03)], [X(0), Y(0)], [X(1), Y(0)]], '#8b97a2', 1.8);
    pen.text(g, small ? '에너지 (μJ)' : '에너지 (μJ)', P.x + (small ? 7 : 16), P.y + (small ? 11 : 20), px, {al: 'left', halo: 0, c: FQ, w: 600}); pen.text(g, '50', X(0) - (small ? 5 : 9), Y(1), px, {al: 'right', halo: 0, c: FQ, w: 600}); pen.text(g, '0', X(0) - (small ? 5 : 9), Y(0), px, {al: 'right', halo: 0, c: C.soft});
    pen.text(g, '전기장', X(.5), Y(.2), px, {halo: 3, c: '#165c37', w: 600}); pen.text(g, '자기장', X(.25), Y(.72), px, {halo: 3, c: LT, w: 600}); pen.text(g, '자기장', X(.75), Y(.72), px, {halo: 3, c: LT, w: 600});
    pen.line(g, [[X(u), Y(0)], [X(u), Y(cos(a) ** 2)]], CC, small ? 4 : 7); pen.line(g, [[X(u), Y(1)], [X(u), Y(cos(a) ** 2)]], LC, small ? 4 : 7);
    pen.text(g, '한 번 오가는 동안', X(.5), P.y + P.h - (small ? 15 : 26), px, {halo: 0, c: TC, w: 600});
  };
  /* 전하의 시간 그래프 한 줄. A 진폭의 몫, T 주기(ms), t 지금(ms), TM 가로 끝 */
  const strip = (g, m, P, o) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 10 : 20, X = t => P.x + l + (P.w - l * 1.8) * t / o.TM, y = P.y + P.h * (o.mid ?? .54), H = P.h * (o.amp ?? .3), f = (t, T, A) => [X(t), y - H * A * cos(TAU * t / T)];
    card(g, P.x, P.y, P.w, P.h); pen.line(g, [[X(0), y], [X(o.TM), y]], '#c3bcd2', 1.4);
    if (o.ghost) curve(g, t => f(t, o.ghost, 1), 0, o.TM, '#b4bcc6', small ? 1.8 : 2.8, 160, [6, 5]);
    if (!o.mute) curve(g, t => f(t, o.T, o.A ?? 1), 0, o.TM, 'rgba(200,64,47,.22)', small ? 2 : 3, 160);
    if (o.t > 0) { curve(g, t => f(t, o.T, o.A ?? 1), 0, o.t, o.c || QC, small ? 2.8 : 4.6, 140); pen.dot(g, ...f(o.t, o.T, o.A ?? 1), small ? 4.4 : 7, o.c || QC); }
    if (o.span !== 0 && o.T <= o.TM) { const yy = P.y + P.h - (small ? 9 : 18); pen.span(g, X(0), yy, X(o.T), yy, TC, small ? 1.8 : 2.6, small ? 3 : 5); pen.text(g, `${num(o.T, 2)} ms`, X(o.T) + (small ? 6 : 12), yy, px, {al: 'left', halo: 3, c: TC, w: 600}); }
    if (o.name) pen.text(g, o.name, P.x + (small ? 8 : 16), P.y + (small ? 11 : 20), px, {al: 'left', halo: 3, c: o.nc || C.ink, w: 600});
  };
  const race = (g, m) => {
    const {small, ui} = m, B = room(m), gy = small ? 6 : 16, rh = (B.h - gy) / 2, t = still ? 1.9 : min(2.6, max(0, m.t % 9.4 - .5) * (1000 / 3000)), amp = ui.race === 2, hid = ui.race === 2 && !ui.ans;
    (amp ? [[10, 1, .5, '10 V로 충전', C.ink], [10, 1, 1, '20 V로 충전', FQ]] : [[10, 1, 1, '10 mH', LT], [40, 1, 1, '40 mH', LT]]).forEach(([L, Cp, A, nm, nc], i) => {
      const T = M.period(L, Cp), a = hid ? 0 : TAU * t / T, y = B.y + i * (rh + gy), cw = B.w * (small ? .36 : .34);
      tank(g, m, {x: B.x - (small ? 2 : 0), y: y + rh * .04, w: cw, h: rh * .94}, {q: cos(a) * A, i: sin(a) * A, mini: 1, sw: 0, arrow: 0, n: amp ? 6 : 4, open: hid, core: null, xc: .26, xl: .74});
      strip(g, m, {x: B.x + cw + (small ? 4 : 18), y, w: B.w - cw - (small ? 4 : 18), h: rh}, {T, t: hid ? 0 : t, TM: 2.6, A, name: nm, nc, amp: .27, span: hid && i ? 0 : 1, mute: hid && i});
      if (hid && i) pen.text(g, '?', B.x + cw + (B.w - cw) * .55, y + rh * .54, small ? 26 : 44, {halo: 0, c: FQ, w: 600});
    });
  };
  /* 해변의 금속 탐지기 */
  const beach = (g, w, h, m) => {
    const {A, small, ui, fs} = m, B = room(m), z = small ? .5 : 1, ys = B.y + B.h * .66, cx = B.x + B.w * (small ? .34 : .36), near = ui.ans ? 1 : 0, sway = still ? .5 : (sin(m.t * 1.1) + 1) / 2, hx = cx + mix(30, 168, near ? mix(.55, 1, sway) : mix(-.1, .42, sway)) * z, ty = ys + 62 * z, tx = cx + 158 * z, d = near ? exp(-(((hx - tx) / (62 * z)) ** 2)) : 0;
    pen.fade(g, 0, 0, w, ys, '#cfe5f4', '#f4f2ea'); pen.fade(g, 0, ys - 46 * z, w, 46 * z, '#5fa9cb', '#9ccfe0'); for (let i = 0; i < 8; i++) pen.line(g, [[A.x0 + (w - A.x0) * (i * .13), ys - (12 + i * 17 % 26) * z], [A.x0 + (w - A.x0) * (i * .13 + .06), ys - (12 + i * 17 % 26) * z]], 'rgba(255,255,255,.7)', 2 * z);
    pen.fade(g, 0, ys, w, h - ys, '#ecd6a4', '#cfae74'); for (let i = 0; i < 70; i++) pen.dot(g, A.x0 + (w - A.x0) * ((i * 61 % 97) / 97), ys + (h - ys) * ((i * 37 % 89) / 89), 1.3, 'rgba(150,110,60,.35)');
    veil(g, m, h);
    /* 묻힌 쇠 열쇠 */
    g.save(); g.translate(tx, ty); g.rotate(.4); g.globalAlpha = ui.ans ? 1 : .55; g.beginPath(); g.arc(-20 * z, 0, 12 * z, 0, 7); g.strokeStyle = '#5b636c'; g.lineWidth = 6 * z; g.stroke(); pen.line(g, [[-8 * z, 0], [30 * z, 0]], '#5b636c', 6 * z); pen.line(g, [[22 * z, 0], [22 * z, 11 * z]], '#5b636c', 5 * z); pen.line(g, [[29 * z, 0], [29 * z, 9 * z]], '#5b636c', 5 * z); g.restore();
    /* 코일에서 나온 자기장 */
    for (const s of [-1, 1]) for (let j = 1; j < 4; j++) { g.beginPath(); g.ellipse(hx + s * 26 * j * .62 * z, ys + 10 * z, 15 * j * z, 27 * j * z, 0, 0, 7); g.strokeStyle = `rgba(217,100,12,${.5 - j * .1})`; g.lineWidth = 1.8 * z + .4; g.stroke(); }
    /* 사람 */
    const px = cx - 92 * z, L = (a, b, c, wd) => pen.line(g, [[px + a[0] * z, ys + a[1] * z], [px + b[0] * z, ys + b[1] * z]], c, wd * z), hd = [px + 44 * z, ys - 122 * z];
    oval(g, px, ys + 5 * z, 40 * z, 7 * z, 'rgba(110,80,40,.25)'); L([-12, 0], [-4, -80], '#46617e', 21); L([14, 0], [6, -80], '#53708f', 21); L([0, -86], [3, -140], '#e8a13a', 40); L([4, -148], [4, -164], '#e2ae86', 14);
    pen.dot(g, px + 5 * z, ys - 182 * z, 22 * z, '#f1c7a1'); g.beginPath(); g.ellipse(px + 5 * z, ys - 190 * z, 25 * z, 15 * z, 0, PI, 0); g.fillStyle = '#5a8f6c'; g.fill(); pen.box(g, px - 26 * z, ys - 193 * z, 64 * z, 6 * z, 3 * z, '#4b7c5c');
    pen.line(g, [hd, [hx, ys - 8 * z]], '#4a5663', 8 * z); pen.line(g, [[px + 8 * z, ys - 146 * z], [px + 36 * z, ys - 112 * z], [hd[0] + 12 * z, hd[1] + 9 * z]], '#f1c7a1', 11 * z); pen.box(g, hd[0] - 12 * z, hd[1] - 19 * z, 34 * z, 22 * z, 5 * z, '#33404b');
    oval(g, hx, ys - 6 * z, 44 * z, 10 * z, '#33404b'); oval(g, hx, ys - 8 * z, 33 * z, 6 * z, '#e09a66'); oval(g, hx, ys - 8 * z, 24 * z, 3.6 * z, '#33404b');
    /* 진동 */
    const P = {x: B.x + B.w * (small ? .56 : .6), y: B.y, w: B.w * (small ? .44 : .4), h: B.h * (small ? .5 : .46)}, fq = 1 - .28 * d; card(g, P.x, P.y, P.w, P.h);
    pen.text(g, '회로의 진동', P.x + P.w / 2, P.y + (small ? 13 : 24), small ? 13 : 16, {halo: 0, w: 600, c: FQ});
    const X = u => P.x + 10 + (P.w - 20) * u, y = P.y + P.h * .58, H = P.h * .2; if (near) curve(g, u => [X(u), y - H * cos(u * TAU * 5)], 0, 1, '#b4bcc6', small ? 1.6 : 2.6, 160, [5, 4]); curve(g, u => [X(u), y - H * cos(u * TAU * 5 * fq)], 0, 1, QC, small ? 2.4 : 4, 160);
    pen.text(g, !near ? '쇠가 멀리 있을 때' : d > .5 ? '느려졌어요. 삐!' : '쇠를 찾는 중', P.x + P.w / 2, P.y + P.h - (small ? 12 : 22), small ? 13 : 16, {halo: 0, w: 600, c: d > .5 ? HEAT : C.soft});
    if (fs < 0) return;
  };
  /* 목표 소리와 맞추기 */
  const tone = (g, m) => {
    const {small, s, ui} = m, B = room(m), gy = small ? 6 : 16, rh = (B.h - gy) / 2, on = ui.wait === 0, T = Tm(s), t = still ? 9 : m.t;
    [[2, '#8b97a2', '맞출 소리 0.5 kHz', 1], [T, QC, on ? `내 회로 ${num(1 / T, 2)} kHz` : '내 회로', on]].forEach(([per, c, nm, see], i) => {
      const y = B.y + i * (rh + gy), cy = y + rh / 2, z = rh / 190, X0 = B.x + rh * .78; card(g, B.x, y, B.w, rh);
      /* 스피커 */
      const cx = B.x + rh * .4, sh = see ? sin(t * 34 / per) * 2.4 * z : 0; pen.box(g, cx - 50 * z, cy - 72 * z, 100 * z, 144 * z, 12 * z, '#6b4f3a'); pen.dot(g, cx, cy + 16 * z, 40 * z, '#2d3740'); pen.dot(g, cx, cy + 16 * z, 33 * z, '#4c5a67'); pen.dot(g, cx, cy + 16 * z, (15 + sh) * z, '#1f272e'); pen.dot(g, cx, cy - 46 * z, 14 * z, '#2d3740'); pen.dot(g, cx, cy - 46 * z, 6 * z, '#7d8b98');
      const X = u => X0 + (B.x + B.w - X0 - (small ? 10 : 24)) * u, H = rh * .24, yy = cy + rh * .07;
      if (see) curve(g, u => [X(u), yy - H * cos(TAU * (u * 8 / per - (still ? 0 : t * .4 / per * 2)))], 0, i && !still ? min(1, t / 1.1) : 1, c, small ? 2.6 : 4.4, 220); else { pen.line(g, [[X(0), yy], [X(1), yy]], '#c3bcd2', 1.6); pen.text(g, '?', X(.5), yy, small ? 26 : 44, {halo: 0, c: FQ, w: 600}); }
      pen.text(g, nm, X(0), y + (small ? 13 : 26), small ? 13 : 17, {al: 'left', halo: 0, c: i ? FQ : C.soft, w: 600});
    });
  };
  const wave = {
    k: '진동', nick: '오가는 전하', s: {L: 10, C: 1}, b: {L: 10, C: 1}, act: 'L', cols: '1fr 1.15fr 1.2fr',
    n: {
      L: {i: 1, at: [0, 0], n: '코일의 L', u: 'mH', min: 10, max: 50, step: 10, x0: 0, c: LC, t: LT},
      C: {i: 1, at: [0, 1], n: '축전기의 C', u: 'μF', min: 1, max: 5, step: 1, x0: 0, c: CC},
      T: {at: [1, 0], n: '한 번 오가는 시간', u: 'ms', d: 2, fmt: v => num(v, 2), c: TC, f: Tm, lo: () => 0, e: s => `2π × √(${tint(LT, num(s.L) + ' mH')} × ${tint(CC, num(s.C) + ' μF')})`},
      q: {at: [1, 1], n: '처음 모은 전하', u: 'μC', c: QC, f: Q0, lo: () => 0, e: s => `${tint(CC, num(s.C) + ' μF')} × 10 V`},
      f: {at: [2, 0], n: '1초에 오가는 횟수', u: 'kHz', d: 2, fmt: v => num(v, 2), c: FQ, f: Fq, lo: () => 0, e: s => `1 ÷ ${tint(TC, num(Tm(s), 2) + ' ms')}`},
      I: {at: [2, 1], n: '가장 큰 전류', u: 'mA', c: IC, f: I0, lo: () => 0, e: s => `2π × ${tint(QC, num(Q0(s)) + ' μC')} ÷ ${tint(TC, num(Tm(s), 2) + ' ms')}`},
    },
    l: [['L', 'T', '무거운 수레처럼'], ['C', 'T'], ['C', 'q'], ['T', 'f', '길수록 뜸하게'], ['T', 'I'], ['q', 'I']],
    steps: [
      {
        k: '예상', h: '전하가 다 빠져나가면<br>전류도 멈출까요?', p: '10 V로 충전한 축전기에서 전지를 떼고 코일을 이어요. 스위치를 닫으면 윗판의 전하가 코일을 지나 아랫판으로 흘러가요.',
        s: {L: 10, C: 1}, show: [], fix: 1, ui: {go: 0}, ask: ['0이 되면 멈춘다', '반대쪽으로 쌓인다', '전하가 닳아 없어진다'],
        a: {h: '멈추지 않고 반대로 쌓였다가<br>다시 돌아와요', show: [], ui: {go: 1}, enter: m => { m.mem.a = 0; }, p: ['전하가 0이 된 순간에 전류는 오히려 가장 세요. 그래서 그대로 지나쳐요.', '맞아요. 전하가 0이 된 순간에도 전류가 이어져서 아랫판이 +가 될 때까지 쌓여요.', '전하는 닳지 않아요. 한쪽 판에서 다른 쪽 판으로 옮겨 갈 뿐이에요.']},
        go: '왜 지나칠까요?',
      },
      {
        k: '네 순간', h: '비어 버린 순간에도<br>코일이 전류를 이어 가요', p: '코일은 전류가 갑자기 줄지 않게 버텨요. 그래서 축전기가 비어도 전류가 이어져 반대쪽에 쌓여요. 다 쌓이면 전류가 멈추고, 이번에는 거꾸로 흘러요.',
        s: {L: 10, C: 1}, show: ['q', 'I'], lit: ['q', 'I'], fix: 1, ui: {four: 1},
      },
      {
        k: '수레', h: '용수철에 매단 수레와<br>똑같이 움직여요', p: '늘어난 용수철이 수레를 당겨도 가운데에서 멈추지 않지요. 무거운 수레가 계속 가려는 것처럼 코일도 전류를 이어 가요. 전하는 자리, 전류는 속도와 짝이에요.',
        s: {L: 10, C: 1}, show: ['q', 'I'], lit: ['L', 'C'], fix: 1, ui: {cart: 1},
      },
      {
        k: '기울기', h: '전하 그래프의 기울기가<br>전류예요', p: '전하가 가득한 꼭대기에서는 평평해서 전류가 0이에요. 0을 지날 때 가장 가파르니 전류가 가장 세요. 그래서 전류는 전하보다 4분의 1박자 어긋나요.',
        s: {L: 10, C: 1}, show: ['q', 'I'], lit: ['q', 'I'], fix: 1, ui: {slope: 1},
      },
      {
        k: '에너지', h: '전기장과 자기장이<br>에너지를 주고받아요', p: '처음에는 50 μJ이 모두 극판 사이 전기장에 있어요. 전류가 가장 셀 때는 모두 코일의 자기장에 있고요. 저항이 없다면 합은 늘 50 μJ이에요. <b>½CV² = ½LI²</b>',
        s: {L: 10, C: 1}, show: ['q', 'I'], lit: ['q', 'I'], fix: 1, ui: {energy: 1},
      },
      {
        k: '빠르기', h: 'L이 4배면<br>2배 느리게 오가요', p: 'L이 크면 전류가 천천히 변해요. 질량이 4배인 수레가 2배 느리게 흔들리는 것과 같아요. C가 4배여도 마찬가지예요. 옮길 전하가 많아지니까요.',
        s: {L: 40, C: 1}, b: {L: 10, C: 1}, show: ['T', 'q', 'f', 'I'], lit: ['L', 'C', 'T', 'f'], fix: 1, ui: {race: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, b}) => (s.L === b.L && s.C === b.C ? '1초에 약 1590번<br>오가요' : `1초에 약 ${num(round(Fq(s) * 100) * 10)}번<br>오가요`), p: '코일 속 철심을 넣고 빼면 L이, 극판의 너비를 바꾸면 C가 달라져요. 회색은 10 mH와 1 μF일 때예요. <b>f = 1/(2π√(LC))</b>',
        s: {L: 20, C: 2}, b: {L: 10, C: 1}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '10 mH와 4 μF을 이으면<br>한 번 오가는 데 몇 ms일까요?', p: '10 mH와 1 μF이면 0.63 ms였어요. 1 mH는 1000분의 1 H, 1 μF은 100만분의 1 F이에요.',
            s: {L: 10, C: 4}, b: {L: 10, C: 4}, act: 'C', show: ['q'], fix: 1, ui: {still: 1}, after: {still: 0, go: 1, free: 1, strip: 1}, ask: ['0.63 ms', '1.26 ms', '2.51 ms'], ok: 1,
            yes: '맞았어요. 1.26 ms예요', yp: '0.01 H에 100만분의 4 F을 곱하고 근호를 씌우면 0.0002초예요. 여기에 2π를 곱하면 0.00126초, 1.26 ms예요. C가 4배면 시간은 2배지요.',
            why: ['1 μF일 때의 값이에요. 옮길 전하가 4배로 늘었어요.', '', 'C가 4배라고 시간도 4배가 되지는 않아요. 근호가 있어요.'],
          },
          {
            h: '20 V로 충전하면<br>한 번 오가는 시간은요?', p: '코일과 축전기는 그대로 두고 처음 전압만 10 V에서 20 V로 높였어요.',
            s: {L: 10, C: 1}, b: {L: 10, C: 1}, show: [], keep: 1, lit: [], fix: 1, ui: {race: 2}, after: {ans: 1}, then: m => { m.t = 0; }, ask: ['절반이 된다', '그대로다', '2배가 된다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: '옮길 전하가 2배지만 전류도 2배로 세요. 용수철 수레를 크게 당겼다 놓아도 주기가 같은 것과 똑같아요. 식에도 전압은 없어요.',
            why: ['전류가 2배로 센 것은 맞아요. 옮길 전하는 그대로일까요?', '', '옮길 전하가 2배인 것은 맞아요. 전류는 그대로일까요?'],
          },
          {
            h: '코일 가까이에 쇠가 있으면<br>진동은 어떻게 될까요?', p: '금속 탐지기의 둥근 판에는 LC 회로의 코일이 들어 있어요. 쇠는 자기장을 모아서 코일의 L을 키워요.',
            s: {L: 10, C: 1}, b: {L: 10, C: 1}, show: [], keep: 1, lit: [], fix: 1, ui: {beach: 1}, after: {ans: 1}, ask: ['더 빨라진다', '더 느려진다', '바로 멈춘다'], ok: 1,
            yes: '맞았어요. 더 느려져요', yp: 'L이 커지니 √(LC)도 커져서 한 번 오가는 시간이 길어져요. 탐지기는 달라진 진동수를 듣고 땅속의 쇠를 찾아요. 그림의 변화는 크게 나타냈어요.',
            why: ['L이 작아질 때의 이야기예요. 쇠가 가까우면 L은 커져요.', '', '저항이 갑자기 커진 것은 아니에요. L만 달라졌어요.'],
          },
          {
            h: '0.5 kHz로 울리는<br>회로를 만들어 보세요', p: '회로의 진동을 스피커로 들어요. 지금은 10 mH와 5 μF이라 0.71 kHz로 울려요. L과 C를 정하고 울려 보세요.',
            s: {L: 10, C: 5}, b: {L: 10, C: 5}, show: ['q'], ui: {tone: 1, wait: 1}, btn: '울려 보기', throw: m => { m.ui.wait = 0; return 1.7; }, after: {wait: 0},
            ok: m => abs(Fq(m.s) - .5) < .01, yes: ({s}) => `맞았어요. ${num(s.L)} mH와 ${num(s.C)} μF이에요`, yp: '진동수를 0.71 kHz에서 0.5 kHz로, 약 0.7배로 낮추려면 L × C가 2배여야 해요. 10 × 5 = 50이었으니 100을 만드는 20 × 5와 50 × 2가 답이에요.',
            no: m => { m.ui.wait = 1; const v = Fq(m.s); return `${num(v, 2)} kHz로 울렸어요. ${v > .5 ? 'L × C를 더 키워' : 'L × C를 조금 줄여'} 보세요.`; },
          },
        ],
      },
    ],
    enter(m) { m.mem.a = 0; },
    tick(m, e) { const {ui, s, mem} = m, run1 = ui.go || ui.four || ui.cart || ui.energy || ui.free, sl = ui.free ? 3000 : 8000; if (run1 && !ui.still) mem.a = (mem.a || 0) + TAU * Fq(s) * 1000 / sl * e; },
    spot(m) { const B = split(m, m.small ? .5 : .52)[0]; return B; },
    knobs(m) {
      if (!m.ui.k) return [];
      const B = wave.spot(m), T = wave.place(m, B), {s} = m, t = (s.L - 10) / 40;
      return [{id: 'L', x: T.xl, y: T.ym - T.ch * .5 - T.ch * .42 * (1 - t) - T.ch * .1, r: 32}, {id: 'C', x: T.xc - T.pw / 2, y: T.ym, r: 32}];
    },
    place(m, B) { const {s} = m, k = .4 + .15 * (s.C - 1); return {xc: B.x + B.w * .24, xl: B.x + B.w * .72, ym: B.y + B.h * (.16 + .9) / 2 + B.h * .06, ch: B.h * .42, pw: B.w * .34 * k, k}; },
    pull(m, id, x, y) {
      const T = wave.place(m, wave.spot(m));
      if (id === 'L') { const t = 1 - (T.ym - T.ch * .6 - y) / (T.ch * .42); m.set({L: clamp(round((10 + 40 * t) / 10) * 10, 10, 50)}, 'L'); } else m.set({C: clamp(round(((T.xc - x) * 2 / (T.pw / T.k) - .4) / .15 + 1), 1, 5)}, 'C');
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, a = still ? (ui.go || ui.free ? 1.1 : ui.energy ? .7 : .6) : m.mem.a || 0;
      if (ui.beach) return beach(g, w, h, m);
      plain(g, w, h, m);
      if (ui.four) return quarters(g, m);
      if (ui.cart) return cart(g, m, a);
      if (ui.slope) return slope(g, m, a);
      if (ui.race) return race(g, m);
      if (ui.tone) return tone(g, m);
      const B = room(m), two = ui.energy || ui.free, [L, P] = split(m, small ? .5 : .52), idle = ui.still || ui.go === 0 && !two;
      const box = two ? L : {x: B.x + B.w * (small ? .12 : .1), y: B.y, w: B.w * (small ? .72 : .74), h: B.h}, q = idle ? 1 : cos(a), i = idle ? 0 : sin(a);
      const T = tank(g, m, box, {q, i, open: idle, top: ui.k ? .2 : .13, bot: .92, core: ui.k ? (s.L - 10) / 40 : null, pw: ui.k ? .4 + .15 * (s.C - 1) : 1, n: ui.k ? 2 + round(s.C) : 0, sw: ui.k ? 0 : 1, arrow: ui.k ? 0 : 1});
      const px = small ? 13 : 16;
      if (ui.energy) energy(g, m, P, a);
      if (ui.free) {
        const Tn = Tm(s), gh = 0;
        strip(g, m, {x: P.x, y: P.y, w: P.w, h: P.h}, {T: Tn, t: a / TAU * Tn % 5, TM: 5, ghost: ui.strip ? M.period(10, 1) : Tm(m.b), name: '윗판의 전하', nc: QC, amp: .3, mid: .5});
        if (gh) return;
      }
      if (!ui.k) { pen.text(g, two && small ? `${num(s.C)} μF` : `축전기 ${num(s.C)} μF`, T.xc + (small ? 8 : 12), T.ym + T.gap / 2 + (small ? 15 : 28), px, {al: 'left', c: CC, w: 600}); pen.text(g, two && small ? `${num(s.L)} mH` : `코일 ${num(s.L)} mH`, T.xl, T.yB + (small ? 12 : 20), px, {c: LT, w: 600}); }
      if (!idle) slow(g, m, ui.free ? '3000배 느리게' : '8000배 느리게', two ? T.xc + (small ? 0 : 4) : B.x + B.w, two ? T.yB + (small ? 12 : 20) : B.y + (small ? 12 : 8), two ? 'center' : 'right');
      for (const k of wave.knobs(m)) pen.knob(g, k.x, k.y, k.id === 'L' ? LC : CC, k.id === 'L' ? 'y' : 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
      if (fs < 0) return;
    },
  };

  /* ══ 2. 잦아들기 ══ */
  const F0 = s => M.tune(s.C), Ls = s => M.loss(s.R, s.C) * 100, Ht = s => M.halfT(s.R, s.C), Re = s => M.reply(s.R, s.C), CZ = M.capFor(M.CAST);
  /* 잦아드는 물결. n 가로로 그릴 횟수 */
  const fading = (g, m, P, R, o) => {
    const {small} = m, px = small ? 13 : 16, l = small ? 10 : 20, N = o.N, k = sqrt(M.keep(R, 29.2)), X = u => P.x + l + (P.w - l * 1.8) * u / N, y = P.y + P.h * .54, H = P.h * (o.amp || .32), hn = M.halfN(R, 29.2);
    card(g, P.x, P.y, P.w, P.h); pen.line(g, [[X(0), y], [X(N), y]], '#c3bcd2', 1.4);
    if (o.env) for (const s of [1, -1]) curve(g, u => [X(u), y - s * H * k ** u], 0, N, FQ, small ? 1.6 : 2.4, 60, [6, 5]);
    curve(g, u => [X(u), y - H * k ** u * cos(TAU * u)], 0, o.to ?? N, o.c || QC, small ? 2.4 : 4, ceil((o.to ?? N) * 26) || 1);
    if (o.half && hn < N) { pen.line(g, [[X(hn), y - H], [X(hn), y + H]], FQ, small ? 1.6 : 2.4, [4, 4]); pen.dot(g, X(hn), y - H / 2, small ? 4 : 6.5, FQ); pen.chip(g, `약 ${trim(hn, 1)}번에 절반`, X(hn) + (small ? 6 : 12), y - H * .82, px, {al: 'left', c: FQ, W: P.x + P.w}); }
    if (o.name) pen.text(g, o.name, P.x + (small ? 8 : 16), P.y + (small ? 11 : 21), px, {al: 'left', halo: 3, c: o.nc || QC, w: 600});
    return {X, y, H};
  };
  const cycles = (g, m) => {
    const {small} = m, B = room(m), n = small ? 8 : 10, px = small ? 13 : 16, l = small ? 8 : 24, cw = (B.w - l * 2) / n, y1 = B.y + B.h - (small ? 27 : 52), H = B.h - (small ? 62 : 122), on = still ? n : min(n, m.t % 10 / .62), k = .81;
    card(g, B.x, B.y, B.w, B.h); pen.text(g, small ? '남은 에너지와 잃은 몫' : '한 번 오갈 때마다 남은 에너지와 열로 잃은 몫', B.x + (small ? 8 : 18), B.y + (small ? 12 : 24), px, {al: 'left', halo: 0, c: LT, w: 600});
    for (let i = 0; i < n; i++) {
      const E = k ** i, x = B.x + l + cw * i, a = clamp(on - i, 0, 1), bw = cw * .78, w0 = x + cw * .11; if (a <= 0) break;
      g.save(); g.globalAlpha = min(1, a * 3); pen.box(g, w0, y1 - H * E * (i ? 1 : 1), bw, H * E, 3, i ? 'rgba(217,100,12,.75)' : LC);
      if (i) { const p = k ** (i - 1), top = y1 - H * p, d = H * (p - E); pen.box(g, w0, top, bw, d - 1, 3, `rgba(210,69,58,${.2 + .3 * (1 - a)})`); edge(g, w0 + 1, top + 1, bw - 2, max(1, d - 3), 3, HEAT, small ? 1.2 : 2, [4, 3]); if (i < 4 && !small) pen.text(g, '−19%', x + cw / 2, top - 13, 14, {halo: 0, c: HEAT, w: 600}); }
      if (E * H > (small ? 18 : 28)) pen.text(g, small ? `${num(E * 100)}` : `${num(E * 100)}%`, x + cw / 2, y1 - (small ? 12 : 20), px, {halo: 0, c: '#fff', w: 600}); g.restore();
      pen.text(g, i ? `${i}번` : '처음', x + cw / 2, y1 + (small ? 13 : 24), px, {halo: 0, c: TC, w: 600});
    }
    pen.line(g, [[B.x + 8, y1], [B.x + B.w - 8, y1]], '#8b97a2', 1.8);
  };
  const twice = (g, m) => { const {small} = m, B = room(m), gy = small ? 6 : 16, rh = (B.h - gy) / 2, to = still ? 10 : min(10, m.t * 2.4 % 14); [[2, C.ink], [4, RC]].forEach(([R, nc], i) => fading(g, m, {x: B.x, y: B.y + i * (rh + gy), w: B.w, h: rh}, R, {N: 10, env: 1, half: to > M.halfN(R, 29.2) ? 1 : 0, to, name: `${R} Ω`, nc})); };
  /* 그네 미는 아이. 흔들림은 A, 잃는 에너지는 A², 넣는 에너지는 A 에 비례 */
  const PUSH = 1.7, grow = n => 1 - .7 ** n;
  const kid = (g, x, y, z, o) => {
    const L = (p, c, wd) => pen.line(g, p.map(([a, b]) => [x + a * z, y + b * z]), c, wd * z);
    L([[-8, 0], [-3, -46]], o.leg, 15); L([[10, 0], [4, -46]], o.leg, 15); L([[0, -50], [4, -86]], o.body, 27); L([[4, -90], [5, -100]], '#e2ae86', 10); pen.dot(g, x + 6 * z, y - 114 * z, 17 * z, '#f1c7a1'); g.beginPath(); g.arc(x + 4 * z, y - 118 * z, 18 * z, PI * .85, PI * 1.9); g.closePath(); g.fillStyle = o.hair; g.fill();
    L([[5, -82], [22, -72 - 5 * o.push], [28 + 20 * o.push, -80 - 4 * o.push]], '#f1c7a1', 8.5);
  };
  const swing = (g, w, h, m) => {
    const {small, A} = m, [S, P] = split(m, small ? .6 : .6), yg = S.y + S.h * .93, n = still ? 9 : (m.t / PUSH) % 11, amp = grow(n), th = -amp * .62 * cos(TAU * n), z = S.h / 400, X = S.x + S.w * .58, Y = S.y + S.h * .05, len = S.h * .68, bx = X + sin(th) * len, by = Y + cos(th) * len, f = n % 1, push = clamp(1 - abs(f < .5 ? f : f - 1) / .16, 0, 1);
    pen.fade(g, 0, 0, w, yg, '#d6e8f6', '#f3f8f4'); pen.fade(g, 0, yg - 8, w, h - yg + 8, '#a9cf95', '#8fbd7c');
    for (const [q, r] of [[.06, 40], [.24, 30], [.9, 44]]) { const tx = A.x0 + (w - A.x0) * q; pen.box(g, tx - 5 * z, yg - 90 * z, 10 * z, 84 * z, 2, '#a58865'); for (const [a, b] of [[0, -118], [-22, -98], [22, -98]]) pen.dot(g, tx + a * z, yg + b * z, r * z, '#b5d8a6'); }
    veil(g, m, h);
    /* 그네 틀 */
    for (const s of [-1, 1]) for (const d of [-.34, .34]) pen.line(g, [[X + s * 8 * z, Y], [X + d * S.h * .62, yg]], d < 0 ? '#d3734a' : '#c4623a', 8 * z); pen.line(g, [[X - 26 * z, Y], [X + 26 * z, Y]], '#a94f2c', 12 * z);
    for (const s of [-1, 1]) curve(g, u => [X + sin(u) * len, Y + cos(u) * len], s * amp * .62, s * (amp * .62 + .001), 'rgba(0,0,0,0)', 1, 1);
    curve(g, u => [X + sin(u) * (len + 22 * z), Y + cos(u) * (len + 22 * z)], -amp * .62, amp * .62, 'rgba(160,58,148,.55)', small ? 1.8 : 3, 30, [6, 5]);
    /* 앉은 아이 */
    g.save(); g.translate(bx, by); g.rotate(-th); for (const s of [-1, 1]) pen.line(g, [[s * 5 * z, 0], [s * 3 * z, -len]], '#7c8893', 2.6 * z);
    pen.box(g, -26 * z, 0, 52 * z, 8 * z, 3 * z, '#7a5230'); pen.line(g, [[-4 * z, -6 * z], [28 * z, -7 * z], [mix(36, 48, clamp(.5 + th, 0, 1)) * z, 20 * z]], '#3f6ea8', 14 * z); pen.line(g, [[-4 * z, -8 * z], [-6 * z, -46 * z]], '#e58a4a', 25 * z); pen.line(g, [[-6 * z, -40 * z], [6 * z, -58 * z], [2 * z, -70 * z]], '#f1c7a1', 8 * z); pen.dot(g, -5 * z, -74 * z, 16 * z, '#f1c7a1'); g.beginPath(); g.arc(-6 * z, -77 * z, 17 * z, PI * .8, PI * 1.95); g.closePath(); g.fillStyle = '#43301f'; g.fill(); g.restore();
    const kx = X - sin(amp * .62) * len - 62 * z; kid(g, max(kx, S.x + 14 * z), yg + 4 * z, 1.12 * z, {leg: '#4c5f74', body: '#5aa06f', hair: '#2f2a2a', push});
    if (push > .3) pen.arrow(g, bx - 46 * z, by - 34 * z, bx + 14 * z, by - 34 * z, IC, small ? 4 : 7);
    /* 넣은 에너지와 잃은 에너지 */
    card(g, P.x, P.y, P.w, P.h); const y1 = P.y + P.h - (small ? 38 : 62), H = P.h - (small ? 66 : 128), bw = min(P.w * .27, 84), px = small ? 13 : 16;
    [[amp, IC, '넣은'], [amp * amp, HEAT, '잃은']].forEach(([v, c, t], i) => { const x = P.x + P.w * (i ? .72 : .3); pen.box(g, x - bw / 2, y1 - H, bw, H, 4, '#f1eef7'); pen.box(g, x - bw / 2, y1 - H * v, bw, max(1, H * v), 4, c); pen.text(g, t, x, y1 + (small ? 11 : 20), px, {halo: 0, c, w: 600}); pen.text(g, '에너지', x, y1 + (small ? 26 : 41), px, {halo: 0, c, w: 600}); });
    pen.line(g, [[P.x + 8, y1], [P.x + P.w - 8, y1]], '#8b97a2', 1.8); pen.text(g, small ? '한 번에' : '한 번 오갈 때마다', P.x + P.w / 2, P.y + (small ? 13 : 24), px, {halo: 0, w: 600, c: C.soft}); if (amp > .93) pen.text(g, '비겼어요', P.x + P.w / 2, y1 - H - (small ? 8 : 16), px, {halo: 3, w: 600, c: FQ});
  };
  /* 박자가 어긋날 때와 맞을 때 */
  const TR = {}, trace = (R, C, n) => { const k = `${R},${C.toFixed(2)},${n}`; return TR[k] || (TR[k] = M.build(R, C, n, 24)); };
  const beats = (g, m) => {
    const {small} = m, B = room(m), gy = small ? 5 : 12, rh = (B.h - gy * 2) / 3, N = 16, to = still ? N : min(N, m.t * 2.6 % (N + 6)), px = small ? 13 : 16;
    [[25, IC, '회로가 더 빠를 때'], [CZ, QC, '박자가 같을 때'], [34, RC, '회로가 더 느릴 때']].forEach(([c, col, nm], i) => {
      const y = B.y + i * (rh + gy), p = trace(2, c, N), l = small ? 10 : 20, X = u => B.x + l + (B.w - l * 1.8) * u / N, ym = y + rh * .57, H = rh * .36 / .5, n = floor(to * 24);
      card(g, B.x, y, B.w, rh); if (i === 1) edge(g, B.x + 1.5, y + 1.5, B.w - 3, rh - 3, 11, QC, small ? 2 : 3); pen.line(g, [[X(0), ym], [X(N), ym]], '#c3bcd2', 1.2);
      if (n > 0) pen.line(g, Array.from({length: n + 1}, (_, j) => [X(j / 24), ym - p[j] * H]), col, small ? 2 : 3.4);
      pen.text(g, `${nm} ${num(M.tune(c), 1)} MHz`, B.x + (small ? 8 : 16), y + (small ? 11 : 19), px, {al: 'left', halo: 4, c: col, w: 600});
    });
  };
  /* 라디오. 바늘은 회로의 진동수 */
  const FA = 84, FB = 112;
  const face = m => { const {small} = m, B = split(m, small ? .5 : .54)[0], z = min(B.w / 400, B.h / 380), x = B.x + B.w / 2 - 200 * z, y = B.y + B.h - 300 * z - (small ? 6 : 10); return {B, z, x, y, kx: x + 304 * z, ky: y + 196 * z, kr: 58 * z}; };
  const turnOf = C => mix(-2.3, 2.3, (C - 20) / 16);
  const radio = (g, w, h, m) => {
    const {small, s, ui} = m, {B, z, x, y, kx, ky, kr} = face(m), f = F0(s), hide = ui.hide, hit = !hide && abs(f - M.CAST) < .5, was = !hide && abs(f - 107.7) < .5, t = still ? .5 : m.t;
    pen.fade(g, 0, 0, w, h, '#ebe6f7', '#f9f7fd'); pen.fade(g, 0, B.y + B.h - 8 * z, w, h, '#dccbb0', '#cdb994'); veil(g, m, h);
    pen.line(g, [[x + 350 * z, y + 8 * z], [x + 384 * z, B.y + (small ? 2 : 4)]], '#9aa6b1', 5 * z); pen.dot(g, x + 384 * z, B.y + (small ? 3 : 5), 5 * z, '#76838f');
    oval(g, x + 200 * z, y + 302 * z, 206 * z, 9 * z, 'rgba(90,70,40,.25)'); pen.box(g, x, y, 400 * z, 300 * z, 34 * z, '#8a5f43'); pen.box(g, x + 12 * z, y + 12 * z, 376 * z, 276 * z, 24 * z, '#f3e8d4');
    /* 눈금 창 */
    const sx = x + 34 * z, sw = 332 * z, X = v => sx + sw * (v - FA) / (FB - FA), sy = y + 32 * z, sh = 78 * z; pen.box(g, sx - 8 * z, sy, sw + 16 * z, sh, 8 * z, '#fffaf0'); edge(g, sx - 8 * z, sy, sw + 16 * z, sh, 8 * z, '#c9ad7c', 2 * z + .4);
    for (let v = FA; v <= FB; v++) { const big = v % 4 === 0; pen.line(g, [[X(v), sy + sh - 3 * z], [X(v), sy + sh - (big ? 20 : 11) * z]], '#8a7350', big ? 2.4 * z : 1.2 * z); if (v % 8 === 0 && v < FB) pen.text(g, `${v}`, X(v), sy + sh * .28, max(13, 19 * z), {halo: 0, c: '#6b5436', w: 600}); }
    { const nx = X(clamp(f, FA, FB)); pen.line(g, [[nx, sy + sh * .56], [nx, sy + sh - 3 * z]], '#d2342a', 4 * z + .6); pen.area(g, [[nx, sy + sh * .72], [nx - 7 * z, sy + sh * .52], [nx + 7 * z, sy + sh * .52]], '#d2342a'); }
    /* 스피커와 손잡이 */
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) if (hypot(i - 4, j - 3) < 4.4) pen.dot(g, x + (54 + i * 18) * z, y + (142 + j * 18) * z, 5.4 * z, '#6b4a33');
    if ((hit || was) && !still) for (let i = 0; i < 3; i++) { const u = (t * .8 + i / 3) % 1; g.beginPath(); g.arc(x + 126 * z, y + 196 * z, (30 + 74 * u) * z, 0, 7); g.strokeStyle = `rgba(35,96,196,${.7 * (1 - u)})`; g.lineWidth = 4 * z; g.stroke(); }
    pen.chip(g, hide ? '?' : hit ? '93.1 MHz 방송' : was ? '107.7 MHz 방송' : '지지직', x + 126 * z, y + 196 * z, small ? 13 : 16, {c: hit ? IC : was ? FQ : C.soft, W: w});
    const a = turnOf(s.C) - PI / 2; pen.dot(g, kx, ky, kr * 1.16, '#d9c39c'); pen.dot(g, kx, ky, kr, '#4a5663'); pen.dot(g, kx, ky, kr * .8, '#5d6d7b'); for (let i = 0; i < 18; i++) { const q = a + i * PI / 9; pen.line(g, [[kx + cos(q) * kr * .86, ky + sin(q) * kr * .86], [kx + cos(q) * kr * .98, ky + sin(q) * kr * .98]], '#2f3b47', 2 * z); } pen.line(g, [[kx + cos(a) * kr * .3, ky + sin(a) * kr * .3], [kx + cos(a) * kr * .72, ky + sin(a) * kr * .72]], '#ffd36b', 6 * z);
    /* 고르는 곡선 */
    const P = split(m, small ? .5 : .54)[1], px = small ? 13 : 15, l = small ? 12 : 24, b0 = small ? 34 : 56, t0 = small ? 42 : 72, top = small ? 110 : 104, GX = v => P.x + l + (P.w - l * 2) * (v - FA) / (FB - FA), GY = v => P.y + P.h - b0 - (P.h - b0 - t0) * min(v, top) / top;
    card(g, P.x, P.y, P.w, P.h); pen.text(g, small ? '흔들림의 크기' : '회로가 흔들리는 크기', P.x + (small ? 8 : 16), P.y + (small ? 11 : 20), px, {al: 'left', halo: 0, c: IC, w: 600});
    for (const [v, c] of [[M.CAST, IC], [107.7, FQ]]) { pen.line(g, [[GX(v), GY(0)], [GX(v), GY(100)]], c, small ? 1.4 : 2, [4, 4]); pen.text(g, `${v}`, GX(v), GY(100) - (small ? 9 : 14), px, {halo: 0, c, w: 600}); }
    const C1 = s.C, R1 = s.R; if (!hide) { if (ui.ghost && (R1 !== m.b.R || C1 !== m.b.C)) curve(g, v => [GX(v), GY(M.reply(m.b.R, m.b.C, v))], FA, FB, '#a3adb7', small ? 1.6 : 2.6, 200, [5, 5]); const p = Array.from({length: 201}, (_, i) => mix(FA, FB, i / 200)).map(v => [GX(v), GY(M.reply(R1, C1, v))]); pen.area(g, [[GX(FA), GY(0)], ...p, [GX(FB), GY(0)]], 'rgba(35,96,196,.13)'); pen.line(g, p, IC, small ? 2.6 : 4.4); pen.line(g, [[GX(M.CAST), GY(0)], [GX(M.CAST), GY(Re(s))]], IC, small ? 5 : 9); }
    else pen.text(g, '?', P.x + P.w / 2, P.y + P.h * .5, small ? 28 : 50, {halo: 0, c: FQ, w: 600});
    pen.line(g, [[GX(FA), GY(0)], [GX(FB), GY(0)]], '#8b97a2', 1.8); for (const v of small ? [90, 100, 110] : [85, 90, 95, 100, 105, 110]) pen.text(g, `${v}`, GX(v), GY(0) + (small ? 10 : 17), px, {halo: 0, c: C.soft}); pen.text(g, '진동수 (MHz)', P.x + P.w / 2, P.y + P.h - (small ? 9 : 15), px, {halo: 0, c: FQ, w: 600});
  };
  const fade = {
    k: '잦아들기', nick: '잦아드는 진동', s: {C: 29.2, R: 2}, b: {C: 29.2, R: 2}, act: 'R', cols: '1fr 1.15fr 1.2fr',
    n: {
      C: {i: 1, at: [0, 0], n: '돌리는 축전기 C', u: 'pF', d: 1, fmt: v => num(v, 1), min: 20, max: 36, step: .2, x0: 20, c: CC, tag: () => ''},
      R: {i: 1, at: [0, 1], n: '회로의 저항', u: 'Ω', min: 1, max: 8, step: 1, x0: 0, c: RC},
      f: {at: [1, 0], n: '회로의 진동수', u: 'MHz', d: 1, c: FQ, f: F0, lo: () => 80, hi: () => 116, tag: () => '', e: s => `1 ÷ 2π√(0.1 μH × ${tint(CC, num(s.C, 1) + ' pF')})`},
      l: {at: [1, 1], n: '한 번에 잃는 에너지', u: '%', c: HEAT, f: Ls, lo: () => 0, e: s => `${tint(RC, num(s.R) + ' Ω')}에서 열로`},
      A: {at: [2, 0], n: '방송이 흔든 전류', c: IC, f: Re, lo: () => 0, hi: () => 105, e: s => (abs(s.C - CZ) < .15 ? `박자가 맞으면 100 ÷ ${tint(RC, num(s.R))}` : '1 Ω에 딱 맞추면 100')},
      H: {at: [2, 1], n: '흔들림이 반이 될 때', u: 'ns', c: TC, f: Ht, lo: () => 0, e: s => `약 ${trim(M.halfN(s.R, s.C), 1)}번 오간 뒤`},
    },
    l: [['C', 'f', '넓힐수록 느려요'], ['R', 'l', '클수록 많이 새요'], ['f', 'A', '박자가 맞으면 커요'], ['l', 'A'], ['l', 'H']],
    steps: [
      {
        k: '예상', h: '도선에 저항이 있으면<br>진동은 어떻게 될까요?', p: '라디오 속에도 코일과 축전기를 이은 회로가 있어요. 1초에 약 9300만 번 오가요. 진짜 도선에는 저항이 있어서 전류가 흐를 때마다 열이 나요.',
        s: {C: 29.2, R: 2}, show: [], fix: 1, ui: {ring: 0}, ask: ['같은 크기로 계속된다', '점점 느려지다 멈춘다', '빠르기는 그대로 작아진다'],
        a: {h: '빠르기는 거의 그대로<br>크기만 작아져요', show: ['f'], ui: {ring: 1}, enter: m => { m.mem.n = 0; }, p: ['저항이 0이면 그렇겠지만, 오갈 때마다 에너지가 조금씩 열로 새요.', '작아지는 것은 맞아요. 그런데 한 번 오가는 시간은 L과 C가 정해서 거의 그대로예요.', '맞아요. 그네처럼 폭은 줄어도 한 번 오가는 시간은 거의 그대로예요.']},
        go: '얼마나 줄어들까요?',
      },
      {
        k: '발열', h: '한 번 오갈 때마다<br>같은 비율을 잃어요', p: '저항이 2 Ω이면 한 번 오갈 때 남아 있던 에너지의 약 19%가 열이 돼요. 늘 남은 것의 19%라서 81%, 66%, 53%로 점점 조금씩 줄어요.',
        s: {C: 29.2, R: 2}, show: ['l'], lit: ['R', 'l'], fix: 1, ui: {cyc: 1},
      },
      {
        k: '저항', h: '저항이 2배면<br>절반의 시간에 잦아들어요', p: '2 Ω이면 약 6.5번 오간 뒤에, 4 Ω이면 약 3.2번 만에 흔들림이 절반이 돼요. 점선은 꼭대기를 이은 선이에요. 축전기가 방전될 때의 곡선과 꼴이 같아요.',
        s: {C: 29.2, R: 4}, b: {C: 29.2, R: 2}, show: ['l', 'H'], lit: ['R', 'l', 'H'], fix: 1, ui: {twice: 1},
      },
      {
        k: '밀어 주기', h: '박자에 맞춰 밀어 주면<br>계속 흔들려요', p: '그네는 돌아올 때마다 살짝 밀어도 점점 크게 흔들려요. 많이 흔들릴수록 잃는 에너지도 커져서, 넣은 만큼 잃게 되면 더 커지지 않아요. 라디오에서는 방송 전파가 회로를 밀어요.',
        s: {C: 29.2, R: 2}, show: ['l', 'A'], lit: ['l', 'A'], fix: 1, ui: {swing: 1},
      },
      {
        k: '박자', h: '박자가 어긋나면<br>밀다가 막다가 해요', p: '93.1 MHz 전파로 똑같이 밀었어요. 회로의 박자가 같으면 흔들림이 차곡차곡 쌓이고, 다르면 조금 커지다 말아요. 이렇게 박자가 맞아 크게 흔들리는 것이 <b>공진</b>이에요.',
        s: {C: 29.2, R: 2}, show: ['f', 'l', 'A'], lit: ['C', 'f', 'A'], fix: 1, act: 'C', ui: {beats: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(F0(s) - M.CAST) < .5 ? '93.1 MHz 방송이<br>크게 들려요' : `회로가 ${num(F0(s), 1)} MHz에<br>맞춰져 있어요`), p: '라디오의 손잡이를 돌리면 축전기 판이 겹친 넓이가 바뀌어요. 저항이 작을수록 봉우리가 뾰족해서 한 방송만 골라 들어요. <b>f = 1/(2π√(LC))</b>',
        s: {C: 27, R: 2}, b: {C: 29.2, R: 2}, act: 'C', ui: {radio: 1, k: 1, ghost: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '세 번 오가면<br>에너지가 몇 % 남을까요?', p: '한 번 오갈 때마다 남은 에너지의 19%를 잃는 회로예요.',
            s: {C: 29.2, R: 2}, b: {C: 29.2, R: 2}, show: ['l'], fix: 1, ui: {ring: 2}, after: {ring: 0, cyc: 1}, then: m => { m.t = 0; }, ask: ['약 19%', '약 43%', '약 53%'], ok: 2,
            yes: '맞았어요. 약 53%예요', yp: '한 번에 81%가 남으니 0.81 × 0.81 × 0.81 = 0.53이에요. 갈수록 잃는 양이 줄어서 19%를 세 번 뺀 것보다 많이 남아요.',
            why: ['한 번에 잃는 몫이에요. 남는 몫을 세 번 곱해 보세요.', '100에서 19를 세 번 뺐어요. 두 번째에는 남은 81%의 19%만 잃어요.', ''],
          },
          {
            h: '100분의 1 진동수를 들으려면<br>C를 몇 배로 해야 할까요?', p: '93 MHz FM 방송을 듣던 회로로 0.93 MHz AM 방송을 들으려고 해요. 코일은 그대로예요.',
            s: {C: 29.2, R: 2}, b: {C: 29.2, R: 2}, act: 'C', show: ['f'], keep: 1, fix: 1, ui: {bands: 1}, after: {ans: 1}, ask: ['10배', '100배', '1만 배'], ok: 2,
            yes: '맞았어요. 1만 배예요', yp: '진동수는 C의 제곱근에 반비례해요. 진동수가 100분의 1이 되려면 C는 100 × 100 = 1만 배여야 해요. 그래서 라디오는 AM을 들을 때 L이 훨씬 큰 다른 코일로 바꿔 써요.',
            why: ['거꾸로 근호를 씌웠어요. C의 제곱근이 100배가 되어야 해요.', 'C가 100배면 제곱근은 10배뿐이에요. 진동수도 10분의 1까지만 내려가요.', ''],
          },
          {
            h: '93.1 MHz 방송이<br>들리게 돌려 보세요', p: '지금은 107.7 MHz 방송이 나와요. C는 21.8 pF이에요. 진동수를 0.864배로 낮추려면 C를 몇 배로 해야 할까요?',
            s: {C: 21.8, R: 1}, b: {C: 21.8, R: 1}, act: 'C', show: [], fix: ['R'], ui: {radio: 1, k: 1, hide: 1}, btn: '들어 보기', throw: m => { m.ui.hide = 0; m.ui.k = 0; return 1.3; }, after: {hide: 0, k: 0},
            ok: m => abs(F0(m.s) - M.CAST) < .5, yes: ({s}) => `맞았어요. ${num(s.C, 1)} pF에서 들려요`, yp: 'C는 진동수의 제곱에 반비례해요. (107.7 ÷ 93.1)² = 1.34배이니 약 21.8 × 1.34 = 29.2 pF이에요. 두 진동수는 수도권의 실제 FM 방송이에요.',
            no: m => { m.ui.hide = 1; m.ui.k = 1; const f = F0(m.s); return `회로가 ${num(f, 1)} MHz에 맞춰졌어요. ${f > M.CAST ? 'C를 더 키워' : 'C를 조금 줄여'} 보세요.`; },
          },
        ],
      },
    ],
    enter(m) { m.mem.n = 0; },
    tick(m, e) { m.mem.n = (m.mem.n || 0) + e * .93; },
    knobs(m) { if (!m.ui.k) return []; const {kx, ky, kr} = face(m), a = turnOf(m.s.C) - PI / 2; return [{id: 'C', x: kx + cos(a) * kr, y: ky + sin(a) * kr, r: 44}]; },
    pull(m, id, x, y) { const {kx, ky} = face(m); let a = atan2(y - ky, x - kx) + PI / 2; if (a > PI) a -= TAU; m.set({C: clamp(round(mix(20, 36, (clamp(a, -2.3, 2.3) + 2.3) / 4.6) * 5) / 5, 20, 36)}, 'C'); },
    draw(g, w, h, m) {
      const {s, ui, small} = m;
      if (ui.swing) return swing(g, w, h, m);
      if (ui.radio) { radio(g, w, h, m); for (const k of fade.knobs(m)) pen.knob(g, k.x, k.y, CC, turnOf(s.C), m.hot === k.id || m.hold === k.id, small ? 11 : 14); return; }
      plain(g, w, h, m);
      if (ui.cyc) return cycles(g, m);
      if (ui.twice) return twice(g, m);
      if (ui.beats) return beats(g, m);
      if (ui.bands) return bands(g, m);
      /* 회로와 잦아드는 물결 */
      const [L, P] = split(m, small ? .46 : .46), n = still ? 5 : (m.mem.n || 0) % 13, k = ui.ring === 1 ? sqrt(M.keep(s.R, s.C)) ** min(n, 10) : 1, a = TAU * (ui.ring === 1 ? min(n, 10) : 0);
      const T = tank(g, m, L, {q: k * cos(a), i: k * sin(a), R: 1, hot: ui.ring === 1 ? (k * sin(a)) ** 2 : 0, sw: 0, top: .13, bot: .88, arrow: 1});
      pen.text(g, small ? `${num(s.R)} Ω` : `저항 ${num(s.R)} Ω`, (T.xc + T.xl) / 2, T.yB + (small ? 14 : 27), small ? 13 : 16, {c: RC, w: 600});
      const o = fading(g, m, P, s.R, {N: ui.ring === 2 ? 3.2 : 10, to: ui.ring === 1 ? min(n, 10) : ui.ring === 2 ? 1 : .5, env: 0, name: '윗판의 전하'});
      if (ui.ring !== 1) pen.text(g, '?', o.X(ui.ring === 2 ? 2 : 5), o.y, small ? 28 : 52, {halo: 0, c: FQ, w: 600});
      else slow(g, m, '1억 배 느리게', P.x + P.w - (small ? 8 : 16), P.y + P.h - (small ? 12 : 20), 'right');
    },
  };
  /* FM 과 AM 의 물결, 축전기의 크기 */
  const bands = (g, m) => {
    const {small, ui} = m, B = room(m), gy = small ? 6 : 16, rh = (B.h - gy) / 2, px = small ? 13 : 17;
    [['FM 93 MHz', 60, QC, '29.2 pF', 1], ['AM 0.93 MHz', .6, IC, ui.ans ? '약 29만 pF' : '? pF', ui.ans ? 100 : 0]].forEach(([nm, n, c, cap, k], i) => {
      const y = B.y + i * (rh + gy), W = B.w * (small ? .56 : .6), l = small ? 10 : 20, X = u => B.x + l + (W - l * 2) * u, ym = y + rh * .58, H = rh * .24;
      card(g, B.x, y, B.w, rh); curve(g, u => [X(u), ym - H * cos(TAU * n * u)], 0, 1, c, small ? 1.6 : 2.6, 900);
      pen.text(g, nm, B.x + l, y + (small ? 12 : 26), px, {al: 'left', halo: 0, c, w: 600});
      const cx = B.x + W + (B.w - W) * .5, side = (small ? 5 : 9), a = side * (k === 100 ? 9.6 : 1); pen.line(g, [[B.x + W, y + 10], [B.x + W, y + rh - 10]], '#ebe8f4', 1.4);
      const cy = y + rh * .42; if (k === 100) { pen.box(g, cx - a / 2, cy - a / 2, a, a, 3, 'rgba(31,127,76,.85)'); for (let j = 1; j < 10; j++) { pen.line(g, [[cx - a / 2 + a * j / 10, cy - a / 2], [cx - a / 2 + a * j / 10, cy + a / 2]], 'rgba(255,255,255,.55)', .8); pen.line(g, [[cx - a / 2, cy - a / 2 + a * j / 10], [cx + a / 2, cy - a / 2 + a * j / 10]], 'rgba(255,255,255,.55)', .8); } } else if (k) pen.box(g, cx - a / 2, cy - a / 2, a, a, 1.5, CC); else pen.text(g, '?', cx, cy, small ? 28 : 50, {halo: 0, c: FQ, w: 600});
      pen.text(g, cap, cx, y + rh - (small ? 27 : 50), small ? 14 : 20, {halo: 0, c: CC, w: 600}); pen.text(g, k === 100 ? '한 칸이 100배' : i ? '몇 배일까요?' : '극판의 넓이', cx, y + rh - (small ? 11 : 24), small ? 13 : 15, {halo: 0, c: C.soft});
    });
  };
  Flow.add('G2-14', {parts: [wave, fade]});
})();
