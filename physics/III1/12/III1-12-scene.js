/* III1-12 빛의 간섭: 두 틈을 지난 빛의 줄무늬, 비누막의 색, 지우거나 키워서 쓰는 장치. 계산은 III1-12-model.js, 빛의 색은 kit/photon.js
   더 온 길이 파장의 몇 배인지가 밝기를 정한다. 틈과 파장은 실제보다 크게 그리되 서로의 비율은 지킨다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, el, light} = Flow, M = window.III1_12;
  const {min, max, abs, round, PI, sin, cos, hypot, atan2} = Math, TAU = PI * 2;
  const PLACE = '#3f5468', WAVE = '#1f69b4', ONE = C.blue, TWO = C.plum, CON = '#c05200', DES = '#4a5866', MID = '#8a6244', SKIN = '#f0c8a4';
  const ground = (g, w, h) => pen.fade(g, 0, 0, w, h, '#e0eefa', '#f3f9fe');
  const css = (c, a = 1) => `rgba(${c.map(v => round(v)).join()},${a})`, E = nm => 1239.84 / nm, hue = nm => light.rgb(E(nm));
  const lum = c => { const f = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  /* 흰 바탕에서 읽히는 글자색 */
  const ink = c => { let n = 0; c = c.map(v => max(v, 8)); while (1.05 / (lum(c) + .05) < 4.8 && n++ < 40) c = c.map(v => v * .93); return css(c); };
  const kept = {};
  const keep = (k, f) => { const q = kept[k.split('|')[0]]; if (q && q[0] === k) return q[1]; const v = f(); kept[k.split('|')[0]] = [k, v]; return v; };
  const waveLine = (g, x0, x1, y, f, c, W, dash) => pen.line(g, Array.from({length: 121}, (_, i) => [mix(x0, x1, i / 120), y - f(i / 120)]), c, W, dash);
  const near = (v, t) => abs(v - round(v)) < t, half = (v, t) => abs(abs(v % 1) - .5) < t;

  /* ── 1. 두 틈: 파장 nm, 틈 사이 mm, 스크린까지 m, P 의 자리 mm ── */
  const gapOf = s => M.fringeGap(s.lam, s.d, s.L), per = s => M.fringeGap(s.lam, s.d, 1), order = s => abs(s.y) / gapOf(s), YM = 9;
  const shine = (y, s) => cos(PI * y / gapOf(s)) ** 2 * envl(y, s.lam, s.L);
  const envl = (y, nm, L) => { const b = PI * .05 * y / (nm * 1e-3 * L); return abs(b) < 1e-6 ? 1 : (sin(b) / b) ** 2; };
  const more = k => (near(k, .04) ? (round(k) === 0 ? '똑같은 길이' : `${['', '한', '두', '세', '네', '다섯'][round(k)] || round(k)} 파장 더`) : half(k, .04) ? (k < 1 ? '반 파장 더' : `${num(k, 1)}파장 더`) : `${num(k, 2)}파장 더`);
  const bench = m => {
    const {w, A, small, s} = m, H = A.y1 - A.y0, pw = small ? 76 : 176, px = w - (small ? 8 : 30) - pw, sx = px - (small ? 14 : 30), X0 = A.x0 + (small ? 38 : 82), kL = (sx - X0) / 3;
    const cy = A.y0 + H * .5 - (m.ui.tri && !small ? 14 : 0), hh = H / 2 - (small ? 8 : m.ui.tri ? 44 : 26), u = hh / YM, bx = sx - s.L * kL, dp = s.d * (small ? 82 : 170), R = sx - bx;
    return {pw, px, sx, bx, cy, hh, u, dp, R, Y: y => cy - y * u, lam: 2 * dp * gapOf(s) * u / R};
  };
  /* 앞에서 본 스크린. f(y) 는 그 자리의 색 */
  const panel = (g, x, y, w, hh, f, r = 4) => {
    pen.box(g, x - 4, y - hh - 4, w + 8, hh * 2 + 8, r + 3, '#8896a1');
    pen.box(g, x, y - hh, w, hh * 2, r, '#10191f');
    const n = f.length;
    g.save();
    g.beginPath();
    g.roundRect(x, y - hh, w, hh * 2, r);
    g.clip();
    f.forEach((c, i) => { g.fillStyle = c; g.fillRect(x, y - hh + i * 2 * hh / n, w, 2 * hh / n + .6); });
    g.restore();
  };
  const ROWS = 150, rowY = i => YM - (i + .5) * 2 * YM / ROWS;
  /* 어두운 스크린 위의 빛. k 는 밝기 0~1 */
  const glow = (c, k) => css(c.map((v, i) => mix([16, 25, 31][i], min(255, v * 1.12 + 14), k)));
  const mono = (s, dim = 1) => keep(`m${dim}|${s.lam}|${s.d}|${s.L}`, () => { const c = hue(s.lam); return Array.from({length: ROWS}, (_, i) => glow(c, shine(rowY(i), s) * dim)); });
  const white = (d, L) => keep(`w|${d}|${L}`, () => Array.from({length: ROWS}, (_, i) => css(M.spectrumRGB(l => shine(rowY(i), {lam: l, d, L})))));
  const wall = (g, G, small) => {
    const {bx, cy, hh, dp} = G, W = small ? 6 : 10, o = small ? 3.5 : 6, box = (a, b) => { if (b > a) pen.box(g, bx - W / 2, a, W, b - a, 2, '#5b6974'); };
    box(cy - hh, cy - dp - o);
    box(cy - dp + o, cy + dp - o);
    box(cy + dp + o, cy + hh);
  };
  /* 틈에서 P 까지 물결로 그린 빛 */
  const beam = (g, a, b, lam, T, c, W, am) => {
    const n = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / n, (b[1] - a[1]) / n], N = max(40, round(n / 2)), p = [];
    for (let i = 0; i <= N; i++) { const r = n * i / N, q = am * sin(TAU * (r / lam - T)) * min(1, r / 6, (n - r) / 5 + .25); p.push([a[0] + u[0] * r - u[1] * q, a[1] + u[1] * r + u[0] * q]); }
    pen.line(g, p, 'rgba(255,255,255,.75)', W + 2.6);
    pen.line(g, p, c, W);
  };
  /* P 에 닿는 두 빛과 더한 빛 */
  const meet = (g, h, m, k, T, c) => {
    const q = m.say, H = min(150, h - q.y - 30);
    if (H < 104) return;
    const W = min(400, q.w), x = q.x, y = q.y + 16, low = H < 142, a = low ? H * .095 : 13, y1 = y + (low ? H * .24 : 43), y2 = y + H - 14 - a * 2, x0 = x + (low ? 74 : 18), x1 = x + W - 18, tx = x + 16;
    pen.box(g, x, y, W, H, 12, 'rgba(255,255,255,.92)');
    pen.text(g, low ? '두 빛' : 'P에 닿는 두 빛', tx, low ? y1 : y + 15, 14, {al: 'left', c: C.soft, halo: 0});
    const f = v => u => sin(TAU * (u * 3 - T - v)), p = f(0), r = f(k);
    waveLine(g, x0, x1, y1, u => a * p(u), ONE, 2.6);
    waveLine(g, x0, x1, y1, u => a * r(u), TWO, 2.6, [7, 5]);
    pen.text(g, '더한 빛', tx, low ? y2 : y2 - a * 2 - 4, 14, {al: 'left', c: C.soft, halo: 3, hc: '#fff'});
    waveLine(g, x0, x1, y2, u => a * (p(u) + r(u)), c, 4.4);
  };
  const slits = {
    k: '두 틈', nick: '두 틈을 지난 빛', s: {lam: 600, d: .3, L: 2, y: 0}, b: {lam: 600, d: .3, L: 2}, act: 'd', cols: '1fr 1.1fr 1.25fr',
    n: {
      lam: {i: 1, at: [0, 0], n: '빛의 파장', u: 'nm', min: 450, max: 700, step: 10, x0: 400, c: C.orangeT, col: s => light.dark(E(s.lam)), track: `linear-gradient(90deg,${[450, 480, 510, 540, 570, 600, 630, 660, 700].map(l => css(hue(l))).join()})`},
      d: {i: 1, at: [0, 1], n: '틈 사이', u: 'mm', d: 2, min: .1, max: .5, step: .05, x0: .1, c: PLACE},
      g: {at: [1, 0], n: '1 m마다 벌어지는 폭', u: 'mm', d: 1, c: C.green, f: per, e: s => `${tint(light.dark(E(s.lam)), num(s.lam) + ' nm')} ÷ ${tint(PLACE, num(s.d, 2) + ' mm')}`},
      L: {i: 1, at: [1, 1], n: '스크린까지', u: 'm', d: 1, min: 1, max: 3, step: .1, x0: 0, c: WAVE},
      x: {at: [2, .5], n: '밝은 줄 사이', u: 'mm', d: 1, c: C.plum, f: gapOf, e: s => `${tint(C.green, num(per(s), 1) + ' mm')} × ${tint(WAVE, num(s.L, 1))}`},
    },
    l: [['lam', 'g', '길수록 더 벌어져요'], ['d', 'g', '좁을수록 더 벌어져요'], ['g', 'x', '멀리 갈수록 커져요'], ['L', 'x']],
    claim({s}) { return `밝은 줄이<br>${num(gapOf(s), 1)} mm마다 하나씩 생겨요`; },
    steps: [
      {
        k: '예상', h: '두 틈을 더 가까이 붙이면<br>줄무늬는 어떻게 될까요?', p: '빛이 두 틈을 지나 스크린에서 겹치면 밝은 줄과 어두운 줄이 번갈아 생겨요. 오른쪽은 스크린을 앞에서 본 모습이에요.',
        s: {lam: 600, d: .3, L: 2, y: 0}, show: [], fix: 1, ui: {rule: 1}, ask: ['더 촘촘해진다', '그대로다', '더 넓어진다'],
        a: {
          h: '틈은 좁아졌는데<br>줄무늬는 넓어졌어요', show: ['x'], ui: {rule: 1}, s: {d: .15},
          p: ['틈을 따라 줄도 모일 것 같지요. 그런데 거꾸로예요. 틈 사이를 절반으로 줄였더니 줄 사이는 두 배가 됐어요.', '틈 사이를 절반으로 줄였더니 줄 사이가 두 배가 됐어요. 거꾸로 움직여요.', '맞아요. 틈 사이를 절반으로 줄였더니 줄 사이가 두 배가 됐어요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '가운데', h: '가운데는 두 길이 똑같아서<br>밝아요', p: '두 틈에서 함께 떠난 빛이 같은 길이를 달려와요. 마루와 마루가 만나 서로 키워 줘요.',
        s: {lam: 600, d: .3, L: 2, y: 0}, show: [], ui: {P: 1},
      },
      {
        k: '어두운 줄', h: '반 파장 더 온 빛을 만나면<br>서로 지워져요', p: '아래 틈에서 온 빛은 반 파장만큼 더 먼 길을 왔어요. 그래서 마루와 골이 만나요. 빛이 오지 않은 것이 아니라 <b>둘 다 왔는데</b> 더하면 늘 0이에요.',
        s: {lam: 600, d: .3, L: 2, y: 2}, show: [], ui: {P: 1, ex: 1},
      },
      {
        k: '밝은 줄', h: '한 파장 더 온 빛을 만나면<br>다시 밝아져요', p: '더 온 길이 파장의 1배, 2배, 3배인 자리마다 밝은 줄이에요. 첫 줄은 1 m를 갈 때마다 가운데에서 2 mm씩 벌어진 곳에 생겨요.',
        s: {lam: 600, d: .3, L: 2, y: 4}, show: ['g'], lit: ['lam', 'd', 'g'], ui: {P: 1, ex: 1},
      },
      {
        k: '두 삼각형', h: '작은 삼각형과 큰 삼각형은<br>모양이 같아요', p: '틈 사이 0.3 mm는 한 파장의 500배예요. 그래서 스크린까지의 2 m도 줄 사이의 500배이고, 줄 사이는 4 mm예요. 틈이 좁을수록 삼각형이 더 벌어져요.',
        s: {lam: 600, d: .3, L: 2, y: 4}, ui: {tri: 1},
      },
      {
        k: '색', h: '파장이 긴 빨간빛일수록<br>줄 사이가 넓어요', p: '그래서 흰빛을 비추면 가운데만 하얗고, 옆으로 갈수록 색이 갈라져요. 가운데는 어느 색이든 두 길이 똑같으니까요.',
        s: {lam: 650, d: .3, L: 2, y: 0}, b: {lam: 450}, act: 'lam', lit: ['lam', 'g', 'x'], ui: {strips: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => slits.claim(m), p: 'P를 스크린에서 위아래로 끌면 더 온 길이 보여요. 틈과 파장은 실제보다 크게 그렸어요. <b>줄 사이 = 파장 × 거리 ÷ 틈 사이</b>', s: {lam: 600, d: .3, L: 2, y: 3}, ui: {P: 1, k: 1, ex: 1, rule: 1}},
      {
        k: '문제', tasks: [
          {
            h: '줄무늬를 보고 한 말 가운데<br>옳은 것은 무엇일까요?', p: '한 가지 색의 빛을 두 틈에 비추었어요.',
            s: {lam: 600, d: .3, L: 2, y: 4}, show: [], keep: 1, lit: [], fix: 1, ui: {off: 1}, after: {off: 0, P: 1, ex: 1}, ok: 0,
            ask: ['한 파장 더 온 곳은 밝다', '스크린 가운데는 어둡다', '반 파장 더 온 곳은 밝다', '어두운 곳에는 빛이 안 온다', '빛이 알갱이라는 증거다'],
            yes: '맞았어요. 한 파장 더 오면<br>마루끼리 만나요', yp: '더 온 길이 0이거나 한 파장, 두 파장인 곳은 밝아요. 반 파장 더 온 곳은 두 빛이 모두 왔지만 서로 지워져서 어두워요.',
            why: ['', '가운데까지는 두 길이 똑같아요. 무엇과 무엇이 만날까요?', '반 파장 어긋나면 마루가 무엇과 만나는지 떠올려 보세요.', '한쪽 틈을 막으면 그 자리도 밝아져요. 빛은 왔는데 지워진 거예요.', '알갱이라면 틈 모양의 두 줄만 생겨요. 줄무늬는 물결이 겹쳤다는 증거예요.'],
          },
          {
            h: '밝은 줄 사이를<br>6 mm로 벌려 보세요', p: '파장 600 nm, 스크린까지 2 m는 그대로 두고 틈 사이만 바꿔 보세요. 분홍 표시가 6 mm예요.',
            s: {lam: 600, d: .3, L: 2, y: 0}, show: [], fix: ['lam', 'L'], ui: {goal: 6}, btn: '확인', ok: m => abs(gapOf(m.s) - 6) < .05, after: {rule: 1},
            yes: '맞았어요. 틈 사이가 0.2 mm예요', yp: '틈 사이가 3분의 2로 좁아지면 줄 사이는 4 mm의 1.5배인 6 mm가 돼요.',
            no: m => `지금 줄 사이는 ${num(gapOf(m.s), 1)} mm예요. ${gapOf(m.s) < 6 ? '더 넓히려면' : '더 좁히려면'} 틈 사이를 어느 쪽으로 바꿔야 할까요?`,
          },
          {
            h: '빛이 알갱이로만 움직인다면<br>스크린은 어떻게 보일까요?', p: '알갱이는 틈을 지나 곧게 날아간다고 해 보세요.',
            s: {lam: 600, d: .3, L: 2, y: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {off: 1}, after: {off: 0, grain: 1}, ask: ['틈 모양의 두 줄만 생긴다', '여러 개의 줄무늬가 생긴다', '전체가 고르게 밝아진다'], ok: 0,
            yes: '맞았어요. 두 줄만 생겨야 해요', yp: '그런데 실제로는 여러 개의 줄무늬가 나타나요. 그래서 간섭무늬는 빛이 파동이라는 증거예요.',
            why: ['', '실제로 나타나는 모습이에요. 알갱이는 겹쳐도 서로 지우지 못해요.', '벽에 막힌 알갱이는 스크린에 가지 못해요. 틈을 지난 것만 떠올려 보세요.'],
          },
        ],
      },
    ],
    knobs(m) { const G = bench(m); return m.ui.k ? [{id: 'P', x: G.sx, y: G.Y(m.s.y), r: 36}] : []; },
    pull(m, id, x, y) { const G = bench(m); m.set({y: clamp(round((G.cy - y) / G.u * 5) / 5, -8, 8)}); },
    tick(m, e) { m.mem.T = (m.mem.T || 0) + e * .8; },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs} = m, T = m.mem.T || 0;
      ground(g, w, h);
      if (ui.strips) return strips(g, w, h, m);
      const G = bench(m), {pw, px, sx, bx, cy, hh, u, dp, R, Y} = G, c = hue(s.lam), D = gapOf(s), k = order(s), deep = css(c.map(v => v * .82)), P = [sx, Y(s.y)], S = [[bx, cy - dp], [bx, cy + dp]];
      const far = s.y >= 0 ? 1 : 0, r = S.map(a => hypot(P[0] - a[0], P[1] - a[1])), ex = abs(r[0] - r[1]), lam = abs(s.y) > .3 ? ex / k : G.lam;
      /* 등과 틈까지 온 빛 */
      const lx = bx - (small ? 24 : 58);
      if (!ui.off && !ui.grain) {
        const q = g.createLinearGradient(lx, 0, bx, 0);
        q.addColorStop(0, css(c, .5));
        q.addColorStop(1, css(c, .26));
        pen.area(g, [[lx, cy - (small ? 7 : 12)], [bx - 3, cy - dp - (small ? 7 : 14)], [bx - 3, cy + dp + (small ? 7 : 14)], [lx, cy + (small ? 7 : 12)]], q);
      }
      light.lamp(g, lx, cy, 0, ui.off ? '#9aa6b0' : deep, small ? .5 : .95);
      /* 옆에서 본 스크린과 앞에서 본 스크린 */
      for (const z of [-1, 1]) pen.line(g, [[sx + 4, cy + z * hh], [px - 4, cy + z * hh]], 'rgba(63,84,104,.4)', 1.4, [4, 4]);
      pen.box(g, sx - 3, cy - hh, small ? 7 : 10, hh * 2, 3, '#5b6974');
      if (ui.off) { panel(g, px, cy, pw, hh, ['rgba(0,0,0,0)']); pen.text(g, '?', px + pw / 2, cy, small ? 34 : 56, {c: '#c7d4de', w: 600, halo: 0}); }
      else if (ui.grain) {
        const y = z => (z * dp * 1.0) / u, f = v => Math.exp(-(((v - y(1)) / .55) ** 2)) + Math.exp(-(((v - y(-1)) / .55) ** 2));
        panel(g, px, cy, pw, hh, Array.from({length: ROWS}, (_, i) => glow(c, min(1, f(rowY(i))))));
        for (const z of [-1, 1]) for (let i = 0; i < 16; i++) { const q = ((i / 16 + T * .35) % 1); pen.dot(g, mix(lx + 4, sx - 4, q), cy + (q < (bx - lx) / (sx - lx) ? z * dp * q * (sx - lx) / (bx - lx) : z * dp) + ((i * 37) % 5 - 2) * (small ? .6 : 1), small ? 2.4 : 4, deep); }
      } else panel(g, px, cy, pw, hh, mono(s));
      /* 두 빛의 길 */
      if (ui.tri) triangles(g, w, h, m, G, S, P, r, far);
      else if (ui.P) {
        if (ui.ex && ex > 1.5) {
          const a = S[far], n = r[far], q = [a[0] + (P[0] - a[0]) / n * ex, a[1] + (P[1] - a[1]) / n * ex];
          pen.line(g, [a, q], 'rgba(255,196,60,.95)', small ? 13 : 22, [1e4]);
          pen.line(g, [S[1 - far], q], 'rgba(63,84,104,.55)', 1.5, [4, 4]);
        }
        S.forEach((a, i) => beam(g, a, P, lam, T, i ? TWO : ONE, small ? 2 : 3, small ? 3 : 5.5));
        if (ui.ex && ex > 1.5) pen.chip(g, more(k), S[far][0] + (small ? 12 : 22), S[far][1] + (far ? 1 : -1) * (small ? 20 : 34), fs, {al: 'left', c: '#8a5a00'});
      } else if (!ui.off && !ui.grain) S.forEach(a => { g.save(); g.globalAlpha = .3; pen.area(g, [a, [sx, cy - hh * .94], [sx, cy + hh * .94]], css(c, .34)); g.restore(); });
      wall(g, G, small);
      /* 줄 사이를 재는 자 */
      if (ui.rule && D < YM) {
        const x = px + pw * (small ? .5 : .74);
        pen.span(g, x, Y(0), x, Y(D), '#fff', 2.4, small ? 5 : 7);
        pen.chip(g, `${num(D, 1)} mm`, small ? px + pw / 2 : x, Y(D / 2), fs, {c: C.plum, W: w});
      }
      if (ui.goal) for (const v of [0, ui.goal]) { pen.line(g, [[px - 4, Y(v)], [px + pw + 4, Y(v)]], '#ff8fd0', small ? 2 : 3, [6, 5]); if (v) pen.chip(g, '6 mm', px + pw / 2, Y(v) - (small ? 14 : 20), fs, {c: C.plum, W: w}); }
      if (ui.P) {
        const v = shine(s.y, s), col = near(k, .04) ? CON : half(k, .04) ? DES : MID;
        pen.line(g, [[P[0], P[1]], [px + pw, P[1]]], 'rgba(255,255,255,.85)', 1.6, [4, 4]);
        if (v > .1) { g.save(); g.globalAlpha = v * .55; pen.dot(g, ...P, small ? 15 : 24, css(c)); g.restore(); }
        if (ui.k) pen.knob(g, ...P, PLACE, 'y', m.hot || m.hold, small ? 11 : 14);
        else { pen.dot(g, ...P, small ? 7 : 10, '#fff'); pen.dot(g, ...P, small ? 5 : 7, v > .5 ? css(c) : '#10191f'); }
        pen.text(g, 'P', P[0] + (small ? 10 : 18), P[1] - (small ? 15 : 19), fs + 2, {w: 600, c: PLACE});
        const say = near(k, .04) ? '마루끼리 만나요' : half(k, .04) ? '마루와 골이 만나요' : '조금 어긋나 만나요';
        if (m.say) meet(g, h, m, k, T, col);
        else pen.chip(g, say, (bx + sx) / 2, A.y1 - (small ? 16 : 26), fs, {c: col, W: w});
      }
      if (!small && !ui.tri) { pen.text(g, '두 틈', bx, cy + hh + 15, 14, {c: C.soft}); pen.text(g, '앞에서 본 스크린', px + pw / 2, cy + hh + 17, 14, {c: C.soft}); }
    },
  };
  /* 작은 삼각형(틈 사이, 한 파장)과 큰 삼각형(스크린까지, 줄 사이) */
  function triangles(g, w, h, m, G, S, P, r, far) {
    const {small, s, fs} = m, {bx, sx, cy, dp, Y, px, hh} = G, a = S[far], n = r[far], ex = abs(r[0] - r[1]), q = [a[0] + (P[0] - a[0]) / n * ex, a[1] + (P[1] - a[1]) / n * ex], O = [bx, cy], F = [sx, cy];
    pen.area(g, [O, F, P], 'rgba(31,127,76,.17)');
    S.forEach(v => pen.line(g, [v, P], 'rgba(63,84,104,.32)', small ? 1.6 : 2.4));
    pen.line(g, [O, F, P, O], C.green, small ? 2 : 3);
    pen.area(g, [S[0], S[1], q], 'rgba(255,196,60,.85)');
    pen.line(g, [S[0], q, S[1]], '#a86a00', small ? 2 : 3);
    pen.dot(g, ...P, small ? 6 : 9, '#fff');
    pen.dot(g, ...P, small ? 4.2 : 6.4, css(hue(s.lam)));
    const y = cy + dp + (small ? 24 : 40);
    pen.chip(g, small ? '한 파장' : `한 파장 ${trim(s.lam * 1e-6, 4)} mm`, bx + (small ? 8 : 16), y, fs, {al: 'left', c: '#8a5a00', W: w});
    if (small) pen.chip(g, `${num(s.d, 1)} mm`, bx - 7, cy - dp - 19, fs, {al: 'right', c: '#8a5a00', W: w});
    else { pen.span(g, bx - 22, S[0][1], bx - 22, S[1][1], '#a86a00', 2.4, 6); pen.chip(g, `${num(s.d, 1)} mm`, bx - 10, cy - dp - 24, fs, {al: 'right', c: '#8a5a00', W: w}); }
    pen.chip(g, `${num(s.L)} m`, (bx + sx) / 2 + (small ? 14 : 20), cy + (small ? 13 : 20), fs, {c: C.green});
    pen.chip(g, `${num(gapOf(s))} mm`, sx - (small ? 8 : 14), (cy + P[1]) / 2, fs, {al: 'right', c: C.green});
    const z = m.say;
    if (z && h - z.y > 104) {
      const x = z.x, y0 = z.y + 18, W = min(400, z.w), n = W < 350, q0 = n ? 12 : 20, q1 = n ? 44 : 66, line = (k, c, a1, b1) => { pen.area(g, [[x + q0, y0 + k + 26], [x + q1, y0 + k + 26], [x + q1, y0 + k + 6]], c); pen.text(g, a1, x + q1 + (n ? 10 : 16), y0 + k + 17, n ? 14 : 16, {al: 'left', halo: 0}); pen.text(g, b1, x + W - (n ? 12 : 18), y0 + k + 17, n ? 16 : 18, {al: 'right', w: 600, c: C.ink, halo: 0}); };
      pen.box(g, x, y0, W, 84, 12, 'rgba(255,255,255,.92)');
      line(4, 'rgba(255,196,60,.95)', '0.3 mm ÷ 0.0006 mm', '500배');
      line(42, 'rgba(31,127,76,.45)', '2 m ÷ 4 mm', '500배');
    }
  }
  /* 색마다의 줄무늬 네 장 */
  function strips(g, w, h, m) {
    const {small, A, s, fs} = m, x0 = A.x0 + (small ? 10 : 24), x1 = w - (small ? 10 : 30), gap = small ? 9 : 20, W = (x1 - x0 - gap * 3) / 4, H = (A.y1 - A.y0) / 2 - (small ? 18 : 40), cy = A.y0 + (A.y1 - A.y0) / 2 + (small ? 10 : 12), u = H / YM;
    [[650, '빨강 650'], [532, '초록 532'], [450, '파랑 450'], [0, '흰빛']].forEach(([l, t], i) => {
      const x = x0 + i * (W + gap), q = {...s, lam: l}, D = l ? gapOf(q) : 0;
      panel(g, x, cy, W, H, l ? keep(`s${l}|${s.d}|${s.L}`, () => { const c = hue(l); return Array.from({length: ROWS}, (_, j) => glow(c, shine(rowY(j), q))); }) : white(s.d, s.L));
      pen.text(g, small ? t.split(' ')[0] : t + (l ? ' nm' : ''), x + W / 2, cy - H - (small ? 14 : 22), fs, {c: l ? light.dark(E(l)) : C.ink, w: 600});
      if (l) {
        const X = x + W * (small ? .5 : .72);
        pen.span(g, X, cy, X, cy - D * u, '#fff', 2.4, small ? 5 : 7);
        pen.chip(g, `${num(D, 1)}${small ? '' : ' mm'}`, small ? x + W / 2 : X, cy - D * u / 2, fs, {c: light.dark(E(l)), W: w});
      }
    });
    pen.line(g, [[x0 - 8, cy], [x1 + 8, cy]], 'rgba(255,255,255,.55)', 1.4, [5, 5]);
  }

  /* ── 2. 얇은 막: 물 n = 1.33, 두께 nm, 보는 각도 ° ── */
  const NW = 1.33, TOP = 100, BOT = 900, rad = s => s.a * PI / 180, path = s => M.filmPath(s.t, NW, rad(s)), phase = (s, l) => M.filmDelta(s.t, l, 1, NW, 1, rad(s)) / TAU;
  const film = (t, a) => M.spectrumRGB(l => M.twoBeam(M.filmDelta(t, l, 1, NW, 1, a))), seen = s => keep(`f|${s.t}|${s.a}`, () => film(s.t, rad(s)));
  const THREE = [['빨강', 650, '#c62f28'], ['초록', 532, '#2c8a3a'], ['파랑', 450, '#2659d0']];
  const alive = (s, l) => { const f = M.twoBeam(phase(s, l) * TAU); return f > .82 ? 2 : f < .22 ? 0 : 1; };
  const nameOf = c => {
    const hi = max(...c), lo = min(...c), [r, g, b] = c;
    if (hi < 70) return '검정';
    if (hi - lo < 34) return '흰빛';
    const h = ((hi === r ? (g - b) / (hi - lo) : hi === g ? 2 + (b - r) / (hi - lo) : 4 + (r - g) / (hi - lo)) * 60 + 360) % 360;
    return [[12, '빨강'], [42, '주황'], [68, '노랑'], [100, '연두'], [162, '초록'], [198, '청록'], [250, '파랑'], [288, '보라'], [342, '자홍'], [361, '빨강']].find(k => h < k[0])[1];
  };
  const ro = n => (n === '흰빛' ? '흰색으로' : n + (/[두라]$/.test(n) ? '로' : '으로'));
  const verdict = s => {
    const v = THREE.map(([n, l]) => [n, alive(s, l)]), on = v.filter(k => k[1] === 2).map(k => k[0]), off = v.filter(k => !k[1]).map(k => k[0]);
    return on.length && off.length ? `${on.join(', ')}은 살고 ${off.join(', ')}은 지워져요` : on.length ? `${on.join(', ')}이 밝게 남아요` : off.length ? `${off.join(', ')}이 지워져요` : '모두 조금씩 남아요';
  };
  const strip = (g, w, h, m) => {
    const {s, act} = m, A = skin.n[act], n = 96, x0 = 8, W = w - 16, H = min(46, h - 34), y = (h - H) / 2 - 2;
    const L = keep(`p|${act}|${act === 't' ? s.a : s.t}`, () => Array.from({length: n}, (_, i) => { const q = {...s, [act]: mix(A.min, A.max, (i + .5) / n)}; return css(film(q.t, rad(q))); }));
    g.save();
    g.beginPath();
    g.roundRect(x0, y, W, H, 6);
    g.clip();
    L.forEach((c, i) => { g.fillStyle = c; g.fillRect(x0 + W * i / n, y, W / n + .7, H); });
    g.restore();
    const x = x0 + W * clamp((s[act] - A.min) / (A.max - A.min), 0, 1);
    pen.line(g, [[x, y - 5], [x, y + H + 5]], '#fff', 6);
    pen.line(g, [[x, y - 5], [x, y + H + 5]], C.ink, 3);
    pen.text(g, `${A.min}`, x0, y + H + 14, 13, {al: 'left', c: C.soft, halo: 0});
    pen.text(g, `${A.max} ${A.u}`, x0 + W, y + H + 14, 13, {al: 'right', c: C.soft, halo: 0});
  };
  /* 고리에 걸린 막. 아래로 갈수록 두껍다. 가운데 세로줄의 두께가 P 의 두께 */
  const hoop = m => { const {A, small, w} = m, H = A.y1 - A.y0, r = small ? 92 : min(178, H * .41, (w - A.x0) * .23); return {r, x: A.x0 + (small ? 14 : 40) + r, y: A.y0 + H * .5 - (small ? 2 : 6)}; };
  const inside = .93, yOf = (O, t) => O.y + O.r * inside * (2 * (t - TOP) / (BOT - TOP) - 1), tOf = (O, y) => mix(TOP, BOT, clamp(((y - O.y) / (O.r * inside) + 1) / 2, 0, 1));
  let sheet = null;
  const paintFilm = (a, mono) => keep(`film|${a}|${mono}`, () => {
    const N = 132, cv = sheet = sheet || el('canvas'), LUT = Array.from({length: 205}, (_, i) => { const t = 80 + i * 4; if (!mono) return film(t, a); const v = M.twoBeam(M.filmDelta(t, 532, 1, NW, 1, a)); return [30 + 60 * v, 40 + 190 * v, 40 + 50 * v]; });
    cv.width = cv.height = N;
    const g = cv.getContext('2d'), d = g.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i / (N - 1) * 2 - 1, y = j / (N - 1) * 2 - 1, t = mix(TOP, BOT, (y / inside + 1) / 2) + 26 * sin(x * 4.2) * cos(y * 2.6 + x * 1.7) * min(1, abs(x) * 3), c = LUT[clamp(round((t - 80) / 4), 0, 204)], k = 4 * (j * N + i);
      d.data[k] = c[0]; d.data[k + 1] = c[1]; d.data[k + 2] = c[2]; d.data[k + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    return cv;
  });
  const skin = {
    k: '얇은 막', nick: '얇은 막의 색', s: {t: 500, a: 0}, b: {t: 500, a: 0}, act: 't', cols: '1fr 1.15fr 1.4fr',
    n: {
      t: {i: 1, at: [0, 0], n: '막의 두께', u: 'nm', min: 100, max: 900, step: 10, x0: 0, c: PLACE},
      a: {i: 1, at: [0, 1], n: '보는 각도', u: '°', min: 0, max: 70, step: 5, x0: 0, c: WAVE},
      D: {at: [1, .5], n: '뒷면에 다녀오는 길', u: 'nm', c: TWO, f: path, e: s => (s.a ? '비스듬할수록 짧아져요' : `${tint(PLACE, num(s.t) + ' nm')} × 2 × 1.33`)},
      c: {at: [2, .5], n: '눈에 보이는 색', c: C.ink, col: s => ink(seen(s)), f: s => seen(s).reduce((a, b) => a * 256 + b, 0), fmt: (x, s) => nameOf(seen(s)), tag: () => '', e: verdict, pic: strip},
    },
    l: [['t', 'D', '두 배로 다녀와요'], ['a', 'D'], ['D', 'c', '파장마다 다르게 겹쳐요']],
    claim({s}) { return `${s.a ? `${num(s.a)}° 비스듬히 보면` : `두께 ${num(s.t)} nm인 자리는`}<br>${ro(nameOf(seen(s)))} 보여요`; },
    steps: [
      {
        k: '예상', h: '비눗물은 투명한데<br>비누막은 왜 여러 색일까요?', p: '검은 종이 앞에 비누막을 세우고 흰빛을 비췄어요. 물이 흘러내려서 위는 얇고 아래는 두꺼워요.',
        s: {t: 500, a: 0}, show: [], fix: 1, ui: {}, ask: ['비눗물에 색소가 있어서', '빛끼리 겹쳐서', '막이 빛을 꺾어서'],
        a: {
          h: '앞면과 뒷면에서 튕긴<br>두 빛이 겹친 색이에요', show: [], ui: {cut: 1},
          p: ['색소가 있다면 어디나 같은 색이어야 해요. 그런데 두께에 따라 띠처럼 색이 달라요.', '맞아요. 막의 두께에 따라 살아남는 색이 달라서 띠가 생겨요.', '꺾여서 갈라졌다면 무지개 순서로 한 번만 나와야 해요. 그런데 같은 색이 두께를 따라 여러 번 되풀이돼요.'],
        },
      },
      {
        k: '두 번 튕김', h: '앞면에서 한 번,<br>뒷면에서 또 한 번 튕겨요', p: '뒷면에 다녀온 빛은 두께의 두 배를 더 와요. 물속에서는 파장이 1.33분의 1로 짧아져서, 공기 속 길이로 셈하면 1330 nm를 더 온 셈이에요.',
        s: {t: 500, a: 0}, show: ['D'], lit: ['t', 'D'], ui: {cut: 1, dim: 1, P: 1},
      },
      {
        k: '초록빛만', h: '초록빛만 비추면<br>밝은 띠와 어두운 띠가 보여요', p: 'P를 위아래로 끌어 두 빛을 견주어 보세요. 앞면에서 튕긴 빛은 마루와 골이 뒤바뀌어 나와요. 그래서 두께가 거의 0이면 서로 지워져요.',
        s: {t: 500, a: 0}, show: ['D'], lit: ['t', 'D'], ui: {mono: 1, k: 1, P: 1, rows: 1},
      },
      {
        k: '색마다', h: '두께 500 nm에서는<br>초록만 살아남아요', p: '파장이 다르니 같은 길을 다녀와도 만나는 모양이 달라요. 빨강과 파랑은 지워져요. 물 위의 기름 막, 나비 날개의 색도 이렇게 생겨요.',
        s: {t: 500, a: 0}, lit: ['D', 'c'], ui: {P: 1, rows: 3},
      },
      {
        k: '기울이면', h: '비스듬히 보면<br>살아남는 색이 바뀌어요', p: '눈을 끌어 옮겨 보세요. 각도에 따라 두 빛이 어긋난 만큼이 달라져요. 지폐의 숫자에 쓰는 <b>색 변환 잉크</b>가 이 원리라서 복사기로는 흉내 내지 못해요.',
        s: {t: 500, a: 60}, act: 'a', lit: ['a', 'D', 'c'], ui: {note: 1, eye: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => skin.claim(m), p: 'P를 끌거나 아래 막대로 두께와 각도를 바꿔 보세요. 막은 실제보다 아주 두껍게 그렸어요.', s: {t: 420, a: 0}, ui: {P: 1, k: 1, rows: 3, cut: 2}},
      {
        k: '문제', tasks: [
          {
            h: '비눗방울이 자리마다<br>다른 색으로 보이는 까닭은?', p: '물 위에 뜬 기름 막도 마찬가지예요.',
            s: {t: 500, a: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {}, after: {P: 1, rows: 3}, ask: ['자리마다 막의 두께가 달라서', '자리마다 색소의 양이 달라서', '자리마다 빛의 파장이 달라서'], ok: 0,
            yes: '맞았어요. 두께가 달라서예요', yp: '두께가 다르면 뒷면에 다녀오는 길이 달라져요. 그래서 자리마다 밝게 살아남는 색이 달라요.',
            why: ['', '비눗물도 기름도 색이 없어요. 색은 빛이 겹치면서 생겨요.', '어느 자리에나 똑같은 흰빛이 와요. 달라지는 것은 막 쪽이에요.'],
          },
          {
            h: '더 얇은 쪽에서 초록이<br>처음 지워지는 곳을 찾으세요', p: 'P는 초록이 살아남는 500 nm 자리에 있어요. 위로 끌수록 얇아져요.',
            s: {t: 500, a: 0}, show: [], fix: ['a'], ui: {P: 1, k: 1, rows: 1}, btn: '여기예요', ok: m => abs(m.s.t - 400) < 16, after: {rows: 3},
            yes: '찾았어요. 400 nm예요', yp: m => `초록이 지워져서 이 자리는 ${ro(nameOf(seen(m.s)))} 보여요. 다녀오는 길이 1330 nm에서 1064 nm로 줄어 초록빛 반 파장만큼 짧아졌어요.`,
            no: m => (abs(m.s.t - 200) < 16 ? '여기서도 지워지지만 두 번째 자리예요. 500 nm에서 출발해 가장 먼저 만나는 곳을 찾아보세요.' : m.s.t > 505 ? '두꺼운 쪽으로 갔어요. 위로 옮겨 보세요.' : '여기서는 초록이 아직 보여요. 더한 물결이 평평해지는 곳을 찾아보세요.'),
          },
        ],
      },
    ],
    knobs(m) {
      const O = hoop(m), {ui, s} = m, out = [];
      if (ui.k) out.push({id: 'P', x: O.x, y: yOf(O, s.t), r: 38});
      if (ui.eye) { const Q = noteAt(m); out.push({id: 'eye', x: Q.ex, y: Q.ey, r: 40}); }
      return out;
    },
    pull(m, id, x, y) {
      if (id === 'P') m.set({t: round(tOf(hoop(m), y) / 10) * 10}, 't');
      else { const Q = noteAt(m); m.set({a: clamp(round(atan2(x - Q.x, Q.y - y) * 180 / PI / 5) * 5, 0, 70)}, 'a'); }
    },
    tick(m, e) { m.mem.T = (m.mem.T || 0) + e * .7; },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs} = m, T = m.mem.T || 0;
      ground(g, w, h);
      if (ui.note) return note(g, w, h, m, T);
      const O = hoop(m), {r, x, y} = O, big = !ui.cut && !ui.rows, X = big && !small ? x + (w - x) / 2 - r * .55 : big ? w / 2 : x;
      const dx = X - x;
      /* 검은 종이, 고리, 막 */
      pen.box(g, X - r - (small ? 12 : 30), y - r - (small ? 10 : 20), r * 2 + (small ? 24 : 60), r * 2 + (small ? 20 : 40), small ? 8 : 14, '#1d2830');
      g.save();
      g.beginPath();
      g.arc(X, y, r, 0, 7);
      g.clip();
      if (ui.dim) g.globalAlpha = .55;
      g.imageSmoothingEnabled = true;
      g.drawImage(paintFilm(rad(s), ui.mono ? 1 : 0), X - r, y - r, r * 2, r * 2);
      g.globalAlpha = 1;
      const q = g.createLinearGradient(X - r, y - r, X + r, y + r);
      q.addColorStop(0, 'rgba(255,255,255,.3)');
      q.addColorStop(.35, 'rgba(255,255,255,0)');
      g.fillStyle = q;
      g.fillRect(X - r, y - r, r * 2, r * 2);
      g.restore();
      g.beginPath();
      g.arc(X, y, r + (small ? 2 : 3), 0, 7);
      g.strokeStyle = '#b9c4cc';
      g.lineWidth = small ? 5 : 8;
      g.stroke();
      if (!small) { pen.text(g, '얇아요', X, y - r + 20, 15, {c: '#fff', halo: 4, hc: 'rgba(20,30,38,.6)'}); pen.text(g, '두꺼워요', X, y + r - 20, 15, {c: '#fff', halo: 4, hc: 'rgba(20,30,38,.6)'}); }
      if (ui.P) {
        const Y = yOf(O, s.t), c = ui.mono ? [0, 0, 0] : seen(s);
        if (ui.k) pen.knob(g, X, Y, PLACE, 'y', m.hot || m.hold, small ? 11 : 14);
        else { pen.dot(g, X, Y, small ? 9 : 13, '#fff'); pen.dot(g, X, Y, small ? 6 : 9, ui.mono ? '#2c8a3a' : css(c)); }
        pen.chip(g, small ? `${num(s.t)}` : `P ${num(s.t)} nm`, X + dx + (small ? 17 : 24), Y, fs, {al: 'left', c: PLACE});
      }
      const x0 = x + r + (small ? 24 : 56), x1 = w - (small ? 8 : 26);
      if (ui.cut === 2 && !small) { cut(g, m, x0, A.y0 + 4, x1, A.y0 + (A.y1 - A.y0) * .44, T); rows(g, m, x0, A.y0 + (A.y1 - A.y0) * .48, x1, A.y1 - 14, T); }
      else if (ui.rows) rows(g, m, x0, A.y0 + (small ? 0 : 20), x1, A.y1 - (small ? 8 : 26), T);
      else if (ui.cut) cut(g, m, x0, A.y0 + (small ? 4 : 30), x1, A.y1 - (small ? 8 : 40), T);
    },
  };
  /* 옆에서 자른 막: 앞면에서 튕긴 빛과 뒷면에 다녀온 빛 */
  function cut(g, m, x0, y0, x1, y1, T) {
    const {s, small, fs} = m, W = x1 - x0, H = y1 - y0, d = mix(small ? 14 : 20, W * .34, (s.t - TOP) / (BOT - TOP)), fx = x0 + W * (small ? .56 : .6), bx = fx + d, a = max(24, s.a) * PI / 180, aw = Math.asin(sin(a) / NW), low = H < 240;
    pen.box(g, x0, y0, W, H, small ? 8 : 12, 'rgba(255,255,255,.7)');
    pen.box(g, fx, y0 + 4, d, H - 8, 2, 'rgba(120,190,226,.45)');
    pen.line(g, [[fx, y0 + 4], [fx, y1 - 4]], '#5d9cc4', small ? 2 : 3);
    pen.line(g, [[bx, y0 + 4], [bx, y1 - 4]], '#5d9cc4', small ? 2 : 3);
    const L = fx - x0 - (small ? 10 : 20), yq = y0 + H * (low ? .36 : .34), t = Math.tan(a), k = min(1, (yq - y0 - 14) / (L * t || 1)), l = L * k, u = d * Math.tan(aw), y2 = yq + 2 * u, k2 = min(1, (y1 - 14 - y2) / (L * t || 1));
    const white = '#8d8a7c', lw = small ? 2.6 : 4.4;
    pen.arrow(g, fx - l, yq - l * t, fx - 1, yq - 1, white, lw + 1);
    pen.arrow(g, fx, yq, fx - L * k2, yq + L * k2 * t, ONE, lw);
    pen.line(g, [[fx, yq], [bx, yq + u], [fx, y2]], 'rgba(160,58,148,.75)', lw);
    pen.arrow(g, fx, y2, fx - L * k2, y2 + L * k2 * t, TWO, lw);
    const p = (T * .55) % 1, seg = [[fx, yq], [bx, yq + u], [fx, y2]], z = p < .5 ? [mix(seg[0][0], seg[1][0], p * 2), mix(seg[0][1], seg[1][1], p * 2)] : [mix(seg[1][0], seg[2][0], p * 2 - 1), mix(seg[1][1], seg[2][1], p * 2 - 1)];
    pen.dot(g, ...z, small ? 4 : 6.5, TWO);
    pen.span(g, fx, y1 - (small ? 26 : 34), bx, y1 - (small ? 26 : 34), PLACE, 2, 5);
    pen.chip(g, `${num(s.t)} nm`, (fx + bx) / 2, y1 - (small ? 13 : 16), small ? 13 : 15, {c: PLACE});
    if (!low || !small) { pen.text(g, '앞면', fx - 6, y0 + 15, small ? 13 : 15, {al: 'right', c: C.soft}); pen.text(g, '뒷면', bx + 6, y0 + 15, small ? 13 : 15, {al: 'left', c: C.soft}); }
    if (!small && !low) { pen.text(g, '앞면에서 튕긴 빛', x0 + 14, y1 - 42, 14, {al: 'left', c: ONE, w: 600, halo: 0}); pen.text(g, '뒷면에 다녀온 빛', x0 + 14, y1 - 19, 14, {al: 'left', c: TWO, w: 600, halo: 0}); }
  }
  /* 색마다 두 빛이 겹치는 모습 */
  function rows(g, m, x0, y0, x1, y1, T) {
    const {s, ui, small} = m, L = ui.rows === 1 ? [THREE[1]] : THREE, n = L.length, H = (y1 - y0 - (n - 1) * (small ? 5 : 10)) / n;
    const tight = small || (n > 1 && x1 - x0 < 290), tall = min(H, small ? 150 : 230), top = y0 + (n === 1 ? (H - tall) / 2 : 0);
    L.forEach(([t, l, c], i) => {
      const y = top + i * (H + (small ? 5 : 10)), h = n === 1 ? tall : H, p = phase(s, l), one = n === 1 || (!small && h > 96), a = min(h * (n === 1 ? .085 : one ? .125 : .17), small ? 14 : 22), z = alive(s, l), W = x1 - x0;
      pen.box(g, x0, y, W, h, small ? 7 : 11, 'rgba(255,255,255,.88)');
      const xa = x0 + (small ? (n === 1 ? 12 : 42) : n === 1 ? 24 : tight ? 56 : 72), xb = x1 - (small ? 8 : n === 1 ? 24 : tight ? 14 : 128), cy = y + h / 2, f1 = u => a * sin(TAU * (u * (l === 450 ? 3.55 : l === 532 ? 3 : 2.46) - T)), f2 = u => a * sin(TAU * (u * (l === 450 ? 3.55 : l === 532 ? 3 : 2.46) - T - p));
      const ya = n === 1 ? y + h * .27 : one ? y + h * .24 : cy, yb = one ? y + h * .68 : cy;
      if (n === 1) { pen.text(g, small ? '두 빛' : '앞면에서 튕긴 빛과 뒷면에 다녀온 빛', xa, y + (small ? 12 : 18), small ? 13 : 15, {al: 'left', c: C.soft, halo: 0}); }
      waveLine(g, xa, xb, ya, f1, ONE, small ? 1.6 : 2.2, n === 1 ? 0 : [5, 4]);
      waveLine(g, xa, xb, ya, f2, TWO, small ? 1.6 : 2.2, [5, 4]);
      waveLine(g, xa, xb, yb, u => (f1(u) + f2(u)) * (one ? .92 : 1), c, small ? 3 : 4.6);
      const say = ['지워져요', '조금 남아요', '밝게 남아요'][z];
      if (n === 1) { pen.text(g, '더한 빛', xa, y + h * .44, small ? 13 : 15, {al: 'left', c: C.soft, halo: 3, hc: '#fff'}); pen.chip(g, `초록은 ${say}`, x0 + W / 2, y + h - (small ? 13 : 18), small ? 13.5 : 16, {c: z ? c : DES}); }
      else if (tight) { const X = x0 + (small ? 21 : 29), q = small ? 1 : 1.2; pen.text(g, t, X, cy - 8 * q, 13 * q, {c, w: 600, halo: 0}); pen.text(g, ['×', '△', '○'][z], X, cy + 10 * q, 16 * q, {c: z ? c : DES, w: 600, halo: 0}); }
      else { pen.text(g, t, x0 + 36, cy - 9, 17, {c, w: 600, halo: 0}); pen.text(g, `${l} nm`, x0 + 36, cy + 11, 13, {c: C.soft, halo: 0}); pen.text(g, say, x1 - 64, cy, 16, {c: z ? c : DES, w: 600, halo: 0}); }
    });
  }
  /* 각도에 따라 색이 바뀌는 잉크 */
  function noteAt(m) {
    const {A, w, small, s} = m, H = A.y1 - A.y0, k = small ? 1 : min(1, (w - A.x0) / 860), L = small ? 112 : 224 * k, x = w - (small ? 162 : 330 * k), y = A.y1 - (small ? 48 : 104), a = rad(s);
    return {x, y, k, L: min(L, H * .74), ex: x + sin(a) * min(L, H * .74), ey: y - cos(a) * min(L, H * .74)};
  }
  function note(g, w, h, m, T) {
    const {s, small, A, fs} = m, Q = noteAt(m), a = rad(s), c = css(seen(s)), H = A.y1 - A.y0;
    /* 눈에 보이는 지폐 */
    const cx = A.x0 + (small ? 92 : 200 * Q.k), cy = A.y0 + H * .46, W = small ? 164 : 320 * Q.k, K = (small ? 86 : 168 * Q.k) * max(.34, cos(a)), sl = (small ? 13 : 26) * sin(a);
    const quad = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [cx + (u - .5) * (W - sl * 2 * (1 - v)), cy + (v - .5) * K]);
    pen.area(g, quad(0, 0, 1, 1).map(p => [p[0] + 4, p[1] + 7]), 'rgba(40,60,80,.18)');
    pen.area(g, quad(0, 0, 1, 1), '#f3ead2');
    pen.line(g, [...quad(.03, .06, .97, .94), quad(.03, .06, .97, .94)[0]], '#b79c62', small ? 1.4 : 2.4);
    for (let i = 0; i < 7; i++) pen.line(g, Array.from({length: 41}, (_, j) => { const u = .06 + .42 * j / 40, v = .5 + .3 * sin(j / 40 * TAU + i * .45) * (1 - i * .09); return [cx + (u - .5) * (W - sl * 2 * (1 - v)), cy + (v - .5) * K]; }), 'rgba(150,120,60,.4)', small ? .8 : 1.3);
    pen.area(g, quad(.54, .2, .95, .52), 'rgba(183,156,98,.22)');
    g.save();
    g.translate(cx + W * .245, cy + K * .24);
    g.scale(1, max(.34, cos(a)));
    g.font = pen.F(small ? 34 : 66 * Q.k, 700);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = small ? 1.6 : 3;
    g.strokeStyle = 'rgba(60,50,30,.55)';
    g.strokeText('100', 0, 0);
    g.fillStyle = c;
    g.fillText('100', 0, 0);
    g.restore();
    pen.chip(g, small ? nameOf(seen(s)) : `숫자가 ${ro(nameOf(seen(s)))} 보여요`, cx, cy + (small ? 64 : 124), fs + 1, {c: ink(seen(s))});
    /* 옆에서 본 모습: 종이와 눈 */
    const {x, y, L, ex, ey} = Q;
    pen.box(g, x - (small ? 26 : 60 * Q.k), y, small ? 172 : 350 * Q.k, small ? 6 : 11, 3, '#d8c48f');
    pen.box(g, x - (small ? 14 : 30), y - (small ? 5 : 9), small ? 28 : 60, small ? 5 : 9, 2, c);
    pen.line(g, [[x, y], [x, y - L - (small ? 4 : 10)]], 'rgba(63,84,104,.5)', 1.5, [5, 5]);
    g.beginPath();
    g.arc(x, y, L, -PI / 2, -PI / 2 + 70 * PI / 180);
    g.strokeStyle = 'rgba(31,105,180,.28)';
    g.lineWidth = small ? 3 : 5;
    g.stroke();
    if (s.a > 4) {
      g.beginPath();
      g.arc(x, y, L * .36, -PI / 2, -PI / 2 + a);
      g.strokeStyle = WAVE;
      g.lineWidth = small ? 2.5 : 4;
      g.stroke();
      const q = a / 2;
      pen.text(g, `${num(s.a)}°`, x + sin(q) * L * .55, y - cos(q) * L * .55, fs + 1, {c: WAVE, w: 600});
    }
    pen.arrow(g, x + sin(a) * 14, y - (small ? 6 : 10) - cos(a) * 14, ex - sin(a) * (small ? 20 : 34), ey + cos(a) * (small ? 20 : 34), c, small ? 3.5 : 6);
    /* 눈 */
    g.save();
    g.translate(ex, ey);
    g.rotate(a);
    const z = (small ? .6 : 1) * (m.hot || m.hold ? 1.1 : 1);
    g.scale(z, z);
    pen.dot(g, 0, 0, 29, '#fff');
    g.strokeStyle = WAVE;
    g.lineWidth = 3.4;
    g.stroke();
    pen.area(g, [...Array.from({length: 17}, (_, i) => [-19 + 38 * i / 16, -11 * sin(PI * i / 16)]), ...Array.from({length: 17}, (_, i) => [19 - 38 * i / 16, 11 * sin(PI * i / 16)])], '#f7fbff');
    pen.line(g, [...Array.from({length: 17}, (_, i) => [-19 + 38 * i / 16, -11 * sin(PI * i / 16)]), ...Array.from({length: 17}, (_, i) => [19 - 38 * i / 16, 11 * sin(PI * i / 16)])], C.ink, 2);
    pen.dot(g, 0, 1, 8.5, '#5b7f9d');
    pen.dot(g, 0, 1, 4.4, '#1b2730');
    g.restore();
  }

  /* ── 3. 지우기와 키우기: 장치마다 두 파동이 어긋난 만큼을 맞춘다 ── */
  const WHO = ['헤드폰', '안경', '결석', '기타'], R1 = abs(M.refl(1, 1.38)), WEAK = abs(M.refl(1.38, 1.5)) / R1, coat = s => s.off * 552 / (2 * 1.38), back = s => M.reflectance(coat(s), 552, 1, 1.38, 1.5) * 100;
  const second = s => (s.who === 1 ? WEAK : 1), tall = s => { const q = second(s), f = TAU * s.off; return hypot(1 + q * cos(f), q * sin(f)); };
  const kindOf = s => (half(s.off, .06) ? 'des' : near(s.off, .06) ? 'con' : 'mid'), colOf = s => ({con: CON, des: DES, mid: MID})[kindOf(s)];
  const LANE = [['비행기 소음', '헤드폰이 낸 소리', '귀에 들리는 소리'], ['막 앞면에서 튕긴 빛', '막 뒷면에서 튕긴 빛', '눈에 들어오는 반사'], ['왼쪽에서 온 초음파', '오른쪽에서 온 초음파', '결석에서 만난 초음파'], ['새로 보낸 물결', '되돌아온 물결', '줄의 떨림']];
  const use = {
    k: '쓰임새', nick: '지우고 키우는 장치', s: {off: 0, who: 0}, b: {off: 0}, act: 'off', cols: '1fr 1.2fr 1.3fr',
    n: {
      off: {i: 1, at: [0, .5], n: '두 파동이 어긋난 만큼', u: '파장', d: 2, min: 0, max: 1, step: .05, c: TWO, tag: () => ''},
      h: {at: [1, .5], n: '더한 파동의 높이', u: '배', d: 1, c: CON, col: colOf, f: tall, lo: () => 0, hi: () => 2.2, tag: s => ({con: '보강 간섭', des: '상쇄 간섭', mid: ''})[kindOf(s)], e: s => ({con: '마루와 마루가 만나요', des: s.who === 1 ? '반대로 만나지만 세기가 달라요' : '마루와 골이 만나요', mid: '조금 어긋나 만나요'})[kindOf(s)]},
      job: {
        at: [2, .5], n: s => ['귀에 들리는 소음', '반사되는 빛', '결석에 닿는 세기', '기타 소리의 세기'][s.who], un: s => ['%', '%', '배', '배'][s.who], c: C.green, tag: () => '',
        f: s => (s.who === 1 ? back(s) : tall(s) ** 2 * (s.who ? 1 : 100)), fmt: (x, s) => num(x, s.who ? 1 : 0), lo: () => 0, hi: s => (s.who === 1 ? 4.8 : s.who ? 4.4 : 440),
        e: s => [() => '소음만 들릴 때가 100 %', () => `막 ${num(coat(s))} nm, 통과하는 빛 ${num(100 - back(s), 1)} %`, () => (tall(s) > 1.9 ? '결석이 깨져요' : '결석이 그대로예요'), () => (tall(s) > 1.9 ? '크고 또렷하게 울려요' : tall(s) < .4 ? '울리지 않아요' : '작게 울려요')][s.who](),
      },
    },
    l: [['off', 'h', '마루가 무엇과 만나는지'], ['h', 'job', '그래서']],
    claim({s}) {
      const k = kindOf(s);
      return [
        {des: '반 파장 어긋나서<br>소음이 사라졌어요', con: '마루끼리 만나서<br>소음이 더 커졌어요', mid: '소음이 덜 지워졌어요.<br>반 파장에 맞춰 보세요'},
        {des: `막이 ${num(coat(s))} nm라서<br>반사가 가장 적어요`, con: `막이 ${num(coat(s))} nm면<br>${s.off < .5 ? '막이 없는 것과 같아요' : '막이 없을 때와 똑같이 반사돼요'}`, mid: `막이 ${num(coat(s))} nm면<br>${num(back(s), 1)} %가 반사돼요`},
        {des: '결석에서 서로 지워져서<br>아무 일도 없어요', con: '결석에서 마루끼리 만나<br>결석이 깨져요', mid: '조금 어긋나서<br>결석을 깨기에는 모자라요'},
        {des: '되돌아온 물결이 지워서<br>소리가 나지 않아요', con: '되돌아온 물결이 힘을 보태<br>크게 울려요', mid: '조금 어긋나서<br>소리가 작아요'},
      ][s.who][k];
    },
    enter(m, st) {
      m.mem.calm = 0;
      m.used = false;
      /* 장치는 중간값이 없으니 곧바로 바꾼다 */
      if (m.tw) delete m.tw.a.who;
      if (st.s) m.s.who = st.s.who;
    },
    steps: [
      {
        k: '소음', h: '소리를 하나 더 보태서<br>소음을 지워 보세요', p: '파란 물결은 비행기 소음, 보라 물결은 헤드폰이 만든 소리예요. 보라 물결을 옆으로 끌어서 귀에 들리는 소리를 가장 작게 만들어 보세요.',
        s: {off: 0, who: 0}, show: [], ui: {k: 1, hint: 1}, need: m => m.mem.calm > .4,
        a: {h: '반 파장 어긋나게 하면<br>소음이 사라져요', p: '두 소리가 모두 귀에 닿지만 언제나 반대라서 더하면 0이에요. 이 헤드폰은 마이크로 소음을 듣고 거꾸로 된 소리를 내요. 자동차와 비행기 안을 조용하게 하는 데도 써요.', ui: {k: 1}},
      },
      {
        k: '안경', h: '안경에 막을 한 겹 입히면<br>반사가 줄어요', p: '막의 두께를 100 nm로 맞추면 두 반사광이 반 파장 어긋나요. 반사가 4 %에서 1.4 %로 줄고, 줄어든 만큼 더 통과해요. 이것이 <b>무반사 코팅</b>이에요.',
        s: {off: .5, who: 1}, ui: {},
      },
      {
        k: '두꺼운 막', h: '막을 두 배로 두껍게 하면<br>다시 그대로 반사돼요', p: '200 nm면 꼭 한 파장이 어긋나서 다시 마루끼리 만나요. 막이 있기만 하면 되는 것이 아니라 두께가 맞아야 해요.',
        s: {off: 1, who: 1}, b: {off: .5}, ui: {},
      },
      {
        k: '결석', h: '여러 방향의 초음파가<br>결석에서만 만나게 해요', p: '하나하나는 약해서 몸을 그냥 지나가요. 결석에서는 마루끼리 만나 아주 세져서, 다른 곳은 덜 다치고 결석만 깨져요.',
        s: {off: 0, who: 2}, ui: {},
      },
      {
        k: '악기', h: '악기는 되돌아온 물결을<br>꼭 맞게 겹쳐서 키워요', p: '줄 끝에서 되돌아온 물결이 새 물결과 맞아떨어지는 소리만 크고 또렷하게 남아요. 피리 속 공기 기둥과 기타의 울림통도 이렇게 소리를 키워요.',
        s: {off: 0, who: 3}, ui: {},
      },
      {k: '바꿔 보기', free: 1, h: m => use.claim(m), p: '장치를 고르고, 보라 물결을 끌어서 어긋난 만큼을 바꿔 보세요. 어떤 장치는 지워야 하고, 어떤 장치는 키워야 해요.', s: {off: .3, who: 0}, ui: {k: 1, pick: 1}},
      {
        k: '문제', tasks: [
          {
            h: '지우는 간섭을 쓰는 것끼리<br>짝지은 것은 무엇일까요?', p: '나머지 셋은 물결을 키워서 써요.',
            s: {off: .3, who: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {cards: 1}, after: {cards: 2}, ok: 3,
            ask: ['결석 깨기, 악기', '색 변환 잉크, 안경 코팅', '헤드폰, 결석 깨기', '헤드폰, 안경 코팅', '악기, 색 변환 잉크'],
            yes: '맞았어요. 둘 다 반 파장<br>어긋나게 만들어요', yp: '헤드폰은 소음을, 안경 코팅은 반사된 빛을 지워요. 결석 깨기와 악기, 색 변환 잉크는 마루끼리 만나게 해서 키워요.',
            why: ['둘 다 마루끼리 만나게 해서 세게 만들어요.', '색 변환 잉크는 각도마다 어떤 색을 밝게 키우는지가 달라져요.', '결석에서는 초음파가 세져야 할까요, 약해져야 할까요?', '', '악기 소리는 커져야 하고, 잉크는 한 색이 밝아져야 해요.'],
          },
          {
            h: '코팅한 안경에 비친 빛이<br>보랏빛을 띠는 까닭은?', p: '막의 두께는 초록빛에 맞춘 100 nm예요.',
            s: {off: .5, who: 1}, show: [], keep: 1, lit: [], fix: 1, ui: {}, after: {tint: 1}, ok: 1, ask: ['막에 보라색을 칠해서', '빨강과 파랑이 덜 지워져서', '보랏빛만 막을 통과해서'],
            yes: '맞았어요. 초록이 가장 많이 지워져요', yp: '색마다 파장이 달라서 막 하나로 모두 지울 수는 없어요. 덜 지워진 빨강과 파랑이 섞여 보랏빛으로 보여요.',
            why: ['막은 투명해요. 색마다 얼마나 지워지는지를 떠올려 보세요.', '', '안경에 비친 빛은 통과한 빛이 아니라 튕겨 나온 빛이에요.'],
          },
          {
            h: '초음파를 맞춰서<br>결석을 깨 보세요', p: '지금은 두 초음파가 0.4파장 어긋나 있어요. 막대나 보라 물결을 움직인 다음 쏘아 보세요.',
            s: {off: .4, who: 2}, show: [], ui: {k: 1, calm: 1}, btn: '초음파 쏘기', ok: m => tall(m.s) > 1.95, after: {calm: 0},
            yes: '결석이 깨졌어요.<br>마루와 마루가 만났어요', yp: '어긋난 만큼이 0이면 두 배 높이로 겹쳐서 세기가 네 배가 돼요. 한 파장 꼭 어긋나도 마루끼리 만나니 똑같아요.',
            no: m => `${num(m.s.off, 2)}파장 어긋나서 높이가 ${num(tall(m.s), 1)}배밖에 안 돼요. 마루와 마루가 만나게 맞춰 보세요.`,
          },
        ],
      },
    ],
    knobs(m) {
      const {ui, s} = m, G = lanes(m), out = [];
      if (ui.k) out.push({id: 'w', x: G.kx + s.off * G.lam, y: G.y2, r: 40});
      if (ui.pick) picks(m).forEach((k, i) => out.push({id: 'q' + i, ...k}));
      return out;
    },
    grab(m, id) { m.ui.hint = 0; if (id[0] === 'q') { m.s.who = +id[1]; m.dirty = true; } },
    pull(m, id, x) { if (id === 'w') { const G = lanes(m); m.set({off: clamp(round((x - G.kx) / G.lam * 20) / 20, 0, 1)}, 'off'); } },
    tick(m, e) { const q = m.mem; q.T = (q.T || 0) + e * .55; q.calm = m.used && !m.hold && tall(m.s) < .4 ? (q.calm || 0) + e : 0; },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs} = m, T = m.mem.T || 0;
      ground(g, w, h);
      if (ui.cards) return cards(g, w, h, m);
      const G = lanes(m), k = kindOf(s), c = colOf(s), q = second(s), P = G.pic;
      g.save();
      device(g, s.who, P.x, P.y, P.z, {T, s, tall: ui.calm ? 1 : tall(s), k: ui.calm ? 'mid' : k, small, label: !small, tint: ui.tint});
      g.restore();
      pen.box(g, G.x0 - (small ? 8 : 18), G.top, G.x1 - G.x0 + (small ? 14 : 34), G.bot - G.top, small ? 8 : 12, 'rgba(255,255,255,.86)');
      const f = (v, a) => u => G.a * a * sin(TAU * (u * 2.5 - T - v)), W = small ? 2.4 : 3.8, one = f(0, 1), two = f(s.off, q);
      LANE[s.who].forEach((t, i) => pen.text(g, t, G.x0, [G.y1 - G.a, G.y2 - G.a, G.y3 - G.a * 2][i] - (small ? 9 : 14), small ? 13 : 15, {al: 'left', c: [ONE, TWO, c][i], w: 600, halo: 3, hc: '#fff'}));
      for (const y of [G.y1, G.y2, G.y3]) pen.line(g, [[G.x0, y], [G.x1, y]], '#dbe3e9', 1.4);
      waveLine(g, G.x0, G.x1, G.y1, one, ONE, W);
      waveLine(g, G.x0, G.x1, G.y2, two, TWO, W);
      waveLine(g, G.x0, G.x1, G.y3, u => one(u) + two(u), c, W + (small ? 1 : 2));
      /* 어긋난 만큼 */
      const kx = G.kx + s.off * G.lam;
      if (ui.k) {
        pen.line(g, [[G.kx, G.y2 - G.a * 1.1], [G.kx, G.y2 + G.a * 1.1]], 'rgba(63,84,104,.6)', 1.6, [4, 3]);
        if (s.off > .02) pen.line(g, [[G.kx, G.y2], [kx, G.y2]], 'rgba(160,58,148,.55)', small ? 5 : 8);
        pen.knob(g, kx, G.y2, TWO, 'x', m.hot === 'w' || m.hold === 'w', small ? 12 : 15);
        if (ui.hint) pen.chip(g, '옆으로 끌어 보세요', kx + (small ? 18 : 26), G.y2, fs, {al: 'left', c: TWO, W: w});
      }
      if (ui.pick) picks(m).forEach((b, i) => {
        const on = s.who === i;
        pen.box(g, b.x - b.w + 1.5, b.y - b.h, b.w * 2 - 3, b.h * 2, 8, on ? C.ink : '#fff');
        pen.text(g, WHO[i], b.x, b.y + .5, small ? 13 : 15, {c: on ? '#fff' : C.ink, w: 600, halo: 0});
      });
    },
  };
  function lanes(m) {
    const {w, A, small, ui} = m, H = A.y1 - A.y0, pk = ui.pick ? (small ? 31 : 44) : 0, top = A.y0 + (small ? 0 : 10) + pk, bot = A.y1 - (small ? 8 : 24), S = bot - top, x0 = A.x0 + (small ? 146 : (w - A.x0) * .46), x1 = w - (small ? 16 : 46), lam = (x1 - x0) / 2.5, a = S * (small ? .068 : .062);
    return {x0, x1, top, bot, lam, a, y1: top + S * .215, y2: top + S * .5, y3: top + S * .83, kx: x0 + lam * .75, pic: {x: A.x0 + (small ? 66 : (w - A.x0) * .215), y: A.y0 + pk * .6 + H * .5, z: small ? .42 : min(1, (w - A.x0) / 800)}, H};
  }
  function picks(m) {
    const {w, A, small} = m, W = small ? min(46, (w - 16) / 8) : 48, x0 = w - (small ? 8 : 28) - W * 8, y = A.y0 + (small ? 13 : 24);
    return WHO.map((_, i) => ({x: x0 + W * (2 * i + 1), y, w: W, h: small ? 14 : 18}));
  }
  /* 장치 그림. 가운데가 (x, y), 크기 300×360 을 z 배 */
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const arcs = (g, x, y, r0, dr, n, a, b, c, W, T, k) => { for (let i = 0; i < n; i++) { const q = (i + ((T % 1) + 1) % 1) / n; g.beginPath(); g.arc(x, y, r0 + dr * q, a, b); g.strokeStyle = c; g.globalAlpha = clamp((1 - q) * k, 0, 1); g.lineWidth = W; g.stroke(); } g.globalAlpha = 1; };
  function device(g, who, x, y, z, o) {
    g.save();
    g.translate(x, y);
    g.scale(z, z);
    [phones, glasses, stone, guitar][who](g, o);
    g.restore();
  }
  function phones(g, o) {
    const {T = 0, tall: v = 1} = o, loud = min(1, v / 1.4);
    /* 비행기와 소음 */
    g.save();
    g.translate(-92, -146);
    g.rotate(-.12);
    oval(g, 0, 0, 46, 9.5, '#e9eef2');
    pen.area(g, [[-44, -2], [-54, -25], [-41, -25], [-27, -6]], '#2f6db5');
    pen.area(g, [[-6, 2], [-24, 24], [-11, 24], [16, 3]], '#b9c6d0');
    pen.line(g, [[-20, -3.4], [26, -3.4]], '#6b8294', 3, [4, 4]);
    g.restore();
    arcs(g, -92, -140, 26, 120, 4, .25, 1.15, ONE, 5, T * 2, 1);
    /* 어깨 · 목 · 머리 */
    pen.area(g, [[-112, 182], [-100, 128], [-52, 104], [52, 104], [100, 128], [112, 182]], '#3f7fb8');
    pen.box(g, -24, 62, 48, 56, 16, '#dfb08a');
    oval(g, 0, -34, 78, 82, '#4b3a30');
    oval(g, 0, 8, 66, 76, SKIN);
    pen.area(g, [[-66, -4], [-58, -46], [-20, -62], [30, -60], [60, -40], [66, -2], [50, -26], [8, -36], [-34, -28]], '#4b3a30');
    /* 표정: 조용하면 눈을 감고 웃는다 */
    for (const d of [-1, 1]) {
      if (loud < .5) pen.line(g, Array.from({length: 9}, (_, i) => [d * 27 + (i / 8 - .5) * 24, 8 + 5 * sin(PI * i / 8)]), '#3a2d25', 4);
      else { oval(g, d * 27, 8, 5.4, 7, '#3a2d25'); pen.line(g, [[d * 15, -12], [d * 38, -17 + 3 * d * 0]], '#4b3a30', 4); }
      oval(g, d * 40, 28, 10, 6, 'rgba(232,130,110,.35)');
    }
    pen.line(g, Array.from({length: 11}, (_, i) => [(i / 10 - .5) * (loud < .5 ? 34 : 22), 46 + (loud < .5 ? 9 : -5) * sin(PI * i / 10)]), '#a8513f', 4.4);
    /* 헤드폰 */
    g.beginPath();
    g.arc(0, -8, 86, PI * 1.03, PI * 1.97);
    g.strokeStyle = '#2b3742';
    g.lineWidth = 13;
    g.stroke();
    for (const d of [-1, 1]) { pen.box(g, d * 80 - 18, -26, 36, 66, 15, '#2b3742'); pen.box(g, d * 70 - 9, -20, 18, 54, 9, TWO); }
    pen.dot(g, -86, -12, 5, '#fff');
    arcs(g, -76, 8, 8, 34, 2, -.7, .7, TWO, 4.5, T * 2, .9);
    arcs(g, 76, 8, 8, 34, 2, PI - .7, PI + .7, TWO, 4.5, T * 2, .9);
  }
  function glasses(g, o) {
    const {s = {off: .5}, label, small, tint: deep} = o, t = coat(s), R0 = M.reflectance(0, 552, 1, 1.38, 1.5), sat = c => { const a = (c[0] + c[1] + c[2]) / 3; return c.map(v => clamp(a + (v - a) * (deep ? 4.2 : 2.6), 0, 255)); };
    const glare = keep(`g|${t.toFixed(1)}|${deep}`, () => { const c = M.spectrumRGB(l => M.reflectance(t, l, 1, 1.38, 1.5) / R0), k = max(...c) / 255; return [sat(c.map(v => v / (k || 1))), M.reflectance(t, 552, 1, 1.38, 1.5) / R0]; });
    pen.line(g, [[-30, -6], [-14, -18], [14, -18], [30, -6]], '#3a4651', 11);
    for (const d of [-1, 1]) {
      const X = d * 88, r = 66;
      pen.line(g, [[X + d * 62, -14], [X + d * 78, -30]], '#3a4651', 11);
      g.save();
      g.beginPath();
      g.arc(X, 0, r, 0, 7);
      g.clip();
      g.fillStyle = SKIN;
      g.fillRect(X - r, -r, r * 2, r * 2);
      pen.line(g, Array.from({length: 13}, (_, i) => [X + (i / 12 - .5) * 82, -34 - 9 * sin(PI * i / 12)]), '#4b3a30', 9);
      const lid = z => Array.from({length: 17}, (_, i) => [X - 36 + 72 * i / 16, 6 - z * 21 * sin(PI * i / 16)]);
      pen.area(g, [...lid(1), ...lid(-1).reverse()], '#fff');
      pen.dot(g, X, 5, 16, '#6b4a33');
      pen.dot(g, X, 5, 7.6, '#1c1410');
      pen.dot(g, X + 6, -1, 3.6, '#fff');
      pen.line(g, lid(1), '#3a2d25', 4.5);
      /* 비친 창문 */
      const [c, a] = d < 0 ? [[255, 255, 255], 1] : glare, k = .92 * a ** .8;
      for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const u = X - 46 + p * 40 + q * 7, v = -42 + q * 38; pen.area(g, [[u, v], [u + 34, v - 4], [u + 40, v + 30], [u + 6, v + 34]], css(c, k.toFixed(3))); }
      g.fillStyle = css(c, (.26 * a).toFixed(3));
      g.fillRect(X - r, -r, r * 2, r * 2);
      g.restore();
      g.beginPath();
      g.arc(X, 0, r, 0, 7);
      g.strokeStyle = '#3a4651';
      g.lineWidth = 10;
      g.stroke();
      const p = small ? 30 : 17, L = d < 0 ? ['막 없음', '4.0 %'] : [`막 ${num(t)} nm`, `${num(glare[1] * R0 * 100, 1)} %`];
      if (label || small) { pen.text(g, L[0], X, 92 + (small ? 8 : 0), p, {c: C.soft}); pen.text(g, small ? L[1] : L[1] + ' 반사', X, 116 + (small ? 20 : 0), p + 1, {w: 600, c: d < 0 ? C.ink : colOf(s)}); }
    }
  }
  function stone(g, o) {
    const {T = 0, s = {off: 0}, k = 'con', label} = o;
    if (o.small) { g.translate(42, -8); g.scale(.76, .76); }
    /* 몸을 가로로 자른 모습 */
    oval(g, 0, -10, 150, 118, '#d9a57d');
    oval(g, 0, -10, 141, 109, '#f3d3b5');
    oval(g, 0, 58, 20, 18, '#efe6d6');
    pen.dot(g, 0, 58, 8, '#d8c9ae');
    oval(g, 62, 14, 30, 42, '#c98a78', .3);
    /* 콩팥과 결석 */
    oval(g, -56, -14, 46, 62, '#b5604f', -.18);
    oval(g, -30, -8, 22, 28, '#f3d3b5', -.18);
    oval(g, -58, -14, 27, 38, '#d98d78', -.18);
    const F = [-58, -12], hit = k === 'con';
    for (let i = 0; i < 6; i++) {
      const a = PI * .5 + (i - 2.5) * .34 + .35, X = F[0] + cos(a) * 182, Y = F[1] + sin(a) * 176, c = i % 2 ? TWO : ONE;
      if (Y > 40 || X < -150) {
        g.save();
        g.translate(X, Y);
        g.rotate(a - PI / 2);
        pen.box(g, -19, -3, 38, 24, 7, '#46525d');
        pen.box(g, -15, -9, 30, 9, 3, c);
        g.restore();
      }
      for (let j = 0; j < 4; j++) {
        const q = ((j + T * 1.6 + (i % 2 ? -(s.off || 0) : 0)) / 4 % 1 + 1) % 1, r = 160 * (1 - q) + 6;
        g.beginPath();
        g.arc(F[0], F[1], r, a - .13, a + .13);
        g.strokeStyle = c;
        g.globalAlpha = .28 + .6 * q;
        g.lineWidth = 4.4;
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    if (hit) { const q = (sin(T * TAU * 1.6) + 1) / 2; pen.dot(g, ...F, 30 + 6 * q, 'rgba(255,196,60,.5)'); }
    const P = [[-13, -8], [-3, -15], [10, -11], [15, 2], [7, 13], [-8, 12], [-15, 3]].map(p => [F[0] + p[0], F[1] + p[1]]);
    if (hit) for (const [u, v, r] of [[-11, -8, 8], [8, -10, 9], [-9, 9, 8], [10, 8, 9]]) { pen.area(g, [[F[0] + u - r, F[1] + v], [F[0] + u, F[1] + v - r], [F[0] + u + r, F[1] + v - 1], [F[0] + u + 2, F[1] + v + r]], '#6b6a62'); }
    else { pen.area(g, P, '#6b6a62'); pen.area(g, P.slice(0, 4), '#8d8b80'); }
    if (label) { pen.line(g, [[F[0] + 12, F[1] - 14], [-6, -96]], '#6b6a62', 2); pen.chip(g, '결석', 4, -104, 16, {al: 'left', c: C.ink}); pen.text(g, '초음파 장치', -30, 200, 15, {c: C.soft}); }
  }
  function guitar(g, o) {
    const {T = 0, tall: v = 2} = o, wood = '#d9944a';
    g.save();
    g.translate(-22, 18);
    g.scale(.84, .84);
    g.rotate(-.5);
    pen.box(g, 26, -13, 158, 26, 3, '#5b3a22');
    for (let i = 0; i < 9; i++) pen.line(g, [[48 + i * 15.5, -12], [48 + i * 15.5, 12]], '#c9b79a', 2);
    pen.box(g, 178, -19, 44, 38, 7, '#7a4d2c');
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) pen.dot(g, 188 + i * 12, d * 23, 5, '#d7dde2');
    for (const [k, c] of [[7, '#8a5526'], [0, wood]]) { oval(g, -66, 0, 84 + k, 90 + k, c); oval(g, 22, 0, 60 + k, 68 + k, c); pen.box(g, -46, -62 - k, 66, 124 + k * 2, 12, c); }
    pen.dot(g, 2, 0, 31, '#8a5526');
    pen.dot(g, 2, 0, 26, '#3a2415');
    pen.box(g, -106, -28, 13, 56, 4, '#5b3a22');
    /* 줄의 떨림: 두 물결이 맞으면 크게 */
    const a = 15 * (v / 2) ** 1.2, shape = d => Array.from({length: 41}, (_, i) => [mix(-98, 184, i / 40), d * a * sin(PI * i / 40)]);
    pen.area(g, [...shape(1), ...shape(-1).reverse()], 'rgba(255,240,200,.6)');
    for (const u of [-9, 9]) pen.line(g, [[-98, u], [184, u * .8]], '#efe7d8', 1.8);
    pen.line(g, shape(sin(T * TAU * 2.2)), '#fff', 4);
    g.restore();
    const n = clamp(v / 2, 0, 1) ** 1.4;
    if (n > .06) arcs(g, 0, 0, 100, 74, 3, -2.7, -1.35, C.orange, 6, T * 2, n);
  }
  /* 다섯 가지 쓰임을 그림으로 */
  function cards(g, w, h, m) {
    const {small, A, ui} = m, T = m.mem.T || 0, W0 = w - A.x0 - (small ? 12 : 44), H0 = A.y1 - A.y0 - (small ? 8 : 26), gap = small ? 6 : 14, cw = (W0 - gap * 2) / 3, ch = (H0 - gap) / 2;
    ['소음 제거 헤드폰', '안경 코팅', '결석 깨기', '악기', '색 변환 잉크'].forEach((t, i) => {
      const r = i < 3 ? 0 : 1, x = A.x0 + (small ? 6 : 16) + (r ? (cw + gap) / 2 : 0) + (i - r * 3) * (cw + gap), y = A.y0 + (small ? 0 : 6) + r * (ch + gap), lab = small ? 18 : 34, z = min((cw - 8) / (i === 2 ? 390 : 340), (ch - lab - 6) / (i === 1 ? 230 : 380)), on = ui.cards === 2 && i < 2;
      pen.box(g, x, y, cw, ch, small ? 7 : 12, '#fff');
      if (on) { g.beginPath(); g.roundRect(x, y, cw, ch, small ? 7 : 12); g.strokeStyle = DES; g.lineWidth = small ? 3 : 4.5; g.stroke(); }
      const cx = x + cw / 2, cy = y + (ch - lab) / 2 + (small ? 1 : 3);
      g.save();
      g.beginPath();
      g.rect(x + 2, y + 2, cw - 4, ch - lab);
      g.clip();
      if (i < 4) device(g, i, cx + (i === 2 ? 28 * z : 0), cy - (i === 2 ? 16 * z : 0), z, {T, s: {off: [.5, .5, 0, 0][i], who: i}, tall: [0, 0, 2, 2][i], k: i < 2 ? 'des' : 'con', small: false, label: false});
      else {
        const u = min(cw * .8, (ch - lab) * 1.5), v = u * .5;
        pen.box(g, cx - u / 2, cy - v / 2, u, v, 4, '#f3ead2');
        pen.box(g, cx - u / 2 + 3, cy - v / 2 + 3, u - 6, v - 6, 3, '#e8dab6');
        const q = g.createLinearGradient(cx - u * .3, 0, cx + u * .3, 0);
        q.addColorStop(0, css(film(500, 0)));
        q.addColorStop(1, css(film(500, 1.05)));
        pen.text(g, '100', cx, cy + 1, v * .62, {w: 700, halo: 0, c: q});
      }
      g.restore();
      pen.text(g, small ? t.replace('소음 제거 ', '') : t, cx, y + ch - lab / 2 - (small ? 0 : 2), small ? 13 : 16, {w: 600, halo: 0});
      if (ui.cards === 2) pen.chip(g, on ? '지우기' : '키우기', x + cw - (small ? 4 : 10), y + (small ? 12 : 20), small ? 13 : 15, {al: 'right', c: on ? DES : CON});
    });
  }

  Flow.add('III1-12', {parts: [slits, skin, use]});
})();
