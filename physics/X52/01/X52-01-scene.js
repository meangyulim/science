/* X52-01 중첩 상태의 시간 변화: 폭 1 nm 상자에 갇힌 전자. 상태마다 위상 바늘이 하나씩 돈다.
   위상은 시계 바늘(위가 실수 쪽, 시간이 가면 시계 방향), 확률은 늘 채운 넓이(합이 1). 계산은 X52-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X52_01;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt} = Math, TAU = PI * 2;
  const LOW = C.blue, UP = C.orange, UPT = C.orangeT, THIRD = C.green, CLOUD = C.plum, AVG = '#1d2a36', WALL = '#56657a';
  const SUB = ['', '₁', '₂', '₃'], COL = ['', LOW, UP, THIRD], COT = ['', LOW, UPT, THIRD];
  const SLOW = '약 1000조 배 느린 화면';
  const ease = u => (u = clamp(u, 0, 1), u * u * (3 - 2 * u));
  const key = (t, K) => { for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mix(K[i - 1][1], K[i][1], ease((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };
  const T12 = M.beat(1, 2);
  /* 장면의 1초가 몇 fs 인가: 1과 2가 한 번 출렁이는 데 4초 */
  const FS = T12 / 4;
  const clock = (m, k = 1) => (still ? 0 : m.t * FS * k);
  const turnOf = (n, fs) => fs / M.turn(n) * TAU;
  const pair = s => M.PAIR[clamp(round(s.k), 0, 2)];

  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 8 : 14), x1 = w - (small ? 8 : 28), top = A.y0 + (small ? 4 : 18), yb = h - (small ? 10 : 22);
    return {x0, x1, top, yb, W: x1 - x0, H: yb - top};
  };
  const back = (g, w, h, m) => { pen.fade(g, 0, 0, w, h, '#f1f4fb', '#fcfcfe'); };

  /* 시계 바늘. an 은 위에서 시계 방향으로 잰 각, len 은 0~1 */
  const face = (g, x, y, r) => {
    g.save(); g.shadowColor = 'rgba(40,50,90,.18)'; g.shadowBlur = 8; g.shadowOffsetY = 2; pen.dot(g, x, y, r, '#fff'); g.restore();
    g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = '#c3ccd8'; g.lineWidth = 2; g.stroke();
    for (let i = 0; i < 12; i++) { const a = i * PI / 6, q = i % 3 ? .92 : .86; pen.line(g, [[x + r * q * sin(a), y - r * q * cos(a)], [x + r * .96 * sin(a), y - r * .96 * cos(a)]], '#aab5c2', i % 3 ? 1 : 1.8); }
  };
  const hand = (g, x, y, r, an, len, c, w = 4) => { const l = r * .84 * len; if (l > 4) pen.arrow(g, x, y, x + l * sin(an), y - l * cos(an), c, w); pen.dot(g, x, y, w * .95, c); };
  const dial = (g, x, y, r, n, fs, len = 1, c) => {
    const an = turnOf(n, fs);
    face(g, x, y, r);
    g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * .5, -PI / 2, -PI / 2 + an % TAU); g.closePath(); g.globalAlpha = .13; g.fillStyle = c || COL[n]; g.fill(); g.globalAlpha = 1;
    hand(g, x, y, r, an, len, c || COL[n], clamp(r * .075, 3, 5.5));
  };

  /* 상자: 두 벽 사이의 확률 곡선(채운 넓이)과 그 아래 구름 띠. r = {x, y, w, h}, top = 곡선의 눈금 끝 */
  const cell = (g, m, r, f, o = {}) => {
    const {small} = m, ww = small ? 7 : 15, sh = o.strip === 0 ? 0 : small ? 13 : 24, gap = sh ? (small ? 3 : 6) : 0, yb = r.y + r.h - sh - gap, H = yb - r.y, X = x => r.x + ww + (r.w - ww * 2) * x, Y = v => yb - H * v / (o.top || 3.4), N = 90, c = o.c || CLOUD;
    pen.box(g, r.x, r.y, r.w, r.h, 4, '#fff');
    const P = []; for (let i = 0; i <= N; i++) P.push([X(i / N), Y(f(i / N))]);
    if (sh) {
      pen.box(g, X(0), yb + gap, X(1) - X(0), sh, 3, '#f3eef6');
      const q = g.createLinearGradient(X(0), 0, X(1), 0), k = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join();
      for (let i = 0; i <= 40; i++) q.addColorStop(i / 40, `rgba(${k},${min(.95, f(i / 40) / 3.1).toFixed(3)})`);
      pen.box(g, X(0), yb + gap, X(1) - X(0), sh, 3, q);
    }
    g.globalAlpha = o.a || .26; pen.area(g, [[X(0), yb], ...P, [X(1), yb]], c); g.globalAlpha = 1;
    pen.line(g, [[X(0), yb], [X(1), yb]], '#8b97a2', 1.6);
    pen.line(g, P, c, small ? 2.4 : 3.6);
    for (const x of [r.x, r.x + r.w - ww]) { pen.box(g, x, r.y, ww, r.h, 2, WALL); for (let y = r.y + 6; y < r.y + r.h - 4; y += small ? 8 : 12) pen.line(g, [[x + 2, y + 4], [x + ww - 2, y]], 'rgba(255,255,255,.28)', 1.2); }
    return {X, Y, yb, end: r.y + r.h};
  };
  /* 평균 위치: 상자 아래의 세모 받침과 오가는 폭 */
  const pivot = (g, m, B, x, o = {}) => {
    const {small, fs, w} = m, y = B.end + (small ? 2 : 4), q = small ? 7 : 11, X = B.X(x);
    if (o.lo != null && o.hi - o.lo > .004) { const Y = y + q * 1.15; g.globalAlpha = .28; pen.line(g, [[B.X(o.lo), Y], [B.X(o.hi), Y]], AVG, small ? 5 : 8); g.globalAlpha = 1; }
    pen.area(g, [[X, y], [X - q * .8, y + q * 1.5], [X + q * .8, y + q * 1.5]], AVG);
    pen.line(g, [[X, B.yb], [X, B.yb - (B.yb - B.Y(1)) * .55]], AVG, small ? 1.6 : 2.4, [5, 4]);
    if (o.t) pen.chip(g, o.t, o.at == null ? X : B.X(o.at), y + q * 1.5 + (small ? 12 : 19), small ? 13 : fs, {c: AVG, W: w});
  };
  const slow = (g, m, G, t = SLOW) => pen.text(g, t, G.x1, G.yb + (m.small ? 1 : 6), m.small ? 13 : 14, {al: 'right', c: C.soft});

  const V = {
    /* 상태를 하나씩 가둔 두 상자: 바늘은 돌지만 구름은 가만히 */
    two(g, m, G, s) {
      const {small, fs} = m, q = pair(s), t = clock(m), rh = (G.H - (small ? 14 : 18)) / 2, r = min(rh * .36, small ? 27 : 58), dw = r * 2 + (small ? 12 : 34);
      q.forEach((n, i) => {
        const y = G.top + i * rh, h = rh - (small ? 8 : 20);
        dial(g, G.x0 + r + 2, y + h / 2, r, n, t);
        const B = cell(g, m, {x: G.x0 + dw, y, w: G.W - dw, h}, x => M.phi(n, x) ** 2, {c: COL[n], top: 2.9});
        pen.chip(g, small ? `상태 ${n}` : `상태 ${n}만 있을 때`, B.X(.02) + 4, y + (small ? 13 : 20), small ? 13 : fs, {al: 'left', c: COT[n]});
      });
      slow(g, m, G);
    },
    /* 상태 하나: 실수부는 출렁이는데 제곱한 확률은 가만히 */
    one(g, m, G) {
      const {small, fs} = m, t = clock(m, 2.4), an = turnOf(1, t), h0 = G.H - (small ? 14 : 20), r = min(h0 * .24, small ? 34 : 82), dw = r * 2 + (small ? 12 : 40), x = G.x0 + dw, w = G.W - dw, h1 = h0 * .44, h2 = h0 * .5;
      dial(g, G.x0 + r + 2, G.top + h1 / 2 + (small ? 6 : 0), r, 1, t);
      pen.box(g, x, G.top, w, h1, 4, '#fff');
      const ww = small ? 7 : 15, X = u => x + ww + (w - ww * 2) * u, yc = G.top + h1 / 2, a = h1 * .4, L = k => Array.from({length: 61}, (_, i) => [X(i / 60), yc - a * k * sin(PI * i / 60)]);
      pen.line(g, L(1), 'rgba(35,96,196,.3)', 1.6, [5, 5]); pen.line(g, L(-1), 'rgba(35,96,196,.3)', 1.6, [5, 5]);
      pen.line(g, [[X(0), yc], [X(1), yc]], '#8b97a2', 1.4);
      pen.line(g, L(still ? .7 : cos(an)), LOW, small ? 2.6 : 4);
      for (const q of [x, x + w - ww]) pen.box(g, q, G.top, ww, h1, 2, WALL);
      const B = cell(g, m, {x, y: G.top + h0 - h2, w, h: h2}, u => M.phi(1, u) ** 2, {top: 2.7});
      pen.chip(g, small ? '실수부' : '파동 함수의 실수부', X(0) + 4, G.top + (small ? 13 : 20), small ? 13 : fs, {al: 'left', c: LOW});
      pen.chip(g, '확률', B.X(0) + 4, G.top + h0 - h2 + (small ? 13 : 20), small ? 13 : fs, {al: 'left', c: CLOUD});
      slow(g, m, G, '약 450조 배 느린 화면');
    },
    /* 두 바늘과 그 끝이 그리는 자취 */
    hands(g, m, G, s) {
      const {small, fs} = m, q = pair(s), t = clock(m), rh = (G.H - (small ? 14 : 18)) / 2, r = min(rh * .38, small ? 34 : 74);
      [q[1], q[0]].forEach((n, i) => {
        const y = G.top + rh * (i + .5) + (small ? 8 : 14), cx = G.x0 + r + 2, x = cx + r + (small ? 14 : 34), W = G.x1 - x, an = turnOf(n, t), yt = y - r * .84 * cos(an);
        pen.box(g, x, y - r, W, r * 2, 8, '#fff'); pen.line(g, [[x, y], [x + W, y]], '#d5dde3', 1.4);
        pen.line(g, Array.from({length: 181}, (_, j) => { const u = j / 180; return [x + W * u, y - r * .84 * cos(an - u * 1.5 * TAU * M.turn(1) / M.turn(n))]; }), COL[n], small ? 2.2 : 3.4);
        dial(g, cx, y, r, n, t);
        pen.line(g, [[cx + r * .84 * sin(an), yt], [x, yt]], 'rgba(90,100,120,.55)', 1.4, [4, 4]); pen.dot(g, x, yt, small ? 3.4 : 5.5, COL[n]);
        pen.text(g, `E${SUB[n]} ${num(M.En(n), 2)} eV`, x + 2, y - r - (small ? 10 : 16), small ? 13 : fs, {al: 'left', c: COT[n], w: 600});
        pen.text(g, `한 바퀴 ${trim(M.turn(n), 2)} fs`, G.x1 - 2, y - r - (small ? 10 : 16), small ? 13 : fs, {al: 'right', c: C.soft});
      });
      pen.text(g, SLOW, small ? G.x1 : G.x0, G.yb + (small ? 1 : 6), small ? 13 : 14, {al: small ? 'right' : 'left', c: C.soft});
    },
    /* 상자의 1/3 과 2/3 자리에서 두 바늘을 이어 더한다. 파란 바늘에 맞춰 돌려 본 그림 */
    add(g, m, G) {
      const {small, fs} = m, t = still ? 0 : m.t % 9, d = key(t, [[0, 0], [1.4, 0], [3.7, PI], [5.6, PI], [7.9, TAU], [9, TAU]]), h0 = G.H - (small ? 14 : 18), R = min(h0 * .22, small ? 42 : 96), ch = h0 - R * 2 - (small ? 8 : 20), u = R * .86 / 1.732, a = .866 * u;
      const B = cell(g, m, {x: G.x0, y: G.top + h0 - ch, w: G.W, h: ch}, x => M.rho(1, 2, .5, x, d), {top: 3.3});
      [[1 / 3, 1, '왼쪽'], [2 / 3, -1, '오른쪽']].forEach(([x, sg, nm], i) => {
        const X = B.X(x) + (i ? 1 : -1) * (small ? 12 : 30), y = G.top + R + 1, an = d + (sg < 0 ? PI : 0), v = M.rho(1, 2, .5, x, d);
        const p1 = [X, y - a], p2 = [X + a * sin(an), y - a - a * cos(an)], off = (small ? 7 : 12) * max(0, -cos(an)) ** 3;
        pen.line(g, [[X, y + R], [B.X(x), B.Y(v)]], 'rgba(90,100,120,.5)', 1.5, [4, 4]);
        face(g, X, y, R);
        const wd = small ? 3.4 : 5.5;
        if (Math.hypot(p2[0] - X, p2[1] - y) > 4) { g.globalAlpha = .3; pen.line(g, [[X, y], p2], CLOUD, wd * 2.6); g.globalAlpha = 1; }
        pen.arrow(g, X, y, p1[0], p1[1], LOW, wd); pen.arrow(g, p1[0] + off, p1[1], p2[0] + off, p2[1], UP, wd);
        pen.dot(g, X, y, wd * .8, AVG); pen.dot(g, B.X(x), B.Y(v), small ? 4.4 : 7, CLOUD);
        pen.chip(g, nm, X + (i ? 1 : -1) * (R + (small ? 6 : 14)), y - R * .55, small ? 13 : fs, {al: i ? 'left' : 'right', c: AVG});
      });
      slow(g, m, G, small ? '파란 바늘에 맞춰 돌려 본 그림' : '두 바늘이 벌어진 각만 보려고 파란 바늘에 맞춰 함께 돌려 본 그림');
    },
    /* 시간의 지도: 가로는 시간, 세로는 자리. 두 바늘이 겹칠 때마다 왼쪽으로 돌아온다 */
    beat(g, m, G) {
      const {small, fs} = m, all = T12 * 3, t = still ? all * .999 : (m.t / 9 % 1) * all, r = min(G.H * .24, small ? 40 : 84), dw = r * 2 + (small ? 30 : 64), x = G.x0 + dw, w = G.x1 - x - (small ? 4 : 10), y = G.top + (small ? 18 : 30), h = G.yb - y - (small ? 34 : 54), cx = G.x0 + r + 2, cy = y + h / 2;
      const nx = 96, ny = 26, dx = w / nx, dy = h / ny;
      pen.box(g, x, y, w, h, 2, '#fff'); g.fillStyle = CLOUD;
      for (let i = 0; i < nx; i++) { const T = (i + .5) / nx * all, f = T <= t ? 1 : .22, c = T / T12 * TAU; for (let j = 0; j < ny; j++) { g.globalAlpha = min(.95, M.rho(1, 2, .5, 1 - (j + .5) / ny, c) / 3.1) * f; g.fillRect(x + i * dx, y + j * dy, dx, dy); } }
      g.globalAlpha = 1;
      for (const q of [y - (small ? 4 : 8), y + h]) pen.box(g, x, q, w, small ? 4 : 8, 1, WALL);
      const X = T => x + w * T / all, Y = v => y + h * (1 - v), n = max(2, round(100 * t / all));
      pen.line(g, Array.from({length: n + 1}, (_, i) => { const T = t * i / n; return [X(T), Y(M.mean(1, 2, .5, T / T12 * TAU))]; }), AVG, small ? 2.2 : 3.4);
      pen.dot(g, X(t), Y(M.mean(1, 2, .5, t / T12 * TAU)), small ? 4.6 : 7.5, AVG);
      for (let i = 0; i <= 3; i++) { pen.line(g, [[X(T12 * i), y + h + (small ? 4 : 8)], [X(T12 * i), y + h + (small ? 9 : 16)]], '#566472', 2); pen.text(g, i ? num(T12 * i, 1) : '0', X(T12 * i) + (i === 3 ? 4 : 0), y + h + (small ? 17 : 28), small ? 13 : 15, {al: i === 3 ? 'right' : 'center', halo: 0, c: C.soft}); }
      pen.text(g, '시간 (fs)', X(all), y + h + (small ? 33 : 50), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft});
      pen.text(g, '오른쪽 벽', x - (small ? 4 : 10), y + 6, small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); pen.text(g, '왼쪽 벽', x - (small ? 4 : 10), y + h - 4, small ? 13 : 15, {al: 'right', halo: 0, c: C.soft});
      face(g, cx, cy, r); hand(g, cx, cy, r, turnOf(1, t), 1, LOW, small ? 3.6 : 5.5); hand(g, cx, cy, r, turnOf(2, t), .86, UP, small ? 3.6 : 5.5);
      const L = (small ? 13 : 16);
      pen.chip(g, '평균 위치', X(T12 * .5), Y(.68) - (small ? 16 : 26), small ? 13 : fs, {c: AVG});
      pen.text(g, small ? '약 820조 배 느리게' : '약 820조 배 느린 화면', x, y + h + (small ? 33 : 50), small ? 13 : 14, {al: 'left', halo: 0, c: C.soft});
    },
    /* 섞은 비율이 다른 세 상자 */
    ratio(g, m, G) {
      const {small, fs} = m, d = clock(m) / T12 * TAU, rh = (G.H - (small ? 14 : 20)) / 3, dw = small ? 62 : 128;
      [.1, .5, .9].forEach((p, i) => {
        const y = G.top + i * rh, h = rh - (small ? 17 : 34), a = M.mean(1, 2, p, 0), b = M.mean(1, 2, p, PI);
        pen.text(g, '위 상태', G.x0 + 2, y + h * .5 - (small ? 9 : 14), small ? 13 : 16, {al: 'left', halo: 0, c: C.soft});
        pen.text(g, `${round(p * 100)}%`, G.x0 + 2, y + h * .5 + (small ? 9 : 14), small ? 17 : 26, {al: 'left', halo: 0, c: UPT, w: 600});
        const B = cell(g, m, {x: G.x0 + dw, y, w: G.W - dw, h}, x => M.rho(1, 2, p, x, d), {strip: 0, a: .34});
        pivot(g, m, B, M.mean(1, 2, p, d), {lo: a, hi: b});
        pen.text(g, `${small ? '' : '폭 '}${num(M.swing(1, 2, p), 2)} nm`, B.X(1), B.end + (small ? 9 : 17), small ? 13 : fs, {al: 'right', halo: 0, c: AVG, w: 600});
      });
      slow(g, m, G);
    },
    /* 바늘 둘 + 섞은 구름 */
    mix(g, m, G, s, o) {
      const {small, fs, ui} = m, q = pair(s), p = s.p / 100, t = clock(m), d = turnOf(q[1], t) - turnOf(q[0], t), h = G.H - (small ? 44 : 78), r = min(h * .205, small ? 30 : 72), dw = r * 2 + (small ? 12 : 36);
      const c = [sqrt(1 - p), sqrt(p)];
      [1, 0].forEach((i, j) => { const y = G.top + h * (j ? .78 : .22); dial(g, G.x0 + r + 2, y, r, q[i], t, c[i]); });
      if (!small) [1, 0].forEach((i, j) => pen.text(g, `E${SUB[q[i]]} 바늘`, G.x0 + r + 2, G.top + h * (j ? .78 : .22) + r + 15, 15, {c: COT[q[i]], w: 600}));
      const B = cell(g, m, {x: G.x0 + dw, y: G.top, w: G.W - dw, h}, x => M.rho(q[0], q[1], p, x, d), {top: round(s.k) ? 4.3 : 3.5});
      const lo = min(M.mean(...q, p, 0), M.mean(...q, p, PI)), hi = 1 - lo;
      pivot(g, m, B, M.mean(...q, p, d), {lo: ui.q3 ? null : lo, hi, at: .5, t: ui.q3 && !ui.done ? '' : `평균 위치가 오가는 폭 ${num(M.swing(...q, p), 2)} nm`});
      if (ui.q3 && !ui.done) {
        const y = B.end + (small ? 24 : 38); for (const x of [.5 - .144, .5 + .144]) pen.line(g, [[B.X(x), B.end + 2], [B.X(x), y + (small ? 5 : 8)]], '#b07a00', small ? 2 : 3);
        pen.line(g, [[B.X(.5 - .144), y], [B.X(.5 + .144), y]], '#b07a00', small ? 2 : 3); pen.chip(g, '목표 0.29 nm', B.X(.5 + .144) + (small ? 5 : 10), y - (small ? 2 : 4), small ? 13 : fs, {al: 'left', c: '#8a5f00', W: m.w});
      }
      slow(g, m, G, small ? '약 1000조 배 느리게' : SLOW);
    },
    /* 에너지 계단 셋과 그 상태의 모양 */
    lad(g, m, G) {
      const {small, fs} = m, t = clock(m, .6), y0 = G.yb - (small ? 26 : 46), k = (G.H - (small ? 50 : 100)) / 8, lx = G.x0 + (small ? 92 : 170), W = G.x1 - lx - (small ? 60 : 130);
      for (const n of [1, 2, 3]) {
        const y = y0 - (n * n - 1) * k, a = small ? 15 : 30;
        pen.line(g, [[lx, y], [lx + W, y]], 'rgba(90,100,120,.45)', 1.6, [6, 5]);
        pen.line(g, Array.from({length: 81}, (_, i) => [lx + W * i / 80, y - a * sin(n * PI * i / 80) * cos(turnOf(n, t))]), COL[n], small ? 2.6 : 4);
        pen.chip(g, `E${SUB[n]} ${num(M.En(n), 2)} eV`, lx - (small ? 4 : 14), y, small ? 13 : fs, {al: 'right', c: COT[n], W: m.w});
        dial(g, G.x1 - (small ? 26 : 56), y, small ? 20 : 40, n, t);
      }
      for (const x of [lx, lx + W]) pen.box(g, x - (small ? 3 : 6), G.top, small ? 6 : 12, G.yb - G.top - (small ? 4 : 10), 2, WALL);
    },
  };
  const paint = (g, w, h, m) => { back(g, w, h, m); const G = geo(m), v = m.ui.v || 'mix'; V[v](g, m, G, m.s); };

  const gapOf = s => M.gap(...pair(s)), beatOf = s => M.beat(...pair(s)), widOf = s => M.swing(...pair(s), s.p / 100);
  const wave = {
    k: '출렁임', nick: '출렁이는 확률', s: {p: 50, k: 0}, b: {p: 50, k: 0}, act: 'p', cols: '1.15fr 1.1fr 1.1fr',
    n: {
      p: {i: 1, at: [0, 0], n: '위 상태의 비율', u: '%', min: 0, max: 100, step: 5, c: UP, t: UPT},
      k: {i: 1, at: [0, 1], n: '섞은 두 상태', opts: ['1과 2', '1과 3', '2와 3'], c: C.green},
      d: {at: [1, 1], n: '에너지 차이', u: 'eV', d: 2, c: C.red, f: gapOf, e: s => { const q = pair(s); return `${tint(COT[q[1]], num(M.En(q[1]), 2))} − ${tint(COT[q[0]], num(M.En(q[0]), 2))}`; }},
      T: {at: [2, 1], n: '한 번 출렁이는 시간', u: 'fs', d: 2, c: C.blue, f: beatOf, e: s => `h ÷ ${tint(C.red, num(gapOf(s), 2) + ' eV')}`},
      X: {at: [2, 0], n: '출렁이는 폭', u: 'nm', d: 2, c: CLOUD, f: widOf, e: s => (round(s.k) === 1 ? '가운데에 그대로' : `${trim(M.swing(...pair(s), .5), 2)} × 2√(${tint(UPT, trim(s.p / 100, 2))} × ${trim(1 - s.p / 100, 2)})`)},
    },
    l: [['p', 'X', '섞일수록 크게'], ['k', 'X'], ['k', 'd'], ['d', 'T', '클수록 빨리']],
    steps: [
      {
        k: '예상', h: '가만히 있는 두 상태를<br>섞으면 확률은 어떻게 될까요?', p: '폭 1 nm 상자에 갇힌 전자예요. 상태 1만, 또는 상태 2만 있으면 바늘만 돌고 확률 구름은 가만히 있어요. 둘을 반반 섞으면요?',
        s: {p: 50, k: 0}, b: {p: 50, k: 0}, act: 'p', show: [], fix: 1, ui: {v: 'two'}, ask: ['가만히 있다', '좌우로 출렁인다', '점점 퍼진다'],
        a: {h: '확률 구름이<br>좌우로 출렁여요', show: [], ui: {v: 'mix'}, p: ['하나씩은 가만히 있으니 섞어도 그럴 것 같지요. 그런데 섞으면 두 바늘의 빠르기 차이가 드러나요.', '맞아요. 왜 출렁이는지 바늘을 따라가 볼까요?', '상자에 갇혀 있어서 퍼져 나가지 못해요. 모양이 되풀이해서 돌아와요.']},
        go: '왜 출렁일까요?',
      },
      {
        k: '혼자', h: '상태가 하나면 바늘만 돌고<br>확률은 그대로예요', p: '파동 함수의 실수부는 위아래로 출렁여요. 하지만 확률은 바늘의 길이를 제곱한 값이고, 바늘은 돌기만 할 뿐 길이가 그대로예요.',
        s: {p: 0, k: 0}, b: {p: 0, k: 0}, act: 'p', show: [], fix: 1, ui: {v: 'one'},
      },
      {
        k: '두 바늘', h: '에너지가 4배면<br>바늘도 4배 빨리 돌아요', p: '바늘은 에너지에 비례하는 빠르기로 돌아요. 상태 2가 네 바퀴 도는 동안 상태 1은 한 바퀴예요. 그래서 둘 사이의 각이 계속 바뀌어요.',
        s: {p: 50, k: 0}, b: {p: 50, k: 0}, act: 'k', show: ['d'], lit: ['k', 'd'], fix: 1, ui: {v: 'hands'},
      },
      {
        k: '더하기', h: '한쪽에서 더해질 때<br>다른 쪽에서는 지워져요', p: '상태 2는 오른쪽 절반의 부호가 반대예요. 그래서 왼쪽에서 두 바늘이 나란하면 오른쪽에서는 마주 봐요. 주황 바늘이 반 바퀴 돌면 거꾸로예요.',
        s: {p: 50, k: 0}, b: {p: 50, k: 0}, act: 'k', show: ['d'], lit: ['k', 'd'], fix: 1, ui: {v: 'add'},
      },
      {
        k: '박자', h: '빠른 바늘이 따라잡을 때마다<br>한 번 출렁여요', p: '두 바늘은 3.67 fs마다 다시 겹쳐요. 그때마다 구름이 왼쪽으로 돌아와요. 바늘 하나의 빠르기가 아니라 둘의 <b>에너지 차이</b>가 박자를 정해요.',
        s: {p: 50, k: 0}, b: {p: 50, k: 0}, act: 'k', show: ['d', 'T'], lit: ['k', 'd', 'T'], fix: 1, ui: {v: 'beat'},
      },
      {
        k: '비율', h: '반반일 때<br>가장 크게 출렁여요', p: '한쪽이 10%뿐이면 지우거나 보탤 짝이 모자라요. 위 상태가 90%여도 마찬가지예요. 박자는 비율과 상관없이 셋 다 같아요.',
        s: {p: 50, k: 0}, b: {p: 50, k: 0}, act: 'p', show: ['d', 'T', 'X'], lit: ['p', 'X'], fix: 1, ui: {v: 'ratio'},
      },
      {
        k: '합치기', h: '비율은 폭을,<br>에너지 차이는 박자를 정해요', p: '반반 섞으면 평균 위치가 0.36 nm를 오가고, 한 번 오가는 데 h ÷ 1.13 eV = 3.67 fs가 걸려요. 이렇게 섞은 것을 <b>중첩 상태</b>라고 해요.',
        s: {p: 50, k: 0}, b: {p: 50, k: 0}, act: 'p', show: ['d', 'T', 'X'], fix: 1, ui: {v: 'mix'},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.p < 1 || s.p > 99 ? '상태가 하나뿐이면<br>확률은 가만히 있어요' : round(s.k) === 1 ? '1과 3은 가운데를 지키며<br>모였다 갈라졌다 해요' : `${num(beatOf(s), 2)} fs마다<br>${num(widOf(s), 2)} nm를 오가요`), p: '비율을 0%까지 줄여 보고, 섞는 두 상태도 바꿔 보세요. <b>Ψ = c₁ψ₁e^(−iE₁t/ħ) + c₂ψ₂e^(−iE₂t/ħ)</b>',
        s: {p: 30, k: 0}, b: {p: 50, k: 0}, act: 'p', ui: {v: 'mix'},
      },
      {
        k: '문제', tasks: [
          {
            h: '2와 3을 섞으면<br>한 번 출렁이는 데 몇 fs일까요?', p: '1과 2를 섞으면 3.67 fs였어요. 상자 속 에너지는 번호의 제곱에 비례해요. 그러니까 1 : 4 : 9예요.',
            s: {p: 50, k: 0}, b: {p: 50, k: 0}, act: 'k', show: [], fix: 1, ui: {v: 'lad'}, after: {v: 'mix', s: 1}, then: m => { m.set({k: 2}, 'k'); m.t = 0; }, ask: ['약 1.6 fs', '약 2.2 fs', '약 6.1 fs'], ok: 1,
            yes: '맞았어요. 약 2.2 fs예요', yp: '에너지 차이는 4 − 1 = 3에서 9 − 4 = 5가 돼요. 3.67 × 3 ÷ 5 = 2.20 fs예요.',
            why: ['E₃ ÷ E₂로 셈한 값이에요. 박자는 비가 아니라 차이가 정해요.', '', '차이가 커지는데 더 느려졌어요. 비를 거꾸로 곱한 값이에요.'],
          },
          {
            h: '1과 3을 반반 섞으면<br>평균 위치는 어떻게 될까요?', p: '상태 1과 상태 3은 모두 가운데를 기준으로 왼쪽과 오른쪽 모양이 같아요.',
            s: {p: 50, k: 1}, b: {p: 50, k: 1}, act: 'k', show: [], fix: 1, ui: {v: 'two'}, after: {v: 'mix'}, then: m => { m.t = 0; }, ask: ['좌우로 출렁인다', '가운데에 그대로', '왼쪽에 치우친다'], ok: 1,
            yes: '맞았어요. 가운데에 그대로예요', yp: '구름은 출렁이지만 늘 좌우가 같은 모양이라 평균은 움직이지 않아요. 평균 위치가 움직이려면 좌우 대칭이 서로 다른 두 상태를 섞어야 해요.',
            why: ['구름이 바뀌는 것은 맞아요. 그런데 좌우가 똑같은 두 모양을 더하면 어느 쪽으로 기울 수 있을까요?', '', '한쪽으로 치우치려면 왼쪽과 오른쪽이 달라야 해요. 두 상태 모두 좌우가 같아요.'],
          },
          {
            h: '평균 위치가 오가는 폭을<br>0.29 nm로 맞추세요', p: '상태 1과 2를 섞었어요. 세모가 노란 자의 두 금 사이를 꼭 맞게 오가도록 위 상태의 비율을 고르세요.',
            s: {p: 50, k: 0}, b: {p: 50, k: 0}, act: 'p', show: [], fix: ['k'], ui: {v: 'mix', q3: 1}, after: {done: 1}, btn: '확인', ok: m => abs(widOf(m.s) - .288) < .004,
            yes: ({s}) => `맞았어요. ${num(s.p)}%예요`, yp: '0.36 × 2√(0.2 × 0.8) = 0.36 × 0.8 = 0.29 nm예요. 20%와 80%는 곱이 같아서 둘 다 맞아요.',
            no: ({s}) => (widOf(s) > .288 ? '세모가 자를 넘어가요. 한쪽 상태를 더 많게 해 보세요.' : '세모가 금까지 닿지 않아요. 반반에 조금 더 가깝게 섞어 보세요.'),
          },
        ],
      },
    ],
    draw: paint,
  };
  Flow.add('X52-01', wave);
})();
