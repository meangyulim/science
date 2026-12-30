/* E22-01 망원경과 현미경: ① 옥상의 망원경을 잘라 본 모습. 앞 렌즈가 통 속에 작은 달을 맺고 뒤 렌즈로 들여다본다 ② 현미경의 단면과 눈에 보이는 둥근 자리.
   망원경의 세로는 가로보다 크게 부풀려 그린다. 계산은 E22-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.E22_01;
  const {min, max, abs, round, PI, sin, cos} = Math;
  const OBJ = '#2d6fb8', EYE = C.green, IMG = C.plum, OUT = C.orange, OUTT = C.orangeT, RAYA = '#e08a1c', RAYB = '#3f7fd0';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, x0, h, c = '252,252,254') => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 60, 0, x0 + 14, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 59, h);
    g.fillStyle = s; g.fillRect(x0 - 60, 0, 74, h);
  };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };

  /* 보름달. up 이 0 이면 거꾸로(위아래와 좌우 모두) */
  const SEA = [[-.42, -.36, .3, .24], [-.06, -.5, .16, .12], [.24, -.34, .2, .18], [.4, -.1, .22, .19], [.7, -.22, .11, .13], [.52, .16, .14, .16], [-.62, .02, .2, .34], [-.22, .3, .2, .16], [-.5, .42, .13, .12]];
  const moon = (g, x, y, r, up = 1) => {
    if (r < 5) { pen.dot(g, x, y, r, '#fbf3d6'); return; }
    g.save(); g.translate(x, y); g.scale(up ? r : -r, up ? r : -r);
    const s = g.createRadialGradient(-.2, -.2, .1, 0, 0, 1);
    s.addColorStop(0, '#fffaf0'); s.addColorStop(.8, '#f1e7cb'); s.addColorStop(1, '#ddd0aa');
    pen.dot(g, 0, 0, 1, s);
    g.beginPath(); g.arc(0, 0, 1, 0, 7); g.clip();
    for (const [a, b, c, d] of SEA) oval(g, a, b, c, d, 'rgba(150,142,120,.55)');
    for (let i = 0; i < 9; i++) { const a = i * .7 + .2; pen.line(g, [[.05 + cos(a) * .1, .7 + sin(a) * .1], [.05 + cos(a) * .42, .7 + sin(a) * .42]], 'rgba(255,253,244,.8)', .035); }
    pen.dot(g, .05, .7, .085, '#fffdf4'); pen.dot(g, .05, .7, .05, '#d8cca8');
    g.restore();
  };
  /* 세워 놓은 볼록렌즈: 반높이 r, 볼록한 정도 b */
  const lens = (g, x, y, r, b, c, small) => {
    const s = g.createLinearGradient(x - b, 0, x + b, 0);
    s.addColorStop(0, 'rgba(120,176,232,.62)'); s.addColorStop(.5, 'rgba(220,238,253,.6)'); s.addColorStop(1, 'rgba(120,176,232,.62)');
    g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x + b * 2, y, x, y + r); g.quadraticCurveTo(x - b * 2, y, x, y - r); g.closePath();
    g.fillStyle = s; g.fill(); g.strokeStyle = c; g.lineWidth = small ? 1.6 : 2.4; g.stroke();
  };
  /* 누운 볼록렌즈 */
  const flat = (g, x, y, r, b, c, small) => { g.save(); g.translate(x, y); g.rotate(PI / 2); lens(g, 0, 0, r, b, c, small); g.restore(); };
  /* 빛줄기: 앞에서부터 k 만큼, 그 위를 달리는 알갱이 */
  const ray = (g, P, m, c, w, k = 1) => {
    const L = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1])), all = L.reduce((a, b) => a + b, 0), end = all * k, Q = [P[0]];
    const spot = d => { for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const q = L[i] ? d / L[i] : 0; return [mix(P[i][0], P[i + 1][0], q), mix(P[i][1], P[i + 1][1], q)]; } d -= L[i]; } };
    let d = end;
    for (let i = 0; i < L.length && d > 0; i++) { Q.push(d >= L[i] ? P[i + 1] : [mix(P[i][0], P[i + 1][0], d / L[i]), mix(P[i][1], P[i + 1][1], d / L[i])]); d -= L[i]; }
    pen.line(g, Q, c, w);
    if (!still) for (let e = m.t * (m.small ? 55 : 110) % (m.small ? 40 : 74); e < end; e += m.small ? 40 : 74) { const p = spot(e); pen.dot(g, p[0], p[1], w * 1.05, c); }
  };

  /* ══ 망원경 ══ */
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small || !A.x0 ? 4 : 26), x1 = w - (small ? 2 : 18), yb = h - (small ? 15 : 40), top = A.y0 + (small ? 0 : 8), H = yb - top;
    const mw = small ? 40 : 96, hw = small ? 40 : 92, zx = (x1 - x0 - mw - hw) / 121, zy = min(H * .092, small ? 19 : 42), ay = top + H * (small ? .66 : .635), xi = x1 - hw - 21 * zx;
    return {x0, x1, yb, top, H, mw, hw, zx, zy, ay, xi, xo: s => xi - s.fo * zx, xe: s => xi + s.fe * zx, xp: s => xi + (s.fe + M.pupil(s.fo, s.fe)) * zx};
  };
  /* 저녁 옥상 */
  const roof = (g, w, h, m, G) => {
    const {A, small} = m, {yb, x0, x1} = G, q = small ? .5 : 1;
    pen.fade(g, 0, 0, w, yb, '#cfdaf4', '#eae4f4', '#fdeedd');
    const r = (i, a, b) => a + ((sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * (b - a);
    let x = A.x0 - 10;
    for (let i = 0; x < w; i++) {
      const bw = r(i, 34, 74) * q, bh = r(i + 40, 26, 84) * q;
      pen.box(g, x, yb - bh, bw, bh, [3, 3, 0, 0], i % 2 ? 'rgba(170,176,208,.42)' : 'rgba(186,186,214,.42)');
      for (let a = 0; a < 3; a++) for (let b = 0; b < bh / (15 * q) - 1; b++) if (r(i * 7 + a * 3 + b, 0, 1) > .5) pen.box(g, x + bw * (.18 + a * .26), yb - bh + (7 + b * 15) * q, bw * .13, 6 * q, 1, 'rgba(255,226,150,.8)');
      x += bw + r(i + 9, 2, 14) * q;
    }
    pen.fade(g, 0, yb, w, h - yb, '#cdbda6', '#bca98e');
    g.fillStyle = '#a8947a'; g.fillRect(0, yb, w, small ? 2 : 3);
  };
  /* 들여다보는 사람: 눈동자가 (x, y) */
  const head = (g, x, y, R) => {
    const cx = x + R * .98, cy = y + R * .06;
    pen.box(g, cx - R * .3, cy + R * .6, R * .72, R * 1.1, R * .2, '#eab78f');
    pen.box(g, cx - R * .95, cy + R * 1.18, R * 2.1, R * 2.4, R * .5, '#5b7fb8');
    pen.dot(g, cx, cy, R, '#f0c39c');
    pen.area(g, [[cx - R * .93, cy + R * .18], [cx - R * 1.16, cy + R * .44], [cx - R * .84, cy + R * .52]], '#f0c39c');
    g.beginPath(); g.arc(cx, cy - R * .04, R * 1.05, PI * 1.12, PI * 2.36); g.quadraticCurveTo(cx + R * .3, cy + R * .1, cx + R * .12, cy - R * .42); g.quadraticCurveTo(cx - R * .5, cy - R * .5, cx - R * .98, cy - R * .4); g.closePath(); g.fillStyle = '#4b3526'; g.fill();
    oval(g, cx + R * .28, cy + R * .1, R * .15, R * .22, '#e5b088');
    oval(g, x + R * .13, y, R * .12, R * .15, '#fff'); oval(g, x + R * .08, y, R * .06, R * .1, '#23303b');
    pen.line(g, [[x - R * .02, y - R * .24], [x + R * .32, y - R * .3]], '#4b3526', max(1.4, R * .06));
    pen.line(g, [[cx - R * .74, cy + R * .7], [cx - R * .46, cy + R * .72]], '#b9694e', max(1.2, R * .05));
  };
  const tube = (g, m, G, s, open) => {
    const {small} = m, {ay, zx, zy, yb} = G, xo = G.xo(s), xe = G.xe(s), a = 2.35 * zy, b = 1.2 * zy, xm = max(xo + 12 * zx, G.xi - 13 * zx), T = small ? 2.6 : 5;
    /* 받침대 */
    const px = mix(xo, xe, .5), py = ay + a;
    for (const q of [-1, 0, 1]) pen.line(g, [[px, py], [px + q * (small ? 24 : 58), yb]], q ? '#6c5a48' : '#7d6a56', small ? 3 : 6);
    pen.box(g, px - (small ? 7 : 14), py - 2, small ? 14 : 28, small ? 7 : 13, 3, '#4f5c69');
    const body = (x, y, w, h, r) => { if (open) { pen.box(g, x, y, w, h, r, 'rgba(246,249,253,.86)'); g.fillStyle = '#6f8196'; g.fillRect(x, y - T, w, T); g.fillRect(x, y + h, w, T); } else { const s2 = g.createLinearGradient(0, y - T, 0, y + h + T); s2.addColorStop(0, '#f7f9fc'); s2.addColorStop(.35, '#dfe6ef'); s2.addColorStop(1, '#9fafc1'); pen.box(g, x, y - T, w, h + T * 2, r, s2); } };
    body(xo - (small ? 4 : 9), ay - a, xm - xo + (small ? 4 : 9), a * 2, 4);
    body(xm, ay - b, xe - xm + (small ? 3 : 6), b * 2, 3);
    for (const q of [-1, 1]) pen.box(g, xm - T, q < 0 ? ay - a - T : ay + b, T * 1.4, a - b + T, 1, '#6f8196');
    if (!open) { pen.box(g, xo - (small ? 6 : 13), ay - a - T * 1.6, small ? 8 : 18, a * 2 + T * 3.2, 3, '#5a6b7d'); pen.box(g, xe - (small ? 2 : 4), ay - b - T * 1.4, small ? 7 : 14, b * 2 + T * 2.8, 3, '#5a6b7d'); }
  };
  /* 통 속의 상을 크게 본 동그라미. d 는 달의 지름(mm) */
  const peek = (g, m, x, y, R, d, o = {}) => {
    const {small} = m, z = R * 1.44 / 9;
    if (o.to) pen.line(g, [[x, y + R * .9], o.to], 'rgba(160,58,148,.55)', small ? 1.3 : 2, [5, 4]);
    g.save(); g.shadowColor = 'rgba(40,30,80,.22)'; g.shadowBlur = 10; g.shadowOffsetY = 2; pen.dot(g, x, y, R, '#fffdf8'); g.restore();
    g.beginPath(); g.arc(x, y, R, 0, 7); g.strokeStyle = o.c || IMG; g.lineWidth = small ? 2 : 3; g.stroke();
    moon(g, x, y - R * .1, d * z / 2, 0);
    const v = y + R * .7; pen.span(g, x - d * z / 2, v, x + d * z / 2, v, o.c || IMG, small ? 1.6 : 2.4, small ? 3 : 5);
    pen.chip(g, `${o.t ? o.t + ' ' : ''}${trim(d, 1)} mm`, x, y + R + (small ? 7 : 13), small ? 13 : 16, {c: o.c || IMG, W: m.w});
  };
  /* 눈에 보이는 하늘. 동그라미 지름이 약 40° */
  const see = (g, m, x, y, R, p, o = {}) => {
    const {small} = m;
    g.save(); g.shadowColor = 'rgba(30,30,70,.3)'; g.shadowBlur = 10; g.shadowOffsetY = 2; pen.dot(g, x, y, R + (small ? 2 : 4), '#fff'); g.restore();
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
    pen.fade(g, x - R, y - R, R * 2, R * 2, '#1d2748', '#2d3a66');
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = R * Math.sqrt((i + .6) / 16); pen.dot(g, x + cos(a) * r, y + sin(a) * r, small ? .7 : 1.1, 'rgba(255,255,255,.6)'); }
    const r = M.MOON * 180 / PI * p / 40 * R; pen.dot(g, x, y, r * 1.25, 'rgba(255,240,200,.16)'); moon(g, x, y, max(r, small ? 1.3 : 1.9), o.up ?? 0);
    g.restore();
    if (o.t) pen.chip(g, o.t, x, y + R + (small ? 6 : 12), small ? 13 : 16, {c: o.c || OUTT, W: m.w});
  };
  const beams = (g, m, G, s, o) => {
    const {small} = m, {zx, zy, ay, x0, mw} = G, xo = G.xo(s), X = v => xo + v * zx, Y = v => ay - v * zy, L = s.fo + s.fe, x1 = (x0 + mw * .75 - xo) / zx;
    for (const [a, c] of [[-.0045, RAYA], [.0045, RAYB]]) for (const y of [1.75, 0, -1.75]) {
      const f = v => Y(M.at(s.fo, s.fe, a, y, v)), P = [[X(x1), f(x1)], [X(0), f(0)], [X(s.fo), f(s.fo)]];
      if (o !== 1) P.push([X(L), f(L)], [X(L + M.pupil(s.fo, s.fe)), f(L + M.pupil(s.fo, s.fe))]);
      ray(g, P, m, c, small ? 1.3 : 2.2, still ? 1 : clamp(m.t / 1.4, 0, 1));
    }
  };
  /* 쌍안경의 단면: 직각 프리즘 두 개가 상을 바로 세운다 */
  const bino = (g, m, G) => {
    const {small, w} = m, {x0, x1, top, yb} = G, W = x1 - x0, H = yb - top, cy = top + H * .53, u = min(W / 11.4, H / 5.2), a = x0 + W / 2 - u * 5.1, px = small ? 13 : 16, X = v => a + v * u, Y = v => cy + v * u;
    const deer = (x, y, z, up) => {
      g.save(); g.translate(x, y); g.scale(z * (up ? 1 : -1), z * (up ? 1 : -1));
      const c = '#a8713f'; oval(g, 0, .08, .42, .22, c); for (const q of [-.3, -.17, .2, .32]) pen.line(g, [[q, .2], [q, .68]], '#8d5c31', .085);
      pen.line(g, [[-.34, .02], [-.52, -.34]], c, .17); oval(g, -.6, -.38, .17, .1, c); pen.area(g, [[-.5, -.44], [-.38, -.56], [-.42, -.4]], c);
      for (const q of [0, .1]) { pen.line(g, [[-.54 + q, -.46], [-.6 + q * 2.4, -.74], [-.7 + q * 3, -.86]], '#6b4a2a', .05); pen.line(g, [[-.58 + q * 2, -.64], [-.44 + q * 2.4, -.78]], '#6b4a2a', .05); }
      pen.dot(g, -.63, -.4, .025, '#23303b'); pen.line(g, [[.4, .02], [.5, .12]], '#fff3df', .07); g.restore();
    };
    /* 몸통 */
    g.save(); g.shadowColor = 'rgba(40,50,80,.2)'; g.shadowBlur = 10; g.shadowOffsetY = 3;
    pen.area(g, [[X(1.7), Y(-1.95)], [X(5.0), Y(-1.7)], [X(7.7), Y(-1.7)], [X(7.7), Y(1.86)], [X(4.4), Y(1.86)], [X(4.2), Y(.35)], [X(1.7), Y(.45)]], '#46525e');
    pen.box(g, X(7.5), Y(.05), u * 1.15, u * 1.3, 4, '#46525e'); g.restore();
    pen.area(g, [[X(1.8), Y(-1.78)], [X(5.0), Y(-1.54)], [X(7.55), Y(-1.54)], [X(7.55), Y(.2)], [X(8.6), Y(.2)], [X(8.6), Y(1.2)], [X(7.55), Y(1.2)], [X(7.55), Y(1.7)], [X(4.55), Y(1.7)], [X(4.35), Y(.2)], [X(1.8), Y(.28)]], '#eef3f9');
    const gl = P => { pen.area(g, P.map(p => [X(p[0]), Y(p[1])]), 'rgba(150,196,238,.6)'); pen.line(g, [...P, P[0]].map(p => [X(p[0]), Y(p[1])]), '#5b95cf', small ? 1.4 : 2.2); };
    gl([[6.2, -1.45], [7.3, -.4], [6.2, .65]]); gl([[5.9, -.675], [4.8, .425], [5.9, 1.525]]);
    lens(g, X(1.95), Y(-.75), u * .98, u * .2, OBJ, small); lens(g, X(8.4), Y(.7), u * .46, u * .15, EYE, small);
    ray(g, [[X(.7), Y(-.95)], [X(6.72), Y(-.95)], [X(6.72), Y(.15)], [X(5.075), Y(.15)], [X(5.075), Y(.7)], [X(9.3), Y(.7)]], m, RAYA, small ? 2 : 3.6);
    deer(X(.1), Y(-.75), u * 1.05, 1); deer(X(3.4), Y(-.72), u * .62, 0); deer(X(10.1), Y(.6), u * 1.2, 1);
    pen.chip(g, '프리즘 두 개', X(6.1), Y(-1.7) - (small ? 12 : 24), px, {c: OBJ, W: w}); pen.chip(g, small ? '거꾸로' : '거꾸로 맺힌 상', X(3.3), Y(.35) + (small ? 12 : 26), px, {c: IMG, W: w}); pen.chip(g, small ? '바로' : '바로 선 모습', X(10.1), Y(1.65) + (small ? 6 : 16), px, {c: OUTT, W: w});
  };
  /* 휴대폰 단면: 1 그냥, 2 프리즘으로 눕힌 빛의 길 */
  const phone = (g, m, G, done) => {
    const {small, w} = m, {x0, x1, top, yb} = G, W = x1 - x0, H = yb - top, q = min(W / 9.6, H / 4.1), cx = x0 + W / 2, y0 = top + H * .56, t = q * .92, L = q * 7.4, a = cx - L / 2, px = small ? 13 : 16;
    g.save(); g.shadowColor = 'rgba(40,50,80,.25)'; g.shadowBlur = 12; g.shadowOffsetY = 4; pen.box(g, a, y0, L, t, t * .3, '#39434d'); g.restore();
    pen.box(g, a + 4, y0 + 4, L - 8, t - 8, t * .24, '#e9eef4'); pen.box(g, a + 8, y0 + t - 9, L - 16, 5, 2, '#6fa6e0');
    pen.box(g, cx + L * .1, y0 + t * .2, L * .34, t * .5, 5, '#b9c5d1'); pen.text(g, '배터리', cx + L * .27, y0 + t * .46, px, {halo: 0, c: C.soft});
    const lx = a + L * .13, my = y0 + t * .5, sx = a + L * .54;
    pen.box(g, lx - t * .42, y0 - t * .16, t * .84, t * .2, 3, '#23303b');
    if (done) {
      ray(g, [[lx, top + H * .06], [lx, my], [sx, my]], m, RAYA, small ? 2.6 : 4.6);
      pen.area(g, [[lx - t * .35, y0 + t * .15], [lx + t * .35, y0 + t * .15], [lx + t * .35, y0 + t * .85]], 'rgba(130,184,236,.75)'); pen.line(g, [[lx - t * .35, y0 + t * .15], [lx + t * .35, y0 + t * .85], [lx + t * .35, y0 + t * .15], [lx - t * .35, y0 + t * .15]], '#5b95cf', small ? 1.4 : 2.2);
      ray(g, [[lx, y0 + t * .1], [lx, my], [sx, my]], m, RAYA, small ? 2.6 : 4.6);
      for (const k of [.24, .33]) lens(g, a + L * k, my, t * .3, t * .08, OBJ, small);
      pen.box(g, sx, my - t * .3, small ? 5 : 9, t * .6, 2, IMG);
      pen.chip(g, '프리즘', lx - (small ? 2 : 6), y0 + t + (small ? 14 : 28), px, {c: OBJ, W: w}); pen.chip(g, '센서', sx, y0 + t + (small ? 14 : 28), px, {c: IMG, W: w});
      pen.span(g, lx, y0 - t * .36, sx, y0 - t * .36, OUTT, small ? 2 : 3); pen.chip(g, '길어진 빛의 길', (lx + sx) / 2 + (small ? 14 : 24), y0 - t * .36 - (small ? 13 : 24), px, {c: OUTT, W: w});
    } else {
      ray(g, [[lx, top + H * .06], [lx, y0 + t * .8]], m, RAYA, small ? 2.6 : 4.6);
      pen.text(g, '?', a + L * .33, my, small ? 24 : 44, {halo: 0, c: '#8fa0b0', w: 600});
      const k = a + L + (small ? 8 : 16); pen.span(g, k, y0, k, y0 + t, C.soft, small ? 1.8 : 2.6); pen.chip(g, '약 8 mm', k - (small ? 10 : 26), y0 - (small ? 14 : 26), px, {c: C.soft, W: w});
    }
  };
  /* 눈동자와 앞 렌즈의 넓이 */
  const catchLight = (g, m, G, done) => {
    const {small, w, t} = m, {x0, x1, top, yb} = G, W = x1 - x0, H = yb - top, R = min(H * .34, W * .21), r = R / 10, ax = x0 + W * .24, bx = x0 + W * .68, cy = top + H * .44, px = small ? 13 : 16;
    g.save(); g.beginPath(); g.roundRect(x0, top, W, H - (small ? 3 : 14), small ? 9 : 16); g.clip(); pen.fade(g, x0, top, W, H, '#2f3a66', '#5b6496', '#9c98bd');
    const f = still ? .4 : t * .5 % 1;
    for (let i = 0; i < 90; i++) { const u = ((i * .618) % 1), v = ((i * .377 + f) % 1); pen.dot(g, x0 + u * W, top + v * H, small ? 1.1 : 1.8, 'rgba(255,238,190,.75)'); }
    g.restore(); g.save(); g.globalAlpha = .96; pen.dot(g, ax, cy, small ? 20 : 40, '#fff'); g.restore();
    pen.dot(g, ax, cy, small ? 14 : 27, '#7a5638'); pen.dot(g, ax, cy, max(r, 3), '#17212a');
    const s = g.createRadialGradient(bx - R * .3, cy - R * .3, R * .1, bx, cy, R); s.addColorStop(0, 'rgba(235,246,255,.95)'); s.addColorStop(1, 'rgba(140,190,238,.85)');
    pen.dot(g, bx, cy, R + (small ? 4 : 9), '#4f5c69'); pen.dot(g, bx, cy, R, s);
    if (done) { g.save(); g.beginPath(); g.arc(bx, cy, R, 0, 7); g.clip(); for (let i = -5; i < 5; i++) for (let j = -5; j < 5; j++) pen.dot(g, bx + (i + .5) * r * 2, cy + (j + .5) * r * 2, r * .86, 'rgba(35,48,59,.6)'); g.restore(); }
    pen.chip(g, '눈동자 7 mm', ax, cy + (small ? 36 : 70), px, {c: C.ink, W: w}); pen.chip(g, '앞 렌즈 70 mm', bx, cy + R + (small ? 13 : 30), px, {c: OBJ, W: w});
  };

  const tele = {
    k: '망원경', nick: '망원경',
    s: {fo: 100, fe: 5}, b: {fo: 100, fe: 5}, act: 'fo', cols: '1.1fr 1.1fr 1.2fr',
    n: {
      fo: {i: 1, at: [0, 0], n: '대물렌즈의 초점 거리', u: 'cm', min: 40, max: 100, step: 10, x0: 40, c: OBJ},
      fe: {i: 1, at: [0, 1], n: '접안렌즈의 초점 거리', u: 'cm', min: 2, max: 10, step: 1, x0: 2, c: EYE},
      im: {at: [1, 0], n: '통 속에 맺힌 달', u: 'mm', d: 1, fmt: x => trim(x, 1), c: IMG, f: s => M.image(s.fo), lo: () => 0, hi: () => 10, e: () => '지름'},
      p: {at: [2, .5], n: '맨눈으로 볼 때의', u: '배', d: 1, fmt: x => trim(x, 1), c: OUT, t: OUTT, f: s => M.power(s.fo, s.fe), lo: () => 0, e: s => `${tint(OBJ, num(s.fo) + ' cm')} ÷ ${tint(EYE, num(s.fe) + ' cm')}`},
    },
    l: [['fo', 'im', '멀리 맺힐수록 커요'], ['im', 'p', '바짝 다가가서 봐요'], ['fe', 'p']],
    touch(m) { m.t = 9; },
    steps: [
      {
        k: '예상', h: '망원경은 달을 어떻게<br>크게 보여 줄까요?', p: '통 하나에 렌즈 두 개가 들어 있어요. 달은 그대로인데 눈에는 20배나 크게 보여요.',
        s: {fo: 100, fe: 5}, show: [], fix: 1, ui: {shut: 1, view: 1}, ask: ['달빛을 더 밝게 만들어서', '통 속에 작은 달을 만들어 확대해서', '달을 눈앞으로 끌어와서'],
        a: {h: '통 속에 작은 달을 만들고<br>돋보기로 들여다봐요', show: [], ui: {shut: 0, rays: 2, call: 1, view: 1}, p: ['밝기만 키우면 눈부신 점으로 보일 뿐이에요. 통 속을 잘라 볼게요. 작은 달이 맺혀 있어요.', '맞아요. 통 속을 잘라 보면 작은 달이 맺혀 있어요. 렌즈 두 개가 일을 나눠 맡아요.', '달은 38만 km 밖에 그대로 있어요. 대신 통 속에 작은 달이 맺혀 있어요.']},
        go: '작은 달은 어떻게 생길까요?',
      },
      {
        k: '앞 렌즈', h: '앞 렌즈가 달빛을 모아<br>통 속에 달을 맺어요', p: '아주 먼 달의 빛은 거의 나란히 들어와요. 앞 렌즈(<b>대물렌즈</b>)는 그 빛을 초점에 모아요. 거기에 종이를 대면 작고 거꾸로 선 달이 정말로 비쳐요.',
        s: {fo: 100, fe: 5}, show: ['im'], lit: ['fo', 'im'], fix: 1, ui: {rays: 1, paper: 1, call: 1},
      },
      {
        k: '긴 렌즈', h: '초점 거리가 2배면<br>통 속의 달도 2배예요', p: '빛이 멀리 가서 모일수록 달의 위쪽 빛과 아래쪽 빛이 더 벌어져요. 50 cm 렌즈로는 4.5 mm, 100 cm 렌즈로는 9 mm짜리 달이 맺혀요.',
        s: {fo: 100, fe: 5}, b: {fo: 50, fe: 5}, show: ['im'], lit: ['fo', 'im'], fix: 1, ui: {rays: 1, paper: 1, two: 1},
      },
      {
        k: '뒤 렌즈', h: '뒤 렌즈는 돋보기예요', p: '9 mm짜리 달도 5 cm 앞에서 보면 커 보여요. 맨눈은 그렇게 가까운 것을 또렷하게 못 보니 돋보기(<b>접안렌즈</b>)를 대요. 초점 거리가 짧을수록 더 바짝 다가가 볼 수 있어요.',
        s: {fo: 100, fe: 5}, b: {fo: 100, fe: 5}, act: 'fe', show: ['im'], lit: ['im', 'fe'], fix: 1, ui: {rays: 2, call: 1, near: 1},
      },
      {
        k: '합치기', h: '100 cm 뒤에 맺은 달을<br>5 cm 앞에서 보니 20배예요', p: '맨눈으로 보는 달은 팔을 뻗어 든 콩알보다도 작아요. 앞 렌즈는 길고 뒤 렌즈는 짧을수록 크게 보여요.',
        s: {fo: 100, fe: 5}, act: 'fo', lit: ['fo', 'fe', 'im', 'p'], fix: 1, ui: {rays: 2, view: 2},
      },
      {
        k: '뒤집힘', h: '거꾸로 선 상은<br>프리즘으로 바로 세워요', p: '통 속의 상이 거꾸로라서 달도 거꾸로 보여요. 별을 볼 때는 괜찮지만 새나 사슴을 볼 때는 불편하지요. 쌍안경은 프리즘 두 개로 빛을 되돌려서 상을 바로 세우고 통도 짧게 만들어요.',
        s: {fo: 100, fe: 5}, lit: [], fix: 1, ui: {bino: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `달이 맨눈으로 볼 때의<br>${trim(M.power(s.fo, s.fe), 1)}배로 보여요`, p: '두 렌즈를 좌우로 끌어 보세요. 크게 볼수록 빛이 넓게 퍼져서 달은 어두워지고, 보이는 하늘은 좁아져요.',
        s: {fo: 100, fe: 5}, b: {fo: 100, fe: 5}, ui: {rays: 2, view: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '접안렌즈만 바꿔서<br>달을 40배로 보세요', p: '이 망원경의 대물렌즈는 초점 거리가 80 cm예요.',
            s: {fo: 80, fe: 8}, b: {fo: 80, fe: 8}, act: 'fe', show: ['im'], fix: ['fo'], ui: {rays: 2, ke: 1}, btn: '들여다보기', after: {view: 1, ke: 0},
            ok: m => m.s.fe === 2, yes: '맞았어요. 2 cm예요', yp: '80 cm를 2 cm로 나누면 40배예요. 망원경 하나에 접안렌즈를 여러 개 넣어 주는 까닭이 이것이에요.',
            no: ({s}) => `지금은 ${trim(M.power(s.fo, s.fe), 1)}배예요. ${M.power(s.fo, s.fe) < 40 ? '더 바짝 다가가서 봐야 해요.' : '너무 커요.'}`,
          },
          {
            h: '휴대폰 망원 카메라에는<br>왜 프리즘이 들어 있을까요?', p: '먼 것을 크게 찍으려면 빛이 렌즈에서 멀리 가서 모여야 해요. 그런데 휴대폰의 두께는 8 mm쯤이에요.',
            s: {fo: 100, fe: 5}, b: {fo: 100, fe: 5}, show: [], keep: 1, fix: 1, ui: {phone: 1}, after: {phone: 2}, ask: ['빛을 여러 색으로 나누려고', '빛의 길을 옆으로 꺾어 길게 하려고', '들어온 빛을 더 밝게 하려고'], ok: 1,
            yes: '맞았어요. 눕혀서 길게 만들어요', yp: '프리즘이 빛을 옆으로 꺾어 주면 얇은 휴대폰 속에서도 빛이 멀리 갈 수 있어요. 잠망경과 같은 방법이에요.',
            why: ['색을 나누면 사진의 색이 번져요. 여기서는 프리즘이 거울처럼 일해요.', '', '프리즘은 빛을 만들지 않아요. 방향만 바꿔요.'],
          },
          {
            h: '더 어두운 별까지 보려면<br>무엇을 키워야 할까요?', p: '밤에 활짝 열린 눈동자는 지름이 7 mm쯤이에요. 어두운 별은 눈에 들어오는 빛이 너무 적어서 안 보여요.',
            s: {fo: 100, fe: 5}, b: {fo: 100, fe: 5}, show: [], keep: 1, fix: 1, ui: {area: 1}, after: {area: 2}, ask: ['앞 렌즈의 폭', '접안렌즈의 배율', '통의 길이'], ok: 0,
            yes: '맞았어요. 빛을 받는 넓이예요', yp: '지름 70 mm 렌즈는 눈동자보다 10배 넓으니 넓이는 100배예요. 빛을 100배 모아 눈에 넣어 줘요. 그래서 천문대의 망원경은 아주 커요.',
            why: ['', '배율을 높이면 같은 빛이 넓게 퍼져서 오히려 어두워져요.', '통이 길면 상이 커질 뿐 들어오는 빛의 양은 그대로예요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const G = geo(m), L = [], y = G.ay + 2.35 * G.zy + (m.small ? 5 : 8);
      if (m.ui.k) L.push({id: 'fo', x: G.xo(m.s), y, r: 32});
      if (m.ui.k || m.ui.ke) L.push({id: 'fe', x: G.xe(m.s), y: G.ay + 1.2 * G.zy + (m.small ? 9 : 14), r: 30});
      return L;
    },
    pull(m, id, x) {
      const G = geo(m); m.t = 9;
      if (id === 'fo') m.set({fo: clamp(round((G.xi - x) / G.zx / 10) * 10, 40, 100)}, 'fo'); else m.set({fe: clamp(round((x - G.xi) / G.zx), 2, 10)}, 'fe');
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, G = geo(m), {ay, zx, zy, top, x0, x1, xi, H} = G, px = small ? 13 : 16;
      roof(g, w, h, m, G);
      if (ui.bino || ui.phone || ui.area) { if (ui.bino) bino(g, m, G); else if (ui.phone) phone(g, m, G, ui.phone === 2); else catchLight(g, m, G, ui.area === 2); veil(g, m.A.x0, h); return; }
      const xo = G.xo(s), xe = G.xe(s), xp = G.xp(s), open = !ui.shut, mx = x0 + G.mw * (small ? .42 : .46), mr = small ? 16 : 31, my = ay - (small ? 4 : 6);
      /* 먼 달 */
      pen.dot(g, mx, my, mr * 1.5, 'rgba(255,250,225,.4)'); moon(g, mx, my, mr, 1);
      if (!small) pen.text(g, '아주 먼 달', mx, my + mr + 20, 15, {c: C.soft, w: 600});
      tube(g, m, G, s, open);
      if (open) {
        if (ui.rays) beams(g, m, G, s, ui.rays);
        lens(g, xo, ay, 2.2 * zy, small ? 4 : 9, OBJ, small); lens(g, xe, ay, 1.08 * zy, small ? 3 : 6, EYE, small);
        const d = M.image(s.fo) / 10 * zy;
        if (ui.paper) { g.save(); g.shadowColor = 'rgba(40,50,80,.3)'; g.shadowBlur = 5; pen.area(g, [[xi - 2, ay - 1.02 * zy], [xi + (small ? 5 : 10), ay - 1.1 * zy], [xi + (small ? 5 : 10), ay + .94 * zy], [xi - 2, ay + 1.02 * zy]], '#fff'); g.restore(); }
        pen.arrow(g, xi, ay - d / 2, xi, ay + d / 2 + 2, IMG, small ? 2.4 : 4);
      }
      if (ui.rays !== 1) head(g, xp, ay, small ? 19 : 42);
      /* 이름표 */
      const yt = top + (small ? 13 : 24), R = small ? 33 : min(74, H * .175), cx = x1 - R - (small ? 6 : 10), cy = top + R + (small ? 3 : 8);
      if (ui.view) {
        const p = M.power(s.fo, s.fe), q = ui.view === 2 ? R * 2 + (small ? 14 : 34) : 0;
        see(g, m, cx, cy, R, p, {t: small ? `${trim(p, 1)}배` : `망원경 ${trim(p, 1)}배`});
        if (q) { see(g, m, cx - q, cy, R, 1, {t: '맨눈', c: C.soft, up: 1}); }
      }
      if (ui.call) { const q = small ? 27 : 58, X = ui.view ? cx - R - q - (small ? 14 : 34) : xi - (small ? 20 : 30), y = top + q + (small ? 2 : 8); peek(g, m, X, y, q, M.image(s.fo), {to: [xi, ay - (small ? 10 : 24)]}); }
      if (ui.two) { const q = small ? 27 : 58, d = q * 2 + (small ? 18 : 66), X = xi - (small ? 14 : 24), y = top + q + (small ? 2 : 8); peek(g, m, X, y, q, 9, {to: [xi, ay - (small ? 10 : 24)], t: small ? '' : '100 cm 렌즈'}); peek(g, m, X - d, y, q, 4.5, {c: '#76838f', t: small ? '' : '50 cm 렌즈'}); }
      if (ui.rays) {
        const y = ay + 2.35 * zy + (small ? 13 : 30), v = ay - 2.35 * zy - (small ? 12 : 26);
        pen.chip(g, small ? '앞 렌즈' : '앞 렌즈 (대물렌즈)', xo + (small ? 6 : 20), v, px, {c: OBJ, W: w});
        if (ui.rays === 1 || ui.near || ui.view === 2) { pen.span(g, xo, y, xi, y, OBJ, small ? 1.8 : 2.8, small ? 4 : 6); pen.chip(g, `${num(s.fo)} cm`, mix(xo, xi, small ? .3 : .28), y, px, {c: OBJ}); }
        if (ui.rays === 2 && (ui.near || ui.view === 2)) { const Y = ay + 1.2 * zy + (small ? 14 : 26); pen.span(g, xi, Y, xe, Y, EYE, small ? 1.8 : 2.8, small ? 3 : 5); pen.chip(g, `${num(s.fe)} cm`, xe - (small ? 2 : 4), Y + (small ? 15 : 26), px, {al: 'right', c: EYE, W: w}); }
        if (ui.near) pen.chip(g, small ? '돋보기' : '뒤 렌즈 (접안렌즈)', xe + (small ? 0 : 6), ay - 1.2 * zy - (small ? 14 : 28), px, {c: EYE, W: w});
      }
      veil(g, m.A.x0, h);
      for (const q of tele.knobs(m)) pen.knob(g, q.x, q.y, q.id === 'fo' ? OBJ : EYE, 'x', m.hot === q.id || m.hold === q.id, small ? 10 : 14);
    },
  };

  /* ══ 현미경 ══ */
  const RING = ['#c8402f', '#e0b02c', '#4a9ad4'], obn = s => clamp(round(s.o), 0, 2), eyn = s => clamp(round(s.y), 0, 1);
  const gm = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 5 : 22), top = A.y0 + (small ? 1 : 8), yb = h - (small ? 5 : 26), H = yb - top, W = x1 - x0, R = min(H / 2 - (small ? 8 : 18), W * .29), u = min(H / 100, W * .0062);
    return {x0, x1, top, yb, H, W, R, u, cx: x0 + W * (small ? .24 : .22), fx: x1 - R - (small ? 4 : 10), fy: top + H / 2 - (small ? 4 : 8), Y: v => yb - v * u * 1};
  };
  /* 눈에 보이는 둥근 자리. dx 는 슬라이드를 오른쪽으로 옮긴 거리(mm) */
  const disc = (g, m, x, y, R, o, e, k) => {
    const {small} = m, D = M.field(o, e), z = 2 * R / D, dx = k.dx || 0, on = [1, .93, .82][o];
    g.save(); g.shadowColor = 'rgba(40,40,80,.3)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.dot(g, x, y, R + (small ? 3 : 7), '#39434d'); g.restore();
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
    const c = (a, b, q) => `rgb(${round(a * on)},${round(b * on)},${round(q * on)})`;
    g.fillStyle = k.word ? c(255, 253, 244) : c(255, 246, 214); g.fillRect(x - R, y - R, R * 2, R * 2);
    /* 거꾸로 보인다: 표본의 (X, Y) 가 화면에서는 (−X, −Y) */
    g.translate(x, y); g.scale(k.up ? 1 : -1, k.up ? 1 : -1); g.translate(dx * z, 0);
    if (k.word) { g.font = pen.F(2.5 * z, 700); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2b2f3a'; g.fillText('가', 0, .12 * z); }
    else {
      const ch = .062, cl = M.CELL, a = D / 2 + abs(dx) + cl, n0 = Math.floor(-D / 2 / ch) - 1, n1 = Math.ceil(D / 2 / ch) + 1, big = z * ch > 5;
      const wob = (i, q) => .012 * sin(i * 2.7 + q * 1.9);
      g.beginPath();
      for (let j = n0; j <= n1; j++) {
        const Y = j * ch, off = ((j * .37) % 1 + 1) % 1 * cl;
        if (big) { g.moveTo(-a * z, Y * z); for (let i = Math.floor(-a / cl); i <= a / cl + 1; i++) g.quadraticCurveTo((i + .5) * cl * z, (Y + wob(i, j)) * z, (i + 1) * cl * z, Y * z); }
        else { g.moveTo(-a * z, Y * z); g.lineTo(a * z, Y * z); }
        for (let i = Math.floor(-a / cl); i <= a / cl; i++) { const X = (i * cl + off) * z; g.moveTo(X, Y * z); g.lineTo(X + (big ? .012 * z : 0), (Y + ch) * z); }
      }
      g.strokeStyle = 'rgba(126,84,150,.85)'; g.lineWidth = clamp(z * .0045, .5, 5); g.stroke();
      if (z > 60) for (let j = n0; j <= n1; j++) { const off = ((j * .37) % 1 + 1) % 1 * cl; for (let i = Math.floor(-a / cl); i <= a / cl; i++) { const X = (i + .5 + .28 * sin(i * 5.1 + j * 3.3)) * cl + off, Y = (j + .5 + .16 * sin(i * 3 + j)) * ch; g.beginPath(); g.ellipse(X * z, Y * z, .013 * z, .0105 * z, 0, 0, 7); g.fillStyle = 'rgba(150,70,130,.75)'; g.fill(); if (z > 300) pen.dot(g, X * z + .003 * z, Y * z, .0035 * z, '#7a2f68'); } }
    }
    g.restore();
    g.beginPath(); g.arc(x, y, R, 0, 7); g.strokeStyle = 'rgba(20,26,34,.55)'; g.lineWidth = small ? 2 : 4; g.stroke();
    return z;
  };
  /* 현미경 단면. 단위 u: 전체 높이 100 */
  const scope = (g, m, G, s, k) => {
    const {small, t} = m, {cx, u, Y} = G, o = obn(s), px = small ? 13 : 15, X = v => cx + v * u, metal = '#dfe5ec', dark = '#5a6876';
    const T = 80, I = 67, N = 40, S = 21, wd = [9, 5.5, 3][o], L = S + wd + 1.4, sl = (k.dx || 0) / M.field(o, eyn(s)) * 9;
    /* 몸체: 받침, 팔 */
    pen.box(g, X(-15), Y(5), 42 * u, 5 * u, 2 * u, dark);
    g.beginPath(); g.moveTo(X(21), Y(4)); g.quadraticCurveTo(X(33), Y(30), X(21), Y(52)); g.lineTo(X(6), Y(56)); g.lineTo(X(6), Y(49)); g.quadraticCurveTo(X(22), Y(44), X(18), Y(24)); g.lineTo(X(14), Y(4)); g.closePath(); g.fillStyle = metal; g.fill(); g.strokeStyle = '#a9b5c1'; g.lineWidth = small ? 1 : 1.6; g.stroke();
    pen.dot(g, X(22), Y(20), 3.6 * u, dark); pen.dot(g, X(22), Y(20), 2.1 * u, '#8d9aa7');
    /* 등과 빛 */
    pen.box(g, X(-6), Y(10), 12 * u, 5 * u, u, '#8d9aa7'); oval(g, X(0), Y(10), 4.6 * u, 1.1 * u, '#fff2b8');
    pen.area(g, [[X(-4), Y(10)], [X(4), Y(10)], [X(1.3), Y(S)], [X(-1.3), Y(S)]], 'rgba(255,226,130,.55)');
    /* 재물대와 슬라이드 */
    pen.box(g, X(-16), Y(S - .8), 13 * u, 2.6 * u, u * .6, dark); pen.box(g, X(3), Y(S - .8), 17 * u, 2.6 * u, u * .6, dark);
    pen.box(g, X(-10 + sl), Y(S + .6), 20 * u, 1.5 * u, u * .3, 'rgba(150,200,238,.85)'); pen.box(g, X(-2.6 + sl), Y(S + 1), 5.2 * u, .7 * u, 1, k.word ? '#2b2f3a' : '#9a5aa8');
    /* 통 */
    g.fillStyle = 'rgba(247,249,253,.95)'; g.fillRect(X(-6), Y(T), 12 * u, (T - N) * u);
    for (const q of [-1, 1]) pen.line(g, [[X(q * 6), Y(T)], [X(q * 6), Y(N + 1)]], '#8796a5', small ? 2 : 3.4);
    /* 돌아가는 판과 대물렌즈 셋 */
    const barrel = (i, a) => {
      const len = [N - S - 9 - 1.6, N - S - 5.5 - 1.6, N - S - 3 - 1.6][i];
      g.save(); g.translate(X(0), Y(N)); g.rotate(a);
      pen.box(g, -3.4 * u, 0, 6.8 * u, len * u, u * .7, a ? '#c3ccd6' : 'rgba(240,244,249,.95)');
      if (!a) { g.strokeStyle = '#8796a5'; g.lineWidth = small ? 1.4 : 2.4; g.strokeRect(-3.4 * u, 0, 6.8 * u, len * u); }
      pen.box(g, -3.4 * u, len * u * .32, 6.8 * u, 1.3 * u, 0, RING[i]);
      if (!a) flat(g, 0, (len - .2) * u, 3 * u, (.6 + i * .5) * u, OBJ, small);
      g.restore();
    };
    barrel((o + 1) % 3, -1.02); barrel((o + 2) % 3, 1.02);
    g.beginPath(); g.ellipse(X(0), Y(N), 8.6 * u, 2.6 * u, 0, 0, 7); g.fillStyle = dark; g.fill(); barrel(o, 0);
    /* 접안 통 */
    pen.box(g, X(-7), Y(T + 1.4), 14 * u, 3 * u, u * .6, dark);
    /* 빛줄기: 표본의 한 점 → 통 속의 상 → 눈 */
    if (k.rays) {
      const a = .9, b = [1.8, 3, 4.6][o], E = T - 1.2, top = E + 9, P = [];
      for (const [q, c] of [[1, RAYA], [-1, RAYB]]) for (const r of [-1.9, 1.9]) {
        const y1 = S + 1, x1 = q * a, xi = -q * b, xe = xi + (xi - r) / (I - L) * (E - I), d = -xi / (E - I);
        P.push([[X(x1), Y(y1)], [X(r), Y(L)], [X(xi), Y(I)], c]);
        if (k.rays === 2) P[P.length - 1].splice(3, 0, [X(xe), Y(E)], [X(xe + d * (top - E)), Y(top)]);
      }
      for (const p of P) { const c = p.pop(); ray(g, p, m, c, small ? 1.2 : 2, still ? 1 : clamp(m.t / 1.4, 0, 1)); }
      pen.arrow(g, X(b + .4), Y(I), X(-b - .8), Y(I), IMG, small ? 2.2 : 3.8);
      pen.arrow(g, X(-1.3), Y(S + 1), X(1.5), Y(S + 1), IMG, small ? 1.6 : 2.6);
    }
    flat(g, X(0), Y(T - 1.2), 5.2 * u, 1.3 * u, EYE, small);
    /* 눈 */
    if (k.rays !== 1) { const ex = X(0), ey = Y(T + 12), r = 6.4 * u; oval(g, ex, ey - r * .35, r, r * .82, '#fff'); g.beginPath(); g.ellipse(ex, ey - r * .35, r, r * .82, 0, 0, 7); g.strokeStyle = '#4b3a2c'; g.lineWidth = small ? 1.3 : 2; g.stroke(); oval(g, ex, ey + r * .28, r * .5, r * .2, '#6b4d33'); oval(g, ex, ey + r * .34, r * .24, r * .12, '#17212a'); }
    return {o, I, S, L, T, N, X, sl};
  };
  const micro = {
    k: '현미경', nick: '현미경',
    s: {o: 1, y: 0}, b: {o: 1, y: 0}, act: 'o', cols: '1.1fr 1.1fr 1.2fr',
    n: {
      o: {i: 1, at: [0, 0], n: '대물렌즈', opts: ['4배', '10배', '40배'], c: OBJ},
      y: {i: 1, at: [0, 1], n: '접안렌즈', opts: ['10배', '15배'], c: EYE},
      im: {at: [1, 0], n: '통 속에 맺힌 세포', u: 'mm', d: 1, c: IMG, f: s => M.inner(obn(s)), e: s => `0.25 mm × ${tint(OBJ, num(M.OB[obn(s)]))}`},
      p: {at: [2, .5], n: '전체 배율', u: '배', c: OUT, t: OUTT, f: s => M.total(obn(s), eyn(s)), e: s => `${tint(OBJ, num(M.OB[obn(s)]))} × ${tint(EYE, num(M.EY[eyn(s)]))}`},
    },
    l: [['o', 'im', '첫 번째로 크게'], ['im', 'p', '한 번 더 크게'], ['y', 'p']],
    enter(m, st) { m.mem.dx = 0; },
    steps: [
      {
        k: '예상', h: '글자 ‘가’를 현미경으로 보면<br>어떻게 보일까요?', p: '신문에서 오린 글자 ‘가’를 바로 놓고 40배로 들여다봐요.',
        s: {o: 0, y: 0}, b: {o: 0, y: 0}, show: [], fix: 1, ui: {word: 1, ask: 1}, ask: ['바로 선 채로 크게', '위아래만 뒤집혀서', '위아래와 좌우가 모두 뒤집혀서'],
        a: {h: '위아래와 좌우가<br>모두 뒤집혀 보여요', show: [], ui: {ask: 0, word: 1, rays: 2}, p: ['망원경에서처럼 통 속에 거꾸로 선 상이 맺혀요. 그 상을 들여다보니 뒤집혀 보여요.', '거울에 비친 것이 아니라 상이 반 바퀴 돌아간 거예요. 그래서 왼쪽과 오른쪽도 바뀌어요.', '맞아요. 망원경에서처럼 통 속에 거꾸로 선 상이 맺히고, 그 상을 들여다봐요.']},
      },
      {
        k: '대물렌즈', h: '바로 앞에 놓인 세포가<br>통 위쪽에 크게 맺혀요', p: '망원경과 반대로 현미경의 대물렌즈는 초점 거리가 아주 짧아요. 세포를 초점보다 조금만 바깥에 두면 상은 멀리, 크게 맺혀요. 0.25 mm 세포가 10배인 2.5 mm가 돼요.',
        s: {o: 1, y: 0}, show: ['im'], lit: ['o', 'im'], fix: 1, ui: {rays: 1, big: 1},
      },
      {
        k: '접안렌즈', h: '그 상을 돋보기로<br>10배 더 키워요', p: '접안렌즈가 하는 일은 망원경과 똑같아요. 10배로 맺은 상을 다시 10배로 보니 모두 100배예요. 양파 껍질의 세포가 벽돌담처럼 보여요.',
        s: {o: 1, y: 0}, act: 'y', fix: 1, ui: {rays: 2},
      },
      {
        k: '돌리기', h: '대물렌즈를<br>40배로 돌려 보세요', p: '현미경에는 대물렌즈 세 개가 돌아가는 판에 달려 있어요. 아래 노선이나 그림의 렌즈를 눌러 바꿔 보세요.',
        s: {o: 1, y: 0}, b: {o: 1, y: 0}, act: 'o', fix: ['y'], ui: {rays: 2, turn: 1}, need: m => obn(m.s) === 2,
        a: {h: '세포가 커진 만큼<br>보이는 자리는 좁아져요', ui: {rays: 2, wide: 1}, p: '둥근 자리에 들어오는 실제 너비가 1.8 mm에서 0.45 mm로 줄었어요. 들어오는 빛도 줄어 어두워요. 그래서 낮은 배율로 먼저 찾은 뒤에 배율을 높여요.'},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `전체 배율 ${num(M.total(obn(s), eyn(s)))}배,<br>${trim(M.field(obn(s), eyn(s)), 2)} mm 너비가 보여요`, p: '둥근 자리를 좌우로 끌어 보세요. 보이는 상과 슬라이드는 서로 반대쪽으로 움직여요.',
        s: {o: 1, y: 0}, b: {o: 1, y: 0}, ui: {rays: 2, turn: 1, wide: 1, drag: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전체 배율을<br>600배로 맞춰 보세요', p: '대물렌즈와 접안렌즈를 하나씩 고르세요.',
            s: {o: 0, y: 0}, b: {o: 0, y: 0}, show: [], ui: {turn: 1}, btn: '들여다보기', after: {rays: 2, turn: 0},
            ok: m => M.total(obn(m.s), eyn(m.s)) === 600, yes: '맞았어요. 40 × 15 = 600배예요', yp: '두 렌즈가 차례로 키우니 배율을 곱해요. 더하면 55배밖에 안 돼요.',
            no: ({s}) => `지금은 ${num(M.OB[obn(s)])} × ${num(M.EY[eyn(s)])} = ${num(M.total(obn(s), eyn(s)))}배예요.`,
          },
          {
            h: '슬라이드를 오른쪽으로 밀면<br>보이는 세포는 어디로 갈까요?', p: '눈은 접안렌즈에 댄 채로 손으로 슬라이드를 천천히 밀어요.',
            s: {o: 1, y: 0}, b: {o: 1, y: 0}, show: [], keep: 1, fix: 1, ui: {}, after: {auto: 1, rays: 2}, ask: ['오른쪽', '왼쪽', '제자리'], ok: 1,
            yes: '맞았어요. 왼쪽으로 가요', yp: '상이 반 바퀴 돌아가 있어서 움직임도 거꾸로 보여요. 왼쪽 위에 보이는 것을 가운데로 옮기려면 슬라이드를 왼쪽 위로 밀어야 해요.',
            why: ['글자 ‘가’가 어떻게 보였는지 떠올려 보세요.', '', '슬라이드가 움직이면 비치는 자리도 바뀌어요.'],
          },
          {
            h: '배율을 1만 배로 올리면<br>원자가 보일까요?', p: '렌즈를 더 이어 붙이면 배율은 얼마든지 키울 수 있어요.',
            s: {o: 2, y: 0}, b: {o: 2, y: 0}, show: [], keep: 1, fix: 1, ui: {blur: 1}, after: {blur: 2}, ask: ['원자까지 또렷하게 보인다', '크기만 하고 흐릿하게 보인다', '아무것도 보이지 않는다'], ok: 1,
            yes: '맞았어요. 흐릿하게 커질 뿐이에요', yp: '빛은 물결이라 제 파장보다 훨씬 작은 것은 나누어 보여 주지 못해요. 눈에 보이는 빛의 파장은 원자보다 수천 배 길어요. 더 작은 것은 전자 현미경으로 봐요.',
            why: ['사진을 자꾸 확대하면 어떻게 되던가요? 없던 것이 생기지는 않아요.', '', '빛은 들어와요. 다만 자세한 모습이 담겨 있지 않아요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const G = gm(m), L = [], {ui} = m;
      if (ui.drag) L.push({id: 'dx', x: G.fx, y: G.fy, r: G.R});
      if (ui.turn) L.push({id: 'turn', x: G.cx, y: G.Y(33), w: 34 * G.u, h: 22 * G.u, r: 15 * G.u});
      return L;
    },
    grab(m, id, x) { if (id === 'dx') m.mem.g = [x, m.mem.dx || 0]; if (id === 'turn') { m.set({o: (obn(m.s) + 1) % 3}, 'o'); } },
    pull(m, id, x) {
      if (id !== 'dx') return;
      const G = gm(m), D = M.field(obn(m.s), eyn(m.s)), a = m.mem.g || [x, 0];
      m.mem.dx = clamp(a[1] - (x - a[0]) / (2 * G.R) * D, -D * .8, D * .8); m.dirty = true;
    },
    draw(g, w, h, m) {
      const {s, ui, small, A} = m, G = gm(m), px = small ? 13 : 16, o = obn(s), e = eyn(s), D = M.field(o, e);
      pen.fade(g, 0, 0, w, h, '#eef1fb', '#fbf7ef');
      const yt = G.yb - .2 * G.u; pen.fade(g, 0, yt, w, h - yt, '#dccaa9', '#cdb88f');
      const dx = ui.auto ? (still ? .3 : .42 * sin(m.t * 1.1)) * D : m.mem.dx || 0;
      if (ui.blur) {
        /* 배율만 키운 그림 */
        const R = min(G.R, G.W * .2), y = G.fy, a = G.x0 + G.W * .26, b = G.x0 + G.W * .74;
        disc(g, m, a, y, R, 2, 0, {}); pen.chip(g, '400배', a, y + R + (small ? 6 : 14), px, {c: OUTT, W: w});
        g.save(); g.shadowColor = 'rgba(40,40,80,.3)'; g.shadowBlur = 12; pen.dot(g, b, y, R + (small ? 3 : 7), '#39434d'); g.restore(); pen.dot(g, b, y, R, '#d8cbb0');
        if (ui.blur === 2) { g.save(); g.beginPath(); g.arc(b, y, R, 0, 7); g.clip(); const f = g.createRadialGradient(b - R * .1, y + R * .1, R * .1, b, y, R * 1.05); f.addColorStop(0, 'rgba(150,70,130,.75)'); f.addColorStop(.45, 'rgba(160,96,146,.5)'); f.addColorStop(1, 'rgba(216,203,176,0)'); g.fillStyle = f; g.fillRect(b - R, y - R, R * 2, R * 2); g.restore(); }
        else pen.text(g, '?', b, y, small ? 34 : 70, {halo: 0, c: '#8d8068', w: 600});
        pen.chip(g, '1만 배', b, y + R + (small ? 6 : 14), px, {c: OUTT, W: w});
        pen.arrow(g, a + R + (small ? 7 : 18), y, b - R - (small ? 7 : 18), y, '#9aa7b3', small ? 3 : 6);
        return veil(g, A.x0, h);
      }
      const P = scope(g, m, G, s, {rays: ui.rays, word: ui.word, dx}), {X} = P, Y = G.Y;
      if (ui.big) {
        /* 표본과 통 속의 상을 나란히 크게 */
        const bw = G.x1 - G.fx + G.R, bx = G.x1 - bw, by = G.top + (small ? 2 : 14), bh = G.H - (small ? 8 : 40), z = (bw - (small ? 24 : 60)) / 2.8, cell = (y, L, t, c) => { const x = bx + bw / 2, hh = L * z * .25; pen.box(g, x - L * z / 2, y - hh / 2, L * z, hh, hh * .24, 'rgba(250,240,206,1)'); g.beginPath(); g.roundRect(x - L * z / 2, y - hh / 2, L * z, hh, hh * .24); g.strokeStyle = '#7e5496'; g.lineWidth = clamp(L * 2, 1, small ? 3 : 5); g.stroke(); oval(g, x + L * z * .16 * (L > 1 ? -1 : 1), y, hh * .2, hh * .17, '#96468a'); pen.chip(g, t, x, y + hh / 2 + (small ? 14 : 30), px, {c, W: w}); };
        card(g, bx, by, bw, bh); cell(by + bh * .72, .25, '슬라이드 위의 세포 0.25 mm', C.ink); cell(by + bh * .26, 2.5, small ? '통 속의 상 2.5 mm' : '통 속에 맺힌 상 2.5 mm', IMG);
        pen.line(g, [[X(6), Y(P.I)], [bx, by + bh * .26]], 'rgba(160,58,148,.5)', small ? 1.4 : 2, [5, 4]); pen.line(g, [[X(9), Y(P.S + 1)], [bx, by + bh * .72]], 'rgba(90,100,120,.5)', small ? 1.4 : 2, [5, 4]);
      } else if (ui.ask) {
        /* 놓인 글자를 그대로 */
        const q = G.R * 1.3; card(g, G.fx - q * .75, G.fy - q * .55, q * 1.5, q * 1.1); pen.text(g, '가', G.fx, G.fy + 3, q * .74, {halo: 0, c: '#2b2f3a', w: 700}); pen.chip(g, '바로 놓은 글자', G.fx, G.fy - q * .55, px, {c: C.soft, W: w});
      } else {
        disc(g, m, G.fx, G.fy, G.R, o, e, {dx, word: ui.word});
        if (ui.wide) { const y = G.fy + G.R * .72, a = G.R * .69; pen.span(g, G.fx - G.R, G.fy, G.fx + G.R, G.fy, OUTT, small ? 2 : 3.2); pen.chip(g, `${trim(D, 2)} mm`, G.fx, G.fy, px, {c: OUTT}); }
        if (ui.word) { const q = small ? 34 : 74, x = G.fx - G.R - (small ? 6 : 16), y = G.fy + G.R - q * .4; card(g, x - q * .5, y - q * .5, q, q, 6); pen.text(g, '가', x, y + 1, q * .66, {halo: 0, c: '#2b2f3a', w: 700}); if (!small) pen.text(g, '놓은 모습', x, y - q * .5 - 13, 14, {c: C.soft, w: 600}); }
        if (ui.auto) { const k = still ? 1 : cos(m.t * 1.1) >= 0 ? 1 : -1, l = small ? 24 : 50; pen.arrow(g, G.fx + k * l, G.fy, G.fx - k * l, G.fy, OUTT, small ? 4 : 7); pen.arrow(g, X(0) - k * l * .8, Y(P.S - 6), X(0) + k * l * .8, Y(P.S - 6), OBJ, small ? 4 : 7); }
      }
      /* 이름표 */
      const lx = small ? X(-8) : X(-10), L = (t, y, c) => pen.chip(g, t, lx, Y(y), small ? 13 : 15, {al: 'right', c, W: w});
      if (!small || ui.turn) {
        const both = !small;
        if (both) L('접안렌즈', P.T - 1, EYE);
        if (both && ui.rays) L('상', P.I, IMG);
        L(small ? `${M.OB[o]}배` : `대물렌즈 ${M.OB[o]}배`, small ? 52 : 47, OBJ);
        if (both) L('슬라이드', P.S + 2.4, '#4a6f94');
      }
      if (ui.turn && !(m.t > 6)) { const r = 13 * G.u + (still ? 0 : 2 * sin(m.t * 5)); g.beginPath(); g.arc(X(0), Y(33), r, 0, 7); g.strokeStyle = 'rgba(45,111,184,.55)'; g.lineWidth = small ? 2 : 3; g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]); }
      veil(g, A.x0, h);
    },
  };
  Flow.add('E22-01', {parts: [tele, micro]});
})();
