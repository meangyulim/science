/* E15-01 전자기 유도: 코일에 자석을 넣고 빼기, 금속 관 속을 떨어지는 자석. 계산은 E15-01-model.js
   혼자 움직이는 자석은 10배 느리게 보여 준다. 손으로 끌 때와 관 속의 자석은 실제 빠르기다 */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.E15_01;
  const {min, max, abs, round, PI, sin, cos, sqrt, hypot, atan2, floor, exp, tanh, sign} = Math, TAU = PI * 2;
  const SPD = C.blue, TURN = '#a35a22', FLUX = C.orange, FLUXT = C.orangeT, VOLT = C.plum, CUR = '#9a6b00', PUSH = C.plum, HEAT = C.red, TIME = C.green, GREY = '#8b97a2', NP = '#d2473a', SP = '#3b6cc0', CU = '#d98a50';
  const smooth = k => (k = clamp(k, 0, 1), k * k * (3 - 2 * k));
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,40,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const ring = (g, x, y, a, b, c, w, f = 0, t = TAU) => { g.beginPath(); g.ellipse(x, y, a, b, 0, f, t); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
  const room = (g, w, h, m, f) => {
    const {A, small} = m;
    pen.fade(g, 0, 0, w, h, '#eae6f8', '#faf8fe');
    if (f) { pen.fade(g, 0, f, w, h - f, '#dcc39c', '#cbab7c'); g.fillStyle = '#b8966a'; g.fillRect(0, f, w, small ? 1.5 : 2.5); }
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 90, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(254,253,255,1)'); s.addColorStop(1, 'rgba(254,253,255,0)'); g.fillStyle = '#fefdff'; g.fillRect(0, 0, A.x0 - 89, h); g.fillStyle = s; g.fillRect(A.x0 - 90, 0, 96, h); }
  };
  /* 막대자석. (x, y) 가운데, 반길이 a, 반너비 b. 오른쪽(또는 아래쪽)이 N극 */
  const magnet = (g, x, y, a, b, o = {}) => {
    g.save(); g.translate(x, y); if (o.r) g.rotate(o.r); g.shadowColor = 'rgba(40,30,70,.3)'; g.shadowBlur = b * .5; g.shadowOffsetY = b * .16;
    pen.box(g, -a, -b, a * 2, b * 2, b * .22, SP); g.shadowColor = 'transparent';
    g.beginPath(); g.roundRect(0, -b, a, b * 2, [0, b * .22, b * .22, 0]); g.fillStyle = NP; g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-a + 2, -b * .78, a * 2 - 4, b * .34);
    const px = max(13, b * 1.05); for (const [t, q] of [['S', -.55], ['N', .55]]) { g.save(); g.translate(a * q, b * .06); if (o.r) g.rotate(-o.r); pen.text(g, t, 0, 0, px, {halo: 0, c: '#fff', w: 700}); g.restore(); }
    g.restore();
  };
  /* 자석 둘레의 자기력선(cm): 두 극을 점으로 보고 따라간 길. 한 번만 셈한다 */
  const LINES = (() => {
    const a = 4.4, f = (x, y) => { const p = [x - a, y], q = [x + a, y], u = hypot(...p) ** 3, v = hypot(...q) ** 3, X = p[0] / u - q[0] / v, Y = p[1] / u - q[1] / v, l = hypot(X, Y) || 1; return [X / l, Y / l]; };
    return [10, 24, 40, 60, 84, 112, 146].flatMap(d => [1, -1].map(s => { let x = a + .5 * cos(d * PI / 180), y = s * .5 * sin(d * PI / 180); const p = [[x, y]]; for (let i = 0; i < 400; i++) { const v = f(x, y); x += v[0] * .22; y += v[1] * .22; p.push([x, y]); if (hypot(x + a, y) < .5 || abs(x) > 34 || abs(y) > 22) break; } return p; }));
  })();
  const NMAX = LINES.length;

  /* ── 1. 자석과 코일 ── */
  const CR = 4.3, FAR = -16, SLOW = 10;
  const geo = m => {
    const {w, h, A, small, ui} = m, H = h - A.y0, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 24), side = ui.g ? (small ? .43 : .4) : 0, W = (x1 - x0) * (1 - side) - (side ? (small ? 6 : 18) : 0), z = min(W / (small ? 31.5 : 34), small ? 9.4 : 17), cx = x0 + W - (side ? (small ? 6.2 : 7.6) : (small ? 7.5 : 9.5)) * z, cy = A.y0 + H * (small ? .3 : .34);
    return {x0, x1, W, z, cx, cy, gx: x0 + W + (small ? 6 : 18), gw: (x1 - x0) * side, my: A.y0 + H * (small ? .79 : .78), X: v => cx + v * z};
  };
  /* 혼자 넣었다 빼는 자석: 0 쉼, 1 넣기, 2 멈춤, 3 빼기 */
  const loop = (m, v) => {
    const go = -FAR / 100 / v * SLOW, R = .7, S = 1.3, all = R + go + S + go, only = m.ui.once, t = still ? R + go * .84 : only ? m.t % (R + go + S) : m.t % all;
    if (t < R) return {x: FAR, vx: 0, u: 0, k: 0};
    if (t < R + go) return {x: FAR * (1 - (t - R) / go), vx: v, u: (t - R) / SLOW, k: 1};
    if (t < R + go + S) return {x: 0, vx: 0, u: go / SLOW, k: 2};
    return {x: FAR * (t - R - go - S) / go, vx: -v, u: go / SLOW, k: 3};
  };
  const meter = (g, x, y, r, V, small) => {
    pen.box(g, x - r * 1.35, y - r * 1.15, r * 2.7, r * 1.95, r * .2, '#5c4a7a'); pen.box(g, x - r * 1.18, y - r * .98, r * 2.36, r * 1.32, r * .1, '#fffdf6');
    for (let i = -5; i <= 5; i++) { const a = -PI / 2 + i * .19, b = y + r * .34; pen.line(g, [[x + cos(a) * r * 1.02, b + sin(a) * r * 1.02], [x + cos(a) * r * (i % 5 ? .9 : .82), b + sin(a) * r * (i % 5 ? .9 : .82)]], '#6b7884', small ? 1 : 1.8); }
    pen.text(g, '0', x, y - r * .3, max(13, r * .36), {halo: 0, c: C.soft, w: 600});
    const a = -PI / 2 + .98 * tanh(V / 1.5), b = y + r * .34; g.save(); g.beginPath(); g.rect(x - r * 1.18, y - r * .98, r * 2.36, r * 1.32); g.clip(); pen.line(g, [[x, b], [x + cos(a) * r * 1.0, b + sin(a) * r * 1.0]], HEAT, small ? 2 : 3.4); g.restore();
    pen.box(g, x - r * .3, y + r * .3, r * .6, r * .3, r * .1, '#3c2f55');
  };
  const led = (g, x, y, r, c, k) => {
    if (k > .02) { const s = g.createRadialGradient(x, y - r * .2, r * .3, x, y - r * .2, r * 3.4); s.addColorStop(0, `rgba(${c},${.75 * k})`); s.addColorStop(1, `rgba(${c},0)`); pen.dot(g, x, y - r * .2, r * 3.4, s); }
    for (const q of [-.4, .4]) pen.line(g, [[x + q * r, y + r * .7], [x + q * r, y + r * 1.9]], '#8794a0', max(1.4, r * .16));
    g.beginPath(); g.moveTo(x - r * .85, y + r * .8); g.lineTo(x - r * .85, y - r * .1); g.arc(x, y - r * .1, r * .85, PI, 0); g.lineTo(x + r * .85, y + r * .8); g.closePath(); const q = c.split(',').map(v => round(mix(mix(+v, 235, .55), +v, k))); g.fillStyle = `rgb(${q})`; g.fill(); g.strokeStyle = `rgba(${c.split(',').map(v => round(v * .7))},.8)`; g.lineWidth = max(1.2, r * .12); g.stroke();
    pen.box(g, x - r, y + r * .66, r * 2, r * .26, r * .08, g.strokeStyle); if (k > .02) pen.dot(g, x, y - r * .1, r * .4 * k, 'rgba(255,255,255,.9)');
  };
  /* 코일: 뒤쪽 반과 앞쪽 반을 따로 그려 자석이 그 사이로 지나가게 한다 */
  const coil = (g, G, m, front, V, n) => {
    const {cx, cy, z} = G, {small} = m, L = 7.4 * z, a = CR * z * .3, b = CR * z, X = i => cx - L / 2 + L * (n < 2 ? .5 : i / (n - 1)), k = clamp(L / n * .62, small ? 2 : 3, small ? 5 : 9);
    if (!front) { g.beginPath(); g.ellipse(cx - L / 2, cy, a, b, 0, PI / 2, PI * 1.5); g.lineTo(cx + L / 2, cy - b); g.ellipse(cx + L / 2, cy, a, b, 0, PI * 1.5, PI / 2, true); g.closePath(); g.fillStyle = 'rgba(190,205,230,.28)'; g.fill(); for (let i = 0; i < n; i++) ring(g, X(i), cy, a, b, '#9a5a2c', k, PI / 2, PI * 1.5); return; }
    g.fillStyle = 'rgba(214,226,246,.2)'; g.beginPath(); g.ellipse(cx - L / 2, cy, a, b, 0, PI / 2, PI * 1.5, true); g.lineTo(cx + L / 2, cy - b); g.ellipse(cx + L / 2, cy, a, b, 0, -PI / 2, PI / 2); g.closePath(); g.fill();
    for (let i = 0; i < n; i++) { ring(g, X(i), cy, a, b, '#7a4319', k + 1.6, -PI / 2, PI / 2); ring(g, X(i), cy, a, b, CU, k, -PI / 2, PI / 2); }
    /* 앞쪽 면에서 흐르는 전류: V > 0 이면 위로 */
    if (abs(V) > .08) for (let i = 0; i < n; i += n > 8 ? 2 : 1) { const f = ((still ? .3 : m.t * .9 * sign(V)) + i * .21) % 1, q = PI / 2 - ((f + 1) % 1) * PI, x = X(i) + a * cos(q), y = cy + b * sin(q); pen.dot(g, x, y, small ? 2.4 : 4, '#fff'); ring(g, x, y, small ? 2.4 : 4, small ? 2.4 : 4, VOLT, small ? 1.2 : 2); }
  };
  const turns = N => 3 + round(N / 100);
  const bench = (g, w, h, m, G, x, V, o = {}) => {
    const {small, ui, s} = m, {z, cx, cy, my} = G, X = G.X(x), n = turns(s.N), by = cy + CR * z;
    room(g, w, h, m, h - (small ? 9 : 24));
    /* 레일과 받침 */
    pen.box(g, G.x0, cy + 1.75 * z, cx - G.x0 + 9 * z - (small ? 8 : 0), small ? 3 : 6, 2, '#b9c3cd');
    coil(g, G, m, 0, V, n);
    if (ui.lines) {
      let k = 0;
      for (const p of LINES) { let on = 0; for (let i = 1; i < p.length; i++) { const a = p[i - 1][0] + x, b = p[i][0] + x; if ((a - 0) * (b - 0) <= 0 && abs(p[i][1]) < CR) { on = 1; break; } } if (abs(x) < 4.4) on = 1; if (on) k++; g.save(); g.beginPath(); g.rect(G.x0 - 10, m.A.y0 - (small ? 8 : 6), G.W + 30, h); g.clip(); pen.line(g, p.map(q => [X + q[0] * z, cy + q[1] * z]), on ? FLUX : 'rgba(217,100,12,.25)', on ? (small ? 1.7 : 2.6) : (small ? 1 : 1.5)); g.restore(); }
      o.k = k;
    }
    magnet(g, X, cy, 5 * z, 1.6 * z);
    coil(g, G, m, 1, V, n);
    /* 전선 · 검류계 · LED 두 개 */
    const mx = small ? cx - (ui.g ? 3.4 : 2.2) * z : cx - 4 * z, R = small ? 24 : 44, wc = '#7a5a34', lw = small ? 2 : 3.4, lx = small ? cx + (ui.g ? 4.4 * z : 5.6 * z - 6) : cx + 5 * z;
    pen.line(g, [[cx - 3.7 * z, by], [cx - 3.7 * z, my - R * 1.5], [mx - R * 1.7, my - R * 1.5], [mx - R * 1.7, my], [mx - R * 1.35, my]], wc, lw);
    pen.line(g, [[cx + 3.7 * z, by], [cx + 3.7 * z, my - R * 1.5]], wc, lw);
    if (!ui.noled) { const q = small ? 7.5 : 14, k1 = clamp((V - .15) / 1.6, 0, 1), k2 = clamp((-V - .15) / 1.6, 0, 1), dx = q * 1.7; pen.line(g, [[cx + 3.7 * z, my - R * 1.5], [lx + dx, my - R * 1.5], [lx + dx, my + q * 1.9], [lx - dx, my + q * 1.9]], wc, lw); pen.line(g, [[lx - dx * 1, my + q * 1.9], [mx + R * 1.35, my + (my + q * 1.9 > my + R * .8 ? R * .5 : q * 1.9)]], wc, lw); led(g, lx - dx * .55, my, q, '226,60,46', k1); led(g, lx + dx * .55, my, q, '40,160,80', k2); }
    else pen.line(g, [[cx + 3.7 * z, my - R * 1.5], [mx + R * 1.7, my - R * 1.5], [mx + R * 1.7, my], [mx + R * 1.35, my]], wc, lw);
    meter(g, mx, my, R, V, small);
  };
  /* 나란한 두 그래프: 위는 자기선속, 아래는 전압. 가로는 실제 시간 */
  const graphs = (g, m, G, list, u, hist) => {
    const {small, A, h, fs} = m, {gx: x, gw: W} = G, y0 = A.y0 + (small ? 3 : 14), H = h - y0 - (small ? 9 : 26), gap = small ? 5 : 12, hh = (H - gap) / 2, px = small ? 13 : 15, l = small ? 8 : 18, r = small ? 8 : 16, Tm = hist ? 3 : -FAR / 100 / min(...list.map(q => q.v)) + .012, vm = hist ? hist.vm : max(...list.map(q => M.volt(q.N, q.v))) * 1.12;
    const X = t => x + l + (W - l - r) * clamp(t / Tm, 0, 1);
    [['코일 한 바퀴를 지나는 자기선속', '자기선속', FLUXT], ['코일에 생긴 전압', '전압', VOLT]].forEach(([t, ts, c], i) => {
      const y = y0 + i * (hh + gap), b = y + hh, two = i && (hist || list.some(q => q.back)), yz = two ? y + hh * .6 : b - (small ? 12 : 26), top = y + (small ? 27 : 46), K = two ? min(yz - top, b - yz - 6) : yz - top;
      card(g, x, y, W, hh);
      pen.text(g, small ? ts : t, x + l, y + (small ? 14 : 24), px, {al: 'left', halo: 0, c, w: 600});
      pen.line(g, [[X(0), yz], [x + W - r, yz]], '#b9c3cd', small ? 1.2 : 1.8);
      if (hist) { if (hist.p.length > 1) { const p = hist.p.map(q => [X(q[0] - hist.t0), i ? yz - clamp(q[2] / vm, -1, 1) * K : yz - q[1] / M.FMAX * K]); pen.line(g, p, i ? VOLT : FLUX, small ? 2.2 : 3.6); const e = p[p.length - 1]; pen.dot(g, e[0], e[1], small ? 3.4 : 5.5, i ? VOLT : FLUX); } return; }
      for (const q of list) {
        const T = -FAR / 100 / q.v, f = k => { const xx = FAR + k * T * q.v * 100; return i ? M.emf(q.N, xx, q.v) / vm : M.flux(xx) / M.FMAX; }, N = 60, pt = k => [X(k * T), yz - f(k) * K], c2 = q.grey ? GREY : i ? VOLT : FLUX;
        const all = Array.from({length: N + 1}, (_, k) => pt(k / N)); if (!i) all.push([X(Tm), all[N][1]]);
        const kk = clamp(u / T, 0, 1), done = q.grey ? 1 : kk;
        g.globalAlpha = .25; pen.line(g, all, c2, small ? 1.6 : 2.6); g.globalAlpha = 1;
        const seg = Array.from({length: N + 1}, (_, k) => pt(min(done, k / N))); if (!i && u > T) seg.push([X(min(u, Tm)), seg[N][1]]);
        pen.line(g, seg, c2, q.grey ? (small ? 1.8 : 3) : small ? 2.6 : 4.2, q.grey ? [6, 5] : null);
        if (!q.grey) pen.dot(g, seg[seg.length - 1][0], seg[seg.length - 1][1], small ? 3.6 : 6, c2);
        if (i) { const e = pt((FAR + 2.147 < 0 ? (-FAR - 2.147) / -FAR : 0)); if (kk > .86 || q.grey) { const L = `${num(M.volt(q.N, q.v), 1)} V`; if (q.grey) pen.text(g, L, e[0] - (small ? 3 : 6), e[1] + (small ? 13 : 24), small ? 13 : 15, {c: '#66727e', w: 600}); else pen.chip(g, L, e[0] - (small ? 4 : 8), e[1] + (small ? 2 : 0), small ? 13 : 16, {al: 'right', c: VOLT, W: m.w}); } }
      }
    });
  };
  const V1 = s => M.volt(s.N, s.v);
  const put = (m, e) => {
    /* 손으로 끄는 속도: 지난 0.09초 동안 움직인 거리 */
    const q = m.mem; if (q.x == null) q.x = FAR;
    q.T = (q.T || 0) + e;
    q.hh = (q.hh || []).filter(z => z[0] > q.T - .09); q.hh.push([q.T, q.x]);
    const a = q.hh[0], v = q.T > a[0] ? (q.x - a[1]) / (q.T - a[0]) / 100 : 0;
    q.vx = mix(q.vx || 0, v, min(1, e * 22)); if (abs(q.vx) < .003) q.vx = 0;
    q.V = M.emf(m.s.N, q.x, q.vx);
    q.H = (q.H || []).filter(z => z[0] > q.T - 3); q.H.push([q.T, M.flux(q.x), q.V]);
    if (q.V > .25) q.in = 1; if (q.V < -.25) q.out = 1;
  };
  const coilDraw = (g, w, h, m) => {
    const {s, b, ui, small, fs, mem} = m, G = geo(m), hand = ui.hand && (ui.hand === 1 || mem.took);
    let P = hand ? {x: mem.x ?? FAR, vx: mem.vx || 0} : ui.pull ? (q => ({x: q.x, vx: q.vx, u: q.u, k: q.k}))(loop(m, s.v)) : loop(m, s.v);
    const V = hand ? mem.V || 0 : M.emf(s.N, P.x, P.vx), o = {};
    bench(g, w, h, m, G, P.x, V, o);
    if (ui.lines) pen.chip(g, small ? `${o.k}줄` : `코일을 지나는 자기력선 ${o.k}줄`, G.cx, G.cy - CR * G.z - (small ? 13 : 24), small ? 13 : 16, {c: FLUXT, W: G.gx - 4});
    if (ui.lenz) {
      /* 코일의 왼쪽 끝이 어떤 극이 되는지, 자석이 받는 힘 */
      const on = abs(V) > .12, y = G.cy - CR * G.z - (small ? 13 : 26);
      if (on) {
        const c = V > 0, X = G.X(P.x), l = (small ? 30 : 64);
        for (const [q, t] of [[-1, c ? 'N' : 'S'], [1, c ? 'S' : 'N']]) { pen.dot(g, G.cx + q * 3.7 * G.z, y, small ? 10 : 17, t === 'N' ? NP : SP); pen.text(g, t, G.cx + q * 3.7 * G.z, y + .5, small ? 13 : 20, {halo: 0, c: '#fff', w: 700}); }
        pen.arrow(g, X - (c ? 5.4 : 0) * G.z * (c ? 1 : 0) - (c ? 0 : -5.2 * G.z), G.cy - (c ? 0 : 0), X - (c ? 5.4 * G.z + l : -5.2 * G.z - l), G.cy, PUSH, small ? 4 : 8);
        pen.chip(g, c ? '밀어내요' : '당겨요', small ? X - 5 * G.z : X, G.cy + 1.6 * G.z + (small ? 17 : 30), small ? 13 : 17, {c: PUSH, W: G.gx || w});
      }
      if (!small) pen.text(g, P.vx > 0 ? '넣는 중' : P.vx < 0 ? '빼는 중' : '멈춤', G.x0 + 26, G.cy - CR * G.z - 26, 16, {al: 'left', c: SPD, w: 600});
    }
    if (ui.g) {
      if (hand || ui.hand) { const H = mem.H || [], vm = max(1.2, ...H.map(q => abs(q[2]))); graphs(g, m, G, [], 0, {p: hand ? H : [], t0: (mem.T || 0) - 3, vm}); if (!hand) graphs(g, m, G, ui.two ? [{...b, grey: 1}, {...s}] : [{...s}], P.u); }
      else graphs(g, m, G, ui.two ? [{...b, grey: 1}, {...s}] : [{...s}], P.k === 3 ? 9 : P.u);
    }
    for (const k of coilPart.knobs(m)) if (!m.hold) { const y = G.cy - 1.6 * G.z - (small ? 13 : 20), q = small ? 9 : 14, bob = still ? 0 : sin(m.t * 3) * (small ? 1.5 : 3); if (!mem.took && P.x < -10) { pen.arrow(g, k.x + q + bob, y, k.x + q * 3.2 + bob, y, SPD, small ? 3 : 5); pen.arrow(g, k.x - q - bob, y, k.x - q * 3.2 - bob, y, SPD, small ? 3 : 5); } }
    if (!hand && !ui.lenz && !ui.noslow) pen.text(g, small ? '10배 느리게' : '10배 느리게 보여 줘요', G.x0 + (small ? 2 : 4), h - (small ? 20 : 42), small ? 13 : 14.5, {al: 'left', c: C.soft});
  };
  /* 발전기: 코일 옆에서 자석이 돈다 */
  const dynamo = (g, w, h, m) => {
    const {A, small} = m, H = h - A.y0, x0 = A.x0 + (small ? 8 : 20), x1 = w - (small ? 8 : 24), W = x1 - x0, z = small ? .5 : 1, cx = x0 + W * (small ? .22 : .21), cy = A.y0 + H * (small ? .4 : .42), a = still ? .9 : m.t * 1.5, V = sin(a);
    room(g, w, h, m, h - (small ? 9 : 24));
    /* 물레방아 날개와 축 */
    for (let i = 0; i < 8; i++) { const q = a + i * PI / 4; pen.line(g, [[cx, cy], [cx + cos(q) * 104 * z, cy + sin(q) * 104 * z]], 'rgba(120,150,190,.32)', 13 * z); }
    ring(g, cx, cy, 104 * z, 104 * z, 'rgba(120,150,190,.4)', 5 * z);
    magnet(g, cx, cy, 74 * z, 21 * z, {r: a}); pen.dot(g, cx, cy, 7 * z, '#eef2f6');
    /* 철심에 감은 코일 */
    const kx = cx + 124 * z; pen.box(g, kx, cy - 17 * z, 116 * z, 34 * z, 4 * z, '#8794a0');
    for (let i = 0; i < 8; i++) { ring(g, kx + (16 + i * 12) * z, cy, 7 * z, 27 * z, '#7a4319', 7.5 * z, -PI / 2, PI / 2); ring(g, kx + (16 + i * 12) * z, cy, 7 * z, 27 * z, CU, 6 * z, -PI / 2, PI / 2); }
    const by = cy + (small ? 62 : 128), bx = kx + 58 * z, r = small ? 13 : 24, k = abs(V);
    pen.line(g, [[kx + 16 * z, cy + 27 * z], [kx + 16 * z, by], [bx - r, by]], '#7a5a34', small ? 2 : 3.4); pen.line(g, [[kx + 100 * z, cy + 27 * z], [kx + 100 * z, by], [bx + r, by]], '#7a5a34', small ? 2 : 3.4);
    const s = g.createRadialGradient(bx, by, 2, bx, by, r * 2.8); s.addColorStop(0, `rgba(255,205,70,${.8 * k})`); s.addColorStop(1, 'rgba(255,215,90,0)'); pen.dot(g, bx, by, r * 2.8, s);
    pen.dot(g, bx, by, r, `rgb(255,${round(mix(246, 216, k))},${round(mix(228, 110, k))})`); ring(g, bx, by, r, r, '#8794a0', small ? 1.6 : 2.5); pen.line(g, Array.from({length: 21}, (_, i) => [bx + (i / 20 - .5) * r * 1.2, by + sin(i * 1.3) * r * .26]), '#b9741a', small ? 1.4 : 2.2);
    /* 전압 그래프 */
    const gx = kx + (small ? 72 : 158), gw = x1 - gx, gy = A.y0 + (small ? 4 : 26), gh = H - (small ? 20 : 86), y = gy + gh * .56, K = gh * .3;
    card(g, gx, gy, gw, gh); pen.text(g, small ? '전압' : '코일에 생긴 전압', gx + (small ? 9 : 18), gy + (small ? 15 : 27), small ? 13 : 16, {al: 'left', halo: 0, c: VOLT, w: 600});
    pen.line(g, [[gx + 10, y], [gx + gw - 10, y]], '#b9c3cd', 1.6);
    const L = gw - (small ? 30 : 60), n = 90; pen.line(g, Array.from({length: n + 1}, (_, i) => [gx + 12 + L * i / n, y - K * sin(a - (1 - i / n) * (small ? 8 : 11))]), VOLT, small ? 2.4 : 4); pen.dot(g, gx + 12 + L, y - K * V, small ? 4 : 7, VOLT);
    pen.text(g, small ? '+' : '한쪽으로', gx + gw - 12, y - K - (small ? 9 : 16), small ? 14 : 14.5, {al: 'right', halo: 0, c: C.soft}); pen.text(g, small ? '−' : '반대쪽으로', gx + gw - 12, y + K + (small ? 10 : 16), small ? 14 : 14.5, {al: 'right', halo: 0, c: C.soft});
  };
  /* 자석과 코일이 한 수레에 */
  const together = (g, w, h, m) => {
    const {A, small, ui} = m, H = h - A.y0, f = h - (small ? 16 : 40), z = small ? 7 : 13, X0 = A.x0 + (small ? 10 : 30), D = w - X0 - (small ? 44 : 110) - 34 * z, go = ui.cart > 1, t = still ? .5 : m.t % 5 / 5, x = X0 + D * (go ? smooth(t * 1.25) : .15), y = f - (small ? 34 : 66) - CR * z;
    room(g, w, h, m, f);
    pen.box(g, x, f - (small ? 25 : 46), 33 * z, small ? 12 : 22, small ? 3 : 6, '#6d88b8'); for (const q of [5, 28]) { pen.dot(g, x + q * z, f - (small ? 7 : 13), small ? 7 : 13, '#2b3640'); pen.dot(g, x + q * z, f - (small ? 7 : 13), small ? 3 : 5, '#dbe3ea'); }
    const G = {z, cx: x + 24.5 * z, cy: y, X: v => x + 24.5 * z + v * z}; pen.box(g, x + 4 * z, y + 1.6 * z, 8 * z, f - (small ? 25 : 46) - y - 1.6 * z, 2, '#a9b6c4');
    coil(g, G, m, 0, 0, 8); magnet(g, x + 9 * z, y, 5 * z, 1.6 * z); coil(g, G, m, 1, 0, 8);
    const R = small ? 20 : 36, mx = x + 15.5 * z, my = y - CR * z - (small ? 22 : 44); if (my - R * 1.2 > A.y0 - 6) { pen.line(g, [[G.cx - 3.7 * z, y - CR * z], [G.cx - 3.7 * z, my], [mx + R * 1.3, my]], '#7a5a34', small ? 2 : 3); meter(g, mx, my, R, 0, small); }
    if (go) pen.arrow(g, x + 33 * z + 6, y, x + 33 * z + (small ? 34 : 70), y, SPD, small ? 4 : 7);
  };
  /* 교통 카드와 단말기 */
  const tap = (g, w, h, m) => {
    const {A, small, ui} = m, H = h - A.y0, cx = A.x0 + (w - A.x0) * .5, z = small ? .52 : 1, f = A.y0 + H * .74, t = still ? .25 : m.t, k = ui.tap > 1, wv = sin(t * 5), y = f - 118 * z;
    room(g, w, h, m, h - (small ? 9 : 24));
    pen.box(g, cx - 150 * z, f, 300 * z, 62 * z, 14 * z, '#3f4d63'); pen.box(g, cx - 138 * z, f + 8 * z, 276 * z, 14 * z, 5 * z, '#5d6d88');
    for (let i = 0; i < 4; i++) ring(g, cx, f + 2 * z, (118 - i * 15) * z, (20 - i * 2.6) * z, CU, 3.4 * z);
    if (k) for (const [q, a] of [[.32, .9], [.62, .6], [.95, .35]]) for (const v of [-1, 1]) { g.globalAlpha = a * (.35 + .65 * abs(wv)); g.beginPath(); g.ellipse(cx + v * 74 * z * (1 + q), y + 48 * z, 58 * z * q + 20 * z, 118 * z * (.55 + q * .4), 0, 0, 7); g.strokeStyle = FLUX; g.lineWidth = 3 * z; g.stroke(); g.globalAlpha = 1; }
    /* 카드: 둘레의 코일과 가운데 칩 */
    g.save(); g.translate(cx, y); g.transform(1, 0, -.26, .52, 0, 0);
    g.shadowColor = 'rgba(40,40,80,.3)'; g.shadowBlur = 14; g.shadowOffsetY = 8; pen.box(g, -138 * z, -88 * z, 276 * z, 176 * z, 16 * z, '#dff0ff'); g.shadowColor = 'transparent';
    for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect((-124 + i * 9) * z, (-74 + i * 9) * z, (248 - i * 18) * z, (148 - i * 18) * z, 12 * z); g.strokeStyle = CU; g.lineWidth = 3.4 * z; g.stroke(); }
    pen.box(g, -22 * z, -17 * z, 44 * z, 34 * z, 5 * z, k && abs(wv) > .2 ? '#ffd34d' : '#a4b0bb');
    if (k) for (let i = 0; i < 8; i++) { const q = ((i / 8 + (still ? 0 : t * .16 * sign(cos(t * 5)))) % 1 + 1) % 1 * 4, s = floor(q), u = q - s, a = 124 * z, b = 74 * z, p = [[mix(-a, a, u), -b], [a, mix(-b, b, u)], [mix(a, -a, u), b], [-a, mix(b, -b, u)]][s]; pen.dot(g, p[0], p[1], 5.5 * z, '#fff'); ring(g, p[0], p[1], 5.5 * z, 5.5 * z, VOLT, 2.4 * z); }
    g.restore();
    pen.chip(g, '카드 속의 코일', cx + (small ? 62 : 150), y - (small ? 38 : 78), small ? 13 : 16, {al: small ? 'left' : 'left', c: TURN, W: w}); pen.chip(g, '단말기', cx, f + 42 * z, small ? 13 : 16, {c: C.ink});
  };
  /* 코일을 단 전구와 달지 않은 전구 */
  const lamps = (g, w, h, m) => {
    const {A, small, ui} = m, H = h - A.y0, x0 = A.x0 + (small ? 20 : 60), x1 = w - (small ? 20 : 60), yb = h - (small ? 34 : 74), go = ui.lamp > 1, T = 4.4, t = still ? .55 : m.t % T, on = go && t > .5 && t < 3.4, k1 = on ? 1 : 0, k2 = go ? (t < .5 ? 0 : t < 3.4 ? 1 - exp(-(t - .5) * 1.7) : 0) : 0, y1 = A.y0 + H * .24, y2 = A.y0 + H * .55, lw = small ? 2.4 : 4, wc = '#7a5a34', bx = (x0 + x1) / 2, r = small ? 14 : 26;
    room(g, w, h, m, h - (small ? 9 : 24));
    pen.line(g, [[bx - 40, yb], [x0, yb], [x0, y1], [x1, y1], [x1, yb], [bx + 40, yb]], wc, lw); pen.line(g, [[x0, y2], [x1, y2]], wc, lw);
    /* 전지와 스위치 */
    const q = small ? .55 : 1; pen.box(g, bx - 46 * q, yb - 17 * q, 92 * q, 34 * q, 5 * q, '#3f4d59'); pen.box(g, bx + 14 * q, yb - 17 * q, 32 * q, 34 * q, 5 * q, '#d99a2b'); pen.text(g, '−', bx - 30 * q, yb, small ? 14 : 20, {halo: 0, c: '#fff', w: 700}); pen.text(g, '+', bx + 30 * q, yb, small ? 14 : 20, {halo: 0, c: '#fff', w: 700});
    const sx = mix(x0, bx, .42), sl = small ? 24 : 46; pen.line(g, [[sx - sl / 2, yb], [sx + sl / 2, yb]], '#f4f1fb', lw + 5); pen.line(g, [[sx - sl / 2, yb], [sx - sl / 2 + sl * cos(on ? 0 : -.6), yb + sl * sin(on ? 0 : -.6)]], '#c8402f', lw * 1.3); for (const v of [-1, 1]) pen.dot(g, sx + v * sl / 2, yb, lw, C.ink);
    [[y1, k1, 0], [y2, k2, 1]].forEach(([y, k, c]) => {
      const X = mix(x0, x1, .72), s = g.createRadialGradient(X, y, 2, X, y, r * 3); s.addColorStop(0, `rgba(255,205,70,${.8 * k})`); s.addColorStop(1, 'rgba(255,215,90,0)'); pen.dot(g, X, y, r * 3, s);
      pen.dot(g, X, y, r, `rgb(255,${round(mix(246, 216, k))},${round(mix(228, 110, k))})`); ring(g, X, y, r, r, '#8794a0', small ? 1.8 : 3); pen.line(g, Array.from({length: 21}, (_, i) => [X + (i / 20 - .5) * r * 1.2, y + sin(i * 1.3) * r * .26]), '#b9741a', small ? 1.5 : 2.4);
      const cx = mix(x0, x1, .34);
      if (c) { pen.box(g, cx - (small ? 36 : 78), y - (small ? 6 : 12), small ? 72 : 156, small ? 12 : 24, 3, '#8794a0'); for (let i = 0; i < 9; i++) { const xx = cx + (i - 4) * (small ? 7 : 15); ring(g, xx, y, small ? 3.5 : 7, small ? 13 : 27, '#7a4319', small ? 4.6 : 9, -PI / 2, PI / 2); ring(g, xx, y, small ? 3.5 : 7, small ? 13 : 27, CU, small ? 3.4 : 7, -PI / 2, PI / 2); } }
      else { pen.box(g, cx - (small ? 22 : 40), y - (small ? 6 : 11), small ? 44 : 80, small ? 12 : 22, small ? 5 : 9, '#e7cfa4'); for (const [v, cc] of [[-.5, '#a35a22'], [0, '#2b3640'], [.5, '#c23a2b']]) pen.box(g, cx + v * (small ? 26 : 48) - 2, y - (small ? 6 : 11), small ? 3 : 6, small ? 12 : 22, 0, cc); }
      pen.text(g, c ? '코일' : '저항', cx, y - (small ? 22 : 44), small ? 13 : 16, {c: c ? TURN : C.soft, w: 600});
    });
  };

  const coilPart = {
    k: '코일', nick: '코일에 넣는 자석',
    s: {v: 1, N: 500}, b: {v: 1, N: 500}, act: 'v', cols: '1.05fr 1.15fr 1.1fr 1fr',
    n: {
      v: {i: 1, at: [0, 0], n: '자석의 속력', u: 'm/s', d: 2, fmt: x => trim(x, 2), min: .5, max: 2, step: .25, x0: 0, c: SPD},
      N: {i: 1, at: [0, 1], n: '코일을 감은 수', u: '번', min: 100, max: 1000, step: 50, x0: 0, c: TURN},
      R: {at: [1, 0], n: '1초에 변한 자기선속', u: 'mWb', d: 1, c: FLUX, t: FLUXT, f: s => M.rate(s.v), e: () => '가장 빨리 변할 때'},
      V: {at: [2, .5], n: '유도된 전압', u: 'V', d: 1, c: VOLT, f: V1, e: s => `${tint(TURN, num(s.N) + '번')} × ${tint(FLUXT, trim(M.rate(s.v) / 1000, 3) + ' Wb/s')}`},
      I: {at: [3, .5], n: '흐르는 전류', u: 'mA', c: CUR, f: s => M.amp(V1(s)), e: s => `${tint(VOLT, num(V1(s), 1) + ' V')} ÷ 100 Ω`},
    },
    l: [['v', 'R', '빨리 넣을수록'], ['R', 'V'], ['N', 'V', '바퀴마다 더해져요'], ['V', 'I']],
    steps: [
      {
        k: '해 보기', h: '전지 없이 불을 켜 보세요', p: '막대자석을 잡고 코일 속으로 넣었다가 빼 보세요. 넣은 채로 가만히 두면 어떻게 되는지도 보세요.',
        s: {v: 1, N: 500}, show: [], fix: 1, ui: {hand: 1, k: 1}, need: m => m.mem.in && m.mem.out,
        a: {h: '자석이 움직일 때만<br>전류가 흘러요', p: '넣을 때는 빨간 불, 뺄 때는 초록 불이 켜져요. 코일 속에 가만히 두면 바늘은 0이에요. 빨리 움직일수록 밝아요.', show: ['I'], ui: {hand: 1, k: 1}},
        go: '왜 그럴까요?',
      },
      {
        k: '자기선속', h: '자석이 다가오면 코일을<br>지나는 자기력선이 늘어요', p: '코일을 지나는 자기력선의 양을 <b>자기선속</b>이라고 해요. 자석이 멀면 몇 줄만 지나고, 코일 속에 들어오면 모두 지나가요.',
        s: {v: .5, N: 500}, b: {v: .5, N: 500}, show: ['R'], lit: ['v', 'R'], fix: 1, ui: {lines: 1, noled: 1},
      },
      {
        k: '빠르기', h: '자기선속이 빨리 변할수록<br>전압이 커요', p: '천천히 넣어도 빨리 넣어도 늘어난 자기선속은 같아요. 하지만 2배 빨리 넣으면 2배로 가파르게 변하고, 전압도 2배예요. 전압은 위쪽 그래프의 기울기예요.',
        s: {v: 1, N: 500}, b: {v: .5, N: 500}, show: ['R', 'V'], lit: ['v', 'R', 'V'], fix: 1, ui: {g: 1, two: 1, once: 1},
      },
      {
        k: '감은 수', h: '많이 감을수록<br>전압이 차곡차곡 쌓여요', p: '코일 한 바퀴 한 바퀴가 작은 전지처럼 같은 전압을 만들어요. 500번이면 500개를 줄지어 이은 셈이에요. <b>V = N × ΔΦ ÷ Δt</b>',
        s: {v: 1, N: 1000}, b: {v: 1, N: 500}, act: 'N', show: ['R', 'V', 'I'], lit: ['N', 'V', 'I'], fix: 1, ui: {g: 1, two: 1, once: 1},
      },
      {
        k: '방향', h: '코일은 언제나<br>자석을 막아서요', p: '전류가 흐르면 코일도 자석이 돼요. N극이 들어오면 앞쪽이 N극이 되어 밀어내고, 나가려 하면 S극이 되어 당겨요. 변화를 막는 쪽으로 흐르는 것을 <b>렌츠 법칙</b>이라고 해요.',
        s: {v: 1, N: 500}, b: {v: 1, N: 500}, lit: ['V', 'I'], fix: 1, ui: {lenz: 1},
      },
      {
        k: '발전기', h: '자석을 계속 돌리면<br>전기가 계속 나와요', p: '자석이 돌면 코일을 지나는 자기선속이 늘었다 줄었다 해요. 그래서 전류의 방향이 계속 바뀌어요. 물이나 증기, 바람의 힘으로 돌리는 것이 발전소예요.',
        s: {v: 1, N: 500}, lit: [], fix: 1, ui: {dyn: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, b}) => (abs(V1(s) / V1(b) - 1) < .01 ? '빠르기나 감은 수를<br>바꿔 보세요' : `전압이 ${times(V1(s) / V1(b)).replace('약 ', '')}인<br>${num(V1(s), 1)} V가 생겨요`), p: '자석을 직접 끌어 봐도 돼요. 그래프가 손의 움직임을 따라가요. 아래 막대를 만지면 다시 혼자 움직여요.',
        s: {v: 1.5, N: 500}, b: {v: 1, N: 500}, ui: {g: 1, two: 1, hand: 2, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '같은 빠르기로 넣어<br>3 V를 만들어 보세요', p: '속력은 1 m/s로 정해져 있어요. 지금은 200번 감은 코일이라 0.8 V예요.',
            s: {v: 1, N: 200}, b: {v: 1, N: 200}, act: 'N', show: ['R'], fix: ['v'], ui: {g: 1}, btn: '확인',
            ok: ({s}) => abs(V1(s) - 3) < .11, yes: ({s}) => `맞았어요. ${num(s.N)}번이면 ${num(V1(s), 1)} V예요`, yp: '1 m/s로 넣으면 한 바퀴에 0.004 V가 생겨요. 3 V가 되려면 750번을 감아야 해요.',
            no: ({s}) => (V1(s) < 3 ? `아직 ${num(V1(s), 1)} V예요. 바퀴를 더 이어 보세요.` : `${num(V1(s), 1)} V로 너무 커요.`),
          },
          {
            h: '자석과 코일을 함께 실은<br>수레가 달리면 전류가 흐를까요?', p: '자석은 코일 바로 앞에 고정되어 있어요.',
            s: {v: 1, N: 500}, b: {v: 1, N: 500}, show: [], lit: [], keep: 1, fix: 1, ui: {cart: 1}, after: {cart: 2}, then: m => { m.t = 0; }, ask: ['계속 흐른다', '흐르지 않는다', '출발할 때만 흐른다'], ok: 1,
            yes: '맞았어요. 바늘은 0이에요', yp: '둘 다 움직이지만 둘 사이의 거리는 그대로예요. 코일을 지나는 자기선속이 변하지 않으니 전류도 없어요.',
            why: ['자석이 움직이는 것보다 자기선속이 변하는지가 중요해요.', '', '출발할 때도 둘 사이의 거리는 그대로예요.'],
          },
          {
            h: '교통 카드에는 전지가 없어요.<br>칩은 어떻게 켜질까요?', p: '카드 속을 비춰 보면 둘레에 코일이 감겨 있어요. 단말기에도 코일이 있어요.',
            s: {v: 1, N: 500}, b: {v: 1, N: 500}, show: [], lit: [], keep: 1, fix: 1, ui: {tap: 1}, after: {tap: 2}, ask: ['손의 열로 켜진다', '단말기가 전류를 유도한다', '누르는 힘으로 켜진다'], ok: 1,
            yes: '맞았어요. 전류를 유도해요', yp: '단말기의 자기장이 쉬지 않고 변하니 카드의 코일에 전류가 생겨요. 그 전류로 칩이 켜져서 카드 번호를 보내요.',
            why: ['손에서 떼어 단말기에 올려만 두어도 켜져요.', '', '닿지 않고 가까이만 가도 켜져요.'],
          },
          {
            h: '스위치를 켜면 코일을 단 전구는<br>언제 밝아질까요?', p: '두 전구는 똑같고, 코일과 저항도 전류를 막는 정도가 같아요.',
            s: {v: 1, N: 500}, b: {v: 1, N: 500}, show: [], lit: [], keep: 1, fix: 1, ui: {lamp: 1}, after: {lamp: 2}, then: m => { m.t = 0; }, ask: ['함께 켜진다', '조금 늦게 밝아진다', '끝내 켜지지 않는다'], ok: 1,
            yes: '맞았어요. 서서히 밝아져요', yp: '전류가 늘면 코일 자신을 지나는 자기선속도 늘어요. 코일은 그 변화를 막으려 해서 전류가 천천히 늘어요. 이렇게 쓰는 코일을 <b>인덕터</b>라고 해요.',
            why: ['코일은 변화를 싫어해요. 전류가 갑자기 늘려고 하면 어떻게 할까요?', '', '전류가 더 변하지 않게 되면 코일은 그냥 전선과 같아요.'],
          },
        ],
      },
    ],
    enter(m) { Object.assign(m.mem, {x: FAR, vx: 0, V: 0, H: [], hh: [], in: 0, out: 0, took: 0}); },
    touch(m) { m.mem.took = 0; m.t = 0; },
    tick(m, e) { if (e && m.ui.hand && (m.ui.hand === 1 || m.mem.took)) { put(m, e); if (m.mem.V || m.hold) m.dirty = true; } },
    knobs(m) { if (!m.ui.k) return []; const G = geo(m), x = m.ui.hand === 1 || m.mem.took ? m.mem.x ?? FAR : loop(m, m.s.v).x; return [{id: 'x', x: G.X(x), y: G.cy, w: 5.6 * G.z, h: max(24, 2.4 * G.z)}]; },
    grab(m) { if (!m.mem.took) { if (m.ui.hand !== 1) m.mem.x = loop(m, m.s.v).x; Object.assign(m.mem, {took: 1, H: [], hh: [], T: 0}); } },
    pull(m, id, x) { const G = geo(m); m.mem.x = clamp((x - G.cx) / G.z, FAR, 0); m.live = 2.5; },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.dyn) return dynamo(g, w, h, m);
      if (ui.cart) return together(g, w, h, m);
      if (ui.tap) return tap(g, w, h, m);
      if (ui.lamp) return lamps(g, w, h, m);
      coilDraw(g, w, h, m);
    },
  };

  /* ── 2. 자기 브레이크 ── */
  const MATC = ['#cfe0ee', '#c2cad2', '#dd8f57'], MATL = ['#8fa8bd', '#8b95a0', '#9a5a2c'], K = s => M.hold(s.mat, s.B), U = s => M.out(s.mat, s.B), TT = s => M.time(M.term(s.mat, s.B)), secs = t => (t < 1 ? num(t, 2) : num(t, 1));
  /* 떨어지는 자석(N극이 아래) */
  const disc = (g, x, y, r, l) => { g.save(); g.shadowColor = 'rgba(40,30,70,.3)'; g.shadowBlur = 5; pen.box(g, x - r, y - l, r * 2, l * 2, r * .18, SP); g.restore(); pen.box(g, x - r, y, r * 2, l, r * .18, NP); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x - r * .8, y - l + 2, r * .34, l * 2 - 4); if (r > 11) { pen.text(g, 'S', x, y - l * .5, min(l * .72, 20), {halo: 0, c: '#fff', w: 700}); pen.text(g, 'N', x, y + l * .52, min(l * .72, 20), {halo: 0, c: '#fff', w: 700}); } };
  /* 관 하나. y0 ~ y1 이 1 m. t 는 놓은 뒤의 시간 */
  const pipe = (g, m, x, y0, y1, r, mat, B, t, o = {}) => {
    const {small} = m, u = M.term(mat, B), T = M.time(u), q = min(t, T), Y = y0 + (y1 - y0) * M.fallen(u, q), l = r;
    const s = g.createLinearGradient(x - r * 1.5, 0, x + r * 1.5, 0); s.addColorStop(0, MATL[mat]); s.addColorStop(.25, '#fff'); s.addColorStop(.55, MATC[mat]); s.addColorStop(1, MATL[mat]);
    g.globalAlpha = .55; pen.box(g, x - r * 1.5, y0, r * 3, y1 - y0, 2, s); g.globalAlpha = 1;
    pen.box(g, x - r * 1.18, y0, r * 2.36, y1 - y0, 0, 'rgba(250,250,255,.72)');
    if (o.slit) pen.box(g, x + r * .55, y0, r * .28, y1 - y0, 0, '#5b6472');
    if (t > T) { const e = min(1, (t - T) * 6); disc(g, x, y1 + (small ? 9 : 17) * e + 2, r * .92, l); } else { if (M.COND[mat] && t > .05 && !o.slit) for (const k of [-1, 1]) for (const d of [1.5, 2.3]) ring(g, x, Y + k * l * d, r * 1.3, r * .34, `rgba(160,58,148,${(d < 2 ? .85 : .4) * min(1, t * 9) * (o.dimc || 1)})`, small ? 1.6 : 3); disc(g, x, Y, r * .92, l); }
    for (const k of [-1, 1]) pen.line(g, [[x + k * r * 1.36, y0], [x + k * r * 1.36, y1]], MATL[mat], small ? 1.4 : 2.4);
    ring(g, x, y0, r * 1.5, r * .3, MATL[mat], small ? 2 : 3); ring(g, x, y1, r * 1.5, r * .3, MATL[mat], small ? 2 : 3);
    return {T, Y};
  };
  /* 나란히 떨어뜨리기 */
  const race = (g, w, h, m, list, o = {}) => {
    const {A, small} = m, H = h - A.y0, x0 = A.x0 + (small ? 10 : 20), x1 = w - (small ? 10 : 30), y0 = A.y0 + (small ? 36 : 74), y1 = h - (small ? 40 : 82), r = small ? 11 : 20, n = list.length, Tm = max(...list.map(q => M.time(M.term(q.mat, q.B)))), hold = o.wait ? 1 : 0, t = o.wait ? 0 : still ? (o.at ?? .42) : max(0, m.t % (Tm + 3) - .7), W = x1 - x0, right = o.right ? (small ? .52 : .5) : 1;
    room(g, w, h, m, h - (small ? 12 : 30));
    list.forEach((q, i) => {
      const x = x0 + W * right * (i + .5) / n, P = pipe(g, m, x, y0, y1, r, q.mat, q.B, t, q);
      pen.text(g, q.name || M.NAME[q.mat], x, y0 - (small ? 23 : 42), small ? 13 : 17, {w: 600, c: q.mat === 2 ? '#8a4a1c' : C.ink}); if (!small && q.sub) pen.text(g, q.sub, x, y0 + 0, 14, {});
      if (!o.wait) pen.chip(g, `${secs(min(t, P.T))}초`, x + r * 1.9, min(P.Y, y1 - 10), small ? 13 : 16, {al: 'left', c: t >= P.T ? TIME : C.soft, W: w});
      if (hold) disc(g, x, y0 - 2, r * .92, r);
    });
    if (!small) { const xr = x0 + 2; pen.span(g, xr, y0, xr, y1, C.soft, 1.8, 6); pen.text(g, '1 m', xr + 12, (y0 + y1) / 2, 15, {al: 'left', c: C.soft, w: 600}); }
    return {t, x0, x1, y0, y1, W};
  };
  /* 크게 본 관: 자석은 화면 가운데, 관이 위로 지나간다 */
  const zoom = (g, w, h, m) => {
    const {A, small, ui, s} = m, H = h - A.y0, cx = A.x0 + (w - A.x0) * (small ? .3 : .34), cy = A.y0 + H * .5, R = small ? 44 : 92, l = small ? 25 : 52, t = still ? .6 : m.t, k = ui.zoom > 1 ? (still ? 1 : 1 - exp(-(m.t % 6) * .8)) : 1;
    room(g, w, h, m);
    const sg = g.createLinearGradient(cx - R * 1.35, 0, cx + R * 1.35, 0); sg.addColorStop(0, '#a35f30'); sg.addColorStop(.2, '#f5c8a4'); sg.addColorStop(.5, '#dd8f57'); sg.addColorStop(1, '#8d4c22');
    pen.box(g, cx - R * 1.35, A.y0 - (small ? 4 : 2), R * 2.7, H + 4, 0, sg); pen.box(g, cx - R * 1.1, A.y0 - (small ? 4 : 2), R * 2.2, H + 4, 0, '#fdf4ec');
    const mv = ui.zoom > 1 ? (m.t % 6) - (1 - exp(-(m.t % 6) * .8)) / .8 : t; for (let i = 0; i < 9; i++) { const y = h - ((mv * (small ? 26 : 52) + i * H / 8) % (H + 10)); for (const q of [-1, 1]) if (y > A.y0) pen.line(g, [[cx + q * R * 1.13, y], [cx + q * R * 1.32, y]], 'rgba(90,40,10,.4)', small ? 1.4 : 2.4); }
    /* 맴도는 전류: 아래 고리는 밀어내고, 위 고리는 당긴다 */
    const loopAt = (y, dir, a) => {
      g.globalAlpha = a; ring(g, cx, y, R * 1.2, R * .3, VOLT, small ? 3 : 6); g.globalAlpha = 1;
      if (a > .15) for (let i = 0; i < 6; i++) { const f = i * TAU / 6 + (still ? 0 : m.t * 1.6 * -dir), X = cx + R * 1.2 * cos(f), Y = y + R * .3 * sin(f), back = sin(f) < 0; g.globalAlpha = a * (back ? .45 : 1); pen.dot(g, X, Y, small ? 3 : 5.5, '#fff'); ring(g, X, Y, small ? 3 : 5.5, small ? 3 : 5.5, VOLT, small ? 1.4 : 2.4); g.globalAlpha = 1; }
    };
    const d = small ? 54 : 112;
    loopAt(cy - d, -1, .25 + .75 * k);
    disc(g, cx, cy, R * .74, l);
    loopAt(cy + d, 1, .25 + .75 * k);
    const pole = (y, t) => { const r = small ? 9 : 15; pen.dot(g, cx, y, r, t === 'N' ? NP : SP); pen.text(g, t, cx, y + .5, small ? 13 : 18, {halo: 0, c: '#fff', w: 700}); };
    pole(cy - d + (small ? 5 : 8), 'N'); pole(cy + d - (small ? 5 : 8), 'N');
    const x = cx + R * 1.35 + (small ? 10 : 34);
    if (ui.zoom === 1) {
      pen.chip(g, small ? '멀어지니 당겨요' : '자석이 멀어지는 곳: 당겨요', x, cy - d, small ? 13 : 17, {al: 'left', c: PUSH, W: w}); pen.chip(g, small ? '다가오니 밀어요' : '자석이 다가오는 곳: 밀어내요', x, cy + d, small ? 13 : 17, {al: 'left', c: PUSH, W: w});
      pen.arrow(g, cx + R * .92, cy - (small ? 14 : 30), cx + R * .92, cy + (small ? 20 : 40), SPD, small ? 3.4 : 6); pen.chip(g, '떨어지는 쪽', x, cy, small ? 13 : 15, {al: 'left', c: SPD, W: w});
    } else {
      const f = k, L = small ? 58 : 116, ax = cx + R * .92, bx = cx - R * .92;
      pen.arrow(g, bx, cy, bx, cy + L * .62, C.ink, small ? 4 : 8); if (f > .04) pen.arrow(g, ax, cy, ax, cy - L * .62 * f, PUSH, small ? 4 : 8);
      /* 속력-시간 그래프 */
      const W = w - (small ? 8 : 24) - x, y0 = A.y0 + (small ? 4 : 24), hh = H - (small ? 14 : 60), bx0 = x + (small ? 10 : 22), by = y0 + hh - (small ? 24 : 44), top = y0 + (small ? 48 : 74), XX = q => bx0 + (W - (small ? 20 : 44)) * q / 6, YY = v => by - (by - top) * v;
      card(g, x, y0, W, hh); pen.text(g, '떨어지는 속력', x + (small ? 9 : 20), y0 + (small ? 14 : 25), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: SPD});
      pen.line(g, [[bx0, top - 8], [bx0, by], [x + W - (small ? 7 : 14), by]], '#8b97a2', 1.6); pen.line(g, [[bx0, YY(1)], [XX(6), YY(1)]], '#c9b3d6', small ? 1.4 : 2.2, [6, 5]); pen.text(g, small ? '10 cm/s' : '10 cm/s에서 더 늘지 않아요', XX(6), YY(1) - (small ? 10 : 16), small ? 13 : 15, {al: 'right', halo: 0, c: PUSH, w: 600});
      const T = still ? 6 : m.t % 6; pen.line(g, Array.from({length: 61}, (_, i) => { const q = T * i / 60; return [XX(q), YY(1 - exp(-q * .8))]; }), SPD, small ? 2.6 : 4.4); pen.dot(g, XX(T), YY(1 - exp(-T * .8)), small ? 4 : 7, SPD);
      pen.text(g, small ? '아주 느린 화면' : '시간 (아주 느리게 보여 줘요)', x + W - (small ? 7 : 16), by + (small ? 12 : 20), small ? 13 : 14.5, {al: 'right', halo: 0, c: C.soft});
      pen.chip(g, '무게', bx - (small ? 0 : 0), cy + L * .62 + (small ? 13 : 20), small ? 13 : 15, {c: C.ink}); pen.chip(g, '막는 힘', ax - (small ? 8 : 0), cy - L * .62 - (small ? 8 : 22), small ? 13 : 15, {c: PUSH});
    }
  };
  /* 정말로 돕는다면? 에너지로 따져 보기 */
  const ledger = (g, w, h, m) => {
    const {A, small} = m, H = h - A.y0, x0 = A.x0 + (small ? 8 : 20), x1 = w - (small ? 8 : 26), gap = small ? 7 : 20, W = (x1 - x0 - gap) / 2, y = A.y0 + (small ? 4 : 18), hh = H - (small ? 12 : 44), t = still ? .8 : clamp((m.t % 5.5 - .4) / 3.4, 0, 1);
    room(g, w, h, m);
    [['막을 때', 0], ['돕는다면', 1]].forEach(([k, q], i) => {
      const x = x0 + i * (W + gap), px = x + W * (small ? .24 : .22), py0 = y + (small ? 32 : 58), py1 = y + hh - (small ? 14 : 30), r = small ? 9 : 17, f = q ? t * t : t, Y = mix(py0 + r, py1 - r - (q ? (small ? 24 : 48) : 0), f);
      card(g, x, y, W, hh); pen.text(g, small ? k : q ? '만약 도와준다면' : '실제로는 막아요', x + W / 2, y + (small ? 15 : 28), small ? 13.5 : 18, {halo: 0, w: 600, c: q ? HEAT : C.ink});
      pen.box(g, px - r * 1.5, py0, r * 3, py1 - py0, 2, '#e9b58c'); pen.box(g, px - r * 1.16, py0, r * 2.32, py1 - py0, 0, '#fdf4ec');
      if (!q) for (let j = 0; j < 5; j++) { const a = clamp((f - j / 5) * 4, 0, 1) * .55; if (a > 0) pen.box(g, px - r * 1.5, py0 + (py1 - py0) * j / 5, r * 3, (py1 - py0) / 5, 0, `rgba(230,80,40,${a * .6})`); }
      disc(g, px, Y, r * .92, r * .72); pen.arrow(g, px, Y + (q ? r : -r), px, Y + (q ? r + (small ? 20 : 40) : -r - (small ? 16 : 32)), PUSH, small ? 3.4 : 6);
      /* 에너지 막대: 줄어든 높이 = 빠르기 + 열 */
      const bx = x + W * (small ? .52 : .46), bw = small ? 15 : 34, base = py1 - (small ? 18 : 26), top = base - (py1 - py0) * (small ? .42 : .44), E = (py1 - py0) * (small ? .34 : .36), D = (X, v, c) => { const d = E * v; pen.box(g, X, base - d, bw, d, 2, c); };
      const X2 = bx + (small ? 38 : 104); D(bx, f, C.blue); if (q) D(X2, f + f * f * .8, C.orange); else { D(X2, f * .97, '#e2553a'); }
      pen.line(g, [[bx - 6, base], [X2 + bw + 6, base]], '#8b97a2', 1.6);
      pen.text(g, small ? '높이' : '줄어든', bx + bw / 2, base + (small ? 9 : 14), small ? 12.9 : 14.5, {halo: 0, c: C.blue, w: 600}); if (!small) pen.text(g, '높이 에너지', bx + bw / 2, base + 31, 14.5, {halo: 0, c: C.blue, w: 600});
      pen.text(g, q ? '빠르기' : '열', X2 + bw / 2, base + (small ? 9 : 14), small ? 12.9 : 14.5, {halo: 0, c: q ? C.orangeT : HEAT, w: 600});
      if (t > .5) pen.chip(g, q ? (small ? '저절로 생김!' : '없던 에너지가 생겨요') : small ? '꼭 같아요' : '줄어든 만큼 관이 데워져요', x + W * (small ? .66 : .62), y + hh * (small ? .24 : .2), small ? 13 : 16, {c: q ? HEAT : C.ink, W: w});
      if (q && t > .62) { const a = small ? 24 : 54, X = x + W * (small ? .24 : .22), Yc = y + hh * .52; g.globalAlpha = .85; pen.line(g, [[X - a, Yc - a], [X + a, Yc + a]], HEAT, small ? 6 : 12); pen.line(g, [[X + a, Yc - a], [X - a, Yc + a]], HEAT, small ? 6 : 12); g.globalAlpha = 1; }
    });
  };
  /* 떨어지는 놀이기구: 아래쪽 기둥의 구리판을 차에 달린 자석이 스친다 */
  const tower = (g, w, h, m) => {
    const {A, small, ui} = m, H = h - A.y0, cx = A.x0 + (w - A.x0) * (small ? .34 : .36), f = h - (small ? 10 : 24), top = A.y0 + (small ? 4 : 14), L = f - top, bz = top + L * .52, z = small ? .5 : 1, T = 7, t = ui.q ? 2.1 : still ? 3 : m.t % T;
    pen.fade(g, 0, 0, w, h, '#d9e6fa', '#fbf6fb');
    for (const [x, y, s] of [[.1, .24, 1], [.93, .6, .7]]) { const X = A.x0 + (w - A.x0) * x, Y = A.y0 + H * y, q = s * (small ? 13 : 26); g.fillStyle = 'rgba(255,255,255,.85)'; for (const [a, b, r] of [[-1, 0, .7], [0, -.35, 1], [1, 0, .75]]) pen.dot(g, X + a * q, Y + b * q, r * q, 'rgba(255,255,255,.85)'); }
    pen.fade(g, 0, f, w, h - f, '#a9cf97', '#8dbb7c');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 90, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(254,253,255,1)'); s.addColorStop(1, 'rgba(254,253,255,0)'); g.fillStyle = '#fefdff'; g.fillRect(0, 0, A.x0 - 89, h); g.fillStyle = s; g.fillRect(A.x0 - 90, 0, 96, h); }
    /* 기둥 */
    for (const q of [-1, 1]) pen.line(g, [[cx + q * 21 * z, top], [cx + q * 21 * z, f]], '#8e5bb5', 7 * z); for (let y = top; y < f - 20 * z; y += 34 * z) { pen.line(g, [[cx - 21 * z, y], [cx + 21 * z, y + 34 * z]], '#b99bd6', 3 * z); pen.line(g, [[cx + 21 * z, y], [cx - 21 * z, y + 34 * z]], '#b99bd6', 3 * z); }
    pen.box(g, cx - 40 * z, top - 4 * z, 80 * z, 13 * z, 4 * z, '#6d3f96'); for (let y = bz; y < f - 8 * z; y += 22 * z) pen.box(g, cx - 32 * z, y, 64 * z, 15 * z, 2, CU);
    /* 차: 자유 낙하 뒤 브레이크 구간에서 느려진다 */
    const y0 = top + 46 * z, yB = bz + 4 * z, yE = f - 34 * z, a = 2 * (yB - y0) / 1.1 ** 2, v0 = a * 1.1; let y, v;
    const t1 = t - 1; if (t1 < 0) { y = y0; v = 0; } else if (t1 < 1.1) { y = y0 + a * t1 * t1 / 2; v = a * t1; } else { const u = t1 - 1.1, k = 3.6, ve = v0 * .055, d = (v0 - ve) / k; y = min(yE, yB + d * .62 * (1 - exp(-u * k)) + ve * u); v = y < yE ? (v0 - ve) * exp(-u * k) + ve : 0; }
    pen.box(g, cx - 92 * z, y - 9 * z, 184 * z, 26 * z, 8 * z, '#e0506a'); pen.box(g, cx - 40 * z, y - 17 * z, 80 * z, 15 * z, 4 * z, SP); pen.box(g, cx, y - 17 * z, 40 * z, 15 * z, 4 * z, NP);
    for (const q of [-74, -50, 50, 74]) { pen.box(g, cx + (q - 10) * z, y - 36 * z, 20 * z, 30 * z, 6 * z, ['#4f8fd0', '#e7a33b', '#4fae7a', '#9a6fd0'][(q + 74) % 4 >> 0]); pen.dot(g, cx + q * z, y - 44 * z, 9 * z, '#f0c39c'); g.beginPath(); g.arc(cx + q * z, y - 46 * z, 9.4 * z, PI, 0); g.fillStyle = '#4b3526'; g.fill(); if (v > v0 * .35) for (const s of [-1, 1]) pen.line(g, [[cx + (q + s * 8) * z, y - 30 * z], [cx + (q + s * 13) * z, y - 54 * z]], '#f0c39c', 4 * z); pen.line(g, [[cx + (q - 5) * z, y + 16 * z], [cx + (q - 5) * z, y + 32 * z]], '#34506e', 6 * z); pen.line(g, [[cx + (q + 5) * z, y + 16 * z], [cx + (q + 5) * z, y + 32 * z]], '#34506e', 6 * z); }
    if (y > yB && v > 1) { const l = (small ? 34 : 70) * clamp(v / v0 + .15, 0, 1); pen.arrow(g, cx + 104 * z, y + 10 * z, cx + 104 * z, y + 10 * z - l, PUSH, small ? 4 : 8); }
    const x = cx + (small ? 66 : 150); pen.chip(g, small ? '구리판' : '기둥에 붙은 구리판', x, mix(bz, f, .3), small ? 13 : 16, {al: 'left', c: '#8a4a1c', W: w}); pen.chip(g, small ? '차에 달린 자석' : '차에 달린 센 자석', x, mix(top, bz, .3), small ? 13 : 16, {al: 'left', c: C.ink, W: w});
    if (ui.ride > 1 || !ui.q) pen.chip(g, y < yB ? '자유 낙하' : v > v0 * .12 ? '막는 힘이 커요' : v > 1 ? '아주 천천히 내려가요' : '도착', x, mix(top, bz, .72), small ? 13 : 18, {al: 'left', c: y < yB ? SPD : PUSH, W: w});
  };

  const brake = {
    k: '브레이크', nick: '자석을 막는 구리 관',
    s: {mat: 2, B: .4}, b: {mat: 2, B: .4}, act: 'mat', cols: '1.15fr 1.1fr 1.05fr 1fr',
    n: {
      mat: {i: 1, at: [0, 0], n: '관의 재료', opts: ['유리', '알루미늄', '구리'], short: ['유리', '알루', '구리'], c: '#8a4a1c'},
      B: {i: 1, at: [0, 1], n: '자석의 세기', u: 'T', d: 2, min: .2, max: .5, step: .05, x0: 0, c: FLUX, t: FLUXT},
      F: {at: [1, .5], n: '10 cm/s일 때 막는 힘', u: 'mN', c: PUSH, f: K, e: s => (s.mat ? '맴도는 전류가 자석을 막아요' : '전류가 흐르지 않아요')},
      u: {at: [2, .5], n: '나중 속력', u: 'cm/s', c: SPD, f: s => U(s) * 100, e: s => (s.mat ? '무게 100 mN과 같아질 때까지' : '막는 것이 없어 계속 빨라져요')},
      T: {at: [3, .5], n: '1 m 내려온 시간', u: '초', c: TIME, fmt: x => secs(x), f: TT, e: () => ''},
    },
    l: [['mat', 'F', '전류가 잘 흐를수록'], ['B', 'F', '셀수록'], ['F', 'u'], ['u', 'T']],
    steps: [
      {
        k: '예상', h: '유리 관과 구리 관에<br>자석을 떨어뜨리면?', p: '길이 1 m인 두 관에 똑같은 자석을 넣고 함께 놓아요. 구리는 자석에 붙지 않는 금속이에요.',
        s: {mat: 2, B: .4}, show: [], fix: 1, ui: {race: 1, wait: 1}, ask: ['똑같이 나온다', '구리 관이 훨씬 늦다', '구리 관에 붙어 멈춘다'],
        a: {h: '구리 관에서는<br>10초나 걸려요', show: ['T'], ui: {race: 1, wait: 0}, p: ['구리는 자석에 붙지 않지만, 자석이 움직이면 이야기가 달라져요.', '맞아요. 붙지도 않는데 천천히 내려와요. 무엇이 막고 있을까요?', '구리는 자석에 붙지 않아요. 멈추지는 않고 아주 천천히 내려와요.']},
        go: '무엇이 막을까요?',
      },
      {
        k: '전류', h: '관이 코일이 되어<br>전류가 맴돌아요', p: '구리 관은 코일을 층층이 쌓은 것과 같아요. 자석이 다가오는 아래쪽은 밀어내고, 멀어지는 위쪽은 당겨요. 둘 다 위로 붙드는 힘이에요.',
        s: {mat: 2, B: .4}, show: ['F'], lit: ['mat', 'B', 'F'], fix: 1, ui: {zoom: 1},
      },
      {
        k: '균형', h: '빨라질수록 세게 막아서<br>속력이 더 늘지 않아요', p: '빨리 떨어지면 자기선속이 빨리 변해 막는 힘도 커져요. 막는 힘이 무게와 같아지는 10 cm/s부터는 더 빨라지지 않아요.',
        s: {mat: 2, B: .4}, show: ['F', 'u'], lit: ['F', 'u'], fix: 1, ui: {zoom: 2},
      },
      {
        k: '재료', h: '전류가 잘 흐르는<br>금속일수록 늦게 내려와요', p: '유리에는 전류가 흐르지 않아 자석이 그냥 떨어져요. 알루미늄은 구리의 6할쯤만 전류가 흘러서 구리보다 빨리 내려와요.',
        s: {mat: 1, B: .4}, b: {mat: 2, B: .4}, show: ['F', 'u', 'T'], fix: 1, ui: {race: 2},
      },
      {
        k: '에너지', h: '만약 도와준다면<br>에너지가 저절로 생겨요', p: '전류가 자석을 도와 더 빠르게 한다면 공짜 에너지가 생겨요. 그럴 수 없으니 언제나 막는 쪽이에요. 줄어든 높이의 에너지는 관을 데워요.',
        s: {mat: 2, B: .4}, b: {mat: 2, B: .4}, lit: [], fix: 1, ui: {led: 1},
      },
      {
        k: '놀이기구', h: '닿지 않고도<br>부드럽게 세워요', p: '높은 곳에서 떨어지는 놀이기구도 이렇게 멈춰요. 닳는 곳이 없고, 영구 자석이라 전기가 끊겨도 작동해요. 빠를수록 세게 막으니 안전하지요.',
        s: {mat: 2, B: .4}, lit: [], fix: 1, ui: {ride: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.mat ? `${M.NAME[s.mat]} 관을<br>${secs(TT(s))}초 만에 내려와요` : '유리 관에서는<br>그냥 떨어져요'), p: '재료와 자석의 세기를 바꿔 보세요. 점선 쪽은 구리 관과 0.4 T 자석이에요. 관의 굵기는 부풀렸고, 빠르기는 실제와 같아요.',
        s: {mat: 2, B: .3}, b: {mat: 2, B: .4}, act: 'B', ui: {race: 3},
      },
      {
        k: '문제', tasks: [
          {
            h: '알루미늄 관에서도<br>10초쯤 걸리게 하세요', p: '알루미늄은 구리의 6할쯤만 전류가 흘러요. 자석의 세기를 골라 보세요.',
            s: {mat: 1, B: .4}, b: {mat: 1, B: .4}, act: 'B', show: [], fix: ['mat'], ui: {race: 4}, btn: '확인',
            ok: ({s}) => abs(TT(s) - 10) < .5, yes: '맞았어요. 0.5 T예요', yp: '자석이 세면 전류도 커지고, 그 전류가 받는 힘도 커져요. 그래서 막는 힘은 자석 세기의 제곱에 비례해요. 1.25배로 1.56배가 돼요.',
            no: ({s}) => (TT(s) < 10 ? `${secs(TT(s))}초 만에 나와요. 더 세게 막아야 해요.` : `${secs(TT(s))}초예요. 너무 오래 걸려요.`),
          },
          {
            h: '구리 관을 길게 갈라 틈을 내면<br>자석은 어떻게 떨어질까요?', p: '틈이 위에서 아래까지 이어져 있어요.',
            s: {mat: 2, B: .4}, b: {mat: 2, B: .4}, show: [], lit: [], keep: 1, fix: 1, ui: {race: 5, wait: 1}, after: {race: 5, wait: 0}, then: m => { m.t = 0; }, ask: ['그대로 천천히', '훨씬 빨리', '더 천천히'], ok: 1,
            yes: '맞았어요. 훨씬 빨라져요', yp: '전류가 관을 한 바퀴 돌 수 없게 됐어요. 끊어진 코일처럼 맴도는 전류가 크게 줄어 막는 힘도 약해져요.',
            why: ['전류는 관을 빙 둘러 흘렀어요. 틈이 생기면 어떻게 될까요?', '', '막는 힘은 관을 도는 전류가 만들어요. 그 길이 끊어졌어요.'],
          },
          {
            h: '자석 브레이크만으로<br>공중에 멈춰 세울 수 있을까요?', p: '떨어지던 놀이기구가 구리판이 있는 곳에 들어왔어요.',
            s: {mat: 2, B: .4}, b: {mat: 2, B: .4}, show: [], lit: [], keep: 1, fix: 1, ui: {ride: 1, q: 1}, after: {ride: 2, q: 0}, then: m => { m.t = 0; }, ask: ['그 자리에 멈춘다', '아주 천천히 내려간다', '위로 되올라간다'], ok: 1,
            yes: '맞았어요. 천천히 내려가요', yp: '멈추면 자기선속이 변하지 않아 전류도 막는 힘도 사라져요. 그래서 완전히 세우려면 다른 브레이크가 하나 더 필요해요.',
            why: ['멈추는 순간 막는 힘은 어떻게 될까요?', '', '막는 힘은 움직임을 늦출 뿐이에요. 움직이는 방향을 뒤집지는 못해요.'],
          },
        ],
      },
    ],
    touch(m) { m.t = 0; },
    draw(g, w, h, m) {
      const {ui, s, small} = m;
      if (ui.zoom) return zoom(g, w, h, m);
      if (ui.led) return ledger(g, w, h, m);
      if (ui.ride) return tower(g, w, h, m);
      const mat = clamp(round(s.mat), 0, 2), B = s.B, me = {mat, B, name: `${M.NAME[mat]}`};
      if (ui.race === 1) race(g, w, h, m, [{mat: 0, B: .4}, {mat: 2, B: .4}], {wait: ui.wait});
      else if (ui.race === 2) race(g, w, h, m, [{mat: 0, B: .4}, {mat: 1, B: .4}, {mat: 2, B: .4}]);
      else if (ui.race === 3) race(g, w, h, m, [{mat: 2, B: .4, name: small ? '구리 0.4 T' : '구리 관, 0.4 T'}, {...me, name: small ? `${M.NAME[mat]} ${trim(B, 2)} T` : `${M.NAME[mat]} 관, ${trim(B, 2)} T`}]);
      else if (ui.race === 4) race(g, w, h, m, [{mat: 2, B: .4, name: small ? '구리 0.4 T' : '구리 관, 0.4 T'}, {...me, name: small ? `알루미늄 ${trim(B, 2)} T` : `알루미늄 관, ${trim(B, 2)} T`}]);
      else if (ui.race === 5) race(g, w, h, m, [{mat: 2, B: .4, name: small ? '그냥 관' : '온전한 구리 관'}, {mat: 2, B: .13, slit: 1, name: small ? '틈을 낸 관' : '틈을 낸 구리 관'}], {wait: ui.wait});
    },
  };
  Flow.add('E15-01', {parts: [coilPart, brake]});
})();
