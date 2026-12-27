/* P12-02 힘과 가속도: 프로펠러 수레 두 대의 달리기, 실로 이어 함께 움직이는 수레와 추. 계산은 P12-02-model.js (g = 10 m/s²)
   프로펠러 하나가 1 N, 빈 수레와 상자가 하나에 1 kg 이다. 수레는 바닥의 눈금보다 크게 그리고 앞 끝을 눈금에 맞춘다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, still} = Flow, M = window.P12_02;
  const {min, max, abs, round, PI, sin, cos, sqrt} = Math;
  const FOR = C.orange, FORT = C.orangeT, MASS = '#7b5a2e', ACC = C.plum, VEL = C.blue, STR = C.green, TIME = '#46596a', GREY = '#76838f';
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
  /* 상자 하나 = 1 kg */
  const crate = (g, x, y, w, h, pale) => {
    pen.box(g, x, y, w, h, h * .1, pale ? '#c3cad1' : '#d3a467');
    pen.box(g, x, y + h * .8, w, h * .2, h * .08, pale ? '#aab3bb' : '#b98848');
    pen.box(g, x + w * .4, y, w * .2, h, 0, pale ? '#d5dadf' : '#ecd3a8');
    g.strokeStyle = pale ? '#a5afb8' : '#a87a40'; g.lineWidth = h * .05; g.beginPath(); g.roundRect(x, y, w, h, h * .1); g.stroke();
  };

  /* ── 1. 프로펠러 수레 ── */
  const T0 = 2, LEN = 8.5;
  /* 앞 끝이 x, 바닥이 y, z 는 수레 길이. F 는 프로펠러 수, kg 은 수레까지 더한 질량 */
  const cart = (g, x, y, z, o) => at(g, x, y, z, 0, () => {
    const {F, kg, spin = 0, pale, off} = o, body = pale ? '#aab4bd' : '#3f7fd0', dark = pale ? '#87929c' : '#2f62a6';
    oval(g, -.5, .012, .54, .035, 'rgba(25,35,50,.2)');
    /* 뒤쪽 기둥과 프로펠러 */
    pen.line(g, [[-.9, -.2], [-.9, -.3 - F * .235]], pale ? '#8b96a0' : '#5a6874', .04);
    for (let i = 0; i < F; i++) {
      const Y = -.4 - i * .235;
      if (!off) for (let q = 0; q < 3; q++) { const u = ((spin * .21 + q * .37 + i * .2) % 1); pen.line(g, [[-1.06 - u * .34, Y + (q - 1) * .06], [-1.17 - u * .34, Y + (q - 1) * .06]], `rgba(90,140,180,${.55 * (1 - u)})`, .018); }
      pen.box(g, -1.0, Y - .045, .2, .09, .04, pale ? '#87929c' : '#39434d');
      if (off) pen.box(g, -1.04, Y - .105, .035, .21, .016, FOR);
      else { const r = abs(cos(spin * 5 + i)) * .1 + .012; oval(g, -1.02, Y, .045, .114, pale ? 'rgba(130,142,153,.4)' : 'rgba(224,112,28,.42)'); oval(g, -1.02, Y, .022, r, pale ? '#76838f' : FOR); }
      pen.dot(g, -1.02, Y, .024, '#39434d');
    }
    pen.box(g, -.99, -.235, .99, .09, .03, body);
    pen.box(g, -.99, -.17, .99, .03, .01, dark);
    for (let i = 0; i < kg - 1; i++) crate(g, -.6, -.235 - (i + 1) * .2, .34, .195, pale);
    for (const a of [-.2, -.78]) { pen.dot(g, a, -.085, .085, '#2a343e'); pen.dot(g, a, -.085, .045, '#cdd6dc'); const q = o.roll || 0; pen.line(g, [[a - cos(q) * .04, -.085 - sin(q) * .04], [a + cos(q) * .04, -.085 + sin(q) * .04]], '#7c8b97', .014); }
  });
  const geo = m => {
    const {w, h, A, small, ui} = m, x0 = A.x0 + (small ? 62 : 128) + (ui.rough ? (small ? 40 : 66) : 0), k = (w - x0 - (small ? 14 : 44)) / LEN, y2 = h - (small ? 34 : 74), y1 = y2 - (small ? 92 : 178);
    return {x0, k, y1, y2, z: ui.share ? (small ? 84 : 138) : small ? 48 : 88, X: d => x0 + d * k};
  };
  const hall = (g, w, h, m, G) => {
    const {A, small, ui} = m, {y1, y2, X, x0} = G, W = w - A.x0, fl = y1 - (small ? 14 : 30);
    pen.fade(g, 0, 0, w, fl, '#eaf1f7', '#f8fafc');
    /* 체육관의 창과 벽 */
    for (let i = 0; i < 5; i++) { const x = A.x0 + W * (i + .16) / 5, q = W / 5 * .7, t = small ? -4 : A.y0 + 4, b = fl - (small ? 26 : 62); pen.box(g, x, t, q, max(6, b - t), 4, '#cfe4f4'); pen.line(g, [[x + q / 2, t], [x + q / 2, b]], '#f8fafc', small ? 2 : 4); pen.line(g, [[x, (t + b) / 2], [x + q, (t + b) / 2]], '#f8fafc', small ? 2 : 4); }
    pen.box(g, 0, fl - (small ? 14 : 34), w, small ? 14 : 34, 0, '#d9e6d6');
    pen.fade(g, 0, fl, w, h - fl, '#efd9b7', '#f5e6cd');
    for (let i = 1; i < 9; i++) { const y = fl + (h - fl) * (i / 9) ** 1.4; pen.line(g, [[0, y], [w, y]], 'rgba(160,115,60,.16)', 1); }
    for (const [y, on] of ui.solo ? [[y2, 1]] : [[y1, 1], [y2, 1]]) {
      const H = small ? 9 : 17;
      pen.box(g, A.x0 - 60, y - H * .55, w + 60, H, 0, ui.rough && y === y2 ? '#b98d7c' : '#fbfcfd');
      pen.box(g, A.x0 - 60, y + H * .45, w + 60, small ? 1.6 : 3, 0, ui.rough && y === y2 ? '#94695a' : '#cdd6de');
      if (ui.rough && y === y2) for (let i = 0; i < 60; i++) pen.line(g, [[A.x0 + W * i / 60, y - H * .2], [A.x0 + W * i / 60 + 3, y + H * .2]], 'rgba(110,65,50,.4)', 1.2);
      if (on) for (let d = 0; d <= 8; d++) pen.line(g, [[X(d), y + H * .45], [X(d), y + H * .45 + (small ? 4 : 7)]], '#9a7b50', d % 2 ? 1.2 : 2);
      if (y === y2) for (let d = 0; d <= 8; d += 2) pen.text(g, d + (d === 8 ? ' m' : ''), X(d), y + (small ? 16 : 28), small ? 13 : 14, {halo: 0, c: '#7b5f3a'});
      pen.line(g, [[x0, y - H * .55], [x0, y + H * .45]], '#39434d', small ? 2 : 3);
    }
    veil(g, m, h, '250,250,248');
  };
  const a1 = s => M.acc(s.F, s.m, s.f || 0), v1 = s => (s.v0 || 0) + a1(s) * T0;
  const say = k => { const r = [[.25, '4분의 1'], [1 / 3, '3분의 1'], [.5, '절반'], [2 / 3, '3분의 2'], [.75, '4분의 3']].find(q => abs(q[0] - k) < .004); return r ? r[1] : `${trim(k, 2)}배`; };
  const push = {
    k: '수레 밀기', nick: '프로펠러 수레', s: {F: 4, m: 2}, b: {F: 2, m: 2}, act: 'F', cols: '1.1fr 1.15fr 1.15fr',
    n: {
      F: {i: 1, at: [0, 0], n: '미는 힘', u: 'N', min: 1, max: 4, step: 1, x0: 0, c: FOR, t: FORT},
      m: {i: 1, at: [0, 1], n: '수레와 짐의 질량', u: 'kg', min: 1, max: 4, step: 1, x0: 1, c: MASS},
      a: {at: [1, .5], n: '가속도', u: 'm/s²', d: 2, fmt: v => trim(v, 2), c: ACC, f: a1, hi: s => 4.4, e: s => `${tint(FORT, num(s.F) + ' N')} ÷ ${tint(MASS, num(s.m) + ' kg')}`},
      v: {at: [2, .5], n: '2초 뒤 속도', u: 'm/s', d: 2, fmt: v => trim(v, 2), c: VEL, f: v1, e: s => `${tint(ACC, trim(a1(s), 2) + ' m/s²')} × 2초`},
    },
    l: [['F', 'a', '셀수록 잘 빨라져요'], ['m', 'a', '무거울수록 덜 빨라져요'], ['a', 'v', '1초마다 이만큼씩']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '3배 무거운 수레를<br>똑같은 힘으로 밀면요?', p: '프로펠러 3개가 3 N으로 1 kg 수레를 밀면 1초마다 3 m/s씩 빨라져요. 상자를 실어 3 kg이 되면 어떨까요?',
        s: {F: 3, m: 3}, b: {F: 3, m: 1}, act: 'm', show: [], fix: 1, ui: {ask: 1}, ask: ['똑같이 3 m/s씩 빨라진다', '1 m/s씩 빨라진다', '무거워서 움직이지 않는다'],
        a: {h: '1초마다 1 m/s씩,<br>3분의 1만큼만 빨라져요', show: ['a'], ui: {mark: 1}, p: ['미는 힘은 같아요. 그런데 무거운 물체일수록 속도를 바꾸기 어려워요.', '맞아요. 질량이 3배면 같은 힘을 받아도 3분의 1만큼만 빨라져요.', '무거워도 힘을 받으면 빨라지기는 해요. 다만 1초마다 늘어나는 속도가 작아요.']},
      },
      {
        k: '힘', h: '힘이 2배면<br>가속도도 2배예요', p: '두 수레는 모두 2 kg이고 프로펠러만 2개와 4개예요. 1초마다 늘어나는 속도가 1 m/s와 2 m/s로 갈려요.',
        s: {F: 4, m: 2}, b: {F: 2, m: 2}, act: 'F', show: ['a'], lit: ['F', 'a'], fix: 1, ui: {mark: 1, arr: 1},
      },
      {
        k: '질량', h: '질량이 2배면<br>가속도는 절반이에요', p: '이번에는 프로펠러가 둘 다 4개예요. 상자를 더 실은 쪽은 같은 힘으로 더 많은 것을 움직여야 해서 천천히 빨라져요.',
        s: {F: 4, m: 4}, b: {F: 4, m: 2}, act: 'm', show: ['a'], lit: ['m', 'a'], fix: 1, ui: {mark: 1, arr: 1},
      },
      {
        k: '나눠 갖기', h: '힘을 1 kg마다<br>똑같이 나눠 가져요', p: '4 N을 2 kg이 나누면 1 kg마다 2 N, 4 kg이 나누면 1 N이에요. 1 kg이 1 N을 받으면 1 m/s²로 빨라져요. 그래서 1 kg이 받은 힘이 곧 가속도예요.',
        s: {F: 4, m: 4}, b: {F: 4, m: 2}, act: 'm', show: ['a'], fix: 1, ui: {share: 1},
      },
      {
        k: '합치기', h: '힘을 질량으로 나누면<br>가속도예요', p: '회색 수레보다 힘은 4배, 질량은 2배예요. 그래서 가속도는 4 ÷ 2 = 2배지요. 1초마다 2 m/s씩 빨라져서 2초 뒤에는 4 m/s가 돼요.',
        s: {F: 4, m: 2}, b: {F: 1, m: 1}, act: 'F', ui: {mark: 1, arr: 1, big: 1},
      },
      {
        k: '바꿔 보기', free: 1, p: '주황 화살표의 끝을 끌어 힘을 바꾸거나, 아래 막대로 짐을 더 실어 보세요. <b>가속도 = 힘 ÷ 질량</b>',
        h: ({s, b}) => (s.F === b.F && s.m === b.m ? '힘이나 질량을<br>바꿔 보세요' : abs(a1(s) - a1(b)) < 1e-9 ? '힘과 질량이 같은 배로 변해서<br>가속도는 그대로예요' : s.m === b.m ? `힘이 ${say(s.F / b.F)}면<br>가속도도 ${say(s.F / b.F)}예요` : s.F === b.F ? `질량이 ${say(s.m / b.m)}면<br>가속도는 ${say(a1(s) / a1(b))}예요` : `${num(s.F)} N ÷ ${num(s.m)} kg<br>= ${trim(a1(s), 2)} m/s²`),
        s: {F: 3, m: 2}, b: {F: 2, m: 2}, ui: {mark: 1, arr: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '바닥이 1 N으로 붙잡으면<br>가속도는 얼마일까요?', p: '프로펠러는 4 N으로 앞으로 밀고, 거친 바닥의 마찰력은 뒤로 1 N이에요. 수레와 짐은 3 kg이에요.',
            s: {F: 4, m: 3, f: 0}, b: {F: 4, m: 3}, show: [], fix: 1, ui: {rough: 1, solo: 1, park: 1, arr: 1, fr: 1}, after: {park: 0, mark: 1, net: 1}, keep: 1, then: m => { m.t = 0; m.s.f = 1; }, ask: ['1 m/s²', '1.3 m/s²', '1.7 m/s²'], ok: 0,
            yes: '맞았어요. 1 m/s²예요', yp: '앞으로 4 N, 뒤로 1 N이면 앞으로 3 N이 남아요. 이렇게 모두 더하고 남은 힘이 <b>알짜힘</b>이에요. 3\u00a0N\u00a0÷\u00a03\u00a0kg = 1 m/s²예요.',
            why: ['', '프로펠러가 미는 힘만 센 값이에요. 뒤로 붙잡는 힘도 있어요.', '두 힘을 더했어요. 서로 반대쪽인 힘은 더하면 줄어들어요.'],
          },
          {
            h: '수레가 내내 3 m/s로 달려요.<br>마찰력은 몇 N일까요?', p: '달리는 도중에 프로펠러를 2개로 줄였더니 빨라지지도 느려지지도 않아요.',
            s: {F: 2, m: 3, f: 2}, b: {F: 2, m: 3}, show: [], fix: 1, keep: 1, ui: {rough: 1, solo: 1, even: 1, arr: 1}, after: {fr: 1, bal: 1}, ask: ['0 N', '1 N', '2 N'], ok: 2,
            yes: '맞았어요. 2 N이에요', yp: '속도가 그대로면 가속도가 0이고, 알짜힘도 0이에요. 앞으로 2 N과 뒤로 2 N이 딱 비긴 거예요. 힘이 비기면 멈추는 것이 아니라 하던 대로 움직여요.',
            why: ['붙잡는 힘이 없다면 2 N이 남아서 점점 빨라져야 해요.', '1 N이 남으면 수레는 조금씩 빨라져요. 속도가 그대로라고 했어요.', ''],
          },
          {
            h: '0.5 m/s²로 빨라지게<br>짐을 실어 보세요', p: '프로펠러는 2개로 정해져 있어요. 짐을 정하고 출발시키면 2초 뒤 속도로 알 수 있어요.',
            s: {F: 2, m: 1, f: 0}, b: {F: 2, m: 1}, act: 'm', show: [], fix: ['F'], ui: {solo: 1, arr: 1, wait: 1, goal: 1}, btn: '출발', throw: () => 2.6, ok: m => m.s.m === 4, after: {mark: 1},
            yes: '맞았어요. 4 kg이에요', yp: '2 N을 1 kg마다 0.5 N씩 나눠 가지려면 4 kg이어야 해요. 질량 = 힘 ÷ 가속도 = 2 ÷ 0.5 = 4 kg이에요.',
            no: ({s}) => `2초 뒤 ${trim(v1(s), 2)} m/s니까 가속도는 ${trim(a1(s), 2)} m/s²예요. 짐을 더 실어 보세요.`,
          },
        ],
      },
    ],
    enter(m) { if (m.s.f == null || !m.ui.rough) m.s.f = 0; if (m.ui.even) m.s.f = 2; },
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 'F', x: G.x0 + (m.small ? 6 : 10) + m.s.F * (m.small ? 19 : 38), y: G.y2 - G.z * .2, r: 34}]; },
    pull(m, id, x) { const G = geo(m); m.set({F: clamp(round((x - G.x0 - (m.small ? 6 : 10)) / (m.small ? 19 : 38)), 1, 4)}, 'F'); m.t = 0; },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs} = m, G = geo(m), {X, y1, y2, z} = G, fq = small ? 19 : 38, aw = small ? 4 : 7;
      hall(g, w, h, m, G);
      let t = still && !ui.ask ? T0 : min(T0, m.t * .9 % (T0 + 2));
      if (ui.ask || ui.park || ui.share || m.hold || ui.k && m.hot === 'F') t = 0;
      if (ui.wait || (ui.goal && ui.wait == null && m.t < 0)) t = 0; else if (ui.goal) t = min(T0, m.t * .9);
      /* 단계를 옮기는 동안의 어중간한 값은 가까운 개수로 그린다 */
      const F2 = [{F: round(s.F), m: round(s.m), f: s.f}, y2, 0], L = ui.solo ? [F2] : [[b, y1, 1], F2];
      if (ui.even) {
        /* 고르게 달리는 수레 */
        const u = still ? .45 : (m.t * .16) % 1, x = X(-.4 + u * 9.6);
        cart(g, x, y2, z, {F: 2, kg: 3, spin: m.t * 3, roll: x / 12});
        for (let i = 0; i <= 8; i += 2) if (x > X(i)) pen.text(g, '3 m/s', X(i), y2 - (small ? 78 : 150), fs - 1, {c: VEL, w: 600});
        const y = y2 - z * .19;
        if (x < w - 30) pen.arrow(g, x + 6, y, x + 6 + 2 * fq, y, FOR, aw);
        pen.chip(g, '미는 힘 2 N', x - z * .3, y2 - z * .95 - (small ? 8 : 16), fs, {c: FORT, W: w});
        if (ui.fr) { pen.arrow(g, x - z * 1.08, y, x - z * 1.08 - 2 * fq, y, C.red, aw); pen.chip(g, '마찰력 2 N', x - z * 1.08 - fq, y - (small ? 17 : 30), fs, {c: C.red, W: w}); }
        else pen.chip(g, '마찰력 ?', x - z * 1.5, y - (small ? 17 : 30), fs, {c: C.red, W: w});
        return;
      }
      for (const [q, y, pale] of L) {
        const f = pale ? 0 : s.f || 0, a = M.acc(q.F, q.m, f), d = .5 * a * t * t, x = X(d), top = y - z * (.3 + max(q.F * .235, (q.m - 1) * .2)), run = t > 0 && t < T0, c = pale ? '#4f5c68' : FORT;
        /* 1초마다 지난 자리 */
        if (ui.mark) for (const i of [1, 2]) if (t >= i - 1e-3) {
          const X1 = X(.5 * a * i * i);
          pen.line(g, [[X1, y - (small ? 5 : 10)], [X1, y + (small ? 5 : 10)]], pale ? '#76838f' : VEL, small ? 2 : 3);
          if (i === 1 && (!small || X(2 * a) - z * 1.4 > max(X1, G.x0 + 12) + 22)) pen.text(g, small ? `${trim(a, 2)} m/s` : `1초 뒤 ${trim(a, 2)} m/s`, max(X1, G.x0 + (small ? 12 : 30)), y + (small ? -15 : pale ? 26 : 50), small ? 13 : 15, {c: pale ? '#4f5c68' : VEL, w: 600});
        }
        cart(g, ui.share ? x + (small ? 46 : 96) : x, y, z, {F: q.F, kg: q.m, spin: ui.park || (ui.wait === 1) ? 0 : m.t * 3, off: ui.wait === 1, pale, roll: d * 6});
        if (ui.share) {
          /* 1 kg 마다 나눠 가진 힘 */
          const X0 = X(0) + (small ? 46 : 96), n = q.F / q.m, L1 = n * (small ? 44 : 78), grow = still ? 1 : min(1, m.t / .8), rx = [-.99, ...Array(q.m - 1).fill(-.6)];
          rx.forEach((_, i) => {
            const Y = y - z * (i ? .235 + i * .2 - .1 : .19), x1 = X0 + (i ? -z * .24 : z * .02);
            pen.arrow(g, x1, Y, x1 + L1 * grow, Y, pale ? '#76838f' : FOR, small ? 3.6 : 6);
            pen.text(g, `${trim(n, 2)} N`, x1 + L1 * grow + (small ? 6 : 10), Y, small ? 13 : 16, {al: 'left', c, w: 600});
          });
          pen.chip(g, small ? `1 kg마다 ${trim(n, 2)} N` : `${num(q.F)} N을 ${num(q.m)} kg이 나눠서 1 kg마다 ${trim(n, 2)} N`, X0 + L1 + (small ? 42 : 80), y - z * (small ? .55 : .5), small ? 13 : fs, {al: 'left', c, W: w});
          continue;
        }
        if (ui.arr && !(pale && small && ui.big)) {
          const y0 = y - z * .2, x1 = x + (small ? 6 : 10), L1 = q.F * fq;
          if (t < T0 || x1 + L1 < w - 60) { pen.arrow(g, x1, y0, x1 + L1, y0, pale ? '#8b96a0' : FOR, aw); if (t < T0 * .98) pen.text(g, `${num(q.F)} N`, x1 + L1 + (small ? 5 : 9) + (ui.k && !pale ? (small ? 10 : 14) : 0), y0, fs, {al: 'left', c, w: 600}); }
          if (ui.fr) { pen.arrow(g, x - z * 1.08, y0, x - z * 1.08 - fq, y0, C.red, aw); pen.chip(g, '마찰력 1 N', x - z * 1.08 - fq * .5, y0 - (small ? 17 : 30), fs, {c: C.red, W: w}); }
          if (ui.net && t < T0) pen.chip(g, '알짜힘 3 N', x + (small ? 44 : 90), y0 - (small ? 18 : 30), fs, {c: FORT, W: w});
        }
        if (ui.k && !pale && !t) pen.knob(g, X(0) + (small ? 6 : 10) + s.F * fq, y - z * .2, FOR, 'x', m.hot === 'F' || m.hold === 'F', small ? 10 : 13);
        const lab = ui.ask ? (pale ? (small ? '1 kg, 1초마다 3 m/s씩' : '1 kg: 1초마다 3 m/s씩 빨라져요') : '3 kg: ?') : `${num(q.m)} kg`;
        const lx = ui.ask ? x + (small ? 8 : 16) : x - z * .43, ly = ui.ask ? y - z * .3 : top - (small ? 9 : 17);
        if (t < T0 * .98 || !ui.mark) pen.chip(g, lab, lx, ly, small ? 13 : fs, {al: ui.ask ? 'left' : 'center', c: pale ? '#4f5c68' : MASS, W: w});
        if (t >= T0 * .98 && (ui.mark || ui.goal)) { const v = a * T0; pen.chip(g, `2초 뒤 ${trim(v, 2)} m/s`, x - z * .4, top - (small ? 9 : 17), fs + (small || pale ? 0 : 1), {c: pale ? '#4f5c68' : VEL, W: w}); }
      }
    },
  };

  /* ── 2. 책상 위의 수레와 도르래 너머의 추 ── */
  const WGT = C.orange, WGTT = C.orangeT, SUM = MASS;
  const a2 = s => M.both(s.M, s.m), w2 = s => M.weight(s.m), t2 = s => M.tension(s.M, s.m);
  const geo2 = m => {
    const {w, h, A, small, ui} = m, ty = small ? 98 : h * .47, wy = small ? 8.5 : 17, D = h - ty - (small ? 14 : 30) - 6 * wy - (small ? 14 : 20), px = w - (small ? 62 : 176), z = small ? 54 : 104, x0 = A.x0 + (small ? 72 : 176);
    return {ty, wy, D: D * (ui.hand ? .8 : ui.ten ? .7 : 1), px, z, x0, R: small ? 10 : 19, back: ty - (small ? 47 : 92)};
  };
  /* 납작한 책상 수레. 앞 끝이 x. 빈 수레가 1 kg, 상자가 하나에 1 kg */
  const truck = (g, x, y, z, kg, roll, pale) => at(g, x, y, z, 0, () => {
    oval(g, -.5, .01, .52, .03, 'rgba(25,35,50,.2)');
    pen.box(g, -1, -.2, 1, .1, .03, pale ? '#aab4bd' : '#3f7fd0');
    pen.box(g, -1, -.13, 1, .03, .01, pale ? '#87929c' : '#2f62a6');
    pen.dot(g, .01, -.15, .025, '#39434d');
    for (let i = 0; i < kg - 1; i++) crate(g, -.86 + (i % 2) * .37, -.2 - (floorHalf(i) + 1) * .2, .35, .195, pale);
    for (const a of [-.2, -.8]) { pen.dot(g, a, -.06, .062, '#2a343e'); pen.dot(g, a, -.06, .03, '#cdd6dc'); pen.line(g, [[a - cos(roll) * .028, -.06 - sin(roll) * .028], [a + cos(roll) * .028, -.06 + sin(roll) * .028]], '#7c8b97', .01); }
  });
  const floorHalf = i => (i - i % 2) / 2;
  const bench = (g, w, h, m, G) => {
    const {A, small, ui} = m, {ty, px, R, back} = G, W = w - A.x0;
    pen.fade(g, 0, 0, w, h, '#e9f1f4', '#f9fbfb');
    /* 실험실의 벽: 선반과 유리 기구 */
    if (!ui.hand) {
      const y = small ? 30 : A.y0 + 62, q = small ? .42 : 1;
      pen.box(g, A.x0 + W * .06, y, W * .5, small ? 3 : 7, 2, '#c9b394');
      [['#9cc9df', 0], ['#f0c27a', 1], ['#a9d3a5', 2], ['#e2a9b7', 0], ['#b7b4de', 1]].forEach(([c, k], i) => {
        const x = A.x0 + W * (.11 + i * .095);
        if (k === 0) { pen.area(g, [[x - 6 * q, y - 40 * q], [x + 6 * q, y - 40 * q], [x + 6 * q, y - 26 * q], [x + 18 * q, y], [x - 18 * q, y], [x - 6 * q, y - 26 * q]], 'rgba(255,255,255,.8)'); pen.area(g, [[x - 10 * q, y - 17 * q], [x + 10 * q, y - 17 * q], [x + 18 * q, y], [x - 18 * q, y]], c); }
        if (k === 1) { pen.box(g, x - 13 * q, y - 32 * q, 26 * q, 32 * q, 3 * q, 'rgba(255,255,255,.8)'); pen.box(g, x - 13 * q, y - 19 * q, 26 * q, 19 * q, 3 * q, c); }
        if (k === 2) { pen.dot(g, x, y - 15 * q, 15 * q, c); pen.box(g, x - 4 * q, y - 42 * q, 8 * q, 16 * q, 2 * q, 'rgba(210,225,230,.95)'); }
      });
    }
    /* 책상 */
    const top = back - (small ? 9 : 18), leg = small ? 9 : 20;
    pen.area(g, [[A.x0 - 80, top], [px - (small ? 14 : 30), top], [px - 2, ty], [A.x0 - 80, ty]], '#e9d3ae');
    pen.line(g, [[A.x0 - 80, top], [px - (small ? 14 : 30), top]], '#d4b98c', small ? 1.4 : 2);
    pen.box(g, A.x0 - 80, ty, px - A.x0 + 78, small ? 9 : 17, 2, '#c79f67');
    pen.box(g, A.x0 + (small ? 14 : 70), ty + (small ? 9 : 17), leg, h, 0, '#b48a53');
    pen.box(g, px - (small ? 34 : 84), ty + (small ? 9 : 17), leg, h, 0, '#b48a53');
    pen.box(g, 0, h - (small ? 7 : 16), w, 20, 0, '#d5dde0');
    veil(g, m, h, '249,251,251');
    /* 도르래 */
    pen.line(g, [[px - 4, ty + 3], [px + R * .5, ty - R * .5]], '#6b7883', small ? 3 : 6);
  };
  const wheel = (g, G, roll) => { const {px, ty, R, z} = G, y = ty - z * .15 + R, x = px + R * .5; pen.dot(g, x, y, R, '#8d9aa5'); pen.dot(g, x, y, R * .74, '#d9e0e5'); for (let i = 0; i < 3; i++) pen.line(g, [[x - cos(roll + i * PI / 3) * R * .7, y - sin(roll + i * PI / 3) * R * .7], [x + cos(roll + i * PI / 3) * R * .7, y + sin(roll + i * PI / 3) * R * .7]], '#a9b5be', R * .14); pen.dot(g, x, y, R * .16, '#56636e'); return [x + R, y]; };
  /* 쌓은 원판 추 */
  const disks = (g, x, y, kg, wy, small) => { const W = small ? 34 : 70; pen.line(g, [[x, y], [x, y + (small ? 6 : 12)]], '#56636e', small ? 2 : 3); const Y = y + (small ? 5 : 10); for (let i = 0; i < kg; i++) { pen.box(g, x - W / 2, Y + i * wy, W, wy - (small ? 1 : 1.6), small ? 2 : 4, '#e0701c'); pen.box(g, x - W / 2, Y + i * wy + wy * .6, W, wy * .28, 1, '#b9560f'); } return Y + kg * wy; };
  /* 용수철저울을 쥔 손 */
  const grip = (g, x, y, q) => {
    pen.box(g, x, y - 7 * q, 46 * q, 14 * q, 5 * q, '#f7f9fa'); g.strokeStyle = '#8b97a2'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(x, y - 7 * q, 46 * q, 14 * q, 5 * q); g.stroke();
    pen.box(g, x + 8 * q, y - 3 * q, 20 * q, 6 * q, 2, WGT);
    pen.line(g, [[x + 46 * q, y], [x + 56 * q, y]], '#56636e', 3 * q);
    pen.line(g, [[x + 150 * q, y + 14 * q], [x + 78 * q, y + 3 * q]], '#5b8fc7', 26 * q);
    pen.line(g, [[x + 80 * q, y + 3 * q], [x + 66 * q, y + 1 * q]], '#efc4a0', 21 * q);
    for (let i = 0; i < 3; i++) pen.line(g, [[x + 57 * q, y - (6 - i * 6) * q], [x + 67 * q, y - (6 - i * 6) * q]], '#e3b48e', 6 * q);
  };
  const joined = {
    k: '실로 이은 둘', nick: '실로 이은 수레와 추', s: {m: 1, M: 4}, b: {m: 1, M: 4}, act: 'm', cols: '1.05fr .95fr 1.05fr 1.1fr',
    n: {
      m: {i: 1, at: [0, 0], n: '추의 질량', u: 'kg', min: 1, max: 6, step: 1, x0: 0, c: WGT, t: WGTT},
      M: {i: 1, at: [0, 1], n: '수레의 질량', u: 'kg', min: 1, max: 6, step: 1, x0: 0, c: VEL},
      w: {at: [1, 0], n: '추의 무게', u: 'N', c: WGT, t: WGTT, f: w2, e: s => `${tint(WGTT, num(s.m) + ' kg')} × 10 m/s²`},
      S: {at: [1, 1], n: '함께 움직이는 질량', u: 'kg', c: SUM, f: s => s.M + s.m, e: s => `${tint(VEL, num(s.M))} + ${tint(WGTT, num(s.m))}`},
      a: {at: [2, .5], n: '함께 빨라지는 가속도', u: 'm/s²', d: 1, fmt: v => trim(v), c: ACC, f: a2, e: s => `${tint(WGTT, num(w2(s)) + ' N')} ÷ ${tint(SUM, num(s.M + s.m) + ' kg')}`},
      T: {at: [3, .5], n: '실이 당기는 힘', u: 'N', d: 1, fmt: v => trim(v), c: STR, f: t2, e: s => `${tint(VEL, num(s.M) + ' kg')} × ${tint(ACC, trim(a2(s)) + ' m/s²')}`},
    },
    l: [['m', 'w'], ['m', 'S'], ['M', 'S'], ['w', 'a'], ['S', 'a'], ['a', 'T']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '10 N으로 당기기와<br>10 N 추 매달기는 같을까요?', p: '똑같은 4 kg 수레예요. 뒤쪽은 손으로 내내 10 N을 주며 당기고, 앞쪽은 무게가 10 N인 1 kg 추를 매달아 놓아요.',
        show: [], fix: 1, ui: {hand: 1, park: 1}, ask: ['둘이 똑같이 빨라진다', '손으로 당긴 수레가 더 빨리 간다', '추를 매단 수레가 더 빨리 간다'],
        a: {h: '손으로 당긴 수레가<br>더 빨리 가요', show: ['a'], ui: {hand: 1, race: 1}, p: ['둘 다 10 N이니 같을 것 같지요. 그런데 추는 자기 자신도 함께 빨라져야 해요.', '맞아요. 손이 준 10 N은 수레만 움직이면 되는데, 추는 자기 자신도 함께 빨라져야 해요.', '추도 무게는 10 N뿐이에요. 게다가 자기 자신도 함께 빨라져야 해요.']},
      },
      {
        k: '끄는 힘', h: '두 물체를 끄는 힘은<br>추의 무게 하나뿐이에요', p: '수레의 무게 40 N은 책상이 똑같은 힘으로 떠받쳐서 앞으로 가는 데 보태지지 않아요. 추에 작용하는 중력 10 N만 남아요.',
        show: ['w'], lit: ['m', 'w'], fix: 1, ui: {pull: 1, park: 1},
      },
      {
        k: '함께', h: '그 힘으로 수레와 추를<br>한꺼번에 움직여요', p: '실로 이어져 있어서 수레가 간 만큼 추도 내려와요. 속도도 가속도도 같으니 4 + 1 = 5 kg짜리 한 물체와 같아요.',
        show: ['w', 'S'], lit: ['m', 'M', 'S'], fix: 1, ui: {same: 1},
      },
      {
        k: '합치기', h: '10 N으로 5 kg을 움직이니<br>2 m/s²예요', p: '손으로 10 N을 주면 4 kg만 움직이니 10\u00a0÷\u00a04\u00a0= 2.5 m/s²예요. 추를 매달면 5 kg을 움직여야 해서 조금 느려요.',
        show: ['w', 'S', 'a'], fix: 1, ui: {hand: 1, race: 1, val: 1},
      },
      {
        k: '실의 힘', h: '실이 당기는 힘은<br>추의 무게보다 작아요', p: '4 kg 수레를 2 m/s²로 끄는 데는 8 N이면 돼요. 추에는 아래로 10 N, 위로 8 N이 작용해서 남은 2 N이 1 kg 추를 2 m/s²로 끌어 내려요.',
        lit: ['M', 'a', 'T'], fix: 1, ui: {ten: 1, slow: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(w2(s))} N으로 ${num(s.M + s.m)} kg을 움직여<br>${trim(a2(s))} m/s²로 빨라져요`, p: '추와 수레에 1 kg씩 더 얹어 보세요. 추를 아무리 무겁게 해도 10 m/s²는 넘지 못해요. <b>가속도 = 추의 무게 ÷ (수레 + 추의 질량)</b>',
        s: {m: 2, M: 4}, b: {m: 1, M: 4}, ui: {ten: 1, val: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '3 kg 수레에 2 kg 추를 매달면<br>가속도는 얼마일까요?', p: '책상과 수레 사이의 마찰, 도르래의 무게는 없다고 봐요.',
            s: {m: 2, M: 3}, b: {m: 2, M: 3}, show: [], fix: 1, ui: {park: 1}, after: {park: 0, val: 1}, then: m => { m.t = 0; }, ask: ['4 m/s²', '6.7 m/s²', '10 m/s²'], ok: 0,
            yes: '맞았어요. 4 m/s²예요', yp: '추의 무게 20 N이 수레와 추를 더한 5 kg을 함께 움직여요. 20 ÷ 5 = 4 m/s²예요.',
            why: ['', '20 N으로 수레 3 kg만 움직인다고 센 값이에요. 추도 함께 빨라져야 해요.', '추가 혼자 떨어질 때의 가속도예요. 지금은 수레를 끌면서 내려와요.'],
          },
          {
            h: '달리던 중에 실이 끊어지면<br>수레는 어떻게 될까요?', p: '책상과 수레 사이의 마찰은 없다고 봐요.',
            s: {m: 2, M: 3}, b: {m: 2, M: 3}, show: [], lit: [], keep: 1, fix: 1, ui: {cut: 1}, after: {cut: 2}, then: m => { m.t = 0; }, ask: ['그 자리에서 멈춘다', '점점 느려지다가 멈춘다', '끊어질 때의 속도로 계속 간다'], ok: 2,
            yes: '맞았어요. 끊어질 때의<br>속도로 계속 가요', yp: '실이 끊어지면 앞으로 끄는 힘이 0이에요. 힘이 0이면 가속도도 0이라서 속도가 그대로 남아요. 추는 혼자 10 m/s²로 떨어져요.',
            why: ['멈추려면 뒤로 미는 힘이 있어야 해요. 그런 힘을 주는 것이 있나요?', '느려지게 하는 마찰이 없다고 했어요. 힘이 없는데 속도가 줄어들까요?', ''],
          },
          {
            h: '4 kg 수레가 5 m/s²로<br>빨라지게 해 보세요', p: '추를 몇 kg 매달면 될까요? 정하고 놓아 보세요.',
            s: {m: 1, M: 4}, b: {m: 1, M: 4}, act: 'm', show: [], fix: ['M'], ui: {go: 1, wait: 1}, btn: '놓기', throw: () => 2, ok: m => m.s.m === 4, after: {val: 1, wait: 0},
            yes: '맞았어요. 4 kg이에요', yp: '추의 무게 40 N이 4 + 4 = 8 kg을 움직이면 40\u00a0÷\u00a08\u00a0= 5 m/s²예요. 추가 수레와 똑같은 질량일 때 떨어지는 가속도의 딱 절반이 돼요.',
            no: ({s}) => (s.m < 4 ? `${num(w2(s))} N으로 ${num(s.M + s.m)} kg을 움직여서 ${trim(a2(s))} m/s²였어요. 추를 더 매달아 보세요.` : `${num(w2(s))} N으로 ${num(s.M + s.m)} kg을 움직여서 ${trim(a2(s))} m/s²였어요. 추를 덜어 보세요.`),
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, small, fs, A} = m, s = {m: round(m.s.m), M: round(m.s.M)}, G = geo2(m), {ty, wy, D, px, z, x0, R, back} = G, y = ty - (small ? 2 : 4), a = a2(s), L = .8, slow = ui.slow ? .3 : .55, TE = sqrt(2 * L / a), aw = small ? 3.6 : 6, fq = small ? 1.05 : 2.3;
      bench(g, w, h, m, G);
      let t = still || m.hold ? TE : min(TE, (m.t * slow) % (TE + slow * 1.8));
      if (ui.park || ui.wait === 1) t = 0; else if (ui.go) t = min(TE, m.t * slow);
      let d = .5 * a * t * t, fall = d, v = a * t;
      /* 실이 끊어지는 문제: 절반쯤 간 곳에서 멈춰 있다가, 답하면 이어서 움직인다 */
      const dc = .3, vc = sqrt(2 * a * dc);
      if (ui.cut) { d = fall = dc; v = vc; if (ui.cut === 2) { const u = still ? .22 : m.t * .35 % .62; d = dc + vc * u; fall = min(L * 1.06, dc + vc * u + 5 * u * u); } }
      const xc = x0 + d / L * D, X1 = px + R * 1.5, wy0 = ty + (small ? 14 : 26), yw = wy0 + fall / L * D, sy = y - z * .15;
      if (ui.hand) {
        /* 뒤쪽: 손으로 10 N */
        const ah = M.byHand(10, s.M), dh = .5 * ah * t * t, xh = x0 + dh / L * D, q = small ? .5 : 1, hx = xh + (small ? 34 : 92);
        pen.line(g, [[xh, back - z * .15], [hx, back - z * .15]], '#56636e', small ? 1.5 : 2.2);
        truck(g, xh, back, z, s.M, dh * 20, 1);
        grip(g, hx, back - z * .15, q);
        pen.chip(g, ui.val ? `손으로 10 N: ${trim(ah)} m/s²` : '손으로 내내 10 N', hx + (small ? 6 : 14), back - z * .15 - (small ? 17 : 32), fs, {al: 'left', c: '#4f5c68', W: w});
      }
      /* 실 */
      const cut = ui.cut === 2;
      if (!cut) { pen.line(g, [[xc, sy], [px + R * .5, sy]], '#56636e', small ? 1.6 : 2.4); pen.line(g, [[X1, sy + R], [X1, yw]], '#56636e', small ? 1.6 : 2.4); }
      else { pen.line(g, [[xc, sy], [xc + (small ? 14 : 30), sy + (small ? 4 : 9)]], '#56636e', small ? 1.6 : 2.4); pen.line(g, [[X1, yw], [X1 - (small ? 3 : 6), yw - (small ? 12 : 26)]], '#56636e', small ? 1.6 : 2.4); }
      wheel(g, G, d * 14);
      truck(g, xc, y, z, s.M, d * 20);
      const bot = disks(g, X1, yw, s.m, wy, small), chipR = {al: 'left', W: w};
      const topc = y - z * (.2 + (floorHalf(s.M) || 0) * .2);
      if (!ui.pull && !ui.ten && !ui.same) {
        if (ui.hand) { if (!small) pen.chip(g, `${num(s.M)} kg`, xc - z - 10, y - z * .3, fs, {al: 'right', c: VEL, W: w}); else if (!ui.val) pen.chip(g, `${num(s.M)} kg`, xc + 8, sy - 14, 13, {al: 'left', c: VEL, W: w}); }
        else if (!ui.cut) pen.chip(g, `${num(s.M)} kg`, xc - z * .5, topc - (small ? 11 : 20), small ? 13 : fs, {c: VEL, W: w});
        pen.chip(g, `${num(s.m)} kg`, X1 - (small ? 23 : 46), (yw + bot) / 2 + (small ? 4 : 6), small ? 13 : fs, {al: 'right', c: WGTT, W: w});
      }
      if (ui.pull) {
        /* 수레의 무게와 떠받치는 힘은 비긴다 */
        const L1 = 40 * (small ? .72 : 1.55), cx = xc - z * .5;
        pen.arrow(g, cx - 4, y - z * .28, cx - 4, y - z * .28 + L1, '#8b96a0', aw);
        pen.arrow(g, cx + (small ? 8 : 16), y - z * .28, cx + (small ? 8 : 16), y - z * .28 - L1, '#8b96a0', aw);
        pen.chip(g, '떠받치는 힘 40 N', cx + (small ? 16 : 34), y - z * .28 - L1 * .86, small ? 13 : fs, {al: 'left', c: '#4f5c68', W: w});
        pen.chip(g, '수레의 무게 40 N', cx + (small ? 6 : 14), y - z * .28 + L1 * .95, small ? 13 : fs, {al: 'left', c: '#4f5c68', W: w});
        pen.arrow(g, X1, bot - 3, X1, bot + 10 * (small ? 2.4 : 5), WGT, aw + 1);
        pen.chip(g, '추의 무게 10 N', X1 - (small ? 12 : 26), bot + (small ? 14 : 34), fs, {al: 'right', c: WGTT, W: w});
      }
      if (ui.same) {
        const q = small ? 10 : 20;
        pen.span(g, x0, y + (small ? 18 : 34), max(x0 + 1, xc), y + (small ? 18 : 34), ACC, small ? 2 : 3); pen.span(g, X1 + (small ? 24 : 50), wy0, X1 + (small ? 24 : 50), max(wy0 + 1, yw), ACC, small ? 2 : 3);
        if (d > .2) { pen.text(g, '간 거리', (x0 + xc) / 2, y + (small ? 31 : 56), fs - 1, {c: ACC, w: 600}); pen.text(g, '같은 거리', X1 + (small ? -8 : 84), (wy0 + yw) / 2, small ? 13 : 15, {c: ACC, w: 600, al: small ? 'right' : 'center'}); }
        if (t > .1 && t < TE) { pen.arrow(g, xc + 6, sy - q, xc + 6 + v * (small ? 16 : 36), sy - q, VEL, aw); pen.arrow(g, X1, bot + 2, X1, bot + 2 + v * (small ? 9 : 24), VEL, aw); }
        pen.chip(g, `${num(s.M)} kg + ${num(s.m)} kg = ${num(s.M + s.m)} kg`, xc - z * .5, topc - (small ? 11 : 20), fs, {c: SUM, W: w});
      }
      if (ui.ten) {
        /* 세 화살표는 같은 자로 잰다. 추가 무거우면 자를 줄인다 */
        const T = t2(s), W2 = w2(s), k = min(small ? 3.4 : 6.4, (small ? 34 : 78) / W2), tx = X1 + (small ? 10 : 20), px13 = small ? 13 : fs;
        pen.arrow(g, xc + 4, sy, xc + 4 + T * k, sy, STR, aw + 1);
        pen.chip(g, `${trim(T)} N`, xc + 4 + T * k * .5, sy - (small ? 15 : 27), fs, {c: STR, W: w});
        pen.arrow(g, tx, yw + (small ? 8 : 14), tx, yw + (small ? 8 : 14) - T * k, STR, aw + 1);
        pen.arrow(g, X1, bot - 2, X1, bot - 2 + W2 * k, WGT, aw + 1);
        pen.chip(g, `${trim(T)} N`, X1 - (small ? 7 : 14), yw - (small ? 6 : 14), px13, {al: 'right', c: STR, W: w});
        pen.chip(g, `${num(W2)} N`, X1 - (small ? 9 : 18), bot + W2 * k * .55 + 2, px13, {al: 'right', c: WGTT, W: w});
        pen.chip(g, `${num(s.M)} kg`, xc - z * .5, topc - (small ? 11 : 20), small ? 13 : fs, {c: VEL, W: w});
      }
      if (ui.val && !ui.ten) pen.chip(g, `${trim(a)} m/s²`, xc + (small ? 8 : 18), ui.hand ? sy - (small ? 15 : 26) : sy - (small ? 17 : 30), fs + (small ? 0 : 1), {al: 'left', c: ACC, W: w});
      if (ui.val && ui.ten) pen.chip(g, `${trim(a)} m/s²`, A.x0 + (small ? 32 : 112), ty + (small ? 24 : 50), fs + (small ? 0 : 2), {al: 'left', c: ACC, W: w});
      if (ui.cut) {
        const q = small ? 9 : 20, k = small ? 14 : 30;
        if (ui.cut === 1) { pen.line(g, [[xc + k - 5, sy - 7], [xc + k + 5, sy + 7]], C.red, small ? 2.4 : 4); pen.line(g, [[xc + k + 5, sy - 7], [xc + k - 5, sy + 7]], C.red, small ? 2.4 : 4); }
        pen.arrow(g, xc - z * .5, topc - q * 1.3, xc - z * .5 + vc * (small ? 18 : 40), topc - q * 1.3, VEL, aw);
        pen.chip(g, ui.cut === 1 ? '끊어지는 순간' : '속도가 그대로', xc - z * .5 + vc * (small ? 9 : 20), topc - q * 1.3 - (small ? 15 : 27), fs, {c: VEL, W: w});
      }
    },
  };
  Flow.add('P12-02', {parts: [push, joined]});
})();
