/* III1-07 전반사와 광섬유: 물속 손전등, 빛이 빠져나가는 부채꼴과 보석, 휘어진 유리 실. 계산은 III1-07-model.js
   나가는 빛이 점점 누워 경계에 닿고(임계각), 더 눕히면 모두 되돌아온다. 그 일이 유리 실 속에서 되풀이된다. 빛줄기의 굵기가 빛의 세기 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix} = Flow, M = window.III1_07;
  const {min, max, abs, round, PI, cos, sin, tan, hypot, atan2, sqrt} = Math, RAD = PI / 180;
  const IN = C.blue, OUT = C.orange, OUTT = C.orangeT, CRIT = C.plum, IDX = C.green, BACK = '#4a6fa5', AMB = '245,158,24';
  const deg = v => trim(v, 1) + '°', S = a => sin(a * RAD), K = a => cos(a * RAD);

  const arc = (g, x, y, r, a, b, c, w = 3) => { g.beginPath(); g.arc(x, y, max(1, r), min(a, b), max(a, b)); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.stroke(); };
  /* 빛줄기: 굵기가 세기. 밝은 점이 달려간다 */
  const beam = (g, p, q, pow, z, t, v = 1) => {
    const L = hypot(q[0] - p[0], q[1] - p[1]);
    if (pow < .004 || L < 1) return;
    const w = max(1.3, 9 * pow) * z;
    pen.line(g, [p, q], `rgba(${AMB},.26)`, w * 2);
    pen.line(g, [p, q], `rgba(${AMB},${pow < .1 ? .8 : 1})`, w);
    if (pow > .12) for (let d = (t * 110 * z * v) % (34 * z); d < L; d += 34 * z) pen.dot(g, mix(p[0], q[0], d / L), mix(p[1], q[1], d / L), min(2.6 * z, w * .32), '#fff');
  };
  /* 글이 놓이는 쪽을 옅게 */
  const veil = (g, m, h, c = '244,249,253') => {
    if (!m.A.x0) return;
    const q = g.createLinearGradient(0, 0, m.A.x0 + 70, 0);
    q.addColorStop(0, `rgba(${c},1)`); q.addColorStop(.8, `rgba(${c},.95)`); q.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = q;
    g.fillRect(0, 0, m.A.x0 + 70, h);
  };
  /* 맨 위 단계 이름 뒤로 지나가는 빛줄기를 옅게 */
  const lid = (g, m, w) => { if (m.A.y0 > 20) pen.fade(g, 0, 0, w, 64, 'rgba(240,246,252,.94)', 'rgba(240,246,252,.8)', 'rgba(240,246,252,0)'); };
  const ray = (o, a, L, up) => [o[0] + S(a) * L, o[1] + (up ? -1 : 1) * K(a) * L];

  /* ── 1. 물속: 잠수부의 손전등 ── */
  const NW = 1.33, TC = M.criticalAngle(NW, 1), n1 = s => (s.d ? 1 : NW), n2 = s => (s.d ? NW : 1);
  const tir = s => M.isTIR(n1(s), n2(s), s.a), bend = s => { const r = M.refractionAngle(n1(s), n2(s), s.a); return isFinite(r) ? r : 90; };
  const back = s => M.reflectance(n1(s), n2(s), s.a) * 100;
  /* 가로 입사각, 세로 굴절각. 굴절각이 없는 자리는 빗금 */
  const bendPic = (g, w, h, m) => {
    const s = m.s, x0 = 8, y0 = h - 20, X = v => x0 + (w - x0 - 8) * v / 85, Y = v => y0 - (y0 - 10) * v / 90, c = s.d ? 85 : TC, p = [];
    for (let i = 0; i <= 60; i++) p.push([X(c * i / 60), Y(bend({...s, a: c * i / 60}))]);
    if (!s.d) {
      pen.box(g, X(TC), 4, X(85) - X(TC), y0 - 4, 0, 'rgba(160,58,148,.1)');
      if (X(85) - X(TC) > 62) pen.text(g, '없음', X((85 + TC) / 2), y0 * .55, 14, {c: CRIT, halo: 0});
    }
    pen.line(g, [[x0, Y(90)], [w - 6, Y(90)]], '#c3cdd5', 1.2, [4, 4]);
    pen.text(g, '90°', x0 + 4, Y(90) + 10, 12.5, {al: 'left', c: C.soft, halo: 3});
    pen.line(g, [[x0, 5], [x0, y0], [w - 6, y0]], C.line, 1.6);
    pen.line(g, p, OUT, 3);
    if (!tir(s)) { pen.line(g, [[X(s.a), y0], [X(s.a), Y(bend(s))]], OUT, 1.2, [3, 3]); pen.dot(g, X(s.a), Y(bend(s)), 7, '#fff'); pen.dot(g, X(s.a), Y(bend(s)), 5.2, OUT); } else { pen.dot(g, X(s.a), y0, 7, '#fff'); pen.dot(g, X(s.a), y0, 5.2, CRIT); }
    pen.text(g, '입사각', w - 6, h - 8, 13, {al: 'right', c: C.soft, halo: 0});
  };
  const lake = m => {
    const {w, h, A, small, s} = m, W = w - A.x0, ys = small ? h * .44 : max(A.y0 + 150, h * .44), o = [A.x0 + W * (small ? .52 : .54), ys];
    const down = s.d ? ys - A.y0 - (small ? 2 : 6) : h - ys - (small ? 30 : 62), L = min(down / max(.08, K(s.a)), small ? 118 : 232);
    return {o, ys, L, T: ray(o, -s.a, L, s.d), z: small ? .56 : 1};
  };
  const torch = (g, z) => {
    pen.box(g, -30 * z, -6 * z, 24 * z, 12 * z, 3 * z, '#39464f');
    pen.area(g, [[-8 * z, -6 * z], [2 * z, -11 * z], [2 * z, 11 * z], [-8 * z, 6 * z]], '#4f5f6b');
    pen.box(g, 1 * z, -10 * z, 4 * z, 20 * z, 2 * z, '#ffd98a');
  };
  const diver = (g, x, y, a, z, t) => {
    const k = sin(t * 2.6) * 7, P = (u, v) => [x + u * z, y + v * z], limb = (c, w, ...p) => pen.line(g, p.map(q => P(...q)), c, w * z);
    const fin = (u, v, r) => { const [a0, b0] = P(u, v), e = P(u - 34, v + r); pen.area(g, [[a0, b0 - 4 * z], [e[0], e[1] - 9 * z], [e[0] + 5 * z, e[1] + 9 * z], [a0, b0 + 5 * z]], '#e2574a'); };
    fin(-146, 40 + k * .5, k); limb('#1f3547', 11, [-98, 40], [-124, 38 + k * .3], [-148, 40 + k * .5]);
    fin(-142, 50 - k * .5, -k); limb('#2d4a60', 12, [-98, 42], [-122, 48 - k * .3], [-145, 50 - k * .5]);
    limb('#2d4a60', 25, [-54, 34], [-98, 41]);
    g.save(); g.translate(...P(-76, 19)); g.rotate(-.12); pen.box(g, -27 * z, -8 * z, 50 * z, 16 * z, 8 * z, '#f0b429'); pen.box(g, 22 * z, -4 * z, 8 * z, 8 * z, 2 * z, '#6d7a85'); g.restore();
    limb('#3c4a55', 3, [-48, 17], [-36, 8], [-27, 18]);
    pen.dot(g, ...P(-30, 18), 14 * z, '#24394b');
    pen.box(g, ...P(-31, 9), 17 * z, 12 * z, 4 * z, '#8fd0ea');
    pen.box(g, ...P(-24, 22), 9 * z, 7 * z, 3 * z, '#3c4a55');
    limb('#2d4a60', 10, [-50, 34], [-28, 36], [-8, 12]);
    g.save(); g.translate(x, y); g.rotate(a); torch(g, z); g.restore();
    pen.dot(g, ...P(-cos(a) * 18, -sin(a) * 18 + 2), 6.5 * z, '#f0c8a4');
    for (let i = 0; i < 4; i++) { const u = (t * .42 + i / 4) % 1; g.beginPath(); g.arc(...P(-22 + sin(u * 9 + i) * 4, 16 - u * 74), (2 + u * 4) * z, 0, 7); g.strokeStyle = `rgba(255,255,255,${.95 * (1 - u)})`; g.lineWidth = 1.8 * z; g.stroke(); }
  };
  const drone = (g, x, y, a, z, t) => {
    const P = (u, v) => [x + u * z, y + v * z];
    pen.line(g, [P(-34, -30), P(34, -30)], '#5b6a76', 4 * z);
    for (const u of [-34, 34]) { const r = 17 * abs(cos(t * 21 + u)); pen.line(g, [P(u, -30), P(u, -36)], '#39464f', 4 * z); pen.line(g, [P(u - r, -37), P(u + r, -37)], 'rgba(70,90,105,.6)', 3 * z); }
    pen.box(g, ...P(-16, -37), 32 * z, 17 * z, 7 * z, '#dfe7ec'); pen.box(g, ...P(-16, -27), 32 * z, 7 * z, 3 * z, '#7b8a96');
    pen.line(g, [P(0, -20), P(-cos(a) * 14, -sin(a) * 14)], '#5b6a76', 4 * z);
    g.save(); g.translate(x, y); g.rotate(a); torch(g, z * .9); g.restore();
  };
  const water = {
    k: '물속', nick: '물속의 손전등', s: {a: 20, d: 0}, b: {a: 30, d: 0}, act: 'a', cols: '1.05fr 1.45fr 1.1fr',
    n: {
      a: {i: 1, at: [0, 0], n: '입사각', min: 0, max: 85, step: .5, c: IN, fmt: deg, tag: () => ''},
      d: {i: 1, at: [0, 1], n: '빛이 가는 곳', opts: ['물 밖', '물속'], c: IDX},
      r: {
        at: [1, .5], n: '굴절각', c: OUT, t: OUTT, col: s => (tir(s) ? CRIT : OUTT), f: bend, fmt: (v, s) => (tir(s) ? '없음' : deg(v)), pic: bendPic, tag: s => (abs(s.a - TC) < .3 && !s.d ? '임계각' : ''),
        e(s) { const v = n1(s) / n2(s) * S(s.a), f = `${s.d ? '1/1.33' : '1.33'} × sin ${tint(IN, deg(s.a))}`; return tir(s) ? `${f} = ${num(v, 2)}, 1보다 커요` : `sin ${tint(OUTT, deg(bend(s)))} = ${f}`; },
      },
      T: {at: [2, 0], n: '건너간 빛', u: '%', c: OUT, t: OUTT, f: s => 100 - back(s), hi: () => 112, tag: () => '', e: s => (tir(s) ? '굴절할 각이 없어요' : '굴절해서 나아가요')},
      R: {at: [2, 1], n: '되돌아온 빛', u: '%', c: BACK, f: back, hi: () => 112, tag: s => (tir(s) ? '전반사' : ''), e: s => `100 − ${tint(OUTT, num(100 - back(s)))}`},
    },
    l: [['a', 'r', '눕힐수록 더 누워요'], ['d', 'r'], ['r', 'T'], ['r', 'R']], fork: 'r',
    claim({s}) {
      if (s.d) return `공기에서 물로 갈 때는<br>${deg(s.a)}로 눕혀도 들어가요`;
      return abs(s.a - TC) < .3 ? `${deg(s.a)}가 임계각이라<br>나간 빛이 수면에 누워요` : tir(s) ? `${deg(s.a)}는 임계각보다 커서<br>모두 되돌아와요` : `${deg(s.a)}로 쏘면<br>${num(100 - back(s))} %가 물 밖으로 나가요`;
    },
    steps: [
      {
        k: '예상', h: '물속에서 손전등을 눕히면<br>빛은 언제까지 밖으로 나갈까요?', p: '잠수부가 수면에 빛을 비추고 있어요. 지금은 똑바로 위에서 20° 기울였어요.',
        s: {a: 20, d: 0}, show: [], fix: 1, ask: ['끝까지 나간다', '어느 각부터 못 나간다'],
        a: {h: '49°를 넘기면<br>빛이 하나도 못 나가요', p: ['유리처럼 맑은 수면인데도 거울처럼 모두 되돌려 보내요. 손전등을 65°로 눕힌 모습이에요.', '맞아요. 맑은 수면이 거울처럼 모두 되돌려 보내요. 손전등을 65°로 눕힌 모습이에요.'], show: ['T', 'R'], s: {a: 65}, ui: {}}, go: '왜 그럴까요?',
      },
      {k: '눕는 빛', h: '물 밖으로 나온 빛은<br>더 많이 누워요', p: '공기에서는 빛이 더 빨라서 수면 쪽으로 꺾여요. 그래서 굴절각이 입사각보다 늘 커요.', s: {a: 35, d: 0}, show: ['r'], lit: ['a', 'r'], ui: {ang: 1}},
      {k: '임계각', h: '나간 빛이 먼저<br>수면에 누워 버려요', p: '손전등을 48.8°까지만 눕혀도 굴절각은 벌써 90°예요. 이때의 입사각을 <b>임계각</b>이라고 해요.', s: {a: TC, d: 0}, show: ['r'], lit: ['a', 'r'], ui: {ang: 1}},
      {k: '전반사', h: '더 눕히면 나갈 각이<br>남아 있지 않아요', p: '굴절각은 90°보다 커질 수 없어요. 그래서 빛이 모두 반사돼요. 이것이 <b>전반사</b>예요.', s: {a: 60, d: 0}, lit: ['r', 'T', 'R'], ui: {ang: 1, tc: 1}},
      {k: '반사', h: '되돌아오는 빛은<br>처음부터 있었어요', p: '30°에서는 3 %만 반사되고, 임계각에 가까워지면 빠르게 늘어요. 45°에서는 13 %예요. 100 %가 되면 전반사예요.', s: {a: 45, d: 0}, lit: ['a', 'r', 'T', 'R'], ui: {ang: 1, ref: 1}},
      {k: '거꾸로', h: '공기에서 물로 갈 때는<br>언제나 들어가요', p: '이번에는 느려지면서 안쪽으로 꺾여요. 아무리 눕혀도 굴절각이 48.8°를 넘지 못해서 전반사가 없어요.', s: {a: 80, d: 1}, act: 'd', b: {a: 80, d: 0}, ui: {ang: 1}},
      {k: '바꿔 보기', free: 1, h: m => water.claim(m), p: '손전등을 끌어서 눕혀 보세요. 빛줄기가 굵을수록 센 빛이에요. <b>n₁ sin θ₁ = n₂ sin θ₂</b>', s: {a: 30, d: 0}, ui: {ang: 1, k: 1, tc: 1}},
      {
        k: '문제', tasks: [
          {
            h: '나간 빛이 수면을 따라가도록<br>손전등을 눕혀 보세요', p: '물에서 공기로 나갈 때 굴절각이 90°가 되는 각을 찾으면 돼요.', s: {a: 20, d: 0}, show: [], fix: ['d'], ui: {k: 1}, btn: '여기예요', ok: m => abs(m.s.a - TC) <= .8, after: {ang: 1, tc: 1}, then: m => m.to({a: TC}),
            yes: '찾았어요. 48.8°가 임계각이에요', yp: '물의 굴절률이 1.33이라서 sin θ = 1 ÷ 1.33일 때 굴절각이 90°가 돼요.',
            no: m => (tir(m.s) ? '빛이 모두 되돌아왔어요. 조금 세워 보세요.' : `빛이 수면 위로 아직 ${num(max(1, 90 - bend(m.s)))}° 떠 있어요. 더 눕혀 보세요.`),
          },
          {
            h: '공기에서 물로 쏠 때 전반사를<br>일으키려면 어떻게 할까요?', p: '공중에 뜬 드론이 물속으로 빛을 비추고 있어요.', s: {a: 60, d: 1}, show: [], fix: 1, ui: {ang: 1}, ask: ['아주 많이 눕힌다', '똑바로 아래로 쏜다', '어떤 각에서도 안 된다'], ok: 2, then: m => m.to({a: 85}),
            yes: '맞았어요. 어떤 각에서도<br>전반사는 없어요', yp: '전반사는 굴절률이 큰 쪽에서 작은 쪽으로 갈 때만 일어나요. 85°로 눕혀도 48.5°로 꺾여 들어가요.', why: ['반사되는 빛은 늘지만, 굴절각이 90°에 닿는 일은 없어요.', '똑바로 쏘면 거의 모두 물속으로 들어가요.', ''],
          },
          {
            h: '입사각이 30°일 때<br>반사되는 빛은 얼마나 될까요?', p: '물에서 공기로 나가고, 임계각 48.8°보다 작아요.', s: {a: 30, d: 0}, show: [], fix: 1, ui: {noref: 1}, ask: ['전혀 없다', '조금 있다', '모두 반사된다'], ok: 1, after: {noref: 0, ang: 1, ref: 1},
            yes: '맞았어요. 3 %쯤 되돌아와요', yp: '반사는 어떤 각에서나 일어나요. 임계각을 넘으면 굴절하는 빛이 사라져서 모두 반사될 뿐이에요.', why: ['유리창에 얼굴이 옅게 비치는 것을 떠올려 보세요.', '', '아직 임계각보다 작아서 굴절해 나가는 빛이 있어요.'],
          },
        ],
      },
    ],
    knobs(m) { const q = lake(m); return m.ui.k ? [{id: 'T', x: q.T[0], y: q.T[1], r: 46}] : []; },
    pull(m, id, x, y) { const {o} = lake(m), v = m.s.d ? o[1] - y : y - o[1]; m.set({a: clamp(round(atan2(max(0, o[0] - x), max(1, v)) / RAD * 2) / 2, 0, 85)}, 'a'); },
    tick(m, e) { m.mem.T = (m.mem.T || 0) + e; },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs} = m, q = lake(m), {o, ys, L, T, z} = q, t = m.mem.T || 0, R = back(s) / 100, dn = !s.d, far = small ? 300 : 700;
      pen.fade(g, 0, 0, w, ys, '#e3eefa', '#f3f3f6', '#fdeedd');
      const hill = (y, a, b, c) => pen.area(g, [[0, ys], ...Array.from({length: 41}, (_, i) => [w * i / 40, ys - y - a * sin(i * .33 + b) - a * .5 * sin(i * .71 + b * 2)]), [w, ys]], c);
      hill(small ? 13 : 26, small ? 6 : 13, 1, '#d5e1ec');
      hill(small ? 7 : 13, small ? 4 : 8, 3.4, '#bfd2e0');
      pen.fade(g, 0, ys, w, h - ys, '#b9ddf0', '#8fc3e0', '#6fa9cd');
      for (let i = 0; i < 7; i++) { const x = (i * 211 + 60) % w, d = (h - ys) * .9; pen.area(g, [[x, ys], [x + 26, ys], [x - 40, ys + d], [x - 96, ys + d]], 'rgba(255,255,255,.045)'); }
      veil(g, m, h);
      pen.line(g, [[A.x0, ys], [w, ys]], 'rgba(255,255,255,.95)', small ? 2.4 : 3.6);
      for (let i = 0; i < 14; i++) { const x = A.x0 + ((i * 137 + t * 7) % max(1, w - A.x0)); pen.line(g, [[x, ys + 5 + (i % 3) * 4], [x + 20 + (i % 4) * 9, ys + 5 + (i % 3) * 4]], 'rgba(255,255,255,.42)', 1.6); }
      if (!small) { pen.text(g, '공기', w - 24, ys - 20, fs, {al: 'right', c: '#5b6c7a'}); pen.text(g, '물', w - 24, ys + 25, fs, {al: 'right', c: '#17456b', halo: 0}); }
      /* 임계각 자리 */
      const Q = small ? 74 : 150;
      if ((ui.ang || ui.k) && ui.ang) pen.line(g, [[o[0], ys - (small ? 62 : 120)], [o[0], ys + (small ? 84 : 160)]], 'rgba(40,64,84,.7)', 1.8, [7, 6]);
      if (ui.tc && dn) pen.line(g, [o, ray(o, -TC, Q * 1.25, 0)], CRIT, small ? 2 : 2.6, [8, 6]);
      /* 빛줄기 */
      const e = [T[0] + (o[0] - T[0]) * 6 / max(6, L), T[1] + (o[1] - T[1]) * 6 / max(6, L)];
      beam(g, e, o, 1, z * 1.05, t, dn ? .75 : 1);
      if (!ui.noref) beam(g, o, ray(o, s.a, far, !dn), R, z * 1.05, t, dn ? .75 : 1);
      if (!tir(s)) beam(g, o, ray(o, bend(s), far, dn), 1 - R, z * 1.05, t, dn ? 1 : .75);
      pen.dot(g, ...o, small ? 4 : 6, '#fff');
      lid(g, m, w);
      if (ui.ang) {
        const r = small ? 28 : 52, W = small ? 3.5 : 5.5, up = dn ? 1 : -1, a = s.a, b = bend(s), f = -PI / 2 * up;
        if (a > 1) { arc(g, ...o, r, -f, -f + up * a * RAD, IN, W); const u = max(a, 22) / 2, k = r + (small ? 19 : 30), p = ray(o, -u, k, !dn); pen.chip(g, deg(a), p[0], p[1], fs + (small ? 0 : 1), {c: IN}); }
        if (tir(s)) {
          arc(g, ...o, r, -f, -f - up * a * RAD, BACK, W);
          const p = ray(o, max(a, 22) / 2, r + (small ? 19 : 30), !dn); pen.chip(g, deg(a), p[0], p[1], fs + (small ? 0 : 1), {c: BACK});
        } else if (b > 1) { arc(g, ...o, r, f, f + up * b * RAD, OUT, W); const p = ray(o, max(b, 22) / 2, r + (small ? 19 : 30), dn); pen.chip(g, deg(b), p[0], p[1], fs + (small ? 0 : 1), {c: OUTT}); }
      }
      if (ui.tc && dn) { const p = ray(o, -TC, Q * 1.25, 0), lo = s.a > TC; pen.chip(g, small ? '임계각' : '임계각 48.8°', p[0] + (lo ? -(small ? 12 : 20) : -(small ? 4 : 8)), p[1] + (lo ? (small ? 16 : 30) : -(small ? 8 : 12)), small ? 13 : 15, {c: CRIT, al: lo ? 'left' : 'right', W: w}); }
      if (ui.ref && R < 1) { const p = ray(o, s.a, small ? 84 : 190, !dn); pen.chip(g, `반사 ${num(R * 100)} %`, p[0] + (small ? 8 : 16), p[1] - (small ? 6 : 8), fs, {al: 'left', c: BACK, W: w}); }
      const a = atan2(o[1] - T[1], o[0] - T[0]);
      if (dn) diver(g, ...T, a, z, t); else drone(g, ...T, a, z, t);
      if (ui.k) { const x = T[0] - cos(a) * 18 * z, y = T[1] - sin(a) * 18 * z; pen.knob(g, x, y, IN, a + PI / 2, m.hot || m.hold, small ? 10 : 12); }
    },
  };

  /* ── 2. 임계각: 어디까지 나갈 수 있나. 안쪽 n1, 바깥쪽 n2 ── */
  const cut = s => { const c = M.criticalAngle(s.n1, s.n2); return isFinite(c) ? c : 90; }, none = s => s.n1 <= s.n2 + 1e-9, shut = s => M.isTIR(s.n1, s.n2, s.a);
  const out2 = s => (shut(s) ? 0 : (1 - M.reflectance(s.n1, s.n2, s.a)) * 100);
  const kind = n => (n < 1.015 ? '공기' : abs(n - 1.33) < .016 ? '물' : n > 1.485 && n < 1.905 ? '유리' : abs(n - 2.42) < .021 ? '다이아몬드' : '');
  const body = (n, dark) => { const k = clamp((n - 1) / 1.5, 0, 1), f = (a, b) => round(mix(a, b, k)); return dark ? `rgb(${f(214, 146)},${f(232, 186)},${f(244, 222)})` : `rgb(${f(240, 199)},${f(248, 224)},${f(253, 243)})`; };
  const fanGeo = m => { const {w, h, A, small} = m, W = w - A.x0, ys = small ? h * .4 : A.y0 + (h - A.y0) * .4, D = (h - ys) * .66; return {cx: A.x0 + W * .48, ys, D, x0: A.x0 + (small ? 0 : 6), W}; };
  /* 보석: 가로 1, 아래 비탈 40.8°. 빛 한 줄기가 부딪힐 때마다 나가는 빛과 남는 빛을 계산한다 */
  const AL = 40.75 * RAD, GEM = [[-.28, -.17], [.28, -.17], [.5, 0], [0, .5 * tan(AL)], [-.5, 0]];
  const traceGem = n => {
    const seg = [{p: [-.2, -.62], q: [-.2, -.17], w: 1, o: 1}];
    let p = [-.2, -.17], d = [0, 1], w = 1, skip = 0;
    for (let k = 0; k < 6 && w > .02; k++) {
      let best = null;
      GEM.forEach((a, i) => {
        if (i === skip) return;
        const b = GEM[(i + 1) % 5], ex = b[0] - a[0], ey = b[1] - a[1], q = d[0] * ey - d[1] * ex, u = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / q, v = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / q;
        if (u > 1e-6 && v > -1e-6 && v < 1.000001 && (!best || u < best.u)) best = {u, i, ex, ey};
      });
      if (!best) break;
      const l = hypot(best.ex, best.ey), tx = best.ex / l, ty = best.ey / l, nx = ty, ny = -tx, q = [p[0] + d[0] * best.u, p[1] + d[1] * best.u], c = d[0] * nx + d[1] * ny, st = d[0] * tx + d[1] * ty, inc = Math.acos(clamp(abs(c), 0, 1)) / RAD, R = M.reflectance(n, 1, inc), r = M.refractionAngle(n, 1, inc);
      seg.push({p, q, w, inc});
      if (isFinite(r) && R < .999) { const sg = Math.sign(c) || 1, sr = S(r) * Math.sign(st), cr = K(r) * sg; seg.push({p: q, q: [q[0] + (tx * sr + nx * cr) * .5, q[1] + (ty * sr + ny * cr) * .5], w: w * (1 - R), o: 1}); }
      d = [d[0] - 2 * c * nx, d[1] - 2 * c * ny]; p = q; w *= R; skip = best.i;
    }
    return seg;
  };
  const GEMS = [[1.5, '유리로 깎은 보석'], [2.42, '다이아몬드']].map(([n, t]) => ({n, t, seg: traceGem(n)}));
  const gem = (g, G, x, y, k, t, small, fs, w) => {
    const P = p => [x + p[0] * k, y + p[1] * k], v = GEM.map(P);
    pen.area(g, v, G.n > 2 ? '#d3e8f7' : '#dfeee9');
    pen.area(g, [v[4], v[2], v[3]], G.n > 2 ? '#bcdaf0' : '#cfe4dc');
    for (const u of [-.28, 0, .28]) pen.line(g, [P([u, 0]), v[3]], 'rgba(255,255,255,.75)', 1.6);
    pen.line(g, [...v, v[0]], G.n > 2 ? '#5d8fb8' : '#6d9a8a', small ? 1.8 : 2.6);
    pen.line(g, [v[4], v[2]], 'rgba(255,255,255,.8)', 1.6);
    G.seg.forEach(s => beam(g, P(s.p), P(s.q), s.w, small ? .62 : .95, t, s.o ? 1 : 1 / G.n));
    pen.chip(g, G.t, x - k * (small ? .42 : .3), y + k * (small ? .47 : .36), fs, {c: C.ink, W: w});
  };
  const critical = {
    k: '임계각', nick: '임계각과 굴절률', s: {n1: NW, n2: 1, a: 35}, b: {n1: NW, n2: 1, a: 35}, act: 'n1', cols: '1.05fr 1.25fr 1.2fr',
    n: {
      n1: {i: 1, at: [0, 0], n: '안쪽 굴절률', d: 2, min: 1, max: 2.6, step: .01, x0: 1, c: IDX, tag: s => kind(s.n1)},
      n2: {i: 1, at: [0, 1], n: '바깥쪽 굴절률', d: 2, min: 1, max: 2, step: .01, x0: 1, c: '#5b6c7a', tag: s => kind(s.n2)},
      c: {at: [1, 0], n: '임계각', c: CRIT, f: cut, fmt: (v, s) => (none(s) ? '없음' : deg(v)), hi: () => 98, tag: () => '', e: s => (none(s) ? '안쪽이 더 커야 생겨요' : `sin ${tint(CRIT, deg(cut(s)))} = ${trim(s.n2, 2)} ÷ ${tint(IDX, trim(s.n1, 2))}`)},
      a: {i: 1, at: [1, 1], n: '입사각', min: 0, max: 75, step: 1, c: IN, fmt: deg, tag: () => ''},
      T: {at: [2, .5], n: '밖으로 나간 빛', u: '%', c: OUT, t: OUTT, col: s => (shut(s) ? CRIT : OUTT), f: out2, hi: () => 112, tag: s => (shut(s) ? '전반사' : ''), e: s => (none(s) ? '언제나 나갈 수 있어요' : `${tint(IN, deg(s.a))}가 ${tint(CRIT, deg(cut(s)))}보다 ${s.a > cut(s) ? '커요' : '작아요'}`)},
    },
    l: [['n1', 'c', '클수록 좁아져요'], ['n2', 'c'], ['c', 'T'], ['a', 'T']],
    claim({s}) {
      return none(s) ? '바깥쪽 굴절률이 더 커서<br>어떤 각에서도 나가요' : shut(s) ? `입사각이 임계각 ${deg(cut(s))}보다 커서<br>모두 갇혀요` : `${deg(cut(s))}까지 나갈 수 있어서<br>${deg(s.a)}인 빛은 나가요`;
    },
    steps: [
      {
        k: '예상', h: '다이아몬드 속의 빛은<br>물속보다 더 잘 나올까요?', p: '노란 부채꼴이 물에서 공기로 나갈 수 있는 빛이에요. 물의 굴절률은 1.33, 다이아몬드는 2.42예요.', s: {n1: NW, n2: 1, a: 35}, show: [], fix: 1, ui: {fan: 1}, ask: ['더 넓게 나온다', '똑같이 나온다', '더 좁게 나온다'],
        a: {h: '24.4°보다 누운 빛은<br>모두 갇혀요', p: ['굴절률이 클수록 나올 때 더 많이 꺾여서 일찍 누워 버려요.', '굴절률이 클수록 나올 때 더 많이 꺾여서 일찍 누워 버려요.', '맞아요. 굴절률이 클수록 나올 때 더 많이 꺾여서 일찍 누워 버려요.'], s: {n1: 2.42}, show: ['c'], ui: {fan: 1}},
      },
      {k: '까닭', h: '밖에서 가장 누웠을 때<br>안에서는 5 cm만 옆으로 가요', p: '굴절률이 2인 곳에서는 옆으로 간 길이가 공기의 절반이에요. 밖에서 10 cm로 누우면 안에서는 5 cm, 그래서 30°예요.', s: {n1: 2, n2: 1, a: 30}, show: ['c'], lit: ['n1', 'n2', 'c'], ui: {len: 1}},
      {k: '보석', h: '다이아몬드는 들어온 빛을<br>위로 돌려보내요', p: '빛이 아래 비탈에 40.8°로 부딪혀요. 다이아몬드는 임계각이 24.4°라 전반사하고, 유리는 41.8°라 3분의 2가 새어 나가요.', s: {n1: 2.42, n2: 1, a: 41}, show: ['c', 'T'], lit: ['n1', 'c', 'T'], ui: {gem: 1}},
      {k: '바깥', h: '바깥이 물이면<br>나갈 수 있는 각이 넓어져요', p: '유리에서 공기로는 41.8°까지, 물로는 62.5°까지 나가요. 두 굴절률의 차이가 클수록 임계각이 작아요.', s: {n1: 1.5, n2: 1.33, a: 35}, act: 'n2', b: {n1: 1.5, n2: 1, a: 35}, show: ['c'], lit: ['n1', 'n2', 'c'], ui: {fan: 1}},
      {k: '합치기', h: '방향을 먼저 보고<br>그다음 각을 견줘요', p: '굴절률이 큰 쪽에서 작은 쪽으로 가는가. 입사각이 임계각보다 큰가. 둘 다 맞아야 전반사예요.', s: {n1: 1.5, n2: 1, a: 50}, act: 'a', b: {n1: 1.5, n2: 1, a: 35}, ui: {fan: 1, ray: 1}},
      {k: '바꿔 보기', free: 1, h: m => critical.claim(m), p: '굴절률을 바꾸거나 수면의 손잡이로 굵은 빛을 눕혀 보세요. <b>sin θc = n₂/n₁</b>', s: {n1: 1.5, n2: 1, a: 35}, ui: {fan: 1, ray: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '굴절률이 2인 물질에서 공기로<br>45°로 나가려고 해요', p: '바깥 공기의 굴절률은 1이에요. 빛은 어떻게 될까요?', s: {n1: 2, n2: 1, a: 45}, show: [], fix: 1, ui: {half: 1}, ask: ['일부가 꺾여 나간다', '모두 반사된다'], ok: 1, after: {half: 0, fan: 1, ray: 1},
            yes: '맞았어요. 전반사가 일어나요', yp: 'sin θ = 1 ÷ 2라서 임계각은 30°예요. 큰 쪽에서 작은 쪽으로 가고, 45°는 30°보다 커요.', why: ['임계각을 먼저 구해 보세요. sin 값이 1 ÷ 2인 각이에요.', ''],
          },
          {
            h: '굴절률이 서로 다른 A, B, C예요.<br>임계각이 큰 것부터 고르면?', p: '굴절률은 A 1.5, B 2.0, C 2.4예요. 모두 35°로 공기를 향해 빛을 쏘고 있어요.', s: {n1: 1.5, n2: 1, a: 35}, show: [], keep: 1, fix: 1, ui: {abc: 1}, ask: ['A, B, C', 'B, C, A', 'C, B, A', '모두 같다'], ok: 0, after: {abc: 2},
            yes: '맞았어요. A, B, C 차례예요', yp: '41.8°, 30°, 24.6°예요. 35°로 쏘면 A에서만 빛이 나가요. 임계각이 <b>작을수록</b> 전반사가 쉽게 일어나요.', why: ['', '굴절률이 커질수록 임계각이 한 방향으로만 변해요.', '거꾸로예요. sin θ = 1 ÷ 굴절률이라서 굴절률이 클수록 임계각은 작아요.', '물과 다이아몬드의 부채꼴이 달랐던 것을 떠올려 보세요.'],
          },
          {
            h: '굴절률이 √2인 반원 유리예요.<br>전반사하는 빛은 어느 것일까요?', p: '√2는 약 1.41이에요. 빛은 둥근 면에 수직으로 들어가서 꺾이지 않고 가운데로 모여요.', s: {n1: 1.41, n2: 1, a: 35}, show: [], keep: 1, fix: 1, ui: {disc: 1}, ask: ['30°', '40°', '45°', '50°'], ok: 3, after: {disc: 2}, then: m => m.to({a: 50}),
            yes: '맞았어요. 50°예요', yp: 'sin θ = 1 ÷ √2라서 임계각은 45°예요. 45°인 빛은 굴절각이 90°라 면을 따라 눕고, 50°만 모두 반사돼요.', why: ['굴절각이 45°라서 밖으로 나가요. 임계각부터 구해 보세요.', '아직 임계각보다 작아요. sin 값이 1 ÷ √2인 각은 몇 도일까요?', '꼭 임계각이에요. 굴절각이 90°라 면을 따라 나가고, 이보다 커야 전반사예요.', ''],
          },
          {
            h: '35°로 온 빛이 밖으로<br>못 나가게 가둬 보세요', p: '바깥은 공기예요. 안쪽 물질의 굴절률을 바꿔 보세요.', s: {n1: 1.33, n2: 1, a: 35}, show: [], fix: ['n2', 'a'], ui: {half: 1}, btn: '이만하면 갇혀요', ok: m => shut(m.s), after: {half: 0, fan: 1, ray: 1},
            yes: m => `가뒀어요. 굴절률 ${num(m.s.n1, 2)}이면<br>임계각이 ${deg(cut(m.s))}예요`, yp: '임계각이 35°보다 작아지는 1.75부터 전반사해요.', no: m => `임계각이 ${deg(cut(m.s))}라서 35°인 빛은 아직 나가요. 임계각을 더 작게 만들어 보세요.`,
          },
        ],
      },
    ],
    knobs(m) { const q = fanGeo(m); return m.ui.k ? [{id: 'a', x: q.cx + q.D * tan(m.s.a * RAD), y: q.ys, r: 40}] : []; },
    pull(m, id, x) { const q = fanGeo(m); m.set({a: clamp(round(atan2(max(0, x - q.cx), q.D) / RAD), 0, m.small ? 60 : 70)}, 'a'); },
    tick(m, e) { m.mem.T = (m.mem.T || 0) + e; },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs} = m, t = m.mem.T || 0, z = small ? .6 : 1, W = w - A.x0;
      if (ui.gem) {
        pen.fade(g, 0, 0, w, h, '#eef5fb', '#f7f3f8');
        const k = small ? min(W * .4, h * .84) : min(W * .43, (h - A.y0) * .72), y = small ? h * .5 : A.y0 + (h - A.y0) * .5;
        GEMS.forEach((G, i) => gem(g, G, A.x0 + W * (i ? .75 : .26), y, k, t, small, fs, w));
        return;
      }
      if (ui.abc) {
        pen.fade(g, 0, 0, w, h, '#f1f7fc', '#fbfdfe');
        const bw = W / 3 - (small ? 8 : 22), ys = small ? h * .46 : A.y0 + (h - A.y0) * .46, H = (h - ys) - (small ? 10 : 26);
        [1.5, 2, 2.4].forEach((n, i) => {
          const x = A.x0 + W * i / 3 + (small ? 4 : 4), o = [x + bw * .52, ys], R = M.reflectance(n, 1, 35), r = M.refractionAngle(n, 1, 35), L = H * .92;
          pen.box(g, x, ys, bw, H, [0, 0, 10, 10], body(n)); pen.line(g, [[x, ys], [x + bw, ys]], '#6d9cc4', small ? 2 : 3);
          pen.line(g, [[o[0], ys - (small ? 40 : 90)], [o[0], ys + (small ? 60 : 130)]], 'rgba(60,84,104,.5)', 1.6, [6, 5]);
          g.save(); g.beginPath(); g.rect(x, 0, bw, ys + H); g.clip();
          beam(g, ray(o, -35, L * 1.3, 0), o, 1, z * .9, t, 1 / n);
          if (ui.abc > 1) { beam(g, o, ray(o, 35, L * 1.3, 0), R, z * .9, t, 1 / n); if (isFinite(r)) beam(g, o, ray(o, r, L, 1), 1 - R, z * .9, t); }
          g.restore();
          pen.text(g, ['A', 'B', 'C'][i], x + (small ? 14 : 24), ys + H - (small ? 14 : 24), small ? 18 : 26, {w: 600, halo: 0, c: '#2f5d85'});
          pen.chip(g, `${num(n, 1)}`, x + bw - 6, ys + H - (small ? 14 : 24), fs, {al: 'right', c: IDX});
          if (ui.abc > 1) pen.chip(g, `임계각 ${deg(M.criticalAngle(n, 1))}`.replace(small ? '임계각 ' : '\0', ''), x + bw / 2, ys - (small ? 62 : 126), fs, {c: CRIT}); else pen.text(g, '?', o[0] + bw * .16, ys - (small ? 30 : 60), small ? 28 : 48, {c: '#7f97aa', w: 600, halo: 0});
        });
        return;
      }
      if (ui.disc || ui.len) {
        const y0 = small ? 8 : A.y0, ys = y0 + (h - y0) * (ui.len ? .49 : .42), R = min(h - ys - (ui.len ? (small ? 8 : 26) : small ? 34 : 56), W * .42), o = [A.x0 + W * .48, ys];
        pen.fade(g, 0, 0, w, h, '#f1f7fc', '#fbfdfe');
        g.beginPath(); g.arc(...o, R, 0, PI); g.closePath(); g.fillStyle = body(ui.len ? 2 : 1.41); g.fill(); g.strokeStyle = '#6d9cc4'; g.lineWidth = small ? 2 : 3; g.stroke();
        if (ui.len) {
          g.beginPath(); g.arc(...o, R, PI, 2 * PI); g.strokeStyle = '#b7c5d0'; g.lineWidth = 1.8; g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]);
          const c = cut(s), p = ray(o, -c, R, 0), hx = R * S(c);
          pen.line(g, [[o[0], ys - R * .8], [o[0], ys + R]], 'rgba(60,84,104,.6)', 1.8, [7, 6]);
          beam(g, p, o, 1, z, t, .5); beam(g, o, [o[0] + R, ys - 1], .5, z, t);
          pen.line(g, [[p[0], p[1]], [o[0], p[1]]], IDX, small ? 4 : 6); pen.chip(g, `${num(10 * S(c), 0)} cm`, o[0] - hx / 2, p[1] + (small ? -14 : -20), fs + (small ? 0 : 2), {c: IDX});
          pen.span(g, o[0], ys - (small ? 13 : 24), o[0] + R, ys - (small ? 13 : 24), OUT, small ? 3 : 4.5, small ? 5 : 7); pen.chip(g, '10 cm', o[0] + R / 2, ys - (small ? 32 : 52), fs + (small ? 0 : 2), {c: OUTT});
          arc(g, ...o, R * .3, PI / 2, PI / 2 + c * RAD, CRIT, small ? 4 : 6);
          const q = ray(o, -c / 2, R * .3 + (small ? 17 : 26), 0); pen.chip(g, deg(c), q[0] - (small ? 0 : 0), q[1], fs + (small ? 0 : 1), {c: CRIT});
          if (!small) { pen.text(g, '공기 1', o[0] - R * .55, ys - 24, fs, {c: C.soft}); pen.text(g, '굴절률 2', o[0] + R * .5, ys + R * .42, fs, {c: '#2f5d85', halo: 0}); }
          return;
        }
        pen.line(g, [[o[0], ys - (small ? 50 : 100)], [o[0], ys + R]], 'rgba(60,84,104,.5)', 1.8, [7, 6]);
        [30, 40, 45, 50].forEach(a => {
          const E = small ? 18 : 34, p = ray(o, -a, R + E, 0), r = M.refractionAngle(Math.SQRT2, 1, a - 1e-9), hot = ui.disc > 1 && a === 50;
          pen.line(g, [p, o], `rgba(${AMB},.95)`, small ? 2.6 : 4.4);
          if (ui.disc > 1) {
            if (hot) { beam(g, p, o, 1, z, t, .7); beam(g, o, ray(o, a, R + E, 0), 1, z, t, .7); } else pen.line(g, [o, ray(o, min(r, 89.6), small ? 104 : 200, 1)], `rgba(${AMB},.95)`, small ? 2.6 : 4.4);
          }
          const q = ray(o, -a, R + E + (small ? 8 : 16), 0), k = small ? {30: [7, 8], 40: [-5, 11], 45: [-13, 1], 50: [-6, -10]}[a] : {30: [2, 8], 40: [-4, 4], 45: [-8, 2], 50: [-10, -8]}[a];
          pen.text(g, `${a}°`, q[0] + k[0], q[1] + k[1], small ? 13 : 16, {c: hot ? CRIT : IN, w: 600});
        });
        pen.dot(g, ...o, small ? 4 : 6, '#fff');
        return;
      }
      /* 등 하나에서 사방으로 퍼지는 빛 */
      const q = fanGeo(m), {cx, ys, D, x0} = q, L = [cx, ys + D], c = cut(s), far = 900;
      pen.fade(g, 0, 0, w, ys, '#f4f8fc', '#fdfdfd');
      if (s.n2 > 1.015) { g.globalAlpha = clamp((s.n2 - 1) * 3, 0, 1); pen.fade(g, 0, 0, w, ys, body(s.n2), body(s.n2)); g.globalAlpha = 1; }
      pen.fade(g, 0, ys, w, h - ys, body(s.n1), body(s.n1, 1));
      veil(g, m, h);
      g.save(); g.beginPath(); g.rect(x0, 0, w - x0, h); g.clip();
      pen.line(g, [[x0, ys], [w, ys]], '#6d9cc4', small ? 2 : 3);
      const hit = a => [cx + D * tan(a * RAD), ys];
      if (ui.fan) {
        const e = min(c, 88), v = [L, hit(-e), hit(e)];
        pen.area(g, v, `rgba(255,226,140,${ui.ray ? .45 : .62})`);
        for (let a = small ? -72 : -76; a <= 76; a += small ? 12 : 8) {
          const o = hit(a), b = abs(a), R = M.reflectance(s.n1, s.n2, b), r = M.refractionAngle(s.n1, s.n2, b), sg = a < 0 ? -1 : 1, al = ui.ray ? .4 : 1, lk = b > c;
          pen.line(g, [L, o], lk ? `rgba(110,88,170,${.55 * al})` : `rgba(${AMB},${.85 * al})`, small ? 1.6 : 2.4);
          if (lk) pen.line(g, [o, ray(o, a, far, 0)], `rgba(110,88,170,${.55 * al})`, small ? 1.6 : 2.4);
          else pen.line(g, [o, ray(o, sg * r, far, 1)], `rgba(${AMB},${(.25 + .6 * (1 - R)) * al})`, small ? 1.6 : 2.4);
        }
        if (!none(s)) {
          for (const a of [-c, c]) pen.line(g, [L, hit(a)], CRIT, small ? 2 : 3, [8, 6]);
          arc(g, ...L, D * .42, -PI / 2, -PI / 2 + c * RAD, CRIT, small ? 4 : 6); arc(g, ...L, D * .42, -PI / 2 - c * RAD, -PI / 2, 'rgba(160,58,148,.35)', small ? 3 : 4);
          if (!ui.ray || !small) pen.chip(g, deg(c), cx - (ui.ray ? D * .3 : 0), L[1] - D * .42 - (small ? 13 : 22) + (ui.ray ? D * .12 : 0), fs + (small ? 0 : 1), {c: CRIT});
        }
        pen.line(g, [[cx, ys + 3], [cx, L[1] - D * .2]], 'rgba(60,84,104,.35)', 1.6, [5, 5]);
      }
      if (ui.ray || ui.half) {
        const o = hit(s.a), R = M.reflectance(s.n1, s.n2, s.a), r = M.refractionAngle(s.n1, s.n2, s.a), u = small ? 26 : 46;
        pen.line(g, [[o[0], ys - (small ? 56 : 110)], [o[0], ys + (small ? 60 : 120)]], 'rgba(40,64,84,.75)', 1.8, [7, 6]);
        beam(g, L, o, 1, z, t, 1 / s.n1);
        if (ui.ray) { beam(g, o, ray(o, s.a, far, 0), R, z, t, 1 / s.n1); if (!shut(s)) beam(g, o, ray(o, min(89.7, r), far, 1), 1 - R, z, t, 1 / s.n2); }
        else pen.text(g, '?', o[0] + (small ? 40 : 84), ys - (small ? 34 : 64), small ? 34 : 64, {c: '#7f97aa', w: 600, halo: 0});
        if (s.a > 1) { arc(g, ...o, u, PI / 2, PI / 2 + s.a * RAD, IN, small ? 4 : 6); const p = ray(o, -max(s.a, 26) / 2, u + (small ? 18 : 28), 0); pen.chip(g, deg(s.a), p[0], p[1], fs + (small ? 0 : 1), {c: IN}); }
      }
      const lamp = (x, y) => { pen.dot(g, x, y, (small ? 15 : 26) * (1 + .06 * sin(t * 5)), 'rgba(255,214,110,.5)'); pen.dot(g, x, y, small ? 8 : 13, '#fff'); pen.dot(g, x, y, small ? 6 : 10, '#ffc53d'); };
      lamp(...L);
      if (!small || ui.fan) {
        const a = kind(s.n2), b = kind(s.n1);
        pen.text(g, `${a} ${num(s.n2, 2)}`.trim(), w - (small ? 8 : 24), small ? ys - 12 : ys - 20, fs, {al: 'right', c: C.soft, halo: 4});
        pen.text(g, `${b} ${num(s.n1, 2)}`.trim(), w - (small ? 8 : 24), ys + (small ? 15 : 25), fs, {al: 'right', c: '#2b557b', halo: 4, hc: 'rgba(255,255,255,.55)'});
      }
      g.restore();
      lid(g, m, w);
      if (ui.k) { const o = hit(s.a); pen.knob(g, o[0], o[1], IN, 'x', m.hot || m.hold, small ? 11 : 13); }
    },
  };

  /* ── 3. 광섬유: 코어 굴절률 1.50. 그림의 길이는 코어 지름의 16배 ── */
  const NC = 1.5, LONG = 16, fib = s => M.fiber(s.i, NC, s.nd), wall = s => fib(s).boundary, lim = s => (s.nd < NC ? fib(s).thetaC : 90), kept = s => fib(s).tir, hits = s => LONG * tan(fib(s).r * RAD);
  const last = s => (kept(s) ? 100 : 100 * M.reflectance(NC, s.nd, wall(s)) ** hits(s));
  /* 완만하게 휜 유리 실: 빛을 조금씩 나아가게 해서 벽에 닿을 때마다 그 자리의 벽으로 반사시킨다 */
  const strand = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 62 : 118), x1 = w - (small ? 18 : 44), len = x1 - x0, a = len / LONG / 2, H = small ? h * .17 : min((h - A.y0) * .24, len * .12), y0 = h - (small ? 40 : 78);
    const T = x => clamp((x - x0) / len, 0, 1), Y = x => y0 - H * (T(x) - sin(2 * PI * T(x)) / (2 * PI)), sl = x => -H / len * (1 - cos(2 * PI * T(x)));
    return {x0, x1, len, a, Y, sl, at: (x, u) => { const f = Math.atan(sl(x)); return [x - sin(f) * u, Y(x) + cos(f) * u]; }};
  };
  const run = (q, s) => {
    const f = fib(s), d0 = f.r * RAD, seg = [], leak = [];
    let x = q.x0, y = q.Y(q.x0), d = [cos(d0), sin(d0)], p = [x, y], w = 1, n = 0;
    const st = max(.6, q.a / 14), u = (X, V) => (V - q.Y(X)) / sqrt(1 + q.sl(X) ** 2);
    for (let k = 0; k < 6000 && x < q.x1 && w > .01; k++) {
      const X = x + d[0] * st, V = y + d[1] * st, D = u(X, V);
      if (abs(D) >= q.a && abs(D) > abs(u(x, y))) {
        const e = Math.atan(q.sl(X)), side = Math.sign(D), nx = -sin(e) * side, ny = cos(e) * side, c = d[0] * nx + d[1] * ny, inc = Math.acos(clamp(c, 0, 1)) / RAD;
        /* 새는지는 곧은 곳의 각으로 정한다: 아래 노선의 값과 같게 */
        const R = f.tir ? 1 : min(M.reflectance(NC, s.nd, f.boundary), 1), o = [X, V];
        seg.push([p, o, w]);
        if (R < 1) { const r = M.refractionAngle(NC, s.nd, f.boundary), tx = cos(e), ty = sin(e), sr = isFinite(r) ? S(r) : 1, cr = isFinite(r) ? K(r) : 0; leak.push([o, [tx * sr + nx * cr, ty * sr + ny * cr], w * (1 - R)]); }
        d = [d[0] - 2 * c * nx, d[1] - 2 * c * ny]; p = o; w *= R; n++;
        if (inc > 89.9) break;
      } else { x = X; y = V; continue; }
      x += d[0] * st; y += d[1] * st;
    }
    if (w > .01) seg.push([p, [min(x, q.x1), y], w]);
    return {seg, leak, w, n, end: [q.x1, clamp(y, q.Y(q.x1) - q.a, q.Y(q.x1) + q.a)], d};
  };
  const tube = (g, q, o, c) => { const p = [], b = []; for (let i = 0; i <= 60; i++) { const x = mix(q.x0, q.x1, i / 60); p.push(q.at(x, -o)); b.unshift(q.at(x, o)); } pen.area(g, [...p, ...b], c); return [p, b]; };
  const sig = t => .5 + .28 * sin(t * 3.1) + .2 * sin(t * 7.3 + 1);
  const plot = (g, x, y, w, h, name, f, c, small, fs) => {
    pen.box(g, x, y, w, h, 9, '#fff');
    pen.text(g, name, x + w / 2, y + (small ? 12 : 18), small ? 13 : 15, {halo: 0, c: C.soft});
    const a = small ? 6 : 14, b = y + h - (small ? 8 : 14), H = h - (small ? 32 : 50);
    pen.line(g, [[x + a, b], [x + w - a, b]], C.line, 1.4);
    pen.line(g, Array.from({length: 71}, (_, i) => [x + a + (w - a * 2) * i / 70, b - H * clamp(f(i / 70), 0, 1.1)]), c, small ? 2.2 : 3.2);
  };
  /* 전기 신호 → 빛 → 전기 신호. 아래 줄은 구리선 */
  const link = (g, w, h, m, t) => {
    const {A, small, ui, fs} = m, W = w - A.x0, two = ui.link > 1, x0 = A.x0 + (small ? 8 : 6), PW = small ? min(112, W * .29) : min(two ? 200 : 214, W * .27), PH = small ? 62 : two ? 112 : 136, top = small ? 6 : A.y0 + 4, H = h - top - (small ? 6 : 14), DLY = 1.1, span = 2.6;
    const rows = two ? [top + H * .27, top + H * .75] : [top + H * .36], yl = two ? top + H * .5 : rows[0], xa = x0 + PW + (small ? 18 : 40), xb = w - PW - (small ? 26 : 66), sent = u => sig(t - (1 - u) * span);
    pen.fade(g, 0, 0, w, h, '#eaf3fb', '#f8fbfd');
    plot(g, x0, yl - PH / 2, PW, PH, '보낸 신호', sent, C.green, small, fs);
    /* 마이크와 스피커 */
    if (!two) for (const [x, on, name, mic] of [[x0 + PW / 2, sig(t), '마이크', 1], [w - PW / 2 - (small ? 6 : 20), sig(t - DLY), '스피커', 0]]) {
      const k = small ? .62 : 1.15, y = yl + PH / 2 + (small ? 44 : 84);
      pen.line(g, [[x, yl + PH / 2], [x, y - 30 * k]], '#7b8a96', small ? 2 : 3);
      if (mic) { pen.box(g, x - 13 * k, y - 32 * k, 26 * k, 44 * k, 13 * k, '#46525d'); for (const v of [-20, -11, -2]) pen.line(g, [[x - 7 * k, y + v * k], [x + 7 * k, y + v * k]], '#9fb0bc', 2 * k); g.beginPath(); g.arc(x, y - 2 * k, 20 * k, 0, PI); g.strokeStyle = '#46525d'; g.lineWidth = 3.4 * k; g.stroke(); pen.line(g, [[x, y + 18 * k], [x, y + 27 * k]], '#46525d', 3.4 * k); } else { pen.box(g, x - 24 * k, y - 30 * k, 48 * k, 56 * k, 7 * k, '#46525d'); pen.dot(g, x, y - 17 * k, 6 * k, '#8b9aa6'); pen.dot(g, x, y + 5 * k, 15 * k, '#8b9aa6'); pen.dot(g, x, y + 5 * k, (6 + on * 5) * k, '#2f3b46'); }
      for (let i = 0; i < 3; i++) { const v = (t * .9 + i / 3) % 1, q = mic ? 1 - v : v; g.beginPath(); g.arc(x + (mic ? -20 : 26) * k, y - 4 * k, (8 + q * 34) * k, mic ? PI * .72 : -PI * .28, mic ? PI * 1.28 : PI * .28); g.strokeStyle = `rgba(31,127,76,${.85 * (1 - q) * (.3 + on)})`; g.lineWidth = 3 * k; g.stroke(); }
      pen.text(g, name, x, y + (small ? 27 : 46), small ? 13 : 15, {c: C.soft});
    }
    rows.forEach((y, i) => {
      const cu = i === 1, sg = u => sig(t - u * DLY), X = u => mix(xa, xb, u), wave = u => y + (small ? 7 : 16) * sin(u * PI * 3) * (two ? .8 : 1.7);
      pen.line(g, [[x0 + PW, yl], [xa - (small ? 8 : 18), yl], [xa - (small ? 8 : 18), y], [xa, y]], '#7b8a96', small ? 2 : 3);
      const p = Array.from({length: 61}, (_, k) => [X(k / 60), wave(k / 60)]);
      if (cu) {
        pen.line(g, p, '#a65a26', small ? 7 : 12); pen.line(g, p, '#d98a4c', small ? 3 : 5);
        for (let k = 0; k < 3; k++) { const x = X(.24 + k * .25), v = wave(.24 + k * .25) - (small ? 16 : 34), f = (t * 1.7 + k * .37) % 1 < .5, r = small ? 5 : 10; if (f) pen.line(g, [[x + r * .5, v - r * 1.5], [x - r * .4, v - r * .1], [x + r * .4, v + r * .1], [x - r * .4, v + r * 1.5]], '#c23a2b', small ? 2 : 3.4); }
      } else {
        pen.line(g, p, '#8fb9dc', small ? 10 : 18); pen.line(g, p, '#e9f5fd', small ? 7 : 12);
        for (let k = 0; k < 60; k++) pen.line(g, [p[k], p[k + 1]], `rgba(${AMB},${clamp((sg(k / 60) - .1) * 1.25, 0, 1)})`, small ? 4 : 7);
      }
      const dev = (x, on, c, name, dir) => {
        const r = small ? 11 : 21;
        if (!cu) { pen.dot(g, x, y, r * 1.7, `rgba(${AMB},${.34 * on})`); }
        pen.box(g, x - r, y - r, r * 2, r * 2, r * .35, cu ? '#7b8a96' : '#46525d');
        if (!cu) { pen.area(g, [[x - r * .45 * dir, y - r * .5], [x - r * .45 * dir, y + r * .5], [x + r * .4 * dir, y]].map(p => p), c); pen.line(g, [[x + r * .45 * dir, y - r * .5], [x + r * .45 * dir, y + r * .5]], c, small ? 2 : 3.4); }
        if (name) pen.chip(g, name, x, y + (small ? -44 : 44), small ? 13 : 15, {W: w});
      };
      dev(xa, sg(0), '#ffc53d', cu ? '' : small ? (two ? '' : '레이저') : two ? '레이저' : '발광 다이오드 · 레이저', 1);
      dev(xb, sg(1), '#8fd0ea', '', 1);
      if (!small || !two) pen.chip(g, cu ? '구리선' : '광섬유', X(.5), y + (small ? 27 : cu ? 40 : -44), small ? 13 : 15, {c: cu ? '#8a4517' : IN});
      const no = u => (cu ? .42 * sent(u - DLY / span) + .16 + .16 * sin(u * 71 + t * 9) * sin(u * 23 - t * 4) + .1 * sin(u * 129 + t * 17) : sent(u - DLY / span));
      const px = w - PW - (small ? 6 : 20);
      pen.line(g, [[xb, y], [px, y]], '#7b8a96', small ? 2 : 3);
      dev(xb, sg(1), '#8fd0ea', '', 1);
      if (!cu && (!small || !two)) pen.chip(g, ui.ask ? '?' : '광 다이오드', xb, y + (small ? -44 : 44), small ? 13 : 15, {W: w, c: ui.ask ? C.red : C.ink});
      plot(g, px, y - PH / 2, PW, PH, cu ? '약해지고 섞인 신호' .slice(small ? 7 : 0) : '받은 신호', no, cu ? C.red : C.green, small, fs);
    });
  };
  const fiber = {
    k: '광섬유', nick: '광섬유', s: {i: 30, nd: 1.2}, b: {i: 30, nd: 1.2}, act: 'i', cols: '1.05fr 1.25fr 1.2fr',
    n: {
      i: {i: 1, at: [0, 0], n: '끝면에 넣는 각', min: 0, max: 80, step: 1, c: IN, fmt: deg, tag: () => ''},
      nd: {i: 1, at: [0, 1], n: '클래딩의 굴절률', d: 2, min: 1, max: 1.6, step: .01, x0: 1, c: IDX, tag: () => ''},
      b: {at: [1, 0], n: '벽에 부딪히는 각', c: BACK, f: wall, fmt: deg, hi: () => 98, lo: () => 0, tag: () => '', e: s => `90° − ${tint(IN, deg(fib(s).r))}`},
      c: {at: [1, 1], n: '임계각', c: CRIT, f: lim, fmt: (v, s) => (s.nd < NC ? deg(v) : '없음'), hi: () => 98, tag: () => '', e: s => (s.nd < NC ? `sin ${tint(CRIT, deg(lim(s)))} = ${tint(IDX, trim(s.nd, 2))} ÷ 1.5` : '코어가 더 커야 생겨요')},
      L: {at: [2, .5], n: '끝까지 간 빛', u: '%', c: OUT, t: OUTT, col: s => (last(s) > 50 ? OUTT : C.red), f: last, hi: () => 112, tag: s => (kept(s) ? '전반사' : '새어 나감'), e: s => (hits(s) < 1 ? '거의 곧게 나아가요' : `벽에 ${num(hits(s))}번쯤 부딪힌 뒤`)},
    },
    l: [['i', 'b', '곧게 넣을수록 커져요'], ['nd', 'c', '작을수록 작아져요'], ['b', 'L'], ['c', 'L']],
    claim({s}) {
      return s.nd >= NC ? '클래딩이 코어보다 크면<br>가둘 수 없어요' : kept(s) ? `벽에 ${deg(wall(s))}로 부딪혀서<br>끝까지 갇혀 가요` : `벽에 ${deg(wall(s))}로 부딪혀서<br>${deg(lim(s))}보다 작아 새어 나가요`;
    },
    steps: [
      {
        k: '예상', h: '가늘고 휜 유리 실에 빛을 넣으면<br>끝까지 갈까요?', p: '머리카락처럼 가는 유리 실이에요. 크게 확대해서 그렸어요.', s: {i: 30, nd: 1.2}, show: [], fix: 1, ui: {ask: 1}, ask: ['휜 곳에서 새어 나간다', '끝까지 간다'],
        a: {h: '벽에 부딪힐 때마다<br>모두 반사되며 나아가요', p: ['유리 벽이 거울 노릇을 해요. 완만하게 휘어도 전반사가 되풀이돼서 빛이 새지 않아요.', '맞아요. 유리 벽이 거울 노릇을 해요. 완만하게 휘어도 전반사가 되풀이돼요.'], show: ['L'], ui: {}},
      },
      {k: '두 겹', h: '안쪽 유리의 굴절률이<br>더 커야 해요', p: '빛이 지나는 안쪽을 <b>코어</b>, 둘러싼 쪽을 <b>클래딩</b>이라고 해요. 1.50과 1.20이면 임계각이 53.1°예요.', s: {i: 30, nd: 1.2}, act: 'nd', show: ['c'], lit: ['nd', 'c'], ui: {names: 1}},
      {k: '넣는 각', h: '끝면에 곧게 넣을수록<br>벽에는 큰 각으로 부딪혀요', p: '30°로 넣으면 유리에서 19.5°로 꺾여요. 그래서 벽에는 90°에서 뺀 70.5°로 부딪히고, 53.1°보다 커서 전반사해요.', s: {i: 30, nd: 1.2}, ui: {zoom: 1, ang: 1}},
      {k: '새는 빛', h: '많이 기울여 넣으면<br>부딪힐 때마다 새어 나가요', p: '75°로 넣으면 벽에 49.9°로 부딪혀요. 임계각보다 작아서 몇 번만 부딪혀도 빛이 거의 남지 않아요.', s: {i: 75, nd: 1.2}, ui: {zoom: 1, ang: 1}},
      {k: '신호', h: '소리를 빛으로 바꿔<br>실어 보내요', p: '발광 다이오드나 레이저가 전기 신호를 빛으로 바꾸고, 끝에서 광 다이오드가 다시 전기로 바꿔요. 모양은 그대로예요.', s: {i: 30, nd: 1.2}, lit: ['L'], ui: {link: 1}},
      {k: '구리선', h: '구리선은 멀리 갈수록 약해지고<br>잡음이 섞여요', p: '광섬유는 바깥 전파와 섞이지 않고 많은 정보를 멀리 보내요. 대신 한 번 끊어지면 다시 잇기 어려워요.', s: {i: 30, nd: 1.2}, lit: ['L'], ui: {link: 2}},
      {k: '바꿔 보기', free: 1, h: m => fiber.claim(m), p: '레이저를 끌어서 넣는 각을, 막대로 클래딩의 굴절률을 바꿔 보세요. 코어는 1.50이에요.', s: {i: 30, nd: 1.2}, ui: {k: 1, zoom: 1, ang: 1}},
      {
        k: '문제', tasks: [
          {
            h: '빛이 새고 있어요.<br>넣는 각을 바꿔 가둬 보세요', p: '클래딩의 굴절률은 1.30이에요. 끝면에 어떻게 넣어야 벽에서 전반사하기 쉬울까요?', s: {i: 70, nd: 1.3}, show: ['c'], fix: ['nd'], ui: {k: 1}, btn: '이제 안 새요', ok: m => kept(m.s), after: {zoom: 1, ang: 1},
            yes: m => (m.s.i < 2 ? '가뒀어요. 곧게 넣으면<br>벽에 거의 닿지 않아요' : `가뒀어요. 이제 벽에<br>${deg(wall(m.s))}로 부딪혀요`), yp: '끝면에 넣는 각이 <b>작을수록</b> 벽에 부딪히는 각이 커져요. 이 유리 실은 48°까지 가둘 수 있어요.', no: m => `벽에 ${deg(wall(m.s))}로 부딪혀서 임계각 ${deg(lim(m.s))}보다 작아요. 넣는 각을 바꿔 보세요.`,
          },
          {
            h: '클래딩을 코어보다 굴절률이<br>큰 유리로 바꾸면?', p: '코어는 1.50 그대로이고, 끝면에 30°로 넣어요.', s: {i: 30, nd: 1.2}, show: ['b'], fix: 1, ui: {names: 1}, ask: ['더 잘 갇힌다', '그대로 갇힌다', '빛이 새어 나간다'], ok: 2, then: m => m.to({nd: 1.6}),
            yes: '맞았어요. 전반사가 사라져요', yp: '굴절률이 작은 쪽에서 큰 쪽으로 가면 임계각이 없어요. 그래서 코어의 굴절률이 클래딩보다 커야 해요.', why: ['물속 손전등을 거꾸로 비춘 장면과 같아요. 그때 전반사가 있었나요?', '벽에 부딪히는 각은 그대로지만, 견줄 임계각이 달라져요.', ''],
          },
          {
            h: '받는 쪽에서 빛 신호를<br>전기 신호로 바꾸는 것은?', p: '물음표가 붙은 장치예요.', s: {i: 30, nd: 1.2}, show: [], keep: 1, fix: 1, ui: {link: 1, ask: 1}, ask: ['발광 다이오드', '레이저', '광 다이오드'], ok: 2, after: {ask: 0},
            yes: '맞았어요. 광 다이오드예요', yp: '보내는 쪽의 발광 다이오드와 레이저는 전기를 빛으로, 받는 쪽의 광 다이오드는 빛을 전기로 바꿔요.', why: ['전기를 받아 빛을 내는 장치예요. 방향이 반대예요.', '보내는 쪽에서 빛을 만드는 장치예요.', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const q = strand(m), r = (m.small ? 40 : 84); return [{id: 'i', x: q.x0 - K(m.s.i) * r, y: q.Y(q.x0) - S(m.s.i) * r, r: 42}]; },
    pull(m, id, x, y) { const q = strand(m); m.set({i: clamp(round(atan2(max(0, q.Y(q.x0) - y), max(1, q.x0 - x)) / RAD), 0, 80)}, 'i'); },
    tick(m, e) { m.mem.T = (m.mem.T || 0) + e; },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs} = m, t = m.mem.T || 0;
      if (ui.link) return link(g, w, h, m, t);
      const q = strand(m), {a} = q, z = small ? .56 : .9, o = [q.x0, q.Y(q.x0)], f = fib(s);
      pen.fade(g, 0, 0, w, h, '#eaf3fb', '#f8fbfd');
      const [p1, b1] = tube(g, q, a * 2.1, s.nd > NC ? '#a9cde6' : '#cfe3f1');
      tube(g, q, a, s.nd > NC ? '#cfe5f4' : '#a4cdea');
      for (const p of [p1, b1]) pen.line(g, p, '#8aa9c0', small ? 1.6 : 2.4);
      for (const u of [-a, a]) pen.line(g, Array.from({length: 61}, (_, i) => q.at(mix(q.x0, q.x1, i / 60), u)), '#5b8db5', small ? 1.4 : 2);
      pen.line(g, [[q.x0, o[1] - a * 2.1], [q.x0, o[1] + a * 2.1]], '#8aa9c0', small ? 1.6 : 2.4);
      pen.line(g, Array.from({length: 40}, (_, i) => q.at(mix(q.x0 + 6, q.x1 - 6, i / 39), -a * 1.62)), 'rgba(255,255,255,.7)', small ? 1.5 : 3);
      /* 레이저 */
      const u = [-K(s.i), -S(s.i)], r0 = small ? 30 : 60, tip = [o[0] + u[0] * r0, o[1] + u[1] * r0];
      g.save(); g.translate(...tip); g.rotate(atan2(-u[1], -u[0]));
      const L = small ? 34 : 64, d = small ? 7 : 12;
      pen.box(g, -L, -d + 3, L, d * 2, 5, 'rgba(30,40,55,.15)'); pen.box(g, -L, -d, L, d * 2, 5, '#4a5763'); pen.box(g, -d * .8, -d, d * .8, d * 2, 3, '#2f3b46'); pen.box(g, -L * .8, -d * .62, L * .5, d * .4, 2, '#74838f');
      g.restore();
      beam(g, tip, o, 1, z, t);
      if (ui.ask) pen.text(g, '?', q.at(mix(q.x0, q.x1, .5), 0)[0], q.at(mix(q.x0, q.x1, .5), 0)[1], small ? 24 : 42, {w: 600, c: '#3f6d92', halo: small ? 4 : 7});
      else {
        const R = run(q, s);
        for (const [p, v, k] of R.leak) { const l = a * 5.2; beam(g, p, [p[0] + v[0] * l, p[1] + v[1] * l], k, z * .8, t, 1 / s.nd); }
        for (const [p, v, k] of R.seg) beam(g, p, v, k, z, t, 1 / NC);
        if (R.w > .3) { const e = R.end, v = R.d, k = Math.asin(clamp(v[1] * NC, -.95, .95)), l = small ? 60 : 130; beam(g, e, [e[0] + cos(k) * l, e[1] + sin(k) * l], R.w, z, t); pen.dot(g, ...e, small ? 9 : 17, `rgba(${AMB},.4)`); }
      }
      if (ui.names) { const x = mix(q.x0, q.x1, small ? .5 : .52), c = q.at(x, a * .1), k = q.at(x, -a * 1.55); pen.chip(g, '코어 1.50', c[0] - (small ? 34 : 60), c[1] + a * 3.4, fs, {c: IN, W: w}); pen.line(g, [[c[0] - (small ? 34 : 60), c[1] + a * 2.9], [c[0] - (small ? 20 : 40), c[1] + a * .6]], IN, 2); pen.chip(g, `클래딩 ${num(s.nd, 2)}`, k[0] - (small ? 10 : 20), k[1] - a * 2.6, fs, {c: IDX, W: w}); pen.line(g, [[k[0] - (small ? 10 : 20), k[1] - a * 2], k], IDX, 2); }
      if (ui.ang && s.i > 1) {
        const r = small ? 24 : 44;
        pen.line(g, [[o[0] - (small ? 44 : 84), o[1]], [o[0] + (small ? 40 : 96), o[1]]], 'rgba(40,64,84,.65)', 1.6, [6, 5]);
        arc(g, ...o, r, PI, PI + s.i * RAD, IN, small ? 3.5 : 5.5);
        const k = max(s.i, 30) / 2; pen.chip(g, deg(s.i), o[0] - K(k) * (r + (small ? 17 : 27)), o[1] - S(k) * (r + (small ? 17 : 27)) + (small ? 12 : 26), fs, {c: IN, W: w});
      }
      /* 벽에 부딪히는 곳을 크게 */
      if (ui.zoom) {
        const R = small ? 47 : min(104, (o[1] - A.y0) * .32), x = small ? w * .43 : A.x0 + (w - A.x0) * .3, y = small ? 50 : A.y0 + R + 8, b = wall(s), no = s.nd >= NC, pw = M.reflectance(NC, s.nd, b), r = M.refractionAngle(NC, s.nd, b), v = y + R * .12;
        g.save(); g.shadowColor = 'rgba(30,60,90,.25)'; g.shadowBlur = 14; pen.dot(g, x, y, R + (small ? 3 : 5), '#fff'); g.restore();
        g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
        pen.box(g, x - R, y - R, R * 2, R * 2, 0, no ? '#a9cde6' : '#dcebf6'); pen.box(g, x - R, y - R, R * 2, v - y + R, 0, no ? '#d5e8f5' : '#a4cdea');
        pen.line(g, [[x - R, v], [x + R, v]], '#5b8db5', small ? 2 : 3);
        pen.line(g, [[x, y - R], [x, y + R]], 'rgba(40,64,84,.7)', 1.6, [6, 5]);
        const c = [x, v];
        if (!no) pen.line(g, [c, ray(c, -lim(s), R * 1.6, 1)], CRIT, small ? 2 : 2.8, [6, 5]);
        beam(g, ray(c, -b, R * 2, 1), c, 1, z, t, 1 / NC); beam(g, c, ray(c, b, R * 2, 1), kept(s) ? 1 : pw, z, t, 1 / NC);
        if (!kept(s)) beam(g, c, ray(c, isFinite(r) ? r : 89, R * 2, 0), 1 - pw, z, t, 1 / s.nd);
        arc(g, ...c, R * .36, -PI / 2 - b * RAD, -PI / 2, BACK, small ? 3.5 : 5.5);
        g.restore();
        { const k = ray(c, -max(b, 40) * .5, R * .36 + (small ? 15 : 26), 1); pen.chip(g, deg(b), k[0], k[1], fs, {c: BACK, W: w}); }
        if (!no && !small) { const k = ray(c, -lim(s), R * 1.05, 1); pen.chip(g, `임계각 ${deg(lim(s))}`, k[0] + 6, k[1] - 10, 15, {al: 'right', c: CRIT, W: w}); }
        const e = q.at(mix(q.x0, q.x1, .16), a); pen.line(g, [[x - R * .5, y + R * .95], [e[0] - 8, e[1] - a * 3.2]], 'rgba(91,141,181,.5)', 1.6, [4, 4]);
      }
      if (ui.k) pen.knob(g, o[0] + u[0] * (small ? 40 : 84), o[1] + u[1] * (small ? 40 : 84), IN, atan2(u[1], u[0]) + PI / 2, m.hot || m.hold, small ? 10 : 12);
    },
  };

  Flow.add('III1-07', {parts: [water, critical, fiber]});
})();
