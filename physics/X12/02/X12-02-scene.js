/* X12-02 팽이의 세차 운동: ① 축 한쪽 끝만 줄에 매단 자전거 바퀴 ② 책상 위의 팽이와 지구. 계산은 X12-02-model.js (g = 9.8 m/s²)
   입체는 여기서 직접 화면에 옮긴다. x 오른쪽, y 위, z 보는 사람 쪽. 위에서 보아 반시계로 도는 각이 + */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X12_02;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot, atan2} = Math, RAD = PI / 180, TAU = 2 * PI;
  const SPN = C.orange, SPNT = C.orangeT, ARM = '#2b7f86', LC = C.blue, TQ = C.red, OM = C.plum, TIME = '#7b5a2e', TILT = '#4a6b2f', GREY = '#76838f', DOWN = '#39434d';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,70,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const ring = (g, x, y, r, c, w, a0 = 0, a1 = 7, dash) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = dash ? 'butt' : 'round'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  /* 흰 테를 두른 화살표 */
  const force = (g, a, b, c, w = 6) => {
    const x = a[0], y = a[1], L = hypot(b[0] - x, b[1] - y); if (L < 4) return;
    const u = [(b[0] - x) / L, (b[1] - y) / L], n = [-u[1], u[0]], k = min(w * 2.5, L * .62), q = w / 2, e = w * 1.45 * min(1, k / (w * 1.6)), at = (d, s) => [x + u[0] * d + n[0] * s, y + u[1] * d + n[1] * s], P = [at(0, -q), at(L - k, -q), at(L - k, -e), at(L, 0), at(L - k, e), at(L - k, q), at(0, q)];
    pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3); pen.area(g, P, c);
  };
  const veil = (g, m, h) => {
    const x = m.A.x0; if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 40, 0); s.addColorStop(0, 'rgba(250,250,249,1)'); s.addColorStop(1, 'rgba(250,250,249,0)');
    g.fillStyle = '#fafaf9'; g.fillRect(0, 0, x - 59, h); g.fillStyle = s; g.fillRect(x - 60, 0, 100, h);
  };

  /* ══ 입체 ══ (x, y) 는 받침점의 자리, z 는 단위 길이의 화소, e 는 내려다보는 각 */
  const eye = (x, y, z, e) => { const ce = cos(e), se = sin(e), V = p => [x + p[0] * z, y - (p[1] * ce - p[2] * se) * z, p[2] * ce + p[1] * se]; V.z = z; V.e = e; return V; };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  /* 축의 방향과 그에 수직인 두 방향 */
  const axis = (th, ph) => { const s = sin(th), c = cos(th), f = cos(ph), q = sin(ph); return {n: [s * f, c, -s * q], u: [c * f, -s, -c * q], v: [-q, 0, -f]}; };
  const hoop = (V, r, y, a0, a1, n = 60) => Array.from({length: n + 1}, (_, i) => { const q = a0 + (a1 - a0) * i / n; return V([cos(q) * r, y, -sin(q) * r]); });
  /* 바닥과 나란한 원을 뒤쪽 · 앞쪽 반으로 나눠 그린다 */
  const orbit = (g, V, r, y, c, w, front) => pen.line(g, hoop(V, r, y, front ? PI : 0, front ? TAU : PI), c, w, [6, 5]);
  /* 지나온 길: 뒤로 갈수록 옅다 */
  const wake = (g, V, r, y, ph, arc, c, w, sg = 1) => { const p = hoop(V, r, y, ph - sg * arc, ph, 30); for (let i = 1; i < p.length; i++) { g.globalAlpha = i / 30; pen.line(g, [p[i - 1], p[i]], c, w * (.4 + .6 * i / 30)); } g.globalAlpha = 1; };

  /* ══ 1. 매단 바퀴 ══ */
  const Wh = s => M.wheel(s.d / 100), L1 = s => M.spinL(Wh(s), s.w), Q1 = s => M.torque(Wh(s)), O1 = s => M.slow(Wh(s), s.w), P1 = s => TAU / O1(s);
  const R = .3, LK = .075, OFF = .1, SPIN = .25;                // 1 kg·m²/s 를 그리는 길이(m), 바퀴에서 축 끝까지, 도는 모습을 늦춘 정도
  const lab = (g, w, h, m, fl) => {
    const {A, small} = m, x0 = A.x0 ? A.x0 - 60 : 0;
    pen.fade(g, 0, 0, w, fl, '#ecefe9', '#f8f8f4');
    /* 창과 선반 */
    const q = small ? .5 : 1, X = x0 + (w - x0) * .82, Y = A.y0 + 14 * q, clear = !(m.ui.pair || m.ui.load || m.ui.rev || m.ui.drop || m.ui.free || m.ui.chain); if (!small && clear) { pen.box(g, X, Y, 120, 96, 4, '#fff'); pen.box(g, X + 6, Y + 6, 51, 84, 2, '#dcebf3'); pen.box(g, X + 63, Y + 6, 51, 84, 2, '#dcebf3'); pen.line(g, [[X + 14, Y + 60], [X + 40, Y + 18]], 'rgba(255,255,255,.8)', 5); }
    pen.box(g, x0, fl - 9 * q, w - x0, 9 * q, 0, '#dfe2d9'); pen.fade(g, 0, fl, w, h - fl, '#d9cdb9', '#ece4d6');
    for (let i = 1; i < 4; i++) { const y = fl + (h - fl) * (i / 4) ** 1.3; pen.line(g, [[x0, y], [w, y]], 'rgba(120,95,60,.12)', 1); }
    veil(g, m, h);
  };
  /* 줄에 매단 바퀴 하나. o: L 화살표, F 무게, T 돌림힘, tr 자취(rad), rev 거꾸로 */
  const wheel = (g, m, V, s, th, ph, sp, o = {}) => {
    const {small} = m, z = V.z, {n, u, v} = axis(th, ph), d = s.d / 100, c = add([0, 0, 0], n, d), P = (a, r) => V(add(add(c, u, cos(a) * r), v, sin(a) * r)), N = 48, rim = Array.from({length: N + 1}, (_, i) => P(i / N * TAU, R)), O = V([0, 0, 0]), E = V(add([0, 0, 0], n, d + OFF)), Cn = V(c), near = Cn[2] > O[2], w = max(2.6, z * .026);
    const l = L1(s) * LK * (o.lk || 1) * (o.rev ? -1 : 1), tip = V(add([0, 0, 0], n, d + OFF + l)), rT = (d + OFF + l) * sin(th), yT = (d + OFF + l) * cos(th);
    /* 바닥 그림자 */
    if (o.fl) { g.beginPath(); g.ellipse(Cn[0], o.fl, max(abs(v[0]), .12) * R * z, R * z * .1, 0, 0, 7); g.fillStyle = 'rgba(70,60,40,.16)'; g.fill(); }
    if (o.L !== 0 && o.tr) { orbit(g, V, rT, yT, 'rgba(35,96,196,.35)', small ? 1.3 : 2, 0); }
    const inner = () => { pen.line(g, [O, Cn], '#5f6c78', w * 1.15); pen.line(g, [O, Cn], '#b9c4cd', w * .4); };
    const cord = () => { const y0 = m.A.y0 - 4; pen.line(g, [[O[0], y0], [O[0], O[1]]], '#8a6f4a', small ? 1.8 : 3); pen.box(g, O[0] - (small ? 16 : 30), y0 - 3, small ? 32 : 60, small ? 4 : 8, 2, '#8d99a6'); pen.dot(g, O[0], O[1], w * .95, '#4a5763'); };
    const outer = () => { pen.line(g, [Cn, E], '#5f6c78', w * 1.15); pen.line(g, [Cn, E], '#b9c4cd', w * .4); if (o.load) { const k = E; pen.line(g, [k, [k[0], k[1] + z * .09]], '#7f8b96', small ? 1.4 : 2); pen.box(g, k[0] - z * .035, k[1] + z * .09, z * .07, z * .09, 3, '#7b5a2e'); } if (o.L !== 0 && abs(l) > .02) force(g, o.rev ? V(add([0, 0, 0], n, d + OFF + .22)) : E, o.rev ? V(add([0, 0, 0], n, d + OFF - .0)) : tip, LC, small ? 5 : 9); };
    const face = () => {
      pen.area(g, rim, 'rgba(120,150,180,.17)');
      const sg = o.rev ? -1 : 1;
      for (let i = 0; i < 14; i++) pen.line(g, [Cn, P(sp * sg + i * TAU / 14, R * .93)], 'rgba(120,135,150,.62)', max(1, z * .0045));
      pen.line(g, Array.from({length: N + 1}, (_, i) => P(i / N * TAU, R * .91)), '#c8d1d9', max(1, z * .012));
      pen.line(g, rim, '#2d3741', max(3, z * .034));
      for (const q of [0, TAU / 3, TAU * 2 / 3]) pen.line(g, Array.from({length: 7}, (_, i) => P(sp * sg + q + i * .06, R)), '#f4c04a', max(2, z * .02));
      pen.dot(g, ...Cn.slice(0, 2), w * 1.3, '#4a5763');
      /* 도는 쪽 */
      if (o.way) { const q = Array.from({length: 18}, (_, i) => P(1.1 + sg * (-.7 + 1.5 * i / 17), R * 1.14)), k = small ? 2.4 : 4; pen.line(g, q.slice(0, 16), SPN, k); pen.arrow(g, q[14][0], q[14][1], q[17][0], q[17][1], SPN, k * 1.1); }
    };
    if (near) { cord(); inner(); face(); outer(); } else { outer(); face(); inner(); cord(); }
    if (o.L !== 0 && o.tr) { wake(g, V, rT, yT, ph, min(o.tr, 2.6), OM, small ? 3 : 5, o.rev ? -1 : 1); orbit(g, V, rT, yT, 'rgba(35,96,196,.35)', small ? 1.3 : 2, 1); }
    if (o.F) force(g, Cn, V(add(c, [0, -1, 0], o.F)), DOWN, small ? 4.5 : 8);
    if (o.T) force(g, o.at || Cn, (k => k.slice(0, 2))(V(add(o.T3 || c, [n[2], 0, -n[0]], o.T))), TQ, small ? 4.5 : 8);
    return {O, C: Cn, E, tip, n, V, rT, yT};
  };
  const geoW = m => {
    const {w, h, A, small, ui} = m, W = w - A.x0 - (small ? 8 : 38), fl = h - (small ? 30 : 66), z0 = (h - A.y0 - (small ? 20 : 40)) / .88, side = ui.free, z = min(z0, W * (side ? .5 : ui.pair || ui.load || ui.rev ? .5 : .92) / 1.02);
    return {W, fl, x0: A.x0 + (small ? 4 : 14), z, y: A.y0 + (small ? 14 : 24) + z * .4, x: A.x0 + (small ? 4 : 14) + W * (side ? (small ? .31 : .33) : .5), e: 21 * RAD, px: small ? 13 : 16};
  };
  const slowNote = (g, m, t = '바퀴가 도는 모습은 4배 느리게') => pen.chip(g, t, m.w - (m.small ? 8 : 26), m.h - (m.small ? 13 : 24), 13, {al: 'right', c: C.soft, w: 500});

  const hang = {
    k: '매단 바퀴', nick: '매단 바퀴', s: {w: 20, d: 15}, b: {w: 20, d: 15}, act: 'w', cols: '1.05fr 1.05fr 1.1fr 1.05fr',
    n: {
      w: {i: 1, at: [0, 0], n: '바퀴가 도는 빠르기', u: 'rad/s', min: 8, max: 40, step: 1, x0: 0, c: SPN, t: SPNT},
      d: {i: 1, at: [0, 1], n: '줄에서 바퀴까지', u: 'cm', min: 8, max: 24, step: 1, x0: 0, c: ARM},
      L: {at: [1, 0], n: '바퀴의 각운동량', u: 'kg·m²/s', d: 2, c: LC, f: L1, lo: () => 0, e: s => `0.18 × ${tint(SPNT, num(s.w))}`},
      t: {at: [1, 1], n: '무게의 돌림힘', u: 'N·m', d: 2, c: TQ, f: Q1, lo: () => 0, e: s => `2 × 9.8 × ${tint(ARM, num(s.d / 100, 2))}`},
      O: {at: [2, .5], n: '세차 빠르기', u: 'rad/s', d: 2, c: OM, f: O1, lo: () => 0, hi: s => 3 * s.d / 15, e: s => `${tint(TQ, num(Q1(s), 2))} ÷ ${tint(LC, num(L1(s), 2))}`},
      T: {at: [3, .5], n: '한 바퀴 도는 시간', u: '초', d: 1, c: TIME, f: P1, lo: () => 0, e: s => `2π ÷ ${tint(OM, num(O1(s), 2))}`},
    },
    l: [['w', 'L', '빨리 돌면 커요'], ['d', 't', '팔이 길면 세요'], ['L', 'O', '클수록 천천히'], ['t', 'O'], ['O', 'T']],
    steps: [
      {
        k: '예상', h: '빠르게 도는 바퀴를<br>놓으면 어떻게 될까요?', p: '자전거 바퀴의 축 한쪽 끝만 줄에 매달았어요. 안 도는 바퀴는 놓자마자 이렇게 떨어져요. 바퀴를 빠르게 돌린 다음 놓으면요?',
        s: {w: 20, d: 15}, show: [], fix: 1, ui: {fall: 1}, ask: ['똑같이 아래로 떨어진다', '그 자리에 멈춰 떠 있다', '축이 옆으로 돈다'],
        a: {h: '떨어지지 않고<br>축이 옆으로 돌아요', show: ['O'], ui: {go: 1}, p: ['무게는 그대로인데 떨어지지 않아요. 대신 축이 수평인 채 옆으로 빙 돌아요.', '떨어지지 않는 것은 맞아요. 그런데 가만히 떠 있지 않고 축이 옆으로 빙 돌아요.', '맞아요. 축이 수평인 채 옆으로 빙 도는데, 이것을 <b>세차 운동</b>이라고 해요. 아래로 당기는데 왜 옆으로 갈까요?']},
        go: '왜 옆으로 갈까요?',
      },
      {
        k: '화살표', h: '빨리 돌수록<br>각운동량 화살표가 길어요', p: '오른손 네 손가락을 바퀴가 도는 쪽으로 감으면 엄지가 화살표의 쪽이에요. 바깥쪽 끝을 받침대에 얹고 바퀴를 돌렸어요. 20 rad/s면 <b>L = Iω</b> = 0.18 × 20 = 3.6이에요.',
        s: {w: 20, d: 15}, show: ['L'], lit: ['w', 'L'], fix: 1, ui: {grow: 1},
      },
      {
        k: '돌림힘', h: '아래로 당기는데<br>돌림힘은 옆을 가리켜요', p: '돌림힘은 팔과 힘 모두에 수직이에요. 팔은 축을 따라, 무게는 아래로 놓이니 빨간 화살표는 수평으로 옆을 봐요. 바퀴가 줄에서 멀수록 커요. <b>τ = Mgd</b>',
        s: {w: 20, d: 15}, show: ['L', 't'], lit: ['d', 't'], act: 'd', fix: 1, ui: {twist: 1},
      },
      {
        k: '합치기', h: '옆으로 조금씩 더하면<br>화살표가 돌기만 해요', p: '위에서 본 각운동량이에요. 돌림힘은 0.37초마다 2.94 × 0.37 = 1.08을 옆으로 더해요. 늘 수직이라 길이는 그대로이고 방향만 돌아요. 2.94 ÷ 3.6 = 0.82 rad/s, 7.7초에 한 바퀴예요.',
        s: {w: 20, d: 15}, lit: ['L', 't', 'O', 'T'], fix: 1, ui: {chain: 1},
      },
      {
        k: '빠르기', h: '2배 빨리 도는 바퀴는<br>절반 빠르기로 옆돌아요', p: '화살표가 2배 길면 같은 돌림힘을 더해도 방향이 절반만 돌아가요. 그래서 빨리 돌수록 축이 꿋꿋해요. 자이로스코프가 방향을 잘 지키는 까닭이에요.',
        s: {w: 30, d: 15}, b: {w: 15, d: 15}, show: ['L', 't', 'O', 'T'], lit: ['w', 'L', 'O', 'T'], fix: 1, ui: {pair: 1},
      },
      {
        k: '놓는 때', h: '놓는 순간에는<br>조금 처지면서 출발해요', p: '놓으면 축이 먼저 살짝 처지고, 처지자마자 옆으로 돌기 시작해요. 까딱이던 움직임은 줄의 마찰로 잦아들어 고르게 돌아요. 12 rad/s로 도는 바퀴의 움직임을 그대로 셈한 길이에요.',
        s: {w: 12, d: 15}, lit: ['O'], fix: 1, ui: {drop: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, b}) => (s.w === b.w && s.d === b.d ? '축이 한 바퀴 도는 데<br>7.7초 걸려요' : `${num(O1(s), 2)} rad/s,<br>${num(P1(s), 1)}초에 한 바퀴 옆돌아요`), p: '바퀴를 더 빨리 돌리거나, 오른쪽 그림에서 바퀴를 축을 따라 옮겨 보세요. 축이 수평일 때는 어림이 아니라 딱 맞는 식이에요. <b>Ω = Mgd / Iω</b>',
        s: {w: 14, d: 15}, b: {w: 20, d: 15}, ui: {free: 1, kn: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '10초에 한 바퀴 옆돌게<br>바퀴를 돌려 주세요', p: '바퀴의 회전 관성은 0.18 kg·m², 무게의 돌림힘은 2.94 N·m예요. 바퀴를 얼마나 빨리 돌려야 할까요?',
            s: {w: 16, d: 15}, b: {w: 20, d: 15}, show: ['t'], fix: ['d'], ui: {hold: 1}, btn: '놓아 보기', throw: m => { m.mem.ph = -.6; m.mem.run = 0; Object.assign(m.ui, {hold: 0, go: 1}); return 3.4; }, after: {hold: 0, go: 1},
            ok: m => abs(m.s.w - 26) < 1.1, then: m => m.to({w: 26}), yes: '맞았어요. 26 rad/s예요', yp: 'Ω = 2π ÷ 10 = 0.63 rad/s가 되려면 L = 2.94 ÷ 0.63 = 4.7이에요. 4.7 ÷ 0.18 = 26 rad/s예요.',
            no: m => { Object.assign(m.ui, {hold: 1, go: 0}); return `한 바퀴에 ${num(P1(m.s), 1)}초 걸려요. ${m.s.w < 26 ? '더 천천히 돌게 하려면 바퀴를 어떻게 해야 할까요?' : '조금 더 빨리 옆돌아야 해요.'}`; },
          },
          {
            h: '옆돌던 바퀴의 축 끝에<br>추를 더 매달면요?', p: '줄 반대쪽, 축의 바깥쪽 끝에 0.5 kg 추를 매달아요. 바퀴는 그대로 돌고 있어요.',
            s: {w: 20, d: 15}, show: [], lit: [], keep: 1, fix: 1, ui: {load: 1}, after: {load: 2}, then: m => { m.t = 0; m.mem.ph = -.6; }, ask: ['무거워서 떨어진다', '더 빨리 옆돈다', '더 천천히 옆돈다'], ok: 1,
            yes: '맞았어요. 더 빨리 옆돌아요', yp: '추가 0.5 × 9.8 × 0.25 = 1.2 N·m를 보태 돌림힘이 약 1.4배가 돼요. 같은 시간에 옆으로 더 많이 더하니 1.4배 빨리 돌아요.',
            why: ['추도 아래로 당기지만 돌림힘은 여전히 옆을 가리켜요. 옆으로 더하는 양이 달라질 뿐이에요.', '', '천천히 돌게 하는 것은 바퀴의 각운동량이 클 때예요. 추는 무엇을 키울까요?'],
          },
          {
            h: '바퀴를 거꾸로 돌려서<br>매달면 어떻게 될까요?', p: '왼쪽은 지금까지의 바퀴예요. 오른쪽 바퀴는 같은 빠르기로 거꾸로 돌려요.',
            s: {w: 20, d: 15}, show: [], lit: [], keep: 1, fix: 1, ui: {rev: 1}, after: {rev: 2}, then: m => { m.t = 0; m.mem.ph = -.5; }, ask: ['같은 쪽으로 옆돈다', '반대쪽으로 옆돈다', '아래로 떨어진다'], ok: 1,
            yes: '맞았어요. 반대쪽으로 돌아요', yp: '돌림힘은 그대로인데 각운동량 화살표가 줄 쪽을 봐요. 화살표 끝을 같은 쪽으로 밀면 축은 반대로 돌아가요. Ω = τ ÷ L에서 L의 부호가 바뀐 거예요.',
            why: ['무게와 돌림힘은 그대로예요. 그런데 돌림힘이 미는 각운동량 화살표의 쪽이 바뀌었어요.', '', '거꾸로 돌아도 각운동량의 크기는 같아요. 떨어지는 것은 돌지 않을 때예요.'],
          },
        ],
      },
    ],
    enter(m, st) { m.mem = {ph: -.6, sp: 0, run: 0}; void st; },
    tick(m, e) {
      const {mem, ui, s} = m, go = ui.go || ui.free;
      mem.sp = (mem.sp || 0) + (ui.fall ? 0 : ui.grow ? hang.rev(m) : s.w) * SPIN * e;
      if (go) { const v = O1(s) * e; mem.ph += v; mem.run = min(3, (mem.run || 0) + v); }
    },
    rev(m) { return still ? 20 : key(m.t, [[0, 0], [.6, 0], [3, 20], [7, 20], [8, 0]]); },
    knobs(m) {
      if (!m.ui.kn || !m.mem.K) return [];
      const K = m.mem.K;
      return [{id: 'd', x: K.x + m.s.d / 100 * K.z, y: K.y, r: 38}];
    },
    pull(m, id, x) { const K = m.mem.K; m.set({d: clamp(round((x - K.x) / K.z * 100), 8, 24)}, 'd'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A, mem} = m, G = geoW(m), {W, fl, x0, z, x, y, e, px} = G, V = eye(x, y, z, e), t = still ? 0 : m.t, ph = mem.ph ?? -.6, up = PI / 2, lx = small ? 13 : 16;
      lab(g, w, h, m, fl);
      if (ui.chain) return chain(g, w, h, m, G);
      if (ui.fall) {
        /* 돌지 않는 바퀴: 진자처럼 떨어진다 */
        const F = mem.F || (mem.F = M.release(M.wheel(.15), 0, up, 3.2, {c: 1.1, n: 1200})), u = m.t % 5, a = still ? up : u < 1.3 ? up : u < 4.2 ? F.at((u - 1.3) * .8).th : mix(F.at(2.32).th, up, ease((u - 4.2) / .7));
        const o = wheel(g, m, V, s, a, -.35, 0, {L: 0, fl: fl + (h - fl) * .4});
        void o; pen.chip(g, '돌지 않는 바퀴', x + z * .1, h - (small ? 13 : 24), fs, {W: w});
        return;
      }
      if (ui.grow) {
        const v = hang.rev(m), q = {...s, w: max(v, .01)}, p0 = -.42, o = wheel(g, m, V, q, up, p0, mem.sp, {fl: fl + (h - fl) * .4, way: v > 1});
        stand(g, m, o, V, fl, h);
        pen.chip(g, `L = ${num(L1(q), 1)}`, o.tip[0] + (small ? 10 : 18), o.tip[1] - (small ? 14 : 24), fs + 1, {al: 'left', c: LC, W: w});
        pen.chip(g, `${num(v)} rad/s`, o.C[0] - z * .3, o.C[1] - z * .32, fs, {al: 'right', c: SPNT, W: w});
        slowNote(g, m); return;
      }
      if (ui.twist) {
        const d = still || m.mem.own ? 15 : key(m.t, [[0, 15], [.8, 15], [2.2, 23], [3.2, 23], [4.8, 9], [5.6, 9], [6.8, 15], [9, 15]]), q = {...s, d}, p0 = -.5, o = wheel(g, m, V, q, up, p0, mem.sp, {fl: fl + (h - fl) * .4, F: .26, L: 0});
        stand(g, m, o, V, fl, h);
        const n = o.n, T = Q1(q) * .11, a = V(add([0, 0, 0], n, d / 100)), b = V(add(add([0, 0, 0], n, d / 100), [n[2], 0, -n[0]], T));
        force(g, a, b, TQ, small ? 5 : 9);
        pen.span(g, o.O[0], o.O[1] - (small ? 9 : 15), o.C[0], o.C[1] - (small ? 9 : 15), ARM, small ? 2 : 3, small ? 4 : 6);
        pen.chip(g, `${num(d)} cm`, o.O[0] - (small ? 8 : 16), o.O[1] - (small ? 4 : 8), fs, {al: 'right', c: ARM, W: w});
        pen.chip(g, `돌림힘 ${num(Q1(q), 1)} N·m`, b[0] + (small ? 6 : 14), b[1] - (small ? 12 : 20), fs, {al: 'left', c: TQ, W: w});
        const f = V(add(add([0, 0, 0], n, d / 100), [0, -.26, 0])); pen.chip(g, '무게 19.6 N', o.C[0] - R * z * .56 - (small ? 4 : 8), f[1] - (small ? 4 : 6), fs, {al: 'right', c: DOWN, W: w});
        return;
      }
      if (ui.drop) {
        const D = mem.D || (mem.D = M.release(M.wheel(.15), 12, up, 5, {c: 1.5, n: 3000})), u = t % 9.4, k = still ? 2.2 : clamp((u - 1) / 2, 0, 3.7), q = D.at(k), X = x0 + W * (small ? .3 : .3), Z = min(z, W * .52 / 1.02), V2 = eye(X, A.y0 + (small ? 14 : 24) + Z * .42, Z, e), p0 = -.6;
        const o = wheel(g, m, V2, {...s, w: 12}, q.th, p0 + q.ph, mem.sp, {fl: fl + (h - fl) * .4, L: 0}), rE = .25, tr = [];
        for (let i = 0; i <= 160; i++) { const c = D.at(k * i / 160), n = axis(c.th, p0 + c.ph).n; tr.push(V2(add([0, 0, 0], n, rE))); }
        pen.line(g, tr, OM, small ? 2.2 : 3.6); pen.dot(g, o.E[0], o.E[1], small ? 4 : 7, OM);
        /* 축 끝의 높이를 펼친 그림 */
        const cx = x0 + W * (small ? .6 : .6), cy = A.y0 + (small ? 0 : 8), cw = x0 + W - cx, ch = min(h - cy - (small ? 32 : 66), small ? 190 : 300), l = small ? 10 : 22, PX = f => cx + l + (cw - l * 2) * f / 5.1, PY = a => cy + ch * .3 + (a - up) / RAD * ch * .6 / 18;
        card(g, cx, cy, cw, ch); pen.text(g, small ? '축 끝이 간 길' : '축 끝이 간 길을 펼친 모습', cx + cw / 2, cy + (small ? 12 : 22), px, {halo: 0, c: OM, w: 600});
        pen.line(g, [[PX(0), PY(up)], [PX(5.1), PY(up)]], '#9aa7b2', 1.5, [5, 5]); pen.text(g, '수평', PX(5.1), PY(up) - (small ? 9 : 13), small ? 13 : 14, {al: 'right', halo: 0, c: C.soft});
        const N = []; for (let i = 0; i <= 200; i++) { const c = D.at(k * i / 200); N.push([PX(c.ph), PY(c.th)]); } pen.line(g, N, OM, small ? 2.2 : 3.6); pen.dot(g, ...N[N.length - 1], small ? 4 : 7, OM);
        pen.arrow(g, PX(.2), cy + ch - (small ? 26 : 46), PX(1.6), cy + ch - (small ? 26 : 46), C.soft, small ? 2.4 : 4); pen.text(g, small ? '옆으로 돈 각' : '옆으로 돈 각', PX(1.75), cy + ch - (small ? 26 : 46), small ? 13 : 15, {al: 'left', halo: 0, c: C.soft});
        slowNote(g, m, '2배 느린 화면'); return;
      }
      if (ui.pair || ui.load || ui.rev) {
        const two = ui.load === 1 ? 1 : 2, T = ui.pair ? [{...s, w: 15}, {...s, w: 30}] : [s, s];
        for (let i = 0; i < two; i++) {
          const X = x0 + W * (two === 1 ? .5 : i ? .745 : .255), q = T[i], on = ui.pair || ui.load || i === 0 || ui.rev === 2, sg = ui.rev && i ? -1 : 1, load = ui.load === 2 && i, O = O1(q) * (load ? 1 + .5 * .25 / (2 * .15) : 1), f = still ? .9 : t * O, p0 = -.6, V2 = eye(X, y, z, e);
          const o = wheel(g, m, V2, q, up, on ? p0 + sg * f : p0, mem.sp * (ui.pair && !i ? .5 : 1), {fl: fl + (h - fl) * .4, tr: on ? f : 0, rev: sg < 0, load, lk: ui.pair ? .66 : 1, L: ui.load ? 0 : 1, way: ui.rev && !on || ui.rev === 2});
          if (ui.pair) { pen.chip(g, `${num(q.w)} rad/s로 도는 바퀴`.replace(small ? '로 도는 바퀴' : '~', ''), X, h - (small ? 13 : 26), fs, {c: SPNT, W: w}); pen.chip(g, `${num(f / TAU, 2)}바퀴 옆돌았어요`.replace(small ? ' 옆돌았어요' : '~', ''), X + (small ? 44 : 100), A.y0 + (small ? 10 : 18), small ? 13 : 16, {c: OM, W: w}); }
          if (ui.load && two === 2) pen.chip(g, i ? '추 0.5 kg을 더함' : '바퀴만', X, h - (small ? 13 : 26), fs, {W: w});
          if (ui.rev) pen.chip(g, i ? '거꾸로 도는 바퀴' : '바로 도는 바퀴', X, h - (small ? 13 : 26), fs, {W: w});
          void o;
        }
        if (ui.load === 1) { const X = x0 + W * (small ? .86 : .84), Y = y + z * .1; pen.box(g, X - z * .05, Y, z * .1, z * .13, 4, '#7b5a2e'); pen.line(g, [[X, Y], [X, Y - z * .06]], '#7f8b96', 2); pen.text(g, '0.5 kg', X, Y + z * .13 + (small ? 11 : 18), fs, {w: 600}); }
        return;
      }
      /* 놓기 · 바꿔 보기 */
      const held = ui.hold, o = wheel(g, m, V, s, up, held ? -.6 : ph, mem.sp, {fl: fl + (h - fl) * .4, tr: held ? 0 : (mem.run || (still ? 1.2 : .01))});
      if (held) { stand(g, m, o, V, fl, h); pen.chip(g, `${num(s.w)} rad/s`, o.C[0] - z * .3, o.C[1] - z * .32, fs, {al: 'right', c: SPNT, W: w}); }
      if (ui.free) {
        const cx = x0 + W * (small ? .63 : .67), cw = x0 + W - cx, cy = A.y0 + (small ? 0 : 8), ch = h - cy - (small ? 30 : 66), k = min((cw - (small ? 26 : 60)) / .34, (ch * .5) / .62), kx = cx + (small ? 13 : 30), ky = cy + ch * .33;
        card(g, cx, cy, cw, ch); m.mem.K = {x: kx, y: ky, z: k};
        /* 옆에서 본 바퀴 */
        pen.line(g, [[kx, cy + 8], [kx, ky]], '#8a6f4a', small ? 1.8 : 2.6); pen.line(g, [[kx - 4, ky], [kx + .33 * k, ky]], '#5f6c78', small ? 3 : 5); const X = kx + s.d / 100 * k; pen.box(g, X - k * .018, ky - R * k, k * .036, R * 2 * k, 3, '#2d3741'); pen.box(g, X - k * .008, ky - R * .93 * k, k * .016, R * 1.86 * k, 2, '#9fb0be');
        pen.span(g, kx, ky + R * k + (small ? 8 : 14), X, ky + R * k + (small ? 8 : 14), ARM, small ? 2 : 3, small ? 4 : 6); pen.text(g, `${num(s.d)} cm`, X + (small ? 6 : 10), ky + R * k + (small ? 8 : 14), fs, {al: 'left', halo: 0, c: ARM, w: 600});
        /* 견주는 화살표 */
        const rows = [['L', L1(s), LC, 7.2], ['τ', Q1(s), TQ, 4.8]], Y0 = cy + ch * (small ? .7 : .72);
        rows.forEach(([n, v, c, hi], i) => { const Y = Y0 + i * (small ? 24 : 40), xa = cx + (small ? 24 : 44); pen.text(g, n, cx + (small ? 12 : 24), Y, fs + 1, {halo: 0, c, w: 600}); pen.arrow(g, xa, Y, xa + (cw - (small ? 62 : 130)) * v / hi, Y, c, small ? 4 : 7); pen.text(g, num(v, 1), cx + cw - (small ? 8 : 18), Y, fs, {al: 'right', halo: 0, c, w: 600}); });
        for (const q of hang.knobs(m)) pen.knob(g, q.x, q.y, ARM, 'x', m.hot === q.id || m.hold === q.id, small ? 11 : 14);
      }
      slowNote(g, m);
    },
  };
  /* 축의 바깥쪽 끝을 받치는 받침대 */
  const stand = (g, m, o, V, fl, h) => { const s = m.small ? .5 : 1, X = o.E[0], y = o.E[1] + 5 * s, b = fl + (h - fl) * .55; pen.line(g, [[X, y], [X, b]], '#8a9aa6', 6 * s); pen.line(g, [[X - 26 * s, b], [X + 26 * s, b]], '#6b7884', 7 * s); pen.line(g, [[X - 8 * s, y - 7 * s], [X, y], [X + 8 * s, y - 7 * s]], '#6b7884', 4 * s); };
  /* 위에서 본 각운동량: 옆으로 조금씩 이어 붙이기 */
  const chain = (g, w, h, m, G) => {
    const {small, fs, A} = m, {W, x0} = G, H = h - A.y0, r = min(H * .4, W * (small ? .25 : .27)), cx = x0 + W * (small ? .31 : .33), cy = A.y0 + H * .5 + (small ? -1 : 2), dp = .3, N = 21, u = still ? 5.2 : m.t % 9, st = .28, k = still ? 9 : clamp((u - .7) / st, 0, N), i = floor(k), f = k - i, P = a => [cx + cos(a) * r, cy - sin(a) * r];
    pen.fade(g, 0, 0, w, h, '#f1ede2', '#f6f3ea'); for (let i = 0; i < 12; i++) pen.line(g, [[A.x0 - 60, A.y0 + H * i / 11], [w, A.y0 + H * i / 11]], 'rgba(120,95,60,.08)', 1.2); veil(g, m, h);
    pen.dot(g, cx, cy, r * 1.17, 'rgba(255,255,255,.75)'); ring(g, cx, cy, r, 'rgba(35,96,196,.28)', small ? 1.4 : 2, 0, 7, [6, 5]);
    /* 위에서 본 바퀴와 축 */
    const a = dp * (i + ease(f)), n = [cos(a), -sin(a)], q = [-n[1], n[0]], d = r * .36, R1 = r * .52, c = [cx + n[0] * d, cy + n[1] * d];
    pen.line(g, [[cx, cy], [cx + n[0] * r * .62, cy + n[1] * r * .62]], '#5f6c78', small ? 3 : 5); pen.line(g, [[c[0] - q[0] * R1, c[1] - q[1] * R1], [c[0] + q[0] * R1, c[1] + q[1] * R1]], '#2d3741', small ? 7 : 13); pen.line(g, [[c[0] - q[0] * R1 * .9, c[1] - q[1] * R1 * .9], [c[0] + q[0] * R1 * .9, c[1] + q[1] * R1 * .9]], '#93a4b2', small ? 2.4 : 5);
    /* 지나온 조각 */
    for (let j = 0; j < min(i, N); j++) { const A1 = P(dp * j), B = P(dp * (j + 1)); pen.line(g, [A1, B], j % 2 ? '#d4604f' : TQ, small ? 2.6 : 4.4); }
    if (i < N && f > 0) { const A1 = P(dp * i), B = P(dp * (i + 1)); pen.arrow(g, A1[0], A1[1], mix(A1[0], B[0], min(1, f * 1.5)), mix(A1[1], B[1], min(1, f * 1.5)), TQ, small ? 3.4 : 6); }
    force(g, [cx, cy], P(a), LC, small ? 5 : 9); pen.dot(g, cx, cy, small ? 4 : 7, '#8a6f4a');
    if (i === 0) pen.text(g, small ? '줄' : '줄에 매단 곳', cx, cy + (small ? 14 : 24), small ? 13 : 15, {c: C.soft});
    const X = x0 + W * (small ? .63 : .67), cw = x0 + W - X, y0 = A.y0 + (small ? 4 : 18), rh = small ? 33 : 62, L = [['각운동량', '3.6', LC], [small ? '더한 것' : '한 번에 더하는 양', '1.08', TQ], [small ? '돈 각' : '한 번에 도는 각', '0.3 rad', OM], ['지난 시간', `${num(min(i, N) * .3667, 1)}초`, TIME]];
    card(g, X, y0, cw, rh * 4 + (small ? 6 : 14));
    L.forEach(([t, v, c], j) => { const Y = y0 + (small ? 3 : 7) + rh * (j + .5); if (j) pen.line(g, [[X + 10, Y - rh / 2], [X + cw - 10, Y - rh / 2]], '#e8edf1', 1.2); pen.text(g, t, X + (small ? 8 : 18), Y, small ? 13 : 16, {al: 'left', halo: 0, c: C.soft}); pen.text(g, v, X + cw - (small ? 8 : 18), Y, small ? 14 : 19, {al: 'right', halo: 0, c, w: 600}); });
    pen.chip(g, `${num(min(i, N) * dp / TAU, 2)}바퀴`, X + cw / 2, y0 + rh * 4 + (small ? 26 : 50), fs, {c: OM, W: w});
  };

  /* ══ 2. 팽이 ══ 길이는 cm */
  const B = M.TOP, KG = 1e3, th = s => s.th * RAD, L2 = s => M.spinL(B, s.w) * KG, R2 = s => L2(s) * sin(th(s)), Q2 = s => M.torque(B, th(s)) * KG, O2 = s => M.slow(B, s.w), P2 = s => TAU / O2(s), X2 = s => M.exact(B, s.w, th(s));
  const LQ = .46;                                              // 1 g·m²/s 를 그리는 길이(cm)
  const BODY = [[0, .12], [.35, .42], [.8, .95], [1.3, 1.65], [1.8, 2.4], [2.3, 3.15], [2.7, 3.75], [3, 4], [3.35, 4], [3.6, 3.8], [3.8, 3.3], [3.95, 2.4], [4.1, 1.1], [4.3, .42], [5, .34], [5.8, .34], [6.3, .36], [6.5, .5], [6.75, .5], [6.9, .3]];
  const prof = s => { for (let i = 1; i < BODY.length; i++) if (s <= BODY[i][0]) return mix(BODY[i - 1][1], BODY[i][1], (s - BODY[i - 1][0]) / (BODY[i][0] - BODY[i - 1][0])); return .3; };
  const desk = (g, w, h, m) => {
    const {A, small} = m, y = A.y0 + (h - A.y0) * .46; pen.fade(g, 0, 0, w, y, '#eef0ea', '#f7f7f2'); pen.fade(g, 0, y, w, h - y, '#e2d2b4', '#efe5d2');
    for (let i = 1; i < 7; i++) { const Y = y + (h - y) * (i / 7) ** 1.5; pen.line(g, [[0, Y], [w, Y]], 'rgba(130,100,60,.13)', small ? 1 : 1.4); }
    g.fillStyle = '#cdb88f'; g.fillRect(0, y, w, small ? 1.5 : 2.5); veil(g, m, h);
  };
  /* 팽이: 얇은 원판을 아래에서 위로 쌓는다. sp 는 돈 각 */
  const top = (g, V, a, f, sp, o = {}) => {
    const {n, u, v} = axis(a, f), z = V.z, at = (s, r, q) => V(add(add([n[0] * s, n[1] * s, n[2] * s], u, cos(q) * r), v, sin(q) * r));
    /* 그림자 */
    const sh = V([n[0] * 3, 0, n[2] * 3]); g.beginPath(); g.ellipse(sh[0], sh[1], 4.1 * z, 4.1 * z * sin(V.e), 0, 0, 7); g.fillStyle = 'rgba(90,65,30,.2)'; g.fill();
    if (o.a) g.globalAlpha = o.a;
    /* 옆모습의 양 끝은 화면에 옮긴 축에 수직이다. 원판 사이를 그 끝끼리 이어 빈틈을 메운다 */
    const O = at(0, 0, 0), E = at(6.9, 0, 0), k0 = hypot(E[0] - O[0], E[1] - O[1]) || 1, e = [-(E[1] - O[1]) / k0, (E[0] - O[0]) / k0], up = E[2] > O[2], N = 34, S = Array.from({length: N + 1}, (_, i) => 6.9 * i / N);
    const tone = (s, r, x) => { const k = g.createLinearGradient(x - r * z, 0, x + r * z, 0), c = s < 2.75 ? ['#8f4a1c', '#e09a55', '#a35a26'] : s < 3.5 ? ['#8e2f25', '#ea7b63', '#a63a2d'] : ['#a35a26', '#f0b676', '#b96a32']; k.addColorStop(0, c[0]); k.addColorStop(.36, c[1]); k.addColorStop(1, c[2]); return k; };
    const slab = (s0, s1) => {
      const q = up ? s1 : s0, r0 = prof(s0), r1 = prof(s1), a0 = at(s0, 0, 0), a1 = at(s1, 0, 0), r = prof(q), c = tone((s0 + s1) / 2, max(r0, r1), a0[0]), f = (p, r, k) => [p[0] + e[0] * r * z * k, p[1] + e[1] * r * z * k];
      pen.area(g, [f(a0, r0, 1), f(a1, r1, 1), f(a1, r1, -1), f(a0, r0, -1)], c);
      g.beginPath(); for (let i = 0; i < 28; i++) { const p = at(q, r, i / 28 * TAU); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } g.closePath(); g.fillStyle = c; g.fill();
    };
    /* 도는 모습이 보이게 칠한 노란 무늬: 윗면과 옆 테두리 */
    const dir = o.rev ? -1 : 1, mark = (s0, r0, s1, r1, side) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) { const q = sp * dir + i * TAU / 3 + j * .1; if (side && at(3, 1, q + .05)[2] <= at(3, 0, 0)[2] + .02) continue; pen.area(g, [at(s0, r0, q), at(s0, r0, q + .115), at(s1, r1, q + .115), at(s1, r1, q)], '#f6d070'); } };
    const L = Array.from({length: N}, (_, i) => (up ? i : N - 1 - i));
    for (const i of L) { slab(S[i], S[i + 1]); if (up && S[i] < 3.95 && S[i + 1] >= 3.95) mark(3.62, 3.7, 3.95, 2.1); if (up ? S[i] < 3.4 && S[i + 1] >= 3.4 : S[i] <= 2.7 && S[i + 1] > 2.7) mark(2.95, 4.02, 3.38, 4.02, 1); }
    g.globalAlpha = 1;
    return {n, u, v, at};
  };
  const geoT = m => {
    const {w, h, A, small, ui} = m, W = w - A.x0 - (small ? 8 : 38), x0 = A.x0 + (small ? 4 : 14), H = h - A.y0, side = ui.bar || ui.clock || ui.slow || ui.nut || ui.free, two = ui.two || ui.nut || ui.fast || ui.race, low = two || ui.one || ui.half || ui.slow, z = min(H / (low ? (small ? 9.7 : 9.9) : small ? 12.4 : 12.6), W * (two || side ? .5 : .9) / (low ? 10.6 : 12));
    return {W, x0, z, x: x0 + W * (side ? (small ? .28 : .3) : .5), y: h - (small ? 26 : 62) - z * .6, e: 24 * RAD, px: small ? 13 : 16};
  };
  /* 팽이와 L 화살표, 그 끝이 도는 원 */
  const show = (g, m, V, a, f, sp, L, o = {}) => {
    const {small} = m, l = L * LQ, r = l * sin(a), y = l * cos(a), sg = o.rev ? -1 : 1;
    if (o.ring) { orbit(g, V, r, y, 'rgba(35,96,196,.4)', small ? 1.4 : 2.2, 0); }
    const T = top(g, V, a, f, sp, o);
    if (o.L !== 0) { const A = V([0, 0, 0]), E = V([T.n[0] * l, T.n[1] * l, T.n[2] * l]); if (o.up) pen.line(g, [V([0, 0, 0]), V([0, max(y, 7.2) * 1.06, 0])], 'rgba(70,85,100,.55)', small ? 1.2 : 1.8, [6, 5]); force(g, A, E, LC, small ? 4.6 : 8); T.E = E; if (o.trail) wake(g, V, r, y, f, min(2.4, o.trail), OM, small ? 3 : 5, sg); if (o.rad) { const c = V([0, y, 0]); pen.line(g, [c, E], OM, small ? 2.2 : 3.4); pen.dot(g, c[0], c[1], small ? 2.6 : 4, OM); } if (o.tau) { const p = [T.n[0] * l, T.n[1] * l, T.n[2] * l]; T.Q = V(add(p, T.v, o.tau * sg)); force(g, E, T.Q, TQ, small ? 4.6 : 8); } }
    if (o.ring) orbit(g, V, r, y, 'rgba(35,96,196,.4)', small ? 1.4 : 2.2, 1);
    return T;
  };
  const spin = {
    k: '팽이', nick: '책상 위의 팽이', s: {w: 150, th: 20}, b: {w: 150, th: 20}, act: 'th', cols: '1fr 1.15fr 1.1fr 1fr',
    n: {
      w: {i: 1, at: [0, 0], n: '팽이가 도는 빠르기', u: 'rad/s', min: 60, max: 200, step: 10, x0: 40, c: SPN, t: SPNT},
      th: {i: 1, at: [0, 1], n: '축이 기운 각', u: '°', min: 10, max: 50, step: 5, x0: 0, c: TILT},
      p: {at: [1, 0], n: '화살표 끝이 도는 반지름', u: 'g·m²/s', d: 1, c: LC, f: R2, lo: () => 0, e: s => `0.12 × ${tint(SPNT, num(s.w))} × sin ${tint(TILT, num(s.th) + '°')}`},
      t: {at: [1, 1], n: '무게의 돌림힘', u: 'mN·m', d: 1, c: TQ, f: Q2, lo: () => 0, e: s => `44.1 × sin ${tint(TILT, num(s.th) + '°')}`},
      O: {at: [2, .5], n: '세차 빠르기', u: 'rad/s', d: 2, c: OM, f: O2, lo: () => 0, hi: () => 8, e: s => `${tint(TQ, num(Q2(s), 1))} ÷ ${tint(LC, num(R2(s), 1))}`},
      T: {at: [3, .5], n: '한 바퀴 도는 시간', u: '초', d: 1, c: TIME, f: P2, lo: () => 0, hi: () => 4, e: s => `2π ÷ ${tint(OM, num(O2(s), 2))}`},
    },
    l: [['w', 'p'], ['th', 'p', '많이 기울면 커요'], ['th', 't'], ['p', 'O'], ['t', 'O'], ['O', 'T']],
    steps: [
      {
        k: '예상', h: '2배로 기울여 돌리면<br>세차는 얼마나 빨라질까요?', p: '20° 기울어진 팽이가 2.6초에 한 바퀴씩 고개를 돌리고 있어요. 똑같은 빠르기로 도는 팽이를 40° 기울이면 어떻게 될까요?',
        s: {w: 150, th: 20}, show: [], fix: 1, ui: {one: 1}, ask: ['약 2배 빨라진다', '거의 그대로다', '약 2배 느려진다'],
        a: {h: '더 기울여도<br>나란히 고개를 돌려요', show: ['O'], ui: {two: 1}, p: ['많이 기울면 넘어뜨리는 돌림힘이 커지는 것은 맞아요. 그런데 함께 커지는 것이 하나 더 있어요.', '맞아요. 돌림힘이 커지는데도 그대로예요. 함께 커지는 것이 하나 더 있어서 그래요.', '느려지지 않아요. 커지는 것이 두 가지인데 서로 비겨요.']},
        go: '무엇이 비길까요?',
      },
      {
        k: '기울기', h: '기울이면 돌림힘도<br>가야 할 원도 함께 커져요', p: '기울기가 커지면 돌림힘은 sin θ만큼 세져요. 각운동량 화살표의 끝이 도는 원의 반지름도 똑같이 sin θ만큼 커져요. 2배 큰 원을 2배 빨리 가니 한 바퀴 시간은 그대로예요.',
        s: {w: 150, th: 40}, show: ['p', 't', 'O'], lit: ['th', 'p', 't'], fix: 1, ui: {bar: 1},
      },
      {
        k: '합치기', h: '화살표 끝이<br>2.6초에 한 바퀴 돌아요', p: '25° 기울면 돌림힘은 18.6, 화살표 끝이 도는 반지름은 7.6이에요. 18.6 ÷ 7.6 = 2.45 rad/s이고, 2π를 나누면 2.6초예요. sin θ는 지워져요. <b>Ω = Mgd / Iω</b>',
        s: {w: 150, th: 25}, lit: ['p', 't', 'O', 'T'], fix: 1, ui: {clock: 1},
      },
      {
        k: '느려지면', h: '팽이가 느려질수록<br>고개는 더 빨리 돌아요', p: '마찰로 190에서 70 rad/s까지 느려지는 모습이에요. 각운동량이 작아지니 같은 돌림힘에 더 쉽게 방향이 바뀌어요. 0.2초마다 찍은 점의 사이가 점점 벌어져요.',
        s: {w: 70, th: 25}, b: {w: 150, th: 25}, act: 'w', lit: ['w', 'p', 'O', 'T'], fix: 1, ui: {slow: 1},
      },
      {
        k: '까딱임', h: '느린 팽이는 놓자마자<br>까딱거리며 돌아요', p: '가만히 놓은 팽이의 움직임을 그대로 셈했어요. 조금 넘어졌다가 일어서기를 되풀이하는데 <b>장동</b>이라고 해요. 앞의 식은 빠른 팽이의 어림이에요. 60 rad/s에서는 고르게 도는 정확한 값이 식보다 약 23% 커요.',
        s: {w: 60, th: 25}, b: {w: 150, th: 25}, act: 'w', lit: ['w', 'O'], fix: 1, ui: {nut: 1},
      },
      {
        k: '지구', h: '지구의 축도 약 2만 6천 년에<br>한 바퀴 돌아요', p: '자전하는 지구는 적도가 불룩해요. 태양과 달이 가까운 쪽 불룩한 곳을 더 세게 당겨 축을 세우려고 해요. 팽이를 넘어뜨리는 돌림힘과 방향이 반대라서, 지구의 축은 자전과 반대쪽으로 돌아요.',
        s: {w: 150, th: 25}, show: [], lit: [], fix: 1, ui: {earth: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, b}) => (s.w === b.w && s.th !== b.th ? '기울기만 바꾸면<br>세차 빠르기는 그대로예요' : `${num(s.w)} rad/s로 돌면<br>${num(P2(s), 1)}초에 한 바퀴예요`), p: '초록 손잡이로 팽이를 기울여 보세요. 정확한 값은 빠른 팽이의 어림 없이 고르게 세차하는 조건을 그대로 푼 값이에요. <b>Ω = Mgd / Iω</b>',
        s: {w: 100, th: 30}, b: {w: 150, th: 25}, act: 'w', ui: {free: 1, kn: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '세차를 재서<br>팽이의 빠르기를 알아내세요', p: '팽이가 1초에 정확히 반 바퀴씩 고개를 돌려요. Mgd = 44.1 mN·m, 회전 관성은 0.12 g·m²이에요. 팽이는 얼마나 빨리 돌고 있을까요?',
            s: {w: 120, th: 25}, show: [], lit: [], keep: 1, fix: 1, ui: {half: 1}, after: {ans: 1}, ask: ['약 58 rad/s', '약 117 rad/s', '약 735 rad/s'], ok: 1,
            yes: '맞았어요. 약 117 rad/s예요', yp: '반 바퀴는 π rad이니 Ω = 3.14 rad/s예요. ω = Mgd ÷ (IΩ) = 44.1 ÷ (0.12 × 3.14) = 117 rad/s, 1초에 약 19바퀴예요.',
            why: ['1초에 한 바퀴 돈다고 본 값이에요. 한 바퀴가 2π rad이면 반 바퀴는요?', '', '반 바퀴를 0.5 rad로 넣은 값이에요. Ω는 라디안으로 나타내요.'],
          },
          {
            h: '왼쪽 팽이보다 고개를<br>2배 빨리 돌리게 하세요', p: '왼쪽 팽이는 160 rad/s로 돌며 25° 기울어 있어요. 오른쪽 팽이의 빠르기와 기울기를 정하고 함께 놓아 보세요.',
            s: {w: 160, th: 25}, b: {w: 160, th: 25}, act: 'w', show: [], ui: {race: 1}, btn: '함께 놓기', throw: m => { m.ui.race = 2; m.mem.fa = m.mem.fb = 0; return 3.2; }, after: {race: 2},
            ok: m => abs(O2(m.s) / M.slow(B, 160) - 2) < .02, yes: '맞았어요. 80 rad/s예요', yp: 'Ω = Mgd ÷ (Iω)이니 팽이가 절반 빠르기로 돌아야 세차가 2배 빨라져요. 기울기는 얼마여도 괜찮아요. 어림 없이 풀면 약 2.2배예요.',
            no: m => { m.ui.race = 1; const k = O2(m.s) / M.slow(B, 160); return m.s.w === 160 ? '기울기만 바꾸면 세차 빠르기는 거의 그대로예요. 다른 막대를 움직여 보세요.' : `왼쪽의 ${num(k, 1)}배예요. ${k < 2 ? '더 빨리 돌려면 각운동량이 어때야 할까요?' : '너무 빨라요.'}`; },
          },
          {
            h: '팽이를 아주 빨리 돌리면<br>기운 축은 어떻게 될까요?', p: '왼쪽은 100 rad/s로 도는 팽이예요. 오른쪽 팽이는 열 배인 1000 rad/s로 돌려서 똑같이 기울여 놓아요.',
            s: {w: 100, th: 25}, show: [], lit: [], keep: 1, fix: 1, ui: {fast: 1}, after: {fast: 2}, then: m => { m.mem.fa = m.mem.fb = 0; }, ask: ['열 배 빨리 고개를 돌린다', '고개가 거의 움직이지 않는다', '곧게 일어선다'], ok: 1,
            yes: '맞았어요. 거의 움직이지 않아요', yp: 'Ω는 ω에 반비례해서 0.37 rad/s, 17초에 한 바퀴로 느려져요. 더 빨라지면 축은 0에 가깝게 멈춰요. 배와 비행기가 방향을 아는 데 쓰는 자이로스코프가 이 성질을 써요.',
            why: ['세차 빠르기는 각운동량으로 나눈 값이에요. 각운동량이 열 배면 어떻게 될까요?', '', '마찰이 없으면 기운 각은 그대로예요. 돌림힘은 축을 세우지 않고 옆으로 돌려요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {f: -.5, sp: 0, run: 0, fa: 0, fb: 0}; },
    tick(m, e) {
      const {mem, ui, s} = m; mem.sp = (mem.sp || 0) + s.w * .06 * e;
      const O = X2(s) || O2(s); mem.f = (mem.f || 0) + O * e; mem.run = min(3, (mem.run || 0) + O * e);
      if (ui.race === 2 || ui.fast === 2) { mem.fa += M.exact(B, ui.race ? 160 : 100, 25 * RAD) * e; mem.fb += (ui.race ? O : M.exact(B, 1000, 25 * RAD)) * e; }
    },
    knobs(m) {
      if (!m.ui.kn) return [];
      const G = geoT(m), l = 8.6 * G.z;
      return [{id: 'th', x: G.x + sin(th(m.s)) * l, y: G.y - cos(th(m.s)) * l, r: 36}];
    },
    pull(m, id, x, y) { const G = geoT(m); m.set({th: clamp(round(atan2(x - G.x, G.y - y) / RAD / 5) * 5, 10, 50)}, 'th'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A, mem} = m, G = geoT(m), {W, x0, z, x, y, e, px} = G, V = eye(x, y, z, e), t = still ? 0 : m.t, f = still ? -.5 : mem.f ?? -.5, sp = mem.sp || 0;
      if (ui.earth) return earth(g, w, h, m);
      desk(g, w, h, m);
      const note = () => pen.chip(g, '도는 모습은 약 17배 느리게', w - (small ? 8 : 26), h - (small ? 13 : 24), 13, {al: 'right', c: C.soft, w: 500});
      if (ui.one || ui.half) {
        const o = show(g, m, V, th(s), f, sp, L2(s), {L: ui.ans ? 1 : 0, ring: 0, up: 1});
        if (!ui.ans) { const l = 6.9; orbit(g, V, l * sin(th(s)), l * cos(th(s)), 'rgba(160,58,148,.5)', small ? 1.5 : 2.4, 1); wake(g, V, l * sin(th(s)), l * cos(th(s)), f, min(2.4, mem.run || 0), OM, small ? 3 : 5); }
        void o; pen.chip(g, ui.half ? (ui.ans ? '약 117 rad/s' : '1초에 반 바퀴') : '20°', x + z * (small ? 5.4 : 5.6), y - z * 5.4, fs, {al: 'left', c: ui.half ? OM : TILT, W: w}); note(); return;
      }
      if (ui.two || ui.race || ui.fast) {
        const Z = min(z, W * .5 / 10.8), xs = [.26, .74];
        xs.forEach((k, i) => {
          const V2 = eye(x0 + W * k, y, Z, e), a = ui.two ? [20, 40][i] : ui.race && i ? s.th : 25, on = ui.two || ui.race === 2 || ui.fast === 2 || i === 0, q = still ? -.5 : ui.two ? -.5 + M.exact(B, 150, a * RAD) * t : (ui.race === 2 || ui.fast === 2) ? -.5 + (i ? mem.fb : mem.fa) : i ? -.5 : -.5 + M.exact(B, ui.race ? 160 : 100, a * RAD) * t, l = 6.9, sW = ui.two ? 1 : ui.race ? (i ? 1 : 160 / s.w) : i ? 3 : 1, run = still ? 1.4 : min(2.4, q + .5);
          orbit(g, V2, l * sin(a * RAD), l * cos(a * RAD), 'rgba(160,58,148,.45)', small ? 1.3 : 2, 0);
          show(g, m, V2, a * RAD, q, sp * sW, 0, {L: 0});
          if (on && run > .02) wake(g, V2, l * sin(a * RAD), l * cos(a * RAD), q, run, OM, small ? 3 : 5);
          orbit(g, V2, l * sin(a * RAD), l * cos(a * RAD), 'rgba(160,58,148,.45)', small ? 1.3 : 2, 1);
          const lab = ui.two ? `${a}°` : ui.race ? `${num(i ? s.w : 160)} rad/s${small ? '' : `, ${num(a)}°`}` : i ? '1000 rad/s' : '100 rad/s';
          pen.chip(g, lab, x0 + W * k, h - (small ? 13 : 26), fs, {c: ui.two ? TILT : SPNT, W: w});
          if (on && !still) pen.chip(g, `${num((q + .5) / TAU, 1)}바퀴`, x0 + W * k + Z * (small ? 2.6 : 3.4), max(A.y0 + (small ? 4 : 14), y - Z * 8.3), small ? 13 : 16, {c: OM, W: w});
        });
        return;
      }
      if (ui.bar) {
        const a = still ? 40 : key(m.t, [[0, 20], [.8, 20], [3, 40], [7, 40], [8.4, 20]]), k = {w: s.w, th: a}, o = show(g, m, V, a * RAD, -.25, sp, L2(s), {ring: 1, tau: Q2(k) * .13, rad: 1, up: 1});
        pen.chip(g, `${num(a)}° 기울임`, x, h - (small ? 13 : 26), fs, {c: TILT, W: w}); void o;
        const cx = x0 + W * (small ? .62 : .64), cw = x0 + W - cx, cy = A.y0 + (small ? 0 : 8), ch = h - cy - (small ? 10 : 34), bt = cy + ch - (small ? 44 : 76), kk = (bt - cy - (small ? 34 : 62)) / 30, bw = small ? 30 : 58;
        card(g, cx, cy, cw, ch); pen.line(g, [[cx + 10, bt], [cx + cw - 10, bt]], '#8b97a2', 1.8);
        [['돌림힘', Q2(k), TQ, .28, 20 * 1], [small ? '반지름' : '원의 반지름', R2(k), LC, .72, 20]].forEach(([n, v, c, q], i) => { const X = cx + cw * q, v0 = i ? R2({w: s.w, th: 20}) : Q2({w: s.w, th: 20}), u = i ? kk * 2.45 : kk; pen.box(g, X - bw / 2, bt - v * u, bw, v * u, 3, c); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(X - bw / 2, bt - v0 * u, bw, v0 * u); pen.text(g, num(v, 1), X, bt - v * u - (small ? 10 : 16), fs, {halo: 0, c, w: 600}); pen.text(g, n, X, bt + (small ? 12 : 20), small ? 13 : 15, {halo: 0, c, w: 600}); });
        pen.text(g, small ? `나누면 2.45` : `나누면 언제나 2.45 rad/s`, cx + cw / 2, cy + ch - (small ? 13 : 24), small ? 13 : 16, {halo: 0, c: OM, w: 600});
        return;
      }
      if (ui.clock) {
        const q = still ? .9 : O2(s) * t, o = show(g, m, V, th(s), q, sp, L2(s), {ring: 1, tau: Q2(s) * .15, up: 1, trail: q}); void o;
        const cx = x0 + W * (small ? .57 : .6), cw = x0 + W - cx, cy = A.y0 + (small ? 0 : 8), ch = h - cy - (small ? 32 : 66), r = min(cw * .34, ch * .33), X = cx + cw / 2, Y = cy + ch * (small ? .5 : .49), a = [X + cos(q) * r, Y - sin(q) * r];
        card(g, cx, cy, cw, ch); pen.text(g, small ? '위에서 본 화살표 끝' : '위에서 본 화살표의 끝', X, cy + (small ? 12 : 22), px, {halo: 0, c: LC, w: 600});
        const u = q % TAU; g.beginPath(); g.moveTo(X, Y); g.arc(X, Y, r, -u, 0); g.closePath(); g.fillStyle = 'rgba(160,58,148,.14)'; g.fill(); ring(g, X, Y, r, 'rgba(35,96,196,.4)', small ? 1.5 : 2.4, 0, 7, [6, 5]);
        pen.line(g, [[X, Y], a], LC, small ? 3 : 5); pen.dot(g, X, Y, small ? 3 : 5, '#5f6c78'); pen.arrow(g, a[0], a[1], a[0] - sin(q) * r * .62, a[1] - cos(q) * r * .62, TQ, small ? 3.6 : 6); 
        pen.text(g, `${num(u / O2(s), 1)}초`, X, cy + ch - (small ? 13 : 26), small ? 15 : 22, {halo: 0, c: TIME, w: 600}); note(); return;
      }
      if (ui.slow) {
        /* 느려지는 팽이: 세차한 각은 Ω(ω(t)) 를 더한 값 */
        const S = mem.S || (mem.S = (() => { const P = [[190, 0]]; let a = 0; for (let i = 1; i <= 700; i++) { const v = 190 - 120 * i / 700; a += M.exact(B, v, 25 * RAD) * .01; P.push([v, a]); } return P; })()), u = still ? 7 : min(7, m.t % 8.6), i = min(700, floor(u * 100)), [v, a] = S[i], f0 = -.5, l = 6.9;
        orbit(g, V, l * sin(25 * RAD), l * cos(25 * RAD), 'rgba(160,58,148,.3)', small ? 1.2 : 1.8, 0);
        top(g, V, 25 * RAD, f0 + a, still ? 0 : (190 * u - 120 * u * u / 14) * .06, {});
        for (let j = 0; j * 20 <= i; j++) { const b = S[j * 20][1]; if (a - b > TAU * .92) continue; const p = hoop(V, l * sin(25 * RAD), l * cos(25 * RAD), f0 + b, f0 + b, 1)[0]; pen.dot(g, p[0], p[1], small ? 2.6 : 4.4, OM); }
        const cx = x0 + W * (small ? .57 : .6), cw = x0 + W - cx, cy = A.y0 + (small ? 0 : 8), ch = h - cy - (small ? 32 : 66), l0 = small ? 22 : 42, X = v => cx + l0 + (cw - l0 - (small ? 12 : 26)) * (200 - v) / 145, bt = cy + ch - (small ? 34 : 52), tp = cy + (small ? 26 : 44), Y = o => bt - (bt - tp) * o / 7;
        card(g, cx, cy, cw, ch); pen.text(g, small ? '세차 (rad/s)' : '세차 빠르기 (rad/s)', cx + (small ? 7 : 14), cy + (small ? 12 : 22), px, {al: 'left', halo: 0, c: OM, w: 600}); pen.text(g, small ? '팽이 빠르기' : '팽이가 도는 빠르기 (rad/s)', cx + cw - (small ? 7 : 16), cy + ch - (small ? 9 : 15), px, {al: 'right', halo: 0, c: SPNT, w: 600});
        for (const o of [2, 4, 6]) { pen.line(g, [[X(200), Y(o)], [X(55), Y(o)]], '#e8edf1', 1.2); pen.text(g, o, X(200) - (small ? 5 : 9), Y(o), px, {al: 'right', halo: 0, c: C.soft}); }
        for (const o of [190, 130, 70]) pen.text(g, o, X(o), bt + (small ? 10 : 15), px, {halo: 0, c: C.soft});
        const cv = (a, b) => Array.from({length: 40}, (_, j) => { const v = mix(a, b, j / 39); return [X(v), Y(M.slow(B, v))]; });
        pen.line(g, cv(200, 56), 'rgba(160,58,148,.25)', small ? 2 : 3); pen.line(g, cv(190, v), OM, small ? 3 : 4.6); pen.line(g, [[X(200), tp - 6], [X(200), bt], [X(54), bt]], '#8b97a2', 1.8);
        pen.dot(g, X(v), Y(M.slow(B, v)), small ? 5 : 8, '#fff'); pen.dot(g, X(v), Y(M.slow(B, v)), small ? 3.8 : 6, OM);
        pen.chip(g, `${num(v)} rad/s`, x, h - (small ? 13 : 26), fs, {c: SPNT, W: w}); return;
      }
      if (ui.nut) {
        const Q = mem.N || (mem.N = [150, 60].map(v => M.release(B, v, 25 * RAD, .9, {n: 2600}))), u = still ? .62 : min(8, t % 9.6) / 10, Z = min(z, W * .5 / 10.8);
        Q.forEach((D, i) => {
          const X = x0 + W * (i ? .75 : .25), V2 = eye(X, y, Z, e), q = D.at(u), l = 7.4, tr = [], f0 = -1.1;
          top(g, V2, q.th, f0 + q.ph, u * 100 * (i ? .6 : 1.5) * .6, {});
          for (let j = 0; j <= 220; j++) { const c = D.at(u * j / 220), n = axis(c.th, f0 + c.ph).n; tr.push(V2([n[0] * l, n[1] * l, n[2] * l])); }
          pen.line(g, tr, OM, small ? 2.2 : 3.6); pen.dot(g, ...tr[tr.length - 1].slice(0, 2), small ? 3.4 : 5.5, OM);
          pen.chip(g, `${i ? 60 : 150} rad/s`, X, h - (small ? 13 : 26), fs, {c: SPNT, W: w});
          if (!small) pen.text(g, i ? '크게 까딱까딱' : '거의 매끈하게', X, A.y0 + 16, 16, {c: OM, w: 600});
        });
        pen.chip(g, '10배 느리게', x0 + W * .5, small ? A.y0 + 8 : h - 26, 13, {c: C.soft, w: 500, W: w}); return;
      }
      /* 바꿔 보기 */
      const O = O2(s), Xx = X2(s), l = 8.6 * z; 
      const T = show(g, m, V, th(s), f, sp, L2(s), {ring: 1, up: 1, trail: still ? 1.2 : mem.run || 0, L: 1}); void T;
      ring(g, x, y, l, 'rgba(74,107,47,.45)', small ? 1.4 : 2.2, -PI / 2, -PI / 2 + 52 * RAD, [4, 4]);
      const cx = x0 + W * (small ? .63 : .66), cw = x0 + W - cx, cy = A.y0 + (small ? 6 : 24), rh = small ? 45 : 74;
      card(g, cx, cy, cw, rh * 3 + (small ? 8 : 16));
      [['식의 값', num(O, 2), OM], ['정확한 값', num(Xx, 2), C.ink], ['어긋남', `${num((Xx / O - 1) * 100)}%`, (Xx / O - 1) > .1 ? TQ : LC]].forEach(([n, v, c], i) => { const Y = cy + (small ? 4 : 8) + rh * i; if (i) pen.line(g, [[cx + 12, Y], [cx + cw - 12, Y]], '#e8edf1', 1.2); if (small) { pen.text(g, n, cx + 8, Y + 14, 13, {al: 'left', halo: 0, c: C.soft}); pen.text(g, i < 2 ? `${v} rad/s` : v, cx + cw - 8, Y + 32, 14, {al: 'right', halo: 0, c, w: 600}); } else { pen.text(g, n, cx + 18, Y + rh / 2, 16, {al: 'left', halo: 0, c: C.soft}); pen.text(g, i < 2 ? `${v} rad/s` : v, cx + cw - 18, Y + rh / 2, 20, {al: 'right', halo: 0, c, w: 600}); } });
      for (const k of spin.knobs(m)) { pen.knob(g, k.x, k.y, TILT, small ? .3 : th(s), m.hot === k.id || m.hold === k.id, small ? 11 : 14); pen.chip(g, `${num(s.th)}°`, k.x + (small ? 15 : 24), k.y - (small ? 10 : 16), fs, {al: 'left', c: TILT, W: w}); }
      if (!small) note();
    },
  };
  /* 지구의 축 */
  const STARS = Array.from({length: 70}, (_, i) => [(i * .6180339 + .13) % 1, (i * .7548776 + .37) % 1, i % 6 ? .9 : 1.7]);
  const earth = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 4 : 12), y0 = A.y0 + (small ? -2 : 4), W = w - x0 - (small ? 4 : 24), H = h - y0 - (small ? 4 : 20), px = small ? 13 : 16;
    pen.fade(g, 0, 0, w, h, '#eef0ee', '#f8f8f5'); veil(g, m, h);
    g.save(); g.beginPath(); g.roundRect(x0, y0, W, H, small ? 10 : 16); g.clip();
    pen.fade(g, x0, y0, W, H, '#141c36', '#22305a'); for (const [a, b, r] of STARS) pen.dot(g, x0 + a * W, y0 + b * H, small ? r * .8 : r, 'rgba(255,255,255,.55)');
    /* 한 바퀴 9초 = 2만 6천 년. 위에서 보아 시계 방향 */
    const u = still ? .46 : (m.t % 11) / 9, k = min(1, u), tl = 23.4 * RAD, R = min(H * .235, W * .15), cx = x0 + W * (small ? .42 : .42), cy = y0 + H * (small ? .67 : .665), V = eye(cx, cy, 1, 24 * RAD), f = 0 - TAU * k, n = axis(tl, f).n, ux = axis(tl, f), l = R * 2.55;
    /* 축 끝이 도는 원 */
    const c = V([0, l * cos(tl), 0]), rr = l * sin(tl); orbit(g, V, rr, l * cos(tl), 'rgba(255,214,120,.55)', small ? 1.4 : 2.2, 0); orbit(g, V, rr, l * cos(tl), 'rgba(255,214,120,.55)', small ? 1.4 : 2.2, 1); void c;
    /* 태양 쪽(왼쪽)의 당김 */
    const S = [x0 + W * (small ? .06 : .07), cy]; const s1 = g.createRadialGradient(S[0], S[1], 2, S[0], S[1], R * .95); s1.addColorStop(0, '#fff3c4'); s1.addColorStop(.3, '#ffc24a'); s1.addColorStop(1, 'rgba(255,180,60,0)'); pen.dot(g, S[0], S[1], R * .95, s1);
    const back = V([0, -l * .62 * cos(tl), 0]); void back;
    pen.line(g, [V([-n[0] * R * 1.35, -n[1] * R * 1.35, -n[2] * R * 1.35]), cxy(V, n, R * .9)], '#dfe7f5', small ? 1.8 : 3);
    /* 불룩한 지구: 축에 수직으로 넓다 */
    const P = (s, r, q) => V([0, 1, 2].map(i => n[i] * s + ux.u[i] * cos(q) * r + ux.v[i] * sin(q) * r));
    const g1 = g.createLinearGradient(cx - R * 1.1, 0, cx + R * 1.1, 0); g1.addColorStop(0, '#8cc6f2'); g1.addColorStop(.45, '#3f86cf'); g1.addColorStop(1, '#1d3f78');
    /* 납작한 공을 옮긴 그림자는 타원이다 */
    const nv = V(n), co = nv[2]; g.beginPath(); g.ellipse(cx, cy, R * 1.12, R * sqrt(.93 ** 2 * (1 - co * co) + 1.12 ** 2 * co * co), atan2(nv[1] - cy, nv[0] - cx) + PI / 2, 0, 7); g.fillStyle = g1; g.fill();
    /* 땅: 자전하는 무늬 */
    const day = still ? .4 : m.t * 1.5; for (const [la, lo, sz] of [[.35, 0, .3], [.1, .5, .24], [-.25, .3, .22], [.45, 2.3, .34], [.05, 2.7, .2], [-.35, 3.6, .24], [.3, 4.4, .26], [-.1, 5.2, .2]]) { const Lp = []; let vis = 1; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = la + sin(a) * sz * .55, q = lo + day + cos(a) * sz * 1.2, p = P(s * R * .93, R * 1.12 * sqrt(1 - s * s), q); const nn = p[2]; if (nn < R * .06) vis = 0; Lp.push(p); } if (vis) pen.area(g, Lp, '#7dbb6c'); }
    pen.line(g, Array.from({length: 40}, (_, i) => P(0, R * 1.12, i / 39 * TAU)).filter(p => p[2] > -.5).sort((a, b) => a[0] - b[0]), 'rgba(255,255,255,.55)', small ? 1.2 : 2);
    const tip = V([n[0] * l, n[1] * l, n[2] * l]); pen.line(g, [cxy(V, n, R * .93), tip], '#dfe7f5', small ? 1.8 : 3); force(g, V([n[0] * R * 1.15, n[1] * R * 1.15, n[2] * R * 1.15]), tip, '#6fa8ff', small ? 4 : 7);
    if (k > .01) { const p = hoop(V, rr, l * cos(tl), 0, f, 60); pen.line(g, p, '#ffd678', small ? 2.4 : 4); }
    /* 당기는 힘: 가까운 쪽이 더 세다 */
    const eq = Array.from({length: 60}, (_, i) => P(0, R * 1.12, i / 60 * TAU)), e1 = eq.reduce((a, b) => (b[0] < a[0] ? b : a)), e2 = eq.reduce((a, b) => (b[0] > a[0] ? b : a));
    force(g, e1, [e1[0] - R * .72, e1[1]], '#ff8d6b', small ? 4 : 7); force(g, e2, [e2[0] - R * .42, e2[1]], '#ff8d6b', small ? 4 : 7);
    /* 별: 지금의 북극성과 직녀성 */
    const star = (q, t, al, dy) => { const p = V([cos(q) * rr, l * cos(tl), -sin(q) * rr]), r = small ? 4 : 7; for (const a of [0, PI / 2]) pen.line(g, [[p[0] - cos(a) * r, p[1] - sin(a) * r], [p[0] + cos(a) * r, p[1] + sin(a) * r]], '#fff', small ? 1.4 : 2.2); pen.dot(g, p[0], p[1], r * .5, '#fff'); pen.text(g, t, p[0] + (al === 'left' ? 1 : -1) * r * 1.7, p[1] + dy, px, {al, halo: 0, c: '#fff', w: 600}); };
    star(0, small ? '북극성' : '지금의 북극성', 'left', 0); star(-TAU * .46, '직녀성', 'right', 0);
    const yr = round(k * 26) * 1000; pen.text(g, yr ? `약 ${yr >= 10000 ? `${floor(yr / 10000)}만 ` : ''}${yr % 10000 ? num(yr % 10000 / 1000) + '천 ' : ''}년 뒤` : '지금', x0 + W * (small ? .985 : .97), y0 + H * (small ? .5 : .5), small ? 14 : 21, {al: 'right', halo: 0, c: '#ffd678', w: 600});
    pen.text(g, small ? '태양' : '태양 쪽', S[0] + (small ? 4 : 10), cy + R * .95 + (small ? 6 : 12), px, {halo: 0, c: '#ffd9a0', w: 600});
    pen.text(g, small ? '불룩함과 힘은 과장' : '불룩한 모양과 힘의 차이는 크게 과장했어요', x0 + W - (small ? 8 : 18), y0 + H - (small ? 11 : 20), small ? 13 : 14, {al: 'right', halo: 0, c: 'rgba(255,255,255,.72)', w: 400});
    g.restore();
  };
  const cxy = (V, n, r) => V([n[0] * r, n[1] * r, n[2] * r]);
  Flow.add('X12-02', {parts: [hang, spin]});
})();
