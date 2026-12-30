/* G2-01 전기 선속과 가우스 법칙
   ① 한 면: 빗속의 양동이, 두 금속판 사이에 세워 돌리는 50 cm × 40 cm 철사 틀. 입체 장면은 m, 틀의 가운데가 원점이고 전기장은 +x 쪽
   ② 닫힌 면: 대전된 구슬을 둘러싼 상상의 면. 전기력선은 1 nC 마다 12개. 평면 장면은 cm, 처음 구슬이 원점
   자주는 전기장, 초록은 면, 주황은 선속, 빨강과 파랑은 +전하와 −전하. 계산은 G2-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G2_01;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, atan2, hypot, exp} = Math;
  const POS = C.red, NEG = '#2a6fb0', EF = C.plum, SURF = C.green, FLX = C.orange, FLXT = C.orangeT, INTO = '#2a6fb0', PALE = 'rgba(126,112,160,.34)', GREY = '#76838f';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const ease = k => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };
  const oval = (g, x, y, a, b, c, t = 0) => { g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fillStyle = c; g.fill(); };
  const veil = (g, m, h, c = '250,249,254') => { const x = m.A.x0; if (c === '250,249,254') crown(g, m, m.w); if (!x) return; const s = g.createLinearGradient(x - 50, 0, x + 24, 0); s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 49, h); g.fillStyle = s; g.fillRect(x - 50, 0, 74, h); };
  const lab = (g, w, h, m) => { pen.fade(g, 0, 0, w, h, '#ebe5f8', '#fbfafe'); };
  const head = (g, x, y, a, r, c) => pen.area(g, [[x + cos(a) * r, y + sin(a) * r], [x + cos(a + 2.5) * r, y + sin(a + 2.5) * r], [x + cos(a - 2.5) * r, y + sin(a - 2.5) * r]], c);
  const bead = (g, x, y, r, q, a = 1) => {
    g.save(); g.globalAlpha *= a; g.shadowColor = 'rgba(50,30,90,.3)'; g.shadowBlur = 6; g.shadowOffsetY = 2; pen.dot(g, x, y, r, q > 0 ? POS : NEG); g.shadowColor = 'transparent';
    const s = g.createRadialGradient(x - r * .4, y - r * .5, r * .05, x, y, r); s.addColorStop(0, q > 0 ? '#f0a297' : '#9cc4ea'); s.addColorStop(.55, q > 0 ? '#d64a38' : '#3b7fc4'); s.addColorStop(1, q > 0 ? '#ad2f20' : '#1f5a94'); pen.dot(g, x, y, r, s);
    const w = max(2, r * .26); pen.line(g, [[x - r * .5, y], [x + r * .5, y]], '#fff', w); if (q > 0) pen.line(g, [[x, y - r * .5], [x, y + r * .5]], '#fff', w); g.restore();
  };
  /* 맨 위 막대의 글씨가 선에 묻히지 않게 */
  const crown = (g, m, w) => { if (!m.A.x0) return; const s = g.createLinearGradient(0, 0, 0, 78); s.addColorStop(0, 'rgba(236,230,248,1)'); s.addColorStop(.62, 'rgba(236,230,248,.94)'); s.addColorStop(1, 'rgba(236,230,248,0)'); g.fillStyle = s; g.fillRect(0, 0, w, 78); };
  const nC = q => `${q > 0 ? '+' : '−'}${abs(q)} nC`, FU = 'N·m²/C';

  /* ══ 1. 한 면 ══ */
  const FX = s => M.through(s.E, s.th), PA = s => M.facing(s.th), PL = .62, HW = .25, HH = .2, YAW = -35 * PI / 180, PIT = 23 * PI / 180;
  const view = (m, x0, x1, y0, y1, o = {}) => {
    const z = min((x1 - x0) / (o.W || 1.46), (y1 - y0) / (o.H || 1.04)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + (o.dy || 0) * z, ca = cos(YAW), sa = sin(YAW), cb = cos(PIT), sb = sin(PIT);
    return {z, cx, cy, P: (x, y, u = 0) => { const X = x * ca - y * sa, Y = x * sa + y * ca; return [cx + X * z, cy - (u * cb + Y * sb) * z]; }, floor: (px, py) => { const X = (px - cx) / z, Y = -(py - cy) / z / sb; return [X * ca + Y * sa, -X * sa + Y * ca]; }};
  };
  const quad = (V, x, y, u) => [[x, -y, -u], [x, y, -u], [x, y, u], [x, -y, u]].map(p => V.P(...p));
  /* 받침대에 세운 금속판 */
  const plate = (g, m, V, x, q, a) => {
    const {small} = m, p = quad(V, x, .36, .27), b = V.P(x, 0, -.27), f = V.P(x, 0, -.36);
    g.save(); g.globalAlpha *= a;
    oval(g, f[0], f[1], V.z * .1, V.z * .035, '#8d98a5'); pen.line(g, [b, f], '#6d7986', small ? 3 : 6);
    const s = g.createLinearGradient(p[0][0], p[3][1], p[1][0], p[1][1]); s.addColorStop(0, q > 0 ? '#eab0a6' : '#a9c6e6'); s.addColorStop(1, q > 0 ? '#f6d9d3' : '#d6e5f4');
    pen.area(g, p, s); pen.line(g, [...p, p[0]], q > 0 ? '#c4604f' : '#4b86c2', small ? 1.4 : 2.2);
    g.restore();
    for (const y of [-.27, -.09, .09, .27]) for (const u of [-.18, 0, .18]) { const [X, Y] = V.P(x, y, u), r = small ? 2.8 : 5.4, c = q > 0 ? POS : NEG, w = small ? 1.3 : 2.4; pen.line(g, [[X - r, Y], [X + r, Y]], c, w); if (q > 0) pen.line(g, [[X, Y - r], [X, Y + r]], c, w); }
  };
  /* 틀과 전기력선. th 는 면의 앞쪽(초록 화살표)과 전기장이 이루는 각 */
  const rig = (g, m, V, E, th, o = {}) => {
    const {small} = m, t = th * PI / 180, ct = cos(t), st = sin(t), at = (u, z) => V.P(u * st, u * ct, z), n = [ct, -st], see = n[0] * -sin(YAW) + n[1] * -cos(YAW) > 0, front = ct * (see ? 1 : -1) > 0;
    const B = M.beams(E).map(b => { const y = b.y * .5, z = b.z * .4, on = abs(b.y) < abs(ct) / 2 - 1e-9, x = abs(ct) < 1e-6 ? (y * st > 0 ? 9 : -9) : clamp(y * st / ct, -PL, PL); return {y, z, on, x}; }).sort((a, b) => b.y - a.y);
    const wd = small ? 1.5 : 2.6, go = still ? .5 : (m.t * .35) % 1, seg = (b, f) => { const [p, q] = f === front ? [b.x, PL] : [-PL, b.x]; if (q - p < .01) return; const c = b.on ? EF : PALE; pen.line(g, [V.P(p, b.y, b.z), V.P(q, b.y, b.z)], c, b.on ? wd : wd * .8); };
    const heads = f => { for (const b of B) for (const k of [0, .5]) { const x = -PL + .08 + (1.24 - .12) * ((go + k + b.y * .7 + 1) % 1); if ((x > b.x) === (f === front)) { const [X, Y] = V.P(x, b.y, b.z), [U, W] = V.P(x + .01, b.y, b.z); head(g, X, Y, atan2(W - Y, U - X), small ? 3.6 : 6.4, b.on ? EF : 'rgba(126,112,160,.5)'); } } };
    plate(g, m, V, -PL, 1, 1);
    /* 각도판과 받침 */
    const disc = r => Array.from({length: 49}, (_, i) => V.P(r * cos(i * PI / 24), r * sin(i * PI / 24), -.36));
    pen.area(g, disc(.2).map(([x, y]) => [x, y + (small ? 3 : 6)]), '#a98d63'); pen.area(g, disc(.2), '#ead9b8');
    for (let i = 0; i <= 12; i++) { const a = i * PI / 12, r = i % 2 ? .175 : .155; pen.line(g, [V.P(r * cos(a), -r * sin(a), -.36), V.P(.195 * cos(a), -.195 * sin(a), -.36)], '#8a6a46', small ? 1 : 1.6); }
    pen.line(g, [V.P(0, 0, -.36), V.P(.15 * n[0], .15 * n[1], -.36)], SURF, small ? 1.6 : 2.6);
    pen.line(g, [V.P(0, 0, -.36), V.P(0, 0, -HH)], '#6d5a48', small ? 3 : 6);
    if (o.shade) {
      const k = abs(ct) * HW, p = [[PL, -k, -HH], [PL, k, -HH], [PL, k, HH], [PL, -k, HH]].map(q => V.P(...q));
      for (const q of [-1, 1]) for (const z of [-1, 1]) pen.line(g, [at(q * HW, z * HH), V.P(PL, q * HW * ct, z * HH)], 'rgba(179,79,5,.55)', small ? 1 : 1.6, [5, 4]);
      plate(g, m, V, PL, -1, .55); pen.area(g, p, 'rgba(224,112,28,.42)'); pen.line(g, [...p, p[0]], FLX, small ? 1.6 : 2.6);
    }
    B.forEach(b => seg(b, false)); heads(false);
    /* 틀에 비눗막처럼 펼친 면 */
    const f = [at(-HW, -HH), at(HW, -HH), at(HW, HH), at(-HW, HH)];
    pen.area(g, f, see ? 'rgba(70,170,115,.24)' : 'rgba(110,125,135,.26)');
    pen.line(g, [at(-HW * .7, HH * .75), at(-HW * .2, HH * .75)], 'rgba(255,255,255,.7)', small ? 2 : 4);
    const back = n[0] * -sin(YAW) + n[1] * -cos(YAW), arrow = () => { if (o.n === 0) return; const [p, q] = [V.P(0, 0), V.P(.25 * n[0], .25 * n[1])]; pen.arrow(g, p[0], p[1], q[0], q[1], SURF, small ? 3.6 : 6.4); };
    if (back < 0) arrow();
    pen.line(g, [...f, f[0]], '#53626f', small ? 3.4 : 6.4); pen.line(g, [...f, f[0]], '#cfd9e1', small ? 1.2 : 2.2);
    B.forEach(b => seg(b, true)); heads(true);
    for (const b of B) if (b.on) { const [x, y] = V.P(b.x, b.y, b.z), c = ct > 0 ? FLX : INTO; pen.dot(g, x, y, small ? 2.6 : 4.8, '#fff'); pen.dot(g, x, y, small ? 1.9 : 3.5, c); }
    if (back >= 0) arrow();
    if (o.arc && th > 4) { const r = .15, L = Array.from({length: 25}, (_, i) => V.P(r * cos(t * i / 24), -r * sin(t * i / 24))), a = V.P(.2 * cos(t / 2), -.2 * sin(t / 2)); pen.line(g, [V.P(0, 0), V.P(.24, 0)], 'rgba(35,48,59,.6)', small ? 1.4 : 2, [4, 4]); pen.line(g, L, SURF, small ? 1.8 : 3); const e = V.P(.27, 0), k = m.ui.k; pen.chip(g, `${num(th)}°`, k ? e[0] : a[0] + (small ? 5 : 9), k ? e[1] - (small ? 9 : 14) : a[1] + (small ? 9 : 16), small ? 13 : 16, {c: SURF, W: m.w}); }
    if (!o.shade) plate(g, m, V, PL, -1, .5);
    return {n: B.filter(b => b.on).length, all: B.length, tip: V.P(.25 * n[0], .25 * n[1])};
  };
  /* 위에서 내려다본 모습 */
  const above = (g, w, h, m, th) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 12 : 26), x1 = w - (small ? 70 : 150), y0 = A.y0 + (small ? 10 : 22), y1 = h - (small ? 12 : 26), cy = (y0 + y1) / 2, U = (y1 - y0) / .62, cx = mix(x0, x1, .47), t = th * PI / 180, ct = cos(t), st = sin(t), W = U * .5, pw = small ? 8 : 14, yy = v => cy + v * W;
    pen.box(g, x0 - pw, y0, pw, y1 - y0, 3, '#e9a99e'); pen.box(g, x1, y0, pw, y1 - y0, 3, '#a9c6e6');
    const k = abs(ct) / 2; g.fillStyle = 'rgba(224,112,28,.13)'; g.fillRect(x0, yy(-k), x1 - x0, 2 * k * W);
    const go = still ? .3 : (m.t * .3) % 1;
    for (let i = 0; i < 16; i++) {
      const v = (i + .5) / 16 - .5, on = abs(v) < k - 1e-9, y = yy(v), c = on ? EF : PALE;
      pen.line(g, [[x0, y], [x1, y]], c, on ? (small ? 1.7 : 2.8) : small ? 1.3 : 2);
      for (const q of [0, .5]) head(g, mix(x0 + 10, x1 - 6, (go + q + i * .37) % 1), y, 0, small ? 3.8 : 6.6, on ? EF : 'rgba(126,112,160,.5)');
    }
    /* 틀(위에서 보면 막대기 하나). 화살표는 면의 앞쪽 */
    const e = q => [cx + q * W / 2 * st, cy - q * W / 2 * ct * -1 * -1], a = e(1), b = e(-1);
    pen.line(g, [a, b], '#4d5c69', small ? 5 : 9); pen.line(g, [a, b], '#8fd0ab', small ? 2 : 3.6);
    for (let i = 0; i < 16; i++) { const v = (i + .5) / 16 - .5; if (abs(v) < k - 1e-9) { const x = cx - v * W * st / ct; pen.dot(g, x, yy(v), small ? 2.8 : 5, '#fff'); pen.dot(g, x, yy(v), small ? 2 : 3.6, FLX); } }
    pen.dot(g, cx, cy, small ? 3 : 5, '#4d5c69');
    if (th > 3) { const r = small ? 30 : 58; pen.line(g, [[cx, cy], [cx + r * 1.25, cy]], 'rgba(35,48,59,.65)', small ? 1.5 : 2.2, [4, 4]); g.beginPath(); g.arc(cx, cy, r, 0, t); g.strokeStyle = SURF; g.lineWidth = small ? 2 : 3.4; g.stroke(); }
    pen.arrow(g, cx, cy, cx + (small ? 44 : 84) * ct, cy + (small ? 44 : 84) * st, SURF, small ? 3.6 : 6.4);
    if (th > 3) pen.chip(g, `${num(th)}°`, cx + (small ? 45 : 86) * cos(t / 2), cy + (small ? 45 : 86) * sin(t / 2), small ? 13 : 16, {al: 'left', c: SURF});
    const X = x1 + pw + (small ? 9 : 18); pen.span(g, X, yy(-k), X, yy(k), FLX, small ? 2.4 : 3.8, small ? 4 : 7);
    pen.chip(g, th < 4 ? '폭 그대로' : small ? `${num(abs(ct), 2)}배` : `폭 ${num(abs(ct), 2)}배`, X + (small ? 4 : 8), cy, small ? 13 : 16, {al: 'left', c: FLXT, W: w});
    const n = M.hits(200, th); pen.chip(g, `16개 가운데 ${n}개`, cx - (small ? 60 : 130), y0 + (small ? 6 : 6), small ? 13 : fs, {c: EF, W: w, al: 'center'});
  };
  /* 빗속의 양동이 둘 */
  const pail = (g, x, y, w, a, sm) => {
    const H = w * .95, b = w * .36, k = w * .11;
    g.save(); g.translate(x, y); g.rotate(a);
    const s = g.createLinearGradient(-w / 2, 0, w / 2, 0); s.addColorStop(0, '#5a8fc0'); s.addColorStop(.35, '#a9cdec'); s.addColorStop(1, '#3f75a8');
    g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(-b, H); g.quadraticCurveTo(0, H + k * 1.6, b, H); g.lineTo(w / 2, 0); g.closePath(); g.fillStyle = s; g.fill();
    for (const q of [.3, .68]) { const r = mix(w / 2, b, q); g.beginPath(); g.ellipse(0, H * q, r, k * .9, 0, 0, PI); g.strokeStyle = 'rgba(40,80,120,.35)'; g.lineWidth = sm ? 1.2 : 2; g.stroke(); }
    oval(g, 0, 0, w / 2, k, '#2f5f8c'); g.beginPath(); g.ellipse(0, 0, w / 2, k, 0, 0, 7); g.strokeStyle = '#dcebf8'; g.lineWidth = sm ? 2 : 3.6; g.stroke();
    g.restore();
  };
  const rain = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, gy = h - (small ? 16 : 40), pw = min(W * .26, small ? 96 : 190), y0 = A.y0 + (h - A.y0) * (small ? .36 : .36), L = [[A.x0 + W * (small ? .22 : .24), 0], [A.x0 + W * (small ? .68 : .68), 60]], on = ui.got;
    pen.fade(g, 0, 0, w, gy, '#c9d6e6', '#eef3f8'); pen.fade(g, 0, gy, w, h - gy, '#a9b98a', '#8fa172');
    for (let i = 0; i < 7; i++) { const x = A.x0 + W * (i / 6), r = (small ? 18 : 40) * (1 + i % 3 * .25); oval(g, x, A.y0 - (small ? 4 : 42), r * 2, r, 'rgba(120,136,158,.35)'); }
    const mouth = (x, d, q) => [x + q * pw / 2 * cos(d * PI / 180), y0 + (small ? 10 : 20) * (d ? 1 : 1) + q * pw / 2 * sin(d * PI / 180)];
    if (on) for (const [x, d] of L) { const k = pw / 2 * cos(d * PI / 180); g.fillStyle = 'rgba(70,140,210,.2)'; g.beginPath(); g.moveTo(x - k, 0); g.lineTo(x + k, 0); g.lineTo(...mouth(x, d, 1)); g.lineTo(...mouth(x, d, -1)); g.fill(); }
    const drops = f => { const n = small ? 46 : 84, t = still ? .4 : m.t; for (let i = 0; i < n; i++) { const x = A.x0 - 40 + (W + 60) * ((i * .618034) % 1), v = .55 + (i * .37 % .3), len = small ? 11 : 22; let end = gy, hit = 0; for (const [bx, d] of L) { const k = pw / 2 * cos(d * PI / 180); if (abs(x - bx) < k) { end = y0 + (small ? 10 : 20) + (x - bx) * Math.tan(d * PI / 180); hit = 1; } else if (d ? abs(x - bx + pw * .32) < pw * .62 : 0) end = y0 + pw * .5; } const y = ((t * v + i * .731) % 1) * (end + len) - len; if (hit === f) pen.line(g, [[x, max(0, y)], [x, max(0, min(end, y + len))]], hit && on ? '#2f7fc4' : 'rgba(80,120,170,.62)', small ? 1.5 : 2.4); } };
    drops(0);
    /* 받침 상자 */
    for (const [x, d] of L) {
      const top = y0 + (small ? 10 : 20) + pw * (d ? .72 : 1.02), bw = pw * (d ? .92 : .86), bx = x - (d ? pw * .72 : 0);
      pen.box(g, bx - bw / 2, top, bw, gy - top + 3, 3, '#c49a63'); for (let q = 0; q < 3; q++) pen.line(g, [[bx - bw / 2 + 2, mix(top, gy, (q + .5) / 3)], [bx + bw / 2 - 2, mix(top, gy, (q + .5) / 3)]], '#a47c49', small ? 1.2 : 2); pen.box(g, bx - bw / 2 - 3, top - 3, bw + 6, small ? 4 : 8, 2, '#dab581');
      pail(g, ...mouth(x, d, 0), pw, d * PI / 180, small);
    }
    drops(1);
    /* 마주 보는 폭과 받은 물 */
    L.forEach(([x, d], i) => {
      const k = pw / 2 * cos(d * PI / 180), y = A.y0 + (small ? 12 : 26);
      if (on) { pen.span(g, x - k, y, x + k, y, FLX, small ? 2.6 : 4, small ? 4 : 7); pen.chip(g, i ? '폭이 절반' : '비를 마주 보는 폭', x, y + (small ? 17 : 28), small ? 13 : fs, {c: FLXT, W: w}); }
      else if (d) { const [ax, ay] = mouth(x, d, 0), r = pw * .62; pen.line(g, [[ax, ay], [ax + r * 1.05, ay]], 'rgba(35,48,59,.65)', small ? 1.4 : 2.2, [5, 4]); g.beginPath(); g.arc(ax, ay, r, 0, PI / 3); g.strokeStyle = SURF; g.lineWidth = small ? 2 : 3.4; g.stroke(); pen.chip(g, '60°', ax + r * .96 + (small ? 3 : 6), ay + r * .56, small ? 13 : fs, {al: 'left', c: SURF, W: w}); }
      const cw = small ? 22 : 42, ch = small ? 62 : 128, X = x + (d ? pw * .5 : -pw * .5 - cw * .75), lv = on ? (still ? 1 : ease(m.t / 3.4)) * (d ? .4 : .8) : 0;
      if (small && !on) return;
      pen.box(g, X - cw / 2, gy - ch, cw, ch, 4, 'rgba(255,255,255,.72)'); pen.box(g, X - cw / 2 + 2, gy - 2 - (ch - 6) * lv, cw - 4, (ch - 6) * lv, 3, '#4f9ad6');
      for (let q = 1; q <= 10; q++) pen.line(g, [[X + cw / 2 - (q % 5 ? cw * .22 : cw * .42), gy - 2 - (ch - 6) * q * .08], [X + cw / 2 - 2, gy - 2 - (ch - 6) * q * .08]], '#6c7d8e', small ? 1 : 1.5);
      g.beginPath(); g.roundRect(X - cw / 2, gy - ch, cw, ch, 4); g.strokeStyle = '#8fa2b5'; g.lineWidth = small ? 1.4 : 2.2; g.stroke();
      if (on && (still || m.t > 2.8)) pen.chip(g, i ? '5컵' : '10컵', X, gy - ch - (small ? 13 : 20), small ? 13 : fs, {c: '#1f629c', W: w});
    });
  };
  /* 선속과 각의 그래프 */
  const wave = (g, m, x, y, w, h, E, th, seen) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 30 : 46, r = small ? 10 : 24, X = a => x + l + (w - l - r) * a / 180, ym = y + h * .52, k = h * (small ? .33 : .34) / 80, Y = v => ym - v * k;
    card(g, x, y, w, h);
    pen.text(g, small ? '선속' : `전기 선속 (${FU})`, x + (small ? 7 : 14), y + (small ? 12 : 20), px, {al: 'left', halo: 0, c: FLXT, w: 600});
    const top = E * .2; for (const v of [top, -top]) { pen.line(g, [[X(0), Y(v * 80 / top)], [X(180), Y(v * 80 / top)]], '#e9e6f1', 1.3); pen.text(g, num(v), X(0) - (small ? 4 : 8), Y(v * 80 / top), px, {al: 'right', halo: 0, c: C.soft}); }
    pen.line(g, [[X(0), y + (small ? 24 : 38)], [X(0), y + h - (small ? 10 : 18)]], '#8b97a2', 1.8); pen.line(g, [[X(0), ym], [X(180), ym]], '#8b97a2', 1.8);
    for (const a of [90, 180]) { pen.line(g, [[X(a), ym - 4], [X(a), ym + 4]], '#8b97a2', 1.6); pen.text(g, `${a}°`, X(a) + (a === 180 ? -(small ? 5 : 6) : small ? 14 : 22), ym - (small ? 11 : 16), px, {halo: 4, c: C.soft}); }
    const P = a => [X(a), Y(80 * cos(a * PI / 180))], pts = (a, b) => Array.from({length: 50}, (_, i) => P(mix(a, b, i / 49)));
    pen.line(g, pts(0, 180), '#ead3bd', small ? 2 : 3); pen.line(g, pts(0, seen), FLX, small ? 3 : 5);
    pen.line(g, [P(th), [X(th), ym]], cos(th * PI / 180) >= 0 ? FLX : INTO, small ? 1.6 : 2.4, [4, 3]); pen.dot(g, ...P(th), small ? 5 : 8, cos(th * PI / 180) >= 0 ? FLX : INTO);
  };
  const plane = {
    k: '한 면', nick: '한 면을 뚫는 선속', s: {th: 0, E: 200}, b: {th: 0, E: 200}, act: 'th', cols: '1.05fr 1fr 1.25fr',
    n: {
      th: {i: 1, at: [0, 0], n: '돌린 각', u: '°', min: 0, max: 180, step: 5, x0: 0, c: SURF, tag: () => ''},
      E: {i: 1, at: [0, 1], n: '전기장', u: 'N/C', min: 100, max: 400, step: 100, c: EF},
      P: {at: [1, 0], n: '마주 보는 넓이', u: 'm²', d: 2, c: SURF, f: PA, e: s => `0.2 m² × cos ${num(s.th)}°`},
      F: {at: [2, .5], n: '전기 선속', u: FU, c: FLX, t: FLXT, col: s => (FX(s) < -.4 ? INTO : FLXT), f: FX, e: s => `${tint(EF, num(s.E) + ' N/C')} × ${tint(SURF, num(PA(s), 2) + ' m²')}`, tag: (s, b) => { const v = FX(s) / FX(b); return abs(v) < .005 ? '' : v < 0 ? '거꾸로' : v === 1 ? '' : `${trim(v, 2)}배`; }},
    },
    l: [['th', 'P', '돌릴수록 좁아 보여요'], ['P', 'F', '많이 마주 볼수록'], ['E', 'F', '촘촘할수록 많이 뚫어요']],
    steps: [
      {
        k: '예상', h: '양동이를 60° 기울이면<br>빗물은 얼마나 들어올까요?', p: '비가 똑바로 내려요. 똑같은 양동이 하나는 세우고 하나는 60° 기울여 두었어요. 들어오는 빗물을 견주어 보세요.',
        s: {th: 0, E: 200}, show: [], lit: [], fix: 1, ui: {rain: 1}, ask: ['똑같다', '절반', '거의 0'],
        a: {h: '비를 마주 보는 폭이<br>절반이라 절반만 들어와요', show: [], ui: {rain: 1, got: 1}, p: ['입구의 크기는 똑같아요. 하지만 비가 볼 때는 기울인 입구가 좁아 보여요. cos 60°가 바로 ½이에요.', '맞아요. 비가 볼 때는 기울인 입구가 좁아 보여요. cos 60°가 바로 ½이에요.', '90°로 완전히 눕히면 0이 돼요. 60°에서는 cos 60° = ½만큼 들어와요.']},
        go: '전기장도 이렇게 셀까요?',
      },
      {
        k: '선속', h: '틀을 뚫고 나가는<br>전기력선을 세어요', p: '이번에는 빗방울 대신 전기력선이에요. 전기장이 2배가 되니 틀을 뚫는 선도 8개에서 16개로 늘었어요. 면을 뚫고 나가는 전기장의 양을 <b>전기 선속</b>이라고 해요.',
        s: {th: 0, E: 200}, b: {th: 0, E: 100}, act: 'E', show: ['F'], lit: ['E', 'F'], fix: 1, ui: {cnt: 1, dbl: 1},
      },
      {
        k: '기울이기', h: '돌리면 전기장이 보는<br>틀의 폭이 좁아져요', p: '위에서 내려다본 모습이에요. 틀은 그대로인데 60° 돌리면 16개 가운데 8개만 뚫어요. 마주 보는 폭이 <b>cos 60° = ½</b>배로 좁아졌어요.',
        s: {th: 60, E: 200}, show: ['P'], lit: ['th', 'P'], fix: 1, ui: {top: 1},
      },
      {
        k: '합치기', h: '200 N/C × 0.1 m²,<br>그래서 선속은 20이에요', p: '주황 그림자가 마주 보는 넓이예요. 0.2 m²인 틀이 60° 돌면 0.1 m²가 돼요. 여기에 전기장을 곱하면 끝이에요. <b>Φ = EA cosθ</b>',
        s: {th: 60, E: 200}, fix: 1, ui: {shade: 1, arc: 1},
      },
      {
        k: '앞과 뒤', h: '90°에서는 0,<br>더 돌리면 음수가 돼요', p: '초록 화살표가 면의 앞쪽이에요. 90°에서는 선이 면을 스치기만 해요. 더 돌리면 선이 앞에서 뒤로 들어와서 빼기로 세어요.',
        s: {th: 120, E: 200}, lit: ['th', 'F'], fix: 1, ui: {turn: 1, wave: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(s.th - 90) < 1 ? '스치기만 하니<br>선속이 0이에요' : s.th > 90 ? `뒤로 들어오는 선속이<br>${num(-FX(s))} ${FU}예요` : `앞으로 나가는 선속이<br>${num(FX(s))} ${FU}예요`), p: '초록 화살표를 끌어 틀을 돌려 보세요. 전기장이 고르지 않거나 면이 휘었으면 아주 작은 조각으로 나눠서 더해요. <b>Φ = ∫E cosθ dA</b>',
        s: {th: 40, E: 300}, b: {th: 0, E: 200}, ui: {arc: 1, k: 1, wave: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '300 N/C인 전기장에서<br>틀을 60° 돌렸어요', p: '틀의 넓이는 0.2 m²예요. 틀을 뚫는 전기 선속은 얼마일까요?',
            s: {th: 60, E: 300}, b: {th: 60, E: 300}, show: [], lit: ['F'], fix: 1, ui: {arc: 1}, after: {shade: 1}, ask: [`30 ${FU}`, `52 ${FU}`, `60 ${FU}`], ok: 0,
            yes: '맞았어요. 30이에요', yp: '300 × 0.2 × cos 60° = 300 × 0.2 × ½ = 30 N·m²/C예요.',
            why: ['', 'sin 60°를 곱한 값이에요. 각은 면의 앞쪽 화살표와 전기장 사이에서 쟀어요. 0°에서 가장 커야 해요.', '돌리기 전의 값이에요. 60° 돌리면 마주 보는 넓이가 줄어들어요.'],
          },
          {
            h: '선속이 −40이 되게<br>틀을 돌려 보세요', p: '전기장은 400 N/C, 틀의 넓이는 0.2 m²예요. 초록 화살표를 끌어 각을 정하고 확인을 눌러 보세요.',
            s: {th: 0, E: 400}, b: {th: 0, E: 400}, show: [], lit: ['th', 'P', 'F'], fix: ['E'], ui: {arc: 1, k: 1}, btn: '확인', after: {wave: 1}, ok: ({s}) => s.th === 120,
            yes: '맞았어요. 120°예요', yp: '400 × 0.2 = 80이 가장 큰 값이에요. 여기서 −40이 되려면 cosθ = −½, 그래서 120°예요.',
            no: ({s}) => (s.th <= 90 ? `지금은 ${num(FX(s))}이에요. 음수가 되려면 선이 앞에서 뒤로 들어와야 해요.` : `지금은 ${num(FX(s))}이에요. ${FX(s) < -40 ? '너무 많이 돌렸어요.' : '조금 더 돌려 보세요.'}`),
          },
          {
            h: '고른 전기장 속에 놓은<br>종이 상자의 선속은?', p: '여섯 면을 모두 더해요. 밖으로 나가는 선은 +, 안으로 들어오는 선은 −로 세어요. 상자 안에는 전하가 없어요.',
            s: {th: 0, E: 200}, b: {th: 0, E: 200}, show: [], lit: [], keep: 1, fix: 1, ui: {box: 1}, after: {box: 2}, ask: ['0이다', '한 면의 2배', '한 면의 6배'], ok: 0,
            yes: '맞았어요. 모두 더하면 0이에요', yp: '왼쪽 면으로 12개가 들어와서 오른쪽 면으로 12개가 나가요. 나머지 네 면은 선이 스치기만 해요. 그렇다면 상자 안에 전하가 있으면 어떻게 될까요?',
            why: ['', '왼쪽 면에서는 선이 들어와요. 들어오는 것은 빼기로 세어야 해요.', '위, 아래, 앞, 뒤 네 면은 전기장과 나란해서 뚫는 선이 없어요.'],
          },
        ],
      },
    ],
    knobs(m) { const {V} = m.mem; if (!m.ui.k || !V) return []; const t = m.s.th * PI / 180, [x, y] = V.P(.29 * cos(t), -.29 * sin(t)); return [{id: 'th', x, y, r: 40}]; },
    pull(m, id, x, y) { const {V} = m.mem, [a, b] = V.floor(x, y); let t = atan2(-b, a) * 180 / PI; if (t < -90) t = 180; m.set({th: clamp(round(t / 5) * 5, 0, 180)}, 'th'); },
    enter(m) { m.mem = {seen: 0}; },
    tick(m) {
      const {ui, s} = m, u = m.t;
      if (ui.dbl && !still) s.E = u < 1.6 ? 100 : 200;
      if (ui.top && !still) s.th = u < 1.2 ? 0 : u < 5 ? round(60 * ease((u - 1.2) / 3.6)) : 60;
      if (ui.turn) { const c = u % 13; s.th = still ? 120 : c < 1 ? 0 : c < 4.4 ? round(90 * ease((c - 1) / 3.4)) : c < 6 ? 90 : c < 9 ? round(mix(90, 180, ease((c - 6) / 3))) : c < 10.6 ? 180 : round(180 * (1 - ease((c - 10.6) / 2))); m.mem.seen = still ? 180 : max(m.mem.seen || 0, s.th); }
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m;
      if (ui.rain) { rain(g, w, h, m); veil(g, m, h, '246,249,252'); return; }
      lab(g, w, h, m);
      if (ui.top) { above(g, w, h, m, s.th); veil(g, m, h); return; }
      const x0 = A.x0 + (small ? 4 : 8), x1 = w - (small ? 4 : 20), y0 = A.y0 + (small ? 2 : 8), y1 = h - (small ? 4 : 14), cut = ui.wave ? mix(x0, x1, small ? .56 : .6) : x1, V = m.mem.V = view(m, x0, cut, y0, y1);
      if (ui.box) return crate(g, w, h, m, V);
      const R = rig(g, m, V, s.E, s.th, {shade: ui.shade, arc: ui.arc || ui.wave});
      if (ui.cnt) { pen.chip(g, `뚫고 나간 선 ${R.n}개`, V.cx, y0 + (small ? 10 : 12), fs + (small ? 0 : 1), {c: EF, W: w}); }
      if (ui.shade) { const p = V.P(PL, 0, -HH), a = V.P(-.02, .1, HH + .06); pen.chip(g, '0.1 m²', p[0] + (small ? 0 : 4), p[1] + (small ? 11 : 20), small ? 13 : fs, {c: FLXT, W: w}); pen.chip(g, '0.2 m²', a[0] - (small ? 14 : 24), a[1] - (small ? 6 : 10), small ? 13 : fs, {c: SURF, W: w}); }
      if (ui.wave) { const gw = x1 - cut - (small ? 2 : 14), gh = min(y1 - y0 - (small ? 26 : 60), small ? 170 : 290); wave(g, m, cut + (small ? 2 : 14), (y0 + y1 - gh) / 2, gw, gh, s.E, s.th, ui.turn ? m.mem.seen : 180); }
      if (ui.turn && !small) { const c = cos(s.th * PI / 180); pen.chip(g, abs(c) < .02 ? '스치기만 해요' : c > 0 ? '앞으로 나가요 +' : '앞에서 들어와요 −', V.cx, y0 + 12, fs, {c: abs(c) < .02 ? C.ink : c > 0 ? FLXT : INTO, W: w}); }
      if (ui.k) { const k = plane.knobs(m)[0]; pen.knob(g, k.x, k.y, SURF, 'x', m.hot === 'th' || m.hold === 'th', small ? 11 : 14); }
      veil(g, m, h);
    },
  };
  /* 고른 전기장 속의 종이 상자 */
  const crate = (g, w, h, m, V) => {
    const {small, fs, ui} = m, a = .18, B = M.beams(200).map(b => ({y: b.y * .56, z: b.z * .5, on: abs(b.y * .56) < a && abs(b.z * .5) < a})).sort((p, q) => q.y - p.y), wd = small ? 1.6 : 2.6, F = L => L.map(p => V.P(...p)), done = ui.box === 2;
    plate(g, m, V, -PL, 1, 1);
    const shd = F([[-a, -a, -.3], [a, -a, -.3], [a, a, -.3], [-a, a, -.3]]); pen.area(g, shd, 'rgba(70,50,110,.12)');
    for (const b of B) { const c = b.on ? EF : PALE; if (!b.on) pen.line(g, [V.P(-PL, b.y, b.z), V.P(PL, b.y, b.z)], c, wd * .8); else pen.line(g, [V.P(-PL, b.y, b.z), V.P(-a, b.y, b.z)], c, wd); if (b.on) { const p = V.P(-a - .17, b.y, b.z), q = V.P(-a - .15, b.y, b.z); head(g, ...p, atan2(q[1] - p[1], q[0] - p[0]), small ? 4 : 7, c); } }
    if (done) for (const b of B) if (b.on) { const p = V.P(-a, b.y, b.z); pen.dot(g, ...p, small ? 2.6 : 4.6, INTO); }
    pen.area(g, F([[-a, a, -a], [a, a, -a], [a, a, a], [-a, a, a]]), 'rgba(196,154,99,.25)');
    if (done) for (const b of B) if (b.on) pen.line(g, [V.P(-a, b.y, b.z), V.P(a, b.y, b.z)], 'rgba(160,58,148,.35)', wd, [5, 4]);
    pen.area(g, F([[-a, -a, a], [a, -a, a], [a, a, a], [-a, a, a]]), done ? 'rgba(232,200,150,.62)' : '#ecd2a6');
    pen.area(g, F([[-a, -a, -a], [a, -a, -a], [a, -a, a], [-a, -a, a]]), done ? 'rgba(208,166,110,.62)' : '#d9b47c');
    pen.area(g, F([[a, -a, -a], [a, a, -a], [a, a, a], [a, -a, a]]), done ? 'rgba(190,146,90,.62)' : '#c79d62');
    pen.line(g, F([[-a, 0, a], [a, 0, a]]), 'rgba(255,250,235,.8)', small ? 4 : 9); pen.line(g, F([[a, 0, a], [a, 0, a * .55]]), 'rgba(255,250,235,.8)', small ? 4 : 9);
    for (const L of [[[-a, -a, -a], [a, -a, -a], [a, a, -a], [a, a, a], [-a, a, a], [-a, -a, a], [-a, -a, -a]], [[a, -a, -a], [a, -a, a], [-a, -a, a]], [[a, -a, a], [a, a, a]]]) pen.line(g, F(L), '#8a6a3e', small ? 1.6 : 2.6);
    for (const b of B) if (b.on) { pen.line(g, [V.P(a, b.y, b.z), V.P(PL, b.y, b.z)], EF, wd); const p = V.P(a + .2, b.y, b.z), q = V.P(a + .22, b.y, b.z), r = V.P(a, b.y, b.z); head(g, ...p, atan2(q[1] - p[1], q[0] - p[0]), small ? 4 : 7, EF); if (done) pen.dot(g, ...r, small ? 2.6 : 4.6, FLX); }
    plate(g, m, V, PL, -1, .5);
    if (done) { const p = V.P(-a - .16, 0, a + .12), q = V.P(a + .2, 0, a + .1); pen.chip(g, '들어온 선 −12', p[0], p[1] - (small ? 4 : 14), small ? 13 : fs, {c: INTO, W: w}); pen.chip(g, '나간 선 +12', q[0], q[1] - (small ? 4 : 14), small ? 13 : fs, {c: FLXT, W: w}); }
    veil(g, m, h);
  };

  /* ══ 2. 닫힌 면 ══ */
  const S0 = {w: 0, a: 1, ax: 0, ay: 0, b: 0, bx: 30, by: 8, c: 0, cx: 6, cy: 8, px: 0, py: 0, pts: null};
  const OPT = ['구', '큰 구', '봉지'];   // w 3 은 문제에만 나오는 상자
  const raw = s => [{q: s.a, x: s.ax, y: s.ay, id: 'a'}, {q: s.b, x: s.bx, y: s.by, id: 'b'}, {q: s.c, x: s.cx, y: s.cy, id: 'c'}], qs = s => raw(s).map(c => ({...c, q: round(c.q)}));
  const shape = s => { const P = s.pts ? M.curve(s.pts, s.w === 3) : M.SHAPE[s.w]; return s.px || s.py ? P.map(([x, y]) => [x + s.px, y + s.py]) : P; };
  let kept = {};
  const heldQ = s => { const k = [s.w, s.a, s.ax, s.ay, s.b, s.bx, s.by, s.c, s.cx, s.cy, s.px, s.py].join() + (s.pts ? s.pts.join() : ''); if (kept.k !== k) kept = {k, v: M.held(shape(s), raw(s))}; return kept.v; };
  let tally = {};
  const seen = s => { const k = JSON.stringify(s); if (tally.k !== k) { const c = M.count(shape(s), M.lines(qs(s))); tally = {k, into: c.into, out: round(12 * heldQ(s)) + c.into}; } return tally; };
  const signs = L => (L.length === 1 ? nC(L[0]) + '뿐이에요' : L.length ? L.map((q, i) => (i ? (q < 0 ? ' − ' : ' + ') : q < 0 ? '−' : '') + abs(q)).join('') : '속은 비어 있어요');
  const plan = m => { const {w, h, A, small} = m, W = w - A.x0, u = min((h - A.y0 - (small ? 6 : 12)) / (small ? 42 : 42.5), W / 78); return {u, cx: A.x0 + W * (small ? .43 : .42), cy: (A.y0 + h) / 2 + (small ? 0 : 2), X: x => A.x0 + W * (small ? .43 : .42) + x * u, Y: y => (A.y0 + h) / 2 + (small ? 0 : 2) - y * u}; };
  const film = (g, m, P, G, o = {}) => {
    const {small} = m, p = P.map(([x, y]) => [G.X(x), G.Y(y)]);
    pen.area(g, p, o.fill || 'rgba(90,190,140,.17)');
    pen.line(g, [...p, p[0]], 'rgba(255,255,255,.9)', small ? 5.6 : 9); pen.line(g, [...p, p[0]], SURF, small ? 2.6 : 4.4);
    if (m.s.w === 2 && !m.s.pts && !m.s.px) for (const [a, b, c, d] of [[-15, 1, -11, 4], [-3, 14, -1, 10], [6, 13, 9, 11], [-15, -8, -11, -9], [14, -11, 16, -8], [-6, -12, -4, -9]]) { const f = [[G.X(a), G.Y(b)], [G.X((a + c) / 2 + .6), G.Y((b + d) / 2 - .5)], [G.X(c), G.Y(d)]]; pen.line(g, f, 'rgba(31,127,76,.35)', small ? 1.2 : 2); }
    if (o.shine !== 0) { const n = p.length, k = floor(n * .3); pen.line(g, Array.from({length: floor(n * .09)}, (_, i) => p[(k + i) % n]).map(([x, y]) => [mix(x, G.cx, .07), mix(y, G.cy, .07)]), 'rgba(255,255,255,.85)', small ? 2 : 4); }
  };
  const web = (g, m, G, L, o = {}) => {
    const {small} = m;
    L.forEach((l, i) => {
      if (o.only != null && i > o.only) return;
      const hot = o.only != null && i === o.only, p = l.map(([x, y]) => [G.X(x), G.Y(y)]);
      pen.line(g, p, hot ? EF : o.c || 'rgba(160,58,148,.62)', hot ? (small ? 3 : 5) : small ? 1.5 : 2.4);
      /* 화살촉: 출발한 곳에서 6.5 cm 마다가 아니라 두 곳에만 */
      let d = 0, k = 0; const mark = [o.near || 6, 24];
      for (let j = 1; j < l.length && k < 2; j++) { d += hypot(l[j][0] - l[j - 1][0], l[j][1] - l[j - 1][1]); if (d > mark[k]) { const [a, b] = [p[j - 1], p[j]]; head(g, b[0], b[1], atan2(b[1] - a[1], b[0] - a[0]), small ? 4.4 : 7.6, hot ? EF : 'rgba(150,52,138,.85)'); k++; } }
    });
  };
  const mark = (g, m, G, P, L, o = {}) => {
    const {small} = m; let out = 0, into = 0;
    L.forEach((l, i) => { if (o.only != null && i > o.only) return; for (const h of M.cross(P, l)) { const x = G.X(h.x), y = G.Y(h.y), r = small ? 4.6 : 8, c = h.q > 0 ? FLX : INTO; h.q > 0 ? out++ : into++; pen.dot(g, x, y, r + 1.4, '#fff'); pen.dot(g, x, y, r, c); const k = r * .52, w = small ? 1.6 : 2.4; pen.line(g, [[x - k, y], [x + k, y]], '#fff', w); if (h.q > 0) pen.line(g, [[x, y - k], [x, y + k]], '#fff', w); } });
    return {out, into};
  };
  const beads = (g, m, G, s, o = {}) => { const {small, fs} = m; for (const c of qs(s)) if (c.q) { const x = G.X(c.x), y = G.Y(c.y), r = small ? 9 : 15; if (o.k && (m.hot === c.id || m.hold === c.id)) pen.dot(g, x, y, r + 7, 'rgba(125,87,194,.24)'); bead(g, x, y, r, c.q); if (o.lab !== 0) pen.chip(g, nC(c.q), x, y + r + (small ? 12 : 19), small ? 13 : fs, {c: c.q > 0 ? POS : NEG, W: m.w}); } };

  /* 정이십면체의 꼭짓점: 열두 방향이 고르게 퍼진다 */
  const GOLD = (1 + sqrt(5)) / 2, DIR = [[0, 1, GOLD], [0, -1, GOLD], [0, 1, -GOLD], [0, -1, -GOLD]].flatMap(([a, b, c]) => [[a, b, c], [b, c, a], [c, a, b]]).map(v => v.map(q => q / hypot(1, GOLD)));
  const spin = (v, a, b) => { const x = v[0] * cos(a) - v[1] * sin(a), y = v[0] * sin(a) + v[1] * cos(a); return [x, v[2] * cos(b) + y * sin(b), y * cos(b) - v[2] * sin(b)]; };
  /* 비눗방울처럼 부푸는 구. 뒤쪽 선부터 그린다 */
  const globe = (g, m, x, y, R, len, o = {}) => {
    const {small} = m, a = still ? .5 : .5 + m.t * .16, D = DIR.map(d => spin(d, a, .42)).sort((p, q) => q[2] - p[2]), wd = small ? 1.7 : 3, L = o.len2 || len;
    const ray = (d, f, c) => { const p = [x + d[0] * R * f[0], y - d[1] * R * f[0]], q = [x + d[0] * (f[1] === 1 ? R : L), y - d[1] * (f[1] === 1 ? R : L)]; pen.line(g, [p, q], c, wd); };
    const pin = (d, k) => { const X = x + d[0] * R, Y = y - d[1] * R, r = (small ? 3.6 : 6.4) * k; pen.dot(g, X, Y, r + 1.2, '#fff'); pen.dot(g, X, Y, r, FLX); };
    const tip = (d, c) => { const X = x + d[0] * L, Y = y - d[1] * L; if (hypot(X - x, Y - y) > 6) head(g, X, Y, atan2(Y - y, X - x), small ? 5 : 8.6, c); };
    for (const d of D) if (d[2] > 0) { ray(d, [1, 2], 'rgba(160,58,148,.42)'); tip(d, 'rgba(160,58,148,.55)'); pin(d, .72); }
    for (const d of D) if (d[2] > 0) ray(d, [0, 1], 'rgba(160,58,148,.3)');
    if (o.bead !== 0) bead(g, x, y, o.r || (small ? 8 : 14), 1);
    for (const d of D) if (d[2] <= 0) ray(d, [.12, 1], 'rgba(160,58,148,.34)');
    const s = g.createRadialGradient(x - R * .35, y - R * .4, R * .1, x, y, R); s.addColorStop(0, 'rgba(255,255,255,.55)'); s.addColorStop(.5, 'rgba(130,210,170,.13)'); s.addColorStop(.9, 'rgba(70,170,115,.2)'); s.addColorStop(1, 'rgba(31,127,76,.42)');
    pen.dot(g, x, y, R, s); g.beginPath(); g.arc(x, y, R, 0, 7); g.strokeStyle = SURF; g.lineWidth = small ? 1.8 : 3; g.stroke();
    g.beginPath(); g.ellipse(x - R * .42, y - R * .5, R * .2, R * .1, -.7, 0, 7); g.fillStyle = 'rgba(255,255,255,.6)'; g.fill();
    for (const d of D) if (d[2] <= 0) { ray(d, [1, 2], EF); tip(d, EF); pin(d, 1); }
  };
  /* 오렌지 껍질: 구의 겉넓이는 같은 반지름의 원 네 개 */
  const peel = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 6 : 6), x1 = w - (small ? 6 : 26), u = min((x1 - x0) / 218, (h - A.y0 - (small ? 62 : 124)) / 80), yb = A.y0 + (small ? 22 : 40) + 80 * u, k = still ? 1 : ease((m.t - .7) / 1.8);
    const one = (x, r, E, S) => {
      const R = r * u, cy = yb - 2 * R, X = x + R, gx = x + 2 * R + 8 * u;
      const s = g.createRadialGradient(X - R * .35, cy - R * .4, R * .1, X, cy, R); s.addColorStop(0, '#ffe3bd'); s.addColorStop(.6, '#f5a54a'); s.addColorStop(1, '#d97e1d');
      pen.dot(g, X, cy, R, s); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = R * sqrt((i + .5) / 26) * .92; pen.dot(g, X + q * cos(a), cy + q * sin(a), small ? .8 : 1.5, 'rgba(180,90,10,.4)'); }
      for (const q of [-.5, 0, .5]) { g.beginPath(); g.ellipse(X, cy, R * abs(q || .02), R, 0, q < 0 ? PI / 2 : -PI / 2, q < 0 ? PI * 1.5 : PI / 2); g.strokeStyle = 'rgba(150,75,10,.45)'; g.lineWidth = small ? 1 : 1.8; g.stroke(); }
      /* 벗긴 껍질로 채운 원 넷 */
      for (let i = 0; i < 4; i++) { const cx = gx + R + 2 * R * (i % 2), y = yb - R - 2 * R * (i >> 1), q = clamp(k * 4 - i, 0, 1); pen.dot(g, cx, y, R * .97, 'rgba(255,255,255,.75)'); g.save(); g.beginPath(); g.arc(cx, y, R * .97, 0, 7); g.clip(); g.beginPath(); g.moveTo(cx, y); g.arc(cx, y, R, -PI / 2, -PI / 2 + 2 * PI * q); g.closePath(); g.fillStyle = '#f7b462'; g.fill(); for (let j = 1; j < 6; j++) pen.line(g, [[cx - R, y - R + j * R / 3 + 2], [cx + R, y - R + j * R / 3 - 4]], 'rgba(170,85,10,.22)', 1.2); g.restore(); g.beginPath(); g.arc(cx, y, R * .97, 0, 7); g.strokeStyle = '#b9721c'; g.lineWidth = small ? 1.3 : 2.2; g.stroke(); }
      /* 겉면의 전기장: 길이가 세기에 비례 */
      const l = E * (small ? .07 : .115), a = -2.2; for (const b of [a, a + 1.25]) pen.arrow(g, X + R * cos(b), cy + R * sin(b), X + (R + l) * cos(b), cy + (R + l) * sin(b), EF, small ? 3.4 : 6.4);
      pen.line(g, [[X, cy], [X + R, cy]], '#7b4a12', small ? 1.6 : 2.6); pen.chip(g, `${r} cm`, X, cy + R + (r > 12 ? -R * .45 : small ? 11 : 20) - (r > 12 ? 0 : 4 * R + (small ? 0 : 0)) * 0, small ? 13 : 15, {c: '#7b4a12'});
      return [x, gx + 4 * R];
    };
    const L = one(x0 + 4 * u, 10, 900), R = one(L[1] + (small ? 10 : 12) * u * (small ? 1 : 1), 20, 225), y = yb + (small ? 16 : 32);
    [[L, 900, '0.126'], [R, 225, '0.503']].forEach(([q, E, S], i) => { const x = clamp((q[0] + q[1]) / 2, A.x0 + (small ? 62 : 118), w); if (small) { pen.text(g, `${E} × ${S}`, x, y, 13.5, {c: C.ink, w: 600}); pen.text(g, '= 113', x, y + 17, 14, {c: FLXT, w: 600}); } else { pen.text(g, `${E} N/C × ${S} m²`, x, y, 17, {w: 600}); pen.text(g, '= 113', x, y + 25, 19, {c: FLXT, w: 600}); } });
    if (!small) pen.text(g, '껍질을 펼치면 같은 반지름의 원 네 개, 4πr²', (x0 + x1) / 2 - 40, A.y0 + 14, 16, {c: '#7b4a12'});
  };
  /* 뿔 하나가 자른 세 조각 */
  const cone = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 20 : 34), x1 = w - (small ? 8 : 70), U = (x1 - x0) / (small ? 38 : 35.5), cy = A.y0 + (h - A.y0) * (small ? .5 : .47), T = small ? .115 : .105, k = still ? 9 : m.t, sq = .42;
    const P = (r, a, b, tilt = 0) => { const y = a * T * r, z = b * T * r, d = Math.tan(tilt), rr = r / (1 - a * T * d); return [x0 + (rr + z * .0) * U + b * T * r * U * sq, cy - a * T * rr * U + b * T * r * U * .28]; };
    const rim = (r, t) => Array.from({length: 41}, (_, i) => P(r, cos(i * PI / 20), sin(i * PI / 20), t));
    pen.area(g, [[x0, cy], ...rim(33.5, 0).slice(0, 21)], 'rgba(160,58,148,.07)'); 
    const rays = [[.5, .5], [.5, -.5], [-.5, .5], [-.5, -.5]], seg = (p, q, c, t) => rays.forEach(([a, b]) => pen.line(g, [p ? P(p, a, b, t && p === 30 ? t : 0) : [x0, cy], P(q, a, b)], c, small ? 1.8 : 3));
    pen.line(g, [[x0, cy], P(33.5, 1, 0)], 'rgba(160,58,148,.35)', 1.6); pen.line(g, [[x0, cy], P(33.5, -1, 0)], 'rgba(160,58,148,.35)', 1.6);
    seg(0, 33.5, EF);
    const TL = PI / 3, list = [[10, 0, 900, '0.001', ''], [20, 0, 225, '0.004', ''], [30, TL, 100, '0.018', ' × ½']];
    list.forEach(([r, t, E, S, x], i) => {
      if (k < .5 + i * 1.1) return;
      const p = rim(r, t); pen.area(g, p, 'rgba(110,200,155,.62)'); pen.line(g, p, SURF, small ? 2 : 3.6);
      if (t) pen.line(g, rim(r, 0), 'rgba(31,127,76,.5)', small ? 1.2 : 2, [4, 4]);
      for (const [a, b] of rays) { const q = P(r, a, b, t); pen.dot(g, ...q, small ? 3 : 5.4, '#fff'); pen.dot(g, ...q, small ? 2.2 : 4.1, FLX); }
      const X = x0 + r * U, top = A.y0 + (small ? 14 : 34), bot = h - (small ? 30 : 74), cxs = small ? [x0 + 10 * U - 14, x0 + 20 * U - 18, x0 + 30 * U - 12][i] : X;
      pen.text(g, `${r} cm`, cxs, top, small ? 13 : 16, {c: C.soft, w: 600}); if (t) pen.text(g, small ? '60° 기울임' : '60° 기울인 조각', cxs, top + (small ? 16 : 22), small ? 13 : 15, {c: SURF, w: 600});
      pen.text(g, `${E} × ${S}${x}`, cxs, bot, small ? 13 : 17, {c: C.ink, w: 600}); pen.text(g, '= 0.9', cxs, bot + (small ? 17 : 26), small ? 14 : 19, {c: FLXT, w: 600});
    });
    bead(g, x0, cy, small ? 9 : 16, 1);
    if (!small) pen.text(g, '전기장 (N/C) × 넓이 (m²)', x0 + 2 * U, h - 22, 15, {al: 'left', c: C.soft});
  };
  /* 세어 둔 선을 쌓은 기둥 */
  const pile = (g, m, n, o = {}) => {
    const {small, w, h, A} = m, W = small ? 50 : 96, H = min(h - A.y0 - (small ? 12 : 40), small ? 206 : 356), x = w - W - (small ? 6 : 26), y = A.y0 + (small ? 4 : 16), ch = (H - (small ? 34 : 60)) / 13;
    card(g, x, y, W, H, small ? 9 : 12);
    for (let i = 0; i < 12; i++) { const Y = y + H - (small ? 7 : 14) - ch * (i + 1); pen.box(g, x + W * .2, Y + 1, W * .6, ch - 2, 2, i < n ? FLX : '#ece8f3'); }
    pen.text(g, `${n}개`, x + W / 2, y + (small ? 14 : 24), small ? 14 : 19, {halo: 0, c: FLXT, w: 600});
  };
  /* 정육면체 가운데의 전하: 선은 면마다 넷 */
  const cube = (g, w, h, m) => {
    const {A, small, fs, ui} = m, R = (h - A.y0) * (small ? .27 : .25), cx = A.x0 + (w - A.x0) * .5, cy = (A.y0 + h) / 2 + (small ? 2 : 6), a = -.62, b = .42, P = v => { const q = spin(v, a, b); return [cx + q[0] * R, cy - q[1] * R, q[2]]; }, done = ui.cube === 2;
    const F = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]].map(([ax, s]) => { const mk = (u, v) => { const r = [0, 0, 0]; r[ax] = s; r[(ax + 1) % 3] = u; r[(ax + 2) % 3] = v; return r; }; return {ax, s, c: [mk(-1, -1), mk(1, -1), mk(1, 1), mk(-1, 1)], d: [[-.45, -.45], [.45, -.45], [.45, .45], [-.45, .45]].map(q => mk(...q)), z: P(mk(0, 0))[2]}; }).sort((p, q) => q.z - p.z);
    const hit = f => f.ax === 1 && f.s === -1, ray = (f, c) => f.d.forEach(d => { const p = P(d), q = P(d.map(v => v * 1.75)); pen.line(g, [p, q], c, small ? 1.8 : 3); head(g, q[0], q[1], atan2(q[1] - p[1], q[0] - p[0]), small ? 4.6 : 8, c); pen.dot(g, p[0], p[1], small ? 3 : 5.4, '#fff'); pen.dot(g, p[0], p[1], small ? 2.2 : 4.1, FLX); });
    F.forEach((f, i) => {
      const back = f.z > 0, q = f.c.map(P);
      if (back) ray(f, 'rgba(160,58,148,.4)');
      if (i === 3) { F.forEach(e => e.d.forEach(d => pen.line(g, [[cx, cy], P(d)], 'rgba(160,58,148,.28)', small ? 1.2 : 2))); bead(g, cx, cy, small ? 10 : 17, 1); }
      pen.area(g, q, done && hit(f) ? 'rgba(224,112,28,.5)' : back ? 'rgba(90,190,140,.1)' : 'rgba(90,190,140,.24)'); pen.line(g, [...q, q[0]], SURF, small ? 1.8 : 3);
      if (!back) ray(f, EF);
    });
    pen.chip(g, '+6 nC', cx, cy + (small ? 23 : 40), small ? 13 : fs, {c: POS});
    if (done) { const p = P([0, -1, 0]); pen.chip(g, '한 면에 678 ÷ 6 = 113', p[0], cy + R * 1.62 + (small ? 6 : 10), small ? 13 : fs, {c: FLXT, W: w}); }
  };
  const closed = {
    k: '닫힌 면', nick: '전하를 둘러싼 면', s: S0, b: S0, act: 'w', cols: '1.15fr 1fr 1.2fr',
    n: {
      w: {i: 1, at: [0, 0], n: '둘러싼 면', opts: OPT, c: SURF},
      a: {i: 1, at: [0, 1], n: '구슬의 전하', u: 'nC', min: -3, max: 3, step: 1, x0: -3, c: POS, col: s => (s.a < 0 ? NEG : s.a ? POS : GREY), fmt: v => (v > .5 ? '+' : '') + num(v)},
      N: {at: [1, 0], n: '밖으로 나간 선', u: '개', c: EF, f: s => 12 * heldQ(s), e: (s, m) => { if (m.ui.sph) return `나간 ${12 * heldQ(s)} − 들어온 0`; const c = seen(s); return `나간 ${c.out} − 들어온 ${c.into}`; }, tag: (s, b) => { const x = heldQ(s), y = heldQ(b); return x === y ? '그대로' : !y || x / y <= 0 ? '' : `${trim(x / y, 2)}배`; }},
      Q: {at: [1, 1], n: '속에 든 전하', u: 'nC', c: POS, col: s => { const q = heldQ(s); return q > 0 ? POS : q < 0 ? NEG : GREY; }, f: heldQ, fmt: v => (v > .5 ? '+' : '') + num(v), e: s => signs(qs(s).filter(c => c.q && M.inside(shape(s), c.x, c.y)).map(c => c.q)), tag: () => ''},
      F: {at: [2, .5], n: '전기 선속', u: FU, c: FLX, t: FLXT, col: s => (heldQ(s) < 0 ? INTO : FLXT), f: s => M.gauss(heldQ(s)), e: s => `${tint(heldQ(s) < 0 ? NEG : POS, num(heldQ(s)) + '×10⁻⁹')} ÷ (8.85×10⁻¹²)`, tag: (s, b) => { const x = heldQ(s), y = heldQ(b); return x === y ? '그대로' : !y || x / y <= 0 ? '' : `${trim(x / y, 2)}배`; }},
    },
    l: [['w', 'N', '모양은 상관없어요'], ['a', 'N'], ['a', 'Q', '속에 있을 때만'], ['N', 'F', '세어도 같고'], ['Q', 'F', 'ε₀으로 나눠도 같아요']],
    steps: [
      {
        k: '예상', h: '둘러싼 구를 2배로 키우면<br>뚫고 나가는 선은 몇 배일까요?', p: '+1 nC(1 nC는 10억분의 1 C)으로 대전된 구슬을 상상의 구로 둘러쌌어요. 반지름을 10 cm에서 20 cm로 키워요.',
        s: {...S0}, b: S0, show: [], lit: [], fix: 1, ui: {sph: 1}, ask: ['¼배', '그대로', '4배'],
        a: {h: '아무리 부풀려도<br>12개 그대로예요', s: {w: 1}, show: ['N', 'F'], ui: {sph: 1, grow: 1}, p: ['전기장은 ¼로 약해지지만 면이 4배로 넓어져요. 선은 중간에 사라지지 않아요.', '맞아요. 선은 중간에 생기거나 사라지지 않으니 어디에서 세어도 똑같아요.', '넓이는 4배가 되지만 선은 그만큼 듬성듬성해져요. 중간에 새로 생기지는 않아요.']},
        go: '숫자로도 그럴까요?',
      },
      {
        k: '곱하기', h: '전기장은 ¼, 넓이는 4배,<br>곱하면 똑같이 113', p: '구의 넓이는 4πr²이고 전기장은 kq/r²이에요. 곱하면 <b>r²이 지워져서</b> 구의 크기가 사라져요. 화살표가 전기장이에요.',
        s: {...S0, w: 1}, b: S0, show: ['N', 'F'], lit: ['w', 'F'], fix: 1, ui: {peel: 1},
      },
      {
        k: '원뿔', h: '멀어도, 기울어도<br>조각의 선속은 똑같아요', p: '구슬에서 나온 가는 뿔을 세 곳에서 잘랐어요. 멀수록 전기장은 약하고 조각은 넓어요. 60° 기울이면 조각이 2배 넓어지는 대신 cos 60° = ½을 곱해요.',
        s: {...S0}, show: ['N', 'F'], lit: ['F'], fix: 1, ui: {cone: 1},
      },
      {
        k: '모양', h: '구겨진 봉지로 싸도<br>합은 12개 그대로예요', p: '접힌 곳에서는 선이 나갔다가 들어왔다가 다시 나가요. +1 −1 +1이라 결국 한 번 나간 것과 같아요. 면의 조각을 모두 더하면 모양은 사라져요.',
        s: {...S0, w: 2}, b: S0, show: ['N', 'F'], lit: ['w', 'N', 'F'], fix: 1, ui: {sweep: 1},
      },
      {
        k: '바깥', h: '바깥의 전하는<br>들어온 만큼 나가요', p: '봉지 밖에 +2 nC을 놓았어요. 봉지를 지나는 선은 모두 들어왔다가 나가서 합이 0이에요. 이런 전하는 아무리 커도 선속에 보태지 않아요.',
        s: {...S0, w: 2, a: 0, b: 2}, b: S0, act: 'a', show: ['N', 'Q', 'F'], lit: ['N', 'Q', 'F'], fix: 1, ui: {flat: 1},
      },
      {
        k: '합치기', h: '속에 든 전하만 세면<br>선속이 바로 나와요', p: '속에는 +2와 −1, 합쳐서 +1 nC이 있어요. 바깥의 +2 nC은 선을 휘게 할 뿐이에요. <b>Φ = q/ε₀</b>, 이것이 <b>가우스 법칙</b>이에요. ε₀은 8.85×10⁻¹² C²/(N·m²)예요.',
        s: {...S0, w: 2, a: 2, ax: -6, ay: 6, b: 2, bx: 31, by: 9, c: -1, cx: -4, cy: -7}, b: S0, act: 'a', lit: ['N', 'Q', 'F'], fix: 1, ui: {flat: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const q = heldQ(s); return q ? `속에 ${nC(q)}이 들어서<br>선속은 ${num(M.gauss(q))}${/[013678]$/.test(num(M.gauss(q))) ? '이에요' : '예요'}` : '속의 전하가 0이라<br>선속도 0이에요'; }, p: '초록 점을 끌어 면을 찌그러뜨리고, 구슬 둘도 끌어 보세요. 구슬이 면을 넘는 순간 값이 바뀌어요. <b>∮E cosθ dA = q/ε₀</b>',
        s: {...S0, w: 0, a: 1, b: 1, bx: 27, by: 7}, b: S0, ui: {flat: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '선속이 339인 선물 상자,<br>속의 전하는 얼마일까요?', p: '상자를 열지 않고 둘레의 전기장만 재어서 밖으로 나가는 선속 339 N·m²/C을 얻었어요. ε₀은 8.85×10⁻¹²이에요.',
            s: {...S0, w: 3, a: 3}, b: {...S0, w: 3, a: 3}, act: 'a', show: [], lit: [], keep: 1, fix: 1, ui: {flat: 1, gift: 1}, after: {gift: 2}, ask: ['1 nC', '3 nC', '38 nC'], ok: 1,
            yes: '맞았어요. 3 nC이에요', yp: 'q = ε₀Φ = 8.85×10⁻¹² × 339 = 3.0×10⁻⁹ C이에요. 열어 보지 않아도 겉에서 속의 전하를 알 수 있어요.',
            why: ['1 nC에서는 113이 나와요. 339는 그 몇 배일까요?', '', '339를 9로 나눈 값이에요. k가 아니라 ε₀을 곱해야 해요.'],
          },
          {
            h: '정육면체의 한 면을<br>뚫는 선속은 얼마일까요?', p: '한가운데에 +6 nC이 있어요. 여섯 면을 모두 더한 선속은 678 N·m²/C이에요.',
            s: {...S0, a: 0}, b: {...S0, a: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {cube: 1}, after: {cube: 2}, ask: ['113', '339', '678'], ok: 0,
            yes: '맞았어요. 113이에요', yp: '여섯 면이 똑같은 자리에 있으니 똑같이 나눠 가져요. 678 ÷ 6 = 113 N·m²/C이에요. 기울기와 거리를 하나하나 따질 필요가 없어요.',
            why: ['', '둘로 나눈 값이에요. 정육면체의 면은 몇 개일까요?', '여섯 면을 모두 더한 값이에요. 한 면이 가져가는 몫만 구해야 해요.'],
          },
          {
            h: '선속이 +113이 되게<br>구를 옮겨 보세요', p: '전하는 +3, −2, −1 nC 셋이에요. 초록 구를 끌어서 알맞은 전하를 담고 확인을 눌러 보세요.',
            s: {...S0, a: 3, ax: -16, ay: 6, b: -2, bx: -3, by: -7, c: -1, cx: 14, cy: 7, px: 25, py: -6}, b: S0, act: 'a', show: [], lit: [], keep: 1, fix: 1, ui: {flat: 1, move: 1}, btn: '확인', ok: ({s}) => heldQ({...s, a: 3, ax: -16, ay: 6, b: -2, bx: -3, by: -7, c: -1, cx: 14, cy: 7}) === 1, after: {},
            yes: '맞았어요. +3과 −2를 담았어요', yp: '합이 +1 nC이니 1×10⁻⁹ ÷ (8.85×10⁻¹²) = 113이에요. 두 전하가 구의 가운데에 있지 않아도 상관없어요.',
            no: ({s}) => { const q = heldQ(s); return q ? `지금 속에 든 전하는 ${nC(q)}이라 선속이 ${num(M.gauss(q))}이에요.` : '지금은 속에 든 전하가 없어서 선속이 0이에요.'; },
          },
          {
            h: '선속이 0인 구 위에서는<br>전기장도 모두 0일까요?', p: '구 안은 비어 있고 바깥에 +2 nC이 있어요. 구를 뚫는 선속은 0이에요.',
            s: {...S0, a: 0, b: 2, bx: 27, by: 4}, b: S0, show: [], lit: [], keep: 1, fix: 1, ui: {flat: 1, zero: 1}, after: {zero: 2}, ask: ['어디서나 0이다', '0이 아니다', '안쪽에서만 0이다'], ok: 1,
            yes: '맞았어요. 0이 아니에요', yp: '바깥 전하가 구 위의 모든 곳에 전기장을 만들어요. 들어온 것과 나간 것이 비겨서 합만 0이에요. 가우스 법칙은 합만 알려 줘요.',
            why: ['구를 지나는 선이 보이지요. 선이 지나는 곳에는 전기장이 있어요.', '', '빈 구는 상상의 면일 뿐이라 전기장을 막지 못해요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const {s, ui} = m; if (!ui.k && !ui.move) return [];
      const G = plan(m), r = m.small ? 22 : 24;
      if (ui.move) return [{id: 'move', x: G.X(s.px), y: G.Y(s.py), r: 10 * G.u}];
      const H = s.pts || M.HAND[s.w];
      return [...[['a', s.ax, s.ay, s.a], ['b', s.bx, s.by, s.b]].filter(q => round(q[3])).map(([id, x, y]) => ({id, x: G.X(x), y: G.Y(y), r: r + 6})), ...H.map(([x, y], i) => ({id: 'p' + i, x: G.X(x), y: G.Y(y), r}))];
    },
    touch(m, id) { if (id === 'w') m.s.pts = null; },
    pull(m, id, x, y) {
      const G = plan(m), {s} = m, a = clamp((x - G.cx) / G.u, -31, 42), b = clamp((G.cy - y) / G.u, -19, 19);
      if (id === 'move') return m.set({px: round(clamp(a, -26, 32) * 2) / 2, py: round(clamp(b, -13, 13) * 2) / 2});
      if (id === 'a' || id === 'b') { const o = id === 'a' ? [s.bx, s.by] : [s.ax, s.ay]; if (hypot(a - o[0], b - o[1]) < 4) return; return m.set(id === 'a' ? {ax: a, ay: b} : {bx: a, by: b}); }
      const P = (s.pts || M.HAND[s.w]).map(q => [...q]); P[+id.slice(1)] = [a, b]; m.set({pts: P});
    },
    enter(m) { m.mem = {R: m.s.w === 1 ? 20 : 10, P: null}; },
    tick(m, e) {
      const q = m.mem, R = m.s.w === 1 ? 20 : 10; q.R = q.R == null || still ? R : abs(R - q.R) < .02 ? R : mix(q.R, R, 1 - exp(-e * 1.5));
      const T = shape(m.s); if (!q.P || still || m.hold || m.s.pts || m.ui.move) q.P = T; else if (q.P !== T) { let far = 0; q.P = q.P.map(([x, y], i) => { const a = mix(x, T[i][0], 1 - exp(-e * 5)), b = mix(y, T[i][1], 1 - exp(-e * 5)); far = max(far, abs(a - T[i][0]) + abs(b - T[i][1])); return [a, b]; }); if (far < .08) q.P = T; }
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A, mem} = m;
      lab(g, w, h, m);
      if (ui.sph) {
        const G = plan(m), W = w - A.x0, cx = A.x0 + W * (small ? .5 : .47), cy = (A.y0 + h) / 2 + 2, u = (h - A.y0) / (small ? 52 : 53), R = mem.R * u;
        g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); globe(g, m, cx, cy, R, 25.5 * u, {r: small ? 8 : 13}); g.restore();
        pen.chip(g, `반지름 ${num(mem.R)} cm`, cx + (small ? 98 : 215), cy + (small ? 72 : 130), small ? 13 : fs, {al: 'center', c: SURF, W: w});
        if (ui.grow) pen.chip(g, '뚫은 자리 12개', cx - (small ? 104 : 235), cy - (small ? 78 : 140), small ? 13 : fs, {c: FLXT, W: w});
        veil(g, m, h); return;
      }
      if (ui.peel) { peel(g, w, h, m); veil(g, m, h); return; }
      if (ui.cone) { cone(g, w, h, m); veil(g, m, h); return; }
      if (ui.cube) { cube(g, w, h, m); veil(g, m, h); return; }
      const G = plan(m), P = mem.P || shape(s), L = M.lines(qs(s)), set = P === shape(s) || m.hold || s.pts || ui.move;
      if (ui.sweep) {
        /* 선을 하나씩 켜며 세기 */
        const k = still ? 11 : clamp(floor((m.t - 1.1) / .55), -1, 11), O = L.map((l, i) => [atan2(l[1][1], l[1][0]), l]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
        web(g, m, G, L, {c: 'rgba(160,58,148,.16)'}); film(g, m, P, G); web(g, m, G, O, {only: k});
        const c = mark(g, m, G, P, O, {only: k}); beads(g, m, G, s, {lab: 1}); pile(g, m, max(0, c.out - c.into));
        if (k >= 0) { const l = O[k], H = M.cross(P, l); if (H.length > 1) pen.chip(g, '+1 −1 +1', G.X(H[2].x) + (small ? 8 : 6), G.Y(H[2].y) + (small ? 17 : 30), small ? 13 : fs, {al: 'center', c: FLXT, W: w - (small ? 60 : 130)}); }
        veil(g, m, h); return;
      }
      if (ui.gift) {
        const [x, y, u] = [G.X(-13), G.Y(11), G.u], bw = 26 * u, bh = 22 * u, open = ui.gift === 2;
        g.save(); if (!open) { g.beginPath(); g.rect(0, 0, w, h); g.rect(x, y, bw, bh); g.clip('evenodd'); } web(g, m, G, L, {near: 17}); g.restore();
        g.save(); g.globalAlpha = open ? .5 : 1; pen.box(g, x, y, bw, bh, small ? 4 : 8, '#f0c26a'); for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) pen.dot(g, x + bw * (i + .5 + (j % 2) * .3) / 6.4, y + bh * (j + .5) / 5, small ? 1.8 : 3.4, '#fbe3b2');
        pen.box(g, x + bw * .44, y, bw * .12, bh, 0, '#c8503f'); pen.box(g, x, y + bh * .44, bw, bh * .13, 0, '#c8503f'); g.restore();
        for (const q of [-1, 1]) { g.save(); g.translate(x + bw / 2, y - 1); g.rotate(q * .5); oval(g, q * bw * .1, -bh * .06, bw * .1, bh * .07, '#c8503f'); oval(g, q * bw * .1, -bh * .06, bw * .05, bh * .035, '#e58a7c'); g.restore(); } pen.dot(g, x + bw / 2, y - 1, small ? 4 : 8, '#a33c2e');
        film(g, m, P, G, {fill: 'rgba(0,0,0,0)', shine: 0});
        if (open) { mark(g, m, G, P, L); beads(g, m, G, s); } else pen.text(g, '?', x + bw / 2, y + bh * .52, small ? 34 : 62, {c: C.ink, w: 600, halo: small ? 6 : 10});
        pen.chip(g, `밖으로 나가는 선속 339`, G.cx, h - (small ? 12 : 24), small ? 13 : fs, {c: FLXT, W: w}); veil(g, m, h); return;
      }
      web(g, m, G, L, {}); film(g, m, P, G);
      const c = set ? mark(g, m, G, P, L) : null;
      if (ui.zero === 2) for (const a of [.15, 1.5, 3.3, 4.8]) { const x = 10 * cos(a), y = 10 * sin(a), [u, v] = M.at2(qs(s), x, y), r = hypot(x - s.bx, y - s.by), E = M.field(2, r), L2 = E * (small ? .075 : .14), n = hypot(u, v); pen.arrow(g, G.X(x), G.Y(y), G.X(x) + u / n * L2, G.Y(y) - v / n * L2, C.ink, small ? 3.8 : 6.6); }
      beads(g, m, G, s, {k: ui.k});
      if (ui.k) {
        for (const k of closed.knobs(m)) if (k.id[0] === 'p') { const on = m.hot === k.id || m.hold === k.id; pen.dot(g, k.x, k.y, (small ? 6.4 : 8.6) + (on ? 3 : 0), '#fff'); g.beginPath(); g.arc(k.x, k.y, (small ? 5 : 7) + (on ? 3 : 0), 0, 7); g.strokeStyle = SURF; g.lineWidth = small ? 2.4 : 3.4; g.stroke(); }
        if (!m.used) pen.chip(g, '초록 점과 구슬을 끌어 보세요', w - (small ? 8 : 26), h - (small ? 14 : 28), small ? 13 : fs, {al: 'right', W: w});
      }
      if (ui.move) { const k = closed.knobs(m)[0]; pen.knob(g, k.x, k.y, SURF, 'x', m.hot === 'move' || m.hold === 'move', small ? 11 : 15); if (!m.used) pen.chip(g, '구를 끌어 보세요', G.X(s.px), G.Y(s.py) + (small ? 26 : 42), small ? 13 : fs, {c: SURF, W: w}); }
      veil(g, m, h);
    },
  };
  Flow.add('G2-01', {parts: [plane, closed]});
})();
