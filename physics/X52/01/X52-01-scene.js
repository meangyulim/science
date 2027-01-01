/* X52-01 중첩 상태의 시간 변화: 폭 1 nm 상자에 갇힌 전자. 상태마다 위상 바늘이 하나씩 돈다.
   위상은 시계 바늘(위가 실수 쪽, 시간이 가면 시계 방향), 확률은 늘 채운 넓이(합이 1). 계산은 X52-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X52_01;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt} = Math, TAU = PI * 2;
  const LOW = C.blue, UP = C.orange, UPT = C.orangeT, THIRD = C.green, CLOUD = C.plum, AVG = '#1d2a36', WALL = '#56657a';
  const SUB = ['', '₁', '₂', '₃'], COL = ['', LOW, UP, THIRD], COT = ['', LOW, UPT, THIRD];
  const SLOW = '약 1100조 배 느린 화면';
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
      const nx = small ? 96 : 150, ny = 16, dx = w / nx;
      pen.box(g, x, y, w, h, 2, '#fff');
      /* 세로 띠마다 색이 부드럽게 이어지게 칠한다. 화소에 맞춰야 띠 사이에 줄이 안 생긴다 */
      for (let i = 0; i < nx; i++) {
        const T = (i + .5) / nx * all, f = T <= t ? 1 : .22, c = T / T12 * TAU, a = round(x + i * dx), q = g.createLinearGradient(0, y, 0, y + h);
        for (let j = 0; j <= ny; j++) q.addColorStop(j / ny, `rgba(160,58,148,${(min(.95, M.rho(1, 2, .5, 1 - j / ny, c) / 3.1) * f).toFixed(3)})`);
        g.fillStyle = q; g.fillRect(a, y, round(x + (i + 1) * dx) - a, h);
      }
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
      slow(g, m, G, '세모는 평균 위치예요. ' + (small ? '약 1100조 배 느리게' : SLOW));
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
      slow(g, m, G, small ? '약 1100조 배 느리게' : SLOW);
    },
    /* 에너지 계단 셋과 그 상태의 모양 */
    lad(g, m, G) {
      const {small, fs} = m, t = clock(m, .6), y0 = G.yb - (small ? 36 : 50), k = (G.H - (small ? 58 : 104)) / 8, lx = G.x0 + (small ? 92 : 170), W = G.x1 - lx - (small ? 60 : 130);
      for (const n of [1, 2, 3]) {
        const y = y0 - (n * n - 1) * k, a = small ? 15 : 30;
        pen.line(g, [[lx, y], [lx + W, y]], 'rgba(90,100,120,.45)', 1.6, [6, 5]);
        pen.line(g, Array.from({length: 81}, (_, i) => [lx + W * i / 80, y - a * sin(n * PI * i / 80) * cos(turnOf(n, t))]), COL[n], small ? 2.6 : 4);
        pen.chip(g, `E${SUB[n]} ${num(M.En(n), 2)} eV`, lx - (small ? 4 : 14), y, small ? 13 : fs, {al: 'right', c: COT[n], W: m.w});
        dial(g, G.x1 - (small ? 26 : 56), y, small ? 20 : 40, n, t);
      }
      for (const x of [lx, lx + W]) pen.box(g, x - (small ? 3 : 6), G.top, small ? 6 : 12, G.yb - G.top - (small ? 12 : 12), 2, WALL);
      slow(g, m, G, small ? '약 1800조 배 느리게' : '약 1800조 배 느린 화면');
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
        k: '예상', h: '가만히 있는 두 상태를<br>섞으면 확률은 어떻게 될까요?', p: '벽이 아주 높은 폭 1 nm 상자에 갇힌 전자예요. 상태 1만, 또는 상태 2만 있으면 바늘만 돌고 확률 구름은 가만히 있어요. 둘을 반반 섞으면요?',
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
        k: '더하기', h: '한쪽에서 더해질 때<br>다른 쪽에서는 지워져요', p: '상자의 1/3 자리와 2/3 자리예요. 상태 2는 오른쪽 절반의 부호가 반대라서, 왼쪽에서 두 바늘이 나란하면 오른쪽에서는 마주 봐요. 주황 바늘이 반 바퀴 돌면 거꾸로예요.',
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

  /* ────────── 둘째 볼거리: 재면 ────────── */
  const NM = ['둘을 반반', '왼쪽 절반', '중간 절반', '둥근 포물선'], FOURTH = '#7a6a2c';
  const qOf = s => clamp(round(s.q), 0, 3), nOf = s => M.times(s.N);
  const ROW = n => (n < 4 ? COL[n] : FOURTH), ROT = n => (n < 4 ? COT[n] : FOURTH);
  const Pn = (q, n) => (n < 4 ? M.prob(q, n) : max(0, 1 - M.prob(q, 1) - M.prob(q, 2) - M.prob(q, 3)));
  const split = (m, G, k = .5) => { const gap = m.small ? 8 : 30, a = (G.W - gap) * k; return [{x: G.x0, y: G.top, w: a, h: G.H}, {x: G.x0 + a + gap, y: G.top, w: G.W - gap - a, h: G.H}]; };
  /* 에너지 계단: 높이는 n² 에 비례 */
  const rung = (m, r, N = 3) => { const {small} = m, lo = r.y + r.h - (small ? 30 : 50), hi = r.y + (N === 2 ? (small ? 36 : 62) : small ? 22 : 38); return n => lo - (lo - hi) * (n * n - 1) / (N * N - 1); };
  const stairs = (g, m, r, N = 3) => {
    const {small, fs} = m, Y = rung(m, r, N), lw = small ? 62 : 128;
    pen.box(g, r.x, r.y, r.w, r.h - (small ? 12 : 22), 8, '#fff');
    for (let n = 1; n <= N; n++) {
      pen.line(g, [[r.x + lw, Y(n)], [r.x + r.w - (small ? 5 : 14), Y(n)]], COL[n], small ? 2 : 3);
      pen.text(g, small ? `${num(M.En(n), 2)} eV` : `E${SUB[n]}  ${num(M.En(n), 2)} eV`.replace('  ', ' '), r.x + lw - (small ? 5 : 12), Y(n), small ? 13 : fs, {al: 'right', halo: 0, c: COT[n], w: 600});
    }
    return {Y, x0: r.x + lw, x1: r.x + r.w - (small ? 5 : 14)};
  };
  /* 에너지 재는 기계: 화면에 값, 탐침이 상자에 닿는다 */
  const meter = (g, m, x, y, n, on) => {
    const {small} = m, w = small ? 74 : 140, h = small ? 30 : 54;
    g.save(); g.shadowColor = 'rgba(30,40,80,.25)'; g.shadowBlur = 8; g.shadowOffsetY = 2; pen.box(g, x - w / 2, y - h / 2, w, h, small ? 6 : 10, '#3c4858'); g.restore();
    pen.box(g, x - w / 2 + (small ? 4 : 8), y - h / 2 + (small ? 4 : 8), w - (small ? 8 : 16), h - (small ? 8 : 16), 4, on ? '#fffdf3' : '#dfe5ec');
    pen.text(g, n ? `${num(M.En(n), 2)} eV` : '?', x, y + 1, small ? 14 : 22, {halo: 0, w: 600, c: n ? COT[n] : C.soft});
    return h;
  };
  /* 반반 섞은 상태의 구름. n 이 있으면 그 상태만 남은 모습, fade 는 바뀌는 정도 */
  const half = d => x => M.rho(1, 2, .5, x, d);

  const Z = {
    /* 똑같이 준비한 상자를 하나씩 잰다 */
    ask(g, m, G, s, o) {
      const {small} = m, [a, b] = split(m, G, small ? .52 : .55), run = m.ui.run, per = 2.4, k = still ? 11 : floor(m.t / per) % 12, u = still ? per : m.t % per, hit = run && u > per * .45, res = M.results(0), n = res[k];
      const mh = small ? 34 : 66, d = clock(m) / T12 * TAU, d1 = min(u, per * .45) * FS / T12 * TAU, back = still ? 0 : ease((u - per + .35) / .35), f = run ? x => mix(mix(half(d1)(x), hit ? M.phi(n, x) ** 2 : 0, hit ? ease((u - per * .45) / .25) : 0), half(0)(x), back) : half(d);
      const B = cell(g, m, {x: a.x, y: a.y + mh, w: a.w, h: a.h - mh - (small ? 16 : 28)}, f, {c: CLOUD});
      const mx = a.x + a.w / 2, my = a.y + (small ? 15 : 27);
      pen.line(g, [[mx, my], [mx, a.y + mh + (hit || !run ? (small ? 2 : 6) : -2)]], '#3c4858', small ? 4 : 7);
      meter(g, m, mx, my, hit ? n : 0, hit);
      const L = stairs(g, m, b, 2), st = (L.x1 - L.x0) / 12.5;
      if (run) {
        const cnt = [0, 0, 0];
        for (let i = 0; i <= k; i++) { if (i === k && !hit) break; const z = res[i], X = L.x0 + st * (i + .8), y = L.Y(z) - (small ? 7 : 13), q = i === k ? ease((u - per * .45) / .3) : 1; cnt[z]++; pen.ball(g, mix(mx, X, q), mix(my, y, q), small ? 5 : 9.5, COL[z]); }
      } else { const y = mix(L.Y(1), L.Y(2), .5); pen.text(g, '?', (L.x0 + L.x1) / 2, y, small ? 30 : 54, {halo: 0, c: '#aab5c2', w: 600}); }
      pen.text(g, run ? (small ? '잴 때마다 새로 준비해요' : '잴 때마다 똑같이 준비한 새 상자를 써요') : SLOW, G.x1, G.yb + (small ? 1 : 6), small ? 13 : 14, {al: 'right', c: C.soft});
    },
    /* 잰 결과가 쌓여 막대가 된다. 아래는 지금까지의 비율 */
    hist(g, m, G, s) {
      const {small, fs} = m, [a, b] = split(m, G, .46), all = 100, t = still ? 9 : m.t % 9, N = round(key(t, [[0, 1], [5.6, all], [9, all]])), c1 = M.count(0, N, 1), L = stairs(g, m, b, 2), wm = L.x1 - L.x0 - (small ? 46 : 84), bh = small ? 18 : 34;
      [c1, N - c1].forEach((c, i) => {
        const n = i + 1, y = L.Y(n) - bh - (small ? 2 : 4);
        pen.box(g, L.x0, y, max(2, wm * c / N), bh, 2, COL[n]);
        pen.text(g, `${round(c / N * 100)}%`, L.x1, y + bh / 2, small ? 14 : 20, {al: 'right', halo: 3, c: COT[n], w: 600});
      });
      pen.line(g, [[L.x0 + wm * .5, L.Y(2) - bh - (small ? 8 : 14)], [L.x0 + wm * .5, L.Y(1)]], AVG, small ? 1.6 : 2.2, [5, 4]);
      pen.chip(g, '|c|² = 50%', L.x0 + wm * .5, mix(L.Y(1) - bh, L.Y(2), .5), small ? 13 : fs, {c: AVG, W: m.w});
      /* 지금까지의 비율이 흔들리다 잦아드는 선 */
      const x0 = a.x + (small ? 36 : 54), x1 = a.x + a.w - 6, y0 = a.y + (small ? 24 : 40), y1 = a.y + a.h - (small ? 32 : 58), X = k => x0 + (x1 - x0) * Math.log(k) / Math.log(all), Y = v => y1 - (y1 - y0) * v;
      pen.box(g, x0, y0, x1 - x0, y1 - y0, 2, '#fff');
      for (const v of [0, .5, 1]) { pen.line(g, [[x0, Y(v)], [x1, Y(v)]], v === .5 ? AVG : '#d5dde3', 1.4, v === .5 ? [5, 4] : null); pen.text(g, `${v * 100}%`, x0 - 4, Y(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
      const P = []; let c = 0; const R = M.results(0); for (let i = 0; i < N; i++) { c += R[i] === 1; P.push([X(i + 1), Y(c / (i + 1))]); }
      if (P.length > 1) pen.line(g, P, LOW, small ? 2 : 3); pen.dot(g, ...P[P.length - 1], small ? 4 : 6.5, LOW);
      for (const k of [1, 10, 100]) pen.text(g, `${k}`, X(k), y1 + (small ? 11 : 17), small ? 13 : 15, {halo: 0, c: C.soft});
      pen.text(g, '잰 횟수', x1, y1 + (small ? 26 : 38), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft});
      pen.text(g, 'E₁의 비율', a.x, a.y + (small ? 9 : 16), small ? 13 : fs, {al: 'left', halo: 0, c: LOW, w: 600});
      pen.text(g, `${N}번 잰 결과`, b.x + b.w / 2, G.yb + (small ? 1 : 4), small ? 13 : fs, {c: C.soft});
    },
    /* 재고 난 뒤: 출렁이던 구름이 나온 상태로 바뀌어 가만히 남는다 */
    stay(g, m, G, s) {
      const {small, fs, ui} = m, per = 8, at = 3, k = still ? 0 : floor(m.t / per) % 2, t = still ? 7 : m.t % per, n = ui.one ? 1 : k ? 2 : 1, d0 = at * FS / T12 * TAU, d = min(t, at) * FS / T12 * TAU, done = t >= at, q = done ? ease((t - at) / .35) : 0, back = ease((t - per + .5) / .5);
      const f0 = half(d), f = x => { const v = mix(f0(x), M.phi(n, x) ** 2, q); return back > 0 && !still ? mix(v, half(0)(x), back) : v; };
      const mh = small ? 36 : 74, r = min((G.H - mh) * .26, small ? 28 : 66), dw = r * 2 + (small ? 12 : 36), y = G.top + mh, h = G.H - mh - (small ? 40 : 66);
      const B = cell(g, m, {x: G.x0 + dw, y, w: G.W - dw, h}, f, {top: 3.5});
      const mx = G.x0 + dw + (G.W - dw) / 2, my = G.top + (small ? 15 : 29);
      pen.line(g, [[mx, my], [mx, y + (done && !back ? (small ? 4 : 10) : -(small ? 1 : 4))]], '#3c4858', small ? 4 : 7);
      meter(g, m, mx, my, done && !back ? n : 0, done && !back);
      const fs2 = clock(m);
      [2, 1].forEach((i, j) => { const len = mix(Math.SQRT1_2, i === n ? 1 : 0, q), L = mix(len, Math.SQRT1_2, still ? 0 : back); dial(g, G.x0 + r + 2, y + h * (j ? .78 : .2), r, i, still ? 2 : fs2, L); });
      const mean = mix(mix(M.mean(1, 2, .5, d), .5, q), M.mean(1, 2, .5, 0), still ? 0 : back);
      pivot(g, m, B, mean);
      pen.text(g, done && !back ? `잰 뒤: 상태 ${n}만 남았어요` : '재기 전: 반반 섞인 상태', B.X(.5), B.end + (small ? 24 : 42), small ? 14 : fs + 1, {c: done && !back ? COT[n] : CLOUD, w: 600});
      slow(g, m, G, small ? '약 1100조 배 느리게' : SLOW);
    },
    /* 평균 위치는 움직이는데 평균 에너지는 그대로 */
    avg(g, m, G, s) {
      const {small, fs} = m, t = still ? 8 : m.t, d = clock(m) / T12 * TAU, [a, b] = split(m, G, small ? .44 : .46), B = cell(g, m, {x: a.x, y: a.y + (small ? 4 : 10), w: a.w, h: a.h - (small ? 46 : 84)}, half(d));
      pivot(g, m, B, M.mean(1, 2, .5, d), {t: '평균 위치', at: .5});
      const x0 = b.x + (small ? 4 : 10), x1 = b.x + b.w - (small ? 20 : 34), h = (b.h - (small ? 22 : 34)) / 2, span = 8;
      [0, 1].forEach(i => {
        const y = b.y + i * h + (small ? 20 : 34), H = h - (small ? 26 : 50), Y = v => y + H - H * v;
        pen.box(g, x0, y, x1 - x0, H, 3, '#fff');
        pen.text(g, i ? '평균 에너지' : '평균 위치', x0, y - (small ? 10 : 16), small ? 13 : fs, {al: 'left', halo: 0, c: i ? C.red : AVG, w: 600});
        const X = u => x0 + (x1 - x0) * u / span;
        if (i) {
          for (const n of [1, 2]) { const v = (n * n - .4) / 4.2; pen.line(g, [[x0, Y(v)], [x1, Y(v)]], COL[n], 1.6, [5, 5]); pen.text(g, `E${SUB[n]}`, x1 + 4, Y(v), small ? 13 : 16, {al: 'left', halo: 0, c: COT[n], w: 600}); }
          pen.line(g, [[x0, Y(2.1 / 4.2)], [x1, Y(2.1 / 4.2)]], C.red, small ? 2.6 : 4); pen.dot(g, x0, Y(.5), small ? 4 : 7, C.red);
          pen.text(g, `${num(M.avg(0), 2)} eV`, x1, y - (small ? 10 : 16), small ? 13 : fs, {al: 'right', halo: 0, c: C.red, w: 600});
        } else {
          pen.line(g, Array.from({length: 121}, (_, j) => { const u = span * j / 120; return [X(u), Y(M.mean(1, 2, .5, d - u * FS / T12 * TAU))]; }), AVG, small ? 2.2 : 3.4); pen.dot(g, x0, Y(M.mean(1, 2, .5, d)), small ? 4 : 7, AVG);
        }
      });
      slow(g, m, G, small ? '점이 지금, 오른쪽은 지나온 값' : '점이 지금이고 오른쪽으로 갈수록 지나온 값이에요. ' + SLOW);
    },
    /* 상태를 하나씩 더해 왼쪽 절반 모양을 만든다 */
    sum(g, m, G, s) {
      const {small, fs} = m, q = qOf(s), t = still ? 9 : m.t % 9, kk = key(t, [[0, 1], [.9, 1], [1.5, 2], [2.4, 2], [3, 3], [3.9, 3], [5.6, 12], [9, 12]]), [a, b] = split(m, G, small ? .6 : .62), ww = small ? 7 : 15, X = x => a.x + ww + (a.w - ww * 2) * x, y0 = a.y + a.h * .7, k = a.h * .6 / 2.5, Y = v => y0 - v * k, c = M.coef(q), lo = floor(kk), fr = kk - lo;
      pen.box(g, a.x, a.y, a.w, a.h - (small ? 14 : 22), 4, '#fff');
      const N = 120, T = Array.from({length: N + 1}, (_, i) => [X(i / N), Y(M.shape(q, i / N))]);
      pen.area(g, [[X(0), y0], ...T, [X(1), y0]], 'rgba(120,132,150,.3)');
      pen.line(g, [[X(0), y0], [X(1), y0]], '#8b97a2', 1.4);
      for (let n = 1; n <= min(3, lo + (fr > .05 ? 1 : 0)); n++) { g.globalAlpha = n <= lo ? .55 : .55 * fr; pen.line(g, Array.from({length: 81}, (_, i) => [X(i / 80), Y(c[n - 1] * M.phi(n, i / 80))]), COL[n], small ? 1.6 : 2.4); g.globalAlpha = 1; }
      pen.line(g, Array.from({length: N + 1}, (_, i) => [X(i / N), Y(M.partial(q, lo, i / N) + (fr && lo < 47 ? fr * c[lo] * M.phi(lo + 1, i / N) : 0))]), CLOUD, small ? 2.8 : 4.4);
      for (const x of [a.x, a.x + a.w - ww]) pen.box(g, x, a.y, ww, a.h - (small ? 14 : 22), 2, WALL);
      pen.chip(g, `${round(kk)}개까지 더함`, X(1) - 4, a.y + (small ? 14 : 22), small ? 13 : fs, {al: 'right', c: CLOUD});
      pen.text(g, small ? '회색: 만들 모양' : '회색: 만들 모양(왼쪽 절반에만 있는 파동 함수)', a.x, G.yb + (small ? 1 : 6), small ? 13 : 15, {al: 'left', c: C.soft});
      /* 섞은 정도 */
      const bw = (b.w - (small ? 8 : 20)) / 6, yb = b.y + b.h * .62, bk = b.h * (small ? .48 : .5) / .75;
      pen.text(g, small ? '섞은 정도' : '상태마다 섞은 정도 c', b.x, b.y + (small ? 8 : 14), small ? 13 : fs, {al: 'left', halo: 0, w: 600});
      pen.line(g, [[b.x, yb], [b.x + b.w, yb]], '#8b97a2', 1.5);
      for (let n = 1; n <= 6; n++) { const v = c[n - 1] * clamp(kk - n + 1, 0, 1), x = b.x + (small ? 4 : 10) + (n - 1) * bw; if (abs(v) > .004) { const y = yb - v * bk; pen.box(g, x + bw * .14, min(y, yb), bw * .72, abs(y - yb), 1.5, n < 4 ? COL[n] : '#98a3af'); } pen.text(g, `${n}`, x + bw / 2, yb + (v < 0 ? -v * bk : 0) + (small ? 11 : 17), small ? 13 : 15, {halo: 0, c: n < 4 ? COT[n] : C.soft, w: 600}); }
    },
    /* 겹치는 정도: 두 모양을 곱해 넓이를 쓸어 모은다 */
    lap(g, m, G, s) {
      const {small, fs} = m, q = qOf(s), t = still ? 4 : m.t % 9, n = t < 4.5 ? 1 : 2, u = ease((t % 4.5) / 2.4), rh = (G.H - (small ? 4 : 10)) / 2, lw = small ? 70 : 150, ww = small ? 7 : 15, x = G.x0 + lw, w = G.W - lw, X = v => x + ww + (w - ww * 2) * v;
      const ps = (y, h, top, bot, f, c, fill, upto) => { const z = y + h * top / (top + bot), k = h * .92 / (top + bot), P = Array.from({length: 121}, (_, i) => [X(i / 120), z - k * f(i / 120)]); if (fill) { const e = max(1, round(120 * upto)); pen.area(g, [[X(0), z], ...P.slice(0, e + 1), [X(e / 120), z]], fill); } pen.line(g, [[X(0), z], [X(1), z]], '#8b97a2', 1.3); pen.line(g, P, c, small ? 2.4 : 3.6); return z; };
      const h1 = rh - (small ? 8 : 20), y2 = G.top + rh + (small ? 2 : 4);
      pen.box(g, x, G.top, w, h1, 4, '#fff'); pen.box(g, x, y2, w, h1, 4, '#fff');
      ps(G.top, h1, 2.1, n === 2 ? 1.5 : .3, v => M.shape(q, v), '#76838f', 'rgba(120,132,150,.28)', 1); ps(G.top, h1, 2.1, n === 2 ? 1.5 : .3, v => M.phi(n, v), COL[n]);
      const pr = v => M.shape(q, v) * M.phi(n, v), z2 = ps(y2, h1, 3, .5, pr, COL[n], n === 1 ? 'rgba(35,96,196,.35)' : 'rgba(217,100,12,.35)', u);
      for (const y of [G.top, y2]) for (const k of [x, x + w - ww]) pen.box(g, k, y, ww, h1, 2, WALL);
      pen.line(g, [[X(u), y2 + 2], [X(u), y2 + h1 - 2]], AVG, small ? 1.4 : 2, [4, 4]);
      const px = small ? 13 : fs, L = G.x0;
      pen.text(g, '처음 모양', L, G.top + h1 * .3, px, {al: 'left', halo: 0, c: '#5d6a76', w: 600}); pen.text(g, `상태 ${n}`, L, G.top + h1 * .3 + (small ? 20 : 30), px, {al: 'left', halo: 0, c: COT[n], w: 600});
      const val = M.over(q, n, max(.004, u), 300), end = u > .995, dy = small ? 20 : 30;
      pen.text(g, small ? '곱한 것' : '둘을 곱한 것', L, y2 + h1 * .24, px, {al: 'left', halo: 0, c: COT[n], w: 600});
      pen.text(g, end ? '넓이' : '지금까지', L, y2 + h1 * .24 + dy, px, {al: 'left', halo: 0, c: C.soft});
      pen.text(g, num(val, 2), L, y2 + h1 * .24 + dy * 2, small ? 16 : 26, {al: 'left', halo: 0, c: end ? COT[n] : '#98a3af', w: 600});
    },
    /* 가운데 벽을 갑자기 치운다. 막대는 그대로인데 구름은 퍼졌다 돌아온다. 바닥 바늘이 한 바퀴 돌면 처음 모양 */
    wall(g, m, G, s) {
      const {small, fs} = m, t = still ? 3.4 : m.t % 9, u = clamp((t - 1.3) / 6.8, 0, 1), up = t < .8 ? 0 : t < 1.3 ? ease((t - .8) / .5) : t < 8.1 ? 1 : 1 - ease((t - 8.1) / .5), [a, b] = split(m, G, small ? .5 : .58);
      const B = cell(g, m, {x: a.x, y: a.y, w: a.w, h: a.h - (small ? 30 : 48)}, x => (u <= 0 || u >= 1 ? M.shape(1, x) ** 2 : M.evolve(1, u, x)), {top: 4.6});
      const ww = small ? 7 : 15, hh = a.h - (small ? 30 : 48); g.save(); g.beginPath(); g.rect(a.x, a.y, a.w, hh); g.clip(); pen.box(g, B.X(.5) - ww / 2, a.y - hh * up, ww, hh, 2, WALL); g.restore();
      const msg = up < .01 ? '벽이 가운데에 있을 때' : u < 1 && up > .99 ? (small ? '벽을 치운 뒤' : `벽을 치운 지 ${num(u * M.turn(1), 1)} fs`) : '벽이 움직여요';
      pen.text(g, msg, B.X(.5), B.end + (small ? 13 : 24), small ? 13 : fs, {c: CLOUD, w: 600});
      bars(g, m, b, 1, null);
      pen.text(g, small ? '약 620조 배 느리게' : '약 620조 배 느린 화면', G.x1, G.yb + (small ? 1 : 6), small ? 13 : 14, {al: 'right', c: C.soft});
    },
    /* 모양을 골라 재 보기 */
    free(g, m, G, s) {
      const {small, fs, ui, mem} = m, q = qOf(s), N = nOf(s), [a, b] = split(m, G, small ? .46 : .55), k = q + ',' + N + ',' + !!ui.hide;
      if (mem.k !== k) { mem.k = k; mem.t0 = m.t; }
      const t = m.t - mem.t0, run = ui.hide ? 0 : still ? 1 : clamp(t / 3, 0, 1), cnt = max(1, round(N ** run)), turns = still ? 0 : max(0, t - .8) * FS * .6 / M.turn(1);
      if (ui.hide) return look0(g, m, G, q);
      const B = cell(g, m, {x: a.x, y: a.y, w: a.w, h: a.h - (small ? 30 : 48)}, x => (turns % 1 < 1e-6 ? M.shape(q, x) ** 2 : M.evolve(q, turns, x)), {top: 4.8});
      pen.text(g, `처음 모양: ${NM[q]}`, B.X(.5), B.end + (small ? 13 : 24), small ? 13 : fs, {c: CLOUD, w: 600});
      bars(g, m, b, q, cnt);
      pen.text(g, small ? '약 1800조 배 느리게' : '약 1800조 배 느린 화면', G.x0, G.yb + (small ? 1 : 6), small ? 13 : 14, {al: 'left', c: C.soft});
      pen.text(g, `${cnt}번 잰 결과`, G.x1, G.yb + (small ? 1 : 6), small ? 13 : 14, {al: 'right', c: C.soft});
    },
    /* 80 : 20 으로 섞은 상태를 재는 문제 */
    mean(g, m, G) {
      const {small, fs, ui} = m, [a, b] = split(m, G, .5), d = clock(m) / T12 * TAU, B = cell(g, m, {x: a.x, y: a.y, w: a.w, h: a.h - (small ? 30 : 48)}, x => M.rho(1, 2, .2, x, d)), L = stairs(g, m, b, 2), wm = L.x1 - L.x0 - (small ? 40 : 70), bh = small ? 18 : 34;
      pen.text(g, '80 : 20으로 섞은 구름', B.X(.5), B.end + (small ? 13 : 24), small ? 13 : fs, {c: CLOUD, w: 600});
      [.8, .2].forEach((p, i) => { const y = L.Y(i + 1) - bh - (small ? 2 : 4); pen.box(g, L.x0, y, wm * p, bh, 2, COL[i + 1]); pen.text(g, `${round(p * 100)}%`, L.x0 + wm * p + 5, y + bh / 2, small ? 14 : 20, {al: 'left', halo: 3, c: COT[i + 1], w: 600}); });
      if (ui.done) { const E = .8 * M.En(1) + .2 * M.En(2), y = mix(L.Y(1), L.Y(2), (E - M.En(1)) / (M.En(2) - M.En(1))) - (small ? 12 : 14), q = still ? 1 : ease(m.t / 1.2), Y = mix(L.Y(2), y, q); pen.line(g, [[L.x0, Y], [L.x1, Y]], C.red, small ? 2.4 : 4, [7, 5]); pen.chip(g, `평균 ${num(E, 2)} eV`, L.x1, Y - (small ? 14 : 22), small ? 13 : fs, {al: 'right', c: C.red}); }
      slow(g, m, G, small ? '약 1100조 배 느리게' : SLOW);
    },
  };
  /* 답을 고르기 전: 위는 고른 처음 모양, 아래는 상태 2(실수부가 제 빠르기로 출렁인다) */
  const look0 = (g, m, G, q) => {
    const {small, fs} = m, H = G.H - (small ? 14 : 20), h = (H - (small ? 8 : 18)) / 2, lw = small ? 74 : 160, ww = small ? 7 : 15, x = G.x0 + lw, w = G.W - lw, X = v => x + ww + (w - ww * 2) * v;
    [[G.top, v => M.shape(q, v), '#76838f', h * .86, h * .8 / 2.1, '처음 모양', NM[q], '#5d6a76'], [G.top + H - h, v => M.phi(2, v) * (still ? 1 : cos(turnOf(2, clock(m, .6)))), UP, h / 2, h * .42 / 1.42, '상태 2', '실수부', UPT]].forEach(([y, f, c, z, k, t1, t2, tc], i) => {
      const P = Array.from({length: 121}, (_, j) => [X(j / 120), y + z - k * f(j / 120)]);
      pen.box(g, x, y, w, h, 4, '#fff'); if (!i) pen.area(g, [[X(0), y + z], ...P, [X(1), y + z]], 'rgba(120,132,150,.28)');
      pen.line(g, [[X(0), y + z], [X(1), y + z]], '#8b97a2', 1.3); pen.line(g, [[X(.5), y + 3], [X(.5), y + h - 3]], '#c3ccd8', 1.4, [4, 4]); pen.line(g, P, c, small ? 2.6 : 4);
      for (const u of [x, x + w - ww]) pen.box(g, u, y, ww, h, 2, WALL);
      pen.text(g, t1, G.x0, y + h / 2 - (small ? 10 : 15), small ? 13 : fs, {al: 'left', halo: 0, c: tc, w: 600}); pen.text(g, t2, G.x0, y + h / 2 + (small ? 10 : 15), small ? 13 : 16, {al: 'left', halo: 0, c: C.soft});
    });
    slow(g, m, G, small ? '약 1800조 배 느리게' : '약 1800조 배 느린 화면');
  };
  /* 확률 막대: 테두리는 |c|², 채운 것은 실제로 나온 비율(cnt 가 없으면 |c|² 를 채운다) */
  const bars = (g, m, r, q, cnt) => {
    const {small, fs} = m, H = r.h - (small ? 16 : 34), rh = H / 4, lw = small ? 58 : 122, wm = r.w - lw - (small ? 40 : 66), bh = min(rh * .56, small ? 22 : 40);
    pen.box(g, r.x, r.y, r.w, H, 8, '#fff');
    for (let n = 1; n <= 4; n++) {
      const y = r.y + H - rh * (n - .5), p = Pn(q, n), v = cnt ? M.count(q, cnt, n) / cnt : p;
      pen.text(g, n < 4 ? (small ? `${num(M.En(n), 2)} eV` : `E${SUB[n]} ${num(M.En(n), 2)} eV`) : '그 위', r.x + lw - (small ? 4 : 8), y, small ? 13 : 16, {al: 'right', halo: 0, c: ROT(n), w: 600});
      if (v > .0005) pen.box(g, r.x + lw, y - bh / 2, max(1.5, wm * v), bh, 2, ROW(n));
      if (cnt && p > .002) { pen.line(g, [[r.x + lw + wm * p, y - bh * .72], [r.x + lw + wm * p, y + bh * .72]], AVG, small ? 2.2 : 3.4); }
      pen.text(g, `${v > 0 && v < .01 ? 1 : round(v * 100)}%`, r.x + lw + wm * (cnt ? max(v, p) : v) + (small ? 6 : 10), y, small ? 13 : 18, {al: 'left', halo: 3, c: ROT(n), w: 600});
    }
    if (!small && cnt) pen.text(g, '검은 금: 이론의 확률 |c|²', r.x + 4, r.y + H + 16, 15, {al: 'left', c: AVG});
  };
  const paint2 = (g, w, h, m) => { back(g, w, h, m); Z[m.ui.v || 'free'](g, m, geo(m), m.s); };

  const c1 = s => M.coef(qOf(s))[0], P1 = s => M.prob(qOf(s), 1) * 100, Eav = s => M.avg(qOf(s)), R1 = s => M.count(qOf(s), nOf(s), 1) / nOf(s) * 100;
  const look = {
    k: '재면', nick: '에너지를 재면', s: {q: 0, N: 2}, b: {q: 0, N: 2}, act: 'q', cols: '1.3fr 1fr 1fr 1.05fr',
    n: {
      q: {i: 1, at: [0, 0], n: '처음 모양', opts: ['반반', '왼쪽', '중간', '둥근'], c: CLOUD},
      N: {i: 1, at: [0, 1], n: '잰 횟수', u: '번', min: 0, max: 4, step: 1, c: C.green, fmt: v => M.times(v), tag: (s, k) => (nOf(s) === nOf(k) ? '그대로' : `${trim(nOf(s) / nOf(k), 1)}배`)},
      c: {at: [1, 0], n: '상태 1과 겹친 정도', d: 2, c: LOW, f: c1, e: () => '곱한 넓이 c₁'},
      P: {at: [2, 0], n: 'E₁이 나올 확률', u: '%', d: 0, c: LOW, f: P1, e: s => `${tint(LOW, num(c1(s), 2))}²`},
      E: {at: [3, 0], n: '평균 에너지', u: 'eV', d: 2, c: C.red, f: Eav, e: () => '확률 × 에너지의 합'},
      R: {at: [3, 1], n: '실제로 나온 E₁', u: '%', d: 1, fmt: v => trim(v, 1), c: C.green, f: R1, e: s => `${M.count(qOf(s), nOf(s), 1)}번 ÷ ${tint(C.green, nOf(s) + '번')}`},
    },
    l: [['q', 'c'], ['c', 'P', '제곱'], ['P', 'E'], ['P', 'R'], ['N', 'R', '많이 잴수록 가깝게']],
    steps: [
      {
        k: '예상', h: '반반 섞인 전자의 에너지를<br>재면 얼마가 나올까요?', p: '상태 1(0.38 eV)과 상태 2(1.50 eV)를 반반 섞은 전자예요. 똑같이 준비한 상자마다 에너지를 한 번씩 정확히 재요.',
        s: {q: 0, N: 2}, b: {q: 0, N: 2}, act: 'N', show: [], fix: 1, ui: {v: 'ask'}, ask: ['늘 가운데인 0.94 eV', '0.38 또는 1.50 eV', '그 사이의 아무 값'],
        a: {h: '언제나 둘 가운데<br>하나만 나와요', show: [], ui: {v: 'ask', run: 1}, p: ['0.94 eV는 여러 번 잰 값의 평균이에요. 한 번 잴 때 0.94가 나오는 일은 없어요.', '맞아요. 어느 쪽이 나올지는 잴 때마다 달라요.', '확률 구름은 고르게 이어져 있지만, 상자 속에서 잰 에너지는 계단의 값뿐이에요.']},
        go: '되풀이하면요?',
      },
      {
        k: '되풀이', h: '여러 번 재면<br>비율이 |c|²에 가까워져요', p: '바늘의 길이 c를 제곱한 값이 그 에너지가 나올 확률이에요. 처음 몇 번은 들쭉날쭉하지만 많이 잴수록 50%에 가까워져요.',
        s: {q: 0, N: 2}, b: {q: 0, N: 2}, act: 'N', show: ['c', 'P', 'R'], lit: ['P', 'R', 'N'], fix: 1, ui: {v: 'hist'},
      },
      {
        k: '잰 뒤', h: '재고 나면<br>더는 출렁이지 않아요', p: 'E₁이 나오면 상태 1만 남고, E₂가 나오면 상태 2만 남아요. 바늘이 하나뿐이니 구름이 가만히 있어요. 그래서 바로 다시 재면 또 같은 값이에요.',
        s: {q: 0, N: 2}, b: {q: 0, N: 2}, act: 'N', show: ['c', 'P'], lit: ['P'], fix: 1, ui: {v: 'stay'},
      },
      {
        k: '평균', h: '구름이 출렁여도<br>평균 에너지는 그대로예요', p: '바늘은 돌기만 하고 길이가 그대로라 확률도 그대로예요. 그래서 평균은 언제나 0.5 × 0.38 + 0.5 × 1.50 = 0.94 eV예요.',
        s: {q: 0, N: 2}, b: {q: 0, N: 2}, act: 'q', show: ['c', 'P', 'E'], lit: ['P', 'E'], fix: 1, ui: {v: 'avg'},
      },
      {
        k: '나누기', h: '어떤 모양도 상태들을<br>더해서 만들 수 있어요', p: '왼쪽 절반에만 있는 파동 함수예요. 상태 1, 2, 3을 알맞은 길이로 더해 가면 오른쪽은 지워지고 왼쪽만 남아요.',
        s: {q: 1, N: 2}, b: {q: 1, N: 2}, act: 'q', show: [], lit: ['q'], fix: 1, ui: {v: 'sum'},
      },
      {
        k: '겹침', h: '얼마나 섞을지는<br>겹친 넓이가 알려 줘요', p: '처음 모양과 상태 하나를 곱해 넓이를 모으면 그 상태를 섞은 정도 c예요. 상태 1은 0.60, 상태 2는 0.71이에요.',
        s: {q: 1, N: 2}, b: {q: 1, N: 2}, act: 'q', show: ['c'], lit: ['q', 'c'], fix: 1, ui: {v: 'lap'},
      },
      {
        k: '합치기', h: '벽을 갑자기 치우면<br>세 상태가 한꺼번에 섞여요', p: '벽을 순식간에 치운다고 봐요. 0.60² = 36%, 0.71² = 50%로 섞여요. 구름은 퍼졌다 돌아오지만 막대는 그대로예요. 평균 에너지도 벽을 치우기 전의 1.50 eV 그대로예요.',
        s: {q: 1, N: 2}, b: {q: 1, N: 2}, act: 'q', show: ['c', 'P', 'E'], fix: 1, ui: {v: 'wall'},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${['둘을 반반 섞으면', '왼쪽 절반에서 시작하면', '중간 절반에서 시작하면', '둥근 포물선에서 시작하면'][qOf(s)]}<br>${num(nOf(s))}번 가운데 ${num(M.count(qOf(s), nOf(s), 1))}번이 E₁이에요`, p: '모양과 잰 횟수를 바꿔 보세요. 둥근 포물선은 상태 1과 거의 같은 모양이에요. <b>cₙ = ∫ψₙ*Ψ dx, P(Eₙ) = |cₙ|²</b>',
        s: {q: 1, N: 2}, b: {q: 0, N: 2}, act: 'q', ui: {v: 'free'},
      },
      {
        k: '문제', tasks: [
          {
            h: '80 : 20으로 섞은 전자의<br>평균 에너지는?', p: 'E₁ = 0.38 eV가 나올 확률이 80%, E₂ = 1.50 eV가 나올 확률이 20%예요.',
            s: {q: 0, N: 2}, b: {q: 0, N: 2}, act: 'q', show: [], keep: 1, fix: 1, ui: {v: 'mean'}, after: {done: 1}, then: m => { m.t = 0; }, ask: ['0.60 eV', '0.94 eV', '1.28 eV'], ok: 0,
            yes: '맞았어요. 0.60 eV예요', yp: '0.8 × 0.376 + 0.2 × 1.504 = 0.60 eV예요. 한 번 잴 때 나오는 값이 아니라 여러 번 잰 값의 평균이에요.',
            why: ['', '두 값의 한가운데예요. 반반일 때만 맞아요. 이번에는 E₁이 네 배 자주 나와요.', '두 확률을 바꿔 곱한 값이에요. 80%는 어느 쪽인가요?'],
          },
          {
            h: 'E₁이 나온 전자를<br>1 fs 뒤에 다시 재면?', p: '반반 섞인 전자를 쟀더니 0.38 eV가 나왔어요. 상자는 그대로 두고 1 fs 뒤에 또 재요.',
            s: {q: 0, N: 2}, b: {q: 0, N: 2}, act: 'q', show: [], keep: 1, fix: 1, ui: {v: 'ask'}, after: {v: 'stay', one: 1}, then: m => { m.t = 0; }, ask: ['다시 반반이다', '언제나 E₁이다', '이번에는 E₂다'], ok: 1,
            yes: '맞았어요. 언제나 E₁이에요', yp: '재는 순간 상태 1만 남았어요. 상태 하나는 시간이 지나도 바늘만 돌 뿐이라 1 fs 뒤에도, 한참 뒤에도 E₁이에요.',
            why: ['반반이던 것은 재기 전의 이야기예요. 재고 나면 무엇이 남나요?', '', '번갈아 나오는 것이 아니에요. 앞의 결과가 전자의 상태를 바꿨어요.'],
          },
          {
            h: 'E₂가 한 번도 나오지 않는<br>처음 모양을 고르세요', p: '상태 2는 왼쪽과 오른쪽의 부호가 반대예요. 둘을 곱한 넓이가 0이 되는 모양을 찾아 재 보세요.',
            s: {q: 1, N: 4}, b: {q: 1, N: 4}, act: 'q', show: [], fix: ['N'], ui: {v: 'free', hide: 1}, after: {hide: 0}, btn: '재 보기', ok: m => qOf(m.s) >= 2,
            yes: ({s}) => `맞았어요. ${NM[qOf(s)]}이에요`, yp: ({s}) => `좌우가 같은 모양이라 왼쪽에서 모은 넓이를 오른쪽이 꼭 지워요. 그래서 c₂ = 0이에요. ${qOf(s) === 2 ? '둥근 포물선' : '중간 절반'}도 맞는 답이에요.`,
            no: ({s}) => (qOf(s) === 0 ? '처음부터 상태 2를 절반 섞은 모양이에요. 그러면 둘에 한 번은 E₂가 나와요.' : '왼쪽에만 있으면 오른쪽에서 지워 줄 넓이가 없어요. 그러면 E₂가 절반이나 나와요.'),
          },
        ],
      },
    ],
    draw: paint2,
  };
  Flow.add('X52-01', {parts: [wave, look]});
})();
