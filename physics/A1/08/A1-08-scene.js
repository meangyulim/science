/* A1-08 포물선 운동: 수평으로 던진 공, 비스듬히 던진 공. 계산은 A1-08-model.js (g = 10 m/s²) */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, rt, clamp, still} = Flow, M = window.A1_08;
  const {min, max, abs, round, PI, hypot} = Math;
  const GREY = '#76838f', VERT = C.orange, SIDE = C.blue, ALL = C.plum;
  const be = t => t + (/반$|0$/.test(t) ? '이에요' : '예요');

  /* 두 장면이 같이 쓰는 그림 */
  const sky = (g, w, h, yb) => {
    pen.fade(g, 0, 0, w, h, '#c5e0f7', '#eff8fe');
    g.fillStyle = '#d3e8f4';
    g.beginPath();
    g.moveTo(0, yb);
    g.bezierCurveTo(w * .2, yb - h * .13, w * .34, yb - h * .02, w * .5, yb - h * .05);
    g.bezierCurveTo(w * .66, yb - h * .09, w * .8, yb - h * .17, w, yb - h * .07);
    g.lineTo(w, yb);
    g.fill();
  };
  const curve = (at, T, n = 50) => Array.from({length: n + 1}, (_, i) => at(T * i / n));

  /* ── 1. 수평으로 던진 공 ── */
  const T1 = s => M.fallTime(s.h), R1 = s => M.rangeH(s.h, s.v), VM = 25;
  const geo1 = m => {
    const {w, h, A, small} = m, r = small ? 8 : 11, gb = small ? 56 : 66, x0 = small ? 64 : max(120, w * .1), yb = h - gb;
    const k = min((h - A.y0 - gb - r * 2 - (small ? 22 : 34)) / 20, (w - x0 - r - (small ? 26 : 120)) / VM / 2);
    return {x0, r, k, yb, X: x => x0 + r + 3 + x * k, Y: y => yb - r - y * k, a: small ? 2.6 : 4.8, hx: x0 * (small ? .36 : .42), kn: small ? 17 : 22};
  };
  const cliff = (g, G, m) => {
    const {x0, yb, r, Y} = G, {small, w, h, s} = m, top = Y(s.h) + r, d = small ? 9 : 16;
    g.fillStyle = '#f2dfb8';
    g.fillRect(0, yb, w, h - yb);
    g.fillStyle = '#e2c892';
    g.fillRect(0, yb, w, 3);
    g.fillStyle = '#cdab80';
    g.fillRect(0, top, x0, yb + 4 - top);
    g.save();
    g.beginPath();
    g.rect(0, top, x0, yb + 4 - top);
    g.clip();
    g.lineWidth = 2;
    g.strokeStyle = 'rgba(122,84,44,.2)';
    for (let q = 0; q < 9; q++) {
      const y = yb - (small ? 13 : 34) * (q + .4);
      g.beginPath();
      g.moveTo(-4, y + 3);
      g.quadraticCurveTo(x0 * .45, y - 7, x0, y + 4);
      g.stroke();
    }
    pen.area(g, [[x0 - d, top], [x0, top], [x0, yb + 4], [x0 - d * 1.5, yb + 4]], 'rgba(122,80,36,.26)');
    g.restore();
    g.fillStyle = 'rgba(120,90,40,.16)';
    g.beginPath();
    g.ellipse(x0 + (small ? 8 : 16), yb + 5, small ? 16 : 34, small ? 3 : 5, 0, 0, 7);
    g.fill();
    pen.box(g, -10, top - 1, x0 + 13, small ? 8 : 12, 5, '#8fbc6d');
    pen.box(g, -10, top - 1, x0 + 13, small ? 3 : 4, 3, '#a9d187');
    return top;
  };
  const flat = {
    k: '수평으로', nick: '수평으로 던진 공', say: 'r',
    s: {v: 20, h: 20, flag: 20}, b: {v: 10, h: 20}, act: 'v', cols: '1.1fr 1fr 1.25fr',
    n: {
      v: {i: 1, at: [0, 0], n: '던지는 속력', u: 'm/s', min: 5, max: VM, step: 1, c: SIDE},
      h: {i: 1, at: [0, 1], n: '절벽 높이', u: 'm', min: 5, max: 20, step: 1, c: VERT, t: C.orangeT},
      t: {at: [1, 1], n: '떨어지는 시간', u: '초', d: 1, c: VERT, t: C.orangeT, f: T1, e: s => rt(`2 × ${tint(C.orangeT, num(s.h) + ' m')} ÷ 10`)},
      R: {at: [2, .5], n: '날아간 거리', u: 'm', c: ALL, f: R1, e: s => `${tint(SIDE, num(s.v) + ' m/s')} × ${tint(C.orangeT, num(T1(s), 1) + '초')}`},
    },
    l: [['v', 'R', '1초마다 이만큼 옆으로 가요'], ['h', 't', '중력이 당겨요'], ['t', 'R', '그동안만 날아가요']],
    claim(m) {
      const {s, b} = m, a = s.v / b.v, q = T1(s) / T1(b), z = a * q, one = k => abs(k - 1) < .005;
      if (one(a) && one(q)) return '속력이나 높이를<br>바꿔 보세요';
      if (one(q)) return `속력이 ${times(a)}면 거리도 ${times(a)},<br>시간은 그대로예요`;
      if (one(a)) return `높이가 ${times(s.h / b.h)}면<br>시간도 거리도 ${be(times(q))}`;
      return `시간은 ${times(q)},<br>거리는 ${one(z) ? '그대로예요' : times(z) + '가 됐어요'}`;
    },
    steps: [
      {
        k: '예상', h: '공을 2배 빠르게 던지면,<br>바닥에 더 늦게 닿을까요?', p: '던지는 높이는 똑같아요. 먼저 골라 보세요.',
        s: {v: 20, h: 20}, show: [], ui: {wait: 1, ghost: 1},
        ask: ['더 늦게 닿는다', '동시에 닿는다', '더 빨리 닿는다'], ok: 1,
        a: {
          h: '동시에 닿아요.<br>둘 다 2.0초 걸렸어요',
          p: ['멀리 가니까 오래 걸릴 것 같지요. 그런데 날아가는 내내 두 공의 높이가 같아요. 점선을 보세요.', '맞아요. 날아가는 내내 두 공의 높이가 같아요. 점선을 보세요.', '빠르니까 먼저 닿을 것 같지요. 그런데 날아가는 내내 두 공의 높이가 같아요. 점선을 보세요.'],
          show: ['t'], ui: {ghost: 1, level: 1},
        },
        go: '왜 그럴까요?',
      },
      {
        k: '세로', h: '세로로는<br>모두 똑같이 떨어져요', p: '아래로 당기는 것은 중력뿐이에요. 가만히 놓은 공도, 빠르게 던진 공도 처음 1초에 5 m, 다음 1초에 15 m 떨어져요.',
        s: {v: 20, h: 20}, show: ['t'], lit: ['h', 't'], act: 'h', ui: {ghost: 1, drop: 1, level: 1, fall: 1, comp: 'y'},
      },
      {
        k: '가로', h: '가로로는<br>1초마다 같은 거리를 가요', p: '손을 떠난 공을 옆으로 미는 힘은 없어요. 그래서 던진 빠르기 그대로 1초마다 20 m씩 가요.',
        s: {v: 20, h: 20}, show: ['t'], lit: ['v', 'R'], ui: {side: 1, comp: 'x'},
      },
      {
        k: '합치기', h: m => `1초에 ${num(m.s.v)} m씩 ${num(T1(m.s), 1)}초 동안,<br>그래서 ${num(R1(m.s))} m`,
        p: '빠르기는 얼마나 멀리 갈지를, 높이는 얼마나 오래 날지를 정해요. 두 움직임은 서로 건드리지 않아요.',
        s: {v: 20, h: 20}, ui: {ghost: 1, side: 1, comp: 'xy', dist: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => flat.claim(m), p: `회색은 처음 값이에요. 아래 막대나 장면 속 손잡이를 끌어 보세요. <b>R = v₀ × ${rt('2h/g')}</b>`,
        ui: {ghost: 1, drop: 1, comp: 'xy', k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '5 m 높이에서 25 m/s로 던지면<br>어디에 떨어질까요?', p: '깃발을 떨어질 자리로 끌어다 놓고 공을 던져 보세요.',
            s: {v: 25, h: 5, flag: 42}, b: {v: 25, h: 5}, ui: {wait: 1, flag: 1}, show: [], fix: 1, btn: '던지기', throw: m => T1(m.s) / .85 + .15,
            ok: m => abs(m.s.flag - R1(m.s)) < 2.1, yes: '맞았어요. 1초에 25 m씩 1.0초 동안 가서 25 m예요', yp: `5 m를 떨어지는 데 1.0초가 걸려요. ${rt('2 × 5 ÷ 10')} = 1.0`,
            no: m => (m.s.flag > R1(m.s) ? '깃발보다 앞에 떨어졌어요. 5 m 떨어지는 데 몇 초 걸리는지 먼저 구해 보세요.' : '깃발보다 멀리 갔어요. 5 m 떨어지는 데 걸리는 시간에 1초에 가는 거리를 곱해 보세요.'),
          },
          {
            h: '바닥에 닿는 순간의<br>속력은 얼마일까요?', p: '20 m 높이에서 10 m/s로 던졌어요. 가로 화살표와 세로 화살표를 합쳐 보세요. (g = 10 m/s²)',
            s: {v: 10, h: 20}, b: {v: 10, h: 20}, ui: {end: 1, comp: 'xy'}, fix: 1, after: {sum: 1},
            ask: ['10 m/s', '20 m/s', '약 22 m/s', '30 m/s'], ok: 2, yes: `맞았어요. ${rt('10² + 20²')},<br>약 22 m/s예요`,
            yp: '가로 10 m/s는 그대로이고, 세로는 2초 동안 1초에 10 m/s씩 빨라져 20 m/s가 돼요.',
            why: ['가로 속력만 센 값이에요. 떨어지는 2초 동안 세로로도 빨라졌어요.', '세로 속력만 센 값이에요. 가로 10 m/s도 그대로 남아 있어요.', '', '방향이 서로 수직이라 그냥 더하면 안 돼요. 직각삼각형의 빗변을 구해 보세요.'],
          },
          {
            h: '바닥에 닿을 때의 속도를 뒤로 늘리면<br>던진 높이의 어디를 지날까요?', p: '20 m 높이에서 20 m/s로 던져 40 m를 날아갔어요. 점선이 어디로 이어질지 골라 보세요.',
            s: {v: 20, h: 20}, b: {v: 20, h: 20}, ui: {back: 1}, fix: 1, after: {back: 2},
            ask: ['던진 자리', '가운데(20 m)', '30 m 되는 곳'], ok: 1, yes: '맞았어요. 언제나 가운데를 지나요',
            yp: '떨어진 높이는 평균 속력으로 간 거리라서, 나중 세로 속력의 절반으로 간 것과 같아요. 그래서 속도의 기울기는 위치의 기울기의 2배예요. <b>tan φ = 2 tan α</b>',
            why: ['던진 자리와 떨어진 자리를 이은 선은 위치의 방향이에요. 속도는 그보다 더 가파르게 내려와요.', '', '세로 20 m, 가로 20 m로 1초에 똑같이 움직이는 순간이에요. 기울기가 1이면 뒤로 20 m를 되짚어 보세요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const G = geo1(m), {s, ui} = m;
      if (ui.flag) return [{id: 'flag', x: G.X(s.flag), y: G.yb - 34, w: 36, h: 54}];
      return ui.k ? [{id: 'v', x: G.X(0) + s.v * G.a + G.kn, y: G.Y(s.h)}, {id: 'h', x: G.hx, y: G.Y(s.h) + G.r}] : [];
    },
    pull(m, id, x, y) {
      const G = geo1(m);
      if (id === 'v') m.set({v: clamp(round((x - G.X(0) - G.kn) / G.a), 5, VM)}, 'v');
      if (id === 'h') m.set({h: clamp(round((G.yb - y) / G.k), 5, 20)}, 'h');
      if (id === 'flag') m.set({flag: clamp(round((x - G.X(0)) / G.k), 0, 50)});
    },
    draw(g, w, h, m) {
      const {s, b, ui, small} = m, G = geo1(m), {x0, X, Y, r, yb} = G, fs = m.fs, y0 = Y(s.h);
      const Tn = T1(s), Tb = T1(b), gh = ui.ghost && (s.v !== b.v || s.h !== b.h), Tm = max(Tn, gh ? Tb : 0);
      const held = m.hold === 'v' || m.hold === 'h', hot = k => m.hot === k || m.hold === k, kr = small ? 11 : 13;
      if (ui.wait || held) m.t = 0;
      const p = ui.end || ui.back || held || (still && !ui.wait) ? 99 : m.t * .85 % (Tm + 1.6);
      const t = ui.wait ? 0 : min(p, Tn), tb = ui.wait ? 0 : min(p, Tb), land = p >= Tn && !ui.wait;
      const at = (S, u) => { const q = M.posH(S.v, u); return [X(q.x), Y(S.h - q.drop)]; };
      sky(g, w, h, yb);
      const top = cliff(g, G, m);
      if (gh && s.h !== b.h) pen.line(g, [[0, Y(b.h) + r], [x0, Y(b.h) + r]], 'rgba(60,75,90,.6)', 2, [7, 6]);
      for (let a = 0; a <= 50; a += small ? 25 : 10) {
        pen.line(g, [[X(a), yb + 3], [X(a), yb + 10]], '#8a734c', 2);
        if (!(ui.flag && X(a) > X(s.flag) - 22 && X(a) < X(s.flag) + (small ? 66 : 86))) pen.text(g, a + (a === 50 ? ' m' : ''), X(a), yb + (small ? 20 : 22), small ? 13 : 14, {c: '#6d5936', halo: 0, w: 500});
      }
      const path = (S, c, W, to, dash) => pen.line(g, curve(u => at(S, u), to), c, W, dash);
      /* 높이를 견주는 점선 */
      if (ui.level && !ui.wait) for (let u = .5; u <= t + 1e-6; u += .5) {
        const y = Y(s.h - M.dropAt(u));
        pen.line(g, [[X(0), y], [X(max(s.v, gh ? b.v : 0) * u), y]], 'rgba(200,90,10,.7)', 2, [3, 5]);
      }
      if (ui.side && !ui.wait) for (let u = 1; u <= Tn + 1e-6; u++) {
        const [x, y] = at(s, u);
        pen.line(g, [[x, y], [x, yb - 8]], t >= u - 1e-6 ? 'rgba(35,96,196,.75)' : 'rgba(35,96,196,.22)', 2, [3, 5]);
      }
      if (!ui.wait) {
        if (gh) path(b, 'rgba(80,96,112,.55)', 2.4, Tb, [7, 6]);
        path(s, 'rgba(35,96,196,.24)', 4.5, Tn);
        path(s, SIDE, 4.5, t);
      }
      /* 0.5초마다 찍은 공 */
      if (!ui.wait && (ui.level || ui.side)) for (let u = .5; u < t - 1e-6; u += .5) {
        const [x, y] = at(s, u);
        if (ui.level) {
          if (ui.drop) pen.ball(g, X(0), y, r * .82, VERT, .42);
          if (gh) pen.ball(g, ...at(b, u), r * .82, GREY, .42);
        }
        pen.ball(g, x, y, r * .82, SIDE, .42);
      }
      /* 1초마다 떨어진 거리 */
      if (ui.fall) for (let u = 0; u + 1 <= Tn + 1e-6; u++) {
        const a = Y(s.h - M.dropAt(u)), z = Y(s.h - M.dropAt(u + 1)), x = x0 - (small ? 14 : 30), on = t >= u + 1 - 1e-6;
        pen.span(g, x, a + 2, x, z - 2, on ? '#8a3a00' : 'rgba(138,58,0,.3)', 2.8, 5);
        pen.chip(g, `${num(M.dropAt(u + 1) - M.dropAt(u))} m`, x - 8, (a + z) / 2, fs - (small ? 0 : 1), {al: 'right', c: C.orangeT, W: w});
      }
      /* 가로로 간 거리 */
      if (ui.side && !ui.wait) for (let u = 0; u + 1 <= Tn + 1e-6; u++) {
        const on = t >= u + 1 - 1e-6;
        pen.span(g, X(s.v * u) + 3, yb - 9, X(s.v * (u + 1)) - 3, yb - 9, on ? SIDE : 'rgba(35,96,196,.32)', 2.8, 6);
        if (on) pen.chip(g, `1초에 ${num(s.v)} m`, X(s.v * (u + .5)), yb - (small ? 26 : 32), fs, {c: SIDE});
      }
      if (ui.dist || (ui.k && !ui.wait) || ui.end || ui.back) {
        const x = X(R1(s)), n = X(s.v * t), y = yb + (small ? 42 : 48);
        pen.line(g, [[X(0), y], [x, y]], 'rgba(160,58,148,.25)', 5);
        pen.line(g, [[X(0), y], [n, y]], ALL, 5);
        if (land) pen.chip(g, `${num(R1(s))} m`, (X(0) + x) / 2, y - 1, fs + 1, {c: ALL, W: w});
      }
      /* 절벽 높이 */
      if (!ui.fall) {
        pen.line(g, [[G.hx, top + (small ? 8 : 14)], [G.hx, yb + 2]], 'rgba(255,255,255,.8)', 3);
        pen.chip(g, num(s.h) + ' m', G.hx, (top + yb) / 2 + 4, fs, {c: C.orangeT, W: w});
      }
      /* 처음 속도 화살표 */
      if (!ui.end && !ui.back && (ui.wait || ui.k || t < .12)) {
        const x = X(0), x1 = x + s.v * G.a, aw = small ? 4 : 6;
        if (ui.wait && gh) {
          const y = y0 - (small ? 24 : 36);
          pen.arrow(g, x, y, x + b.v * G.a, y, GREY, aw);
          pen.ball(g, x, y, r, GREY);
          pen.text(g, `${num(b.v)} m/s`, x + b.v * G.a + 8, y, fs, {al: 'left', c: '#4f5c68', w: 600});
        }
        pen.arrow(g, x, y0, x1, y0, SIDE, aw);
        if (ui.wait || held) pen.ball(g, x, y0, r, SIDE);
        pen.text(g, `${num(s.v)} m/s`, x1 + (ui.k ? (small ? 33 : 43) : 8), y0 - (ui.k ? 1 : 0), fs, {al: 'left', c: SIDE, w: 600});
        if (ui.k) pen.knob(g, x1 + G.kn, y0, SIDE, 'x', hot('v'), kr);
      }
      /* 공과 속도 성분 */
      if (!ui.wait) {
        const list = [[s, t, SIDE, Tn]];
        if (gh) list.unshift([b, tb, GREY, Tb]);
        if (ui.drop) list.unshift([{v: 0, h: s.h}, t, VERT, Tn]);
        for (const [S, u, c, E] of list) {
          const [x, y] = at(S, u), q = G.a * .9, vel = M.velH(S.v, u);
          if (ui.comp && u > .05 && u < E) {
            if (ui.comp !== 'x') pen.arrow(g, x, y, x, y + vel.vy * q, VERT, small ? 3.5 : 5);
            if (ui.comp !== 'y' && S.v) pen.arrow(g, x, y, x + S.v * q, y, c === GREY ? '#a3aeb7' : SIDE, small ? 3.5 : 5);
          }
          pen.ball(g, x, y, r, c);
          if (!ui.end && !ui.back && !ui.side && !ui.k && (c !== VERT || !small)) {
            const T = `${num(min(u, E), 1)}초`;
            if (u >= E) pen.chip(g, T, x, y - r - (small ? 15 : 20), fs, {c: C.orangeT, W: w});
            else if (c === SIDE) pen.chip(g, T, x + r + 6, y - r - 8, fs, {al: 'left', c: C.orangeT, W: w});
          }
        }
        if (ui.end) {
          const q = small ? 3.2 : 7, ax = X(R1(s)) + (small ? 70 : 150), ay = yb - r - 20 * q - (small ? 4 : 8), xe = ax + 10 * q, ye = ay + 20 * q, aw = small ? 4 : 6;
          pen.line(g, [[xe, ay], [xe, ye], [ax, ye]], 'rgba(60,75,90,.45)', 1.8, [4, 4]);
          pen.arrow(g, ax, ay, xe, ay, SIDE, aw);
          pen.arrow(g, ax, ay, ax, ye, VERT, aw);
          pen.arrow(g, ax, ay, xe, ye, ALL, aw);
          pen.text(g, '가로 10 m/s', ax + 5 * q, ay - (small ? 12 : 18), fs, {c: SIDE, w: 600});
          pen.text(g, '세로 20 m/s', ax - (small ? 8 : 12), (ay + ye) / 2, fs, {al: 'right', c: C.orangeT, w: 600});
          pen.text(g, ui.sum ? '약 22 m/s' : '합치면?', xe - (small ? 0 : 2) + 8, (ay + ye) / 2 + 4, fs + 1, {al: 'left', c: ALL, w: 600});
        }
        /* 속도를 뒤로 늘인 선: 던진 높이의 가운데를 지난다 */
        if (ui.back) {
          const x = X(R1(s)), y = Y(0), z = X(M.backPoint(s.v, Tn)), q = small ? 1.7 : 3, full = ui.back === 2, u = full ? 1 : .32;
          pen.line(g, [[X(0), y0], [X(41), y0]], 'rgba(60,75,90,.45)', 2, [5, 5]);
          pen.line(g, [[x, y], [x + (z - x) * u, y + (y0 - y) * u]], ALL, small ? 2.5 : 3.5, [8, 6]);
          pen.arrow(g, x - 20 * q * .62, y - 20 * q * .62, x, y, ALL, small ? 4 : 6);
          if (full) {
            pen.dot(g, z, y0, small ? 5 : 7, ALL);
            pen.chip(g, '가운데 20 m', z, y0 - (small ? 16 : 22), fs, {c: ALL, W: w});
          }
          pen.ball(g, x, y, r, SIDE);
        }
      }
      if (ui.k) pen.knob(g, G.hx, top, VERT, 'y', hot('h'), kr);
      if (ui.flag) {
        const x = X(s.flag), y = yb + 2, f = small ? 54 : 76;
        pen.line(g, [[x, y], [x, y - f]], C.ink, 4);
        pen.area(g, [[x, y - f], [x + f * .56, y - f * .8], [x, y - f * .6]], ALL);
        pen.knob(g, x, y + (small ? 12 : 18), ALL, 'x', hot('flag'), kr);
        pen.chip(g, `${num(s.flag)} m`, x + (small ? 16 : 22), y + (small ? 12 : 18), fs, {al: 'left', c: ALL, W: w});
      }
    },
  };

  /* ── 2. 비스듬히 던진 공 ── */
  const TH = '#8a6100', V0 = '#46596a';
  const T2 = s => M.flightTime(s.v, s.th), R2 = s => M.range(s.v, s.th), H2 = s => M.maxHeight(s.v, s.th), cp = s => M.comps(s.v, s.th);
  const geo2 = m => {
    const {w, h, A, small} = m, gb = small ? 56 : 66, x0 = small ? 34 : 84, x1 = small ? w - 20 : (A.tx || w) - 26, yb = h - gb;
    const k = min((x1 - x0) / 41, (yb - A.y0 - (small ? 18 : 28)) / 19.6);
    return {x0, yb, k, r: small ? 7 : 11, X: x => x0 + x * k, Y: y => yb - (small ? 7 : 11) - y * k,
      a: m.ui.split ? min((x1 - x0) / (small ? 32 : 30), (yb - A.y0 - (small ? 50 : 70)) / 20) : m.ui.wait && !m.ui.goal ? (small ? 5 : 8) : small ? 2.7 : 5};
  };
  const tip = (m, G = geo2(m)) => { const q = cp(m.s), n = 1 + (m.small ? 17 : 24) / (m.s.v * G.a); return [G.X(0) + q.vx * G.a * n, G.Y(0) - q.vy * G.a * n]; };
  const slant = {
    k: '비스듬히', nick: '비스듬히 던진 공', say: 'r',
    s: {th: 60, v: 20}, b: {th: 30, v: 20}, act: 'th', cols: '1.05fr 1fr .95fr 1.15fr',
    n: {
      th: {i: 1, at: [0, 0], n: '던지는 각', u: '도', min: 10, max: 80, step: 1, x0: 0, c: TH, tag: () => ''},
      v: {i: 1, at: [0, 1], n: '던지는 속력', u: 'm/s', min: 10, max: 20, step: 1, c: V0},
      y: {at: [1, 0], n: '위로 가는 속력', u: 'm/s', d: 1, c: VERT, t: C.orangeT, f: s => cp(s).vy, e: s => `${tint(V0, num(s.v))} × sin ${tint(TH, num(s.th) + '°')}`},
      x: {at: [1, 1], n: '옆으로 가는 속력', u: 'm/s', d: 1, c: SIDE, f: s => cp(s).vx, e: s => `${tint(V0, num(s.v))} × cos ${tint(TH, num(s.th) + '°')}`},
      t: {at: [2, 0], n: '떠 있는 시간', u: '초', d: 1, c: VERT, t: C.orangeT, f: T2, e: s => `2 × ${tint(C.orangeT, num(cp(s).vy, 1) + ' m/s')} ÷ 10`},
      R: {at: [3, .5], n: '날아간 거리', u: 'm', d: 1, c: ALL, f: R2, e: s => `${tint(SIDE, num(cp(s).vx, 1) + ' m/s')} × ${tint(C.orangeT, num(T2(s), 2) + '초')}`},
    },
    l: [['th', 'y', '가파를수록 위로'], ['th', 'x'], ['v', 'y'], ['v', 'x'], ['y', 't', '올라간 만큼'], ['t', 'R'], ['x', 'R', '떠 있는 동안 1초마다 이만큼']],
    claim(m) {
      const {s, b} = m, q = R2(s) / R2(b);
      if (s.v === b.v && s.th === b.th) return '각이나 속력을<br>바꿔 보세요';
      if (s.v === b.v && s.th + b.th === 90) return `${num(b.th)}도와 ${num(s.th)}도는<br>같은 곳에 떨어져요`;
      if (s.th === b.th) return `속력이 ${times(s.v / b.v)}면<br>거리는 ${be(times(q))}`;
      if (s.v === b.v) return s.th === 45 ? '45도일 때<br>가장 멀리 가요' : `${s.th > b.th ? '오래 날지만 옆으로는 느려서' : '옆으로는 빠르지만 금방 떨어져서'}<br>거리는 ${be(times(q))}`;
      return `${num(s.th)}도로 던지면<br>${num(R2(s), 1)} m를 가요`;
    },
    steps: [
      {
        k: '예상', h: '30도와 60도로 던지면<br>어느 쪽이 더 멀리 갈까요?', p: '두 공 모두 20 m/s로 던져요. 먼저 골라 보세요.',
        s: {th: 60, v: 20}, show: [], ui: {wait: 1, ghost: 1}, ask: ['30도로 던진 공', '60도로 던진 공', '똑같다'], ok: 2,
        a: {
          h: '똑같이 34.6 m를 갔어요', show: ['t', 'R'], ui: {ghost: 1, dist: 1},
          p: ['낮게 던져야 멀리 갈 것 같지요. 그런데 60도로 던진 공은 훨씬 오래 날아서 따라잡아요.', '높이 던져야 멀리 갈 것 같지요. 그런데 30도로 던진 공은 옆으로 더 빨리 가요.', '맞아요. 60도로 던진 공은 오래 날고, 30도로 던진 공은 옆으로 빨리 가요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '나누기', h: '비스듬한 속도는<br>위로 가는 몫과 옆으로 가는 몫이에요',
        p: m => `${num(m.s.th)}도로 던지면 위로 ${trim(cp(m.s).vy)} m/s, 옆으로 ${trim(cp(m.s).vx)} m/s예요. 화살표 끝을 끌어 보세요. 가파를수록 위로 가는 몫이 커져요.`,
        s: {th: 30, v: 20}, b: {th: 30}, show: ['y', 'x'], lit: ['th', 'v', 'y', 'x'], ui: {wait: 1, split: 1, k: 1},
      },
      {
        k: '세로', h: '위로 가는 속력은<br>1초마다 10 m/s씩 줄어요', p: '10 m/s로 올라가면 1초 뒤에 멈추고, 올라간 만큼 1초 동안 내려와요. 그래서 2초 떠 있어요.',
        s: {th: 30, v: 20}, b: {th: 30}, show: ['y', 'x', 't'], lit: ['y', 't'], ui: {up: 1, comp: 'y'},
      },
      {
        k: '가로', h: '옆으로는 내내<br>같은 빠르기로 가요', p: '1초에 17.3 m씩 2초 동안 34.6 m를 가요. 꼭대기에서도 옆으로는 멈추지 않아요.',
        s: {th: 30, v: 20}, b: {th: 30}, lit: ['x', 't', 'R'], ui: {side: 1, comp: 'x', dist: 1},
      },
      {
        k: '합치기', h: '45도로 던질 때<br>가장 멀리 가요', p: '세울수록 오래 날지만 옆으로는 느려져요. 두 가지가 맞서서 가운데인 45도에서 거리가 가장 커요. 더해서 90도가 되는 두 각은 거리가 같아요.',
        s: {th: 45, v: 20}, ui: {fan: 1, dist: 1, comp: 'xy'},
      },
      {
        k: '바꿔 보기', free: 1, h: m => slant.claim(m), p: '회색은 30도로 던진 공이에요. 화살표 끝을 끌어 각을 바꿔 보세요. <b>R = v₀² sin 2θ ÷ g</b>',
        s: {th: 40, v: 20}, ui: {k: 1, ghost: 1, comp: 'xy', dist: 1, high: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '20 m 앞의 과녁을<br>맞혀 보세요', p: '속력은 20 m/s로 정해져 있어요. 각을 맞추고 던져 보세요. 답은 하나가 아니에요.',
            s: {th: 45, v: 20}, b: {th: 45}, show: [], fix: ['v'], ui: {wait: 1, goal: 20, k: 1}, btn: '던지기', throw: m => T2(m.s) + .15,
            ok: m => abs(R2(m.s) - 20) < 1.3, yes: m => `맞혔어요. ${num(m.s.th)}도예요`,
            yp: m => `${num(90 - m.s.th)}도로 던져도 똑같이 맞아요. 더해서 90도가 되는 두 각은 거리가 같아요.`,
            no: m => `${num(R2(m.s), 1)} m를 날아갔어요. ${R2(m.s) > 20 ? '45도에서 더 멀어지게 눕히거나 세워 보세요.' : '45도에 조금 더 가깝게 해 보세요.'}`,
          },
          {
            h: '가장 높은 곳에서<br>공의 속력은 얼마일까요?', p: '60도로 20 m/s로 던졌어요. 위로 17.3 m/s, 옆으로 10 m/s로 떠났어요.',
            s: {th: 60, v: 20}, b: {th: 60}, show: ['y', 'x'], keep: 1, fix: 1, ui: {top: 1}, after: {top: 2},
            ask: ['0 m/s', '10 m/s', '17.3 m/s', '20 m/s'], ok: 1, yes: '맞았어요. 10 m/s가 남아 있어요',
            yp: '위로 가던 몫만 0이 되고, 옆으로 가는 10 m/s는 그대로예요. 가속도도 0이 아니라 끝까지 아래로 10 m/s²예요.',
            why: ['0이 되는 것은 위로 가는 속력뿐이에요. 옆으로는 계속 가고 있어요.', '', '처음에 위로 가던 속력이에요. 꼭대기에서는 0이 돼요.', '던질 때의 속력이에요. 올라가는 동안 위로 가던 몫이 사라졌어요.'],
          },
          {
            h: '60도로 던진 공은 30도로 던진 공보다<br>몇 배 오래 떠 있을까요?', p: `던진 속력은 둘 다 20 m/s예요. sin 30° = 0.5, sin 60° = 약 0.87이에요.`,
            s: {th: 60, v: 20}, b: {th: 30}, show: [], fix: 1, ui: {ghost: 1, wait: 1}, after: {wait: 0}, ask: ['똑같다', '약 1.7배', '2배', '3배'], ok: 1,
            yes: `맞았어요. ${rt('3')}배, 약 1.7배예요`, yp: '떠 있는 시간은 위로 가는 속력에 비례해요. 0.87 ÷ 0.5 = 약 1.7이에요. 높이는 이것의 제곱인 3배가 돼요.',
            why: ['거리는 같지만 시간은 달라요. 위로 가는 속력을 견주어 보세요.', '', '각이 2배라고 위로 가는 속력도 2배가 되지는 않아요. sin 값을 견주어 보세요.', '3배가 되는 것은 가장 높은 곳의 높이예요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const [x, y] = tip(m); return [{id: 'th', x, y, r: 36}]; },
    pull(m, id, x, y) { const G = geo2(m); m.set({th: clamp(round(Math.atan2(G.Y(0) - y, max(1, x - G.X(0))) / M.RAD), 10, 80)}, 'th'); },
    draw(g, w, h, m) {
      const {s, b, ui, small} = m, G = geo2(m), {X, Y, yb, r, a, k} = G, fs = m.fs, q = cp(s), T = T2(s), Tb = T2(b), gh = ui.ghost && (s.th !== b.th || s.v !== b.v);
      const held = m.hold === 'th', Tm = max(T, gh ? Tb : 0);
      if (ui.wait || held) m.t = 0;
      const p = held || (still && !ui.wait) ? 99 : m.t % (Tm + 1.5), t = ui.top ? T / 2 : ui.wait ? 0 : min(p, T), tb = ui.wait ? 0 : min(p, Tb), land = p >= T && !ui.wait && !ui.top;
      const at = (S, u) => { const z = M.pos(S.v, S.th, u); return [X(z.x), Y(max(0, z.y))]; };
      const path = (S, c, W, to, dash) => pen.line(g, curve(u => at(S, u), to), c, W, dash);
      sky(g, w, h, yb);
      g.fillStyle = '#b9d79c';
      g.fillRect(0, yb, w, h - yb);
      g.fillStyle = '#93bd6f';
      g.fillRect(0, yb, w, small ? 3 : 4);
      for (let d = 0; d <= 40; d += small ? 20 : 10) {
        pen.line(g, [[X(d), yb + 3], [X(d), yb + 10]], '#5c7a43', 2);
        pen.text(g, d + (d === 40 ? ' m' : ''), X(d), yb + (small ? 20 : 22), small ? 13 : 14, {c: '#46602f', halo: 0});
      }
      if (ui.goal) {
        const x = X(ui.goal), e = 1.3 * k;
        for (const [z, c] of [[1, '#d6504f'], [.66, '#fff'], [.33, '#d6504f']]) {
          g.fillStyle = c;
          g.beginPath();
          g.ellipse(x, yb + 3, e * z + 2, (small ? 4 : 7) * z + 1, 0, 0, 7);
          g.fill();
        }
        if (ui.wait) pen.chip(g, '과녁', x, yb - (small ? 14 : 20), fs, {c: '#a63338', W: w});
      }
      /* 여러 각으로 던진 길 */
      if (ui.fan) for (const [th, c] of [[15, '#5b7fbd'], [75, '#5b7fbd'], [30, '#b06a2c'], [60, '#b06a2c']]) {
        const S = {v: s.v, th};
        path(S, c, small ? 1.8 : 2.4, T2(S), [6, 5]);
        const z = M.pos(s.v, th, T2(S) / 2);
        pen.text(g, `${th}도`, X(z.x), Y(z.y) - (small ? 9 : 13), fs - (small ? 1 : 2), {c});
      }
      if (gh && !ui.wait) path(b, 'rgba(80,96,112,.6)', small ? 2 : 2.6, Tb, [7, 6]);
      if (!ui.wait || ui.top) {
        path(s, 'rgba(35,96,196,.24)', small ? 3.6 : 4.5, T);
        path(s, SIDE, small ? 3.6 : 4.5, t);
      }
      /* 1초마다 옆으로 간 거리 */
      if (ui.side) for (let u = 0; u < T - .01; u++) {
        const e = min(T, u + 1), on = t >= e - 1e-6, [x, y] = at(s, e);
        pen.line(g, [[x, y], [x, yb - 6]], on ? 'rgba(35,96,196,.7)' : 'rgba(35,96,196,.2)', 2, [3, 5]);
        pen.span(g, X(q.vx * u) + 3, yb - 9, X(q.vx * e) - 3, yb - 9, on ? SIDE : 'rgba(35,96,196,.32)', 2.8, 6);
        if (on) pen.chip(g, `${num(q.vx * (e - u), 1)} m`, X(q.vx * (u + e) / 2), yb - (small ? 26 : 34), fs, {c: SIDE});
      }
      /* 0.5초마다 위로 가는 속력 */
      if (ui.up) for (let u = 0; u <= T + 1e-6; u += .5) {
        if (u > t + 1e-6) break;
        const [x, y] = at(s, u), v = M.vel(s.v, s.th, u).vy;
        pen.ball(g, x, y, r * .82, SIDE, .5);
        if (abs(v) > .2) pen.arrow(g, x, y, x, y - v * a * (small ? 1 : 1.15), VERT, small ? 3.5 : 5);
        pen.chip(g, abs(v) > .2 ? num(abs(v)) : '0', x + (small ? 8 : 12), y - (v > .2 ? v * a * .8 : v < -.2 ? v * a * .35 : small ? 18 : 26), fs, {al: abs(v) > .2 ? 'left' : 'center', c: C.orangeT, W: w});
      }
      if (ui.high && land) {
        const x = X(R2(s) / 2);
        pen.line(g, [[x, Y(H2(s)) + 3], [x, yb - 2]], 'rgba(179,79,5,.75)', 2, [4, 5]);
        pen.chip(g, `높이 ${num(H2(s), 1)} m`, x, (Y(H2(s)) + yb) / 2, fs, {c: C.orangeT, W: w});
      }
      if (ui.dist) {
        const y = yb + (small ? 42 : 48);
        pen.line(g, [[X(0), y], [X(R2(s)), y]], 'rgba(160,58,148,.25)', 5);
        pen.line(g, [[X(0), y], [X(q.vx * t), y]], ALL, 5);
        if (land) pen.chip(g, `${trim(R2(s))} m`, X(R2(s) / 2), y - 1, fs + 1, {c: ALL, W: w});
      }
      /* 발사기와 각 */
      const rad = s.th * M.RAD, L = small ? 22 : 38, ox = X(0), oy = Y(0);
      const tube = (th, c1, c2, z) => {
        g.save();
        g.translate(ox, oy);
        g.rotate(-th);
        pen.box(g, -L * .28 * z, -r * 1.35 * z, L * 1.25 * z, r * 2.7 * z, r * .7, c1);
        pen.box(g, L * .83 * z, -r * 1.55 * z, L * .16 * z, r * 3.1 * z, 2, c2);
        g.restore();
      };
      if (ui.wait && gh) {
        const z = cp(b);
        pen.arrow(g, ox, oy, ox + z.vx * a, oy - z.vy * a, GREY, small ? 4 : 6);
        pen.text(g, `${num(b.th)}도`, ox + z.vx * a + (small ? 6 : 10), oy - z.vy * a - 2, fs, {al: 'left', c: '#4f5c68', w: 600});
      }
      if (!ui.top && (ui.wait || ui.k)) {
        const e = [ox + q.vx * a, oy - q.vy * a];
        if (ui.split) {
          pen.line(g, [[e[0], oy], e, [ox, e[1]]], 'rgba(60,75,90,.5)', 1.8, [5, 4]);
          pen.arrow(g, ox, oy, e[0], oy, SIDE, small ? 5 : 7);
          pen.arrow(g, ox, oy, ox, e[1], VERT, small ? 5 : 7);
          pen.chip(g, `옆으로 ${trim(q.vx)} m/s`, e[0] + (small ? 6 : 10), oy - (small ? 2 : 4), fs, {al: 'left', c: SIDE, W: w});
          pen.chip(g, `위로 ${trim(q.vy)} m/s`, ox, e[1] - (small ? 16 : 22), fs, {al: 'center', c: C.orangeT, W: w});
        }
        pen.arrow(g, ox, oy, ...e, V0, small ? 4.5 : 6.5);
        if (!ui.k || ui.split) {
          const z = ui.split ? tip(m, G) : e;
          pen.text(g, `${num(s.v)} m/s`, z[0] + (small ? 6 : 10) + (ui.split ? 12 : 0), z[1] - (ui.split ? 0 : small ? 6 : 8), fs, {al: 'left', c: V0, w: 600});
        }
      }
      tube(rad, '#5d6b77', '#3f4b56', 1);
      pen.dot(g, ox, oy + r * .3, r * .95, '#37434e');
      pen.dot(g, ox, oy + r * .3, r * .4, '#aab6c0');
      if (ui.wait || ui.k || ui.split) {
        const z = small ? (ui.split ? 46 : 34) : a > 6 ? 84 : 58;
        g.beginPath();
        g.arc(ox, oy, z, -rad, 0);
        g.strokeStyle = TH;
        g.lineWidth = 2.5;
        g.stroke();
        pen.line(g, [[ox + L * .5, oy], [ox + z + 8, oy]], 'rgba(138,97,0,.55)', 1.8, [4, 4]);
        pen.chip(g, `${num(s.th)}도`, ox + z * Math.cos(rad / 2) + (small ? 6 : 10), s.th < 26 && !ui.split ? oy + (small ? 12 : 17) : oy - z * Math.sin(rad / 2), fs, {al: 'left', c: TH});
      }
      /* 공 */
      if (!ui.wait || ui.top) for (const [S, u, c, E] of gh ? [[b, tb, GREY, Tb], [s, t, SIDE, T]] : [[s, t, SIDE, T]]) {
        const [x, y] = at(S, u), V = M.vel(S.v, S.th, u), z = a * .9;
        if (ui.comp && u > .02 && u < E && !ui.up && c === SIDE) {
          if (ui.comp !== 'x') pen.arrow(g, x, y, x, y - V.vy * z, VERT, small ? 3.5 : 5);
          if (ui.comp !== 'y') pen.arrow(g, x, y, x + V.vx * z, y, SIDE, small ? 3.5 : 5);
        }
        if (ui.top === 2) { pen.arrow(g, x, y, x + V.vx * a * 1.2, y, SIDE, small ? 4 : 6); pen.chip(g, '10 m/s', x + V.vx * a * 1.2 + 6, y, fs, {al: 'left', c: SIDE, W: w}); }
        pen.ball(g, x, y, r, c);
        if (ui.top === 1) pen.chip(g, '가장 높은 곳', x, y - r - (small ? 15 : 22), fs, {W: w});
        else if (!ui.top && !ui.side && !ui.up && !ui.k && u > .02) pen.chip(g, `${num(u, 1)}초`, x, y - r - (small ? 15 : 21), fs, {c: c === GREY ? '#4f5c68' : C.orangeT, W: w});
      }
      if (ui.k) pen.knob(g, ...tip(m, G), TH, -rad + PI / 2, m.hot === 'th' || held, small ? 11 : 13);
    },
  };

  Flow.add('A1-08', {parts: [flat, slant]});
})();
