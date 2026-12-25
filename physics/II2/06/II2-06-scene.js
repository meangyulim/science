/* II2-06 직류 전동기: 자석 사이의 코일을 입체로 보며 힘, 돌림힘, 정류자를 차례로 본다. 계산은 II2-06-model.js.
   좌표는 모형과 같다: x 오른쪽, y 위, z 보는 사람 쪽. 자석 0.5 T, 변의 길이 0.1 m, 두 변 사이 8 cm.
   입체는 캔버스에 직접 원근으로 그린다. 작은 조각으로 나눠 먼 것부터 칠한다 */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.II2_06;
  const {min, max, abs, round, PI, sin, cos, sqrt, hypot, sign, exp, atan2, ceil} = Math, TAU = PI * 2, RAD = PI / 180;
  const CUR = '#e0a000', CURT = '#8a5f00', FOR = C.plum, TURN = C.green, FAST = C.blue, RING = C.orange, RINGT = C.orangeT, SET = '#46596a';
  const B0 = .5, LEN = .1, WID = 8;
  /* 물체의 크기 */
  const R = 1.6, HL = 1.7, RC = .5, ZC = 2.62, ZA = 2.4, ZB = 2.92, BW = .34, WX = 1.4, GY = -2.3, BY = GY + .4, X0 = 2.55, X1 = 3.6, MH = 1.55, MZ = 1.95;

  /* 전류가 (−)이면 전지를 뒤집은 것, mag 1 이면 자석을 뒤집은 것 */
  const opt = s => ({commutator: !s.com, battery: s.I < 0 ? -1 : 1, field: s.mag ? -1 : 1});
  const way = s => (s.I < 0 ? -1 : 1) * (s.mag ? -1 : 1);   // 정류자가 있을 때 도는 쪽(+1 시계)
  const F = s => B0 * abs(s.I) * LEN, W1 = M.terminalOmega(1) / 6;
  const arm = th => WID * abs(cos(th * RAD));
  const tq = s => M.state(s.th, opt(s)).torque * F(s) * WID / 100;
  const spin = s => (s.com ? 0 : way(s) * W1 * abs(s.I));

  /* ── 원근 ── */
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const shade = (c, k) => { const [r, g, b] = hex(c), f = v => round(k > 1 ? mix(v, 255, min(1, k - 1)) : v * k); return `rgb(${f(r)},${f(g)},${f(b)})`; };
  const LIGHT = [-.36, .8, .48];
  const lit = n => .74 + .36 * max(-.35, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
  const D = 16, T0 = [0, 0, .25];
  const basis = (az, el) => {
    const a = az * RAD, e = el * RAD, d = [cos(e) * sin(a), sin(e), cos(e) * cos(a)];
    return {d, r: [cos(a), 0, -sin(a)], u: [-sin(e) * sin(a), cos(e), -sin(e) * cos(a)], eye: T0.map((t, i) => t + D * d[i])};
  };
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /* 어느 쪽에서 보아도 화면 안에 들어오게 하는 배율: 높이만 각에 맞춘다 */
  const CORNER = [[-3.7, GY, 3.3], [3.7, GY, 3.3], [-3.7, GY, -2.7], [3.7, GY, -2.7], [-3.6, MH, -MZ], [3.6, MH, -MZ], [-3.6, MH, MZ], [3.6, MH, MZ], [0, 2.8, 0]];
  const fits = {};
  const fit = el => fits[round(el)] || (fits[round(el)] = (() => {
    let a = -9, b = 9, c = 0;
    for (const az of [0, 14, 28]) for (const p of CORNER) {
      const q = basis(az, el), v = p.map((t, i) => t - T0[i]), z = D / (D - dot3(v, q.d)), y = dot3(v, q.u) * z;
      a = max(a, y);
      b = min(b, y);
      c = max(c, abs(dot3(v, q.r) * z));
    }
    return {top: a, bot: b, wide: c};
  })());

  const make = (g, m) => {
    const {w, h, A, small} = m, q = m.mem, z = fit(q.el), side = small ? 0 : m.ui.bt === 0 ? 0 : 104, y0 = A.y0 + (m.ui.arm ? 18 : small ? 2 : 6), y1 = h - (small ? 4 : 12), W = w - A.x0 - side;
    const k = min((y1 - y0) / (z.top - z.bot), W / (z.wide * 2 + .3)) * (1 - .1 * abs(sin(q.az * RAD))), cx = A.x0 + W / 2, cy = (y0 + y1) / 2 + (z.top + z.bot) / 2 * k, b = basis(q.az, q.el), list = [];
    const P = p => { const v = [p[0] - T0[0], p[1] - T0[1], p[2] - T0[2]], Z = D - dot3(v, b.d), s = D / Z * k; return [cx + dot3(v, b.r) * s, cy - dot3(v, b.u) * s, s, Z]; };
    const O = {k, cx, cy, P, b, list};
    O.put = (z, f) => list.push([z, f]);
    O.flush = () => { list.sort((a, b) => b[0] - a[0]); for (const [, f] of list) f(); list.length = 0; };
    O.face = (p, c) => { const s = p.map(P); pen.area(g, s, c); g.strokeStyle = c; g.lineWidth = .8; g.lineJoin = 'round'; g.stroke(); };
    /* 면: 밖을 보는 쪽 n 이 눈을 향할 때만 그린다 */
    O.see = (p, n) => n[0] * (b.eye[0] - p[0]) + n[1] * (b.eye[1] - p[1]) + n[2] * (b.eye[2] - p[2]) > 0;
    /* 자석 뒤에 가려졌는가 */
    O.hid = p => [-1, 1].some(d => {
      let a = 0, c = 1;
      const lo = [d < 0 ? -X1 : X0, GY, -MZ], hi = [d < 0 ? -X0 : X1, MH, MZ];
      for (let i = 0; i < 3; i++) {
        const v = b.eye[i] - p[i];
        if (abs(v) < 1e-9) { if (p[i] < lo[i] || p[i] > hi[i]) return false; continue; }
        const u = (lo[i] - p[i]) / v, w = (hi[i] - p[i]) / v;
        a = max(a, min(u, w));
        c = min(c, max(u, w));
      }
      return a < c - 1e-6;
    });
    O.mean = p => p.reduce((a, t) => a + P(t)[3], 0) / p.length;
    O.quad = (p, n, c, dz = 0) => { if (O.see(p[0], n)) O.put(O.mean(p) + dz, () => O.face(p, shade(c, lit(n)))); };
    /* 상자의 보이는 면. now 이면 바로 칠한다 */
    O.box = (x0, x1, y0, y1, z0, z1, c, now) => {
      const f = [
        [[[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [-1, 0, 0]], [[[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0]],
        [[[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]], [[[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0]],
        [[[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1]], [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]],
      ];
      for (const [p, n] of f) if (now) { if (O.see(p[0], n)) O.face(p, shade(c, lit(n))); } else O.quad(p, n, c);
    };
    /* 둥근 막대: 짧게 나눠 담는다 */
    O.rod = (a, c, r, col, dz = 0) => {
      const L = hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = max(1, ceil(L / .4)), at = i => a.map((t, j) => mix(t, c[j], i / n));
      for (let i = 0; i < n; i++) {
        const p = at(i), e = at(i + 1), s = P(p), t = P(e), W = r * (s[2] + t[2]);
        O.put((s[3] + t[3]) / 2 + dz, () => {
          pen.line(g, [s, t], shade(col, .86), W);
          /* 빛나는 줄은 이웃 조각의 둥근 끝에 끊기지 않게 조금 길게 긋는다 */
          const l = hypot(t[0] - s[0], t[1] - s[1]) || 1, ex = (t[0] - s[0]) / l * W * .5, ey = (t[1] - s[1]) / l * W * .5;
          g.lineCap = 'butt';
          g.beginPath();
          g.moveTo(s[0] - W * .1 - ex, s[1] - W * .16 - ey);
          g.lineTo(t[0] - W * .1 + ex, t[1] - W * .16 + ey);
          g.strokeStyle = shade(col, 1.22);
          g.lineWidth = W * .4;
          g.stroke();
        });
      }
    };
    /* 면에 적는 글자: 가운데 c, 오른쪽 u, 위 v 방향 */
    O.word = (t, c, u, v, size, col) => {
      const p = P(c), a = P(c.map((x, i) => x + u[i] * .1)), d = P(c.map((x, i) => x + v[i] * .1));
      g.save();
      g.transform((a[0] - p[0]) / 10, (a[1] - p[1]) / 10, -(d[0] - p[0]) / 10, -(d[1] - p[1]) / 10, p[0], p[1]);
      pen.text(g, t, 0, 0, size * 100, {c: col, w: 700, halo: 0});
      g.restore();
    };
    return O;
  };
  const mixc = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => round(mix(v, y[i], k)).toString(16).padStart(2, '0')).join(''); };

  /* ── 물체 ── */
  const turnXY = (p, th) => { const c = cos(th * RAD), s = sin(th * RAD); return [p[0] * c + p[1] * s, -p[0] * s + p[1] * c, p[2]]; };
  const pathC = com => (com
    ? [[-RC, 0, ZA], [-RC + .04, 0, ZA - .14], [-RC + .04, 0, HL], [-R, 0, HL], [-R, 0, -HL], [R, 0, -HL], [R, 0, HL], [.27, 0, HL], [.27, 0, ZB - .14], [RC, 0, ZB]]
    : [[-RC, 0, ZC], [-RC + .04, 0, ZC - .3], [-RC + .04, 0, HL], [-R, 0, HL], [-R, 0, -HL], [R, 0, -HL], [R, 0, HL], [RC - .04, 0, HL], [RC - .04, 0, ZC - .3], [RC, 0, ZC]]);
  const wires = com => { const l = com ? ZA : ZC, r = com ? ZB : ZC; return {l: [[-RC - BW, 0, l], [-WX, 0, l], [-WX, BY, l], [-WX, BY, ZC], [-.92, BY, ZC]], r: [[RC + BW, 0, r], [WX, 0, r], [WX, BY, r], [WX, BY, ZC], [.92, BY, ZC]]}; };
  const track = p => { const c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2])); return {p, c, L: c[c.length - 1]}; };
  const TR = [0, 1].map(k => { const w = wires(k); return {E: track([[-RC, 0, k ? ZA : ZC], ...w.l, ...w.r.slice().reverse(), [RC, 0, k ? ZB : ZC]]), C: track(pathC(k))}; });
  const along = (t, s) => { let i = 1; while (i < t.c.length - 1 && t.c[i] < s) i++; const u = (s - t.c[i - 1]) / (t.c[i] - t.c[i - 1]); return t.p[i - 1].map((v, j) => mix(v, t.p[i][j], u)); };

  /* 지금 전류: 세기(1 = 1 A)와 코일 · 바깥 길에서의 방향 */
  const live = m => {
    const {s, ui, mem: q} = m;
    if (ui.off) return {...M.state(s.th, opt(s)), coil: 0, a: 0, b: 0, forceA: 0, torque: 0, flowing: false, I: 0, ext: 0};
    if (ui.gen) {
      const z = M.state(s.th, {}), v = (q.om || 0) / 200 * abs(cos(s.th * RAD)), d = -sign(v);
      return {...z, coil: z.coil * d, a: z.a * d, b: z.b * d, I: min(2.2, abs(v)), ext: d, forceA: 0, torque: 0, flowing: abs(v) > .02 && z.flowing};
    }
    const z = M.state(s.th, opt(s));
    return abs(s.I) < .01 ? {...z, coil: 0, a: 0, b: 0, forceA: 0, torque: 0, flowing: false, I: 0, ext: 0} : {...z, I: abs(s.I), ext: opt(s).battery};
  };

  const bulb = (g, x, y, r, b) => {
    if (b > .01) {
      const G = r * (1.7 + 2.6 * b), s = g.createRadialGradient(x, y, r * .3, x, y, G);
      s.addColorStop(0, `rgba(255,206,64,${.3 + .6 * b})`);
      s.addColorStop(1, 'rgba(255,220,110,0)');
      pen.dot(g, x, y, G, s);
    }
    pen.box(g, x - r * .5, y + r * .7, r, r * .8, r * .14, '#8794a0');
    const s = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r);
    s.addColorStop(0, '#fff');
    s.addColorStop(1, `rgb(255,${round(mix(246, 214, b))},${round(mix(226, 96, b))})`);
    pen.dot(g, x, y, r, s);
    g.strokeStyle = '#8794a0';
    g.lineWidth = 2;
    g.stroke();
    pen.line(g, Array.from({length: 21}, (_, i) => [x + sin(i / 20 * PI * 5) * r * .24, y + r * .7 - i / 20 * r * .9]), b > .03 ? '#e0761a' : '#7b8792', 2);
  };
  /* 흰 테두리를 두른 화살표 */
  const arrow = (g, x1, y1, x2, y2, c, w) => {
    const L = hypot(x2 - x1, y2 - y1);
    if (L < 3) return;
    const a = atan2(y2 - y1, x2 - x1), H = min(L * .7, w * 2.3), q = w * 1.3, u = w / 2, X = (l, t) => [x1 + cos(a) * l - sin(a) * t, y1 + sin(a) * l + cos(a) * t];
    const p = [X(0, -u), X(L - H, -u), X(L - H, -q), X(L, 0), X(L - H, q), X(L - H, u), X(0, u)];
    pen.line(g, [...p, p[0]], 'rgba(255,255,255,.95)', max(3, w * .5));
    pen.area(g, p, c);
  };
  /* 앞으로 나오는(⊙) · 뒤로 들어가는(⊗) 전류 표시 */
  const mark = (g, x, y, r, v, c) => {
    pen.dot(g, x, y, r, '#fff');
    g.strokeStyle = c;
    g.lineWidth = r * .24;
    g.stroke();
    if (v > 0) pen.dot(g, x, y, r * .36, c);
    else if (v < 0) for (const d of [-1, 1]) pen.line(g, [[x - r * .42, y - r * .42 * d], [x + r * .42, y + r * .42 * d]], c, r * .24);
  };
  const button = (g, t, k, on, px) => {
    g.save();
    g.shadowColor = 'rgba(50,40,90,.2)';
    g.shadowBlur = 5;
    g.shadowOffsetY = 1.5;
    pen.box(g, k.x - k.w, k.y - k.h + 1.5, k.w * 2, k.h * 2 - 3, 7, on ? C.ink : '#fff');
    g.restore();
    pen.text(g, t, k.x, k.y + .5, px, {c: on ? '#fff' : C.ink, w: 600, halo: 0});
  };
  const VIEW = [['비스듬히', 14, 24], ['정면', 0, 0], ['위', 0, 74]];
  /* 화면 속 단추: 보는 쪽은 늘, 나머지는 마음대로 바꿔 볼 때 */
  const buttons = m => {
    const {w, A, small, ui, mem: q} = m, out = [], W = small ? 31 : 44, H = small ? 13.5 : 16, y0 = A.y0 + (small ? 14 : 16);
    if (ui.bt === 0) return out;
    if (!small || ui.free || ui.look) VIEW.forEach(([t, a, e], i) => out.push({id: 'v' + i, t, x: small ? W + 5 : w - W - 16, y: y0 + i * H * 2, w: W, h: H, on: q.to ? q.to[0] === a && q.to[1] === e : abs(q.az - a) < 1 && abs(q.el - e) < 1}));
    const right = small ? w - W - 5 : w - W - 16, y1 = small ? y0 : y0 + 3.6 * H * 2, add = (id, t, on, i) => out.push({id, t, x: right, y: y1 + i * H * 2, w: W, h: H, on});
    if (ui.free) {
      add('stop', q.stop ? '돌리기' : '멈추기', !!q.stop, 0);
      add('slow', '천천히', !!q.slow, 1);
      add('elec', small ? '전자' : '전자 보기', !!q.elec, 2);
      add('force', '힘', !q.noF, 3);
      add('field', '자기장', !q.noB, 4);
    } else if (ui.elec) add('elec', small ? '전자' : '전자 보기', !!q.elec, 0);
    if (q.stuck && ui.free) out.push({id: 'push', t: '살짝 밀기', x: q.O ? q.O.cx : w / 2, y: m.h - (small ? 18 : 30), w: small ? 42 : 54, h: small ? 15 : 19, on: true});
    return out;
  };

  /* 작은 그래프 */
  const bars = (g, w, h, v, me, c, names) => {
    const z = h / 2, hi = max(...v.map(abs), 1e-9), W = w - 12, bw = min(30, W / v.length * .5);
    pen.line(g, [[4, z], [w - 4, z]], C.line, 1.8);
    v.forEach((k, i) => { const x = 6 + W * (i + .5) / v.length, y = (z - 6) * k / hi; pen.box(g, x - bw / 2, min(z, z - y), bw, max(2, abs(y)), 3, i === me ? c : '#cfd8df'); });
  };
  const N = {
    I: {i: 1, at: [0, 0], n: '전류', u: 'A', d: 1, min: -2, max: 2, step: .1, x0: -2, c: CUR, t: CURT, tag: s => (s.I < -.01 ? '전지 뒤집음' : abs(s.I) < .01 ? '끊김' : abs(s.I - 1) < .01 ? '' : times(s.I))},
    mag: {i: 1, at: [0, 1], n: '자석', opts: ['그대로', '뒤집기'], c: SET},
    F: {
      at: [1, 0], n: '한 변이 받는 힘', u: 'N', d: 3, c: FOR, f: s => F(s) * way(s), fmt: x => num(abs(x), 3), e: s => `0.5 T × ${tint(CURT, num(abs(s.I), 1) + ' A')} ×\u00a00.1\u00a0m`,
      tag: s => (abs(s.I) < .01 ? '' : way(s) > 0 ? '왼쪽 변 ↑' : '왼쪽 변 ↓'), pic: (g, w, h, m) => (m.act === 'mag' ? bars(g, w, h, [0, 1].map(mag => way({...m.s, mag})), m.s.mag, FOR) : m.act === 'com' ? bars(g, w, h, [way(m.s), way(m.s)], m.s.com, FOR) : bend(g, w, h, m, s => F(s) * way(s), FOR)),
    },
    com: {i: 1, at: [1, 1], n: '코일 끝의 고리', opts: ['정류자', '통짜 고리'], c: RING, t: RINGT},
    tq: {
      at: [2, .5], n: '코일의 돌림힘', u: '×10⁻³ N·m', d: 1, c: TURN, f: s => tq(s) * 1e3, fmt: x => num(abs(x), 1),
      e: s => (abs(s.I) < .01 ? '전류가 없어요' : M.state(s.th, opt(s)).flowing ? `${tint(FOR, num(F(s), 3) + ' N')} × 두 힘 사이 ${num(arm(s.th), 1)}\u00a0cm` : '틈이라 전류가 끊겼어요'),
      tag: () => '', pic: (g, w, h, m) => { if (!m.ui.blank) round360(g, w, h, m); },
    },
    w: {
      at: [3, .5], n: '코일이 도는 빠르기', u: '바퀴/분', c: FAST, f: spin, fmt: x => num(abs(x), 1), e: s => (abs(s.I) < .01 ? '전류가 없어요' : s.com ? '흔들리다가 멈춰요' : `한 바퀴에 ${num(60 / abs(spin(s)), 1)}초`),
      tag: s => (s.com || abs(s.I) < .01 ? '멈춤' : spin(s) > 0 ? '시계 방향' : '반시계 방향'),
      pic: (g, w, h, m) => (m.act === 'mag' ? bars(g, w, h, [0, 1].map(mag => spin({...m.s, mag})), m.s.mag, FAST) : m.act === 'com' ? bars(g, w, h, [0, 1].map(com => spin({...m.s, com})), m.s.com, FAST) : bend(g, w, h, m, spin, FAST)),
    },
  };
  /* 전류에 따른 곧은 선. 가운데가 0 A */
  function bend(g, w, h, m, f, c) {
    const X = v => 7 + (w - 14) * (v + 2) / 4, hi = abs(f({...m.s, I: 2})) * 1.12 || 1, Y = v => h / 2 - (h / 2 - 6) * v / hi, at = f(m.s), b = f({...m.s, I: m.b.I});
    pen.line(g, [[X(0), 4], [X(0), h - 4]], C.line, 1.6);
    pen.line(g, [[5, Y(0)], [w - 5, Y(0)]], C.line, 1.6);
    pen.line(g, [[X(-2), Y(f({...m.s, I: -2}))], [X(2), Y(f({...m.s, I: 2}))]], c, 3);
    pen.line(g, [[X(m.s.I), Y(at)], [X(m.s.I), Y(0)]], c, 1.2, [3, 3]);
    if (abs(m.b.I - m.s.I) > 1e-6) { pen.dot(g, X(m.b.I), Y(b), 4.2, '#fff'); g.strokeStyle = '#7c8893'; g.lineWidth = 2; g.stroke(); }
    pen.dot(g, X(m.s.I), Y(at), 7, '#fff');
    pen.dot(g, X(m.s.I), Y(at), 5.2, c);
  }
  /* 한 바퀴 도는 동안의 돌림힘: 굵은 선은 지금, 점선은 고리를 바꿨을 때 */
  function round360(g, w, h, m) {
    const o = opt(m.s), X = d => 6 + (w - 12) * d / 360, Y = v => h / 2 - (h / 2 - 7) * v * min(1, abs(m.s.I) / 2);
    if (o.commutator) for (const d of [90, 270]) { g.fillStyle = 'rgba(194,58,43,.16)'; g.fillRect(X(d - M.GAP_DEG), 3, X(M.GAP_DEG * 2) - X(0), h - 6); }
    pen.line(g, [[5, h / 2], [w - 5, h / 2]], C.line, 1.8);
    const go = (p, c, W, dash) => { const a = []; for (let d = 0; d <= 360; d += 3) a.push([X(d), Y(M.state(d, p).torque)]); pen.line(g, a, c, W, dash); };
    go({...o, commutator: !o.commutator}, C.mute, 1.5, [3, 4]);
    go(o, TURN, 2.8);
    const t = M.wrap360(m.s.th), y = Y(M.state(t, o).torque);
    pen.dot(g, X(t), y, 6.6, '#fff');
    pen.dot(g, X(t), y, 5, TURN);
  }

  /* 넓은 화면에서 글 아래 빈 자리에 크게 그리는 돌림힘 그래프 */
  const chart = (g, m, h) => {
    const {x, y, w} = m.say, y0 = y + 34, y1 = min(h - 34, y0 + 118), W = min(w, 330), o = opt(m.s);
    if (y1 - y0 < 62) return;
    const X = d => x + W * d / 360, Y = v => (y0 + y1) / 2 - (y1 - y0) / 2 * v, soft = {c: C.soft, w: 500, halo: 0};
    const t = pen.text(g, '돌림힘', x, y0 - 17, 15, {al: 'left', c: TURN, w: 600, halo: 0});
    pen.text(g, `점선: ${o.commutator ? '통짜 고리일 때' : '정류자일 때'}`, x + W, y0 - 17, 13, {...soft, al: 'right'});
    pen.text(g, '위쪽이 시계 방향', x + t + 10, y0 - 17, 13, {...soft, al: 'left'});
    if (o.commutator) for (const d of [90, 270]) { g.fillStyle = 'rgba(194,58,43,.15)'; g.fillRect(X(d - M.GAP_DEG), y0 - 3, X(M.GAP_DEG * 2) - X(0), y1 - y0 + 6); }
    for (const d of [0, 90, 180, 270, 360]) { pen.line(g, [[X(d), y0 - 3], [X(d), y1 + 3]], 'rgba(120,130,150,.25)', 1.2); pen.text(g, d + '°', X(d), y1 + 15, 13, {...soft, al: d === 0 ? 'left' : d === 360 ? 'right' : 'center'}); }
    pen.line(g, [[X(0), Y(0)], [X(360), Y(0)]], '#9aa7b2', 1.8);
    const go = (p, c, u, dash) => { const a = []; for (let d = 0; d <= 360; d += 2) a.push([X(d), Y(M.state(d, p).torque * min(1, abs(m.s.I) / 2))]); pen.line(g, a, c, u, dash); };
    go({...o, commutator: !o.commutator}, C.mute, 1.8, [4, 5]);
    go(o, TURN, 3.4);
    const a = M.wrap360(m.s.th), v = Y(M.state(a, o).torque * min(1, abs(m.s.I) / 2));
    pen.line(g, [[X(a), v], [X(a), Y(0)]], TURN, 1.4, [3, 3]);
    pen.dot(g, X(a), v, 8, '#fff');
    pen.dot(g, X(a), v, 6, TURN);
  };

  const S = (o = {}) => ({I: 1, mag: 0, com: 0, ...o});
  const road = s => {
    const p = M.pathSteps(s.th, opt(s));
    if (!p) return '지금은 정류자의 틈이 브러시를 지나는 중이라 전류가 끊겼어요. 돌던 코일은 관성으로 지나가요.';
    return `지금은 ${p.map(z => z.text.replace(/ [⊙⊗]/, '')).join(' → ')}의 차례로 흘러요.`;
  };
  const motor = {
    k: '전동기', nick: '직류 전동기', s: S({th: 20}), b: S({th: 20}), act: 'I', cols: '1.02fr 1.12fr 1.2fr 1.16fr', n: N,
    l: [['I', 'F', '셀수록 세게'], ['mag', 'F'], ['F', 'tq', '두 변이 반대로'], ['com', 'tq'], ['tq', 'w', '늘 같은 쪽이면 빨라져요']],
    enter(m, st) {
      const q = m.mem, ui = st.ui || {}, c = ui.cam || [14, 24];
      if (q.az == null) { q.az = c[0]; q.el = c[1]; }
      q.to = c;
      Object.assign(q, {om: ui.om || 0, stop: 0, slow: 0, elec: 0, noF: 0, noB: 0, stuck: 0, still: 0, up: 0, lit: 0, cE: q.cE || 0, cC: q.cC || 0, bt: q.bt == null ? 0 : q.bt});
      if (st.th != null) m.s.th = st.th;
    },
    claim(m) {
      const {s, mem: q} = m;
      if (abs(s.I) < .01) return '전류가 없으면<br>힘도 없어서 멈춰요';
      if (s.com) return q.stuck ? '정류자가 없으니<br>코일이 선 채로 멈췄어요' : '90°를 넘을 때마다<br>코일이 되돌아와요';
      if (q.stuck) return '이 자리는 돌림힘이 0이라<br>혼자 출발하지 못해요';
      if (q.stop || m.hold === 'a' || m.hold === 'b') return '잡고 있어도 전류가 흐르고<br>두 변은 힘을 받아요';
      if (s.I < 0 && s.mag) return '둘 다 뒤집으면<br>다시 시계 방향이에요';
      if (s.I < 0) return '전지를 뒤집으니<br>반대쪽으로 돌아요';
      if (s.mag) return '자석을 뒤집으니<br>반대쪽으로 돌아요';
      return abs(s.I - 1) < .01 ? '정류자 덕분에<br>한쪽으로 계속 돌아요' : `전류가 ${times(s.I)}가 되면<br>힘도 빠르기도 ${times(s.I)}예요`;
    },
    steps: [
      {
        k: '예상', h: '스위치를 닫으면<br>코일은 어떻게 될까요?', p: '자석 사이에 구리 코일이 있고, 코일은 축을 따라 돌 수 있어요. 화면을 끌면 둘러볼 수 있어요.',
        s: S(), th: 20, show: [], ui: {off: 1, name: 1}, ask: ['자석에 달라붙어요', '한쪽으로 계속 돌아요', '파르르 떨기만 해요'], ok: 1,
        a: {
          h: '한쪽으로 계속 돌아요.<br>이것이 전동기예요', show: ['w'], ui: {run: 1},
          p: ['구리는 자석에 붙지 않아요. 그런데 전류가 흐르자 코일이 한쪽으로 돌기 시작했어요.', '맞아요. 자석도 전지도 가만히 있는데 코일만 계속 돌아요. 노란 점은 전류예요.', '떨기만 하지 않고 한쪽으로 계속 돌아요. 그러려면 숨은 장치가 하나 필요해요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '힘', h: '전류가 흐르는 두 변이<br>서로 반대로 밀려요', p: '왼쪽 변은 위로, 오른쪽 변은 아래로 밀려요. 오른손의 네 손가락을 자기장(N → S)에, 엄지를 전류에 맞추면 손바닥이 향하는 쪽이 힘의 방향이에요.',
        s: S(), th: 0, show: ['F'], lit: ['I', 'F'], ui: {F: 1, B: 1, sym: 1, tri: 1, cam: [14, 24]},
      },
      {
        k: '돌림힘', h: '코일을 천천히 돌려 보세요.<br>돌리는 힘은 언제 사라질까요?', p: '흰 동그라미를 잡고 돌리면 돼요. 두 힘 사이의 거리를 보세요.',
        s: S({com: 1}), th: 20, show: ['F', 'tq'], lit: ['F', 'tq'], fix: 1, ui: {F: 1, sym: 1, arm: 1, k: 1, hint: 1, blank: 1, cam: [0, 0]}, need: m => m.mem.up > .25,
        a: {h: '코일이 똑바로 서면<br>돌리는 힘이 0이에요', p: '두 힘의 크기는 그대로예요. 하지만 한 직선 위에서 서로 반대로 당기니 돌리지 못해요. 누워 있는 0°와 180°에서는 두 힘 사이가 가장 멀어 제일 세게 돌려요.', show: ['F', 'tq'], ui: {F: 1, sym: 1, arm: 1, k: 1, chart: 1, cam: [0, 0]}},
      },
      {
        k: '멈춤', h: '이대로 놓아두면<br>흔들리다가 멈춰요', p: '선 자리(90°)를 넘으면 두 힘이 코일을 거꾸로 돌려요. 오른쪽으로 온 변도 여전히 위로 밀리기 때문이에요.',
        s: S({com: 1}), th: 0, show: ['F', 'tq', 'w'], lit: ['com', 'tq', 'w'], fix: 1, ui: {F: 1, sym: 1, run: 1, turn: 1, again: 1, chart: 1, cam: [10, 12]},
      },
      {
        k: '정류자', h: '반 바퀴마다 전류를 뒤집으면<br>계속 돌아요', p: '고리를 둘로 쪼갠 것이 정류자예요. 코일이 설 때마다 브러시에 닿는 조각이 바뀌어 코일 속 전류가 뒤집혀요. 그래서 왼쪽에 온 변은 늘 위로 밀려요.',
        s: S(), th: 40, show: ['F', 'tq', 'w'], lit: ['com', 'tq', 'w'], fix: ['com'], ui: {F: 1, sym: 1, run: 1, turn: 1, name2: 1, sp: .4, chart: 1, cam: [12, 26]},
      },
      {
        k: '전류의 길', h: '전지에서 나온 전류가<br>코일을 돌아 전지로 가요', p: ({s}) => `코일을 잡고 돌려 보세요. ${road(s)}`,
        s: S(), th: 0, show: ['F', 'tq', 'w'], lit: ['com', 'tq'], ui: {sym: 1, k: 1, name3: 1, elec: 1, look: 1, cam: [14, 34]},
      },
      {
        k: '전류 2배', h: '전류가 2배면<br>힘도 빠르기도 2배예요', p: '힘의 크기는 자석의 세기 × 전류 × 변의 길이예요. 흐린 화살표가 1 A일 때의 힘이에요. <b>F = BIL</b>',
        s: S({I: 2}), th: 20, lit: ['I', 'F', 'tq', 'w'], ui: {F: 1, sym: 1, run: 1, ghost: 1, sp: .6},
      },
      {
        k: '발전기', h: '거꾸로 코일을 돌려 주면<br>전류가 생겨요', p: '전지를 빼고 전구를 이었어요. 흰 동그라미를 잡고 돌려 보세요. 전동기는 전류로 돌고, 발전기는 돌려서 전류를 만들어요.',
        s: S(), th: 20, show: [], lit: [], fix: 1, ui: {gen: 1, k: 1, sym: 1, B: 1, om: 260, hint: 1, cam: [8, 16]},
      },
      {k: '바꿔 보기', free: 1, h: m => motor.claim(m), p: '전지나 자석을 누르면 뒤집혀요. 코일을 잡아 돌려놓을 수도, 화면을 끌어 둘러볼 수도 있어요. 진짜 전동기는 훨씬 빨리 돌아요. <b>F = BIL</b>', s: S(), th: 20, ui: {free: 1, F: 1, B: 1, sym: 1, run: 1, k: 1, turn: 1, chart: 1}},
      {
        k: '문제', tasks: [
          {
            h: '자석은 그대로 두고<br>거꾸로 2배 빠르게 돌려 보세요', p: '지금은 1 A로 시계 방향으로 돌아요. 전류 막대를 0보다 왼쪽으로 끌면 전지가 뒤집혀요.',
            s: S(), th: 20, show: ['F'], fix: ['com'], ui: {F: 1, run: 1, sym: 1}, btn: '확인', ok: m => abs(m.s.I + 2) < .05 && !m.s.mag,
            yes: '맞았어요. 거꾸로 2 A예요', yp: '전류가 거꾸로 흐르면 두 변의 힘도 거꾸로예요. 전류가 2배면 F = BIL도 2배라 2배 빠르게 돌아요.',
            no: ({s}) => (s.mag ? '자석을 건드렸어요. 자석은 그대로 두고 전류로만 해 보세요.' : s.I >= 0 ? '아직 거꾸로 돌지 않아요. 힘의 방향을 바꾸려면 전류가 어느 쪽으로 흘러야 할까요?' : '도는 쪽은 맞았어요. 빠르기가 2배가 되려면 전류는 몇 배여야 할까요?'),
          },
          {
            h: '전지도 자석도 뒤집으면<br>어느 쪽으로 돌까요?', p: '지금은 시계 방향으로 돌고 있어요.',
            s: S(), th: 20, fix: 1, show: ['F'], ui: {F: 1, run: 1, sym: 1}, ask: ['시계 방향', '반시계 방향', '돌지 않아요'], ok: 0, then: m => m.set({I: -1, mag: 1}),
            yes: '맞았어요. 그대로 시계 방향이에요', yp: '하나를 뒤집을 때마다 힘의 방향이 한 번씩 바뀌어요. 두 번 바뀌니까 원래대로예요.',
            why: ['', '하나만 뒤집었을 때의 답이에요. 하나를 더 뒤집으면 힘은 어떻게 될까요?', '전류도 자기장도 그대로 있어요. 방향만 바뀌었을 뿐 힘은 여전히 받아요.'],
          },
          {
            h: '코일이 서면 돌림힘이 0인데<br>왜 멈추지 않을까요?', p: '각이 90°일 때는 정류자의 틈에 브러시가 걸려서 전류도 잠깐 끊겨요.',
            s: S(), th: 90, fix: 1, show: [], ui: {sym: 1, cam: [0, 0], frz: 1}, ask: ['그 순간 자석이 끌어당겨서', '돌던 코일이 관성으로 지나가서', '전류가 가장 세져서'], ok: 1, after: {run: 1, F: 1, frz: 0, sp: .5}, then: m => { m.s.th = 60; m.mem.om = 130; },
            yes: '맞았어요. 관성으로 지나가요', yp: '전류가 흐른다고 해도 두 힘이 한 직선 위라 돌리지 못해요. 멈춰 있던 코일이라면 이 자리에서는 혼자 출발하지 못해요.',
            why: ['구리 코일은 자석에 끌리지 않아요. 힘은 전류가 흐를 때만 받아요.', '', '틈에 걸리면 전류가 흐르지 않아요. 돌고 있던 물체는 어떻게 될까요?'],
          },
          {
            h: '반 바퀴 돌아 오른쪽에 온<br>변 a의 전류는 어느 쪽일까요?', p: '변 a가 왼쪽에 있을 때는 앞으로 나오는 쪽이었어요. 정류자가 달려 있어요.',
            s: S(), th: 180, fix: 1, show: [], ui: {ab: 1, frz: 1, noc: 1, cam: [8, 14]}, ask: ['그대로 앞으로 나와요', '뒤로 들어가요', '흐르지 않아요'], ok: 1, after: {sym: 1, F: 1, noc: 0},
            yes: '맞았어요. 뒤로 들어가요', yp: '정류자가 전류를 뒤집어서, 어느 변이든 왼쪽에 오면 앞으로 나오고 오른쪽에 가면 뒤로 들어가요. 그래서 도는 쪽이 바뀌지 않아요.',
            why: ['전류가 그대로라면 변 a는 오른쪽에서도 위로 밀려 코일이 되돌아와요.', '', '전류가 끊기는 것은 코일이 서는 90°와 270° 근처뿐이에요.'],
          },
          {
            h: '선풍기의 날개를 손으로 돌리면<br>전선에는 무슨 일이 생길까요?', p: '전기를 꽂지 않은, 직류 전동기가 든 작은 선풍기예요.',
            s: S(), th: 20, fix: 1, show: [], lit: [], keep: 1, ui: {off: 1}, ask: ['아무 일도 없어요', '자석의 힘이 약해져요', '전류가 생겨요'], ok: 2, after: {off: 0, gen: 1, sym: 1, auto: 1},
            yes: '맞았어요. 발전기가 돼요', yp: '전동기와 발전기는 같은 장치예요. 전류를 넣으면 돌고, 돌려 주면 전류가 나와요. 에너지가 바뀌는 방향이 서로 반대예요.',
            why: ['자석 사이에서 코일이 움직이고 있어요. 이럴 때 코일에는 무엇이 생길까요?', '코일을 돌린다고 자석이 약해지지는 않아요.', ''],
          },
        ],
      },
    ],
    knobs(m) {
      const {ui, mem: q} = m, O = q.O, out = buttons(m).map(b => ({id: b.id, x: b.x, y: b.y, w: b.w, h: b.h}));
      if (!O) return out;
      if (ui.free) { const p = O.P([0, BY, ZC]); out.push({id: 'bat', x: p[0], y: p[1], w: O.k * .95, h: O.k * .42}); }
      if (ui.k) for (const id of ['a', 'b']) { const p = O.P(turnXY([id === 'a' ? -R : R, 0, HL], m.s.th)); out.push({id, x: p[0], y: p[1], w: m.small ? 24 : 27, h: m.small ? 24 : 27}); }
      if (ui.free) for (const d of [-1, 1]) { const c = O.P([d * (X0 + X1) / 2, -.4, MZ]); out.push({id: 'mag' + d, x: c[0], y: c[1], w: O.k * .6, h: O.k * 1.8}); }
      out.push({id: 'view', x: O.cx, y: O.cy, w: min(O.k * 4.2, m.w / 2), h: m.h});
      return out;
    },
    grab(m, id, p) {
      const q = m.mem;
      q.p = p;
      if (id === 'a' || id === 'b') { m.ui.hint = 0; q.om = 0; q.om2 = 0; q.stuck = 0; q.still = 0; }
      if (id[0] === 'v' && id !== 'view') q.to = VIEW[+id[1]].slice(1);
      if (id === 'view') q.to = null;
      if (id === 'stop') { q.stop = !q.stop; q.om = 0; q.stuck = 0; }
      if (id === 'slow') q.slow = !q.slow;
      if (id === 'elec') q.elec = !q.elec;
      if (id === 'force') q.noF = !q.noF;
      if (id === 'field') q.noB = !q.noB;
      if (id === 'push') { q.om = 80 * (m.s.com ? 1 : way(m.s)); q.stuck = 0; q.still = 0; q.stop = 0; }
      q.tap = id === 'bat' || id.startsWith('mag') ? 1 : 0;
    },
    drop(m, id) {
      const q = m.mem;
      if (q.tap && id === 'bat') m.set({I: -m.s.I || 1}, 'I');
      if (q.tap && id.startsWith('mag')) m.set({mag: 1 - m.s.mag}, 'mag');
      q.tap = 0;
      if ((id === 'a' || id === 'b') && m.ui.gen) q.om = q.om2 || 0;
    },
    pull(m, id, x, y) {
      const q = m.mem, O = q.O;
      if (id === 'view' || id === 'bat' || id.startsWith('mag')) {
        if (!q.v1) q.v1 = [x, y, q.az, q.el];
        if (hypot(x - q.v1[0], y - q.v1[1]) > 7) { q.tap = 0; q.to = null; }
        if (q.tap) return;
        q.az = q.v1[2] - (x - q.v1[0]) * .4;
        q.el = clamp(q.v1[3] + (y - q.v1[1]) * .35, -2, 84);
      } else if ((id === 'a' || id === 'b') && O) {
        /* 손가락에서 가장 가까운 각을 지금 각의 둘레에서 찾는다 */
        const x0 = id === 'a' ? -R : R;
        let best = 1e9, to = m.s.th;
        for (let d = -80; d <= 80; d += 1) { const p = O.P(turnXY([x0, 0, HL], m.s.th + d)), z = hypot(p[0] - x, p[1] - y) + abs(d) * .02; if (z < best) { best = z; to = m.s.th + d; } }
        m.s.th = M.wrap360(to);
        m.tw = null;
        m.dirty = true;
      }
    },
    tick(m, e) {
      const q = m.mem, {s, ui} = m, hand = m.hold === 'a' || m.hold === 'b';
      if (q.az == null) { q.az = 14; q.el = 24; }
      if (!m.hold || hand) q.v1 = null;
      if (q.to) {
        const f = still ? 1 : 1 - exp(-e * 6), d = ((q.to[0] - q.az) % 360 + 540) % 360 - 180;
        q.az += d * f;
        q.el += (q.to[1] - q.el) * f;
      }
      const o = opt(s), go = still ? 1 : 1 - exp(-e * 8);
      q.bt = mix(q.bt || 0, o.battery > 0 ? 0 : 1, go);
      q.mg = mix(q.mg || 0, o.field > 0 ? 0 : 1, go);
      if (!e) return;
      const sp = (ui.sp || 1) * (q.slow ? .3 : 1), th0 = q.th0 == null ? s.th : q.th0, moved = ((s.th - th0) % 360 + 540) % 360 - 180;
      if (hand) {
        q.om2 = mix(q.om2 || 0, clamp(moved / e, -900, 900), min(1, e * 12));
        if (ui.gen) q.om = q.om2;
        q.stuck = 0;
      } else if (ui.gen) {
        q.om = (q.om || 0) * exp(-e * .22);
        if (ui.auto) q.om = mix(q.om, 280, min(1, e * 2));
        s.th = M.wrap360(s.th + q.om * e);
      } else if (ui.run && !q.stop && !ui.off && !m.tw) {
        const n = M.step({theta: s.th, omega: q.om || 0}, e * sp, abs(s.I), o);
        s.th = n.theta;
        q.om = n.omega;
        q.still = abs(q.om) < 5 && abs(M.state(s.th, o).torque) < .06 ? (q.still || 0) + e : 0;
        if (q.still > .8) q.stuck = 1;
        if (abs(q.om) > 12) q.stuck = 0;
        if (ui.again && q.still > 2.2) { s.th = 0; q.om = 0; q.still = 0; q.stuck = 0; }
      } else q.om = 0;
      q.th0 = s.th;
      m.b.th = s.th;
      if (abs(cos(s.th * RAD)) < .07) q.up = (q.up || 0) + e;
      const z = live(m), v = 1.7 * z.I * (q.elec ? -1 : 1) * e * (ui.gen ? 1 : sp > .5 ? 1 : .7);
      if (z.flowing) { q.cE = (q.cE || 0) + v * z.ext; q.cC = (q.cC || 0) + v * z.coil; }
      q.lit = mix(q.lit || 0, ui.gen && z.flowing ? min(1, z.I * .75) : 0, min(1, e * 14));
      m.dirty = true;
    },
    draw(g, w, h, m) {
      const {s, ui, small, mem: q} = m, fs = m.fs, px = small ? 13 : 16;
      if (q.az == null) { q.az = 14; q.el = 24; }
      const O = q.O = make(g, m), {P, k, b} = O, th = s.th, o = opt(s), z = live(m), tr = TR[s.com ? 1 : 0], rot = p => turnXY(p, th), wr = wires(s.com), eye = b.eye;
      const force = ui.F && !q.noF, fieldOn = ui.B && !q.noB, zl = s.com ? ZA : ZC, zr = s.com ? ZB : ZC;
      pen.fade(g, 0, 0, w, h, '#e9e3f7', '#f8f6fd');
      /* 받침과 그림자 */
      {
        const p = [[-3.75, GY - .16, 0], [3.75, GY - .16, 0]].map(P);
        const s0 = g.createRadialGradient((p[0][0] + p[1][0]) / 2, p[0][1] + k * .3, k, (p[0][0] + p[1][0]) / 2, p[0][1] + k * .3, k * 5);
        s0.addColorStop(0, 'rgba(70,50,110,.2)');
        s0.addColorStop(1, 'rgba(70,50,110,0)');
        g.fillStyle = s0;
        g.fillRect(0, 0, w, h);
      }
      O.box(-3.75, 3.75, GY - .2, GY, -2.75, 3.25, '#f3dcc0', 1);
      const gnd = (p, a) => O.face(p.map(t => [t[0], GY + .005, t[2]]), `rgba(90,60,40,${a})`);
      for (const d of [-1, 1]) gnd([[d * X0 - .12, 0, -MZ], [d * X1 + .2, 0, -MZ], [d * X1 + .2, 0, MZ + .16], [d * X0 - .12, 0, MZ + .16]], .13);
      const cw = max(.09, abs(cos(th * RAD)) * R);
      gnd([[-cw + .1, 0, -HL], [cw + .1, 0, -HL], [cw + .1, 0, HL], [-cw + .1, 0, HL]], .11);
      gnd([[-.75, 0, ZC - .3], [.95, 0, ZC - .3], [.95, 0, ZC + .42], [-.75, 0, ZC + .42]], .16);

      /* 자석 둘: 눈이 어느 쪽에 있는지에 따라 코일보다 먼저 또는 나중에 */
      const NC = '#d8483d', SC = '#2f6fc4';
      const magnet = d => {
        const c = mixc(d < 0 ? NC : SC, d < 0 ? SC : NC, q.mg || 0), t = ((q.mg || 0) > .5) === (d < 0) ? 'S' : 'N', x0 = d < 0 ? -X1 : X0, x1 = d < 0 ? -X0 : X1, xc = (x0 + x1) / 2;
        O.box(x0, x1, GY, MH, -MZ, MZ, c, 1);
        if (O.see([xc, 0, MZ], [0, 0, 1])) O.word(t, [xc, .55, MZ], [1, 0, 0], [0, 1, 0], .72, '#fff');
        if (q.el > 40) O.word(t, [xc, MH, 0], [1, 0, 0], [0, 0, -1], .72, '#fff');
      };
      if (eye[0] >= -X0) magnet(-1);
      if (eye[0] <= X0) magnet(1);

      /* 뒤쪽 기둥 */
      const post = () => O.box(-.17, .17, GY, .2, -2.62, -2.3, '#9aa7b2', 1);
      if (eye[2] > -2.3) post();
      /* 코일 면 */
      O.face([[-R, 0, HL], [-R, 0, -HL], [R, 0, -HL], [R, 0, HL]].map(rot), 'rgba(217,122,60,.13)');
      if (fieldOn) {
        const d = o.field;
        for (const y of ui.tri ? [-1.05, 1.05] : [-1.05, 0, 1.05]) for (const zz of small ? [-1.2, 1.2] : [-1.35, 0, 1.35]) {
          for (let i = 0; i < 8; i++) {
            const u = P([-X0 + i * X0 / 4, y, zz]), v = P([-X0 + (i + 1) * X0 / 4, y, zz]);
            O.put((u[3] + v[3]) / 2, () => {
              const c = 'rgba(112,96,190,.6)';
              pen.line(g, [u, v], c, small ? 1.4 : 1.9);
              if (i === (d > 0 ? 6 : 1)) { const [e, f] = d > 0 ? [u, v] : [v, u], a = atan2(f[1] - e[1], f[0] - e[0]), r = small ? 7 : 11; pen.area(g, [[e[0] + cos(a) * r, e[1] + sin(a) * r], [e[0] - sin(a) * r * .45, e[1] + cos(a) * r * .45], [e[0] + sin(a) * r * .45, e[1] - cos(a) * r * .45]], 'rgba(112,96,190,.95)'); }
            });
          }
        }
      }
      /* 축, 코일, 정류자 */
      O.rod([0, 0, -2.7], [0, 0, ZC + .62], .085, '#a3b0ba');
      const line = (p, r, c) => { for (let i = 1; i < p.length; i++) O.rod(p[i - 1], p[i], r, c); };
      const cp = tr.C.p.map(rot), n = cp.length;
      line(cp.slice(3, 7), .105, '#cf7a40');
      line([cp[1], cp[2], cp[3]], .062, '#cf7a40');
      line([cp[6], cp[7], cp[8]], .062, '#cf7a40');
      const CA = '#e3823f', CB = '#f0c241';
      const drum = (z0, z1, a0, a1, c, r = RC, dz = -.12) => {
        const N0 = max(4, round((a1 - a0) / 16)), at = (a, r) => { const t = a * RAD; return [-r * cos(t), r * sin(t)]; };
        for (let i = 0; i < N0; i++) {
          const a = a0 + (a1 - a0) * i / N0, e = a0 + (a1 - a0) * (i + 1) / N0, [x0, y0] = at(a, r), [x1, y1] = at(e, r), [nx, ny] = at((a + e) / 2, 1);
          O.quad([[x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1]], [nx, ny, 0], c, -.02);
        }
        /* 앞뒤의 둥근 면은 한 장으로 */
        const ring = z => [...Array.from({length: N0 + 1}, (_, i) => [...at(a0 + (a1 - a0) * i / N0, r), z]), ...Array.from({length: N0 + 1}, (_, i) => [...at(a1 - (a1 - a0) * i / N0, .13), z])];
        O.quad(ring(z1), [0, 0, 1], c, dz);
        O.quad(ring(z0), [0, 0, -1], c, dz);
      };
      if (s.com) {
        drum(ZA - .15, ZA + .15, 0, 360, CA);
        drum(ZB - .15, ZB + .15, 0, 360, CB);
      } else {
        drum(ZC - .27, ZC + .27, 0, 360, '#59636d', RC * .86, .2);
        const G = M.GAP_DEG;
        drum(ZC - .31, ZC + .31, th - 90 + G, th + 90 - G, CA);
        drum(ZC - .31, ZC + .31, th + 90 + G, th + 270 - G, CB);
      }
      /* 브러시와 전선, 전지 */
      O.box(-RC - BW, -RC, -.15, .15, zl - .16, zl + .16, '#3f4a55');
      O.box(RC, RC + BW, -.15, .15, zr - .16, zr + .16, '#3f4a55');
      const plusR = o.battery > 0, wire = (p, plus) => line(p, .05, ui.gen ? '#6b7884' : plus ? '#c94a3d' : '#4a5661');
      wire(wr.l, !plusR);
      if (ui.off) {
        wire(wr.r.slice(0, 4), plusR);
        O.rod([WX, BY, ZC], [WX - .1, BY + .62, ZC], .06, '#8b99a5');
        for (const p of [[WX, BY, ZC], [.98, BY, ZC]]) { const c = P(p); O.put(c[3] - .1, () => pen.dot(g, c[0], c[1], .1 * c[2], '#5d6b78')); }
      } else wire(wr.r, plusR);
      if (ui.gen) {
        const c = P([0, BY + .28, ZC]);
        O.rod([-.92, BY, ZC], [-.1, BY, ZC], .05, '#6b7884');
        O.rod([.92, BY, ZC], [.1, BY, ZC], .05, '#6b7884');
        O.put(c[3] - .3, () => bulb(g, c[0], c[1], .36 * c[2], q.lit || 0));
      } else {
        /* 누워 있는 전지. 뒤집을 때는 제자리에서 반 바퀴 돈다 */
        const f = PI * (q.bt || 0), dx = cos(f), dz = sin(f), at = (l, r, t) => [l * dx - r * cos(t) * dz * 1, BY + r * sin(t), ZC + l * dz + r * cos(t) * dx];
        const cyl = (l0, l1, r, c, K = 14) => {
          for (let i = 0; i < K; i++) {
            const a = i / K * TAU, e = (i + 1) / K * TAU, t = (a + e) / 2;
            O.quad([at(l0, r, a), at(l0, r, e), at(l1, r, e), at(l1, r, a)], [-cos(t) * dz, sin(t), cos(t) * dx], c);
          }
          for (const [l, d] of [[l0, -1], [l1, 1]]) O.quad(Array.from({length: K}, (_, i) => at(l, r, i / K * TAU)), [d * dx, 0, d * dz], c, -.02);
        };
        cyl(-.78, .32, .36, '#4a5661');
        cyl(.32, .74, .362, '#d98a3a');
        cyl(.74, .9, .13, '#c3ccd3', 10);
      }
      /* 전류를 나타내는 점 */
      if (!ui.noc && !ui.off) {
        const col = q.elec ? '#2b86cf' : '#ffc21a', edge = q.elec ? '#174f80' : '#7d5200', sp = small ? .62 : .46;
        const beads = (t, c, f) => {
          const N0 = round(t.L / sp);
          for (let i = 0; i < N0; i++) {
            const a = ((i * t.L / N0 + c) % t.L + t.L) % t.L, p = P(f(along(t, a))), r = max(small ? 2.7 : 3.6, .072 * p[2]);
            O.put(p[3] - .2, () => { g.globalAlpha = z.flowing ? 1 : .35; pen.dot(g, p[0], p[1], r, col); g.strokeStyle = edge; g.lineWidth = r * .34; g.stroke(); g.globalAlpha = 1; });
          }
        };
        beads(tr.E, q.cE || 0, p => p);
        beads(tr.C, q.cC || 0, rot);
      }
      /* 두 변이 받는 힘 */
      const side = {a: rot([-R, 0, 0]), b: rot([R, 0, 0])}, FL = .78, tips = {};
      if (force && z.forceA) for (const id of ['a', 'b']) {
        const p = side[id], d = z.forceA * (id === 'a' ? 1 : -1), L = FL * z.I, u = P([p[0], p[1] + d * .12, 0]), v = P([p[0], p[1] + d * (.12 + L), 0]);
        if (!O.hid([p[0], p[1] + d * (.12 + L), 0])) tips[id] = [v, d];
        O.put(u[3] - .5, () => {
          if (ui.ghost) { const t = P([p[0] + .42, p[1] + d * (.12 + FL), 0]), t0 = P([p[0] + .42, p[1] + d * .12, 0]); arrow(g, t0[0], t0[1], t[0], t[1], '#d9a3d3', .15 * k); }
          arrow(g, u[0], u[1], v[0], v[1], FOR, .17 * k);
        });
      }
      /* 돌리려는 쪽 */
      if (ui.turn && !q.noF && abs(z.torque) > .04) {
        const d = sign(z.torque), rr = R + .5, al = .4 + .6 * min(1, abs(z.torque)), W = small ? 3 : 4.4, soft = f => () => { g.globalAlpha = al; f(); g.globalAlpha = 1; };
        for (const a0 of [th, th + 180]) {
          const p = Array.from({length: 17}, (_, i) => { const t = (a0 + d * (14 + i * 2.6)) * RAD; return P([-rr * cos(t), rr * sin(t), 0]); });
          for (let i = 0; i < 16; i += 4) O.put(p[i + 2][3], soft(() => pen.line(g, p.slice(i, i + 5), TURN, W)));
          const e = p[16], f = p[14], a = atan2(e[1] - f[1], e[0] - f[0]), r = small ? 8 : 12;
          O.put(e[3] - .1, soft(() => pen.area(g, [[e[0] + cos(a) * r, e[1] + sin(a) * r], [e[0] - sin(a) * r * .6, e[1] + cos(a) * r * .6], [e[0] + sin(a) * r * .6, e[1] - cos(a) * r * .6]], TURN)));
        }
      }
      O.flush();
      if (eye[2] <= -2.3) post();
      if (eye[0] < -X0) magnet(-1);
      if (eye[0] > X0) magnet(1);

      /* 두 힘 사이의 거리와 각 */
      if (ui.arm) {
        const yt = 2.62, x = R * cos(th * RAD), a = P([-x, yt, 0]), c = P([x, yt, 0]);
        for (const id of ['a', 'b']) { const p = side[id], up = z.forceA * (id === 'a' ? 1 : -1) > 0, u = P([p[0], p[1] + (up ? FL * z.I + .2 : .1), 0]), v = P([p[0], yt - .08, 0]); if (v[1] < u[1]) pen.line(g, [u, v], FOR, 2, [6, 5]); }
        if (abs(a[0] - c[0]) > 5) pen.span(g, a[0], a[1], c[0], c[1], TURN, 3, 6);
        pen.chip(g, `${num(M.wrap360(th))}° 돌렸을 때 ${num(arm(th), 1)} cm`, (a[0] + c[0]) / 2, a[1] - (small ? 13 : 22), px, {c: TURN, W: w});
      }
      /* 변의 이름과 전류 방향 */
      if (ui.sym || ui.k || ui.ab) for (const id of ['a', 'b']) {
        if (O.hid(rot([id === 'a' ? -R : R, 0, HL]))) continue;
        const p = P(rot([id === 'a' ? -R : R, 0, HL])), r = (small ? 9.5 : 13) * (ui.k ? 1.18 : 1), on = m.hot === id || m.hold === id, v = z.flowing && !ui.ab ? z[id] : 0;
        if (ui.k) {
          g.save();
          g.shadowColor = 'rgba(30,20,60,.45)';
          g.shadowBlur = on ? 14 : 8;
          g.shadowOffsetY = 2;
          pen.dot(g, p[0], p[1], r + (on ? 5 : 3.5), '#fff');
          g.restore();
        }
        mark(g, p[0], p[1], r, v, on ? CURT : '#3a2a10');
        const q0 = P(rot([(id === 'a' ? -1 : 1) * (R + (small ? .62 : .42)), 0, HL])), up = z.forceA * (id === 'a' ? 1 : -1), cl = abs(cos(th * RAD)) < .5;
        pen.text(g, id, q0[0], q0[1] + (cl ? 0 : force && up ? (up > 0 ? 1 : -1) * (small ? 9 : 12) : 0), small ? 14 : 17, {c: C.ink, w: 600});
        if (ui.hint && id === 'a' && !still) {
          const t = [];
          for (let i = 0; i <= 12; i++) { const a = (th + 14 + i * 2.6 + sin(m.t * 3) * 4) * RAD, l = R + (ui.gen ? .1 : .5); t.push(P([-l * cos(a), l * sin(a), HL])); }
          pen.line(g, t, RING, small ? 4 : 6);
          const e = t[12], f = t[10], a = atan2(e[1] - f[1], e[0] - f[0]), r = small ? 11 : 15;
          pen.area(g, [[e[0] + cos(a) * r, e[1] + sin(a) * r], [e[0] - sin(a) * r * .62, e[1] + cos(a) * r * .62], [e[0] + sin(a) * r * .62, e[1] - cos(a) * r * .62]], RING);
        }
      }
      for (const id in tips) { const [v, d] = tips[id]; pen.text(g, '힘', v[0], max(m.A.y0 + 8, v[1] - d * (small ? 9 : 13)), px, {c: FOR, w: 600}); }
      /* 전류 · 자기장 · 힘이 서로 수직 */
      if (ui.tri) {
        const p = side.a, c = P(p), t = [P([p[0], 0, 1.3]), P([p[0] + 1.35, 0, 0])];
        arrow(g, c[0], c[1], t[1][0], t[1][1], '#6a59bd', .13 * k);
        arrow(g, c[0], c[1], t[0][0], t[0][1], '#c98400', .13 * k);
        pen.text(g, '전류', t[0][0] - (small ? 6 : 12), (c[1] + t[0][1]) / 2 - (small ? 6 : 10), px, {c: CURT, w: 600, al: 'right'});
        pen.text(g, '자기장', t[1][0] + (small ? 2 : -8), t[1][1] - (small ? 13 : 22), px, {c: '#5648a3', w: 600});
      }
      /* 이름 */
      const tag = (t, p, dx, dy, c) => { const a = P(p); pen.chip(g, t, a[0] + dx, a[1] + dy, small ? 13 : 15, {c: c || C.ink, W: w}); };
      if (ui.name) {
        tag('코일', rot([0, 0, -HL]), 0, small ? -14 : -20);
        tag('스위치', [WX, BY + .3, ZC], small ? 34 : 52, 0);
        if (!small) tag('전지', [0, BY - .3, ZC], 0, 26);
      }
      if (ui.name2 || ui.name3) {
        tag(s.com ? '통짜 고리' : '정류자', [0, -RC, ZC], 0, small ? 13 : 20, RINGT);
        tag('브러시', [-RC - BW, 0, ZC], small ? -32 : -42, small ? 18 : 28);
      }
      /* 전지의 두 극 */
      if (!ui.gen && (ui.name3 || ui.name2 || ui.free || ui.name)) for (const d of [-1, 1]) {
        if (O.hid([d * 1.12, BY + .42, ZC])) continue;
        const c = P([d * 1.12, BY + .42, ZC]), t = (d > 0) === plusR;
        pen.text(g, t ? '+' : '−', c[0], c[1], small ? 17 : 22, {c: t ? C.red : C.ink, w: 700});
      }
      if (ui.chart && m.say) chart(g, m, h);
      for (const k0 of buttons(m)) button(g, k0.t, k0, k0.on, small ? 13 : 15);
    },
  };
  Flow.add('II2-06', motor);
})();
