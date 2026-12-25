/* A1-09 상대 운동: 함께 떨어지는 공과 사과, 비탈을 미끄러지는 썰매에서 쏜 공. 보는 곳을 바꾸면 길이 달라진다.
   계산은 A1-09-model.js (g = 10 m/s², 공기 저항 없음) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.A1_09;
  const {min, max, abs, round, PI, sin, cos, sqrt, hypot, atan2} = Math, RAD = PI / 180;
  const BALL = C.blue, APPLE = C.red, SEEN = C.plum, TIME = '#46596a', DROP = C.orange, SPOT = '#3a6b52';
  const card = (g, x, y, w, h) => {
    g.save();
    g.shadowColor = 'rgba(30,50,60,.2)';
    g.shadowBlur = 12;
    g.shadowOffsetY = 3;
    pen.box(g, x, y, w, h, 11, 'rgba(255,255,255,.96)');
    g.restore();
  };
  /* 사람: 발은 (x, y), 키 s. 팔은 dir 쪽으로 뻗는다 (0 이면 내린다) */
  const kid = (g, x, y, s, c, dir) => {
    const L = (a, b, k, wd) => pen.line(g, [[x + a[0] * s, y - a[1] * s], [x + b[0] * s, y - b[1] * s]], k, wd * s);
    L([-.09, .02], [-.05, .38], '#34506e', .11);
    L([.09, .02], [.05, .38], '#34506e', .11);
    pen.box(g, x - .14 * s, y - .7 * s, .28 * s, .37 * s, .08 * s, c);
    if (dir) L([dir * .06, .62], [dir * .36, .66], '#f0c39c', .08); else { L([-.13, .64], [-.2, .42], '#f0c39c', .07); L([.13, .64], [.2, .42], '#f0c39c', .07); }
    pen.dot(g, x, y - .82 * s, .12 * s, '#f0c39c');
    g.beginPath(); g.arc(x, y - .84 * s, .125 * s, PI, 0); g.fillStyle = '#4b3526'; g.fill();
  };

  /* ── 1. 떨어지는 사과 ── */
  const AT = [6, 8], AIM = atan2(8, 6) / RAD, FALL = sqrt(1.6), SLOW = .45;
  const meet = s => 10 / s.v, hits = s => meet(s) <= FALL + 1e-9;
  const vel = s => [s.v * cos(s.ang * RAD), s.v * sin(s.ang * RAD)];
  const ballAt = (s, t) => { const v = vel(s); return M.posAt([0, 0], v, min(t, M.groundTime(0, v[1]))); };
  const appleAt = t => [AT[0], max(0, AT[1] - M.freeDrop(t))];
  const seen = s => { const t = min(meet(s), FALL), v = vel({v: s.v, ang: AIM}); return s.w ? s.v : hypot(v[0], v[1] - 10 * t); };
  const geo = m => {
    const {w, h, A, small} = m, gy = h - (small ? 24 : 44), k = min((gy - A.y0 - (small ? 12 : 16)) / 8.9, (w - A.x0 - (small ? 170 : 380)) / 6.4), x0 = A.x0 + (small ? 34 : 74);
    return {k, gy, x0, X: x => x0 + x * k, Y: (y, u = 0) => gy - (small ? 12 : 22) - (y + u) * k, cx: x0 + 6 * k + (small ? 66 : 150)};
  };
  const apple = (g, x, y, r, al = 1) => {
    g.save();
    g.globalAlpha *= al;
    g.fillStyle = '#d8382f';
    g.beginPath(); g.arc(x - r * .38, y, r * .78, 0, 7); g.arc(x + r * .38, y, r * .78, 0, 7); g.fill();
    g.beginPath(); g.ellipse(x, y + r * .3, r * .84, r * .7, 0, 0, 7); g.fill();
    pen.line(g, [[x, y - r * .5], [x + r * .12, y - r * 1.15]], '#6b4526', max(1.6, r * .16));
    g.fillStyle = '#4f9a3f';
    g.beginPath(); g.ellipse(x + r * .52, y - r * .98, r * .42, r * .2, -.45, 0, 7); g.fill();
    pen.dot(g, x - r * .48, y - r * .3, r * .2, 'rgba(255,255,255,.65)');
    g.restore();
  };
  /* u 는 사과에 붙은 카메라 때문에 세상이 올라간 높이 (m) */
  const orchard = (g, w, h, G, u, small) => {
    const {X, Y, k} = G, y0 = Y(0, u) + (small ? 12 : 22);
    pen.fade(g, 0, 0, w, h, '#cfe8f9', '#fbfaf0');
    pen.dot(g, w - (small ? 26 : 90), y0 - 7.2 * k, small ? 12 : 26, 'rgba(255,214,110,.75)');
    pen.area(g, [[0, y0], [0, y0 - k * 1.1], [w * .3, y0 - k * 2], [w * .55, y0 - k * .9], [w * .8, y0 - k * 1.8], [w, y0 - k], [w, y0]], '#d5e7c4');
    g.fillStyle = '#b6d58d';
    g.fillRect(0, y0, w, h - y0 + 5);
    g.fillStyle = '#98bf6d';
    g.fillRect(0, y0, w, small ? 3 : 5);
    for (let i = 0; i < 26; i++) { const x = (i * 97.3) % w, y = y0 + 12 + (i * 53) % 260; if (y < h + 8) pen.line(g, [[x, y], [x + 3, y - 7]], 'rgba(90,130,60,.4)', 1.8); }
    /* 사과나무 */
    const B = '#8a6242', tx = 7.75, q = (x, y) => [X(x), Y(y, u)];
    pen.area(g, [[X(tx - .24), y0], [X(tx - .15), Y(6.4, u)], [X(tx + .15), Y(6.4, u)], [X(tx + .26), y0]], B);
    pen.line(g, [q(tx, 6.2), q(7, 7.9), q(5.85, 8.62)], B, k * .13);
    pen.line(g, [q(tx, 6), q(8.6, 7.6)], B, k * .14);
    for (const [x, y, r, c] of [[8.7, 7.7, .95, '#6fa553'], [7.9, 7.1, .85, '#5f9647'], [7.75, 8.1, .92, '#78b05b'], [7.05, 7.75, .66, '#6fa553'], [8.5, 7, .7, '#69a04e'], [6.5, 8.45, .4, '#78b05b'], [5.7, 8.62, .27, '#6fa553']]) pen.dot(g, ...q(x, y), r * k, c);
    for (const [x, y] of [[8.9, 7.9], [8.1, 7.3], [7.5, 8.3], [8.6, 7]]) apple(g, ...q(x, y), k * .15);
    pen.line(g, [q(6, 8.5), q(6, 8.12)], '#6b4526', small ? 1.5 : 2.4);
  };
  const cannon = (g, G, ang, u, small) => {
    const {X, Y, k} = G, x = X(0), y = Y(0, u), s = k * .52, a = ang * RAD;
    g.save();
    g.translate(x, y);
    g.rotate(-a);
    pen.box(g, -s * .85, -s * .42, s * 1.0, s * .84, s * .36, '#3d4b59');
    pen.box(g, -s * .3, -s * .34, s * 1.5, s * .68, s * .1, '#4c5d6e');
    pen.box(g, s * 1.02, -s * .43, s * .24, s * .86, s * .07, '#2f3b47');
    g.restore();
    const wy = y + (small ? 12 : 22) - s * .5;
    pen.dot(g, x - s * .1, wy, s * .52, '#7a5230');
    pen.dot(g, x - s * .1, wy, s * .38, '#c89560');
    for (let i = 0; i < 3; i++) pen.line(g, [[x - s * .1 + cos(i * 1.05) * s * .4, wy + sin(i * 1.05) * s * .4], [x - s * .1 - cos(i * 1.05) * s * .4, wy - sin(i * 1.05) * s * .4]], '#7a5230', s * .09);
    pen.dot(g, x - s * .1, wy, s * .11, '#7a5230');
  };
  /* 같은 순간의 두 속도를 꼬리에서 모아 뺀다 */
  const subtract = (g, m, G, vb, va) => {
    const {small, w, A} = m, W = small ? 132 : 262, H = small ? 150 : 270, x = min(w - W - (small ? 6 : 26), G.cx + (small ? 0 : 6)), y = A.y0 + (small ? 7 : 12), q = small ? 5.1 : 9.4, px = small ? 13 : 15, aw = small ? 3.4 : 5.4, X = x + (small ? 37 : 56), Y0 = y + (small ? 24 : 40) + 8 * q;
    card(g, x, y, W, H);
    pen.text(g, small ? '공 − 사과' : '공의 속도 − 사과의 속도', x + (small ? 10 : 16), y + (small ? 12 : 20), px, {al: 'left', halo: 0, c: C.soft});
    const b = [X + vb[0] * q, Y0 - vb[1] * q], a = [X, Y0 - va[1] * q];
    pen.line(g, [[X, Y0], [X + 6 * q, Y0 - 8 * q]], 'rgba(160,58,148,.22)', aw);
    if (abs(va[1]) > .3) pen.arrow(g, X, Y0, ...a, APPLE, aw);
    pen.arrow(g, X, Y0, ...b, BALL, aw);
    pen.arrow(g, ...a, ...b, SEEN, aw + .8);
    pen.text(g, '공', b[0] + (small ? 11 : 16), (b[1] + Y0) / 2 - (small ? 3 : 6), px, {c: BALL, w: 600});
    if (abs(va[1]) > 1.5) pen.text(g, '사과', X - (small ? 5 : 8), (a[1] + Y0) / 2, px, {al: 'right', c: APPLE, w: 600});
    if (abs(va[1]) > 2) pen.text(g, small ? '차이' : '보이는 속도', (a[0] + b[0]) / 2 + (small ? 11 : 16), (a[1] + b[1]) / 2 + (small ? 8 : 12), px, {al: 'left', c: SEEN, w: 600});
    pen.dot(g, X, Y0, small ? 2.8 : 4, C.ink);
  };
  /* 마주 던진 두 공 */
  const face = (g, w, h, m, on) => {
    const {A, small, fs} = m, gy = h - (small ? 16 : 32), k = min((w - A.x0 - (small ? 56 : 120)) / 30, (gy - A.y0 - (small ? 40 : 70)) / 11.25), x0 = A.x0 + (w - A.x0 - 30 * k) / 2, y1 = gy - 11.25 * k, X = x => x0 + x * k, t = on ? (still ? 1.5 : min(1.5, m.t * SLOW * 1.2 % 2.4)) : 0, d = M.freeDrop(t), r = small ? 6 : 10, s = small ? 27 : 50;
    pen.fade(g, 0, 0, w, h, '#cfe8f9', '#fbfaf0');
    g.fillStyle = '#b6d58d';
    g.fillRect(0, gy, w, h);
    g.fillStyle = '#98bf6d';
    g.fillRect(0, gy, w, small ? 3 : 5);
    [[X(0), -1, '#e2a23b'], [X(30), 1, '#4d86c9']].forEach(([x, dir, c]) => {
      const W = small ? 22 : 46, a = x + dir * W * .62;
      for (const q of [-.42, .42]) pen.line(g, [[a + q * W, y1 + s * .62], [a + q * W * 1.15, gy]], '#8a6242', small ? 3 : 6);
      for (let y = y1 + s * .62 + (small ? 16 : 34); y < gy - 6; y += small ? 18 : 38) pen.line(g, [[a - W * .46, y], [a + W * .46, y]], '#a77c56', small ? 2 : 4);
      pen.box(g, a - W * .62, y1 + s * .6, W * 1.24, small ? 4 : 8, 2, '#6f4c30');
      kid(g, a, y1 + s * .62, s, c, t > .06 ? 0 : -dir);
    });
    const path = f => pen.line(g, Array.from({length: 25}, (_, i) => { const u = t * i / 24; return [X(f(u)), y1 + M.freeDrop(u) * k]; }), 'rgba(60,80,105,.45)', small ? 2 : 3, [5, 5]);
    path(u => 8 * u); path(u => 30 - 12 * u);
    const a = [X(8 * t), y1 + d * k], b = [X(30 - 12 * t), a[1]];
    if (on) pen.line(g, [a, b], 'rgba(160,58,148,.55)', 2, [4, 4]);
    pen.ball(g, ...a, r, '#f0a33a');
    pen.ball(g, ...b, r, '#4d86c9');
    if (!on || t < .02) {
      pen.arrow(g, a[0] + r, a[1], a[0] + r + 8 * (small ? 4 : 7), a[1], BALL, small ? 3.4 : 5.4);
      pen.arrow(g, b[0] - r, b[1], b[0] - r - 12 * (small ? 4 : 7), b[1], BALL, small ? 3.4 : 5.4);
      pen.chip(g, '8 m/s', a[0] + r + 4 * (small ? 4 : 7), a[1] - (small ? 16 : 24), fs, {c: BALL});
      pen.chip(g, '12 m/s', b[0] - r - 6 * (small ? 4 : 7), b[1] - (small ? 16 : 24), fs, {c: BALL});
    }
    const yy = y1 + (small ? 62 : 118);
    if (!on) { pen.span(g, X(0) + (small ? 10 : 18), yy, X(30) - (small ? 10 : 18), yy, C.soft); pen.chip(g, '30 m', X(15), yy, fs, {c: C.ink}); }
    else if (t > 1.49) { const x = X(12); pen.line(g, [[x, y1], [x, gy - r]], DROP, small ? 2.4 : 4, [6, 5]); pen.chip(g, '11.25 m', x, (y1 + gy) / 2, fs, {c: C.orangeT}); pen.chip(g, '1.5초', x, gy - r - (small ? 16 : 26), fs, {c: TIME}); }
  };
  const fruit = {
    k: '떨어지는 사과', nick: '떨어지는 사과에서 본 공',
    s: {w: 0, v: 10, ang: AIM}, b: {w: 0, v: 10, ang: AIM}, act: 'w', cols: '1.15fr 1fr 1fr',
    n: {
      w: {i: 1, at: [0, 0], n: '보는 곳', opts: ['땅에서', '사과에서'], c: SPOT},
      v: {i: 1, at: [0, 1], n: '공을 쏘는 속력', u: 'm/s', d: 0, min: 5, max: 25, step: 1, x0: 5, c: BALL},
      a: {at: [1, 0], n: '보이는 공의 가속도', u: 'm/s²', c: DROP, t: C.orangeT, f: s => (s.w ? 0 : 10), e: s => (s.w ? '공 10 − 사과 10' : '공 10 − 땅 0'), plain: 1, tag: s => (s.w ? '곧은 길' : '휘는 길')},
      T: {at: [1, 1], n: '만날 때까지 시간', u: '초', d: 2, c: TIME, f: meet, e: s => `처음 거리 10 m ÷ ${tint(BALL, num(s.v) + ' m/s')}`},
      S: {at: [2, 0], n: '만날 때 보이는 속력', u: 'm/s', d: 1, c: SEEN, f: seen, e: s => (s.w ? '처음 속력 그대로' : '중력 때문에 달라져요'), plain: 1, tag: () => ''},
      d: {at: [2, 1], n: '그동안 떨어진 거리', u: 'm', d: 1, c: DROP, t: C.orangeT, f: s => M.freeDrop(meet(s)), e: s => `공도 사과도 ½ × 10 × ${tint(TIME, num(meet(s), 2))}²`, tag: s => (hits(s) ? '' : '땅이 먼저')},
    },
    l: [['w', 'a', '보는 사람의 가속도를 빼요'], ['v', 'T', '빠를수록 일찍'], ['a', 'S', '속도를 바꿔요'], ['T', 'S'], ['T', 'd', '함께 떨어져요']],
    claim({s}) {
      if (!hits(s)) return `${num(s.v)} m/s는 너무 느려서<br>만나기 전에 땅에 닿아요`;
      const t = trim(meet(s), 2);
      return s.w ? `사과에서 보면 공이 곧게 와서<br>${t}초 뒤에 닿아요` : `땅에서 보면 둘 다 떨어지다가<br>${t}초 뒤에 만나요`;
    },
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '쏘는 순간 사과가 떨어져요.<br>어디를 겨냥해야 맞을까요?', p: '공은 10 m/s로 나가고, 사과는 10 m 떨어진 가지에 달려 있어요. 공기 저항은 없어요.',
        s: {w: 0, v: 10}, act: 'v', show: [], fix: 1, ui: {pick: 1}, ask: ['가: 사과보다 위쪽', '나: 사과를 똑바로', '다: 사과보다 아래쪽'],
        a: {
          h: '똑바로 겨냥하면<br>맞아요', show: ['T', 'd'], ui: {},
          p: ['공이 휘어 떨어지는 만큼 위를 겨냥하고 싶지요. 그런데 사과도 똑같은 만큼 떨어져요. 그래서 똑바로 겨냥해야 만나요.', '맞아요. 공도 휘어 떨어지지만, 그동안 사과도 똑같은 만큼 떨어져요.', '사과가 떨어지니 아래를 겨냥하고 싶지요. 그런데 공도 똑같은 만큼 떨어져요. 그래서 똑바로 겨냥해야 만나요.'],
        },
      },
      {
        k: '함께', h: '중력은 공과 사과를<br>똑같이 끌어내려요', p: '중력이 없었다면 공은 점선을 따라 곧게 가고 사과는 그대로예요. 실제로는 둘 다 같은 시간에 같은 거리(주황 막대)만큼 내려와서, 잇는 선이 늘 나란해요.',
        s: {w: 0, v: 10}, act: 'v', show: ['T', 'd'], lit: ['v', 'T', 'd'], fix: 1, ui: {drop: 1},
      },
      {
        k: '사과에서', h: '사과에서 보면<br>공이 곧게 다가와요', p: '사과에 카메라를 붙였어요. 사과는 제자리에 있고 땅이 올라와요. 공은 휘지 않고 처음 속력 10 m/s 그대로 다가와요.',
        s: {w: 1, v: 10}, b: {w: 0, v: 10}, act: 'w', show: ['a', 'S', 'T'], lit: ['w', 'a', 'S'], fix: 1, ui: {},
      },
      {
        k: '빼기', h: '보는 사람의 속도를 빼면<br>보이는 속도예요', p: '공의 속도에서 사과의 속도를 빼 보세요. 둘 다 1초에 10 m/s씩 아래로 바뀌니, 빼고 나면 중력이 지워지고 처음 속도만 남아요.',
        s: {w: 0, v: 10}, act: 'w', show: ['a', 'S', 'T'], lit: ['w', 'a'], fix: 1, ui: {sub: 1},
      },
      {
        k: '합치기', h: '사과에서 때를 구하고<br>땅에서 자리를 구해요', p: '사과에서 보면 10 m 떨어진 공이 10 m/s로 와서 1초 뒤에 만나요. 땅에서 보면 그동안 5 m 떨어지니 3 m 높이예요.',
        s: {w: 0, v: 10}, act: 'v', lit: ['v', 'T', 'd'], fix: 1, ui: {place: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => fruit.claim(m), p: '보는 곳을 바꾸거나 파란 화살표의 끝을 끌어 속력을 바꿔 보세요. <b>만나는 때 = 처음 거리 ÷ 다가오는 속력</b>',
        s: {w: 1, v: 14}, b: {w: 0, v: 10}, ui: {k: 1, place: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '25 m/s로 빠르게 쏘면<br>언제, 어디서 만날까요?', p: '사과는 가로 6 m, 높이 8 m인 곳에 달려 있었어요. 대포에서 곧게 재면 10 m예요.',
            s: {w: 0, v: 25}, b: {w: 0, v: 10}, act: 'v', show: [], lit: ['v'], fix: 1, ui: {stop: 1}, after: {stop: 0, place: 1}, ask: ['0.4초 뒤, 높이 7.2 m', '0.4초 뒤, 높이 8 m', '1초 뒤, 높이 3 m'], ok: 0,
            yes: '맞았어요.<br>0.4초 뒤, 높이 7.2 m예요', yp: '10 ÷ 25 = 0.4초예요. 그동안 사과는 ½ × 10 × 0.4² = 0.8 m 떨어지니 8 − 0.8 = 7.2 m예요.',
            why: ['', '때는 맞았어요. 그동안 사과도 조금 떨어져요.', '10 m/s로 쏠 때의 답이에요. 더 빠르면 일찍 만나요.'],
          },
          {
            h: '사과를 맞히도록<br>대포를 돌려 보세요', p: '공은 10 m/s로 나가고, 쏘는 순간 사과가 떨어져요. 대포 앞의 동그라미를 끌어 방향을 맞추세요.',
            s: {w: 0, v: 10, ang: 30}, b: {w: 0, v: 10, ang: 30}, show: [], fix: 1, ui: {aim: 1, wait: 1}, btn: '쏘기', throw: m => { m.t = 0; return FALL / SLOW + .25; }, ok: m => abs(m.s.ang - AIM) < 2.6, after: {place: 1, aim: 0},
            yes: '맞혔어요', yp: '사과를 똑바로 겨냥했어요. 두 물체가 같은 중력을 받으면, 처음에 상대를 향한 속도가 끝까지 상대를 향해요.',
            no: ({s}) => `가장 가까울 때 ${num(M.missDistance(AT, vel(s)), 1)} m 비켜 갔어요. ${s.ang < AIM ? '조금 더 위로' : '조금 더 아래로'} 돌려 보세요.`,
          },
          {
            h: '사과를 똑바로 겨냥해<br>5 m/s로 느리게 쏘면?', p: '사과는 8 m 높이에서 떨어지기 시작해요.',
            s: {w: 0, v: 5}, b: {w: 0, v: 10}, act: 'v', show: [], lit: ['v'], fix: 1, ui: {stop: 1}, after: {stop: 0}, ask: ['공이 사과를 맞힌다', '공이 사과 위로 지나간다', '만나기 전에 땅에 닿는다'], ok: 2,
            yes: '맞았어요.<br>땅에 먼저 닿아요', yp: '만나려면 10 ÷ 5 = 2초가 필요해요. 그런데 사과는 약 1.3초면 땅에 닿아요. 방향이 맞아도 시간이 모자라면 만나지 못해요.',
            why: ['방향은 맞아요. 만나는 데 걸리는 2초 동안 사과는 몇 m 떨어질까요?', '공과 사과는 똑같이 떨어져요. 위로 지나갈 수 없어요.', ''],
          },
          {
            h: '마주 던진 두 공이 만나려면<br>몇 m보다 높아야 할까요?', p: '30 m 떨어진 두 사람이 같은 높이에서 8 m/s와 12 m/s로 서로를 향해 수평으로 던져요. 땅에 닿기 전에 만나야 해요.',
            s: {w: 0, v: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {face: 1}, after: {face: 2}, ask: ['11.25 m', '15 m', '31.25 m'], ok: 0,
            yes: '맞았어요. 11.25 m예요', yp: '서로 8 + 12 = 20 m/s로 다가오니 30 ÷ 20 = 1.5초 뒤에 만나요. 그동안 ½ × 10 × 1.5² = 11.25 m 떨어져요. 서로를 향해 던지면 땅에 닿기 전에는 반드시 만나요.',
            why: ['', '1.5초 뒤의 속력 15 m/s와 헷갈렸어요. 떨어진 거리는 평균 속력으로 구해요.', '12 m/s만으로 시간을 구했어요. 상대가 다가오는 속력은 둘을 더한 값이에요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const {ui, s, small} = m, G = geo(m);
      if (ui.aim && ui.wait) { const l = small ? 58 : 104, a = s.ang * RAD; return [{id: 'ang', x: G.X(0) + cos(a) * l, y: G.Y(0) - sin(a) * l, r: 38}]; }
      if (!ui.k) return [];
      const l = s.v * (small ? 3.6 : 6.6) + (small ? 26 : 44), a = AIM * RAD;
      return [{id: 'v', x: G.X(0) + cos(a) * l, y: G.Y(0) - sin(a) * l, r: 38}];
    },
    pull(m, id, x, y) {
      const G = geo(m), dx = x - G.X(0), dy = G.Y(0) - y, {small} = m;
      if (id === 'ang') { m.s.ang = clamp(round(atan2(dy, max(1, dx)) / RAD * 2) / 2, 10, 85); m.dirty = true; return; }
      m.t = 0;
      m.set({v: clamp(round((dx * cos(AIM * RAD) + dy * sin(AIM * RAD) - (small ? 26 : 44)) / (small ? 3.6 : 6.6)), 5, 25)}, 'v');
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, G = geo(m), {X, Y, k} = G, aw = small ? 3.4 : 5.4, r = small ? 7 : 12, ra = small ? 9 : 16;
      if (ui.face) return face(g, w, h, m, ui.face === 2);
      const on = abs(s.ang - AIM) < 2.6, T = on && hits(s) ? meet(s) : FALL;
      let t = min(T, m.t * SLOW % (T + .6));
      if (still) t = T;
      if (ui.aim) t = ui.wait ? 0 : min(T, m.t * SLOW);
      if (ui.pick || ui.stop || m.hold) t = 0;
      const u = s.w ? M.freeDrop(min(t, FALL)) : 0, P = q => [X(q[0]), Y(q[1], u)], a = s.ang * RAD;
      orchard(g, w, h, G, u, small);
      if (ui.pick) {
        for (const [q, n] of [[62, '가'], [AIM, '나'], [44, '다']]) { const l = q === AIM ? 9.1 : 8.8, c = q === AIM ? 6.6 : 8, e = [X(l * cos(q * RAD)), Y(l * sin(q * RAD))]; pen.line(g, [[X(1.4 * cos(q * RAD)), Y(1.4 * sin(q * RAD))], e], '#5f7080', small ? 2 : 3.4, [7, 7]); pen.chip(g, n, X(c * cos(q * RAD)), Y(c * sin(q * RAD)), fs, {c: C.ink}); }
        apple(g, X(6), Y(8), ra);
        cannon(g, G, 0, 0, small);
        return;
      }
      /* 겨냥한 선 */
      const L = min(10, on ? 10 : 8.4), p = ballAt(s, t), q = appleAt(t);
      if (ui.aim && ui.wait) pen.line(g, [[X(0), Y(0)], [X(4.6 * cos(a)), Y(4.6 * sin(a))]], 'rgba(60,80,105,.5)', small ? 2 : 3, [6, 6]);
      else if (!s.w) pen.line(g, [[X(0), Y(0)], [X(L * cos(a)), Y(L * sin(a))]], 'rgba(60,80,105,.38)', small ? 2 : 3, [6, 6]);
      /* 지나온 길: 보는 곳에 따라 다르다 */
      const n = 40, way = Array.from({length: n + 1}, (_, i) => { const z = t * i / n, b = ballAt(s, z); return s.w ? [X(b[0]), Y(b[1] + M.freeDrop(z))] : P(b); });
      if (t > .02) pen.line(g, way, s.w ? SEEN : BALL, aw);
      const st = T / 5;
      if (!ui.sub) for (let z = 0; z < t - .02; z += st) {
        const b = ballAt(s, z), f = M.freeDrop(z);
        if (z > 0) pen.ball(g, X(b[0]), s.w ? Y(b[1] + f) : P(b)[1], r * .8, '#9db8dc');
        if (!s.w && !ui.drop) apple(g, X(6), Y(8 - f), ra * .85, .3);
      }
      /* 중력이 끌어내린 거리 */
      if (ui.drop && t > .02) {
        const f = M.freeDrop(t), z = vel(s), e = [X(z[0] * t), Y(z[1] * t)], lw = small ? 4 : 7;
        for (const tt of [.4, .7]) if (t > tt) { const b = ballAt(s, tt); pen.line(g, [P(b), [X(6), Y(8 - M.freeDrop(tt))]], 'rgba(60,80,105,.28)', 2); }
        pen.line(g, [e, P(p)], DROP, lw);
        const ax = X(6) + ra + (small ? 5 : 9);
        pen.line(g, [[ax, Y(8)], [ax, Y(8 - f)]], DROP, lw);
        pen.dot(g, ...e, r * .55, 'rgba(60,80,105,.6)');
        pen.line(g, [P(p), P(q)], 'rgba(60,80,105,.75)', 2.4);
        if (f > .7) { pen.chip(g, `${num(f, 1)} m`, ax + (small ? 7 : 13), (Y(8) + Y(8 - f)) / 2, fs, {al: 'left', c: C.orangeT}); pen.chip(g, `${num(f, 1)} m`, e[0] - (small ? 7 : 12), (e[1] + P(p)[1]) / 2, fs, {al: 'right', c: C.orangeT}); }
      }
      if (ui.sub) {
        const vb = M.velAt(vel(s), t), va = [0, -10 * t], q0 = (small ? 3.6 : 6.6), b = P(p), c = P(q);
        pen.arrow(g, ...b, b[0] + vb[0] * q0, b[1] - vb[1] * q0, BALL, aw);
        if (t > .04) pen.arrow(g, ...c, c[0], min(h - 4, c[1] - va[1] * q0), APPLE, aw);
        subtract(g, m, G, vb, va);
      }
      if (s.w && t > .1 && t < T - .02) { const b = P(p), z = vel(s), q0 = small ? 3 : 5; pen.arrow(g, ...b, b[0] + z[0] * q0, b[1] - z[1] * q0, SEEN, aw); }
      apple(g, ...P(q), ra);
      cannon(g, G, s.ang, u, small);
      if (t > .02) pen.ball(g, ...P(p), r, '#3f79cf');
      if (t >= T - .001 && on && hits(s) && !ui.sub) {
        const c = P(q);
        for (let i = 0; i < 9; i++) { const z = i * .698 + .2, R = ra * 1.35; pen.line(g, [[c[0] + cos(z) * R, c[1] + sin(z) * R], [c[0] + cos(z) * R * 1.45, c[1] + sin(z) * R * 1.45]], '#f0a21c', small ? 2.4 : 4); }
      }
      if (ui.place && t >= T - .001) {
        const f = min(8, M.freeDrop(T)), x = X(6) + ra + (small ? 9 : 16);
        if (!s.w) {
          pen.line(g, [[x, Y(8)], [x, Y(8 - f)]], DROP, small ? 3.4 : 6);
          if (f > .5) pen.chip(g, `${trim(f, 1)} m`, x + (small ? 6 : 11), (Y(8) + Y(8 - f)) / 2, fs, {al: 'left', c: C.orangeT});
          if (8 - f > .4) { const x2 = X(6) - ra - (small ? 7 : 12); pen.line(g, [[X(6), Y(8 - f) + ra + 5], [X(6), Y(0) + (small ? 10 : 20)]], 'rgba(60,80,105,.6)', 2, [5, 5]); if (8 - f > 2) pen.chip(g, `높이 ${trim(8 - f, 1)} m`, x2 - (small ? 0 : 2), Y((8 - f) * .4), fs, {al: 'right', c: C.ink}); }
        } else { const c = [(X(0) + X(6)) / 2, (Y(0) + Y(8)) / 2]; pen.chip(g, hits(s) ? '곧게 10 m' : '아직 못 닿음', c[0] - (small ? 10 : 20), c[1] - (small ? 14 : 22), fs, {al: 'right', c: SEEN}); }
        if (hits(s)) pen.chip(g, `${trim(T, 2)}초`, P(q)[0] + ra + (small ? 12 : 22), P(q)[1] - (s.w ? (small ? 0 : 0) : f > .5 ? -(small ? 13 : 20) : (small ? 13 : 22)), fs, {al: 'left', c: TIME});
      }
      if (s.w && m.A.y0 > 40) pen.fade(g, m.A.x0, 0, w, m.A.y0, 'rgba(207,232,249,.96)', 'rgba(207,232,249,.9)', 'rgba(207,232,249,0)');
      if (s.w && t > .15) { const y = Y(0, u) + (small ? 26 : 50); if (y < h - 8) pen.chip(g, '땅이 올라와요', G.cx + (small ? 52 : 90), y, fs, {c: SPOT, W: w}); }
      if (!small || !ui.sub) pen.chip(g, s.w ? '사과에서 본 모습' : '땅에서 본 모습', ui.sub ? G.cx + 137 : w - (small ? 10 : 30), ui.sub ? m.A.y0 + 306 : m.A.y0 + (small ? 18 : 22), fs, {al: ui.sub ? 'center' : 'right', c: s.w ? SEEN : SPOT, W: w});
      if (ui.k && (t < .05 || m.hot === 'v' || m.hold === 'v')) {
        const l = s.v * (small ? 3.6 : 6.6), e = small ? 26 : 44, c = cos(AIM * RAD), z = sin(AIM * RAD), y0 = Y(0);
        pen.arrow(g, X(0) + c * k * .7, y0 - z * k * .7, X(0) + c * (l + e - 14), y0 - z * (l + e - 14), BALL, aw);
      }
      if (ui.k) { const b = fruit.knobs(m)[0]; pen.knob(g, b.x, b.y, BALL, -AIM * RAD, m.hot === 'v' || m.hold === 'v', small ? 11 : 13); if (m.hold) pen.chip(g, `${num(s.v)} m/s`, b.x + (small ? 18 : 24), b.y + (small ? 12 : 18), fs, {al: 'left', c: BALL}); }
      if (ui.aim && ui.wait) { const b = fruit.knobs(m)[0]; pen.knob(g, b.x, b.y, C.ink, PI / 2 - a, m.hot === 'ang' || m.hold === 'ang', small ? 12 : 14); }
    },
  };

  /* ── 2. 비탈의 썰매 ── */
  const UP = C.orange, SLED = C.blue, deg = a => (a === 37 ? atan2(3, 4) / RAD : a), PRE = 1.05;
  const gp = s => M.gPerp(deg(s.al)), gl = s => M.gAlong(deg(s.al)), back = s => M.returnTime(s.v, deg(s.al)), slid = (s, t = back(s)) => gl(s) * t * t / 2;
  const geoB = m => {
    const {w, h, A, small} = m, H = h - A.y0 - (small ? 14 : 26), k = H / 15.2, z = still ? (m.ui.ride ? 1 : 0) : m.mem.z ?? (m.ui.ride ? 1 : 0);
    return {k: mix(k, small ? k * 1.55 : k * 1.5, z), z, x: mix(A.x0 + (small ? 34 : A.x0 < 30 ? 150 : 60), A.x0 + (w - A.x0) * .5, z), y: mix(A.y0 + 3.3 * k, h - (small ? 62 : 128), z)};
  };
  const pine = (g, x, y, s, rot) => {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    pen.box(g, -s * .06, -s * .2, s * .12, s * .24, 1, '#8a6242');
    for (const [a, b] of [[.12, .34], [.38, .27], [.62, .19]]) { pen.area(g, [[-s * b, -s * a], [s * b, -s * a], [0, -s * (a + .4)]], '#5c8f79'); pen.area(g, [[-s * b * .5, -s * (a + .2)], [s * b * .5, -s * (a + .2)], [0, -s * (a + .4)]], '#ffffff'); }
    g.restore();
  };
  const sledge = (g, x, y, s, rot) => {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    pen.line(g, [[-s * .5, -s * .05], [s * .42, -s * .05], [s * .56, -s * .12], [s * .6, -s * .24]], '#7a4a24', s * .07);
    for (const q of [-.34, .28]) pen.line(g, [[s * q, -s * .05], [s * q, -s * .2]], '#7a4a24', s * .06);
    pen.box(g, -s * .5, -s * .28, s, s * .11, s * .04, '#d8453b');
    /* 앉은 아이와 공을 쏘는 통 */
    pen.line(g, [[-s * .26, -s * .34], [s * .06, -s * .36], [s * .14, -s * .22]], '#34506e', s * .12);
    pen.box(g, -s * .38, -s * .68, s * .24, s * .38, s * .08, '#3b76b8');
    pen.dot(g, -s * .25, -s * .79, s * .12, '#f0c39c');
    g.beginPath(); g.arc(-s * .25, -s * .81, s * .13, PI, 0); g.fillStyle = '#e2a23b'; g.fill();
    pen.dot(g, -s * .25, -s * .96, s * .045, '#fff3d6');
    pen.line(g, [[-s * .22, -s * .56], [s * .1, -s * .5]], '#3b76b8', s * .08);
    pen.box(g, s * .09, -s * .6, s * .18, s * .34, s * .03, '#4c5d6e');
    pen.box(g, s * .06, -s * .64, s * .24, s * .08, s * .02, '#2f3b47');
    g.restore();
  };
  const ride = {
    k: '비탈의 썰매', nick: '비탈을 내려가는 썰매',
    s: {v: 8, al: 37}, b: {v: 4, al: 37}, act: 'v', cols: '1.1fr 1fr 1fr 1fr',
    n: {
      v: {i: 1, at: [0, 0], n: '비탈에 수직으로 쏘는 속력', u: 'm/s', d: 1, min: 4, max: 8, step: .5, c: UP, t: C.orangeT},
      al: {i: 1, at: [0, 1], n: '비탈의 기울기', u: '도', min: 0, max: 45, step: 1, c: '#46596a'},
      gp: {at: [1, 1], n: '비탈에 수직인 중력 몫', u: 'm/s²', d: 1, c: C.green, f: gp, e: s => `10 × cos ${tint('#46596a', num(s.al) + '°')}`},
      T: {at: [2, .5], n: '다시 닿는 시간', u: '초', d: 1, c: SEEN, f: back, e: s => `2 × ${tint(C.orangeT, num(s.v, 1))} ÷ ${tint(C.green, num(gp(s), 1))}`},
      S: {at: [3, .5], n: '그동안 미끄러진 거리', u: 'm', d: 1, c: SLED, f: slid, e: s => `½ × ${num(gl(s), 1)} × ${tint(SEEN, num(back(s), 1))}²`},
    },
    l: [['v', 'T', '세게 쏠수록 오래'], ['al', 'gp', '가파를수록 작아져요'], ['gp', 'T'], ['T', 'S', '썰매도 공도 함께']],
    touch(m) { m.t = 0; },
    claim({s}) {
      const t = num(back(s), 1);
      return s.al < 1 ? `평평한 곳에서는 제자리에서<br>${t}초 뒤에 받아요` : `${num(s.al)}도 비탈에서는<br>${t}초 뒤 썰매로 돌아와요`;
    },
    tick(m, e) { const z = m.ui.ride ? 1 : 0, q = m.mem.z ?? z; m.mem.z = abs(z - q) < .004 ? z : q + (z - q) * min(1, e * 4.5); },
    steps: [
      {
        k: '예상', h: '미끄러지는 썰매에서 쏜 공은<br>어디에 떨어질까요?', p: '썰매가 막 출발하는 순간 비탈에 수직으로 8 m/s로 쏘아요. 썰매는 마찰 없이 계속 미끄러져요.',
        s: {v: 8, al: 37}, show: [], fix: 1, ui: {start: 1}, ask: ['썰매보다 뒤쪽', '다시 썰매 위', '썰매보다 앞쪽'],
        a: {
          h: '다시 썰매 위로<br>떨어져요', show: ['T', 'S'], ui: {},
          p: ['썰매만 앞으로 가 버릴 것 같지요. 그런데 공도 중력 때문에 비탈 아래쪽으로 똑같이 빨라져요. 그래서 늘 썰매 바로 위에 있어요.', '맞아요. 공도 중력 때문에 비탈 아래쪽으로 썰매와 똑같이 빨라져요. 그래서 늘 썰매 바로 위에 있어요.', '공이 비탈 아래쪽으로 빨라지는 만큼 썰매도 똑같이 빨라져요. 그래서 공은 늘 썰매 바로 위에 있어요.'],
        },
      },
      {
        k: '나누기', h: '중력을 비탈에 맞춰<br>둘로 나눠요', p: '37도 비탈에서는 10 m/s²가 비탈과 나란한 6 m/s²와 비탈에 수직인 8 m/s²로 나뉘어요. 나란한 몫은 썰매도 공도 똑같이 받아요.',
        s: {v: 8, al: 37}, show: ['gp'], lit: ['al', 'gp'], fix: 1, ui: {split: 1},
      },
      {
        k: '썰매에서', h: '썰매에서 보면 공이<br>곧게 올라갔다 내려와요', p: '썰매에 카메라를 붙이면 비탈이 반듯해 보여요. 나란한 쪽은 똑같이 빨라져서 지워지고 수직인 쪽만 남아, 위로 던진 공과 같아요.',
        s: {v: 8, al: 37}, show: ['gp', 'T'], lit: ['v', 'al', 'gp', 'T'], fix: 1, ui: {ride: 1},
      },
      {
        k: '시간', h: '올라가는 데 1초,<br>내려오는 데 1초예요', p: '8 m/s로 쏜 공이 1초에 8 m/s씩 느려져요. 1초 뒤 썰매에서 가장 멀고, 다시 1초 뒤 돌아와요. 모두 2 × 8 ÷ 8 = 2초예요.',
        s: {v: 8, al: 37}, show: ['gp', 'T'], lit: ['v', 'gp', 'T'], fix: 1, ui: {ride: 1, clock: 1},
      },
      {
        k: '합치기', h: '그 2초 동안 썰매는<br>12 m 미끄러져요', p: '비탈과 나란한 쪽은 6 m/s²로 빨라지는 운동이에요. ½ × 6 × 2² = 12 m 아래에서 공을 다시 받아요.',
        s: {v: 8, al: 37}, fix: 1, ui: {len: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => ride.claim(m), p: '비탈 끝을 위아래로 끌거나 쏘는 속력을 바꿔 보세요. <b>시간 = 2 × 쏘는 속력 ÷ 수직인 중력 몫</b>',
        s: {v: 7, al: 25}, b: {v: 7, al: 0}, ui: {k: 1, len: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '30도 비탈에 수직으로 쏜 공은<br>언제 비탈에 다시 닿을까요?', p: '쏘는 속력은 5√3 m/s(약 8.7 m/s)예요. cos 30° = √3/2를 써 보세요.',
            s: {v: 8, al: 30}, b: {v: 8, al: 30}, show: [], lit: [], keep: 1, fix: 1, ui: {root: 1, start: 1}, after: {start: 0}, ask: ['1초 뒤', '√3초 뒤', '2초 뒤'], ok: 2,
            yes: '맞았어요. 2초 뒤예요', yp: '비탈에 수직인 중력 몫은 10 × √3/2 = 5√3 m/s²예요. 그래서 2 × 5√3 ÷ 5√3 = 2초예요. 비탈에 축을 맞췄으면 속도도 중력도 모두 그 축으로 나눠요.',
            why: ['비탈에서 가장 멀어지는 때예요. 돌아오려면 그만큼 더 걸려요.', '중력 10 m/s²를 그대로 썼어요. 비탈에 수직인 몫만 써야 해요.', ''],
          },
          {
            h: '비탈 아래쪽으로도 밀어 쏘면<br>떠 있는 시간은 어떻게 될까요?', p: '수직인 속력 8 m/s는 그대로 두고, 비탈 아래쪽으로 3 m/s를 더해요.',
            s: {v: 8, al: 37}, b: {v: 8, al: 37}, show: [], lit: [], keep: 1, fix: 1, ui: {extra: 1, start: 1}, after: {start: 0}, ask: ['짧아진다', '그대로다', '길어진다'], ok: 1,
            yes: '맞았어요. 그대로 2초예요', yp: '나란한 속력은 어디에 닿는지만 바꿔요. 언제 닿는지는 수직인 속력과 수직인 중력 몫이 정해요. 공은 썰매보다 3 × 2 = 6 m 앞에 떨어져요.',
            why: ['더 멀리 가지만 비탈에서 멀어지고 가까워지는 빠르기는 그대로예요.', '', '더 멀리 떨어지니 오래 걸릴 것 같지요. 비탈에 수직인 쪽만 따로 보세요.'],
          },
          {
            h: '1.5초 뒤에 돌아오도록<br>쏘는 속력을 맞추세요', p: '비탈은 37도예요. 비탈에 수직인 중력 몫은 8 m/s²예요.',
            s: {v: 4, al: 37}, b: {v: 4, al: 37}, show: [], fix: ['al'], ui: {goal: 1, wait: 1}, btn: '쏘기', throw: m => { m.t = 0; return back(m.s) / .7 + .3; }, ok: m => abs(m.s.v - 6) < .2, after: {len: 1},
            yes: '맞았어요. 6 m/s예요', yp: '올라가는 데 절반인 0.75초가 걸려요. 1초에 8 m/s씩 느려지니 8 × 0.75 = 6 m/s로 쏘면 돼요.',
            no: ({s}) => `${num(back(s), 1)}초 뒤에 돌아왔어요. ${s.v < 6 ? '더 세게 쏘아 보세요.' : '조금 약하게 쏘아 보세요.'}`,
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geoB(m), a = deg(m.s.al) * RAD, l = min((m.w - G.x - (m.small ? 26 : 60)) / max(.5, cos(a)), 15.5 * G.k);
      return [{id: 'al', x: G.x + cos(a) * l, y: G.y + sin(a) * l, r: 42}];
    },
    pull(m, id, x, y) { const G = geoB(m); m.t = 0; m.set({al: clamp(round(atan2(y - G.y, max(1, x - G.x)) / RAD), 0, 45)}, 'al'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, S = ui.root ? {v: 5 * sqrt(3), al: 30} : s, al = deg(S.al), a = al * RAD, {k, z, x: x0, y: y0} = geoB(m), rot = -a * z, T = back(S), aw = small ? 3.4 : 5.4, r = small ? 6.5 : 11;
      let t = min(T, m.t * .7 % (T + .9));
      if (still) t = T;
      if (ui.goal && !ui.wait) t = min(T, m.t * .7);
      if (ui.start || ui.wait || m.hold) t = 0;
      if (ui.split) t = T * .36;
      const cam = z * slid(S, t), R = [cos(rot), sin(rot)];
      /* 세상 좌표(오른쪽, 아래쪽, m)를 화면으로. 썰매를 따라가면 비탈이 반듯해지도록 함께 돌린다 */
      const W = (x, y) => { const X = x - cam * cos(a), Y = y - cam * sin(a); return [x0 + k * (X * R[0] - Y * R[1]), y0 + k * (X * R[1] + Y * R[0])]; };
      const P = (l, n) => W(l * cos(a) + n * sin(a), l * sin(a) - n * cos(a));
      pen.fade(g, 0, 0, w, h, '#cfe3f6', '#f7fbff');
      for (let i = 0; i < 24; i++) pen.dot(g, (i * 113.7 + m.t * 5) % w, (i * 71.3 + m.t * 16) % h, small ? 1.4 : 2.4, 'rgba(255,255,255,.95)');
      /* 비탈 뒤의 나무 */
      for (const q of [6.2, 9.4, 13.2, 17, 21.5]) pine(g, ...P(q, .05), (small ? 1.9 : 2) * k * (1 + (q * 7 % 3) * .12), rot);
      /* 눈 덮인 비탈. 왼쪽 끝은 낭떠러지라서 글 뒤로는 하늘만 보인다 */
      const top = -1.9, tx = top * cos(a), ty = top * sin(a), low = W(70 * cos(a), 90);
      pen.area(g, [W(tx, ty), P(70, 0), low, W(tx - 2.4, 90)], '#eaf1f9');
      pen.area(g, [W(tx, ty), W(tx + .5, ty + 2.6), W(tx + .1, ty + 5), W(tx + .8, ty + 8), W(tx + .3, ty + 12), W(tx + .6, 90), W(tx - 2.4, 90)], '#d3e0ee');
      pen.area(g, [W(tx, ty), P(70, 0), P(70, -.4), W(tx + .1, ty + .7)], '#ffffff');
      pen.line(g, [W(tx - 1, 40), W(tx, ty), P(70, 0)], '#b9cbdf', small ? 2 : 3);
      const vq = ui.extra ? 3 : 0, l = slid(S, t), n = max(0, M.inclinePos(0, S.v, al, t).n), sl = P(l, 0), size = 2.1 * k, B = P(l + vq * t, n + PRE);
      /* 지나온 길 */
      const path = (V, c, dash) => pen.line(g, Array.from({length: 31}, (_, i) => { const u = (dash ? T : t) * i / 30, q = M.inclinePos(0, S.v, al, u); return P((z > .5 ? l : slid(S, u)) + V * u, max(0, q.n) + PRE); }), c, dash ? (small ? 2 : 3) : aw, dash);
      if (!ui.start && !ui.wait && !ui.split) { path(vq, 'rgba(90,110,130,.4)', [6, 6]); if (t > .02) path(vq, UP); }
      /* 0.5초마다 남긴 모습 */
      if (!ui.split && z < .5) for (let u = 0; u < t - .05; u += .5) {
        const q = slid(S, u), N = M.inclinePos(0, S.v, al, u).n;
        g.save(); g.globalAlpha *= .3; sledge(g, ...P(q, 0), size, a + rot); g.restore();
        if (u && !vq) pen.line(g, [P(q, .5), P(q, N + PRE)], 'rgba(90,110,130,.55)', 1.6, [4, 4]);
        if (u) pen.ball(g, ...P(q + vq * u, N + PRE), r * .8, '#f1b98a');
      }
      sledge(g, ...sl, size, a + rot);
      if (t > .02 && t < T - .02 && !vq && !ui.split) pen.line(g, [P(l, PRE * .7), B], 'rgba(90,110,130,.7)', 2, [4, 4]);
      if (ui.clock) {
        const H = M.farDist(S.v, al), c = [[0, '0초, 2초'], [H, '1초']];
        for (const [q, t0] of c) { const e = P(l, q + PRE); pen.line(g, [[e[0] - (small ? 16 : 30), e[1]], [e[0] + (small ? 36 : 70), e[1]]], 'rgba(160,58,148,.6)', 2, [5, 5]); pen.chip(g, t0, e[0] + (small ? 40 : 78), e[1], fs, {al: 'left', c: SEEN}); }
        const V = S.v - gp(S) * t;
        if (abs(V) > .4) pen.arrow(g, ...B, B[0], B[1] - V * (small ? 3.6 : 6.6), UP, aw);
        pen.chip(g, `${num(abs(V))} m/s`, B[0] - (small ? 13 : 24), B[1], fs, {al: 'right', c: C.orangeT});
      }
      /* 중력을 비탈에 맞춰 나눈 화살표 */
      if (ui.split) {
        const q = small ? 6 : 10.5, dirS = [cos(a + rot), sin(a + rot)], dirN = [-sin(a + rot), cos(a + rot)], A6 = gl(S) * q, A8 = gp(S) * q, [x, y] = B, e = [x + dirS[0] * A6 + dirN[0] * A8, y + dirS[1] * A6 + dirN[1] * A8];
        const s6 = [x + dirS[0] * A6, y + dirS[1] * A6], s8 = [x + dirN[0] * A8, y + dirN[1] * A8];
        pen.line(g, [s6, e, s8], 'rgba(60,75,90,.5)', 1.8, [4, 4]);
        pen.arrow(g, x, y, ...e, C.ink, aw);
        pen.arrow(g, x, y, ...s6, SLED, aw);
        pen.arrow(g, x, y, ...s8, C.green, aw);
        pen.chip(g, small ? '나란히 6' : '나란한 몫 6 m/s²', s6[0] + (small ? 7 : 12), s6[1] - (small ? 4 : 6), fs, {al: 'left', c: SLED, W: w});
        pen.chip(g, small ? '수직 8' : '수직인 몫 8 m/s²', s8[0] - (small ? 5 : 10), s8[1] - (small ? 9 : 16), fs, {al: 'right', c: C.green});
        pen.chip(g, small ? '중력 10' : '중력 10 m/s²', e[0] + (small ? 6 : 10), e[1] + (small ? 6 : 8), fs, {al: 'left', c: C.ink, W: w});
        const t6 = P(l + 1.4, .55), u6 = [t6[0] + dirS[0] * A6, t6[1] + dirS[1] * A6];
        pen.arrow(g, ...t6, ...u6, SLED, aw);
        pen.chip(g, small ? '썰매도 6' : '썰매도 6 m/s²', u6[0] - (small ? 0 : 10), u6[1] + (small ? 17 : 32), fs, {al: 'right', c: SLED});
      }
      pen.ball(g, ...B, r, '#ee7a2b');
      if (ui.start || ui.wait) {
        const b = P(0, PRE), e = P(0, PRE + S.v * (small ? .28 : .3));
        if (ui.extra) { const f = P(3 * .55, PRE); pen.arrow(g, ...b, ...f, SLED, aw); pen.chip(g, '3 m/s', f[0] + (small ? 6 : 10), f[1] + (small ? 4 : 6), fs, {al: 'left', c: SLED}); }
        pen.arrow(g, ...b, ...e, UP, aw);
        pen.chip(g, ui.root ? '약 8.7 m/s' : `${trim(S.v)} m/s`, e[0] + (small ? 8 : 14), e[1] + (small ? 0 : 2), fs, {al: 'left', c: C.orangeT});
        pen.ball(g, ...b, r, '#ee7a2b');
      }
      if (ui.len && t >= T - .02 && slid(S) > .5) {
        const L = slid(S), o = -(small ? 1.15 : 1);
        pen.span(g, ...P(0, o), ...P(L, o), SLED);
        const c = P(L * .5, o);
        pen.chip(g, `${num(L, 1).replace('.0', '')} m`, c[0] - (small ? 4 : 8), c[1] + (small ? 10 : 16), fs, {al: 'right', c: SLED});
        const e = P(L, PRE + 1.1);
        pen.chip(g, `${num(T, 1)}초`, e[0] + (small ? 5 : 10), e[1], fs, {al: 'left', c: SEEN, W: w});
      }
      if (ui.extra && !ui.start && t >= T - .02) { const e = P(l + vq * T, PRE + 1); pen.chip(g, '2초', e[0], e[1] - (small ? 4 : 8), fs, {c: SEEN, W: w}); }
      if (ui.root && !ui.start) pen.chip(g, `${num(t, 1)}초`, B[0] + r + (small ? 7 : 12), B[1] - (small ? 6 : 10), fs, {al: 'left', c: SEEN, W: w});
      if (ui.goal && !ui.wait && !ui.len) pen.chip(g, `${num(t, 1)}초`, B[0] + r + (small ? 7 : 12), B[1] - (small ? 8 : 14), fs, {al: 'left', c: SEEN, W: w});
      if (!ui.start && !ui.wait && !ui.k && !ui.root && !ui.goal) pen.chip(g, ui.ride ? '썰매에서 본 모습' : '땅에서 본 모습', w - (small ? 10 : 30), m.A.y0 + (small ? 18 : 22), fs, {al: 'right', c: ui.ride ? SEEN : SPOT, W: w});
      if (ui.k) {
        const b = ride.knobs(m)[0], R1 = small ? 44 : 84;
        /* 손잡이 앞에서 수평과 견준 기울기 */
        if (S.al > 3) { g.beginPath(); g.arc(b.x, b.y, R1, PI, PI + a); g.strokeStyle = '#46596a'; g.lineWidth = 2.4; g.stroke(); pen.line(g, [[b.x, b.y], [b.x - R1 * 1.3, b.y]], 'rgba(70,89,106,.7)', 2, [5, 5]); }
        pen.chip(g, `${num(S.al)}도`, b.x - R1 * .8, b.y + (small ? 15 : 22), fs, {c: '#46596a'});
        pen.knob(g, b.x, b.y, '#46596a', a + PI / 2, m.hot === 'al' || m.hold === 'al', small ? 12 : 14);
      }
    },
  };
  Flow.add('A1-09', {parts: [fruit, ride]});
})();
