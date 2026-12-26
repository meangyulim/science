/* III1-08 전자기파와 스펙트럼: 흔들리는 전하가 만든 전기장과 자기장, 파장을 줄이고 늘리며 훑는 스펙트럼. 계산은 III1-08-model.js
   진공에서 속력이 모두 같아서 빨리 흔들수록 파장이 짧다. 물체는 파장과 같은 비율로 그린다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix} = Flow, M = window.III1_08;
  const {min, max, abs, round, floor, ceil, PI, cos, sin, hypot, atan2, log10, exp} = Math, RAD = PI / 180, TAU = PI * 2;
  const EC = C.orange, ET = C.orangeT, BC = C.blue, FQ = C.green, WV = C.plum, CC = '#4a5866';

  const arc = (g, x, y, r, a, b, c, w = 3) => { g.beginPath(); g.arc(x, y, max(.5, r), a, b); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, max(.1, a), max(.1, b), r, 0, 7); g.fillStyle = c; g.fill(); };
  const dart = (g, a, b, c, w) => { const L = hypot(b[0] - a[0], b[1] - a[1]); if (L < 2) return; pen.line(g, [a, b], c, w); if (L < w * 3) return; const t = atan2(b[1] - a[1], b[0] - a[0]), h = min(L * .5, w * 3.4); pen.area(g, [b, [b[0] - cos(t - .42) * h, b[1] - sin(t - .42) * h], [b[0] - cos(t + .42) * h, b[1] - sin(t + .42) * h]], c); };

  /* 여러 줄에서 동시에 출발하는 파동. px 는 그림에서의 파장, v 0 이면 진공에서 가지 못한다 */
  const lanes = (g, w, h, m, list, o = {}) => {
    const {A, small, fs, t} = m, x0 = A.x0 + (small ? 10 : 8), x1 = w - (small ? 12 : 34), y0 = small ? 6 : A.y0 + 8, H = min((h - y0 - (small ? 6 : 18)) / list.length, small ? 74 : 122), top = y0 + ((h - y0 - (small ? 6 : 18)) - H * list.length) / 2;
    pen.fade(g, 0, 0, w, h, '#eef5fb', '#fafcfe');
    const q = o.run ? clamp((t % 4.6 - .3) / 3.4, 0, 1) : 0, s0 = x0 + (small ? 26 : 50), end = x1 - (small ? 16 : 30);
    list.forEach((k, i) => {
      const y = top + H * i, yc = y + H * (small ? .67 : .6), am = min(H * .24, small ? 10 : 26), head = mix(s0, end, q * k.v);
      pen.box(g, x0, y + 3, x1 - x0, H - 6, small ? 7 : 11, '#fff');
      pen.line(g, [[s0, yc], [end, yc]], '#dfe6eb', 1.5);
      pen.line(g, [[end, y + 10], [end, y + H - 10]], '#aebac4', 2, [5, 5]);
      if (o.hide) { pen.line(g, [[s0, yc], [mix(s0, end, .5), yc]], k.c, small ? 4 : 7); pen.text(g, '?', mix(s0, end, .5) + (small ? 18 : 34), yc, small ? 22 : 38, {w: 600, c: '#8496a4', halo: 0}); }
      else if (head > s0 + 1) {
        const n = ceil((head - s0) / 2), p = Array.from({length: n + 1}, (_, j) => { const x = min(head, s0 + j * 2); return [x, yc - am * sin((head - x) / k.px * TAU) * min(1, (head - x) / 14)]; });
        pen.line(g, p, k.c, small ? 2.2 : 3.4);
        pen.line(g, [[head, yc - am * 1.25], [head, yc + am * 1.25]], C.ink, small ? 2 : 3);
      }
      pen.box(g, s0 - (small ? 18 : 32), yc - (small ? 9 : 16), small ? 18 : 32, small ? 18 : 32, small ? 4 : 7, '#4a5763'); pen.box(g, s0 - (small ? 4 : 7), yc - (small ? 7 : 12), small ? 4 : 7, small ? 14 : 24, 2, k.c);
      pen.text(g, k.n, x0 + (small ? 8 : 16), y + (small ? 14 : 20), fs, {al: 'left', c: C.ink, halo: 3, hc: '#fff'});
      if (k.lab && (!o.run || o.lab)) pen.text(g, k.lab, end - (small ? 6 : 12), y + (small ? 14 : 20), small ? 13 : 15, {al: 'right', c: C.soft, halo: 3, hc: '#fff'});
      if (!k.v && o.run) pen.text(g, small ? '진공에서는 못 가요' : '진공에는 떨릴 물질이 없어서 못 가요', s0 + (small ? 14 : 24), yc, small ? 13 : 16, {al: 'left', c: C.red, halo: 0});
    });
    if (q >= .999) pen.chip(g, o.done || '함께 닿았어요', end - (small ? 4 : 10), top + H * (o.at || 1), fs, {al: 'right', c: C.ink, W: w});
  };

  /* ── 1. 전자기파: 안테나의 전하를 흔들면. 진동수의 단위는 1억 번(10⁸ Hz) ── */
  const lam = s => 3 / s.f, SPAN = 9, AM = 1.5;
  const VIEW = {obl: [24, 20], front: [90, 0], side: [0, 0]};
  const solid = m => {
    const {w, h, A, small} = m, W = w - A.x0, k = (W - (small ? 12 : 40)) / (SPAN + .6), v = m.mem.v || VIEW.obl, a = v[0] * RAD, b = v[1] * RAD, z = 1 + .22 * clamp((v[0] - 40) / 48, 0, 1);
    const cx = A.x0 + W * (small ? .52 : .5), low = !A.x0, cy = low ? h * (m.ui.graph ? .45 : m.ui.loop ? .58 : .52) : A.y0 + (h - A.y0) * (m.ui.graph || m.ui.loop ? .6 : .52);
    return {k: k * z, P(x, y, q) { x -= SPAN / 2; const X = x * cos(a) - q * sin(a), D = x * sin(a) + q * cos(a); return [cx + X * k * z, cy - (y * cos(b) - D * sin(b)) * k * z]; }, front: clamp((v[0] - 45) / 40, 0, 1)};
  };
  const cell = (g, x, y, k, on, t) => {
    const j = on ? sin(t * 46) * 1.4 * k : 0;
    g.save(); g.translate(x + j, y); g.shadowColor = 'rgba(30,50,70,.3)'; g.shadowBlur = 10; pen.box(g, -30 * k, -58 * k, 60 * k, 116 * k, 10 * k, '#2c3944'); g.shadowBlur = 0;
    pen.box(g, -26 * k, -52 * k, 52 * k, 104 * k, 6 * k, on ? '#dff3e6' : '#465562');
    if (on) { pen.dot(g, 0, k < 1 ? 0 : -14 * k, (k < 1 ? 18 : 15) * k, '#1f9d5c'); arc(g, 0, k < 1 ? -4 * k : -17 * k, 7 * k, .35 * PI, .95 * PI, '#fff', 4 * k); if (k >= 1) [['전화', 18], ['왔어요', 35]].forEach(([n, v]) => pen.text(g, n, 0, v * k, 13 * k, {halo: 0, w: 600})); }
    g.restore();
  };
  const jar = (g, w, h, m, t) => {
    const {A, small, ui, fs} = m, W = w - A.x0, k = small ? .66 : 1.32, x = A.x0 + W * (small ? .33 : .36), y = small ? h * .5 : A.y0 + (h - A.y0) * .5, bx = w - W * (small ? .15 : .14);
    pen.fade(g, 0, 0, w, h, '#eaf3fb', '#fbfcfe');
    const T = y + 82 * k;
    for (let i = 0; i < 4; i++) { const u = (t * .3 + i / 4) % 1, r = 20 * k + u * (bx - x + 40 * k); arc(g, bx, y, r, PI - .42, PI + .42, `rgba(217,100,12,${(1 - u * .55) * min(1, u * 6)})`, small ? 2.4 : 4); }
    pen.box(g, A.x0, T + 14 * k, W, h, 0, '#e3d6c4'); pen.line(g, [[A.x0, T + 14 * k], [w, T + 14 * k]], '#c9b79f', 2);
    if (A.x0) { const q = g.createLinearGradient(A.x0, 0, A.x0 + 60, 0); q.addColorStop(0, '#fafcfe'); q.addColorStop(1, 'rgba(250,252,254,0)'); g.fillStyle = q; g.fillRect(A.x0, T, 60, h); }
    /* 유리통과 공기 펌프 */
    pen.line(g, [[x - 60 * k, T + 6 * k], [x - 108 * k, T + 6 * k]], '#7b8a96', 9 * k);
    pen.box(g, x - 150 * k, T - 30 * k, 46 * k, 44 * k, 6 * k, '#5d6b77'); pen.dot(g, x - 127 * k, T - 10 * k, 14 * k, '#fff'); pen.line(g, [[x - 127 * k, T - 10 * k], [x - 136 * k, T - 4 * k]], C.red, 2.4 * k);
    pen.box(g, x - 82 * k, T, 164 * k, 14 * k, 5 * k, '#7b8a96');
    pen.line(g, [[x, y - 86 * k], [x, y - 58 * k]], '#8b97a2', 1.6);
    cell(g, x, y, k, ui.jar > 1, t);
    g.beginPath(); g.moveTo(x - 70 * k, T); g.lineTo(x - 70 * k, y - 30 * k); g.arc(x, y - 30 * k, 70 * k, PI, 0); g.lineTo(x + 70 * k, T); g.closePath(); g.fillStyle = 'rgba(150,200,232,.2)'; g.fill(); g.strokeStyle = '#7fa9c6'; g.lineWidth = small ? 2.4 : 4; g.stroke();
    pen.line(g, [[x - 54 * k, y + 40 * k], [x - 54 * k, y - 34 * k]], 'rgba(255,255,255,.85)', 5 * k); pen.dot(g, x, y - 104 * k, 7 * k, '#7fa9c6');
    cell(g, bx, y + 6 * k, k * .78, 0, t);
    pen.chip(g, '공기를 모두 뺌', x - (small ? 4 : 0), T + (small ? 23 : 44), fs, {W: w});
    pen.chip(g, '전화 거는 중', bx, T + (small ? 23 : 44), fs, {W: w});
    if (ui.jar > 1) { pen.chip(g, small ? '소리는 안 들려요' : '떨고 있지만 소리는 안 들려요', x + (small ? 30 : 0), small ? 14 : y - 132 * k, fs, {c: C.red, W: w}); }
  };
  const plate = (g, x, y, w, h) => { g.save(); g.shadowColor = 'rgba(30,60,90,.16)'; g.shadowBlur = 8; pen.box(g, x, y, w, h, 10, '#fff'); g.restore(); };
  const field = {
    k: '전자기파', nick: '전자기파', s: {f: 1}, b: {f: 1}, act: 'f', cols: '1.1fr 1fr 1.3fr 1.25fr',
    n: {
      f: {i: 1, at: [0, 0], n: '1초에 흔드는 횟수', u: '억 번', d: 1, min: .5, max: 3, step: .1, x0: .5, c: FQ},
      T: {at: [1, 0], n: '한 번 흔드는 시간', u: 'ns', d: 1, c: CC, f: s => 10 / s.f, lo: () => 0, hi: () => 22, e: s => `1초 ÷ ${tint(FQ, num(s.f, 1) + '억')}`},
      L: {at: [2, 0], n: '나아간 거리(파장)', u: 'm', d: 1, c: WV, f: lam, lo: () => 0, hi: () => 6.6, e: s => `3 × 10⁸ m/s × ${tint(CC, num(10 / s.f, 1) + ' ns')}`},
      v: {at: [3, 0], n: '마루의 속력', u: '× 10⁸ m/s', d: 1, c: EC, t: ET, f: s => s.f * lam(s), lo: () => 0, hi: () => 4.4, tag: (s, b) => (s.f === b.f ? '' : '그대로'), e: s => `${tint(FQ, num(s.f, 1) + ' × 10⁸')} × ${tint(WV, num(lam(s), 1) + ' m')}`},
    },
    l: [['f', 'T', '빠를수록 짧아요'], ['T', 'L', '그동안 나아가요'], ['L', 'v']],
    claim: m => `1초에 ${num(m.s.f, 1)}억 번 흔들면<br>파장은 ${num(lam(m.s), 1)} m예요`,
    enter(m, st) { m.mem.goal = VIEW[(st && st.ui && st.ui.view) || 'obl']; if (!m.mem.v) m.mem.v = [...m.mem.goal]; m.mem.free = 0; },
    steps: [
      {
        k: '예상', h: '공기를 뺀 유리통 속<br>휴대 전화에 전화를 걸면?', p: '펌프로 공기를 모두 뺐어요. 벨 소리와 진동이 켜져 있는 전화예요.', s: {f: 1}, show: [], fix: 1, ui: {jar: 1}, ask: ['전화가 걸리지 않는다', '걸리지만 소리는 안 들린다', '걸리고 소리도 들린다'],
        a: {h: '전화는 걸리는데<br>소리는 안 들려요', p: ['전화를 이어 주는 전파는 빈 곳도 지나가요. 소리는 공기가 떨려야 해서 유리통 밖으로 나오지 못해요.', '맞아요. 전파는 빈 곳도 지나가지만, 소리는 공기가 떨려야 해서 유리통 밖으로 나오지 못해요.', '전파는 빈 곳도 지나가요. 하지만 소리는 공기가 떨려야 해서 유리통 밖으로 나오지 못해요.'], show: [], ui: {jar: 2}}, go: '무엇이 흔들릴까요?',
      },
      {k: '전기장', h: '전하를 흔들면<br>전기장이 흔들리며 퍼져요', p: '안테나 속 전하가 오르내리면 둘레의 전기장도 위아래로 바뀌어요. 물질이 떨리는 게 아니라서 빈 곳에서도 퍼져요.', s: {f: 1}, show: [], lit: ['f'], ui: {E: 1}},
      {k: '자기장', h: '전기장이 변하면<br>자기장이 생겨요', p: '자기장이 변하면 또 전기장이 생겨요. 서로를 만들며 나아가는 이 파동이 <b>전자기파</b>예요. 맥스웰이 예언하고 헤르츠가 확인했어요.', s: {f: 1}, show: [], lit: ['f'], ui: {E: 1, B: 1, loop: 1}},
      {k: '수직', h: '앞에서 보면<br>두 장은 서로 수직이에요', p: '전기장은 위아래, 자기장은 양옆으로 흔들려요. 나아가는 방향은 나를 향하니 거기에도 수직이에요. 그래서 <b>횡파</b>예요.', s: {f: 1}, show: [], lit: ['f'], ui: {E: 1, B: 1, P: 1, view: 'front'}},
      {k: '함께', h: '전기장이 가장 셀 때<br>자기장도 가장 세요', p: '한곳을 지켜보면 둘이 함께 커지고 함께 작아져요. 전하가 한 번 오르내리는 동안 마루는 꼭 한 <b>파장</b>을 나아가요.', s: {f: 1}, show: ['T', 'L'], lit: ['f', 'T', 'L'], ui: {E: 1, B: 1, P: 1, graph: 1, rule: 1}},
      {k: '속력', h: '2배로 빨리 흔들어도<br>나란히 나아가요', p: '한 번 흔드는 시간이 절반이니 파장도 절반이에요. 그래서 속력은 3 × 10⁸ m/s 그대로예요.', s: {f: 2}, b: {f: 1}, ui: {race: 1}},
      {k: '바꿔 보기', free: 1, h: m => field.claim(m), p: 'FM 라디오 방송국이 1초에 1억 번쯤 흔들어요. 그림을 끌면 돌려 볼 수 있어요. 아주 느리게 그렸어요. <b>c = fλ</b>', s: {f: 1.5}, ui: {E: 1, B: 1, rule: 1, turn: 1}},
      {
        k: '문제', tasks: [
          {
            h: '파장이 3 m인 라디오파를<br>만들어 보세요', p: '마루는 1초에 3억 m를 나아가요. 1초에 몇 번 흔들어야 할까요?', s: {f: 2.2}, show: [], ui: {E: 1, B: 1}, btn: '이만큼 흔들어요', ok: m => abs(m.s.f - 1) < .05, after: {rule: 1}, then: m => m.to({f: 1}),
            yes: '맞았어요. 1억 번,<br>곧 1 × 10⁸ Hz예요', yp: '진동수는 속력을 파장으로 나눈 값이에요. 3 × 10⁸ m/s ÷ 3 m = 1 × 10⁸ Hz', no: m => `지금 파장은 ${num(lam(m.s), 1)} m예요. ${m.s.f > 1 ? '천천히 흔들면 길어져요.' : '빨리 흔들면 짧아져요.'}`,
          },
          {
            h: '전기장이 0인 순간,<br>같은 자리의 자기장은?', p: '전기장만 그린 그림이에요. 표시한 자리의 화살표를 지켜보세요.', s: {f: 1}, show: [], fix: 1, ui: {E: 1, P: 1}, ask: ['가장 세다', '0이다', '절반이다'], ok: 1, after: {B: 1, graph: 1},
            yes: '맞았어요. 자기장도 0이에요', yp: '전기장과 자기장은 박자가 같아요. 함께 0이 되고, 함께 가장 세져요.', why: ['둘이 번갈아 커지는 것처럼 보이지만 박자가 같아요.', '', '둘은 늘 같은 비율로 커지고 작아져요. 한쪽이 0이면 어떨까요?'],
          },
          {
            h: '전자기파에 대해<br>바르게 말한 것은?', p: '두 장의 화살표가 어느 쪽을 향하는지 보고 골라 보세요.', s: {f: 1}, show: [], fix: 1, ui: {E: 1, B: 1}, ask: ['공기가 있어야 전달된다', '나아가는 방향으로 흔들린다', '나아가는 방향에 수직으로 흔들린다'], ok: 2, after: {P: 1}, then: m => { m.mem.goal = VIEW.front; },
            yes: '맞았어요. 전자기파는 횡파예요', yp: '전기장과 자기장이 모두 나아가는 방향에 수직으로 흔들려요.', why: ['공기를 뺀 유리통 속 전화도 걸렸어요.', '그러면 소리 같은 종파예요. 화살표가 어느 쪽을 향하는지 보세요.', ''],
          },
        ],
      },
    ],
    knobs(m) { return m.ui.turn ? [{id: 'V', x: (m.A.x0 + m.w) / 2, y: (m.A.y0 + m.h) / 2, w: (m.w - m.A.x0) / 2, h: (m.h - m.A.y0) / 2}] : []; },
    grab(m, id, p) { m.mem.from = [...p, ...m.mem.v]; m.mem.free = 1; m.mem.o = [(m.A.x0 + m.w) / 2, (m.A.y0 + m.h) / 2]; },
    pull(m, id, x, y) { const q = m.mem, dx = x + m.off[0] - q.from[0], dy = y + m.off[1] - q.from[1]; q.v = [clamp(q.from[2] + dx * .28, -30, 90), clamp(q.from[3] + dy * .25, -10, 65)]; q.goal = q.v; },
    tick(m, e) {
      const q = m.mem;
      q.ph = (q.ph || 0) + e * m.s.f / 2.4;
      q.T = (q.T || 0) + e;
      const o = q.goal || VIEW.obl, k = 1 - exp(-e * 3.6);
      q.v = q.v ? [mix(q.v[0], o[0], k), mix(q.v[1], o[1], k)] : [...o];
    },
    draw(g, w, h, m) {
      const {s, ui, small, A, fs} = m, ph = m.mem.ph || 0, L = lam(s), t = m.mem.T || 0;
      if (ui.jar) return jar(g, w, h, m, t);
      if (ui.race) return lanes(g, w, h, m, [{n: '1초에 1억 번', px: small ? 84 : 150, c: '#9aa8b4', v: 1, lab: '파장 3 m'}, {n: '1초에 2억 번', px: small ? 42 : 75, c: EC, v: 1, lab: '파장 1.5 m'}], {run: 1, lab: 1, done: '나란히 닿았어요'});
      const q = solid(m), {P} = q, z = small ? .62 : 1, F = q.front, wave = x => sin(TAU * (ph - x / L));
      pen.fade(g, 0, 0, w, h, '#eaf2fb', '#fbfaf8');
      const N = 150, ax = [P(-.1, 0, 0), P(SPAN + .25, 0, 0)];
      /* 안테나와 전하 */
      g.globalAlpha = 1 - F * .8;
      pen.line(g, [P(0, -1.45, 0), P(0, 1.45, 0)], '#5d6b77', 9 * z); pen.line(g, [P(0, -1.4, 0), P(0, 1.4, 0)], '#a9b7c1', 4 * z);
      g.globalAlpha = 1;
      dart(g, ax[0], ax[1], '#6f7e8b', 2.4 * z);
      const curve = (f, c, fill) => { const p = []; for (let i = 0; i <= N; i++) { const x = SPAN * i / N; p.push(P(x, ...f(wave(x) * AM))); } pen.area(g, [P(0, 0, 0), ...p, P(SPAN, 0, 0)], fill); return p; };
      const at = SPAN / 2, some = x => F < .4 || abs(x - at) < .01;
      const arrows = (f, c) => { for (let i = 1; i <= 36; i++) { const x = SPAN * i / 36; if (some(x)) dart(g, P(x, 0, 0), P(x, ...f(wave(x) * AM)), c, 1.9 * z); } };
      if (ui.B) { const f = v => [0, v], p = curve(f, BC, 'rgba(35,96,196,.12)'); g.globalAlpha = .8; arrows(f, BC); g.globalAlpha = 1 - F * .6; pen.line(g, p, BC, 3 * z); g.globalAlpha = 1; }
      if (ui.E) { const f = v => [v, 0], p = curve(f, EC, 'rgba(217,100,12,.12)'); g.globalAlpha = .8; arrows(f, EC); g.globalAlpha = 1 - F * .6; pen.line(g, p, EC, 3 * z); g.globalAlpha = 1; }
      if (F < .5) { const c = P(0, sin(TAU * ph) * AM, 0); pen.ball(g, ...c, 13 * z, C.red); pen.text(g, '+', c[0], c[1], 17 * z, {halo: 0, c: '#fff', w: 600}); if (!small) pen.text(g, '전하', c[0] - 22, c[1], 15, {al: 'right', c: C.red}); }
      if (ui.P || F > .5) {
        const e = wave(at) * AM, o = P(at, 0, 0);
        if (F > .5) { pen.dot(g, ...o, AM * q.k * 1.12, `rgba(255,255,255,${.75 * F})`); for (const [f, c] of [[[AM, 0], EC], [[0, AM], BC]]) { const a = P(at, ...f), b = P(at, -f[0], -f[1]); pen.line(g, [a, b], c + '44', 2.4 * z, [6, 5]); } }
        if (ui.B) pen.arrow(g, ...o, ...P(at, 0, e), BC, 7 * z);
        if (ui.E) pen.arrow(g, ...o, ...P(at, e, 0), EC, 7 * z);
        pen.dot(g, ...o, 8 * z, '#fff'); pen.dot(g, ...o, 5.5 * z, C.ink);
        if (F > .7) {
          pen.dot(g, ...o, 12 * z, '#fff'); arc(g, ...o, 12 * z, 0, 7, C.ink, 3 * z); pen.dot(g, ...o, 4.5 * z, C.ink);
          const a = P(at, AM, 0), b = P(at, 0, -AM); pen.chip(g, '전기장', a[0], a[1] - (small ? 14 : 24), fs, {c: ET}); if (ui.B) pen.chip(g, '자기장', b[0] + (small ? 14 : 30), b[1], fs, {al: 'left', c: BC, W: w});
          pen.chip(g, '나를 향해 와요', o[0] + (small ? 18 : 34), o[1] + (small ? 34 : 56), fs, {al: 'left', W: w});
        }
      }
      if (F < .3) {
        /* 마루에 붙어 가는 파장 자 */
        const c0 = L * (ph - .25), n = floor((SPAN - .2 - c0) / L), x1 = c0 + n * L, x2 = x1 - L;
        if (ui.rule && x2 > -.01) { const a = P(x2, AM, 0), b = P(x1, AM, 0), u = small ? 13 : 24; pen.span(g, a[0], a[1] - u, b[0], b[1] - u, WV, 3 * z + 1, small ? 5 : 7); pen.chip(g, `파장 ${num(L, 1)} m`, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - u - (small ? 14 : 22), fs, {c: WV, W: w}); }
        if (!small) { pen.chip(g, '전기장', P(SPAN, 0, 0)[0] - 4, P(SPAN, AM, 0)[1] - 12, fs, {al: 'right', c: ET, W: w}); if (ui.B) pen.chip(g, '자기장', P(SPAN * .9, 0, AM)[0], P(SPAN * .9, 0, AM)[1] + 26, fs, {c: BC, W: w}); } else { pen.chip(g, '전기장', w - 6, ui.loop ? h - 38 : 16, 13, {al: 'right', c: ET}); if (ui.B) pen.chip(g, '자기장', w - 6, h - 14, 13, {al: 'right', c: BC}); }
      }
      if (ui.graph) {
        /* 표시한 자리에서 시간에 따라 */
        const W = small ? 132 : 268, H = small ? 66 : 124, low = !A.x0, x = low ? (small ? 6 : 14) : w - W - 34, y = low ? h - H - (small ? 6 : 12) : A.y0 + 8, a = x + (small ? 8 : 16), b = x + W - (small ? 8 : 16), c = y + H * .58, f = u => wave(at + (1 - u) * 1.6 * L);
        plate(g, x, y, W, H); pen.line(g, [[a, c], [b, c]], C.line, 1.5);
        pen.text(g, small ? '이 자리에서' : '표시한 자리의 두 장', x + W / 2, y + (small ? 11 : 17), small ? 12.5 : 14.5, {halo: 0, c: C.soft});
        const line = (k, col, W2) => pen.line(g, Array.from({length: 81}, (_, i) => [mix(a, b, i / 80), c - f(i / 80) * H * k]), col, W2);
        if (ui.B) line(.2, BC, small ? 2.4 : 3.4); line(.32, EC, small ? 2.4 : 3.4);
        if (ui.B) pen.dot(g, b, c - f(1) * H * .2, small ? 3.5 : 5, BC); pen.dot(g, b, c - f(1) * H * .32, small ? 3.5 : 5, EC);
      }
      if (ui.loop) {
        const W = small ? 150 : 300, H = small ? 62 : 118, x = w - W - (small ? 6 : 34), y = small ? 6 : A.y0 + 6, on = (t * .7) % 1 < .5, a = [x + W * .2, y + H * .5], b = [x + W * .8, y + H * .5], r = small ? 17 : 30;
        plate(g, x, y, W, H);
        for (const [p, c, n, k] of [[a, EC, '전기장', !on], [b, BC, '자기장', on]]) { pen.dot(g, ...p, r + (k ? (small ? 3 : 6) : 0), c + (k ? '38' : '1c')); pen.text(g, small ? n[0] + '기장' : n, ...p, small ? 12 : 15, {halo: 0, w: 600, c: c === EC ? ET : c}); }
        const u = a[0] + r + (small ? 5 : 12), v = b[0] - r - (small ? 5 : 12), d = small ? 9 : 17;
        pen.arrow(g, u, a[1] - d, v, a[1] - d, on ? EC : '#ccd5dc', small ? 2.6 : 4.5); pen.arrow(g, v, a[1] + d, u, a[1] + d, on ? '#ccd5dc' : BC, small ? 2.6 : 4.5);
        if (!small) { pen.text(g, '변하면 생겨요', (u + v) / 2, a[1] - d - 17, 14, {halo: 0, c: C.soft}); pen.text(g, '변하면 생겨요', (u + v) / 2, a[1] + d + 18, 14, {halo: 0, c: C.soft}); }
      }
    },
  };

  /* ── 2. 스펙트럼: 가로로 1 눈금마다 파장이 10배인 띠. x = log10(파장 m) ── */
  const X0 = -13, X1 = 3, LM = s => 10 ** s.x, reg = s => M.region(LM(s)), idx = s => M.REGIONS.indexOf(reg(s));
  const TONE = {gamma: ['#d9d2ef', '#6b5ca5'], xray: ['#cbdaf5', '#3f66b8'], uv: ['#e5d2f5', '#8447bd'], vis: ['#fff', '#23303b'], ir: ['#f8d3cc', '#b5402f'], mw: ['#fbe2bf', '#b4620c'], radio: ['#ebe3c8', '#806820']};
  const HUE = {보라: '보랏빛', 파랑: '파란빛', 초록: '초록빛', 노랑: '노란빛', 주황: '주황빛', 빨강: '빨간빛'};
  const seen = nm => { const c = M.visibleRGB(clamp(nm, 400, 700)).map(v => round(v * .86)); return `rgb(${c.join()})`; };
  const shade = l => (M.region(l).id === 'vis' ? `rgb(${M.visibleRGB(clamp(l * 1e9, 400, 700)).map(v => round(v * .58)).join()})` : TONE[M.region(l).id][1]);
  const tone = l => { const r = M.region(l); return r.id === 'vis' ? seen(l * 1e9) : TONE[r.id][1]; };
  const UP = n => String(n).replace(/\d|-/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(c)]);
  const sci = v => { let e = floor(v + 1e-9), a = (10 ** (v - e)).toFixed(1); if (a === '10.0') { a = '1.0'; e++; } return `${a} × 10${UP(e)}`; };
  const len = l => { const q = M.lengthUnit(l * (1 + 1e-9)); return [+q.v.toPrecision(2), q.u]; };
  const long = l => len(l).join(' ');
  const mult = (s, b) => { const r = 10 ** (b.x - s.x), k = r < 1 ? 1 / r : r, t = k < 9999 ? round(k) : '10' + UP(round(log10(k))); return abs(log10(r)) < .15 ? '' : r > 1 ? `${t}배` : `${t}분의 1`; };
  /* 크기가 다른 것들. s 는 그림에서의 크기, 왼쪽 아래가 (x, y) */
  const THING = [
    ['원자핵', 1e-14, 1, (g, x, y, s) => { for (const [a, b, c] of [[.3, .3, '#d2584a'], [.68, .28, '#5a7fc0'], [.5, .55, '#d2584a'], [.24, .66, '#5a7fc0'], [.74, .64, '#d2584a'], [.5, .82, '#5a7fc0']]) pen.ball(g, x + a * s, y - b * s, s * .22, c); }],
    ['원자', 1e-10, 1, (g, x, y, s) => { const q = g.createRadialGradient(x + s / 2, y - s / 2, 0, x + s / 2, y - s / 2, s / 2); q.addColorStop(0, 'rgba(70,120,200,.6)'); q.addColorStop(.5, 'rgba(90,140,214,.32)'); q.addColorStop(1, 'rgba(90,140,214,0)'); pen.dot(g, x + s / 2, y - s / 2, s / 2, q); pen.dot(g, x + s / 2, y - s / 2, max(1.5, s * .025), C.red); }],
    ['DNA', 2e-9, 1, (g, x, y, s) => { const p = [[], []]; for (let i = 0; i <= 30; i++) { const v = i / 30, a = cos(v * 7.4) * .42; p[0].push([x + s * (.5 + a), y - v * s * 1.7]); p[1].push([x + s * (.5 - a), y - v * s * 1.7]); } for (let i = 1; i < 30; i += 3) pen.line(g, [p[0][i], p[1][i]], '#a9bccb', max(1, s * .03)); pen.line(g, p[0], '#d2584a', max(1.5, s * .07)); pen.line(g, p[1], '#4a77bd', max(1.5, s * .07)); }],
    ['바이러스', 1e-7, 1, (g, x, y, s) => { const c = [x + s / 2, y - s / 2]; for (let i = 0; i < 14; i++) { const a = i * TAU / 14, e = [c[0] + cos(a) * s * .48, c[1] + sin(a) * s * .48]; pen.line(g, [c, e], '#a04a5c', max(1, s * .035)); pen.dot(g, ...e, s * .045, '#c8647a'); } pen.ball(g, ...c, s * .36, '#c98a9c'); }],
    ['세균', 1.5e-6, 1, (g, x, y, s) => { for (const k of [-.1, .06]) pen.line(g, Array.from({length: 41}, (_, i) => [x + s * (.04 - .42 * i / 40), y - s * (.24 + k + .032 * sin(i * .42 + k * 20))]), '#6fa287', max(1, s * .02)); pen.box(g, x, y - s * .46, s, s * .46, s * .23, '#5f9c7c'); pen.box(g, x + s * .1, y - s * .4, s * .7, s * .12, s * .06, 'rgba(255,255,255,.35)'); }],
    ['적혈구', 8e-6, 1, (g, x, y, s) => { oval(g, x + s / 2, y - s * .42, s / 2, s * .4, '#cf4b42'); oval(g, x + s / 2, y - s * .44, s * .26, s * .19, '#b0342d'); oval(g, x + s / 2, y - s * .47, s * .22, s * .14, '#d8665c'); }],
    ['머리카락 굵기', 8e-5, 1, (g, x, y, s) => { const q = g.createLinearGradient(x, 0, x + s, 0); q.addColorStop(0, '#3d2c22'); q.addColorStop(.4, '#7a5a45'); q.addColorStop(1, '#33241b'); pen.box(g, x, y - s * 1.5, s, s * 1.5, 0, q); for (let i = 0; i < 6; i++) pen.line(g, Array.from({length: 9}, (_, j) => [x + s * j / 8, y - s * (.1 + i * .25 + .05 * sin(j * 1.9 + i))]), 'rgba(255,240,220,.28)', max(1, s * .012)); }],
    ['모래알', 1e-3, 1, (g, x, y, s) => { pen.area(g, [[x + .06 * s, y - .3 * s], [x + .2 * s, y - .74 * s], [x + .52 * s, y - .92 * s], [x + .86 * s, y - .72 * s], [x + s, y - .34 * s], [x + .8 * s, y], [x + .24 * s, y]], '#d9b26c'); pen.area(g, [[x + .2 * s, y - .74 * s], [x + .52 * s, y - .92 * s], [x + .6 * s, y - .5 * s], [x + .3 * s, y - .4 * s]], '#ecd09a'); pen.area(g, [[x + .6 * s, y - .5 * s], [x + s, y - .34 * s], [x + .8 * s, y], [x + .5 * s, y]], '#c2974e'); }],
    ['개미', 5e-3, 1, (g, x, y, s) => { for (const a of [.4, .52, .64]) for (const d of [-1, 1]) pen.line(g, [[x + a * s, y - .26 * s], [x + (a + d * .1) * s, y - .3 * s], [x + (a + d * .17) * s, y]], '#4b2f22', max(1, s * .025)); oval(g, x + .2 * s, y - .28 * s, s * .2, s * .13, '#5d3a29'); oval(g, x + .52 * s, y - .28 * s, s * .13, s * .08, '#6d4532'); oval(g, x + .78 * s, y - .32 * s, s * .11, s * .1, '#5d3a29'); pen.line(g, [[x + .84 * s, y - .4 * s], [x + .92 * s, y - .5 * s], [x + s, y - .44 * s]], '#4b2f22', max(1, s * .02)); pen.dot(g, x + .82 * s, y - .34 * s, s * .018, '#fff'); }],
    ['100원 동전', 2.4e-2, 1, (g, x, y, s) => { const c = [x + s / 2, y - s / 2]; pen.dot(g, ...c, s / 2, '#a9b3bb'); pen.dot(g, ...c, s * .45, '#d3dade'); arc(g, ...c, s * .42, 0, 7, '#b4bec5', max(1, s * .012)); if (s > 24) pen.text(g, '100', c[0], c[1] + s * .02, s * .34, {halo: 0, w: 600, c: '#7d8992'}); }],
    ['스마트폰', .15, .5, (g, x, y, s) => { pen.box(g, x, y - s, s * .5, s, s * .06, '#2c3944'); pen.box(g, x + s * .02, y - s * .97, s * .46, s * .94, s * .045, '#cfe4f4'); for (let i = 0; i < 6; i++) pen.box(g, x + s * (.07 + (i % 3) * .13), y - s * (.86 - floor(i / 3) * .14), s * .09, s * .09, s * .02, ['#e88b4d', '#5a9bd8', '#6cb38a', '#c27fc9', '#e2b13c', '#d8695e'][i]); }],
    ['사람', 1.7, .42, (g, x, y, s) => { const c = x + s * .21; pen.line(g, [[c - s * .05, y - s * .46], [c - s * .06, y - s * .02]], '#34506b', s * .085); pen.line(g, [[c + s * .05, y - s * .46], [c + s * .06, y - s * .02]], '#34506b', s * .085); pen.line(g, [[c - s * .1, y - s * .77], [c - s * .15, y - s * .47]], '#c9714a', s * .055); pen.line(g, [[c + s * .1, y - s * .77], [c + s * .15, y - s * .47]], '#c9714a', s * .055); pen.box(g, c - s * .1, y - s * .82, s * .2, s * .4, s * .06, '#e0865c'); pen.dot(g, c, y - s * .915, s * .07, '#f0c8a4'); g.beginPath(); g.arc(c, y - s * .93, s * .074, PI, 0); g.fillStyle = '#3f3029'; g.fill(); }],
    ['건물', 30, .6, (g, x, y, s) => { pen.box(g, x, y - s, s * .6, s, [s * .02, s * .02, 0, 0], '#8fa6b8'); for (let r = 0; r < 9; r++) for (let q = 0; q < 5; q++) pen.box(g, x + s * (.045 + q * .108), y - s * (.95 - r * .1), s * .075, s * .055, s * .006, (r * 5 + q * 3) % 7 ? '#dcebf5' : '#ffe9a8'); pen.box(g, x + s * .24, y - s * .07, s * .12, s * .07, 0, '#5d7486'); }],
    ['산', 1000, 2, (g, x, y, s) => { pen.area(g, [[x, y], [x + s * .5, y - s * .55], [x + s * .7, y - s * .5], [x + s * 1.05, y - s], [x + s * 1.4, y - s * .6], [x + s * 1.6, y - s * .52], [x + s * 2, y]], '#7fa68a'); pen.area(g, [[x + s * 1.05, y - s], [x + s * 1.4, y - s * .6], [x + s * 1.6, y - s * .52], [x + s * 2, y], [x + s * 1.2, y]], '#6a937a'); }],
  ];
  const bandGeo = m => { const {w, A, small} = m; return {x0: A.x0 + (small ? 8 : 6), x1: w - (small ? 8 : 36), y: small ? 8 : A.y0 + 12, h: small ? 22 : 38}; };
  const band = (g, m, w) => {
    const {ui, small, s} = m, q = bandGeo(m), X = v => mix(q.x0, q.x1, (v - X0) / (X1 - X0)), mid = q.y + q.h / 2;
    g.save(); g.beginPath(); g.roundRect(q.x0, q.y, q.x1 - q.x0, q.h, small ? 5 : 8); g.clip();
    for (const r of M.REGIONS) {
      const a = r.lo ? max(X0, log10(r.lo)) : X0, b = isFinite(r.hi) ? log10(r.hi) : X1, x = X(a), W = X(b) - x;
      if (ui.blank && r.id !== 'vis') { pen.box(g, x, q.y, W + 1, q.h, 0, '#dbe4eb'); continue; }
      if (r.id === 'vis') { if (ui.blank) { pen.box(g, x, q.y, W + 1, q.h, 0, '#dbe4eb'); continue; } const u = g.createLinearGradient(x, 0, x + W, 0); for (let i = 0; i <= 6; i++) u.addColorStop(i / 6, seen(400 + 50 * i)); pen.box(g, x, q.y, W, q.h, 0, u); } else pen.box(g, x, q.y, W + 1, q.h, 0, TONE[r.id][0]);
    }
    g.restore();
    if (!ui.blank) for (const r of M.REGIONS) {
      if (r.id === 'vis') continue;
      const a = r.lo ? log10(r.lo) : X0, b = isFinite(r.hi) ? log10(r.hi) : X1, W = X(b) - X(a), n = small ? r.short : r.name, px = small ? 13 : 16;
      if (pen.wide(g, n, px, 500) < W - 2) pen.text(g, n, (X(a) + X(b)) / 2, mid, px, {halo: 0, c: '#33414d'});
    }
    if (!small) for (const [v, n] of [[-12, '1 pm'], [-9, '1 nm'], [-6, '1 μm'], [-3, '1 mm'], [0, '1 m'], [3, '1 km']]) { pen.line(g, [[X(v), q.y + q.h + 2], [X(v), q.y + q.h + 8]], '#8b97a2', 1.6); pen.text(g, n, X(v), q.y + q.h + 19, 14, {al: v === 3 ? 'right' : 'center', c: C.soft}); }
    if (ui.vis) {
      /* 눈에 보이는 좁은 줄을 크게 */
      const a = X(log10(4e-7)), b = X(log10(7e-7)), y0 = q.y + q.h, y1 = y0 + (small ? 44 : 118), H = small ? 62 : 130, W = (q.x1 - q.x0) * (small ? .9 : .74), c0 = (q.x0 + q.x1) / 2 - W / 2, u = g.createLinearGradient(c0, 0, c0 + W, 0);
      for (let i = 0; i <= 12; i++) u.addColorStop(i / 12, seen(400 + 25 * i));
      pen.area(g, [[a, y0], [b, y0], [c0 + W, y1], [c0, y1]], 'rgba(120,140,160,.16)');
      pen.box(g, c0, y1, W, H, small ? 8 : 12, u);
      for (const [nm, n] of [[400, '보라'], [550, '초록'], [700, '빨강']]) { const x = mix(c0, c0 + W, (nm - 400) / 300), al = nm === 400 ? 'left' : nm === 700 ? 'right' : 'center'; pen.text(g, `${n} ${nm / 1000} μm`, x, y1 + H + (small ? 15 : 24), small ? 13 : 16, {al, c: C.soft}); }
      pen.chip(g, '눈에 보이는 빛', c0 + W / 2, y1 + H / 2, m.fs + (small ? 0 : 2), {W: w});
    }
    return {X, q};
  };
  const thing = (g, w, h, m) => {
    const {A, small, s, fs, ui} = m, l = LM(s), F = A.x0 + (small ? 4 : 10), PX = small ? 118 : min(232, (h - A.y0) * .5), base = h - (small ? 12 : 26), col = tone(l), t = m.mem.T || 0, q = bandGeo(m), y = small ? q.y + q.h + 47 : q.y + q.h + 106, am = small ? 13 : 28;
    pen.line(g, [[A.x0, base], [w, base]], '#c3ced6', small ? 2 : 3);
    for (const [n, size, wd, f] of THING) {
      const z = size / l * PX, x = F + z * .5, a = clamp((z - 9) / 12, 0, 1) * clamp((PX * 4 - z) / PX, 0, 1);
      if (a <= 0 || x > w + 20) continue;
      g.save(); g.beginPath(); g.rect(A.x0, small ? y - 10 : y - 30, w - A.x0, h); g.clip(); g.globalAlpha = a; f(g, x, base, z);
      g.restore();
    }
    for (const [n, size, wd] of THING) {
      const z = size / l * PX, x = F + z * .5, a = clamp((z - 16) / 10, 0, 1) * clamp((PX * 2.9 - z) / 40, 0, 1), W = z * wd, H = {개미: .5, 세균: .46, 적혈구: .82, DNA: 1.7, '머리카락 굵기': 1.5}[n] || 1;
      if (a <= 0) continue;
      g.globalAlpha = a; pen.chip(g, `${n} ${long(size)}`, max(A.x0 + (small ? 4 : 8), min(x + W / 2, w)), max(y + am + (small ? 14 : 24), base - z * H - (small ? 13 : 20)), small ? 13 : 15, {W: w}); g.globalAlpha = 1;
    }
    /* 물결: 파장은 그림에서 늘 같은 길이 */
    const p = [], x0 = A.x0 + (small ? 0 : 6);
    for (let x = x0; x <= w; x += 3) p.push([x, y - am * sin((x - x0 - t * (small ? 60 : 110)) / PX * TAU)]);
    pen.line(g, p, 'rgba(255,255,255,.9)', small ? 6 : 9); pen.line(g, p, col, small ? 3 : 4.6);
    if (ui.rule !== 0) { const a = F + PX * (small ? 1.05 : 1.35), k = y - am - (small ? 13 : 26); pen.span(g, a, k, a + PX, k, C.ink, small ? 2 : 2.6, small ? 4 : 6); pen.chip(g, `파장 ${long(l)}`, a + PX / 2, k - (small ? 1 : 0), fs + (small ? 0 : 1), {c: shade(l), W: w}); }
  };
  const RACE = {
    all: [{n: '감마선', px: 9, c: TONE.gamma[1], v: 1}, {n: '눈에 보이는 빛', px: 26, c: '#2f9a4a', v: 1}, {n: '라디오파', px: 150, c: TONE.radio[1], v: 1}, {n: '초음파', px: 40, c: '#8b97a2', v: 0}],
    three: [{n: 'X선', px: 12, c: TONE.xray[1], v: 1}, {n: '라디오파', px: 150, c: TONE.radio[1], v: 1}, {n: '초음파', px: 40, c: '#8b97a2', v: 0}],
    four: [{n: '자외선', px: 24, c: TONE.uv[1], v: 1}, {n: '마이크로파', px: 150, c: TONE.mw[1], v: 1}, {n: 'X선', px: 10, c: TONE.xray[1], v: 1}, {n: '적외선', px: 58, c: TONE.ir[1], v: 1}],
    two: [{n: '보랏빛', px: 64, c: '#7a3fc4', v: 1, lab: '400 nm'}, {n: '빨간빛', px: 112, c: '#d8362a', v: 1, lab: '700 nm'}],
  };
  const spec = {
    k: '스펙트럼', nick: '스펙트럼', s: {x: .48}, b: {x: 0}, act: 'x', cols: '1fr 1.3fr 1.4fr .8fr',
    n: {
      x: {i: 1, at: [0, 0], n: '파장', min: X0, max: X1, step: .02, x0: X0, c: WV, fmt: v => String(len(10 ** v)[0]), un: s => len(LM(s))[1], tag: () => ''},
      f: {at: [1, 0], n: '1초에 흔들리는 횟수', u: 'Hz', c: FQ, f: s => log10(M.freq(LM(s))), fmt: sci, lo: () => 4.6, hi: () => 22, tag: mult, e: s => `3 × 10⁸ m/s ÷ ${tint(WV, long(LM(s)))}`},
      E: {at: [2, 0], n: '광자 하나의 에너지', u: 'J', c: C.orange, t: ET, f: s => log10(M.photonEnergy(LM(s))), fmt: sci, lo: () => -29, hi: () => -11, under: (g, x, y, w, h) => pen.line(g, [[7, h - 8], [w - 8, h - 8]], C.line, 1.6), tag: mult, e: s => `h × ${tint(FQ, sci(log10(M.freq(LM(s)))) + ' Hz')}`},
      k: {at: [3, 0], n: '전자기파의 종류', c: C.ink, col: s => shade(LM(s)), f: idx, fmt: (v, s) => reg(s).name, tag: () => '', plain: 1, e: s => (reg(s).id === 'vis' ? `${HUE[M.colorName(LM(s) * 1e9)]}이에요` : '눈에 보이지 않아요')},
    },
    l: [['x', 'f', '짧을수록 잦아요'], ['f', 'E', '잦을수록 세요'], ['E', 'k']],
    claim: m => `파장이 ${long(LM(m.s))}이면<br>${{gamma: '감마선이에요', xray: 'X선이에요', uv: '자외선이에요', vis: `눈에 보이는 ${HUE[M.colorName(LM(m.s) * 1e9)]}이에요`, ir: '적외선이에요', mw: '마이크로파예요', radio: '라디오파예요'}[reg(m.s).id]}`,
    enter(m, st) { if (st && st.slow && m.tw) m.to(st.s, st.slow); },
    steps: [
      {
        k: '예상', h: '눈에 보이는 빛은<br>전자기파의 얼마나 될까요?', p: '이 띠는 전자기파를 파장 차례로 늘어놓은 거예요. 오른쪽으로 한 칸 갈 때마다 파장이 10배로 길어져요.', s: {x: .48}, show: [], fix: 1, ui: {band: 1, blank: 1}, ask: ['절반쯤', '10분의 1쯤', '아주 좁은 한 줄'],
        a: {h: '0.4~0.7 μm인<br>아주 좁은 한 줄뿐이에요', p: ['나머지는 모두 눈에 보이지 않아요. 라디오파도 X선도 빛과 같은 전자기파예요.', '그보다도 훨씬 좁아요. 라디오파도 X선도 빛과 같은 전자기파인데 눈에 보이지 않을 뿐이에요.', '맞아요. 라디오파도 X선도 빛과 같은 전자기파인데 눈에 보이지 않을 뿐이에요.'], show: [], ui: {band: 1, vis: 1}},
      },
      {k: '크기', h: '라디오파는 사람만 한데<br>빛은 세균보다 짧아요', p: '3 m인 라디오파에서 0.6 μm인 주황빛까지 줄여 왔어요. 아래 물체는 파장과 같은 비율로 그렸어요.', s: {x: log10(6e-7)}, slow: 5200, show: ['k'], lit: ['x', 'k'], ui: {band: 1, k: 1}},
      {k: '속력', h: '파장이 달라도<br>진공에서는 나란히 가요', p: '모두 1초에 3억 m를 가요. 초음파는 전자기파가 아니라 물질이 떨리는 파동이에요. 공기에서도 1초에 340 m밖에 못 가요.', s: {x: log10(6e-7)}, show: [], lit: [], fix: 1, ui: {race: 'all', run: 1}},
      {k: '진동수', h: '속력이 같으니 짧을수록<br>더 자주 흔들려요', p: '1 m에서 1 mm로 파장이 1000분의 1이 되면, 같은 시간에 지나가는 마루는 1000배가 돼요.', s: {x: -3}, b: {x: 0}, slow: 2600, show: ['f', 'k'], lit: ['x', 'f'], ui: {band: 1, k: 1}},
      {k: '에너지', h: '자주 흔들리는 빛은<br>광자 한 알이 세요', p: '감마선, X선, 자외선은 한 알의 에너지가 커서 몸속 분자를 망가뜨릴 수 있어요. 파장이 긴 라디오파는 건물 뒤까지 휘어 들어가요.', s: {x: -10}, b: {x: 0}, slow: 3600, lit: ['f', 'E'], ui: {band: 1, k: 1}},
      {k: '바꿔 보기', free: 1, h: m => spec.claim(m), p: '띠 위의 손잡이를 끌어 보세요. 1 pm부터 1 km까지 훑어볼 수 있어요. <b>c = fλ</b>, <b>E = hf</b>', s: {x: -1}, ui: {band: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '파장이 0.6 μm인 빛은<br>1초에 몇 번 흔들릴까요?', p: '진공에서 빛의 속력은 3 × 10⁸ m/s예요.', s: {x: log10(6e-7)}, show: [], fix: 1, ui: {band: 1}, ask: ['180번', '5 × 10<sup>8</sup>번', '5 × 10<sup>14</sup>번'], ok: 2,
            yes: '맞았어요. 1초에 500조 번이에요', yp: '3 × 10⁸ ÷ (0.6 × 10⁻⁶) = 5 × 10¹⁴ Hz예요. 3 m인 라디오파보다 500만 배 잦아요.', why: ['속력에 파장을 곱한 값이에요. 속력을 파장으로 나눠 보세요.', '0.6 μm를 0.6 m로 놓았어요. 1 μm는 10⁻⁶ m예요.', ''],
          },
          {
            h: '진동수가 큰 것부터<br>바르게 늘어놓은 것은?', p: '네 전자기파의 파장을 떠올려 보세요.', s: {x: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {race: 'four', hide: 1}, ask: ['X선, 자외선, 적외선, 마이크로파', '마이크로파, 적외선, 자외선, X선', '자외선, X선, 마이크로파, 적외선'], ok: 0, after: {hide: 0, run: 1},
            yes: '맞았어요. 짧을수록 진동수가 커요', yp: '파장은 정확히 거꾸로예요. 전체로는 감마선, X선, 자외선, 가시광선, 적외선, 마이크로파, 라디오파 차례예요. 파장은 줄여 그렸어요.', why: ['', '파장이 긴 것부터 늘어놓았어요. 파장이 길면 진동수는 작아요.', '자외선은 X선보다 파장이 길고, 적외선은 마이크로파보다 짧아요.'],
          },
          {
            h: '보랏빛과 빨간빛 가운데<br>광자 하나가 더 센 것은?', p: '보랏빛의 파장은 400 nm, 빨간빛은 700 nm예요.', s: {x: log10(5e-7)}, show: [], lit: [], keep: 1, fix: 1, ui: {race: 'two', hide: 1, lab: 1}, ask: ['보랏빛', '빨간빛', '둘이 같다'], ok: 0, after: {hide: 0, run: 1},
            yes: '맞았어요. 보랏빛이 더 세요', yp: '진동수가 보랏빛은 7.5 × 10¹⁴ Hz, 빨간빛은 4.3 × 10¹⁴ Hz예요. 광자의 에너지는 진동수에 비례해요.', why: ['', '파장이 긴 쪽은 덜 자주 흔들려요. 에너지는 진동수에 비례해요.', '속력은 같지만 진동수가 달라요.'],
          },
          {
            h: '진공에서 셋을 동시에 쏘면<br>어떻게 될까요?', p: 'X선, 라디오파, 초음파가 같은 줄에서 출발해요.', s: {x: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {race: 'three', hide: 1}, ask: ['X선이 맨 먼저 닿는다', 'X선과 라디오파가 함께 닿는다', '셋이 함께 닿는다'], ok: 1, after: {hide: 0, run: 1},
            yes: '맞았어요. 전자기파끼리는 나란해요', yp: '진동수가 아무리 커도 초음파는 전자기파가 아니에요. 떨릴 물질이 없는 진공에서는 나아가지 못해요.', why: ['진동수가 크다고 더 빠르지는 않아요. 대신 파장이 짧아요.', '', '하나는 전자기파가 아니에요. 물질이 떨려야 전달되는 것이 있어요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const q = bandGeo(m); return [{id: 'x', x: mix(q.x0, q.x1, (m.s.x - X0) / (X1 - X0)), y: q.y + q.h / 2, r: 40}]; },
    pull(m, id, x) { const q = bandGeo(m); m.set({x: clamp(round((X0 + (x - q.x0) / (q.x1 - q.x0) * (X1 - X0)) * 50) / 50, X0, X1)}, 'x'); },
    tick(m, e) { m.mem.T = (m.mem.T || 0) + e; },
    draw(g, w, h, m) {
      const {s, ui, small} = m;
      if (ui.race) return lanes(g, w, h, m, RACE[ui.race].map(k => ({...k, px: k.px * (small ? .62 : 1)})), {run: ui.run, hide: ui.hide, lab: ui.lab, at: ui.race === 'three' ? 1 : ui.race === 'all' ? 2 : 1});
      const c = TONE[reg(s).id][0];
      pen.fade(g, 0, 0, w, h, '#f3f7fb', ui.blank || ui.vis ? '#fbfcfe' : reg(s).id === 'vis' ? '#fdfbf3' : c + '88');
      if (!ui.blank && !ui.vis) thing(g, w, h, m);
      else if (ui.blank) { const q = bandGeo(m); pen.text(g, '← 짧은 파장', q.x0 + 4, q.y + q.h + (small ? 24 : 50), m.fs, {al: 'left', c: C.soft}); pen.text(g, '긴 파장 →', q.x1 - 4, q.y + q.h + (small ? 24 : 50), m.fs, {al: 'right', c: C.soft}); }
      const B = band(g, m, w);
      if (ui.k) { const x = B.X(s.x); pen.line(g, [[x, B.q.y - (small ? 2 : 6)], [x, B.q.y + B.q.h + (small ? 2 : 6)]], C.ink, small ? 2 : 3); pen.knob(g, x, B.q.y + B.q.h / 2, WV, 'x', m.hot || m.hold, small ? 10 : 13); } else if (ui.band && !ui.blank && !ui.vis) { const x = B.X(s.x); pen.line(g, [[x, B.q.y - 5], [x, B.q.y + B.q.h + 5]], C.ink, small ? 2.4 : 4); }
    },
  };

  Flow.add('III1-08', {parts: [field, spec]});
})();
