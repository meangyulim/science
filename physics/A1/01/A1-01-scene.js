/* A1-01 힘의 합성과 분해: 눈밭의 썰매를 둘이 끌기, 두 줄에 매단 화분, 비탈에 선 썰매. 계산은 A1-01-model.js (g = 10 m/s²) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.A1_01;
  const {min, max, abs, round, PI, sin, cos, tan, hypot, atan2, floor} = Math, RAD = PI / 180;
  const RED = C.red, BLUE = C.blue, SUM = C.plum, GREY = '#76838f', WOOD = '#c08a52', DARK = '#8a5a2c';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const rnd = i => { const q = sin(i * 127.1 + 311.7) * 43758.5453; return q - floor(q); };
  const at = (g, x, y, a, s, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };

  /* 용수철저울: 줄 가운데에 끼워 힘을 읽는다. a 줄의 방향, v 힘, top 눈금의 끝 */
  const gauge = (g, x, y, a, s, v, top, c) => at(g, x, y, a, s, () => {
    pen.line(g, [[-42, 0], [42, 0]], '#7b8791', 2.4);
    g.save();
    g.shadowColor = 'rgba(30,50,70,.28)';
    g.shadowBlur = 5;
    g.shadowOffsetY = 1.5;
    pen.box(g, -31, -11, 62, 22, 6, '#f6f8fa');
    g.restore();
    pen.box(g, -25, -4, 50, 8, 3, '#dbe2e8');
    for (let i = 0; i <= 5; i++) pen.line(g, [[-23 + i * 9.2, 4], [-23 + i * 9.2, 8]], '#8b97a2', 1.2);
    pen.box(g, -25, -4, 3 + 46 * clamp(v / top, 0, 1), 8, 3, c);
  });

  /* ── 1. 둘이 끄는 썰매 (위에서 본 모습) ── */
  const FA = 30, FB = 40;
  const turn = p => { const a = atan2(FB * sin(p * RAD), FA + FB * cos(p * RAD)) / RAD, k = a < 0 ? a + 360 : a; return {a: k, b: p - k, R: M.resultant(FA, FB, p)}; };
  const goA = s => FA * cos(turn(s.phi).a * RAD), goB = s => FB * cos(turn(s.phi).b * RAD), R1 = s => M.resultant(FA, FB, s.phi);

  const man = (g, x, y, a, s, coat, hat, ph) => at(g, x, y, a, s, () => {
    oval(g, 3, 5, 15, 20, 'rgba(60,90,120,.16)');
    const f = sin(ph) * 9;
    oval(g, f, -8, 9, 4.6, '#3b4550');
    oval(g, -f, 8, 9, 4.6, '#3b4550');
    pen.line(g, [[-1, -15], [-15, -9], [-20, -1]], coat, 8);
    pen.line(g, [[-1, 15], [-15, 9], [-20, 1]], coat, 8);
    pen.dot(g, -21, -2, 4.4, '#4a4f57');
    pen.dot(g, -21, 2, 4.4, '#4a4f57');
    oval(g, 0, 0, 11, 19, coat);
    oval(g, -3, 0, 5, 14, 'rgba(255,255,255,.16)');
    pen.dot(g, 2, 0, 10.5, hat);
    pen.dot(g, 2, 0, 10.5, 'rgba(255,255,255,.12)');
    pen.dot(g, .5, 0, 4.2, '#fff');
  });
  const sled = (g, x, y, s) => at(g, x, y, 0, s, () => {
    pen.box(g, -104, -25, 92, 58, 12, 'rgba(70,100,130,.13)');
    for (const z of [-1, 1]) {
      g.beginPath();
      g.moveTo(-108, z * 25);
      g.lineTo(-26, z * 25);
      g.quadraticCurveTo(-8, z * 24, -7, z * 9);
      g.strokeStyle = DARK;
      g.lineWidth = 6;
      g.lineCap = 'round';
      g.stroke();
    }
    pen.line(g, [[-7, -10], [-7, 10]], DARK, 6);
    for (let i = 0; i < 6; i++) pen.box(g, -101 + i * 13.5, -29, 10.5, 58, 3, i % 2 ? '#d09a60' : WOOD);
    /* 짐: 끈으로 묶은 상자 */
    pen.box(g, -89, -19, 44, 38, 5, '#e9c25d');
    pen.box(g, -89, -19, 44, 38, 5, 'rgba(255,255,255,.18)');
    pen.line(g, [[-67, -19], [-67, 19]], '#fff', 5);
    pen.line(g, [[-89, 0], [-45, 0]], '#fff', 5);
    pen.dot(g, -67, 0, 5, '#fff');
  });
  /* 위에서 본 전나무 */
  const fir = (g, x, y, r) => {
    oval(g, x + r * .16, y + r * .2, r, r, 'rgba(60,90,120,.14)');
    ['#5f9478', '#76a98b', '#92bfa3'].forEach((c, k) => {
      const q = r * (1 - k * .3), p = [];
      for (let i = 0; i < 18; i++) p.push([x + cos(i * PI / 9 + k * .3) * q * (i % 2 ? .74 : 1), y + sin(i * PI / 9 + k * .3) * q * (i % 2 ? .74 : 1)]);
      pen.area(g, p, c);
    });
    pen.dot(g, x, y, r * .16, '#eef6f1');
  };
  const geo1 = m => {
    const {w, h, A, small} = m, q = small ? 17 : 34, W = w - A.x0, top = small ? 0 : A.y0 - 6, k = min(((h - top) / 2 - q * 1.75) / 30, (W - q * 2 - (small ? 26 : 70)) / 100);
    return {k, q, man: small ? .56 : 1, hx: A.x0 + (W - 100 * k - q * 2) / 2 + 30 * k + q * 1.5, hy: top + (h - top) / 2, top};
  };
  const snow = (g, w, h, m, d) => {
    const {A, small} = m, L = w - A.x0 + 160;
    pen.fade(g, 0, 0, w, h, '#f7fbfe', '#e3eef7');
    for (let i = 0; i < (small ? 34 : 70); i++) {
      const x = A.x0 - 60 + ((rnd(i) * L - d) % L + L) % L, y = 10 + rnd(i + 200) * (h - 14), a = clamp((x - A.x0) / 60, 0, 1);
      if (a > 0) oval(g, x, y, 5 + rnd(i + 90) * 9, 2 + rnd(i + 70) * 2, `rgba(150,182,208,${.24 * a})`);
    }
    if (!small) for (let i = 0; i < 5; i++) {
      const x = A.x0 - 60 + ((i * L / 5 + rnd(i + 5) * 60 - d) % L + L) % L, a = clamp((x - A.x0 - 20) / 80, 0, 1);
      if (a > 0) { g.save(); g.globalAlpha = a; fir(g, x, h + 6 + rnd(i + 31) * 10, 32 + rnd(i + 44) * 14); g.restore(); }
    }
  };
  const pull = {
    k: '합치기', nick: '둘이 끄는 썰매',
    s: {phi: 90, gx: 1, gy: -2}, b: {phi: 90}, act: 'phi', cols: '1.1fr 1fr 1.2fr',
    n: {
      phi: {i: 1, at: [0, .5], n: '두 줄 사이의 각', u: '°', min: 0, max: 180, step: 5, c: '#3a4a58'},
      a: {at: [1, 0], n: '빨강이 앞으로 끈 몫', u: 'N', c: RED, f: goA, fmt: x => trim(x, 1), tag: s => (goA(s) < -.05 ? '뒤로 당김' : ''), e: s => `${tint(RED, '30 N')} × cos ${num(turn(s.phi).a)}°`},
      b: {at: [1, 1], n: '파랑이 앞으로 끈 몫', u: 'N', c: BLUE, f: goB, fmt: x => trim(x, 1), tag: () => '', e: s => `${tint(BLUE, '40 N')} × cos ${num(abs(turn(s.phi).b))}°`, lo: () => 0},
      R: {at: [2, .5], n: '썰매를 끄는 힘, 합력', u: 'N', c: SUM, f: R1, fmt: x => trim(x, 1), tag: () => '', e: s => `${tint(BLUE, trim(goB(s), 1))} ${goA(s) < -.05 ? '−' : '+'} ${tint(RED, trim(abs(goA(s)), 1))}`, lo: () => 0, hi: () => 78},
    },
    l: [['phi', 'a', '벌릴수록 줄어요'], ['phi', 'b'], ['a', 'R', '앞으로 끈 몫만 더해져요'], ['b', 'R']],
    claim(m) {
      const p = m.s.phi, R = trim(R1(m.s), 1);
      if (p < 2) return '같은 쪽으로 끌면<br>30 + 40 = 70 N 그대로예요';
      if (p > 178) return '반대로 끌면<br>40 − 30 = 10 N만 남아요';
      if (abs(p - 90) < 2) return '직각으로 끌면<br>70 N이 아니라 50 N이에요';
      return `${num(p)}°로 벌리면<br>${R} N으로 끌려요`;
    },
    steps: [
      {
        k: '예상', h: '30 N과 40 N으로 함께 끌면<br>썰매는 몇 N으로 끌릴까요?', p: '눈밭을 위에서 내려다본 모습이에요. 두 줄은 직각으로 벌어져 있어요.',
        s: {phi: 90}, show: [], fix: 1, ui: {wait: 1}, ask: ['70 N', '70 N보다 작다', '70 N보다 크다'], ok: 1,
        a: {
          h: '50 N이에요.<br>20 N이 어디로 갔을까요?', p: ['숫자로 더하면 70 N이지만, 서로 다른 쪽으로 끌어서 다 보태지지 않아요. 각을 바꿔 보세요.', '맞아요. 서로 다른 쪽으로 끌어서 다 보태지지 않아요. 각을 바꿔 보세요.', '숫자로 더한 70 N이 가장 큰 값이에요. 다른 쪽으로 끌면 줄어들어요. 각을 바꿔 보세요.'],
          show: ['R'], ui: {sum: 1}, try: [['직각', {phi: 90}], ['같은 쪽', {phi: 0}], ['반대쪽', {phi: 180}], ['조금 벌려서', {phi: 40}]],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '이어 보기', h: '화살표 끝에 다음 화살표를<br>이으면 합력이 나와요', p: '파란 화살표를 방향과 길이 그대로 옮겨 빨간 화살표 끝에 붙여요. 처음과 끝을 이은 것이 <b>합력</b>이에요. 두 줄로 만든 평행사변형의 대각선과 같아요.',
        s: {phi: 90}, show: ['R'], lit: ['R'], fix: 1, ui: {chain: 1},
      },
      {
        k: '앞과 옆', h: '옆으로 끈 몫은 서로 지우고<br>앞으로 끈 몫만 남아요', p: '빨강도 파랑도 옆으로 24 N씩 끌어요. 방향이 반대라 사라져요. 앞으로는 18 N과 32 N, 그래서 50 N이에요.',
        s: {phi: 90}, fix: 1, ui: {part: 1},
      },
      {
        k: '벌리기', h: '빨강을 끌어서 합력을<br>가장 크게, 가장 작게 해 보세요', p: '빨간 옷을 입은 사람을 썰매 둘레로 옮겨 보세요. 아래 막대로 해도 돼요.',
        s: {phi: 90}, show: ['R'], ui: {sum: 1, k: 1, lim: 1}, need: m => m.mem.hi && m.mem.lo,
        a: {h: '똑같은 두 힘인데<br>10 N에서 70 N까지 변해요', p: '같은 쪽이면 더한 값, 반대쪽이면 뺀 값이에요. 그 사이에서는 벌릴수록 작아져요. 힘처럼 크기와 방향을 함께 말하는 양을 <b>벡터</b>라고 해요.', show: null, ui: {sum: 1, k: 1, lim: 1}},
      },
      {k: '바꿔 보기', free: 1, h: m => pull.claim(m), p: '빨간 옷을 입은 사람을 끌거나 막대를 움직여 보세요. 센 힘일수록 빨리 끌리게 그렸어요. <b>합력 = √(A² + B² + 2AB cos φ)</b>', ui: {sum: 1, part: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '세 번째 줄을 당겨<br>고리를 멈춰 보세요', p: '빨강은 오른쪽 3칸 위 1칸, 파랑은 왼쪽 1칸 위 2칸이에요. 보라색 화살표 끝을 알맞은 칸으로 끌어 보세요.',
            s: {gx: 1, gy: -2}, show: [], lit: [], fix: 1, keep: 1, ui: {grid: 1}, after: {shut: 1}, btn: '확인',
            ok: ({s}) => s.gx === -2 && s.gy === -3, yes: '맞았어요. 왼쪽 2칸, 아래 3칸이에요', yp: '가로는 3 − 1 − 2 = 0, 세로는 1 + 2 − 3 = 0이에요. 세 화살표를 이으면 처음 자리로 돌아와 닫혀요.',
            no: ({s}) => (s.gx === 2 && s.gy === 3 ? '그것은 두 힘을 합친 힘이에요. 멈추려면 그 힘을 지워야 해요.' : `세 힘을 더하면 가로 ${num(2 + s.gx)}칸, 세로 ${num(3 + s.gy)}칸이 남아요. 길이를 눈대중하지 말고 칸을 세어 보세요.`),
          },
          {
            h: '30 N과 40 N을 합쳐서<br>만들 수 없는 힘은?', p: '두 줄 사이의 각은 마음대로 바꿀 수 있어요.',
            s: {phi: 90}, show: [], lit: [], fix: 1, keep: 1, ui: {}, after: {sum: 1, lim: 1}, ask: ['5 N', '10 N', '45 N', '70 N'], ok: 0,
            yes: '맞았어요. 5 N은 만들 수 없어요', yp: '반대로 끌어도 40 − 30 = 10 N이 남아요. 합력은 두 힘의 차보다 작아질 수 없고, 합보다 커질 수 없어요.',
            why: ['', '두 사람이 정반대로 끌면 어떻게 될까요?', '직각일 때 50 N이에요. 조금 더 벌리면 어떻게 될까요?', '두 사람이 같은 쪽으로 끌면 어떻게 될까요?'],
          },
          {
            h: '방향을 따지지 않고<br>숫자만 더해도 되는 것은?', p: '두 가지를 합칠 때를 떠올려 보세요.',
            s: {phi: 90}, show: [], lit: [], fix: 1, keep: 1, ui: {bags: 1}, after: {full: 1}, ask: ['끄는 힘', '짐의 질량', '걷는 속도'], ok: 1,
            yes: '맞았어요. 질량은 그냥 더해요', yp: '질량, 시간, 에너지처럼 크기만 있는 양은 <b>스칼라</b>예요. 힘, 속도, 변위처럼 방향이 있는 양은 화살표로 이어서 더해요.',
            why: ['방금 본 썰매를 떠올려 보세요. 30 N과 40 N이 50 N이 됐어요.', '', '달리는 배 위에서 옆으로 걸으면 실제로 가는 방향이 달라져요. 방향을 빼놓을 수 있을까요?'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {d: m.mem.d || 0, ph: 0}; },
    tick(m, e) {
      const q = m.mem, p = m.s.phi;
      if (p < 3) q.hi = 1;
      if (p > 177) q.lo = 1;
      if (m.ui.wait || m.ui.grid || m.ui.bags) return;
      const v = R1(m.s) / 70 * (m.small ? 60 : 105);
      q.d = (q.d || 0) + v * e;
      q.ph = (q.ph || 0) + v * e * (m.small ? .2 : .11);
    },
    knobs(m) {
      const {ui, s} = m;
      if (ui.grid) { const G = gridAt(m); return [{id: 'g', x: G.x + s.gx * G.c, y: G.y - s.gy * G.c, r: 36}]; }
      if (!ui.k) return [];
      const G = geo1(m), a = turn(s.phi).a * RAD, L = FA * G.k + G.q;
      return [{id: 'a', x: G.hx + cos(a) * L, y: G.hy - sin(a) * L - side(m, G), r: 40}];
    },
    pull(m, id, x, y) {
      if (id === 'g') { const G = gridAt(m); m.set({gx: clamp(round((x - G.x) / G.c), -4, 4), gy: clamp(round((G.y - y) / G.c), -G.n, G.n)}); return; }
      const G = geo1(m), q = clamp(atan2(G.hy - y, x - G.hx) / RAD, 0, 180), z = y > G.hy ? (x < G.hx ? 180 : 0) : q;
      let best = 0, d = 999;
      for (let p = 0; p <= 180; p += 5) { const e = abs(turn(p).a - z); if (e < d) { d = e; best = p; } }
      m.set({phi: best}, 'phi');
    },
    draw(g, w, h, m) {
      const {s, ui, small, A, mem} = m, fs = m.fs;
      if (ui.grid) return tiles(g, w, h, m);
      const G = geo1(m), {k, hx, hy, q} = G, T = turn(s.phi), a = T.a * RAD, b = T.b * RAD, d = mem.d || 0, ph = mem.ph || 0, off = side(m, G), aw = small ? 4.5 : 7;
      snow(g, w, h, m, d);
      if (ui.bags) return scale(g, w, h, m);
      const pa = [hx + cos(a) * (FA * k + q), hy - sin(a) * (FA * k + q) - off], pb = [hx + cos(b) * (FB * k + q), hy + sin(b) * (FB * k + q) + off];
      /* 썰매 자국과 발자국 */
      const sk = small ? .55 : 1, back = A.x0 + (small ? 4 : 30);
      for (const z of [-25, 25]) {
        const t = g.createLinearGradient(back, 0, hx - 100 * sk, 0);
        t.addColorStop(0, 'rgba(150,180,206,0)');
        t.addColorStop(1, 'rgba(150,180,206,.5)');
        pen.line(g, [[back, hy + z * sk], [hx - 100 * sk, hy + z * sk]], t, 5 * sk);
      }
      const st = 30 * sk;
      for (const p of [pa, pb]) for (let i = 0; i < 14; i++) {
        const n = floor(d / st) - i, x = p[0] - (d - n * st) + 2, al = clamp((x - back) / 80, 0, 1) * (1 - i / 14);
        if (al > 0 && !ui.wait) oval(g, x, p[1] + (n % 2 ? 7 : -7) * sk, 6 * sk, 3.4 * sk, `rgba(130,162,192,${.55 * al})`);
      }
      sled(g, hx, hy, sk);
      /* 줄 */
      for (const [p, z] of [[pa, a], [pb, -b]]) { const e = 20 * G.man; pen.line(g, [[hx - 2, hy], [p[0] - cos(z) * e, p[1] + sin(z) * e]], '#9a7b52', small ? 2 : 3); }
      pen.dot(g, hx - 2, hy, small ? 3.5 : 5.5, '#5b4630');
      man(g, pa[0], pa[1], -a, G.man, RED, '#8f2418', ph);
      man(g, pb[0], pb[1], b, G.man, BLUE, '#173f85', ph + 1.6);
      if (ui.k) pen.knob(g, pa[0] + (cos(a) < -.3 ? 0 : 1) * (small ? 22 : 38), pa[1] - (small ? 12 : 20), RED, a > .1 ? PI / 2 - a : 'y', m.hot === 'a' || m.hold === 'a', small ? 9 : 12);
      /* 힘 화살표 */
      const ta = [hx + cos(a) * FA * k, hy - sin(a) * FA * k], tb = [hx + cos(b) * FB * k, hy + sin(b) * FB * k], R = T.R * k, near = off > 2;
      const chipA = () => pen.chip(g, '30 N', (hx + ta[0]) / 2 - sin(a) * (small ? 20 : 34), (hy + ta[1]) / 2 - cos(a) * (small ? 14 : 24) - off, fs, {c: RED});
      const chipB = () => pen.chip(g, '40 N', (hx + tb[0]) / 2 - sin(b) * (small ? 20 : 34), (hy + tb[1]) / 2 + cos(b) * (small ? 14 : 24) + off, fs, {c: BLUE});
      const t = still ? 9 : m.t;
      if (ui.lim) {
        for (const v of [10, 70]) { pen.line(g, [[hx + v * k, hy - 11], [hx + v * k, hy + 11]], 'rgba(160,58,148,.55)', 2.4); }
        if (abs(T.R - 70) > 6) pen.text(g, '합 70', hx + 70 * k, hy + (small ? 22 : 28), fs - 1, {c: SUM, w: 500});
        if (abs(T.R - 10) > 6) pen.text(g, '차 10', hx + 10 * k + (small ? 14 : 18), hy - (small ? 14 : 20), fs - 1, {c: SUM, w: 500});
      }
      const Rarrow = (len = R) => { if (len > 3) pen.arrow(g, hx, hy, hx + len, hy, SUM, aw + (small ? 1 : 2)); };
      const Rchip = () => pen.chip(g, `${trim(T.R, 1)} N`, max(hx + R + (small ? 24 : 38), hx + (small ? 24 : 38)), hy, fs + (small ? 1 : 3), {c: SUM, W: w});
      if (ui.chain) {
        const u = ease((t - .7) / 1.1), z = ease((t - 2) / .7), p = [mix(hx, ta[0], u), mix(hy, ta[1], u)];
        pen.arrow(g, hx, hy, ta[0], ta[1], RED, aw);
        pen.arrow(g, hx, hy, tb[0], tb[1], 'rgba(35,96,196,.35)', aw);
        if (u > 0) pen.arrow(g, p[0], p[1], p[0] + tb[0] - hx, p[1] + tb[1] - hy, BLUE, aw);
        if (z > .02) Rarrow(R * z);
        chipA();
        chipB();
        if (z > .98) { pen.line(g, [tb, [hx + R, hy]], 'rgba(194,58,43,.5)', 2.4, [6, 6]); Rchip(); }
        return;
      }
      if (ui.part) {
        /* 앞으로 끈 몫과 옆으로 끈 몫 */
        const xa = ta[0], xb = tb[0], gap = small ? 4 : 6;
        for (const [p, x, c] of [[ta, xa, RED], [tb, xb, BLUE]]) {
          pen.arrow(g, hx, hy, p[0], p[1], c, aw);
          if (abs(p[1] - hy) > 8) {
            pen.arrow(g, x, hy, x, p[1] + (p[1] < hy ? 8 : -8), GREY, aw - (small ? 1 : 2));
            pen.line(g, [[hx, p[1]], p], 'rgba(100,115,130,.35)', 1.6, [4, 5]);
          }
        }
        const u = ui.sum ? 1 : ease((t - 1) / 1), sx = hx + (xa - hx) * u;
        pen.arrow(g, hx, hy - gap, xa, hy - gap, RED, aw - 1);
        pen.arrow(g, sx, hy + gap, sx + xb - hx, hy + gap, BLUE, aw - 1);
        if (!ui.sum && abs(ta[1] - hy) > 30) {
          const v = trim(FA * sin(a), 1) + ' N';
          pen.chip(g, `옆으로 ${v}`, xa + (small ? 38 : 62), (hy + ta[1]) / 2 - (small ? 2 : 0), fs - 1, {c: '#4c5a66', W: w});
          pen.chip(g, `옆으로 ${v}`, xb + (small ? 40 : 64), (hy + tb[1]) / 2 + (small ? 4 : 8), fs - 1, {c: '#4c5a66', W: w});
        }
        chipA();
        chipB();
        if (u > .98) Rchip();
        return;
      }
      pen.arrow(g, hx, hy - (near ? off : 0), ta[0], ta[1] - (near ? off : 0), RED, aw);
      pen.arrow(g, hx, hy + (near ? off : 0), tb[0], tb[1] + (near ? off : 0), BLUE, aw);
      if (ui.sum) {
        if (s.phi > 4 && s.phi < 176) { pen.line(g, [ta, [hx + R, hy]], 'rgba(35,96,196,.5)', 2.4, [6, 6]); pen.line(g, [tb, [hx + R, hy]], 'rgba(194,58,43,.5)', 2.4, [6, 6]); }
        Rarrow();
        Rchip();
      }
      chipA();
      chipB();
    },
  };
  /* 거의 나란히 끌 때 두 사람이 겹치지 않게 벌리는 거리 */
  function side(m, G) { return (m.small ? 13 : 25) * (1 - ease((m.s.phi - 4) / 42)); }

  /* 모눈 바닥의 고리 */
  function gridAt(m) {
    const {w, h, A, small} = m, y0 = small ? 4 : A.y0, n = small ? 3 : 4, c = min((h - y0 - 12) / (n * 2 + .6), (w - A.x0 - 24) / 9);
    return {c, n, x: A.x0 + (w - A.x0) / 2, y: y0 + (h - y0) / 2};
  }
  function tiles(g, w, h, m) {
    const {s, A, small, ui} = m, fs = m.fs, G = gridAt(m), {c, n, x, y} = G, aw = small ? 5 : 8, P = (a, b) => [x + a * c, y - b * c];
    pen.fade(g, 0, 0, w, h, '#f7fbfe', '#e3eef7');
    g.save();
    g.shadowColor = 'rgba(60,90,120,.2)';
    g.shadowBlur = 12;
    pen.box(g, x - 4.4 * c, y - (n + .3) * c, 8.8 * c, (n * 2 + .6) * c, 10, '#fff');
    g.restore();
    for (let i = -4; i <= 4; i++) pen.line(g, [P(i, -n), P(i, n)], i ? '#d8e2ea' : '#aebcc8', i ? 1.4 : 2);
    for (let i = -n; i <= n; i++) pen.line(g, [P(-4, i), P(4, i)], i ? '#d8e2ea' : '#aebcc8', i ? 1.4 : 2);
    if (ui.shut) {
      pen.arrow(g, ...P(3, 1), ...P(2, 3), 'rgba(35,96,196,.45)', aw - 1);
      pen.arrow(g, ...P(2, 3), ...P(0, 0), 'rgba(160,58,148,.45)', aw - 1);
    }
    pen.arrow(g, x, y, ...P(3, 1), RED, aw);
    pen.arrow(g, x, y, ...P(-1, 2), BLUE, aw);
    pen.arrow(g, x, y, ...P(s.gx, s.gy), SUM, aw);
    g.beginPath();
    g.arc(x, y, small ? 7 : 11, 0, 7);
    g.strokeStyle = '#5b6873';
    g.lineWidth = small ? 4 : 6;
    g.stroke();
    pen.text(g, '빨강', ...P(3.05, .55), fs, {c: RED, w: 600});
    pen.text(g, '파랑', ...P(-1.6, 1.75), fs, {c: BLUE, w: 600});
    const [kx, ky] = P(s.gx, s.gy);
    if (!ui.shut) pen.knob(g, kx, ky, SUM, 'x', m.hot === 'g' || m.hold === 'g', small ? 11 : 14);
    else pen.text(g, '세 번째 줄', kx - (small ? 8 : 14), ky - (small ? 2 : 4), fs, {al: 'right', c: SUM, w: 600});
  }
  /* 저울에 올린 짐 두 개 */
  function scale(g, w, h, m) {
    const {A, small, ui} = m, k = small ? .62 : 1.15, x = A.x0 + (w - A.x0) / 2, y = h * (small ? .8 : .78);
    at(g, x, y, 0, k, () => {
      oval(g, 0, 52, 170, 12, 'rgba(60,90,120,.14)');
      pen.box(g, -120, 0, 240, 50, 12, '#54636f');
      pen.box(g, -150, -14, 300, 16, 8, '#8796a3');
      pen.box(g, -48, 9, 96, 32, 6, '#e8f2ea');
      pen.text(g, ui.full ? '5 kg' : '? kg', 0, 26, 21, {halo: 0, w: 600, c: '#23303b'});
      for (const [q, c, t, H] of [[-62, '#d9a03a', '2 kg', 84], [62, '#c77f45', '3 kg', 108]]) {
        g.beginPath();
        g.moveTo(q - 42, -14);
        g.quadraticCurveTo(q - 56, -H * .55, q - 14, -H);
        g.lineTo(q + 14, -H);
        g.quadraticCurveTo(q + 56, -H * .55, q + 42, -14);
        g.closePath();
        g.fillStyle = c;
        g.fill();
        pen.line(g, [[q - 15, -H + 3], [q + 15, -H + 3]], '#7a5426', 6);
        pen.area(g, [[q - 13, -H], [q - 20, -H - 16], [q, -H - 10], [q + 20, -H - 16], [q + 13, -H]], c);
        pen.text(g, t, q, -H * .42, 20, {halo: 0, c: '#fff', w: 600});
      }
    });
  }

  /* ── 2. 두 줄에 매단 화분 ── */
  const H2 = s => M.hang(2, s.a, s.b), up1 = s => H2(s).T1 * cos(s.a * RAD), up2 = s => H2(s).T2 * cos(s.b * RAD);
  const geo2 = m => {
    const {w, h, A, small, ui} = m, y0 = A.y0 + (small ? 4 : 22), cut = ui.tri ? (small ? .6 : .64) : 1, W = (w - A.x0 - (small ? 16 : 60)) * cut, half = min(W / 2, small ? 176 : 330), cx = A.x0 + (small ? 8 : 26) + (ui.tri ? half : (w - A.x0 - (small ? 16 : 52)) / 2);
    const yt = y0 + (small ? 12 : 20), pot = small ? 80 : 150, ky = h - (small ? 12 : 30) - pot;
    return {cx, half, yt, ky, xl: cx - half, xr: cx + half, k: (small ? 2.55 : 4.7) * (ui.tri ? .92 : 1), pot, y0};
  };
  const end2 = (G, a, d) => { const L = min((G.ky - G.yt) / cos(a * RAD), (G.half - 8) / sin(a * RAD)); return [G.cx + d * L * sin(a * RAD), G.ky - L * cos(a * RAD), L]; };
  const garden = (g, w, h, m, G) => {
    const {small, A} = m, yb = h - (small ? 10 : 26);
    pen.fade(g, 0, 0, w, h, '#d6eafa', '#f4faf4');
    g.fillStyle = '#cfe3c4';
    g.beginPath();
    g.moveTo(0, yb - h * .08);
    g.bezierCurveTo(w * .3, yb - h * .2, w * .55, yb - h * .02, w, yb - h * .16);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    g.fillStyle = '#b7d3a4';
    g.fillRect(0, yb, w, h - yb);
    /* 나무 틀 */
    const t = small ? 9 : 16;
    for (const x of [G.xl - t, G.xr]) { pen.box(g, x, G.yt - t, t, yb - G.yt + t + 4, 3, '#b98350'); pen.box(g, x, G.yt - t, t * .35, yb - G.yt + t + 4, 2, 'rgba(255,255,255,.22)'); }
    pen.box(g, G.xl - t * 2, G.yt - t, G.half * 2 + t * 4, t, 4, '#a87242');
    pen.box(g, G.xl - t * 2, G.yt - t, G.half * 2 + t * 4, t * .35, 3, 'rgba(255,255,255,.25)');
  };
  const pot = (g, x, y, s) => at(g, x, y, 0, s, () => {
    pen.line(g, [[0, 0], [-34, 78]], '#8a7a62', 2.4);
    pen.line(g, [[0, 0], [34, 78]], '#8a7a62', 2.4);
    for (let i = 0; i < 9; i++) {
      const a = -PI / 2 + (i - 4) * .33, L = 38 + (i % 3) * 8, x1 = cos(a) * L * 1.05, y1 = 76 + sin(a) * L;
      g.beginPath();
      g.moveTo(0, 78);
      g.quadraticCurveTo(x1 * .4 - 7, y1 + 8, x1, y1);
      g.quadraticCurveTo(x1 * .6 + 8, y1 + 16, 0, 78);
      g.fillStyle = i % 2 ? '#5d9a58' : '#79b26b';
      g.fill();
    }
    for (const [a, b, c] of [[-26, 48, '#f0a2b8'], [2, 34, '#fff'], [28, 50, '#f3c34f'], [-6, 58, '#e8839f']]) {
      for (let i = 0; i < 5; i++) pen.dot(g, a + cos(i * 1.257) * 5, b + sin(i * 1.257) * 5, 4.2, c);
      pen.dot(g, a, b, 3, '#d98a1d');
    }
    pen.area(g, [[-38, 78], [38, 78], [27, 134], [-27, 134]], '#cd6f43');
    pen.area(g, [[-38, 78], [-26, 78], [-19, 134], [-27, 134]], 'rgba(255,255,255,.18)');
    pen.box(g, -42, 72, 84, 13, 4, '#dc8357');
  });
  const hang = {
    k: '매달기', nick: '두 줄에 매단 화분',
    s: {a: 60, b: 60}, b: {a: 60, b: 60}, act: 'a', cols: '1.1fr 1fr 1.2fr',
    n: {
      a: {i: 1, at: [0, 0], n: '왼쪽 줄이 누운 각', u: '°', min: 10, max: 75, step: 5, c: RED},
      b: {i: 1, at: [0, 1], n: '오른쪽 줄이 누운 각', u: '°', min: 10, max: 75, step: 5, c: BLUE},
      T1: {at: [1, 0], n: '왼쪽 줄이 당기는 힘', u: 'N', d: 1, c: RED, f: s => H2(s).T1, x0: 10, lo: () => 0, hi: () => 41},
      T2: {at: [1, 1], n: '오른쪽 줄이 당기는 힘', u: 'N', d: 1, c: BLUE, f: s => H2(s).T2, x0: 10, lo: () => 0, hi: () => 41},
      U: {at: [2, .5], n: '화분을 위로 받치는 힘', u: 'N', c: SUM, f: s => round((up1(s) + up2(s)) * 1e6) / 1e6, tag: () => '무게와 같아요', e: s => `${tint(RED, trim(up1(s), 1))} + ${tint(BLUE, trim(up2(s), 1))}`, x0: 10, lo: () => 0, hi: () => 41},
    },
    l: [['a', 'T1', '눕힐수록 세게'], ['b', 'T2'], ['T1', 'U', '위로 당긴 몫만 들어요'], ['T2', 'U']],
    claim(m) {
      const {s} = m, q = H2(s), a = trim(q.T1, 1), b = trim(q.T2, 1);
      if (abs(q.T1 - q.T2) < .05) return `두 줄이 ${a} N씩 당겨요.<br>숫자로 더하면 ${trim(q.T1 + q.T2, 1)} N이에요`;
      return `더 선 ${q.T1 > q.T2 ? '왼쪽' : '오른쪽'} 줄이<br>${q.T1 > q.T2 ? a : b} N으로 더 세게 당겨요`;
    },
    steps: [
      {
        k: '예상', h: '20 N인 화분을 두 줄로 들면<br>한 줄은 몇 N으로 당길까요?', p: '두 줄은 똑바로 선 세로선에서 60°씩 벌어져 있어요.',
        s: {a: 60, b: 60}, show: [], fix: 1, ui: {hide: 1, ang: 1}, ask: ['10 N', '20 N', '40 N'], ok: 1,
        a: {h: '한 줄이 20 N씩이에요.<br>혼자 들 때와 똑같아요', p: ['둘이 나눠 드니 절반일 것 같지요. 그런데 저울 두 개가 모두 20 N을 가리켜요.', '맞아요. 둘이 나눠 드는데도 저울 두 개가 모두 20 N을 가리켜요.', '그만큼은 아니에요. 그래도 둘이 나눠 드는데 저울이 20 N씩 가리켜요.'], show: ['T1', 'T2'], ui: {F: 1}},
        go: '왜 그럴까요?',
      },
      {
        k: '위와 옆', h: '옆으로 당긴 힘은<br>화분을 들지 못해요', p: '한 줄이 20 N으로 당겨도 위로는 10 N뿐이에요. 옆으로 당긴 17.3 N은 두 줄이 서로 지워요. 위로 10 N씩, 합쳐서 20 N이에요.',
        s: {a: 60, b: 60}, fix: 1, ui: {comp: 1},
      },
      {
        k: '눕히기', h: m => `${num(m.s.a)}°로 눕히면<br>${trim(H2(m.s).T1, 1)} N이나 당겨야 해요`, p: '줄이 누울수록 위로 가는 몫이 작아져서 더 세게 당겨야 해요. 팽팽한 빨랫줄에 젖은 옷 한 벌만 걸어도 줄이 크게 처지는 까닭이에요.',
        s: {a: 75, b: 75}, fix: 1, ui: {comp: 1, lay: 1},
      },
      {
        k: '이어 보기', h: '멈춰 있는 물체는<br>화살표를 이으면 닫혀요', p: '왼쪽 줄 30°, 오른쪽 줄 60°예요. 무게와 두 힘을 이으면 처음 자리로 돌아와요. 남는 힘이 없다는 뜻이에요.',
        s: {a: 30, b: 60}, b: {a: 30, b: 60}, show: ['T1', 'T2'], fix: 1, ui: {F: 1, tri: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => hang.claim(m), p: '줄 끝의 고리를 끌어 옮겨 보세요. 어떻게 매달아도 위로 받치는 힘은 무게와 같은 20 N이에요.', s: {a: 45, b: 45}, ui: {F: 1, comp: 1, k: 1, ang: 1}},
      {
        k: '문제', tasks: [
          {
            h: '왼쪽 줄은 몇 N으로<br>당기고 있을까요?', p: '2 kg인 화분(무게 20 N)이 직각으로 벌어진 두 줄에 매달려 있어요. 왼쪽 줄은 세로선과 30°예요. cos 30°는 약 0.87이에요.',
            s: {a: 30, b: 60}, show: [], fix: 1, ui: {hide: 1, ang: 1}, after: {hide: 0, F: 1, tri: 1, ang: 0}, ask: ['10 N', '약 17.3 N', '20 N'], ok: 1,
            yes: '맞았어요. 약 17.3 N이에요', yp: '세 힘을 이으면 빗변이 20 N인 직각삼각형이에요. 왼쪽은 20 × cos 30° = 17.3 N, 오른쪽은 20 × sin 30° = 10 N이에요.',
            why: ['그것은 더 누운 오른쪽 줄의 힘이에요. 세로에 가까운 줄이 더 많이 들어요.', '', '오른쪽 줄도 조금은 들고 있어요. 그만큼 왼쪽 줄은 덜 당겨도 돼요.'],
          },
          {
            h: '오른쪽 줄을 가장 약하게<br>당기는 자리를 찾아보세요', p: '왼쪽 줄은 30°로 묶어 두었어요. 오른쪽 줄의 고리를 옮기고 확인을 눌러 보세요.',
            s: {a: 30, b: 20}, b: {a: 30, b: 20}, act: 'b', show: ['T2'], fix: ['a'], ui: {F: 1, k: 2}, btn: '여기예요', after: {tri: 1, k: 0},
            ok: m => abs(m.s.b - 60) < 2, yes: '맞았어요. 두 줄이 직각일 때예요', yp: '60°로 눕히면 왼쪽 줄과 직각이 되고 10 N이면 돼요. 더 세우거나 더 눕히면 힘이 커져요.',
            no: ({s}) => `지금은 ${num(H2(s).T2, 1)} N이에요. ${s.b < 60 ? '조금 더 눕히면' : '조금 더 세우면'} 어떻게 될까요?`,
          },
          {
            h: '두 줄의 힘을 숫자로 더하면<br>왜 무게보다 클까요?', p: '30°와 60°로 매달면 17.3 N과 10 N, 더하면 27.3 N이에요. 무게는 20 N이에요.',
            s: {a: 30, b: 60}, show: ['T1', 'T2'], lit: ['T1', 'T2'], fix: 1, ui: {F: 1}, after: {comp: 1}, ask: ['줄에도 무게가 있어서', '옆으로 당긴 몫이 서로 지워져서', '매달면 화분이 무거워져서'], ok: 1,
            yes: '맞았어요.<br>옆으로 당긴 몫이 지워져요', yp: '위로 당긴 몫만 더하면 15 + 5 = 20 N이에요. 옆으로는 8.7 N씩 반대로 당겨 사라져요.',
            why: ['줄은 아주 가벼워서 무게를 0으로 보았어요.', '', '화분의 무게는 어떻게 매달아도 20 N 그대로예요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const {ui, s} = m, G = geo2(m), out = [];
      if (!ui.k) return out;
      for (const [id, a, d] of [['a', s.a, -1], ['b', s.b, 1]]) if (ui.k === 1 || id === 'b') { const p = end2(G, a, d); out.push({id, x: p[0], y: p[1], r: 40}); }
      return out;
    },
    pull(m, id, x, y) {
      const G = geo2(m), d = id === 'a' ? -1 : 1, a = atan2((x - G.cx) * d, G.ky - y) / RAD;
      m.set({[id]: clamp(round(a / 5) * 5, 10, 75)}, id);
    },
    draw(g, w, h, m) {
      const {s, ui, small, A} = m, fs = m.fs, G = geo2(m), {cx, ky, k} = G, q = H2(s), sw = still ? 0 : sin(m.t * 1.5) * .012, aw = small ? 5 : 8, ps = G.pot / 142;
      garden(g, w, h, m, G);
      const t = still ? 9 : m.t, tr = ui.tri ? ease((t - .8) / 1.2) : 0;
      /* 세로선과 벌어진 각 */
      if (ui.ang || ui.comp) pen.line(g, [[cx, G.yt + 2], [cx, ky]], 'rgba(60,80,100,.45)', 2, [5, 6]);
      const ropes = [[s.a, -1, RED, q.T1, 'a'], [s.b, 1, BLUE, q.T2, 'b']], gs = small ? .62 : 1;
      for (const [a, d, c, T] of ropes) {
        const [x, y, L] = end2(G, a, d), u = [d * sin(a * RAD), -cos(a * RAD)];
        pen.line(g, [[cx, ky], [x, y]], '#8a7a62', small ? 2.4 : 3.4);
        pen.dot(g, x, y, small ? 4 : 6, '#5b6873');
        const gx = x - u[0] * (small ? 34 : 56), gy = y - u[1] * (small ? 34 : 56);
        gauge(g, gx, gy, atan2(-u[1], -u[0]) + (d < 0 ? 0 : PI), gs, ui.hide ? 0 : T, 40, c);
        if (ui.ang) {
          const r = small ? 34 : 58;
          g.beginPath();
          g.arc(cx, ky, r, d < 0 ? -PI / 2 - a * RAD : -PI / 2, d < 0 ? -PI / 2 : -PI / 2 + a * RAD);
          g.strokeStyle = '#46586a';
          g.lineWidth = 2;
          g.stroke();
          const z = a * RAD / 2, r2 = r + (small ? 15 : 22);
          pen.text(g, `${num(a)}°`, cx + d * sin(z) * r2, ky - cos(z) * r2, fs, {w: 600, c: '#33424f'});
        }
        if (ui.hide || tr < .3) {
          const nx = d * cos(a * RAD), ny = sin(a * RAD), o = small ? 19 : 31;
          pen.chip(g, ui.hide ? '? N' : `${trim(T, 1)} N`, gx + nx * o * 1.35, gy + ny * o, fs + (small ? 0 : 1), {c, W: w});
        }
      }
      pot(g, cx, ky, ps);
      pen.dot(g, cx, ky, small ? 4 : 6.5, '#46586a');
      /* 힘 화살표. 이어 보기에서는 옆으로 옮겨 삼각형을 만든다 */
      if (ui.F || ui.comp) {
        const f = [[-sin(s.a * RAD) * q.T1, -cos(s.a * RAD) * q.T1], [sin(s.b * RAD) * q.T2, -cos(s.b * RAD) * q.T2]], wy = ky + 100 * ps, z = [[cx, ky], [cx, ky], [cx, wy]];
        const kt = min(small ? 4.4 : 8.6, (h - G.yt - (small ? 60 : 130)) / 20), ox = G.xr + (w - G.xr) * (small ? .5 : .56), oy = G.yt + (small ? 14 : 30);
        /* 무게(아래) → 오른쪽 줄 → 왼쪽 줄 차례로 잇는다 */
        const p0 = [ox, oy], p1 = [ox, oy + 20 * kt], p2 = [p1[0] + f[1][0] * kt, p1[1] + f[1][1] * kt], kk = mix(k, kt, tr);
        const put = (i, from, to, v, c, txt, lx, ly) => {
          const x = mix(from[0], to[0], tr), y = mix(from[1], to[1], tr);
          if (tr > 0) pen.arrow(g, from[0], from[1], from[0] + v[0] * k, from[1] + v[1] * k, c + '40', aw);
          pen.arrow(g, x, y, x + v[0] * kk, y + v[1] * kk, c, aw);
          if (tr > .9) pen.chip(g, txt, x + v[0] * kk / 2 + lx, y + v[1] * kk / 2 + ly, fs, {c, W: w});
        };
        if (ui.tri) {
          if (tr > .02) { g.save(); g.globalAlpha = tr; pen.box(g, G.xr + (small ? 14 : 36), G.yt - (small ? 4 : 6), w - G.xr - (small ? 18 : 50), 20 * kt + (small ? 36 : 70), 12, 'rgba(255,255,255,.82)'); g.restore(); }
          put(2, z[2], p0, [0, 20], '#46586a', '20 N', small ? -20 : -34, 0);
          put(1, z[1], p1, f[1], BLUE, `${trim(q.T2, 1)} N`, small ? 14 : 34, small ? 16 : 20);
          put(0, z[0], p2, f[0], RED, `${trim(q.T1, 1)} N`, small ? 18 : 40, small ? -12 : -12);
        } else {
          for (const [i, c] of [[0, RED], [1, BLUE]]) pen.arrow(g, cx, ky, cx + f[i][0] * k, ky + f[i][1] * k, c, aw);
          if (!ui.comp || ui.F) { pen.arrow(g, cx, wy, cx, min(wy + 20 * k * (small ? .5 : .62), h - 4), '#46586a', aw); pen.chip(g, '무게 20 N', cx + (small ? 44 : 74), wy + (small ? 14 : 34), fs, {c: '#33424f'}); }
        }
        if (ui.comp) {
          for (const [i, c, d] of [[0, RED, -1], [1, BLUE, 1]]) {
            const X = cx + f[i][0] * k, Y = ky + f[i][1] * k, up = -f[i][1], sd = abs(f[i][0]);
            pen.arrow(g, cx, ky, X, ky, GREY, aw - 2);
            pen.arrow(g, X, ky, X, Y + (up * k > 20 ? 5 : 0), c, aw - 2);
            if (sd * k > (small ? 40 : 60)) pen.text(g, `${trim(sd, 1)} N`, cx + d * sd * k * .6, ky + (small ? 13 : 19), fs, {c: '#4c5a66', w: 600});
            pen.text(g, `위로 ${trim(up, 1)} N`, X + d * (small ? 2 : 8), ky + (small ? 13 : 19) + (sd * k > (small ? 90 : 120) || sd * k <= (small ? 40 : 60) ? 0 : small ? 15 : 20), fs, {c, w: 600, al: d < 0 ? 'right' : 'left'});
          }
        }
      }
      if (ui.k) for (const n of hang.knobs(m)) pen.knob(g, n.x, n.y, n.id === 'a' ? RED : BLUE, (n.id === 'a' ? s.a : s.b) > 45 ? 'y' : 'x', m.hot === n.id || m.hold === n.id, small ? 10 : 13);
    },
  };

  /* ── 3. 비탈에 선 썰매 ── */
  const W3 = 20, F3 = s => (s.how ? M.inclineHeld(2, s.th).F : M.incline(2, s.th).along), N3 = s => (s.how ? M.inclineHeld(2, s.th).N : M.incline(2, s.th).N);
  const geo3 = m => {
    const {w, h, A, small, s} = m, yb = h - (small ? 16 : 34), H = yb - A.y0 - (small ? 26 : 46), L = min(H / sin(50 * RAD), (w - A.x0) * (small ? .92 : .8)), x0 = A.x0 + (small ? w * .2 : 44), t = s.th * RAD;
    const T = [x0 + L * cos(t), yb - L * sin(t)], q = small ? .6 : .5, c = [x0 + L * q * cos(t), yb - L * q * sin(t)];
    return {x0, yb, L, t, T, c, k: small ? 3.1 : 6.2, sz: small ? .6 : 1.08};
  };
  const toboggan = (g, x, y, a, s) => at(g, x, y, a, s, () => {
    g.beginPath();
    g.moveTo(46, -3);
    g.lineTo(-40, -3);
    g.quadraticCurveTo(-58, -4, -58, -20);
    g.strokeStyle = '#8f2f22';
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.stroke();
    for (const q of [-30, 0, 30]) pen.line(g, [[q, -4], [q, -16]], '#8f2f22', 4);
    pen.box(g, -46, -21, 92, 7, 3, '#d5543f');
    pen.box(g, -26, -48, 50, 27, 4, '#e9c25d');
    pen.line(g, [[-1, -48], [-1, -21]], '#fff', 5);
    pen.line(g, [[-26, -35], [24, -35]], '#fff', 4);
  });
  /* 두 손으로 수평하게 미는 아이. land(x) 는 그 자리의 눈 높이 */
  const kid = (g, x, y, z, land) => {
    const sx = x - 60 * z, hip = [sx - 17 * z, y + 47 * z], leg = 32 * z;
    const limb = (fx, c) => {
      const f = [fx, land(fx) - 4 * z], D = max(1, hypot(f[0] - hip[0], f[1] - hip[1])), q = min(D, leg * 2) / 2, o = Math.sqrt(max(0, leg * leg - q * q)), n = [(f[1] - hip[1]) / D, -(f[0] - hip[0]) / D];
      pen.line(g, [hip, [(hip[0] + f[0]) / 2 + n[0] * o, (hip[1] + f[1]) / 2 + n[1] * o], f], c, 13 * z);
      pen.line(g, [[f[0] - 5 * z, f[1]], [f[0] + 11 * z, f[1]]], '#4a3b30', 9 * z);
    };
    limb(hip[0] - 34 * z, '#33475c');
    pen.line(g, [[sx + 2 * z, y + 5 * z], [x - 6 * z, y + 3 * z]], '#2c619f', 11 * z);
    limb(hip[0] + 6 * z, '#3f566d');
    pen.line(g, [hip, [sx, y + 6 * z]], '#3a78c0', 25 * z);
    pen.line(g, [[sx, y + 3 * z], [x - 7 * z, y - 2 * z]], '#3a78c0', 12 * z);
    pen.dot(g, x - 5 * z, y - 1 * z, 7.5 * z, '#e2574a');
    pen.line(g, [[sx - 1 * z, y - 12 * z], [sx + 7 * z, y - 9 * z]], '#e2574a', 9 * z);
    pen.dot(g, sx + 9 * z, y - 26 * z, 15 * z, '#f2c9a4');
    g.beginPath();
    g.arc(sx + 8 * z, y - 29 * z, 16 * z, PI * .98, PI * 2.02);
    g.fillStyle = '#e2574a';
    g.fill();
    pen.line(g, [[sx - 7 * z, y - 29 * z], [sx + 24 * z, y - 29 * z]], '#fff', 5 * z);
    pen.dot(g, sx + 6 * z, y - 46 * z, 5 * z, '#fff');
    pen.dot(g, sx + 17 * z, y - 23 * z, 1.8 * z, '#3b2f28');
  };
  const slope = {
    k: '나누기', nick: '비탈에 선 썰매',
    s: {th: 30, how: 0}, b: {th: 30, how: 0}, act: 'th', cols: '1fr 1.55fr',
    n: {
      th: {i: 1, at: [0, 0], n: '비탈의 각', u: '°', min: 10, max: 50, step: 5, c: '#3a4a58'},
      how: {i: 1, at: [0, 1], n: '붙잡는 방향', opts: ['비탈 쪽', '수평'], c: C.orange, t: C.orangeT},
      F: {at: [1, 0], n: '붙잡는 데 드는 힘', u: 'N', d: 1, c: C.orange, t: C.orangeT, f: F3, e: s => (s.how ? `20 N × tan ${num(s.th)}°` : `20 N × sin ${num(s.th)}°`), lo: () => 0, hi: () => 26},
      N: {at: [1, 1], n: '비탈이 받치는 힘', u: 'N', d: 1, c: BLUE, f: N3, e: s => (s.how ? `20 N ÷ cos ${num(s.th)}°` : `20 N × cos ${num(s.th)}°`), lo: () => 0, hi: () => 34},
    },
    l: [['th', 'F', '가파를수록 커져요'], ['th', 'N'], ['how', 'F'], ['how', 'N', '방향에 따라 달라요']],
    claim(m) {
      const {s} = m, f = trim(F3(s), 1), n = trim(N3(s), 1);
      return s.how ? `수평으로 밀면 비탈이<br>무게보다 센 ${n} N으로 받쳐요` : `${num(s.th)}° 비탈에서는<br>${f} N으로 붙잡을 수 있어요`;
    },
    steps: [
      {
        k: '예상', h: '들어 올리면 20 N인 썰매,<br>비탈에서는 몇 N일까요?', p: '30° 비탈에서 줄로 붙잡고 있어요. 줄은 비탈과 나란하고, 눈이 미끄러워 마찰은 없다고 보아요.',
        s: {th: 30, how: 0}, show: [], fix: 1, ui: {hide: 1}, ask: ['20 N', '20 N보다 작다', '20 N보다 크다'], ok: 1,
        a: {h: '절반인 10 N이면 돼요', p: ['중력 20 N이 모두 썰매를 끌어내리지는 않아요. 비탈도 썰매를 받쳐 주거든요.', '맞아요. 중력 20 N 가운데 일부는 비탈이 받쳐 줘요.', '비탈이 썰매를 받쳐 주니까 들 때보다 힘이 덜 들어요.'], show: ['F'], ui: {hold: 1}},
        go: '왜 그럴까요?',
      },
      {
        k: '나누기', h: '중력 하나를<br>두 방향으로 나눠 보아요', p: '비탈을 따라 끄는 몫이 10 N, 비탈을 누르는 몫이 17.3 N이에요. 줄은 끄는 몫을, 비탈은 누르는 몫을 버텨요.',
        s: {th: 30, how: 0}, fix: 1, ui: {split: 1},
      },
      {
        k: '가파르게', h: '가파를수록 끄는 몫은 커지고<br>누르는 몫은 작아져요', p: '눈 언덕 꼭대기를 끌어 기울여 보세요. 평평하면 모두 누르는 몫이고, 벽처럼 서면 모두 끄는 몫이에요.',
        s: {th: 50, how: 0}, fix: ['how'], ui: {split: 1, k: 1},
      },
      {
        k: '놓으면', h: '줄을 놓으면<br>끄는 몫만 남아 미끄러져요', p: '누르는 17.3 N은 비탈이 받쳐서 지워요. 남은 10 N이 썰매를 비탈 아래로 끌어요. 움직임은 느리게 보여 줘요.',
        s: {th: 30, how: 0}, show: ['N'], lit: ['th', 'N'], fix: 1, ui: {go: 1, split: 1},
      },
      {
        k: '수평으로', h: '옆에서 수평으로 밀면<br>비탈도 더 세게 눌려요', p: '수평으로 민 힘의 일부가 썰매를 비탈에 대고 눌러요. 그래서 비탈이 받치는 힘이 17.3 N에서 23.1 N으로 커져요. 무게보다도 커요.',
        s: {th: 30, how: 1}, act: 'how', fix: ['th'], ui: {hold: 1, tri: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => slope.claim(m), p: m => (m.s.how ? '세 힘을 이으면 받치는 힘이 빗변인 직각삼각형이에요. <b>F = mg tan θ</b>, <b>N = mg ÷ cos θ</b>' : '언덕 꼭대기를 끌거나 붙잡는 방향을 바꿔 보세요. <b>F = mg sin θ</b>, <b>N = mg cos θ</b>'), ui: {hold: 1, tri: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '수평으로 밀어 세운 썰매예요.<br>세 힘 가운데 가장 큰 것은?', p: '무게, 미는 힘, 비탈이 받치는 힘을 견주어 보세요. 비탈의 각은 30°예요.',
            s: {th: 30, how: 1}, show: [], fix: 1, ui: {hide: 1}, after: {hide: 0, hold: 1, tri: 1}, ask: ['무게', '미는 힘', '비탈이 받치는 힘'], ok: 2,
            yes: '맞았어요.<br>받치는 힘 23.1 N이에요', yp: '세 힘을 이으면 받치는 힘이 빗변이에요. mg cos θ = 17.3 N은 줄로 붙잡거나 그냥 놓았을 때의 값이에요. 수평으로 밀면 N = mg ÷ cos θ예요.',
            why: ['비탈은 무게와 미는 힘을 함께 버텨야 해요.', '30°에서는 11.5 N이에요. 무게 20 N보다도 작아요.', ''],
          },
          {
            h: '수평으로 미는 힘이<br>무게와 같아지는 비탈은?', p: '언덕 꼭대기를 끌어 각을 맞추고 확인을 눌러 보세요.',
            s: {th: 20, how: 1}, b: {th: 20, how: 1}, show: [], fix: ['how'], ui: {hide: 1, k: 1}, btn: '확인', after: {hide: 0, hold: 1, tri: 1, k: 0},
            ok: m => abs(m.s.th - 45) < 1, yes: '맞았어요. 45°예요', yp: '무게와 미는 힘이 직각을 이루는 두 변이에요. 45°면 두 변의 길이가 같아져서 20 N으로 밀어야 해요.',
            no: ({s}) => `그 비탈에서는 ${num(F3(s), 1)} N으로 밀어야 해요. ${F3(s) < 20 ? '더 가파르게' : '더 완만하게'} 해 보세요.`,
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo3(m); return [{id: 'th', x: G.T[0], y: G.T[1], r: 44}]; },
    pull(m, id, x, y) { const G = geo3(m); m.set({th: clamp(round(atan2(G.yb - y, x - G.x0) / RAD / 5) * 5, 10, 50)}, 'th'); },
    draw(g, w, h, m) {
      const {s, ui, small, A} = m, fs = m.fs, G = geo3(m), {x0, yb, L, t, T, k, sz} = G, aw = small ? 5 : 8, ux = cos(t), uy = -sin(t), nx = -sin(t), ny = -cos(t);
      pen.fade(g, 0, 0, w, h, '#cfe5f8', '#f3f9fd');
      /* 먼 산과 언덕 */
      g.fillStyle = '#dcebf6';
      g.beginPath();
      g.moveTo(0, yb);
      g.bezierCurveTo(w * .2, yb - h * .2, w * .4, yb - h * .05, w * .55, yb - h * .2);
      g.bezierCurveTo(w * .7, yb - h * .34, w * .9, yb - h * .2, w, yb - h * .36);
      g.lineTo(w, h);
      g.lineTo(0, h);
      g.fill();
      if (!small || s.th < 40) for (const [q, z] of [[.3, 1], [.62, .8]]) {
        const X = T[0] + (w - T[0]) * q + 20, r = (small ? 13 : 24) * z;
        if (X < w - 6) for (const [d, c] of [[0, '#5f9478'], [1, '#76a98b'], [2, '#92bfa3']]) pen.area(g, [[X - r * (1 - d * .22), T[1] - r * (.4 + d * .75)], [X + r * (1 - d * .22), T[1] - r * (.4 + d * .75)], [X, T[1] - r * (1.7 + d * .72)]], c);
        if (X < w - 6) pen.box(g, X - 3, T[1] - r * .5, 6, r * .5 + 3, 1, '#7a5a3a');
      }
      const hill = [[0, yb], [x0, yb], T, [w, T[1] - 4], [w, h], [0, h]];
      const f = g.createLinearGradient(0, T[1], 0, h);
      f.addColorStop(0, '#ffffff');
      f.addColorStop(1, '#dfeaf4');
      pen.area(g, hill, f);
      pen.line(g, [[0, yb], [x0, yb], T, [w, T[1] - 4]], '#a9c1d6', 2.5);
      /* 각 */
      const r = small ? 34 : 60;
      pen.line(g, [[x0, yb], [x0 + r * 1.7, yb]], '#7f98ad', 2, [5, 5]);
      g.beginPath();
      g.arc(x0, yb, r, -t, 0);
      g.strokeStyle = '#46586a';
      g.lineWidth = 2;
      g.stroke();
      pen.text(g, `${num(s.th)}°`, x0 + cos(t / 2) * (r + (small ? 16 : 22)), yb - sin(t / 2) * (r + 18) + (small ? 1 : 0), fs, {w: 600, c: '#33424f'});
      /* 썰매. 놓으면 미끄러진다 */
      const run = ui.go ? (still ? .9 : m.t % 3.2) : 0, go = ui.go ? min(L * .15, .5 * 10 * sin(t) * run * run * (small ? 7 : 16) - L * .17) : 0, c = [G.c[0] - ux * go, G.c[1] - uy * go], mid = [c[0] + nx * 26 * sz, c[1] + ny * 26 * sz];
      if (!s.how && !ui.go) {
        /* 줄과 저울 */
        const p = [T[0] - ux * 14, T[1] - uy * 14], e = [c[0] + ux * 46 * sz + nx * 17 * sz, c[1] + uy * 46 * sz + ny * 17 * sz], o = [p[0] + nx * 17 * sz, p[1] + ny * 17 * sz], gp = [mix(e[0], o[0], .62), mix(e[1], o[1], .62)];
        pen.line(g, [[T[0] - ux * 14, T[1] - uy * 14 + 4], [T[0] - ux * 14, T[1] - (small ? 26 : 44)]], '#8a5a2c', small ? 5 : 9);
        pen.line(g, [e, o], '#8a7a62', small ? 2.2 : 3.2);
        gauge(g, gp[0], gp[1], -t, small ? .6 : 1, ui.hide ? 0 : F3(s), 20, C.orange);
        if (!ui.hold) pen.chip(g, ui.hide ? '? N' : `${trim(F3(s), 1)} N`, gp[0] + nx * (small ? 19 : 32), gp[1] + ny * (small ? 19 : 32), fs + (small ? 0 : 1), {c: C.orangeT, W: w});
      }
      toboggan(g, c[0], c[1], -t, sz);
      if (s.how) {
        /* 수평으로 미는 손 */
        const e = [c[0] - ux * 30 * sz + nx * 34 * sz, c[1] - uy * 30 * sz + ny * 34 * sz], z = small ? .58 : 1;
        kid(g, e[0], e[1], z, x => (x < x0 ? yb : yb - (x - x0) * tan(t)));
        if (ui.hide) pen.chip(g, '? N', e[0] - 34 * z, e[1] - (small ? 34 : 54), fs, {c: C.orangeT, W: w});
      }
      const V = (from, vx, vy, col, wd = aw) => pen.arrow(g, from[0], from[1], from[0] + vx * k, from[1] + vy * k, col, wd);
      if (ui.split) {
        const a = W3 * sin(t), p = W3 * cos(t), A1 = [-ux * a, -uy * a], P1 = [-nx * p, -ny * p];
        const q = [mid[0], mid[1] + W3 * k], ea = [mid[0] + A1[0] * k, mid[1] + A1[1] * k], ep = [mid[0] + P1[0] * k, mid[1] + P1[1] * k];
        pen.line(g, [ea, q], 'rgba(70,88,106,.55)', 2, [5, 5]);
        pen.line(g, [ep, q], 'rgba(70,88,106,.55)', 2, [5, 5]);
        V(mid, 0, W3, '#46586a');
        V(mid, ...A1, C.orange);
        V(mid, ...P1, BLUE);
        pen.dot(g, mid[0], mid[1], small ? 4 : 6, '#33424f');
        pen.chip(g, `중력 20 N`, q[0] - (small ? 10 : 6), min(q[1] + (small ? 13 : 20), h - (small ? 12 : 18)), fs, {c: '#33424f', W: w});
        pen.chip(g, `끄는 몫 ${trim(a, 1)} N`, ea[0] - (small ? 40 : 56), ea[1] - (small ? 18 : 26), fs, {c: C.orangeT, W: w});
        pen.chip(g, `누르는 몫 ${trim(p, 1)} N`, ep[0] + (small ? 60 : 80), ep[1] + (small ? 4 : 4), fs, {c: BLUE, W: w});
        if (ui.go) { V(mid, nx * p, ny * p, 'rgba(35,96,196,.5)'); pen.chip(g, '비탈이 받침', mid[0] + nx * p * k - (small ? 8 : 0), mid[1] + ny * p * k - (small ? 12 : 20), fs, {c: BLUE, W: w}); }
      }
      if (ui.hold) {
        const Fv = s.how ? [F3(s), 0] : [ux * F3(s), uy * F3(s)], N = N3(s);
        V(mid, 0, W3, '#46586a');
        V(mid, ...Fv, C.orange);
        V(mid, nx * N, ny * N, BLUE);
        pen.dot(g, mid[0], mid[1], small ? 4 : 6, '#33424f');
        pen.chip(g, '무게 20 N', mid[0] + (small ? 34 : 60), min(mid[1] + W3 * k - (small ? 2 : 6), h - (small ? 12 : 20)), fs, {c: '#33424f', W: w});
        pen.chip(g, `${s.how ? '미는 힘' : '줄'} ${trim(F3(s), 1)} N`, mid[0] + Fv[0] * k + (small ? (s.how ? 58 : 44) : 68), mid[1] + Fv[1] * k + (s.how ? 0 : small ? 13 : 24), fs, {c: C.orangeT, W: w});
        pen.chip(g, `받치는 힘 ${trim(N, 1)} N`, max(mid[0] + nx * N * k - (small ? 34 : 60), A.x0 + (small ? 52 : 76)), mid[1] + ny * N * k - (small ? 8 : mid[0] + nx * N * k < A.x0 + 136 ? 24 : 10), fs, {c: BLUE, W: w});
      }
      if (ui.k) pen.knob(g, T[0], T[1], '#3a4a58', PI / 2 - t, m.hot === 'th' || m.hold === 'th', small ? 11 : 14);
    },
  };
  Flow.add('A1-01', {parts: [pull, hang, slope]});
})();
