/* G1-12 기체 분자 운동론: ① 벽을 때리는 분자에서 압력까지 ② 온도와 분자의 평균 운동 에너지. 분자의 수는 줄이고 크기는 키우고 빠르기는 늦춰 그린다. 계산은 G1-12-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G1_12;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot} = Math, TAU = PI * 2;
  const FAST = C.plum, KICK = C.green, OFTEN = '#2f7f86', PUSH = C.orange, PUSHT = C.orangeT, MANY = C.blue, PRES = C.red, GREY = '#76838f', MASS = '#7b5a2e', HEAT = C.orange, HEATT = C.orangeT, EN = C.green;
  const GC = ['#2f8f9a', '#3b6fc4', '#8a5fb8'], GN = ['헬륨', '질소', '제논'];
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(70,50,40,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const ring = (g, x, y, r, c, w, a = 0, b = 7) => { g.beginPath(); g.arc(x, y, r, a, b); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
  const oval = (g, x, y, a, b, c, t = 0) => { g.beginPath(); g.ellipse(x, y, max(.1, a), max(.1, b), t, 0, 7); g.fillStyle = c; g.fill(); };
  const force = (g, x, y, X, Y, c, w = 6) => {
    const L = hypot(X - x, Y - y); if (L < 4) return;
    const u = [(X - x) / L, (Y - y) / L], n = [-u[1], u[0]], a = min(w * 2.4, L * .6), q = w / 2, b = w * 1.45, at = (d, e) => [x + u[0] * d + n[0] * e, y + u[1] * d + n[1] * e], P = [at(0, -q), at(L - a, -q), at(L - a, -b), at(L, 0), at(L - a, b), at(L - a, q), at(0, q)];
    pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3.4); pen.area(g, P, c);
  };
  const lerp = (p, q, k) => `rgb(${[0, 1, 2].map(i => round(mix(p[i], q[i], clamp(k, 0, 1)))).join()})`;
  /* 온도의 색: 차가우면 파랑, 300 K 는 푸른 자주, 뜨거우면 주황 */
  const heat = T => (T < 300 ? lerp([110, 110, 200], [48, 96, 190], (300 - T) / 220) : T < 550 ? lerp([110, 110, 200], [186, 84, 150], (T - 300) / 250) : lerp([186, 84, 150], [226, 86, 28], (T - 550) / 450));
  const back = (g, w, h, yb) => {
    pen.fade(g, 0, 0, w, yb || h, '#fcebe0', '#fff9f5'); if (!yb) return;
    pen.fade(g, 0, yb, w, h - yb, '#dcc0a6', '#cfae90'); g.fillStyle = '#bd9674'; g.fillRect(0, yb, w, 3);
  };
  const glass = (g, x, y, w, h, k = 1) => { pen.box(g, x - 5 * k, y - 5 * k, w + 10 * k, h + 10 * k, 8 * k, '#a9bfce'); pen.box(g, x, y, w, h, 4 * k, '#f4fafd'); pen.line(g, [[x + 8 * k, y + h * .72], [x + 8 * k, y + 10 * k]], 'rgba(255,255,255,.95)', 4 * k); };
  /* 질소 분자는 둥근 공 둘 */
  const n2 = (g, x, y, r, a = 0, c = GC[1]) => { const q = r * .52; pen.ball(g, x - cos(a) * q, y - sin(a) * q, r * .72, c); pen.ball(g, x + cos(a) * q, y + sin(a) * q, r * .72, c); };
  const hit = (g, x, y, r, k) => { if (k <= 0) return; for (let i = 0; i < 7; i++) { const a = PI / 2 + PI * (i + .5) / 7; pen.line(g, [[x + cos(a) * r * .5, y + sin(a) * r * .5], [x + cos(a) * r * (1 + .5 * (1 - k)), y + sin(a) * r * (1 + .5 * (1 - k))]], `rgba(236,150,40,${k})`, max(1.6, r * .14)); } };
  const crowd = n => Array.from({length: n}, (_, i) => ({x: M.rnd(i + 1, 1), y: M.rnd(i + 1, 2), a: M.rnd(i + 1, 3) * TAU, f: 0}));
  const fly = (L, n, e, v, W, H) => { for (let i = 0; i < n && i < L.length; i++) { const p = L[i]; p.x += cos(p.a) * v * e / W; p.y += sin(p.a) * v * e / H; p.f = max(0, p.f - e * 3.4); if (p.x < 0 || p.x > 1) { if (p.x > 1) p.f = 1; p.a = PI - p.a; p.x = clamp(p.x, 0, 1); } if (p.y < 0 || p.y > 1) { p.a = -p.a; p.y = clamp(p.y, 0, 1); } } };
  const spot = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 26), y0 = A.y0 + (small ? 0 : 8), y1 = h - (small ? 8 : 24); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0, px: small ? 13 : 16, k: small ? .55 : 1}; };
  /* 10²³ 처럼 위첨자가 있는 글: 숫자를 작게 올려 쓴다 */
  const UPS = '⁰¹²³⁴⁵⁶⁷⁸⁹⁻', cut = t => t.split(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/).filter(Boolean).map(a => (UPS.includes(a[0]) ? {t: [...a].map(c => '0123456789−'[UPS.indexOf(c)]).join(''), up: 1} : {t: a})), SM = .68;
  const wideUp = (g, t, px, w = 600) => cut(t).reduce((z, a) => z + pen.wide(g, a.t, a.up ? px * SM : px, w), 0);
  const sup = (g, t, x, y, px, o = {}) => { const W = wideUp(g, t, px, o.w || 400); let X = o.al === 'left' ? x : o.al === 'right' ? x - W : x - W / 2; for (const a of cut(t)) { const q = a.up ? px * SM : px; pen.text(g, a.t, X, a.up ? y - px * .36 : y, q, {...o, al: 'left'}); X += pen.wide(g, a.t, q, o.w || 400); } };
  const chipUp = (g, t, x, y, px, o = {}) => { const W = wideUp(g, t, px) + px * 1.1, h = px * 1.75, X = clamp(x - W / 2, 6, (o.W || 1e4) - W - 6); g.save(); g.shadowColor = 'rgba(30,50,70,.18)'; g.shadowBlur = 6; g.shadowOffsetY = 1.5; pen.box(g, X, y - h / 2, W, h, h * .26, '#fff'); g.restore(); sup(g, t, X + px * .55, y + .5, px, {al: 'left', w: 600, halo: 0, c: o.c}); };

  /* ══ 1. 압력 ══ */
  const NT = s => s.N * 1e22, P5 = s => M.pressure(NT(s), s.v) / 1e5, HAIL = {n: 1000, m: .001, v: 20};
  const press = {
    k: '압력', nick: '벽을 때리는 분자',
    s: {v: 500, N: 2.4}, b: {v: 500, N: 2.4}, act: 'v', cols: '1fr 1.15fr 1.15fr 1.05fr',
    n: {
      v: {i: 1, at: [0, .5], n: '분자의 속력', u: 'm/s', min: 250, max: 1000, step: 50, x0: 0, c: FAST},
      p: {at: [1, 0], n: '한 번에 주는 운동량', u: '×10⁻²³ kg·m/s', c: KICK, f: s => M.kick(s.v) * 1e23, fmt: x => num(x, 2), lo: () => 0, e: s => `2 × 4.65×10⁻²⁶ kg × ${tint(FAST, num(s.v))}`},
      f: {at: [1, 1], n: '1초에 때리는 횟수', u: '번', c: OFTEN, f: s => M.times(s.v), lo: () => 0, e: s => `${tint(FAST, num(s.v) + ' m/s')} ÷ 0.2 m`},
      F: {at: [2, 0], n: '분자 하나가 미는 힘', u: '×10⁻¹⁹ N', c: PUSH, t: PUSHT, f: s => M.force(s.v) * 1e19, fmt: x => num(x, 2), lo: () => 0, e: s => `${tint(KICK, num(M.kick(s.v) * 1e23, 2) + '×10⁻²³')} × ${tint(OFTEN, num(M.times(s.v)))}`},
      N: {i: 1, at: [2, 1], n: '분자의 수', u: '×10²² 개', min: .6, max: 4.8, step: .6, x0: 0, d: 1, c: MANY},
      P: {at: [3, .5], n: '압력', u: '×10⁵ Pa', c: PRES, f: P5, fmt: x => num(x, 2), lo: () => 0, e: s => `벽을 미는 힘 ${tint(PUSHT, num(M.wall(NT(s), s.v)) + ' N')} ÷ 0.01 m²`},
    },
    l: [['v', 'p', '더 세게, 더 자주'], ['v', 'f'], ['p', 'F', '곱해요'], ['f', 'F'], ['F', 'P', '⅓ × 분자의 수'], ['N', 'P']],
    enter(m) { m.mem.c = m.mem.c || crowd(64); },
    tick(m, e) { const {small, s, ui, mem} = m; if (still) return; const n = ui.palm ? 40 : round(s.N / .6 * 8); fly(mem.c, n, min(e, .05), s.v * (small ? .16 : .32), small ? 150 : 330, small ? 130 : 270); },
    steps: [
      {
        k: '예상', h: '공기 분자는 제멋대로 때리는데<br>손바닥은 왜 고르게 눌릴까요?', p: '분자 10개가 판을 때리는 힘은 이렇게 들쭉날쭉해요. 그런데 진짜 공기가 미는 힘은 흔들림이 느껴지지 않아요. 왜 그럴까요?',
        show: [], fix: 1, ui: {palm: 1}, ask: ['줄 맞춰 때려서', '아주 많이 때려서', '분자가 말랑해서'],
        a: {h: '아주 많이 때리면<br>힘이 저절로 고르게 돼요', show: [], ui: {palm: 2}, p: ['분자는 줄을 서지 않아요. 저마다 제멋대로인데도 수가 많아지면 출렁임이 묻혀요.', '맞아요. 분자가 100배 많아지면 출렁임은 10분의 1이 돼요. 손바닥은 1초에 약 3 × 10²⁵번이나 맞아서 힘이 매끈해요.', '말랑하지 않아도 돼요. 때리는 횟수가 아주 많으면 하나하나의 충격이 묻혀요.']},
        go: '한 번의 충격부터',
      },
      {
        k: '한 번', h: '튕겨 나온 분자는<br>벽을 2배로 밀어요', p: '붙어 버린 진흙은 가진 운동량만 벽에 줘요. 튕긴 분자는 멈추고 나서 반대로 다시 날아가니, 벽은 2배를 받아요. 질소 분자 하나가 한 번에 4.65 × 10⁻²³ kg·m/s를 줘요.',
        show: ['p'], lit: ['v', 'p'], ui: {once: 1},
      },
      {
        k: '여러 번', h: '2배 빠르면 2배 세게, 2배 자주<br>그래서 힘은 4배예요', p: '분자는 10 cm 상자를 왕복할 때마다 한 번씩 벽을 때려요. 막대 하나하나가 한 번의 충격이에요. 그 넓이를 고르게 펴면 벽이 받는 평균 힘이에요.',
        s: {v: 1000}, show: ['p', 'f', 'F'], lit: ['v', 'p', 'f', 'F'], ui: {often: 1},
      },
      {
        k: '세 방향', h: '제멋대로 날아서<br>한 방향의 몫은 ⅓이에요', p: '분자는 앞뒤, 좌우, 위아래로 고르게 날아요. 세 방향으로 나눈 속력의 제곱을 분자마다 더해 가면 셋이 같아져요. 한쪽 벽을 미는 데는 그중 한 방향만 쓰여요.',
        show: ['p', 'f', 'F'], lit: ['F', 'N'], fix: 1, ui: {three: 1},
      },
      {
        k: '합치기', h: '하나는 아주 약하지만<br>모이면 약 1기압이에요', p: '1.16 × 10⁻¹⁹ N에 분자 2.4 × 10²²개를 곱하고 3으로 나누면 930 N이에요. 손바닥만 한 벽에 95 kg인 사람이 올라선 힘이에요. 넓이 0.01 m²로 나누면 압력이 돼요.',
        lit: ['F', 'N', 'P'], fix: 1, ui: {sum: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `압력은 ${num(P5(s), 2)} × 10⁵ Pa<br>약 ${num(P5(s) / 1.01325, 1)}기압이에요`, p: '분자의 수와 속력을 바꿔 보세요. 어느 쪽이 압력을 더 크게 바꾸나요? <b>P = Nmv²/3V</b>',
        ui: {play: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '분자가 4분의 1로 줄었어요<br>처음 압력으로 되돌려 보세요', p: '속력만 바꿀 수 있어요. 압력계의 바늘을 초록 표시에 맞추고 확인해 보세요.',
            s: {v: 500, N: .6}, b: {v: 500, N: .6}, show: [], fix: ['N'], ui: {play: 1, goal: .93}, btn: '확인하기', ok: m => abs(P5(m.s) - .93) < .02,
            yes: '맞았어요. 1000 m/s예요', yp: '분자가 ¼이니 하나하나가 4배 세게 밀어야 해요. 힘은 속력의 제곱에 비례해서 속력은 2배면 돼요.',
            no: ({s}) => (P5(s) < .93 ? '아직 약해요. 분자 하나가 몇 배 세게 밀어야 할까요?' : '너무 세요. 속력을 줄여 보세요.'),
          },
          {
            h: '구슬이 쏟아지는 저울은<br>몇 N을 가리킬까요?', p: '1 g짜리 쇠구슬이 1초에 1000개씩 20 m/s로 떨어져요. 구슬은 저울에 부딪친 뒤 같은 빠르기로 튕겨 나가요.',
            show: [], fix: 1, keep: 1, ui: {hail: 1}, after: {hail: 2}, ask: ['약 20 N', '약 40 N', '약 80 N'], ok: 1,
            yes: '맞았어요. 40 N이에요', yp: '구슬 하나가 2 × 0.001 kg × 20 m/s = 0.04 kg·m/s를 줘요. 1초에 1000개니까 40 N, 약 4 kg의 물체를 올려놓은 것과 같아요.',
            why: ['구슬이 저울에 붙어 버릴 때의 값이에요. 튕겨 나갈 때는 얼마를 줄까요?', '', '튕겨 나가면 붙을 때의 몇 배를 주는지 다시 떠올려 보세요.'],
          },
          {
            h: '분자끼리 부딪쳐 되돌아가면<br>벽을 미는 힘은 약해질까요?', p: '벽으로 가던 분자가 마주 오던 똑같은 분자와 정면으로 부딪쳤어요.',
            show: [], fix: 1, keep: 1, ui: {swap: 1}, after: {swap: 2}, ask: ['약해진다', '그대로다', '세진다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: '똑같은 두 분자가 부딪치면 속도를 서로 바꿔 가져요. 되돌아간 분자 대신 상대가 같은 속도로 벽을 때리니, 벽이 보기에는 달라진 것이 없어요.',
            why: ['되돌아간 분자의 운동량은 사라지지 않아요. 누가 이어받았을까요?', '', '부딪쳐도 두 분자의 운동량을 더한 값은 늘지 않아요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui} = m; (ui.palm ? palm : ui.once ? once : ui.often ? often : ui.three ? three : ui.sum ? sum : ui.hail ? hail : ui.swap ? swap : play)(g, w, h, m); },
  };
  const swarm = (g, m, x, y, W, H, n, r, c, o = {}) => { const L = m.mem.c || crowd(64); for (let i = 0; i < n && i < L.length; i++) { const p = L[i], X = x + r + p.x * (W - 2 * r), Y = y + r + p.y * (H - 2 * r); if (o.flash !== 0) hit(g, x + W, Y, r * 2.2, p.f); n2(g, X, Y, r, p.a + i, c); } };
  /* 판을 때리는 분자들과 힘의 기록 */
  const palm = (g, w, h, m) => {
    const {small, ui, t} = m, {x0, y0, W, H, px, k} = spot(m); back(g, w, h); const bw = W * (small ? .36 : .37), by = y0 + (small ? 4 : 14), bh = H - (small ? 8 : 34), x = x0 + 6 * k;
    glass(g, x, by, bw, bh, k); swarm(g, m, x, by, bw, bh, ui.palm === 1 ? 10 : small ? 24 : 40, small ? 5 : 9, GC[1]); pen.box(g, x + bw, by - 4 * k, 12 * k, bh + 8 * k, 3 * k, '#c98d72'); pen.box(g, x + bw + 12 * k, by + bh * .46, 14 * k, bh * .08, 2, '#9aa7b2');
    const cx = x + bw + 30 * k, cw = x0 + W - cx; card(g, cx, y0, cw, H); pen.text(g, '판이 받는 힘', cx + cw / 2, y0 + (small ? 13 : 26), px, {halo: 0, w: 600, c: PUSHT});
    const rows = ui.palm === 2 ? [['분자 10개', 10], ['분자 1000개', 1000], ['분자 10만 개', 1e5]] : [['분자 10개', 10], ['진짜 공기', 0]], top = y0 + (small ? 24 : 46), rh = (H - (small ? 28 : 58)) / rows.length;
    rows.forEach(([n, N], i) => {
      const Y0 = top + rh * i + (small ? 16 : 24), b = top + rh * (i + 1) - (small ? 4 : 10), l = cx + (small ? 8 : 18), r = cx + cw - (small ? 8 : 18), Y = v => b - (b - Y0) * v / 3.1; pen.text(g, n, l, Y0 - (small ? 7 : 9), px, {al: 'left', halo: 0, c: C.soft, w: 600}); pen.line(g, [[l, b], [r, b]], '#8b97a2', 1.6);
      if (!N) { pen.text(g, '?', (l + r) / 2, (Y0 + b) / 2, small ? 30 : 54, {halo: 0, w: 600, c: '#c3ccd4'}); return; }
      const cells = small ? 46 : 76, R = M.record(N, 240, 2), o = still ? 0 : floor(t * 9), d = (r - l) / cells; for (let j = 0; j < cells; j++) { const v = min(3, R[(j + o) % 240]); if (v > .01) { g.fillStyle = PUSH; g.fillRect(l + j * d, Y(v), max(1, d - (small ? .4 : .8)), b - Y(v)); } }
      pen.line(g, [[l, Y(1)], [r, Y(1)]], PRES, small ? 1.4 : 2, [5, 4]);
    });
  };
  /* 진흙은 붙고 분자는 튕긴다 */
  const once = (g, w, h, m) => {
    const {small, s, t} = m, {x0, x1, y0, W, H, px, k} = spot(m); back(g, w, h); const T = 4.2, q = still ? 3 : t % T, wx = x0 + W * (small ? .56 : .58), u = clamp(q / 1.4, 0, 1), after = q > 1.4, z = clamp((q - 1.4) / 1.6, 0, 1), one = (small ? 62 : 128) * s.v / 1000 * 1.1, lh = H / 2;
    [['붙는 진흙', 0], ['튕기는 분자', 1]].forEach(([n, e], i) => {
      const y = y0 + lh * i, cy = y + lh * (small ? .56 : .56), r = small ? 11 : 24; pen.box(g, x0, y + 3, W, lh - (small ? 6 : 12), 10, 'rgba(255,255,255,.62)'); pen.box(g, wx, y + 3, small ? 8 : 16, lh - (small ? 6 : 12), 2, '#a9bfce'); pen.text(g, n, x0 + (small ? 8 : 18), y + (small ? 15 : 28), px, {al: 'left', w: 600, c: i ? GC[1] : MASS});
      const sx = x0 + W * .1, x = after ? (e ? mix(wx - r, sx, z) : wx - r * .55) : mix(sx, wx - r, u); if (after) hit(g, wx, cy, r * 1.5, 1 - z * 1.6);
      if (!e) { if (after) oval(g, x, cy, r * .62, r * 1.25, '#a9733f'); else pen.ball(g, x, cy, r, '#a9733f'); } else n2(g, x, cy, r, .9);
      const ay = cy + (small ? 21 : 44), vals = num(M.kick(s.v) * 1e23 / 2, 2); if (!after) { force(g, x - one / 2, ay, x + one / 2, ay, KICK, small ? 5 : 8); if (!small) pen.text(g, `운동량 ${vals}`, x, ay + 20, 15, {c: KICK, w: 600}); }
      else if (e) { force(g, x + one / 2, ay, x - one / 2, ay, KICK, small ? 5 : 8); if (!small) pen.text(g, `반대쪽으로 ${vals}`, x, ay + 20, 15, {c: KICK, w: 600}); } else pen.text(g, '0', x - r * (small ? 1.4 : 1.2), ay, px + 2, {c: KICK, w: 600});
      const rx = wx + (small ? 14 : 34); if (after || still) { force(g, rx, cy, rx + one * (1 + e) * clamp((q - 1.4) * 4, 0, 1), cy, PUSH, small ? 7 : 13); pen.text(g, `벽이 받은 ${num(M.kick(s.v) * 1e23 / 2 * (1 + e), 2)}`, rx, cy - (small ? 17 : 32), px + (small ? 0 : 1), {al: 'left', w: 600, c: PUSHT}); }
    });
    sup(g, '×10⁻²³ kg·m/s', x1 - (small ? 6 : 14), y0 + H - (small ? 14 : 26), small ? 13 : 15, {al: 'right', c: C.soft});
  };
  /* 왕복하며 벽을 때리는 분자와 충격의 기록. 화면 4초가 1 ms */
  const often = (g, w, h, m) => {
    const {small, s, t} = m, {x0, x1, y0, W, H, px, k} = spot(m); back(g, w, h); const SL = 2 / 1000, ms = still ? 1.5 : (t / 4) % 2.3, list = s.v === 500 ? [500] : [500, s.v], lh = H / list.length, bw = small ? W * .3 : W * .3, cx = x0 + bw + (small ? 20 : 44), cw = x1 - cx;
    list.forEach((v, i) => {
      const y = y0 + lh * i, bh = min(lh - (small ? 26 : 62), small ? 58 : 118), by = y + (lh - bh) / 2 - (small ? 3 : 8), r = small ? 7 : 13, T = 200 / v, p = (ms / T) % 1, X = x0 + 6 * k, xx = p < .5 ? mix(X + bw - r, X + r, p * 2) : mix(X + r, X + bw - r, p * 2 - 1), last = ms < 2 ? 1 - min(1, p * 3) : 0;
      glass(g, X, by, bw, bh, k); hit(g, X + bw, by + bh / 2, r * 1.7, last); n2(g, xx, by + bh / 2, r, .5); pen.arrow(g, xx + (p < .5 ? -1 : 1) * r * 1.6, by + bh / 2, xx + (p < .5 ? -1 : 1) * (r * 1.6 + v * (small ? .018 : .04)), by + bh / 2, FAST, small ? 3 : 5);
      pen.text(g, `${v} m/s`, X + bw / 2, by - (small ? 11 : 20), px, {w: 600, c: FAST}); if (!small && i === list.length - 1) { pen.span(g, X, by + bh + 20, X + bw, by + bh + 20, C.soft, 1.8, 5); pen.chip(g, '10 cm', X + bw / 2, by + bh + 20, 15, {W: w}); }
      card(g, cx, y + (small ? 2 : 4), cw, lh - (small ? 4 : 10)); const l = cx + (small ? 9 : 22), rr = cx + cw - (small ? 9 : 22), b = y + lh - (small ? 20 : 38), top = y + (small ? 18 : 40), Y = f => b - (b - top) * f / (list.length > 1 ? 8.4 * max(1, (s.v / 1000)) : 4.6), GX = q => l + (rr - l) * q / 2, d = .1, F = (v / 500) * 4, avg = (v / 500) ** 2;
      g.fillStyle = 'rgba(194,58,43,.18)'; g.fillRect(l, Y(avg), rr - l, b - Y(avg)); for (let q = 0; q < 2 - 1e-9; q += T) { const on = q <= ms; g.fillStyle = on ? PUSH : 'rgba(224,112,28,.2)'; g.fillRect(GX(q), Y(F), GX(q + d) - GX(q), b - Y(F)); }
      pen.line(g, [[l, Y(avg)], [rr, Y(avg)]], PRES, small ? 1.8 : 2.8, [6, 4]); pen.line(g, [[l, b], [rr, b]], '#8b97a2', 1.6); sup(g, small ? `평균 ${num(M.force(v) * 1e19, 2)}` : `평균 힘 ${num(M.force(v) * 1e19, 2)} × 10⁻¹⁹ N`, rr, y + (small ? 12 : 23), px, {al: 'right', halo: 0, w: 600, c: PRES}); pen.text(g, small ? '충격' : '한 번의 충격', l, y + (small ? 12 : 23), px, {al: 'left', halo: 0, w: 600, c: PUSHT});
      pen.text(g, '0', l, b + (small ? 9 : 17), small ? 13 : 15, {al: 'left', halo: 0, c: C.soft}); pen.text(g, '2 ms', rr, b + (small ? 9 : 17), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft});
    });
  };
  /* 정육면체 속 분자의 속도를 세 방향으로 나눈다 */
  const AX = [PRES, OFTEN, MASS], three = (g, w, h, m) => {
    const {small, t} = m, {x0, x1, y0, W, H, px} = spot(m); back(g, w, h); const cw = W * (small ? .47 : .46), S = min(H * .68, (W - cw) * (small ? .66 : .62)), ox = S * .34, oy = S * .28, X = x0 + (W - cw - S - ox) / 2, Y = y0 + (H + oy - S) / 2 + (small ? 0 : 4), P = (a, b, c) => [X + a * S + c * ox, Y + S - b * S - c * oy], ed = (a, b, c, q) => pen.line(g, [P(...a), P(...b)], c, q);
    pen.area(g, [P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), P(0, 1, 0)], 'rgba(244,250,253,.75)'); for (const q of [[[0, 0, 1], [1, 0, 1]], [[0, 0, 1], [0, 1, 1]], [[0, 0, 0], [0, 0, 1]]]) ed(...q, 'rgba(140,165,182,.6)', small ? 1.4 : 2);
    pen.area(g, [P(1, 0, 0), P(1, 0, 1), P(1, 1, 1), P(1, 1, 0)], 'rgba(194,58,43,.16)');
    for (let i = 0; i < (small ? 12 : 20); i++) { const d = M.dir(i + 1), q = [0, 1, 2].map(j => { let v = (M.rnd(i + 1, 60 + j) + d[j] * (still ? 0 : t) * .22) % 2; if (v < 0) v += 2; return v > 1 ? 2 - v : v; }), z = P(.06 + q[0] * .88, .06 + q[2] * .88, q[1]); n2(g, ...z, (small ? 3.6 : 7) * (1 - q[1] * .25), i, '#7c9bd0'); }
    const o = [.3, .3, .35], d = [.42, .34, .42], a = P(...o), b = P(o[0] + d[0], o[1] + d[2], o[2] + d[1]); [[P(o[0] + d[0], o[1], o[2]), 0], [P(o[0], o[1], o[2] + d[1]), 1], [P(o[0], o[1] + d[2], o[2]), 2]].forEach(([e, j]) => force(g, ...a, ...e, AX[j], small ? 4 : 7)); force(g, ...a, ...b, FAST, small ? 5 : 9); n2(g, ...a, small ? 8 : 15, .5);
    for (const q of [[[0, 0, 0], [1, 0, 0]], [[1, 0, 0], [1, 1, 0]], [[1, 1, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, 0]], [[1, 0, 0], [1, 0, 1]], [[1, 0, 1], [1, 1, 1]], [[1, 1, 1], [1, 1, 0]], [[1, 1, 1], [0, 1, 1]], [[0, 1, 1], [0, 1, 0]]]) ed(...q, '#8fa9bb', small ? 1.8 : 3);
    /* 오른쪽: 분자를 더해 갈수록 고르게 */
    const cx = x1 - cw, l = cx + (small ? 48 : 96), rr = x1 - (small ? 10 : 24), T = 9, q = still ? 6 : t % T, N = q < .9 ? 1 : max(1, round(10 ** (min(1, (q - .9) / 4.2) * 3.3))), sp = M.split(N), top = y0 + (small ? 44 : 92), rh = (H - (small ? 56 : 116)) / 3; card(g, cx, y0, cw, H);
    pen.text(g, `분자 ${num(N).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}개의 평균`, cx + cw / 2, y0 + (small ? 14 : 30), px + (small ? 0 : 2), {halo: 0, w: 600, c: MANY}); const XX = v => l + (rr - l) * min(1, v / .8);
    ['좌우', '앞뒤', '위아래'].forEach((n, j) => { const cy = top + rh * (j + .5), bh = rh * .5; pen.text(g, n, l - (small ? 5 : 12), cy, px, {al: 'right', halo: 0, w: 600, c: AX[j]}); pen.box(g, l, cy - bh / 2, max(2, XX(sp[j]) - l), bh, 3, AX[j]); }); pen.line(g, [[l, top], [l, top + rh * 3]], '#8b97a2', 1.6); pen.line(g, [[XX(1 / 3), top - (small ? 2 : 6)], [XX(1 / 3), top + rh * 3]], C.ink, small ? 1.6 : 2.4, [5, 4]); pen.text(g, '⅓', XX(1 / 3), top - (small ? 11 : 20), small ? 15 : 21, {halo: 0, w: 600});
  };
  /* 10 cm 벽을 미는 힘 = 95 kg 인 사람이 올라선 힘 */
  const sum = (g, w, h, m) => {
    const {small, t} = m, {x0, x1, y0, W, H, px} = spot(m), yb = h - (small ? 22 : 54); back(g, w, h, yb); const S = min((yb - y0) * (small ? .56 : .52), W * .26), X = x0 + W * (small ? .04 : .07), Y = yb - S - (small ? 4 : 8), ox = S * .28, oy = S * .22, P = (a, b, c) => [X + a * S + c * ox, Y + S - b * S - c * oy];
    pen.area(g, [P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), P(0, 1, 0)], 'rgba(244,250,253,.85)'); for (let i = 0; i < 420; i++) { const d = M.dir(i % 60 + 1), q = [0, 1, 2].map(j => { let v = (M.rnd(i + 1, 70 + j) + d[j] * (still ? 0 : t) * .5) % 2; if (v < 0) v += 2; return v > 1 ? 2 - v : v; }); pen.dot(g, ...P(q[0], q[1], q[2]), small ? 1 : 1.7, i % 3 ? '#6f93d0' : '#3b6fc4'); }
    pen.area(g, [P(1, 0, 0), P(1, 0, 1), P(1, 1, 1), P(1, 1, 0)], 'rgba(194,58,43,.3)'); for (const [a, b] of [[[0, 0, 0], [1, 0, 0]], [[1, 0, 0], [1, 1, 0]], [[1, 1, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, 0]], [[1, 0, 0], [1, 0, 1]], [[1, 0, 1], [1, 1, 1]], [[1, 1, 1], [1, 1, 0]], [[1, 1, 1], [0, 1, 1]], [[0, 1, 1], [0, 1, 0]]]) pen.line(g, [P(...a), P(...b)], '#8fa9bb', small ? 1.8 : 3);
    const a = P(1, .5, .5), L = small ? 58 : 124; force(g, a[0] + 2, a[1], a[0] + L, a[1], PRES, small ? 9 : 18); pen.text(g, '930 N', a[0] + (small ? ox / 2 + 26 : L * .62), a[1] - (small ? 17 : 34), small ? 16 : 26, {w: 600, c: PRES}); chipUp(g, small ? '2.4 × 10²²개' : '분자 2.4 × 10²²개', X + S * .5 + ox / 2, Y - oy - (small ? 12 : 24), m.fs, {c: MANY, W: w});
    pen.text(g, '10 cm', X + S / 2, yb + (small ? 11 : 24), px, {c: '#6b4a30', halo: 0}); pen.text(g, '=', x0 + W * (small ? .63 : .62), a[1], small ? 22 : 40, {w: 600});
    /* 사람과 같은 크기의 판 */
    const px2 = x0 + W * (small ? .83 : .82), pw = S * .98, hh = yb - y0 - (small ? 30 : 48), z = hh / 100, by = yb - (small ? 5 : 9), J = '#3d5a80', sk = '#f0c6a4'; pen.box(g, px2 - pw / 2, by, pw, small ? 5 : 9, 2, PRES);
    for (const q of [-1, 1]) { pen.line(g, [[px2 + q * 5 * z, by - 44 * z], [px2 + q * 6 * z, by - 3 * z]], J, 9 * z); oval(g, px2 + q * 7.5 * z, by - 2 * z, 6 * z, 2.6 * z, '#46372e'); pen.line(g, [[px2 + q * 12 * z, by - 72 * z], [px2 + q * 16 * z, by - 56 * z], [px2 + q * 15 * z, by - 42 * z]], '#e08a4a', 6.5 * z); pen.dot(g, px2 + q * 15 * z, by - 40 * z, 3.6 * z, sk); }
    pen.box(g, px2 - 13 * z, by - 77 * z, 26 * z, 36 * z, 8 * z, '#e08a4a'); pen.box(g, px2 - 3.5 * z, by - 82 * z, 7 * z, 8 * z, 2 * z, sk); pen.ball(g, px2, by - 90 * z, 9.4 * z, sk); g.save(); g.beginPath(); g.rect(px2 - 11 * z, by - 101 * z, 22 * z, 9 * z); g.clip(); pen.dot(g, px2, by - 90.4 * z, 9.9 * z, '#4b3426'); g.restore(); for (const q of [-1, 1]) pen.dot(g, px2 + q * 3.2 * z, by - 89 * z, 1.1 * z, '#33261e');
    pen.text(g, '사람은 작게 그렸어요', px2, yb + (small ? 11 : 24), small ? 13 : 15, {c: '#6b4a30', halo: 0}); pen.chip(g, '95 kg', px2, by - 60 * z, m.fs, {c: C.ink, W: w});
  };
  const dial = (g, x, y, r, v, top, o = {}) => {
    const A = p => PI * .8 + clamp(p, 0, top * 1.03) / top * PI * 1.4; g.save(); g.shadowColor = 'rgba(60,45,35,.28)'; g.shadowBlur = 10; g.shadowOffsetY = 3; pen.dot(g, x, y, r, '#8c97a2'); g.restore(); pen.dot(g, x, y, r * .92, '#fff'); ring(g, x, y, r * .78, '#e4e9ee', r * .1, A(0), A(top)); ring(g, x, y, r * .78, 'rgba(194,58,43,.5)', r * .1, A(0), A(v));
    for (let p = 0; p <= top; p += top / 4) { const a = A(p); pen.line(g, [[x + cos(a) * r * .84, y + sin(a) * r * .84], [x + cos(a) * r * .68, y + sin(a) * r * .68]], '#55636f', max(1.2, r * .025)); pen.text(g, trim(p, 1), x + cos(a) * r * .5, y + sin(a) * r * .5, max(13, r * .17), {halo: 0, c: C.soft}); }
    if (o.goal) { const a = A(o.goal); pen.line(g, [[x + cos(a) * r * .9, y + sin(a) * r * .9], [x + cos(a) * r * 1.16, y + sin(a) * r * 1.16]], EN, max(5, r * .09)); }
    const a = A(v) + (still ? 0 : sin(o.t * 23) * .006); pen.line(g, [[x - cos(a) * r * .16, y - sin(a) * r * .16], [x + cos(a) * r * .72, y + sin(a) * r * .72]], PRES, max(2.4, r * .055)); pen.dot(g, x, y, r * .09, '#3f4c58'); if (r > 60) sup(g, '×10⁵ Pa', x, y + r * .62, max(13, r * .15), {halo: 0, c: C.soft});
  };
  const play = (g, w, h, m) => {
    const {small, s, ui, t} = m, {x0, y0, x1, W, H, px, k} = spot(m), yb = h - (small ? 16 : 40); back(g, w, h, yb); const r = small ? 50 : 98, gx = x1 - r - (small ? 4 : 14), gy = y0 + r + (small ? 14 : 34), bw = gx - r - x0 - (small ? 26 : 60), bh = yb - y0 - (small ? 26 : 56), X = x0 + 8 * k, Y = yb - bh - 6 * k;
    glass(g, X, Y, bw, bh, k); swarm(g, m, X, Y, bw, bh, round(s.N / .6 * 8), small ? 5 : 9, GC[1]); pen.line(g, [[X + bw + 4 * k, gy + r * .5], [gx - r * .8, gy + r * .5]], '#8c97a2', small ? 7 : 14); dial(g, gx, gy, r, P5(s), ui.goal ? 4 : 8, {t, goal: ui.goal});
    chipUp(g, `${trim(s.N, 1)} × 10²²개`, X + bw * (small ? .5 : .3), Y - (small ? 9 : 18), m.fs, {c: MANY, W: w}); if (!small) pen.chip(g, `${num(s.v)} m/s`, X + bw * .72, Y - 18, m.fs, {c: FAST, W: w}); chipUp(g, `${num(P5(s), 2)} × 10⁵ Pa`, gx, gy + r + (small ? 16 : 32), m.fs + (small ? 0 : 2), {c: PRES, W: w});
  };
  /* 저울에 쏟아지는 쇠구슬 */
  const hail = (g, w, h, m) => {
    const {small, ui, t} = m, {x0, W, H, px, y0} = spot(m), yb = h - (small ? 16 : 40); back(g, w, h, yb); const cx = x0 + W * .5, pw = min(W * .56, small ? 190 : 380), sh = small ? 48 : 92, py = yb - sh, top = y0 - 30, r = small ? 2.6 : 4.6, n = small ? 34 : 60;
    for (let i = 0; i < n; i++) { const q = ((still ? .4 : t) * .9 + M.rnd(i + 1, 8)) % 1, x = cx + (M.rnd(i + 1, 9) - .5) * pw * .86, d = M.rnd(i + 1, 10) - .5, dn = q < .5, u = dn ? q * 2 : q * 2 - 1, y = dn ? mix(top, py - r - 4, u) : mix(py - r - 4, top, u), X = dn ? x : x + d * u * pw * .5; g.globalAlpha = small ? 1 : clamp((y - y0 + 6) / 36, 0, 1); pen.line(g, [[X, y], [dn ? X : X - d * pw * .03, y + (dn ? -1 : 1) * (small ? 9 : 17)]], 'rgba(110,122,134,.35)', r * 1.1); pen.ball(g, X, y, r, '#8a96a3'); if (!dn && u < .14) hit(g, X, py - 2, r * 2, 1 - u / .14); } g.globalAlpha = 1;
    pen.box(g, cx - pw / 2, py - (small ? 5 : 9), pw, small ? 7 : 12, 3, '#8c97a2'); pen.box(g, cx - pw * .06, py, pw * .12, small ? 8 : 14, 1, '#76838f'); pen.area(g, [[cx - pw * .36, py + (small ? 7 : 12)], [cx + pw * .36, py + (small ? 7 : 12)], [cx + pw * .42, yb + 2], [cx - pw * .42, yb + 2]], '#d8674a'); pen.box(g, cx - pw * .2, py + sh * .26, pw * .4, sh * .5, 5, '#fff'); pen.text(g, ui.hail === 2 ? '40 N' : '? N', cx, py + sh * .51, small ? 17 : 32, {halo: 0, w: 600, c: PRES});
    pen.chip(g, small ? '1초에 1000개' : '1 g 구슬이 1초에 1000개', x0 + W * (small ? .2 : .16), y0 + (small ? 12 : 26), m.fs, {c: C.soft, W: w}); pen.chip(g, '20 m/s', x0 + W * (small ? .87 : .86), y0 + (small ? 12 : 26), m.fs, {c: FAST, W: w});
  };
  /* 똑같은 두 분자의 정면충돌과 그냥 지나가기 */
  const swap = (g, w, h, m) => {
    const {small, ui, t} = m, {x0, W, H, px, y0, x1} = spot(m); back(g, w, h); const rows = ui.swap === 2 ? [['부딪칠 때', 1], ['그냥 지나갈 때', 0]] : [['부딪칠 때', 1]], lh = H / 2, T = 4.6, r = small ? 11 : 24, wx = x1 - (small ? 14 : 30), A0 = x0 + W * .1, B0 = wx - W * .1, mid = (A0 + B0) / 2, q = still ? (ui.swap === 2 ? 2.6 : 1.2) : t % T, sp = (B0 - A0) / 2 / 1.7, cols = ['#d0702c', GC[1]];
    rows.forEach(([n, c], i) => {
      const y = y0 + (rows.length > 1 ? lh * i : lh * .5), cy = y + lh * .58, d = q * sp, half = (B0 - A0) / 2 - r; pen.box(g, x0, y + 3, W, lh - (small ? 6 : 12), 10, 'rgba(255,255,255,.62)'); pen.box(g, wx, y + 3, small ? 8 : 16, lh - (small ? 6 : 12), 2, '#a9bfce'); pen.text(g, n, x0 + (small ? 8 : 18), y + (small ? 15 : 28), px, {al: 'left', w: 600});
      const path = (s, dir) => s + dir * d; let a, b, da = 1, db = -1; if (c && ui.swap === 1) { a = min(path(A0, 1), mid - r * 1.0); b = max(path(B0, -1), mid + r * 1.0); } else if (c) { a = d < half ? A0 + d : mid - r - (d - half); b = d < half ? B0 - d : mid + r + (d - half); if (d >= half) { da = -1; db = 1; } } else { a = A0 + d; b = B0 - d; }
      /* 벽에 닿은 뒤에는 되튄다 */
      const lim = wx - r, back1 = z => (z > lim ? 2 * lim - z : z), lead = c ? b : a, over = lead > lim && ui.swap === 2; if (over) { hit(g, wx, cy, r * 1.5, 1 - (lead - lim) / (small ? 30 : 60)); if (c) { b = back1(b); db = -1; } else { a = back1(a); da = -1; } }
      const wait = ui.swap === 1 && d >= half; for (const [x, z, v, e] of [[a, 0, da, .6], [b, 1, db, 2.2]]) { if (x < x0 + r * 1.3) continue; const L = min(small ? 26 : 54, v > 0 ? wx - x - r * 1.35 - 3 : x - r * 1.35 - x0); n2(g, x, cy, r, e, cols[z]); if (!wait && L > (small ? 8 : 16)) force(g, x + v * r * 1.35, cy, x + v * (r * 1.35 + L), cy, cols[z], small ? 4 : 7); }
      if (wait) pen.text(g, '?', wx - (small ? 26 : 60), cy, small ? 28 : 50, {w: 600, c: PRES}); if (over) pen.text(g, '탁!', wx - (small ? 26 : 56), cy - (small ? 22 : 44), small ? 14 : 20, {w: 600, c: PUSHT});
    });
  };

  /* ══ 2. 온도 ══ */
  const E21 = s => M.energy(s.T) * 1e21;
  const warm = {
    k: '온도', nick: '온도와 운동 에너지', say: 'l',
    s: {T: 300, g: 1}, b: {T: 300, g: 1}, act: 'T', cols: '1.1fr 1.15fr 1.2fr',
    n: {
      T: {i: 1, at: [0, 0], n: '절대 온도', u: 'K', min: 75, max: 1200, step: 25, x0: 0, c: HEAT, t: HEATT},
      g: {i: 1, at: [0, 1], n: '기체', opts: GN, c: GREY},
      E: {at: [1, 0], n: '평균 운동 에너지', u: '×10⁻²¹ J', c: EN, f: E21, fmt: x => num(x, 2), lo: () => 0, e: s => `1.5 × 1.38×10⁻²³ × ${tint(HEATT, num(s.T) + ' K')}`},
      m: {at: [1, 1], n: '분자의 질량', plain: 1, u: '×10⁻²⁶ kg', c: MASS, f: s => M.mass(s.g) * 1e26, fmt: x => num(x, x < 1 ? 2 : 1), lo: () => 0},
      v: {at: [2, .5], n: '분자의 속력', u: 'm/s', c: FAST, f: s => M.rms(s.T, s.g), lo: () => 0, e: s => `√(2 × ${tint(EN, num(E21(s), 2) + '×10⁻²¹')} ÷ ${tint(MASS, num(M.mass(s.g) * 1e26, s.g ? 1 : 2) + '×10⁻²⁶')})`},
    },
    l: [['T', 'E', '온도에만 달렸어요'], ['g', 'm', ''], ['E', 'v', '많을수록 빨라요'], ['m', 'v', '무거울수록 느려요']],
    enter(m) { m.mem = {c: crowd(40)}; },
    tick(m, e) {
      const {mem, ui, s, small} = m; e = min(e, .05);
      if (ui.mix) {
        if (!mem.P) { mem.P = M.gas(26, 12, 1); mem.T = 0; mem.h = [[0, 1, 0]]; mem.a = {he: 1, xe: 0}; }
        const go = d => { M.run(mem.P, d); mem.T += d; const q = M.share(mem.P), tau = clamp(mem.T * .5, .4, 26), k = 1 - Math.exp(-d / tau); mem.a = {he: mix(mem.a.he, q.he, k), xe: mix(mem.a.xe, q.xe, k)}; if (mem.T < 44 && mem.T - mem.h[mem.h.length - 1][0] > .3) mem.h.push([mem.T, mem.a.he, mem.a.xe]); };
        if (ui.mix === 1) return; if (still) { while (mem.T < 44) go(.05); return; } go(e * 3);
        return;
      }
      if (!still) fly(mem.c, 40, e, M.rms(s.T, s.g) * (small ? .16 : .3), small ? 150 : 300, small ? 120 : 260);
    },
    steps: [
      {
        k: '예상', h: '빠른 헬륨과 무거운 제논을 섞고<br>오래 두면 어떻게 될까요?', p: '가만히 있는 제논 사이에 빠른 헬륨을 넣었어요. 제논은 헬륨보다 33배 무거워요. 서로 부딪치다 보면 분자 하나의 평균 운동 에너지는 누가 더 클까요?',
        show: [], fix: 1, ui: {mix: 1}, ask: ['제논이 더 크다', '헬륨이 더 크다', '둘이 같아진다'],
        a: {h: '부딪치며 나눠 가져<br>평균 에너지가 같아져요', show: [], ui: {mix: 2}, p: ['무거우니 많이 가질 것 같지요. 그런데 제논은 느려서, 그래프의 두 값이 같은 곳에서 만나요.', '처음에는 그래요. 하지만 부딪칠 때마다 제논에게 나눠 주어서 두 값이 같은 곳에서 만나요.', '맞아요. 부딪칠 때마다 주고받다가 평균이 같아져요. 그 값을 정하는 것이 바로 온도예요.']},
        go: '온도의 정체는?',
      },
      {
        k: '나란히', h: '두 식을 나란히 놓으면<br>온도의 정체가 나와요', p: '실험으로 찾은 식과 분자로 계산한 식은 같은 압력을 말해요. 그래서 온도는 분자의 평균 운동 에너지를 재는 값이에요. k는 볼츠만 상수, 1.38 × 10⁻²³ J/K예요.',
        show: ['E'], lit: ['T', 'E'], fix: 1, ui: {pair: 1},
      },
      {
        k: '온도', h: '절대 온도가 2배면<br>평균 운동 에너지도 2배예요', p: '날 수 있는 방향이 셋이라 에너지도 세 칸이에요. 한 칸은 ½kT예요. 온도를 바꿔 칸의 크기를 보세요. 0 K(−273 °C)에 가까워지면 칸도 0에 가까워져요.',
        s: {T: 600}, show: ['E'], lit: ['T', 'E'], ui: {hot: 1},
      },
      {
        k: '달리기', h: '에너지가 같으니<br>무거울수록 느려요', p: '300 K의 분자들이 1 ms(1000분의 1초) 동안 곧장 날아간 거리예요. 제논은 헬륨보다 33배 무거워서 √33 ≈ 5.7배 느려야 운동 에너지가 같아요.',
        act: 'g', fix: ['T'], ui: {race: 1},
      },
      {
        k: '바꿔 보기', free: 1, act: 'T', h: ({s}) => `${num(s.T)} K ${GN[s.g]} 분자는<br>1초에 약 ${num(round(M.rms(s.T, s.g) / 10) * 10)} m를 날아요`, p: '온도와 기체를 바꿔 보세요. 소리의 속력은 약 350 m/s예요. 공기 분자가 부딪치며 전하는 것이라 분자의 속력과 비슷해요. <b>v = √(3kT/m)</b>',
        ui: {ruler: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '27 °C 질소의 평균 에너지를<br>절반으로 만들어 보세요', p: '절대 온도는 섭씨온도에 273을 더한 값이에요. 막대를 맞추고 확인해 보세요.',
            s: {T: 300}, b: {T: 300}, show: [], fix: ['g'], ui: {hot: 1, half: 1}, btn: '확인하기', ok: m => m.s.T === 150,
            yes: '맞았어요. 150 K, −123 °C예요', yp: '27 °C는 300 K예요. 평균 운동 에너지는 절대 온도에 비례하니 절반인 150 K로 식혀야 해요. 13.5 °C로는 조금밖에 줄지 않아요.',
            no: ({s}) => (s.T > 150 ? '아직 절반보다 많아요. 27 °C가 몇 K인지부터 생각해 보세요.' : '너무 식혔어요. 절반보다 적어졌어요.'),
          },
          {
            h: '300 K에서 산소 분자의<br>속력은 얼마일까요?', p: '같은 온도의 질소 분자는 517 m/s예요. 질소와 산소의 질량은 28 대 32예요. √(28/32) ≈ 0.94예요.',
            show: [], fix: 1, keep: 1, ui: {oxy: 1}, after: {oxy: 2}, ask: ['약 450 m/s', '약 480 m/s', '약 550 m/s'], ok: 1,
            yes: '맞았어요. 약 480 m/s예요', yp: '운동 에너지가 같으면 속력은 질량의 제곱근에 반비례해요. 517 × √(28/32) ≈ 484 m/s예요.',
            why: ['517 × 28/32의 값이에요. 운동 에너지에는 속력의 제곱이 들어 있어요.', '', '산소가 더 무거워요. 에너지가 같으려면 더 빨라야 할까요, 느려야 할까요?'],
          },
          {
            h: '분자는 1초에 500 m나 나는데<br>냄새는 왜 천천히 퍼질까요?', p: '방 저쪽에서 향수를 뿌리면 한참 뒤에야 냄새가 나요.',
            show: [], fix: 1, keep: 1, ui: {smell: 1}, after: {smell: 2}, then: m => { m.t = 0; }, ask: ['무거워 가라앉아서', '금방 사라져서', '자꾸 부딪쳐서'], ok: 2,
            yes: '맞았어요. 자꾸 부딪쳐요', yp: '공기 분자는 약 0.00007 mm를 날 때마다 다른 분자와 부딪쳐 방향이 바뀌어요. 1초에 약 70억 번이에요. 빠르게 날아도 제자리를 맴도느라 조금씩만 퍼져요.',
            why: ['가라앉는다면 위쪽에서는 냄새가 나지 않겠지요. 분자가 가는 길을 떠올려 보세요.', '냄새는 결국 방 끝까지 와요. 오는 동안 무슨 일이 있을까요?', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui} = m; (ui.mix ? blend : ui.pair ? pair : ui.hot ? blocks : ui.race || ui.oxy ? run : ui.smell ? smell : ruler)(g, w, h, m); },
  };
  /* 헬륨과 제논을 섞은 상자 */
  const blend = (g, w, h, m) => {
    const {small, ui, mem} = m, {x0, x1, y0, W, H, px, k} = spot(m); back(g, w, h); const cw = small ? 128 : 250, z = min((W - cw - (small ? 16 : 40)) / M.W, (H - (small ? 34 : 66)) / M.H), X = x0 + 6 * k, Y = y0 + (H - z * M.H) / 2 - (small ? 10 : 14), P = mem.P || M.gas(26, 12, 1);
    glass(g, X, Y, z * M.W, z, k); for (const p of P) { const x = X + p.x * z, y = Y + p.y * z; if (p.f > .5) pen.dot(g, x, y, p.r * z * 1.35, `rgba(236,160,60,${(p.f - .5) * .8})`); if (ui.mix === 1 && !p.g) pen.arrow(g, x, y, x + p.u * (small ? 13 : 26), y + p.w * (small ? 13 : 26), GC[0], small ? 2 : 3); pen.ball(g, x, y, p.r * z, GC[p.g]); }
    const ly = Y + z + (small ? 17 : 32); pen.ball(g, X + (small ? 10 : 20), ly, small ? 4 : 8, GC[0]); pen.text(g, '헬륨', X + (small ? 18 : 34), ly, px, {al: 'left', w: 600, c: GC[0]}); pen.ball(g, X + (small ? 66 : 120), ly, small ? 8 : 15, GC[2]); pen.text(g, '제논', X + (small ? 78 : 142), ly, px, {al: 'left', w: 600, c: GC[2]});
    /* 평균 운동 에너지의 기록 */
    const cx = x1 - cw, l = cx + (small ? 10 : 24), r = x1 - (small ? 34 : 62), t = y0 + (small ? 34 : 64), b = y0 + H - (small ? 22 : 44), Q = v => b - (b - t) * v / 1.08; card(g, cx, y0, cw, H); pen.text(g, small ? '하나의 평균' : '분자 하나의 평균', cx + cw / 2, y0 + (small ? 11 : 22), px, {halo: 0, w: 600, c: EN}); pen.text(g, '운동 에너지', cx + cw / 2, y0 + (small ? 25 : 42), px, {halo: 0, w: 600, c: EN});
    pen.line(g, [[l, t], [l, b], [r, b]], '#8b97a2', 1.8); pen.text(g, '시간', r, b + (small ? 11 : 20), px, {al: 'right', halo: 0, c: C.soft}); const hs = mem.h || [[0, 1, 0]], TX = q => l + (r - l) * q / 44, a = mem.a || {he: 1, xe: 0};
    [[1, a.he, 0], [2, a.xe, 2]].forEach(([i, v, c]) => { if (hs.length > 1) pen.line(g, hs.map(q => [TX(q[0]), Q(q[i])]), GC[c], small ? 2.6 : 4.2); const e = [TX(hs[hs.length - 1][0]), Q(v)]; pen.dot(g, ...e, small ? 5 : 8, '#fff'); pen.dot(g, ...e, small ? 3.8 : 6.4, GC[c]); });
    let u = Q(a.he), d = Q(a.xe); const gap = small ? 15 : 22, mid = (u + d) / 2; if (abs(d - u) < gap) { const s = a.he >= a.xe ? 1 : -1; u = mid - s * gap / 2; d = mid + s * gap / 2; } pen.text(g, '헬륨', r + (small ? 5 : 12), u, px, {al: 'left', halo: 0, w: 600, c: GC[0]}); pen.text(g, '제논', r + (small ? 5 : 12), d, px, {al: 'left', halo: 0, w: 600, c: GC[2]});
  };
  const thermo = (g, x, y, H, T, k) => { const r = 11 * k, f = clamp(T / 1250, .02, 1), c = heat(T); pen.box(g, x - r * .62, y - H, r * 1.24, H, r * .6, '#fff'); g.strokeStyle = '#9aa7b2'; g.lineWidth = 1.6; g.strokeRect(x - r * .62, y - H, r * 1.24, H); pen.box(g, x - r * .34, y - H * .04 - (H * .94) * f, r * .68, H * .94 * f + r, r * .3, c); pen.ball(g, x, y + r * .4, r, c); };
  /* 실험의 식과 분자의 식 */
  const pair = (g, w, h, m) => {
    const {small, t} = m, {x0, x1, y0, W, H, px, k} = spot(m); back(g, w, h); const gap = small ? 26 : 56, pw = (W - gap) / 2, ph = H * (small ? .52 : .54), v = .62;
    [['실험으로 찾은 식', HEATT], ['분자로 계산한 식', FAST]].forEach(([n, c], i) => {
      const x = x0 + (pw + gap) * i; card(g, x, y0, pw, ph); pen.text(g, small ? ['실험', '분자'][i] : n, x + pw / 2, y0 + (small ? 13 : 25), px, {halo: 0, w: 600, c}); const by = y0 + (small ? 25 : 48), bh = ph - (small ? 54 : 108), bw = pw * (small ? .46 : .44), bx = x + pw * (i ? .5 : .42) - bw / 2; glass(g, bx, by, bw, bh, k * .8);
      if (!i) { pen.box(g, bx, by, bw, bh, 3, 'rgba(236,190,170,.45)'); thermo(g, bx + bw * .24, by + bh * .86, bh * .7, 300, k); const r = min(bh * .42, pw * .14); pen.line(g, [[bx + bw, by + bh * .5], [bx + bw + r, by + bh * .5]], '#8c97a2', small ? 5 : 9); const gx = bx + bw + r * 1.3; pen.dot(g, gx, by + bh * .5, r, '#8c97a2'); pen.dot(g, gx, by + bh * .5, r * .86, '#fff'); ring(g, gx, by + bh * .5, r * .62, 'rgba(194,58,43,.5)', r * .14, PI * .8, PI * 1.5); pen.line(g, [[gx, by + bh * .5], [gx + cos(PI * 1.5) * r * .62, by + bh * .5 + sin(PI * 1.5) * r * .62]], PRES, max(2, r * .09)); }
      else for (let j = 0; j < (small ? 9 : 13); j++) { const d = M.dir(j + 3), q = [0, 1].map(z => { let u = (M.rnd(j + 1, 30 + z) + d[z] * (still ? 0 : t) * .4) % 2; if (u < 0) u += 2; return u > 1 ? 2 - u : u; }); n2(g, bx + bw * (.08 + .84 * q[0]), by + bh * (.12 + .76 * q[1]), small ? 4 : 8, j); }
      pen.text(g, i ? 'PV = ⅓ N mv²' : 'PV = N kT', x + pw / 2, y0 + ph - (small ? 14 : 30), small ? 15 : 25, {halo: 0, w: 600, c: C.ink});
    });
    pen.text(g, '=', x0 + pw + gap / 2, y0 + ph / 2, small ? 24 : 44, {w: 600});
    /* 아래: 분자 하나 몫으로 */
    const y = y0 + ph + (small ? 8 : 18), hh = y0 + H - y; card(g, x0, y, W, hh); const cx = x0 + W / 2; pen.text(g, small ? '하나의 몫: kT = ⅓ mv²' : '분자 하나의 몫만 남기면 kT = ⅓ mv²', cx, y + hh * .25, small ? 14 : 19, {halo: 0, c: C.soft});
    pen.text(g, '평균 운동 에너지 ½mv² = 3/2 kT', cx, y + hh * .66, small ? 16 : 28, {halo: 0, w: 600, c: EN});
  };
  /* ½kT 세 칸 */
  const blocks = (g, w, h, m) => {
    const {small, s, ui, mem} = m, {x0, x1, y0, W, H, px, k} = spot(m), yb = h - (small ? 14 : 36); back(g, w, h, yb); const bw = W * (small ? .42 : .44), bh = yb - y0 - (small ? 26 : 56), X = x0 + 6 * k, Y = yb - bh - 6 * k, col = heat(s.T); glass(g, X, Y, bw, bh, k);
    g.save(); g.beginPath(); g.rect(X, Y, bw, bh); g.clip(); const L = mem.c || crowd(40), r = small ? 5 : 9; for (let i = 0; i < (small ? 14 : 24); i++) { const p = L[i], x = X + r + p.x * (bw - 2 * r), y = Y + r + p.y * (bh - 2 * r); pen.line(g, [[x, y], [x - cos(p.a) * M.rms(s.T, s.g) * (small ? .02 : .045), y - sin(p.a) * M.rms(s.T, s.g) * (small ? .02 : .045)]], col.replace('rgb', 'rgba').replace(')', ',.35)'), r * .9); if (s.g === 1) n2(g, x, y, r, p.a + i, col); else pen.ball(g, x, y, s.g ? r * 1.3 : r * .7, col); } g.restore();
    thermo(g, X + bw + (small ? 14 : 34), yb - (small ? 10 : 22), bh * .84, s.T, k * 1.15); pen.chip(g, `${num(s.T)} K (${num(s.T - 273)} °C)`.replace('-', '−'), X + bw * .5, Y - (small ? 10 : 20), m.fs, {c: HEATT, W: w});
    const cx = X + bw + (small ? 30 : 76), cw = x1 - cx, b = yb - (small ? 22 : 40), t = y0 + (small ? 26 : 50), top = max(13.8, E21(s) * 1.12), Q = e => b - (b - t) * e / top, u = E21(s) / 3; card(g, cx, y0, cw, yb - y0); sup(g, small ? '평균 운동 에너지' : '평균 운동 에너지 (×10⁻²¹ J)', cx + cw / 2, y0 + (small ? 12 : 24), px, {halo: 0, w: 600, c: EN});
    const wide = small ? 44 : 70, xa = cx + cw * .24, xb = cx + cw * (small ? .62 : .6), W3 = ['좌우', '앞뒤', '위아래'];
    const col3 = (x, e, a, on) => { for (let i = 0; i < 3; i++) { const y1 = Q(e * i), y2 = Q(e * (i + 1)); pen.box(g, x - wide / 2, y2 + 1, wide, max(1, y1 - y2 - 2), 2, a ? AX[i] : 'rgba(150,162,172,.4)'); if (on && y1 - y2 > (small ? 13 : 19)) pen.text(g, W3[i], x, (y1 + y2) / 2, small ? 13 : 15, {halo: 0, c: '#fff', w: 600}); if (on && y1 - y2 > 15) pen.text(g, '½kT', x + wide / 2 + (small ? 4 : 10), (y1 + y2) / 2, small ? 13 : 16, {al: 'left', halo: 0, c: C.soft}); } };
    if (ui.half) { const y = Q(M.energy(150) * 1e21); pen.line(g, [[cx + 10, y], [xb - wide / 2 - 4, y]], C.ink, small ? 2 : 3, [6, 4]); pen.text(g, '절반', (xa + xb) / 2 + (small ? 1 : 4), y - (small ? 10 : 15), px, {halo: 0, w: 600}); }
    col3(xa, M.energy(300) * 1e21 / 3, 0, 0); col3(xb, u, 1, 1); pen.line(g, [[cx + 8, b], [x1 - 8, b]], '#8b97a2', 1.8); pen.text(g, '300 K', xa, b + (small ? 11 : 20), px, {halo: 0, c: C.soft}); pen.text(g, `${num(s.T)} K`, xb, b + (small ? 11 : 20), px, {halo: 0, w: 600, c: HEATT}); pen.text(g, num(E21(s), 1), xb, Q(E21(s)) - (small ? 10 : 16), small ? 15 : 21, {halo: 0, w: 600, c: EN});
  };
  /* 1 ms 동안의 달리기 */
  const run = (g, w, h, m) => {
    const {small, s, ui, t} = m, {x0, x1, y0, W, H, px} = spot(m); back(g, w, h); const oxy = ui.oxy, rows = oxy ? [['질소', 28, M.rmsM(300, 28.0134), GC[1], 11], ['산소', 32, M.rmsM(300, 31.998), '#c2553f', 11.5]] : [0, 1, 2].map(i => [GN[i], round(M.GAS[i].M), M.rms(s.T, i), GC[i], [8, 11, 17][i]]), lh = (H - (small ? 22 : 40)) / rows.length, top = oxy ? .6 : 1.45, l = x0 + (small ? 66 : 132), r = x1 - (small ? 16 : 30), X = d => l + (r - l) * d / top, T = 4.4, q = still ? 1 : clamp((t % T) / 2.6, 0, 1);
    rows.forEach(([n, mm, v, c, rad], i) => {
      const y = y0 + lh * i, cy = y + lh * .56, on = oxy || s.g === i, d = v * .001 * q, hide = oxy === 1 && i === 1, R = rad * (small ? .72 : 1.35); pen.box(g, x0, y + 2, W, lh - (small ? 4 : 10), 10, on ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.5)'); pen.text(g, n, x0 + (small ? 8 : 18), cy - (small ? 8 : 13), px + (small ? 1 : 3), {al: 'left', halo: 0, w: 600, c}); pen.text(g, `질량 ${mm}`, x0 + (small ? 8 : 18), cy + (small ? 9 : 14), small ? 13 : 15, {al: 'left', halo: 0, c: C.soft}); pen.line(g, [[l, y + 6], [l, y + lh - (small ? 6 : 14)]], '#8b97a2', 1.8);
      if (hide) { pen.line(g, [[l, cy], [r, cy]], '#c3ccd4', small ? 2 : 3, [6, 6]); pen.ball(g, l + R, cy, R, c); pen.text(g, '?', (l + r) / 2, cy, small ? 26 : 44, {w: 600, c: FAST}); return; }
      pen.line(g, [[l, cy], [X(d), cy]], c + '88', small ? 4 : 8); if (i === 1 || oxy) n2(g, X(d), cy, R, .5, c); else pen.ball(g, X(d), cy, R, c); if (q >= 1) pen.text(g, small ? `${num(v)} m/s` : `${num(v * .001, 2)} m → ${num(v)} m/s`, X(d) + (X(d) > r - (small ? 90 : 230) ? -1 : 1) * (R + (small ? 6 : 14)), cy - (X(d) > r - (small ? 90 : 230) ? (small ? 13 : 26) : 0), px + (small ? 0 : 2), {al: X(d) > r - (small ? 90 : 230) ? 'right' : 'left', w: 600, c: FAST});
    });
    const by = y0 + lh * rows.length + (small ? 9 : 14); for (let d = 0; d <= top + 1e-9; d += oxy ? .2 : .5) { pen.line(g, [[X(d), by - (small ? 7 : 10)], [X(d), by - 2]], '#8b97a2', 1.6); pen.text(g, `${trim(d, 1)} m`, X(d), by + (small ? 6 : 11), small ? 13 : 15, {c: C.soft}); }
  };
  /* 빠르기 자 */
  const ruler = (g, w, h, m) => {
    const {small, s, mem, t} = m, {x0, x1, y0, W, H, px, k} = spot(m); back(g, w, h); const v = M.rms(s.T, s.g), bh = H * (small ? .44 : .46), X = x0 + 6 * k, bw = W - 12 * k, Y = y0 + (small ? 4 : 10), col = heat(s.T), L = mem.c || crowd(40), r = (small ? 5 : 9) * [.75, 1, 1.5][s.g]; glass(g, X, Y, bw, bh, k);
    g.save(); g.beginPath(); g.rect(X, Y, bw, bh); g.clip(); for (let i = 0; i < (small ? 16 : 30); i++) { const p = L[i], x = X + r + p.x * (bw - 2 * r), y = Y + r + p.y * (bh - 2 * r), q = min(small ? 40 : 90, v * (small ? .022 : .045)); pen.line(g, [[x, y], [x - cos(p.a) * q, y - sin(p.a) * q]], col.replace('rgb', 'rgba').replace(')', ',.32)'), r * .8); if (s.g === 1) n2(g, x, y, r, p.a + i, col); else pen.ball(g, x, y, r, col); } g.restore();
    const cy = Y + bh + (small ? 14 : 24), ch = y0 + H - cy, l = x0 + (small ? 12 : 28), rr = x1 - (small ? 12 : 28), by = cy + ch * (small ? .5 : .52), V = q => l + (rr - l) * q / 2800; card(g, x0, cy, W, ch); pen.box(g, l, by - (small ? 4 : 7), rr - l, small ? 8 : 14, 4, '#e6ebf0'); pen.box(g, l, by - (small ? 4 : 7), max(3, V(v) - l), small ? 8 : 14, 4, FAST);
    for (let q = 0; q <= 2800; q += small ? 1000 : 500) { pen.line(g, [[V(q), by + (small ? 6 : 10)], [V(q), by + (small ? 11 : 18)]], '#8b97a2', 1.6); }
    [[83, '고속 열차', small ? 36 : 52], [350, '소리', small ? 20 : 30], ...(small ? [] : [[1000, '1000 m/s', 30], [2000, '2000 m/s', 30]])].forEach(([q, n, d]) => { const y = by + d; if (q < 900) { pen.line(g, [[V(q), by - (small ? 6 : 10)], [V(q), y - (small ? 8 : 11)]], C.ink, small ? 1.6 : 2.2); } pen.text(g, n, q < 900 ? max(l, V(q) - (small ? 4 : 8)) : V(q), y, px, {al: q < 900 ? 'left' : 'center', halo: 3, w: q < 900 ? 600 : 400, c: q < 900 ? C.ink : C.soft}); });
    if (small) pen.text(g, '2000 m/s', V(2000), by + 20, px, {halo: 0, c: C.soft}); pen.dot(g, V(v), by, small ? 7 : 13, '#fff'); pen.dot(g, V(v), by, small ? 5.4 : 10, FAST); pen.chip(g, `${GN[s.g]} ${num(v)} m/s`, V(v), by - (small ? 19 : 36), m.fs, {c: FAST, W: w});
  };
  /* 냄새 분자의 길 */
  const smell = (g, w, h, m) => {
    const {small, ui, t} = m, {x0, x1, y0, W, H, px, k} = spot(m), yb = h - (small ? 16 : 40); back(g, w, h, yb); const bx = x0 + W * .1, z = small ? .62 : 1.2, nx = x1 - (small ? 34 : 74), done = ui.smell === 2, sx = bx + 4 * z, sy = yb - 82 * z;
    /* 향수병 */
    pen.box(g, bx - 22 * z, yb - 48 * z, 44 * z, 48 * z, 7 * z, '#f0b9cf'); pen.box(g, bx - 17 * z, yb - 32 * z, 34 * z, 28 * z, 5 * z, '#d9799f'); pen.box(g, bx - 8 * z, yb - 60 * z, 16 * z, 13 * z, 2, '#c9a24a'); pen.box(g, bx - 11 * z, yb - 72 * z, 22 * z, 13 * z, 4 * z, '#e2bd62');
    /* 옆얼굴 */
    const f = small ? .62 : 1.25, fy = y0 + H * .5; pen.area(g, [[nx + 40 * f, fy - 62 * f], [nx + 6 * f, fy - 58 * f], [nx - 6 * f, fy - 36 * f], [nx - 7 * f, fy - 18 * f], [nx - 24 * f, fy + 6 * f], [nx - 8 * f, fy + 11 * f], [nx - 13 * f, fy + 22 * f], [nx - 9 * f, fy + 29 * f], [nx - 5 * f, fy + 46 * f], [nx + 14 * f, fy + 52 * f], [nx + 18 * f, fy + 78 * f], [nx + 60 * f, fy + 78 * f], [nx + 60 * f, fy - 62 * f]], '#f0c6a4'); pen.area(g, [[nx + 2 * f, fy - 48 * f], [nx + 6 * f, fy - 66 * f], [nx + 60 * f, fy - 72 * f], [nx + 60 * f, fy + 30 * f], [nx + 34 * f, fy + 10 * f], [nx + 24 * f, fy - 34 * f]], '#4b3426'); pen.dot(g, nx + 6 * f, fy - 20 * f, 2.6 * f, '#33261e'); pen.line(g, [[nx - 7 * f, fy + 27 * f], [nx + 4 * f, fy + 26 * f]], '#b5715b', 2 * f);
    /* 공기 분자들 */
    const N = small ? 60 : 130, left = x0, right = nx - 40 * f; for (let i = 0; i < N; i++) { const x = left + M.rnd(i + 1, 12) * (right - left), y = y0 + 6 + M.rnd(i + 1, 13) * (yb - y0 - 14); if (hypot(x - bx, y - yb + 30 * z) < 58 * z) continue; pen.dot(g, x + (still ? 0 : sin(t * 5 + i) * 2), y + (still ? 0 : cos(t * 4 + i * 2) * 2), small ? 2.6 : 4.6, 'rgba(98,132,190,.35)'); }
    if (!done) { pen.line(g, [[sx, sy], [right - 14, fy + 8 * f]], '#d9799f', small ? 1.8 : 3, [7, 7]); pen.ball(g, sx, sy, small ? 5 : 9, '#d9799f'); pen.text(g, '?', (sx + right) / 2, (sy + fy) / 2 - (small ? 18 : 34), small ? 26 : 46, {w: 600, c: '#b8547c'}); return; }
    const St = small ? 13 : 25, n = still ? 90 : min(150, floor(t * 14)), P = [[sx, sy]]; let a = -.6; for (let i = 1; i <= n; i++) { a = M.rnd(i, 91) * TAU; const l = St * (.45 + M.rnd(i, 92) * 1.2), p = P[i - 1]; let X = p[0] + cos(a) * l + St * .1, Y = p[1] + sin(a) * l; if (X < left + 8 || X > right - 10) X = 2 * p[0] - X; if (Y < y0 + 50 * k || Y > yb - 14 || (hypot(X - bx, Y - yb + 30 * z) < 50 * z)) Y = 2 * p[1] - Y; P.push([clamp(X, left + 8, right - 10), clamp(Y, y0 + 46 * k, yb - 12)]); }
    pen.line(g, P, 'rgba(217,121,159,.75)', small ? 1.4 : 2.4); for (const p of P) pen.dot(g, ...p, small ? 1.6 : 2.8, '#b8547c'); pen.ball(g, ...P[P.length - 1], small ? 5.5 : 10, '#d9799f'); pen.chip(g, small ? '꺾일 때마다 부딪침' : '꺾인 곳마다 공기 분자와 부딪쳤어요', x0 + W * .45, y0 + (small ? 12 : 22), m.fs, {c: '#a03f68', W: w});
  };
  Flow.add('G1-12', {parts: [press, warm]});
})();
