/* G4-08 파동 묶음과 불확정성: 파장을 여럿 섞어 한곳에 모으고, 모은 묶음을 놓아 퍼지는 모습을 본다.
   폭 Δk · Δx 는 확률(물결의 제곱)의 표준 편차라서, 장면의 자는 가운데에서 한쪽으로 잰다. 물결의 색은 파장을 가리려고 칠한 것이다.
   계산은 G4-08-model.js (가운데 파장 0.314 nm 인 자유 전자) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G4_08;
  const {min, max, abs, round, floor, sqrt, PI, sin, cos, exp, log10} = Math, TAU = PI * 2;
  const DK = C.orange, DKT = C.orangeT, DX = C.blue, DP = C.plum, OK = C.green, KIND = '#7b5a2e', GREY = '#77838f', NOW = C.plum, VEL = C.orange, VELT = C.orangeT;
  const ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    const k = clamp((u - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1);
    return mix(K[i][1], K[i + 1][1], k * k * (3 - 2 * k));
  };
  const clock = m => m.t - (m.mem.t0 || 0);
  const GROW = [[0, 0], [.9, 0], [3.4, 1], [7.4, 1], [8.6, 0]];
  /* 파수의 색: q 는 −1(긴 물결) ~ 1(짧은 물결) */
  const HUE = [[200, 60, 44], [226, 128, 34], [62, 150, 88], [44, 106, 208], [116, 66, 192]];
  const kc = (q, a = 1) => { const u = clamp((q + 1) * 2, 0, 3.999), i = floor(u); return `rgba(${[0, 1, 2].map(j => round(mix(HUE[i][j], HUE[i + 1][j], u - i))).join()},${a})`; };

  /* ── 바탕과 도구 ── */
  const room = (g, w, h, m, a = '#eef3fb', b = '#fdfcfa') => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, a, b);
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(253,253,254,1)'); s.addColorStop(1, 'rgba(253,253,254,0)'); g.fillStyle = '#fdfdfe'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const area = m => { const {A, w, h, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 26), y0 = A.y0 + (small ? 0 : 8), y1 = h - (small ? 6 : 16); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };
  const card = (g, x, y, w, h, c = '#fff', r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.15)'; g.shadowBlur = 11; g.shadowOffsetY = 2; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const say = (g, t, x, y, px, o = {}) => pen.text(g, t, x, y, px, {halo: 0, c: C.soft, ...o});
  /* 위첨자가 있는 글: [글, 위첨자, 글 …] */
  const sup = (g, parts, x, y, px, o = {}) => {
    const W = parts.map((t, i) => pen.wide(g, t, i % 2 ? px * .7 : px, o.w || 500)), all = W.reduce((a, b) => a + b, 0); let X = o.al === 'left' ? x : o.al === 'right' ? x - all : x - all / 2;
    parts.forEach((t, i) => { pen.text(g, t, X, i % 2 ? y - px * .36 : y, i % 2 ? px * .7 : px, {al: 'left', halo: 0, c: o.c || C.soft, w: o.w}); X += W[i]; });
  };
  const big = v => round(v).toLocaleString('en-US');
  const nm3 = v => trim(v, v < .2 ? 3 : 2);
  const wave = (g, f, a, b, c, wd, n = 240) => pen.line(g, Array.from({length: n + 1}, (_, i) => { const x = mix(a, b, i / n); return [x, f(x)]; }), c, wd);

  /* ── 소리: 단추를 눌러야만 난다 ── */
  let AC = null;
  const play = kind => {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    if (!AC) AC = new A();
    AC.resume();
    const t = AC.currentTime + .03, G = AC.createGain(); G.connect(AC.destination);
    if (kind) {
      const n = round(AC.sampleRate * .12), B = AC.createBuffer(1, n, AC.sampleRate), d = B.getChannelData(0); let s = 5;
      for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 1073741824 - 1) * exp(-i / AC.sampleRate / .012); }
      const N = AC.createBufferSource(); N.buffer = B; G.gain.value = .34; N.connect(G); N.start(t);
    } else for (const [f, v] of [[440, .16], [880, .035], [1320, .012]]) { const O = AC.createOscillator(), V = AC.createGain(); O.frequency.value = f; V.gain.setValueAtTime(0, t); V.gain.linearRampToValueAtTime(v, t + .08); V.gain.setValueAtTime(v, t + 1.1); V.gain.linearRampToValueAtTime(0, t + 1.3); O.connect(V); V.connect(G); O.start(t); O.stop(t + 1.35); }
  };

  /* ── 1-1. 긴 피리 소리와 짧은 손뼉 소리 ── */
  const flute = (g, x, y, s, t) => {
    g.save(); g.translate(x, y); g.rotate(-.06); g.scale(s, s);
    const c = g.createLinearGradient(0, -9, 0, 9); c.addColorStop(0, '#fbfcfe'); c.addColorStop(.45, '#c3ccd6'); c.addColorStop(1, '#8c98a5');
    pen.box(g, -104, -8, 208, 16, 8, c); pen.box(g, -110, -9.5, 26, 19, 6, '#a9b4c0'); pen.box(g, 52, -10, 8, 20, 3, '#8f9ba8'); pen.box(g, -34, -10, 8, 20, 3, '#8f9ba8');
    g.beginPath(); g.ellipse(-60, -6, 13, 6, 0, 0, 7); g.fillStyle = '#e8edf2'; g.fill(); g.beginPath(); g.ellipse(-60, -7, 6, 2.8, 0, 0, 7); g.fillStyle = '#4a5663'; g.fill();
    for (let i = 0; i < 7; i++) { const X = -16 + i * 10 + (i > 3 ? 26 : 0); if (X > 48 && X < 62) continue; g.beginPath(); g.ellipse(X, -8, 4.4, 2.6, 0, 0, 7); g.fillStyle = '#eef2f6'; g.fill(); g.strokeStyle = '#7d8a97'; g.lineWidth = 1.1; g.stroke(); }
    for (let i = 0; i < 3; i++) { const q = (t * .5 + i / 3) % 1; g.globalAlpha = sin(q * PI) * .8; pen.text(g, '♪', 82 + i * 12 + q * 10, -18 - q * 22, 19, {halo: 0, c: DP, w: 600}); }
    g.restore();
  };
  /* 손 하나: 손바닥이 +x 쪽을 본다 */
  const palm = (g, x, y, s, side, sleeve) => {
    g.save(); g.translate(x, y); g.scale(side * s, s); g.rotate(-.18);
    pen.line(g, [[-14, 34], [-38, 74]], sleeve, 30, [1e4]); pen.line(g, [[-6, 22], [-20, 46]], '#e6b48c', 21);
    pen.box(g, -14, -18, 21, 48, 9, '#f2c9a3');
    for (let i = 0; i < 4; i++) pen.line(g, [[-9 + i * 1.6, -12], [-8 + i * 3.2, -46 + abs(i - 1.4) * 5]], i % 2 ? '#eec19a' : '#f6d2b0', 9);
    pen.line(g, [[-8, 8], [9, -10]], '#f6d2b0', 8.5);
    g.restore();
  };
  const spec = (g, m, x, y, w, h, kind, show) => {
    const {small} = m, px = small ? 13 : 14, l = x + (small ? 4 : 10), r = x + w - (small ? 4 : 10), b = y + h;
    pen.box(g, l, y, r - l, h, 6, '#fbf7ec');
    g.save(); g.beginPath(); g.roundRect(l, y, r - l, h, 6); g.clip();
    for (let i = 1; i < 6; i++) pen.line(g, [[l, y + h * i / 6], [r, y + h * i / 6]], 'rgba(150,130,90,.17)', 1);
    if (show) {
      const cx = (l + r) / 2;
      if (kind) { const s = g.createLinearGradient(cx - w * .035, 0, cx + w * .05, 0); s.addColorStop(0, 'rgba(217,100,12,0)'); s.addColorStop(.35, 'rgba(217,100,12,.95)'); s.addColorStop(1, 'rgba(217,100,12,0)'); g.fillStyle = s; g.fillRect(cx - w * .035, y, w * .085, h); }
      else for (const [q, a] of [[.72, .95], [.44, .35], [.27, .14]]) { const Y = y + h * q, z = small ? 4 : 7, s = g.createLinearGradient(0, Y - z, 0, Y + z); s.addColorStop(0, 'rgba(217,100,12,0)'); s.addColorStop(.5, `rgba(217,100,12,${a})`); s.addColorStop(1, 'rgba(217,100,12,0)'); g.fillStyle = s; g.fillRect(l + w * .1, Y - z, (r - l) - w * .2, z * 2); }
    } else pen.text(g, '?', (l + r) / 2, y + h / 2, small ? 34 : 60, {halo: 0, w: 700, c: DKT});
    g.restore();
    say(g, '높은 음', l + 5, y + (small ? 9 : 13), px, {al: 'left', halo: 4, hc: '#fbf7ec'}); say(g, '낮은 음', l + 5, b - (small ? 9 : 13), px, {al: 'left', halo: 4, hc: '#fbf7ec'});
  };
  const halls = m => { const {x0, y0, W, H} = area(m), gap = m.small ? 8 : 18, cw = (W - gap) / 2; return [0, 1].map(i => ({x: x0 + i * (cw + gap), y: y0, w: cw, h: H, id: 'snd' + i, bx: x0 + i * (cw + gap) + cw - (m.small ? 36 : 56), by: y0 + (m.small ? 13 : 24)})); };
  const sounds = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small, fs} = m, t = still ? 1 : m.t;
    halls(m).forEach((K, i) => {
      const {x, y, w: cw, h: ch} = K, cx = x + cw / 2, yp = y + ch * (small ? .28 : .29), yw = y + ch * (small ? .47 : .49);
      card(g, x, y, cw, ch);
      say(g, i ? '손뼉' : '피리', x + (small ? 9 : 18), y + (small ? 13 : 24), small ? 14 : 18, {al: 'left', w: 600, c: C.ink});
      pen.chip(g, '♪ 듣기', K.bx, K.by, small ? 13 : 15, {c: '#fff', bg: m.hot === K.id ? '#3a4855' : C.ink});
      const T = 2.2, u = t % T, k = i ? (u < .22 ? ease(1 - u / .22) : u > T - .3 ? 0 : clamp((u - .3) / .5, 0, 1)) : 0, sp = (small ? 11 : 20) + k * (small ? 16 : 34);
      if (i) {
        const z = small ? .48 : .92; palm(g, cx - sp * .62, yp, z, 1, '#5c86c9'); palm(g, cx + sp * .62, yp, z, -1, '#5c86c9');
        if (u > .2 && u < .75 || still) for (let q = 0; q < 7; q++) { const a = -PI * .92 + q * PI * .14, r = (small ? 26 : 50) + (still ? 6 : (u - .2) * 26); pen.line(g, [[cx + r * cos(a), yp - (small ? 6 : 10) + r * sin(a)], [cx + (r + (small ? 7 : 13)) * cos(a), yp - (small ? 6 : 10) + (r + (small ? 7 : 13)) * sin(a)]], DK, small ? 2 : 3.4); }
      } else flute(g, cx - (small ? 4 : 8), yp + (small ? 2 : 6), small ? .74 : min(1.5, cw / 262), t);
      /* 소리의 물결 */
      const am = ch * (small ? .06 : .06), a = x + (small ? 8 : 18), b = x + cw - (small ? 8 : 18);
      pen.line(g, [[a, yw], [b, yw]], '#dfe5ec', 1.3);
      if (i) wave(g, X => { const d = (X - cx) / cw; return yw - am * 1.5 * (d < 0 ? exp(-((d / .012) ** 2)) : exp(-d / .035)) * (sin(d * 520) * .6 + sin(d * 1310 + 1) * .5 + sin(d * 233 + .5) * .5); }, a, b, C.blue, small ? 1.5 : 2, 700);
      else wave(g, X => { const d = (X - a) / (b - a); return yw - am * min(1, d * 9, (1 - d) * 9) * sin((X - cx) / (small ? 1.5 : 2.6)); }, a, b, C.blue, small ? 1.5 : 2, 420);
      const ys = y + ch * (small ? .565 : .585); spec(g, m, x, ys, cw, y + ch - ys - (small ? 5 : 40), i, show);
      if (!small) say(g, show ? (i ? '짧은 순간에 온갖 음이 함께' : '한 음이 오래 이어져요') : '어떤 음이 언제 났을까요?', cx, y + ch - 20, 16, {w: 600, c: show ? DKT : C.soft});
    });
    return fs;
  };

  /* ── 1-2. 파장이 조금씩 다른 아홉 물결 더하기 ── */
  const ORDER = [4, 5, 3, 6, 2, 7, 1, 8, 0], STEP = 1.6;
  const stack = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs} = m, {x0, x1, y0, y1, W, H} = area(m), top = y0 + (small ? 19 : 34), hs = H * (small ? .33 : .3), yb = y1 - hs / 2 - (small ? 1 : 6), rows = (y1 - hs - top - (small ? 4 : 16)) / 9, L = 2.2, cx = (x0 + x1) / 2, X = v => cx + v / L * (W / 2 - (small ? 6 : 16)), xb = 1.02;
    const T = 11, on = still ? 9 : min(9, 1 + floor(max(0, m.t % T - .8) / .75));
    card(g, x0, y0, W, y1 - hs - y0 - (small ? 3 : 8)); card(g, x0, y1 - hs, W, hs, '#fff');
    for (const [v, c] of [[0, 'rgba(160,58,148,.12)'], [xb, 'rgba(110,125,140,.13)']]) { g.fillStyle = c; g.fillRect(X(v) - (small ? 8 : 16), y0 + (small ? 1 : 4), small ? 16 : 32, y1 - y0 - (small ? 2 : 8)); }
    say(g, small ? '긴 물결' : '파장이 긴 물결', x0 + (small ? 8 : 16), y0 + (small ? 11 : 19), small ? 13 : 15, {al: 'left', c: kc(-1), w: 600});
    pen.chip(g, '마루끼리 만나요', cx, y0 + (small ? 11 : 19), small ? 13 : 15, {c: DP, W: w});
    if (!small || W > 340) pen.chip(g, small ? '제각각' : '마루와 골이 뒤섞여요', X(xb) + (small ? 26 : 42), y0 + (small ? 11 : 19), small ? 13 : 15, {c: GREY, W: w});
    const live = Array(9).fill(0); for (let i = 0; i < on; i++) live[ORDER[i]] = 1;
    for (let j = 0; j < 9; j++) {
      const k = M.K0 + (j - 4) * STEP, y = top + rows * (j + .5), a = rows * .4, q = (j - 4) / 4;
      wave(g, v => y - a * cos(k * (v - cx) / (X(1) - cx)), X(-L), X(L), kc(q, live[j] ? 1 : .16), small ? 1.4 : 2.2, 420);
      if (live[j]) for (const v of [0, xb]) { const z = cos(k * v); pen.dot(g, X(v), y - a * z, small ? 2.6 : 4.6, z > .3 ? DP : z < -.3 ? C.blue : GREY); }
    }
    if (!small) say(g, '파장이 짧은 물결', x0 + 16, top + rows * 9 + 3, 15, {al: 'left', c: kc(1), w: 600, halo: 4});
    /* 켜진 것만 더한다 */
    const ks = live.map((v, j) => (v ? M.K0 + (j - 4) * STEP : 0)).filter(Boolean), sum = v => ks.reduce((s, k) => s + cos(k * v), 0) / ks.length, am = hs * .36;
    pen.line(g, [[X(-L), yb], [X(L), yb]], '#dbe2ea', 1.3);
    wave(g, v => yb - am * sum((v - cx) / (X(1) - cx)), X(-L), X(L), DP, small ? 2 : 3.2, 520);
    pen.chip(g, `${on}가지를 더하면`, x0 + (small ? 6 : 14), y1 - hs + (small ? 10 : 18), fs, {al: 'left', c: DP, W: w});
  };

  /* ── 믹서: 물결마다 얼마나 넣을지 정하는 막대들 ── */
  const KS = Array.from({length: 13}, (_, i) => 8 + i * 2);
  const boardGeo = (m, R) => { const {small} = m, l = R.x + (small ? 12 : 34), r = R.x + R.w - (small ? 12 : 34), top = R.y + (small ? 27 : 50), base = R.y + R.h - (small ? 21 : 40); return {l, r, top, base, X: k => l + (r - l) * (k - 7) / 26, Y: v => base - (base - top) * v}; };
  const mixer = (g, m, R, dk, f, o = {}) => {
    const {small, w} = m, B = boardGeo(m, R), {X, Y, top, base} = B, px = small ? 13 : 15, tiny = R.w < 200;
    g.save(); g.shadowColor = 'rgba(30,40,60,.3)'; g.shadowBlur = 10; g.shadowOffsetY = 3; const s = g.createLinearGradient(0, R.y, 0, R.y + R.h); s.addColorStop(0, '#eef1f6'); s.addColorStop(1, '#d3dae4'); pen.box(g, R.x, R.y, R.w, R.h, small ? 9 : 14, s); g.restore();
    if (!small && !tiny) for (const [a, b] of [[12, 12], [R.w - 12, 12], [12, R.h - 12], [R.w - 12, R.h - 12]]) { pen.dot(g, R.x + a, R.y + b, 4.4, '#aeb8c5'); pen.line(g, [[R.x + a - 2.6, R.y + b - 2.6], [R.x + a + 2.6, R.y + b + 2.6]], '#7f8b99', 1.4); }
    if (o.dk !== 0) { g.fillStyle = 'rgba(217,100,12,.13)'; g.fillRect(X(20 - dk), top - (small ? 4 : 8), X(20 + dk) - X(20 - dk), base - top + (small ? 6 : 12)); }
    if (o.ghost) wave(g, x => Y(M.mixAt((x - X(20)) / (X(21) - X(20)), o.ghost, 0)), X(7), X(33), 'rgba(110,122,135,.8)', small ? 1.6 : 2.4);
    const cw = small ? (tiny ? 6 : 13) : tiny ? 9 : 22, ch = small ? 7 : 12;
    for (const k of KS) {
      const x = X(k), v = o.one ? (k === 20 ? 1 : 0) : o.f ? o.f(k) : M.mixAt(k - 20, dk, f), y = Y(clamp(v, 0, 1)), q = (k - 20) / 12;
      pen.box(g, x - (small ? 1.6 : 2.6), top, small ? 3.2 : 5.2, base - top, 2, '#5b6673');
      if (v > .015) pen.box(g, x - (small ? 1.6 : 2.6), y, small ? 3.2 : 5.2, base - y, 2, kc(q));
      g.save(); g.shadowColor = 'rgba(20,30,50,.4)'; g.shadowBlur = small ? 2 : 4; g.shadowOffsetY = 1.4; pen.box(g, x - cw / 2, y - ch / 2, cw, ch, small ? 2 : 3, '#fdfdfe'); g.restore();
      pen.box(g, x - cw / 2 + 1.4, y - (small ? 1.1 : 1.8), cw - 2.8, small ? 2.2 : 3.6, 1, kc(q));
    }
    if (tiny) return B;
    say(g, '긴 파장', R.x + (small ? 9 : 24), R.y + R.h - (small ? 9 : 17), px, {al: 'left', c: kc(-1), w: 600}); say(g, '짧은 파장', R.x + R.w - (small ? 9 : 24), R.y + R.h - (small ? 9 : 17), px, {al: 'right', c: kc(1), w: 600});
    if (o.dk !== 0) {
      const y = R.y + (small ? 13 : 25); if (o.mute) return B; pen.span(g, X(20), y, X(20 + dk), y, DK, small ? 2.4 : 4, small ? 4 : 7);
      pen.chip(g, `Δk ${trim(dk, 1)}`, X(20) - (small ? 7 : 14), y, small ? 13 : 16, {al: 'right', c: DKT, W: w});
    }
    if (o.t) say(g, o.t, R.x + (small ? 9 : 30), R.y + (small ? 13 : 25), px, {al: 'left', c: C.ink, w: 600});
    return B;
  };
  /* 다 더한 묶음. R 안에 ±L nm */
  const packet = (g, m, R, dk, f, o = {}) => {
    const {small, w} = m, L = o.L || 2.4, tiny = R.w < 200, cx = R.x + R.w / 2, z = (R.w / 2 - (small ? 5 : 14)) / L, X = v => cx + v * z, yc = R.y + R.h * (o.c || .52), am = R.h * (o.am || .37), px = small ? 13 : 15, dx = M.width(dk, f);
    card(g, R.x, R.y, R.w, R.h);
    pen.line(g, [[X(-L), yc], [X(L), yc]], '#d8dfe7', 1.3);
    if (o.dx !== 0) { g.fillStyle = 'rgba(35,96,196,.13)'; g.fillRect(X(-dx), R.y + (small ? 3 : 8), dx * 2 * z, R.h - (small ? 6 : 16)); }
    if (o.ghost) for (const q of [-1, 1]) wave(g, x => yc - q * am * M.env((x - cx) / z, o.ghost, 0), X(-L), X(L), 'rgba(110,122,135,.75)', small ? 1.5 : 2.2);
    const up = [], dn = [], n = 260; for (let i = 0; i <= n; i++) { const v = -L + 2 * L * i / n, e = abs(M.env(v, dk, f)); up.push([X(v), yc - am * e]); dn.push([X(v), yc + am * e]); }
    pen.area(g, [...up, ...dn.reverse()], 'rgba(35,96,196,.1)');
    wave(g, x => { const v = (x - cx) / z; return yc - am * M.env(v, dk, f) * cos(M.K0 * v); }, X(-L), X(L), DX, small ? 1.7 : tiny ? 2 : 2.6, tiny ? 420 : 900);
    if (o.goal) for (const q of [-1, 1]) pen.line(g, [[X(q * o.goal), R.y + (small ? 4 : 10)], [X(q * o.goal), R.y + R.h - (small ? 4 : 10)]], OK, small ? 2 : 3.2, [6, 5]);
    if (o.goal) pen.chip(g, `목표 ${trim(o.goal, 2)} nm`, X(o.goal) + (small ? 6 : 12), R.y + (small ? 33 : 58), small ? 13 : 16, {al: 'left', c: OK, W: w});
    if (o.dx !== 0) {
      const y = R.y + (small ? 13 : 25); pen.span(g, X(0), y, X(dx), y, DX, small ? 2.4 : 4, small ? 4 : 7);
      if (o.say !== 0) pen.chip(g, `Δx ${nm3(dx)} nm`, X(0) - (small ? 7 : 14), y, small ? 13 : 16, {al: 'right', c: DX, W: w});
    }
    if (!tiny && !o.bare) for (const v of [-2, -1, 1, 2]) { pen.line(g, [[X(v), R.y + R.h - (small ? 16 : 28)], [X(v), R.y + R.h - (small ? 19 : 33)]], '#aeb8c4', 1.4); say(g, `${num(abs(v))} nm`, X(v), R.y + R.h - (small ? 8 : 16), small ? 13 : 14); }
    return {X, yc, z};
  };
  /* Δx 와 Δp 의 자리: 굽은 선 아래로는 못 간다 */
  const chart = (g, m, R, s, o = {}) => {
    const {small, w} = m, l = R.x + (small ? 25 : 46), b = R.y + R.h - (small ? 25 : 44), t = R.y + (small ? 23 : 44), r = R.x + R.w - (small ? 10 : 24), px = small ? 13 : 15, X = v => l + (r - l) * v / 1.05, Y = p => b - (b - t) * p / 4.9, lim = v => M.momentum(1 / (2 * v));
    card(g, R.x, R.y, R.w, R.h);
    const P = []; for (let v = 1.05; v > .1076; v *= .97) P.push([X(v), Y(lim(v))]);
    pen.area(g, [[X(1.05), b], ...P, [l, t], [l, b]], '#e7eaef'); pen.line(g, P, '#8a96a3', small ? 2 : 3);
    pen.line(g, [[l, t - 6], [l, b], [r, b]], '#8a96a3', 1.7);
    say(g, small ? 'Δp' : 'Δp (운동량의 퍼짐)', R.x + (small ? 6 : 16), R.y + (small ? 11 : 22), px, {al: 'left', c: DP, w: 600}); say(g, small ? 'Δx' : 'Δx (폭)', r, R.y + R.h - (small ? 10 : 18), px, {al: 'right', c: DX, w: 600});
    const q = M.product(s.f), v = M.width(s.K, s.f), p = M.momentum(s.K), box = (v, p, c, e, d) => { g.fillStyle = c; g.fillRect(l, Y(p), X(v) - l, b - Y(p)); pen.line(g, [[l, Y(p)], [X(v), Y(p)], [X(v), b]], e, small ? 1.6 : 2.4, d); };
    if (o.ghost && abs(o.ghost - s.K) > .01) box(M.width(o.ghost), M.momentum(o.ghost), 'rgba(110,122,135,.16)', 'rgba(110,122,135,.9)', [5, 4]);
    box(v, p, 'rgba(31,127,76,.24)', OK); pen.dot(g, X(v), Y(p), small ? 4.6 : 7.5, OK);
    pen.chip(g, small ? `${num(q, 2)}ħ` : `넓이 ${num(q, 2)}ħ`, min(X(v) + (small ? 8 : 14), r - (small ? 40 : 92)), Y(p) - (small ? 8 : 14), small ? 13 : 16, {al: 'left', c: OK, W: w});
    say(g, '회색은 못 가는 곳', R.x + (small ? 8 : 18), R.y + R.h - (small ? 10 : 18), px, {al: 'left', c: '#5f6b78'});
  };
  /* 1-5. 파수 자를 운동량 자로 바꿔 읽기 */
  const ruler = (g, w, h, m) => {
    room(g, w, h, m);
    const {b, small} = m, s = {...m.s, K: m.mem.K ?? m.s.K}, R = area(m), gap = small ? 7 : 18, lw = R.W * (small ? .53 : .56), x = R.x0, y = R.y0, H = R.H, l = x + (small ? 9 : 26), r = x + lw - (small ? 9 : 26), X = k => l + (r - l) * (k - 7) / 26, yr = y + H * (small ? .54 : .5), hr = small ? 45 : 80, top = y + (small ? 26 : 56), px = small ? 13 : 15;
    card(g, x, y, lw, H);
    const Y = v => yr - (yr - top) * v, bell = Array.from({length: 121}, (_, i) => { const k = 7 + 26 * i / 120; return [X(k), Y(M.mixAt(k - 20, s.K, s.f) ** 2)]; });
    pen.area(g, [[X(7), yr], ...bell, [X(33), yr]], 'rgba(217,100,12,.18)'); pen.line(g, bell, DK, small ? 2.2 : 3.4);
    /* 눈금이 둘인 나무 자 */
    g.save(); g.shadowColor = 'rgba(70,50,20,.28)'; g.shadowBlur = 7; g.shadowOffsetY = 2; const c = g.createLinearGradient(0, yr, 0, yr + hr); c.addColorStop(0, '#f4dcae'); c.addColorStop(1, '#e6c388'); pen.box(g, x + (small ? 4 : 12), yr, lw - (small ? 8 : 24), hr, small ? 4 : 7, c); g.restore();
    for (let k = 8; k <= 32; k++) { const L = k % 5 ? .1 : .2; pen.line(g, [[X(k), yr], [X(k), yr + hr * L]], '#7b5a2e', 1.3); if (k % 10 === 0 || (!small && k % 5 === 0)) say(g, `${k}`, X(k), yr + hr * .33, px, {c: DKT, w: 600}); }
    const ph = 1e-24 / M.HB * 1e-9; for (let p = .8; p <= 3.45; p += .1) { const k = p * ph, i = round(p * 10); if (k < 7.4 || k > 32.6) continue; pen.line(g, [[X(k), yr + hr], [X(k), yr + hr * (i % 5 ? .9 : .8)]], '#7b5a2e', 1.3); if (i % 10 === 0 || (!small && i % 5 === 0)) say(g, trim(p, 1), X(k), yr + hr * .67, px, {c: DP, w: 600}); }
    const a = X(20), d = X(20 + s.K);
    pen.line(g, [[d, Y(M.mixAt(s.K, s.K, s.f) ** 2)], [d, yr + hr + (small ? 10 : 26)]], 'rgba(80,60,30,.55)', 1.5, [4, 4]); pen.line(g, [[a, Y(1)], [a, yr + hr + (small ? 10 : 26)]], 'rgba(80,60,30,.55)', 1.5, [4, 4]);
    const y1 = y + (small ? 13 : 30), y2 = yr + hr + (small ? 11 : 28); pen.span(g, a, y1, d, y1, DK, small ? 2.4 : 4, small ? 4 : 7); pen.span(g, a, y2, d, y2, DP, small ? 2.4 : 4, small ? 4 : 7);
    pen.chip(g, `Δk ${trim(s.K, 1)}`, a - (small ? 7 : 14), y1, small ? 13 : 16, {al: 'right', c: DKT, W: w}); pen.chip(g, `Δp ${num(M.momentum(s.K), 1)}`, a - (small ? 7 : 14), y2, small ? 13 : 16, {al: 'right', c: DP, W: w});
    if (small) sup(g, ['Δp: 10', '−25', ' kg·m/s'], x + lw / 2, y + H - 10, 13); else { say(g, '윗눈금: 파수 k (1/nm)', x + lw / 2, y + H - 46, 14, {c: DKT}); sup(g, ['아랫눈금: 운동량 p (10', '−24', ' kg·m/s), Δp는 10', '−25', ' kg·m/s'], x + lw / 2, y + H - 21, 14, {c: DP}); }
    chart(g, m, {x: x + lw + gap, y, w: R.W - lw - gap, h: H}, s, {ghost: b.K});
  };
  /* 1-4. 섞는 모양 셋 */
  const shapes = (g, w, h, m) => {
    room(g, w, h, m);
    /* 섞는 폭 dk 가 숨 쉬듯 바뀌어도 아래의 곱은 모양마다 그대로다 */
    const {small} = m, dk = m.mem.K ?? 2, R = area(m), gap = small ? 6 : 16, cw = (R.W - gap * 2) / 3, H = R.H, hb = small ? 24 : 44, h1 = (H - hb) * .46, h2 = H - hb - h1 - (small ? 5 : 12);
    ['종 모양', '세모 모양', '두 산 모양'].forEach((t, i) => {
      const x = R.x0 + i * (cw + gap), y = R.y0;
      mixer(g, m, {x, y, w: cw, h: h1}, dk, i, {mute: 1});
      const l = x + (small ? 12 : 34), r = x + cw - (small ? 12 : 34), B = boardGeo(m, {x, y, w: cw, h: h1}); pen.line(g, Array.from({length: 101}, (_, j) => { const k = 7 + 26 * j / 100; return [l + (r - l) * j / 100, B.Y(min(1.02, M.mixAt(k - 20, dk, i)))]; }), 'rgba(50,60,72,.65)', small ? 1.4 : 2);
      say(g, t, x + cw / 2, y + (small ? 13 : 24), small ? 13 : 17, {c: C.ink, w: 600});
      packet(g, m, {x, y: y + h1 + (small ? 5 : 12), w: cw, h: h2}, dk, i, {L: 1.5, bare: 1, say: 0});
      pen.text(g, small ? num(M.product(i), 2) : `Δx·Δk = ${num(M.product(i), 2)}`, x + cw / 2, y + H - (small ? 10 : 17), small ? 17 : 23, {halo: 0, w: 600, c: i ? C.soft : OK});
      if (!i) { g.beginPath(); g.roundRect(x - 2, y - 2, cw + 4, H + (small ? 2 : 6), small ? 9 : 14); g.strokeStyle = OK; g.lineWidth = small ? 2 : 3; g.setLineDash([]); g.stroke(); }
    });
  };
  /* 문제: 물결을 가위로 잘라 내기 */
  const scissors = (g, x, y, s, a) => {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.setLineDash([]);
    for (const q of [-1, 1]) { g.save(); g.rotate(q * .24); pen.area(g, [[0, -3], [0, 4], [50, 1], [50, -1]], q < 0 ? '#b7c2cd' : '#98a5b2'); pen.line(g, [[0, 0], [-20, q * 3]], '#8593a1', 5); g.beginPath(); g.ellipse(-32, q * 6, 13, 9, q * .3, 0, 7); g.strokeStyle = '#d2453a'; g.lineWidth = 5.5; g.stroke(); g.restore(); }
    pen.dot(g, 0, 0, 3.4, '#5c6975'); g.restore();
  };
  const snip = (g, w, h, m, show) => {
    room(g, w, h, m);
    /* 답: 가위가 안쪽으로 들어올수록 남은 물결 n 번이 줄고 섞인 파장은 늘어난다 */
    const N = show && !still ? key(clock(m), [[0, 7], [.8, 7], [3.6, 3], [7.6, 3], [8.6, 7]]) : 3;
    const {small, fs} = m, R = area(m), gap = small ? 7 : 16, rh = (R.H - gap) / 2, cw = R.W * (small ? .36 : .36), lw = R.W - cw - gap;
    [0, 1].forEach(i => {
      const y = R.y0 + i * (rh + gap), yc = y + rh * .58, cx = R.x0 + lw / 2, L = small ? 21 : 38, am = rh * .24, k = TAU / L, T = N / 2 * L;
      card(g, R.x0, y, lw, rh);
      pen.line(g, [[R.x0 + 8, yc], [R.x0 + lw - 8, yc]], '#dfe5ec', 1.3);
      if (i) {
        wave(g, x => yc - am * cos(k * (x - cx)), R.x0 + 8, R.x0 + lw - 8, 'rgba(120,132,145,.25)', small ? 1.4 : 2, 500);
        wave(g, x => yc - am * cos(k * (x - cx)), cx - T, cx + T, DX, small ? 2.2 : 3.6, 200);
        for (const q of [-1, 1]) pen.line(g, [[cx + q * T, yc - am * 1.4], [cx + q * T, yc + am * 1.4]], '#d2453a', small ? 1.6 : 2.4, [5, 4]);
        scissors(g, cx + T + (small ? 13 : 28), yc + am * 1.02, small ? .5 : .95, -PI * .72);
      } else wave(g, x => yc - am * cos(k * (x - cx)), R.x0 + 8, R.x0 + lw - 8, DX, small ? 2 : 3.2, 500);
      say(g, i ? (N > 3.02 ? '짧게 잘라 내는 중' : '세 번만 남기고 잘랐어요') : '끝없이 이어진 물결', R.x0 + (small ? 8 : 16), y + (small ? 13 : 23), small ? 13 : 16, {al: 'left', c: C.ink, w: 600});
      const B = {x: R.x0 + lw + gap, y, w: cw, h: rh};
      if (i && !show) { card(g, B.x, B.y, B.w, B.h); pen.text(g, '?', B.x + B.w / 2, B.y + B.h / 2, small ? 40 : 68, {halo: 0, w: 700, c: DKT}); } else { mixer(g, m, B, 1, 0, i ? {dk: 0, f: k => M.cut(k, N)} : {dk: 0, one: 1}); say(g, i ? '섞인 파장' : '파장 하나', B.x + B.w / 2, B.y + (small ? 13 : 23), small ? 13 : 16, {c: C.ink, w: 600}); }
    });
    return fs;
  };
  /* 문제: 아주 짧은 레이저를 프리즘에 */
  const SPEC = [[.0, [214, 50, 42]], [.25, [234, 92, 34]], [.5, [240, 146, 40]], [.75, [226, 192, 46]], [1, [98, 176, 62]]];
  const laser = (g, w, h, m, show) => {
    room(g, w, h, m, '#e9eef6', '#f7f6fb');
    const {small, fs} = m, R = area(m), gap = small ? 6 : 14, rh = (R.H - gap) / 2;
    [0, 1].forEach(i => {
      const y = R.y0 + i * (rh + gap), yc = y + rh * (small ? .5 : .48), x = R.x0, W = R.W, z = small ? .5 : 1, bw = 118 * z, px = x + W * .56, ph = rh * .3, X1 = x + W - (small ? 26 : 60);
      card(g, x, y, W, rh, '#fcfcfe');
      const c = g.createLinearGradient(0, yc - 26 * z, 0, yc + 26 * z); c.addColorStop(0, '#6b7988'); c.addColorStop(1, '#394552'); pen.box(g, x + 14 * z, yc - 24 * z, bw, 48 * z, 7 * z, c); pen.box(g, x + 14 * z + bw, yc - 9 * z, 12 * z, 18 * z, 2, '#2b3540'); pen.dot(g, x + 34 * z, yc - 9 * z, 4.5 * z, '#6fe08a');
      const a = x + 14 * z + bw + 12 * z, e = px - ph * .42, L = small ? 5 : 9, o = '240,140,36';
      const T = 3.2, u = still ? .3 : (m.t % T) / T;
      if (!i) wave(g, X => yc - (small ? 5 : 9) * sin((X - m.t * 60) / L * TAU / 2), a, e, `rgb(${o})`, small ? 1.8 : 3, 400);
      else { pen.line(g, [[a, yc], [e, yc]], `rgba(${o},.22)`, small ? 1.4 : 2); const p = a + (e - a) * clamp(u / .55, 0, 1), sg = small ? 7 : 12; if (u < .62) wave(g, X => yc - (small ? 11 : 20) * exp(-(((X - p) / sg) ** 2)) * cos((X - p) / L * TAU / 2), max(a, p - sg * 3), min(e + 4, p + sg * 3) + .1, `rgb(${o})`, small ? 1.8 : 3, 120); }
      /* 프리즘: 꼭짓점이 위. 짧은 파장이 밑변 쪽으로 더 꺾인다 */
      const tip = [px, yc - ph * 1.15], bl = [px - ph * 1.05, yc + ph * .75], br = [px + ph * 1.05, yc + ph * .75], fan = q => yc + rh * mix(.12, .34, q), out = [px + ph * .5, yc + ph * .02];
      const list = i ? (show ? SPEC : []) : [[.5, SPEC[2][1]]];
      if (i && show) for (let j = 0; j < 40; j++) { const q = j / 40, n = min(3, floor(q * 4)), f = q * 4 - n, cc = SPEC[n][1].map((v, d) => round(mix(v, SPEC[n + 1][1][d], f))); pen.area(g, [[out[0], out[1]], [X1, fan(q)], [X1, fan(q + .027)]], `rgba(${cc},.75)`); pen.box(g, X1, fan(q), small ? 9 : 18, max(1, fan(.026) - fan(0) + .6), 0, `rgb(${cc})`); }
      else for (const [q, cc] of list) { pen.line(g, [out, [X1, fan(q)]], `rgba(${cc},.85)`, small ? 2.4 : 4); pen.dot(g, X1 + (small ? 3 : 6), fan(q), small ? 4 : 7, `rgb(${cc})`); }
      pen.line(g, [[e, yc], out], `rgba(${o},.6)`, small ? 2 : 3.4);
      pen.area(g, [tip, br, bl], 'rgba(150,196,232,.42)'); pen.line(g, [tip, br, bl, tip], '#7fa6c6', small ? 1.6 : 2.6);
      pen.box(g, X1 + (small ? 9 : 18), y + rh * .16, small ? 4 : 7, rh * .74, 2, '#8c99a6');
      if (i && !show) pen.text(g, '?', X1 - (small ? 18 : 40), yc + rh * .16, small ? 34 : 58, {halo: 0, w: 700, c: DKT});
      say(g, i ? (small ? '5 fs만 번쩍' : '5 fs만 번쩍이는 레이저') : (small ? '켜 둔 레이저' : '계속 켜 둔 레이저'), x + (small ? 8 : 16), y + (small ? 12 : 22), small ? 13 : 16, {al: 'left', c: C.ink, w: 600});
      if (!small || i === 0 || show) pen.chip(g, i ? (show ? '빨강부터 초록까지' : '무슨 색일까요?') : '주황 한 줄', X1 - (small ? 4 : 8), y + (small ? 13 : 23), small ? 13 : 15, {al: 'right', c: C.ink, W: w});
    });
    return fs;
  };

  /* 장면에만 쓰는, 저절로 바뀌는 섞는 폭. 손잡이나 막대를 만진 뒤에는 null 이라 지금 값을 따른다 */
  const swell = m => {
    const {s, b, ui, mem} = m;
    if (still || mem.own || m.hold || m.task) return null;
    if (ui.shapes) return key(clock(m), [[0, 1.2], [.5, 1.2], [2, 2], [6.4, 2], [7.5, 3.2], [7.9, 3.2], [9, 1.2]]);
    return ui.mix || ui.ruler ? b.K * (s.K / b.K) ** key(clock(m), GROW) : null;
  };
  const split = m => { const R = area(m), gap = m.small ? 6 : 14, wide = !m.small && R.W > 700, cw = wide && !m.ui.solo ? R.W * .33 : 0, W = R.W - (cw ? cw + gap : 0), h1 = (R.H - gap) * (m.small ? .46 : .47); return {A: {x: R.x0, y: R.y0, w: W, h: h1}, B: {x: R.x0, y: R.y0 + h1 + gap, w: W, h: R.H - h1 - gap}, C: cw && {x: R.x0 + W + gap, y: R.y0, w: cw, h: R.H}}; };
  const gather = {
    k: '모으기', nick: '물결을 한곳에 모으기', s: {K: 4, f: 0}, b: {K: 1, f: 0}, act: 'K', cols: '1.05fr 1.15fr 1.1fr',
    n: {
      K: {i: 1, at: [0, 0], n: '섞은 파수의 폭 Δk', u: '/nm', d: 1, fmt: v => trim(v, 1), min: .5, max: 4, step: .1, x0: .4, c: DK, t: DKT},
      f: {i: 1, at: [0, 1], n: '섞는 모양', opts: ['종', '세모', '두 산'], c: KIND, tag: () => ''},
      P: {at: [1, 0], n: '운동량의 퍼짐 Δp', u: '×10⁻²⁵ kg·m/s', d: 1, c: DP, f: s => M.momentum(s.K), e: s => `ħ × ${tint(DKT, trim(s.K, 1) + ' /nm')}`},
      X: {at: [1, 1], n: '파동이 모인 폭 Δx', u: 'nm', d: 2, fmt: v => trim(v, v < .2 ? 3 : 2), c: DX, f: s => M.width(s.K, s.f), hi: () => 1.05, e: s => `${tint(KIND, trim(M.product(s.f), 2))} ÷ ${tint(DKT, trim(s.K, 1) + ' /nm')}`},
      Q: {at: [2, .5], n: '두 폭의 곱 Δx·Δp', u: 'ħ', d: 2, c: OK, f: s => M.product(s.f), tag: (s, b) => (s.f === b.f && s.K !== b.K ? '그대로' : s.f ? '' : '가장 작아요'), hi: () => 1, e: s => (s.f ? '½ħ보다 커요' : '더 줄일 수 없는 값이에요')},
    },
    l: [['K', 'P', '파수에 ħ를 곱하면'], ['K', 'X'], ['f', 'X', '넓게 섞을수록 좁게'], ['P', 'Q'], ['X', 'Q']],
    steps: [
      {
        k: '예상', h: '손뼉 소리 「짝」은<br>어떤 음일까요?', p: '피리는 「라」 음을 길게 내요. 손뼉 소리도 악보에 음으로 적을 수 있을까요? 두 소리를 직접 들어 보세요.',
        s: {K: 1, f: 0}, show: [], lit: [], fix: 1, ui: {snd: 1}, ask: ['낮은 음 하나이다', '높은 음 하나이다', '여러 음이 섞여 있다'],
        a: {h: '짧은 소리일수록<br>여러 음이 섞여 있어요', show: [], ui: {snd: 2}, p: ['낮은 음도 들어 있어요. 그런데 높은 음까지 한꺼번에 들어 있어서 어느 한 음이라고 말할 수 없어요.', '높은 음도 들어 있어요. 그런데 낮은 음까지 한꺼번에 들어 있어서 어느 한 음이라고 말할 수 없어요.', '맞아요. 온갖 음이 한순간에 함께 나요. 그래서 악보에도 음 높이 없이 ×로 적어요.']},
        go: '왜 섞여 있을까요?',
      },
      {
        k: '더하기', h: '파장이 조금씩 다른 물결은<br>한곳에서만 마루가 맞아요', p: '물결 하나는 끝없이 이어져서 어디 있다고 말할 수 없어요. 여럿을 더하면 가운데에서는 마루끼리 쌓이고, 다른 곳에서는 마루와 골이 서로 지워요. 이렇게 모인 것을 <b>파동 묶음</b>이라고 해요.',
        s: {K: 1, f: 0}, show: [], lit: [], fix: 1, ui: {stack: 1},
      },
      {
        k: '넓히기', h: '4배 넓게 섞으면<br>4분의 1 폭으로 모여요', p: '파장이 짧을수록 커지는 2π ÷ 파장을 <b>파수 k</b>라고 해요. 섞은 파수의 폭이 1에서 4로 넓어지면 묶음은 0.5 nm에서 0.125 nm로 좁아져요. 회색이 처음 모습이에요.',
        s: {K: 4, f: 0}, b: {K: 1, f: 0}, show: ['X'], lit: ['K', 'X'], fix: 1, ui: {mix: 1, solo: 1, ghost: 1},
      },
      {
        k: '모양', h: '종 모양으로 섞을 때<br>가장 알뜰하게 모여요', p: '섞은 폭은 셋 다 2로 같아요. 두 폭을 곱한 값은 종 모양일 때 0.5이고, 다른 모양으로 섞으면 더 커져요. 어떻게 섞어도 0.5보다 작아지지 않아요.',
        s: {K: 2, f: 0}, b: {K: 2, f: 0}, act: 'f', show: ['X'], lit: ['f', 'X'], fix: 1, ui: {shapes: 1},
      },
      {
        k: '운동량', h: '파수에 ħ를 곱하면<br>전자의 운동량이에요', p: '전자의 운동량은 p = ħk이고, ħ는 플랑크 상수를 2π로 나눈 값이에요. 자의 아랫눈금으로 읽으면 <b>Δx·Δp ≥ ½ħ</b>, 불확정성 원리예요. 좁고 높은 네모와 넓고 낮은 네모의 넓이가 같지요.',
        s: {K: 4, f: 0}, b: {K: 1, f: 0}, lit: ['K', 'P', 'X', 'Q'], fix: 1, ui: {ruler: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `Δk ${trim(s.K, 1)}로 섞으면<br>${nm3(M.width(s.K, s.f))} nm에 모여요`, p: ({s}) => `믹서의 주황 손잡이를 끌어 섞는 폭을 바꿔 보세요. 섞는 모양도 바꿀 수 있어요. ${s.f ? '이 모양의 곱은 ½보다 커요.' : '종 모양일 때는 곱이 늘 ½이에요.'} <b>Δx·Δk ≥ ½</b>`,
        s: {K: 2, f: 0}, b: {K: 1, f: 0}, ui: {mix: 1, grip: 1, ghost: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전자를 폭 0.2 nm로<br>모아 보세요', p: '종 모양으로 섞으면 Δx·Δk = 0.5예요. 섞을 파수의 폭을 계산해서 막대를 맞추고 확인을 누르세요.',
            s: {K: 1, f: 0}, b: {K: 1, f: 0}, show: [], fix: ['f'], ui: {mix: 1, solo: 1, goal: .2}, btn: '확인', after: {goal: .2},
            ok: ({s}) => abs(s.K - 2.5) < .06, yes: '맞았어요.<br>2.5 /nm예요', yp: '0.5 ÷ 0.2 = 2.5예요. 이 전자의 운동량은 적어도 1.055 × 10⁻³⁴ × 2.5 × 10⁹ = 2.6 × 10⁻²⁵ kg·m/s만큼 퍼져 있어요.',
            no: ({s}) => (s.K < 2.5 ? `폭이 ${trim(M.width(s.K), 2)} nm로 아직 넓어요. 더 넓게 섞어 보세요.` : `폭이 ${trim(M.width(s.K), 3)} nm로 너무 좁아요. 조금 덜 섞어 보세요.`),
          },
          {
            h: '물결을 세 번만 남기고 자르면<br>파장은 여전히 하나일까요?', p: '위의 물결은 파장이 하나뿐이고 끝없이 이어져요. 아래는 그 물결에서 가운데만 가위로 잘라 냈어요.',
            s: {K: 1, f: 0}, b: {K: 1, f: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {snip: 1}, after: {snip: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['그대로 하나이다', '여러 파장이 섞여 있다', '파장이 아예 없어진다'], ok: 1,
            yes: '맞았어요.<br>여러 파장이 섞여 있어요', yp: '잘린 바깥이 평평하려면 다른 파장의 물결이 그곳을 지워 주어야 해요. 짧게 자르는 것과 여러 파장을 섞는 것은 같은 일이에요. 손뼉 소리도 그래서 음이 하나가 아니에요.',
            why: ['남은 세 번의 간격만 본 답이에요. 파장이 하나뿐인 물결은 바깥에서도 끝없이 이어져야 해요.', '', '가운데에는 물결이 남아 있어요. 원래 파장도 그 안에 가장 많이 들어 있어요.'],
          },
          {
            h: '1000조분의 5초만 번쩍이는<br>레이저를 프리즘에 비추면?', p: '계속 켜 둔 주황 레이저는 프리즘을 지나도 한 줄이에요. 아래는 같은 주황을 아주 짧게 모은 레이저예요. 1000조분의 1초를 1 fs라고 써요.',
            s: {K: 1, f: 0}, b: {K: 1, f: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {laser: 1}, after: {laser: 2}, ask: ['주황 한 줄이다', '여러 색으로 갈라진다', '아무 빛도 안 나온다'], ok: 1,
            yes: '맞았어요.<br>여러 색으로 갈라져요', yp: '빛도 짧게 모으려면 파장을 넓게 섞어야 해요. 5 fs 레이저에는 약 100 nm 폭에 걸친 색이 섞여 있어서, 주황을 가운데로 빨강부터 초록까지 펼쳐져요. 색의 폭은 조금 과장했어요.',
            why: ['오래 켜 둔 레이저라면 맞아요. 짧은 순간에 모으려면 무엇이 필요했나요?', '', '프리즘은 빛을 없애지 않아요. 파장마다 다르게 꺾을 뿐이에요.'],
          },
        ],
      },
    ],
    enter(m) { Object.assign(m.mem, {own: 0, t0: 0}); },
    touch(m) { m.mem.own = 1; },
    /* 저절로 움직이던 손잡이를 잡으면 그 폭에서 이어서 끈다 */
    grab(m, id) { if (id !== 'K') return; const K = clamp(round((m.mem.K ?? m.s.K) * 10) / 10, .5, 4); m.mem.own = 1; if (K !== m.s.K) m.set({K}, 'K'); },
    tick(m, e) { const q = m.mem, K = swell(m); q.K = K == null ? m.s.K : q.K == null || abs(K - q.K) < .004 ? K : mix(q.K, K, 1 - exp(-e * 9)); },
    knobs(m) {
      if (m.ui.snd) return halls(m).map(K => ({id: K.id, x: K.bx, y: K.by, w: m.small ? 34 : 46, h: m.small ? 15 : 20}));
      if (!m.ui.grip) return [];
      const S = split(m), B = boardGeo(m, S.A);
      return [{id: 'K', x: B.X(20 + (m.mem.K ?? m.s.K)), y: S.A.y + (m.small ? 13 : 25), r: 34}];
    },
    pull(m, id, x) { if (id !== 'K') return; const B = boardGeo(m, split(m).A); m.set({K: clamp(round(((x - B.X(20)) / (B.X(21) - B.X(20))) * 10) / 10, .5, 4)}, 'K'); },
    drop(m, id) { if (id.startsWith('snd')) play(+id[3]); },
    draw(g, w, h, m) {
      const {b, ui, small} = m, s = {...m.s, K: m.mem.K ?? m.s.K};
      if (ui.snd) return sounds(g, w, h, m, ui.snd > 1);
      if (ui.stack) return stack(g, w, h, m);
      if (ui.shapes) return shapes(g, w, h, m);
      if (ui.ruler) return ruler(g, w, h, m);
      if (ui.snip) return snip(g, w, h, m, ui.snip > 1);
      if (ui.laser) return laser(g, w, h, m, ui.laser > 1);
      room(g, w, h, m);
      const S = split(m), gh = ui.ghost && (abs(b.K - s.K) > .02 || s.f) ? b.K : 0;
      mixer(g, m, S.A, s.K, round(s.f), {ghost: gh, t: small ? '' : '섞기'});
      packet(g, m, S.B, s.K, round(s.f), {ghost: gh, goal: ui.goal, say: ui.goal && !(m.show === null) ? 0 : 1});
      if (!small) say(g, '더한 모습', S.B.x + 30, S.B.y + 25, 15, {al: 'left', c: C.ink, w: 600});
      if (S.C) chart(g, m, S.C, s, {ghost: b.K});
      for (const k of gather.knobs(m)) pen.knob(g, k.x, k.y, DK, 'x', m.hot === k.id || m.hold === k.id, small ? 10 : 13);
    },
  };

  /* ── 2-1. 묶음과 속 물결의 달리기 ── */
  const flag = (g, x, y, s, c, t) => { pen.line(g, [[x, y], [x, y - 44 * s]], '#5d6974', 3 * s); const q = still ? 0 : sin(t * 5) * 2 * s; pen.area(g, [[x, y - 44 * s], [x + 26 * s, y - 37 * s + q], [x, y - 28 * s]], c); };
  const surf = (g, x, y, s, a, c) => {   // 물결의 마루에 올라탄 사람
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
    pen.box(g, -20, -5, 40, 5, 2.5, '#f3f6fa'); pen.box(g, -20, -2.6, 40, 2.6, 1.3, c);
    pen.line(g, [[-7, -5], [-5, -15], [1, -23]], '#34506e', 4.6); pen.line(g, [[8, -5], [7, -15], [1, -23]], '#34506e', 4.6);
    pen.line(g, [[1, -23], [3, -36]], c, 7); pen.line(g, [[3, -34], [15, -29]], '#efc39c', 3.2); pen.line(g, [[3, -34], [-10, -30]], '#efc39c', 3.2); pen.dot(g, 4.5, -43, 5.4, '#efc39c'); g.beginPath(); g.arc(4.5, -44, 5.6, PI, 0); g.fillStyle = '#4b3526'; g.fill();
    g.restore();
  };
  const race = (g, w, h, m, go) => {
    room(g, w, h, m, '#dff0fa', '#f6fbfe');
    const {small, fs} = m, R = area(m), l = R.x0 + (small ? 52 : 126), r = R.x1 - (small ? 26 : 50), X = v => l + (r - l) * v / 10, u = X(1) - X(0), yc = R.y0 + R.H * (small ? .48 : .46), am = R.H * (small ? .13 : .14), T = 7.4, q = !go ? 0 : still ? 1 : clamp((m.t % T - .4) / 5, 0, 1), d = 10 * q, sg = 1, lam = 1.25;
    /* 예상: 묶음의 테두리와 깃발만 10칸을 달려 보인다. 속의 물결은 감춘다(어떻게 가는지가 물음이다). ride 테두리가 간 칸, veil 물결을 감춘 정도, fade 테두리의 진하기 */
    const z = go || still ? 0 : m.t % 8, ride = go || still ? d : z > 7 ? 0 : 10 * ease(clamp((z - 1.6) / 3.4, 0, 1)), veil = go || still ? 0 : z > 7 ? 1 - (z - 7) / 1 : ease(clamp((z - 1) / .6, 0, 1)), fade = go || still ? 1 : z > 7 ? z - 7 : 1 - clamp((z - 6.3) / .7, 0, 1);
    card(g, R.x0, R.y0, R.W, R.H, 'rgba(255,255,255,.82)');
    const f = v => cos(TAU * (v - d / 2) / lam), e = v => exp(-(((v - d) / sg) ** 2)), a = (R.x0 + 3 - l) / u, b = (R.x1 - 3 - l) / u, yb = yc + am * 1.6;
    /* 속 물결을 길게 이어 그린 띠 */
    g.save(); g.globalAlpha = 1 - veil;
    pen.line(g, Array.from({length: 401}, (_, i) => { const v = mix(a, b, i / 400); return [X(v), yc - am * .92 * f(v)]; }), 'rgba(47,127,208,.2)', small ? 1.5 : 2.4);
    g.restore();
    const up = [], dn = [], e0 = v => exp(-(((v - ride) / sg) ** 2)); for (let i = 0; i <= 240; i++) { const v = mix(a, b, i / 240); up.push([X(v), yc - am * e0(v)]); dn.push([X(v), yc + am * e0(v)]); }
    g.save(); g.globalAlpha = fade; pen.area(g, [...up, ...dn.reverse()], `rgba(160,58,148,${.15 + .1 * veil})`); g.restore();
    g.save(); g.globalAlpha = 1 - veil; wave(g, x => { const v = (x - l) / u; return yc - am * e(v) * f(v); }, X(a), X(b), DX, small ? 2.2 : 3.6, 520); g.restore();
    /* 칸을 센 자 */
    pen.line(g, [[X(0), yb], [X(10), yb]], '#7f8c99', small ? 2 : 3); for (let i = 0; i <= 10; i++) { pen.line(g, [[X(i), yb - (small ? 4 : 7)], [X(i), yb + (small ? 4 : 7)]], '#7f8c99', small ? 1.5 : 2.2); if (!small || i % 5 === 0) say(g, `${i}`, X(i), yb + (small ? 14 : 22), small ? 13 : 15, {w: 600}); }
    pen.line(g, [[X(0), yb], [X(0), R.y0 + R.H * .2]], 'rgba(95,107,120,.5)', 1.5, [5, 5]);
    g.save(); g.globalAlpha = fade; flag(g, X(ride), yc - am, small ? .72 : 1.25, DP, m.t); g.restore();
    g.save(); g.globalAlpha = 1 - veil; surf(g, X(d / 2), yc - am * .92, small ? .66 : 1.12, 0, DX); g.restore();
    if (veil > .02) { g.save(); g.globalAlpha = veil * fade; const y1 = yb + (small ? 32 : 52), y2 = y1 + (small ? 16 : 28); if (ride > .3) pen.arrow(g, X(0), y1, X(ride), y1, DP, small ? 3 : 5); if (ride > 9.99) pen.chip(g, '묶음 10칸', X(10) - (small ? 4 : 0), y1 - (small ? 1 : 3), fs, {al: 'right', c: DP, W: w}); pen.text(g, small ? '물결은?' : '물결은 몇 칸?', X(0), y2 + (small ? 1 : 3), fs, {al: 'left', halo: 0, c: DX, w: 600}); g.restore(); }
    const ty = R.y0 + (small ? 13 : 24);
    if (q > 0 || go) {
      const y1 = yb + (small ? 32 : 52), y2 = y1 + (small ? 16 : 28); if (d > .3) { pen.arrow(g, X(0), y1, X(d), y1, DP, small ? 3 : 5); pen.arrow(g, X(0), y2, X(d / 2), y2, DX, small ? 3 : 5); }
      if (q === 1) { pen.chip(g, '묶음 10칸', X(10) - (small ? 4 : 0), y1 - (small ? 1 : 3), fs, {al: 'right', c: DP, W: w}); pen.chip(g, '물결 5칸', X(5) + (small ? 6 : 12), y2 + (small ? 5 : 8), fs, {al: 'left', c: DX, W: w}); }
    }
    pen.chip(g, '깃발은 묶음의 꼭대기', R.x0 + (small ? 6 : 16), ty, small ? 13 : 16, {al: 'left', c: DP}); pen.chip(g, small ? '사람은 한 마루' : '사람은 물결의 한 마루', R.x0 + (small ? 160 : 210), ty, small ? 13 : 16, {al: 'left', c: DX, W: w});
    if (!small) say(g, '퍼지는 것은 잠시 빼고 그렸어요', R.x1 - 14, R.y0 + 25, 14, {al: 'right'});
  };

  /* ── 2-2. 아들자처럼: 두 물결의 마루가 맞는 자리 ── */
  const vernier = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), L1 = small ? 25 : 46, k1 = TAU / L1, k2 = k1 * 1.1, T = 7, u = still ? 4.4 : min(4.8, m.t % T), c = small ? 13 : 28, x0 = R.x0 + (small ? 42 : 96), d1 = c * u, d2 = c * 1.1 * u, d3 = c * 2.1 * u;
    const row = (small ? [.23, .48, .77] : [.23, .46, .79]).map(v => R.y0 + R.H * v), am = R.H * .062, hw = small ? 21 : 38;
    card(g, R.x0, R.y0, R.W, R.H);
    g.save(); g.beginPath(); g.roundRect(R.x0, R.y0, R.W, R.H, 12); g.clip();
    const bt = L1 * 10; for (let n = -1; n < 5; n++) { const x = x0 + d3 + n * bt, s = g.createLinearGradient(x - bt * .16, 0, x + bt * .16, 0); s.addColorStop(0, 'rgba(160,58,148,0)'); s.addColorStop(.5, 'rgba(160,58,148,.2)'); s.addColorStop(1, 'rgba(160,58,148,0)'); g.fillStyle = s; g.fillRect(x - bt * .16, R.y0, bt * .32, R.H); }
    const A = x => cos(k1 * (x - x0 - d1)), B = x => cos(k2 * (x - x0 - d2));
    [[row[0], L1, d1, '#f3dcb1', '#7b5a2e', kc(-.8)], [row[1], L1 / 1.1, d2, '#dfe6ee', '#55636f', kc(.6)]].forEach(([y, L, d, bg, tk, col], i) => {
      pen.box(g, R.x0 - 4, y - hw / 2, R.W + 8, hw, 0, bg);
      for (let n = -60; n < 60; n++) { const x = x0 + d + n * L; if (x < R.x0 - 4 || x > R.x1 + 4) continue; pen.line(g, i ? [[x, y - hw / 2], [x, y - hw * .12]] : [[x, y + hw / 2], [x, y + hw * .12]], tk, small ? 1.6 : 2.4); }
      wave(g, x => y + (i ? hw * .16 : -hw * .16) - am * .62 * (i ? B(x) : A(x)), R.x0, R.x1, col, small ? 1.6 : 2.6, 520);
    });
    pen.line(g, [[R.x0, row[2]], [R.x1, row[2]]], '#dfe5ec', 1.3);
    wave(g, x => row[2] - am * 1.05 * (A(x) + B(x)), R.x0, R.x1, DP, small ? 2 : 3, 620);
    g.restore();
    pen.line(g, [[x0, R.y0 + (small ? 4 : 8)], [x0, R.y1 - 6]], 'rgba(95,107,120,.55)', 1.5, [5, 5]);
    [[row[0] - hw * .5 - (small ? 13 : 23), d1, kc(-.8), '긴 물결 1.0'], [row[1] + hw * .5 + (small ? 13 : 23), d2, kc(.6), '짧은 물결 1.1'], [row[2] + am * 2.2 + (small ? 7 : 15), d3, DP, '마루가 맞는 자리 2.1']].forEach(([y, d, c, t]) => {
      if (d > 4) pen.arrow(g, x0, y, x0 + d, y, c, small ? 3 : 5); pen.chip(g, t, x0 + d + (small ? 6 : 12), y, small ? 13 : 16, {al: 'left', c, W: w});
    });
    if (!small) say(g, '두 물결을 더한 모습', R.x1 - 14, row[2] - am * 2.6, 15, {al: 'right', w: 600, c: DP, halo: 4});
    return fs;
  };

  /* ── 2-3. 파장마다 다른 줄에서 달리기 ── */
  const lanes = (g, w, h, m) => {
    room(g, w, h, m);
    const {small} = m, R = area(m), T = 6.4, t = still ? 1 : ease(clamp((m.t % T - .5) / 3.6, 0, 1)), a = .1, lh = R.H * (small ? .112 : .108), yb = R.y0 + lh * 5 + (small ? 5 : 12), l = R.x0 + (small ? 30 : 62), z = (R.x1 - (small ? 12 : 30) - l) / 3.75, X = v => l + v * z, hb = R.y1 - yb, px = small ? 13 : 15;
    g.save(); g.shadowColor = 'rgba(90,50,30,.2)'; g.shadowBlur = 8; g.shadowOffsetY = 2; pen.box(g, R.x0, R.y0, R.W, lh * 5, small ? 6 : 10, '#f2d9c9'); g.restore();
    for (let i = 1; i < 5; i++) pen.line(g, [[R.x0, R.y0 + lh * i], [R.x1, R.y0 + lh * i]], '#fff', small ? 1.6 : 2.6);
    pen.line(g, [[X(0), R.y0], [X(0), R.y1 - 4]], '#fff', small ? 3 : 5); pen.line(g, [[X(0), yb], [X(0), R.y1 - 6]], 'rgba(95,107,120,.5)', 1.5, [5, 5]);
    [10, 15, 20, 25, 30].forEach((k, i) => {
      const y = R.y0 + lh * (i + .5), v = M.group(k) * 1e-3, d = v * t, c = kc((k - 20) / 10), sg = .13;
      if (d > .1) pen.arrow(g, X(0), y, X(d) - z * .22, y, c.replace(',1)', ',.35)'), small ? 3 : 6);
      wave(g, x => { const q = (x - l) / z - d; return y - lh * .4 * exp(-((q / sg) ** 2)) * cos(k * q); }, X(d - .33), X(d + .33), c, small ? 2 : 3.4, 90);
      if (!small) say(g, `${num(v, 1)}`, R.x0 + 26, y, 15, {w: 600, c: kc((k - 20) / 10)});
    });
        card(g, R.x0, yb, R.W, hb);
    const c = M.group(20) * 1e-3 * t, W = M.later(a, t), yc = yb + hb * (small ? .6 : .62), top = hb * (small ? .37 : .36), s0 = sqrt(a / W) * top, n = small ? 420 : 900;
    pen.line(g, [[X(-.2), yc], [X(3.7), yc]], '#dfe5ec', 1.3);
    const up = [], dn = []; for (let i = 0; i <= 160; i++) { const v = mix(max(-.3, c - 3.4 * W), min(3.72, c + 3.4 * W), i / 160), e = s0 * exp(-(((v - c) / (2 * W)) ** 2)); up.push([X(v), yc - e]); dn.push([X(v), yc + e]); } pen.area(g, [...up, ...dn.reverse()], 'rgba(120,130,150,.12)');
    let run = [], old = null; const A = (2 * PI * a * a) ** -.25;
    for (let i = 0; i <= n; i++) { const v = mix(-.3, 3.72, i / n), q = (M.local(v - c, t, a) - 20) / 10, b = round(clamp(q, -1, 1) * 8) / 8, e = exp(-(((v - c) / (2 * W)) ** 2)); if (e < .012) { if (run.length > 1) pen.line(g, run, kc(old), small ? 1.8 : 3); run = []; continue; } const p = [X(v), yc - top * M.psi(v, t, a)[0] / A]; if (b !== old && run.length) { run.push(p); pen.line(g, run, kc(old), small ? 1.8 : 3); run = []; } old = b; run.push(p); }
    if (run.length > 1) pen.line(g, run, kc(old), small ? 1.8 : 3);
    say(g, small ? '더한 모습' : '다섯을 비롯한 모든 물결을 더한 모습', R.x0 + (small ? 7 : 16), yb + (small ? 11 : 20), px, {al: 'left', c: C.ink, w: 600});
    if (!small) say(g, '왼쪽 숫자는 속력 (nm/fs)', R.x1 - 14, yb + 20, 14, {al: 'right'});
    if (t > .8) { say(g, '뒤에는 긴 물결', X(c - W * 1.1), R.y1 - (small ? 9 : 15), px, {c: kc(-1), w: 600, halo: 4}); say(g, '앞에는 짧은 물결', min(X(c + W * 1.2), R.x1 - (small ? 54 : 70)), R.y1 - (small ? 9 : 15), px, {c: kc(1), w: 600, halo: 4}); }
  };

  /* ── 퍼진 모습 둘: 처음과 지금. 묶음을 따라가며 본다 ── */
  const mass = s => (s.M ? M.MP : M.ME), Wd = s => M.later(s.a, s.t, mass(s));
  const rowR = m => { const R = area(m), gap = m.small ? 6 : 14, hh = (R.H - gap) / 2; return [0, 1].map(i => ({x: R.x0, y: R.y0 + i * (hh + gap), w: R.W, h: hh})); };
  const hill = (g, m, R, a, W, t, mm, o = {}) => {
    const {small, w} = m, L = o.L || 3, cx = R.x + R.w / 2, z = (R.w / 2 - (small ? 5 : 14)) / L, X = v => cx + v * z, yb = R.y + R.h * (small ? .78 : .8), H = R.h * (small ? .5 : .54), n = small ? 300 : 640, px = small ? 13 : 15, c = o.c || NOW, k = (o.ref || a) / W, col = o.rgb || '160,58,148';
    card(g, R.x, R.y, R.w, R.h);
    const P = Array.from({length: n + 1}, (_, i) => { const v = -L + 2 * L * i / n; return [X(v), yb - H * k * exp(-((v / W) ** 2) / 2)]; });
    g.fillStyle = `rgba(${col},.13)`; g.fillRect(X(-W), R.y + (small ? 3 : 8), W * 2 * z, yb - R.y - (small ? 3 : 8));
    pen.area(g, [[X(-L), yb], ...P, [X(L), yb]], `rgba(${col},.2)`); pen.line(g, P, c, small ? 2.2 : 3.4); pen.line(g, [[X(-L), yb], [X(L), yb]], '#c9d1da', 1.5);
    if (o.goal) for (const q of [-1, 1]) pen.line(g, [[X(q * o.goal), R.y + (small ? 4 : 10)], [X(q * o.goal), yb]], OK, small ? 2 : 3.2, [6, 5]);
    if (W * z > 1) { const y = R.y + (small ? 13 : 24); pen.span(g, X(0), y, X(W), y, c, small ? 2.4 : 4, small ? 4 : 7); if (o.say !== 0) pen.chip(g, `${trim(W, 2)} nm`, X(0) - (small ? 7 : 14), y, small ? 13 : 16, {al: 'right', c, W: w}); }
    if (o.t) say(g, o.t, R.x + (small ? 8 : 16), R.y + (small ? 13 : 24), small ? 13 : 16, {al: 'left', c: C.ink, w: 600});
    for (let v = -floor(L); v <= L; v++) if (o.axis && v && abs(v) < L - .2) { pen.line(g, [[X(v), yb], [X(v), yb + 5]], '#aeb8c4', 1.4); say(g, `${abs(v)} nm`, X(v), yb + (small ? 13 : 19), px); }
    if (o.goal) pen.chip(g, `목표 ${trim(o.goal, 2)} nm`, X(o.goal) + (small ? 6 : 12), R.y + (small ? 38 : 66), small ? 13 : 16, {al: 'left', c: OK, W: w});
    return {X, z, yb};
  };
  const pairs = (g, w, h, m) => {
    room(g, w, h, m, '#f1edf8', '#fdfcfe');
    const {s, ui, small} = m, [A, B] = rowR(m), t = still || m.hold || m.task && !ui.done ? s.t : s.t * key(clock(m), GROW), W = M.later(s.a, t, mass(s)), hide = ui.goal && !ui.done;
    hill(g, m, A, s.a, s.a, 0, 0, {t: '처음', c: DX, rgb: '35,96,196'}); hill(g, m, B, s.a, W, t, 0, {t: `${trim(t, 1)} fs 뒤`, axis: 1, goal: ui.goal, say: hide ? 0 : 1});
    if (!small) say(g, '묶음을 따라가며 본 모습', A.x + A.w - 16, A.y + 24, 14, {al: 'right'});
  };

  /* ── 2-4. 폭의 셈: 직각삼각형 ── */
  const tri = (g, w, h, m) => {
    room(g, w, h, m, '#f1edf8', '#fdfcfe');
    const {s, small} = m, R = area(m), gap = small ? 7 : 16, lw = R.W * (small ? .47 : .48), hh = (R.H - gap) / 2, W = Wd(s), G = M.gap(s.a, s.t, mass(s)), px = small ? 13 : 16;
    hill(g, m, {x: R.x0, y: R.y0, w: lw, h: hh}, s.a, s.a, 0, 0, {t: small ? '' : '처음', c: DX, rgb: '35,96,196', L: 1.75}); hill(g, m, {x: R.x0, y: R.y0 + hh + gap, w: lw, h: hh}, s.a, W, s.t, 0, {t: small ? '' : `${trim(s.t, 1)} fs 뒤`, L: 1.75});
    const x = R.x0 + lw + gap, tw = R.W - lw - gap; card(g, x, R.y0, tw, R.H);
    const z = min((tw - (small ? 74 : 136)) / .4, R.H * 2.6), l = x + (small ? 58 : 118), b = R.y0 + R.H * (small ? .72 : .72), P = [l, b], Q = [l, b - s.a * z], S = [l + G * z, b], k = min(1, (tw - (small ? 74 : 150)) / max(1, G * z)); S[0] = l + G * z * k; Q[1] = b - s.a * z * k;
    pen.area(g, [P, Q, S], 'rgba(160,58,148,.1)'); if (G * z * k > 14) { const q = small ? 7 : 13; pen.line(g, [[l + q, b], [l + q, b - q], [l, b - q]], '#98a3af', 1.6); }
    pen.line(g, [P, S], VEL, small ? 4 : 7); pen.line(g, [P, Q], DX, small ? 4 : 7); pen.line(g, [Q, S], NOW, small ? 4 : 7);
    pen.chip(g, `${trim(s.a, 2)} nm`, l - (small ? 7 : 12), (P[1] + Q[1]) / 2, small ? 13 : 17, {al: 'right', c: DX, W: w});
    pen.chip(g, `${num(G, 2)} nm`, (P[0] + S[0]) / 2, b + (small ? 16 : 26), small ? 13 : 17, {c: VELT, W: w});
    pen.chip(g, `${num(W, 2)} nm`, (Q[0] + S[0]) / 2 + (small ? 10 : 20), (Q[1] + S[1]) / 2 - (small ? 15 : 26), small ? 14 : 19, {c: NOW, W: w});
    say(g, small ? '벌어진 거리' : `벌어진 거리 (Δv × ${trim(s.t, 1)} fs)`, (P[0] + max(S[0], l + (small ? 60 : 150))) / 2, b + (small ? 36 : 56), px, {c: VELT, w: 600}); say(g, small ? '처음 폭과 지금 폭' : '직각삼각형의 빗변이 지금 폭이에요', x + tw / 2, R.y0 + (small ? 14 : 28), px, {c: C.ink, w: 600});
  };

  /* ── 2-5. 폭이 2배가 되기까지: 시간의 자 ── */
  const mote = (g, x, y, r) => { const s = g.createRadialGradient(x - r * .3, y - r * .4, r * .1, x, y, r * 1.1); s.addColorStop(0, '#efe6d6'); s.addColorStop(1, '#a8987d'); const P = Array.from({length: 13}, (_, i) => { const a = i / 13 * TAU, q = r * (1 + .17 * sin(i * 2.4) + .1 * cos(i * 4.1)); return [x + q * cos(a), y + q * sin(a) * .86]; }); pen.area(g, P, s); pen.line(g, [...P, P[0]], '#8b7b60', max(1, r * .07)); for (const [a, b, c] of [[-.3, .1, .16], [.25, -.28, .12], [.3, .3, .1]]) pen.dot(g, x + a * r, y + b * r, c * r, 'rgba(120,100,70,.4)'); };
  const ballB = (g, x, y, r) => { const s = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); s.addColorStop(0, '#ffffff'); s.addColorStop(.7, '#f3ecdf'); s.addColorStop(1, '#cdbfa4'); pen.dot(g, x, y, r, s); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.strokeStyle = '#c23a2b'; g.lineWidth = max(1.3, r * .09); g.setLineDash([]); for (const q of [-1, 1]) { g.beginPath(); g.arc(x + q * r * 1.2, y, r * .85, 0, 7); g.stroke(); } g.restore(); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = '#a5977c'; g.lineWidth = max(1.2, r * .06); g.stroke(); };
  const WHO = [['전자', '0.1 nm에서', '0.3 fs', M.twice(.1)], ['양성자', '0.1 nm에서', '550 fs', M.twice(.1, M.MP)], ['먼지', '0.001 mm에서', '약 1,000년', M.twice(1000, 1e-12)], ['야구공', '0.001 mm에서', '우주 나이의 1만 배', M.twice(1000, .145)]];
  const ages = (g, w, h, m) => {
    room(g, w, h, m, '#f3f0ea', '#fdfcfa');
    const {small} = m, R = area(m), gap = small ? 5 : 14, cw = (R.W - gap * 3) / 4, ch = R.H * (small ? .6 : .6), l = R.x0 + (small ? 8 : 20), r = R.x1 - (small ? 8 : 20), X = s => l + (r - l) * (log10(s) + 16.4) / 39, ya = R.y0 + R.H * (small ? .79 : .8), px = small ? 13 : 16;
    /* 흐른 시간(초의 지수). 우주의 나이까지 가서 오래 머문다 */
    const now = still ? 0 : key(m.t, [[0, -16.2], [.6, -16.2], [4.8, 17.64], [8.2, 17.64], [9, -16.2]]);
    WHO.forEach(([n, a, t, sec], i) => {
      const x = R.x0 + i * (cw + gap), cx = x + cw / 2, c = [DX, '#c8432f', KIND, OK][i], rr = small ? [7, 9, 13, 18][i] : [14, 19, 27, 36][i], cy = R.y0 + ch * (small ? .37 : .4);
      pen.line(g, [[cx, R.y0 + ch], [cx, R.y0 + ch + (small ? 6 : 12)], [X(sec), ya - (small ? 14 : 20)], [X(sec), ya]], c, small ? 1.8 : 2.6); pen.dot(g, X(sec), ya, small ? 4.6 : 7.5, c);
      card(g, x, R.y0, cw, ch);
      say(g, n, cx, R.y0 + (small ? 12 : 24), small ? 13 : 17, {c: C.ink, w: 600});
      if (i < 2) { pen.ball(g, cx, cy, rr, c); pen.text(g, i ? '+' : '−', cx, cy + .5, rr * 1.6, {halo: 0, c: '#fff', w: 700}); } else if (i === 2) mote(g, cx, cy, rr); else ballB(g, cx, cy, rr);
      /* 찾을 수 있는 자리의 폭. 처음 폭의 2배가 되면 거기서 멈춰 둔다 */
      if (!still) { const k = min(2, Math.hypot(1, 10 ** now / (sec / sqrt(3)))), u = cw * (small ? .2 : .17), y = R.y0 + ch * (small ? .6 : .585), q = u * k; pen.box(g, cx - u, y - (small ? 2.5 : 4), u * 2, small ? 5 : 8, 3, 'rgba(120,130,142,.35)'); g.globalAlpha = .8; pen.box(g, cx - q, y - (small ? 1.5 : 2.5), q * 2, small ? 3 : 5, 2, c); g.globalAlpha = 1; pen.span(g, cx - q, y, cx + q, y, c, small ? 1.4 : 2, small ? 3.5 : 6); }
      if (!small) say(g, a, cx, R.y0 + ch * .68, 15);
      const L = small && i === 3 ? ['우주 나이의', '1만 배'] : [t]; L.forEach((k, j) => pen.text(g, k, cx, R.y0 + ch * (small ? .78 : .86) + (j - (L.length - 1) / 2) * 16, small ? (L.length > 1 ? 13 : 14) : t.length > 8 ? 18 : 21, {halo: 0, w: 600, c}));
    });
    pen.line(g, [[l - 4, ya], [r + 4, ya]], '#76838f', small ? 2.4 : 4);
    WHO.forEach((k, i) => pen.dot(g, X(k[3]), ya, small ? 4.6 : 7.5, [DX, '#c8432f', KIND, OK][i]));
    for (const [s, t] of [[1, '1초'], [3.156e7, '1년'], [4.35e17, '우주의 나이']]) { pen.line(g, [[X(s), ya - (small ? 4 : 7)], [X(s), ya + (small ? 4 : 7)]], '#4f5c69', small ? 1.6 : 2.4); say(g, t, X(s), ya + (small ? 14 : 24), px); }
    if (!small) say(g, '눈금 한 칸마다 100만 배', l, ya + 24, 14, {al: 'left'});
    if (!still) {
      const x = X(10 ** now), y = now > 17.6 ? 3.156e7 * 1.378e10 : 10 ** now, yr = y / 3.156e7, T = y < 1e-12 ? `${y < 1e-15 ? num(y / 1e-15, 1) : big(y / 1e-15)} fs` : y < 1 ? '1초보다 짧은 때' : yr < 1 ? '1년보다 짧은 때' : yr < 1e4 ? `${big(yr)}년` : now > 17.6 ? '우주의 나이만큼' : yr < 1e8 ? `${big(yr / 1e4)}만 년` : `${big(yr / 1e8)}억 년`;
      pen.line(g, [[x, ya - (small ? 11 : 18)], [x, ya + (small ? 3 : 6)]], C.ink, small ? 3 : 5);
      pen.chip(g, T, x, R.y1 - (small ? 11 : 18), small ? 13 : 16, {c: C.ink, W: w});
    }
    for (let e = -12; e <= 22; e += 6) if (![0].includes(e)) pen.line(g, [[X(10 ** e), ya - 3], [X(10 ** e), ya + 3]], '#a3adb8', 1.4);
  };

  /* ── 문제 ── */
  const heavy = (g, w, h, m, show) => {
    room(g, w, h, m, '#f1edf8', '#fdfcfe');
    /* 답: 양성자가 550 fs 동안 퍼지는 모습 */
    const {small} = m, [A, B] = rowR(m), t = show ? (still ? 550 : 550 * key(clock(m), GROW)) : 0, W = show ? (t > 549.9 ? .2 : M.later(.1, t, M.MP)) : .1;
    hill(g, m, A, .1, .2, 0, 0, {t: small ? '전자 0.3 fs 뒤' : '전자, 0.3 fs 뒤', c: DX, rgb: '35,96,196', L: 1, ref: .1}); hill(g, m, B, .1, W, 0, 0, {t: show ? `양성자${small ? '' : ','} ${round(t)} fs 뒤` : (small ? '양성자 0.3 fs 뒤' : '양성자, 0.3 fs 뒤'), c: '#c8432f', rgb: '200,67,47', L: 1, ref: .1});
  };
  const LUCK = (() => { let s = 91; const d = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({length: 40}, () => { const u = sqrt(-2 * Math.log(1 - d())) * cos(TAU * d()); return clamp(round(u * 2.1 + 5), 0, 10); }); })();
  const catcher = (g, w, h, m, show) => {
    room(g, w, h, m, '#f1edf8', '#fdfcfe');
    const {small, fs} = m, R = area(m), hh = R.H * .5, W = R.W, cw = (W - (small ? 12 : 32)) / 11, x0 = R.x0 + (small ? 6 : 16), yb = R.y0 + hh, n = still ? 3 : floor(m.t / 1.5), hit = LUCK[n % 40], u = still ? .4 : m.t / 1.5 % 1;
    card(g, R.x0, R.y0, W, R.H);
    const X = v => x0 + cw * (v / 2.1 * 0 + 5.5) + v * cw * 2.1, P = Array.from({length: 121}, (_, i) => { const v = -2.6 + 5.2 * i / 120; return [X(v), yb - (small ? 6 : 14) - hh * .62 * exp(-v * v / 2)]; });
    pen.area(g, [[X(-2.6), yb - (small ? 6 : 14)], ...P, [X(2.6), yb - (small ? 6 : 14)]], 'rgba(160,58,148,.18)'); pen.line(g, P, NOW, small ? 2.2 : 3.4);
    say(g, small ? '넓게 퍼진 전자 하나' : '전자 하나의 확률이 넓게 퍼져 있어요', R.x0 + (small ? 8 : 18), R.y0 + (small ? 13 : 24), small ? 13 : 16, {al: 'left', w: 600, c: C.ink});
    for (let i = 0; i < 11; i++) {
      const x = x0 + i * cw, on = show && i === hit && u < .8, y = yb + (small ? 4 : 10), dh = hh * .56;
      const c = g.createLinearGradient(0, y, 0, y + dh); c.addColorStop(0, '#77869a'); c.addColorStop(1, '#46525f'); pen.box(g, x + (small ? 2 : 5), y, cw - (small ? 4 : 10), dh, small ? 4 : 8, c); pen.box(g, x + (small ? 4 : 10), y + 3, cw - (small ? 8 : 20), small ? 5 : 9, 2, '#c5d3e2');
      const ly = y + dh * .62, r = small ? 5.5 : 10; if (on) { const s = g.createRadialGradient(x + cw / 2, ly, 1, x + cw / 2, ly, r * 3); s.addColorStop(0, 'rgba(255,205,70,.9)'); s.addColorStop(1, 'rgba(255,205,70,0)'); g.fillStyle = s; g.fillRect(x + cw / 2 - r * 3, ly - r * 3, r * 6, r * 6); } pen.dot(g, x + cw / 2, ly, r, on ? '#ffd24a' : '#2c3641');
      if (on) { pen.ball(g, x + cw / 2, y - (small ? 7 : 14), small ? 6 : 11, DX); }
    }
    say(g, show ? '언제나 한 칸에서만 통째로 발견돼요' : '검출기 열한 개를 나란히 놓았어요', R.x0 + W / 2, R.y1 - (small ? 12 : 26), small ? 13 : 17, {w: 600, c: show ? DKT : C.soft});
    return fs;
  };

  const spread = {
    k: '퍼지기', nick: '놓아둔 묶음이 퍼지기', s: {a: .1, M: 0, t: 1}, b: {a: .1, M: 0, t: 1}, act: 't', cols: '1.05fr 1.15fr 1.2fr',
    n: {
      a: {i: 1, at: [0, 0], n: '처음 폭', u: 'nm', d: 2, fmt: v => trim(v, 2), min: .1, max: .5, step: .05, x0: .08, c: DX},
      M: {i: 1, at: [0, 1], n: '입자', opts: ['전자', '양성자'], c: KIND, tag: () => ''},
      V: {at: [1, 0], n: '속력의 퍼짐 Δv', u: 'km/s', c: VEL, t: VELT, f: s => M.dv(s.a, mass(s)), fmt: v => (v < 10 ? num(v, 2) : num(v)), e: s => `ħ ÷ (2 × ${tint(KIND, s.M ? '양성자 질량' : '전자 질량')} × ${tint(DX, trim(s.a, 2) + ' nm')})`},
      t: {i: 1, at: [1, 1], n: '지난 시간', u: 'fs', d: 1, fmt: v => trim(v, 1), min: 0, max: 2, step: .1, x0: 0, c: '#46596a'},
      W: {at: [2, .5], n: '지금 폭', u: 'nm', d: 2, c: NOW, f: Wd, hi: s => max(.7, M.later(s.a, 2, mass(s)) * 1.05), e: s => `√(${tint(DX, trim(s.a, 2))}² + ${tint(VELT, num(M.gap(s.a, s.t, mass(s)), 2))}²)`},
    },
    l: [['a', 'V', '좁을수록 크게'], ['M', 'V'], ['V', 'W', '빠르기가 제각각이라'], ['t', 'W', '오래 둘수록']],
    /* 시간이 저절로 흐르는 단계에서는 앞 단계의 값이 남지 않게 이 단계의 값을 먼저 넣는다 */
    enter(m, st) { m.mem.t0 = 0; m.mem.run = !!m.ui.grow && !still; if (m.mem.run) { Object.assign(m.s, st && st.s); m.tw = null; m.s.t = 0; } },
    tick(m) { if (!m.mem.run) return; m.s.t = round(clamp((m.t - .5) / 2.6, 0, 1) * 100) / 100; m.dirty = true; if (m.s.t >= 1) m.mem.run = false; },
    touch(m) { m.mem.run = false; m.mem.t0 = m.t - 3.4; },               // 값을 바꾸면 다 퍼진 모습부터 보인다
    drop(m) { m.mem.t0 = m.t - 3.4; },
    steps: [
      {
        k: '예상', h: '전자의 파동 묶음이 달려요.<br>속의 물결도 똑같이 갈까요?', p: '깃발은 묶음의 꼭대기에 꽂혀 있고, 사람은 물결의 마루 하나에 올라타 있어요. 묶음이 10칸 갈 때 물결은 몇 칸 갈까요?',
        s: {a: .1, M: 0, t: 1}, show: [], lit: [], fix: 1, ui: {race: 1}, ask: ['똑같이 10칸', '절반인 5칸', '2배인 20칸'],
        a: {h: '묶음이 속의 물결보다<br>2배 빠르게 가요', show: [], ui: {race: 2}, p: ['한 몸처럼 보이지요. 그런데 마루에 탄 사람은 묶음의 뒤쪽으로 자꾸 밀려나요.', '맞아요. 마루는 묶음의 앞쪽에서 생겨나 뒤쪽에서 사라져요.', '차이가 2배인 것은 맞아요. 다만 앞서는 쪽은 묶음이에요.']},
        go: '왜 2배일까요?',
      },
      {
        k: '맞는 곳', h: '두 마루가 맞는 자리는<br>두 물결보다 빨리 달려요', p: '전자의 물결은 파장이 짧을수록 빨리 가요. 짧은 물결이 조금씩 앞지르니 마루가 맞는 자리도 앞으로 넘어가요. 그 빠르기는 1.0 + 1.1 = 2.1이라 물결 하나의 약 2배예요. 우리가 재는 전자의 속력은 이 묶음의 속력이에요.',
        s: {a: .1, M: 0, t: 1}, show: [], lit: [], fix: 1, ui: {vernier: 1},
      },
      {
        k: '벌어짐', h: '빠르기가 제각각이라<br>묶음이 앞뒤로 벌어져요', p: '같은 줄에서 함께 출발해도 파장이 짧은 물결은 앞으로, 긴 물결은 뒤로 처져요. 처음에 좁게 모았을수록 파장을 넓게 섞었으니 더 빨리 벌어져요.',
        s: {a: .1, M: 0, t: 1}, show: ['V'], lit: ['a', 'V'], fix: 1, act: 'a', ui: {lanes: 1},
      },
      {
        k: '폭의 셈', h: '처음 폭과 벌어진 거리가<br>직각삼각형을 만들어요', p: '0.2 nm로 모은 전자는 1 fs 동안 0.29 nm만큼 벌어져요. 그래서 지금 폭은 √(0.2² + 0.29²) = 0.35 nm예요. 그냥 더한 0.49가 아니에요. 처음에는 천천히, 나중에는 벌어진 거리만큼 곧게 늘어나요.',
        s: {a: .2, M: 0, t: 1}, b: {a: .2, M: 0, t: 0}, fix: ['a', 'M'], ui: {tri: 1, grow: 1},
      },
      {
        k: '무거우면', h: '야구공은 우주의 나이가 지나도<br>거의 퍼지지 않아요', p: '묶음의 폭이 2배가 될 때까지 걸리는 시간이에요. 무거울수록, 넓게 놓았을수록 오래 걸려요. 지름 0.01 mm인 먼지도 1,000년쯤 걸려서 우리 눈에는 늘 제자리예요.',
        s: {a: .1, M: 0, t: 1}, show: ['V'], lit: ['a', 'M', 'V'], fix: 1, act: 'a', ui: {ages: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${trim(s.a, 2)} nm로 모은 ${s.M ? '양성자' : '전자'}는<br>${trim(s.t, 1)} fs 뒤에 ${trim(Wd(s), 2)} nm예요`, p: '파란 손잡이를 끌어 처음 폭을 바꾸고, 시간과 입자도 바꿔 보세요. 산의 넓이는 전자를 찾을 확률이라 퍼져도 늘 1이에요. <b>폭 = √(a² + (ħt/2ma)²)</b>',
        s: {a: .2, M: 0, t: 1}, b: {a: .1, M: 0, t: 1}, act: 'a', ui: {pairs: 1, grip: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '폭이 처음의 2배가 되는<br>때를 맞춰 보세요', p: '전자를 0.2 nm로 모아서 놓았어요. 속력의 퍼짐은 289 km/s, 곧 0.289 nm/fs예요. 직각삼각형을 떠올려 시간을 계산하고 확인을 누르세요.',
            s: {a: .2, M: 0, t: .5}, b: {a: .2, M: 0, t: .5}, show: ['V'], fix: ['a', 'M'], ui: {pairs: 1, goal: .4}, btn: '확인', after: {done: 1}, then: m => { m.mem.t0 = m.t; },
            ok: ({s}) => abs(s.t - 1.2) < .06, yes: '맞았어요. 약 1.2 fs예요', yp: '빗변이 0.4, 한 변이 0.2이면 다른 변은 √(0.4² − 0.2²) = 0.346 nm예요. 0.346 ÷ 0.289 = 1.2 fs예요.',
            no: ({s}) => (s.t < 1.2 ? `아직 ${num(Wd(s), 2)} nm예요. 조금 더 기다려 보세요.` : `벌써 ${num(Wd(s), 2)} nm로 퍼졌어요. 시간을 조금 줄여 보세요.`),
          },
          {
            h: '양성자가 똑같이 퍼지려면<br>얼마나 더 기다려야 할까요?', p: '0.1 nm로 모은 전자는 0.3 fs 만에 폭이 2배가 됐어요. 양성자의 질량은 전자의 약 1,840배예요. 처음 폭은 똑같아요.',
            s: {a: .1, M: 0, t: .3}, b: {a: .1, M: 0, t: .3}, show: [], lit: [], keep: 1, fix: 1, ui: {heavy: 1}, after: {heavy: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['똑같이 0.3 fs', '약 43배인 13 fs', '약 1,840배인 550 fs'], ok: 2,
            yes: '맞았어요. 약 550 fs예요', yp: '속력의 퍼짐은 ħ ÷ (2 × 질량 × 폭)이라 질량이 1,840배면 1,840분의 1이에요. 같은 거리만큼 벌어지려면 시간이 1,840배 걸려요. 0.3 fs × 1,840 = 약 550 fs예요.',
            why: ['운동량의 퍼짐은 똑같아요. 그런데 속력은 운동량을 질량으로 나눈 값이에요.', '43은 1,840의 제곱근이에요. 이 셈에는 제곱근이 나오지 않아요.', ''],
          },
          {
            h: '넓게 퍼진 전자 하나를<br>검출기로 찾으면?', p: '오래 놓아둔 전자의 묶음이 검출기 여러 개에 걸칠 만큼 넓게 퍼졌어요. 검출기를 한꺼번에 켜 보려고 해요.',
            s: {a: .1, M: 0, t: 1}, b: {a: .1, M: 0, t: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {catch: 1}, after: {catch: 2}, then: m => { m.t = 0; }, ask: ['여러 칸에 조각조각 나온다', '한 칸에서만 통째로 나온다', '묽어져서 나오지 않는다'], ok: 1,
            yes: '맞았어요.<br>한 칸에서 통째로 나와요', yp: '넓게 퍼진 것은 전자의 몸이 아니라 발견될 확률이에요. 다시 준비해서 찾을 때마다 나오는 칸은 달라져도, 언제나 전자 하나가 통째로 나와요.',
            why: ['전자가 물처럼 번졌다고 본 답이에요. 퍼지는 것은 무엇의 폭이었나요?', '', '확률의 합은 퍼져도 늘 1이에요. 어딘가에서는 꼭 발견돼요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.grip) return []; const A = rowR(m)[0], z = (A.w / 2 - (m.small ? 5 : 14)) / 3; return [{id: 'a', x: A.x + A.w / 2 + m.s.a * z, y: A.y + (m.small ? 13 : 24), r: 34}]; },
    pull(m, id, x) { const A = rowR(m)[0], z = (A.w / 2 - (m.small ? 5 : 14)) / 3; m.set({a: clamp(round((x - A.x - A.w / 2) / z * 20) / 20, .1, .5)}, 'a'); },
    draw(g, w, h, m) {
      const {ui, small} = m;
      if (ui.race) return race(g, w, h, m, ui.race > 1);
      if (ui.vernier) return vernier(g, w, h, m);
      if (ui.lanes) return lanes(g, w, h, m);
      if (ui.tri) return tri(g, w, h, m);
      if (ui.ages) return ages(g, w, h, m);
      if (ui.heavy) return heavy(g, w, h, m, ui.heavy > 1);
      if (ui.catch) return catcher(g, w, h, m, ui.catch > 1);
      pairs(g, w, h, m);
      for (const k of spread.knobs(m)) pen.knob(g, k.x, k.y, DX, 'x', m.hot === k.id || m.hold === k.id, small ? 10 : 13);
    },
  };
  Flow.add('G4-08', {parts: [gather, spread]});
})();
