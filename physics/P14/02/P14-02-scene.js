/* P14-02 용수철의 위치 에너지: 축제 마당의 용수철 발사기. 왼쪽은 발사기를 크게 본 모습, 오른쪽은 100 g 공이 올라가는 높이 자.
   높이는 눌린 자리에서 잰다. 계산은 P14-02-model.js (g = 10 m/s², 용수철의 질량과 마찰 없음) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.P14_02;
  const {min, max, abs, round, PI, sin, cos} = Math;
  const LEN = C.green, STIFF = '#7b5a2e', PUSH = C.red, SP = C.plum, KE = C.orange, KET = C.orangeT, PE = C.blue, GREY = '#76838f', BALL = 0.1;
  const F = s => M.force(s.k, s.x / 100), E = s => M.energy(s.k, s.x / 100), H = s => M.height(s.k, s.x / 100, BALL);
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };

  /* ── 자리 ── */
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 22), W = x1 - x0, top = A.y0 + (small ? 0 : 6), yb = h - (small ? 14 : 34);
    const lw = small ? 116 : clamp(W * .28, 190, 226), tw = small ? 92 : clamp(W * .3, 190, 236), ch = yb - top - (small ? 4 : 14), z = ch / 41, gap = small ? 6 : 16;
    return {x0, x1, top, yb, lw, tw, ch, z, cx: x0 + lw * .53, B: top + ch - z * 2.4, L0: 26, bx: small ? x1 - 57 : x1 - tw * .36, kH: (yb - top - (small ? 14 : 24)) / 6.35, gx: x0 + lw + gap, gw: W - lw - tw - gap * 2};
  };

  /* ── 축제 마당 ── */
  const fair = (g, w, h, m, G) => {
    const {A, small} = m, {yb} = G, W = w - A.x0, X = k => A.x0 + W * k, q = small ? .5 : 1;
    pen.fade(g, 0, 0, w, yb, '#e3ecfb', '#fdf8f3');
    for (const [x, c] of [[.1, '#f3b8a8'], [.42, '#b9d3ef'], [.63, '#f5d99a']]) {
      const s = q * 1.25, a = X(x);
      g.save(); g.globalAlpha = .55;
      pen.box(g, a - 50 * s, yb - 62 * s, 100 * s, 62 * s, 2, '#fbf3e6');
      for (let i = 0; i < 8; i++) pen.area(g, [[a - 42 * s + i * 10.5 * s, yb - 108 * s], [a - 31.5 * s + i * 10.5 * s, yb - 108 * s], [a - 45 * s + (i + 1) * 15 * s - 15 * s + 0, yb - 62 * s], [a - 60 * s + i * 15 * s, yb - 62 * s]], i % 2 ? '#fffaf2' : c);
      g.restore();
    }
    /* 깃발 줄 */
    const yf = A.y0 + (small ? 6 : 8), P = k => [X(k), yf + (small ? 10 : 24) * sin(((k * 3) % 1) * PI)];
    pen.line(g, Array.from({length: 61}, (_, i) => P(i / 60)), 'rgba(120,130,150,.5)', 1.4);
    for (let i = 0; i < 24; i++) { const [a, b] = P((i + .5) / 24), s = small ? 5 : 10; pen.area(g, [[a - s * .7, b], [a + s * .7, b], [a, b + s * 1.3]], ['#f2a08f', '#f4cf7a', '#9cc8e8', '#b7dba5'][i % 4]); }
    pen.fade(g, 0, yb, w, h - yb, '#d9c7a4', '#cbb68e');
    g.fillStyle = '#b89f74'; g.fillRect(0, yb, w, small ? 2 : 3);
    if (A.x0) {
      const s = g.createLinearGradient(A.x0 - 60, 0, A.x0 + 20, 0);
      s.addColorStop(0, 'rgba(252,252,254,1)'); s.addColorStop(1, 'rgba(252,252,254,0)');
      g.fillStyle = '#fcfcfe'; g.fillRect(0, 0, A.x0 - 59, h);
      g.fillStyle = s; g.fillRect(A.x0 - 60, 0, 80, h);
    }
  };
  const kid = (g, x, gy, s, up) => {
    const L = (a, b, c, wd) => pen.line(g, [[x + a[0] * s, gy - a[1] * s], [x + b[0] * s, gy - b[1] * s]], c, wd * s);
    L([-.1, .02], [-.05, .36], '#34506e', .11); L([.1, .02], [.05, .36], '#34506e', .11);
    L([-.08, .64], [up ? -.24 : -.2, up ? .9 : .5], '#f0c39c', .08); L([.08, .64], [up ? .24 : .2, up ? .9 : .5], '#f0c39c', .08);
    pen.box(g, x - .14 * s, gy - .68 * s, .28 * s, .36 * s, .08 * s, '#5aa9dc');
    pen.dot(g, x, gy - .79 * s, .11 * s, '#f0c39c');
    g.beginPath(); g.arc(x, gy - .81 * s, .115 * s, PI, 0); g.fillStyle = '#4b3526'; g.fill();
  };
  /* 용수철: (x, 아래 y1) 에서 위 y2 까지. 누워 있는 것은 side = 1 */
  const spring = (g, a, y1, y2, r, n, wd, c, side) => {
    const P = (u, v) => (side ? [u, a + v] : [a + v, u]), N = n * 2, D = (y2 - y1) / N;
    for (let i = 0; i < N; i++) if (i % 2) pen.line(g, [P(y1 + D * i, r), P(y1 + D * (i + 1), -r)], '#8d98a4', wd * .8);
    for (let i = 0; i < N; i++) if (!(i % 2)) { const p = [P(y1 + D * i, -r), P(y1 + D * (i + 1), r)]; pen.line(g, p, '#5f6b78', wd * 1.35); pen.line(g, p, c, wd); }
  };
  const glow = k => `rgb(${[0, 1, 2].map(i => round(mix([176, 188, 200][i], [190, 78, 176][i], clamp(k, 0, 1)))).join()})`;

  /* 크게 본 발사기: c 는 지금 눌린 길이(cm), up 은 공이 판에서 떠오른 높이(cm) */
  const launcher = (g, m, G, c, up, o = {}) => {
    const {small, fs, s, ui} = m, {cx, B, z, L0, x0, lw, top, ch} = G, plate = B - (L0 - c) * z, r0 = B - L0 * z, hw = 4.3 * z, br = 3.3 * z, by = plate - br - 1.1 * z - up * z;
    card(g, x0, top, lw, ch);
    g.save(); g.beginPath(); g.roundRect(x0, top, lw, ch, 12); g.clip();
    /* 받침과 통 */
    pen.box(g, cx - 7 * z, B, 14 * z, 2.4 * z, 3, '#6d5a48');
    g.fillStyle = 'rgba(190,212,235,.3)'; g.fillRect(cx - hw, B - 31 * z, hw * 2, 31 * z);
    spring(g, cx, B, plate + .8 * z, 3.4 * z, 7, max(2, z * .46), glow(M.energy(s.k, c / 100) / 5));
    pen.box(g, cx - hw + 1, plate - .9 * z, hw * 2 - 2, 1.8 * z, 3, '#4f5c69');
    pen.ball(g, cx, by, br, '#f0a33a');
    for (const q of [-1, 1]) pen.line(g, [[cx + q * hw, B], [cx + q * hw, B - 31 * z]], '#9fb4c8', small ? 2 : 3);
    /* 손잡이 막대와 손잡이가 오가는 홈 */
    pen.line(g, [[cx + 7.9 * z, r0], [cx + 7.9 * z, B - 5.5 * z]], '#dfe5ec', max(3, z * .55));
    pen.line(g, [[cx + hw - 2, plate], [cx + 7.6 * z, plate]], '#4f5c69', max(3, z * .7));
    if (!ui.k) pen.dot(g, cx + 7.8 * z, plate, z * 1.25, '#c8402f');
    /* 원래 길이와 눌린 길이 */
    const rx = cx - hw - (small ? 8 : 17);
    pen.line(g, [[rx - (small ? 7 : 14), r0], [cx + hw + 3 * z, r0]], '#8b97a2', small ? 1.4 : 1.8, [5, 4]);
    if (o.rule !== 0) for (let i = 0; i <= 20; i += 5) pen.line(g, [[cx - hw, r0 + i * z], [cx - hw - (small ? 4 : 7), r0 + i * z]], '#8b97a2', 1.4);
    if (c > .4) {
      pen.span(g, rx, r0, rx, plate, LEN, small ? 2.2 : 3.2, small ? 4 : 6);
      if (o.x !== 0) pen.chip(g, `${num(c)} cm`, x0 + 5, min((r0 + plate) / 2, plate - 8), small ? 13 : fs, {al: 'left', c: LEN});
    }
    g.restore();
    /* 용수철이 공을 미는 힘 */
    if (o.f && c > .3 && up < .01) {
      const f = M.force(s.k, c / 100), l = f * .3 * z;
      pen.arrow(g, cx, by, cx, by - l - br * .6, PUSH, small ? 4 : 7);
      pen.chip(g, `${num(M.force(s.k, +num(c) / 100))} N`, cx + (small ? 7 : 13), by - l - (small ? 2 : 4), fs, {al: 'left', c: PUSH, W: m.w});
    }
    return {plate, r0, by};
  };

  /* 힘–길이 그래프. c 는 지금 눌린 길이(cm) */
  const chart = (g, m, G, c, o) => {
    const {small, s, b, ui} = m, {gx, gw, top} = G, gh = small ? min(G.ch, 172) : min(G.ch * .82, 330), px = small ? 13 : 15, l = small ? 26 : 44, pt = small ? 26 : 42, pb = small ? 33 : 50;
    card(g, gx, top, gw, gh);
    const X = v => gx + l + (gw - l - (small ? 14 : 26)) * v / 20, Y = f => top + gh - pb - (gh - pt - pb) * f / 60, fx = v => s.k * v / 100;
    pen.text(g, '힘 (N)', gx + (small ? 7 : 12), top + (small ? 12 : 20), px, {al: 'left', halo: 0, c: PUSH, w: 600});
    pen.text(g, '누른 길이 (cm)', gx + gw - (small ? 7 : 14), top + gh - (small ? 9 : 14), px, {al: 'right', halo: 0, c: LEN, w: 600});
    for (const f of [20, 40, 60]) { pen.line(g, [[X(0), Y(f)], [X(20), Y(f)]], '#e8edf2', 1.2); pen.text(g, `${f}`, X(0) - (small ? 5 : 8), Y(f), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const v of [10, 20]) pen.text(g, `${v}`, X(v), Y(0) + (small ? 10 : 15), px, {halo: 0, c: C.soft});
    const tri = (v, col, k = s.k) => pen.area(g, [[X(0), Y(0)], [X(v), Y(0)], [X(v), Y(k * v / 100)]], col);
    if (o.two && (b.x !== s.x || b.k !== s.k)) { tri(b.x, 'rgba(120,132,145,.3)', b.k); pen.line(g, [[X(0), Y(0)], [X(b.x), Y(b.k * b.x / 100)], [X(b.x), Y(0)]], '#8b97a2', 1.6); }
    if (o.fill) tri(c, 'rgba(160,58,148,.3)');
    if (o.tile) {
      /* 처음 삼각형으로 채우기: 2배면 네 개 */
      const n = round(s.x / b.x), d = b.x, P = (i, j) => [X(i * d), Y(fx(d) * j)];
      let k = 0;
      const list = [];
      for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { list.push([P(i, j), P(i + 1, j), P(i + 1, j + 1)]); if (j < i) list.push([P(i, j), P(i, j + 1), P(i + 1, j + 1)]); }
      const on = still ? 99 : 1 + (m.t % 6.5) / .8;
      for (const p of list) {
        if (k++ >= on) break;
        const a = p.reduce((v, q) => [v[0] + q[0] / 3, v[1] + q[1] / 3], [0, 0]), sh = p.map(q => [mix(q[0], a[0], .05), mix(q[1], a[1], .05)]);
        pen.area(g, sh, k === 1 ? 'rgba(120,132,145,.55)' : ['', '', 'rgba(160,58,148,.42)', 'rgba(160,58,148,.6)', 'rgba(160,58,148,.42)'][k] || 'rgba(160,58,148,.4)');
        if (gw > 120) pen.text(g, `${trim(E(b))} J`, a[0], a[1], small ? 13 : 16, {c: '#fff', halo: 3, hc: 'rgba(110,40,105,.6)', w: 600});
      }
    }
    if (o.avg) {
      const f = F(s) / 2;
      g.fillStyle = 'rgba(224,112,28,.22)'; g.fillRect(X(0), Y(f), X(s.x) - X(0), Y(0) - Y(f));
      pen.line(g, [[X(0), Y(f)], [X(s.x), Y(f)]], KET, small ? 2 : 3, [6, 5]);
      pen.chip(g, `평균 ${num(f)} N`, X(small ? 1 : 1.2), Y(f) - (small ? 14 : 22), small ? 13 : 16, {al: 'left', c: KET});
    }
    pen.line(g, [[X(0), Y(62)], [X(0), Y(0)], [X(20.6), Y(0)]], '#8b97a2', 1.8);
    pen.line(g, [[X(0), Y(0)], [X(20), Y(min(60, fx(20)))]], 'rgba(194,58,43,.25)', small ? 2 : 3);
    pen.line(g, [[X(0), Y(0)], [X(c), Y(fx(c))]], PUSH, small ? 3 : 4.6);
    pen.dot(g, X(c), Y(fx(c)), small ? 4.4 : 7, PUSH);
    if (o.fill && c > 4) { const e = M.energy(s.k, c / 100), big = X(c) - X(0) > (small ? 66 : 96) && Y(0) - Y(fx(c)) > (small ? 40 : 60); pen.chip(g, `${trim(e, 2)} J`, big ? X(c * .7) : X(c * .5), big ? Y(fx(c) * .24) : Y(fx(c)) - (small ? 16 : 24), small ? 13 : 17, {c: SP}); }
  };

  /* 높이 자: 눌린 자리에서 잰 높이(m). bell 은 종의 높이 */
  const tower = (g, m, G, y, o) => {
    const {small, w, fs} = m, {bx, yb, kH} = G, hw = small ? 12 : 25, Y = v => yb - (small ? 7 : 12) - v * kH, top = Y(6.2);
    pen.box(g, bx - hw - (small ? 2 : 4), top, hw * 2 + (small ? 4 : 8), yb - top, small ? 4 : 8, '#b9553f');
    pen.box(g, bx - hw, top + (small ? 2 : 4), hw * 2, yb - top - (small ? 2 : 4), small ? 3 : 6, '#fff6e6');
    pen.box(g, bx - (small ? 3.4 : 6), top + 6, small ? 6.8 : 12, yb - top - 8, 3, '#ead9ba');
    for (let v = 0; v <= 6; v += .5) { const big = v % 1 === 0; for (const q of [-1, 1]) pen.line(g, [[bx + q * hw, Y(v)], [bx + q * (hw - (big ? hw * .42 : hw * .25)), Y(v)]], '#8a6a46', big ? 2 : 1.2); if (big && v) pen.text(g, small ? `${v}` : `${v} m`, bx - hw - (small ? 5 : 11), Y(v), small ? 13 : 15, {al: 'right', c: '#6b4d2c', w: 600, halo: 4}); }
    /* 바닥의 작은 발사기 */
    pen.box(g, bx - (small ? 8 : 15), yb - (small ? 7 : 12), small ? 16 : 30, small ? 7 : 12, 2, '#6d5a48');
    if (o.bell) {
      const b = Y(o.bell) - (small ? 5 : 9), r = small ? 9 : 16, ring = o.ring && !still ? sin(m.t * 40) * .12 : 0;
      g.save(); g.translate(bx, b - r * 1.5); g.rotate(ring);
      pen.line(g, [[-r * 1.9, -1], [r * 1.9, -1]], '#7b5a2e', small ? 2.4 : 4);
      g.beginPath(); g.moveTo(-r, r * 1.35); g.quadraticCurveTo(-r * .8, 0, 0, 0); g.quadraticCurveTo(r * .8, 0, r, r * 1.35); g.closePath(); g.fillStyle = '#e9b93c'; g.fill();
      pen.line(g, [[-r * 1.1, r * 1.35], [r * 1.1, r * 1.35]], '#c2932a', small ? 2 : 3.4);
      g.restore();
      if (!(small && o.done)) pen.chip(g, `종 ${trim(o.bell, 2)} m`, bx - hw - (small ? 20 : 48), Y(o.bell), fs, {al: 'right', c: '#8a6410', W: w});
    }
    if (o.ghost) { const v = o.ghost; pen.line(g, [[bx - hw, Y(v)], [bx + hw + (small ? 4 : 10), Y(v)]], GREY, small ? 2 : 3); pen.dot(g, bx, Y(v), small ? 5 : 9, 'rgba(120,132,145,.75)'); pen.chip(g, `${trim(v, 2)} m`, bx + hw + (small ? 4 : 10), Y(v) + (o.near ? (small ? 12 : 16) : 0), fs, {al: 'left', c: GREY, W: w}); }
    if (o.peak) { const v = o.peak; pen.line(g, [[bx - hw, Y(v)], [bx + hw + (small ? 4 : 10), Y(v)]], PE, small ? 2.4 : 4); pen.chip(g, `${trim(v, 2)} m`, bx + hw + (small ? 4 : 10), Y(v) - (o.near ? (small ? 12 : 16) : 0), fs + (small ? 0 : 2), {al: 'left', c: PE, W: w}); }
    pen.ball(g, bx, Y(max(0, y)), small ? 5.4 : 10, '#f0a33a');
  };
  /* 에너지 기둥: 용수철 · 빠르기 · 높이를 더하면 언제나 처음 저장한 에너지 */
  const column = (g, m, G, q, all) => {
    const {small} = m, {gx, gw, top} = G, gh = small ? min(G.ch, 172) : min(G.ch * .82, 330), px = small ? 13 : 15, bw = small ? 26 : 50, x = gx + (small ? 9 : 22), y1 = top + gh - (small ? 9 : 20), k = (gh - (small ? 18 : 40)) / all;
    card(g, gx, top, gw, gh);
    pen.box(g, x - 2, y1 - all * k - 2, bw + 4, all * k + 4, 5, '#e9eef3');
    let y = y1;
    for (const [v, c] of [[q.sp, SP], [q.ke, KE], [q.pe, PE]]) { const d = v * k; if (d > .3) { g.fillStyle = c; g.fillRect(x, y - d, bw, d); } y -= d; }
    [['높이', q.pe, PE, PE], ['빠르기', q.ke, KE, KET], ['용수철', q.sp, SP, SP]].forEach(([t, v, c, tc], i) => {
      const Y = top + gh * (.2 + i * .2), X = x + bw + (small ? 9 : 20);
      pen.box(g, X, Y - (small ? 4.5 : 6), small ? 9 : 12, small ? 9 : 12, 2.5, c);
      pen.text(g, t, X + (small ? 13 : 19), Y, px, {al: 'left', halo: 0});
      pen.text(g, `${num(v, 1)} J`, gx + gw - (small ? 7 : 16), Y, px, {al: 'right', halo: 0, w: 600, c: tc});
    });
    const Y = top + gh * .8, X = x + bw + (small ? 9 : 20);
    pen.line(g, [[X, top + gh * .69], [gx + gw - (small ? 7 : 16), top + gh * .69]], C.line, 1.5);
    pen.text(g, '합', X + (small ? 13 : 19), Y, px, {al: 'left', halo: 0});
    pen.text(g, `${num(all, 1)} J`, gx + gw - (small ? 7 : 16), Y, px, {al: 'right', halo: 0, w: 600});
  };

  /* 수레가 용수철에 부딪치기: 2 kg, 200 N/m */
  const bumper = (g, w, h, m) => {
    const {A, small, fs, ui} = m, x0 = A.x0 + (small ? 8 : 20), x1 = w - (small ? 20 : 46), z = small ? 3.6 : clamp((x1 - x0) / 104, 5.6, 7.4), H = h - A.y0;
    pen.fade(g, 0, 0, w, h, '#edf3fa', '#fbfcfe');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 90, 0, A.x0 + 10, 0); s.addColorStop(0, 'rgba(252,252,254,1)'); s.addColorStop(1, 'rgba(252,252,254,0)'); g.fillStyle = '#fcfcfe'; g.fillRect(0, 0, A.x0 - 89, h); g.fillStyle = s; g.fillRect(A.x0 - 90, 0, 100, h); }
    const go = ui.cart === 2, T = small ? 4.6 : 4.6;
    [[1, 10, GREY, .47, 1], [2, 20, '#2f8f8a', .92, go]].forEach(([v, d, c, ky, ok]) => {
      const yb = A.y0 + H * ky, wall = x1, L0 = 30, tip = wall - L0 * z, D = 26 * z, w0 = Math.sqrt(200 / 2);
      pen.box(g, x0 - 6, yb, x1 - x0 + (small ? 16 : 40), small ? 5 : 9, 3, '#c4ced8');
      pen.box(g, wall, yb - 21 * z, small ? 12 : 24, 21 * z, 3, '#8d99a6');
      /* t = 0 에 용수철에 닿는다. 용수철에 닿은 뒤는 단진동의 4분의 1 */
      const free = 1.5, slow = 7, t = still ? 99 : ok ? m.t % T : 0, e = t - free * (v === 1 ? 1 : .6), q = min(PI / 2, max(0, e) * w0 / slow), press = ok ? d * sin(q) : 0;
      const nose = ok ? (e < 0 ? tip + e * v * (small ? 58 : 110) : tip + press * z) : tip - (small ? 60 : 150), wx = Math.max(x0 + D * .1 + D, nose);
      const pl = tip + press * z;
      spring(g, yb - 8.5 * z, wall, pl + 1.2 * z, 4 * z, 7, max(1.8, z * .46), glow(press / 22), 1);
      pen.box(g, pl, yb - 14 * z, 1.6 * z, 11 * z, 2, '#4f5c69');
      const nx = min(wx, pl);
      pen.box(g, nx - D, yb - 14 * z, D, 9.6 * z, small ? 3 : 6, c);
      pen.box(g, nx - D + 3 * z, yb - 21 * z, D - 9 * z, 7 * z, small ? 2 : 4, '#d9b27c');
      pen.line(g, [[nx - D + 3 * z, yb - 17.5 * z], [nx - 6 * z, yb - 17.5 * z]], '#b98f57', 1.6);
      for (const k of [.24, .78]) { pen.dot(g, nx - D * k, yb - 2.9 * z, 2.9 * z, '#2b3640'); pen.dot(g, nx - D * k, yb - 2.9 * z, 1.1 * z, '#dbe3ea'); }
      pen.text(g, '2 kg', nx - D * .52, yb - 9.2 * z, small ? 13 : 16, {halo: 0, c: '#fff', w: 600});
      if (nx < tip - 4) { pen.arrow(g, nx + 3, yb - 9 * z, nx + 3 + v * (small ? 17 : 38), yb - 9 * z, KE, small ? 3.6 : 6); }
      pen.chip(g, `${v} m/s`, x0 + (small ? 2 : 4), yb - (small ? 21 : 24) * z + (small ? 0 : 6), fs, {al: 'left', c: KET, W: w});
      if (ok && q >= PI / 2 - .02 || (ok && v === 1 && !go)) {
        const y = yb - 23.5 * z;
        pen.line(g, [[tip, y + 3], [tip, yb - 2]], '#8b97a2', 1.5, [4, 4]);
        pen.span(g, tip, y, tip + d * z, y, LEN, small ? 2.2 : 3.4, small ? 4 : 6);
        pen.chip(g, `${d} cm`, tip + d * z / 2, y - (small ? 13 : 20), fs, {c: LEN, W: w});
      }
    });
  };

  /* 때: 누르고 있기 → 용수철이 펴지기(아주 느리게) → 날기 → 꼭대기에서 잠깐 */
  const HOLD = .9, OPEN = 1.1, FLY = .62, REST = 1.3;
  const phase = (m, once) => {
    const {s, mem} = m, key = s.x + ',' + s.k;
    if (mem.key !== key) { mem.key = key; mem.S = M.shot(s.k, s.x / 100, BALL); }
    const S = mem.S, up = (S.T - S.t1) / FLY, all = HOLD + OPEN + up + REST;
    if (still) return {y: S.H, u: 9, S, all};
    const t = once ? m.t : m.t % all;
    if (t < HOLD) return {y: 0, S, all, held: 1};
    if (t < HOLD + OPEN) return {y: S.y((t - HOLD) / OPEN * S.t1), S, all, slow: 1};
    return {y: t < HOLD + OPEN + up ? S.y(S.t1 + (t - HOLD - OPEN) * FLY) : S.H, S, all, top: t >= HOLD + OPEN + up};
  };

  const X = {
    s: {x: 20, k: 200}, b: {x: 20, k: 200}, act: 'x', cols: '1.05fr 1fr 1.25fr 1.05fr',
    n: {
      x: {i: 1, at: [0, 0], n: '누른 길이', u: 'cm', min: 5, max: 20, step: 1, x0: 0, c: LEN},
      k: {i: 1, at: [0, 1], n: '용수철 상수', u: 'N/m', min: 100, max: 300, step: 50, x0: 0, c: STIFF},
      F: {at: [1, 1], n: '놓기 직전의 힘', u: 'N', c: PUSH, f: F, e: s => `${tint(STIFF, num(s.k) + ' N/m')} × ${tint(LEN, trim(s.x / 100, 2) + ' m')}`},
      E: {at: [2, .5], n: '저장된 에너지', u: 'J', d: 2, fmt: v => trim(v, 2), c: SP, f: E, e: s => `½ × ${tint(PUSH, num(F(s)) + ' N')} × ${tint(LEN, trim(s.x / 100, 2) + ' m')}`},
      H: {at: [3, .5], n: '올라간 높이', u: 'm', d: 2, fmt: v => trim(v, 2), c: PE, f: H, e: s => `${tint(SP, trim(E(s), 2) + ' J')} ÷ 무게 1 N`},
    },
    l: [['x', 'E', '누르며 움직인 거리'], ['x', 'F'], ['k', 'F'], ['F', 'E', '평균은 절반'], ['E', 'H', '모두 높이로']],
    steps: [
      {
        k: '예상', h: '2배 깊이 누르면<br>공은 몇 배 높이 올라갈까요?', p: '용수철 발사기를 10 cm 누르고 놓았더니 100 g 공이 1 m 올라갔어요. 20 cm 누르고 놓으면 몇 m 올라갈까요?',
        s: {x: 20, k: 200}, b: {x: 10, k: 200}, show: [], fix: 1, ui: {hold: 1, ghost: 1}, ask: ['2배인 2 m', '3배인 3 m', '4배인 4 m'],
        a: {h: '4배인 4 m까지<br>올라가요', show: ['H'], ui: {fly: 1, ghost: 1}, p: ['누른 길이에 비례할 것 같지요. 그런데 용수철은 깊이 누를수록 더 세게 밀기까지 해요.', '2배보다 많다고 본 것은 맞아요. 실제로는 4배예요.', '맞아요. 누른 길이의 제곱에 비례해요. 왜 그런지 하나씩 볼까요?']},
        go: '왜 4배일까요?',
      },
      {
        k: '힘', h: '깊이 누를수록<br>용수철이 더 세게 밀어요', p: '이 용수철은 1 cm 눌릴 때마다 2 N씩 세져요. 10 cm면 20 N, 20 cm면 40 N이에요. 당겨서 늘일 때도 같아요. <b>F = kx</b>',
        s: {x: 20, k: 200}, show: ['F'], lit: ['x', 'k', 'F'], fix: 1, ui: {press: 1, g: 1},
      },
      {
        k: '평균 힘', h: '0부터 고르게 세지니<br>평균은 절반이에요', p: '처음에는 힘이 거의 들지 않고 마지막에 40 N이 들어요. 20 N으로 내내 누른 것과 같아요. 주황 네모와 빨간 선 아래 세모는 넓이가 같지요.',
        s: {x: 20, k: 200}, show: ['F'], lit: ['x', 'F'], fix: 1, ui: {hold: 1, g: 1, avg: 1},
      },
      {
        k: '저장', h: '누르느라 한 일이<br>용수철에 쌓여요', p: '한 일은 힘 그래프 아래의 넓이예요. 평균 20 N으로 0.2 m를 눌렀으니 20 × 0.2 = 4 J이에요. 이 에너지를 <b>탄성력에 의한 위치 에너지</b>라고 해요.',
        s: {x: 20, k: 200}, show: ['F', 'E'], lit: ['x', 'F', 'E'], fix: 1, ui: {press: 1, g: 1, fill: 1},
      },
      {
        k: '2배', h: '길이가 2배면<br>세모가 네 개 들어가요', p: '20 cm를 누르면 가로(길이)도 2배, 세로(힘)도 2배예요. 10 cm일 때의 1 J짜리 세모가 네 개 들어가니 4 J이에요. <b>½kx²</b>',
        s: {x: 20, k: 200}, b: {x: 10, k: 200}, show: ['F', 'E'], lit: ['x', 'F', 'E'], fix: 1, ui: {hold: 1, g: 1, tile: 1},
      },
      {
        k: '합치기', h: '놓으면 쌓인 에너지가<br>모두 높이로 바뀌어요', p: '용수철 → 빠르기 → 높이로 모습이 바뀌는 동안 합은 내내 4 J이에요. 무게 1 N인 공은 4 J로 4 m 올라가요. 용수철이 펴지는 순간은 아주 느리게 보여 줘요.',
        s: {x: 20, k: 200}, fix: 1, ui: {fly: 1, bar: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, b}) => (s.k === b.k && s.x !== b.x ? `${trim(s.x / b.x, 1)}배 깊이 누르면<br>${trim(H(s) / H(b), 2)}배 높이 올라가요` : `${num(s.x)} cm 누르면<br>${trim(H(s), 2)} m 올라가요`), p: '발사기의 손잡이를 아래로 끌어 용수철을 눌러 보세요. 용수철 상수가 클수록 단단한 용수철이에요. <b>½kx² = mgh</b>',
        s: {x: 15, k: 200}, b: {x: 10, k: 200}, ui: {fly: 1, g: 1, fill: 1, two: 1, ghost: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '15 cm 눌러 30 N이 된<br>용수철에 쌓인 에너지는?', p: '용수철 상수는 200 N/m예요. 손으로 누른 채 가만히 있어요.',
            s: {x: 15, k: 200}, b: {x: 15, k: 200}, show: ['F'], fix: 1, ui: {hold: 1, g: 1}, after: {fill: 1}, ask: ['2.25 J', '4.5 J', '30 J'], ok: 0,
            yes: '맞았어요. 2.25 J이에요', yp: '평균 힘은 30 N의 절반인 15 N이에요. 15 × 0.15 = 2.25 J이에요. ½ × 200 × 0.15²으로 구해도 같아요.',
            why: ['', '처음부터 끝까지 30 N으로 눌렀다고 본 값이에요. 누르기 시작할 때의 힘은 0이었어요.', '힘의 크기를 그대로 적은 값이에요. 에너지는 힘에 움직인 거리를 곱해요.'],
          },
          {
            h: '2배 단단한 용수철을 똑같이<br>누르면 몇 배 올라갈까요?', p: '용수철 상수를 150 N/m에서 300 N/m로 바꿔요. 누른 길이는 둘 다 10 cm예요.',
            s: {x: 10, k: 300}, b: {x: 10, k: 150}, act: 'k', show: [], fix: 1, ui: {hold: 1, ghost: 1}, after: {hold: 0, fly: 1, g: 1, fill: 1, two: 1}, then: m => { m.t = 0; }, ask: ['그대로', '2배', '4배'], ok: 1,
            yes: '맞았어요. 2배예요', yp: '같은 길이를 누르니 힘만 2배예요. 넓이도 2배, 높이도 0.75 m에서 1.5 m로 2배가 돼요.',
            why: ['같은 길이를 눌러도 단단한 용수철은 힘이 더 들어요.', '', '4배가 되는 것은 누른 길이가 2배일 때예요. 이번에는 길이가 그대로예요.'],
          },
          {
            h: '수레가 2배 빠르게 부딪치면<br>용수철은 몇 cm 눌릴까요?', p: '2 kg 수레가 1 m/s로 부딪쳐 용수철을 10 cm 누르고 멈췄어요. 이번에는 2 m/s로 부딪쳐요. 마찰은 없어요.',
            s: {x: 10, k: 200}, b: {x: 10, k: 200}, show: [], lit: [], keep: 1, fix: 1, ui: {cart: 1}, after: {cart: 2}, then: m => { m.t = 0; }, ask: ['14 cm', '20 cm', '40 cm'], ok: 1,
            yes: '맞았어요. 20 cm예요', yp: '운동 에너지는 1 J에서 4 J로 4배가 돼요. 용수철에 쌓이는 에너지도 길이의 제곱에 비례하니 길이는 2배면 4배를 다 담아요. <b>½mv² = ½kx²</b>',
            why: ['에너지가 2배일 때의 값이에요. 속력이 2배면 운동 에너지는 몇 배일까요?', '', '에너지가 4배인 것은 맞아요. 용수철도 2배만 눌리면 4배를 담지 않을까요?'],
          },
          {
            h: '2.25 m 높이의 종에<br>공이 딱 닿게 하세요', p: '용수철 상수는 200 N/m, 공의 무게는 1 N이에요. 누를 길이를 정하고 놓아 보세요.',
            s: {x: 8, k: 200}, b: {x: 8, k: 200}, show: [], fix: ['k'], ui: {k: 1, bell: 2.25, wait: 1}, btn: '놓기', throw: m => { m.t = HOLD - .1; const p = phase(m, 1); return OPEN + (p.S.T - p.S.t1) / FLY + .3; }, after: {g: 1, fill: 1, ring: 1, wait: 0},
            ok: m => m.s.x === 15, yes: '맞았어요. 15 cm예요', yp: '2.25 m 올리려면 2.25 J이 필요해요. ½ × 200 × x² = 2.25에서 x² = 0.0225, x = 0.15 m예요. 10 cm일 때의 1.5배라서 1.5 × 1.5 = 2.25배지요.',
            no: ({s}) => (s.x < 15 ? `${trim(H(s), 2)} m까지만 올라갔어요. 더 깊이 눌러 보세요.` : `${trim(H(s), 2)} m까지 갈 힘이라 종을 너무 세게 쳤어요. 조금 얕게 눌러 보세요.`),
          },
        ],
      },
    ],
    touch(m) { m.t = 0; },
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo(m);
      return [{id: 'x', x: G.cx + 7.9 * G.z, y: G.B - (G.L0 - m.s.x) * G.z, r: 34}];
    },
    pull(m, id, x, y) { const G = geo(m); m.set({x: clamp(round((y - G.B) / G.z + G.L0), 5, 20)}, 'x'); m.t = 0; },
    drop(m) { m.t = HOLD - .15; },
    draw(g, w, h, m) {
      const {s, b, ui, small} = m;
      if (ui.cart) return bumper(g, w, h, m);
      const G = geo(m), x = s.x / 100;
      fair(g, w, h, m, G);
      const grip = m.hold || ui.hold || ui.wait === 1, once = ui.bell && ui.wait === 0;
      const P = ui.fly || once ? phase(m, once) : {y: 0}, y = grip ? 0 : P.y;
      const c = ui.press ? s.x * (still ? 1 : (q => q * q * (3 - 2 * q))(min(1, m.t % 4.6 / 2.6))) : max(0, s.x - y * 100);
      /* 넓은 화면에서 그래프가 없으면 발사기 옆을 비워 둔다 */
      const T = {ghost: ui.ghost ? H(b) : 0, bell: ui.bell && min(ui.bell, 9), peak: (ui.fly && (P.top || ui.two)) || (once && P.top) || still && ui.fly ? H(s) : 0};
      if (ui.bell && y > ui.bell) P.hit = 1;
      T.near = T.ghost && T.peak && abs(T.ghost - T.peak) * G.kH < (small ? 24 : 32);
      if (T.near && T.ghost === T.peak) T.ghost = 0;
      T.done = ui.ring;
      T.ring = ui.ring || (once && y >= ui.bell - .01);
      if (T.near && T.peak < T.ghost) { const q = T.near; T.near = 0; T.flip = q; }
      const kx = small ? G.bx - 34 : G.bx - 92;
      if (!small || !(ui.g || ui.bar)) kid(g, kx - (small ? 10 : ui.bell ? 24 : 0), G.yb, 1.35 * G.kH, P.top && (!ui.bell || T.ring));
      tower(g, m, G, ui.bell ? min(y, ui.bell) : y, T);
      launcher(g, m, G, c, max(0, y - x) * 100, {f: !!ui.g && !ui.fly && !once, x: 1});
      if (P.slow) pen.chip(g, '느린 화면', G.x0 + G.lw / 2, G.top + (small ? 13 : 20), small ? 13 : 14, {c: C.soft});
      if (ui.g) chart(g, m, G, ui.fly || once ? s.x : c, ui);
      if (ui.bar) column(g, m, G, M.share(s.k, x, BALL, y), E(s));
      for (const k of X.knobs(m)) pen.knob(g, k.x, k.y, LEN, 'y', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };
  Flow.add('P14-02', X);
})();
