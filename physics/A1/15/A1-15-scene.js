/* A1-15 관성력: 급출발하는 버스, 엘리베이터 속 체중계, 회전하는 우주 정거장. 계산은 A1-15-model.js (g = 10 m/s²)
   같은 일을 두 사람이 본다. 밖에서는 실제 힘만으로 가속을 설명하고, 안에서는 가속도 반대쪽으로 관성력 ma 를 더해 평형으로 본다 */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, still} = Flow, M = window.A1_15;
  const {min, max, abs, round, floor, sqrt, PI, cos, sin, sign, atan2, hypot, exp} = Math, RAD = PI / 180, GR = M.G;
  const ACC = C.orange, ACCT = C.orangeT, FI = C.plum, WT = '#46596a', PUSH = C.blue, GREY = '#76838f', MASS = '#7b5a2e';
  const one = k => abs(k - 1) < .005, be = t => t + (/반$/.test(t) ? '이에요' : '예요');
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w = 2, dash, a = 0, b = 6.3) => {
    g.beginPath(); g.arc(x, y, r, a, b); g.strokeStyle = c; g.lineWidth = w; g.lineCap = dash ? 'butt' : 'round'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]);
  };
  const clip = (g, x, y, w, h, r, f) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); f(); g.restore(); };

  /* ── 서 있는 사람. 발이 (x, y), 키 1.65 m, lean 은 발을 중심으로 기운 각 ── */
  const RIDER = {skin: '#eec39c', hair: '#4a3527', top: '#e8b23a', low: '#41608a', shoe: '#2b343c'};
  const LOOKER = {skin: '#eac09a', hair: '#2f2822', top: '#6b9e62', low: '#4b5560', shoe: '#2b343c'};
  const human = (g, x, y, k, c, o = {}) => {
    const L = (p, q, w) => pen.line(g, p, q, w);
    g.save();
    g.translate(x, y);
    g.rotate(o.lean || 0);
    g.scale(k, k);
    for (const s of [-1, 1]) { L([[s * .085, -.8], [s * .095, -.08]], c.low, .15); L([[s * .1, -.035], [s * .15, -.03]], c.shoe, .075); }
    const arm = s => { L([[s * .235, -1.05], [s * .235, -.8]], c.skin, .07); L([[s * .19, -1.25], [s * .235, -1.03]], c.top, .105); L([[s * .19, -1.25], [s * .235, -1.03]], 'rgba(60,40,10,.14)', .105); };
    arm(-1);
    if (!o.up) arm(1);
    L([[0, -1.3], [0, -1.4]], c.skin, .1);
    pen.area(g, [[-.13, -1.31], [.13, -1.31], [.19, -1.22], [.155, -.8], [-.155, -.8], [-.19, -1.22]], c.top);
    L([[-.13, -1.27], [.13, -1.27]], c.top, .08);
    L([[-.115, -.81], [.115, -.81]], c.low, .075);
    if (o.up) { L([[.16, -1.25], [.29, -1.4], o.up], c.top, .1); pen.dot(g, ...o.up, .055, c.skin); }
    pen.dot(g, 0, -1.5, .13, c.skin);
    g.beginPath();
    g.arc(0, -1.52, .14, PI * .95, PI * 2.05);
    g.fillStyle = c.hair;
    g.fill();
    /* 가까이서 볼 때만 얼굴 */
    if (k > 60) { for (const s of [-1, 1]) pen.dot(g, s * .045, -1.485, .013, '#4a3a30'); g.beginPath(); g.arc(0, -1.46, .035, .4, PI - .4); g.strokeStyle = '#a8694a'; g.lineWidth = .012; g.stroke(); }
    g.restore();
  };

  /* ══ 1. 급출발하는 버스 ══ */
  const SLOW = .4, FAR = 3.6, L0 = .8, DROPH = 1.8, V0 = 4;
  const fi1 = s => s.m * s.a, w1 = s => s.m * GR, th1 = s => M.tiltDeg(s.a);
  const span1 = a => (abs(a) < .3 ? 1.8 : min(1.9, sqrt(2 * FAR / abs(a))));
  const run = (a, t) => { const T = span1(a); return a >= .3 ? [.5 * a * t * t, a * t] : a <= -.3 ? [-a * T * t + .5 * a * t * t, -a * T + a * t] : [2 * t, 2]; };
  /* 손잡이는 흔들리다가 제자리를 잡는다 */
  const settle = (a, t) => atan2(a, GR) * (t <= 0 ? (a < -.3 || a > .3 ? 0 : 1) : 1 - exp(-4.5 * t) * cos(9 * t));
  const street = (g, x, y, w, h, off, k, yr) => {
    pen.fade(g, x, y, w, h, '#d3e8f8', '#f6fafc');
    const P = 26, n = [['#f4d9b0', 3.4, 2.9], ['#e6cfe0', 2.6, 3.6], ['#cfe0ee', 3.8, 2.4], ['#f1c9b4', 2.8, 3.2], ['#dfe6c9', 3.2, 2.7]];
    let u = 0;
    for (let q = floor((off - 5) / P) * P; q < off + w / k + P; q += P) {
      u = q;
      n.forEach(([c, a, b], i) => {
        const X = x + (u - off) * k;
        u += a + 1.7;
        if (X > x + w || X + a * k < x) return;
        pen.box(g, X, yr - b * k, a * k, b * k, [k * .08, k * .08, 0, 0], c);
        for (let r = 0; r < 2; r++) for (let j = 0; j < 3; j++) pen.box(g, X + a * k * (.14 + j * .28), yr - b * k + k * (.35 + r * .85), a * k * .16, k * .45, 1.5, 'rgba(255,255,255,.8)');
        const tx = X + (a + .85) * k;
        pen.line(g, [[tx, yr], [tx, yr - k * .9]], '#b08a62', k * .1);
        pen.dot(g, tx, yr - k * 1.35, k * .55, i % 2 ? '#a9cf86' : '#b9d998');
      });
    }
    g.fillStyle = '#dcd8cf';
    g.fillRect(x, yr - k * .12, w, k * .14);
    g.fillStyle = '#8f98a0';
    g.fillRect(x, yr, w, y + h - yr);
    g.fillStyle = 'rgba(255,255,255,.75)';
    for (let q = floor(off / 1.6) * 1.6; q < off + w / k; q += 1.6) g.fillRect(x + (q - off) * k, yr + (y + h - yr) * .45, k * .8, max(1.5, k * .04));
  };
  /* 넓은 화면에서는 글이 놓이는 쪽의 거리를 옅게 지운다 */
  const veil = (g, m) => {
    const x = m.A.x0;
    if (x < 60) return;
    const s = g.createLinearGradient(x - 70, 0, x + 6, 0);
    s.addColorStop(0, '#eef5fa');
    s.addColorStop(1, 'rgba(238,245,250,0)');
    g.fillStyle = s;
    g.fillRect(0, 0, x + 6, m.h);
  };
  /* 장바구니를 건 손잡이. 원점은 매단 곳, 1 = 1 m */
  const strap = (g, x, y, k, th, mass, pale) => {
    g.save();
    g.translate(x, y);
    g.rotate(th);
    g.scale(k, k);
    pen.line(g, [[0, 0], [0, .27]], pale ? '#aeb8c0' : '#5b6b78', .035);
    ring(g, 0, .355, .078, pale ? '#c3ccd3' : '#f4f6f7', .036);
    ring(g, 0, .355, .078, pale ? '#aeb8c0' : '#7d8c98', .012);
    if (mass) {
      const z = Math.cbrt(mass / 2), a = .2 * z, t = L0 - .16 * z, b = L0 + .2 * z;
      g.beginPath();
      g.moveTo(-a * .5, t);
      g.quadraticCurveTo(-a * .3, .43, 0, .425);
      g.quadraticCurveTo(a * .3, .43, a * .5, t);
      g.strokeStyle = '#b5813f';
      g.lineWidth = .022;
      g.stroke();
      pen.line(g, [[a * .45, t + .06], [a * .75, t - .16 * z]], '#e9f0dd', .045 * z);
      pen.line(g, [[a * .7, t - .12 * z], [a * .95, t - .3 * z]], '#6d9a3f', .05 * z);
      pen.line(g, [[-a * .42, t + .05], [-a * .5, t - .13 * z]], '#d59a4e', .075 * z);
      pen.area(g, [[-a, t], [a, t], [a * 1.12, b], [-a * 1.12, b]], '#f1cf8b');
      pen.area(g, [[a * .45, t], [a, t], [a * 1.12, b], [a * .5, b]], 'rgba(170,110,30,.16)');
      pen.dot(g, 0, (t + b) / 2 + .02, .055 * z, '#d9604c');
    }
    g.restore();
  };
  const suitcase = (g, x, y, k) => {
    pen.line(g, [[x - k * .1, y - k * .6], [x - k * .1, y - k * .86], [x + k * .1, y - k * .86], [x + k * .1, y - k * .6]], '#5f6b75', max(1.4, k * .03));
    pen.box(g, x - k * .24, y - k * .68, k * .48, k * .6, k * .07, '#c2453a');
    for (const q of [-.1, .03, .16]) pen.line(g, [[x + k * (q - .03), y - k * .62], [x + k * (q - .03), y - k * .14]], 'rgba(90,20,12,.35)', max(1, k * .02));
    for (const q of [-.15, .15]) pen.dot(g, x + q * k, y - k * .05, k * .055, '#2b343c');
  };
  /* 속이 보이는 버스. (x, y) 는 뒤쪽 아래, 앞이 오른쪽. o: th 손잡이 각, box 캐리어 자리, roll 바퀴가 구른 거리 */
  const BUS = 9, FLOOR = .52, RAIL = 2.36;
  const bus = (g, x, y, k, o) => {
    const X = u => x + u * k, Y = v => y - v * k, R = (u, v, a, b, r, c) => pen.box(g, X(u), Y(v + b), a * k, b * k, r * k, c);
    oval(g, X(4.5), y + k * .06, k * 4.6, k * .1, 'rgba(40,50,60,.28)');
    /* 안쪽 벽과 창 */
    R(.1, FLOOR, 8.7, .86, 0, '#f5ead4');
    R(.1, 2.3, 8.7, .32, 0, '#f5ead4');
    R(.1, 1.36, 8.7, .96, 0, 'rgba(225,240,250,.42)');
    for (const u of [2.2, 4.3, 6.4]) R(u, 1.3, .12, 1.1, 0, '#f0e2c6');
    pen.line(g, [[X(.2), Y(RAIL)], [X(7.6), Y(RAIL)]], '#93a1ac', max(1.6, k * .045));
    /* 뒷자리와 운전석 */
    R(.2, FLOOR, .62, .42, .06, '#7f9bb8');
    R(.18, FLOOR + .3, .2, .72, .08, '#6d8aa8');
    R(7.62, FLOOR, .5, .4, .06, '#7f9bb8');
    R(7.56, FLOOR + .3, .16, .8, .08, '#6d8aa8');
    g.save();
    g.beginPath();
    g.rect(X(0), Y(3), 9.1 * k, (3 - FLOOR - .1) * k);
    g.clip();
    human(g, X(7.94), Y(FLOOR - .28), k, {...LOOKER, top: '#4a6d92'});
    g.restore();
    pen.line(g, [[X(8.3), Y(FLOOR)], [X(8.42), Y(1.36)]], '#5f6b75', k * .05);
    pen.line(g, [[X(8.28), Y(1.28)], [X(8.52), Y(1.5)]], '#3a4650', k * .06);
    for (const u of [1.6, 3, 4.4, 5.8]) if (!(o.rider && u === 5.8)) strap(g, X(u), Y(RAIL), k, o.th, u === 3 && o.bag, 0);
    if (o.rider) {
      const p = [5.8 + -.36 * sin(o.th), RAIL - .36 * cos(o.th)];
      strap(g, X(5.8), Y(RAIL), k, o.th, 0, 0);
      const l = clamp(-o.th * .42, -.36, .36), fx = 5.52, dx = p[0] - fx, dy = -(p[1] - FLOOR);
      human(g, X(fx), Y(FLOOR), k, RIDER, {lean: l, up: [dx * cos(l) + dy * sin(l), -dx * sin(l) + dy * cos(l)]});
    }
    if (o.box != null) suitcase(g, X(o.box), Y(FLOOR), k);
    if (o.mid) o.mid(X, Y);
    /* 겉 */
    R(-.05, 2.6, 8.98, .24, .12, '#f0b545');
    R(-.05, .26, 9.1, .28, .08, '#f0b545');
    R(-.05, .26, 9.1, .09, .04, '#cf9328');
    R(-.05, .3, .17, 2.4, .05, '#f0b545');
    pen.area(g, [[X(8.72), Y(.5)], [X(9.05), Y(.5)], [X(9.02), Y(1.2)], [X(8.9), Y(2.72)], [X(8.68), Y(2.72)], [X(8.82), Y(1.25)]], '#f0b545');
    R(8.93, .62, .12, .16, .05, '#fff3c4');
    for (const u of [1.75, 7.05]) {
      pen.dot(g, X(u), Y(.4), k * .47, '#e2a838');
      pen.dot(g, X(u), Y(.38), k * .39, '#39434c');
      pen.dot(g, X(u), Y(.38), k * .2, '#c9d1d7');
      for (let i = 0; i < 5; i++) { const a = (o.roll || 0) / .39 + i * PI * .4; pen.dot(g, X(u) + cos(a) * k * .12, Y(.38) + sin(a) * k * .12, k * .028, '#6b7780'); }
    }
  };
  const geo1 = m => {
    const {w, h, A, small, ui} = m, W = w - A.x0, H = h - A.y0, n = ui.view === 'both' ? 2 : 1, hh = H / n, wide = ui.view === 'in' ? 9.9 : 14.6;
    const k = min(W / wide, (hh - (small ? 16 : 34)) / (small ? 3.3 : 3.5));
    return {W, H, hh, k, n, yr: i => A.y0 + hh * (i + 1) - (n === 1 ? max((hh - 3.4 * k) * .42, small ? 7 : 18) : small ? 7 : 18), x0: A.x0 + k * .5, xi: A.x0 + (W - 9 * k) / 2, fx: 4.9};
  };
  const NAMES = ['길에서 본 모습', '버스에서 본 모습'];
  /* 손잡이를 크게 본 그림 */
  const zoom = (g, m) => {
    const {w, h, A, small, ui, s, b, mem} = m, fs = m.fs, W = w - A.x0, both = ui.zoom === 2, pad = small ? 6 : 16, n = both ? 2 : 1, cw = both ? (W - pad * (small ? 3 : 2.6)) / 2 : min(W - pad * 2, small ? 330 : 600), y0 = A.y0 + (small ? 0 : 12), ch = h - y0 - (small ? 6 : 20);
    street(g, 0, 0, w, h, mem.off, small ? 40 : 90, h - (small ? 12 : 34));
    veil(g, m);
    const k = min((ch - (small ? 26 : 50)) / 1.42, cw / 1.5), f = min(ch * .3, k * .5) / 30, th = settle(ui.wait ? 0 : s.a, ui.wait ? 1 : mem.on);
    for (let i = 0; i < n; i++) {
      const x = both ? A.x0 + (small ? pad : 0) + i * (cw + pad) : A.x0 + (W - cw) / 2, cx = x + cw * .5, py = y0 + (small ? 32 : 58);
      g.save();
      g.shadowColor = 'rgba(40,50,70,.2)';
      g.shadowBlur = 12;
      pen.box(g, x, y0, cw, ch, small ? 8 : 14, '#f7ecd7');
      g.restore();
      clip(g, x, y0, cw, ch, small ? 8 : 14, () => {
        const wy = y0 + ch * .36, wh = ch * .5;
        clip(g, x + cw * .06, wy, cw * .88, wh, small ? 6 : 12, () => { street(g, x, wy, cw, wh, mem.off * .6 + i * 3, small ? 34 : 70, wy + wh * .92); g.fillStyle = 'rgba(247,250,252,.5)'; g.fillRect(x, wy, cw, wh); });
        g.fillStyle = '#e9d8b8';
        g.fillRect(x, y0, cw, small ? 25 : 42);
        pen.line(g, [[x, py - k * .02], [x + cw, py - k * .02]], '#93a1ac', small ? 5 : 9);
        pen.line(g, [[cx, py], [cx, py + k * 1.12]], 'rgba(60,75,90,.45)', 1.8, [5, 5]);
        if (ui.goal) { const a = Math.atan(ui.goal); pen.line(g, [[cx, py], [cx - sin(a) * k * 1.05, py + cos(a) * k * 1.05]], C.green, small ? 2.5 : 3.5, [8, 6]); pen.chip(g, `tan θ = ${ui.goal}`, cx - sin(a) * k * 1.05, py + cos(a) * k * 1.05 + (small ? 12 : 18), fs, {c: C.green, W: w}); }
        /* 가벼운 빈 손잡이도 나란히 */
        if (ui.empty) for (const q of [-1, 1]) strap(g, cx + q * cw * .3, py, k * .92, th, 0, 1);
        strap(g, cx, py, k, th, s.m);
      });
      const p = [cx - sin(th) * L0 * k, py + cos(th) * L0 * k], W1 = w1(s) * f, F1 = fi1(s) * f, aw = small ? 4 : 6.5, T = hypot(W1, F1), on = !ui.wait && mem.on > .6;
      pen.box(g, x + 1, y0 + 1, cw - 2, small ? 24 : 40, [small ? 8 : 14, small ? 8 : 14, 0, 0], both ? (i ? '#f3e3f1' : '#e3ecf9') : '#efe0c2');
      pen.text(g, both ? (small ? ['길에서 보면', '버스에서 보면'][i] : ['길에서 본 사람', '버스에 탄 사람'][i]) : '버스 안의 손잡이', cx, y0 + (small ? 13 : 21), fs, {w: 600, halo: 0});
      if (!ui.wait && abs(th) > .03) {
        const r = k * .25;
        ring(g, cx, py, r, PUSH, 2, null, min(PI / 2, PI / 2 + th), max(PI / 2, PI / 2 + th));
        if (on) pen.text(g, `${num(abs(th1(s)))}°`, cx + sign(th) * (small ? 6 : 9), py + r * .85, fs, {al: th > 0 ? 'left' : 'right', c: PUSH, w: 600});
      }
      if (ui.force && !ui.wait) {
        const u = [sin(th), -cos(th)], v = sign(s.a) || 1;
        pen.arrow(g, ...p, p[0], p[1] + W1, WT, aw);
        pen.arrow(g, ...p, p[0] + u[0] * T, p[1] + u[1] * T, PUSH, aw);
        pen.chip(g, `${num(w1(s))} N`, p[0] + v * (small ? 8 : 12), p[1] + W1 - (small ? 8 : 12), fs, {al: v > 0 ? 'left' : 'right', c: WT, W: w});
        if (abs(F1) > 2) {
          const q = i || !both ? -1 : 1, c = q < 0 ? FI : ACC, e = p[0] + q * F1;
          if (q > 0) pen.line(g, [[p[0] + u[0] * T, p[1] + u[1] * T], [e, p[1]], [p[0], p[1] + W1]], 'rgba(60,75,90,.4)', 1.6, [4, 4]);
          pen.arrow(g, ...p, e, p[1], c, aw);
          const ex = clamp(e, x + (small ? 24 : 40), x + cw - (small ? 24 : 40));
          pen.chip(g, `${num(abs(fi1(s)))} N`, ex, p[1] - (small ? 15 : 23), fs, {c: q < 0 ? FI : ACCT, W: w});
        }
        if (both) pen.chip(g, i ? (small ? '세 힘의 합은 0' : '세 힘의 합은 0, 가만히 있어요') : small ? `합쳐서 ${s.a < 0 ? '뒤로' : '앞으로'} ${num(abs(fi1(s)))} N` : `합쳐서 ${s.a < 0 ? '뒤로' : '앞으로'} ${num(abs(fi1(s)))} N, 같이 가속해요`, cx, y0 + ch - (small ? 13 : 24), small ? 13 : fs, {c: i ? FI : ACCT, W: w});
      }
    }
    return {k, cx: A.x0 + W / 2, py: y0 + (small ? 32 : 58)};
  };
  const ride = {
    k: '버스', nick: '급출발하는 버스',
    s: {a: 5, m: 2, mark: .4}, b: {a: 5, m: 2}, act: 'a', cols: '1.1fr 1.05fr 1.2fr',
    n: {
      a: {i: 1, at: [0, 0], n: '버스의 가속도', un: s => (s.a < -.2 ? 'm/s² (감속)' : 'm/s²'), d: 1, min: -10, max: 10, step: .5, x0: -10, c: ACC, t: ACCT},
      m: {i: 1, at: [0, 1], n: '장바구니의 질량', u: 'kg', d: 1, min: 1, max: 3, step: .5, c: MASS},
      F: {at: [1, 0], n: '관성력', c: FI, f: fi1, fmt: x => num(abs(x), abs(x) % 1 > .01 ? 1 : 0), un: s => (abs(s.a) < .1 ? 'N' : s.a > 0 ? 'N 뒤로' : 'N 앞으로'), e: s => `${tint(MASS, trim(s.m) + ' kg')} × ${tint(ACCT, trim(abs(s.a)) + ' m/s²')}`, tag: (s, b) => (s.a === b.a && s.m === b.m ? '' : fi1(s) / fi1(b) > 0 ? times(fi1(s) / fi1(b)) : '')},
      W: {at: [1, 1], n: '무게', u: 'N', c: WT, f: w1, e: s => `${tint(MASS, trim(s.m) + ' kg')} × 10 m/s²`},
      T: {at: [2, .5], n: '기우는 각', u: '°', d: 1, c: PUSH, f: th1, fmt: x => num(abs(x), 1), un: s => (abs(s.a) < .1 ? '°' : s.a > 0 ? '° 뒤로' : '° 앞으로'), e: s => `tan θ = ${tint(FI, trim(abs(fi1(s))))} ÷ ${tint(WT, num(w1(s)))} = ${trim(abs(s.a) / GR, 2)}`, tag: (s, b) => (s.a === b.a && s.m !== b.m ? '그대로' : '')},
    },
    l: [['a', 'F', '반대쪽으로'], ['m', 'F'], ['m', 'W', '무거울수록'], ['F', 'T', '옆으로 당겨요'], ['W', 'T', '아래로 당겨요']],
    claim(m) {
      const {s, b} = m;
      if (abs(s.a) < .1) return '빠르기가 일정하면<br>손잡이는 똑바로 늘어져요';
      if (s.a < 0) return `브레이크를 밟으면<br>손잡이가 앞으로 ${num(abs(th1(s)))}° 기울어요`;
      if (s.a === b.a && s.m !== b.m) return `${s.m > b.m ? '무거운' : '가벼운'} 장바구니를 걸어도<br>기우는 각은 그대로예요`;
      return `${trim(s.a)} m/s²로 빨라지면<br>손잡이가 뒤로 ${num(th1(s))}° 기울어요`;
    },
    steps: [
      {
        k: '예상', h: '버스가 갑자기 출발하면<br>캐리어는 어떻게 될까요?', p: '길에 선 사람의 눈으로 보세요. 빨간 캐리어에는 아주 잘 구르는 바퀴가 달려 있고, 아무도 잡고 있지 않아요. 먼저 골라 보세요.',
        s: {a: 5, m: 2}, show: [], fix: 1, ui: {view: 'out', wait: 1}, ask: ['뒤로 밀려 간다', '그 자리에 있다', '버스를 따라간다'],
        a: {
          h: '캐리어는 그 자리에 있고<br>버스만 앞으로 나가요', p: ['버스 안에서 보면 그래요. 그런데 길에서 보면 캐리어는 점선 위에 그대로 있어요.', '맞아요. 점선을 보세요. 미는 것이 없으니 멈춰 있던 캐리어는 계속 멈춰 있어요.', '바퀴가 잘 굴러서 버스 바닥이 캐리어를 끌고 가지 못해요. 점선을 보세요.'],
          show: [], ui: {view: 'out', line: 1},
        },
        go: '버스 안에서 보기',
      },
      {
        k: '두 사람', h: '버스에 탄 사람에게는<br>뒤로 밀려나는 것처럼 보여요', p: '위와 아래는 똑같은 순간이에요. 길에 선 사람은 버스가 나아가는 것을 보고, 버스에 탄 사람은 자기는 가만히 있는데 캐리어가 뒤로 굴러가는 것을 봐요. 움직임은 실제보다 천천히 보여 줘요.',
        s: {a: 5, m: 2}, show: [], lit: ['a'], ui: {view: 'both', line: 1},
      },
      {
        k: '관성력', h: '버스 안에서 계산하려면<br>뒤로 미는 힘을 더해요', p: '아무도 밀지 않는데 뒤로 빨라지니까, 버스 안에서는 모든 물체에 가속도 반대쪽으로 ma를 더해요. 이것이 <b>관성력</b>이에요. 미는 물체가 없는 힘이라서 반작용도 없어요.',
        s: {a: 5, m: 2}, show: ['F'], lit: ['a', 'm', 'F'], ui: {view: 'both', line: 1, push: 1},
      },
      {
        k: '손잡이', h: '손잡이는 관성력과 무게를<br>합친 쪽으로 늘어져요', p: '길에서 보면 줄이 비스듬히 당겨서 장바구니를 앞으로 가속시켜요. 버스 안에서 보면 관성력까지 더한 세 힘의 합이 0이라 가만히 있어요. 두 계산은 같은 각을 줘요. <b>tan θ = a/g</b>',
        s: {a: 5, m: 2}, ui: {zoom: 2, force: 1},
      },
      {
        k: '질량', h: '무거운 장바구니를 걸어도<br>빈 손잡이와 나란해요', p: '관성력도 무게도 질량에 비례해서 함께 커져요. 그래서 버스 안의 모든 것이 똑같이 기울어요. 마치 중력이 비스듬해진 세상 같아요.',
        s: {a: 5, m: 3}, b: {a: 5, m: 2}, act: 'm', ui: {zoom: 1, force: 1, empty: 1},
      },
      {
        k: '공', h: '놓은 공은 안에서는 곧게,<br>밖에서는 포물선으로 떨어져요', p: '버스 안에서는 손잡이가 늘어진 방향으로 곧장 떨어져요. 비스듬한 중력 g − a만 있는 것처럼요. 길에서 보면 놓는 순간의 속력으로 앞으로 가면서 떨어져요.',
        s: {a: 5, m: 2}, lit: ['a', 'T'], ui: {view: 'both', drop: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => ride.claim(m), p: '막대를 움직이거나 장바구니를 끌어 보세요. 가속도를 0보다 작게 하면 브레이크를 밟은 거예요. 실제 버스는 1~2 m/s²쯤이라 훨씬 조금 기울어요.',
        s: {a: 5, m: 2}, ui: {zoom: 2, force: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '손잡이가 초록 점선까지 기울게<br>버스를 출발시켜 보세요', p: '점선은 tan θ = 0.75인 각이에요. 가속도를 정하고 출발해 보세요. (g = 10 m/s²)',
            s: {a: 2, m: 2}, b: {a: 2, m: 2}, show: [], fix: ['m'], ui: {zoom: 1, wait: 1, goal: .75}, btn: '출발하기', throw: m => { m.mem.on = 0; return 1.7; }, ok: m => abs(m.s.a - 7.5) < .1, after: {force: 1},
            yes: '맞았어요. 앞으로 7.5 m/s²예요', yp: 'tan θ = a/g = 0.75라서 a = 7.5 m/s²예요. 이때 줄이 당기는 힘은 m√(g² + a²)로 무게보다 커요.',
            no: m => (m.s.a < 0 ? '브레이크를 밟으면 앞으로 기울어요. 뒤로 기울려면 앞으로 빨라져야 해요.' : abs(m.s.a - 6) < .1 ? '조금 모자라요. 6은 tan 대신 sin을 쓴 값이에요. 옆으로 ma, 아래로 mg의 비를 구해 보세요.' : m.s.a < 7.5 ? '점선까지 못 갔어요. 옆으로 ma, 아래로 mg이니 그 비가 0.75여야 해요.' : '점선을 지나쳤어요. 옆으로 ma, 아래로 mg이니 그 비가 0.75여야 해요.'),
          },
          {
            h: '떨어질 자리에 바구니를 놓고<br>공을 놓아 보세요', p: '버스는 앞으로 7.5 m/s²로 빨라지고, 공은 바닥에서 1.8 m 높이에 있어요. (g = 10 m/s²)',
            s: {a: 7.5, m: 2, mark: .4}, b: {a: 7.5, m: 2}, show: [], fix: 1, ui: {view: 'in', drop: 1, wait: 1, mark: 1}, btn: '공 놓기', throw: () => .6 / .25 + .6, ok: m => abs(m.s.mark - 1.35) < .16,
            yes: '맞았어요. 뒤로 1.35 m예요', yp: '1.8 m를 떨어지는 데 0.6초 걸려요. 그동안 뒤로 ½ × 7.5 × 0.6² = 1.35 m를 가요.',
            no: m => (m.s.mark < 1.35 ? '바구니보다 더 뒤에 떨어졌어요.' : '바구니보다 앞에 떨어졌어요.') + ' 1.8 m를 떨어지는 시간을 먼저 구하고, 그동안 뒤로 얼마나 빨라지며 가는지 세어 보세요.',
          },
          {
            h: '앞으로 달리던 버스가 브레이크를<br>밟으면 손잡이는 어느 쪽으로 갈까요?', p: '버스는 아직 앞으로 가고 있고 점점 느려지는 중이에요.',
            s: {a: -5, m: 2}, b: {a: -5, m: 2}, show: [], fix: 1, ui: {view: 'in', wait: 1, hide: 1}, after: {wait: 0, hide: 0}, ask: ['앞으로 기운다', '뒤로 기운다', '똑바로 늘어진다'], ok: 0,
            yes: '맞았어요. 가속도의 반대쪽이에요', yp: '느려지는 버스의 가속도는 뒤쪽이에요. 그래서 관성력은 앞쪽이고, 손잡이도 몸도 캐리어도 앞으로 쏠려요.',
            why: ['', '출발할 때의 모습이에요. 느려질 때는 가속도의 방향이 반대예요.', '빠르기가 일정할 때의 모습이에요. 지금은 느려지고 있어요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {on: 0, off: 0, k: ''}; },
    tick(m, e) {
      const {mem, ui, s} = m;
      if (mem.on == null) return;
      const k = num(s.a, 2);
      if (ui.wait) { m.t = 0; mem.on = 0; return; }
      /* 값을 바꾸면 손잡이는 이미 기운 채로 따라간다 */
      if (k !== mem.k && ui.k) mem.on = max(mem.on, 9);
      mem.k = k;
      mem.on += still ? 9 : e * (ui.zoom ? 1 : 0);
      mem.off = (mem.off + e * (s.a < -.2 ? 1.2 : 2.4)) % 2600;
    },
    knobs(m) {
      const {ui, s, A, w, small, h} = m;
      if (ui.mark) { const G = geo1(m); return [{id: 'mark', x: G.xi + (G.fx - s.mark) * G.k, y: G.yr(0) - (FLOOR + .15) * G.k, w: small ? 32 : 46, h: small ? 34 : 54}]; }
      if (!ui.k) return [];
      const W = w - A.x0, pad = small ? 6 : 16, cw = (W - pad * (small ? 3 : 2.6)) / 2, y0 = A.y0 + (small ? 0 : 12), ch = h - y0 - (small ? 6 : 20), k = min((ch - (small ? 26 : 50)) / 1.42, cw / 1.5), th = atan2(s.a, GR);
      return [0, 1].map(i => ({id: 'bag' + i, x: A.x0 + (small ? pad : 0) + i * (cw + pad) + cw / 2 - sin(th) * L0 * k, y: y0 + (small ? 32 : 58) + cos(th) * L0 * k, r: small ? 40 : 60, px: A.x0 + (small ? pad : 0) + i * (cw + pad) + cw / 2, py: y0 + (small ? 32 : 58)}));
    },
    pull(m, id, x, y) {
      if (id === 'mark') { const G = geo1(m); m.set({mark: clamp(round((G.fx - (x - G.xi) / G.k) * 20) / 20, 0, 2.5)}); return; }
      const q = ride.knobs(m).find(z => z.id === id);
      m.set({a: clamp(round((q.px - x) / max(12, y - q.py) * GR * 2) / 2, -10, 10)}, 'a');
    },
    draw(g, w, h, m) {
      const {s, ui, small, A} = m, fs = m.fs;
      if (ui.zoom) { zoom(g, m); return; }
      const G = geo1(m), {k, hh, W} = G, T = span1(s.a), D = M.dropInCar(DROPH, s.a), rate = ui.drop ? .25 : SLOW, len = ui.drop ? D.t : T;
      const cyc = ui.mark ? 99 : len + (ui.drop ? .55 : .9), u = m.t * rate % cyc - (ui.mark || !m.t ? 0 : ui.drop ? .12 : .3), t = still && !ui.wait ? len * .85 : ui.wait ? 0 : clamp(u, 0, len), go = !ui.wait && u > 0;
      const [bx, bv] = ui.drop ? [V0 * t + .5 * s.a * t * t, V0 + s.a * t] : run(s.a, t), back = -.5 * s.a * t * t, c0 = ui.drop ? null : s.a > .3 ? 5 : s.a < -.3 ? 1.5 : 3.2;
      const th = ui.drop ? atan2(s.a, GR) : go || still ? settle(s.a, t * 1.6) : 0, lay = ui.view === 'both' ? [0, 1] : ui.view === 'out' ? [0] : [1];
      lay.forEach((v, i) => {
        const y = A.y0 + hh * i, yr = G.yr(i), top = i ? y : 0, H = i || lay.length < 2 ? h - top : y + hh, inside = v === 1, x = inside ? G.xi : G.x0 + bx * k, X = q => x + q * k, Y = q => yr - q * k;
        clip(g, 0, top, w, H, 0, () => {
          street(g, 0, top, w, H, inside ? bx + 6 : 6, k, yr);
          veil(g, m);
          if (!inside && !ui.mark) human(g, G.x0 + 13.45 * k, yr - k * .06, k * 1.02, LOOKER);
          const b0 = c0 == null ? null : c0 + back;
          if (ui.line && c0 != null && !inside) { const lx = G.x0 + c0 * k + (s.a < -.3 ? run(s.a, T)[0] * 0 : 0); pen.line(g, [[lx, yr - k * 3.1], [lx, yr + (small ? 5 : 12)]], C.red, 2, [5, 5]); }
          bus(g, x, yr, k, {th, box: b0, roll: inside ? bx : bx, rider: 1, bag: s.m, drop: ui.drop, mid: (P, Q) => {
            if (ui.push && inside && go && t < T) { const q = [P(b0) - k * .26, Q(FLOOR + .38)], L = k * (small ? 1.05 : .95); pen.arrow(g, ...q, q[0] - L * sign(s.a), q[1], FI, small ? 4 : 6); pen.text(g, '관성력', q[0] - L * .55 * sign(s.a), q[1] - (small ? 12 : 17), fs, {c: FI, w: 600}); }
          }});
          if (ui.push && !inside && go) pen.chip(g, small ? '미는 힘 없음' : '캐리어를 미는 힘은 없어요', G.x0 + c0 * k, Y(FLOOR + 1.12), small ? 13 : fs - 1, {c: C.red, W: w});
          /* 떨어지는 공 */
          if (ui.drop) {
            const at = q => (inside ? [X(G.fx - .5 * s.a * q * q), Y(FLOOR + DROPH + .06 - .5 * GR * q * q)] : [G.x0 + (G.fx + V0 * q) * k, Y(FLOOR + DROPH + .06 - .5 * GR * q * q)]), r = k * (small ? .13 : .11), c = C.green;
            if (!ui.mark || go) {
              pen.line(g, Array.from({length: 25}, (_, j) => at(D.t * j / 24)), 'rgba(31,127,76,.25)', small ? 2.5 : 4);
              pen.line(g, Array.from({length: 25}, (_, j) => at(t * j / 24)), c, small ? 2.5 : 4);
              for (let q = 0; q < t - .01; q += .1) pen.ball(g, ...at(q), r * .8, c, .45);
            }
            const p0 = at(0), p1 = at(D.t);
            if (inside) { pen.line(g, [[p0[0], p0[1]], [p0[0], Y(FLOOR)]], 'rgba(60,75,90,.5)', 1.6, [4, 5]); if (go && t >= D.t && !small && !ui.mark) pen.chip(g, `뒤로 ${num(D.back, 2)} m`, (p0[0] + p1[0]) / 2, Y(FLOOR) - 14, fs - 1, {c, W: w}); }
            pen.ball(g, ...at(t), r, c);
          }
          if (ui.mark && inside) {
            for (let q = 0; q <= 2.5; q += .5) { pen.line(g, [[X(G.fx - q), Y(FLOOR - .02)], [X(G.fx - q), Y(FLOOR - .1)]], '#8a5c10', 2); if (q % 1 === 0) pen.text(g, q ? `${q} m` : '0', X(G.fx - q), Y(FLOOR - .26), small ? 13 : 14, {c: '#6b4508', halo: 3, hc: 'rgba(255,240,205,.95)', w: 600}); }
            const x2 = X(G.fx - s.mark), y2 = Y(FLOOR), a = k * .24;
            pen.area(g, [[x2 - a, y2 - a * 1.1], [x2 + a, y2 - a * 1.1], [x2 + a * .75, y2], [x2 - a * .75, y2]], 'rgba(201,140,70,.92)');
            for (const q of [.3, .62]) pen.line(g, [[x2 - a * (1 - q * .22), y2 - a * 1.1 * (1 - q)], [x2 + a * (1 - q * .22), y2 - a * 1.1 * (1 - q)]], '#8f5f28', 1.6);
            pen.chip(g, `${num(s.mark, 2)} m`, x2, y2 - a * 1.1 - (small ? 14 : 20), fs, {c: '#8a5c10', W: w});
            pen.chip(g, '1.8 m', X(G.fx) + (small ? 8 : 12), Y(FLOOR + .9), fs, {al: 'left', c: '#4f5c68', W: w});
          }
          /* 가속도 */
          if ((go || ui.drop) && abs(s.a) > .3) { const L = k * (.7 + abs(s.a) * .16) * sign(s.a), q = [X(6.6) - L / 2, Y(3.1)]; pen.arrow(g, q[0], q[1], q[0] + L, q[1], ACC, small ? 4 : 6); pen.text(g, small ? `${trim(abs(s.a))} m/s²` : `가속도 ${trim(abs(s.a))} m/s²`, X(6.6) + abs(L) / 2 + 8, q[1], small ? 13 : fs - 1, {al: 'left', c: ACCT, w: 600}); }
          if (lay.length > 1 || !inside) pen.chip(g, NAMES[v], A.x0 + (small ? 6 : 10), y + (small ? 13 : i ? 24 : 18), fs, {al: 'left', c: inside ? FI : C.blue, W: w});
        });
        if (i) { g.fillStyle = '#fff'; g.fillRect(0, y - 2, w, small ? 3 : 5); }
      });
      if (ui.hide) pen.chip(g, '브레이크!', G.xi + 4.5 * k, G.yr(0) - 3.05 * k, fs + 1, {c: C.red, W: w});
    },
  };

  /* ══ 2. 엘리베이터 속 체중계 ══ */
  const KGE = 50, WE = KGE * GR, KEY = [['upAcc', 'upConst', 'upDec'], ['downAcc', 'downConst', 'downDec']];
  const ay = s => M.accelOf(KEY[s.dir][s.chg], s.q), NE = s => M.normal(KGE, ay(s));
  const way = a => (abs(a) < .05 ? '' : a > 0 ? ' 위로' : ' 아래로');
  /* 작은 그림: 가속도의 방향과 크기 */
  const arrowPic = (g, w, h, m) => {
    const a = ay(m.s), x = w / 2, y = h / 2, L = (h / 2 - 8) * min(1, abs(a) / 6 + .25) * sign(a);
    pen.line(g, [[x - min(34, w * .36), y], [x + min(34, w * .36), y]], C.line, 2);
    if (abs(a) > .05) pen.arrow(g, x, y, x, y - L, ACC, 7); else pen.dot(g, x, y, 6, ACC);
  };
  const geo2 = m => {
    const {w, h, A, small} = m, W = w - A.x0, H = h - A.y0, sw = small ? 88 : min(170, W * .24), sx = A.x0 + (small ? 8 : 26), k = small ? 27 : sw / 2.7, cab = 2.25;
    return {W, H, sw, sx, k, cab, run: (H - (small ? 0 : 26)) / k - cab - .25, px: sx + sw + (small ? 40 : 84), ax: sx + sw + (small ? 20 : 42), ac: A.y0 + H * .5, as: small ? 8.4 : 15.5};
  };
  /* 엘리베이터 칸 안. (x, y) 는 바닥 가운데 */
  const scale = (g, x, y, k, N, big, fs) => {
    pen.box(g, x - k * .3, y - k * .075, k * .6, k * .075, k * .025, '#dfe5ea');
    pen.box(g, x - k * .3, y - k * .028, k * .6, k * .03, k * .012, '#9aa8b4');
    if (big) { const t = `${num(N)} N`, w = pen.wide(g, t, fs) + fs * 1.4; pen.box(g, x - w / 2, y + k * .03, w, fs * 1.8, fs * .4, '#24323d'); pen.text(g, t, x, y + k * .03 + fs * .92, fs, {c: '#ffe08a', halo: 0, w: 600}); }
  };
  /* 바깥: 건물을 자른 모습과 오르내리는 칸 */
  const shaft = (g, m, G, y, cut, N) => {
    const {A, h, w, small} = m, {sx, sw, k, cab} = G, x = sx + sw / 2, yb = h - y * k - k * .12, top = yb - cab * k;
    const y1 = small ? -4 : A.y0 - 4;
    pen.box(g, sx - (small ? 6 : 14), y1, sw + (small ? 12 : 28), h + 8 - y1, small ? 0 : [12, 12, 0, 0], '#c9b79c');
    pen.box(g, sx, y1 + (small ? 0 : 12), sw, h - y1, small ? 0 : [4, 4, 0, 0], '#eef0f0');
    for (let q = 0; q < 4; q++) { const fy = h - (q * 2.75 + .12) * k; if (fy < y1 + 14) continue; g.fillStyle = '#c9b79c'; g.fillRect(sx - (small ? 6 : 14), fy, small ? 8 : 20, small ? 2 : 4); g.fillRect(sx + sw - (small ? 2 : 6), fy, small ? 8 : 20, small ? 2 : 4); }
    for (const s of [-1, 1]) pen.line(g, [[x + s * sw * .44, y1 + 14], [x + s * sw * .44, h]], '#c3cbd1', small ? 1.6 : 3);
    if (cut) { pen.line(g, [[x, y1 + 12], [x + 3, A.y0 + 22], [x - 5, A.y0 + (small ? 28 : 40)]], '#5d6974', small ? 1.6 : 3); pen.line(g, [[x, top], [x - 4, top - (small ? 8 : 16)], [x + 5, top - (small ? 14 : 26)]], '#5d6974', small ? 1.6 : 3); } else pen.line(g, [[x, y1 + 12], [x, top]], '#5d6974', small ? 1.6 : 3);
    if (!small) { pen.dot(g, x, y1 + 16, 11, '#7d8c98'); pen.dot(g, x, y1 + 16, 4, '#eef0f0'); }
    pen.box(g, x - sw * .4, top, sw * .8, cab * k, k * .06, '#8ea2b4');
    pen.box(g, x - sw * .36, top + k * .1, sw * .72, cab * k - k * .2, k * .03, '#fdf6e6');
    pen.box(g, x - k * .3, top + k * .1, k * .6, k * .05, 1, '#ffd76a');
    scale(g, x, yb - k * .1, k, N);
    human(g, x, yb - k * .1 - k * .07, k * (small ? .98 : .98), RIDER);
    return {x, yb, top};
  };
  /* 힘의 장부: 위로 미는 힘과 아래로 당기는 힘을 나란히 세운다 */
  const ledger = (g, m, x, y0, H, view, tight) => {
    const {small, s, w} = m, fs = m.fs, a = ay(s), N = NE(s), F = abs(a) * KGE, up = [[N, PUSH, '바닥이 미는 힘']], dn = [[WE, WT, '무게']], u = H / 1000, bw = small ? 17 : 34, gap = small ? 8 : 18, X = [x, x + bw + gap];
    if (view === 2 && F > 1) (a > 0 ? dn : up).push([F, FI, '관성력']);
    const base = y0 + H;
    pen.line(g, [[X[0] - 8, base], [X[1] + bw + 8, base]], '#aab5be', 2);
    [[up, X[0], 1], [dn, X[1], -1]].forEach(([L, q, d]) => {
      let y = base;
      for (const [v, c, t] of L) {
        const z = v * u;
        if (z < 1) { pen.chip(g, `${tight ? t.replace('바닥이 미는 힘', '바닥') : t} 0`, d > 0 ? q - 6 : q + bw + 6, base - (small ? 12 : 16), fs, {c, al: d > 0 ? 'right' : 'left', W: w}); continue; }
        const p = min(z * .5, bw * .5), q2 = q + bw / 2;
        pen.area(g, d > 0 ? [[q, y], [q + bw, y], [q + bw, y - z + p], [q2, y - z + 1], [q, y - z + p]] : [[q, y - z], [q + bw, y - z], [q + bw, y - p], [q2, y - 1], [q, y - p]], c);
        /* 이름과 크기. 짧은 토막은 한 줄로 */
        const lx = d > 0 ? q - 8 : q + bw + 8, o = {al: d > 0 ? 'right' : 'left', c, w: 600}, name = tight ? t.replace('바닥이 미는 힘', '바닥') : t;
        if (!small || z > 34) { pen.text(g, name, lx, y - z / 2 - (small ? 8 : 11), small ? 13 : fs - 1, o); pen.text(g, `${num(v)} N`, lx, y - z / 2 + (small ? 8 : 11), fs, o); }
        else pen.text(g, `${num(v)} N`, lx, y - z / 2, fs, o);
        y -= z;
      }
    });
    /* 밖에서 보면 남는 힘이 가속시킨다 */
    if (view === 1 && F > 1) {
      const hi = base - max(N, WE) * u, lo = base - min(N, WE) * u, q = N > WE ? X[1] + bw / 2 : X[0] + bw / 2;
      pen.line(g, [[X[0], lo], [X[1] + bw, lo]], 'rgba(60,75,90,.5)', 1.6, [4, 4]);
      if (a > 0) pen.arrow(g, q, lo, q, hi, ACC, small ? 4 : 7); else pen.arrow(g, q, hi, q, lo, ACC, small ? 4 : 7);
      pen.chip(g, `남는 힘 ${num(F)} N`, (X[0] + X[1] + bw) / 2, hi - (small ? 14 : 22), fs, {c: ACCT, W: w});
    } else pen.chip(g, view === 2 ? '위와 아래가 똑같아요' : '남는 힘 0', (X[0] + X[1] + bw) / 2, base - max(N + (a < 0 && view === 2 ? F : 0), WE + (a > 0 && view === 2 ? F : 0)) * u - (small ? 14 : 22), small ? 13 : fs, {c: view === 2 ? FI : ACCT, W: w});
  };
  const TRIP = M.trip(2, 6);
  const lift = {
    k: '엘리베이터', nick: '엘리베이터 속 체중계',
    s: {dir: 0, chg: 0, q: 2}, b: {dir: 0, chg: 1}, act: 'chg', cols: '1.1fr 1.1fr 1.2fr',
    n: {
      dir: {i: 1, at: [0, 0], n: '움직이는 방향', opts: ['올라감', '내려감'], c: C.green},
      chg: {i: 1, at: [0, 1], n: '빠르기 변화', opts: ['가속', '등속', '감속'], c: C.green},
      a: {at: [1, .5], n: '가속도', d: 1, c: ACC, t: ACCT, f: ay, fmt: x => trim(abs(x)), un: s => 'm/s²' + way(ay(s)), e: s => (s.chg === 1 ? '빠르기도 방향도 그대로' : s.chg ? '느려지면 움직이는 반대쪽' : '빨라지면 움직이는 쪽'), tag: () => '', pic: arrowPic},
      N: {at: [2, .5], n: '체중계 눈금', u: 'N', c: PUSH, f: NE, e: s => `50 kg × (10 ${ay(s) < 0 ? '−' : '+'} ${tint(ACCT, trim(abs(ay(s))))})`, tag: s => { const r = NE(s) / WE; return one(r) ? '무게와 같음' : r < .01 ? '무중량' : times(r); }},
    },
    l: [['dir', 'a'], ['chg', 'a'], ['a', 'N', '가속도 반대쪽으로 관성력']],
    claim(m) {
      const a = ay(m.s), N = NE(m.s);
      return N < 1 ? '떨어지는 엘리베이터 안에서는<br>눈금이 0이에요' : abs(a) < .05 ? '빠르기가 일정하면<br>멈춰 있을 때와 똑같아요' : `가속도가 ${a > 0 ? '위' : '아래'}쪽이면<br>눈금이 ${a > 0 ? '커져요' : '작아져요'}`;
    },
    steps: [
      {
        k: '예상', h: '내려가며 느려지고 있어요.<br>체중계 눈금은 어떻게 될까요?', p: '50 kg인 사람이 엘리베이터 속 체중계 위에 서 있어요. 멈춰 있을 때 눈금은 500 N이에요. 먼저 골라 보세요.',
        s: {dir: 1, chg: 2, q: 2}, show: [], fix: 1, ui: {blind: 1}, ask: ['500 N보다 작아진다', '500 N 그대로다', '500 N보다 커진다'],
        a: {
          h: '눈금이 600 N으로 커져요.<br>몸이 바닥에 눌려요', p: ['내려가니까 가벼워질 것 같지요. 그런데 멈추려면 바닥이 위로 더 세게 밀어야 해요.', '빠르기가 변하는 동안에는 달라져요. 멈추려면 바닥이 위로 더 세게 밀어야 해요.', '맞아요. 멈추려면 바닥이 위로 더 세게 밀어야 해요.'],
          show: ['N'], ui: {},
        },
        go: '왜 그럴까요?',
      },
      {
        k: '밖에서', h: '위로 빨라지려면<br>무게보다 세게 밀어야 해요', p: '건물에 선 사람이 본 힘은 두 가지뿐이에요. 무게 500 N, 바닥이 미는 힘 600 N. 남는 100 N이 50 kg을 위로 2 m/s²씩 빨라지게 해요. <b>N − mg = ma</b>',
        s: {dir: 0, chg: 0, q: 2}, lit: ['a', 'N'], ui: {view: 1},
      },
      {
        k: '안에서', h: '안에서는 관성력 100 N이<br>더 누르는 것 같아요', p: '함께 탄 사람에게는 몸이 가만히 있어요. 그래서 가속도 반대쪽으로 관성력 ma를 더해 위아래를 맞춰요. 눈금은 밖에서 센 것과 똑같은 600 N이에요. <b>N = mg + ma</b>',
        s: {dir: 0, chg: 0, q: 2}, lit: ['a', 'N'], ui: {view: 2},
      },
      {
        k: '타 보기', h: '눈금은 속도가 아니라<br>가속도의 방향을 따라가요', p: '속도 그래프가 오르막인 동안(분홍)은 가속도가 위쪽이라 눈금이 커지고, 내리막인 동안(파랑)은 작아져요. 올라가는지 내려가는지는 상관없어요.',
        s: {dir: 0, chg: 0, q: 2}, ui: {trip: 1},
      },
      {
        k: '줄 끊김', h: '줄이 끊어지면<br>눈금이 0이 돼요', p: '사람도 체중계도 똑같이 10 m/s²로 떨어져서 서로 누르지 않아요. 안에서는 위로 향한 관성력이 무게를 지워요. 손에서 놓은 공은 그 자리에 떠 있어요.',
        s: {dir: 1, chg: 0, q: 10}, lit: ['a', 'N'], fix: 1, ui: {view: 2, cut: 1, ball: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => lift.claim(m), p: '단추로 움직임을 고르고, 주황 화살표를 끌어 가속도를 바꿔 보세요. 위쪽이면 <b>N = m(g + a)</b>, 아래쪽이면 <b>N = m(g − a)</b>예요.',
        s: {dir: 0, chg: 0, q: 2}, ui: {view: 2, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '위로 가다가 2 m/s²로 느려질 때<br>눈금은 얼마일까요?', p: '질량 50 kg인 사람이 체중계 위에 서 있어요. 아직 위로 올라가는 중이에요. (g = 10 m/s²)',
            s: {dir: 0, chg: 2, q: 2}, b: {dir: 0, chg: 1}, show: [], fix: 1, ui: {blind: 1}, after: {blind: 0, view: 2}, ask: ['600 N', '500 N', '400 N'], ok: 2,
            yes: '맞았어요.<br>50 × (10 − 2) = 400 N이에요', yp: '위로 가지만 느려지니까 가속도는 아래쪽이에요. 관성력이 위로 향해서 눈금이 줄어요. 출발할 때는 50 × 12 = 600 N이었어요.',
            why: ['위로 출발하며 빨라질 때의 값이에요. 지금은 느려지는 중이에요.', '빠르기가 일정할 때의 값이에요. 지금은 빠르기가 변하고 있어요.', ''],
          },
          {
            h: '눈금이 350 N이 되게<br>가속도를 맞춰 보세요', p: '50 kg인 사람이 타고 있어요. 주황 화살표를 끌어 정한 다음 움직여 보세요. (g = 10 m/s²)',
            s: {dir: 1, chg: 0, q: 1}, b: {dir: 1, chg: 1}, show: [], fix: 1, ui: {blind: 1, wait: 1, k: 1}, after: {blind: 0, view: 2}, btn: '움직이기', throw: () => 1.6, ok: m => abs(NE(m.s) - 350) < 1,
            yes: '맞았어요. 아래로 3 m/s²예요', yp: '350 N은 무게보다 150 N 작아요. 150 ÷ 50 = 3이니까 아래쪽으로 3 m/s²예요. 내려가며 빨라져도, 올라가며 느려져도 돼요.',
            no: m => `눈금이 ${num(NE(m.s))} N이에요. 무게 500 N에서 ${NE(m.s) > 500 ? '줄어들어야 하니 화살표는 아래쪽이에요.' : '150 N이 줄어야 해요. 150 N은 50 kg에 얼마의 가속도일까요?'}`,
          },
          {
            h: '아래로 g/3로 빨라지는 동안<br>천장에 매단 진자의 주기는요?', p: '회색은 멈춰 있는 엘리베이터에 매단 똑같은 진자예요.',
            s: {dir: 1, chg: 0, q: 10 / 3}, b: {dir: 1, chg: 1}, show: [], fix: 1, ui: {pend: 1, blind: 1}, after: {pend: 2, blind: 0}, ask: ['짧아진다', '그대로다', '길어진다'], ok: 2,
            yes: '맞았어요. 약 1.22배로 길어져요', yp: '안에서 느끼는 중력이 g − g/3 = 2g/3로 약해져요. 주기는 2π√(l/g)라서 √1.5 = 1.22배예요. 옆으로 가속하는 버스에서는 √(g² + a²)를 넣으면 돼요.',
            why: ['느끼는 중력이 세져야 짧아져요. 아래로 빨라질 때 눈금이 어떻게 됐는지 떠올려 보세요.', '줄의 길이는 같지만 안에서 느끼는 중력이 달라졌어요.', ''],
          },
        ],
      },
    ],
    enter(m) { m.mem = {tm: 0, k: '', ph: 0}; },
    tick(m, e) {
      const {mem, ui, s} = m, k = [s.dir, s.chg, num(s.q, 2)].join();
      if (mem.tm == null) return;
      if (k !== mem.k || ui.wait) { mem.k = k; mem.tm = still && !ui.wait ? .8 : 0; } else mem.tm += e;
      mem.ph += e;
      if (ui.trip) {
        const q = M.tripAt(TRIP, mem.tm % TRIP.T), z = {upAcc: [0, 0], upConst: [0, 1], upDec: [0, 2], downAcc: [1, 0], downConst: [1, 1], downDec: [1, 2]}[q.key];
        mem.q = q;
        if (z) { s.dir = z[0]; s.chg = z[1]; } else s.chg = 1;
        mem.k = [s.dir, s.chg, num(s.q, 2)].join();
      }
    },
    knobs(m) { if (!m.ui.k) return []; const G = geo2(m), a = ay(m.s); return [{id: 'a', x: G.ax, y: G.ac - a * G.as - (a < 0 ? -1 : 1) * (m.small ? 12 : 16), r: 38}]; },
    pull(m, id, x, y) {
      const G = geo2(m), q = (G.ac - y) / G.as, v = clamp(round(q - sign(q) * (m.small ? 1.4 : 1)), -10, 10), d = m.s.dir;
      m.set(v ? {q: abs(v), chg: (v > 0) === (d === 0) ? 0 : 2} : {chg: 1}, 'chg');
    },
    draw(g, w, h, m) {
      const {s, ui, small, A, mem} = m, fs = m.fs, G = geo2(m), a = ay(s), N = NE(s);
      pen.fade(g, 0, 0, w, h, '#f4ecdf', '#fcf8f0');
      if (!small) for (let y = A.y0 - 20; y < h; y += 58) for (let x = (round(y / 58) % 2) * 44 - 60; x < w; x += 88) pen.box(g, x, y, 82, 52, 3, 'rgba(230,216,192,.32)');
      let y, v = 0;
      if (ui.trip && mem.q) { y = mem.q.y / TRIP.H * G.run; v = mem.q.v; }
      else {
        const R = M.phaseRun(ui.cut ? 'free' : KEY[s.dir][s.chg], s.q, G.run), u = mem.tm % (R.T + (s.chg === 1 && !ui.cut ? .001 : .7)), t = min(u, R.T);
        y = R.y(t);
        v = R.v(t);
      }
      const p = shaft(g, m, G, max(0, y), ui.cut, N);
      /* 속도와 가속도 화살표 */
      if (!ui.k && abs(a) > .05 && !(ui.blind && s.chg !== 1)) { const L = a * (small ? 9 : 17) * (ui.cut ? .55 : 1); pen.arrow(g, G.ax, G.ac + L / 2, G.ax, G.ac - L / 2, ACC, small ? 4 : 7); if (!small) pen.text(g, '가속도', G.ax, G.ac + abs(L) / 2 + 18, fs - 1, {c: ACCT, w: 600}); }
      if (ui.blind || ui.trip) { const d = s.dir ? 1 : -1; if (abs(v) > .02 || s.chg !== 1) for (let i = 0; i < 3; i++) { const q = p.top + (p.yb - p.top) * .5 + d * (i - 1) * (small ? 9 : 15), z = small ? 5 : 9; pen.line(g, [[p.x - G.sw * .27 - z, q - d * z * .7], [p.x - G.sw * .27, q], [p.x - G.sw * .27 + z, q - d * z * .7]], `rgba(31,127,76,${.35 + .3 * i})`, small ? 2.4 : 4); } }
      const px = G.px, pw = w - px - (small ? 6 : 26), y0 = A.y0 + (small ? 2 : 14), ph = h - y0 - (small ? 6 : 18);
      const card = c => { g.save(); g.shadowColor = 'rgba(90,70,40,.2)'; g.shadowBlur = 10; pen.box(g, px, y0, pw, ph, small ? 8 : 14, c); g.restore(); };
      if (ui.trip) {
        /* 속도와 눈금의 시간 그래프 */
        card('rgba(255,255,255,.97)');
        const a0 = px + (small ? 12 : 26), z = px + pw - (small ? 10 : 24), X = t => a0 + (z - a0) * t / TRIP.T, mid = y0 + ph * .5, hv = ph * (small ? .13 : .15), yv = y0 + ph * .29, yn = y0 + ph * .95, hn = ph * .34, now = mem.q ? mem.q.t : 0, Yn = n => yn - hn * (n - 300) / 400;
        for (const q of TRIP.segs) if (q.ay) g.fillStyle = q.ay > 0 ? 'rgba(216,80,110,.15)' : 'rgba(50,110,200,.14)', g.fillRect(X(q.t0), y0 + (small ? 26 : 44), X(q.t1) - X(q.t0), ph - (small ? 34 : 60));
        pen.line(g, [[a0, yv], [z, yv]], '#b6c0c8', 1.6);
        const V = [], Q = [];
        for (const q of TRIP.segs) { V.push([X(q.t0), yv - q.v0 / TRIP.vm * hv], [X(q.t1), yv - (q.v0 + q.ay * (q.t1 - q.t0)) / TRIP.vm * hv]); const n = M.normal(KGE, q.ay); Q.push([X(q.t0), Yn(n)], [X(q.t1), Yn(n)]); }
        pen.line(g, V, C.green, small ? 2.8 : 4);
        pen.line(g, [[a0, Yn(500)], [z, Yn(500)]], '#b6c0c8', 1.6, [5, 5]);
        pen.line(g, Q, PUSH, small ? 2.8 : 4);
        pen.text(g, '속도 (위로 +)', a0, y0 + (small ? 14 : 24), fs, {al: 'left', c: C.green, w: 600, halo: 0});
        pen.text(g, '체중계 눈금', a0, mid + (small ? 7 : 12), fs, {al: 'left', c: PUSH, w: 600});
        for (const [n, q] of [[600, 0], [500, 0], [400, 0]]) pen.text(g, `${n}`, z - 2, Yn(n) - (small ? 8 : 11), 13, {al: 'right', c: n === 500 ? C.soft : PUSH});
        pen.line(g, [[X(now), y0 + (small ? 26 : 44)], [X(now), y0 + ph - 8]], 'rgba(60,75,90,.55)', 1.8);
        for (const [q, c] of [[yv - (mem.q ? mem.q.v : 0) / TRIP.vm * hv, C.green], [Yn(N), PUSH]]) { pen.dot(g, X(now), q, small ? 5.5 : 8, '#fff'); pen.dot(g, X(now), q, small ? 4 : 6, c); }
        return;
      }
      /* 칸 안을 크게 */
      card('#fbf3e2');
      clip(g, px, y0, pw, ph, small ? 8 : 14, () => {
        for (let x = px; x < px + pw; x += small ? 34 : 64) g.fillStyle = 'rgba(222,203,165,.3)', g.fillRect(x, y0, small ? 1.5 : 3, ph);
        g.fillStyle = '#8ea2b4';
        g.fillRect(px, y0, pw, small ? 6 : 12);
        pen.box(g, px + pw * .3, y0 + (small ? 6 : 12), pw * .4, small ? 5 : 9, 3, '#ffd76a');
        g.fillStyle = '#c9b291';
        g.fillRect(px, y0 + ph - (small ? 34 : 60), pw, small ? 34 : 60);
      });
      const fy = y0 + ph - (small ? 34 : 60), k = (ph - (small ? 58 : 110)) / 1.78, x = px + pw * (ui.pend ? .3 : small ? .24 : .27), fl = ui.cut ? k * .02 : 0;
      scale(g, x, fy, k, N, !ui.blind, small ? 16 : 24);
      human(g, x, fy - k * .072 - fl, k, RIDER, ui.ball ? {up: [.42, -1.32]} : {});
      if (ui.blind) pen.chip(g, '? N', x, fy + (small ? 17 : 30), small ? 16 : 24, {c: PUSH, W: w});
      if (ui.ball) { const q = [x + k * .62, fy - k * 1.42 + sin(mem.ph * 1.3) * k * .012]; pen.ball(g, ...q, k * .075, C.red); if (!small) pen.text(g, '떠 있는 공', q[0] - k * .02, q[1] - k * .17, fs - 1, {c: C.red, w: 600}); }
      if (ui.view) ledger(g, m, px + pw * (small ? .58 : .62), y0 + (small ? 36 : 74), fy - y0 - (small ? 42 : 90) - (small ? 0 : 6), ui.view, pw < 430);
      if (ui.view && !small) pen.text(g, ui.view === 1 ? '건물에 선 사람의 계산' : '함께 탄 사람의 계산', px + pw * .66, y0 + 34, fs, {c: ui.view === 1 ? ACCT : FI, w: 600});
      if (ui.pend) {
        const cx = px + pw * .68, py = y0 + (small ? 8 : 16), L = ph * .5, T0 = 1.9, on = ui.pend === 2, A0 = .32, pn = (T, c, W) => { const th = A0 * cos(2 * PI * mem.ph / T), q = [cx + sin(th) * L, py + cos(th) * L]; pen.line(g, [[cx, py], q], c, W); pen.ball(g, ...q, small ? 8 : 15, c); return q; };
        if (on) { pn(T0, '#a9b3bb', small ? 1.6 : 2.6); pn(T0 * sqrt(1.5), C.plum, small ? 2 : 3.4); } else { pen.line(g, [[cx, py], [cx, py + L]], '#a9b3bb', small ? 1.6 : 2.6); pn(1e9, C.plum, small ? 2 : 3.4); pen.ball(g, cx, py + L, small ? 8 : 15, '#a9b3bb'); }
        if (on) pen.chip(g, '주기 1.22배', cx, py + L + (small ? 26 : 46), fs, {c: C.plum, W: w});
      }
      if (ui.k) { const q = lift.knobs(m)[0]; pen.line(g, [[G.ax - 9, G.ac], [G.ax + 9, G.ac]], '#8b97a2', 2.4); if (abs(a) > .05) pen.arrow(g, G.ax, G.ac, G.ax, G.ac - a * G.as, ACC, small ? 4 : 7); pen.knob(g, q.x, q.y, ACC, 'y', m.hot === 'a' || m.hold === 'a', small ? 11 : 14); if (!small) pen.chip(g, `${trim(abs(a))} m/s²`, G.ax, G.ac + (a > 0 ? 20 : -20), fs, {c: ACCT}); }
    },
  };

  /* ══ 3. 회전하는 우주 정거장 ══ */
  const art = s => M.artificialG(s.r, s.w), R0 = .74;
  const geo3 = m => {
    const {w, h, A, small, ui} = m, W = w - A.x0, H = h - A.y0, two = ui.two, Rm = min(H * (small ? .43 : .42), W * (two ? .235 : .4));
    return {two, R: s => Rm * (.8 + .2 * s.r / 80), x: two ? [A.x0 + W * (small ? .25 : .255), A.x0 + W * (small ? .75 : .74)] : [A.x0 + W * .48], y: A.y0 + H * (small ? .54 : .53), Rm};
  };
  const stars = (g, w, h, cx, cy, a, x0, x1) => {
    g.save();
    g.beginPath();
    g.rect(x0, 0, x1 - x0, h);
    g.clip();
    for (let i = 0; i < 90; i++) {
      const u = abs(sin(i * 12.99 + 1) * 4375.85 % 1), v = abs(sin(i * 78.23 + 2) * 2375.13 % 1), r = sqrt(u) * hypot(w, h) * .62, q = v * 2 * PI - a, x = cx + r * cos(q), y = cy + r * sin(q), z = i % 5 ? 1.5 : 2.6;
      if (x < x0 || x > x1 || y < 0 || y > h) continue;
      if (z > 2) { pen.line(g, [[x - z * 1.7, y], [x + z * 1.7, y]], '#fff', 1.3); pen.line(g, [[x, y - z * 1.7], [x, y + z * 1.7]], '#fff', 1.3); }
      pen.dot(g, x, y, z * .8, '#fff');
    }
    g.restore();
  };
  /* 바퀴 모양 정거장. a 는 돈 각(시계 반대 방향) */
  const wheel = (g, x, y, R, a, small) => {
    ring(g, x + R * .02, y + R * .035, R * 1.04, 'rgba(40,50,90,.16)', R * .16);
    ring(g, x, y, R * 1.05, '#8c9bb0', R * .15);
    ring(g, x, y, R * 1.05, '#eef2f7', R * .115);
    ring(g, x, y, R * .985, '#cfa36a', R * .03);
    for (let i = 0; i < 12; i++) { const q = -a + i * PI / 6 + PI / 12; g.save(); g.translate(x + R * 1.055 * cos(q), y + R * 1.055 * sin(q)); g.rotate(q); pen.box(g, -R * .022, -R * .1, R * .044, R * .2, R * .02, i ? '#7fb2dd' : '#e4704f'); g.restore(); }
    for (let i = 0; i < 4; i++) { const q = -a + i * PI / 2 + PI / 4; pen.line(g, [[x + R * .13 * cos(q), y + R * .13 * sin(q)], [x + R * .96 * cos(q), y + R * .96 * sin(q)]], '#a9b6c6', R * .035); pen.line(g, [[x + R * .13 * cos(q), y + R * .13 * sin(q)], [x + R * .96 * cos(q), y + R * .96 * sin(q)]], '#e6ebf1', R * .016); }
    pen.dot(g, x, y, R * .14, '#8c9bb0');
    pen.dot(g, x, y, R * .115, '#f3f6fa');
    pen.dot(g, x, y, R * .05, '#7fb2dd');
  };
  /* 바깥 벽을 딛고 선 사람. q 는 화면에서의 각(아래가 π/2) */
  const crew = (g, x, y, R, q, o) => human2(g, x + R * .97 * cos(q), y + R * .97 * sin(q), R * .255, q - PI / 2, o);
  const SUIT = {skin: '#eec39c', hair: '#4a3527', top: '#e8b23a', low: '#41608a', shoe: '#2b343c'};
  const human2 = (g, x, y, k, turn, o) => { g.save(); g.translate(x, y); g.rotate(turn); human(g, 0, 0, k, SUIT, o || {}); g.restore(); };
  const spin = {
    k: '우주선', nick: '회전하는 우주 정거장',
    s: {r: 40, w: .5}, b: {r: 40, w: .5}, act: 'w', cols: '1.1fr 1.15fr 1.15fr',
    n: {
      r: {i: 1, at: [0, 0], n: '정거장의 반지름', u: 'm', min: 10, max: 80, step: 5, c: MASS},
      w: {i: 1, at: [0, 1], n: '도는 빠르기 (각속도)', u: 'rad/s', d: 2, min: .1, max: .8, step: .05, c: ACC, t: ACCT},
      G: {at: [1, .5], n: '느끼는 중력', u: 'm/s²', d: 1, c: FI, f: art, e: s => `${tint(MASS, num(s.r) + ' m')} × ${tint(ACCT, num(s.w, 2))}²`},
      N: {at: [2, .5], n: '바닥이 미는 힘 (60 kg)', u: 'N', c: PUSH, f: s => 60 * art(s), e: s => `60 kg × ${tint(FI, num(art(s), 1) + ' m/s²')}`},
    },
    l: [['r', 'G', '바닥이 멀수록'], ['w', 'G', '빨리 돌면 제곱으로'], ['G', 'N', '원심력과 같은 크기']],
    claim(m) {
      const G = art(m.s) / GR;
      return one(G) ? '이 빠르기면<br>지구에서와 똑같이 느껴요' : `지구에서보다<br>${times(G)}${G < 1 ? '로 가볍게' : ' 무겁게'} 느껴요`;
    },
    steps: [
      {
        k: '예상', h: '빙글빙글 도는 정거장에서<br>어디를 딛고 설까요?', p: '우주에서는 몸이 둥둥 떠요. 그런데 바퀴 모양 정거장을 돌리면 한쪽 벽이 바닥이 돼요. 먼저 골라 보세요.',
        s: {r: 40, w: .5}, show: [], fix: 1, ui: {empty: 1}, ask: ['가운데 쪽 벽', '바깥쪽 벽', '둥둥 떠다닌다'],
        a: {
          h: '바깥쪽 벽이 바닥이에요.<br>머리는 가운데를 향해요', p: ['돌면 바깥쪽으로 쏠려요. 놀이공원의 도는 놀이기구를 떠올려 보세요.', '맞아요. 도는 놀이기구에서 바깥쪽으로 쏠리는 것과 같아요.', '돌지 않으면 그래요. 돌면 바깥쪽 벽이 몸을 안쪽으로 계속 밀어요.'],
          show: [], ui: {},
        },
        go: '두 곳에서 보기',
      },
      {
        k: '밖에서', h: '밖에서 보면 벽이<br>안쪽으로 밀어서 원을 그려요', p: '밀지 않으면 사람은 곧게 날아가 버려요. 바닥이 가운데 쪽으로 미는 힘 하나가 방향을 계속 꺾어 줘요. 이 힘이 구심력이에요.',
        s: {r: 40, w: .5}, show: ['G', 'N'], lit: ['N'], ui: {push: 1, go: 1},
      },
      {
        k: '안에서', h: '안에서 보면 바깥으로 미는<br>원심력이 더 있어요', p: '함께 도는 사람은 자기가 가만히 서 있다고 봐요. 그래서 바깥쪽으로 관성력 mrω²을 더해 맞춰요. 이것이 <b>원심력</b>이고, 몸은 이것을 무게로 느껴요. 이렇게 만든 무게를 인공 중력이라고 해요.',
        s: {r: 40, w: .5}, lit: ['G', 'N'], ui: {two: 1, push: 1, cen: 1},
      },
      {
        k: '공 놓기', h: '놓은 공은 밖에서는 곧게,<br>안에서는 바닥으로 떨어져요', p: '손을 떠난 공에는 아무 힘도 없어서 놓는 순간의 속도로 곧게 가요. 그동안 바닥이 돌아와 공을 받아요. 안에서 보면 떨어지는 것 같고, 발밑보다 조금 뒤에 닿아요.',
        s: {r: 40, w: .5}, lit: ['w', 'G'], ui: {two: 1, drop: 1},
      },
      {
        k: '크기', h: '2배 빨리 돌면<br>4배로 무거워져요', p: '한 바퀴 도는 시간이 절반이 되면 바닥은 2배 빨리 움직이고, 방향도 2배 빨리 꺾여요. 그래서 2 × 2 = 4배예요. <b>rω²</b>',
        s: {r: 40, w: .5}, b: {r: 40, w: .25}, act: 'w', lit: ['w', 'G', 'N'], ui: {two: 1, push: 1, cen: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => spin.claim(m), p: '막대를 움직이거나 정거장의 바깥쪽 벽을 끌어 보세요. 40 m짜리가 0.5 rad/s로, 12.6초에 한 바퀴 돌면 지구와 같아요. 사람은 크게 그렸어요.',
        s: {r: 40, w: .4}, ui: {two: 1, push: 1, cen: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '지구와 똑같이 느끼도록<br>정거장을 돌려 보세요', p: '반지름이 40 m예요. 느끼는 중력이 10 m/s²이 되는 각속도를 찾아보세요.',
            s: {r: 40, w: .2}, b: {r: 40, w: .2}, act: 'w', show: [], fix: ['r'], ui: {push: 0}, btn: '무게 재 보기', ok: m => abs(m.s.w - .5) < .01, after: {push: 1}, yes: '맞았어요. 0.5 rad/s예요', yp: '40 × ω² = 10이니까 ω = √(10 ÷ 40) = 0.5 rad/s예요. 한 바퀴에 2π ÷ 0.5 = 12.6초 걸려요.',
            no: m => `느끼는 중력이 ${num(art(m.s), 1)} m/s²이에요. ${art(m.s) < GR ? '더 빨리' : '더 천천히'} 돌아야 해요. rω²이 10이 되는 ω를 구해 보세요.`,
          },
          {
            h: '사람이 공을 놓는 순간이에요.<br>밖에서 보면 어느 길로 갈까요?', p: '정거장은 화살표 방향으로 돌고 있어요.',
            s: {r: 40, w: .5}, show: [], fix: 1, ui: {ways: 1, stop: 1}, after: {ways: 2}, ask: ['가: 바깥으로 곧장', '나: 도는 방향으로 곧게', '다: 원을 따라 계속'], ok: 1,
            yes: '맞았어요. 놓는 순간의 속도로 곧게 가요', yp: '손을 놓으면 미는 힘이 없어요. 그래서 그때 움직이던 방향, 곧 원의 접선 방향으로 계속 가요.',
            why: ['안에서 볼 때의 방향이에요. 밖에서 보면 공은 이미 옆으로 움직이고 있었어요.', '', '원을 그리려면 가운데 쪽으로 계속 밀어 주는 힘이 있어야 해요.'],
          },
          {
            h: '원심력의 반작용은<br>무엇일까요?', p: '정거장 안에 선 사람에게는 바깥쪽으로 원심력이 작용하는 것처럼 보여요.',
            s: {r: 40, w: .5}, show: [], fix: 1, ui: {two: 1, push: 1, cen: 1}, ask: ['바닥이 사람을 미는 힘', '사람이 바닥을 미는 힘', '반작용이 없다'], ok: 2,
            yes: '맞았어요. 관성력에는 반작용이 없어요', yp: '반작용은 두 물체가 서로 밀 때 생겨요. 원심력은 미는 물체가 없고, 도는 사람이 계산을 맞추려고 더한 힘이에요.',
            why: ['그 힘의 짝은 사람이 바닥을 미는 힘이에요. 원심력을 주는 물체가 무엇인지 찾아보세요.', '그 힘의 짝은 바닥이 사람을 미는 힘이에요. 원심력을 주는 물체가 무엇인지 찾아보세요.', ''],
          },
        ],
      },
    ],
    enter(m) { m.mem = {a: 0, d: 0}; },
    tick(m, e) {
      const {mem, ui, s} = m;
      if (mem.a == null) return;
      if (!ui.stop && !ui.drop) mem.a = (mem.a + e * s.w) % (2 * PI);
      if (ui.drop || ui.ways === 2) mem.d += e;
    },
    knobs(m) { if (!m.ui.k) return []; const G = geo3(m), R = G.R(m.s); return [{id: 'r', x: G.x[1] + R * 1.05 * cos(-.5), y: G.y + R * 1.05 * sin(-.5), r: 40}]; },
    pull(m, id, x, y) { const G = geo3(m), R = hypot(x - G.x[1], y - G.y) / 1.05; m.set({r: clamp(round((R / G.Rm - .8) / .2 * 80 / 5) * 5, 10, 80)}, 'r'); },
    draw(g, w, h, m) {
      const {s, ui, small, A, mem} = m, fs = m.fs, G = geo3(m), R = G.R(s), aw = small ? 4 : 6;
      pen.fade(g, 0, 0, w, h, '#c3cdee', '#e6e4f6');
      const D = M.stationDrop(1, R0, s.w), cyc = D.t + 1.9, u = mem.d % cyc - .7, t = still ? D.t * .8 : clamp(u, 0, D.t), n = G.two ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const x = G.x[i], y = G.y, inside = i === 1, x0 = G.two && i ? A.x0 + (w - A.x0) / 2 : 0, x1 = G.two && !i ? A.x0 + (w - A.x0) / 2 : w;
        /* 놓기 장면에서는 놓는 순간 사람이 맨 아래에 온다 */
        const a = ui.drop ? (u < 0 && !still ? u : t + max(0, u - D.t)) * s.w : ui.ways === 2 ? clamp(mem.d - .3, 0, D.t) * s.w : ui.stop ? 0 : mem.a, q = inside ? PI / 2 : PI / 2 - a;
        stars(g, w, h, x, y, inside ? -a : 0, x0, x1);
        if (!small && !i) { oval(g, A.x0 + (w - A.x0) * .02, h + 210, 330, 250, '#8fb8e2'); oval(g, A.x0 + (w - A.x0) * .02, h + 218, 330, 250, '#a9cbea'); }
        wheel(g, x, y, R, inside ? 0 : a, small);
        /* 도는 방향 */
        if (!inside) { const c = '#54639a', r = R * (small ? .5 : .46), e = .5; ring(g, x, y, r, c, small ? 2.4 : 4, null, -PI * .72, -PI * .28); pen.area(g, [[x + r * cos(-PI * .72) - R * .085, y + r * sin(-PI * .72) + R * .05], [x + r * cos(-PI * .72) + R * .06, y + r * sin(-PI * .72) - R * .055], [x + r * cos(-PI * .72) + R * .055, y + r * sin(-PI * .72) + R * .09]], c); }
        if (!ui.empty) crew(g, x, y, R, q, ui.drop || ui.ways ? {up: [.34, -.95]} : {});
        else pen.chip(g, '사람은 어디에?', x, y + R * .3, fs, {c: FI, W: w});
        const P = z => [x + R * z * cos(q), y + R * z * sin(q)];
        if (ui.push && !ui.empty) {
          const L = min(art(s) * .024, .92), f = P(.95), c2 = P(.95 - L), mid = P(.78);
          const side = [-sin(q), cos(q)], off = R * .2, o2 = ui.go ? off : -off, S = (p, z) => [p[0] + side[0] * z, p[1] + side[1] * z];
          pen.arrow(g, ...S(f, o2), ...S(c2, o2), PUSH, aw);
          if (inside && ui.cen) pen.arrow(g, ...S(P(.95 - L), off), ...S(f, off), FI, aw);
          if (!inside && ui.go) { const e = S(mid, -R * .62); pen.line(g, [mid, S(mid, -R * 1.1)], 'rgba(90,100,130,.55)', 2, [5, 5]); pen.arrow(g, ...mid, ...e, C.green, aw); }
          if (inside) { const v = small ? '' : ` ${num(60 * art(s))} N`, d = small ? 7 : 12, z = small ? 13 : fs, lx = S(P(.95 - L / 2), off), nx = S(P(.95 - L / 2), -off); pen.chip(g, '원심력' + v, lx[0] - d, lx[1], z, {al: 'right', c: FI}); pen.chip(g, '바닥' + v, nx[0] + d, nx[1], z, {al: 'left', c: PUSH, W: w}); }
        }
        if (ui.drop) {
          const at = z => { const p = D.at(z)[inside ? 'rot' : 'out']; return [x + p[0] * R, y - p[1] * R]; }, r = small ? 5 : 9;
          pen.line(g, Array.from({length: 31}, (_, j) => at(D.t * j / 30)), 'rgba(194,58,43,.25)', small ? 2.5 : 4);
          pen.line(g, Array.from({length: 31}, (_, j) => at(t * j / 30)), C.red, small ? 2.5 : 4);
          for (let j = 1; j < 5; j++) if (D.t * j / 5 < t) pen.ball(g, ...at(D.t * j / 5), r * .75, C.red, .45);
          const p = at(t);
          pen.ball(g, ...(u < 0 && !still && !inside ? [x + R * R0 * cos(q), y + R * R0 * sin(q)] : p), r, C.red);
        }
        if (ui.ways) {
          const o = [x, y + R * R0], r = small ? 5 : 9, dir = [[[o, [x, y + R * .98]], '가', [x - R * .2, y + R * .86]], [[o, [x + R * .67, y + R * R0]], '나', [x + R * .5, y + R * (R0 - .1)]], [Array.from({length: 21}, (_, j) => [x + R * R0 * sin(j * .045), y + R * R0 * cos(j * .045)]), '다', [x + R * .5, y + R * .42]]];
          dir.forEach(([L, t2, l], j) => { const on = ui.ways === 2; if (on && j !== 1) return; pen.line(g, L, on ? C.red : ['#7b5a2e', C.red, '#1f7f4c'][j], small ? 2.6 : 4, [7, 5]); if (on) return; pen.dot(g, l[0], l[1], small ? 10 : 15, '#fff'); pen.text(g, t2, l[0], l[1] + .5, fs, {halo: 0, w: 600, c: ['#7b5a2e', C.red, '#1f7f4c'][j]}); });
          const z = ui.ways === 2 ? clamp(mem.d - .3, 0, D.t) / D.t * sqrt(1 - R0 * R0) : 0;
          pen.ball(g, o[0] + R * z, o[1], r, C.red);
        }
        if (G.two) pen.chip(g, inside ? (small ? '안에서 보면' : '안에서 본 모습') : (small ? '밖에서 보면' : '밖에서 본 모습'), x, A.y0 + (small ? 11 : 8), fs, {c: inside ? FI : C.blue, W: w});
      }
      if (ui.k) for (const q of spin.knobs(m)) pen.knob(g, q.x, q.y, MASS, -.5, m.hot === q.id || m.hold === q.id, small ? 11 : 13);
      if (!small && !ui.two && !ui.empty) pen.text(g, '사람은 크게 그렸어요', G.x[0] + R * 1.2, A.y0 + 20, 14, {al: 'left', c: C.soft, halo: 3});
    },
  };

  Flow.add('A1-15', {parts: [ride, lift, spin]});
})();
