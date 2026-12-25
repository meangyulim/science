/* III1-01 횡파와 종파: 손으로 흔드는 줄, 앞뒤로 미는 용수철, 스피커 앞의 공기. 계산은 III1-01-model.js
   어느 쪽이든 매질은 제자리에서 흔들리기만 하고, 나아가는 것은 모양이다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.III1_01;
  const {min, max, abs, round, floor, ceil, PI, cos, sin, exp, hypot} = Math, TAU = PI * 2;
  const LAM = C.orange, PLACE = '#3f5468', RED = '#c8372d', SKIN = '#f0c8a4', DENSE = '#1b5a9e', LOOSE = '#6b7d8d';
  const up = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const m2 = v => trim(v, 2) + ' m';

  const ground = (g, w, h) => pen.fade(g, 0, 0, w, h, '#e0eefa', '#f3f9fe');
  /* 글이 놓이는 왼쪽을 옅게 */
  const veil = (g, h, x, e = 60, a = .82) => {
    const q = g.createLinearGradient(0, 0, x + e, 0);
    q.addColorStop(0, 'rgba(236,245,252,1)');
    q.addColorStop(a, 'rgba(236,245,252,.96)');
    q.addColorStop(1, 'rgba(236,245,252,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, x + e, h);
  };
  /* 아래에서 올라온 팔과 쥔 손 */
  const hand = (g, x, y, h, z) => {
    const ex = x - 40 * z, ey = max(h + 20, y + 120 * z), q = .42;
    pen.line(g, [[x - 5 * z, y + 8 * z], [ex, ey]], '#d9a57d', 27 * z);
    pen.line(g, [[x - 5 * z, y + 8 * z], [ex, ey]], SKIN, 24 * z);
    pen.line(g, [[mix(x, ex, q), mix(y, ey, q)], [ex, ey]], '#2f7fd0', 36 * z, [1e4]);
    pen.line(g, [[mix(x, ex, q), mix(y, ey, q)], [mix(x, ex, q + .06), mix(y, ey, q + .06)]], '#1f69b4', 37 * z, [1e4]);
    pen.box(g, x - 19 * z, y - 15 * z, 35 * z, 31 * z, 12 * z, '#d9a57d');
    pen.box(g, x - 18 * z, y - 14 * z, 33 * z, 29 * z, 11 * z, SKIN);
    for (const a of [-7, 0, 7]) pen.line(g, [[x + 3 * z, y + a * z], [x + 13 * z, y + a * z]], '#d9a57d', 1.8 * z);
    pen.line(g, [[x - 9 * z, y - 9 * z], [x + 5 * z, y - 12 * z]], '#e3b48d', 7 * z);
  };
  const two = (g, x1, y1, x2, y2, c, w) => { const a = (x1 + x2) / 2, b = (y1 + y2) / 2; pen.arrow(g, a, b, x1, y1, c, w); pen.arrow(g, a, b, x2, y2, c, w); };

  /* ── 1. 줄: 화면에서는 6배 느리게 ── */
  const SLOW = 6, lamOf = s => s.v / s.f;
  const ropeGeo = m => {
    const {w, A, small} = m, X0 = A.x0 + (small ? 34 : 56), k = (w - X0) / (small ? 1.22 : 1.52), H = A.y1 - A.y0;
    return {X0, k, X: x => X0 + x * k, yc: A.y0 + H * (small ? .53 : .5), a: min(58, H * (small ? .15 : .145)), end: (w - X0) / k};
  };
  /* 손이 흔든 기록. 자리 x 의 줄은 x/v 전에 손이 하던 대로 움직인다 */
  const start = m => { m.mem.t = 0; m.mem.H = [[0, m.mem.n, m.s.a]]; };
  const wave = m => {
    const {s, mem, ui} = m, l = lamOf(s);
    if (ui.cycle) { const u = .25 + min(1, mem.c); return x => [u + (s.p - x) / l, s.a]; }
    if (still || !mem.H) return x => [mem.n - x / l, s.a];
    const H = mem.H;
    return x => {
      const t = mem.t - x / s.v;
      if (t <= H[0][0]) return [H[0][1] + (t - H[0][0]) * mem.f0, H[0][2]];
      let a = 0, b = H.length - 1;
      while (b - a > 1) { const c = a + b >> 1; if (H[c][0] <= t) a = c; else b = c; }
      const q = H[b][0] > H[a][0] ? clamp((t - H[a][0]) / (H[b][0] - H[a][0]), 0, 1) : 0;
      return [mix(H[a][1], H[b][1], q), mix(H[a][2], H[b][2], q)];
    };
  };
  /* 손에서 가까운 순서로 마루(또는 골)의 자리와 번호 */
  const tops = (W, end, o = .25) => {
    const out = [];
    let p = W(0)[0] - o;
    for (let x = .01; x <= end; x += .01) { const q = W(x)[0] - o; if (floor(q) < floor(p)) out.push([x - .01 * (floor(p) - q) / (p - q || 1), floor(p)]); p = q; }
    return out;
  };
  const ribbon = (g, x, y, z) => {
    for (const a of [-1, 1]) {
      pen.area(g, [[x, y], [x + a * 5 * z, y + 24 * z], [x + a * 10 * z, y + 19 * z], [x + a * 14 * z, y + 22 * z], [x + a * 4 * z, y]], '#a52a22');
      g.beginPath();
      g.ellipse(x + a * 10 * z, y - 4 * z, 11 * z, 7 * z, a * -.45, 0, 7);
      g.fillStyle = RED;
      g.fill();
      g.beginPath();
      g.ellipse(x + a * 11 * z, y - 4 * z, 5 * z, 2.6 * z, a * -.45, 0, 7);
      g.fillStyle = '#e8786e';
      g.fill();
    }
    pen.dot(g, x, y - 1 * z, 6 * z, '#e0483d');
  };
  const drawRope = (g, G, W, z) => {
    const y = x => { const [n, a] = W(x); return G.yc - G.a * a * sin(TAU * n); }, P = Array.from({length: 181}, (_, i) => { const x = G.end * 1.01 * i / 180; return [G.X(x), y(x)]; });
    pen.line(g, P.map(([a, b]) => [a + 1, b + 5 * z]), 'rgba(30,70,110,.13)', 9 * z);
    pen.line(g, P, '#8a5f2c', 10 * z);
    pen.line(g, P, '#d3a663', 7 * z);
    for (let x = .012; x < G.end; x += .024) { const a = G.X(x), b = y(x), t = (y(x + .004) - y(x - .004)) / (.008 * G.k), n = hypot(1, t), c = 1 / n, d = t / n, q = 3.4 * z; pen.line(g, [[a + (-c - d * -1) * q, b + (-d - c) * q], [a + (c + d * -1) * q, b + (d + c) * q]], 'rgba(122,80,32,.75)', 1.5 * z); }
    return y;
  };

  /* 바다: 물결 세 개가 오리 밑을 지나간다 */
  const sea = (g, w, h, m) => {
    const {A, small, mem, ui, fs} = m, L = small ? 74 : 132, a = small ? 13 : 24, y0 = A.y0 + (h - A.y0) * (small ? .56 : .54), Xd = A.x0 + (w - A.x0) * .62;
    const F = mem.sea ?? -.6, front = Xd + F * L;                      /* 물결 맨 앞의 자리 */
    const env = u => up(u / .8) * up((3 - u) / .8);                       /* 앞에서부터 센 파장 수 u */
    const at = x => { const u = (front - x) / L, e = env(u) * a; return [-e * .55 * cos(TAU * u), e * sin(TAU * u)]; };
    pen.fade(g, 0, 0, w, h, '#dff0fb', '#f7fbfe');
    const S = [];
    for (let x = -20; x <= w + 20; x += 5) { const [p, q] = at(x); S.push([x + p, y0 - q]); }
    pen.area(g, [[-20, h], ...S, [w + 20, h]], '#a9d0ea');
    const q = g.createLinearGradient(0, y0, 0, h);
    q.addColorStop(0, 'rgba(47,127,208,0)');
    q.addColorStop(1, 'rgba(31,105,180,.32)');
    pen.area(g, [[-20, h], ...S, [w + 20, h]], q);
    pen.line(g, S, '#f5fbff', small ? 3 : 4);
    /* 물속의 티끌도 제자리를 맴돈다 */
    for (let r = 1; r < 5; r++) for (let x = r % 2 * 22; x < w; x += small ? 34 : 52) { const [p, q] = at(x), d = exp(-r * .55), y = y0 + r * (small ? 17 : 30); if (y < h - 4) pen.dot(g, x + p * d, y - q * d, small ? 1.6 : 2.4, 'rgba(255,255,255,.8)'); }
    if (A.x0) veil(g, h, A.x0, 110, .7);
    const [dx, dy] = at(Xd), z = small ? .72 : 1.25, X = Xd + dx, Y = y0 - dy, slope = (at(Xd + 6)[1] - at(Xd - 6)[1]) / 12;
    if (ui.rail) {
      pen.line(g, [[Xd, y0 - a - 52 * z], [Xd, y0 + a + 30 * z]], PLACE, 2, [5, 5]);
      pen.chip(g, '처음 자리', Xd, y0 + a + (small ? 34 : 52), fs, {c: PLACE});
    }
    g.save();
    g.translate(X, Y);
    g.rotate(-slope * .6);
    g.scale(z, z);
    g.beginPath(); g.moveTo(-34, -13); g.quadraticCurveTo(-30, 12, 0, 12); g.quadraticCurveTo(30, 12, 28, -8); g.quadraticCurveTo(12, -18, -8, -12); g.quadraticCurveTo(-22, -8, -34, -13); g.fillStyle = '#f7c62f'; g.fill();
    pen.dot(g, 15, -25, 15, '#f7c62f');
    g.beginPath(); g.ellipse(-5, -2, 14, 7, -.15, 0, 7); g.fillStyle = '#e5ab12'; g.fill();
    g.beginPath(); g.moveTo(27, -27); g.quadraticCurveTo(42, -26, 41, -20); g.quadraticCurveTo(34, -16, 27, -19); g.fillStyle = '#e8741c'; g.fill();
    pen.dot(g, 19, -29, 2.6, '#3a2c10');
    pen.dot(g, 20, -30, .9, '#fff');
    g.restore();
    pen.area(g, [[X - 40 * z, Y + 6 * z], [X + 34 * z, Y + 6 * z], [X + 30 * z, Y + 15 * z], [X - 34 * z, Y + 15 * z]], 'rgba(150,200,232,.75)');
    /* 물결의 모양이 가는 쪽 */
    const c = front - L * 1.25;
    if (c > A.x0 + 10 && c < w - 30) { const y = y0 - a - (small ? 22 : 34); pen.arrow(g, c - (small ? 20 : 34), y, c + (small ? 24 : 42), y, C.blue, small ? 4 : 6); if (!small) pen.text(g, '물결', c, y - 20, fs, {c: C.blue, w: 600}); }
  };

  const rope = {
    k: '줄', nick: '흔드는 줄', s: {f: 2.5, v: 2, a: 1, p: .4}, b: {f: 2.5, v: 2}, act: 'f', cols: '1.05fr 1.05fr 1.15fr',
    n: {
      f: {i: 1, at: [0, 0], n: '손의 진동수', u: 'Hz', d: 1, min: 2, max: 6, step: .5, x0: 2, c: C.blue},
      v: {i: 1, at: [0, 1], n: '줄에서 가는 속력', u: 'm/s', d: 1, min: 1.5, max: 3, step: .5, x0: 1.5, c: C.plum},
      T: {at: [1, 0], n: '주기', u: '초', c: PLACE, f: s => M.period(s.f), fmt: v => trim(v, 3), e: s => `1초 ÷ ${tint(C.blue, trim(s.f) + '번')}`},
      lam: {at: [2, .5], n: '파장', u: 'm', c: LAM, t: C.orangeT, f: lamOf, fmt: v => trim(v, 2), e: s => `${tint(C.plum, trim(s.v) + ' m/s')} × ${tint(PLACE, trim(1 / s.f, 3) + '초')}`},
    },
    l: [['f', 'T', '한 번에 걸리는 시간'], ['T', 'lam', '그동안 간 거리'], ['v', 'lam']],
    claim({s, b, act}) {
      if (act === 'v' && s.v !== b.v) return s.v > b.v ? '줄을 팽팽하게 하면 빨라져서<br>파장이 길어져요' : '줄이 느슨하면 느려져서<br>파장이 짧아져요';
      if (s.f !== b.f) return s.f > b.f ? '빨리 흔들면 파장만 짧아지고<br>속력은 그대로예요' : '천천히 흔들면 파장만 길어지고<br>속력은 그대로예요';
      return '한 주기에 간 거리가<br>파장이에요';
    },
    steps: [
      {
        k: '예상', h: '물결이 오리 쪽으로 와요.<br>오리는 어디로 갈까요?', p: '물결은 오른쪽으로 나아가고, 고무 오리는 잔잔한 물 위에 떠 있어요.',
        show: [], lit: [], fix: 1, ui: {sea: 1}, ask: ['물결을 따라 오른쪽으로 간다', '제자리에서 흔들린다'], ok: 1,
        a: {
          h: '물결은 지나가고<br>오리는 제자리에 남아요', show: [], ui: {sea: 2, rail: 1},
          p: ['따라갈 것 같지요. 오리도, 오리 밑의 물도 조금 맴돌다가 처음 자리로 돌아와요. 지나가는 것은 물이 아니라 물결의 모양이에요.', '맞아요. 오리 밑의 물도 조금 맴돌다가 처음 자리로 돌아와요. 지나가는 것은 물이 아니라 물결의 모양이에요.'],
          enter(m) { m.mem.sea = -1; },
        },
        go: '줄로 자세히 볼까요?',
      },
      {
        k: '제자리', h: '마루는 달려가고<br>리본은 오르내리기만 해요', p: '줄을 이루는 부분은 저마다 제자리에서 흔들려요. 나아가는 것은 <b>모양과 에너지</b>예요. 줄처럼 파동을 전하는 물질을 매질이라고 해요.',
        s: {f: 2.5, v: 2, a: 1, p: .6}, show: [], lit: [], fix: 1, ui: {rail: 1, run: 1}, back: .55,
      },
      {
        k: '파장', h: '마루에서 다음 마루까지가<br>파장이에요', p: '흔들리는 줄을 한순간 멈췄어요. 가장 높은 곳이 마루, 가장 낮은 곳이 골이에요. 평평할 때의 높이에서 마루까지는 진폭이에요.',
        s: {f: 2.5, v: 2, a: 1, p: .6}, show: ['lam'], lit: ['lam'], fix: 1, ui: {stop: 1, names: 1}, back: .25,
      },
      {
        k: '한 주기', h: '한 번 흔들리는 동안<br>꼭 한 파장을 가요', p: '리본이 한 번 오르내리면 마루는 다음 마루가 있던 자리에 가 있어요. 그래서 속력은 파장 ÷ 주기, 곧 <b>v = fλ</b>예요.',
        s: {f: 2.5, v: 2, a: 1, p: .22}, ui: {cycle: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => rope.claim(m), p: '진동수는 흔드는 손이 정하고, 속력은 줄이 정해요. 파장은 그 결과예요. 리본도 옮길 수 있어요.', s: {f: 2.5, v: 2, a: 1, p: .6}, ui: {rail: 1, run: 1, len: 1, k: 1}, back: .25},
      {
        k: '문제', tasks: [
          {
            h: '마루 사이가 0.4 m이고 리본은<br>1초에 5번 흔들려요. 속력은?', p: '줄은 한 번 흔들릴 때마다 한 파장을 가요.',
            s: {f: 5, v: 2, a: 1, p: .6}, show: [], lit: [], fix: 1, ui: {len: 1}, back: .25, ask: ['0.08 m/s', '2 m/s', '12.5 m/s'], ok: 1, then: m => { m.lit = null; },
            yes: '맞았어요. 2 m/s예요', yp: '0.4 m씩 1초에 5번 가니 5 × 0.4 = 2예요. 주기는 1 ÷ 5 = 0.2초이고, 0.4 ÷ 0.2로 셈해도 같아요.',
            why: ['파장에 주기 0.2초를 곱했어요. 0.4 m를 가는 일이 1초에 몇 번 일어나는지 세어 보세요.', '', '진동수를 파장으로 나눴어요. 한 번에 0.4 m씩 5번 가면 모두 몇 m일까요?'],
          },
          {
            h: '같은 줄을 두 배 빠르게 흔들면<br>어떻게 될까요?', p: '지금은 1초에 2.5번 흔들고 있고, 속력은 2 m/s예요.',
            s: {f: 2.5, v: 2, a: 1, p: .6}, show: [], lit: [], fix: 1, ui: {run: 1}, back: .25, ask: ['속력이 2배, 파장은 그대로', '속력은 그대로, 파장이 절반', '속력도 파장도 2배'], ok: 1, after: {len: 1}, then: m => { m.lit = null; m.to({f: 5}); },
            yes: '맞았어요.<br>마루 사이만 촘촘해졌어요', yp: '속력은 줄이 정하니 2 m/s 그대로예요. 1초에 나오는 마루가 두 배라서 파장은 0.8 m에서 0.4 m가 됐어요.',
            why: ['줄은 바꾸지 않았어요. 파동이 줄을 따라 가는 속력은 무엇이 정했나요?', '', '빨리 흔든다고 줄이 팽팽해지지는 않아요. 파장은 속력 ÷ 진동수예요.'],
          },
          {
            h: '줄은 그대로 두고<br>파장을 0.5 m로 만들어 보세요', p: '손의 진동수만 바꿀 수 있어요. 위의 자가 0.5 m예요.',
            s: {f: 2.5, v: 2, a: 1, p: .6}, show: [], fix: ['v'], ui: {want: 1}, back: .25, btn: '이만큼이에요', ok: m => abs(lamOf(m.s) - .5) < .004, after: {len: 1},
            yes: '맞았어요.<br>1초에 4번 흔들면 돼요', yp: '2 m/s로 0.5 m를 가려면 0.25초가 걸려요. 한 주기가 0.25초이면 1초에 4번이에요.',
            no: m => `지금은 마루 사이가 ${m2(lamOf(m.s))}예요. ${lamOf(m.s) > .5 ? '한 주기에 너무 멀리 가요.' : '한 주기에 간 거리가 모자라요.'}`,
          },
          {
            h: '더 크게 흔들면<br>파동도 더 빨리 갈까요?', p: '흔드는 횟수는 그대로 두고 손을 두 배 높이 움직이려고 해요.',
            s: {f: 2.5, v: 2, a: .6, p: .6}, fix: 1, ui: {run: 1, len: 1}, back: .25, ask: ['더 빨리 간다', '속력은 그대로다'], ok: 1, then: m => m.to({a: 1.2}),
            yes: '맞았어요.<br>진폭만 커졌어요', yp: '더 높이 솟을 뿐 마루가 가는 속력도, 파장도 그대로예요. 속력은 줄의 굵기와 팽팽한 정도가 정해요.', why: ['진폭과 속력은 서로 다른 값이에요. 줄을 바꾸지 않았다는 점을 떠올려 보세요.', ''],
          },
        ],
      },
    ],
    enter(m, st) {
      if (st.s) { Object.assign(m.s, st.s); m.tw = null; }
      m.mem.n = .25 + (st.back || .25) / lamOf(m.s);
      m.mem.f0 = m.s.f;
      m.mem.c = 0;
      m.mem.id = null;
      m.mem.sea = -.6;
      start(m);
    },
    tick(m, e) {
      const {s, ui, mem} = m;
      if (ui.sea) { if (ui.sea === 2) { mem.sea += e * .5; if (mem.sea > 5.4) mem.sea = -1.6; } return; }
      if (ui.cycle) { mem.c += e * s.f / SLOW; if (mem.c > 1 + 1.5 * s.f / SLOW) mem.c = 0; return; }
      if (ui.stop || !mem.H) return;
      mem.t += e / SLOW;
      mem.n += e / SLOW * s.f;
      const H = mem.H;
      if (H.length < 2 || mem.t - H[H.length - 2][0] > .003) H.push([mem.t, mem.n, s.a]); else H[H.length - 1] = [mem.t, mem.n, s.a];
      if (H.length > 1400) { H.splice(0, 300); mem.f0 = s.f; }
    },
    knobs(m) { if (!m.ui.k) return []; const G = ropeGeo(m), [n, a] = wave(m)(m.s.p); return [{id: 'p', x: G.X(m.s.p), y: G.yc - G.a * a * sin(TAU * n), r: 44}]; },
    pull(m, id, x) { const G = ropeGeo(m); m.set({p: clamp((x - G.X0) / G.k, .12, G.end - .08)}); },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs, mem} = m;
      if (ui.sea) return sea(g, w, h, m);
      const G = ropeGeo(m), {X, yc} = G, W = wave(m), z = small ? .72 : 1.1, l = lamOf(s), px = X(s.p), am = G.a * s.a, T = tops(W, G.end);
      ground(g, w, h);
      pen.line(g, [[X(0), yc], [w, yc]], '#9db1c2', 1.6, [6, 6]);
      const yy = x => { const [n, a] = W(x); return yc - G.a * a * sin(TAU * n); };
      if (ui.cycle) {
        /* 처음 모양을 옅게 남겨 둔다 */
        pen.line(g, Array.from({length: 161}, (_, i) => { const x = G.end * i / 160; return [X(x), yc - am * sin(TAU * (.25 + (s.p - x) / l))]; }), 'rgba(138,95,44,.28)', 6 * z);
      }
      if (ui.rail || ui.cycle) {
        pen.line(g, [[px, yc - am - 8], [px, yc + am + 8]], RED, 2.4, [3, 5]);
        for (const q of [-1, 1]) pen.line(g, [[px - 9, yc + q * (am + 8)], [px + 9, yc + q * (am + 8)]], RED, 2.4);
      }
      drawRope(g, G, W, z);
      if (!ui.names) ribbon(g, px, yy(s.p), z);
      hand(g, X(0), yy(0), h, z);
      if (ui.k) for (const q of [-1, 1]) { const x = px + q * (small ? 28 : 42), y = yy(s.p); pen.area(g, [[x + q * 9, y], [x, y - 8], [x, y + 8]], m.hot || m.hold ? C.ink : PLACE); }
      /* 달려가는 마루 하나 */
      if (ui.run && T.length) {
        let c = T.find(t => t[1] === mem.id);
        if (!c) { c = T.find(t => t[0] > .03) || T[0]; mem.id = c[1]; }
        const x = X(c[0]), y = yy(c[0]) - (small ? 13 : 20);
        pen.area(g, [[x, y], [x - 9 * z, y - 13 * z], [x + 9 * z, y - 13 * z]], C.blue);
        pen.arrow(g, x + 14 * z, y - 7 * z, x + 46 * z, y - 7 * z, C.blue, small ? 3 : 4.5);
        if (!small) pen.text(g, '마루', x - 14 * z, y - 7 * z, fs, {al: 'right', c: C.blue, w: 600});
      }
      /* 파장 */
      const yl = yc + am + (small ? 30 : 56);
      if (ui.len) {
        /* 골과 골, 화면에 골이 하나뿐이면 마루와 마루 */
        const pair = B => { const q = B.findIndex((t, i) => B[i + 1] && abs(B[i + 1][0] - t[0] - l) < l * .03); return q < 0 ? null : [B[q][0], B[q + 1][0]]; }, P = pair(tops(W, G.end, .75)) || pair(T);
        if (P) {
          const [a, b] = P.map(X);
          for (const x of P) pen.line(g, [[X(x), yy(x) + 8], [X(x), yl]], LAM, 1.6, [3, 4]);
          pen.span(g, a, yl, b, yl, LAM, 3, 6);
          pen.chip(g, `파장 ${m2(l)}`, (a + b) / 2, yl + (small ? 17 : 26), fs, {c: C.orangeT, W: w});
        }
      }
      if (ui.names && T.length > 1) {
        const [a, b] = [T[0][0], T[1][0]], v = (a + b) / 2, y = yc - am - (small ? 20 : 34);
        pen.span(g, X(a), y, X(b), y, LAM, 3.4, 7);
        pen.chip(g, `파장 ${m2(l)}`, X(v), y - (small ? 1 : 0), fs + (small ? 0 : 2), {c: C.orangeT});
        pen.arrow(g, X(a), yc, X(a), yc - am + 6 * z, C.plum, small ? 3.4 : 5);
        pen.chip(g, '진폭', X(a) + (small ? 7 : 12), yc - am * .42, fs, {al: 'left', c: C.plum});
        pen.chip(g, '골', X(v), yc + am + (small ? 20 : 30), fs, {c: PLACE});
        pen.chip(g, '마루', X(b), yc - am + (small ? 22 : 32), fs, {c: PLACE});
      }
      if (ui.cycle) {
        const c = min(1, mem.c), a = px, b = X(s.p + l * c), y = yc - am - (small ? 18 : 30);
        pen.line(g, [[X(s.p + l), y - 8], [X(s.p + l), yc - am + 4]], 'rgba(179,79,5,.45)', 2, [3, 4]);
        pen.line(g, [[a, y - 8], [a, yc - am - 10]], 'rgba(179,79,5,.45)', 2, [3, 4]);
        if (c > .04) pen.arrow(g, a, y, b, y, LAM, small ? 4 : 6);
        pen.area(g, [[b, yc - am - 6 * z], [b - 7 * z, yc - am - 17 * z], [b + 7 * z, yc - am - 17 * z]], C.blue);
        pen.chip(g, `${num(l * c, 2)} m`, (a + b) / 2, y - (small ? 18 : 26), fs + (small ? 0 : 1), {c: C.orangeT, W: w});
        /* 리본 곁의 시계 */
        const r = small ? 15 : 24, cx = px, cy = yc + am + (small ? 30 : 50);
        pen.dot(g, cx, cy, r, '#fff');
        g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r * .82, -PI / 2, -PI / 2 + TAU * c); g.closePath(); g.fillStyle = 'rgba(200,55,45,.75)'; g.fill();
        g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = PLACE; g.lineWidth = small ? 2 : 3; g.stroke();
        pen.chip(g, `${num(c / s.f, 2)}초${small ? '' : ' 지남'}`, cx + r + 8, cy, fs, {al: 'left', c: PLACE});
      }
      if (ui.want) {
        const y = yc - G.a - (small ? 20 : 40), a = X(.3), b = X(.8);
        pen.box(g, a, y - 9 * z, b - a, 18 * z, 3, '#ffe08a');
        for (let i = 0; i <= 10; i++) pen.line(g, [[mix(a, b, i / 10), y + 9 * z], [mix(a, b, i / 10), y + (i % 5 ? 4 : 0) * z]], '#8a6a10', 1.4);
        pen.text(g, '0.5 m', b + 10, y, fs, {al: 'left', w: 600, c: '#7a5c08'});
      }
      if (!ui.stop && !small) pen.text(g, '6배 느리게 본 모습', w - 18, h - 20, 14, {al: 'right', c: C.soft, halo: 0});
    },
  };

  /* ── 2. 용수철: 흔드는 방향만 바꾼다 ── */
  const coil = m => {
    const {w, A, small} = m, X0 = A.x0 + (small ? 40 : 66), L = small ? 150 : clamp((w - X0) / 2.7, 190, 300), H = A.y1 - A.y0;
    return {X0, L, d: L / 21, yc: A.y0 + H * (small ? .5 : .5), ry: small ? 20 : 33, rx: small ? 4 : 6.5, al: L * .095, at: small ? 24 : 46, red: X0 + round((w - X0) * .4 / (L / 21)) * L / 21, o: L / 84 + (small ? 3 : 5)};
  };
  const push = (m, G, x, way = m.mem.q, o = 0) => {
    const {mem, ui} = m, u = mem.n + o - (x - G.X0) / G.L, e = ui.calm ? 0 : mem.go ? up(u / .5) : 1, k = e * sin(TAU * u);
    return [G.al * way * k, -G.at * (1 - way) * k];
  };
  /* 마루(밀)와 골(소)의 자리. o 는 한 파장 안의 자리 */
  const marks = (m, G, o) => {
    const out = [], n = m.mem.n - o;
    for (let k = floor(n); k >= n - (m.w - G.X0) / G.L; k--) if (!m.mem.go || k + o > .3) out.push(G.X0 + (n - k) * G.L);
    return out;
  };
  const WORD = {ring: ['위아래로', '앞뒤로'], ang: ['수직', '나란함'], kind: ['횡파', '종파']};
  const angle = (g, cx, cy, r, s) => {
    pen.arrow(g, cx - r * .2, cy, cx + r * 1.5, cy, C.blue, 3.4);
    if (s.way) two(g, cx - r * 1.1, cy - r * .62, cx + r * .9, cy - r * .62, RED, 3.4); else two(g, cx - r * .2, cy - r, cx - r * .2, cy + r, RED, 3.4);
  };
  const spring = {
    k: '용수철', nick: '용수철의 파동', s: {way: 1}, b: {way: 0}, act: 'way', cols: '1.1fr 1.1fr 1fr',
    n: {
      way: {i: 1, at: [0, .5], n: '손을 흔드는 방향', opts: ['위아래', '앞뒤'], c: RED},
      ang: {at: [1, .5], n: '고리의 움직임과 진행 방향은', c: PLACE, f: s => s.way, fmt: v => WORD.ang[v], tag: () => '', e: s => `고리는 ${tint(RED, WORD.ring[s.way])}, 파동은 ${tint(C.blue, '오른쪽으로')}`, pic(g, w, h, m) { angle(g, w / 2 - 8, h / 2 + (m.s.way ? 8 : 0), min(34, h * .36), m.s); }},
      kind: {at: [2, .5], n: '파동의 이름', c: DENSE, f: s => s.way, fmt: v => WORD.kind[v], tag: () => '', e: s => (s.way ? '밀과 소가 나아가요' : '마루와 골이 나아가요'), pic(g, w, h, m) {
        const y = h / 2;
        if (m.s.way) for (let x = 8; x < w - 8; x += 1) { const c = cos(TAU * x / 62); if ((x + 7 * sin(TAU * x / 62)) % 6 < 1) pen.line(g, [[x, y - 16], [x, y + 16]], c > .2 ? DENSE : '#9fb4c6', 1.8); }
        else pen.line(g, Array.from({length: 61}, (_, i) => [8 + (w - 16) * i / 60, y - 15 * sin(TAU * i / 60 * (w - 16) / 62)]), DENSE, 3);
      }},
    },
    l: [['way', 'ang', '고리도 같은 쪽으로'], ['ang', 'kind']],
    claim: ({s}) => (s.way ? '앞뒤로 흔들면 밀과 소가<br>나아가는 종파예요' : '위아래로 흔들면 마루와 골이<br>나아가는 횡파예요'),
    steps: [
      {
        k: '예상', h: '용수철을 앞뒤로 밀고 당기면<br>빨간 고리는 어떻게 될까요?', p: '손이 용수철과 나란한 방향으로 움직이려고 해요. 파동은 오른쪽으로 나아가요.',
        s: {way: 1}, show: [], lit: [], fix: 1, ui: {calm: 1, hand: 1}, ask: ['오른쪽으로 계속 간다', '위아래로 흔들린다', '앞뒤로 왔다 갔다 한다'], ok: 2,
        a: {
          h: '촘촘한 곳은 달려가고<br>고리는 앞뒤로만 흔들려요', show: [], ui: {rail: 1},
          p: ['고리가 밀려갈 것 같지요. 조금 밀렸다가 처음 자리로 되돌아와요. 이번에도 나아가는 것은 모양뿐이에요.', '위아래로 흔들리려면 손도 위아래로 움직여야 해요. 고리는 손이 움직인 방향 그대로 앞뒤로 흔들려요.', '맞아요. 조금 밀렸다가 처음 자리로 되돌아와요. 이번에도 나아가는 것은 모양뿐이에요.'],
          enter(m) { m.mem.n = 0; m.mem.go = 1; },
        },
        go: '이 파동의 이름은?',
      },
      {
        k: '종파', h: '움직임이 진행 방향과<br>나란하면 종파예요', p: '촘촘한 곳을 <b>밀</b>, 성긴 곳을 <b>소</b>라고 해요. 소리가 종파이고, 지진이 나면 먼저 오는 P파도 종파예요.',
        s: {way: 1}, fix: 1, ui: {rail: 1, marks: 1, arr: 1},
      },
      {
        k: '횡파', h: '움직임이 진행 방향과<br>수직이면 횡파예요', p: '같은 용수철을 위아래로 흔들었어요. 흔든 줄과 지진의 S파가 횡파이고, 빛도 횡파예요.',
        s: {way: 0}, fix: 1, ui: {rail: 1, marks: 1, arr: 1},
      },
      {
        k: '파장', h: '종파의 파장은 밀에서<br>다음 밀까지예요', p: '횡파의 마루에서 마루까지와 같은 길이예요. 손이 한 번 흔들리는 동안 한 파장을 가는 것도 같아서 v = fλ를 그대로 써요.',
        s: {way: 1}, fix: 1, lit: ['kind'], ui: {both: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => spring.claim(m), p: '손을 흔드는 방향을 바꾸고 빨간 고리와 파동의 모양을 견줘 보세요.', s: {way: 0}, ui: {rail: 1, marks: 1, arr: 1, len: 1}},
      {
        k: '문제', tasks: [
          {
            h: '지진파가 북쪽으로 가면서<br>땅을 동서로 흔들어요', p: '위에서 내려다본 마을이에요. 이 지진파는 횡파일까요, 종파일까요?',
            s: {way: 2}, show: [], lit: [], fix: 1, ui: {quake: 1}, ask: ['횡파', '종파'], ok: 0, then: m => m.set({way: 0}), keep: 1,
            yes: '맞았어요. 횡파예요', yp: '땅은 동서로, 파동은 북쪽으로 움직여 서로 수직이에요. 지진의 S파가 이렇게 흔들어요. P파라면 땅이 남북으로 흔들려요.',
            why: ['', '집이 움직이는 방향과 파동이 나아가는 방향을 화살표로 견줘 보세요.'],
          },
          {
            h: '밀에서 소까지 0.25 m예요.<br>1초에 4번 흔들면 속력은?', p: '0.25 m는 밀에서 바로 옆 소까지 잰 길이예요.',
            s: {way: 1}, show: [], lit: [], fix: 1, ui: {marks: 1, half: 1}, ask: ['1 m/s', '2 m/s', '8 m/s'], ok: 1, after: {half: 2},
            yes: '맞았어요. 2 m/s예요', yp: '밀에서 소까지는 반 파장이라 파장은 0.5 m예요. 1초에 4번이니 4 × 0.5 = 2예요.',
            why: ['0.25 m를 한 파장으로 보았어요. 파장은 밀에서 어디까지였나요?', '', '진동수를 파장으로 나눴어요. 한 번 흔들릴 때 가는 거리에 1초 동안의 횟수를 곱해 보세요.'],
          },
        ],
      },
    ],
    enter(m, st) {
      if (st.s) { Object.assign(m.s, st.s); m.tw = null; }
      m.mem.n = 5.3;
      m.mem.go = 0;
      m.mem.q = m.s.way;
    },
    tick(m, e) {
      m.mem.n += m.ui.calm ? 0 : e * .42;
      m.mem.q = still ? m.s.way : mix(m.s.way, m.mem.q, exp(-e * 5));
      if (abs(m.mem.q - m.s.way) < .002) m.mem.q = m.s.way;
    },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs, mem} = m, G = coil(m), {X0, L, d, yc, ry, rx, red} = G, lon = s.way, z = small ? .72 : 1.1;
      if (ui.quake) return quake(g, w, h, m);
      ground(g, w, h);
      if (!ui.both) pen.line(g, [[X0, yc], [w, yc]], '#b3c4d2', 1.4, [6, 6]);
      const N = ceil((w - X0) / d) + 3, ir = round((red - X0) / d);
      const many = (P, c, W) => { g.beginPath(); for (const p of P) p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.strokeStyle = c; g.lineWidth = W; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([]); g.stroke(); };
      const steel = (y0, way, o, mark) => {
        const back = [], front = [], rb = [], rf = [];
        for (let i = 0; i < N; i++) {
          const half = (a, b) => Array.from({length: 11}, (_, j) => { const t = mix(a, b, j / 10), x = X0 + (i + t / TAU) * d, [dx, dy] = push(m, G, x, way, o); return [x + dx + rx * sin(t), y0 + dy - ry * cos(t)]; });
          (mark && i === ir ? rf : front).push(half(0, PI));
          (mark && i === ir ? rb : back).push(half(PI, TAU));
        }
        many(back, '#a7b6c3', small ? 1.6 : 2.6);
        many(rb, '#e39a93', small ? 2.4 : 4);
        many(front, '#5b6d7c', small ? 2 : 3.4);
        many(rf, RED, small ? 3.2 : 5.4);
        const [hx, hy] = push(m, G, X0, way, o);
        hand(g, X0 + hx - 4 * z, y0 + hy + 2, h, z);
      };
      if (ui.both) {
        /* 종파와 횡파를 위아래로: 밀과 마루를 같은 자리에 맞춘다 */
        const ya = A.y0 + (h - A.y0) * (small ? .25 : .24), yb = A.y0 + (h - A.y0) * (small ? .77 : .74), D = marks(m, G, 0).filter(x => x > X0 + 24), q = D.filter(x => x + L < w - 14).pop();
        steel(ya, 1, 0);
        steel(yb, 0, .25);
        for (const x of D) if (x < w - 16) { pen.chip(g, '밀', x, ya - ry - (small ? 13 : 24), fs, {c: DENSE}); if (!small) pen.chip(g, '마루', x, yb + ry * .1, fs, {c: DENSE}); }
        if (q != null) {
          const y = small ? ya + ry + 17 : (ya + yb - G.at) / 2;
          for (const x of [q, q + L]) pen.line(g, [[x, ya + ry + 5], [x, yb - G.at - ry - 5]], LAM, 2, [4, 4]);
          pen.span(g, q, y, q + L, y, LAM, 3.4, 7);
          pen.chip(g, '파장', q + L / 2, y, fs, {c: C.orangeT});
        }
        return;
      }
      steel(yc, mem.q, 0, 1);
      const top = yc - ry - (lon ? 0 : G.at), bot = yc + ry + (lon ? 0 : G.at);
      if (ui.hand) { two(g, X0 - (small ? 26 : 42), yc - ry - (small ? 16 : 28), X0 + (small ? 26 : 42), yc - ry - (small ? 16 : 28), RED, small ? 3.4 : 5); pen.chip(g, '빨간 고리', red, yc + ry + (small ? 20 : 30), fs, {c: RED}); }
      /* 빨간 고리가 오간 자리 */
      const rr = red + G.o;
      if (ui.rail) {
        const y = yc + ry + (small ? 13 : 20);
        if (lon) { pen.line(g, [[rr - G.al, y], [rr + G.al, y]], RED, 2.4, [3, 5]); for (const q of [-1, 1]) pen.line(g, [[rr + q * G.al, y - 7], [rr + q * G.al, y + 7]], RED, 2.4); pen.dot(g, rr + push(m, G, rr)[0], y, small ? 4.5 : 6.5, RED); }
        else { pen.line(g, [[rr, yc - G.at - ry], [rr, yc + G.at + ry]], RED, 2.4, [3, 5]); for (const q of [-1, 1]) pen.line(g, [[rr - 8, yc + q * (G.at + ry)], [rr + 8, yc + q * (G.at + ry)]], RED, 2.4); }
      }
      if (ui.arr) {
        const y = yc + ry + (lon ? (small ? 38 : 58) : G.at + (small ? 16 : 34)), R = small ? 15 : 24;
        if (lon) two(g, rr - R * 1.3, y, rr + R * 1.3, y, RED, small ? 3.4 : 5); else two(g, rr, yc - ry * 1.1 - G.at * .1, rr, yc + ry * 1.1 + G.at * .1, RED, small ? 3.4 : 5);
        pen.text(g, small ? '고리' : '고리의 움직임', rr + (lon ? R * 1.3 + 10 : 0), lon ? y : bot + (small ? 34 : 54), fs, {al: lon ? 'left' : 'center', c: RED, w: 600});
        const a = small ? w - 92 : w - 190, b = small ? 20 : A.y0 + 22;
        pen.arrow(g, a, b, a + (small ? 78 : 160), b, C.blue, small ? 4 : 6);
        if (!small) pen.text(g, '파동이 나아가는 방향', a + 74, b - 22, fs, {c: C.blue, w: 600}); else pen.text(g, '진행', a - 6, b, fs, {al: 'right', c: C.blue, w: 600});
      }
      const D = marks(m, G, lon ? 0 : .25), S = marks(m, G, lon ? .5 : .75), ok = abs(mem.q - s.way) < .1 && !ui.calm;
      if (ui.marks && ok) {
        const lim = ui.arr ? (small ? w - 130 : w - 210) : w, y = lon ? yc - ry - (small ? 16 : 26) : yc - G.at - ry - (small ? 13 : 22);
        for (const x of D) if (x > X0 + 24 && x < w - 16 && (x < lim || lon || y > 60)) pen.chip(g, lon ? '밀' : '마루', x, y, fs, {c: DENSE});
        for (const x of S) if (x > X0 + 24 && x < w - 16) pen.chip(g, lon ? '소' : '골', x, lon ? y : yc + G.at + ry + (small ? 13 : 22), fs, {c: LOOSE});
      }
      if ((ui.len || ui.half) && ok) {
        const q = D.find(x => x > X0 + 20 && x + L < w - 10) ?? D[0], y = lon ? yc - ry - (small ? 38 : 62) : yc - G.at - ry - (small ? 32 : 52), y0 = lon ? y + 14 : y + 14;
        const span = (a, b, t, yy) => { for (const x of [a, b]) pen.line(g, [[x, yy], [x, yy + (small ? 11 : 20)]], LAM, 1.6, [3, 4]); pen.span(g, a, yy, b, yy, LAM, 3, 6); pen.chip(g, t, (a + b) / 2, yy - (small ? 1 : 0), fs, {c: C.orangeT, W: w}); };
        if (q != null && q + L * (ui.half === 1 ? .5 : 1) < w - 6) { if (ui.half === 1) span(q, q + L / 2, '0.25 m', y); else span(q, q + L, ui.half ? '파장 0.5 m' : '파장', y); }
      }
    },
  };
  /* 위에서 본 마을: 줄마다 어긋나며 동서로 흔들린다 */
  const quake = (g, w, h, m) => {
    const {A, small, fs, mem} = m, L = small ? 150 : 260, a = small ? 9 : 17, sh = y => a * sin(TAU * (mem.n - (h - y) / L)), z = small ? .62 : 1.05;
    pen.fade(g, 0, 0, w, h, '#e4f1dc', '#eef6e8');
    const st = small ? 26 : 40;
    for (let y = h + 10; y > -10; y -= st / 2) pen.line(g, Array.from({length: 2}, (_, i) => [i ? w : A.x0, y]), `rgba(94,140,70,${.08 + .1 * (.5 + .5 * sin(TAU * (mem.n - (h - y) / L)))})`, st / 2 + 1, [1e4]);
    for (let x = A.x0 + 10; x < w + 20; x += st * 2.6) pen.line(g, Array.from({length: 41}, (_, i) => { const y = h * i / 40; return [x + sh(y), y]; }), '#fff', small ? 5 : 8);
    for (let x = A.x0 + 10 + st * 1.3, i = 0; x < w + 20; x += st * 2.6, i++) for (let y = st, j = 0; y < h; y += st * 1.9, j++) {
      const X = x + sh(y);
      if ((i + j) % 3 === 1) { pen.dot(g, X + 2, y + 3, 11 * z, 'rgba(40,70,30,.18)'); pen.dot(g, X, y, 11 * z, '#6fa85a'); pen.dot(g, X - 3 * z, y - 3 * z, 5 * z, '#93c47e'); continue; }
      pen.box(g, X - 19 * z + 3, y - 14 * z + 4, 38 * z, 28 * z, 3, 'rgba(40,60,30,.18)');
      pen.box(g, X - 19 * z, y - 14 * z, 38 * z, 14 * z, 2, ['#d9735e', '#5f8fbf', '#d9a24a'][(i * 2 + j) % 3]);
      pen.box(g, X - 19 * z, y, 38 * z, 14 * z, 2, ['#bb5a47', '#4b78a5', '#bd8836'][(i * 2 + j) % 3]);
    }
    if (A.x0) { veil(g, h, A.x0); const q = g.createLinearGradient(0, 0, 0, 84); q.addColorStop(0, 'rgba(236,245,252,1)'); q.addColorStop(.7, 'rgba(236,245,252,.92)'); q.addColorStop(1, 'rgba(236,245,252,0)'); g.fillStyle = q; g.fillRect(0, 0, w, 84); }
    const x = w - (small ? 36 : 70), y1 = h - (small ? 30 : 60), y0 = small ? 46 : A.y0 + 66;
    pen.arrow(g, x, y1, x, y0, C.blue, small ? 5 : 8);
    pen.chip(g, '북쪽', x, y0 - (small ? 16 : 22), fs, {c: C.blue, W: w});
    const cx = A.x0 + (w - A.x0) * .46, y = small ? 24 : A.y0 + 46, R = small ? 44 : 74;
    pen.box(g, cx - R - 14, y - (small ? 14 : 20), R * 2 + 28, small ? 28 : 40, 8, 'rgba(255,255,255,.9)');
    two(g, cx - R, y, cx + R, y, RED, small ? 4 : 6);
    if (!small) { pen.chip(g, '땅이 흔들리는 방향', cx, y + 38, fs, {c: RED}); pen.chip(g, '흔들림을 크게 부풀렸어요', A.x0 + (w - A.x0) * .46, h - 28, 14, {c: C.soft, w: 500}); }
  };

  /* ── 3. 소리: 한순간 멈춘 공기에서 밀린 만큼(변위)과 촘촘한 정도 ── */
  const V = 340, SA = .095;
  const wOf = s => ({A: SA * s.lam, f: V / s.lam, lambda: s.lam, dir: 1}), tm = (s, n) => n * s.lam / V, N0 = 1.5;
  const shift = (s, x, n = N0) => M.disp(x, tm(s, n), wOf(s)), thick = (s, x, n = N0) => M.density(x, tm(s, n), wOf(s)), pct = s => round(shift(s, s.x) / (SA * s.lam) * 100);
  const state = s => { const r = thick(s, s.x), d = pct(s); return abs(d) < 3 ? (r > 1 ? 'in' : 'out') : abs(d) > 97 ? 'far' : r > 1.12 ? 'near' : r < .92 ? 'thin' : 'mid'; };
  const side = s => (pct(s) > 0 ? '오른쪽' : '왼쪽');
  const seed = Array.from({length: 1700}, (_, i) => { const a = sin(i * 12.9898) * 43758.5453, b = sin(i * 78.233 + 4) * 12543.123; return [a - floor(a), b - floor(b)]; });
  const airGeo = m => {
    const {w, A, small, ui} = m, X0 = A.x0 + (small ? 26 : 58), k = (w - X0 - (small ? 6 : 24)) / 2.02, H = A.y1 - A.y0, gr = ui.graph || ui.turn;
    const y0 = A.y0 + (small ? (gr ? (ui.meet ? 26 : 14) : 34) : gr ? 44 : 60), y1 = gr ? A.y0 + H * (small ? .47 : .5) : A.y1 - (small ? 44 : 86);
    return {X0, k, y0, y1, X: x => X0 + x * k, yg: A.y0 + H * (small ? .77 : .775)};
  };
  const air = {
    k: '소리', nick: '공기의 파동', s: {x: 1.25, lam: 1}, b: {x: 1.25, lam: 1}, act: 'x', cols: '1fr 1.15fr 1.15fr',
    n: {
      x: {i: 1, at: [0, .5], n: '살펴볼 자리', u: 'm', min: .1, max: 1.9, step: .05, x0: .1, c: RED, fmt: v => num(v, 2), tag: () => ''},
      d: {at: [1, .5], n: '밀린 정도, 변위', u: '%', c: C.blue, f: pct, lo: () => -118, hi: () => 118, fmt: v => num(abs(v)), tag: s => (abs(pct(s)) < 3 ? '' : side(s)), e: s => (abs(pct(s)) < 3 ? '제자리 그대로예요' : abs(pct(s)) > 97 ? `${side(s)}으로 가장 많이 밀렸어요` : `${side(s)}으로 밀렸어요`)},
      r: {at: [2, .5], n: '촘촘한 정도', u: '배', d: 1, c: LAM, t: C.orangeT, f: s => thick(s, s.x), lo: () => 0, hi: () => 2.8, tag: s => ({in: '밀', out: '소'})[state(s)] || '', e: s => ({in: '양옆이 모여들었어요', out: '양옆이 멀어졌어요', far: '양옆도 비슷하게 밀렸어요'})[state(s)] || (thick(s, s.x) > 1 ? '보통보다 촘촘해요' : '보통보다 성겨요')},
    },
    l: [['x', 'd'], ['d', 'r', '양옆과 견주면']],
    claim({s}) {
      const q = state(s);
      if (q === 'in') return '여기는 밀이에요.<br>그런데 변위는 0이에요';
      if (q === 'out') return '여기는 소예요.<br>여기도 변위는 0이에요';
      if (q === 'far') return `${side(s)}으로 가장 많이 밀렸는데<br>촘촘하기는 보통이에요`;
      return `${side(s)}으로 밀려 있고<br>${q === 'near' ? '보통보다 촘촘해요' : q === 'thin' ? '보통보다 성겨요' : '촘촘하기는 보통이에요'}`;
    },
    steps: [
      {
        k: '예상', h: '공기가 가장 많이 밀린 곳이<br>가장 촘촘할까요?', p: '소리가 지나가는 공기를 한순간 멈췄어요. 알갱이는 저마다 제자리에서 앞이나 뒤로 밀려 있어요.',
        s: {x: .5, lam: 1}, show: [], fix: 1, ui: {}, ask: ['그렇다', '아니다'], ok: 1,
        a: {
          h: '가장 촘촘한 곳은<br>밀리지 않은 곳이에요', show: ['d', 'r'], ui: {col: 1, graph: 1},
          p: ['많이 밀리면 빽빽할 것 같지요. 빨간 줄은 촘촘한 곳 한가운데에 있는데 처음 자리에서 움직이지 않았어요.', '맞아요. 빨간 줄은 촘촘한 곳 한가운데에 있는데 처음 자리에서 움직이지 않았어요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '떨림', h: '알갱이는 제자리에서<br>앞뒤로 떨리기만 해요', p: '스피커가 밀었다 당기면 촘촘한 곳이 오른쪽으로 달려가요. 알갱이는 따라가지 않으니 소리가 와도 바람은 불지 않아요.',
        s: {x: 1.25, lam: 1}, show: [], lit: [], fix: 1, ui: {live: 1, one: 1},
      },
      {
        k: '그래프', h: '밀린 만큼을 세워서 그리면<br>물결 모양이 돼요', p: '오른쪽으로 밀렸으면 위로, 왼쪽으로 밀렸으면 아래로 세웠어요. 그래서 종파의 그래프도 횡파와 똑같이 생겼어요.',
        s: {x: 1.25, lam: 1}, show: ['d'], lit: ['x', 'd'], fix: 1, ui: {turn: 1},
      },
      {
        k: '밀과 소', h: '양옆이 모여드는 곳이<br>밀이에요', p: '왼쪽 알갱이는 오른쪽으로, 오른쪽 알갱이는 왼쪽으로 밀려서 가운데가 촘촘해져요. 양옆이 서로 멀어지는 곳은 소예요.',
        s: {x: 1.5, lam: 1}, fix: 1, ui: {graph: 1, col: 1, meet: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => air.claim(m), p: '빨간 줄을 좌우로 끌어 보세요. 가장 많이 밀렸을 때를 100 %로 적었어요. 실제로는 눈에 보이지 않을 만큼 조금 밀려요.', s: {x: 1.25, lam: 1}, ui: {graph: 1, col: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '그래프에서 가장 촘촘한 곳을<br>찾아보세요', p: '위쪽은 오른쪽으로, 아래쪽은 왼쪽으로 밀렸다는 뜻이에요. 공기는 가려 두었어요.',
            s: {x: 1.75, lam: 1}, show: [], lit: [], fix: 1, ui: {graph: 1, veil: 1, abcd: 1}, ask: ['가 자리', '나 자리', '다 자리', '라 자리'], ok: 1, after: {veil: 0, col: 1, meet: 1}, then: m => { m.lit = null; m.to({x: .5}); },
            yes: '맞았어요. 나예요', yp: '나의 왼쪽은 오른쪽으로, 오른쪽은 왼쪽으로 밀려서 가운데로 모여들어요. 나의 변위는 0이에요.',
            why: ['가장 많이 밀린 곳이에요. 옆의 알갱이도 비슷하게 밀려서 사이가 좁아지지 않아요.', '', '왼쪽으로 가장 많이 밀린 곳이에요. 옆의 알갱이도 비슷하게 밀렸어요.', '왼쪽 알갱이는 왼쪽으로, 오른쪽 알갱이는 오른쪽으로 밀렸어요. 사이가 어떻게 될까요?'],
          },
          {
            h: '680 Hz 소리의 밀과 밀 사이는<br>몇 m일까요?', p: '소리는 공기에서 1초에 340 m를 가요.',
            s: {x: .75, lam: .5}, show: [], lit: [], fix: 1, keep: 1, ui: {len: 1}, after: {len: 2}, ask: ['0.5 m', '1 m', '2 m'], ok: 0,
            yes: '맞았어요. 0.5 m예요', yp: '밀에서 다음 밀까지가 파장이에요. 1초에 340 m를 가면서 680번 떨리니 340 ÷ 680 = 0.5예요.',
            why: ['', '340 Hz일 때의 파장이에요. 같은 1초 동안 밀이 두 배 많이 나와요.', '진동수를 속력으로 나눴어요. 340 m 안에 밀이 몇 개 들어가는지 생각해 보세요.'],
          },
        ],
      },
    ],
    enter(m, st) {
      if (st.s) { Object.assign(m.s, st.s); m.tw = null; }
      m.mem.n = N0;
      m.mem.r = 0;
    },
    tick(m, e) {
      if (m.ui.live) m.mem.n += e * .42; else m.mem.n = N0;
      if (m.ui.turn) { m.mem.r += e; if (m.mem.r > 9) m.mem.r = 0; }
    },
    knobs(m) { if (!m.ui.k) return []; const G = airGeo(m); return [{id: 'x', x: G.X(m.s.x) + shift(m.s, m.s.x) * G.k, y: (G.y0 + G.yg) / 2, w: 34, h: (G.yg - G.y0) / 2 + 40}]; },
    grab(m) { m.mem.x0 = m.s.x; },
    pull(m, id, x) {
      /* 밀린 줄의 자리에서 처음 자리를 거꾸로 찾는다 */
      const G = airGeo(m), X = (x - G.X0) / G.k;
      let b = .1, d0 = 9;
      for (let q = .1; q < 1.901; q += .05) { const d = abs(q + shift(m.s, q) - X); if (d < d0) { d0 = d; b = q; } }
      m.set({x: round(b * 20) / 20}, 'x');
    },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs, mem} = m, G = airGeo(m), {X0, k, y0, y1, X, yg} = G, n = mem.n ?? N0, S = x => shift(s, x, n), z = small ? .7 : 1.1;
      ground(g, w, h);
      /* 공기 */
      pen.box(g, X0, y0, w - X0 + 20, y1 - y0, small ? 8 : 14, 'rgba(255,255,255,.72)');
      if (ui.veil) {
        pen.box(g, X0, y0, w - X0 + 20, y1 - y0, small ? 8 : 14, '#cfdbe5');
        pen.text(g, '공기는 가렸어요', (X0 + w) / 2, (y0 + y1) / 2, fs, {c: C.soft, halo: 0});
      } else {
        const c = small ? 8.2 : 12.5, nx = ceil((w - X0 + 60) / c), ny = floor((y1 - y0 - 12) / c), r = small ? 1.7 : 2.7;
        g.beginPath();
        for (let i = 0, q = 0; i < nx; i++) for (let j = 0; j < ny; j++, q++) {
          const [a, b] = seed[q % 1700], x = (i + a - 2) * c / k, px = X(x + S(x)), py = y0 + 6 + (j + b) * c;
          if (px < X0 + 12 * z || px > w + 4) continue;
          g.moveTo(px + r, py);
          g.arc(px, py, r, 0, 7);
        }
        g.fillStyle = '#4d86bf';
        g.fill();
      }
      /* 스피커 */
      const ym = (y0 + y1) / 2, H = min(y1 - y0, small ? 92 : 170), d = S(0) * k * .5;
      pen.box(g, X0 - 46 * z, ym - H / 2, 42 * z, H, 6, '#46525d');
      pen.box(g, X0 - 41 * z, ym - H / 2 + 5, 32 * z, H - 10, 4, '#5d6b77');
      pen.area(g, [[X0 - 20 * z + d, ym - H * .14], [X0 + d * .8, ym - H * .36], [X0 + d * .8, ym + H * .36], [X0 - 20 * z + d, ym + H * .14]], '#8fb1ea');
      pen.box(g, X0 - 26 * z + d, ym - H * .14, 8 * z, H * .28, 3, '#6d8fcb');
      const px = X(s.x), qx = X(s.x + S(s.x));
      /* 알갱이 하나 */
      if (ui.one) {
        const y = y1 + (small ? 14 : 24);
        for (const q of [-1, 1]) pen.line(g, [[px + q * SA * s.lam * k, y - 7], [px + q * SA * s.lam * k, y + 7]], RED, 2.4);
        pen.line(g, [[px - SA * s.lam * k, y], [px + SA * s.lam * k, y]], RED, 2.4, [3, 5]);
        pen.line(g, [[qx, ym], [qx, y]], 'rgba(200,55,45,.4)', 1.6, [3, 4]);
        pen.dot(g, qx, ym, small ? 6 : 9.5, '#fff');
        pen.dot(g, qx, ym, small ? 4.6 : 7.5, RED);
        pen.dot(g, qx, y, small ? 4.5 : 6.5, RED);
        for (let q = floor(n); q > n - 2.6; q--) { const x = X(n - q); if (x > X0 + 40 && x < w - 40) { pen.chip(g, '밀', x, y0 - (small ? 13 : 20), fs, {c: DENSE}); pen.arrow(g, x + 20 * z, y0 - (small ? 13 : 20), x + 48 * z, y0 - (small ? 13 : 20), C.blue, small ? 3 : 4.5); } }
        if (!small) pen.text(g, '빨간 알갱이가 오간 자리', px, y + 24, fs, {c: RED});
      }
      /* 그래프 */
      const curve = a => pen.line(g, Array.from({length: 121}, (_, i) => { const x = 2.02 * i / 120; return [X(x), yg - S(x) * k * a]; }), C.blue, small ? 2.6 : 4), am = SA * s.lam * k;
      if (ui.graph || ui.turn) {
        const f = small ? 12.5 : 14;
        pen.line(g, [[X0, yg], [w - 6, yg]], '#8ea2b3', 1.8);
        pen.text(g, small ? '오른쪽' : '오른쪽으로 밀림', w - 8, yg - am - (small ? 7 : 12), f, {al: 'right', c: C.soft});
        pen.text(g, small ? '왼쪽' : '왼쪽으로 밀림', w - 8, yg + am + (small ? 9 : 16), f, {al: 'right', c: C.soft});
      }
      if (ui.turn) {
        const r = up((mem.r - .8) / 1.8), J = [];
        for (let x = .125; x < 2; x += .125) J.push(x);
        for (const x of J) {
          const v = S(x) * k, a = X(x);
          if (abs(v) < 2) { pen.dot(g, a, yg, small ? 2.6 : 4, C.blue); pen.dot(g, a, ym, small ? 2.6 : 4, RED); continue; }
          pen.line(g, [[a, ym - (small ? 9 : 14)], [a, ym + (small ? 9 : 14)]], '#fff', small ? 4 : 6);
          pen.line(g, [[a, ym - (small ? 9 : 14)], [a, ym + (small ? 9 : 14)]], C.mute, small ? 1.4 : 2);
          pen.arrow(g, a, ym, a + v, ym, RED, small ? 2.6 : 4);
          const t = r * PI / 2;
          pen.arrow(g, a, yg, a + v * cos(t), yg - v * sin(t), mem.r < 2.6 ? RED : C.blue, small ? 2.6 : 4);
        }
        if (mem.r > 2.6) { g.globalAlpha = up((mem.r - 2.6) / .8); curve(1); g.globalAlpha = 1; }
      } else if (ui.graph) curve(1);
      /* 밀 양옆의 알갱이가 밀린 쪽 */
      if (ui.meet) {
        const c = s.x, q = small ? 3 : 4.5;
        for (const a of [-1, 1]) for (const f of [.13, .24]) { const x = c + a * f, v = S(x) * k; pen.arrow(g, X(x), ym + (f < .2 ? 0 : small ? 16 : 26), X(x) + v, ym + (f < .2 ? 0 : small ? 16 : 26), C.plum, q); }
        for (let q = floor(n * 2); q > n * 2 - 4.2; q--) { const x = X((n - q / 2) * s.lam); if (x > X0 + 30 && x < w - 16) pen.chip(g, q % 2 ? '소' : '밀', x, y0 - (small ? 13 : 20), fs, {c: q % 2 ? LOOSE : DENSE}); }
      }
      if (ui.col) {
        /* 처음 자리(점선)와 밀린 자리 */
        const o = small ? 3 : 4.5;
        pen.line(g, [[px, y0 + 4], [px, y1 - 4]], RED, 2, [4, 5]);
        pen.line(g, [[qx, y0 + 2], [qx, y1 - 2]], '#fff', o + 3);
        pen.line(g, [[qx, y0 + 2], [qx, y1 - 2]], RED, o);
        if (abs(qx - px) > 6) pen.arrow(g, px, ym, qx, ym, RED, small ? 3 : 4.5);
        pen.line(g, [[px, y1 + 2], [px, yg]], 'rgba(200,55,45,.45)', 1.6, [3, 4]);
        pen.line(g, [[px, yg], [px, yg - S(s.x) * k]], RED, small ? 2.6 : 4);
        pen.dot(g, px, yg - S(s.x) * k, small ? 6.5 : 9, '#fff');
        pen.dot(g, px, yg - S(s.x) * k, small ? 5 : 7, RED);
        if (ui.k) for (const q of [-1, 1]) { const x = qx + q * (small ? 11 : 16), y = y0 + (y1 - y0) * .22; pen.area(g, [[x + q * 9, y], [x, y - 8], [x, y + 8]], m.hot || m.hold ? C.ink : RED); }
      }
      if (ui.abcd) ['가', '나', '다', '라'].forEach((t, i) => {
        const x = .25 + i * .25, v = S(x) * k, a = X(x), y = yg - v;
        pen.dot(g, a, y, small ? 6 : 9, '#fff');
        pen.dot(g, a, y, small ? 4.6 : 7, PLACE);
        pen.chip(g, t, a + (i % 2 ? (small ? 15 : 24) : 0), i % 2 ? y - (small ? 14 : 20) : y + (v > 0 ? 1 : -1) * (small ? 20 : 30), fs, {c: PLACE});
      });
      if (ui.len) {
        const c = .5 * s.lam, a = X(c + (s.lam < 1 ? s.lam : 0)), b = a + s.lam * k, y = y1 + (small ? 12 : 24);
        for (const x of [a, b]) pen.line(g, [[x, y1 - 6], [x, y]], LAM, 1.8, [3, 4]);
        pen.span(g, a, y, b, y, LAM, 3.4, 7);
        pen.chip(g, ui.len === 2 ? '0.5 m' : '? m', (a + b) / 2, y + (small ? 17 : 28), fs, {c: C.orangeT});
        for (const x of [a, b]) pen.chip(g, '밀', x, y0 - (small ? 13 : 20), fs, {c: DENSE});
      }
      if (!small && !ui.one && !ui.len && !ui.veil) pen.text(g, '밀린 거리를 크게 부풀려 그렸어요', w - 16, h - 14, 14, {al: 'right', c: C.soft, halo: 0});
    },
  };

  Flow.add('III1-01', {parts: [rope, spring, air]});
})();
