/* P13-03 충격량과 안전장치: 벽에 부딪친 차 안의 인형, 봅슬레이 밀기. 계산은 P13-03-model.js
   운동량이 변한 만큼이 충격량(힘 × 시간)이다. 같은 충격량이면 시간이 길수록 힘이 작다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.P13_03;
  const {min, max, abs, round, floor, PI, sin, cos, hypot, atan2} = Math;
  const VEL = C.blue, TIME = C.green, P = C.plum, FORCE = C.orange, FORCET = C.orangeT, GREY = '#5d6b77', BASE = '#8793a0';
  const at = (g, x, y, z, a, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(z, z); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 40, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 100, h);
  };
  const card = (g, x, y, w, h, c = 'rgba(255,255,255,.97)') => {
    g.save();
    g.shadowColor = 'rgba(30,50,75,.2)'; g.shadowBlur = 12; g.shadowOffsetY = 3;
    pen.box(g, x, y, w, h, 12, c);
    g.restore();
  };
  const joint = (a, b, p, q, k) => {
    const d = clamp(hypot(b[0] - a[0], b[1] - a[1]), 1e-3, (p + q) * .999), r = atan2(b[1] - a[1], b[0] - a[0]), c = clamp((p * p + d * d - q * q) / (2 * p * d), -1, 1), t = r + k * Math.acos(c);
    return [a[0] + cos(t) * p, a[1] + sin(t) * p];
  };

  /* ══ 1. 벽에 부딪친 차 안의 인형: 40 kg ══ */
  const KG = 40, SLOW = 20;
  const I1 = s => M.change(KG, s.v), F1 = s => M.avgForce(I1(s), s.t);
  const kind = t => (t < .035 ? 0 : t < .075 ? 1 : 2), NAME = ['딱딱한 핸들', '안전띠', '에어백과 안전띠'];
  /* 인형의 윗몸이 기울어진 각: 부딪치기 전 → 닿는 순간 → 멈춘 뒤 */
  const POSE = [[-.12, .56, .62], [-.12, -.02, .4], [-.12, .2, .55]];
  const target = (g, x, y, r) => { pen.dot(g, x, y, r, '#f6d04a'); g.fillStyle = '#26313b'; for (const a of [0, PI]) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a, a + PI / 2); g.closePath(); g.fill(); } };
  /* 차 안: 상자 (x, y, W, H) 에 맞춰 그린다. t 는 닿은 뒤의 시간(초), T 는 멈추는 데 걸린 시간 */
  const cabin = (g, m, x, y, W, H, T, v, t, o = {}) => {
    const {small} = m, k = kind(T), z = min(W / 1.95, H / 1.6), ox = x + (W - z * 1.95) / 2, oy = y + H - z * .04, [a0, ac, ae] = POSE[k], q = clamp(t / T, 0, 1), go = q * (2 - q);
    const near = clamp(1 + t / .035, 0, 1), a = t < 0 ? mix(a0, ac, near * near) : mix(ac, ae, go), slip = mix(0, .1, t < 0 ? near * near : 1);
    g.save();
    g.beginPath(); g.roundRect(x, y, W, H, 12); g.clip();
    pen.fade(g, x, y, W, H, '#dcebf7', '#f5f9fc');
    at(g, ox, oy, z, 0, () => {
      const L = (p, c, w) => pen.line(g, p, c, w);
      /* 벽과 찌그러진 앞부분 */
      pen.box(g, 1.86, -1.7, 1.2, 1.8, 0, '#c9b9a6'); for (let i = 0; i < 9; i++) pen.area(g, [[1.86, -1.6 + i * .24], [1.96, -1.7 + i * .24], [1.96, -1.58 + i * .24], [1.86, -1.48 + i * .24]], '#e2a93b');
      pen.area(g, [[-1.5, -1.5], [1.02, -1.52], [1.62, -.86], [1.86, -.8], [1.86, .1], [-1.5, .1]], '#f3f6f8');
      pen.fade(g, -1.5, -.12, 4, .3, '#c8d2db', '#aeb9c3');
      /* 창 */
      pen.area(g, [[-1.5, -1.43], [.98, -1.45], [1.5, -.86], [-1.5, -.86]], '#cfe6f4'); L([[-.02, -1.45], [-.02, -.86]], '#eef3f6', .07);
      L([[-1.5, -1.5], [1.02, -1.52], [1.64, -.86]], '#3f7fd0', .09);
      L([[1.64, -.86], [1.74, -.93], [1.78, -.82], [1.86, -.88]], '#2f62a6', .07);
      /* 계기판 */
      pen.area(g, [[1.3, -.88], [1.9, -.9], [1.9, 0], [1.52, 0], [1.44, -.5]], '#59656f'); pen.area(g, [[1.3, -.88], [1.9, -.9], [1.9, -.8], [1.36, -.79]], '#3c4852');
      /* 의자 */
      L([[.2, -.3], [.07, -1.0]], '#7f8fb0', .2); L([[.05, -1.17], [.035, -1.27]], '#7f8fb0', .14); L([[.24, -.26], [.78, -.29]], '#7f8fb0', .19); L([[.27, -.21], [.76, -.23]], '#6b7a9b', .06);
      L([[.3, -.12], [.72, -.12]], '#59656f', .05);
      /* 핸들 축 */
      L([[1.46, -.6], [1.21, -.76]], '#3c4852', .08);
      const hip = [.35 + slip, -.42], len = .5, sh = [hip[0] + sin(a) * len, hip[1] - cos(a) * len], nk = [sh[0] + sin(a * 1.2) * .1, sh[1] - cos(a * 1.2) * .1], hd = [nk[0] + sin(a * 1.35) * .13 + .015, nk[1] - cos(a * 1.35) * .13];
      const skin = '#ecc79c', dark = '#d6a878';
      /* 다리 */
      const kn = [hip[0] + .45, -.52]; L([hip, kn, [1.18, -.09]], '#5b7596', .16); L([[1.16, -.07], [1.3, -.07]], '#3c4852', .09); target(g, kn[0], kn[1], .045);
      /* 에어백: 핸들에서 부풀어 나와 머리에 눌린다 */
      if (k === 2) {
        const f = o.flat ? 0 : clamp(1.6 + t / .03, 0, 1), press = t > 0 ? go : 0, w = .27 - press * .11, cx = 1.17 - w * .92, cy = -.86;
        if (f > .02) { oval(g, cx + (1 - f) * w, cy, w * f, (.33 + press * .05) * f, '#fff', .32); g.strokeStyle = '#b7c3cd'; g.lineWidth = .014; g.beginPath(); g.ellipse(cx + (1 - f) * w, cy, w * f, (.33 + press * .05) * f, .32, 0, 7); g.stroke(); for (const s of [-1, 1]) L([[cx - w * .3 * f, cy + s * .14 * f], [cx + w * .5 * f, cy + s * .04 * f]], '#d7dfe6', .014); }
      }
      /* 핸들 */
      g.save(); g.translate(1.2, -.77); g.rotate(.42); g.beginPath(); g.ellipse(0, 0, .055, .225, 0, 0, 7); g.strokeStyle = '#2c3740'; g.lineWidth = .05; g.stroke(); L([[0, -.2], [0, .2]], '#2c3740', .035); g.restore();
      /* 윗몸 */
      L([hip, sh], '#8fb0d8', .25); L([[hip[0], hip[1] + .02], [hip[0] + .02, hip[1] + .02]], '#5b7596', .2);
      L([sh, nk], dark, .085); pen.dot(g, ...hd, .118, skin); pen.area(g, [[hd[0] + .1, hd[1] - .01], [hd[0] + .145, hd[1] + .03], [hd[0] + .09, hd[1] + .045]], skin);
      g.beginPath(); g.arc(hd[0], hd[1], .118, PI * .75, PI * 1.85); g.strokeStyle = dark; g.lineWidth = .022; g.stroke();
      target(g, hd[0] - .015, hd[1] - .01, .045);
      /* 팔 */
      const hand = t < -.02 ? [1.12, -.84] : [min(1.14, sh[0] + .5), -.78 + max(0, a) * .16], s2 = [sh[0], sh[1] + .06], el = joint(s2, hand, .28, .27, 1);
      L([s2, el], '#7c9fca', .1); L([el, hand], skin, .075); pen.dot(g, ...hand, .046, dark); target(g, s2[0], s2[1], .042);
      if (k) { L([[-.02, -1.18], [sh[0] - .03, sh[1] + .02], [mix(sh[0], hip[0], .5) + .11, mix(sh[1], hip[1], .5)], [hip[0] + .1, hip[1] + .06]], '#39434d', .042); L([[hip[0] + .1, hip[1] + .06], [.2, -.28]], '#39434d', .042); }
      /* 닿는 순간 */
      if (k === 0 && t >= 0 && t < T * 1.8) for (let i = 0; i < 7; i++) { const b = -PI * .9 + i * .3, r = .16; L([[1.06 + cos(b) * r, -.98 + sin(b) * r], [1.06 + cos(b) * (r + .1), -.98 + sin(b) * (r + .1)]], '#f0a83c', .026); }
    });
    g.restore();
    g.strokeStyle = o.edge || 'rgba(90,110,130,.35)'; g.lineWidth = o.edge ? (small ? 2 : 3) : 1.5; g.beginPath(); g.roundRect(x, y, W, H, 12); g.stroke();
  };
  /* 힘–시간 그래프. R: [{F, t, fill, line, tc, name}], hi·tm 은 축의 끝, u 는 채운 만큼(0~1) */
  const graph = (g, m, x, y, W, H, R, o = {}) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 12 : 20, b = small ? 25 : 38, tp = small ? 25 : 42, tm = o.tm, hi = o.hi;
    card(g, x, y, W, H);
    const X = q => x + l + (W - l - (small ? 14 : 30)) * q / tm, Y = q => y + H - b - (H - b - tp) * q / hi;
    pen.text(g, '평균 힘', x + l - 2, y + (small ? 12 : 19), px, {al: 'left', halo: 0, c: FORCET, w: 600});
    for (const q of R) {
      const u = q.u ?? 1;
      if (u > .002) { pen.area(g, [[X(0), Y(0)], [X(0), Y(q.F)], [X(q.t * u), Y(q.F)], [X(q.t * u), Y(0)]], q.fill); }
      pen.line(g, [[X(0), Y(q.F)], [X(q.t), Y(q.F)], [X(q.t), Y(0)]], q.line, small ? 2 : 3, q.dash);
    }
    pen.line(g, [[X(0), y + tp - 8], [X(0), Y(0)]], C.mute, 1.6); pen.line(g, [[X(0), Y(0)], [X(tm) + (small ? 5 : 12), Y(0)]], C.mute, 1.6);
    pen.text(g, `${trim(tm, 2)}초`, X(tm), Y(0) + (small ? 13 : 18), px, {al: small ? 'right' : 'center', halo: 0, c: C.soft});
    pen.text(g, '걸린 시간', X(0), Y(0) + (small ? 13 : 18), px, {al: 'left', halo: 0, c: TIME, w: 600});
    return {X, Y};
  };
  const lay = m => {
    const {w, h, A, small} = m, W = w - A.x0, p = small ? 8 : 18, gap = small ? 8 : 18, r = small ? 8 : 40, cw = (W - p - r - gap) / 2, ch = min(h - A.y0 - (small ? 8 : 34), small ? 224 : 380), y = A.y0 + (small ? 0 : 14);
    return {x1: A.x0 + p, x2: A.x0 + p + cw + gap, cw, ch, y};
  };
  const room = (g, w, h, m) => {
    pen.fade(g, 0, 0, w, h, '#e9eef5', '#f7f9fc');
    /* 실험실 바닥의 띠 */
    const {small, A} = m, b = small ? 9 : 22;
    for (let x = A.x0 - 60; x < w + b; x += b * 2.4) pen.area(g, [[x, h], [x + b * 1.2, h], [x + b * 2.1, h - b], [x + b * .9, h - b]], 'rgba(226,169,59,.5)');
    veil(g, m, h, '248,250,252');
  };
  const crash = {
    k: '덜 다치기', nick: '차 안의 인형', s: {v: 10, t: .1}, b: {v: 10, t: .02}, act: 't', cols: '1.12fr 1.15fr 1.25fr',
    n: {
      v: {i: 1, at: [0, 0], n: '부딪치기 전의 속력', u: 'm/s', min: 5, max: 20, step: 1, x0: 0, c: VEL},
      t: {i: 1, at: [0, 1], n: '멈추는 데 걸린 시간', u: '초', d: 2, min: .02, max: .2, step: .02, x0: .02, c: TIME},
      p: {at: [1, 0], n: '운동량이 변한 만큼(충격량)', u: 'N·s', c: P, f: I1, e: s => `40 kg × ${tint(VEL, num(s.v) + ' m/s')}`},
      F: {at: [2, .5], n: '몸이 받는 평균 힘', u: 'N', c: FORCE, t: FORCET, f: F1, fmt: x => num(round(x)), tag: (s, b) => { const k = F1(s) / F1(b), q = 1 / k; return abs(k - 1) < .005 ? '그대로' : k < 1 && abs(q - round(q)) < .01 ? `${round(q)}분의 1` : `${+k.toFixed(k < 9.95 ? 2 : 0)}배`; }, e: s => `${tint(P, num(I1(s)) + ' N·s')} ÷ ${tint(TIME, num(s.t, 2) + '초')}`},
    },
    l: [['v', 'p', '멈추면 다 잃어요'], ['p', 'F', '시간으로 나눠요'], ['t', 'F', '길수록 힘이 작아요']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '어느 인형이<br>더 센 힘을 받을까요?', p: '두 차 모두 36 km/h(10 m/s)로 달리다 벽에 부딪쳤어요. 왼쪽 인형은 딱딱한 핸들에, 오른쪽 인형은 에어백에 부딪쳐 멈춰요.',
        s: {v: 10, t: .1}, show: [], fix: 1, ui: {duo: 1}, ask: ['딱딱한 핸들 쪽', '에어백 쪽', '속력이 같으니 똑같다'],
        a: {h: '핸들에 부딪친 인형이<br>5배 센 힘을 받아요', show: ['F'], ui: {duo: 2, force: 1}, p: ['맞아요. 핸들에서는 순식간에, 에어백에서는 천천히 멈춰요. 멈추는 데 걸린 시간이 5배 차이 나요.', '에어백이 몸을 밀어내기는 해요. 하지만 천천히 멈추게 해서 힘은 5분의 1이에요.', '잃는 운동량은 똑같아요. 그런데 멈추는 데 걸린 시간이 5배 달라서 힘도 5배 달라요.']},
      },
      {
        k: '운동량', h: '어느 쪽이든<br>잃는 운동량은 같아요', p: '둘 다 40 kg이고 10 m/s에서 멈췄으니 400 kg·m/s를 잃어요. 오른쪽 막대는 천천히, 왼쪽 막대는 순식간에 사라져요. 20배 느리게 보여 줘요.',
        s: {v: 10, t: .1}, show: ['p'], lit: ['v', 'p'], fix: 1, ui: {duo: 2, bar: 1},
      },
      {
        k: '넓이', h: '힘에 시간을 곱한 넓이가<br>충격량이에요', p: '회색은 핸들, 주황은 에어백이에요. 20000 × 0.02와 4000 × 0.1은 모두 400 N·s예요. 운동량이 변한 만큼 충격량을 받으니 넓이가 같을 수밖에 없어요. <b>FΔt = mΔv</b>',
        s: {v: 10, t: .1}, show: ['p', 'F'], lit: ['p', 't', 'F'], fix: 1, ui: {ft: 1, both: 1},
      },
      {
        k: '안전장치', h: '안전장치는 모두<br>멈추는 시간을 늘려요', p: '늘어나거나 찌그러지면서 몸이 조금 더 움직이는 동안 시간이 벌려요. 자동차 앞부분은 일부러 잘 찌그러지게 만들어요.',
        s: {v: 10, t: .1}, lit: ['t', 'F'], fix: 1, ui: {many: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, b}) => (s.v === b.v ? (abs(s.t - b.t) < 1e-9 ? '초록 손잡이를<br>끌어 보세요' : `시간이 ${+(s.t / b.t).toFixed(1)}배면<br>힘은 ${+(s.t / b.t).toFixed(1)}분의 1이에요`) : `${num(s.v)} m/s에서 멈출 때<br>평균 ${num(round(F1(s)))} N을 받아요`), p: '그래프의 초록 손잡이를 옆으로 끌면 멈추는 시간이 늘어나요. 사각형은 넓어지는 만큼 낮아져요. 회색은 10 m/s로 딱딱한 핸들에 부딪쳤을 때예요.',
        s: {v: 10, t: .06}, ui: {ft: 1, both: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '글러브를 뒤로 빼면서 받으면<br>무엇이 작아질까요?', p: '날아오는 야구공을 받을 때 손을 가만히 두면 아프고, 공과 함께 뒤로 빼면 덜 아파요.',
            s: {v: 10, t: .1}, show: [], lit: [], keep: 1, fix: 1, ui: {glove: 1}, after: {glove: 2}, then: m => { m.t = 0; }, ask: ['공의 운동량이 변한 만큼', '손이 받는 충격량', '손이 받는 평균 힘'], ok: 2,
            yes: '맞았어요. 평균 힘이에요', yp: '공은 어차피 멈추니 운동량의 변화도 충격량도 그대로예요. 멈추는 시간이 길어져서 평균 힘만 작아져요.',
            why: ['공이 멈추는 것은 두 경우가 똑같아요. 운동량은 같은 만큼 변해요.', '충격량은 공의 운동량이 변한 만큼이에요. 공이 멈추는 것은 똑같아요.', ''],
          },
          {
            h: '놀이터 바닥에 떨어진 아이가<br>받은 평균 알짜힘은?', p: '30 kg인 아이가 4 m/s로 떨어져 푹신한 바닥에서 0.2초 동안 멈췄어요.',
            s: {v: 10, t: .1}, show: [], lit: [], keep: 1, fix: 1, ui: {play: 1}, after: {play: 2}, then: m => { m.t = 0; }, ask: ['24 N', '120 N', '600 N'], ok: 2,
            yes: '맞았어요. 600 N이에요', yp: '잃은 운동량은 30 × 4 = 120 kg·m/s예요. 0.2초로 나누면 120 ÷ 0.2 = 600 N이에요. 딱딱한 바닥에서 0.02초 만에 멈춘다면 6000 N이나 돼요.',
            why: ['시간을 곱했어요. 힘은 충격량을 시간으로 나눈 값이에요.', '120은 잃은 운동량이에요. 이제 시간으로 나눠 보세요.', ''],
          },
          {
            h: '2배 빠르게 부딪쳐도<br>5000 N만 받게 해 보세요', p: '이번에는 72 km/h(20 m/s)예요. 멈추는 데 걸리는 시간을 얼마로 늘려야 할까요?',
            s: {v: 20, t: .06}, b: {v: 20, t: .06}, show: [], fix: ['v'], ui: {ft: 1, goal: 5000, hide: 1}, btn: '확인하기', after: {hide: 0},
            ok: m => abs(m.s.t - .16) < .001, yes: '맞았어요. 0.16초예요', yp: '충격량은 40 × 20 = 800 N·s예요. 800 ÷ 5000 = 0.16초예요. 속력이 2배면 같은 힘으로 멈추는 데 시간도 2배가 필요해요.',
            no: ({s}) => `평균 ${num(round(F1(s)))} N이에요. ${s.t < .16 ? '시간을 더 늘려' : '시간을 조금 줄여'} 보세요.`,
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const L = lay(m), a = axis(m, L); return [{id: 't', x: a.X(m.s.t), y: max(a.Y(F1(m.s) / 2), a.Y(0) - (m.small ? 20 : 32)), r: 36}]; },
    pull(m, id, x) { const L = lay(m), a = axis(m, L); m.set({t: +clamp(round((x - a.x0) / a.kx / .02) * .02, .02, .2).toFixed(2)}, 't'); },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs} = m, L = lay(m);
      if (ui.glove) return glove(g, w, h, m);
      if (ui.play) return ground(g, w, h, m);
      room(g, w, h, m);
      if (ui.many) return gallery(g, w, h, m, L);
      const T = s.t, cyc = 1 + T * SLOW + 1.6, u = ui.duo === 1 ? 0 : m.t % cyc, t = still || m.hold ? 9 : ui.duo === 1 ? -.05 : (u - 1) / SLOW;
      if (ui.duo) {
        [[L.x1, b.t, 0], [L.x2, s.t, 1]].forEach(([x, q, i]) => {
          cabin(g, m, x, L.y, L.cw, L.ch, q, s.v, t, {edge: i ? FORCE : BASE, flat: ui.duo === 1});
          pen.chip(g, small ? ['딱딱한 핸들', '에어백'][i] : ['딱딱한 핸들', '에어백과 안전띠'][i], x + (small ? 6 : 12), L.y + (small ? 15 : 22), fs, {al: 'left', c: i ? FORCET : GREY, W: w});
          const F = I1(s) / q, bot = L.y + L.ch - (small ? 14 : 24);
          if (ui.duo === 1) pen.chip(g, '? N', x + L.cw / 2, bot, fs, {c: FORCET, W: w});
          if (ui.force && t > 0) pen.chip(g, `${num(F)} N`, x + L.cw / 2, bot, fs + (small ? 1 : 3), {c: FORCET, W: w});
          if (ui.bar) {
            const p = KG * M.speedAt(s.v, q, t), bw = L.cw - (small ? 16 : 32), X = x + (small ? 8 : 16), hh = small ? 18 : 30, Y = L.y + L.ch - hh - (small ? 7 : 12);
            pen.box(g, X, Y, bw, hh, 5, 'rgba(255,255,255,.92)'); if (p > .5) pen.box(g, X, Y, bw * p / 400, hh, 5, '#ecc3e6');
            pen.text(g, `${num(p)} kg·m/s`, X + bw / 2, Y + hh / 2 + .5, small ? 13 : fs, {c: P, w: 600, halo: 0});
            if (t > q) pen.chip(g, `${trim(q, 2)}초 만에`, x + L.cw - (small ? 6 : 12), L.y + (small ? 42 : 22), fs, {al: 'right', c: TIME, W: w});
          }
        });
        return;
      }
      cabin(g, m, L.x1, L.y, L.cw, L.ch, T, s.v, t, {edge: FORCE});
      pen.chip(g, small && kind(T) === 2 ? '에어백' : NAME[kind(T)], L.x1 + (small ? 6 : 12), L.y + (small ? 15 : 22), fs, {al: 'left', c: FORCET, W: w});
      const a = axis(m, L), R = [], F = F1(s), F0 = F1(b), up = still || m.hold || ui.k ? 1 : clamp(t / T, 0, 1);
      if (ui.both && (abs(b.t - T) > 1e-9 || b.v !== s.v)) R.push({F: F0, t: b.t, fill: 'rgba(135,147,160,.35)', line: BASE});
      if (!ui.hide) R.push({F, t: T, fill: 'rgba(224,112,28,.28)', line: FORCE, u: up});
      const G = graph(g, m, L.x2, L.y, L.cw, L.ch, R, {tm: .2, hi: a.hi}), px = small ? 13 : fs;
      if (ui.goal) {
        const Y = G.Y(ui.goal); pen.line(g, [[G.X(0), Y], [G.X(.2), Y]], C.red, small ? 2 : 3, [6, 5]); pen.text(g, `${num(ui.goal)} N`, G.X(.2), Y - (small ? 11 : 16), px, {al: 'right', c: C.red, w: 600});
        if (ui.hide) { pen.line(g, [[G.X(T), G.Y(0)], [G.X(T), Y]], TIME, small ? 2 : 3, [5, 4]); pen.chip(g, `${num(T, 2)}초`, G.X(T), G.Y(0) - (small ? 16 : 26), fs, {c: TIME, W: w}); }
      }
      /* 두 사각형의 글자: 센 쪽을 위에 쓰고, 가까우면 다음 것을 아래로 내린다 */
      const two = R.length > 1, tall = F > a.hi * .45, gap = small ? 17 : 24, dn = small ? 7 : 11;
      let yb = G.Y(F0) + dn, yt = G.Y(F) + dn;
      if (two && tall && !ui.hide) { if (F > F0) yb = max(yb, yt + gap * 2 + 2); else yt = max(yt, yb + gap * (small ? 2 : 1) + 2); }
      if (two) { const xx = G.X(b.t) + 6; pen.text(g, small ? `${num(F0)} N` : `${num(F0)} N × ${trim(b.t, 2)}초 = ${num(F0 * b.t)}`, xx, yb, px, {al: 'left', c: GREY, w: 600}); if (small) pen.text(g, `넓이 ${num(F0 * b.t)}`, xx, yb + gap, px, {al: 'left', c: GREY, w: 600}); }
      if (!ui.hide && up >= 1) {
        const lab = small || tall ? `${num(round(F))} N` : `${num(round(F))} N × ${trim(T, 2)}초`, area = `넓이 ${num(I1(s))}`, W2 = max(pen.wide(g, lab, px, 600), pen.wide(g, area, px, 600));
        const X0 = tall ? G.X(T) + 8 : clamp(two ? G.X(b.t) + 7 : G.X(0) + 7, G.X(0) + 7, G.X(.2) - W2), Y = tall ? yt : G.Y(F) - (small ? 11 : 17) - gap;
        pen.text(g, lab, X0, Y, px, {al: 'left', c: FORCET, w: 600}); pen.text(g, area, X0, Y + gap, px, {al: 'left', c: P, w: 600});
      }
      if (ui.k) for (const k of crash.knobs(m)) pen.knob(g, k.x, k.y, TIME, 'x', m.hot || m.hold, small ? 11 : 13);
    },
  };
  /* 그래프의 축(손잡이와 같이 쓴다) */
  const axis = (m, L) => {
    const {small, s, b, ui} = m, l = small ? 12 : 20, bt = small ? 25 : 38, tp = small ? 25 : 42, x0 = L.x2 + l, kx = (L.cw - l - (small ? 14 : 30)) / .2, hi = ui.goal ? 16000 : max(F1(s), F1(b), 8000) * 1.02;
    return {x0, kx, hi, X: q => x0 + kx * q, Y: q => L.y + L.ch - bt - (L.ch - bt - tp) * q / hi};
  };

  /* 안전장치 네 가지 */
  const gallery = (g, w, h, m, L) => {
    const {small, fs, A} = m, gap = small ? 7 : 16, W = L.cw * 2 + (small ? 8 : 18), cw = (W - gap) / 2, ch = ((small ? h - A.y0 - 6 : L.ch + 8) - gap) / 2, u = still ? 1 : (1 - cos(min(1, (m.t % 3) / 1.1) * PI)) / 2;
    [['잘 찌그러지는 앞부분', 0], ['늘어나는 안전띠', 1], ['부풀었다 눌리는 에어백', 2], ['헬멧 속 스펀지', 3]].forEach(([t, i]) => {
      const x = L.x1 + (i % 2) * (cw + gap), y = L.y + floor(i / 2) * (ch + gap), z = min(cw / 300, (ch - (small ? 26 : 40)) / 130), cx = x + cw / 2, cy = y + (small ? 22 : 38) + (ch - (small ? 22 : 38)) / 2;
      card(g, x, y, cw, ch);
      pen.text(g, t, x + (small ? 9 : 16), y + (small ? 14 : 22), small ? 13 : fs, {al: 'left', halo: 0, w: 600});
      g.save(); g.beginPath(); g.roundRect(x, y + (small ? 24 : 40), cw, ch - (small ? 24 : 40), 12); g.clip();
      at(g, cx, cy, z, 0, () => {
        const LN = (p, c, q) => pen.line(g, p, c, q);
        if (i === 0) {
          const c = u * 34; pen.box(g, 118, -70, 40, 140, 0, '#cbbba8'); for (let k = 0; k < 6; k++) pen.area(g, [[118, -66 + k * 26], [128, -76 + k * 26], [128, -63 + k * 26], [118, -53 + k * 26]], '#e2a93b');
          const s = 34 - c * 0; g.save(); g.translate(s - 34 + c, 0);
          g.beginPath(); g.moveTo(-128, 26); g.lineTo(-126, -4); g.quadraticCurveTo(-104, -10, -92, -12); g.lineTo(-68, -42); g.lineTo(8, -42); g.lineTo(34, -12); g.lineTo(40, 26); g.closePath(); g.fillStyle = '#3f7fd0'; g.fill();
          pen.area(g, [[-84, -13], [-64, -36], [-34, -36], [-34, -13]], '#d7e9f5'); pen.area(g, [[-28, -13], [-28, -36], [4, -36], [24, -13]], '#d7e9f5');
          const e = 84 - c, n = 5, P2 = [[38, -12]]; for (let k = 1; k <= n; k++) P2.push([38 + (e - 0) * k / n * .93, -10 + (k % 2 ? -1 : 1) * u * 7]); for (let k = n; k >= 0; k--) P2.push([38 + (e - 0) * k / n * .93, 26 + (k % 2 ? 1 : -1) * u * 4]);
          pen.area(g, P2, '#5b95dc'); for (let k = 1; k < n; k++) if (u > .1) LN([[38 + e * k / n * .93, -8], [38 + e * k / n * .93, 24]], 'rgba(30,60,110,.35)', 2);
          for (const a of [-94, 62 - c * .55]) { pen.dot(g, a, 28, 17, '#26313b'); pen.dot(g, a, 28, 8, '#cdd6dc'); }
          g.restore();
        } else if (i === 1) {
          const d = u * 30; g.translate(10, 14); g.scale(.8, .8); LN([[-86, 58], [-104, -40]], '#7f8fb0', 26); LN([[-80, 60], [10, 58]], '#7f8fb0', 24);
          const hp = [-54, 36], sh = [-66 + d * 1.5, -30 + d * .22], hd = [sh[0] + 6 + d * .4, sh[1] - 34];
          LN([hp, [20, 30], [52, 66]], '#5b7596', 22); LN([hp, sh], '#8fb0d8', 36); pen.dot(g, ...hd, 17, '#ecc79c'); target(g, hd[0] - 2, hd[1] - 1, 7); LN([[sh[0], sh[1] + 8], [sh[0] + 26, sh[1] + 34], [sh[0] + 54, sh[1] + 30]], '#7c9fca', 13);
          LN([[-112, -66], [sh[0] - 6, sh[1]], [sh[0] * .45 + hp[0] * .55 + 18, (sh[1] + hp[1]) / 2 + 4], [hp[0] + 16, hp[1] + 14]], '#39434d', 6); if (u > .3) pen.arrow(g, 34, -46, 34 + d * 1.6, -46, TIME, 6);
        } else if (i === 2) {
          const d = u * 26; LN([[96, 46], [70, 8]], '#3c4852', 11); g.save(); g.translate(66, 2); g.rotate(.4); g.beginPath(); g.ellipse(0, 0, 9, 36, 0, 0, 7); g.strokeStyle = '#2c3740'; g.lineWidth = 8; g.stroke(); g.restore();
          const wd = 52 - d; oval(g, 62 - wd * .9, -6, wd, 50 + d * .4, '#e8f0f8', .3); g.strokeStyle = '#aab7c2'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(62 - wd * .9, -6, wd, 50 + d * .4, .3, 0, 7); g.stroke();
          const hx = 62 - wd * 1.9 - 22, sh = [hx - 26, 26]; LN([[hx - 62, 78], sh], '#8fb0d8', 40); LN([sh, [hx - 6, 6]], '#d6a878', 13); pen.dot(g, hx, -12, 23, '#ecc79c'); target(g, hx - 3, -13, 9);
        } else {
          /* 헬멧을 씌운 시험용 머리가 벽에 닿으면 속 스펀지가 눌린다 */
          const d = u * 13; pen.box(g, 62, -80, 90, 170, 0, '#cbbba8'); for (let k = 0; k < 7; k++) pen.area(g, [[62, -72 + k * 26], [72, -82 + k * 26], [72, -69 + k * 26], [62, -59 + k * 26]], '#e2a93b');
          const dome = (x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, PI, 0); g.closePath(); g.fillStyle = c; g.fill(); };
          dome(0, 4, 62, 58, '#3f7fd0'); dome(0, 4, 54, 50, '#f7e7a8'); for (let k = -4; k <= 4; k++) pen.dot(g, sin(k * .33) * 47, 4 - cos(k * .33) * 43, 1.8, '#d3b95f');
          LN([[-16 + d, 34], [-22 + d, 80]], '#d6a878', 24); oval(g, -3 + d, 8, 39, 41, '#ecc79c'); pen.area(g, [[32 + d, 6], [46 + d, 18], [31 + d, 24]], '#ecc79c'); target(g, -4 + d, 14, 11);
          LN([[-44, 4], [-26 + d, 44], [-2 + d, 48]], '#39434d', 5); if (u > .3) pen.arrow(g, -104, 10, -104 + d * 3.4, 10, TIME, 6);
        }
      });
      g.restore();
    });
  };

  /* 문제: 야구 글러브 */
  const glove = (g, w, h, m) => {
    const {small, fs, ui} = m, on = ui.glove === 2, L = lay(m), z = min(L.cw / 235, L.ch / 285);
    room(g, w, h, m);
    [[L.x1, 0, '손을 가만히'], [L.x2, 1, '뒤로 빼면서']].forEach(([x, i, t]) => {
      const W = L.cw, H = L.ch, y = L.y, cx = x + W * .5, cy = y + H * .4, back = i ? 58 : 6, T = i ? 1 : .11, u = on ? (still ? 9 : m.t % 3.4 - .55) : -.24, k = clamp(u / T, 0, 1), d = k * (2 - k) * back * z, bx = cx - 26 * z + (u < 0 ? u * 260 * z : d), by = cy - 10 * z;
      g.save(); g.beginPath(); g.roundRect(x, y, W, H, 12); g.clip();
      pen.fade(g, x, y, W, H * .72, '#cfe6f8', '#f3f9fc'); pen.fade(g, x, y + H * .7, W, H * .3, '#a9d08c', '#90c273'); pen.area(g, [[x, y + H * .9], [x + W, y + H * .84], [x + W, y + H], [x, y + H]], '#dcb98a');
      if (i) { g.setLineDash([5, 4]); g.strokeStyle = 'rgba(120,80,40,.4)'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx + 6 * z, cy, 34 * z, 46 * z, 0, 0, 7); g.stroke(); g.setLineDash([]); }
      at(g, cx + d, cy, z, 0, () => {
        pen.line(g, [[22, 16], [74, 62]], '#efc4a0', 22); pen.line(g, [[52, 43], [190, 164]], '#3f7fd0', 30); pen.line(g, [[50, 41], [57, 47]], '#2f62a6', 31);
        g.beginPath(); g.moveTo(-14, -44); g.quadraticCurveTo(34, -58, 40, -8); g.quadraticCurveTo(44, 36, 8, 44); g.quadraticCurveTo(-22, 46, -18, 18); g.quadraticCurveTo(-2, 2, -14, -44); g.closePath(); g.fillStyle = '#a8622f'; g.fill();
        for (const a of [-30, -14, 2]) pen.line(g, [[2, a], [34, a - 5]], '#8a4c20', 3); g.beginPath(); g.moveTo(-14, -44); g.quadraticCurveTo(0, 2, -18, 18); g.strokeStyle = '#d99a5c'; g.lineWidth = 5; g.stroke();
      });
      const r = 13 * z; pen.dot(g, bx, by, r, '#fff'); g.strokeStyle = '#c8d0d6'; g.lineWidth = 1.2; g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.arc(bx + s * r * 1.15, by, r * .8, s > 0 ? PI * .72 : -PI * .28, s > 0 ? PI * 1.28 : PI * .28); g.strokeStyle = C.red; g.lineWidth = max(1, 1.6 * z); g.stroke(); } if (u < 0) for (const s of [-6, 0, 6]) pen.line(g, [[bx - r * 1.5, by + s * z], [bx - r * 3, by + s * z]], 'rgba(90,120,150,.45)', 1.6);
      if (on) {
        const bw = small ? 14 : 24, HH = small ? 50 : 100, cw = small ? 90 : 160, x0 = x + (small ? 14 : 26), yb = y + H - (small ? 13 : 26), F = i ? .2 : 1, ww = i ? bw * 5 : bw;
        card(g, x0 - (small ? 8 : 14), yb - HH - (small ? 8 : 14), cw, HH + (small ? 15 : 28));
        pen.box(g, x0, yb - HH * F, ww * clamp(u / T, 0, 1), HH * F, 1, i ? 'rgba(224,112,28,.45)' : 'rgba(135,147,160,.55)'); pen.line(g, [[x0, yb - HH], [x0, yb], [x0 + cw - (small ? 16 : 28), yb]], C.mute, 1.5);
        if (k >= 1) pen.text(g, i ? '작은 힘' : '큰 힘', x0 + (i ? 4 : bw + 6), i ? yb - HH * F - (small ? 11 : 15) : yb - HH * .84, fs, {al: 'left', c: i ? FORCET : GREY, w: 600});
      }
      g.restore();
      g.strokeStyle = i ? TIME : BASE; g.lineWidth = small ? 2 : 3; g.beginPath(); g.roundRect(x, y, W, H, 12); g.stroke();
      pen.chip(g, t, x + (small ? 6 : 12), y + (small ? 15 : 22), fs, {al: 'left', c: i ? TIME : GREY, W: w});
    });
  };

  /* 문제: 푹신한 놀이터 바닥 */
  const ground = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, on = ui.play === 2, gy = A.y0 + H * .76, z = small ? 62 : 118, X = A.x0 + W * (small ? .56 : .52), T = .7, u = on ? (still ? 9 : m.t % 3.6 - .6) : -.3, k = clamp(u / T, 0, 1), dip = k * (2 - k) * (small ? 7 : 15), y = u < 0 ? gy + u * z * 2.1 : gy + dip * .9, sq = u < 0 ? 0 : sin(min(1, k) * PI * .5) * .26;
    pen.fade(g, 0, 0, w, gy, '#cfe6f8', '#f5fafd');
    for (let i = 0; i < 8; i++) { const x = A.x0 + W * (i + .2) / 7.4, r = (small ? 12 : 28) * (1 + (i * 5 % 4) * .12); pen.dot(g, x, gy - r * .7, r, i % 2 ? '#b5d6a8' : '#c5dfba'); }
    /* 정글짐 */
    const jx = A.x0 + W * .1, q = small ? 30 : 62; for (let i = 0; i < 4; i++) pen.line(g, [[jx + i * q, gy], [jx + i * q, gy - q * 2.6]], ['#e4694f', '#3f7fd0', '#e2a93b', '#5fa377'][i], small ? 3 : 6); for (let j = 0; j < 3; j++) pen.line(g, [[jx, gy - q * (.86 + j * .86)], [jx + 3 * q, gy - q * (.86 + j * .86)]], '#8793a0', small ? 3 : 5);
    /* 푹신한 바닥: 발 밑이 눌린다 */
    const B = [[0, gy]]; for (let i = 0; i <= 60; i++) { const x = A.x0 - 40 + (W + 60) * i / 60, d = (x - X) / (z * .42); B.push([x, gy + (u < 0 ? 0 : dip) * Math.exp(-d * d)]); } B.push([w, gy], [w, gy + (small ? 22 : 44)], [0, gy + (small ? 22 : 44)]);
    pen.area(g, B, '#d9785c'); for (let i = 0; i < 90; i++) pen.dot(g, A.x0 + ((i * 53.7) % 100) / 100 * W, gy + (small ? 12 : 24) + ((i * 31) % 10) * (small ? .9 : 1.9), small ? 1 : 1.8, i % 2 ? '#c2614a' : '#eb9a80');
    pen.box(g, 0, gy + (small ? 22 : 44), w, h, 0, '#cfd3cf');
    veil(g, m, h, '248,251,252');
    /* 아이 */
    at(g, X, y, z, 0, () => {
      const s = sq, L = (p, c, q) => pen.line(g, p, c, q), hip = [0, -.62 + s * .8], sh = [.03 + s * .2, hip[1] - .36], up = u < 0 ? 1 : 1 - k;
      for (const d of [-1, 1]) { const f = [d * .1, -.05], n = joint(hip, f, .31, .3, d > 0 ? -1 : 1); L([hip, n, f], d > 0 ? '#3b5069' : '#2f4258', .12); L([[f[0] - .02, f[1] + .01], [f[0] + .08, f[1] + .01]], '#fff', .07); }
      L([hip, sh], '#f2b632', .24);
      for (const d of [-1, 1]) { const t = [sh[0] + d * mix(.3, .42, up), sh[1] + mix(.06, -.22, up)], e = joint(sh, t, .22, .22, d > 0 ? 1 : -1); L([sh, e], '#d99a22', .085); L([e, t], '#efc4a0', .065); pen.dot(g, ...t, .04, '#efc4a0'); }
      const hd = [sh[0] + .02, sh[1] - .2]; pen.dot(g, ...hd, .125, '#efc4a0'); g.beginPath(); g.arc(hd[0], hd[1] - .02, .135, PI * .95, PI * 2.05); g.closePath(); g.fillStyle = '#4a372b'; g.fill(); for (const d of [-1, 1]) pen.dot(g, hd[0] + d * .045, hd[1] + .01, .014, '#26313b'); g.beginPath(); g.arc(hd[0], hd[1] + .04, .035, .3, PI - .3); g.strokeStyle = '#a8694a'; g.lineWidth = .014; g.stroke();
    });
    const xx = X + z * .62;
    if (u < 0) { pen.arrow(g, xx, y - z * .95, xx, y - z * .3, VEL, small ? 4 : 7); pen.chip(g, '4 m/s', xx + 10, y - z * .62, fs, {al: 'left', c: VEL, W: w}); if (!on) pen.chip(g, '30 kg', X - z * .5, y - z * .75, fs, {al: 'right', c: GREY, W: w}); }
    else { pen.arrow(g, xx, gy, xx, gy - z * .8, FORCE, small ? 5 : 8); pen.chip(g, '600 N', xx + 10, gy - z * .5, fs + 1, {al: 'left', c: FORCET, W: w}); if (k >= 1) pen.chip(g, '0.2초 동안', X - z * .5, gy - z * .6, fs, {al: 'right', c: TIME, W: w}); }
  };

  /* ══ 2. 봅슬레이 밀기: 썰매 200 kg ══ */
  const SLED = 200, I2 = s => s.F * s.t, V2 = s => M.speedUp(s.F, s.t, SLED);
  const ice = (g, w, h, m, x, y) => {
    const {A, small} = m, W = w - A.x0, k = small ? .5 : 1;
    pen.fade(g, 0, 0, w, y, '#cfe3f5', '#f4f9fd');
    const R = (p, L) => ((p % L) + L) % L;
    for (const [s, c, H, L] of [[.1, '#dfeaf4', 120, 520], [.25, '#cadcea', 74, 380]]) for (let i = -1; i < W / (L * k) + 2; i++) { const X = A.x0 + i * L * k - R(x * s, L * k); pen.area(g, [[X, y], [X + L * k * .3, y - H * k], [X + L * k * .52, y - H * k * .6], [X + L * k * .72, y - H * k * .92], [X + L * k * 1.1, y]], c); }
    for (let i = -1; i < W / (150 * k) + 2; i++) { const X = A.x0 + i * 150 * k - R(x * .5, 150 * k), H = 58 * k; pen.line(g, [[X, y], [X, y - H * .3]], '#8a6a4a', 5 * k); for (const j of [0, 1, 2]) pen.area(g, [[X - (19 - j * 4) * k, y - H * (.24 + j * .24)], [X + (19 - j * 4) * k, y - H * (.24 + j * .24)], [X, y - H * (.6 + j * .22)]], ['#6fa58a', '#7fb498', '#a9cdb8'][j]); }
    /* 얼음 벽과 바닥 */
    pen.box(g, 0, y - 16 * k, w, 18 * k, 0, '#e8f2f9'); pen.box(g, 0, y - 16 * k, w, 4 * k, 0, '#b9d3e6');
    pen.fade(g, 0, y, w, h - y, '#cfe4f2', '#eff7fc');
    veil(g, m, h, '246,250,253');
  };
  const bob = (g, x, y, z) => at(g, x, y, z, 0, () => {
    oval(g, 1.5, .04, 1.7, .07, 'rgba(40,80,120,.2)');
    for (const a of [.55, 2.4]) pen.line(g, [[a, -.2], [a, -.06]], '#8793a0', .06); pen.line(g, [[.2, -.03], [2.85, -.03]], '#6e7d8a', .05);
    g.beginPath(); g.moveTo(.05, -.2); g.lineTo(.05, -.78); g.quadraticCurveTo(.9, -.86, 1.6, -.8); g.quadraticCurveTo(2.7, -.66, 3.15, -.3); g.quadraticCurveTo(3.1, -.17, 2.8, -.17); g.closePath(); g.fillStyle = '#e4543c'; g.fill();
    pen.area(g, [[.05, -.44], [2.98, -.34], [3.05, -.24], [.05, -.29]], '#fff'); pen.area(g, [[.2, -.77], [1.5, -.79], [1.36, -.68], [.24, -.66]], '#7c2a1d');
    pen.line(g, [[.05, -.72], [-.2, -.86]], '#39434d', .05); pen.line(g, [[.95, -.78], [.95, -.98], [.78, -.98]], '#39434d', .05);
  });
  const runner = (g, x, y, z, ph, c, hand, run = 1) => at(g, x, y, z, 0, () => {
    const lean = .62 * run + .05, hip = [0, -.86], sh = [sin(lean) * .5, hip[1] - cos(lean) * .47];
    for (const i of [1, 0]) { const a = sin(ph + PI * i) * .46 * run + (1 - run) * (i ? -.1 : .1), l = max(0, cos(ph + PI * i)) * .28 * run, f = [a - .08 * run, -.06 - l], n = joint(hip, f, .44, .43, -1); pen.line(g, [hip, n, f], i ? c[1] : c[0], .15); pen.line(g, [[f[0] - .03, f[1] + .02], [f[0] + .13, f[1] + .03]], '#26313b', .075); }
    pen.line(g, [hip, sh], c[0], .26); pen.line(g, [[hip[0] + .02, hip[1] - .08], [sh[0] - .02, sh[1] + .06]], '#fff', .04);
    const t = [(hand[0] - x) / z, (hand[1] - y) / z], s = [sh[0], sh[1] + .05], e = joint(s, t, .3, .29, 1); pen.line(g, [s, e], c[1], .11); pen.line(g, [e, t], c[1], .09); pen.dot(g, ...t, .05, '#efc4a0');
    const hd = [sh[0] + sin(lean) * .2 + .02, sh[1] - .19]; pen.dot(g, ...hd, .135, c[2]); pen.box(g, hd[0] + .03, hd[1] - .06, .12, .09, .03, '#26313b');
  });
  const speed = {
    k: '더 빠르게', nick: '봅슬레이 밀기', s: {F: 400, t: 4}, b: {F: 400, t: 2}, act: 't', cols: '1.12fr 1.15fr 1.1fr',
    n: {
      F: {i: 1, at: [0, 0], n: '미는 힘', u: 'N', min: 200, max: 600, step: 100, x0: 0, c: FORCE, t: FORCET},
      t: {i: 1, at: [0, 1], n: '민 시간', u: '초', min: 1, max: 6, step: 1, x0: 0, c: TIME},
      I: {at: [1, .5], n: '받은 충격량', u: 'N·s', c: P, f: I2, e: s => `${tint(FORCET, num(s.F) + ' N')} × ${tint(TIME, num(s.t) + '초')}`},
      v: {at: [2, .5], n: '출발 속력', u: 'm/s', d: 1, c: VEL, f: V2, fmt: x => trim(x, 1), e: s => `${tint(P, num(I2(s)) + ' N·s')} ÷ 200 kg`},
    },
    l: [['F', 'I', '세게 밀수록'], ['t', 'I', '오래 밀수록'], ['I', 'v', '그만큼 운동량을 얻어요']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '같은 힘으로 2배 오래 밀면<br>썰매는 얼마나 빨라질까요?', p: '봅슬레이 선수들이 200 kg 썰매를 400 N으로 밀어요. 2초 동안 밀었더니 4 m/s가 됐어요. 4초 동안 밀면요?',
        s: {F: 400, t: 4}, show: [], fix: 1, ui: {wait: 1}, ask: ['힘이 같으니 4 m/s 그대로', '2배인 8 m/s', '4배인 16 m/s'],
        a: {h: '2배인 8 m/s가 돼요', show: ['v'], ui: {run: 1}, p: ['힘이 같아도 미는 동안에는 계속 빨라져요. 1초마다 2 m/s씩 더해져요.', '맞아요. 미는 동안 1초마다 2 m/s씩 더해지니 2배 오래 밀면 2배 빨라져요.', '1초마다 2 m/s씩 똑같이 더해져요. 시간이 2배면 더해진 속력도 2배예요.']},
      },
      {
        k: '충격량', h: '사각형이 넓을수록<br>더 빨라져요', p: '사각형의 넓이가 충격량이에요. 힘을 오래 줄수록 넓이가 커지고 썰매가 빨라져요. 공을 던질 때 팔을 끝까지 뻗는 것도 힘을 오래 주려는 거예요.',
        s: {F: 400, t: 4}, fix: 1, ui: {run: 1, ft: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.F)} N으로 ${num(s.t)}초 밀면<br>${trim(V2(s), 1)} m/s로 출발해요`, p: '미는 힘과 민 시간을 바꿔 보세요. 넓이가 같으면 짧고 세게 밀어도, 길고 약하게 밀어도 속력이 같아요. <b>FΔt = mv</b>',
        s: {F: 300, t: 4}, b: {F: 400, t: 2}, ui: {run: 1, ft: 1, both: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '포신이 긴 대포의 포탄은<br>왜 더 빠르게 나갈까요?', p: '두 대포는 화약이 포탄을 미는 힘이 같아요. 포신의 길이만 달라요.',
            s: {F: 400, t: 4}, show: [], lit: [], keep: 1, fix: 1, ui: {gun: 1}, after: {gun: 2}, then: m => { m.t = 0; }, ask: ['힘을 더 오래 받아서', '포탄이 더 가벼워져서', '나간 뒤에도 계속 힘을 받아서'], ok: 0,
            yes: '맞았어요. 오래 밀려서예요', yp: '포탄은 포신을 지나는 동안만 가스에 밀려요. 포신이 길면 힘을 받는 시간이 길어서 충격량이 커지고, 그만큼 더 빨라져요.',
            why: ['', '포탄은 똑같아요. 포신 안에서 보내는 시간을 비교해 보세요.', '포신을 떠나면 더는 밀어 주는 가스가 없어요.'],
          },
          {
            h: '9 m/s로 출발하게<br>미는 시간을 맞춰 보세요', p: '이번 선수들은 300 N으로 밀어요. 200 kg 썰매를 몇\u00a0초 동안 밀어야 할까요?',
            s: {F: 300, t: 2}, b: {F: 300, t: 2}, show: [], fix: ['F'], ui: {wait: 1, run: 0, once: 0, ft: 0}, btn: '밀기', throw: m => { m.ui.wait = 0; m.ui.run = 1; m.ui.once = 1; m.t = 0; return m.s.t / 2 + 1.4; }, after: {run: 1, ft: 1, wait: 0, once: 0},
            ok: m => m.s.t === 6, yes: '맞았어요. 6초예요', yp: '얻어야 하는 운동량은 200 × 9 = 1800 kg·m/s예요. 1800 ÷ 300 = 6초예요.',
            no: ({s}) => `${trim(V2(s), 1)} m/s로 출발했어요. ${V2(s) < 9 ? '더 오래' : '조금 짧게'} 밀어 보세요.`,
          },
        ],
      },
    ],
    enter(m) { m.mem = {}; },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs, A} = m;
      if (ui.gun) return guns(g, w, h, m);
      const W = w - A.x0, H = h - A.y0, y = ui.ft ? A.y0 + H * .93 : A.y0 + H * .8, z = small ? (ui.ft ? 30 : 40) : ui.ft ? 62 : 84, rate = 2, cyc = .5 + s.t / rate + 2.2, run = ui.run && ui.wait !== 1;
      let u = run ? (ui.once ? min(m.t, cyc - .4) : m.t % cyc) : 0;
      if (run && (still || m.hold)) u = .5 + s.t / rate + .2;
      const t = max(0, (u - .5) * rate), tt = min(t, s.t), v = M.speedUp(s.F, tt, SLED), gone = max(0, t - s.t), vf = V2(s), x = M.pushed(s.F, tt, SLED) + vf * gone;
      const cam = x * z, X = A.x0 + W * (small ? .3 : .36) + (gone > 0 ? min(gone * vf * .2 * z, W * .3) : 0), push = X - .2 * z;
      ice(g, w, h, m, cam, y);
      /* 1 m 마다 지나가는 눈금 */
      const step = 5 * z, r0 = ((cam % step) + step) % step;
      for (let i = -1; i < W / step + 2; i++) pen.box(g, X + i * step - r0, y + (small ? 3 : 6), small ? 8 : 16, small ? 2.4 : 4, 1, '#9fc3dc');
      const off = gone > 0 ? gone * vf * z * .8 : 0, RA = ['#3f7fd0', '#2f62a6', '#f2b632'], RB = ['#2f62a6', '#264f86', '#e4694f'];
      runner(g, X + .28 * z - off, y - .05 * z, z, x * 2.4 + 1.6, RB, [X + .78 * z - off, y - .98 * z], run ? 1 : .55); bob(g, X, y, z);
      runner(g, push - .5 * z - off, y, z, x * 2.4, RA, [push - off, y - .86 * z], run ? 1 : .55);
      const ay = y - 1.72 * z;
      if (ui.wait) { pen.chip(g, '썰매 200 kg', X + 1.35 * z, y - 1.06 * z, fs, {al: 'left', c: GREY, W: w}); pen.arrow(g, X - .1 * z, ay, X + 1.2 * z, ay, FORCE, small ? 5 : 8); pen.chip(g, `${num(s.F)} N`, X + 1.2 * z + 8, ay, fs, {al: 'left', c: FORCET, W: w}); }
      else if (!ui.ft) {
        if (t < s.t) { pen.arrow(g, X - .1 * z, ay, X + 1.2 * z, ay, FORCE, small ? 5 : 8); pen.chip(g, `${num(s.F)} N`, X + 1.2 * z + 8, ay, fs, {al: 'left', c: FORCET, W: w}); }
        const yy = ay - (small ? 44 : 84); pen.chip(g, `${num(tt, 1)}초`, A.x0 + W * .32, yy, fs + 3, {c: TIME, W: w}); pen.chip(g, `${t >= s.t ? trim(v, 1) : num(v, 1)} m/s`, A.x0 + W * .62, yy, fs + 3, {c: VEL, W: w});
      }
      if (ui.ft) {
        const cw = min(W - (small ? 16 : 60), small ? 374 : 560), ch = small ? H * .56 : H * .56, cx = A.x0 + (small ? 8 : 26), cy = A.y0 + (small ? 0 : 8), hi = 640, R = [];
        if (ui.both) R.push({F: b.F, t: b.t, fill: 'rgba(135,147,160,.28)', line: BASE, dash: [6, 5]});
        R.push({F: s.F, t: s.t, fill: 'rgba(160,58,148,.26)', line: FORCE, u: still ? 1 : clamp(tt / s.t, 0, 1)});
        const G = graph(g, m, cx, cy, cw, ch, R, {tm: 6, hi}), px = small ? 13 : fs;
        if (tt >= s.t || still) { pen.text(g, small ? `${num(I2(s))}` : `넓이 ${num(I2(s))} N·s`, (G.X(0) + G.X(s.t)) / 2, (G.Y(0) + G.Y(s.F)) / 2, px, {c: P, w: 600}); }
        pen.text(g, `${num(s.F)} N`, G.X(s.t) + (s.t > 5 ? 0 : 6), G.Y(s.F) + (s.t > 5 ? (small ? -11 : -16) : 4), px, {al: s.t > 5 ? 'right' : 'left', c: FORCET, w: 600});
        pen.chip(g, `${t >= s.t ? trim(v, 1) : num(v, 1)} m/s`, min(X + 1.8 * z, w - 50), y - 1.12 * z - (small ? 4 : 8), fs + 1, {c: VEL, W: w});
      }
    },
  };
  /* 문제: 포신의 길이 */
  const guns = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, on = ui.gun === 2, z = small ? 31 : min(W / 10.8, H / 6), X = A.x0 + W * .15, u = on ? (still ? 9 : max(0, m.t % 4.2 - .5)) : 0, a = 3.4;
    pen.fade(g, 0, 0, w, h, '#e3eef7', '#f8fbfd'); veil(g, m, h, '248,251,253');
    [[2.2, .3, '짧은 포신'], [4.6, .74, '긴 포신']].forEach(([L, q, n], i) => {
      const y = A.y0 + H * q, T = Math.sqrt(2 * L / a), t = u, v = a * T, x = t < T ? a * t * t / 2 : L + v * (t - T), bx = X + (.3 + x) * z, inside = t < T;
      pen.fade(g, A.x0 - 40, y + .78 * z, w + 60, small ? 6 : 12, '#a9cf8e', '#bddaa8');
      /* 포신은 속이 보이게 */
      pen.box(g, X - .55 * z, y - .4 * z, .62 * z, .8 * z, .14 * z, '#46525d'); pen.dot(g, X - .62 * z, y, .16 * z, '#38434d');
      pen.box(g, X, y - .34 * z, (L + .3) * z, .68 * z, 3, '#6b7883'); pen.box(g, X, y - .22 * z, (L + .3) * z, .44 * z, 0, '#e9eef2');
      if (on && u > 0) { const e = min(bx, X + (L + .3) * z); pen.box(g, X, y - .22 * z, max(0, e - X - .2 * z), .44 * z, 0, `rgba(240,150,60,${inside ? .75 : max(0, .5 - (t - T)).toFixed(2)})`); }
      pen.area(g, [[X + .1 * z, y + .34 * z], [X + 1.1 * z, y + .34 * z], [X + 1.35 * z, y + .8 * z], [X - .2 * z, y + .8 * z]], '#8a5a2c');
      if (bx < w + 30) pen.ball(g, bx, y, .2 * z, '#333d46');
      if (inside && u > 0) pen.arrow(g, bx + .25 * z, y, bx + 1.15 * z, y, FORCE, small ? 4 : 7);
      const cy = y - .34 * z - (small ? 14 : 24);
      pen.chip(g, n, X, cy, fs, {al: 'left', c: i ? FORCET : GREY, W: w});
      if (on && !inside) { pen.chip(g, `힘을 ${i ? '오래' : '짧게'} 받았어요`, X + (small ? 78 : 118), cy, fs, {al: 'left', c: TIME, W: w}); if (bx < w - 20) pen.arrow(g, bx + .3 * z, y, min(bx + .3 * z + v * z * .18, w - 6), y, VEL, small ? 4 : 7); }
    });
  };

  Flow.add('P13-03', {parts: [crash, speed]});
})();
