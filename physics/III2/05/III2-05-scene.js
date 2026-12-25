/* III2-05 CCD: 화소 하나에 모이는 전자, 전압을 바꿔 옮기는 전자 묶음, 필터로 나누는 색. 계산은 III2-05-model.js
   그림용 단위: 세기 1인 빛은 화소 하나에 1초에 광자 4개를 보내고, 전자 16개가 255. 실제 화소에는 수천 개 이상이 모인다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still, light} = Flow, M = window.III2_05;
  const {min, max, abs, round, floor, ceil, hypot, PI, atan2} = Math;
  const EN = {R: 1.9, G: 2.36, B: 2.72}, INK = {R: light.dark(1.9), G: light.dark(2.36), B: light.dark(2.72)}, ON = '#e8953a', ONT = '#a35a12', FLY = .75, FALL = .45;
  const ground = (g, w, h) => pen.fade(g, 0, 0, w, h, '#fbf0cd', '#fffbee'), grey = v => `rgb(${v},${v},${v})`;
  const rnd = i => (i * .61803 + .37) % 1, rnd2 = i => (i * .75488 + .11) % 1;

  /* ── 노출: 광자들이 닿을 시각과 자리를 미리 정한다. src = [{p 화소, k 색, E, rate 1초에 오는 수, ok 필터를 지나는가}] ── */
  const plan = (src, T) => {
    const L = [];
    src.forEach((o, a) => { const n = round(o.rate * T); for (let j = 0; j < n; j++) L.push({...o, t: (j + (a * .37 + .3) % 1) / n * T, i: L.length}); });
    L.sort((a, b) => a.t - b.t);
    const n = {};
    for (const o of L) if (o.ok) o.slot = n[o.p] = (n[o.p] ?? -1) + 1;
    return L;
  };
  /* 셔터가 열린 뒤 흐른 시간 q.c 를 돌린다. key 가 바뀌면 처음부터 다시 찍는다 */
  const expose = (m, e, key, src, T) => {
    const q = m.mem;
    q.z = (q.z || 0) + e;
    if (q.key !== key && !m.tw) { q.key = key; q.L = plan(src(), T); q.c = 0; q.T = T; }
    if (m.ui.q) q.c = 0; else q.c = still ? 99 : (q.c || 0) + e;
  };
  const got = (q, p) => (q.L || []).filter(o => o.ok && o.p === p && q.c > o.t + FLY + FALL * .6).length, ended = q => q.c > q.T + FLY + FALL;
  const geo = (m, n) => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 6 : 10), B = w - (small ? 6 : 26) - X, card = small ? 116 : min(236, B * .3), W = B - card - (small ? 8 : 24), pw = n > 1 ? W / n : min(W * .92, small ? 230 : 430), cx = X + W / 2, H = h - A.y0;
    const ly = A.y0 + (small ? 22 : 38), sh = ly + (small ? 15 : 34), ft = A.y0 + H * (small ? .32 : .34), fh = n > 1 ? (small ? 9 : 22) : 0, et = ft + fh + (small ? 2 : 4), eh = small ? 11 : 20, sy = et + eh + (small ? 2 : 3);
    return {X, B, W, card, px: w - (small ? 6 : 26) - card, py: A.y0 + (small ? 0 : 12), n, pw, cx, x0: cx - pw * n / 2, ly, sh, ft, fh, et, eh, sy, bot: h - (small ? 6 : 22), r: n > 1 ? (small ? 3.5 : min(7, pw / 24)) : small ? 4.4 : 8, small, zl: small ? .5 : .85};
  };
  const slotAt = (G, p, s) => { const k = 8, g = G.r * 2.3, c = G.x0 + G.pw * (p + .5); return [c + (s % k - 3.5) * g, G.sy + G.r * 1.7 + floor(s / k) * g]; };
  /* 규소와 전극. on(e) 는 전극 e 의 전압 0~1 */
  const chip = (g, x0, w, n, G, on, t) => {
    const {et, eh, sy, bot, small} = G, u = w / n;
    g.save();
    g.shadowColor = 'rgba(70,80,110,.25)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 3;
    pen.box(g, x0, sy, w, bot - sy, small ? 6 : 10, '#b9c4d8');
    g.restore();
    pen.fade(g, x0 + 2, sy, w - 4, (bot - sy) * .85, '#dbe2ee', '#b9c4d8');
    for (let e = 0; e < n; e++) {
      const v = on(e), x = x0 + e * u;
      /* 전자가 모이는 곳 */
      if (v > .02) { const d = (bot - sy) * (t ? .62 : .5) * v, k = g.createLinearGradient(0, sy, 0, sy + d); k.addColorStop(0, `rgba(255,214,140,${.85 * v})`); k.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = k; g.fillRect(x, sy, u, d); }
      pen.box(g, x + (small ? 1 : 2), et, u - (small ? 2 : 4), eh, small ? 2 : 4, v > .5 ? ON : '#aab6c0');
      if (u > (small ? 20 : 26)) pen.text(g, v > .5 ? '+' : '0', x + u / 2, et + eh / 2 + .5, small ? 12 : 17, {halo: 0, c: v > .5 ? '#fff' : '#3e4b57', w: 600});
    }
  };
  const shutter = (g, G, q) => {
    const o = q.c >= 98 ? 0 : clamp(q.c / .15, 0, 1) * (1 - clamp((q.c - q.T) / .15, 0, 1)), W = min(G.pw * G.n, G.W), x = G.cx - W / 2, hh = G.small ? 5 : 9, L = W / 2 * (1 - o * .88);
    pen.box(g, x, G.sh - hh / 2, L, hh, 2, '#4a5763');
    pen.box(g, x + W - L, G.sh - hh / 2, L, hh, 2, '#4a5763');
    return o;
  };
  const beam = (g, G, lx, E, v, o) => {
    const c = light.rgb(E), W = G.pw * G.n / 2, f = y => mix(8, W, (y - G.ly) / (G.ft - G.ly)), a = min(.34, .13 * v + .05);
    pen.area(g, [[lx - 8, G.ly], [lx + 8, G.ly], [mix(lx, G.cx, (G.sh - G.ly) / (G.ft - G.ly)) + f(G.sh), G.sh], [mix(lx, G.cx, (G.sh - G.ly) / (G.ft - G.ly)) - f(G.sh), G.sh]], light.css(c, a));
    if (o > .02) { const m0 = mix(lx, G.cx, (G.sh - G.ly) / (G.ft - G.ly)); g.save(); g.globalAlpha = o; pen.area(g, [[m0 - f(G.sh), G.sh], [m0 + f(G.sh), G.sh], [G.cx + W, G.ft], [G.cx - W, G.ft]], light.css(c, a)); g.restore(); }
  };
  /* 광자와 거기서 생긴 전자, 양공 */
  const shots = (g, G, q, lamp) => {
    const {ft, sy, bot, r, small} = G, z = q.z || 0;
    for (const o of q.L || []) {
      const c = q.c - o.t;
      if (c < 0) continue;
      const x = G.x0 + G.pw * (o.p + .5 + (rnd(o.i) - .5) * .8), y = mix(sy, bot, .3 + rnd2(o.i) * .38), lx = lamp(o), yf = o.ok ? ft : ft - (small ? 3 : 6), dn = hypot(x - lx, yf - G.ly), all = dn + (o.ok ? y - yf : 0);
      if (c < FLY) { const d = c / FLY * all; if (d < dn) light.packet(g, mix(lx, x, d / dn), mix(G.ly, yf, d / dn), atan2(yf - G.ly, x - lx), o.E, z, small); else light.packet(g, x, yf + d - dn, PI / 2, o.E, z, small); continue; }
      const a = c - FLY;
      if (!o.ok) { if (a < .3) { g.save(); g.globalAlpha = (1 - a / .3) * .5; pen.dot(g, x, yf, (small ? 5 : 9) * (1 + a * 2), light.css(light.rgb(o.E))); g.restore(); } continue; }
      if (a < .25) { g.save(); g.globalAlpha = 1 - a / .25; pen.dot(g, x, y, r * (1.6 + a * 6), '#ffe08a'); g.restore(); }
      if (a < 1.1) { g.save(); g.globalAlpha = 1 - a / 1.1; pen.dot(g, x, y + a * (small ? 14 : 34), r, '#fff'); g.strokeStyle = '#c0563f'; g.lineWidth = small ? 1.4 : 2.2; g.stroke(); g.restore(); }
      const [sx, sY] = slotAt(G, o.p, o.slot), k = clamp(a / FALL, 0, 1), e = k * k * (3 - 2 * k);
      pen.ball(g, mix(x, sx, e), mix(y, sY, e), r, C.blue);
    }
  };
  const again = (g, m, G, q) => { if (m.ui.q || still) return; if (ended(q)) pen.chip(g, '다시 찍기', G.cx, G.sh, m.fs - (m.small ? 1 : 1), {c: C.ink, W: m.w}); };
  const goKnob = (m, G) => (!m.ui.q && !still && ended(m.mem) ? [{id: 'go', x: G.cx, y: G.sh, w: m.small ? 44 : 60, h: 22}] : []);
  const card = (g, G, h) => { g.save(); g.shadowColor = 'rgba(90,70,20,.14)'; g.shadowBlur = 8; g.shadowOffsetY = 2; pen.box(g, G.px, G.py, G.card, h, G.small ? 9 : 14, 'rgba(255,255,255,.95)'); g.restore(); };

  /* ── 1. 모으기: 화소 하나 ── */
  const cnt = s => M.K * s.L * s.T, gather = {
    k: '모으기', nick: '화소에 모인 전자', s: {L: 1, T: 2}, b: {L: 1, T: 2}, act: 'L', cols: '1.05fr .95fr .95fr 1fr',
    n: {
      L: {i: 1, at: [0, 0], n: '빛의 세기', min: 0, max: 2, step: .5, d: 1, c: INK.G, fmt: v => trim(v, 1)},
      T: {i: 1, at: [0, 1], n: '셔터가 열린 시간', u: '초', min: .5, max: 4, step: .5, x0: 0, d: 1, c: C.ink, fmt: v => trim(v, 1)},
      P: {at: [1, .5], n: '들어온 광자', u: '개', c: C.green, f: cnt, e: s => `4 × ${tint(INK.G, trim(s.L, 1))} × ${trim(s.T, 1)}초`},
      N: {at: [2, .5], n: '모인 전자', u: '개', c: C.blue, f: cnt, e: () => '광자 하나에 하나'},
      D: {at: [3, .5], n: '저장되는 값', c: C.plum, f: s => M.digital(cnt(s)), hi: () => 270, tag: () => '', e: s => (cnt(s) > 16 ? '더 모여도 255예요' : cnt(s) ? `16개가 모이면 255` : '전자가 없으면 검정')},
    },
    l: [['L', 'P'], ['T', 'P'], ['P', 'N', '하나씩 떼어 내요'], ['N', 'D', '개수를 세요']],
    claim({s}) {
      const n = cnt(s);
      if (!n) return '빛이 없으면<br>전자가 하나도 없어요';
      return n > 16 ? `전자가 ${num(n)}개라 넘쳐서<br>새하얗게 찍혀요` : `전자 ${num(n)}개가 모여서<br>밝기가 ${M.digital(n)}인 칸이 됐어요`;
    },
    enter(m) { m.mem.key = null; m.mem.c = 0; m.mem.T = m.mem.T || 2; },
    steps: [
      {
        k: '예상', h: '빛은 2배로 세게, 시간은 절반만.<br>전자는 몇 개 모일까요?', p: '카메라 속 CCD에는 빛을 받는 작은 칸인 <b>화소</b>가 수백만 개 있어요. 그중 한 칸을 크게 보고 있어요. 지금은 2초 동안 전자가 8개 모였어요.',
        s: {L: 1, T: 2}, show: [], fix: 1, ui: {}, ask: ['4개', '8개', '16개'], ok: 1,
        a: {
          h: '똑같이 8개가 모여요', s: {L: 2, T: 1}, show: ['P', 'N'], ui: {},
          p: ['시간은 절반이지만 1초에 오는 광자가 2배라서 똑같아요.', '맞아요. 1초에 오는 광자는 2배이고 시간은 절반이라 똑같아요.', '1초에 오는 광자는 2배지만 시간이 절반이라 똑같아요.'],
        },
        go: '전자는 어디서 올까요?',
      },
      {
        k: '광자 하나', h: '광자 하나가<br>전자 하나를 떼어 내요', p: '규소 속의 전자가 광자의 에너지를 받아 자유로워져요. 전자가 빠져나간 빈자리는 <b>양공</b>이라고 해요. 빛을 알갱이로 받는 광전 효과예요.',
        s: {L: .5, T: 2}, b: {L: .5, T: 2}, show: ['P', 'N'], lit: ['P', 'N'], ui: {hole: 1},
      },
      {
        k: '모이는 곳', h: '전자는 (+) 전압이 걸린<br>전극 아래에 모여요', p: '전자는 (−)를 띠어서 (+) 쪽으로 끌려와요. 셔터가 열려 있는 동안 차곡차곡 쌓여요.',
        s: {L: 1, T: 2}, act: 'T', show: ['P', 'N'], lit: ['T', 'P', 'N'], ui: {},
      },
      {
        k: '세기', h: '빛이 2배로 세면<br>전자도 2배로 모여요', p: '빛이 세다는 것은 1초에 오는 광자가 많다는 뜻이에요. 그림에서는 수를 줄였어요. 실제 화소 하나에는 수천 개 이상이 모여요.',
        s: {L: 2, T: 2}, show: ['P', 'N'], lit: ['L', 'P', 'N'], ui: {},
      },
      {
        k: '숫자', h: '모인 전자의 수가<br>밝기를 적는 숫자가 돼요', p: '0은 검정, 255는 하양이에요. 여기서는 전자 16개를 255로 정했으니 8개면 절반인 128이에요. 빛이 이렇게 숫자로 바뀌어요.',
        s: {L: 1, T: 2}, ui: {num: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => gather.claim(m), p: '빛의 세기와 셔터가 열린 시간을 바꿔 보세요. 어두운 곳에서 셔터를 오래 여는 까닭도 찾아보세요.', s: {L: .5, T: 3}, ui: {num: 1}},
      {
        k: '문제', tasks: [
          {
            h: '이 화소가 하양(255)으로<br>찍히게 해 보세요', p: '빛의 세기는 1이에요. 셔터를 몇 초 동안 열어야 할까요?',
            s: {L: 1, T: 1}, b: {L: 1, T: 1}, act: 'T', show: [], fix: ['L'], ui: {num: 1}, btn: '확인', ok: ({s}) => cnt(s) >= 16,
            yes: '맞았어요. 4초예요', yp: '1초에 광자가 4개씩 와서 4초면 전자가 16개 모여요. 빛이 약할수록 셔터를 오래 열어야 해요.',
            no: ({s}) => `전자가 ${num(cnt(s))}개라 밝기는 ${M.digital(cnt(s))}밖에 안 돼요. 255가 되려면 몇 개가 모여야 하나요?`,
          },
          {
            h: '빛의 세기도 2배, 시간도 2배면<br>모이는 전자는 몇 배일까요?', p: '지금은 세기 1인 빛을 1초 동안 받아서 4개가 모였어요.',
            s: {L: 1, T: 1}, b: {L: 1, T: 1}, show: [], fix: 1, ui: {}, then: m => m.to({L: 2, T: 2}), ask: ['2배', '4배', '그대로'], ok: 1,
            yes: '맞았어요. 4배예요', yp: '전자의 수는 빛의 세기와 시간의 곱에 비례해요. 2 × 2라서 4개가 16개로 늘어요.',
            why: ['하나만 2배일 때의 답이에요. 두 가지가 모두 커졌어요.', '', '세기와 시간이 모두 커졌으니 들어온 광자가 더 많아요.'],
          },
        ],
      },
    ],
    knobs: m => goKnob(m, geo(m, 1)),
    grab: m => { m.mem.c = 0; },
    tick(m, e) { const {s} = m; expose(m, e, `${s.L}|${s.T}`, () => (s.L ? [{p: 0, E: EN.G, rate: M.K * s.L, ok: true}] : []), s.T); },
    draw(g, w, h, m) {
      const {s, ui, small} = m, q = m.mem, G = geo(m, 1), {cx, x0, pw, ly, sh, et, eh, sy, bot} = G, fs = m.fs, n = got(q, 0), z = small ? 1 : 1;
      ground(g, w, h);
      const o = q.c >= 98 ? 0 : clamp(q.c / .15, 0, 1) * (1 - clamp((q.c - q.T) / .15, 0, 1));
      if (s.L) beam(g, G, cx, EN.G, s.L * 1.5, o);
      chip(g, x0, pw, 3, G, e => +(e === 1));
      shutter(g, G, q);
      shots(g, G, q, () => cx);
      light.lamp(g, cx, ly, PI / 2, s.L ? light.css(light.rgb(EN.G)) : '#9aa6b0', G.zl);
      again(g, m, G, q);
      if (!small) {
        const t = {halo: 4, hc: '#fbf3d8', c: C.soft};
        pen.text(g, '셔터', x0 + 4, sh - 20, 15, {...t, al: 'left'});
        pen.text(g, `${trim(clamp(q.c, 0, s.T), 1)}초 / ${trim(s.T, 1)}초`, x0 + pw - 4, sh - 20, 15, {...t, al: 'right'});
        pen.text(g, '전극', x0 + pw - 8, et - 14, 15, {...t, al: 'right'});
        pen.text(g, '규소', x0 + 16, bot - 20, 15, {halo: 0, c: '#4a5870', al: 'left'});
        if (ui.hole) { pen.ball(g, x0 + pw - 132, bot - 20, 7, C.blue); pen.text(g, '전자', x0 + pw - 119, bot - 20, 15, {halo: 0, c: C.blue, al: 'left', w: 600}); pen.dot(g, x0 + pw - 66, bot - 20, 7, '#fff'); g.strokeStyle = '#c0563f'; g.lineWidth = 2.2; g.stroke(); pen.text(g, '양공', x0 + pw - 53, bot - 20, 15, {halo: 0, c: '#a3402c', al: 'left', w: 600}); }
      } else if (ui.hole) { pen.dot(g, x0 + 14, bot - 14, 4.4, '#fff'); g.strokeStyle = '#c0563f'; g.lineWidth = 1.4; g.stroke(); pen.text(g, '양공', x0 + 23, bot - 14, 12.5, {halo: 0, c: '#a3402c', al: 'left', w: 600}); }
      /* 오른쪽: 모인 전자와 밝기 */
      const {px, py, card: cw} = G, mid = px + cw / 2, D = M.digital(n);
      card(g, G, ui.num ? (small ? 206 : 300) : small ? 74 : 116);
      pen.text(g, '모인 전자', mid, py + (small ? 18 : 28), small ? 13.5 : 16, {halo: 0, c: C.soft});
      pen.text(g, `${n}개`, mid, py + (small ? 48 : 74), small ? 25 : 38, {halo: 0, c: C.blue, w: 600});
      if (ui.num) {
        const a = small ? 58 : 98, y = py + (small ? 78 : 124);
        pen.box(g, mid - a / 2 - 2, y - 2, a + 4, a + 4, 6, '#9aa6b0');
        pen.box(g, mid - a / 2, y, a, a, 5, grey(D));
        pen.text(g, `${D}`, mid, y + a + (small ? 18 : 30), small ? 20 : 30, {halo: 0, c: C.plum, w: 600});
        pen.text(g, small ? '저장되는 값' : '저장되는 값 (0~255)', mid, y + a + (small ? 38 : 58), small ? 12.5 : 15, {halo: 0, c: C.soft});
      }
    },
  };

  /* ── 2. 옮기기: 전극의 전압을 차례로 바꾼다 ── */
  const NP = 3, HAS = [8, 0, 4], WORD = ['첫째', '둘째', '셋째'], reads = s => floor(s.k / 6 + 1e-6), VAL = M.readOrder(NP).map(p => M.digital(HAS[p]));
  const line = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 6 : 10), B = w - (small ? 6 : 26) - X, u = B / 11.1, H = h - A.y0, pic = small ? 34 : 78, up = small ? 34 : 64, eh = small ? 16 : 28, deep = small ? 200 : min(210, H - pic - up - eh - 100), y0 = A.y0 + (small ? 18 : 24 + max(0, H - pic - up - eh - deep - 100) * .4), et = y0 + pic + up;
    return {X, B, u, y0, pic, et, eh, sy: et + eh + (small ? 2 : 3), bot: min(h - (small ? 32 : 58), et + eh + deep), r: small ? 3.7 : min(8, u / 9), small, ox: X + u * 10.05};
  };
  /* 화소 p 의 묶음이 차지한 자리 [왼쪽 끝, 오른쪽 끝] (전극 단위) */
  const where = (p, k) => { const a = floor(k), f = k - a, [l0, r0] = M.span(3 * p, a), [l1, r1] = M.span(3 * p, a + 1), e = f * f * (3 - 2 * f); return [mix(l0, l1, e) + 1, mix(r0, r1, e) + 2]; };
  const shift = {
    k: '옮기기', nick: '전자 묶음 옮기기', s: {k: 0}, b: {k: 0}, act: 'k', cols: '1.1fr 1.1fr .8fr 1.2fr',
    n: {
      k: {i: 1, at: [0, 0], n: '전압을 바꾼 횟수', u: '번', min: 0, max: 18, step: 1, c: ON, t: ONT},
      x: {at: [1, 0], n: '묶음이 옮겨 간 거리', u: '칸', d: 1, c: C.blue, f: s => s.k / 2, fmt: v => trim(v, 1), tag: () => '', e: () => '세 칸이 화소 하나'},
      R: {at: [2, 0], n: '읽은 화소', u: '개', c: C.green, f: reads, hi: () => 3.3, tag: () => '', plain: 1, e: () => '여섯 번에 하나씩'},
      V: {at: [3, 0], n: '저장된 값', plain: 1, c: C.plum, f: reads, tag: () => '', fmt: v => (round(v) ? VAL.slice(0, round(v)).join(', ') : '아직 없음'), e: () => '가까운 화소부터 차례로'},
    },
    l: [['k', 'x', '전압을 따라가요'], ['x', 'R', '끝에 닿으면'], ['R', 'V', '전자를 세요']],
    claim({s}) {
      if (!s.k) return '전압을 바꾸지 않으면<br>전자는 제자리에 있어요';
      return reads(s) ? `${num(s.k)}번 바꿔서<br>화소 ${reads(s)}개를 읽었어요` : `${num(s.k)}번 바꿔서<br>전극 ${trim(s.k / 2, 1)}칸을 옮겨 갔어요`;
    },
    enter(m, S) { const q = m.mem; q.t = q.t || 0; if (S.from != null) { m.s.k = S.from; m.to({k: S.s.k}, 7500); } if (q.k == null || still || S.task) q.k = m.s.k; },
    steps: [
      {
        k: '예상', h: '옆 전극에도 (+)를 걸면<br>모인 전자는 어떻게 될까요?', p: '모인 전자를 세려면 오른쪽 끝의 재는 곳까지 보내야 해요. 그런데 전자는 스스로 옆 칸으로 가지 않아요.',
        s: {k: 0}, show: [], fix: 1, ui: {}, ask: ['그대로 머문다', '두 전극으로 퍼진다', '옆으로 모두 간다'], ok: 1,
        a: {
          h: '두 전극 아래로<br>고르게 퍼져요', s: {k: 1}, show: ['x'], ui: {},
          p: ['옆자리도 똑같이 (+)라서 막을 것이 없어요. 전자끼리 밀어내며 퍼져요.', '맞아요. 옆자리도 똑같이 (+)라서 전자끼리 밀어내며 퍼져요.', '원래 자리도 아직 (+)예요. 그래서 양쪽에 고르게 퍼져요.'],
        },
        go: '그다음에는요?',
      },
      {
        k: '넘겨주기', h: '원래 전극의 전압을 끄면<br>옆으로 모두 옮겨 가요', p: '(+)가 남은 쪽으로 전자가 끌려가요. 이렇게 묶음을 옆 전극으로 넘겨주는 방식을 <b>전하 결합</b>이라고 해요. CCD라는 이름이 여기서 왔어요.',
        s: {k: 2}, show: ['x'], lit: ['k', 'x'], ui: {},
      },
      {
        k: '한 화소', h: '여섯 번 바꾸면<br>화소 하나만큼 옮겨 가요', p: '화소 하나에 전극이 세 개예요. 셋째 화소에 있던 전자 4개가 재는 곳에 닿아서 64로 적혔어요.',
        s: {k: 6}, ui: {},
      },
      {
        k: '끝까지', h: '재는 곳에 가까운 화소부터<br>차례로 읽혀요', p: '묶음은 서로 섞이지 않고 줄지어 가요. 읽은 값을 원래 자리대로 늘어놓아 그림 파일로 저장해요. 실제로는 눈 깜짝할 사이에 끝나요.',
        s: {k: 18}, from: 0, ui: {},
      },
      {k: '바꿔 보기', free: 1, h: m => shift.claim(m), p: '아래 손잡이를 끌어서 전압을 차례로 바꿔 보세요. 거꾸로 돌려도 돼요.', s: {k: 9}, ui: {k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '첫 번째 값이 막 읽히는<br>순간에 멈춰 보세요', p: '셋째 화소의 전자가 재는 곳에 닿을 때까지 전압을 바꿔 보세요. 더 바꾸면 안 돼요.',
            s: {k: 0}, show: ['x'], ui: {k: 1, hide: 1}, btn: '확인', ok: ({s}) => s.k === 6, after: {hide: 0},
            yes: '맞았어요. 여섯 번이에요', yp: '두 번 바꿀 때마다 한 칸씩 가요. 화소 하나는 전극 세 칸이라 여섯 번이 필요해요.',
            no: ({s}) => (s.k < 6 ? `아직 전극 ${trim(3 - s.k / 2, 1)}칸을 더 가야 해요.` : '이미 지나쳤어요. 다음 화소의 전자까지 움직이고 있어요.'),
          },
          {
            h: '가장 먼저 읽히는 화소는<br>어느 것일까요?', p: '전자 묶음은 모두 한꺼번에 오른쪽으로 옮겨 가요.',
            s: {k: 0}, show: [], fix: 1, ui: {}, then: m => m.to({k: 6}, 2600), ask: ['첫째 화소', '둘째 화소', '셋째 화소'], ok: 2,
            yes: '맞았어요. 셋째 화소예요', yp: '모두 같은 빠르기로 옮겨 가니 재는 곳에 가장 가까운 화소가 먼저 닿아요.',
            why: ['첫째 화소는 재는 곳에서 가장 멀어요.', '둘째 화소보다 앞에 있는 묶음이 있어요.', ''],
          },
          {
            h: '전압을 더 바꾸지 않으면<br>전자는 어떻게 될까요?', p: '전자가 전극 하나를 옮겨 간 뒤에 멈춰 있어요.',
            s: {k: 2}, show: [], fix: 1, ui: {}, ask: ['저절로 흘러간다', '그 자리에 머문다', '옆 화소와 섞인다'], ok: 1,
            yes: '맞았어요. 그 자리에 머물러요', yp: '(+) 전극 아래에 붙들려 있어요. 전압을 차례로 바꿔 주어야만 옆으로 옮겨 가요.',
            why: ['전자가 옮겨 갈 때마다 전극에 무엇이 달라졌나요?', '', '묶음 사이의 전극은 전압이 0이라 전자가 넘어가지 못해요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = line(m); return [{id: 'k', x: G.X + G.u * (1.5 + (m.mem.k ?? m.s.k) / 2), y: G.bot + (m.small ? 15 : 28), r: 34}]; },
    pull(m, id, x) { const G = line(m); m.set({k: clamp(round(((x - G.X) / G.u - 1.5) * 2), 0, 18)}, 'k'); },
    tick(m, e) { const q = m.mem, k = q.k ?? m.s.k, d = m.s.k - k; q.t = (q.t || 0) + e; q.k = still || abs(d) < .01 ? m.s.k : k + clamp(d, -1, 1) * min(abs(d), e * max(2.4, abs(d) * 4)); },
    draw(g, w, h, m) {
      const {ui, small} = m, q = m.mem, k = q.k ?? m.s.k, G = line(m), {X, u, y0, pic, et, eh, sy, bot, r, ox} = G, fs = m.fs, t = q.t || 0, a = floor(k + 1e-6), f = k - a, e = f * f * (3 - 2 * f), px = small ? 12.5 : 16;
      ground(g, w, h);
      const on = i => mix(M.volt(i - 1 + 3, a), M.volt(i - 1 + 3, a + 1), max(0, e));
      /* 재는 곳 */
      const bx = X + u * 10 + (small ? 2 : 5), bw = u * 1.1 - (small ? 2 : 5);
      pen.box(g, bx, et, bw, bot - et, small ? 5 : 9, '#4a5763');
      pen.box(g, bx + bw * .14, et + eh * .25, bw * .72, (bot - et) * .62, 4, '#dfe9d8');
      chip(g, X, u * 10, 10, G, on, 1);
      for (let p = 1; p <= NP; p++) pen.line(g, [[X + u * 3 * p, et - (small ? 4 : 8)], [X + u * 3 * p, bot]], 'rgba(60,76,104,.45)', small ? 1.2 : 1.8, [4, 5]);
      /* 사진의 한 줄: 읽은 값이 제자리에 놓인다 */
      let last = null;
      for (let p = 0; p < NP; p++) {
        const x = X + u * (3 * p + .75), W = u * 1.5, done = k >= M.readStep(p, NP) - .02, v = M.digital(HAS[p]);
        pen.box(g, x - 2, y0 - 2, W + 4, pic + 4, 5, done ? '#8b98a3' : '#d9cfae');
        pen.box(g, x, y0, W, pic, 4, done ? grey(v) : '#fffbf0');
        pen.text(g, done && !ui.hide ? `${v}` : ui.hide && done ? '' : '?', x + W / 2, y0 + pic / 2, small ? 15 : 24, {halo: 0, c: done ? (v > 120 ? C.ink : '#fff') : '#b99a4a', w: 600});
        pen.text(g, `${WORD[p]} 화소`, X + u * (3 * p + 1.5), et - (small ? 13 : 24), px, {halo: 0, w: 600});
        if (done && last == null) last = p;
        /* 전자 묶음 */
        const end = M.readStep(p, NP);
        if (k < end + .8) {
          const [l, R] = where(p, min(k, end)), gone = clamp((k - end - .1) / .6, 0, 1), xl = mix(X + l * u + r * 1.3, bx + bw * .16 + r, clamp(k - end + 1, 0, 1)), xr = mix(X + R * u - r * 1.3, bx + bw * .84 - r, clamp(k - end + 1, 0, 1));
          for (let i = 0; i < HAS[p]; i++) pen.ball(g, mix(xl, xr, (i % 4) / 3) + Math.sin(t * 3 + i * 2.1) * r * .1, sy + r * 1.8 + floor(i / 4) * r * 2.6 + Math.sin(t * 4 + i * 1.7) * r * .14, r, C.blue, 1 - gone);
        }
      }
      if (last != null) pen.text(g, `${HAS[last]}`, bx + bw / 2, et + eh * .25 + (bot - et) * .5, small ? 17 : 30, {halo: 0, c: '#23422c', w: 600});
      pen.text(g, small ? '재는 곳' : '재는 곳', bx + bw / 2, et - (small ? 13 : 24), small ? 12 : px, {halo: 0, w: 600});
      if (!small) { pen.text(g, '사진에 적힌 값', X + u * 10.05, y0 + pic / 2, 15, {halo: 0, c: C.soft}); pen.arrow(g, X + u * 4.4, bot + 28, X + u * 5.6, bot + 28, ui.k ? 'rgba(0,0,0,0)' : C.soft, 4); }
      if (ui.k) {
        const y = bot + (small ? 15 : 28);
        pen.line(g, [[X + u * 1.5, y], [X + u * 10.5, y]], '#d5c9a4', small ? 4 : 6);
        pen.knob(g, X + u * (1.5 + k / 2), y, ONT, 'x', m.hot === 'k' || m.hold === 'k', small ? 11 : 14);
      }
    },
  };

  /* ── 3. 색: 필터가 나눈다 ── */
  /* I 는 빛 전체의 세기, r g b 는 그 안에 섞인 세 빛의 몫(0~1). 몫은 장면의 손잡이로만 바꾼다 */
  const KEY = {R: 'r', G: 'g', B: 'b'}, lit3 = s => ({R: s.r * s.I, G: s.g * s.I, B: s.b * s.I}), EXP = 2, cnt3 = s => M.counts(lit3(s), EXP, !!s.f), val3 = s => M.reconstruct(cnt3(s)), names = s => (s.I ? M.COLORS.filter(c => s[KEY[c]] > 0).map(c => M.NAME[c]) : []);
  const pal = {
    k: '색', nick: '색을 나누는 필터', s: {I: 1, r: 1, g: 0, b: .5, f: 1}, b: {I: 1, f: 1}, act: 'f', cols: '1.1fr 1.15fr 1.15fr',
    n: {
      I: {i: 1, at: [0, 0], n: '빛 전체의 세기', min: 0, max: 2, step: .5, d: 1, c: '#7a4a86', fmt: v => trim(v, 1)},
      f: {i: 1, at: [0, 1], n: '색 필터', opts: ['없음', '있음'], c: C.ink},
      N: {at: [1, .5], n: '세 화소에 모인 전자', plain: 1, u: '개', c: C.blue, f: s => { const c = cnt3(s); return c.R + c.G * 100 + c.B * 1e4; }, tag: () => '', fmt: (v, s) => M.COLORS.map(c => num(cnt3(s)[c])).join(', '), e: () => `${tint(INK.R, '빨강')}, ${tint(INK.G, '초록')}, ${tint(INK.B, '파랑')} 화소`},
      V: {at: [2, .5], n: '사진으로 알 수 있는 것', plain: 1, c: C.plum, f: s => { const v = val3(s); return s.f * 1e3 + v.r + v.g + v.b; }, tag: () => '', fmt: (v, s) => (s.f ? '색과 밝기' : '밝기만'), e: s => (s.f ? '세 값을 합치면 원래 색이 돼요' : '세 값이 똑같아서 흑백이에요')},
    },
    l: [['I', 'N', '광자 하나에 하나'], ['f', 'N', '같은 색만 지나가요'], ['N', 'V', '값을 합쳐요']],
    claim({s}) {
      const n = names(s);
      if (!n.length) return '빛이 없으면<br>세 화소 모두 0개예요';
      if (!s.f) return `필터가 없으면 세 화소에<br>똑같이 ${num(cnt3(s).R)}개씩 모여요`;
      return n.length > 2 ? '세 화소에 모두<br>전자가 모였어요' : `${n.join('과 ')} 화소에만<br>전자가 모였어요`;
    },
    enter(m) { m.mem.key = null; m.mem.c = 0; m.mem.T = EXP; },
    steps: [
      {
        k: '예상', h: '화소를 덮은 색 필터를 떼고<br>찍으면 사진은 어떻게 될까요?', p: '왼쪽은 CCD를 위에서 본 모습이에요. 화소마다 빨강, 초록, 파랑 필터가 한 칸씩 엇갈려 덮여 있어요.',
        s: {I: 1, r: 1, g: 0, b: .5, f: 1}, show: [], fix: 1, ui: {photo: 1}, ask: ['색이 더 선명해진다', '흑백이 된다', '아무것도 안 찍힌다'], ok: 1,
        a: {
          h: '색이 사라지고<br>흑백 사진이 돼요', s: {f: 0}, show: ['V'], ui: {photo: 1},
          p: ['빛은 더 많이 들어와요. 그런데 색은 사라져요.', '맞아요. 빛은 더 많이 들어오지만 색은 사라져요.', '빛은 오히려 더 많이 들어와요. 사라지는 것은 색이에요.'],
        },
        go: '왜 색이 사라질까요?',
      },
      {
        k: '필터 없이', h: '화소는 광자의 수만 세고<br>색은 구별하지 못해요', p: '빨간 광자도 파란 광자도 전자를 하나씩 떼어 내요. 그래서 세 화소에 똑같이 12개씩 모여요. 전자만 보고는 어떤 색이 왔는지 알 수 없어요.',
        s: {I: 1, r: 1, g: 0, b: .5, f: 0}, jump: 1, ui: {},
      },
      {
        k: '필터', h: '필터는 같은 색의 빛만<br>화소로 들여보내요', p: '빨강 화소에 8개, 파랑 화소에 4개가 모이고 초록 화소는 비었어요. 전자가 없는 화소를 보면 초록빛이 없었다는 것까지 알 수 있어요.',
        s: {I: 1, r: 1, g: 0, b: .5, f: 1}, jump: 1, lit: ['f', 'N'], ui: {},
      },
      {
        k: '합치기', h: '세 화소의 값을 합치면<br>원래의 색이 돼요', p: '8, 0, 4개가 128, 0, 64로 바뀌고, 셋을 섞은 색이 사진에 찍혀요. 디지털카메라, 스캐너, 비디오카메라, 천체 망원경이 모두 이렇게 색을 기록해요.',
        s: {I: 1, r: 1, g: 0, b: .5, f: 1}, lit: ['N', 'V'], ui: {mixv: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => pal.claim(m), p: '장면 속 손잡이로 세 가지 빛을 섞어 보세요. 전체 세기를 바꾸고 필터도 떼어 보세요.', s: {I: 1, r: 1, g: .5, b: 0, f: 1}, act: 'I', ui: {k: 1, mixv: 1}},
      {
        k: '문제', tasks: [
          {
            h: '빨강 4개, 초록 0개, 파랑 8개.<br>어떤 빛이 들어왔을까요?', p: '장면 속 손잡이로 세 가지 빛의 세기를 맞춰 보세요.',
            s: {I: 1, r: 1, g: 1, b: 1, f: 1}, act: 'I', show: [], fix: 1, ui: {k: 1}, btn: '확인', ok: ({s}) => s.r === .5 && !s.g && s.b === 1,
            yes: '맞았어요.<br>빨강과 파랑이 섞인 빛이에요', yp: '전자가 모인 화소의 필터 색만 들어온 빛에 들어 있어요. 파랑 화소에 2배로 모였으니 파란빛이 2배로 세요.',
            no: ({s}) => { const c = cnt3(s); return `지금은 빨강 ${num(c.R)}개, 초록 ${num(c.G)}개, 파랑 ${num(c.B)}개예요. ${c.G ? '초록 화소가 비려면 어떤 빛이 없어야 할까요?' : '전자의 수는 빛의 세기에 비례해요.'}`; },
          },
          {
            h: '이 빛을 2배로 세게 비추면<br>전자는 몇 개씩 모일까요?', p: '지금은 빨강, 초록, 파랑 화소에 8개, 0개, 4개가 모였어요.',
            s: {I: 1, r: 1, g: 0, b: .5, f: 1}, act: 'I', show: [], fix: 1, ui: {}, then: m => m.to({I: 2}), ask: ['8개, 0개, 4개', '16개, 0개, 8개', '16개, 4개, 8개'], ok: 1,
            yes: '맞았어요.<br>빨강과 파랑만 2배가 돼요', yp: '전자의 수는 필터를 지난 빛의 세기에 비례해요. 초록빛은 처음부터 없었으니 초록 화소는 여전히 0개예요.',
            why: ['빛이 2배로 세면 1초에 오는 광자가 많아져요.', '', '초록 화소에 닿는 빛이 있었는지 보세요.'],
          },
          {
            h: '빨간빛을 아주 세게 비추면<br>초록 화소에는 몇 개 모일까요?', p: '초록 화소에는 초록 필터가 덮여 있어요.',
            s: {I: 2, r: 1, g: 0, b: 0, f: 1}, act: 'I', show: [], keep: 1, lit: [], fix: 1, ui: {q: 1}, after: {q: 0}, ask: ['16개', '8개', '0개'], ok: 2,
            yes: '맞았어요. 하나도 없어요', yp: '필터가 빨간빛을 막아서 광자가 화소에 닿지 못해요. 아무리 세게 비춰도 마찬가지예요.',
            why: ['필터가 없을 때의 답이에요.', '빨간빛이 초록 필터를 지날 수 있을까요?', ''],
          },
        ],
      },
    ],
    knobs(m) {
      if (m.ui.photo) return [];
      const G = geo(m, 3), k = goKnob(m, G);
      if (m.ui.k) for (const c of M.COLORS) { const T = track(m, G, c); k.push({id: KEY[c], x: T.x + T.w * m.s[KEY[c]], y: T.y, r: m.small ? 26 : 34}); }
      return k;
    },
    grab(m, id) { if (id === 'go') m.mem.c = 0; },
    pull(m, id, x) { if (id === 'go') return; const G = geo(m, 3), T = track(m, G, 'R'), v = clamp(round((x - T.x) / T.w * 2) / 2, 0, 1); if (v !== m.s[id]) m.set({[id]: v}, 'I'); },
    tick(m, e) { const {s} = m; expose(m, e, [s.I, s.r, s.g, s.b, s.f].join('|'), () => M.COLORS.flatMap((c, i) => (s[KEY[c]] * s.I ? M.COLORS.map((p, j) => ({p: j, k: i, E: EN[c], rate: M.K * s[KEY[c]] * s.I, ok: M.passes(s.f ? p : null, c)})) : [])), EXP); },
    draw(g, w, h, m) {
      const {s, ui, small} = m, q = m.mem;
      ground(g, w, h);
      if (ui.photo) { photo(g, w, h, m); return; }
      const G = geo(m, 3), {cx, x0, pw, ly, ft, fh, sy, bot} = G, gap = small ? 40 : 72, lx = i => cx + (i - 1) * gap, o = q.c >= 98 ? 0 : clamp(q.c / .15, 0, 1) * (1 - clamp((q.c - q.T) / .15, 0, 1));
      M.COLORS.forEach((c, i) => { if (s[KEY[c]] * s.I) beam(g, G, lx(i), EN[c], s[KEY[c]] * s.I, o); });
      chip(g, x0, pw * 3, 9, G, e => +(e % 3 === 1));
      M.COLORS.forEach((c, i) => {
        if (i) pen.line(g, [[x0 + pw * i, sy], [x0 + pw * i, bot]], 'rgba(60,76,104,.45)', small ? 1.2 : 1.8, [4, 5]);
        if (s.f) { pen.box(g, x0 + pw * i + 1.5, ft, pw - 3, fh, small ? 2 : 4, light.css(light.rgb(EN[c]), .82)); if (!small) pen.text(g, `${M.NAME[c]} 필터`, x0 + pw * (i + .5), ft + fh / 2 + .5, 14, {halo: 0, c: c === 'G' ? '#12300a' : '#fff', w: 600}); }
      });
      shutter(g, G, q);
      shots(g, G, q, a => lx(a.k));
      M.COLORS.forEach((c, i) => light.lamp(g, lx(i), ly, PI / 2, s[KEY[c]] * s.I ? light.css(light.rgb(EN[c])) : '#9aa6b0', G.zl * (small ? .95 : 1)));
      again(g, m, G, q);
      M.COLORS.forEach((c, i) => pen.chip(g, `${small ? '' : M.NAME[c] + ' 화소 '}${ui.q ? '?' : got(q, i) + '개'}`, x0 + pw * (i + .5), bot - (small ? 14 : 26), m.fs, {c: INK[c], W: w}));
      /* 오른쪽: 세 가지 빛의 세기와 합친 색 */
      const {px, py, card: cw} = G, mid = px + cw / 2, tt = small ? 12.5 : 15.5;
      card(g, G, ui.mixv ? (small ? 216 : 346) : small ? 120 : 190);
      M.COLORS.forEach(c => {
        const T = track(m, G, c), v = s[KEY[c]], x = T.x + T.w * v;
        pen.text(g, {R: '빨간빛', G: '초록빛', B: '파란빛'}[c], T.x - (small ? 5 : 8), T.y - (small ? 17 : 24), tt, {al: 'left', halo: 0, c: INK[c], w: 600});
        pen.text(g, trim(v * s.I, 1), T.x + T.w + (small ? 5 : 8), T.y - (small ? 17 : 24), tt, {al: 'right', halo: 0, c: INK[c], w: 600});
        pen.line(g, [[T.x, T.y], [T.x + T.w, T.y]], '#dfe6eb', small ? 5 : 8);
        if (v) pen.line(g, [[T.x, T.y], [x, T.y]], light.css(light.rgb(EN[c])), small ? 5 : 8);
        if (ui.k) pen.knob(g, x, T.y, INK[c], 'x', m.hot === KEY[c] || m.hold === KEY[c], small ? 9 : 12);
      });
      if (ui.mixv) {
        const v = M.reconstruct({R: got(q, 0), G: got(q, 1), B: got(q, 2)}), y = py + (small ? 124 : 198), a = small ? 46 : 78, L = cw - (small ? 20 : 40);
        pen.box(g, mid - L / 2 - 2, y - 2, L + 4, a + 4, 6, '#9aa6b0');
        pen.box(g, mid - L / 2, y, L, a, 5, `rgb(${v.r},${v.g},${v.b})`);
        pen.text(g, `${v.r}, ${v.g}, ${v.b}`, mid, y + a + (small ? 15 : 24), small ? 14 : 19, {halo: 0, c: C.plum, w: 600});
        pen.text(g, '사진에 찍힌 색', mid, y + a + (small ? 32 : 47), tt - (small ? .5 : .5), {halo: 0, c: C.soft});
      }
    },
  };
  const track = (m, G, c) => { const i = M.COLORS.indexOf(c), {small} = m, pad = small ? 16 : 28; return {x: G.px + pad, w: G.card - pad * 2, y: G.py + (small ? 33 : 52) + i * (small ? 35 : 56)}; };
  /* 위에서 본 CCD 와 찍힌 사진: 하늘 앞의 사과 */
  const PW = 18, PH = 14, scene = (x, y) => {
    const a = hypot((x - 8.6) / 4.7, (y - 8) / 4.3);
    if (x >= 9 && x <= 12 && y >= 1 && y <= 3 && abs((x - 9) - (3 - y) * 1.2) < 1.5) return [.25, .7, .28];
    if (x === 8 && y >= 2 && y <= 4) return [.42, .28, .16];
    if (a < 1) return hypot(x - 6.6, y - 6.4) < 1.3 ? [1, .72, .66] : [.9 - .25 * max(0, a - .6), .16, .16];
    if (y > 10) return y === 11 ? [.86, .68, .44] : [.78, .58, .36];
    return [.5 + y * .02, .74 + y * .012, .97];
  };
  const photo = (g, w, h, m) => {
    const {A, s, small} = m, X = A.x0 + (small ? 8 : 14), B = w - (small ? 8 : 26) - X, gp = small ? 12 : 30, u = min((B - gp) / 2 / PW, (h - A.y0 - (small ? 34 : 90)) / PH), W = u * PW, H = u * PH, x1 = X + (B - gp - W * 2) / 2, x2 = x1 + W + gp, y0 = A.y0 + (h - A.y0 - H - (small ? 20 : 34)) / 2;
    for (const x of [x1, x2]) pen.box(g, x - 4, y0 - 4, W + 8, H + 8, 5, x === x1 ? '#4a5763' : '#fff');
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const c = scene(x, y), k = M.COLORS.indexOf(M.filterAt(y, x)), v = min(255, round((c[0] + c[1] + c[2]) / 3 * 285));
      g.fillStyle = s.f ? light.css(light.rgb(EN[M.COLORS[k]]).map(a => round(a * (.25 + .8 * c[k])))) : grey(v);
      g.fillRect(x1 + x * u + .5, y0 + y * u + .5, u - 1, u - 1);
      g.fillStyle = s.f ? `rgb(${c.map(a => round(a * 255)).join()})` : grey(v);
      g.fillRect(x2 + x * u, y0 + y * u, ceil(u), ceil(u));
    }
    const t = small ? 13 : 16;
    pen.text(g, small ? '위에서 본 CCD' : `위에서 본 CCD (필터 ${s.f ? '있음' : '없음'})`, x1 + W / 2, y0 + H + (small ? 17 : 28), t, {halo: 0, c: C.soft});
    pen.text(g, '찍힌 사진', x2 + W / 2, y0 + H + (small ? 17 : 28), t, {halo: 0, c: C.soft});
  };

  Flow.add('III2-05', {parts: [gather, shift, pal]});
})();
