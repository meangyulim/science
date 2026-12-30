/* G1-11 궤도 옮기기: ① 고도 300 km 의 원에서 엔진을 두 번 켜서 더 높은 원으로 ② 같은 원을 앞서 도는 우주정거장 따라잡기.
   ①의 지구와 궤도는 같은 비율, ②의 둥근 그림만 땅에서 잰 높이를 8배로 그렸다. 위성은 크게, 시간은 빠르게 감았다. 계산은 G1-11-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G1_11;
  const {min, max, abs, round, floor, PI, cos, sin, sqrt, hypot, atan2} = Math, TAU = 2 * PI;
  const BURN = C.orange, BURNT = C.orangeT, VEL = C.blue, HIGH = C.green, NEED = '#2f7f86', MORE = C.plum, DEEP = '#5563b5', OUT = C.red, GREY = '#76838f', TIME = '#7b5a2e';
  const km = v => num(round(v / 100) * 100).replace(/\B(?=(\d{3})+(?!\d))/g, ','), k5 = v => k1(round(v / 5) * 5), k1 = v => num(v).replace(/\B(?=(\d{3})+(?!\d))/g, ','), sg = u => (abs(u) < .5 ? '0' : (u > 0 ? '+' : '−') + num(abs(u)));
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, max(.1, a), max(.1, b), r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w = 2, dash) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const force = (g, x, y, X, Y, c, w = 6) => {
    const L = hypot(X - x, Y - y); if (L < 4) return;
    const u = [(X - x) / L, (Y - y) / L], n = [-u[1], u[0]], a = min(w * 2.4, L * .6), q = w / 2, b = w * 1.45, at = (d, e) => [x + u[0] * d + n[0] * e, y + u[1] * d + n[1] * e], P = [at(0, -q), at(L - a, -q), at(L - a, -b), at(L, 0), at(L - a, b), at(L - a, q), at(0, q)];
    pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3.4); pen.area(g, P, c);
  };
  const way = (g, L, c, w, dash) => { if (L.length < 2) return; if (!dash) pen.line(g, L, 'rgba(255,255,255,.75)', w + 3); pen.line(g, L, c, w, dash); };

  /* ── 하늘 · 지구 · 위성 · 우주정거장 ── */
  const STAR = Array.from({length: 90}, (_, i) => [(i * .6180339 + .13) % 1, (i * .7548776 + .37) % 1, i % 7 ? 1.1 : 2]);
  const space = (g, w, h, m) => {
    const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0, '#eef2fc'); s.addColorStop(.55, '#dfe6f8'); s.addColorStop(1, '#e9e5f7'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    for (const [a, b, r] of STAR) { const x = a * w; if (x < m.A.x0 - 30) continue; pen.dot(g, x, b * h, m.small ? r * .8 : r, r > 1.5 ? '#fff' : 'rgba(126,134,190,.42)'); }
  };
  const earth = (g, x, y, R, a) => {
    const s = g.createRadialGradient(x, y, R * .97, x, y, R * 1.16); s.addColorStop(0, 'rgba(120,175,235,.55)'); s.addColorStop(1, 'rgba(120,175,235,0)'); pen.dot(g, x, y, R * 1.16, s);
    pen.ball(g, x, y, R, '#4f94d4');
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); g.translate(x, y); g.rotate(-a);
    for (const [r, t, c, d, o] of [[.62, .2, .42, .3, .4], [.7, 1.2, .3, .36, .2], [.6, 2.5, .3, .42, .1], [.82, 3.2, .3, .22, .4], [.66, 4.4, .44, .24, .9], [.86, 5.4, .24, .2, 0]]) oval(g, cos(t) * r * R, sin(t) * r * R, c * R, d * R, '#7dbb6c', o + t);
    oval(g, 0, 0, R * .24, R * .2, '#fff', .4); oval(g, R * .08, -R * .1, R * .16, R * .12, '#eef5fb', .4); g.restore();
  };
  /* 불꽃: (x, y) 에서 a 쪽으로 뿜는다 */
  const flame = (g, x, y, l, a, t) => { const k = still ? 1 : 1 + sin(t * 41) * .14; for (const [q, c] of [[1, 'rgba(240,120,40,.92)'], [.62, '#ffd45c']]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -l * .2 * q); g.quadraticCurveTo(l * .55 * q * k, -l * .27 * q, l * q * k, 0); g.quadraticCurveTo(l * .55 * q * k, l * .27 * q, 0, l * .2 * q); g.closePath(); g.fillStyle = c; g.fill(); g.restore(); } };
  /* 위성(우주선): a 는 가는 방향. f = 1 뒤로 뿜기, −1 앞으로 뿜기 */
  const craft = (g, x, y, r, a = 0, o = {}) => {
    if (o.f) flame(g, x - cos(a) * r * .9 * o.f, y - sin(a) * r * .9 * o.f, r * 3.2, a + (o.f > 0 ? PI : 0), o.t || 0);
    g.save(); g.translate(x, y); g.rotate(a);
    for (const z of [-1, 1]) { pen.box(g, -r * .46, z > 0 ? r * .72 : -r * 1.98, r * .92, r * 1.26, 1.5, '#fff'); pen.box(g, -r * .37, z > 0 ? r * .8 : -r * 1.9, r * .74, r * 1.1, 1, '#4470c2'); pen.line(g, [[-r * .37, z * r * 1.35], [r * .37, z * r * 1.35]], 'rgba(255,255,255,.6)', 1); }
    pen.area(g, [[-r * 1.02, -r * .8], [r * .5, -r * .8], [r * 1.35, -r * .3], [r * 1.35, r * .3], [r * .5, r * .8], [-r * 1.02, r * .8]], '#fff');
    pen.area(g, [[-r * .9, -r * .66], [r * .44, -r * .66], [r * 1.18, -r * .22], [r * 1.18, r * .22], [r * .44, r * .66], [-r * .9, r * .66]], o.c || '#c46a2c'); pen.box(g, r * .14, -r * .3, r * .44, r * .6, r * .16, '#ffe9cf'); g.restore();
  };
  const station = (g, x, y, r, a = 0) => {
    g.save(); g.translate(x, y); g.rotate(a);
    pen.box(g, -r * .16, -r * 2.5, r * .32, r * 5, 1, '#8793a2');
    for (const z of [-2.35, -1.45, 1.45, 2.35]) { pen.box(g, -r * 1.55, z * r - r * .34, r * 3.1, r * .68, 1, '#fff'); pen.box(g, -r * 1.46, z * r - r * .27, r * 2.92, r * .54, 1, '#d49a3e'); pen.line(g, [[-r * 1.46, z * r], [r * 1.46, z * r]], 'rgba(255,255,255,.65)', 1); }
    pen.box(g, -r * 1.72, -r * .46, r * 3.44, r * .92, r * .4, '#fff'); pen.box(g, -r * 1.6, -r * .34, r * 3.2, r * .68, r * .3, '#7f90a6'); for (const z of [-.9, 0, .9]) pen.dot(g, z * r, 0, r * .16, '#eaf2fb'); g.restore();
  };

  /* ══ 1. 올라가기 ══ */
  const V1 = M.circ(M.LOW), UP = s => M.raise(max(0, s.u)), G2 = M.raise(2.42);
  /* 화면 시간표(초): 낮은 원 → 첫 엔진 → 타원 → 둘째 엔진 → 높은 원 */
  const LAP = [1.1, .8, 4.6, 1, 3.2, 1], END = LAP.reduce((a, b) => a + b);
  const trip = (u, T, two) => {
    const q = M.raise(u); let t = T;
    if (t < LAP[0]) { const f = PI - (1 - t / LAP[0]) * 1.9; return {f, r: M.LOW, v: V1, ph: 0, q}; }
    t -= LAP[0]; if (t < LAP[1]) return {f: PI, r: M.LOW, v: mix(V1, q.v, t / LAP[1]), ph: 1, q, k: t / LAP[1]};
    t -= LAP[1]; if (t < LAP[2] || !two) { const h = q.time * min(2, t / LAP[2]), p = M.fly(M.LOW, q.a, h); return {f: PI + p.f, r: p.r, v: p.v, ph: 2, q, h}; }
    t -= LAP[2]; if (t < LAP[3]) return {f: TAU, r: q.far, v: mix(q.va, q.need, t / LAP[3]), ph: 3, q, k: t / LAP[3], h: q.time};
    t -= LAP[3]; const w = min(1, t / LAP[4]); return {f: TAU + w * min(2.2, q.need / q.far * q.time / LAP[2] * LAP[4]), r: q.far, v: q.need, ph: 4, q, k: w, h: q.time};
  };
  const oval1 = (u, X, Y, a = 0, b = TAU, n = 120) => { const q = M.raise(u), e = 1 - M.LOW / q.a, p = q.a * (1 - e * e), L = []; for (let i = 0; i <= n; i++) { const f = a + (b - a) * i / n, r = p / (1 + e * cos(f)); L.push([X(-r * cos(f)), Y(-r * sin(f))]); } return L; };
  const view = m => { const {ui, s} = m, q = UP(s), far = max(q.far, M.LOW * 1.2); if (ui.one) { const f = max(far, ui.fam ? 43000 : 0, ui.goal ? M.HIGH : 0); return {l: ui.goal ? M.HIGH : M.LOW * 1.25, r: f, b: ui.goal ? M.HIGH : max(sqrt(M.LOW * f) * 1.02, M.LOW)}; } const f = max(far, ui.fix0 || 0); return {l: f, r: f, b: f}; };
  const geo = m => {
    const {w, h, A, small, ui, mem} = m, cw = ui.chart ? (small ? 150 : 300) : ui.need ? (small ? 104 : 200) : 0, x0 = A.x0 + (small ? 4 : 14), x1 = w - (small ? 6 : 22) - (cw ? cw + (small ? 6 : 16) : 0), y0 = A.y0 + (small ? 0 : 4), H = h - y0 - (small ? 6 : 24), z = mem.z || view(m), k = min((x1 - x0) * .94 / (z.l + z.r), (H - (small ? 10 : 24)) / (2 * z.b)), cx = x0 + (x1 - x0 - (z.l + z.r) * k) / 2 + z.l * k, cy = y0 + H / 2;
    return {k, cx, cy, cw, x0, x1, y0, H, X: x => cx + x * k, Y: y => cy - y * k, sr: small ? 5 : 8.5};
  };
  const lift = {
    k: '올라가기', nick: '높은 궤도로',
    s: {u: 2.42}, b: {u: 2.42}, act: 'u', cols: '1.1fr 1.1fr 1.1fr 1fr', fork: 'r',
    n: {
      u: {i: 1, at: [0, .5], n: '첫 번째로 더한 속력', u: 'km/s', min: 0, max: 2.8, step: .02, d: 2, c: BURN, t: BURNT, tag: () => ''},
      r: {at: [1, .5], n: '먼 점까지의 거리', u: 'km', c: HIGH, f: s => UP(s).far, lo: () => 0, hi: () => 9e4, fmt: km, tag: () => '', e: s => `출발할 때 ${tint(VEL, num(UP(s).v, 2) + ' km/s')}`},
      w: {at: [2, 0], n: '도착할 때 속력', u: 'km/s', d: 2, c: VEL, f: s => UP(s).va, lo: () => 0, hi: () => 8, tag: () => '', e: s => `${tint(VEL, num(UP(s).v, 2))} × 6,700 ÷ ${tint(HIGH, km(UP(s).far))}`},
      c: {at: [2, 1], n: '원으로 도는 속력', u: 'km/s', d: 2, c: NEED, f: s => UP(s).need, lo: () => 0, hi: () => 8, tag: () => '', e: s => `√(GM ÷ ${tint(HIGH, km(UP(s).far))})`},
      d: {at: [3, .5], n: '두 번째로 더할 속력', u: 'km/s', d: 2, c: MORE, f: s => UP(s).second, lo: () => 0, hi: () => 1.8, tag: () => '', e: s => `${tint(NEED, num(UP(s).need, 2))} − ${tint(VEL, num(UP(s).va, 2))}`},
    },
    l: [['u', 'r', '반대쪽이 높아져요'], ['r', 'w', '올라가며 느려져요'], ['r', 'c'], ['w', 'd', '모자란 만큼'], ['c', 'd']],
    enter(m) { m.mem = {t: 0, z: null, u: m.s.u}; },
    touch(m) { m.mem.t = 0; },
    tick(m, e) {
      const {mem, ui, s} = m, z = view(m); if (!mem.z) mem.z = z; else if (!m.hold) for (const q of ['l', 'r', 'b']) mem.z[q] = mix(mem.z[q], z[q], still ? 1 : min(1, e * 4));
      if (s.u !== mem.u) { mem.u = s.u; if (!ui.wait) mem.t = LAP[0]; }
      if (ui.wait) { mem.t = 0; return; }
      if (still) { mem.t = ui.one ? LAP[0] + LAP[1] + LAP[2] * .6 : LAP[0] + LAP[1] + LAP[2] + LAP[3] + LAP[4] * .8; return; }
      mem.t += e; const all = ui.one ? LAP[0] + LAP[1] + LAP[2] * (ui.half ? 1 : 2) + (ui.half ? 1.2 : 0) : END; if (mem.t > all) mem.t = ui.one ? LAP[0] * .2 : 0;
    },
    steps: [
      {
        k: '예상', h: '속력을 두 번 높여 올라가면<br>처음보다 빨라져 있을까요?', p: '고도 300 km를 7.7 km/s로 돌던 위성이 엔진을 두 번 켜서 높은 정지 궤도로 옮겨 가요. 두 번 모두 가던 쪽으로 속력을 더해요.',
        s: {u: 2.42}, show: [], fix: 1, ui: {wait: 1, rings: 1}, ask: ['처음보다 빠르다', '처음과 같다', '처음보다 느리다'],
        a: {h: '7.7 km/s에서<br>3.1 km/s로 느려졌어요', show: [], ui: {chart: 1, all: 1}, p: ['두 번이나 더했으니 빠를 것 같지요. 그런데 올라가는 동안 더한 것보다 훨씬 많이 느려져요.', '더한 만큼 도로 느려진 것은 아니에요. 올라가는 동안 훨씬 더 많이 느려져요.', '맞아요. 속력을 더했는데 왜 더 느려졌는지 차례로 따라가 볼까요?']},
        go: '첫 번째 엔진부터',
      },
      {
        k: '첫 번째', h: '엔진을 한 번 켜면<br>반대쪽만 높아져요', p: '잠깐 켠 엔진은 속력만 바꿔요. 위성은 켠 자리로 다시 돌아오니 그 자리의 높이는 그대로이고, 지구 반대쪽이 높아진 타원이 돼요. 막대로 더한 속력을 바꿔 보세요.',
        s: {u: 1.6}, show: ['r'], lit: ['u', 'r'], ui: {one: 1, fam: 1},
      },
      {
        k: '느려지기', h: '6.3배 멀어지면서<br>6.3배 느려져요', p: '엔진을 끄고 올라가는 동안 지구가 뒤로 당겨요. 두 끝에서 거리 × 속력이 같아서 10.1 km/s가 1.6 km/s까지 줄어요. 점은 30분마다 찍었어요.',
        s: {u: 2.42}, show: ['r', 'w'], lit: ['r', 'w'], fix: 1, ui: {one: 1, half: 1, dots: 1},
      },
      {
        k: '두 번째', h: '한 번 더 켜야<br>높은 곳에 머물러요', p: '이 높이를 원으로 돌려면 3.1 km/s가 필요한데 도착한 위성은 1.6 km/s뿐이에요. 그냥 두면 도로 떨어져요. 모자란 1.5 km/s를 더하면 원을 돌아요.',
        s: {u: 2.42}, lit: ['w', 'c', 'd'], fix: 1, ui: {need: 1},
      },
      {
        k: '에너지', h: '빠르기를 25 잃고<br>높이를 50 얻었어요', p: '위성 1 kg의 에너지(MJ)예요. 엔진이 보탠 것은 두 번 합쳐 25예요. 여기에 줄어든 운동 에너지 25까지, 모두 50이 높이로 들어갔어요.',
        s: {u: 2.42}, lit: ['w', 'c', 'd'], fix: 1, ui: {ledger: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (UP(s).far < 6720 ? '엔진을 켜지 않으면<br>낮은 원을 그대로 돌아요' : `${km(UP(s).far)} km로 가려면<br>모두 ${num(s.u + UP(s).second, 2)} km/s를 더해요`), p: '먼 점의 손잡이나 막대를 움직여 보세요. 첫 번째 속력을 조금만 늘려도 먼 점은 훌쩍 높아져요. <b>v = √(GM(2/r − 1/a))</b>',
        s: {u: 2}, b: {u: 2.42}, ui: {all: 1, c: 1, fix0: 30000, labs: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '정지 궤도에 닿도록<br>첫 번째 엔진을 켜 보세요', p: '정지 궤도는 지구 중심에서 42,200 km인 점선이에요. 더할 속력을 맞추고 켜 보세요. 몇 번이든 다시 해도 돼요.',
            s: {u: 1.4}, b: {u: 1.4}, show: [], ui: {wait: 1, one: 1, goal: 1, half: 1}, btn: '엔진 켜기', throw: () => LAP[0] + LAP[1] + LAP[2] + .1, after: {one: 0, all: 1, labs: 1, fix0: 42200},
            ok: m => abs(UP(m.s).far - M.HIGH) < 1500, yes: '맞았어요. 2.42 km/s쯤이에요', yp: '긴반지름이 (6,700 + 42,200) ÷ 2 = 24,450 km인 타원이에요. 이 타원에서 떠날 때의 속력이 10.15 km/s라서 7.73 km/s에 2.42 km/s를 더해요.',
            no: ({s}) => `먼 점이 ${km(UP(s).far)} km예요. ${UP(s).far < M.HIGH ? '조금 더' : '조금 덜'} 더해 보세요.`,
          },
          {
            h: '먼 점까지 올라가는 데<br>몇 시간이 걸릴까요?', p: '옮겨 가는 타원의 긴반지름은 정지 궤도의 0.58배예요. 정지 궤도를 한 바퀴 도는 데는 24시간이 걸려요. 주기의 제곱은 긴반지름의 세제곱에 비례해요.',
            s: {u: 2.42}, b: {u: 2.42}, show: ['r'], fix: 1, ui: {one: 1, half: 1, goal: 1, clock0: 1}, after: {dots: 1, clock: 1, clock0: 0}, ask: ['약 5.3시간', '약 7시간', '약 10.6시간'], ok: 0,
            yes: '맞았어요. 약 5.3시간이에요', yp: '0.58을 세 번 곱하면 0.195이고 제곱근은 0.44예요. 타원 한 바퀴는 24 × 0.44 ≈ 10.6시간, 먼 점까지는 반 바퀴라 5.3시간이에요.',
            why: ['', '24시간의 절반에 0.58을 곱한 값이에요. 주기는 긴반지름에 그대로 비례하지 않아요.', '타원 한 바퀴의 시간이에요. 먼 점까지는 몇 바퀴일까요?'],
          },
          {
            h: '공기에 스치며 낮아지는<br>위성의 속력은 어떻게 될까요?', p: '고도 400 km에도 아주 옅은 공기가 있어요. 그래서 우주정거장은 그냥 두면 조금씩 낮아져요.',
            s: {u: 0}, b: {u: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {drag: 1}, after: {drag: 2}, then: m => { m.t = 0; }, ask: ['점점 느려진다', '그대로다', '점점 빨라진다'], ok: 2,
            yes: '맞았어요. 오히려 빨라져요', yp: '낮은 원일수록 빨리 돌아요. 400 km에서 7.67 km/s, 200 km에서는 7.79 km/s예요. 낮아지며 나온 에너지의 절반은 공기가 가져가고, 절반은 빨라지는 데 쓰여요.',
            why: ['공기가 막으면 에너지를 잃어요. 그런데 낮은 원을 도는 위성은 더 느릴까요, 빠를까요?', '궤도가 낮아지면 원으로 도는 데 필요한 속력도 달라져요.', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const G = geo(m); return [{id: 'far', x: G.X(UP(m.s).far), y: G.Y(0), r: 36}]; },
    pull(m, id, x) { const G = geo(m), f = clamp((x - G.cx) / G.k, M.LOW, 86000); m.mem.t = 0; m.set({u: clamp(round(M.first(f) / .02) * .02, 0, 2.8)}, 'u'); },
    draw(g, w, h, m) {
      const {ui, s, small, mem, A, fs} = m; space(g, w, h, m); if (ui.ledger) return ledger(g, w, h, m); if (ui.drag) return decay(g, w, h, m);
      const G = geo(m), {X, Y, k, cx, cy, sr} = G, q = UP(s), T = ui.wait && ui.goal ? LAP[0] : mem.t || 0, P = (f, r) => [X(r * cos(f)), Y(r * sin(f))], lw = small ? 2.4 : 4, spin = m.t * .1;
      const lowR = M.LOW * k, two = !ui.one;
      if (ui.need) return linger(g, w, h, m, G);
      /* 높은 원과 정지 궤도 */
      if (ui.goal || ui.rings) { ring(g, cx, cy, M.HIGH * k, 'rgba(47,127,134,.8)', small ? 1.8 : 2.6, [7, 6]); if (!ui.clock) pen.chip(g, small ? '정지 궤도' : '정지 궤도 42,200 km', ui.rings ? X(M.HIGH * .72) : X(M.HIGH * -.7), Y(M.HIGH * .7) + (small ? 2 : 0), fs, {c: NEED, W: w}); }
      if (two && !ui.rings) ring(g, cx, cy, q.far * k, 'rgba(160,58,148,.38)', small ? 1.6 : 2.4, [7, 6]);
      if (ui.fam) for (const u of [.8, 1.6, 2.4]) if (abs(u - s.u) > .1) { pen.line(g, oval1(u, X, Y), 'rgba(90,104,116,.5)', small ? 1.4 : 2, [6, 5]); if (M.raise(u).far < (mem.z || view(m)).r * 1.01) pen.text(g, `+${num(u, 1)}`, X(M.raise(u).far) - (small ? 14 : 22), Y(0) - (small ? 9 : 14), small ? 13 : 15, {c: GREY, w: 600}); }
      ring(g, cx, cy, lowR, 'rgba(35,96,196,.7)', small ? 1.4 : 2.2);
      const n = trip(s.u, T, two), here = P(n.f, n.r);
      if (!ui.rings && !ui.wait) {
        pen.line(g, oval1(s.u, X, Y, 0, two ? PI : TAU), BURN + '66', small ? 2 : 3);
        if (n.ph === 2) way(g, oval1(s.u, X, Y, 0, n.f - PI, 80), BURN, lw); else if (n.ph > 2) way(g, oval1(s.u, X, Y, 0, PI, 80), BURN, lw);
        if (n.ph === 4) { const L = []; for (let i = 0; i <= 50; i++) L.push(P(TAU + (n.f - TAU) * i / 50, q.far)); way(g, L, MORE, lw); }
      }
      if (ui.dots) {
        for (let t = 1800; t < q.time; t += 1800) if (T > LAP[0] + LAP[1] + LAP[2] * t / q.time || still) { const p = M.fly(M.LOW, q.a, t), z = P(PI + p.f, p.r); pen.dot(g, ...z, small ? 3 : 5.4, '#fff'); pen.dot(g, ...z, small ? 2 : 3.8, C.ink); }
      }
      earth(g, cx, cy, M.R * k, spin);
      if (ui.dots) {
        const c = [cx, cy], tri = (f0, df, col) => pen.area(g, [c, ...oval1(s.u, X, Y, f0 - df, f0 + df, 12)], col), df = .2; tri(0, df, 'rgba(160,58,148,.42)'); tri(PI, df * (M.LOW / q.far) ** 2 * 3.2, 'rgba(160,58,148,.42)');
      }
      /* 엔진을 켠 자리 */
      const P0 = [X(-M.LOW), Y(0)];
      if (ui.rings) { craft(g, ...P(-2.2, M.LOW), sr, PI / 2 + 2.2 + PI, {}); pen.chip(g, '7.7 km/s', P(-2.2, M.LOW)[0] - (small ? 30 : 48), P(-2.2, M.LOW)[1] + (small ? 14 : 24), fs, {c: VEL, W: w}); pen.chip(g, '? km/s', X(M.HIGH * .74), Y(-M.HIGH * .67), fs, {c: MORE, W: w}); craft(g, ...P(-.5, M.HIGH), sr, -PI / 2 + .5, {c: '#a99bb5'}); return; }
      const d = trip(s.u, T + .01, two), D = P(d.f, d.r), a = n.ph === 1 ? PI / 2 : n.ph === 3 ? -PI / 2 : atan2(D[1] - here[1], D[0] - here[0]);
      const on = n.ph === 1 || n.ph === 3;
      if (!on && !ui.wait) { const l = n.v * (small ? 4.4 : 8); force(g, ...here, here[0] + cos(a) * l, here[1] + sin(a) * l, VEL, small ? 4 : 6); }
      craft(g, ...here, sr, ui.wait ? PI / 2 : a, {f: on ? 1 : 0, t: m.t});
      if (!ui.wait || !ui.goal) { const far = [here[0] - cx, here[1] - cy], z = hypot(...far) || 1, o = small ? 32 : 54, lx = clamp(here[0] + far[0] / z * o + (n.ph === 1 ? 0 : cos(a) * 8), G.x0 + 34, G.x1 - 30), ly = clamp(here[1] + far[1] / z * o * .85, A.y0 + 12, h - 16); pen.chip(g, `${num(n.v, 1)} km/s`, lx, ly, fs, {c: on ? BURNT : VEL, W: w}); }
      if (ui.wait && ui.goal) pen.chip(g, `+${num(s.u, 2)} km/s`, P0[0] - (small ? 4 : 10), P0[1] + (small ? 24 : 40), fs, {c: BURNT, W: w});
      if (ui.labs && !small) { pen.chip(g, `첫 번째 +${num(s.u, 2)}`, X(-M.LOW) - 14, cy - 34, 15, {al: 'right', c: BURNT, W: w}); pen.chip(g, `두 번째 +${num(q.second, 2)}`, min(X(q.far) + (ui.c ? 26 : 14), w - 170), cy - 30, 15, {al: 'left', c: MORE, W: w}); }
      if (ui.fam || (ui.dots && !ui.clock)) { pen.chip(g, `${km(q.far)} km`, ui.fam ? min(X(q.far) + (small ? 6 : 12), G.x1 - (small ? 70 : 100)) : X(q.far) - (small ? 4 : 10), cy + (small ? 20 : 36), fs, {al: ui.fam ? 'left' : 'right', c: HIGH, W: w}); if (ui.fam) { pen.dot(g, ...P0, small ? 3 : 5, C.ink); pen.chip(g, small ? '켠 자리' : '엔진을 켠 자리', P0[0] + (small ? 0 : -8), P0[1] - (small ? 20 : 34) - lowR * .55, fs, {W: w}); } }
      if (ui.clock || ui.clock0) { const hh = ui.clock ? num((n.h || 0) / 3600, 1) : '?'; pen.chip(g, `지난 시간 ${hh}시간`, small ? G.x0 + 4 : G.x0 + 16, h - (small ? 18 : 48), fs + (small ? 0 : 2), {al: 'left', c: TIME, W: w}); }
      if (ui.chart) speedCard(g, m, w - G.cw - (small ? 6 : 22), G.y0, G.cw, h - G.y0 - (small ? 8 : 26), T, s.u);
      for (const p of lift.knobs(m)) pen.knob(g, p.x, p.y, HIGH, 'x', m.hot === p.id || m.hold === p.id, small ? 11 : 14);
    },
  };
  /* 속력의 기록 */
  const speedCard = (g, m, x, y, w, h, T, u) => {
    const {small} = m, px = small ? 13 : 16, l = x + (small ? 8 : 18), r = x + w - (small ? 8 : 18), t = y + (small ? 34 : 64), b = y + h - (small ? 24 : 48), Y = v => b - (b - t) * v / 10.6, X = s => l + (r - l) * min(1, s / (END - LAP[5])), q = M.raise(u);
    card(g, x, y, w, h); pen.text(g, small ? '속력 (km/s)' : '위성의 속력 (km/s)', x + w / 2, y + (small ? 12 : 24), px, {halo: 0, w: 600, c: VEL});
    for (const [s0, s1] of [[LAP[0], LAP[0] + LAP[1]], [LAP[0] + LAP[1] + LAP[2], LAP[0] + LAP[1] + LAP[2] + LAP[3]]]) { g.fillStyle = 'rgba(224,112,28,.16)'; g.fillRect(X(s0), t - 6, X(s1) - X(s0), b - t + 6); pen.text(g, '엔진', (X(s0) + X(s1)) / 2, b + (small ? 11 : 20), small ? 13 : 15, {halo: 0, c: BURNT}); }
    pen.line(g, [[l, b], [r, b]], '#8b97a2', 1.8); pen.line(g, [[l, Y(V1)], [r, Y(V1)]], 'rgba(120,132,145,.6)', 1.6, [5, 5]);
    const L = [], n = 130, tt = min(T, END - LAP[5]); for (let i = 0; i <= n; i++) { const s = tt * i / n; L.push([X(s), Y(trip(u, s, 1).v)]); } pen.line(g, L, VEL, small ? 2.6 : 4.4); pen.dot(g, ...L[n], small ? 4 : 7, '#fff'); pen.dot(g, ...L[n], small ? 3 : 5.4, VEL);
    const A1 = LAP[0] + LAP[1], A2 = A1 + LAP[2], lab = (s, v, at, dy, al = 'center') => { if (T > s) pen.text(g, num(v, 1), at, Y(v) + dy, small ? 13.5 : 19, {al, w: 600, c: v === q.need ? MORE : VEL}); };
    lab(.3, V1, X(.05), small ? 11 : 18, 'left'); lab(A1, q.v, X(A1) + (small ? 8 : 14), small ? -2 : -6, 'left'); lab(A2, q.va, X(A2) - (small ? 2 : 4), small ? 11 : 18, 'right'); lab(A2 + LAP[3], q.need, r, small ? -11 : -18, 'right');
  };
  /* 먼 점에서: 그냥 두기와 한 번 더 켜기 */
  const linger = (g, w, h, m, G) => {
    const {s, small, A, fs} = m, {X, Y, k, cx, cy, sr} = G, q = UP(s), T = 7.4, t = still ? 4 : m.t % T, on = t > .5 && t < 1.5, go = max(0, t - 1.5) / 4.6 * q.time, lw = small ? 2.4 : 4;
    ring(g, cx, cy, M.LOW * k, 'rgba(35,96,196,.6)', small ? 1.4 : 2.2); ring(g, cx, cy, q.far * k, 'rgba(160,58,148,.4)', small ? 1.6 : 2.4, [7, 6]); pen.line(g, oval1(s.u, X, Y), 'rgba(118,131,143,.55)', small ? 1.6 : 2.4, [6, 5]);
    const p = M.fly(M.LOW, q.a, q.time + min(go, q.time)), f0 = p.f - PI, A1 = [X(p.r * cos(f0)), Y(p.r * sin(f0))], w1 = min(2.2, q.need / q.far * go), B1 = [X(q.far * cos(w1)), Y(q.far * sin(w1))];
    if (go) { way(g, oval1(s.u, X, Y, PI, p.f, 60), GREY, lw); const L = []; for (let i = 0; i <= 40; i++) L.push([X(q.far * cos(w1 * i / 40)), Y(q.far * sin(w1 * i / 40))]); way(g, L, MORE, lw); }
    earth(g, cx, cy, M.R * k, m.t * .1);
    if (go) { const b = M.fly(M.LOW, q.a, q.time + min(go + 60, q.time * 1.999)); craft(g, ...A1, sr, atan2(-(b.r * sin(b.f - PI) - p.r * sin(f0)), b.r * cos(b.f - PI) - p.r * cos(f0)), {c: '#8b97a2'}); pen.chip(g, small ? '그냥 두면' : '그냥 두면 떨어져요', clamp(A1[0] - (small ? 26 : 70), G.x0 + 40, G.x1), A1[1] + (small ? 18 : 30), fs, {c: C.soft, W: w}); }
    craft(g, ...B1, sr, -PI / 2 - w1, {f: on ? 1 : 0, t: m.t}); if (go) pen.chip(g, small ? '더 켜면' : '한 번 더 켰어요', clamp(B1[0] + (small ? -14 : 10), G.x0 + 40, G.x1 - 20), B1[1] - (small ? 20 : 36), fs, {c: MORE, W: w});
    /* 가진 속력 + 더할 속력 = 필요한 속력 */
    const cw = G.cw, x = w - cw - (small ? 6 : 22), y = G.y0, H = h - y - (small ? 8 : 26), px = small ? 13 : 16, b = y + H - (small ? 12 : 26), t0 = y + (small ? 36 : 66), v = z => b - (b - t0) * z / q.need, bw = small ? 26 : 50, bx = x + (small ? 9 : 22), add = still ? 1 : t < .5 ? 0 : clamp(t - .5, 0, 1), R = x + cw - (small ? 7 : 16);
    card(g, x, y, cw, H); pen.text(g, small ? '속력(km/s)' : '속력 (km/s)', x + cw / 2, y + (small ? 13 : 26), px, {halo: 0, w: 600});
    pen.box(g, bx, v(q.va), bw, b - v(q.va), 2, VEL); pen.box(g, bx, v(q.va + q.second * add), bw, v(q.va) - v(q.va + q.second * add), 2, BURN); pen.line(g, [[bx - (small ? 4 : 8), v(q.need)], [R, v(q.need)]], NEED, small ? 2.2 : 3.4, [6, 4]); pen.line(g, [[bx - 4, b], [R, b]], '#8b97a2', 1.8);
    const row = (a, c, n, z) => { if (small) { pen.text(g, `${n} ${num(z, 1)}`, R, a, 14, {al: 'right', halo: 0, c, w: 600}); return; } pen.text(g, n, R, a - (small ? 8 : 12), px, {al: 'right', halo: 0, c, w: 600}); pen.text(g, num(z, 1), R, a + (small ? 8 : 12), small ? 15 : 22, {al: 'right', halo: 0, c, w: 600}); }; row(v(q.need) + (small ? 12 : 28), NEED, '필요', q.need); if (add > .5 || still) row(v(q.va + q.second * .42), BURNT, '더함', q.second); row(v(q.va * .42), VEL, '가진', q.va);
  };
  /* 에너지 장부: 아래에서 위로 위치 에너지(남색), 그 위에 운동 에너지(주황) */
  const ledger = (g, w, h, m) => {
    const {A, small} = m, x = A.x0 + (small ? 6 : 14), y = A.y0 + (small ? 0 : 6), W = w - x - (small ? 6 : 24), H = h - y - (small ? 8 : 26), px = small ? 13 : 16, l = x + (small ? 10 : 24), r = x + W - (small ? 10 : 24), t0 = y + (small ? 26 : 50), b = y + H - (small ? 24 : 46), q = G2, Y = e => t0 + (b - t0) * -e / 72, xa = mix(l, r, .2), xb = mix(l, r, .8), X = k => mix(xa, xb, k), T = 8.5, p = still ? 1 : clamp((m.t % T) / 6.2, 0, 1), K1 = V1 * V1 / 2, U1 = -M.GM / M.LOW, U2 = -M.GM / q.far, K2 = M.kin(q.need), Em = -M.GM / (2 * q.a), at = mix(l, r, p);
    card(g, x, y, W, H); pen.text(g, small ? '1 kg의 에너지 (MJ)' : '위성 1 kg의 에너지 (MJ)', x + W / 2, y + (small ? 12 : 24), px, {halo: 0, w: 600});
    const C1 = []; for (let i = 0; i <= 60; i++) { const f = M.fly(M.LOW, q.a, q.time * i / 60); C1.push([X(i / 60), Y(M.pot(f.r))]); }
    const floorL = [[l, Y(U1)], ...C1, [r, Y(U2)]], cut = L => { const O = []; for (let i = 0; i < L.length; i++) { if (L[i][0] <= at) O.push(L[i]); else { const a = L[i - 1], z = (at - a[0]) / (L[i][0] - a[0]); O.push([at, mix(a[1], L[i][1], z)]); break; } } return O; }, F = cut(floorL);
    pen.area(g, [[l, b], ...F, [at, b]], DEEP + 'cc');
    const top = [[l, Y(U1 + K1)], [xa, Y(U1 + K1)], [xa + .01, Y(Em)], [xb, Y(Em)], [xb + .01, Y(U2 + K2)], [r, Y(U2 + K2)]], TT = cut(top); pen.area(g, [...F, ...[...TT].reverse()], BURN);
    pen.line(g, TT, MORE, small ? 2.6 : 4.4); pen.line(g, [[l - 4, Y(0)], [r + 4, Y(0)]], C.ink, small ? 1.6 : 2.2, [6, 4]); pen.text(g, '0', l - (small ? 1 : 4), Y(0) - (small ? 8 : 12), px, {al: 'left', w: 600});
    for (const [z, k] of [[xa, .2], [xb, .8]]) { pen.line(g, [[z, Y(0)], [z, b]], 'rgba(120,132,145,.7)', 1.5, [4, 5]); if (p >= k) { flame(g, z, Y(k < .5 ? U1 + K1 : Em) + (small ? 3 : 5), small ? 14 : 26, PI / 2, m.t); } }
    const c = {c: '#fff', halo: 3, hc: 'rgba(40,40,80,.35)', w: 600}, big = small ? 14 : 20; if (p > .2) pen.text(g, `운동 ${num(K1)}`, (l + xa) / 2, (Y(U1) + Y(U1 + K1)) / 2, small ? 13 : 18, {...c, hc: 'rgba(130,60,10,.4)'}); if (p > .2) pen.text(g, small ? `−${num(-U1)}` : `위치 −${num(-U1)}`, (l + xa) / 2, (Y(U1) + b) / 2, small ? 13 : 18, c);
    if (p > .95) { pen.text(g, small ? `운동 ${num(K2)}` : `운동 ${num(K2)}`, (xb + r) / 2, (Y(U2) + Y(U2 + K2)) / 2, small ? 13 : 18, {...c, hc: 'rgba(130,60,10,.4)'}); pen.text(g, small ? `−${num(-U2)}` : `위치 −${num(-U2)}`, (xb + r) / 2, Y(U2) + (small ? 12 : 24), small ? 13 : 18, c); }
    if (p > .2) pen.text(g, `첫 번째 +${num(Em - U1 - K1)}`, xa + (small ? 5 : 12), Y(Em) + (small ? 11 : -14), px, small ? {al: 'left', ...c, hc: 'rgba(110,50,20,.5)'} : {al: 'left', c: MORE, w: 600}); if (p > .8) pen.text(g, `${small ? '' : '두 번째 '}+${num(U2 + K2 - Em)}`, xb + (small ? 3 : 8), Y(0) - (small ? 9 : 14), px, {al: 'left', halo: 0, c: MORE, w: 600});
    if (p > .55) pen.text(g, small ? '위치 에너지' : '위치 에너지: 50 늘어요', X(.52), Y(-30), big, c);
    [['낮은 원', (l + xa) / 2], ['올라가는 중', (xa + xb) / 2], [small ? '높은 원' : '높은 원', (xb + r) / 2]].forEach(([n, z]) => pen.text(g, n, z, b + (small ? 12 : 22), px, {halo: 0, c: C.soft}));
    if (p < 1) craft(g, at, TT[TT.length - 1][1], small ? 5 : 9, 0, {f: abs(p - .2) < .03 || abs(p - .8) < .03 ? 1 : 0, t: m.t});
  };
  /* 공기에 스치며 낮아지는 궤도. 높이는 크게 부풀렸다 */
  const decay = (g, w, h, m) => {
    const {A, small, ui, fs} = m, done = ui.drag === 2, W = w - A.x0, H = h - A.y0, R = min(H * .27, W * .22), cx = A.x0 + W * (small ? .36 : .38), cy = A.y0 + H * .5, T = 8, p = still ? .86 : done ? min(1, (m.t % (T + 1.5)) / T) : 0, r = z => R * (1.62 - .42 * z), f = z => PI + TAU * (3.1 * z + .5 * z * z), P = z => [cx + r(z) * cos(f(z)), cy - r(z) * sin(f(z))];
    for (let i = 5; i > 0; i--) pen.dot(g, cx, cy, R * (1 + i * .13), `rgba(130,175,230,${.1})`);
    ring(g, cx, cy, r(0), 'rgba(90,104,116,.65)', small ? 1.6 : 2.4, [6, 5]); if (done && p > 0) { const L = []; for (let i = 0; i <= 160; i++) L.push(P(p * i / 160)); way(g, L, OUT, small ? 2.2 : 3.4); }
    earth(g, cx, cy, R, m.t * .1); const a = P(p), b = P(p + .002); station(g, ...a, small ? 4.4 : 8, atan2(b[1] - a[1], b[0] - a[0]));
    pen.chip(g, '고도 400 km', cx - r(0) * .72, cy - r(0) * .78, fs, {c: C.soft, W: w}); if (!small) pen.text(g, '높이는 크게 부풀려 그렸어요', w - 24, h - 34, 15, {al: 'right', c: C.soft});
    const alt = 400 - 200 * p, v = M.circ(M.R + alt), x = A.x0 + W * (small ? .7 : .7), cw = small ? 108 : 210, y = A.y0 + H * (small ? .1 : .14), ch = H * (small ? .8 : .66), px = small ? 13 : 16; card(g, x, y, cw, ch);
    pen.text(g, '높이', x + cw / 2, y + ch * .13, px, {halo: 0, c: C.soft}); pen.text(g, `${num(alt)} km`, x + cw / 2, y + ch * .3, small ? 17 : 28, {halo: 0, w: 600, c: HIGH}); pen.line(g, [[x + 12, y + ch * .47], [x + cw - 12, y + ch * .47]], C.line, 1.5); pen.text(g, '속력', x + cw / 2, y + ch * .6, px, {halo: 0, c: C.soft}); pen.text(g, `${num(v, 2)} km/s`, x + cw / 2, y + ch * .78, small ? 17 : 28, {halo: 0, w: 600, c: VEL});
  };

  /* ══ 2. 따라잡기 ══ */
  const CH = s => M.chase(s.u), V0 = M.circ(M.ST), T0 = M.period(M.ST), HX = 8, LT = 6.4, REST = 1.6;
  const lapOf = m => { const {mem, ui} = m, n = ui.laps || 1; return still ? 1 : clamp((mem.t || 0) / LT, 0, n); };
  const chaseLab = {
    k: '따라잡기', nick: '정거장 따라잡기', say: 'l',
    s: {u: 30}, b: {u: 0}, act: 'u', cols: '1.1fr 1.05fr 1.05fr 1.25fr',
    n: {
      u: {i: 1, at: [0, .5], n: '바꾼 속력', u: 'm/s', min: -40, max: 40, step: 2, x0: -40, fmt: sg, c: BURN, t: BURNT, tag: () => ''},
      a: {at: [1, .5], n: '새 궤도의 긴반지름', u: 'km', c: HIGH, f: s => CH(s).a, fmt: k1, lo: () => 6700, hi: () => 6900, tag: () => '', e: s => `반대쪽 높이 ${num(CH(s).other - M.R)} km`},
      T: {at: [2, .5], n: '한 바퀴 도는 시간', u: '분', d: 1, c: TIME, f: s => CH(s).T / 60, lo: () => 91, hi: () => 95, tag: () => '', e: s => (abs(s.u) < .5 ? '정거장과 같아요' : `정거장보다 ${num(abs(CH(s).dt))}초 ${s.u < 0 ? '일찍' : '늦게'}`)},
      d: {at: [3, .5], n: s => (s.u > .5 ? '한 바퀴 뒤 벌어진 거리' : '한 바퀴 뒤 좁혀진 거리'), u: 'km', c: MORE, col: s => (s.u > .5 ? OUT : MORE), f: s => CH(s).gain, fmt: x => k5(abs(x)), lo: () => -750, hi: () => 750, tag: () => '', e: s => `${tint(VEL, '7.67 km/s')} × ${tint(TIME, num(abs(CH(s).dt), 1) + '초')}`},
    },
    l: [['u', 'a', '빨라지면 높고 긴 길로'], ['a', 'T', '길수록 오래'], ['T', 'd', '늦으면 뒤처져요']],
    enter(m) { m.mem = {t: 0, u: m.s.u}; },
    touch(m) { m.mem.t = 0; },
    tick(m, e) { const {mem, ui, s} = m; if (s.u !== mem.u) { mem.u = s.u; mem.t = 0; } if (ui.wait) { mem.t = 0; return; } mem.t += e; if (mem.t > LT * (ui.laps || 1) * (ui.dock ? 1.5 : 1) + REST) mem.t = 0; },
    steps: [
      {
        k: '예상', h: '앞의 우주정거장을 쫓아가려고<br>속력을 높이면 어떻게 될까요?', p: '우주선이 500 km 앞의 정거장과 같은 원을 같은 속력으로 돌아요. 가스를 뒤로 뿜어 30 m/s 빨라졌어요. 한 바퀴 뒤에는 어떻게 될까요?',
        s: {u: 30}, show: [], fix: 1, ui: {ring: 1, wait: 1, gap: 1}, ask: ['정거장에 닿는다', '거리가 그대로다', '오히려 더 멀어진다'],
        a: {h: '한 바퀴 뒤에는<br>약 1,000 km로 벌어져요', show: ['d'], ui: {ring: 1, gap: 1}, p: ['빨라졌으니 닿을 것 같지요. 거리 그래프를 보세요. 아주 잠깐 가까워지다가 점점 멀어져요.', '빨라진 만큼 달라지기는 해요. 그런데 가까워지는 쪽이 아니에요.', '맞아요. 처음에 아주 잠깐 가까워지다가 점점 멀어져요. 왜 그럴까요?']},
        go: '왜 멀어질까요?',
      },
      {
        k: '높은 길', h: '빨라지면 더 높고<br>긴 길로 돌아가요', p: '속력을 높인 자리의 반대쪽이 107 km 높아져요. 길은 길어지고 높은 곳에서는 느려서, 한 바퀴가 92.8분에서 93.9분으로 늘어요. 둥근 그림의 높이는 8배로 그렸어요.',
        s: {u: 30}, show: ['a', 'T'], lit: ['u', 'a', 'T'], fix: 1, ui: {ring: 1, tall: 1},
      },
      {
        k: '창밖', h: '정거장에서 보면<br>떠올라서 뒤로 처져요', p: '정거장 창밖으로 본 우주선의 길이에요. 처음 11분은 앞으로 다가오지만, 떠오르면서 느려져 뒤로 처져요. 한 바퀴를 돌면 같은 높이의 505 km 더 먼 곳에 와 있어요.',
        s: {u: 30}, show: ['d'], lit: ['u', 'd'], fix: 1, ui: {seen: 1, gap0: 500},
      },
      {
        k: '거꾸로', h: '속력을 줄이면 낮은 길로<br>내려가 따라잡아요', p: '이번에는 가스를 앞으로 뿜어 30 m/s 느려져요. 반대쪽이 105 km 낮아져서 길이 짧아지고, 낮은 곳에서는 빨라요. 한 바퀴 만에 정거장 곁으로 와요.',
        s: {u: -30}, fix: 1, ui: {ring: 1, gap: 1},
      },
      {
        k: '한 바퀴', h: '64.6초 일찍 돌아오면<br>495 km를 따라잡아요', p: '우주선이 떠난 자리로 돌아온 순간, 속력을 바꾸지 않은 쌍둥이는 아직 64.6초를 더 가야 해요. 1초에 7.67 km씩 가니까 7.67 × 64.6 ≈ 495 km 뒤에 있는 거예요.',
        s: {u: -30}, show: ['T', 'd'], lit: ['T', 'd'], fix: 1, ui: {race: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(s.u) < .5 ? '속력을 바꾸지 않으면<br>거리도 그대로예요' : `${num(abs(s.u))} m/s ${s.u > 0 ? '빨라지면' : '느려지면'}<br>${k5(abs(CH(s).gain))} km ${s.u > 0 ? '벌어져요' : '좁혀져요'}`), p: '정거장은 500 km 앞에 있어요. 속력을 바꿔 두 바퀴 동안 어디로 가는지 보세요. 두 바퀴 만에 만나려면 얼마나 느려져야 할까요? <b>T = 2π√(a³/GM)</b>',
        s: {u: -20}, ui: {seen: 1, gap0: 500, laps: 2},
      },
      {
        k: '문제', tasks: [
          {
            h: '330 km 앞의 정거장과<br>한 바퀴 만에 만나 보세요', p: '속력을 얼마나 바꿀지 정하고 엔진을 켜 보세요. +는 빨라지기, −는 느려지기예요.',
            s: {u: 10}, b: {u: 10}, show: [], ui: {seen: 1, gap0: 330, wait: 1}, btn: '엔진 켜기', throw: () => LT + .2, after: {}, ok: m => abs(CH(m.s).gain - 330) < 8,
            yes: '맞았어요. 20 m/s 느려지기예요', yp: '30 m/s 느려지면 495 km를 따라잡았어요. 10 m/s마다 약 165 km이니 330 km에는 20 m/s가 필요해요.',
            no: ({s}) => (s.u > 0 ? `빨라졌더니 ${k5(abs(CH(s).gain))} km 더 멀어졌어요. 어느 길로 가야 일찍 돌아올까요?` : abs(s.u) < .5 ? '속력이 그대로라 거리도 그대로예요.' : CH(s).gain < 330 ? `${k5(CH(s).gain)} km만 좁혀졌어요. 더 낮은 길로 가야 해요.` : `${k5(CH(s).gain)} km나 가서 정거장을 지나쳤어요.`),
          },
          {
            h: '10 m/s만 느려지면<br>몇 바퀴 만에 따라잡을까요?', p: '정거장은 500 km 앞에서 7.67 km/s로 돌아요. 우주선이 10 m/s 느려지면 한 바퀴를 21.6초 일찍 마쳐요.',
            s: {u: -10}, b: {u: -10}, show: [], fix: 1, ui: {seen: 1, gap0: 500, wait: 1}, after: {wait: 0, laps: 3}, then: m => { m.mem.t = 0; }, ask: ['약 1바퀴', '약 3바퀴', '약 23바퀴'], ok: 1,
            yes: '맞았어요. 약 3바퀴예요', yp: '한 바퀴마다 7.67 × 21.6 ≈ 165 km씩 좁혀져요. 500 ÷ 165 ≈ 3바퀴예요. 급하지 않으면 연료를 적게 쓰고 여러 바퀴에 걸쳐 따라잡아요.',
            why: ['한 바퀴에 몇 km나 좁혀질까요? 21.6초 동안 정거장이 가는 거리를 구해 보세요.', '', '500 km를 21.6으로 나눈 값이에요. 시간에 속력을 곱해 거리로 바꿔야 해요.'],
          },
          {
            h: '정거장 곁에 온 우주선은<br>이제 어떻게 해야 할까요?', p: '30 m/s 느리게 떠나 한 바퀴 만에 정거장 곁에 왔어요. 정거장과 나란히 돌려고 해요.',
            s: {u: -30}, b: {u: -30}, show: [], fix: 1, ui: {seen: 1, gap0: 495, near: 1}, after: {near: 0, dock: 1}, then: m => { m.mem.t = LT * .8; }, ask: ['그대로 둔다', '30 m/s 빨라진다', '30 m/s 더 느려진다'], ok: 1,
            yes: '맞았어요. 30 m/s를 되돌려요', yp: '떠난 자리로 돌아온 우주선은 떠날 때와 똑같이 정거장보다 30 m/s 느려요. 그만큼 다시 빨라지면 정거장과 같은 원을 나란히 돌아요.',
            why: ['그대로 두면 다음 바퀴에도 495 km를 앞서가서 정거장을 지나쳐요.', '', '더 낮은 길로 내려가서 정거장을 더 빨리 지나쳐요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui} = m; space(g, w, h, m); if (ui.seen) windowView(g, w, h, m); else if (ui.race) race(g, w, h, m); else circle(g, w, h, m); },
  };
  /* 위에서 본 두 궤도. 땅에서 잰 높이를 8배로 */
  const circle = (g, w, h, m) => {
    const {s, ui, small, A, fs} = m, cw = small ? 150 : 270, x0 = A.x0 + (small ? 2 : 10), x = w - cw - (small ? 6 : 22), y0 = A.y0 + (small ? 0 : 6), H = h - y0 - (small ? 8 : 26), rho = r => M.R + (r - M.R) * HX, k = min((x - x0) * .47, H * .49) / rho(6925), cx = x0 + (x - x0) / 2, cy = y0 + H / 2, c = CH(s), p = ui.wait ? 0 : lapOf(m), t = p * c.T, P = (f, r) => [cx - rho(r) * k * cos(f), cy + rho(r) * k * sin(f)], w0 = TAU / T0, gap = 500 / M.ST;
    ring(g, cx, cy, rho(M.ST) * k, 'rgba(90,104,116,.75)', small ? 1.8 : 2.6, [7, 5]);
    const at = u => M.fly(M.ST, c.a, u), L = [], F = []; for (let i = 0; i <= 90; i++) { const q = at(c.T * i / 90); F.push(P(q.f, q.r)); if (i <= 90 * p) L.push(P(q.f, q.r)); } const col = s.u > 0 ? OUT : MORE;
    if (!ui.wait) { pen.line(g, F, col + '55', small ? 1.8 : 3); const q = at(t); L.push(P(q.f, q.r)); way(g, L, col, small ? 2.6 : 4.4); }
    earth(g, cx, cy, M.R * k, m.t * .06);
    const S = P(gap + w0 * t, M.ST), q = at(t), Q = P(q.f, q.r), a = PI / 2 - q.f, r = small ? 3.6 : 6; station(g, ...S, small ? 3 : 5, PI / 2 - gap - w0 * t);
    craft(g, ...Q, r, a, {f: p < .07 && !ui.wait || ui.wait ? (s.u > 0 ? 1 : -1) : 0, t: m.t});
    if (ui.wait) { pen.chip(g, '우주선', Q[0] + (small ? 32 : 54), Q[1] - (small ? 12 : 20), fs, {c: BURNT, W: w}); pen.chip(g, '정거장', S[0] + (small ? 34 : 60), S[1] + (small ? 12 : 22), fs, {c: C.soft, W: w}); }
    if (ui.tall) { const o = P(PI, c.other), o2 = P(PI, M.ST), y = cy; pen.line(g, [o2, o], HIGH, small ? 3 : 5); pen.chip(g, `${s.u > 0 ? '+' : '−'}${num(abs(c.other - M.ST))} km`, o[0] - (small ? 26 : 50), y + (small ? 16 : 28), fs, {c: HIGH, W: w}); pen.chip(g, '고도 400 km', P(0, M.ST)[0] + (small ? 40 : 66), y - (small ? 18 : 30), fs, {c: C.soft, W: w}); }
    /* 오른쪽 카드: 거리의 기록, 또는 두 시계 */
    card(g, x, y0, cw, H); const px = small ? 13 : 16;
    if (ui.tall) {
      [['정거장의 원', T0, GREY], ['우주선의 타원', c.T, col]].forEach(([n, T, cc], i) => { const Y = y0 + H * (.27 + i * .46), R = small ? 24 : 46, X = x + (small ? 34 : 68), f = clamp(t / T, 0, 1); ring(g, X, Y, R, '#dfe5ec', small ? 6 : 11); g.beginPath(); g.arc(X, Y, R, -PI / 2, -PI / 2 + TAU * f); g.strokeStyle = cc; g.lineWidth = small ? 6 : 11; g.lineCap = 'butt'; g.stroke(); pen.text(g, small ? ['정거장', '우주선'][i] : n, X + R + (small ? 11 : 20), Y - (small ? 10 : 16), px, {al: 'left', halo: 0, c: C.soft}); pen.text(g, `${num(T / 60, 1)}분`, X + R + (small ? 11 : 20), Y + (small ? 9 : 14), small ? 16 : 26, {al: 'left', halo: 0, w: 600, c: cc}); });
    } else {
      const l = x + (small ? 38 : 56), rr = x + cw - (small ? 8 : 18), b = y0 + H - (small ? 26 : 48), tt = y0 + (small ? 32 : 56), GX = v => l + (rr - l) * v, GY = d => b - (b - tt) * d / 1100;
      pen.text(g, small ? '정거장까지 (km)' : '정거장까지의 거리 (km)', x + cw / 2, y0 + (small ? 13 : 26), px, {halo: 0, w: 600}); for (const d of [0, 500, 1000]) { pen.line(g, [[l, GY(d)], [rr, GY(d)]], '#e6ebf0', 1.3); pen.text(g, k1(d), l - (small ? 4 : 8), GY(d), px, {al: 'right', halo: 0, c: C.soft}); } pen.line(g, [[l, GY(500)], [rr, GY(500)]], GREY, 1.6, [5, 5]); pen.line(g, [[l, tt - 6], [l, b], [rr, b]], '#8b97a2', 1.8); pen.text(g, '한 바퀴', rr, b + (small ? 12 : 22), px, {al: 'right', halo: 0, c: C.soft});
      const D = []; const dist = u => -M.seen(s.u, u, 500).x; for (let i = 0; i <= 80; i++) D.push([GX(p * i / 80), GY(max(0, dist(t * i / 80)))]); if (p > .002) pen.line(g, D, col, small ? 2.8 : 4.6); const e = D[80]; pen.dot(g, ...e, small ? 5 : 8, '#fff'); pen.dot(g, ...e, small ? 3.6 : 6, col); const v = dist(t); pen.chip(g, `${k5(max(0, v))} km`, clamp(e[0], l + (small ? 30 : 46), rr - (small ? 28 : 40)), clamp(e[1] - (small ? 17 : 28), tt, b - 12), fs, {c: ui.wait ? C.ink : col, W: w});
    }
  };
  /* 정거장에서 본 길. 가로와 세로는 같은 비율 */
  const windowView = (g, w, h, m) => {
    const {s, ui, small, A, fs, mem} = m, x0 = A.x0 + (small ? 6 : 20), x1 = w - (small ? 8 : 28), W = x1 - x0, H = h - A.y0, n = ui.laps || 1, c = CH(s), gap = ui.gap0, endX = -gap + c.gain * n, lo = min(-gap, endX) - 70, hi = max(60, endX + 60), base = ui.wait ? [-gap - 130, 90] : [lo, hi], B = mem.R || base; mem.R = [mix(B[0], base[0], still ? 1 : .08), mix(B[1], base[1], still ? 1 : .08)];
    const k = W / (mem.R[1] - mem.R[0]), X = d => x0 + (d - mem.R[0]) * k, y0 = A.y0 + H * (s.u > 0 ? .56 : .36), Y = v => y0 - v * k, col = s.u > 0 ? OUT : MORE;
    /* 멀리 보이는 지구의 둥근 가장자리 */
    const ER = w * 1.6, ey = h - H * (small ? .1 : .13), ex = A.x0 + (w - A.x0) / 2; g.save(); g.beginPath(); g.rect(A.x0 ? A.x0 - 60 : 0, 0, w, h); g.clip(); const hz = (c, a) => { if (!A.x0) return `rgba(${c},${a})`; const f = g.createLinearGradient(A.x0 - 60, 0, A.x0 + 60, 0); f.addColorStop(0, `rgba(${c},0)`); f.addColorStop(1, `rgba(${c},${a})`); return f; }; for (let i = 4; i > 0; i--) pen.dot(g, ex, ey + ER, ER + i * (small ? 5 : 10), hz('130,180,235', .16)); pen.dot(g, ex, ey + ER, ER, hz('127,178,226', 1)); for (const [a, b, l, q] of [[-.14, 16, 120, 14], [.06, 24, 170, 16], [.2, 18, 90, 12]]) oval(g, ex + a * w, ey + b * (small ? .5 : 1) + (a * w) ** 2 / 2 / ER, l * (small ? .45 : 1), q * (small ? .5 : 1) * .7, hz('143,194,127', 1)); g.restore();
    /* 정거장의 길과 100 km 자 */
    pen.line(g, [[x0, y0], [x1, y0]], 'rgba(90,104,116,.7)', small ? 1.6 : 2.2, [7, 6]); const step = k * 100 > (small ? 34 : 52) ? 100 : 200; for (let d = 0; d >= mem.R[0]; d -= step) { const x = X(d); pen.line(g, [[x, y0 - 5], [x, y0 + 5]], '#5a6874', 1.8); }
    pen.chip(g, `눈금 하나 ${step} km`, x1, h - (small ? 15 : 34), small ? 13 : 15, {al: 'right', c: C.soft, W: w});
    const past = ui.dock && !still ? min(1.5, (mem.t || 0) / LT) : ui.near ? 1 : ui.wait ? 0 : lapOf(m), t = min(past, n) * c.T, q = M.seen(s.u, t, gap), L = [], N = 100 * n;
    const F = []; for (let i = 0; i <= N; i++) { const p = M.seen(s.u, c.T * n * i / N, gap); F.push([X(p.x), Y(p.y)]); } if (!ui.wait) { pen.line(g, F, col + '55', small ? 1.6 : 2.6); for (let i = 0; i <= 100; i++) { const p = M.seen(s.u, t * i / 100, gap); L.push([X(p.x), Y(p.y)]); } way(g, L, col, small ? 2.4 : 4); }
    pen.dot(g, X(-gap), y0, small ? 3.4 : 6, C.ink);
    station(g, X(0), y0, small ? 7 : 13, 0); const Q = [X(q.x), Y(q.y)], close = abs(q.x) < 14 && past >= 1; if (close) Q[0] = X(0) - (small ? 22 : 42);
    const f = ui.wait || past < .06 || (ui.dock && past > .97 && past < 1.12) ? (ui.dock && past > .9 ? 1 : s.u > 0 ? 1 : s.u < 0 ? -1 : 0) : 0; craft(g, ...Q, small ? 6 : 11, 0, {f, t: m.t});
    pen.chip(g, '정거장', X(0), y0 - (small ? 32 : 56), fs, {c: C.soft, W: w});
    const far = max(0, -q.x), lab = close && ui.dock && past > 1.05 ? '나란히 돌아요' : ui.wait || past < .02 ? `${k1(gap)} km 뒤` : close ? '정거장 곁' : q.x > 0 ? `${k5(q.x)} km 앞` : `${k5(far)} km 뒤`; pen.chip(g, lab, clamp(Q[0], x0 + 30, x1 - 40), Q[1] + (ui.wait || s.u < 0 ? 1 : -1) * (small ? 24 : 42), fs, {c: ui.wait ? BURNT : col, W: w});
    if (!ui.wait && !small && past > .5 && !ui.laps && !ui.near && !ui.dock) { const p = M.seen(s.u, c.T / 2, gap); pen.text(g, `${num(abs(p.y))} km ${p.y > 0 ? '높아요' : '낮아요'}`, X(p.x), Y(p.y) + (p.y > 0 ? 24 : -22), 15, {c: HIGH, w: 600}); }
    if (n > 1 && !ui.wait) for (let i = 1; i <= n; i++) if (past >= i - .01 && !(abs(-gap + c.gain * i) < 20)) { const x = X(-gap + c.gain * i); pen.dot(g, x, y0, small ? 3.4 : 5.6, col); pen.text(g, `${i}바퀴`, x, y0 - (small ? 14 : 22), small ? 13 : 15, {c: col, w: 600}); }
    if (ui.wait) { pen.chip(g, `${sg(s.u)} m/s`, Q[0], y0 - (small ? 26 : 46), fs, {c: BURNT, W: w}); }
  };
  /* 떠난 자리에 먼저 돌아온 우주선과 아직 오는 중인 쌍둥이 */
  const race = (g, w, h, m) => {
    const {s, small, A, fs} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 24), W = x1 - x0, y0 = A.y0 + (small ? 0 : 6), H = h - y0 - (small ? 8 : 26), c = CH(s), px = small ? 13 : 16, t = still ? 5 : m.t % 9, f = clamp(t / 3, 0, 1), y1 = y0 + H * .44;
    /* 위: 두 시계 막대. 끝의 90분 뒤만 크게 */
    card(g, x0, y0, W, H * .42); const l = x0 + (small ? 58 : 110), r = x1 - (small ? 50 : 96), a = 90.6, X = v => mix(l, r, (v - a) / (93 - a));
    [['우주선', c.T / 60, MORE], ['쌍둥이', T0 / 60, GREY]].forEach(([n, T, cc], i) => { const Y = y0 + H * .42 * (.33 + i * .36), e = mix(a, T, f), b = small ? 13 : 24; pen.text(g, n, x0 + (small ? 9 : 20), Y, px, {al: 'left', halo: 0, w: 600, c: cc}); pen.box(g, l, Y - b / 2, X(e) - l, b, 3, cc); g.fillStyle = '#fff'; g.save(); g.translate(l + (small ? 10 : 20), Y); g.transform(1, 0, -.4, 1, 0, 0); g.fillRect(0, -b / 2 - 1, 3, b + 2); g.fillRect(6, -b / 2 - 1, 3, b + 2); g.restore(); if (f >= 1) pen.text(g, `${num(T, 1)}분`, X(T) + (small ? 5 : 10), Y, px + (small ? 0 : 2), {al: 'left', halo: 0, w: 600, c: cc}); });
    if (f >= 1) { const Y = y0 + H * .42 * .33, b = small ? 13 : 24; pen.line(g, [[X(c.T / 60), Y + b * .6], [X(c.T / 60), Y + H * .42 * .36 + b * .7]], TIME, 1.8, [4, 4]); const y2 = Y + H * .42 * .36; pen.box(g, X(c.T / 60), y2 - b / 2, X(T0 / 60) - X(c.T / 60), b, 2, TIME); pen.text(g, small ? `${num(c.dt, 1)}초` : `${num(c.dt, 1)}초 더`, (X(c.T / 60) + X(T0 / 60)) / 2, y2, small ? 13 : 17, {halo: 0, w: 600, c: '#fff'}); }
    /* 아래: 떠난 자리 근처의 길(가로로 편 모습) */
    const gy = y1 + (y0 + H - y1) * .56, xp = x1 - (small ? 46 : 110), kk = (xp - x0 - (small ? 34 : 70)) / 495; pen.line(g, [[x0, gy], [x1, gy]], 'rgba(90,104,116,.75)', small ? 1.8 : 2.6, [7, 6]); pen.line(g, [[xp, gy - (small ? 32 : 60)], [xp, gy + (small ? 32 : 58)]], C.ink, small ? 2 : 3); pen.chip(g, '떠난 자리', xp, gy + (small ? 40 : 76), fs, {W: w});
    const z = clamp((t - 3) / 1, 0, 1), go = clamp((t - 5.4) / 2.4, 0, 1), X2 = xp - 495 * kk * (1 - (still ? 0 : go)); if (f < 1) { const v = (1 - f) * W * 1.2; craft(g, xp - v, gy, small ? 7 : 13, 0); if (xp - 495 * kk - v > x0) craft(g, xp - 495 * kk - v, gy, small ? 7 : 13, 0, {c: '#8b97a2'}); } else { craft(g, xp, gy, small ? 7 : 13, 0); craft(g, X2, gy, small ? 7 : 13, 0, {c: '#8b97a2'}); if (z > 0) { const y = gy - (small ? 22 : 42); pen.span(g, xp - 495 * kk, y, xp - (small ? 2 : 3), y, MORE, small ? 2.2 : 3.6, small ? 4 : 7); pen.chip(g, small ? '495 km' : '7.67 km/s × 64.6초 ≈ 495 km', xp - 495 * kk / 2, y, fs, {c: MORE, W: w}); } pen.chip(g, '쌍둥이', X2, gy + (small ? 22 : 40), fs, {c: C.soft, W: w}); }
  };
  Flow.add('G1-11', {parts: [lift, chaseLab]});
})();
