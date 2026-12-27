/* P14-01 역학적 에너지 보존: 놀이공원의 롤러코스터. 레일 아래 파란 기둥이 위치 에너지, 레일에서 점선까지 주황 기둥이 운동 에너지다.
   높이에 비례하므로 기둥의 길이를 그대로 견줄 수 있다. 계산은 P14-01-model.js (g = 10 m/s², 마찰 없음) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, still} = Flow, M = window.P14_01;
  const {min, max, abs, round, PI, sin, cos, atan2, hypot} = Math;
  const HI = C.blue, FAST = C.orange, FASTT = C.orangeT, SPD = C.plum, MASS = '#7b5a2e', DROP = C.green, GREY = '#76838f';
  const at = (g, x, y, a, s, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); f(); g.restore(); };
  const kJ = (m, y) => M.potential(m, y) / 1000, RATE = 1.45;

  /* ── 자리 ── */
  const geo = m => {
    const {w, h, A, small} = m, pl = small ? 40 : 84, pr = small ? 4 : 16, W = w - A.x0 - pl - pr, kx = W / M.XE, yb = h - (small ? 20 : 48);
    const ky = min(kx * 1.15, (yb - A.y0 - (small ? 26 : 46)) / 45.5), x0 = A.x0 + pl;
    return {kx, ky, yb, x0, X: x => x0 + x * kx, Y: y => yb - y * ky, z: small ? .56 : clamp(kx / 7, .8, 1.15)};
  };

  /* ── 놀이공원 ── */
  const park = (g, w, h, m, G) => {
    const {A, small} = m, {yb} = G, W = w - A.x0, X = k => A.x0 + W * k, q = small ? .5 : 1;
    pen.fade(g, 0, 0, w, yb, '#d3e9fa', '#f7fbfe');
    for (const [x, y, s] of [[.4, .13, 1], [.78, .3, .8], [.16, .42, .6]]) for (const [a, b, r] of [[-22, 4, 12], [-6, -3, 17], [13, 0, 14], [27, 5, 9]]) pen.dot(g, X(x) + a * s * q, yb * y + (small ? 6 : 34) + b * s * q, r * s * q, 'rgba(255,255,255,.85)');
    /* 멀리 있는 관람차 */
    const cx = X(.9), R = (small ? 27 : 74), cy = yb - R * 1.32, a0 = still ? .2 : m.t * .06;
    g.save();
    g.globalAlpha = .5;
    pen.line(g, [[cx - R * .5, yb], [cx, cy], [cx + R * .5, yb]], '#b9c7d6', 4 * q);
    for (let i = 0; i < 12; i++) { const a = a0 + i * PI / 6; pen.line(g, [[cx, cy], [cx + R * cos(a), cy + R * sin(a)]], '#c7d3df', 1.6 * q); }
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#b3c3d3'; g.lineWidth = 4 * q; g.stroke();
    for (let i = 0; i < 12; i++) { const a = a0 + i * PI / 6; pen.box(g, cx + R * cos(a) - 6 * q, cy + R * sin(a), 12 * q, 11 * q, 3 * q, ['#f2a7a0', '#f4d58b', '#a9cfe8', '#c7b6e6'][i % 4]); }
    g.restore();
    /* 천막과 나무 */
    const tent = (x, s, c) => { pen.box(g, x - 22 * s, yb - 20 * s, 44 * s, 20 * s, 2, '#fdf6ea'); for (let i = 0; i < 6; i++) pen.area(g, [[x, yb - 46 * s], [x - 26 * s + i * 52 * s / 6, yb - 20 * s], [x - 26 * s + (i + 1) * 52 * s / 6, yb - 20 * s]], i % 2 ? '#fdf6ea' : c); pen.line(g, [[x, yb - 46 * s], [x, yb - 55 * s]], '#a98e6d', 1.6 * s); pen.area(g, [[x, yb - 55 * s], [x + 9 * s, yb - 52 * s], [x, yb - 49 * s]], c); };
    g.save(); g.globalAlpha = .75; tent(X(.72), q * .9, '#ef9d8f'); tent(X(.28), q * .8, '#8dbfe3'); g.restore();
    for (let i = 0; i < 11; i++) { const x = X((i + .4) / 10.6), r = (9 + i * 7 % 6) * q; pen.line(g, [[x, yb], [x, yb - r * 1.5]], '#9a7a56', 3 * q); pen.dot(g, x, yb - r * 1.9, r, i % 2 ? '#a9d09a' : '#9bc78f'); }
    pen.fade(g, 0, yb, w, h - yb, '#b8d9a2', '#a5cc8e');
    g.fillStyle = '#d9caa6'; g.fillRect(0, yb, w, small ? 3 : 5);
    if (A.x0) {
      const s = g.createLinearGradient(A.x0 - 60, 0, A.x0 + 30, 0);
      s.addColorStop(0, 'rgba(250,252,254,1)'); s.addColorStop(1, 'rgba(250,252,254,0)');
      g.fillStyle = '#fafcfe'; g.fillRect(0, 0, A.x0 - 59, h);
      g.fillStyle = s; g.fillRect(A.x0 - 60, 0, 90, h);
    }
  };
  /* 철골과 레일 */
  const frame = (g, m, G, y, soft) => {
    const {X, Y, yb} = G, {small} = m, q = small ? .6 : 1, c = soft ? 'rgba(176,152,120,.38)' : '#c3a884', d = 4;
    let p = null;
    for (let x = -9; x <= M.XE; x += d) {
      const a = X(x), b = Y(y(x));
      if (yb - b < 6) { p = null; continue; }
      pen.line(g, [[a, b], [a, yb]], c, 2.6 * q);
      if (p) for (let v = yb, s = (small ? 17 : 34); v > max(b, p[1]) + s * .5; v -= s) { const t = max(v - s, max(b, p[1])); pen.line(g, [[p[0], v], [a, t]], c, 1.3 * q); pen.line(g, [[a, v], [p[0], v]], c, 1.3 * q); }
      p = [a, b];
    }
  };
  const rail = (g, m, G, y, c = '#c8402f', d = 0) => {
    const {X, Y} = G, q = m.small ? .6 : 1, P = [];
    for (let x = -11; x <= M.XE + 3; x += .75) P.push([X(x), Y(y(x)) + d]);
    pen.line(g, P.map(([a, b]) => [a, b + 5 * q]), 'rgba(60,40,30,.35)', 2 * q);
    P.forEach(([a, b], i) => { if (i % 2) pen.line(g, [[a, b], [a, b + 5 * q]], c, 1.6 * q); });
    pen.line(g, P, c, 4 * q);
    pen.line(g, P.map(([a, b]) => [a, b - 1 * q]), 'rgba(255,255,255,.4)', 1.2 * q);
  };
  /* 열차 한 칸: 원점은 레일에 닿는 가운데, 길이 40 */
  const HAIR = ['#4b3526', '#2d3640', '#8a5a2c', '#5b3a4e'], CLOTH = ['#f2b632', '#5aa9dc', '#e887a6', '#8cc06a'];
  const car = (g, x, y, a, z, o) => at(g, x, y, a, z, () => {
    const {n, c, dark, front, up, i} = o;
    for (let k = 0; k < n; k++) {
      const X = n === 1 ? 0 : n === 2 ? -8 + k * 16 : -12 + k * 12, w = still ? 0 : sin(o.t * 9 + k * 2 + i) * 1.6, id = (k + i * 2) % 4;
      pen.line(g, [[X, -20], [X, -13]], CLOTH[id], 9);
      if (up) { pen.line(g, [[X - 3, -20], [X - 7, -35 + w]], '#f0c39c', 2.8); pen.line(g, [[X + 3, -20], [X + 6, -35 - w]], '#f0c39c', 2.8); }
      pen.dot(g, X, -26, 5.2, '#f0c39c');
      g.beginPath(); g.arc(X, -27.2, 5.3, PI * .95, PI * 2.05); g.fillStyle = HAIR[id]; g.fill();
    }
    g.beginPath(); g.moveTo(-19, -6); g.lineTo(-19, -17); g.quadraticCurveTo(-18, -19, -15, -19); g.lineTo(-13, -14); g.lineTo(13, -14);
    if (front) { g.quadraticCurveTo(24, -15, 27, -7); g.lineTo(25, -4); } else { g.lineTo(15, -17); g.lineTo(19, -17); g.lineTo(19, -5); }
    g.lineTo(-16, -4); g.closePath(); g.fillStyle = c; g.fill();
    pen.line(g, [[-17, -8.5], [front ? 24 : 18, -8.5]], '#fff', 1.8);
    if (front) pen.dot(g, 21, -9.6, 2, '#fff3bf');
    for (const q of [-12, 12]) { pen.dot(g, q, -3, 3.4, dark); pen.dot(g, q, -3, 1.3, '#fff'); }
  });
  const train = (g, m, G, y, x, o = {}) => {
    const {X, Y, z} = G, L = 41 * z, P = p => [X(p), Y(y(p)) + (o.d || 0)], n = o.cars || (m.small ? 2 : 3), step = .12;
    let p = x, [a, b] = P(p);
    /* 앞 칸이 x 에 오고 뒤 칸은 레일을 따라 이어진다 */
    const seat = [];
    for (let i = 0; i < n; i++) {
      const q = P(p + .35), r = P(p - .35);
      seat.push([a, b, atan2(q[1] - r[1], q[0] - r[0])]);
      for (let l = 0; l < L;) { p -= step; const t = P(p); l += hypot(t[0] - a, t[1] - b); [a, b] = t; if (p < -40) break; }
    }
    for (let i = n - 1; i > 0; i--) pen.line(g, [seat[i], seat[i - 1]].map(s => [s[0] + sin(s[2]) * 7 * z, s[1] - cos(s[2]) * 7 * z]), '#4d5a66', 3 * z);
    seat.forEach((s, i) => car(g, s[0], s[1], s[2], z, {n: o.n || 2, c: o.c || '#2f8f8a', dark: '#2b3640', front: !i, up: o.up, i, t: m.t}));
    return seat[0];
  };
  /* 에너지 기둥: 파랑은 땅에서 레일까지, 주황은 레일에서 점선까지 */
  const pillars = (g, m, G, y, top, ui, hot) => {
    const {X, Y, yb, kx} = G, d = 2, w = d * kx * .74;
    for (let x = -8; x <= M.XE - 1; x += d) {
      const v = y(x), me = hot != null && abs(x - hot) <= d / 2, a = X(x) - w / 2;
      if (v > top + .2) continue;
      if (ui.pe && v > .1) { g.fillStyle = me ? 'rgba(35,96,196,.95)' : 'rgba(35,96,196,.36)'; g.fillRect(a, Y(v), w, yb - Y(v)); }
      if (ui.ke && top - v > .1) { g.fillStyle = me ? 'rgba(224,112,28,.98)' : 'rgba(224,112,28,.38)'; g.fillRect(a, Y(top), w, Y(v) - Y(top)); }
    }
  };
  /* 지금 열차가 있는 곳의 에너지 표 */
  const board = (g, m, G, rows, x, y) => {
    const {small} = m, px = small ? 13 : 15, L = small ? 17 : 24, wd = small ? 142 : 184, H = rows.length * L + (small ? 7 : 14);
    g.save(); g.shadowColor = 'rgba(30,50,75,.18)'; g.shadowBlur = 9; g.shadowOffsetY = 2; pen.box(g, x, y, wd, H, 9, 'rgba(255,255,255,.95)'); g.restore();
    rows.forEach(([t, v, c, tc], i) => {
      const Y = y + (small ? 12 : 19) + i * L;
      if (c) pen.box(g, x + (small ? 7 : 12), Y - (small ? 4.5 : 6), small ? 9 : 12, small ? 9 : 12, 2.5, c); else pen.line(g, [[x + 8, Y - L / 2], [x + wd - 8, Y - L / 2]], C.line, 1.4);
      pen.text(g, t, x + (small ? 21 : 32), Y, px, {al: 'left', halo: 0, w: 500, c: C.ink});
      pen.text(g, v, x + wd - (small ? 7 : 12), Y, px, {al: 'right', halo: 0, w: 600, c: tc || C.ink});
    });
  };

  const D = s => M.drop(s.H, s.h), V = s => M.speed(s.H, s.h), over = s => s.h >= s.H;
  const X = {
    s: {H: 30, h: 10, m: 500}, b: {H: 30, h: 10, m: 500}, act: 'h', cols: '1.05fr 1.05fr 1.15fr 1fr',
    n: {
      H: {i: 1, at: [0, 0], n: '출발한 높이', u: 'm', min: 10, max: 45, step: 1, x0: 0, c: '#46596a'},
      h: {i: 1, at: [0, 1], n: '둘째 언덕의 높이', u: 'm', min: 0, max: 45, step: 1, c: HI},
      d: {at: [1, 0], n: '내려온 높이', u: 'm', un: s => (s.h > s.H ? '' : 'm'), c: DROP, f: D, fmt: (x, s) => (s.h > s.H ? '못 올라가요' : num(x)), tag: (s, b) => (s.h > s.H || !D(b) || (s.H === b.H && s.h === b.h && s.m === b.m) ? '' : Flow.times(D(s) / D(b))), e: s => (s.h > s.H ? '출발한 곳보다 높아요' : `${tint('#46596a', num(s.H) + ' m')} − ${tint(HI, num(s.h) + ' m')}`)},
      m: {i: 1, at: [1, 1], n: '열차의 질량', u: 'kg', min: 500, max: 1500, step: 250, x0: 0, c: MASS},
      K: {at: [2, .5], n: '늘어난 운동 에너지', u: 'kJ', c: FAST, t: FASTT, f: s => kJ(s.m, D(s)), e: s => `${tint(MASS, num(s.m) + ' kg')} × 10 × ${tint(DROP, num(D(s)) + ' m')}`},
      v: {at: [3, .5], n: '꼭대기에서 속력', u: 'm/s', d: 1, c: SPD, f: V, e: s => `√(2 × 10 × ${num(D(s))})`},
    },
    l: [['H', 'd'], ['h', 'd'], ['d', 'K', '1 m마다 똑같이'], ['m', 'K'], ['K', 'v']],
    steps: [
      {
        k: '예상', h: '출발점보다 높은 언덕을<br>넘을 수 있을까요?', p: '열차가 30 m 높이에서 가만히 출발해요. 둘째 언덕은 35 m예요. 마찰은 없다고 봐요.',
        s: {H: 30, h: 35, m: 500}, b: {H: 30, h: 35, m: 500}, show: [], fix: 1, ui: {park: 1, tall: 1}, ask: ['속력이 붙어서 넘는다', '30 m까지만 올라간다', '30 m에 못 미쳐 멈춘다'],
        a: {
          h: '꼭 출발한 높이까지만<br>올라갔다가 되돌아와요', show: ['d'], ui: {tall: 1, line: 1, tip: 1},
          p: ['맨 아래에서 아주 빨라지는 것은 맞아요. 그런데 그 빠르기는 30 m를 내려오며 얻은 것이라, 30 m를 오르면 다 써 버려요.', '맞아요. 30 m에 닿는 순간 속력이 0이 되고 뒤로 미끄러져 내려와요. 5 m가 모자라요.', '마찰이 있으면 그래요. 마찰이 없으면 30 m까지는 꼭 올라가요.'],
        },
        go: '왜 30 m일까요?',
      },
      {
        k: '위치 에너지', h: '내려오면<br>위치 에너지가 줄어요', p: '파란 기둥은 그 자리의 위치 에너지예요. 500 kg 열차는 1 m 내려올 때마다 5 kJ씩 내놓아요. 둘째 언덕까지 20 m 내려오면 100 kJ이에요. <b>mgh</b>',
        s: {H: 30, h: 10, m: 500}, show: ['d'], lit: ['H', 'h', 'd'], fix: 1, ui: {pe: 1, line: 1, d: 1, sum: 1},
      },
      {
        k: '운동 에너지', h: '줄어든 만큼<br>운동 에너지가 늘어요', p: '주황 기둥이 운동 에너지예요. 레일이 낮아져 파랑이 짧아지면 주황이 꼭 그만큼 길어져요. 다시 올라가면 거꾸로 바뀌고요. <b>½mv²</b>',
        s: {H: 30, h: 10, m: 500}, show: ['d', 'K'], lit: ['d', 'm', 'K'], fix: 1, ui: {pe: 1, ke: 1, line: 1, sum: 2},
      },
      {
        k: '합', h: '둘을 더하면<br>어디서나 150 kJ이에요', p: '기둥 끝이 모두 같은 높이의 점선에 닿아요. 이 합을 <b>역학적 에너지</b>라고 해요. 점선보다 높은 언덕을 넘으려면 운동 에너지가 0보다 작아야 하니 갈 수 없어요.',
        s: {H: 30, h: 24, m: 500}, b: {H: 30, h: 24, m: 500}, show: ['d', 'K'], lit: ['d', 'K'], fix: 1, ui: {pe: 1, ke: 1, line: 1, sum: 3},
      },
      {
        k: '합치기', h: '20 m 내려온 곳에서는<br>20 m/s로 달려요', p: '100 kJ이 모두 운동 에너지가 되었어요. ½ × 500 kg × v² = 100000 J이니 v² = 400, v = 20 m/s예요. 높이 h만큼 내려오면 <b>v = √(2gh)</b>',
        s: {H: 30, h: 10, m: 500}, fix: 1, ui: {pe: 1, ke: 1, line: 1, d: 1, v: 1, sum: 2},
      },
      {
        k: '질량', h: '사람이 가득 탄 열차도<br>똑같이 빨라요', p: '2배 무거우면 내놓는 위치 에너지도 2배예요. 그런데 무거운 만큼 빨라지기도 2배 어려워서 속력은 그대로예요. 뒤쪽 회색 열차는 500 kg이에요.',
        s: {H: 30, h: 10, m: 1000}, b: {H: 30, h: 10, m: 500}, act: 'm', lit: ['m', 'K', 'v'], fix: 1, ui: {twin: 1, v: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.h > s.H ? `${num(s.H)} m에서 출발하면<br>${num(s.h)} m 언덕은 못 넘어요` : s.h === s.H ? '출발한 높이와 같으면<br>꼭대기에서 멈춰 서요' : `${num(D(s))} m 내려온 곳에서<br>${trim(V(s))} m/s로 달려요`), p: '출발점과 둘째 언덕의 손잡이를 위아래로 끌어 보세요. 열차의 질량도 바꿔 보세요. <b>½mv² + mgh = 일정</b>',
        s: {H: 40, h: 20, m: 500}, b: {H: 40, h: 30, m: 500}, ui: {pe: 1, ke: 1, line: 1, v: 1, k: 1, sum: 2},
      },
      {
        k: '문제', tasks: [
          {
            h: '45 m에서 출발한 열차는<br>맨 아래에서 얼마나 빠를까요?', p: '가만히 출발해서 땅 높이까지 내려와요. 마찰은 없어요.',
            s: {H: 45, h: 0, m: 500}, b: {H: 45, h: 0, m: 500}, show: [], fix: 1, ui: {park: 1}, after: {park: 0, pe: 1, ke: 1, line: 1, v: 1}, then: m => { m.t = 0; }, ask: ['21 m/s', '30 m/s', '45 m/s'], ok: 1,
            yes: '맞았어요. 30 m/s예요', yp: 'v² = 2 × 10 × 45 = 900이니 v = 30 m/s예요. 시속 108 km지요.',
            why: ['운동 에너지의 ½을 빼먹은 값이에요. ½v² = 10 × 45로 놓아 보세요.', '', '내려온 높이를 그대로 속력으로 옮긴 값이에요. 높이가 같은 것은 에너지예요.'],
          },
          {
            h: 'P와 Q의 높이가 같아요.<br>어디에서 더 빠를까요?', p: 'P는 내려가는 길, Q는 올라가는 길이에요. 둘 다 땅에서 10 m예요.',
            s: {H: 30, h: 22, m: 500}, b: {H: 30, h: 22, m: 500}, show: [], fix: 1, ui: {pq: 1}, after: {pq: 2, pe: 1, ke: 1, line: 1}, ask: ['내려가는 P', '올라가는 Q', '둘이 같다'], ok: 2,
            yes: '맞았어요. 둘 다 20 m/s예요', yp: '높이가 같으면 위치 에너지가 같고, 합이 그대로니 운동 에너지도 같아요. 가는 쪽만 다르고 빠르기는 같아요.',
            why: ['P에서는 빨라지는 중이에요. 하지만 그 순간의 빠르기는 높이가 정해요.', 'Q는 맨 아래를 지나온 뒤예요. 그런데 다시 올라오며 느려졌어요. 얼마나 느려졌을까요?', ''],
          },
          {
            h: '처음부터 10 m/s로 출발하면<br>몇 m까지 올라갈까요?', p: '30 m 높이의 승강장에서 열차를 10 m/s로 밀어 줘요. 둘째 언덕은 45 m예요.',
            s: {H: 30, h: 45, m: 500}, b: {H: 30, h: 45, m: 500}, show: [], lit: [], keep: 1, fix: 1, ui: {park: 1, v0: 10, tall: 1}, after: {park: 0, line: 1, pe: 1, ke: 1, tip: 1}, then: m => { m.t = 0; }, ask: ['30 m', '35 m', '40 m'], ok: 1,
            yes: '맞았어요. 35 m예요', yp: '½ × 10² = 10 × 5예요. 처음에 준 운동 에너지가 5 m만큼의 위치 에너지로 바뀌어서 5 m 더 올라가요.',
            why: ['가만히 출발했을 때의 높이예요. 이번에는 처음부터 운동 에너지가 있어요.', '', '10 m/s를 그대로 10 m로 옮긴 값이에요. ½ × 10²을 10으로 나눠 보세요.'],
          },
          {
            h: '언덕 꼭대기를 10 m/s로 넘게<br>언덕의 높이를 맞추세요', p: '열차는 40 m에서 가만히 출발해요. 너무 느리면 언덕에서 멈추고, 너무 빠르면 몸이 붕 떠요.',
            s: {H: 40, h: 15, m: 500}, b: {H: 40, h: 15, m: 500}, show: [], fix: ['H', 'm'], ui: {k: 2, wait: 1, goal: 1}, btn: '출발', throw: m => { m.t = 0; const R = trip(m); return min(6.5, (R.back ? R.T : M.timeTo(R, M.XB)) / RATE + .25); }, after: {pe: 1, ke: 1, line: 1, v: 1, goal: 0},
            ok: m => m.s.h === 35, yes: '맞았어요. 35 m예요', yp: '½ × 10² = 10 × 5이니 5 m만 내려오면 돼요. 40 − 5 = 35 m예요.',
            no: ({s}) => (over(s) ? '언덕을 넘지 못하고 되돌아왔어요. 조금 낮춰 보세요.' : s.h < 35 ? `꼭대기에서 ${num(V(s), 1)} m/s였어요. 언덕을 높여 보세요.` : `꼭대기에서 ${num(V(s), 1)} m/s로 너무 느려요. 언덕을 조금 낮춰 보세요.`),
          },
        ],
      },
    ],
    touch(m) { m.t = 0; },
    knobs(m) {
      const {ui, s, small} = m;
      if (!ui.k) return [];
      const G = geo(m), k = [{id: 'h', x: G.X(M.XB), y: G.Y(s.h), r: 36}];
      if (ui.k === 1) k.push({id: 'H', x: G.X(-6), y: G.Y(s.H) + (small ? 19 : 32), r: 34});
      return k;
    },
    pull(m, id, x, y) {
      const G = geo(m);
      if (id === 'h') m.set({h: clamp(round((G.yb - y) / G.ky), 0, 45)}, 'h');
      else m.set({H: clamp(round((G.yb - y + (m.small ? 19 : 32)) / G.ky), 10, 45)}, 'H');
      m.t = 0;
    },
    drop(m) { m.t = 0; },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs, A} = m, G = geo(m), {X, Y, yb} = G, v0 = ui.v0 || 0, R = trip(m), top = M.reach(s.H, v0), y = x => M.yAt(x, s.H, s.h), q = small ? .6 : 1;
      const show = ui.pe || ui.ke, wait = ui.park || ui.wait === 1 || m.hold, run = R.back ? 2 * R.T + .9 : R.T + 1.6;
      let t = wait ? 0 : ui.wait === 0 && !show ? m.t * RATE : m.t * RATE % run;
      if (still && !wait) t = R.back ? R.T : M.timeTo(R, M.XB);
      if (R.back && t > 2 * R.T) t = 0;
      const p = M.posAt(R, t);
      park(g, w, h, m, G);
      if (ui.twin) { const d = small ? -20 : -38, q = small ? .6 : 1; for (let x = -9; x <= M.XE; x += 8) pen.line(g, [[X(x) + 6 * q, Y(y(x)) + d], [X(x) + 6 * q, yb]], '#d3dae1', 2.4 * q); rail(g, m, G, y, '#aab4bd', d); train(g, m, G, y, p.x, {n: 1, c: '#8f9ba6', up: p.v > 6, d}); }
      frame(g, m, G, y, show);
      if (show) pillars(g, m, G, y, top, ui, p.x);
      /* 처음 역학적 에너지의 높이 */
      if (ui.line) {
        pen.line(g, [[X(-9), Y(top)], [w - 4, Y(top)]], ui.ke ? FASTT : '#46596a', small ? 1.8 : 2.6, [8, 6]);
        if (!(small && (ui.sum || ui.tip)) && !(v0 && ui.tip)) pen.chip(g, v0 ? `${num(top)} m` : `출발한 높이 ${num(s.H)} m`, small ? X(36) : X(35), Y(top) - (small ? 0 : ui.k && s.H > 41 ? 0 : 2), fs, {W: w, c: '#46596a'});
      }
      rail(g, m, G, y);
      /* 승강장 */
      const e = train(g, m, G, y, p.x, {n: round(s.m / 500), up: p.v > 6});
      if (ui.tall && !ui.tip) { const x = X(M.XB); pen.chip(g, `${num(s.h)} m`, x, Y(s.h) - (small ? 15 : 24), fs, {W: w, c: HI}); pen.chip(g, `${num(s.H)} m`, X(small ? 9 : 6), Y(s.H) - (small ? 26 : 50), fs, {W: w, c: '#46596a'}); }
      if (v0 && ui.park) { pen.arrow(g, e[0] + 26 * G.z, e[1] - 10 * G.z, e[0] + 26 * G.z + (small ? 36 : 74), e[1] - 10 * G.z, SPD, small ? 3.6 : 6); pen.chip(g, `${v0} m/s`, e[0] + 26 * G.z + (small ? 40 : 82), e[1] - 10 * G.z, fs, {al: 'left', c: SPD, W: w}); }
      /* 못 넘는 언덕: 닿은 자리 */
      if (ui.tip) {
        const a = M.posAt(R, R.T), x = X(a.x), z = Y(top);
        pen.dot(g, x, z, 5 * q + 1, C.red);
        pen.chip(g, `여기까지 ${num(top)} m`, x - (small ? 7 : 12), z + (small ? 17 : 28), fs, {al: 'right', c: C.red, W: w});
        pen.span(g, X(M.XB) + (small ? 24 : 50), Y(top), X(M.XB) + (small ? 24 : 50), Y(s.h), C.red, small ? 2 : 3, 4);
        pen.chip(g, `${num(s.h - top)} m 모자라요`, X(M.XB) + (small ? 30 : 62), (Y(top) + Y(s.h)) / 2, fs, {al: 'left', c: C.red, W: w});
      }
      /* 둘째 언덕까지 내려온 높이 */
      if (ui.d && D(s) > 0) {
        const x = X(M.XB);
        pen.span(g, x, Y(top), x, Y(s.h) - (small ? 2 : 4), DROP, small ? 2.4 : 3.6, small ? 5 : 8);
        pen.chip(g, `${num(D(s))} m 내려옴`, x + (small ? 7 : 14), (Y(top) + Y(s.h)) / 2 - (small ? 6 : 10), fs, {al: 'left', c: DROP, W: w});
      }
      if (ui.v && !over(s)) {
        const x = X(M.XB), k = ui.k ? (small ? 19 : 32) : small ? 4 : 8, below = s.h > 7;
        const Yv = below ? Y(s.h) + k + (small ? 15 : 24) : Y(s.h) - (small ? 34 : 62);
        pen.chip(g, `${num(V(s), abs(V(s) - round(V(s))) < .05 ? 0 : 1)} m/s`, x, Yv, fs + (small ? 0 : 2), {c: SPD, W: w});
      }
      if (over(s) && ui.k === 1) pen.chip(g, s.h === s.H ? '속력 0' : `${num(s.h - s.H)} m 모자라요`, X(M.XB) + (small ? 20 : 34), Y(s.h) + (small ? 2 : 4), fs, {al: 'left', c: C.red, W: w});
      if (ui.goal) { const x = X(M.XB); pen.chip(g, '목표 10 m/s', x + (small ? 20 : 34), Y(s.h) - (small ? 3 : 4), fs, {al: 'left', c: SPD, W: w}); pen.chip(g, `${num(s.h)} m`, x, Y(s.h) + (small ? 34 : 52), fs, {c: HI, W: w}); pen.chip(g, '40 m', X(small ? 9 : 6), Y(s.H) - (small ? 26 : 50), fs, {W: w, c: '#46596a'}); if (ui.wait === 0 && !R.back && p.x > M.XB - .5) pen.chip(g, `${num(V(s), 1)} m/s`, x, Y(s.h) - (small ? 34 : 60), fs + 2, {c: SPD, W: w}); }
      /* 높이가 같은 두 자리 */
      if (ui.pq) {
        const u = x => { const a = X(x), c = Y(10); pen.dot(g, a, c, small ? 5 : 8, '#fff'); pen.dot(g, a, c, small ? 3.6 : 6, HI); return a; };
        const xp = M.xDown(s.H, 10), xq = M.XA + (M.XB - M.XA) * Math.acos(1 - 20 / s.h) / PI;
        pen.line(g, [[X(xp), Y(10)], [X(xq), Y(10)]], HI, small ? 1.6 : 2.2, [6, 5]);
        const a = u(xp), c = u(xq);
        pen.chip(g, ui.pq === 2 ? 'P 20 m/s' : 'P', a - (small ? 6 : 12), Y(10) + (small ? 13 : 20), fs + 1, {al: 'right', c: ui.pq === 2 ? SPD : HI, W: w});
        pen.chip(g, ui.pq === 2 ? 'Q 20 m/s' : 'Q', c + (small ? 6 : 12), Y(10) + (small ? 13 : 20), fs + 1, {al: 'left', c: ui.pq === 2 ? SPD : HI, W: w});
        pen.chip(g, '10 m', (a + c) / 2, Y(10), fs, {c: HI, W: w});
      }
      if (ui.twin) { const n = small ? 23 : 28, x = X(small ? 48 : 38), yy = Y(s.H) + (small ? 6 : 14); pen.chip(g, `${num(s.m)} kg, ${num(p.v)} m/s`, x, yy, fs, {c: SPD, W: w}); pen.chip(g, `${num(b.m)} kg, ${num(p.v)} m/s`, x, yy + n * 1.1, fs, {c: GREY, W: w}); }
      if (ui.sum) {
        const pe = kJ(s.m, p.y), all = kJ(s.m, s.H), rows = [['위치 에너지', `${num(pe)} kJ`, 'rgba(35,96,196,.95)', HI]];
        if (ui.ke) rows.push(['운동 에너지', `${num(all - pe)} kJ`, 'rgba(224,112,28,.98)', FASTT]);
        if (ui.sum === 3) rows.push(['합', `${num(all)} kJ`, null, C.ink]);
        board(g, m, G, rows, small ? X(21) : w - 200, small ? A.y0 - 4 : A.y0 + 4);
      }
      if (ui.k) for (const k of X_.knobs(m)) pen.knob(g, k.x, k.y, k.id === 'h' ? HI : '#46596a', 'y', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };
  const X_ = X;
  const trip = m => {
    const {s, ui, mem} = m, v0 = ui.v0 || 0, key = [s.H, s.h, v0].join();
    if (mem.key !== key) { mem.key = key; mem.R = M.ride(s.H, s.h, v0); }
    return mem.R;
  };
  Flow.add('P14-01', X);
})();
