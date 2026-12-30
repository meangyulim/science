/* G1-08 구르는 운동: 빗면을 굴러 내려오는 공 · 원판 · 고리, 미끄러지다가 구르기 시작하는 볼링공. 계산은 G1-08-model.js (g = 10 m/s²)
   빗면은 길이 4 m, 물체는 1 kg 이다. 물체는 빗면보다 크게 그린다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G1_08;
  const {min, max, abs, round, PI, sin, cos, asin, sqrt, hypot} = Math;
  const GO = C.blue, SPIN = C.orange, SPINT = C.orangeT, EN = C.green, VEL = C.plum, HGT = '#46596a', GREY = '#76838f';
  const NAME = ['공', '원판', '고리', '얼음'], COL = ['#d8483a', '#b07b3a', '#56697b', '#4aa3c7'], SHARE = [[5, 2], [2, 1], [1, 1], [1, 0]];
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const at = (g, x, y, a, z, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(z, z); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w, a0 = 0, a1 = 7) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash([]); g.stroke(); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,70,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const curl = (g, x, y, r, a0, a1, c, w) => {
    const d = a1 > a0 ? 1 : -1, e = a1 - d * min(abs(a1 - a0) * .5, w * 2.2 / r);
    g.beginPath(); g.arc(x, y, r, a0, e, d < 0); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.setLineDash([]); g.stroke();
    const p = [x + cos(a1) * r, y + sin(a1) * r], q = [x + cos(e) * r, y + sin(e) * r], n = [cos(e), sin(e)];
    pen.area(g, [p, [q[0] + n[0] * w * 1.7, q[1] + n[1] * w * 1.7], [q[0] - n[0] * w * 1.7, q[1] - n[1] * w * 1.7]], c);
  };
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 50, 0, x + 40, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 49, h);
    g.fillStyle = s; g.fillRect(x - 50, 0, 90, h);
  };
  const ro = (g, a, f) => { g.save(); g.rotate(a); f(); g.restore(); };
  /* 굴리는 물체. kind 0 공, 1 원판, 2 고리, 3 얼음, 4 꽉 찬 통조림, 5 빈 깡통. a 는 돈 각, [dx, dy] 는 뒤쪽으로의 두께 */
  const body = (g, kind, x, y, r, a, dx = 0, dy = 0, o = {}) => at(g, x, y, 0, 1, () => {
    const pale = o.pale;
    if (kind === 0) {
      const c = pale ? '#b4bdc5' : o.c || COL[0];
      const s = g.createRadialGradient(-r * .4, -r * .45, r * .1, 0, 0, r * 1.05);
      s.addColorStop(0, '#fff'); s.addColorStop(.3, c); s.addColorStop(1, c);
      pen.dot(g, 0, 0, r, c); pen.dot(g, 0, 0, r, s);
      ro(g, a, () => { g.beginPath(); g.ellipse(0, 0, r * .97, r * .2, 0, 0, PI); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = r * .16; g.lineCap = 'butt'; g.stroke(); pen.dot(g, 0, -r * .55, r * .12, 'rgba(255,255,255,.85)'); });
      return;
    }
    if (kind === 3) {
      g.rotate(o.tilt || 0);
      pen.area(g, [[-r * 1.1, -r * .55], [r * 1.1, -r * .55], [r * 1.1 + dx, -r * .55 + dy], [-r * 1.1 + dx, -r * .55 + dy]], pale ? '#dfe4e8' : '#dff2fa');
      pen.box(g, -r * 1.1, -r * .55, r * 2.2, r * 1.55, r * .18, pale ? 'rgba(176,186,195,.85)' : 'rgba(142,206,231,.88)');
      pen.line(g, [[-r * .75, -r * .2], [-r * .75, r * .5]], 'rgba(255,255,255,.85)', r * .16); pen.line(g, [[-r * .35, -r * .2], [-r * .35, r * .1]], 'rgba(255,255,255,.7)', r * .12);
      return;
    }
    const hollow = kind === 2 || kind === 5, c = pale ? '#a9b3bc' : o.c || (kind === 1 ? COL[1] : kind === 2 ? COL[2] : '#c94b3c'), t = kind === 2 ? r * .17 : r * .09;
    if (hollow) {
      /* 뚫린 자리로는 뒤가 비쳐 보인다 */
      const q = r - t, d = hypot(dx, dy), f = Math.atan2(dy, dx), z = Math.acos(min(1, d / 2 / q)), side = kind === 5 ? '#c94b3c' : pale ? '#b7c0c8' : '#8496a6';
      g.save();
      g.beginPath(); g.rect(-r * 4, -r * 4, r * 8, r * 8);
      if (d < 2 * q) { g.moveTo(cos(f - z) * q, sin(f - z) * q); g.arc(0, 0, q, f - z, f + z); g.arc(dx, dy, q, f + PI - z, f + PI + z); g.closePath(); }
      g.clip('evenodd');
      for (let i = 0; i <= 12; i++) pen.dot(g, dx * (1 - i / 12), dy * (1 - i / 12), r, side);
      pen.dot(g, 0, 0, q, kind === 5 ? '#aeb8c1' : pale ? '#98a3ad' : '#4a5a69');
      ring(g, 0, 0, r - t / 2, kind === 5 ? '#e4e9ed' : c, t);
      ro(g, a, () => { for (const k of [0, 2.1, 4.2]) ring(g, 0, 0, r - t / 2, k ? (kind === 5 ? '#aeb8c1' : 'rgba(255,255,255,.75)') : '#f4c04a', t, k - .2, k + .2); });
      g.restore();
      return;
    }
    for (let i = 0; i <= 6; i++) pen.dot(g, dx * (1 - i / 6), dy * (1 - i / 6), r, pale ? '#929da7' : kind === 4 ? '#b03c2f' : '#8a5c26');
    pen.dot(g, 0, 0, r, kind === 4 ? '#cfd6dc' : c);
    if (kind === 4) { ring(g, 0, 0, r * .8, '#aab4bd', r * .07); pen.dot(g, 0, 0, r * .74, '#b98a5a'); ro(g, a, () => { for (let i = 0; i < 7; i++) pen.dot(g, cos(i * 2.4) * r * .16 * (i % 4 + .6), sin(i * 2.4) * r * .16 * (i % 4 + .6), r * .1, i % 2 ? '#9a6c3f' : '#d3a878'); }); return; }
    ring(g, 0, 0, r * .92, pale ? '#929da7' : '#8a5c26', r * .1);
    ro(g, a, () => { for (let i = 0; i < 3; i++) pen.line(g, [[0, 0], [cos(i * 2.094) * r * .8, sin(i * 2.094) * r * .8]], i ? 'rgba(255,255,255,.35)' : '#f4c04a', r * .13); });
    pen.dot(g, 0, 0, r * .13, '#fff');
  });

  /* ══ 1. 빗면 경주 ══ */
  const kOf = s => M.K[s.sh], RUN0 = .8;
  const hall = (g, w, h, m, y) => {
    const {A, small} = m, x0 = A.x0 ? A.x0 - 50 : 0, W = w - x0, z = small ? .5 : 1;
    pen.fade(g, 0, 0, w, y, '#e9eff6', '#f8fafb');
    for (let i = 0; i < 4; i++) { const q = W / 4, x = x0 + q * i + q * .12; pen.box(g, x, -8, q * .76, y - 34 * z, 6 * z, '#dce9f4'); pen.line(g, [[x + q * .38, 0], [x + q * .38, y - 34 * z]], '#f8fafb', 4 * z); }
    pen.box(g, 0, y - 18 * z, w, 18 * z, 0, '#dfe5ea');
    pen.fade(g, 0, y, w, h - y, '#ead9bd', '#f4e9d5');
    for (let i = 1; i < 6; i++) { const q = y + (h - y) * (i / 6) ** 1.5; pen.line(g, [[0, q], [w, q]], 'rgba(160,115,60,.14)', 1); }
    veil(g, m, h, '250,250,249');
  };
  const geo = (m, n = 3) => {
    const {w, h, A, small, s} = m, dx = small ? -15 : -34, dy = small ? 19 : 40, xT = A.x0 + (small ? 26 : 60) - dx * (n - .5), z = min((w - xT - (small ? 30 : 64)) / 4, (h - A.y0 - 2 * dy - (small ? 40 : 90)) / 1.62), yF = h - (small ? 16 : 40) - (n - 1) * dy - dy * .5, th = asin(clamp(s.h, .1, 2) / M.LEN);
    return {dx, dy, xT, z, yF, th, n, yT: yF - s.h * z, xB: xT + M.LEN * cos(th) * z, r: small ? 11 : 24};
  };
  const ramp = (g, m, G) => {
    const {small} = m, {dx, dy, xT, yT, xB, yF, n, r} = G, P = (x, y, i) => [x + dx * i, y + dy * i], a = -.5, b = n - .5, e = small ? 12 : 30;
    pen.area(g, [P(xT, yF, b), P(xB, yF, b), [P(xB, yF, a)[0] + e, P(xB, yF, a)[1]], [P(xB, yF, b)[0] + e, P(xB, yF, b)[1]]], 'rgba(90,60,30,.1)');
    pen.area(g, [P(xT, yT, b), P(xB, yF, b), P(xT, yF, b)], '#c4a071');
    pen.area(g, [P(xT, yT, b), P(xT, yF, b), P(xT, yF, a), P(xT, yT, a)], '#a98355');
    for (const k of [.28, .56]) { const x = mix(xT, xB, k), y = mix(yT, yF, k); pen.line(g, [P(x, y + 4, b), P(x, yF, b)], 'rgba(110,75,35,.35)', small ? 2 : 4); }
    pen.area(g, [P(xT, yT, a), P(xB, yF, a), P(xB, yF, b), P(xT, yT, b)], '#e6cda3');
    for (let i = 1; i < n; i++) pen.line(g, [P(xT, yT, i - .5), P(xB, yF, i - .5)], 'rgba(140,100,55,.35)', small ? 1 : 1.6);
    pen.line(g, [P(xT, yT, b), P(xB, yF, b)], '#fbeccd', small ? 1.6 : 3);
    /* 끝의 받침 */
    const k = small ? 5 : 12;
    pen.area(g, [P(xB, yF, a), P(xB, yF, b), [P(xB, yF, b)[0], P(xB, yF, b)[1] - k * 2], [P(xB, yF, a)[0], P(xB, yF, a)[1] - k * 2]], '#7fa7cf');
    pen.area(g, [[P(xB, yF, a)[0], P(xB, yF, a)[1] - k * 2], [P(xB, yF, b)[0], P(xB, yF, b)[1] - k * 2], [P(xB, yF, b)[0] + k, P(xB, yF, b)[1] - k * 2], [P(xB, yF, a)[0] + k, P(xB, yF, a)[1] - k * 2]], '#a9c8e6');
    pen.area(g, [P(xB, yF, b), [P(xB, yF, b)[0] + k, P(xB, yF, b)[1]], [P(xB, yF, b)[0] + k, P(xB, yF, b)[1] - k * 2], [P(xB, yF, b)[0], P(xB, yF, b)[1] - k * 2]], '#5c86b3');
  };
  /* 빗면을 q(m) 만큼 내려온 물체. 닿은 자리를 맞춘다 */
  const place = (g, m, G, i, q, o) => {
    const {dx, dy, xT, yT, th, z, r: R0} = G, r = R0 * (o.f || 1), len = M.LEN * z - R0 * 1.15, d = (G.r * .3 + len * (q / M.LEN)), x = xT + dx * i + cos(th) * d + sin(th) * r, y = yT + dy * i + sin(th) * d - cos(th) * r;
    oval(g, xT + dx * i + cos(th) * d + (m.small ? 3 : 7), yT + dy * i + sin(th) * d + 1, r * .9, r * .2, 'rgba(70,45,15,.2)', th);
    body(g, o.kind, x, y, r, len * (q / M.LEN) / r, o.kind === 0 ? 0 : -dx * .5 * (o.f || 1), o.kind === 0 ? 0 : -dy * .5 * (o.f || 1), {pale: o.pale, c: o.c, tilt: th});
    return [x, y, r];
  };
  /* 오른쪽 위의 기록판. type t 시간, e 에너지 막대 */
  const board = (g, m, G, L, t, type) => {
    const {A, w, small, s} = m, nw = max(...L.map(o => pen.wide(g, small && o.sn || o.n, small ? 13 : 16))), rh = small ? 19 : 38, x1 = w - (small ? 6 : 34), bw = type === 'e' ? (small ? 214 : 430) : small ? 128 : 250, x = x1 - bw, y = A.y0 + (small ? 0 : 6), H = rh * L.length + (small ? 8 : 18), px = small ? 13 : 16;
    card(g, x, y, bw, H, small ? 8 : 12);
    L.forEach((o, i) => {
      const Y = y + (small ? 4 : 9) + rh * (i + .5), T = M.time(s.h, o.k), q = min(1, t / T), nx = x + (small ? 25 : 48);
      body(g, o.kind, x + (small ? 13 : 26), Y, small ? 6 : 12, .6, 0, 0, {pale: o.pale, c: o.c});
      pen.text(g, small && o.sn || o.n, nx, Y, px, {al: 'left', halo: 0, w: 600, c: o.pale ? GREY : C.ink});
      if (type === 'e') {
        const all = M.energy(s.h), e = all * (q * q), a = M.part(o.k), X = nx + nw + (small ? 8 : 18), B = x1 - X - (small ? 8 : 18), bh = small ? 13 : 24;
        pen.box(g, X, Y - bh / 2, B, bh, 4, '#e9eef3');
        g.fillStyle = GO; g.fillRect(X, Y - bh / 2, B * a * q * q, bh);
        g.fillStyle = SPIN; g.fillRect(X + B * a * q * q, Y - bh / 2, B * (1 - a) * q * q, bh);
        if (q === 1) { pen.text(g, small ? `${trim(e * a)} J` : `앞으로 ${trim(e * a)} J`, X + B * a / 2, Y, small ? 13 : 15, {halo: 0, c: '#fff', w: 600}); if (a < .99) pen.text(g, small ? `${trim(e * (1 - a))} J` : `돌기 ${trim(e * (1 - a))} J`, X + B * (1 + a) / 2, Y, small ? 13 : 15, {halo: 0, c: '#fff', w: 600}); }
      } else pen.text(g, q === 1 ? `${num(T, 2)}초` : '…', x1 - (small ? 8 : 18), Y, px, {al: 'right', halo: 0, w: 600, c: o.pale ? GREY : VEL});
    });
    return y + H;
  };
  const LANE = {
    race: [{kind: 0, k: M.K[0], n: '공'}, {kind: 1, k: M.K[1], n: '원판'}, {kind: 2, k: M.K[2], n: '고리'}],
    two: [{kind: 3, k: 0, n: '얼음'}, {kind: 2, k: 1, n: '고리'}],
    ball: [{kind: 0, k: .4, n: '큰 공 8 kg', sn: '큰 공', f: 1.45, c: '#7a5fb0'}, {kind: 0, k: .4, n: '공 1 kg', sn: '공'}, {kind: 0, k: .4, n: '작은 쇠공 0.5 kg', sn: '쇠공', f: .6, c: '#7d8a96'}],
    can: [{kind: 4, k: .5, n: '꽉 찬 통조림', sn: '통조림'}, {kind: 5, k: 1, n: '빈 깡통', sn: '빈 깡통'}],
  };
  const lanes = m => {
    const {ui, s, b} = m;
    if (ui.race) return LANE[ui.race];
    const me = {kind: s.sh, k: kOf(s), n: NAME[s.sh]};
    return ui.ghost && s.sh !== b.sh ? [{kind: b.sh, k: kOf(b), n: NAME[b.sh], pale: 1}, me] : [me];
  };
  const slope = (g, w, h, m) => {
    const {s, ui, small, fs, A} = m, L = lanes(m), G = geo(m, L.length), T = L.map(o => M.time(s.h, o.k)), T0 = min(...T), T1 = max(...T), pause = ui.stop ? 1.3 : 0, all = RUN0 + T1 + pause + 2.2;
    let t = 0, hold = 0;
    if (ui.go) {
      const u = still ? RUN0 + T0 : ui.once ? min(m.t, all - .01) + RUN0 - .1 : m.t % all;
      t = clamp(u - RUN0, 0, T0); if (u > RUN0 + T0 + pause) t = min(T1, u - RUN0 - pause); hold = pause && t === T0;
    }
    if (m.hold || (ui.k && m.hot === 'h')) t = 0;
    hall(g, w, h, m, G.yF - (small ? 22 : 54));
    ramp(g, m, G);
    /* 높이 자 */
    const n = L.length - .5, rx = G.xT + G.dx * n - (small ? 11 : 26), y0 = G.yF + G.dy * n, y1 = G.yT + G.dy * n;
    pen.span(g, rx, y1, rx, y0, HGT, small ? 2.2 : 3.4, small ? 4 : 6);
    if (ui.h !== 0) pen.chip(g, `${num(s.h, 1)} m`, rx - (small ? 0 : 8), (y0 + y1) / 2, fs, {c: HGT, W: w});
    L.forEach((o, i) => { const p = place(g, m, G, i, t ? M.at(s.h, o.k, t) : 0, o); if (hold && T[i] === T0) curlUp(g, m, p); });
    if (ui.hide) return G;
    if (ui.race === 'race' && !ui.go) return G;
    if (ui.v && t >= T1 - 1e-6) { const o = L.at(-1), v = M.speed(s.h, o.k), X = G.xB + G.dx * (L.length - 1) - G.r * 2.4, Y = G.yF + G.dy * (L.length - 1) - G.r * (small ? 4.1 : 3.3); pen.chip(g, `${trim(v, 2)} m/s`, X, Y, fs + 1, {c: VEL, W: w}); }
    const yb = ui.e ? board(g, m, G, L, t, 'e') : ui.go || ui.list ? board(g, m, G, L, t, 't') : 0;
    if (ui.sum) {
      const P = [['가진 에너지', `${trim(M.energy(s.h))} J`, EN], ['앞으로 가는 몫', `${trim(M.go(s.h, kOf(s)))} J`, GO], ['½ × 1 kg × v²', `v = ${trim(M.speed(s.h, kOf(s)), 2)} m/s`, VEL]], bw = small ? 0 : 430;
      if (bw) { card(g, w - 34 - bw, yb + 10, bw, 62); P.forEach(([a, b, c], i) => { const x = w - 34 - bw + bw * (i + .5) / 3; pen.text(g, a, x, yb + 29, 14, {halo: 0, c: C.soft}); pen.text(g, b, x, yb + 53, 17, {halo: 0, c, w: 600}); if (i) pen.text(g, '→', x - bw / 6, yb + 53, 17, {halo: 0, c: GREY}); }); }
    }
    if (hold) pen.chip(g, `${L[T.indexOf(T0)].n}이 닿은 순간`, w - (small ? 6 : 34), yb + (small ? 14 : 24), small ? 13 : 15, {al: 'right', c: VEL, W: w});
    return G;
  };
  const curlUp = (g, m, [x, y, r]) => { ring(g, x, y, r + (m.small ? 3 : 6), VEL, m.small ? 2 : 3); };
  /* 한 바퀴 구르면 둘레만큼 나아간다 */
  const unroll = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, fl = h - (small ? 50 : 120), R = small ? 34 : min(66, W / 12.5), x0 = A.x0 + (small ? 52 : 110), P = 2 * PI * R, q = still ? 1 : ease((m.t % 5.4 - .5) / 2.6), a = 2 * PI * q, x = x0 + R * a, t = R * .17;
    hall(g, w, h, m, fl - (small ? 10 : 24));
    pen.box(g, A.x0, fl, W, small ? 3 : 6, 0, '#c2a679');
    for (const X of [x0, x0 + P]) pen.line(g, [[X, fl + (small ? 3 : 6)], [X, fl + (small ? 18 : 34)]], '#7b5f3a', 2);
    pen.line(g, [[x0, fl + 2], [x, fl + 2]], SPIN, small ? 5 : 9);
    if (q < 1) { ring(g, x0, fl - R, R - t / 2, 'rgba(90,105,120,.25)', t); }
    body(g, 2, x, fl - R, R, 0, 0, 0);
    /* 아직 풀리지 않은 테이프 */
    if (q < 1) ring(g, x, fl - R, R - t / 2, SPIN, t, PI / 2 + a, PI / 2 + 2 * PI);
    pen.dot(g, x + cos(PI / 2 + a) * (R - t / 2), fl - R + sin(PI / 2 + a) * (R - t / 2), t * .75, '#fff');
    pen.dot(g, x + cos(PI / 2 + a) * (R - t / 2), fl - R + sin(PI / 2 + a) * (R - t / 2), t * .5, C.red);
    if (q > .02) {
      const l = small ? 40 : 84;
      pen.arrow(g, x, fl - R, x + l, fl - R, GO, small ? 4 : 7);
      pen.arrow(g, x, fl - 2 * R - (small ? 5 : 9), x + l, fl - 2 * R - (small ? 5 : 9), SPIN, small ? 4 : 7);
      if (q === 1) { pen.text(g, '앞으로 v', x + l + (small ? 6 : 10), fl - R, fs, {al: 'left', c: GO, w: 600}); pen.text(g, '테두리도 v', x + l + (small ? 6 : 10), fl - 2 * R - (small ? 5 : 9), fs, {al: 'left', c: SPINT, w: 600}); }
    }
    pen.text(g, small ? '한 바퀴에 둘레만큼' : '한 바퀴 돌면 둘레만큼 나아가요', x0 + P / 2, fl + (small ? 18 : 32), small ? 13 : fs, {c: SPINT, w: 600});
    if (!small) { const X = A.x0 + 40, Y = A.y0 + 14; card(g, X, Y, 400, 82); [['앞으로 가는 에너지', '½ × m × v²', GO], ['도는 에너지', '½ × m × v²', SPINT]].forEach(([n, v, c], i) => { pen.text(g, n, X + 20, Y + 24 + i * 34, 16, {al: 'left', halo: 0, w: 600}); pen.text(g, v, X + 380, Y + 24 + i * 34, 18, {al: 'right', halo: 0, w: 600, c}); }); }
  };
  /* 모양마다 질량이 놓인 자리와 두 몫 */
  const shapes = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0 - (small ? 12 : 40), gap = small ? 6 : 16, cw = (W - gap * 2) / 3, y0 = A.y0 + (small ? 0 : 6), H = h - y0 - (small ? 8 : 24), r = small ? 34 : min(70, cw * .3), a = still ? .5 : m.t * .7;
    pen.fade(g, 0, 0, w, h, '#eaf0f6', '#f7f8f6'); veil(g, m, h, '250,250,249');
    [['공', small ? '축 가까이 많이' : '축 가까이에 많아요'], ['원판', small ? '고르게' : '고르게 퍼져 있어요'], ['고리', small ? '모두 테두리에' : '모두 테두리에 있어요']].forEach(([n, d], i) => {
      const x = A.x0 + (small ? 6 : 14) + i * (cw + gap), cx = x + cw / 2, cy = y0 + (small ? 62 : 128), S = SHARE[i], N = S[0] + S[1];
      card(g, x, y0, cw, H);
      pen.text(g, n, cx, y0 + (small ? 14 : 28), small ? 14 : 19, {halo: 0, w: 600});
      /* 같은 질량의 알갱이. 꼬리의 길이가 움직이는 빠르기다 */
      if (i === 2) ring(g, cx, cy, r * .92, '#c9d3db', r * .16); else { pen.dot(g, cx, cy, r, i ? '#f1dfc2' : '#fadcd6'); ring(g, cx, cy, r, i ? '#d2b184' : '#e6a89e', small ? 1.4 : 2.4); }
      if (!i) oval(g, cx - r * .34, cy - r * .42, r * .3, r * .2, 'rgba(255,255,255,.6)', -.6);
      M.grains(i, 14).forEach((q, j) => {
        const z = a + (i === 2 ? j / 14 * 2 * PI : j * 2.39996), R = r * .92 * q;
        g.beginPath(); g.arc(cx, cy, R, z - .42, z); g.strokeStyle = i === 2 ? 'rgba(217,100,12,.75)' : 'rgba(217,100,12,.6)'; g.lineWidth = small ? 2 : 3.6; g.lineCap = 'round'; g.setLineDash([]); g.stroke();
        pen.dot(g, cx + cos(z) * R, cy + sin(z) * R, small ? 2.6 : 5, COL[i]);
      });
      pen.dot(g, cx, cy, small ? 1.8 : 3, '#39434d');
      pen.text(g, d, cx, cy + r + (small ? 15 : 34), small ? 13 : 16, {halo: 0, c: C.soft});
      /* 몫을 같은 크기의 칸으로 */
      const bw = cw - (small ? 14 : 44), y = y0 + H - (small ? 47 : 98), bh = small ? 17 : 34, c = bw / N;
      for (let j = 0; j < N; j++) pen.box(g, cx - bw / 2 + j * c + 1, y, c - 2, bh, small ? 2.5 : 5, j < S[0] ? GO : SPIN);
      pen.text(g, small ? `${S[0]}` : `앞으로 ${S[0]}`, cx - bw / 2 + c * S[0] / 2, y + bh + (small ? 13 : 22), small ? 14 : 17, {halo: 0, c: GO, w: 600});
      pen.text(g, small ? `${S[1]}` : `돌기 ${S[1]}`, cx + bw / 2 - c * S[1] / 2, y + bh + (small ? 13 : 22), small ? 14 : 17, {halo: 0, c: SPINT, w: 600});
    });
  };

  const incline = {
    k: '빗면 경주', nick: '빗면 경주', s: {sh: 1, h: 1.2}, b: {sh: 1, h: 1.2}, act: 'sh', cols: '1.15fr 1.05fr 1.1fr 1.15fr',
    n: {
      sh: {i: 1, at: [0, 0], n: '굴리는 물체', opts: ['공', '원판', '고리', '얼음'], c: '#8a5c26'},
      h: {i: 1, at: [0, 1], n: '빗면의 높이', u: 'm', d: 1, min: .3, max: 1.5, step: .1, x0: 0, c: HGT},
      f: {at: [1, 0], n: '앞으로 가는 몫', u: '%', c: GO, f: s => M.part(kOf(s)) * 100, lo: () => 0, hi: () => 104, e: s => ['5 : 2로 나뉘어 5 ÷ 7', '2 : 1로 나뉘어 2 ÷ 3', '1 : 1로 나뉘어 1 ÷ 2', '돌지 않아 모두 앞으로'][s.sh]},
      E: {at: [1, 1], n: '처음에 가진 에너지', u: 'J', c: EN, f: s => M.energy(s.h), e: s => `1 kg × 10 × ${tint(HGT, num(s.h, 1) + ' m')}`},
      Kt: {at: [2, .5], n: '앞으로 가는 에너지', u: 'J', d: 2, fmt: v => trim(v, 2), c: GO, f: s => M.go(s.h, kOf(s)), lo: () => 0, e: s => `${tint(EN, num(M.energy(s.h)) + ' J')} × ${tint(GO, ['5/7', '2/3', '1/2', '1'][s.sh])}`},
      v: {at: [3, .5], n: '바닥에서의 속력', u: 'm/s', d: 2, fmt: v => trim(v, 2), c: VEL, f: s => M.speed(s.h, kOf(s)), lo: () => 0, e: s => `√(2 × ${trim(M.go(s.h, kOf(s)), 2)} ÷ 1 kg)`},
    },
    l: [['sh', 'f'], ['h', 'E', '높을수록 많아요'], ['f', 'Kt', '도는 몫을 빼고'], ['E', 'Kt'], ['Kt', 'v', '빠르기로']],
    touch(m) { m.t = 0; },
    enter(m) { m.s.sh = round(m.s.sh); },
    steps: [
      {
        k: '예상', h: '공, 원판, 고리를 함께 굴리면<br>무엇이 먼저 내려올까요?', p: '셋 다 1 kg이고 지름도 같아요. 1.2 m 높이의 빗면 꼭대기에서 살짝 놓아요. 미끄러지지 않고 굴러 내려와요.',
        show: [], fix: 1, ui: {race: 'race'}, ask: ['공이 먼저', '원판이 먼저', '고리가 먼저', '셋이 함께'],
        a: {h: '공, 원판, 고리<br>차례로 들어와요', show: [], ui: {race: 'race', go: 1, stop: 1}, p: ['맞아요. 공이 가장 빠르고 고리가 가장 늦어요. 질량도 크기도 같은데 왜 다를까요?', '원판은 둘째였어요. 모양이 다르면 빠르기도 달라요. 까닭을 찾아볼까요?', '고리는 꼴찌였어요. 질량도 크기도 같은데 왜 다를까요?', '질량이 같으니 함께 올 것 같지요. 미끄러뜨리면 그래요. 굴리면 달라져요.']},
        go: '왜 다를까요?',
      },
      {
        k: '두 몫', h: '구르는 물체는<br>도는 데도 에너지를 써요', p: '둘 다 12 J을 가지고 출발해요. 얼음은 미끄러져서 12 J을 모두 앞으로 가는 데 써요. 고리는 절반을 도는 데 써서 앞으로 가는 몫이 6 J뿐이에요.',
        s: {sh: 2, h: 1.2}, b: {sh: 3, h: 1.2}, show: ['E'], lit: ['sh', 'h', 'E'], fix: 1, ui: {race: 'two', go: 1, e: 1},
      },
      {
        k: '한 바퀴', h: '테두리는 도는 빠르기도<br>앞으로 가는 빠르기와 같아요', p: '미끄러지지 않으면 한 바퀴에 꼭 둘레만큼 나아가요. 그래서 테두리는 v로 가면서 v로 돌아요. 고리는 질량이 모두 테두리에 있으니 두 에너지가 똑같아요. <b>v = Rω</b>',
        s: {sh: 2, h: 1.2}, b: {sh: 2, h: 1.2}, show: ['E'], lit: ['sh'], fix: 1, ui: {unroll: 1},
      },
      {
        k: '모양마다', h: '질량이 축 가까이 있을수록<br>도는 몫이 작아요', p: '같은 질량의 알갱이로 채운 모습이에요. 축에 가까운 알갱이는 천천히 움직여서 꼬리가 짧아요. 그래서 공은 5:2, 원판은 2:1, 고리는 1:1로 나뉘어요.',
        s: {sh: 0, h: 1.2}, b: {sh: 0, h: 1.2}, show: ['E', 'f'], lit: ['sh', 'f'], fix: 1, ui: {shapes: 1},
      },
      {
        k: '합치기', h: '앞으로 가는 8 J이<br>4 m/s를 만들어요', p: '원판은 12 J의 ⅔인 8 J로 앞으로 가요. ½ × 1 × v² = 8이니 v = 4 m/s예요. 도는 데 쓴 4 J은 없어진 것이 아니라 도는 빠르기로 남아 있어요.',
        s: {sh: 1, h: 1.2}, b: {sh: 1, h: 1.2}, fix: 1, ui: {go: 1, e: 1, sum: 1, v: 1},
      },
      {
        k: '무게', h: '무거운 공도 작은 공도<br>나란히 내려와요', p: '질량이 2배면 가진 에너지도 2배, 빨라지게 할 질량도 2배예요. 크기가 달라도 공은 언제나 5:2로 나눠요. 빠르기를 정하는 것은 질량이 놓인 모양뿐이에요.',
        s: {sh: 0, h: 1.2}, b: {sh: 0, h: 1.2}, lit: ['sh', 'f', 'v'], fix: 1, ui: {race: 'ball', go: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${NAME[s.sh]}${s.sh === 0 || s.sh === 1 || s.sh === 3 ? '은' : '는'} ${num(M.time(s.h, kOf(s)), 2)}초 만에<br>${trim(M.speed(s.h, kOf(s)), 2)} m/s로 내려와요`, p: '왼쪽 자의 손잡이를 끌어 높이를 바꾸고, 아래에서 물체를 골라 보세요. 회색은 돌지 않고 미끄러지는 얼음이에요. <b>v = √(2gh ÷ (1 + k))</b> k는 공 0.4, 원판 0.5, 고리 1이에요.',
        s: {sh: 0, h: 1.2}, b: {sh: 3, h: 1.2}, ui: {go: 1, ghost: 1, e: 1, v: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '0.7 m 높이에서 굴린 공은<br>바닥에서 얼마나 빠를까요?', p: '공은 1 kg이라 처음에 7 J을 가지고 있어요. 앞으로 가는 몫과 도는 몫은 5:2예요.',
            s: {sh: 0, h: .7}, b: {sh: 0, h: .7}, act: 'h', show: ['E'], fix: 1, ui: {hide: 1}, after: {hide: 0, go: 1, e: 1, v: 1}, then: m => { m.t = 0; }, ask: ['약 2.6 m/s', '약 3.2 m/s', '약 3.7 m/s'], ok: 1,
            yes: '맞았어요. 약 3.2 m/s예요', yp: '7 J을 5:2로 나누면 앞으로 가는 몫은 5 J이에요. ½ × 1 × v² = 5에서 v² = 10, v는 약 3.2 m/s예요.',
            why: ['절반만 앞으로 갔을 때의 값이에요. 그건 고리였어요.', '', '7 J이 모두 앞으로 가는 데 쓰였다고 본 값이에요. 공은 돌기도 해요.'],
          },
          {
            h: '꽉 찬 통조림과 빈 깡통,<br>무엇이 먼저 내려올까요?', p: '지름이 같은 두 깡통을 함께 굴려요. 하나는 속까지 단단하게 차 있고, 하나는 위아래가 뚫린 빈 깡통이에요.',
            s: {sh: 1, h: 1.2}, b: {sh: 1, h: 1.2}, show: [], lit: [], keep: 1, fix: 1, ui: {race: 'can', hide: 1}, after: {hide: 0, go: 1, e: 1}, then: m => { m.t = 0; }, ask: ['꽉 찬 통조림', '빈 깡통', '둘이 함께'], ok: 0,
            yes: '맞았어요. 꽉 찬 통조림이에요', yp: '꽉 찬 통조림은 원판, 빈 깡통은 고리와 같아요. 무거워서 빠른 것이 아니라, 질량이 축 가까이까지 퍼져 있어서 도는 몫이 작은 거예요.',
            why: ['', '가벼우면 빠를 것 같지만 질량은 상관없어요. 질량이 어디에 모여 있는지 견줘 보세요.', '지름은 같아도 질량이 놓인 자리가 달라요.'],
          },
          {
            h: '고리가 바닥에서 3 m/s가 되게<br>높이를 정해 보세요', p: '고리는 1 kg이고, 가진 에너지의 절반만 앞으로 가는 데 써요. 높이를 정하고 놓아 보세요.',
            s: {sh: 2, h: .4}, b: {sh: 2, h: .4}, act: 'h', show: [], fix: ['sh'], ui: {wait: 1, k: 1, hide: 1}, btn: '놓기', throw: m => { Object.assign(m.ui, {go: 1, once: 1, v: 1, hide: 0, k: 0}); return M.time(m.s.h, 1) + .5; }, after: {wait: 0, once: 0, e: 1, k: 0, hide: 0},
            ok: m => abs(m.s.h - .9) < .01, yes: '맞았어요. 0.9 m예요', yp: '앞으로 가는 데 ½ × 1 × 3² = 4.5 J이 필요해요. 도는 데도 4.5 J이 들어서 모두 9 J, 1 kg이면 0.9 m예요.',
            no: m => { Object.assign(m.ui, {k: 1}); return `${trim(M.speed(m.s.h, 1), 2)} m/s였어요. ${M.speed(m.s.h, 1) < 3 ? '더 높은' : '더 낮은'} 곳에서 놓아 보세요.`; },
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo(m, lanes(m).length), n = lanes(m).length - .5;
      return [{id: 'h', x: G.xT + G.dx * n - (m.small ? 11 : 26), y: G.yT + G.dy * n, r: 34}];
    },
    grab(m) { if (m.ui.once) Object.assign(m.ui, {go: 0, once: 0, v: 0}); },
    pull(m, id, x, y) { const G = geo(m, lanes(m).length); m.set({h: clamp(round((G.yF + G.dy * (lanes(m).length - .5) - y) / G.z * 10) / 10, .3, 1.5)}, 'h'); m.t = 0; },
    draw(g, w, h, m) {
      const {ui, small} = m;
      if (ui.unroll) return unroll(g, w, h, m);
      if (ui.shapes) return shapes(g, w, h, m);
      slope(g, w, h, m);
      for (const k of incline.knobs(m)) pen.knob(g, k.x, k.y, HGT, 'y', m.hot === k.id || m.hold === k.id, small ? 10 : 13);
    },
  };

  /* ══ 2. 미끄러지다가 구르는 볼링공 ══ */
  const FRI = C.red, RIM = C.orange, RIMT = C.orangeT, TIM = C.green, LANE_M = 17.5, BP = '#5b4aa0';
  /* 볼링공: a 만큼 돈 모습 */
  const bowl = (g, x, y, r, a, o = {}) => at(g, x, y, 0, 1, () => {
    g.globalAlpha = o.a ?? 1;
    const c = o.pale ? '#a7b1ba' : BP, s = g.createRadialGradient(-r * .4, -r * .45, r * .06, 0, 0, r * 1.05);
    s.addColorStop(0, '#fff'); s.addColorStop(.22, o.pale ? '#c5cdd4' : '#8a79cf'); s.addColorStop(1, c);
    pen.dot(g, 0, 0, r, s);
    ro(g, a, () => { g.beginPath(); g.ellipse(0, 0, r * .96, r * .3, 0, 0, PI); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = r * .1; g.setLineDash([]); g.stroke(); for (const [X, Y] of [[-.17, -.62], [.17, -.62], [0, -.34]]) oval(g, X * r, Y * r, r * .11, r * .1, '#231c47'); });
    g.globalAlpha = 1;
  });
  const alley = (g, w, h, m, fl) => {
    const {A, small} = m, x0 = A.x0 ? A.x0 - 50 : 0, W = w - x0;
    pen.fade(g, 0, 0, w, fl, '#e7ecf6', '#f7f6fa');
    for (let i = 0; i < 6; i++) { const q = W / 6; pen.box(g, x0 + q * i + 6, small ? -6 : -8, q - 12, fl * (small ? .3 : .32), 8, i % 2 ? '#dfe3f3' : '#e8e2f2'); }
    pen.fade(g, 0, fl, w, h - fl, '#e8c48d', '#f3dcb4');
    for (let i = 1; i < 6; i++) { const q = fl + (h - fl) * (i / 6) ** 1.4; pen.line(g, [[0, q], [w, q]], 'rgba(150,100,40,.2)', 1); }
    pen.box(g, 0, fl, w, small ? 1.6 : 3, 0, '#c89d5e');
    veil(g, m, h, '250,250,250');
  };
  const pinSet = (g, x, y, z) => { for (const [d, k] of [[14, .9], [7, .95], [0, 1]]) at(g, x + d * z, y, 0, z * k, () => { g.beginPath(); g.moveTo(-3.4, 0); g.bezierCurveTo(-8, -14, -6, -20, -2.8, -28); g.bezierCurveTo(-5, -38, 5, -38, 2.8, -28); g.bezierCurveTo(6, -20, 8, -14, 3.4, 0); g.closePath(); g.fillStyle = '#fdfdfd'; g.fill(); g.strokeStyle = '#c4ccd4'; g.lineWidth = 1; g.stroke(); pen.line(g, [[-2.8, -26], [2.8, -26]], '#d8483a', 1.8); }); };
  const vOf = s => M.vRoll(s.v0), tOf = s => M.tRoll(s.v0, s.mu);
  const geoB = m => { const {w, h, A, small, ui} = m, two = ui.two, x0 = A.x0 + (small ? 26 : 62), fl = h - (small ? 40 : 84); return {x0, z: (w - x0 - (small ? 20 : 46)) / LANE_M, fl, y1: fl - (small ? 82 : 172), r: two ? (small ? 14 : 27) : small ? 17 : 34}; };
  const turnOf = (G, u) => u * G.z / G.r;
  /* 레인 하나. t 초 뒤의 모습과 .5초마다의 자취 */
  const laneRun = (g, m, G, y, s, t, o) => {
    const {small, fs, w} = m, {x0, z, r} = G, X = d => x0 + d * z, T = tOf(s), d1 = M.dRoll(s.v0, s.mu), H = small ? 6 : 12;
    if (o.plain) pen.box(g, X(0), y, X(LANE_M) - X(0), H, 0, 'rgba(150,100,40,.22)');
    else pen.box(g, X(0), y, max(0, X(min(d1, LANE_M)) - X(0)), H, 0, o.pale ? 'rgba(140,150,160,.4)' : 'rgba(194,58,43,.32)');
    if (d1 < LANE_M && !o.plain) pen.box(g, X(d1), y, X(LANE_M) - X(d1), H, 0, o.pale ? 'rgba(140,150,160,.18)' : 'rgba(31,127,76,.26)');
    pen.line(g, [[X(0), y - (small ? 6 : 10)], [X(0), y + H]], '#39434d', small ? 2 : 3);
    if (o.strobe) for (let q = 0; q < t - .02; q += o.strobe) { const S = M.state(s.v0, s.mu, q); if (S.x < LANE_M) bowl(g, X(S.x), y - r, r, turnOf(G, S.turn), {a: .3, pale: o.pale}); }
    const S = M.state(s.v0, s.mu, t);
    if (t >= T && d1 < LANE_M) { pen.line(g, [[X(d1), y - r * 2 - (small ? 4 : 10)], [X(d1), y + H]], o.pale ? GREY : TIM, small ? 1.6 : 2.4, [5, 4]); }
    const on = S.x <= LANE_M + .4;
    if (on) bowl(g, X(S.x), y - r, r, turnOf(G, S.turn), {pale: o.pale});
    return {S, X, T, d1, on};
  };
  const clockB = (m, end) => (still ? end * .92 : clamp((m.t % (end / .8 + 2.6) - .7) * .8, 0, end));
  const tick18 = (g, m, G, y) => { for (const d of [0, 5, 10, 15]) pen.text(g, d === 15 ? '15 m' : `${d}`, G.x0 + d * G.z, y, 13, {halo: 0, c: '#7b5f3a'}); };
  const single = (g, w, h, m) => {
    const {s, ui, small, fs, A} = m, G = geoB(m), end = (LANE_M - M.dRoll(s.v0, s.mu)) / vOf(s) + tOf(s), t = ui.go ? clockB(m, min(end, 4)) : 0;
    alley(g, w, h, m, G.fl - (small ? 8 : 18));
    pinSet(g, G.x0 + (LANE_M - .2) * G.z, G.fl, small ? .8 : 1.9);
    const R = laneRun(g, m, G, G.fl, s, t, {strobe: ui.go ? .5 : 0, plain: !ui.go});
    tick18(g, m, G, G.fl + (small ? 20 : 36));
    const y = G.fl - G.r * 2;
    if (!t) { pen.arrow(g, G.x0 + G.r, G.fl - G.r, G.x0 + G.r + s.v0 * (small ? 8 : 17), G.fl - G.r, VEL, small ? 4.5 : 8); pen.chip(g, `${trim(s.v0)} m/s`, G.x0 + G.r + s.v0 * (small ? 4 : 8), G.fl - G.r - (small ? 22 : 34), fs, {c: VEL, W: w}); if (!small) pen.chip(g, '돌지 않고 미끄러져요', G.x0 - 10, y - 26, 15, {al: 'left', c: BP, W: w}); }
    if (ui.go) {
      for (const q of [0, 1, 2, 3]) if (t >= q - 1e-3 && t > 0) { const S = M.state(s.v0, s.mu, q); if (S.x < LANE_M - 1) pen.text(g, small ? `${trim(S.v)}` : `${trim(S.v)} m/s`, R.X(S.x), y - (small ? 13 : 20), fs, {c: S.roll ? TIM : VEL, w: 600}); }
      if (small && t > 0) pen.text(g, 'm/s', R.X(0), y - 30, 13, {c: VEL, w: 600});
      pen.chip(g, small ? '미끄러지는 구간' : '미끄러지는 구간 12 m', R.X(R.d1 / 2), small ? y - 46 : A.y0 + 128, fs, {c: FRI, W: w});
      if (t >= R.T) pen.chip(g, small ? '구르는 구간' : '여기부터 굴러요', small ? w - 8 : R.X(R.d1), small ? y - 46 : A.y0 + 128, fs, {al: small ? 'right' : 'left', c: TIM, W: w});
    }
    pen.text(g, small ? '공은 크게 그렸어요' : '공은 바닥의 자보다 크게 그렸어요', w - (small ? 8 : 34), A.y0 + (small ? 8 : 14), 13, {al: 'right', c: C.soft, w: 400});
  };
  /* 마찰력 하나가 두 일을 한다 */
  const grip = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, fl = h - (small ? 40 : 88), r = small ? 60 : min(128, (fl - A.y0) * .36), cx = A.x0 + W * (small ? .37 : .4), cy = fl - r, a = still ? .4 : (m.t % 4) ** 2 * .22, t = small ? 1 : 1.8;
    alley(g, w, h, m, fl);
    for (let i = 0; i < 4; i++) { const u = still ? i / 4 : (m.t * .7 + i / 4) % 1; pen.line(g, [[cx - r * (1.12 + u * .5), cy - r * (.5 - i * .3)], [cx - r * (1.35 + u * .5), cy - r * (.5 - i * .3)]], `rgba(120,130,160,${.6 * (1 - u)})`, 3 * t); }
    bowl(g, cx, cy, r, a);
    pen.arrow(g, cx, cy, cx + r * 1.55, cy, VEL, 5.5 * t);
    pen.arrow(g, cx - 2, fl + 2 * t, cx - r * .95, fl + 2 * t, FRI, 5.5 * t);
    pen.line(g, [[cx, cy], [cx, fl]], 'rgba(255,255,255,.8)', 1.6 * t, [5, 4]);
    curl(g, cx, cy, r + 7 * t, -PI * .72, -PI * .3, RIM, 5 * t);
    pen.text(g, '바닥이 뒤로 붙잡는 마찰력', cx - 40, fl + (small ? 21 : 38), fs, {c: FRI, w: 600});
    pen.chip(g, small ? '속력 1씩 줄고' : '앞으로 가는 속력: 1초마다 1 m/s씩 줄어요', small ? w - 6 : cx + r * .2, cy - r - (small ? -26 : 44), small ? 13 : fs, {al: small ? 'right' : 'left', c: VEL, W: w});
    pen.chip(g, small ? '돌기 2.5씩 늘고' : '테두리가 도는 빠르기: 1초마다 2.5 m/s씩 늘어요', small ? w - 6 : cx + r * .2, cy - r - (small ? 2 : 84), small ? 13 : fs, {al: small ? 'right' : 'left', c: RIMT, W: w});
  };
  /* 두 빠르기가 만나는 그래프 */
  const meet = (g, w, h, m) => {
    const {A, small, fs, s} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 34), y0 = A.y0 + (small ? 0 : 6), lh = small ? 50 : 104, y1 = h - lh - (small ? 4 : 10), T = 3.2, t = still ? 2.6 : clamp((m.t % 6.6 - .5) * .75, 0, 3), l = small ? 34 : 62;
    alley(g, w, h, m, h - (small ? 16 : 34));
    card(g, x0, y0, x1 - x0, y1 - y0);
    const X = q => x0 + l + (x1 - x0 - l - (small ? 74 : 150)) * q / T, Y = v => y1 - (small ? 22 : 42) - (y1 - y0 - (small ? 40 : 76)) * v / 7;
    for (const v of [5, 7]) { pen.line(g, [[X(0), Y(v)], [X(T), Y(v)]], '#e3e8ed', 1.3); pen.text(g, small ? `${v}` : `${v} m/s`, X(0) - (small ? 6 : 8), Y(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
    for (const q of [1, 2, 3]) pen.text(g, small ? `${q}` : `${q}초`, X(q), Y(0) + (small ? 11 : 18), small ? 13 : 15, {halo: 0, c: C.soft});
    pen.line(g, [[X(0), y0 + (small ? 8 : 16)], [X(0), Y(0)], [X(T), Y(0)]], '#8b97a2', 1.8);
    const P = f => { const p = []; for (let q = 0; q <= t + 1e-6; q += .05) p.push([X(q), Y(f(M.state(7, .1, q)))]); return p; };
    /* 7 가운데 2 는 줄고 5 는 늘어난다 */
    if (t >= 2) {
      const k = small ? 9 : 18, bx = X(2);
      for (let i = 0; i < 7; i++) pen.box(g, bx - k / 2, Y(i + 1) + 1, k, Y(i) - Y(i + 1) - 2, 2, i < 5 ? 'rgba(217,100,12,.4)' : 'rgba(160,58,148,.4)');
      pen.text(g, small ? '2' : '2 줄고', bx + k, Y(6), fs, {al: 'left', c: VEL, w: 600}); pen.text(g, small ? '5' : '5 늘어서 만나요', bx + k, Y(2.5), fs, {al: 'left', c: RIMT, w: 600});
    }
    pen.line(g, P(S => S.rim), RIM, small ? 3 : 5); pen.line(g, P(S => S.v), VEL, small ? 3 : 5);
    const S = M.state(7, .1, t);
    pen.dot(g, X(t), Y(S.rim), small ? 4 : 7, RIM); pen.dot(g, X(t), Y(S.v), small ? 4 : 7, VEL);
    const q = X(T) + (small ? 4 : 10);
    if (S.roll) pen.text(g, small ? `${trim(S.v)} m/s` : '둘 다 5 m/s', q, Y(5), fs, {al: 'left', halo: 0, c: TIM, w: 600});
    pen.text(g, small ? '앞으로' : '앞으로 가는 속력', small ? q : X(.12), small ? Y(6.8) : Y(7) - 15, small ? 13 : 15, {al: 'left', c: VEL, w: 600});
    pen.text(g, small ? '테두리' : '테두리가 도는 빠르기', small ? q : X(.75), small ? Y(1.2) : Y(1.1), small ? 13 : 15, {al: 'left', c: RIMT, w: 600});
    const r = small ? 14 : 27, fl = h - (small ? 16 : 34), z = (x1 - x0 - r * 3) / 17.2;
    bowl(g, x0 + r * 1.4 + S.x * z, fl - r, r, S.turn * z / r);
    pen.text(g, S.roll ? '굴러요' : t > 0 ? '미끄러져요' : '', x0 + r * 1.4 + S.x * z + (S.x > 11 ? -r - 8 : r + 10), fl - r, fs, {al: S.x > 11 ? 'right' : 'left', c: S.roll ? TIM : FRI, w: 600});
  };
  /* 바닥에 닿은 점이 바닥을 쓸고 가는 빠르기 */
  const contact = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, fl = h - (small ? 66 : 140), r = small ? 31 : min(66, W / 12), on = still ? 3 : min(3, Math.floor((m.t % 7.2) / 1.1)), cw = W / 4;
    alley(g, w, h, m, fl);
    [0, 2 / 3, 4 / 3, 2].forEach((t, i) => {
      const S = M.state(7, .1, t), cx = A.x0 + cw * (i + (small ? .36 : .4)), slip = max(0, S.v - S.rim), k = small ? 6.6 : 15;
      if (i > on) { bowl(g, cx, fl - r, r, 0, {pale: 1, a: .35}); return; }
      /* 쓸린 자국 */
      if (slip > .1) for (let q = 0; q < 5; q++) pen.line(g, [[cx - r * .2 - slip * k * .9 * (q + 1) / 5, fl + 3 + (q % 2) * 4], [cx - r * .2 - slip * k * .9 * (q + 1) / 5 + slip * k * .12, fl + 3 + (q % 2) * 4]], 'rgba(120,70,30,.45)', small ? 1.6 : 3);
      bowl(g, cx, fl - r, r, S.turn * 1.1);
      pen.text(g, i === 3 ? '2초' : i ? `${num(t, 1)}초` : '던진 순간', cx, fl - r * 2 - (small ? 14 : 26), small ? 13 : fs, {c: C.soft, w: 600});
      pen.dot(g, cx, fl, small ? 4 : 7, FRI);
      if (slip > .1) pen.arrow(g, cx, fl, cx + slip * k, fl, FRI, small ? 4 : 7);
      pen.text(g, slip > .1 ? `${i === 1 || i === 2 ? '약 ' : ''}${trim(slip)} m/s` : '멈춤', cx, fl + (small ? 24 : 44), small ? 13 : 17, {c: slip > .1 ? FRI : TIM, w: 600});
      pen.text(g, slip > .1 ? '마찰 있음' : '마찰 없음', cx, fl + (small ? 46 : 76), small ? 13 : 15, {c: slip > .1 ? C.soft : TIM, w: slip > .1 ? 400 : 600});
    });
    if (!small) pen.text(g, '빨간 점은 바닥에 닿은 자리, 화살표는 그 점이 바닥을 쓸고 가는 빠르기예요', A.x0 + W / 2 - 10, A.y0 + 44, 16, {c: C.ink, w: 500});
  };
  /* 구르는 바퀴의 한 점이 그리는 길 */
  const bike = (g, x, y, r, a, truck) => {
    ring(g, x, y, r * (truck ? .8 : .93), '#2c3640', r * (truck ? .4 : .14));
    if (truck) { pen.dot(g, x, y, r * .62, '#b9c3cc'); pen.dot(g, x, y, r * .5, '#8d99a4'); ro2(g, x, y, a, () => { for (let i = 0; i < 6; i++) pen.dot(g, cos(i * PI / 3) * r * .34, sin(i * PI / 3) * r * .34, r * .06, '#49545f'); }); for (let i = 0; i < 26; i++) { const q = a + i * PI / 13; pen.line(g, [[x + cos(q) * r * .92, y + sin(q) * r * .92], [x + cos(q) * r, y + sin(q) * r]], '#5c6771', r * .04); } pen.dot(g, x, y, r * .14, '#dfe5ea'); return; }
    ring(g, x, y, r * .85, '#c3ccd4', r * .05);
    for (let i = 0; i < 14; i++) { const q = a + i * PI / 7; pen.line(g, [[x + cos(q + .5) * r * .09, y + sin(q + .5) * r * .09], [x + cos(q) * r * .84, y + sin(q) * r * .84]], '#a5b0ba', max(1, r * .018)); }
    pen.dot(g, x, y, r * .11, '#5b6773');
  };
  const ro2 = (g, x, y, a, f) => { g.save(); g.translate(x, y); g.rotate(a); f(); g.restore(); };
  const cycloid = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, fl = h - (small ? 40 : 92), R = small ? 42 : min(76, W / 10.4), x0 = A.x0 + (small ? 50 : 100), all = 2 * PI * 1.16, a = still ? PI * 1.5 : min(all, (m.t % 6.2) * 1.55), x = x0 + R * a;
    pen.fade(g, 0, 0, w, fl, '#dcebf7', '#f6f9f7'); pen.fade(g, 0, fl, w, h - fl, '#c7ccd1', '#dfe2e4'); pen.box(g, 0, fl, w, small ? 2 : 4, 0, '#9aa4ad'); veil(g, m, h, '249,250,250');
    for (let i = 0; i < 6; i++) pen.box(g, A.x0 + W * (i + .1) / 6, fl + (h - fl) * .72, W / 13, small ? 3 : 6, 1, '#fff');
    pen.line(g, Array.from({length: 90}, (_, i) => { const p = M.mark(all * i / 89); return [x0 + R * p.x, fl - R * p.y]; }), 'rgba(194,58,43,.18)', small ? 2 : 3);
    pen.line(g, Array.from({length: 60}, (_, i) => { const p = M.mark(a * i / 59); return [x0 + R * p.x, fl - R * p.y]; }), C.red, small ? 2.4 : 4);
    bike(g, x, fl - R, R, a);
    const p = M.mark(a), px = x0 + R * p.x, py = fl - R * p.y, u = small ? 30 : 62;
    pen.arrow(g, x, fl - R, x + u, fl - R, GO, small ? 4 : 7);
    pen.arrow(g, x, fl - 2 * R, x + 2 * u, fl - 2 * R, VEL, small ? 4 : 7);
    pen.text(g, '2v', x + 2 * u + (small ? 6 : 10), fl - 2 * R, fs + 1, {al: 'left', c: VEL, w: 600});
    pen.text(g, 'v', x + u + (small ? 6 : 10), fl - R, fs + 1, {al: 'left', c: GO, w: 600});
    pen.dot(g, x, fl, small ? 4 : 7, '#fff'); pen.dot(g, x, fl, small ? 2.6 : 5, TIM);
    pen.text(g, '닿은 점은 0', x, fl + (small ? 15 : 28), fs, {c: TIM, w: 600});
    pen.dot(g, px, py, small ? 6 : 10, '#fff'); pen.dot(g, px, py, small ? 4.6 : 7.6, C.red);
  };
  /* 진흙이 묻은 트럭 바퀴 */
  const truck = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, fl = h - (small ? 34 : 84), R = small ? 52 : min(118, (fl - A.y0) * .36), x = A.x0 + W * (small ? .46 : .46), y = fl - R, a = still ? .3 : m.t * 2.2;
    pen.fade(g, 0, 0, w, fl, '#dcebf7', '#f6f9f7'); pen.fade(g, 0, fl, w, h - fl, '#b9aa92', '#d2c6b0'); pen.box(g, 0, fl, w, small ? 2 : 4, 0, '#998a70'); veil(g, m, h, '249,250,250');
    pen.box(g, x - R * 2.6, fl - R * 3.1, R * 5.6, R * 1.3, R * .1, '#d9e3ea'); pen.box(g, x - R * 2.6, fl - R * 1.95, R * 5.6, R * .28, R * .05, '#66737f');
    g.beginPath(); g.arc(x, y, R * 1.2, PI, 2 * PI); g.closePath(); g.fillStyle = '#4b5762'; g.fill();
    bike(g, x, y, R, a, 1);
    for (const [Y, c] of [[fl - 2 * R, '#7b4d1f'], [fl, '#7b4d1f']]) { oval(g, x, Y, R * .19, R * .1, c); oval(g, x - R * .06, Y - R * .03, R * .08, R * .04, '#a06a32'); }
    pen.arrow(g, x, y, x + R * .9, y, GO, small ? 4.5 : 8);
    pen.chip(g, '10 m/s', x + R * 1.02 + (small ? 4 : 10), y, fs, {al: 'left', c: GO, W: w});
    if (ui.ans) { pen.arrow(g, x, fl - 2 * R, x + R * 1.8, fl - 2 * R, VEL, small ? 4.5 : 8); pen.chip(g, '20 m/s', x + R * 1.92, fl - 2 * R, fs, {al: 'left', c: VEL, W: w}); pen.chip(g, '0 m/s', x + R * .32, fl + (small ? 15 : 28), fs, {al: 'left', c: TIM, W: w}); }
    else { pen.chip(g, '꼭대기의 진흙 ?', x + R * .32, fl - 2 * R - (small ? 11 : 14), fs, {al: 'left', c: '#7b4d1f', W: w}); pen.chip(g, '닿은 진흙 ?', x + R * .32, fl + (small ? 15 : 28), fs, {al: 'left', c: '#7b4d1f', W: w}); }
  };
  /* 두 레인을 견준다 */
  const double = (g, w, h, m) => {
    const {s, b, ui, small, fs, A} = m, G = geoB(m), L = [[b, G.y1, 1], [s, G.fl, 0]], end = max(...L.map(([q]) => (LANE_M + .3 - M.dRoll(q.v0, q.mu)) / vOf(q) + tOf(q))), hold = m.hold || (ui.k && m.hot === 'v0') || ui.wait === 1 && !m.after && !m.ui.go, t = hold || !ui.go ? 0 : clockB(m, clamp(end, 1.5, 6));
    alley(g, w, h, m, ui.solo ? G.fl - (small ? 8 : 18) : G.y1 - (small ? 7 : 14));
    if (!ui.solo) pen.line(g, [[A.x0, G.y1 + (small ? 26 : 50)], [w, G.y1 + (small ? 26 : 50)]], 'rgba(150,100,40,.25)', 1.5);
    for (const [q, y, pale] of L) {
      if (pale && ui.solo) continue;
      const R = laneRun(g, m, G, y, q, t, {strobe: .5, pale, plain: ui.solo && !ui.go}), top = y - G.r * 2, c = pale ? GREY : VEL, k = small ? 7 : 15;
      if (!t) { pen.arrow(g, G.x0 + G.r, y - G.r, G.x0 + G.r + q.v0 * k, y - G.r, c, small ? 4 : 7); pen.chip(g, `${trim(q.v0)} m/s`, G.x0 + G.r + q.v0 * k + (small ? 10 : 24), y - G.r, fs, {al: 'left', c, W: w}); }
      else if (t >= R.T && R.d1 < LANE_M) {
        const edge = R.X(R.d1) > w - (small ? 180 : 330);
        pen.chip(g, `${num(R.T, small ? 1 : 2)}초부터 ${trim(vOf(q), 2)} m/s`, R.X(R.d1) + (edge ? 6 : -6), top - (small ? 14 : 22), small ? 13 : fs, {al: edge ? 'right' : 'left', c: pale ? GREY : TIM, W: w});
      }
      pen.text(g, `마찰 계수 ${num(q.mu, 2)}`, w - (small ? 8 : 34), y + (small ? 18 : 30), small ? 13 : 15, {al: 'right', halo: 0, c: pale ? GREY : '#8a3a2e', w: 600});
    }
    if (ui.k && !t) pen.knob(g, G.x0 + G.r + s.v0 * (small ? 7 : 15), G.fl - G.r, VEL, 'x', m.hot === 'v0' || m.hold === 'v0', small ? 10 : 13);
  };

  const ball = {
    k: '볼링공', nick: '미끄러지다 구르기', s: {v0: 7, mu: .1}, b: {v0: 7, mu: .1}, act: 'mu', cols: '1.05fr 1.05fr 1.35fr',
    n: {
      v0: {i: 1, at: [0, 0], n: '던진 속력', u: 'm/s', d: 1, fmt: v => trim(v), min: 3, max: 8, step: .5, x0: 0, c: '#46596a'},
      mu: {i: 1, at: [0, 1], n: '바닥의 마찰 계수', u: '', d: 2, min: .1, max: .3, step: .05, x0: .1, c: FRI},
      a: {at: [1, 1], n: '느려지는 정도', u: 'm/s²', d: 1, fmt: v => trim(v), c: BP, f: s => M.slow(s.mu), lo: () => 0, e: s => `${tint(FRI, num(s.mu, 2))} × 10 m/s²`},
      v: {at: [2, 0], n: '구를 때의 속력', u: 'm/s', d: 2, fmt: v => trim(v, 2), c: VEL, f: vOf, lo: () => 0, e: s => `${tint('#46596a', trim(s.v0) + ' m/s')} × 5/7`},
      t: {at: [2, 1], n: '구르기까지 걸린 시간', u: '초', d: 2, fmt: v => trim(v, 2), c: TIM, f: tOf, lo: () => 0, e: s => `(${trim(s.v0)} − ${tint(VEL, trim(vOf(s), 2))}) ÷ ${tint(BP, trim(M.slow(s.mu)))}`},
    },
    l: [['v0', 'v', '언제나 7분의 5'], ['v0', 't'], ['mu', 'a'], ['a', 't', '빨리 붙잡을수록 짧아요']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '돌지 않게 밀어 던진 볼링공은<br>어떻게 나아갈까요?', p: '7 m/s로 반듯하게 밀어 던져요. 처음에는 전혀 돌지 않고 바닥을 미끄러져요.',
        show: [], fix: 1, ui: {one: 1}, ask: ['느려지다 멈춘다', '느려지다 고르게 간다', '내내 7 m/s로 간다'],
        a: {h: '5 m/s까지 느려지고<br>그다음은 고르게 굴러가요', show: ['v'], ui: {one: 1, go: 1}, p: ['처음에 느려지는 것은 맞아요. 그런데 2초 뒤부터는 더 느려지지 않아요.', '맞아요. 2초 뒤에 구르기 시작하면 더 느려지지 않아요. 까닭을 볼까요?', '미끄러지는 동안에는 바닥이 뒤로 붙잡아요. 구르기 시작한 뒤에는 고르게 가요.']},
        go: '왜 5 m/s일까요?',
      },
      {
        k: '마찰', h: '마찰력 하나가<br>두 가지 일을 해요', p: '바닥의 마찰력은 뒤로 향해요. 앞으로 가는 공을 붙잡으면서, 공의 아래쪽을 뒤로 당겨 돌게 해요. 공은 회전 관성이 0.4MR²으로 작아서, 속력이 1 줄 때 테두리가 도는 빠르기는 2.5나 늘어요.',
        show: ['v', 'a'], lit: ['mu', 'a'], fix: 1, ui: {grip: 1},
      },
      {
        k: '두 빠르기', h: '2만큼 줄고 5만큼 늘면<br>두 빠르기가 만나요', p: '앞으로 가는 속력은 7에서 1초에 1씩 줄고, 테두리가 도는 빠르기는 0에서 2.5씩 늘어요. 2초 뒤 둘 다 5 m/s가 되면 미끄러지지 않고 굴러요.',
        show: ['v', 'a', 't'], lit: ['a', 'v', 't'], fix: 1, ui: {meet: 1},
      },
      {
        k: '닿은 점', h: '바닥에 닿은 점이 멈추면<br>마찰력도 사라져요', p: '닿은 점은 앞으로 가는 속력에서 도는 빠르기를 뺀 만큼 바닥을 쓸고 가요. 구르기 시작하면 이 빠르기가 0이 돼요. 쓸리지 않으니 바닥이 더는 붙잡지 않아요.',
        show: ['v', 'a', 't'], lit: ['v', 't'], fix: 1, ui: {contact: 1},
      },
      {
        k: '바퀴', h: '바퀴의 꼭대기는<br>2배로 빨리 가요', p: '구르는 자전거 바퀴에 찍은 빨간 점을 따라가 보세요. 바닥에 닿을 때마다 멈췄다가 꼭대기에서 가장 빨라요. 앞으로 가는 v에 도는 v가 바닥에서는 지워지고 꼭대기에서는 더해져요.',
        show: ['v', 'a', 't'], lit: ['v'], fix: 1, ui: {bike: 1},
      },
      {
        k: '거친 바닥', h: '더 거친 바닥에서는<br>일찍 구를 뿐이에요', p: '마찰 계수가 2배면 1초 만에 구르기 시작해요. 줄어드는 것도 늘어나는 것도 2배 빨라져서, 만나는 속력은 똑같이 5 m/s예요.',
        s: {v0: 7, mu: .2}, b: {v0: 7, mu: .1}, fix: 1, ui: {two: 1, go: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(tOf(s), 2)}초 뒤 ${trim(vOf(s), 2)} m/s로<br>구르기 시작해요`, p: '화살표 끝을 끌어 던지는 속력을 바꾸고, 아래에서 바닥을 바꿔 보세요. 회색은 7 m/s로 마찰 계수 0.10인 바닥에 던진 공이에요. <b>t = 2v₀ ÷ 7μg</b>, <b>v = 5v₀ ÷ 7</b>',
        s: {v0: 5, mu: .1}, b: {v0: 7, mu: .1}, act: 'v0', ui: {two: 1, go: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '3.5 m/s로 밀어 던지면<br>구를 때의 속력은 얼마일까요?', p: '처음에는 돌지 않아요. 앞으로 가는 속력이 2만큼 줄 때 테두리는 5만큼 빨라져요.',
            s: {v0: 3.5, mu: .15}, b: {v0: 3.5, mu: .15}, act: 'v0', show: [], fix: 1, ui: {two: 1, solo: 1}, after: {go: 1}, then: m => { m.t = 0; }, ask: ['1.75 m/s', '2.5 m/s', '3.5 m/s'], ok: 1,
            yes: '맞았어요. 2.5 m/s예요', yp: '3.5를 7칸으로 나누면 한 칸이 0.5예요. 두 칸이 줄고 다섯 칸이 남으니 3.5 × 5 ÷ 7 = 2.5 m/s예요. 마찰 계수는 몰라도 돼요.',
            why: ['절반으로 줄었다고 본 값이에요. 줄어드는 몫과 늘어나는 몫은 2:5예요.', '', '미끄러지는 동안에는 바닥이 뒤로 붙잡아요.'],
          },
          {
            h: '10 m/s로 달리는 트럭,<br>바퀴에 묻은 진흙의 속력은?', p: '진흙 하나는 바퀴의 꼭대기에, 하나는 바닥에 닿은 자리에 있어요. 길에 서서 잰 속력이에요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {truck: 1}, after: {ans: 1}, ask: ['둘 다 10 m/s', '20 m/s와 0 m/s', '10 m/s와 0 m/s'], ok: 1,
            yes: '맞았어요. 20 m/s와 0 m/s예요', yp: '바퀴의 가운데는 10 m/s로 가고 테두리도 10 m/s로 돌아요. 꼭대기에서는 10 + 10, 바닥에서는 10 − 10이에요.',
            why: ['10 m/s로 가는 것은 바퀴의 가운데예요. 테두리는 돌기까지 해요.', '', '바닥에 닿은 점이 멈춘 것은 맞아요. 꼭대기에서는 도는 빠르기가 어느 쪽을 향할까요?'],
          },
          {
            h: '던진 지 1초 만에 구르게<br>바닥을 골라 보세요', p: '던지는 속력은 7 m/s예요. 마찰 계수를 정하고 던져 보세요.',
            s: {v0: 7, mu: .1}, b: {v0: 7, mu: .1}, show: [], fix: ['v0'], ui: {two: 1, solo: 1, wait: 1}, btn: '던지기', throw: m => { m.ui.go = 1; return .75 + (tOf(m.s) + .5) / .8; }, after: {wait: 0, go: 1},
            ok: m => abs(m.s.mu - .2) < .001, yes: '맞았어요. 0.2예요', yp: '속력이 7에서 5로 2만큼 줄어야 해요. 1초에 2 m/s씩 줄려면 μ × 10 = 2, μ = 0.2예요.',
            no: m => { m.ui.go = 0; return `구르기까지 ${num(tOf(m.s), 2)}초 걸렸어요. 더 ${tOf(m.s) > 1 ? '거친' : '매끄러운'} 바닥으로 바꿔 보세요.`; },
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geoB(m), t = still ? 0 : m.t % 99; return t < .75 || m.hold ? [{id: 'v0', x: G.x0 + G.r + m.s.v0 * (m.small ? 7 : 15), y: G.fl - G.r, r: 34}] : [{id: 'v0', x: G.x0 + G.r + m.s.v0 * (m.small ? 7 : 15), y: G.fl - G.r, r: 22}]; },
    pull(m, id, x) { const G = geoB(m); m.set({v0: clamp(round((x - G.x0 - G.r) / (m.small ? 7 : 15) * 2) / 2, 3, 8)}, 'v0'); m.t = 0; },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.one) return single(g, w, h, m);
      if (ui.grip) return grip(g, w, h, m);
      if (ui.meet) return meet(g, w, h, m);
      if (ui.contact) return contact(g, w, h, m);
      if (ui.bike) return cycloid(g, w, h, m);
      if (ui.truck) return truck(g, w, h, m);
      double(g, w, h, m);
    },
  };
  Flow.add('G1-08', {parts: [incline, ball]});
})();
