/* III1-06 여러 매질의 굴절: 겹쳐 놓은 투명한 판을 지나는 레이저, 위에서 본 물결 탱크. 계산은 III1-06-model.js
   경계가 나란하면 n sin θ 가 끝까지 그대로라서 마지막 각은 처음과 끝 매질만 정한다. 각만 재도 파장과 빠르기의 비를 안다 */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still} = Flow, M = window.III1_06;
  const {min, max, abs, round, PI, sin, cos, tan, hypot, atan2, ceil, floor, sqrt} = Math, RAD = PI / 180, TAU = PI * 2;
  const {sinD, cosD} = M, deg = v => num(v) + '°';
  const IN = C.blue, MID = C.plum, LAST = '#8a5a12', OUT = C.orange, OUTT = C.orangeT, KEEP = '#3f5468', RAY = '#1c9a55';
  const arc = (g, x, y, r, a, b, c, w = 3) => { g.beginPath(); g.arc(x, y, r, min(a, b), max(a, b)); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.stroke(); };
  const halo = (g, p, c, w, dash) => { pen.line(g, p, 'rgba(255,255,255,.85)', w + 3.5); pen.line(g, p, c, w, dash); };

  /* ── 1. 겹친 판을 지나는 빛 ── */
  /* 판의 빛깔: [연한, 진한, 테두리]. 굴절률이 클수록 진하다 */
  const HUE = {mid: [[246, 236, 247], [214, 176, 216], '#a878ab'], last: [[252, 244, 226], [236, 205, 148], '#bb9450'], a: [[234, 242, 250], [168, 200, 228], '#7f9fc0'], b: [[246, 236, 247], [214, 176, 216], '#a878ab'], c: [[252, 244, 226], [236, 205, 148], '#bb9450'], flat: [[238, 243, 247], [214, 224, 232], '#8fa3b3']};
  const plate = (g, x, y, w, h, n, hue, small, lift) => {
    const [a, b, e] = HUE[hue], k = clamp((n - 1) / 1.3, 0, 1), c = q => `rgb(${a.map((v, i) => round(mix(v, b[i], clamp(k + q, 0, 1)))).join()})`, r = small ? 5 : 9;
    if (lift) { g.save(); g.shadowColor = 'rgba(30,50,70,.35)'; g.shadowBlur = 16; g.shadowOffsetY = 5; pen.box(g, x, y, w, h, r, '#fff'); g.restore(); }
    g.save();
    g.beginPath(); g.roundRect(x, y + 1, w, h - 2, r); g.clip();
    pen.fade(g, x, y, w, h, c(0), c(.16));
    for (const [u, z] of [[.8, .05], [.88, .018]]) pen.area(g, [[x + w * u + 40, y], [x + w * (u + z) + 40, y], [x + w * (u + z) - 20, y + h], [x + w * u - 20, y + h]], 'rgba(255,255,255,.4)');
    pen.box(g, x, y, w, small ? 3 : 5, 0, 'rgba(255,255,255,.85)');
    g.restore();
    g.beginPath(); g.roundRect(x, y + 1, w, h - 2, r); g.strokeStyle = e; g.lineWidth = small ? 1.4 : 2; g.stroke();
  };
  const laser = (g, x, y, a, z) => {
    g.save();
    g.translate(x, y);
    g.rotate(-PI / 2 - a * RAD);
    pen.box(g, 3, -10 * z + 4, 62 * z, 20 * z, 6 * z, 'rgba(30,40,55,.16)');
    pen.box(g, 0, -10 * z, 62 * z, 20 * z, 6 * z, '#4a5763');
    pen.box(g, 0, -10 * z, 9 * z, 20 * z, 3 * z, '#2f3b46');
    pen.box(g, 20 * z, -6.4 * z, 34 * z, 4.4 * z, 2 * z, '#74838f');
    pen.box(g, -3 * z, -3.4 * z, 5 * z, 6.8 * z, 1.5 * z, RAY);
    g.restore();
  };
  /* 빛줄기와 그 위를 달리는 밝은 점. 굴절률이 큰 판에서 천천히 간다 */
  const beam = (g, P, ns, t, z, soft) => {
    if (soft) { pen.line(g, P, 'rgba(28,154,85,.3)', 3 * z, [7 * z, 6 * z]); return; }
    pen.line(g, P, 'rgba(28,154,85,.2)', 13 * z);
    pen.line(g, P, RAY, 4.6 * z);
    const G = .5;
    let T = 0;
    const seg = P.slice(1).map((p, i) => { const l = hypot(p[0] - P[i][0], p[1] - P[i][1]), d = l * ns[i] / (92 * z), q = [T, T + d]; T += d; return q; });
    for (let u = (t || 0) % G; u < T; u += G) { const i = seg.findIndex(q => u < q[1]), f = (u - seg[i][0]) / (seg[i][1] - seg[i][0]); pen.dot(g, mix(P[i][0], P[i + 1][0], f), mix(P[i][1], P[i + 1][1], f), 2.4 * z, '#fff'); }
  };
  const keep = s => sinD(s.a), tm = s => M.layers([1, s.nm], s.a)[1], tl = s => M.layers([1, s.nm, s.nl], s.a)[2];
  const BRICK = [1.5, 1.2, 1.8], ABC = [1, sinD(50) / sinD(35), sinD(50) / sinD(42)];
  /* 층마다의 위아래 자리와 굴절률 */
  const stack = m => {
    const {w, h, A, small, ui, s, mem} = m, W = w - A.x0, y0 = small ? 0 : A.y0 - 8, H = h - y0, base = h - (small ? 9 : 16), x = A.x0 + (small ? 8 : 20), R = w - (small ? 8 : 26);
    let L;
    if (ui.stack) {
      const a = y0 + H * .25, k = (h - H * .2 - a) / 3;
      L = [{n: 1, y: y0, z: a, air: 1}, ...(mem.ord || [0, 1, 2]).map((b, i) => ({n: BRICK[b], y: a + i * k, z: a + (i + 1) * k, hue: 'abc'[b], id: b, name: `굴절률 ${num(BRICK[b], 1)}`})), {n: 1, y: a + 3 * k, z: h, air: 1}];
    } else if (ui.abc) {
      const a = y0 + (small ? 8 : 16), k = (base - a) / 3;
      L = ABC.map((n, i) => ({n, y: a + i * k, z: a + (i + 1) * k, hue: 'flat', name: '매질 ' + 'ABC'[i]}));
    } else {
      const a = y0 + H * (small ? .31 : .3), k = (base - a) / 2;
      L = [{n: 1, y: y0, z: a, air: 1, name: '공기 1.00'}, {n: s.nm, y: a, z: a + k, hue: 'mid', name: `가운데 층 ${num(s.nm, 2)}`}, {n: s.nl, y: a + k, z: base, hue: 'last', name: s.nl < 1.005 ? '다시 공기 1.00' : `아래 층 ${num(s.nl, 2)}`, air: s.nl < 1.005}];
    }
    return {L, x, R, W, x1: A.x0 + W * (ui.rect ? .27 : ui.stack ? .3 : .33), y0};
  };
  /* 빛의 길: 첫 경계의 자리 x1 에서 위아래로 */
  const path = (q, a, ns) => {
    const L = q.L, th = M.layers(ns || L.map(l => l.n), a), top = L[0], P = [[q.x1 - (top.z - top.y) * tan(a * RAD), top.y], [q.x1, top.z]];
    let x = q.x1;
    for (let i = 1; i < L.length; i++) { x += (L[i].z - L[i].y) * tan(th[i] * RAD); P.push([x, L[i].z]); }
    return {th, P};
  };
  const light = {
    k: '빛', nick: '여러 층의 빛', s: {a: 55, nm: 1.5, nl: 1.2}, b: {a: 55, nm: 1.5, nl: 1.2}, act: 'nm', cols: '1.05fr 1.1fr 1.05fr 1.2fr',
    n: {
      a: {i: 1, at: [0, 0], n: '공기에서 입사각', min: 0, max: 70, step: 1, c: IN, fmt: deg, tag: () => ''},
      nm: {i: 1, at: [0, 1], n: '가운데 층의 굴절률', d: 2, min: 1, max: 2.5, step: .01, x0: 1, c: MID, tag: () => ''},
      K: {at: [1, 0], n: '공기에서 n × sin θ', d: 2, c: KEEP, f: keep, hi: () => 1.05, e: s => `1.00 × sin ${tint(IN, deg(s.a))}`},
      tm: {at: [1, 1], n: '가운데 층의 각', c: MID, f: tm, fmt: deg, hi: () => 75, tag: () => '', e: s => `sin ${tint(MID, deg(tm(s)))} = ${num(keep(s), 2)} ÷ ${num(s.nm, 2)}`},
      nl: {i: 1, at: [2, 1], n: '아래 층의 굴절률', d: 2, min: 1, max: 2.5, step: .01, x0: 1, c: LAST, tag: () => ''},
      tl: {at: [3, .5], n: '아래 층의 각', c: OUT, t: OUTT, f: tl, fmt: deg, hi: () => 75, tag: (s, b) => (abs(s.nm - b.nm) > .004 && abs(tl(s) - tl(b)) < .05 ? '그대로' : ''), e: s => `sin ${tint(OUTT, deg(tl(s)))} = ${tint(KEEP, num(keep(s), 2))} ÷ ${tint(LAST, num(s.nl, 2))}`},
    },
    l: [['a', 'K'], ['a', 'tm'], ['nm', 'tm', '여기서 끝나요'], ['K', 'tl', '경계를 지나도 그대로'], ['nl', 'tl']],
    enter(m, st) { const q = m.mem; q.t = q.t || 0; q.ord = [0, 1, 2]; q.n = 0; q.at = {}; q.drag = null; q.dy = 0; },
    steps: [
      {
        k: '예상', h: '가운데 층만 바꾸면<br>아래 층의 각도 바뀔까요?', p: '레이저가 공기에서 투명한 판 두 장으로 들어가요. 가운데 판의 굴절률을 1.5에서 2.2로 높일 거예요.',
        s: {a: 55, nm: 1.5, nl: 1.2}, show: [], fix: 1, ui: {ang: 1}, ask: ['43°보다 커진다', '43°보다 작아진다', '43° 그대로다'], ok: 2,
        a: {
          h: '가운데의 빛만 더 꺾이고<br>아래 층은 43° 그대로예요', show: ['tm', 'tl'], s: {nm: 2.2}, ui: {ang: 1, ghost: 1},
          p: ['가운데에서 더 꺾인 만큼 다음 경계에서 도로 펴져요. 빛은 옆으로 조금 옮겨 갔을 뿐 나란히 가요.', '가운데에서 더 꺾인 만큼 다음 경계에서 도로 펴져요. 빛은 옆으로 조금 옮겨 갔을 뿐 나란히 가요.', '맞아요. 가운데에서 더 꺾인 만큼 다음 경계에서 도로 펴져요. 빛은 옆으로 조금 옮겨 갔을 뿐이에요.'],
        },
      },
      {
        k: 'n × sin θ', h: '세 층의 직사각형은<br>넓이가 모두 같아요', p: '가로는 굴절률, 세로는 sin θ예요. 경계마다 n₁ sin θ₁ = n₂ sin θ₂이고 경계가 나란하니 <b>n × sin θ는 끝까지 0.82</b>예요.',
        s: {a: 55, nm: 1.5, nl: 1.2}, show: ['K', 'tm', 'tl'], lit: ['K', 'tm', 'tl'], ui: {ang: 1, rect: 1},
      },
      {
        k: '순서', h: '법선과 이루는 각이<br>작은 층일수록 굴절률이 커요', p: '넓이가 같으니 넓적할수록 낮아요. 33°인 가운데 층의 굴절률이 가장 크고, 빛도 거기서 가장 느려요. 지나간 순서와는 상관없어요.',
        s: {a: 55, nm: 1.5, nl: 1.2}, show: ['K', 'tm', 'tl'], lit: ['nm', 'nl', 'tm', 'tl'], ui: {ang: 1, rect: 1, rank: 1},
      },
      {
        k: '처음과 끝', h: '아래 층의 각은<br>처음과 끝이 정해요', p: '1.00 × sin 55° = 1.20 × sin 43°. 가운데 층은 이 식에 나오지 않아요. 노선에서도 가운데 층은 아래 층의 각까지 이어지지 않아요.',
        s: {a: 55, nm: 1.5, nl: 1.2}, lit: ['a', 'K', 'nl', 'tl'], ui: {ang: 1, ends: 1},
      },
      {
        k: '쌓기', h: '판의 순서를 바꿔 가며<br>나오는 빛을 살펴보세요', p: '이번에는 판 세 장을 지나 다시 공기로 나와요. 판을 위아래로 끌거나 눌러서 순서를 두 번 바꿔 보세요.',
        s: {a: 55, nm: 1.5, nl: 1.2}, show: [], lit: [], fix: 1, ui: {stack: 1, dir: 1}, need: m => m.mem.n > 1,
        a: {h: '어떻게 쌓아도 들어온<br>방향과 나란히 나와요', p: '처음과 끝이 같은 공기라서 나오는 각도 55°예요. 옆으로 밀릴 뿐이지요. 판의 굴절률이나 두께를 바꿔도 밀린 거리만 달라져요.', show: [], ui: {stack: 1, dir: 1, par: 1}},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (!s.a ? '곧게 들어가면<br>몇 층을 지나도 곧게 가요' : s.nl < 1.005 ? '다시 공기로 나오면<br>들어온 각과 똑같아요' : `${deg(s.a)}로 들어온 빛이<br>아래 층에서 ${deg(tl(s))}로 가요`),
        p: '레이저를 끌거나 두 층의 굴절률을 바꿔 보세요. 가운데 층을 아무리 바꿔도 아래 층의 각은 그대로예요.', ui: {k: 1, ang: 1, ghost: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '세 매질의 굴절률을<br>큰 것부터 늘어놓아 보세요', p: '경계가 나란한 세 매질 A, B, C를 빛이 차례로 지나요. 법선과 이루는 각은 A 50°, B 35°, C 42°예요.',
            s: {a: 55, nm: 1.5, nl: 1.2}, show: [], fix: 1, lit: [], keep: 1, ui: {abc: 1, ang: 1}, ask: ['A > C > B', 'A > B > C', 'B > C > A'], ok: 2, after: {rel: 1},
            yes: '맞았어요. 각이 작을수록<br>굴절률이 커요', yp: 'n × sin θ가 모두 같으니 35°인 B가 가장 크고 50°인 A가 가장 작아요. 빛의 빠르기는 거꾸로 A에서 가장 빨라요.',
            why: ['각이 큰 매질이 굴절률도 크다고 보았어요. n × sin θ가 같다는 데서 다시 생각해 보세요.', '빛이 지나간 순서예요. 지나간 순서와 굴절률의 순서는 아무 관계가 없어요.', ''],
          },
          {
            h: '아래 층에서 빛이<br>30°로 가게 맞춰 보세요', p: '공기에서 55°로 들어와요. sin 55°는 0.82, sin 30°는 0.50이에요. 두 막대 가운데 필요한 것을 움직여 보세요.',
            s: {a: 55, nm: 1.5, nl: 1.2}, show: ['K'], fix: ['a'], ui: {ang: 1, blind: 1}, btn: '빛 보내기', ok: m => abs(tl(m.s) - 30) < .6, after: {blind: 0},
            yes: '맞았어요. 아래 층의<br>굴절률만 맞추면 돼요', yp: '1.00 × sin 55° = n × sin 30°에서 n은 약 1.64예요. 가운데 층은 어떤 값이라도 괜찮아요.',
            no: m => (abs(m.s.nl - 1.2) < .005 && abs(m.s.nm - 1.5) > .005 ? '가운데 층만 바꿨더니 아래 층의 각은 그대로 43°예요.' : `지금은 ${deg(tl(m.s))}로 가요. 0.82 ÷ n이 0.50이 되어야 해요.`),
          },
        ],
      },
    ],
    knobs(m) {
      const q = stack(m), {small, ui} = m;
      if (ui.stack) return q.L.slice(1, 4).map(l => ({id: 'p' + l.id, x: (q.x + q.R) / 2, y: (l.y + l.z) / 2, w: (q.R - q.x) / 2, h: (l.z - l.y) / 2}));
      if (!ui.k) return [];
      const p = gun(m, q);
      return [{id: 'gun', x: p[2], y: p[3], r: small ? 36 : 44}];
    },
    grab(m, id, p) { if (id[0] === 'p') { m.mem.drag = +id[1]; m.mem.moved = 0; m.mem.dy = 0; m.mem.gy = p[1]; } },
    pull(m, id, x, y) {
      const q = stack(m);
      if (id === 'gun') { m.set({a: clamp(round(atan2(q.x1 - x, max(1, q.L[0].z - y)) / RAD), 0, 70)}, 'a'); return; }
      const b = +id[1], o = m.mem.ord, i = o.indexOf(b), l = q.L[i + 1], H = l.z - l.y, d = y - (l.y + l.z) / 2;
      m.mem.dy = clamp(d, -H * i - 8, H * (2 - i) + 8);
      if (abs(d) > 6) m.mem.moved = 1;
      const j = d > H * .55 && i < 2 ? i + 1 : d < -H * .55 && i > 0 ? i - 1 : i;
      if (j !== i) { [o[i], o[j]] = [o[j], o[i]]; m.mem.n++; m.mem.dy = d - (j - i) * H; }
    },
    drop(m, id) {
      const q = m.mem;
      if (id[0] !== 'p') return;
      if (!q.moved) { const o = q.ord, i = o.indexOf(+id[1]), j = i < 2 ? i + 1 : i - 1; [o[i], o[j]] = [o[j], o[i]]; q.n++; }
      q.drag = null;
      q.dy = 0;
    },
    tick(m, e) { m.mem.t = (m.mem.t || 0) + e; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, q = stack(m), {L, x, R} = q, z = small ? .62 : 1, T = m.mem.t || 0, a = ui.stack ? 55 : ui.abc ? 50 : s.a, base = path(q, a), {th, P} = base, wd = R - x;
      pen.fade(g, 0, 0, w, h, '#fbfcfd', '#f1f5f8');
      if (!ui.stack && !L.at(-1).air) { pen.box(g, A.x0, L.at(-1).z, w - A.x0, h - L.at(-1).z, 0, '#d9cdb8'); pen.box(g, A.x0, L.at(-1).z, w - A.x0, 2, 0, '#c2b295'); }
      L.forEach(l => { if (!l.air && l.id !== m.mem.drag) plate(g, x, l.y, wd, l.z - l.y, l.n, l.hue, small); });
      const dr = ui.stack && m.mem.drag != null ? L.find(l => l.id === m.mem.drag) : null;
      if (dr) plate(g, x, dr.y + (m.mem.dy || 0), wd, dr.z - dr.y, dr.n, dr.hue, small, 1);
      /* 이름표: 오른쪽 아래 */
      L.forEach((l, i) => {
        if (!l.name || (ui.rect && small)) return;
        const y = (l === dr ? m.mem.dy || 0 : 0) + (i === 0 && l.air ? l.z - (small ? 13 : 20) : l.y + (small ? 15 : 24)), X = ui.stack ? x + (small ? 9 : 16) : R - (small ? 8 : 16);
        pen.text(g, l.name, X, y, fs, {al: ui.stack ? 'left' : 'right', c: l.air ? C.soft : {mid: '#7c2f73', last: '#7a4d0c', a: '#2f5f8f', b: '#7c2f73', c: '#7a4d0c', flat: '#3f5468'}[l.hue], w: 500, halo: 0});
      });
      if (ui.stack) for (const l of L.slice(1, 4)) { const y = (l.y + l.z) / 2 + (l === dr ? m.mem.dy || 0 : 0), X = R - (small ? 18 : 34); for (const d of [-1, 0, 1]) pen.line(g, [[X - (small ? 6 : 10), y + d * (small ? 4 : 6)], [X + (small ? 6 : 10), y + d * (small ? 4 : 6)]], 'rgba(60,70,85,.5)', small ? 2 : 3); }
      const ns = L.map(l => l.n);
      if (!ui.abc) { const p = gun(m, q); P[0] = [p[0], p[1]]; }
      /* 처음 길과 견주기 */
      if (ui.ghost && s.a === m.b.a && (s.nm !== m.b.nm || s.nl !== m.b.nl)) beam(g, path(q, m.b.a, [1, m.b.nm, m.b.nl]).P, ns, 0, z, 1);
      if (ui.dir && ui.par) { const k = (h - L[0].z) * tan(a * RAD); pen.line(g, [P[1], [P[1][0] + k, h]], 'rgba(63,84,104,.75)', small ? 1.8 : 2.6, [8, 6]); }
      /* 법선 */
      for (let i = 1; i < P.length - 1; i++) { const d = min((L[i].z - L[i].y) * .62, (L[i - 1].z - L[i - 1].y) * .62, small ? 48 : 92); if (ui.stack && i > 1 && (i < 4 || dr)) continue; pen.line(g, [[P[i][0], P[i][1] - d], [P[i][0], P[i][1] + d]], '#6b7f8f', small ? 1.3 : 1.7, [6, 5]); }
      if (ui.blind) {
        const cut = P.slice(0, 3);
        beam(g, cut, ns, T, z);
        pen.text(g, '?', P[2][0] + (small ? 34 : 70), (L[2].y + L[2].z) / 2 + 4, small ? 34 : 64, {c: '#a07a3c', w: 600, halo: 0});
      } else if (dr) beam(g, P.slice(0, 2), ns, T, z);
      else beam(g, P, ns, T, z);
      if (!ui.abc) { const p = gun(m, q); laser(g, p[0], p[1], a, z); }
      /* 각 */
      const ang = (i, up, c, t) => {
        const p = P[i], v = up ? th[i - 1] : th[i], r = small ? 19 : 36, k = max(20, v) / 2, d = r + (small ? 15 : 24), sg = up ? -1 : 1;
        if (v < 1) return;
        arc(g, p[0], p[1], r, up ? -PI / 2 - v * RAD : PI / 2 - v * RAD, up ? -PI / 2 : PI / 2, c, small ? 3.5 : 5);
        pen.chip(g, deg(v), p[0] + sg * sinD(k) * d + (up ? 0 : small ? 5 : 8), p[1] + sg * cosD(k) * d, fs, {c: t || c, al: up ? 'center' : 'left', W: w});
      };
      if (ui.ang) {
        ang(1, 1, IN);
        ang(1, 0, MID);
        if (!ui.blind) ang(2, 0, OUT, OUTT);
      }
      if (ui.dir) { ang(1, 1, IN); if (!dr) ang(4, 0, OUT, OUTT); }
      if (ui.par && !small) {
        const y = h - 26, k = (y - L[0].z) * tan(a * RAD), x2 = P[4][0] + (y - L[4].y) * tan(a * RAD);
        pen.span(g, x2, y, P[1][0] + k, y, KEEP, 2.4, 6);
        pen.chip(g, '옆으로 밀린 거리', P[1][0] + k + 12, y - 2, 15, {al: 'left', c: KEEP, W: w});
      }
      if (ui.ends) for (const [i, t, c] of [[0, '처음', IN], [2, '끝', OUTT]]) { const l = L[i]; g.beginPath(); g.roundRect(x - 3, l.y + (i ? 3 : small ? 3 : 12), wd + 6, l.z - l.y - (i ? 6 : small ? 6 : 16), 10); g.strokeStyle = c; g.lineWidth = small ? 2.4 : 3.6; g.stroke(); pen.chip(g, t, R - (small ? 6 : 14), i ? l.z - (small ? 18 : 28) : l.y + (small ? 18 : 34), fs, {al: 'right', c}); }
      if (ui.rect) {
        /* 가로 n, 세로 sin θ 인 직사각형 */
        const X = A.x0 + q.W * (small ? .62 : .58), kx = (small ? .2 : .195) * q.W / 1.5, ky = (L[1].z - L[1].y) * (small ? .74 : .78), rank = L.map(l => l.n).sort((p, r) => r - p);
        L.forEach((l, i) => {
          const c = [IN, MID, LAST][i], rw = l.n * kx, rh = sinD(th[i]) * min(ky, (L[0].z - L[0].y) * .92), yb = l.z - (small ? 5 : 11);
          pen.box(g, X, yb - rh, rw, rh, 3, '#fff');
          g.globalAlpha = ui.rank && l.n !== rank[0] ? .16 : .3; pen.box(g, X, yb - rh, rw, rh, 3, c); g.globalAlpha = 1;
          g.strokeStyle = c; g.lineWidth = small ? 1.6 : 2.4; g.strokeRect(X, yb - rh, rw, rh);
          pen.text(g, num(keepOf(s), 2), X + rw / 2, yb - rh / 2 + 1, small ? 13.5 : 18, {c, w: 600, halo: 0});
          if (!small) { pen.text(g, num(l.n, 2), X + rw / 2, yb - rh - 11, 14, {c, w: 600, halo: 4, hc: 'rgba(255,255,255,.95)'}); pen.text(g, num(sinD(th[i]), 2), X - 7, yb - rh / 2, 14, {al: 'right', c, w: 600, halo: 4}); }
          if (ui.rank) pen.chip(g, ['1위', '2위', '3위'][rank.indexOf(l.n)], X + rw + (small ? 5 : 10), yb - rh / 2, fs, {al: 'left', c, W: w});
        });
      }
      if (ui.rel) L.forEach((l, i) => pen.chip(g, i ? `A의 ${num(l.n, 2)}배` : '가장 작아요', R - (small ? 8 : 16), l.y + (small ? 42 : 62), fs, {al: 'right', c: i === 1 ? OUTT : C.soft}));
      if (ui.k) { const p = gun(m, q); pen.knob(g, p[2], p[3], IN, -a * RAD, m.hot || m.hold, small ? 11 : 13); }
    },
  };
  const keepOf = s => sinD(s.a);
  /* 레이저의 입구와 손잡이 자리 */
  function gun(m, q) {
    const a = m.ui.stack ? 55 : m.s.a, z = m.small ? .62 : 1, H = q.L[0].z - q.y0, l = min((H - (m.small ? 4 : 10)) / cosD(a) - 62 * z * .8, m.small ? 74 : 150, (q.x1 - m.A.x0 - 8) / max(.05, sinD(a)) - 62 * z), d = max(m.small ? 22 : 44, l);
    return [q.x1 - sinD(a) * d, q.L[0].z - cosD(a) * d, q.x1 - sinD(a) * (d + 36 * z), q.L[0].z - cosD(a) * (d + 36 * z)];
  }

  /* ── 2. 물결 탱크: 왼쪽이 깊은 곳, 오른쪽이 얕은 곳. 5 Hz, 깊은 곳의 파장 2√3 cm ── */
  const F = 5, L1 = 2 * sqrt(3), V1 = L1 * F, DEEP = C.blue, SHAL = C.plum;
  const wv = s => M.wave(s.a, L1, s.v / V1), lam2 = s => s.v / F;
  const tank = m => {
    const {w, h, A, small, s, ui} = m, x = A.x0 + (small ? 8 : 12), y = small ? 8 : A.y0 + 2, W = w - (small ? 8 : 28) - x, H = h - (small ? 8 : 18) - y - (ui.side ? (small ? 62 : 104) : 0), zoom = ui.tri ? (small ? 1.85 : 1.95) : 1, k = min(W / 31, H / (ui.side ? 11.5 : 14.5)) * zoom, bx = x + W * .5, by = y + H * (ui.tri ? .5 : .54) + (ui.tri ? L1 * k / max(.05, sinD(s.a)) / 2 : 0);
    return {x, y, W, H, k, bx, by, R: ui.tri ? 900 : min(W * .4, (H * .46 - (small ? 8 : 16)) / max(.05, sinD(s.a)) - (small ? 2 : 6)), b: wv(s).th2};
  };
  /* 물결 한쪽: u 는 나아가는 방향, l 은 파장(px), T 는 지난 주기 */
  const ripples = (g, q, u, l, T, sh) => {
    const p = [u[1], -u[0]], far = 1600, n = ceil(700 / l) + 1;
    for (const [off, wd, c] of [[.5, .46, 'rgba(28,98,160,.11)'], [0, .5, 'rgba(255,255,255,.22)'], [0, .3, 'rgba(255,255,255,.26)'], [0, .09, 'rgba(255,255,255,.86)']]) for (let i = -n; i <= n; i++) {
      const s = (i + off + (T % 1)) * l, X = q.bx + u[0] * s, Y = q.by + u[1] * s;
      pen.line(g, [[X - p[0] * far, Y - p[1] * far], [X + p[0] * far, Y + p[1] * far]], c, wd * l, [1e5]);
    }
  };
  const cork = (g, x, y, z, ph) => {
    const s = z * (1 + .14 * ph);
    g.beginPath(); g.ellipse(x + 3 * z, y + 5 * z, 12 * z, 9 * z, 0, 0, 7); g.fillStyle = 'rgba(20,60,95,.22)'; g.fill();
    pen.dot(g, x, y, 12 * s, '#a86f3a');
    pen.dot(g, x, y - z, 10.4 * s, '#d9a066');
    for (const [a, b] of [[-3, -4], [4, 1], [-1, 4], [5, -5]]) pen.dot(g, x + a * s, y + b * s, 1.2 * s, '#a86f3a');
  };
  /* sin i 와 sin r 의 그래프 */
  const sinPic = (g, w, h, m) => {
    const x0 = 9, y0 = h - 20, X = v => x0 + (w - x0 - 10) * v, Y = v => y0 - (y0 - 8) * v, s = m.s, k = s.v / V1;
    pen.line(g, [[x0, 5], [x0, y0], [w - 6, y0]], C.line, 1.6);
    if (m.b.v !== s.v) pen.line(g, [[X(0), Y(0)], [X(1), Y(m.b.v / V1)]], '#c3cdd5', 2.2);
    pen.line(g, [[X(0), Y(0)], [X(1), Y(k)]], OUT, 3);
    pen.line(g, [[X(sinD(s.a)), y0], [X(sinD(s.a)), Y(sinD(s.a) * k)]], DEEP, 1.4, [3, 3]);
    pen.dot(g, X(sinD(s.a)), Y(sinD(s.a) * k), 7, '#fff');
    pen.dot(g, X(sinD(s.a)), Y(sinD(s.a) * k), 5.2, OUT);
    if (w > 120) pen.text(g, '가로 sin θ₁, 세로 sin θ₂', w - 7, h - 8, 13, {al: 'right', c: C.soft, halo: 0});
  };
  const water = {
    k: '물결', nick: '물결의 굴절', s: {a: 60, v: 10, hide: 0}, b: {a: 60, v: 10}, act: 'v', cols: '1.05fr 1.15fr 1.7fr',
    n: {
      a: {i: 1, at: [0, 0], n: '깊은 곳의 입사각', min: 0, max: 80, step: 1, c: DEEP, fmt: deg, tag: () => ''},
      v: {i: 1, at: [0, 1], n: '얕은 곳의 빠르기', u: 'cm/s', min: 5, max: 17, step: .1, x0: 5, c: SHAL, fmt: (v, s) => (s.hide ? '?' : num(v, 1)), tag: s => (s.hide ? '' : `깊은 곳의 ${num(s.v / V1, 2)}배`)},
      L: {at: [1, 1], n: '얕은 곳의 파장', u: 'cm', d: 1, c: SHAL, f: lam2, e: s => `${tint(SHAL, num(s.v, 1) + ' cm/s')} ÷ 5 Hz`, tag: () => ''},
      b: {at: [2, .5], n: '굴절각', c: OUT, t: OUTT, f: s => wv(s).th2, fmt: deg, tag: () => '', pic: sinPic, e: s => `sin ${tint(OUTT, deg(wv(s).th2))} = sin ${tint(DEEP, deg(s.a))} × ${tint(SHAL, num(lam2(s), 1))} ÷ 3.46`},
    },
    l: [['v', 'L', '진동수는 그대로'], ['a', 'b', '비스듬할수록 많이 꺾여요'], ['L', 'b', '파장의 비만큼']],
    enter(m, st) { m.mem.t = m.mem.t || 0; m.s.hide = st.ui && st.ui.hide ? 1 : 0; },
    steps: [
      {
        k: '예상', h: '마루 사이의 간격이<br>왼쪽과 오른쪽이 달라요', p: '위에서 내려다본 물결 탱크예요. 하얀 줄이 물결의 마루예요. 어느 쪽 물이 더 얕을까요?',
        s: {a: 60, v: 10}, show: [], ui: {lam: 1}, ask: ['왼쪽', '오른쪽', '깊이는 같다'], ok: 1,
        a: {
          h: '간격이 좁은<br>오른쪽이 더 얕아요', show: ['L'], ui: {lam: 1, side: 1, name: 1},
          p: ['물결은 얕은 곳에서 느려져요. 느린 곳에서는 뒤따라온 마루가 바짝 붙어 간격이 좁아져요.', '맞아요. 물결은 얕은 곳에서 느려져요. 느린 곳에서는 뒤따라온 마루가 바짝 붙어 간격이 좁아져요.', '깊이가 같다면 물결의 빠르기도 간격도 같아야 해요. 얕은 곳에서는 물결이 느려져 간격이 좁아져요.'],
        },
      },
      {
        k: '박자', h: '두 곳의 코르크는<br>같은 박자로 오르내려요', p: '박자는 물을 흔드는 막대가 정해요. 여기서는 1초에 5번이에요. 같은 0.2초 동안 느린 곳에서는 덜 나아가서 파장이 짧아요. 10배 느리게 보여 줘요.',
        s: {a: 60, v: 10}, show: ['L'], lit: ['v', 'L'], ui: {cork: 1, name: 1},
      },
      {
        k: '각', h: '마루와 경계가 이루는 각이<br>60°에서 30°로 줄어요', p: '마루는 나아가는 방향에 수직이에요. 그래서 <b>마루와 경계가 이루는 각</b>이 곧 입사각과 굴절각이에요. 90°에서 뺀 각이 아니에요.',
        s: {a: 60, v: 10}, show: ['L', 'b'], lit: ['a', 'b'], ui: {ang: 1, stop: 1, name: 1},
      },
      {
        k: '비', h: '각만 재도 파장과<br>빠르기의 비를 알 수 있어요', p: '두 삼각형이 경계 위 4 cm를 함께 써요. 그래서 sin 60° : sin 30° = 3.46 cm : 2 cm = √3 : 1이고, 빠르기의 비도 똑같아요. 3.46은 2√3이에요.',
        s: {a: 60, v: 10}, lit: ['a', 'L', 'b'], ui: {tri: 1, stop: 1, name: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (!s.a ? '곧게 들어가면 꺾이지 않고<br>간격만 좁아져요' : `파장이 ${num(lam2(s) / L1, 2)}배가 되고<br>${deg(s.a)}가 ${deg(wv(s).th2)}로 꺾여요`),
        p: '막대를 끌거나 얕은 곳의 빠르기를 바꿔 보세요. 간격이 좁은 쪽이 얕은 곳, 느린 곳, 각이 작은 곳이에요. sin θ₁과 sin θ₂의 그래프는 원점을 지나는 곧은 선이에요.', ui: {k: 1, lam: 1, ang: 1, name: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '얕은 곳의 굴절각은<br>몇 도일까요?', p: '얕은 곳에서 마루와 경계가 이루는 각을 재니 35°예요.',
            s: {a: 50, v: 13}, show: [], fix: 1, lit: ['b'], keep: 1, ui: {crest: 1, stop: 1, name: 1, hide: 1}, ask: ['35°', '55°', '알 수 없다'], ok: 0, after: {ang: 1}, then: m => { m.show = ['b']; },
            yes: '맞았어요. 마루와 경계의 각이<br>곧 굴절각이에요', yp: '마루는 진행 방향에, 경계는 법선에 수직이에요. 두 줄이 똑같이 90°씩 돌았으니 사이의 각도 같아요.',
            why: ['', '90°에서 뺐어요. 그건 진행 방향과 경계가 이루는 각이에요. 굴절각은 법선에서부터 재요.', '마루는 언제나 진행 방향에 수직이에요. 진행 방향을 그려 보세요.'],
          },
          {
            h: '그림의 각만 보고<br>빠르기를 견줘 보세요', p: '깊은 곳의 입사각은 45°, 얕은 곳의 굴절각은 30°예요. 얕은 곳의 빠르기는 깊은 곳의 몇 배일까요? sin 45°는 0.71, sin 30°는 0.50이에요.',
            s: {a: 45, v: 12.25}, show: [], fix: 1, lit: ['a', 'v'], ui: {ang: 1, name: 1, hide: 1}, ask: ['0.71배', '0.67배', '1.41배'], ok: 0, then: m => { m.s.hide = 0; }, after: {lam: 1},
            yes: '맞았어요. sin의 비가 곧<br>빠르기의 비예요', yp: 'sin 30° ÷ sin 45° = 0.50 ÷ 0.71 ≈ 0.71이에요. 파장도 똑같이 0.71배예요.',
            why: ['', '각도끼리 나눴어요. 비가 같은 것은 각이 아니라 각의 sin이에요.', '거꾸로 나눴어요. 얕은 곳이 깊은 곳보다 빨라질 수는 없어요.'],
          },
          {
            h: '선이 끝나는 곳의<br>sin i는 얼마일까요?', p: '물결이 이번에는 얕은 곳에서 깊은 곳으로 나가요. 기울기가 1.25인 선이 sin r = 1에서 끝나요. 이때의 입사각이 임계각이에요.',
            s: {a: 60, v: 10}, show: [], fix: 1, lit: [], keep: 1, ui: {graph: 1}, ask: ['0.8', '1.25', '0.25'], ok: 0, after: {crit: 1},
            yes: '맞았어요.<br>1 ÷ 1.25 = 0.8이에요', yp: '임계각은 약 53°예요. 이보다 크게 들어가면 굴절한 물결이 없고 모두 되돌아와요. 빛에서도 똑같아서 기울기는 n₁ ÷ n₂예요.',
            why: ['', '이건 선의 기울기예요. sin은 1보다 클 수 없어요.', '기울기에서 1을 뺐어요. 1.25 × sin i가 1이 되는 값을 찾아보세요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const q = tank(m); return [{id: 'bar', x: q.bx - cosD(m.s.a) * q.R, y: q.by + sinD(m.s.a) * q.R, r: 46}]; },
    pull(m, id, x, y) { const q = tank(m); m.set({a: clamp(round(atan2(y - q.by, max(1, q.bx - x)) / RAD), 0, 80)}, 'a'); },
    tick(m, e) { const q = m.mem; if (m.ui.stop) q.t = abs(q.t - round(q.t)) < .02 ? round(q.t) : q.t + (round(q.t + .49) - q.t) * min(1, e * 5); else q.t = (q.t || 0) + e * .5; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m;
      if (ui.graph) return graph(g, w, h, m);
      const q = tank(m), {x, y, W, H, k, bx, by, R, b} = q, T = m.mem.t || 0, a = s.a, u1 = [cosD(a), -sinD(a)], u2 = [cosD(b), -sinD(b)], l1 = L1 * k, l2 = lam2(s) * k;
      pen.fade(g, 0, 0, w, h, '#fbfcfd', '#f0f4f7');
      /* 탱크의 틀 */
      const fr = small ? 5 : 9;
      pen.box(g, x - fr + 3, y - fr + 5, W + fr * 2, H + fr * 2, 12, 'rgba(30,50,70,.13)');
      pen.box(g, x - fr, y - fr, W + fr * 2, H + fr * 2, small ? 9 : 14, '#c4ced6');
      pen.box(g, x - 2, y - 2, W + 4, H + 4, small ? 6 : 8, '#8d9ba7');
      g.save();
      g.beginPath(); g.roundRect(x, y, W, H, small ? 5 : 7); g.clip();
      pen.fade(g, x, y, bx - x, H, '#8cc0e4', '#79b1dc');
      pen.fade(g, bx, y, x + W - bx, H, '#c0dff1', '#b2d7ec');
      /* 깊은 곳: 막대보다 앞쪽에만 물결이 있다 */
      const c = [bx - u1[0] * R, by - u1[1] * R], p = [u1[1], -u1[0]], far = 1500;
      g.save();
      g.beginPath(); g.rect(x, y, bx - x, H); g.clip();
      g.beginPath(); g.moveTo(c[0] - p[0] * far, c[1] - p[1] * far); g.lineTo(c[0] + p[0] * far, c[1] + p[1] * far); g.lineTo(c[0] + p[0] * far + u1[0] * far, c[1] + p[1] * far + u1[1] * far); g.lineTo(c[0] - p[0] * far + u1[0] * far, c[1] - p[1] * far + u1[1] * far); g.closePath(); g.clip();
      ripples(g, q, u1, l1, T);
      g.restore();
      g.save();
      g.beginPath(); g.rect(bx, y, x + W - bx, H); g.clip();
      const low = by + (a > .5 ? R / sinD(a) : far);
      g.beginPath(); g.moveTo(bx, y - far); g.lineTo(bx, low); g.lineTo(bx + u2[0] * far, low + u2[1] * far); g.lineTo(bx + far, y - far); g.closePath(); g.clip();
      ripples(g, q, u2, l2, T);
      g.restore();
      /* 얕은 곳에 깔린 유리판의 모서리 */
      pen.line(g, [[bx, y], [bx, y + H]], 'rgba(255,255,255,.85)', small ? 4 : 6);
      pen.line(g, [[bx, y], [bx, y + H]], '#3f6d92', small ? 1.6 : 2.4);
      /* 물을 흔드는 막대 */
      g.save();
      g.translate(...c);
      g.rotate(atan2(p[1], p[0]));
      const bl = min(far, (small ? 190 : 420));
      pen.box(g, -bl, (small ? 1 : 2), bl * 2, small ? 8 : 14, 3, 'rgba(20,50,80,.2)');
      pen.box(g, -bl, -(small ? 4 : 7), bl * 2, small ? 8 : 14, 3, '#4a5763');
      pen.box(g, -bl, -(small ? 2.6 : 4.6), bl * 2, small ? 2 : 4, 2, '#73828f');
      g.restore();
      g.restore();

      if (ui.name) {
        const Y = y + (small ? 15 : 24);
        pen.chip(g, '깊은 곳', x + (small ? 8 : 14), Y, fs, {al: 'left', c: DEEP});
        pen.chip(g, '얕은 곳', x + W - (small ? 8 : 14), Y, fs, {al: 'right', c: SHAL});
      }
      if (ui.lam) {
        /* 마루 사이를 재는 자: 움직이는 마루에 붙여 둔다 */
        const f = T % 1, z = small ? 13 : 24, v = ui.ang ? (small ? 52 : 104) : 0, o1 = [bx + u1[0] * (f - 2) * l1 + u1[1] * v, by + u1[1] * (f - 2) * l1 - u1[0] * v], o2 = [bx + u2[0] * (1 + f) * l2 - u2[1] * v, by + u2[1] * (1 + f) * l2 + u2[0] * v];
        for (const [o, u, l, col, t, d] of [[o1, u1, l1, DEEP, `${num(L1, small ? 1 : 2)} cm`, -1], [o2, u2, l2, SHAL, `${num(lam2(s), small ? 1 : 2)} cm`, 1]]) {
          const e = [o[0] + u[0] * l, o[1] + u[1] * l], n = [-u[1] * d, u[0] * d];
          pen.line(g, [o, e], 'rgba(255,255,255,.9)', small ? 6 : 9);
          pen.span(g, ...o, ...e, col, small ? 3 : 4.5, small ? 6 : 9);
          pen.chip(g, t, (o[0] + e[0]) / 2 + n[0] * z * 1.2 + (d > 0 ? z * .6 : -z * .6), (o[1] + e[1]) / 2 + n[1] * z * (d > 0 ? 1.1 : 1.1), fs, {c: col, al: d > 0 ? 'left' : 'right', W: w});
        }
      }
      if (ui.cork) {
        const P = [bx - u1[0] * 1.5 * l1, by - u1[1] * 1.5 * l1], Q = [bx + u2[0] * 2.5 * l2, by + u2[1] * 2.5 * l2], ph = cos(TAU * (T + .5));
        cork(g, ...P, small ? .8 : 1.5, ph); cork(g, ...Q, small ? .8 : 1.5, ph);
        pen.chip(g, 'P', P[0] - (small ? 17 : 32), P[1], fs, {al: 'right', c: DEEP}); pen.chip(g, 'Q', Q[0] + (small ? 17 : 32), Q[1], fs, {al: 'left', c: SHAL});
        /* 두 곳의 높이를 시간에 따라 */
        const st = m.say && h - m.say.y - 34 > 90 ? m.say : null, bw = st ? min(st.w, 380) : small ? 128 : 230, bh = st ? min(140, h - st.y - 34) : small ? 74 : 118, X = st ? st.x : x + W - bw - (small ? 6 : 14), Y = st ? st.y + 16 : y + H - bh - (small ? 6 : 12), t0 = T, am = bh * .15;
        pen.box(g, X, Y, bw, bh, small ? 7 : 10, small || !st ? 'rgba(255,255,255,.93)' : '#fff');
        [['P', DEEP, .28], ['Q', SHAL, .74]].forEach(([t, col, v]) => {
          const y1 = Y + bh * v, x0 = X + (small ? 22 : 34), x1 = X + bw - (small ? 9 : 16);
          pen.line(g, [[x0, y1], [x1, y1]], C.line, 1.4);
          pen.line(g, Array.from({length: 61}, (_, i) => [mix(x0, x1, i / 60), y1 - am * cos(TAU * (t0 + .5 - (1 - i / 60) * 3))]), col, small ? 2 : 3);
          pen.dot(g, x1, y1 - am * cos(TAU * (t0 + .5)), small ? 3.4 : 5, col);
          pen.text(g, t, X + (small ? 11 : 17), y1, small ? 13.5 : 17, {c: col, w: 600, halo: 0});
        });
      }
      const O = [bx, by];
      if (ui.crest || (ui.ang && ui.stop)) {
        /* 경계에서 만나는 마루 하나: 마루와 경계가 이루는 각 */
        const L = small ? 78 : 150, r = small ? 30 : 56, p1 = [-u1[1], u1[0]], p2 = [-u2[1], u2[0]], d1 = [O[0] - p1[0] * L, O[1] - p1[1] * L], d2 = [O[0] + p2[0] * L, O[1] + p2[1] * L];
        if (!ui.crest) halo(g, [d1, O], C.ink, small ? 3 : 4.5);
        halo(g, [O, d2], C.ink, small ? 3 : 4.5);
        if (!ui.crest) arc(g, ...O, r, -PI / 2 - a * RAD, -PI / 2, DEEP, small ? 4 : 6);
        arc(g, ...O, r, PI / 2 - b * RAD, PI / 2, OUT, small ? 4 : 6);
        if (!ui.crest) pen.chip(g, deg(a), O[0] - sinD(a / 2) * (r + 22) - 4, O[1] - cosD(a / 2) * (r + (small ? 14 : 20)), fs, {c: DEEP});
        pen.chip(g, deg(b), O[0] + sinD(b / 2) * (r + (small ? 18 : 28)) + 6, O[1] + cosD(b / 2) * (r + (small ? 16 : 24)), fs, {c: OUTT});
      }
      if (ui.ang) {
        const r = small ? 30 : 56, L = small ? 74 : 150, back = min(L, R - (small ? 6 : 12)), tl = small ? 76 : 158;
        pen.line(g, [[bx - (small ? 84 : 170), by], [bx + (small ? 84 : 170), by]], '#33495e', small ? 1.4 : 2, [7, 6]);
        pen.arrow(g, bx - u1[0] * back, by - u1[1] * back, bx - u1[0] * 3, by - u1[1] * 3, DEEP, small ? 4 : 6);
        pen.arrow(g, bx, by, bx + u2[0] * tl, by + u2[1] * tl, OUT, small ? 4 : 6);
        if (a > 1) {
          arc(g, ...O, r, PI - a * RAD, PI, DEEP, small ? 4 : 6);
          arc(g, ...O, r, -b * RAD, 0, OUT, small ? 4 : 6);
          const p1 = max(18, a) / 2, p2 = max(18, b) / 2, d = r + (small ? 17 : 26);
          pen.chip(g, deg(a), bx - cosD(p1) * d, by + sinD(p1) * d, fs, {c: DEEP, al: 'right'});
          pen.chip(g, deg(b), bx + cosD(p2) * d - (small ? 6 : 10), by - sinD(p2) * d, fs, {c: OUTT, al: 'left'});
        }
      }
      if (ui.tri) {
        const D = l1 / max(.05, sinD(a)), P1 = [bx, by - D], F1 = [bx - u1[0] * l1, by - D - u1[1] * l1], F2 = [bx + u2[0] * l2, by + u2[1] * l2], z = small ? 4 : 7, r = small ? 22 : 42;
        pen.area(g, [O, P1, F1], 'rgba(35,96,196,.2)');
        pen.area(g, [O, P1, F2], 'rgba(160,58,148,.18)');
        halo(g, [O, F1], C.ink, small ? 2 : 3); halo(g, [P1, F2], C.ink, small ? 2 : 3);
        halo(g, [O, P1], C.ink, small ? 3 : 4.5);
        halo(g, [F1, P1], DEEP, z); halo(g, [O, F2], SHAL, z);
        arc(g, ...O, r, -PI / 2 - a * RAD, -PI / 2, DEEP, small ? 3.5 : 5);
        arc(g, ...P1, r, PI / 2 - b * RAD, PI / 2, OUT, small ? 3.5 : 5);
        pen.chip(g, `${num(L1, 2)} cm`, (F1[0] + P1[0]) / 2 - (small ? 9 : 16), (F1[1] + P1[1]) / 2 - (small ? 6 : 10), fs, {c: DEEP, al: 'right'});
        pen.chip(g, `${num(lam2(s), 1)} cm`, (O[0] + F2[0]) / 2 + (small ? 6 : 12), (O[1] + F2[1]) / 2 + (small ? 13 : 22), fs, {c: SHAL, al: 'left'});
        pen.chip(g, deg(a), O[0] - sinD(a / 2) * r * 1.7, O[1] - cosD(a / 2) * r * 1.7, fs, {c: DEEP});
        pen.chip(g, deg(b), P1[0] + sinD(b / 2) * r * 1.75 + (small ? 2 : 4), P1[1] + cosD(b / 2) * r * 1.75, fs, {c: OUTT});
        pen.chip(g, `경계 위 ${num(D / k, 1)} cm`, bx + (small ? 8 : 12), P1[1] - (small ? 12 : 20), fs, {c: C.ink, al: 'left'});
      }
      if (ui.k) pen.knob(g, ...c, DEEP, PI / 2 - a * RAD, m.hot || m.hold, small ? 11 : 14);
      if (ui.side) {
        /* 옆에서 본 모습 */
        const Y = y + H + (small ? 14 : 26), hh = h - Y - (small ? 6 : 12), dd = hh * .34;
        pen.box(g, x - fr, Y, W + fr * 2, hh, 6, '#c4ced6');
        pen.fade(g, x, Y + 4, W, hh - 9, '#9fcbe9', '#6aa6d4');
        pen.box(g, bx, Y + 4 + dd, x + W - bx, hh - 9 - dd, 0, '#e6eef3');
        pen.line(g, [[bx, Y + hh - 5], [bx, Y + 4 + dd], [x + W, Y + 4 + dd]], '#8ba4b6', 1.8);
        const p = [], ky1 = u1[0] ? 1 : 1; for (let X = x; X <= x + W; X += 3) { const l = X < bx ? l1 / max(.3, u1[0]) : l2 / max(.3, u2[0]); p.push([X, Y + 5 - 2.6 * cos(TAU * (T - (X - bx) / l)) * ky1]); }
        pen.line(g, p, '#fff', small ? 2.4 : 3.6);
        pen.text(g, small ? '깊다' : '옆에서 보면 깊은 곳', (x + bx) / 2, Y + hh * .56, fs, {c: '#fff', w: 600, halo: 3, hc: 'rgba(40,90,140,.55)'});
        pen.text(g, small ? '얕다' : '유리판을 깔아 얕은 곳', (bx + x + W) / 2, Y + hh * .68, fs, {c: SHAL, w: 600, halo: 0});
      }
    },
  };
  /* sin i 와 sin r 의 그래프, 그리고 임계각 앞뒤의 물결 방향 */
  function graph(g, w, h, m) {
    const {small, fs, A, ui} = m, W = w - A.x0, y0 = small ? 16 : A.y0 + 22, y1 = h - (small ? 30 : 58), S = min(y1 - y0, W * (small ? .46 : .42)), x0 = A.x0 + (small ? 34 : 74), X = v => x0 + S * v, Y = v => y1 - S * v, G = M.sinLine(1.25, 1);
    pen.fade(g, 0, 0, w, h, '#fbfcfd', '#f1f5f8');
    pen.box(g, x0, y1 - S, S, S, 0, '#fff');
    for (const v of [.2, .4, .6, .8, 1]) { pen.line(g, [[X(v), y1], [X(v), Y(1)]], '#e6ecf0', 1.2); pen.line(g, [[x0, Y(v)], [X(1), Y(v)]], '#e6ecf0', 1.2); }
    pen.line(g, [[x0, Y(1) - 8], [x0, y1], [X(1) + 10, y1]], '#7c8b97', 2);
    pen.line(g, [[x0, Y(1)], [X(1), Y(1)]], C.mute, 1.6, [6, 5]);
    pen.line(g, [[X(0), Y(0)], [X(G.endSinI), Y(1)]], OUT, small ? 4 : 6);
    pen.text(g, '1', x0 - (small ? 9 : 14), Y(1), fs, {c: C.soft, halo: 0}); pen.text(g, '1', X(1), y1 + (small ? 13 : 18), fs, {c: C.soft, halo: 0}); pen.text(g, '0', x0 - (small ? 8 : 12), y1 + (small ? 10 : 14), fs, {c: C.soft, halo: 0});
    pen.text(g, 'sin r', x0 - (small ? 17 : 30), Y(.5), fs, {c: C.ink, halo: 0}); pen.text(g, 'sin i', X(.4), y1 + (small ? 14 : 24), fs, {c: C.ink, halo: 0});
    pen.chip(g, '기울기 1.25', X(.34), Y(.62), fs, {c: OUTT, al: 'center'});
    pen.dot(g, X(.8), Y(1), small ? 6 : 9, '#fff'); pen.dot(g, X(.8), Y(1), small ? 4.4 : 6.8, OUT);
    if (ui.crit) { pen.line(g, [[X(.8), Y(1)], [X(.8), y1]], OUT, 2, [5, 4]); pen.chip(g, '0.8', X(.8), y1 + (small ? 13 : 22), fs, {c: OUTT}); } else pen.chip(g, '?', X(.8), y1 + (small ? 13 : 22), fs, {c: OUTT});
    /* 얕은 곳(아래)에서 깊은 곳(위)으로 나가는 물결의 방향 */
    const bx = X(1) + (small ? 26 : 70), bw = w - (small ? 10 : 34) - bx, by = y0, bh = y1 - y0 + (small ? 12 : 20), ym = by + bh * .46, O = [bx + bw * .46, ym], r = min(bh * .44, bw * .5);
    g.save();
    g.beginPath(); g.roundRect(bx, by, bw, bh, small ? 7 : 12); g.clip();
    pen.fade(g, bx, by, bw, ym - by, '#8fc0e4', '#7db4dd');
    pen.fade(g, bx, ym, bw, by + bh - ym, '#c3e2f3', '#b0d6ec');
    pen.line(g, [[bx, ym], [bx + bw, ym]], '#fff', small ? 3 : 5); pen.line(g, [[bx, ym], [bx + bw, ym]], '#3f6d92', small ? 1.4 : 2.2);
    pen.line(g, [[O[0], ym - r], [O[0], ym + r]], '#33495e', small ? 1.2 : 1.8, [6, 5]);
    const ray = (i, c, wd) => {
      const s = 1.25 * sinD(i);
      pen.line(g, [[O[0] - sinD(i) * r, ym + cosD(i) * r], O], c, wd);
      if (s <= 1) { const t = Math.asin(s); pen.arrow(g, ...O, O[0] + sin(t) * r, ym - cos(t) * r, c, wd); }
      else pen.arrow(g, ...O, O[0] + sinD(i) * r, ym + cosD(i) * r, c, wd);
    };
    ray(25, ui.crit ? 'rgba(35,96,196,.55)' : DEEP, small ? 3 : 5);
    if (ui.crit) { ray(G.critical, OUT, small ? 3.4 : 6); ray(66, C.red, small ? 3 : 5); }
    pen.text(g, '깊은 곳', bx + (small ? 8 : 14), by + (small ? 14 : 22), fs, {al: 'left', c: '#123f70', w: 500, halo: 0});
    pen.text(g, '얕은 곳', bx + (small ? 8 : 14), by + bh - (small ? 13 : 20), fs, {al: 'left', c: '#1d4f7d', w: 500, halo: 0});
    g.restore();
    if (ui.crit) pen.chip(g, '53°', O[0] - sinD(26) * r * .5, ym + cosD(26) * r * .62, fs, {c: OUTT});
  }
  Flow.add('III1-06', {parts: [light, water]});
})();
