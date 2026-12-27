/* P23-01 축전기의 에너지 저장
   ① 플래시: 전원으로 전하를 모으고, 전원을 떼고, 한꺼번에 쏟아 낸다. 전하 한 덩이(10 mC)마다 끌어올린 높이를 쌓은 것이 저장된 에너지다.
   ② 쓰임새: 두 판이 가까워지면 같은 전압에서 전하가 더 모인다. 자판, 터치스크린, 마이크.
   계산은 P23-01-model.js. 전기 용량이라는 말과 기호는 쓰지 않는다(고시). */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.P23_01;
  const {min, max, abs, round, floor, ceil, PI, sin, cos, hypot, exp} = Math;
  const VOL = C.blue, CH = C.orange, CHT = C.orangeT, EN = C.plum, PWR = '#a86a00', TIME = '#5d6a76', POS = '#dd5644', NEG = '#2f6fc4', GREY = '#76838f', WIRE = '#5d6a76';
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const veil = (g, m, h, c = '252,251,254') => {
    const {A} = m;
    if (!A.x0) return;
    const s = g.createLinearGradient(A.x0 - 80, 0, A.x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, A.x0 - 79, h);
    g.fillStyle = s; g.fillRect(A.x0 - 80, 0, 90, h);
  };
  const desk = (g, w, h, m, y, a = '#e4def5', b = '#f7f4fd') => {
    pen.fade(g, 0, 0, w, h, a, b);
    pen.fade(g, 0, y, w, h - y, '#e6d8c3', '#d9c8ad');
    g.fillStyle = '#c8b392'; g.fillRect(0, y, w, m.small ? 2 : 3);
    veil(g, m, h);
  };
  const neg = (g, x, y, r) => { pen.dot(g, x, y, r, NEG); pen.line(g, [[x - r * .5, y], [x + r * .5, y]], '#fff', max(1.2, r * .28)); };
  const pos = (g, x, y, r) => { pen.dot(g, x, y, r, POS); pen.line(g, [[x - r * .5, y], [x + r * .5, y]], '#fff', max(1.2, r * .28)); pen.line(g, [[x, y - r * .5], [x, y + r * .5]], '#fff', max(1.2, r * .28)); };
  /* 전선 위의 전자. c 는 지나온 길이 */
  const run = (g, pts, c, r, gap) => {
    const seg = pts.slice(1).map((p, i) => hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = seg.reduce((a, b) => a + b, 0), n = max(1, round(tot / gap));
    for (let i = 0; i < n; i++) {
      let a = ((i * tot / n + c) % tot + tot) % tot, z = 0;
      while (a > seg[z] && z < seg.length - 1) a -= seg[z++];
      const u = a / (seg[z] || 1);
      neg(g, mix(pts[z][0], pts[z + 1][0], u), mix(pts[z][1], pts[z + 1][1], u), r);
    }
  };

  /* ═══ ① 플래시 ═══ */
  const Q = s => M.charge(s.V), E = s => M.energy(s.V), P = s => M.power(s.V, s.t);
  /* 모으고 → 떼고 → 쏟아 내는 한 바퀴. q 모인 몫, a 전원 쪽 스위치, b 플래시 쪽 스위치, f 빛 */
  const turn = m => {
    const {ui} = m, t = m.t;
    if (ui.go === 'hold') return {q: 1, a: 0, b: 0, f: 0};
    if (ui.go === 'fill') { if (still) return {q: 1, a: 1, b: 0, f: 0}; const u = t % 5.4; return {q: 1 - exp(-u * 1.25) * (u < 4.8 ? 1 : 1), a: 1, b: 0, f: 0, d: u < 3.2 ? 1 : 0}; }
    if (ui.go === 'all') {
      const u = still ? 3.42 : t % 5.6;
      return u < 2.2 ? {q: 1 - exp(-u * 2.6), a: 1, b: 0, f: 0, d: u < 1.7 ? 1 : 0} : u < 3.3 ? {q: 1, a: 0, b: 0, f: 0} : {q: clamp(1 - (u - 3.3) / .3, 0, 1), a: 0, b: 1, f: clamp(1 - (u - 3.45) / .75, 0, 1), d: u < 3.6 ? -1 : 0};
    }
    return {q: 1, a: 1, b: 0, f: 0};
  };
  const geo = m => {
    const {w, h, A, small, ui} = m, H = h - A.y0, x0 = A.x0 + (small ? 8 : 26), x1 = w - (small ? 8 : 28), half = !!ui.step, R = half ? x0 + (x1 - x0) * (small ? .4 : .46) : x1, W = R - x0, Y = v => A.y0 + H * v;
    const sw = small ? 78 : 148, gap = small ? 46 : 96;
    return {H, x0, x1, R, W, Y, sw, gap, half, bare: half && small, sx: half ? x0 + sw / 2 : x0 + W * .1 + (small ? 14 : 22), pL: half ? (small ? x0 + W * .32 : x0 + W * .58) : x0 + W * (small ? .41 : .4), lx: x0 + W * (small ? .87 : .86), yT: Y(.11), pt: Y(.25), pb: Y(.64), yB: Y(.77), desk: Y(.72)};
  };
  const supply = (g, G, m, V) => {
    const {small} = m, {sx, sw, Y} = G, y0 = Y(.45), y1 = Y(.86), x = sx - sw / 2, hh = y1 - y0;
    oval(g, sx, y1, sw * .54, hh * .05, 'rgba(90,70,40,.22)');
    pen.box(g, x, y0, sw, hh, small ? 7 : 12, '#4a5966'); pen.box(g, x + sw * .06, y0 + hh * .07, sw * .88, hh * .86, small ? 5 : 9, '#5d6d7b');
    pen.box(g, x + sw * .13, y0 + hh * .15, sw * .74, hh * .34, small ? 3 : 6, '#17242c');
    pen.text(g, `${num(round(V))} V`, sx, y0 + hh * .325, small ? 15 : 26, {halo: 0, c: '#8ff0b4', w: 600});
    const a = -2.3 + 4.6 * (V - 0) / 300 - PI / 2, kx = sx, ky = y0 + hh * .72, r = hh * .15;
    pen.dot(g, kx, ky, r, '#2b3843'); pen.line(g, [[kx, ky], [kx + r * .82 * cos(a), ky + r * .82 * sin(a)]], '#fff', small ? 2 : 3.6);
    pen.box(g, sx - sw * .25 - (small ? 4 : 7), y0 - (small ? 5 : 9), small ? 8 : 14, small ? 7 : 12, 2, POS);
  };
  /* 스위치: 붉은 날. on 이면 닫힘 */
  const blade = (g, x, y, L, on, small) => { const a = on ? 0 : -.55; pen.line(g, [[x - L / 2 - 1, y], [x + L / 2 + 1, y]], '#efeafa', small ? 6 : 10); pen.line(g, [[x - L / 2, y], [x - L / 2 + L * cos(a), y + L * sin(a)]], '#c8402f', small ? 3 : 5); for (const s of [-1, 1]) pen.dot(g, x + s * L / 2, y, small ? 3 : 5, C.ink); };
  const plates = (g, G, m, V, q) => {
    const {small} = m, {pL, gap, pt, pb, Y} = G, pR = pL + gap, pw = small ? 7 : 13, n = clamp(M.lumps(V) * q, 0, 12), hh = pb - pt, r = small ? 4.6 : 7.6, col = 6;
    for (const x of [pL, pR]) { pen.line(g, [[x, pb - 4], [x, Y(.85)]], '#a7c6dc', small ? 4 : 8); pen.box(g, x - (small ? 9 : 17), Y(.85) - (small ? 2 : 4), small ? 18 : 34, small ? 4 : 8, 3, '#8fb0c8'); }
    if (n > .3) { const s = g.createLinearGradient(pL, 0, pR, 0), k = .1 + .3 * n / 12; s.addColorStop(0, `rgba(221,86,68,${k})`); s.addColorStop(1, `rgba(47,111,196,${k})`); g.fillStyle = s; g.fillRect(pL, pt, gap, hh); }
    for (const [x, d] of [[pL, -1], [pR, 1]]) { pen.box(g, x + (d < 0 ? -pw : 0), pt - 2, pw, hh + 4, 2, '#8c99a5'); g.fillStyle = '#c4ced6'; g.fillRect(x + (d < 0 ? -pw + 2 : 2), pt, 2, hh); }
    for (let i = 0; i < ceil(n - .02); i++) {
      const a = clamp(n - i, 0, 1), c = floor(i / col), y = pt + hh * ((i % col) + .5 + (c ? .25 : -.0)) / (col + .35), off = r + 1 + c * r * 2.1;
      g.save(); g.globalAlpha = a; pos(g, pL + off * (small ? .9 : 1), y, r); neg(g, pR - off * (small ? .9 : 1), y, r); g.restore();
    }
  };
  const lamp = (g, G, m, f) => {
    const {small} = m, {lx, Y} = G, w = small ? 58 : 116, a = Y(.3), b = Y(.56), hh = b - a;
    pen.line(g, [[lx, b], [lx, Y(.86)]], '#6b7884', small ? 5 : 10); pen.box(g, lx - w * .3, Y(.86) - (small ? 2 : 5), w * .6, small ? 5 : 10, 3, '#4a5663');
    pen.box(g, lx - w / 2, a, w, hh, small ? 6 : 12, '#33404b');
    pen.fade(g, lx - w * .42, a + hh * .14, w * .84, hh * .72, f > .02 ? '#fffbe8' : '#e8edf2', f > .02 ? '#ffeeb0' : '#b9c4ce');
    for (let i = 1; i < 6; i++) pen.line(g, [[lx - w * .42 + w * .14 * i, a + hh * .14], [lx - w * .42 + w * .14 * i, a + hh * .86]], 'rgba(120,135,150,.32)', 1);
    pen.box(g, lx - w * .36, a + hh * .41, w * .72, hh * .18, hh * .09, f > .02 ? '#fff' : '#f7fafc'); g.strokeStyle = f > .02 ? '#ffcf4a' : '#93a1ad'; g.lineWidth = small ? 1.4 : 2; g.stroke();
  };
  const glare = (g, x, y, r, f) => { if (f < .02) return; const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(255,253,235,${.98 * f})`); s.addColorStop(.28, `rgba(255,240,170,${.72 * f})`); s.addColorStop(1, 'rgba(255,236,150,0)'); pen.dot(g, x, y, r, s); for (let i = 0; i < 12; i++) { const a = i * PI / 6 + .2; pen.line(g, [[x + r * .3 * cos(a), y + r * .3 * sin(a)], [x + r * (.5 + .1 * (i % 2)) * cos(a), y + r * (.5 + .1 * (i % 2)) * sin(a)]], `rgba(255,205,70,${.8 * f})`, max(2, r * .018)); } };
  const rig = (g, w, h, m) => {
    const {s, ui, small, fs} = m, G = geo(m), {sx, sw, pL, gap, lx, yT, yB, pt, pb, Y, bare, half, R} = G, pR = pL + gap, T = turn(m), lw = small ? 2.6 : 4.4, W = p => pen.line(g, p, WIRE, lw), L = small ? 18 : 34, t = still ? 1 : m.t, V = s.V, top = Y(.45) - (small ? 3 : 6);
    desk(g, w, h, m, G.desk);
    const sL = bare ? -8 : sx - sw * .25, S1 = bare ? 0 : half ? (sx - sw * .25 + pL) / 2 + (small ? 0 : 8) : (sx + pL) / 2, S2 = (pR + lx) / 2;
    W([[sL, bare ? yT : top], [sL, yT], [pL, yT], [pL, pt]]); W([[bare ? -8 : sx + sw / 2, yB], [pR, yB], [pR, pb]]);
    if (!half) { W([[pL, yT], [lx, yT], [lx, Y(.3)]]); W([[pR, yB], [lx, yB], [lx, Y(.56)]]); }
    const er = small ? 4 : 7, gp = small ? 26 : 46;
    if (T.d === 1) { run(g, [[pL, pt], [pL, yT], [sL, yT], [sL, bare ? yT : top]], t * (small ? 40 : 80), er, gp); run(g, [[bare ? -8 : sx + sw / 2, yB], [pR, yB], [pR, pb]], t * (small ? 40 : 80), er, gp); }
    if (T.d === -1) { run(g, [[pR, pb], [pR, yB], [lx, yB], [lx, Y(.56)]], t * 300, er, gp); run(g, [[lx, Y(.3)], [lx, yT], [pL, yT], [pL, pt]], t * 300, er, gp); }
    if (!bare) blade(g, S1, yT, L, T.a, small);
    if (!half) blade(g, S2, yT, L, T.b, small);
    if (!bare) supply(g, G, m, V);
    plates(g, G, m, V, T.q);
    if (!half) { lamp(g, G, m, T.f); glare(g, lx, Y(.43), small ? 120 : 260, T.f); }
    const px = small ? 13 : 15, ny = h - (small ? 11 : 20), nm = (t, x) => pen.text(g, t, x, ny, px, {halo: 0, w: 600, c: '#6a5a40'});
    if (!bare) nm('전원', sx); nm('축전기', (pL + pR) / 2); if (!half) nm('플래시', lx);
    if (ui.q) pen.chip(g, `${num(round(M.charge(V) * T.q))} mC`, half ? (pL + pR) / 2 : pR + (small ? 10 : 22), half ? Y(.18) + 1 : Y(.4), fs + (small ? 0 : 1), {al: half ? 'center' : 'left', c: CHT, W: w});
    if (ui.ref) pen.chip(g, '100 V일 때 40 mC', pR + (small ? 10 : 22), small ? Y(.665) : Y(.4) + 40, fs, {al: 'left', c: GREY, W: w});
    if (ui.go === 'hold' && !still) pen.text(g, '전원을 떼었어요', S1, yT + (small ? 17 : 30), px, {w: 600, c: '#b8422a'});
    if (half) stairs(g, m, [R + (small ? 6 : 22), m.A.y0 + (small ? 6 : 18), w - R - (small ? 14 : 48), h - m.A.y0 - (small ? 12 : 48)], V);
  };
  /* 덩이마다 끌어올린 높이를 쌓은 계단 */
  const grid = (m, B) => { const {small} = m, [x, y, w, h] = B, X0 = x + (small ? 36 : 62), Y0 = y + h - (small ? 27 : 50); return {X0, Y0, cw: (w - (X0 - x) - (small ? 10 : 22)) / 12, uV: (h - (small ? 55 : 104)) / 300}; };
  const stairs = (g, m, B, V) => {
    const {small, ui} = m, [x, y, w, h] = B, {X0, Y0, cw, uV} = grid(m, B), N = M.lumps(V), px = small ? 13 : 15, t = m.t, r = min(cw * .42, small ? 5 : 9), avg = V / 2;
    card(g, x, y, w, h);
    pen.text(g, small ? '덩이마다 올린 높이' : '전하 한 덩이마다 끌어올린 높이', x + w / 2, y + (small ? 13 : 24), px, {halo: 0, w: 600});
    for (const v of [100, 200, 300]) { pen.line(g, [[X0, Y0 - v * uV], [X0 + cw * 12, Y0 - v * uV]], '#e8e4f0', 1.4); pen.text(g, small ? num(v) : `${v} V`, X0 - (small ? 5 : 9), Y0 - v * uV, small ? 12 : 14, {al: 'right', halo: 0, c: VOL, w: 600}); }
    const T = ui.step === 'lift' && !still ? t % (N * .36 + 2.4) : 99, lv = ui.step === 'level' ? (still ? 1 : smooth((t % 7 - 1.1) / 1.6) * (1 - smooth((t % 7 - 6.4) / .5))) : 0;
    const bar = (cx, a, b, c) => { g.fillStyle = c; g.fillRect(cx + .7, Y0 - b * uV, cw - 1.4, (b - a) * uV); };
    for (let k = 0; k < ceil(N - .01); k++) {
      const f = clamp(N - k, 0, 1), up = smooth((T - k * .36) / .36), H = M.climb(k), cx = X0 + k * cw, dark = ui.cmp && k < 4;
      if (up <= 0) continue;
      const c = dark ? '#a03a94' : `rgba(160,58,148,${.34 + .02 * k})`;
      g.save(); g.globalAlpha = f;
      if (lv > 0 && H > avg) {
        bar(cx, 0, avg, c);
        const j = N - 1 - k, tx = mix(cx, X0 + j * cw, lv), a = mix(avg, M.climb(j), lv) + 60 * sin(lv * PI) / 2;
        bar(tx, a, a + H - avg, '#d58fcd');
      } else bar(cx, 0, H * up, c);
      if (!lv || H <= avg) { if (!lv) neg(g, cx + cw / 2, Y0 - H * up * uV - r - 1, r); } else if (lv < .02) neg(g, cx + cw / 2, Y0 - H * uV - r - 1, r);
      g.restore();
    }
    pen.line(g, [[X0, Y0 - 305 * uV], [X0, Y0], [X0 + cw * 12 + 4, Y0]], '#8b97a2', 1.8);
    const nx = X0 + cw * N;
    if (ui.step === 'level') { pen.line(g, [[X0, Y0 - avg * uV], [nx, Y0 - avg * uV]], VOL, small ? 1.8 : 2.6, [7, 5]); pen.chip(g, `평균 ${num(avg)} V`, X0 + cw * 3.1, Y0 - avg * uV - (small ? 16 : 26), px, {c: VOL}); if (lv > .9 && !small) pen.text(g, `${num(Q({V}))} mC × ${num(avg)} V = ${trim(M.energy(V), 1)} J`, X0 + cw * 6, Y0 - avg * uV * .5, 18, {w: 600, c: EN, halo: 5}); else if (lv > .9) pen.text(g, `${trim(M.energy(V), 1)} J`, X0 + cw * 6, Y0 - avg * uV * .5, 16, {w: 600, c: EN, halo: 4}); }
    if (ui.step === 'lift' && !small) { pen.text(g, '첫 덩이는 쉽게', X0 + cw * .2, Y0 - 165 * uV, 14, {al: 'left', w: 600, c: C.soft, halo: 4}); if (T > N * .36) pen.text(g, '마지막 덩이는 힘들게', X0 + cw * 6.6, Y0 - 296 * uV, 14, {w: 600, c: EN, halo: 4}); }
    if (ui.step === 'free' || ui.cmp) pen.chip(g, `${trim(M.energy(V), 1)} J`, X0 + cw * max(1.6, N * .62), Y0 - max(26, V * .2) * uV, px + (small ? 0 : 3), {c: EN, W: m.w});
    if (ui.cmp === 2) pen.chip(g, small ? '진한 곳은 2 J' : '진한 곳은 100 V일 때 2 J', X0 + cw * 4.2, Y0 - 262 * uV, px, {c: '#7f2c75', W: m.w});
    pen.text(g, `${num(round(Q({V})))} mC`, X0 + cw * N / 2, Y0 + (small ? 14 : 24), px, {halo: 0, w: 600, c: CHT});
  };
  /* 빛의 양 L 에 따라 어둡거나 하얗게 */
  const lit = (c, L) => { const t = L < 1 ? [62, 54, 92] : [255, 255, 255], k = L < 1 ? (1 - L) * .8 : min(.93, (L - 1) * .62); return `rgb(${c.map((v, i) => round(mix(v, t[i], k)))})`; };
  const bear = (g, x, y, z, L) => {
    const f = lit([190, 132, 82], L), d = lit([158, 104, 60], L), c = lit([238, 209, 170], L), k = lit([58, 42, 34], L), e = lit([214, 74, 62], L);
    for (const s of [-1, 1]) { oval(g, x + s * 34 * z, y - 14 * z, 24 * z, 16 * z, d); pen.dot(g, x + s * 37 * z, y - 14 * z, 9 * z, c); pen.dot(g, x + s * 33 * z, y - 146 * z, 15 * z, f); pen.dot(g, x + s * 33 * z, y - 146 * z, 8 * z, c); }
    oval(g, x, y - 46 * z, 42 * z, 44 * z, f); oval(g, x, y - 42 * z, 25 * z, 28 * z, c);
    for (const s of [-1, 1]) { g.save(); g.translate(x + s * 40 * z, y - 62 * z); g.rotate(s * -.5); g.beginPath(); g.ellipse(0, 0, 12 * z, 25 * z, 0, 0, 7); g.fillStyle = d; g.fill(); g.restore(); }
    oval(g, x, y - 114 * z, 45 * z, 40 * z, f); oval(g, x, y - 103 * z, 20 * z, 15 * z, c);
    for (const s of [-1, 1]) pen.dot(g, x + s * 17 * z, y - 122 * z, 4.6 * z, k);
    oval(g, x, y - 109 * z, 7 * z, 5 * z, k); pen.line(g, [[x, y - 105 * z], [x, y - 98 * z]], k, 2 * z);
    pen.box(g, x - 36 * z, y - 84 * z, 72 * z, 13 * z, 6 * z, e); pen.area(g, [[x + 12 * z, y - 76 * z], [x + 28 * z, y - 76 * z], [x + 30 * z, y - 44 * z], [x + 15 * z, y - 44 * z]], e);
  };
  const camera = (g, x, y, z, f) => {
    /* 삼각대 */
    for (const d of [-44, 0, 44]) pen.line(g, [[x, y - 96 * z], [x + d * z, y]], '#6b7884', 7 * z);
    pen.box(g, x - 58 * z, y - 184 * z, 104 * z, 82 * z, 11 * z, '#3d4a56'); pen.box(g, x - 58 * z, y - 160 * z, 104 * z, 34 * z, 2, '#566470');
    pen.box(g, x + 44 * z, y - 174 * z, 40 * z, 62 * z, 5 * z, '#2b3640'); pen.box(g, x + 80 * z, y - 168 * z, 9 * z, 50 * z, 4 * z, '#8fb7d6');
    pen.box(g, x - 16 * z, y - 200 * z, 26 * z, 18 * z, 3 * z, '#2b3640'); pen.box(g, x - 36 * z, y - 254 * z, 62 * z, 56 * z, 8 * z, '#3d4a56');
    pen.area(g, [[x + 22 * z, y - 250 * z], [x + 44 * z, y - 258 * z], [x + 44 * z, y - 194 * z], [x + 22 * z, y - 202 * z]], '#566470'); pen.box(g, x + 42 * z, y - 257 * z, 8 * z, 62 * z, 3 * z, f > .02 ? '#fffbe0' : '#dfe6ec');
  };
  const photo = (g, w, h, m) => {
    const {A, small, fs, ui, s} = m, W = w - A.x0, H = h - A.y0, z = small ? H / 330 : min(W / 860, H / 420), base = A.y0 + H * .9, cx = A.x0 + W * (small ? .16 : .16), bx = A.x0 + W * (small ? .5 : .5), t = m.mem.f ?? 9;
    const u = ui.shot ? (ui.wait ? -1 : still ? 9 : t) : still ? .1 : m.t % 4 - 1.2, f = u < 0 ? 0 : clamp(1 - u / (ui.shot ? .7 : .9), 0, 1), L = E(s) / M.RIGHT;
    pen.fade(g, 0, 0, w, h, f > .02 ? `rgb(${round(mix(178, 240, f))},${round(mix(168, 234, f))},${round(mix(212, 246, f))})` : '#b2a8d4', '#d9d2ea');
    pen.fade(g, 0, base - H * .1, w, h - base + H * .1, '#a8967f', '#9b8a73'); veil(g, m, h);
    /* 빛의 길 */
    const fx = cx + 50 * z, fy = base - 226 * z;
    if (f > .02) { const q = g.createLinearGradient(fx, 0, bx + 110 * z, 0); q.addColorStop(0, `rgba(255,250,215,${.95 * f})`); q.addColorStop(1, 'rgba(255,246,190,0)'); g.beginPath(); g.moveTo(fx, fy - 26 * z); g.lineTo(bx + 120 * z, fy - 80 * z); g.lineTo(bx + 120 * z, base + 10 * z); g.lineTo(fx, fy + 26 * z); g.closePath(); g.fillStyle = q; g.fill(); }
    oval(g, bx, base, 62 * z, 9 * z, 'rgba(60,45,40,.3)'); bear(g, bx, base, z * 1.12, mix(.42, .42 + L * .6, f));
    camera(g, cx, base, z, f); glare(g, fx, fy, (small ? 60 : 150) * (.7 + .3 * min(2, L)), f);
    /* 고르는 동안에는 에너지를 감춘다 */
    pen.chip(g, ui.shot && ui.wait ? `${num(round(s.V))} V` : `${trim(E(s), 1)} J`, cx, fy - (small ? 36 : 56) * (small ? .9 : 1), fs + (small ? 0 : 2), {c: ui.shot && ui.wait ? VOL : EN, W: w});
    if (!ui.shot) pen.chip(g, small ? `${trim(P(s), 1)} kW` : `0.001초 동안 ${trim(P(s), 1)} kW`, A.x0 + W * .8, A.y0 + H * (small ? .3 : .28), fs + (small ? 0 : 2), {c: PWR, W: w});
    if (!small && !ui.shot) pen.text(g, '실제보다 아주 느리게 보여 줘요', A.x0 + W * .8, A.y0 + H * .28 + 34, 14, {halo: 0, c: '#3f3558'});
    /* 찍힌 사진 */
    if (ui.shot) {
      const pw = (small ? 88 : 190), ph = pw * 1.14, px = A.x0 + W * (small ? .84 : .83) - pw / 2, k = ui.wait ? (ui.last ? 1 : 0) : clamp((u - .5) / .5, 0, 1), py = A.y0 + (H - ph) * .42, Lp = ui.wait ? ui.last : L;
      g.save(); g.globalAlpha = max(.35, k); card(g, px, py, pw, ph, 4); g.restore();
      const ih = pw * .84;
      if (k > 0 && Lp) { g.save(); g.globalAlpha = k; g.beginPath(); g.rect(px + pw * .07, py + pw * .07, pw * .86, ih); g.clip(); pen.fade(g, px, py, pw, ih + pw * .1, lit([190, 178, 226], Lp), lit([170, 150, 122], Lp)); bear(g, px + pw / 2, py + ih * .98, pw / 205, Lp); g.restore(); }
      else pen.text(g, '사진', px + pw / 2, py + pw * .5, fs, {halo: 0, c: C.mute, w: 600});
      if (k > .9) pen.text(g, abs(Lp - 1) < .01 ? '알맞아요' : Lp < 1 ? '어두워요' : '너무 하얘요', px + pw / 2, py + ph - pw * .11, small ? 13 : 16, {halo: 0, w: 600, c: abs(Lp - 1) < .01 ? C.green : '#b8422a'});
    }
  };
  /* 뜯어 놓은 플래시 */
  const inside = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, z = small ? min(H / 300, W / 540) : min(W / 760, H / 390), x = A.x0 + W * (small ? .378 : .44), y = A.y0 + H * .5, X = v => x + v * z, Y = v => y + v * z, t = still ? .3 : m.t;
    desk(g, w, h, m, A.y0 + H * .2, '#ece6f7', '#f4f0fb');
    pen.box(g, X(-196), Y(-104), 392 * z, 232 * z, 26 * z, '#33404b'); pen.box(g, X(-180), Y(-88), 360 * z, 200 * z, 16 * z, '#4a5966');
    pen.box(g, X(-166), Y(-72), 332 * z, 168 * z, 6 * z, '#4f8a62');
    for (const p of [[[-150, 70], [-70, 70], [-70, 20]], [[-150, 50], [-96, 50], [-96, -50], [-40, -50]], [[60, 70], [120, 70], [120, 20]], [[20, 80], [20, 46]]]) pen.line(g, p.map(([a, b]) => [X(a), Y(b)]), '#8fc3a0', 4 * z);
    for (const [a, b, c] of [[-140, -50, '#e0b04a'], [-140, -28, '#c8604a'], [-118, -40, '#5f93d0']]) pen.box(g, X(a - 9), Y(b - 5), 18 * z, 10 * z, 3 * z, c);
    pen.box(g, X(100), Y(-60), 50 * z, 44 * z, 4 * z, '#2b3640'); for (let i = 0; i < 4; i++) { pen.line(g, [[X(108 + i * 11), Y(-60)], [X(108 + i * 11), Y(-67)]], '#c4ced6', 3 * z); pen.line(g, [[X(108 + i * 11), Y(-16)], [X(108 + i * 11), Y(-9)]], '#c4ced6', 3 * z); }
    /* 큰 원통 축전기 */
    pen.box(g, X(-62), Y(-42), 130 * z, 72 * z, 14 * z, '#26313b'); pen.box(g, X(-62), Y(-30), 130 * z, 14 * z, 2, '#3d4a56'); pen.box(g, X(44), Y(-42), 24 * z, 72 * z, 10 * z, '#c4ced6');
    pen.text(g, '축전기', X(-10), Y(4), max(13, 19 * z), {halo: 0, c: '#fff', w: 600});
    const j = [[X(-62), Y(-22)], [X(-62), Y(12)]]; for (const p of j) { pen.line(g, [p, [X(-88), p[1]]], '#dfe6ec', 5 * z); pen.dot(g, X(-88), p[1], 6 * z, '#dfe6ec'); }
    /* 빼 놓은 전지 */
    const bx = small ? 214 : 226;
    for (let i = 0; i < 2; i++) { pen.box(g, X(bx), Y(-40 + i * 52), 92 * z, 40 * z, 7 * z, i ? '#e0a63a' : '#3f8f6b'); pen.box(g, X(bx + 92), Y(-28 + i * 52), 7 * z, 16 * z, 2, '#c4ced6'); }
    pen.text(g, '빼 놓은 전지', X(bx + 46), Y(-60), small ? 13 : 15, {w: 600, c: C.soft, halo: 3});
    if (ui.open === 2) {
      /* 드라이버가 두 다리에 닿으면 */
      pen.line(g, [[X(-90), Y(-5)], [X(-206), Y(60)]], '#aeb9c3', 9 * z); pen.line(g, [[X(-206), Y(60)], [X(-286), Y(105)]], '#d9772e', 26 * z);
      const f = still ? 1 : t % 2.4 < .5 ? 1 - (t % 2.4) / .5 : 0;
      if (f > .02) { glare(g, X(-90), Y(-5), 90 * z, f); }
      pen.chip(g, '아직 300 V', X(4), Y(-42) - (small ? 14 : 24), fs + (small ? 0 : 2), {c: '#b8422a', W: w});
    }
  };
  const flash = {
    k: '플래시', nick: '플래시의 축전기',
    s: {V: 300, t: 1}, b: {V: 300, t: 1}, act: 'V', cols: '1.1fr 1fr 1.05fr 1.15fr',
    n: {
      V: {i: 1, at: [0, 0], n: '전원의 전압', u: 'V', min: 100, max: 300, step: 50, x0: 0, c: VOL},
      t: {i: 1, at: [0, 1], n: '번쩍이는 시간', u: 'ms', min: .5, max: 4, step: .5, x0: .5, d: 1, fmt: v => trim(v, 1), c: TIME},
      Q: {at: [1, 0], n: '모은 전하', u: 'mC', fmt: v => num(round(v)), c: CH, t: CHT, f: Q, e: () => '1 V마다 0.4 mC'},
      E: {at: [2, 0], n: '저장된 에너지', u: 'J', d: 1, fmt: v => trim(v, 1), c: EN, f: E, e: s => `½ × ${tint(CHT, num(round(Q(s))) + ' mC')} × ${tint(VOL, num(round(s.V)) + ' V')}`},
      P: {at: [3, .5], n: '번쩍이는 동안의 전력', u: 'kW', d: 1, fmt: v => trim(v, 1), c: PWR, f: P, e: s => `${tint(EN, trim(E(s), 1) + ' J')} ÷ ${tint(TIME, trim(s.t, 1) + ' ms')}`},
    },
    l: [['V', 'Q', '전압만큼 모여요'], ['Q', 'E', '쌓인 높이만큼'], ['E', 'P', '시간으로 나눠요'], ['t', 'P', '짧을수록 세게']],
    steps: [
      {
        k: '예상', h: '전원을 떼어 냈는데<br>플래시가 터질까요?', p: '300 V 전원으로 두 금속판에 전하를 모은 다음 전원을 떼어 냈어요. 이제 오른쪽 스위치를 닫아 플래시에 이으면 어떻게 될까요?',
        s: {V: 300, t: 1}, b: {V: 300, t: 1}, show: [], fix: 1, ui: {go: 'hold'}, ask: ['빛나지 않는다', '희미하게 계속 빛난다', '번쩍 빛나고 꺼진다'],
        a: {h: '번쩍 빛나고<br>곧 꺼져요', show: ['Q'], ui: {go: 'all', q: 1}, enter: m => { m.t = 2.3; }, p: ['전원이 없어도 빛나요. 두 판에 모아 둔 전하가 남아 있거든요.', '전지처럼 오래 빛나지는 않아요. 모아 둔 전하가 한꺼번에 쏟아져 나와요.', '맞아요. 두 판에 모아 둔 전하가 한꺼번에 쏟아져 나와요.']},
        go: '어떻게 모았을까요?',
      },
      {
        k: '모으기', h: '전원이 전자를 왼쪽 판에서<br>오른쪽 판으로 옮겨요', p: '전자를 잃은 판은 (+), 얻은 판은 (−)를 띠어요. 서로 끌어당기니 전원을 떼어도 달아나지 않아요. 이렇게 전하를 모아 두는 장치가 <b>축전기</b>예요.',
        s: {V: 300, t: 1}, b: {V: 300, t: 1}, show: ['Q'], lit: ['V', 'Q'], fix: 1, ui: {go: 'fill', q: 1},
      },
      {
        k: '전압만큼', h: '전압이 2배면<br>모인 전하도 2배예요', p: '두 판의 전압이 전원과 같아질 때까지 모여요. 100 V에서 40 mC이 모였으니 200 V에서는 80 mC이 모여요.',
        s: {V: 200, t: 1}, b: {V: 100, t: 1}, show: ['Q'], lit: ['V', 'Q'], fix: 1, ui: {go: 'on', q: 1, ref: 1},
      },
      {
        k: '쌓기', h: '모일수록 다음 전하를<br>옮기기가 힘들어져요', p: '먼저 모인 전하가 밀어내서 그래요. 10 mC씩 덩이로 나누면 첫 덩이는 거의 그냥 옮기고, 마지막 덩이는 300 V 가까이 끌어올려야 해요.',
        s: {V: 300, t: 1}, b: {V: 300, t: 1}, show: ['Q'], lit: ['V', 'Q'], fix: 1, ui: {go: 'on', step: 'lift', q: 1},
      },
      {
        k: '평균', h: '평균 높이는 절반이라<br>식에 ½이 붙어요', p: '높은 계단을 잘라 낮은 쪽에 채우면 평평해져요. 120 mC을 평균 150 V만큼 옮긴 셈이라 18 J이 저장돼요. <b>E = ½QV</b>',
        s: {V: 300, t: 1}, b: {V: 300, t: 1}, show: ['Q', 'E'], lit: ['V', 'Q', 'E'], fix: 1, ui: {go: 'on', step: 'level', q: 1},
      },
      {
        k: '한꺼번에', h: '천천히 모은 에너지를<br>눈 깜짝할 새에 쏟아 내요', p: '18 J을 0.001초(1 ms) 만에 내보내면 그동안의 전력은 18 kW예요. 헤어드라이어 열한 대를 한꺼번에 켠 만큼이라 눈부시게 밝아요.',
        s: {V: 300, t: 1}, b: {V: 300, t: 1}, lit: ['E', 't', 'P'], fix: 1, ui: {photo: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(round(s.V))} V로 모으면<br>${trim(E(s), 1)} J이 저장돼요`, p: '계단 오른쪽 끝의 손잡이를 옆으로 끌면 전압이 바뀌어요. 전압이 오르면 덩이도 늘고 높이도 높아져요. <b>E = ½QV</b>',
        s: {V: 300, t: 1}, b: {V: 100, t: 1}, ui: {go: 'on', step: 'free', q: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전압을 2배로 올리면<br>에너지는 몇 J이 될까요?', p: '100 V로 모았더니 2 J이 저장됐어요. 같은 축전기를 200 V로 모으면요?',
            s: {V: 100, t: 1}, b: {V: 100, t: 1}, show: [], fix: 1, ui: {go: 'on', step: 'free', cmp: 1, q: 1}, after: {cmp: 2}, then: m => { m.to({V: 200}); }, ask: ['2 J 그대로', '4 J', '8 J'], ok: 2,
            yes: '맞았어요. 8 J이에요', yp: '모인 전하도 2배, 옮긴 높이도 2배라 에너지는 4배예요. 80 mC × 200 V ÷ 2 = 8 J이에요.',
            why: ['전압이 오르면 전하가 더 모여요. 에너지도 그대로일까요?', '전하가 2배로 모이는 것은 맞아요. 끌어올린 높이는 그대로일까요?', ''],
          },
          {
            h: '전원을 뽑은 플래시도<br>함부로 뜯으면 안 되는 까닭은?', p: '전지를 빼 놓은 플래시예요. 껍데기를 열자 커다란 원통 모양 축전기가 보여요.',
            s: {V: 300, t: 1}, b: {V: 300, t: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {open: 1}, after: {open: 2}, then: m => { m.t = 0; }, ask: ['전지에서 전류가 계속 흘러서', '축전기에 에너지가 남아 있어서', '플래시의 유리관이 뜨거워서'], ok: 1,
            yes: '맞았어요. 축전기에 남아 있어요', yp: '전원이 없어도 모인 전하는 한동안 남아 있어요. 두 다리에 손이나 드라이버가 닿으면 한꺼번에 흘러 감전될 수 있어요.',
            why: ['전지는 이미 빼 놓았어요. 그래도 에너지를 품고 있는 것은 무엇일까요?', '', '식은 다음에도 위험해요. 모아 둔 것이 아직 남아 있는 곳을 찾아보세요.'],
          },
          {
            h: '알맞은 밝기로<br>사진을 찍어 보세요', p: '100 V로 모아 2 J로 찍었더니 어두웠어요. 알맞게 나오려면 8 J이 필요해요. 전압을 정하고 찍어 보세요.',
            s: {V: 100, t: 1}, b: {V: 100, t: 1}, show: [], ui: {photo: 1, shot: 1, wait: 1, last: .25}, btn: '찍기', throw: m => { m.mem.f = 0; return 1.7; },
            ok: m => m.s.V === 200, yes: '맞았어요. 200 V예요', yp: '에너지가 4배 필요하면 전압은 2배면 돼요. 전하도 2배, 끌어올린 높이도 2배가 되니까요. 밝기는 에너지에 따라 달라진다고 보았어요.',
            no: m => { m.ui.last = E(m.s) / M.RIGHT; return `${trim(E(m.s), 1)} J이라 ${m.s.V > 200 ? '사진이 하얗게 날아갔어요. 전압을 낮춰 보세요.' : '어둡게 나왔어요. 4배가 되려면 전압은 몇 배일까요?'}`; },
          },
        ],
      },
    ],
    tick(m, e) { m.mem.f = m.ui.wait ? 0 : (m.mem.f || 0) + e; },
    knobs(m) { if (!m.ui.k) return []; const B = box(m), q = grid(m, B); return [{id: 'V', x: q.X0 + q.cw * M.lumps(m.s.V), y: q.Y0, r: 32}]; },
    pull(m, id, x) { const q = grid(m, box(m)); m.set({V: clamp(round((x - q.X0) / q.cw * M.step / 50) * 50, 100, 300)}, 'V'); },
    draw(g, w, h, m) {
      const {ui, small} = m;
      if (ui.photo) return photo(g, w, h, m);
      if (ui.open) return inside(g, w, h, m);
      rig(g, w, h, m);
      for (const k of flash.knobs(m)) pen.knob(g, k.x, k.y, VOL, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };
  const box = m => { const {w, h, small, A} = m, {R} = geo(m); return [R + (small ? 6 : 22), A.y0 + (small ? 6 : 18), w - R - (small ? 14 : 48), h - A.y0 - (small ? 12 : 48)]; };

  /* ═══ ② 쓰임새 ═══ */
  /* 저절로 움직이는 장면에서는 시간에 따라, 아니면 지금 값 */
  const press = t => { const u = t % 3.6; return smooth((u - .5) / .5) * (1 - smooth((u - 2.1) / .5)); };
  const gapOf = m => { const {ui, s} = m; return ui.key === 2 ? 2 - 1.4 * (still ? 1 : press(m.t)) : ui.mic ? 1 + .42 * loud(m) * sin((still ? 1 : m.t) * 5) : s.d; };
  const loud = m => (m.ui.mic === 2 ? (still ? 0 : clamp(1 - (m.t - .6) / .8, 0, 1)) : 1);
  const row = (g, f, n, xa, xb, y, r) => { for (let i = 0; i < n; i++) f(g, mix(xa, xb, (i + .5) / n), y, r); };
  const meter = (g, x, y, r, i, t = '전류') => {
    const ex = r < 30 ? 7 : 0; card(g, x - r * 1.25, y - r * 1.2, r * 2.5, r * 2.05 + ex, r * .22);
    g.beginPath(); g.arc(x, y + r * .35, r, PI * 1.18, PI * 1.82); g.strokeStyle = '#c9d2da'; g.lineWidth = r * .13; g.lineCap = 'round'; g.stroke();
    const a = -PI / 2 + clamp(i, -1, 1) * .95; pen.line(g, [[x, y + r * .35], [x + r * .92 * cos(a), y + r * .35 + r * .92 * sin(a)]], abs(i) > .08 ? CH : C.ink, max(2, r * .09)); pen.dot(g, x, y + r * .35, r * .11, C.ink);
    pen.text(g, t, x, y + r * .64 + ex, max(12, r * .36), {halo: 0, w: 600, c: C.soft});
  };
  const cell = (g, x, y, w, h) => { pen.box(g, x, y - h / 2, w, h, h * .16, '#33414d'); pen.box(g, x + w * .06, y - h * .4, w * .82, h * .8, h * .1, '#e0a63a'); pen.box(g, x + w, y - h * .2, w * .06, h * .4, 1, '#c4ced6'); pen.text(g, '전지', x + w * .48, y, max(12, h * .42), {halo: 0, w: 600}); };
  /* 가로로 놓인 두 판 */
  const two = (g, xa, xb, yb, gap, n, o = {}) => {
    const {small, r = small ? 5 : 9} = o, th = small ? 6 : 12, ya = yb - gap;
    const s = g.createLinearGradient(0, ya, 0, yb), k = clamp(.06 + n * .02, 0, .4); s.addColorStop(0, `rgba(221,86,68,${k})`); s.addColorStop(1, `rgba(47,111,196,${k})`); g.fillStyle = s; g.fillRect(xa, ya, xb - xa, gap);
    pen.box(g, xa, ya - th, xb - xa, th, 2, '#8c99a5'); pen.box(g, xa, yb, xb - xa, th, 2, '#8c99a5');
    const R = min(r, (xb - xa) / n * .46, max(3, gap * .24));
    row(g, pos, n, xa, xb, ya + R + 1, R); row(g, neg, n, xa, xb, yb - R - 1, R);
    if (o.pull) { const L = max(0, gap - R * 4.6), q = o.pull; for (let i = 0; i < 3; i++) { const x = mix(xa, xb, (i + .5) / 3); if (L > 12) { pen.arrow(g, x, ya + R * 2.3, x, ya + R * 2.3 + min(L * .42, 14 * q + 6), POS, small ? 2.4 : 2.6 * q); pen.arrow(g, x, yb - R * 2.3, x, yb - R * 2.3 - min(L * .42, 14 * q + 6), NEG, small ? 2.4 : 2.6 * q); } } }
  };
  const pairs = (g, w, h, m) => {
    const {A, small, s, fs, ui} = m, W = w - A.x0, H = h - A.y0, d = s.d, mm = small ? 32 : 62, yb = A.y0 + H * (small ? .8 : .78);
    desk(g, w, h, m, A.y0 + H * .8);
    if (ui.pair === 2) {
      /* 멀 때와 가까울 때를 나란히 */
      [[2, .27, 1, '멀 때'], [1, .75, 1.9, '가까울 때']].forEach(([dd, u, q, t]) => { const x = A.x0 + W * u, l = small ? 72 : 158; two(g, x - l, x + l, yb, dd * (small ? 46 : 84), M.count(dd), {small, r: small ? 4.6 : 8, pull: q}); pen.chip(g, t, x, A.y0 + (small ? 18 : 34), fs + (small ? 0 : 1), {W: w}); });
      return;
    }
    const xa = A.x0 + W * (small ? .36 : .4), xb = A.x0 + W * (small ? .93 : .9), ya = yb - d * mm, th = small ? 6 : 12, bx = A.x0 + W * .05 + (small ? 0 : 10), bw = small ? 56 : 104, bh = small ? 28 : 48, by = A.y0 + H * .62, lw = small ? 2.6 : 4.4, c = M.near(d) * (small ? 46 : 90), xm = bx + bw * .5;
    /* 전선: 위판은 (+)극에, 아래판은 (−)극에 */
    const U = [[xa + 6, ya - th / 2], [xa - (small ? 16 : 40), ya - th / 2], [xa - (small ? 16 : 40), by], [bx + bw, by]], D = [[bx, by], [bx - (small ? 8 : 18), by], [bx - (small ? 8 : 18), yb + th / 2], [xa + 6, yb + th / 2]];
    pen.line(g, U, WIRE, lw); pen.line(g, D, WIRE, lw); run(g, U, c, small ? 3.6 : 6, small ? 24 : 42); run(g, D, c, small ? 3.6 : 6, small ? 24 : 42);
    /* 위판의 손잡이 */
    const hx = (xa + xb) / 2; pen.line(g, [[hx, ya - th], [hx, ya - th - (small ? 26 : 52)]], '#8fb7d6', small ? 8 : 15); pen.box(g, hx - (small ? 26 : 48), ya - th - (small ? 34 : 68), small ? 52 : 96, small ? 11 : 20, small ? 5 : 9, '#5f93b8');
    two(g, xa, xb, yb, d * mm, M.count(d), {small});
    cell(g, bx, by, bw, bh);
    meter(g, bx + bw * .5, A.y0 + H * (small ? .24 : .26), small ? 22 : 42, m.mem.i || 0);
    if (ui.pair === 3) pen.arrow(g, xb + (small ? 12 : 30), ya - (small ? 22 : 40), xb + (small ? 12 : 30), ya + (small ? 6 : 16), GREY, small ? 3 : 6);
  };
  const finger = (g, x, y, z, o = {}) => {
    const wd = (o.glove ? 80 : 56) * z, L = (o.L || 150) * z, c = o.glove ? '#c7604a' : '#f2c6a6', e = o.glove ? '#a3452f' : '#d99f79';
    g.save(); g.beginPath(); g.moveTo(x - wd / 2, y - L); g.lineTo(x - wd / 2, y - wd * .45); g.bezierCurveTo(x - wd / 2, y + wd * .06, x + wd / 2, y + wd * .06, x + wd / 2, y - wd * .45); g.lineTo(x + wd / 2, y - L); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = e; g.lineWidth = 2.6 * z; g.stroke();
    if (o.glove) { for (let i = 1; i < 9; i++) pen.line(g, [[x - wd * .44, y - wd * .3 - i * 13 * z], [x + wd * .44, y - wd * .3 - i * 13 * z]], 'rgba(255,255,255,.22)', 3 * z); }
    else { pen.box(g, x - wd * .27, y - 47 * z, wd * .54, 33 * z, 11 * z, '#fbe3d4'); for (const q of [88, 95]) pen.line(g, [[x - wd * .2, y - q * z], [x + wd * .2, y - q * z]], e, 2 * z); }
    g.restore();
    pen.box(g, x - wd * .62, y - L - 20 * z, wd * 1.24, 26 * z, 6 * z, o.glove ? '#8d3a28' : '#5f93d0');
  };
  const screen = (g, x, y, w, h, on, t) => {
    pen.box(g, x - w / 2, y - h / 2, w, h, w * .05, '#3d4a56'); pen.box(g, x - w * .46, y - h * .44, w * .92, h * .88, w * .02, '#fff');
    pen.box(g, x - w * .07, y + h / 2, w * .14, h * .16, 1, '#6b7884'); pen.box(g, x - w * .2, y + h * .64, w * .4, h * .06, 2, '#4a5663');
    if (on) pen.text(g, t, x, y, h * .56, {halo: 0, w: 600}); else pen.line(g, [[x - w * .3, y - h * .16], [x - w * .3, y + h * .16]], '#9aa6b0', 2.4);
  };
  const keyGeo = m => { const {w, h, A, small} = m, W = w - A.x0, H = h - A.y0; return {W, H, kx: A.x0 + W * (small ? .36 : .4), yb: A.y0 + H * (small ? .85 : .84), mm: small ? 23 : 46, half: small ? 54 : 104, stem: small ? 18 : 34, cap: small ? 32 : 62}; };
  const keyboard = (g, w, h, m) => {
    const {A, small, fs, ui} = m, {W, H, kx, yb, mm, half, stem, cap} = keyGeo(m), d = gapOf(m), ya = yb - d * mm, on = M.on(d) && !ui.wait, th = small ? 5 : 10, cy = ya - th - stem;
    desk(g, w, h, m, yb + th + (small ? 8 : 16));
    pen.box(g, kx - half * 1.62, yb + th, half * 3.24, small ? 9 : 18, 3, '#4f8a62');
    /* 용수철 */
    for (const s of [-1, 1]) { const x = kx + s * half * .98, P = Array.from({length: 13}, (_, i) => [x + (i % 2 ? 1 : -1) * (small ? 5 : 9) * (i > 0 && i < 12 ? 1 : 0), mix(cy, yb + th, i / 12)]); pen.line(g, P, '#8b97a2', small ? 2 : 3.4); }
    two(g, kx - half * .78, kx + half * .78, yb, d * mm, M.count(d), {small, r: small ? 4.4 : 8});
    pen.box(g, kx - (small ? 7 : 13), cy, small ? 14 : 26, stem, 2, '#b7b1c6');
    pen.area(g, [[kx - half * .84, cy - cap], [kx + half * .84, cy - cap], [kx + half * 1.12, cy], [kx - half * 1.12, cy]], '#f6f4fb'); pen.line(g, [[kx - half * .84, cy - cap], [kx + half * .84, cy - cap], [kx + half * 1.12, cy], [kx - half * 1.12, cy], [kx - half * .84, cy - cap]], '#a59dbb', small ? 1.6 : 2.6);
    pen.text(g, 'ㄱ', kx, cy - cap * .48, cap * .58, {halo: 0, w: 600});
    const ft = cy - cap, z = small ? .5 : .95; finger(g, kx, ft, z, {L: max(60, (ft - A.y0 - (small ? 14 : 24)) / z)});
    if (!ui.k && !small) { pen.text(g, '글쇠에 붙은 판', kx - half * 1.32, ya - th / 2, 15, {al: 'right', w: 600, c: C.soft}); pen.text(g, '밑에 붙은 판', kx - half * 1.32, yb + (small ? 0 : 1), 15, {al: 'right', w: 600, c: C.soft}); }
    const mx = A.x0 + W * (small ? .81 : .83), sw = small ? 96 : 190;
    screen(g, mx, A.y0 + H * (small ? .3 : .3), sw, sw * .62, on, 'ㄱ');
    if (!ui.wait) pen.chip(g, on ? '눌림' : '안 눌림', mx, A.y0 + H * (small ? .63 : .6), fs + (small ? 0 : 1), {c: on ? C.green : GREY, W: w});
    if (ui.wait) pen.chip(g, small ? '목표 8개' : '전하 8개면 눌림', mx, A.y0 + H * (small ? .63 : .6), fs, {c: CHT, W: w});
    else meter(g, mx, A.y0 + H * .81, small ? 17 : 34, m.mem.i || 0);
  };
  const touch = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, t = still ? 1.6 : m.t, gl = ui.touch >= 2, xa = A.x0 + W * (small ? .04 : .06), xb = A.x0 + W * (small ? .68 : .66), yg = A.y0 + H * .6, gh = small ? 16 : 32, n = 7;
    desk(g, w, h, m, A.y0 + H * .84);
    const near = gl ? 1 : smooth(.5 + 1.1 * sin(t * 1.5)), fx = mix(xa, xb, .5 + .28 * sin(t * .45)), fy = yg - (1 - near) * (small ? 24 : 54) - 1;
    /* 유리와 그 밑의 판들 */
    pen.box(g, xa - 6, yg, xb - xa + 12, gh, 4, '#cfe6f6'); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(xa, yg + 3, xb - xa, small ? 2 : 4);
    pen.box(g, xa - 6, yg + gh, xb - xa + 12, small ? 34 : 70, 6, '#46535f');
    const dx = (xb - xa) / n, r = small ? 4 : 7.4;
    for (let i = 0; i < n; i++) {
      const x = xa + dx * (i + .5), q = exp(-(((x - fx) / (dx * .8)) ** 2)) * near * (gl ? .12 : 1), c = 1 + round(3.2 * q);
      pen.box(g, x - dx * .4, yg + gh + 1, dx * .8, small ? 5 : 9, 2, q > .5 ? '#ffcf6a' : '#a9b6c1');
      row(g, neg, c, x - dx * .4, x + dx * .4, yg + gh + (small ? 14 : 26), min(r, dx * .8 / c * .47));
    }
    const z = small ? .6 : 1.15, pad = gl ? (small ? 0 : 0) : 0;
    finger(g, fx, fy - pad, z, {glove: gl, L: max(50, (fy - A.y0 - (small ? 16 : 26)) / z)});
    if (ui.touch === 3) {
      /* 장갑 속의 손가락 */
      const q = 34 * z, wd = 50 * z; g.beginPath(); g.moveTo(fx - wd / 2, fy - 150 * z); g.lineTo(fx - wd / 2, fy - q - wd * .4); g.bezierCurveTo(fx - wd / 2, fy - q, fx + wd / 2, fy - q, fx + wd / 2, fy - q - wd * .4); g.lineTo(fx + wd / 2, fy - 150 * z); g.closePath(); g.fillStyle = '#f2c6a6'; g.fill();
      const ax = fx - 62 * z; pen.line(g, [[ax, yg + gh], [ax, fy - q]], C.ink, small ? 1.6 : 2.4); for (const yy of [yg + gh, fy - q]) pen.line(g, [[ax - 6, yy], [ax + 6, yy]], C.ink, small ? 1.6 : 2.4);
      pen.chip(g, small ? '멀어요' : '장갑 두께만큼 더 멀어요', ax - (small ? 6 : 14), fy - q * .5, fs, {al: 'right', c: '#8d3a28', W: w});
    }
    const pn = gl ? 1 : 1 + round(3 * near); row(g, pos, pn, fx - (small ? 13 : 25), fx + (small ? 13 : 25), fy - (gl ? 46 * z : 8 * z), small ? 3.6 : 6.6);
    if (!small) { pen.text(g, '유리', xb + 14, yg + gh / 2, 15, {al: 'left', w: 600, c: C.soft}); pen.text(g, '투명한 판들', xb + 14, yg + gh + 22, 15, {al: 'left', w: 600, c: C.soft}); }
    /* 휴대 전화 화면 */
    const px = A.x0 + W * (small ? .855 : .86), pw = small ? 72 : 136, ph = small ? 140 : 262, py = A.y0 + H * (small ? .4 : .38);
    pen.box(g, px - pw / 2, py - ph / 2, pw, ph, pw * .13, '#2f3b45'); pen.box(g, px - pw * .44, py - ph * .46, pw * .88, ph * .92, pw * .08, '#eef3fb');
    for (let i = 0; i < 12; i++) pen.box(g, px - pw * .36 + (i % 3) * pw * .26, py - ph * .38 + floor(i / 3) * ph * .19, pw * .2, pw * .2, pw * .05, ['#f3b27a', '#8fb7e6', '#c9a3de', '#f0c95a'][(i * 5 + floor(i / 3)) % 4]);
    const u = clamp((fx - xa) / (xb - xa), 0, 1), on = !gl && near > .8;
    if (on) { const X = mix(px - pw * .36, px + pw * .36, u), k = (t * 1.6) % 1; g.beginPath(); g.arc(X, py, pw * (.1 + .16 * k), 0, 7); g.strokeStyle = `rgba(217,95,14,${1 - k})`; g.lineWidth = small ? 2.4 : 4; g.stroke(); pen.dot(g, X, py, pw * .08, CH); }
    pen.chip(g, on ? '여기 닿음' : small ? '모름' : '닿은 줄 모름', px, py + ph / 2 + (small ? 15 : 26), fs, {c: on ? C.green : GREY, W: w});
  };
  const mic = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, t = still ? 1 : m.t, lo = loud(m), d = gapOf(m), cx = A.x0 + W * (small ? .3 : .32), cy = A.y0 + H * (small ? .42 : .44), hh = small ? 58 : 118, mm = small ? 26 : 50, bx = cx + (small ? 22 : 44), y1 = cy + hh + (small ? 24 : 46);
    desk(g, w, h, m, A.y0 + H * .8);
    /* 소리 */
    for (let i = 0; i < 5; i++) { const q = (t * .8 + i / 5) % 1, x = mix(A.x0 + (small ? -4 : 4), bx - mm * 1.7, q); g.beginPath(); g.arc(x - (small ? 60 : 130), cy, small ? 62 : 134, -.5, .5); g.strokeStyle = `rgba(107,63,168,${.62 * lo * sin(q * PI)})`; g.lineWidth = small ? 3 : 6; g.lineCap = 'round'; g.stroke(); }
    pen.text(g, lo > .1 ? '소리' : '조용', A.x0 + (small ? 22 : 40), A.y0 + (small ? 16 : 30), small ? 13 : 16, {w: 600, c: '#6b3fa8'});
    /* 통 */
    pen.line(g, [[bx - mm * 1.8, cy - hh - (small ? 8 : 14)], [bx + (small ? 24 : 46), cy - hh - (small ? 8 : 14)], [bx + (small ? 24 : 46), cy + hh + (small ? 8 : 14)], [bx - mm * 1.8, cy + hh + (small ? 8 : 14)]], '#4a5663', small ? 6 : 12);
    /* 얇은 막과 뒤판 */
    const mb = bx - mm, F = Array.from({length: 25}, (_, i) => { const u = i / 24 * 2 - 1; return [mb - (d - 1) * mm * (1 - u * u), cy + u * hh]; }), n = clamp(round(7 / d), 4, 12), r = small ? 4.2 : 7.6;
    pen.area(g, [...F, [bx, cy + hh], [bx, cy - hh]], 'rgba(120,110,200,.12)'); pen.line(g, F, '#c08a2e', small ? 2.6 : 4.4); pen.box(g, bx, cy - hh, small ? 8 : 15, hh * 2, 2, '#8c99a5');
    for (let i = 0; i < n; i++) { const u = ((i + .5) / n * 2 - 1) * .92; pos(g, mb - (d - 1) * mm * (1 - u * u) + r + 1, cy + u * hh, r); neg(g, bx - r - 1, cy + u * hh, r); }
    /* 전선, 전지, 전류계 */
    const lw = small ? 2.6 : 4.4, c = M.near(d) * (small ? 40 : 76), ex = A.x0 + W * (small ? .52 : .53), U = [[mb, cy + hh], [mb, y1], [ex - (small ? 28 : 54), y1]], D = [[ex + (small ? 30 : 58), y1], [ex + (small ? 38 : 76), y1], [ex + (small ? 38 : 76), cy], [bx + (small ? 8 : 15), cy]];
    pen.line(g, U, WIRE, lw); pen.line(g, D, WIRE, lw); run(g, U, -c, small ? 3.4 : 6, small ? 20 : 40); run(g, D, -c, small ? 3.4 : 6, small ? 24 : 44);
    cell(g, ex - (small ? 28 : 54), y1, small ? 56 : 108, small ? 24 : 44);
    if (!small) { pen.text(g, '얇은 막', mb - 16, cy - hh - 34, 15, {w: 600, c: '#8a6218'}); pen.text(g, '뒤판', bx + 16, cy - hh - 34, 15, {w: 600, c: C.soft}); }
    /* 소리와 전류의 흔적 */
    const gx = A.x0 + W * (small ? .67 : .69), gw = w - gx - (small ? 8 : 28), gy = A.y0 + (small ? 8 : 24), gg = H * (small ? .68 : .66); card(g, gx, gy, gw, gg);
    [['소리', '#6b3fa8', x => sin(x)], ['전류', CHT, x => cos(x)]].forEach(([nm, c2, f], i) => {
      const y = gy + gg * (i ? .76 : .3), X0 = gx + (small ? 8 : 18), X1 = gx + gw - (small ? 8 : 18), am = gg * .11;
      pen.text(g, nm, X0, y - gg * .19, small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: c2}); pen.line(g, [[X0, y], [X1, y]], C.line, 1.4);
      pen.line(g, Array.from({length: 61}, (_, k) => { const u = k / 60, tt = t - (1 - u) * 3, L = ui.mic === 2 ? (still ? 0 : clamp(1 - (tt - .6) / .8, 0, 1)) : 1; return [mix(X0, X1, u), y - am * L * f(tt * 5)]; }), c2, small ? 2.2 : 3.4);
    });
  };
  const word = v => (v >= 1.55 ? '아주 많이' : v >= .99 ? '많이' : v >= .7 ? '조금 더' : '조금');
  const uses = {
    k: '쓰임새', nick: '판의 거리로 알아내기',
    s: {d: 2}, b: {d: 2}, act: 'd', cols: '1.15fr 1fr 1.1fr',
    n: {
      d: {i: 1, at: [0, 0], n: '두 판 사이의 거리', u: 'mm', min: .5, max: 2, step: .1, x0: .5, d: 1, fmt: v => num(v, 1), tag: () => '', c: '#3f6f8f'},
      Q: {at: [1, 0], n: '모인 전하', c: CH, t: CHT, f: s => M.near(s.d), fmt: word, tag: () => '', e: () => '전지의 전압은 그대로'},
      S: {at: [2, 0], n: '컴퓨터의 판단', c: C.green, f: s => (M.on(s.d) ? 1 : 0), fmt: v => (v > .5 ? '눌림' : '안 눌림'), tag: () => '', e: () => '흐른 전류를 보고 알아내요', pic: () => {}},
    },
    l: [['d', 'Q', '가까울수록 많이'], ['Q', 'S', '전선에 흐른 전류로']],
    steps: [
      {
        k: '예상', h: '두 판을 가까이하면<br>모인 전하는 어떻게 될까요?', p: '전지를 이은 채로 위판을 아래로 내려요. 전지의 전압은 그대로예요. 두 판에 모인 전하는 어떻게 될까요?',
        s: {d: 2}, b: {d: 2}, show: [], fix: 1, ui: {pair: 3}, ask: ['빠져나간다', '그대로다', '더 모인다'],
        a: {h: '가까워지면<br>전하가 더 모여요', show: ['Q'], s: {d: .6}, ui: {pair: 1}, try: [['가까이', {d: .6}], ['멀리', {d: 2}]], p: ['거꾸로예요. 단추로 판을 움직이면서 전류계 바늘을 보세요.', '전압은 그대로인데 전하는 더 모여요. 단추로 판을 움직이면서 전류계 바늘을 보세요.', '맞아요. 단추로 판을 움직이면서 전류계 바늘을 보세요.']},
        go: '왜 더 모일까요?',
      },
      {
        k: '끌어당김', h: '가까이 마주 보면<br>서로 더 세게 붙잡아요', p: '(+)와 (−)는 가까울수록 세게 끌어당겨요. 서로 단단히 붙잡으니 같은 전지로도 전하를 더 모을 수 있어요.',
        s: {d: 1}, b: {d: 1}, show: [], lit: ['d', 'Q'], fix: 1, ui: {pair: 2},
      },
      {
        k: '자판', h: '글쇠를 누르면<br>두 판이 가까워져요', p: '전하가 더 모이느라 전선에 전류가 잠깐 흘러요. 컴퓨터는 이 전류로 어느 글쇠가 눌렸는지 알아내요. 축전기를 넣은 자판의 원리예요.',
        s: {d: 1}, b: {d: 1}, show: [], lit: [], fix: 1, ui: {key: 2},
      },
      {
        k: '터치스크린', h: '터치스크린에서는<br>손가락이 한쪽 판이에요', p: '유리 밑에 투명한 판이 촘촘히 깔려 있어요. 우리 몸도 전기가 통해서, 손가락이 다가온 자리의 판에만 전하가 더 모여요.',
        s: {d: 1}, b: {d: 1}, show: [], lit: [], fix: 1, ui: {touch: 1},
      },
      {
        k: '마이크', h: '마이크에서는<br>얇은 막이 한쪽 판이에요', p: '소리에 막이 떨리면 뒤판과의 거리가 달라져요. 그때마다 전하가 드나들어 소리의 떨림이 전류의 떨림으로 바뀌어요.',
        s: {d: 1}, b: {d: 1}, show: [], lit: [], fix: 1, ui: {mic: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (M.on(s.d) ? '전하가 넉넉히 모여서<br>눌린 줄 알아요' : '전하가 아직 적어서<br>눌린 줄 몰라요'), p: '글쇠의 손잡이를 위아래로 끌어 보세요. 거리가 달라지는 동안에만 전류가 흐르고, 멈추면 바늘이 가운데로 돌아와요.',
        s: {d: 1.4}, b: {d: 1.4}, ui: {key: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '두꺼운 장갑을 끼면<br>왜 화면이 안 눌릴까요?', p: '장갑 낀 손가락으로 화면을 꾹 눌렀는데도 휴대 전화가 알아차리지 못해요.',
            s: {d: 1}, b: {d: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {touch: 2}, after: {touch: 3}, ask: ['누르는 힘이 약해져서', '손가락이 판에서 멀어져서', '장갑이 화면을 가려서'], ok: 1,
            yes: '맞았어요. 멀어졌기 때문이에요', yp: '화면은 누르는 힘이 아니라 모인 전하를 봐요. 장갑은 전기가 통하지 않고 두께만큼 손가락을 떼어 놓아요. 전기가 통하는 실로 짠 장갑은 눌려요.',
            why: ['더 세게 눌러도 마찬가지예요. 화면이 알아보는 것은 힘일까요, 전하일까요?', '', '빛으로 알아내는 화면이 아니에요. 한쪽 판 노릇을 하는 손가락이 어디쯤 있나요?'],
          },
          {
            h: '소리가 뚝 그치면<br>마이크의 전류는?', p: '노래가 끝나고 조용해졌어요. 얇은 막도 떨림을 멈춰요. 전지는 그대로 이어져 있어요.',
            s: {d: 1}, b: {d: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {mic: 1}, after: {mic: 2}, then: m => { m.t = 0; }, ask: ['계속 같은 세기로 흐른다', '흐르지 않는다', '한쪽으로만 흐른다'], ok: 1,
            yes: '맞았어요. 흐르지 않아요', yp: '거리가 그대로면 전하가 더 오지도 나가지도 않아요. 모인 전하는 남아 있지만 움직이지 않으니 전류는 0이에요.',
            why: ['전류는 전하가 드나들 때 흘러요. 막이 멈추면 드나들 일이 있을까요?', '', '한쪽으로 흐르려면 전하가 계속 더 모여야 해요. 거리가 달라지고 있나요?'],
          },
          {
            h: '전하가 꼭 8개 모이도록<br>글쇠를 눌러 보세요', p: '이 자판은 아래판에 전하가 8개 모이면 눌린 것으로 알아차려요. 글쇠를 끌어 거리를 정한 다음 확인하세요.',
            s: {d: 2}, b: {d: 2}, show: [], ui: {key: 1, k: 1, wait: 1}, btn: '확인하기', after: {wait: 0, k: 0},
            ok: m => M.count(m.s.d) === M.NEED, yes: '맞았어요. 1.0 mm예요', yp: '여기까지 내려오면 불이 켜져요. 4개이던 2.0 mm의 절반 거리에서 8개가 됐어요. 바닥까지 누르지 않아도 알아차리는 셈이에요.',
            no: ({s}) => (M.count(s.d) > M.NEED ? `${M.count(s.d)}개나 모였어요. 조금 들어 보세요.` : `아직 ${M.count(s.d)}개예요. 판을 더 가까이해 보세요.`),
          },
        ],
      },
    ],
    tick(m, e) { const q = M.near(gapOf(m)), M0 = m.mem; M0.i = mix(M0.i || 0, clamp((q - (M0.q ?? q)) / max(e, .004) * .9, -1, 1), min(1, e * 9)); M0.q = q; },
    knobs(m) { if (!m.ui.k) return []; const G = keyGeo(m); return [{id: 'd', x: G.kx + G.half * .62, y: G.yb - m.s.d * G.mm - (m.small ? 5 : 10) - G.stem - G.cap * .5, r: 34}]; },
    pull(m, id, x, y) { const G = keyGeo(m); m.set({d: clamp(round((G.yb - (y + G.cap * .5 + G.stem + (m.small ? 5 : 10))) / G.mm * 10) / 10, .5, 2)}, 'd'); },
    draw(g, w, h, m) {
      const {ui, small} = m;
      if (ui.touch) return touch(g, w, h, m);
      if (ui.mic) return mic(g, w, h, m);
      if (ui.pair) return pairs(g, w, h, m);
      keyboard(g, w, h, m);
      for (const k of uses.knobs(m)) pen.knob(g, k.x, k.y, '#3f6f8f', 'y', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };

  Flow.add('P23-01', {parts: [flash, uses]});
})();
