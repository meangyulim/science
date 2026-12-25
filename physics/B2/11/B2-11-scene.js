/* B2-11 움직이는 막대의 유도: 끄는 막대, 일정한 힘으로 미는 막대, 도는 막대. 계산은 B2-11-model.js
   막대 길이 0.4 m, 전구 2 Ω, 막대 질량 2 g. 화면은 실제보다 느리다(끌기 10배, 밀기 20배, 돌리기 40배) */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.B2_11;
  const {min, max, abs, round, sqrt, PI, sign, sin, cos} = Math;
  const SPEED = C.blue, MAG = C.orange, MAGT = C.orangeT, VOLT = C.plum, LIGHT = '#a86a00';
  const L = .4, R = 2, MASS = .002;
  const V = s => M.emf(s.B, L, s.v), I = s => M.current(V(s), R), F = s => M.force(s.B, I(s), L), P = s => M.heatPower(s.B, L, R, s.v);

  /* ── 세 장면이 같이 쓰는 그림 ── */
  const plate = (g, x0, y0, x1, y1, r) => {
    g.save();
    g.shadowColor = 'rgba(70,50,110,.22)';
    g.shadowBlur = 16;
    g.shadowOffsetY = 6;
    pen.box(g, x0, y0, x1 - x0, y1 - y0, r, '#fde8d3');
    g.restore();
  };
  /* 화면 속으로 들어가는 자기장(⊗): 셀수록 촘촘하다. test(a, b) 는 0 안 그림, 1 보통, 2 진하게 */
  const field = (g, [x0, y0, x1, y1], B, small, test) => {
    const sp = (small ? 32 : 45) * sqrt(.5 / B), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = small ? 5 : 7, z = r * .7;
    g.save();
    g.beginPath();
    g.roundRect(x0 + 4, y0 + 4, x1 - x0 - 8, y1 - y0 - 8, 12);
    g.clip();
    for (let a = cx + sp / 2 - Math.ceil((cx - x0) / sp) * sp; a < x1; a += sp) for (let b = cy + sp / 2 - Math.ceil((cy - y0) / sp) * sp; b < y1; b += sp) {
      const q = test ? test(a, b) : 1;
      if (!q) continue;
      g.strokeStyle = q > 1 ? '#a34500' : 'rgba(217,100,12,.62)';
      g.lineWidth = q > 1 ? 2.6 : 1.7;
      g.beginPath();
      g.arc(a, b, r, 0, 7);
      g.moveTo(a - z, b - z);
      g.lineTo(a + z, b + z);
      g.moveTo(a + z, b - z);
      g.lineTo(a - z, b + z);
      g.stroke();
    }
    g.restore();
  };
  const bulb = (g, x, y, r, p) => {
    const b = min(1, (p / 2) ** .45), on = p > .004;
    if (on) {
      const G = r * (1.6 + 3.1 * b), s = g.createRadialGradient(x, y, r * .3, x, y, G);
      s.addColorStop(0, `rgba(255,206,64,${.28 + .62 * b})`);
      s.addColorStop(.45, `rgba(255,214,92,${.1 + .36 * b})`);
      s.addColorStop(1, 'rgba(255,220,110,0)');
      pen.dot(g, x, y, G, s);
    }
    pen.box(g, x - r * .36, y - r * 1.32, r * .72, r * .42, 3, '#8794a0');
    pen.box(g, x - r * .36, y + r * .9, r * .72, r * .42, 3, '#8794a0');
    const s = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r);
    s.addColorStop(0, '#fff');
    s.addColorStop(1, on ? `rgb(255,${round(mix(246, 214, b))},${round(mix(222, 96, b))})` : '#e4e9f0');
    pen.dot(g, x, y, r, s);
    g.strokeStyle = '#8794a0';
    g.lineWidth = 2.5;
    g.stroke();
    pen.line(g, Array.from({length: 25}, (_, i) => [x + sin(i / 24 * PI * 6) * r * .26, y - r * .62 + i / 24 * r * 1.24]), on ? `rgb(${round(mix(190, 232, b))},${round(mix(110, 120, b))},20)` : '#7b8792', 2.6);
  };
  const rails = (g, x0, x1, ys, small) => ys.forEach(y => {
    const H = small ? 8 : 11;
    pen.box(g, x0, y - H / 2, x1 - x0, H, H / 2, '#8795a1');
    pen.box(g, x0 + 3, y - H / 2 + 1.5, x1 - x0 - 8, H * .28, 2, '#cdd6dd');
  });
  /* 레일 왼쪽 끝의 전선과 전구 */
  const lead = (g, G, p, small) => {
    const br = small ? 20 : 31, W = small ? 4 : 5;
    pen.line(g, [[G.x0 + 6, G.y0], [G.bx, G.y0], [G.bx, G.cy - br * 1.2]], '#6b7884', W);
    pen.line(g, [[G.x0 + 6, G.y1], [G.bx, G.y1], [G.bx, G.cy + br * 1.2]], '#6b7884', W);
    rails(g, G.x0, G.x1 + (small ? 4 : 8), [G.y0, G.y1], small);
    bulb(g, G.bx, G.cy, br, p);
    return br;
  };
  const copper = (g, x, y0, y1, small) => {
    const w = small ? 14 : 20, o = small ? 11 : 16, c = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    c.addColorStop(0, '#a5562a');
    c.addColorStop(.35, '#eba77a');
    c.addColorStop(1, '#b5622f');
    g.save();
    g.shadowColor = 'rgba(60,30,10,.4)';
    g.shadowBlur = 8;
    g.shadowOffsetX = 3;
    g.shadowOffsetY = 3;
    pen.box(g, x - w / 2, y0 - o, w, y1 - y0 + o * 2, w * .4, c);
    g.restore();
    return w;
  };
  /* 닫힌 길을 도는 전하. c 는 지금까지 간 길이 */
  const charges = (g, pts, c, small, skip) => {
    const seg = pts.slice(1).map((p, i) => abs(p[0] - pts[i][0]) + abs(p[1] - pts[i][1])), tot = seg.reduce((a, b) => a + b, 0), n = max(1, round(tot / (small ? 26 : 34)));
    for (let i = 0; i < n; i++) {
      let a = ((i * tot / n + c) % tot + tot) % tot, z = 0;
      while (a > seg[z] && z < seg.length - 1) a -= seg[z++];
      const u = a / seg[z], x = mix(pts[z][0], pts[z + 1][0], u), y = mix(pts[z][1], pts[z + 1][1], u);
      if (skip && skip(z, x, y)) continue;
      pen.dot(g, x, y, small ? 3.6 : 4.6, '#fff');
      g.strokeStyle = VOLT;
      g.lineWidth = 2.4;
      g.stroke();
    }
  };
  const pole = (g, x, y, t, small) => {
    pen.dot(g, x, y, small ? 13 : 17, t === '+' ? '#d2443a' : '#2f6fc4');
    pen.text(g, t, x, y + (small ? 0 : 1), small ? 19 : 25, {c: '#fff', halo: 0, w: 600});
  };
  const loop = (G, x) => [[x, G.y1], [x, G.y0], [G.bx, G.y0], [G.bx, G.y1], [x, G.y1]];

  /* ── 1. 끌기: 속력이 전압을 만든다 ── */
  const geo = m => {
    const {w, h, A, small} = m, l = small ? min(130, h - A.y0 - 84) : min(214, h - A.y0 - 150), cy = A.y0 + (h - A.y0) * .5 + (small ? 0 : 4), bx = A.x0 + (small ? 42 : 66), x0 = bx + (small ? 38 : 64), x1 = w - (small ? 18 : 50);
    return {l, cy, y0: cy - l / 2, y1: cy + l / 2, bx, x0, x1, k: l / L, X: q => x0 + (small ? 16 : 24) + q * l / L, len: (x1 - x0 - (small ? 32 : 48)) / (l / L)};
  };
  const drag = {
    k: '끌기', nick: '끄는 막대', s: {v: 5, B: .5}, b: {v: 5, B: .5}, act: 'v', cols: '1fr 1.02fr 1.55fr 1.15fr',
    n: {
      v: {i: 1, at: [0, 0], n: '막대의 속력', u: 'm/s', d: 1, min: 0, max: 10, step: .5, c: SPEED},
      B: {i: 1, at: [0, 1], n: '자석의 세기', u: 'T', d: 2, min: .1, max: 1, step: .05, c: MAG, t: MAGT},
      A: {at: [1, 0], n: '1초에 쓸고 간 넓이', u: 'm²', d: 1, c: SPEED, f: s => L * s.v, e: s => `0.4 m × ${tint(SPEED, num(s.v, 1) + ' m/s')}`},
      V: {at: [2, .5], n: '막대에 생긴 전압', u: 'V', d: 2, c: VOLT, f: V, e: s => `${tint(MAGT, num(s.B, 2) + ' T')} × ${tint(SPEED, num(L * s.v, 1) + ' m²/s')}`},
      P: {at: [3, 0], n: '전구가 쓰는 전력', u: 'W', d: 2, c: LIGHT, f: P, e: s => `${tint(VOLT, num(V(s), 2) + ' V')} × ${num(I(s), 2)} A`},
      F: {at: [3, 1], n: '막대를 막는 힘', u: 'N', d: 2, c: VOLT, f: F, e: s => `${tint(MAGT, num(s.B, 2) + ' T')} × ${num(I(s), 2)} A × 0.4 m`},
    },
    l: [['v', 'A', '빠를수록 넓게'], ['A', 'V'], ['B', 'V', '넓이만큼 곱해져요'], ['V', 'P', s => `전류 ${num(I(s), 2)} A`], ['V', 'F']],
    touch(m) { m.mem.rest = 0; },
    enter(m, st) { Object.assign(m.mem, {rest: !!st.rest, x: st.rest ? null : 0, hv: 0, on: 0, c: m.mem.c || 0, h: m.mem.h || []}); },
    claim({s, b}) {
      const k = V(s) / V(b), one = q => abs(q - 1) < .005;
      if (s.v < .01) return '막대가 멈추면<br>전압도 불빛도 사라져요';
      if (one(k)) return '속력이나 자석을<br>바꿔 보세요';
      return `${one(s.v / b.v) ? `자석이 ${times(s.B / b.B)}로 세지면` : one(s.B / b.B) ? `속력이 ${times(s.v / b.v)}가 되면` : '둘을 함께 바꾸니'}<br>전압은 ${times(k)}, 전력은 ${times(k * k)}`;
    },
    steps: [
      {
        k: '해 보기', h: '건전지 없이<br>전구를 켜 보세요', p: '바닥에 자석이 깔려 있어요. 구리 막대를 잡고 좌우로 끌어 보세요.',
        rest: 1, s: {v: 0, B: .5}, show: [], ui: {k: 1, hint: 1, chart: 1, nt: 1}, need: m => m.mem.on > .4,
        a: {h: '막대가 움직일 때만<br>불이 켜져요', p: '멈추면 바로 꺼지고, 빨리 움직일수록 밝아요. 더 끌어 보다가 넘어가도 돼요.', show: ['P'], ui: {k: 1, chart: 1, nt: 1}},
        go: '왜 그럴까요?',
      },
      {
        k: '넓이', h: '막대가 움직이면<br>고리 안이 넓어져요', p: '파란 띠 하나가 0.02초 동안 쓸고 간 넓이예요. 빨리 움직이면 띠가 넓어져요.',
        s: {v: 5, B: .5}, show: ['A'], lit: ['v', 'A'], ui: {strip: 1},
      },
      {
        k: '전압', h: '쓸고 간 자기장만큼<br>전압이 생겨요', p: '1초에 쓸고 간 넓이에 자석의 세기를 곱한 값이 전압이에요. 막대가 건전지가 된 거예요.',
        s: {v: 5, B: .5}, show: ['A', 'V'], lit: ['A', 'B', 'V'], ui: {strip: 1, marks: 1, pole: 1},
      },
      {
        k: '전구', h: '전압이 전류를 흘려<br>전구를 켜요', p: '전구가 쓰는 전력은 전압 × 전류예요. 전압이 2배면 전류도 2배라서 전력은 4배가 돼요.',
        s: {v: 10, B: .5}, show: ['A', 'V', 'P'], lit: ['V', 'P'], ui: {pole: 1, cur: 1, chart: 1},
      },
      {
        k: '막는 힘', h: '전류가 흐르면<br>막대가 뒤로 당겨져요', p: ({s}) => `같은 빠르기로 가려면 계속 밀어 줘야 해요. 미는 일률 ${num(F(s), 1)} N × ${num(s.v)} m/s = ${num(P(s), 1)} W가 전구의 ${num(P(s), 1)} W로 나가요.`,
        s: {v: 5, B: .5}, lit: ['V', 'F', 'P'], ui: {cur: 1, force: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => drag.claim(m), p: '막대를 직접 끌어도 되고, 아래 막대로 바꿔도 돼요. <b>V = BLv</b>', ui: {k: 1, cur: 1, ghost: 1, chart: 1, force: 1}},
      {
        k: '문제', tasks: [
          {
            h: '속력은 그대로 두고<br>전구를 4배 밝게 해 보세요', p: '지금 전력은 0.50 W예요. 자석의 세기를 맞추고 확인을 눌러 보세요.',
            s: {v: 5, B: .5}, show: ['A', 'V'], fix: ['v'], ui: {cur: 1, quiet: 1}, act: 'B', btn: '확인', ok: m => abs(P(m.s) - 2) < .05,
            yes: '맞았어요. 자석을 2배로 하면 전력은 4배예요', yp: '전압이 0.5 × 0.4 × 5 = 1 V에서 2 V로 2배, 전류도 2배가 되니까 전력은 4배, 2 W예요.',
            no: ({s}) => (P(s) > 2 ? `전력이 ${num(P(s), 2)} W가 됐어요. 너무 밝아요. 전압이 2배면 전류도 2배라는 것을 떠올려 보세요.` : `전력이 ${num(P(s), 2)} W예요. 전력이 4배가 되려면 전압은 몇 배여야 할까요?`),
          },
          {
            h: '막대를 왼쪽으로 끌면<br>무엇이 반대가 될까요?', p: '지금은 오른쪽으로 끌고 있어요. 전류는 막대에서 위로 흐르고, 막는 힘은 왼쪽이에요.',
            s: {v: 5, B: .5}, fix: 1, ui: {cur: 1, force: 1}, ask: ['전류의 방향만', '막는 힘의 방향만', '둘 다'], ok: 2, after: {dir: -1},
            yes: '맞았어요. 전류도, 막는 힘도 반대가 돼요', yp: '막는 힘은 언제나 움직이는 쪽의 반대예요. 만약 도와준다면 에너지가 저절로 생겨 버려요.',
            why: ['막는 힘이 그대로 왼쪽이라면 막대가 저절로 빨라져요. 그럴 수는 없겠지요?', '막는 힘이 바뀌려면 전류도 바뀌어야 해요. 자석은 그대로니까요.', ''],
          },
          {
            h: '두 막대가 나란히<br>5 m/s로 가고 있어요', p: '두 막대와 레일이 만드는 고리에는 전압이 얼마나 생길까요? 막대 하나에는 1 V씩 생겨요.',
            s: {v: 5, B: .5}, lit: [], show: [], keep: 1, fix: 1, ui: {two: 1}, after: {two: 2}, ask: ['0 V', '1 V', '2 V'], ok: 0,
            yes: '맞았어요. 0 V예요', yp: '두 막대 사이의 넓이가 그대로라 고리 안의 자기장이 변하지 않아요. 한 막대만 반대로 가면 넓이가 두 배로 빨리 변해서 2 V가 생겨요.',
            why: ['', '막대 하나만 움직일 때의 값이에요. 두 막대가 고리를 서로 반대로 돌리려고 해요.', '두 막대가 서로 반대쪽으로 갈 때의 값이에요. 두 막대 사이의 넓이가 변하는지 보세요.'],
          },
        ],
      },
    ],
    knobs(m) { const G = m.mem.G; return G && m.ui.k ? [{id: 'bar', x: G.X(m.mem.x || 0), y: G.cy, w: m.small ? 30 : 34, h: G.l / 2 + 24}] : []; },
    grab(m) { Object.assign(m.mem, {rest: 1, hh: [], T: m.mem.T || 0, hv: 0}); m.act = 'v'; m.ui.hint = 0; },
    pull(m, id, x) { const G = m.mem.G; m.mem.x = clamp((x - G.X(0)) / G.k, 0, G.len); },
    tick(m, e) {
      const q = m.mem, {G} = q, {s} = m;
      if (!G || !e) return;
      if (q.x == null) q.x = G.len * .5;
      if (m.hold) {
        /* 손으로 끄는 속력: 지난 0.12초 동안 움직인 거리로 잰다 */
        q.hh = (q.hh || []).filter(z => z[0] > q.T - .12);
        q.hh.push([q.T, q.x]);
        const z = q.hh[0], v = q.T > z[0] ? (q.x - z[1]) / (q.T - z[0]) * 10 : 0;
        q.hv = mix(q.hv, v, min(1, e * 16));
        s.v = min(10, abs(q.hv));
        if (s.v < .05) s.v = 0;
        m.dirty = true;
      } else if (q.rest) {
        q.hv = (q.hv || 0) * max(0, 1 - e * 9);
        if (s.v) { s.v = min(10, abs(q.hv)); if (s.v < .05) s.v = 0; m.dirty = true; }
      } else {
        const d = m.ui.dir || 1, end = m.ui.two ? G.len * .62 : G.len;
        q.hv = s.v * d;
        q.x += s.v * d / 10 * e;
        if (q.x > end) q.x = q.gx = 0;
        if (q.x < 0) q.x = q.gx = end;
        q.gx = (q.gx || 0) + m.b.v / 10 * e * d;
        if (q.gx > end || q.gx < 0) q.gx = null;
      }
      if (P(s) > .12 && (m.hold || !q.rest)) q.on = (q.on || 0) + e;
      q.c = (q.c || 0) + I(s) * sign(q.hv || 1) * 150 * e;
      q.T = (q.T || 0) + e;
      q.h.push([q.T, V(s) * sign(q.hv || 1)]);
      while (q.h.length && q.h[0][0] < q.T - 5) q.h.shift();
      q.tr = (q.tr || []).filter(k => k[0] > q.T - .5);
      q.tr.push([q.T, q.x]);
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, G = m.mem.G = geo(m), q = m.mem, {y0, y1, cy, bx, x0, x1, l, k, X} = G, fs = m.fs, {v} = s, d = sign(q.hv || 1) || 1;
      if (q.x == null) q.x = G.len * .5;
      const x = X(q.x), o = small ? 26 : 40, px0 = x0 + 2, px1 = x1 + (small ? 8 : 16), py0 = y0 - o, py1 = y1 + o, wn = v * .02 * k, x2 = X(q.x + G.len * .38);
      pen.fade(g, 0, 0, w, h, '#e9e3f7', '#f8f6fd');
      plate(g, px0, py0, px1, py1, small ? 10 : 16);
      if (ui.two) {
        g.fillStyle = '#c9d9f5';
        g.fillRect(x, y0, x2 - x, l);
      } else if (ui.strip || ui.cur || ui.ghost) {
        /* 쓸고 간 띠: 하나가 0.02초 */
        if (!q.rest && v > .01) {
          const st = v * .02;
          for (let a = d > 0 ? 0 : G.len, i = 0; d > 0 ? a < q.x - 1e-6 : a > q.x + 1e-6; a += st * d, i++) {
            const b = d > 0 ? min(a + st, q.x) : max(a - st, q.x);
            g.fillStyle = abs(q.x - b) < 1e-6 && ui.strip ? '#8fb0ea' : i % 2 ? '#c3d4f3' : '#d6e2f8';
            g.fillRect(min(X(a), X(b)), y0, abs(b - a) * k, l);
          }
        } else if (q.tr && q.tr.length > 1) {
          const a = q.tr.map(z => z[1]);
          g.fillStyle = '#c9d9f5';
          g.fillRect(X(min(...a)), y0, (max(...a) - min(...a)) * k, l);
        }
      }
      field(g, [px0, py0, px1, py1], s.B, small, (a, b) => (ui.marks && !q.rest && a <= x && a > x - wn * 2.5 && b > y0 && b < y1 ? 2 : 1));
      if (ui.two) {
        rails(g, x0, x1 + (small ? 4 : 8), [y0, y1], small);
        for (const a of [x, x2]) {
          copper(g, a, y0, y1, small);
          pen.arrow(g, a + (small ? 10 : 14), cy, a + (small ? 46 : 74), cy, SPEED, small ? 5 : 7);
        }
        pen.span(g, x + 4, y1 + (small ? 18 : 28), x2 - 4, y1 + (small ? 18 : 28), C.ink, 2.4, 5);
        pen.chip(g, ui.two === 2 ? '넓이가 그대로라 0 V' : '두 막대 사이', (x + x2) / 2, y1 + (small ? 18 : 28), fs, {c: ui.two === 2 ? VOLT : C.ink, W: w});
        return;
      }
      const br = lead(g, G, P(s), small);
      if ((ui.cur || ui.k) && I(s) > .01) {
        charges(g, loop(G, x), q.c, small, (z, a, b) => z === 2 && abs(b - cy) < br);
        if (!small && ui.cur) {
          const z = (bx + x0) / 2;
          pen.arrow(g, z + 16 * d, y0 - 20, z - 16 * d, y0 - 20, VOLT, 4);
          pen.text(g, '전류', z, y0 - 40, 15, {c: VOLT, w: 600});
        }
      }
      if (!ui.quiet && (!ui.hint || P(s) > .02) && !ui.strip) pen.chip(g, `${num(P(s), P(s) < 9.95 ? 1 : 0)} W`, bx, cy + br + (small ? 26 : 36), fs, {c: '#8a5600', W: w});
      if (ui.ghost && !q.rest && q.gx != null && s.v !== m.b.v) {
        const a = X(q.gx);
        g.strokeStyle = 'rgba(80,95,110,.75)';
        g.lineWidth = 2;
        g.setLineDash([5, 4]);
        g.strokeRect(a - 8, y0 - 12, 16, l + 24);
        g.setLineDash([]);
        if (!small) pen.text(g, '처음 속력', a, y1 + 28, 14, {c: '#4f5c68'});
      }
      const bw = copper(g, x, y0, y1, small);
      if (ui.pole && v > .01) {
        pole(g, x, y0 - (small ? 20 : 30), d > 0 ? '+' : '−', small);
        pole(g, x, y1 + (small ? 20 : 30), d > 0 ? '−' : '+', small);
      }
      if (ui.k) {
        pen.knob(g, x, cy, SPEED, 'x', m.hot === 'bar' || m.hold === 'bar', small ? 14 : 18);
        if (ui.hint) {
          const a = (sin((q.T || 0) * 4) + 1) * 4;
          for (const z of [-1, 1]) pen.arrow(g, x + z * (small ? 30 : 40), cy, x + z * ((small ? 56 : 84) + a), cy, SPEED, small ? 4 : 6);
          pen.chip(g, '좌우로 끌기', x, cy - (small ? 34 : 46), fs, {c: SPEED, W: w});
        }
      } else if (v > .01) {
        const n = (small ? 16 : 26) + v * (small ? 4 : 7), y = cy - (ui.force ? l * .24 : 0), e = x + d * (bw / 2 + 12 + n);
        pen.arrow(g, x + d * (bw / 2 + 4), y, x + d * (bw / 2 + 4 + n), y, SPEED, small ? 5 : 7);
        if (!ui.force || !small) {
          const out = d > 0 ? e + fs * 4.8 > w - 6 : e - fs * 4.8 < x0;
          pen.chip(g, `${num(v, v % 1 ? 1 : 0)} m/s`, out ? x - d * (bw / 2 + 8) : e, y, fs, {al: out === d > 0 ? 'right' : 'left', c: SPEED, W: w});
        }
      }
      if (ui.force && F(s) > .002) {
        const n = (small ? 16 : 26) + min(1, F(s) / .8) * (small ? 60 : 150), y = cy + l * (ui.k ? .26 : .12), t = `막는 힘 ${num(F(s), F(s) < .0995 ? 2 : 1)} N`, W = pen.wide(g, t, fs) + fs * 1.1;
        pen.arrow(g, x - d * (bw / 2 + 2), y, x - d * (bw / 2 + 2 + n), y, VOLT, small ? 5 : 7);
        pen.chip(g, t, clamp(d > 0 ? x - bw / 2 - 6 - W : x + bw / 2 + 6, x0 + 4, x1 - W), y + (small ? 20 : 27), fs, {al: 'left', c: VOLT});
      }
      if (ui.strip && !q.rest && v > .01 && q.x > .12) pen.chip(g, ui.marks ? '새로 들어온 자기장' : '0.02초 동안 쓴 넓이', x - 6, y1 + (small ? 18 : 28), fs, {al: 'right', c: ui.marks ? MAGT : SPEED, W: w});
      if (!small) pen.text(g, '⊗ 자기장이 화면 속으로 들어가요', px1 - 14, py1 + 20, 14, {al: 'right', c: '#7a4a20', halo: 0});
      /* 글 아래 빈자리: 지금까지의 전압 */
      if (ui.chart && m.say && !small) {
        const a = m.say.x, b = m.say.y + 16, W = min(m.say.w, 400), H = min(150, h - b - 20);
        if (H > 84) {
          pen.box(g, a, b, W, H, 10, 'rgba(255,255,255,.82)');
          const z = b + H / 2 + 7, u = (H / 2 - 22) / (max(1.2, ...q.h.map(t => abs(t[1]))) * 1.15);
          pen.text(g, '지금까지의 전압', a + 14, b + 17, 14, {al: 'left', halo: 0, c: C.soft});
          pen.text(g, `${num(V(s) * d, 2)} V`, a + W - 14, b + 17, 16, {al: 'right', halo: 0, c: VOLT, w: 600});
          pen.line(g, [[a + 14, z], [a + W - 14, z]], '#c9d2d9', 1.6);
          pen.text(g, '0', a + 8, z, 13, {halo: 0, c: C.soft});
          if (q.h.length > 1) pen.line(g, q.h.map(t => [a + W - 14 - (q.T - t[0]) / 5 * (W - 28), z - t[1] * u]), VOLT, 3);
        }
      }
    },
  };

  /* ── 2. 밀기: 일정한 힘으로 밀면 막는 힘과 같아질 때까지 빨라진다 ── */
  const VT = s => M.terminal(s.F, s.B, L, R), IT = s => s.F / (s.B * L);
  const run = m => ({mode: m.ui.push ? 'push' : 'force', F: m.s.F, v0: 5, B: m.s.B, L, R, m: MASS});
  const geoF = m => {
    const {w, h, A, small} = m, l = small ? 64 : min(130, (h - A.y0) * .32), o = small ? 18 : 30, y1 = h - (small ? 12 : 26) - o, y0 = y1 - l, bx = A.x0 + (small ? 36 : 62), x0 = bx + (small ? 32 : 58), x1 = w - (small ? 16 : 48), k = l / L;
    return {l, o, y0, y1, cy: (y0 + y1) / 2, bx, x0, x1, k, X: q => x0 + (small ? 12 : 20) + q * k, len: (x1 - x0 - (small ? 26 : 42)) / k, ct: A.y0 + (small ? 14 : 26), cb: y0 - o - (small ? 12 : 26)};
  };
  const shove = {
    k: '밀기', nick: '일정한 힘으로 미는 막대', s: {F: .1, B: .5}, b: {F: .1, B: .5}, act: 'F', cols: '1fr 1.05fr 1.5fr 1.15fr',
    n: {
      F: {i: 1, at: [0, 0], n: '미는 힘', u: 'N', d: 2, min: .04, max: .2, step: .02, c: SPEED},
      B: {i: 1, at: [0, 1], n: '자석의 세기', u: 'T', d: 2, min: .3, max: 1, step: .05, c: MAG, t: MAGT},
      I: {at: [1, 0], n: '맞설 때 흐르는 전류', u: 'A', d: 2, c: VOLT, f: IT, e: s => `${tint(SPEED, trim(s.F, 2) + ' N')} ÷ (${tint(MAGT, trim(s.B, 2) + ' T')} × 0.4 m)`},
      v: {at: [2, .5], n: '마지막 속력', u: 'm/s', d: 1, c: SPEED, f: VT, e: s => `${tint(VOLT, trim(IT(s) * R, 2) + ' V')} ÷ (${tint(MAGT, trim(s.B, 2) + ' T')} × 0.4 m)`},
      W: {at: [3, 0], n: '1초에 해 준 일', u: 'J', d: 2, c: SPEED, f: s => s.F * VT(s), e: s => `${num(s.F, 2)} N × ${num(VT(s), 1)} m`},
      H: {at: [3, 1], n: '1초에 전구가 쓴 에너지', u: 'J', d: 2, c: LIGHT, f: s => IT(s) ** 2 * R, e: s => `${tint(VOLT, num(IT(s) * R, 2) + ' V')} × ${num(IT(s), 2)} A × 1초`},
    },
    l: [['F', 'I', '이 힘에 맞서려면'], ['B', 'I'], ['I', 'v'], ['B', 'v'], ['v', 'W'], ['v', 'H']],
    enter(m) { Object.assign(m.mem, {tt: 0, hold: 0, c: 0}); },
    claim({s, b}) {
      const k = VT(s) / VT(b), one = q => abs(q - 1) < .005;
      if (one(s.F / b.F) && one(s.B / b.B)) return '힘이나 자석을<br>바꿔 보세요';
      if (one(s.B / b.B)) return `미는 힘이 ${times(s.F / b.F)}면<br>마지막 속력도 ${times(k)}`;
      if (one(s.F / b.F)) return `자석이 ${times(s.B / b.B)}로 ${s.B > b.B ? '세지면' : '약해지면'}<br>마지막 속력은 ${times(k)}`;
      return `마지막 속력이<br>${times(k)}가 됐어요`;
    },
    steps: [
      {
        k: '예상', h: '일정한 힘으로 계속 밀면<br>막대는 어떻게 될까요?', p: '멈춰 있던 막대를 0.1 N으로 계속 밀어요. 레일의 마찰은 없어요.',
        s: {F: .1, B: .5}, show: [], fix: 1, ui: {wait: 1}, ask: ['계속 빨라진다', '빨라지다가 일정해진다', '처음부터 일정하다'], ok: 1,
        a: {
          h: '빨라지다가 5 m/s에서<br>일정해져요', show: ['v'], ui: {}, enter: m => { m.mem.tt = 0; },
          p: ['마찰이 없으니 계속 빨라질 것 같지요. 그런데 전류가 흐르는 막대를 자석이 막아요.', '맞아요. 전류가 흐르는 막대를 자석이 막기 때문이에요.', '멈춰 있던 막대라 처음에는 느려요. 점점 빨라지다가 5 m/s에서 일정해져요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '막는 힘', h: '빨라질수록<br>막는 힘이 커져요', p: '빨리 가면 전압이 커지고 전류도 커져요. 전류가 클수록 자석이 막대를 세게 막아서, 속력이 점점 천천히 늘어요.',
        s: {F: .1, B: .5}, show: ['v'], lit: ['F', 'v'], ui: {force: 1},
      },
      {
        k: '맞서기', h: '두 힘이 같아지면<br>속력이 그대로예요', p: '0.1 N에 맞서려면 0.5 A가 흘러야 해요. 전구가 2 Ω이라 1 V가 필요하고, 1 V를 만드는 속력이 5 m/s예요.',
        s: {F: .1, B: .5}, show: ['I', 'v'], lit: ['F', 'B', 'I', 'v'], ui: {force: 1},
      },
      {
        k: '에너지', h: '해 준 일이 모두<br>전구로 나가요', p: '속력이 일정하면 운동 에너지도 그대로예요. 1초 동안 0.1 N으로 5 m를 민 일 0.5 J을 전구가 빛과 열로 내보내요.',
        s: {F: .1, B: .5}, lit: ['v', 'W', 'H'], ui: {force: 1, cur: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => shove.claim(m), p: '빗면에 놓은 막대도 똑같아요. 중력이 일정한 힘으로 미는 셈이에요. <b>v = FR ÷ (B²L²)</b>',
        s: {F: .16, B: .5}, ui: {force: 1, cur: 1, ghost: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '자석을 2배로 세게 하면<br>마지막 속력은 어떻게 될까요?', p: '미는 힘은 0.1 N 그대로예요. 지금은 5 m/s예요.',
            s: {F: .1, B: .5}, show: [], fix: 1, act: 'B', ui: {force: 1}, after: {ghost: 1}, then: m => m.to({B: 1}), ask: ['2배', '절반', '4분의 1', '그대로'], ok: 2,
            yes: '맞았어요. 4분의 1인 1.25 m/s예요', yp: '자석이 2배면 필요한 전류가 절반이고, 그 전류를 만드는 속력도 다시 절반이에요. 그래서 자석의 세기는 두 번 나눠요.',
            why: ['자석이 세면 막는 힘도 세져요. 더 빨라지지는 않아요.', '필요한 전류가 절반이 된 것까지 맞아요. 자석이 세면 같은 속력에서 전압도 더 커져요.', '', '자석이 세면 같은 속력에서도 막는 힘이 더 커져요.'],
          },
          {
            h: '밀고 놓은 막대가 멈출 때까지<br>전구는 얼마를 쓸까요?', p: '2 g인 막대를 5 m/s로 밀고 놓았어요. 놓은 뒤에는 아무도 밀지 않고, 레일의 마찰도 없어요.',
            s: {F: .1, B: .5}, show: [], keep: 1, lit: [], fix: 1, ui: {push: 1, cur: 1, force: 1}, ask: ['0.025 J', '0.01 J', '0.5 J', '끝없이 쓴다'], ok: 0,
            yes: '맞았어요. 0.025 J이에요', yp: '처음 운동 에너지 <b>½mv² = ½ × 0.002 × 5²</b>이 모두 빛과 열로 나가요. 자석이 세면 더 빨리 멈출 뿐, 나가는 에너지는 같아요.',
            why: ['', '0.002 kg × 5 m/s는 운동량이에요. 운동 에너지를 구해 보세요.', '1초에 0.5 J은 5 m/s를 지킬 때의 값이에요. 이번에는 점점 느려져요.', '전류가 흐르는 동안 자석이 계속 막아서 결국 멈춰요.'],
          },
        ],
      },
    ],
    tick(m, e) {
      const q = m.mem, {G} = q, key = m.s.F + '|' + m.s.B;
      if (!G) return;
      if (q.key !== key) { q.key = key; q.tt = 0; q.hold = 0; }
      if (m.ui.wait) { q.tt = 0; return; }
      const p = run(m), S = M.state(p, q.tt);
      if (still) { q.tt = M.runEnd(p, -1, G.len).t; return; }
      if (S.x >= G.len || (m.ui.push && S.v < .06)) { q.hold += e; if (q.hold > 1.2) { q.tt = 0; q.hold = 0; } } else q.tt += e / 20;
      q.c += S.I * 150 * e;
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, G = m.mem.G = geoF(m), q = m.mem, {X, x0, x1, y0, y1, cy, bx, o, ct, cb} = G, fs = m.fs, p = run(m), S = M.state(p, q.tt || 0), x = X(min(S.x, G.len));
      pen.fade(g, 0, 0, w, h, '#e9e3f7', '#f8f6fd');
      /* 막대가 간 자리 바로 위에 그 순간의 속력을 그린다 */
      const vT = VT(s), gh = ui.ghost && (s.F !== m.b.F || s.B !== m.b.B), top = (ui.push ? 5 : max(vT, gh ? VT(m.b) : 0)) * 1.22, Y = v => cb - (cb - ct) * v / top, known = !m.show || m.show.includes('v');
      pen.box(g, x0 + 2, ct - (small ? 8 : 16), x1 - x0 + (small ? 6 : 14), cb - ct + (small ? 12 : 24), 12, 'rgba(255,255,255,.8)');
      pen.line(g, [[X(0), ct - 2], [X(0), cb], [x1, cb]], '#a9b5bf', 1.8);
      const track = (P, end, n = 70) => { const e = M.runEnd(P, -1, G.len).t, T = min(e, end ?? e); return Array.from({length: n + 1}, (_, i) => { const z = M.state(P, T * i / n); return [X(z.x), Y(z.v)]; }); };
      if (gh) pen.line(g, track({...p, F: m.b.F, B: m.b.B}), 'rgba(80,96,112,.55)', 2.2, [6, 5]);
      if (!ui.wait) {
        if (!ui.push && known) {
          pen.line(g, [[X(0), Y(vT)], [x1, Y(vT)]], 'rgba(35,96,196,.55)', 1.8, [6, 5]);
          pen.text(g, `마지막 속력 ${trim(vT, 2)} m/s`, x1 - 6, Y(vT) - (small ? 10 : 14), fs - 1, {al: 'right', c: SPEED, w: 600});
        }
        pen.line(g, track(p), 'rgba(35,96,196,.25)', small ? 3 : 4);
        pen.line(g, track(p, q.tt), SPEED, small ? 3.5 : 5);
        pen.line(g, [[x, Y(S.v)], [x, y0 - 12]], 'rgba(35,96,196,.45)', 1.6, [3, 4]);
        pen.dot(g, x, Y(S.v), small ? 5 : 7, SPEED);
        const right = x + fs * 5 > x1;
        if (!known || S.v < vT * .8 || ui.push) pen.chip(g, `${num(S.v, 1)} m/s`, x + (right ? -10 : 10), Y(S.v) + (S.v > top * .5 ? 1 : -1) * (small ? 16 : 22), fs, {al: right ? 'right' : 'left', c: SPEED, W: w});
      }
      pen.text(g, '속력', X(0) + 8, ct + (small ? 2 : 0), small ? 13 : 14, {al: 'left', c: C.soft, halo: 0});
      /* 레일 */
      plate(g, x0 + 2, y0 - o, x1 + (small ? 6 : 16), y1 + o, small ? 10 : 14);
      g.fillStyle = '#d0ddf6';
      g.fillRect(X(0), y0, x - X(0), y1 - y0);
      field(g, [x0 + 2, y0 - o, x1 + (small ? 6 : 16), y1 + o], s.B, small);
      const r0 = lead(g, {...G, cy}, S.Pheat, small);
      if (S.I > .01) charges(g, loop(G, x), q.c, small, (z, a, b) => z === 2 && abs(b - cy) < r0);
      const bw = copper(g, x, y0, y1, small), u = small ? 330 : 700, Fp = ui.push ? 0 : s.F, Fm = abs(S.Fmag);
      if (ui.force || ui.wait) {
        if (Fp) {
          pen.arrow(g, x + bw / 2 + 2, cy, x + bw / 2 + 6 + Fp * u, cy, SPEED, small ? 5 : 8);
          const t = `미는 힘 ${trim(Fp, 2)} N`, W = pen.wide(g, t, fs) + fs * 1.1, a = x + bw / 2 + 4;
          pen.chip(g, t, min(a, w - W - 6), y0 - (small ? 7 : 12), fs, {al: 'left', c: SPEED});
        }
        if (Fm > .004) {
          pen.arrow(g, x - bw / 2 - 2, cy, x - bw / 2 - 6 - Fm * u, cy, VOLT, small ? 5 : 8);
          pen.chip(g, `막는 힘 ${num(Fm, 2)} N`, max(x - bw / 2 - 4, x0 + (small ? 92 : 128)), y1 + (small ? 7 : 12), fs, {al: 'right', c: VOLT});
        }
      }
    },
  };

  /* ── 3. 돌리기: 축에 꽂아 돌리면 평균 속력은 끝의 절반 ── */
  const B0 = .5, tipV = s => s.w * s.r, VR = s => M.rotEmf(B0, s.w, s.r), ARC = 2.1;
  const geoR = m => {
    const {w, h, A, small} = m, Rm = small ? min((h - 34) / 2, w * .25) : min((h - A.y0 - 84) / 2, (w - A.x0) * .235), x = A.x0 + Rm + (small ? 14 : 34), y = small ? h / 2 : A.y0 + (h - A.y0) / 2 - 14;
    return {Rm, k: Rm / .3, x, y, sx: x + Rm + (small ? 20 : 64)};
  };
  const spin = {
    k: '돌리기', nick: '도는 막대', s: {w: 40, r: .2}, b: {w: 40, r: .2}, act: 'w', cols: '1.05fr 1fr 1fr 1.2fr',
    n: {
      w: {i: 1, at: [0, 0], n: '도는 빠르기', u: 'rad/s', min: 5, max: 60, step: 5, x0: 0, c: SPEED},
      r: {i: 1, at: [0, 1], n: '막대의 길이', u: 'm', d: 2, min: .1, max: .3, step: .05, x0: 0, c: C.green},
      u: {at: [1, 0], n: '끝의 속력', u: 'm/s', d: 1, c: SPEED, f: tipV, e: s => `${tint(C.green, num(s.r, 2) + ' m')} × ${tint(SPEED, num(s.w))}`},
      a: {at: [2, 0], n: '평균 속력', u: 'm/s', d: 1, c: SPEED, f: s => M.avgSpeed(s.w, s.r), e: s => `${tint(SPEED, num(tipV(s), 1) + ' m/s')} ÷ 2`},
      V: {at: [3, .5], n: '막대에 생긴 전압', u: 'V', d: 2, c: VOLT, f: VR, e: s => `0.5 T × ${tint(C.green, num(s.r, 2) + ' m')} × ${tint(SPEED, num(tipV(s) / 2, 1) + ' m/s')}`},
    },
    l: [['w', 'u', '축에서 멀수록 빨라요'], ['r', 'u'], ['u', 'a', '축은 0이라서 절반'], ['a', 'V'], ['r', 'V', '길이만큼 넓게 쓸어요']],
    enter(m, st) { Object.assign(m.mem, {th: 0, hold: 0}); },
    claim({s, b}) {
      const k = VR(s) / VR(b), one = q => abs(q - 1) < .005;
      if (one(s.w / b.w) && one(s.r / b.r)) return '빠르기나 길이를<br>바꿔 보세요';
      if (one(s.r / b.r)) return `${times(s.w / b.w)}로 돌리면<br>전압도 ${times(k)}`;
      if (one(s.w / b.w)) return `길이가 ${times(s.r / b.r)}면<br>전압은 ${times(k)}`;
      return `빠르기 ${times(s.w / b.w)}, 길이 ${times(s.r / b.r)}면<br>전압은 ${times(k)}`;
    },
    steps: [
      {
        k: '예상', h: '끝이 8 m/s로 도는 막대의 전압은<br>8 m/s로 끄는 막대와 같을까요?', p: '두 막대의 길이는 0.2 m로 같고, 같은 자석 위에 있어요.',
        s: {w: 40, r: .2}, show: [], fix: 1, ui: {duel: 1}, ask: ['같다', '절반이다', '2배다'], ok: 1,
        a: {
          h: '도는 막대는 0.4 V,<br>끄는 막대의 절반이에요', show: ['V'], ui: {duel: 1, volt: 1},
          p: ['끝의 빠르기가 같으니 같을 것 같지요. 그런데 도는 막대는 축에 가까운 쪽이 느려요.', '맞아요. 도는 막대는 축에 가까운 쪽이 느려서 자기장을 덜 쓸고 가요.', '돌면 더 셀 것 같지요. 그런데 도는 막대는 축에 가까운 쪽이 느려요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '속력', h: '축에 가까운 곳은<br>천천히 움직여요', p: '축은 멈춰 있고 끝은 8 m/s예요. 그 사이는 축에서 먼 만큼 빨라져서, 막대 전체의 평균은 절반인 4 m/s예요.',
        s: {w: 40, r: .2}, show: ['u', 'a'], lit: ['w', 'r', 'u', 'a'], ui: {speed: 1},
      },
      {
        k: '넓이', h: '쓸고 간 넓이도<br>직사각형의 절반이에요', p: '두 막대의 끝이 똑같은 거리를 가요. 끄는 막대는 직사각형을, 도는 막대는 부채꼴을 쓸어요. 부채꼴의 넓이는 <b>½ × 호의 길이 × 반지름</b>이에요.',
        s: {w: 40, r: .2}, show: ['u', 'a'], lit: ['a', 'r'], ui: {duel: 1, area: 1},
      },
      {
        k: '전압', h: '평균 속력을 넣으면<br>끄는 막대와 같은 식이에요', p: '0.5 T × 0.2 m × 4 m/s = 0.4 V예요. 끝의 속력 8 m/s를 그대로 넣으면 2배로 틀려요.',
        s: {w: 40, r: .2}, lit: ['a', 'r', 'V'], ui: {speed: 1, pole: 1, volt: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => spin.claim(m), p: '원의 손잡이를 끌면 막대의 길이가 바뀌어요. 길이가 늘면 끝도 빨라지고 쓸고 가는 폭도 넓어져요. <b>V = ½BωR²</b>',
        s: {w: 40, r: .3}, act: 'r', ui: {speed: 1, pole: 1, volt: 1, k: 1, ghost: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '길이만 바꿔서<br>전압을 0.1 V로 맞춰 보세요', p: '지금은 막대가 0.2 m일 때 0.4 V예요. 길이를 정하고 확인을 눌러 보세요.',
            s: {w: 40, r: .2}, act: 'r', show: [], fix: ['w'], ui: {k: 1, pole: 1}, btn: '확인', ok: m => abs(VR(m.s) - .1) < .005, after: {volt: 1},
            yes: '맞았어요. 길이를 절반으로 하면 4분의 1이에요', yp: '끝의 속력이 절반이 되고, 쓸고 가는 폭도 절반이 돼요. 그래서 길이는 두 번 곱해요.',
            no: ({s}) => `${num(VR(s), 2)} V가 됐어요. ${s.r > .2 ? '길어지면 전압이 커져요.' : '길이가 변하면 끝의 속력도 함께 변한다는 것을 떠올려 보세요.'}`,
          },
          {
            h: '자석을 바깥쪽 절반에만 깔면<br>전압은 어떻게 될까요?', p: '축에서 0.1 m까지는 자석이 없고, 0.1 m부터 0.2 m까지만 있어요.',
            s: {w: 40, r: .2}, show: [], keep: 1, lit: [], fix: 1, ui: {band: 1, speed: 1}, after: {band: 2}, ask: ['절반이 된다', '4분의 3이 된다', '4분의 1이 된다', '그대로다'], ok: 1,
            yes: '맞았어요. 0.4 V의 4분의 3, 0.3 V예요', yp: '바깥쪽 절반은 4 m/s에서 8 m/s로 움직여 평균 6 m/s예요. 0.5 T × 0.1 m × 6 m/s = 0.3 V예요.',
            why: ['길이는 절반이지만 바깥쪽이 더 빨리 움직여요. 바깥쪽의 평균 속력을 구해 보세요.', '', '안쪽 절반에만 깔았을 때의 값이에요.', '안쪽에서 생기던 전압이 사라져요.'],
          },
        ],
      },
    ],
    knobs(m) { const G = geoR(m); return m.ui.k ? [{id: 'r', x: G.x + m.s.r * G.k, y: G.y}] : []; },
    pull(m, id, x) { const G = geoR(m); m.set({r: clamp(round((x - G.x) / G.k / .05) * .05, .1, .3)}, 'r'); },
    tick(m, e) {
      const q = m.mem;
      if (still) { q.th = ARC; return; }
      if (m.ui.duel && q.th >= ARC) { q.th = ARC; q.hold += e; if (q.hold > 1.4) { q.th = 0; q.hold = 0; } } else q.th += m.s.w * e / 40;
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, G = geoR(m), {x: ox, y: oy, k, Rm, sx} = G, fs = m.fs, r = s.r * k, th = m.mem.th || 0, duel = ui.duel, a0 = duel ? -ARC / 2 : 0, a = a0 + th, W = small ? 5 : 7;
      const at = (q, u = a) => [ox + cos(u) * q, oy - sin(u) * q];
      pen.fade(g, 0, 0, w, h, '#e9e3f7', '#f8f6fd');
      const bx = [small ? 6 : ox - Rm - 26, small ? 6 : oy - Rm - 20, w - (small ? 6 : 24), small ? h - 6 : oy + Rm + 20];
      plate(g, ...bx, small ? 10 : 16);
      const pie = (r1, u0, u1, c) => { g.beginPath(); g.moveTo(ox, oy); g.arc(ox, oy, r1, -u0, -u1, true); g.closePath(); g.fillStyle = c; g.fill(); };
      if (ui.band) {
        g.beginPath();
        g.arc(ox, oy, r, 0, PI * 2);
        g.moveTo(ox + r / 2, oy);
        g.arc(ox, oy, r / 2, 0, PI * 2);
        g.fillStyle = '#f9cfa0';
        g.fill('evenodd');
      }
      /* 쓸고 간 넓이: 띠 하나가 0.01초 */
      const dt = s.w * .01, full = duel ? th : min(th, 1.3);
      if (duel) for (let u = 0, i = 0; u < th - 1e-6; u += dt, i++) pie(r, a0 + u, a0 + min(u + dt, th), i % 2 ? '#c3d4f3' : '#d6e2f8');
      else pie(r, a - full, a, '#cddcf6');
      field(g, bx, B0, small, ui.band ? (p, q) => { const d = Math.hypot(p - ox, q - oy); return d < r && d > r / 2 ? 1 : 0; } : null);
      if (!duel) {
        g.beginPath();
        g.arc(ox, oy, r, 0, 7);
        g.strokeStyle = 'rgba(60,75,90,.35)';
        g.lineWidth = 1.8;
        g.setLineDash([5, 5]);
        g.stroke();
        g.setLineDash([]);
      }
      if (ui.ghost && s.r !== m.b.r) {
        g.beginPath();
        g.arc(ox, oy, m.b.r * k, 0, 7);
        g.strokeStyle = 'rgba(80,96,112,.6)';
        g.lineWidth = 1.8;
        g.setLineDash([3, 5]);
        g.stroke();
        g.setLineDash([]);
      }
      const rod = (x1, y1, x2, y2) => { pen.line(g, [[x1, y1], [x2, y2]], '#a5562a', small ? 11 : 16); pen.line(g, [[x1, y1], [x2, y2]], '#dd9465', small ? 6 : 9); };
      rod(ox, oy, ...at(r));
      pen.dot(g, ox, oy, small ? 6 : 9, '#4f5d69');
      pen.dot(g, ox, oy, small ? 2.4 : 3.6, '#dfe5ea');
      const vec = (q, v, u = a) => { const [x, y] = at(q, u), n = v * (small ? 4.2 : 8.6) * (s.w > 40 ? 40 / s.w : 1); pen.arrow(g, x, y, x - sin(u) * n, y - cos(u) * n, SPEED, W); return [x - sin(u) * n, y - cos(u) * n]; };
      if (ui.speed) {
        for (const f of ui.band ? [.5, .75, 1] : [.25, .5, .75, 1]) vec(r * f, tipV(s) * f);
        if (m.show === null || m.show.includes('u') || ui.band) {
          const [x, y] = at(r + (small ? 24 : 40));
          pen.chip(g, `${trim(tipV(s))} m/s`, x, clamp(y, small ? 16 : bx[1] + 18, h - 18), fs, {c: SPEED, W: w});
        }
      }
      if (ui.pole) { pole(g, ...at(-(small ? 20 : 28)), '+', small); pole(g, ...at(r + (small ? 4 : 6), a - (small ? .36 : .24)), '−', small); }
      if (ui.k) pen.knob(g, ox + r, oy, C.green, 'x', m.hot === 'r' || m.hold === 'r', small ? 11 : 13);
      /* 견줄 막대: 같은 빠르기로 끄는 막대 */
      if (duel) {
        const n = r * th, y0 = oy - r / 2, d = dt * r, Y = y0 + r;
        for (let u = 0, i = 0; u < n - 1e-6; u += d, i++) { g.fillStyle = i % 2 ? '#c3d4f3' : '#d6e2f8'; g.fillRect(sx + u, y0, min(d, n - u), r); }
        rod(sx + n, y0, sx + n, Y);
        const e = at(r);
        if (th < ARC) { vec(r, 8); pen.arrow(g, sx + n + (small ? 6 : 8), oy, sx + n + (small ? 6 : 8) + 8 * (small ? 4.2 : 8.6), oy, SPEED, W); }
        if (ui.area && th > .3) {
          g.beginPath();
          g.arc(ox, oy, r + (small ? 7 : 11), -a0, -a, true);
          g.strokeStyle = C.ink;
          g.lineWidth = 2.6;
          g.stroke();
          pen.span(g, sx, y0 - (small ? 9 : 14), sx + n, y0 - (small ? 9 : 14), C.ink, 2.6, 5);
          pen.chip(g, '절반', ox + r * .56, oy, fs, {c: SPEED});
          pen.chip(g, '직사각형', sx + n / 2, oy, fs, {c: SPEED});
        }
        const ly = min(h - (small ? 18 : 30), oy + Rm - (small ? 2 : 10));
        pen.chip(g, ui.volt ? '도는 막대 0.4 V' : '도는 막대', ox + (small ? 26 : 10), ly, fs, {c: ui.volt ? VOLT : C.ink, W: w});
        pen.chip(g, ui.volt ? '끄는 막대 0.8 V' : '끄는 막대', sx + r * ARC / 2, ly, fs, {c: ui.volt ? VOLT : C.ink, W: w});
      } else {
        const x = small ? sx + 4 : sx, t = (T, y, c, z = 0) => pen.text(g, T, x, y, fs + z, {al: 'left', c: c || C.ink, w: c ? 600 : 500, halo: 0});
        const V1 = ui.band ? (ui.band === 2 ? '0.3 V' : '? V') : ui.volt ? `${num(VR(s), 2)} V` : '? V';
        pen.box(g, x - (small ? 10 : 20), oy - (small ? 38 : 58), small ? 150 : 236, small ? 76 : 112, 12, 'rgba(255,255,255,.86)');
        t(ui.band ? '바깥쪽만 자석' : '막대 양 끝의 전압', oy - (small ? 18 : 30));
        t(V1, oy + (small ? 12 : 18), VOLT, small ? 10 : 18);
      }
      if (!small) pen.text(g, '⊗ 자기장이 화면 속으로 들어가요', bx[2] - 14, bx[3] + 15, 14, {al: 'right', c: '#7a4a20', halo: 0});
    },
  };

  Flow.add('B2-11', {parts: [drag, shove, spin]});
})();
