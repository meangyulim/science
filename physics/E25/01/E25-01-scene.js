/* E25-01 레이저: 유도 방출로 빛 늘리기, 퍼지지 않는 빛과 쓰임새. 계산은 E25-01-model.js, 광자 그림은 kit/photon.js
   원자와 광자는 아주 크게 그리고, 거리는 줄여서 그린다. 레이저는 빨간빛(632.8 nm) */
(() => {
  'use strict';
  const {C, pen, num, clamp, mix, still} = Flow, L = Flow.light, M = window.E25_01;
  const {min, max, abs, round, PI, sin, cos, log10, log2, floor, hypot} = Math, TAU = PI * 2;
  const E0 = 1.96, RED = L.dark(E0), UP = '#b3560a', DOWN = '#5b6f86', HOP = C.blue, GAIN = C.plum, DIST = '#7b5a2e', WIDE = C.blue, FLASH = '#8a5a00';
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(40,60,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const room = (g, w, h, m, a = '#fbe9e6', b = '#fffaf8') => {
    pen.fade(g, 0, 0, w, h, a, b); const x = m.A.x0; if (!x) return;
    const s = g.createLinearGradient(x - 90, 0, x + 26, 0); s.addColorStop(0, 'rgba(255,251,250,1)'); s.addColorStop(1, 'rgba(255,251,250,0)'); g.fillStyle = '#fffbfa'; g.fillRect(0, 0, x - 89, h); g.fillStyle = s; g.fillRect(x - 90, 0, 116, h);
  };
  const many = N => (N >= 1e4 ? `${num(N / 1e4, N < 1e5 ? 1 : 0)}만` : N >= 10 ? num(N) : abs(N - round(N)) < .02 ? num(round(N)) : num(N, N < 1 ? 2 : 1));
  const area = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 26), y0 = A.y0 + (small ? 2 : 14), y1 = h - (small ? 6 : 24); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };

  /* 원자 하나: 아래 칸과 위 칸, 전자. up 은 0(바닥)~1(들뜸) */
  const atom = (g, x, y, r, up) => {
    const e = clamp(up, 0, 1);
    if (e > .5) { const s = g.createRadialGradient(x, y, r * .6, x, y, r * 1.7); s.addColorStop(0, 'rgba(255,170,60,.55)'); s.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = s; g.fillRect(x - r * 1.7, y - r * 1.7, r * 3.4, r * 3.4); }
    pen.dot(g, x, y, r, e > .5 ? '#fff0d6' : '#e6edf5'); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = e > .5 ? '#e08a2c' : '#8b9db1'; g.lineWidth = max(1.4, r * .07); g.setLineDash([]); g.stroke();
    for (const q of [-1, 1]) pen.line(g, [[x - r * .52, y + q * r * .42], [x + r * .52, y + q * r * .42]], '#5f6d7c', max(1.3, r * .07));
    pen.dot(g, x, y + r * mix(.42, -.42, e) - r * .06, max(2.2, r * .17), e > .5 ? UP : DOWN);
  };
  const photon = (g, m, x, y, a = 0, k = 1, E = E0, t = null) => { g.save(); g.globalAlpha = clamp(k, 0, 1); L.packet(g, x, y, a, E, t ?? (still ? 0 : m.t * .5), m.small); g.restore(); };

  /* ── 1. 증폭 ── */
  /* 들뜬 원자 하나와 지나가는 빛 */
  const single = (g, w, h, m) => {
    const {small, ui, fs} = m, a = area(m), cx = a.x0 + a.W * .47, cy = a.y0 + a.H * .48, r = min(a.H * .27, small ? 52 : 104), u = ui.q ? .1 : still ? .75 : (m.t * .3) % 1, hit = .36, go = clamp((u - hit) / (1 - hit), 0, 1), L0 = small ? 34 : 60;
    card(g, a.x0, a.y0, a.W, a.H, small ? 10 : 16);
    const off = r * .3, right = a.x1 - L0, left = a.x0 + L0;
    pen.line(g, [[a.x0 + 14, cy - off], [a.x1 - 14, cy - off]], 'rgba(178,60,48,.18)', small ? 1.4 : 2, [5, 6]);
    if (!ui.q) pen.line(g, [[cx + r, cy + off], [a.x1 - 14, cy + off]], 'rgba(178,60,48,.18)', small ? 1.4 : 2, [5, 6]);
    atom(g, cx, cy, r, ui.q ? 1 : clamp(1 - (u - hit) * 9, 0, 1));
    pen.text(g, small ? '들뜸' : '들뜬 상태', cx, cy - r * .65 - (small ? 9 : 13), small ? 13 : 15, {c: UP, w: 600}); pen.text(g, small ? '바닥' : '바닥 상태', cx, cy + r * .65 + (small ? 7 : 11), small ? 13 : 15, {c: DOWN, w: 600});
    if (ui.q) { photon(g, m, left + (small ? 8 : 24) + (still ? 0 : sin(m.t * 1.6) * 6), cy - off); pen.arrow(g, left + L0 * .9, cy - off, left + L0 * .9 + (small ? 22 : 44), cy - off, RED, small ? 3 : 4.5); pen.text(g, '?', (cx + r + a.x1) / 2, cy, small ? 38 : 70, {halo: 0, w: 600, c: C.ink}); pen.text(g, '똑같은 크기의 빛', a.x0 + (small ? 12 : 26), a.y1 - (small ? 16 : 30), small ? 13 : fs, {al: 'left', halo: 0, c: RED, w: 600}); return; }
    if (go < .7) for (const q of [-1, 1]) photon(g, m, right, cy + q * off, 0, .3);
    if (!go) photon(g, m, mix(left - 10, cx, u / hit), cy - off); else { const x = mix(cx, right, go); photon(g, m, x, cy - off); photon(g, m, x, cy + off); if (go > .3) photon(g, m, left, cy - off, 0, .3); }
    pen.text(g, small ? '하나가' : '들어온 빛 하나', a.x0 + (small ? 10 : 26), cy - off - (small ? 20 : 34), small ? 13.5 : fs, {al: 'left', halo: 0, c: RED, w: 600});
    pen.text(g, small ? '둘이 돼요' : '똑같은 빛 둘', a.x1 - (small ? 10 : 26), cy + off + (small ? 22 : 38), small ? 13.5 : fs, {al: 'right', halo: 0, c: RED, w: 600});
  };
  /* 세 가지 일 */
  const three = (g, w, h, m) => {
    const {small, fs} = m, a = area(m), gap = small ? 5 : 14, W = (a.W - gap * 2) / 3, r = small ? 20 : min(44, a.H * .11), pk = small ? 17 : 32, y1 = a.y0 + a.H * (small ? .34 : .35), y2 = a.y0 + a.H * (small ? .73 : .72), t = still ? 0 : m.t;
    [['삼키기', '흡수', DOWN], ['저절로 내놓기', '자발 방출', C.plum], ['따라 내놓기', '유도 방출', RED]].forEach(([k, name, c], i) => {
      const x = a.x0 + i * (W + gap), cx = x + W / 2, s = still ? 0 : sin(t * 1.8) * (small ? 1.5 : 5);
      card(g, x, a.y0, W, a.H, small ? 8 : 12);
      pen.text(g, small ? name : `${k} (${name})`, cx, a.y0 + (small ? 15 : 30), small ? 13.5 : 16, {halo: 0, w: 600, c});
      const ax = [cx + r * .75, cx, cx + r * .75][i], bx = [cx, cx - r * .6, cx - r * .9][i];
      atom(g, ax, y1, r, i ? 1 : 0); if (i !== 1) photon(g, m, ax - r - pk + s, y1);
      pen.arrow(g, cx, mix(y1, y2, .5) - (small ? 8 : 15), cx, mix(y1, y2, .5) + (small ? 8 : 15), '#a3adb8', small ? 2.4 : 4);
      atom(g, bx, y2, r, i ? 0 : 1);
      if (i === 1) photon(g, m, bx + (r + pk) * .84 + s * .7, y2 - (r + pk) * .5 - s * .5, -.55); if (i === 2) for (const q of [-1, 1]) photon(g, m, bx + r + pk + s, y2 + q * r * .42);
      pen.text(g, [small ? '빛이 사라져요' : '빛이 사라지고 원자가 들떠요', small ? '방향이 제멋대로' : '언제, 어디로 갈지 제멋대로예요', small ? '똑같은 빛 둘' : '똑같은 빛이 나란히 나와요'][i], cx, a.y1 - (small ? 14 : 28), small ? 13 : 15, {halo: 0, c: C.ink});
    });
  };
  /* 1 → 2 → 4 → 8 */
  const snow = (g, w, h, m) => {
    const {small, fs} = m, a = area(m), top = a.y0 + (small ? 26 : 56), lh = (a.y1 - top - (small ? 4 : 14)) / 8, Y = i => top + lh * (i + .5), r = min(lh * .46, small ? 10 : 21), X = k => a.x0 + a.W * [.02, .235, .485, .735, .985][k], u = still ? .55 : (m.t * .32 + .4) % 1, pk = small ? 17 : 30;
    const lanes = [[3], [3, 4], [2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6, 7]], fresh = [[4], [2, 5], [0, 1, 6, 7]];
    card(g, a.x0, a.y0, a.W, a.H, small ? 10 : 16);
    lanes.forEach((row, k) => {
      const x0 = X(k) + (k ? r : 0), x1 = X(k + 1) - (k < 3 ? r : 0), mid = (x0 + x1) / 2;
      pen.text(g, `${row.length}${small ? '' : '개'}`, mid, a.y0 + (small ? 15 : 30), small ? 16 : 22, {halo: 0, w: 600, c: RED});
      for (const i of row) { pen.line(g, [[k && !fresh[k - 1].includes(i) ? X(k) : x0, Y(i)], [x1 + (k < 3 ? r : 0), Y(i)]], 'rgba(178,60,48,.16)', small ? 1.2 : 2); const x = mix(x0 + pk * .5, x1 - pk * .3, u); photon(g, m, x, Y(i), 0, min(1, u * 8, (1 - u) * 8)); }
    });
    fresh.forEach((row, k) => { for (const i of row) atom(g, X(k + 1), Y(i), r, u > .9 ? 1 - (u - .9) * 10 : 1); });
  };
  /* 거울 사이의 관 */
  const ORDER = [11, 4, 19, 0, 14, 7, 22, 9, 2, 17, 12, 5, 20, 15, 1, 23, 8, 18, 3, 13, 21, 6, 16, 10];
  const tube = (g, w, h, m) => {
    const {small, ui, s, fs} = m, a = area(m), N = M.count(s.f, s.n), cols = small ? 8 : 8, rows = 3, on = round(24 * s.f / 100), mir = ui.mir, th = min(a.H * (small ? .46 : .42), small ? 104 : 210), cy = a.y0 + a.H * (small ? .47 : .47);
    const X0 = a.x0 + (small ? (mir ? 22 : 56) : mir ? 46 : 118), X1 = a.x1 - (small ? (mir ? (ui.out ? 92 : 22) : 56) : mir ? (ui.out ? 210 : 46) : 118), TW = X1 - X0, Y0 = cy - th / 2, Y1 = cy + th / 2, r = min(th / rows * .3, TW / cols * .34), t = still ? .6 : m.t;
    /* 에너지를 넣는 등 */
    const p = ui.off ? 0 : s.f / 100, ly = small ? 13 : 28;
    for (const y of [Y0 - ly, Y1 + ly]) { if (p) { const e = g.createLinearGradient(0, y - ly * 1.2, 0, y + ly * 1.2); e.addColorStop(0, 'rgba(255,205,70,0)'); e.addColorStop(.5, `rgba(255,205,70,${.75 * p})`); e.addColorStop(1, 'rgba(255,205,70,0)'); g.fillStyle = e; g.fillRect(X0, y - ly * 1.2, TW, ly * 2.4); } pen.box(g, X0 + TW * .06, y - (small ? 3.5 : 7), TW * .88, small ? 7 : 14, small ? 3.5 : 7, p ? '#ffe9a6' : '#c9d1d9'); for (const q of [.06, .94]) pen.box(g, X0 + TW * q - (small ? 4 : 9), y - (small ? 4.5 : 9), small ? 8 : 18, small ? 9 : 18, 3, '#7d8a97'); }
    pen.box(g, X0, Y0, TW, th, small ? 8 : 14, 'rgba(226,236,246,.92)'); g.beginPath(); g.roundRect(X0, Y0, TW, th, small ? 8 : 14); g.strokeStyle = '#a9b8c8'; g.lineWidth = small ? 1.6 : 3; g.setLineDash([]); g.stroke();
    const k = clamp((log2(max(N, .02)) + 1) / 12, 0, 1), bh = th * mix(.05, .62, k);
    if (mir) { const e = g.createLinearGradient(0, cy - bh, 0, cy + bh); e.addColorStop(0, 'rgba(235,60,48,0)'); e.addColorStop(.5, `rgba(235,60,48,${.12 + .6 * k})`); e.addColorStop(1, 'rgba(235,60,48,0)'); g.fillStyle = e; g.fillRect(X0, cy - bh, TW, bh * 2); if (ui.out && N > 1) { const o = g.createLinearGradient(0, cy - bh * .5, 0, cy + bh * .5); o.addColorStop(0, 'rgba(235,60,48,0)'); o.addColorStop(.5, `rgba(235,60,48,${.1 + .75 * k})`); o.addColorStop(1, 'rgba(235,60,48,0)'); g.fillStyle = o; g.fillRect(X1, cy - bh * .5, a.x1 - X1, bh); } }
    for (let i = 0; i < 24; i++) { const c = i % cols, q = floor(i / cols); atom(g, X0 + TW * (c + .5 + (q % 2 ? .14 : -.14)) / cols, Y0 + th * (q + .5) / rows, r, ORDER.indexOf(i) < on ? 1 : 0); }
    if (!mir) {
      /* 한 번 지날 때: 넷이 들어가 몇이 나오나 */
      const out = clamp(round(4 * M.gain(s.f)), 0, 8), u = still ? .5 : (m.t * .5 + .4) % 1, pk = small ? 20 : 40;
      for (let i = 0; i < 4; i++) photon(g, m, mix(a.x0 + pk - 4, X0 - pk + 2, small ? .5 : u), cy + (i - 1.5) * th * .2, 0, small ? 1 : min(1, u * 5, (1 - u) * 5));
      for (let i = 0; i < out; i++) photon(g, m, mix(X1 + pk - 2, a.x1 - pk + 4, small ? .5 : u), cy + (i - (out - 1) / 2) * th * (out > 5 ? .135 : .2), 0, small ? 1 : min(1, u * 5, (1 - u) * 5));
      pen.text(g, '4개', (a.x0 + X0) / 2, Y0 - (small ? 12 : 26), small ? 15 : 21, {w: 600, c: RED}); pen.text(g, `${out}개`, (X1 + a.x1) / 2, Y0 - (small ? 12 : 26), small ? 15 : 21, {w: 600, c: RED});
      pen.chip(g, `늘리는 원자 ${on} · 삼키는 원자 ${24 - on}`, (X0 + X1) / 2, a.y1 - (small ? 11 : 20), small ? 13 : 17, {W: w});
      return;
    }
    /* 거울 */
    const mh = th * 1.12, mw = small ? 9 : 18; const s1 = g.createLinearGradient(X0 - mw, 0, X0, 0); s1.addColorStop(0, '#7f8d9b'); s1.addColorStop(1, '#e9eff5'); pen.box(g, X0 - mw - 2, cy - mh / 2, mw, mh, 3, s1);
    pen.box(g, X1 + 2, cy - mh / 2, mw, mh, 3, ui.out ? 'rgba(150,190,222,.62)' : '#c3ced9'); g.beginPath(); g.roundRect(X1 + 2, cy - mh / 2, mw, mh, 3); g.strokeStyle = '#7f98ae'; g.lineWidth = 1.4; g.stroke();
    /* 비스듬한 빛은 옆으로 새고 곧은 빛만 오간다 */
    if (ui.side) [[.2, -1, .9], [.47, 1, 1.12], [.68, -1, 1.25], [.86, 1, 1.0]].forEach(([q, d, an], i) => { const x = X0 + TW * q, l = th * .5 + (small ? 34 : 72), v = still ? .7 : (m.t * .35 + i * .27) % 1, ex = x + cos(an) * l, ey = cy + d * sin(an) * l; pen.line(g, [[x, cy], [ex, ey]], 'rgba(150,72,150,.4)', small ? 1.4 : 2.2, [5, 5]); photon(g, m, mix(x, ex, v), mix(cy, ey, v), d * an, min(1, (1 - v) * 5)); });
    const lanes = clamp(round(log2(max(N, 1)) * .6) + 1, 1, 6), u = still ? .35 : (m.t * .4) % 2, x = mix(X0 + 26, X1 - 26, u < 1 ? u : 2 - u); for (let i = 0; i < lanes; i++) photon(g, m, x - (i % 2) * (small ? 24 : 60) * (u < 1 ? 1 : -1), cy + (i - (lanes - 1) / 2) * th * .13, 0, N < 1 ? .3 : 1);
    if (s.n > 0) { const y = cy + th / 6; pen.arrow(g, X0 + TW * .3, cy - th / 6, X0 + TW * .16, cy - th / 6, RED, small ? 2 : 3.4); pen.arrow(g, X0 + TW * .7, y, X0 + TW * .84, y, RED, small ? 2 : 3.4); }
    if (ui.out && N > 1.5) { const v = still ? .5 : (m.t * .7 + .4) % 1, n = clamp(round(k * 4), 1, 3); for (let i = 0; i < n; i++) photon(g, m, mix(X1 + (small ? 26 : 48), a.x1 - (small ? 14 : 24), v), cy + (i - (n - 1) / 2) * bh * .32, 0, min(1, v * 5, (1 - v) * 5)); }
    const by = Y1 + ly + (small ? 20 : 40);
    if (ui.side) pen.chip(g, small ? '비스듬한 빛은 새어 나가요' : '비스듬한 빛은 옆으로 새어 나가요', (X0 + X1) / 2, a.y1 - (small ? 11 : 20), small ? 13 : fs, {c: C.plum, W: w});
    else if (ui.out) { pen.text(g, small ? '모두 반사' : '모두 되돌리는 거울', small ? a.x0 + 2 : X0 - mw, by, small ? 13 : 16, {al: 'left', w: 600, c: C.soft}); pen.text(g, small ? '조금 통과' : '조금 내보내는 거울', small ? X1 - 26 : X1 + mw, by, small ? 13 : 16, {al: small ? 'left' : 'center', w: 600, c: '#3f7396'}); pen.text(g, N > 30 ? '레이저' : ui.off ? '꺼졌어요' : N > 1.5 ? '아직 약해요' : '나오지 않아요', small ? a.x1 - 2 : (X1 + a.x1) / 2 + 10, Y0 - (small ? 4 : 12), small ? 14 : 19, {al: small ? 'right' : 'center', w: 600, c: N > 30 ? RED : C.soft}); }
  };

  const amp = {
    k: '증폭', nick: '빛을 늘리기', s: {f: 80, n: 10}, b: {f: 50, n: 10}, act: 'f', cols: '1.1fr 1.1fr 1.3fr',
    n: {
      f: {i: 1, at: [0, 0], n: '들뜬 원자', u: '%', min: 0, max: 100, step: 5, c: UP, tag: () => ''},
      n: {i: 1, at: [0, 1], n: '빛이 지난 횟수', u: '번', min: 0, max: 20, step: 1, c: HOP, tag: () => ''},
      g: {at: [1, 0], n: '한 번 지날 때', u: '배', d: 2, c: GAIN, tag: () => '', f: s => M.gain(s.f), e: s => (abs(s.f - 50) < 2 ? '늘린 만큼 삼켜요' : s.f > 50 ? '늘리는 원자가 더 많아요' : '삼키는 원자가 더 많아요'), lo: () => 0, hi: () => 2.15},
      N: {at: [2, .5], n: '하나였던 광자는', c: RED, tag: () => '', f: s => M.count(s.f, s.n), fmt: many, un: () => '개', e: s => { const N = M.count(s.f, s.n); return N < .99 ? '대부분 삼켜져요' : N < 1.01 ? '늘지도 줄지도 않아요' : '지날 때마다 곱해져요'; }},
    },
    l: [['f', 'g', '많을수록 커요'], ['g', 'N'], ['n', 'N']],
    steps: [
      {
        k: '예상', h: '들뜬 원자 옆으로<br>빛이 지나가면?', p: '에너지를 얻어 위 칸에 올라간 원자예요. 떨어질 때 내놓을 빛과 똑같은 크기의 빛이 옆을 지나가요. 어떻게 될까요?',
        s: {f: 100, n: 1}, show: [], fix: 1, ui: {one: 1, q: 1}, ask: ['그냥 지나간다', '원자가 빛을 삼킨다', '빛이 하나 더 나온다'],
        a: {h: '똑같은 빛이<br>하나 더 나와요', show: ['N'], ui: {one: 1}, p: ['지나가기만 하지 않아요. 원자를 건드려 아래로 떨어지게 하고, 똑같은 빛을 하나 더 데려가요.', '바닥에 있는 원자라면 삼켜요. 이미 들뜬 원자는 오히려 떨어지면서 똑같은 빛을 내놓아요.', '맞아요. 원자가 떨어지면서 색도 방향도 물결의 박자도 똑같은 빛을 내놓아요. <b>유도 방출</b>이라고 해요.']},
        go: '원자가 하는 일은?',
      },
      {
        k: '세 가지', h: '원자가 빛을 만나면<br>세 가지 일이 생겨요', p: '바닥 원자는 빛을 삼키고 올라가요. 들뜬 원자는 가만두면 아무 방향으로나 빛을 내놓아요. 지나가는 빛이 있을 때만 똑같은 빛을 나란히 내놓아요.',
        s: {f: 100, n: 1}, show: [], lit: [], fix: 1, ui: {three: 1},
      },
      {
        k: '눈덩이', h: '하나가 둘, 둘이 넷,<br>넷이 여덟이 돼요', p: '새로 나온 빛이 옆의 들뜬 원자를 또 건드려요. 지날 때마다 두 배가 되니 10번이면 1000개가 넘어요. 이렇게 빛이 늘어나는 것을 <b>증폭</b>이라고 해요.',
        s: {f: 100, n: 3}, show: ['g', 'N'], lit: ['g', 'n', 'N'], fix: 1, ui: {snow: 1},
      },
      {
        k: '절반', h: '들뜬 원자가 절반보다<br>많아야 빛이 늘어요', p: '바닥 원자는 빛을 삼켜요. 꼭 절반이면 늘린 만큼 사라져요. 막대로 들뜬 원자를 늘려 보세요. 등으로 에너지를 계속 넣어 줘야 절반을 넘길 수 있어요.',
        s: {f: 50, n: 1}, show: ['g'], lit: ['f', 'g'], fix: ['n'], ui: {},
      },
      {
        k: '거울', h: '거울 사이를 오가며<br>곧은 빛만 남아요', p: '비스듬한 빛은 몇 번 못 가고 옆으로 새어 나가요. 거울에 수직인 빛만 계속 오가며 늘어나요. 지난 횟수를 늘려 보세요.',
        s: {f: 80, n: 6}, b: {f: 80, n: 6}, act: 'n', show: ['g', 'N'], lit: ['n', 'N'], fix: ['f'], ui: {mir: 1, side: 1},
      },
      {
        k: '새어 나감', h: '한쪽 거울로 조금 내보낸<br>빛이 레이저예요', p: '오른쪽 거울은 빛을 조금 통과시켜요. 그래서 색이 하나이고 박자가 맞고 곧게 가는 빛이 나와요.',
        s: {f: 80, n: 15}, show: ['g', 'N'], fix: 1, ui: {mir: 1, out: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const N = M.count(s.f, s.n); return N > 1.01 ? `광자 하나가<br>${many(N)}개로 늘었어요` : N < .99 ? '삼키는 원자가 더 많아<br>빛이 줄어들어요' : s.n ? '늘린 만큼 삼켜서<br>그대로예요' : '아직 한 번도<br>지나지 않았어요'; }, p: '모두 들뜨면 두 배, 꼭 절반이면 그대로인 모형이에요. 실제로는 빛이 세지면 들뜬 원자가 줄어 어느 세기에서 멈춰요.',
        s: {f: 80, n: 10}, ui: {mir: 1, out: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '10번 지난 광자를<br>100개보다 많게 해 보세요', p: '광자 하나에서 시작해요. 지난 횟수는 10번으로 정해져 있어요. 들뜬 원자만 바꿀 수 있어요.',
            s: {f: 60, n: 10}, show: ['g'], fix: ['n'], ui: {mir: 1, out: 1}, btn: '확인', ok: m => M.count(m.s.f, m.s.n) > 100,
            yes: ({s}) => `맞았어요. ${many(M.count(s.f, s.n))}개예요`, yp: ({s}) => `한 번에 ${num(M.gain(s.f), 2)}배인데 열 번 곱하면 이렇게 커져요. 조금만 더 들뜨게 해도 크게 달라져요.`,
            no: ({s}) => (s.f <= 50 ? '절반을 넘지 못하면 아무리 지나도 늘지 않아요.' : `아직 ${many(M.count(s.f, s.n))}개예요. 들뜬 원자를 더 늘려 보세요.`),
          },
          {
            h: '들뜬 원자가 꼭 절반이면<br>거울을 오래 오갈 때?', p: '거울 사이를 20번 지나게 해요.',
            s: {f: 50, n: 0}, show: ['g'], fix: 1, ui: {mir: 1}, then: m => m.set({n: 20}), ask: ['계속 늘어난다', '하나 그대로다', '모두 사라진다'], ok: 1,
            yes: '맞았어요. 하나 그대로예요', yp: '한 번에 1배이니 몇 번을 곱해도 1이에요. 거울이 좋아도 들뜬 원자가 절반을 넘어야 레이저가 돼요.',
            why: ['한 번 지날 때 몇 배가 되는지 노선도에서 보세요.', '', '삼키는 만큼 새로 내놓는 원자도 있어요.'],
          },
          {
            h: '에너지를 넣는 등을 끄면<br>레이저는 어떻게 될까요?', p: '거울은 그대로 있어요.',
            s: {f: 80, n: 15}, show: [], keep: 1, lit: [], fix: 1, ui: {mir: 1, out: 1}, after: {mir: 1, out: 1, off: 1}, then: m => m.set({f: 15}), ask: ['거울 덕분에 계속 나온다', '곧 꺼진다', '더 밝아진다'], ok: 1,
            yes: '맞았어요. 곧 꺼져요', yp: '들뜬 원자가 바닥으로 떨어지면 빛을 삼키는 원자가 더 많아져요. 거울은 빛을 되돌릴 뿐 늘리지 못해요.',
            why: ['거울은 되돌리기만 해요. 빛을 늘리는 것은 누구였나요?', '', '들뜬 원자를 채워 주는 것이 없어졌어요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui} = m; room(g, w, h, m); if (ui.one) single(g, w, h, m); else if (ui.three) three(g, w, h, m); else if (ui.snow) snow(g, w, h, m); else tube(g, w, h, m); },
  };

  /* ── 2. 곧은 빛 ── */
  const torch = (g, x, y, z) => { pen.box(g, x - 66 * z, y - 12 * z, 44 * z, 24 * z, 5 * z, '#4a5763'); pen.area(g, [[x - 24 * z, y - 12 * z], [x - 4 * z, y - 22 * z], [x - 4 * z, y + 22 * z], [x - 24 * z, y + 12 * z]], '#37434e'); pen.box(g, x - 5 * z, y - 21 * z, 5 * z, 42 * z, 2 * z, '#fff0b8'); pen.box(g, x - 52 * z, y - 15 * z, 12 * z, 4 * z, 2 * z, '#d9603b'); };
  const pointer = (g, x, y, z) => { pen.box(g, x - 74 * z, y - 8 * z, 66 * z, 16 * z, 5 * z, '#8b98a6'); pen.box(g, x - 10 * z, y - 6 * z, 10 * z, 12 * z, 2 * z, '#5a6774'); pen.box(g, x - 48 * z, y - 11 * z, 12 * z, 4 * z, 2 * z, '#d9402f'); pen.box(g, x - 70 * z, y - 8 * z, 5 * z, 16 * z, 2 * z, '#5a6774'); };
  const size = cm => (cm < 1 ? `${num(cm * 10)} mm` : cm < 100 ? `${num(cm, cm < 10 ? 1 : 0)} cm` : `${num(cm / 100, cm < 1e4 ? 1 : 0)} m`), micro = I => (I >= 100 ? num(I) : I >= 10 ? num(I, 1) : I >= .1 ? num(I, 2) : num(I, 3));
  const lit = I => clamp((log10(max(I, 1e-4)) + 2.6) / 6, .04, 1);
  /* 손전등과 레이저를 벽에 비추기 */
  const far = (g, w, h, m) => {
    const {small, ui, s, fs} = m, a = area(m), d = M.dist(s.d), gap = small ? 5 : 12, rh = (a.H - gap) / 2, pw = small ? 104 : min(230, a.W * .3), z = small ? .62 : 1.25, ppm = rh / 2.5;
    [0, 1].forEach(i => {
      const y = a.y0 + i * (rh + gap), cy = y + rh * (small ? .56 : .55), xs = a.x0 + (small ? 58 : 118), xp = a.x1 - pw, W = M.wide(i, d), hw = max(small ? 1.3 : 2, W / 200 * ppm), I = M.onto(i, d), c = i ? RED : FLASH, hot = !ui.pick || s.src === i;
      card(g, a.x0, y, a.W, rh, small ? 8 : 12); g.save(); g.beginPath(); g.roundRect(a.x0, y, a.W, rh, small ? 8 : 12); g.clip();
      /* 벽: 어두운 밤, 사람 하나 */
      pen.box(g, xp, y, pw, rh, 0, '#28303c'); for (let j = 1; j < 6; j++) pen.line(g, [[xp, y + rh * j / 6], [a.x1, y + rh * j / 6]], 'rgba(255,255,255,.05)', 1);
      const px = xp + pw * .78, ph = 1.7 * ppm, py = y + rh - (small ? 2 : 5); pen.dot(g, px, py - ph * .9, ph * .085, '#58667a'); pen.box(g, px - ph * .12, py - ph * .8, ph * .24, ph * .42, ph * .07, '#58667a'); pen.box(g, px - ph * .1, py - ph * .42, ph * .085, ph * .42, 2, '#58667a'); pen.box(g, px + ph * .015, py - ph * .42, ph * .085, ph * .42, 2, '#58667a');
      const bx = xp + pw * .36, by = cy, col = i ? '255,70,56' : '255,226,140';
      if (!ui.q) {
        g.save(); g.beginPath(); g.rect(xp, y, pw, rh); g.clip(); const k = lit(I), R = hw; g.beginPath(); g.arc(bx, by, max(R, small ? 2 : 3), 0, 7); g.fillStyle = `rgba(${col},${.1 + .85 * k})`; g.fill();
        if (i) { const e = g.createRadialGradient(bx, by, max(R, 2), bx, by, max(R, 2) + (small ? 12 : 24)); e.addColorStop(0, `rgba(${col},${.7 * k})`); e.addColorStop(1, `rgba(${col},0)`); g.fillStyle = e; g.beginPath(); g.arc(bx, by, max(R, 2) + (small ? 12 : 24), 0, 7); g.fill(); } g.restore();
      }
      /* 빛줄기 */
      const st = i ? (small ? 1.2 : 2) : 20 * z, en = min(hw, rh * .8), f = g.createLinearGradient(xs, 0, xp, 0); f.addColorStop(0, `rgba(${i ? col : '250,205,80'},${i ? .95 : .8})`); f.addColorStop(1, `rgba(${i ? col : '250,205,80'},${i ? .85 : ui.q ? .1 : .22})`);
      pen.area(g, ui.q ? [[xs, cy - st], [mix(xs, xp, .3), cy - st * (i ? 1 : 1.5)], [mix(xs, xp, .3), cy + st * (i ? 1 : 1.5)], [xs, cy + st]] : [[xs, cy - st], [xp, cy - max(en, 1)], [xp, cy + max(en, 1)], [xs, cy + st]], f);
      (i ? pointer : torch)(g, xs, cy, z);
      if (ui.q) pen.text(g, '?', xp + pw * .4, cy, small ? 32 : 58, {halo: 0, c: '#fff', w: 600});
      g.restore();
      pen.text(g, i ? (small ? '레이저 1 mW' : '레이저 포인터 (빛 1 mW)') : small ? '손전등 1000 mW' : '손전등 (빛 1000 mW)', a.x0 + (small ? 8 : 18), y + (small ? 14 : 26), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c});
      if (!ui.q) pen.chip(g, ui.hide && i && !m.done ? '지름 ?' : small ? size(W) : `지름 ${size(W)}`, mix(xs, xp, .62), y + rh - (small ? 13 : 26), small ? 13 : 16, {c, W: w});
      if (!hot) { pen.box(g, a.x0, y, a.W, rh, small ? 8 : 12, 'rgba(255,250,248,.55)'); }
    });
    pen.chip(g, small ? `${num(d)} m 앞` : `${num(d)} m 앞의 벽`, a.x1 - pw / 2, a.y0 + (small ? 13 : 24), small ? 13 : 16, {W: w});
  };
  /* 1 cm² 에 닿는 빛 */
  const patch = (g, w, h, m) => {
    const {small, s, fs} = m, a = area(m), d = M.dist(s.d), gap = small ? 6 : 14, W = (a.W - gap) / 2;
    [0, 1].forEach(i => {
      const x = a.x0 + i * (W + gap), c = i ? RED : FLASH, I = M.onto(i, d), wd = M.wide(i, d), R = min(W * .24, a.H * .24), cx = x + W * .27, cy = a.y0 + a.H * .5, S = min(W * .36, a.H * .46), sx = x + W * .57, sy = cy - S / 2, col = i ? '255,86,70' : '255,222,120', q = max(small ? 2 : 3, 2 * R / wd);
      card(g, x, a.y0, W, a.H, small ? 8 : 12);
      pen.text(g, i ? '레이저 1 mW' : '손전등 1000 mW', x + W / 2, a.y0 + (small ? 16 : 32), small ? 13.5 : 18, {halo: 0, w: 600, c});
      pen.dot(g, cx, cy, R, '#28303c'); pen.dot(g, cx, cy, R * .96, `rgba(${col},${.12 + .8 * lit(I)})`);
      pen.line(g, [[cx + q / 2, cy - q / 2], [sx, sy]], '#9aa6b2', 1.4, [4, 4]); pen.line(g, [[cx + q / 2, cy + q / 2], [sx, sy + S]], '#9aa6b2', 1.4, [4, 4]);
      pen.box(g, cx - q / 2, cy - q / 2, q, q, 1, '#fff'); g.strokeStyle = C.ink; g.lineWidth = 1; g.setLineDash([]); g.strokeRect(cx - q / 2, cy - q / 2, q, q);
      pen.box(g, sx, sy, S, S, small ? 3 : 5, '#28303c'); g.save(); g.beginPath(); g.rect(sx, sy, S, S); g.clip(); const n = clamp(round(I / .414), 0, 160); for (let j = 0; j < n; j++) { const u = (.5 + j * .7548777) % 1, v = (.5 + j * .5698403) % 1; pen.dot(g, sx + S * (.06 + .88 * u), sy + S * (.06 + .88 * v), small ? 2.4 : 4.6, `rgb(${col})`); } g.restore();
      pen.text(g, small ? size(wd) : `지름 ${size(wd)}`, cx, cy + R + (small ? 15 : 28), small ? 13 : 16, {halo: 0, c: WIDE, w: 600}); pen.text(g, '1 cm²', sx + S / 2, sy - (small ? 11 : 20), small ? 13 : 16, {halo: 0, c: C.soft});
      pen.text(g, `${micro(I)} μW`, sx + S / 2, sy + S + (small ? 16 : 30), small ? 14 : 20, {halo: 0, w: 600, c});
    });
  };
  /* 색과 박자 */
  const beat = (g, w, h, m) => {
    const {small, fs} = m, a = area(m), gap = small ? 5 : 12, rh = (a.H - gap) / 2, t = still ? 0 : m.t * 2.4, WV = [[1.95, 0, 1], [2.75, 2.1, .9], [2.35, 4.2, 1.05], [2.12, 1.2, .95], [2.95, 5.3, 1]];
    [0, 1].forEach(i => {
      const y = a.y0 + i * (rh + gap), c = i ? RED : FLASH, X0 = a.x0 + (small ? 10 : 24), X1 = a.x0 + a.W * .47, X2 = a.x0 + a.W * .55, X3 = a.x0 + a.W * .8, top = y + (small ? 26 : 52), ih = rh - (small ? 34 : 70), wl = small ? 24 : 54, am = ih * .085;
      card(g, a.x0, y, a.W, rh, small ? 8 : 12);
      pen.text(g, i ? '레이저' : '손전등', X0, y + (small ? 14 : 27), small ? 13.5 : 17, {al: 'left', halo: 0, w: 600, c}); pen.text(g, '더하면', (X2 + X3) / 2, y + (small ? 14 : 27), small ? 13 : 15, {halo: 0, c: C.soft}); pen.text(g, small ? '색' : '담긴 색', a.x0 + a.W * .915, y + (small ? 14 : 27), small ? 13 : 15, {halo: 0, c: C.soft});
      const f = (j, x) => { const [E, ph, v] = i ? [E0, 0, 1] : WV[j]; return sin((x - X0) / wl * TAU * E / E0 - t * v + ph); };
      for (let j = 0; j < 5; j++) { const Y = top + ih * (j + .5) / 5; pen.line(g, Array.from({length: 90}, (_, q) => { const x = mix(X0, X1, q / 89); return [x, Y - f(j, x) * am]; }), L.css(L.rgb(i ? E0 : WV[j][0])), small ? 1.8 : 3); }
      pen.text(g, '=', (X1 + X2) / 2, y + rh / 2 + (small ? 6 : 10), small ? 16 : 24, {halo: 0, w: 600});
      pen.line(g, Array.from({length: 90}, (_, q) => { const u = q / 89, x = mix(X0, X0 + (X3 - X2), u); let v = 0; for (let j = 0; j < 5; j++) v += f(j, x); return [mix(X2, X3, u), y + rh / 2 + (small ? 6 : 10) - v * am]; }), i ? RED : '#8a7a55', small ? 2.6 : 4.5);
      const bx = a.x0 + a.W * .865, bw = a.W * .1; if (i) { pen.box(g, bx, top, bw, ih, 3, '#28303c'); pen.box(g, bx, top + ih * .2, bw, small ? 4 : 7, 1, L.css(L.rgb(E0))); } else { const s = g.createLinearGradient(0, top, 0, top + ih); for (let j = 0; j <= 10; j++) s.addColorStop(j / 10, L.css(L.rgb(mix(1.75, 3.05, j / 10)))); pen.box(g, bx, top, bw, ih, 3, s); }
    });
  };
  /* 눈 속: 전등과 레이저 */
  const eyes = (g, w, h, m) => {
    const {small, fs} = m, a = area(m), gap = small ? 5 : 12, rh = (a.H - gap) / 2, t = still ? 1 : .75 + .25 * sin(m.t * 5);
    [0, 1].forEach(i => {
      const y = a.y0 + i * (rh + gap), cy = y + rh * .53, R = rh * .41, cx = a.x0 + a.W * (small ? .68 : .66), xl = cx - R * .8, xr = cx + R * .97, sx = a.x0 + (small ? 52 : 110), c = i ? RED : FLASH, ap = R * .3;
      card(g, a.x0, y, a.W, rh, small ? 8 : 12);
      g.beginPath(); g.ellipse(cx - R * .86, cy, R * .34, R * .5, 0, PI / 2, PI * 1.5); g.fillStyle = '#dcebf7'; g.fill(); g.strokeStyle = '#8aa4ba'; g.lineWidth = small ? 1.6 : 3; g.setLineDash([]); g.stroke();
      pen.dot(g, cx, cy, R, '#fdf4ef'); g.beginPath(); g.arc(cx, cy, R, -2.55, 2.55); g.strokeStyle = '#d9b9a8'; g.lineWidth = small ? 3 : 6; g.stroke(); g.beginPath(); g.arc(cx, cy, R * .97, -.95, .95); g.strokeStyle = '#c4705c'; g.lineWidth = small ? 4 : 8; g.stroke();
      for (const q of [-1, 1]) pen.line(g, [[cx - R * .82, cy + q * R * .56], [cx - R * .82, cy + q * ap * 1.12]], '#5b7a4c', small ? 4 : 8);
      const ray = (y0, y1, col, wd) => { for (const q of [-1, 0, 1]) pen.line(g, [[sx, y0 + (i ? q * ap * .35 : 0)], [xl, cy + q * ap * (i ? .35 : 1)], [xr, y1]], col, wd); };
      if (i) { pen.area(g, [[sx, cy - ap * .4], [xl, cy - ap * .4], [xr, cy], [xl, cy + ap * .4], [sx, cy + ap * .4]], 'rgba(255,70,56,.45)'); ray(cy, cy, 'rgba(226,48,38,.95)', small ? 1.4 : 2.4); }
      else for (const [q, col] of [[-1, 'rgba(222,160,30,.75)'], [0, 'rgba(232,180,60,.75)'], [1, 'rgba(214,140,20,.75)']]) ray(cy + q * R * .42, cy - q * R * .3, col, small ? 1 : 1.8);
      g.beginPath(); g.ellipse(xl, cy, R * .13, ap * 1.25, 0, 0, 7); g.fillStyle = 'rgba(150,196,230,.6)'; g.fill(); g.strokeStyle = '#5f93ba'; g.lineWidth = small ? 1.4 : 2.4; g.stroke();
      if (i) { const s = g.createRadialGradient(xr, cy, 1, xr, cy, R * .42 * t); s.addColorStop(0, 'rgba(255,245,200,1)'); s.addColorStop(.25, 'rgba(255,110,60,.95)'); s.addColorStop(1, 'rgba(255,60,40,0)'); g.fillStyle = s; g.beginPath(); g.arc(xr, cy, R * .42 * t, 0, 7); g.fill(); pointer(g, sx, cy, small ? .56 : 1.2); }
      else { pen.line(g, [[xr - 1, cy - R * .3], [xr + 1, cy], [xr - 1, cy + R * .3]], '#f2c04a', small ? 5 : 9); const z = small ? .7 : 1.5; pen.dot(g, sx - 12 * z, cy, 24 * z, 'rgba(255,222,120,.5)'); pen.dot(g, sx - 12 * z, cy, 17 * z, '#fff0b0'); pen.box(g, sx - 34 * z, cy - 8 * z, 10 * z, 16 * z, 3, '#8b98a6'); }
      pen.text(g, i ? '레이저' : '전등', a.x0 + (small ? 8 : 18), y + (small ? 14 : 27), small ? 13.5 : 17, {al: 'left', halo: 0, w: 600, c});
      pen.text(g, i ? (small ? '한 점에' : '한 점에 모여요') : small ? '넓게' : '넓게 퍼져요', a.x1 - (small ? 8 : 20), cy, small ? 13.5 : 17, {al: 'right', halo: 0, w: 600, c: i ? C.red : C.green});
      if (i) { const z = small ? 9 : 18, X = a.x1 - (small ? 26 : 74), Y = cy - (small ? 26 : 50); pen.area(g, [[X, Y - z], [X + z * 1.1, Y + z * .85], [X - z * 1.1, Y + z * .85]], '#f5b82e'); pen.line(g, [[X, Y - z * .35], [X, Y + z * .28]], C.ink, small ? 2 : 3.6); pen.dot(g, X, Y + z * .56, small ? 1.2 : 2.2, C.ink); }
    });
  };
  /* 빛의 깜빡임으로 보내는 글자 */
  const bits = m => m.mem.bits || [0, 1, 0, 0, 1, 0, 0, 0];
  const fgeo = m => { const a = area(m), {small} = m, bw = a.W * (small ? .94 : .9) / 8; return {...a, bw, bx: a.x0 + a.W * (small ? .03 : .05), by: a.y0 + (small ? 26 : 56), bh: small ? 36 : 72}; };
  const fiber = (g, w, h, m) => {
    const {small, fs} = m, G = fgeo(m), {bw, bx, by, bh} = G, B = bits(m), t = still ? .3 : m.t, col = '#e2453a';
    card(g, G.x0, G.y0, G.W, G.H, small ? 10 : 16);
    pen.text(g, small ? '칸을 눌러 바꿔요' : '칸을 눌러 0과 1을 바꿔 보세요', bx, G.y0 + (small ? 14 : 30), small ? 13 : 16, {al: 'left', halo: 0, c: C.soft});
    const y1 = by + bh + (small ? 14 : 30), y2 = y1 + (small ? 26 : 54), P = [[bx, y2]];
    B.forEach((b, i) => { const x = bx + i * bw, on = m.hot === 'b' + i || m.hold === 'b' + i; pen.box(g, x + 2, by, bw - 4, bh, small ? 6 : 10, b ? '#ffe3de' : '#eef1f5'); g.beginPath(); g.roundRect(x + 2, by, bw - 4, bh, small ? 6 : 10); g.strokeStyle = on ? C.ink : b ? '#e08a80' : '#c4cdd6'; g.lineWidth = small ? 1.5 : 2.4; g.setLineDash([]); g.stroke(); pen.text(g, `${b}`, x + bw / 2, by + bh / 2, small ? 19 : 32, {halo: 0, w: 600, c: b ? RED : C.soft}); P.push([x, b ? y1 : y2], [x + bw, b ? y1 : y2]); if (b) { g.fillStyle = 'rgba(235,70,56,.16)'; g.fillRect(x, y1, bw, y2 - y1); } });
    P.push([bx + bw * 8, y2]); pen.line(g, P, RED, small ? 2 : 3.5);
    /* 레이저 → 광섬유 → 받는 쪽 */
    const fy = (y2 + G.y1) / 2 + (small ? 0 : 2), xa = G.x0 + (small ? 52 : 116), xb = G.x1 - (small ? 74 : 168), n = small ? 1 : 2, wave = u => [mix(xa, xb, u), fy + sin(u * TAU * n) * (small ? 9 : 26)], F = Array.from({length: 81}, (_, i) => wave(i / 80));
    pen.line(g, F, '#a9c4da', small ? 8 : 16); pen.line(g, F, '#e6f1fa', small ? 5 : 10);
    const lap = 1.7, u0 = still ? 1.02 : (t * .4 + .75) % lap; B.forEach((b, i) => { if (!b) return; const u = u0 - i * .085; if (u <= 0 || u >= 1) return; pen.line(g, [0, .25, .5, .75, 1].map(q => wave(clamp(u - .068 * (1 - q), 0, 1))), col, small ? 4 : 8); });
    pointer(g, xa, fy, small ? .6 : 1.35);
    const N = M.code(B), ch = M.letter(N), rw = small ? 66 : 144, rx = G.x1 - rw - (small ? 5 : 12), rh2 = small ? 52 : 104; pen.box(g, rx, fy - rh2 / 2, rw, rh2, small ? 6 : 12, '#28303c'); pen.text(g, ch || '?', rx + rw / 2, fy - (small ? 8 : 14), small ? 24 : 46, {halo: 0, w: 600, c: ch ? '#ffd9a0' : '#8794a3'}); pen.text(g, `${N}번`, rx + rw / 2, fy + (small ? 15 : 32), small ? 13 : 17, {halo: 0, c: '#c8d2dd'});
  };
  /* 달까지 거리 재기 */
  const moon = (g, w, h, m) => {
    const {small, ui, fs} = m, a = area(m), cy = a.y0 + a.H * .5, u = still ? .75 : (m.t / 5.2) % 1, go = min(1, u * 1.18);
    pen.box(g, a.x0, a.y0, a.W, a.H, small ? 10 : 16, '#1b2436'); g.save(); g.beginPath(); g.roundRect(a.x0, a.y0, a.W, a.H, small ? 10 : 16); g.clip();
    for (let i = 0; i < 46; i++) pen.dot(g, a.x0 + a.W * ((i * .7548777) % 1), a.y0 + a.H * ((.2 + i * .5698403) % 1), i % 5 ? .9 : 1.7, 'rgba(255,255,255,.6)');
    const R = a.H * .52, ex = a.x0 - R * .42, r = a.H * (small ? .15 : .16), mx = a.x1 - r - (small ? 16 : 40), xs = ex + R + (small ? 8 : 18), xe = mx - r;
    pen.dot(g, ex, cy, R, '#3a78b8'); g.save(); g.beginPath(); g.arc(ex, cy, R, 0, 7); g.clip(); pen.dot(g, ex + R * .62, cy - R * .5, R * .34, '#6fae6d'); pen.dot(g, ex + R * .7, cy + R * .42, R * .3, '#6fae6d'); g.restore();
    pen.box(g, ex + R - (small ? 4 : 8), cy - (small ? 8 : 16), small ? 12 : 26, small ? 16 : 32, 4, '#dfe6ee'); pen.dot(g, mx, cy, r, '#cfd3d6'); for (const [p, q, z] of [[-.3, -.35, .2], [.3, .1, .26], [-.2, .42, .15], [.35, -.5, .12]]) pen.dot(g, mx + p * r, cy + q * r, z * r, '#b3b8bd'); pen.box(g, xe - (small ? 2 : 4), cy - (small ? 5 : 10), small ? 5 : 9, small ? 10 : 20, 1, '#ffe9a6');
    pen.line(g, [[xs, cy], [xe, cy]], 'rgba(120,230,130,.35)', small ? 1.6 : 3, [6, 6]);
    const x = go < .5 ? mix(xs, xe, go * 2) : mix(xe, xs, go * 2 - 1), d = go < .5 ? -1 : 1; if (go < 1) pen.line(g, [[clamp(x + d * (small ? 22 : 44), xs, xe), cy], [x, cy]], '#7dff8a', small ? 4 : 7);
    pen.text(g, `${num(2.56 * go, 2)}초`, (xs + xe) / 2, cy - (small ? 26 : 52), small ? 22 : 40, {halo: 0, w: 600, c: '#d9ffe0'}); pen.text(g, go < .5 ? '달로 가는 중' : go < 1 ? '돌아오는 중' : '도착했어요', (xs + xe) / 2, cy + (small ? 22 : 42), small ? 13.5 : 17, {halo: 0, c: '#b9c8d8'});
    if (ui.done) pen.text(g, small ? '30만 km × 2.56 ÷ 2 = 38.4만 km' : '1초에 30만 km × 2.56초 ÷ 2 = 38.4만 km', (a.x0 + a.x1) / 2 + (small ? 20 : 30), a.y1 - (small ? 18 : 38), small ? 13.5 : 19, {halo: 0, w: 600, c: '#ffe9a6'});
    g.restore();
  };
  /* 유리창에 되돌아온 레이저 */
  const bounce = (g, w, h, m) => {
    const {small, ui, fs} = m, a = area(m), z = small ? .7 : 1.5, gx = a.x0 + a.W * .78, p0 = [a.x0 + a.W * .2, a.y0 + a.H * .84], hit = [gx, a.y0 + a.H * .5], eye = [a.x0 + a.W * .27, a.y0 + a.H * .201];
    card(g, a.x0, a.y0, a.W, a.H, small ? 10 : 16);
    pen.box(g, gx, a.y0 + a.H * .1, small ? 10 : 20, a.H * .8, 3, 'rgba(160,205,232,.75)'); pen.line(g, [[gx, a.y0 + a.H * .1], [gx, a.y0 + a.H * .9]], '#6f9fbe', small ? 2 : 3.5); pen.text(g, '유리창', gx + (small ? 5 : 10), a.y1 - (small ? 11 : 22), small ? 13 : 16, {halo: 0, c: C.soft});
    pen.line(g, [p0, hit], '#e2453a', small ? 2.4 : 4.5);
    if (ui.done) { pen.line(g, [hit, eye], '#e2453a', small ? 2.4 : 4.5); const s = g.createRadialGradient(...eye, 1, ...eye, 20 * z); s.addColorStop(0, 'rgba(255,90,60,.95)'); s.addColorStop(1, 'rgba(255,90,60,0)'); g.fillStyle = s; g.beginPath(); g.arc(...eye, 20 * z, 0, 7); g.fill(); } else pen.text(g, '?', mix(hit[0], eye[0], .5), mix(hit[1], eye[1], .5), small ? 30 : 54, {halo: 0, w: 600});
    /* 옆모습: 오른쪽을 보는 사람 */
    const [X, Y] = [eye[0] - 20 * z, eye[1] + 4 * z]; pen.dot(g, X, Y, 24 * z, '#f3cba6'); pen.area(g, [[X + 21 * z, Y + 1 * z], [X + 31 * z, Y + 9 * z], [X + 19 * z, Y + 11 * z]], '#f3cba6'); g.beginPath(); g.arc(X - 3 * z, Y - 4 * z, 25 * z, PI * .82, PI * 1.82); g.fillStyle = '#4b3a30'; g.fill(); pen.dot(g, X + 14 * z, Y - 4 * z, 3 * z, '#26303a'); pen.box(g, X - 24 * z, Y + 25 * z, 44 * z, 30 * z, 12 * z, '#6f9fd0');
    g.save(); g.translate(...p0); g.rotate(Math.atan2(hit[1] - p0[1], hit[0] - p0[0])); pointer(g, 0, 0, z); g.restore();
  };

  const ray = {
    k: '곧은 빛', nick: '퍼지지 않는 빛', s: {d: 6, src: 1}, b: {d: 6, src: 0}, act: 'd', cols: '1.1fr 1.1fr 1.3fr',
    n: {
      d: {i: 1, at: [0, 0], n: '벽까지 거리', u: 'm', min: 0, max: 9, step: 1, c: DIST, fmt: x => num(M.dist(x)), tag: () => ''},
      src: {i: 1, at: [0, 1], n: '빛', opts: ['손전등', '레이저'], c: RED},
      W: {at: [1, .5], n: '빛이 퍼진 지름', c: WIDE, tag: () => '', f: s => M.wide(s.src, M.dist(s.d)), fmt: v => size(v).split(' ')[0], un: s => size(M.wide(s.src, M.dist(s.d))).split(' ')[1], e: s => (s.src ? '1 m마다 1 mm씩 넓어져요' : '1 m마다 17 cm쯤 넓어져요')},
      I: {at: [2, .5], n: '1 cm²에 닿는 빛', u: 'μW', c: UP, f: s => M.onto(s.src, M.dist(s.d)), fmt: micro, e: s => (s.src ? '빛 1 mW를 나눠 가져요' : '빛 1000 mW를 나눠 가져요')},
    },
    l: [['d', 'W', '멀수록 넓어요'], ['src', 'W'], ['W', 'I', '넓을수록 약해요']],
    enter(m) { m.mem.bits = [0, 1, 0, 0, 1, 0, 0, 0]; },
    steps: [
      {
        k: '예상', h: '100 m 앞의 벽을<br>더 밝게 비추는 것은?', p: '손전등에서 나오는 빛은 레이저 포인터보다 천 배 많아요. 비춘 자리 가운데는 어느 쪽이 더 밝을까요?',
        s: {d: 6, src: 0}, b: {d: 6, src: 0}, act: 'src', show: [], fix: 1, ui: {q: 1}, ask: ['손전등', '레이저', '둘이 비슷하다'],
        a: {h: '빛은 천 배 적은데<br>레이저가 29배 밝아요', s: {src: 1}, show: ['W', 'I'], ui: {}, p: ['빛의 양은 손전등이 훨씬 많아요. 그런데 17 m가 넘게 퍼져서 한 자리에 닿는 빛은 얼마 안 돼요.', '맞아요. 손전등 빛은 17 m가 넘게 퍼졌는데 레이저는 겨우 10 cm쯤 퍼졌어요.', '크게 차이 나요. 손전등 빛은 17 m가 넘게 퍼졌는데 레이저는 겨우 10 cm쯤 퍼졌어요.']},
        go: '얼마나 퍼질까요?',
      },
      {
        k: '퍼짐', h: '레이저는 1 m에<br>1 mm만 넓어져요', p: '거울 사이에서 곧은 빛만 골라냈기 때문이에요. 거리 막대를 옮겨 두 빛의 지름을 견줘 보세요. 벽의 사람은 키 1.7 m예요.',
        s: {d: 3, src: 1}, b: {d: 3, src: 1}, show: ['W'], lit: ['d', 'W'], fix: ['src'], ui: {},
      },
      {
        k: '모임', h: '좁게 모인 빛은<br>적은 양으로도 세요', p: '넓은 원에 나눠 주면 1 cm²의 몫이 작아져요. 레이저는 좁은 자리에 몰려 있어서 금속을 자르고 라식 수술도 해요. 점 하나는 약 0.4 μW예요.',
        s: {d: 6, src: 1}, b: {d: 6, src: 0}, act: 'src', show: ['W', 'I'], lit: ['W', 'I'], fix: 1, ui: {patch: 1},
      },
      {
        k: '박자', h: '레이저는 색이 하나이고<br>물결의 박자가 맞아요', p: '손전등 빛은 여러 색이 제각각 나와서 더하면 뒤죽박죽이에요. 레이저 빛은 똑같이 베낀 빛이라 마루끼리 겹쳐 커져요.',
        s: {d: 6, src: 1}, show: ['W', 'I'], lit: [], fix: 1, ui: {beat: 1},
      },
      {
        k: '안전', h: '레이저는 눈 속에서<br>한 점에 모여요', p: '수정체가 나란한 빛을 망막의 아주 작은 점에 모아요. 센 레이저는 눈을 감기도 전에 망막을 태워요. <b>사람의 눈에는 절대 비추지 않아요.</b>',
        s: {d: 6, src: 1}, show: ['W', 'I'], lit: [], fix: 1, ui: {eyes: 1},
      },
      {
        k: '신호', h: '깜빡임으로<br>글자를 보내요', p: '빛이 켜지면 1, 꺼지면 0이에요. 여덟 번 깜빡이면 글자 하나가 돼요. 인터넷의 광섬유 속에서는 레이저가 1초에 수십억 번 깜빡여요.',
        s: {d: 6, src: 1}, show: ['W', 'I'], lit: [], fix: 1, ui: {fiber: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(M.dist(s.d))} m 앞에서<br>${s.src ? '레이저' : '손전등'}의 지름은 ${size(M.wide(s.src, M.dist(s.d)))}예요`, p: '거리와 빛을 바꿔 보세요. 가까이서는 손전등이 더 밝아요. 레이저 포인터와 작은 손전등의 보통 값으로 정한 모형이에요.',
        s: {d: 0, src: 0}, b: {d: 0, src: 0}, ui: {pick: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '레이저의 지름이 10 cm쯤<br>되는 거리를 찾아보세요', p: '처음 지름은 3 mm이고 1 m마다 1 mm씩 넓어져요.',
            s: {d: 2, src: 1}, b: {d: 2, src: 1}, show: [], fix: ['src'], ui: {solo: 1, hide: 1}, after: {hide: 0}, btn: '확인', ok: m => abs(M.wide(1, M.dist(m.s.d)) - 10) < 2,
            yes: '맞았어요. 100 m쯤이에요', yp: '100 m 동안 100 mm, 곧 10 cm가 넓어져요. 처음 3 mm는 거의 티가 나지 않아요.',
            no: ({s}) => (M.wide(1, M.dist(s.d)) < 10 ? '아직 더 좁아요. 1 m에 1 mm이면 10 cm가 되려면 몇 m일까요?' : '너무 넓어졌어요. 조금 가까이 해 보세요.'),
          },
          {
            h: '달에 쏜 레이저가 2.56초 뒤<br>돌아왔어요. 달까지는?', p: '달에 놓고 온 거울이 빛을 되돌려 보내요. 빛은 1초에 약 30만 km를 가요.',
            s: {d: 6, src: 1}, show: [], keep: 1, lit: [], fix: 1, ui: {moon: 1}, after: {moon: 1, done: 1}, ask: ['약 19만 km', '약 38만 km', '약 77만 km'], ok: 1,
            yes: '맞았어요. 약 38만 km예요', yp: '2.56초는 갔다 온 시간이에요. 달까지 가면 레이저도 몇 km로 퍼져서, 아주 센 레이저와 큰 망원경을 써요.',
            why: ['절반으로 두 번 나눈 것 같아요. 가는 데 걸린 시간은 1.28초예요.', '', '갔다 온 거리예요. 달까지는 그 절반이에요.'],
          },
          {
            h: '유리창에 반사된 레이저가<br>눈에 들어오면?', p: '교실에서 레이저 포인터로 장난을 치다가 생긴 일이에요.',
            s: {d: 6, src: 1}, show: [], keep: 1, lit: [], fix: 1, ui: {bounce: 1}, after: {bounce: 1, done: 1}, ask: ['반사됐으니 안전하다', '여전히 위험하다', '색이 바뀌어 안전하다'], ok: 1,
            yes: '맞았어요. 여전히 위험해요', yp: '매끈한 면에서는 빛이 흩어지지 않고 한 줄기로 되돌아와요. 포인터는 사람이 없는 쪽에만 비추고 거울이나 유리를 피해요.',
            why: ['거울처럼 매끈한 면에서는 줄기가 퍼지지 않아요.', '', '반사해도 빛의 색은 그대로예요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.fiber) return []; const G = fgeo(m); return bits(m).map((_, i) => ({id: 'b' + i, x: G.bx + (i + .5) * G.bw, y: G.by + G.bh / 2, w: G.bw / 2, h: G.bh / 2 + 4})); },
    grab(m, id) { const i = +id[1]; m.mem.bits = bits(m).map((b, j) => (j === i ? 1 - b : b)); m.dirty = true; },
    draw(g, w, h, m) {
      const {ui} = m;
      room(g, w, h, m, '#e9eef7', '#fbfcfe');
      if (ui.patch) patch(g, w, h, m); else if (ui.beat) beat(g, w, h, m); else if (ui.eyes) eyes(g, w, h, m); else if (ui.fiber) fiber(g, w, h, m); else if (ui.moon) moon(g, w, h, m); else if (ui.bounce) bounce(g, w, h, m); else far(g, w, h, m);
    },
  };
  Flow.add('E25-01', {parts: [amp, ray]});
})();
