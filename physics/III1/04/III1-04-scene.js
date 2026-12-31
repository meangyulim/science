/* III1-04 굴절과 스넬 법칙: 모래밭에 비스듬히 들어간 대열 · 유리에 들어간 빛의 마루, 반원 유리에 쏜 레이저. 계산은 III1-04-model.js
   먼저 들어간 쪽부터 느려져서 돌고, 얼마나 도는지는 길이의 비(sin 의 비)가 정한다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.III1_04;
  const {min, max, abs, round, PI, cos, sin, hypot, atan2, ceil, floor} = Math, RAD = PI / 180, TAU = PI * 2;
  const AIR = C.blue, GLASS = C.plum, OUT = C.orange, OUTT = C.orangeT, IDX = C.green, LIGHT = '#f0a52f';
  const {sinD, cosD} = M, deg = v => num(v) + '°';
  const kind = n => (n < 1.015 ? '공기' : abs(n - 1.33) < .016 ? '물' : n > 1.485 && n < 1.905 ? '유리' : abs(n - 2.42) < .021 ? '다이아몬드' : '');

  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const arc = (g, x, y, r, a, b, c, w = 3) => { g.beginPath(); g.arc(x, y, r, min(a, b), max(a, b)); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.stroke(); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    const k = clamp((u - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1);
    return mix(K[i][1], K[i + 1][1], k * k * (3 - 2 * k));
  };
  /* 유리 덩어리. 굴절률이 클수록 조금 진하다 */
  const glassy = n => { const k = clamp((n - 1) / 1.5, 0, 1); return [`rgb(${round(mix(240, 206, k))},${round(mix(247, 224, k))},${round(mix(252, 240, k))})`, `rgb(${round(mix(231, 184, k))},${round(mix(242, 208, k))},${round(mix(249, 229, k))})`]; };

  /* ── 1. 왜 꺾일까: 경계 위 3 µm 를 훑는 빛의 마루. 공기에서의 파장은 600 nm ── */
  const AD = 3, LAM = .6, ROW = .8;
  const reach = s => AD * sinD(s.a), th2 = s => M.refract(1, s.n, s.a), late = s => reach(s) / s.n;
  const geo = m => {
    const {w, h, A, small} = m, W = w - A.x0, y0 = small ? 4 : A.y0 + 4, yb = y0 + (h - y0) * (small ? .49 : .52), k = min(W / 7.4, (h - y0) / (small ? 5.1 : 4.35)), cx = A.x0 + W * (small ? .53 : .5);
    const a = m.s.a, G = reach(m.s), R = min(2.2, (yb - y0 - (small ? 13 : 34)) / k / max(.05, cosD(a)) - G);
    return {k, yb, cx, x0: cx - AD / 2 * k, G, R: max(.25, R), a, b: th2(m.s), n: m.s.n};
  };
  /* 경계의 x 를 지나는 빛이 A 가 닿은 뒤로 s 만큼 간 자리 */
  const at = (q, x, s) => {
    const g = x * sinD(q.a), u = s < g;
    return [q.x0 + (x + (u ? (s - g) * sinD(q.a) : (s - g) / q.n * sinD(q.b))) * q.k, q.yb + (u ? (s - g) * cosD(q.a) : (s - g) / q.n * cosD(q.b)) * q.k];
  };
  const front = (q, s) => { const x = s / max(1e-6, sinD(q.a)), p = [at(q, 0, s)]; if (x > 0 && x < AD) p.push([q.x0 + x * q.k, q.yb]); p.push(at(q, AD, s)); return p; };
  /* 두 마루 자리 사이의 띠 */
  const band = (g, q, a, b, c) => {
    const p = front(q, a);
    if (a < q.G && b > q.G) p.push([q.x0 + AD * q.k, q.yb]);
    p.push(...front(q, b).reverse());
    if (a < 0 && b > 0) p.push([q.x0, q.yb]);
    pen.area(g, p, c);
  };
  /* 따라가는 마루의 자리 */
  const V = .52;
  const lead = m => {
    const q = m.mem, u = m.ui, G = reach(m.s);
    if (u.dir) return still ? G : G + (q.t || 0) * .3 % LAM;
    if (u.pick) { const t = (q.t || 0) % 5.2; return still ? 0 : min(0, -1.75 + t * .5); }
    if (u.hold) { const t = still ? 99 : (q.t || 0) % 9.6; return t < 2 ? -1.4 + t * .7 : t < 3 ? 0 : min(G, (t - 3) * V * 1.35); }
    if (u.still) return G * .72;
    return ((q.t || 0) * V + (u.walk ? 0 : 1.2)) % ((u.walk ? ROW * 8 : LAM * 11)) - (u.walk ? 1.75 : 1.8);
  };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  /* 위에서 본 걷는 사람. a 는 걷는 방향, ph 는 발걸음 */
  const walker = (g, x, y, a, z, ph, c) => {
    g.save();
    g.translate(x, y);
    oval(g, 2 * z, 4 * z, 10 * z, 12 * z, 'rgba(60,50,30,.18)');
    g.rotate(a);
    for (const f of [-1, 1]) oval(g, f * sin(ph) * 7 * z, f * 4.4 * z, 5 * z, 2.7 * z, '#4b4238');
    for (const f of [-1, 1]) oval(g, -f * sin(ph) * 5 * z + 1 * z, f * 11.5 * z, 3.2 * z, 2.8 * z, '#efc7a2');
    oval(g, 0, 0, 5.6 * z, 11.6 * z, c);
    pen.dot(g, z, 0, 6 * z, '#43352c');
    pen.dot(g, 2.6 * z, -1.4 * z, 2 * z, 'rgba(255,255,255,.18)');
    g.restore();
  };
  const ground = (g, w, h, q, m) => {
    const X = m.A.x0 ? m.A.x0 - 60 : 0;
    pen.fade(g, 0, 0, w, q.yb, '#eef0f1', '#e4e7e9');
    /* 보도블록 */
    const B = m.small ? 26 : 44;
    g.save();
    g.beginPath(); g.rect(0, 0, w, q.yb); g.clip();
    for (let j = 0, y = q.yb; y > -B; y -= B / 2, j++) {
      pen.line(g, [[X, y], [w, y]], '#d3d8dc', 1);
      for (let x = X + (j % 2) * B / 2; x < w; x += B) pen.line(g, [[x, y], [x, y - B / 2]], '#d3d8dc', 1);
    }
    g.restore();
    pen.fade(g, 0, q.yb, w, h - q.yb, '#f1dfb6', '#ead3a2');
    for (let i = 0; i < (m.small ? 150 : 420); i++) {
      const a = (i * 7919 % 1009) / 1009, b = (i * 6101 % 997) / 997;
      pen.dot(g, X + (w - X) * a, q.yb + 5 + (h - q.yb) * b, i % 5 ? .9 : 1.6, i % 3 ? 'rgba(160,122,60,.34)' : 'rgba(255,250,232,.8)');
    }
    pen.box(g, 0, q.yb - 3, w, 6, 0, '#b9a479');
    if (!X) return;
    const s = g.createLinearGradient(X - 10, 0, X + 130, 0);
    s.addColorStop(0, '#f7f8f9'); s.addColorStop(1, 'rgba(247,248,249,0)');
    g.fillStyle = '#f7f8f9'; g.fillRect(0, 0, X - 9, h);
    g.fillStyle = s; g.fillRect(X - 10, 0, 140, h);
  };
  const slab = (g, w, h, q, m) => {
    pen.fade(g, 0, 0, w, h, '#fbfcfd', '#f3f7fa');
    const X = m.A.x0 ? m.A.x0 + 6 : -20, [a, b] = glassy(q.n);
    g.save();
    g.beginPath(); g.roundRect(X, q.yb, w - X + 30, h - q.yb + 30, m.small ? 0 : 14); g.clip();
    pen.fade(g, X, q.yb, w - X, h - q.yb, a, b);
    for (const [x, W] of m.small ? [[.72, 26]] : [[.62, 60], [.74, 22]]) pen.area(g, [[X + (w - X) * x + 110, q.yb], [X + (w - X) * x + 110 + W, q.yb], [X + (w - X) * x + W - 60, h], [X + (w - X) * x - 60, h]], 'rgba(255,255,255,.26)');
    pen.box(g, X, q.yb, w - X + 30, m.small ? 3 : 5, 0, 'rgba(255,255,255,.85)');
    g.restore();
    g.beginPath(); g.roundRect(X, q.yb, w - X + 30, h - q.yb + 30, m.small ? 0 : 14);
    g.strokeStyle = '#84a6bf'; g.lineWidth = 2; g.stroke();
  };
  /* 넓은 등: 빛의 마루와 나란한 면에서 빛이 나온다 */
  const panel = (g, q, m) => {
    const s = -q.R, a = at(q, 0, s), b = at(q, AD, s), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = max(m.small ? 26 : 46, hypot(b[0] - a[0], b[1] - a[1])) + (m.small ? 8 : 16), z = m.small ? .6 : 1;
    g.save();
    g.translate(...c);
    g.rotate(atan2(-sinD(q.a), cosD(q.a)));
    pen.box(g, -L / 2 + 3, -30 * z + 4, L, 28 * z, 7 * z, 'rgba(40,50,60,.16)');
    pen.box(g, -L / 2, -30 * z, L, 28 * z, 7 * z, '#4a5763');
    pen.box(g, -L / 2 + 6 * z, -25 * z, L - 12 * z, 7 * z, 3 * z, '#647381');
    pen.box(g, -L / 2 + 5 * z, -5 * z, L - 10 * z, 6 * z, 2, LIGHT);
    g.restore();
    return c;
  };
  const lampAt = (q, m) => { const s = -q.R, a = at(q, 0, s), b = at(q, AD, s), z = m.small ? 9 : 15; return [(a[0] + b[0]) / 2 - sinD(q.a) * z, (a[1] + b[1]) / 2 - cosD(q.a) * z]; };

  const why = {
    k: '까닭', nick: '꺾이는 까닭', s: {a: 60, n: 1.5}, b: {a: 60, n: 1.5}, act: 'n', cols: '1.05fr 1.05fr 1.15fr 1fr',
    n: {
      a: {i: 1, at: [0, 0], n: '입사각', min: 0, max: 85, step: 1, c: AIR, fmt: deg, tag: () => ''},
      n: {i: 1, at: [0, 1], n: '유리의 굴절률', d: 2, min: 1, max: 2.5, step: .01, x0: 1, c: IDX, tag: s => kind(s.n)},
      g: {at: [1, 0], n: '공기에서 간 거리', u: 'µm', d: 1, c: AIR, f: reach, hi: () => 3.3, e: s => `3 µm × sin ${tint(AIR, deg(s.a))}`},
      v: {at: [1, 1], n: '유리 속 빠르기', u: '× 10⁸ m/s', d: 2, c: GLASS, f: s => M.speed(s.n) / 1e8, hi: () => 3.3, tag: () => '', e: s => `3.00 ÷ ${tint(IDX, num(s.n, 2))}`},
      d: {at: [2, 0], n: '그동안 유리에서 간 거리', u: 'µm', d: 1, c: GLASS, f: late, hi: () => 3.3, e: s => `${tint(AIR, num(reach(s), 1) + ' µm')} ÷ ${tint(IDX, num(s.n, 2))}`},
      L: {at: [2, 1], n: '유리 속 파장', u: 'nm', c: GLASS, f: s => 600 / s.n, hi: () => 660, e: s => `600 nm ÷ ${tint(IDX, num(s.n, 2))}`},
      b: {at: [3, 0], n: '굴절각', c: OUT, t: OUTT, f: th2, fmt: deg, hi: () => 90, tag: () => '', e: s => `sin ${tint(OUTT, deg(th2(s)))} = ${tint(GLASS, num(late(s), 1))} ÷ 3`},
    },
    l: [['a', 'g', '늦게 닿는 만큼'], ['n', 'v', '굴절률만큼 느려져요'], ['g', 'd', '같은 시간 동안'], ['v', 'd'], ['v', 'L'], ['d', 'b', '적게 가서 누워요']],
    enter(m, st) { m.mem.t = 0; if (st.ui && st.ui.keepT) m.mem.t = 2; },
    steps: [
      {
        k: '예상', h: '줄 맞춰 걷다가<br>모래밭에 비스듬히 들어가요', p: '모래밭에서는 걸음이 느려져요. 대열은 가, 나, 다 가운데 어느 쪽으로 가게 될까요?',
        s: {a: 45, n: 1.5}, b: {a: 45}, show: [], ui: {walk: 1, pick: 1}, ask: ['가 길', '나 길', '다 길'], ok: 2,
        a: {
          h: '다 길이에요. 먼저 들어간<br>쪽부터 느려져서 돌아요', show: [], ui: {walk: 1, rope: 1}, enter: m => { m.mem.t = 2.2; },
          p: ['반대쪽이에요. 줄의 한쪽 끝은 모래에서 천천히, 다른 끝은 아직 길에서 빨리 걸어요. 그래서 느린 쪽으로 돌아요.', '두 끝이 동시에 들어가면 그대로 가요. 하지만 비스듬하면 한쪽 끝이 먼저 느려지고, 그사이 다른 끝이 앞질러 가요.', '맞아요. 한쪽 끝은 모래에서 천천히 걷고, 다른 끝은 아직 길에서 빨리 걸어요. 그래서 줄이 느린 쪽으로 돌아요.'],
        },
        go: '빛도 그럴까요?',
      },
      {
        k: '파면', h: '빛도 유리에 먼저 닿은<br>쪽부터 느려져요', p: '노란 줄은 빛의 마루예요. 이렇게 이어진 줄을 파면이라고 해요. 까만 줄의 왼쪽 끝 A가 먼저 유리에 들어가요. 아주 크고 느리게 그렸어요.',
        s: {a: 60, n: 1.5}, show: ['v'], lit: ['n', 'v'], ui: {wave: 1, mark: 1},
      },
      {
        k: '파장', h: '느려진 만큼<br>마루 사이도 좁아져요', p: '두 점은 똑같은 박자로 깜빡여요. 1초에 지나가는 마루의 수, 진동수는 그대로거든요. 느려지면 마루 사이의 간격인 파장이 줄어요.',
        s: {a: 60, n: 1.5}, show: ['v', 'L'], lit: ['v', 'L'], ui: {wave: 1, lam: 1, beat: 1},
      },
      {
        k: '같은 시간', h: 'B가 D까지 가는 동안<br>A는 E까지만 가요', p: '공기에서 2.6 µm를 가는 시간에 유리에서는 1.7 µm밖에 못 가요. 그래서 새 파면 ED는 처음보다 눕고, 빛의 방향이 꺾여요.',
        s: {a: 60, n: 1.5}, show: ['g', 'v', 'd', 'b'], lit: ['g', 'v', 'd', 'b'], ui: {wave: 1, hold: 1},
      },
      {
        k: '각', h: '파면이 누운 만큼<br>빛도 꺾여요', p: '빛은 파면에 수직으로 나아가요. 그래서 <b>파면과 경계가 이루는 각</b>이 빛과 법선이 이루는 각과 같아요. 같은 색끼리 견줘 보세요.',
        s: {a: 60, n: 1.5}, show: ['g', 'v', 'd', 'b'], lit: ['a', 'b'], ui: {dir: 1, ang: 1},
      },
      {
        k: '바꿔 보기', free: 1,
        h: ({s}) => (s.n < 1.005 ? '빠르기가 그대로라서<br>꺾이지 않아요' : !s.a ? '곧게 들어가면 꺾이지 않고<br>느려지기만 해요' : `빠르기가 ${num(100 / s.n)} %로 줄어서<br>${deg(s.a)}가 ${deg(th2(s))}로 꺾여요`),
        p: '등을 끌거나 굴절률을 바꿔 보세요. 법선과 이루는 각이 작은 쪽이 느린 쪽이고, 굴절률이 큰 쪽, 파장이 짧은 쪽이에요.', ui: {k: 1, wave: 1, ang: 1, lam: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '유리에 곧게 들어가면<br>무엇이 달라질까요?', p: '입사각이 0°예요. 유리 쪽은 가려 두었어요.',
            s: {a: 0, n: 1.5}, show: [], fix: 1, lit: ['a', 'n'], ui: {wave: 1, half: 1}, ask: ['달라지는 게 없다', '빠르기와 파장', '나아가는 방향'], ok: 1, keep: 1, after: {half: 0, lam: 1}, then: m => { m.show = ['v', 'L']; m.lit = ['a', 'n', 'v', 'L']; },
            yes: '맞았어요. 방향은 그대로고<br>느려지면서 파장이 짧아져요', yp: '파면의 양 끝이 한꺼번에 닿으면 앞질러 가는 쪽이 없어서 돌지 않아요. 꺾이려면 두 끝이 닿는 때가 달라야 해요.',
            why: ['꺾이지 않는다고 아무 일도 없는 건 아니에요. 유리 속에서 빛의 빠르기는 c ÷ n이에요.', '', '파면의 왼쪽 끝과 오른쪽 끝 가운데 어느 쪽이 먼저 닿는지 보세요.'],
          },
          {
            h: '유리 속 마루 간격을<br>공기의 절반으로 만들어 보세요', p: '입사각은 60° 그대로예요. 굴절률만 바꿀 수 있어요.',
            s: {a: 60, n: 1.5}, show: [], fix: ['a'], ui: {wave: 1, lam: 1, nolam: 1}, btn: '절반이에요', ok: m => abs(m.s.n - 2) < .035, after: {nolam: 0},
            yes: '맞았어요. 굴절률이 2면<br>빠르기도 파장도 절반이에요', yp: '파장은 300 nm가 됐어요. 물은 1.33, 유리는 1.5에서 1.9쯤, 다이아몬드는 2.42예요. 다이아몬드 속에서는 절반보다 더 느려요.',
            no: m => (m.s.n < 2 ? '유리 속 간격이 아직 공기의 절반보다 넓어요.' : '유리 속 간격이 공기의 절반보다 좁아졌어요.'),
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const p = lampAt(geo(m), m); return [{id: 'lamp', x: p[0], y: p[1], r: 44}]; },
    pull(m, id, x, y) { const q = geo(m); m.set({a: clamp(round(atan2(q.cx - x, max(1, q.yb - y)) / RAD), 0, 85)}, 'a'); },
    tick(m, e) { m.mem.t = (m.mem.t || 0) + e; },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, q = geo(m), S = lead(m), {k, yb, x0, G} = q, xD = x0 + AD * k, W = w;
      if (ui.walk) {
        ground(g, w, h, q, m);
        if (ui.pick) {
          const o = [q.cx, yb + 6], L = (h - yb) * (small ? .98 : .94);
          [[71, '가'], [45, '나'], [th2(s), '다']].forEach(([a, t], i) => {
            const e = [o[0] + sinD(a) * min(L / cosD(a), L * 1.55) * .84, o[1] + cosD(a) * min(L / cosD(a), L * 1.55) * .84];
            pen.line(g, [o, e], '#7d5f2c', small ? 3 : 4, small ? [7, 5] : [11, 8]);
            pen.arrow(g, mix(o[0], e[0], .93), mix(o[1], e[1], .93), ...e, '#7d5f2c', small ? 4 : 6);
            pen.chip(g, t, e[0] + (small ? 16 : 24), e[1] - (small ? 3 : 4) - (i ? 0 : 2), fs + (small ? 1 : 3), {c: '#6b4a12', W});
          });
        }
        const N = 5, z = clamp(AD * cosD(s.a) * k / N / 25, .42, 1.25), T = m.mem.t || 0;
        for (let i = -9; i < 9; i++) {
          const r = S + i * ROW;
          if (r < -q.R - 3 || (ui.pick && r > .001)) continue;
          const on = i === 0, p = front(q, r);
          if (p[0][1] < -40 && p.at(-1)[1] < -40 || p[0][1] > h + 60) continue;
          if (on || !small) pen.line(g, p, on ? '#d9640c' : 'rgba(70,90,110,.35)', on ? (small ? 3 : 5) : 2);
          for (let j = 0; j < N; j++) {
            const x = (j + .5) / N * AD, c = at(q, x, r), inn = r > x * sinD(s.a);
            walker(g, c[0], c[1], PI / 2 - (inn ? q.b : q.a) * RAD, z, (r - (inn ? (r - x * sinD(s.a)) * (1 - 1 / s.n) : 0)) * 11 + j * .9 + i, on ? '#e8843a' : '#7f9fc2');
          }
        }
        if (!small || !ui.pick) {
          pen.chip(g, '길: 빨리 걸어요', small ? 8 : w - 24, yb - (small ? 18 : 28), fs, {al: small ? 'left' : 'right', c: C.soft, W});
          pen.chip(g, '모래밭: 느려져요', small ? 8 : w - 24, yb + (small ? 18 : 28), fs, {al: small ? 'left' : 'right', c: '#7a5716', W});
        }
        return;
      }

      slab(g, w, h, q, m);
      /* 빛의 띠와 마루 */
      const lo = -q.R, hi = G + (h - yb) / k / max(.2, cosD(q.b)) * s.n + 1, fade = ui.dir ? .35 : ui.hold ? .55 : 1;
      g.save();
      g.beginPath(); g.rect(0, 0, w, ui.half ? yb : h); g.clip();
      band(g, q, lo, hi, `rgba(255,214,120,${.2 * fade})`);
      for (let i = ceil((lo - S) / LAM - .5); i <= floor((hi - S) / LAM); i++) {
        const c = S + i * LAM, z = (a, b, x) => { const p = max(lo, c - a), r = min(hi, c + b); if (r > p) band(g, q, p, r, `rgba(243,166,40,${x * fade})`); };
        z(LAM * .28, LAM * .28, .24);
        z(LAM * .16, LAM * .16, .34);
        z(LAM * .06, LAM * .06, .75);
      }
      g.restore();
      if (ui.half) {
        pen.text(g, '?', q.cx, mix(yb, h, .52), small ? 44 : 90, {c: '#6d8ba3', w: 600, halo: 0});
      }
      if (!small || ui.half || ui.k) {
        pen.text(g, '공기', w - (small ? 10 : 26), yb - (small ? 14 : 22), fs, {al: 'right', c: C.soft, halo: 4});
        pen.text(g, `유리 ${num(s.n, 2)}`, w - (small ? 10 : 26), yb + (small ? 16 : 25), fs, {al: 'right', c: '#3d607a', halo: 0});
      }
      panel(g, q, m);
      const dotAt = (p, t, c, dx, dy) => { pen.dot(g, ...p, small ? 5.5 : 8, '#fff'); pen.dot(g, ...p, small ? 4 : 6, c); if (t) pen.text(g, t, p[0] + dx, p[1] + dy, small ? 15 : 20, {c, w: 600, halo: 5}); };
      const line = (r, c = C.ink) => { const p = front(q, r); pen.line(g, p, 'rgba(255,255,255,.85)', small ? 6 : 9); pen.line(g, p, c, small ? 3 : 4.5); return p; };
      const u = small ? 12 : 18;
      if (ui.mark) {
        const p = line(S);
        dotAt(p[0], 'A', GLASS, -u, small ? 2 : 4);
        dotAt(p.at(-1), 'B', AIR, u, -(small ? 2 : 4));
      }
      if (ui.hold) {
        const f = clamp(S / G, 0, 1), A0 = [x0, yb], B0 = at(q, AD, 0), D = [xD, yb], done = f > .995;
        if (S > -.01) {
          pen.line(g, front(q, 0), C.ink, small ? 2 : 3, [6, 5]);
          pen.line(g, [A0, D], '#6f8596', small ? 2.5 : 3.5);
          const B1 = at(q, AD, S), A1 = at(q, 0, S);
          pen.line(g, [B0, B1], AIR, small ? 5 : 8);
          pen.line(g, [A0, A1], GLASS, small ? 5 : 8);
          const pp = line(S);
          dotAt(A0, 'A', GLASS, -u, -(small ? 5 : 8));
          dotAt(B0, 'B', AIR, small ? 0 : 4, -(small ? 13 : 21));
          dotAt(done ? D : pp.at(-1), done ? 'D' : '', AIR, u, -(small ? 5 : 9));
          dotAt(A1, done ? 'E' : '', GLASS, -(small ? 6 : 10), small ? 14 : 21);
          /* 막 떠났을 때는 이름표가 A, B 를 덮으므로 조금 간 뒤에 보인다 */
          g.save();
          g.globalAlpha = clamp((S - .3) / .25, 0, 1);
          pen.chip(g, `${num(S, 1)} µm`, mix(B0[0], B1[0], .5) + (small ? 9 : 16), mix(B0[1], B1[1], .5) - (small ? 11 : 18), fs + (small ? 0 : 1), {al: 'left', c: AIR, W});
          pen.chip(g, `${num(S / s.n, 1)} µm`, mix(A0[0], A1[0], .5) - (small ? 8 : 14), mix(A0[1], A1[1], .55) + (small ? 6 : 6), fs + (small ? 0 : 1), {al: 'right', c: GLASS, W});
          g.restore();
          if (done && !small) pen.chip(g, '3 µm', mix(A0[0], D[0], .5), yb - 20, 15, {c: '#4c6274'});
        } else {
          const p = line(S);
          dotAt(p[0], 'A', GLASS, -u, small ? 2 : 4);
          dotAt(p.at(-1), 'B', AIR, u, -(small ? 2 : 4));
        }
      }
      if (ui.ang) {
        const o = [q.cx, yb], up = small ? 92 : 168, dn = min(h - yb - 8, small ? 100 : 190), r = small ? 32 : 58, tip = (small ? 100 : 205);
        const inn = min(tip, (q.R + G / 2) * k - (small ? 6 : 12));
        if (ui.dir) {
          line(0); line(G);
          const rr = small ? 30 : 54;
          if (s.a > 2) { arc(g, x0, yb, rr, -s.a * RAD, 0, AIR, small ? 4 : 6); arc(g, xD, yb, rr, PI - q.b * RAD, PI, OUT, small ? 4 : 6); }
          /* 파면과 경계 사이의 각이 90° 돌며 법선 쪽으로 옮겨 가 빛과 법선 사이의 각에 꼭 겹친다 */
          if (!still && s.a > 2) {
            const T = m.mem.t || 0, f = key(T, [[0, 0], [1.1, 0], [3.3, 1], [7, 1], [7.8, 1]]), z = key(T, [[0, 0], [.6, 1], [6.9, 1], [7.7, 0], [7.8, 0]]), rw = mix(rr, r, f), L = rr * 1.5;
            for (const [X0, a0, a1, c, fill] of [[x0, -s.a * RAD, 0, AIR, 'rgba(35,96,196,.24)'], [xD, PI - q.b * RAD, PI, OUT, 'rgba(217,100,12,.26)']]) {
              g.save();
              g.globalAlpha = z;
              g.translate(mix(X0, o[0], f), yb);
              g.rotate(-PI / 2 * f);
              g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, rw + (small ? 6 : 11), a0, a1); g.closePath(); g.fillStyle = fill; g.fill();
              for (const a of [a0, a1]) pen.line(g, [[0, 0], [cos(a) * L, sin(a) * L]], c, small ? 2 : 3);
              arc(g, 0, 0, rw, a0, a1, c, small ? 4 : 6);
              g.restore();
            }
          }
          dotAt([x0, yb], 'A', GLASS, -u, small ? 3 : 5);
          dotAt([xD, yb], 'D', AIR, u, small ? 3 : -8);
        }
        pen.line(g, [[o[0], yb - up], [o[0], yb + dn]], '#5f7383', 1.8, [7, 6]);
        if (!small) pen.text(g, '법선', o[0] + 8, yb - up + 4, 15, {al: 'left', c: C.soft});
        pen.arrow(g, o[0] - sinD(s.a) * inn, yb - cosD(s.a) * inn, o[0] - sinD(s.a) * 4, yb - cosD(s.a) * 4, AIR, small ? 4 : 6);
        pen.arrow(g, ...o, o[0] + sinD(q.b) * min(tip, dn / cosD(q.b)), yb + cosD(q.b) * min(tip, dn / cosD(q.b)), OUT, small ? 4 : 6);
        if (s.a > 2) {
          arc(g, ...o, r, -PI / 2 - s.a * RAD, -PI / 2, AIR, small ? 4 : 6);
          arc(g, ...o, r, PI / 2 - q.b * RAD, PI / 2, OUT, small ? 4 : 6);
          const a = max(14, s.a) / 2, b = max(14, q.b) / 2, z = r + (small ? 17 : 27);
          pen.chip(g, deg(s.a), o[0] - sinD(a) * z, yb - cosD(a) * z, fs + (small ? 0 : 1), {c: AIR});
          pen.chip(g, deg(q.b), o[0] + sinD(b) * z, yb + cosD(b) * z, fs + (small ? 0 : 1), {c: OUTT});
        }
      }
      if (ui.lam) {
        /* 공기 쪽 자는 오른쪽 가장자리, 유리 쪽 자는 왼쪽 가장자리에 댄다 */
        const z = small ? 11 : 20, c1 = cosD(s.a), s1 = sinD(s.a), c2 = cosD(q.b), s2 = sinD(q.b), t = .28 * k, a = [xD + c1 * z - s1 * t, yb - s1 * z - c1 * t], l1 = LAM * k, l2 = l1 / s.n;
        const b = [x0 - c2 * z + s2 * t, yb + s2 * z + c2 * t];
        pen.span(g, a[0], a[1], a[0] - s1 * l1, a[1] - c1 * l1, AIR, small ? 3 : 4, small ? 5 : 8);
        pen.span(g, b[0], b[1], b[0] + s2 * l2, b[1] + c2 * l2, GLASS, small ? 3 : 4, small ? 5 : 8);
        pen.chip(g, ui.nolam ? '공기' : '600 nm', a[0] - s1 * l1 / 2 + c1 * z + (small ? 0 : 4), a[1] - c1 * l1 / 2 - s1 * z * .8 - (s.a > 70 ? 8 : 0), fs, {al: 'left', c: AIR, W});
        pen.chip(g, ui.nolam ? '유리' : `${num(600 / s.n)} nm`, b[0] + s2 * l2 / 2 - c2 * z, b[1] + c2 * l2 / 2 + s2 * z * .5, fs, {al: 'right', c: GLASS, W});
      }
      if (ui.beat) for (const [j, c] of [[-2.5, AIR], [2.5, GLASS]]) {
        const sp = G / 2 + j * LAM, p = at(q, AD / 2, sp), f = still ? 1 : max(0, cos(TAU * (S - sp) / LAM)) ** 5;
        pen.dot(g, ...p, (small ? 7 : 11) + f * (small ? 5 : 9), `rgba(255,255,255,${.45 + f * .5})`);
        pen.dot(g, ...p, small ? 6 : 9, '#fff');
        pen.dot(g, ...p, (small ? 4.2 : 6.5), c);
        if (f > .25) { g.beginPath(); g.arc(...p, (small ? 9 : 14) + f * (small ? 4 : 7), 0, 7); g.strokeStyle = c; g.lineWidth = small ? 2 : 3; g.stroke(); }
      }
      if (ui.k) { const p = lampAt(q, m); pen.knob(g, p[0], p[1], AIR, -s.a * RAD, m.hot || m.hold, small ? 11 : 13); }
    },
  };

  /* ── 2. 얼마나 꺾일까: 반원 유리의 가운데로 쏜 레이저. 원의 반지름 10 cm ── */
  const RED = '#e2382c', R3 = 1.73, up = s => 10 * sinD(s.a), dn = s => up(s) / s.n;
  const disc = m => {
    const {w, h, A, small, ui} = m, W = w - A.x0, y0 = small ? 6 : A.y0 + 6, H = h - y0 - (small ? 8 : 14), R = H / (ui.rev ? 2.36 : 2.42);
    return {R, x: A.x0 + W * (small ? (ui.rec ? .37 : .5) : ui.rec ? .36 : .47), y: y0 + R * (ui.rev ? 1.05 : 1.37)};
  };
  const laser = (g, o, R, a, c, z, back) => {
    /* a 는 위쪽 법선에서 왼쪽으로 잰 각. back 이면 아래에서 거꾸로 쏜다 */
    const d = back ? -1 : 1, u = [-sinD(a) * d, -cosD(a) * d], p = [o.x + u[0] * R * 1.06, o.y + u[1] * R * 1.06], L = R * .34;
    g.save();
    g.translate(...p);
    g.rotate(atan2(u[1], u[0]));
    pen.box(g, 3, -10 * z + 4, L, 20 * z, 6 * z, 'rgba(30,40,55,.16)');
    pen.box(g, 0, -10 * z, L, 20 * z, 6 * z, '#4a5763');
    pen.box(g, 0, -10 * z, 9 * z, 20 * z, 3 * z, '#2f3b46');
    pen.box(g, L * .3, -6.4 * z, L * .56, 4.4 * z, 2 * z, '#74838f');
    pen.box(g, -3 * z, -3.4 * z, 5 * z, 6.8 * z, 1.5 * z, c);
    g.restore();
  };
  /* 저절로 도는 레이저의 각. 막대나 손잡이를 만지면 멈추고 그 값을 따른다 */
  const SWING = {
    ask: [[0, 10], [.7, 10], [3, 30], [7.2, 30], [8.6, 10]],
    twice: [[0, 60], [4.4, 60], [5.6, 30], [6.8, 30], [8.8, 60]],
    same: [[0, 60], [4.6, 60], [5.5, 44], [6.4, 44], [7.3, 28], [8.2, 28], [9.4, 60]],
  };
  const auto = m => !still && !m.mem.own && !m.tw && !m.hold;
  /* 빛 토막: 길 P = [[x, y, 그 구간의 빠르기], …] 를 따라 달린다. 유리에서는 n 배 느리고 그만큼 짧다 */
  const run = (g, P, z, t, c = RED) => {
    const V = 105 * z, L = P.slice(1).map((p, i) => hypot(p[0] - P[i][0], p[1] - P[i][1]) / V / p[2]), all = L.reduce((a, b) => a + b, 0), gap = .8, on = .24;
    const at = u => { let i = 0; while (i < L.length - 1 && u > L[i]) u -= L[i++]; const k = clamp(u / max(1e-6, L[i]), 0, 1); return [mix(P[i][0], P[i + 1][0], k), mix(P[i][1], P[i + 1][1], k)]; };
    for (let u = t % gap; u < all + on; u += gap) {
      const a = max(0, u - on), b = min(all, u), p = [at(a)];
      if (b <= a) continue;
      let q = 0;
      L.forEach((l, i) => { q += l; if (q > a && q < b) p.push(P[i + 1]); });
      p.push(at(b));
      pen.line(g, p, c, 10 * z);
      pen.line(g, p, '#fff', 4 * z);
    }
  };
  /* 유리 쪽 길이를 떼어 공기 쪽 길이 옆에 대어 보기. k 옮겨 간 정도, more 나머지를 채운 정도 */
  const lay = (g, m, o, P1, P2, k, more) => {
    const {x, R} = o, l = m.small ? 5 : 8, d = P2[0] - x, y = mix(P2[1], P1[1] + (l + 3) * (m.s.a > 74 ? -1 : 1), k), q = x - d * k, n = m.s.n;
    if (k <= 0 || d < 4) return;
    pen.line(g, [[q, y], [q + d, y]], '#fff', l + 4, [1e4]);
    pen.line(g, [[q, y], [q + d, y]], GLASS, l, [1e4]);
    if (more <= 0) return;
    for (let i = 1; i < n - .004; i++) {
      const a = x - d * i, b = max(x - d * min(n, i + 1), x - d * mix(1, n, more));
      if (b < a) { pen.line(g, [[a, y], [b, y]], '#fff', l + 4, [1e4]); pen.line(g, [[a - 1.5, y], [b, y]], i % 2 ? '#d08cc8' : GLASS, l, [1e4]); }
    }
    if (more > .98 && P1[0] < x - R * .2) pen.chip(g, `${trim(n, 2)}배`, x + (m.small ? 7 : 12), min(P1[1], o.y - R * .2 - (m.small ? 26 : 34)) + (m.s.a < 28 ? (m.small ? 27 : 34) : 0), m.fs, {al: 'left', c: GLASS, W: m.w});
  };
  /* 레이저 빛: 굵은 띠와 그 위를 달리는 밝은 점. 유리에서는 점도 n 배 느리게 간다 */
  const beam = (g, p, q, c, z, t, v, part = 1) => {
    const L = hypot(q[0] - p[0], q[1] - p[1]), e = [mix(p[0], q[0], part), mix(p[1], q[1], part)], G = 46 * z * v;
    if (part <= 0 || L < 1) return;
    pen.line(g, [p, e], c.replace('rgb', 'rgba').replace(')', ',.2)'), 13 * z);
    pen.line(g, [p, e], c, 4.6 * z);
    if (still) for (let d = (t * 90 * z * v) % G; d < L * part; d += G) pen.dot(g, mix(p[0], q[0], d / L), mix(p[1], q[1], d / L), 2.3 * z, '#fff');
  };
  const REDC = 'rgb(226,56,44)', VIOC = 'rgb(124,58,196)';
  const sinPic = (g, w, h, m) => {
    /* 가로 공기 쪽 길이, 세로 유리 쪽 길이 */
    const x0 = 9, y0 = h - 20, X = v => x0 + (w - x0 - 10) * v / 10, Y = v => y0 - (y0 - 8) * v / 10, s = m.s, see = pen.wide(g, '공기 쪽 길이', 13) < w - 22;
    pen.line(g, [[x0, 5], [x0, y0], [w - 6, y0]], C.line, 1.6);
    if (m.b.n !== s.n) pen.line(g, [[X(0), Y(0)], [X(10), Y(10 / m.b.n)]], '#c3cdd5', 2.2);
    pen.line(g, [[X(0), Y(0)], [X(10), Y(10 / s.n)]], GLASS, 3);
    for (const r of m.mem.rec || []) if (m.ui.rec) pen.dot(g, X(10 * sinD(r)), Y(10 * sinD(r) / s.n), 4, C.mute);
    pen.line(g, [[X(up(s)), y0], [X(up(s)), Y(dn(s))]], AIR, 1.4, [3, 3]);
    pen.dot(g, X(up(s)), Y(dn(s)), 7, '#fff');
    pen.dot(g, X(up(s)), Y(dn(s)), 5.2, GLASS);
    if (see) pen.text(g, '공기 쪽 길이', w - 7, h - 8, 13, {al: 'right', c: C.soft, halo: 0});
  };
  const ratio = {
    k: '각도', nick: '꺾이는 각도', s: {a: 60, n: R3}, b: {a: 60, n: R3}, act: 'a', cols: '1.05fr 1fr 1.25fr 1.1fr',
    n: {
      a: {i: 1, at: [0, 0], n: '입사각', min: 0, max: 85, step: 1, c: AIR, fmt: deg, tag: () => ''},
      n: {i: 1, at: [0, 1], n: '유리의 굴절률', d: 2, min: 1, max: 2.5, step: .01, x0: 1, c: IDX, tag: s => kind(s.n)},
      u: {at: [1, 0], n: '공기 쪽 길이', u: 'cm', d: 1, c: AIR, f: up, hi: () => 11, e: s => `10 cm × sin ${tint(AIR, deg(s.a))}`},
      d: {at: [2, .5], n: '유리 쪽 길이', u: 'cm', d: 1, c: GLASS, f: dn, e: s => `${tint(AIR, num(up(s), 1) + ' cm')} ÷ ${tint(IDX, num(s.n, 2))}`, pic: sinPic},
      b: {at: [3, .5], n: '굴절각', c: OUT, t: OUTT, f: s => M.refract(1, s.n, s.a), fmt: deg, hi: () => 90, e: s => `sin ${tint(OUTT, deg(M.refract(1, s.n, s.a)))} = ${tint(GLASS, num(dn(s), 1))} ÷ 10`},
    },
    l: [['a', 'u', '법선까지 재면'], ['u', 'd', '언제나 같은 비'], ['n', 'd', '굴절률이 클수록 짧아져요'], ['d', 'b']],
    enter(m, st) { const q = m.mem; q.t = q.t || 0; q.rec = []; q.wait = 0; q.go = null; q.n0 = null; q.seen = null; q.c = 0; q.own = 0; q.when = []; },
    /* 막대를 만지면 저절로 돌던 레이저는 그 값을 따른다 */
    touch(m) { m.mem.own = 1; },
    steps: [
      {
        k: '예상', h: '30°로 쏘면 17°로 꺾여요.<br>60°로 쏘면 몇 도일까요?', p: '레이저를 반원 유리의 한가운데로 쏘았어요. 각은 경계에 세운 수직선, 법선에서부터 재요. 달리는 빛 토막은 아주 느리게 그렸어요.',
        s: {a: 30, n: R3}, b: {a: 30}, show: [], ui: {ang: 1, swing: 'ask'}, ask: ['두 배인 34°', '34°보다 작다', '34°보다 크다'], ok: 1,
        a: {
          h: '30°예요. 각도끼리는<br>비례하지 않아요', show: ['b'], s: {a: 60}, ui: {ang: 1, swing: 'twice'}, enter: m => { m.mem.c = 0; },
          p: ['입사각이 두 배가 됐지만 굴절각은 두 배보다 작아요. 그렇다면 무엇이 비례할까요?', '맞아요. 입사각은 두 배가 됐지만 굴절각은 두 배에 못 미쳐요. 그렇다면 무엇이 비례할까요?', '입사각이 두 배가 됐지만 굴절각은 두 배보다 작아요. 그렇다면 무엇이 비례할까요?'],
        },
      },
      {
        k: '길이', h: '각도 대신<br>법선까지의 길이를 재요', p: '빛이 원과 만나는 두 점에서 법선까지 쟀어요. 반지름이 10 cm라서 이 길이는 10 cm × sin θ예요. 유리 쪽이 1.73배 짧아요.',
        s: {a: 60, n: R3}, show: ['u', 'd'], lit: ['a', 'u', 'd'], ui: {ang: 1, len: 1, lay: 1},
      },
      {
        k: '재 보기', h: '레이저를 옮겨 가며<br>세 번 재 보세요', p: '레이저를 끌어 놓으면 두 길이가 표에 적혀요. 각도마다 두 길이를 나누면 어떻게 될까요?',
        s: {a: 60, n: R3}, show: ['u', 'd'], lit: ['a', 'u', 'd'], fix: ['n'], ui: {k: 1, len: 1, rec: 1}, need: m => (m.mem.rec || []).length > 2,
        a: {h: '언제 재도 1.73배예요.<br>이 비가 굴절률이에요', p: '가로에 공기 쪽 길이, 세로에 유리 쪽 길이를 놓으면 원점을 지나는 곧은 선이 돼요. 기울기는 1 ÷ 1.73이에요.', show: ['u', 'd'], ui: {k: 1, len: 1, rec: 1, lay: 2}},
      },
      {
        k: '합치기', h: '굴절률 × sin은<br>경계 양쪽에서 같아요', p: '1 × sin 60° = 1.73 × sin 30°. <b>n₁ sin θ₁ = n₂ sin θ₂</b>, 스넬 법칙이에요. 유리 속 빠르기는 3 × 10⁸ ÷ 1.73, 약 1.7 × 10⁸ m/s예요.',
        s: {a: 60, n: R3}, lit: ['u', 'n', 'd', 'b'], ui: {ang: 1, len: 1, inv: 1, swing: 'same'},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.n < 1.005 ? '굴절률이 공기와 같으면<br>꺾이지 않아요' : !s.a ? '법선을 따라 쏘면<br>꺾이지 않아요' : `공기에서 ${deg(s.a)}로 쏜 빛이<br>${deg(M.refract(1, s.n, s.a))}로 꺾여요`),
        p: '레이저를 끌거나 굴절률을 바꿔 보세요. 굴절률이 클수록 더 많이 꺾여요. 공기는 1.0003이라 1로 보았고, 물은 1.33, 유리는 1.5에서 1.9쯤, 다이아몬드는 2.42예요.', ui: {k: 1, ang: 1, len: 1, inv: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '45°로 쏜 빛이 표적에<br>맞게 굴절률을 정해 보세요', p: '표적은 유리의 둥근 면 위, 법선에서 30°인 곳에 있어요. sin 45°는 0.71, sin 30°는 0.50이에요.',
            s: {a: 45, n: 1.7}, show: ['u'], fix: ['a'], ui: {shoot: 1}, btn: '빛 쏘기', throw: m => { m.mem.go = 0; return 1.7; }, ok: m => abs(m.s.n - Math.SQRT2) < .025, after: {ang: 1, len: 1, shoot: 0},
            yes: '맞혔어요.<br>굴절률은 약 1.41이에요', yp: '1 × sin 45° = n × sin 30°에서 n = 0.71 ÷ 0.50, 곧 √2예요.',
            no: m => `${deg(M.refract(1, m.s.n, 45))} 쪽으로 갔어요. 1 × sin 45° = n × sin 30°가 되는 n을 셈해 보세요.`,
          },
          {
            h: '방금 그 물질 속에서<br>빛은 얼마나 빠를까요?', p: '굴절률은 1.41이에요. 공기에서 빛의 빠르기는 3 × 10⁸ m/s예요.',
            s: {a: 45, n: 1.41}, fix: 1, ui: {ang: 1}, ask: ['2.1 × 10⁸ m/s', '4.2 × 10⁸ m/s', '3 × 10⁸ m/s'], ok: 0, after: {len: 1},
            yes: '맞았어요. 3 × 10⁸을<br>굴절률로 나눠요', yp: 'v = c ÷ n = 3 × 10⁸ ÷ 1.41 ≈ 2.1 × 10⁸ m/s예요. 물질 속에서 빛은 언제나 c보다 느려요.',
            why: ['', '굴절률을 곱했어요. 그러면 공기에서보다 빨라지는데, 빛은 물질 속에서 c보다 빠를 수 없어요.', '이건 공기에서의 빠르기예요. 빛이 꺾였다면 빠르기가 달라진 거예요.'],
          },
          {
            h: '유리 쪽에서 30°로 쏘면<br>공기로 몇 도로 나올까요?', p: '굴절률이 1.73인 유리예요. 이번에는 둥근 면 쪽에서 가운데로 쏘았어요.',
            s: {a: 60, n: R3}, show: [], fix: 1, lit: ['n'], keep: 1, ui: {rev: 1}, ask: ['60°', '30°', '17°'], ok: 0, after: {out: 1, ang: 1},
            yes: '맞았어요.<br>온 길을 거꾸로 가요', yp: '1.73 × sin 30° = 1 × sin 60°예요. 빛의 길은 거꾸로 보내도 똑같아요. 유리에서 공기로 나올 때는 법선에서 멀어져요.',
            why: ['', '그대로 곧게 나온다면 두 곳의 빠르기가 같다는 뜻이에요.', '공기에서 유리로 들어갈 때처럼 1.73으로 나눴어요. 어느 쪽이 큰 굴절률인지 다시 보세요.'],
          },
          {
            h: '빨간빛과 보랏빛을 같이 쏘면<br>어느 쪽이 더 꺾일까요?', p: '유리의 굴절률은 빛의 색마다 조금씩 달라요. 보랏빛에서 조금 더 커요.',
            s: {a: 60, n: 1.5}, show: [], fix: 1, lit: ['n'], keep: 1, ui: {two: 1}, ask: ['빨간빛', '보랏빛', '둘이 똑같다'], ok: 1, after: {split: 1},
            yes: '맞았어요. 보랏빛이 더 꺾이고<br>유리 속에서 더 느려요', yp: 'sin θ₂ = sin θ₁ ÷ n이라서 n이 크면 굴절각이 작아요. v = c ÷ n도 작고요. 진동수는 저마다 그대로예요. 두 빛의 차이는 키워 그렸어요.',
            why: ['굴절률이 큰 쪽이 법선에 더 가까워져요.', '', '굴절률이 다르면 같은 입사각이라도 굴절각이 달라요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const o = disc(m); return [{id: 'ray', x: o.x - sinD(m.s.a) * o.R * 1.24, y: o.y - cosD(m.s.a) * o.R * 1.24, r: 42}]; },
    pull(m, id, x, y) { const o = disc(m); m.mem.own = 1; m.set({a: clamp(round(atan2(o.x - x, max(1, o.y - y)) / RAD), 0, 85)}, 'a'); },
    tick(m, e) {
      const q = m.mem, s = m.s;
      q.t = (q.t || 0) + e;
      if (!m.tw) q.c = (q.c || 0) + e;
      /* 만진 뒤에는 돌던 자리에서 막대의 값으로 부드럽게 간다 */
      const K = SWING[m.ui.swing], go = K && auto(m) ? key(q.c, K) : s.a;
      q.a = !K || still || m.tw || q.a == null || auto(m) || abs(go - q.a) < .1 ? go : mix(q.a, go, 1 - Math.exp(-e * 9));
      if (q.go != null) q.go += e / 1.3;
      if (q.n0 != null && q.n0 !== s.n && m.ui.shoot) q.go = null;
      q.n0 = s.n;
      /* 잠깐 멈춘 곳에서 잰다 */
      if (m.ui.rec && !m.tw) {
        if (q.seen !== s.a || m.hold) { q.seen = s.a; q.wait = 0; } else q.wait += e;
        if (q.wait > .35 && s.a > 8 && q.rec.length < 4 && q.rec.every(r => abs(r - s.a) > 6)) { q.rec.push(s.a); (q.when = q.when || []).push(q.t); }
      }
    },
    draw(g, w, h, m) {
      const {ui, small, fs} = m, s = {...m.s, a: ui.swing && m.mem.a != null ? m.mem.a : m.s.a}, o = disc(m), {R, x, y} = o, z = small ? .62 : 1, T = m.mem.t || 0, b = M.refract(1, s.n, s.a), W = w;
      pen.fade(g, 0, 0, w, h, '#f8fafc', '#eef3f7');
      /* 각도기 */
      pen.dot(g, x, y, R, '#fff');
      g.beginPath(); g.arc(x, y, R, 0, TAU); g.strokeStyle = '#b7c5d0'; g.lineWidth = 1.6; g.stroke();
      const [ga, gb] = glassy(s.n), gr = g.createLinearGradient(x - R, y, x + R, y + R);
      gr.addColorStop(0, ga); gr.addColorStop(1, gb);
      g.beginPath(); g.arc(x, y, R, 0, PI); g.closePath(); g.fillStyle = gr; g.fill(); g.strokeStyle = '#84a6bf'; g.lineWidth = small ? 1.6 : 2.4; g.stroke();
      g.beginPath(); g.arc(x, y, R * .94, .3, 1.2); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = R * .035; g.lineCap = 'round'; g.stroke();
      pen.line(g, [[x - R, y + 1], [x + R, y + 1]], 'rgba(255,255,255,.9)', small ? 1.5 : 2.5);
      for (let a = 0; a < 360; a += small ? 10 : 5) { const l = a % 10 ? .035 : a % 30 ? .06 : .09; pen.line(g, [[x + cosD(a) * R, y + sinD(a) * R], [x + cosD(a) * R * (1 - l), y + sinD(a) * R * (1 - l)]], a < 180 ? '#7f9db4' : '#9aaab6', a % 30 ? 1 : 1.6); }
      if (!small) for (const a of [30, 60]) for (const [sx, sy] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) if (!(ui.inv && sx !== sy && abs(cosD(sy < 0 ? s.a : b) - cosD(a) * .845) * R < 24)) pen.text(g, a + '°', x + sx * sinD(a) * R * .845, y + sy * cosD(a) * R * .845, 13, {c: '#8696a3', halo: 0});
      pen.line(g, [[x, y - R * 1.02], [x, y + R * 1.02]], '#5f7383', 1.6, [7, 6]);
      if (!small) {
        if (!(ui.len && s.a < 28)) pen.text(g, '법선', x + 9, y - R * 1.02 + 2, 15, {al: 'left', c: C.soft});
        pen.text(g, '공기', x + R * (ui.rev ? -.62 : .62), y - 18, 15, {c: C.soft, halo: 0});
        pen.text(g, '유리', x + R * (ui.rev ? .72 : -.62), y + 20, 15, {c: '#3d607a', halo: 0});
      }
      const P1 = [x - sinD(s.a) * R, y - cosD(s.a) * R], P2 = [x + sinD(b) * R, y + cosD(b) * R], O = [x, y], far = (a, d) => [x + sinD(a) * R * d, y + cosD(a) * R * d];
      const src = [x - sinD(s.a) * R * 1.05, y - cosD(s.a) * R * 1.05];
      /* 처음 만지기 전: 옅은 손잡이가 끌 수 있는 길을 보여 준다 */
      if (ui.k && !ui.lay && auto(m)) {
        const a = key(m.mem.c, [[0, s.a], [1.2, s.a], [3.2, 25], [4.2, 25], [6.2, s.a], [6.6, s.a]]), r = R * 1.24, i = clamp(abs(a - s.a) / 9, 0, 1), c = M.refract(1, s.n, a);
        g.save();
        g.globalAlpha = i;
        g.beginPath(); g.arc(x, y, r, -PI / 2 - max(a, s.a) * RAD, -PI / 2 - min(a, s.a) * RAD); g.strokeStyle = '#8fb0e6'; g.lineWidth = small ? 2 : 3; g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]);
        pen.line(g, [[x - sinD(a) * r, y - cosD(a) * r], O, [x + sinD(c) * R, y + cosD(c) * R]], 'rgba(226,56,44,.26)', 4.6 * z);
        g.globalAlpha = i * .6;
        pen.knob(g, x - sinD(a) * r, y - cosD(a) * r, AIR, -a * RAD, 0, small ? 11 : 13);
        g.restore();
      }
      if (ui.rev) {
        const q = far(b, 1.05);
        beam(g, q, O, REDC, z, T, 1 / s.n);
        if (ui.out) beam(g, O, [x - sinD(s.a) * R * 1.7, y - cosD(s.a) * R * 1.7], REDC, z, T, 1); else pen.text(g, '?', x - R * .42, y - R * .42, small ? 34 : 58, {c: '#8696a3', w: 600, halo: 0});
        if (!still) run(g, [q, [...O, 1 / s.n], ...(ui.out ? [[x - sinD(s.a) * R * 1.7, y - cosD(s.a) * R * 1.7, 1]] : [])], z, T);
        laser(g, o, R, b, REDC, z, 1);
        if (!ui.out) { arc(g, ...O, R * .3, PI / 2 - b * RAD, PI / 2, OUT, small ? 4 : 6); pen.chip(g, deg(b), x + sinD(b / 2) * R * .46, y + cosD(b / 2) * R * .46, fs + (small ? 0 : 1), {c: OUTT}); }
      } else if (ui.two) {
        const n = [1.4, 1.64];
        [[REDC, -1], [VIOC, 1]].forEach(([c, d], i) => {
          const off = d * (small ? 3 : 5), nx = cosD(s.a) * off, ny = -sinD(s.a) * off, a = M.refract(1, n[i], s.a);
          beam(g, [src[0] + nx, src[1] + ny], [x + nx * .25, y + ny * .25], c, z * .8, T, 1);
          if (ui.split) beam(g, O, far(a, 1.6), c, z * .8, T, 1 / n[i]);
        });
        if (!still) [-1, 1].forEach((d, i) => { const off = d * (small ? 3 : 5), nx = cosD(s.a) * off, ny = -sinD(s.a) * off; run(g, [[src[0] + nx, src[1] + ny], [x + nx * .25, y + ny * .25, 1], ...(ui.split ? [[...far(M.refract(1, n[i], s.a), 1), 1 / n[i]], [...far(M.refract(1, n[i], s.a), 1.6), 1]] : [])], z * .8, T, i ? VIOC : REDC); });
        if (ui.split) { pen.chip(g, '보랏빛', ...far(M.refract(1, n[1], s.a) - 7, .8), fs, {al: 'right', c: '#6b2fb0'}); pen.chip(g, '빨간빛', ...far(M.refract(1, n[0], s.a) + 5, .8), fs, {al: 'left', c: '#b8281d', W}); }
        else pen.text(g, '?', x + R * .3, y + R * .5, small ? 34 : 58, {c: '#6d8ba3', w: 600, halo: 0});
        laser(g, o, R, s.a, '#c9b6dd', z);
      } else {
        const go = ui.shoot ? (m.mem.go == null ? 0 : clamp(m.mem.go, 0, 1)) : 1;
        beam(g, src, O, REDC, z, T, 1);
        if (go > 0) { beam(g, O, P2, REDC, z, T, 1 / s.n, min(1, go / .7)); beam(g, P2, far(b, 1.7), REDC, z, T, 1, clamp((go - .7) / .3, 0, 1)); }
        if (!still) run(g, [src, [...O, 1], ...(go >= 1 ? [[...P2, 1 / s.n], [...far(b, 1.7), 1]] : [])], z, T);
        laser(g, o, R, s.a, REDC, z);
      }
      /* 각도끼리 비례했다면 갔을 자리 */
      if (ui.swing === 'twice' && !still && s.a > 45) {
        const e = far(34.4, 1.06);
        g.save();
        g.globalAlpha = clamp((s.a - 45) / 12, 0, 1);
        pen.line(g, [O, e], '#7c8893', small ? 2 : 3, [6, 6]);
        pen.chip(g, small ? '두 배면 34°' : '두 배였다면 34°', x + sinD(37) * R * 1.12, y + cosD(37) * R * (small ? 1.02 : 1.08), small ? 13 : 15, {al: 'left', c: C.soft, W});
        g.restore();
      }
      /* 유리 쪽 길이를 공기 쪽에 대어 보는 시각 */
      const c = ui.lay && !still ? (ui.lay > 1 ? 2.4 : 0) + (m.mem.c || 0) % (ui.lay > 1 ? 7 : 9.6) : 0, end = 9.4, g1 = c ? ease((c - .4) / 1.1) : 1, g2 = c && ui.lay < 2 ? ease((c - 1.9) / .8) : 1;
      if (c && s.a > 1) { g.save(); g.globalAlpha = 1 - clamp((c - 8.6) / .6, 0, 1); lay(g, {...m, s}, o, P1, P2, ease((c - 3.1) / 1.2), ease((c - 4.4) / .7)); g.restore(); }
      if (ui.shoot) {
        const p = far(30, 1), r = small ? 9 : 14;
        for (const [k, c] of [[1, '#fff'], [.82, '#d9640c'], [.55, '#fff'], [.3, '#d9640c']]) pen.dot(g, ...p, r * k, c);
        pen.chip(g, '표적', p[0] + r + 6, p[1] + (small ? 2 : 6), fs, {al: 'left', c: OUTT, W});
      }
      if (ui.ang && s.a > 1) {
        const r = R * .3, a = max(16, s.a) / 2, c = max(16, b) / 2, q = R * .3 + (small ? 16 : 26);
        arc(g, ...O, r, -PI / 2 - s.a * RAD, -PI / 2, AIR, small ? 4 : 6);
        arc(g, ...O, r, PI / 2 - b * RAD, PI / 2, OUT, small ? 4 : 6);
        /* 길이를 잴 때는 각도를 법선 건너편에 적는다 */
        if (ui.len) {
          pen.chip(g, deg(s.a), x + (small ? 7 : 12), y - R * .2, fs + (small ? 0 : 1), {al: 'left', c: AIR});
          pen.chip(g, deg(b), x - (small ? 7 : 12), y + R * .2, fs + (small ? 0 : 1), {al: 'right', c: OUTT});
        } else {
          pen.chip(g, deg(s.a), x - sinD(a) * q, y - cosD(a) * q, fs + (small ? 0 : 1), {c: AIR});
          pen.chip(g, deg(b), x + sinD(c) * q, y + cosD(c) * q, fs + (small ? 0 : 1), {c: OUTT});
        }
      }
      if (ui.len && s.a > 1) {
        /* 각이 작으면 선분이 짧아서 글자표를 법선 건너편에 적는다 */
        const side = ui.inv || s.a < 28, l = small ? 5 : 8, gap = small ? 26 : 34, f = (p, c, t, dy, k) => {
          if (k <= 0) return;
          const e = [mix(p[0], x, k), p[1]];
          pen.line(g, [p, e], 'rgba(255,255,255,.85)', l + 4, [1e4]);
          pen.line(g, [p, e], c, l, [1e4]);
          pen.dot(g, ...p, small ? 5 : 8, '#fff');
          pen.dot(g, ...p, small ? 3.6 : 5.8, c);
          if (k >= 1) pen.chip(g, t, side ? (p[0] < x ? x + 8 : x - 8) : (p[0] + x) / 2, side && !ui.inv ? p[1] : !ui.inv ? p[1] + dy : p[1] < y ? min(p[1], y - R * .2 - gap) : max(p[1], y + R * .2 + gap), fs, {al: side ? (p[0] < x ? 'left' : 'right') : 'center', c, W});
        };
        g.save();
        if (c && ui.lay < 2) g.globalAlpha = 1 - clamp((c - 8.7) / .6, 0, 1);
        const near = s.a > 74 ? -1 : 1, t1 = ui.inv ? `1 × ${num(sinD(s.a), 2)} = ${num(sinD(s.a), 2)}` : `${num(up(s), 1)} cm`, t2 = ui.inv ? `${num(s.n, 2)} × ${num(sinD(b), 2)} = ${num(sinD(s.a), 2)}` : `${num(dn(s), 1)} cm`;
        f(P1, AIR, t1, ui.inv ? 0 : -(small ? 15 : 22) * near, g1);
        f(P2, GLASS, t2, ui.inv ? 0 : small ? 15 : 22, g2);
        g.restore();
      }
      if (ui.k) pen.knob(g, x - sinD(s.a) * R * 1.24, y - cosD(s.a) * R * 1.24, AIR, -s.a * RAD, m.hot || m.hold, small ? 11 : 13);
      if (ui.rec) {
        /* 잰 값을 적는 표 */
        const L = m.mem.rec || [], n = 3, wide = !small && m.say, cw = wide ? [92, 92, 100] : small ? [46, 46, 56] : [84, 84, 96], TW = cw[0] + cw[1] + cw[2], rh = small ? 25 : 32;
        const tx = small ? w - TW - 6 : w - TW - (wide ? 24 : 20), ty = small ? 14 : wide ? h - rh * (n + 1) - 22 : y - rh * 2;
        pen.box(g, tx, ty, TW, rh * (n + 1), small ? 7 : 10, 'rgba(255,255,255,.95)');
        const put = (t, i, r, c, W) => pen.text(g, t, tx + cw.slice(0, i).reduce((a, v) => a + v, 0) + cw[i] / 2, ty + rh * (r + .5) + 1, small ? 13 : wide ? 16 : 15, {c, halo: 0, w: W || 500});
        [['공기 쪽', AIR], ['유리 쪽', GLASS], ['나누면', IDX]].forEach(([t, c], i) => put(small ? t.replace(' 쪽', '') : t, i, 0, c, 600));
        for (let r = 0; r < n; r++) {
          pen.line(g, [[tx + 8, ty + rh * (r + 1)], [tx + TW - 8, ty + rh * (r + 1)]], C.line, 1.2);
          const a = L[r];
          if (a == null) { if (!still && T - ((m.mem.when || [])[r - 1] ?? -9) < 1.1 || !still && T - ((m.mem.when || [])[r - 2] ?? -9) < 1.1) continue; put('·', 0, r + 1, C.mute); put('·', 1, r + 1, C.mute); put('·', 2, r + 1, C.mute); continue; }
          /* 잰 값이 선분에서 표로 옮겨 간다 */
          const p = 10 * sinD(a), f = still || !m.mem.when || m.mem.when[r] == null ? 1 : ease((T - m.mem.when[r]) / 1.1), fly = (t, i, q, c) => (f >= 1 ? put(t, i, r + 1, c) : pen.text(g, t, mix((q[0] + x) / 2, tx + cw.slice(0, i).reduce((a, v) => a + v, 0) + cw[i] / 2, f), mix(q[1], ty + rh * (r + 1.5) + 1, f), small ? 13 : 16, {c, w: 600}));
          fly(num(p, small ? 1 : 2), 0, P1, AIR);
          fly(num(p / s.n, small ? 1 : 2), 1, P2, GLASS);
          if (f >= 1) put(num(s.n, 2), 2, r + 1, IDX, 600);
        }
      }
    },
  };
  Flow.add('III1-04', {parts: [why, ratio]});
})();
