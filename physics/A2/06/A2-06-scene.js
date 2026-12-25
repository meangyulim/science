/* A2-06 단진자의 에너지: 과학관 천장에 매단 공을 코앞에서 놓는다. 실이 당기는 힘은 일을 하지 않아서 처음 높이가 맨 아래 빠르기를 정하고,
   맨 아래에서는 실이 무게보다 세게 당기며, 에너지는 한 번 오가는 동안 두 번 되풀이된다.
   실 1.6 m, 공 0.5 kg, 60°(개념서 예제). 계산은 A2-06-model.js (g = 10 m/s², 공기 저항 없음, 큰 각의 정확한 해) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, still} = Flow, M = window.A2_06;
  const {min, max, abs, round, PI, sin, cos, atan2, sqrt} = Math, RAD = PI / 180;
  const TH = '#8a6100', HI = C.green, SPD = C.blue, KE = C.orange, KET = C.orangeT, TEN = C.plum, INK = '#46596a';
  const L = 1.6, PV = 2.3, SP = .55;                            /* 실의 길이, 매단 곳의 높이, 느린 화면 */
  const at = (g, x, y, a, s, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); f(); g.restore(); };
  const drop = th => M.height(L, th * RAD);

  /* ── 자리 ── */
  const geo = m => {
    const {w, h, A, small} = m, W = w - A.x0, yb = h - (small ? 16 : 40), k = min(W / 4.1, (yb - A.y0 - (small ? 12 : 26)) / PV), cx = A.x0 + (W - 4.1 * k) / 2 + 1.75 * k;
    return {k, cx, yb, yp: yb - PV * k, X: x => cx + x * k, Y: y => yb - y * k, r: max(6, .085 * k)};
  };
  const P = (G, th, l = L, px = 0) => [G.X(px + l * sin(th)), G.yp + l * G.k * cos(th)];

  /* ── 그림 조각 ── */
  const hall = (g, w, h, m, G) => {
    const {small} = m, {cx, yb, k} = G;
    pen.fade(g, 0, 0, w, yb, '#eeebf6', '#faf9fc');
    /* 벽에 그린 별과 토성 */
    for (const [x, y, q] of [[-1.72, 1.5, 1], [-1.2, 1.02, .7], [-.95, .34, 1], [.98, .42, .8], [1.3, .9, 1], [2.2, .7, .8], [-2.3, .95, .8], [-2.6, 1.9, 1], [-.5, 2.02, .7], [.62, 1.98, .7]]) {
      const X = cx + x * k, Y = yb - y * k, R = q * (small ? 4 : 7);
      pen.area(g, [[X, Y - R], [X + R * .24, Y - R * .24], [X + R, Y], [X + R * .24, Y + R * .24], [X, Y + R], [X - R * .24, Y + R * .24], [X - R, Y], [X - R * .24, Y - R * .24]], '#d8d0ea');
    }
    const sx = cx - 1.45 * k, sy = yb - .56 * k;
    pen.dot(g, sx, sy, .12 * k, '#ecdcc0');
    at(g, sx, sy, -.35, 1, () => { g.beginPath(); g.ellipse(0, 0, .22 * k, .06 * k, 0, 0, 7); g.strokeStyle = '#d9c39b'; g.lineWidth = small ? 1.4 : 2.4; g.stroke(); });
    pen.fade(g, 0, yb, w, h - yb, '#c9cddb', '#b4bacb');
    pen.line(g, [[0, yb], [w, yb]], '#a3aabd', small ? 2 : 3);
  };
  const beam = (g, w, m, G, x0 = m.A.x0) => {
    const {small} = m, y = G.yp - (small ? 9 : 17), t = small ? 7 : 13;
    pen.box(g, x0 ? x0 - 6 : -6, y, w - x0 + 12, t, x0 ? 4 : 0, '#8e97a8');
    pen.box(g, x0 ? x0 - 6 : -6, y, w - x0 + 12, t * .36, x0 ? 4 : 0, '#b4bccb');
  };
  const hook = (g, m, x, y) => { const z = m.small ? .6 : 1; pen.box(g, x - 7 * z, y - 6 * z, 14 * z, 9 * z, 2, '#4c586b'); pen.dot(g, x, y + 3 * z, 3.6 * z, '#4c586b'); };
  const bob = (g, a, b, r, c = '#d9a52e', al = 1) => {
    g.save();
    g.globalAlpha *= al;
    pen.line(g, [a, b], '#5b6675', max(1.4, r * .15));
    pen.ball(g, b[0], b[1], r, c);
    const n = atan2(b[1] - a[1], b[0] - a[0]);
    pen.box(g, b[0] - cos(n) * r * 1.08 - r * .22, b[1] - sin(n) * r * 1.08 - r * .22, r * .44, r * .44, r * .15, '#4c586b');
    g.restore();
  };
  /* 옆모습의 사람. (x, y) 는 코끝, 1 = 1 cm, 왼쪽을 본다 */
  const person = (g, x, y, z) => at(g, x, y, 0, z, () => {
    const skin = '#f0c6a0', hair = '#3b2f2c', top = '#4f7fb8';
    pen.box(g, 9, 76, 13, 68, 5, '#3c4a63'); pen.box(g, 15, 76, 12, 68, 5, '#475671');
    pen.box(g, 1, 141, 20, 9, 4.5, '#a8402f'); pen.box(g, 9, 141, 20, 9, 4.5, '#cf5a43'); pen.box(g, 9, 147, 20, 3, 1.5, '#fff');
    pen.box(g, 11, 8, 9, 14, 3, '#e3b48c');
    g.beginPath(); g.moveTo(9, 19); g.quadraticCurveTo(3, 24, 4, 44); g.lineTo(6, 82); g.lineTo(29, 82); g.lineTo(30, 40); g.quadraticCurveTo(30, 20, 20, 17); g.closePath(); g.fillStyle = top; g.fill();
    pen.box(g, 6, 77, 23, 5, 1, '#3f6a9d');
    pen.line(g, [[20, 27], [27, 48], [31, 66]], '#6a97cc', 9); pen.dot(g, 32, 71, 4.6, skin);
    g.beginPath(); g.ellipse(12, -2, 10, 12.4, 0, 0, 7); g.fillStyle = skin; g.fill();
    pen.area(g, [[3.4, -5], [0, 1], [3.2, 3]], skin); pen.dot(g, 1.3, .9, 1.4, skin);
    g.beginPath(); g.moveTo(3, -8); g.quadraticCurveTo(5, -18, 16, -16.5); g.quadraticCurveTo(26, -14, 23.5, 4); g.lineTo(18.5, 8); g.quadraticCurveTo(18, -4, 12, -7); g.quadraticCurveTo(7, -8.5, 3, -8); g.closePath(); g.fillStyle = hair; g.fill();
    pen.dot(g, 15.2, 0, 2.2, '#e3b48c');
    pen.dot(g, 6, -2.4, 1.2, '#2b2422'); pen.line(g, [[4, -5.4], [7.6, -5.8]], hair, 1);
    pen.line(g, [[4.6, 6], [8, 5.4]], '#b5614f', 1.2);
  });
  /* 사람은 60° 자리에 서 있고, 더 크게 벌리면 뒤로 물러난다 */
  const stand = (g, G, th) => person(g, G.X(L * sin(60 * RAD) + .1 + clamp((th - 58) / 10, 0, 1) * .62), G.Y(1.5), G.k / 100);
  const fan = (g, m, G, th, k = .34, c = TH) => {
    const q = k * G.k, a = PI / 2 - th * RAD;
    g.beginPath(); g.moveTo(G.cx, G.yp); g.arc(G.cx, G.yp, q, a, PI / 2); g.closePath(); g.fillStyle = 'rgba(200,150,30,.2)'; g.fill();
    pen.line(g, [[G.cx, G.yp], [G.cx, G.yp + L * G.k]], 'rgba(70,89,106,.4)', 1.5, [5, 5]);
    pen.text(g, `${num(th)}°`, G.cx + (q + (m.small ? 13 : 20)) * sin(th * RAD / 2), G.yp + (q + (m.small ? 11 : 16)) * cos(th * RAD / 2), m.fs, {c, w: 700});
  };
  const grip = (g, m, G, col = TH) => { const [x, y] = P(G, m.s.th * RAD); pen.knob(g, x, y, col, PI / 2 + PI / 2 - m.s.th * RAD, m.hot === 'th' || m.hold === 'th', m.small ? 11 : 14); };
  const knobs = m => { if (!m.ui.k) return []; const G = geo(m), [x, y] = P(G, m.s.th * RAD); return [{id: 'th', x, y, r: m.small ? 32 : 46}]; };
  const pull = (m, id, x, y) => { const G = geo(m); m.set({th: clamp(round(atan2(max(0, x - G.cx), y - G.yp) / RAD / 5) * 5, 10, 90)}, 'th'); };
  const swing = (m, th0, l = L, gg = 10) => m.ui.hang || m.hold ? 0 : still ? M.period(l, gg, th0) * .1 : m.t * SP;

  /* ══ 1. 맨 아래에서의 속력 ══ */
  const H = s => drop(s.th), V = s => sqrt(20 * H(s)), KM = s => s.m * 10 * H(s);
  const speed = {
    k: '속력', nick: '맨 아래에서의 속력',
    s: {th: 60, m: .5}, b: {th: 60, m: .5}, act: 'th', cols: '1.05fr 1.05fr 1.2fr',
    n: {
      th: {i: 1, at: [0, 0], n: '놓는 각', u: '°', min: 10, max: 90, step: 5, x0: 0, c: TH, tag: () => ''},
      m: {i: 1, at: [0, 1], n: '공의 질량', u: 'kg', d: 1, min: .5, max: 2, step: .5, x0: 0, c: INK},
      h: {at: [1, 0], n: '처음 높이', u: 'm', d: 2, c: HI, f: H, e: s => `1.6 × (1 − cos ${tint(TH, num(s.th) + '°')})`},
      v: {at: [2, 0], n: '맨 아래 속력', u: 'm/s', d: 1, c: SPD, f: V, e: s => `√(2 × 10 × ${tint(HI, num(H(s), 2))})`},
      K: {at: [2, 1], n: '운동 에너지', u: 'J', d: 1, c: KE, t: KET, f: KM, e: s => `${tint(INK, num(s.m, 1))} × 10 × ${tint(HI, num(H(s), 2))}`},
    },
    l: [['th', 'h', '크게 벌릴수록 높아져요'], ['h', 'v', '내려온 만큼 빨라져요'], ['h', 'K'], ['m', 'K', '무거울수록 많아요']],
    claim({s}) { return `${num(s.th)}°에서 놓으면<br>맨 아래에서 ${num(V(s), 1)} m/s예요`; },
    steps: [
      {
        k: '예상', h: '돌아온 공은<br>코에 닿을까요?', p: '코앞에서 공을 가만히 놓았어요. 건너편까지 갔다가 되돌아와요. 사람은 그 자리에 서 있어요.',
        s: {th: 60, m: .5}, show: [], fix: 1, ui: {hang: 1, nose: 1, nt: 1}, ask: ['처음 자리까지만 온다', '더 멀리 와서 부딪힌다', '한참 못 미친다'], ok: 0,
        a: {h: '코앞에서 멈췄다가<br>다시 돌아가요', p: ['맞아요. 처음 높이보다 높이 올라갈 에너지가 없어요.', '더 멀리 오려면 처음보다 높이 올라가야 해요. 그럴 에너지는 아무도 주지 않았어요.', '잃는 에너지가 거의 없어서 처음 높이까지 되돌아와요. 진짜 공은 공기 때문에 아주 조금 못 미쳐요.'], show: ['h'], ui: {hang: 0, back: 1, nt: 1}},
        go: '왜 그럴까요?',
      },
      {
        k: '높이', h: '60°로 벌리면<br>공이 0.8 m 높아져요', p: '실은 1.6 m예요. 기울이면 세로로는 cos 60°인 0.8 m만 내려와요. 나머지 0.8 m가 올라간 높이예요.',
        s: {th: 60, m: .5}, show: ['h'], lit: ['th', 'h'], fix: 1, ui: {hang: 1, tall: 1, nt: 1},
      },
      {
        k: '실', h: '실은 공을 당기지만<br>일은 하지 않아요', p: '실이 당기는 쪽과 공이 가는 쪽은 언제나 수직이에요. 그래서 빨라지게도 느려지게도 못 해요. 빠르기를 바꾸는 것은 중력뿐이에요.',
        s: {th: 60, m: .5}, show: ['h'], lit: ['h', 'v'], fix: 1, ui: {perp: 1, nt: 1},
      },
      {
        k: '합치기', h: '0.8 m를 내려오면<br>4 m/s가 돼요', p: '높이 에너지 4 J이 맨 아래에서 모두 운동 에너지가 돼요. ½v² = 10 × 0.8이라서 v = 4 m/s예요. 올라가면 다시 높이로 바뀌어요.',
        s: {th: 60, m: .5}, fix: 1, ui: {en: 1, nt: 1},
      },
      {
        k: '질량', h: '2배로 무거워도<br>빠르기는 똑같아요', p: '높이 에너지가 2배지만 움직여야 할 질량도 2배예요. 그래서 발을 맞춰 움직여요. 운동 에너지만 2배예요.',
        s: {th: 60, m: 1}, b: {th: 60, m: .5}, act: 'm', fix: 1, ui: {pair: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => speed.claim(m), p: '공을 끌어 더 높이 또는 더 낮게 놓아 보세요. <b>½mv² = mgl(1 − cos θ)</b>', s: {th: 45, m: .5}, ui: {en: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '옳은 것만<br>모두 고르면?', p: '같은 길이의 실에 A(질량 m)와 B(질량 2m)를 매달고 같은 각에서 놓았어요.<br>ㄱ. 맨 아래에서 B가 A보다 빠르다.<br>ㄴ. 맨 아래의 운동 에너지는 B가 A의 2배이다.<br>ㄷ. 운동 에너지가 가장 커지는 간격은 A와 B가 같다.',
            s: {th: 25, m: 1}, b: {th: 25, m: .5}, act: 'm', show: [], lit: [], fix: 1, keep: 1, ui: {pair: 1, q: 1, nt: 1}, after: {q: 0}, ask: ['ㄱ, ㄴ', 'ㄴ, ㄷ', 'ㄱ, ㄴ, ㄷ'], ok: 1,
            yes: '맞았어요. ㄴ과 ㄷ이에요', yp: '높이차가 같으면 속력은 같고 운동 에너지는 질량에 비례해요. 두 공은 맨 아래를 늘 함께 지나가요.',
            why: ['½mv² = mgh의 양쪽에 모두 질량이 있어요. 그림에서 두 공이 맨 아래를 지나는 때도 견줘 보세요.', '', '하나는 틀렸어요. ½mv² = mgh의 양쪽에 모두 질량이 있어요.'],
          },
          {
            h: '맨 아래 속력을<br>√2배로 만들어 보세요', p: '60°에서 놓으면 4 m/s예요. 공을 끌어 √2배인 약 5.7 m/s가 되는 각을 찾은 다음 확인해 보세요.',
            s: {th: 60, m: .5}, b: {th: 60, m: .5}, act: 'th', show: [], lit: ['th'], fix: ['m'], ui: {k: 1, hang: 1, nt: 1}, after: {hang: 0, k: 0, en: 1}, btn: '확인',
            ok: m => abs(m.s.th - 90) < 2, yes: '맞았어요. 90°예요', yp: '속력이 √2배면 v²은 2배예요. 그래서 처음 높이도 2배인 1.6 m, 곧 실이 수평이 되는 높이예요.',
            no: ({s}) => (s.th < 60 ? '4 m/s보다 느려졌어요. 처음 높이가 더 높아야 해요.' : '아직 모자라요. v²이 몇 배가 되어야 하는지, 그러면 처음 높이는 몇 배여야 하는지 생각해 보세요.'),
          },
        ],
      },
    ],
    knobs, pull,
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, G = geo(m), {X, Y, k, yp, yb, r} = G, a0 = s.th * RAD, T = M.period(L, 10, a0);
      let t = swing(m, a0);
      if (ui.back) t = still ? T : min(T, m.t * SP * 1.25 % (T + .8));
      const q = M.state(t, L, 10, a0), B = P(G, q.th), hl = Y(PV - L * cos(a0)), base = Y(PV - L);
      hall(g, w, h, m, G);
      beam(g, w, m, G);
      if (ui.pair) return twins(g, w, m, G, q, a0);
      if (ui.back) {
        pen.line(g, [[X(-L * sin(a0)) - r * 2, hl], [X(L * sin(a0)) + r, hl]], HI, small ? 2 : 2.6, [7, 5]);
        bob(g, P(G, 0, 0), P(G, -a0), r, '#d9a52e', .3);
        g.beginPath(); g.arc(G.cx, yp, L * k, PI / 2 - a0, PI / 2 + a0); g.strokeStyle = 'rgba(70,89,106,.22)'; g.lineWidth = small ? 2 : 3; g.stroke();
        pen.chip(g, small ? '같은 높이' : '건너편에서도 같은 높이', X(-.42), hl - (small ? 13 : 20), fs, {c: HI, W: w});
      }
      if (ui.tall) {
        const x = G.cx;
        fan(g, m, G, s.th);
        pen.line(g, [[X(-.7), hl], [X(L * sin(a0)), hl]], HI, 2, [6, 5]);
        pen.line(g, [[X(-.7), base], [x + r, base]], 'rgba(31,127,76,.6)', 2, [6, 5]);
        pen.span(g, x, yp + 3, x, hl - 2, INK, small ? 2.4 : 3.2, small ? 4 : 6);
        pen.span(g, x, hl + 2, x, base, HI, small ? 3 : 4.4, small ? 4 : 7);
        bob(g, P(G, 0, 0), P(G, 0), r, '#d9a52e', .35);
        pen.chip(g, small ? '0.8 m' : '1.6 × cos 60° = 0.8 m', x - (small ? 6 : 12), (yp + hl) / 2, fs, {al: 'right', c: INK, W: w});
        pen.chip(g, small ? '0.8 m' : '올라간 높이 0.8 m', x - (small ? 6 : 12), (hl + base) / 2, fs, {al: 'right', c: HI, W: w});
        pen.chip(g, '1.6 m', X(L * sin(a0) * .62) + (small ? 6 : 14), yp + L * k * cos(a0) * .5 - (small ? 4 : 8), fs, {al: 'left', c: INK, W: w});
      }
      if (ui.en) {
        pen.line(g, [[X(-L * sin(a0)) - r, hl], [X(L * sin(a0)) + r, hl]], INK, small ? 2 : 2.6, [7, 5]);
        pen.line(g, [[X(-L * sin(a0)) - r, base], [X(L * sin(a0)) + r, base]], 'rgba(70,89,106,.4)', 1.6);
        g.beginPath(); g.arc(G.cx, yp, L * k, PI / 2 - a0, PI / 2 + a0); g.strokeStyle = 'rgba(70,89,106,.2)'; g.lineWidth = small ? 2 : 3; g.stroke();
        const W = small ? 6 : 10;
        g.fillStyle = 'rgba(217,100,12,.85)'; g.fillRect(B[0] - W / 2, hl, W, max(0, B[1] - hl));
        g.fillStyle = 'rgba(31,127,76,.85)'; g.fillRect(B[0] - W / 2, B[1], W, max(0, base - B[1]));
        const e = M.energies(s.m, 10, L, a0, q.th), it = [['운동', e.K, KET, KE], ['높이', e.U, HI, HI]], st = small ? 84 : 124, y = Y((PV - L) * .42);
        pen.box(g, G.cx - st - (small ? 8 : 14), y - (small ? 13 : 19), 2 * st + (small ? 8 : 16), small ? 26 : 38, 8, 'rgba(255,255,255,.9)');
        it.forEach(([n, v, c, b], i) => { const x = G.cx + (i - 1) * st; pen.box(g, x, y - (small ? 5 : 7), small ? 10 : 14, small ? 10 : 14, 3, b); pen.text(g, `${n} ${num(v, 1)} J`, x + (small ? 14 : 21), y, fs, {al: 'left', w: 600, c, halo: 0}); });
      }
      if (ui.k) fan(g, m, G, s.th, .3);
      if (ui.k && t > .02) bob(g, P(G, 0, 0), P(G, a0), r, '#d9a52e', .35);
      bob(g, P(G, 0, 0), B, r);
      hook(g, m, G.cx, yp);
      if (ui.perp) {
        const T0 = M.tension(s.m, 10, L, a0, q.th), n = [-sin(q.th), -cos(q.th)], u = [cos(q.th), -sin(q.th)], d = (.32 + T0 * .045) * k, e = q.v * k * .16, z = small ? 8 : 14, sg = q.v < 0 ? -1 : 1;
        pen.arrow(g, B[0], B[1], B[0] + n[0] * d, B[1] + n[1] * d, TEN, small ? 4 : 6.5);
        if (abs(e) > 4) {
          pen.arrow(g, B[0], B[1], B[0] + u[0] * e, B[1] + u[1] * e, SPD, small ? 4 : 6.5);
          pen.line(g, [[B[0] + n[0] * (r + z), B[1] + n[1] * (r + z)], [B[0] + n[0] * (r + z) + u[0] * sg * (r + z), B[1] + n[1] * (r + z) + u[1] * sg * (r + z)], [B[0] + u[0] * sg * (r + z), B[1] + u[1] * sg * (r + z)]], INK, 2);
        }
        pen.chip(g, '실이 당기는 쪽', X(-.62), Y(.36), fs, {c: TEN, W: w});
        pen.chip(g, '공이 가는 쪽', X(.62), Y(.36), fs, {c: SPD, W: w});
      }
      if (ui.en && abs(q.th) < 9 * RAD) pen.chip(g, `${num(abs(q.v), 1)} m/s`, B[0] + r * 1.6, B[1] - r * 1.8, fs, {al: 'left', c: SPD, W: w});
      stand(g, G, s.th);
      if (ui.nose) pen.chip(g, '?', X(L * sin(a0)) - (small ? 14 : 26), hl - (small ? 18 : 32), fs + 2, {c: C.ink, W: w});
      if (ui.k && t <= .02) grip(g, m, G); else if (ui.k) { const [x, y] = P(G, a0); pen.knob(g, x, y, TH, PI - a0, m.hot === 'th', small ? 11 : 14); }
    },
  };
  /* 질량만 다른 두 공을 나란히 */
  function twins(g, w, m, G, q, a0) {
    const {ui, small, fs} = m, {X, Y, r} = G, D = .34, A = P(G, q.th, L, -D), B = P(G, q.th, L, D);
    for (const d of [-D, D]) { g.beginPath(); g.arc(X(d), G.yp, L * G.k, PI / 2 - a0, PI / 2 + a0); g.strokeStyle = 'rgba(70,89,106,.18)'; g.lineWidth = small ? 2 : 3; g.stroke(); }
    bob(g, P(G, 0, 0, -D), A, r);
    bob(g, P(G, 0, 0, D), B, r * 1.27, '#5f7fa6');
    hook(g, m, X(-D), G.yp); hook(g, m, X(D), G.yp);
    const n = [ui.nt ? 'A, m' : 'A, 0.5 kg', ui.nt ? 'B, 2m' : 'B, 1 kg'], y = Y(.3);
    pen.chip(g, n[0], X(-D) - (small ? 4 : 0), y, fs, {c: '#8a6100', W: w});
    pen.chip(g, n[1], X(D) + (small ? 8 : 0), y, fs, {c: '#3f6292', W: w});
    if (!ui.q && abs(q.th) < 14 * RAD) pen.chip(g, `둘 다 ${num(abs(q.v), 1)} m/s`, X(0), G.yp + L * G.k * .72, fs, {c: SPD, W: w});
    if (ui.q) return;
    /* 운동 에너지 기둥 */
    const f = 1 - (1 - cos(q.th)) / (1 - cos(a0)), bw = (small ? .15 : .16) * G.k, y0 = Y(.42);
    [[1.9, .55, '#d9a52e', 'A'], [2.13, 1.1, '#5f7fa6', 'B']].forEach(([x, hh, c, t], i) => {
      const X0 = X(x), H1 = hh * G.k;
      pen.box(g, X0, y0 - H1, bw, H1, 3, 'rgba(255,255,255,.85)');
      pen.box(g, X0, y0 - H1 * f, bw, H1 * f, 3, c);
      pen.line(g, [[X0, y0 - H1], [X0 + bw, y0 - H1]], INK, 2);
      pen.text(g, t, X0 + bw / 2, y0 + (small ? 10 : 15), fs, {w: 600, c: INK});
      pen.text(g, i ? '2배' : '', X0 + bw / 2, y0 - H1 - (small ? 10 : 15), fs, {w: 700, c: KET});
    });
    if (!small) pen.text(g, '운동 에너지', X(2.09), y0 + 38, fs, {c: KET, w: 600});
  }

  /* ══ 2. 실이 당기는 힘 ══ */
  const CN = s => s.m * V(s) ** 2 / L, WT = s => s.m * 10, TB = s => WT(s) + CN(s), NM = .052;       /* 화살표: 1 N 에 0.052 m */
  const dial = (g, m, G, v, o = {}) => {
    const {small, fs} = m, k = G.k, R = (small ? .29 : .33) * k, x = G.X(small ? 2.04 : 1.96), y = G.yp + (small ? .42 : .46) * k, A0 = PI * .8, A1 = PI * 2.2, a = n => A0 + (A1 - A0) * n / 30;
    pen.line(g, [[x, G.yp - 4], [x, y - R]], '#4c586b', small ? 4 : 7);
    pen.dot(g, x, y, R + (small ? 3 : 5), '#5c6980'); pen.dot(g, x, y, R, '#fff');
    if (o.cut) { g.beginPath(); g.arc(x, y, R * .86, a(20), a(30)); g.strokeStyle = 'rgba(201,58,46,.75)'; g.lineWidth = R * .2; g.stroke(); }
    for (let i = 0; i <= 30; i += 5) { const q = a(i); pen.line(g, [[x + cos(q) * R * .76, y + sin(q) * R * .76], [x + cos(q) * R * .94, y + sin(q) * R * .94]], INK, small ? 1.5 : 2.2); if (!small && i % 10 === 0) pen.text(g, String(i), x + cos(q) * R * .54, y + sin(q) * R * .54, 13, {c: INK, halo: 0}); }
    if (v != null) { const q = a(clamp(v, 0, 31)); pen.line(g, [[x - cos(q) * R * .16, y - sin(q) * R * .16], [x + cos(q) * R * .8, y + sin(q) * R * .8]], TEN, small ? 2.5 : 4); }
    pen.dot(g, x, y, small ? 3 : 5, '#4c586b');
    pen.chip(g, v == null ? '? N' : `${num(v, 1)} N`, x, y + R + (small ? 14 : 24), fs + (small ? 0 : 2), {c: TEN, W: m.w});
    if (!small) pen.text(g, '실이 당기는 힘', x, y + R + 54, fs, {c: TEN, w: 600});
  };
  const pullS = {
    k: '실의 힘', nick: '실이 당기는 힘',
    s: {th: 60, m: .5}, b: {th: 60, m: .5}, act: 'th', cols: '1fr 1fr 1.05fr 1.15fr',
    n: {
      th: {i: 1, at: [0, 0], n: '놓는 각', u: '°', min: 10, max: 90, step: 5, x0: 0, c: TH, tag: () => ''},
      m: {i: 1, at: [0, 1], n: '공의 질량', u: 'kg', d: 1, min: .5, max: 1, step: .1, x0: 0, c: INK},
      v: {at: [1, 0], n: '맨 아래 속력', u: 'm/s', d: 1, c: SPD, f: V, e: s => `√(2 × 10 × ${num(H(s), 2)})`},
      c: {at: [2, 0], n: '길을 꺾는 힘', u: 'N', d: 1, c: KE, t: KET, f: CN, e: s => `${tint(INK, num(s.m, 1))} × ${tint(SPD, num(V(s), 1) + '²')} ÷ 1.6`},
      w: {at: [2, 1], n: '공의 무게', u: 'N', d: 1, c: INK, f: WT, e: s => `${tint(INK, num(s.m, 1) + ' kg')} × 10`},
      T: {at: [3, .5], n: '실이 당기는 힘', u: 'N', d: 1, c: TEN, f: TB, e: s => `${tint(INK, num(WT(s), 1))} + ${tint(KET, num(CN(s), 1))}`},
    },
    l: [['th', 'v'], ['v', 'c', '빠를수록 세게'], ['m', 'c'], ['m', 'w'], ['c', 'T', '꺾어야 하는 만큼 더'], ['w', 'T']],
    claim({s}) { return `${num(s.th)}°에서 놓으면 맨 아래에서<br>무게의 ${trim(TB(s) / WT(s))}배로 당겨요`; },
    steps: [
      {
        k: '예상', h: '맨 아래를 지날 때<br>실은 얼마나 세게 당길까요?', p: '공의 무게는 5 N이에요. 가만히 매달려 있으면 실도 5 N으로 당겨요. 지금은 60°에서 놓아 맨 아래를 지나는 순간이에요.',
        s: {th: 60, m: .5}, show: [], fix: 1, ui: {low: 1, q: 1, nt: 1}, ask: ['5 N보다 약하게', '똑같이 5 N', '5 N보다 세게'], ok: 2,
        a: {h: '10 N이에요<br>무게의 2배예요', p: ['바늘을 보세요. 가장 빠른 맨 아래에서 가장 세게 당겨요.', '가만히 있을 때만 5 N이에요. 바늘은 맨 아래를 지날 때마다 10 N까지 올라가요.', '맞아요. 바늘은 맨 아래를 지날 때마다 10 N까지 올라가요.'], show: ['T'], ui: {low: 0, q: 0, live: 1, nt: 1}},
        go: '왜 더 셀까요?',
      },
      {
        k: '꺾기', h: '똑바로 가려는 공을<br>위로 꺾어야 해요', p: '실이 꺾어 주지 않으면 공은 점선을 따라 곧게 가려고 해요. 둥근 길로 돌리는 데 mv²/l = 5 N이 들어요.',
        s: {th: 60, m: .5}, show: ['v', 'c'], lit: ['v', 'c'], fix: 1, ui: {low: 1, bend: 1, nt: 1},
      },
      {
        k: '양 끝', h: '양 끝에서는<br>2.5 N으로 가장 약해요', p: '멈춘 순간이라 꺾을 일이 없어요. 무게 가운데 실 쪽 몫인 mg cos 60°만 버텨요. 나머지 몫이 공을 움직이는데, 이 몫은 각에 따라 변해요. 그래서 등가속도 운동이 아니에요.',
        s: {th: 60, m: .5}, show: ['v', 'c', 'w'], lit: ['w'], fix: 1, ui: {end: 1, nt: 1},
      },
      {
        k: '합치기', h: '무게를 버티는 5 N에<br>꺾는 힘 5 N을 더해요', p: '그래서 맨 아래에서는 10 N이에요. 속력은 에너지로 구하고, 힘은 도는 운동의 식으로 구해요. 두 번에 나누어 생각하면 쉬워요.',
        s: {th: 60, m: .5}, fix: 1, ui: {low: 1, sum: 1, nt: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => pullS.claim(m), p: '공을 끌어 놓는 각을 바꿔 보세요. 바늘이 맨 아래에서 어디까지 올라가나요? <b>T − mg = mv²/l</b>', s: {th: 45, m: .5}, ui: {live: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '90°에서 놓으면<br>맨 아래에서 몇 N으로 당길까요?', p: '실은 1.6 m, 공은 0.5 kg이에요. 실이 수평이 되게 들었다가 놓았어요.',
            s: {th: 90, m: .5}, b: {th: 60, m: .5}, show: [], lit: [], fix: 1, keep: 1, ui: {hang: 1, q: 1, nt: 1}, after: {hang: 0, low: 1, sum: 1, q: 0}, ask: ['5 N', '10 N', '15 N'], ok: 2,
            yes: '맞았어요. 15 N이에요', yp: '1.6 m를 내려와 v² = 32가 돼요. 꺾는 힘이 0.5 × 32 ÷ 1.6 = 10 N, 무게가 5 N이라서 무게의 3배예요.',
            why: ['무게만 버티는 값이에요. 빠르게 지나는 공은 길도 꺾어 줘야 해요.', '길을 꺾는 힘만 센 값이에요. 실은 무게도 함께 버텨요.', ''],
          },
          {
            h: '실이 끊어지지 않는<br>가장 큰 각을 찾아보세요', p: '20 N보다 세게 당기면 끊어지는 실이에요. 공은 1 kg으로 바꿨어요. 공을 끌어 놓을 자리를 정한 다음 확인해 보세요.',
            s: {th: 30, m: 1}, b: {th: 60, m: 1}, act: 'th', show: [], lit: ['th'], fix: ['m'], ui: {hang: 1, q: 1, k: 1, cut: 1, nt: 1}, after: {hang: 0, q: 0, k: 0, live: 1, cut: 1}, btn: '확인',
            ok: m => abs(m.s.th - 60) < 2, yes: '맞았어요. 60°예요', yp: '무게가 10 N이니 길을 꺾는 데 10 N까지 쓸 수 있어요. v² = 16, 내려온 높이로 0.8 m, 그래서 cos θ = ½이에요.',
            no: ({s}) => (s.th > 60 ? '실이 끊어졌어요. 20 N에서 무게를 빼면 길을 꺾는 데 몇 N까지 쓸 수 있을까요?' : '실은 버텼지만 더 크게 벌려도 돼요. 20 N에서 무게를 빼면 몇 N이 남을까요?'),
          },
        ],
      },
    ],
    knobs, pull,
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, G = geo(m), {X, Y, k, yp, r} = G, a0 = s.th * RAD, T = M.period(L, 10, a0), t = ui.low ? T / 4 : ui.end ? T / 2 : swing(m, a0), q = M.state(t, L, 10, a0), B = P(G, q.th), F = M.tension(s.m, 10, L, a0, q.th), aw = small ? 4 : 7, wt = s.m * 10;
      const n = [-sin(q.th), -cos(q.th)], u = [cos(q.th), -sin(q.th)], R = r * (s.m / .5) ** .333;
      hall(g, w, h, m, G);
      beam(g, w, m, G);
      g.beginPath(); g.arc(G.cx, yp, L * k, PI / 2 - a0, PI / 2 + a0); g.strokeStyle = 'rgba(70,89,106,.2)'; g.lineWidth = small ? 2 : 3; g.stroke();
      if (ui.bend) {
        const y = B[1], xe = X(-1.3);
        pen.line(g, [[B[0], y], [xe, y]], INK, small ? 2 : 3, [7, 6]);
        g.beginPath(); g.arc(G.cx, yp, L * k, PI / 2, PI / 2 + 55 * RAD); g.strokeStyle = KE; g.lineWidth = small ? 3.5 : 5.5; g.stroke();
        for (const d of [28, 39, 50]) { const [x, yy] = P(G, -d * RAD); pen.arrow(g, x, y, x, yy + 3, KE, small ? 2.6 : 4); }
        pen.arrow(g, B[0], y, B[0] - 4 * k * .13, y, SPD, aw);
        pen.chip(g, small ? '곧은 길' : '꺾어 주지 않으면', X(-.95), y + (small ? 15 : 24), fs, {c: INK, W: w});
        pen.chip(g, '실이 꺾은 길', X(-1.05), Y(PV - L * cos(48 * RAD)) - (small ? 22 : 34), fs, {c: KET, W: w});
      }
      if (ui.k) fan(g, m, G, s.th, .3);
      if (ui.k && t > .02) bob(g, P(G, 0, 0), P(G, a0), R, '#d9a52e', .35);
      bob(g, P(G, 0, 0), B, R);
      hook(g, m, G.cx, yp);
      const ar = (v, d, c, o = 0) => pen.arrow(g, B[0] + o, B[1], B[0] + o + d[0] * v * NM * k, B[1] + d[1] * v * NM * k, c, aw);
      if (ui.live) { ar(wt, [0, 1], INK); ar(F, n, TEN); }
      if (ui.q && ui.low) { ar(wt, [0, 1], INK); pen.chip(g, '5 N', B[0] + (small ? 8 : 14), B[1] + wt * NM * k * .8, fs, {al: 'left', c: INK, W: w}); pen.chip(g, '? N', B[0] + (small ? 6 : 12), B[1] - .5 * k, fs, {al: 'left', c: TEN, W: w}); ar(7.5, n, 'rgba(160,58,148,.45)'); }
      if (ui.bend) { ar(CN(s) * 1.9, n, KE); pen.chip(g, '5 N', B[0] + (small ? 6 : 12), B[1] - .4 * k, fs, {al: 'left', c: KET, W: w}); }
      if (ui.end) {
        const z = 2.1, W = wt * z * NM * k, c = cos(a0), sn = sin(q.th), d = [B[0] - n[0] * W * c, B[1] - n[1] * W * c];
        pen.line(g, [[B[0], B[1] + W], d], INK, 1.6, [4, 4]);
        pen.line(g, [[B[0], B[1] + W], [B[0] - u[0] * W * sn, B[1] - u[1] * W * sn]], INK, 1.6, [4, 4]);
        ar(wt * z, [0, 1], INK);
        ar(F * z, n, TEN);
        pen.arrow(g, B[0], B[1], d[0], d[1], SPD, aw);
        pen.arrow(g, B[0], B[1], B[0] - u[0] * W * sn, B[1] - u[1] * W * sn, HI, aw * .8);
        pen.chip(g, '5 N', B[0] + (small ? 0 : 0), B[1] + W + (small ? 13 : 20), fs, {c: INK, W: w});
        pen.chip(g, '2.5 N', B[0] + n[0] * F * z * NM * k + (small ? 4 : 8), B[1] + n[1] * F * z * NM * k - (small ? 14 : 22), fs, {c: TEN, W: w});
        pen.chip(g, small ? '2.5 N' : '실 쪽 몫 2.5 N', d[0] - (small ? 5 : 10), d[1] + (small ? 2 : 4), fs, {al: 'right', c: SPD, W: w});
        pen.chip(g, small ? '움직이는 몫' : '공을 움직이는 몫', B[0] - u[0] * W * sn + (small ? 6 : 12), B[1] - u[1] * W * sn, fs, {al: 'left', c: HI, W: w});
      }
      if (ui.sum) {
        const o = small ? 11 : 20, y1 = B[1] - wt * NM * k, y2 = y1 - CN(s) * NM * k, e = small ? 5 : 10;
        ar(wt, [0, 1], INK);
        ar(F, n, TEN);
        pen.arrow(g, B[0] + o, B[1], B[0] + o, y1, INK, aw * .85);
        pen.arrow(g, B[0] + o, y1, B[0] + o, y2, KE, aw * .85);
        pen.chip(g, small ? `${trim(wt)} N` : `무게를 버티는 ${trim(wt)} N`, B[0] + o + e, (B[1] + y1) / 2 - (small ? 1 : 0), fs, {al: 'left', c: INK, W: w});
        pen.chip(g, small ? `${trim(CN(s))} N` : `길을 꺾는 ${trim(CN(s))} N`, B[0] + o + e, (y1 + y2) / 2 - (small ? 4 : 0), fs, {al: 'left', c: KET, W: w});
        pen.chip(g, `${trim(F)} N`, B[0] - e, (B[1] + y2) / 2, fs, {al: 'right', c: TEN, W: w});
        pen.chip(g, small ? `${trim(wt)} N` : `무게 ${trim(wt)} N`, B[0] - e, B[1] + wt * NM * k * .8, fs, {al: 'right', c: INK, W: w});
      }
      dial(g, m, G, ui.q ? null : F, ui);
      if (ui.k) { const [x, y] = P(G, a0); pen.knob(g, x, y, TH, PI - a0, m.hot === 'th' || m.hold === 'th', small ? 11 : 14); }
    },
  };

  /* ══ 3. 되풀이 ══ */
  const A60 = 60 * RAD, GG = s => (s.g ? 2.5 : 10), QC = 4 * M.ellipK(sin(A60 / 2)), TT = s => QC * sqrt(s.l / GG(s)), V3 = s => sqrt(GG(s) * s.l), K3 = s => .5 * GG(s) * s.l / 2, WIN = 6;
  const again = {
    k: '되풀이', nick: '되풀이되는 시간',
    s: {l: 1.6, g: 0}, b: {l: 1.6, g: 0}, act: 'l', cols: '1fr 1.1fr 1.15fr',
    n: {
      l: {i: 1, at: [0, 0], n: '실의 길이', u: 'm', d: 1, min: .4, max: 1.6, step: .1, x0: 0, c: INK},
      g: {i: 1, at: [0, 1], n: '중력', opts: ['지구', '지구의 ¼'], c: HI},
      T: {at: [1, 0], n: '한 번 오가는 시간', u: '초', d: 2, c: SPD, f: TT, e: s => `6.74 × √(${tint(INK, num(s.l, 1))} ÷ ${tint(HI, trim(GG(s)))})`},
      E: {at: [2, 0], n: '에너지 되풀이', u: '초', d: 2, c: KE, t: KET, f: s => TT(s) / 2, e: s => `${tint(SPD, num(TT(s), 2) + '초')} ÷ 2`},
      v: {at: [1, 1], n: '맨 아래 속력', u: 'm/s', d: 1, c: TEN, f: V3, e: s => `√(2 × ${tint(HI, trim(GG(s)))} × ${num(s.l / 2, 2)})`},
      K: {at: [2, 1], n: '운동 에너지', u: 'J', d: 1, c: KE, t: KET, f: K3, e: s => `½ × 0.5 × ${tint(TEN, num(V3(s), 1) + '²')}`},
    },
    l: [['l', 'T', '길수록 느긋하게'], ['g', 'T'], ['T', 'E', '오갈 때마다 두 번'], ['l', 'v'], ['g', 'v', '셀수록 빠르게'], ['v', 'K']],
    claim({s}) { return `한 번 오가는 데 ${num(TT(s), 1)}초,<br>봉우리 사이는 ${num(TT(s) / 2, 2)}초예요`; },
    steps: [
      {
        k: '예상', h: '한 번 오가는 동안<br>가장 빠른 순간은 몇 번일까요?', p: '놓은 자리에서 출발해 건너편까지 갔다가 놓은 자리로 돌아올 때까지예요.',
        s: {l: 1.6, g: 0}, show: [], fix: 1, ui: {big: 1, hang: 1, nt: 1}, ask: ['한 번', '두 번', '네 번'], ok: 1,
        a: {h: '갈 때 한 번, 올 때 한 번<br>모두 두 번이에요', p: ['돌아오는 길에도 맨 아래를 한 번 더 지나가요.', '맞아요. 맨 아래를 지날 때마다 가장 빨라요.', '가장 빠른 곳은 맨 아래뿐이에요. 가면서 한 번, 오면서 한 번 지나가요.'], show: [], ui: {big: 1, hang: 0, count: 1, nt: 1}},
        go: '그래프로 보기',
      },
      {
        k: '그래프', h: '위치는 2.7초마다 되풀이되고<br>에너지는 그 절반이에요', p: '운동 에너지는 어느 쪽으로 가든 빠르기만 같으면 같아요. 그래서 봉우리가 한 번 오갈 때 두 번 나와요.',
        s: {l: 1.6, g: 0}, show: ['T', 'E'], lit: ['T', 'E'], fix: 1, ui: {T: 1, nt: 1},
      },
      {
        k: '길이', h: '실이 4배 길면<br>2배 오래 걸려요', p: '회색 점선은 0.4 m인 실이에요. 오가는 시간은 길이의 제곱근에 비례해요. 공의 질량은 상관없어요.',
        s: {l: 1.6, g: 0}, b: {l: .4, g: 0}, act: 'l', show: ['T', 'E'], lit: ['l', 'T', 'E'], fix: 1, ui: {T: 1},
      },
      {
        k: '중력', h: '중력이 ¼인 곳에서는<br>모든 것이 느긋해져요', p: '같은 각에서 놓아도 에너지가 ¼, 속력이 ½이에요. 그래서 한 번 오가는 데 2배 걸려요. 실이 당기는 힘도 ¼로 줄어요.',
        s: {l: 1.6, g: 1}, b: {l: 1.6, g: 0}, act: 'g', fix: 1, ui: {T: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => again.claim(m), p: '작은 각이면 2π√(l/g)예요. 지금은 60°로 크게 벌려서 그보다 7% 길어요. 1.6 m면 2.5초가 아니라 2.7초예요.', s: {l: 1, g: 0}, b: {l: 1.6, g: 0}, act: 'l', ui: {T: 1}},
      {
        k: '문제', tasks: [
          {
            h: '이 진자가 한 번 오가는 데<br>얼마나 걸릴까요?', p: '운동 에너지와 시간의 그래프예요. 이웃한 두 봉우리 사이가 1.35초예요.',
            s: {l: 1.6, g: 0}, b: {l: 1.6, g: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {T: 1, q: 1, hang: 1, nt: 1}, after: {q: 0, hang: 0}, ask: ['0.68초', '1.35초', '2.7초'], ok: 2,
            yes: '맞았어요. 2.7초예요', yp: '봉우리 하나는 갈 때, 다음 봉우리는 올 때예요. 두 봉우리에서 빠르기는 같지만 가는 쪽이 반대예요.',
            why: ['거꾸로 나눴어요. 이웃한 두 봉우리 사이에 공은 어디에서 어디까지 갔을까요?', '봉우리 사이는 맨 아래를 지나 다시 맨 아래로 올 때까지예요. 그때 공이 가는 쪽도 같을까요?', ''],
          },
          {
            h: '느려진 진자를 다시<br>2.7초로 맞춰 보세요', p: '중력이 ¼인 곳으로 왔더니 5.4초가 걸려요. 실의 길이를 바꿔 한 번 오가는 데 2.7초가 걸리게 해 보세요.',
            s: {l: 1.6, g: 1}, b: {l: 1.6, g: 0}, act: 'l', show: [], lit: ['l'], fix: ['g'], ui: {nt: 1, goal: 1}, after: {T: 1, goal: 0}, btn: '확인',
            ok: m => abs(m.s.l - .4) < .02, yes: '맞았어요. 0.4 m예요', yp: '√(l ÷ g)가 그대로여야 해요. 중력이 ¼이면 길이도 ¼이어야 하니 1.6 m의 ¼인 0.4 m예요.',
            no: () => '아직 2.7초가 아니에요. 오가는 시간을 절반으로 줄이려면 √(l ÷ g)가 몇 배가 되어야 할까요?',
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {s, b, ui, small, fs, A} = m, gg = GG(s), T = TT(s);
      if (ui.big) {
        const G = geo(m), t = ui.hang ? 0 : still ? T : min(T, m.t * SP % (T + 1.2)), q = M.state(t, L, 10, A60), B = P(G, q.th), y = G.yp + L * G.k;
        hall(g, w, h, m, G);
        beam(g, w, m, G);
        g.beginPath(); g.arc(G.cx, G.yp, L * G.k, PI / 6, PI * 5 / 6); g.strokeStyle = 'rgba(70,89,106,.22)'; g.lineWidth = small ? 2 : 3; g.stroke();
        if (t > .02) bob(g, P(G, 0, 0), P(G, A60), G.r, '#d9a52e', .3);
        bob(g, P(G, 0, 0), B, G.r);
        hook(g, m, G.cx, G.yp);
        if (abs(q.v) > .4) pen.arrow(g, B[0], B[1], B[0] + q.v * cos(q.th) * G.k * .15, B[1] - q.v * sin(q.th) * G.k * .15, SPD, small ? 4 : 7);
        if (ui.count) {
          if (t >= T / 4) pen.chip(g, '1, 가면서', G.cx - (small ? 6 : 12), y + (small ? 24 : 42), fs, {al: 'right', c: SPD, W: w});
          if (t >= T * .75) pen.chip(g, '2, 오면서', G.cx + (small ? 6 : 12), y + (small ? 24 : 42), fs, {al: 'left', c: SPD, W: w});
        }
        return;
      }
      /* 왼쪽에 진자, 오른쪽에 그래프 */
      const W = w - A.x0, pw = W * (small ? .37 : .36), yb = h - (small ? 16 : 40), k = min((pw - 14) / 2.95, (yb - A.y0 - 60) / 1.9), G = {k, cx: A.x0 + pw / 2, yb, yp: A.y0 + (small ? 26 : 62)};
      G.X = x => G.cx + x * k; G.Y = y => yb - y * k;
      const run = !ui.hang && !m.hold, t = still ? T * .1 : run ? m.t * SP * 1.2 % WIN : 0, q = M.state(t, s.l, gg, A60), B = P(G, q.th, s.l), r = small ? 6 : 12;
      hall(g, w, h, m, {...G, k: small ? 82 : 150});
      const R = pw * .4, by = G.yp + .8 * k;
      pen.dot(g, G.cx, by, R, s.g ? '#dfe1e8' : '#d3e4f6');
      if (s.g) for (const [x, y, z] of [[-.4, -.3, .2], [.35, .12, .14], [-.1, .5, .24], [.3, -.5, .1]]) pen.dot(g, G.cx + x * R, by + y * R, z * R, '#cfd2dc');
      else for (const [x, y, a, c] of [[-.38, -.25, .42, .3], [.3, .3, .34, .42], [.42, -.5, .22, .14]]) { g.beginPath(); g.ellipse(G.cx + x * R, by + y * R, a * R, c * R, .4, 0, 7); g.fillStyle = '#cfe3cd'; g.fill(); }
      beam(g, G.cx + pw * .42, m, G, G.cx - pw * .42);
      g.beginPath(); g.arc(G.cx, G.yp, s.l * k, PI / 6, PI * 5 / 6); g.strokeStyle = 'rgba(70,89,106,.25)'; g.lineWidth = 2; g.stroke();
      if (!ui.nt && b.l !== s.l) bob(g, P(G, 0, 0), P(G, M.state(t, b.l, GG(b), A60).th, b.l), r * .85, '#9aa5b1', .55);
      bob(g, P(G, 0, 0), B, r);
      hook(g, m, G.cx, G.yp);
      if (abs(q.v) > .3) pen.arrow(g, B[0], B[1], B[0] + q.v * cos(q.th) * k * .17, B[1] - q.v * sin(q.th) * k * .17, TEN, small ? 3.5 : 6);
      pen.chip(g, `${s.g ? '중력 ¼' : '지구'}, ${trim(s.l)} m`, G.cx, small ? h - 13 : h - 24, fs, {c: INK, W: w});
      plots(g, w, h, m, G.cx + pw * .5, t, T, gg);
    },
  };
  function plots(g, w, h, m, x0, t, T, gg) {
    const {s, b, ui, small, fs, A} = m, X0 = x0 + (small ? 4 : 18), X1 = w - (small ? 6 : 24), Y0 = A.y0 + (small ? 0 : 8), Y1 = h - (small ? 5 : 16), H0 = Y1 - Y0;
    pen.box(g, X0, Y0, X1 - X0, H0, small ? 8 : 14, 'rgba(255,255,255,.95)');
    const l = X0 + (small ? 8 : 20), rr = X1 - (small ? 8 : 20), px = v => l + (rr - l) * v / WIN, c1 = Y0 + H0 * .3, a1 = H0 * (small ? .125 : .14), y2 = Y1 - (small ? 20 : 34), a2 = H0 * (small ? .27 : .3), N = small ? 90 : 150, eM = .5 * 10 * .8;
    const cv = (f, n = N) => Array.from({length: n + 1}, (_, i) => { const v = WIN * i / n; return [px(v), f(v)]; });
    pen.text(g, '공의 위치', l, Y0 + (small ? 11 : 20), fs, {al: 'left', c: SPD, w: 600, halo: 0});
    pen.line(g, [[l, c1], [rr, c1]], C.line, 1.5);
    const pos = (l0, g0) => v => c1 - a1 * l0 / L * sin(M.state(v, l0, g0, A60).th) / sin(A60);
    if (!ui.nt && (b.l !== s.l || b.g !== s.g)) pen.line(g, cv(pos(b.l, GG(b))), '#8d99a5', 2, [5, 4]);
    pen.line(g, cv(pos(s.l, gg)), ui.q ? 'rgba(0,0,0,0)' : SPD, small ? 2.4 : 3.6);
    const E = .5 * gg * s.l / 2, U = v => .5 * gg * s.l * (1 - cos(M.state(v, s.l, gg, A60).th)), ey = v => y2 - a2 * v / eM;
    pen.text(g, small ? '에너지' : '에너지', l, y2 - a2 - (small ? 9 : 16), fs, {al: 'left', c: INK, w: 600, halo: 0});
    const uL = cv(v => ey(U(v)));
    pen.area(g, [[l, ey(E)], ...uL, [rr, ey(E)]], 'rgba(255,255,255,0)');
    /* 운동 에너지 곡선(주황)과 높이 에너지(초록) */
    const kL = cv(v => ey(E - U(v)));
    pen.area(g, [[l, y2], ...kL, [rr, y2]], 'rgba(217,100,12,.24)');
    pen.line(g, uL, 'rgba(31,127,76,.75)', small ? 1.8 : 2.4);
    pen.line(g, kL, KE, small ? 2.4 : 3.6);
    pen.line(g, [[l, y2], [rr, y2]], C.line, 1.5);
    const q0 = l + (small ? 48 : 70);
    pen.text(g, '운동', q0 + (small ? 4 : 10), y2 - a2 - (small ? 9 : 16), fs, {al: 'left', c: KET, w: 600, halo: 0});
    pen.text(g, '높이', q0 + (small ? 38 : 56), y2 - a2 - (small ? 9 : 16), fs, {al: 'left', c: HI, w: 600, halo: 0});
    if (ui.T) {
      const yE = y2 + (small ? 9 : 14), e0 = T / 4, e1 = T * .75;
      if (!ui.q && T <= WIN) { pen.span(g, px(0), c1 + a1 + (small ? 13 : 22), px(T), c1 + a1 + (small ? 13 : 22), SPD, small ? 2 : 3, small ? 4 : 6); pen.chip(g, `${num(T, 1)}초`, px(T / 2), c1 + a1 + (small ? 13 : 22), fs, {c: SPD, W: w}); }
      pen.span(g, px(e0), yE, px(e1), yE, KET, small ? 2 : 3, small ? 4 : 6);
      pen.chip(g, `${num(T / 2, 2)}초`, T < 2 ? px(e1) + (small ? 30 : 42) : px((e0 + e1) / 2), yE, fs, {c: KET, W: w});
      for (const e of [e0, e1]) pen.line(g, [[px(e), ey(E)], [px(e), yE]], KET, 1.4, [3, 3]);
    }
    if (ui.q) pen.text(g, '?', (l + rr) / 2, c1, small ? 20 : 30, {c: SPD, w: 700});
    if (ui.goal) { pen.line(g, [[px(2.7), Y0 + (small ? 20 : 34)], [px(2.7), y2]], HI, 2, [6, 5]); pen.chip(g, '2.7초', px(2.7), Y0 + (small ? 13 : 22), fs, {c: HI, W: w}); }
    if (!ui.hang) {
      pen.line(g, [[px(t), Y0 + (small ? 20 : 34)], [px(t), y2]], 'rgba(36,49,61,.35)', 1.6);
      if (!ui.q) pen.dot(g, px(t), pos(s.l, gg)(t), small ? 4 : 6, SPD);
      pen.dot(g, px(t), ey(E - U(t)), small ? 4 : 6, KE);
    }
  }

  Flow.add('A2-06', {parts: [speed, pullS, again]});
})();
