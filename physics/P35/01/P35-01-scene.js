/* P35-01 에너지띠와 전기 전도: 원자가 모여 계단이 띠가 되는 과정, 띠 간격과 온도로 갈리는 도체 · 반도체 · 부도체.
   첫 장면의 세로는 에너지(0 ~ −9 eV)이고 바닥의 모양은 원자핵이 전자를 끌어당기는 세기를 나타낸다. 둘째 장면의 전류 눈금은 한 칸이 1000배인 로그 눈금. 계산은 P35-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still} = Flow, M = window.P35_01;
  const {min, max, abs, round, floor, PI, sin, cos, exp, log10} = Math;
  const LO = '#2459c4', HI = '#b8560f', VIO = '#6350b4', HOT = '#c23b22', ELEC = C.blue;
  const ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
  const wob = (i, t, a) => (still ? 0 : a * sin(t * (7 + i % 4) + i * 2.1));

  const room = (g, w, h, m) => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, '#eef3fb', '#fcfdff');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(252,253,255,1)'); s.addColorStop(1, 'rgba(252,253,255,0)'); g.fillStyle = '#fcfdff'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const elec = (g, x, y, r) => { pen.ball(g, x, y, r, ELEC); if (r > 5) pen.text(g, '−', x, y + .5, r * 1.7, {halo: 0, c: '#fff', w: 700}); };
  const hole = (g, x, y, r) => { pen.dot(g, x, y, r, '#fff'); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = HOT; g.lineWidth = max(1.3, r * .22); g.setLineDash([r * .5, r * .36]); g.stroke(); g.setLineDash([]); };
  /* 10 의 거듭제곱을 그림 위에 적기 */
  const power = (g, x, y, e, px, c) => {
    if (!e) return pen.text(g, '1', x, y, px, {halo: 0, c});
    const a = pen.wide(g, '10', px), s = `−${-e}`, b = pen.wide(g, s, px * .72), l = x - (a + b) / 2;
    pen.text(g, '10', l, y, px, {al: 'left', halo: 0, c}); pen.text(g, s, l + a + 1, y - px * .36, px * .72, {al: 'left', halo: 0, c});
  };

  /* ── 1. 계단에서 띠로 ── */
  const geo = (m, N, d) => {
    const {w, h, A, small} = m, base = small ? 46 : 92, L = A.x0 + (small ? 22 : 46), R = w - (small ? 74 : 150), W = R - L, need = ((N - 1) * d + 1.5) * base, z = min(1, W / need), sp = base * d * z, cx = (L + R) / 2, top = A.y0 + (small ? 19 : 32), bot = h - (small ? 16 : 34), k = (bot - top) / 9;
    return {L, R, z, sp, cx, top, bot, k, base, r: max(small ? 3 : 5, (small ? 9 : 17) * z), x: i => cx + (i - (N - 1) / 2) * sp, y: E => top - E * k};
  };
  const HALF = [.2, .5];
  const land = (g, m, G, N) => {
    /* 바닥: 원자핵 가까이는 깊은 구덩이, 멀어지면 평평하다 */
    const P = [], n = 220, a = G.L - (m.small ? 4 : 12), b = G.R + (m.small ? 4 : 12);
    const V = x => { let v = 0; for (let i = 0; i < N; i++) { const u = abs(x - G.x(i)) / (G.base * G.z); v -= 3 * exp(-u / .6) / (u + .1); } return max(-9, v); };
    for (let i = 0; i <= n; i++) { const x = mix(a, b, i / n); P.push([x, G.y(V(x))]); }
    const s = g.createLinearGradient(0, G.top, 0, G.bot); s.addColorStop(0, '#d9e0ec'); s.addColorStop(1, '#c3cedf');
    const floorY = G.bot + (m.small ? 12 : 26);
    pen.area(g, [...P, [b, floorY], [a, floorY]], s); pen.line(g, P, '#94a4be', m.small ? 1.6 : 2.6);
    for (let i = 0; i < N; i++) { pen.ball(g, G.x(i), G.bot, G.r, '#d8452e'); if (G.r > 8) pen.text(g, '+', G.x(i), G.bot + .5, G.r * 1.5, {halo: 0, c: '#fff', w: 600}); }
  };
  const grow = (g, w, h, m) => {
    const {s, ui, small} = m, N = max(1, round(s.N)), d = s.d, G = geo(m, N, d), px = small ? 13 : 16, join = clamp(M.couple(d) / .35, 0, 1), solid = ui.solid ? 1 : 0, fade = solid ? (still ? 1 : ease(clamp((m.t - .5) / 1.6, 0, 1))) : 0;
    const {A} = m, eL = G.L - (small ? 4 : 12) - (small ? 9 : 18);
    pen.arrow(g, eL, G.bot, eL, G.top, '#7c8798', small ? 1.6 : 2.4); pen.text(g, '에너지', A.x0 ? eL : max(2, eL - 12), G.top - (small ? 10 : 14), small ? 13 : 15, {al: A.x0 ? 'center' : 'left', halo: 0, c: C.soft});
    land(g, m, G, N);
    const xa = G.x(0), xb = G.x(N - 1), rE = clamp((small ? 5.2 : 9) * (N > 6 ? .62 : N > 3 ? .8 : 1), 2.8, 10);
    [[M.LOW, LO, 0], [M.HIGH, HI, 1]].forEach(([E0, c, q]) => {
      const hw = HALF[q] * G.base * G.z, lv = M.split(N, d, E0), lw = small ? (N > 5 ? 1.3 : 2) : N > 5 ? 2 : 3.4;
      if (fade > 0) {
        const y1 = G.y(lv[N - 1]) - 3, y2 = G.y(lv[0]) + 3; g.save(); g.globalAlpha = fade;
        pen.box(g, xa - hw, y1, xb - xa + hw * 2, y2 - y1, small ? 3 : 6, q ? 'rgba(244,196,150,.95)' : 'rgba(128,166,236,.95)');
        g.beginPath(); g.roundRect(xa - hw, y1, xb - xa + hw * 2, y2 - y1, small ? 3 : 6); g.strokeStyle = c; g.lineWidth = small ? 1.6 : 2.4; g.setLineDash([]); g.stroke(); g.restore();
      }
      if (fade < 1) lv.forEach(E => {
        const y = G.y(E); g.save(); g.globalAlpha = 1 - fade;
        for (let i = 0; i < N; i++) pen.line(g, [[G.x(i) - hw, y], [G.x(i) + hw, y]], c, lw);
        if (join > .02 && N > 1) { g.globalAlpha = join * (1 - fade); pen.line(g, [[xa, y], [xb, y]], c, lw); }
        g.restore();
      });
      if (!q && !ui.bare) {
        /* 계단마다 전자 둘. 멀리 있을 때는 제 원자에 앉아 있다 */
        if (fade > 0) { const nr = 4, nc = floor((xb - xa + hw * 2) / (rE * 3.1)), a = xa - hw, b = xb + hw, y1 = G.y(lv[N - 1]), y2 = G.y(lv[0]); g.save(); g.globalAlpha = fade; for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) elec(g, mix(a, b, (i + .5 + (j % 2 ? .2 : -.2)) / nc) + wob(i + j * 3, m.t, .5), mix(y1, y2, (j + .5) / nr), rE); g.restore(); }
        g.save(); g.globalAlpha = 1 - fade;
        lv.forEach((E, i) => { const at = (i * 5 + 1) % N, X = G.x(N === 1 ? 0 : N % 5 ? at : i), y = G.y(E); for (const o of [-1, 1]) elec(g, X + o * rE * 1.25 + wob(i, m.t, small ? .3 : .6), y, rE); });
        g.restore();
      }
    });
    const lo = M.split(N, d, M.LOW), hi = M.split(N, d, M.HIGH), xr = G.R + (small ? 9 : 26);
    if (ui.names) { pen.text(g, '전도띠', xr, G.y((hi[0] + hi[N - 1]) / 2), px, {al: 'left', halo: 0, w: 600, c: HI}); pen.text(g, '원자가 띠', xr, G.y((lo[0] + lo[N - 1]) / 2), px, {al: 'left', halo: 0, w: 600, c: LO}); }
    else if (ui.marks) {
      /* 띠의 폭 */
      if (N > 1 && M.width(N, d) > .12) { pen.span(g, xr, G.y(lo[N - 1]), xr, G.y(lo[0]), LO, small ? 2 : 3, small ? 3 : 6); pen.text(g, `${num(M.width(N, d), 2)} eV`, xr + (small ? 7 : 14), G.y(M.LOW), px, {al: 'left', halo: 0, w: 600, c: LO}); }
    }
    if (ui.gap) { const a = G.y(hi[0]), b = G.y(lo[N - 1]), x = xr; pen.span(g, x, a + 2, x, b - 2, VIO, small ? 2 : 3, small ? 3 : 6); if (!small) pen.text(g, '띠 간격', x + 14, (a + b) / 2 - 11, 15, {al: 'left', halo: 0, c: C.soft}); pen.text(g, `${num(M.gap(N, d), 2)} eV`, x + (small ? 7 : 14), (a + b) / 2 + (small ? 0 : 11), px, {al: 'left', halo: 0, w: 600, c: VIO}); }
    if (ui.lone) { pen.text(g, small ? '위 계단' : '빈 계단', xr, G.y(M.HIGH), px, {al: 'left', halo: 0, w: 600, c: HI}); pen.text(g, small ? '아래 계단' : '전자가 찬 계단', xr, G.y(M.LOW), px, {al: 'left', halo: 0, w: 600, c: LO}); }
    for (const q of band.knobs(m)) { const c = m.hot || m.hold ? VIO : 'rgba(99,80,180,.7)'; g.beginPath(); g.arc(q.x, q.y, G.r + (small ? 5 : 8), 0, 7); g.strokeStyle = c; g.lineWidth = small ? 2 : 3; g.setLineDash([]); g.stroke(); for (const o of [-1, 1]) { const e = G.r + (small ? 8 : 12), f = small ? 4 : 7; pen.area(g, [[q.x + o * (e + f), q.y], [q.x + o * e, q.y - f * .9], [q.x + o * e, q.y + f * .9]], VIO); } }
  };
  const band = {
    k: '계단에서 띠로', nick: '계단이 띠가 되는 까닭', s: {N: 2, d: 3}, b: {N: 2, d: 3}, act: 'd', cols: '1.05fr 1.15fr 1.15fr',
    n: {
      N: {i: 1, at: [0, 0], n: '모인 원자의 수', u: '개', min: 1, max: 12, step: 1, x0: 0, c: C.ink, t: C.ink, tag: () => ''},
      d: {i: 1, at: [0, 1], n: '원자 사이의 거리', u: '배', d: 1, min: 1, max: 3, step: .1, x0: 1, c: VIO, tag: () => ''},
      w: {at: [1, .5], n: '띠의 폭', u: 'eV', d: 2, c: LO, f: s => M.width(max(1, round(s.N)), s.d), tag: () => '', e: s => (round(s.N) < 2 ? '이웃이 없으면 갈라지지 않아요' : '가까울수록 크게 벌어져요')},
      s: {at: [2, 0], n: '이웃한 계단 사이', u: 'eV', d: 2, c: C.sky || LO, f: s => M.step(max(1, round(s.N)), s.d), tag: () => '', e: s => (round(s.N) < 2 ? '계단이 하나뿐이에요' : `${tint(LO, num(M.width(round(s.N), s.d), 2) + ' eV')} ÷ ${round(s.N) - 1}칸`)},
      g: {at: [2, 1], n: '띠 간격', u: 'eV', d: 2, c: VIO, f: s => M.gap(max(1, round(s.N)), s.d), tag: () => '', e: s => `5.00 − ${tint(LO, num(M.width(max(1, round(s.N)), s.d), 2))}`},
    },
    l: [['N', 'w'], ['d', 'w', '가까울수록'], ['w', 's'], ['w', 'g', '넓어질수록 좁게']],
    steps: [
      {
        k: '예상', h: '원자 둘을 바짝 붙이면<br>전자의 계단은 어떻게 될까요?', p: '똑같은 원자 둘이 멀리 떨어져 있어요. 계단의 높이도 똑같고, 아래 계단에는 전자가 둘씩 꽉 차 있어요. 이해하기 쉽게 꾸민 가상의 원자예요.',
        s: {N: 2, d: 3}, show: [], lit: [], fix: 1, ui: {lone: 1}, ask: ['계단이 그대로다', '계단이 둘로 갈라진다', '아래 계단이 사라진다'],
        a: {h: '하나였던 계단이<br>둘로 갈라져요', s: {d: 1.1}, show: ['w'], ui: {marks: 1}, p: ['멀리 있을 때는 그대로예요. 가까워져서 전자가 이웃 원자의 영향을 받으면 조금 높은 계단과 조금 낮은 계단으로 갈라져요.', '맞아요. 전자가 이웃 원자의 영향까지 받으면서 조금 높은 계단과 조금 낮은 계단이 돼요.', '계단의 수는 줄지 않아요. 원자 둘의 계단 두 개가 조금 높은 것과 조금 낮은 것으로 갈라져요.']},
      },
      {
        k: '갈라짐', h: '한 상태에는 전자가<br>하나만 들어갈 수 있어요', p: '이것을 <b>파울리 배타 원리</b>라고 해요. 두 원자가 하나로 이어지면 전자 넷이 모두 같은 계단에 앉을 수 없어요. 그래서 계단이 갈라지고, 한 계단에 둘씩 앉아요.',
        s: {N: 2, d: 1.1}, b: {N: 2, d: 1.1}, show: ['w'], lit: ['d', 'w'], fix: 1, ui: {marks: 1},
      },
      {
        k: '열둘', h: '원자 열둘이 모이면<br>계단도 열둘이 돼요', p: '원자가 둘일 때보다 계단은 여섯 배가 됐는데 띠의 폭은 두 배도 안 늘었어요. 그래서 이웃한 계단 사이가 1.40 eV에서 0.25 eV로 촘촘해져요.',
        s: {N: 12, d: 1}, b: {N: 2, d: 1}, act: 'N', show: ['w', 's'], lit: ['N', 'w', 's'], fix: 1, ui: {marks: 1},
      },
      {
        k: '띠', h: '실제 고체에서는 계단이<br>이어져 <b>띠</b>가 돼요', p: '규소 1 cm³에는 원자가 5×10²²개나 있어요. 계단도 그만큼 생겨서 사이가 거의 없어요. 전자는 이 띠 안의 에너지만 가질 수 있어요.',
        s: {N: 12, d: 1}, b: {N: 12, d: 1}, show: [], lit: [], fix: 1, ui: {solid: 1, bare: 1},
      },
      {
        k: '이름', h: '전자가 찬 띠와 빈 띠,<br>그 사이가 <b>띠 간격</b>이에요', p: '전자가 꽉 찬 가장 위의 띠가 <b>원자가 띠</b>, 그 위의 빈 띠가 <b>전도띠</b>예요. 띠 간격에는 계단이 없어서 전자가 머물 수 없어요.',
        s: {N: 12, d: 1}, b: {N: 12, d: 1}, show: ['w', 'g'], lit: ['w', 'g'], fix: 1, ui: {solid: 1, names: 1, gap: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `원자 ${round(s.N)}개가 모이면<br>계단도 ${round(s.N)}개씩이에요`, p: '원자의 수와 거리를 바꿔 보세요. 거리는 실제 고체에서의 간격을 1배로 잡았어요. 가까울수록 띠가 넓어지고 띠 간격은 좁아져요.',
        s: {N: 3, d: 1.3}, b: {N: 3, d: 1.3}, ui: {marks: 1, gap: 1, grip: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '띠 간격이 3 eV쯤 되게<br>원자를 당겨 보세요', p: '원자 6개예요. 지금은 멀어서 띠가 거의 벌어지지 않았어요.',
            s: {N: 6, d: 2}, b: {N: 6, d: 2}, show: [], fix: ['N'], ui: {marks: 1}, btn: '재어 보기', ok: ({s}) => abs(M.gap(6, s.d) - 3) < .12, after: {gap: 1},
            yes: '맞았어요.<br>1.1배까지 당겼어요', yp: '띠의 폭이 2 eV로 벌어져서 5 eV이던 간격이 3 eV로 줄었어요.',
            no: ({s}) => (M.gap(6, s.d) > 3 ? `간격이 아직 ${num(M.gap(6, s.d), 1)} eV예요. 띠가 더 벌어져야 해요.` : `간격이 ${num(M.gap(6, s.d), 1)} eV로 너무 좁아졌어요.`),
          },
          {
            h: '원자 5개가 모이면 아래 계단은<br>몇 개로 갈라질까요?', p: '원자 하나일 때 계단은 하나였어요.',
            s: {N: 5, d: 3}, b: {N: 5, d: 3}, show: [], lit: [], fix: 1, ui: {}, after: {marks: 1}, then: m => m.set({d: 1.1}), ask: ['2개', '5개', '10개'], ok: 1,
            yes: '맞았어요.<br>모인 원자의 수만큼이에요', yp: '원자마다 하나씩 가지고 온 계단이 다섯 개로 갈라져요. 한 계단에 전자가 둘씩, 모두 열 개 앉아요.',
            why: ['둘로 갈라진 것은 원자가 둘이었을 때예요.', '', '열 개는 전자의 수예요. 한 계단에 전자가 둘씩 앉아요.'],
          },
          {
            h: '띠 간격이 3 eV인 고체 속 전자가<br>가질 수 없는 에너지는?', p: '원자가 띠의 맨 위를 0 eV라고 할게요.',
            s: {N: 12, d: 1.12}, b: {N: 12, d: 1.12}, show: [], lit: [], fix: 1, keep: 1, ui: {solid: 1, names: 1}, after: {gap: 1}, ask: ['−0.5 eV', '1.5 eV', '3.2 eV'], ok: 1,
            yes: '맞았어요.<br>띠 간격 한가운데예요', yp: '0 eV부터 3 eV까지는 계단이 하나도 없어요. −0.5 eV는 원자가 띠, 3.2 eV는 전도띠 안이에요.',
            why: ['0 eV보다 조금 낮으니 원자가 띠 안이에요.', '', '3 eV를 넘었으니 전도띠 안이에요.'],
          },
        ],
      },
    ],
    knobs(m) { const N = round(m.s.N); if (!m.ui.grip || N < 2 || N > 4) return []; const G = geo(m, N, m.s.d); return [{id: 'd', x: G.x(N - 1), y: G.bot, r: 32}]; },
    pull(m, id, x) { const N = round(m.s.N), G = geo(m, N, m.s.d), sp = 2 * (x - G.cx) / (N - 1), W = G.R - G.L; let v = sp / G.base; if (((N - 1) * v + 1.5) * G.base > W) v = 3; m.set({d: clamp(round(v * 10) / 10, 1, 3)}, 'd'); },
    draw(g, w, h, m) { room(g, w, h, m); grow(g, w, h, m); },
  };

  /* ── 2. 도체와 부도체 ── */
  const mt = s => clamp(round(s.mat), 0, 2), NM = ['구리', '규소', '다이아몬드'], SKIN = [['#efb088', '#b8683a', '#8a4a26'], ['#97a3b2', '#59636f', '#3d454f'], ['#f2f9ff', '#c4dcf0', '#8fb2d0']];
  const cur = (i, T) => M.flow(i, T), many = i => ['처음부터 자유로워요', '띠 간격을 뛰어넘은 전자', '1 cm³에 하나도 없어요'][i];
  const times = v => `${v >= 10 ? num(v) : num(v, 2)}배`, rate = f => (s, b) => (b && mt(s) === mt(b) && mt(s) < 2 && abs(s.T - b.T) > 1 ? times(f(mt(s), s.T) / f(mt(s), b.T)) : '');
  const lamp = (g, x, y, z, lit) => {
    if (lit > .02) { const s = g.createRadialGradient(x, y, 3, x, y, 74 * z); s.addColorStop(0, `rgba(255,214,92,${.85 * lit})`); s.addColorStop(1, 'rgba(255,214,92,0)'); g.fillStyle = s; g.fillRect(x - 74 * z, y - 74 * z, 148 * z, 148 * z); }
    const f = lit > .02 ? `rgba(255,${round(mix(240, 236, lit))},${round(mix(215, 160, lit))},.96)` : 'rgba(228,235,243,.95)';
    pen.area(g, [[x - 13 * z, y + 15 * z], [x + 13 * z, y + 15 * z], [x + 9 * z, y + 30 * z], [x - 9 * z, y + 30 * z]], f); pen.dot(g, x, y, 23 * z, f);
    g.beginPath(); g.arc(x, y, 23 * z, PI * .7, PI * 2.3); g.strokeStyle = lit > .02 ? '#c99a35' : '#9fb0c0'; g.lineWidth = max(1.2, 1.8 * z); g.setLineDash([]); g.stroke();
    pen.line(g, [[x - 5 * z, y + 26 * z], [x - 8 * z, y + 2 * z], [x - 3 * z, y - 6 * z], [x, y + 1 * z], [x + 3 * z, y - 6 * z], [x + 8 * z, y + 2 * z], [x + 5 * z, y + 26 * z]], lit > .02 ? '#ee7d12' : '#8a97a5', max(1.1, 1.8 * z));
    for (let i = 0; i < 3; i++) pen.box(g, x - 10 * z, y + (30 + i * 5) * z, 20 * z, 4.2 * z, 1.6 * z, i % 2 ? '#8d99a6' : '#aab4bf');
  };
  const cell = (g, x, y, z) => { pen.box(g, x - 40 * z, y - 16 * z, 80 * z, 32 * z, 5 * z, '#33414f'); pen.box(g, x + 14 * z, y - 16 * z, 26 * z, 32 * z, 5 * z, '#e08a2b'); pen.box(g, x + 40 * z, y - 7 * z, 6 * z, 14 * z, 2 * z, '#aab4bf'); pen.text(g, '+', x + 27 * z, y + .5, max(13, 20 * z), {halo: 0, c: '#fff', w: 700}); pen.text(g, '−', x - 26 * z, y, max(13, 20 * z), {halo: 0, c: '#fff', w: 700}); };
  const flame = (g, x, y, z, k, t) => {
    if (k <= .02) return;
    for (const o of [-1, 0, 1]) { const H = (o ? 24 : 34) * z * (.45 + .55 * k) * (1 + wob(o + 2, t, .08)), X = x + o * 24 * z, W = 9 * z;
      for (const [q, c] of [[1, '#f59331'], [.55, '#ffd766']]) { g.beginPath(); g.moveTo(X, y - H * q); g.bezierCurveTo(X + W * q * 1.1, y - H * .45 * q, X + W * q, y, X, y); g.bezierCurveTo(X - W * q, y, X - W * q * 1.1, y - H * .45 * q, X, y - H * q); g.fillStyle = c; g.fill(); } }
    pen.box(g, x - 40 * z, y, 80 * z, 7 * z, 3 * z, '#5b6672');
  };
  /* 물질 토막: 원자는 데울수록 크게 떨린다 */
  const block = (g, x, y, W, H, z, i, T, t, small) => {
    const S = SKIN[i], s = g.createLinearGradient(0, y - H / 2, 0, y + H / 2); s.addColorStop(0, S[0]); s.addColorStop(1, S[1]);
    pen.box(g, x - W / 2, y - H / 2, W, H, 9 * z, s); g.beginPath(); g.roundRect(x - W / 2, y - H / 2, W, H, 9 * z); g.strokeStyle = S[2]; g.lineWidth = max(1.2, 2 * z); g.setLineDash([]); g.stroke();
    g.save(); g.beginPath(); g.roundRect(x - W / 2, y - H / 2, W, H, 9 * z); g.clip();
    if (i === 2) for (let q = -3; q < 5; q++) pen.line(g, [[x + q * 44 * z, y - H / 2], [x + (q - .6) * 44 * z, y + H / 2]], 'rgba(255,255,255,.65)', 5 * z);
    const nx = round(W / (30 * z)), a = (.4 + 2.6 * (T + 20) / 220) * z, r = 6.2 * z, X = k => x - W / 2 + W * (k + .5) / nx, Y = k => y + (k - 1) * H * .3;
    for (let k = 0; k < nx; k++) for (let j = 0; j < 3; j++) pen.dot(g, X(k) + wob(k * 3 + j, t * 2.2, a), Y(j) + wob(k * 5 + j * 2 + 1, t * 2.2, a), r, i === 0 ? 'rgba(255,236,220,.85)' : i === 1 ? 'rgba(214,224,236,.8)' : 'rgba(92,130,168,.62)');
    const e = i === 0 ? 12 : i === 1 ? seen(T) : 0, v = i === 0 ? 34 / M.shake(T) : 30;
    for (let k = 0; k < e; k++) { const u = ((k * .5698 + .07) + (still ? 0 : t * v * z / W)) % 1, Yk = y + ((k * .7549) % 1 - .5) * H * .74; elec(g, x - W / 2 + W * u, Yk + wob(k, t, 1.5 * z), max(small ? 2.8 : 3.4, 5.4 * z)); }
    g.restore();
  };
  /* 전도띠에 그리는 전자의 수: 열 배마다 하나 */
  const seen = T => max(0, round(log10(M.count(1, T)) - 8));
  const circuit = (g, m, o) => {
    const {x0, x1, y0, y1, z, i, T, small} = o, lit = o.q ? 0 : i === 0 ? clamp(cur(0, T) ** 1.4, 0, 1) : 0, xa = x0 + 14 * z, xb = x1 - 14 * z, yt = y0 + 78 * z, yb = y1, cx = (x0 + x1) / 2, W = min((x1 - x0) * .72, 240 * z), H = 78 * z;
    const P = [[xa, yt], [xb, yt], [xb, yb], [xa, yb]], seg = [xb - xa, yb - yt, xb - xa, yb - yt], all = 2 * (seg[0] + seg[1]);
    pen.line(g, [...P, P[0]], '#6f7d8c', max(2, 4 * z));
    if (lit > .02) { const n = round(all / (34 * z)); for (let k = 0; k < n; k++) { let q = all - ((k / n) * all + (still ? 0 : m.t * 46 * z * lit)) % all - .01, j = 0; while (j < 3 && q > seg[j]) { q -= seg[j]; j++; } const u = clamp(q / seg[j], 0, 1), a = P[j], b = P[(j + 1) % 4]; elec(g, mix(a[0], b[0], u), mix(a[1], b[1], u), max(2.4, 4.4 * z)); } }
    const cxA = mix(xa, xb, .3), cxB = mix(xa, xb, .74);
    cell(g, cxA, yt, z); pen.box(g, cxB - 13 * z, yt - 4 * z, 26 * z, 8 * z, 2 * z, '#5d6977'); lamp(g, cxB, yt - 48 * z, z, lit);
    if (o.q) pen.text(g, '?', cxB, yt - 48 * z, small ? 17 : 26, {halo: 0, w: 700, c: VIO});
    block(g, cx, yb, W, H, z, i, T, m.t, small);
    return {cx, W, H, yb};
  };
  const meter = (g, m, x0, x1, y, i, T, alarm) => {
    const {small} = m, X = e => mix(x0, x1, (e + 15) / 15), v = cur(i, T), e = v > 0 ? log10(v) : -99, x = X(clamp(e, -15.6, 0)), H = small ? 9 : 14, px = small ? 13 : 15;
    pen.text(g, small ? '전류 (한 칸 1000배)' : '전류의 세기 (한 칸이 1000배)', (x0 + x1) / 2, y - (small ? 19 : 30), px, {halo: 0, w: 600});
    const s = g.createLinearGradient(x0, 0, x1, 0); s.addColorStop(0, '#dfe6ee'); s.addColorStop(1, '#f4bd4b'); pen.box(g, x0, y, x1 - x0, H, H / 2, s);
    for (let q = -15; q <= 0; q += 3) pen.line(g, [[X(q), y + H], [X(q), y + H + (small ? 4 : 6)]], '#8b97a6', 1.5);
    for (const q of [-12, -6, 0]) power(g, X(q) - (q ? 0 : small ? 3 : 0), y + H + (small ? 13 : 18), q, px, C.soft);
    if (alarm) { const a = X(log10(cur(1, 25) * 100)); pen.line(g, [[a, y - 4], [a, y + H + 4]], HOT, small ? 2 : 3); }
    const c = v < 1e-15 ? C.mute : C.ink; pen.area(g, [[x, y + 2], [x - (small ? 6 : 9), y - (small ? 9 : 14)], [x + (small ? 6 : 9), y - (small ? 9 : 14)]], c); pen.line(g, [[x, y], [x, y + H]], c, 2.5);
    if (v < 1e-15 && !small) pen.text(g, '거의 0', x + 14, y - 11, 14, {al: 'left', halo: 0, c: C.soft});
  };
  /* 띠 그림: 아래 띠는 전자로 차 있고, 금속은 한 띠가 반쯤만 차 있다 */
  const bands = (g, m, o) => {
    const {x0, x1, y0, y1, i, T, small} = o, H = y1 - y0, vh = H * .25, ch = H * .19, k = H * .54 / 5.5, gp = M.MATS[i].g, yv = y1 - vh, yc = yv - gp * k, W = x1 - x0, R = o.r || (small ? 4.4 : 8), nc = max(4, floor(W / (R * 3.1))), X = c => x0 + W * (c + .5) / nc, rr = small ? 5 : 9;
    if (!i) pen.box(g, x0, yv - ch, W, vh + ch, rr, '#fff'); else pen.box(g, x0, yc - ch, W, ch, rr, '#fff');
    pen.box(g, x0, yv, W, vh, i ? rr : [0, 0, rr, rr], '#c9dafa');
    const edge = (y, hh, c) => { g.beginPath(); g.roundRect(x0, y, W, hh, rr); g.strokeStyle = c; g.lineWidth = small ? 1.7 : 2.6; g.setLineDash([]); g.stroke(); };
    if (i) { edge(yc - ch, ch, HI); edge(yv, vh, LO); } else edge(yv - ch, vh + ch, LO);
    /* 전도띠로 올라간 전자와 그 자리에 남은 빈자리 */
    const K = i === 1 ? seen(T) : 0, gone = {}, up = [];
    for (let j = 0; j < K; j++) { const P = 5.2, f = still ? .5 : (m.t / P + j * .381) % 1, c = (j * 5 + 2) % nc, u = clamp(f / .1, 0, 1), hop = floor(clamp((f - .15) / .8, 0, 1) * 3), hc = ((c - hop) % nc + nc) % nc; gone[hc] = 1; up.push([X(c) + (u >= 1 ? (f - .1) * W * .5 : 0), mix(yv + vh / 6, yc - ch * (.3 + .4 * ((j * .618) % 1)), ease(u)), f > .93 ? (1 - f) / .07 : 1, u < 1 ? c : -1]); }
    g.save(); g.beginPath(); g.rect(x0, y0 - 20, W, H + 24); g.clip();
    for (let r = 0; r < 3; r++) for (let c = 0; c < nc + (i ? 0 : 1); c++) {
      const y = yv + vh * (r + .5) / 3, free = !i && r === 0, off = free ? (still ? 0 : (m.t * (small ? 16 : 30) / M.shake(T)) % (W / nc)) : 0, x = X(c) - (free ? W / nc : 0) + off;
      if (!r && gone[c]) { hole(g, x, y, R); continue; }
      elec(g, x + (free ? 0 : wob(c * 3 + r, m.t, small ? .5 : .9)), free ? y - vh * .1 + wob(c, m.t, 1) : y, R);
    }
    for (const [x, y, a] of up) { g.globalAlpha = a; elec(g, x0 + ((x - x0) % W), y, R); g.globalAlpha = 1; }
    g.restore();
    const px = o.px || (small ? 13 : 16), xr = x1 + (small ? 6 : 16);
    if (o.names) {
      if (i) { pen.text(g, '전도띠', xr, yc - ch / 2, px, {al: 'left', halo: 0, w: 600, c: HI}); pen.text(g, '원자가 띠', xr, y1 - vh / 2, px, {al: 'left', halo: 0, w: 600, c: LO}); }
      else { pen.text(g, '빈 계단', xr, yv - ch / 2, px, {al: 'left', halo: 0, w: 600, c: C.soft}); pen.text(g, small ? '전자' : '전자가 찬 곳', xr, y1 - vh / 2, px, {al: 'left', halo: 0, w: 600, c: LO}); }
    }
    if (o.span && i) { const x = o.names ? xr + (small ? 3 : 6) : (x0 + x1) / 2, a = yc + 2, b = yv - 2; if (b - a > (small ? 14 : 18)) { pen.span(g, x, a, x, b, VIO, small ? 2 : 3, small ? 3 : 6); pen.text(g, `${num(gp, 1)} eV`, x + (small ? 7 : 12), (a + b) / 2, px, {al: 'left', halo: o.names ? 0 : 4, w: 600, c: VIO}); } }
    return {yv, yc, ch, vh};
  };
  const main = (g, w, h, m) => {
    const {s, ui, small, A} = m, i = mt(s), T = s.T, xl = A.x0 + (small ? 4 : 10), xm = small ? 176 : mix(A.x0, w, .47), y0 = A.y0, z = small ? .54 : min(1, (h - y0) / 456);
    const Q = circuit(g, m, {x0: xl, x1: xm - (small ? 6 : 20), y0: y0 + (small ? 0 : 2), y1: y0 + 212 * z, z, i, T, small});
    flame(g, Q.cx, Q.yb + Q.H / 2 + 42 * z, z, clamp((T - 25) / 175, 0, 1), m.t);
    pen.chip(g, `${num(T)} °C`, small ? Q.cx : Q.cx + Q.W / 2 - 34, small ? Q.yb - Q.H / 2 - 11 : Q.yb + Q.H / 2 + 26, small ? 13 : 15, {c: T > 26 ? HOT : T < 24 ? C.blue : C.ink, W: w});
    if (!small) pen.text(g, NM[i], Q.cx - Q.W / 2 + 2, Q.yb + Q.H / 2 + 20, 16, {al: 'left', halo: 0, w: 600});
    meter(g, m, xl + (small ? 8 : 16), xm - (small ? 12 : 36), h - (small ? 34 : 58), i, T, ui.alarm);
    if (!small) { const x = xm + 14; pen.arrow(g, x, h - 28, x, y0 + 30, '#7c8798', 2.2); pen.text(g, '에너지', x + 2, y0 + 16, 15, {halo: 0, c: C.soft}); }
    bands(g, m, {x0: xm + (small ? 8 : 34), x1: w - (small ? 66 : 128), y0: y0 + (small ? 6 : 14), y1: h - (small ? 8 : 26), i, T, small, names: 1, span: 1});
  };
  const trio = (g, w, h, m, L, o) => {
    const {A, small} = m, x0 = A.x0 + (small ? 4 : 10), W = (w - (small ? 4 : 20) - x0) / L.length, yb = h - (small ? 22 : 38);
    L.forEach((i, j) => {
      const a = x0 + W * j + (small ? 5 : 18), b = x0 + W * (j + 1) - (small ? 5 : 18), cx = (a + b) / 2;
      if (o.band) { const top = o.lamp ? A.y0 + (small ? 50 : 106) : A.y0 + (small ? 4 : 12), pad = L.length < 3 ? (small ? 16 : 34) : 0; if (o.lamp) lamp(g, cx, A.y0 + (small ? 20 : 44), small ? .6 : 1.15, i ? 0 : 1); bands(g, m, {x0: a + pad, x1: b - pad, y0: top, y1: yb, i, T: 25, small, span: o.span, r: small ? (L.length > 2 ? 3.8 : 4.6) : L.length > 2 ? 7 : 9}); }
      else circuit(g, m, {x0: a, x1: b, y0: A.y0 + (small ? 14 : 44), y1: A.y0 + (small ? 152 : 312), z: small ? .5 : min(.98, W / 262), i, T: 25, small, q: o.q});
      pen.text(g, o.names ? o.names[j] : NM[i], cx, o.band ? h - (small ? 9 : 17) : A.y0 + (small ? 188 : 378), small ? 13.5 : 17, {halo: 0, w: 600});
    });
  };
  const cond = {
    k: '도체와 부도체', nick: '띠 간격과 온도', s: {mat: 0, T: 25}, b: {mat: 1, T: 25}, act: 'mat', cols: '1fr 1.05fr 1.25fr 1.2fr',
    n: {
      mat: {i: 1, at: [0, .5], n: '물질', opts: NM, short: ['구리', '규소', '다이아'], c: C.ink, t: C.ink},
      g: {at: [1, 0], n: '띠 간격', c: VIO, d: 1, un: s => (mt(s) ? 'eV' : ''), fmt: v => (v ? num(v, 1) : '없음'), f: s => M.MATS[mt(s)].g, tag: () => '', plain: 1, e: s => (mt(s) ? '물질마다 정해져 있어요' : '띠가 덜 차 있어요')},
      T: {i: 1, at: [1, 1], n: '온도', u: '°C', min: 0, max: 200, step: 25, x0: 0, c: HOT, tag: () => ''},
      n: {at: [2, 0], n: '자유롭게 다니는 전자', u: '개', c: LO, f: s => M.count(mt(s), s.T), fmt: v => M.sci(v, 1), tag: (s, b) => (mt(s) ? rate(M.count)(s, b) : ''), e: s => (mt(s) === 1 ? '1 cm³에서 띠 간격을 넘은 수' : mt(s) ? '1 cm³에 하나도 없어요' : '1 cm³에 처음부터 있어요')},
      c: {at: [2, 1], n: '원자의 떨림', u: '배', d: 2, c: C.orange || HI, f: s => M.shake(s.T), tag: () => '', plain: 1, e: s => `(${tint(HOT, num(s.T))} + 273) ÷ 298`},
      I: {at: [3, .5], n: '전류', u: '', c: C.green, f: s => cur(mt(s), s.T), fmt: v => (v < .1 ? M.sci(v, 1e-20) : num(v, 2)), tag: rate(cur), e: () => '25 °C 구리를 1이라 할 때'},
    },
    l: [['mat', 'g'], ['g', 'n', '넓으면 못 넘어요'], ['T', 'n', '열을 받아 넘어요'], ['T', 'c'], ['n', 'I', '많을수록'], ['c', 'I', '가로막아요']],
    steps: [
      {
        k: '예상', h: '똑같은 전지와 전구예요.<br>어느 전구가 켜질까요?', p: '가운데에 구리, 규소, 다이아몬드 토막을 하나씩 끼웠어요. 셋 다 전자가 아주 많아요.',
        s: {mat: 0, T: 25}, show: [], lit: [], fix: 1, ui: {ask: 1}, ask: ['구리만', '구리와 규소', '셋 다'],
        a: {h: '구리에서만<br>전구가 켜져요', show: [], ui: {ask: 2}, p: ['맞아요. 규소에도 전류가 흐르긴 하지만 구리의 2000억분의 1쯤이라 전구를 켜지 못해요.', '규소에도 전류가 흐르긴 해요. 하지만 구리의 2000억분의 1쯤이라 전구를 켜지 못해요.', '전자가 많다고 다 흐르는 것은 아니에요. 규소는 구리의 2000억분의 1쯤, 다이아몬드는 거의 0이에요.']},
        go: '전자가 많은데 왜 안 흐를까요?',
      },
      {
        k: '빈자리', h: '띠가 꽉 차 있으면<br>전자가 움직이지 못해요', p: '전류가 흐르려면 전자가 전지에서 에너지를 받아 조금 높은 계단으로 옮겨 가야 해요. 구리는 바로 위가 비어 있어요. 다이아몬드는 옮겨 갈 빈자리가 없어요.',
        s: {mat: 0, T: 25}, show: [], lit: [], fix: 1, ui: {two: 1},
      },
      {
        k: '간격', h: '띠 간격이 넓을수록<br>전자가 건너가기 어려워요', p: '건너가기만 하면 텅 빈 전도띠에서 마음껏 움직여요. 규소의 간격은 1.1 eV라 조금은 건너가요. 다이아몬드는 5.5 eV라 거의 못 건너가요.',
        s: {mat: 1, T: 25}, show: ['g'], lit: ['mat', 'g'], fix: 1, ui: {three: 1},
      },
      {
        k: '반도체', h: '규소는 5조 개에 하나꼴로<br>전자가 건너가 있어요', p: '방의 열만으로 1 cm³에 100억 개가 건너가요. 많아 보이지만 원자는 5×10²²개예요. 이렇게 조금만 흐르는 물질이 <b>반도체</b>예요. 그림의 전자는 열 배 늘 때마다 하나씩 더 그렸어요.',
        s: {mat: 1, T: 25}, b: {mat: 1, T: 25}, show: ['g', 'n', 'I'], lit: ['mat', 'g', 'n', 'I'], fix: 1,
      },
      {
        k: '온도', h: '규소를 100 °C로 데우면<br>전류가 83배가 돼요', p: '열을 받아 띠 간격을 건너는 전자가 100배 넘게 늘어요. 원자의 떨림이 조금 가로막아도 늘어난 전자가 훨씬 많아서 잘 흘러요.',
        s: {mat: 1, T: 100}, b: {mat: 1, T: 25}, act: 'T', lit: ['T', 'n', 'c', 'I'], fix: 1,
      },
      {
        k: '금속', h: '구리를 100 °C로 데우면<br>전류가 0.8배로 줄어요', p: '구리의 전자는 처음부터 자유로워서 데워도 늘지 않아요. 원자가 크게 떨려서 전자가 더 자주 부딪히기만 해요.',
        s: {mat: 0, T: 100}, b: {mat: 0, T: 25}, act: 'T', lit: ['T', 'n', 'c', 'I'], fix: 1,
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => ['구리는 전자가 자유로워서<br>언제나 잘 흘러요', '규소는 온도에 따라<br>크게 달라져요', '다이아몬드는 200 °C에서도<br>전류가 거의 흐르지 않아요'][mt(s)], p: '물질과 온도를 바꿔 보세요. 전류가 잘 흐르는 정도를 <b>전기 전도도</b>라고 해요. 자유롭게 다니는 전자가 많고 덜 가로막힐수록 커요.',
        s: {mat: 1, T: 150}, b: {mat: 1, T: 25},
      },
      {
        k: '문제', tasks: [
          {
            h: '전선의 겉을 싸는 플라스틱의<br>띠 그림은 어느 것일까요?', p: '손으로 잡아도 전류가 새어 나오지 않아야 해요.',
            s: {mat: 1, T: 25}, b: {mat: 1, T: 25}, show: [], lit: [], fix: 1, keep: 1, ui: {pick: 1}, after: {pick: 2}, ask: ['가 그림', '나 그림', '다 그림'], ok: 0,
            yes: '맞았어요.<br>간격이 가장 넓은 가예요', yp: '전자가 건너가지 못하니 전류가 흐르지 않아요. 이런 물질이 부도체예요. 나는 도체, 다는 반도체예요.',
            why: ['', '띠가 덜 차 있어서 전자가 바로 움직여요. 전선 속의 금속이 이래요.', '간격이 좁아서 조금은 흘러요. 데우면 더 잘 흘러서 위험해요.'],
          },
          {
            h: '규소로 화재 경보기를 만들어요.<br>몇 °C에서 울릴까요?', p: '전류가 25 °C 때의 100배를 넘으면 울려요. 눈금의 빨간 줄이에요. 처음으로 울리는 온도를 찾아 보세요.',
            s: {mat: 1, T: 25}, b: {mat: 1, T: 25}, act: 'T', show: ['g'], fix: ['mat'], ui: {alarm: 1}, btn: '확인하기', ok: ({s}) => s.T === 125,
            yes: '맞았어요.<br>125 °C예요', yp: '125 °C에서 250배가 돼요. 이렇게 온도에 따라 전류가 크게 바뀌는 성질로 온도 감지기를 만들어요.',
            no: ({s}) => (s.T < 125 ? `${num(s.T)} °C에서는 아직 ${times(cur(1, s.T) / cur(1, 25))}예요.` : `${num(s.T)} °C에서도 울리지만, 더 낮은 온도에서 벌써 울렸어요.`),
          },
          {
            h: '어떤 물질을 식혔더니<br>전류가 더 잘 흘러요. 무엇일까요?', p: '전지는 그대로예요.',
            s: {mat: 0, T: 25}, b: {mat: 0, T: 25}, show: [], lit: [], fix: 1, ui: {ask: 2}, after: {ask: 0}, then: m => m.set({T: 0}), ask: ['구리', '규소', '다이아몬드'], ok: 0,
            yes: '맞았어요. 구리예요', yp: '식히면 원자의 떨림이 줄어 전자가 덜 가로막혀요. 규소는 식히면 건너간 전자가 줄어서 오히려 덜 흘러요.',
            why: ['', '규소를 식히면 띠 간격을 건너는 전자가 늘까요, 줄까요?', '다이아몬드는 식혀도 데워도 전류가 거의 0이에요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      room(g, w, h, m);
      if (ui.ask) return trio(g, w, h, m, [0, 1, 2], {q: ui.ask < 2});
      if (ui.two) return trio(g, w, h, m, [0, 2], {band: 1, lamp: 1, names: m.small ? ['구리: 덜 찬 띠', '다이아몬드: 꽉 찬 띠'] : ['구리: 바로 위에 빈자리', '다이아몬드: 꽉 찬 띠']});
      if (ui.three) return trio(g, w, h, m, [0, 1, 2], {band: 1, span: 1});
      if (ui.pick) return trio(g, w, h, m, [2, 0, 1], {band: 1, span: 1, names: ui.pick > 1 ? ['가: 부도체', '나: 도체', '다: 반도체'] : ['가', '나', '다']});
      main(g, w, h, m);
    },
  };
  Flow.add('P35-01', {parts: [band, cond]});
})();
