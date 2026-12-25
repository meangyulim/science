/* III2-04 광전 효과의 이용: 도난 경보기, 화재 경보기, 햇빛을 재는 가로등과 태양 전지. 판정은 III2-04-model.js
   광전관의 금속에서 전자를 떼어 내는 데 2.1 eV, 보랏빛 한 알 3.1 eV, 빨간빛 한 알 1.8 eV. 전자석은 광전류가 가장 셀 때의 30 % 이상이어야 막대를 붙든다 */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still, light} = Flow, M = window.III2_04;
  const {min, max, abs, round, floor, hypot, PI, sin, cos, atan2, random} = Math;
  const EV = nm => M.h * M.freq(nm) / 1.6e-19, E = [EV(M.LIGHT.violet), EV(M.LIGHT.red)], NEED = M.W0 / 1.6e-19, CUR = C.blue, IRON = '#46596a';
  const ground = (g, w, h) => pen.fade(g, 0, 0, w, h, '#fbf0cd', '#fffbee');

  /* 길 p 를 따라 흐르는 전자들 */
  const flow = (g, p, t, on, r, gap) => {
    pen.line(g, p, on ? '#6d8fd0' : '#aeb9c2', r * .75);
    if (!on) return;
    const seg = p.slice(1).map((q, i) => hypot(q[0] - p[i][0], q[1] - p[i][1])), L = seg.reduce((a, b) => a + b, 0);
    for (let d = (t * gap * 1.5) % gap; d < L; d += gap) {
      let u = d, i = 0;
      while (i < seg.length - 1 && u > seg[i]) u -= seg[i++];
      const k = u / (seg[i] || 1);
      pen.ball(g, mix(p[i][0], p[i + 1][0], k), mix(p[i][1], p[i + 1][1], k), r, CUR);
    }
  };
  const cell = (g, x, y, z) => { pen.box(g, x - 13 * z, y - 7 * z, 26 * z, 14 * z, 3 * z, '#5d6a76'); pen.box(g, x + 13 * z, y - 3.5 * z, 4 * z, 7 * z, 1, '#8b98a3'); pen.box(g, x + 3 * z, y - 7 * z, 10 * z, 14 * z, 3 * z, '#d9640c'); };
  const bell = (g, x, y, z, on, t) => {
    const a = on ? sin(t * 38) * .16 : 0;
    if (on) for (const s of [-1, 1]) for (const r of [27, 36]) { g.beginPath(); g.arc(x, y - 2 * z, r * z, s > 0 ? -.55 : PI - .55, s > 0 ? .55 : PI + .55); g.strokeStyle = `rgba(194,58,43,${.45 + .4 * sin(t * 12 + r)})`; g.lineWidth = 3 * z; g.lineCap = 'round'; g.stroke(); }
    g.save();
    g.translate(x, y - 18 * z);
    g.rotate(a);
    pen.dot(g, 0, 34 * z, 5 * z, '#7a5a12');
    g.beginPath();
    g.moveTo(-17 * z, 30 * z);
    g.bezierCurveTo(-13 * z, 20 * z, -14 * z, 4 * z, 0, 2 * z);
    g.bezierCurveTo(14 * z, 4 * z, 13 * z, 20 * z, 17 * z, 30 * z);
    g.closePath();
    g.fillStyle = on ? '#d8452f' : '#c9a24a';
    g.fill();
    pen.box(g, -19 * z, 28 * z, 38 * z, 5 * z, 2, on ? '#b03422' : '#a98330');
    g.restore();
  };
  /* 전자석과 스위치. (x, y) 는 막대의 축, k 는 당기는 쪽으로 기운 정도 0~1 */
  const relay = (g, x, y, z, k, on, t) => {
    const a = mix(-.13, .13, k), L1 = 62 * z, L2 = 40 * z, cy = y + 17 * z, end = [x + cos(a) * L2, y - sin(a) * L2], tip = [x - cos(a) * L1, y + sin(a) * L1], mx = x - L1 + 8 * z;
    /* 자기장이 있을 때의 빛깔 */
    if (on) { g.save(); g.globalAlpha = .35; pen.dot(g, mx, cy + 6 * z, 24 * z, '#ffd97a'); g.restore(); }
    pen.box(g, mx - 9 * z, cy, 18 * z, 44 * z, 2, '#7e8b96');
    for (let i = 0; i < 5; i++) pen.line(g, [[mx - 12 * z, cy + (10 + i * 7) * z], [mx + 12 * z, cy + (7 + i * 7) * z]], '#c8793a', 3.4 * z);
    /* 용수철: 막대를 위로 당긴다 */
    const sy = y - 30 * z, sx = x - L1 * .5, by = y + sin(a) * L1 * .5;
    pen.line(g, [[sx - 10 * z, sy], [sx + 10 * z, sy]], '#8b98a3', 3 * z);
    pen.line(g, Array.from({length: 13}, (_, i) => [sx + (i && i < 12 ? (i % 2 ? 6 : -6) * z : 0), mix(sy, by, i / 12)]), '#6d7c89', 2 * z);
    pen.line(g, [tip, end], IRON, 8 * z);
    pen.dot(g, x, y, 5 * z, '#fff');
    pen.dot(g, x, y, 3 * z, IRON);
    const cx = x + cos(.13) * L2, cq = y + sin(.13) * L2 + 7 * z;
    pen.dot(g, cx, cq, 4.5 * z, '#c8793a');
    if (on && k > .5) pen.arrow(g, mx + 22 * z, y + 2 * z, mx + 22 * z, y + 20 * z, IRON, 3 * z);
    return {coil: [mx, cy], contact: [cx, cq], mx};
  };
  /* 도둑: 발이 (x, f), 키 H */
  const thief = (g, x, f, H, t, go, dir) => {
    const z = H / 100, s = go ? sin(t * 9) : 0, L = (a, b, c, w) => pen.line(g, [a, b].map(p => [x + p[0] * z * dir, f + p[1] * z]), c, w * z);
    pen.dot(g, x - 19 * z * dir, f - 60 * z, 13 * z, '#a8855a');
    pen.box(g, x - 22 * z * dir - 3 * z, f - 76 * z, 6 * z, 6 * z, 1, '#8a6a42');
    L([-3, -40], [-7 - s * 9, -2], '#2c3843', 9);
    L([3, -40], [7 + s * 9, -2], '#37444f', 9);
    for (const k of [-7 - s * 9, 7 + s * 9]) pen.box(g, x + k * z * dir - (dir > 0 ? 3 : 9) * z, f - 5 * z, 12 * z, 5 * z, 2 * z, '#1d262e');
    pen.box(g, x - 11 * z, f - 72 * z, 22 * z, 36 * z, 7 * z, '#f4f1ea');
    for (let i = 0; i < 4; i++) pen.box(g, x - 11 * z, f - (67 - i * 8.6) * z, 22 * z, 4 * z, 1, '#38454f');
    L([4, -66], [15, -52 + s * 3], '#38454f', 6);
    pen.dot(g, x, f - 84 * z, 11 * z, '#f0c9a4');
    g.beginPath();
    g.arc(x, f - 86 * z, 11.6 * z, PI, 0);
    g.fillStyle = '#26323c';
    g.fill();
    pen.box(g, x - 11 * z, f - 86 * z, 22 * z, 6 * z, 2 * z, '#26323c');
    for (const k of [2, 7]) pen.dot(g, x + k * z * dir, f - 83 * z, 1.7 * z, '#fff');
  };

  /* ── 1. 도둑: 빛을 가리면 울리는 경보 ── */
  const st = s => M.burglar({blocked: !!s.b, nm: s.c ? M.LIGHT.red : M.LIGHT.violet});
  const geo = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 6 : 6), B = w - (small ? 6 : 26) - X, f = A.y0 + (h - A.y0) * (small ? .55 : .6), y0 = A.y0 + (small ? 0 : 6), H = (f - y0) * (small ? .68 : .66);
    const z = small ? .62 : min(1.08, (h - f) / 150), px = X + B * (small ? .68 : .66);
    return {X, B, f, y0, H, z, bx: X + B * (small ? .34 : .33), sx: X + B * (small ? .53 : .5), px, py: f + (small ? 32 : 52) * z + (small ? 6 : 4), yb: h - (small ? 9 : 16), lx: X + B * (small ? .925 : .93), half: H * .2};
  };
  const home = .1, at = (G, u) => G.X + u * G.B;
  const burglar = {
    k: '도둑', nick: '도난 경보기', s: {b: 0, c: 0}, b: {b: 0, c: 0}, act: 'b', cols: '.9fr 1fr 1fr .95fr',
    n: {
      b: {i: 1, at: [0, 0], n: '빛줄기', opts: ['지나감', '가려짐'], c: C.ink},
      c: {i: 1, at: [0, 1], n: '비추는 빛', opts: ['보랏빛', '빨간빛'], c: C.ink, col: s => light.dark(E[s.c])},
      I: {at: [1, .5], n: '광전류', plain: 1, c: CUR, f: s => st(s).I, fmt: v => (v > .5 ? '흐름' : '끊김'), tag: () => '', e: s => (s.b ? '빛이 닿지 않아요' : `한 알 ${tint(light.dark(E[s.c]), num(E[s.c], 1) + ' eV')}${s.c ? '로는 모자라요' : '로 떼어 내요'}`)},
      g: {at: [2, .5], n: '전자석', plain: 1, c: IRON, f: s => +st(s).magnet, fmt: v => (v > .5 ? '당김' : '놓침'), tag: () => '', e: s => (st(s).magnet ? '스위치가 열려 있어요' : '용수철이 스위치를 닫아요')},
      a: {at: [3, .5], n: '경보', plain: 1, c: C.red, col: s => (st(s).alarm ? C.red : C.green), f: s => +st(s).alarm, fmt: v => (v > .5 ? '울림' : '조용'), tag: () => '', e: s => (st(s).alarm ? '벨에 전류가 흘러요' : '벨 쪽은 끊겨 있어요')},
    },
    l: [['b', 'I'], ['c', 'I'], ['I', 'g', '전류가 자석을 만들어요'], ['g', 'a', '막대가 스위치예요']],
    claim({s}) {
      if (s.c) return s.b ? '빨간빛으로는<br>언제나 울려요' : '빛이 닿는데도 울려요.<br>전자가 나오지 않아서예요';
      return s.b ? '빛이 끊기니 전류도 끊겨서<br>경보가 울려요' : '전류가 막대를 붙들고 있어서<br>조용해요';
    },
    enter(m, S) {
      const q = m.mem;
      q.t = q.t || 0;
      q.ph = [];
      q.j = q.j ?? 1;
      q.u = q.u ?? home;
      if (!S.from && S.s) q.u = S.s.b ? (still ? null : q.u) : home;
      q.dir = 1;
    },
    steps: [
      {
        k: '예상', h: '빛을 가리면 전류가 끊겨요.<br>그런데도 경보가 울릴까요?', p: '천장의 빛이 바닥의 광전관에 닿는 동안 전류가 흘러요. 도둑이 금고로 가려면 이 빛을 지나야 해요.',
        s: {b: 0, c: 0}, show: [], fix: 1, ui: {}, ask: ['안 울린다', '울린다'], ok: 1,
        a: {
          h: '빛이 끊기는 순간<br>경보가 울려요', s: {b: 1}, show: ['a'], ui: {},
          p: ['전류가 끊기면 벨도 멈출 것 같지요. 그런데 전류가 끊긴 순간부터 울려요.', '맞아요. 전류가 흐를 때는 조용하다가, 끊긴 순간부터 울려요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '광전류', h: '빛이 닿는 동안에는<br>전자가 튀어나와 흘러요', p: '광자가 광전관의 금속판에서 전자를 하나씩 떼어 내요. 이 전자의 흐름이 <b>광전류</b>예요. 바닥 아래에서 파란 점을 따라가 보세요.',
        s: {b: 0, c: 0}, show: ['I'], lit: ['b', 'c', 'I'], ui: {},
      },
      {
        k: '전자석', h: '전류가 만든 전자석이<br>쇠막대를 붙들고 있어요', p: '막대의 왼쪽이 내려가 있으니 오른쪽 끝은 떠 있어요. 스위치가 열려서 벨 쪽에는 전류가 흐르지 못해요.',
        s: {b: 0, c: 0}, show: ['I', 'g', 'a'], lit: ['I', 'g', 'a'], ui: {},
      },
      {
        k: '끊기면', h: '전류가 끊기면<br>전자석이 막대를 놓쳐요', p: '용수철이 막대를 끌어 올려 스위치가 닫혀요. 그러면 벨 쪽에 전류가 흐르기 시작해요. 실제로는 거의 한순간에 일어나요.',
        s: {b: 1, c: 0}, ui: {},
      },
      {
        k: '빨간빛', h: '빨간빛으로 바꾸면<br>도둑이 없어도 울려요', p: '이 금속에서 전자를 떼어 내려면 2.1 eV가 필요해요. 빨간빛은 한 알이 1.8 eV라, 아무리 밝아도 전류를 만들지 못해요.',
        s: {b: 0, c: 1}, act: 'c', ui: {bar: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => burglar.claim(m), p: '도둑을 끌어서 빛줄기를 지나가 보세요. 비추는 빛의 색도 바꿔 보세요.', s: {b: 0, c: 0}, ui: {k: 1, bar: 1}},
      {
        k: '문제', tasks: [
          {
            h: '도둑이 없는데도 울려요.<br>경보기를 고쳐 보세요', p: '평소에는 조용하고, 빛이 가려질 때만 울려야 해요. 무엇을 바꿔야 할까요?',
            s: {b: 0, c: 1}, show: [], ui: {}, btn: '확인', ok: m => !st(m.s).alarm,
            yes: '맞았어요. 이제 조용해요', yp: '빛이 센지보다 한 알의 에너지가 먼저예요. 한 알에 2.1 eV가 넘는 빛을 써야 광전류가 흘러서 전자석이 막대를 붙들어요.',
            no: ({s}) => (s.b ? '빛이 가려져 있어요. 도둑이 없을 때 조용해야 해요.' : '빛이 닿고 있는데 전류가 흐르지 않아요. 빛의 무엇이 모자랄까요?'),
          },
          {
            h: '경보가 울리는 순간에<br>일어나는 일은 무엇일까요?', p: '도둑이 빛줄기로 들어서는 순간을 떠올려 보세요.',
            s: {b: 0, c: 0}, show: [], fix: 1, ui: {}, then: m => m.set({b: 1}, 'b'),
            ask: ['광전류가<br>가장 세진다', '전자석이 더<br>세게 당긴다', '빛의 진동수가<br>작아진다', '전류가 끊겨<br>막대를 놓친다', '전자가 더 많이<br>튀어나온다'], ok: 3,
            yes: '맞았어요.<br>힘을 잃어서 울리는 거예요', yp: '빛이 가려져 광전자가 나오지 않으니 광전류가 0이 돼요. 전자석이 막대를 놓치고, 용수철이 스위치를 닫아요.',
            why: ['광전관에 빛이 닿고 있을 때의 이야기예요. 도둑은 빛을 어떻게 했나요?', '전자석은 전류로 만든 자석이에요. 빛이 가려지면 전류가 어떻게 될까요?', '도둑은 빛을 가렸을 뿐, 등에서 나오는 빛의 색은 그대로예요.', '', '전자는 광자가 닿아야 튀어나와요. 지금 광전관에 광자가 오고 있나요?'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 'x', x: at(G, m.mem.u ?? home), y: G.f - G.H / 2, w: G.H * .32, h: G.H * .6}]; },
    pull(m, id, x) { const G = geo(m), q = m.mem, u = clamp((x - G.X) / G.B, .06, .46); if (abs(u - q.u) > .002) q.dir = u > q.u ? 1 : -1; q.u = u; const b = +M.blocks(at(G, u), G.half, G.bx); if (b !== m.s.b) m.set({b}, 'b'); },
    tick(m, e) {
      const q = m.mem;
      q.t = (q.t || 0) + e;
      if (!m.w) return;
      const G = geo(m), mid = (G.bx - G.X) / G.B, hw = G.half / G.B;
      q.u ??= mid;
      if (m.hold !== 'x') {
        const in0 = abs(q.u - mid) < hw, to = m.s.b ? (in0 ? q.u : mid) : in0 ? home : q.u, d = to - q.u;
        q.go = abs(d) > .002;
        if (q.go) { q.dir = d > 0 ? 1 : -1; q.u += still ? d : clamp(d, -.36 * e, .36 * e); }
      } else q.go = true;
      q.blk = M.blocks(at(G, q.u), G.half, G.bx);
      const on = !q.blk && !m.s.c;
      q.j = still ? +on : clamp((q.j ?? 1) + (on ? 1 : -1) * e * 6, 0, 1);
      q.pc = (q.pc || 0) + e * 2.6;
      q.ph = q.ph || [];
      while (q.pc >= 1) { q.pc--; q.ph.push({d: 0, x: random() * 2 - 1}); }
      const end = q.blk ? G.f - G.H * .97 - G.y0 : G.f - G.y0 + 10;
      q.ph = q.ph.filter(p => (p.d += (m.small ? 95 : 190) * e) < end);
      q.el = (q.el || []).filter(p => (p.t += e * 2.2) < 1);
      if (on && random() < e * 5) q.el.push({t: 0, y: random()});
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, q = m.mem, G = geo(m), {X, B, f, y0, H, z, bx, sx, px, py, yb, lx} = G, fs = m.fs, t = q.t || 0, blk = q.blk, on = !blk && !s.c, ring = !on, rgb = light.rgb(E[s.c]), u = at(G, q.u ?? home);
      ground(g, w, h);
      const x9 = small ? w : w, wall = small ? 0 : X - 14;
      pen.fade(g, wall, 0, x9 - wall, f, '#efe3f0', '#f8f0ec');
      pen.box(g, wall, f, x9 - wall, small ? 5 : 9, 0, '#b79a7c');
      pen.box(g, wall, f + (small ? 5 : 9), x9 - wall, h - f, 0, '#fffdf8');
      /* 금고 */
      const sh = H * .74, sw = sh * .86;
      pen.box(g, sx, f - sh, sw, sh, 6, '#66757f');
      pen.box(g, sx + sw * .1, f - sh * .9, sw * .8, sh * .78, 4, '#82919b');
      pen.dot(g, sx + sw * .48, f - sh * .5, sh * .15, '#d9b13f');
      for (let i = 0; i < 3; i++) { const a = i * PI / 3 + .3; pen.line(g, [[sx + sw * .48 - cos(a) * sh * .21, f - sh * .5 - sin(a) * sh * .21], [sx + sw * .48 + cos(a) * sh * .21, f - sh * .5 + sin(a) * sh * .21]], '#b48e25', small ? 2 : 4); }
      /* 빛줄기: 도둑이 가리면 머리에서 끊긴다 */
      const bw = small ? 9 : 17, stop = blk ? f - H * .97 : f + 2;
      pen.area(g, [[bx - bw * .7, y0 + 6], [bx + bw * .7, y0 + 6], [bx + bw, stop], [bx - bw, stop]], light.css(rgb, .3));
      for (const p of q.ph || []) if (p.d > (small ? 16 : 26)) light.packet(g, bx + p.x * bw * .4, y0 + p.d, PI / 2, E[s.c], t, small);
      light.lamp(g, bx, y0 + (small ? 16 : 26), PI / 2, light.css(rgb), small ? .55 : .85);
      thief(g, u, f, H, t, q.go && !still, q.dir || 1);
      if (ui.k && m.hold !== 'x') { const y = f - H - (small ? 8 : 16); if (u < bx - H * .3 || u > bx + H * .3) pen.knob(g, u, y - (small ? 4 : 6), C.ink, 'x', m.hot === 'x', small ? 10 : 13); }
      /* 바닥 아래: 광전관 */
      const R = (small ? 27 : 40) * z, ty = f + (small ? 5 : 9) + R + 3 * z, Rl = relay(g, px, py, z * (small ? 1.05 : 1.1), q.j ?? 1, on, t);
      const wr = small ? 2.8 : 4.6, gp = small ? 15 : 24, z2 = z * (small ? 1.05 : 1.1);
      flow(g, [[bx + R * .3, ty], [bx + R * 1.6, ty], [bx + R * 1.6, py + 24 * z2], [Rl.mx - 12 * z2, py + 24 * z2]], t, on, wr, gp);
      flow(g, [[Rl.mx + 12 * z2, py + 54 * z2], [Rl.mx + 20 * z2, py + 54 * z2], [Rl.mx + 20 * z2, yb], [bx - R * .62, yb], [bx - R * .62, ty + R * .5]], t, on, wr, gp);
      pen.dot(g, bx, ty, R, 'rgba(206,226,238,.75)');
      g.strokeStyle = '#8fa6b5';
      g.lineWidth = small ? 1.6 : 2.4;
      g.stroke();
      g.beginPath();
      g.arc(bx + R * .12, ty, R * .74, PI * .62, PI * 1.38);
      g.strokeStyle = '#7e8b96';
      g.lineWidth = small ? 4 : 6.5;
      g.stroke();
      pen.line(g, [[bx + R * .3, ty - R * .5], [bx + R * .3, ty + R * .5]], '#c8793a', small ? 2.4 : 4);
      for (const p of q.el || []) pen.ball(g, mix(bx - R * .52, bx + R * .3, p.t), ty + (p.y - .5) * R * .7, small ? 2.8 : 4.6, CUR);
      cell(g, (bx + Rl.mx) / 2, yb, z * (small ? 1 : 1.15));
      /* 벨 회로 */
      const by = f + (h - f) * .47, tw = f + (small ? 14 : 22);
      flow(g, [[Rl.contact[0], Rl.contact[1] + 5 * z], [Rl.contact[0], yb], [lx, yb], [lx, by + 14 * z]], t, ring && (q.j ?? 1) < .3, wr, gp);
      flow(g, [[lx, by - 18 * z], [lx, tw], [px, tw], [px, py - 5 * z]], t, ring && (q.j ?? 1) < .3, wr, gp);
      cell(g, (Rl.contact[0] + lx) / 2, yb, z * (small ? 1 : 1.15));
      bell(g, lx, by, (small ? .74 : 1.08), ring && (q.j ?? 1) < .3, t);
      if (!small) {
        const o = {halo: 4, hc: '#fffdf8', c: C.soft};
        pen.text(g, '광전관', bx - R - 10, ty, 15, {...o, al: 'right'});
        pen.text(g, '전자석', Rl.mx - 20 * z, py + 46 * z, 15, {...o, al: 'right'});
        pen.text(g, '스위치', Rl.contact[0] + 12, Rl.contact[1] + 2, 15, {...o, al: 'left'});
      } else pen.text(g, '광전관', bx - R - 5, ty, 12.5, {halo: 0, c: C.soft, al: 'right'});
      if (ring && (q.j ?? 1) < .3) pen.chip(g, '따르릉!', lx, f - (small ? 14 : 24), fs, {c: C.red, W: w});
      else pen.chip(g, '조용', lx, f - (small ? 14 : 24), fs, {c: C.green, W: w});
      if (ui.bar) {
        /* 한 알의 에너지와 떼어 내는 데 드는 에너지 */
        const L = small ? 92 : 200, x = w - (small ? 8 : 26) - L, y = y0 + (small ? 4 : 10), k = (L - (small ? 12 : 28)) / 3.4, x0 = x + (small ? 6 : 14), bh = small ? 14 : 24;
        pen.box(g, x, y, L, small ? 64 : 104, 10, 'rgba(255,255,255,.94)');
        pen.text(g, `한 알 ${num(E[s.c], 1)} eV`, x0, y + (small ? 12 : 21), small ? 12.5 : 15.5, {al: 'left', halo: 0, c: light.dark(E[s.c]), w: 600});
        pen.box(g, x0, y + (small ? 22 : 37), E[s.c] * k, bh, 3, light.css(rgb));
        pen.line(g, [[x0 + NEED * k, y + (small ? 18 : 31)], [x0 + NEED * k, y + (small ? 41 : 68)]], C.ink, small ? 2 : 3);
        pen.text(g, `${num(NEED, 1)} eV 필요`, x0 + NEED * k, y + (small ? 51 : 84), small ? 12.5 : 14.5, {halo: 0, w: 600});
      }
    },
  };

  /* ── 2. 연기: 빛이 닿으면 울리는 경보 ── */
  const fire = s => M.fire({smoke: s.k / 100}), BLUE = 2.7;
  const box = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 8 : 10), B = w - (small ? 8 : 26) - X, y0 = A.y0 + (small ? 4 : 22), y1 = h - (small ? 12 : 34), W = B * (small ? .7 : .7), direct = m.ui.direct, ly = y0 + (y1 - y0) * .34;
    return {X, B, y0, y1, W, ly, lx: X + (small ? 34 : 62), ax: X + W - (small ? 12 : 22), sx: X + W * (direct ? .8 : .56), sy: direct ? ly : y1 - (small ? 20 : 40), lxb: X + B * (small ? .87 : .87), hit: small ? 30 : 58};
  };
  const smoke = {
    k: '연기', nick: '화재 경보기', s: {k: 40}, b: {k: 40}, act: 'k', cols: '1fr 1fr 1fr .9fr',
    n: {
      k: {i: 1, at: [0, 0], n: '들어온 연기', u: '%', min: 0, max: 100, step: 5, c: '#6b6560'},
      L: {at: [1, 0], n: '센서에 닿는 빛', u: '%', c: light.dark(BLUE), f: s => fire(s).light * 100, e: s => (s.k ? '연기에 부딪혀 튄 빛' : '모두 검은 벽으로 가요')},
      I: {at: [2, 0], n: '광전류', u: '%', c: CUR, f: s => fire(s).I * 100, e: s => (s.k ? '닿은 광자 수에 비례해요' : '떼어 낼 빛이 없어서 0')},
      a: {at: [3, 0], n: '경보', plain: 1, c: C.red, col: s => (fire(s).alarm ? C.red : C.green), f: s => +fire(s).alarm, fmt: v => (v > .5 ? '울림' : '조용'), tag: () => '', e: s => (s.k ? '전류가 생겨서 울려요' : '전류가 없어서 조용해요')},
    },
    l: [['k', 'L', '연기가 빛을 튕겨요'], ['L', 'I', '광자가 전자를 떼어요'], ['I', 'a', '생기면 울려요']],
    claim({s, b}) {
      if (!s.k) return '연기가 없으면<br>센서는 깜깜해요';
      return s.k === b.k ? '연기가 빛을 튕겨서<br>센서에 전류가 생겨요' : `연기가 ${Flow.times(s.k / b.k)}면<br>광전류도 ${Flow.times(s.k / b.k)}예요`;
    },
    enter(m) { const q = m.mem; q.t = q.t || 0; q.ph = []; q.p = q.p || Array.from({length: 46}, (_, i) => ({x: i * .7549 % 1, y: i * .5698 % 1, r: 1 + i % 3 * .5, a: i * 2.4})); q.f = 0; },
    steps: [
      {
        k: '예상', h: '연기가 들어오면 옆에 숨은<br>센서에는 무슨 일이 생길까요?', p: '화재 경보기 속의 빛은 곧게 나아가 검은 벽에 닿아요. 센서는 빛이 지나는 길에서 비켜나 있어요.',
        s: {k: 0}, show: [], fix: 1, ui: {}, ask: ['그대로 깜깜하다', '없던 빛이 닿는다'], ok: 1,
        a: {
          h: '연기에 부딪힌 빛이<br>센서로 튀어 들어와요', s: {k: 40}, show: ['a'], ui: {},
          p: ['연기가 빛을 가리기만 할 것 같지요. 그런데 연기 알갱이는 빛을 사방으로 튕겨요.', '맞아요. 연기 알갱이가 빛을 사방으로 튕겨서 센서에도 닿아요.'],
        },
        go: '평소에는 어떨까요?',
      },
      {
        k: '평소', h: '연기가 없으면<br>센서에 빛이 닿지 않아요', p: '빛이 있어도 센서에 닿지 않으면 떼어 낼 전자가 없어요. 광전류가 0이라 조용해요.',
        s: {k: 0}, show: ['L', 'I', 'a'], ui: {},
      },
      {
        k: '산란', h: '튄 빛이 센서에 닿으면<br>전류가 생겨요', p: '알갱이에 부딪힌 빛이 여러 방향으로 흩어지는 것을 <b>산란</b>이라고 해요. 전류가 생기는 순간 경보가 울려요.',
        s: {k: 40}, b: {k: 40}, ui: {},
      },
      {
        k: '짙은 연기', h: '연기가 2배로 짙으면<br>전류도 2배예요', p: '튀어 들어오는 광자가 많아지고, 광자 하나가 전자를 하나씩 떼어 내니까요.',
        s: {k: 80}, ui: {},
      },
      {
        k: '견주기', h: '도난 경보기와는<br>반대로 움직여요', p: '도난 경보기는 전류가 <b>끊길 때</b>, 화재 경보기는 전류가 <b>생길 때</b> 울려요. 같은 광전 효과인데 회로를 다르게 이었어요.',
        s: {k: 40}, lit: ['I', 'a'], fix: 1, ui: {cmp: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => smoke.claim(m), p: '연기의 양을 바꿔 보세요. 빛은 실제보다 아주 느리게 그렸어요.', s: {k: 60}, ui: {}},
      {
        k: '문제', tasks: [
          {
            h: '센서를 빛이 지나는 길 위에<br>달면 어떻게 될까요?', p: '경보는 센서에 전류가 생길 때 울려요. 지금은 연기가 없어요.',
            s: {k: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {}, after: {direct: 1}, ask: ['연기 때만 울린다', '평소에도 늘 울린다', '절대 울리지 않는다'], ok: 1,
            yes: '맞았어요. 늘 울려요', yp: '연기가 없어도 빛이 곧바로 닿아 전류가 흘러요. 그래서 센서를 길 옆에 숨겨서, 튄 빛만 받게 해요.',
            why: ['센서가 빛의 길 위에 있으면 연기가 없을 때도 빛이 닿아요.', '', '빛이 닿으면 전자가 튀어나와 전류가 생겨요.'],
          },
          {
            h: '연기가 짙어지면<br>광전류는 어떻게 될까요?', p: '경보가 이미 울리고 있어요. 연기는 점점 짙어지고 있어요.',
            s: {k: 25}, show: [], fix: 1, ui: {}, then: m => m.to({k: 75}, 1600), ask: ['작아진다', '그대로다', '커진다'], ok: 2,
            yes: '맞았어요. 커져요', yp: '연기가 많을수록 튀는 광자가 많아져요. 센서에 닿는 광자가 많아지니 떼어 내는 전자도 많아져요.',
            why: ['연기가 빛을 가려서 줄어드는 것은 곧게 가는 빛이에요. 센서에 닿는 것은 어떤 빛이었나요?', '광전류는 센서에 닿는 광자의 수에 비례해요.', ''],
          },
        ],
      },
    ],
    tick(m, e) {
      const q = m.mem;
      q.t = (q.t || 0) + e;
      if (!m.w || !q.p) return;
      const G = box(m), v = (m.small ? 95 : 190) * e, k = m.s.k / 100;
      q.p.forEach(p => { p.x = (p.x + cos(p.a + q.t * .3) * e * .035 + 1) % 1; p.y = (p.y + sin(p.a * 1.7 + q.t * .4) * e * .05 + 1) % 1; });
      q.pc = (q.pc || 0) + e * 2.1;
      q.ph = q.ph || [];
      while (q.pc >= 1) { q.pc--; q.ph.push({x: G.lx, y: G.ly + (random() - .5) * (m.small ? 8 : 16), a: 0, at: random() < .15 + k * .62 && k > 0 ? mix(G.lx + 30, G.ax - 20, .15 + random() * .7) : 1e9}); }
      q.f = max(0, (q.f || 0) - e * 1.4);
      q.ph = q.ph.filter(p => {
        p.x += cos(p.a) * v;
        p.y += sin(p.a) * v;
        if (!p.sc && p.x >= p.at) { p.sc = 1; p.hit = random() < .62; p.a = p.hit ? atan2(G.sy - p.y, G.sx + (random() - .5) * G.hit * .5 - p.x) : random() * 2 * PI; }
        if ((p.hit || m.ui.direct) && hypot(p.x - G.sx, p.y - G.sy) < G.hit * .5) { q.f = 1; return false; }
        return p.x > G.X + 4 && p.x < G.ax && p.y > G.y0 + 6 && p.y < G.y1 - 6;
      });
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, q = m.mem, fs = m.fs, t = q.t || 0;
      ground(g, w, h);
      if (ui.cmp) { compare(g, w, h, m, t); return; }
      const G = box(m), {X, y0, y1, W, ly, lx, ax, sx, sy, lxb, hit} = G, on = s.k > 0 || ui.direct, z = small ? .62 : 1;
      /* 경보기 속: 앞을 잘라 낸 모습 */
      g.save();
      g.shadowColor = 'rgba(90,70,20,.22)';
      g.shadowBlur = 10;
      g.shadowOffsetY = 3;
      pen.box(g, X, y0, W, y1 - y0, small ? 12 : 22, '#e9e6df');
      g.restore();
      const p0 = small ? 6 : 11;
      pen.box(g, X + p0, y0 + p0, W - p0 * 2, y1 - y0 - p0 * 2, small ? 8 : 14, '#3a464f');
      /* 빛의 길과 검은 벽 */
      const c = light.rgb(BLUE);
      pen.area(g, [[lx, ly - 8 * z], [ax, ly - 13 * z], [ax, ly + 13 * z], [lx, ly + 8 * z]], light.css(c, .3));
      pen.box(g, ax, ly - 40 * z, 9 * z, 80 * z, 2, '#11181d');
      /* 연기 */
      const n = round(s.k / 100 * (small ? 34 : 46));
      (q.p || []).slice(0, n).forEach(p => pen.dot(g, X + p0 + 12 + p.x * (W - p0 * 2 - 24), y0 + p0 + 10 + p.y * (y1 - y0 - p0 * 2 - 20), p.r * (small ? 2.6 : 4.4), 'rgba(214,208,200,.62)'));
      g.save();
      g.beginPath();
      g.rect(X + p0, y0 + p0, W - p0 * 2, y1 - y0 - p0 * 2);
      g.clip();
      for (const p of q.ph || []) light.packet(g, p.x, p.y, p.a, BLUE, t, small);
      g.restore();
      pen.box(g, X + p0, ly - 30 * z, lx - X - p0 - 4 * z, 60 * z, 4, '#a9b6c0');
      light.lamp(g, lx, ly, 0, light.css(c), small ? .5 : .85);
      /* 센서와 벨 */
      if (!ui.direct) pen.box(g, sx - hit * 1.15, sy - hit * .72, 6 * z, hit * 1.1, 2, '#11181d');
      if (q.f > 0) { g.save(); g.globalAlpha = q.f * .7; pen.dot(g, sx, sy, hit * .95, '#ffe08a'); g.restore(); }
      const wr = small ? 2.8 : 4.6, gp = small ? 15 : 24, by = y0 + (y1 - y0) * .42, yb = y1 - (small ? 13 : 26);
      flow(g, ui.direct ? [[sx, sy + hit * .3], [sx, yb], [lxb, yb], [lxb, by + 20 * z]] : [[sx + hit * .5, yb], [lxb, yb], [lxb, by + 20 * z]], t, on, wr, gp);
      if (ui.direct) pen.box(g, sx - hit * .18, sy - hit * .5, hit * .36, hit, 4, '#d9b13f'); else pen.box(g, sx - hit * .5, sy - hit * .18, hit, hit * .36, 4, '#d9b13f');
      bell(g, lxb, by, small ? .8 : 1.35, on, t);
      pen.chip(g, on ? '따르릉!' : '조용', lxb, by - (small ? 42 : 74), fs, {c: on ? C.red : C.green, W: w});
      const px = small ? 12.5 : 15, o = {halo: 4, hc: '#3a464f', c: '#eef3f6'};
      pen.text(g, '센서', ui.direct ? sx - hit * .35 : sx - hit * 1.3, ui.direct ? sy + hit * .85 : sy, px, {...o, al: 'right'});
      if (!small) { pen.text(g, '검은 벽', ax - 14, ly - 54, px, {...o, al: 'right'}); pen.text(g, '등', lx - 24, ly + 46, px, o); }
      if (!small) pen.text(g, `광전류 ${ui.direct ? 100 : num(s.k)} %`, (X + W + lxb) / 2 - 14, yb + 26, 15, {halo: 0, c: CUR, w: 600});
    },
  };
  /* 두 경보기를 시간에 따라 견준다: 전류와 벨 */
  const compare = (g, w, h, m, t) => {
    const {A, small} = m, X = A.x0 + (small ? 8 : 14), B = w - (small ? 8 : 26) - X, y0 = A.y0 + (small ? 2 : 20), gp = small ? 8 : 18, H = (h - y0 - (small ? 8 : 26) - gp) / 2, now = still ? 1 : (t * .22) % 1.25;
    [['도난 경보기', '빛이 가려지면', 0], ['화재 경보기', '연기가 들어오면', 1]].forEach(([name, when, k], i) => {
      const y = y0 + i * (H + gp), x0 = X + (small ? 92 : 190), W = B - (x0 - X) - (small ? 12 : 26), half = x0 + W * .48, hh = (H - (small ? 34 : 66)) / 2, ya = y + (small ? 24 : 46), yb = ya + hh + (small ? 8 : 16);
      pen.box(g, X, y, B, H, 12, 'rgba(255,255,255,.92)');
      pen.text(g, name, X + (small ? 8 : 18), y + (small ? 13 : 26), small ? 13.5 : 18, {al: 'left', halo: 0, w: 600});
      pen.line(g, [[half, y + (small ? 18 : 36)], [half, yb + hh]], '#b9c4cc', 1.6, [4, 4]);
      pen.text(g, when, half, y + (small ? 12 : 22), small ? 12.5 : 15, {halo: 0, c: C.soft});
      const end = x0 + W * min(1, now), row = (yy, c, a, b, t1) => {
        const top = yy + 2, bot = yy + hh - 2, P = a ? [[x0, top], [half, top], [half, bot], [x0 + W, bot]] : [[x0, bot], [half, bot], [half, top], [x0 + W, top]];
        g.save();
        g.globalAlpha = .22;
        pen.line(g, P, c, small ? 3 : 5);
        g.restore();
        g.save();
        g.beginPath();
        g.rect(x0 - 4, yy - 6, end - x0 + 4, hh + 12);
        g.clip();
        pen.line(g, P, c, small ? 3 : 5);
        g.restore();
        pen.text(g, t1, x0 - (small ? 7 : 16), yy + hh / 2, small ? 12.5 : 16, {al: 'right', halo: 0, c, w: 600});
      };
      row(ya, CUR, !k, k, '광전류');
      row(yb, C.red, 0, 1, '벨');
      if (now > .48) pen.text(g, '울림', x0 + W * .74, yb + (small ? 14 : 24), small ? 12.5 : 16, {halo: 0, c: C.red, w: 600});
      pen.text(g, k ? '생김' : '끊김', x0 + W * .74, ya + (k ? (small ? 14 : 24) : hh - (small ? 11 : 18)), small ? 12.5 : 16, {halo: 0, c: CUR, w: 600});
    });
  };

  /* ── 3. 햇빛: 어두워지면 켜지는 가로등, 받은 만큼 흐르는 태양 전지 ── */
  const sun = s => M.sunlight(s.t) * (s.c ? .5 : 1), cur = s => M.photoCurrent(sun(s)), lamp = s => M.relay(cur(s)).closed, clock = v => `${floor(v + 1e-6)}:${String(round((v % 1) * 60)).padStart(2, '0')}`, AMP = 2, LIT = '#a86a00';
  const land = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 6 : 10), B = w - (small ? 6 : 26) - X, f = h - (small ? 26 : 52), top = A.y0 + (small ? 16 : 34);
    return {X, B, f, top, cx: X + B * .5, rx: B * (small ? .44 : .45), ry: f - top - (small ? 8 : 10), hx: X + B * (small ? .3 : .31), px: X + B * (small ? .76 : .72)};
  };
  const spot = (G, t) => { const a = PI * (1 - (t - 6) / 12); return [G.cx + cos(a) * G.rx, G.f - sin(a) * G.ry]; };
  const day = {
    k: '햇빛', nick: '햇빛을 재는 장치', s: {t: 12, c: 0}, b: {t: 12, c: 0}, act: 't', cols: '1fr 1.05fr 1.2fr', fork: 'L',
    n: {
      t: {i: 1, at: [0, 0], n: '시각', min: 5, max: 20, step: .25, x0: 5, c: C.ink, fmt: clock, tag: () => ''},
      c: {i: 1, at: [0, 1], n: '하늘', opts: ['맑음', '흐림'], c: '#5a7488'},
      L: {at: [1, .5], n: '햇빛의 세기', u: '%', c: C.orange, t: C.orangeT, f: s => sun(s) * 100, hi: () => 105, tag: () => '', e: s => (sun(s) < .005 ? '해가 졌어요' : s.c ? '구름이 절반을 가려요' : '맑은 한낮이 100 %')},
      S: {at: [2, 0], n: '태양 전지의 전류', u: 'A', d: 1, c: CUR, f: s => cur(s) * AMP, hi: () => AMP * 1.08, e: s => `${tint(C.orangeT, num(sun(s) * 100) + ' %')} × 2 A`},
      R: {at: [2, 1], n: '가로등', plain: 1, c: LIT, col: s => (lamp(s) ? LIT : '#5d6a76'), f: s => +lamp(s), fmt: v => (v > .5 ? '켜짐' : '꺼짐'), tag: () => '', e: s => (lamp(s) ? '30 %보다 약해서 막대를 놓쳤어요' : '전자석이 막대를 붙들고 있어요')},
    },
    l: [['t', 'L'], ['c', 'L'], ['L', 'S'], ['L', 'R', '빛이 전류를 만들어요']],
    claim({s}) {
      if (sun(s) < .005) return '해가 지면 전류가 0이라<br>가로등이 켜져요';
      return lamp(s) ? `햇빛이 ${num(sun(s) * 100)} %라<br>가로등이 켜졌어요` : `햇빛이 ${num(sun(s) * 100)} %라<br>전류가 ${num(cur(s) * AMP, 1)} A 흘러요`;
    },
    enter(m, S) { const q = m.mem; q.t = q.t || 0; q.a = q.a || 0; if (S.from) { m.s.t = S.from; m.to({t: S.s.t}, 2600); } },
    steps: [
      {
        k: '예상', h: '해가 지면 가로등을<br>저절로 켜는 것은 무엇일까요?', p: '아무도 스위치를 누르지 않는데 어두워지면 켜져요. 흐린 날에는 더 일찍 켜지기도 해요.',
        s: {t: 14, c: 0}, show: [], fix: 1, ui: {}, ask: ['맞춰 둔 시계', '줄어든 전류', '세진 전류'], ok: 1,
        a: {
          h: '햇빛이 약해져 전류가 줄면<br>가로등이 켜져요', s: {t: 18}, show: ['L', 'R'], ui: {},
          p: ['시계라면 흐린 날에도 같은 시각에 켜져야 해요. 이 가로등은 햇빛을 재고 있어요.', '맞아요. 이 가로등은 햇빛이 만드는 전류를 재고 있어요.', '어두워지면 닿는 광자가 줄어요. 그래서 전류도 줄어요.'],
        },
        go: '낮에는 어떨까요?',
      },
      {
        k: '낮', h: '낮에는 전류가 흘러서<br>스위치를 열어 둬요', p: '햇빛이 만든 광전류가 전자석으로 흘러요. 전자석이 막대를 붙들고 있으니 가로등이 꺼져 있어요. 도난 경보기와 같은 구조예요.',
        s: {t: 12, c: 0}, show: ['L', 'R'], lit: ['t', 'L', 'R'], ui: {zoom: 1},
      },
      {
        k: '해 질 녘', h: '전류가 줄어 막대를 놓치면<br>스위치가 닫혀요', p: '이 가로등은 햇빛이 한낮의 30 %보다 약해지면 전자석이 버티지 못해요. 17시에는 26 %예요.',
        s: {t: 17, c: 0}, from: 13, show: ['L', 'R'], lit: ['t', 'L', 'R'], ui: {zoom: 1},
      },
      {
        k: '태양 전지', h: '태양 전지는 전류를<br>받은 만큼 내보내요', p: '광자가 2배로 오면 떼어 내는 전자도 2배예요. 전류의 크기가 곧 밝기라서, 밝기를 재는 조도계에도 같은 원리를 써요. 선풍기는 태양 전지로 돌아요.',
        s: {t: 12, c: 0}, b: {t: 12, c: 1}, act: 'c', show: ['L', 'S'], lit: ['c', 'L', 'S'], ui: {},
      },
      {k: '바꿔 보기', free: 1, h: m => day.claim(m), p: '해를 끌어서 시각을 바꾸고, 하늘을 흐리게도 해 보세요. 자동문도 빛이 가려져 전류가 끊기는 것을 알아채요.', s: {t: 15, c: 0}, ui: {k: 1, zoom: 1}},
      {
        k: '문제', tasks: [
          {
            h: '흐린 날에는 가로등이<br>몇 시부터 켜질까요?', p: '햇빛이 30 %보다 약해지면 켜져요. 오후에 처음 켜지는 시각으로 해를 옮겨 보세요.',
            s: {t: 13, c: 1}, b: {t: 12, c: 1}, show: ['L'], fix: ['c'], ui: {k: 1, hide: 1}, btn: '확인', ok: ({s}) => s.t > 12 && lamp(s) && !lamp({...s, t: s.t - .25}), after: {hide: 0, zoom: 1},
            yes: '맞았어요. 15시 45분이에요', yp: '이때 햇빛이 28 %로 처음 30 %보다 약해져요. 맑은 날에는 17시가 되어야 켜지니, 흐린 날에는 더 일찍 켜져요.',
            no: ({s}) => (s.t < 12 ? '오전이에요. 해가 지는 쪽으로 옮겨 보세요.' : lamp(s) ? '켜져 있기는 해요. 더 이른 시각에 이미 켜지지 않았을까요?' : `아직 ${num(sun(s) * 100)} %라 전자석이 막대를 붙들고 있어요.`),
          },
          {
            h: '태양 전지에 닿는 빛이<br>2배가 되면 전류는?', p: '구름이 걷혀서 햇빛의 세기가 2배로 늘어요. 지금은 50 %예요.',
            s: {t: 12, c: 1}, b: {t: 12, c: 1}, act: 'c', show: ['L'], fix: 1, ui: {}, then: m => m.set({c: 0}, 'c'), ask: ['절반이 된다', '그대로다', '2배가 된다'], ok: 2,
            yes: '맞았어요. 2배가 돼요', yp: '광자의 수가 2배니까 떼어 내는 전자도 2배예요. 경보기, 광센서, 태양 전지, CCD는 모두 이렇게 빛을 알갱이로 받아요.',
            why: ['빛이 세지면 1초에 오는 광자가 많아져요.', '전자는 광자 하나에 하나씩 나와요. 광자의 수가 달라졌어요.', ''],
          },
          {
            h: '전류가 <b>생길 때</b><br>일을 시작하는 장치는?', p: '나머지 둘은 전류가 끊기거나 크게 줄 때 일을 시작해요.',
            s: {t: 12, c: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {board: 1}, after: {board: 2}, ask: ['도난 경보기', '화재 경보기', '가로등'], ok: 1,
            yes: '맞았어요. 화재 경보기예요', yp: '회로를 어떻게 잇느냐에 따라 끊길 때, 생길 때, 크기만큼 일하게 만들 수 있어요. 모두 빛의 입자성을 이용해요.',
            why: ['도둑이 빛을 가리면 전류가 어떻게 됐는지 떠올려 보세요.', '', '가로등은 어두워질 때 켜져요. 그때 전류는 줄어들어요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = land(m), [x, y] = spot(G, clamp(m.s.t, 5, 20)); return [{id: 't', x, y: min(y, G.f - 10), r: 46}]; },
    pull(m, id, x, y) { const G = land(m), a = atan2((G.f - y) / G.ry, (x - G.cx) / G.rx); m.set({t: clamp(round((18 - (a < -PI / 2 ? a + 2 * PI : a) / PI * 12) * 4) / 4, 5, 20)}, 't'); },
    tick(m, e) { const q = m.mem; q.t = (q.t || 0) + e; q.a = (q.a || 0) + e * cur(m.s) * 11; q.j = still ? +!lamp(m.s) : clamp((q.j ?? 1) + (lamp(m.s) ? -1 : 1) * e * 6, 0, 1); },
    draw(g, w, h, m) {
      const {s, ui, small} = m, q = m.mem, G = land(m), {X, B, f, hx, px} = G, fs = m.fs, t = q.t || 0, L = M.sunlight(s.t), on = lamp(s) && !ui.hide, z = small ? .56 : min(1.05, (f - m.A.y0) / 370);
      if (ui.board) { ground(g, w, h); board(g, w, h, m, ui.board === 2, t); return; }
      /* 하늘: 밤 → 노을 → 낮. 글이 놓인 쪽은 언제나 밝게 */
      const sky = (a, b, c, d) => a.map((v, i) => round(L < .28 ? mix(v, b[i], L / .28) : L < .5 ? mix(b[i], c[i], (L - .28) / .22) : mix(c[i], d[i], min(1, (L - .5) / .2)))), dim = s.c ? .5 : 1, tone = c => `rgb(${c.map(v => round(mix(196, v, .4 + .6 * dim))).join()})`;
      ground(g, w, h);
      const x0 = small ? 0 : X - 14;
      pen.fade(g, x0, 0, w - x0, f, tone(sky([186, 194, 222], [250, 206, 170], [222, 230, 226], [168, 212, 243])), tone(sky([214, 212, 232], [253, 226, 194], [246, 242, 226], [226, 242, 252])));
      pen.box(g, x0, f, w - x0, h - f, 0, tone(sky([112, 134, 122], [150, 172, 118], [154, 188, 122], [156, 196, 126])));
      pen.box(g, x0, f + (h - f) * .42, w - x0, (h - f) * .3, 0, 'rgba(110,116,122,.55)');
      /* 해가 지나는 길과 해, 구름 */
      if (ui.k) pen.line(g, Array.from({length: 41}, (_, i) => spot(G, 6 + i * .3)), 'rgba(255,255,255,.75)', 2, [5, 7]);
      const [sx, sy] = spot(G, clamp(s.t, 5, 20)), r = small ? 13 : 26;
      g.save();
      g.beginPath();
      g.rect(x0, 0, w - x0, f);
      g.clip();
      if (L > 0) { g.globalAlpha = .35 * dim; pen.dot(g, sx, sy, r * 1.7, '#ffe9a0'); g.globalAlpha = 1; }
      pen.dot(g, sx, sy, r, '#ffc93c');
      if (s.c) for (const [a, b, c] of [[-26, 8, 20], [0, 0, 26], [26, 6, 21], [8, 14, 20], [-10, 14, 18]]) pen.dot(g, sx + a * (small ? .55 : 1.1), sy + b * (small ? .55 : 1.1), c * (small ? .55 : 1.1), 'rgba(240,244,248,.93)');
      g.restore();
      if (ui.k) pen.knob(g, sx, min(sy, f - 10), C.ink, PI * (s.t - 12) / 12, m.hot === 't' || m.hold === 't', small ? 10 : 13);
      /* 집과 태양 전지, 선풍기 */
      const H = 150 * z, W = 190 * z, hy = f - H * .62;
      pen.box(g, hx - W / 2, hy, W, H * .62, 2, '#f7efe2');
      pen.area(g, [[hx - W * .6, hy], [hx - W * .1, hy - H * .5], [hx + W * .6, hy]], '#b9684c');
      pen.area(g, [[hx - W * .02, hy - H * .42], [hx + W * .5, hy - H * .06], [hx + W * .46, hy + H * .02], [hx - W * .06, hy - H * .34]], '#23456f');
      for (let i = 1; i < 4; i++) pen.line(g, [[mix(hx - W * .02, hx + W * .5, i / 4), mix(hy - H * .42, hy - H * .06, i / 4)], [mix(hx - W * .06, hx + W * .46, i / 4), mix(hy - H * .34, hy + H * .02, i / 4)]], '#8fb4dd', small ? 1 : 1.8);
      pen.box(g, hx - W * .38, hy + H * .14, W * .5, H * .4, 3, '#dfeaf1');
      const vx = hx - W * .13, vy = hy + H * .33;
      for (let i = 0; i < 3; i++) { const a = (q.a || 0) + i * 2 * PI / 3; g.save(); g.translate(vx, vy); g.rotate(a); g.beginPath(); g.ellipse(H * .095, 0, H * .09, H * .045, 0, 0, 7); g.fillStyle = '#4f86c6'; g.fill(); g.restore(); }
      pen.dot(g, vx, vy, H * .03, '#23303b');
      g.beginPath();
      g.arc(vx, vy, H * .19, 0, 7);
      g.strokeStyle = '#8b98a3';
      g.lineWidth = small ? 1.4 : 2.4;
      g.stroke();
      pen.box(g, hx + W * .22, hy + H * .2, W * .2, H * .42, 2, '#8a6a4c');
      if (!ui.hide) pen.chip(g, `${num(cur(s) * AMP, 1)} A`, hx, f + (h - f) * .5, fs, {c: CUR, W: w});
      /* 가로등 */
      const ph = 178 * z, lx = px + 44 * z, ly = f - ph + 8 * z;
      if (on) { const k = g.createLinearGradient(0, ly, 0, f); k.addColorStop(0, 'rgba(255,226,130,.75)'); k.addColorStop(1, 'rgba(255,226,130,.12)'); pen.area(g, [[lx - 12 * z, ly + 6 * z], [lx + 12 * z, ly + 6 * z], [lx + 74 * z, f], [lx - 74 * z, f]], k); }
      pen.line(g, [[px, f], [px, f - ph], [lx + 8 * z, f - ph]], '#56646f', 7 * z);
      pen.box(g, px - 10 * z, f - 12 * z, 20 * z, 12 * z, 2, '#46535d');
      pen.box(g, lx - 20 * z, ly - 8 * z, 40 * z, 14 * z, 5 * z, '#46535d');
      pen.dot(g, lx, ly + 9 * z, 9 * z, on ? '#ffe27a' : '#c9d3da');
      pen.box(g, px - 9 * z, f - ph - 12 * z, 18 * z, 9 * z, 2, '#d9b13f');
      if (ui.hide) pen.text(g, '?', lx, ly + 34 * z, small ? 24 : 40, {w: 600, c: LIT});
      else pen.chip(g, on ? '켜짐' : '꺼짐', px, f + (h - f) * .5, fs, {c: on ? LIT : '#5d6a76', W: w});
      /* 기둥 속을 크게 본 모습 */
      if (ui.zoom) {
        const R = small ? 42 : min(84, (px - hx - W * .56) / 2), cx = px - R + (small ? 8 : 6), cy = f - (small ? 48 : R + 20), zz = R / 75;
        pen.line(g, [[cx + R * .9, cy], [px, f - ph * .4]], '#56646f', 1.6, [4, 4]);
        pen.dot(g, cx, cy, R + 2.5, '#56646f');
        pen.dot(g, cx, cy, R, '#fffdf8');
        g.save();
        g.beginPath();
        g.arc(cx, cy, R, 0, 7);
        g.clip();
        const Q = relay(g, cx + 8 * zz, cy - 12 * zz, zz, q.j ?? 1, cur(s) > .02, t);
        flow(g, [[cx - R, cy + 14 * zz], [Q.mx - 12 * zz, cy + 14 * zz]], t, cur(s) > .02, 4 * zz, 18 * zz);
        flow(g, [[Q.contact[0], Q.contact[1] + 5 * zz], [Q.contact[0], cy + 40 * zz], [cx + R, cy + 40 * zz]], t, lamp(s) && (q.j ?? 1) < .3, 4 * zz, 18 * zz);
        g.restore();
      }
    },
  };
  /* 네 장치를 한눈에: 언제 일을 하는가 */
  const board = (g, w, h, m, open, t) => {
    const {A, small} = m, X = A.x0 + (small ? 6 : 14), B = w - (small ? 6 : 26) - X, gp = small ? 6 : 14, y0 = A.y0 + (small ? 2 : 18), cw = (B - gp) / 2, ch = (h - y0 - (small ? 8 : 24) - gp) / 2;
    [['도난 경보기, 자동문', '전류가 끊길 때', 0], ['화재 경보기', '전류가 생길 때', 1], ['가로등', '전류가 크게 줄 때', 0], ['태양 전지, 조도계, CCD', '전류의 크기만큼', 2]].forEach(([n, d, k], i) => {
      const x = X + i % 2 * (cw + gp), y = y0 + floor(i / 2) * (ch + gp), cx = x + cw / 2, room = ch - (small ? (open ? 33 : 21) : open ? 58 : 38), z = min(1.1, room / 134), cy = y + room / 2 - 9 * z + (small ? 1 : 4);
      g.save();
      g.shadowColor = 'rgba(90,70,20,.16)';
      g.shadowBlur = 8;
      g.shadowOffsetY = 2;
      pen.box(g, x, y, cw, ch, small ? 8 : 12, open ? ['#dfe8f7', '#fbe0a4', '#e3f0e0'][k] : '#fff');
      g.restore();
      if (i === 0) { light.lamp(g, cx + 30 * z, cy - 26 * z, PI / 2, light.css(light.rgb(E[0])), .6 * z + .1); pen.area(g, [[cx + 24 * z, cy - 24 * z], [cx + 36 * z, cy - 24 * z], [cx + 38 * z, cy - 6 * z], [cx + 22 * z, cy - 6 * z]], 'rgba(118,66,200,.3)'); thief(g, cx + 30 * z, cy + 60 * z, 68 * z, 0, 0, 1); pen.box(g, cx - 66 * z, cy + 12 * z, 48 * z, 48 * z, 4, '#82919b'); pen.dot(g, cx - 42 * z, cy + 36 * z, 9 * z, '#d9b13f'); }
      if (i === 1) { for (let j = 0; j < 9; j++) pen.dot(g, cx + (j * .618 % 1 - .5) * 90 * z, cy + 22 * z + (j * .37 % 1) * 40 * z, (8 + j % 3 * 4) * z, 'rgba(150,145,138,.45)'); pen.box(g, cx - 52 * z, cy - 40 * z, 104 * z, 34 * z, 12 * z, '#e4e1da'); pen.box(g, cx - 36 * z, cy - 10 * z, 72 * z, 12 * z, 4 * z, '#b8b3a8'); pen.dot(g, cx + 30 * z, cy - 24 * z, 5 * z, C.red); }
      if (i === 2) { pen.line(g, [[cx - 22 * z, cy + 62 * z], [cx - 22 * z, cy - 44 * z], [cx + 18 * z, cy - 44 * z]], '#56646f', 6 * z); pen.box(g, cx - 2 * z, cy - 46 * z, 36 * z, 12 * z, 4 * z, '#46535d'); pen.area(g, [[cx + 4 * z, cy - 32 * z], [cx + 28 * z, cy - 32 * z], [cx + 62 * z, cy + 62 * z], [cx - 14 * z, cy + 62 * z]], 'rgba(255,214,90,.42)'); pen.dot(g, cx + 16 * z, cy - 32 * z, 7 * z, '#ffd75a'); }
      if (i === 3) { pen.dot(g, cx + 48 * z, cy - 32 * z, 16 * z, '#ffc93c'); pen.area(g, [[cx - 40 * z, cy - 14 * z], [cx + 34 * z, cy - 14 * z], [cx + 14 * z, cy + 44 * z], [cx - 62 * z, cy + 44 * z]], '#23456f'); for (let j = 1; j < 4; j++) pen.line(g, [[mix(cx - 40 * z, cx + 34 * z, j / 4), cy - 14 * z], [mix(cx - 62 * z, cx + 14 * z, j / 4), cy + 44 * z]], '#8fb4dd', 1.4); pen.line(g, [[cx - 51 * z, cy + 15 * z], [cx + 24 * z, cy + 15 * z]], '#8fb4dd', 1.4); }
      const px = small ? 12.5 : 16;
      pen.text(g, n, cx, y + ch - (open ? (small ? 25 : 44) : small ? 13 : 24), px, {halo: 0, w: 600});
      if (open) pen.text(g, d, cx, y + ch - (small ? 10 : 20), px, {halo: 0, w: 600, c: ['#2360c4', '#a35a12', '#1f7f4c'][k]});
    });
  };

  Flow.add('III2-04', {parts: [burglar, smoke, day]});
})();
