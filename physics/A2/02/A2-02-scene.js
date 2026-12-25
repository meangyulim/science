/* A2-02 일·운동 에너지 정리: 브레이크를 밟은 두 자동차, 상자를 미는 손과 에너지 통장, 높이가 같은 두 물 미끄럼틀. 계산은 A2-02-model.js (g = 10 m/s²)
   힘마다 한 일을 부호를 붙여 모두 더한 것이 운동 에너지의 변화다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.A2_02;
  const {min, max, abs, round, floor, ceil, PI, sin, cos, hypot, atan2, sqrt} = Math;
  const GREY = '#76838f', SPD = C.blue, KE = C.plum, RUB = C.orange, RUBT = C.orangeT, IN = C.green, OUT = C.red;
  const signed = (v, d = 0) => (v > 0 ? '+' : '') + num(v, d), hue = v => (v < -1e-6 ? OUT : v > 1e-6 ? IN : '#5d6b77');
  const at = (g, x, y, z, a, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(z, z); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  /* 글이 놓이는 왼쪽은 옅게 */
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 50, 0, x + 40, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 49, h);
    g.fillStyle = s; g.fillRect(x - 50, 0, 90, h);
  };

  /* ── 1. 브레이크를 밟은 자동차: 1000 kg. 타일 하나가 50 kJ ── */
  const CAR = 1000, TILE = 50;
  const road = s => ({m: CAR, v0: s.v, F: 0, f: s.f * 1000, sF: 0}), kJ = s => M.kinetic(CAR, s.v) / 1000, stop1 = s => M.stopAt(road(s));
  const ROCK = {m: 4, v0: 6, F: 0, f: 8, sF: 0};
  const geo1 = m => {
    const {w, h, A, small} = m, W = w - A.x0, k = (W - (small ? 78 : 150)) / 52, x0 = A.x0 + (small ? 58 : 106), H = h - A.y0;
    return {k, x0, y1: A.y0 + H * (small ? .47 : .5), y2: A.y0 + H * (small ? .69 : .7), yt: h - (small ? 10 : 24), z: small ? 11 : 21, th: small ? 26 : 50, q: small ? 2.9 : 6.2};
  };
  /* 옆에서 본 차. 앞 범퍼가 x, 바닥이 y, z 는 1 m */
  const car = (g, x, y, z, c, dark, roll, brake) => at(g, x, y, z, 0, () => {
    oval(g, -2.05, .02, 2.2, .14, 'rgba(25,35,50,.22)');
    g.save();
    if (brake) { g.translate(-.9, 0); g.rotate(.022); g.translate(.9, 0); }
    g.beginPath(); g.moveTo(-4.1, -.36); g.quadraticCurveTo(-4.2, -.98, -3.75, -1.04); g.lineTo(-3.1, -1.08); g.quadraticCurveTo(-2.75, -1.58, -2.2, -1.6); g.quadraticCurveTo(-1.5, -1.62, -1.0, -1.04); g.quadraticCurveTo(-.1, -.98, -.03, -.62); g.lineTo(0, -.36); g.closePath(); g.fillStyle = c; g.fill();
    pen.area(g, [[-4.12, -.42], [0, -.42], [0, -.3], [-4.05, -.3]], dark);
    g.beginPath(); g.moveTo(-2.92, -1.08); g.quadraticCurveTo(-2.65, -1.46, -2.2, -1.48); g.lineTo(-2.02, -1.48); g.lineTo(-2.02, -1.06); g.closePath(); g.fillStyle = '#d7e9f5'; g.fill();
    g.beginPath(); g.moveTo(-1.9, -1.48); g.quadraticCurveTo(-1.55, -1.44, -1.18, -1.04); g.lineTo(-1.9, -1.06); g.closePath(); g.fillStyle = '#d7e9f5'; g.fill();
    pen.box(g, -.22, -.8, .2, .14, .05, '#fff2b8');
    pen.box(g, -4.14, -.92, .14, .2, .05, brake ? '#ff3d2b' : '#b9483c');
    if (brake) { const q = g.createRadialGradient(-4.15, -.82, .02, -4.15, -.82, .7); q.addColorStop(0, 'rgba(255,70,45,.55)'); q.addColorStop(1, 'rgba(255,70,45,0)'); g.fillStyle = q; g.fillRect(-4.9, -1.55, 1.5, 1.5); }
    pen.line(g, [[-1.95, -1.0], [-1.95, -.5]], dark, .04);
    g.restore();
    for (const a of [-3.2, -.9]) { pen.dot(g, a, -.32, .34, '#26313b'); pen.dot(g, a, -.32, .17, '#cdd6dc'); pen.line(g, [[a - cos(roll) * .15, -.32 - sin(roll) * .15], [a + cos(roll) * .15, -.32 + sin(roll) * .15]], '#7c8b97', .05); }
  });
  const stone = (g, x, y, z) => at(g, x, y, z, 0, () => {
    oval(g, 0, .02, 1.1, .14, 'rgba(25,35,50,.2)');
    pen.box(g, -1, -.78, 2, .76, .36, '#8c98a3'); pen.box(g, -1, -.52, 2, .2, .05, '#c9d2d9');
    pen.box(g, -.62, -1, 1.24, .26, .12, '#d6453a');
    pen.line(g, [[-.35, -1.02], [-.35, -1.28], [.45, -1.28]], '#d6453a', .17);
  });
  const town = (g, w, h, m, G) => {
    const {A, small} = m, hy = G.y1 - (small ? 26 : 48), W = w - A.x0;
    pen.fade(g, 0, 0, w, hy, '#cfe6f8', '#f1f8fd');
    for (let i = 0; i < 9; i++) {
      const x = A.x0 + W * i / 8.4, b = (small ? 24 : 52) + ((i * 37) % 23) * (small ? .7 : 1.6), q = W / 8.4 * .8;
      pen.box(g, x, hy - b, q, b, 2, i % 2 ? '#dfe9f0' : '#e8e4da');
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) pen.box(g, x + q * (.16 + c * .27), hy - b + (small ? 6 : 12) + r * (small ? 9 : 18), q * .15, small ? 4 : 8, 1, '#c5d7e3');
    }
    for (let i = 0; i < 6; i++) { const x = A.x0 + W * (i + .75) / 6.3, r = small ? 8 : 17; pen.line(g, [[x, hy], [x, hy - r * 1.6]], '#7a5638', small ? 2.4 : 4); pen.dot(g, x, hy - r * 1.9, r, '#7db67f'); pen.dot(g, x - r * .4, hy - r * 2.2, r * .55, '#92c68f'); }
    pen.box(g, 0, hy, w, small ? 6 : 12, 0, '#d8d2c4');
    pen.fade(g, 0, hy + (small ? 6 : 12), w, G.y2 + (small ? 8 : 16) - hy - (small ? 6 : 12), '#7f8890', '#8c949b');
    const my = G.y1 + (small ? 7 : 13);
    for (let x = A.x0 - 60; x < w; x += small ? 34 : 64) pen.box(g, x, my, small ? 18 : 34, small ? 2 : 3.4, 1, '#f3e3a8');
    g.fillStyle = '#fbfcfd'; g.fillRect(0, G.y2 + (small ? 8 : 16), w, h);
    veil(g, m, h, '248,251,253');
  };
  /* 속력을 한 변으로 하는 정사각형: 넓이가 운동 에너지 */
  const square = (g, x, y, v, q, c, o) => {
    const {small, fs} = o.m, L = v * q;
    pen.box(g, x, y - L, L, L, 3, c);
    for (let i = 10; i < v; i += 10) { pen.line(g, [[x + i * q, y - L], [x + i * q, y]], '#fff', small ? 1.4 : 2.4); pen.line(g, [[x, y - i * q], [x + L, y - i * q]], '#fff', small ? 1.4 : 2.4); }
    pen.text(g, `${num(M.kinetic(CAR, v) / 1000)} kJ`, x + L / 2, y - L - (small ? 9 : 14), fs, {c: o.t, w: 600});
    if (o.side) pen.text(g, `${num(v)} m/s`, x + L / 2, y + (small ? 9 : 15), small ? 13 : 15, {c: o.t, w: 500});
  };
  const brake = {
    k: '멈추기', nick: '브레이크를 밟은 차', s: {v: 20, f: 5}, b: {v: 10, f: 5}, act: 'v', cols: '1.1fr 1.15fr 1.3fr',
    n: {
      v: {i: 1, at: [0, 0], n: '달리던 속력', u: 'm/s', min: 5, max: 20, step: 1, x0: 0, c: SPD},
      f: {i: 1, at: [0, 1], n: '브레이크의 마찰력', u: 'kN', min: 4, max: 8, step: 1, x0: 4, c: RUB, t: RUBT},
      K: {at: [1, 0], n: '운동 에너지', u: 'kJ', c: KE, f: kJ, fmt: v => trim(v), e: s => `½ × 1000 kg × (${tint(SPD, num(s.v) + ' m/s')})²`},
      d: {at: [2, .5], n: '멈출 때까지 간 거리', u: 'm', d: 1, c: OUT, f: stop1, fmt: v => trim(v), e: s => `${tint(KE, trim(kJ(s)) + ' kJ')} ÷ ${tint(RUBT, num(s.f) + ' kN')}`},
    },
    l: [['v', 'K', '속력의 제곱만큼'], ['K', 'd', '다 없어질 때까지'], ['f', 'd', '1 m마다 이만큼 가져가요']],
    steps: [
      {
        k: '예상', h: '속력이 2배면<br>멈추는 거리도 2배일까요?', p: '10 m/s로 달리던 차는 브레이크를 밟고 10 m를 더 가서 멈췄어요. 20 m/s(시속 72 km)로 달리다 똑같이 밟으면 몇 m를 갈까요?',
        s: {v: 20, f: 5}, show: [], fix: 1, ui: {first: 1}, ask: ['20 m', '30 m', '40 m'], ok: 2,
        a: {h: '4배인 40 m를 가서야 멈춰요', show: ['d'], ui: {two: 1, d: 1}, p: ['속력에 비례할 것 같지요. 그런데 2배가 아니라 4배나 멀리 가요.', '2배보다 많다고 본 것은 맞아요. 실제로는 4배나 멀리 가요.', '맞아요. 2배가 아니라 4배예요. 학교 앞에서 천천히 달려야 하는 까닭이에요.']},
        go: '왜 4배일까요?',
      },
      {
        k: '운동 에너지', h: '속력이 2배면<br>운동 에너지는 4배예요', p: '운동 에너지는 속력의 제곱에 비례해요. 속력을 한 변으로 하는 정사각형을 그리면, 변이 2배일 때 타일이 네 장이 돼요. <b>½mv²</b>',
        s: {v: 20, f: 5}, show: ['K'], lit: ['v', 'K'], fix: ['f'], ui: {sq: 1, park: 1},
      },
      {
        k: '1 m마다', h: '브레이크는 1 m 갈 때마다<br>5 kJ씩 가져가요', p: '마찰력 5 kN이 가는 방향의 반대로 하는 일이에요. 타일 한 장(50 kJ)을 다 가져가려면 10 m가 필요해요.',
        s: {v: 10, f: 5}, show: ['K'], lit: ['f', 'K'], fix: 1, ui: {sq: 1, lay: 1, one: 1},
      },
      {
        k: '합치기', h: '에너지를 다 빼앗길 때까지<br>미끄러져요', p: '타일 네 장을 한 장씩 길에 깔면 40 m예요. 마찰력이 한 일이 운동 에너지의 변화와 같아요. 걸린 시간은 몰라도 돼요. <b>−fs = 0 − ½mv²</b>',
        s: {v: 20, f: 5}, ui: {sq: 1, lay: 1, two: 1, d: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, b}) => (s.v === b.v && s.f === b.f ? '속력이나 마찰력을<br>바꿔 보세요' : s.f === b.f ? `속력이 ${+(s.v / b.v).toFixed(1)}배면<br>거리는 ${+(stop1(s) / stop1(b)).toFixed(2)}배예요` : `${num(s.v)} m/s에서<br>${trim(stop1(s))} m를 가서 멈춰요`), p: '회색 차는 10 m/s로 달리다 5 kN으로 멈춰요. 장면 속 차를 앞뒤로 끌어 속력을 바꿀 수도 있어요. <b>s = ½mv² ÷ f</b>', ui: {sq: 1, lay: 1, two: 1, d: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '6 m/s로 미끄러지던 4 kg 돌은<br>몇 m를 가서 멈출까요?', p: '얼음판 위의 컬링 돌이에요. 마찰력 8 N만 받아요.',
            s: {v: 20, f: 5}, show: [], lit: [], fix: 1, keep: 1, ui: {ice: 1}, after: {ice: 2}, then: m => { m.t = 0; }, ask: ['3 m', '9 m', '18 m'], ok: 1,
            yes: '맞았어요. 9 m예요', yp: '운동 에너지 ½ × 4 × 6² = 72 J을 1 m마다 8 J씩 빼앗겨요. 72 ÷ 8 = 9 m예요.',
            why: ['질량과 속력만 곱해서 나눈 값이에요. 운동 에너지를 먼저 구해 보세요.', '', '운동 에너지에서 ½을 빼먹은 값이에요.'],
          },
          {
            h: '횡단보도 바로 앞에 서도록<br>달리던 속력을 맞춰 보세요', p: '횡단보도까지 22.5 m 남은 곳에서 브레이크를 밟아요. 마찰력은 5 kN이에요.',
            s: {v: 10, f: 5}, b: {v: 10, f: 5}, show: [], fix: ['f'], ui: {zebra: 22.5, hold: 1, solo: 1, wait: 1}, btn: '브레이크 밟기', throw: m => M.timeTo(road(m.s), 99) / 1.2 + 1, after: {d: 1, lay: 1, hold: 0},
            ok: m => m.s.v === 15, yes: '맞았어요. 15 m/s예요', yp: '10 m/s일 때의 1.5배 속력이니 거리는 1.5 × 1.5 = 2.25배, 10 m의 2.25배인 22.5 m예요.',
            no: ({s}) => (s.v > 15 ? `${trim(stop1(s))} m를 가서 횡단보도를 넘었어요. 속력을 줄여 보세요.` : `${trim(stop1(s))} m에서 멈췄어요. 조금 더 빨리 달려도 돼요.`),
          },
          {
            h: '비가 와서 마찰력이 절반이면<br>멈추는 거리는 몇 배일까요?', p: '달리던 속력은 10 m/s로 똑같아요. 마른 길의 마찰력은 8 kN, 젖은 길은 4 kN이에요.',
            s: {v: 10, f: 4}, b: {v: 10, f: 8}, act: 'f', show: ['K'], fix: 1, ui: {rain: 1, wait: 1, two: 1}, after: {wait: 0, d: 1, lay: 1}, then: m => { m.t = 0; }, ask: ['1.4배', '2배', '4배'], ok: 1,
            yes: '맞았어요. 2배예요', yp: '운동 에너지는 그대로인데 1 m마다 가져가는 양이 절반이에요. 그래서 2배를 가야 다 없어져요.',
            why: ['거리가 제곱과 얽히는 것은 속력이에요. 마찰력은 1 m마다 가져가는 양이에요.', '', '속력이 2배일 때의 답이에요. 이번에는 속력이 그대로예요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo1(m); return [{id: 'v', x: G.x0 + stop1(m.s) * G.k, y: G.y2 - (m.small ? 10 : 18), w: m.small ? 40 : 70, h: m.small ? 20 : 34}]; },
    pull(m, id, x) { const G = geo1(m); m.set({v: clamp(round(sqrt(max(0, 2 * m.s.f * (x - G.x0) / G.k))), 5, 20)}, 'v'); },
    enter(m) { m.mem = {}; },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs, A} = m, G = geo1(m), {k, x0, z} = G, X = d => x0 + d * k, rate = 1.2, PRE = .9;
      town(g, w, h, m, G);
      if (ui.ice) return rink(g, w, h, m, G);
      const P = road(s), Q = road(b), T1 = M.timeTo(P, 99), T2 = M.timeTo(Q, 99), TM = max(T1, T2);
      const t = ui.park || (ui.hold && ui.wait !== 0) || ui.wait === 1 ? -PRE : m.hold ? 99 : ui.hold && ui.wait === 0 || ui.hold === 0 ? min(m.t * rate - PRE, 99) : still ? 99 : m.t * rate % (TM + PRE + 1.6) - PRE;
      const go = (p, u) => (u < 0 ? {x: p.v0 * u * .55, v: p.v0} : M.posAt(p, u)), a = go(P, t), c = go(Q, t), stand = ui.park || ui.wait === 1 || (ui.hold && ui.wait !== 0);
      if (ui.rain) for (let i = 0; i < 60; i++) { const x = A.x0 + ((i * 97.3 + m.t * 40) % 100) / 100 * (w - A.x0), y = ((i * 61.7 + m.t * 260) % (G.y2 + 10)); pen.line(g, [[x, y], [x - 4, y + (small ? 8 : 14)]], 'rgba(90,130,165,.4)', 1.4); }
      if (ui.rain) pen.box(g, A.x0, G.y1 + (small ? 11 : 22), w, G.y2 - G.y1 - (small ? 6 : 12), 0, 'rgba(120,165,200,.4)');
      /* 브레이크를 밟은 자리와 자 */
      pen.line(g, [[X(0), G.y1 - (small ? 25 : 44)], [X(0), G.y2 + (small ? 8 : 16)]], '#fff', 2, [5, 5]);
      const ry = G.y2 + (small ? 8 : 16);
      for (let i = 0; i <= 50; i += 10) { pen.line(g, [[X(i), ry], [X(i), ry + (small ? 4 : 7)]], '#8b97a2', 2); if (!small || i % 20 === 0 || i === 50) pen.text(g, i + (i === 50 ? ' m' : ''), X(i), ry + (small ? 12 : 19), small ? 13 : 14, {c: '#5d6b77', halo: 0}); }
      if (ui.zebra) { for (let i = 0; i < 4; i++) pen.box(g, X(ui.zebra + .6 + i * 1.5), G.y1 + (small ? 9 : 16), .8 * k, G.y2 - G.y1 - (small ? 3 : 4), 0, '#fff'); pen.chip(g, '횡단보도', X(ui.zebra + 3.2), G.y1 - (small ? 12 : 24), fs, {W: w}); }
      const skid = (x, y) => { if (x > .2) for (const q of [-3.2, -.9]) pen.line(g, [[X(0) + q * z, y - 1], [X(x) + q * z, y - 1]], 'rgba(30,38,46,.45)', small ? 2 : 3.4); };
      const both = ui.two || ui.first || ui.park, me = !ui.first || stand;
      if (both) {
        skid(max(0, ui.first ? 10 : c.x), G.y1);
        const cx = ui.first ? 10 : stand ? 0 : c.x;
        car(g, X(cx), G.y1, z, '#aab4bd', '#7c8893', cx * 3, !stand && t >= 0);
        if (ui.first || (t > T2 && ui.d)) { pen.span(g, X(0), G.y1 - (small ? 23 : 42), X(M.stopAt(Q)), G.y1 - (small ? 23 : 42), '#4f5c68', small ? 2 : 2.6, 5); pen.chip(g, `${trim(M.stopAt(Q))} m`, X(M.stopAt(Q)) + (small ? 6 : 12), G.y1 - (small ? 23 : 42), fs, {al: 'left', c: '#4f5c68', W: w}); }
        else if (stand) pen.chip(g, ui.rain ? `마른 길 ${num(b.f)} kN` : `${num(b.v)} m/s`, X(0) + 10, G.y1 - (small ? 10 : 20), fs, {al: 'left', c: '#4f5c68', W: w});
      }
      skid(max(0, stand || ui.first ? 0 : a.x), G.y2);
      const ax = stand || ui.first ? 0 : a.x;
      car(g, X(ax), G.y2, z, '#3f7fd0', '#2f62a6', ax * 3, !stand && !ui.first && t >= 0);
      if (stand || ui.first) { const q = small ? 2.2 : 4.4; if (!ui.park) pen.arrow(g, X(0) + 4, G.y2 - .7 * z, X(0) + 8 + s.v * q, G.y2 - .7 * z, '#fff', small ? 4 : 6.5); pen.chip(g, ui.rain ? `젖은 길 ${num(s.f)} kN` : `${num(s.v)} m/s`, X(0) + (ui.park ? 10 : 16 + s.v * q), G.y2 - .7 * z, fs, {al: 'left', c: SPD, W: w}); }
      else if (t >= 0 && t < T1) pen.chip(g, `${num(a.v)} m/s`, X(ax) + (ui.k ? -z * 2 : small ? 6 : 12), G.y2 - (ui.k ? 1.6 * z + (small ? 14 : 20) : .8 * z), fs, {al: ui.k ? 'center' : 'left', c: SPD, W: w});
      if (ui.d && t >= T1 - 1e-6) pen.chip(g, `${trim(stop1(s))} m`, X(ax) + (ui.k ? (small ? 18 : 28) : ui.zebra ? -z * 2 : small ? 6 : 12), G.y2 - (ui.zebra ? 1.6 * z + (small ? 14 : 20) : .8 * z), fs + (small ? 0 : 2), {al: ui.zebra ? 'center' : 'left', c: OUT, W: w});
      /* 속력 정사각형과 길에 깐 타일 */
      const K = kJ(s), left = stand ? K : max(0, K - (t > 0 ? s.f * a.x : 0)), KT = '#d9a9d2';
      if (ui.sq) {
        const q = G.q, sx = w - (small ? 10 : 40) - 20 * q, sy = G.y1 - (small ? 36 : 66), L = s.v * q;
        if (ui.lay) {
          /* 남은 에너지만큼 아래부터 차 있다 */
          pen.box(g, sx, sy - L, L, L, 3, 'rgba(255,255,255,.75)');
          const f = clamp(left / K, 0, 1);
          if (f > .005) pen.box(g, sx, sy - L * f, L, L * f, min(3, L * f / 2), KT);
          for (let i = 10; i < s.v; i += 10) { pen.line(g, [[sx + i * q, sy - L], [sx + i * q, sy]], '#fff', small ? 1.4 : 2.4); pen.line(g, [[sx, sy - i * q], [sx + L, sy - i * q]], '#fff', small ? 1.4 : 2.4); }
          g.strokeStyle = KE; g.lineWidth = small ? 1.4 : 2; g.beginPath(); g.roundRect(sx, sy - L, L, L, 3); g.stroke();
          pen.chip(g, `남은 에너지 ${num(left)} kJ`, sx - (small ? 6 : 12), sy - (small ? 12 : 20), fs, {al: 'right', c: KE, W: w});
        } else {
          square(g, sx, sy, s.v, q, KT, {m, t: KE, side: 1});
          square(g, sx - (small ? 26 : 50) - b.v * q, sy, b.v, q, '#c3ccd4', {m, t: '#4f5c68', side: 1});
        }
      }
      if (ui.lay && !stand) {
        const n = K / TILE, tw = TILE / s.f, y = G.yt - G.th + (small ? 6 : 8), H = G.th - (small ? 6 : 8);
        for (let i = 0; i < n - 1e-6; i++) {
          const p = X(i * tw), e = X(min((i + 1) * tw, n * tw, max(0, a.x))), full = min(1, n - i);
          if (e <= p + 2) break;
          pen.box(g, p + 1, y, e - p - 2, H, min(3, (e - p - 2) / 2), KT);
          const tx = `${trim(TILE * full)} kJ`;
          if (a.x >= min((i + 1) * tw, n * tw) - .05 && pen.wide(g, tx, fs) < e - p + 2) pen.text(g, tx, (p + e) / 2, y + H / 2, small ? 13 : fs, {halo: 0, c: '#7a2a70', w: 600});
        }
      }
      if (ui.one && !stand && t > 0) { const x = X(max(0, a.x)) - 1.9 * z; pen.arrow(g, x, G.y2 - .1 * z, x - (small ? 34 : 62), G.y2 - .1 * z, RUB, small ? 4 : 6.5); pen.chip(g, '마찰력 5 kN', x - (small ? 38 : 70), G.y2 - .5 * z, fs, {al: 'right', c: RUBT, W: w}); }
      if (ui.k) pen.knob(g, X(stop1(s)), G.y2 - .95 * z, SPD, 'x', m.hot === 'v' || m.hold === 'v', small ? 10 : 13);
    },
  };
  /* 문제: 컬링 돌 */
  function rink(g, w, h, m, G) {
    const {A, small, fs, ui} = m, W = w - A.x0, y = A.y0 + (h - A.y0) * .66, x0 = A.x0 + (small ? 40 : 80), k = (W - (small ? 70 : 150)) / 18.6, go = ui.ice === 2, q = M.posAt(ROCK, go ? (still ? 99 : m.t) : 0), z = small ? 15 : 28;
    pen.fade(g, 0, 0, w, y, '#dbe7f2', '#f3f7fb');
    for (let i = 0; i < 14; i++) for (let r = 0; r < 2; r++) { const x = A.x0 + W * (i + (r ? .5 : 0)) / 13, Y = y - (small ? 48 : 104) + r * (small ? 17 : 36); pen.dot(g, x, Y, small ? 6 : 12, ['#e3b6a6', '#a9c3dd', '#c9d8a8', '#e6d29a'][(i * 3 + r) % 4]); pen.box(g, x - (small ? 8 : 16), Y + (small ? 5 : 10), small ? 16 : 32, small ? 14 : 30, 6, ['#d98a72', '#6f9bc6', '#93b365', '#d7b557'][(i * 3 + r) % 4]); }
    pen.box(g, 0, y - (small ? 22 : 46), w, small ? 18 : 38, 0, '#f7fafc'); pen.box(g, 0, y - (small ? 6 : 12), w, small ? 3 : 6, 0, '#3f78b5');
    pen.fade(g, 0, y - (small ? 3 : 6), w, h, '#d9edf8', '#f4fafd');
    const hx = x0 + 9 * k;
    if (go && q.v === 0) for (const [r, c] of [[2.4, '#8ab4d8'], [1.6, '#fff'], [.8, '#e58a80']]) oval(g, hx, y + (small ? 14 : 28), r * k, r * k * .22, c);
    veil(g, m, h, '248,251,253');
    for (let i = 0; i <= 18; i += 3) { pen.line(g, [[x0 + i * k, y + (small ? 26 : 56)], [x0 + i * k, y + (small ? 31 : 64)]], '#8b97a2', 2); pen.text(g, i + (i === 18 ? ' m' : ''), x0 + i * k, y + (small ? 40 : 78), small ? 13 : 14, {c: '#5d6b77', halo: 0}); }
    pen.line(g, [[x0, y + (small ? 26 : 56)], [x0 + 18 * k, y + (small ? 26 : 56)]], '#8b97a2', 2);
    const x = x0 + q.x * k, yy = y + (small ? 16 : 32);
    if (q.x > .05) pen.line(g, [[x0, yy], [x, yy]], 'rgba(255,255,255,.95)', small ? 6 : 12);
    stone(g, x, yy, z);
    if (!go) { pen.arrow(g, x + z * 1.1, yy - z * .5, x + z * 1.1 + (small ? 44 : 90), yy - z * .5, SPD, small ? 4 : 6.5); pen.chip(g, '6 m/s', x + z * 1.1 + (small ? 50 : 100), yy - z * .5, fs, {al: 'left', c: SPD, W: w}); pen.chip(g, '4 kg', x, yy - z * 1.95, fs, {W: w}); }
    else { const E = 72 - 8 * q.x; pen.chip(g, q.v > 0 ? `${num(E)} J 남았어요` : '9 m', x, yy - z * 1.95, fs + (small ? 0 : 1), {c: q.v > 0 ? KE : OUT, W: w}); }
  }

  /* ── 2. 에너지 통장: 2 kg 상자를 작업대에서 3 m 민다 ── */
  const MB = 2, V0 = 1, LEN = 3;
  /* s.h 가 1 이면 앞 절반만 민다 */
  const push = s => ({m: MB, v0: V0, F: s.F, f: s.f, sF: s.h > .5 ? LEN / 2 : LEN}), far = s => min(LEN, M.stopAt(push(s))), book = s => M.ledger(push(s), far(s));
  const FT = '#2d7d9a';
  const geo2 = m => {
    const {w, h, A, small} = m, W = w - A.x0, k = (W - (small ? 112 : 230)) / LEN;
    return {k, x0: A.x0 + (small ? 72 : 140), yb: h - (small ? 34 : h < 485 ? 66 : 92), b: small ? 42 : h < 485 ? 74 : 84};
  };
  const shop = (g, w, h, m, G) => {
    const {A, small} = m, W = w - A.x0, {yb} = G;
    pen.fade(g, 0, 0, w, h, '#f3ece2', '#faf6f0');
    /* 상자가 쌓인 선반 */
    for (let r = 0; r < 2; r++) {
      const y = A.y0 + (small ? 46 : 104) + r * (small ? 56 : 128);
      for (let i = 0; i < 7; i++) { const q = (small ? 26 : 54) * (.7 + ((i * 29 + r * 13) % 10) / 22), x = A.x0 + W * (i + .2 + r * .3) / 7.4; pen.box(g, x, y - q * .8, q, q * .8, 2, ['#e4cda9', '#dcc198', '#e9d6b8'][(i + r) % 3]); pen.box(g, x + q * .42, y - q * .8, q * .16, q * .8, 0, '#f1e4cd'); }
      pen.box(g, A.x0 - 10, y, W + 10, small ? 4 : 8, 0, '#d9c9b4');
    }
    veil(g, m, h, '250,247,242');
    pen.box(g, A.x0 - 80, yb, w + 160, small ? 8 : 18, 0, '#c08f5a');
    pen.box(g, A.x0 - 80, yb + (small ? 8 : 18), w + 160, h, 0, '#efe3d2');
    pen.box(g, A.x0 - 80, yb, w + 160, small ? 2 : 4, 0, '#d9ab76');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 80, 0, A.x0 + 10, 0); s.addColorStop(0, 'rgba(250,247,242,1)'); s.addColorStop(1, 'rgba(250,247,242,0)'); g.fillStyle = s; g.fillRect(A.x0 - 81, yb - 1, 92, h); }
  };
  const parcel = (g, x, y, b, t, m) => {
    oval(g, x, y + 1, b * .62, b * .06, 'rgba(60,40,20,.25)');
    pen.box(g, x - b / 2, y - b * .8, b, b * .8, b * .04, '#d39c5c');
    pen.box(g, x - b / 2, y - b * .14, b, b * .14, b * .03, '#bb8547');
    pen.box(g, x - b / 2, y - b * .8, b, b * .13, b * .03, '#eed3a9');
    pen.text(g, t, x, y - b * .4, m.small ? 13 : 17, {halo: 0, c: '#5a3a16', w: 600});
  };
  const palm = (g, x, y, z) => at(g, x, y, z, 0, () => {
    pen.area(g, [[-160, -26], [-34, -20], [-34, 24], [-160, 34]], '#3f78b5');
    pen.box(g, -46, -23, 14, 50, 4, '#2f62a6');
    pen.area(g, [[-34, -15], [-10, -20], [-8, 22], [-34, 18]], '#efc4a0');
    pen.box(g, -13, -34, 13, 58, 6, '#f1c9a7');
    pen.line(g, [[-22, -8], [-14, -26]], '#e6b48a', 10);
  });
  /* 통장: rows = [이름, 값, 색]. 마지막 줄은 지금 가진 에너지 */
  const passbook = (g, m, x, y, W, rows, sum, low) => {
    const {small, fs} = m, top = small ? 20 : 38, rh = small ? 17 : min(31, (low - y - top - 12) / (rows.length + 1)), H = top + rh * (rows.length + 1) + (small ? 7 : 12), px = small ? 13 : fs;
    g.save(); g.shadowColor = 'rgba(70,50,30,.25)'; g.shadowBlur = 12; g.shadowOffsetY = 3;
    pen.box(g, x, y, W, H, 8, '#fffefa'); g.restore();
    pen.box(g, x, y, W, top - (small ? 3 : 6), [8, 8, 0, 0], '#2f4a6b');
    pen.text(g, '에너지 통장', x + (small ? 10 : 18), y + (top - (small ? 3 : 6)) / 2, px, {al: 'left', halo: 0, c: '#fff', w: 600});
    rows.forEach(([n, v, c], i) => {
      const yy = y + top + rh * (i + .5);
      pen.text(g, n, x + (small ? 10 : 18), yy, px, {al: 'left', halo: 0, c: c || C.ink, w: 500});
      pen.text(g, v == null ? '?' : `${i ? signed(v, abs(v) % 1 > .04 ? 1 : 0) : num(v)} J`, x + W - (small ? 10 : 18), yy, px, {al: 'right', halo: 0, c: v == null ? '#8b97a2' : i ? hue(v) : C.ink, w: 600});
      pen.line(g, [[x + (small ? 8 : 14), yy + rh / 2], [x + W - (small ? 8 : 14), yy + rh / 2]], i === rows.length - 1 ? '#2f4a6b' : '#e4e8ec', i === rows.length - 1 ? 1.8 : 1);
    });
    const yy = y + top + rh * (rows.length + .5) + (small ? 2 : 4);
    pen.text(g, '지금 가진 에너지', x + (small ? 10 : 18), yy, px, {al: 'left', halo: 0, c: KE, w: 600});
    pen.text(g, sum == null ? '?' : `${trim(sum)} J`, x + W - (small ? 10 : 18), yy, small ? 14 : 20, {al: 'right', halo: 0, c: KE, w: 600});
  };
  const account = {
    k: '통장', nick: '일을 적는 에너지 통장', s: {F: 9, f: 4, h: 0}, b: {F: 9, f: 4}, act: 'F', cols: '1fr 1fr 1.05fr 1.05fr',
    n: {
      F: {i: 1, at: [0, 0], n: '미는 힘', u: 'N', min: 0, max: 20, step: 1, c: FT, tag: () => ''},
      f: {i: 1, at: [0, 1], n: '마찰력', u: 'N', min: 0, max: 10, step: 1, c: RUB, t: RUBT, tag: () => ''},
      A: {at: [1, 0], n: '미는 힘이 한 일', u: 'J', c: FT, f: s => book(s).WF, fmt: v => signed(v, abs(v) % 1 > .04 ? 1 : 0), e: s => `${tint(FT, num(s.F) + ' N')} × ${trim(min(push(s).sF, far(s)), 2)} m`, plain: 1, tag: () => ''},
      B: {at: [1, 1], n: '마찰력이 한 일', u: 'J', c: RUB, t: RUBT, f: s => book(s).Wf, fmt: v => num(v, abs(v) % 1 > .04 ? 1 : 0), e: s => `−${tint(RUBT, num(s.f) + ' N')} × ${trim(far(s), 2)} m`, plain: 1, tag: () => ''},
      S: {at: [2, .5], n: '모두 더한 일', u: 'J', c: KE, f: s => book(s).sum, fmt: v => signed(v, abs(v) % 1 > .04 ? 1 : 0), e: s => `${tint(FT, trim(book(s).WF))} − ${tint(RUBT, trim(-book(s).Wf))}`, plain: 1, tag: () => ''},
      v: {at: [3, .5], n: s => (far(s) < LEN - 1e-6 ? '멈췄어요' : '3 m를 간 뒤의 속력'), u: 'm/s', d: 1, c: SPD, f: s => book(s).v, fmt: v => trim(v), e: s => `운동 에너지 ${tint(KE, trim(1 + book(s).sum) + ' J')}`, plain: 1, tag: () => ''},
    },
    l: [['F', 'A', '넣어 줘요'], ['f', 'B', '가져가요'], ['A', 'S'], ['B', 'S'], ['S', 'v', '처음 1 J에 더해요']],
    steps: [
      {
        k: '예상', h: '마찰력과 똑같은 힘으로 밀면<br>움직이던 상자는 어떻게 될까요?', p: '1 m/s로 미끄러지던 2 kg 상자예요. 마찰력이 4 N인데 가는 쪽으로 4 N으로 밀어요.',
        s: {F: 4, f: 4, h: 0}, b: {F: 4}, show: [], fix: 1, ui: {wait: 1, bk: 0}, ask: ['곧 멈춘다', '1 m/s로 계속 간다', '점점 빨라진다'], ok: 1,
        a: {h: '넣은 만큼 빠져나가서<br>1 m/s로 계속 가요', show: ['A', 'B', 'S', 'v'], ui: {bk: 4, fr: 1, dots: 1}, p: ['두 힘이 비기면 멈출 것 같지요. 멈추려면 가진 에너지를 빼앗겨야 하는데, 넣는 일과 빼앗는 일이 똑같아요.', '맞아요. 넣는 일과 빼앗는 일이 똑같아서 가진 에너지가 그대로예요.', '빨라지려면 에너지가 늘어야 해요. 넣는 일과 빼앗는 일이 똑같아서 그대로예요.']},
        go: '통장에 어떻게 적을까요?',
      },
      {
        k: '넣기', h: '미는 힘은 1 m마다<br>9 J씩 넣어 줘요', p: '이번에는 9 N으로 밀어요. 가는 방향으로 민 힘이 한 일은 +예요. 3 m 동안 27 J을 넣어요.',
        s: {F: 9, f: 4, h: 0}, show: ['A'], lit: ['F', 'A'], fix: ['f'], ui: {bk: 1},
      },
      {
        k: '빼기', h: '마찰력은 1 m마다<br>4 J씩 가져가요', p: '가는 방향의 반대로 버티니 한 일은 −예요. 같은 3 m 동안 12 J이 빠져나가요.',
        s: {F: 9, f: 4, h: 0}, show: ['A', 'B'], lit: ['f', 'B'], fix: ['F'], ui: {bk: 2, fr: 1},
      },
      {
        k: '0 J', h: '위아래로 작용하는 힘은<br>0 J이라고 적어요', p: '중력과 작업대가 받치는 힘은 가는 방향과 수직이에요. 힘이 있어도 에너지를 넣거나 빼지 않아요.',
        s: {F: 9, f: 4, h: 0}, show: ['A', 'B'], lit: [], fix: 1, ui: {bk: 3, up: 1},
      },
      {
        k: '합치기', h: '모두 더한 만큼<br>운동 에너지가 달라져요', p: '27 − 12 = 15 J을 처음 1 J에 더해 16 J이에요. ½ × 2 × v² = 16이니 4 m/s예요. 힘을 먼저 합치지 않아도 돼요. <b>ΣW = ½mv² − ½mv₀²</b>',
        s: {F: 9, f: 4, h: 0}, ui: {bk: 4, fr: 1, dots: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const q = book(s); return far(s) < LEN - 1e-6 ? `에너지를 다 빼앗겨서<br>${trim(far(s), 2)} m에서 멈췄어요` : abs(q.sum) < .01 ? '더한 일이 0이라<br>처음 속력 그대로예요' : q.sum > 0 ? `${trim(q.sum)} J이 늘어서<br>${trim(q.v)} m/s로 빨라졌어요` : `${trim(-q.sum)} J이 줄어서<br>${trim(q.v)} m/s로 느려졌어요`; },
        p: '미는 힘과 마찰력을 바꿔 보세요. 더한 일이 +면 빨라지고, −면 느려지고, 0이면 처음 속력이에요.', ui: {bk: 4, fr: 1, dots: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '12 N으로 3 m를 밀면<br>나중 속력은 얼마일까요?', p: '1 m/s로 움직이던 2 kg 상자예요. 마찰력은 4 N이에요.',
            s: {F: 12, f: 4, h: 0}, b: {F: 12}, show: [], fix: 1, ui: {wait: 1, bk: 0}, after: {wait: 0, bk: 4, fr: 1, dots: 1}, then: m => { m.t = 0; }, ask: ['약 4.9 m/s', '5 m/s', '약 6.1 m/s'], ok: 1,
            yes: '맞았어요. 5 m/s예요', yp: '36 − 12 = 24 J이 늘어 1 + 24 = 25 J이 돼요. ½ × 2 × v² = 25이니 v = 5예요.',
            why: ['늘어난 24 J만 센 값이에요. 상자는 처음에도 움직이고 있었어요.', '', '마찰력이 가져간 에너지를 빼지 않았어요.'],
          },
          {
            h: '앞 1.5 m만 8 N으로 밀면<br>3 m 뒤의 속력은 얼마일까요?', p: '1 m/s로 움직이던 2 kg 상자예요. 마찰력 4 N은 3 m 내내 작용해요.',
            s: {F: 8, f: 4, h: 1}, b: {F: 8}, show: [], fix: 1, ui: {wait: 1, bk: 0, half: 1}, after: {wait: 0, bk: 4, fr: 1, dots: 1}, then: m => { m.t = 0; }, ask: ['1 m/s', '약 2.6 m/s', '0 m/s'], ok: 0,
            yes: '맞았어요.<br>처음과 같은 1 m/s예요', yp: '8 × 1.5 = 12 J을 넣고 4 × 3 = 12 J을 빼앗겼어요. 가운데에서는 2.6 m/s까지 빨라졌다가 느려졌으니, 합이 0이면 처음과 끝의 속력만 같아요.',
            why: ['', '1.5 m를 지날 때의 속력이에요. 그 뒤로는 마찰력만 일해요.', '마찰력이 가져간 만큼 앞에서 넣어 줬어요. 두 일을 견줘 보세요.'],
          },
          {
            h: '3 m 뒤에 꼭 2 m/s가 되게<br>밀어 보세요', p: '마찰력이 6 N으로 커졌어요. 처음 속력은 1 m/s, 상자는 2 kg이에요.',
            s: {F: 12, f: 6, h: 0}, b: {F: 12, f: 6}, show: [], fix: ['f'], ui: {wait: 1, bk: 0}, btn: '밀어 보기', throw: m => M.timeTo(push(m.s), far(m.s)) / pace(m.s) + .3, after: {bk: 4, fr: 1, dots: 1},
            ok: m => m.s.F === 7, yes: '맞았어요. 7 N이에요', yp: '2 m/s면 4 J이니 3 J만 늘리면 돼요. 3 m 동안 3 J이니 마찰력보다 1 N만 세게 밀어요.',
            no: ({s}) => (far(s) < LEN - 1e-6 ? '3 m를 가기 전에 멈췄어요. 마찰력보다는 세게 밀어야 해요.' : `${trim(book(s).v)} m/s가 됐어요. 에너지가 1 J에서 4 J이 되려면 얼마나 늘어야 하나요?`),
          },
          {
            h: '2 kg과 4 kg을 똑같이 밀면<br>어느 쪽 에너지가 클까요?', p: '멈춰 있던 두 상자를 6 N으로 3 m씩 밀어요. 바닥은 마찰이 없어요.',
            s: {F: 6, f: 0, h: 0}, b: {F: 6, f: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {pair: 1}, after: {pair: 2}, then: m => { m.t = 0; }, ask: ['가벼운 2 kg', '무거운 4 kg', '둘이 똑같다'], ok: 2,
            yes: '맞았어요. 둘 다 18 J이에요', yp: '같은 힘으로 같은 거리를 밀었으니 한 일이 같아요. 다만 무거운 쪽이 느려서 더 오래 걸려요. 실로 이은 두 상자라면 실이 앞뒤 상자에 한 일은 +와 −로 지워져요.',
            why: ['더 빨라지기는 해요. 하지만 운동 에너지에는 질량도 들어가요. 한 일을 견줘 보세요.', '더 오래 밀기는 해요. 하지만 일은 힘과 거리로 정해져요.', ''],
          },
        ],
      },
    ],
    enter(m) { m.mem = {}; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, G = geo2(m), {k, x0, yb, b} = G, X = d => x0 + d * k;
      shop(g, w, h, m, G);
      if (ui.pair) return twins(g, w, h, m, G);
      const p = push(s), xe = far(s), T = M.timeTo(p, xe), r = pace(s), t = ui.wait === 1 ? 0 : ui.wait === 0 ? min(m.t * r, T) : still ? T : min(m.t * r % (T + 1.6 * r), T), x = min(xe, M.posAt(p, t).x), L = M.ledger(p, x), bx = X(x), on = x < p.sF - 1e-6, fin = t >= T - 1e-6;
      /* 거리 자 */
      const y = yb + (small ? 15 : 36);
      for (let i = 0; i <= 3; i++) { pen.line(g, [[X(i), yb + (small ? 2 : 6)], [X(i), yb + (small ? 8 : 18)]], '#7a5230', 2); pen.text(g, i + (i === 3 ? ' m' : ''), X(i), y + (small ? 5 : 2), small ? 13 : 15, {c: '#6d5230', halo: 0}); }
      if (s.h > .5) { pen.line(g, [[X(1.5), yb - (small ? 52 : b * .8 + 16)], [X(1.5), yb]], FT, 2, [5, 5]); pen.chip(g, '여기까지만 밀어요', X(1.5), yb - (small ? 56 : b * .8 + 24), small ? 13 : fs, {c: FT, W: w}); }
      if (ui.dots) for (let u = 0; u <= t + 1e-6; u += .2) pen.dot(g, X(M.posAt(p, u).x), yb + (small ? 4 : 9), small ? 2.4 : 4, SPD);
      const ret = s.F > 0 ? (x < p.sF - 1e-6 || s.h < .5 ? 0 : min(1, (x - p.sF) * 3) * (small ? 40 : 90)) : (small ? 34 : 70);
      palm(g, (ret ? X(min(x, p.sF)) : bx) - b / 2 - ret - 1, yb - b * .5, small ? .4 : .74);
      parcel(g, bx, yb, b, '2 kg', m);
      const q = small ? 3.4 : 7, my = yb - b * .5;
      if (s.F > 0 && on && !fin || (s.F > 0 && ui.wait === 1)) { pen.arrow(g, bx + b / 2, my, bx + b / 2 + s.F * q, my, FT, small ? 4 : 6.5); pen.chip(g, `${num(s.F)} N`, bx + b / 2 + s.F * q + (small ? 5 : 10), my, fs, {al: 'left', c: FT, W: w}); }
      if ((ui.fr || ui.wait === 1) && s.f > 0 && !fin) { pen.arrow(g, bx - b / 2, yb - 3, bx - b / 2 - s.f * q, yb - 3, RUB, small ? 4 : 6.5); pen.chip(g, `${small ? '' : '마찰력 '}${num(s.f)} N`, bx - b / 2 - s.f * q - (small ? 2 : 8), yb - (small ? 2 : 5), fs, {al: 'right', c: RUBT, W: w}); }
      if (ui.up) for (const d of [-1, 1]) { const l = small ? 34 : min(74, b * .4 + 26), ax = bx + d * b * .37; pen.arrow(g, ax, yb - b * .4, ax, yb - b * .4 + (d < 0 ? -l : l), '#5d6b77', small ? 4 : 6); pen.chip(g, d < 0 ? '받치는 힘' : '중력', ax + d * (small ? 8 : 14), yb - b * .4 + (d < 0 ? -l * .92 : l * .86), fs, {al: d < 0 ? 'right' : 'left', c: '#4f5c68', W: w}); }
      if (!ui.up && !(ui.half && ui.wait === 1)) pen.chip(g, `${num(L.v, 1)} m/s`, bx, yb - b * .8 - (small ? 13 : 22), fs, {c: SPD, W: w});
      const B = ui.bk, rows = [['처음에 갖고 있던 에너지', 1], ['미는 힘', B ? L.WF : null, FT], ['마찰력', B > 1 ? L.Wf : null, RUBT], ['중력, 받치는 힘', B > 2 ? 0 : null, '#4f5c68']], W = small ? 206 : 330;
      passbook(g, m, w - W - (small ? 8 : 40), A.y0 + (small ? 0 : 14), W, rows, B > 3 || (!B && t === 0 && ui.wait === 1) ? (B > 3 ? L.K : 1) : null, yb - b * .8 - 44);
    },
  };
  /* 빠를수록 짧아지지만 너무 오래 걸리지는 않게 */
  function pace(s) { return max(.6, M.timeTo(push(s), far(s)) / 3.6); }
  function twins(g, w, h, m, G) {
    const {A, small, fs, ui} = m, {k, x0, yb} = G, go = ui.pair === 2;
    for (const [i, kg] of [[0, 2], [1, 4]]) {
      const p = {m: kg, v0: 0, F: 6, f: 0, sF: 3}, a = 6 / kg, T = sqrt(2 * 3 / a), t = !go ? 0 : still ? T : min(m.t * .8, T), x = min(3, a * t * t / 2), y = i ? yb : yb - (small ? 92 : 186), b = G.b * (i ? 1 : .8), X = x0 + x * k;
      if (!i) { pen.box(g, A.x0 + (small ? 0 : 20), y, w, small ? 6 : 12, 0, '#c08f5a'); }
      palm(g, X - b / 2 - 1, y - b * .5, small ? .4 : .7);
      parcel(g, X, y, b, `${kg} kg`, m);
      if (t < T) { pen.arrow(g, X + b / 2, y - b * .42, X + b / 2 + (small ? 26 : 54), y - b * .42, FT, small ? 4 : 6.5); pen.chip(g, '6 N', X + b / 2 + (small ? 31 : 64), y - b * .42, fs, {al: 'left', c: FT, W: w}); }
      else pen.chip(g, `18 J, ${num(a * T, 1)} m/s, ${num(T, 1)}초`, X, y - b * .8 - (small ? 13 : 22), fs, {c: KE, W: w});
    }
    for (let i = 0; i <= 3; i++) { pen.line(g, [[x0 + i * k, yb + (small ? 2 : 6)], [x0 + i * k, yb + (small ? 8 : 18)]], '#7a5230', 2); pen.text(g, i + (i === 3 ? ' m' : ''), x0 + i * k, yb + (small ? 20 : 38), small ? 13 : 15, {c: '#6d5230', halo: 0}); }
  }

  /* ── 3. 물 미끄럼틀: 가파른 것은 4 m, 완만한 것은 길이를 바꾼다 ── */
  const KID = 25, LA = 4, RA = s => M.ramp(KID, s.h, LA), RB = s => M.ramp(KID, s.h, s.L), CA = '#d9583f', CB = '#1f8f86';
  /* 구불구불한 길: 점마다 거리 · 속력 · 시각 */
  const wavy = (() => { const memo = {}; return H => { const key = H.toFixed(2); if (memo[key]) return memo[key]; const N = 240, D = 7.3, o = [{x: 0, y: H, v: 0, t: 0}]; for (let i = 1; i <= N; i++) { const u = i / N, x = D * u, y = (1 - u) * (H - .5 * sin(u * 5 * PI)), v = sqrt(max(0, 2 * M.G * (H - y))), p = o[i - 1]; o.push({x, y, v, t: p.t + hypot(x - p.x, y - p.y) / max(.05, (v + p.v) / 2)}); } return (memo[key] = o); }; })();
  const geo3 = m => {
    const {w, h, A, small, s, ui} = m, W = w - A.x0, L = ui.curve ? 8 : s.L, z = (W - (small ? 16 : 44)) / (LA + L + 2.3), foot = ui.area ? (small ? 58 : 124) : small ? 30 : 62;
    return {z, xt: A.x0 + (small ? 8 : 14) + (LA + 1.15) * z, yg: h - foot, foot};
  };
  const park = (g, w, h, m, G) => {
    const {A, small} = m, {yg, xt, z} = G, H = m.s.h;
    pen.fade(g, 0, 0, w, yg, '#bfe3f7', '#eef9fd');
    for (const [a, b, r] of [[.2, .2, 1], [.72, .12, 1.3], [.9, .3, .8]]) { const x = A.x0 + (w - A.x0) * a, y = A.y0 + yg * b * .7, q = (small ? 9 : 20) * r; for (const [dx, dy, k] of [[-1.3, .2, .8], [0, 0, 1.1], [1.3, .25, .75]]) pen.dot(g, x + dx * q, y + dy * q, q * k, 'rgba(255,255,255,.85)'); }
    for (let i = 0; i < 6; i++) {
      const x = A.x0 + (w - A.x0) * (i + .5) / 6 + (i % 2 ? 10 : -14), q = small ? 26 : 62;
      pen.line(g, [[x, yg], [x + q * .1, yg - q]], '#b08a5c', small ? 2.4 : 5);
      for (let j = 0; j < 5; j++) { const a = -PI * (.05 + j * .225); pen.area(g, [[x + q * .1, yg - q], [x + q * .1 + cos(a) * q * .36, yg - q + sin(a) * q * .3 - 2], [x + q * .1 + cos(a) * q * .56, yg - q + sin(a) * q * .22 + q * .1]], j % 2 ? '#79b98a' : '#8cc79a'); }
    }
    pen.box(g, 0, yg, w, small ? 5 : 10, 0, '#e7d7b2');
    g.fillStyle = '#fff'; g.fillRect(0, yg + (small ? 5 : 10), w, h);
    veil(g, m, h, '249,253,254');
    /* 탑과 계단 */
    const yt = yg - H * z, t = .55 * z;
    for (const q of [-t, t]) pen.line(g, [[xt + q, yt], [xt + q, yg]], '#8a98a5', small ? 2.6 : 5);
    for (let i = 1; i * .42 < H; i++) pen.line(g, [[xt - t, yg - i * .42 * z], [xt + t, yg - i * .42 * z]], '#aeb9c3', small ? 1.6 : 3);
    pen.box(g, xt - t * 1.25, yt - (small ? 2 : 3), t * 2.5, small ? 4 : 8, 2, '#6f7f8d');
    pen.line(g, [[xt, yt], [xt, yt - 1.75 * z]], '#8a98a5', small ? 2 : 3.6);
    pen.area(g, [[xt - 1.1 * z, yt - 1.45 * z], [xt, yt - 2 * z], [xt + 1.1 * z, yt - 1.45 * z]], '#f0b84a');
    pen.area(g, [[xt - .35 * z, yt - 1.45 * z], [xt, yt - 2 * z], [xt + .35 * z, yt - 1.45 * z]], '#fff');
  };
  const chute = (g, p, c, W) => { pen.line(g, p.map(q => [q[0], q[1] + W * .32]), 'rgba(30,60,80,.16)', W); pen.line(g, p, c, W); pen.line(g, p.map(q => [q[0], q[1] - W * .18]), 'rgba(255,255,255,.55)', W * .3); };
  const pool = (g, x, y, W, d, t, small) => {
    pen.box(g, d < 0 ? x - W : x, y - (small ? 1 : 2), W, small ? 7 : 15, 4, '#5cb8e0');
    pen.line(g, Array.from({length: 13}, (_, i) => [(d < 0 ? x - W : x) + W * i / 12, y - (small ? 1 : 2) + sin(i * 1.4 + t * 4) * (small ? 1 : 1.8)]), '#d9f1fb', small ? 1.4 : 2.4);
  };
  const kid = (g, x, y, z, a, d, c, ring) => at(g, x, y, z, 0, () => {
    g.rotate(a); g.scale(d, 1);
    oval(g, 0, -.17, .46, .2, ring);
    oval(g, 0, -.21, .27, .09, 'rgba(255,255,255,.55)');
    pen.line(g, [[-.04, -.26], [.42, -.3]], '#efc4a0', .13);
    pen.line(g, [[-.06, -.26], [-.1, -.62]], c, .26);
    pen.line(g, [[-.08, -.62], [.12, -.86], [.02, -1.06]], '#efc4a0', .085);
    pen.dot(g, -.11, -.88, .17, '#efc4a0');
    g.beginPath(); g.arc(-.12, -.92, .18, PI * .92, PI * 2.02); g.closePath(); g.fillStyle = c; g.fill();
    pen.dot(g, -.01, -.87, .022, '#26313b');
  });
  const slides = {
    k: '미끄럼틀', nick: '높이가 같은 두 미끄럼틀', s: {L: 8, h: 3.2}, b: {L: 8, h: 3.2}, act: 'L', fork: 'F', cols: '1.05fr 1.3fr 1fr .95fr',
    n: {
      L: {i: 1, at: [0, 0], n: '완만한 쪽의 길이', u: 'm', min: 4, max: 12, step: 1, x0: 4, c: CB},
      h: {i: 1, at: [0, 1], n: '탑의 높이', u: 'm', d: 1, min: .8, max: 3.2, step: .1, c: '#8a6b45'},
      F: {at: [1, .5], n: '비탈 쪽으로 끄는 힘', u: 'N', fmt: v => trim(v), c: C.orange, t: C.orangeT, f: s => RB(s).Fnet, e: s => `무게 250 N × ${tint('#8a6b45', num(s.h, 1))} ÷ ${tint(CB, num(s.L))}`, lo: () => 0},
      W: {at: [2, 0], n: '중력이 한 일', u: 'J', c: KE, f: s => RB(s).W, e: s => `${tint(C.orangeT, trim(RB(s).Fnet) + ' N')} × ${tint(CB, num(s.L) + ' m')}`, plain: 1},
      t: {at: [2, 1], n: '내려오는 시간', u: '초', d: 1, c: GREY, t: '#4f5c68', f: s => RB(s).t, e: s => `${tint(CB, num(s.L) + ' m')} ÷ 평균 ${trim(RB(s).v / 2)} m/s`, plain: 1},
      v: {at: [3, .5], n: '바닥에서의 속력', u: 'm/s', d: 1, c: SPD, f: s => RB(s).v, fmt: v => trim(v), e: s => `½ × 25 × v² = ${tint(KE, num(RB(s).W))}`, plain: 1},
    },
    l: [['L', 'F', '길수록 약해요'], ['h', 'F'], ['F', 'W', '길이를 곱해요'], ['F', 't'], ['W', 'v']],
    steps: [
      {
        k: '예상', h: '높이가 같은 두 미끄럼틀이에요.<br>바닥에서 누가 더 빠를까요?', p: '왼쪽은 4 m로 가파르고 오른쪽은 8 m로 완만해요. 25 kg인 두 아이가 함께 출발해요. 물이 흘러 마찰은 거의 없어요.',
        s: {L: 8, h: 3.2}, show: [], fix: 1, ui: {wait: 1}, ask: ['가파른 쪽', '완만한 쪽', '둘이 똑같다'], ok: 2,
        a: {h: '바닥에서는 둘 다 8 m/s예요', show: ['v'], ui: {v: 1}, p: ['먼저 도착하기는 했어요. 하지만 바닥에 닿는 순간의 속력은 똑같아요.', '더 오래 미끄러졌지만, 바닥에 닿는 순간의 속력은 똑같아요.', '맞아요. 먼저 도착하는 것은 가파른 쪽이지만 바닥에서의 속력은 똑같아요.']},
        go: '왜 똑같을까요?',
      },
      {
        k: '힘', h: '길이가 2배면<br>끄는 힘은 절반이에요', p: '완만할수록 무게 가운데 미끄럼틀 쪽으로 끄는 몫이 작아요. 4 m에서는 200 N, 8 m에서는 100 N이에요. 그래서 천천히 빨라져요.',
        s: {L: 8, h: 3.2}, show: ['F'], lit: ['L', 'h', 'F'], ui: {F: 1},
      },
      {
        k: '일', h: '약한 힘으로 긴 길을 끌어서<br>일은 똑같이 800 J이에요', p: '200 N × 4 m와 100 N × 8 m는 넓이가 같아요. 받은 일이 같으니 운동 에너지도 같고, 속력도 같아요. 일은 <b>무게 × 높이</b>로 정해져요.',
        s: {L: 8, h: 3.2}, show: ['F', 'W', 'v'], lit: ['F', 'W', 'v'], ui: {F: 1, area: 1, v: 1},
      },
      {
        k: '시간', h: '속력은 같아도<br>도착하는 데는 2배 걸려요', p: '둘 다 0에서 8 m/s까지 고르게 빨라지니 평균은 4 m/s예요. 길이가 2배면 시간도 2배예요. 힘과 가속도는 길이에 반비례해요.',
        s: {L: 8, h: 3.2}, lit: ['L', 'F', 't'], ui: {v: 1, tm: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, b}) => (abs(s.h - b.h) > .01 ? `높이가 ${num(s.h, 1)} m면<br>둘 다 ${trim(RB(s).v)} m/s예요` : s.L === 4 ? '두 미끄럼틀이 똑같아요' : `길이가 ${num(s.L)} m여도<br>바닥에서는 ${trim(RB(s).v)} m/s예요`), p: '길이와 높이를 바꿔 보세요. 길이는 걸리는 시간만 바꾸고, 높이가 속력을 정해요. <b>mgh = ½mv²</b>', ui: {F: 1, area: 1, v: 1, tm: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '길이가 3배인 미끄럼틀에서<br>가속도는 몇 배일까요?', p: '높이는 1.8 m로 같고 길이는 4 m와 12 m예요. 마찰은 없어요.',
            s: {L: 12, h: 1.8}, b: {L: 12, h: 1.8}, show: [], fix: 1, ui: {wait: 1}, after: {wait: 0, F: 1, area: 1, v: 1, tm: 1}, then: m => { m.t = 0; }, ask: ['3배', '같다', '1/3배'], ok: 2,
            yes: '맞았어요. 1/3배예요', yp: '힘 × 길이가 450 J로 같으니 힘과 가속도는 1/3이에요. 바닥에서의 속력은 6 m/s로 같고, 걸리는 시간은 3배예요.',
            why: ['길수록 완만해요. 완만한 곳에서 더 세게 끌릴까요?', '같은 것은 바닥에서의 속력이에요. 거기까지 가는 길이가 달라요.', ''],
          },
          {
            h: '구불구불한 미끄럼틀로 가면<br>바닥에서의 속력은 어떨까요?', p: '두 미끄럼틀의 높이는 3.2 m로 같고, 이번에도 마찰은 없어요.',
            s: {L: 8, h: 3.2}, show: [], lit: [], fix: 1, keep: 1, ui: {wait: 1, curve: 1}, after: {wait: 0, v: 1}, then: m => { m.t = 0; }, ask: ['더 느리다', '똑같다', '더 빠르다'], ok: 1,
            yes: '맞았어요. 똑같이 8 m/s예요', yp: '굽은 길에서도 받치는 힘은 늘 가는 방향과 수직이라 방향만 바꿔요. 일하는 것은 중력뿐이고, 중력이 한 일은 높이로 정해져요.',
            why: ['굽은 곳에서 에너지를 빼앗는 힘이 있나요? 받치는 힘의 방향을 떠올려 보세요.', '', '더 내려간 만큼 다시 올라와요. 바닥까지 내려간 높이는 같아요.'],
          },
          {
            h: '바닥에서 6 m/s가 되도록<br>탑의 높이를 맞춰 보세요', p: '25 kg인 아이가 6 m/s이면 운동 에너지는 450 J이에요. 무게는 250 N이에요.',
            s: {L: 8, h: 3}, b: {L: 8, h: 3}, act: 'h', show: [], fix: ['L'], ui: {wait: 1, k: 1}, btn: '출발', throw: m => RB(m.s).t / .85 + .3, after: {v: 1, k: 0, area: 1, F: 1},
            ok: m => abs(m.s.h - 1.8) < .05, yes: '맞았어요. 1.8 m예요', yp: '250 N × 1.8 m = 450 J이에요. 길이가 4 m든 8 m든 상관없어요.',
            no: ({s}) => `바닥에서 ${num(RB(s).v, 1)} m/s였어요. ${s.h > 1.8 ? '탑을 낮춰 보세요.' : '탑을 높여 보세요.'}`,
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo3(m); return [{id: 'h', x: G.xt, y: G.yg - m.s.h * G.z, r: m.small ? 30 : 40}]; },
    pull(m, id, x, y) { const G = geo3(m); m.set({h: clamp(round((G.yg - y) / G.z * 10) / 10, .8, 3.2)}, 'h'); },
    enter(m) { m.mem = {}; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, G = geo3(m), {z, xt, yg} = G, a = RA(s), b = RB(s), H = s.h, W = ui.curve ? wavy(H) : null, TB = W ? W.at(-1).t : b.t, TM = max(a.t, TB), r = .85;
      park(g, w, h, m, G);
      const u = ui.wait === 1 || m.hold ? 0 : ui.wait === 0 ? m.t * r : still ? 99 : m.t * r % (TM + 1.7);
      const dA = sqrt(max(0, LA * LA - H * H)), dB = W ? 7.3 : sqrt(max(0, s.L * s.L - H * H)), t0 = .55 * z;
      const xa = xt - t0 * 0 - dA * z, xb = xt + dB * z, wa = small ? 6 : 13;
      pool(g, xa, yg, 1.1 * z, -1, m.t, small);
      pool(g, xb, yg, 1.05 * z, 1, m.t, small);
      for (const [q, d] of [[.5, -1], [.5, 1]]) if (!W || d < 0) pen.line(g, [[xt + d * q * (d < 0 ? dA : dB) * z, yg - H * (1 - q) * z], [xt + d * q * (d < 0 ? dA : dB) * z, yg]], '#a9b5bf', small ? 2 : 4);
      chute(g, [[xt, yg - H * z], [xa, yg]], CA, wa);
      chute(g, W ? W.map(q => [xt + q.x * z, yg - q.y * z]) : [[xt, yg - H * z], [xb, yg]], CB, wa);
      const ga = clamp(u / a.t, 0, 1) ** 2, gb = clamp(u / b.t, 0, 1) ** 2, kz = z * .92;
      let bx = xt + dB * z * gb, by = yg - H * (1 - gb) * z, ba = atan2(H, dB), done = u >= TB;
      if (W) { let i = W.findIndex(q => q.t >= u); if (i < 0) i = W.length - 1; const q = W[i], p = W[max(0, i - 1)]; bx = xt + q.x * z; by = yg - q.y * z; ba = atan2(p.y - q.y, q.x - p.x || 1e-3); }
      if (u <= 0) ba = 0;
      const off = u <= 0 ? .3 * z : 0, splash = (x, k) => { if (k < 0 || k > .9) return; for (let i = 0; i < 9; i++) { const q = (i - 4) * .28, l = z * 1.1 * (1 - abs(i - 4) * .12); pen.dot(g, x + q * z * k * 2, yg - l * 4 * k * (.9 - k), (small ? 1.8 : 3.4), '#9ad6ef'); } };
      const inA = u >= a.t, inB = u >= TB;
      splash(xa - .4 * z, u - a.t); splash(xb + .4 * z, u - TB);
      kid(g, inA ? xa - .5 * z : xt - dA * z * ga - off, inA ? yg + .1 * z : yg - H * (1 - ga) * z - wa * .3, kz, u <= 0 || inA ? 0 : -atan2(H, dA), -1, '#c8412d', '#f3a08f');
      kid(g, inB ? xb + .5 * z : bx + off, inB ? yg + .1 * z : by - wa * .3, kz, inB ? 0 : ba, 1, '#17766f', '#8fd4cd');
      /* 끄는 힘 */
      const fa = (x, y, ang, d, F, c, on, side) => { const l = F * (small ? .16 : .36), e = [x + d * cos(ang) * l, y + sin(ang) * l]; if (!on) return; pen.arrow(g, x, y, ...e, C.orange, small ? 4 : 6.5); pen.chip(g, `${trim(F)} N`, x + d * (small ? 12 : 22), y - (small ? 15 : 28), fs, {al: side, c: C.orangeT, W: w}); };
      if (ui.F && !W) {
        const pa = min(ga, .86), pb = min(gb, .9), up = .5 * z;
        fa(xt - dA * z * pa - (u <= 0 ? off : 0) - up * H / LA, yg - H * (1 - pa) * z - up * dA / LA, atan2(H, dA), -1, a.Fnet, CA, !inA, 'right');
        fa(xt + dB * z * pb + (u <= 0 ? off : 0) + up * H / s.L, yg - H * (1 - pb) * z - up * dB / s.L, atan2(H, dB), 1, b.Fnet, CB, !inB, 'left');
      }
      /* 이름표 */
      if ((!ui.F || W) && !inA) pen.chip(g, `${LA} m`, xt - dA * z * .62 - (small ? 8 : 16), yg - H * .38 * z - (small ? 18 : 30), fs, {al: 'right', c: '#b0402a', W: w});
      if (!ui.F && !W && !(inB && ui.v)) pen.chip(g, `${num(s.L)} m`, xt + dB * z * .5 + (small ? 6 : 12), yg - H * .5 * z - (small ? 20 : 34), fs, {al: 'left', c: '#17766f', W: w});
      const hx = xt + (small ? 2 : 2);
      pen.chip(g, `높이 ${num(H, 1)} m`, hx, yg - H * z * (small ? .26 : .3), small ? 13 : fs, {c: '#6d5230', W: w});
      if (ui.v) {
        const v = q => num(q, 1).replace('.0', '');
        if (inA) pen.chip(g, `${v(a.v)} m/s${ui.tm ? `, ${num(a.t, 1)}초` : ''}`, max(A.x0 + (small ? 6 : 10), xa - 1.0 * z), yg - 1.5 * z - (small ? 8 : 4), fs, {al: 'left', c: SPD, W: w});
        if (inB) pen.chip(g, `${v(b.v)} m/s${ui.tm ? `, ${num(TB, 1)}초` : ''}`, min(w - 6, xb + 1.05 * z), yg - 1.5 * z - (small ? 8 : 4), fs, {al: 'right', c: SPD, W: w});
      }
      /* 힘 × 길이 */
      if (ui.area && !W) {
        const y0 = h - (small ? 5 : 14), kf = (G.foot - (small ? 24 : 42)) / 200;
        for (const [d, L, F, c, k, t] of [[-1, LA, a.Fnet, '#f3b3a6', sqrt(ga), CA], [1, s.L, b.Fnet, '#a6dcd6', sqrt(gb), CB]]) {
          const f = d < 0 ? ga : gb, X0 = xt + d * (small ? 2 : 4), L1 = L * z * f, H1 = F * kf;
          g.strokeStyle = t; g.lineWidth = 1.4; g.setLineDash([4, 4]); g.strokeRect(d < 0 ? X0 - L * z : X0, y0 - H1, L * z, H1); g.setLineDash([]);
          pen.box(g, d < 0 ? X0 - L1 : X0, y0 - H1, L1, H1, 0, c);
          if (f > .98) { const T = `${num(F, F % 1 ? 1 : 0)} N × ${num(L)} m = ${num(F * L)} J`, full = pen.wide(g, T, fs) < L * z - 8, q = full ? T : `${num(F * L)} J`; pen.text(g, q, X0 + d * L * z / 2, H1 > fs * 1.3 ? y0 - H1 / 2 : y0 - H1 - fs * .7, fs, {c: d < 0 ? '#8f2f1d' : '#0f5f59', w: 600, halo: H1 > fs * 1.3 ? 0 : 4}); }
        }
      }
      if (ui.k) pen.knob(g, xt, yg - H * z, '#8a6b45', 'y', m.hot === 'h' || m.hold === 'h', small ? 10 : 13);
    },
  };

  Flow.add('A2-02', {parts: [brake, account, slides]});
})();
