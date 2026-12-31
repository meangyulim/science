/* E11-01 등전위면
   ① 지도: 대전된 금속 덩어리(높은 전위)와 접지한 금속판(0 V) 사이의 등전위선. 같은 그림을 산의 등고선으로도, 층층이 쌓은 모형으로도 보여 준다.
   ② 점전하: 10 V 마다 그린 동그란 등전위선. 옆에서 보면 뾰족한 산(+)이나 깊은 구덩이(−)가 된다.
   계산은 E11-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.E11_01;
  const {min, max, abs, round, floor, PI, sin, cos, atan2, hypot} = Math;
  const GAP = C.green, VOL = C.blue, EF = C.plum, FO = C.orange, FOT = C.orangeT, POS = C.red, GREY = '#76838f';
  const HOT = ['#e9effb', '#dfe5f7', '#e2daf0', '#ecd0e2', '#f3c2ca', '#f3aea3', '#e9907d'], LAND = ['#e2efd0', '#cfe3b4', '#bdd497', '#d2ca92', '#dbb984', '#cda271', '#b98660'];
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const ramp = (L, u) => { const x = clamp(u, 0, 1) * (L.length - 1), i = min(L.length - 2, floor(x)), a = hex(L[i]), b = hex(L[i + 1]); return a.map((v, j) => round(mix(v, b[j], x - i))); };
  const css = (c, k = 1, a = 1) => `rgba(${c.map(v => round(v * k)).join()},${a})`;
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, m, h, c = '250,249,254') => {
    const {A} = m;
    if (!A.x0) return;
    const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, A.x0 - 69, h);
    g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h);
  };
  const plus = (g, x, y, r, neg, c = '#fff') => { const w = max(2, r * .34); pen.line(g, [[x - r * .5, y], [x + r * .5, y]], c, w); if (!neg) pen.line(g, [[x, y - r * .5], [x, y + r * .5]], c, w); };
  const grain = (g, x, y, r, q = 1) => { pen.ball(g, x, y, r, q > 0 ? '#e0604f' : '#4b8fd0'); plus(g, x, y, r, q < 0); };
  const route = (g, p, c, w, dash) => { pen.line(g, p, 'rgba(255,255,255,.85)', w + 3); pen.line(g, p, c, w, dash); };
  /* 길 위에서 u(0~1) 만큼 간 자리 */
  const along = (p, u) => {
    let L = 0; const d = [0];
    for (let i = 1; i < p.length; i++) d.push(L += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const t = clamp(u, 0, 1) * L; let i = 1; while (i < p.length - 1 && d[i] < t) i++;
    const k = (t - d[i - 1]) / max(1e-9, d[i] - d[i - 1]);
    return [mix(p[i - 1][0], p[i][0], k), mix(p[i - 1][1], p[i][1], k)];
  };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    const k = clamp((u - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1);
    return mix(K[i][1], K[i + 1][1], k * k * (3 - 2 * k));
  };
  const again = m => { m.t = 0; };
  /* 가만히 놓은 전하가 지나는 자리(1초에 60칸). pull(x, y) 은 그 자리의 가속도, end 가 참이면 거기서 멈춘다 */
  const kept = {};
  const fly = (id, x, y, T, pull, end) => {
    if (kept[id]) return kept[id];
    const p = [[x, y]], h = 1 / 240;
    let u = 0, v = 0, on = true;
    for (let i = 1; i <= T * 240; i++) {
      if (on) { const a = pull(x, y); u += a[0] * h; v += a[1] * h; x += u * h; y += v * h; on = !end(x, y); }
      if (i % 4 === 0) p.push([x, y]);
      if (!on && i % 4 === 0) break;
    }
    return (kept[id] = p);
  };
  /* 놓고, 움직이고, 흐려졌다가 다시 놓기: wait 초 기다린 뒤 움직이고 T 초마다 되풀이. [지금 칸, 진하기] */
  const drop = (t, p, T, wait = .8) => { const u = t % T; return [min(p.length - 1, max(0, round((u - wait) * 60))), clamp(min(u / .3, (T - u) / .35), 0, 1)]; };
  /* G 를 주면 그림판 밖으로 나간 것은 그리지 않는다 */
  const faint = (g, a, f, G) => { if (a < .02) return; g.save(); if (G) { g.beginPath(); g.rect(G.x0, G.y0, G.x1 - G.x0, G.y1 - G.y0); g.clip(); } g.globalAlpha = a; f(); g.restore(); };
  const ease = (m, e, L) => { for (const k in L) { const v = m.mem[k] ?? L[k]; m.mem[k] = abs(L[k] - v) < .002 ? L[k] : mix(v, L[k], 1 - Math.exp(-e * 3.2)); } };

  /* ═══ ① 지도 ═══ */
  const RINGS = [1, 2, 3, 4, 5, 6].map(n => M.ring(n));
  const TRACK = Array.from({length: 61}, (_, i) => { const t = PI * i / 60, r = M.radius(M.MID, t); return [r * cos(t), r * sin(t)]; });
  const geo = m => {
    const {w, h, A, small, ui} = m, k = m.mem.k ?? (ui.k || 0), wide = !!A.x0, leg = small ? 0 : 92, x0 = A.x0 + (small ? 6 : 8), x1 = w - (small ? 6 : 22) - leg, y0 = A.y0 - (small ? 2 : 0), yb = h - (small ? 7 : 18);
    const z = min((x1 - x0) / (wide ? 44 : 39.6), (yb - y0) / 27.6), y1 = min(yb, y0 + z * 27.6), W = min(x1 - x0, z * (wide ? 47 : 56)), bx = wide ? x1 - W : x0, cx = bx + (M.A + (small ? 1.5 : wide ? 5.4 : 6.5)) * z, sq = mix(1, .43, k), up = (small ? .92 : 1.12) * z * 1.25 * k;
    const cy = mix((y0 + y1) / 2, y0 + (y1 - y0) * .64, k);
    return {k, x0: bx, x1: bx + W, y0, y1, z, cx, cy, sq, up, T: (x, y, n = 0) => [cx + x * z, cy - y * z * sq - n * up]};
  };
  const paper = (g, w, h, land) => pen.fade(g, 0, 0, w, h, ...(land ? ['#eaf2f6', '#f8faf4'] : ['#e6dff6', '#f8f6fd']));
  /* 층층이 쌓은 지도. k 0 이면 납작한 지도, 1 이면 옆에서 본 산 */
  const relief = (g, m, G, land) => {
    const {small} = m, {T, k, z} = G, L = land ? LAND : HOT, Y = mix(14.6, 20.4, k), a = T(-M.A, Y), b = T((G.x1 - G.cx) / z, -Y);
    g.save();
    g.beginPath(); g.roundRect(G.x0, G.y0, G.x1 - G.x0, G.y1 - G.y0, small ? 10 : 16); g.clip();
    if (k < .98) { g.globalAlpha = 1 - k; pen.box(g, G.x0, G.y0, G.x1 - G.x0, G.y1 - G.y0, 0, land ? '#edf5e0' : '#fff'); g.globalAlpha = 1; }
    g.fillStyle = L[0]; g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
    g.beginPath(); g.rect(a[0], G.y0 - 50, b[0] - a[0], b[1] - G.y0 + 50); g.clip();
    RINGS.forEach((p, i) => {
      const n = i + 1, c = hex(L[n]), top = p.map(q => T(q[0], q[1], n));
      const dy = G.up;
      if (dy > 1) for (let d = dy; d > 0; d -= 1.6) pen.area(g, top.map(q => [q[0], q[1] + d]), css(c, .8));
      pen.area(g, top, L[n]);
      pen.line(g, [...top, top[0]], land ? 'rgba(122,88,52,.75)' : 'rgba(92,70,150,.72)', small ? 1.3 : 1.9);
    });
    g.restore();
    /* 접지한 금속판 또는 강 */
    const w = small ? 6 : 11;
    if (land) { g.fillStyle = '#8cc3e8'; g.fillRect(a[0] - w * 1.5, max(G.y0, a[1]), w * 1.5, min(G.y1, b[1]) - max(G.y0, a[1])); } else {
      const s = g.createLinearGradient(a[0] - w, 0, a[0], 0); s.addColorStop(0, '#8a97a5'); s.addColorStop(.5, '#dbe2e9'); s.addColorStop(1, '#97a4b1');
      g.fillStyle = s; g.fillRect(a[0] - w, max(G.y0, a[1]), w, min(G.y1, b[1]) - max(G.y0, a[1]));
    }
  };
  /* 선마다 적는 값 */
  const marks = (g, m, G, land) => {
    const {small, s, ui} = m, {T, k} = G, px = small ? 13 : 15, dV = land ? 100 : s.V, th = small ? -.42 : mix(-.62, -.5, k);
    for (let n = 1; n <= 6; n++) {
      if (small && (n === 5 || n === 4 && k > .3)) continue;
      let a = n === 1 && k < .5 ? (land ? .3 : small ? -.4 : -.36) : th;
      /* 카드가 좁으면 맨 바깥 숫자가 밖으로 나가지 않게 선을 따라 옮긴다 */
      for (let i = 0; i < 12 && n === 1 && k < .5 && T(M.radius(1, a) * cos(a), 0)[0] > G.x1 - 18; i++) a += a > 0 ? .06 : -.06;
      const r = n === 6 ? 0 : M.radius(n, a), [x, y] = n === 6 ? T(-.4, .4, 6) : T(r * cos(a), r * sin(a), n);
      if (n === 6) { pen.text(g, `${num(6 * dV)}${land ? ' m' : ' V'}`, x, y, small ? 13.5 : 17, {w: 600, halo: 0, c: land ? '#fff' : '#fff'}); continue; }
      pen.text(g, `${num(n * dV)}`, x, y, px, {c: land ? '#6d4b28' : '#4d3d86', w: 600, halo: 4, hc: css(hex((land ? LAND : HOT)[n]))});
    }
    const x = T(-M.A, 0)[0], y = k > .5 ? T(0, -20.4)[1] + (small ? 5 : 16) : G.y1 - (small ? 16 : 26);
    if (!ui.nz) pen.chip(g, land ? '강 0 m' : '금속판 0 V', x - (small ? 8 : 14), y, small ? 13 : 14, {al: 'left', c: land ? '#2f6f9c' : C.soft, W: m.w});
  };
  /* 높이(전위)의 색 */
  const legend = (g, m, G, land, v) => {
    if (m.small) return;
    const x = G.x1 + 30, y0 = G.y0 + 46, y1 = G.y1 - 26, L = land ? LAND : HOT, dV = land ? 100 : m.s.V;
    pen.text(g, land ? '높이' : '전위', x + 20, y0 - 24, 15, {w: 600, c: land ? '#6d4b28' : '#4d3d86'});
    const H = (y1 - y0) / 7;
    for (let n = 0; n <= 6; n++) {
      g.fillStyle = L[n]; g.fillRect(x, y1 - H * (n + 1), 20, H + .6);
      pen.text(g, `${num(n * dV)}`, x + 27, y1 - H * (n + .5), 14, {al: 'left', c: C.soft, halo: 3});
    }
    g.strokeStyle = 'rgba(80,70,110,.35)'; g.lineWidth = 1; g.strokeRect(x, y0, 20, y1 - y0);
    if (v != null) pen.area(g, [[x - 2, y1 - H * (v + .5)], [x - 13, y1 - H * (v + .5) - 7], [x - 13, y1 - H * (v + .5) + 7]], C.ink);
  };
  const hiker = (g, x, y, s, t, c, back) => {
    const q = still ? .5 : sin(t * 7), d = back ? -1 : 1;
    pen.line(g, [[x - q * .16 * s, y], [x, y - .36 * s], [x + q * .16 * s, y]], '#3b4a63', .12 * s);
    pen.box(g, x - .13 * s, y - .72 * s, .26 * s, .4 * s, .08 * s, c);
    pen.box(g, x - d * .13 * s - (d > 0 ? .13 * s : 0), y - .7 * s, .13 * s, .28 * s, .05 * s, '#7b5a2e');
    pen.line(g, [[x + d * .06 * s, y - .58 * s], [x + d * .24 * s, y - .42 * s], [x + d * .28 * s, y - .02 * s]], '#7b5a2e', .05 * s);
    pen.dot(g, x, y - .84 * s, .13 * s, '#f0c39c');
    g.beginPath(); g.arc(x, y - .87 * s, .14 * s, PI, 0); g.fillStyle = '#e9b93c'; g.fill();
  };
  /* 산을 오르는 두 길. 번호 1 인 선에서 꼭대기까지 */
  const ROAD = [[PI + .62, '#c8402f', 'A'], [-.3, '#2360c4', 'B']].map(([th, c, n]) => { const r = M.radius(5.98, th); return {c, n, p: M.run(r * cos(th), r * sin(th), 1).p.reverse()}; });
  /* 마찰 없이 굴러 내려가기: 빠르기² 은 잃은 전위에 비례한다. 점마다 닿는 시각을 구해 둔다 */
  const PUSH = 6;
  ROAD.forEach(r => {
    const p = [...r.p].reverse(), n0 = M.level(...p[0]);
    let t = 0, v = 0;
    r.roll = p.map((q, i) => { if (i) { const w = Math.sqrt(2 * PUSH * max(1e-4, n0 - M.level(...q))); t += 2 * hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) / (v + w); v = w; } return [t, ...q]; });
  });
  const rolled = (L, t) => { let i = 1; while (i < L.length - 1 && L[i][0] < t) i++; const k = clamp((t - L[i - 1][0]) / (L[i][0] - L[i - 1][0]), 0, 1); return [mix(L[i - 1][1], L[i][1], k), mix(L[i - 1][2], L[i][2], k)]; };
  /* 지도 위에 놓은 전하. V 는 선 하나의 전위차 */
  const free = (x, y, V) => fly(['지도', x.toFixed(2), y.toFixed(2), V].join(), x, y, 3.4, (x, y) => { const d = M.slope(x, y), a = PUSH * d.e * V / 10; return [d.x * a, d.y * a]; }, (x, y) => x < -M.A + .5 || hypot(x, y) > 40);
  const ROAD_L = ROAD.map(({p}) => p.reduce((L, q, i) => (i ? L + hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0));
  const lift = (G, p) => p.map(q => G.T(q[0], q[1], G.k ? clamp(floor(M.level(...q) + 1e-6), 0, 6) : 0));
  /* 전기장 화살표의 길이(px): 세기에 비례 */
  const LEN = (m, E) => E * (m.small ? .034 : .062);
  const arrowE = (g, m, x, y, dir, E, o = {}) => { const L = LEN(m, E), X = x + dir.x * L, Y = y - dir.y * L; pen.line(g, [[x, y], [X - dir.x * 8, Y + dir.y * 8]], 'rgba(255,255,255,.8)', (o.w || 5) + 3); pen.arrow(g, x, y, X, Y, o.c || EF, o.w || (m.small ? 4 : 6)); return [X, Y]; };
  const lattice = (g, m, G) => {
    const {small, s} = m, {T, z} = G, st = small ? 5.6 : 4;
    for (let y = -12; y <= 12.1; y += st) for (let x = -10; x < (G.x1 - G.cx) / z - 1; x += st) {
      const n = M.level(x, y);
      if (n > 5.6 || n < .12) continue;
      const d = M.slope(x, y), [X, Y] = T(x, y), L = clamp(d.e * 44, 9, 34) * (small ? .62 : 1);
      if (Y < G.y0 + 8 || Y > G.y1 - 8) continue;
      pen.arrow(g, X - d.x * L / 2, Y + d.y * L / 2, X + d.x * L / 2, Y - d.y * L / 2, 'rgba(150,60,150,.6)', small ? 1.8 : 3);
    }
  };
  const ED = s => M.field(s.V, s.d);
  const map = {
    k: '지도', nick: '전위의 지도', s: {d: 2, V: 10}, b: {d: 2, V: 10}, act: 'd', cols: '1.05fr 1fr 1.1fr',
    n: {
      d: {i: 1, at: [0, 0], n: '이웃한 선의 간격', u: 'cm', min: 1, max: 4, step: .5, d: 1, fmt: v => trim(v, 1), x0: .5, c: GAP},
      V: {i: 1, at: [0, 1], n: '이웃한 선의 전위차', u: 'V', min: 10, max: 30, step: 10, c: VOL},
      E: {at: [1, .5], n: '전기장', u: 'V/m', c: EF, f: ED, e: s => `${tint(VOL, num(s.V) + ' V')} ÷ ${tint(GAP, trim(s.d / 100, 3) + ' m')}`},
      F: {at: [2, .5], n: '+1 μC이 받는 힘', u: 'mN', d: 2, fmt: v => trim(v, 2), c: FO, t: FOT, f: s => M.push(ED(s)), e: s => `1 μC × ${tint(EF, num(ED(s)) + ' V/m')}`},
    },
    l: [['d', 'E', '좁을수록 세요'], ['V', 'E', '많이 떨어질수록 세요'], ['E', 'F', '전기장이 밀어요']],
    steps: [
      {
        k: '예상', h: '등산 지도예요. A길과 B길<br>가운데 어디가 더 가파를까요?', p: '같은 선 위는 높이가 모두 같아요. 선 하나를 넘을 때마다 100 m씩 높아져요.',
        s: {d: 2, V: 10}, show: [], lit: [], fix: 1, ui: {land: 1, road: 1, k: 0}, ask: ['촘촘한 A길', '성긴 B길', '똑같아요'],
        a: {h: '선이 촘촘한 A길이<br>훨씬 가팔라요', p: ['맞아요. 두 길 모두 500 m를 오르는데 A길은 거리가 짧아요. 선이 촘촘한 곳이 비탈이 급한 곳이에요.', '선이 성기면 한참 걸어야 100 m가 높아져요. 그래서 B길은 완만해요.', '오르는 높이는 같아요. 하지만 A길은 짧은 거리에서 그만큼을 올라야 해요.'], show: [], ui: {land: 1, road: 1, k: 1, go: 1}},
        go: '전기장도 이렇게 읽을까요?',
      },
      {
        k: '전위', h: '높이를 전위로 바꾸면<br>전기장의 지도가 돼요', p: '가운데 금속 덩어리는 60 V, 왼쪽 금속판은 0 V예요. 전위가 같은 곳을 이은 선이 <b>등전위선</b>이에요. +전하는 이 비탈을 굴러 내려가요.',
        s: {d: 2, V: 10}, show: [], lit: ['V'], fix: 1, ui: {k: 1, roll: 1},
      },
      {
        k: '간격', h: '간격이 좁은 곳에서<br>전기장이 세요', p: '왼쪽 P에서는 1 cm 만에 10 V가 떨어져요. 1 m라면 1000 V가 떨어지는 셈이지요. 회색 자리에서는 4 cm를 가야 10 V예요. <b>E = ΔV/Δd</b>',
        s: {d: 1, V: 10}, b: {d: 4, V: 10}, show: ['E'], lit: ['d', 'V', 'E'], fix: 1, ui: {P: 1, E: 1, ghost: 1, glide: 1},
      },
      {
        k: '방향', h: '전기장은 등전위선에<br>언제나 수직이에요', p: '비탈에 놓은 공이 가장 가파른 쪽으로 구르는 것과 같아요. 화살표는 어디서나 선을 직각으로 가로질러 <b>전위가 낮은 쪽</b>을 가리켜요. P를 끌어 보세요.',
        s: {d: 2, V: 10}, show: ['E'], lit: ['E'], fix: ['V'], ui: {P: 1, E: 1, all: 1, perp: 1, grab: 1},
      },
      {
        k: '따라가기', h: '같은 선을 따라 옮기면<br>한 일이 0이에요', p: '등고선을 따라 걸으면 높이가 그대로인 것과 같아요. 초록 길은 내내 30 V라서 전기력이 하는 일이 0이고, 주황 길은 20 V로 내려가면서 10 μJ의 일을 해요.',
        s: {d: 2, V: 10}, show: ['E'], lit: ['V'], fix: 1, ui: {walk: 1},
      },
      {
        k: '힘', h: '전하를 놓으면 그 자리의<br>전기장이 밀어요', p: '금속 덩어리와 판이 둘레에 전기장을 만들어 두었어요. +1 μC은 멀리 있는 덩어리가 아니라 바로 그 자리의 전기장에서 힘을 받아요. 1 cm인 곳에서 1 mN이에요.',
        s: {d: 1, V: 10}, b: {d: 1, V: 10}, show: ['E', 'F'], lit: ['d', 'E', 'F'], fix: 1, ui: {P: 1, F: 1, web: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `10원짜리만 한 틈이라도<br>전기장은 ${num(ED(s))} V/m예요`, p: '',
        s: {d: 1.5, V: 20}, b: {d: 4, V: 10}, ui: {P: 1, E: 1, F: 1, grab: 1, ghost: 1, free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전기장이 500 V/m인 자리에<br>P를 놓아 보세요', p: '이웃한 등전위선은 10 V씩 차이 나요. P를 끌어 자리를 정하고 확인을 눌러 보세요.',
            s: {d: 4, V: 10}, b: {d: 4, V: 10}, show: [], fix: ['V'], ui: {P: 1, grab: 1, gap: 1}, after: {E: 1, free: 1}, then: again, btn: '확인', ok: m => m.s.d === 2,
            yes: '맞았어요. 간격이 2 cm인 곳이에요', yp: '2 cm는 0.02 m예요. 10 ÷ 0.02 = 500 V/m가 돼요.', no: ({s}) => (s.d > 2 ? `여기는 ${num(ED(s))} V/m예요. 간격이 더 좁은 곳을 찾아보세요.` : `여기는 ${num(ED(s))} V/m라서 너무 세요. 간격이 조금 더 넓은 곳이에요.`),
          },
          {
            h: '같은 전하를 세 길로 옮겨요.<br>한 일이 같은 두 길은?', p: '+1 μC을 화살표를 따라 옮길 때 전기력이 한 일을 견주어 보세요.',
            s: {d: 2, V: 10}, b: {d: 2, V: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {three: 1}, after: {three: 2}, then: again, ask: ['①과 ②', '②와 ③', '①과 ③'], ok: 1,
            yes: '맞았어요. ②와 ③이에요', yp: '둘 다 40 V에서 20 V로 내려가니 20 μJ로 같아요. 길이가 달라도 상관없어요. ①은 같은 선 위라서 0이에요.',
            why: ['①은 길지만 내내 같은 선 위에 있어요. 전위가 달라지지 않아요.', '', '길이가 비슷한 것끼리 고른 것 같아요. 일은 길이가 아니라 전위차로 정해져요.'],
          },
          {
            h: '선의 간격이 똑같아요.<br>어느 쪽 전기장이 더 셀까요?', p: '두 지도 모두 선이 2 cm마다 있어요. 선에 적힌 값을 잘 보세요.',
            s: {d: 2, V: 10}, b: {d: 2, V: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {two: 1}, after: {two: 2}, then: again, ask: ['왼쪽 지도', '오른쪽 지도', '둘이 같아요'], ok: 1,
            yes: '맞았어요. 오른쪽이 2배 세요', yp: '오른쪽은 2 cm마다 20 V가 떨어져서 1000 V/m, 왼쪽은 500 V/m예요. 지도를 견줄 때는 선 하나가 몇 V인지부터 봐야 해요.',
            why: ['왼쪽은 2 cm 가는 동안 10 V만 떨어져요.', '', '간격만 보면 같아 보여요. 선 하나를 넘을 때 떨어지는 전위도 같을까요?'],
          },
          {
            h: 'P에서 전기장의 방향은<br>어느 화살표일까요?', p: '가운데가 60 V, 왼쪽 판이 0 V인 지도예요.',
            s: {d: 1.5, V: 10}, b: {d: 1.5, V: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {P: 1, pick: 1}, after: {pick: 2, free: 1}, then: again, ask: ['화살표 ㄱ', '화살표 ㄴ', '화살표 ㄷ'], ok: 0,
            yes: '맞았어요. ㄱ이에요', yp: 'ㄱ만 등전위선과 직각으로 만나면서 전위가 낮은 쪽을 가리켜요. 판이 있는 쪽으로 똑바로 가는 것이 아니에요.',
            why: ['', 'ㄴ은 등전위선을 따라가요. 그쪽으로는 전위가 달라지지 않아요.', 'ㄷ은 선과 직각이지만 전위가 높아지는 쪽이에요.'],
          },
        ],
      },
    ],
    enter(m, st) { if (still || m.task) m.mem.k = m.ui.k || 0; },
    /* 값을 바꾸는 동안에는 놓은 전하를 거두고, 바꾼 값으로 처음부터 다시 놓는다 */
    touch(m) { if (m.ui.free) m.t = 0; },
    tick(m, e) { const v = m.ui.k || 0; if (still) m.mem.k = v; else ease(m, e, {k: v}); },
    knobs(m) {
      if (!m.ui.grab || (m.mem.k || 0) > .05) return [];
      const G = geo(m), p = M.at(clamp(m.s.d, 1, 4)), [x, y] = G.T(p.x, p.y);
      return [{id: 'd', x, y, r: 36}];
    },
    pull(m, id, x, y) {
      const G = geo(m), u = (x - G.cx) / G.z, v = abs(y - G.cy) / G.z;
      m.t = 0;
      m.set({d: clamp(round(M.spot(clamp(atan2(v, u), 0, PI)).gap * 2) / 2, 1, 4)}, 'd');
    },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs} = m, land = ui.land, G = geo(m), {T, z, k} = G;
      paper(g, w, h, land);
      if (ui.two) return pair(g, w, h, m);
      relief(g, m, G, land);
      if (ui.web) lattice(g, m, G);
      if (ui.P) { route(g, TRACK.map(q => T(...q)), 'rgba(35,48,59,.28)', small ? 1.4 : 2, [3, 7]); }
      marks(g, m, G, land);
      let mark = null;
      if (ui.road) for (const [i, r] of ROAD.entries()) {
        const p = lift(G, r.p);
        route(g, p, r.c, small ? 2.6 : 4.2, k < .5 ? null : [9, 6]);
        const [ex, ey] = p[0];
        pen.chip(g, `${r.n}길`, ex + (i ? (small ? -6 : 10) : (small ? 10 : -4)), ey + (small ? 14 : 22), fs, {c: r.c, W: w});
        if (ui.go || k > .5) { const u = still ? .55 : (m.t % (i ? 9 : 7)) / (i ? 9 : 7), q = along(r.p, u), [x, y] = T(q[0], q[1], k ? clamp(floor(M.level(...q) + 1e-6), 0, 6) : 0); hiker(g, x, y + 2, small ? 22 : 38, m.t, r.c, i === 1); } else if (!still) {
          /* 두 길을 같은 빠르기로 걸어 보기 */
          const L = i ? 1 : ROAD_L[0] / ROAD_L[1], t = m.t % 8, q = T(...along(r.p, (t - .8) / 5.4 / L));
          faint(g, clamp(min(t / .3, (8 - t) / .35), 0, 1), () => { pen.dot(g, q[0], q[1], small ? 7 : 11, '#fff'); pen.dot(g, q[0], q[1], small ? 4.6 : 7.5, r.c); });
        }
      }
      if (ui.roll) for (const [i, r] of ROAD.entries()) {
        /* 비탈이 급할수록 빨리 굴러 내려간다 */
        const T0 = m.t % 6.6, q = still ? along([...r.p].reverse(), .6) : rolled(r.roll, T0 - .7), n = M.level(...q), [x, y] = T(q[0], q[1], clamp(floor(n + 1e-6), 0, 6));
        route(g, lift(G, r.p), 'rgba(140,110,190,.55)', small ? 1.5 : 2, [4, 6]);
        faint(g, still ? 1 : clamp(min(T0 / .3, (6.6 - T0) / .35), 0, 1), () => grain(g, x, y - (small ? 7 : 11), small ? 8 : 12));
        if (!i) mark = n;
      }
      if (ui.walk) mark = stroll(g, m, G);
      if (ui.three) threeWays(g, m, G);
      const dot = (d, c, big) => { const p = M.at(clamp(d, 1, 4)), [x, y] = T(p.x, p.y); return {p, x, y}; };
      /* 간격을 재는 자. 손잡이가 있으면 등전위선을 따라 조금 옆에서 잰다 */
      const gapMark = (q, c, d, off) => {
        const n = off ? M.spot(clamp(q.p.th - off, -1, PI)) : q.p, A1 = T(...n.up[n.up.length - 1]), B1 = T(...n.down[n.down.length - 1]), tx = n.dir.y, ty = -n.dir.x, sg = -sin(n.th) * tx + cos(n.th) * ty > 0 ? -1 : 1;
        pen.line(g, [A1, B1], 'rgba(255,255,255,.9)', small ? 6 : 9);
        pen.span(g, ...A1, ...B1, c, small ? 2.6 : 4, small ? 5 : 8);
        const t1 = `${trim(d, 1)} cm`, L = abs(tx) * (pen.wide(g, t1, fs) / 2 + 13) + abs(ty) * (small ? 19 : 26) + 3;
        pen.chip(g, t1, (A1[0] + B1[0]) / 2 + tx * sg * L, (A1[1] + B1[1]) / 2 - ty * sg * L, fs, {c: c === GREY ? C.soft : c, W: w});
      };
      if (ui.ghost && (b.d !== s.d || b.V !== s.V)) {
        const q = dot(b.d);
        if (b.d !== s.d) { gapMark(q, GREY, b.d, .16); if (ui.E) { const e = arrowE(g, m, q.x, q.y, q.p.dir, M.field(b.V, b.d), {c: GREY, w: small ? 3 : 4.5}); }
          pen.dot(g, q.x, q.y, small ? 4 : 6, GREY); }
      }
      if (ui.all) for (let i = 0; i < 11; i++) {
        const th = -PI + .28 + i * 2 * PI / 11, r = M.radius(M.MID, th), x = r * cos(th), y = r * sin(th), d = M.slope(x, y), [X, Y] = T(x, y);
        if (Y < G.y0 + 6 || Y > G.y1 - 6) continue;
        arrowE(g, m, X, Y, d, d.e * 100 * s.V, {c: 'rgba(160,58,148,.42)', w: small ? 3 : 4.4});
        /* 가만히 놓은 +전하: 선을 직각으로 가로지르며 빨라진다 */
        const near = abs(((th - M.at(clamp(s.d, 1, 4)).th + 3 * PI) % (2 * PI)) - PI) < .42;
        if (!still && !near && abs(th + (small ? .42 : .6)) > .17) { const p = free(x, y, s.V), [n, a] = drop(m.t, p, 4.6); faint(g, a, () => { if (n > 4) pen.line(g, [[X, Y], T(...p[n >> 1]), T(...p[n])], 'rgba(224,96,79,.5)', small ? 2 : 3); grain(g, ...T(...p[n]), small ? 6 : 9.5); }, G); }
      }
      if (ui.P) {
        /* 간격: P 가 선이 성긴 곳에서 촘촘한 곳으로 옮겨 가며 재 본다 */
        const slide = ui.glide && !still && !m.tw, q = dot(s.d), dq = slide ? key(m.t, [[0, 1], [.5, 1], [2, 0], [3, 0], [5.4, 1], [10, 1]]) : 1;
        if (dq < 1) { q.p = M.spot(mix(M.at(small ? 2 : 2.4).th, q.p.th, dq)); [q.x, q.y] = T(q.p.x, q.p.y); }
        const dNow = dq < 1 ? q.p.gap : s.d, E = dq < 1 ? round(M.field(s.V, dNow) / 10) * 10 : ED(s), start = [q.x, q.y];
        if (!ui.pick) gapMark(q, GAP, dNow, small ? .3 : .24);
        if (ui.pick) {
          const d = q.p.dir, L = small ? 34 : 62, list = [['ㄱ', d.x, d.y], ['ㄴ', d.y, -d.x], ['ㄷ', -d.x, -d.y]];
          list.forEach(([t, x, y], i) => { const on = ui.pick === 2 && !i, c = on ? EF : ui.pick === 2 ? '#a7b1ba' : C.ink; pen.arrow(g, q.x, q.y, q.x + x * L, q.y - y * L, c, small ? 4 : 6); pen.chip(g, t, q.x + x * (L + (small ? 13 : 20)), q.y - y * (L + (small ? 13 : 20)), fs, {c, W: w}); });
        }
        if (ui.perp) { const d = q.p.dir, a = small ? 8 : 13; pen.line(g, [[q.x + d.y * a, q.y + d.x * a], [q.x + (d.y + d.x) * a, q.y + (d.x - d.y) * a], [q.x + d.x * a, q.y - d.y * a]], C.ink, small ? 1.6 : 2.2); }
        let tip = null;
        /* 힘: 놓은 전하가 그 자리의 전기장에 밀려 판까지 간다. 다른 자리에서는 그 자리의 세기만큼 천천히 */
        if (ui.web && !still) for (const th of [.05, 1.25, -1.35]) { const r = M.radius(M.MID, th), p = free(r * cos(th), r * sin(th), s.V), [n, a] = drop(m.t, p, 4.4); faint(g, a * .75, () => { const u = T(...p[n]), d = M.slope(...p[n]); arrowE(g, m, ...u, d, d.e * 100 * s.V, {c: 'rgba(217,100,12,.7)', w: small ? 3 : 4.4}); grain(g, ...u, small ? 6 : 9.5); }, G); }
        const lone = ui.web && !still ? free(q.p.x, q.p.y, s.V) : null, [ln, la] = lone ? drop(m.t, lone, 4.4, 1.3) : [0, 1], here = lone ? lone[ln] : null;
        if (ui.E && !ui.F) tip = arrowE(g, m, q.x, q.y, q.p.dir, E);
        if (lone) {
          const [x, y] = T(...here), d = M.slope(...here);
          faint(g, max(.03, la), () => { tip = arrowE(g, m, x, y, d, ln ? d.e * 100 * s.V : E, {c: FO}); grain(g, x, y, small ? 8 : 13); });
        } else if (ui.F) { tip = arrowE(g, m, q.x, q.y, q.p.dir, E, {c: FO}); grain(g, q.x, q.y, small ? 8 : 13); } else if (!ui.grab) pen.dot(g, q.x, q.y, small ? 5 : 8, C.ink);
        /* 지금 자리에서 놓은 전하는 화살표를 따라 빨라진다 */
        if (ui.free && !still && !m.hold && !m.tw) {
          const L = ui.pick ? (small ? 26 : 50) : LEN(m, E) - (small ? 4 : 8), p = free(q.p.x, q.p.y, s.V);
          let e = p.findIndex(v => hypot(v[0] - q.p.x, v[1] - q.p.y) * z > L);
          if (e < 0) e = p.length - 1;
          const [n, a] = drop(m.t, p.slice(0, e + 1), max(2.4, e / 60 + 1.8)), u = T(...p[n]), far = hypot(u[0] - q.x, u[1] - q.y);
          faint(g, a * clamp(far / 8, 0, 1), () => grain(g, ...u, small ? 6.5 : 10));
        }
        if (ui.grab) pen.knob(g, q.x, q.y, GAP, atan2(q.p.dir.x, q.p.dir.y), m.hot === 'd' || m.hold === 'd', small ? 11 : 14);
        if (tip) {
          const f = lone && ln ? M.push(M.slope(...here).e * 100 * s.V) : M.push(E), t = ui.F ? `${trim(f, 2)} mN` : `${num(E)} V/m`, d = q.p.dir, big = small ? 26 : 44, side = [(q.x + tip[0]) / 2 - (small ? 0 : 10), max(q.y, tip[1]) + (small ? 21 : 32)], out = [tip[0] + d.x * big * .9, tip[1] - d.y * (small ? 14 : 22)], turn = dq < 1 ? clamp((-.62 - d.x) / .26, 0, 1) : d.x < -.75 ? 1 : 0;
          if (lone) side[0] = (start[0] + start[0] - LEN(m, E)) / 2 - (small ? 0 : 10);
          pen.chip(g, t, mix(out[0], side[0], turn), mix(out[1], side[1], turn), fs, {c: ui.F ? FOT : EF, W: w});
        }
      }
      legend(g, m, G, land, mark ?? (ui.P ? M.MID : null));
      veil(g, m, h, land ? '249,251,249' : '249,248,254');
    },
  };
  /* 등전위선을 따라 걷기와 가로지르기 */
  const ARC = (() => { const p = []; for (let i = 0; i <= 50; i++) { const t = mix(PI - .5, .55, i / 50), r = M.radius(3, t); p.push([r * cos(t), r * sin(t)]); } return p; })();
  const DROP = M.run(ARC[50][0], ARC[50][1], 2).p;
  const stroll = (g, m, G) => {
    const {small, fs, w} = m, {T} = G, a = ARC.map(q => T(...q)), d = DROP.map(q => T(...q)), t = still ? 99 : m.t % 9, u = clamp((t - .4) / 4.6, 0, 1), v = clamp((t - 5.6) / 1.8, 0, 1), n = v > 0 ? 3 - v : 3;
    route(g, a, GAP, small ? 3 : 5); route(g, d, FO, small ? 3 : 5);
    const e = d[d.length - 1], q = v > 0 ? along(d, v) : along(a, u);
    pen.arrow(g, d[d.length - 2][0] - (e[0] - d[d.length - 2][0]), d[d.length - 2][1], e[0] + 5, e[1] - 4, FO, small ? 3 : 5);
    /* 전기력은 언제나 선과 직각이라, 선을 따라가는 동안에는 가는 쪽으로 밀지 않는다 */
    if (!still) { const p = v > 0 ? along(DROP, v) : along(ARC, u), d = M.slope(...p); arrowE(g, m, q[0], q[1], d, d.e * 100 * m.s.V, {c: FO, w: small ? 3.4 : 5}); }
    grain(g, q[0], q[1], small ? 8 : 13);
    /* 전하가 글자 곁을 지나는 동안에는 글자를 잠깐 거둔다 */
    faint(g, still ? 1 : clamp((hypot(q[0] - a[22][0] + (small ? 8 : 20), q[1] - a[22][1]) - (small ? 24 : 38)) / 14, 0, 1), () => pen.chip(g, '일 0', a[22][0] - (small ? 8 : 20), a[22][1] - (small ? 14 : 24), fs, {c: GAP, W: w}));
    pen.chip(g, '일 10 μJ', e[0] + (small ? 30 : 54), e[1] + (small ? 4 : 4), fs, {c: FOT, W: w});
    pen.chip(g, `지금 ${num(n * m.s.V)} V${still ? '' : `, 한 일 ${num((3 - n) * m.s.V)} μJ`}`, small ? G.x0 + (still ? 128 : 160) : G.cx + 10, small ? G.y1 - 18 : G.y1 - 30, fs + (small ? 0 : 2), {c: '#4d3d86', W: w});
    return n;
  };
  const WAYS = (() => {
    const one = []; for (let i = 0; i <= 40; i++) { const t = mix(.35, 1.9, i / 40), r = M.radius(3, t); one.push([r * cos(t), r * sin(t)]); }
    const go = th => { const r = M.radius(4, th); return M.run(r * cos(th), r * sin(th), 2).p; };
    return [one, go(PI + .25), go(-.32)];
  })();
  const threeWays = (g, m, G) => {
    const {small, fs, w, ui} = m, {T} = G;
    const u = still ? 0 : key(m.t, [[0, 0], [.8, 0], [3.6, 1], [5.4, 1], [5.41, 0]]), a0 = clamp(min(m.t % 5.41 / .3, (5.41 - m.t % 5.41) / .35), 0, 1);
    WAYS.forEach((p, i) => {
      const q = p.map(v => T(...v)), c = [GAP, FO, C.blue][i], tc = [GAP, FOT, C.blue][i], e = q[q.length - 1], f = q[max(0, q.length - 4)], a = atan2(e[1] - f[1], e[0] - f[0]);
      route(g, q, c, small ? 3 : 4.6);
      pen.dot(g, q[0][0], q[0][1], small ? 4 : 6, c);
      pen.arrow(g, e[0] - cos(a) * 16, e[1] - sin(a) * 16, e[0] + cos(a) * 3, e[1] + sin(a) * 3, c, small ? 3 : 4.6);
      if (!still) faint(g, a0, () => grain(g, ...along(q, u), small ? 7 : 10.5));
      const mid = q[q.length >> 1], ball = along(q, u), [x, y] = [[mid[0], mid[1] - (small ? 14 : 24)], [q[0][0] + (small ? 4 : 6), q[0][1] + (small ? 20 : 32)], [(q[0][0] + e[0]) / 2, (q[0][1] + e[1]) / 2 + (small ? (still ? 18 : 27) : 30)]][i];
      faint(g, still || i ? 1 : clamp((hypot(ball[0] - mid[0], ball[1] - mid[1]) - (small ? 24 : 30)) / 14, 0, 1), () => pen.chip(g, `${'①②③'[i]}${ui.three === 2 ? ['  일 0', ' 20 μJ', ' 20 μJ'][i].replace('  ', ' ') : ''}`, x, y, fs, {c: tc, W: w}));
    });
  };
  /* 간격은 같고 선 하나의 전위차가 다른 두 지도 */
  const pair = (g, w, h, m) => {
    const {A, small, fs, ui} = m, x0 = A.x0 + (small ? 8 : 10), x1 = w - (small ? 8 : 26), y0 = A.y0 + (small ? 0 : 4), y1 = h - (small ? 8 : 20), gap = small ? 8 : 20, W = (x1 - x0 - gap) / 2;
    [10, 20].forEach((dV, i) => {
      const x = x0 + i * (W + gap), px = small ? 13 : 16, n = 4, l = x + W * .12, st = W * .76 / (n - 1), top = y0 + (small ? 34 : 54), bot = y1 - (small ? 42 : 78);
      card(g, x, y0, W, y1 - y0);
      for (let j = 0; j < n; j++) {
        const X = l + j * st;
        if (j < n - 1) { g.fillStyle = css(ramp(HOT, (3 - j) * dV / 72)); g.fillRect(X, top, st, bot - top); }
        pen.line(g, [[X, top - 4], [X, bot + 4]], '#6a56a8', small ? 2 : 3);
        pen.text(g, `${(3 - j) * dV} V`, X, top - (small ? 14 : 22), px, {halo: 0, w: 600, c: '#4d3d86'});
      }
      pen.span(g, l + st, bot + (small ? 14 : 24), l + st * 2, bot + (small ? 14 : 24), GAP, small ? 2.4 : 3.4, small ? 4 : 7);
      pen.text(g, '2 cm', l + st * 1.5, bot + (small ? 29 : 48), px, {halo: 0, w: 600, c: GAP});
      if (ui.two === 2) for (const u of small ? [.3, .72] : [.2, .5, .8]) { const X = l + st * 1.5, L = (small ? .4 : .5) * st * (i + 1), Y = mix(top, bot, u); pen.arrow(g, X - L / 2, Y, X + L / 2, Y, EF, small ? 4 : 7); }
      /* 위쪽 선에서 함께 놓은 전하: 힘이 2배면 빨라지는 정도도 2배 */
      if (ui.two === 2 && !still) { const t = m.t % 4.6, d = min(1, 1.9 * dV / 20 * max(0, t - .9) ** 2 / 4); faint(g, clamp(min(t / .3, (4.6 - t) / .35), 0, 1), () => grain(g, l + st * 3 * d, mix(top, bot, small ? .87 : .64), small ? 7 : 11)); }
      if (ui.two === 2) pen.chip(g, `${dV * 50} V/m`, x + W / 2, mix(top, bot, small ? .51 : .35), fs, {c: EF, W: w});
    });
    veil(g, m, h, '249,248,254');
  };
  map.steps[6].h = ({s}) => `${trim(s.d, 1)} cm마다 ${num(s.V)} V씩 떨어지면<br>전기장은 ${num(ED(s))} V/m예요`;
  map.steps[6].p = 'P를 끌어 간격이 다른 자리로 옮겨 보세요. 회색은 간격 4 cm, 전위차 10 V일 때예요. <b>E = ΔV/Δd</b>, <b>F = qE</b>';

  /* ═══ ② 점전하 ═══ */
  const geo2 = m => {
    const {w, h, A, small, ui} = m, k = m.mem.k ?? (ui.k || 0), x0 = A.x0 + (small ? 6 : 8), x1 = w - (small ? 6 : 24), y0 = A.y0 - (small ? 2 : 0), y1 = h - (small ? 7 : 18), wide = !!A.x0;
    const flat = {cx: x0 + (x1 - x0) * (small ? .2 : .19), z: (x1 - x0) * (small ? .78 : .79) / 73}, hill = {cx: x0 + (x1 - x0) * .4, z: (x1 - x0) * .58 / 66};
    const cx = mix(flat.cx, hill.cx, k), z = mix(flat.z, hill.z, k), neg = ui.neg ? -1 : 1, cy = mix((y0 + y1) / 2, y0 + (y1 - y0) * (neg > 0 ? .73 : .4), k), sq = mix(1, neg > 0 ? .4 : .6, k), up = (y1 - y0) / 430 * (neg > 0 ? 1.08 : .62) * k * neg;
    return {k, x0, x1, y0, y1, cx, cy, z, sq, up, neg, T: (x, y, v = 0) => [cx + x * z, cy - y * z * sq - v * up]};
  };
  const R0 = 13, ICE = ['#eef4fd', '#dbe8f9', '#bcd3f3', '#93b6e6', '#6e98d3', '#5580c0'];
  const circle = r => Array.from({length: 73}, (_, i) => [r * cos(i * PI / 36), r * sin(i * PI / 36)]);
  const tint2 = v => ramp(HOT, v / 150), cold = v => ramp(ICE, v / 130);
  const peak = (g, m, G) => {
    const {small, s} = m, {T, k, neg} = G, tone = neg > 0 ? tint2 : cold, kq = s.Q, top = floor(min(M.V(kq, neg > 0 ? R0 : 15), 215) / 10) * 10;
    g.save();
    g.beginPath(); g.roundRect(G.x0, G.y0, G.x1 - G.x0, G.y1 - G.y0, small ? 10 : 16); g.clip();
    g.fillStyle = css(tone(6)); g.fillRect(G.x0, G.y0, G.x1 - G.x0, G.y1 - G.y0);
    let n = 0;
    for (let v = 10; v <= top + 1e-6; v += 10) {
      const r = M.rOf(kq, v), C0 = circle(r), c = tone(v), a = T(0, 0, v - 10), b = T(0, 0, v), dy = b[1] - a[1];
      if (r * G.z > 1400) continue;
      const P = d => C0.map(q => { const t = T(q[0], q[1], v - 10); return [t[0], t[1] + d]; });
      if (neg > 0) { for (let d = 0; d > dy; d -= 2) pen.area(g, P(d), css(c, .82)); pen.area(g, P(dy), css(c)); } else {
        g.save(); n++;
        g.beginPath(); P(0).forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.clip();
        g.fillStyle = css(c, .8); g.fillRect(G.x0, G.y0, G.x1 - G.x0, G.y1 - G.y0);
        pen.area(g, P(dy), css(c));
      }
      pen.line(g, P(dy), 'rgba(92,70,150,.62)', small ? 1.1 : 1.6);
    }
    while (n--) g.restore();
    g.restore();
    return top;
  };
  const lab2 = (g, m, G, top) => {
    const {small, s} = m, {T, neg, k} = G, th = small ? -.62 : -.5;
    let last = 1e9;
    for (let v = 10; v <= top; v += 10) {
      const r = M.rOf(s.Q, v), [x, y] = T(r * cos(th), r * sin(th), v);
      if (x > G.x1 - 26 || y > G.y1 - 10 || y < G.y0 + 12 || hypot(x - last[0], y - last[1]) < (small ? 25 : 30) || r < 17) continue;
      pen.text(g, `${neg < 0 ? '−' : ''}${v}`, x, y, small ? 13 : 14, {w: 600, c: neg > 0 ? '#4d3d86' : '#234f86', halo: 4, hc: css((neg > 0 ? tint2 : cold)(v), 1, .95)});
      last = [x, y];
    }
  };
  const len2 = (m, E) => E * (m.small ? .13 : .27);
  const spotP = (g, m, G, s, o = {}) => {
    const {small, fs, w} = m, {T, neg} = G, v = M.V(s.Q, s.r), E = M.E(s.Q, s.r), [x, y] = T(s.r, 0, v), L = min(len2(m, E), (small ? 96 : 230)), c = o.c || EF;
    if (o.gap) { const d = M.gap(s.Q, s.r), a = x - d * G.z / 2, b = x + d * G.z / 2, Y = y + (o.dy ?? (small ? 24 : 38)); pen.line(g, [[a, y - 4], [a, Y + 4]], 'rgba(31,127,76,.45)', 1.4, [3, 3]); pen.line(g, [[b, y - 4], [b, Y + 4]], 'rgba(31,127,76,.45)', 1.4, [3, 3]); pen.span(g, a, Y, b, Y, o.c || GAP, small ? 2.6 : 4, small ? 4 : 7); pen.chip(g, `약 ${trim(d, d < 10 ? 1 : 0)} cm`, x, Y + (small ? 16 : 25), small ? 13 : fs, {c: o.c ? C.soft : GAP, W: w}); }
    if (o.E) { const d = neg; pen.line(g, [[x, y], [x + d * (L - 6), y]], 'rgba(255,255,255,.8)', small ? 7 : 10); pen.arrow(g, x, y, x + d * L, y, c, small ? 4 : 7); }
    if (!o.knob) pen.dot(g, x, y, small ? 5 : 8, o.c || C.ink);
    if (o.t) pen.chip(g, o.t, x + (o.tx || 0), y - (small ? 19 : 30) - (o.rise || 0), fs, {c: o.c ? C.soft : o.tc || EF, W: w});
    return [x, y];
  };
  /* 점전하가 만드는 전기장에 가만히 놓은 +전하. r 에서 바깥으로(+) 또는 안쪽으로(−). 힘은 Q/r² */
  const out = (Q, r, neg) => fly(['점', Q, r.toFixed(1), neg].join(), r, 0, 5, x => [neg * (neg < 0 ? 7200 : 3200) * Q / (x * x), 0], x => x < 15 || x > 68);
  const point = {
    k: '점전하', nick: '점전하의 등전위선', s: {Q: 2, r: 30}, b: {Q: 2, r: 30}, act: 'r', cols: '1.05fr 1.2fr 1.1fr',
    n: {
      Q: {i: 1, at: [0, 0], n: '점전하의 전하량', u: 'nC', min: 1, max: 4, step: 1, x0: 0, c: POS},
      r: {i: 1, at: [0, 1], n: '점전하까지의 거리', u: 'cm', min: 15, max: 60, step: 5, x0: 10, c: C.ink},
      E: {at: [1, 0], n: '전기장', u: 'V/m', d: 1, fmt: v => trim(v, 1), c: EF, f: s => M.E(s.Q, s.r), e: s => `${tint(POS, num(M.kQ(s.Q)))} ÷ (${trim(s.r / 100, 2)})²`},
      V: {at: [1, 1], n: '전위', u: 'V', c: VOL, fmt: (v, s) => (abs(v - round(v)) < .05 ? num(v) : num(v, 1)), f: s => M.V(s.Q, s.r), e: s => `${tint(POS, num(M.kQ(s.Q)))} ÷ ${trim(s.r / 100, 2)}`},
      G: {at: [2, .5], n: '이웃한 선의 간격', u: 'cm', d: 1, fmt: v => trim(v, v < 10 ? 1 : 0), c: GAP, f: s => M.gap(s.Q, s.r), e: s => `10 V ÷ ${tint(EF, trim(M.E(s.Q, s.r), 1) + ' V/m')}`},
    },
    l: [['Q', 'E', '많을수록 세요'], ['Q', 'V'], ['r', 'E'], ['r', 'V', '멀수록 낮아요'], ['E', 'G', '약할수록 넓어요']],
    steps: [
      {
        k: '예상', h: '점전하 둘레에 10 V마다<br>선을 그리면 어떤 모양일까요?', p: '모두 동그라미예요. 다른 것은 선과 선 사이의 간격이에요.',
        s: {Q: 2, r: 30}, show: [], lit: [], fix: 1, ui: {three: 1}, ask: ['간격이 똑같은 ㄱ', '바깥이 넓은 ㄴ', '바깥이 좁은 ㄷ'],
        a: {h: '바깥으로 갈수록<br>간격이 넓어져요', show: ['G'], p: ['10 V씩 똑같이 떨어지지만, 멀어질수록 비탈이 완만해서 더 많이 가야 10 V가 떨어져요.', '맞아요. 멀어질수록 비탈이 완만해서 더 많이 가야 10 V가 떨어져요.', '가까운 곳이 가장 가파른 곳이에요. 가파르면 선은 촘촘해져요.'], ui: {k: 1, stairs: 1}},
        go: '얼마나 넓어질까요?',
      },
      {
        k: '전기장', h: '2배 멀어지면<br>전기장은 ¼이 돼요', p: '+2 nC에서 30 cm인 곳은 200 V/m, 60 cm인 곳은 50 V/m예요. 9×10⁹ × 2×10⁻⁹ = 18을 거리의 제곱으로 나눠요. <b>E = kQ/r²</b>',
        s: {Q: 2, r: 60}, b: {Q: 2, r: 30}, show: ['E'], lit: ['Q', 'r', 'E'], fix: 1, ui: {P: 1, E: 1, ghost: 1, glide: 1},
      },
      {
        k: '전위', h: '2배 멀어지면<br>전위는 절반이에요', p: '전위는 높이예요. 30 cm인 곳은 60 V, 60 cm인 곳은 30 V예요. 같은 18을 이번에는 거리로 한 번만 나눠요. <b>V = kQ/r</b>',
        s: {Q: 2, r: 60}, b: {Q: 2, r: 30}, show: ['E', 'V'], lit: ['Q', 'r', 'V'], fix: 1, ui: {k: 1, P: 1, V: 1, ghost: 1, glide: 1},
      },
      {
        k: '간격', h: '전기장이 ¼이면<br>선은 4배 띄엄띄엄 있어요', p: '30 cm인 곳에서는 약 5 cm마다, 60 cm인 곳에서는 약 20 cm마다 10 V가 떨어져요. 그림에서 선의 간격만 보고도 세기를 견줄 수 있어요.',
        s: {Q: 2, r: 60}, b: {Q: 2, r: 30}, show: ['E', 'V', 'G'], lit: ['E', 'G'], fix: 1, ui: {P: 1, gap: 1, ghost: 1, glide: 1},
      },
      {
        k: '전하량', h: '전하가 2배면<br>산이 2배 높아져요', p: '같은 30 cm에서 전위도 전기장도 2배예요. 10 V마다 그리는 선이 더 많아지니 간격은 절반으로 좁아져요.',
        s: {Q: 4, r: 30}, b: {Q: 2, r: 30}, act: 'Q', fix: 1, ui: {k: 1, P: 1, V: 1, grow: 1},
      },
      {
        k: '−전하', h: '−전하 둘레는<br>산이 아니라 구덩이예요', p: '전위가 0보다 낮아서 가운데로 갈수록 깊어져요. 선의 모양과 간격은 그대로인데 전기장은 거꾸로 전하 쪽을 향해요. +전하는 구덩이로 굴러 들어가요.',
        s: {Q: 2, r: 30}, b: {Q: 2, r: 30}, show: ['E', 'G'], lit: ['E', 'G'], fix: 1, ui: {k: 1, neg: 1, fall: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.r)} cm 떨어진 곳의<br>전기장은 ${trim(M.E(s.Q, s.r), 1)} V/m예요`, p: 'P를 끌어 거리를 바꾸고 전하량도 바꿔 보세요. 거리는 전기장에는 제곱으로, 전위에는 한 번만 들어가요. <b>E = kQ/r²</b>, <b>V = kQ/r</b>',
        s: {Q: 2, r: 40}, b: {Q: 2, r: 30}, ui: {P: 1, E: 1, gap: 1, grab: 1, free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전기장이 450 V/m인 자리에<br>P를 놓아 보세요', p: '전하는 +2 nC이고 30 cm인 곳이 200 V/m예요. P를 끌어 보고 확인을 눌러 보세요.',
            s: {Q: 2, r: 45}, b: {Q: 2, r: 45}, show: [], fix: ['Q'], ui: {P: 1, grab: 1, ruler: 1}, after: {E: 1, free: 1}, then: again, btn: '확인', ok: m => m.s.r === 20,
            yes: '맞았어요. 20 cm예요', yp: '18 ÷ 0.2² = 450 V/m예요. 30 cm에서 20 cm로 ⅔가 되면 세기는 ⅔의 제곱으로 나눈 2.25배가 돼요.', no: ({s}) => `${num(s.r)} cm인 곳은 ${trim(M.E(s.Q, s.r), 1)} V/m예요. ${s.r > 20 ? '더 가까이' : '조금 멀리'} 가 보세요.`,
          },
          {
            h: '60 V인 선에서 200 V/m예요.<br>120 V인 선에서는요?', p: '같은 점전하 둘레예요. 전위가 2배인 선은 어디에 있을까요?',
            s: {Q: 2, r: 30}, b: {Q: 2, r: 30}, show: [], lit: [], keep: 1, fix: 1, ui: {P: 1, q60: 1}, after: {q60: 2}, then: again, ask: ['400 V/m', '800 V/m', '50 V/m'], ok: 1,
            yes: '맞았어요. 800 V/m예요', yp: '전위가 2배인 곳은 거리가 절반인 15 cm예요. 거리가 절반이면 전기장은 4배가 돼요.',
            why: ['전위를 따라 2배로 늘렸어요. 전기장은 거리의 제곱으로 달라져요.', '', '멀어질 때의 값이에요. 전위가 높은 선은 더 안쪽에 있어요.'],
          },
          {
            h: '+전하와 −전하의 지도예요.<br>전기장이 가장 센 곳은?', p: '전하의 크기는 같고, 이웃한 선은 모두 같은 전위차로 그렸어요.',
            s: {Q: 2, r: 30}, b: {Q: 2, r: 30}, show: [], lit: [], keep: 1, fix: 1, ui: {pm: 1}, after: {pm: 2}, then: again, ask: ['가운데 A', '바깥쪽 B', '위쪽 C'], ok: 0,
            yes: '맞았어요. A예요', yp: 'A 둘레의 선이 가장 촘촘해요. 가운데에서는 +가 미는 쪽과 −가 당기는 쪽이 같아서 두 전기장이 더해져요.',
            why: ['', 'B 둘레는 선이 A보다 성겨요. 두 전하가 만드는 전기장이 서로 반대로 겹쳐요.', 'C 둘레가 가장 성겨요. 두 전하에서 모두 멀어요.'],
          },
          {
            h: '+전하 두 개의 지도예요.<br>P에서 전기장의 방향은?', p: 'P는 두 전하의 가운데보다 위쪽에 있어요. P를 지나는 등전위선의 모양을 보세요.',
            s: {Q: 2, r: 30}, b: {Q: 2, r: 30}, show: [], lit: [], keep: 1, fix: 1, ui: {pp: 1}, after: {pp: 2}, then: again, ask: ['위쪽', '오른쪽', '아래쪽'], ok: 0,
            yes: '맞았어요. 위쪽이에요', yp: 'P를 지나는 선은 그 자리에서 가로로 누워 있어요. 직각이면서 전위가 낮아지는 쪽은 바깥인 위쪽이에요.',
            why: ['', '오른쪽은 그 자리에서 등전위선을 따라가는 방향이에요.', '아래쪽은 두 전하 사이라 전위가 더 높아요. 전기장은 낮은 쪽을 향해요.'],
          },
        ],
      },
    ],
    enter(m) { if (still || m.task) m.mem.k = m.ui.k || 0; },
    touch(m) { if (m.ui.free) m.t = 0; },
    tick(m, e) { const v = m.ui.k || 0; if (still) m.mem.k = v; else ease(m, e, {k: v}); },
    knobs(m) { if (!m.ui.grab) return []; const G = geo2(m), [x, y] = G.T(m.s.r, 0, 0); return [{id: 'r', x, y, r: 36}]; },
    pull(m, id, x) { const G = geo2(m); m.t = 0; m.set({r: clamp(round((x - G.cx) / G.z / 5) * 5, 15, 60)}, 'r'); },
    draw(g, w, h, m) {
      const {b, ui, small, fs} = m, s = {...m.s}, T1 = m.t;
      /* 처음 자리에서 옮긴 자리로 천천히 가며 재기, 전하량이 늘며 산이 솟기 */
      if (ui.glide && !still) s.r = key(T1, [[0, b.r], [1, b.r], [3.4, s.r], [8, s.r], [9.2, b.r]]);
      if (ui.grow && !still) s.Q = key(T1, [[0, b.Q], [1, b.Q], [3.6, s.Q], [8, s.Q], [9.4, b.Q]]);
      paper(g, w, h);
      if (ui.three) return guess(g, w, h, m);
      if (ui.pm || ui.pp) return twins(g, w, h, m);
      const G = geo2(m), {T, k, neg} = G, top = peak(g, {...m, s}, G);
      lab2(g, {...m, s}, G, top);
      const [cx, cy] = T(0, 0, top), R = small ? 12 : 20;
      if (ui.ghost || ui.P || ui.grab) {
        const a = T(0, 0, k > .5 ? top : 0);
        if (k < .5) pen.line(g, [T(0, 0), T(72, 0)], 'rgba(60,50,100,.35)', small ? 1.2 : 1.8, [5, 5]);
      }
      if (ui.ruler) for (const r of [15, 30, 45, 60]) { const [x, y] = T(r, 0); pen.line(g, [[x, y - 5], [x, y + 5]], '#6d6391', 1.8); pen.text(g, r === 60 ? '60 cm' : `${r}`, x, y + (small ? 17 : 24), small ? 13 : 14, {c: C.soft}); }
      if (neg > 0 || k < .5) grain(g, cx, cy - (k > .5 ? R * .6 : 0), R); else { pen.dot(g, cx, cy, small ? 10 : 15.5, '#fff'); grain(g, cx, cy, small ? 8 : 13, -1); }
      if (!ui.q60) pen.chip(g, `${neg < 0 ? '−' : '+'}${trim(s.Q, 1)} nC`, cx + (k > .5 && neg > 0 ? 0 : 0), cy - R - (small ? (k > .5 && neg > 0 ? 21 : 14) : k > .5 && neg > 0 ? 32 : 18), fs, {c: neg < 0 ? '#2a6fb0' : POS, W: w});
      if (ui.ghost) spotP(g, m, G, b, {c: GREY, E: ui.E, gap: ui.gap, t: ui.V ? `${num(M.V(b.Q, b.r))} V` : ui.E ? `${trim(M.E(b.Q, b.r), 1)} V/m` : `${num(b.r)} cm`, tx: ui.E ? (small ? 8 : 24) : 0});
      if (ui.fall) {
        /* +전하가 구덩이로 굴러 들어간다 */
        [-.35, .5].forEach((th, i) => {
          /* 힘이 1/r² 이라 처음에는 느리고 가까워질수록 급히 빨라진다 */
          const L = out(s.Q, 56, -1), [n, a] = still ? [0, 1] : drop(m.t + i * 2.4, L, 4.8, .5), r = still ? mix(56, 16, .35) : max(16, L[n][0]), v = M.V(s.Q, r), [x, y] = T(r * cos(th), r * sin(th), v), q = Array.from({length: 20}, (_, j) => { const z = mix(58, 15, j / 19); return T(z * cos(th), z * sin(th), M.V(s.Q, z)); });
          route(g, q, 'rgba(160,58,148,.5)', small ? 1.6 : 2.4, [5, 6]);
          const e = q[7], f = q[9]; pen.arrow(g, e[0], e[1], f[0] + (f[0] - e[0]) * .8, f[1] + (f[1] - e[1]) * .8, EF, small ? 3.4 : 6);
          faint(g, a, () => grain(g, x, y - (small ? 5 : 8), small ? 7 : 11));
        });
      }
      /* 10 V 계단: 높이는 모두 같은데 바깥으로 갈수록 계단이 넓다 */
      if (ui.stairs && !still) {
        const u = T1 % 9, r = mix(18.6, 59.4, clamp((u - .8) / 6, 0, 1)), v = floor(M.V(s.Q, r) / 10 + 1e-6) * 10, r0 = M.rOf(s.Q, v + 10), r1 = M.rOf(s.Q, v), a = clamp(min(u / .4, (9 - u) / .4), 0, 1), [x, y] = T(r, 0, v), p = T(r0, 0, v), q = T(r1, 0, v);
        faint(g, a * clamp(k * 3 - 2, 0, 1), () => {
          pen.span(g, p[0], p[1] + (small ? 11 : 17), q[0], q[1] + (small ? 11 : 17), GAP, small ? 2.6 : 4, small ? 4 : 6);
          grain(g, x, y - (small ? 6 : 10), small ? 7 : 11);
          pen.chip(g, `${trim(r1 - r0, r1 - r0 < 9.95 ? 1 : 0)} cm`, (p[0] + q[0]) / 2, p[1] - (small ? 25 : 37), fs, {c: GAP, W: w});
        });
      }
      /* P 와 회색 자리가 가까이 있는 동안에는 글자를 한 층 비켜 적는다 */
      const near = ui.glide && !still ? clamp(1.45 - abs(s.r - b.r) * G.z / (small ? 62 : 92), 0, 1) : 0, rise = (small ? 27 : 36) * near;
      if (ui.free && !still && !m.hold && !m.tw) {
        const L = out(s.Q, s.r, 1), [n, a] = drop(T1, L, max(2.6, L.length / 60 + 1.4)), [x, y] = T(L[n][0], 0);
        faint(g, a * clamp((L[n][0] - s.r) * G.z / 8, 0, 1), () => grain(g, x, y, small ? 6.5 : 10));
      }
      if (ui.P && !ui.q60) {
        const p = spotP(g, m, G, s, {rise, dy: ui.gap && near ? (small ? 24 : 38) + (small ? 32 : 50) * near : undefined, E: ui.E, gap: ui.gap, knob: ui.grab, t: ui.V ? `${num(M.V(s.Q, s.r))} V` : ui.E ? `${trim(M.E(s.Q, s.r), 1)} V/m` : ui.gap ? `${num(s.r)} cm` : `P ${num(s.r)} cm`, tc: ui.V ? VOL : ui.E ? EF : C.ink, tx: ui.E ? (small ? 8 : 24) : 0});
        if (ui.grab) pen.knob(g, p[0], p[1], C.ink, 'x', m.hot === 'r' || m.hold === 'r', small ? 11 : 14);
        if (ui.V && k > .5) { const q = T(s.r, 0, 0); pen.line(g, [q, p], VOL, small ? 1.4 : 2, [4, 4]); }
      }
      if (ui.q60) for (const [r, t, e, on] of [[30, '60 V', 200, 1], [15, '120 V', 800, ui.q60 === 2]]) {
        g.save(); g.beginPath(); g.roundRect(G.x0, G.y0, G.x1 - G.x0, G.y1 - G.y0, small ? 10 : 16); g.clip(); pen.line(g, circle(r).map(q => T(...q)), r === 15 ? POS : VOL, small ? 2.4 : 4); g.restore();
        const a = r === 15 ? 1.1 : .66, [x, y] = T(r * cos(a), r * sin(a)); pen.chip(g, t, x + (small ? 14 : 24), y - (small ? 6 : 10), fs, {c: r === 15 ? POS : VOL, W: w});
        if (on) { const [X, Y] = T(r, 0); pen.dot(g, X, Y, small ? 4.5 : 7, C.ink); const L = small ? e * .09 : e * .2; if (r === 30) pen.arrow(g, X, Y, X + L, Y, EF, small ? 4 : 7); pen.chip(g, `${e} V/m`, X + (r === 30 ? L + (small ? 34 : 50) : (small ? 40 : 62)), r === 30 ? Y : Y + (small ? 30 : 54), fs, {c: EF, W: w}); if (r === 15) pen.line(g, [[X, Y], [X + (small ? 16 : 30), Y + (small ? 20 : 38)]], EF, 1.8); }
      }
      /* 두 선에서 함께 놓은 전하: 안쪽이 4배로 빨라진다 */
      if (ui.q60 === 2 && !still) for (const [r, th] of [[15, -1.2], [30, .3]]) { const L = out(2, r, 1), [n, a] = drop(T1, L.slice(0, 80), 3.4), [x, y] = T(L[n][0] * cos(th), L[n][0] * sin(th)); faint(g, a, () => grain(g, x, y, small ? 6.5 : 10), G); }
      if (ui.neg && k > .5) pen.chip(g, '바깥 0 V', G.x1 - (small ? 34 : 66), G.y0 + (small ? 16 : 30), small ? 13 : 15, {c: C.soft, W: w});
      veil(g, m, h, '249,248,254');
    },
  };
  /* 예상: 세 가지 동심원 */
  const guess = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 26), gap = small ? 6 : 16, W = (x1 - x0 - gap * 2) / 3, y0 = A.y0 + (small ? 14 : 34), H = min(h - y0 - (small ? 12 : 30), W + (small ? 36 : 62)), R = W / 2 - (small ? 7 : 14);
    [[.2, .36, .52, .68, .84, 1], [.17, .2, .25, .34, .52, 1], [.36, .62, .79, .9, .965, 1]].forEach((L, i) => {
      const x = x0 + i * (W + gap), cx = x + W / 2, cy = y0 + W / 2 + (small ? 2 : 4);
      card(g, x, y0, W, H);
      L.slice().reverse().forEach((r, j) => { pen.dot(g, cx, cy, r * R, css(ramp(HOT, (j + 1) / 8))); g.beginPath(); g.arc(cx, cy, r * R, 0, 7); g.strokeStyle = 'rgba(92,70,150,.8)'; g.lineWidth = small ? 1.3 : 2; g.stroke(); });
      /* 점 하나가 한결같은 빠르기로 바깥까지 가며 선을 지난다. 지나는 선이 굵어진다 */
      if (!still) {
        const u = m.t % 8, d = mix(.12, 1, clamp((u - .9) / 5.4, 0, 1)), a = clamp(min(u / .3, (8 - u) / .35), 0, 1);
        L.forEach(r => { const k = max(0, 1 - abs(d - r) / .035) * a; if (k > .02 && u > .9) { g.beginPath(); g.arc(cx, cy, r * R, 0, 7); g.strokeStyle = `rgba(31,127,76,${k})`; g.lineWidth = small ? 2.6 : 4; g.stroke(); } });
        faint(g, a, () => { pen.dot(g, cx + d * R, cy, small ? 5 : 7.5, '#fff'); pen.dot(g, cx + d * R, cy, small ? 3.4 : 5, GAP); });
      }
      grain(g, cx, cy, small ? 7 : 12);
      pen.text(g, 'ㄱㄴㄷ'[i], cx, y0 + H - (small ? 14 : 24), small ? 15 : 19, {halo: 0, w: 600});
    });
    veil(g, m, h, '249,248,254');
  };
  /* 두 전하의 등전위선 */
  const box = [-44, 44, -27, 27], CP = {pm: [{q: 20, x: -14, y: 0}, {q: -20, x: 14, y: 0}], pp: [{q: 20, x: -14, y: 0}, {q: 20, x: 14, y: 0}]}, LV = {pm: [-3, -2.25, -1.75, -1.25, -.75, -.25, .25, .75, 1.25, 1.75, 2.25, 3], pp: [.9, 1.1, 1.3, 1.5, 1.7, 1.9, 2.1, 2.3, 2.5, 2.7, 2.9, 3.1, 3.3]};
  LV.pm = Array.from({length: 13}, (_, i) => -3 + i * .5); LV.pp = Array.from({length: 14}, (_, i) => .8 + i * .2);
  const saved = {};
  /* 두 전하 곁에 가만히 놓은 +전하 */
  const loose = (id, x, y) => fly([id, x, y].join(), x, y, 3.2, (x, y) => M.pull(CP[id], x, y).map(v => v * 95), (x, y) => CP[id].some(c => hypot(x - c.x, y - c.y) < 4.6));
  const twins = (g, w, h, m) => {
    const {A, small, fs, ui} = m, id = ui.pm ? 'pm' : 'pp', x0 = A.x0 + (small ? 6 : 8), x1 = w - (small ? 6 : 24), y0 = A.y0 - (small ? 2 : 0), y1 = h - (small ? 7 : 18), z = max((x1 - x0) / 88, (y1 - y0) / 54), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, T = (x, y) => [cx + x * z, cy - y * z];
    const L = saved[id] || (saved[id] = LV[id].map(v => [v, M.iso(CP[id], v, box)]));
    g.save();
    g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, small ? 10 : 16); g.clip();
    pen.fade(g, x0, y0, x1 - x0, y1 - y0, '#fff', '#fbf9fe');
    for (const [v, seg] of L) {
      g.beginPath();
      for (const [p, q] of seg) { g.moveTo(...T(...p)); g.lineTo(...T(...q)); }
      g.strokeStyle = id === 'pp' ? css(ramp(['#8a7fd0', '#c0508f', '#c23a2b'], (v - .8) / 2.4)) : v > .01 ? css(ramp(['#b58ac0', '#c23a2b'], v / 2.4)) : v < -.01 ? css(ramp(['#8fa3dc', '#2360c4'], -v / 2.4)) : '#76838f';
      g.lineWidth = small ? 1.6 : 2.4; g.lineCap = 'round'; g.stroke();
    }
    g.restore();
    CP[id].forEach(c => grain(g, ...T(c.x, c.y), small ? 11 : 19, c.q));
    if (id === 'pm') {
      const P = [['A', 0, 0], ['B', -28, 0], ['C', 0, 18]];
      for (const [n, x, y] of P) {
        const [X, Y] = T(x, y), f = M.pull(CP.pm, x, y), e = hypot(...f), L2 = e / .204 * (small ? 34 : 74);
        if (ui.pm === 2) pen.arrow(g, X, Y, X + f[0] / e * L2, Y - f[1] / e * L2, EF, small ? 4 : 7);
        pen.dot(g, X, Y, small ? 5 : 7, C.ink);
        if (ui.pm === 2 && !still) { const L = loose('pm', x, y), [n, a] = drop(m.t, L, 4.2); faint(g, a, () => grain(g, ...T(...L[n]), small ? 7 : 11), {x0, y0, x1, y1}); }
        pen.chip(g, n, X + (n === 'C' ? (small ? -18 : -28) : 0), Y - (n === 'C' ? 0 : small ? 16 : 24), fs + 1, {W: w});
      }
    } else {
      const [X, Y] = T(0, 13), L2 = small ? 36 : 70;
      if (ui.pp === 2) { pen.arrow(g, X, Y, X, Y - L2, EF, small ? 4 : 7); pen.line(g, [[X - (small ? 34 : 60), Y], [X + (small ? 34 : 60), Y]], C.ink, 1.8, [6, 5]); }
      pen.dot(g, X, Y, small ? 5 : 8, C.ink);
      if (ui.pp === 2 && !still) { const L = loose('pp', 0, 13), [n, a] = drop(m.t, L, 4.2); faint(g, a, () => grain(g, ...T(...L[n]), small ? 7 : 11), {x0, y0, x1, y1}); }
      pen.chip(g, 'P', X + (small ? 18 : 28), Y + (small ? 12 : 18), fs + 1, {W: w});
    }
    veil(g, m, h, '249,248,254');
  };
  Flow.add('E11-01', {parts: [map, point]});
})();
