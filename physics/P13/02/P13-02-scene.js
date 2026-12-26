/* P13-02 충돌과 운동량 보존: 굴러와 붙는 화차, 마주 오는 범퍼카. 계산은 P13-02-model.js
   부딪치는 동안 주고받는 힘이 같으니 한쪽이 잃은 운동량을 다른 쪽이 그대로 얻는다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.P13_02;
  const {min, max, abs, round, PI, sin, cos, hypot, atan2} = Math;
  const VEL = C.blue, P = C.plum, FORCE = C.orange, FORCET = C.orangeT, MASS = '#7b5a2e', GREY = '#5d6b77';
  const signed = (v, d = 0) => (v > 1e-9 ? '+' : '') + num(v, d);
  const at = (g, x, y, z, a, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(z, z); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 40, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 100, h);
  };
  const joint = (a, b, p, q, k) => {
    const d = clamp(hypot(b[0] - a[0], b[1] - a[1]), 1e-3, (p + q) * .999), r = atan2(b[1] - a[1], b[0] - a[0]), c = clamp((p * p + d * d - q * q) / (2 * p * d), -1, 1), t = r + k * Math.acos(c);
    return [a[0] + cos(t) * p, a[1] + sin(t) * p];
  };
  const man = p => trim(p / 1e4, 1) + '만';

  /* ══ 1. 굴러와 붙는 화차: 20 t ══ */
  const M1 = 20, LEN = 5.4;
  const vf = s => M.stick(M1, s.v1, s.m2), pt = s => M.momentum(M1 * 1000, s.v1), all = s => M1 + s.m2;
  const geo = m => {
    const {w, h, A, small, ui} = m, W = w - A.x0, low = ui.tile || ui.rect || ui.snap || ui.flag, z = W / (ui.zoom ? 13 : ui.chain ? 21 : low ? (ui.snap ? 17 : 23) : 17), H = h - A.y0;
    return {W, z, y: A.y0 + H * (low ? .5 : .78), X0: A.x0 + W * (ui.zoom ? .5 : low ? .53 : .56), ky: small ? .95 : clamp((H * .5 - 72) / 80, 1.1, 1.9), vx: z * (small ? 1.1 : 1.45), H};
  };
  const HUE = [['#d9694c', '#b9502f'], ['#4f8fc4', '#37719f'], ['#e2a93b', '#bd8620'], ['#5fa377', '#437f59'], ['#8d7bbd', '#6d5c9c']];
  /* 화차. (x, y) 는 오른쪽 끝의 레일 위, z 는 1 m. 10 t 짜리 상자를 n 개 싣는다 */
  const wagon = (g, x, y, z, n, c, roll, squeeze = 0) => at(g, x, y, z, 0, () => {
    oval(g, -LEN / 2, .02, LEN / 2, .12, 'rgba(40,45,55,.22)');
    for (const a of [-LEN + .95, -.95]) {
      pen.box(g, a - .72, -.62, 1.44, .3, .08, '#4a545e');
      for (const b of [-.42, .42]) { pen.dot(g, a + b, -.33, .33, '#39434d'); pen.dot(g, a + b, -.33, .2, '#a5b1bb'); pen.line(g, [[a + b - cos(roll) * .17, -.33 - sin(roll) * .17], [a + b + cos(roll) * .17, -.33 + sin(roll) * .17]], '#5d6a76', .06); }
    }
    pen.box(g, -LEN, -1.06, LEN, .42, .06, c[0]); pen.box(g, -LEN, -.78, LEN, .14, .03, c[1]);
    for (const e of [0, -LEN]) { const k = e ? -1 : 1, q = .3 - squeeze * .18; pen.box(g, e + (k > 0 ? 0 : -q), -.93, q, .14, .02, '#77848f'); pen.box(g, e + k * q - .05, -1.02, .1, .32, .04, '#39434d'); }
    for (let i = 0; i < n; i++) {
      const up = i > 2, w = 1.52, X = -LEN + .33 + (up ? (i - 3) * 1.62 + .8 : i * 1.62), Y = -1.06 - (up ? 2.18 : 1.09), q = HUE[(i * 2 + (c[2] || 0)) % 5];
      pen.box(g, X, Y, w, 1.07, .05, q[0]); for (let a = .17; a < w - .1; a += .2) pen.line(g, [[X + a, Y + .14], [X + a, Y + .93]], q[1], .05);
      pen.box(g, X, Y, w, .08, .02, q[1]); pen.box(g, X, Y + .99, w, .08, .02, q[1]);
    }
  });
  const CAR1 = ['#3f7fd0', '#2f62a6', 1], CAR2 = ['#8795a3', '#697785', 0];
  const yard = (g, w, h, m, G) => {
    const {A, small} = m, {y, z, W} = G, hy = y - z * .35;
    pen.fade(g, 0, 0, w, hy, '#cfe5f6', '#f5f9fb');
    /* 멀리 보이는 창고와 기중기 */
    const u = small ? .5 : 1;
    pen.area(g, [[0, hy], [A.x0, hy - 34 * u], [A.x0 + W * .3, hy - 58 * u], [A.x0 + W * .55, hy - 30 * u], [A.x0 + W * .85, hy - 62 * u], [w, hy - 40 * u], [w, hy]], '#d3e4d4');
    for (const [a, b, c] of [[.03, .16, '#e5dccd'], [.22, .1, '#dde5ea'], [.8, .14, '#e9ddd2']]) { const x = A.x0 + W * a, q = W * b, t = 46 * u; pen.box(g, x, hy - t, q, t, 2, c); pen.area(g, [[x - 3, hy - t], [x + q / 2, hy - t - 15 * u], [x + q + 3, hy - t]], '#c9d0d6'); for (let i = 0; i < 4; i++) pen.box(g, x + q * (.1 + i * .22), hy - t * .68, q * .12, t * .26, 1, '#fff'); }
    const cx = A.x0 + W * .88, k = 118 * u;
    pen.line(g, [[cx, hy], [cx, hy - k]], '#ecd7a4', 5 * u); pen.line(g, [[cx + 74 * u, hy], [cx + 74 * u, hy - k]], '#ecd7a4', 5 * u); pen.line(g, [[cx - 34 * u, hy - k], [cx + 112 * u, hy - k]], '#ecd7a4', 7 * u); pen.line(g, [[cx + 26 * u, hy - k], [cx + 26 * u, hy - k * .62]], '#8f9aa4', 1.6 * u); pen.box(g, cx + 8 * u, hy - k * .62, 36 * u, 19 * u, 2, '#e3b9ad');
    /* 자갈과 침목, 레일 */
    pen.fade(g, 0, hy, w, h - hy, '#d9d3c7', '#efece5');
    for (let x = A.x0 - 80; x < w; x += z * .62) pen.box(g, x, y + z * .02, z * .34, z * .2, 1.5, '#a98f6d');
    pen.box(g, 0, y - z * .02, w, z * .1, 0, '#7f8b96'); pen.box(g, 0, y - z * .02, w, z * .035, 0, '#b6c0c8');
    pen.box(g, 0, y + z * .3, w, h, 0, '#f6f4ef');
    veil(g, m, h, '250,250,248');
  };
  /* 넓이가 운동량인 사각형: 세로 질량, 가로 속도(1초 동안 가는 거리) */
  const block = (g, x, y, t, v, c, G, m, o = {}) => {
    const {small, fs} = m, W = v * G.vx, H = t * G.ky, px = small ? 13 : fs;
    pen.box(g, x, y, W, H, 3, c);
    for (let i = 1; i < v - 1e-6; i++) pen.line(g, [[x + i * G.vx, y], [x + i * G.vx, y + H]], 'rgba(255,255,255,.85)', small ? 1.2 : 2);
    if (o.dash) { g.setLineDash([5, 4]); g.strokeStyle = o.dash; g.lineWidth = 1.8; g.beginPath(); g.roundRect(x, y, W, H, 3); g.stroke(); g.setLineDash([]); }
    const n = man(t * 1000 * v), fit = pen.wide(g, n, px) + 6 < W;
    pen.text(g, n, fit ? x + W / 2 : x + W + 6, y + H / 2, px, {al: fit ? 'center' : 'left', c: P, w: 600, halo: 4});
    pen.text(g, `${num(t)} t`, x - 6, y + H / 2, px, {al: 'right', c: MASS, w: 500});
    pen.text(g, `${trim(v, 2)} m/s`, x + W / 2, min(y + H + (small ? 9 : 14), m.h - 7), px, {c: o.t || VEL, w: 600});
  };
  const APP = 1.7, AFT = 2;
  const join = {
    k: '붙어서 함께', nick: '굴러와 붙는 화차', s: {v1: 3, m2: 40}, b: {v1: 3, m2: 40}, act: 'm2', cols: '1.12fr 1.1fr 1.2fr',
    n: {
      v1: {i: 1, at: [0, 0], n: '굴러온 화차의 속도', u: 'm/s', min: 1, max: 6, step: 1, x0: 0, c: VEL},
      m2: {i: 1, at: [0, 1], n: '멈춰 있던 화차의 질량', u: 't', min: 10, max: 60, step: 10, x0: 0, c: MASS},
      p: {at: [1, 0], n: '전체 운동량', u: 'kg·m/s', c: P, f: pt, fmt: man, e: s => `2만 kg × ${tint(VEL, num(s.v1) + ' m/s')}`},
      M: {at: [1, 1], n: '함께 움직일 질량', u: 't', c: MASS, f: all, e: s => `20 t + ${tint(MASS, num(s.m2) + ' t')}`},
      v: {at: [2, .5], n: '붙은 뒤의 속도', u: 'm/s', d: 1, fmt: x => trim(x, 2), c: C.green, f: vf, e: s => `${tint(P, man(pt(s)))} ÷ ${tint(MASS, man(all(s) * 1000) + ' kg')}`},
    },
    l: [['v1', 'p', '운동량은 이만큼뿐'], ['m2', 'M', '붙으면 더해져요'], ['p', 'v', '질량으로 나눠요'], ['M', 'v']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '굴러온 화차가 붙으면<br>둘은 얼마나 빠르게 갈까요?', p: '20 t 화차가 3 m/s로 굴러와, 멈춰 있던 40 t 화차에 부딪쳐 고리로 연결돼요. 마찰은 무시해요.',
        s: {v1: 3, m2: 40}, show: [], fix: 1, ui: {wait: 1}, ask: ['3 m/s 그대로', '절반인 1.5 m/s', '3분의 1인 1 m/s'],
        a: {h: '3분의 1인 1 m/s로<br>함께 굴러가요', show: ['v'], ui: {end: 1}, p: ['40 t이 새로 따라붙어요. 가진 운동량을 나눠야 하니 3 m/s로는 갈 수 없어요.', '두 화차의 질량이 같았다면 절반이 맞아요. 이번에는 붙은 화차가 2배 무거워서 더 느려져요.', '맞아요. 움직이는 질량이 20 t에서 60 t으로 3배가 되니 속도는 3분의 1이에요.']},
      },
      {
        k: '힘', h: '부딪치는 동안<br>서로 똑같은 힘으로 밀어요', p: '무거운 화차가 더 세게 미는 것이 아니에요. 두 힘은 작용과 반작용이라 크기가 같고 방향이 반대예요. 닿아 있는 시간도 똑같아요.',
        s: {v1: 3, m2: 40}, show: [], lit: ['v1', 'm2'], fix: 1, ui: {zoom: 1, force: 1},
      },
      {
        k: '주고받기', h: '한쪽이 잃은 만큼<br>다른 쪽이 얻어요', p: '조각 하나가 1만 kg·m/s예요. 굴러온 화차가 가진 여섯 조각 가운데 네 조각이 넘어가고 두 조각이 남아요. 새로 생기거나 사라지는 조각은 없어요.',
        s: {v1: 3, m2: 40}, show: ['p'], lit: ['v1', 'p'], fix: 1, ui: {tile: 1},
      },
      {
        k: '합치기', h: '넓이는 그대로인데<br>질량만 3배가 됐어요', p: '사각형의 세로는 질량, 가로는 속도예요. 넓이(운동량)는 6만으로 같으니 세로가 3배면 가로는 3분의 1이에요. <b>m₁v₁ = (m₁ + m₂)v</b>',
        s: {v1: 3, m2: 40}, fix: 1, ui: {rect: 1},
      },
      {
        k: '재어 보기', h: '1초마다 찍어 보면<br>속도가 바로 보여요', p: '동영상을 1초마다 멈춰 연결 고리의 자리를 찍었어요. 부딪치기 전에는 3 m씩, 붙은 뒤에는 1 m씩 갔어요. 실제 실험에서도 이렇게 운동량이 보존되는지 확인해요.',
        s: {v1: 3, m2: 40}, fix: 1, ui: {snap: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(all(s))} t이 함께 가면<br>속도는 ${trim(vf(s), 2)} m/s예요`, p: '화차에 실린 상자는 하나에 10 t이에요. 갈색 손잡이를 위아래로 끌어 멈춰 있던 화차의 짐을 바꿔 보세요. 두 사각형의 넓이는 언제나 같아요.',
        s: {v1: 5, m2: 30}, b: {v1: 5, m2: 20}, ui: {rect: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '이어서 한 대 더 붙으면<br>속도는 얼마가 될까요?', p: '20 t 화차가 4 m/s로 굴러와 멈춰 있던 20 t 화차에 붙고, 둘이 함께 가다가 앞에 서 있던 40 t 화차에 또 붙어요.',
            s: {v1: 4, m2: 20}, b: {v1: 4, m2: 20}, show: [], lit: [], keep: 1, fix: 1, ui: {chain: 1}, after: {chain: 2}, then: m => { m.t = 0; }, ask: ['2 m/s', '약 1.3 m/s', '1 m/s'], ok: 2,
            yes: '맞았어요. 1 m/s예요', yp: '몇 번을 부딪쳐도 전체 운동량은 처음의 2만 × 4 = 8만 kg·m/s 그대로예요. 마지막에는 80 t이 함께 움직이니 8만 ÷ 8만 = 1 m/s예요.',
            why: ['첫 번째로 붙은 뒤의 속도예요. 아직 40 t이 더 남았어요.', '40 t만 더했을 때의 값이에요. 처음에 붙은 20 t도 함께 움직여요.', ''],
          },
          {
            h: '붙은 뒤 2 m/s가 되게<br>짐을 실어 보세요', p: '20 t 화차가 5 m/s로 굴러와요. 멈춰 있는 화차에 짐을 얼마나 실어야 할까요?',
            s: {v1: 5, m2: 10}, b: {v1: 5, m2: 10}, show: [], fix: ['v1'], ui: {wait: 1, flag: 2, k2: 1}, btn: '화차 굴리기', throw: m => { m.ui.end = 1; m.t = 0; return APP * .6 + 2.3; }, after: {rect: 1, end: 0, wait: 0, flag: 0, k2: 0},
            ok: m => m.s.m2 === 30, yes: '맞았어요. 30 t이에요', yp: '운동량은 2만 × 5 = 10만 kg·m/s예요. 2 m/s로 가려면 10만 ÷ 2 = 5만 kg, 곧 50 t이 되어야 하니 30 t을 붙이면 돼요.',
            no: ({s}) => `붙은 뒤 ${trim(vf(s), 2)} m/s가 됐어요. ${vf(s) > 2 ? '짐을 더 실어' : '짐을 덜어'} 보세요.`,
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo(m), e = place2(m, G);
      return [{id: 'm2', x: e.x + vf(m.s) * G.vx * .5 + (m.small ? 44 : 84), y: e.y + all(m.s) * G.ky, r: 36}];
    },
    pull(m, id, x, y) { const G = geo(m), e = place2(m, G); m.set({m2: clamp(round(((y - e.y) / G.ky - M1) / 10) * 10, 10, 60)}, 'm2'); m.t = 0; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, G = geo(m), {z, y, X0} = G, u = vf(s), aw = small ? 4 : 7;
      yard(g, w, h, m, G);
      if (ui.chain) return chain(g, w, h, m, G);
      const end = ui.end && ui.wait !== 1, lead = ui.zoom ? .5 : end && ui.flag ? APP * .6 : APP, cyc = lead + AFT + 1.5;
      let t = (ui.wait && !end ? -APP * .8 : m.t % cyc - lead);
      if (end && ('flag' in ui)) t = min(m.t - lead, 2.05);
      if (still || m.hold || (ui.rect && !ui.k && m.t > cyc)) t = AFT;
      /* 부딪치는 순간은 천천히 */
      let f = 0, hit = 0;
      if (ui.zoom) { const q = m.t % 5; t = q < .8 ? (q - .8) * .5 : q < 3.4 ? 0 : (q - 3.4) * .5; hit = q >= .8 && q < 3.4; f = hit ? sin((q - .8) / 2.6 * PI) : 0; if (still) { hit = f = 1; t = 0; } }
      t = min(t, AFT);
      const room = (w - X0 - LEN * z) / z, tq = min(t, room > 0 && u > 0 ? max(room, 1.2) / u : t);
      const x1 = X0 + (tq < 0 ? s.v1 : u) * tq * z, x2 = X0 + max(0, tq) * u * z, gap = .3 * z, stuck = t >= 0;
      wagon(g, x2 + gap + LEN * z, y, z, s.m2 / 10 - 1, CAR2, max(0, tq) * u * 3, f);
      wagon(g, x1, y, z, 1, CAR1, x1 / z * 3, f);
      const chipY = small ? y - 2.62 * z - 13 : y - 2.6 * z - 20;
      if (ui.zoom) {
        const yy = y - .86 * z, L0 = z * 2.4 * f, Y2 = y - z * 2.75;
        if (hit && f > .05) {
          for (let i = 0; i < 6; i++) { const a = -PI / 2 + (i - 2.5) * .42; pen.line(g, [[X0 + z * .15 + cos(a) * z * .25, yy + sin(a) * z * .25], [X0 + z * .15 + cos(a) * z * (.3 + f * .3), yy + sin(a) * z * (.3 + f * .3)]], '#f0b43c', small ? 2 : 3.4); }
          pen.arrow(g, X0 - z * .1, Y2, X0 - z * .1 - L0, Y2, FORCE, aw + 1); pen.arrow(g, X0 + z * .4, Y2, X0 + z * .4 + L0, Y2, FORCE, aw + 1);
          if (f > .5) for (const [n, k] of [['굴러온 화차가 받는 힘', -1], [small ? '멈춘 화차가 받는 힘' : '멈춰 있던 화차가 받는 힘', 1]]) pen.chip(g, n, X0 + z * .15 + k * (small ? G.W * .26 : z * 1.75), Y2 - (small ? 19 : 30), small ? 13 : fs, {c: FORCET, W: w});
        }
        if (!small || f < .4) pen.chip(g, hit ? '아주 느리게' : t < 0 ? '3 m/s' : '함께 1 m/s', w - (small ? 6 : 24), A.y0 + (small ? 12 : 26), small ? 13 : 15, {al: 'right', c: GREY, W: w});
        return;
      }
      if (!ui.tile) {
        const c1 = x1 - LEN * z / 2, c2 = x2 + gap + LEN * z / 2;
        if (!stuck) {
          pen.arrow(g, c1 - s.v1 * z * .2, chipY + (small ? 0 : 4), c1 + s.v1 * z * .34, chipY + (small ? 0 : 4), VEL, aw); pen.chip(g, `${num(s.v1)} m/s`, c1 - s.v1 * z * .2 - 6, chipY + (small ? 0 : 4), fs, {al: 'right', c: VEL, W: w});
          pen.chip(g, ui.wait || !small ? `${num(s.m2)} t, 멈춰 있어요` : '멈춤', c2, max(A.y0 + 12, y - (s.m2 > 40 ? 3.6 : 2.6) * z - (small ? 12 : 20)), fs, {c: GREY, W: w});
        } else { const c = (c1 + c2) / 2, yy = max(A.y0 + 12, y - (s.m2 > 40 ? 3.6 : 2.6) * z - (small ? 10 : 20)); pen.chip(g, `함께 ${trim(u, 2)} m/s`, min(c, w - 70), yy, fs, {c: C.green, W: w}); }
      }
      const by = y + z * .3 + (small ? 14 : 30);
      if (ui.tile) {
        /* 1만 kg·m/s 조각이 넘어간다 */
        const n = round(pt(s) / 1e4), k = round(M.given(M1, s.v1, s.m2) / 10), q = small ? 17 : 34, d = small ? 3 : 5, e = clamp(t / 1.1, 0, 1), yy = by + (small ? 26 : 52);
        const b1 = X0 - (small ? 128 : 270), b2 = X0 + (small ? 22 : 44);
        pen.text(g, '굴러온 화차', b1, by + (small ? 4 : 10), small ? 13 : fs, {al: 'left', c: VEL, w: 600}); pen.text(g, '멈춰 있던 화차', b2, by + (small ? 4 : 10), small ? 13 : fs, {al: 'left', c: GREY, w: 600});
        for (let i = 0; i < n; i++) {
          const go = i >= n - k, j = i - (n - k), r = go ? clamp(e * 1.6 - j * .16, 0, 1) : 0, ax = b1 + i * (q + d), bx = b2 + j * (q + d), x = mix(ax, bx, r), Y = yy - sin(r * PI) * q * .9;
          if (go) { g.setLineDash([4, 3]); g.strokeStyle = 'rgba(160,58,148,.45)'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(ax, yy - q / 2, q, q, 4); g.stroke(); g.setLineDash([]); }
          pen.box(g, x, Y - q / 2, q, q, 4, r > .5 ? '#d08bc7' : '#b95fae');
        }
        if (e > .98) { pen.chip(g, '2만 남음', b1, yy + q / 2 + (small ? 15 : 26), fs, {al: 'left', c: P, W: w}); pen.chip(g, '4만 얻음', b2, yy + q / 2 + (small ? 15 : 26), fs, {al: 'left', c: P, W: w}); }
        else pen.chip(g, '6만', b1, yy + q / 2 + (small ? 15 : 26), fs, {al: 'left', c: P, W: w});
      }
      if (ui.rect) {
        const e = place2(m, G);
        block(g, e.x0, e.y, M1, s.v1, 'rgba(120,165,225,.6)', G, m); block(g, e.x, e.y, all(s), u, 'rgba(110,190,145,.55)', G, m, {t: C.green});
        pen.text(g, small ? '전' : '부딪치기 전', e.x0 - (small ? 40 : 58), e.y + (small ? 9 : 10) - (small ? 0 : 0), small ? 13 : 15, {al: 'right', c: GREY}); pen.text(g, small ? '뒤' : '붙은 뒤', e.x - (small ? 40 : 58), e.y + (small ? 9 : 10), small ? 13 : 15, {al: 'right', c: GREY});
      }
      if (ui.snap) {
        /* 고리의 자리를 1초마다 */
        const yy = by + (small ? 22 : 46), T = still ? 9 : t;
        for (let i = -2; i <= 2; i++) if (T >= i - .02) { const x = X0 + (i < 0 ? s.v1 : u) * i * z; pen.line(g, [[x, y + z * .3], [x, yy]], i <= 0 ? VEL : C.green, small ? 1.4 : 2.2, [4, 4]); pen.dot(g, x, yy, small ? 4.5 : 7, i <= 0 ? VEL : C.green); if (i > -2) { const a = X0 + (i <= 0 ? s.v1 : u) * (i - 1) * z; pen.line(g, [[a, yy], [x, yy]], i <= 0 ? VEL : C.green, small ? 2.4 : 4); const tight = small && x - a < 32; if (!tight || i === 2) pen.text(g, `${trim(i <= 0 ? s.v1 : u, 1)} m${tight ? '씩' : ''}`, tight ? a + 4 : (a + x) / 2, yy + (small ? 14 : 24), fs, {c: i <= 0 ? VEL : C.green, w: 600}); } }
        if (T >= 0) { pen.chip(g, '부딪치기 전', X0 - s.v1 * z, yy + (small ? 36 : 62), fs, {c: VEL, W: w}); if (T > 1.9) pen.chip(g, '붙은 뒤', X0 + u * z + (small ? 14 : 0), yy + (small ? 36 : 62), fs, {c: C.green, W: w}); }
      }
      if (ui.flag) {
        const a = X0, b = X0 + ui.flag * 2 * z, yy = by + (small ? 14 : 26);
        pen.span(g, a, yy, b, yy, GREY, small ? 2 : 2.6, 5); pen.chip(g, '2초 동안 4 m', (a + b) / 2, yy + (small ? 19 : 30), fs, {c: GREY, W: w});
        pen.line(g, [[b, yy], [b, y - z * .1]], C.red, small ? 2 : 3); pen.area(g, [[b, y + z * .3], [b + z * .55, y + z * .47], [b, y + z * .64]], C.red);
        if (end && t > 0) pen.dot(g, X0 + max(0, tq) * u * z, yy, small ? 5 : 8, C.green);
      }
      if (ui.k) for (const k of join.knobs(m)) { pen.line(g, [[k.x - (small ? 42 : 80), k.y], [k.x, k.y]], MASS, 2, [4, 4]); pen.knob(g, k.x, k.y, MASS, 'y', m.hot || m.hold, small ? 11 : 13); }
    },
  };
  /* 문제: 이어서 두 번 붙는 화차. 4 → 2 → 1 m/s */
  const chain = (g, w, h, m, G) => {
    const {ui, small, fs} = m, {z, y, W} = G, on = ui.chain === 2, L = .3 + LEN, D = 2, a = m.A.x0 + W * .29, t = on ? (still ? 1.9 : m.t % 5 - 1) : -.25, q = min(t, 2.1);
    const x1 = a + (q < 0 ? 4 * q : q < 1 ? 2 * q : 2 + q - 1) * z, x2 = a + (q < 0 ? 0 : q < 1 ? 2 * q : 2 + q - 1) * z + L * z, x3 = a + (L + D + max(0, q - 1)) * z + L * z;
    wagon(g, x3, y, z, 3, CAR2, max(0, q - 1) * 3); wagon(g, x2, y, z, 1, ['#8795a3', '#697785', 3], max(0, q) * 6); wagon(g, x1, y, z, 1, CAR1, q * 9);
    const yy = y - 2.6 * z - (small ? 14 : 22), mid = (p, k) => p - LEN * z / 2 * k, one = q < 0;
    if (one) { const c = mid(x1, 1); pen.arrow(g, c - z * .6, yy, c + z * 1.9, yy, VEL, small ? 4 : 7); pen.chip(g, '4 m/s', c - z * .6 - 6, yy, fs, {al: small ? 'center' : 'right', c: VEL, W: w}); }
    if (!on) { for (const [x, n] of [[x1, '20 t'], [x2, '20 t'], [x3, '40 t']]) pen.chip(g, n, mid(x, 1), y + z * .3 + (small ? 13 : 26), fs, {c: MASS, W: w}); pen.chip(g, '멈춤', mid(x2, 1), yy, fs, {c: GREY, W: w}); pen.chip(g, '멈춤', mid(x3, 1), yy, fs, {c: GREY, W: w}); return; }
    if (!one) pen.chip(g, q < 1 ? '40 t이 2 m/s' : '80 t이 1 m/s', q < 1 ? (x1 + x2 - LEN * z) / 2 : x2 - LEN * z / 2, yy - (small ? 4 : 10), fs, {c: C.green, W: w});
    pen.chip(g, '운동량은 내내 8만 kg·m/s', m.A.x0 + W / 2, y + z * .3 + (small ? 18 : 40), fs, {c: P, W: w});
  };
  /* 두 사각형의 자리 */
  const place2 = (m, G) => ({x0: G.X0 - (m.small ? 118 : 0) - (m.small ? 0 : G.z * 8.2), x: G.X0 + (m.small ? 44 : G.z * 2.7), y: G.y + G.z * .3 + (m.small ? 8 : 18)});

  /* ══ 2. 마주 오는 범퍼카: 왼쪽 200 kg, 오른쪽 300 kg, 오른쪽이 + ══ */
  const MA = 200, MB = 300, LC = C.blue, RC = C.orange, RCT = C.orangeT, UP = v => (v > 1e-9 ? LC : v < -1e-9 ? RC : '#6a7783');
  const pa = s => MA * s.va, pb = s => -MB * s.vb, sum = s => pa(s) + pb(s), vm = s => M.stick(MA, s.va, MB, -s.vb);
  const geo2 = m => { const {w, h, A, small, ui} = m, low = !(ui.sum || ui.arrow || ui.track || ui.rugby), W = w - A.x0, H = h - A.y0; return {W, H, z: W / (low ? 10.5 : small ? 12.5 : 15), y: A.y0 + H * (low ? .74 : small ? .52 : .55), X0: A.x0 + W * .5, K: W * .44 / 1800, y1: A.y0 + H * (small ? .64 : .68), dy: small ? 25 : clamp(H * .105, 34, 48)}; };
  const RIDE = [['#f2b632', '#4a372b', '#efc4a0'], ['#5fa377', '#2f2822', '#f0c9a6'], ['#c77fc0', '#6b4a2b', '#efc4a0']];
  /* 옆에서 본 범퍼카. (x, y) 는 앞 범퍼 끝의 바닥, d 는 보는 쪽 */
  const bumper = (g, x, y, z, d, c, who, jolt, ceil) => {
    g.save(); g.translate(x, y); g.scale(z * d, z);
    const T = (ceil - y) / z;
    pen.line(g, [[-1.95, -.75], [-1.98, T + .1]], '#8d98a3', .05); pen.box(g, -2.12, T, .3, .1, .03, '#5d6a76');
    if (jolt > .02) for (let i = 0; i < 5; i++) { const a = PI * (.15 + i * .18); pen.line(g, [[-1.97 + cos(a) * .12, T + .12 + sin(a) * .1], [-1.97 + cos(a) * (.16 + jolt * .24), T + .12 + sin(a) * (.14 + jolt * .24)]], '#f0b43c', .04); }
    oval(g, -1.08, .02, 1.15, .08, 'rgba(50,40,70,.2)');
    const lean = jolt * .22;
    who.forEach((q, i) => {
      const [top, hair, skin] = RIDE[q], hx = -1.02 - i * .5 + lean, by = -.62;
      pen.line(g, [[hx - lean, by], [hx - .02, by - .42]], top, .34);
      pen.line(g, [[hx + .03, by - .34], [hx + .3, by - .12]], top, .11); if (!i) pen.dot(g, hx + .33, by - .11, .06, skin);
      pen.dot(g, hx + .02, by - .72, .17, skin); g.beginPath(); g.arc(hx, by - .75, .185, PI * .78, PI * 1.95); g.closePath(); g.fillStyle = hair; g.fill(); pen.dot(g, hx + .11, by - .71, .02, '#26313b');
    });
    pen.line(g, [[-.52, -.72], [-.68, -.92]], '#4a545e', .06); oval(g, -.69, -.94, .05, .13, '#39434d', -.5);
    g.beginPath(); g.moveTo(-2.05, -.3); g.quadraticCurveTo(-2.12, -.95, -1.72, -.98); g.lineTo(-1.62, -.62); g.lineTo(-.68, -.6); g.quadraticCurveTo(-.2, -.6, -.14, -.3); g.closePath(); g.fillStyle = c[0]; g.fill();
    g.beginPath(); g.moveTo(-.72, -.55); g.quadraticCurveTo(-.32, -.54, -.24, -.36); g.lineTo(-.72, -.36); g.closePath(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fill();
    pen.dot(g, -.32, -.42, .075, '#fff3bd'); pen.line(g, [[-1.9, -.42], [-.9, -.42]], c[1], .05);
    pen.box(g, -2.18 + jolt * .02, -.31, 2.18 - jolt * .1, .23, .115, '#39434d'); pen.line(g, [[-2.05, -.24], [-.16, -.24]], 'rgba(255,255,255,.3)', .035);
    g.restore();
  };
  const BLUE = ['#3f7fd0', '#2f62a6'], ORAN = ['#ec8a3c', '#c4650f'];
  const hall = (g, w, h, m, G) => {
    const {A, small} = m, {y, W} = G, ceil = max(small ? 8 : 58, y - G.z * (small ? 2.9 : 3.5));
    pen.fade(g, 0, 0, w, y, '#f3e6f2', '#fdf6ee');
    const n = 12, q = W / n * 1.05;
    for (let i = -1; i < n + 1; i++) pen.area(g, [[A.x0 + i * q, ceil], [A.x0 + (i + 1) * q, ceil], [A.x0 + (i + .86) * q, y], [A.x0 + (i + .14) * q, y]], i % 2 ? 'rgba(236,150,140,.16)' : 'rgba(255,255,255,.6)');
    pen.box(g, 0, ceil - (small ? 3 : 6), w, small ? 3 : 6, 0, '#a9b3bd'); for (let x = A.x0 - 20; x < w; x += small ? 14 : 26) pen.line(g, [[x, ceil - (small ? 3 : 6)], [x + (small ? 7 : 13), ceil - (small ? 9 : 20)], [x + (small ? 14 : 26), ceil - (small ? 3 : 6)]], '#c3ccd4', small ? 1 : 1.8);
    for (let i = 0; i < 15; i++) { const x = A.x0 + W * (i + .5) / 15, c = ['#f7c64f', '#ec8f7c', '#8fc3ea', '#a9d49a'][(i + (still ? 0 : Math.floor(m.t * 2))) % 4]; pen.dot(g, x, ceil + (small ? 9 : 16) + sin(i * PI / 3.5) * (small ? 3 : 6), small ? 2.6 : 5, c); }
    pen.box(g, 0, y - (small ? 9 : 20), w, small ? 7 : 15, 0, '#e8c8b8');
    pen.fade(g, 0, y - (small ? 2 : 5), w, h - y + 5, '#d9d6e6', '#f7f5fa', '#fdfcfd');
    veil(g, m, h, '253,249,250');
    return ceil;
  };
  /* 운동량을 화살표로 이어 붙이기. rows: [값, 색, 진한 색, 이름] 다음 화살표는 앞 화살표의 끝에서 시작한다 */
  const line = (g, m, G, rows, tot, o = {}) => {
    const {small, fs, w, h, A} = m, {X0, K, y1, dy} = G, aw = small ? 5 : 9, px = small ? 13 : fs, n = rows.length, pad = o.pad || 0;
    const yb = y1 + dy * (n - 1), ye = min(h - 6, yb + (tot == null ? dy * .5 : dy * 1.35));
    pen.line(g, [[X0, y1 - dy * .55], [X0, ye]], '#8b97a2', small ? 1.6 : 2.4, [5, 4]);
    let x = 0;
    rows.forEach(([v, c, ct, t], i) => {
      const y = y1 + i * dy, a = X0 + x * K * (o.k || 1), b = a + v * K * (o.k || 1);
      if (i) pen.line(g, [[a, y - dy], [a, y]], 'rgba(90,105,120,.4)', 1.4, [3, 3]);
      if (abs(v) > 1e-9) pen.arrow(g, a, y, b, y, c, aw); else pen.dot(g, a, y, small ? 4 : 6, c);
      const cross = b > X0 && b - pen.wide(g, t + ' ' + signed(v), px, 600) - 14 - pad < X0, s = (small || cross && v < 0 ? '' : t + ' ') + signed(v), W = pen.wide(g, s, px, 600) + 14 + pad, right = v >= 0 ? b + W + 14 < w : a + W + 14 < w && i > 0;
      if (v >= 0) { if (right) pen.text(g, s, b + 8 + pad, y, px, {al: 'left', c: ct, w: 600}); else pen.text(g, s, X0 - 8, y, px, {al: 'right', c: ct, w: 600}); }
      else if (b - W > A.x0) pen.text(g, s, b - 8 - pad, y, px, {al: 'right', c: ct, w: 600}); else pen.text(g, s, a + 8, y, px, {al: 'left', c: ct, w: 600});
      x += v;
    });
    if (tot != null) {
      const y = yb + dy, b = X0 + tot * K * (o.k || 1), c = UP(tot);
      pen.line(g, [[b, yb], [b, y]], 'rgba(90,105,120,.4)', 1.4, [3, 3]);
      if (abs(tot) * K * (o.k || 1) > 4) pen.arrow(g, X0, y, b, y, c, aw + 1); else pen.dot(g, X0, y, small ? 5 : 8, c);
      pen.chip(g, `합 ${tot ? signed(tot) : '0'}`, tot < 0 ? X0 + 10 : max(b, X0) + 10, y, fs, {al: 'left', c: tot < 0 ? RCT : tot > 0 ? LC : GREY, W: w});
    }
  };
  const head = {
    k: '마주 오다가', nick: '마주 오는 범퍼카', s: {va: 4, vb: 1}, b: {va: 4, vb: 1}, act: 'vb', cols: '1.1fr 1.15fr 1.25fr',
    n: {
      va: {i: 1, at: [0, 0], n: '왼쪽 차의 속력', u: 'm/s', min: 0, max: 6, step: 1, c: LC},
      vb: {i: 1, at: [0, 1], n: '오른쪽 차의 속력', u: 'm/s', min: 0, max: 6, step: 1, c: RC, t: RCT},
      pa: {at: [1, 0], n: '왼쪽 차의 운동량', u: 'kg·m/s', c: LC, f: pa, fmt: v => signed(v), lo: () => -1900, hi: () => 1900, e: s => `200 kg × ${tint(LC, num(s.va) + ' m/s')}`},
      pb: {at: [1, 1], n: '오른쪽 차의 운동량', u: 'kg·m/s', c: RC, t: RCT, f: pb, fmt: v => signed(v), lo: () => -1900, hi: () => 1900, e: s => `300 kg × (${tint(RCT, '−' + num(s.vb) + ' m/s')})`},
      v: {at: [2, .5], n: '붙은 뒤의 속도', u: 'm/s', d: 1, c: P, col: s => UP(vm(s)), f: vm, fmt: v => (abs(v) < .05 ? '0' : signed(v, abs(v - round(v)) < .05 ? 0 : 1)), tag: () => '', lo: () => -4, hi: () => 4, e: s => `(${tint(LC, num(pa(s)))} − ${tint(RCT, num(-pb(s)))}) ÷ 500 kg`},
    },
    l: [['va', 'pa', '오른쪽으로 가면 +'], ['vb', 'pb', '왼쪽으로 가면 −'], ['pa', 'v', '더한 뒤'], ['pb', 'v']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '마주 와서 붙은 두 차는<br>어느 쪽으로 갈까요?', p: '200 kg인 파란 차는 3 m/s로, 300 kg인 주황 차는 2 m/s로 마주 와요. 범퍼에 찍찍이가 있어서 부딪치면 붙어요.',
        s: {va: 3, vb: 2}, b: {va: 3, vb: 2}, show: [], fix: 1, ui: {wait: 1}, ask: ['파란 차가 가던 오른쪽', '주황 차가 가던 왼쪽', '그 자리에 멈춘다'],
        a: {h: '그 자리에 멈춰요', show: ['pa', 'pb'], ui: {run: 1, sum: 1}, p: ['파란 차가 더 빠르지만 가벼워요. 200 × 3과 300 × 2가 600으로 똑같아서 어느 쪽도 이기지 못해요.', '주황 차가 더 무겁지만 느려요. 200 × 3과 300 × 2가 600으로 똑같아서 어느 쪽도 이기지 못해요.', '맞아요. 200 × 3과 300 × 2가 600으로 똑같고 방향이 반대라서 서로 지워져요.']},
      },
      {
        k: '방향', h: '반대로 가는 운동량에는<br>− 부호를 붙여요', p: '운동량은 속도처럼 방향이 있어요. 오른쪽을 +로 정하면 파란 차는 +800, 왼쪽으로 가는 주황 차는 −300이에요.',
        s: {va: 4, vb: 1}, show: ['pa', 'pb'], lit: ['va', 'vb', 'pa', 'pb'], fix: 1, ui: {near: 1, arrow: 1},
      },
      {
        k: '더하기', h: '화살표를 이어 붙이면<br>전체 운동량이 남아요', p: '오른쪽으로 800 갔다가 왼쪽으로 300 돌아오면 +500이에요. 부딪치기 전에도, 붙은 뒤에도 이 합은 바뀌지 않아요.',
        s: {va: 4, vb: 1}, show: ['pa', 'pb'], lit: ['pa', 'pb'], fix: 1, ui: {run: 1, sum: 1},
      },
      {
        k: '속도', h: '남은 쪽으로<br>함께 움직여요', p: '합이 +500이니 오른쪽으로 가요. 함께 움직이는 질량이 500 kg이라 속도는 500 ÷ 500 = 1 m/s예요. <b>m₁v₁ + m₂v₂ = (m₁ + m₂)v</b>',
        s: {va: 4, vb: 1}, fix: 1, ui: {run: 1, sum: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(sum(s)) < 1e-9 ? '두 운동량이 지워져<br>그 자리에 멈춰요' : sum(s) > 0 ? '합이 +라서<br>오른쪽으로 가요' : '합이 −라서<br>왼쪽으로 가요'), p: '파란 화살표와 주황 화살표의 끝을 끌어 두 차의 속력을 바꿔 보세요. 두 차가 딱 멈추는 짝은 몇 가지나 있을까요?',
        s: {va: 4, vb: 4}, b: {va: 4, vb: 1}, ui: {run: 1, sum: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '부딪쳐 튕겨 나온 수레.<br>주황 수레의 속도는?', p: '1 kg인 파란 수레가 4 m/s로 달려가 멈춰 있던 3 kg 주황 수레에 부딪쳤어요. 파란 수레는 왼쪽으로 2 m/s로 튕겨 나왔어요.',
            s: {va: 4, vb: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {track: 1}, after: {track: 2}, then: m => { m.t = 0; }, ask: ['약 0.7 m/s', '약 1.3 m/s', '2 m/s'], ok: 2,
            yes: '맞았어요. 2 m/s예요', yp: '처음 운동량은 1 × 4 = +4예요. 튕겨 나온 파란 수레는 −2이니 주황 수레가 +6이어야 합이 +4로 같아요. 6 ÷ 3 = 2 m/s예요.',
            why: ['파란 수레가 튕겨 나온 방향을 보세요. 왼쪽으로 가면 운동량은 −2예요.', '파란 수레가 멈췄을 때의 값이에요. 파란 수레는 뒤로 튕겨 나왔어요.', ''],
          },
          {
            h: '두 차가 그 자리에<br>딱 멈추게 해 보세요', p: '300 kg인 주황 차가 4 m/s로 와요. 200 kg인 파란 차는 얼마나 빨라야 할까요?',
            s: {va: 2, vb: 4}, b: {va: 2, vb: 4}, act: 'va', show: [], fix: ['vb'], ui: {near: 1, wait: 1}, btn: '출발', throw: m => { m.ui.near = 0; m.ui.run = 1; m.t = 0; return 3; }, after: {run: 1, near: 0, wait: 0, sum: 1},
            ok: m => m.s.va === 6, yes: '맞았어요. 6 m/s예요', yp: '주황 차의 운동량은 300 × 4 = 1200이에요. 200 kg으로 1200을 만들려면 1200 ÷ 200 = 6 m/s가 되어야 해요.',
            no: ({s}) => `운동량이 ${num(pa(s))}이라 주황 차에 밀렸어요. 더 빨리 달려야 해요.`,
          },
          {
            h: '달리는 선수를 막으면<br>누가 밀릴까요?', p: '럭비 경기예요. 공을 든 60 kg 선수가 6 m/s로, 막으려는 100 kg 선수가 3 m/s로 마주 달려와 껴안았어요.',
            s: {va: 4, vb: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {rugby: 1}, after: {rugby: 2}, then: m => { m.t = 0; }, ask: ['100 kg 선수가 뒤로 밀린다', '60 kg 선수가 뒤로 밀린다', '그 자리에 멈춘다'], ok: 0,
            yes: '맞았어요.<br>가벼워도 빠르면 밀어내요', yp: '60 × 6 = 360, 100 × 3 = 300이에요. 합이 공을 든 선수 쪽으로 60 남아서 둘이 함께 60 ÷ 160 ≒ 0.4 m/s로 밀려가요.',
            why: ['', '질량만 비교했어요. 속력까지 곱해서 비교해 보세요.', '60 × 6과 100 × 3이 같은지 계산해 보세요.'],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo2(m), a = G.X0 + pa(m.s) * G.K, d = m.small ? 9 : 14;
      return [{id: 'va', x: a + d, y: G.y1, r: 30}, {id: 'vb', x: a + pb(m.s) * G.K - d, y: G.y1 + G.dy, r: 30}];
    },
    pull(m, id, x) {
      const G = geo2(m), d = m.small ? 9 : 14;
      if (id === 'va') m.set({va: clamp(round((x - d - G.X0) / G.K / MA), 0, 6)}, 'va');
      else m.set({vb: clamp(round((G.X0 + pa(m.s) * G.K - x - d) / G.K / MB), 0, 6)}, 'vb');
      m.t = 0;
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, G = geo2(m), {z, y, X0} = G, u = vm(s), aw = small ? 4 : 7;
      if (ui.track) return glider(g, w, h, m);
      if (ui.rugby) return rugby(g, w, h, m);
      const ceil = hall(g, w, h, m, G), LEAD = 1.2, cyc = LEAD + 3.4, run = ui.run && ui.wait !== 1;
      let t = run ? m.t % cyc - LEAD : -.62;
      if (still || m.hold) t = run ? 1 : -.62;
      if (run && 'wait' in ui) t = min(m.t - LEAD, 1.8);
      const lim = (G.W / 2 / z - 2.4), tt = min(t, 1.7, abs(u) > 0 ? lim / abs(u) : 9), far = 1.1;
      const xa = tt < 0 ? X0 - max(run ? 0 : far, -s.va * tt) * z : X0 + u * tt * z, xb = tt < 0 ? X0 + max(run ? 0 : far, -s.vb * tt) * z : X0 + u * tt * z, jolt = tt >= 0 ? max(0, 1 - tt * 3) : 0;
      bumper(g, xb, y, z, -1, ORAN, [1, 2], jolt, ceil); bumper(g, xa, y, z, 1, BLUE, [0], jolt, ceil);
      if (jolt > 0) for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; pen.line(g, [[xa + cos(a) * z * .3, y - z * .25 + sin(a) * z * .3], [xa + cos(a) * z * (.36 + (1 - jolt) * .5), y - z * .25 + sin(a) * z * (.36 + (1 - jolt) * .5)]], `rgba(240,180,60,${jolt.toFixed(2)})`, small ? 2 : 3.4); }
      const yy = y - 1.54 * z - (small ? 15 : 24), sp = z * .26;
      if (tt < 0) {
        const ca = xa - 1.1 * z, cb = xb + 1.2 * z;
        if (s.va) pen.arrow(g, ca - z * .3, yy, ca - z * .3 + s.va * sp + z * .2, yy, LC, aw); if (s.vb) pen.arrow(g, cb + z * .3, yy, cb + z * .3 - s.vb * sp - z * .2, yy, RC, aw);
        pen.chip(g, `${num(s.va)} m/s`, ca - z * .3 - 6, yy, fs, {al: 'right', c: LC, W: w}); pen.chip(g, `${num(s.vb)} m/s`, cb + z * .3 + 6, yy, fs, {al: 'left', c: RCT, W: w});
        if (ui.near || ui.wait) { pen.chip(g, '200 kg', ca, y + (small ? 13 : 24), fs, {c: MASS, W: w}); pen.chip(g, '300 kg', cb, y + (small ? 13 : 24), fs, {c: MASS, W: w}); }
      } else pen.chip(g, abs(u) < 1e-9 ? '멈춤' : `${u > 0 ? '오른쪽' : '왼쪽'}으로 ${trim(abs(u), 1)} m/s`, xa, yy, fs, {c: u > 0 ? LC : u < 0 ? RCT : GREY, W: w});
      if (ui.arrow) {
        /* 두 운동량을 0 에서 따로 */
        const y1 = G.y1 + G.dy * .35;
        pen.line(g, [[X0, y1 - G.dy * .5], [X0, y1 + G.dy * 1.5]], '#8b97a2', small ? 1.6 : 2.4, [5, 4]);
        [[pa(s), LC, LC, 0], [pb(s), RC, RCT, 1]].forEach(([v, c, ct, i]) => { const Y = y1 + i * G.dy, b = X0 + v * G.K; pen.arrow(g, X0, Y, b, Y, c, small ? 5 : 9); pen.text(g, signed(v), b + (v > 0 ? 8 : -8), Y, small ? 14 : 18, {al: v > 0 ? 'left' : 'right', c: ct, w: 600}); });
        pen.text(g, '오른쪽 +', w - (small ? 8 : 40), y1 + G.dy * 1.5, small ? 13 : 15, {al: 'right', c: GREY}); pen.text(g, '왼쪽 −', A.x0 + (small ? 8 : 20), y1 + G.dy * 1.5, small ? 13 : 15, {al: 'left', c: GREY});
      }
      if (ui.sum) line(g, m, G, [[pa(s), LC, LC, '파란 차'], [pb(s), RC, RCT, '주황 차']], sum(s), {pad: ui.k ? (small ? 20 : 28) : 0});
      if (ui.k) for (const k of head.knobs(m)) pen.knob(g, k.x, k.y, k.id === 'va' ? LC : RC, 'x', m.hot === k.id || m.hold === k.id, small ? 10 : 13);
    },
  };

  /* 문제: 튕겨 나온 수레. 공기를 뿜어 마찰을 없앤 길 */
  const glider = (g, w, h, m) => {
    const {A, small, fs, ui} = m, G = geo2(m), {W, X0} = G, y = A.y0 + G.H * (small ? .46 : .46), z = W / 15, on = ui.track === 2, q = small ? 1.5 : 1.25, aw = small ? 4 : 7;
    pen.fade(g, 0, 0, w, h, '#eaf2f8', '#fbfcfd');
    /* 칠판과 책상 */
    pen.box(g, A.x0 + W * .1, A.y0 - (small ? 4 : 6), W * .8, y - A.y0 - z * 1.5, 6, '#dbe8e2');
    const ty = y + z * .75; pen.box(g, 0, ty, w, small ? 7 : 14, 0, '#d9b88c'); pen.fade(g, 0, ty + (small ? 7 : 14), w, h, '#f1e6d6', '#fbf7f0');
    pen.box(g, A.x0 + W * .03, y, W * .94, z * .42, 3, '#aeb9c4'); pen.box(g, A.x0 + W * .03, y, W * .94, z * .1, 2, '#d3dbe2');
    for (const a of [.1, .9]) pen.area(g, [[A.x0 + W * a - z * .1, y + z * .42], [A.x0 + W * a + z * .1, y + z * .42], [A.x0 + W * a + z * .4, ty], [A.x0 + W * a - z * .4, ty]], '#8b97a2');
    for (let i = 0; i < 46; i++) pen.dot(g, A.x0 + W * (.05 + i * .02), y + z * .22, small ? .9 : 1.6, '#6f7d89');
    veil(g, m, h, '250,252,253');
    const LEAD = .9, t = on ? (still ? 1.1 : m.t % 4.2 - LEAD) : -.6, tt = min(t, 1.35);
    const xa = X0 + (tt < 0 ? 4 : -2) * tt * z * .82, xb = X0 + (tt < 0 ? 0 : 2 * tt) * z * .82, sq = abs(t) < .12 ? .5 : 1;
    const cart = (x, d, c, n) => at(g, x, y, z * q, 0, () => {
      g.scale(d, 1);
      pen.line(g, Array.from({length: 7}, (_, i) => [-.34 + i * .055 * sq, -.27 + (i % 2 ? .07 : -.07)]), '#7c8995', .035); pen.line(g, [[-.34 + .33 * sq, -.4], [-.34 + .33 * sq, -.14]], '#5d6a76', .05);
      pen.area(g, [[-1.6, .06], [-.34, .06], [-.34, -.42], [-.52, -.52], [-1.42, -.52], [-1.6, -.42]], c[0]); pen.line(g, [[-1.5, -.14], [-.44, -.14]], c[1], .05);
      for (let i = 0; i < n; i++) { pen.box(g, -1.3, -.76 - i * .23, .66, .2, .04, '#8d98a3'); pen.box(g, -1.02, -.76 - i * .23, .1, .2, 0, '#6e7a85'); }
    });
    cart(xb + z * .02, -1, ORAN, 3); cart(xa, 1, BLUE, 1);
    const ya = y - z * q * 1.18 - (small ? 10 : 16), yb = y - z * q * 1.55 - (small ? 10 : 18), ca = xa - z * q * .95, cb = xb + z * q * .95;
    if (t < 0) { pen.arrow(g, ca - z * .6, ya, ca + z * 1.3, ya, LC, aw); pen.chip(g, '4 m/s', ca - z * .6 - 6, ya, fs, {al: 'right', c: LC, W: w}); pen.chip(g, '멈춤', cb, yb, fs, {c: GREY, W: w}); }
    else { pen.arrow(g, ca + z * .3, ya, ca - z * .75, ya, LC, aw); pen.chip(g, '2 m/s', ca - z * .75 - 6, ya, fs, {al: 'right', c: LC, W: w}); pen.arrow(g, cb - z * .3, yb, cb + z * .75, yb, RC, aw); pen.chip(g, '2 m/s', cb + z * .75 + 6, yb, fs, {al: 'left', c: RCT, W: w}); }
    if (!on) { pen.chip(g, '1 kg', ca, ty + (small ? 24 : 40), fs, {c: MASS, W: w}); pen.chip(g, '3 kg', cb, ty + (small ? 24 : 40), fs, {c: MASS, W: w}); return; }
    /* 부딪친 뒤의 두 운동량을 이으면 처음의 +4 */
    const K = W * .05, y1 = ty + (small ? 24 : 48), dy = small ? 26 : 44, o = X0 - K * 1.5, a2 = small ? 5 : 9, px = small ? 13 : fs;
    pen.line(g, [[o, y1 - dy * .5], [o, y1 + dy * 1.6]], '#8b97a2', small ? 1.6 : 2.4, [5, 4]);
    pen.arrow(g, o, y1, o + 4 * K, y1, C.ink, a2); pen.text(g, '부딪치기 전 +4', o + 4 * K + 8, y1, px, {al: 'left', w: 600});
    if (t < 0) return;
    pen.arrow(g, o, y1 + dy, o - 2 * K, y1 + dy, LC, a2); pen.text(g, '−2', o - 2 * K - 8, y1 + dy, px, {al: 'right', c: LC, w: 600});
    pen.arrow(g, o - 2 * K, y1 + dy * (small ? 1.5 : 1.42), o + 4 * K, y1 + dy * (small ? 1.5 : 1.42), RC, a2); pen.text(g, '+6', o + 4 * K + 8, y1 + dy * (small ? 1.5 : 1.42), px, {al: 'left', c: RCT, w: 600});
    pen.line(g, [[o + 4 * K, y1], [o + 4 * K, y1 + dy * 1.42]], 'rgba(90,105,120,.5)', 1.4, [3, 3]);
  };

  /* 문제: 마주 달려오는 두 럭비 선수 */
  const player = (g, x, y, z, d, size, c, ph, o = {}) => {
    const {lean = .3, ball, hug} = o;
    g.save(); g.translate(x, y); g.scale(z * d * size, z * size);
    oval(g, 0, .02, .42, .05, 'rgba(40,70,30,.25)');
    const fat = size > 1 ? 1.22 : 1, hip = [-.05, -.88], sh = [hip[0] + sin(lean) * .5, hip[1] - cos(lean) * .48], sk = c[2];
    const leg = (i, q) => { const a = sin(ph + PI * i) * .42, l = max(0, cos(ph + PI * i)) * .26, f = [a - .02, -.06 - l], k = joint(hip, f, .44, .43, -1); pen.line(g, [hip, [mix(hip[0], k[0], .6), mix(hip[1], k[1], .6)]], '#f4f6f8', .2 * fat); pen.line(g, [[mix(hip[0], k[0], .6), mix(hip[1], k[1], .6)], k, f], q ? sk : '#e0ae88', .125); pen.line(g, [[mix(k[0], f[0], .4), mix(k[1], f[1], .4)], f], c[1], .125); pen.line(g, [[f[0] - .03, f[1] + .02], [f[0] + .14, f[1] + .02]], '#26313b', .08); };
    const arm = (t, q) => { const s = [sh[0], sh[1] + .06], e = joint(s, t, .3, .29, t[0] < s[0] ? -1 : 1); pen.line(g, [s, [mix(s[0], e[0], .7), mix(s[1], e[1], .7)]], c[0], .15); pen.line(g, [e, t], q ? sk : '#e0ae88', .09); pen.dot(g, ...t, .055, sk); };
    arm(hug ? [sh[0] + .5, sh[1] + .16] : ball ? [sh[0] - .3 * sin(ph), sh[1] + .42] : [sh[0] + .46, sh[1] + .02], 0);
    leg(1, 0); leg(0, 1);
    pen.line(g, [[hip[0], hip[1]], [sh[0], sh[1] + .1]], c[0], .3 * fat); pen.line(g, [[mix(hip[0], sh[0], .45) - .13, mix(hip[1], sh[1], .45)], [mix(hip[0], sh[0], .45) + .14, mix(hip[1], sh[1], .45) + .03]], '#fff', .07);
    const hx = sh[0] + .07, hy = sh[1] - .19; pen.line(g, [[sh[0] + .01, sh[1]], [hx - .01, hy + .1]], '#e0ae88', .1); pen.dot(g, hx, hy, .12, sk); g.beginPath(); g.arc(hx - .012, hy - .02, .13, PI * .75, PI * 1.92); g.closePath(); g.fillStyle = c[3]; g.fill(); pen.dot(g, hx + .07, hy, .016, '#26313b');
    if (ball) { oval(g, sh[0] + .17, sh[1] + .27, .17, .1, '#a85a2c', -.5); pen.line(g, [[sh[0] + .09, sh[1] + .31], [sh[0] + .25, sh[1] + .23]], '#fff', .018); arm([sh[0] + .27, sh[1] + .3], 1); }
    else arm(hug ? [sh[0] + .46, sh[1] + .3] : [sh[0] + .5, sh[1] + .16], 1);
    g.restore();
  };
  const rugby = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, y = A.y0 + H * (small ? .74 : .68), z = W / 7.6, X0 = A.x0 + W * .47, on = ui.rugby === 2, LEAD = .55, t = on ? (still ? 1.8 : m.t % 5 - LEAD) : -.36, aw = small ? 4 : 7;
    pen.fade(g, 0, 0, w, y, '#cfe6f8', '#f3f9fc');
    for (let i = 0; i < 16; i++) { const x = A.x0 + W * (i + .4) / 15.5, r = (small ? 10 : 24) * (1 + (i * 7 % 5) * .1); pen.dot(g, x, y - r * 1.7, r, i % 2 ? '#a9cfa0' : '#bcd9b0'); }
    pen.fade(g, 0, y - (small ? 14 : 34), w, h, '#a9d08c', '#8dc070');
    for (let i = -1; i < 9; i += 2) pen.area(g, [[A.x0 + W * i / 8 + 20, y - (small ? 14 : 34)], [A.x0 + W * (i + 1) / 8 + 20, y - (small ? 14 : 34)], [A.x0 + W * (i + 1) / 8 - 30, h], [A.x0 + W * i / 8 - 40, h]], 'rgba(255,255,255,.13)');
    /* 골대 */
    const gx = A.x0 + W * .9, gy = y - (small ? 14 : 34), k = small ? .42 : 1; for (const q of [-26, 26]) pen.line(g, [[gx + q * k, gy], [gx + q * k, gy - 150 * k]], '#fff', 5 * k); pen.line(g, [[gx - 26 * k, gy - 62 * k], [gx + 26 * k, gy - 62 * k]], '#fff', 5 * k);
    veil(g, m, h, '248,251,250');
    const RA = ['#3f7fd0', '#2f62a6', '#efc4a0', '#4a372b'], RB = ['#ec8a3c', '#c4650f', '#e6b48c', '#2f2822'], u = .375;
    const hit = t >= 0, sl = hit ? u * min(t, 3) * z : 0, xa = hit ? X0 - z * .34 + sl : X0 - z * .34 + 6 * t * z * .62, xb = hit ? X0 + z * .36 + sl : X0 + z * .36 - 3 * t * z * .62;
    player(g, xb, y, z, -1, 1.09, RB, hit ? 1.1 + t * 1.6 : m.t * 7, {hug: hit, lean: hit ? .38 : .3}); player(g, xa, y, z, 1, .95, RA, hit ? .6 + t * 2 : m.t * 11, {ball: 1, lean: hit ? .42 : .28});
    const yy = y - 1.9 * z - (small ? 4 : 0);
    if (!hit) { pen.arrow(g, xa - z * .3, yy, xa + z * .9, yy, LC, aw); pen.chip(g, '60 kg, 6 m/s', xa + z * .1, yy - (small ? 17 : 28), fs, {c: LC, W: w}); pen.arrow(g, xb + z * .3, yy, xb - z * .3, yy, RC, aw); pen.chip(g, '100 kg, 3 m/s', xb + z * (small ? .5 : .2), yy - (small ? 17 : 28), fs, {c: RCT, W: w}); }
    else {
      const K = W * .3 / 360, Y = y + (small ? 17 : 50), c = X0, d = small ? 22 : 34;
      pen.arrow(g, c, Y, c + 360 * K, Y, LC, small ? 5 : 9); pen.text(g, '+360', c + 360 * K + 8, Y, fs, {al: 'left', c: LC, w: 600}); pen.arrow(g, c + 360 * K, Y + d, c + 60 * K, Y + d, RC, small ? 5 : 9); pen.text(g, '−300', c + 360 * K + 8, Y + d, fs, {al: 'left', c: RCT, w: 600});
      pen.line(g, [[c, Y - d * .5], [c, Y + d * 1.5]], '#fff', small ? 2 : 3, [5, 4]); pen.chip(g, '합 +60', c - 10, Y + d * .5, fs, {al: 'right', c: LC, W: w});
      pen.arrow(g, (xa + xb) / 2 - z * .1, yy, (xa + xb) / 2 + z * .45, yy, LC, aw); pen.chip(g, '약 0.4 m/s', (xa + xb) / 2 + z * .15, yy - (small ? 16 : 28), fs, {c: LC, W: w});
    }
  };

  Flow.add('P13-02', {parts: [join, head]});
})();
