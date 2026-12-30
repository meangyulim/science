/* G2-06 유전체와 전기 용량
   ① 분극: 충전한 두 판 사이에 유전체를 끼우면 분자가 조금 치우쳐 겉에 전하가 드러나고 속의 전기장이 약해진다. 전원을 떼면 전압이 내려가고, 이어 두면 전하가 더 온다.
   ② 반만: 옆으로 반만 끼우면 병렬, 틈의 반만 채우면 직렬로 나누어 본다. 끌려 들어가는 힘, 연료 재기, 돌돌 만 축전기. 계산은 G2-06-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G2_06;
  const {min, max, round, floor, ceil, PI, sin, cos, hypot} = Math;
  const POS = '#dd5644', NEG = '#2f6fc4', CHG = '#b8402f', NT = '#2360c4', VOL = C.blue, CAP = '#1f7f4c', MAT = '#8a5a1f', SRC = '#4d5f70', EF = '#6a53b0', EN = C.plum, AIR = '#46708f', GREY = '#76838f', WIRE = '#5d6a76';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.98)'); g.restore(); };
  const veil = (g, m, h, c = '249,248,254') => { const x = m.A.x0; if (!x) return; const s = g.createLinearGradient(x - 70, 0, x + 14, 0); s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 69, h); g.fillStyle = s; g.fillRect(x - 70, 0, 84, h); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const clip = (g, x, y, w, h, f, r = 0) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, t = 0) => { g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fillStyle = c; g.fill(); };
  const room = (g, w, h, m, by) => { pen.fade(g, 0, 0, w, h, '#e6dff6', '#f8f6fd'); if (by) { pen.fade(g, 0, by, w, h - by, '#e3d2b6', '#d3bf9e'); g.fillStyle = '#c2ab86'; g.fillRect(0, by, w, m.small ? 2 : 3); } veil(g, m, h); };
  const ion = (g, x, y, r, q, k = 1) => { r *= k; if (r < .4) return; pen.dot(g, x, y, r, q > 0 ? POS : NEG); const w = max(1.1, r * .32); pen.line(g, [[x - r * .5, y], [x + r * .5, y]], '#fff', w); if (q > 0) pen.line(g, [[x, y - r * .5], [x, y + r * .5]], '#fff', w); };
  const wire = (g, m, p) => pen.line(g, p, WIRE, m.small ? 2.2 : 4);
  const metal = (g, x, y, W, H) => { pen.fade(g, x, y, W, H, '#dfe6ec', '#a4b0bb'); g.strokeStyle = '#8592a0'; g.lineWidth = 1; g.strokeRect(x, y, W, H); };
  const run = (g, pts, off, r, gap) => { const L = pts.slice(1).map((p, i) => hypot(p[0] - pts[i][0], p[1] - pts[i][1])), T = L.reduce((a, b) => a + b, 0); for (let d = ((off % gap) + gap) % gap; d < T; d += gap) { let q = d, i = 0; while (i < L.length - 1 && q > L[i]) q -= L[i++]; const k = L[i] ? q / L[i] : 0; ion(g, mix(pts[i][0], pts[i + 1][0], k), mix(pts[i][1], pts[i + 1][1], k), r, -1); } };
  const loop = (t, a) => { const T = a.reduce((s, q) => s + q[0], 0); let u = t % T; for (const [d, p, q] of a) { if (u < d) return mix(p, q, ease(u / d)); u -= d; } return a.at(-1)[2]; };
  const arrowTip = (g, x, y, z, c) => pen.area(g, [[x, y + z], [x - z * .8, y - z * .6], [x + z * .8, y - z * .6]], c);

  /* 끼우는 판. 재료마다 결이 다르다: 1 종이 2 유리 */
  const slab = (g, m, x, y, W, H, k) => {
    if (!k || W < 1 || H < 1) return; const z = m.small ? .5 : 1; g.save();
    if (k === 1) { pen.fade(g, x, y, W, H, '#f6e9c9', '#ead6a8'); for (let q = y + 6 * z; q < y + H - 2; q += 9 * z) pen.line(g, [[x, q], [x + W, q]], 'rgba(170,130,70,.22)', 1); g.strokeStyle = '#c9ad74'; }
    if (k === 2) { pen.fade(g, x, y, W, H, 'rgba(196,232,224,.85)', 'rgba(150,205,196,.85)'); clip(g, x, y, W, H, () => { for (const q of [.18, .3, .7]) pen.area(g, [[x + W * q, y], [x + W * (q + .05), y], [x + W * (q + .05) - H * .6, y + H], [x + W * q - H * .6, y + H]], 'rgba(255,255,255,.38)'); }); g.strokeStyle = '#7fb3aa'; }
    g.lineWidth = m.small ? 1 : 1.6; g.strokeRect(x, y, W, H); g.restore();
  };
  /* 분자 하나. p 는 치우친 정도(0~1). (+)판이 위에 있어 전자 구름이 위로 치우친다 */
  const atom = (g, x, y, r, p) => { oval(g, x, y - r * .16 * p, r, r * (1 + .1 * p), 'rgba(92,146,214,.42)'); oval(g, x, y - r * .3 * p, r * .7, r * .66, 'rgba(92,146,214,.4)'); pen.dot(g, x, y + r * .42 * p, r * .3, POS); };
  const atoms = (g, x, y, W, H, r, p, nx, ny) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) atom(g, x + W * (i + .5) / nx, y + H * (j + .5) / ny, r, p); };

  /* 전원, 전압계, 두 판이 놓인 실험대. 기호 하나가 3 nC */
  const U = 3, KM = s => M.KAP[s.m];
  const geo = (m, o = {}) => { const {A, w, h, small} = m, by = h - (small ? 14 : 42), th = small ? 10 : 19, x0 = A.x0 + (small ? 84 : 200), x1 = w - (small ? 16 : o.right ?? 90), y = A.y0 + (small ? 46 : 100), G = small ? 86 : 178, W = x1 - x0; return {by, th, x0, x1, W, yt: y, yb: y + G, G, cx: (x0 + x1) / 2, sx: A.x0 + (small ? 4 : 10), sw: small ? 54 : 124, sh: small ? 60 : 128, in: small ? 7 : 14}; };
  const rig = (g, m, G, o) => {
    /* o: k 끼운 정도 0~1, mat, q 판의 전하, v 전압, src, p 치우침 0~1, lines */
    const {small, h, w} = m, z = small ? .5 : 1, {by, th, x0, x1, W, yt, yb, G: H, cx, sx, sw, sh} = G, sy = by - sh, f = o.k ?? 1, X = small ? x0 - 12 : x0 - 34;
    /* 판을 받치는 절연 다리 */
    for (const q of [.18, .82]) { pen.box(g, x0 + W * q - 7 * z, yb + th, 14 * z, by - yb - th, 2, '#e8edf1'); pen.box(g, x0 + W * q - 7 * z, yb + th, 4 * z, by - yb - th, 2, '#fff'); }
    /* 전압계 */
    const mw = small ? 78 : 156, mh = small ? 27 : 50, my = yt - th - mh - (small ? 8 : 20), mx = cx - mw / 2; wire(g, m, [[mx + mw * .75, my + mh], [mx + mw * .75, yt - th]]); wire(g, m, [[mx, my + mh * .6], [X, my + mh * .6], [X, yb + th / 2], [x0, yb + th / 2]]);
    pen.box(g, mx, my, mw, mh, 7 * z, '#4a5966'); pen.box(g, mx + 8 * z, my + 7 * z, mw - 16 * z, mh - 14 * z, 4 * z, '#dff0dc'); pen.text(g, o.v == null ? '? V' : `${num(o.v)} V`, cx, my + mh / 2 + .5, small ? 15 : 27, {halo: 0, c: '#1e4030', w: 600});
    /* 전원 */
    if (o.supply !== 0) {
      pen.box(g, sx, sy, sw, sh, 9 * z, '#3f4e5b'); pen.box(g, sx + sw * .1, sy + sh * .27, sw * .8, sh * .3, 5 * z, '#10231c'); pen.text(g, '120 V', sx + sw / 2, sy + sh * .425, small ? 13 : 24, {halo: 0, c: '#7dffb0', w: 600}); if (!small) { pen.text(g, '전원', sx + sw / 2, sy + sh * .8, 16, {halo: 0, c: '#dbe4ec', w: 600}); }
      const a = sx + sw * .28, b = sx + sw * .72, e = sy - 7 * z; for (const [q, c] of [[a, POS], [b, NEG]]) { pen.box(g, q - 9 * z, e - 7 * z, 18 * z, 16 * z, 3 * z, c); ion(g, q, sy + 13 * z, small ? 3.6 : 6.5, c === POS ? 1 : -1); }
      const ya = yt - th / 2, yc = yb + th / 2, xl = small ? x0 - 20 : x0 - 60;
      if (o.src) { const hp = small ? 5 : 10; wire(g, m, [[a, e - 6 * z], [a, ya], ...Array.from({length: 9}, (_, i) => [X - hp * cos(i / 8 * PI), ya - hp * sin(i / 8 * PI)]), [x0, ya]]); wire(g, m, [[b, e - 6 * z], [b, min(yc + (small ? 14 : 26), e - 14 * z)], [xl, min(yc + (small ? 14 : 26), e - 14 * z)], [xl, yc], [x0, yc]]); if (o.flow) { run(g, [[x0, ya], [a, ya], [a, e]], o.flow, small ? 3.4 : 6.4, small ? 18 : 40); run(g, [[b, e], [b, min(yc + (small ? 14 : 26), e - 14 * z)], [xl, min(yc + (small ? 14 : 26), e - 14 * z)], [xl, yc], [x0, yc]], o.flow, small ? 3.4 : 6.4, small ? 18 : 40); } }
      else for (const [q, c, dx] of [[a, POS, small ? 4 : 14], [b, NEG, small ? 10 : 34]]) { const px = q + dx, py = e - (small ? 26 : 52); g.beginPath(); g.moveTo(q, e - 6 * z); g.bezierCurveTo(q, e - 40 * z, px, py + 40 * z, px, py + 14 * z); g.strokeStyle = WIRE; g.lineWidth = small ? 2.2 : 4; g.stroke(); pen.area(g, [[px - 6 * z, py + 16 * z], [px + 6 * z, py + 16 * z], [px + 9 * z, py - 12 * z], [px + 2 * z, py - 4 * z], [px - 2 * z, py - 4 * z], [px - 9 * z, py - 12 * z]], c); }
    }
    /* 끼운 판 */
    const k = M.KAP[o.mat], sX = x0 + (1 - f) * (w - x0 + 10), yi = yt + G.in, Hi = H - 2 * G.in, p = o.p ?? (f > .99 ? 1 : 0); pen.box(g, x0, yt, W, H, 0, 'rgba(255,255,255,.35)');
    if (o.mat && f > 0) { slab(g, m, sX, yi, W, Hi, o.mat); if (sX < w) clip(g, sX, yi, min(W, w - sX), Hi, () => atoms(g, sX, yi, W, Hi, small ? 7 : 14.5, p * (1 - 1 / k) * 1.25, small ? 9 : 12, 3)); }
    metal(g, x0, yt - th, W, th); metal(g, x0, yb, W, th);
    /* 전하와 전기력선 */
    const n = o.q / U, N = max(1, ceil(n - .02)), r = min(small ? 4 : 7.4, W / N * .44), full = o.mat && f > .99;
    for (let i = 0; i < N; i++) {
      const s = clamp(n - i, 0, 1) ** .5, x = x0 + W * (i + .5) / N; if (s < .3) continue; ion(g, x, yt - th / 2, r, 1, s); ion(g, x, yb + th / 2, r, -1, s);
      if (o.lines === 0) continue; const c = 'rgba(106,83,176,.75)', lw = small ? 1.6 : 2.8, t = small ? 4 : 7;
      if (!full) { if (f < .02 || !o.mat) { pen.line(g, [[x, yt + 2], [x, yb - 2]], c, lw); arrowTip(g, x, (yt + yb) / 2, t, c); } continue; }
      const part = M.KAP[o.mat] === 6 && N === 4 ? (i === 3 ? 2 / 3 : 0) : i % k === floor(k / 2) ? 1 : 0, A = 1 - part; g.save(); g.globalAlpha = mix(1, part, p); pen.line(g, [[x, yi], [x, yi + Hi]], c, lw); arrowTip(g, x, (yt + yb) / 2, t, c); g.restore(); for (const [u, v] of [[yt + 1, yi], [yi + Hi, yb - 1]]) pen.line(g, [[x, u], [x, v]], c, lw); if (A > .2) { ion(g, x, yi, r * .92, -1, p * A ** .5); ion(g, x, yi + Hi, r * .92, 1, p * A ** .5); }
    }
    return {yi, Hi};
  };
  /* 분자를 크게 */
  const zoom = (g, m) => {
    const {A, w, h, small, fs} = m, x0 = A.x0 + (small ? 10 : 26), x1 = w - (small ? 104 : 250), W = x1 - x0, y0 = A.y0 + (small ? 6 : 18), y1 = h - (small ? 10 : 34), th = small ? 14 : 30, gp = small ? 9 : 20, yi = y0 + th + gp, Hi = y1 - th - gp - yi, p = still ? 1 : loop(m.t, [[1.3, 0, 0], [1.4, 0, 1], [4.2, 1, 1], [.7, 1, 0]]), nx = small ? 6 : 7, r = min(W / nx * .4, Hi / 3 * .4), z = small ? .5 : 1;
    room(g, w, h, m); metal(g, x0, y0, W, th); metal(g, x0, y1 - th, W, th); for (let i = 0; i < nx; i++) { const x = x0 + W * (i + .5) / nx; if (p > .02) { g.save(); g.globalAlpha = min(1, p * 1.4); ion(g, x, y0 + th / 2, small ? 5 : 10, 1); ion(g, x, y1 - th / 2, small ? 5 : 10, -1); g.restore(); } }
    slab(g, m, x0, yi, W, Hi, 1); atoms(g, x0, yi, W, Hi, r, p, nx, 3);
    /* 겉에 드러난 전하와 속에서 지워지는 이웃 */
    if (p > .6) { const a = (p - .6) / .4; g.save(); g.globalAlpha = a; pen.box(g, x0 + 2, yi + 1, W - 4, Hi * .085, 3, 'rgba(47,111,196,.34)'); pen.box(g, x0 + 2, yi + Hi * .915, W - 4, Hi * .085, 3, 'rgba(221,86,68,.34)'); for (let i = 0; i < nx; i++) { const x = x0 + W * (i + .5) / nx; ion(g, x, yi + Hi * .045, small ? 4 : 8, -1); ion(g, x, yi + Hi * .955, small ? 4 : 8, 1); } for (const q of [1 / 3, 2 / 3]) { g.setLineDash([5, 4]); g.strokeStyle = 'rgba(77,95,112,.6)'; g.lineWidth = small ? 1.4 : 2; g.beginPath(); g.ellipse(x0 + W * (small ? 2.5 : 3.5) / nx, yi + Hi * q, r * .75, r * .62, 0, 0, 7); g.stroke(); g.setLineDash([]); } g.restore(); }
    const tx = x1 + (small ? 7 : 22), T = [[y0 + th / 2, '(+)로 충전한 판', '(+)판', CHG], [yi + Hi * .06, '겉에 드러난 (−)전하', '겉의 (−)', NT], [yi + Hi / 2, '속에서는 이웃끼리 지워요', '속은 0', GREY], [yi + Hi * .94, '겉에 드러난 (+)전하', '겉의 (+)', CHG], [y1 - th / 2, '(−)로 충전한 판', '(−)판', NT]]; T.forEach(([y, a, b, c], i) => { if (i && i < 4 && p < .6) return; pen.text(g, small ? b : a, tx, y + (i === 1 ? 7 : i === 3 ? -7 : 0) * z, small ? 14 : 17, {al: 'left', w: 600, c}); });
  };

  const slabPart = {
    k: '분극', nick: '유전체의 분극', s: {m: 1, src: 0}, b: {m: 0, src: 0}, act: 'm', cols: '1.15fr 1.1fr 1.25fr',
    n: {
      m: {i: 1, at: [0, 0], n: '끼운 물질', opts: M.NAME, c: MAT},
      src: {i: 1, at: [0, 1], n: '전원', opts: ['떼어 냄', '이어 둠'], c: SRC},
      V: {at: [1, 0], n: '두 판의 전압', u: 'V', c: VOL, f: s => M.volt(s.m, s.src), lo: () => 0, e: s => (s.src ? '전원이 120 V로 지켜요' : `120 V ÷ ${tint(MAT, num(KM(s)))}`)},
      Q: {at: [1, 1], n: '모인 전하', u: 'nC', c: CHG, f: s => M.charge(s.m, s.src), lo: () => 0, e: s => (s.src ? `12 nC × ${tint(MAT, num(KM(s)))}` : '나갈 길이 없어 그대로')},
      C: {at: [2, .5], n: '전기 용량', u: 'pF', c: CAP, f: s => M.cap(s.m), lo: () => 0, e: s => `${tint(CHG, num(M.charge(s.m, s.src)) + ' nC')} ÷ ${tint(VOL, num(M.volt(s.m, s.src)) + ' V')}`},
    },
    l: [['m', 'V', '떼면 전압이 내려가요'], ['m', 'Q'], ['src', 'V'], ['src', 'Q', '이으면 전하가 더 와요'], ['V', 'C'], ['Q', 'C']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '전원을 떼고 종이를 끼우면<br>전압은 어떻게 될까요?', p: '두 판을 120 V로 충전한 다음 전원을 떼어 냈어요. 이제 전기가 통하지 않는 두꺼운 종이를 판 사이에 밀어 넣어요. 위의 전압계는 얼마를 가리킬까요?',
        s: {m: 1, src: 0}, show: [], fix: 1, ui: {put: 1}, ask: ['120 V 그대로다', '올라간다', '내려간다'],
        a: {h: '닿지도 않았는데<br>30 V로 내려가요', show: [], ui: {put: 2}, p: ['전하가 빠져나갈 길이 없는데도 전압이 4분의 1로 내려갔어요.', '거꾸로예요. 종이를 넣자 전압이 4분의 1로 내려갔어요.', '맞아요. 전하는 그대로인데 전압만 4분의 1로 내려갔어요.']},
        go: '종이 속에서 무슨 일이?',
      },
      {
        k: '치우침', h: '분자마다 조금씩 치우쳐<br>겉에 전하가 드러나요', p: '종이 속 전자는 분자를 떠나지 못하지만 (+)판 쪽으로 살짝 당겨져요. 속에서는 이웃끼리 지워지고 맨 위와 맨 아래에만 전하가 남아요. 이것을 <b>유전 분극</b>이라고 해요.',
        s: {m: 1, src: 0}, show: [], lit: ['m'], fix: 1, ui: {zoom: 1},
      },
      {
        k: '가림', h: '겉에 드러난 전하가<br>전기장을 가려요', p: '판의 전하 12 nC 가운데 9 nC만큼을 종이 겉의 전하가 가려요. 남은 3 nC만 속으로 전기장을 보내니 세기가 4분의 1이 돼요. 이 4를 <b>유전 상수 κ</b>라고 하고, 물질마다 달라요.',
        s: {m: 1, src: 0}, show: ['V'], lit: ['m', 'V'], fix: 1, ui: {lines: 1},
      },
      {
        k: '용량', h: '같은 전하가 낮은 전압에<br>담기니 용량이 4배예요', p: '전기장이 약하면 두 판의 전압도 낮아요. 120 V에 담던 12 nC을 30 V에 담으니 1 V마다 담는 전하, 곧 전기 용량이 4배가 됐어요. <b>C = κC₀</b>',
        s: {m: 1, src: 0}, show: ['V', 'Q', 'C'], fix: 1, ui: {pour: 1},
      },
      {
        k: '이어 두기', h: '전원을 이어 두면<br>전하가 더 들어와요', p: '이번에는 전원이 120 V를 지켜요. 종이가 들어가며 가리는 만큼 전원이 전하를 더 보내서 12 nC이 48 nC이 돼요. 그래서 더 많이 저장돼요. 용량은 이때도 4배예요.',
        s: {m: 1, src: 1}, b: {m: 0, src: 1}, show: ['V', 'Q', 'C'], fix: 1, ui: {feed: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (!s.m ? '비어 있으면<br>100 pF 그대로예요' : s.src ? `전원을 이은 채 ${M.NAME[s.m]}를 끼우면<br>${num(M.charge(s.m, 1))} nC이 모여요` : `전원을 떼고 ${M.NAME[s.m]}를 끼우면<br>${num(M.volt(s.m, 0))} V가 돼요`), p: '물질과 전원을 바꿔 보세요. 유전 상수는 반올림해서 공기 1, 종이 4, 유리 6으로 했어요. <b>C = κC₀</b>',
        s: {m: 1, src: 0}, b: {m: 0, src: 0}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전원을 이은 채 유리를 끼우면<br>전하는 얼마나 모일까요?', p: '비었을 때 100 pF이고 전원은 120 V예요. 유리의 유전 상수는 약 6이에요.',
            s: {m: 0, src: 1}, b: {m: 0, src: 1}, show: [], fix: 1, ui: {free: 1, ready: 1}, after: {ready: 0}, then: m => { m.t = 0; m.set({m: 2}, 'm'); }, ask: ['2 nC', '12 nC', '72 nC'], ok: 2,
            yes: '맞았어요. 72 nC이에요', yp: '전기 용량이 100 × 6 = 600 pF이 돼요. 600 pF × 120 V = 72,000 pC, 곧 72 nC이에요.',
            why: ['전하가 6분의 1로 줄 까닭은 없어요. 전원이 전하를 더 보내는 쪽이에요.', '전원을 떼었을 때의 이야기예요. 이어 두면 전하가 더 들어올 수 있어요.', ''],
          },
          {
            h: '끼웠던 종이를 다시 빼면<br>전압은 어떻게 될까요?', p: '전원은 떼어 냈고 전압계는 30 V예요. 종이만 천천히 빼내요.',
            s: {m: 1, src: 0}, b: {m: 1, src: 0}, show: [], fix: 1, ui: {pull: 1}, after: {pull: 2}, then: m => { m.t = 0; m.set({m: 0}, 'm'); }, ask: ['30 V 그대로다', '0 V가 된다', '120 V로 돌아간다'], ok: 2,
            yes: '맞았어요.<br>120 V로 돌아가요', yp: '판의 전하 12 nC은 그대로 있었어요. 가려 주던 종이가 없어지니 전기장과 전압이 처음으로 돌아가요. 전압이 오른 만큼의 에너지는 종이를 빼낸 손이 준 거예요.',
            why: ['30 V였던 것은 종이 겉의 전하가 가려 주었기 때문이에요. 종이가 없으면요?', '판의 전하는 사라진 적이 없어요. 종이가 가져간 전하도 없어요.', ''],
          },
          {
            h: '전압계가 20 V를 가리키도록<br>골라 보세요', p: '120 V로 충전해 둔 판이에요. 끼울 물질과 전원을 떼어 낼지 이어 둘지를 고르세요.',
            s: {m: 0, src: 1}, b: {m: 0, src: 1}, show: [], ui: {free: 1, hide: 1}, btn: '재어 보기', after: {hide: 0}, ok: m => m.s.m === 2 && m.s.src === 0,
            yes: '맞았어요.<br>전원을 떼고 유리를 끼워요', yp: '20 V는 120 V의 6분의 1이라 유전 상수가 6이어야 해요. 전원을 떼어야 전압이 바뀔 수 있고요. 120 ÷ 6 = 20 V예요.',
            no: ({s}) => (s.src ? '전원을 이어 두면 무엇을 끼워도 120 V예요. 전압이 바뀌려면 어떻게 해야 할까요?' : !s.m ? '아무것도 끼우지 않아서 120 V 그대로예요.' : `지금은 120 ÷ ${num(KM(s))} = ${num(M.volt(s.m, 0))} V예요. 20 V가 되려면 유전 상수가 얼마여야 할까요?`),
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {s, ui, small, A} = m, t = m.t;
      if (ui.zoom) return zoom(g, m);
      const G = geo(m, {right: ui.lines || ui.pour ? 230 : 90}); if (small && (ui.lines || ui.pour)) { G.x1 = w - 106; G.W = G.x1 - G.x0; G.cx = (G.x0 + G.x1) / 2; }
      room(g, w, h, m, G.by);
      const lab = (x, y, a, c) => pen.chip(g, a, x, y, small ? 13 : 17, {c, W: w}), side = G.x1 + (small ? 8 : 22);
      if (ui.put) { const on = ui.put === 2, f = on ? (still ? 1 : ease((t - .5) / 2)) : 0, v = f > .99 ? mix(120, 30, still ? 1 : ease((t - 2.4) / .9)) : 120; rig(g, m, G, {k: on ? f : 0, mat: 1, q: 12, v, src: 0, p: clamp((t - 2.4) / .9, 0, 1) * (still ? 0 : 1) + (still ? 1 : 0)}); if (!on) { const y = G.yt + G.G / 2, W = small ? 58 : 150; slab(g, m, w - W, G.yt + G.in, W + 10, G.G - 2 * G.in, 1); clip(g, w - W, G.yt + G.in, W, G.G - 2 * G.in, () => atoms(g, w - W, G.yt + G.in, W * 1.2, G.G - 2 * G.in, small ? 7 : 14.5, 0, small ? 3 : 4, 3)); pen.arrow(g, w - W - (small ? 6 : 12), y, w - W - (small ? 34 : 76), y, MAT, small ? 5 : 9); } return; }
      if (ui.pull) { const on = ui.pull === 2, f = on ? (still ? 0 : 1 - ease((t - .4) / 2.2)) : 1; rig(g, m, G, {k: f, mat: 1, q: 12, v: f > .99 ? 30 : f < .01 ? 120 : 120 / (1 + 3 * f), src: 0, p: f > .99 ? 1 : 0}); if (!on) pen.arrow(g, G.x1 - (small ? 40 : 60), G.yt + G.G / 2, G.x1 + (small ? 8 : 40), G.yt + G.G / 2, MAT, small ? 5 : 9); return; }
      if (ui.lines) {
        const p = still ? 1 : loop(t, [[1.2, 0, 0], [1.4, 0, 1], [4.4, 1, 1], [.6, 1, 0]]); rig(g, m, G, {k: 1, mat: 1, q: 12, v: mix(120, 30, p), src: 0, p}); const Y = [G.yt - G.th / 2, G.yt + G.in + (small ? 11 : 26), G.yt + G.G * .56], T = [[small ? '판 12 nC' : '판의 전하 12 nC', CHG], [small ? '가림 9 nC' : '겉이 가린 9 nC', NT], [small ? '남은 3 nC' : '속에 남은 3 nC', EF]]; T.forEach(([a, c], i) => { if (i && p < .8) return; pen.text(g, a, side, Y[i], small ? 14 : 18, {al: 'left', w: 600, c}); }); if (p > .8 && !small) pen.text(g, '전기장 4분의 1', side, Y[2] + 28, 16, {al: 'left', w: 600, c: EF}); return;
      }
      if (ui.pour) {
        rig(g, m, G, {k: 1, mat: 1, q: 12, v: 30, src: 0, p: 1}); const cw = small ? 92 : 190, x = w - cw - (small ? 6 : 26), y0 = A.y0 + (small ? 4 : 14), H = G.by - y0 - (small ? 6 : 16); card(g, x, y0, cw, H); pen.text(g, small ? '12 nC을' : '같은 12 nC을 담는 통', x + cw / 2, y0 + (small ? 14 : 24), small ? 13 : 15, {halo: 0, w: 600, c: CHG});
        /* 넓이 × 높이 = 전하: 좁고 높은 통과 넓고 낮은 통 */
        const b = y0 + H - (small ? 20 : 34), hh = b - y0 - (small ? 52 : 78), u = cw * (small ? .15 : .14); [[x + cw * .1, u, 120, '100 pF', GREY], [x + cw * .36, u * 4, 30, '400 pF', CAP]].forEach(([X, W, v, n, c]) => { const H1 = hh * v / 120; pen.box(g, X, b - H1, W, H1, 0, 'rgba(221,86,68,.5)'); pen.line(g, [[X, b - hh - 4], [X, b], [X + W, b], [X + W, b - hh - 4]], c, small ? 2 : 3); pen.text(g, `${v} V`, X + W / 2 + (v === 120 ? (small ? 7 : 4) : 0), b - H1 - (small ? (v === 120 ? 15 : 10) : 14), small ? 13 : 16, {w: 600, c: VOL}); pen.text(g, small ? n.replace(' pF', '') : n, X + W / 2 + (v === 120 && !small ? 8 : 0), b + (small ? 10 : 17), small ? 13 : 15, {halo: 0, w: 600, c}); }); return;
      }
      if (ui.feed) {
        const u = still ? 1 : clamp((t % 8.5 - .5) / 3.2, 0, 1), k = ease(u), q = 12 + 36 * k; rig(g, m, G, {k, mat: 1, q, v: 120, src: 1, p: k > .99 ? 1 : k, flow: u > 0 && u < 1 ? t * (small ? 34 : 74) : 0}); lab(G.cx, G.yb + G.th + (small ? 16 : 30), `${num(q)} nC`, CHG); return;
      }
      /* 바꿔 보기 */
      const k = !s.m ? 1 : still ? 1 : ease(t / .9), hide = ui.hide, full = !s.m || k > .99;
      if (ui.ready) { rig(g, m, G, {k: 0, mat: 0, q: 12, v: 120, src: 1}); const W = small ? 52 : 140; slab(g, m, w - W, G.yt + G.in, W + 10, G.G - 2 * G.in, 2); pen.arrow(g, w - W - (small ? 4 : 10), G.yt + G.G / 2, w - W - (small ? 32 : 70), G.yt + G.G / 2, '#3f8c80', small ? 5 : 9); return; }
      rig(g, m, G, {k, mat: s.m, q: full && !hide ? M.charge(s.m, s.src) : 12, v: hide ? null : full ? M.volt(s.m, s.src) : 120, src: s.src, p: k > .99 && !hide ? 1 : 0}); if (!hide) lab(G.cx, G.yb + G.th + (small ? 16 : 30), `${num(full ? M.charge(s.m, s.src) : 12)} nC`, CHG);
    },
  };

  /* ══ 2. 반만 끼우기 ══ 종이(유전 상수 4). x 는 백분율 */
  const Hc = s => M.half(s.w, s.x), geoH = m => { const {A, w, h, small, ui} = m, by = h - (small ? 14 : 42), th = small ? 10 : 20, x0 = A.x0 + (small ? 14 : 44), x1 = w - (small ? 14 : 60), G = small ? (ui.k ? 100 : 92) : 200, yt = A.y0 + (small ? 34 : 78); return {by, th, x0, x1, W: x1 - x0, yt, yb: yt + G, G}; };
  /* 판 한 쌍: 기호 하나 = 3 nC. mat 0 이면 빈 틈. e 는 틈 속 유전체의 유전 상수(선이 성기게) */
  const duo = (g, m, x, W, yt, G, n, o = {}) => { const {small} = m, th = small ? 10 : 20, r = min(small ? 4 : 7.4, W / max(1, n) * .44), N = max(1, ceil(n - .05)); if (o.top !== 0) metal(g, x, yt - th, W, th); if (o.bot !== 0) metal(g, x, yt + G, W, th); for (let i = 0; i < N; i++) { const s = clamp(n - i, 0, 1) ** .5, X = x + W * min(.97, (i + .5) / max(1, n)); if (s < .3) continue; if (o.top !== 0) ion(g, X, yt - th / 2, r, 1, s); if (o.bot !== 0) ion(g, X, yt + G + th / 2, r, -1, s); } };
  const fieldLines = (g, m, x, W, y, H, n) => { const {small} = m, N = max(1, round(n)); for (let i = 0; i < N; i++) { const X = x + W * (i + .5) / N; pen.line(g, [[X, y + 2], [X, y + H - 2]], 'rgba(106,83,176,.6)', small ? 1.4 : 2.4); if (H > 24) arrowTip(g, X, y + H / 2, small ? 3.6 : 6, 'rgba(106,83,176,.8)'); } };
  /* 옆으로 x % 끼운 축전기. u 는 갈라 놓은 정도 */
  const sideway = (g, m, G, x, u = 0, o = {}) => {
    const {small} = m, {x0, W, yt, G: H, th} = G, f = x / 100, gap = (small ? 30 : 84) * u, W2 = W - gap, wa = W2 * (1 - f), wp = W2 * f, xp = x0 + wa + gap, na = 12 * (1 - f) / 3, np = 48 * f / 3;
    if (u > .02) for (const y of [yt - th / 2, yt + H + th / 2]) wire(g, m, [[x0 + wa, y], [xp, y]]);
    if (o.lines !== 0) fieldLines(g, m, x0, wa, yt, H, 4 * (1 - f) + .01); slab(g, m, xp, yt + 2, wp, H - 4, 1); if (o.lines !== 0) fieldLines(g, m, xp, wp, yt, H, 4 * f + .01); duo(g, m, x0, wa, yt, H, na); duo(g, m, xp, wp, yt, H, np);
    return {wa, wp, xp, cy: yt + H / 2};
  };
  /* 겹쳐서 x % 채운 축전기 */
  const stacked = (g, m, G, x, u = 0) => {
    const {small} = m, {x0, W, yt, G: H, th} = G, f = x / 100, L = (small ? 24 : 58) * u, Hx = H - L, hp = Hx * f, ha = Hx - hp, n = Hc({w: 1, x}) * .12 / 3, tf = small ? 3 : 6, yp = yt + ha + L;
    fieldLines(g, m, x0, W, yt, ha, n); slab(g, m, x0, yp, W, hp - 1, 1); fieldLines(g, m, x0, W, yp, hp, max(1, n / 4)); duo(g, m, x0, W, yt, H, n);
    if (u > .02) { metal(g, x0, yt + ha, W, tf); metal(g, x0, yp - tf, W, tf); wire(g, m, [[x0 + W / 2, yt + ha + tf], [x0 + W / 2, yp - tf]]); } else if (u === 0) { /* 겉의 전하 */ const k = floor(n * .75); for (let i = 0; i < k; i++) { const X = x0 + W * (i + .5) / k; ion(g, X, yp + (small ? 5 : 9), small ? 3.4 : 6, -1); } }
    return {ha, hp, yp, ya: yt};
  };
  const tank = (g, m) => {
    const {A, w, h, small, fs} = m, x0 = A.x0 + (small ? 8 : 24), x1 = w - (small ? 122 : 250), y0 = A.y0 + (small ? 12 : 36), y1 = h - (small ? 14 : 44), f = still ? .6 : .5 + .38 * sin(m.t * .8), z = small ? .5 : 1, W = x1 - x0, H = y1 - y0;
    pen.fade(g, 0, 0, w, h, '#dbe7f5', '#f3f8fd'); veil(g, m, h, '249,251,254');
    /* 날개 속 연료통 */
    pen.box(g, x0, y0, W, H, 16 * z, '#c3cdd6'); pen.box(g, x0 + 7 * z, y0 + 7 * z, W - 14 * z, H - 14 * z, 11 * z, '#f2f6f9'); const ix = x0 + 7 * z, iw = W - 14 * z, ib = y1 - 7 * z, ih = H - 14 * z, yl = ib - ih * (.04 + .9 * f);
    clip(g, ix, y0 + 7 * z, iw, ih, () => { pen.fade(g, ix, yl, iw, ib - yl, '#f6d27a', '#e2ab42'); pen.line(g, [[ix, yl], [ix + iw, yl]], '#fff3cf', small ? 2 : 4); }, 11 * z); pen.box(g, x0 + W * .1, y0 - 9 * z, 44 * z, 12 * z, 3, '#8d99a6');
    /* 겹쳐 세운 두 통을 잘라 본 모습 */
    const px = x0 + W * .56, pw = small ? 44 : 96, pt = y0 + 1 * z, pb = ib - 6 * z, tw = small ? 4 : 8, gp = small ? 9 : 22; pen.box(g, px - pw / 2, pt, tw, pb - pt, 1, '#7f8d9a'); pen.box(g, px + pw / 2 - tw, pt, tw, pb - pt, 1, '#7f8d9a'); pen.box(g, px - pw / 2 + tw + gp, pt, pw - 2 * (tw + gp), pb - pt, 1, '#a9b5bf'); pen.box(g, px - pw / 2 + tw + gp, pt, tw * .6, pb - pt, 1, '#dbe3ea');
    for (const s of [-1, 1]) { const cx = px + s * (pw / 2 - tw - gp / 2); if (ib - yl > 20) for (let y = yl + (small ? 8 : 16); y < pb - 6; y += small ? 13 : 27) { atom(g, cx, y, small ? 3.6 : 8, 0); } for (let y = pt + 12 * z; y < pb - 8 * z; y += (small ? 13 : 27) * (y < yl ? 1.5 : .8)) { ion(g, px + s * (pw / 2 - tw / 2), y, small ? 2.4 : 4.6, -1); ion(g, px + s * (pw / 2 - tw - gp - tw * .3), y, small ? 2.4 : 4.6, 1); } }
    /* 계기 */
    const mw = small ? 104 : 200, mx = w - mw - (small ? 8 : 26), my = y0, mh = small ? 104 : 210; wire(g, m, [[px, pt], [px, y0 - 16 * z], [mx + mw * .3, y0 - 16 * z], [mx + mw * .3, my + 4]]); pen.box(g, mx, my, mw, mh, 12 * z, '#33424f'); const cx = mx + mw / 2, cy = my + mh * .6, R = mw * .36; pen.dot(g, cx, cy, R + 5 * z, '#1c2730'); g.beginPath(); g.arc(cx, cy, R * .84, PI, 2 * PI); g.strokeStyle = '#5d7385'; g.lineWidth = small ? 4 : 8; g.stroke(); const a = PI + PI * f; g.beginPath(); g.arc(cx, cy, R * .84, PI, a); g.strokeStyle = '#f3b83f'; g.stroke(); pen.line(g, [[cx, cy], [cx + cos(a) * R * .72, cy + sin(a) * R * .72]], '#fff', small ? 2 : 4); pen.dot(g, cx, cy, 6 * z, '#fff'); pen.text(g, `${num(f * 100)}%`, cx, cy + R * .5, small ? 14 : 24, {halo: 0, c: '#fff', w: 600}); pen.text(g, small ? '연료' : '남은 연료', cx, my + mh * .12, small ? 13 : 16, {halo: 0, c: '#dbe4ec', w: 600});
    pen.chip(g, `${num(M.fuel(f * 100))} pF`, cx, my + mh + (small ? 20 : 40), small ? 15 : 24, {c: CAP}); if (!small) pen.text(g, '비었을 때 100 pF', cx, my + mh + 78, 15, {c: C.soft});
  };
  /* 돌돌 만 축전기 */
  const rolled = (g, m) => {
    const {A, w, h, small, fs} = m, x0 = A.x0 + (small ? 6 : 20), x1 = w - (small ? 8 : 30), W = x1 - x0, H = h - A.y0, z = small ? .5 : 1, u = still ? 1 : loop(m.t, [[.8, 0, 0], [2.6, 0, 1], [4, 1, 1], [1.4, 1, 0]]), cy = A.y0 + H * (small ? .5 : .48), R = H * (small ? .3 : .28), cx = x0 + R + (small ? 6 : 20), L = [['#e9d5a4', '종이'], ['#aeb9c4', '알루미늄'], ['#e9d5a4', '종이'], ['#8a97a4', '알루미늄']], t = small ? 6 : 12;
    room(g, w, h, m);
    /* 풀린 띠: 두루마리의 맨 아래에서 오른쪽으로 */
    const yb = cy + R, ex = mix(cx + R * .3, x1 - (small ? 74 : 190), u); L.forEach(([c], i) => { const y = yb - (i + 1) * t, e = ex - i * (small ? 10 : 24) * u; if (e > cx) { pen.box(g, cx, y, e - cx, t - (small ? 1 : 1.5), 0, c); } });
    /* 두루마리: 나선 */
    pen.dot(g, cx, cy, R, '#e9d5a4'); const turns = small ? 5 : 7, T = turns * 2 * PI; L.forEach(([c], i) => { const p = []; for (let a = 0; a <= T; a += .12) { const r = R * (.16 + .84 * a / T) - i * R * .84 / turns / 4; if (r > R * .1) p.push([cx + r * cos(PI / 2 - T + a + PI * 2), cy + r * sin(PI / 2 - T + a + PI * 2)]); } pen.line(g, p, c, R * .84 / turns / 4 * .92); }); pen.dot(g, cx, cy, R * .1, '#fff'); 
    /* 띠의 이름표 */
    if (u > .6) { const al = (u - .6) / .4; g.save(); g.globalAlpha = al; [[0, '종이'], [1, '알루미늄 (−)'], [2, '종이'], [3, '알루미늄 (+)']].forEach(([i, n]) => { const y = yb - (i + .5) * t, tx = x1 - (small ? 66 : 170), ty = yb - (small ? 0 : 6) - i * (small ? 19 : 36) + (small ? 12 : 24); pen.line(g, [[ex - i * (small ? 10 : 24) * u + 3, y], [tx - (small ? 5 : 10), ty]], 'rgba(77,95,112,.6)', small ? 1.2 : 1.8); pen.text(g, small ? n.replace('알루미늄', '판') : n, tx, ty, small ? 13 : 17, {al: 'left', w: 600, c: i % 2 ? '#4d5f70' : MAT}); }); g.restore(); }
    /* 다 만 부품 */
    const bw = small ? 84 : 190, bh = small ? 34 : 74, bx = cx + R + (small ? 26 : 90), by = A.y0 + H * (small ? .2 : .22) - bh / 2; for (const [a, b] of [[bx - 26 * z, bx + 4], [bx + bw - 4, bx + bw + 26 * z]]) pen.line(g, [[a, by + bh / 2], [b, by + bh / 2]], '#9aa7b3', small ? 2 : 4); const s0 = g.createLinearGradient(0, by, 0, by + bh); s0.addColorStop(0, '#d99a35'); s0.addColorStop(.35, '#f6cf7c'); s0.addColorStop(1, '#a86a1c'); pen.box(g, bx, by, bw, bh, bh * .3, s0); pen.text(g, small ? '1 μF' : '1 μF 400 V', bx + bw / 2, by + bh / 2 + .5, small ? 14 : 22, {halo: 0, c: '#4a2c08', w: 600}); if (!small) pen.text(g, '속에 이렇게 말려 있어요', bx + bw / 2, by + bh + 22, 16, {c: C.ink});
  };
  const drag = (g, m) => {
    const {A, w, h, small, fs} = m, x0 = A.x0 + (small ? 6 : 20), by = h - (small ? 14 : 42), gw = small ? 138 : 280, gx = w - gw - (small ? 6 : 26), pW = gx - x0 - (small ? 48 : 120), th = small ? 10 : 20, yt = A.y0 + (small ? 56 : 130), G = small ? 62 : 130, t = still ? 1.6 : m.t % 5.6, f = clamp(t < .8 ? .2 : .2 + .8 * ((t - .8) / 2.2) ** 2, .2, 1), z = small ? .5 : 1;
    room(g, w, h, m, by); for (const q of [.2, .8]) pen.box(g, x0 + pW * q - 6 * z, yt + G + th, 12 * z, by - yt - G - th, 2, '#e8edf1');
    const sx = x0 + pW * (1 - f), sy = yt + (small ? 5 : 10), sh = G - (small ? 10 : 20), X0 = x0 + pW, na = 4 * (1 - f) / (1 + 3 * f), np = 4 - na;
    slab(g, m, sx, sy, pW, sh, 1); clip(g, sx, sy, pW, sh, () => atoms(g, sx, sy, pW, sh, small ? 6 : 13, .9, small ? 6 : 8, 2)); if (f < .97) { fieldLines(g, m, x0, pW * (1 - f), yt, G, na); duo(g, m, x0, pW * (1 - f), yt, G, na); } fieldLines(g, m, sx, pW * f, yt, G, np / 4); duo(g, m, sx, pW * f, yt, G, np);
    /* 판의 가장자리에서 바깥으로 휜 전기장. 여기에 걸린 종이가 안으로 끌린다 */
    for (let i = 0; i < 3; i++) { const b = (small ? 13 : 30) * (i + 1), X = X0 - (small ? 2 : 4) + i * 2; g.beginPath(); g.moveTo(X, yt + 1); g.quadraticCurveTo(X0 + b, yt + G / 2, X, yt + G - 1); g.strokeStyle = `rgba(106,83,176,${.85 - i * .2})`; g.lineWidth = small ? 1.4 : 2.4; g.stroke(); }
    const la = min(small ? 34 : 84, pW * (1 - f) - (small ? 4 : 8)); if (la > (small ? 8 : 16)) pen.arrow(g, X0 + la, yt + G / 2, X0 - (small ? 4 : 10), yt + G / 2, FOR, small ? 5 : 10); if (!small) pen.text(g, '전원은 떼어 냈어요', x0 + pW / 2, yt + G + th + 28, 16, {c: C.soft});
    /* 에너지 */
    const gy = A.y0 + (small ? 4 : 14), gh = by - gy - (small ? 6 : 16); card(g, gx, gy, gw, gh); const l = gx + (small ? 30 : 58), r = gx + gw - (small ? 10 : 24), T = gy + (small ? 30 : 56), b = gy + gh - (small ? 24 : 46), X = q => mix(l, r, q / 100), Y = q => mix(b, T, q / 760); pen.text(g, small ? '에너지 (nJ)' : '저장된 에너지 (nJ)', gx + (small ? 7 : 14), gy + (small ? 13 : 24), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: EN}); for (const q of [180, 720]) { pen.line(g, [[l, Y(q)], [r, Y(q)]], '#e6eaef', 1.2); pen.text(g, `${q}`, l - (small ? 4 : 8), Y(q), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); } pen.line(g, [[l, T - 6], [l, b], [r, b]], '#8b97a2', small ? 1.4 : 2); const pts = Array.from({length: 41}, (_, i) => [X(i * 2.5), Y(M.pull(i * 2.5))]); pen.area(g, [[l, b], ...pts, [r, b]], 'rgba(154,46,142,.1)'); pen.line(g, pts, EN, small ? 3 : 5); pen.ball(g, X(f * 100), Y(M.pull(f * 100)) - (small ? 5 : 9), small ? 6 : 11, MAT); for (const q of [0, 100]) pen.text(g, `${q}%`, clamp(X(q), l + 4, r - 12), b + (small ? 12 : 20), small ? 13 : 15, {halo: 0, c: C.soft}); if (!small) pen.text(g, '끼운 비율', (l + r) / 2, b + 20, 15, {halo: 0, c: C.soft});
  };
  const FOR = '#d8641c';
  const halfPart = {
    k: '반만', nick: '반만 끼운 유전체', s: {w: 0, x: 50}, b: {w: 0, x: 50}, act: 'x', cols: '1.05fr 1.1fr 1.25fr',
    n: {
      w: {i: 1, at: [0, 0], n: '끼우는 방법', opts: ['옆으로', '겹쳐서'], c: SRC},
      x: {i: 1, at: [0, 1], n: '종이가 차지한 몫', u: '%', min: 10, max: 90, step: 10, x0: 0, c: MAT},
      P: {at: [1, 0], n: '종이 쪽의 용량', u: 'pF', c: MAT, f: s => M.parts(s.w, s.x)[0], lo: () => 0, hi: s => (s.w ? 4200 : 380), e: s => (s.w ? `4 × 100 ÷ ${trim(s.x / 100, 1)}` : `4 × 100 × ${trim(s.x / 100, 1)}`)},
      N: {at: [1, 1], n: '빈 쪽의 용량', u: 'pF', c: AIR, f: s => M.parts(s.w, s.x)[1], lo: () => 0, hi: s => (s.w ? 1050 : 100), e: s => (s.w ? `100 ÷ ${trim(1 - s.x / 100, 1)}` : `100 × ${trim(1 - s.x / 100, 1)}`)},
      C: {at: [2, .5], n: '전체 전기 용량', u: 'pF', c: CAP, f: Hc, lo: () => 0, hi: () => 400, e: s => { const [a, b] = M.parts(s.w, s.x); return s.w ? `1 ÷ (${tint(MAT, '1/' + num(a))} + ${tint(AIR, '1/' + num(b))})` : `${tint(MAT, num(a))} + ${tint(AIR, num(b))}`; }},
    },
    l: [['w', 'P'], ['w', 'N'], ['x', 'P'], ['x', 'N'], ['P', 'C', '둘로 나누어 봐요'], ['N', 'C']],
    steps: [
      {
        k: '예상', h: '넓이의 절반에만 끼우면<br>용량은 얼마가 될까요?', p: '빈 축전기는 100 pF이고 종이(κ = 4)를 꽉 채우면 4배인 400 pF이에요. 종이를 절반까지만 밀어 넣으면 얼마일까요?',
        s: {w: 0, x: 50}, show: [], fix: 1, ui: {ask: 1}, ask: ['200 pF', '250 pF', '400 pF'],
        a: {h: '100과 400의 가운데인<br>250 pF이에요', show: [], ui: {ask: 2}, p: ['종이가 든 쪽만으로 200 pF이에요. 빈 쪽도 50 pF을 보태요.', '맞아요. 종이가 든 쪽이 200 pF, 빈 쪽이 50 pF이라 더하면 250 pF이에요.', '빈 쪽도 절반이나 남아 있어서 꽉 채운 만큼 늘지는 않아요.']},
        go: '나누어 볼까요?',
      },
      {
        k: '옆으로', h: '옆으로 갈라 보면<br>나란히 이은 둘이에요', p: '넓이가 절반이니 빈 쪽은 100의 절반인 50 pF이에요. 종이 쪽은 50의 4배인 200 pF이고요. 두 쪽의 전압이 같아 병렬이니 더하면 250 pF이에요.',
        s: {w: 0, x: 50}, show: ['P', 'N', 'C'], fix: 1, ui: {cut: 1},
      },
      {
        k: '겹쳐서', h: '틈의 절반만 채우면<br>한 줄로 이은 둘이에요', p: '경계에 얇은 금속판을 끼웠다고 해도 달라지지 않아요. 그러면 틈이 절반씩인 800 pF과 200 pF을 직렬로 이은 셈이라 160 pF이에요. 옆으로 끼울 때보다 덜 늘어요.',
        s: {w: 1, x: 50}, b: {w: 0, x: 50}, act: 'w', show: ['P', 'N', 'C'], fix: 1, ui: {cut: 1},
      },
      {
        k: '끌림', h: '종이는 저절로<br>끌려 들어가요', p: '가장자리의 휜 전기장이 종이 겉의 전하를 안쪽으로 당겨요. 전원을 떼었다면 종이가 들어갈수록 에너지가 720 nJ에서 180 nJ까지 줄어요. 공이 낮은 곳으로 구르는 것과 같아요.',
        s: {w: 0, x: 50}, b: {w: 0, x: 50}, show: ['P', 'N', 'C'], lit: [], fix: 1, ui: {drag: 1},
      },
      {
        k: '연료 재기', h: '얼마나 잠겼는지를<br>용량으로 알아내요', p: '비행기 연료통에는 겹쳐 세운 두 금속 통이 들어 있어요. 연료(κ ≈ 2)가 차오르면 유전체를 옆으로 더 끼운 셈이라 용량이 커져요. 그 값으로 남은 연료를 알아내요.',
        s: {w: 0, x: 50}, b: {w: 0, x: 50}, show: ['P', 'N', 'C'], lit: [], fix: 1, ui: {tank: 1},
      },
      {
        k: '돌돌 말기', h: '넓은 판을 얇게 겹쳐<br>돌돌 말아 넣어요', p: '판은 넓을수록, 틈은 얇을수록 용량이 커요. 그래서 알루미늄 띠 사이에 얇은 종이나 플라스틱을 끼워 말아요. 유전체는 용량을 키우고 두 판이 닿지 않게 막아 줘요.',
        s: {w: 0, x: 50}, b: {w: 0, x: 50}, show: ['P', 'N', 'C'], lit: [], fix: 1, ui: {roll: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.x)}%를 ${s.w ? '겹쳐서' : '옆으로'} 채우면<br>${num(Hc(s))} pF이에요`, p: ({s}) => (s.w ? '종이의 윗면을 위아래로 끌어 보세요. 빈 틈이 조금만 남아도 용량이 크게 줄어요. <b>1/C = 1/C₁ + 1/C₂</b>' : '종이의 왼쪽 끝을 끌어 보세요. 들어간 만큼 고르게 늘어요. <b>C = C₁ + C₂</b>'),
        s: {w: 0, x: 70}, b: {w: 0, x: 50}, ui: {k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '두께 0.1 mm인 종이는<br>몇 V까지 견딜까요?', p: '틈이 얇을수록 전기장이 세져요. 종이는 1 mm에 16,000 V쯤까지 견디고 그보다 세면 뚫려서 전기가 통해요.',
            s: {w: 0, x: 50}, b: {w: 0, x: 50}, show: [], lit: [], keep: 1, fix: 1, ui: {burn: 1}, after: {burn: 2}, then: m => { m.t = 0; }, ask: ['160 V', '1600 V', '160,000 V'], ok: 1,
            yes: '맞았어요. 1600 V예요', yp: '16,000 × 0.1 = 1600 V예요. 틈을 얇게 하면 용량은 커지지만 견디는 전압은 낮아져요. 그래서 축전기에는 400 V처럼 쓸 수 있는 전압이 적혀 있어요.',
            why: ['0.1 mm는 1 mm의 10분의 1이에요. 100분의 1로 계산한 것 같아요.', '', '얇을수록 더 약해요. 두께가 10분의 1이면 견디는 전압도 줄어들어요.'],
          },
          {
            h: '종이를 바닥에서 띄워<br>가운데에 두면 어떨까요?', p: '틈의 절반을 채운 종이예요. 바닥에 있을 때는 160 pF이었어요.',
            s: {w: 1, x: 50}, b: {w: 1, x: 50}, show: [], lit: [], keep: 1, fix: 1, ui: {mid: 1}, after: {mid: 2}, ask: ['더 커진다', '더 작아진다', '그대로다'], ok: 2,
            yes: '맞았어요. 160 pF 그대로예요', yp: '빈 틈이 위아래로 나뉠 뿐 더하면 여전히 절반이에요. 한 줄로 이을 때는 틈이 더해지니 순서나 자리는 상관없어요.',
            why: ['종이의 양도 빈 틈의 양도 달라지지 않았어요.', '빈 곳이 둘로 늘어난 것 같지만 두께를 더해 보세요.', ''],
          },
          {
            h: '용량이 220 pF이 되도록<br>종이를 밀어 넣으세요', p: '비었을 때 100 pF, 꽉 채우면 400 pF이에요. 종이의 왼쪽 끝을 끌거나 막대로 정하세요.',
            s: {w: 0, x: 10}, b: {w: 0, x: 10}, show: [], fix: ['w'], ui: {k: 1, hide: 1}, btn: '재어 보기', after: {hide: 0, k: 0}, ok: m => m.s.x === 40,
            yes: '맞았어요. 40%예요', yp: '빈 쪽이 60 pF, 종이 쪽이 40 × 4 = 160 pF이라 더하면 220 pF이에요. 10%마다 30 pF씩 늘어나는 셈이에요.',
            no: ({s}) => `지금은 ${num(100 - s.x)} + ${num(4 * s.x)} = ${num(Hc(s))} pF이에요. ${Hc(s) < 220 ? '더 밀어 넣어야' : '조금 빼내야'} 해요.`,
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geoH(m); return m.s.w ? [{id: 'x', x: G.x0 + G.W * .8, y: G.yb - G.G * m.s.x / 100, r: 36}] : [{id: 'x', x: G.x0 + G.W * (1 - m.s.x / 100), y: G.yt + G.G / 2, r: 36}]; },
    pull(m, id, x, y) { const G = geoH(m), v = m.s.w ? (G.yb - y) / G.G : 1 - (x - G.x0) / G.W; m.set({x: clamp(round(v * 10) * 10, 10, 90)}, 'x'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m;
      if (ui.tank) return tank(g, m);
      if (ui.roll) return rolled(g, m);
      if (ui.drag) return drag(g, m);
      if (ui.burn) {
        const on = ui.burn === 2, x0 = A.x0 + (small ? 10 : 34), x1 = w - (small ? 10 : 50), W = x1 - x0, th = small ? 34 : 74, G = small ? 58 : 130, cy = A.y0 + (h - A.y0) * .5, yt = cy - G / 2; room(g, w, h, m); metal(g, x0, yt - th, W, th); metal(g, x0, yt + G, W, th); slab(g, m, x0, yt, W, G, 1);
        const sx = x1 - (small ? 62 : 130); pen.span(g, sx, yt, sx, yt + G, MAT, small ? 2.4 : 4, small ? 4 : 7); pen.chip(g, '0.1 mm', sx - (small ? 8 : 16), cy, small ? 14 : 20, {al: 'right', c: MAT}); pen.text(g, small ? '크게 그렸어요' : '두께를 크게 늘려 그렸어요', x0 + 8, yt + G + th / 2, small ? 13 : 16, {al: 'left', halo: 0, c: '#33424f'});
        pen.chip(g, on ? '1600 V를 넘으면 뚫려요' : '? V', x0 + W * .3, yt - th / 2, small ? 14 : 19, {c: VOL});
        if (on && (still || m.t % 1.8 < .9)) { const X = x0 + W * .3, pts = [0, .16, .3, .46, .6, .78, 1].map((q, i) => [X + (i % 2 ? 1 : -1) * (i && i < 6 ? (small ? 6 : 14) : 0), yt + G * q]); pen.line(g, pts, 'rgba(255,190,60,.6)', small ? 8 : 18); pen.line(g, pts, '#fff7da', small ? 3 : 6); for (const y of [yt, yt + G]) pen.dot(g, X, y, small ? 6 : 13, 'rgba(255,214,120,.85)'); } return;
      }
      if (ui.mid) {
        const on = ui.mid === 2, x0 = A.x0 + (small ? 10 : 30), x1 = w - (small ? 10 : 40), gp = small ? 18 : 50, W = (x1 - x0 - gp) / 2, G = small ? 110 : 200, yt = A.y0 + (small ? 30 : 76); room(g, w, h, m, h - (small ? 14 : 42)); [0, 1].forEach(i => { const x = x0 + i * (W + gp); const y = i ? yt + G / 4 : yt + G / 2; slab(g, m, x, y, W, G / 2, 1); clip(g, x, y, W, G / 2, () => atoms(g, x, y, W, G / 2, small ? 6 : 14, .8, small ? 6 : 8, 2)); duo(g, m, x, W, yt, G, 5); for (const [a, b] of i ? [[yt, y], [y + G / 2, yt + G]] : [[yt, y]]) { const X = x + W * .5; pen.span(g, X, a + 2, X, b - 2, AIR, small ? 2 : 3.4, small ? 4 : 7); pen.text(g, i ? '¼' : '½', X + (small ? 9 : 18), (a + b) / 2, small ? 14 : 20, {al: 'left', w: 600, c: AIR}); } pen.chip(g, i ? (on ? '160 pF' : '? pF') : '160 pF', x + W / 2, yt + G + (small ? 28 : 54), small ? 15 : 21, {c: CAP}); }); return;
      }
      const G = geoH(m); room(g, w, h, m, G.by); for (const q of [.15, .85]) pen.box(g, G.x0 + G.W * q - (small ? 3 : 7), G.yb + G.th, small ? 6 : 14, G.by - G.yb - G.th, 2, '#e8edf1');
      const px = small ? 14 : 20, chip = (t, x, y, c) => pen.chip(g, t, x, y, px, {c, W: w});
      if (ui.ask) { const o = sideway(g, m, G, 50, 0); chip(ui.ask === 2 ? '250 pF' : '? pF', G.x0 + G.W / 2, G.yt - G.th - (small ? 14 : 28), CAP); if (ui.ask === 2) { chip('50 pF', G.x0 + o.wa / 2, o.cy, AIR); chip('200 pF', o.xp + o.wp / 2, o.cy, MAT); } return; }
      if (ui.cut) {
        const u = still ? 1 : loop(m.t, [[1.2, 0, 0], [1.4, 0, 1], [4.4, 1, 1], [.8, 1, 0]]), [a, b] = M.parts(s.w, s.x);
        if (!s.w) { const o = sideway(g, m, G, s.x, u); if (u > .8) { chip(`${num(b)} pF`, G.x0 + o.wa / 2, o.cy, AIR); chip(`${num(a)} pF`, o.xp + o.wp / 2, o.cy, MAT); if (!small) pen.text(g, '전압이 같아요', G.x0 + G.W / 2, G.yt - G.th - 26, 17, {c: VOL, w: 600}); } }
        else { const o = stacked(g, m, G, s.x, max(u, .001)); if (u > .8) { chip(`${num(b)} pF`, G.x0 + G.W * .5, G.yt + o.ha / 2, AIR); chip(`${num(a)} pF`, G.x0 + G.W * .5, o.yp + o.hp / 2, MAT); if (!small) pen.text(g, '모인 전하가 같아요', G.x0 + G.W / 2, G.yt - G.th - 26, 17, {c: CHG, w: 600}); } } return;
      }
      /* 바꿔 보기 */
      const [a, b] = M.parts(s.w, s.x), y = G.yt - G.th - (small ? 14 : 28); chip(ui.hide ? '? pF' : `${num(Hc(s))} pF`, G.x0 + G.W / 2, y, CAP);
      if (!s.w) { const o = sideway(g, m, G, s.x, 0); if (!ui.hide) { const yl = G.yt + G.G * .8; if (o.wa > (small ? 54 : 80)) chip(`${num(b)} pF`, G.x0 + o.wa / 2, yl, AIR); if (o.wp > (small ? 60 : 90)) chip(`${num(a)} pF`, o.xp + o.wp / 2, yl, MAT); } }
      else { const o = stacked(g, m, G, s.x, 0); if (o.ha > (small ? 24 : 38)) chip(`${num(b)} pF`, G.x0 + G.W * .3, G.yt + o.ha / 2, AIR); if (o.hp > (small ? 24 : 38)) chip(`${num(a)} pF`, G.x0 + G.W * .3, o.yp + o.hp / 2, MAT); }
      for (const q of halfPart.knobs(m)) pen.knob(g, q.x, q.y, MAT, s.w ? 'y' : 'x', m.hot === 'x' || m.hold === 'x', small ? 10 : 13);
    },
  };
  Flow.add('G2-06', {parts: [slabPart, halfPart]});
})();
