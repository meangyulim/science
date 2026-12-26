/* A1-06 평면 등가속도 운동: 바람이 꾸준히 미는 에어하키 퍽. 가로와 세로를 따로 본다. 계산은 A1-06-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, still} = Flow, M = window.A1_06;
  const {min, max, abs, round, PI, sin, cos, hypot, atan2} = Math;
  const TIME = '#46596a', WIND = C.green, HOR = C.blue, VER = C.orange, PATH = C.plum, W = 9, H = 4.6, U = .28;

  /* ── 탁자 ── */
  const geo = (m, dial) => {
    const {w, h, A, small} = m, R = small ? 21 : 34, e = small ? 4 : 7, dw = dial ? (small ? 62 : 150) : 0, up = small ? 6 : 12, dn = small ? 8 : 24;
    const x0 = A.x0 + (small ? 6 : 8) + e + R, aw = w - (small ? 6 : 26) - dw - e - R - x0, ah = h - A.y0 - up - dn - 2 * (R + e), k = min(aw / W, ah / H);
    const bx = x0 + (aw - W * k) / 2, by = A.y0 + up + R + e + (ah - H * k) / 2;
    return {k, R, bx, by, X: x => bx + x * k, Y: y => by + (H - y) * k, dx: bx + W * k + R + e + dw - (small ? 14 : 34), dy: by + H * k + R - (small ? 12 : 26)};
  };
  const table = (g, w, h, G, small) => {
    const {k, R, bx, by} = G, e = small ? 4 : 7;
    g.fillStyle = '#e8edf3';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(90,110,135,.1)';
    g.lineWidth = 1.5;
    g.beginPath();
    for (let x = -h; x < w + h; x += small ? 44 : 84) { g.moveTo(x, 0); g.lineTo(x + h * .6, h); }
    g.stroke();
    g.save();
    g.shadowColor = 'rgba(30,45,65,.35)';
    g.shadowBlur = small ? 10 : 24;
    g.shadowOffsetY = small ? 4 : 10;
    pen.box(g, bx - R - e, by - R - e, W * k + 2 * (R + e), H * k + 2 * (R + e), small ? 12 : 22, '#3a5878');
    g.restore();
    pen.box(g, bx - R, by - R, W * k + 2 * R, H * k + 2 * R, small ? 8 : 15, '#f4f7fa');
    pen.box(g, bx, by, W * k, H * k, small ? 5 : 9, '#ffffff');
    g.strokeStyle = '#c3cedb';
    g.lineWidth = small ? 1.5 : 2.4;
    g.strokeRect(bx, by, W * k, H * k);
    g.strokeStyle = 'rgba(224,90,80,.2)';
    g.lineWidth = small ? 2.5 : 4;
    g.beginPath(); g.moveTo(G.X(W / 2), by); g.lineTo(G.X(W / 2), by + H * k); g.stroke();
    g.beginPath(); g.arc(G.X(W / 2), G.Y(H / 2), k * .8, 0, 7); g.stroke();
    g.fillStyle = 'rgba(80,110,145,.22)';
    for (let i = .5; i < W; i += .5) for (let j = .3; j < H; j += .5) g.fillRect(G.X(i) - .7, G.Y(j) - .7, small ? 1.3 : 2, small ? 1.3 : 2);
  };
  /* 탁자 위를 지나가는 바람 줄기 */
  const breeze = (g, G, a, t, small) => {
    const L = M.len(a);
    if (L < .05) return;
    const [ux, uy] = [a[0] / L, a[1] / L], {k, bx, by} = G;
    g.save();
    g.beginPath(); g.rect(bx, by, W * k, H * k); g.clip();
    for (let i = 0; i < 44; i++) {
      const u = (i * .618) % 1, v = ((i * .377 + t * (.12 + .1 * L)) % 1.2) - .1, o = (u - .5) * 11, s = (v - .5) * 11, x = W / 2 + ux * s - uy * o, y = H / 2 + uy * s + ux * o, l = .22 + .16 * L;
      pen.line(g, [[G.X(x), G.Y(y)], [G.X(x + ux * l), G.Y(y + uy * l)]], 'rgba(40,140,90,.34)', small ? 2 : 3.4);
    }
    g.restore();
  };
  /* 테두리에 박힌 선풍기. s 는 반 폭, on 이 0 이면 멈춘다 */
  const fan = (g, x, y, ang, s, t, on = 1) => {
    g.save();
    g.translate(x, y);
    g.rotate(-ang);
    pen.box(g, -s, -s, 2 * s, 2 * s, s * .36, '#3f8f68');
    pen.dot(g, 0, 0, s * .86, '#1d3a30');
    g.rotate(t * 7 * on);
    for (let i = 0; i < 5; i++) {
      g.rotate(PI * .4);
      g.beginPath();
      g.moveTo(s * .12, 0);
      g.quadraticCurveTo(s * .3, -s * .52, s * .78, -s * .22);
      g.quadraticCurveTo(s * .62, s * .12, s * .12, 0);
      g.fillStyle = '#bfe3cf';
      g.fill();
    }
    pen.dot(g, 0, 0, s * .24, '#f3faf6');
    g.restore();
  };
  const fans = (g, m, G, ang = PI / 2) => {
    const {k, R, by, bx} = G, s = R * .4;
    if (!ang) for (const y of [.9, 2.3, 3.7]) fan(g, bx - R * .5, G.Y(y), 0, s, m.t + y);
    else for (const x of [.9, 2.7, 4.5, 6.3, 8.1]) fan(g, G.X(x), ang > 0 ? by + H * k + R * .5 : by - R * .5, ang, s, m.t + x);
  };
  const puck = (g, x, y, r, al = 1) => {
    g.save();
    g.globalAlpha *= al;
    g.shadowColor = 'rgba(40,30,40,.4)';
    g.shadowBlur = r * .5;
    g.shadowOffsetY = r * .16;
    pen.dot(g, x, y, r, '#d8453b');
    g.restore();
    g.save();
    g.globalAlpha *= al;
    pen.dot(g, x, y, r * .76, '#ee6a5c');
    pen.dot(g, x, y, r * .48, '#d8453b');
    pen.dot(g, x - r * .3, y - r * .36, r * .13, 'rgba(255,255,255,.75)');
    g.restore();
  };
  const card = (g, x, y, w, h) => {
    g.save();
    g.shadowColor = 'rgba(30,40,60,.2)';
    g.shadowBlur = 12;
    g.shadowOffsetY = 3;
    pen.box(g, x, y, w, h, 10, 'rgba(255,255,255,.97)');
    g.restore();
  };
  /* 0.5초마다 속도의 꼬리를 모은 판 */
  const hodo = (g, m, x, y, w, h, p, t) => {
    const {small} = m, px = small ? 13 : 15, V = [0, .5, 1, 1.5, 2].filter(u => u <= t + 1e-6).map(u => M.vel(p, u)), all = [0, .5, 1, 1.5, 2].map(u => M.vel(p, u)).concat([[0, 0]]);
    const x0 = min(...all.map(v => v[0])), x1 = max(...all.map(v => v[0])), y0 = min(...all.map(v => v[1])), y1 = max(...all.map(v => v[1])), pad = small ? 12 : 24, top = small ? 22 : 36, k = min((w - 2 * pad - (small ? 26 : 34)) / max(1, x1 - x0), (h - top - pad * .8) / max(1, y1 - y0));
    const X = v => x + pad + (v - x0) * k, Y = v => y + h - pad * .7 - (v - y0) * k, aw = small ? 2.6 : 4;
    card(g, x, y, w, h);
    pen.text(g, small ? '꼬리를 모은 속도' : '0.5초마다 속도의 꼬리를 모으면', x + (small ? 9 : 15), y + (small ? 13 : 20), px, {al: 'left', halo: 0, c: C.soft});
    V.forEach((v, i) => pen.arrow(g, X(0), Y(0), X(v[0]), Y(v[1]), i && i < V.length - 1 ? 'rgba(160,58,148,.35)' : PATH, aw));
    for (let i = 1; i < V.length; i++) pen.arrow(g, X(V[i - 1][0]), Y(V[i - 1][1]), X(V[i][0]), Y(V[i][1]), WIND, aw + .6);
    if (V.length > 2) { const v = M.vel(p, 1), n = abs(p.a[0]) > .1 && p.a[1] > 0 ? 1 : 0; pen.text(g, '변화', X(v[0]) + (small ? 9 : 14), Y(v[1]) - n * (small ? 8 : 12), px, {al: 'left', c: C.green, w: 600}); }
    pen.dot(g, X(0), Y(0), small ? 2.6 : 4, C.ink);
  };
  const r0 = [.5, .35];
  /* 구슬 사이의 간격 이름: 너무 붙으면 좁은 쪽을 뺀다 */
  const names = (P, n, gap, f) => {
    const L = P.slice(1).map((q, i) => ({n: n[i], a: (q + P[i]) / 2, d: abs(q - P[i])})).filter(q => q.n && q.d > 5).sort((a, b) => b.d - a.d), put = [];
    for (const q of L) if (put.every(z => abs(z - q.a) >= gap)) { put.push(q.a); f(q.n, q.a); }
  };
  /* 가로와 세로의 자리를 테두리에 구슬로 남긴다 */
  const beads = (g, m, G, p, t, o) => {
    const {small} = m, {X, Y, by, bx, R} = G, b = small ? 3.6 : 6, yb = by - (small ? 6 : 10), xb = bx - (small ? 6 : 10), at = [0, .5, 1, 1.5, 2].filter(u => u <= t + 1e-6), P = at.map(u => M.pos(p, u)), N = M.pos(p, t), px = small ? 13 : 15;
    if (o.x) {
      if (o.guide) for (const q of P) pen.line(g, [[X(q[0]), by], [X(q[0]), Y(q[1])]], 'rgba(35,96,196,.25)', 1.5, [4, 4]);
      pen.line(g, [[X(p.r0[0]), yb], [X(N[0]), yb]], 'rgba(35,96,196,.35)', small ? 2.4 : 4);
      P.forEach(q => pen.dot(g, X(q[0]), yb, b, HOR));
      pen.dot(g, X(N[0]), yb, b * 1.35, HOR);
      names(P.map(q => X(q[0])), o.x, small ? 11 : 13, (n, a) => pen.text(g, n, a, by - R + (small ? 7.5 : 12), px, {halo: 0, c: HOR, w: 600}));
    }
    if (o.y) {
      if (o.guide) for (const q of P) pen.line(g, [[bx, Y(q[1])], [X(q[0]), Y(q[1])]], 'rgba(217,100,12,.28)', 1.5, [4, 4]);
      pen.line(g, [[xb, Y(p.r0[1])], [xb, Y(N[1])]], 'rgba(217,100,12,.35)', small ? 2.4 : 4);
      P.forEach(q => pen.dot(g, xb, Y(q[1]), b, VER));
      pen.dot(g, xb, Y(N[1]), b * 1.35, VER);
      names(P.map(q => Y(q[1])), o.y, small ? 13 : 15, (n, a) => pen.text(g, n, bx - R + (small ? 6 : 12), a, px, {halo: 0, c: C.orangeT, w: 600}));
    }
  };
  /* 지나온 길과 퍽 */
  const slide = (g, m, G, p, t, o = {}) => {
    const {small} = m, {X, Y, k} = G, aw = small ? 3.4 : 5.5, r = .27 * k, T = o.T ?? t, line = (E, c, w, d) => pen.line(g, Array.from({length: 41}, (_, i) => { const q = M.pos(p, E * i / 40); return [X(q[0]), Y(q[1])]; }), c, w, d);
    if (o.way) line(T, 'rgba(160,58,148,.22)', aw);
    line(t, PATH, aw);
    if (o.ghost !== 0) for (let u = 0; u < t - .05; u += .5) { const q = M.pos(p, u); puck(g, X(q[0]), Y(q[1]), r, .32); if (o.vel) arrow(u, .5); }
    const q = M.pos(p, t), v = M.vel(p, t), x = X(q[0]), y = Y(q[1]);
    puck(g, x, y, r);
    if (o.part) {
      if (abs(v[0]) > .1) pen.arrow(g, x, y, x + v[0] * U * k, y, HOR, aw);
      if (abs(v[1]) > .1) pen.arrow(g, x, y, x, y - v[1] * U * k, VER, aw);
    }
    if (o.vel) arrow(t, 1);
    function arrow(u, al) {
      const a = M.pos(p, u), b = M.vel(p, u);
      if (M.len(b) < .15) return;
      g.save();
      g.globalAlpha *= al;
      pen.arrow(g, X(a[0]), Y(a[1]), X(a[0] + b[0] * U), Y(a[1] + b[1] * U), PATH, aw);
      g.restore();
    }
    return [x, y];
  };
  const clock = (g, m, G, t, left) => {
    if (m.small) return;
    pen.text(g, `${num(t, 1)}초`, G.bx + (left ? 12 : W * G.k - 12), G.by + H * G.k - 18, 16, {al: left ? 'left' : 'right', c: TIME, w: 600});
  };
  /* 0.65배 빠르기로 되풀이한다. 값을 만지면 끝난 모습에서 잠깐 쉰다 */
  const loop = (m, T) => (still || m.ui.live || m.hold || m.tw ? T : min(T, m.t * .65 % (T + 1.2)));
  const rest = m => { m.t = (m.s.t ?? 2) / .65 + .5; };

  /* ── 1. 옆바람 ── */
  const wind = {
    k: '옆바람', nick: '옆에서 부는 바람과 휘는 길',
    s: {t: 2, a: 2}, b: {t: 1, a: 2}, act: 't', cols: '1.1fr 1fr 1fr 1fr',
    n: {
      t: {i: 1, at: [0, 0], n: '걸린 시간', u: '초', d: 1, min: 0, max: 2, step: .1, c: TIME},
      a: {i: 1, at: [0, 1], n: '바람이 주는 가속도', u: 'm/s²', d: 1, min: 0, max: 2, step: .5, c: WIND},
      X: {at: [1, 0], n: '가로로 간 거리', u: 'm', d: 1, c: HOR, f: s => 4 * s.t, e: s => `4 m/s × ${tint(TIME, num(s.t, 1) + '초')}`},
      v: {at: [1, 1], n: '세로 속도', u: 'm/s', d: 1, c: VER, t: C.orangeT, f: s => s.a * s.t, e: s => `${tint(WIND, trim(s.a))} × ${tint(TIME, num(s.t, 1) + '초')}`},
      Y: {at: [2, 1], n: '세로로 간 거리', u: 'm', d: 2, c: VER, t: C.orangeT, f: s => s.a * s.t * s.t / 2, e: s => `평균 ${tint(C.orangeT, num(s.a * s.t / 2, 1) + ' m/s')} × ${tint(TIME, num(s.t, 1) + '초')}`},
      D: {at: [3, .5], n: '변위의 크기', u: 'm', d: 1, c: PATH, f: s => hypot(4 * s.t, s.a * s.t * s.t / 2), e: s => `가로 ${tint(HOR, num(4 * s.t, 1))} m, 세로 ${tint(C.orangeT, num(s.a * s.t * s.t / 2, 1))} m`},
    },
    l: [['t', 'X', '쉬지 않고 4 m/s로'], ['t', 'v'], ['a', 'v', '바람이 밀수록 빨라져요'], ['v', 'Y', '점점 더 멀리'], ['X', 'D', '한 화살표로 모아요'], ['Y', 'D']],
    touch: rest,
    claim({s}) {
      if (s.a < .1) return '바람이 없으면<br>휘지 않고 곧게 가요';
      if (s.t < .05) return '바람은 세로로만 밀어서<br>가로 속도는 그대로예요';
      return `가로로 ${num(4 * s.t, 1)} m 가는 동안<br>세로로 ${num(s.a * s.t * s.t / 2, 1)} m 밀려나요`;
    },
    steps: [
      {
        k: '예상', h: '옆에서 바람이 계속 밀면<br>퍽은 어느 길로 갈까요?', p: '퍽은 오른쪽으로 4 m/s로 미끄러져요. 바람은 어디서나 똑같은 세기로 불고, 마찰은 없어요.',
        s: {t: 2, a: 2}, show: [], fix: 1, ui: {three: 1}, ask: ['가: 비스듬히 곧은 길', '나: 점점 휘는 길', '다: 위로 꺾이는 길'],
        a: {
          h: '점점 휘지만<br>가로로도 계속 가요', show: ['X', 'Y'], ui: {three: 2, way: 1},
          p: ['처음에는 세로 속도가 0이라 비스듬히 출발할 수 없어요. 바람이 밀수록 세로 속도가 커져서 점점 휘어요.', '맞아요. 바람이 밀수록 세로 속도가 커져서 점점 휘어요. 가로로는 미는 힘이 없어서 처음 속도 그대로예요.', '위로 꺾이려면 가로 속도가 사라져야 해요. 그런데 가로로는 미는 힘도 막는 힘도 없어요.'],
        },
      },
      {
        k: '가로', h: '가로로는<br>늘 같은 간격으로 가요', p: '바람은 세로로만 밀어요. 그래서 위쪽 테두리의 파란 구슬은 0.5초마다 똑같이 2 m씩 나아가요.',
        s: {t: 2, a: 2}, show: ['X'], lit: ['t', 'X'], fix: 1, ui: {x: 1, hor: 1},
      },
      {
        k: '세로', h: '세로로는<br>간격이 점점 넓어져요', p: '왼쪽 테두리의 주황 구슬은 0.5초마다 0.25, 0.75, 1.25, 1.75 m씩 가요. 간격이 1 : 3 : 5 : 7로 커져요.',
        s: {t: 2, a: 2}, show: ['X', 'v', 'Y'], lit: ['t', 'a', 'v', 'Y'], fix: 1, ui: {y: 1, ver: 1},
      },
      {
        k: '합치기', h: '두 방향은 따로 가고<br>시계만 함께 써요', p: '같은 순간의 두 구슬에서 선을 그으면 만나는 곳이 퍽의 자리예요. 세로 거리가 가로 거리의 제곱에 비례해서 길은 <b>포물선</b>이 돼요.',
        s: {t: 2, a: 2}, fix: 1, ui: {x: 1, y: 1, guide: 1, part: 1},
      },
      {
        k: '속도', h: '속도는 0.5초마다<br>똑같이 바뀌어요', p: '속도 화살표의 끝이 같은 간격으로 올라가요. 바뀐 만큼은 늘 바람이 부는 쪽이라, 길도 가속도 쪽으로 휘어요.',
        s: {t: 2, a: 2}, lit: ['t', 'a', 'v'], fix: 1, ui: {vel: 1, hodo: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => wind.claim(m), p: '퍽을 끌거나 바람의 세기를 바꿔 보세요. <b>세로 거리 = ½ × 가속도 × 시간²</b>',
        s: {t: 2, a: 1}, b: {t: 1, a: 1}, ui: {x: 1, y: 1, guide: 1, part: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '퍽의 빠르기가 5 m/s가<br>되는 순간에 멈추세요', p: '가로 속도는 4 m/s 그대로이고, 바람은 세로 속도를 1초에 2 m/s씩 키워요. 퍽을 끌거나 시간을 맞춰 보세요.',
            s: {t: .5, a: 2}, b: {t: .5, a: 2}, show: [], fix: ['a'], ui: {k: 1, live: 1}, after: {part: 1, vel: 1}, btn: '여기예요', ok: m => abs(m.s.t - 1.5) < .06,
            yes: '맞았어요. 1.5초예요', yp: '세로 속도가 3 m/s가 되면 √(4² + 3²) = 5 m/s예요. 1초에 2 m/s씩 커지니 3 ÷ 2 = 1.5초가 걸려요.',
            no: ({s}) => `지금은 가로 4, 세로 ${num(2 * s.t, 1)} m/s라서 빠르기가 ${num(hypot(4, 2 * s.t), 1)} m/s예요. ${s.t < 1.5 ? '조금 더 기다려요.' : '조금 앞이에요.'}`,
          },
          {
            h: '처음 0.5초와 마지막 0.5초,<br>속도가 언제 더 많이 바뀔까요?', p: '바람은 처음부터 끝까지 똑같은 세기로 불어요.',
            s: {t: 2, a: 2}, show: [], lit: [], fix: 1, keep: 1, ui: {way: 1}, after: {hodo: 1, vel: 1}, ask: ['처음 0.5초', '마지막 0.5초', '둘 다 똑같다'], ok: 2,
            yes: '맞았어요.<br>언제나 똑같이 바뀌어요', yp: '속도의 변화는 가속도 × 시간이에요. 둘 다 2 × 0.5 = 1 m/s이고 방향도 바람이 부는 쪽으로 같아요.',
            why: ['처음에는 느려서 많이 바뀌는 것처럼 보여요. 바람의 세기가 같다는 점을 떠올려 보세요.', '마지막에는 멀리 가지만, 묻는 것은 속도가 바뀐 만큼이에요.', ''],
          },
          {
            h: '바람이 퍽이 가는 쪽으로 불면<br>길은 어떤 모양일까요?', p: '이번에는 뒤에서 앞으로 불어요.',
            s: {t: 2, a: 2}, show: [], lit: [], fix: 1, keep: 1, ui: {tail: 1}, after: {tail: 2}, ask: ['위쪽으로 휘는 길', '아래쪽으로 휘는 길', '곧은 길'], ok: 2,
            yes: '맞았어요. 곧은 길이에요', yp: '옆으로 미는 몫이 없으니 휠 수 없어요. 간격만 점점 넓어져요. 처음 속도가 옆으로 조금이라도 기울면 그때는 포물선이 돼요.',
            why: ['위로 미는 힘이 있을까요? 바람은 앞으로만 밀어요.', '아래로 미는 힘이 있을까요? 바람은 앞으로만 밀어요.', ''],
          },
          {
            h: '이 길을 만든 바람은<br>어느 쪽으로 불었을까요?', p: '퍽이 왼쪽 위에서 들어와 휘면서 지나갔어요. 바람개비는 가려 놓았어요.',
            s: {t: 2, a: 2}, show: [], lit: [], fix: 1, keep: 1, ui: {rev: 1}, after: {rev: 2}, ask: ['위로', '아래로', '왼쪽으로'].map(x => x + ' 불었다'), ok: 1,
            yes: '맞았어요. 아래로 불었어요', yp: '길은 언제나 가속도 쪽으로 오목하게 휘어요. 가로 간격이 그대로이니 옆으로는 밀리지 않았어요.',
            why: ['그랬다면 길이 위쪽으로 휘었을 거예요.', '', '그랬다면 가로 간격이 점점 좁아졌을 거예요.'],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo(m), p = M.pos({r0, v0: [4, 0], a: [0, m.s.a]}, m.s.t);
      return [{id: 't', x: G.X(p[0]), y: G.Y(p[1]), r: 40}];
    },
    pull(m, id, x) { const G = geo(m); m.set({t: clamp(round(((x - G.bx) / G.k - r0[0]) / 4 * 10) / 10, 0, 2)}, 't'); rest(m); },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, G = geo(m), {X, Y, k} = G, tail = ui.tail, rev = ui.rev;
      const p = tail ? {r0: [1.5, 2.3], v0: [2, 0], a: [1.5, 0]} : rev ? {r0: [.5, 4.2], v0: [4, 0], a: [0, -2]} : {r0, v0: [4, 0], a: [0, s.a]};
      table(g, w, h, G, small);
      if (rev !== 1) {
        breeze(g, G, p.a, m.t, small);
        fans(g, m, G, tail ? 0 : rev ? -PI / 2 : PI / 2);
      }
      if (ui.three === 1) {
        const [ax, ay] = [X(r0[0]), Y(r0[1])], d = [7, 7], lw = small ? 2.6 : 4;
        pen.line(g, [[ax, ay], [X(6.4), Y(4.3)]], '#6b7b8a', lw, d);
        pen.line(g, Array.from({length: 31}, (_, i) => [X(.5 + 8 * i / 30), Y(.35 + 4 * (i / 30) ** 2)]), '#6b7b8a', lw, d);
        pen.line(g, Array.from({length: 31}, (_, i) => [X(.5 + 3.4 * sin(i / 60 * PI)), Y(4.3 - 3.95 * cos(i / 60 * PI))]), '#6b7b8a', lw, d);
        [['다', 3.9, 4.3], ['가', 6.4, 4.3], ['나', 8.5, 4.3]].forEach(([n, x, y]) => pen.chip(g, n, X(x), Y(y), fs, {c: C.ink, W: w}));
        puck(g, ax, ay, .27 * k);
        pen.arrow(g, ax, ay, ax + 4 * U * k, ay, PATH, small ? 3.4 : 5.5);
        pen.text(g, '4 m/s', ax + 4 * U * k + (small ? 6 : 10), ay + (small ? 2 : 3), fs, {al: 'left', c: PATH, w: 600});
        return;
      }
      if (tail === 1) {
        puck(g, X(1.5), Y(2.3), .27 * k);
        pen.arrow(g, X(1.5), Y(2.3), X(1.5 + 2 * U * 1.8), Y(2.3), PATH, small ? 3.4 : 5.5);
        return;
      }
      const T = tail || rev ? 2 : s.t, t = loop(m, T), o = {};
      if (ui.x) o.x = Array(4).fill('2 m');
      if (ui.y) o.y = s.a > .4 ? ['1', '3', '5', '7'] : [];
      o.guide = ui.guide;
      if (ui.hodo) hodo(g, m, X(.22), Y(4.42), 3.55 * k, 2.72 * k, p, t);
      beads(g, m, G, p, t, o);
      /* 가로만, 세로만 볼 때는 따로 움직이는 구슬을 퍽 곁에 잇는다 */
      if (ui.hor || ui.ver) {
        const q = M.pos(p, t), a = small ? 3 : 4.6, v = M.vel(p, t);
        pen.line(g, ui.hor ? [[X(q[0]), G.by], [X(q[0]), Y(q[1])]] : [[G.bx, Y(q[1])], [X(q[0]), Y(q[1])]], ui.hor ? 'rgba(35,96,196,.4)' : 'rgba(217,100,12,.45)', 2, [5, 5]);
        slide(g, m, G, p, t, {T, way: 1});
        if (ui.hor) pen.arrow(g, X(q[0]), Y(q[1]), X(q[0] + v[0] * U), Y(q[1]), HOR, a + 1);
        else if (v[1] > .1) pen.arrow(g, X(q[0]), Y(q[1]), X(q[0]), Y(q[1] + v[1] * U), VER, a + 1);
      } else slide(g, m, G, p, t, {T, way: ui.way || ui.k || rev || tail, part: ui.part, vel: ui.vel, ghost: ui.live ? 0 : 1});
      if (ui.k) {
        const q = M.pos(p, s.t);
        g.beginPath(); g.arc(X(q[0]), Y(q[1]), .27 * k + (small ? 6 : 9), 0, 7);
        g.strokeStyle = m.hot === 't' || m.hold === 't' ? TIME : 'rgba(70,89,106,.45)'; g.lineWidth = 2.4; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]);
      }
      if (!small && !ui.part) clock(g, m, G, t, rev);
    },
  };

  /* ── 2. 비스듬한 바람 ── */
  const run = s => ({r0, v0: [4, 0], a: [s.ax, s.ay]}), FAST = {r0: [1, .7], v0: [3, 4], a: [0, -3]};
  const vx = s => 4 + 2 * s.ax, vy = s => 2 * s.ay;
  const slant = {
    k: '비스듬한 바람', nick: '비스듬히 부는 바람',
    s: {ax: -2, ay: 2}, b: {ax: 0, ay: 1}, act: 'ax', cols: '1.1fr 1fr 1fr 1fr',
    n: {
      ax: {i: 1, at: [0, 0], n: '바람의 가로 몫', u: 'm/s²', d: 1, min: -3, max: 0, step: .5, c: HOR},
      ay: {i: 1, at: [0, 1], n: '바람의 세로 몫', u: 'm/s²', d: 1, min: 0, max: 2, step: .5, c: VER, t: C.orangeT},
      vx: {at: [1, 0], n: '2초 뒤 가로 속도', u: 'm/s', d: 1, c: HOR, f: vx, e: s => `4 ${s.ax < 0 ? '−' : '+'} ${tint(HOR, trim(abs(s.ax)))} × 2초`},
      vy: {at: [1, 1], n: '2초 뒤 세로 속도', u: 'm/s', d: 1, c: VER, t: C.orangeT, f: vy, e: s => `0 + ${tint(C.orangeT, trim(s.ay))} × 2초`},
      X: {at: [2, 0], n: '가로로 간 거리', u: 'm', d: 1, c: HOR, hi: () => 12, f: s => 4 + vx(s), e: s => `평균 ${tint(HOR, num((4 + vx(s)) / 2, 1) + ' m/s')} × 2초`},
      Y: {at: [2, 1], n: '세로로 간 거리', u: 'm', d: 1, c: VER, t: C.orangeT, f: vy, e: s => `평균 ${tint(C.orangeT, num(vy(s) / 2, 1) + ' m/s')} × 2초`},
      D: {at: [3, .5], n: '변위의 크기', u: 'm', d: 1, c: PATH, f: s => hypot(4 + vx(s), vy(s)), e: s => `가로 ${tint(HOR, num(4 + vx(s), 1))} m, 세로 ${tint(C.orangeT, num(vy(s), 1))} m`},
    },
    l: [['ax', 'vx', '가로 속도를 바꿔요'], ['ay', 'vy', '세로 속도를 바꿔요'], ['vx', 'X', '평균 속도 × 시간'], ['vy', 'Y', '평균 속도 × 시간'], ['X', 'D', '한 화살표로 모아요'], ['Y', 'D']],
    touch: rest,
    claim({s}) {
      const v = vx(s);
      if (s.ax > -.1 && s.ay < .1) return '바람이 없으면<br>4 m/s 그대로 곧게 가요';
      if (s.ay < .1) return v < -.1 ? '느려지다가 멈추고<br>온 길을 되돌아와요' : '맞바람만 불면<br>곧게 가면서 느려져요';
      if (abs(v) < .1) return '2초 뒤 가로 속도가 0이 되어<br>똑바로 위로 가요';
      return v < 0 ? '가로로는 되돌아오면서<br>세로로는 계속 멀어져요' : `2초 뒤에는 가로로 ${trim(4 + v)} m,<br>세로로 ${trim(vy(s))} m 간 자리예요`;
    },
    steps: [
      {
        k: '예상', h: '오른쪽으로 가던 퍽이 2초 뒤<br>위로 가요. 바람은 어디로?', p: '처음에는 오른쪽으로 4 m/s, 2초 뒤에는 위로 4 m/s예요. 그동안 똑같은 바람이 계속 불었어요.',
        s: {ax: 0, ay: 0}, b: {ax: 0, ay: 1}, show: [], fix: 1, ui: {two: 1}, ask: ['위로', '왼쪽 위로', '오른쪽 위로'],
        a: {
          h: '왼쪽 위로 불었어요', show: ['vx', 'vy'], s: {ax: -2, ay: 2}, ui: {dial: 1, hodo: 1},
          p: ['위로만 불었다면 가로 속도 4 m/s가 그대로 남았을 거예요. 가로 속도를 없애려면 왼쪽으로도 밀어야 해요.', '맞아요. 가로 속도를 없애려면 왼쪽으로, 세로 속도를 만들려면 위로 밀어야 해요. 두 화살표의 꼬리를 모으면 바뀐 쪽이 바로 보여요.', '오른쪽으로도 밀었다면 가로 속도가 더 커졌을 거예요. 없애려면 반대로 밀어야 해요.'],
        },
      },
      {
        k: '가속도', h: '바뀐 속도를 시간으로 나누면<br>가속도예요', p: '속도는 2초 동안 가로로 −4 m/s, 세로로 +4 m/s 바뀌었어요. 2로 나누면 (−2, 2) m/s²이고 크기는 <span style="white-space:nowrap">2√2</span>, 약 2.8 m/s²예요.',
        s: {ax: -2, ay: 2}, show: ['vx', 'vy'], lit: ['ax', 'ay', 'vx', 'vy'], fix: 1, ui: {dial: 1, split: 1, hodo: 1},
      },
      {
        k: '따로 보기', h: '가로는 점점 좁아지고<br>세로는 점점 넓어져요', p: '가로 구슬은 7 : 5 : 3 : 1로 느려지고, 세로 구슬은 1 : 3 : 5 : 7로 빨라져요. 두 방향은 서로 아무 상관이 없어요.',
        s: {ax: -2, ay: 2}, show: ['vx', 'vy'], lit: ['ax', 'ay', 'vx', 'vy'], fix: 1, ui: {dial: 1, x: 1, y: 1, guide: 1, part: 1},
      },
      {
        k: '평균', h: '평균 속도에 시간을 곱하면<br>간 거리예요', p: '가로는 4에서 0으로, 세로는 0에서 4로 고르게 바뀌어서 평균이 둘 다 2 m/s예요. 가속도를 몰라도 2 × 2 = 4 m씩 간 것을 알 수 있어요.',
        s: {ax: -2, ay: 2}, fix: 1, ui: {dial: 1, vt: 1, x: 2, y: 2},
      },
      {
        k: '바꿔 보기', free: 1, h: m => slant.claim(m), p: '초록 화살표의 끝을 끌어 바람의 방향과 세기를 바꿔 보세요. <b>간 거리 = (처음 속도 + 나중 속도) ÷ 2 × 시간</b>',
        s: {ax: -3, ay: 2}, b: {ax: -2, ay: 2}, ui: {dial: 1, split: 1, x: 2, y: 2, part: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '2초 뒤 퍽은 처음 자리에서<br>어디에 있을까요?', p: '처음에는 가로 3, 세로 4 m/s였고 2초 뒤에는 가로 3, 세로 −2 m/s가 됐어요. 위쪽이 +예요.',
            s: {ax: -2, ay: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {fast: 1}, after: {fast: 2}, ask: ['가로 6 m, 위로 8 m', '가로 6 m, 위로 2 m', '가로 6 m, 아래로 6 m'], ok: 1,
            yes: '맞았어요.<br>가로 6 m, 위로 2 m예요', yp: '세로 평균 속도가 (4 − 2) ÷ 2 = 1 m/s라서 2초 동안 2 m 올라가요. 가속도는 아래로 6 ÷ 2 = 3 m/s²예요.',
            why: ['처음 속도로 끝까지 갔을 때의 자리예요. 세로 속도는 줄어들었어요.', '', '6은 세로 속도가 바뀐 만큼(m/s)이에요. 거리는 평균 속도로 구해요.'],
          },
          {
            h: '맨 위에서 퍽은 옆으로만 가요.<br>이때 세로 가속도는?', p: '같은 퍽이에요. 바람은 처음부터 끝까지 아래로 3 m/s²의 가속도를 줘요.',
            s: {ax: -2, ay: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {fast: 3}, after: {fast: 4}, ask: ['0 m/s²', '아래로 3 m/s²', '위로 3 m/s²'], ok: 1,
            yes: '맞았어요.<br>0인 것은 속도뿐이에요', yp: '바람은 그대로 불고 있어요. 그래서 맨 위에서 0.5초, 1초 떨어진 앞뒤 자리의 높이가 똑같고, 세로 속도의 크기도 똑같아요.',
            why: ['0인 것은 세로 속도예요. 가속도까지 0이라면 그 뒤로는 옆으로만 곧게 가야 해요.', '', '바람은 줄곧 아래로 불어요.'],
          },
          {
            h: '2초 뒤에 과녁 위로<br>지나가게 바람을 맞추세요', p: '퍽은 오른쪽으로 4 m/s로 출발해요. 과녁은 처음 자리에서 가로 6 m, 세로 2 m인 곳에 있어요.',
            s: {ax: -2, ay: 2}, b: {ax: -2, ay: 2}, show: [], ui: {dial: 1, split: 1, k: 1, goal: 1, wait: 1}, btn: '퍽 밀기', throw: m => { m.t = 0; return 2.2; },
            ok: m => abs(m.s.ax + 1) < .1 && abs(m.s.ay - 1) < .1, after: {x: 2, y: 2},
            yes: '맞았어요.<br>왼쪽으로 1, 위로 1이에요', yp: '가로 평균 속도는 6 ÷ 2 = 3 m/s라서 나중 속도가 2 m/s예요. 그러니 1초에 1 m/s씩 줄어야 해요. 세로는 평균 1 m/s라서 1초에 1 m/s씩 커져요.',
            no: ({s}) => `2초 뒤에 가로 ${num(4 + vx(s), 1)} m, 세로 ${num(vy(s), 1)} m인 곳이었어요. 두 방향을 따로 맞춰 보세요.`,
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo(m, 1), q = m.small ? 17 : 38, e = m.small ? 13 : 18, L = hypot(m.s.ax, m.s.ay) || 1;
      return [{id: 'ax', x: G.dx + m.s.ax * q + m.s.ax / L * e, y: G.dy - m.s.ay * q - (L === 1 && !m.s.ax && !m.s.ay ? e : m.s.ay / L * e), r: 36}];
    },
    pull(m, id, x, y) {
      const G = geo(m, 1), q = m.small ? 17 : 38, e = m.small ? 13 : 18, dx = min(0, x - G.dx), dy = max(0, G.dy - y), L = hypot(dx, dy) || 1, l = max(0, L - e) / q;
      m.set({ax: clamp(round(dx / L * l * 2) / 2, -3, 0), ay: clamp(round(dy / L * l * 2) / 2, 0, 2)}, abs(dx) > dy ? 'ax' : 'ay');
      rest(m);
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, G = geo(m, 1), {X, Y, k, bx, by} = G, aw = small ? 3.4 : 5.5, F = ui.fast, p = F ? FAST : run(s), r = .27 * k;
      const lay = [X(4.85), Y(2.95), 3.95 * k, 2.75 * k];
      table(g, w, h, G, small);
      if (ui.two) {
        [[0, '처음 4 m/s'], [2, '2초 뒤 4 m/s']].forEach(([u, n]) => {
          const q = M.PRESETS.ex, a = [r0[0] + M.pos(q, u)[0], r0[1] + M.pos(q, u)[1]], v = M.vel(q, u), x = X(a[0]), y = Y(a[1]);
          puck(g, x, y, r);
          pen.arrow(g, x, y, x + v[0] * U * k * .8, y - v[1] * U * k * .8, PATH, aw);
          pen.chip(g, n, u ? x + r + (small ? 8 : 14) : x + 4 * U * k * .8 + (small ? 8 : 12), y - (u ? 0 : small ? 2 : 4), fs, {al: 'left', c: PATH, W: w});
        });
        return;
      }
      if (F !== 1 && F !== 3 || F === 4) breeze(g, G, p.a, m.t, small);
      /* 바람이 부는 방향을 정하는 판 */
      const dial = () => {
        const q = small ? 17 : 38, {dx, dy} = G, a = p.a, L = M.len(a), ang = L > .05 ? atan2(a[1], a[0]) : PI / 2, ex = dx + a[0] * q, ey = dy - a[1] * q;
        if (F) { fans(g, m, G, -PI / 2); return; }
        fan(g, dx, dy, ang, small ? 11 : 24, m.t, L > .05 ? 1 : 0);
        if (ui.split && L > .05) {
          pen.line(g, [[ex, dy], [ex, ey], [dx, ey]], 'rgba(60,75,90,.45)', 1.6, [4, 4]);
          if (a[0] < -.1) pen.arrow(g, dx, dy, ex, dy, HOR, aw - .6);
          if (a[1] > .1) pen.arrow(g, dx, dy, dx, ey, VER, aw - .6);
        }
        if (L > .05) pen.arrow(g, dx, dy, ex, ey, WIND, aw + 1);
        if (ui.k) { const n = slant.knobs(m)[0]; pen.knob(g, n.x, n.y, WIND, -ang, m.hot === 'ax' || m.hold === 'ax', small ? 10 : 13); }
        else if (!small && L > .05) pen.text(g, '바람', ex - 4, ey - 18, 15, {c: C.green, w: 600});
      };
      if (ui.goal) {
        const x = X(r0[0] + 6), y = Y(r0[1] + 2);
        for (const [q, c] of [[.5, '#f0b429'], [.36, '#fff'], [.22, '#f0b429']]) pen.dot(g, x, y, q * k, c);
        if (ui.wait) { pen.line(g, [[X(r0[0]), Y(r0[1])], [x, Y(r0[1])], [x, y + .5 * k]], 'rgba(60,75,90,.4)', 1.8, [5, 5]); pen.text(g, '6 m', X(3.7), Y(r0[1]) + (small ? -10 : -14), fs - 1, {c: HOR, w: 600}); pen.text(g, '2 m', x + (small ? 8 : 12), Y(1), fs - 1, {al: 'left', c: C.orangeT, w: 600}); }
      }
      if (ui.wait) { puck(g, X(r0[0]), Y(r0[1]), r); pen.arrow(g, X(r0[0]), Y(r0[1]), X(r0[0] + 4 * U * .7), Y(r0[1]), PATH, aw); dial(); return; }
      /* 속도 (3, 4)로 출발해 아래로 밀리는 퍽 */
      if (F) {
        const top = 4 / 3, P0 = u => { const q = M.pos(p, u); return [X(q[0]), Y(q[1])]; };
        if (F === 1) {
          puck(g, ...P0(0), r);
          const v = p.v0, a = P0(0);
          pen.arrow(g, ...a, a[0] + v[0] * U * k, a[1], HOR, aw);
          pen.arrow(g, ...a, a[0], a[1] - v[1] * U * k, VER, aw);
          pen.chip(g, '3 m/s', a[0] + v[0] * U * k + (small ? 7 : 12), a[1], fs, {al: 'left', c: HOR});
          pen.chip(g, '4 m/s', a[0] + (small ? 9 : 14), a[1] - v[1] * U * k + (small ? 6 : 8), fs, {al: 'left', c: C.orangeT});
          return;
        }
        const t = F === 3 ? top : F === 4 ? min(8 / 3, still ? 9 : m.t * .65 % 3.9) : loop(m, 2);
        dial();
        if (F === 4) {
          for (const d of [.5, 1]) { const a = P0(top - d), b = P0(top + d); pen.line(g, [a, b], 'rgba(60,75,90,.5)', 1.8, [5, 5]); puck(g, ...a, r, .4); puck(g, ...b, r, .4); pen.chip(g, `앞뒤로 ${d}초`, (a[0] + b[0]) / 2, a[1], fs - 1, {c: TIME}); }
          pen.line(g, Array.from({length: 41}, (_, i) => P0(8 / 3 * i / 40)), 'rgba(160,58,148,.3)', aw);
        }
        if (F === 2) {
          beads(g, m, G, p, t, {y: []});
          const a = P0(0), b = P0(2);
          pen.line(g, [a, [b[0], a[1]], b], 'rgba(60,75,90,.45)', 1.8, [5, 5]);
          pen.chip(g, '6 m', (a[0] + b[0]) / 2, a[1], fs, {c: HOR});
          pen.chip(g, '2 m', b[0] + (small ? 6 : 10), (a[1] + b[1]) / 2 + (small ? 4 : 0), fs, {al: 'left', c: C.orangeT});
        }
        slide(g, m, G, p, t, {T: 2, part: F !== 3, ghost: F === 2 ? 1 : 0});
        if (F === 3) { const a = P0(top); pen.arrow(g, ...a, a[0] + 3 * U * k, a[1], HOR, aw); pen.chip(g, '세로 속도 0', a[0], a[1] - r - (small ? 13 : 20), fs, {c: C.orangeT}); }
        return;
      }
      if (ui.hodo) hodo(g, m, ...lay, p, ui.goal ? 2 : loop(m, 2));
      const t = ui.goal ? min(2, still ? 2 : m.t) : loop(m, 2);
      beads(g, m, G, p, t, {x: ui.x ? (ui.x === 1 ? ['7', '5', '3', '1'] : []) : null, y: ui.y ? (ui.y === 1 ? ['1', '3', '5', '7'] : []) : null, guide: ui.guide});
      if (ui.vt) {
        const [x, y, W0, H0] = lay, px = small ? 13 : 15, a = x + (small ? 22 : 34), b = y + H0 - (small ? 19 : 28), ww = W0 - (small ? 32 : 54), hh = H0 - (small ? 40 : 66), T = u => a + ww * u / 2, V = v => b - hh * v / 4;
        card(g, x, y, W0, H0);
        pen.area(g, [[a, b], [a, V(4)], [T(t), V(4 - 2 * t)], [T(t), b]], 'rgba(35,96,196,.16)');
        pen.area(g, [[a, b], [T(t), V(2 * t)], [T(t), b]], 'rgba(217,100,12,.18)');
        pen.line(g, [[a, V(4.3)], [a, b], [T(2) + 6, b]], C.mute, 1.6);
        pen.line(g, [[a, V(2)], [T(2), V(2)]], C.ink, 1.6, [5, 5]);
        pen.line(g, [[a, V(4)], [T(2), V(0)]], HOR, aw - 1);
        pen.line(g, [[a, V(0)], [T(2), V(4)]], VER, aw - 1);
        pen.text(g, '4', a - (small ? 8 : 13), V(4), px, {halo: 0});
        pen.text(g, '2', a - (small ? 8 : 13), V(2), px, {halo: 0, w: 600});
        pen.text(g, '속도 (m/s)', x + (small ? 7 : 14), y + (small ? 11 : 18), px, {al: 'left', halo: 0, c: C.soft});
        pen.text(g, '2초', T(2), b + (small ? 10 : 15), px, {halo: 0, c: C.soft});
        pen.text(g, '가로', T(1.7) + (small ? 3 : 8), V(1.35), px, {c: HOR, w: 600});
        pen.text(g, '세로', T(2) - (small ? 12 : 16), V(4) - (small ? 9 : 13), px, {c: C.orangeT, w: 600});
      }
      slide(g, m, G, p, t, {T: 2, way: 1, part: ui.part, vel: ui.hodo && !ui.part});
      if (ui.dial) dial();
    },
  };
  Flow.add('A1-06', {parts: [wind, slant]});
})();
