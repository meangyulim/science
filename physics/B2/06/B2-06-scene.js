/* B2-06 바이어스와 증폭 회로: 바이어스(작은 신호를 들어 올리기), 회로 설계(전원 하나를 나눠 쓰기).
   계산은 B2-06-model.js. 두 장면 모두 높이가 전압이다. 소리는 실제보다 수백 배 느리게 보여 준다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.B2_06;
  const {min, max, abs, round, PI, sin, cos, acos, hypot} = Math, TAU = PI * 2;
  const BASE = C.blue, BIAS = C.orange, BIAST = C.orangeT, COL = C.plum, CUT = C.red;
  const T = 2.6;   // 화면에서 신호 하나가 지나가는 시간(초)
  const bg = (g, w, h) => pen.fade(g, 0, 0, w, h, '#e9e3f7', '#f8f6fd');

  /* ── 두 장면이 같이 쓰는 그림 ── */
  const mic = (g, x, y, s) => {
    g.save();
    g.translate(x, y);
    g.rotate(.42);
    g.shadowColor = 'rgba(50,40,90,.28)';
    g.shadowBlur = 9 * s;
    g.shadowOffsetY = 4 * s;
    const b = g.createLinearGradient(-13 * s, 0, 13 * s, 0);
    b.addColorStop(0, '#39444f');
    b.addColorStop(.35, '#7d8b97');
    b.addColorStop(1, '#2c3640');
    pen.area(g, [[-13 * s, 16 * s], [13 * s, 16 * s], [8 * s, 82 * s], [-8 * s, 82 * s]], b);
    g.shadowColor = 'transparent';
    const r = 21 * s, c = g.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r * 1.05);
    c.addColorStop(0, '#fbfcfd');
    c.addColorStop(.45, '#bcc7d0');
    c.addColorStop(1, '#76838f');
    pen.dot(g, 0, 0, r, c);
    g.save();
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.clip();
    for (let i = -4; i <= 4; i++) {
      pen.line(g, [[i * 6 * s - r, -r], [i * 6 * s + r, r]], 'rgba(60,75,88,.28)', 1.1);
      pen.line(g, [[i * 6 * s + r, -r], [i * 6 * s - r, r]], 'rgba(60,75,88,.28)', 1.1);
    }
    g.restore();
    pen.box(g, -16 * s, 12 * s, 32 * s, 8 * s, 3 * s, '#a9b5bf');
    pen.box(g, -4 * s, 32 * s, 8 * s, 13 * s, 3 * s, BASE);
    g.restore();
    return [x - sin(.42) * 82 * s, y + cos(.42) * 82 * s];
  };
  /* 소리: 가운데 (x, y) 에서 a 쪽으로 퍼지는 물결 */
  const sound = (g, x, y, r, a, k, ph, c, n = 3) => {
    if (k < .02) return;
    for (let i = 0; i < n; i++) {
      const z = (i + (ph / TAU % 1 + 1) % 1) / n;
      g.beginPath();
      g.arc(x, y, r * (1 + z * 1.15), a - .62, a + .62);
      g.strokeStyle = c;
      g.globalAlpha = min(1, k * 1.4) * (1 - z) * .85;
      g.lineWidth = 2 + 2.4 * k;
      g.stroke();
    }
    g.globalAlpha = 1;
  };
  /* 오른쪽을 보는 스피커. d 는 떨림판이 나온 정도(−1 ~ 1) */
  const speaker = (g, x, y, s, d) => {
    const q = d * 5 * s;
    g.save();
    g.shadowColor = 'rgba(50,40,90,.25)';
    g.shadowBlur = 9 * s;
    g.shadowOffsetY = 4 * s;
    pen.box(g, x - 24 * s, y - 15 * s, 17 * s, 30 * s, 4 * s, '#4a5661');
    pen.area(g, [[x - 8 * s, y - 13 * s], [x + 17 * s, y - 36 * s], [x + 17 * s, y + 36 * s], [x - 8 * s, y + 13 * s]], '#8593a0');
    g.restore();
    const c = g.createLinearGradient(0, y - 34 * s, 0, y + 34 * s);
    c.addColorStop(0, '#5b4a80');
    c.addColorStop(.5, '#b7a4de');
    c.addColorStop(1, '#5b4a80');
    pen.area(g, [[x + q, y - 10 * s], [x + 18 * s, y - 33 * s], [x + 18 * s, y + 33 * s], [x + q, y + 10 * s]], c);
    g.beginPath();
    g.ellipse(x + 4 * s + q, y, 6 * s, 11 * s, 0, 0, TAU);
    g.fillStyle = '#3c3157';
    g.fill();
    pen.box(g, x + 15 * s, y - 39 * s, 7 * s, 78 * s, 3 * s, '#38434d');
  };
  /* 세로로 선 축전기(가로 도선 위) */
  const cap = (g, x, y, r) => { for (const d of [-1, 1]) pen.box(g, x + d * r * .36 - 2, y - r, 4, r * 2, 1.5, '#5d6b78'); };
  /* 세로 저항: 두 높이 사이가 길수록 몸통도 길다 */
  const resist = (g, x, a, b, W, bands) => {
    const L = max(1, b - a), H = clamp(L * .66, min(L, 8), 150), y = (a + b) / 2 - H / 2;
    pen.line(g, [[x, a], [x, b]], '#6b7884', W > 16 ? 4.5 : 3.4);
    const c = g.createLinearGradient(x - W / 2, 0, x + W / 2, 0);
    c.addColorStop(0, '#d9b98a');
    c.addColorStop(.35, '#fbeccd');
    c.addColorStop(1, '#c9a26c');
    g.save();
    g.shadowColor = 'rgba(60,40,20,.28)';
    g.shadowBlur = 5;
    g.shadowOffsetY = 2;
    pen.box(g, x - W / 2, y, W, H, min(W * .38, H / 2), c);
    g.restore();
    if (H > 20) bands.forEach((k, i) => pen.box(g, x - W / 2, y + H * (.2 + i * .19), W, max(2.4, min(7, H * .075)), 0, k));
  };
  const earth = (g, x, y, r) => [1, .62, .26].forEach((k, i) => pen.line(g, [[x - r * k, y + i * r * .42], [x + r * k, y + i * r * .42]], '#5d6b78', 3));
  /* 길 위를 흐르는 전하. c 는 지금까지 흐른 길이 */
  const flow = (g, x, a, b, gap, c, r, col, skip) => {
    for (let y = a + ((c % gap) + gap) % gap; y < b; y += gap) {
      if (skip && skip(y)) continue;
      pen.dot(g, x, y, r, '#fff');
      g.strokeStyle = col;
      g.lineWidth = r * .62;
      g.stroke();
    }
  };
  const wave = (g, f, a, b, c, W, dash, st = 2) => {
    const p = [];
    for (let x = a; x < b; x += st) p.push([x, f(x)]);
    p.push([b, f(b)]);
    pen.line(g, p, c, W, dash);
  };
  /* 조건에 맞는 곳만 다시 칠한다 */
  const mark = (g, f, test, a, b, c, W) => {
    let p = [];
    const put = () => { if (p.length > 1) pen.line(g, p, c, W); p = []; };
    for (let x = a; x <= b; x += 1.5) { if (test(x)) p.push([x, f(x)]); else put(); }
    put();
  };

  /* ── 1. 바이어스 ── */
  const TOP = 2.4;   // 컬렉터 전압 12 − 4v 가 베이스 전압 v 와 만나는 곳
  const P1 = s => ({...M.S1, bias: s.bias, amp: s.amp, flip: !!s.flip});
  const mid = s => (s.flip ? -s.bias : s.bias);
  const frac = z => (z >= 1 ? 0 : z <= -1 ? 1 : acos(z) / PI);
  const lowCut = s => frac(mid(s) / s.amp + 1e-9), highCut = s => frac((TOP - mid(s)) / s.amp + 1e-9);
  const span1 = s => {
    const p = P1(s), a = M.scene1(p, -s.amp), b = M.scene1(p, s.amp), over = mid(s) + s.amp > TOP + 1e-9;
    const vc0 = over ? (mid(s) - s.amp > TOP ? a.VC : TOP) : b.VC;
    return {b0: mid(s) - s.amp, b1: mid(s) + s.amp, i0: a.IB * 1e6, i1: min(b.IB * 1e6, 48), c0: a.IC * 1e3, c1: over ? 4.8 : b.IC * 1e3, v0: vc0, v1: max(a.VC, over ? b.VC : 0), out: (max(a.VC, over ? b.VC : 0) - vc0) / 2};
  };
  const word = s => {
    const a = lowCut(s), b = highCut(s);
    return a > .999 ? '소리 없음' : a > 0 && b > 0 ? '양쪽 잘림' : a > .48 || b > .48 ? '절반 잘림' : a + b > 0 ? '한쪽 잘림' : '온전함';
  };
  /* 작은 그래프: 물결 모양 그대로. f(위상) → 값, 잘린 곳은 붉게 */
  const little = (g, w, h, f, bad, lo, hi, c, base) => {
    const y = v => h - 9 - (h - 18) * (v - lo) / (hi - lo), F = x => y(f((x - 7) / (w - 14) * TAU * 2));
    if (base != null) pen.line(g, [[5, y(base)], [w - 5, y(base)]], C.line, 1.8);
    wave(g, F, 7, w - 7, c, 3);
    mark(g, F, x => bad((x - 7) / (w - 14) * TAU * 2), 7, w - 7, CUT, 3);
  };
  const S1 = (bias, amp = .6, flip = 0) => ({bias, amp, flip});
  const geo1 = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 4), x1 = w - (small ? 4 : 18), B = x1 - x0;
    const yT = A.y0 + (small ? 32 : 66), k = (h - (small ? 24 : 42) - yT) / 13.2, y0 = yT + 12 * k;
    const bw = small ? 42 : clamp(B * .105, 60, 80), xt = x0 + B * (small ? .425 : .43), g0 = small ? 11 : 22;
    return {x0, x1, B, yT, k, y0, bw, xt, xi0: x0 + (small ? 17 : 30), xi1: xt - bw / 2 - g0, xo0: xt + bw / 2 + g0, xo1: x1 - (small ? 62 : clamp(B * .165, 96, 126)), Y: v => y0 - v * k, K: TAU / (small ? 74 : 124), s: small ? .56 : 1};
  };
  const bias = {
    k: '바이어스', nick: '바이어스로 들어 올리기', s: S1(0), b: S1(0), act: 'bias', cols: '1fr 1.05fr 1.15fr 1.1fr',
    n: {
      bias: {i: 1, at: [0, 0], n: '바이어스 전압', u: 'V', d: 1, min: 0, max: 2.4, step: .1, c: BIAS, t: BIAST},
      amp: {i: 1, at: [0, 1], n: '마이크 신호', u: 'V', d: 1, min: .2, max: 1.2, step: .1, c: BASE, fmt: x => '±' + num(x, 1)},
      vB: {
        at: [1, .5], n: '베이스 전압', u: 'V', c: BASE, f: s => span1(s).b0 * 10 + span1(s).b1, fmt: (x, s) => `${num(span1(s).b0, 1)} ~ ${num(span1(s).b1, 1)}`, tag: () => '',
        e: s => `${tint(BIAST, num(mid(s), 1) + ' V')} ± ${tint(BASE, num(s.amp, 1) + ' V')}`,
        pic: (g, w, h, m) => { const s = m.s, f = p => mid(s) + s.amp * sin(p); little(g, w, h, f, p => f(p) < 0 || f(p) > TOP, -1.4, 3.7, BASE, 0); },
      },
      IC: {
        at: [2, .5], n: '컬렉터 전류', u: 'mA', c: COL, f: s => span1(s).c0 * 10 + span1(s).c1, fmt: (x, s) => `${num(span1(s).c0, 1)} ~ ${num(span1(s).c1, 1)}`, tag: () => '',
        e: s => `베이스 전류 ${tint(BASE, `${num(span1(s).i0)} ~ ${num(span1(s).i1)} μA`)} × 100`,
        pic: (g, w, h, m) => { const p = P1(m.s); little(g, w, h, q => M.scene1(p, M.sig(p.amp, q)).IC * 1e3, q => { const z = M.scene1(p, M.sig(p.amp, q)); return !z.on || z.clip; }, -.4, 5.4, COL, 0); },
      },
      out: {
        at: [3, .5], n: '스피커로 나가는 신호', u: 'V', d: 1, c: COL, f: s => span1(s).out, fmt: x => '±' + num(x, 1), tag: word,
        e: s => `컬렉터 전압 ${tint(COL, `${num(span1(s).v0, 1)} ~ ${num(span1(s).v1, 1)} V`)}`,
        pic: (g, w, h, m) => { const p = P1(m.s), c = (span1(m.s).v0 + span1(m.s).v1) / 2; little(g, w, h, q => M.scene1(p, M.sig(p.amp, q)).VC - c, q => { const z = M.scene1(p, M.sig(p.amp, q)); return !z.on || z.clip; }, -5.2, 5.2, COL, 0); },
      },
    },
    l: [['bias', 'vB', '통째로 들어 올려요'], ['amp', 'vB'], ['vB', 'IC', '0 V를 넘어야 흘러요'], ['IC', 'out', '저항 2 kΩ을 지나요']],
    enter(m) { m.mem.ph = m.mem.ph == null ? 1.1 : m.mem.ph; m.mem.c = m.mem.c || 0; },
    claim({s}) {
      const a = lowCut(s), b = highCut(s);
      if (a > .999) return '늘 0 V 아래라서<br>전류가 흐르지 않아요';
      if (a > 0 && b > 0) return '신호가 너무 커서<br>양쪽이 다 잘려요';
      if (a > .48) return '바이어스가 없으니<br>신호의 절반이 사라져요';
      if (a > 0) return '조금 낮아서<br>신호의 한쪽이 잘려요';
      if (b > 0) return '너무 높이 올려서<br>반대쪽이 잘려요';
      return `±${num(s.amp, 1)} V가 온전하게<br>±${num(span1(s).out, 1)} V로 커져요`;
    },
    steps: [
      {
        k: '예상', h: '마이크 신호를 넣으면<br>스피커로는 무엇이 나올까요?', p: '마이크가 만든 작은 전압이 0 V 위아래로 출렁이며 트랜지스터의 베이스로 들어가요. 스피커는 컬렉터 쪽에 이어져 있어요.',
        s: S1(0), show: [], ui: {q: 1}, ask: ['모양 그대로 커져요', '절반이 사라져요', '더 빠르게 떨려요'], ok: 1,
        a: {
          h: '커지긴 했는데<br>절반이 사라졌어요', show: ['out'], ui: {},
          p: ['커진 것은 맞아요. 하지만 0 V보다 낮은 절반은 나오지 못했어요. 이러면 소리가 찌그러져요.', '맞아요. 0 V보다 낮은 절반이 나오지 못했어요. 이러면 소리가 찌그러져요.', '떨리는 빠르기는 그대로예요. 그 대신 0 V보다 낮은 절반이 나오지 못했어요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '막힘', h: '0 V보다 낮아지면<br>전류의 문이 닫혀요', p: '베이스(p형)가 이미터(n형)보다 전압이 높을 때만 전류가 흘러요. 이때가 순방향이에요. 낮아지면 역방향이라 베이스 전류도 컬렉터 전류도 0이에요.',
        s: S1(0), show: ['vB', 'IC'], lit: ['vB', 'IC'], ui: {gate: 1},
      },
      {
        k: '들어 올리기', h: '잘리지 않게<br>신호를 들어 올려 보세요', p: '왼쪽의 주황색 손잡이를 위로 끌어 보세요.',
        s: S1(0), show: ['vB', 'IC'], ui: {k: 1, hint: 1}, need: m => lowCut(m.s) === 0,
        a: {h: '0 V 위로 올라오니<br>모양이 온전해졌어요', p: '신호 밑에 늘 깔아 두는 이 직류 전압을 <b>바이어스</b>라고 해요. 이제 가장 낮은 순간에도 순방향이에요.', show: ['vB', 'IC', 'out'], ui: {k: 1}},
      },
      {
        k: '100배', h: '베이스 전류의 100배가<br>컬렉터로 흘러요', p: '베이스로는 겨우 8 ~ 32 μA가 흘러요. 작지만 이 전류가 있어야 큰 전류의 문이 열려요. 커진 신호의 에너지는 트랜지스터가 아니라 12 V 전원에서 나와요.',
        s: S1(1), show: ['vB', 'IC'], lit: ['vB', 'IC'], ui: {cur: 1},
      },
      {
        k: '스피커', h: '컬렉터 전압이 4배로<br>크게 출렁여요', p: '전류가 늘면 저항에 걸리는 전압이 커져서 컬렉터 전압은 내려가요. 그래서 위아래가 뒤집혀요. 축전기는 출렁이는 부분만 스피커로 보내요.',
        s: S1(1), lit: ['IC', 'out'], ui: {sp: 1},
      },
      {
        k: '너무 높이', h: '너무 높이 올리면<br>반대쪽이 잘려요', p: '컬렉터 전압이 베이스 전압까지 내려오면 더 내려갈 곳이 없어요. 바이어스는 높을수록 좋은 게 아니라 가운데가 좋아요.',
        s: S1(2.2), lit: ['bias', 'vB', 'out'], ui: {k: 1, lim: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => bias.claim(m), p: '여기서는 0 V만 넘으면 흐른다고 봤어요. 실제로는 0.7 V쯤 필요해요. 소리는 아주 느리게 보여 줘요. <b>컬렉터 전류 = 100 × 베이스 전류</b>', s: S1(1), ui: {k: 1, lim: 1}},
      {
        k: '문제', tasks: [
          {
            h: '큰 신호 ±1.2 V를<br>하나도 안 잘리게 해 보세요', p: '바이어스를 맞추고 확인을 눌러 보세요. 붉은 곳이 잘린 부분이에요.',
            s: S1(.4, 1.2), show: ['vB'], fix: ['amp'], ui: {k: 1}, btn: '확인', ok: m => lowCut(m.s) === 0 && highCut(m.s) === 0,
            yes: '맞았어요. 딱 가운데인 1.2 V예요', yp: '베이스 전압이 0 ~ 2.4 V로 꽉 차요. 0 V 아래에서는 전류가 끊기고, 2.4 V를 넘으면 컬렉터 전압이 바닥에 닿아요.',
            no: ({s}) => (lowCut(s) > highCut(s) ? '베이스 전압이 0 V보다 낮은 순간이 남아 있어요. 조금 더 올려 보세요.' : '이번에는 위쪽이 잘렸어요. 조금 내려 보세요.'),
          },
          {
            h: '바이어스 전지를<br>거꾸로 끼우면 어떻게 될까요?', p: '지금은 1.0 V로 들어 올린 채 ±0.6 V 신호를 넣고 있어요.',
            s: S1(1), fix: 1, ask: ['뒤집힌 소리가 나요', '소리가 나지 않아요', '절반만 들려요'], ok: 1, then: m => m.set({flip: 1}),
            yes: '맞았어요. 소리가 안 나요', yp: '베이스 전압이 −1.6 ~ −0.4 V가 돼요. 늘 역방향이라 베이스 전류도 컬렉터 전류도 흐르지 않아요.',
            why: ['뒤집힌 신호가 나오려면 전류가 흘러야 해요. 베이스 전압이 몇 V에서 몇 V 사이가 되는지 셈해 보세요.', '', '절반이 들리려면 0 V를 넘는 순간이 있어야 해요. 가장 높을 때가 몇 V인지 보세요.'],
          },
          {
            h: '바이어스를 0.2 V만 주면<br>언제 전류가 끊길까요?', p: '신호는 ±0.6 V예요. 지금은 바이어스가 없어서 신호가 (−)인 동안 내내 끊겨요.',
            s: S1(0), fix: 1, show: ['vB'], ask: ['신호가 (−)일 때 내내', '신호가 −0.2 V보다 낮을 때', '끊기지 않아요'], ok: 1, then: m => m.to({bias: .2}),
            yes: '맞았어요. 0.2 V만큼만 살아나요', yp: '베이스 전압은 바이어스와 신호를 더한 값이에요. 0.2 V에 −0.2 V를 더하면 0 V라서 그보다 낮을 때만 끊겨요.',
            why: ['바이어스 0.2 V를 더하는 것을 빠뜨렸어요. 신호가 −0.1 V일 때 베이스 전압은 몇 V일까요?', '', '신호는 −0.6 V까지 내려가요. 여기에 0.2 V를 더해도 0 V가 넘을까요?'],
          },
          {
            h: '베이스로 가는 선을 끊으면<br>컬렉터 전류는 어떻게 될까요?', p: '베이스 전류는 컬렉터 전류의 100분의 1밖에 안 돼요.',
            s: S1(1), fix: 1, lit: ['IC'], ask: ['거의 그대로예요', '100분의 1만큼 줄어요', '0이 돼요'], ok: 2, after: {off: 1}, show: ['vB', 'IC'], keep: 1, then: m => { m.show = []; m.lit = []; },
            yes: '맞았어요. 0이 돼요', yp: '베이스 전류는 아주 작지만 0이 아니에요. 0으로 보면 컬렉터 전류 100 × 0도 0이 되어 버려요.',
            why: ['컬렉터 전류는 베이스 전류의 100배예요. 베이스 전류가 0이면 몇 배를 해도 얼마일까요?', '컬렉터 전류에 베이스 전류가 더해지는 것이 아니에요. 100을 곱하는 거예요.', ''],
          },
        ],
      },
    ],
    knobs(m) { const G = m.mem.G; return G && m.ui.k ? [{id: 'bias', x: G.xi0, y: G.Y(mid(m.s)), r: 34}] : []; },
    grab(m) { m.ui.hint = 0; },
    pull(m, id, x, y) { const G = m.mem.G; m.set({bias: clamp(round((G.y0 - y) / G.k * 10) / 10, 0, 2.4)}, 'bias'); },
    tick(m, e) {
      const q = m.mem, z = M.scene1(P1(m.s), M.sig(m.s.amp, q.ph || 0));
      q.ph = (q.ph || 0) + e * TAU / T * (m.ui.gate ? .7 : 1);
      if (!m.ui.off) q.c = (q.c || 0) + z.IC * 1e3 * 34 * e;
      q.cb = (q.cb || 0) + z.IB * 1e6 * 1.6 * e;
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, fs = m.fs, G = m.mem.G = geo1(m), q = m.mem, {Y, xi0, xi1, xo0, xo1, xt, bw, k, K} = G, ph = q.ph || 0, p = P1(s), b = mid(s);
      const at = z => (ui.off ? {vB: b + M.sig(p.amp, z), VC: 12, IC: 0, IB: 0, on: false, clip: false} : M.scene1(p, M.sig(p.amp, z)));
      const now = at(ph), fi = x => ph + K * (xi1 - x), fo = x => ph - K * (x - xo0), lw = small ? 3 : 4.4;
      bg(g, w, h);
      /* 들어가는 쪽 */
      const top = Y(4.3), bot = Y(-1.2) + (small ? 3 : 8);
      pen.box(g, xi0, top, xi1 - xi0, bot - top, 6, 'rgba(255,255,255,.72)');
      pen.box(g, xi0, Y(0), xi1 - xi0, bot - Y(0), 4, 'rgba(226,84,66,.17)');
      if ((ui.lim || highCut(s) > 0) && !ui.q) pen.box(g, xi0, top, xi1 - xi0, Y(TOP) - top, 4, 'rgba(226,84,66,.13)');
      if (abs(b) > .01) {
        g.fillStyle = 'rgba(240,140,50,.27)';
        g.fillRect(xi0, min(Y(0), Y(b)), xi1 - xi0, abs(b) * k);
        pen.line(g, [[xi0, Y(b)], [xi1, Y(b)]], BIAS, 1.6, [6, 5]);
      }
      /* 나오는 쪽 */
      pen.box(g, xo0, Y(12), xo1 - xo0, 12 * k, 6, 'rgba(255,255,255,.72)');
      pen.line(g, [[xi0, Y(0)], [xo1, Y(0)]], '#7c8a96', 2.2);
      pen.line(g, [[xt, Y(12)], [xo1, Y(12)]], '#7c8a96', 2.2);
      const rt = small ? xo1 + 4 : xo1 + 6;
      pen.text(g, '12 V', rt, Y(12), small ? 13 : 15, {al: 'left', c: C.soft, w: 600});
      pen.text(g, '0 V', rt, Y(0), small ? 13 : 15, {al: 'left', c: C.soft, w: 600});
      /* 마이크와 선 */
      const mx = G.x0 + (small ? 44 : 84), my = Y(small ? 10.3 : 9.6), end = mic(g, mx, my, G.s), yb = Y(b);
      g.beginPath();
      g.moveTo(end[0], end[1]);
      g.bezierCurveTo(end[0] - 8, end[1] + (small ? 16 : 34), xi0, yb - (small ? 30 : 60), xi0, yb);
      g.strokeStyle = '#46525d';
      g.lineWidth = small ? 2.6 : 4;
      g.stroke();
      sound(g, mx + 2 * G.s, my - 2 * G.s, (small ? 15 : 30), -.55, s.amp / 1.2, -ph, BASE);
      /* 베이스로 들어가는 물결 */
      const yi = x => Y(b + M.sig(p.amp, fi(x)));
      wave(g, yi, xi0, xi1, BASE, lw);
      if (!ui.q && !ui.off) mark(g, yi, x => { const z = at(fi(x)); return !z.on || z.clip; }, xi0, xi1, CUT, lw);
      const cu = !now.on || now.clip, yp = Y(2.35);
      pen.line(g, [[xi1, Y(now.vB)], ui.off ? [xi1 + (xt - bw / 2 - xi1) * .3, mix(Y(now.vB), yp, .3)] : [xt - bw / 2, yp]], '#6b7884', small ? 2.6 : 3.6);
      if (ui.off) for (const d of [-1, 1]) pen.line(g, [[xi1 + 4 - 6 * d, yp - 20], [xi1 + 4 + 6 * d, yp - 32]], CUT, 3);
      pen.dot(g, xi1, Y(now.vB), small ? 4.4 : 6, ui.q ? BASE : cu ? CUT : BASE);
      /* 전원에서 땅까지 */
      const y5 = Y(5.2), R = small ? 14 : 22;
      pen.line(g, [[xt, Y(12)], [xt, y5]], '#6b7884', small ? 3 : 4.5);
      pen.line(g, [[xt, Y(0)], [xt, Y(0) + (small ? 6 : 12)]], '#6b7884', small ? 3 : 4.5);
      earth(g, xt, Y(0) + (small ? 6 : 12), small ? 10 : 15);
      if (!ui.q) flow(g, xt, Y(12), y5, small ? 15 : 24, q.c || 0, small ? 3.2 : 4.6, COL);
      resist(g, xt, Y(10.9), Y(6.5), R, ['#c23a2b', '#2b2b2b', '#c23a2b']);
      /* n · p · n */
      const xa = xt - bw / 2, o = min(1, now.IC * 1e3 / 4.8), cl = !now.on;
      g.save();
      g.shadowColor = 'rgba(50,40,90,.3)';
      g.shadowBlur = 9;
      g.shadowOffsetY = 3;
      pen.box(g, xa, y5, bw, Y(0) - y5, small ? 6 : 10, '#cfdcf4');
      g.restore();
      pen.box(g, xa, y5, bw, Y(2.95) - y5, [small ? 6 : 10, small ? 6 : 10, 0, 0], '#cfdcf4');
      pen.box(g, xa, Y(1.75), bw, Y(0) - Y(1.75), [0, 0, small ? 6 : 10, small ? 6 : 10], '#cfdcf4');
      g.fillStyle = ui.q ? '#f7cfcc' : cl ? '#ee9c92' : '#f9d3cd';
      g.fillRect(xa, Y(2.95), bw, Y(1.75) - Y(2.95));
      if (!ui.q && o > .005) {
        const W = max(5, bw * .72 * o);
        g.fillStyle = 'rgba(160,58,148,.3)';
        g.fillRect(xt - W / 2, y5, W, Y(0) - y5);
        const n = W > bw * .4 ? 3 : W > bw * .2 ? 2 : 1;
        for (let i = 0; i < n; i++) flow(g, xt + (i - (n - 1) / 2) * W / 3, y5, Y(0), small ? 14 : 22, (q.c || 0) + i * 9, small ? 2.6 : 3.8, COL);
      }
      if (!ui.q && cl) {
        pen.box(g, xa - 3, Y(2.35) - (small ? 3 : 4.5), bw + 6, small ? 6 : 9, 3, CUT);
      }
      if (!small) {
        const d = {c: '#33507e', w: 600, halo: 4, hc: 'rgba(232,239,251,.9)', al: 'center'};
        pen.text(g, 'n', xa + 12, Y(4.55), 15, d);
        pen.text(g, 'p', xa + 12, Y(2.35), 15, {...d, c: '#8c2f25', hc: 'rgba(250,222,218,.9)'});
        pen.text(g, 'n', xa + 12, Y(.55), 15, d);
      }
      /* 작은 베이스 전류 */
      if (ui.cur && now.IB > 0) {
        const x9 = xt - bw / 2, L = x9 - xi1;
        for (let i = 0; i < 2; i++) { const z = ((q.cb || 0) / L / 6 + i / 2) % 1; pen.dot(g, xi1 + L * z, mix(Y(now.vB), yp, z), small ? 2.4 : 3.2, BASE); }
      }
      /* 컬렉터에서 나오는 물결 */
      const yo = x => Y(at(fo(x)).VC), sx = xo1 + (small ? 27 : 50), sy = Y(6), cx = xo1 + (small ? 7 : 14);
      if (ui.q) {
        const X = (xo0 + xo1) / 2;
        g.strokeStyle = '#b3a3d6';
        g.lineWidth = 2.4;
        g.setLineDash([8, 7]);
        g.beginPath();
        g.roundRect(xo0 + 8, Y(10.6), xo1 - xo0 - 16, 9 * k, 14);
        g.stroke();
        g.setLineDash([]);
        pen.text(g, '?', X, Y(6.1), small ? 46 : 84, {c: '#7d57c2', w: 600, halo: 0});
      } else {
        pen.line(g, [[xt + bw / 2, Y(4.6)], [xo0, Y(now.VC)]], '#6b7884', small ? 2.6 : 3.6);
        g.save();
        g.beginPath();
        g.rect(xo0, m.A.y0, xo1 - xo0, Y(0) - m.A.y0);
        g.clip();
        /* 잘리지 않았다면 나왔을 모양 */
        if (lowCut(s) + highCut(s) > 0 && lowCut(s) < 1 && !ui.off) wave(g, x => Y(12 - 4 * (b + M.sig(p.amp, fo(x)))), xo0, xo1, 'rgba(160,58,148,.42)', small ? 1.8 : 2.4, [5, 5]);
        if (ui.lim || highCut(s) > 0) wave(g, x => Y(b + M.sig(p.amp, fo(x))), xo0, xo1, 'rgba(35,96,196,.55)', small ? 1.8 : 2.4);
        g.restore();
        wave(g, yo, xo0, xo1, COL, lw);
        mark(g, yo, x => { const z = at(fo(x)); return !z.on || z.clip; }, xo0, xo1, CUT, lw);
        pen.dot(g, xo0, Y(now.VC), small ? 4.4 : 6, cu ? CUT : COL);
        pen.line(g, [[xo1, yo(xo1)], [cx - 4, sy]], '#6b7884', small ? 2.6 : 3.6);
      }
      pen.line(g, [[cx + 4, sy], [sx - 20 * G.s, sy]], '#6b7884', small ? 2.6 : 3.6);
      cap(g, cx, sy, small ? 10 : 17);
      const c0 = (span1(s).v0 + span1(s).v1) / 2, lo = ui.off || ui.q ? 0 : span1(s).out / 4.8, d = ui.off || ui.q ? 0 : (c0 - at(fo(xo1)).VC) / 4.8;
      speaker(g, sx, sy, small ? .62 : 1, d);
      sound(g, sx + (small ? 10 : 18), sy, small ? 9 : 17, 0, lo, ph, COL, 2);
      /* 이름표 */
      const px = small ? 13 : 16;
      pen.text(g, '마이크', mx + (small ? 0 : -30), my + (small ? 36 : -26), px, {c: C.ink, w: 600, al: small ? 'left' : 'right'});
      pen.text(g, '스피커', sx - (small ? 4 : 0), sy + (small ? 34 : 56), px, {c: C.ink, w: 600});
      if (!small) {
        pen.text(g, '전원', xt, Y(12) - 14, 15, {c: C.soft, w: 600});
        if (xi1 - xi0 < 235 && (ui.k || abs(b) > .01)) pen.text(g, '베이스 전압', xi1 - 2, Y(-1.2) + 22, 15, {c: BASE, w: 600, al: 'right'});
        else pen.text(g, '베이스 전압', xi1 - 2, Y(max(b, 0) + s.amp) - 20, 15, {c: BASE, w: 600, al: 'right'});
        const z = span1(s), under = ui.off || z.v0 - b - s.amp > 1.8;
        if (!ui.q) pen.text(g, '컬렉터 전압', (xo0 + xo1) / 2, ui.off ? Y(12) + 20 : under ? Y(z.v0) + 20 : Y(z.v1) - 20, 15, {c: COL, w: 600});
      }
      if (ui.k || (abs(b) > .01 && !ui.gate)) {
        const t = `바이어스 ${num(b, 1)} V`;
        if (small) pen.chip(g, t, xi0 + (ui.k ? 20 : -8), Y(b < 0 ? .9 : max(b, .5) + max(s.amp, .6)) - 15, 13, {al: 'left', c: BIAST, W: w});
        else pen.chip(g, t, xi0 + (ui.k ? 22 : -6), Y(b < 0 ? 0 : b + s.amp) - 26, 15, {al: 'left', c: BIAST, W: w});
      }
      if (ui.gate) {
        pen.chip(g, cl ? '역방향: 막힘' : '순방향: 흐름', xt, Y(5.95), small ? 13 : 16, {c: cl ? CUT : C.green, W: w});
        pen.text(g, small ? '0 V 아래: 막혀요' : '0 V보다 낮은 곳: 막혀요', (xi0 + xi1) / 2, h - (small ? 9 : 17), px, {c: CUT, w: 600});
      }
      if (ui.cur) {
        if (small) pen.chip(g, `${num(now.IB * 1e6)} μA → ${num(now.IC * 1e3, 1)} mA`, xt, Y(5.95), 13, {c: COL, W: w});
        else {
          pen.chip(g, `베이스로 ${num(now.IB * 1e6)} μA`, xi1 - 4, Y(-1.2) + 24, 16, {al: 'right', c: BASE});
          pen.chip(g, `컬렉터로 ${num(now.IC * 1e3, 1)} mA`, xt - R / 2 - 10, Y(8.6), 16, {al: 'right', c: COL});
        }
      }
      if (ui.sp) {
        if (small) pen.chip(g, `${num(now.vB, 1)} V → ${num(now.VC, 1)} V`, xt, Y(5.95), 13, {c: COL, W: w});
        else {
          pen.chip(g, '축전기', cx, sy - 36, 15, {c: C.soft, W: w});
          pen.chip(g, `${G.B < 660 ? '저항에' : '저항에 걸린 전압'} ${num(12 - now.VC, 1)} V`, xt - R / 2 - 10, Y(8.6), 15, {al: 'right', c: COL});
        }
      }
      if (ui.lim && highCut(s) > 0) pen.chip(g, small ? '바닥에 닿았어요' : '베이스 전압에 닿았어요', (xo0 + xo1) / 2, small ? Y(11) : Y(span1(s).v1) - 50, small ? 13 : 15, {c: CUT, W: w});
      if (ui.k) {
        if (ui.hint && !still) pen.arrow(g, xi0 + (small ? 0 : 0), yb - 20, xi0, yb - (small ? 44 : 66) - sin(m.t * 4) * 5, BIAS, small ? 5 : 7);
        pen.knob(g, xi0, yb, BIAS, 'y', m.hot === 'bias' || m.hold === 'bias', small ? 12 : 14);
      }
    },
  };

  /* ── 2. 회로 설계: 전원 하나를 저항으로 나눠 쓴다 ── */
  const EX = {Vcc: 12, R1: 40, R2: 10, Vbe: .7, Re: 1.7, Rc: 5, amp: .1};
  const S2 = o => ({...EX, ...o});
  const P2 = s => ({Vcc: s.Vcc, R1: s.R1 * 1e3, R2: s.R2 * 1e3, Vbe: s.Vbe, Re: s.Re * 1e3, Rc: s.Rc * 1e3, beta: 100, amp: s.amp});
  const dc = s => M.scene2(P2(s), 0);
  const swing = s => { const p = P2(s), a = M.scene2(p, -s.amp), b = M.scene2(p, s.amp); return {a, b, low: !a.on || (dc(s).on && !a.on), high: b.clip, out: abs(a.VC - b.VC) / 2}; };
  const geo2 = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 4 : 0), x1 = w - (small ? 4 : 16), B = x1 - x0;
    const yT = A.y0 + (small ? 18 : 40), y0 = h - (small ? 20 : 38);
    return {x0, x1, B, yT, y0, xa: x0 + (small ? 26 : 44), xL: x0 + B * (small ? .37 : .39), xR: x0 + B * (small ? .62 : .63), pw: small ? 58 : clamp(B * .15, 92, 124), ph: small ? 27 : 52};
  };
  const design = {
    k: '회로 설계', nick: '전원 하나로 바이어스 만들기', s: S2(), b: S2(), act: 'R2', cols: '1.05fr 1.1fr 1.1fr 1.15fr',
    n: {
      R2: {i: 1, at: [0, 0], n: '아래쪽 저항 R₂', u: 'kΩ', d: 1, min: 2, max: 20, step: .5, x0: 2, c: BIAS, t: BIAST, fmt: x => trim(x)},
      Rc: {i: 1, at: [0, 1], n: '컬렉터 저항', u: 'kΩ', d: 1, min: 1, max: 10, step: .5, x0: 1, c: C.green, fmt: x => trim(x)},
      VB: {at: [1, 0], n: '베이스 전압', u: 'V', d: 1, c: BASE, f: s => dc(s).vB, e: s => `${trim(s.Vcc)} V × ${tint(BIAST, trim(s.R2))} ÷\u00a0(${trim(s.R1)}\u00a0+\u00a0${tint(BIAST, trim(s.R2))})`},
      IC: {at: [2, 0], n: '컬렉터 전류', u: 'mA', d: 2, c: COL, f: s => dc(s).IC * 1e3, e: s => (dc(s).on ? `(${tint(BASE, num(dc(s).vB, 1) + ' V')} −\u00a0${trim(s.Vbe)}\u00a0V) ÷\u00a0${trim(s.Re)}\u00a0kΩ` : `${trim(s.Vbe)} V보다 낮아서 안 흘러요`)},
      VC: {at: [3, 0], n: '컬렉터 전압', u: 'V', d: 1, c: COL, f: s => dc(s).VC, e: s => (dc(s).clip ? '베이스 전압까지 내려왔어요' : `${trim(s.Vcc)} V − ${tint(COL, num(dc(s).IC * 1e3, 2) + ' mA')} × ${tint(C.green, trim(s.Rc) + ' kΩ')}`)},
      out: {at: [3, 1], n: '스피커로 나가는 신호', u: 'V', d: 2, c: COL, f: s => swing(s).out, fmt: x => '±' + num(x, 2), e: s => (swing(s).low || swing(s).high ? '신호가 잘렸어요' : `±${trim(s.amp, 2)} V × ${tint(C.green, trim(s.Rc) + ' kΩ')} ÷ ${trim(s.Re)} kΩ`)},
    },
    l: [['R2', 'VB', '클수록 큰 몫'], ['VB', 'IC', s => `${trim(s.Vbe)} V 낮은 이미터`], ['IC', 'VC', '흐를수록 내려가요'], ['Rc', 'VC'], ['Rc', 'out', '클수록 크게 출렁여요']],
    enter(m) { m.mem.ph = m.mem.ph || 0; m.mem.c = m.mem.c || 0; m.mem.d = m.mem.d || 0; },
    claim({s}) {
      const z = dc(s), q = swing(s);
      if (!z.on) return `베이스가 ${trim(s.Vbe)} V보다 낮아서<br>전류가 흐르지 않아요`;
      if (z.clip) return '컬렉터가 베이스까지 내려와<br>신호를 키우지 못해요';
      if (q.low || q.high) return q.high ? '컬렉터가 너무 낮아서<br>신호의 한쪽이 잘려요' : '베이스가 너무 낮아서<br>신호의 한쪽이 잘려요';
      return `컬렉터 ${num(z.VC, 1)} V에서<br>신호가 ${num(q.out / s.amp, 1)}배로 커져요`;
    },
    steps: [
      {
        k: '예상', h: '12 V를 두 저항으로 나누면<br>가운데는 몇 V일까요?', p: '바이어스 전지를 따로 두지 않고 전원 하나에서 얻어요. 위쪽 저항 R₁은 40\u00a0kΩ, 아래쪽 저항 R₂는 10\u00a0kΩ이에요. 0 V에서 잰 전압을 골라 보세요.',
        s: S2(), show: [], ui: {only: 1, qB: 1}, ask: ['9.6 V', '2.4 V', '6 V'], ok: 1,
        a: {
          h: '가운데는 2.4 V예요.<br>베이스를 여기에 이어요', show: ['VB'], ui: {only: 1},
          p: ['9.6 V는 위쪽 저항 R₁에 걸린 전압이에요. 베이스 전압은 0 V에서 재니까 아래쪽 R₂의 몫인 2.4 V예요.', '맞아요. 저항이 4 : 1이라 12 V도 9.6 V와 2.4 V로 나뉘고, 베이스 전압은 아래쪽 R₂의 몫이에요.', '저항이 같을 때만 절반이에요. 지금은 4 : 1이라 아래쪽 R₂의 몫은 12 V의 5분의 1이에요.'],
        },
      },
      {
        k: '이미터', h: '이미터는 베이스보다<br>0.7 V 낮아요', p: '전류가 흐르는 동안 베이스와 이미터 사이에는 늘 0.7 V쯤 걸려요. 그래서 이미터는 2.4\u00a0−\u00a00.7\u00a0=\u00a01.7\u00a0V예요.',
        s: S2(), show: ['VB'], lit: ['VB'], ui: {noC: 1, step: 1},
      },
      {
        k: '전류', h: '1.7 V가 1.7 kΩ에 걸려<br>1 mA가 흘러요', p: '이 전류가 거의 그대로 컬렉터 전류예요. 베이스로는 그 100분의 1인 10 μA만 들어가서, 전압을 나눌 때는 없는 셈 쳐도 돼요.',
        s: S2(), show: ['VB', 'IC'], lit: ['VB', 'IC'], ui: {noC: 1, cur: 1},
      },
      {
        k: '컬렉터', h: '컬렉터 저항에서 5 V가 떨어져<br>7 V가 남아요', p: '컬렉터 7 V, 베이스 2.4 V, 이미터 1.7 V. 이 차례로 높아야 신호를 키울 수 있어요.',
        s: S2(), show: ['VB', 'IC', 'VC'], lit: ['IC', 'Rc', 'VC'], ui: {drop: 1, cur: 1},
      },
      {
        k: '신호', h: '0.1 V가 들어와서<br>0.29 V로 나가요', p: '마이크는 베이스 쪽, 스피커는 컬렉터 쪽이에요. 축전기가 직류를 막아 바이어스를 지켜 주고, 출렁이는 부분만 지나가게 해요. 두 화면의 눈금은 같아요.',
        s: S2(), lit: ['Rc', 'out'], ui: {sig: 1, cur: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => design.claim(m), p: 'R₂를 2.5 kΩ이나 17 kΩ으로 바꾸면 신호가 잘려요. <b>V<sub>B</sub> = V<sub>CC</sub>R₂ ÷ (R₁ + R₂)</b>', s: S2(), ui: {sig: 1, cur: 1}},
      {
        k: '문제', tasks: [
          {
            h: '이 회로에서<br>이미터는 몇 V일까요?', p: '전원 9 V를 R₁ 20\u00a0kΩ과 R₂ 10\u00a0kΩ으로 나눠 베이스에 이었어요. 베이스와 이미터 사이에는 0.6 V가 걸리고, 베이스 전류는 무시해요.',
            s: S2({Vcc: 9, R1: 20, R2: 10, Vbe: .6, Re: 2.4, Rc: 3}), show: [], fix: 1, ui: {quiz: 1}, ask: ['5.4 V', '3 V', '2.4 V'], ok: 2, after: {quiz: 0},
            yes: '맞았어요. 2.4 V예요', yp: '베이스는 9 × 10 ÷ 30 = 3 V, 이미터는 그보다 0.6 V 낮은 2.4 V예요. 이미터에 이은 저항의 크기와는 상관이 없어요.',
            why: ['위쪽 저항에 걸린 6 V를 베이스 전압으로 봤어요. 베이스 전압은 0 V에서 재요.', '베이스 전압까지는 맞았어요. 이미터는 베이스보다 얼마나 낮을까요?', ''],
          },
          {
            h: '컬렉터 전압을 6 V로<br>맞춰 보세요', p: '전원 10 V, R₁ 32 kΩ, R₂ 8 kΩ, 이미터 저항 1.3\u00a0kΩ이에요. 컬렉터 저항을 바꾸고 확인을 눌러 보세요.',
            s: S2({Vcc: 10, R1: 32, R2: 8, Re: 1.3, Rc: 7}), show: ['VB', 'IC'], fix: ['R2'], act: 'Rc', ui: {qC: 1, cur: 1}, after: {qC: 0}, btn: '확인', ok: m => abs(dc(m.s).VC - 6) < .01,
            yes: '맞았어요. 4 kΩ이에요', yp: '베이스 2 V, 이미터 1.3 V라서 1 mA가 흘러요. 저항에서 10 − 6 = 4 V가 떨어지려면 4 V ÷ 1 mA = 4 kΩ이에요.',
            no: ({s}) => (dc(s).VC < 6 ? '6 V보다 낮아졌어요. 1 mA가 흐를 때 저항에서 몇 V가 떨어져야 할까요?' : '6 V보다 높아요. 저항에서 전압이 덜 떨어졌어요.'),
          },
          {
            h: '베이스 전류가 ±2 μA 출렁이면<br>컬렉터 전압은 어떻게 변할까요?', p: '앞 문제의 회로예요. 컬렉터 저항은 4 kΩ, 가운데 값은 6 V이고 컬렉터 전류는 베이스 전류의 100배예요.',
            s: S2({Vcc: 10, R1: 32, R2: 8, Re: 1.3, Rc: 4, amp: .26}), show: ['VB', 'IC', 'VC'], fix: 1, ui: {cur: 1}, after: {sig: 1}, ask: ['거의 6 V 그대로', '5.6 ~ 6.4 V', '5.2 ~ 6.8 V'], ok: 2,
            yes: '맞았어요. 5.2 ~ 6.8 V예요', yp: '컬렉터 전류가 100 × 2 μA = 0.2 mA 출렁이니까 전압은 0.2 mA × 4 kΩ = 0.8 V씩 위아래로 움직여요. 전류가 늘 때 전압은 내려가요.',
            why: ['베이스 전류에 바로 4 kΩ을 곱했어요. 저항을 지나는 것은 100배 큰 컬렉터 전류예요.', '0.8 V는 한쪽으로 움직이는 크기예요. 위로도 아래로도 그만큼 움직여요.', ''],
          },
          {
            h: 'R₂를 13\u00a0kΩ으로 키우면<br>컬렉터 전압은 어떻게 될까요?', p: '지금은 10\u00a0kΩ이고 다른 저항은 그대로예요. 베이스 전압부터 차례로 따라가 보세요.',
            s: S2(), fix: 1, show: ['VB'], ui: {cur: 1}, ask: ['올라가요', '그대로예요', '내려가요'], ok: 2, then: m => m.to({R2: 13}, 1200),
            yes: '맞았어요. 7 V에서 5.4 V로 내려가요', yp: '베이스 전압이 오르면 전류가 늘고, 컬렉터 저항에서 떨어지는 전압이 커져요. 그래서 남는 전압은 줄어요.',
            why: ['베이스 전압은 올라가요. 그러면 전류가 늘어서 컬렉터 저항에서 떨어지는 전압은 어떻게 될까요?', 'R₂의 몫이 커져서 베이스 전압이 변해요. 그러면 전류도 변해요.', ''],
          },
        ],
      },
    ],
    tick(m, e) {
      const q = m.mem, z = M.scene2(P2(m.s), m.ui.sig ? M.sig(m.s.amp, q.ph || 0) : 0);
      q.ph = (q.ph || 0) + e * TAU / T;
      q.c = (q.c || 0) + z.IC * 1e3 * 42 * e;
      q.d = (q.d || 0) + z.IR1 * 1e3 * 42 * e;
      q.b = (q.b || 0) + min(60, z.IB * 1e6) * 2.4 * e;
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, fs = m.fs, G = m.mem.G = geo2(m), q = m.mem, {xa, xL, xR, y0, yT, x0, x1} = G, p = P2(s);
      const k = (y0 - yT) / 12, Y = v => y0 - v * k, z = ui.quiz ? {...M.scene2(p, 0), vB: s.Vcc / 2, vE: s.Vcc * .37, VC: s.Vcc * .76} : M.scene2(p, ui.sig ? M.sig(s.amp, q.ph || 0) : 0), yc = Y(s.Vcc), yB = Y(z.vB), yC = Y(z.VC), vE = z.on ? z.vE : 0, yE = Y(vE), full = !ui.only, W = small ? 3 : 4.5, wire = '#6b7884';
      bg(g, w, h);
      /* 전압 눈금: 높이가 곧 전압이다 */
      const quiet = ui.quiz || ui.qB || ui.qC;
      const every = small ? 4 : 2;
      for (const v of [0, ...(quiet ? [] : [1, 2, 3, 4, 5].map(i => i * every).filter(v => v < s.Vcc - 1)), s.Vcc]) {
        pen.line(g, [[xa, Y(v)], [x1, Y(v)]], v && v < s.Vcc ? 'rgba(125,87,194,.16)' : '#8b97a2', v && v < s.Vcc ? 1.4 : 2.6);
        pen.text(g, `${trim(v)} V`, xa - (small ? 3 : 8), Y(v), small ? 13 : 15, {al: 'right', c: C.soft, w: v && v < s.Vcc ? 400 : 600, halo: 0});
      }
      const R = small ? 15 : 24, dg = small ? 15 : 24, dr = small ? 3.2 : 4.6;
      /* 전압을 나누는 두 저항 */
      const side = small ? 13 : 18, tagL = xL - R / 2 - (small ? 5 : 12);
      if (ui.only && !ui.qB) { pen.box(g, xL - side - 6, yB, side * 2 + 12, y0 - yB, 6, 'rgba(240,140,50,.24)'); }
      flow(g, xL, yc, y0, dg, q.d || 0, dr * .8, '#7c8a96');
      const rs = ui.qB ? .5 : 0, yb = rs ? (yc + y0) / 2 : yB;   // 답을 고르기 전에는 가운데에 그려 둔다
      resist(g, xL, yc, yb, R, ['#d8b400', '#2b2b2b', '#d9640c']);
      flow(g, xL, yc, yb, dg, q.d || 0, dr * .8, '#7c8a96', y => abs(y - (yc + yb) / 2) < (yb - yc) * .33 + 5);
      resist(g, xL, yb, y0, R, ['#7a4a1c', '#2b2b2b', '#d9640c']);
      flow(g, xL, yb, y0, dg, q.d || 0, dr * .8, '#7c8a96', y => abs(y - (yb + y0) / 2) < min(75, (y0 - yb) * .33) + 5);
      const lab = (t, y, c) => pen.text(g, t, tagL, y, small ? 13 : 16, {al: 'right', c: c || C.ink, w: 600});
      const hi2 = y0 - yb > (small ? 26 : 34);
      if (!ui.sig || !small) {
        const t1 = small ? [`R₁ ${trim(s.R1)}`] : [`R₁ ${trim(s.R1)} kΩ`], y1 = (yc + yb) / 2 - (ui.sig ? 0 : 0);
        lab(ui.sig && !small ? 'R₁' : t1[0], ui.sig ? yc + 26 : y1);
        if (hi2 || ui.sig) lab(small ? `R₂ ${trim(s.R2)}` : ui.sig ? 'R₂' : `R₂ ${trim(s.R2)} kΩ`, ui.sig ? y0 - 16 : (yb + y0) / 2, BIAST);
      }
      /* 트랜지스터 쪽 */
      if (full) {
        const bw = small ? 30 : 46, half = small ? 5 : 8, cTop = max(yC, yB - half - (small ? 20 : 34)), eBot = z.on ? yE : yB + half + 14;
        resist(g, xR, yc, yC, R, ['#1f7f4c', '#2b2b2b', '#c23a2b']);
        pen.line(g, [[xR, yC], [xR, cTop + 2]], wire, W);
        const zE = min(eBot, y0 - 6);
        resist(g, xR, zE, y0, R, ['#7a4a1c', '#7d57c2', '#c23a2b']);
        pen.line(g, [[xL, yB], [xR - bw / 2, yB]], wire, W);
        if (z.IC > 1e-6) {
          flow(g, xR, yc, cTop, dg, q.c || 0, dr, COL, y => abs(y - (yc + yC) / 2) < min(75, (yC - yc) * .33) + 5);
          flow(g, xR, zE, y0, dg, q.c || 0, dr, COL, y => abs(y - (zE + y0) / 2) < min(75, (y0 - zE) * .33) + 5);
        }
        g.save();
        g.shadowColor = 'rgba(50,40,90,.3)';
        g.shadowBlur = 8;
        g.shadowOffsetY = 3;
        pen.box(g, xR - bw / 2, cTop, bw, max(half * 2 + 6, zE - cTop), small ? 5 : 8, '#cfdcf4');
        g.restore();
        g.fillStyle = z.on ? '#f6bdb5' : '#ee9c92';
        g.fillRect(xR - bw / 2, yB - half, bw, half * 2);
        if (z.IC > 1e-6) {
          g.fillStyle = 'rgba(160,58,148,.3)';
          const cw = bw * clamp(z.IC * 1e3 / 2.4, .16, .8);
          g.fillRect(xR - cw / 2, cTop, cw, zE - cTop);
        } else pen.box(g, xR - bw / 2 - 3, yB - 3.5, bw + 6, 7, 3, CUT);
        if (ui.cur && z.IB > 0) for (let i = 0; i < 3; i++) { const L = xR - bw / 2 - xL, u = ((q.b || 0) / L + i / 3) % 1; pen.dot(g, xL + L * u, yB, small ? 2.4 : 3.2, BASE); }
        for (const [y, c] of [[yB, BASE], [yC, COL], [zE, C.ink]]) pen.dot(g, y === yB ? xL : xR, y, small ? 4 : 5.6, c);
      } else {
        pen.line(g, [[xL, yb], [xL + (small ? 60 : 150), yb]], wire, W);
        pen.dot(g, xL, yb, small ? 4.5 : 6, BASE);
        const t = ui.qB ? '? V' : `${num(z.vB, 1)} V`;
        pen.chip(g, ui.qB ? '베이스 전압 ? V' : `베이스 전압 ${num(z.vB, 1)} V`, xL + (small ? 30 : 60), yb - (small ? 18 : 26), small ? 14 : 18, {al: 'left', c: BASE, W: w});
        if (!ui.qB) {
          const x = xL + side + (small ? 14 : 26);
          pen.span(g, x, yB + 4, x, y0 - 3, BIAST, 2.6, 5);
          pen.span(g, x, yc + 3, x, yB - 4, C.soft, 2.6, 5);
          pen.text(g, `R₁의 몫 ${num(s.Vcc - z.vB, 1)} V`, x + 12, (yc + yB) / 2 - 8, small ? 13.5 : 17, {al: 'left', c: C.soft, w: 600});
          pen.text(g, `R₂의 몫 ${num(z.vB, 1)} V`, x + 12, (yB + y0) / 2 + 2, small ? 13.5 : 17, {al: 'left', c: BIAST, w: 600});
        }
        pen.text(g, `전원 ${trim(s.Vcc)} V`, xL + 14, yc - (small ? 9 : 16), small ? 13 : 16, {al: 'left', c: C.ink, w: 600});
        return;
      }
      /* 이름표: 세 전압 */
      const rx = xR + (small ? 24 : 42), px = small ? 13 : 16;
      const yCl = ui.sig ? (small ? 0 : 0) : yC, hideC = ui.quiz || ui.qC || ui.noC;
      if (!ui.sig) {
        if (!hideC) pen.chip(g, `컬렉터 ${num(z.VC, 1)} V`, rx, clamp(yC, yc + 14, y0 - 60), px, {al: 'left', c: COL, W: w});
        else if (!ui.noC) pen.chip(g, '컬렉터 ? V', rx, ui.qC ? (yc + yB) / 2 : clamp(yC, yc + 14, y0 - 60), px, {al: 'left', c: COL, W: w});
        pen.chip(g, ui.quiz ? '베이스 ? V' : `베이스 ${num(z.vB, 1)} V`, (xL + xR) / 2 - (small ? 4 : 0), yB - (small ? 16 : 24), px, {c: BASE, W: w});
        pen.chip(g, ui.quiz ? '이미터 ? V' : `이미터 ${num(vE, 1)} V`, rx, clamp(yE + (small ? 4 : 6), yc, y0 - (small ? 10 : 16)), px, {al: 'left', c: C.ink, W: w});
      }
      if (!ui.sig && (!small || ui.noC)) pen.text(g, '트랜지스터', rx, clamp(yB - (small ? 26 : 34), yc + 30, y0 - 60) - (ui.step && small ? 4 : 0), small ? 13 : 15, {al: 'left', c: '#33507e', w: 600});
      if (ui.step) {
        const x = xR + (small ? 21 : 34);
        pen.line(g, [[xR, yB], [x + 8, yB]], BASE, 1.6, [4, 4]);
        pen.text(g, '0.7 V', x + 14, (yB + yE) / 2 - (small ? 12 : 10), px, {al: 'left', c: C.red, w: 600});
        pen.span(g, x, yB + 1, x, yE - 1, C.red, 2.6, 4);
      }
      if (ui.drop) {
        const x = xR + (small ? 19 : 32);
        pen.span(g, x, yc + 3, x, yC - 3, C.green, 2.6, 5);
        pen.text(g, `1 mA × 5 kΩ = 5 V`, x + 10, (yc + yC) / 2, px, {al: 'left', c: C.green, w: 600});
      } else if (!ui.sig) pen.text(g, small ? `${trim(s.Rc)} kΩ` : `컬렉터 저항 ${trim(s.Rc)} kΩ`, xR + R / 2 + (small ? 6 : 14), ui.qC ? yc + (small ? 14 : 24) : (yc + yC) / 2, px, {al: 'left', c: C.green, w: 600});
      if (ui.cur && !ui.sig && !small) pen.text(g, `${num(z.IC * 1e3, 2)} mA`, xR - R / 2 - 14, (yE + y0) / 2 + 4, px, {al: 'right', c: COL, w: 600});
      if (ui.sig) {
        /* 마이크 → 축전기 → 베이스, 컬렉터 → 축전기 → 스피커. 두 화면의 눈금은 같다 */
        const {pw, ph: H} = G, sc = H * .92 / max(.6, swing(s).out * 1.06), iy = clamp(yB, yT + H, y0 - H - 2), oy = clamp(yC, yc + H + 4, y0 - H - (small ? 16 : 34)), K = TAU / (pw * .62), ph = q.ph || 0;
        const ix = xa + (small ? 5 : 40), jx = xL - (small ? 17 : 34) - (small ? 0 : 6), ox = xR + (small ? 22 : 58);
        const iw = small ? jx - ix : min(pw, jx - ix), swg = swing(s), md = (swg.a.VC + swg.b.VC) / 2, base = dc(s).VC;
        const pane = (x, y, W0, c, f, bad) => {
          g.save();
          g.shadowColor = 'rgba(50,40,90,.2)';
          g.shadowBlur = 8;
          g.shadowOffsetY = 2;
          pen.box(g, x, y - H, W0, H * 2, 8, '#fff');
          g.restore();
          pen.line(g, [[x + 4, y], [x + W0 - 4, y]], C.line, 1.8);
          g.save();
          g.beginPath();
          g.rect(x, y - H, W0, H * 2);
          g.clip();
          const F = X => y - f(X) * sc;
          wave(g, F, x + 3, x + W0 - 3, c, small ? 2.8 : 4);
          if (bad) mark(g, F, bad, x + 3, x + W0 - 3, CUT, small ? 2.8 : 4);
          g.restore();
        };
        pen.line(g, [[ix + iw, iy], [xL, yB]], wire, W * .8);
        cap(g, small ? xL - 11 : (ix + iw + xL) / 2, (iy + yB) / 2, small ? 7 : 13);
        pen.line(g, [[xR, yC], [ox, oy]], wire, W * .8);
        cap(g, (xR + ox) / 2 + (small ? 5 : 6), (yC + oy) / 2, small ? 7 : 13);
        const vi = X => M.sig(s.amp, ph + K * (ix + iw - X)), fo = X => M.scene2(p, M.sig(s.amp, ph - K * (X - ox)));
        const ow = small ? pw : pw;
        pane(ix, iy, iw, BASE, vi);
        pane(ox, oy, ow, COL, X => fo(X).VC - base, X => { const v = fo(X); return !v.on || v.clip; });
        const sx = ox + ow + (small ? 17 : 36);
        if (!small) {
          const e = mic(g, ix - 4, clamp(iy - H - 104, yT + 4, h), .8);
          g.beginPath();
          g.moveTo(e[0], e[1]);
          g.bezierCurveTo(e[0] - 6, e[1] + 26, ix - 26, iy, ix, iy);
          g.strokeStyle = '#46525d';
          g.lineWidth = 3.6;
          g.stroke();
          speaker(g, sx, oy, .8, clamp((base - fo(ox + ow).VC) / .6, -1, 1));
          sound(g, sx + 14, oy, 15, 0, min(1, swg.out / .6), ph, COL, 2);
          pen.text(g, '마이크', ix + 36, clamp(iy - H - 70, yT + 40, h), 16, {al: 'left', c: C.ink, w: 600});
        } else {
          speaker(g, sx - 2, oy, .48, clamp((base - fo(ox + ow).VC) / .6, -1, 1));
          pen.text(g, '마이크', ix + iw / 2, iy - H - 10, 13, {c: C.ink, w: 600});
        }
        pen.text(g, '스피커', small ? ox + ow / 2 + 10 : sx, oy + H + (small ? 10 : 6), px, {c: C.ink, w: 600});
        pen.chip(g, `±${trim(s.amp, 2)} V`, ix + iw / 2, iy + H + (small ? 10 : 20) > y0 + 8 ? iy - H + 2 : iy + H + (small ? 0 : 6), px, {c: BASE, W: w});
        pen.chip(g, `±${num(swg.out, 2)} V`, ox + ow / 2 - (small ? 0 : 6), oy - H - (small ? 0 : 6), px, {c: COL, W: w});
      }
    },
  };
  Flow.add('B2-06', {parts: [bias, design]});
})();
