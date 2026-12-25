/* B2-14 교류 회로와 RLC 공명: 저항·코일·축전기를 하나씩, 셋을 함께, 라디오. 계산은 B2-14-model.js
   전원 전압의 최댓값은 언제나 10 V. 하나씩: 1 kHz 에서 셋 다 100 Ω. 함께: 코일 10 mH, 전구 20 Ω. 움직임은 2000배 느리게 */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.B2_14;
  const {min, max, abs, round, floor, sqrt, PI, sin, cos, atan2} = Math, TAU = 2 * PI;
  const FQ = C.plum, RS = '#46596a', LC = C.orange, LT = C.orangeT, CC = C.green, IC = C.blue, WIRE = '#6b7884', V0 = 10, SLOW = 2000;
  const same = (a, b) => abs(a - b) < 1e-9, khz = f => `${trim(f, 2)} kHz`, amp = (v, d = 2) => num(v, d);

  /* ── 같이 쓰는 그림 ── */
  const room = (g, w, h, small) => {
    const f = h - (small ? 12 : 22);
    pen.fade(g, 0, 0, w, h, '#e6def6', '#f8f5fd');
    g.fillStyle = '#d6caec';
    g.fillRect(0, f, w, h);
  };
  const card = (g, P) => pen.box(g, P.x, P.y, P.w, P.h, 12, 'rgba(255,255,255,.92)');
  const axes = (g, b, name, c, z, small) => {
    pen.line(g, [[b.x, b.y - 2], [b.x, b.y + b.h]], '#8b97a2', small ? 1.4 : 2);
    pen.line(g, [[b.x, b.y + b.h * z], [b.x + b.w, b.y + b.h * z]], '#8b97a2', small ? 1.4 : 2);
    if (name) pen.text(g, name, b.x + (small ? 4 : 7), b.y - (small ? 8 : 12), small ? 12 : 14.5, {al: 'left', halo: 0, c, w: 600});
  };
  const plot = (g, f, a, z, n, c, w, dash) => pen.line(g, Array.from({length: n + 1}, (_, i) => f(mix(a, z, i / n))), c, w, dash);
  const bulb = (g, x, y, r, b) => {
    if (b > .015) {
      const G = r * (1.4 + 2.1 * b), s = g.createRadialGradient(x, y, r * .3, x, y, G);
      s.addColorStop(0, `rgba(255,206,64,${.2 + .65 * b})`);
      s.addColorStop(.5, `rgba(255,214,92,${.05 + .35 * b})`);
      s.addColorStop(1, 'rgba(255,220,110,0)');
      pen.dot(g, x, y, G, s);
    }
    const s = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r);
    s.addColorStop(0, '#fff');
    s.addColorStop(1, b > .015 ? `rgb(255,${round(mix(246, 212, b))},${round(mix(222, 90, b))})` : '#e4e9f0');
    pen.dot(g, x, y, r, s);
    g.strokeStyle = '#8794a0';
    g.lineWidth = r < 16 ? 1.8 : 2.5;
    g.stroke();
    plot(g, u => [x - r * .6 + u * r * 1.2, y + sin(u * PI * 6) * r * .26], 0, 1, 24, b > .015 ? `rgb(${round(mix(190, 232, b))},${round(mix(110, 120, b))},20)` : '#7b8792', r < 16 ? 1.6 : 2.5);
  };
  /* 닫힌 길을 따라 놓인 전하가 함께 d 만큼 밀려난다. skip: 전하가 지나지 않는 곳 [x1, x2] (축전기 극판 사이) */
  const charges = (g, pts, d, col, small, skip) => {
    const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = seg.reduce((a, b) => a + b, 0), n = max(1, round(tot / (small ? 21 : 34)));
    for (let i = 0; i < n; i++) {
      let a = ((i * tot / n + d) % tot + tot) % tot, z = 0;
      while (a > seg[z] && z < seg.length - 1) a -= seg[z++];
      const u = a / (seg[z] || 1), x = mix(pts[z][0], pts[z + 1][0], u), y = mix(pts[z][1], pts[z + 1][1], u);
      if (skip && abs(y - skip[2]) < 1 && x > skip[0] && x < skip[1]) continue;
      pen.dot(g, x, y, small ? 2.7 : 4.2, '#fff');
      g.strokeStyle = col;
      g.lineWidth = small ? 1.6 : 2.2;
      g.stroke();
    }
  };
  const ac = (g, x, y, r, dc) => {
    pen.dot(g, x, y, r, '#fff');
    g.strokeStyle = FQ;
    g.lineWidth = r < 16 ? 2.2 : 3.6;
    g.stroke();
    const w = r < 16 ? 1.9 : 3.2;
    if (dc) { pen.line(g, [[x - r * .5, y - r * .16], [x + r * .5, y - r * .16]], FQ, w); pen.line(g, [[x - r * .5, y + r * .2], [x + r * .5, y + r * .2]], FQ, w, [r * .22, r * .18]); }
    else plot(g, u => [x - r * .55 + u * r * 1.1, y - sin(u * TAU) * r * .34], 0, 1, 20, FQ, w);
  };
  /* 전류계: 바늘은 전류의 최댓값. v 는 0~1 */
  const meter = (g, x, y, r, v) => {
    const s = r < 20, W = 1.05;
    pen.dot(g, x, y, r, '#fff');
    g.strokeStyle = '#5d6a76';
    g.lineWidth = s ? 2 : 3.4;
    g.stroke();
    for (let i = 0; i <= 4; i++) { const a = -PI / 2 + mix(-W, W, i / 4); pen.line(g, [[x + cos(a) * r * .82, y + sin(a) * r * .82], [x + cos(a) * r * .64, y + sin(a) * r * .64]], '#8b97a2', s ? 1.2 : 1.9); }
    const a = -PI / 2 + mix(-W, W, clamp(v, 0, 1.04)), y1 = y + r * .3;
    pen.line(g, [[x, y1], [x + cos(a) * r * .8, y1 + sin(a) * r * .86]], IC, s ? 2 : 3.2);
    pen.dot(g, x, y1, s ? 2.2 : 3.8, C.ink);
  };
  /* 가로로 놓인 소자. len 은 길이, q 는 축전기의 지금 전하(−1~1) */
  const part = (g, kind, x, y, len, small, q = 0) => {
    const H = small ? 15 : 28;
    if (kind === 'R') {
      pen.box(g, x - len / 2, y - H / 2, len, H, H * .45, '#e8d9b8');
      ['#a5372c', '#4a3a2c', '#c9962b'].forEach((c, i) => pen.box(g, x - len * .24 + i * len * .19, y - H / 2, len * .08, H, 1, c));
    } else if (kind === 'L') {
      const n = small ? 6 : 8, ch = H * 1.1;
      pen.box(g, x - len / 2, y - ch * .32, len, ch * .64, 3, '#a9b5bf');
      for (let i = 0; i < n; i++) { const X = x - len * .42 + len * .84 * i / (n - 1), p = [[X - len * .03, y - ch * .62], [X + len * .03, y + ch * .62]]; pen.line(g, p, '#8f4a22', small ? 3.8 : 7); pen.line(g, p, '#d98c5c', small ? 2.4 : 4.6); }
    } else {
      const d = small ? 7 : 13, ph = small ? 28 : 54, pw = small ? 4 : 7, n = round(abs(q) * 4), px = small ? 10 : 16;
      pen.box(g, x - d - pw, y - ph / 2, pw, ph, 2, '#5f6f7d');
      pen.box(g, x + d, y - ph / 2, pw, ph, 2, '#5f6f7d');
      for (let i = 0; i < n; i++) {
        const Y = y + (i - (n - 1) / 2) * (small ? 7 : 12.5);
        pen.text(g, q > 0 ? '+' : '−', x - d + (small ? 3 : 6), Y, px, {halo: 0, c: q > 0 ? '#d2443a' : '#2f6fc4', w: 700});
        pen.text(g, q > 0 ? '−' : '+', x + d - (small ? 3 : 6), Y, px, {halo: 0, c: q > 0 ? '#2f6fc4' : '#d2443a', w: 700});
      }
    }
  };
  const turn = (q, f, e) => { q.th = ((q.th || 0) + TAU * f * 1000 / SLOW * e) % (TAU * 1000); };

  /* ── 1. 하나씩 ── */
  const R1 = 100, L1 = 100 / (TAU * 1000), C1 = 1 / (TAU * 1000 * 100);
  const xl = s => M.XL(s.f * 1000, L1), xc = s => M.XC(s.f * 1000, C1), cur = (k, f) => M.current(k, f * 1000, V0, R1, L1, C1);
  const KIND = [['R', '저항', RS, RS], ['L', '코일', LC, LT], ['C', '축전기', CC, CC]];
  const g1 = m => {
    const {w, h, A, small, ui} = m, X = A.x0 + (small ? 6 : 8), B = w - (small ? 8 : 22) - X, pw = ui.p ? (small ? 124 : clamp(B * .34, 210, 310)) : 0, dw = B - pw - (ui.p ? (small ? 8 : 22) : 0), cw = dw / 3, r = small ? 13 : 24, lw = min(cw - r * 2 - (small ? 6 : 18), small ? 74 : 190), y0 = A.y0 + (small ? 32 : 58), y1 = h - (small ? 40 : 76);
    return {X, dw, cw, r, lw, y0, y1, cx: i => X + cw * (i + .5), P: {x: X + dw + (small ? 8 : 22), y: A.y0 + (small ? 4 : 12), w: pw, h: h - A.y0 - (small ? 24 : 48)}};
  };
  const box1 = (P, small) => ({x: P.x + (small ? 12 : 44), y: P.y + (small ? 24 : 42), w: P.w - (small ? 20 : 62), h: P.h - (small ? 46 : 84)});
  const one = {
    k: '하나씩', nick: '저항, 코일, 축전기', s: {f: 1}, b: {f: 1}, act: 'f', cols: '1fr 1.2fr 1.2fr',
    n: {
      f: {i: 1, at: [0, .5], n: '전원의 진동수', u: 'kHz', min: .5, max: 3, step: .25, x0: 0, c: FQ, fmt: x => trim(x, 2)},
      XL: {at: [1, 0], n: '코일의 방해', u: 'Ω', c: LC, t: LT, f: xl, e: s => `2π × ${tint(FQ, khz(s.f))} × 15.9 mH`},
      XC: {at: [1, 1], n: '축전기의 방해', u: 'Ω', c: CC, f: xc, e: s => `1 ÷ (2π × ${tint(FQ, khz(s.f))} × 1.59 μF)`},
      IL: {at: [2, 0], n: '코일의 전류', u: 'A', c: IC, f: s => cur('L', s.f), fmt: x => num(x, 2), e: s => `10 V ÷ ${tint(LT, num(xl(s)) + ' Ω')}`},
      IK: {at: [2, 1], n: '축전기의 전류', u: 'A', c: IC, f: s => cur('C', s.f), fmt: x => num(x, 2), e: s => `10 V ÷ ${tint(CC, num(xc(s)) + ' Ω')}`},
    },
    l: [['f', 'XL', '서로 반대로 변해요'], ['f', 'XC'], ['XL', 'IL'], ['XC', 'IK']],
    claim({s}) {
      const k = s.f;
      if (same(k, 1)) return '1 kHz에서는<br>셋 다 0.10 A로 똑같아요';
      const say = k => (same(k, .5) ? '절반' : k < 1 && same(1 / k, round(1 / k)) ? `${round(1 / k)}분의 1` : `${trim(k, 2)}배`), be = k => say(k) + (say(k).endsWith('배') ? '예요' : '이에요');
      return `코일의 전류는 ${say(1 / k)},<br>축전기의 전류는 ${be(k)}`;
    },
    enter(m) { const q = m.mem; q.th = q.th || 0; q.dc = 0; },
    steps: [
      {
        k: '예상', h: '진동수를 2배로 올리면<br>전류가 커지는 것은?', p: '최댓값이 10 V인 교류에 하나씩 이었어요. 1 kHz에서는 셋 다 100 Ω이라 0.10 A로 똑같이 흘러요.',
        s: {f: 1}, show: [], fix: 1, ui: {}, ask: ['저항', '코일', '축전기'], ok: 2,
        a: {
          h: '축전기만 2배로 커지고<br>코일은 절반이 됐어요', s: {f: 2}, show: ['IL', 'IK'], ui: {},
          p: ['저항은 진동수를 가리지 않아요. 그대로 0.10 A예요.', '코일은 거꾸로예요. 진동수가 높을수록 더 막아서 0.05 A로 줄었어요.', '맞아요. 저항은 진동수를 가리지 않아서 그대로예요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '코일', h: '코일은 전류가<br>빨리 변하는 것을 막아요', p: '전압이 같으면 코일의 전류는 언제나 같은 기울기로 자라요. 진동수가 2배면 자랄 시간이 절반이라 절반만 커져요. 방해는 X<sub>L</sub> = 2πfL이에요.',
        s: {f: 2}, show: ['XL', 'IL'], lit: ['f', 'XL', 'IL'], ui: {p: 'wave', on: 'L'},
      },
      {
        k: '축전기', h: '축전기는 같은 양을<br>더 자주 채우고 비워요', p: '한 번에 채워지는 전하는 언제나 같아요. 진동수가 2배면 절반의 시간에 옮겨야 하니 전류가 2배예요. 방해는 X<sub>C</sub> = 1/(2πfC)이에요.',
        s: {f: 2}, show: ['XC', 'IK'], lit: ['f', 'XC', 'IK'], ui: {p: 'wave', on: 'C'},
      },
      {
        k: '박자', h: '코일의 전류는 늦게,<br>축전기의 전류는 먼저 와요', p: '회색은 전압이에요. 저항의 전류는 전압과 같은 박자이고, 코일은 4분의 1주기 늦고, 축전기는 4분의 1주기 빨라요. 그래서 코일과 축전기는 늘 반대로 움직여요.',
        s: {f: 1}, show: [], lit: [], fix: 1, ui: {p: 'phase'},
      },
      {
        k: '모양', h: '그래프 모양만 봐도<br>무엇인지 알 수 있어요', p: '평평하면 저항, 줄어들면 코일, 0에서 곧게 올라가면 축전기예요.',
        s: {f: 2}, ui: {p: 'graph'},
      },
      {
        k: '직류', h: '직류는 코일을 지나가고<br>축전기에서 멈춰요', p: '직류는 진동수가 0이에요. 변하지 않으니 코일은 그냥 도선이 되고, 축전기는 가득 차면 더 흐르지 못해요.',
        s: {f: .5}, show: [], lit: [], fix: 1, ui: {dc: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => one.claim(m), p: '진동수를 바꾸거나 그래프의 손잡이를 끌어 보세요. 회색은 1 kHz일 때예요. <b>X<sub>L</sub> = 2πfL, X<sub>C</sub> = 1/(2πfC)</b>', s: {f: 2.5}, ui: {p: 'graph', k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '코일의 전류를<br>0.04 A로 줄여 보세요', p: '1 kHz에서는 0.10 A가 흘러요. 전원의 전압은 그대로예요.',
            s: {f: 1}, show: [], ui: {hide: 1}, btn: '확인', ok: m => abs(cur('L', m.s.f) - .04) < .001, after: {hide: 0},
            yes: '맞았어요. 2.5 kHz예요', yp: '전류가 0.4배가 되려면 방해가 2.5배인 250 Ω이면 돼요. 코일의 방해는 진동수를 그대로 따라가요.',
            no: ({s}) => `${num(cur('L', s.f), 2)} A가 됐어요. ${cur('L', s.f) > .04 ? '코일이 더 막게 해야 해요.' : '너무 많이 막았어요.'}`,
          },
          {
            h: '전류가 진동수에 비례해요.<br>상자 속에는 무엇이 있을까요?', p: '소자 하나만 들어 있고, 전원 전압의 최댓값은 그대로예요.',
            s: {f: 2}, show: [], keep: 1, lit: [], fix: 1, ui: {quiz: 'box'}, after: {quiz: 'box2'}, ask: ['저항', '코일', '축전기'], ok: 2,
            yes: '맞았어요. 축전기예요', yp: '진동수가 2배, 3배면 축전기의 방해는 절반, 3분의 1이라 전류가 2배, 3배가 돼요. 그래프는 0에서 곧게 올라가요.',
            why: ['저항은 진동수가 달라져도 전류가 그대로예요.', '코일은 진동수가 높을수록 더 막아요. 그러면 전류는 어떻게 될까요?', ''],
          },
          {
            h: '큰 스피커에 낮은 소리만<br>보내려면 무엇을 이을까요?', p: '높은 소리는 진동수가 높은 교류, 낮은 소리는 진동수가 낮은 교류예요.',
            s: {f: 2}, show: [], keep: 1, lit: [], fix: 1, ui: {quiz: 'sp'}, after: {quiz: 'sp2'}, ask: ['저항', '코일', '축전기'], ok: 1,
            yes: '맞았어요. 코일이에요', yp: '코일은 높은 소리를 막고, 축전기는 낮은 소리를 막아요. 그래서 작은 스피커 앞에는 축전기를 이어요.',
            why: ['저항은 높은 소리와 낮은 소리를 똑같이 줄여요.', '', '축전기는 진동수가 낮을수록 더 막아요. 낮은 소리가 지나갈 수 있을까요?'],
          },
          {
            h: '콘센트의 220 V는<br>가장 높을 때 몇 V일까요?', p: '220 V는 같은 열을 내는 직류의 전압으로 나타낸 실효값이에요. 최댓값은 실효값의 √2배, 약 1.41배예요.',
            s: {f: 2}, show: [], keep: 1, lit: [], fix: 1, ui: {quiz: 'rms'}, after: {quiz: 'rms2'}, ask: ['약 156 V', '220 V', '약 311 V'], ok: 2,
            yes: '맞았어요. 약 311 V예요', yp: '220 × 1.41은 약 311이에요. 전압은 311 V와 −311 V 사이를 오가지만, 내는 열은 220 V 직류와 같아요.',
            why: ['√2로 나누었어요. 가장 높을 때가 실효값보다 낮을 수 있을까요?', '실효값은 오르내리는 전압을 고르게 편 값이에요. 가장 높을 때는 더 높아요.', ''],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const b = box1(g1(m).P, m.small);
      return [{id: 'f', x: b.x + b.w * m.s.f / 3.1, y: b.y + b.h * (1 - cur('C', m.s.f) / .33), r: 40}];
    },
    pull(m, id, x) { const b = box1(g1(m).P, m.small); m.set({f: clamp(round((x - b.x) / b.w * 3.1 * 20) / 20, .5, 3)}, 'f'); },
    tick(m, e) { turn(m.mem, m.s.f, e); m.mem.dc = (m.mem.dc || 0) + e; },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, q = m.mem, th = still ? .8 : q.th || 0;
      room(g, w, h, small);
      if (ui.quiz) return quiz(g, m);
      const G = g1(m), {r, lw, y0, y1, P} = G, ym = (y0 + y1) / 2;
      KIND.forEach(([k, name, c, t], i) => {
        const st = M.state(k, s.f * 1000, V0, R1, L1, C1), x = G.cx(i), a = x - lw / 2, z = x + lw / 2, I = st.I0, len = lw * (small ? .62 : .5);
        /* 전원 전압은 셋 다 V₀ sin θ. 전류는 위상만큼 늦거나 빠르다. 전하가 밀려난 거리는 전류를 쌓은 값 */
        const d = -cos(th - st.phi) * I / s.f * (small ? 150 : 250), cq = ui.dc ? 1 : -cos(th - st.phi);
        g.save();
        if (ui.on && ui.on !== k) g.globalAlpha = .26;
        const loop = [[a, ym], [a, y0], [z, y0], [z, y1], [a, y1], [a, ym]];
        pen.line(g, loop, WIRE, small ? 2.6 : 4.5);
        if (k === 'C') pen.line(g, [[x - (small ? 6 : 12), y0], [x + (small ? 6 : 12), y0]], '#ebe4f8', small ? 6 : 10);
        const hide = ui.hide && k === 'L', dd = ui.dc ? (k === 'C' ? 0 : (q.dc || 0) * (k === 'L' ? 3 : 1) * (small ? 24 : 40)) : d;
        if (!hide) charges(g, loop, dd, IC, small, k === 'C' ? [x - (small ? 13 : 24), x + (small ? 13 : 24), y0] : null);
        part(g, k, x, y0, len, small, cq);
        ac(g, a, ym, r, ui.dc);
        const v = ui.dc ? (k === 'R' ? .1 : k === 'L' ? .42 : 0) : I;
        meter(g, z, ym, r, hide ? 0 : v / .4);
        pen.text(g, name, x, y0 - (small ? 22 : 40), fs + (small ? 0 : 3), {c: t, w: 600});
        const txt = ui.dc ? ['0.10 A', small ? '그냥 도선' : '그냥 도선이에요', '0 A'][i] : hide ? '? A' : `${num(I, 2)} A`;
        pen.text(g, txt, x, y1 + (small ? 15 : 26), small ? 13.5 : 19, {c: IC, w: 600});
        if (!small && lw > 118) pen.text(g, ui.dc ? '직류' : khz(s.f), x, ym, 14.5, {c: FQ, w: 600});
        g.restore();
      });
      if (!ui.dc && !ui.on) pen.text(g, '2000배 느리게', G.X + G.dw / 2, h - (small ? 6 : 11), small ? 12 : 13.5, {halo: 0, c: '#5d4f80'});
      if (!ui.p) return;
      card(g, P);
      const b = box1(P, small), px = small ? 12 : 14;
      if (ui.p === 'graph') {
        axes(g, b, '전류', IC, 1, small);
        const X = f => b.x + b.w * f / 3.1, Y = v => b.y + b.h * (1 - v / .33);
        for (const f of [1, 2, 3]) { pen.line(g, [[X(f), Y(0)], [X(f), Y(0) + 5]], '#8b97a2', 1.5); pen.text(g, `${f}`, X(f), b.y + b.h + (small ? 11 : 17), px, {halo: 0, c: C.soft}); }
        pen.text(g, '진동수 (kHz)', b.x + b.w / 2, b.y + b.h + (small ? 23 : 35), px - .5, {halo: 0, c: FQ, w: 600});
        if (!small) for (const v of [.1, .2, .3]) pen.text(g, `${v}`, b.x - 7, Y(v), px, {al: 'right', halo: 0, c: C.soft});
        const W = small ? 2.8 : 4.4;
        plot(g, f => [X(f), Y(cur('R', f))], 0, 3.1, 2, RS, W);
        plot(g, f => [X(f), Y(cur('L', f))], .32, 3.1, 40, LC, W);
        plot(g, f => [X(f), Y(f ? cur('C', f) : 0)], 0, 3.1, 2, CC, W);
        pen.line(g, [[X(s.f), Y(0)], [X(s.f), b.y]], 'rgba(160,58,148,.35)', 1.6, [5, 5]);
        KIND.forEach(([k, , c]) => { if (s.f !== 1) { pen.dot(g, X(1), Y(.1), small ? 3 : 5, '#fff'); g.strokeStyle = '#8b97a2'; g.lineWidth = 1.8; g.stroke(); } pen.dot(g, X(s.f), Y(cur(k, s.f)), small ? 4 : 7, c); });
        if (ui.k) pen.knob(g, X(s.f), Y(cur('C', s.f)), CC, 'x', m.hot === 'f' || m.hold === 'f', small ? 10 : 12);
        pen.text(g, '코일', X(.44) + (small ? 15 : 26), Y(cur('L', .44)) - (small ? 4 : 6), px, {c: LT, w: 600});
        pen.text(g, '저항', X(2.9), Y(.1) - (small ? 9 : 13), px, {c: RS, w: 600});
        pen.text(g, '축전기', X(2.1), Y(.27), px, {al: 'right', c: CC, w: 600});
      } else if (ui.p === 'wave') {
        /* 같은 시간 축에서 1 kHz 와 지금: 코일은 처음 기울기가, 축전기는 반 주기의 넓이가 같다 */
        const k = ui.on, c = k === 'L' ? LC : CC, t = k === 'L' ? LT : CC, top = max(.1, cur(k, s.f)) * 1.12, X = u => b.x + b.w * u / 1.1, Y = v => b.y + b.h * (.5 - v / top * .5), wv = (f, u) => cur(k, f) * sin(TAU * f * u);
        if (k === 'C') for (const [f, a] of [[1, 'rgba(139,151,162,.32)'], [s.f, 'rgba(31,127,76,.4)']]) pen.area(g, [[X(0), Y(0)], ...Array.from({length: 25}, (_, i) => { const u = i / 24 / f / 2; return [X(u), Y(wv(f, u))]; })], a);
        axes(g, b, '전류', IC, .5, small);
        plot(g, u => [X(u), Y(wv(1, u))], 0, 1.1, 60, '#8b97a2', small ? 2.2 : 3.4, [7, 5]);
        plot(g, u => [X(u), Y(wv(s.f, u))], 0, 1.1, 80, c, small ? 2.8 : 4.4);
        if (k === 'L') { const u = .19, v = V0 / L1 * u / 1000; pen.line(g, [[X(0), Y(0)], [X(u * .72), Y(v * .72)]], IC, small ? 2.2 : 3.2); pen.text(g, small ? '같은 기울기' : '처음 기울기가 같아요', b.x + b.w, b.y - (small ? 8 : 12), px, {al: 'right', halo: 0, c: IC, w: 600}); }
        else pen.text(g, small ? '같은 넓이' : '색칠한 넓이가 같아요', b.x + b.w, b.y - (small ? 8 : 12), px, {al: 'right', halo: 0, c: CC, w: 600});
        const y = b.y + b.h + (small ? 12 : 22);
        pen.text(g, '1 kHz', b.x + b.w * .28, y, px + (small ? 0 : 1), {halo: 0, c: C.soft, w: 600});
        pen.text(g, khz(s.f), b.x + b.w * .74, y, px + (small ? 0 : 1), {halo: 0, c: t, w: 600});
      } else {
        /* 전압(회색)과 전류를 세 줄로 */
        const H = (P.h - (small ? 12 : 24)) / 3, x0 = P.x + (small ? 8 : 18), W = P.w - (small ? 16 : 36), now = (th / TAU) % 1;
        [['저항', RS, RS, 0, '같은 박자'], ['코일', LC, LT, PI / 2, '¼주기 늦게'], ['축전기', CC, CC, -PI / 2, '¼주기 먼저']].forEach(([n, c, t, ph, say], i) => {
          const y = P.y + (small ? 6 : 12) + H * i, ym = y + H * (small ? .62 : .6), A = H * (small ? .3 : .29), X = u => x0 + W * u / 1.5;
          pen.line(g, [[x0, ym], [x0 + W, ym]], '#c3bcd2', 1.4);
          plot(g, u => [X(u), ym - A * sin(TAU * u)], 0, 1.5, 60, '#a3adb7', small ? 2 : 3);
          plot(g, u => [X(u), ym - A * sin(TAU * u - ph)], 0, 1.5, 60, c, small ? 2.6 : 4);
          pen.dot(g, X(now), ym - A * sin(TAU * now), small ? 3 : 5, '#7c8893');
          pen.dot(g, X(now), ym - A * sin(TAU * now - ph), small ? 3.6 : 6, c);
          pen.text(g, small ? `${n} ${say.replace('주기', '')}` : `${n}: ${say}`, x0, y + (small ? 7 : 11), px, {al: 'left', halo: 0, c: t, w: 600});
        });
      }
    },
  };

  /* 문제 그림: 상자 속 소자, 스피커, 실효값 */
  const quiz = (g, m) => {
    const {w, h, A, small, ui, fs} = m, th = still ? .8 : m.mem.th || 0, X = A.x0 + (small ? 8 : 20), B = w - (small ? 8 : 40) - X, y0 = A.y0 + (small ? 8 : 26), H = h - y0 - (small ? 22 : 50), px = small ? 12.5 : 16;
    if (ui.quiz.startsWith('box')) {
      const on = ui.quiz === 'box2', bw = B * .42, x = X + bw * .5, yb = y0 + H * .34, r = small ? 15 : 28, yt = y0 + H * .86, a = X + r + 4, z = X + bw - r - 4, d = -cos(th) * (small ? 14 : 24);
      const loop = [[a, yb], [z, yb], [z, yt], [a, yt], [a, yb]];
      pen.line(g, loop, WIRE, small ? 2.8 : 5);
      charges(g, loop, d, IC, small);
      pen.box(g, x - (small ? 27 : 56), yb - (small ? 25 : 48), small ? 54 : 112, small ? 50 : 96, small ? 8 : 14, on ? '#f1ecfa' : '#4d3f73');
      if (on) { pen.line(g, [[x - (small ? 27 : 56), yb], [x + (small ? 27 : 56), yb]], WIRE, small ? 2.8 : 5); pen.line(g, [[x - (small ? 7 : 13), yb], [x + (small ? 7 : 13), yb]], '#f1ecfa', small ? 5 : 9); part(g, 'C', x, yb, 0, small, -cos(th)); }
      else pen.text(g, '?', x, yb, small ? 28 : 54, {halo: 0, c: '#fff', w: 600});
      ac(g, x, yt, r);
      const P = {x: X + bw + (small ? 12 : 40), y: y0, w: B - bw - (small ? 12 : 40), h: H + (small ? 8 : 16)};
      card(g, P);
      const b = {x: P.x + (small ? 16 : 40), y: P.y + (small ? 24 : 44), w: P.w - (small ? 30 : 74), h: P.h - (small ? 48 : 92)};
      axes(g, b, '전류의 최댓값', IC, 1, small);
      pen.line(g, [[b.x, b.y + b.h], [b.x + b.w, b.y + b.h * .06]], IC, small ? 2.6 : 4.4);
      for (const i of [1, 2, 3]) { const u = i / 3.2; pen.dot(g, b.x + b.w * u, b.y + b.h * (1 - .94 * u), small ? 3.8 : 6.5, IC); pen.text(g, `${i}`, b.x + b.w * u, b.y + b.h + (small ? 11 : 18), px - 1, {halo: 0, c: C.soft}); }
      pen.text(g, '진동수 (kHz)', b.x + b.w / 2, b.y + b.h + (small ? 24 : 38), px - 1, {halo: 0, c: FQ, w: 600});
    } else if (ui.quiz.startsWith('sp')) {
      const on = ui.quiz === 'sp2', xa = X + (small ? 24 : 60), xm = X + B * .47, xs = X + B * .84, ya = y0 + H * .24, yb = y0 + H * .74, W = small ? 2.8 : 5, ym = (ya + yb) / 2;
      for (const y of [ya, yb]) pen.line(g, [[xa, ym], [xa + (small ? 38 : 90), ym], [xa + (small ? 38 : 90), y], [xs, y]], WIRE, W);
      /* 앰프 */
      pen.box(g, xa - (small ? 24 : 58), ym - (small ? 21 : 42), small ? 48 : 116, small ? 42 : 84, small ? 6 : 10, '#3f4d59');
      plot(g, u => [xa - (small ? 18 : 44) + u * (small ? 36 : 88), ym - (small ? 9 : 18) * (.6 * sin(u * TAU * 1.5 + th) + .4 * sin(u * TAU * 7 + th * 3))], 0, 1, 90, '#ffe08a', small ? 1.6 : 2.6);
      /* 스피커 상자 */
      const big = small ? 30 : 58, tiny = small ? 17 : 31;
      pen.box(g, xs - big - (small ? 6 : 14), ya - tiny - (small ? 8 : 18), big * 2 + (small ? 12 : 28), yb + big - ya + tiny + (small ? 14 : 32), small ? 8 : 14, '#7a5a41');
      const cone = (x, y, r, k) => { pen.dot(g, x, y, r, '#2d3740'); pen.dot(g, x, y, r * .84, '#4c5a67'); pen.dot(g, x, y, r * (.42 + (on ? .07 * sin(th * k) : 0)), '#1f272e'); };
      cone(xs, ya, tiny, 6);
      cone(xs, yb, big, 1.5);
      const slot = (y, k, t, c) => {
        const u = small ? 26 : 56;
        if (on) { if (k === 'C') pen.line(g, [[xm - (small ? 7 : 13), y], [xm + (small ? 7 : 13), y]], '#eee8f9', small ? 6 : 10); part(g, k, xm, y, small ? 46 : 96, small, k === 'C' ? .6 : 0); pen.text(g, t, xm, y - (small ? 24 : 44), px, {c, w: 600}); }
        else { pen.box(g, xm - u, y - (small ? 14 : 27), u * 2, small ? 28 : 54, small ? 6 : 10, '#fff'); g.strokeStyle = '#8f7fb5'; g.lineWidth = small ? 1.6 : 2.4; g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]); pen.text(g, k === 'L' ? '?' : '', xm, y, small ? 20 : 34, {halo: 0, c: FQ, w: 600}); }
      };
      slot(ya, 'C', small ? '축전기: 높은 소리' : '축전기는 높은 소리만', CC);
      slot(yb, 'L', small ? '코일: 낮은 소리' : '코일은 낮은 소리만', LT);
    } else {
      const on = ui.quiz === 'rms2', P = {x: X, y: y0, w: B, h: H + (small ? 8 : 16)}, top = small ? 22 : 40, b = {x: P.x + (small ? 50 : 96), y: P.y + top, w: P.w - (small ? 62 : 124), h: P.h - top * 1.4};
      card(g, P);
      axes(g, b, '콘센트의 전압', FQ, .5, small);
      const Y = v => b.y + b.h * (.5 - v / 340 * .5), pk = M.peak(220);
      plot(g, u => [b.x + b.w * u, Y(pk * sin(u * TAU * 2.25 + (still ? 0 : th * .5)))], 0, 1, 160, FQ, small ? 2.8 : 4.6);
      pen.line(g, [[b.x, Y(220)], [b.x + b.w, Y(220)]], LC, small ? 2 : 3, [8, 6]);
      pen.text(g, '220 V', b.x - (small ? 5 : 10), Y(220), px, {al: 'right', halo: 0, c: LT, w: 600});
      pen.line(g, [[b.x, Y(pk)], [b.x + b.w, Y(pk)]], '#b9a6dc', small ? 1.4 : 2);
      pen.text(g, on ? '311 V' : '? V', b.x - (small ? 5 : 10), Y(pk) - (small ? 2 : 4), px, {al: 'right', halo: 0, c: FQ, w: 600});
      pen.text(g, '0', b.x - (small ? 5 : 10), Y(0), px, {al: 'right', halo: 0, c: C.soft});
    }
    if (fs < 0) return;
  };

  /* ── 2. 셋이 함께 ── */
  const L2 = .01, st2 = s => M.state('RLC', s.f * 1000, V0, s.R, L2, s.C * 1e-6), net = s => abs(st2(s).XL - st2(s).XC), top2 = s => M.f0(L2, s.C * 1e-6) / 1000;
  const g2 = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 6 : 8), B = w - (small ? 8 : 22) - X, pw = small ? 134 : clamp(B * .36, 230, 330), dw = B - pw - (small ? 8 : 24), r = small ? 13 : 24, x0 = X + r + 2, x1 = X + dw - r - 2, y0 = A.y0 + (small ? 34 : 60), y1 = h - (small ? 26 : 50);
    return {X, dw, r, x0, x1, y0, y1, ex: i => mix(x0, x1, [.2, .51, .82][i]), P: {x: X + dw + (small ? 8 : 24), y: A.y0 + (small ? 4 : 12), w: pw, h: h - A.y0 - (small ? 24 : 48)}};
  };
  const FM = 4.1, box2 = (P, small) => ({x: P.x + (small ? 12 : 46), y: P.y + (small ? 24 : 42), w: P.w - (small ? 20 : 64), h: P.h - (small ? 46 : 84)});
  const all = {
    k: '함께', nick: '셋을 한 줄로', s: {f: 1, C: 1, R: 20}, b: {f: 1.59, C: 1, R: 20}, act: 'f', cols: '1fr 1fr 1.05fr 1fr',
    n: {
      f: {i: 1, at: [0, 0], n: '전원의 진동수', u: 'kHz', min: .3, max: 4, step: .01, x0: 0, c: FQ, fmt: x => num(x, 2), tag: () => ''},
      C: {i: 1, at: [0, 1], n: '전기 용량 C', u: 'μF', min: 1, max: 4, step: .5, x0: 0, c: CC, fmt: x => trim(x, 1)},
      XL: {at: [1, 0], n: '코일의 방해', u: 'Ω', c: LC, t: LT, f: s => st2(s).XL, tag: () => '', e: () => '2πfL'},
      XC: {at: [1, 1], n: '축전기의 방해', u: 'Ω', c: CC, f: s => st2(s).XC, tag: () => '', e: () => '1 ÷ (2πfC)'},
      X: {at: [2, 0], n: '빼고 남는 방해', u: 'Ω', c: '#7a5a41', f: net, fmt: x => (x < .7 ? '0' : num(x)), tag: () => '', e: s => { const z = st2(s); return `${tint(z.XL > z.XC ? LT : CC, num(max(z.XL, z.XC)))} − ${tint(z.XL > z.XC ? CC : LT, num(min(z.XL, z.XC)))}`; }},
      R: {i: 1, at: [2, 1], n: '전구의 저항 R', u: 'Ω', min: 20, max: 60, step: 10, x0: 0, c: RS},
      I: {at: [3, .5], n: '전류', u: 'A', c: IC, f: s => st2(s).I0, tag: () => '', fmt: x => num(x, 2), lo: () => 0, hi: () => .54, e: s => `10 V ÷ ${num(st2(s).Z)} Ω`},
    },
    l: [['f', 'XL'], ['f', 'XC'], ['C', 'XC'], ['XL', 'X', '서로 빼져요'], ['XC', 'X'], ['X', 'I'], ['R', 'I']],
    claim({s}) {
      const z = st2(s), d = z.XL - z.XC;
      return abs(d) < 5 ? `방해가 서로 지워져서<br>전류가 가장 커요` : d < 0 ? `축전기가 ${num(-d)} Ω만큼<br>더 막고 있어요` : `코일이 ${num(d)} Ω만큼<br>더 막고 있어요`;
    },
    enter(m) { const q = m.mem; q.th = q.th || 0; q.u = 0; q.far = 0; },
    steps: [
      {
        k: '예상', h: '진동수를 천천히 올리면<br>전구는 어떻게 될까요?', p: '코일, 축전기, 전구를 한 줄로 이었어요. 전압은 그대로 두고 진동수만 0.4 kHz에서 4 kHz까지 올려요.',
        s: {f: .4, C: 1, R: 20}, show: [], fix: 1, ui: {trace: 1}, ask: ['점점 밝아진다', '점점 어두워진다', '밝아졌다가 어두워진다'], ok: 2,
        a: {
          h: '한 진동수에서만<br>전구가 밝아져요', show: ['I'], ui: {trace: 1, sweep: 1},
          p: ['축전기만 있다면 그래요. 그런데 코일은 진동수가 높을수록 더 막아요.', '코일만 있다면 그래요. 그런데 축전기는 진동수가 낮을수록 더 막아요.', '맞아요. 낮아도 높아도 어둡고, 가운데 한 곳에서만 밝아요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '낮을 때', h: '진동수가 낮으면<br>축전기가 막아요', p: '0.5 kHz에서 코일은 거의 막지 않는데, 축전기가 318 Ω으로 막고 있어요.',
        s: {f: .5, C: 1, R: 20}, show: ['XL', 'XC'], lit: ['f', 'XL', 'XC'], ui: {who: 1},
      },
      {
        k: '높을 때', h: '진동수가 높으면<br>코일이 막아요', p: '4 kHz에서는 거꾸로예요. 축전기는 거의 막지 않고, 코일이 251 Ω으로 막아요.',
        s: {f: 4, C: 1, R: 20}, show: ['XL', 'XC'], lit: ['f', 'XL', 'XC'], ui: {who: 1},
      },
      {
        k: '반대로', h: '코일과 축전기의 전압은<br>언제나 반대예요', p: '전류는 셋이 똑같아요. 코일의 전압은 4분의 1주기 빠르고 축전기는 4분의 1주기 늦어서, 하나가 위면 하나는 아래예요. 그래서 방해가 서로 빼져요.',
        s: {f: 1.2, C: 1, R: 20}, show: ['XL', 'XC', 'X'], lit: ['XL', 'XC', 'X'], ui: {wave: 1},
      },
      {
        k: '공명', h: '크기까지 같아지면<br>방해가 모두 지워져요', p: '1.59 kHz에서는 둘 다 100 Ω이에요. 남는 것은 전구의 20 Ω뿐이라 전류가 0.5 A로 가장 커요. 이 진동수를 <b>공명 진동수</b>라고 해요.',
        s: {f: 1.59, C: 1, R: 20}, ui: {},
      },
      {k: '바꿔 보기', free: 1, h: m => all.claim(m), p: '진동수를 바꾸거나 그래프의 손잡이를 끌어 보세요. 작은 회색 동그라미가 공명이에요. <b>전류 = V₀ ÷ √(R² + (X<sub>L</sub> − X<sub>C</sub>)²)</b>', s: {f: 1.3, C: 1, R: 20}, ui: {k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '축전기를 4 μF으로 바꿨어요.<br>전구를 가장 밝게 해 보세요', p: '진동수를 맞추고 확인을 눌러 보세요. 코일은 10 mH 그대로예요.',
            s: {f: 1.59, C: 4, R: 20}, show: [], fix: ['C', 'R'], ui: {hide: 1}, btn: '확인', ok: m => st2(m.s).I0 > .478, after: {hide: 0},
            yes: '맞았어요. 약 0.8 kHz예요', yp: 'C가 4배면 축전기가 덜 막아서 더 낮은 진동수에서 코일과 같아져요. 0.8 kHz에서는 둘 다 50 Ω이에요.',
            no: ({s}) => { const z = st2(s); return `코일은 ${num(z.XL)} Ω, 축전기는 ${num(z.XC)} Ω이에요. ${z.XL > z.XC ? '코일' : '축전기'}이 더 막고 있어요.`.replace('축전기이', '축전기가'); },
          },
          {
            h: '공명할 때 코일과 축전기에는<br>각각 몇 V가 걸릴까요?', p: '0.5 A가 흐르고 코일과 축전기의 방해는 100 Ω씩이에요. 전원의 최댓값은 10 V예요.',
            s: {f: 1.59, C: 1, R: 20}, show: [], keep: 1, lit: [], fix: 1, ui: {hideV: 1}, after: {hideV: 0, wave: 1}, ask: ['둘 다 0 V', '둘 다 5 V', '둘 다 50 V'], ok: 2,
            yes: '맞았어요. 50 V씩 걸려요', yp: '0.5 A × 100 Ω = 50 V로 전원의 5배예요. 둘이 언제나 반대라서 더하면 0이 될 뿐이에요.',
            why: ['더하면 0이에요. 하지만 0.5 A가 100 Ω을 지나고 있어요.', '전원의 10 V를 둘로 나누었어요. 전류와 방해를 곱해 보세요.', ''],
          },
          {
            h: '공명보다 낮은 진동수예요.<br>전구를 밝게 하려면?', p: '진동수는 1 kHz이고, 축전기가 코일보다 더 막고 있어요.',
            s: {f: 1, C: 1, R: 20}, show: [], keep: 1, lit: [], fix: 1, ui: {}, after: {ghost: 1}, act: 'C', ask: ['C를 더 키운다', 'C를 더 줄인다', '전구의 저항을 키운다'], ok: 0,
            yes: '맞았어요. C를 키우면 돼요', yp: 'C가 크면 한 번에 더 많이 채우니 축전기가 덜 막아요. 2.5 μF이면 1 kHz에서도 거의 다 지워져요.', then: m => m.to && m.to({C: 2.5}, 900),
            why: ['', 'C를 줄이면 X<sub>C</sub> = 1/(2πfC)이 더 커져요. 축전기가 더 막아요.', '저항을 키우면 전류는 언제나 더 줄어요.'],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const b = box2(g2(m).P, m.small);
      return [{id: 'f', x: b.x + b.w * m.s.f / FM, y: b.y + b.h * (1 - st2(m.s).I0 / .54), r: 40}];
    },
    pull(m, id, x) { const b = box2(g2(m).P, m.small), f = clamp((x - b.x) / b.w * FM, .3, 4), z = top2(m.s); m.set({f: round((abs(f - z) < .035 ? z : f) * 100) / 100}, 'f'); },
    tick(m, e) {
      const q = m.mem;
      turn(q, m.s.f, e);
      if (!m.ui.sweep || !e) return;
      /* 0.4 kHz 에서 4 kHz 까지 천천히, 끝에서 잠깐 쉬고 다시 */
      q.u = (q.u || 0) + e / 6.5;
      if (q.u > 1.3) q.u = 0;
      m.s.f = .4 * 10 ** min(1, q.u);
      q.far = max(m.s.f, q.u < .02 ? 0 : q.far || 0);
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, q = m.mem, G = g2(m), {r, x0, x1, y0, y1, P} = G, th = still ? .8 : q.th || 0, z = st2(s), hide = ui.hide, ym = (y0 + y1) / 2 + (small ? 6 : 10), W = small ? 2.8 : 5;
      room(g, w, h, small);
      const loop = [[x0, ym], [x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, ym]], xc = G.ex(1), len = small ? 42 : 92;
      pen.line(g, loop, WIRE, W);
      pen.line(g, [[xc - (small ? 7 : 13), y0], [xc + (small ? 7 : 13), y0]], '#ebe4f8', small ? 6 : 10);
      if (!hide) charges(g, loop, -cos(th) * z.I0 / s.f * (small ? 80 : 135), IC, small, [xc - (small ? 13 : 24), xc + (small ? 13 : 24), y0]);
      part(g, 'L', G.ex(0), y0, len, small);
      part(g, 'C', xc, y0, len, small, hide || ui.hideV ? 0 : -cos(th) * clamp(z.VC / 26, .3, 1));
      bulb(g, G.ex(2), y0, small ? 15 : 28, hide ? 0 : clamp((z.I0 / .5) ** 2, 0, 1));
      ac(g, x0, ym, r);
      meter(g, x1, ym, r, hide ? 0 : z.I0 / .5);
      const top = y0 - (small ? 23 : 42), px = fs + (small ? -.5 : 1);
      pen.text(g, small ? '코일' : '코일 10 mH', G.ex(0), top, px, {c: LT, w: 600});
      pen.text(g, small ? `${trim(s.C, 1)} μF` : `축전기 ${trim(s.C, 1)} μF`, xc, top, px, {c: CC, w: 600});
      pen.text(g, small ? `${num(s.R)} Ω` : `전구 ${num(s.R)} Ω`, G.ex(2), top, px, {c: RS, w: 600});
      if (small) {
        pen.text(g, hide ? '? A' : `${num(z.I0, 2)} A`, x1 + r + 2, ym + r + 11, 13, {al: 'right', c: IC, w: 600});
        [num(s.f, 2), 'kHz'].forEach((t, i) => pen.text(g, t, x0 - r, ym + r + 11 + i * 14, 12.5, {al: 'left', c: FQ, w: 600}));
      } else {
        pen.chip(g, hide ? '? A' : `${num(z.I0, 2)} A`, x1, ym + r + 22, fs, {c: IC, W: w});
        pen.text(g, `${num(s.f, 2)} kHz`, x0 - r, ym + r + 20, 15, {al: 'left', c: FQ, w: 600});
      }
      /* 소자마다 지금 걸린 전압: 가운데가 0, 위가 +, 아래가 − */
      const bh = (y1 - y0) * (small ? .27 : .29), by = y0 + (y1 - y0) * (small ? .55 : .54), bw = small ? 14 : 30, vs = [[z.VL * cos(th), z.VL, LC, LT], [-z.VC * cos(th), z.VC, CC, CC], [z.VR * sin(th), z.VR, RS, RS]];
      vs.forEach(([v, A, c, t], i) => {
        const x = G.ex(i), k = bh / 54, dead = hide || (ui.hideV && i < 2);
        pen.box(g, x - bw / 2, by - bh, bw, bh * 2, small ? 4 : 7, 'rgba(255,255,255,.8)');
        if (!dead) {
          pen.box(g, x - bw / 2, by - A * k, bw, A * k * 2, 2, i === 0 ? 'rgba(217,100,12,.16)' : i === 1 ? 'rgba(31,127,76,.16)' : 'rgba(70,89,106,.16)');
          pen.box(g, x - bw / 2, min(by, by - v * k), bw, max(1, abs(v * k)), 2, c);
        }
        pen.line(g, [[x - bw * .8, by], [x + bw * .8, by]], '#7c8893', small ? 1.4 : 2);
        pen.text(g, dead ? '? V' : `${num(A)} V`, x, by + bh + (small ? 9 : 15), small ? 12.5 : 15.5, {c: t, w: 600});
      });
      if (!small) pen.text(g, '막대는 지금 걸린 전압', xc, by - bh - 17, 13.5, {c: C.soft});
      pen.text(g, '2000배 느리게', G.X + G.dw / 2, h - (small ? 6 : 11), small ? 12 : 13.5, {halo: 0, c: '#5d4f80'});
      card(g, P);
      const b = box2(P, small), ps = small ? 12 : 14;
      if (ui.wave) {
        const X = u => b.x + b.w * u / 1.5, k = 1 / (max(z.VL, z.VC) * 1.1), y = v => b.y + b.h * (.5 - v * k * .5), now = (th / TAU) % 1;
        axes(g, b, '전압', C.soft, .5, small);
        plot(g, u => [X(u), y(z.VL * cos(TAU * u))], 0, 1.5, 70, LC, small ? 2.6 : 4.2);
        plot(g, u => [X(u), y(-z.VC * cos(TAU * u))], 0, 1.5, 70, CC, small ? 2.6 : 4.2);
        plot(g, u => [X(u), y((z.VL - z.VC) * cos(TAU * u))], 0, 1.5, 70, '#7a5a41', small ? 2.2 : 3.4, [6, 5]);
        pen.line(g, [[X(now), b.y], [X(now), b.y + b.h]], 'rgba(100,110,125,.4)', 1.6);
        [[z.VL, LC], [-z.VC, CC], [z.VL - z.VC, '#7a5a41']].forEach(([v, c]) => pen.dot(g, X(now), y(v * cos(TAU * now)), small ? 3.6 : 6, c));
        const yy = b.y + b.h + (small ? 13 : 24);
        pen.text(g, '코일', b.x + b.w * .06, yy, ps, {halo: 0, c: LT, w: 600});
        pen.text(g, '축전기', b.x + b.w * .4, yy, ps, {halo: 0, c: CC, w: 600});
        pen.text(g, small ? '둘의 합' : '둘을 더하면', b.x + b.w * .82, yy, ps, {halo: 0, c: '#7a5a41', w: 600});
        return;
      }
      const X = f => b.x + b.w * f / FM;
      for (const f of [1, 2, 3, 4]) { pen.line(g, [[X(f), b.y + b.h], [X(f), b.y + b.h + 5]], '#8b97a2', 1.5); pen.text(g, `${f}`, X(f), b.y + b.h + (small ? 11 : 17), ps, {halo: 0, c: C.soft}); }
      pen.text(g, '진동수 (kHz)', b.x + b.w / 2, b.y + b.h + (small ? 23 : 35), ps - .5, {halo: 0, c: FQ, w: 600});
      if (ui.who) {
        /* 코일의 방해와 축전기의 방해 */
        const Y = v => b.y + b.h * (1 - v / 340);
        axes(g, b, '방해 (Ω)', C.soft, 1, small);
        if (!small) for (const v of [100, 200, 300]) pen.text(g, `${v}`, b.x - 7, Y(v), ps, {al: 'right', halo: 0, c: C.soft});
        plot(g, f => [X(f), Y(M.XL(f * 1000, L2))], 0, FM, 2, LC, small ? 2.8 : 4.4);
        plot(g, f => [X(f), Y(M.XC(f * 1000, s.C * 1e-6))], .48, FM, 60, CC, small ? 2.8 : 4.4);
        pen.line(g, [[X(s.f), Y(0)], [X(s.f), b.y]], 'rgba(160,58,148,.4)', 1.6, [5, 5]);
        pen.dot(g, X(s.f), Y(z.XL), small ? 4.2 : 7, LC);
        pen.dot(g, X(s.f), Y(z.XC), small ? 4.2 : 7, CC);
        pen.text(g, '코일', X(3.1), Y(M.XL(3100, L2)) - (small ? 11 : 18), ps, {al: 'right', c: LT, w: 600});
        pen.text(g, '축전기', X(.75) + (small ? 7 : 12), Y(M.XC(750, 1e-6)) - (small ? 4 : 8), ps, {al: 'left', c: CC, w: 600});
        return;
      }
      const Y = v => b.y + b.h * (1 - v / .54), I = f => M.current('RLC', f * 1000, V0, s.R, L2, s.C * 1e-6);
      axes(g, b, '전류', IC, 1, small);
      if (!small) for (const v of [.1, .2, .3, .4, .5]) pen.text(g, `${v}`, b.x - 7, Y(v), ps, {al: 'right', halo: 0, c: C.soft});
      if (hide) { pen.text(g, '?', b.x + b.w / 2, b.y + b.h * .45, small ? 34 : 60, {halo: 0, c: '#b9a6dc', w: 600}); return; }
      if (ui.trace && !ui.sweep) { pen.dot(g, X(s.f), Y(z.I0), small ? 4.4 : 7.5, IC); pen.text(g, '?', b.x + b.w * .55, b.y + b.h * .45, small ? 34 : 60, {halo: 0, c: '#b9a6dc', w: 600}); return; }
      const lim = ui.sweep ? max(.41, q.far || .41) : FM;
      if (s.C !== 1 || s.R !== 20) plot(g, f => [X(f), Y(M.current('RLC', f * 1000, V0, 20, L2, 1e-6))], .05, FM, 160, '#a3adb7', small ? 2 : 3, [6, 5]);
      plot(g, f => [X(f), Y(I(f))], ui.sweep ? .4 : .05, lim, 160, IC, small ? 2.8 : 4.4);
      if (ui.k) pen.knob(g, X(s.f), Y(z.I0), FQ, 'x', m.hot === 'f' || m.hold === 'f', small ? 10 : 12); else pen.dot(g, X(s.f), Y(z.I0), small ? 4.4 : 7.5, FQ);
    },
  };

  /* ── 3. 라디오 ── */
  const F0 = s => M.f0(s.L / 1000, s.C * 1e-6) / 1000, HI = s => V0 / s.R, CAST = [['가', .8], ['나', 1.13], ['다', 1.59]];
  const resp = (s, f) => M.current('RLC', f * 1000, V0, s.R, s.L / 1000, s.C * 1e-6);
  const g3 = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 6 : 8), B = w - (small ? 8 : 22) - X, rw = small ? 128 : clamp(B * .36, 210, 320), y0 = A.y0 + (small ? 6 : 22), H = h - y0 - (small ? 18 : 36), R = min(rw * .3, H * (small ? .27 : .27));
    return {X, rw, y0, H, R, cx: X + rw / 2, cy: y0 + H * (small ? .4 : .43), P: {x: X + rw + (small ? 8 : 26), y: y0 - (small ? 2 : 8), w: B - rw - (small ? 8 : 26), h: H + (small ? 2 : 6)}};
  };
  const ang = c => mix(.12, 1, (c - .5) / 7.5) * PI;
  const radio = {
    k: '라디오', nick: '공명 진동수 옮기기', s: {L: 10, C: 1, R: 20}, b: {L: 10, C: 1, R: 20}, act: 'C', cols: '1fr 1.05fr 1.15fr',
    n: {
      L: {i: 1, at: [0, 0], n: '코일의 L', u: 'mH', min: 5, max: 20, step: 5, x0: 0, c: LC, t: LT},
      C: {i: 1, at: [0, 1], n: '축전기의 C', u: 'μF', min: .5, max: 8, step: .5, x0: 0, c: CC, fmt: x => trim(x, 1)},
      P: {at: [1, 0], n: 'L과 C를 곱하면', c: '#7a5a41', f: s => s.L * s.C, fmt: x => trim(x, 1), e: s => `${tint(LT, num(s.L))} × ${tint(CC, trim(s.C, 1))}`},
      F: {at: [2, 0], n: '공명 진동수', u: 'kHz', c: FQ, f: F0, fmt: x => num(x, 2), tag: (s, b) => { const k = Math.log2(F0(s) / F0(b)); return abs(k - round(k)) < .01 ? (abs(k) < .01 ? (s.R === b.R ? '' : '그대로') : times(2 ** round(k))) : ''; }, e: () => '1 ÷ (2π√(LC))'},
      R: {i: 1, at: [1, 1], n: '회로의 저항 R', u: 'Ω', min: 20, max: 60, step: 10, x0: 0, c: RS},
      I: {at: [2, 1], n: '가장 큰 전류', u: 'A', c: IC, f: HI, fmt: x => num(x, 2), e: s => `10 V ÷ ${tint(RS, num(s.R) + ' Ω')}`},
    },
    l: [['L', 'P'], ['C', 'P'], ['P', 'F', '제곱근만큼 줄어요'], ['R', 'I']],
    claim({s, b}) {
      const k = F0(s) / F0(b);
      return abs(k - 1) < .004 ? (s.R === b.R ? '봉우리가<br>1.59 kHz에 있어요' : `자리는 그대로이고<br>높이만 ${times(HI(s) / HI(b))}가 됐어요`.replace('절반가', '절반이').replace('분의 1가', '분의 1이')) : `봉우리가 ${num(F0(s), 2)} kHz로<br>${k < 1 ? '내려갔어요' : '올라갔어요'}`;
    },
    enter(m) { const q = m.mem; q.T = q.T || 0; q.got = 0; },
    steps: [
      {
        k: '예상', h: '축전기의 C를 4배로 키우면<br>공명 진동수는?', p: 'L = 10 mH, C = 1 μF이면 약 1.6 kHz에서 전류가 가장 커요. 이제 C를 4 μF으로 바꿔요.',
        s: {L: 10, C: 1, R: 20}, show: [], fix: 1, ui: {}, ask: ['4배가 된다', '절반이 된다', '4분의 1이 된다'], ok: 1,
        a: {
          h: '4분의 1이 아니라<br>절반인 약 0.8 kHz예요', s: {C: 4}, show: ['F'], ui: {},
          p: ['C가 크면 축전기가 덜 막아요. 그래서 더 낮은 진동수에서 코일과 같아져요.', '맞아요. 봉우리가 절반 자리로 옮겨 갔어요.', '낮아지는 것은 맞아요. 그런데 4배의 제곱근인 2배만큼만 낮아졌어요.'],
        },
        go: '왜 절반일까요?',
      },
      {
        k: '제곱근', h: '두 선이 만나는 곳이<br>절반 자리로 옮겨 가요', p: '진동수가 절반이면 코일은 절반만 막고, 축전기는 4배 큰 C와 합쳐 역시 절반만 막아요. 그래서 거기서 다시 같아져요.',
        s: {L: 10, C: 4, R: 20}, show: ['P', 'F'], lit: ['L', 'C', 'P', 'F'], ui: {cross: 1},
      },
      {
        k: '저항', h: 'R은 높이만 바꾸고<br>자리는 그대로 둬요', p: '공명할 때 남는 것은 저항뿐이에요. R을 2배로 하면 가장 큰 전류가 절반이 되지만, 코일과 축전기가 같아지는 진동수는 그대로예요.',
        s: {L: 10, C: 1, R: 40}, act: 'R', show: ['F', 'P', 'I'], lit: ['R', 'I'], ui: {},
      },
      {
        k: '라디오', h: '손잡이를 돌려<br>나 방송을 잡아 보세요', p: '초록 판이 겹친 넓이만큼 C가 커져요. 공명 진동수가 방송의 진동수와 같아지면 그 방송만 크게 들려요.',
        s: {L: 10, C: .5, R: 20}, show: [], fix: 1, ui: {cast: 1, k: 1}, need: m => m.mem.got > .35,
        a: {h: '나 방송의 진동수에서만<br>전류가 커졌어요', p: '라디오는 이렇게 축전기를 돌려 방송을 골라요. 진동수는 보기 쉽게 낮춘 값이고, 실제 AM 방송은 수백 kHz가 넘어요.', show: ['F'], ui: {cast: 1, k: 1}},
      },
      {k: '바꿔 보기', free: 1, h: m => radio.claim(m), p: '회색은 L = 10 mH, C = 1 μF, R = 20 Ω일 때예요. 판을 돌리거나 막대를 옮겨 보세요. <b>f₀ = 1/(2π√(LC))</b>', s: {L: 10, C: 2, R: 20}, ui: {k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '코일이 20 mH일 때<br>가 방송(0.8 kHz)을 잡아 보세요', p: '10 mH와 1 μF이면 약 1.6 kHz였어요. C를 정하고 확인을 눌러 보세요.',
            s: {L: 20, C: 1, R: 20}, show: [], fix: ['L', 'R'], ui: {hide: 1, cast: 1}, btn: '확인', ok: m => abs(F0(m.s) - .8) < .02, after: {hide: 0},
            yes: '맞았어요. 2 μF이에요', yp: '진동수가 절반이 되려면 L과 C를 곱한 값이 4배여야 해요. L이 이미 2배이니 C도 2배면 돼요.',
            no: ({s}) => `공명 진동수가 ${num(F0(s), 2)} kHz예요. ${F0(s) > .8 ? '아직 높아요.' : '너무 낮아졌어요.'} L과 C를 곱한 값이 몇 배여야 할까요?`,
          },
          {
            h: 'L을 2배, C를 8배로 바꾸면<br>공명 진동수는 몇 배일까요?', p: '저항은 그대로예요.',
            s: {L: 10, C: 1, R: 20}, show: [], keep: 1, lit: [], fix: 1, ui: {}, after: {two: 1}, ask: ['16분의 1', '10분의 1', '4분의 1'], ok: 2,
            yes: '맞았어요. 4분의 1이에요', yp: '곱하면 2 × 8 = 16배이고, 16의 제곱근은 4예요. 약 1.6 kHz가 약 0.4 kHz로 내려가요.',
            why: ['곱하면 16배가 맞아요. 거기서 제곱근을 빠뜨렸어요.', '2와 8을 더했어요. L과 C는 서로 곱해요.', ''],
          },
          {
            h: '저항을 2배로 바꾸면<br>공명 진동수는 어떻게 될까요?', p: '코일과 축전기는 그대로예요.',
            s: {L: 10, C: 1, R: 20}, show: [], keep: 1, lit: [], fix: 1, ui: {}, after: {res: 1}, ask: ['절반이 된다', '그대로다', '2배가 된다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: '봉우리의 높이만 절반이 돼요. 자리는 L과 C만으로 정해져요.',
            why: ['절반이 되는 것은 가장 큰 전류예요. 코일과 축전기가 같아지는 곳은 옮겨 갔을까요?', '', '저항은 진동수를 가리지 않아요. 코일과 축전기가 같아지는 곳은 옮겨 갔을까요?'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const {cx, cy, R} = g3(m), a = ang(m.s.C) - PI / 2; return [{id: 'C', x: cx + cos(a) * R * 1.02, y: cy + sin(a) * R * 1.02, r: 42}]; },
    pull(m, id, x, y) {
      const {cx, cy} = g3(m);
      const a = atan2(y - cy, x - cx) + PI / 2 + (atan2(y - cy, x - cx) < -PI * .75 ? TAU : 0);
      const u = (clamp(a, .12 * PI, PI) / PI - .12) / .88;
      m.set({C: clamp(round((.5 + 7.5 * u) * 10) / 10, .5, 8)}, 'C');
    },
    tick(m, e) { const q = m.mem; q.T = (q.T || 0) + e; if (m.ui.cast && e) q.got = abs(F0(m.s) - 1.13) < .035 ? (q.got || 0) + e : 0; },
    draw(g, w, h, m) {
      const {ui, small, fs} = m, q = m.mem, G = g3(m), {X, rw, y0, H, R, cx, cy, P} = G, T = q.T || 0;
      let s = m.s;
      if (ui.two) s = {L: 20, C: 8, R: 20};
      if (ui.res) s = {L: 10, C: 1, R: 40};
      room(g, w, h, small);
      /* 라디오 몸통 */
      g.save();
      g.shadowColor = 'rgba(60,40,100,.3)';
      g.shadowBlur = 14;
      g.shadowOffsetY = 5;
      pen.line(g, [[X + rw * .82, y0 + 6], [X + rw * .97, y0 - (small ? 12 : 34)]], '#8794a0', small ? 2.4 : 4);
      pen.box(g, X, y0, rw, H, small ? 10 : 18, '#8a5f43');
      g.restore();
      pen.box(g, X + (small ? 6 : 12), y0 + (small ? 6 : 12), rw - (small ? 12 : 24), H - (small ? 12 : 24), small ? 7 : 12, '#f6ecdc');
      /* 가변 축전기: 붙박이 판(회색)과 돌아가는 판(초록)이 겹친 만큼 C */
      const half = (a, c) => { g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a, a + PI); g.closePath(); g.fillStyle = c; g.fill(); };
      const a = ang(s.C) - PI / 2;
      half(-PI / 2, '#b9c3cc');
      half(a - PI, 'rgba(31,127,76,.62)');
      g.save();
      g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, -PI / 2, PI / 2); g.closePath(); g.clip();
      half(a - PI, 'rgba(18,92,54,.55)');
      g.restore();
      pen.dot(g, cx, cy, small ? 4 : 8, '#3f4d59');
      pen.line(g, [[cx, cy], [cx + cos(a) * R, cy + sin(a) * R]], '#145a36', small ? 2.4 : 4);
      if (ui.k) pen.knob(g, cx + cos(a) * R * 1.02, cy + sin(a) * R * 1.02, CC, a + PI / 2, m.hot === 'C' || m.hold === 'C', small ? 10 : 13);
      pen.text(g, `C = ${trim(s.C, 1)} μF`, cx, cy - R - (small ? 15 : 27), small ? 13 : 17, {halo: 0, c: CC, w: 600});
      /* 스피커와 들리는 방송 */
      const hit = CAST.find(c => abs(F0(s) - c[1]) < .035), ys = y0 + H - (small ? 27 : 58), hide = ui.hide;
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) pen.dot(g, X + rw * .13 + i * (small ? 6 : 12), ys - (small ? 7 : 14) + j * (small ? 7 : 14), small ? 1.8 : 3.4, '#8a5f43');
      if (ui.cast) {
        if (!hide && hit && !still) for (let i = 0; i < 3; i++) { const u = (T * .9 + i / 3) % 1; g.beginPath(); g.arc(X + rw * .13 + (small ? 26 : 52), ys, (small ? 6 : 12) + u * (small ? 13 : 26), -.7, .7); g.strokeStyle = `rgba(35,96,196,${1 - u})`; g.lineWidth = small ? 1.8 : 3; g.stroke(); }
        pen.text(g, hide ? '?' : hit ? `${hit[0]} 방송` : '지지직', X + rw * .72, ys, small ? 13 : 18, {halo: 0, c: hide ? FQ : hit ? IC : C.mute, w: 600});
      } else pen.text(g, small ? `${num(s.L)} mH` : `코일 ${num(s.L)} mH`, X + rw * .72, ys, small ? 13 : 16, {halo: 0, c: LT, w: 600});
      /* 오른쪽 그래프 */
      card(g, P);
      const b = {x: P.x + (small ? 14 : 52), y: P.y + (small ? 26 : 48), w: P.w - (small ? 24 : 76), h: P.h - (small ? 50 : 98)}, px = small ? 12 : 14.5, XX = f => b.x + b.w * f / 3.6, wd = small ? 2.8 : 4.6;
      for (const f of [1, 2, 3]) { pen.line(g, [[XX(f), b.y + b.h], [XX(f), b.y + b.h + 5]], '#8b97a2', 1.5); pen.text(g, `${f}`, XX(f), b.y + b.h + (small ? 12 : 18), px, {halo: 0, c: C.soft}); }
      pen.text(g, '진동수 (kHz)', b.x + b.w / 2, b.y + b.h + (small ? 24 : 38), px, {halo: 0, c: FQ, w: 600});
      const B0 = {L: 10, C: 1, R: 20}, moved = s.L !== 10 || abs(s.C - 1) > .01 || s.R !== 20;
      if (ui.cross) {
        const Y = v => b.y + b.h * (1 - v / 215), xl = f => M.XL(f * 1000, s.L / 1000), xcc = (f, c) => M.XC(f * 1000, c * 1e-6), lo = c => 1e6 / (TAU * 1000 * c * 212);
        axes(g, b, '방해 (Ω)', C.soft, 1, small);
        if (!small) for (const v of [50, 100, 150, 200]) pen.text(g, `${v}`, b.x - 8, Y(v), px, {al: 'right', halo: 0, c: C.soft});
        plot(g, f => [XX(f), Y(xcc(f, 1))], lo(1), 3.6, 60, '#a3adb7', small ? 2 : 3.2, [6, 5]);
        plot(g, f => [XX(f), Y(xl(f))], 0, min(3.6, 3.4), 2, LC, wd);
        plot(g, f => [XX(f), Y(xcc(f, s.C))], lo(s.C), 3.6, 60, CC, wd);
        const F = F0(s);
        for (const [f, c] of [[F0(B0), '#8b97a2'], [F, FQ]]) { pen.line(g, [[XX(f), Y(0)], [XX(f), Y(xl(f))]], c, small ? 1.6 : 2.4, [5, 4]); pen.dot(g, XX(f), Y(xl(f)), small ? 4.6 : 7.5, c); }
        pen.text(g, '코일', XX(2.95), Y(xl(2.95)) - (small ? 10 : 16), px, {al: 'right', c: LT, w: 600});
        pen.text(g, small ? '1 μF' : '축전기 1 μF', XX(1.02) + (small ? 6 : 12), Y(xcc(1.02, 1)) - (small ? 5 : 8), px, {al: 'left', c: C.soft, w: 600});
        pen.text(g, small ? `${trim(s.C, 1)} μF` : `축전기 ${trim(s.C, 1)} μF`, XX(2.6), Y(xcc(2.6, s.C)) - (small ? 9 : 14), px, {c: CC, w: 600});
        return;
      }
      const Y = v => b.y + b.h * (1 - v / .56);
      axes(g, b, '전류', IC, 1, small);
      if (!small) for (const v of [.1, .2, .3, .4, .5]) pen.text(g, `${v}`, b.x - 8, Y(v), px, {al: 'right', halo: 0, c: C.soft});
      if (ui.cast) CAST.forEach(([n, f]) => {
        const v = hide ? 0 : resp(s, f), x = XX(f), on = !hide && hit && hit[0] === n;
        pen.line(g, [[x, Y(0)], [x, b.y + (small ? 4 : 6)]], '#d9cdef', small ? 1.4 : 2, [4, 4]);
        if (!hide) pen.line(g, [[x, Y(0)], [x, Y(v)]], on ? IC : 'rgba(35,96,196,.35)', small ? 5 : 9);
        pen.text(g, small ? n : `${n} 방송`, x + (small || n !== '가' ? 0 : -12) + (small || n !== '나' ? 0 : 4), b.y - (small ? 3 : 8) + (n === '나' || small ? 0 : 0), px, {c: on ? IC : C.soft, w: 600, halo: 0});
      });
      if (hide) { pen.text(g, '?', b.x + b.w * .72, b.y + b.h * .5, small ? 32 : 58, {halo: 0, c: '#b9a6dc', w: 600}); return; }
      if (moved && !ui.cast) plot(g, f => [XX(f), Y(resp(B0, f))], .05, 3.6, 170, '#a3adb7', small ? 2.2 : 3.4, [6, 5]);
      plot(g, f => [XX(f), Y(resp(s, f))], .05, 3.6, 220, IC, wd);
      const F = F0(s);
      pen.dot(g, XX(F), Y(HI(s)), small ? 4.6 : 7.5, FQ);
      if (!ui.cast) {
        pen.line(g, [[XX(F), Y(0)], [XX(F), Y(HI(s))]], 'rgba(160,58,148,.45)', small ? 1.6 : 2.4, [5, 4]);
        pen.chip(g, `${num(F, 2)} kHz`, clamp(XX(F) + (small ? 41 : 62), b.x + 30, b.x + b.w - (small ? 26 : 44)), Y(HI(s)) + (small ? 6 : 10), fs, {c: FQ, W: w});
      }
    },
  };

  Flow.add('B2-14', {parts: [one, all, radio]});
})();
