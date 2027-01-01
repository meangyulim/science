/* X55-02 두 상태의 섞임: 폭 0.4 nm, 깊이 2 eV 인 네모 우물 두 개(1차원)에 든 전자 하나.
   확률은 늘 채운 넓이, 더한 모양(낮은 쪽)은 파랑, 뺀 모양(높은 쪽)은 주황, 오가는 전자는 자주. 계산은 X55-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X55_02;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, log} = Math, TAU = PI * 2;
  const LOW = C.blue, UP = C.orange, UPT = C.orangeT, CLOUD = C.plum, LINK = '#8a6412', DIST = C.green, DIFF = C.red, INK = '#1d2a36', AIM = '#b07a00';
  const ease = u => (u = clamp(u, 0, 1), u * u * (3 - 2 * u));
  const key = (t, K) => { for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mix(K[i - 1][1], K[i][1], ease((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };
  const loop = (m, T, rest) => (still ? rest : m.t % T);
  const sg = (v, d = 2) => num(v, d).replace('-', '−');
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 8 : 14), x1 = w - (small ? 8 : 28), top = A.y0 + (small ? 4 : 18), yb = h - (small ? 8 : 20);
    return {x0, x1, top, yb, W: x1 - x0, H: yb - top};
  };
  const back = (g, w, h) => pen.fade(g, 0, 0, w, h, '#f3f3fa', '#fdfcfe');
  const px = m => (m.small ? 13 : m.fs);
  const note = (g, m, G, t, al = 'right') => pen.text(g, t, al === 'right' ? G.x1 : G.x0, G.yb + (m.small ? 0 : 4), m.small ? 13 : 14, {al, c: C.soft});
  const split = (m, G, k) => { const gap = m.small ? 10 : 34, a = (G.W - gap) * k; return [{x: G.x0, y: G.top, w: a, h: G.H}, {x: G.x0 + a + gap, y: G.top, w: G.W - gap - a, h: G.H}]; };

  /* 두 우물의 단면. 가로는 자리(nm), 세로는 에너지(eV). R = {x, y, w, h} */
  const land = (g, m, R, o) => {
    const {r, dv = 0, half = .98, hi = .12, lo = -2.48, one} = o, X = x => R.x + R.w * (x + half) / (2 * half), Y = E => R.y + R.h * (hi - E) / (hi - lo);
    pen.box(g, R.x, R.y, R.w, R.h, 6, '#fff');
    const y0 = Y(0), yb = R.y + R.h, q = g.createLinearGradient(0, y0, 0, yb); q.addColorStop(0, '#c3cad8'); q.addColorStop(1, '#8d99ae');
    const a = -r / 2 - M.W, b = -r / 2, c = r / 2, d = r / 2 + M.W, L = Y(-M.V0 + dv / 2), K = Y(-M.V0 - dv / 2);
    const P = one ? [[R.x, y0], [X(a), y0], [X(a), L], [X(b), L], [X(b), y0], [R.x + R.w, y0]] : [[R.x, y0], [X(a), y0], [X(a), L], [X(b), L], [X(b), y0], [X(c), y0], [X(c), K], [X(d), K], [X(d), y0], [R.x + R.w, y0]];
    g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
    pen.area(g, [...P, [R.x + R.w, yb], [R.x, yb]], q);
    g.save(); g.beginPath(); [...P, [R.x + R.w, yb], [R.x, yb]].forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip(); g.beginPath();
    for (let x = R.x - R.h; x < R.x + R.w; x += m.small ? 11 : 18) { g.moveTo(x, yb); g.lineTo(x + (yb - y0), y0); }
    g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1.2; g.stroke(); g.restore();
    pen.line(g, P, '#56657a', m.small ? 2 : 3); g.restore();
    return {X, Y, R, a, b, c, d, cl: (a + b) / 2, cr: (c + d) / 2, half, yb};
  };
  /* 에너지 줄 위(또는 아래)에 확률이나 파동 함수를 채운다. k: 1 에 해당하는 eV */
  const hump = (g, m, B, E, f, c, o = {}) => {
    const {k = .3, al = .36, N = 150, w, to = 1, line = 1} = o, y = B.Y(E), u = (B.Y(0) - B.Y(1)) * k, P = [];
    for (let i = 0; i <= N * to; i++) { const x = -B.half + 2 * B.half * i / N; P.push([B.X(x), y - u * f(x)]); }
    if (P.length < 2) return;
    g.globalAlpha = al; pen.area(g, [[P[0][0], y], ...P, [P[P.length - 1][0], y]], c); g.globalAlpha = 1;
    if (line) pen.line(g, P, c, w || (m.small ? 2.2 : 3.4), o.dash);
  };
  const level = (g, m, B, E, c, o = {}) => pen.line(g, [[B.X(o.x0 == null ? -B.half : o.x0), B.Y(E)], [B.X(o.x1 == null ? B.half : o.x1), B.Y(E)]], c, o.w || (m.small ? 1.8 : 2.6), o.dash);
  const plate = (g, m, R, o) => {
    const {small} = m, x0 = R.x + (o.pad || (small ? 32 : 56)), x1 = R.x + R.w - (small ? 4 : 10), y0 = R.y + (small ? 26 : 36), y1 = R.y + R.h - (small ? 38 : 62), X = v => x0 + (x1 - x0) * (v - o.x[0]) / (o.x[1] - o.x[0]), Y = v => y1 - (y1 - y0) * (v - o.y[0]) / (o.y[1] - o.y[0]), p = small ? 13 : 15;
    pen.box(g, x0, y0, x1 - x0, y1 - y0, 3, '#fff');
    for (const v of o.yt) { pen.line(g, [[x0, Y(v)], [x1, Y(v)]], '#e1e6ec', 1.2); pen.text(g, o.yf ? o.yf(v) : trim(v, 1).replace('-', '−'), x0 - 5, Y(v), p, {al: 'right', halo: 0, c: C.soft}); }
    for (const v of o.xt) { pen.line(g, [[X(v), y1], [X(v), y1 + (small ? 4 : 7)]], '#8b97a2', 1.5); pen.text(g, trim(v, 2).replace('-', '−'), X(v), y1 + (small ? 13 : 20), p, {halo: 0, c: C.soft}); }
    pen.line(g, [[x0, y1], [x1, y1]], '#8b97a2', 1.5);
    pen.text(g, o.xn, x1, y1 + (small ? 28 : 42), p, {al: 'right', halo: 0, c: C.soft}); pen.text(g, o.yn, R.x, R.y + (small ? 9 : 16), px(m), {al: 'left', halo: 0, c: INK, w: 600});
    return {X, Y, x0, x1, y0, y1};
  };
  const curve = (f, a, b, N = 80) => Array.from({length: N + 1}, (_, i) => { const x = a + (b - a) * i / N; return [x, f(x)]; });
  /* 거리에 따른 두 에너지: 한 번만 셈해 둔다 */
  let fork = null;
  const forkOf = () => fork || (fork = Array.from({length: 76}, (_, i) => { const r = .15 + .01 * i; return [r, ...M.levels(r, 0)]; }));
  /* 깊이의 차에 따른 2×2 표의 두 고윳값과 따로일 때의 두 에너지: 거리가 바뀔 때만 셈한다 */
  let fanR = null, fanV = null;
  const fan = r => { if (fanR !== r) { const c = M.midOf(r); fanR = r; fanV = [curve(d => M.pair(r, d)[0], -.6, .6, 60), curve(d => M.pair(r, d)[1], -.6, .6, 60), curve(d => c + M.eps(d) / 2, -.6, .6, 24), curve(d => c - M.eps(d) / 2, -.6, .6, 24)]; } return fanV; };
  const sq = f => x => f(x) ** 2;
  const two = (g, m, B, r, dv, o = {}) => {
    const E = M.levels(r, dv);
    hump(g, m, B, E[0], sq(M.wave(r, dv, 0)), LOW, {k: -.28, ...o}); hump(g, m, B, E[1], sq(M.wave(r, dv, 1)), UP, {k: .28, ...o});
    level(g, m, B, E[0], LOW); level(g, m, B, E[1], UP); return E;
  };
  const ruler = (g, m, x, y0, y1, c, w) => { const s = m.small ? 5 : 8; pen.line(g, [[x, y0], [x, y1]], c, w || (m.small ? 2 : 3)); pen.line(g, [[x - s, y0], [x + s, y0]], c, 2); pen.line(g, [[x - s, y1], [x + s, y1]], c, 2); };

  const V = {
    /* 예상: 두 우물이 다가온다. 답을 고르면 가장 낮은 상태의 확률 */
    far(g, m, G) {
      const {small, ui} = m, t = loop(m, 8, 5), r = key(t, [[0, .6], [3, .2], [5.5, .2], [8, .6]]), B = land(g, m, {x: G.x0, y: G.top, w: G.W, h: G.H - (small ? 20 : 34)}, {r});
      if (ui.run) {
        const E = M.levels(r, 0)[0]; hump(g, m, B, E, sq(M.wave(r, 0, 0)), LOW, {k: .42}); level(g, m, B, E, LOW);
        for (const x of [B.cl, B.cr]) pen.chip(g, '50%', B.X(x), B.Y(-1.68), small ? 14 : m.fs + 2, {c: LOW});
        note(g, m, G, small ? '넓이가 확률이에요' : '파란 넓이가 그 자리에서 전자를 찾을 확률이에요');
      } else {
        for (const x of [B.cl, B.cr]) pen.text(g, '?', B.X(x), B.Y(-1), small ? 40 : 84, {halo: 0, c: '#9aa6b4', w: 600});
        note(g, m, G, small ? '세로는 전자의 위치 에너지' : '세로는 전자의 위치 에너지예요. 움푹한 두 곳이 우물이고 사이가 벽이에요');
      }
    },
    /* 꼬리: 따로인 두 모양이 다가가 옆 우물에 꼬리를 걸친다 */
    tail(g, m, G) {
      const {small} = m, t = loop(m, 8, 5), r = key(t, [[0, .6], [.8, .6], [4, .2], [7, .2], [8, .6]]), B = land(g, m, {x: G.x0, y: G.top, w: G.W, h: G.H - (small ? 20 : 34)}, {r}), S = M.shape1(M.V0), L = x => S.f(x - B.cl), R = x => S.f(x - B.cr), k = .52;
      level(g, m, B, M.E0, '#8b97a2', {dash: [6, 5], w: 1.6});
      hump(g, m, B, M.E0, R, '#76838f', {k, al: .14, dash: [6, 5], w: small ? 1.8 : 2.6}); hump(g, m, B, M.E0, L, CLOUD, {k, al: .24});
      /* 옆 우물 속에 든 꼬리 */
      const y = B.Y(M.E0), u = (B.Y(0) - B.Y(1)) * k, P = curve(L, B.c, B.d, 30).map(([x, v]) => [B.X(x), y - u * v]); g.globalAlpha = .75; pen.area(g, [[B.X(B.c), y], ...P, [B.X(B.d), y]], CLOUD); g.globalAlpha = 1;
      pen.chip(g, small ? '왼쪽 모양' : '왼쪽 우물만의 모양', B.X(B.cl), B.Y(-1.62), px(m), {c: CLOUD}); pen.chip(g, '들어온 꼬리', B.X(B.cr), B.Y(-1.62), px(m), {c: CLOUD});
      note(g, m, G, small ? '진한 곳이 옆 우물에 든 꼬리' : '높이는 파동 함수예요. 진한 곳이 옆 우물에 들어간 꼬리예요');
    },
    /* 더하거나 빼거나 */
    sum(g, m, G) {
      const {small} = m, t = loop(m, 8, 5), q = key(t, [[0, 0], [1.2, 0], [3.2, 1], [7.4, 1], [8, 0]]), r = .2, S = M.shape1(M.V0), rh = (G.H - (small ? 20 : 34)) / 2, gap = small ? 6 : 14;
      [[-1, UP, UPT, '뺀 모양', '가운데가 0이에요'], [1, LOW, LOW, '더한 모양', '가운데가 이어져요']].forEach(([s, c, ct, nm, say], i) => {
        const h = rh - gap / 2, y = G.top + i * (rh + gap / 2), up = s < 0, B = land(g, m, {x: G.x0, y, w: G.W, h}, up ? {r, hi: .55, lo: -2.3} : {r, hi: .55, lo: -2.3}), z = up ? -1.05 : -1.5, k = up ? .58 : .7, l = x => S.f(x - B.cl), rr = x => s * S.f(x - B.cr), ex = M.wave(r, 0, up ? 1 : 0);
        level(g, m, B, z, '#8b97a2', {w: 1.4});
        g.globalAlpha = 1 - .55 * q; for (const f of [l, rr]) hump(g, m, B, z, f, '#76838f', {k, al: .16 * (1 - q), dash: [5, 5], w: small ? 1.6 : 2.2}); g.globalAlpha = 1;
        if (q > .02) hump(g, m, B, z, x => mix(l(x), ex(x), q), c, {k, al: .3 * q, w: (small ? 2.4 : 3.8) * q});
        pen.chip(g, nm, G.x0 + (small ? 5 : 12), B.yb - (small ? 13 : 24), px(m), {al: 'left', c: ct});
        if (q > .6 && !small) pen.chip(g, say, G.x1 - (small ? 5 : 12), B.yb - (small ? 13 : 24), px(m), {al: 'right', c: ct});
      });
      note(g, m, G, small ? '빼면 가운데가 0, 더하면 이어져요' : '선의 높이는 파동 함수예요. 아래로 내려가면 부호가 반대예요');
    },
    /* 거리와 에너지: 한 줄이 두 줄로 */
    split(g, m, G) {
      const {small} = m, t = loop(m, 9, 4.6), r = key(t, [[0, .6], [.8, .6], [4.2, .2], [6.6, .2], [9, .6]]), [a, b] = split(m, G, small ? .5 : .54), B = land(g, m, {...a, h: a.h - (small ? 2 : 4)}, {r}), E = two(g, m, B, r, 0);
      const P = plate(g, m, b, {x: [.15, .7], y: [-1.5, -1], xt: [.2, .4, .6], yt: [-1.4, -1.2, -1], xn: '두 우물의 거리 (nm)', yn: small ? '에너지 (eV)' : '전자의 에너지 (eV)'}), F = forkOf().filter(p => p[0] <= .7);
      pen.line(g, [[P.x0, P.Y(M.E0)], [P.x1, P.Y(M.E0)]], '#8b97a2', 1.6, [5, 5]);
      pen.line(g, F.map(p => [P.X(p[0]), P.Y(p[1])]), LOW, small ? 2.4 : 3.6); pen.line(g, F.map(p => [P.X(p[0]), P.Y(p[2])]), UP, small ? 2.4 : 3.6);
      pen.line(g, [[P.X(r), P.Y(E[0])], [P.X(r), P.Y(E[1])]], LINK, small ? 2 : 3); pen.dot(g, P.X(r), P.Y(E[0]), small ? 4.6 : 7.5, LOW); pen.dot(g, P.X(r), P.Y(E[1]), small ? 4.6 : 7.5, UP);
      pen.chip(g, '뺀 모양', P.x1 - (small ? 3 : 8), P.Y(-1.09), px(m), {al: 'right', c: UPT}); pen.chip(g, '더한 모양', P.x1 - (small ? 3 : 8), P.Y(-1.37), px(m), {al: 'right', c: LOW});
      pen.chip(g, `간격 ${num(E[1] - E[0], 2)}${small ? '' : ' eV'}`, B.X(0), B.Y(-2.25), px(m), {c: LINK});
    },
    /* 2×2 표: 화살표를 넣으면 다른 화살표가 나온다. 나란한 방향이 둘 */
    table(g, m, G) {
      const {small} = m, t = loop(m, 10, 2.6), an = key(t, [[0, 0], [.4, 0], [1.8, PI / 4], [4.2, PI / 4], [6, PI * .75], [8.6, PI * .75], [10, PI]]), cl = cos(an), cr = sin(an), D = M.delta(.25), [a, b] = split(m, G, small ? .5 : .52);
      const near1 = abs(an - PI / 4) < .03, near2 = abs(an - PI * .75) < .03;
      /* 표 */
      const th = a.h * (small ? .44 : .42), cw = (a.w - (small ? 44 : 84)) / 2, ch = (th - (small ? 20 : 34)) / 2, x0 = a.x + (small ? 44 : 84), y0 = a.y + (small ? 20 : 34);
      [['왼쪽', 0], ['오른쪽', 1]].forEach(([n, i]) => { pen.text(g, n, x0 + cw * (i + .5), a.y + (small ? 9 : 16), px(m), {halo: 0, c: C.soft}); pen.text(g, n, x0 - (small ? 5 : 12), y0 + ch * (i + .5), px(m), {al: 'right', halo: 0, c: C.soft}); });
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { pen.box(g, x0 + cw * j + 2, y0 + ch * i + 2, cw - 4, ch - 4, 6, i === j ? '#fff' : '#fbf1da'); pen.text(g, sg(i === j ? M.midOf(.25) : -D), x0 + cw * (j + .5), y0 + ch * (i + .5), small ? 15 : 24, {halo: 0, w: 600, c: i === j ? INK : LINK}); }
      /* 지금 섞은 모양 */
      const B = land(g, m, {x: a.x, y: a.y + th + (small ? 8 : 20), w: a.w, h: a.h - th - (small ? 26 : 50)}, {r: .25, hi: .2, lo: -2.3}), p = M.wave(.25, 0, 0), q = M.wave(.25, 0, 1), f = x => { const u = p(x), v = q(x); return cl * (u + v) * Math.SQRT1_2 + cr * (u - v) * Math.SQRT1_2; };
      const c = near1 ? LOW : near2 ? UP : CLOUD; level(g, m, B, -1.1, '#8b97a2', {w: 1.4}); hump(g, m, B, -1.1, f, c, {k: .5});
      /* 화살표 판 */
      const R = min(b.w * .46, (b.h - (small ? 86 : 150)) / 2), cx = b.x + b.w / 2, cy = b.y + (small ? 24 : 42) + R;
      pen.dot(g, cx, cy, R, '#fff'); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#c3ccd8'; g.lineWidth = 2; g.stroke();
      pen.line(g, [[cx - R, cy], [cx + R, cy]], '#d5dde3', 1.5); pen.line(g, [[cx, cy - R], [cx, cy + R]], '#d5dde3', 1.5);
      for (const k of [1, 3]) pen.line(g, [[cx - R * cos(k * PI / 4), cy + R * sin(k * PI / 4)], [cx + R * cos(k * PI / 4), cy - R * sin(k * PI / 4)]], k === 1 ? 'rgba(35,96,196,.4)' : 'rgba(217,100,12,.45)', small ? 1.6 : 2.4, [6, 5]);
      pen.arrow(g, cx, cy, cx - R * .62 * cr, cy + R * .62 * cl, LINK, small ? 4 : 7); pen.arrow(g, cx, cy, cx + R * .93 * cl, cy - R * .93 * cr, c, small ? 4 : 7); pen.dot(g, cx, cy, small ? 4 : 6, INK);
      pen.text(g, small ? '위: 오른쪽, 옆: 왼쪽' : '가로는 왼쪽 몫, 세로는 오른쪽 몫', cx, b.y + (small ? 9 : 18), px(m), {halo: 0, c: C.soft});
      const ly = cy + R + (small ? 16 : 30), dy = small ? 18 : 30;
      pen.text(g, near1 ? '정반대로 나란해요' : near2 ? '같은 쪽으로 나란해요' : '나란하지 않아요', cx, ly, px(m), {halo: 0, w: 600, c: near1 ? LOW : near2 ? UPT : C.soft});
      pen.text(g, near1 ? `에너지 ${small ? '' : 'E₀ − Δ = '}${sg(M.levels(.25, 0)[0])} eV` : near2 ? `에너지 ${small ? '' : 'E₀ + Δ = '}${sg(M.levels(.25, 0)[1])} eV` : '에너지가 정해지지 않아요', cx, ly + dy, px(m), {halo: 0, c: near1 ? LOW : near2 ? UPT : C.soft});
      note(g, m, G, small ? '금색: Δ 칸만 거쳐 나온 화살표' : '금색은 E₀만큼 뺀 표에 넣어 나온 화살표(길이는 키워 그림)예요');
    },
    /* 깊이의 차를 바꾸면: 만날 듯 비껴간다 */
    avoid(g, m, G, s, o = {}) {
      const {small, ui} = m, hide = ui.hide, t = loop(m, 9, 6.6), r = .3, dv = o.dv != null ? o.dv : key(t, [[0, -.6], [1, -.6], [5.6, .6], [7.6, .6], [9, -.6]]), [a, b] = split(m, G, small ? .5 : .54), B = land(g, m, {...a, h: a.h - (small ? 2 : 4)}, {r, dv, lo: -2.62});
      if (hide) {
        const q = clamp(1 - (dv + .6) / .25, 0, 1), E = M.levels(r, dv)[0]; if (q > .02) { g.globalAlpha = q; hump(g, m, B, E, sq(M.wave(r, dv, 0)), LOW, {k: .3, al: .36 * q}); g.globalAlpha = 1; }
        if (q < .5) pen.text(g, '?', B.X(0), B.Y(-.9), small ? 34 : 64, {halo: 0, c: '#5d6a76', w: 600});
      } else if (ui.only) { const E = M.levels(r, dv); hump(g, m, B, E[0], sq(M.wave(r, dv, 0)), LOW, {k: .3}); level(g, m, B, E[0], LOW); level(g, m, B, E[1], UP); }
      else two(g, m, B, r, dv);
      const P = plate(g, m, small && hide ? {...b, h: b.h - 14} : b, {x: [-.6, .6], y: [-1.6, -.8], xt: [-.6, 0, .6], yt: [-1.6, -1.2, -.8], xn: small ? '깊이의 차 (eV)' : '오른쪽이 더 깊은 정도 (eV)', yn: small ? '에너지 (eV)' : '전자의 에너지 (eV)'});
      pen.line(g, fan(r)[2].map(([x, y]) => [P.X(x), P.Y(y)]), '#8b97a2', 1.6, [5, 5]); pen.line(g, fan(r)[3].map(([x, y]) => [P.X(x), P.Y(y)]), '#8b97a2', 1.6, [5, 5]);
      if (!hide) {
        [0, 1].forEach(i => pen.line(g, fan(r)[i].map(([x, y]) => [P.X(x), P.Y(y)]), i ? UP : LOW, small ? 2.4 : 3.6));
        const E = M.levels(r, dv); pen.line(g, [[P.X(dv), P.Y(E[0])], [P.X(dv), P.Y(E[1])]], LINK, small ? 1.6 : 2.4, [4, 4]); pen.dot(g, P.X(dv), P.Y(E[0]), small ? 4.6 : 7.5, LOW); if (!ui.only) pen.dot(g, P.X(dv), P.Y(E[1]), small ? 4.6 : 7.5, UP);
        ruler(g, m, P.X(0), P.Y(M.levels(r, 0)[0]), P.Y(M.levels(r, 0)[1]), LINK); pen.chip(g, `2Δ = ${num(2 * M.delta(r), 2)}`, P.X(0), P.Y(-1.5), px(m), {c: LINK});
      }
      if (!small || hide) pen.text(g, small ? '점선: 따로일 때' : '점선은 두 우물이 아주 멀리 있을 때의 에너지예요', G.x1, G.yb + (small ? 0 : 4), small ? 13 : 14, {al: 'right', c: C.soft});
    },
    /* 수소 분자 이온: 점 하나하나가 전자를 찾을 자리 */
    ion(g, m, G) {
      const {small} = m, t = loop(m, 9, 6), R = key(t, [[0, .34], [.8, .34], [4.4, .132], [7.6, .132], [9, .34]]), [a, b] = split(m, G, small ? .5 : .54), hh = (a.h - (small ? 22 : 40)) / 2, k = min(a.w / .66, hh / .25);
      const N = small ? 420 : 900, r0 = small ? 1.1 : 1.7;
      [[-1, UP, UPT, '뺀 모양'], [1, LOW, LOW, '더한 모양']].forEach(([s, c, ct, nm], i) => {
        const y = a.y + i * (hh + (small ? 4 : 8)), cx = a.x + a.w / 2, cy = y + hh / 2; pen.box(g, a.x, y, a.w, hh, 8, '#fff'); g.save(); g.beginPath(); g.rect(a.x, y, a.w, hh); g.clip();
        g.fillStyle = c; const n = 1 + s * M.ionS(R);
        for (let j = 0; j < N; j++) { const D = DOTS[j], z = (j % 2 ? 1 : -1) * R / 2 + D[0], ra = sqrt((z + R / 2) ** 2 + D[3]), rb = sqrt((z - R / 2) ** 2 + D[3]), A = Math.exp(-ra / M.A0), Q = Math.exp(-rb / M.A0), w = (A + s * Q) ** 2 / (A * A + Q * Q) / n; if (w < .03) continue; g.globalAlpha = min(.9, .42 * w); g.fillRect(cx + z * k - r0, cy + D[1] * k - r0, r0 * 2, r0 * 2); }
        g.globalAlpha = 1; for (const e of [-1, 1]) { pen.ball(g, cx + e * R / 2 * k, cy, small ? 6 : 11, C.red); pen.text(g, '+', cx + e * R / 2 * k, cy, small ? 13 : 18, {halo: 0, c: '#fff', w: 600}); } g.restore();
        pen.chip(g, nm, a.x + (small ? 4 : 10), y + (small ? 12 : 22), px(m), {al: 'left', c: ct});
      });
      const P = plate(g, m, b, {x: [.08, .36], y: [-3, 6], xt: [.1, .2, .3], yt: [-3, 0, 3, 6], xn: small ? '양성자 거리 (nm)' : '두 양성자의 거리 (nm)', yn: small ? '에너지 (eV)' : '모두 더한 에너지 (eV)', pad: small ? 24 : 42});
      pen.line(g, [[P.x0, P.Y(0)], [P.x1, P.Y(0)]], '#8b97a2', 1.5); g.save(); g.beginPath(); g.rect(P.x0, P.y0, P.x1 - P.x0, P.y1 - P.y0); g.clip();
      for (const [s, c] of [[-1, UP], [1, LOW]]) pen.line(g, curve(x => M.ion(x, s), .08, .36, 70).map(([x, y]) => [P.X(x), P.Y(y)]), c, small ? 2.4 : 3.6); g.restore();
      if (M.ion(R, -1) < 6) pen.dot(g, P.X(R), P.Y(M.ion(R, -1)), small ? 4.6 : 7.5, UP); pen.dot(g, P.X(R), P.Y(M.ion(R, 1)), small ? 4.6 : 7.5, LOW);
      pen.chip(g, small ? '바닥이 생겨요' : '더한 모양에만 바닥이 생겨요', P.x1 - (small ? 3 : 8), P.Y(-2.3), px(m), {al: 'right', c: LOW});
      note(g, m, G, small ? '점이 짙은 곳에 전자가 자주 있어요' : '점이 짙은 곳일수록 전자를 찾을 확률이 커요', 'left');
    },
    /* 바꿔 보기와 맞추기 */
    free(g, m, G, s) {
      const {small, ui} = m, {r, dv} = s, aim = ui.aim, [a, b] = split(m, G, aim ? .62 : small ? .5 : .56), B = land(g, m, {...a, h: a.h - (small ? 18 : 30)}, {r, dv, lo: -2.62}), E = M.levels(r, dv);
      for (const i of [0, 1]) { const w = (E[i] + M.V0) * TAU / M.H * 2.9, q = still ? .5 : cos(w * m.t) ** 2, f = sq(M.wave(r, dv, i)); hump(g, m, B, E[i], x => f(x) * q, i ? UP : LOW, {k: i ? .28 : -.28, al: .34, line: 0}); }
      two(g, m, B, r, dv, {al: .2});
      note(g, m, G, small ? '진한 몫은 실수부' : '진하게 오르내리는 것은 실수부의 몫이에요. 약 340조 배 느린 화면', 'left');
      if (aim) {
        const Y = e => b.y + (b.h - (small ? 18 : 30)) * (-.98 - e) / .5, x0 = b.x + (small ? 6 : 16), x1 = b.x + b.w - (small ? 6 : 16), xr = b.x + b.w * .24, c = (E[0] + E[1]) / 2, p = small ? 13 : 15;
        pen.box(g, b.x, b.y, b.w, b.h - (small ? 18 : 30), 8, '#fff');
        for (const i of [0, 1]) { pen.line(g, [[x0, Y(E[i])], [x1, Y(E[i])]], i ? UP : LOW, small ? 3 : 5); pen.text(g, i ? '뺀 모양' : '더한 모양', x1, Y(E[i]) + (i ? -1 : 1) * (small ? 12 : 20), p, {al: 'right', halo: 0, c: i ? UPT : LOW}); }
        ruler(g, m, xr, Y(c - .108), Y(c + .108), AIM, small ? 3 : 5); pen.chip(g, '0.22 eV', b.x + b.w * .32, Y(c - .108) + (small ? 32 : 52), px(m), {c: '#8a5f00', W: m.w});
        note(g, m, G, small ? '두 줄을 키운 그림' : '오른쪽은 두 에너지 줄을 키워 본 그림이에요'); return;
      }
      const P = plate(g, m, small ? {...b, h: b.h - 14} : b, {x: [-.6, .6], y: [-1.7, -.8], xt: [-.6, 0, .6], yt: [-1.6, -1.2, -.8], xn: small ? '깊이의 차 (eV)' : '오른쪽이 더 깊은 정도 (eV)', yn: small ? '에너지 (eV)' : '전자의 에너지 (eV)'});
      [0, 1].forEach(i => pen.line(g, fan(r)[i].map(([x, y]) => [P.X(x), P.Y(y)]), i ? UP : LOW, small ? 2.4 : 3.6)); E.forEach((e, i) => pen.dot(g, P.X(dv), P.Y(e), small ? 4.6 : 7.5, i ? UP : LOW));
      note(g, m, G, small ? '점: 직접 푼 값' : '선은 2×2 표, 점은 슈뢰딩거 방정식을 직접 푼 값');
    },
    /* 계산 문제: 이어지기 전의 두 줄과 표 */
    calc(g, m, G) {
      const {small, ui} = m, [a, b] = split(m, G, .46), q = ui.done ? (still ? 1 : ease(m.t / 1.6)) : 0, E = M.eig(-1, -1.4, -.15), cw = (a.w - 6) / 2, ch = min(cw * .72, (a.h - (small ? 40 : 90)) / 2), y0 = a.y + (a.h - ch * 2) / 2 + (small ? 6 : 10);
      pen.text(g, '표 (eV)', a.x, y0 - (small ? 13 : 24), px(m), {al: 'left', halo: 0, c: INK, w: 600});
      [[-1, -.15], [-.15, -1.4]].forEach((R, i) => R.forEach((v, j) => { pen.box(g, a.x + cw * j + 3, y0 + ch * i + 3, cw - 6, ch - 6, 8, i === j ? '#fff' : '#fbf1da'); pen.text(g, sg(v, i === j ? 1 : 2), a.x + cw * (j + .5), y0 + ch * (i + .5), small ? 18 : 30, {halo: 0, w: 600, c: i === j ? INK : LINK}); }));
      const Y = e => b.y + b.h * (.16 + .68 * (-.8 - e) / .8), x = b.x, w = b.w, u = small ? 4 : 6;
      pen.box(g, b.x, b.y, b.w, b.h - (small ? 2 : 6), 8, '#fff');
      [[-1, 0, '왼쪽'], [-1.4, 1, '오른쪽']].forEach(([e, i, n]) => { const X = x + w * (i ? .78 : .04); pen.line(g, [[X, Y(e)], [X + w * .18, Y(e)]], '#76838f', u); pen.text(g, n, X + w * .09, Y(e) + (small ? 15 : 26), px(m), {halo: 0, c: C.soft}); });
      if (q > 0) { [1, 0].forEach(i => { const e = mix([-1.4, -1][i], E[i], q), c = i ? UP : LOW, y = Y(e); for (const [X, e0] of [[x + w * .22, -1], [x + w * .78, -1.4]]) pen.line(g, [[X, Y(e0)], [x + w * (X < x + w / 2 ? .32 : .68), y]], 'rgba(90,100,120,.4)', 1.4, [4, 4]); pen.line(g, [[x + w * .32, y], [x + w * .68, y]], c, u); pen.text(g, sg(e), x + w * .5, y + (i ? -1 : 1) * (small ? 13 : 24), small ? 14 : 20, {halo: 0, c: i ? UPT : LOW, w: 600}); }); if (q > .98) pen.text(g, '0.50 eV', x + w * .5, Y(-1.2), small ? 15 : 24, {halo: 0, c: LINK, w: 600}); }
      else pen.text(g, '?', x + w * .5, Y(-1.2), small ? 40 : 76, {halo: 0, c: '#9aa6b4', w: 600});
    },
  };
  /* 1s 모양대로 뿌린 점: [축 방향, 옆 방향(보이는 쪽), 깊이, 축에서 떨어진 거리의 제곱] */
  const DOTS = (() => { let z = 11; const u = () => (z = z * 16807 % 2147483647) / 2147483647; return Array.from({length: 900}, () => { const r = -log(u() * u() * u()) / 2 * M.A0, c = 2 * u() - 1, s = sqrt(1 - c * c), f = TAU * u(), y = r * s * cos(f), d = r * s * sin(f); return [r * c, y, d, y * y + d * d]; }); })();
  const paint = (g, w, h, m) => { back(g, w, h); V[m.ui.v || 'free'](g, m, geo(m), m.s); };

  const dOf = s => M.delta(s.r), eOf = s => M.eps(s.dv), gOf = s => M.gap(dOf(s), eOf(s)), lOf = s => M.leftLow(dOf(s), eOf(s)) * 100;
  const S0 = {r: .25, dv: 0};
  const levels = {
    k: '갈라짐', nick: '갈라지는 두 준위', s: {...S0}, b: {...S0}, act: 'r', cols: '1.1fr 1.05fr 1.2fr',
    n: {
      r: {i: 1, at: [0, 0], n: '두 우물의 거리', u: 'nm', d: 2, min: .15, max: .6, step: .05, c: DIST},
      dv: {i: 1, at: [0, 1], n: '깊이의 차', u: 'eV', d: 1, min: -.6, max: .6, step: .1, c: DIFF, fmt: v => sg(v, 1), tag: () => ''},
      D: {at: [1, 0], n: '이어 주는 세기 Δ', u: 'eV', d: 3, c: LINK, f: dOf, e: () => '겹친 꼬리가 정해요'},
      e: {at: [1, 1], n: '따로일 때의 차 ε', u: 'eV', d: 2, c: DIFF, f: eOf, fmt: v => sg(v, 2), tag: () => '', e: () => '왼쪽 − 오른쪽'},
      G: {at: [2, 0], n: '두 준위의 간격', u: 'eV', d: 2, c: UP, t: UPT, f: gOf, e: s => `2√(${tint(LINK, num(dOf(s), 2))}² + ${tint(DIFF, num(abs(eOf(s)) / 2, 2))}²)`},
      L: {at: [2, 1], n: '왼쪽에 있을 확률', u: '%', d: 0, c: LOW, f: lOf, e: () => '낮은 쪽 상태에서'},
    },
    l: [['r', 'D', '멀수록 약하게'], ['dv', 'e'], ['D', 'G'], ['e', 'G'], ['e', 'L'], ['D', 'L']],
    steps: [
      {
        k: '예상', h: '똑같은 두 우물에 든 전자는<br>어느 쪽에 있을까요?', p: '폭 0.4 nm, 깊이 2 eV인 똑같은 우물 두 개에 전자가 하나 있어요. 우물을 서로 가까이 가져가요. 에너지가 가장 낮은 상태의 전자는 어디에 있을까요?',
        s: {...S0}, b: {...S0}, act: 'r', show: [], fix: 1, ui: {v: 'far'}, ask: ['어느 한쪽에만', '양쪽에 똑같이', '두 우물 사이에'],
        a: {h: '양쪽에 똑같이<br>퍼져 있어요', show: [], ui: {v: 'far', run: 1}, p: ['두 우물이 똑같으니 한쪽을 고를 까닭이 없어요. 전자 하나가 두 우물에 걸쳐 있어요.', '맞아요. 전자 하나가 두 우물에 절반씩 걸쳐 있어요.', '사이에는 벽이 있어 조금만 스며들어요. 확률은 두 우물 속에서 똑같이 커요.']},
        go: '왜 걸칠까요?',
      },
      {
        k: '꼬리', h: '가까워지면 전자의 꼬리가<br>옆 우물에 들어가요', p: '우물 하나에 갇힌 전자도 벽 속으로 꼬리를 조금 내밀어요. 멀리 있으면 남남이지만, 가까워지면 꼬리가 옆 우물까지 닿아요. 이렇게 이어 주는 세기를 <b>Δ</b>라고 해요.',
        s: {r: .25, dv: 0}, b: {...S0}, act: 'r', show: ['D'], lit: ['r', 'D'], fix: 1, ui: {v: 'tail'},
      },
      {
        k: '두 모양', h: '이어지는 방법은<br>더하기와 빼기, 둘이에요', p: '더하면 가운데가 이어져 완만하니 에너지가 낮아요. 빼면 가운데에서 0을 지나느라 더 급하게 휘어 에너지가 높아요. 둘 다 전자는 양쪽에 절반씩 있어요.',
        s: {...S0}, b: {...S0}, act: 'r', show: ['D'], lit: ['r', 'D'], fix: 1, ui: {v: 'sum'},
      },
      {
        k: '갈라짐', h: '우물이 가까울수록<br>한 줄이 두 줄로 벌어져요', p: '멀리 있을 때는 두 모양의 에너지가 −1.23 eV로 같아요. 거리가 0.25 nm가 되면 위아래로 0.11 eV씩 갈라져 간격이 2Δ = 0.22 eV예요.',
        s: {...S0}, b: {...S0}, act: 'r', show: ['D', 'G'], lit: ['r', 'D', 'G'], fix: 1, ui: {v: 'split'},
      },
      {
        k: '2×2 표', h: '표에 넣어도 방향이 그대로인<br>화살표가 딱 둘 있어요', p: '대각선에는 우물 하나의 에너지 E₀, 옆자리에는 −Δ를 적어요. 왼쪽 몫과 오른쪽 몫을 화살표로 넣으면 45°와 135°에서만 나란해요. 바로 더한 모양과 뺀 모양이에요.',
        s: {...S0}, b: {...S0}, act: 'r', show: ['D', 'G'], lit: ['D', 'G'], fix: 1, ui: {v: 'table'},
      },
      {
        k: '비껴감', h: '두 줄은 만날 듯하다가<br>비껴가요', p: '오른쪽 우물을 얕은 데서 깊은 데로 바꿔 봐요. 따로라면 점선처럼 만나겠지만, 이어져 있으면 가장 좁을 때도 2Δ만큼 떨어져요. 낮은 쪽 전자는 왼쪽에서 오른쪽으로 옮겨 가요.',
        s: {r: .3, dv: .3}, b: {r: .3, dv: 0}, act: 'dv', show: ['D', 'e', 'G', 'L'], lit: ['dv', 'e', 'G', 'L'], fix: 1, ui: {v: 'avoid'},
      },
      {
        k: '결합', h: '전자 하나가 두 양성자를<br>묶어 줘요', p: '수소 분자 이온이에요. 더한 모양은 에너지가 내려가 양성자끼리 미는 힘을 이겨요. 1s 모양 둘만 섞어 셈하면 0.13 nm에서 1.8 eV만큼 묶여요. 실제는 0.106 nm, 2.65 eV로 더 단단해요.',
        s: {...S0}, b: {...S0}, act: 'r', show: ['D', 'G'], lit: ['r', 'D', 'G'], fix: 1, ui: {v: 'ion'},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(s.dv) < .05 ? `${num(s.r, 2)} nm 떨어지면<br>${num(gOf(s), 2)} eV만큼 갈라져요` : `${s.dv > 0 ? '오른쪽' : '왼쪽'}이 깊으면<br>낮은 전자의 ${num(s.dv > 0 ? 100 - lOf(s) : lOf(s), 0)}%가 그쪽이에요`), p: '우물을 멀리 떼거나 깊이를 다르게 해 보세요. <b>E = (a + d)/2 ± √(((a − d)/2)² + |b|²)</b> 여기서 a − d = ε, |b| = Δ예요.',
        s: {r: .25, dv: .2}, b: {...S0}, act: 'dv', ui: {v: 'free'},
      },
      {
        k: '문제', tasks: [
          {
            h: '이 표에서 나오는<br>두 준위의 간격은?', p: '대각선은 −1.0 eV와 −1.4 eV, 옆자리는 둘 다 −0.15 eV예요.',
            s: {...S0}, b: {...S0}, act: 'r', show: [], keep: 1, fix: 1, ui: {v: 'calc'}, after: {done: 1}, then: m => { m.t = 0; }, ask: ['0.40 eV', '0.50 eV', '0.70 eV'], ok: 1,
            yes: '맞았어요. 0.50 eV예요', yp: '절반 차이가 0.2이니 2√(0.2² + 0.15²) = 2 × 0.25 = 0.50 eV예요. 두 준위는 −0.95 eV와 −1.45 eV예요.',
            why: ['대각선의 차이만 뺀 값이에요. 옆자리의 −0.15는 어디에 들어갈까요?', '', '0.4와 2 × 0.15를 그냥 더한 값이에요. 직각삼각형의 빗변처럼 더해야 해요.'],
          },
          {
            h: '왼쪽이 깊다가 천천히 오른쪽이<br>깊어지면 낮은 전자는?', p: '처음에는 왼쪽 우물이 더 깊어 가장 낮은 상태의 전자가 왼쪽에 있어요. 오른쪽이 더 깊어질 때까지 아주 천천히 바꿔요.',
            s: {r: .3, dv: 0}, b: {r: .3, dv: 0}, act: 'dv', show: [], keep: 1, fix: 1, ui: {v: 'avoid', hide: 1}, after: {hide: 0, only: 1}, then: m => { m.t = 0; }, ask: ['왼쪽에 남는다', '오른쪽으로 옮겨 간다', '반반으로 남는다'], ok: 1,
            yes: '맞았어요. 오른쪽으로 옮겨 가요', yp: '두 줄이 만나지 않으니 천천히 바꾸면 전자는 낮은 줄을 따라가요. 그 줄의 모양이 왼쪽에서 오른쪽으로 바뀌어요. 갑자기 바꾸면 위 줄로 건너뛸 수도 있어요.',
            why: ['점선을 따라간 답이에요. 두 줄이 정말 만나서 지나치나요?', '', '반반인 것은 두 깊이가 같은 순간뿐이에요. 그 뒤에도 계속 바꿔요.'],
          },
          {
            h: '두 준위의 간격을<br>0.22 eV로 맞추세요', p: '깊이는 똑같아요. 두 줄의 간격이 노란 자와 꼭 맞도록 두 우물의 거리를 고르세요.',
            s: {r: .5, dv: 0}, b: {r: .5, dv: 0}, act: 'r', show: [], lit: ['r'], fix: ['dv'], ui: {v: 'free', aim: 1}, btn: '확인', ok: m => abs(gOf(m.s) - .216) < .01,
            yes: '맞았어요. 0.25 nm예요', yp: '0.25 nm에서 Δ = 0.108 eV라서 2Δ = 0.22 eV예요. 거리가 0.05 nm 늘 때마다 간격이 약 4분의 3으로 줄어요.',
            no: ({s}) => (gOf(s) < .216 ? '아직 간격이 좁아요. 꼬리가 더 깊이 들어가게 해 보세요.' : '너무 벌어졌어요. 조금 떼어 놓아 보세요.'),
          },
        ],
      },
    ],
    draw: paint,
  };
  /* ────────── 둘째 볼거리: 오가는 확률 ────────── */
  const SLOW = '약 240조 배 느린 화면', FS = M.period(.1) / 5;          // 장면의 1초가 몇 fs 인가: Δ = 0.1 eV 일 때 한 번 오가는 데 5초
  const clock = m => (still ? M.period(.1) / 2 : m.t * FS);
  const tilt = e => e / (M.eps(.3) / .3);                                // 따로일 때의 차 ε 를 만드는 깊이의 차
  /* 두 우물과 오가는 구름. t 는 fs */
  const swing = (g, m, R, D, e, t, o = {}) => {
    const B = land(g, m, R, {r: M.reach(D), dv: tilt(e), lo: -2.55, half: .82, ...o}), E = -1.3;
    level(g, m, B, E, '#8b97a2', {w: 1.4, dash: [6, 5]}); hump(g, m, B, E, M.cloud(D, e, t), CLOUD, {k: o.k || .5, al: .42}); return B;
  };
  const share = (g, m, B, p, y = -1.66) => { for (const [x, v] of [[B.cl, 1 - p], [B.cr, p]]) pen.text(g, `${round(v * 100)}%`, B.X(x), B.Y(y), m.small ? 14 : m.fs + 2, {halo: 3, c: CLOUD, w: 600}); };
  /* 시간에 따른 확률 */
  const trace = (g, m, R, D, e, t, span, o = {}) => {
    const {small} = m, P = plate(g, m, R, {x: [0, span], y: [0, 1], xt: o.xt || [0, 10, 20, 30, 40].filter(v => v <= span), yt: [0, .5, 1], yf: v => `${v * 100}%`, xn: '시간 (fs)', yn: '오른쪽에 있을 확률', pad: small ? 42 : 62}), u = t % span, f = x => M.right(D, e, x);
    pen.line(g, curve(f, 0, span, 140).map(([x, y]) => [P.X(x), P.Y(y)]), 'rgba(160,58,148,.35)', small ? 2 : 3); pen.line(g, curve(f, 0, max(.01, u), 140).map(([x, y]) => [P.X(x), P.Y(y)]), CLOUD, small ? 2.8 : 4.4);
    pen.dot(g, P.X(u), P.Y(f(u)), small ? 5 : 8, CLOUD); return P;
  };
  const face = (g, x, y, r) => { pen.dot(g, x, y, r, '#fff'); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = '#c3ccd8'; g.lineWidth = 2; g.stroke(); };
  const hand = (g, m, x, y, r, an, c) => { face(g, x, y, r); pen.arrow(g, x, y, x + r * .84 * sin(an), y - r * .84 * cos(an), c, clamp(r * .1, 3, 6)); pen.dot(g, x, y, clamp(r * .09, 3, 5.5), c); };
  /* 질소 원자와 수소 세 개의 면. cy 는 수소 면의 높이, d 는 질소까지의 거리, p 는 아래쪽에 있을 확률 */
  const nh3 = (g, m, x, cy, k, d, p) => {
    const H3 = [[-1, .16], [1, .16], [.12, -.34]].map(([a, b]) => [x + a * k * .94, cy + b * k]), at = s => [x, cy - s * d], r = k * .34;
    for (const [s, a] of [[-1, p], [1, 1 - p]]) { if (a < .02) continue; const [X, Y] = at(s); g.globalAlpha = a; for (const q of H3) pen.line(g, [[X, Y], q], '#8b97a2', max(2.4, k * .07)); g.globalAlpha = 1; }
    g.globalAlpha = .16; pen.area(g, H3, '#56657a'); g.globalAlpha = 1; pen.line(g, [...H3, H3[0]], 'rgba(86,101,122,.45)', 1.4, [4, 4]);
    for (const s of [-1, 1]) { const a = s > 0 ? 1 - p : p, [X, Y] = at(s); g.beginPath(); g.arc(X, Y, r, 0, 7); g.strokeStyle = 'rgba(35,96,196,.35)'; g.lineWidth = 1.4; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); if (a > .02) { g.globalAlpha = a; pen.ball(g, X, Y, r, C.blue); pen.text(g, 'N', X, Y, max(13, r * .8), {halo: 0, c: '#fff', w: 600}); g.globalAlpha = 1; } }
    for (const q of H3) { pen.ball(g, q[0], q[1], k * .2, '#b9c2cd'); pen.text(g, 'H', q[0], q[1], max(13, k * .2), {halo: 0, c: INK, w: 600}); }
  };
  const Z = {
    /* 예상: 전자가 왼쪽에 있는 채로 우물이 다가와 멈춘다. 답을 고르면 그때부터의 일 */
    start(g, m, G) {
      const {small, ui} = m, R = {x: G.x0, y: G.top, w: G.W, h: G.H - (small ? 20 : 34)};
      if (ui.run) { const t = clock(m), B = swing(g, m, R, .1, 0, t); share(g, m, B, M.right(.1, 0, t)); note(g, m, G, SLOW); return; }
      const t = loop(m, 6, 4), r = key(t, [[0, .62], [.8, .62], [3.2, M.reach(.1)], [5.4, M.reach(.1)], [6, .62]]), B = land(g, m, R, {r, lo: -2.55, half: .98}), p = M.wave(r, 0, 0), q = M.wave(r, 0, 1);
      level(g, m, B, -1.3, '#8b97a2', {w: 1.4, dash: [6, 5]}); hump(g, m, B, -1.3, x => (p(x) + q(x)) ** 2 / 2, CLOUD, {k: .5, al: .42});
      pen.text(g, '?', B.X(B.cr), B.Y(-.9), small ? 38 : 76, {halo: 0, c: '#9aa6b4', w: 600}); note(g, m, G, small ? '넓이가 확률. 다가오는 모습은 더 느리게' : '자주색 넓이가 전자를 찾을 확률이에요. 우물이 다가오는 모습은 훨씬 느리게 그렸어요');
    },
    /* 왼쪽 모양 = 더한 모양 + 뺀 모양. 뺀 모양의 바늘이 반 바퀴 더 돌면 오른쪽 모양 */
    two(g, m, G) {
      const {small} = m, t = loop(m, 9, 4.6), d = key(t, [[0, 0], [1.2, 0], [3.6, PI], [5.6, PI], [8, TAU], [9, TAU]]), rh = (G.H - (small ? 18 : 32)) / 3, r = min(rh * .42, small ? 27 : 62), dw = r * 2 + (small ? 10 : 34), D = .1, rr = M.reach(D), a = M.wave(rr, 0, 0), b = M.wave(rr, 0, 1);
      [[x => a(x), LOW, LOW, '더한 모양', 0], [x => b(x) * cos(d), UP, UPT, '뺀 모양', d], [x => ((a(x) + b(x) * cos(d)) ** 2 + (b(x) * sin(d)) ** 2) / 2, CLOUD, CLOUD, '', null]].forEach(([f, c, ct, nm, an], i) => {
        const y = G.top + i * rh, h = rh - (small ? 5 : 12), x = G.x0 + dw, w = G.W - dw, y0 = y + h * (i === 1 ? .5 : i ? .88 : .8), u = h * (i === 1 ? .32 : i ? .36 : .46), X = v => x + w * (v + .82) / 1.64;
        pen.box(g, x, y, w, h, 5, '#fff'); for (const s of [-1, 1]) { const q = s * (rr + M.W) / 2; pen.box(g, X(q - M.W / 2), y, X(q + M.W / 2) - X(q - M.W / 2), h, 0, '#eceff6'); }
        const P = curve(v => y0 - u * f(v), -.82, .82, 120).map(([v, q]) => [X(v), q]); g.globalAlpha = .32; pen.area(g, [[X(-.82), y0], ...P, [X(.82), y0]], c); g.globalAlpha = 1; pen.line(g, [[X(-.82), y0], [X(.82), y0]], '#8b97a2', 1.3); pen.line(g, P, c, small ? 2.4 : 3.8);
        if (an != null) hand(g, m, G.x0 + r + 1, y + h / 2, r, an, c); else ['둘을 합친', '확률'].forEach((q, j) => pen.text(g, q, G.x0 + r + 1, y + h / 2 + (j - .5) * (small ? 18 : 28), px(m), {halo: 0, c: CLOUD, w: 600}));
        if (an != null) pen.text(g, nm, x + w - (small ? 5 : 12), y + (small ? 11 : 20), px(m), {al: 'right', halo: 3, c: ct, w: 600});
      });
      note(g, m, G, small ? '파란 바늘에 맞춰 돌려 본 그림' : '둘의 차이만 보려고 파란 바늘에 맞춰 함께 돌려 본 그림이에요. 위 두 줄은 실수부예요');
    },
    /* 박자: 구름과 확률의 그래프 */
    beat(g, m, G) {
      const {small} = m, t = clock(m), h = G.H * .46; const B = swing(g, m, {x: G.x0, y: G.top, w: G.W, h: h - (small ? 4 : 12)}, .1, 0, t, {lo: -2.2, k: .5}), T = M.period(.1), R = {x: G.x0, y: G.top + h, w: G.W, h: G.H - h}, P = trace(g, m, R, .1, 0, t, 42);
      pen.line(g, [[P.X(T), P.y0], [P.X(T), P.y1]], LINK, 1.6, [5, 5]); pen.text(g, `h ÷ 2Δ = ${num(T, 1)} fs`, P.X(T) + (small ? 12 : 0), R.y + (small ? 9 : 16), px(m), {halo: 0, c: LINK, w: 600});
      pen.text(g, small ? '240조 배 느리게' : SLOW, P.x0, P.y1 + (small ? 28 : 42), small ? 13 : 14, {al: 'left', halo: 0, c: C.soft});
    },
    /* 연성 진자: 진자의 에너지가 옮겨 가는 몫이 확률과 같은 식 */
    pend(g, m, G) {
      const {small} = m, t = still ? 1.25 : m.t, h = G.H * .46, fs = t * FS, p = M.right(.1, 0, fs), B = swing(g, m, {x: G.x0, y: G.top, w: G.W, h: h - (small ? 4 : 12)}, .1, 0, fs, {lo: -2.2, k: .5}); share(g, m, B, p, -1.68);
      const y0 = G.top + h + (small ? 8 : 16), L = G.yb - y0 - (small ? 32 : 60), w = TAU / 5, A = .36, a1 = A * cos(w * t / 2) * cos(TAU * 1.1 * t), a2 = A * sin(w * t / 2) * sin(TAU * 1.1 * t), xs = [B.X(B.cl), B.X(B.cr)], R = small ? 10 : 21, tip = [a1, a2].map((a, i) => [xs[i] + L * sin(a), y0 + L * cos(a)]), mid = [a1, a2].map((a, i) => [xs[i] + L * .42 * sin(a), y0 + L * .42 * cos(a)]);
      pen.box(g, xs[0] - L * .5, y0 - (small ? 6 : 12), xs[1] - xs[0] + L, small ? 6 : 12, 3, '#56657a');
      const n = 12, S = Array.from({length: n * 2 + 1}, (_, i) => { const k = i / n / 2; return [mix(mid[0][0], mid[1][0], k), mix(mid[0][1], mid[1][1], k) + (i % 2 ? (i % 4 === 1 ? -1 : 1) * (small ? 4 : 7) : 0)]; });
      [0, 1].forEach(i => pen.line(g, [[xs[i], y0], tip[i]], '#56657a', small ? 2 : 3.4)); pen.line(g, S, LINK, small ? 1.6 : 2.4);
      [0, 1].forEach(i => pen.ball(g, ...tip[i], R, CLOUD)); pen.text(g, small ? '용수철 = Δ' : '용수철이 Δ의 몫을 해요', B.X(B.cr) + L * .44 + (small ? 4 : 16), mid[1][1], px(m), {al: 'left', halo: 3, c: LINK, w: 600});
      note(g, m, G, small ? '진자 빠르기는 구름에 맞춤' : '진자의 빠르기는 구름과 견주기 좋게 맞췄어요');
    },
    /* 깊이가 어긋난 세 우물 */
    tilt(g, m, G) {
      const {small, ui} = m, t = clock(m), Q = ui.pair ? [[0, '깊이가 같을 때'], [.4, 'ε = 4Δ']] : [[0, 'ε = 0'], [.2, 'ε = 2Δ'], [.4, 'ε = 4Δ']], rh = (G.H - (small ? 16 : 28)) / Q.length, lw = small ? 96 : 196;
      Q.forEach(([e, n], i) => {
        const y = G.top + i * rh, h = rh - (small ? 6 : 14), B = swing(g, m, {x: G.x0, y, w: G.W - lw, h}, .1, e, t, {lo: -2.3, k: .5}), x = G.x0 + G.W - lw + (small ? 8 : 20), w = lw - (small ? 8 : 20), p = M.right(.1, e, t), M1 = M.most(.1, e), bh = small ? 12 : 22, yb = y + h * .5 + (small ? 4 : 6);
        pen.text(g, n, x, y + h * .5 - (small ? 13 : 24), px(m), {al: 'left', halo: 0, c: DIFF, w: 600});
        pen.box(g, x, yb - bh / 2, w, bh, 3, '#e3e7ee'); pen.box(g, x, yb - bh / 2, max(1, w * p), bh, 3, CLOUD); pen.line(g, [[x + w * M1 - 1, yb - bh * .8], [x + w * M1 - 1, yb + bh * .8]], INK, small ? 2 : 3);
        pen.text(g, ui.pair ? `${num(M.period(.1, e), 1)} fs마다` : small ? `최대 ${round(M1 * 100)}%` : `오른쪽에 최대 ${round(M1 * 100)}%`, x, yb + (small ? 18 : 32), px(m), {al: 'left', halo: 0, c: ui.pair ? C.blue : CLOUD, w: 600});
      });
      note(g, m, G, small ? '막대는 오른쪽에 있을 확률' : '막대는 지금 오른쪽에 있을 확률, 검은 금은 가장 클 때예요. ' + SLOW);
    },
    /* 암모니아의 뒤집힘 */
    nh3(g, m, G) {
      const {small} = m, t = still ? .7 : m.t, T = 4.19, p = sin(PI * t / T) ** 2, [a, b] = split(m, G, small ? .46 : .48), H = a.h - (small ? 18 : 30), k = min(a.w * .36, H * .27), cy = a.y + H / 2;
      pen.box(g, a.x, a.y, a.w, H, 8, '#fff'); nh3(g, m, a.x + a.w / 2, cy, k, k * 1.24, p);
      /* 질소의 높이에 따른 위치 에너지(모양만): 세로가 질소의 높이 */
      const U = b.h - (small ? 18 : 30), x0 = b.x + (small ? 10 : 24), W = b.w - (small ? 16 : 40), d = k * 1.24, V1 = z => (1 - (z / d) ** 2) ** 2, X = v => x0 + W * (.1 + .34 * v), P = []; pen.box(g, b.x, b.y, b.w, U, 8, '#fff'); g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, U); g.clip();
      for (let i = 0; i <= 120; i++) { const z = d * (-1.75 + 3.5 * i / 120); P.push([X(V1(z)), cy - z]); } pen.area(g, [[b.x, P[0][1]], ...P, [b.x, P[120][1]]], '#c3cad8'); pen.line(g, P, '#56657a', small ? 2 : 3);
      const f = z => { const q = s => Math.exp(-(((z - s * d) / (d * .3)) ** 2)); return (1 - p) * q(1) + p * q(-1); }, zx = X(.42), Q = []; for (let i = 0; i <= 120; i++) { const z = d * (-1.75 + 3.5 * i / 120); Q.push([zx + W * .34 * f(z), cy - z]); } g.globalAlpha = .4; pen.area(g, [[zx, Q[0][1]], ...Q, [zx, Q[120][1]]], C.blue); g.globalAlpha = 1; pen.line(g, Q, C.blue, small ? 2.2 : 3.4); g.restore();
      pen.text(g, '위쪽', b.x + b.w - (small ? 5 : 14), cy - d * 1.24, px(m), {al: 'right', halo: 3, c: C.soft}); pen.text(g, '아래쪽', b.x + b.w - (small ? 5 : 14), cy + d * 1.24, px(m), {al: 'right', halo: 3, c: C.soft}); pen.chip(g, '수소의 면', b.x + b.w - (small ? 5 : 14), cy, px(m), {al: 'right', c: '#56657a'});
      note(g, m, G, small ? '수소의 면을 멈춰 두고 본 그림. 1000억 배 느리게' : '수소의 면을 멈춰 두고 본 그림이에요. 오른쪽은 질소의 높이에 따른 위치 에너지(회색)와 확률(파랑). 1000억 배 느린 화면', small ? 'left' : 'right');
    },
    /* 첫 메이저: 높은 상태만 골라 빈 통에 넣는다 */
    maser(g, m, G) {
      const {small} = m, T = 9, N = 24, H = G.H - (small ? 20 : 34), cy = G.top + H * .5, X = u => G.x0 + G.W * u, x1 = .14, x2 = .24, x3 = .47, x4 = .6, x5 = .95, hh = H * (small ? .27 : .25), now = still ? 4 : m.t + 6;
      pen.box(g, X(0), cy - H * .16, X(x1) - X(0), H * .32, 6, '#56657a'); pen.text(g, small ? 'NH₃' : '암모니아', (X(0) + X(x1)) / 2, cy, small ? 13 : 16, {halo: 0, c: '#fff', w: 600});
      for (const s of [-1, 1]) pen.box(g, X(x2), cy + s * H * .1 - (s < 0 ? (small ? 8 : 14) : 0), X(x3) - X(x2), small ? 8 : 14, 4, '#b98a2c');
      pen.box(g, X(x4), cy - hh, X(x5) - X(x4), hh * 2, 10, '#fff'); const A = hh * .78 * (still ? 1 : key(m.t % 9, [[0, .1], [5, 1], [8.3, 1], [9, .1]])) * sin(now * TAU / 1.4); pen.line(g, curve(u => cy - A * sin(PI * u * 3), 0, 1, 90).map(([u, y]) => [X(x4) + (X(x5) - X(x4)) * u, y]), 'rgba(194,58,43,.55)', small ? 2.4 : 4);
      g.beginPath(); g.rect(X(x4), cy - hh, X(x5) - X(x4), hh * 2); g.strokeStyle = '#56657a'; g.lineWidth = small ? 4 : 7; g.stroke(); pen.line(g, [[X(x4), cy - (small ? 9 : 15)], [X(x4), cy + (small ? 9 : 15)]], '#fff', small ? 6 : 10);
      const r = small ? 4 : 7.5;
      for (let i = 0; i < N; i++) {
        const u = ((now / T * 2 + i / N + (i * 37 % 11) / 11 / N) % 1), up = i * 7 % 12 < 6, x = x1 + u * (x5 - x1 - .02), off = (i * 5 % 7 - 3) / 3 * H * .035, w = clamp((x - x2) / (x4 - .03 - x2), 0, 1);
        if (up) { const flip = x4 + .06 + (i * 3 % 8) / 8 * .22, y = cy + off * (1 - .5 * w); pen.ball(g, X(x), y, r, x < flip ? UP : LOW); if (x >= flip && x < flip + .05) { const q = (x - flip) / .05; g.globalAlpha = 1 - q; g.beginPath(); g.arc(X(x), y, r + (small ? 9 : 18) * q, 0, 7); g.strokeStyle = C.red; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; } }
        else { const s = i % 4 < 2 ? 1 : -1, y = cy + off + s * H * .34 * w ** 2; if (w < .75) { const hit = abs(y - cy) > H * .1 - r && x > x2 && x < x3; g.globalAlpha = clamp((.75 - w) * 5, 0, 1) * (hit ? .55 : 1); pen.ball(g, X(x), y, r, LOW); g.globalAlpha = 1; } }
      }
      pen.text(g, small ? '고르는 전극' : '높은 상태만 모으는 전극', X((x2 + x3) / 2), cy - H * .36, px(m), {halo: 3, c: '#7a5a12', w: 600}); pen.text(g, small ? '24 GHz 전파' : '빈 통 속의 24 GHz 전파', X((x4 + x5) / 2), cy - hh - (small ? 13 : 24), px(m), {halo: 3, c: C.red, w: 600});
      const yy = cy + H * .42; pen.dot(g, X(.02), yy, r, UP); pen.text(g, '높은 상태', X(.02) + r + 5, yy, px(m), {al: 'left', halo: 3, c: UPT}); const x6 = X(.02) + (small ? 84 : 150); pen.dot(g, x6, yy, r, LOW); pen.text(g, '낮은 상태', x6 + r + 5, yy, px(m), {al: 'left', halo: 3, c: LOW});
      note(g, m, G, small ? '크기와 빠르기는 실제와 달라요' : '분자의 크기와 빠르기, 전파의 진동은 보기 좋게 바꿨어요');
    },
    /* 바꿔 보기와 맞추기 */
    free(g, m, G, s) {
      const {small, ui} = m, D = max(.03, s.D), e = s.e, t = still ? M.period(D, e) / 2 : m.t * FS, h = G.H * .48, B = swing(g, m, {x: G.x0, y: G.top, w: G.W, h: h - (small ? 4 : 12)}, D, e, t, {lo: -2.35, k: .5}), R = {x: G.x0, y: G.top + h, w: G.W, h: G.H - h}, P = trace(g, m, R, D, e, t, 30, {xt: [0, 10, 20, 30]});
      if (ui.aim) { pen.line(g, [[P.x0, P.Y(.5)], [P.x1, P.Y(.5)]], AIM, small ? 2 : 3, [7, 5]); pen.text(g, '노란 점선까지만', P.x1, R.y + (small ? 9 : 16), px(m), {al: 'right', halo: 0, c: '#8a5f00', w: 600}); }
      else share(g, m, B, M.right(D, e, t), -1.62);
      pen.text(g, small ? '240조 배 느리게' : SLOW, P.x0, P.y1 + (small ? 28 : 42), small ? 13 : 14, {al: 'left', halo: 0, c: C.soft});
    },
  };
  const paint2 = (g, w, h, m) => { back(g, w, h); Z[m.ui.v || 'free'](g, m, geo(m), m.s); };
  const wOf = s => M.gap(s.D, s.e), tOf = s => M.period(s.D, s.e), mOf = s => M.most(s.D, s.e) * 100, S1 = {D: .1, e: 0};
  const hop = {
    k: '오가기', nick: '오가는 확률', s: {...S1}, b: {...S1}, act: 'D', cols: '1.1fr 1.1fr 1.15fr',
    n: {
      D: {i: 1, at: [0, 0], n: '이어 주는 세기 Δ', u: 'eV', d: 2, min: .05, max: .3, step: .05, c: LINK},
      e: {i: 1, at: [0, 1], n: '따로일 때의 차 ε', u: 'eV', d: 2, min: 0, max: .6, step: .05, c: DIFF, tag: () => ''},
      W: {at: [1, .5], n: '두 준위의 간격', u: 'eV', d: 2, c: UP, t: UPT, f: wOf, e: s => `2√(${tint(LINK, num(s.D, 2))}² + ${tint(DIFF, trim(s.e / 2, 3))}²)`},
      T: {at: [2, 0], n: '한 번 오가는 시간', u: 'fs', d: 1, c: C.blue, f: tOf, e: s => `h ÷ ${tint(UPT, num(wOf(s), 2) + ' eV')}`},
      M: {at: [2, 1], n: '오른쪽에 있을 확률', u: '%', d: 0, c: CLOUD, f: mOf, e: s => `가장 클 때 (${tint(LINK, num(2 * s.D, 2))} ÷ ${tint(UPT, num(wOf(s), 2))})²`},
    },
    l: [['D', 'W'], ['e', 'W'], ['W', 'T', '넓을수록 빨리'], ['W', 'M']],
    steps: [
      {
        k: '예상', h: '왼쪽 우물에 놓은 전자는<br>그 뒤에 어떻게 될까요?', p: '이번에는 전자를 왼쪽 우물에만 놓고 오른쪽 우물을 재빨리 가까이 가져와요. 사이의 벽은 전자가 넘을 수 없을 만큼 높아요.',
        s: {...S1}, b: {...S1}, act: 'D', show: [], fix: 1, ui: {v: 'start'}, ask: ['왼쪽에 그대로', '오른쪽에 갔다 온다', '반반으로 멈춘다'],
        a: {h: '오른쪽으로 갔다가<br>돌아오기를 되풀이해요', show: [], ui: {v: 'start', run: 1}, p: ['왼쪽에만 있는 모양은 에너지가 하나로 정해진 상태가 아니에요. 그래서 가만히 있지 못해요.', '맞아요. 벽을 넘지 않고도 통째로 옮겨 갔다가 돌아와요.', '반반이 되는 순간이 있지만 멈추지 않고 지나쳐요.']},
        go: '왜 오갈까요?',
      },
      {
        k: '풀기', h: '바늘이 반 바퀴 어긋나면<br>왼쪽이 오른쪽이 돼요', p: '왼쪽에만 있는 모양은 더한 모양과 뺀 모양을 반반 합친 것이에요. 뺀 모양은 에너지가 높아 바늘이 점점 앞서가요. 부호가 뒤집히면 왼쪽이 지워지고 오른쪽이 남아요.',
        s: {...S1}, b: {...S1}, act: 'D', show: ['W'], lit: ['D', 'W'], fix: 1, ui: {v: 'two'},
      },
      {
        k: '박자', h: '한 번 갔다 오는 데<br>h ÷ 2Δ만큼 걸려요', p: 'Δ = 0.10 eV면 간격이 0.20 eV라 20.7 fs마다 돌아와요. 오른쪽에 있을 확률은 sin² 모양이에요. 세게 이어질수록 빨리 오가요.',
        s: {...S1}, b: {...S1}, act: 'D', show: ['W', 'T'], lit: ['D', 'W', 'T'], fix: 1, ui: {v: 'beat'},
      },
      {
        k: '진자', h: '용수철로 이은 두 진자와<br>같은 셈이에요', p: '왼쪽 진자만 흔들면 흔들림이 오른쪽으로 옮겨 갔다가 돌아와요. 진자 둘에 나뉜 에너지의 몫이 바로 전자가 두 우물에 있을 확률과 같은 식이에요.',
        s: {...S1}, b: {...S1}, act: 'D', show: ['W', 'T'], lit: ['D', 'T'], fix: 1, ui: {v: 'pend'},
      },
      {
        k: '어긋남', h: '깊이가 다르면<br>다 옮겨 가지 못해요', p: '오른쪽을 더 깊게 했어요. 두 우물의 에너지가 어긋난 만큼 옮겨 가는 몫이 줄어요. ε가 2Δ면 절반까지, 4Δ면 20%까지만 가요.',
        s: {D: .1, e: .2}, b: {...S1}, act: 'e', show: ['W', 'T', 'M'], lit: ['e', 'W', 'M'], fix: 1, ui: {v: 'tilt'},
      },
      {
        k: '암모니아', h: '암모니아의 질소도<br>위아래를 오가요', p: '질소는 수소 셋의 면 위와 아래, 똑같은 두 우물을 가져요. 갈라진 간격은 약 0.0001 eV로 아주 좁아요. h로 나누면 1초에 약 239억 번, 약 24 GHz예요.',
        s: {...S1}, b: {...S1}, act: 'D', show: [], lit: [], fix: 1, ui: {v: 'nh3'},
      },
      {
        k: '메이저', h: '높은 상태만 골라 모으면<br>전파가 스스로 세져요', p: '1954년에 선보인 첫 메이저예요. 전극으로 암모니아의 높은 상태만 모아 빈 통에 넣으면, 낮은 상태로 내려오며 24 GHz 전파를 보태요. 레이저보다 먼저 나왔어요.',
        s: {...S1}, b: {...S1}, act: 'D', show: [], lit: [], fix: 1, ui: {v: 'maser'},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(tOf(s), 1)} fs마다<br>${num(mOf(s), 0)}%까지 옮겨 가요`, p: 'Δ를 키우면 우물이 가까워져요. ε를 키우면 오른쪽이 깊어져요. <b>P = Δ²/(Δ² + (ε/2)²) · sin²(√(Δ² + (ε/2)²) t/ħ)</b>',
        s: {D: .15, e: .2}, b: {...S1}, act: 'e', ui: {v: 'free'},
      },
      {
        k: '문제', tasks: [
          {
            h: '처음으로 모두 오른쪽에<br>있게 되는 때는?', p: '두 우물은 깊이가 같고 두 준위의 간격은 2Δ = 0.20 eV예요. 전자는 왼쪽에서 출발해요. h = 4.14 × 10⁻¹⁵ eV·s, 1 fs는 10⁻¹⁵초예요.',
            s: {...S1}, b: {...S1}, act: 'D', show: [], keep: 1, fix: 1, ui: {v: 'start'}, after: {v: 'beat'}, then: m => { m.t = 0; }, ask: ['약 10 fs', '약 21 fs', '약 41 fs'], ok: 0,
            yes: '맞았어요. 약 10 fs예요', yp: '한 번 갔다 오는 시간이 4.14 ÷ 0.20 = 20.7 fs예요. 오른쪽에 닿는 것은 그 절반인 10.3 fs예요.',
            why: ['', '그때는 이미 왼쪽으로 돌아와 있어요. 가는 데만 얼마나 걸릴까요?', 'h를 간격이 아니라 그 절반인 Δ로 나눈 값이에요. 두 바늘의 빠르기 차이는 간격이 정해요.'],
          },
          {
            h: '오른쪽을 더 깊게 하면<br>오가는 박자는?', p: 'Δ는 0.10 eV 그대로 두고 ε만 0에서 0.40 eV로 키워요. 옮겨 가는 몫은 20%로 줄어요.',
            s: {...S1}, b: {...S1}, act: 'e', show: [], keep: 1, fix: 1, ui: {v: 'start'}, after: {v: 'tilt', pair: 1}, then: m => { m.t = 0; }, ask: ['느려진다', '그대로다', '빨라진다'], ok: 2,
            yes: '맞았어요. 더 빨라져요', yp: '간격이 2√(0.1² + 0.2²) = 0.45 eV로 넓어져 20.7 fs가 9.2 fs로 줄어요. 적게 옮겨 가는 대신 자주 오가요.',
            why: ['적게 옮겨 간다고 느린 것은 아니에요. 박자는 두 준위의 간격이 정해요.', 'Δ가 같아도 간격은 달라져요. 간격에는 ε도 들어 있어요.', ''],
          },
          {
            h: '딱 절반까지만<br>옮겨 가게 맞추세요', p: 'Δ는 0.15 eV예요. 오른쪽에 있을 확률이 가장 클 때 노란 점선에 닿도록 ε를 고르세요.',
            s: {D: .15, e: 0}, b: {D: .15, e: 0}, act: 'e', show: [], lit: ['e'], fix: ['D'], ui: {v: 'free', aim: 1}, btn: '확인', ok: m => abs(mOf(m.s) - 50) < 3,
            yes: '맞았어요. 0.30 eV예요', yp: 'ε/2가 Δ와 같으면 Δ²/(Δ² + Δ²) = 1/2이에요. 그래서 ε = 2Δ = 0.30 eV예요.',
            no: ({s}) => (mOf(s) > 50 ? '점선을 넘어가요. 두 우물을 더 어긋나게 해 보세요.' : '점선까지 못 가요. 조금 덜 어긋나게 해 보세요.'),
          },
        ],
      },
    ],
    draw: paint2,
  };
  Flow.add('X55-02', {parts: [levels, hop]});
})();
