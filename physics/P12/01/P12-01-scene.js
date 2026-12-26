/* P12-01 등가속도 운동: 출발선에서 고르게 빨라지는 오토바이, 위험을 보고 멈추는 자동차. 계산은 P12-01-model.js
   속도 – 시간 그래프의 넓이가 간 거리다. 오토바이와 차는 길의 눈금보다 크게 그리고, 앞 끝을 눈금에 맞춘다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, still} = Flow, M = window.P12_01;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt} = Math;
  const ACC = C.orange, ACCT = C.orangeT, TIME = '#46596a', VEL = C.blue, AVG = '#1b7f8f', DIST = C.plum, GREY = '#76838f';
  const ODD = '#8f3184', EVEN = '#b45fa8';   // 1초마다 번갈아 칠하는 색
  const at = (g, x, y, z, a, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(z, z); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const card = (g, x, y, w, h) => {
    g.save();
    g.shadowColor = 'rgba(30,50,75,.2)'; g.shadowBlur = 12; g.shadowOffsetY = 3;
    pen.box(g, x, y, w, h, 11, 'rgba(255,255,255,.96)');
    g.restore();
  };
  /* 글이 놓이는 왼쪽은 옅게 */
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 50, 0, x + 40, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 49, h);
    g.fillStyle = s; g.fillRect(x - 50, 0, 90, h);
  };
  const tree = (g, x, y, r, c = '#86bb82', d = '#9ccb96') => { pen.line(g, [[x, y], [x, y - r * 1.5]], '#83603f', r * .22); pen.dot(g, x, y - r * 1.8, r, c); pen.dot(g, x - r * .42, y - r * 2.1, r * .55, d); };

  /* ── 1. 출발선에서 빨라지는 오토바이 ── */
  const FAR = 34;
  /* 옆에서 본 오토바이. 앞바퀴의 앞 끝이 x, 땅이 y, z 는 1 m */
  const RED = {body: '#dd4a35', dark: '#a93324', coat: '#2f4d74', helm: '#f4b62c', leg: '#3b4b5c', rim: '#27313a'};
  const PALE = {body: '#aab4bd', dark: '#87929c', coat: '#98a3ad', helm: '#c6ced5', leg: '#87929c', rim: '#6d7883'};
  const moto = (g, x, y, z, roll, k = RED, go = 0) => at(g, x, y, z, 0, () => {
    oval(g, -1.05, .02, 1.12, .08, 'rgba(25,35,50,.2)');
    for (const a of [-.33, -1.75]) {
      g.beginPath(); g.arc(a, -.33, .285, 0, 7); g.strokeStyle = k.rim; g.lineWidth = .09; g.stroke();
      for (let i = 0; i < 5; i++) { const q = roll + i * PI * .4; pen.line(g, [[a, -.33], [a + cos(q) * .24, -.33 + sin(q) * .24]], '#9aa5af', .03); }
      pen.dot(g, a, -.33, .07, k.rim);
    }
    pen.line(g, [[-.33, -.33], [-.58, -.92]], '#8995a0', .06);
    pen.line(g, [[-1.75, -.33], [-1.2, -.42]], '#8995a0', .07);
    pen.line(g, [[-1.15, -.3], [-1.85, -.42]], '#b4bdc5', .075);
    pen.area(g, [[-1.32, -.62], [-.78, -.7], [-.72, -.36], [-.98, -.22], [-1.24, -.28]], '#59656f');
    g.beginPath(); g.moveTo(-1.95, -.88); g.lineTo(-1.42, -.82); g.quadraticCurveTo(-1.15, -1.06, -.72, -1.0); g.lineTo(-.4, -.78); g.quadraticCurveTo(-.5, -.52, -.8, -.5); g.lineTo(-1.35, -.6); g.closePath(); g.fillStyle = k.body; g.fill();
    pen.area(g, [[-.95, -.52], [-.52, -.62], [-.62, -.5], [-.8, -.4]], k.dark);
    pen.line(g, [[-1.85, -.92], [-1.32, -.88]], '#2c363f', .09);
    pen.area(g, [[-.62, -1.0], [-.45, -1.2], [-.38, -.86]], 'rgba(190,215,235,.9)');
    pen.dot(g, -.42, -.84, .05, '#fff3bd');
    /* 타고 있는 사람 */
    pen.line(g, [[-1.38, -.94], [-.98, -.82], [-1.14, -.4]], k.leg, .16);
    pen.line(g, [[-1.18, -.37], [-1.0, -.36]], '#232c34', .09);
    pen.line(g, [[-1.42, -.98], [-1.02, -1.38]], k.coat, .27);
    pen.line(g, [[-1.04, -1.36], [-.86, -1.1], [-.62, -1.02]], k.coat, .115);
    pen.dot(g, -.6, -1.02, .055, '#2c363f');
    pen.dot(g, -.84, -1.58, .165, k.helm);
    pen.area(g, [[-.8, -1.64], [-.675, -1.62], [-.68, -1.52], [-.79, -1.5]], '#33414e');
    if (go) for (let i = 0; i < 3; i++) pen.line(g, [[-2.2 - i * .12, -.5 - i * .34], [-2.2 - i * .12 - go * (.5 + i * .16), -.5 - i * .34]], 'rgba(90,110,130,.4)', .035);
  });
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 50 : 96), k = (w - x0 - (small ? 14 : 34)) / FAR, gy = h - (small ? 47 : 104);
    return {x0, k, gy, back: gy - (small ? 17 : 33), z: small ? 22 : 43, X: d => x0 + d * k, top: A.y0};
  };
  const track = (g, w, h, m, G) => {
    const {A, small} = m, {gy, back, k, x0, X} = G, hy = back - (small ? 9 : 17), W = w - A.x0;
    pen.fade(g, 0, 0, w, hy, '#cde6f8', '#f3f9fd');
    pen.area(g, [[A.x0 - 60, hy], [A.x0 + W * .12, hy - (small ? 22 : 52)], [A.x0 + W * .3, hy - (small ? 9 : 22)], [A.x0 + W * .52, hy - (small ? 26 : 64)], [A.x0 + W * .76, hy - (small ? 10 : 22)], [w, hy - (small ? 22 : 50)], [w, hy]], '#d5e8d2');
    for (let i = 0; i < 8; i++) tree(g, A.x0 + W * (i + .35) / 7.6 + (i % 3) * (small ? 5 : 12), hy + 1, small ? 5.5 : 11 + (i % 3) * 2);
    g.fillStyle = '#b9d9a4'; g.fillRect(0, hy, w, small ? 4 : 8);
    pen.fade(g, 0, hy + (small ? 4 : 8), w, gy + (small ? 7 : 14) - hy - (small ? 4 : 8), '#87909a', '#969fa8');
    const mid = (gy + back) / 2 + (small ? 1 : 3);
    for (let x = A.x0 - 40; x < w; x += small ? 26 : 50) pen.box(g, x, mid, small ? 13 : 26, small ? 1.6 : 3, 1, 'rgba(255,255,255,.7)');
    /* 출발선 */
    for (let i = 0; i < 2; i++) for (let j = 0; j < 6; j++) { const q = (gy + (small ? 7 : 14) - hy - (small ? 4 : 8)) / 6, s = small ? 3 : 5.5; g.fillStyle = (i + j) % 2 ? '#fff' : '#39434d'; g.fillRect(x0 + (i - 1) * s, hy + (small ? 4 : 8) + j * q, s, q); }
    const by = gy + (small ? 7 : 14);
    g.fillStyle = '#f7f9fb'; g.fillRect(0, by, w, h);
    for (let d = 0; d <= 32; d += 4) { pen.line(g, [[X(d), by], [X(d), by + (d % 8 ? 4 : small ? 5 : 8)]], '#8b97a2', d % 8 ? 1.4 : 2); if (d % 8 === 0) pen.text(g, d + (d === 32 ? ' m' : ''), X(d), by + (small ? 12 : 19), small ? 13 : 14, {halo: 0, c: '#5d6b77'}); }
    veil(g, m, h, '248,251,253');
    return by;
  };
  /* 속도 – 시간 그래프. o.area 1 = 1초마다, 2 = 전체, 3 = 가운데 속도의 네모 */
  const vt = (g, m, a, T, t, o) => {
    const {small, A} = m, W = small ? 150 : 296, H = small ? 120 : 206, x = A.x0 + (small ? 7 : 16), y = A.y0 + (small ? -2 : 14), px = small ? 13 : 15, Vm = max(4, M.speed(a, T)), l = small ? 27 : 42;
    const X = u => x + l + (W - l - (small ? 22 : 34)) * u / T, V = v => y + H - (small ? 20 : 32) - (H - (small ? 52 : 72)) * v / Vm;
    card(g, x, y, W, H);
    pen.text(g, '속도(m/s)', x + (small ? 7 : 13), y + (small ? 12 : 19), px, {al: 'left', halo: 0, c: C.soft});
    const tri = (p, q, c) => pen.area(g, [[X(p), V(0)], [X(p), V(M.speed(a, p))], [X(q), V(M.speed(a, q))], [X(q), V(0)]], c);
    if (o.area === 1) for (let i = 0; i < T - 1e-6; i++) if (t > i) tri(i, min(i + 1, t), i % 2 ? 'rgba(209,131,198,.45)' : 'rgba(160,58,148,.36)');
    if (o.area === 2) tri(0, t, 'rgba(160,58,148,.3)');
    if (o.area === 3) {
      const u = M.mean(a, T);
      pen.area(g, [[X(0), V(0)], [X(0), V(u)], [X(t), V(u)], [X(t), V(0)]], 'rgba(27,127,143,.2)');
      pen.line(g, [[X(0), V(u)], [X(T), V(u)]], AVG, small ? 2 : 3, [6, 4]);
      pen.text(g, trim(u), X(0) - (small ? 4 : 7), V(u), px, {al: 'right', halo: 0, c: AVG, w: 600});
    }
    pen.line(g, [[X(0), V(Vm) - (small ? 3 : 7)], [X(0), V(0)], [X(T) + (small ? 7 : 14), V(0)]], C.mute, 1.6);
    pen.line(g, [[X(0), V(0)], [X(T), V(M.speed(a, T))]], 'rgba(35,96,196,.25)', small ? 2.4 : 4);
    pen.line(g, [[X(0), V(0)], [X(t), V(M.speed(a, t))]], VEL, small ? 3 : 4.6);
    for (let i = 1; i <= T + 1e-6; i++) {
      if (t >= i - 1e-6) pen.dot(g, X(i), V(M.speed(a, i)), small ? 3 : 4.6, VEL);
      if (o.rise && t >= i - 1e-6) { pen.line(g, [[X(i - 1), V(M.speed(a, i - 1))], [X(i), V(M.speed(a, i - 1))], [X(i), V(M.speed(a, i))]], ACC, small ? 1.6 : 2.4); if (!small) pen.text(g, '+' + trim(a), X(i) + 6, (V(M.speed(a, i)) + V(M.speed(a, i - 1))) / 2 + 2, 14, {al: 'left', c: ACCT, w: 600, halo: 3}); }
      if (T < 5 || i % (small ? 5 : 2) === 0) pen.text(g, i + (i > T - 1 + 1e-6 ? '초' : ''), X(i), V(0) + (small ? 10 : 15), px, {halo: 0, c: C.soft});
    }
    pen.dot(g, X(t), V(M.speed(a, t)), small ? 4.5 : 7, VEL);
    pen.text(g, trim(M.speed(a, T)), X(0) - (small ? 4 : 7), V(M.speed(a, T)), px, {al: 'right', halo: 0, w: 600});
    if (o.area === 2 && t > T * .97) pen.text(g, `${trim(M.dist(a, T))} m`, X(T * .69), V(Vm * .23), px + (small ? 0 : 2), {c: DIST, w: 600});
    return {x, y, W, H};
  };
  /* 속도계 */
  const dial = (g, m, v) => {
    const {small, w, A} = m, r = small ? 33 : 60, x = w - r - (small ? 10 : 34), y = A.y0 + r + (small ? 1 : 20), a0 = PI * .8, a1 = PI * 2.2, an = a0 + (a1 - a0) * clamp(v / 20, 0, 1);
    g.save(); g.shadowColor = 'rgba(30,50,75,.25)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.dot(g, x, y, r, '#26323d'); g.restore();
    g.beginPath(); g.arc(x, y, r * .84, a0, a1); g.strokeStyle = '#475563'; g.lineWidth = r * .1; g.lineCap = 'butt'; g.stroke();
    g.beginPath(); g.arc(x, y, r * .84, a0, max(a0 + .001, an)); g.strokeStyle = '#6fb1ff'; g.stroke();
    for (let i = 0; i <= 5; i++) { const q = a0 + (a1 - a0) * i / 5; pen.line(g, [[x + cos(q) * r * .7, y + sin(q) * r * .7], [x + cos(q) * r * .6, y + sin(q) * r * .6]], '#b8c4cf', small ? 1.4 : 2.2); }
    pen.line(g, [[x, y], [x + cos(an) * r * .62, y + sin(an) * r * .62]], '#ff8a4c', small ? 2.4 : 4);
    pen.dot(g, x, y, r * .09, '#ff8a4c');
    pen.text(g, trim(v), x, y + r * .42, small ? 15 : 24, {halo: 0, c: '#fff', w: 600});
    pen.text(g, 'm/s', x, y + r * .76, 13, {halo: 0, c: '#b8c4cf'});
  };
  const s1 = s => M.dist(s.a, s.t), half = k => abs(k - 1) < 1e-9;
  /* 출발 10초 만에 20 m/s 가 된 전철 */
  const metro = (g, w, h, m) => {
    const {A, small, ui, fs} = m, W = w - A.x0, gy = h - (small ? 42 : 96), on = ui.metro === 2, T = 10, t = on ? (still ? T : min(T, m.t * 3 % 15)) : 0, x0 = A.x0 + W * .3, k = (W * .7 - (small ? 26 : 50)) / 100, X = d => x0 + d * k, d = M.dist(2, t), nose = X(d), cw = small ? 44 : 104, ch = small ? 32 : 66;
    pen.fade(g, 0, 0, w, gy, '#e7edf3', '#f8fafc');
    pen.box(g, 0, 0, w, small ? 8 : A.y0 - 10, 0, '#cfd9e2');
    for (let i = 0; i < 12; i++) { const x = A.x0 + W * (i + .5) / 9; pen.box(g, x, small ? 8 : A.y0 - 10, small ? 5 : 11, gy, 0, '#dbe3ea'); }
    pen.box(g, 0, gy - (small ? 4 : 8), w, small ? 4 : 8, 0, '#a7b3bd');
    pen.box(g, 0, gy, w, h, 0, '#f0f3f6');
    for (let i = 0; i < 4; i++) at(g, nose - i * (cw + 3), gy - (small ? 5 : 10), 1, 0, () => {
      const f = !i;
      g.beginPath(); g.moveTo(-cw, -ch); g.lineTo(f ? -cw * .16 : 0, -ch); if (f) g.quadraticCurveTo(-cw * .02, -ch * .8, 0, -ch * .3); g.lineTo(0, -ch * .06); g.lineTo(-cw, -ch * .06); g.closePath(); g.fillStyle = '#f7f9fa'; g.fill(); g.strokeStyle = '#a5b2bd'; g.lineWidth = 1.2; g.stroke();
      pen.box(g, -cw, -ch * .34, cw * (f ? .985 : 1), ch * .14, 0, '#2a9d62');
      for (let j = 0; j < 3; j++) pen.box(g, -cw * (.94 - j * .27), -ch * .84, cw * .2, ch * .36, 2, '#8fb6d0');
      if (f) pen.area(g, [[-cw * .13, -ch * .86], [-cw * .05, -ch * .74], [-cw * .015, -ch * .48], [-cw * .13, -ch * .48]], '#5d8099');
      for (const q of [.2, .8]) pen.dot(g, -cw * q, -ch * .03, ch * .09, '#39434d');
    });
    pen.line(g, [[X(0), gy - ch - (small ? 12 : 24)], [X(0), gy + 4]], TIME, 2, [5, 4]);
    pen.line(g, [[X(0), gy + (small ? 9 : 16)], [w, gy + (small ? 9 : 16)]], '#aab4bd', 1.6);
    if (on) {
      for (let i = 0; i <= 100; i += 50) { pen.line(g, [[X(i), gy + (small ? 5 : 10)], [X(i), gy + (small ? 13 : 22)]], '#8b97a2', 2); pen.text(g, i + (i === 100 ? ' m' : ''), X(i), gy + (small ? 23 : 38), fs - 1, {halo: 0, c: '#5d6b77'}); }
      pen.line(g, [[X(0), gy + (small ? 9 : 16)], [nose, gy + (small ? 9 : 16)]], DIST, small ? 4 : 7);
      vt(g, m, 2, T, max(.01, t), {area: 2});
    } else {
      pen.chip(g, '출발', X(0), gy - ch - (small ? 20 : 40), fs, {c: TIME, W: w});
      pen.arrow(g, nose + 10, gy - ch * .5, nose + (small ? 90 : 230), gy - ch * .5, VEL, small ? 4 : 7);
      pen.chip(g, '10초 뒤 20 m/s', nose + (small ? 60 : 130), gy - ch * .5 - (small ? 18 : 30), fs, {c: VEL, W: w});
    }
    veil(g, m, h, '248,251,253');
  };
  const start = {
    k: '빨라지기', nick: '빨라지는 오토바이', s: {a: 4, t: 4}, b: {a: 4, t: 2}, act: 't', cols: '1.1fr .95fr .95fr 1.15fr',
    n: {
      a: {i: 1, at: [0, 0], n: '가속도', u: 'm/s²', d: 1, fmt: v => trim(v), min: 1, max: 4, step: .5, x0: 0, c: ACC, t: ACCT},
      t: {i: 1, at: [0, 1], n: '달린 시간', u: '초', d: 1, fmt: v => trim(v), min: 1, max: 4, step: .5, x0: 0, c: TIME},
      v: {at: [1, 0], n: '나중 속도', u: 'm/s', d: 1, fmt: v => trim(v), c: VEL, f: s => M.speed(s.a, s.t), e: s => `${tint(ACCT, trim(s.a) + ' m/s²')} × ${tint(TIME, trim(s.t) + '초')}`},
      u: {at: [2, 0], n: '평균 속도', u: 'm/s', d: 1, fmt: v => trim(v, 2), c: AVG, f: s => M.mean(s.a, s.t), e: s => `(0 + ${tint(VEL, trim(M.speed(s.a, s.t)))}) ÷ 2`},
      s: {at: [3, .5], n: '간 거리', u: 'm', d: 1, fmt: v => trim(v, 2), c: DIST, f: s1, e: s => `${tint(AVG, trim(M.mean(s.a, s.t), 2) + ' m/s')} × ${tint(TIME, trim(s.t) + '초')}`},
    },
    l: [['a', 'v', ''], ['t', 'v'], ['v', 'u', '처음과 끝의 한가운데'], ['u', 's'], ['t', 's']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '2초 동안 달리면<br>출발점에서 몇 m일까요?', p: '멈춰 있던 오토바이가 출발해 처음 1초 동안 2 m를 갔어요. 같은 가속도로 1초를 더 달려요.',
        s: {a: 4, t: 2}, show: [], fix: 1, ui: {ask: 1}, ask: ['4 m', '6 m', '8 m'],
        a: {h: '4배인 8 m예요', show: ['s'], ui: {snap: 1, seg: 1}, p: ['처음 1초와 똑같이 2 m를 더 갈 것 같지요. 그런데 두 번째 1초는 이미 달리던 채로 시작해요.', '두 번째 1초에 더 많이 간다고 본 것은 맞아요. 실제로는 그 1초에만 6 m를 가요.', '맞아요. 두 번째 1초에는 6 m를 더 가요. 시간은 2배인데 거리는 4배예요.']},
        go: '왜 4배일까요?',
      },
      {
        k: '속도', h: '속도는 1초마다<br>4 m/s씩 똑같이 늘어요', p: '가속도 4 m/s²는 1초마다 속도가 4 m/s씩 커진다는 뜻이에요. 속도계 바늘도 고르게 올라가요.',
        s: {a: 4, t: 4}, show: ['v'], fix: 1, ui: {snap: 1, vt: 1, rise: 1, dial: 1},
      },
      {
        k: '1초마다', h: '1초마다 간 거리는<br>2, 6, 10, 14 m로 늘어요', p: '뒤로 갈수록 빠르게 달리니 같은 1초에 더 멀리 가요. 1\u00a0:\u00a03\u00a0:\u00a05\u00a0:\u00a07이지요. 그래프에서 1초마다 잘라 낸 넓이도 똑같이 커져요.',
        s: {a: 4, t: 4}, show: ['v'], lit: ['v'], fix: 1, ui: {snap: 1, seg: 1, vt: 1, area: 1},
      },
      {
        k: '평균 속도', h: '한가운데 속도로 내내 달려도<br>같은 때 같은 곳에 닿아요', p: '회색 오토바이는 처음부터 8 m/s로 달려요. 0과 16의 한가운데예요. 앞서가다가 딱 4초 뒤에 따라잡혀요.',
        s: {a: 4, t: 4}, show: ['v', 'u'], lit: ['v', 'u'], fix: 1, ui: {twin: 1, vt: 1, area: 3},
      },
      {
        k: '합치기', h: '평균 8 m/s로 4초 동안,<br>그래서 32 m예요', p: '속도 – 시간 그래프의 넓이가 간 거리예요. 오래 달릴수록 속도도 커지고 달린 시간도 길어져서, 거리는 시간의 제곱만큼 늘어요.',
        s: {a: 4, t: 4}, b: {a: 4, t: 2}, ui: {vt: 1, area: 2, snap: 1, dial: 1},
      },
      {
        k: '바꿔 보기', free: 1, p: '깃발을 끌어서 달리는 거리를 바꾸거나, 아래 막대를 움직여 보세요. <b>거리 = ½ × 가속도 × 시간²</b>',
        h: ({s, b}) => (s.a === b.a && s.t === b.t ? '가속도나 시간을<br>바꿔 보세요' : s.a === b.a ? `시간이 ${trim(s.t / b.t, 2)}배면<br>거리는 ${trim(s1(s) / s1(b), 2)}배예요` : s.t === b.t ? `가속도가 ${trim(s.a / b.a, 2)}배면<br>거리도 ${trim(s1(s) / s1(b), 2)}배예요` : `${trim(s.t)}초 동안<br>${trim(s1(s), 2)} m를 가요`),
        s: {a: 2, t: 4}, b: {a: 2, t: 2}, ui: {vt: 1, area: 2, snap: 1, dial: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전철이 출발한 지 10초 만에<br>20 m/s가 됐어요. 몇 m를 갔을까요?', p: '속도는 0에서 20 m/s까지 고르게 늘었어요.',
            s: {a: 2, t: 4}, show: [], lit: [], keep: 1, fix: 1, ui: {metro: 1}, after: {metro: 2}, then: m => { m.t = 0; }, ask: ['100 m', '200 m', '400 m'], ok: 0,
            yes: '맞았어요. 100 m예요', yp: '평균 속도는 0과 20의 한가운데인 10 m/s예요. 10 m/s로 10초를 달리면 100 m예요.',
            why: ['', '처음부터 20 m/s로 달렸을 때의 거리예요. 출발할 때는 0이었어요.', '속도에 속도를 곱한 값이에요. 거리는 속도에 시간을 곱해야 나와요.'],
          },
          {
            h: '2 m/s²로 출발한 오토바이는<br>네 번째 1초에 몇 m를 갈까요?', p: '3초가 된 순간부터 4초가 된 순간까지예요.',
            s: {a: 2, t: 4}, b: {a: 2, t: 4}, show: [], fix: 1, ui: {last: 1, still: 1}, after: {last: 0, still: 0, seg: 1, snap: 1, vt: 1, area: 1}, then: m => { m.t = 0; }, ask: ['7 m', '8 m', '16 m'], ok: 0,
            yes: '맞았어요. 7 m예요', yp: '3초일 때 6 m/s, 4초일 때 8 m/s라서 그 1초의 평균은 7 m/s예요. 4초 동안 간 16 m에서 3초 동안 간 9 m를 빼도 7 m예요.',
            why: ['', '4초가 된 순간의 속도로 1초를 내내 달렸을 때예요. 3초일 때는 더 느렸어요.', '출발해서 4초 동안 간 거리를 모두 센 값이에요.'],
          },
          {
            h: '딱 4초 만에 24 m 앞의<br>깃발에 닿게 해 보세요', p: '가속도를 정하고 출발시켜 보세요. 오토바이는 멈춘 상태에서 출발해요.',
            s: {a: 1, t: 4}, b: {a: 1, t: 4}, act: 'a', show: [], fix: ['t'], ui: {goal: 24, wait: 1}, btn: '출발', throw: () => 2.4, ok: m => m.s.a === 3, after: {vt: 1, area: 2},
            yes: '맞았어요. 3 m/s²예요', yp: '4초에 24 m면 평균 속도가 6 m/s예요. 나중 속도는 그 2배인 12 m/s, 4초 동안 12 m/s가 늘었으니 12\u00a0÷\u00a04\u00a0= 3 m/s²예요.',
            no: ({s}) => (s.a < 3 ? `4초 동안 ${trim(s1(s))} m만 갔어요. 더 빨리 속도를 올려 보세요.` : `4초 만에 ${trim(s1(s))} m까지 가서 깃발을 지나쳤어요. 가속도를 줄여 보세요.`),
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 't', x: G.X(s1(m.s)), y: G.gy - (m.small ? 62 : 132), r: 34}]; },
    pull(m, id, x) { const G = geo(m); m.set({t: clamp(round(M.timeFor(m.s.a, (x - G.x0) / G.k) * 2) / 2, 1, 4)}, 't'); m.t = 99; },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m;
      if (ui.metro) return metro(g, w, h, m);
      const G = geo(m), {X, gy, back, z, k} = G, by = track(g, w, h, m, G), T = s.t, rate = ui.goal ? 2 : 1.15;
      let t = still || m.hold ? T : min(T, m.t * rate % (T + 2.2));
      if (ui.ask || ui.still) t = ui.ask ? 1 : 0;
      if (ui.goal) t = ui.wait ? 0 : min(T, m.t * rate);
      const d = M.dist(s.a, t), v = M.speed(s.a, t), q = small ? 2.1 : 4.6, aw = small ? 3.4 : 5.4;
      const flag = (x, y, c, n) => { const H = small ? 62 : 132; pen.line(g, [[x, y + 2], [x, y - H]], '#5b6874', small ? 2 : 3); pen.area(g, [[x, y - H], [x + (small ? 16 : 32), y - H + (small ? 6 : 12)], [x, y - H + (small ? 12 : 24)]], c); if (n) pen.chip(g, n, x, y - H - (small ? 11 : 20), fs, {c, W: w}); };
      if (ui.ask) for (const [i, n] of [4, 6, 8].entries()) flag(X(n), gy, ['#e08a3c', '#2f8f9d', '#a03a94'][i], small ? `${n}` : `${n} m`);
      if (ui.goal) flag(X(24), gy, DIST, '24 m');
      if (ui.k) { const x = X(s1(s)); flag(x, gy, DIST); pen.knob(g, x, gy - (small ? 62 : 132), DIST, 'x', m.hot === 't' || m.hold === 't', small ? 11 : 13); }
      /* 한가운데 속도로 내내 달리는 회색 오토바이 */
      if (ui.twin) { const u = M.mean(s.a, T); moto(g, X(u * t), back, z * .9, u * t * 2.2, PALE); pen.chip(g, `내내 ${trim(u)} m/s`, X(u * t) - z, back - z * 1.9 - (small ? 8 : 16), fs, {c: '#4f5c68', W: w}); }
      /* 1초마다 남긴 자리 */
      if (ui.snap || ui.seg || ui.ask) for (let i = 0; i <= T; i++) {
        if (i > t + 1e-6 || abs(i - t) < .04) continue;
        const x = X(M.dist(s.a, i));
        g.save(); g.globalAlpha = .32; moto(g, x, gy, z, 0); g.restore();
        if (ui.snap && !ui.seg && i) { pen.arrow(g, x + 4, gy - z * .7, x + 4 + M.speed(s.a, i) * q, gy - z * .7, 'rgba(35,96,196,.55)', aw - 1); }
      }
      moto(g, X(d), gy, z, d * 2.2, RED, ui.still || ui.wait || t >= T ? 0 : clamp(v / 14, 0, 1));
      if (ui.snap && t > .15) pen.arrow(g, X(d) + 4, gy - z * .7, X(d) + 4 + v * q, gy - z * .7, VEL, aw);
      if (t > .1 && (ui.snap || ui.twin || ui.goal) && !ui.ask) pen.chip(g, `${trim(t)}초`, X(d) - z, gy - z * 1.78 - (small ? 9 : 17), fs, {c: TIME, W: w});
      /* 간 거리의 자 */
      const ry = by + (small ? 29 : 47), bw = small ? 16 : 14;
      if (ui.seg || ui.ask) {
        for (let i = 0; i < T; i++) {
          if (t <= i) break;
          const a = X(M.dist(s.a, i)), b = X(M.dist(s.a, min(i + 1, t)));
          pen.box(g, a, ry - bw / 2, max(1, b - a - (small ? 1 : 2)), bw, 2, i % 2 ? EVEN : ODD);
          if (t >= i + 1 - 1e-6 && (!small || b - a > 11)) pen.text(g, trim(M.nth(s.a, i + 1)) + (small && b - a < 30 ? '' : ' m'), (a + b) / 2, ry + (small ? .5 : 21), small ? 13 : fs, {c: small ? '#fff' : ODD, w: 600, hc: '#f7f9fb', halo: small ? 0 : 5});
        }
        if (ui.ask) pen.text(g, '?', X(5), ry, small ? 17 : 24, {c: DIST, w: 600, hc: '#f7f9fb'});
      } else if (!ui.last && !ui.wait && t > .05) {
        pen.box(g, X(0), ry - bw / 2, max(1, X(d) - X(0)), bw, 2, ODD);
        const n = `${trim(d)} m`, thin = small && X(d) - X(0) < 48;
        pen.text(g, n, thin ? X(d) + 5 : max(X(0) + (small ? 22 : 34), X(d / 2)), ry + (small ? .5 : 21), small ? 13 : fs + 1, {al: thin ? 'left' : 'center', c: small && !thin ? '#fff' : ODD, w: 600, hc: '#f7f9fb', halo: small ? 0 : 5});
      }
      if (ui.last) {
        const a = X(9), b = X(16);
        for (const [x, n] of [[a, '3초'], [b, '4초']]) { g.save(); g.globalAlpha = .5; moto(g, x, gy, z, 0); g.restore(); pen.chip(g, n, x - z, gy - z * 1.78 - (small ? 9 : 17), fs, {c: TIME, W: w}); pen.line(g, [[x, by - (small ? 8 : 16)], [x, ry + 8]], DIST, 1.6, [4, 4]); }
        pen.span(g, a, ry, b, ry, DIST, small ? 2 : 3); pen.text(g, '?', (a + b) / 2, ry - (small ? 1 : 0), small ? 17 : 24, {c: DIST, w: 600, hc: '#f7f9fb'});
      }
      if (ui.vt) vt(g, m, s.a, T, max(.01, t), {area: ui.area, rise: ui.rise});
      if (ui.dial) dial(g, m, v);
    },
  };

  /* ── 2. 위험을 보고 멈추는 자동차: 밟은 뒤 1초마다 5 m/s 씩 느려진다 ── */
  const FARS = 82, REACT = C.orange, REACTT = C.orangeT, BRK = C.plum, STOP = C.red;
  const dec = s => s.dec || 5, dr = s => M.reactDist(s.v, s.r), db = s => M.brakeDist(s.v, dec(s)), ds = s => M.stopDist(s.v, s.r, dec(s));
  const geo2 = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 48 : 104), k = (w - x0 - (small ? 16 : 40)) / FARS, gy = h - (small ? 60 : 138);
    return {x0, k, gy, z: small ? 11.5 : 23, X: d => x0 + d * k, ry: gy + (small ? 20 : 40)};
  };
  /* 옆에서 본 차. 앞 범퍼가 x, 바닥이 y, z 는 1 m */
  const auto = (g, x, y, z, c, dark, roll, brake) => at(g, x, y, z, 0, () => {
    oval(g, -2.05, .02, 2.2, .14, 'rgba(25,35,50,.22)');
    g.save();
    if (brake) { g.translate(-.9, 0); g.rotate(.022); g.translate(.9, 0); }
    g.beginPath(); g.moveTo(-4.1, -.36); g.quadraticCurveTo(-4.2, -.98, -3.75, -1.04); g.lineTo(-3.1, -1.08); g.quadraticCurveTo(-2.75, -1.58, -2.2, -1.6); g.quadraticCurveTo(-1.5, -1.62, -1.0, -1.04); g.quadraticCurveTo(-.1, -.98, -.03, -.62); g.lineTo(0, -.36); g.closePath(); g.fillStyle = c; g.fill();
    pen.area(g, [[-4.12, -.42], [0, -.42], [0, -.3], [-4.05, -.3]], dark);
    g.beginPath(); g.moveTo(-2.92, -1.08); g.quadraticCurveTo(-2.65, -1.46, -2.2, -1.48); g.lineTo(-2.02, -1.48); g.lineTo(-2.02, -1.06); g.closePath(); g.fillStyle = '#d7e9f5'; g.fill();
    g.beginPath(); g.moveTo(-1.9, -1.48); g.quadraticCurveTo(-1.55, -1.44, -1.18, -1.04); g.lineTo(-1.9, -1.06); g.closePath(); g.fillStyle = '#d7e9f5'; g.fill();
    /* 운전하는 사람 */
    pen.dot(g, -1.98, -1.28, .13, '#6d4c38'); pen.dot(g, -1.95, -1.24, .1, '#eec39c');
    pen.box(g, -.22, -.8, .2, .14, .05, '#fff2b8');
    pen.box(g, -4.14, -.92, .14, .2, .05, brake ? '#ff3d2b' : '#b9483c');
    if (brake) { const q = g.createRadialGradient(-4.15, -.82, .02, -4.15, -.82, .7); q.addColorStop(0, 'rgba(255,70,45,.55)'); q.addColorStop(1, 'rgba(255,70,45,0)'); g.fillStyle = q; g.fillRect(-4.9, -1.55, 1.5, 1.5); }
    pen.line(g, [[-1.95, -1.0], [-1.95, -.5]], dark, .04);
    g.restore();
    for (const a of [-3.2, -.9]) { pen.dot(g, a, -.32, .34, '#26313b'); pen.dot(g, a, -.32, .17, '#cdd6dc'); pen.line(g, [[a - cos(roll) * .15, -.32 - sin(roll) * .15], [a + cos(roll) * .15, -.32 + sin(roll) * .15]], '#7c8b97', .05); }
  });
  const street = (g, w, h, m, G) => {
    const {A, small, ui} = m, {gy, X} = G, hy = gy - (small ? 20 : 42), W = w - A.x0;
    pen.fade(g, 0, 0, w, hy, ui.rain ? '#c3ced8' : '#d3e8f8', ui.rain ? '#e4eaef' : '#f4f9fd');
    const cs = ['#f3dcb8', '#dfe8ef', '#ecd3c9', '#dbe5cf', '#e8e0ee'];
    for (let i = 0; i < 7; i++) {
      const x = A.x0 + W * i / 6.7, b = (small ? 34 : 78) + ((i * 29) % 17) * (small ? .9 : 2.2), q = W / 6.7 * .86;
      pen.box(g, x, hy - b, q, b, [3, 3, 0, 0], cs[i % 5]);
      pen.box(g, x - 2, hy - b, q + 4, small ? 3 : 6, 2, 'rgba(90,70,60,.22)');
      for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) pen.box(g, x + q * (.12 + c * .29), hy - b + (small ? 8 : 18) + r * (small ? 11 : 27), q * .18, small ? 6 : 14, 1.5, '#a9c8dc');
      pen.box(g, x + q * .38, hy - (small ? 10 : 22), q * .24, small ? 10 : 22, 1.5, '#a97f58');
    }
    for (let i = 0; i < 5; i++) tree(g, A.x0 + W * (i + .93) / 5.2, hy + (small ? 3 : 6), small ? 6 : 13);
    pen.box(g, 0, hy, w, small ? 6 : 12, 0, '#d9d4c8');
    pen.box(g, 0, hy + (small ? 5 : 10), w, small ? 2 : 4, 0, '#b9b3a5');
    pen.fade(g, 0, hy + (small ? 7 : 14), w, gy + (small ? 6 : 12) - hy - (small ? 7 : 14), ui.rain ? '#65717c' : '#828b94', ui.rain ? '#7a8792' : '#949ca4');
    for (let x = A.x0 - 40; x < w; x += small ? 30 : 58) pen.box(g, x, gy - (small ? 10 : 20), small ? 15 : 30, small ? 1.6 : 3, 1, 'rgba(255,255,255,.55)');
    g.fillStyle = '#f8fafc'; g.fillRect(0, gy + (small ? 6 : 12), w, h);
    if (ui.rain) for (let i = 0; i < 60; i++) { const x = A.x0 + ((i * 97.3 + m.t * 40) % 100) / 100 * W, y = (i * 61.7 + m.t * 260) % gy; pen.line(g, [[x, y], [x - 4, y + (small ? 8 : 14)]], 'rgba(90,130,165,.4)', 1.4); }
    veil(g, m, h, '248,251,253');
  };
  /* 네모(그대로 달린 거리)와 세모(느려지며 간 거리) */
  const vt2 = (g, m, o) => {
    const {s, b, small, A} = m, W = small ? 172 : 330, H = small ? 112 : 196, x = A.x0 + (small ? 7 : 16), y = A.y0 + (small ? -2 : 6), px = small ? 13 : 15, l = small ? 25 : 40, TM = max(6, M.stopTime(s.v, s.r, dec(s))), VM = 20;
    const X = u => x + l + (W - l - (small ? 14 : 26)) * u / TM, V = v => y + H - (small ? 19 : 31) - (H - (small ? 50 : 68)) * v / VM, T = o.t ?? 99, R = min(s.r, T), c = M.carAt(s.v, s.r, dec(s), min(T, 99));
    card(g, x, y, W, H);
    pen.text(g, '속도(m/s)', x + (small ? 7 : 13), y + (small ? 11 : 18), px, {al: 'left', halo: 0, c: C.soft});
    pen.area(g, [[X(0), V(0)], [X(0), V(s.v)], [X(max(0, R)), V(s.v)], [X(max(0, R)), V(0)]], 'rgba(217,100,12,.3)');
    if (T > s.r && !o.one) { const e = min(T, M.stopTime(s.v, s.r, dec(s))); pen.area(g, [[X(s.r), V(0)], [X(s.r), V(s.v)], [X(e), V(c.v)], [X(e), V(0)]], 'rgba(160,58,148,.3)'); }
    if (o.old) { const e = M.stopTime(b.v, b.r, dec(b)); pen.line(g, [[X(0), V(b.v)], [X(b.r), V(b.v)], [X(e), V(0)]], '#7c8893', small ? 1.8 : 2.6, [5, 4]); }
    pen.line(g, [[X(0), V(VM) - (small ? 2 : 5)], [X(0), V(0)], [x + W - (small ? 6 : 12), V(0)]], C.mute, 1.6);
    const P = [[X(0), V(s.v)], [X(max(0, R)), V(s.v)]];
    if (T > s.r && !o.one) P.push([X(min(T, M.stopTime(s.v, s.r, dec(s)))), V(c.v)]);
    pen.line(g, P, VEL, small ? 3 : 4.6);
    pen.text(g, num(s.v), X(0) - (small ? 4 : 7), V(s.v), px, {al: 'right', halo: 0, w: 600});
    for (let i = 1; i <= TM; i++) if (i % (small ? 2 : 1) === 0) pen.text(g, i + (i + (small ? 2 : 1) > TM ? '초' : ''), X(i), V(0) + (small ? 9 : 15), px, {halo: 0, c: C.soft});
    if (o.n) {
      const wide1 = X(s.r) - X(0) > (small ? 34 : 42);
      if (T >= s.r) pen.text(g, trim(dr(s)) + (small ? '' : ' m'), wide1 ? X(s.r / 2) : X(s.r) + 4, V(s.v / 2) + (wide1 ? 0 : small ? -12 : -26), px, {c: REACTT, w: 600, al: wide1 ? 'center' : 'left'});
      if (!o.one && T >= M.stopTime(s.v, s.r, dec(s)) - .01) pen.text(g, trim(db(s)) + (small ? '' : ' m'), X(s.r + M.brakeTime(s.v, dec(s)) * .34), V(s.v * .27), px, {c: BRK, w: 600});
    }
  };
  const halt = {
    k: '멈추기', nick: '위험을 보고 멈추는 차', s: {v: 20, r: 1, dec: 5}, b: {v: 10, r: 1, dec: 5}, act: 'v', cols: '1.1fr 1.15fr 1.25fr',
    n: {
      v: {i: 1, at: [0, 0], n: '달리던 속도', u: 'm/s', min: 5, max: 20, step: 1, x0: 0, c: VEL},
      r: {i: 1, at: [0, 1], n: '보고 밟기까지 시간', u: '초', d: 1, min: .4, max: 2, step: .1, x0: 0, c: REACT, t: REACTT},
      a: {at: [1, 1], n: '밟기 전까지 간 거리', u: 'm', d: 1, fmt: v => trim(v), c: REACT, t: REACTT, f: dr, e: s => `${tint(VEL, num(s.v) + ' m/s')} × ${tint(REACTT, trim(s.r) + '초')}`},
      d: {at: [1, 0], n: '밟은 뒤에 간 거리', u: 'm', d: 1, fmt: v => trim(v), c: BRK, f: db, e: s => `평균 ${tint(VEL, trim(s.v / 2) + ' m/s')} × ${trim(M.brakeTime(s.v, dec(s)))}초`},
      s: {at: [2, .5], n: '멈출 때까지 간 거리', u: 'm', d: 1, fmt: v => trim(v), c: STOP, f: ds, e: s => `${tint(REACTT, trim(dr(s)) + ' m')} + ${tint(BRK, trim(db(s)) + ' m')}`},
    },
    l: [['v', 'd', '평균 속도도 시간도 길어져요'], ['v', 'a'], ['r', 'a'], ['d', 's'], ['a', 's']],
    touch(m) { m.t = .9; },
    steps: [
      {
        k: '예상', h: '속도가 2배면<br>몇 m를 가서야 멈출까요?', p: '10 m/s(시속 36 km)로 달리던 차는 굴러 나온 공을 보고 20 m를 더 가서 멈췄어요. 20 m/s(시속 72 km)라면 어떨까요?',
        show: [], fix: 1, ui: {first: 1}, ask: ['40 m', '60 m', '80 m'],
        a: {h: '3배인 60 m를 가요', show: ['s'], ui: {two: 1, bar: 1}, p: ['2배로 늘어난 부분도 있어요. 그런데 훨씬 많이 늘어난 부분이 하나 더 있어요.', '맞아요. 2배로 늘어난 부분과 4배로 늘어난 부분이 더해져서 3배예요.', '브레이크를 밟은 뒤의 거리는 4배가 맞아요. 밟기 전까지 간 거리는 2배뿐이에요.']},
        go: '나눠서 볼까요?',
      },
      {
        k: '밟기 전', h: '보고 나서 밟을 때까지<br>차는 그대로 달려요', p: '눈으로 보고, 위험을 알아채고, 발을 옮기는 데 1초쯤 걸려요. 그동안 속도는 20 m/s 그대로라서 20 m를 가요. 이것이 <b>공주거리</b>예요.',
        show: ['a'], lit: ['v', 'r', 'a'], fix: 1, ui: {bar: 1, one: 1, vt: 1},
      },
      {
        k: '밟은 뒤', h: '밟고 나면 1초마다<br>5 m/s씩 느려져요', p: '20 m/s가 0이 되기까지 4초, 그동안의 평균 속도는 한가운데인 10 m/s예요. 그래서 40 m를 더 가요. 이것이 <b>제동거리</b>예요.',
        show: ['a', 'd'], lit: ['v', 'd'], fix: 1, ui: {bar: 1, vt: 1, tick: 1},
      },
      {
        k: '합치기', h: '네모는 2배, 세모는 4배로<br>커져서 60 m가 됐어요', p: '회색 점선은 10 m/s로 달리던 차예요. 속도가 2배면 세모는 높이도 폭도 2배라서 넓이가 4배예요. 그래서 빠르게 달릴수록 훨씬 멀리 떨어져야 해요.',
        ui: {bar: 1, vt: 1, old: 1, two: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `시속 ${num(M.kmh(s.v))} km면 보고 나서<br>${trim(ds(s))} m를 가서 멈춰요`, p: '아래 막대를 움직이거나 장면의 주황 손잡이를 끌어 늦게 밟아 보세요. <b>정지거리 = 공주거리 + 제동거리</b>',
        s: {v: 15, r: 1, dec: 5}, ui: {bar: 1, vt: 1, old: 1, two: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '늦어서 2초 뒤에 밟으면<br>몇 m를 더 갈까요?', p: '20 m/s로 달리면서 휴대전화를 봤어요. 앞을 보고 있었다면 1초 만에 밟았을 거예요.',
            s: {v: 20, r: 1, dec: 5}, b: {v: 20, r: 1, dec: 5}, act: 'r', show: [], fix: 1, ui: {late: 1, bar: 1, park: 1}, after: {late: 2, park: 0, two: 1, vt: 1}, then: m => { m.to({r: 2}); m.t = 0; }, ask: ['10 m', '20 m', '40 m'], ok: 1,
            yes: '맞았어요. 20 m를 더 가요', yp: '늦은 1초 동안에도 차는 20 m/s 그대로 달려요. 밟은 뒤에 가는 거리는 달라지지 않아요.',
            why: ['느려지는 동안의 평균 속도로 센 값이에요. 밟기 전에는 조금도 느려지지 않아요.', '', '밟기 전 2초 동안 간 거리를 모두 센 값이에요. 1초 만에 밟아도 20 m는 가요.'],
          },
          {
            h: '50 m 앞에 상자가 있어요.<br>몇 초 안에 밟아야 할까요?', p: '20 m/s로 달리다 떨어진 상자를 봤어요. 밟기까지의 시간을 맞춰서 상자 바로 앞에 서 보세요.',
            s: {v: 20, r: 1.5, dec: 5}, b: {v: 20, r: 1.5, dec: 5}, act: 'r', show: [], fix: ['v'], ui: {crate: 50, park: 1}, btn: '달려 보기', throw: m => (.8 + M.stopTime(20, m.s.r, 5)) / 1.5 + .4, after: {bar: 1, vt: 1, park: 0}, ok: m => abs(m.s.r - .5) < .01,
            yes: '맞았어요. 0.5초예요', yp: '밟은 뒤에만 40 m를 가요. 50 m에서 40 m를 빼면 10 m가 남고, 20 m/s로는 0.5초면 다 가요. 미리 속도를 줄이는 쪽이 훨씬 안전해요.',
            no: ({s}) => (s.r > .5 ? `${trim(ds(s))} m를 가서 상자를 밀어냈어요. 더 빨리 밟아야 해요.` : `${trim(ds(s))} m에서 멈췄어요. 조금 더 늦게 밟아도 돼요.`),
          },
          {
            h: '빗길에서는<br>어느 거리가 길어질까요?', p: '마른 길에서는 1초에 5 m/s씩, 젖은 길에서는 2.5 m/s씩 느려져요. 달리던 속도와 밟기까지의 시간은 같아요.',
            s: {v: 10, r: 1, dec: 2.5}, b: {v: 10, r: 1, dec: 5}, show: [], fix: 1, ui: {rain: 1, park: 1}, after: {park: 0, two: 1, bar: 1, vt: 1, old: 1}, then: m => { m.t = 0; }, ask: ['밟기 전까지 간 거리만', '밟은 뒤에 간 거리만', '두 거리 모두'], ok: 1,
            yes: '맞았어요. 밟은 뒤의 거리만<br>2배가 돼요', yp: '밟기 전에는 길이 젖었든 말랐든 똑같이 10 m를 가요. 밟은 뒤에는 멈추기까지 2배 오래 걸려서 10 m가 20 m로 늘어요.',
            why: ['밟기 전에는 아직 느려지지 않아요. 미끄러운 길이 그때도 영향을 줄까요?', '', '보고 밟을 때까지 걸리는 시간은 같다고 했어요. 그동안 간 거리도 달라질까요?'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo2(m); return [{id: 'r', x: G.X(dr(m.s)), y: G.ry, r: 32}]; },
    pull(m, id, x) { const G = geo2(m); m.set({r: clamp(round((x - G.x0) / G.k / m.s.v * 10) / 10, .4, 2)}, 'r'); m.t = 99; },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs, A} = m, G = geo2(m), {X, gy, z, ry} = G, PRE = .8, T = M.stopTime(s.v, s.r, dec(s)), rate = 1.5;
      street(g, w, h, m, G);
      const run = PRE + T + 2.4;
      let t = still || m.hold ? 99 : ui.crate && !m.hold ? min(m.t * rate - PRE, 99) : m.t * rate % run - PRE;
      if (ui.one) t = still ? s.r : min(s.r, m.t * .8 % (PRE + s.r + 1.8) - PRE);
      if (ui.first || (ui.park && ui.wait !== 0)) t = ui.crate || ui.late === 1 || ui.rain ? -PRE * .02 : 0;
      const go = (q, u) => (u < 0 ? {x: q.v * u, v: q.v} : M.carAt(q.v, q.r, dec(q), u)), c = go(s, t), parked = ui.first || (ui.park && ui.wait !== 0);
      const line = (x, col, H) => pen.line(g, [[x, gy - H], [x, ry + (small ? 8 : 14)]], col, small ? 1.6 : 2.2, [5, 4]);
      /* 길에 나온 것 */
      const bx = ui.crate ? max(X(ui.crate), ui.park && ui.wait !== 0 ? 0 : X(c.x)) : X(FARS * .955);
      if (ui.crate) { const q = small ? 13 : 27; pen.box(g, bx, gy - q, q, q, 2, '#c99a63'); pen.line(g, [[bx + q * .5, gy - q], [bx + q * .5, gy]], '#a87a45', small ? 2.4 : 5); pen.line(g, [[bx, gy - q * .55], [bx + q, gy - q * .55]], '#b98952', small ? 1.4 : 2.4); line(X(ui.crate), '#5d6b77', small ? 24 : 50); pen.chip(g, '50 m', X(ui.crate), gy - (small ? 32 : 66), fs, {W: w}); }
      else if (!small || !ui.vt) { const r = small ? 4 : 8, y = gy - r - (small ? 3 : 6); pen.ball(g, bx, y, r, '#e4523c'); pen.line(g, [[bx - r * .8, y - r * .3], [bx + r * .8, y + r * .3]], '#fff', small ? 1 : 1.8); }
      line(X(0), '#fff', small ? 22 : 46);
      /* 견주는 회색 차 */
      if (ui.first) { auto(g, X(20), gy - (small ? 12 : 24), z * .92, '#aab4bd', '#7c8893', 0, 1); pen.span(g, X(0), gy - (small ? 32 : 66), X(20), gy - (small ? 32 : 66), '#4f5c68', small ? 2 : 2.6, 5); pen.chip(g, '10 m/s로 달리던 차 20 m', X(small ? 20 : 11), gy - (small ? 46 : 90), fs, {al: small ? 'center' : 'left', c: '#4f5c68', W: w}); }
      if (t > s.r) for (const q of [-3.2, -.9]) pen.line(g, [[X(dr(s)) + q * z, gy - 1], [X(c.x) + q * z, gy - 1]], 'rgba(25,32,40,.45)', small ? 1.8 : 3.2);
      const stop = t >= T, brake = !parked && t >= s.r;
      auto(g, X(c.x), gy, z, '#3f7fd0', '#2f62a6', c.x * 3, brake);
      /* 본 순간의 느낌표 */
      if (!parked && t >= 0 && t < s.r + .05) { const x = X(c.x) - z * 2, y = gy - z * 1.62 - (small ? 11 : 20), r = small ? 9 : 16; pen.dot(g, x, y, r, REACT); pen.text(g, '!', x, y + .5, small ? 14 : 24, {halo: 0, c: '#fff', w: 700}); }
      if (parked) { pen.arrow(g, X(0) + 4, gy - .7 * z, X(0) + 6 + s.v * (small ? 2 : 4.2), gy - .7 * z, '#fff', small ? 4 : 6.4); pen.chip(g, `${num(s.v)} m/s`, X(0) + s.v * (small ? 2 : 4.2) + (small ? 12 : 20), gy - .7 * z, fs, {al: 'left', c: VEL, W: w}); }
      else if (!stop && !ui.one) pen.chip(g, `${num(c.v)} m/s`, X(c.x) + (small ? 6 : 12), gy - .72 * z, fs, {al: 'left', c: VEL, W: w});
      /* 1초마다의 자리 */
      if (ui.tick) for (let i = 1; i <= M.brakeTime(s.v, dec(s)); i++) { const q = M.carAt(s.v, s.r, dec(s), s.r + i - 1e-9); if (t >= s.r + i - .02 && (!small || i % 2 === 0)) { pen.dot(g, X(q.x), gy + (small ? 2 : 4), small ? 2.6 : 4.4, '#fff'); pen.text(g, num(q.v), X(q.x), gy - (small ? 26 : 56), small ? 13 : 15, {c: VEL, w: 600}); } }
      /* 간 거리의 자 */
      const bh = small ? 9 : 17, R = min(dr(s), max(0, c.x)), full = m.hold || ui.late === 1;
      if (ui.bar) {
        const e1 = X(full ? dr(s) : R), e2 = X(full ? ds(s) : max(R, c.x));
        if (e1 > X(0) + 1) pen.box(g, X(0), ry - bh / 2, e1 - X(0), bh, 2, REACT);
        if (!ui.one && e2 > e1 + 1) pen.box(g, e1 + 1, ry - bh / 2, e2 - e1 - 1, bh, 2, BRK);
        const ly = ry + (small ? 15 : 27);
        if (full || t >= s.r - 1e-6) pen.text(g, small ? `${trim(dr(s))} m` : `밟기 전 ${trim(dr(s))} m`, small ? (X(0) + X(dr(s))) / 2 : max((X(0) + X(dr(s))) / 2, X(0) + 46), ly, fs, {c: REACTT, w: 600, hc: '#f8fafc'});
        if (!ui.one && (full || stop)) { const c2 = X(dr(s) + db(s) / 2); pen.text(g, small ? `${trim(db(s))} m` : `밟은 뒤 ${trim(db(s))} m`, max(c2, small ? X(dr(s) / 2) + 36 : X(0) + 160), ly, fs, {c: BRK, w: 600, hc: '#f8fafc'}); pen.chip(g, `${trim(ds(s))} m`, X(ds(s)) + (small ? 5 : 10), ry, fs + (small ? 0 : 2), {al: 'left', c: STOP, W: w}); }
      }
      if (ui.two && !ui.k) {
        const y = ry + (small ? 31 : 56), q = small ? 5 : 9;
        pen.box(g, X(0), y - q / 2, X(dr(b)) - X(0), q, 2, '#c9a88c'); pen.box(g, X(dr(b)) + 1, y - q / 2, X(ds(b)) - X(dr(b)) - 1, q, 2, '#bda3b9');
        pen.text(g, ui.late ? `${small ? '1초면' : '1초 만에 밟으면'} ${trim(ds(b))} m` : ui.rain ? `마른 길 ${trim(ds(b))} m` : `${num(b.v)} m/s면 ${trim(ds(b))} m`, X(ds(b)) + (small ? 6 : 12), y, fs - 1, {al: 'left', c: '#4f5c68', hc: '#f8fafc'});
      }
      if (ui.k) pen.knob(g, X(dr(s)), ry, REACT, 'x', m.hot === 'r' || m.hold === 'r', small ? 11 : 13);
      if (ui.vt) vt2(g, m, {t: m.hold ? 99 : t < 0 ? 0 : t, old: ui.old, one: ui.one, n: 1});
    },
  };
  Flow.add('P12-01', {parts: [start, halt]});
})();
