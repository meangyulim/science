/* G1-04 질량중심의 운동: 꼭대기에서 터진 불꽃, 물 위의 배에서 걷는 사람. 계산은 G1-04-model.js (g = 10 m/s², 공기와 물의 저항 없음)
   조각끼리 주고받는 힘은 더하면 0 이라 질량중심의 길을 바꾸지 못한다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G1_04;
  const {min, max, abs, round, PI, sin, cos, sqrt, hypot, atan2, floor} = Math;
  const FRONT = C.orange, FRONTT = C.orangeT, BACK = C.blue, CM = C.plum, PUSH = C.red, MASS = '#7b5a2e', GREY = '#5d6b77', MOVE = C.green;
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const at = (g, x, y, z, a, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(z, z); f(); g.restore(); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,40,80,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.95)'); g.restore(); };
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 70, 0, x + 40, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 69, h);
    g.fillStyle = s; g.fillRect(x - 70, 0, 110, h);
  };
  /* 질량중심 표시: 네 칸으로 나눈 동그라미 */
  const mark = (g, x, y, r, a = 1) => {
    g.save(); g.globalAlpha *= a;
    pen.dot(g, x, y, r + 2, '#fff'); pen.dot(g, x, y, r, '#fff');
    for (const k of [0, 1]) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, k * PI, k * PI + PI / 2); g.closePath(); g.fillStyle = CM; g.fill(); }
    g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = CM; g.lineWidth = max(1.6, r * .24); g.stroke();
    g.restore();
  };
  /* 흰 테두리를 두른 화살표 */
  const shot = (g, a, b, c, d, col, w) => { if (hypot(c - a, d - b) < 3) return; g.save(); g.shadowColor = '#fff'; g.shadowBlur = 7; pen.arrow(g, a, b, c, d, col, w); pen.arrow(g, a, b, c, d, col, w); g.restore(); };

  /* ══ 1. 불꽃 ══ */
  const S = s => M.split(s.J, s.m), va = s => S(s).a[0], vb = s => S(s).b[0], V = s => M.vcm(s.J, s.m);
  const geo = m => {
    const {w, h, A, small} = m, W = w - A.x0, gy = h - (small ? 27 : 58), z = min(W * (small ? .9 : .88) / 123, (gy - A.y0 - (small ? 16 : 34)) / 45), x0 = A.x0 + W * (small ? .045 : .06);
    return {W, gy, z, X: x => x0 + x * z, Y: y => gy - y * z};
  };
  const P = (G, p) => [G.X(p[0]), G.Y(p[1])];
  const night = (g, w, h, m, G) => {
    const {A, small} = m, {gy, W} = G, u = small ? .46 : 1;
    pen.fade(g, 0, 0, w, gy, '#d5daf3', '#eadff0', '#fdebdc');
    for (let i = 0; i < 16; i++) pen.dot(g, A.x0 + W * ((i * .377 + .03) % 1), A.y0 + (gy - A.y0) * ((i * .213) % .42), (i % 3 ? 1.1 : 1.8) * (small ? .7 : 1), 'rgba(255,255,255,.95)');
    pen.area(g, [[0, gy], [A.x0, gy - 40 * u], [A.x0 + W * .22, gy - 66 * u], [A.x0 + W * .46, gy - 36 * u], [A.x0 + W * .7, gy - 72 * u], [w, gy - 44 * u], [w, gy]], '#dcd3ea');
    for (let i = 0; i < 15; i++) {
      const x = A.x0 + W * (i / 15) + 4 * u, b = W / 15 * .74, t = (20 + (i * 37) % 30) * u;
      pen.box(g, x, gy - t, b, t, 2, i % 2 ? '#c6bddb' : '#cfc7e2');
      for (let j = 0; j < 3; j++) for (let k = 0; k < floor(t / (13 * u)); k++) if ((i * 5 + j * 3 + k * 7) % 4) pen.box(g, x + b * (.16 + j * .27), gy - t + (5 + k * 12) * u, b * .14, 5 * u, .6, '#fdeebb');
    }
    pen.fade(g, 0, gy, w, h - gy, '#cdbfae', '#e6dccf');
    pen.box(g, 0, gy, w, small ? 2 : 3, 0, '#a8957f');
    /* 땅의 자 */
    const n = small ? 13 : 15;
    for (let x = 0; x <= 120; x += 10) { const big = x % 30 === 0; pen.line(g, [[G.X(x), gy], [G.X(x), gy + (big ? (small ? 5 : 11) : small ? 3 : 6)]], '#7a6853', big ? 2 : 1.2); if (big) pen.text(g, `${x}${x === 120 || !small ? ' m' : ''}`, min(G.X(x), w - 22), gy + (small ? 14 : 25), n, {c: '#5c4b38', w: 600, halo: 0}); }
    veil(g, m, h, '249,249,253');
    /* 쏘아 올리는 통 */
    for (const k of [-1, 0, 1]) at(g, G.X(0) + k * 7 * u, gy, u, .16, () => { pen.box(g, -3.6, -19, 7.2, 20, 2, '#5b5266'); pen.box(g, -4.4, -20, 8.8, 3.4, 1.5, '#7d7388'); });
  };
  const HOT = ['#ffb347', '#f0743e', '#f7d154', '#e8618f', '#7f9df0'];
  /* 빛나는 조각. tail 은 지나온 자리 */
  const star = (g, x, y, r, c, tail) => {
    (tail || []).forEach(([a, b], i, L) => { const k = 1 - i / L.length; g.globalAlpha = .5 * k; pen.dot(g, a + sin(i * 9.7) * r * .3, b + cos(i * 5.3) * r * .3 + i * .16 * r, r * (.2 + .42 * k), i % 3 ? c : '#fff3c4'); });
    g.globalAlpha = 1;
    const s = g.createRadialGradient(x, y, 0, x, y, r * 2.5);
    s.addColorStop(0, '#fff'); s.addColorStop(.26, c); s.addColorStop(.44, c + '66'); s.addColorStop(1, c + '00');
    pen.dot(g, x, y, r * 2.5, s); pen.dot(g, x, y, r, c); pen.dot(g, x - r * .2, y - r * .22, r * .5, '#fff6df');
  };
  const flash = (g, x, y, r, a) => {
    if (a <= 0) return;
    g.save(); g.globalAlpha = a;
    const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, '#fffdf0'); s.addColorStop(.3, 'rgba(255,214,110,.85)'); s.addColorStop(1, 'rgba(255,190,90,0)');
    pen.dot(g, x, y, r, s);
    for (let i = 0; i < 12; i++) { const q = i * PI / 6 + .2, k = i % 2 ? .62 : .95; pen.line(g, [[x + cos(q) * r * .2, y + sin(q) * r * .2], [x + cos(q) * r * k, y + sin(q) * r * k]], '#ffe39a', r * .035); }
    g.restore();
  };
  const curve = (G, f, a, b, n = 40) => Array.from({length: n + 1}, (_, i) => P(G, f(a + (b - a) * i / n)));
  /* 터지지 않았을 때의 길 */
  const base = (g, G, small, a = 0, b = 6, c = 'rgba(96,84,130,.62)') => pen.line(g, curve(G, M.path, a, b), c, small ? 1.7 : 2.6, small ? [5, 5] : [8, 7]);
  const size = (k, small) => (small ? 3.6 : 6.4) * sqrt(k);
  const SPEED = 1.15, FROM = 1.3;
  const clock = (m, end, hold = 1.9, st = 5) => {
    if (still) return st;
    if (m.ui.once || m.hold) return m.hold ? end : min(end, FROM + m.t * SPEED);
    return min(end, FROM + (m.t % ((end - FROM) / SPEED + hold)) * SPEED);
  };
  const shell = (g, G, t, small) => {
    const p = P(G, M.path(t)), r = small ? 4 : 7.5;
    for (let i = 14; i > 0; i--) { const q = P(G, M.path(max(0, t - i * .055))); g.globalAlpha = .42 * (1 - i / 15); pen.dot(g, q[0] + sin(i * 7) * r * .3, q[1] + r * .4, r * (.34 + i * .055), i % 2 ? '#f6c98a' : '#fff'); }
    g.globalAlpha = 1; pen.ball(g, ...p, r, '#8d6a4b');
  };
  const pair = (g, m, G, t, o = {}) => {
    const {s, small} = m, J = o.J ?? s.J, mm = o.m ?? s.m, th = o.th || 0, q = M.burst(t, J, mm, th), a = P(G, q.a), b = P(G, q.b), c = P(G, q.c), rA = size(mm, small), rB = size(M.ALL - mm, small);
    const tail = k => Array.from({length: small ? 9 : 13}, (_, i) => t - (i + 1) * .05).filter(e => e > 3).map(e => P(G, M.burst(e, J, mm, th)[k]));
    pen.line(g, curve(G, e => M.burst(e, J, mm, th).a, 3, t), 'rgba(217,100,12,.4)', small ? 1.4 : 2.2); pen.line(g, curve(G, e => M.burst(e, J, mm, th).b, 3, t), 'rgba(35,96,196,.36)', small ? 1.4 : 2.2);
    if (o.rod) pen.line(g, [a, b], 'rgba(160,58,148,.55)', small ? 1.6 : 2.6);
    star(g, ...b, rB, '#4d86e0', tail('b')); star(g, ...a, rA, '#f08a35', tail('a'));
    flash(g, G.X(M.X0), G.Y(M.H), small ? 34 : 70, 1 - (t - 3) / .45);
    return {a, b, c, rA, rB, q};
  };
  /* 떨어진 자리 이름표 */
  const falls = (g, m, G, list, up) => {
    const {small, fs, w} = m, y = G.gy - (up ?? (small ? 24 : 38));
    list.forEach(([x, t, c, dy = 0, al]) => pen.chip(g, t, G.X(x), y - dy, small ? 13 : fs, {c, W: w, al}));
  };

  const fire = {
    k: '불꽃', nick: '공중에서 터진 불꽃', s: {J: 20, m: 2}, b: {J: 10, m: 2}, act: 'J', cols: '1.1fr 1.1fr 1.15fr',
    n: {
      J: {i: 1, at: [0, 0], n: '주고받은 충격량', u: 'N·s', min: 0, max: 20, step: 5, x0: 0, c: PUSH},
      m: {i: 1, at: [0, 1], n: '앞 조각의 질량', u: 'kg', fmt: x => trim(x), min: 1, max: 3, step: .5, x0: 1, c: MASS},
      a: {at: [1, 0], n: '앞 조각의 속도', u: 'm/s', d: 1, fmt: x => trim(x), c: FRONT, t: FRONTT, f: va, e: s => `10 + ${tint(PUSH, num(s.J))} ÷ ${tint(MASS, trim(s.m))}`},
      b: {at: [1, 1], n: '뒤 조각의 속도', u: 'm/s', d: 1, fmt: x => trim(x), c: BACK, f: vb, e: s => `10 − ${tint(PUSH, num(s.J))} ÷ ${tint(MASS, trim(M.ALL - s.m))}`, lo: () => -11, hi: () => 13},
      V: {at: [2, .5], n: '질량중심의 속도', u: 'm/s', d: 1, fmt: x => trim(x), c: CM, f: V, lo: () => 0, hi: () => 20, e: s => `(${trim(s.m)} × ${tint(FRONTT, trim(va(s)))} + ${trim(M.ALL - s.m)} × ${vb(s) < -.05 ? `(${tint(BACK, trim(vb(s)))})` : tint(BACK, trim(vb(s)))}) ÷ 4`},
    },
    l: [['J', 'a', '앞 조각은 이만큼 얻고'], ['m', 'b', '뒤 조각은 똑같이 잃어요'], ['J', 'b'], ['m', 'a'], ['a', 'V', '질량을 곱해 더하면'], ['b', 'V']],
    touch(m) { m.t = (3.3 - FROM) / SPEED; },
    steps: [
      {
        k: '예상', h: '둘로 터진 불꽃의 한가운데는<br>어디로 갈까요?', p: '4 kg 불꽃이 꼭대기에서 2 kg씩 둘로 갈라졌어요. 뒤 조각은 그대로 뚝 떨어지고 앞 조각은 더 빨라졌어요. 공기 저항은 없다고 봐요.',
        s: {J: 20, m: 2}, b: {J: 20, m: 2}, show: [], fix: 1, ui: {ask: 1}, ask: ['바로 아래로', '원래 가던 길 그대로', '원래보다 더 멀리'],
        a: {h: '원래 가던 길<br>그대로예요', ui: {run: 1}, p: ['뚝 떨어진 것은 뒤 조각뿐이에요. 앞 조각이 그만큼 앞서가서 한가운데는 가던 길을 지켜요.', '맞아요. 터지지 않았을 때의 길(점선)을 한 치도 벗어나지 않아요. 왜 그런지 볼까요?', '앞 조각은 더 멀리 가지만 뒤 조각이 그만큼 뒤처져요. 한가운데는 가던 길을 지켜요.']},
        go: '왜 그럴까요?',
      },
      {
        k: '안쪽 힘', h: '두 조각은 서로<br>똑같은 힘으로 밀어요', p: '앞 조각이 앞으로 10 N·s를 받으면 뒤 조각은 뒤로 10 N·s를 받아요. 둘을 더하면 0이에요. 안에서 주고받은 힘은 <b>전체의 운동량을 바꾸지 못해요.</b>',
        s: {J: 10, m: 2}, b: {J: 0, m: 2}, show: ['a', 'b'], lit: ['J', 'm', 'a', 'b'], fix: 1, ui: {zoom: 1},
      },
      {
        k: '지레', h: '질량이 다르면<br>무거운 쪽에 가까워요', p: '이번에는 1 kg과 3 kg이에요. 두 조각을 막대로 이었을 때 수평이 되는 받침 자리가 <b>질량중심</b>이에요. 3배 무거운 쪽이 3배 가까워요.',
        s: {J: 15, m: 1}, b: {J: 15, m: 1}, show: ['a', 'b'], lit: [], fix: 1, ui: {lever: 1},
      },
      {
        k: '합치기', h: '질량중심의 속도는<br>터진 뒤에도 10 m/s예요', p: '0.5초마다 찍어서 받침 자리를 이어 보세요. 점선 위에 딱 놓여요. 운동량의 합 1 × 25 + 3 × 5 = 40을 4 kg으로 나누면 처음과 같은 10 m/s예요.',
        s: {J: 15, m: 1}, b: {J: 0, m: 1}, fix: 1, ui: {strobe: 1},
      },
      {
        k: '여러 조각', h: '스물네 조각으로 터져도<br>평균 자리는 그대로예요', p: '조각마다 자리에 질량을 곱해 모두 더하고 전체 질량으로 나눈 자리예요. 힘을 몇 갈래로 주고받아도 짝끼리 지워져서, 전체는 중력만 받은 공처럼 움직여요.',
        s: {J: 15, m: 1}, b: {J: 15, m: 1}, lit: [], show: ['V'], fix: 1, ui: {many: 1},
      },
      {
        k: '땅', h: '한 조각이 땅에 닿으면<br>그때부터 길이 바뀌어요', p: '비스듬히 아래로 튄 조각이 먼저 떨어졌어요. 땅이 그 조각을 밀어 올리는 힘은 <b>바깥에서 온 힘</b>이에요. 이 힘은 지워 줄 짝이 없어서 질량중심이 점선을 벗어나요.',
        s: {J: 20, m: 2}, b: {J: 20, m: 2}, show: [], lit: [], fix: 1, ui: {land: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const q = M.land(s.J, s.m); return `조각은 ${trim(q.b)} m와 ${trim(q.a)} m,<br>질량중심은 언제나 60 m`; }, p: '앞 조각이 떨어질 자리의 손잡이를 좌우로 끌어 보세요. 두 조각의 자리는 달라져도 질량중심은 꿈쩍하지 않아요. <b>V = (m₁v₁ + m₂v₂) ÷ (m₁ + m₂)</b>',
        s: {J: 10, m: 1}, b: {J: 10, m: 2}, ui: {run: 1, k: 1, rod: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '앞 조각은<br>몇 m 자리에 떨어질까요?', p: '30 m 자리의 하늘에서 똑같은 두 조각으로 터졌어요. 뒤 조각은 그 자리에서 뚝 떨어져요. 터지지 않았다면 60 m에 떨어질 불꽃이었어요.',
            s: {J: 20, m: 2}, b: {J: 20, m: 2}, show: [], lit: [], fix: 1, ui: {quiz: 1}, after: {quiz: 0, run: 1, rod: 1}, then: m => { m.t = 0; }, ask: ['75 m', '90 m', '120 m'], ok: 1,
            yes: '맞았어요. 90 m예요', yp: '두 조각의 질량이 같으니 질량중심은 한가운데예요. 뒤 조각이 60 m보다 30 m 못 갔으니 앞 조각은 30 m 더 가요. (30 + 90) ÷ 2 = 60 m로 확인할 수 있어요.',
            why: ['뒤 조각은 60 m보다 30 m나 못 갔어요. 앞 조각이 15 m만 더 가면 한가운데가 60 m가 될까요?', '', '30 m와 120 m의 한가운데는 75 m예요. 질량중심은 60 m에 떨어져야 해요.'],
          },
          {
            h: '앞 조각을 90 m 깃발에<br>떨어뜨려 보세요', p: '전체는 4 kg, 터지며 주고받은 충격량은 15 N·s예요. 터진 뒤 땅까지는 3초가 걸려요. 앞 조각의 질량을 정해 보세요.',
            s: {J: 15, m: 3}, b: {J: 15, m: 3}, act: 'm', show: [], fix: ['J'], ui: {flag: 90, wait: 1}, btn: '쏘아 올리기', throw: m => { m.ui.once = 1; m.ui.run = 1; return (6 - FROM) / SPEED + .5; }, after: {run: 1, rod: 1, wait: 0},
            ok: m => abs(m.s.m - 1.5) < .01, yes: '맞았어요. 1.5 kg이에요', yp: '터진 자리 30 m에서 3초 동안 60 m를 가려면 20 m/s가 필요해요. 처음 10 m/s에서 10만큼 빨라지려면 15 ÷ m = 10, m = 1.5 kg이에요.',
            no: ({s}) => { const x = M.land(s.J, s.m).a; return `${trim(x)} m에 떨어졌어요. 같은 충격량이라면 앞 조각이 ${x > 90 ? '무거울수록 덜' : '가벼울수록 더'} 빨라져요.`; },
          },
          {
            h: '바를 넘는 순간,<br>선수의 질량중심은 어디일까요?', p: '높이뛰기 선수가 등을 활처럼 휘어 바를 넘고 있어요. 머리와 팔다리는 바보다 아래로 늘어뜨렸어요.',
            s: {J: 20, m: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {flop: 1}, after: {flop: 2}, then: m => { m.t = 0; }, ask: ['바보다 위에만 있을 수 있다', '바보다 아래에도 있을 수 있다', '언제나 배꼽 자리에 있다'], ok: 1,
            yes: '맞았어요. 바 아래로도 지나가요', yp: '질량중심은 몸의 각 부분을 질량으로 무게를 둔 평균 자리예요. 몸이 휘면 아무것도 없는 빈 곳에 놓이기도 해요. 그래서 같은 높이를 뛰고도 더 높은 바를 넘을 수 있어요.',
            why: ['몸은 모두 바 위로 지나가지만, 한 번에 다 지나가지는 않아요. 지금 바보다 아래에 있는 부분도 세어 보세요.', '', '똑바로 서 있으면 배꼽 근처예요. 몸을 휘면 부분마다 자리가 달라져요.'],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo(m);
      return [{id: 'J', x: G.X(M.land(m.s.J, m.s.m).a), y: G.gy, r: 34}];
    },
    pull(m, id, x) { const G = geo(m), d = (x - G.X(0)) / G.z; m.set({J: clamp(round((d - 60) / 3 * m.s.m / 5) * 5, 0, 20)}, 'J'); },
    drop(m) { m.t = (3.3 - FROM) / SPEED; },
    draw(g, w, h, m) {
      const {ui, s, small, fs, A} = m;
      if (ui.flop) return flop(g, w, h, m);
      if (ui.zoom) return pop(g, w, h, m);
      const G = geo(m), {X, Y, gy, z} = G, r = small ? 6 : 10;
      night(g, w, h, m, G);
      if (ui.land) return ground(g, w, h, m, G);
      if (ui.lever) return lever(g, w, h, m, G);
      if (ui.strobe) return strobe(g, w, h, m, G);
      if (ui.many) return bloom(g, w, h, m, G);
      base(g, G, small);
      if (ui.flag) { const x = X(ui.flag); pen.line(g, [[x, gy], [x, gy - (small ? 30 : 60)]], '#6d5a48', small ? 2 : 3); pen.area(g, [[x, gy - (small ? 30 : 60)], [x + (small ? 16 : 30), gy - (small ? 24 : 50)], [x, gy - (small ? 18 : 40)]], C.red); pen.chip(g, '90 m', x, gy - (small ? 42 : 78), fs, {c: C.red, W: w}); }
      if (ui.ask || ui.quiz) {
        /* 터진 직후에 멈춘 모습과 갈 수 있는 길 셋 */
        const t = still ? 3.32 : 3.3 + .05 * sin(m.t * 2), q = pair(g, m, G, t);
        flash(g, X(30), Y(45), small ? 30 : 60, .55);
        if (ui.ask) {
          const c = 'rgba(160,58,148,.75)', e = small ? 1.8 : 2.8;
          pen.line(g, [[X(31.6), Y(41)], [X(31.6), Y(24)]], c, e, [4, 6]); pen.line(g, curve(G, k => [M.X0 + 20 * k, M.H - 5 * k * k], .55, 2.02), c, e, [4, 6]);
          mark(g, ...q.c, r); [[31.6, 21], [30 + 41.4, 23], [M.path(5.1)[0], M.path(5.1)[1]]].forEach(([a, b]) => pen.chip(g, '?', X(a), Y(b), small ? 13 : 17, {c: CM}));
          pen.chip(g, '앞 조각', q.a[0] + (small ? 12 : 22), q.a[1] - (small ? 4 : 6), fs, {al: 'left', c: FRONTT, W: w}); pen.chip(g, '뒤 조각', q.b[0] - (small ? 12 : 22), q.b[1] - (small ? 4 : 6), fs, {al: 'right', c: BACK, W: w});
        } else {
          pen.line(g, [[X(30), Y(42)], [X(30), gy - 6]], 'rgba(35,96,196,.55)', small ? 1.8 : 2.8, [3, 6]); star(g, X(30), gy - size(2, small), size(2, small), '#4d86e0');
          pen.arrow(g, q.a[0] + (small ? 8 : 14), q.a[1], q.a[0] + (small ? 44 : 90), q.a[1], FRONT, small ? 4 : 7);
          falls(g, m, G, [[30, small ? '30 m' : '뒤 조각 30 m', BACK], [60, small ? '60 m' : '터지지 않으면 60 m', GREY]]);
          pen.chip(g, '앞 조각은 어디까지?', q.a[0] + (small ? 50 : 100), q.a[1], fs, {al: 'left', c: FRONTT, W: w});
        }
        return;
      }
      const t = ui.wait === 1 ? 0 : clock(m, 6);
      if (ui.wait === 1) return shell(g, G, 0.02, small);
      if (t < 3) return shell(g, G, t, small);
      const q = pair(g, m, G, t, {rod: 1}), near = abs(q.a[0] - q.b[0]);
      pen.line(g, curve(G, e => M.burst(e, s.J, s.m).c, 0, t), CM, small ? 2 : 3.2);
      mark(g, ...q.c, r);
      if (t < 5.99) {
        if (near > (small ? 90 : 150)) { pen.text(g, small ? '질량중심' : '질량중심', q.c[0], q.c[1] - r - (small ? 9 : 14), small ? 13 : 15, {c: CM, w: 600}); }
      } else {
        const L = M.land(s.J, s.m), tight = near < (small ? 96 : 190), up = small ? 22 : 36;
        falls(g, m, G, [[60, small ? '60 m' : '질량중심 60 m', CM, tight || small ? up * (small ? 1 : 1.1) : (abs(L.a - 60) * z < 110 || abs(L.b - 60) * z < 110 ? up * 1.1 : 0)]], up);
        falls(g, m, G, near < 6 ? [[60, '모두 60 m', GREY]] : [ui.flag && abs(L.a - ui.flag) < 1 ? [L.b, `${trim(L.b)} m`, BACK] : [L.a, `${trim(L.a)} m`, FRONTT, 0, tight ? 'left' : ''], [L.b, `${trim(L.b)} m`, BACK, 0, tight ? 'right' : '']], up);
      }
      for (const k of fire.knobs(m)) pen.knob(g, k.x, k.y, FRONT, 'x', m.hot || m.hold, small ? 11 : 14);
    },
  };
  /* 크게 본 불꽃: 두 반쪽이 서로 밀어내는 순간 */
  const pop = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, x = A.x0 + W * .5, y = A.y0 + H * (small ? .5 : .47), R = min(W * .16, H * .25), T = 5.4, t = still ? 1.7 : m.t % T, q = clamp((t - .9) / 1.8, 0, 1), f = q > 0 && q < 1 ? sin(q * PI) : 0, late = max(0, t - 2.7), gap = R * (.02 + .32 * ease(q)) + late * R * .22;
    pen.fade(g, 0, 0, w, h, '#d5daf3', '#ece2f1', '#fdefe3');
    for (let i = 0; i < 22; i++) pen.dot(g, A.x0 + W * ((i * .377 + .03) % 1), A.y0 + H * ((i * .213) % .95), i % 3 ? 1.2 : 2, 'rgba(255,255,255,.9)');
    veil(g, m, h, '249,249,253');
    flash(g, x, y, R * (1 + f * .9), q > 0 ? .35 + .65 * (1 - late / 2.7) : 0);
    for (const k of [-1, 1]) at(g, x + k * gap, y, R, 0, () => {
      /* 반쪽 껍질과 그 속의 별 */
      g.beginPath(); g.arc(0, 0, 1, -PI / 2, PI / 2, k < 0); g.closePath(); g.fillStyle = k > 0 ? '#d98c4c' : '#6f93c9'; g.fill();
      g.beginPath(); g.arc(0, 0, .86, -PI / 2, PI / 2, k < 0); g.closePath(); g.fillStyle = '#5b4632'; g.fill();
      for (const [r, n] of [[.68, 7], [.4, 4]]) for (let i = 0; i < n; i++) { const a = -PI / 2 + PI * (i + .5) / n; pen.dot(g, k * cos(a) * r, sin(a) * r, .1, HOT[(i + n) % 5]); pen.dot(g, k * cos(a) * r - .03, sin(a) * r - .03, .035, '#fff'); }
      g.beginPath(); g.arc(0, 0, .2, -PI / 2, PI / 2, k < 0); g.closePath(); g.fillStyle = '#2d2622'; g.fill();
      for (const a of [-.9, -.3, .3, .9]) pen.line(g, [[k * cos(a) * .88, sin(a) * .88], [k * cos(a) * .98, sin(a) * .98]], k > 0 ? '#f3c79c' : '#b8cdee', .035);
    });
    if (q <= 0) pen.line(g, [[x, y - R], [x + R * .1, y - R * 1.12], [x + R * .02, y - R * 1.24]], '#7a6853', small ? 2 : 3);
    const L = R * 1.15 * f, aw = small ? 5 : 9;
    for (const [k, c, ct, n, v] of [[1, FRONT, FRONTT, '앞 조각', 15], [-1, BACK, BACK, '뒤 조각', 5]]) {
      const X = x + k * (gap + R * 1.06);
      if (f > .03) shot(g, X, y, X + k * L, y, PUSH, aw);
      pen.chip(g, n, x + k * (gap + R * .55), y - R - (small ? 12 : 24), fs, {c: ct, W: w});
      if (q > .55) pen.chip(g, `${k > 0 ? '+' : '−'}10 N·s`, x + k * (gap + R * .55), y + R + (small ? 13 : 26), fs, {c: PUSH, W: w});
      if (late > 0) pen.chip(g, `${k > 0 ? '10 → 15' : '10 → 5'} m/s`, x + k * (small ? W * .27 : gap + R * .55), y + R + (small ? 38 : 66), fs, {c: ct, W: w});
    }
    if (q > .55 && late <= 0) pen.chip(g, '더하면 0', x, y + R + (small ? 38 : 66), fs, {c: GREY, W: w});
    if (!small) pen.text(g, t < .9 ? '2 kg씩 붙어 있던 불꽃' : late > 0 ? '속도는 받은 충격량 ÷ 2 kg만큼 바뀌어요' : '아주 느리게 본 모습', x, h - 30, 15, {c: C.soft, halo: 4});
  };
  /* 지레: 터지고 2초 뒤의 두 조각을 막대로 잇는다 */
  const lever = (g, w, h, m, G) => {
    const {small, fs, s} = m, {X, Y} = G, q = M.burst(5, 15, 1), t = still ? 9 : m.t % 7.5, k = ease((t - 1) / 2.2), f = mix(60, q.c[0], k), y = Y(q.c[1]), tilt = clamp(((f - q.b[0]) * 3 - (q.a[0] - f)) * .0042, -.2, .2) * (still ? 1 : 1);
    base(g, G, small); pen.line(g, curve(G, M.path, 0, 5), CM, small ? 1.8 : 2.8);
    const cx = X(f), up = small ? 4 : 7, th = small ? 4 : 8, R = (x, d = 0) => [cx + (X(x) - cx) * cos(tilt) + d * sin(tilt), y - (X(x) - cx) * sin(tilt) - d * cos(tilt)];
    pen.line(g, [R(q.b[0] - 2), R(q.a[0] + 2)], '#8d6a4b', th); pen.line(g, [R(q.b[0] - 2, th * .22), R(q.a[0] + 2, th * .22)], '#c39a6d', th * .3);
    const T = small ? 15 : 28; pen.area(g, [[cx, y + th / 2], [cx + T * .62, y + th / 2 + T], [cx - T * .62, y + th / 2 + T]], CM);
    const rb = size(3, small), ra = size(1, small), b = R(q.b[0], th / 2 + rb), a = R(q.a[0], th / 2 + ra);
    star(g, ...b, rb, '#4d86e0'); star(g, ...a, ra, '#f08a35');
    pen.chip(g, '3 kg', b[0], b[1] - rb - (small ? 14 : 24), fs, {c: BACK}); pen.chip(g, '1 kg', a[0], a[1] - ra - (small ? 14 : 24), fs, {c: FRONTT, W: w});
    if (k > .99) {
      const yy = y + th / 2 + T + (small ? 8 : 16);
      pen.span(g, X(q.b[0]), yy, cx - 1.5, yy, BACK, small ? 2 : 3, small ? 4 : 6); pen.span(g, cx + 1.5, yy, X(q.a[0]), yy, FRONT, small ? 2 : 3, small ? 4 : 6);
      pen.chip(g, '10 m', (X(q.b[0]) + cx) / 2 - (small ? 8 : 0), yy + (small ? 14 : 22), fs, {c: BACK}); pen.chip(g, '30 m', (X(q.a[0]) + cx) / 2, yy + (small ? 14 : 22), fs, {c: FRONTT});
      pen.chip(g, '3 kg × 10 m = 1 kg × 30 m', X(62), yy + (small ? 40 : 60), fs, {c: CM, W: w});
    } else pen.chip(g, tilt > .02 ? '기울어요' : '수평!', cx, y - (small ? 30 : 60), fs, {c: CM, W: w});
  };
  /* 0.5초마다 찍은 사진 */
  const strobe = (g, w, h, m, G) => {
    const {small, fs} = m, t = clock(m, 6, 2.4, 6), r = small ? 5 : 8.5;
    base(g, G, small);
    if (t < 3) return shell(g, G, t, small);
    flash(g, G.X(30), G.Y(45), small ? 30 : 60, 1 - (t - 3) / .5);
    for (let e = 3.5; e <= t + .01; e += .5) {
      const q = M.burst(e, 15, 1), a = P(G, q.a), b = P(G, q.b), last = e > t - .5, k = last ? 1 : .55;
      pen.line(g, [a, b], `rgba(120,100,130,${.6 * k})`, small ? 1.4 : 2.4);
      g.globalAlpha = k; star(g, ...b, size(3, small) * .8, '#4d86e0'); g.globalAlpha = k; star(g, ...a, size(1, small) * .9, '#f08a35'); g.globalAlpha = 1;
    }
    for (let e = 3; e <= t + .01; e += .5) { const c = P(G, M.path(e)); mark(g, ...c, r); }
    const q = M.burst(t, 15, 1), n = (t - 3).toFixed(1);
    if (t > 5.98) falls(g, m, G, [[45, '45 m', BACK], [small ? 60 : 62, small ? '60 m' : '질량중심 60 m', CM, 0, small ? '' : 'left'], [105, '105 m', FRONTT]], small ? 20 : 34);
    else pen.chip(g, `터진 뒤 ${n}초`, G.X(small ? 96 : 100), G.Y(46), fs, {c: GREY, W: w});
  };
  /* 스물네 조각 */
  const bloom = (g, w, h, m, G) => {
    const {small, fs} = m, t = clock(m, 4.9, 1.6, 4.4), r = small ? 6 : 10;
    base(g, G, small);
    if (t < 3) return shell(g, G, t, small);
    const L = M.many(t), c = P(G, M.path(t));
    L.forEach((p, i) => { const q = P(G, p); pen.line(g, [c, q], 'rgba(160,58,148,.2)', 1); });
    L.forEach((p, i) => { const f = Array.from({length: small ? 12 : 18}, (_, k) => t - k * .06).filter(e => e > 3.02).map(e => P(G, M.fly(M.RAYS[i], e - 3))); star(g, ...P(G, p), i < 16 ? (small ? 2.6 : 4.6) : (small ? 2.2 : 3.8), HOT[i < 16 ? (i % 2 ? 1 : 0) : i % 2 ? 3 : 4], f); });
    flash(g, G.X(30), G.Y(45), small ? 40 : 84, 1 - (t - 3) / .5);
    pen.line(g, curve(G, M.path, 0, t), CM, small ? 2 : 3.2); mark(g, ...c, r);
    if (t > 3.5) { const X = min(G.X(95), w - 90); pen.line(g, [[c[0] + r + 2, c[1]], [X - (small ? 40 : 76), G.Y(small ? 12 : 20)]], 'rgba(160,58,148,.6)', 1.5); pen.chip(g, small ? '평균 자리' : '스물네 조각의 평균 자리', X, G.Y(small ? 12 : 20), fs, {c: CM, W: w}); }
  };
  /* 먼저 땅에 닿은 조각 */
  const TH = PI / 3;
  const ground = (g, w, h, m, G) => {
    const {small, fs} = m, hit = 3 + M.drop(M.split(20, 2, TH).b), t = clock(m, 6.99, 2.4, 6.9), r = small ? 6 : 10, {gy, X} = G;
    base(g, G, small);
    if (t < 3) return shell(g, G, t, small);
    const q = pair(g, m, G, t, {J: 20, m: 2, th: TH, rod: 1}), F = e => M.burst(e, 20, 2, TH).c;
    pen.line(g, curve(G, F, 0, min(t, hit)), CM, small ? 2 : 3.2);
    if (t > hit) {
      const b = q.b, k = still ? 1 : clamp(1 - (t - hit) / 2.2, .55, 1), L = (small ? 34 : 78) * k;
      const p = P(G, M.path(min(6, t))); pen.dot(g, ...p, small ? 4 : 6.5, 'rgba(96,84,130,.75)'); if (t < 6.6) pen.text(g, small ? '안 터졌다면' : '터지지 않았다면', p[0] + (small ? 8 : 14), p[1] - (small ? 5 : 0), small ? 13 : 15, {al: 'left', c: '#5f5482'});
      pen.line(g, curve(G, F, hit, t), CM, small ? 3 : 5);
      for (let i = 0; i < 7; i++) { const a = PI * (.1 + i * .133), e = min(1, (t - hit) * 3); pen.line(g, [[b[0] + cos(a) * 6, gy - sin(a) * 4], [b[0] + cos(a) * (small ? 12 : 26) * e, gy - sin(a) * (small ? 8 : 18) * e]], 'rgba(150,125,95,.6)', small ? 1.2 : 2); }
      shot(g, b[0], gy + 2, b[0], gy - L, MOVE, small ? 5 : 8);
      pen.chip(g, '땅이 미는 힘', b[0] - (small ? 8 : 14), gy - L - (small ? 6 : 8), fs, {al: 'right', c: MOVE, W: w});
      const s = P(G, F(hit)); g.beginPath(); g.arc(...s, small ? 9 : 15, 0, 7); g.strokeStyle = CM; g.lineWidth = small ? 1.5 : 2; g.setLineDash([3, 3]); g.stroke(); g.setLineDash([]);
    }
    mark(g, ...q.c, r);
    if (t > 6.6) falls(g, m, G, [[60, '60 m', '#5f5482', 0, 'right'], [q.q.c[0] - .5, small ? '약 66 m' : '질량중심 약 66 m', CM, 0, 'left']], small ? 20 : 32);
    else pen.text(g, '질량중심', q.c[0], q.c[1] - r - (small ? 9 : 14), small ? 13 : 15, {c: CM, w: 600});
  };
  /* 배면뛰기 */
  const flop = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, on = ui.flop === 2, z = min(W / 3.6, H / 2.15), x = A.x0 + W * .47, y = A.y0 + H * (small ? .46 : .45), D = (a, b) => [x + a * z, y - b * z], gy = y + z * 1.12;
    pen.fade(g, 0, 0, w, gy, '#dbe8f7', '#fbfaf6');
    for (let i = 0; i < 40; i++) pen.dot(g, A.x0 + W * ((i * .0257) % 1), y + z * (.44 + (i % 3) * .1), z * .05, ['#f0c9c0', '#c5d6ee', '#f3e2b4', '#cfe3cb'][i % 4]);
    pen.box(g, 0, y + z * .72, w, z * .14, 0, '#e6ebf0');
    pen.fade(g, 0, gy - z * .26, w, h - gy + z * .26, '#d98a6c', '#e9b7a0');
    veil(g, m, h, '251,251,252');
    /* 매트 */
    pen.box(g, x + z * .28, gy - z * .42, W, z * .46, z * .05, '#5b8ac6'); pen.box(g, x + z * .28, gy - z * .42, W, z * .12, z * .05, '#86abd9');
    /* 바와 기둥 */
    pen.box(g, x - z * .025, y, z * .05, gy - y, 2, '#c9d1d8'); pen.box(g, x - z * .12, gy - z * .04, z * .24, z * .05, 2, '#8996a2');
    const J = {hip: [0, .175], sh: [.47, -.03], neck: [.56, -.13], head: [.66, -.28], el: [.56, -.34], hand: [.4, -.52], kn: [-.4, -.1], ft: [-.44, -.6], toe: [-.56, -.66]};
    const limb = (a, b, c, k) => pen.line(g, [D(...a), D(...b)], c, k * z), bend = (a, q, b, c, k) => { g.beginPath(); g.moveTo(...D(...a)); g.quadraticCurveTo(...D(...q), ...D(...b)); g.strokeStyle = c; g.lineWidth = k * z; g.lineCap = 'round'; g.stroke(); };
    const skin = '#eebf98', dark = '#dba97f', top = '#d9583f', pant = '#2f4b7a';
    /* 먼 쪽 팔다리 */
    limb([-.02, .15], [-.33, -.16], '#263f69', .135); limb([-.33, -.16], [-.3, -.62], dark, .09); limb([-.3, -.62], [-.42, -.68], '#e8e8ea', .07);
    limb([.45, -.06], [.44, -.34], dark, .075); limb([.44, -.34], [.3, -.48], dark, .06);
    bend(J.hip, [.26, .2], J.sh, top, .22); limb(J.hip, [-.02, .165], pant, .22);
    limb(J.hip, J.kn, pant, .15); limb(J.kn, J.ft, skin, .1); limb(J.ft, J.toe, '#fff', .08); limb([-.45, -.66], [-.58, -.7], '#d9583f', .025);
    limb(J.sh, J.neck, skin, .1); pen.dot(g, ...D(...J.head), .125 * z, skin);
    g.beginPath(); g.arc(...D(.68, -.31), .125 * z, -PI * .35, PI * .78); g.closePath(); g.fillStyle = '#3a2a20'; g.fill();
    limb(J.sh, J.el, skin, .085); limb(J.el, J.hand, skin, .065); pen.dot(g, ...D(...J.hand), .04 * z, skin);
    if (!on) pen.text(g, '7', ...D(.24, .125), .13 * z, {halo: 0, c: '#fff', w: 700});
    pen.dot(g, x, y, max(3.4, z * .03), '#f7f7f7'); g.beginPath(); g.arc(x, y, max(3.4, z * .03), 0, 7); g.strokeStyle = '#c23a2b'; g.lineWidth = 2.4; g.stroke();
    pen.line(g, [[max(A.x0 + 10, x - z * 1.25), y], [min(w - 8, x + z * 1.45), y]], 'rgba(194,58,43,.55)', 1.8, [6, 6]);
    pen.chip(g, '바의 높이', x - z * (small ? 1.15 : 1.12), y - (small ? 14 : 20), fs, {c: C.red, W: w});
    if (!on) { for (const [a, b] of [[.02, .34], [.05, -.16]]) pen.chip(g, '?', ...D(a, b), fs + 1, {c: CM}); return; }
    const c = M.center(M.FLOP), e = still ? 1 : ease((m.t - .3) / 1.4);
    /* 몸의 부분마다 질량 → 평균 자리로 */
    M.FLOP.forEach(([k, a, b]) => { const p = D(a, b), q = D(...c); pen.line(g, [p, q], `rgba(160,58,148,${.55 * e})`, small ? 1.3 : 2); pen.dot(g, ...p, z * .1 * sqrt(k) + 2, 'rgba(255,255,255,.9)'); pen.dot(g, ...p, z * .1 * sqrt(k), CM); });
    if (e > .1) { const p = D(c[0], c[1]); mark(g, ...p, (small ? 7 : 12) * min(1, e * 1.2)); if (e > .9) { const q = D(-.16, -.86); pen.line(g, [[p[0], p[1] + (small ? 8 : 13)], [q[0], q[1] - 8]], CM, 1.6); pen.chip(g, small ? '질량중심' : '질량중심은 바보다 조금 아래', ...q, fs, {c: CM, W: w}); } }
  };

  /* ══ 2. 배 위의 사람: 배 위에서 3 m 를 걷는다 ══ */
  const L = M.LEN, WALKER = C.orange, WALKERT = C.orangeT, BOAT = C.blue;
  const d = s => M.boat(s.m, s.B), all = s => s.m + s.B, prod = s => s.m * L;
  const lake = m => {
    const {w, h, A, small, ui} = m, W = w - A.x0, H = h - A.y0, z = W / (small ? 7.4 : 8.4);
    return {W, H, z, y: A.y0 + H * (ui.sync ? (small ? .52 : .47) : small ? .58 : .56), X: x => A.x0 + W * .5 + (x + (small ? .5 : .55)) * z};
  };
  const water = (g, w, h, m, G) => {
    const {A, small} = m, {W, y} = G, u = small ? .5 : 1, hy = y - 30 * u;
    pen.fade(g, 0, 0, w, hy, '#cfe3f6', '#f6fafc');
    oval(g, A.x0 + W * .8, A.y0 + (hy - A.y0) * .2, 46 * u, 12 * u, 'rgba(255,255,255,.9)'); oval(g, A.x0 + W * .84, A.y0 + (hy - A.y0) * .15, 28 * u, 13 * u, 'rgba(255,255,255,.9)');
    oval(g, A.x0 + W * .2, A.y0 + (hy - A.y0) * .32, 52 * u, 11 * u, 'rgba(255,255,255,.8)');
    pen.area(g, [[0, hy], [A.x0, hy - 26 * u], [A.x0 + W * .18, hy - 62 * u], [A.x0 + W * .36, hy - 30 * u], [A.x0 + W * .58, hy - 70 * u], [A.x0 + W * .82, hy - 34 * u], [w, hy - 58 * u], [w, hy]], '#c5dcc9');
    for (let i = 0; i < 26; i++) { const x = A.x0 + W * (i + .4) / 26, t = (12 + (i * 29) % 12) * u; pen.area(g, [[x - 7 * u, hy], [x, hy - t * 1.7], [x + 7 * u, hy]], i % 2 ? '#9cc3a6' : '#abcdb2'); }
    pen.fade(g, 0, hy, w, h - hy, '#c8e2f1', '#9ccbe6', '#dcedf6');
    for (let i = 0; i < 22; i++) { const x = A.x0 + W * ((i * .381) % 1), v = hy + (6 + (i * 17) % 90) * u, l = (22 + (i * 13) % 34) * u, e = still ? 0 : sin(m.t * .9 + i) * 5 * u; pen.line(g, [[x + e, v], [x + l + e, v]], 'rgba(255,255,255,.55)', 1.6 * u); }
    veil(g, m, h, '249,252,254');
  };
  /* 붙박이 말뚝과 선착장 */
  const pier = (g, m, G, x) => {
    const {z, y, X} = G, a = X(x), w = m.w - a + 20;
    for (let i = 0; i < 4; i++) pen.box(g, a + z * (.12 + i * .75), y - z * .3, z * .12, z * .85, 2, i % 2 ? '#8a6b4c' : '#7a5d40');
    pen.box(g, a, y - z * .42, w, z * .15, 2, '#b08a60'); pen.box(g, a, y - z * .42, w, z * .05, 2, '#cba77c');
    for (let i = 0; i < 9; i++) pen.line(g, [[a + z * (.3 + i * .32), y - z * .42], [a + z * (.3 + i * .32), y - z * .28]], 'rgba(90,65,40,.4)', 1.3);
  };
  /* 배: x 는 가운데 */
  const ship = (g, G, x, m, ghost) => at(g, G.X(x), G.y, G.z, 0, () => {
    const bob = still || ghost ? 0 : sin(m.t * 1.7) * .012;
    g.translate(0, bob);
    if (ghost) g.globalAlpha = .32;
    const hull = () => { g.beginPath(); g.moveTo(-2.1, -.4); g.quadraticCurveTo(-1.98, .1, -1.6, .2); g.lineTo(1.5, .2); g.quadraticCurveTo(1.95, .08, 2.1, -.46); g.lineTo(1.96, -.36); g.quadraticCurveTo(0, -.24, -1.98, -.32); g.closePath(); };
    pen.area(g, [[-2.02, -.36], [2.02, -.42], [1.8, -.12], [-1.86, -.12]], '#8a6344');
    hull(); g.fillStyle = ghost ? '#7d93b5' : '#b9794a'; g.fill();
    if (ghost) return;
    g.save(); hull(); g.clip(); pen.box(g, -2.3, -.5, 4.6, .24, 0, '#3f74c4'); pen.box(g, -2.3, -.27, 4.6, .035, 0, '#f3e6d3'); for (const v of [-.12, .02]) pen.line(g, [[-2.2, v], [2.2, v]], 'rgba(90,55,30,.45)', .02); g.restore();
  });
  const wave = (g, G, x, m) => { const {z, y, X} = G, a = X(x), c = g.createLinearGradient(a - 2.3 * z, 0, a + 2.3 * z, 0); [[0, 0], [.12, .7], [.88, .7], [1, 0]].forEach(([k, v]) => c.addColorStop(k, `rgba(176,214,235,${v})`)); g.fillStyle = c; g.beginPath(); g.moveTo(a - 2.3 * z, y + .05 * z); for (let i = 0; i <= 24; i++) g.lineTo(a - 2.3 * z + i * 4.6 * z / 24, y + .05 * z + (still ? sin(i) : sin(i * 1.1 + m.t * 2)) * .014 * z); g.lineTo(a + 2.3 * z, y + .26 * z); g.lineTo(a - 2.3 * z, y + .26 * z); g.closePath(); g.fill(); };
  /* 사람: 발밑 (x, y), k 는 몸집(질량), go 는 걸은 거리 */
  const walker = (g, x, y, z, go, dir, kg, moving) => at(g, x, y, z * (.86 + (kg - 60) * .0035), 0, () => {
    g.scale(dir, 1);
    const f = go / .72 * PI, a = moving ? sin(f) * .42 : 0, b = -a, fat = .15 + (kg - 60) * .0018, H = [0, -.86], leg = (q, c) => { const kn = [H[0] + sin(q + (q < 0 ? .1 : .32) * (moving ? 1 : 0)) * .43, H[1] + cos(q) * .43], ft = [H[0] + sin(q) * .84 - (q < 0 && moving ? .05 : 0), -(moving ? max(0, -cos(f) * (q === a ? 1 : -1)) * .07 : 0) - .03]; pen.line(g, [H, kn, ft], c, .13); pen.line(g, [ft, [ft[0] + .11, ft[1] + .005]], '#6b4a34', .075); };
    const arm = (q, c, s) => { const e = [sin(q) * .28, -1.36 + cos(q) * .28]; pen.line(g, [[0, -1.36], e], c, .1); pen.line(g, [e, [e[0] + sin(q + .5) * .24, e[1] + cos(q + .5) * .24]], s, .075); };
    arm(a * .9, '#c85a12', '#dba97f'); leg(b, '#33465f');
    leg(a, '#3e5676'); pen.line(g, [[0, -.92], [.01, -1.34]], WALKER, fat * 2);
    pen.dot(g, .03, -1.62, .125, '#eebf98'); g.beginPath(); g.arc(.01, -1.65, .135, PI * .82, PI * 1.98); g.closePath(); g.fillStyle = '#3b2a1f'; g.fill(); pen.dot(g, .11, -1.62, .014, '#26313b');
    arm(-a * .9, '#e87a2c', '#eebf98');
  });
  const float = {
    k: '배 위에서', nick: '배 위의 사람', s: {m: 60, B: 120}, b: {m: 60, B: 120}, act: 'B', cols: '1.05fr 1.05fr 1.2fr',
    n: {
      m: {i: 1, at: [0, 0], n: '사람의 질량', u: 'kg', min: 30, max: 90, step: 10, x0: 0, c: WALKER, t: WALKERT},
      B: {i: 1, at: [0, 1], n: '배의 질량', u: 'kg', min: 60, max: 360, step: 20, x0: 0, c: BOAT},
      P: {at: [1, 0], n: '사람 × 걸은 거리', u: 'kg·m', c: MASS, f: prod, e: s => `${tint(WALKERT, num(s.m) + ' kg')} × 3 m`},
      T: {at: [1, 1], n: '사람과 배의 질량', u: 'kg', c: GREY, f: all, e: s => `${tint(WALKERT, num(s.m))} + ${tint(BOAT, num(s.B))}`},
      d: {at: [2, .5], n: '배가 뒤로 밀린 거리', u: 'm', d: 2, fmt: x => trim(x, 2), c: MOVE, f: d, e: s => `${tint(MASS, num(prod(s)))} ÷ ${tint(GREY, num(all(s)) + ' kg')}`},
    },
    l: [['m', 'P', '배 위에서 걸은 만큼'], ['m', 'T'], ['B', 'T', '둘이 함께'], ['P', 'd', '전체로 나눠요'], ['T', 'd']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '배 위에서 앞으로 걸으면<br>배는 어떻게 될까요?', p: '60 kg인 사람이 120 kg인 배의 끝에서 끝까지 3 m를 걸어요. 노는 젓지 않아요. 물이 배를 막는 힘은 없다고 봐요.',
        s: {m: 60, B: 120}, show: [], fix: 1, ui: {ask: 1}, ask: ['가만히 있다', '반대로 밀린다', '함께 앞으로 간다'],
        a: {h: '배는 뒤로<br>1 m 밀려나요', show: ['d'], ui: {run: 1}, p: ['땅 위라면 그대로였겠지요. 물에 뜬 배는 붙잡아 주는 것이 없어서 뒤로 미끄러져요.', '맞아요. 사람은 배 위에서 3 m를 걸었지만 선착장에서 보면 2 m만 나아갔어요.', '사람이 배를 끌고 가는 것 같지만, 걷는 발은 배를 뒤로 밀어요.']},
        go: '왜 밀릴까요?',
      },
      {
        k: '발밑', h: '발은 배를 뒤로 밀고<br>배는 발을 앞으로 밀어요', p: '두 힘은 크기가 같고 방향이 반대예요. 사람과 배를 한 덩어리로 보면 둘 다 안쪽 힘이라 지워져요. 바깥에서 가로로 미는 힘은 하나도 없어요.',
        s: {m: 60, B: 120}, show: [], lit: ['m', 'B'], fix: 1, ui: {foot: 1},
      },
      {
        k: '한 점', h: '아무리 걸어도<br>질량중심은 제자리예요', p: '처음에 멈춰 있었고 바깥에서 미는 힘이 없으니 질량중심은 움직이지 않아요. 배가 2배 무거워서 언제나 배 쪽에 2배 가까이 있어요. 시소처럼 60 × 1 = 120 × 0.5예요.',
        s: {m: 60, B: 120}, show: ['T'], lit: ['m', 'B'], fix: 1, ui: {run: 1, cm: 1},
      },
      {
        k: '나누기', h: '걸은 3 m를<br>둘이 나눠 가져요', p: '배가 2배 무거우니 배는 사람의 절반만 움직여요. 사람 2 m와 배 1 m, 더하면 3 m지요. 식으로는 60 × 3 ÷ (60 + 120) = 1 m예요.',
        s: {m: 60, B: 120}, fix: 1, ui: {both: 1},
      },
      {
        k: '멈추면', h: '사람이 멈추면<br>배도 바로 멈춰요', p: '걷는 동안 사람은 앞으로 1 m/s, 배는 뒤로 0.5 m/s예요. 운동량은 60 × 1과 120 × 0.5로 같고 방향만 반대라 합이 늘 0이에요. 발을 멈추는 힘도 배를 똑같이 멈춰 세워요.',
        s: {m: 60, B: 120}, show: ['P', 'T', 'd'], lit: [], fix: 1, ui: {run: 1, sync: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `배는 ${trim(d(s), 2)} m 밀리고<br>사람은 ${trim(L - d(s), 2)} m 나아가요`, p: '배를 무겁게 하면 땅 위를 걷는 것과 비슷해져요. 배와 사람의 질량이 같으면 어떻게 나눠 가질까요? <b>배가 밀린 거리 = mL ÷ (m + M)</b>',
        s: {m: 60, B: 60}, b: {m: 60, B: 120}, ui: {run: 1, cm: 1, tag: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '40 kg인 아이가 걸으면<br>배는 몇 m 밀릴까요?', p: '배는 160 kg이고, 아이는 배 위에서 3 m를 걸어요. 처음에는 둘 다 멈춰 있었어요.',
            s: {m: 40, B: 160}, b: {m: 40, B: 160}, show: [], fix: 1, ui: {ask: 1}, after: {ask: 0, run: 1, tag: 1}, then: m => { m.t = 0; }, ask: ['0.6 m', '0.75 m', '2.4 m'], ok: 0,
            yes: '맞았어요. 0.6 m예요', yp: '40 × 3 ÷ (40 + 160) = 120 ÷ 200 = 0.6 m예요. 아이는 선착장에서 보면 3 − 0.6 = 2.4 m 나아가요. 40 × 2.4 = 160 × 0.6 = 96으로 확인할 수 있어요.',
            why: ['', '배의 질량 160 kg으로만 나눈 값이에요. 아이가 걷는 3 m는 뒤로 밀리는 배 위에서 잰 거리예요.', '아이가 나아간 거리예요. 배는 훨씬 무거워서 그보다 덜 움직여요.'],
          },
          {
            h: '선착장과의 틈이<br>딱 0.5 m가 되게 하세요', p: '배의 앞 끝이 선착장에 닿아 있어요. 60 kg인 사람이 뒤 끝에서 앞 끝까지 3 m를 걸으면 틈이 벌어져요. 배의 질량을 골라 보세요.',
            s: {m: 60, B: 120}, b: {m: 60, B: 120}, act: 'B', show: [], fix: ['m'], ui: {pier: 1, wait: 1}, btn: '걸어가기', throw: m => { m.ui.once = 1; m.ui.run = 1; return .5 + WALK + .4; }, after: {run: 1, wait: 0},
            ok: m => m.s.B === 300, yes: '맞았어요. 300 kg이에요', yp: '60 × 3 ÷ (60 + M) = 0.5에서 60 + M = 360, M = 300 kg이에요. 작은 배에서 내릴 때 배를 묶어 두는 까닭이에요.',
            no: ({s}) => `틈이 ${trim(d(s), 2)} m가 됐어요. ${d(s) > .5 ? '배가 더 무거워야' : '배가 더 가벼워야'} 해요.`,
          },
          {
            h: '뒤로 돌아 처음 자리까지<br>다시 걸어오면 배는?', p: '사람이 앞 끝까지 걸어가서 배가 1 m 밀렸어요. 이제 배의 뒤 끝으로 되돌아와요.',
            s: {m: 60, B: 120}, show: [], lit: [], keep: 1, fix: 1, ui: {stay: 1}, after: {stay: 0, back: 1}, then: m => { m.t = 0; }, ask: ['1 m 밀린 채로 있다', '처음 자리로 돌아온다', '2 m까지 더 밀린다'], ok: 1,
            yes: '맞았어요. 처음 자리로 와요', yp: '질량중심은 내내 제자리예요. 사람이 배 위의 처음 자리로 돌아오면 배도 처음 자리에 있어야 질량중심이 그대로지요. 되돌아오는 발은 배를 앞으로 밀어요.',
            why: ['되돌아올 때도 발은 배를 밀어요. 이번에는 어느 쪽으로 밀까요?', '', '반대로 걸으면 배를 미는 방향도 반대가 돼요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s, small, fs, A} = m;
      if (ui.foot) return foot(g, w, h, m);
      const G = lake(m), {X, y, z} = G, T = WALK + 2.1, t = still ? 9 : m.t - .5;
      let k = ui.ask || ui.wait === 1 ? 0 : ui.stay ? 1 : ui.once ? clamp(t / WALK, 0, 1) : clamp(((t + 5 * T) % T) / WALK, 0, 1), dir = 1, walking = k > 0 && k < 1;
      if (still && !ui.ask && ui.wait !== 1) k = 1;
      if (ui.back) { const q = still ? 9 : m.t % 5.2 - .6; k = 1 - clamp(q / WALK, 0, 1); dir = -1; walking = q > 0 && q < WALK; }
      if (ui.both) k = 1;
      const D = M.deck(s.m, s.B, k), D0 = M.deck(s.m, s.B, 0);
      water(g, w, h, m, G);
      if (ui.pier) pier(g, m, G, 2.12);
      const deck = y - .3 * z;
      if (k > 0 || ui.back) { ship(g, G, 0, m, 1); }
      if (ui.both || (ui.run && !ui.sync && !ui.pier)) { g.save(); g.globalAlpha = .28; walker(g, X(D0.p), deck, z, 0, 1, s.m, 0); g.restore(); }
      /* 사람 뒤에 배의 앞면이 오게 */
      walker(g, X(D.p), deck, z, k * L, dir, s.m, walking);
      ship(g, G, D.b, m); wave(g, G, D.b, m);
      if (ui.stay || ui.back) { const q = D.b; pen.line(g, [[X(-2.1), y + .1 * z], [X(-2.1), y + (small ? .75 : .6) * z]], GREY, 1.6, [4, 4]); pen.chip(g, '처음 자리', X(-2.1), y + (small ? .75 : .6) * z + 12, fs, {c: GREY, W: w}); if (q < -.02) { const v = y + (small ? .48 : .4) * z; pen.line(g, [[X(q - 2.1), y], [X(q - 2.1), v + 8]], MOVE, 1.6, [4, 4]); pen.span(g, X(-2.1), v, X(q - 2.1), v, MOVE, small ? 2.4 : 3.4, small ? 4 : 6); } }
      if (ui.ask) { pen.arrow(g, X(-1.1), deck - 1.02 * z, X(-.1), deck - 1.02 * z, WALKER, small ? 4 : 7); pen.chip(g, `${num(s.m)} kg`, X(-1.5), deck - 1.72 * z - (small ? 8 : 14), fs, {c: WALKERT, W: w}); pen.chip(g, `${num(s.B)} kg`, X(.5), y + .02 * z, fs, {c: BOAT}); pen.span(g, X(-1.5), y + (small ? .5 : .52) * z, X(1.5), y + (small ? .5 : .52) * z, GREY, small ? 2 : 3); pen.chip(g, '3 m', X(0), y + (small ? .5 : .52) * z + (small ? 15 : 24), fs, {c: GREY}); }
      const low = y + (small ? .46 : .5) * z, dy = small ? 27 : 50;
      if ((ui.run && !ui.cm && !ui.sync && !ui.pier) || ui.both || (ui.tag && !small)) {
        /* 배와 사람이 움직인 거리 */
        const L1 = low + (ui.cm ? dy * .95 : 0), L2 = L1 + dy, a = X(D0.p), b = X(D.p), c = X(0), e = X(D.b);
        if (k > .02) {
          pen.line(g, [[c, y + .1 * z], [c, L2]], 'rgba(31,127,76,.5)', 1.4, [4, 4]);
          pen.arrow(g, a, L1, b, L1, WALKER, small ? 4 : 7); pen.chip(g, `사람 ${trim((L - d(s)) * k, k < 1 ? 1 : 2)} m`, b + (small ? 6 : 12), L1, fs, {al: 'left', c: WALKERT, W: w});
          if (abs(c - e) > 4) pen.arrow(g, c, L2, e, L2, MOVE, small ? 4 : 7); pen.chip(g, `배 ${trim(d(s) * k, k < 1 ? 1 : 2)} m`, e - (small ? 6 : 12), L2, fs, {al: 'right', c: MOVE, W: w});
        }
      }
      if (ui.both && !small) {
        const x0 = X(-1.5), yy = low + dy * 1.62, u = z, q = still ? 1 : ease((m.t - .6) / 1.2);
        pen.box(g, x0, yy, u * 2, 30, 6, '#f3b98a'); pen.box(g, x0 + u * 2 + q * 8, yy, u, 30, 6, '#a5d3b6');
        pen.text(g, '사람 2 m', x0 + u, yy + 15, 16, {halo: 0, c: '#7a3a05', w: 600}); pen.text(g, '배 1 m', x0 + u * 2.5 + q * 8, yy + 15, 16, {halo: 0, c: '#14603a', w: 600});
        pen.text(g, '배 위에서 걸은 3 m', x0 - 12, yy + 15, 15, {al: 'right', c: GREY, w: 600});
      }
      if (ui.cm) {
        const cx = X(D.c), yp = low, r = small ? 6 : 10;
        pen.line(g, [[cx, A.y0 + (small ? 4 : 22)], [cx, yp + (small ? 10 : 18)]], CM, small ? 1.6 : 2.4, [6, 6]);
        const a = [X(D.p), yp], b = [X(D.b), yp];
        pen.line(g, [[a[0], deck - .9 * z], a], 'rgba(217,100,12,.45)', 1.5, [3, 4]); pen.line(g, [[b[0], y], b], 'rgba(35,96,196,.45)', 1.5, [3, 4]);
        pen.line(g, [a, [cx, yp]], WALKER, small ? 3 : 5); pen.line(g, [b, [cx, yp]], BOAT, small ? 3 : 5);
        pen.dot(g, ...a, small ? 5 : 8, WALKER); pen.dot(g, ...b, small ? 5 : 8, BOAT); mark(g, cx, yp, r);
        if (!ui.tag || !small) { const f = (q, t, c) => { if (abs(q[0] - cx) > (small ? 14 : 30)) { if (small) pen.chip(g, t, cx + (q[0] < cx ? -4 : 4), yp + 18, 13, {c, W: w, al: q[0] < cx ? 'right' : 'left'}); else pen.chip(g, t, (q[0] + cx) / 2, yp + 26, fs, {c, W: w}); } }; if (!ui.tag) { f(a, `${trim(abs(D.p - D.c), 1)} m`, WALKERT); f(b, `${trim(abs(D.b - D.c), 1)} m`, BOAT); } }
        pen.chip(g, '질량중심', cx, A.y0 + (small ? 9 : 26), fs, {c: CM, W: w});
        if (ui.tag && small) { pen.chip(g, `사람 ${trim(L - d(s), 2)} m`, w - 6, h - 14, fs, {al: 'right', c: WALKERT}); pen.chip(g, `배 ${trim(d(s), 2)} m`, 6, h - 14, fs, {al: 'left', c: MOVE}); }
      }
      if (ui.pier) { const v = y + (small ? .5 : .5) * z; if (k >= 1) { pen.span(g, X(2.1 - d(s)), v, X(2.12), v, MOVE, small ? 2.6 : 4, small ? 4 : 7); pen.chip(g, `틈 ${trim(d(s), 2)} m`, X(2.1 - d(s) / 2), v + (small ? 15 : 26), fs, {c: MOVE, W: w}); } if (ui.wait === 1 || !k) pen.chip(g, `배 ${num(s.B)} kg`, X(0), v, fs, {c: BOAT}); }
      if (ui.sync) speed(g, m, G, s, k, t, T);
    },
  };
  const WALK = 2.4;
  /* 시간에 따른 속도: 사람은 +, 배는 − */
  const speed = (g, m, G, s, k, t, T) => {
    const {A, w, h, small, fs} = m, x0 = A.x0 + (small ? 12 : 50), x1 = w - (small ? 12 : 50), y0 = G.y + G.z * (small ? .36 : .42), y1 = h - (small ? 6 : 16), W = x1 - x0, l = small ? 66 : 120, X = q => x0 + l + (W - l - 14) * (q + .35) / 3.35, mid = mix(y0, y1, .6), u = (y1 - y0) * .42;
    card(g, x0, y0, W, y1 - y0);
    pen.line(g, [[x0 + l, mid], [x1 - 8, mid]], '#8b97a2', 1.6);
    const n = still ? 3 : clamp(((t + 5 * T) % T) / WALK * 2, 0, 3), now = still ? 2.6 : min(2.95, ((t + 5 * T) % T) * 2 / WALK), v = (q, a) => (q > 0 && q < 2 ? a : 0);
    const draw = (a, c) => { const P = []; for (let q = -.3; q <= now + 1e-6; q += .02) P.push([X(q), mid - v(q, a) * u]); if (P.length > 1) pen.line(g, P, c, small ? 2.6 : 4); };
    pen.line(g, [[X(0), y0 + 8], [X(0), y1 - 8]], C.line, 1.4, [4, 4]); pen.line(g, [[X(2), y0 + 8], [X(2), y1 - 8]], C.line, 1.4, [4, 4]);
    g.fillStyle = 'rgba(217,100,12,.16)'; g.fillRect(X(0), mid - u, X(clamp(now, 0, 2)) - X(0), u); g.fillStyle = 'rgba(35,96,196,.16)'; g.fillRect(X(0), mid, X(clamp(now, 0, 2)) - X(0), u * .5);
    draw(1, WALKER); draw(-.5, BOAT);
    pen.text(g, small ? '사람 +1' : '사람 +1 m/s', x0 + 10, mid - u, small ? 13 : fs, {al: 'left', halo: 0, c: WALKERT, w: 600}); pen.text(g, small ? '배 −0.5' : '배 −0.5 m/s', x0 + 10, mid + u * .5, small ? 13 : fs, {al: 'left', halo: 0, c: BOAT, w: 600});
    if (now > 2.02) pen.text(g, '함께 멈춤', X(2.5), mid - (small ? 11 : 18), small ? 13 : 15, {c: GREY, w: 600});
    if (now > .5) { pen.text(g, small ? '2 m' : '사람이 간 2 m', X(1), mid - u / 2, small ? 13 : 15, {halo: 0, c: WALKERT, w: 600}); if (!small) pen.text(g, '배가 밀린 1 m', X(1), mid + u * .25, 15, {halo: 0, c: BOAT, w: 600}); }
  };
  /* 발밑을 크게 */
  const foot = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, z = small ? .46 : min(1, W / 780), x = A.x0 + W * .5, y = A.y0 + H * .6, T = 3.4, q = still ? 1.2 : m.t % T, f = q < 2.4 ? sin(clamp(q / 2.4, 0, 1) * PI) : 0, roll = -.42 * ease((q - .8) / 1.6), slide = (q < 2.4 ? q / 2.4 : 1) * 46 * z;
    pen.fade(g, 0, 0, w, h, '#dcebf7', '#f7fbfd', '#c4e0ef');
    pen.fade(g, 0, y + 78 * z, w, h, '#a9d2e8', '#d9ecf5');
    for (let i = 0; i < 12; i++) { const v = A.x0 + W * ((i * .381) % 1), u = y + (96 + (i * 23) % 60) * z; pen.line(g, [[v, u], [v + 40 * z, u]], 'rgba(255,255,255,.7)', 2 * z); }
    /* 배의 바닥 널 */
    pen.box(g, A.x0 - 40, y, W + 80, 26 * z, 0, '#c99360'); pen.box(g, A.x0 - 40, y + 26 * z, W + 80, 52 * z, 0, '#a87446'); pen.box(g, A.x0 - 40, y, W + 80, 6 * z, 0, '#dcae7e');
    for (let i = -1; i < 9; i++) { const v = A.x0 + i * 130 * z - slide; pen.line(g, [[v, y + 2], [v, y + 26 * z]], 'rgba(100,60,30,.55)', 2); pen.dot(g, v + 14 * z, y + 14 * z, 2.6 * z, 'rgba(90,60,35,.6)'); }
    for (let v = 34; v < 76; v += 18) pen.line(g, [[A.x0 - 40, y + v * z], [w, y + v * z]], 'rgba(90,55,30,.35)', 2 * z);
    veil(g, m, h, '249,252,254');
    /* 발 앞끝을 붙이고 뒤꿈치가 들리는 신발 */
    at(g, x + 62 * z, y, z, -roll * -1, () => {
      g.beginPath(); g.moveTo(-150, -60); g.lineTo(-138, -230); g.lineTo(-58, -230); g.lineTo(-52, -92); g.closePath(); g.fillStyle = '#3e5676'; g.fill();
      g.beginPath(); g.moveTo(-160, -14); g.quadraticCurveTo(-166, -84, -140, -96); g.quadraticCurveTo(-100, -78, -56, -96); g.quadraticCurveTo(-20, -52, 26, -44); g.quadraticCurveTo(62, -36, 60, -14); g.closePath(); g.fillStyle = '#e8743a'; g.fill();
      g.beginPath(); g.moveTo(-160, -14); g.quadraticCurveTo(-166, -66, -146, -88); g.quadraticCurveTo(-120, -50, -110, -14); g.closePath(); g.fillStyle = '#c4570f'; g.fill();
      pen.box(g, -166, -18, 232, 18, 9, '#fbfbfb'); pen.line(g, [[-156, -6], [56, -6]], '#c9d1d8', 3);
      for (let i = 0; i < 4; i++) pen.line(g, [[-50 + i * 19, -80 + i * 11], [-32 + i * 19, -92 + i * 11]], '#fff', 5);
      pen.box(g, -146, -250, 96, 30, 8, '#34495f');
    });
    const L = 150 * z * (small ? 1.5 : 1) * f, aw = small ? 5 : 10, px = x + 70 * z;
    if (f > .05) {
      shot(g, px, y - 10 * z, px + L, y - 10 * z, WALKER, aw); shot(g, px, y + 48 * z, px - L, y + 48 * z, BOAT, aw);
      if (f > .55) { pen.chip(g, '배가 발을 미는 힘', px + L + (small ? 4 : 14), y - (small ? 28 : 42), fs, {al: small ? 'center' : 'left', c: WALKERT, W: w}); pen.chip(g, '발이 배를 미는 힘', px - L - (small ? 0 : 14), y + (small ? 44 : 48 * z), fs, {al: small ? 'center' : 'right', c: BOAT, W: w}); }
    }
  };

  Flow.add('G1-04', {parts: [fire, float]});
})();
