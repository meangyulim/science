/* P25-01 스피커: 잘라 본 스피커에서 전류 → 힘 → 진동판 → 소리를 따라가고, 종이컵 스피커를 설계한다. 계산은 P25-01-model.js
   진동판의 떨림은 크게 부풀리고 아주 느리게 보여 준다. 「소리 듣기」를 누르면 지금 값의 소리가 난다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.P25_01;
  const {min, max, abs, round, PI, sin, cos, exp, floor, sign} = Math, TAU = PI * 2;
  const AMP = '#9a6b00', FREQ = C.blue, PUSH = C.plum, SND = C.green, NOTE = '#1f7a86', MAG = C.orange, MAGT = C.orangeT, GREY = '#8b97a2', NP = '#d2473a', SP = '#3b6cc0', CU = '#cf8246';
  const smooth = k => (k = clamp(k, 0, 1), k * k * (3 - 2 * k));
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,40,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.96)'); g.restore(); };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };

  /* ── 소리: 브라우저가 소리를 낼 수 있을 때만 ── */
  let AC = null, osc = null, gain = null, on = false;
  const hush = () => { if (on && gain) gain.gain.setTargetAtTime(0, AC.currentTime, .03); on = false; };
  const sing = (f, v) => { if (!on || !osc) return; osc.frequency.setTargetAtTime(f, AC.currentTime, .02); gain.gain.setTargetAtTime(clamp(v, 0, 1) * .16, AC.currentTime, .03); };
  const toggle = () => {
    if (on) return hush();
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    if (!AC) { AC = new A(); osc = AC.createOscillator(); gain = AC.createGain(); gain.gain.value = 0; osc.connect(gain); gain.connect(AC.destination); osc.start(); document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); }); }
    AC.resume();
    on = true;
  };
  const ear = m => ({x: m.w - (m.small ? 56 : 84), y: m.h - (m.small ? 19 : 34), w: m.small ? 50 : 66, h: m.small ? 16 : 20, id: 'snd'});
  const earDraw = (g, m) => { const k = ear(m); pen.chip(g, on ? '♪ 소리 끄기' : '♪ 소리 듣기', k.x, k.y, m.small ? 13 : 16, {c: '#fff', bg: on ? NOTE : m.hot === 'snd' ? '#3a4855' : C.ink}); };

  /* ── 방 ── */
  const room = (g, w, h, m) => {
    const {small, A} = m, f = h - (small ? 12 : 26);
    pen.fade(g, 0, 0, w, f, '#ebe6f8', '#faf8fe');
    pen.fade(g, 0, f, w, h - f, '#e2c9a4', '#cfae80');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 90, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(254,253,255,1)'); s.addColorStop(1, 'rgba(254,253,255,0)'); g.fillStyle = '#fefdff'; g.fillRect(0, 0, A.x0 - 89, h); g.fillStyle = s; g.fillRect(A.x0 - 90, 0, 96, h); }
    return f;
  };
  /* 전선의 단면: 들어가는 전류 ⊗ (d < 0), 나오는 전류 ⊙ (d > 0) */
  const wire = (g, x, y, r, d) => {
    pen.dot(g, x, y, r, CU); g.strokeStyle = '#8a4f22'; g.lineWidth = max(.8, r * .16); g.stroke();
    if (!d || r < 3.4) return;
    if (d > 0) pen.dot(g, x, y, r * .34, '#4a2508'); else { const q = r * .5; pen.line(g, [[x - q, y - q], [x + q, y + q]], '#4a2508', max(1, r * .24)); pen.line(g, [[x + q, y - q], [x - q, y + q]], '#4a2508', max(1, r * .24)); }
  };
  /* 잘라 본 스피커. (x, y) 는 앞판의 앞면 가운데, z 배율, dx 진동판이 밀린 거리(화면), I 전류의 부호 */
  const speaker = (g, x, y, z, dx, I, o = {}) => {
    const X = v => x + v * z, Y = v => y + v * z;
    /* 틀 */
    for (const q of [-1, 1]) {
      pen.line(g, [[X(-8), Y(q * 72)], [X(34), Y(q * 92)], [X(86), Y(q * 124)]], '#4b5865', 7 * z);
      pen.line(g, [[X(84), Y(q * 110)], [X(84), Y(q * 130)]], '#4b5865', 8 * z);
    }
    /* 자석과 철판 */
    pen.box(g, X(-68), Y(-78), 14 * z, 156 * z, 3 * z, '#8d99a6');
    pen.box(g, X(-56), Y(-20), 56 * z, 40 * z, 2 * z, '#a3aeb9');
    for (const q of [-1, 1]) {
      const y0 = q < 0 ? -78 : 36;
      pen.box(g, X(-54), Y(y0), 20 * z, 42 * z, 1, NP); pen.box(g, X(-34), Y(y0), 20 * z, 42 * z, 1, SP);
      pen.box(g, X(-14), Y(q < 0 ? -78 : 34), 14 * z, 44 * z, 2 * z, '#8d99a6');
      if (z > .9) { pen.text(g, 'N', X(-44), Y(q * 57), 14 * z, {halo: 0, c: '#fff', w: 700}); pen.text(g, 'S', X(-24), Y(q * 57), 14 * z, {halo: 0, c: '#fff', w: 700}); }
    }
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(X(-56), Y(-18), 56 * z, 5 * z);
    /* 틈의 자기장 */
    if (o.field) for (const q of [-1, 1]) for (const v of [-11, -4]) pen.arrow(g, X(v), Y(q * 21), X(v), Y(q * 33), MAG, 2 * z);
    /* 코일과 진동판 */
    const cone = q => [[X(26) + dx, Y(q * 27)], [X(50) + dx * .92, Y(q * 60)], [X(78) + dx * .75, Y(q * 104)]];
    for (const q of [-1, 1]) {
      pen.line(g, [[X(-20) + dx, Y(q * 27)], [X(28) + dx, Y(q * 27)]], '#d9c9a8', 3 * z);
      /* 물결 모양의 받침(스파이더)과 테두리 */
      pen.line(g, Array.from({length: 17}, (_, i) => [mix(X(26) + dx * (1 - i / 16), X(33), i / 16) + sin(i * 1.6) * 3 * z, Y(q * mix(30, 88, i / 16))]), '#c99a4e', 2.2 * z);
      const c = cone(q); g.beginPath(); g.moveTo(...c[0]); g.quadraticCurveTo(...c[1], ...c[2]); g.strokeStyle = '#39434d'; g.lineWidth = 5.5 * z; g.lineCap = 'round'; g.stroke();
      g.beginPath(); g.moveTo(c[2][0], c[2][1]); g.quadraticCurveTo(X(92) + dx * .5, Y(q * 109), X(84), Y(q * 118)); g.strokeStyle = '#7d5a9a'; g.lineWidth = 5 * z; g.stroke();
      for (let i = 0; i < 4; i++) wire(g, X(-17 + i * 6.6) + dx, Y(q * 27), 3.5 * z, I ? (q < 0 ? -1 : 1) * sign(I) : 0);
    }
    g.beginPath(); g.moveTo(X(28) + dx, Y(-28)); g.quadraticCurveTo(X(56) + dx, Y(0), X(28) + dx, Y(28)); g.strokeStyle = '#39434d'; g.lineWidth = 5 * z; g.stroke();
  };
  /* 공기: 점이 앞뒤로 떨며 빽빽한 곳과 성긴 곳을 만든다. s(u) 는 앞으로 u 만큼 간 곳의 밀린 거리(화면) */
  const air = (g, x0, x1, y0, y1, s, small) => {
    const d = small ? 9 : 12, rows = floor((y1 - y0) / (small ? 11 : 15));
    for (let j = 0; j <= rows; j++) { const y = y0 + (y1 - y0) * j / rows; for (let u = (j % 2) * d / 2; u < x1 - x0; u += d) { const q = u + s(u) + sin(u * 3.1 + j * 7) * 1.6; if (q > 0 && q < x1 - x0) pen.dot(g, x0 + q, y, small ? 1.5 : 2.2, 'rgba(70,95,150,.55)'); } }
  };
  const battery = (g, x, y, z, flip) => {
    pen.box(g, x - 34 * z, y - 13 * z, 68 * z, 26 * z, 4 * z, '#3f4d59');
    pen.box(g, x + (flip ? -34 : 10) * z, y - 13 * z, 24 * z, 26 * z, 4 * z, '#d99a2b');
    pen.box(g, x + (flip ? -39 : 33) * z, y - 5 * z, 6 * z, 10 * z, 1.5, '#a9b4be');
    pen.text(g, flip ? '+' : '−', x - 22 * z, y, 17 * z, {halo: 0, c: '#fff', w: 700}); pen.text(g, flip ? '−' : '+', x + 22 * z, y, 17 * z, {halo: 0, c: '#fff', w: 700});
  };
  const phone = (g, x, y, z) => {
    pen.box(g, x - 34 * z, y - 17 * z, 68 * z, 34 * z, 6 * z, '#2b3640'); pen.box(g, x - 29 * z, y - 13 * z, 58 * z, 26 * z, 3 * z, '#dff0f2');
    for (let i = 0; i < 9; i++) { const a = (3 + 7 * abs(sin(i * 1.3))) * z; pen.line(g, [[x + (i - 4) * 5.6 * z, y - a], [x + (i - 4) * 5.6 * z, y + a]], NOTE, 2.4 * z); }
  };

  /* ── 1. 전류가 소리로 ── */
  const F = s => M.push(s.I), P = s => M.loud(s.I);
  const NAMES = {110: '아주 낮은 라', 220: '낮은 라', 330: '미', 440: '라', 550: '도♯', 660: '높은 미', 770: '솔 근처', 880: '높은 라'}, name = f => NAMES[clamp(round(f / 110), 1, 8) * 110];
  const VIS = .85, LAM = s => 440 / s.f;
  const geo = m => {
    const {w, h, A, small} = m, H = h - A.y0, z = small ? min(.74, (H - 14) / 262) : min(1.5, (H - 70) / 262), x = A.x0 + (small ? 8 : 46) + 70 * z, y = A.y0 + (small ? 4 : 8) + 130 * z;
    return {z, x, y, front: x + 96 * z, r: w - (small ? 8 : 24), top: y - 118 * z, bot: y + 118 * z, lam: small ? 92 : 190, D: (small ? 7 : 9) * z};
  };
  /* 전지를 이었을 때: .5초에 스위치가 닫힌다 */
  const step = t => (t < 0 ? 0 : 1 - exp(-t * 7) * cos(t * 26));
  const main = (g, w, h, m) => {
    const {s, ui, small, fs, mem} = m, G = geo(m), {z, x, y, front, r, top, bot} = G;
    room(g, w, h, m);
    const t = m.t, ph = mem.ph || 0, amp = G.D * s.I;
    let I = s.I, dx = 0, wave = null, hit = -1;
    if (ui.run) { const T = 6, u = still ? 3 : t % T; const a = step(u - .6) - step(u - 4.2); I = u > .6 && u < 4.2 ? s.I : 0; dx = amp * a; if (!still) hit = u > 4.2 ? u - 4.2 : u - .6; const v = small ? 150 : 300; wave = q => { const p = u - .6 - q / v, p2 = u - 4.2 - q / v, f = k => (k > 0 && k < .5 ? sin(k * 4 * PI) * exp(-k * 5) : 0); return (f(p) - f(p2)) * G.D * 3; }; } else if (ui.taps) { const T = 1.7, n = floor(t / T), u = t - n * T, q = n % 2 ? -1 : 1; I = s.I * q; dx = still ? amp : amp * q * (n ? 2 * step(u) - 1 : 1); if (n && !still) { hit = u; wave = d => { const p = u - d / (small ? 200 : 420); return p > 0 && p < .5 ? q * sin(p * 4 * PI) * exp(-p * 5) * G.D * 3 : 0; }; } } else if (ui.dc) dx = amp;
    else if (ui.flip) { const k = still ? 1 : clamp(sin(t * PI / 1.7) * 5, -1, 1); I = s.I * k; dx = amp * k; } else if (ui.ac) { const c = still ? 1 : cos(ph); I = -s.I * c; dx = amp * c; wave = q => amp * 1.15 * cos(q / (G.lam * LAM(s)) * TAU - (still ? 0 : ph)); }
    /* 전선: 전지나 휴대폰에서 코일까지 */
    const px = x - 6 * z, py = y + 118 * z + (small ? -2 : 8), sw = ui.run ? (I ? 1 : 0) : 1;
    if (!ui.nosrc) {
      const col = I ? '#b9791f' : '#8794a0', off = small ? 40 : 34;
      pen.line(g, [[px - off * z, py], [px - (off + 22) * z, py], [px - (off + 22) * z, y + 96 * z], [x - 74 * z, y + 40 * z], [x - 62 * z, y + 27 * z], [x - 18 * z + dx, y + 27 * z]], col, 2.4 * z);
      if (sw) pen.line(g, [[px + off * z, py], [px + (off + 12) * z, py], [px + (off + 12) * z, y + 84 * z], [x + 20 * z, y + 40 * z], [x + 8 * z + dx, y + 29 * z]], col, 2.4 * z);
      else { pen.line(g, [[px + (off + 12) * z, y + 92 * z], [px + (off + 12) * z, y + 84 * z], [x + 20 * z, y + 40 * z], [x + 8 * z + dx, y + 29 * z]], col, 2.4 * z); pen.line(g, [[px + off * z, py], [px + (off + 12) * z, py], [px + (off + 26) * z, y + 104 * z]], col, 2.4 * z); }
    }
    speaker(g, x, y, z, dx, abs(I) > .04 ? I : 0, {field: ui.field || ui.gap});
    if (!ui.nosrc) { if (ui.ac) phone(g, px, py, z * .95); else battery(g, px, py, z, (ui.flip || ui.taps) && I < 0); }
    /* 힘 화살표 */
    if (ui.f && abs(I) > .04) { const l = (small ? 15 : 19) * I * z * (ui.flip ? 1.6 : 1); for (const q of [-1, 1]) pen.arrow(g, x + 12 * z + dx, y + q * 27 * z, x + 12 * z + dx + l * 1.5, y + q * 27 * z, PUSH, small ? 3.4 : 6); }
    /* 공기와 귀 */
    if (!wave && !ui.gap && !ui.energy) wave = () => 0;
    if (ui.energy) wave = null;
    if (wave) {
      const gx = ui.graph ? 1 : 0, yb = gx ? mix(top, bot, small ? .56 : .6) : bot;
      air(g, front + (small ? 4 : 8), r, top + 4, yb - 4, q => wave(q), small);
      if (gx) {
        const yc = mix(yb, bot, .56), a = (bot - yb) * .15, k = q => TAU * q / G.lam, L = r - front - 14, pts = (S, p) => Array.from({length: 91}, (_, i) => { const u = i / 90 * L; return [front + 10 + u, yc - a * S.I * sin(k(u) / LAM(S) - p)]; });
        pen.line(g, [[front + 10, yc], [r, yc]], '#b9c2ce', 1.4);
        const q = still ? 0 : ph;
        if (ui.ghost) pen.line(g, pts(ui.ghost === 1 ? m.b : ui.ghost, ui.ghost === 1 ? q * m.b.f / s.f : q * ui.ghost.f / s.f), GREY, small ? 2 : 3, [7, 5]);
        pen.line(g, pts(s, q), SND, small ? 2.6 : 4);
        pen.text(g, small ? '공기의 압력' : '공기의 압력이 오르내리는 모습', front + 10, yb + (small ? 5 : 10), small ? 13 : 15, {al: 'left', c: SND, w: 600});
      }
      if (hit >= 0 && hit < .9) { g.globalAlpha = 1 - smooth((hit - .5) / .4); pen.chip(g, '툭!', mix(front, r, .5), mix(top, bot, .5), small ? 20 : 34, {c: SND}); g.globalAlpha = 1; }
      if (ui.ac && !small) pen.text(g, '떨림을 크게 부풀리고 아주 느리게 보여 줘요', r, bot + 12, 14.5, {al: 'right', halo: 4, c: C.soft});
      if (ui.ac && small && !ui.snd) pen.text(g, '아주 느린 화면', r, bot + 7, 13, {al: 'right', halo: 4, c: C.soft});
    }
    if (ui.gap) gap(g, m, G, I, dx);
    if (ui.energy) energy(g, m, G);
    if (ui.i && !(small && ui.gap)) pen.chip(g, abs(I) < .04 ? '전류 0' : `${trim(abs(s.I), 1)} A${ui.flip || ui.taps ? (I > 0 ? '' : ' 거꾸로') : ''}`, small ? px + 44 * z : px, small ? py : py + 15 * z + 17, small ? 13 : 15, {al: small ? 'left' : 'center', c: AMP});
    if (ui.snd) earDraw(g, m);
  };
  /* 자석 틈을 크게 본 그림: 위쪽 틈의 코일 단면 */
  const gap = (g, m, G, I, dx) => {
    const {small, fs, s, ui} = m, x0 = G.front + (small ? 6 : 30), x1 = G.r, y0 = G.top + (small ? 2 : 10), y1 = G.bot - (small ? 2 : 10), W = x1 - x0, H = y1 - y0, xc = x0 + W * .42, k = dx / G.D * (small ? 7 : 16);
    pen.area(g, [[G.x + 6 * G.z, G.y - 34 * G.z], [x0 + 6, y0 + 10], [x0 + 6, y1 - 10], [G.x + 6 * G.z, G.y - 20 * G.z]], 'rgba(110,90,170,.13)');
    card(g, x0, y0, W, H);
    g.save(); g.beginPath(); g.roundRect(x0, y0, W, H, 12); g.clip();
    const a = y0 + H * .27, b = y0 + H * .73;
    pen.fade(g, x0, y0, W * .7, a - y0, '#b9c3cd', '#93a0ac'); pen.fade(g, x0, b, W * .7, y1 - b, '#b6c0ca', '#d3dae1');
    pen.text(g, 'S극 쪽 철판', x0 + W * .35, y0 + (a - y0) * .5, small ? 13 : 17, {halo: 0, c: '#1f4d94', w: 700}); pen.text(g, 'N극 쪽 철심', x0 + W * .35, b + (y1 - b) * .5, small ? 13 : 17, {halo: 0, c: '#a5281c', w: 700});
    for (let i = 0; i < 5; i++) { const X = x0 + W * (.07 + i * .14); pen.arrow(g, X, b - 4, X, a + 5, 'rgba(217,100,12,.55)', small ? 2.4 : 4.4); }
    const r = small ? 7.4 : 15, n = small ? 4 : 5, y = (a + b) / 2;
    pen.line(g, [[xc - r * 2.2 * n / 2 + k - r, y + r * 2.4], [x1 + 10, y + r * 2.4]], '#d9c9a8', small ? 3 : 6);
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) wire(g, xc + (i - (n - 1) / 2) * r * 2.15 + k, y + (j - .5) * r * 2.15 + r * .1, r, abs(I) > .04 ? -sign(I) : 0);
    if (abs(I) > .04) { const l = (small ? 30 : 78) * I / max(1, s.I) * (small ? .8 : 1), X = xc + k + sign(I) * r * n * 1.12; pen.arrow(g, X, y, X + l, y, PUSH, small ? 5 : 11); if (ui.fval) pen.chip(g, `${trim(abs(M.push(I)), 1)} N`, X + l + sign(I) * (small ? 2 : 4), y - (small ? 15 : 26), small ? 13 : 18, {al: I > 0 ? 'left' : 'right', c: PUSH, W: x1}); }
    if (!small) pen.text(g, abs(I) < .04 ? '' : I > 0 ? '⊗ 들어가는 전류' : '⊙ 나오는 전류', x1 - 14, b + (y1 - b) * .5, 15, {al: 'right', halo: 0, c: AMP, w: 600});
    pen.text(g, small ? '자기장' : '자기장(위로)', x1 - (small ? 7 : 14), a - (small ? 10 : 18), small ? 13 : 15, {al: 'right', halo: 0, c: MAGT, w: 600});
    g.restore();
  };
  /* 에너지의 갈림길 */
  const energy = (g, m, G) => {
    const {small} = m, x0 = G.front + (small ? 6 : 30), x1 = G.r, y0 = G.top + (small ? 0 : 6), H = G.bot - y0, W = x1 - x0, b = H * (small ? .34 : .36), y = y0 + H * .1, xm = x0 + W * .5, t = still ? 0 : m.t * (small ? 30 : 60);
    card(g, x0, y0, W, H);
    pen.fade(g, x0 + (small ? 8 : 18), y, xm - x0 - (small ? 8 : 18), b, '#eebb57', '#e5a93a');
    const xl = xm + W * .03, xr = xl + b * .98, yd = y0 + H * .72, R = b * .8;
    g.beginPath(); g.moveTo(xm - 1, y + 5); g.lineTo(xr - R, y + 5); g.quadraticCurveTo(xr, y + 5, xr, y + 5 + R); g.lineTo(xr, yd); g.lineTo(xr + b * .3, yd); g.lineTo((xl + xr) / 2, y0 + H * .9); g.lineTo(xl - b * .3, yd); g.lineTo(xl, yd); g.lineTo(xl, y + b); g.lineTo(xm - 1, y + b); g.closePath(); g.fillStyle = 'rgba(208,72,52,.8)'; g.fill();
    pen.line(g, [[xm - 1, y + 2], [x1 - (small ? 10 : 22), y + 2]], SND, small ? 3 : 5);
    pen.area(g, [[x1 - (small ? 5 : 12), y + 2], [x1 - (small ? 14 : 28), y - (small ? 5 : 8)], [x1 - (small ? 14 : 28), y + (small ? 9 : 12)]], SND);
    for (let i = 0; i < 9; i++) { const q = ((i / 9) * (xm - x0) + t) % (xm - x0 - 30), yy = y + b * (.25 + .5 * ((i * .618) % 1)); pen.dot(g, x0 + 20 + q, yy, small ? 2 : 3.4, '#fff'); }
    pen.text(g, '전기 100 J', (x0 + xm) / 2 + 4, y + b * .5, small ? 14 : 21, {halo: 0, c: '#5b3c00', w: 700});
    pen.text(g, '열 99 J', (xl + xr) / 2, y0 + H * .6, small ? 13.5 : 19, {halo: 0, c: '#fff', w: 700});
    pen.text(g, '소리 1 J', x1 - (small ? 8 : 22), y + (small ? 20 : 34), small ? 14 : 20, {al: 'right', halo: 0, c: SND, w: 700});
    if (!small) pen.text(g, '코일이 뜨거워져요', (xl + xr) / 2, y0 + H * .95, 15, {halo: 0, c: '#a5281c', w: 600});
  };
  /* 거꾸로: 소리가 진동판을 흔들어 전류를 만든다 */
  const mic = (g, w, h, m) => {
    const {ui, small, mem} = m, G = geo(m), {z, x, y, front, r, top, bot} = G, ph = mem.ph || 0, k = still ? 1 : cos(ph), dx = G.D * 1.2 * k, show = ui.mic > 1;
    room(g, w, h, m);
    speaker(g, x, y, z, dx, show ? sin(ph) : 0, {field: 1});
    air(g, front + 8, r - (small ? 62 : 130), top + 4, bot - 4, q => G.D * 1.3 * cos(q / G.lam * TAU + ph), small);
    /* 말하는 사람 */
    const X = r - (small ? 24 : 50), Y = mix(top, bot, .46), s = small ? .55 : 1.1;
    pen.box(g, X - 26 * s, Y + 44 * s, 66 * s, 70 * s, 18 * s, '#5b8fd0'); pen.box(g, X - 6 * s, Y + 26 * s, 22 * s, 26 * s, 6 * s, '#eab98f'); pen.dot(g, X, Y, 40 * s, '#f0c39c');
    g.beginPath(); g.arc(X + 5 * s, Y - 6 * s, 41 * s, PI * 1.02, PI * 2.35); g.lineTo(X + 14 * s, Y - 14 * s); g.closePath(); g.fillStyle = '#4b3526'; g.fill();
    pen.dot(g, X - 18 * s, Y - 4 * s, 3.6 * s, '#23303b'); oval(g, X - 30 * s, Y + 17 * s, 6 * s, (5 + 6 * abs(sin(ph * .7))) * s, '#a03a2e');
    /* 검류계 */
    const px = x - 6 * z, py = y + 112 * z, R = (small ? 26 : 25) * z;
    pen.line(g, [[px - R, py], [px - 58 * z, py], [px - 58 * z, y + 92 * z], [x - 74 * z, y + 40 * z], [x - 18 * z + dx, y + 27 * z]], '#b9791f', 2.4 * z); pen.line(g, [[px + R, py], [px + 44 * z, py], [px + 44 * z, y + 84 * z], [x + 8 * z + dx, y + 29 * z]], '#b9791f', 2.4 * z);
    pen.dot(g, px, py, R, '#fff'); g.strokeStyle = '#5d6a76'; g.lineWidth = 3 * z; g.stroke();
    if (show) { const a = -PI / 2 - .8 * (still ? 1 : sin(ph)); pen.line(g, [[px, py + R * .35], [px + cos(a) * R * .75, py + R * .35 + sin(a) * R * .9]], PUSH, 3 * z); pen.dot(g, px, py + R * .35, 3 * z, C.ink); pen.chip(g, '전류가 생겨요', px + R + (small ? 6 : 10), py, small ? 13 : 16, {al: 'left', c: AMP}); } else pen.text(g, '?', px, py + 1, R, {halo: 0, w: 700});
  };
  const desk = {
    k: '전류가 소리로', nick: '잘라 본 스피커',
    s: {I: 1, f: 440}, b: {I: 1, f: 440}, act: 'I', cols: '1.1fr 1.1fr 1.15fr',
    n: {
      I: {i: 1, at: [0, 0], n: '전류의 세기', u: 'A', d: 1, min: 0, max: 2, step: .1, x0: 0, c: AMP},
      f: {i: 1, at: [0, 1], n: '1초에 오가는 횟수', u: 'Hz', min: 110, max: 880, step: 110, x0: 0, c: FREQ},
      F: {at: [1, 0], n: '코일이 받는 힘', u: 'N', d: 1, fmt: x => trim(x, 1), c: PUSH, f: F, e: s => `1 T × ${tint(AMP, num(s.I, 1) + ' A')} × 5 m`},
      p: {at: [2, 0], n: '소리의 크기', u: 'Pa', d: 1, c: SND, f: P, e: () => '공기 압력이 오르내리는 폭'},
      h: {at: [2, 1], n: '소리의 높이', c: NOTE, plain: 1, f: s => s.f, fmt: x => name(x), e: s => `1초에 ${tint(FREQ, num(s.f) + '번')} 떨려요`, tag: (s, b) => { const k = s.f / b.f; return abs(k - 2) < .01 ? '한 옥타브 위' : abs(k - .5) < .01 ? '한 옥타브 아래' : ''; }},
    },
    l: [['I', 'F', '자석이 밀어요'], ['F', 'p', '세게 떨수록 커요'], ['f', 'h', '빨리 떨수록 높아요']],
    enter() { hush(); },
    tick(m, e) { m.mem.ph = ((m.mem.ph || 0) + e * TAU * VIS * m.s.f / 440) % (TAU * 1000); if (m.ui.snd) sing(m.s.f, m.s.I / 2); },
    steps: [
      {
        k: '예상', h: '스피커에 건전지를 이으면<br>무슨 소리가 날까요?', p: '스피커를 반으로 잘라 본 모습이에요. 검은 진동판 뒤에 코일이 있고, 코일은 자석 틈에 끼워져 있어요.',
        s: {I: 1, f: 440}, show: [], fix: 1, ui: {still: 1, off: 1}, ask: ['삐 소리가 계속 난다', '툭 하고 한 번만 난다', '아무 일도 없다'],
        a: {
          h: '이을 때 툭, 뗄 때 툭<br>한 번씩만 나요', show: [], ui: {run: 1, i: 1},
          p: ['전류가 계속 흘러도 진동판은 한 번 밀려나 그대로 멈춰 있어요. 떨지 않으면 소리도 없어요.', '맞아요. 진동판이 한 번 밀려난 채 멈춰 있으니 소리가 이어지지 않아요.', '진동판은 움직여요. 다만 한 번 밀려나고는 그대로 멈춰요.'],
        },
        go: '무엇이 밀었을까요?',
      },
      {
        k: '힘', h: '자석이 전류가 흐르는<br>코일을 밀어요', p: '자석 틈에는 자기장이 있어요. 그 속의 전선에 전류가 흐르면 옆으로 힘을 받아요. 1 T 틈에 5 m 전선이 감겨 있고 1 A가 흐르면 5 N이에요. <b>F = BIL</b>',
        s: {I: 1, f: 440}, show: ['F'], lit: ['I', 'F'], fix: 1, ui: {dc: 1, gap: 1, f: 1, fval: 1, i: 1},
      },
      {
        k: '방향', h: '전류를 뒤집으면<br>힘도 뒤집혀요', p: '전지를 거꾸로 이으면 이번에는 안쪽으로 당겨요. 그러니 전류의 방향을 계속 바꾸면 진동판이 앞뒤로 움직이겠지요.',
        s: {I: 1, f: 440}, show: ['F'], lit: ['I', 'F'], fix: 1, ui: {flip: 1, gap: 1, f: 1, i: 1},
      },
      {
        k: '떨림', h: '진동판이 떨면<br>공기가 따라 떨어요', p: '휴대폰은 1초에 440번 오가는 전류를 보내요. 진동판이 앞으로 가면 공기가 빽빽해지고 뒤로 가면 성겨져요. 이 떨림이 퍼져 나가는 것이 소리예요.',
        s: {I: 1, f: 440}, show: ['F', 'p', 'h'], fix: 1, ui: {ac: 1, graph: 1, f: 1},
      },
      {
        k: '세기', h: '전류가 2배면<br>소리도 2배로 크게 떨려요', p: '전류가 2배면 힘이 2배, 진동판이 공기를 미는 정도도 2배예요. 물결의 높이가 2배가 되고, 물결 사이의 간격은 그대로예요.',
        s: {I: 2, f: 440}, b: {I: 1, f: 440}, act: 'I', show: ['F', 'p', 'h'], lit: ['I', 'F', 'p'], fix: 1, ui: {ac: 1, graph: 1, f: 1, ghost: 1, snd: 1},
      },
      {
        k: '횟수', h: '2배 빨리 오가면<br>한 옥타브 높은 소리예요', p: '1초에 440번이면 라, 880번이면 한 옥타브 위의 라예요. 물결이 2배로 촘촘해지고 높이는 그대로예요.',
        s: {I: 1, f: 880}, b: {I: 1, f: 440}, act: 'f', show: ['F', 'p', 'h'], lit: ['f', 'h'], fix: 1, ui: {ac: 1, graph: 1, ghost: 1, snd: 1},
      },
      {
        k: '에너지', h: '전기가 움직임이 되고<br>움직임이 소리가 돼요', p: '전기 에너지가 코일의 운동 에너지로, 다시 소리 에너지로 바뀌어요. 그런데 보통 스피커에서 소리가 되는 것은 100 J 가운데 1 J쯤이고 나머지는 열이 돼요.',
        s: {I: 1, f: 440}, b: {I: 1, f: 440}, lit: [], fix: 1, ui: {ac: 1, energy: 1, f: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.I < .05 ? '전류가 없으면<br>소리도 없어요' : `1초에 ${num(s.f)}번 떨리는<br>${name(s.f)} 소리예요`), p: '전류의 세기와 횟수를 바꿔 보세요. 오른쪽 아래의 「소리 듣기」를 누르면 진짜로 들려요. 소리의 크기(Pa)는 모형으로 셈한 값이에요. <b>F = BIL</b>',
        s: {I: 1.5, f: 660}, b: {I: 1, f: 440}, ui: {ac: 1, graph: 1, f: 1, ghost: 1, snd: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전지의 방향을 1초에 5번 바꾸면<br>어떤 소리가 날까요?', p: '손으로 재빨리 뒤집는다고 해 봐요.',
            s: {I: 1, f: 440}, b: {I: 1, f: 440}, show: [], lit: [], keep: 1, fix: 1, ui: {flip: 1, i: 1}, after: {taps: 1, flip: 0}, ask: ['아주 낮은 음', '툭툭 하는 소리', '아무 소리도 안 난다'], ok: 1,
            yes: '맞았어요. 툭툭 소리예요', yp: '사람의 귀는 1초에 20번보다 느린 떨림을 음으로 듣지 못해요. 뒤집을 때마다 툭 하는 소리만 들려요.',
            why: ['1초에 20번은 넘게 떨려야 음으로 들려요.', '', '뒤집을 때마다 진동판이 갑자기 움직여요.'],
          },
          {
            h: '회색 물결과 똑같은<br>소리를 만들어 보세요', p: '크기는 이미 맞췄어요. 1초에 몇 번 오가게 하면 될까요?',
            s: {I: 1.5, f: 440}, b: {I: 1.5, f: 440}, act: 'f', show: [], fix: ['I'], ui: {ac: 1, graph: 1, snd: 1, ghost: {I: 1.5, f: 220}}, btn: '확인',
            ok: ({s}) => s.f === 220, yes: '맞았어요. 220번이에요', yp: '회색 물결은 간격이 2배로 넓어요. 440번의 절반인 220번, 한 옥타브 낮은 라예요.',
            no: ({s}) => (s.f > 220 ? '아직 물결이 더 촘촘해요. 횟수를 줄여 보세요.' : '이번에는 물결이 너무 성겨요.'),
          },
          {
            h: '스피커에 대고 말하면<br>코일에는 무슨 일이 생길까요?', p: '코일을 전지 대신 전류를 재는 검류계에 이었어요.',
            s: {I: 1, f: 440}, b: {I: 1, f: 440}, show: [], lit: [], keep: 1, fix: 1, ui: {mic: 1}, after: {mic: 2}, ask: ['아무 일도 없다', '전류가 생긴다', '자석이 약해진다'], ok: 1,
            yes: '맞았어요. 마이크가 돼요', yp: '목소리가 진동판과 코일을 흔들고, 자석 틈에서 움직이는 코일에 전류가 생겨요. 소리 에너지가 전기 에너지로 바뀌니 마이크예요.',
            why: ['목소리가 진동판을 떨게 해요. 코일도 함께 움직이겠지요.', '', '소리로는 자석이 약해지지 않아요.'],
          },
        ],
      },
    ],
    knobs: m => (m.ui.snd ? [ear(m)] : []),
    drop(m, id) { if (id === 'snd') toggle(); },
    draw(g, w, h, m) { if (m.ui.mic) return mic(g, w, h, m); if (m.ui.off) { const I = m.s.I; m.ui.run = 1; const t = m.t; m.t = 0; main(g, w, h, m); m.t = t; m.ui.run = 0; m.s.I = I; return; } main(g, w, h, m); },
  };

  /* ── 2. 설계하기: 종이컵 스피커 ── */
  const TURN = '#a2561f', film = s => clamp(round(s.film), 0, 2), pull = s => M.pull(s.B, s.N), wt = s => M.mass(s.N, film(s)), S = s => M.kit(s.B, s.N, film(s));
  const kgeo = m => {
    const {w, h, A, small} = m, H = h - A.y0, W = w - A.x0, z = small ? min(.62, H / 330) : min(1.32, H / 360), x = A.x0 + (small ? 50 : 104), y = A.y0 + H * (small ? .47 : .46);
    return {x, y, z, H, W, px: x + 205 * z, bx: x + (small ? 212 : 255) * z, r: w - (small ? 8 : 24), t: A.y0 + (small ? 4 : 10), b: h - (small ? 18 : 40)};
  };
  /* 손수 만든 스피커: 쌓은 자석, 컵 바닥에 붙인 코일, 진동판 */
  const craft = (g, m, G, dx) => {
    const {s} = m, {x, y, z} = G, k = film(s), n = max(1, round(s.B * 10)), X = v => x + v * z, Y = v => y + v * z;
    pen.box(g, X(-64), Y(-50), 16 * z, 185 * z, 3, '#a98257'); pen.box(g, X(-78), Y(128), 330 * z, 12 * z, 3, '#8d6a43');
    for (let i = 0; i < n; i++) { const a = X(-48 + i * 11); pen.box(g, a, Y(-20), 5.5 * z, 40 * z, 1.4, SP); pen.box(g, a + 5.5 * z, Y(-20), 5.5 * z, 40 * z, 1.4, NP); }
    /* 휴대폰과 코일로 가는 전선, 진동판을 붙드는 받침 */
    const d = v => X(v) + dx;
    pen.line(g, [[d(6), Y(-27)], [X(-14), Y(-44)], [X(-26), Y(-62)], [X(-34), Y(106)], [X(-28), Y(118)], [X(150), Y(118)]], '#b9791f', 2 * z); pen.line(g, [[d(22), Y(30)], [X(24), Y(80)], [X(34), Y(112)], [X(150), Y(112)]], '#b9791f', 2 * z);
    if (!(m.small && m.ui.pick)) phone(g, X(178), Y(110), z * .95);
    if (k) { const x1 = X(k === 1 ? 108 : 92), y1 = Y(k === 1 ? 53 : 56), n = 6; pen.line(g, Array.from({length: n + 1}, (_, i) => [mix(x1, x1 + dx, 1 - i / n) + (i % 2 ? 7 : -7) * z * (i && i < n ? 1 : 0), mix(y1, Y(128), i / n)]), '#c99a4e', 3 * z); } else for (const q of [27]) pen.line(g, [[X(q), Y(70)], [X(q), Y(128)]], '#8d99a6', 6 * z);
    if (k === 0) {
      pen.line(g, [[X(26), Y(-70)], [X(26), Y(70)]], 'rgba(120,170,220,.25)', 2 * z);
      pen.box(g, X(20), Y(-78), 14 * z, 14 * z, 3, '#8d99a6'); pen.box(g, X(20), Y(64), 14 * z, 14 * z, 3, '#8d99a6'); pen.line(g, [[X(34), Y(-70)], [X(34), Y(70)]], '#8d99a6', 3 * z);
      const q = dx * 1.5; g.beginPath(); g.moveTo(X(27), Y(-70)); g.quadraticCurveTo(X(20) - q * .6, Y(-42), X(27) + dx, Y(-22)); g.lineTo(X(27) + dx, Y(22)); g.quadraticCurveTo(X(20) - q * .6, Y(42), X(27), Y(70)); g.strokeStyle = '#7fb1dc'; g.lineWidth = 3 * z; g.stroke();
      g.fillStyle = 'rgba(150,195,235,.25)'; g.lineTo(X(40), Y(70)); g.lineTo(X(40), Y(-70)); g.closePath(); g.fill();
    } else {
      const c = k === 1 ? ['#fdf6ea', '#e9d9bd', '#c9ad80'] : ['#dcebf3', '#b4cfdd', '#7fa3b6'], a = k === 1 ? 34 : 46, b = k === 1 ? 62 : 58, L = k === 1 ? 118 : 96, th = k === 1 ? 3.4 : 9;
      const p = [[d(27), Y(-a)], [d(27 + L), Y(-b)], [d(27 + L), Y(b)], [d(27), Y(a)]], sd = g.createLinearGradient(0, Y(-b), 0, Y(b)); sd.addColorStop(0, c[1]); sd.addColorStop(.35, c[0]); sd.addColorStop(1, c[1]);
      pen.area(g, p, sd);
      pen.line(g, [p[1], p[0], p[3], p[2]], c[2], th * z);
      oval(g, d(27 + L), Y(0), 11 * z, b * z, k === 1 ? '#f3e7d1' : '#c6dbe6'); g.strokeStyle = c[2]; g.lineWidth = th * z * .8; g.stroke();
      if (k === 1) for (const q of [-.3, .1, .5]) pen.line(g, [[d(40), Y(q * 60)], [d(27 + L - 10), Y(q * 92)]], 'rgba(214,92,70,.55)', 5 * z);
    }
    /* 코일: 감은 수만큼 두꺼워진다 */
    const lay = max(1, round(s.N / 25));
    for (const q of [-1, 1]) for (let j = 0; j < lay; j++) for (let i = 0; i < 4; i++) wire(g, d(5 + i * 5.6), Y(q * (25 + j * 5.4)), 2.8 * z, 0);
  };
  /* 큰 진동판과 작은 진동판이 따로 든 스피커 통 */
  const tower = (g, w, h, m) => {
    const {small, A, ui, mem} = m, f = room(g, w, h, m), H = f - A.y0 - (small ? 8 : 24), W = H * .6, x = A.x0 + (w - A.x0) * (small ? .4 : .42), y = f - H, ph = still ? 0 : mem.ph || 0, z = H / 400, fs = small ? 13.5 : 18;
    g.save(); g.shadowColor = 'rgba(60,40,20,.3)'; g.shadowBlur = 18; g.shadowOffsetY = 6; pen.box(g, x - W / 2, y, W, H, 10 * z, '#9b6b41'); g.restore();
    for (let i = 0; i < 6; i++) pen.line(g, Array.from({length: 13}, (_, j) => [x - W / 2 + W * (.08 + i * .168) + sin(j * .7 + i) * 3 * z, y + H * j / 12]), 'rgba(90,55,25,.22)', 2 * z);
    const cone = (Y, R, k, c) => { pen.dot(g, x, Y, R * 1.16, '#c3cad2'); for (let i = 0; i < 6; i++) pen.dot(g, x + cos(i * PI / 3) * R * 1.08, Y + sin(i * PI / 3) * R * 1.08, max(1, R * .035), '#6b7681'); pen.dot(g, x, Y, R, '#2c353e'); const s = g.createRadialGradient(x, Y, 0, x, Y, R * .88 * k); s.addColorStop(0, c[1]); s.addColorStop(1, c[0]); pen.dot(g, x, Y, R * .88 * k, s); pen.dot(g, x, Y, R * .32 * k, c[2]); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(x - R * .1, Y - R * .12, R * .12, R * .08, -.6, 0, 7); g.fill(); };
    const y1 = y + H * .2, y2 = y + H * .66, r1 = 38 * z, r2 = 92 * z;
    cone(y1, r1, 1 + .015 * sin(ph * 9), ['#8fa0b0', '#c9d3dc', '#5d6a76']); cone(y2, r2, 1 + .035 * sin(ph * 1.2), ['#4d5a66', '#26303a', '#39444f']);
    for (const [Y, R, n, l, t] of [[y1, r1, small ? 26 : 34, 9, '높은 소리'], [y2, r2, small ? 30 : 44, 34, '낮은 소리']]) {
      const X0 = x + W / 2 + (small ? 10 : 24), L = small ? 74 : 190;
      pen.line(g, Array.from({length: 121}, (_, i) => [X0 + i / 120 * L, Y + sin(i / 120 * L / (l * (small ? .5 : 1)) * TAU - ph * (l < 20 ? 3 : 1)) * (l < 20 ? 7 : 20) * (small ? .6 : 1)]), SND, small ? 2 : 3.4);
      pen.text(g, t, X0 + L / 2, Y + n, fs, {c: SND, w: 600});
    }
    if (ui.look > 1) { pen.chip(g, '작고 가벼워요', x - W / 2 - (small ? 8 : 18), y1, small ? 13 : 16, {al: 'right', W: w}); pen.chip(g, '크고 무거워요', x - W / 2 - (small ? 8 : 18), y2, small ? 13 : 16, {al: 'right', W: w}); } else pen.chip(g, '이 진동판은?', x - W / 2 - (small ? 8 : 18), y1, small ? 13 : 16, {al: 'right', c: C.red, W: w});
  };
  const swatch = (g, k, x, y, z, on, small) => {
    card(g, x - 38 * z, y - 30 * z, 76 * z, 60 * z, 8);
    if (on) { g.beginPath(); g.roundRect(x - 38 * z, y - 30 * z, 76 * z, 60 * z, 8); g.strokeStyle = C.ink; g.lineWidth = small ? 2 : 3; g.stroke(); }
    if (k === 0) { pen.dot(g, x, y - 8 * z, 15 * z, 'rgba(150,195,235,.5)'); g.strokeStyle = '#7fb1dc'; g.lineWidth = 3 * z; g.stroke(); for (const q of [-5, 3]) pen.line(g, [[x - 8 * z + q * z, y - 4 * z], [x + 4 * z + q * z, y - 15 * z]], '#fff', 2 * z); } else if (k === 1) { pen.area(g, [[x - 13 * z, y - 23 * z], [x + 13 * z, y - 23 * z], [x + 9 * z, y + 7 * z], [x - 9 * z, y + 7 * z]], '#efe0c4'); pen.line(g, [[x - 14 * z, y - 23 * z], [x + 14 * z, y - 23 * z]], '#c9ad80', 3 * z); pen.line(g, [[x - 11 * z, y - 9 * z], [x + 11 * z, y - 9 * z]], '#d65c46', 4 * z); } else { pen.box(g, x - 15 * z, y - 21 * z, 30 * z, 28 * z, 4 * z, '#b4cfdd'); pen.box(g, x - 17 * z, y - 24 * z, 34 * z, 6 * z, 2, '#7fa3b6'); }
    pen.text(g, ['비닐 랩', '종이컵', small ? '플라스틱' : '플라스틱 통'][k], x, y + 19 * z, small ? 13 : 14, {halo: 0, w: 600});
  };
  const spots = m => { const G = kgeo(m), small = m.small, z = small ? .88 : 1.25, d = small ? 69 : 104, x = G.r - 38 * z; return [0, 1, 2].map(i => ({id: 'f' + i, x: x - (2 - i) * d, y: G.b - (small ? 26 : 34), w: 38 * z, h: 32 * z, z})); };
  /* 처음(회색)과 지금(색)을 견주는 막대 */
  const bars = (g, m, G, list) => {
    const {small, s, b, ui} = m, x0 = G.bx, W = G.r - x0, Hm = (ui.pick ? spots(m)[0].y - spots(m)[0].h - 10 : G.b) - G.t, rh = min((Hm - (small ? 8 : 16)) / list.length, (small ? 58 : 108) + (ui.goal ? (small ? 14 : 26) : 0)), H = rh * list.length + (small ? 8 : 16), px = small ? 13 : 16, bh = small ? 9 : 17;
    const T = G.t + (ui.pick ? 0 : (Hm - H) * .4);
    card(g, x0, T, W, H);
    list.forEach(([n, f, c, hi, u, d], i) => {
      const y = T + (small ? 6 : 10) + rh * i, L = W - (small ? 20 : 40) - (small ? 46 : 92), X = x0 + (small ? 9 : 18), a = f(b), v = f(s), k = v / a, Y = y + (small ? 23 : 38);
      pen.text(g, ui.goal ? `${n} ${num(v, d)} ${u}` : n, X, y + (small ? 9 : 14), px, {al: 'left', halo: 0, w: 600, c});
      if (ui.two) { pen.box(g, X, Y - 1, max(2, L * a / hi), bh, 3, '#c3cbd4'); if (!small && !ui.goal) pen.text(g, `${num(a, d)} ${u}`, X + L * a / hi + 7, Y + bh / 2, 14.5, {al: 'left', halo: 0, c: C.soft}); }
      const y2 = Y + (ui.two ? bh + (small ? 2 : 5) : 4);
      pen.box(g, X, y2, max(2, L * v / hi), bh, 3, c);
      if (!ui.goal) pen.text(g, ui.two && small ? (abs(k - 1) < .005 ? '그대로' : `${trim(k, 2)}배`) : `${num(v, d)} ${u}`, X + L * v / hi + (small ? 5 : 7), y2 + bh / 2, small ? 13 : 15, {al: 'left', halo: 0, c, w: 600});
      if (ui.two && !small) pen.chip(g, abs(k - 1) < .005 ? '그대로' : `${trim(k, 2)}배`, x0 + W - 14, y + 14, 16, {al: 'right', c});
      if (ui.goal && i === list.length - 1) { const q = X + L * ui.goal / hi; pen.line(g, [[q, Y - (small ? 2 : 8)], [q, y2 + bh + 8]], C.red, small ? 2 : 3, [5, 4]); pen.text(g, `목표 ${ui.goal}`, q, y2 + bh + (small ? 15 : 22), small ? 13 : 15, {c: C.red, w: 600, halo: 4}); }
    });
  };
  const LIST = {F: ['코일이 받는 힘', pull, PUSH, 1.35, 'N', 2], w: ['떨리는 무게', wt, '#5f6b78', 21, 'g', 1], S: ['소리의 크기', S, SND, 104, 'mPa', 0]};
  const build = {
    k: '설계하기', nick: '종이컵 스피커 만들기',
    s: {B: .2, N: 100, film: 1}, b: {B: .2, N: 100, film: 1}, act: 'N', cols: '1.1fr 1.15fr 1.15fr',
    n: {
      B: {i: 1, at: [0, 0], n: '자석의 세기', u: 'T', d: 1, min: .1, max: .4, step: .1, x0: 0, c: MAG, t: MAGT},
      N: {i: 1, at: [0, 1], n: '코일을 감은 수', u: '번', min: 20, max: 200, step: 10, x0: 0, c: TURN},
      F: {at: [1, 0], n: '코일이 받는 힘', u: 'N', d: 2, c: PUSH, f: pull, e: s => `전류는 ${num(M.amp(s.N), 2)} A`},
      w: {at: [1, 1], n: '떨리는 무게', u: 'g', d: 1, c: '#5f6b78', f: wt, e: s => `${M.FILM[film(s)].name} ${M.FILM[film(s)].g} g + 코일 ${num(M.KIT.gram * s.N, 1)} g`},
      S: {at: [2, .5], n: '소리의 크기', u: 'mPa', c: SND, f: S, e: () => '힘 ÷ 떨리는 무게에 비례해요'},
    },
    l: [['B', 'F', '셀수록 세게 밀어요'], ['N', 'F'], ['N', 'w', '감을수록 무거워요'], ['F', 'S'], ['w', 'S']],
    enter(m) { hush(); if (!m.ui.keepfilm) m.s.film = m.ui.film ?? 1; m.b.film = m.ui.film0 ?? 1; },
    tick(m, e) { m.mem.ph = ((m.mem.ph || 0) + e * TAU * 1.3) % (TAU * 1000); if (m.ui.snd) sing(440, S(m.s) / 104); },
    steps: [
      {
        k: '예상', h: '코일을 2배로 감으면<br>소리도 2배로 커질까요?', p: '종이컵 바닥에 코일을 붙이고 자석을 가까이 댄 스피커예요. 50번 감은 코일을 100번으로 바꿔요.',
        s: {B: .2, N: 50}, b: {B: .2, N: 50}, show: [], fix: 1, ui: {}, ask: ['2배로 커진다', '조금만 커진다', '오히려 작아진다'],
        a: {
          h: '2배로 감았는데<br>1.1배밖에 안 커져요', show: ['S'], s: {B: .2, N: 100}, ui: {bars: ['S'], two: 1},
          p: ['코일이 받는 힘은 세져요. 그런데 잃는 것도 있어요.', '맞아요. 힘이 세지는 만큼 잃는 것도 있어요.', '작아지지는 않아요. 다만 얻는 만큼 잃는 것이 있어요.'],
        },
        go: '무엇을 잃었을까요?',
      },
      {
        k: '저항', h: '길게 감으면 저항도 커져서<br>전류가 줄어요', p: '전선이 2배로 길어지면 힘을 받는 길이도 2배예요. 하지만 저항이 커져 전류가 0.36 A에서 0.28 A로 줄어요. 그래서 힘은 1.56배예요.',
        s: {B: .2, N: 100}, b: {B: .2, N: 50}, show: ['F'], lit: ['N', 'F'], fix: 1, ui: {bars: ['F'], two: 1},
      },
      {
        k: '무게', h: '감은 만큼 무거워져서<br>움직임이 둔해져요', p: '컵과 함께 떨리는 무게가 1.41배가 돼요. 힘 1.56배를 무게 1.41배로 나누면 1.11배, 이것이 커진 소리예요.',
        s: {B: .2, N: 100}, b: {B: .2, N: 50}, show: ['F', 'w', 'S'], lit: ['N', 'F', 'w', 'S'], fix: 1, ui: {bars: ['F', 'w', 'S'], two: 1},
      },
      {
        k: '자석', h: '센 자석으로 바꾸면<br>잃는 것 없이 커져요', p: '자석은 떨리지 않으니 무거워도 괜찮아요. 자기장이 2배면 힘이 2배, 소리도 2배예요. 좋은 스피커가 뒤에 무거운 자석을 다는 까닭이에요.',
        s: {B: .4, N: 100}, b: {B: .2, N: 100}, act: 'B', show: ['F', 'w', 'S'], lit: ['B', 'F', 'S'], fix: 1, ui: {bars: ['F', 'w', 'S'], two: 1},
      },
      {
        k: '진동판', h: '가볍고 단단한 진동판이<br>공기를 잘 밀어요', p: '아래 그림을 눌러 진동판을 바꿔 보세요. 비닐은 가볍지만 흐물거려 공기를 못 밀고, 플라스틱 통은 단단하지만 무거워요. 종이컵이 가장 커요.',
        s: {B: .2, N: 100}, b: {B: .2, N: 100}, show: ['F', 'w', 'S'], lit: ['w', 'S'], fix: 1, ui: {bars: ['w', 'S'], two: 1, pick: 1, film: 0},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${M.FILM[film(s)].name}에 ${num(s.N)}번 감은<br>스피커는 ${num(S(s))} mPa이에요`, p: '자석, 감은 수, 진동판을 바꿔 더 큰 소리를 내 보세요. 2 V짜리 라 소리를 넣었어요. 1 m 앞의 값이고 모형으로 계산했어요.',
        s: {B: .3, N: 60}, b: {B: .2, N: 100}, ui: {bars: ['F', 'w', 'S'], pick: 1, snd: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '소리가 가장 커지는<br>감은 수를 찾아보세요', p: '자석은 0.2 T, 진동판은 종이컵이에요. 많이 감을수록 좋을까요?',
            s: {B: .2, N: 180}, b: {B: .2, N: 180}, show: ['F', 'w', 'S'], fix: ['B'], ui: {bars: ['F', 'w', 'S']}, btn: '이걸로 정하기',
            ok: ({s}) => s.N >= 90 && s.N <= 100, yes: ({s}) => `맞았어요. ${num(s.N)}번쯤이 가장 커요`, yp: '적게 감으면 힘이 모자라고, 많이 감으면 저항과 무게가 늘어요. 얻는 것과 잃는 것이 맞서는 가운데쯤에 가장 좋은 값이 있어요.',
            no: ({s}) => (s.N > 100 ? '감은 수를 줄이면 소리가 더 커져요.' : '조금 더 감으면 소리가 더 커져요.'),
          },
          {
            h: '목표 70 mPa을 넘으려면<br>무엇을 바꿔야 할까요?', p: '지금은 자석 0.2 T, 종이컵, 100번으로 49 mPa이에요. 하나만 바꿀 수 있어요.',
            s: {B: .2, N: 100}, b: {B: .2, N: 100}, act: 'B', show: ['S'], fix: 1, ui: {bars: ['S'], goal: 70}, after: {two: 1}, then: m => { m.to({B: .3}); }, ask: ['코일을 200번으로 감는다', '자석을 0.3 T로 바꾼다', '플라스틱 통으로 바꾼다'], ok: 1,
            yes: '맞았어요. 자석을 바꿔요', yp: '자기장이 1.5배면 소리도 1.5배, 약 73 mPa이에요. 코일을 더 감거나 무거운 통을 쓰면 오히려 작아져요.',
            why: ['100번이 가장 좋은 값에 가까웠어요. 더 감으면 저항과 무게가 늘어요.', '', '단단하지만 4배 무거워서 소리가 절반으로 줄어요.'],
          },
          {
            h: '높은 소리를 내는 작은 스피커,<br>진동판은 어떤 것이 좋을까요?', p: '높은 소리를 내려면 1초에 만 번 넘게 앞뒤로 방향을 바꿔야 해요.',
            s: {B: .2, N: 60}, b: {B: .2, N: 60}, show: [], lit: [], keep: 1, fix: 1, ui: {look: 1}, after: {look: 2}, ask: ['크고 무거운 것', '작고 가벼운 것', '무엇이든 똑같다'], ok: 1,
            yes: '맞았어요. 작고 가벼워야 해요', yp: '재빨리 방향을 바꾸려면 가벼워야 해요. 그래서 큰 스피커 통에는 낮은 소리를 맡는 큰 진동판과 높은 소리를 맡는 작은 진동판이 따로 들어 있어요.',
            why: ['무거우면 재빨리 방향을 바꾸지 못해요.', '', '같은 힘으로 밀 때 무거운 것과 가벼운 것 가운데 어느 쪽이 재빨리 움직일까요?'],
          },
        ],
      },
    ],
    knobs: m => [...(m.ui.pick ? spots(m) : []), ...(m.ui.snd ? [{...ear(m), y: m.h - (m.small ? 9 : 16), h: m.small ? 9 : 15}] : [])].filter(k => k.id !== 'snd' || !m.small),
    drop(m, id) { if (id === 'snd') toggle(); else { m.s.film = +id[1]; m.dirty = true; } },
    draw(g, w, h, m) {
      const {s, ui, small} = m, G = kgeo(m), ph = still ? 0 : m.mem.ph || 0;
      if (ui.look) return tower(g, w, h, m);
      room(g, w, h, m);
      const amp = clamp(S(s) / 100, .04, 1) * (small ? 5 : 10), x0 = G.px - (film(s) === 0 ? 150 : film(s) === 2 ? 60 : 30) * G.z;
      air(g, x0, G.bx - (ui.bars ? 8 : -(G.r - G.bx)), G.y - 62 * G.z, G.y + 62 * G.z, u => amp * cos(u / (small ? 46 : 92) * TAU - ph), small);
      craft(g, m, G, amp * .8 * cos(ph));
      pen.chip(g, `코일 ${num(s.N)}번`, G.x + 10 * G.z, G.y - (small ? 88 : 100) * G.z, small ? 13 : 16, {c: TURN, W: w});
      pen.chip(g, `자석 ${num(s.B, 1)} T`, G.x + (small ? 4 : -4) * G.z, G.y + (small ? 92 : 76) * G.z, small ? 13 : 16, {c: MAGT, W: w});
      if (ui.bars) bars(g, m, G, ui.bars.map(k => LIST[k]));
      if (ui.pick) for (const [i, k] of spots(m).entries()) swatch(g, i, k.x, k.y, k.z, i === film(s), small);
      if (ui.snd && !small) { const k = {x: ear(m).x, y: h - 16}; pen.chip(g, on ? '♪ 소리 끄기' : '♪ 소리 듣기', k.x, k.y, 15, {c: '#fff', bg: on ? NOTE : m.hot === 'snd' ? '#3a4855' : C.ink}); }
    },
  };
  Flow.add('P25-01', {parts: [desk, build]});
})();
