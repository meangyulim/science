/* G2-13 RC 회로: 10 V 로 축전기를 채우는 회로(충전), 훈련용 인형에 이은 심장 제세동기(방전). 계산은 G2-13-model.js
   충전은 실제 빠르기 그대로, 방전은 1000배 느리게 보여 준다. 전선의 점은 전류의 방향으로 움직인다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G2_13;
  const {min, max, abs, round, floor, ceil, PI, sin, cos, exp, hypot} = Math;
  const RES = '#7b5a2e', CAP = C.green, TIME = '#4d6275', TAUC = C.plum, CH = C.blue, CUR = C.orange, CURT = C.orangeT, POS = '#dd5644', NEG = '#2f6fc4', WIRE = '#6b7884', GREY = '#76838f', HEAT = '#d2453a';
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
  const bench = (g, w, h, m, k = .82) => {
    const y = m.A.y0 + (h - m.A.y0) * k;
    pen.fade(g, 0, 0, w, y, '#e7e1f6', '#f7f4fd'); pen.fade(g, 0, y, w, h - y, '#e8dbc7', '#dccdb4');
    g.fillStyle = '#c8b392'; g.fillRect(0, y, w, m.small ? 2 : 3);
    veil(g, m, h);
  };
  const plain = (g, w, h, m) => { pen.fade(g, 0, 0, w, h, '#ebe6f7', '#f9f7fd'); veil(g, m, h); };
  /* 그릴 자리: 글과 가장자리를 뺀 네모 */
  const room = m => { const {w, h, A, small} = m, x = A.x0 + (small ? 8 : 14), y = A.y0 + (small ? 0 : 10); return {x, y, w: w - x - (small ? 8 : 32), h: h - y - (small ? 8 : 24)}; };
  const sign = (g, x, y, r, k) => { pen.dot(g, x, y, r, k > 0 ? POS : NEG); const u = r * .52, w = max(1.2, r * .28); pen.line(g, [[x - u, y], [x + u, y]], '#fff', w); if (k > 0) pen.line(g, [[x, y - u], [x, y + u]], '#fff', w); };
  /* 전선 위의 점. c 는 지나온 길이 */
  const run = (g, pts, c, r, gap, col) => {
    const seg = pts.slice(1).map((p, i) => hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = seg.reduce((a, b) => a + b, 0), n = max(1, round(tot / gap));
    for (let i = 0; i < n; i++) {
      let a = ((i * tot / n + c) % tot + tot) % tot, z = 0;
      while (a > seg[z] && z < seg.length - 1) a -= seg[z++];
      const u = a / (seg[z] || 1), x = mix(pts[z][0], pts[z + 1][0], u), y = mix(pts[z][1], pts[z + 1][1], u);
      pen.dot(g, x, y, r, '#fff'); g.strokeStyle = col; g.lineWidth = r * .62; g.setLineDash([]); g.stroke();
    }
  };
  /* 띠 두른 저항 */
  const resistor = (g, x, y, len, H, hot = 0) => {
    if (hot > .02) { const s = g.createRadialGradient(x, y, 0, x, y, len * .8); s.addColorStop(0, `rgba(255,120,60,${.5 * hot})`); s.addColorStop(1, 'rgba(255,120,60,0)'); pen.dot(g, x, y, len * .8, s); }
    pen.box(g, x - len / 2, y - H / 2, len, H, H * .45, '#ead9b6'); pen.box(g, x - len / 2, y - H / 2, len * .2, H, H * .4, '#e0cba2'); pen.box(g, x + len * .3, y - H / 2, len * .2, H, H * .4, '#e0cba2');
    ['#7b4a24', '#1f2529', '#e08a1e'].forEach((c, i) => { g.fillStyle = c; g.fillRect(x - len * .2 + i * len * .14, y - H / 2, len * .065, H); });
    g.fillStyle = '#c9a23c'; g.fillRect(x + len * .26, y - H / 2, len * .045, H);
  };
  /* 속이 비치는 원통 축전기. k 채운 몫, k0 방금 전까지 채운 몫 */
  const can = (g, x, y, w, h, k, k0 = k, o = {}) => {
    const e = w * .17, a = w / 2, lev = q => y + h - (h - e) * q;
    g.save(); g.shadowColor = 'rgba(60,45,110,.2)'; g.shadowBlur = 9; g.shadowOffsetY = 3; pen.box(g, x - a, y, w, h + e * .4, w * .16, '#eef1f6'); g.restore();
    oval(g, x, y + h, a, e, '#dfe5ee'); g.fillStyle = '#eef1f6'; g.fillRect(x - a, y, w, h);
    const fill = (p, q, c, top) => { if (q - p < .004) return; g.fillStyle = c; g.beginPath(); g.moveTo(x - a, lev(q)); g.lineTo(x - a, lev(p)); g.ellipse(x, lev(p), a, e, 0, PI, 0, true); g.lineTo(x + a, lev(q)); g.closePath(); g.fill(); oval(g, x, lev(q), a, e, top); };
    fill(0, k0, 'rgba(31,127,76,.55)', 'rgba(94,175,130,1)'); if (k > k0) fill(k0, k, 'rgba(31,127,76,.95)', '#5fbf8c');
    oval(g, x, y, a, e, '#cfd8e2'); oval(g, x, y, a * .8, e * .72, '#b5c1cd'); pen.box(g, x - a + w * .07, y + e, w * .08, h - e * 1.4, w * .04, 'rgba(255,255,255,.55)');
    if (o.legs !== 0) for (const s of [-1, 1]) pen.line(g, [[x + s * w * .2, y], [x + s * w * .2, y - h * .1]], '#8d99a5', max(2, w * .05));
    return lev;
  };

  /* ══ 1. 충전 ══ */
  const T1 = s => M.tau(s.R, s.C), Q = s => M.charge(s.t, s.R, s.C), Vc = s => M.volt(s.t, s.R, s.C), I = s => M.current(s.t, s.R, s.C);
  const sec = v => `${trim(v, 1)}초`;
  /* 전원, 스위치, 저항, 축전기로 된 한 바퀴. B 는 그릴 네모, o: v 축전기의 전압, i 전류의 몫, d 점이 지나온 길이, open 스위치 */
  const rig = (g, m, B, o) => {
    const {small, fs} = m, lw = small ? 2.8 : 5, sw = small ? 58 : 112, pw = small ? 62 : 128, xl = B.x + sw / 2 + (small ? 0 : 4), xr = B.x + B.w - pw / 2 - (small ? 2 : 8), yT = B.y + B.h * (small ? .2 : .19), yB = B.y + B.h * .9, yc = B.y + B.h * .56, gap = small ? 34 : 74, v = o.v, k = clamp(v / M.V, 0, 1);
    const loop = [[[xl, B.y + B.h * .46], [xl, yT], [xr, yT], [xr, yc - gap / 2]], [[xr, yc + gap / 2], [xr, yB], [xl + sw * .2, yB]]];
    for (const p of loop) pen.line(g, p, WIRE, lw);
    if (o.i > .004) for (const p of loop) run(g, p, o.d || 0, small ? 2.6 : 4.4, small ? 17 : 32, CUR);
    /* 전원 장치 */
    const y0 = B.y + B.h * .46, hh = yB - y0 + B.h * .06;
    oval(g, xl, y0 + hh, sw * .56, hh * .06, 'rgba(90,70,40,.2)'); pen.box(g, xl - sw / 2, y0, sw, hh, small ? 6 : 12, '#4a5966'); pen.box(g, xl - sw * .44, y0 + hh * .07, sw * .88, hh * .86, small ? 4 : 9, '#5d6d7b');
    pen.box(g, xl - sw * .37, y0 + hh * .15, sw * .74, hh * .36, small ? 3 : 6, '#17242c'); pen.text(g, '10 V', xl, y0 + hh * .335, small ? 14 : 24, {halo: 0, c: '#8ff0b4', w: 600});
    pen.dot(g, xl - sw * .2, y0 + hh * .74, hh * .1, POS); pen.dot(g, xl + sw * .2, y0 + hh * .74, hh * .1, '#2b3843');
    /* 스위치와 저항 */
    const sx = mix(xl, xr, small ? .24 : .2), sl = small ? 16 : 34, a = o.open ? -.6 : 0, rx = mix(xl, xr, small ? .6 : .58), rl = (small ? 40 : 78) * (o.long ? 1.35 : 1);
    pen.line(g, [[sx - sl / 2, yT], [sx + sl / 2, yT]], o.bg || '#ece7f8', small ? 6 : 10); pen.line(g, [[sx - sl / 2, yT], [sx - sl / 2 + sl * cos(a), yT + sl * sin(a)]], '#c8402f', small ? 3 : 5.4); for (const q of [-1, 1]) pen.dot(g, sx + q * sl / 2, yT, small ? 3 : 5, C.ink);
    resistor(g, rx, yT, rl, small ? 14 : 27, o.i || 0);
    if (o.R) pen.text(g, `${num(o.R)} kΩ`, rx, yT - (small ? 14 : 27), small ? 13 : 16, {c: RES, w: 600});
    if (o.C) pen.text(g, `${num(o.C)} μF`, xr - pw / 2 - (small ? 3 : 10), yc, small ? 13 : 16, {al: 'right', c: CAP, w: 600});
    /* 두 극판과 쌓인 전하 */
    const s = g.createLinearGradient(0, yc - gap / 2, 0, yc + gap / 2); s.addColorStop(0, `rgba(221,86,68,${.34 * k})`); s.addColorStop(1, `rgba(47,111,196,${.34 * k})`); g.fillStyle = s; g.fillRect(xr - pw / 2, yc - gap / 2, pw, gap);
    const ph = small ? 6 : 12, r = small ? 4.2 : 8.4, N = small ? 6 : 7, n = N * k;
    for (const q of [-1, 1]) {
      pen.box(g, xr - pw / 2, yc + q * gap / 2 - ph / 2, pw, ph, 2, '#8c99a5'); g.fillStyle = '#c4ced6'; g.fillRect(xr - pw / 2 + 2, yc + q * gap / 2 - ph / 2 + 1.5, pw - 4, small ? 1.4 : 2.4);
      for (let i = 0; i < ceil(n - .02); i++) { g.save(); g.globalAlpha = clamp(n - i, 0, 1); sign(g, xr - pw / 2 + pw * (i + .5) / N, yc + q * (gap / 2 - ph / 2 - r - 1), r, -q); g.restore(); }
    }
    return {xl, xr, yT, yB, yc, gap, pw, rx, rl, sx, fs};
  };
  /* 전압 기둥: 전원 10 V 를 축전기와 저항이 나눠 갖는다 */
  const ladder = (g, m, P, v, o = {}) => {
    const {small, fs} = m, px = small ? 13 : 16, y1 = P.y + P.h - (small ? 26 : 48), H = P.h - (small ? 50 : 98), k = H / 10, bw = small ? 34 : 74, xa = P.x + P.w * (small ? .2 : .2), xb = P.x + P.w * (small ? .54 : .5), Y = q => y1 - q * k;
    card(g, P.x, P.y, P.w, P.h);
    pen.line(g, [[P.x + 10, y1], [P.x + P.w - 10, y1]], '#8b97a2', 1.8);
    pen.box(g, xa - bw / 2, Y(10), bw, H, 3, '#8fa7cf'); pen.text(g, '10 V', xa, Y(10) - (small ? 10 : 16), px, {halo: 0, c: '#3d5a94', w: 600});
    pen.box(g, xb - bw / 2, Y(v), bw, max(0, v * k), 3, CAP);
    if (10 - v > .05) { pen.box(g, xb - bw / 2, Y(10), bw, (10 - v) * k, 3, 'rgba(217,100,12,.24)'); edge(g, xb - bw / 2 + 1, Y(10) + 1, bw - 2, max(1, (10 - v) * k - 2), 3, CUR, small ? 1.6 : 2.4, [6, 4]); }
    const x = xb + bw / 2 + (small ? 6 : 14), lab = (t, u, y, c) => { if (small) { pen.text(g, u, x, y, px, {al: 'left', halo: 0, c, w: 600}); } else { pen.text(g, t, x, y - 11, 15, {al: 'left', halo: 0, c}); pen.text(g, u, x, y + 11, 20, {al: 'left', halo: 0, c, w: 600}); } };
    if (o.q) pen.text(g, '?', xb, (Y(10) + Y(v)) / 2, small ? 20 : 34, {halo: 0, c: CURT, w: 600}); else if (10 - v > (small ? 1.1 : 1)) lab('저항에 남은 전압', `${num(10 - v, 1)} V`, min((Y(10) + Y(v)) / 2, Y(v) - (small ? 7 : 16)), CURT);
    if (v > (small ? 1.1 : 1.2)) lab('축전기의 전압', `${num(v, 1)} V`, max((Y(v) + y1) / 2, Y(v) + (small ? 8 : 18)), CAP);
    pen.text(g, '전원', xa, y1 + (small ? 12 : 22), px, {halo: 0, w: 600, c: C.soft}); pen.text(g, small ? '회로' : '저항 + 축전기', xb, y1 + (small ? 12 : 22), px, {halo: 0, w: 600, c: C.soft});
    return {xb, Y, bw, fs};
  };
  /* 시간에 따른 전압: 초록은 축전기, 주황 틈은 남은 전압 */
  const G1 = (m, P) => { const {small} = m, l = small ? 30 : 58, t = small ? 25 : 46, b = small ? 34 : 54, TM = 6; return {X: v => P.x + l + (P.w - l - (small ? 12 : 28)) * v / TM, Y: v => P.y + P.h - b - (P.h - t - b) * v / 10, inv: x => (x - P.x - l) / (P.w - l - (small ? 12 : 28)) * TM, TM}; };
  const chart = (g, m, P, s, o = {}) => {
    const {small, b} = m, {X, Y, TM} = G1(m, P), px = small ? 13 : 15, T = T1(s), f = t => M.volt(t, s.R, s.C);
    card(g, P.x, P.y, P.w, P.h);
    for (const v of [5, 10]) { pen.line(g, [[X(0), Y(v)], [X(TM), Y(v)]], v === 10 ? '#8fa7cf' : '#e7e4f1', v === 10 ? 2 : 1.2, v === 10 ? [6, 5] : null); pen.text(g, small ? `${v}` : `${v} V`, X(0) - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const t of [1, 2, 3, 4, 5, 6]) { pen.line(g, [[X(t), Y(0)], [X(t), Y(0) + 5]], '#8b97a2', 1.4); pen.text(g, `${t}`, X(t), Y(0) + (small ? 11 : 17), px, {halo: 0, c: C.soft}); }
    const to = o.to ?? s.t, p = Array.from({length: 60}, (_, i) => { const t = to * i / 59; return [X(t), Y(f(t))]; });
    pen.area(g, [[X(0), Y(10)], ...p, [X(to), Y(10)]], 'rgba(217,100,12,.2)'); pen.area(g, [[X(0), Y(0)], ...p, [X(to), Y(0)]], 'rgba(31,127,76,.24)');
    if (o.ghost && (s.R !== b.R || s.C !== b.C)) curve(g, t => [X(t), Y(M.volt(t, b.R, b.C))], 0, TM, '#a3adb7', small ? 1.8 : 2.8, 70, [6, 5]);
    curve(g, t => [X(t), Y(f(t))], 0, TM, 'rgba(31,127,76,.35)', small ? 2 : 3, 80); curve(g, t => [X(t), Y(f(t))], 0, to, CAP, small ? 3 : 5, 80);
    pen.line(g, [[X(0), P.y + (small ? 20 : 36)], [X(0), Y(0)], [X(TM) + 6, Y(0)]], '#8b97a2', 1.8);
    pen.text(g, small ? '축전기 전압 (V)' : '축전기의 전압', P.x + (small ? 7 : 16), P.y + (small ? 11 : 20), px, {al: 'left', halo: 0, c: CAP, w: 600}); pen.text(g, '시간 (초)', P.x + P.w - (small ? 8 : 18), P.y + P.h - (small ? 9 : 15), px, {al: 'right', halo: 0, c: TIME, w: 600});
    if (o.tau && T <= TM) { pen.line(g, [[X(T), Y(0)], [X(T), Y(6.32)], [X(0), Y(6.32)]], TAUC, small ? 1.6 : 2.4, [5, 4]); pen.dot(g, X(T), Y(6.32), small ? 4 : 6.5, TAUC); pen.chip(g, small ? `RC ${trim(T, 2)}초` : `RC = ${trim(T, 2)}초에 63%`, X(T) + (small ? 7 : 14), Y(6.32) + (small ? 19 : 32), px, {al: 'left', c: TAUC, W: P.x + P.w}); }
    pen.line(g, [[X(to), Y(f(to))], [X(to), Y(10)]], CUR, small ? 3 : 5); pen.dot(g, X(to), Y(f(to)), small ? 4.6 : 7.5, CAP);
  };
  const split = (m, k) => { const {small} = m, B = room(m), gap = small ? 8 : 26, a = B.w * k; return [{x: B.x, y: B.y, w: a, h: B.h}, {x: B.x + a + gap, y: B.y, w: B.w - a - gap, h: B.h}]; };
  /* 저절로 되풀이하는 시간: 0 에서 T 까지 갔다가 잠깐 쉰다 */
  const loopT = (m, T, k = 1, rest = 1.6) => (still ? min(1, T) : min(T, max(0, m.t * k % (T + rest * k) - .4 * k)));

  /* 남은 전압이 절반이면 전류도 절반: 세 순간 */
  const trio = (g, m) => {
    const {small, w} = m, B = room(m), n = 3, gap = small ? 6 : 18, cw = (B.w - gap * 2) / 3, px = small ? 13 : 17;
    [[10, 1, '닫는 순간'], [5, .5, '0.7초 뒤'], [2.5, .25, '1.4초 뒤']].forEach(([v, i, nm], j) => {
      const x = B.x + j * (cw + gap), cx = x + cw / 2, yb = B.y + B.h * .27, y = B.y + B.h * .57, bw = cw * .82, bh = small ? 14 : 26;
      card(g, x, B.y, cw, B.h);
      pen.text(g, nm, cx, B.y + (small ? 14 : 28), px, {halo: 0, w: 600, c: TIME});
      pen.box(g, cx - bw / 2, yb - bh / 2, bw * (1 - v / 10), bh, 3, CAP); pen.box(g, cx - bw / 2 + bw * (1 - v / 10), yb - bh / 2, bw * v / 10, bh, 3, 'rgba(217,100,12,.28)'); edge(g, cx - bw / 2 + bw * (1 - v / 10) + 1, yb - bh / 2 + 1, bw * v / 10 - 2, bh - 2, 3, CUR, small ? 1.5 : 2.2, [5, 4]);
      pen.text(g, small ? `${trim(v)} V` : `남은 전압 ${trim(v)} V`, cx, yb + bh / 2 + (small ? 11 : 21), px, {halo: 0, c: CURT, w: 600});
      pen.line(g, [[x + 6, y], [x + cw - 6, y]], WIRE, small ? 3 : 6); run(g, [[x + 6, y], [x + cw - 6, y]], still ? 5 : m.t * i * (small ? 46 : 104), small ? 3 : 5.4, small ? 19 : 38, CUR);
      resistor(g, cx, y, cw * (small ? .5 : .44), small ? 20 : 42, i * i);
      pen.arrow(g, cx - cw * .4 * i, y + (small ? 24 : 52), cx + cw * .4 * i, y + (small ? 24 : 52), CUR, small ? 4 : 8);
      pen.text(g, `${trim(i, 2)} mA`, cx, B.y + B.h * (small ? .87 : .86), small ? 16 : 26, {halo: 0, c: CURT, w: 600});
    });
    if (w < 0) return n;
  };
  /* 짧은 시간마다 더하는 계단 */
  const stairs = (g, m) => {
    const {small, s} = m, B = room(m), DT = [.5, .25, .1], HOLD = 5.2, u = still ? 0 : m.t % (HOLD * 3), z = floor(u / HOLD), dt = DT[z], T = 3, P = M.stairs(dt, T, s.R, s.C), px = small ? 13 : 16, l = small ? 42 : 76, X = t => B.x + l + (B.w - l - (small ? 10 : 30)) * t / T, Y = q => B.y + B.h - (small ? 28 : 48) - (B.h - (small ? 56 : 104)) * q / 1000, on = still ? 99 : (u % HOLD) / (z ? .09 : .42);
    card(g, B.x, B.y, B.w, B.h);
    for (const q of [500, 1000]) { pen.line(g, [[X(0), Y(q)], [X(T), Y(q)]], '#e7e4f1', 1.2); pen.text(g, `${q}`, X(0) - (small ? 5 : 10), Y(q), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const t of [1, 2, 3]) pen.text(g, small ? `${t}` : `${t}초`, X(t) - (t === 3 && !small ? 8 : 0), Y(0) + (small ? 12 : 20), px, {halo: 0, c: C.soft});
    for (let i = 0; i < P.length - 1; i++) {
      const a = clamp(on - i, 0, 1), [t0, q0] = P[i], q1 = P[i + 1][1];
      if (a <= 0) break;
      const x = X(t0), wd = X(t0 + dt) - x, k = min(1, dt * 3);
      g.fillStyle = 'rgba(31,127,76,.16)'; g.fillRect(x + .5, Y(q0), wd - 1, Y(0) - Y(q0));
      g.fillStyle = `rgba(35,96,196,${.42 + .3 * k})`; g.fillRect(x + .5, Y(mix(q0, q1, a)), wd - 1, Y(q0) - Y(mix(q0, q1, a)));
      if (!z && a >= 1 && i < (small ? 3 : 4)) pen.text(g, `+${trim(q1 - q0)}`, x + wd / 2, i < 2 ? Y(q1) + (small ? 11 : 19) : Y(q1) - (small ? 10 : 16), i < 2 ? px + (small ? 0 : 2) : px, i < 2 ? {halo: 0, c: '#fff', w: 600} : {c: CH, w: 600});
    }
    curve(g, t => [X(t), Y(M.charge(t, s.R, s.C))], 0, T, CAP, small ? 2.4 : 4, 80, z ? null : [7, 6]);
    pen.line(g, [[X(0), B.y + (small ? 24 : 42)], [X(0), Y(0)], [X(T) + 6, Y(0)]], '#8b97a2', 1.8);
    pen.text(g, '모인 전하 (μC)', B.x + (small ? 7 : 16), B.y + (small ? 12 : 22), px, {al: 'left', halo: 0, c: CH, w: 600});
    pen.chip(g, `${trim(dt, 2)}초마다 더하기`, X(T) - (small ? 2 : 10), Y(small ? 330 : 380), small ? 13.5 : 18, {al: 'right', c: TIME});
    if (!small) pen.text(g, z ? '잘게 나눌수록 초록 곡선에 다가가요' : '처음 0.5초: 1 mA × 0.5초 = 500 μC', X(T) - 10, Y(210), 16, {al: 'right', c: C.soft, halo: 5});
  };
  /* RC 마다 찬 정도 */
  const row = (g, w, h, m) => {
    const {small, A} = m, B = room(m), L = small ? [0, 1, 2, 3, 5] : [0, 1, 2, 3, 5], cw = B.w / 5, y1 = A.y0 + (h - A.y0) * .82, H = B.h * (small ? .5 : .54), W = min(cw * .66, small ? 48 : 96), k = t => 1 - exp(-t), on = still ? 9 : m.t / .8;
    bench(g, w, h, m, .86);
    L.forEach((t, i) => {
      const x = B.x + cw * (i + .5), pre = i ? k(L[i - 1]) : 0, a = ease(on - i), y = y1 - H + (small ? 0 : 10);
      const lev = can(g, x, y, W, H, mix(pre, k(t), a), pre);
      pen.text(g, i ? `${round(k(t) * 100)}%` : '0%', x, i && t > 1.5 ? y + H * .5 : i ? lev(k(t) / 2) : y + H * .55, small ? 14 : 22, {halo: 0, c: i ? '#fff' : C.soft, w: 600});
      pen.text(g, t ? (t === 1 ? 'RC' : `${t}RC`) : '처음', x, y - H * .1 - (small ? 25 : 44), small ? 13 : 18, {c: TAUC, w: 600}); pen.text(g, `${t}초`, x, y - H * .1 - (small ? 10 : 18), small ? 13 : 15, {c: TIME, w: 600});
    });
  };
  /* 저항 2개, 축전기 2개로 견주기 */
  const race = (g, w, h, m) => {
    const {small, A} = m, B = room(m), cw = B.w / 3, y1 = A.y0 + (h - A.y0) * .82, H = B.h * (small ? .36 : .4), W = small ? 40 : 82, t = still ? 1 : min(5, max(0, m.t % 7 - .6)), yT = y1 - H - B.h * (small ? .25 : .23);
    bench(g, w, h, m, .86);
    [[1, 1, '처음'], [2, 1, '저항 2배'], [1, 2, '용량 2배']].forEach(([r, c, nm], i) => {
      const x = B.x + cw * (i + .5), v = M.volt(t, 10 * r, 100 * c) / 10, y = y1 - H, I = (1 - v) / r, half = cw * .47, xs = c > 1 ? [x - W * .56, x + W * .56] : [x], lw = small ? 2.4 : 4;
      const wire = [[x - half, yT], [x + (c > 1 ? W * .56 : 0), yT], [x + (c > 1 ? W * .56 : 0), y - H * .1]]; pen.line(g, wire, WIRE, lw); if (c > 1) pen.line(g, [[xs[0], yT], [xs[0], y - H * .1]], WIRE, lw);
      if (I > .01) run(g, wire, still ? 0 : m.mem['d' + i] || 0, small ? 2.4 : 4, small ? 15 : 28, CUR);
      const rl = r > 1 ? (small ? 21 : 42) : small ? 26 : 50; for (let j = 0; j < r; j++) resistor(g, r > 1 ? x - half + (small ? 4 : 8) + rl * .5 + j * (rl + (small ? 4 : 8)) : c > 1 ? (x - half + xs[0]) / 2 : x - half * .5, yT, rl, small ? 11 : 21, I);
      for (const X of xs) { const lev = can(g, X, y, W, H, v, v, {legs: 1}); pen.line(g, [[X - W * .5, lev(.632)], [X + W * .5, lev(.632)]], TAUC, small ? 1.6 : 2.4, [4, 3]); }
      pen.text(g, nm, x, yT - (small ? 18 : 40), small ? 14 : 20, {w: 600, c: i === 1 ? RES : i ? CAP : C.ink});
      const T = r * c; pen.text(g, t >= T ? `63%까지 ${T}초` : `${num(v * 100)}%`, x, B.y + B.h - (small ? 5 : 6), small ? 13 : 17, {halo: small ? 3 : 4, c: t >= T ? TAUC : C.soft, w: 600});
    });
    pen.chip(g, `${num(t, 1)}초`, small ? B.x + cw : B.x + B.w - 4, B.y + (small ? 13 : 12), small ? 14 : 20, {al: small ? 'center' : 'right', c: TIME});
  };
  /* 비 오는 날의 와이퍼 */
  const car = (g, w, h, m) => {
    const {A, small, fs, s, ui} = m, B = room(m), T = T1(s), run1 = ui.wait === 0, t = still && run1 ? T + .35 : run1 ? m.t : 0, one = !ui.ans, u = run1 ? (one ? t : t % (T + 1)) : 0, W = 1, p = u > T ? clamp((u - T) / W, 0, 1) : 0, a = sin(p * PI);
    const x0 = A.x0, X = B.x + B.w * (small ? .5 : .47), cw = B.w * (small ? .98 : .94), y0 = B.y + (small ? 2 : 14), y1 = B.y + B.h * .8;
    pen.fade(g, 0, 0, w, h, '#cfd5e4', '#e3e4ee');
    /* 앞 유리 너머의 길 */
    const G = [[X - cw * .41, y0], [X + cw * .41, y0], [X + cw * .5, y1], [X - cw * .5, y1]], hz = mix(y0, y1, .5);
    g.save(); g.beginPath(); G.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.clip();
    pen.fade(g, x0 - 60, y0, w - x0 + 60, hz - y0, '#9aa7bd', '#c9d0dc'); pen.fade(g, x0 - 60, hz, w - x0 + 60, y1 - hz, '#8f9a8e', '#7d897d');
    for (let i = 0; i < 9; i++) { const bx = X + cw * (-.48 + i * .12), bh = (small ? 22 : 54) * (1 + (i * 37 % 5) / 5); pen.box(g, bx, hz - bh, cw * .085, bh, 2, ['#8794aa', '#7c8aa2', '#929eb2'][i % 3]); for (let j = 0; j < 6; j++) if ((i * 5 + j * 3) % 4) pen.box(g, bx + cw * (.012 + .038 * (j % 2)), hz - bh + 5 + floor(j / 2) * (small ? 8 : 18), cw * .02, small ? 3 : 7, 1, 'rgba(255,226,150,.75)'); }
    pen.area(g, [[X - cw * .035, hz], [X + cw * .035, hz], [X + cw * .5, y1 + 4], [X - cw * .5, y1 + 4]], '#5b6472');
    for (let i = 0; i < 4; i++) { const k = (i / 4 + (still ? 0 : m.t * .22)) % 1, q = k * k, y = mix(hz, y1, q), d = (y1 - hz) * (.03 + .1 * q); pen.area(g, [[X - 1 - 5 * q, y], [X + 1 + 5 * q, y], [X + 1 + 6 * q, y + d], [X - 1 - 6 * q, y + d]], '#e9edf2'); }
    /* 앞차 */
    const cz = small ? .42 : .9, cy = mix(hz, y1, .36); pen.box(g, X + 26 * cz, cy - 44 * cz, 74 * cz, 40 * cz, 9 * cz, '#a43c3c'); pen.box(g, X + 36 * cz, cy - 62 * cz, 54 * cz, 26 * cz, 9 * cz, '#8f3333'); pen.box(g, X + 42 * cz, cy - 57 * cz, 42 * cz, 16 * cz, 4 * cz, '#c6d3e2'); for (const q of [30, 84]) { const s2 = g.createRadialGradient(X + (q + 5) * cz, cy - 26 * cz, 0, X + (q + 5) * cz, cy - 26 * cz, 22 * cz); s2.addColorStop(0, 'rgba(255,70,50,.8)'); s2.addColorStop(1, 'rgba(255,70,50,0)'); pen.dot(g, X + (q + 5) * cz, cy - 26 * cz, 22 * cz, s2); pen.box(g, X + q * cz, cy - 32 * cz, 12 * cz, 8 * cz, 2, '#ff8d74'); } for (const q of [36, 78]) pen.box(g, X + q * cz, cy - 6 * cz, 14 * cz, 9 * cz, 2, '#23282e');
    /* 유리에 맺힌 빗방울: 와이퍼가 쓸고 간 뒤에 다시 맺힌다 */
    const piv = [[X - cw * .3, y1 + 4], [X + cw * .12, y1 + 4]], len = (y1 - y0) * (small ? .88 : .86), ang = q => -PI + .16 + q * 2.15, wet = run1 ? (u > T ? 1 - p * 1.6 : one && t <= T ? 1 : clamp(u / T, 0, 1)) : 1;
    for (let i = 0; i < 130; i++) { const rx = (i * 61 % 131) / 131, ry = (i * 37 % 127) / 127, x = X + cw * (rx - .5), y = mix(y0, y1, ry), swept = piv.some(q => hypot(x - q[0], y - q[1]) < len && y < q[1]); if (swept && (i * 17 % 100) / 100 > wet) continue; const r = (small ? 1.5 : 3) * (.6 + (i % 5) / 5); oval(g, x, y, r, r * 1.25, 'rgba(235,243,252,.62)'); pen.dot(g, x - r * .3, y - r * .3, r * .3, 'rgba(255,255,255,.95)'); }
    for (let i = 0; i < 26; i++) { const x = X + cw * ((i * 53 % 97) / 97 - .5), y = mix(y0 - 30, y1, ((i * 29 % 61) / 61 + (still ? .3 : m.t * 1.3)) % 1); pen.line(g, [[x, y], [x - 3, y + (small ? 9 : 22)]], 'rgba(240,246,255,.5)', small ? 1 : 1.6); }
    for (const q of piv) { const z = ang(a), e = [q[0] + cos(z) * len, q[1] + sin(z) * len]; pen.line(g, [q, [mix(q[0], e[0], .5), mix(q[1], e[1], .5)]], '#2b323a', small ? 3 : 6); pen.line(g, [[mix(q[0], e[0], .3), mix(q[1], e[1], .3)], e], '#171c21', small ? 2.4 : 5); }
    g.restore();
    pen.line(g, [...G, G[0]], '#2f3740', small ? 5 : 12);
    /* 계기판과 운전대 */
    pen.box(g, 0, y1 + (small ? 1 : 4), w, h, 0, '#3a434d'); pen.box(g, 0, y1 + (small ? 1 : 4), w, small ? 4 : 9, 0, '#4d5863');
    const wx = X - cw * .22, wy = y1 + (h - y1) * 1.5, wr = small ? 62 : 138; g.beginPath(); g.arc(wx, wy, wr, 0, 7); g.strokeStyle = '#20262c'; g.lineWidth = small ? 9 : 20; g.stroke(); g.beginPath(); g.arc(wx, wy, wr, PI * 1.1, PI * 1.9); g.strokeStyle = '#39424b'; g.lineWidth = small ? 3 : 7; g.stroke();
    veil(g, m, h);
    /* 축전기의 전압을 보여 주는 판 */
    const pw = small ? 116 : 214, ph = small ? 74 : 128, Px = B.x + B.w - pw - (small ? 2 : 6), Py = B.y + B.h - ph + (small ? 2 : 6), v = run1 ? (u < T ? M.volt(u, s.R, s.C) : 0) : 0, bx = Px + (small ? 12 : 22), bw = pw - (small ? 24 : 44), by = Py + ph * .52, bh = small ? 13 : 22;
    card(g, Px, Py, pw, ph);
    pen.text(g, small ? '축전기 전압' : '와이퍼 속 축전기의 전압', Px + pw / 2, Py + (small ? 14 : 24), small ? 13 : 15, {halo: 0, w: 600, c: CAP});
    pen.box(g, bx, by - bh / 2, bw, bh, bh / 2, '#e8ecf0'); if (v > .2) pen.box(g, bx, by - bh / 2, max(bh * .6, bw * v / 10), bh, bh / 2, CAP);
    const tx = bx + bw * .632; pen.line(g, [[tx, by - bh * .8], [tx, by + bh * .8]], TAUC, small ? 2 : 3); pen.text(g, small ? '6.3 V에 닦기' : '6.3 V가 되면 한 번 닦아요', Px + pw / 2, Py + ph - (small ? 13 : 24), small ? 13 : 15, {halo: 0, c: TAUC, w: 600});
    if (run1) pen.chip(g, u > T ? `${trim(T, 2)}초 만에 닦았어요` : `${num(u, 1)}초`, X, y0 + (small ? 18 : 40), small ? 14 : 20, {c: TIME, W: w});
    if (fs < 0) return x0;
  };

  const fill = {
    k: '충전', nick: '축전기 채우기', s: {t: 1, R: 10, C: 100}, b: {t: 1, R: 10, C: 100}, act: 't', cols: '1fr 1fr 1.1fr 1.15fr',
    n: {
      R: {i: 1, at: [0, 0], n: '저항', u: 'kΩ', min: 5, max: 30, step: 5, x0: 0, c: RES},
      C: {i: 1, at: [0, 1], n: '전기 용량', u: 'μF', min: 50, max: 200, step: 50, x0: 0, c: CAP},
      t: {i: 1, at: [1, 0], n: '닫은 뒤 지난 시간', u: '초', d: 1, min: 0, max: 6, step: .1, c: TIME, tag: () => ''},
      T: {at: [1, 1], n: '63%가 차는 시간 RC', u: '초', d: 2, fmt: v => trim(v, 2), c: TAUC, f: T1, lo: () => 0, e: s => `${tint(RES, num(s.R) + ' kΩ')} × ${tint(CAP, num(s.C) + ' μF')}`},
      q: {at: [2, .5], n: '모인 전하', u: 'μC', fmt: v => num(v), c: CH, f: Q, lo: () => 0, e: s => `${tint(CAP, num(s.C) + ' μF')} × ${num(Vc(s), 1)} V`},
      I: {at: [3, .5], n: '흐르는 전류', u: 'mA', d: 2, fmt: v => num(v, 2), c: CUR, t: CURT, f: I, lo: () => 0, e: s => `(10 V − ${num(Vc(s), 1)} V) ÷ ${tint(RES, num(s.R) + ' kΩ')}`},
    },
    l: [['R', 'T', '곱하면 시간'], ['C', 'T'], ['t', 'q'], ['T', 'q'], ['q', 'I', '찰수록 줄어요']],
    steps: [
      {
        k: '예상', h: '1초에 6.3 V까지 찼어요.<br>1초가 더 지나면 몇 V일까요?', p: '빈 축전기를 저항과 함께 10 V 전원에 잇고 스위치를 닫았어요. 축전기의 전압이 1초 만에 0에서 6.3 V가 됐어요.',
        s: {t: 1, R: 10, C: 100}, show: [], fix: 1, ui: {two: 1}, ask: ['10 V로 가득 찬다', '8.6 V까지 찬다', '6.3 V 그대로다'],
        a: {h: '2.3 V만 더 차서<br>8.6 V가 됐어요', show: ['q'], s: {t: 2}, ui: {two: 2}, p: ['같은 빠르기로 찬다면 그렇겠지요. 그런데 찰수록 천천히 차요.', '맞아요. 처음 1초에는 6.3 V, 다음 1초에는 2.3 V가 찼어요.', '아직 전원의 10 V보다 낮으니 더 차요. 다만 처음보다 훨씬 천천히 차요.']},
        go: '왜 느려질까요?',
      },
      {
        k: '남은 전압', h: '찰수록 전류를 미는<br>전압이 줄어요', p: '전원의 10 V를 축전기와 저항이 나눠 가져요. 축전기의 전압이 올라간 만큼 저항에 남는 전압이 줄어요. 전류를 미는 것은 저항에 남은 전압이에요.',
        s: {t: 1, R: 10, C: 100}, show: ['q'], lit: ['t', 'q'], fix: 1, ui: {lad: 1, auto: 1, nt: 1},
      },
      {
        k: '전류', h: '남은 전압이 절반이면<br>전류도 절반이에요', p: '저항은 10 kΩ 그대로예요. 닫는 순간에는 축전기가 비어서 10 V가 모두 저항에 걸리고 1 mA가 흘러요. 그 뒤로는 남은 전압을 따라 줄어요.',
        s: {t: 0, R: 10, C: 100}, b: {t: 0, R: 10, C: 100}, show: ['q', 'I'], lit: ['q', 'I'], fix: 1, ui: {trio: 1},
      },
      {
        k: '쌓기', h: '짧은 시간마다 들어온 전하를<br>쌓으면 곡선이 돼요', p: '전류에 시간을 곱하면 들어온 전하예요. 쌓일수록 다음 칸이 작아져요. 시간을 잘게 나눌수록 계단은 매끈한 곡선에 다가가요.',
        s: {t: 3, R: 10, C: 100}, b: {t: 3, R: 10, C: 100}, show: ['q', 'I'], lit: ['t', 'q', 'I'], fix: 1, ui: {stairs: 1},
      },
      {
        k: 'RC', h: 'RC초마다 비어 있던<br>곳의 63%가 차요', p: '10 kΩ × 100 μF은 1초예요. 1초마다 남은 자리의 63%를 채우니 63%, 86%, 95%로 다가가요. 5RC가 지나면 거의 다 차요. RC를 <b>시간 상수</b>라고 해요.',
        s: {t: 1, R: 10, C: 100}, show: ['T', 'q', 'I'], lit: ['R', 'C', 'T'], fix: 1, ui: {row: 1},
      },
      {
        k: '견주기', h: '저항이나 용량이 2배면<br>2배 오래 걸려요', p: '저항이 2배면 전류가 절반으로 흘러요. 용량이 2배면 같은 전압까지 전하를 2배 채워야 해요. 까닭은 달라도 걸리는 시간은 똑같이 2배예요.',
        s: {t: 1, R: 20, C: 100}, b: {t: 1, R: 10, C: 100}, act: 'R', show: ['T', 'q', 'I'], lit: ['R', 'C', 'T'], fix: 1, ui: {race: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.t < .05 ? '닫는 순간에는<br>전류가 가장 커요' : `${sec(s.t)}가 지나면<br>${num(Vc(s) * 10)}%가 차 있어요`), p: '그래프의 손잡이를 옆으로 끌면 시간이 흘러요. 주황 틈이 저항에 남은 전압이에요. <b>q = CV(1 − e<sup>−t/RC</sup>)</b>',
        s: {t: 1.5, R: 10, C: 100}, b: {t: 1.5, R: 10, C: 100}, ui: {chart: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '스위치를 막 닫은 순간<br>저항에는 몇 V가 걸릴까요?', p: '축전기는 비어 있고 전원은 10 V예요.',
            s: {t: 0, R: 10, C: 100}, b: {t: 0, R: 10, C: 100}, show: [], keep: 1, lit: [], fix: 1, ui: {lad: 1, q: 1}, after: {q: 0}, ask: ['0 V', '5 V', '10 V'], ok: 2,
            yes: '맞았어요. 10 V예요', yp: '빈 축전기의 전압은 0이라 10 V가 모두 저항에 걸려요. 전류는 10 V ÷ 10 kΩ = 1 mA로 가장 커요. 닫는 순간의 축전기는 그냥 도선과 같아요.',
            why: ['극판 사이가 끊겨 있어도 전하는 극판까지 가서 쌓여요. 빈 축전기의 전압은 몇 V일까요?', '둘이 똑같이 나눈 값이에요. 비어 있는 축전기도 전압을 가질까요?', ''],
          },
          {
            h: '축전기가 4 V일 때<br>전류는 몇 mA일까요?', p: '저항은 20 kΩ이고 전원은 10 V예요.',
            s: {t: 1.0217, R: 20, C: 100}, b: {t: 1.0217, R: 20, C: 100}, show: ['q'], fix: 1, ui: {lad: 1, q: 1}, after: {q: 0}, ask: ['0.2 mA', '0.3 mA', '0.5 mA'], ok: 1,
            yes: '맞았어요. 0.3 mA예요', yp: '저항에 남은 전압은 10 − 4 = 6 V예요. 6 V ÷ 20 kΩ = 0.3 mA예요.',
            why: ['축전기의 4 V를 저항으로 나눴어요. 저항에는 몇 V가 걸려 있을까요?', '', '닫는 순간의 전류예요. 축전기가 이미 4 V를 가져갔어요.'],
          },
          {
            h: '와이퍼가 3초 만에<br>움직이게 맞춰 보세요', p: '비가 조금 올 때 쉬엄쉬엄 닦는 와이퍼예요. 축전기가 63%까지 차면 한 번 닦고 비워요. 축전기는 150 μF이에요. 저항을 정하고 켜 보세요.',
            s: {t: 0, R: 10, C: 150}, b: {t: 0, R: 10, C: 150}, act: 'R', show: [], fix: ['t', 'C'], ui: {car: 1, wait: 1}, btn: '와이퍼 켜기', throw: m => T1(m.s) + 1.1, after: {wait: 0, ans: 1}, then: m => { m.t = 0; m.show = ['T']; },
            ok: m => m.s.R === 20, yes: '맞았어요. 20 kΩ이에요', yp: '저항 × 150 μF = 3초여야 해요. 3 ÷ 0.00015 = 20000, 20 kΩ이에요. 실제 자동차도 저항을 돌려서 쉬는 시간을 바꿨어요.',
            no: ({s}) => `${trim(T1(s), 2)}초 만에 닦았어요. ${T1(s) < 3 ? '더 천천히 차게' : '더 빨리 차게'} 해 보세요.`,
          },
        ],
      },
    ],
    tick(m, e) {
      const {mem, s, ui} = m;
      if (ui.auto && !m.tw) { const t = loopT(m, 5, .9); if (t !== s.t) { s.t = t; m.dirty = true; } }
      const v = Vc(s), k = m.small ? 40 : 88;
      mem.d = (mem.d || 0) + (ui.two === 1 ? 0 : (10 - v) / s.R * k * e);
      if (ui.race) { const t = max(0, m.t % 7 - .6); [[1, 1], [2, 1], [1, 2]].forEach(([r, c], i) => { mem['d' + i] = (mem['d' + i] || 0) + (t > 0 ? exp(-t / r / c) / r : 0) * (m.small ? 60 : 120) * e; }); }
    },
    knobs(m) { if (!m.ui.k) return []; const P = split(m, .45)[1], {X, Y} = G1(m, P); return [{id: 't', x: X(m.s.t), y: Y(Vc(m.s)), r: 40}]; },
    pull(m, id, x) { const P = split(m, .45)[1]; m.set({t: clamp(round(G1(m, P).inv(x) * 10) / 10, 0, 6)}, 't'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m;
      if (ui.car) return car(g, w, h, m);
      if (ui.row) return row(g, w, h, m);
      if (ui.race) return race(g, w, h, m);
      if (ui.trio) { plain(g, w, h, m); return trio(g, m); }
      if (ui.stairs) { plain(g, w, h, m); return stairs(g, m); }
      bench(g, w, h, m);
      const [L, P] = split(m, ui.chart ? .45 : small ? .5 : .52), t = s.t, v = Vc(s), i = (10 - v) / 10;
      const G = rig(g, m, L, {v, i: ui.two === 1 ? 0 : i, d: m.mem.d, open: 0, R: s.R, C: s.C, long: s.R > 15});
      if (!ui.two && !ui.q) { const l = (small ? 34 : 74) * i, y = G.yT + (small ? 18 : 34); pen.arrow(g, G.rx - l / 2, y, G.rx + l / 2, y, CUR, small ? 3.6 : 7); if (!small) pen.text(g, `${num((10 - v) / s.R, 2)} mA`, G.rx, y + 24, 17, {c: CURT, w: 600}); }
      if (ui.lad) { ladder(g, m, P, v, {q: ui.q}); if (ui.auto) pen.chip(g, `${num(t, 1)}초`, (G.xl + G.xr) / 2 + (small ? 4 : 0), G.yB - (small ? 16 : 30), small ? 13.5 : 18, {c: TIME, W: w}); }
      if (ui.chart) { chart(g, m, P, s, {tau: 1, ghost: 1}); for (const k of fill.knobs(m)) pen.knob(g, k.x, k.y, TIME, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14); }
      if (ui.two) {
        /* 1초와 2초의 전압 */
        const px = small ? 13 : 17, y1 = P.y + P.h - (small ? 26 : 50), H = P.h - (small ? 54 : 108), Y = q => y1 - H * q / 10, bw = small ? 38 : 84, a = ui.two === 2 ? ease(s.t - 1) : 0, v2 = Vc({...s, t: max(1, s.t)}), v1 = M.volt(1, 10, 100), xa = P.x + P.w * .3, xb = P.x + P.w * .72;
        card(g, P.x, P.y, P.w, P.h);
        pen.line(g, [[P.x + (small ? 8 : 20), Y(10)], [P.x + P.w - (small ? 8 : 20), Y(10)]], '#8fa7cf', small ? 1.8 : 2.6, [7, 5]); pen.text(g, '전원 10 V', P.x + P.w / 2, Y(10) - (small ? 11 : 18), px, {halo: 0, c: '#3d5a94', w: 600});
        pen.line(g, [[P.x + 10, y1], [P.x + P.w - 10, y1]], '#8b97a2', 1.8);
        pen.box(g, xa - bw / 2, Y(v1), bw, v1 * H / 10, 3, CAP); pen.text(g, '6.3 V', xa, Y(v1 / 2), px + (small ? 1 : 4), {halo: 0, c: '#fff', w: 600});
        pen.box(g, xb - bw / 2, Y(v1), bw, v1 * H / 10, 3, 'rgba(31,127,76,.5)');
        if (ui.two === 2) { pen.box(g, xb - bw / 2, Y(v2), bw, (v2 - v1) * H / 10, 3, CAP); if (a > .9) { pen.text(g, `+${num(v2 - v1, 1)}`, xb, Y((v1 + v2) / 2), px, {halo: 0, c: '#fff', w: 600}); pen.text(g, `${num(v2, 1)} V`, xb, Y(v1 / 2), px + (small ? 1 : 4), {halo: 0, c: '#fff', w: 600}); } }
        else { edge(g, xb - bw / 2, Y(10), bw, (10 - v1) * H / 10, 3, CAP, 2, [6, 5]); pen.text(g, '?', xb, Y((10 + v1) / 2), small ? 20 : 32, {halo: 0, c: CAP, w: 600}); }
        pen.text(g, '1초', xa, y1 + (small ? 12 : 24), px, {halo: 0, c: TIME, w: 600}); pen.text(g, '2초', xb, y1 + (small ? 12 : 24), px, {halo: 0, c: TIME, w: 600});
      }
      if (fs < 0) return;
    },
  };

  /* ══ 2. 방전 ══ */
  const BODY = '#8a5a34', VOLT = C.blue, HALF = C.plum;
  const Vl = s => M.left(s.t, s.R), Am = s => M.amp(s.t, s.R), W = s => M.given(s.t, s.R), Hf = s => M.half(s.R);
  const HALF1 = M.half(50);   // 약 3.5 ms
  const ms = v => `${trim(v, 1)} ms`;
  /* 훈련용 인형(위에서 본 모습)과 제세동기. k 는 지금 전류의 몫 */
  const doll = (g, m, B, k, v) => {
    const {small} = m, z = min(B.w / (small ? 346 : 520), B.h / 430), cx = B.x + B.w * .5, cy = B.y + B.h * .5, X = a => cx + (a - (small ? 173 : 260)) * z, Y = b => cy + (b - 215) * z;
    /* 매트 */
    g.save(); g.shadowColor = 'rgba(60,45,110,.2)'; g.shadowBlur = 12 * z + 3; g.shadowOffsetY = 4; pen.box(g, X(8), Y(20), 330 * z, 392 * z, 22 * z, '#8fb3cf'); g.restore(); pen.box(g, X(18), Y(30), 310 * z, 372 * z, 16 * z, '#a3c3db'); for (const q of [140, 260]) pen.line(g, [[X(24), Y(q)], [X(322), Y(q)]], 'rgba(80,120,150,.25)', 2 * z + .5);
    /* 몸통: 머리는 위 */
    const skin = '#e9c3a3', dark = '#d9ad8a';
    pen.box(g, X(150), Y(120), 46 * z, 44 * z, 8 * z, dark); oval(g, X(173), Y(82), 42 * z, 50 * z, skin); g.beginPath(); g.ellipse(X(173), Y(72), 43 * z, 42 * z, 0, PI, 0); g.fillStyle = '#6b5443'; g.fill();
    for (const q of [-1, 1]) { pen.line(g, [[X(173 + q * 22), Y(88)], [X(173 + q * 9), Y(88)]], '#7a5a45', 2.4 * z + .5); oval(g, X(173 + q * 43), Y(86), 6 * z, 11 * z, dark); } pen.line(g, [[X(173), Y(92)], [X(171), Y(104)]], dark, 3 * z + .5); pen.line(g, [[X(163), Y(115)], [X(183), Y(115)]], '#b06a5c', 3 * z + .5);
    g.beginPath(); g.moveTo(X(60), Y(196)); g.quadraticCurveTo(X(70), Y(152), X(136), Y(148)); g.lineTo(X(210), Y(148)); g.quadraticCurveTo(X(276), Y(152), X(286), Y(196)); g.lineTo(X(274), Y(384)); g.quadraticCurveTo(X(173), Y(398), X(72), Y(384)); g.closePath(); g.fillStyle = skin; g.fill();
    for (const q of [-1, 1]) { g.beginPath(); g.ellipse(X(173 + q * 100), Y(206), 20 * z, 34 * z, 0, 0, 7); g.fillStyle = dark; g.fill(); pen.line(g, Array.from({length: 9}, (_, i) => [X(173 + q * (12 + i * 8)), Y(252 + 18 * sin(i / 8 * PI))]), 'rgba(170,110,80,.4)', 2.4 * z + .4); }
    pen.line(g, [[X(173), Y(180)], [X(173), Y(262)]], 'rgba(170,110,80,.35)', 2.4 * z + .4); pen.box(g, X(72), Y(364), 202 * z, 26 * z, 6 * z, '#51677c');
    /* 두 패드를 지나는 전류 */
    const pa = [X(112), Y(206)], pb = [X(240), Y(310)];
    if (k > .01) { const c = [X(180), Y(258)], s = g.createRadialGradient(...c, 0, ...c, 120 * z); s.addColorStop(0, `rgba(255,170,50,${.62 * k})`); s.addColorStop(1, 'rgba(255,170,50,0)'); pen.dot(g, ...c, 120 * z, s); for (const d of [-46, 0, 46]) { const p = Array.from({length: 17}, (_, i) => { const u = i / 16; return [mix(pa[0], pb[0], u) + d * z * sin(u * PI) * .62, mix(pa[1], pb[1], u) - d * z * sin(u * PI) * .76]; }); pen.line(g, p, `rgba(217,100,12,${.25 + .6 * k})`, (2 + 6 * k) * z + .6); run(g, p, still ? 0 : m.mem.d || 0, (small ? .6 : 0) + 4 * z, (small ? 46 : 34) * z, CUR); } }
    const pad = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.shadowColor = 'rgba(60,40,30,.3)'; g.shadowBlur = 5; pen.box(g, -30 * z, -38 * z, 60 * z, 76 * z, 14 * z, '#fdfdfe'); g.shadowBlur = 0; edge(g, -24 * z, -32 * z, 48 * z, 64 * z, 10 * z, '#9db6cc', 1.6 * z + .4); pen.area(g, [[4 * z, -20 * z], [-12 * z, 4 * z], [-1 * z, 4 * z], [-6 * z, 22 * z], [12 * z, -4 * z], [1 * z, -4 * z], [9 * z, -20 * z]], '#e0982b'); g.restore(); };
    const box = small ? [X(224), Y(34)] : [X(364), Y(150)], wire = (p, y, c) => { g.beginPath(); g.moveTo(...p); if (small) g.bezierCurveTo(p[0] + 10, p[1] - 30, box[0] + 6 + y * .1, box[1] + 90, box[0] + 6 + y * .1, box[1] + 40); else g.bezierCurveTo(p[0] + 40 * z, p[1] - 60 * z, X(330), Y(y), box[0] + 4, Y(y)); g.strokeStyle = c; g.lineWidth = 5 * z + .8; g.setLineDash([]); g.lineCap = 'round'; g.stroke(); };
    wire([pa[0] + 14 * z, pa[1] - 30 * z], 190, '#c8402f'); wire([pb[0] + 18 * z, pb[1] - 26 * z], small ? 320 : 232, '#3d4a56'); pad(...pa, -.35); pad(...pb, .25);
    /* 제세동기. 폰에서는 매트 위 머리 옆에 작게 */
    const [bx, by] = box, bw = (small ? 108 : 150) * z, bh = (small ? 116 : 206) * z, on = k > .01, sh = (small ? 48 : 74) * z, sx = small ? 3 : 20 * z, sy = small ? 4 : 22 * z, hx = bx + bw / 2, hy = by + (small ? 86 : 146) * z, hr = (small ? 19 : 29) * z;
    g.save(); g.shadowColor = 'rgba(60,45,110,.3)'; g.shadowBlur = 10; g.shadowOffsetY = 4; pen.box(g, bx, by, bw, bh, 18 * z, '#e27a2e'); g.restore();
    if (!small) { pen.box(g, bx + 10 * z, by + 10 * z, bw - 20 * z, bh - 20 * z, 12 * z, '#f4f1ec'); pen.box(g, bx + 48 * z, by - 15 * z, 54 * z, 18 * z, 8 * z, '#c4621d'); }
    pen.box(g, bx + sx, by + sy, bw - sx * 2, sh, 6 * z, '#17242c'); pen.text(g, small ? num(round(v)) : `${num(round(v))} V`, hx, by + sy + sh / 2, max(13, 24 * z), {halo: 0, c: '#8ff0b4', w: 600});
    if (on) pen.dot(g, hx, hy, hr * 1.38, `rgba(255,${small ? 214 : 150},${small ? 150 : 50},${.28 + .5 * k})`); pen.dot(g, hx, hy, hr, on ? '#e8542f' : '#d5863e'); pen.area(g, [[5, -19], [-12, 4], [-1, 4], [-6, 20], [12, -4], [1, -4], [8, -19]].map(([a, b]) => [hx + a * hr / 29, hy + b * hr / 29]), '#fff');
    if (!small) pen.text(g, '훈련용 인형', X(173), Y(412) + 18, 14, {c: C.soft, w: 600});
    return {z, X, Y};
  };
  const G2 = (m, P, top = 2000, TM = 25) => { const {small} = m, l = small ? 40 : 74, t = small ? 25 : 46, b = small ? 34 : 54, W = P.w - l - (small ? 12 : 28); return {X: v => P.x + l + W * v / TM, Y: v => P.y + P.h - b - (P.h - t - b) * v / top, inv: x => (x - P.x - l) / W * TM, TM, top}; };
  const frame = (g, m, P, G, o) => {
    const {small} = m, {X, Y, TM, top} = G, px = small ? 13 : 15;
    card(g, P.x, P.y, P.w, P.h);
    for (const v of o.ys) { pen.line(g, [[X(0), Y(v)], [X(TM), Y(v)]], '#e7e4f1', 1.2); pen.text(g, small || !o.yu ? `${v}` : `${v} ${o.yu}`, X(0) - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const t of o.xs) { pen.line(g, [[X(t), Y(0)], [X(t), Y(0) + 5]], '#8b97a2', 1.4); pen.text(g, `${t}`, X(t), Y(0) + (small ? 11 : 17), px, {halo: 0, c: C.soft}); }
    pen.line(g, [[X(0), P.y + (small ? 20 : 36)], [X(0), Y(0)], [X(TM) + 6, Y(0)]], '#8b97a2', 1.8);
    pen.text(g, o.yn, P.x + (small ? 7 : 16), P.y + (small ? 11 : 20), px, {al: 'left', halo: 0, c: o.yc, w: 600}); pen.text(g, '시간 (ms)', P.x + P.w - (small ? 8 : 18), P.y + P.h - (small ? 9 : 15), px, {al: 'right', halo: 0, c: TIME, w: 600});
    return top;
  };
  /* 접선: 지금 빠르기로 계속 흐른다면 RC 뒤에 바닥 */
  const tangent = (g, m) => {
    const {small, w} = m, B = room(m), P = {...B}, G = G2(m, P, 2000, 20), {X, Y} = G, u = m.s.t, v = M.left(u, 50), px = small ? 13 : 17;
    frame(g, m, P, G, {ys: [1000, 2000], yu: 'V', xs: [5, 10, 15, 20], yn: small ? '남은 전압 (V)' : '남은 전압', yc: VOLT});
    curve(g, t => [X(t), Y(M.left(t, 50))], 0, 20, VOLT, small ? 3 : 5, 90);
    pen.area(g, [[X(u), Y(v)], [X(u + 5), Y(0)], [X(u), Y(0)]], 'rgba(160,58,148,.13)');
    pen.line(g, [[X(u), Y(v)], [X(u + 5), Y(0)]], HALF, small ? 2.4 : 4); pen.line(g, [[X(u), Y(v)], [X(u), Y(0)]], HALF, small ? 1.4 : 2, [5, 4]);
    pen.dot(g, X(u), Y(v), small ? 5 : 8.5, HALF); pen.span(g, X(u), Y(0) - (small ? 7 : 12), X(u + 5), Y(0) - (small ? 7 : 12), HALF, small ? 2 : 3, small ? 4 : 6);
    if (small) pen.text(g, 'RC = 5 ms', max(X(u + 2.5), P.x + 42), P.y + P.h - 9, px, {halo: 0, c: HALF, w: 600}); else pen.text(g, 'RC = 5 ms', X(u) + 12, Y(0) - 31, 16, {al: 'left', halo: 4, c: HALF, w: 600});
    pen.chip(g, `${num(v)} V, ${num(v / 50, 1)} A`, X(u) + (small ? 12 : 22), Y(v) - (small ? 14 : 22), px, {al: 'left', c: CURT, W: w});
    /* 전류의 크기: 두 화살표가 함께 준다 */
    const xa = P.x + P.w - (small ? 104 : 300), ya = P.y + (small ? 30 : 74), l = small ? 90 : 250;
    [['남은 전압', VOLT, VOLT], ['흐르는 전류', CUR, CURT]].forEach(([n, c, t], i) => { const y = ya + i * (small ? 36 : 66); pen.text(g, n, xa, y, small ? 13 : 16, {al: 'left', halo: 0, c: t, w: 600}); pen.box(g, xa, y + (small ? 8 : 15), l, small ? 8 : 15, 4, '#eceaf3'); pen.box(g, xa, y + (small ? 8 : 15), max(2, l * v / 2000), small ? 8 : 15, 4, c); });
  };
  /* 같은 시간마다 절반: 전압 막대와 방사성 원자핵 */
  const halves = (g, m) => {
    const {small} = m, B = room(m), [P, N] = split(m, small ? .6 : .6), px = small ? 13 : 16, n = 5, on = still ? 4 : min(4, floor((m.t % 9) / 1.4)), cw = (P.w - (small ? 14 : 50)) / n, y1 = P.y + P.h - (small ? 27 : 52), H = P.h - (small ? 60 : 118);
    card(g, P.x, P.y, P.w, P.h); card(g, N.x, N.y, N.w, N.h);
    pen.text(g, small ? '남은 전압' : '축전기에 남은 전압', P.x + P.w / 2, P.y + (small ? 13 : 24), px, {halo: 0, c: VOLT, w: 600});
    for (let i = 0; i < n; i++) {
      const x = P.x + (small ? 7 : 25) + cw * i, v = 2000 / 2 ** i, hh = H * v / 2000, see = i <= on;
      pen.box(g, x + cw * .13, y1 - hh, cw * .74, hh, 3, see ? (i === on ? VOLT : '#a9c0e6') : '#eef0f5');
      if (see) pen.text(g, small ? `${v}` : `${v} V`, x + cw / 2, y1 - hh - (small ? 9 : 16), px, {halo: 0, c: VOLT, w: 600});
      pen.text(g, i ? (small ? `${trim(i * 3.5)}` : `${trim(i * 3.5)} ms`) : '0', x + cw / 2, y1 + (small ? 12 : 22), px, {halo: 0, c: TIME, w: 600});
      if (see && i) pen.text(g, '½', x, y1 - hh - (small ? 26 : 44), small ? 13 : 18, {c: HALF, w: 600});
    }
    pen.line(g, [[P.x + 8, y1], [P.x + P.w - 8, y1]], '#8b97a2', 1.8);
    pen.text(g, small ? '방사성 원자핵' : '남아 있는 방사성 원자핵', N.x + N.w / 2, N.y + (small ? 13 : 24), px, {halo: 0, c: '#7d5600', w: 600});
    const a = min(N.w * .84, N.h - (small ? 58 : 124)) / 8, x0 = N.x + N.w / 2 - a * 3.5, y0 = N.y + (small ? 32 : 58) + a / 2, left = 64 / 2 ** on;
    for (let i = 0; i < 64; i++) { const x = x0 + (i % 8) * a, y = y0 + floor(i / 8) * a, k = (i * 29 + 11) % 64 < left; pen.dot(g, x, y, a * .36, k ? '#d9a514' : '#edeef2'); if (k) pen.dot(g, x - a * .1, y - a * .11, a * .1, 'rgba(255,255,255,.8)'); }
    pen.text(g, `${left}개`, N.x + N.w / 2, N.y + N.h - (small ? 13 : 26), small ? 15 : 21, {halo: 0, c: '#7d5600', w: 600});
    if (B.w < 0) return;
  };
  /* 전류 그래프의 넓이는 모여 있던 전하 */
  const areas = (g, m) => {
    const {small, w} = m, B = room(m), G = G2(m, B, 40, 30), {X, Y} = G, px = small ? 13 : 17, u = still ? 30 : 30 * ease((m.t % 7) / 4.6), f = R => t => M.amp(t, R);
    frame(g, m, B, G, {ys: [20, 40], yu: 'A', xs: [10, 20, 30], yn: small ? '몸을 지나는 전류 (A)' : '몸을 지나는 전류', yc: CURT});
    for (const [R, c, a] of [[100, HALF, 'rgba(160,58,148,.22)'], [50, CUR, 'rgba(217,100,12,.26)']]) { const p = Array.from({length: 81}, (_, i) => [X(u * i / 80), Y(f(R)(u * i / 80))]); pen.area(g, [[X(0), Y(0)], ...p, [X(u), Y(0)]], a); pen.line(g, p, c, small ? 3 : 5); }
    pen.chip(g, small ? '50 Ω: 높고 짧게' : '50 Ω: 40 A에서 짧게', X(small ? 3 : 2.3), Y(33), px, {al: 'left', c: CURT, W: w}); pen.chip(g, small ? '100 Ω: 낮고 길게' : '100 Ω: 20 A에서 길게', X(small ? 9 : 9), Y(small ? 14 : 13), px, {al: 'left', c: HALF, W: w});
    if (u > 29) pen.chip(g, small ? '넓이는 둘 다 0.2 C' : '두 넓이는 모두 0.2 C, 모여 있던 전하예요', X(29.6), Y(small ? 23.5 : 24.5), px, {al: 'right', c: CH, W: w});
  };
  /* 1 ms 마다 낸 열을 쌓아 200 J */
  const heatup = (g, m) => {
    const {small, w} = m, [P, N] = split(m, small ? .64 : .66), G = G2(m, P, 80, 15), {X, Y} = G, px = small ? 13 : 16, n = 15, on = still ? n : min(n, (m.t % 9) / .4), y1 = N.y + N.h - (small ? 26 : 48), H = N.h - (small ? 56 : 108), k = H / 200;
    frame(g, m, P, G, {ys: [40, 80], yu: 'kW', xs: [5, 10, 15], yn: small ? '열이 나는 빠르기 (kW)' : '몸에 전해지는 빠르기', yc: HEAT});
    card(g, N.x, N.y, N.w, N.h);
    const bw = small ? 40 : 88, cx = N.x + N.w * (small ? .5 : .44); pen.box(g, cx - bw / 2, y1 - H, bw, H, 3, '#f1eef7');
    let y = y1;
    for (let i = 0; i < n; i++) {
      const E = M.given(i + 1, 50) - M.given(i, 50), a = clamp(on - i, 0, 1), c = `rgba(210,69,58,${.95 - .05 * i})`; if (a <= 0) break;
      g.fillStyle = c; g.fillRect(X(i) + .6, Y(E), X(i + 1) - X(i) - 1.2, Y(0) - Y(E)); const d = E * k * ease(a); g.fillRect(cx - bw / 2, y - d + .5, bw, max(.4, d - .8)); y -= d;
      if (i < 2 && a > .6) pen.text(g, `${num(E)} J`, X(i + 1.35), Y(E) + (small ? 3 : 5), px, {al: 'left', c: HEAT, w: 600});
    }
    curve(g, t => [X(t), Y(M.amp(t, 50) ** 2 * 50 / 1000)], 0, 15, HEAT, small ? 2 : 3.4);
    const sum = on >= n ? 200 : M.given(floor(on), 50);
    pen.line(g, [[cx - bw * .7, y1 - H], [cx + bw * .7, y1 - H]], HALF, small ? 2 : 3, [6, 4]); pen.text(g, '200 J', cx, y1 - H - (small ? 11 : 18), px, {halo: 0, c: HALF, w: 600});
    pen.line(g, [[N.x + 8, y1], [N.x + N.w - 8, y1]], '#8b97a2', 1.8); pen.text(g, small ? '합' : '모두 더하면', cx, y1 + (small ? 12 : 22), px, {halo: 0, c: C.soft, w: 600});
    if (!small && sum > 20) pen.text(g, `${num(sum)} J`, cx, y1 - sum * k / 2, 19, {halo: 0, c: '#fff', w: 600});
    if (w < 0) return;
  };
  /* 남은 전압 그래프 */
  const decay = (g, m, P, s, o = {}) => {
    const {small, w, b} = m, G = G2(m, P), {X, Y, TM} = G, px = small ? 13 : 16, to = o.to ?? s.t, f = t => M.left(t, s.R);
    frame(g, m, P, G, {ys: [1000, 2000], yu: 'V', xs: [5, 10, 15, 20, 25], yn: small ? '남은 전압 (V)' : '남은 전압', yc: VOLT});
    if (s.R !== b.R && o.ghost) curve(g, t => [X(t), Y(M.left(t, b.R))], 0, TM, '#a3adb7', small ? 1.8 : 2.8, 80, [6, 5]);
    if (!o.hide) curve(g, t => [X(t), Y(f(t))], 0, TM, 'rgba(35,96,196,.32)', small ? 2 : 3, 90);
    const p = Array.from({length: 60}, (_, i) => [X(to * i / 59), Y(f(to * i / 59))]); pen.area(g, [[X(0), Y(0)], ...p, [X(to), Y(0)]], 'rgba(35,96,196,.13)'); pen.line(g, p, VOLT, small ? 3 : 5);
    pen.dot(g, X(to), Y(f(to)), small ? 4.8 : 8, VOLT);
    for (const [t, v, q] of o.marks || []) { pen.line(g, [[X(t), Y(0)], [X(t), Y(v)], [X(0), Y(v)]], HALF, small ? 1.5 : 2.2, [5, 4]); pen.dot(g, X(t), Y(v), small ? 4 : 6.5, HALF); pen.chip(g, q, X(t) + (small ? 7 : 14), Y(v) - (small ? 12 : 16), px, {al: 'left', c: HALF, W: w}); }
    return G;
  };
  /* 전지가 준 네모와 저장된 세모. ans 면 저항이 작을 때의 전류도 보여 준다 */
  const half10 = (g, m) => {
    const {small, w, ui} = m, [P, N] = split(m, small ? .5 : .5), px = small ? 13 : 16, sheet = (Z, nm, R, see) => {
      const l = small ? 28 : 56, X = q => Z.x + l + (Z.w - l - (small ? 10 : 24)) * q, Y = v => Z.y + Z.h - (small ? 26 : 50) - (Z.h - (small ? 58 : 118)) * v;
      card(g, Z.x, Z.y, Z.w, Z.h); pen.text(g, nm, Z.x + Z.w / 2, Z.y + (small ? 14 : 28), small ? 14 : 18, {halo: 0, c: RES, w: 600});
      pen.area(g, [[X(0), Y(0)], [X(1), Y(1)], [X(1), Y(0)]], 'rgba(31,127,76,.4)'); pen.area(g, [[X(0), Y(0)], [X(0), Y(1)], [X(1), Y(1)]], see ? 'rgba(210,69,58,.34)' : 'rgba(150,160,175,.2)');
      pen.line(g, [[X(0), Y(1)], [X(1), Y(1)], [X(1), Y(0)]], '#3d5a94', small ? 2 : 3); pen.line(g, [[X(0), Y(0)], [X(1), Y(1)]], CAP, small ? 2.6 : 4); pen.line(g, [[X(0), Y(1.08)], [X(0), Y(0)], [X(1) + 4, Y(0)]], '#8b97a2', 1.8);
      pen.text(g, small ? '저장 5' : '저장된 5 mJ', X(.67), Y(.26), px, {c: '#165c37', w: 600, halo: 3}); pen.text(g, see ? (small ? '열 5' : '열 5 mJ') : '?', X(.3), Y(.74), see ? px : small ? 20 : 34, {c: HEAT, w: 600, halo: see ? 3 : 0});
      pen.text(g, small ? '10' : '10 V', X(0) - (small ? 4 : 8), Y(1), px, {al: 'right', halo: 0, c: '#3d5a94'}); pen.text(g, small ? '전하 1 mC' : '옮긴 전하 1 mC', X(.5), Y(0) + (small ? 12 : 24), px, {halo: 0, c: CH, w: 600});
      return R;
    };
    sheet(P, '저항 10 kΩ', 10, 1); sheet(N, '저항 1 kΩ', 1, ui.ans);
    if (ui.ans && !still) { const t = m.t % 5, dot = (Z, T) => { const l = small ? 28 : 56, k = 1 - exp(-max(0, t - .5) / T); pen.dot(g, Z.x + l + (Z.w - l - (small ? 10 : 24)) * k, Z.y + Z.h - (small ? 26 : 50) - (Z.h - (small ? 58 : 118)) * k, small ? 5 : 8, CAP); }; dot(P, 1); dot(N, .1); }
    if (w < 0) return;
  };

  const drain = {
    k: '방전', nick: '심장 제세동기', s: {t: 5, R: 50}, b: {t: 5, R: 50}, act: 't', cols: '1fr 1fr 1.1fr 1.15fr', fork: 'v',
    n: {
      t: {i: 1, at: [0, 0], n: '방전한 시간', u: 'ms', d: 1, fmt: v => trim(v, 1), min: 0, max: 25, step: .5, c: TIME, tag: () => ''},
      R: {i: 1, at: [0, 1], n: '몸의 저항', u: 'Ω', min: 30, max: 120, step: 10, x0: 0, c: BODY},
      H: {at: [1, 1], n: '절반이 되는 시간', u: 'ms', d: 1, fmt: v => num(v, 1), c: HALF, f: Hf, lo: () => 0, e: s => `0.69 × ${tint(BODY, num(s.R) + ' Ω')} × 100 μF`},
      v: {at: [2, .5], n: '남은 전압', u: 'V', fmt: v => num(v), c: VOLT, f: Vl, lo: () => 0, e: s => `2000 V의 ${num(Vl(s) / 20, Vl(s) < 200 ? 1 : 0)}%`},
      I: {at: [3, 0], n: '흐르는 전류', u: 'A', d: 1, fmt: v => num(v, 1), c: CUR, t: CURT, f: Am, lo: () => 0, e: s => `${tint(VOLT, num(Vl(s)) + ' V')} ÷ ${tint(BODY, num(s.R) + ' Ω')}`},
      W: {at: [3, 1], n: '전해진 에너지', u: 'J', fmt: v => num(v), c: HEAT, f: W, lo: () => 0, hi: () => 215, e: s => `200 J − ${num(200 - W(s))} J`},
    },
    l: [['t', 'v', '흐른 만큼 줄어요'], ['R', 'H', '클수록 천천히'], ['H', 'v'], ['v', 'I'], ['v', 'W']],
    steps: [
      {
        k: '예상', h: '약 3.5 ms에 절반이 됐어요.<br>7 ms에는 몇 V일까요?', p: '심장 제세동기는 축전기에 모은 전하를 가슴으로 흘려 심장의 박자를 되찾게 해요. 2000 V로 채운 축전기를 이었더니 3.5 ms 만에 1000 V가 됐어요. ms는 1000분의 1초예요.',
        s: {t: HALF1, R: 50}, b: {t: HALF1, R: 50}, show: [], fix: 1, ui: {doll: 1, g: 1, guess: 1}, ask: ['0 V', '250 V', '500 V'],
        a: {h: '다시 절반인<br>500 V가 남아요', show: ['v'], s: {t: HALF1 * 2}, ui: {doll: 1, g: 1, m2: 1}, p: ['처음처럼 1000 V가 더 줄면 그렇지요. 그런데 남은 것이 줄면 빠져나가는 빠르기도 줄어요.', '줄어드는 쪽은 맞지만 너무 많이 줄었어요. 같은 시간에는 언제나 절반씩 줄어요.', '맞아요. 1000 V가 주는 것이 아니라 절반이 줄어요. 왜 그럴까요?']},
        go: '왜 절반일까요?',
      },
      {
        k: '기울기', h: '남은 전압이 줄면<br>빠져나가는 빠르기도 줄어요', p: '전류는 남은 전압에 비례해요. 그 빠르기로 계속 흐르면 자주색 선처럼 5 ms 뒤에 바닥나요. 그런데 곧 느려지니 어느 점에서 그어도 늘 5 ms 뒤를 가리켜요.',
        s: {t: 3, R: 50}, b: {t: 3, R: 50}, show: ['v', 'I'], lit: ['v', 'I'], fix: 1, ui: {tan: 1, nt: 1},
      },
      {
        k: '절반씩', h: '같은 시간마다<br>같은 비율로 줄어요', p: '약 3.5 ms가 지날 때마다 남은 것의 절반이 돼요. 방사성 원자핵이 반감기마다 절반씩 남는 것과 똑같은 꼴이에요. 절반이 되는 시간은 <b>0.69RC</b>예요.',
        s: {t: HALF1 * 2, R: 50}, b: {t: HALF1 * 2, R: 50}, show: ['H', 'v', 'I'], lit: ['R', 'H', 'v'], fix: 1, ui: {halves: 1},
      },
      {
        k: '넓이', h: '저항이 2배면 절반의 전류가<br>2배 오래 흘러요', p: '전류 그래프의 넓이는 흘러 나간 전하예요. 높고 짧거나 낮고 길어도 넓이는 똑같이 0.2 C이에요. 모여 있던 전하가 같으니까요.',
        s: {t: HALF1 * 2, R: 100}, b: {t: HALF1 * 2, R: 50}, act: 'R', show: ['H', 'v', 'I'], lit: ['R', 'H', 'I'], fix: 1, ui: {area: 1},
      },
      {
        k: '에너지', h: '조금씩 낸 에너지를 쌓으면<br>저장했던 200 J이에요', p: '1 ms마다 몸에 전해진 에너지를 막대로 그렸어요. 처음 1 ms에 거의 66 J이 가고 점점 줄어요. 모두 쌓으면 ½ × 100 μF × (2000 V)² = 200 J이에요.',
        s: {t: 15, R: 50}, b: {t: 15, R: 50}, show: ['H', 'v', 'I', 'W'], lit: ['v', 'I', 'W'], fix: 1, ui: {heat: 1},
      },
      {
        k: '합치기', h: '5 ms면 에너지의<br>86%가 전해져요', p: '남은 전압은 2000 V의 37%인 736 V, 전류는 736 ÷ 50 = 14.7 A예요. 에너지는 전압의 제곱을 따르니 14%인 27 J만 남아요. 실제 기기는 도중에 전류의 방향을 한 번 뒤집어요.',
        s: {t: 5, R: 50}, b: {t: 5, R: 50}, fix: 1, ui: {doll: 1, sum: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.t < .3 ? '이은 순간에는<br>전류가 가장 커요' : `${ms(s.t)} 뒤에는<br>${num(Vl(s))} V가 남아요`), p: '그래프의 손잡이를 옆으로 끌어 보세요. 몸의 저항은 사람마다 달라서 실제 기기는 저항을 재고 시간을 맞춰요. <b>V = V₀e<sup>−t/RC</sup></b>',
        s: {t: 6, R: 80}, b: {t: 6, R: 50}, ui: {doll: 1, g: 1, k: 1, ghost: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '저항을 10분의 1로 줄이면<br>열로 새는 에너지는요?', p: '빈 축전기를 10 V로 가득 채우면 전원이 1 mC × 10 V = 10 mJ을 주고, 축전기에는 5 mJ이 저장돼요. 저항이 10 kΩ일 때 나머지 5 mJ은 열이 됐어요.',
            s: {t: 0, R: 50}, b: {t: 0, R: 50}, show: [], keep: 1, lit: [], fix: 1, ui: {ten: 1}, after: {ans: 1}, then: m => { m.t = 0; }, ask: ['0.5 mJ', '5 mJ 그대로', '50 mJ'], ok: 1,
            yes: '맞았어요. 5 mJ 그대로예요', yp: '저항이 작으면 전류가 10배지만 시간은 10분의 1이에요. 전원이 준 네모의 절반은 언제나 열이 돼요. 10 mJ − 5 mJ = 5 mJ이에요.',
            why: ['저항이 작으면 전류가 커져요. 전원이 준 10 mJ과 저장된 5 mJ은 달라졌을까요?', '', '전원이 준 것은 모두 10 mJ뿐이에요. 그보다 많은 열이 날 수는 없어요.'],
          },
          {
            h: 'RC만큼 시간이 지나면<br>얼마나 남아 있을까요?', p: '몸의 저항이 50 Ω이면 RC는 5 ms예요.',
            s: {t: 0, R: 50}, b: {t: 0, R: 50}, show: [], keep: 1, lit: [], fix: 1, ui: {doll: 1, g: 1, blank: 1}, after: {blank: 0, m3: 1}, then: m => { m.to({t: 5}, 1200); }, ask: ['하나도 남지 않는다', '절반이 남는다', '약 37%가 남는다'], ok: 2,
            yes: '맞았어요. 약 37%가 남아요', yp: '처음 빠르기가 그대로라면 5 ms에 바닥나지만 흐를수록 느려져요. 63%가 나가고 37%인 736 V가 남아요. 충전할 때 63%가 찬 것과 짝이에요.',
            why: ['처음 빠르기로 끝까지 흐른다면 그래요. 전압이 줄면 전류는 어떻게 되나요?', '절반이 되는 것은 0.69RC, 약 3.5 ms 때예요. 그보다 더 지났어요.', ''],
          },
          {
            h: '250 V가 남았을 때<br>전류를 끊어 보세요', p: '2000 V에서 시작하고 약 3.5 ms마다 절반이 돼요. 실제 제세동기도 다 비우기 전에 스위치를 끊어요. 끊을 시간을 정해 보세요.',
            s: {t: 5, R: 50}, b: {t: 5, R: 50}, show: ['H'], fix: ['R'], ui: {doll: 1, g: 1, set: 1}, btn: '흘려 보기', throw: m => { m.ui.set = 0; m.ui.shot = 1; return 2.2; }, after: {set: 0, shot: 0, m4: 1},
            ok: m => abs(Vl(m.s) - 250) < 15, yes: '맞았어요. 약 10.5 ms예요', yp: '2000, 1000, 500, 250 V로 절반이 세 번이에요. 3.5 × 3 = 10.5 ms예요.',
            no: m => { m.ui.set = 1; m.ui.shot = 0; return `${num(Vl(m.s))} V가 남았어요. ${Vl(m.s) > 250 ? '절반이 몇 번 되어야 할까요?' : '너무 오래 흘렸어요.'}`; },
          },
        ],
      },
    ],
    clock(m) { const {ui, s} = m; return ui.set || ui.blank ? 0 : ui.shot && !still ? s.t * clamp(m.t / 1.9, 0, 1) : s.t; },
    tick(m, e) {
      if (m.ui.tan && !m.tw) { const q = m.t % 7.2, t = still ? 3 : 6 * ease((q - .5) / 5.2); if (t !== m.s.t) { m.s.t = t; m.dirty = true; } }
      m.mem.d = (m.mem.d || 0) + M.amp(drain.clock(m), m.s.R) / 40 * (m.small ? 46 : 110) * e;
    },
    knobs(m) { if (!m.ui.k) return []; const P = split(m, m.small ? .43 : .47)[1], {X, Y} = G2(m, P); return [{id: 't', x: X(m.s.t), y: Y(Vl(m.s)), r: 40}]; },
    pull(m, id, x) { const P = split(m, m.small ? .43 : .47)[1]; m.set({t: clamp(round(G2(m, P).inv(x) * 2) / 2, 0, 25)}, 't'); },
    draw(g, w, h, m) {
      const {s, ui, small} = m;
      plain(g, w, h, m);
      if (ui.tan) return tangent(g, m);
      if (ui.halves) return halves(g, m);
      if (ui.area) return areas(g, m);
      if (ui.heat) return heatup(g, m);
      if (ui.ten) return half10(g, m);
      const [L, P] = split(m, small ? .43 : .47), t = drain.clock(m), v = M.left(t, s.R), idle = ui.set || ui.blank;
      doll(g, m, L, idle ? 0 : v / 2000 * 50 / s.R, v);
      if (ui.sum) {
        const px = small ? 13 : 17, R = [['남은 전압', '736 V', '37%', VOLT, .368], ['흐르는 전류', '14.7 A', '37%', CURT, .368], ['남은 에너지', '27 J', '14%', HEAT, .135], ['전해진 에너지', '173 J', '86%', HEAT, .865]], rh = P.h / 4;
        card(g, P.x, P.y, P.w, P.h);
        R.forEach(([n, a, b, c, k], i) => { const y = P.y + rh * (i + .5), x = P.x + (small ? 10 : 24), x1 = P.x + P.w - (small ? 10 : 24); if (i) pen.line(g, [[x, y - rh / 2], [x1, y - rh / 2]], '#ebe8f4', 1.2); pen.text(g, n, x, y - (small ? 11 : 20), px, {al: 'left', halo: 0, c: C.soft}); pen.text(g, a, x1, y - (small ? 11 : 20), small ? 15 : 23, {al: 'right', halo: 0, c, w: 600}); const bw = x1 - x - (small ? 38 : 66); pen.box(g, x, y + (small ? 5 : 11), bw, small ? 9 : 16, 5, '#eceaf3'); pen.box(g, x, y + (small ? 5 : 11), bw * k, small ? 9 : 16, 5, c === CURT ? CUR : c); pen.text(g, b, x1, y + (small ? 10 : 19), px, {al: 'right', halo: 0, c, w: 600}); });
        return;
      }
      if (ui.g) {
        const marks = ui.guess || ui.m2 ? [[3.47, 1000, small ? '3.5 ms' : '약 3.5 ms에 1000 V']] : ui.m3 && s.t > 4.9 ? [[5, 736, small ? '37%' : '5 ms에 37%']] : ui.m4 ? [[3.47, 1000, '½'], [6.93, 500, '½'], [10.4, 250, small ? '½' : '½, 250 V']] : [];
        if (ui.m2 && s.t > 6.9) marks.push([6.93, 500, small ? '7 ms' : '약 7 ms에 500 V']);
        const {X, Y} = decay(g, m, P, s, {to: t, hide: ui.guess || ui.blank || ui.set || ui.shot || (ui.m2 && s.t < 6.92), ghost: ui.ghost, marks});
        if (ui.guess) pen.text(g, '?', X(7.6), Y(520), small ? 24 : 42, {halo: 0, c: VOLT, w: 600});
        if (ui.blank) pen.text(g, '?', X(7), Y(800), small ? 26 : 46, {halo: 0, c: VOLT, w: 600});
        if (ui.set) { pen.line(g, [[X(s.t), Y(0)], [X(s.t), Y(1900)]], HALF, small ? 2 : 3, [7, 5]); pen.chip(g, `${ms(s.t)}에 끊기`, X(s.t) + (small ? 5 : 12), Y(1500), small ? 13 : 16, {al: 'left', c: HALF, W: w}); }
        if (ui.k) for (const k of drain.knobs(m)) pen.knob(g, k.x, k.y, TIME, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
      }
      if (!idle && !small) pen.text(g, '1000배 느리게', L.x + L.w - 8, L.y + 12, 13, {al: 'right', halo: 0, c: C.soft});
    },
  };
  Flow.add('G2-13', {parts: [fill, drain]});
})();
