/* III2-09 전자 현미경: 파장이 짧아질수록 가까운 두 원자가 갈라져 보이고(파장), 같은 세균을 TEM 과 SEM 으로 본다(두 현미경).
   계산은 III2-09-model.js. 렌즈가 완벽해서 번짐이 파장으로만 정해진다고 보았다. 길이는 nm */
(() => {
  'use strict';
  const {C, pen, num, times, tint, clamp, mix, still} = Flow, M = window.III2_09;
  const {min, max, abs, round, floor, sqrt, exp, hypot, PI, sin, cos, random} = Math, TAU = PI * 2;
  const VOLT = C.orange, VOLTT = C.orangeT, FAST = C.blue, WAVE = C.green, ELEC = '#2f6fd0', NIGHT = '#15222f', STEEL = '#46596a', PALE = '226,236,242';
  const LIGHT = 550, GAP = .1, nm = V => M.lambdaV(V) * 1e9, lamOf = s => (s.see ? LIGHT : nm(s.V)), say = x => (x < 10 ? num(x, 3) : num(x));
  const ratio = (s, b) => (s.see ? '약 4500배' : s.V === b.V ? '' : times(lamOf(s) / lamOf(b)));
  const room = (g, w, h) => pen.fade(g, 0, 0, w, h, '#fbf0cd', '#fffbee');
  const metal = (g, x, y, w, h, r, across) => {
    const c = across ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h);
    c.addColorStop(0, '#aab8c3');
    c.addColorStop(.5, '#e4ebf0');
    c.addColorStop(1, '#8a99a5');
    pen.box(g, x, y, w, h, r, c);
  };
  /* 전자총: 앞 끝이 (x, y), a 만큼 돌린다 */
  const gun = (g, x, y, s, a = 0) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    metal(g, -58 * s, -20 * s, 42 * s, 40 * s, 7 * s);
    metal(g, -18 * s, -12 * s, 18 * s, 24 * s, 3 * s);
    pen.box(g, -58 * s, -20 * s, 9 * s, 40 * s, 4 * s, '#c2542b');
    pen.box(g, -5 * s, -14 * s, 5 * s, 28 * s, 2 * s, '#5d6b77');
    g.restore();
  };
  /* 전구: 필라멘트가 (x, y) */
  const bulb = (g, x, y, s, a = 0) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    const c = g.createRadialGradient(0, 0, 2 * s, 0, 0, 40 * s);
    c.addColorStop(0, 'rgba(255,214,92,.75)');
    c.addColorStop(1, 'rgba(255,214,92,0)');
    pen.dot(g, 0, 0, 40 * s, c);
    metal(g, -46 * s, -10 * s, 24 * s, 20 * s, 4 * s);
    for (let i = 0; i < 3; i++) pen.line(g, [[(-42 + i * 7) * s, -10 * s], [(-42 + i * 7) * s, 10 * s]], '#7d8c98', 1.6 * s);
    pen.dot(g, 0, 0, 23 * s, '#fff3c4');
    pen.line(g, [[-22 * s, -4 * s], [-4 * s, -7 * s], [0, 0], [-4 * s, 7 * s], [-22 * s, 4 * s]], '#d98a00', 2.4 * s);
    g.restore();
  };
  /* 자기렌즈: 전선을 감은 코일을 자른 모습. 빔이 (x, y) 를 세로로 지난다. a = PI / 2 면 가로로 */
  const coil = (g, x, y, gap, s, a = 0) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    for (const z of [-1, 1]) {
      const u = z > 0 ? gap : -gap - 30 * s;
      pen.box(g, u, -19 * s, 30 * s, 38 * s, 5 * s, '#6b7a87');
      for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { pen.dot(g, u + (9 + i * 12) * s, (j - 1) * 11 * s, 4.8 * s, '#d98a3a'); pen.dot(g, u + (8 + i * 12) * s, ((j - 1) * 11 - 1) * s, 1.8 * s, '#f5c98c'); }
    }
    g.restore();
  };
  /* 번진 점 하나 */
  const blob = (g, x, y, sig, rgb, amp) => {
    const R = sig * 3, c = g.createRadialGradient(x, y, 0, x, y, R);
    for (let i = 0; i <= 9; i++) c.addColorStop(i / 9, `rgba(${rgb},${(amp * exp(-((i / 3) ** 2) / 2)).toFixed(4)})`);
    g.fillStyle = c;
    g.fillRect(x - R, y - R, R * 2, R * 2);
  };
  const round4 = (g, x, y, w, h, r, f) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); f(); g.restore(); };
  const frame = (g, x, y, w, h, r, c = NIGHT) => { g.save(); g.shadowColor = 'rgba(60,45,10,.35)'; g.shadowBlur = 10; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };

  /* ── 1. 파장: 0.1 nm 떨어진 두 원자 ── */
  /* 두 개씩 짝지은 원자. 보이는 폭 wide nm 를 (w × h) 에 그린다 */
  const atoms = (g, x, y, w, h, lam, span = .92, rgb = PALE) => {
    round4(g, x, y, w, h, 8, () => {
      pen.box(g, x, y, w, h, 8, NIGHT);
      if (lam > 5) { pen.box(g, x, y, w, h, 0, `rgba(${rgb},.27)`); return; }
      const k = w / span, sig = M.K * lam * k, amp = min(.94, .7 * (nm(100) / lam) ** 2), cx = x + w / 2, cy = y + h / 2, ny = Math.ceil(h / k / .54) + 1, nx = Math.ceil(span / .6) + 1;
      g.globalCompositeOperation = 'lighter';
      for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) for (const z of [-1, 1]) {
        const u = cx + ((i + (j % 2 ? .5 : 0)) * .3 + z * GAP / 2) * k, v = cy + j * .26 * k;
        if (u > x - sig * 3 && u < x + w + sig * 3 && v > y - sig * 3 && v < y + h + sig * 3) blob(g, u, v, sig, rgb, amp);
      }
    });
  };
  /* 짝지은 두 원자를 가로지른 밝기 */
  const profile = (g, x, y, w, h, lam, small, o = {}) => {
    const xm = x + w / 2, yb = y + h - (small ? 40 : 74), H = yb - y - (small ? 34 : 66), k = w / .44, X = u => xm + u * k, top = 1.14, Y = v => yb - H * v / top, S = GAP / 2, n = 90, P = f => Array.from({length: n + 1}, (_, i) => { const u = mix(-.2, .2, i / n); return [X(u), Y(f(u))]; });
    pen.box(g, x, y, w, h, 12, 'rgba(255,255,255,.92)');
    const sum = P(u => min(top, M.twoPoint(u, GAP, lam) * .98));
    pen.area(g, [[X(-.2), yb], ...sum, [X(.2), yb]], 'rgba(201,154,0,.16)');
    for (const [z, c] of [[-1, C.blue], [1, C.plum]]) pen.line(g, P(u => M.psf(u + z * -S, lam) * .98), c, small ? 1.6 : 2.4, [6, 5]);
    pen.line(g, sum, '#b98a00', small ? 3 : 5);
    pen.line(g, [[X(-.205), yb], [X(.205), yb]], '#8b97a2', 2);
    if (o.width && lam < .3) {
      /* 번진 폭은 파장쯤 */
      const v = .98 * exp(-((.5 / M.K) ** 2) / 2);
      pen.span(g, X(-S - lam / 2), Y(v), X(-S + lam / 2), Y(v), WAVE, small ? 2.2 : 3.2, 4);
    }
    for (const [z, c] of [[-1, C.blue], [1, C.plum]]) { pen.line(g, [[X(z * S), yb], [X(z * S), Y(.98)]], 'rgba(70,89,106,.22)', 1.2, [3, 4]); pen.ball(g, X(z * S), yb + (small ? 9 : 16), small ? 5 : 8, c); }
    pen.text(g, small ? '원자 사이 0.1 nm' : '두 원자 사이 0.1 nm', xm, yb + (small ? 27 : 46), small ? 12.5 : 15, {halo: 0, c: STEEL});
    const ok = lam < 5 && M.resolved(GAP, lam);
    if (o.width) pen.chip(g, `번진 폭 ${say(lam)} nm`, xm, y + (small ? 14 : 28), small ? 12.5 : 15, {c: WAVE});
    else pen.chip(g, ok ? '따로 보여요' : '한 덩어리로 보여요', xm, y + (small ? 14 : 28), small ? 12.5 : 16, {c: ok ? WAVE : '#8a5a00'});
  };
  /* 파장 자: 한 칸이 10배 */
  const ruler = (g, x, y, w, h, lam, small) => {
    const pad = small ? 14 : 30, y0 = y + pad, y1 = y + h - pad, Y = v => mix(y1, y0, (Math.log10(v) + 2) / 5), rx = x + (small ? 50 : 92), bw = small ? 9 : 16, lab = small ? 12 : 14.5;
    pen.box(g, x, y, w, h, 12, 'rgba(255,255,255,.92)');
    pen.box(g, rx, y0, bw, y1 - y0, bw / 2, '#dfe6eb');
    for (const v of [.01, .1, 1, 10, 100, 1000]) { pen.line(g, [[rx - (small ? 4 : 8), Y(v)], [rx, Y(v)]], '#8b97a2', 1.6); pen.text(g, `${v}`, rx - (small ? 7 : 13), Y(v), lab, {al: 'right', halo: 0, c: C.soft}); }
    pen.text(g, 'nm', rx + bw + (small ? 6 : 12), y0 - (small ? 3 : 6), lab, {al: 'left', halo: 0, c: C.soft});
    const c = g.createLinearGradient(0, Y(700), 0, Y(400));
    ['#d8402f', '#eba32c', '#5fae45', '#3f74d6', '#7a45b8'].forEach((q, i) => c.addColorStop(i / 4, q));
    pen.box(g, rx - 2, Y(700), bw + 4, Y(400) - Y(700), 2, c);
    const at = rx + bw + (small ? 7 : 16), e = nm(100);
    pen.text(g, '빛', at, Y(530), small ? 13 : 17, {al: 'left', halo: 0, w: 600});
    if (!small) pen.text(g, '400에서 700 nm', at, Y(530) + 22, lab, {al: 'left', halo: 0, c: C.soft});
    pen.dot(g, rx + bw / 2, Y(e), small ? 6 : 9, ELEC);
    pen.text(g, '전자', at + (small ? 0 : 2), Y(e) - (small ? 9 : 14), small ? 13 : 17, {al: 'left', halo: 0, c: C.blue, w: 600});
    if (!small) pen.text(g, '0.122 nm (100 V)', at + 2, Y(e) + 9, lab, {al: 'left', halo: 0, c: C.soft});
    /* 둘 사이 */
    const ax = at + (small ? 14 : 24), a = Y(e) - (small ? 22 : 34), b = Y(530) + (small ? 12 : 40);
    pen.span(g, ax, a, ax, b, VOLT, small ? 2 : 3, 4);
    pen.text(g, small ? '4500배' : '약 4500배', ax + (small ? 7 : 12), (a + b) / 2, small ? 13 : 18, {al: 'left', halo: 0, c: VOLTT, w: 600});
  };
  /* 현미경 기둥: 위에서 쏘고 아래 스크린에 비춘다 */
  const post = (g, x, y0, y1, W, s, t, small) => {
    const H = y1 - y0, k = min(W / 120, H / 400) * (small ? 1.5 : 1), Y = f => y0 + H * f, a = W * .2, tone = s.see ? 'rgba(240,190,40,.34)' : 'rgba(47,111,208,.17)', edge = [[0, .15], [.62, .33], [.42, .52], [.62, .68], [0, .8], [1.15, .955]];
    const wide = f => { for (let i = 1; i < edge.length; i++) if (f <= edge[i][1]) return mix(edge[i - 1][0], edge[i][0], (f - edge[i - 1][1]) / (edge[i][1] - edge[i - 1][1])); return 1.15; };
    pen.area(g, [...edge.map(([w, f]) => [x - w * a, Y(f)]), ...edge.slice().reverse().map(([w, f]) => [x + w * a, Y(f)])], tone);
    if (s.see) { for (const u of [-1, -.45, .45, 1]) pen.line(g, edge.map(([w, f]) => [x + u * w * a, Y(f)]), 'rgba(214,150,0,.55)', small ? 1.2 : 1.8); }
    else for (let i = 0; i < 9; i++) { const z = (t * .3 * sqrt(s.V / 100) + i / 9) % 1, f = mix(.15, .955, z), u = ((i * 5) % 9 / 4 - 1) * .8; pen.ball(g, x + u * wide(f) * a, Y(f), small ? 2.4 : 4, ELEC); }
    if (s.see) bulb(g, x, Y(.1), k * .82, PI / 2);
    else gun(g, x, Y(.15), k, PI / 2);
    for (const f of [.33, .68]) {
      if (s.see) { g.save(); g.translate(x, Y(f)); g.scale(1, .24); pen.dot(g, 0, 0, a * 1.25, 'rgba(150,196,226,.75)'); g.restore(); } else coil(g, x, Y(f), a * .82, k * .82);
    }
    metal(g, x - a * 1.4, Y(.52) - 2.5 * k, a * 2.8, 5 * k, 2);
    pen.box(g, x - a * .5, Y(.52) - 5 * k, a, 5 * k, 2, '#a03a94');
    pen.box(g, x - W * .42, Y(.955), W * .84, max(5, 9 * k), 3, NIGHT);
    pen.box(g, x - a * 1.15, Y(.955), a * 2.3, max(2.5, 4 * k), 2, s.see ? '#ffd65c' : `rgb(${PALE})`);
    if (!small) {
      pen.text(g, '시료', x + a * 1.6, Y(.52), 14, {al: 'left', c: C.soft});
      pen.text(g, s.see ? '유리 렌즈' : '자기렌즈', x, Y(.33) - 32 * k, 14, {c: C.soft});
    }
  };
  const frameOf = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 4 : 6), B = w - (small ? 8 : 28) - X, cw = small ? 54 : min(140, B * .17), g1 = small ? 6 : 20, y0 = A.y0 + (small ? 2 : 6), y1 = h - (small ? 8 : 22), iw = (B - cw - g1 * 2) * (small ? .52 : .56), ix = X + cw + g1, px = ix + iw + g1;
    return {X, B, cw, y0, y1, H: y1 - y0, ix, iw, px, pw: w - (small ? 8 : 28) - px};
  };
  const wave = {
    k: '파장', nick: '파장과 분해능', s: {V: 100, see: 0}, b: {V: 100, see: 0}, act: 'V', cols: '1.05fr 1fr 1fr 1.15fr',
    n: {
      V: {i: 1, at: [0, 0], n: '가속 전압', u: 'V', min: 25, max: 1000, step: 25, x0: 25, c: VOLT, t: VOLTT},
      see: {i: 1, at: [0, 1], n: '비추는 것', opts: ['전자', '빛'], c: STEEL},
      E: {at: [1, 0], n: '전자의 운동 에너지', u: 'eV', c: FAST, f: s => s.V, e: s => `전자 하나 × ${tint(VOLTT, num(s.V) + ' V')}`},
      L: {at: [2, .5], n: '파장', u: 'nm', c: WAVE, f: lamOf, fmt: say, tag: ratio, e: s => (s.see ? '초록빛의 파장' : `h ÷ √(2m × ${tint(FAST, num(s.V) + ' eV')})`)},
      D: {at: [3, .5], n: '구별되는 가장 가까운 거리', u: 'nm', c: C.plum, f: lamOf, fmt: say, tag: ratio, e: () => '번진 폭이 파장쯤이라서'},
    },
    l: [['V', 'E', '당겨 준 만큼'], ['E', 'L', '클수록 짧아요'], ['see', 'L'], ['L', 'D', '짧을수록 덜 번져요']],
    claim({s}) {
      if (s.see) return '빛으로는 모두 번져서<br>고르게 뿌옇기만 해요';
      const L = nm(s.V);
      return M.resolved(GAP * 1e-9, L * 1e-9) ? `파장이 ${say(L)} nm로 짧아서<br>두 원자가 따로 보여요` : `파장이 ${say(L)} nm라서<br>두 원자가 뭉쳐 보여요`;
    },
    enter(m) { m.mem.t = m.mem.t || 0; },
    steps: [
      {
        k: '예상', h: '전압을 4배로 올리면<br>뭉친 두 원자가 어떻게 보일까요?', p: '전자 현미경으로 0.1 nm 떨어진 원자들을 보고 있어요. 100 V로 가속한 전자로는 두 원자가 한 덩어리로 보여요.',
        s: {V: 100, see: 0}, show: [], lit: ['V'], fix: ['see'], ui: {prof: 1}, ask: ['더 크게 뭉친다', '둘로 갈라진다', '밝아지기만 한다'], ok: 1,
        a: {
          h: '400 V로 올리니<br>두 원자가 갈라져 보여요', s: {V: 400, see: 0}, show: ['D'], ui: {prof: 1},
          p: ['거꾸로예요. 시료는 그대로인데 상의 번짐이 줄어서 둘로 갈라졌어요.', '맞아요. 시료는 그대로인데 상의 번짐이 줄어서 둘로 갈라졌어요.', '밝기만 바뀐 것이 아니에요. 상의 번짐이 줄어서 둘로 갈라졌어요.'],
        },
        go: '왜 번짐이 줄었을까요?',
      },
      {
        k: '번짐', h: '점 하나를 보아도<br>파장만큼 번져 보여요', p: '100 V 전자의 파장은 0.122 nm예요. 번진 폭이 두 원자 사이보다 넓어서 겹쳐 버려요. 가까운 두 점을 나누어 보는 능력을 <b>분해능</b>이라고 해요.',
        s: {V: 100, see: 0}, show: ['L', 'D'], lit: ['L', 'D'], ui: {prof: 1, width: 1},
      },
      {
        k: '전압', h: '전압이 4배면 파장과 번짐이<br>절반으로 줄어요', p: '전압이 4배면 운동 에너지도 4배, 운동량은 2배예요. 파장은 운동량에 반비례하니까 0.061 nm로 줄고, 두 원자 사이보다 짧아져요.',
        s: {V: 400, see: 0}, lit: ['V', 'E', 'L', 'D'], ui: {prof: 1, width: 1},
      },
      {
        k: '빛', h: '빛은 파장이 수천 배 길어서<br>원자를 나누지 못해요', p: '두 점이 수백 nm는 떨어져야 빛으로 나누어 볼 수 있어요. 그래서 광학 현미경은 2000배쯤이 한계이고, 전자 현미경은 수십만 배를 넘어 수백만 배까지 확대해요.',
        s: {V: 100, see: 1}, act: 'see', lit: ['see', 'L', 'D'], fix: ['V'], ui: {ruler: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => wave.claim(m), p: '렌즈는 완벽하다고 보고 그렸어요. 회색은 100 V일 때예요. <b>λ = h ÷ √(2meV)</b>', s: {V: 225, see: 0}, ui: {prof: 1}},
      {
        k: '문제', tasks: [
          {
            h: '구별되는 거리를<br>딱 3분의 1로 줄여 보세요', p: '지금은 100 V예요. 더 가까운 두 점까지 나누어 보려고 해요. 가속 전압을 정하고 확인을 눌러 보세요.',
            s: {V: 100, see: 0}, b: {V: 100, see: 0}, show: [], fix: ['see'], ui: {prof: 1}, btn: '확인', ok: m => m.s.V === 900, after: {width: 1},
            yes: '맞았어요. 900 V예요', yp: '파장이 3분의 1이 되려면 운동량이 3배여야 해요. 운동 에너지는 운동량의 제곱에 비례하니 전압은 9배예요.',
            no: ({s}) => (s.V === 100 ? '아직 100 V 그대로예요. 전압을 바꾸고 확인해 보세요.' : s.V === 300 ? '전압이 3배면 운동량은 1.73배예요. 거리는 0.58배로만 줄었어요.' : `지금은 거리가 ${num(sqrt(100 / s.V), 2)}배예요. 전압이 4배일 때 절반이 됐어요.`),
          },
          {
            h: '전자 현미경이 광학 현미경보다<br>더 작은 것을 보는 까닭은?', p: '왼쪽은 빛으로, 오른쪽은 전자로 같은 원자들을 본 모습이에요.',
            s: {V: 400, see: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {pair: 1}, after: {pair: 2}, ask: ['전자가 더 밝아서', '파장이 더 짧아서', '전자가 더 빨라서', '렌즈가 투명해서'], ok: 1,
            yes: '맞았어요. 파장이 훨씬 짧아요', yp: '상은 파장만큼 번져요. 전자의 파장은 빛의 수천분의 1이라 훨씬 가까운 두 점까지 나누어 보여요.',
            why: ['빛을 더 밝게 비춰도 번진 폭은 줄지 않아요. 번진 폭은 무엇이 정했나요?', '', '전자는 빛보다 느려요. 번진 폭은 무엇이 정했나요?', '자기렌즈는 자기장으로 전자의 길을 휘게 해요. 렌즈가 완벽해도 상은 번져요.'],
          },
          {
            h: '500 nm 떨어진 두 점을<br>빛으로 나누어 보려면?', p: '광학 현미경에 빨간빛(650 nm)과 파란빛(450 nm)을 하나씩 비춰 봐요.',
            s: {V: 400, see: 1}, show: [], keep: 1, lit: [], fix: 1, ui: {two: 1}, after: {two: 2}, ask: ['빨간빛이 낫다', '파란빛이 낫다', '둘 다 똑같다'], ok: 1,
            yes: '맞았어요. 파란빛이에요', yp: '파장이 짧을수록 점 하나가 덜 번져요. 파장이 길수록 분해능이 좋다는 말은 틀렸어요.',
            why: ['빨간빛은 파장이 더 길어요. 점 하나가 더 넓게 번질까요, 좁게 번질까요?', '', '두 빛은 파장이 달라요. 번진 폭도 다를 거예요.'],
          },
        ],
      },
    ],
    tick(m, e) { m.mem.t = (m.mem.t || 0) + e; },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs} = m, q = m.mem, t = q.t || 0, lam = lamOf(s), G = frameOf(m);
      room(g, w, h);
      if (ui.pair) {
        /* 같은 원자를 빛과 전자로 */
        const n = small ? 10 : 24, W = (G.B - n) / 2, H = min(G.H - (small ? 26 : 50), W * .95), y0 = (A.y0 + h) / 2 - H / 2 + (small ? 6 : 8);
        [[LIGHT, '빛으로 본 모습'], [nm(400), '전자로 본 모습']].forEach(([L, name], i) => {
          const x = G.X + i * (W + n);
          frame(g, x, y0, W, H, 8);
          atoms(g, x, y0, W, H, L, small ? .72 : .9);
          pen.chip(g, name, x + W / 2, y0 - (small ? 8 : 6), fs, {c: C.ink, W: w});
          if (ui.pair > 1) pen.chip(g, `파장 ${say(L)} nm`, x + W / 2, y0 + H - (small ? 14 : 26), fs, {c: WAVE, W: w});
        });
        return;
      }
      if (ui.two) {
        const n = small ? 14 : 40, R = min((G.B - n) / 4, G.H / 2 - (small ? 18 : 44)), cy = (A.y0 + h) / 2 + (small ? 6 : 6), cx = G.X + G.B / 2, k = R / 720;
        [[650, '255,92,72', '빨간빛 650 nm', '#b3261e'], [450, '92,140,255', '파란빛 450 nm', C.blue]].forEach(([L, rgb, name, c], i) => {
          const x = cx + (i ? 1 : -1) * (R + n / 2);
          pen.dot(g, x, cy, R + (small ? 4 : 7), '#5d6b77');
          pen.dot(g, x, cy, R, NIGHT);
          if (ui.two > 1) {
            g.save();
            g.beginPath();
            g.arc(x, cy, R, 0, TAU);
            g.clip();
            g.globalCompositeOperation = 'lighter';
            for (const z of [-1, 1]) blob(g, x + z * 250 * k, cy, M.K * L * k, rgb, .82);
            g.restore();
            pen.chip(g, i ? '따로 보여요' : '한 덩어리로 보여요', x, cy + R * .68, fs, {c: i ? WAVE : '#8a5a00', W: w});
          } else {
            for (const z of [-1, 1]) pen.dot(g, x + z * 250 * k, cy, small ? 2.4 : 4, `rgba(${rgb},.9)`);
            pen.span(g, x - 250 * k, cy + (small ? 14 : 26), x + 250 * k, cy + (small ? 14 : 26), '#c5d0d8', small ? 1.6 : 2.2, 4);
            pen.text(g, '500 nm', x, cy + (small ? 28 : 50), small ? 13 : 16, {halo: 0, c: '#e4ebf0'});
          }
          pen.chip(g, name, x, cy - R - (small ? 4 : 14), fs, {c, W: w});
        });
        return;
      }
      const {X, cw, y0, y1, H, ix, iw, px, pw} = G;
      post(g, X + cw / 2, y0, y1, cw, s, t, small);
      frame(g, ix, y0, iw, H, 8);
      atoms(g, ix, y0, iw, H, lam, small ? .62 : .92);
      /* 어디를 가로질러 밝기를 쟀는지 */
      const k = iw / (small ? .62 : .92), cx = ix + iw / 2, cy = y0 + H / 2;
      if (ui.prof) {
        g.save();
        g.setLineDash([5, 5]);
        g.strokeStyle = 'rgba(255,205,90,.95)';
        g.lineWidth = small ? 1.6 : 2.2;
        g.strokeRect(cx - .132 * k, cy - .075 * k, .264 * k, .15 * k);
        g.restore();
        pen.line(g, [[cx + .132 * k, cy], [px, cy]], 'rgba(217,150,0,.75)', small ? 1.6 : 2.2, [5, 5]);
        profile(g, px, y0, pw, H, lam, small, {width: ui.width});
      } else if (ui.ruler) ruler(g, px, y0, pw, H, lam, small);
      if (s.see) pen.chip(g, '아무것도 나뉘지 않아요', cx, y1 - (small ? 14 : 28), small ? 12.5 : 16, {c: C.ink, W: w});
    },
  };

  /* ── 2. 두 현미경: 같은 세균을 뚫어 보고, 훑어 본다 ── */
  const IW = 264, IH = 240, hash = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
  const soft = (x, y) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
  /* 막대 모양 세균: 가운데, 기울기, 반 길이, 반지름, 바닥에서 뜬 높이 */
  const RODS = [[.4, .42, -.5, .2, .135, 0], [.76, .72, .85, .15, .115, 0], [.24, .87, .12, .15, .1, 0], [.86, .2, 1.35, .13, .1, 0]];
  const near = (x, y, [cx, cy, a, L]) => { const u = (x - cx) * cos(a) + (y - cy) * sin(a), v = -(x - cx) * sin(a) + (y - cy) * cos(a), d = clamp(u, -L, L); return [u - d, v, a, u]; };
  const art = {};
  const paint = (name, f) => {
    if (art[name]) return art[name];
    const c = document.createElement('canvas');
    c.width = IW;
    c.height = IH;
    const g = c.getContext('2d'), D = g.createImageData(IW, IH), lum = new Float32Array(IW * IH);
    for (let j = 0; j < IH; j++) for (let i = 0; i < IW; i++) lum[j * IW + i] = f(i / IW, j / IW, i, j);
    for (let i = 0; i < lum.length; i++) { const v = clamp(lum[i], 0, 1) * 255; D.data[i * 4] = v; D.data[i * 4 + 1] = v; D.data[i * 4 + 2] = v; D.data[i * 4 + 3] = 255; }
    g.putImageData(D, 0, 0);
    return (art[name] = {c, lum});
  };
  /* 겉면의 높이와 기울기 */
  const surface = (x, y) => {
    let z = 0, n = 1, dx = 0, dy = 0, dark = 1;
    for (const r of RODS) {
      const [u, v, a] = near(x, y, r), d = hypot(u, v), R = r[4] * (1 + .03 * soft(x * 30, y * 30));
      if (d < R) { const q = sqrt(R * R - d * d), H = R + q; if (H > z) { z = H; n = q / R; dx = (u * cos(a) - v * sin(a)) / R; dy = (u * sin(a) + v * cos(a)) / R; } } else dark = min(dark, clamp((d - R) / (R * .55), 0, 1));
    }
    return {z, n, dx, dy, dark};
  };
  const semLum = (x, y, i, j) => {
    const {z, n, dx, dy, dark} = surface(x, y), grain = (hash(i, j) - .5) * .07;
    if (!z) return (.13 + .12 * soft(x * 22, y * 22) + .05 * soft(x * 60, y * 60)) * mix(.35, 1, dark) + grain;
    return .34 + .56 * (1 - n) ** 1.25 - .13 * (dx * .6 + dy * .8) + .1 * (soft(x * 46, y * 46) - .5) + grain;
  };
  const semArt = () => paint('sem', semLum);
  /* 금을 입히지 않아서 전자가 쌓인 모습 */
  const badArt = () => paint('bad', (x, y, i, j) => { const z = surface(x, y).z, r = soft(3, j * .22), L = semLum(x, y, i, j); return (z ? mix(L, 1, .5 + .4 * r) : L + .3 * max(0, r - .45) * (.4 + soft(x * 3, j * .3))) + (r > .74 ? .22 : 0) - (r < .16 ? .3 : 0); });
  const BUG = [.5, .455, -.5, .2, .24];
  const temLum = (x, y, i, j) => {
    const [u, v, , along] = near(x, y, BUG), wob = .012 * (soft(x * 9, y * 9) - .5), sd = hypot(u, v) - BUG[4] + wob, grain = (hash(i, j) - .5) * .09;
    if (sd > 0) return .84 + .07 * (soft(x * 8, y * 8) - .5) + grain * .8;
    if (sd > -.013) return .2 + grain;
    if (sd > -.028) return .66 + grain;
    if (sd > -.042) return .26 + grain;
    /* 가운데의 밝은 곳은 DNA 가 풀려 있는 곳 */
    const core = hypot(along / .27, v / .115) + .75 * (soft(x * 13, y * 13) - .5), dna = clamp((1.02 - core) * 6, 0, 1), ribo = soft(x * 64, y * 64) > .6 ? -.17 : 0, thread = abs(soft(x * 26 + 9, y * 26) - .5) < .055 ? -.26 : 0;
    return mix(.47 + ribo, .73 + thread, dna) + grain;
  };
  const temArt = () => paint('tem', temLum);
  const dimArt = () => {
    if (art.dim) return art.dim;
    let a = temArt().lum;
    for (let k = 0; k < 3; k++) for (const [sx, sy] of [[1, 0], [0, 1]]) {
      const b = new Float32Array(a.length), R = 6;
      for (let j = 0; j < IH; j++) for (let i = 0; i < IW; i++) { let v = 0; for (let r = -R; r <= R; r++) v += a[clamp(j + r * sy, 0, IH - 1) * IW + clamp(i + r * sx, 0, IW - 1)]; b[j * IW + i] = v / (2 * R + 1); }
      a = b;
    }
    return paint('dim', (x, y, i, j) => .08 + a[j * IW + i] * .72);
  };
  const ROWS = 30, SCAN = 3.4;
  /* 훑는 자리: 왼쪽에서 오른쪽, 다음 줄은 거꾸로 */
  const spot = y => { const r = floor(y) % ROWS, u = y - floor(y); return {r, x: r % 2 ? 1 - u : u, y: (r + .5) / ROWS}; };
  const show = (g, im, x, y, w, h) => { g.imageSmoothingEnabled = true; g.drawImage(im.c, x, y, w, h); };
  /* 세균 사진: 폭 w 에 맞춘 높이는 w × IH / IW */
  const lay = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 4 : 6), B = w - (small ? 8 : 28) - X, top = small ? 22 : 40, H = h - A.y0 - top - (small ? 8 : 24), iw = min(H * IW / IH, B * (small ? .53 : .55)), ih = iw * IH / IW, x = X + B - iw, y = A.y0 + top + (H - ih) / 2;
    return {X, B, iw, ih, ix: x, iy: y, cw: x - X - (small ? 10 : 34), y0: A.y0 + (small ? 4 : 8), y1: h - (small ? 8 : 22)};
  };
  const inside = s => nm(s.thick ? 400 * M.THICK_LOSS : 400);
  const KIND = ['투과 전자 현미경', '주사 전자 현미경'];
  /* 광학 현미경과 전자 현미경을 나란히 눕혀 견준다 */
  const bench = (g, m, x, y, W, H, el, known, t) => {
    const small = m.small, k = min(W / 780, H / 150) * (small ? 1.25 : 1), F = [.1, .3, .5, .69, .93], a = min(H * .2, 40 * k), X = f => x + W * f, edge = [[.03, .12], [.95, F[1]], [.45, F[2]], [.95, F[3]], [.42, .91]], wide = f => { for (let i = 1; i < edge.length; i++) if (f <= edge[i][1]) return mix(edge[i - 1][0], edge[i][0], (f - edge[i - 1][1]) / (edge[i][1] - edge[i - 1][1])); return .42; };
    if (el) { pen.box(g, x, y - H * .4, W, H * .8, H * .2, '#b9ccd9'); pen.box(g, x + 2, y - H * .4 + 2, W - 4, H * .8 - 4, H * .19, 'rgba(241,248,252,.96)'); }
    pen.area(g, [...edge.map(([w, f]) => [X(f), y - w * a]), ...edge.slice().reverse().map(([w, f]) => [X(f), y + w * a])], el ? 'rgba(47,111,208,.15)' : 'rgba(246,196,50,.4)');
    if (el) for (let i = 0; i < 14; i++) { const f = mix(.12, .91, (t * .22 + i / 14) % 1), u = ((i * 5) % 14 / 6.5 - 1) * .85; pen.ball(g, X(f), y + u * wide(f) * a, small ? 2.6 : 4.4, ELEC); }
    else for (const u of [-1, -.5, 0, .5, 1]) pen.line(g, edge.map(([w, f]) => [X(f), y + u * w * a]), 'rgba(214,150,0,.6)', small ? 1.2 : 1.8);
    if (el) gun(g, X(.115), y, k * .9);
    else bulb(g, X(F[0]), y, k * .95);
    for (const f of [F[1], F[3]]) {
      if (!el) { g.save(); g.translate(X(f), y); g.scale(.27, 1); pen.dot(g, 0, 0, a * 1.35, '#7fb0d0'); pen.dot(g, 0, 0, a * 1.27, 'rgba(205,229,243,.95)'); g.restore(); } else if (known) coil(g, X(f), y, a * 1.02, k * .72, PI / 2);
      else { g.save(); g.setLineDash([5, 5]); g.strokeStyle = VOLT; g.lineWidth = 2; g.strokeRect(X(f) - 17 * k, y - a * 1.35, 34 * k, a * 2.7); g.restore(); pen.box(g, X(f) - 15 * k, y - a * 1.35 + 2, 30 * k, a * 2.7 - 4, 3, 'rgba(255,255,255,.88)'); pen.text(g, '?', X(f), y, small ? 20 : 30, {halo: 0, c: VOLTT, w: 600}); }
    }
    metal(g, X(F[2]) - 2.5 * k, y - a * 1.15, 5 * k, a * 2.3, 2, 1);
    pen.box(g, X(F[2]) - 5 * k, y - a * .45, 6 * k, a * .9, 3, C.plum);
    if (el) { pen.box(g, X(.91), y - a * 1.2, 12 * k, a * 2.4, 3, NIGHT); pen.box(g, X(.91), y - a * .42, 4 * k, a * .84, 2, '#dff0c8'); } else {
      /* 눈 */
      const ex = X(.94), r = 19 * k;
      g.save();
      g.beginPath();
      g.moveTo(ex - r * .5, y);
      g.quadraticCurveTo(ex + r * .5, y - r * 1.3, ex + r * 1.9, y);
      g.quadraticCurveTo(ex + r * .5, y + r * 1.3, ex - r * .5, y);
      g.closePath();
      g.fillStyle = '#fff';
      g.fill();
      g.strokeStyle = '#6b5a4c';
      g.lineWidth = 2.2;
      g.stroke();
      g.restore();
      pen.dot(g, ex + r * .55, y, r * .5, '#7a5230');
      pen.dot(g, ex + r * .55, y, r * .25, '#1c1410');
    }
    const lab = small ? 12.5 : 15.5, yl = el ? y + H * .4 + (small ? 9 : 16) : y - a * 1.35 - (small ? 10 : 18), T = (s, f, c) => pen.text(g, s, X(f), yl, lab, {halo: 0, c: c || C.ink, w: c ? 600 : 400});
    T(el ? '전자총' : '전등', F[0]);
    T(el ? (known ? '자기렌즈' : '무엇일까요?') : '유리 렌즈', small ? (F[1] + F[3]) / 2 - .19 : F[1], el ? VOLTT : '');
    T('시료', F[2] + (small ? .03 : 0));
    if (!small) T(el ? (known ? '자기렌즈' : '무엇일까요?') : '유리 렌즈', F[3], el ? VOLTT : '');
    T(el ? (small ? '스크린' : '형광 스크린') : '눈', small ? .9 : el ? .915 : .955);
  };
  const scopes = {
    k: '두 현미경', nick: 'TEM과 SEM', s: {who: 0, thick: 0}, b: {who: 0, thick: 0}, act: 'who', cols: '1.05fr 1.2fr 1.25fr',
    n: {
      who: {i: 1, at: [0, 0], n: '현미경', opts: ['TEM', 'SEM'], c: FAST},
      thick: {i: 1, at: [0, 1], n: '시료', opts: ['얇게', '두껍게'], c: STEEL},
      P: {at: [1, 0], n: '상을 만드는 전자', plain: 1, c: FAST, f: s => s.who, fmt: x => (round(x) ? '튀어나온 것' : '뚫고 나온 것'), tag: () => '', e: s => (s.who ? '겉에서 한 점씩 세어요' : '한꺼번에 비춰요')},
      L: {at: [1, 1], n: '지나온 전자의 파장', u: 'nm', d: 3, plain: 1, c: WAVE, f: inside, tag: s => (s.thick && !s.who ? '2배' : ''), e: s => (s.who ? '겉에서 튀어나와 상관없어요' : s.thick ? '느려진 만큼 길어요' : '400 V로 쏜 그대로예요')},
      I: {at: [2, .5], n: '보이는 모습', plain: 1, c: C.plum, f: s => (s.who ? 2 : s.thick), fmt: x => ['또렷한 속 모습', '흐린 속 모습', '입체 겉모습'][round(x)], tag: () => '', e: s => (s.who ? '기울어진 면과 모서리가 밝아요' : '빽빽한 곳이 어두워요')},
    },
    l: [['who', 'P'], ['P', 'I'], ['thick', 'L', '두꺼우면 느려져요'], ['L', 'I', '길면 흐려요']],
    claim({s}) {
      if (s.who) return '전자선이 겉면을 훑어서<br>겉모습이 입체로 보여요';
      return s.thick ? '두꺼운 시료를 지나느라<br>속 모습이 흐려졌어요' : '얇은 시료를 뚫고 나와서<br>속 모습이 평평하게 보여요';
    },
    enter(m, st) {
      const q = m.mem, ui = st.ui || {};
      Object.assign(q, {t: q.t || 0, ac: 0, sp: [], blur: (st.s || {}).thick || 0});
      q.y = still || !ui.scan ? ROWS : 0;
      q.who = undefined;
    },
    touch(m, id) { if (id === 'who') m.mem.y = still ? ROWS : 0; },
    steps: [
      {
        k: '예상', h: '전자는 무엇으로<br>모을 수 있을까요?', p: '빛은 유리 렌즈를 지나며 꺾여서 모여요. 전자선은 유리를 지나가지 못해요. 물음표 자리에 무엇을 놓아야 할까요?',
        s: {who: 0, thick: 0}, show: [], lit: [], fix: 1, ui: {bench: 1}, ask: ['더 얇은 유리 렌즈', '전류가 흐르는 코일', '반짝이는 거울'], ok: 1,
        a: {
          h: '코일의 자기장이<br>전자의 길을 휘게 해요', show: [], ui: {bench: 2},
          p: ['유리는 아무리 얇아도 전자선을 흩뜨려요. 코일의 자기장으로 전자를 모으고, 전자가 공기와 부딪치지 않게 속은 진공으로 만들어요.', '맞아요. 이 코일을 자기렌즈라고 해요. 전자가 공기와 부딪치지 않게 속은 진공으로 만들고, 상은 흑백으로 보여요.', '전자선은 거울에서 빛처럼 반사되지 않아요. 코일의 자기장으로 전자를 모으고, 속은 진공으로 만들어요.'],
        },
        go: '세균을 볼까요?',
      },
      {
        k: '뚫고', h: '투과 전자 현미경은<br>얇은 시료를 뚫고 봐요', p: '뚫고 나온 전자를 형광 스크린에 비춰요. 빽빽한 곳은 전자가 덜 지나가서 어둡고, 속 모습이 평평하게 보여요. 배율이 가장 높아요. 줄여서 TEM이에요.',
        s: {who: 0, thick: 0}, show: ['P', 'I'], lit: ['who', 'P', 'I'], ui: {},
      },
      {
        k: '두꺼우면', h: '시료가 두꺼우면<br>느려진 전자가 상을 흐려요', p: '지나는 동안 에너지를 잃어 느려지면 파장이 길어져요. 그래서 시료를 아주 얇게 잘라요. 알아보기 쉽게 크게 과장한 그림이에요.',
        s: {who: 0, thick: 1}, act: 'thick', lit: ['thick', 'L', 'I'], ui: {},
      },
      {
        k: '훑고', h: '주사 전자 현미경은<br>겉면을 훑으며 봐요', p: '가는 전자선이 닿은 자리에서 튀어나온 전자를 세어 한 점씩 그려요. 기울어진 면과 모서리에서 많이 튀어나와 밝아요. 배율은 TEM보다 낮아요. 줄여서 SEM이에요.',
        s: {who: 1, thick: 0}, lit: ['who', 'P', 'I'], ui: {scan: 1},
      },
      {
        k: '금 입히기', h: '생물 시료에는<br>금을 얇게 입혀요', p: '전기가 안 통하면 시료에 전자가 쌓여서 하얗게 번지고 줄이 생겨요. 금이나 백금 같은 도체를 입히면 전자가 빠져나가서 또렷해요.',
        s: {who: 1, thick: 0}, lit: ['who', 'P', 'I'], ui: {coat: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => scopes.claim(m), p: '같은 세균을 두 현미경으로 봐요. 전자로 그린 상이라 둘 다 흑백이에요. 시료를 두껍게도 바꿔 보세요.', s: {who: 0, thick: 0}, ui: {}},
      {
        k: '문제', tasks: [
          {
            h: '이 사진은 어떤<br>현미경으로 찍었을까요?', p: '세균 여러 마리를 찍은 사진이에요.',
            s: {who: 1, thick: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {photo: 1}, ask: ['광학 현미경', '투과 전자 현미경', '주사 전자 현미경'], ok: 2,
            yes: '맞았어요. SEM이에요', yp: '겉면이 입체로 보이고 가장자리가 밝아요. 겉에서 튀어나온 전자를 세어 그린 사진이에요.',
            why: ['광학 현미경으로는 세균의 겉면을 이렇게 자세히 볼 수 없어요. 세균은 빛의 파장보다 몇 배 클 뿐이에요.', '투과 전자 현미경은 얇게 자른 시료의 속을 평평하게 보여 줘요. 이 사진은 속인가요, 겉인가요?', ''],
          },
          {
            h: '옳은 것만<br>고른 것은 무엇일까요?', p: 'ㄱ. TEM은 매우 얇은 시료를 뚫고 나온 전자로 상을 만든다.<br>ㄴ. SEM으로 생물 시료를 볼 때는 도체로 얇게 코팅한다.<br>ㄷ. 전자 현미경은 자기장으로 전자의 경로를 휘게 하는 자기렌즈를 쓴다.',
            s: {who: 0, thick: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {both: 1}, ask: ['ㄱ만', 'ㄱ, ㄴ', 'ㄴ, ㄷ', 'ㄱ, ㄴ, ㄷ'], ok: 3,
            yes: '맞았어요. 모두 옳아요', yp: '두 현미경 모두 코일로 만든 자기렌즈를 써요. TEM은 얇은 시료의 속을, SEM은 도체를 입힌 시료의 겉을 보여 줘요.',
            why: ['SEM에서 금을 입히지 않으면 상이 어떻게 됐나요?', '전자를 모으던 코일을 떠올려 보세요. 두 현미경이 모두 전자선을 써요.', 'TEM에서 두꺼운 시료를 쓰면 상이 어떻게 됐나요?', ''],
          },
          {
            h: '헤엄치는 세균을 보려면<br>무엇을 써야 할까요?', p: '물방울 속에 살아 있는 세균이에요.',
            s: {who: 0, thick: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {alive: 1}, ask: ['광학 현미경', '투과 전자 현미경', '주사 전자 현미경'], ok: 0,
            yes: '맞았어요. 광학 현미경이에요', yp: '전자 현미경은 속이 진공이라 물이 끓어 말라 버려요. 분해능은 낮아도 살아 있는 모습은 빛으로 봐요.',
            why: ['', '속이 진공이고 시료를 아주 얇게 잘라야 해요. 세균이 살아 있을까요?', '속이 진공이고 시료에 금을 입혀야 해요. 세균이 살아 있을까요?'],
          },
        ],
      },
    ],
    tick(m, e) {
      const q = m.mem, {s} = m;
      q.t = (q.t || 0) + e;
      q.blur = (q.blur || 0) + ((s.thick ? 1 : 0) - (q.blur || 0)) * min(1, e * 5);
      if (!s.who || !q.sp) return;
      const v = m.ui.scan && q.y < 2 ? 1.1 : SCAN;
      q.y = (q.y ?? ROWS) + e * v;
      if (q.y >= ROWS * 3) q.y -= ROWS;
      /* 닿은 자리가 밝을수록 전자가 많이 튀어나온다 */
      const p = spot(q.y), I = semArt().lum[clamp(round(p.y * IH), 0, IH - 1) * IW + clamp(round(p.x * IW), 0, IW - 1)] || 0;
      q.ac = min(4, (q.ac || 0) + e * (3 + 46 * I));
      while (q.ac >= 1) { q.ac--; if (q.sp.length < 46) q.sp.push({x: p.x, z: surface(p.x, p.y * IH / IW).z, k: 0, a: (random() - .5) * 2}); }
      q.sp = q.sp.filter(o => (o.k += e * 1.7) < 1);
    },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs} = m, q = m.mem, t = q.t || 0, G = lay(m), {X, B, iw, ih, ix, iy, cw, y0, y1} = G, r8 = small ? 6 : 10;
      room(g, w, h);
      if (ui.bench) {
        const H = h - A.y0 - (small ? 0 : 20), hh = H * .46;
        bench(g, m, X, A.y0 + H * .27 + (small ? 8 : 10), B, hh, 0, 1, t);
        bench(g, m, X, A.y0 + H * .72 - (small ? 0 : 4), B, hh, 1, ui.bench > 1, t);
        if (!small) { pen.chip(g, '광학 현미경', X + 60, A.y0 + 10, fs, {c: C.ink}); if (ui.bench > 1) pen.text(g, '속은 진공', X + B * .795, A.y0 + H * .72 - hh * .4 + 17, 15, {halo: 0, c: C.blue, w: 600}); }
        return;
      }
      if (ui.photo || ui.both) {
        const top = small ? 24 : 40, H = h - A.y0 - top - (small ? 10 : 26), n = small ? 10 : 24, W = min(H * IW / IH, ui.both ? (B - n) / 2 : B), hh = W * IH / IW, y = A.y0 + top + (H - hh) / 2 - (ui.photo ? top / 2 : 0), x = X + (B - (ui.both ? W * 2 + n : W)) / 2;
        (ui.both ? [[temArt(), KIND[0]], [semArt(), KIND[1]]] : [[semArt(), '']]).forEach(([im, name], i) => {
          const a = x + i * (W + n);
          frame(g, a, y, W, hh, r8);
          round4(g, a, y, W, hh, r8, () => show(g, im, a, y, W, hh));
          if (name) pen.chip(g, small ? ['TEM', 'SEM'][i] : `${name} (${['TEM', 'SEM'][i]})`, a + W / 2, y - (small ? 12 : 20), fs, {c: C.ink, W: w});
        });
        return;
      }
      if (ui.alive) return drop(g, m, X + B / 2, (A.y0 + h) / 2, min(B * .47, (h - A.y0) * (small ? .85 : .72)), (h - A.y0) / 2 - (small ? 12 : 30), t);
      const cx = X + cw * (s.who ? .42 : .5);
      if (s.who) sem(g, m, X, cw, y0, y1, cx, t);
      else tem(g, m, X, cw, y0, y1, cx, t);
      /* 오른쪽: 스크린이나 모니터에 나타난 모습 */
      const bz = small ? 4 : 8;
      frame(g, ix - bz, iy - bz, iw + bz * 2, ih + bz * 2, r8 + 2, s.who ? '#5d6b77' : '#46596a');
      round4(g, ix, iy, iw, ih, r8 - 2, () => {
        pen.box(g, ix, iy, iw, ih, 0, NIGHT);
        if (!s.who) {
          show(g, temArt(), ix, iy, iw, ih);
          if (q.blur > .01) { g.globalAlpha = clamp(q.blur, 0, 1); show(g, dimArt(), ix, iy, iw, ih); g.globalAlpha = 1; }
          return;
        }
        const y = q.y ?? ROWS, p = spot(y), full = y >= ROWS, rh = ih / ROWS;
        if (full) show(g, semArt(), ix, iy, iw, ih);
        else {
          g.save();
          g.beginPath();
          g.rect(ix, iy, iw, p.r * rh);
          if (p.r % 2) g.rect(ix + p.x * iw, iy + p.r * rh, (1 - p.x) * iw, rh);
          else g.rect(ix, iy + p.r * rh, p.x * iw, rh);
          g.clip();
          show(g, semArt(), ix, iy, iw, ih);
          g.restore();
        }
        if (ui.coat) {
          g.save();
          g.beginPath();
          g.rect(ix, iy, iw / 2, ih);
          g.clip();
          show(g, badArt(), ix, iy, iw, ih);
          g.restore();
          pen.line(g, [[ix + iw / 2, iy], [ix + iw / 2, iy + ih]], '#fff', small ? 1.6 : 2.4);
        }
        if (!still) { pen.dot(g, ix + p.x * iw, iy + p.y * ih, small ? 6 : 11, 'rgba(255,207,90,.35)'); pen.dot(g, ix + p.x * iw, iy + p.y * ih, small ? 2.6 : 4.2, '#ffcf5a'); }
      });
      if (ui.coat) {
        pen.chip(g, '그대로', ix + iw * .25, iy + ih - (small ? 14 : 24), fs, {c: '#8a5a00', W: w});
        pen.chip(g, small ? '금 입힘' : '금을 입힌 뒤', ix + iw * .75, iy + ih - (small ? 14 : 24), fs, {c: '#7d5600', W: w});
      }
      pen.chip(g, s.who ? '모니터에 그린 모습' : '스크린에 비친 모습', ix + iw / 2, iy - bz - (small ? 9 : 18), small ? 12.5 : 16, {c: C.ink, W: w});
    },
  };
  /* 투과 전자 현미경의 기둥 */
  const tem = (g, m, X, cw, y0, y1, cx, t) => {
    const {s, small} = m, H = y1 - y0, Y = f => y0 + H * f, a = min(cw * .2, 46), k = min(cw / 260, H / 420) * (small ? 1.35 : 1.05), blur = m.mem.blur || 0;
    const edge = [[.02, .16], [.8, .3], [.8, .47], [.8, .62], [0, .74], [1.5, .94]], wide = f => { for (let i = 1; i < edge.length; i++) if (f <= edge[i][1]) return mix(edge[i - 1][0], edge[i][0], (f - edge[i - 1][1]) / (edge[i][1] - edge[i - 1][1])); return 1.5; };
    pen.area(g, [...edge.map(([w, f]) => [cx - w * a, Y(f)]), ...edge.slice().reverse().map(([w, f]) => [cx + w * a, Y(f)])], 'rgba(47,111,208,.14)');
    const th = mix(small ? 5 : 8, small ? 20 : 38, blur), sy = Y(.47);
    /* 시료를 지난 뒤에는 느려져서 촘촘해진다. 빽빽한 곳에 부딪힌 전자는 줄어든다 */
    const N = 30, slow = mix(1, 2, blur), T1 = .3, T2 = .5 * slow, all = T1 + T2;
    for (let i = 0; i < N; i++) {
      const z = ((t * .26 + i / N * all) % all), u = ((i * 11) % N / (N / 2) - 1) * .93, f = z < T1 ? mix(.16, .47, z / T1) : mix(.47, .94, (z - T1) / T2), stopAt = i % 3 === 0;
      if (stopAt && z > T1) continue;
      pen.ball(g, cx + u * wide(f) * a, Y(f), small ? 2.4 : 4, ELEC);
    }
    gun(g, cx, Y(.16), k, PI / 2);
    coil(g, cx, Y(.3), a * 1.02, k);
    coil(g, cx, Y(.62), a * 1.02, k);
    metal(g, cx - a * 1.75, sy - th / 2 - 2, a * .8, th + 4, 2);
    metal(g, cx + a * .95, sy - th / 2 - 2, a * .8, th + 4, 2);
    pen.box(g, cx - a, sy - th / 2, a * 2, th, 2, 'rgba(203,150,196,.92)');
    for (let i = 0; i < 7; i++) pen.dot(g, cx + (i / 6 * 1.8 - .9) * a, sy + (hash(i, 3) - .5) * th * .55, small ? 1.6 : 2.8, '#7a2670');
    pen.box(g, cx - a * 1.9, Y(.94), a * 3.8, max(6, 11 * k), 3, NIGHT);
    pen.box(g, cx - a * 1.5, Y(.94), a * 3, max(3, 4.5 * k), 2, '#dff0c8');
    const lab = small ? 12.5 : 15, lx = cx + a * 1.02 + 30 * k + (small ? 5 : 10);
    if (!small) { pen.text(g, '전자총', cx + 30 * k, Y(.08), lab, {al: 'left', c: C.soft}); pen.text(g, '자기렌즈', lx, Y(.3), lab, {al: 'left', c: C.soft}); pen.text(g, '형광 스크린', cx, Y(.94) - 16, lab, {c: C.soft}); }
    pen.text(g, small ? '시료' : s.thick ? '두꺼운 시료' : '얇은 시료', small ? cx + a * 1.85 : lx, sy, lab, {al: 'left', c: C.plum, w: 600});
  };
  /* 주사 전자 현미경의 기둥: 지금 훑는 줄의 겉면을 옆에서 본 모습 */
  const sem = (g, m, X, cw, y0, y1, cx, t) => {
    const {ui, small, mem: q} = m, H = y1 - y0, Y = f => y0 + H * f, k = min(cw / 260, H / 420) * (small ? 1.35 : 1.05), a = min(cw * .13, 30), p = spot(q.y ?? ROWS), W = cw * .8, x0 = cx - W / 2 < X ? X : cx - W / 2, sc = W * .82, base = Y(.95), PX = u => x0 + u * W, top = u => base - surface(u, p.y * IH / IW).z * sc, px = PX(p.x), py = top(p.x);
    /* 가늘게 모은 전자선 */
    const co = Y(.31);
    pen.area(g, [[cx - 1.5, Y(.16)], [cx + 1.5, Y(.16)], [cx + a * .75, co], [px + 1, py], [px - 1, py], [cx - a * .75, co]], 'rgba(47,111,208,.3)');
    if (!still) for (let i = 0; i < 7; i++) { const z = (t * .9 + i / 7) % 1, f = z < .3 ? [cx, mix(Y(.16), co, z / .3)] : [mix(cx, px, (z - .3) / .7), mix(co, py, (z - .3) / .7)]; pen.ball(g, f[0], f[1], small ? 2.3 : 3.8, ELEC); }
    gun(g, cx, Y(.16), k, PI / 2);
    coil(g, cx, co, a * .95, k);
    /* 겉면 */
    const line = Array.from({length: 101}, (_, i) => [PX(i / 100), top(i / 100)]);
    pen.area(g, [[x0, base + (small ? 6 : 12)], ...line, [x0 + W, base + (small ? 6 : 12)]], '#c79cc0');
    metal(g, x0 - 4, base + (small ? 4 : 8), W + 8, small ? 6 : 12, 3);
    pen.line(g, line, ui.coat ? '#e0a92a' : '#8d4a84', ui.coat ? (small ? 4 : 7) : (small ? 1.8 : 3));
    /* 검출기 */
    const dx = X + cw - (small ? 2 : 6), dy = Y(.56), s = small ? .55 : 1;
    g.save();
    g.translate(dx, dy);
    g.rotate(-.55);
    metal(g, -34 * s, -15 * s, 36 * s, 30 * s, 5 * s);
    pen.box(g, -40 * s, -19 * s, 9 * s, 38 * s, 3 * s, '#ffcf5a');
    g.restore();
    /* 튀어나온 전자 */
    const mx = dx - 38 * s, my = dy + 20 * s;
    for (const o of q.sp || []) { const ax = PX(o.x), ay = base - o.z * sc, bx = mix(ax, mx, .45) + o.a * 26 * s, by = min(ay, my) - (18 + 22 * o.a) * s, k1 = 1 - o.k; pen.ball(g, k1 * k1 * ax + 2 * k1 * o.k * bx + o.k * o.k * mx, k1 * k1 * ay + 2 * k1 * o.k * by + o.k * o.k * my, small ? 2 : 3.4, VOLT); }
    pen.dot(g, px, py, small ? 3.4 : 6, '#ffcf5a');
    /* 모니터로 가는 전선 */
    const G = lay(m);
    pen.line(g, [[dx, dy - 10 * s], [mix(dx, G.ix, .5), dy - 26 * s], [G.ix - (small ? 4 : 8), dy - 26 * s]], '#46596a', small ? 1.8 : 3);
    const lab = small ? 12.5 : 15;
    if (!small) { pen.text(g, '전자총', cx + 30 * k, Y(.08), lab, {al: 'left', c: C.soft}); pen.text(g, '자기렌즈', cx + a * .95 + 30 * k + 10, co, lab, {al: 'left', c: C.soft}); }
    pen.text(g, '검출기', dx - (small ? 16 : 20), dy - (small ? 20 : 40), lab, {c: C.soft});
  };
  /* 물방울 속에서 헤엄치는 세균 */
  const drop = (g, m, x, y, rx, ry, t) => {
    const small = m.small, k = ry / 180;
    g.save();
    g.translate(x, y);
    g.scale(1, ry / rx);
    const c = g.createRadialGradient(-rx * .3, -rx * .35, rx * .1, 0, 0, rx);
    c.addColorStop(0, '#f6fbff');
    c.addColorStop(.8, '#cfe3f2');
    c.addColorStop(1, '#a9c8de');
    pen.dot(g, 0, 0, rx, c);
    g.restore();
    for (let i = 0; i < (small ? 5 : 7); i++) {
      const a = i * 2.4 + t * (.22 + .05 * (i % 3)) * (i % 2 ? 1 : -1), R = .3 + .13 * (i % 4), u = x + cos(a) * rx * R, v = y + sin(a * 1.3 + i) * ry * R * .95, du = -sin(a) * rx * (i % 2 ? 1 : -1), dv = cos(a * 1.3 + i) * 1.3 * ry * .95 * (i % 2 ? 1 : -1), r = Math.atan2(dv, du) + .12 * sin(t * 6 + i), L = 21 * k * (small ? 1.25 : 1), q = 10 * k * (small ? 1.25 : 1);
      g.save();
      g.translate(u, v);
      g.rotate(r);
      pen.line(g, Array.from({length: 24}, (_, j) => [-L - j * 2.1 * k, 5 * k * sin(j * .75 - t * 14 + i) * min(1, j / 5)]), 'rgba(112,88,160,.7)', max(1.4, 2 * k));
      pen.box(g, -L, -q, L * 2, q * 2, q, '#8a74b8');
      pen.box(g, -L + 3 * k, -q + 3 * k, L * 2 - 6 * k, q * .7, q * .35, 'rgba(255,255,255,.35)');
      g.restore();
    }
  };

  Flow.add('III2-09', {parts: [wave, scopes]});
})();
