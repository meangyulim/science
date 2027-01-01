/* X55-04 동일 입자: 폭 1 nm 상자 속 두 입자의 자리 지도(가로 x₁, 세로 x₂)와, 여러 입자를 채운 바닥 상태.
   확률은 자주색의 진하기, 파동 함수의 부호는 + 자주색 · − 초록색. 계산은 X55-04-model.js */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still} = Flow, M = window.X55_04;
  const {min, max, abs, round, floor, PI, sin, cos} = Math;
  const P1 = C.blue, P2 = C.orange, P2T = C.orangeT, CLOUD = C.plum, DARK = '#1d2a36', WALL = '#56657a', GREY = '#5d6a76', HERE = C.red;
  const KN = ['구별되는 둘', '더한 모양', '뺀 모양'], KC = [GREY, P2T, CLOUD];
  const SUB = ['', '₁', '₂', '₃', '₄', '₅', '₆'];
  const ease = u => (u = clamp(u, 0, 1), u * u * (3 - 2 * u));
  const key = (t, K) => { for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mix(K[i - 1][1], K[i][1], ease((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };
  const kOf = s => clamp(round(s.kind), 0, 2), pOf = s => M.pair(s.pair);

  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 8 : 14), x1 = w - (small ? 8 : 28), top = A.y0 + (small ? 4 : 18), yb = h - (small ? 8 : 20);
    return {x0, x1, top, yb, W: x1 - x0, H: yb - top};
  };
  const back = (g, w, h) => pen.fade(g, 0, 0, w, h, '#f4f3fa', '#fdfcfe');
  const note = (g, m, G, t, al = 'right') => pen.text(g, t, al === 'right' ? G.x1 : G.x0, G.yb - (m.small ? 4 : 2), m.small ? 13 : 15, {al, c: C.soft, halo: 0});

  /* ── 색을 칠한 지도: 값이 같으면 한 번만 만들어 담아 둔다 ── */
  const NP = 140, IMG = {};
  const tone = v => { v = clamp(v, 0, 1); const a = [255, 255, 255], b = [172, 74, 160], c = [84, 18, 82]; return v < .62 ? a.map((q, i) => mix(q, b[i], v / .62)) : b.map((q, i) => mix(q, c[i], (v - .62) / .38)); };
  const paint = (k, f) => {
    if (IMG[k]) return IMG[k];
    const cv = document.createElement('canvas'); cv.width = cv.height = NP;
    const q = cv.getContext('2d'), im = q.createImageData(NP, NP);
    for (let j = 0; j < NP; j++) for (let i = 0; i < NP; i++) { const c = f(i, NP - 1 - j), o = 4 * (j * NP + i); im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = 255; }
    q.putImageData(im, 0, 0);
    return (IMG[k] = cv);
  };
  /* 화소마다의 φₙ 을 미리 셈해 두고 곱해서 쓴다(M.psi 와 같은 식) */
  const PH = [0, 1, 2, 3].map(n => Array.from({length: NP}, (_, i) => (n ? M.phi(n, (i + .5) / NP) : 0)));
  const amp = (k, a, b, i, j) => (k ? Math.SQRT1_2 * (PH[a][i] * PH[b][j] + (k === 1 ? 1 : -1) * PH[b][i] * PH[a][j]) : PH[a][i] * PH[b][j]);
  const probImg = (kind, a, b) => paint(`p${kind}${a}${b}`, (i, j) => tone(amp(kind, a, b, i, j) ** 2 / 7));
  const sign = v => { const u = clamp(abs(v) / 2.3, 0, 1) ** .85, c = v > 0 ? [160, 58, 148] : [31, 127, 76]; return c.map(q => mix(255, q, u)); };
  /* 색은 256칸으로 미리 나누어 둔다 */
  const SG = Array.from({length: 513}, (_, i) => sign((i - 256) / 256 * 2.3)), fastSign = v => SG[clamp(round(v / 2.3 * 256), -256, 256) + 256];
  const waveImg = (kind, a, b) => paint(`w${kind}${a}${b}`, (i, j) => fastSign(amp(kind, a, b, i, j)));
  /* ψa(x₁)ψb(x₂) 에서 바꾼 것을 q 만큼 뺀 그림 */
  const subImg = (a, b, q) => { q = round(q * 24) / 24; return paint(`s${a}${b}${q}`, (i, j) => fastSign((amp(0, a, b, i, j) - q * amp(0, b, a, i, j)) * mix(1, Math.SQRT1_2, q))); };

  /* 지도 하나: th 만큼 대각선을 축으로 뒤집는다 */
  const map = (g, m, img, x, y, S, o = {}) => {
    const {small} = m, c = o.th == null ? 1 : cos(o.th), px = small ? 13 : 16;
    pen.box(g, x - 1, y - 1, S + 2, S + 2, 2, '#fff');
    g.save(); g.translate(x + S / 2, y + S / 2); g.transform((1 + c) / 2, (c - 1) / 2, (c - 1) / 2, (1 + c) / 2, 0, 0);
    g.globalAlpha = o.a == null ? 1 : o.a; g.imageSmoothingEnabled = true; g.drawImage(img, -S / 2, -S / 2, S, S); g.globalAlpha = 1;
    pen.line(g, [[-S / 2, -S / 2], [S / 2, -S / 2], [S / 2, S / 2], [-S / 2, S / 2], [-S / 2, -S / 2]], '#8b97a2', 1.5);
    g.restore();
    if (o.diag !== 0) pen.line(g, [[x, y + S], [x + S, y]], o.dc || 'rgba(194,58,43,.75)', small ? 1.5 : 2, [6, 5]);
    if (o.axis) { pen.text(g, '1의 자리', x + S / 2, y + S + (small ? 10 : 15), px, {halo: 0, c: o.same ? GREY : P1, w: 600}); g.save(); g.translate(x - (small ? 10 : 15), y + S / 2); g.rotate(-PI / 2); pen.text(g, '2의 자리', 0, 0, px, {halo: 0, c: o.same ? GREY : P2T, w: 600}); g.restore(); }
    return {X: v => x + S * v, Y: v => y + S * (1 - v)};
  };
  const ballAt = (g, x, y, r, c, t) => { if (!t) return pen.ball(g, x, y, r, c); pen.dot(g, x, y, r, '#fff'); pen.dot(g, x, y, r - 1, c); pen.text(g, t, x, y + .5, r * 1.3, {halo: 0, c: '#fff', w: 600}); };
  /* 상자: 두 벽과 바닥 */
  const box = (g, m, x, y, w, h) => { const ww = m.small ? 6 : 12; pen.box(g, x, y, w, h, 3, '#fff'); pen.line(g, [[x, y + h], [x + w, y + h]], WALL, m.small ? 3 : 5); for (const q of [x, x + w - ww]) pen.box(g, q, y, ww, h, 2, WALL); return v => x + ww + (w - ww * 2) * v; };
  const dots = (g, Q, p, n, r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n; i++) { const x = Q.X(p[i][0]), y = Q.Y(p[i][1]); g.moveTo(x + r, y); g.arc(x, y, r, 0, 2 * PI); } g.fill(); };

  const V = {
    /* 재기 전: 상자 둘에 하나씩 넣고 따로 잰다 */
    ask(g, m, G, s) {
      const {small, fs} = m, q = pOf(s), h0 = G.H - (small ? 20 : 30), rh = h0 / 2, t = still ? 2 : m.t, k = floor(t / .9);
      q.forEach((n, i) => {
        const y = G.top + i * rh, h = rh - (small ? 8 : 20), X = box(g, m, G.x0, y, G.W, h), yb = y + h - (small ? 2 : 3), H = h * .62;
        const P = Array.from({length: 91}, (_, j) => [X(j / 90), yb - H * M.phi(n, j / 90) ** 2 / 2]);
        g.globalAlpha = .28; pen.area(g, [[X(0), yb], ...P, [X(1), yb]], CLOUD); g.globalAlpha = 1; pen.line(g, P, CLOUD, small ? 2.2 : 3.4);
        /* 따로 잰 자리: 확률 |ψ|² 대로 */
        const pt = M.sample(0, q[0], q[1], k + 9), r = small ? 7 : 12;
        for (let j = 1; j < 7; j++) pen.dot(g, X(pt[k + 7 - j][i]), yb - r, small ? 2.4 : 4, `rgba(35,48,59,${(.42 - j * .055).toFixed(2)})`);
        ballAt(g, X(pt[k + 7][i]), yb - r - 2, r, GREY);
        pen.chip(g, `상태 ${n}`, X(0) + (small ? 4 : 10), y + (small ? 13 : 24), small ? 13 : fs, {al: 'left', c: CLOUD});
      });
      note(g, m, G, '따로 넣고 저마다 잰 자리');
    },
    /* 지도의 점 하나 = 두 입자의 자리 */
    point(g, m, G) {
      const {small, fs} = m, t = still ? 1.15 : m.t, a = .5 + .36 * sin(t * .75 - .9), b = .5 + .34 * sin(t * 1.18 + .5), foot = small ? 18 : 26, S = min(G.H - foot - (small ? 40 : 62), G.W * (small ? .46 : .48)), mx = G.x1 - S - (small ? 2 : 8), my = G.top + (small ? 18 : 28) + (G.H - foot - (small ? 38 : 58) - S) / 2;
      const bw = mx - G.x0 - (small ? 32 : 70), bh = small ? 74 : 150, by = my + S / 2 - bh / 2, X = box(g, m, G.x0, by, bw, bh), r = small ? 10 : 19, y = by + bh - r - (small ? 2 : 4), near = abs(a - b) < .035;
      const Q = map(g, m, probImg(0, 1, 1), mx, my, S, {axis: 1, a: 0});
      pen.line(g, [[Q.X(a), my + S], [Q.X(a), Q.Y(b)]], P1, small ? 1.8 : 2.6, [5, 4]); pen.line(g, [[mx, Q.Y(b)], [Q.X(a), Q.Y(b)]], P2, small ? 1.8 : 2.6, [5, 4]);
      /* 지나온 자취 */
      if (!still) pen.line(g, Array.from({length: 40}, (_, i) => { const u = max(0, t - i * .04); return [Q.X(.5 + .36 * sin(u * .75 - .9)), Q.Y(.5 + .34 * sin(u * 1.18 + .5))]; }), 'rgba(35,48,59,.25)', small ? 2 : 3);
      pen.dot(g, Q.X(a), Q.Y(b), small ? 6 : 10, near ? HERE : DARK);
      ballAt(g, X(mix(.06, .94, a)), y, r, P1, '1'); g.globalAlpha = .9; ballAt(g, X(mix(.06, .94, b)), y, r, P2, '2'); g.globalAlpha = 1;
      pen.text(g, near ? '같은 자리' : '한 상자 속의 둘', G.x0 + bw / 2, by - (small ? 12 : 22), small ? 13 : fs, {halo: 0, c: near ? HERE : C.ink, w: 600});
      pen.text(g, '점선: 같은 자리', mx + S, my - (small ? 10 : 16), small ? 13 : 16, {al: 'right', halo: 0, c: HERE, w: 600});
      note(g, m, G, small ? '자리를 짚어 보는 그림이에요' : '자리를 하나씩 짚어 보는 그림이에요. 입자가 이렇게 길을 따라 움직인다는 뜻은 아니에요.', small ? 'right' : 'right');
    },
    /* 세 지도를 대각선 둘레로 뒤집는다 */
    flip(g, m, G, s) {
      const {small, fs} = m, t = still ? 5 : m.t % 9, th = key(t, [[0, 0], [1.3, 0], [3.4, PI], [8.2, PI], [9, 0]]), lw = small ? 42 : 96, hd = small ? 18 : 32, ft = small ? 20 : 34, gp = small ? 8 : 16, S = min((G.H - hd - ft - gp) / 2, (G.W - lw - (small ? 20 : 60)) / 3), cw = (G.W - lw) / 3, px = small ? 13 : fs;
      const end = th > PI - .01, y1 = G.top + hd, y2 = y1 + S + gp;
      pen.text(g, '처음', G.x0, y1 + S / 2, px, {al: 'left', halo: 0, c: C.soft, w: 600}); pen.text(g, small ? '바꾼' : '1과 2를', G.x0, y2 + S / 2 - (small ? 9 : 13), px, {al: 'left', halo: 0, c: C.soft, w: 600}); pen.text(g, small ? '뒤' : '바꾼 뒤', G.x0, y2 + S / 2 + (small ? 9 : 13), px, {al: 'left', halo: 0, c: C.soft, w: 600});
      [0, 1, 2].forEach(k => {
        const cx = G.x0 + lw + cw * (k + .5), x = cx - S / 2, im = waveImg(k, 1, 2);
        map(g, m, im, x, y1, S); map(g, m, im, x, y2, S, {th});
        pen.text(g, KN[k], cx, G.top + hd / 2 - 1, px, {halo: 0, c: KC[k], w: 600});
        pen.text(g, end ? ['다른 그림', '그대로', '부호만 반대'][k] : th < .01 ? '바꾸기 전' : '뒤집는 중', cx, y2 + S + ft / 2 + 1, px, {halo: 0, c: end ? (k ? DARK : HERE) : '#98a3af', w: 600});
      });
    },
    /* 점이 대각선에 닿으면 두 항이 같아진다 */
    diag(g, m, G) {
      const {small, fs} = m, t = still ? 4 : m.t % 9, d = key(t, [[0, -.22], [2.6, 0], [6.4, 0], [8.4, .22], [9, .22]]) * 1, on = abs(d) < .004, x1 = .3 - d, x2 = .3 + d, a = M.psi(0, 1, 2, x1, x2), b = M.psi(0, 2, 1, x1, x2), hd = small ? 18 : 32, px = small ? 13 : fs;
      const S = min(G.H - hd - (small ? 26 : 44), G.W * (small ? .29 : .3)), my = G.top + hd + (G.H - hd - (small ? 20 : 34) - S) / 2 - (small ? 4 : 8), gp = small ? 8 : 24, lx = G.x0 + (small ? 18 : 30);
      [1, 2].forEach((k, i) => {
        const x = lx + i * (S + gp), Q = map(g, m, probImg(k, 1, 2), x, my, S, {axis: 0});
        pen.text(g, KN[k], x + S / 2, my - (small ? 11 : 18), px, {halo: 0, c: KC[k], w: 600});
        pen.line(g, [[Q.X(.52), Q.Y(.08)], [Q.X(.08), Q.Y(.52)]], 'rgba(35,48,59,.35)', 1.4, [3, 4]);
        pen.dot(g, Q.X(x1), Q.Y(x2), small ? 5.6 : 9.5, '#fff'); pen.dot(g, Q.X(x1), Q.Y(x2), small ? 4 : 7, on ? HERE : DARK);
      });
      const bx = lx + 2 * S + gp + (small ? 18 : 44), bw = G.x1 - bx, yb = my + S * .84, u = S * .84 / 2.45, cw = bw / 4, w = cw * .56;
      pen.line(g, [[bx, yb], [bx + bw, yb]], '#8b97a2', 1.6);
      [[a, 'A', P1, P1], [b, 'B', P2, P2T], [(a + b) * Math.SQRT1_2, '더함', P2T, P2T], [(a - b) * Math.SQRT1_2, '뺌', CLOUD, CLOUD]].forEach(([v, n, c, ct], i) => {
        const x = bx + cw * (i + .5), H = u * v;
        if (abs(H) > .6) pen.box(g, x - w / 2, min(yb, yb - H), w, abs(H), 2, c);
        pen.text(g, n, x, yb + (v < -.02 ? max(0, -H) : 0) + (small ? 12 : 20), px, {halo: 0, c: ct, w: 600});
        if (on) pen.text(g, num(abs(v) < .005 ? 0 : v, small ? 1 : 2), x, yb - max(0, H) - (small ? 10 : 16), px, {halo: 0, c: ct, w: 600});
      });
      note(g, m, G, small ? 'A, B는 누가 어느 상태인지의 두 가지' : 'A는 1이 상태 1, 2가 상태 2. B는 그 반대. 더하거나 뺀 뒤 √2로 나눠요.');
    },
    /* 잰 점이 쌓인다: 더한 모양과 뺀 모양 */
    meas(g, m, G, s, o) {
      const {small, fs} = m, t = still ? 7 : m.t % 9, n = round(420 * clamp(t / 5.5, 0, 1) ** 1.4), px = small ? 13 : fs, hd = small ? 18 : 34, bh = small ? 26 : 50, ft = small ? 20 : 32, S = min(G.H - hd - bh - ft - (small ? 8 : 18), G.W * .44), cw = G.W / 2;
      [1, 2].forEach((k, i) => {
        const cx = G.x0 + cw * (i + .5), x = cx - S / 2, y = G.top + hd, Q = map(g, m, probImg(k, 1, 2), x, y, S, {a: .3}), p = M.sample(k, 1, 2, 420);
        dots(g, Q, p, max(1, n), small ? 1.7 : 2.6, 'rgba(35,48,59,.72)');
        pen.text(g, k === 1 ? '더한 모양' : '뺀 모양', cx, G.top + hd / 2, px, {halo: 0, c: KC[k], w: 600});
        const bw = min(cw - (small ? 16 : 40), S * 1.25), by = y + S + (small ? 7 : 16), X = box(g, m, cx - bw / 2, by, bw, bh), r = small ? 7 : 12, e = p[clamp(floor(t / .7) * 7 + 2, 0, 419)];
        [0, 1].forEach(j => ballAt(g, X(mix(.05, .95, e[j])), by + bh - r - (small ? 2 : 4), r, GREY));
      });
      note(g, m, G, small ? `${max(1, n)}번 잰 자리. 주는 힘은 0` : `두 자리를 함께 ${max(1, n)}번 잰 결과. 둘이 주고받는 힘은 0이에요.`);
    },
    /* 사이 거리의 분포와 제곱 평균 거리 */
    rows(g, m, G, s, o = {}) {
      const {small, fs, ui} = m, q = pOf(s), t = still ? 8 : m.t % 9, K = o.K || [1, 0, 2], px = small ? 13 : fs, lw = small ? 82 : 150, ft = small ? 22 : 36, rh = (G.H - ft) / 3, x0 = G.x0 + lw, W = G.x1 - x0 - (small ? 14 : 30), X = r => x0 + W * r / .9, top = 4.3;
      [1, 0, 2].forEach((k, i) => {
        const y = G.top + rh * (i + 1) - (small ? 20 : 32), H = rh - (small ? 24 : 42), hid = !K.includes(k), u = hid ? 0 : ease((t - .2 - i * 1.2) / 1.5), D = M.dist(k, q[0], q[1]);
        pen.text(g, KN[k], G.x0, y - H * .55, px, {al: 'left', halo: 0, c: KC[k], w: 600});
        pen.line(g, [[x0, y], [X(.9), y]], '#8b97a2', 1.5);
        if (hid) { pen.text(g, '?', x0 + W / 2, y - H / 2, small ? 22 : 36, {halo: 0, c: '#98a3af', w: 600}); return; }
        const P = curve(k, q).map(([r, v]) => [X(r), y - H * v / top * max(.02, u)]);
        g.globalAlpha = .24; pen.area(g, [[X(0), y], ...P, [X(.9), y]], KC[k]); g.globalAlpha = 1; pen.line(g, P, KC[k], small ? 2.2 : 3.4);
        const r = small ? 5.5 : 10, XD = X(D * u); pen.line(g, [[X(0), y], [XD, y]], DARK, small ? 2.4 : 4); ballAt(g, X(0), y, r, GREY); ballAt(g, XD, y, r, GREY);
        if (u > .98) pen.text(g, `${num(D, 2)} nm`, X(D / 2), y + (small ? 11 : 19), small ? 13 : 20, {halo: 0, c: DARK, w: 600});
      });
      note(g, m, G, small ? '공 사이: 제곱 평균 거리' : '가로는 두 입자 사이의 거리(0에서 0.9 nm), 공 사이는 제곱 평균 거리', 'right');
    },
    rowsQ(g, m, G, s) { V.rows(g, m, G, s, {K: m.ui.done ? [0, 1, 2] : [0]}); },
    /* 마음대로: 지도에 잰 점, 오른쪽에 거리 분포 */
    free(g, m, G, s) {
      const {small, fs, ui, mem} = m, k = kOf(s), q = pOf(s), id = k + '' + q, px = small ? 13 : fs; if (mem.k !== id) { mem.k = id; mem.t0 = m.t; }
      const t = still ? 6 : (m.t - mem.t0) % 12, n = max(1, round(420 * clamp(t / 5, 0, 1) ** 1.3)), ft = small ? 18 : 28, S = min(G.H - ft - (small ? 20 : 34), G.W * (small ? .47 : .5)), mx = G.x0 + (small ? 20 : 30), my = G.top + (small ? 2 : 6), p = M.sample(k, q[0], q[1], 420), same = k > 0;
      const Q = map(g, m, probImg(k, q[0], q[1]), mx, my, S, {axis: 1, same, a: .45}); dots(g, Q, p, n, small ? 1.6 : 2.5, 'rgba(35,48,59,.7)');
      const rx = mx + S + (small ? 16 : 46), rw = G.x1 - rx, bh = small ? 40 : 84, H = S - bh - (small ? 34 : 64), yb = my + H, X = r => rx + (rw - (small ? 4 : 10)) * r / .95, D = M.dist(k, q[0], q[1]);
      pen.line(g, [[rx, yb], [X(.95), yb]], '#8b97a2', 1.5);
      const P = curve(k, q).map(([r, v]) => [X(r), yb - H * .94 * v / 4.3]); g.globalAlpha = .24; pen.area(g, [[X(0), yb], ...P, [X(.95), yb]], KC[k]); g.globalAlpha = 1; pen.line(g, P, KC[k], small ? 2.2 : 3.4);
      if (!ui.hide) { pen.line(g, [[X(D), yb], [X(D), my + (small ? 20 : 34)]], DARK, small ? 1.8 : 2.6, [5, 4]); pen.chip(g, `${num(D, 2)} nm`, min(X(D), G.x1 - (small ? 34 : 50)), my + (small ? 10 : 18), px, {c: DARK, W: m.w}); }
      pen.text(g, '사이 거리의 분포', rx + rw / 2, yb + (small ? 12 : 22), small ? 13 : 16, {halo: 0, c: C.soft});
      const by = my + S - bh, B = box(g, m, rx, by, rw, bh), r = small ? 9 : 17, e = p[clamp(floor(t / .8) * 5 + 3, 0, 419)];
      [0, 1].forEach(j => ballAt(g, B(mix(.06, .94, e[j])), by + bh - r - (small ? 2 : 4), r, same ? GREY : j ? P2 : P1, same ? '' : j + 1));
      note(g, m, G, `${n}번 잰 자리`);
    },
  };
  const CUR = {};
  const curve = (k, q) => CUR[k + '' + q] || (CUR[k + '' + q] = Array.from({length: 73}, (_, i) => [i / 80, M.sep(k, q[0], q[1], i / 80, 60)]));
  const draw1 = (g, w, h, m) => { back(g, w, h); V[m.ui.v || 'free'](g, m, geo(m), m.s); };

  const D1 = s => M.dist(kOf(s), ...pOf(s)), S1 = s => M.same(kOf(s)), X1 = s => abs(M.xab(...pOf(s)));
  const two = {
    k: '두 입자', nick: '바꿔도 같은 두 입자', s: {kind: 0, pair: 0}, b: {kind: 0, pair: 0}, act: 'kind', cols: '1.35fr 1fr 1.25fr',
    n: {
      kind: {i: 1, at: [0, 0], n: '입자의 종류', opts: ['구별', '더함', '뺌'], c: CLOUD},
      pair: {i: 1, at: [0, 1], n: '두 상태', opts: ['1과 2', '1과 3', '2와 3'], c: P1},
      X: {at: [1, 1], n: '잇는 위치 |⟨x⟩|', u: 'nm', d: 2, c: P1, f: X1, e: () => 'ψ<sub>a</sub> × x × ψ<sub>b</sub> 의 합'},
      S: {at: [2, 0], n: '같은 자리 확률', u: '배', d: 0, c: HERE, f: S1, e: s => ['기준', 'A와 B가 더해져요', 'A와 B가 지워져요'][kOf(s)]},
      D: {at: [2, 1], n: '제곱 평균 거리', u: 'nm', d: 2, c: GREY, f: D1, e: s => `√(${num(M.dist2(0, ...pOf(s)), 3)}${kOf(s) ? ` ${kOf(s) === 1 ? '−' : '+'} 2 × ${tint(P1, num(X1(s), 2))}²` : ''})`},
    },
    l: [['kind', 'S'], ['kind', 'D'], ['pair', 'X'], ['X', 'D']],
    steps: [
      {
        k: '예상', h: '두 전자가 같은 자리에서<br>함께 찾아질 때가 있을까요?', p: '스핀이 나란한 두 전자를 한 상자에 넣고 자리를 재요. 하나는 상태 1, 하나는 상태 2예요. 전기로 미는 힘은 없다고 쳐요.',
        s: {kind: 2, pair: 0}, b: {kind: 0, pair: 0}, act: 'kind', show: [], fix: 1, ui: {v: 'ask'}, ask: ['가끔 있다', '자주 있다', '결코 없다'],
        a: {h: '같은 자리에서는<br>한 번도 찾아지지 않아요', show: [], ui: {v: 'free', hide: 1}, p: ['따로 잰 것을 그냥 겹치면 그래요. 그런데 점선 위는 텅 비어 있어요.', '구름은 겹치지만 점선 위는 텅 비어 있어요. 거꾸로 자주 만나는 입자도 있어요.', '맞아요. 지도의 점선이 같은 자리인데 그 위는 텅 비어 있어요. 미는 힘이 없는데도 그래요.']},
        go: '지도 읽기',
      },
      {
        k: '지도', h: '지도의 점 하나가<br>두 입자의 자리예요', p: '가로는 1의 자리, 세로는 2의 자리예요. 두 공이 한곳에서 만나면 점은 비스듬한 점선 위에 와요.',
        s: {kind: 0, pair: 0}, b: {kind: 0, pair: 0}, act: 'kind', show: [], lit: [], fix: 1, ui: {v: 'point'},
      },
      {
        k: '바꾸기', h: '똑같은 둘이라면<br>바꿔도 확률이 같아야 해요', p: '1과 2를 바꾸면 지도가 점선 둘레로 뒤집혀요. 전자처럼 똑같은 둘에는 그대로인 더한 모양이나 색(부호)만 바뀌는 뺀 모양만 남아요. 부호는 제곱하면 사라져요.',
        s: {kind: 0, pair: 0}, b: {kind: 0, pair: 0}, act: 'kind', show: ['kind'], lit: ['kind'], fix: 1, ui: {v: 'flip'},
      },
      {
        k: '대각선', h: '같은 자리에서는<br>더하면 커지고 빼면 0이에요', p: '같은 자리에서는 A와 B가 똑같아요. 그래서 더한 모양은 확률이 2배가 되고, 뺀 모양은 언제나 0이에요.',
        s: {kind: 2, pair: 0}, b: {kind: 0, pair: 0}, act: 'kind', show: ['kind', 'S'], lit: ['S'], fix: 1, ui: {v: 'diag'},
      },
      {
        k: '재기', h: '힘이 없는데도<br>모이거나 떨어져 보여요', p: '더한 모양은 점선 곁에 모이고 뺀 모양은 비켜 가요. 진짜로 밀거나 당기는 힘은 없어요. 바꿔도 같아야 한다는 조건이 지도의 모양을 정했을 뿐이에요. 흔히 <b>교환 힘</b>이라 부르지만 힘은 아니에요.',
        s: {kind: 2, pair: 0}, b: {kind: 0, pair: 0}, act: 'kind', show: ['kind', 'S'], lit: ['kind', 'S'], fix: 1, ui: {v: 'meas'},
      },
      {
        k: '거리', h: '더하면 0.20 nm,<br>빼면 0.41 nm 떨어져 있어요', p: '거리를 제곱해 평균하고 근호를 씌운 값이에요. 구별되는 둘은 0.32 nm예요. 달라지는 몫은 두 상태를 잇는 ⟨x⟩₁₂ 하나가 정해요.',
        s: {kind: 2, pair: 0}, b: {kind: 0, pair: 0}, act: 'kind', show: ['kind', 'pair', 'X', 'S', 'D'], lit: ['X', 'D'], fix: 1, ui: {v: 'rows'},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${KN[kOf(s)]}, 상태 ${['1과 2', '1과 3', '2와 3'][clamp(round(s.pair), 0, 2)]}<br>사이는 ${num(D1(s), 2)} nm예요`, p: '종류와 상태를 바꿔 보세요. <b>ψ<sub>±</sub> = [ψ<sub>a</sub>(x₁)ψ<sub>b</sub>(x₂) ± ψ<sub>b</sub>(x₁)ψ<sub>a</sub>(x₂)]/√2</b> 이고, 제곱 평균은 구별되는 둘에서 <b>2⟨x⟩<sub>ab</sub>²</b> 만큼 줄거나 늘어요.',
        s: {kind: 2, pair: 0}, b: {kind: 0, pair: 0}, act: 'kind', ui: {v: 'free'},
      },
      {
        k: '문제', tasks: [
          {
            h: '뺀 모양의 ⟨(x₁ − x₂)²⟩은<br>얼마일까요?', p: '상태 1과 2예요. 구별되는 둘은 0.103 nm²이고, ⟨x⟩₁₂ = −0.180 nm예요.',
            s: {kind: 0, pair: 0}, b: {kind: 0, pair: 0}, act: 'kind', show: [], keep: 1, fix: 1, ui: {v: 'rowsQ'}, after: {done: 1}, then: m => { m.t = 0; }, ask: ['0.038 nm²', '0.136 nm²', '0.168 nm²'], ok: 2,
            yes: '맞았어요. 0.168 nm²예요', yp: '0.103 + 2 × 0.180² = 0.168 nm²예요. 근호를 씌우면 0.41 nm예요.',
            why: ['그만큼 뺀 값이에요. 가까이 모이는 것은 어느 모양인가요?', '⟨x⟩₁₂²을 한 번만 더했어요. A와 B가 섞이는 항은 둘이에요.', ''],
          },
          {
            h: '상태 1과 3을 쓰면<br>제곱 평균 거리는 어떻게 될까요?', p: '상태 1과 3은 둘 다 상자 가운데에서 접으면 좌우가 포개지는 모양이에요.',
            s: {kind: 0, pair: 1}, b: {kind: 0, pair: 1}, act: 'kind', show: [], keep: 1, fix: 1, ui: {v: 'ask'}, after: {v: 'rows'}, then: m => { m.t = 0; }, ask: ['더한 쪽이 짧다', '뺀 쪽이 짧다', '셋이 모두 같다'], ok: 2,
            yes: '맞았어요. 모두 0.33 nm예요', yp: '좌우가 같은 두 모양을 이으면 ⟨x⟩₁₃ = 0이라 늘거나 줄 몫이 없어요. 그래도 뺀 모양은 같은 자리에서 여전히 0이고, 분포의 생김새도 달라요.',
            why: ['1과 2에서는 그랬어요. 이번에는 ⟨x⟩₁₃을 먼저 셈해 보세요.', '뺀 모양이 짧아지는 일은 없어요. ⟨x⟩₁₃을 셈해 보세요.', ''],
          },
          {
            h: '제곱 평균 거리가 0.47 nm인<br>짝을 만들어 보세요', p: '종류와 두 상태를 골라요. 이웃한 상태일수록 ⟨x⟩<sub>ab</sub>가 커요.',
            s: {kind: 0, pair: 0}, b: {kind: 0, pair: 0}, act: 'kind', show: [], lit: ['kind', 'pair'], ui: {v: 'free', hide: 1}, after: {hide: 0}, btn: '확인하기', ok: m => kOf(m.s) === 2 && round(m.s.pair) === 2,
            yes: '맞았어요. 상태\u00a02와\u00a03을<br>뺀 모양이에요', yp: '√(0.148 + 2 × 0.195²) = 0.47 nm예요.',
            no: ({s}) => (kOf(s) === 2 ? `이 짝은 ${num(D1(s), 2)} nm예요. 두 상태를 바꿔 보세요.` : `이 짝은 ${num(D1(s), 2)} nm예요. 더 멀리 떨어지는 모양은 어느 것인가요?`),
          },
        ],
      },
    ],
    enter(m) { m.mem.k = null; },
    draw: draw1,
  };

  /* ══ 채우기 ══ */
  const fOf = s => clamp(round(s.fill), 0, 2), nOf = s => clamp(round(s.N), 1, 6);
  const FN = ['전자', '나란한 전자', '보스 입자'], FC = [P1, CLOUD, P2], FT = [P1, CLOUD, P2T];
  /* 입자: 화살표는 스핀의 방향(보스 입자에는 없다) */
  const part = (g, x, y, r, f, i, c) => {
    pen.ball(g, x, y, r, c || FC[f]);
    if (f < 2) { const d = f === 1 || i % 2 === 0 ? -1 : 1; pen.line(g, [[x, y - d * r * .6], [x, y + d * r * .5]], '#fff', r * .26); pen.area(g, [[x, y + d * r * .8], [x - r * .42, y + d * r * .15], [x + r * .42, y + d * r * .15]], '#fff'); }
  };
  /* 계단: 높이는 에너지 n² 에 비례. drop(i) 는 0(위에서 기다림) ~ 1(제 칸에 앉음) */
  const ladder = (g, m, r, f, N, drop, o = {}) => {
    const {small} = m, nx = o.nx || (M.top(f, N) > 3 ? 6 : 4), ww = small ? 6 : 12, lw = small ? 20 : 46, x0 = r.x + lw, x1 = r.x + r.w, hq = small ? 24 : 46, yb = r.y + r.h - (small ? 4 : 6), H = yb - r.y - hq - (small ? 4 : 8), Y = n => yb - H * n * n / (nx * nx), R = min(small ? 6.5 : min(13, H * .034 + 3), nx === 6 ? H / 12 * .48 : 99), cx = (x0 + x1) / 2, sl = (x1 - x0 - ww * 2);
    pen.box(g, x0, r.y, x1 - x0, yb - r.y, 3, '#fff'); pen.line(g, [[x0, yb], [x1, yb]], WALL, small ? 3 : 5); for (const q of [x0, x1 - ww]) pen.box(g, q, r.y, ww, yb - r.y, 2, WALL);
    for (let n = 1; n <= nx; n++) { pen.line(g, [[x0 + ww + 3, Y(n)], [x1 - ww - 3, Y(n)]], '#aab5c2', small ? 1.6 : 2.4); if (!(small && nx === 6 && n === 1)) pen.text(g, small ? `${n}` : `n = ${n}`, x0 - (small ? 5 : 8), Y(n) - (nx === 6 && n === 1 ? -2 : 0), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
    for (let i = 0; i < N; i++) {
      const u = drop(i); if (u < 0) continue;
      const n = M.slot(f, i), xq = cx + (i - (N - 1) / 2) * min(R * 2.7, sl / N), xs = f === 0 ? cx + (i % 2 ? 1 : -1) * R * 1.5 : f === 1 ? cx : cx + (i - (N - 1) / 2) * min(R * 2.5, (sl - R * 2) / max(1, N - 1)), yq = r.y + hq * .52, k = u * u;
      part(g, mix(xq, xs, ease(u * 1.4)), mix(yq, Y(n), k), R, f, i, o.c);
    }
    return {Y, x0, x1, cx, R, yb};
  };
  /* 에너지 블록을 쌓은 기둥. cnt 개까지, 높이는 n² 에 비례 */
  const stack = (g, m, x, yb, w, H, f, cnt, tot) => {
    let y = yb; const {small} = m;
    for (let i = 0; i < cnt; i++) { const n = M.slot(f, i), h = H * n * n / tot; pen.box(g, x, y - h + 1, w, max(1, h - 1.5), 2, FC[f]); if (h > (small ? 14 : 20)) pen.text(g, `${n * n}`, x + w / 2, y - h / 2, small ? 13 : 17, {halo: 0, c: '#fff', w: 600}); y -= h; }
    return y;
  };
  const fall = (t, i, t0 = .5, dt = .7) => clamp((t - t0 - i * dt) / .6, 0, 1);
  const SUMS = (f, c) => Array.from({length: c}, (_, i) => M.slot(f, i) ** 2).join(' + ');

  const Z = {
    /* 답을 고르기 전: 하나씩 들어와 위에서 기다린다 */
    wait(g, m, G, s) {
      const {small, fs, ui} = m, N = nOf(s), t = still ? 9 : m.t % 8, r = {x: G.x0, y: G.top, w: G.W, h: G.H - (small ? 20 : 32)};
      const L = ladder(g, m, r, 0, N, i => (t > .2 + i * .6 ? 0 : -1), {nx: 4, c: ui.neu ? GREY : 0});
      pen.text(g, '아래로 내려가면 어느 칸에 앉을까요?', L.cx, L.Y(3) + (L.Y(2) - L.Y(3)) / 2, small ? 13 : fs, {halo: 0, c: C.soft, w: 600});
      note(g, m, G, '칸의 높이가 에너지예요');
    },
    /* 같은 칸 둘을 빼면 남는 것이 없다 */
    same(g, m, G) {
      /* 빼는 도중의 그림은 처음 멈춰 있는 동안 한 프레임에 하나씩 만들어 둔다 */
      const z = m.mem.pre = (m.mem.pre || 0) + 1; if (z < 50) subImg(1, z % 2 + 1, (z >> 1) / 24);
      const {small, fs} = m, t = still ? 6 : m.t % 9, q = key(t, [[0, 0], [1.4, 0], [4, 1], [8.3, 1], [9, 0]]), lw = small ? 62 : 120, hd = small ? 18 : 32, ft = small ? 20 : 30, gp = small ? 8 : 18, S = min((G.H - hd - ft - gp) / 2, (G.W - lw - (small ? 60 : 150)) / 3), sp = (G.W - lw - S * 3 - 4) / 2, px = small ? 13 : fs, xs = [0, 1, 2].map(i => G.x0 + lw + i * (S + sp));
      ['A', 'B (1과 2를 바꿈)', q > .99 ? '뺀 모양' : '빼는 중'].forEach((n, i) => pen.text(g, small && i === 1 ? 'B' : n, xs[i] + S / 2, G.top + hd / 2 - 1, px, {halo: 0, c: i === 2 && q > .99 ? CLOUD : i === 2 ? '#98a3af' : C.soft, w: 600}));
      [[1, 2, '다른 칸', 'n = 1, 2'], [1, 1, '같은 칸', 'n = 1, 1']].forEach(([a, b, n1, n2], j) => {
        const y = G.top + hd + j * (S + gp);
        pen.text(g, n1, G.x0, y + S / 2 - (small ? 9 : 14), px, {al: 'left', halo: 0, c: j ? HERE : C.ink, w: 600}); pen.text(g, n2, G.x0, y + S / 2 + (small ? 10 : 14), small ? 13 : 16, {al: 'left', halo: 0, c: C.soft});
        map(g, m, subImg(a, b, 0), xs[0], y, S, {diag: 0}); map(g, m, subImg(b, a, 0), xs[1], y, S, {diag: 0, a: mix(1, .45, q)}); map(g, m, subImg(a, b, q), xs[2], y, S, {diag: j ? 0 : 1});
        pen.text(g, '−', xs[0] + S + sp / 2, y + S / 2, small ? 20 : 34, {halo: 0, c: C.ink, w: 600}); pen.text(g, '=', xs[1] + S + sp / 2, y + S / 2, small ? 20 : 34, {halo: 0, c: C.ink, w: 600});
        if (j && q > .99) pen.text(g, small ? '어디나 0' : '어디서나 0', xs[2] + S / 2, y + S / 2, px, {halo: 0, c: HERE, w: 600});
      });
      note(g, m, G, small ? '자주색은 +, 초록색은 −' : '파동 함수의 값: 자주색은 +, 초록색은 −');
    },
    /* 전자를 하나씩 */
    fill(g, m, G, s, o = {}) {
      const {small, fs, ui, mem} = m, f = fOf(s), N = nOf(s), id = f + '' + N; if (mem.z !== id) { mem.z = id; mem.t1 = m.t; }
      const t = still ? 99 : (m.t - mem.t1) % (N * .7 + 5.5), px = small ? 13 : fs, hide = ui.hide, bare = hide || ui.neu, sw = bare ? 0 : small ? 104 : 210, r = {x: G.x0, y: G.top, w: G.W - sw, h: G.H - (small ? 20 : 34)};
      const u = i => fall(t, i, .4), c = Array.from({length: N}, (_, i) => u(i)).filter(v => v >= 1).length;
      const L = ladder(g, m, r, f, N, hide ? i => (still || m.t - mem.t1 > .1 + i * .5 ? 0 : -1) : u, {c: ui.neu ? GREY : 0}), tot = M.units(f, N);
      if (!bare) {
        const sx = L.x1 + (small ? 22 : 62), bw = small ? 46 : 84, H = (L.yb - G.top) - (small ? 24 : 46), y = stack(g, m, sx, L.yb, bw, H, f, c, tot), end = c === N;
        pen.line(g, [[sx - 6, L.yb], [sx + bw + 6, L.yb]], WALL, small ? 2.4 : 4);
        if (c) pen.text(g, end ? `${tot}E₁` : `${M.units(f, c)}E₁`, sx + bw / 2, y - (small ? 11 : 20), small ? 16 : 26, {halo: 0, c: end ? FT[f] : '#98a3af', w: 600});
        if (!small || N < 6 || f !== 1) pen.text(g, end ? '에너지의 합' : '지금까지', sx + bw / 2, G.yb - (small ? 4 : 2), small ? 13 : 16, {halo: 0, c: C.soft});
      }
      note(g, m, G, ui.neu ? '회색 공은 중성자예요' : f === 2 ? (small ? '질량은 전자와 같다고 쳐요' : '보스 입자의 질량은 전자와 같다고 쳐요') : small ? '화살표는 스핀의 방향' : '화살표는 스핀의 방향, 칸의 높이는 에너지', 'left');
    },
    /* 전자와 보스 입자를 나란히 */
    boson(g, m, G) {
      const {small, fs} = m, t = still ? 99 : m.t % 9, px = small ? 13 : fs, hd = small ? 18 : 32, ft = small ? 22 : 38, w = (G.W - (small ? 10 : 40)) / 2;
      [0, 2].forEach((f, i) => {
        const x = G.x0 + i * (w + (small ? 10 : 40)), u = k => fall(t, k, .4), c = [0, 1, 2, 3, 4].filter(k => u(k) >= 1).length, L = ladder(g, m, {x, y: G.top + hd, w, h: G.H - hd - ft}, f, 5, u, {nx: 4});
        pen.text(g, f ? '보스 입자 다섯' : '전자 다섯', L.cx, G.top + hd / 2 - 1, px, {halo: 0, c: FT[f], w: 600});
        pen.text(g, c === 5 ? `${small ? '' : '합 '}${M.units(f, 5)}E₁` : c ? `지금까지 ${M.units(f, c)}E₁` : '', L.cx, L.yb + (small ? 14 : 24), small ? 15 : 24, {halo: 0, c: c === 5 ? FT[f] : '#98a3af', w: 600});
      });
    },
    /* 수가 늘 때 */
    grow(g, m, G) {
      const {small, fs} = m, t = still ? 8 : m.t % 9, e = 1 + 5 * clamp((t - .4) / 4.6, 0, 1), px = small ? 13 : fs, x0 = G.x0 + (small ? 30 : 56), x1 = G.x1 - (small ? 102 : 190), yb = G.yb - (small ? 32 : 54), top = G.top + (small ? 8 : 14), X = n => x0 + (x1 - x0) * (n - .6) / 5.4, Y = v => yb - (yb - top) * v / 95;
      for (const v of [0, 30, 60, 90]) { pen.line(g, [[x0, Y(v)], [x1, Y(v)]], v ? '#e1e5ee' : '#8b97a2', v ? 1.2 : 1.8); pen.text(g, `${v}`, x0 - 7, Y(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
      for (let n = 1; n <= 6; n++) pen.text(g, `${n}`, X(n), yb + (small ? 12 : 18), small ? 13 : 16, {halo: 0, c: C.soft});
      pen.text(g, small ? '에너지의 합(E₁의 배수), 가로는 입자의 수' : '가로는 입자의 수, 세로는 에너지의 합(E₁의 배수). 질량은 모두 전자와 같다고 쳐요.', G.x1, G.yb - (small ? 2 : 2), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft});
      [1, 0, 2].forEach(f => {
        const P = []; for (let n = 1; n <= floor(e + 1e-6); n++) P.push([X(n), Y(M.units(f, n))]);
        const a = floor(e + 1e-6), q = e - a; if (q > .01) P.push([X(e), Y(mix(M.units(f, a), M.units(f, a + 1), q))]);
        pen.line(g, P, FC[f], small ? 2.4 : 4); P.forEach((p, i) => { if (i < a) pen.dot(g, p[0], p[1], small ? 3.6 : 6, FC[f]); });
        if (e > 5.99) pen.text(g, `${FN[f]} ${M.units(f, 6)}`, X(6) + (small ? 8 : 14), Y(M.units(f, 6)), px, {al: 'left', halo: 0, c: FT[f], w: 600});
      });
    },
    /* 전기력까지 넣어야 두 짝의 에너지가 갈라진다. 오른쪽 높이는 차례만 맞춘 그림 */
    spin(g, m, G) {
      const {small, fs} = m, t = still ? 8 : m.t % 10, on = key(t, [[0, 0], [1.8, 0], [3.6, 1], [9.5, 1], [10, 0]]), px = small ? 13 : fs, lw = G.W * (small ? .44 : .46), rh = (G.H - (small ? 20 : 34)) / 2, k0 = floor((still ? 2 : m.t) / .9);
      [[1, '스핀 반대로 짝: 더한 모양', P2T], [2, '스핀 나란히: 뺀 모양', CLOUD]].forEach(([k, n, c], i) => {
        const y = G.top + rh * i, hd = small ? 20 : 34, bh = rh - hd - (small ? 8 : 22), X = box(g, m, G.x0, y + hd, lw, bh), e = M.sample(k, 1, 2, 420)[(k0 * 7 + 2) % 420], r = small ? 9 : 17, by = y + hd + bh - r - (small ? 2 : 4);
        pen.text(g, small ? n.split(':')[0] : n, G.x0 + 2, y + hd / 2, px, {al: 'left', halo: 0, c, w: 600});
        [0, 1].forEach(j => part(g, X(mix(.07, .93, e[j])), by, r, 0, k === 2 ? 0 : j, c));
      });
      const x0 = G.x0 + lw + (small ? 16 : 60), x1 = G.x1, H = G.H - (small ? 24 : 40), base = G.top + H * .9, up = [H * .62, H * .36], mid = (x0 + x1) / 2, lx = x0 + (small ? 0 : 10), rx = x1 - (small ? 4 : 10);
      pen.line(g, [[lx, base], [rx, base]], '#aab5c2', small ? 1.6 : 2.2, [6, 5]);
      pen.text(g, small ? '전기력을 뺀 셈' : '전기력을 뺀 셈: 둘이 똑같다', mid, base + (small ? 11 : 19), small ? 13 : 16, {halo: 0, c: C.soft});
      const ys = up.map(u => base - u * on - (small ? 3 : 4)), w = (rx - lx);
      [[lx, ys[0], P2, P2T, M.HE[1]], [lx, ys[1], CLOUD, CLOUD, M.HE[0]]].forEach(([x, y, c, ct, E], i) => {
        const a = x + w * (i ? .52 : 0), b = a + w * .48; pen.line(g, [[a, y], [b, y]], c, small ? 4 : 7);
        if (on > .5) pen.arrow(g, (a + b) / 2, base - 4, (a + b) / 2, y + (small ? 6 : 10), 'rgba(35,48,59,.3)', small ? 2.4 : 4);
        if (on > .99) { pen.text(g, `${num(E, 2)} eV`, (a + b) / 2, y - (small ? 12 : 22), small ? 14 : 22, {halo: 0, c: ct, w: 600}); }
      });
      note(g, m, G, on > .5 ? (small ? '헬륨에서 잰 값. 높이는 차례만 맞췄어요' : '숫자는 헬륨의 바닥 상태에서 잰 높이. 그림의 높이는 차례만 맞췄어요.') : small ? '전기력이 없을 때' : '전기력이 없다면 두 짝의 에너지는 같아요.');
    },
  };
  const draw2 = (g, w, h, m) => { back(g, w, h); Z[m.ui.v || 'fill'](g, m, geo(m), m.s); };
  const U = s => M.units(fOf(s), nOf(s)), EN = s => M.energy(fOf(s), nOf(s));
  const many = {
    k: '채우기', nick: '여럿을 채우기', s: {N: 5, fill: 0}, b: {N: 2, fill: 0}, act: 'N', cols: '1.35fr .9fr 1.1fr 1fr',
    n: {
      N: {i: 1, at: [0, 0], n: '입자의 수', u: '개', min: 1, max: 6, step: 1, c: C.green},
      fill: {i: 1, at: [0, 1], n: '종류와 스핀', opts: ['전자', '나란히', '보스'], c: CLOUD},
      top: {at: [1, .5], n: '맨 위 칸', u: '번째', d: 0, c: P1, f: s => M.top(fOf(s), nOf(s)), e: s => ['한 칸에 둘씩', '한 칸에 하나씩', '모두 바닥 칸'][fOf(s)]},
      E: {at: [2, .5], n: '바닥 에너지', u: 'eV', d: 2, c: HERE, f: EN, e: s => `${U(s)} × ${tint(P1, '0.376 eV')}`},
      avg: {at: [3, .5], n: '하나에 평균', u: 'eV', d: 2, c: GREY, f: s => EN(s) / nOf(s), e: s => `${tint(HERE, num(EN(s), 2) + ' eV')} ÷ ${tint(C.green, nOf(s) + '개')}`},
    },
    l: [['N', 'top'], ['fill', 'top'], ['top', 'E'], ['E', 'avg']],
    steps: [
      {
        k: '예상', h: '전자 다섯 개를<br>가장 낮은 에너지로 가라앉히면?', p: '폭 1 nm 상자예요. 전자끼리 전기로 미는 힘은 없다고 쳐요. 화살표는 스핀의 방향이에요.',
        s: {N: 5, fill: 0}, b: {N: 2, fill: 0}, act: 'N', show: [], fix: 1, ui: {v: 'wait'}, ask: ['모두 바닥 칸에', '한 칸에 둘씩', '한 칸에 하나씩'],
        a: {h: '한 칸에 둘씩만<br>앉을 수 있어요', show: [], ui: {v: 'fill'}, p: ['바닥 칸에는 스핀이 반대인 둘까지만 앉아요. 나머지는 위 칸으로 가요.', '맞아요. 스핀이 반대인 둘이 한 칸을 채우면 다음 전자는 위 칸에 앉아요.', '스핀이 모두 나란하면 그래요. 스핀이 반대면 둘까지 한 칸에 앉아요.']},
        go: '왜 둘일까요?',
      },
      {
        k: '같은 칸', h: '같은 칸에 같은 스핀 둘은<br>빼면 남는 것이 없어요', p: '스핀이 나란한 두 전자의 자리는 뺀 모양이에요. 둘 다 바닥 칸이면 A와 B가 똑같아 어디서나 0이에요. 그런 상태가 아예 없다는 뜻이고, 이것을 <b>파울리 배타 원리</b>라고 해요.',
        s: {N: 2, fill: 0}, b: {N: 2, fill: 0}, act: 'N', show: [], lit: [], fix: 1, ui: {v: 'same'},
      },
      {
        k: '하나씩', h: '전자 다섯의 에너지는<br>바닥 칸의 19배예요', p: 'n번째 칸의 높이는 바닥 칸 E₁ = 0.376 eV의 n²배예요. 둘씩 앉히면 1 + 1 + 4 + 4 + 9 = 19예요.',
        s: {N: 5, fill: 0}, b: {N: 2, fill: 0}, act: 'N', show: ['N', 'top', 'E'], lit: ['top', 'E'], fix: 1, ui: {v: 'fill'},
      },
      {
        k: '보스', h: '보스 입자는<br>모두 바닥 칸에 앉아요', p: '보스 입자는 더한 모양이라 같은 칸에 몇이든 들어가요. 질량이 전자와 같다고 치면 다섯의 합은 5E₁이에요. 전자는 같은 수로 19E₁이 들어요.',
        s: {N: 5, fill: 2}, b: {N: 5, fill: 0}, act: 'fill', show: ['N', 'fill', 'top', 'E'], lit: ['fill', 'E'], fix: 1, ui: {v: 'boson'},
      },
      {
        k: '늘리기', h: '전자는 늘어날수록<br>하나하나가 비싸져요', p: '여섯이면 보스 입자는 6E₁, 전자는 28E₁, 스핀이 나란한 전자는 91E₁이에요. 전자가 많으면 합은 N³에 비례해 커져요.',
        s: {N: 6, fill: 0}, b: {N: 2, fill: 0}, act: 'N', show: ['N', 'fill', 'top', 'E', 'avg'], lit: ['N', 'E', 'avg'], fix: 1, ui: {v: 'grow'},
      },
      {
        k: '스핀', h: '전기력까지 있어야<br>스핀에 따라 에너지가 갈라져요', p: '1번과 2번 칸에 하나씩이면 전기력이 없을 때 두 짝의 에너지는 같아요. 전자끼리 미는 전기력을 넣으면 서로 먼 뺀 모양이 덜 올라가요. 헬륨의 두 종류가 이렇게 갈리고, 철 같은 자석의 뿌리도 여기 있어요.',
        s: {N: 2, fill: 1}, b: {N: 2, fill: 1}, act: 'fill', show: [], lit: [], fix: 1, ui: {v: 'spin'},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${['전자', '스핀이 나란한 전자', '보스 입자'][fOf(s)]} ${nOf(s)}개의<br>바닥 에너지는 ${U(s)}E₁이에요`, p: '수와 종류를 바꿔 보세요. 나란히는 스핀이 모두 나란한 전자예요. 서로 미는 힘이 없다고 친 셈이에요. <b>E = Σ n²E₁, E₁ = h²/(8mL²)</b>',
        s: {N: 4, fill: 1}, b: {N: 2, fill: 0}, act: 'N', ui: {v: 'fill'},
      },
      {
        k: '문제', tasks: [
          {
            h: '전자 여섯 개의 바닥 에너지는<br>E₁의 몇 배일까요?', p: '전자끼리 미는 힘은 없다고 치고, 스핀은 어느 쪽이든 될 수 있어요.',
            s: {N: 6, fill: 0}, b: {N: 6, fill: 0}, act: 'N', show: [], keep: 1, fix: 1, ui: {v: 'wait'}, after: {v: 'fill'}, then: m => { m.t = 0; m.mem.z = null; }, ask: ['6배', '28배', '91배'], ok: 1,
            yes: '맞았어요. 28배예요', yp: '세 칸에 둘씩이에요. 2 × (1 + 4 + 9) = 28이라 28 × 0.376 = 10.5 eV예요.',
            why: ['모두 바닥 칸에 앉힌 값이에요. 전자가 그럴 수 있나요?', '', '한 칸에 하나씩 앉힌 값이에요. 스핀이 반대면 한 칸에 몇까지 앉나요?'],
          },
          {
            h: '전하가 없는 중성자 셋은<br>어떻게 앉을까요?', p: '중성자도 전자처럼 스핀이 1/2인 페르미 입자예요. 전기로 서로 밀지는 않아요. 핵력은 없다고 쳐요.',
            s: {N: 3, fill: 0}, b: {N: 3, fill: 0}, act: 'N', show: [], keep: 1, fix: 1, ui: {v: 'wait', neu: 1}, after: {v: 'fill'}, then: m => { m.t = 0; m.mem.z = null; }, ask: ['셋 다 바닥 칸', '둘과 하나로', '한 칸에 하나씩'], ok: 1,
            yes: '맞았어요. 둘과 하나로 나뉘어요', yp: '위 칸으로 가는 것은 전기력에 밀려서가 아니에요. 똑같은 페르미 입자는 자리를 바꾸면 부호가 바뀌어야 하고, 그래서 같은 상태가 없을 뿐이에요.',
            why: ['전기력이 없으면 모두 내려갈 것 같지만, 배타 원리는 전기력 때문이 아니에요.', '', '스핀이 반대인 둘은 다른 상태예요. 한 칸에 몇까지 앉을 수 있나요?'],
          },
          {
            h: '바닥 에너지가 꼭 14E₁이<br>되게 채워 보세요', p: '수와 종류를 골라요. 나란히는 스핀이 모두 나란한 전자예요. 14를 제곱수의 합으로 나누어 보세요.',
            s: {N: 2, fill: 0}, b: {N: 2, fill: 0}, act: 'N', show: [], lit: ['N', 'fill'], ui: {v: 'fill', hide: 1}, after: {hide: 0}, then: m => { m.mem.z = null; }, btn: '확인하기', ok: m => U(m.s) === 14,
            yes: '맞았어요.<br>스핀이 나란한 셋이에요', yp: '한 칸에 하나씩 1 + 4 + 9 = 14예요. 14 × 0.376 = 5.26 eV예요.',
            no: ({s}) => `지금은 ${SUMS(fOf(s), nOf(s))} = ${U(s)}이에요. ${fOf(s) === 1 ? '수를 바꿔 보세요.' : '한 칸에 앉는 수를 바꿔 보세요.'}`,
          },
        ],
      },
    ],
    enter(m) { m.mem.z = null; },
    draw: draw2,
  };

  Flow.add('X55-04', {parts: [two, many]});
})();
