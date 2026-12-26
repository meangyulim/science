/* III2-01 빛의 이중성: 하나씩 보낸 광자, 전자에 부딪힌 X선, 실험에 따라 드러나는 모습. 계산은 III2-01-model.js
   틈 사이 0.25 mm, 스크린까지 1 m, 초록빛 532 nm. X선의 처음 파장 10 pm (광자 하나 123.8 keV). 빛의 그림은 kit/photon.js */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still, light} = Flow, M = window.III2_01;
  const {min, max, abs, round, floor, sqrt, hypot, exp, PI, sin, cos, atan2, random} = Math;
  const LEAF = [2.33, light.dark(2.33)], XR = '#6c4fb0', O = {lambda: 532e-9, d: .25e-3, a: .05e-3, L: 1}, GAP = M.fringeGap(O) * 1e3, YM = 9;
  const gc = a => light.css(light.rgb(LEAF[0]).map(v => round(v * .82)), a), ec = a => `rgba(35,96,196,${a})`;

  /* 스크린에 찍힐 자리를 미리 뽑아 둔다: [둘 다 연 때, 하나만 연 때] */
  const DOT = [false, true].map(single => {
    let r = single ? 91 : 7;
    const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
    return Array.from({length: 3000}, () => ({y: M.sampleScreen(rand, {...O, single}, YM / 1e3) * 1e3, x: rand()}));
  });
  const ground = (g, w, h) => pen.fade(g, 0, 0, w, h, '#fbf0cd', '#fffbee');

  /* ── 두 틈과 스크린: 옆에서 본 틈, 앞에서 본 스크린 ── */
  const table = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 6 : 8), B = w - (small ? 8 : 26) - X, H = (h - A.y0) / 2 - (small ? 8 : 28), cy = A.y0 + (h - A.y0) / 2 - (small ? 0 : 6);
    const lx = X + (small ? 32 : 50), bx = X + B * (small ? .29 : .27), sx = X + B * (small ? .66 : .67), sw = small ? 62 : min(150, B * .17), dp = small ? 15 : 32, u = H / YM;
    return {w, cy, H, lx, bx, sx, sw, dp, u, hx: sx + sw + (small ? 5 : 9), lam: GAP * u * 2 * dp / (sx - bx), small};
  };
  const gun = (g, x, y, z) => {
    pen.box(g, x - 62 * z, y - 21 * z, 58 * z, 42 * z, 9 * z, '#4a5763');
    pen.box(g, x - 52 * z, y - 12 * z, 24 * z, 24 * z, 4 * z, '#6d7c89');
    pen.box(g, x - 7 * z, y - 11 * z, 9 * z, 22 * z, 2, '#37434e');
    pen.dot(g, x - 40 * z, y, 5 * z, '#ffb45c');
  };
  /* o: k 찍힌 점의 수, at(r) 물결의 진하기(광자가 지나온 거리), c 색, e 전자인가 */
  const slits = (g, m, G, o) => {
    const {cy, H, lx, bx, sx, sw, dp, u, hx, lam, small} = G, q = m.mem, T = still ? 0 : q.t || 0, f = T * 3.2 % 1, hole = small ? 4 : 6.5, one = o.one;
    /* 틈까지 오는 물결 */
    if (o.at) {
      for (let x = lx + (small ? 8 : 14) + f * lam; x < bx - 3; x += lam) { const a = o.at(x - lx); if (a > .02) pen.line(g, [[x, cy - dp - hole * 1.6], [x, cy + dp + hole * 1.6]], o.c(.6 * a), small ? 1.5 : 2.2); }
      g.save();
      g.beginPath();
      g.rect(bx, cy - H, sx - bx - 2, H * 2);
      g.clip();
      for (const z of one ? [-1] : [-1, 1]) for (let r = f * lam; r < hypot(sx - bx, H + dp); r += lam) {
        const a = o.at(bx - lx + r) * (1 - .62 * r / hypot(sx - bx, H));
        if (r < 2 || a < .02) continue;
        g.beginPath();
        g.arc(bx, cy + z * dp, r, -1.2, 1.2);
        g.strokeStyle = o.c(.55 * a);
        g.lineWidth = small ? 1.3 : 2;
        g.stroke();
      }
      g.restore();
    }
    /* 틈이 있는 벽 */
    const bw = small ? 6 : 10, wall = (a, b) => pen.box(g, bx - bw / 2, a, bw, b - a, 2, '#5b6974');
    wall(cy - H, cy - dp - hole);
    wall(cy - dp + hole, cy + dp - hole);
    wall(cy + dp + hole, cy + H);
    if (one) pen.box(g, bx - bw / 2 - (small ? 4 : 7), cy + dp - hole * 1.9, small ? 5 : 8, hole * 3.8, 2, '#c0563f');
    if (o.e) gun(g, lx, cy, small ? .55 : .85); else light.lamp(g, lx, cy, 0, o.off ? '#9aa6b0' : gc(1), small ? .62 : 1);
    /* 스크린과 점 */
    pen.box(g, sx - (small ? 3 : 5), cy - H - (small ? 3 : 5), sw + (small ? 6 : 10), H * 2 + (small ? 6 : 10), small ? 4 : 7, '#8896a1');
    pen.box(g, sx, cy - H, sw, H * 2, 2, '#16242c');
    const L = DOT[+one], k = min(o.k, L.length), r = k < 120 ? (small ? 1.9 : 3) : small ? .85 : 1.35, glow = o.e ? '#8ec2ff' : '#a8f08c';
    g.fillStyle = glow;
    for (let i = 0; i < k; i++) g.fillRect(sx + 4 + L[i].x * (sw - 8) - r, cy + L[i].y * u - r, r * 2, r * 2);
    if (o.hit && k) { const p = L[k - 1]; g.save(); g.globalAlpha = o.hit; pen.dot(g, sx + 4 + p.x * (sw - 8), cy + p.y * u, small ? 6 : 11, glow); g.restore(); }
    /* 자리마다 찍힌 점의 수 */
    if (k > 60 && !o.bare) {
      const N = 54, bin = Array(N).fill(0), W = G.w - (small ? 8 : 26) - hx;
      for (let i = 0; i < k; i++) bin[clamp(floor((L[i].y + YM) / (2 * YM) * N), 0, N - 1)]++;
      const top = max(...bin);
      bin.forEach((v, i) => { if (v) pen.box(g, hx, cy - H + i * H * 2 / N + .5, max(1, W * v / top), H * 2 / N - 1, 1, o.c(.62)); });
    }
  };

  /* ── 1. 하나씩: 틈 두 개에 광자를 하나씩 보낸다 ── */
  const dim = s => M.slitIntensity(GAP / 2e3, {...O, single: !!s.k}) * 100, look = s => (s.n < 200 ? 0 : s.k ? 1 : 2);
  const single = {
    k: '하나씩', nick: '하나씩 보낸 빛', s: {n: 3000, k: 0}, b: {n: 20, k: 0}, act: 'n', cols: '1.05fr 1fr 1.15fr',
    n: {
      n: {i: 1, at: [0, 0], n: '틈을 지난 광자', u: '개', min: 20, max: 3000, step: 20, x0: 0, c: LEAF[1]},
      k: {i: 1, at: [0, 1], n: '열어 둔 틈', opts: ['둘 다', '하나만'], c: C.ink},
      p: {at: [1, 0], n: '스크린에 찍힌 점', u: '개', c: LEAF[1], f: s => s.n, e: () => '광자 하나에 점 하나'},
      D: {at: [1, 1], n: '어두운 줄 자리의 밝기', u: '%', c: C.blue, f: dim, tag: () => '', e: s => (s.k ? '지워 줄 다른 물결이 없어요' : '두 틈에서 온 물결이 서로 지워요')},
      S: {at: [2, .5], n: '모여서 나타난 모습', plain: 1, c: C.plum, f: look, fmt: v => ['아직 점뿐', '넓게 퍼짐', '줄무늬'][round(v)], tag: () => '', e: s => ['더 많이 모여야 보여요', '어둡던 자리에도 점이 찍혀요', `밝은 줄 사이 ${num(GAP, 1)} mm`][look(s)]},
    },
    l: [['n', 'p', '한 알씩 닿아요'], ['k', 'D', '물결이 겹치는지'], ['p', 'S', '많이 모이면'], ['D', 'S']],
    claim({s}) {
      if (s.n < 200) return `${s.n}개로는<br>무늬가 보이지 않아요`;
      return s.k ? '틈이 하나면<br>줄무늬 없이 넓게 퍼져요' : '한 알씩 보냈는데도<br>줄무늬가 드러나요';
    },
    enter(m, st) {
      const q = m.mem;
      q.c = 0;
      q.t = q.t || 0;
      q.run = !still && !!(st.ui && st.ui.run);
      q.k = q.run || (st.ui && st.ui.off) ? 0 : m.s.n;
      q.n = null;
    },
    steps: [
      {
        k: '예상', h: '빛 알갱이를 하나씩 보내면<br>스크린에 무엇이 생길까요?', p: '빛 알갱이 하나를 <b>광자</b>라고 해요. 광자는 틈 두 개를 지나 스크린에 닿으면 점을 하나 찍어요. 하나가 닿은 뒤에야 다음 것을 보내요.',
        s: {n: 3000, k: 0}, b: {n: 3000}, show: [], fix: 1, ui: {off: 1}, ask: ['틈 모양대로 두 줄', '여러 줄의 줄무늬', '고르게 퍼진 점'], ok: 1,
        a: {
          h: '점이 쌓여서<br>여러 줄의 줄무늬가 됐어요', show: ['S'], ui: {run: 1}, enter: m => { m.mem.k = still ? m.s.n : 0; m.mem.run = !still; },
          p: ['알갱이라면 두 줄만 생길 것 같지요. 그런데 줄이 여러 개예요. 줄과 줄 사이에는 점이 거의 없어요.', '맞아요. 줄과 줄 사이에는 점이 거의 없어요. 한 알씩 보냈는데도 그래요.', '하나씩 보냈으니 아무 데나 찍힐 것 같지요. 그런데 점이 모이는 자리가 따로 있어요.'],
        },
        go: '하나씩 볼까요?',
      },
      {
        k: '점 하나', h: '광자 하나는<br>점 하나로 찍혀요', p: '물결이기만 하다면 스크린이 전체적으로 어렴풋이 밝아져야 해요. 그런데 언제나 한 곳에 통째로 닿아요. 사진 건판에 상이 찍히는 것도 광자가 한 알씩 반응하기 때문이에요.',
        s: {n: 20, k: 0}, show: ['p'], lit: ['n', 'p'], ui: {one: 1},
      },
      {
        k: '줄무늬', h: '많이 모이면<br>밝고 어두운 줄이 드러나요', p: '두 물결이 힘을 합친 자리는 밝고, 서로 지운 자리는 어두워요. 이것이 <b>간섭</b>이에요. 알갱이만으로는 이 무늬를 설명할 수 없어요.',
        s: {n: 3000, k: 0}, show: ['p', 'S'], lit: ['n', 'p', 'S'], ui: {run: 1, gap: 1},
      },
      {
        k: '틈 막기', h: '한쪽 틈을 막으면<br>줄무늬가 사라져요', p: '물결 하나가 넓게 퍼진 모습만 남아요. 이것이 <b>회절</b>이에요. 어둡던 줄 자리에도 이제 점이 찍혀요.',
        s: {n: 3000, k: 1}, b: {n: 3000}, act: 'k', show: ['p', 'D', 'S'], lit: ['k', 'D', 'S'], ui: {dark: 1},
      },
      {
        k: '합치기', h: '틈을 하나 더 열었더니<br>더 어두워진 곳이 생겨요', p: '알갱이가 두 틈으로 따로 지나갔다면 점이 더 늘어야 해요. 광자는 물결처럼 두 틈을 지나 퍼지고, 닿을 때는 알갱이처럼 한 곳에 나타나요.',
        s: {n: 3000, k: 0}, b: {n: 3000, k: 1}, act: 'k', ui: {dark: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => single.claim(m), p: '광자의 수를 줄였다 늘려 보고, 한쪽 틈도 막아 보세요. 틈 사이와 물결은 실제보다 크게 그렸어요.', s: {n: 600, k: 0}, ui: {}},
      {
        k: '문제', tasks: [
          {
            h: '광자 10개를 하나씩 보냈어요.<br>스크린에는 무엇이 보일까요?', p: '틈은 두 개 다 열려 있어요.',
            s: {n: 20, k: 0}, show: [], keep: 1, lit: [], fix: 1, ui: {off: 1}, after: {off: 0, ten: 1}, ask: ['흐릿한 줄무늬', '흩어진 점 10개', '아무것도 안 보인다'], ok: 1,
            yes: '맞았어요. 점 10개예요', yp: '하나가 점 하나로 찍히니까요. 몇 개일 때는 아무 데나 찍힌 것 같지만, 3000개쯤 모이면 줄무늬가 드러나요.',
            why: ['물결이 조금씩 나뉘어 닿는다고 본 답이에요. 광자는 나뉘지 않고 한 곳에 통째로 닿아요.', '', '광자는 스크린에 닿을 때마다 자국을 하나씩 남겨요.'],
          },
          {
            h: '어두운 줄 자리에<br>점이 찍히게 해 보세요', p: '틈이 둘 다 열려 있을 때는 이 자리에 점이 거의 없어요. 무엇을 바꿔야 할까요? 정하고 확인을 눌러 보세요.',
            s: {n: 1000, k: 0}, show: ['p'], ui: {dark: 1}, btn: '확인', ok: m => m.s.k === 1,
            yes: '맞았어요.<br>한쪽 틈을 막으면 돼요', yp: '물결이 하나뿐이라 지워 줄 상대가 없어요. 그래서 어둡던 자리도 가운데의 97 %만큼 밝아져요.',
            no: () => '광자를 아무리 많이 보내도 이 자리는 비어 있어요. 두 물결이 서로 지우지 못하게 하려면 어떻게 해야 할까요?',
          },
        ],
      },
    ],
    tick(m, e) {
      const q = m.mem, {s, ui} = m;
      q.t = (q.t || 0) + e;
      if (q.n != null && q.n !== s.n && !m.tw) q.run = false;
      q.n = s.n;
      if (ui.off) q.k = 0;
      else if (ui.ten) q.k = 10;
      else if (ui.one) {
        q.c = (q.c || 0) + e * (q.c < 4 ? .75 : 2.4);
        if (q.c > s.n + 5) q.c = 0;
        q.k = still ? s.n : min(s.n, floor(q.c));
      } else if (q.run) { q.k += 3000 * e / 4.5; if (q.k >= s.n && !m.tw) q.run = false; q.k = min(q.k, s.n); } else q.k = s.n;
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, q = m.mem, G = table(m), {cy, H, bx, sx, sw, lx, u, lam} = G, fs = m.fs;
      ground(g, w, h);
      let at = () => 1, hit = 0;
      if (ui.off) at = null;
      else if (ui.one && !still) {
        const c = q.c || 0, z = c % 1, d = z * (sx - lx) * 1.12;
        at = c >= s.n ? null : r => exp(-(((r - d) / (lam * 1.7)) ** 2));
        hit = c > 1 ? max(0, 1 - z * 3) : 0;
      } else if (q.run) hit = .8;
      slits(g, m, G, {k: floor(q.k ?? s.n), one: s.k, at, hit, c: gc, off: ui.off});
      const Y = v => cy + v * u;
      if (ui.off) pen.text(g, '?', sx + sw / 2, cy, small ? 34 : 60, {c: '#8fa3ae', halo: 0, w: 600});
      if (ui.gap) {
        const x = sx - (small ? 9 : 16);
        pen.span(g, x, Y(0), x, Y(-GAP), '#fff', small ? 6 : 8, small ? 5 : 8);
        pen.span(g, x, Y(0), x, Y(-GAP), C.plum, small ? 2.4 : 3.2, small ? 4 : 7);
        pen.chip(g, `${num(GAP, 1)} mm`, x - (small ? 6 : 12), Y(-GAP / 2), fs, {al: 'right', c: C.plum, W: w});
      }
      if (ui.dark) {
        const y = Y(GAP / 2);
        pen.arrow(g, sx - (small ? 30 : 56), y, sx - (small ? 4 : 8), y, C.blue, small ? 3.4 : 5);
        pen.chip(g, small ? '이 자리' : '어두운 줄 자리', sx - (small ? 32 : 60), y, fs, {al: 'right', c: C.blue, W: w});
      }
      if (!small) {
        pen.text(g, '틈 두 개', bx, h - 17, 15, {halo: 0, c: C.soft});
        pen.text(g, '스크린(앞에서 본 모습)', sx + sw / 2, h - 17, 15, {halo: 0, c: C.soft});
        if (!ui.off) pen.chip(g, `점 ${num(floor(q.k ?? s.n))}개`, sx + sw / 2, cy - H + 20, 16, {c: LEAF[1]});
      } else if (!ui.off) pen.chip(g, `${num(floor(q.k ?? s.n))}개`, sx + sw / 2, cy - H + 13, 13, {c: LEAF[1]});
    },
  };

  /* ── 2. 부딪히기: 전자에 부딪힌 X선 (콤프턴 산란) ── */
  const L0 = 1e-11, KEV = 1.6e-16, hit = s => M.compton(L0, s.th), E0 = hit({th: 0}).E1 / KEV, give = s => hit(s).Ke / KEV, left = s => E0 - give(s), wl = s => hit(s).lam2 * 1e12;
  const geo = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 6 : 10), pw = small ? 146 : min(270, (w - X) * .34), px = w - (small ? 8 : 26) - pw, cy = A.y0 + (h - A.y0) * (small ? .6 : .59);
    const R = min((px - X) / 2 - (small ? 12 : 26), cy - A.y0 - (small ? 22 : 34)), cx = X + (px - X) / 2 - (small ? 2 : 6);
    return {X, pw, px, cx, cy, R, py: A.y0 + (small ? 4 : 14), a: m.s.th * PI / 180, b: hit(m.s).phiDeg * PI / 180, z: small ? .8 : 1.7};
  };
  /* 파장이 lam(px)인 X선 광자 하나 */
  const ray = (g, x, y, a, lam, t, small, al = 1, A = small ? 6 : 12) => {
    const N = 5, L = lam * N, p = [];
    for (let i = 0; i <= 90; i++) { const u = (i / 90 - .5) * L, d = sin(u / lam * 2 * PI - t * 14) * A * exp(-((u / L * 2.9) ** 2)); p.push([x + cos(a) * u - sin(a) * d, y + sin(a) * u + cos(a) * d]); }
    g.save();
    g.globalAlpha = al;
    pen.line(g, p, 'rgba(255,255,255,.8)', small ? 4.8 : 8);
    pen.line(g, p, XR, small ? 2.4 : 4);
    g.restore();
  };
  const crash = {
    k: '부딪히기', nick: '전자에 부딪힌 X선', s: {th: 90}, b: {th: 90}, act: 'th', cols: '1.05fr 1fr 1fr 1fr',
    n: {
      th: {i: 1, at: [0, 0], n: 'X선이 꺾인 각', u: '°', min: 0, max: 180, step: 5, c: C.ink},
      K: {at: [1, 0], n: '전자가 받은 에너지', u: 'keV', d: 1, c: C.blue, f: give, e: s => (s.th ? '크게 꺾일수록 많이 줘요' : '스쳐 지나가서 0')},
      E: {at: [2, 0], n: '남은 광자의 에너지', u: 'keV', d: 1, c: XR, f: left, e: s => `${num(E0, 1)} − ${tint(C.blue, num(give(s), 1))}`},
      L: {at: [3, 0], n: '꺾인 X선의 파장', u: 'pm', d: 1, c: C.plum, f: wl, e: s => `10 pm × ${num(E0, 1)} ÷ ${tint(XR, num(left(s), 1))}`},
    },
    l: [['th', 'K', '세게 부딪힐수록'], ['K', 'E', '준 만큼 줄어요'], ['E', 'L', '에너지가 줄면 길어져요']],
    claim({s}) {
      if (!s.th) return '꺾이지 않으면<br>에너지도 파장도 그대로예요';
      return `${num(s.th)}° 꺾이면 ${num(give(s), 1)} keV를 주고<br>파장이 ${num(wl(s), 1)} pm이 돼요`;
    },
    enter(m) { m.mem.c = 0; m.mem.t = m.mem.t || 0; },
    steps: [
      {
        k: '예상', h: 'X선이 전자에 부딪혀 꺾이면<br>파장은 어떻게 될까요?', p: '파장이 10 pm인 X선을 흑연에 비췄어요. X선은 눈에 안 보이는 빛이고, 1 pm는 1조분의 1 m예요. 먼저 골라 보세요.',
        s: {th: 90}, show: [], fix: 1, ui: {wait: 1}, ask: ['짧아진다', '그대로다', '길어진다'], ok: 2,
        a: {
          h: '10 pm이 12.4 pm으로<br>길어졌어요', show: ['L'], ui: {}, enter: m => { m.mem.c = 0; },
          p: ['부딪혔으니 눌릴 것 같지요. 그런데 반대로 길어졌어요.', '물결이라면 그대로여야 해요. 그런데 길어졌어요.', '맞아요. 부딪히기 전보다 길어졌어요.'],
        },
        go: '무엇이 이상할까요?',
      },
      {
        k: '물결', h: '빛이 물결이기만 하다면<br>파장은 그대로여야 해요', p: '물결이 전자를 흔들면, 전자는 똑같은 박자로 흔들리며 물결을 내보내요. 그래서 파장이 달라질 까닭이 없어요.',
        s: {th: 90}, show: [], lit: [], fix: 1, ui: {wave: 1}, go: '실제로는 어떨까요?',
      },
      {
        k: '부딪힘', h: '광자 하나가 전자 하나를<br>튕겨 내요', p: '당구공처럼 부딪혀서, 123.8 keV 가운데 24.1 keV를 전자에게 넘겨줘요. 이 현상이 <b>콤프턴 산란</b>이에요.',
        s: {th: 90}, show: ['K'], lit: ['th', 'K'], ui: {bar: 1},
      },
      {
        k: '파장', h: '에너지를 잃은 만큼<br>파장이 길어져요', p: '광자의 에너지는 파장에 반비례해요. 123.8 keV에서 99.7 keV로 줄었으니, 파장은 10\u00a0pm에서 12.4\u00a0pm으로 길어져요.',
        s: {th: 90}, show: ['K', 'E', 'L'], lit: ['K', 'E', 'L'], ui: {bar: 1},
      },
      {
        k: '각', h: '크게 꺾일수록<br>에너지를 더 많이 넘겨줘요', p: '150°로 꺾이면 38.5 keV를 주고 파장은 14.5 pm이 돼요. 빛을 알갱이로 보아야 이 값이 나와요.',
        s: {th: 150}, ui: {bar: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => crash.claim(m), p: '꺾여 나가는 X선 끝의 손잡이를 끌어 보세요. <b>E = hf = hc/λ</b>', s: {th: 60}, ui: {bar: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '전자에게 에너지를<br>가장 많이 주게 해 보세요', p: 'X선이 꺾이는 각을 정하고 부딪혀 보세요.',
            s: {th: 90}, show: [], ui: {wait: 1, k: 1}, btn: '부딪히기', throw: m => { m.mem.c = 0; return 2.4; }, ok: m => m.s.th === 180, after: {bar: 1},
            yes: '맞았어요.<br>정면으로 부딪혀 되돌아올 때예요', yp: '180°로 되돌아오면 40.3 keV를 넘겨주고, 파장은 14.8 pm으로 가장 길어져요.',
            no: ({s}) => `${num(give(s), 1)} keV를 넘겨줬어요. 어떻게 꺾여야 더 세게 부딪힌 것일까요?`,
          },
          {
            h: '흑연에 비춘 X선의 파장이<br>길어졌어요. 까닭은 무엇일까요?', p: '꺾인 각이 클수록 파장이 더 길었어요.',
            s: {th: 120}, show: [], fix: 1, lit: [], ui: {}, after: {bar: 1}, ask: ['광자가 전자에게<br>에너지를 줘서', '흑연 속에서<br>느려져서', '전자가 더 천천히<br>흔들려서'], ok: 0,
            yes: '맞았어요.<br>에너지가 줄면 파장이 길어져요', yp: '광자의 에너지 hf가 줄면 진동수가 작아지고 파장이 길어져요. 크게 꺾일수록 많이 넘겨줘서 더 길어져요. 물결로만 보면 파장이 그대로여야 해요.',
            why: ['', '물질 속에서 느려져도 진동수는 그대로예요. 밖으로 나오면 파장도 도로 돌아와요.', '물결로 본 설명이에요. 그러면 전자는 들어온 물결과 똑같은 박자로 흔들려요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 'th', x: G.cx + cos(G.a) * G.R, y: G.cy - sin(G.a) * G.R, r: 40}]; },
    pull(m, id, x, y) { const G = geo(m), a = atan2(G.cy - y, x - G.cx) * 180 / PI; m.set({th: clamp(round((a < -90 ? 180 : a) / 5) * 5, 0, 180)}, 'th'); },
    tick(m, e) { const q = m.mem; q.t = (q.t || 0) + e; q.c = ((q.c || 0) + e) % (m.task && !m.ui.wait && m.after ? 99 : 3); },
    draw(g, w, h, m) {
      const {s, ui, small} = m, q = m.mem, G = geo(m), {X, pw, px, cx, cy, R, py, a, b, z} = G, fs = m.fs, t = q.t || 0, c = still && !ui.wait ? 1.7 : q.c || 0, r = small ? 10 : 20, l1 = 10 * z, l2 = wl(s) * z, K = give(s);
      ground(g, w, h);
      /* 흑연 속의 다른 원자들 */
      for (let i = 0; i < (small ? 14 : 26); i++) { const x = X + (px - X) * (i * .7549 % 1), y = m.A.y0 + (h - m.A.y0) * (i * .5698 % 1); if (hypot(x - cx, y - cy) > r * 3) pen.dot(g, x, y, small ? 5 : 9, 'rgba(120,105,80,.1)'); }
      const gone = clamp((c - 1) / 1.5, 0, 1), end = [cx + cos(a) * R, cy - sin(a) * R];
      pen.line(g, [[X, cy], [cx, cy]], 'rgba(108,79,176,.3)', small ? 1.6 : 2.2, [6, 6]);
      if (ui.wave) {
        /* 물결이라면: 들어온 물결이 전자를 흔들고, 전자가 같은 파장의 물결을 내보낸다 */
        const lam = l1 * 1.4, ph = t * 7, sw = (x, y0) => sin((x - cx) / lam * 2 * PI - ph) * (small ? 9 : 15) + y0;
        pen.line(g, Array.from({length: 121}, (_, i) => { const x = mix(X, cx, i / 120); return [x, sw(x, cy)]; }), XR, small ? 2.2 : 3.2);
        const ey = cy + sin(-ph) * (small ? 9 : 15);
        for (let d = (ph / 2 / PI % 1) * lam; d < R * 1.05; d += lam) if (d > r) { g.beginPath(); g.arc(cx, cy, d, -PI, PI); g.strokeStyle = `rgba(108,79,176,${.6 * (1 - d / R * .75)})`; g.lineWidth = small ? 1.6 : 2.4; g.stroke(); }
        pen.ball(g, cx, ey, r, C.blue);
        pen.chip(g, '물결이기만 하다면 이래야 해요', (X + px) / 2, h - (small ? 16 : 30), fs, {c: C.red, W: small ? px + 60 : w});
      } else {
        if (!ui.wait) {
          pen.line(g, [[cx, cy], end], 'rgba(108,79,176,.3)', small ? 1.6 : 2.2, [6, 6]);
          if (K > .5) pen.line(g, [[cx, cy], [cx + cos(b) * R * .8, cy + sin(b) * R * .8]], 'rgba(35,96,196,.3)', small ? 1.6 : 2.2, [6, 6]);
        }
        if (!ui.wait || ui.k) {
          /* 꺾인 각 */
          pen.line(g, [[cx, cy], [cx + R * .55, cy]], 'rgba(80,96,112,.45)', small ? 1.4 : 1.8, [3, 5]);
          if (ui.k && ui.wait) pen.line(g, [[cx, cy], end], 'rgba(108,79,176,.3)', small ? 1.6 : 2.2, [6, 6]);
          const ar = small ? 26 : 54;
          if (s.th > 0) { g.beginPath(); g.arc(cx, cy, ar, -a, 0); g.strokeStyle = C.ink; g.lineWidth = small ? 1.6 : 2.4; g.stroke(); }
          const am = min(a / 2, 1.1), d = ar + (small ? 17 : 26);
          pen.text(g, `${num(s.th)}°`, cx + cos(am) * d, cy - sin(am) * d - (s.th < 30 ? 6 : 0), fs + (small ? 0 : 1), {w: 600});
        }
        const f = c < 1 ? c : 1, hitNow = !ui.wait && c > 1;
        if (c > 1 && c < 1.35 && !ui.wait) { g.save(); g.globalAlpha = 1 - (c - 1) / .35; pen.dot(g, cx, cy, r * (1.6 + (c - 1) * 5), 'rgba(255,214,90,.8)'); g.restore(); }
        if (hitNow) {
          const v = (K / 41) ** .5, d = R * .8 * v * gone, ex = cx + cos(b) * d, ey = cy + sin(b) * d;
          if (K > .5 && gone > .06) pen.line(g, [[ex - cos(b) * r * 2.4 * v, ey - sin(b) * r * 2.4 * v], [ex, ey]], 'rgba(35,96,196,.3)', r * 1.3);
          pen.ball(g, ex, ey, r, C.blue, c > 2.6 ? max(0, (3 - c) / .4) : 1);
          ray(g, cx + cos(a) * R * gone, cy - sin(a) * R * gone, -a, l2, t, small, c > 2.6 ? max(0, (3 - c) / .4) : 1);
        } else {
          pen.ball(g, cx, cy, r, C.blue);
          ray(g, mix(X, cx - r, ui.wait ? (c / 1.6) % 1 * .82 : f), cy, 0, l1, t, small);
        }
        if (ui.wait && !ui.k) pen.text(g, '?', cx + (small ? 34 : 70), cy - (small ? 34 : 74), small ? 32 : 56, {c: '#b99a4a', w: 600});
        if (!small) { pen.text(g, 'X선', X + 24, cy - 36, 16, {c: XR, w: 600}); if (c < 1 || ui.wait) pen.text(g, '전자', cx, cy + 40, 16, {c: C.blue, w: 600}); }
        if (ui.k) pen.knob(g, ...end, C.ink, PI / 2 - a, m.hot === 'th' || m.hold === 'th', small ? 11 : 13);
      }
      /* 오른쪽 판: 파장 견주기와 에너지 나누기 */
      const ask = ui.wait, pad = small ? 10 : 20, ph = ui.bar ? (small ? 206 : 330) : small ? 112 : 196, k = (pw - pad * 2) / 45, tt = small ? 13 : 16, row = small ? 50 : 88;
      pen.box(g, px, py, pw, ph, 12, 'rgba(255,255,255,.9)');
      [['들어온 X선', 10, 1], ['꺾인 X선', ui.wave ? 10 : wl(s), !ask]].forEach(([t1, lam, on], i) => {
        const y = py + (small ? 16 : 28) + i * row, wy = y + (small ? 19 : 34), A = small ? 6 : 10, u = lam * k;
        pen.text(g, t1, px + pad, y, tt, {al: 'left', halo: 0, c: C.soft});
        if (!on) { pen.text(g, '?', px + pw / 2, wy, small ? 20 : 30, {halo: 0, c: '#b99a4a', w: 600}); return; }
        pen.text(g, `${lam === 10 ? 10 : num(lam, 1)} pm`, px + pw - pad, y, tt, {al: 'right', halo: 0, c: i ? C.plum : XR, w: 600});
        pen.line(g, Array.from({length: 121}, (_, j) => [px + pad + u * 3 * j / 120, wy + (small ? 2 : 0) - cos(6 * PI * j / 120) * A]), i ? C.plum : XR, small ? 2.2 : 3.2);
        pen.span(g, px + pad, wy + A + (small ? 6 : 11), px + pad + u, wy + A + (small ? 6 : 11), i ? C.plum : XR, 2, small ? 3 : 4);
      });
      if (ui.bar) {
        const y = py + (small ? 122 : 214), bh = small ? 18 : 32, L = pw - pad * 2, on = gone > .02 || still ? 1 : 0, x1 = L * (1 - K / E0 * on);
        pen.text(g, small ? `광자의 ${num(E0, 1)} keV` : `처음 광자 ${num(E0, 1)} keV`, px + pad, y, tt, {al: 'left', halo: 0, c: C.soft});
        pen.box(g, px + pad, y + (small ? 13 : 20), x1 - 1.5, bh, 4, XR);
        if (on && K > .3) pen.box(g, px + pad + x1 + 1.5, y + (small ? 13 : 20), L - x1 - 1.5, bh, 4, C.blue);
        const ty = y + (small ? 13 : 20) + bh + (small ? 14 : 22);
        pen.text(g, `${small ? '' : '광자 '}${num(left(s), 1)}`, px + pad, ty, tt, {al: 'left', halo: 0, c: XR, w: 600});
        pen.text(g, `전자 ${num(K, 1)}`, px + pw - pad, ty, tt, {al: 'right', halo: 0, c: C.blue, w: 600});
      }
    },
  };

  /* ── 3. 가려내기: 무엇을 쏘아, 무엇을 하게 하나 ── */
  const WAVE = '#2360c4', GRAIN = '#a35a12', NA = 2.3, RED = M.photonEV(650), VIO = M.photonEV(400), wet = s => (s.w ? GRAIN : WAVE);
  const plateGeo = m => {
    const {w, h, A, small} = m, X = A.x0 + (small ? 8 : 20), bars = m.ui.bar ? (small ? 118 : 230) : small ? 10 : 40, x1 = w - bars, ys = h - (small ? 48 : 100), gap = small ? 24 : 40;
    return {X, x1, ys, ye: ys + (small ? 22 : 46), gap, N: max(3, floor((x1 - X - gap) / gap)), ly: A.y0 + (small ? 22 : 40), b0: X + gap * .6};
  };
  const lampsOf = (m, G) => (m.ui.pair ? [{E: RED, v: 8, x: mix(G.X, G.x1, m.small && m.ui.bar ? .2 : .27), t: m.small ? '빨강 세게' : '밝은 빨간빛'}, {E: VIO, v: 1.6, x: mix(G.X, G.x1, m.small && m.ui.bar ? .66 : .73), t: m.small ? '보라 약하게' : '약한 보랏빛'}] : [{E: VIO, v: 4, x: mix(G.X, G.x1, .5)}]);
  /* 카드 하나에 작은 그림 하나 */
  const CARDS = ['interference', 'diffraction', 'refraction', 'slit', 'photo', 'compton', 'edif'].map(M.find);
  const icon = (g, id, x, y, z) => {
    const ring = (a, b, r, c, p = -PI, q = PI) => { g.beginPath(); g.arc(a, b, r, p, q); g.strokeStyle = c; g.lineWidth = 2 * z; g.stroke(); }, P = '#16242c';
    if (id === 'interference') for (const s of [-1, 1]) { for (let r = 5; r < 26; r += 6) ring(x + s * 10 * z, y, r * z, gc(.75)); }
    if (id === 'diffraction') { pen.line(g, [[x - 14 * z, y - 24 * z], [x - 14 * z, y - 6 * z]], '#5b6974', 4 * z); pen.line(g, [[x - 14 * z, y + 6 * z], [x - 14 * z, y + 24 * z]], '#5b6974', 4 * z); for (let r = 9; r < 38; r += 8) ring(x - 14 * z, y, r * z, gc(.8), -1.1, 1.1); for (const k of [-32, -25]) pen.line(g, [[x + k * z, y - 14 * z], [x + k * z, y + 14 * z]], gc(.8), 2 * z); }
    if (id === 'refraction') { pen.box(g, x - 32 * z, y, 64 * z, 24 * z, 3, '#b9dcf0'); pen.line(g, [[x - 24 * z, y - 24 * z], [x, y]], gc(1), 3.4 * z); pen.arrow(g, x, y, x + 11 * z, y + 23 * z, gc(1), 3.4 * z); pen.line(g, [[x, y - 18 * z], [x, y + 20 * z]], '#8b97a2', 1.2, [3, 3]); }
    if (id === 'slit') { pen.box(g, x - 28 * z, y - 24 * z, 56 * z, 48 * z, 3, P); for (let i = -2; i < 3; i++) pen.box(g, x - 24 * z, y + i * 9 * z - 2 * z, 48 * z, 4 * z, 1, `rgba(150,235,125,${1 - abs(i) * .26})`); }
    if (id === 'photo') { pen.box(g, x - 32 * z, y + 10 * z, 64 * z, 14 * z, 2, '#aebbc5'); light.packet(g, x - 16 * z, y - 8 * z, .85, VIO, 0, z < 1); pen.arrow(g, x + 4 * z, y + 8 * z, x + 20 * z, y - 14 * z, 'rgba(35,96,196,.4)', 3 * z); pen.ball(g, x + 23 * z, y - 18 * z, 6 * z, C.blue); }
    if (id === 'compton') { ray(g, x - 20 * z, y, 0, 5 * z, 0, 1, 1, 5 * z); ray(g, x + 12 * z, y - 15 * z, -.9, 7 * z, 0, 1, 1, 5 * z); pen.arrow(g, x + 2 * z, y + 3 * z, x + 18 * z, y + 17 * z, 'rgba(35,96,196,.4)', 3 * z); pen.ball(g, x + 2 * z, y + 2 * z, 7 * z, C.blue); }
    if (id === 'edif') { pen.box(g, x - 28 * z, y - 24 * z, 56 * z, 48 * z, 3, P); pen.dot(g, x, y, 3.4 * z, '#bcdcff'); [9, 15, 21].forEach((r, i) => ring(x, y, r * z, `rgba(142,194,255,${.95 - i * .22})`)); }
  };
  const board = (g, w, h, m, sort) => {
    const {A, small} = m, X = A.x0 + (small ? 6 : 14), B = w - (small ? 6 : 26) - X, gp = small ? 6 : 14, cw = (B - gp * 3) / 4, y0 = A.y0 + (small ? 2 : 18), ch = (h - y0 - (small ? 8 : 24) - gp) / 2;
    CARDS.forEach((p, i) => {
      const row = +(i > 3), x = X + (row ? (cw + gp) / 2 : 0) + (i - row * 4) * (cw + gp), y = y0 + row * (ch + gp), kind = p.of === 'matter' ? 2 : +(p.kind === 'particle');
      g.save();
      g.shadowColor = 'rgba(90,70,20,.16)';
      g.shadowBlur = 8;
      g.shadowOffsetY = 2;
      pen.box(g, x, y, cw, ch, small ? 8 : 12, sort ? ['#dbe8fb', '#fbe0a4', '#f3dcf0'][kind] : '#fff');
      g.restore();
      const z = small ? .82 : clamp(min(cw / 92, (ch - 50) / 62), .9, 2.1);
      icon(g, p.id, x + cw / 2, y + (ch - (small ? 24 : 34) - (sort ? (small ? 14 : 22) : 0)) / 2 + (small ? 3 : 4), z * (sort ? .86 : 1));
      const px = small ? 12.5 : 16;
      pen.text(g, p.name.replace('이중 슬릿 무늬', small ? '이중 슬릿' : '이중 슬릿 무늬'), x + cw / 2, y + ch - (small ? 13 : 20) - (sort ? (small ? 15 : 23) : 0), px, {halo: 0, w: 600});
      if (sort) pen.text(g, ['빛의 파동성', '빛의 입자성', '물질의 파동성'][kind], x + cw / 2, y + ch - (small ? 12 : 18), small ? 12 : 15, {halo: 0, c: [WAVE, GRAIN, C.plum][kind], w: 600});
    });
  };
  const SAY = [['빛은 틈을 지나며<br>물결처럼 줄무늬를 만들어요', '빛은 부딪힐 때<br>한 알씩 에너지를 줘요'], ['전자도 줄무늬를 만들어요.<br>물질의 파동성이에요', '전자는 부딪힐 때<br>한 알씩 바람개비를 밀어요']];
  const sort = {
    k: '가려내기', nick: '실험마다 다른 모습', s: {q: 0, w: 0}, b: {q: 0, w: 0}, act: 'w', cols: '1fr 1.15fr 1.35fr',
    n: {
      q: {i: 1, at: [0, 0], n: '쏘는 것', opts: ['빛', '전자'], c: LEAF[1], col: s => (s.q ? C.blue : LEAF[1])},
      w: {i: 1, at: [0, 1], n: '하게 하는 일', opts: ['틈 통과', '충돌'], c: C.ink},
      F: {at: [1, 1], n: '드러나는 모습', plain: 1, c: WAVE, col: wet, f: s => s.w, fmt: v => (round(v) ? '알갱이' : '물결'), tag: () => '', e: s => (s.w ? '한 알씩 에너지를 주고받아요' : '겹쳐서 세지거나 지워져요')},
      R: {
        at: [2, .5], n: '이 실험이 보여 주는 성질', plain: 1, c: C.plum, f: s => s.q * 2 + s.w, tag: () => '',
        fmt: v => ['빛의 파동성', '빛의 입자성', '물질의 파동성', '전자의 입자성'][round(v)], e: s => ['간섭, 회절, 굴절, 편광', '광전 효과, 콤프턴 산란, 사진 건판', '전자선 회절, 전자의 이중 슬릿', '바람개비를 돌리는 전자'][s.q * 2 + s.w],
      },
    },
    l: [['q', 'R', '무엇의 성질인지'], ['w', 'F', '어떤 모습인지'], ['F', 'R']],
    enter(m) { const q = m.mem; Object.assign(q, {ph: [], el: [], up: {}, ac: [0, .5], n: still ? 3000 : 0, key: '', a: q.a || 0, t: q.t || 0, be: [], bc: 0}); },
    steps: [
      {
        k: '해 보기', h: '똑같은 빛에게<br>다른 일을 시켜 보세요', p: '아래에서 <b>하게 하는 일</b>을 「충돌」로 바꿔 보세요.',
        s: {q: 0, w: 0}, show: [], fix: ['q'], ui: {}, need: m => m.s.w === 1,
        a: {h: '틈을 지날 때는 물결,<br>부딪힐 때는 알갱이예요', p: '빛은 두 성질을 모두 가지고 있어요. 이것이 <b>빛의 이중성</b>이에요. 한 실험에서 두 성질이 함께 보이지는 않아요.', ui: {}, show: ['F', 'R']},
      },
      {
        k: '빛의 색', h: '밝은 빨간빛은 못 떼는 전자를<br>약한 보랏빛은 떼어 내요', p: '전자 하나는 광자 하나만 받아요. 1.9 eV짜리는 아무리 많이 와도 나트륨의 2.3 eV를 넘지 못해요. 세기는 광자의 수일 뿐, 한 알의 에너지는 색이 정해요.',
        s: {q: 0, w: 1}, fix: 1, show: ['F'], lit: ['w', 'F'], ui: {pair: 1, bar: 1},
      },
      {
        k: '전자', h: '전자도 틈을 지나면<br>줄무늬를 만들어요', p: '알갱이인 줄 알았던 전자도 물결처럼 겹쳐요. 이것은 빛이 아니라 전자, 곧 물질의 성질이에요. 그래서 <b>물질의 파동성</b>이라고 해요.',
        s: {q: 1, w: 0}, act: 'q', lit: ['q', 'F', 'R'], ui: {},
      },
      {k: '바꿔 보기', free: 1, h: ({s}) => SAY[s.q][s.w], p: '쏘는 것과 하게 하는 일을 바꿔 보세요. 네 가지 실험이 나와요.', s: {q: 1, w: 1}, act: 'w', ui: {}},
      {
        k: '문제', tasks: [
          {
            h: '<b>물질의 파동성</b>을 보여 주는<br>실험을 꾸며 보세요', p: '쏘는 것과 하게 하는 일을 고르고 확인을 눌러 보세요.',
            s: {q: 0, w: 1}, show: [], ui: {}, btn: '확인', ok: ({s}) => s.q === 1 && s.w === 0,
            yes: '맞았어요. 전자선 회절이에요', yp: '전자가 만든 무늬이니 빛의 성질이 아니에요. 이 단원에서는 빛의 입자성과 물질의 파동성을 짝지어 이중성을 완성해요.',
            no: ({s}) => (s.q ? '전자가 알갱이처럼 부딪히고 있어요. 물결의 모습은 언제 드러날까요?' : s.w ? '지금은 빛이 알갱이로 드러나는 실험이에요.' : '물결은 맞아요. 그런데 이것은 무엇의 물결일까요?'),
          },
          {
            h: '빛의 입자성을 보여 주는<br>현상으로만 짝지은 것은?', p: '빛이 알갱이라야 설명되는 것 두 개를 찾아보세요.',
            s: {q: 0, w: 1}, show: [], keep: 1, lit: [], fix: 1, ui: {board: 1}, after: {board: 2}, ask: M.EX_OPTIONS.map(o => o.join(',<br>')), ok: M.pickParticlePair(),
            yes: '맞았어요. 둘 다 광자가<br>전자와 하나씩 만나요', yp: '빛이 hf의 에너지를 가진 알갱이라야 설명돼요. 간섭, 회절, 굴절은 파동성이고, 전자선 회절은 빛이 아니라 전자의 파동성이에요.',
            why: ['둘 다 물결이 퍼지고 겹쳐서 생겨요.', '', '굴절은 빛의 속력이 달라져 물결이 꺾이는 현상이에요.', '이중 슬릿 무늬는 두 물결이 겹쳐서 생겨요.', '전자선 회절은 전자를 쏘아 얻은 무늬예요. 빛의 성질일까요?'],
          },
          {
            h: '빨간빛은 세게 비춰도 안 되고<br>보랏빛은 약해도 전자가 나와요', p: '이것은 빛의 어떤 성질로 설명될까요?',
            s: {q: 0, w: 1}, show: [], keep: 1, lit: [], fix: 1, ui: {pair: 1}, after: {bar: 1}, ask: ['파동성', '입자성'], ok: 1,
            yes: '맞았어요. 입자성이에요', yp: '전자는 광자 한 알의 에너지만 받아요. 빨간빛 한 알은 1.9 eV라 2.3 eV에 모자라고, 보랏빛 한 알은 3.1 eV라 하나만 와도 떼어 내요.',
            why: ['물결이라면 세게 비출수록 에너지가 쌓여서, 빨간빛으로도 전자가 나와야 해요.', ''],
          },
        ],
      },
    ],
    tick(m, e) {
      const q = m.mem, {s, ui} = m, key = `${s.q}${s.w}`;
      q.t = (q.t || 0) + e;
      if (q.key !== key) Object.assign(q, {key, n: still ? 3000 : 0, ph: [], el: [], up: {}, be: []});
      if (!s.w) { q.n = min(3000, (q.n || 0) + 800 * e); return; }
      if (!m.w || ui.board || !q.ph) return;
      if (s.q) {
        /* 바람개비: 전자가 위쪽 날개를 밀 때마다 돈다 */
        q.bc = (q.bc || 0) + e * 3.4;
        while (q.bc >= 1) { q.bc--; q.be.push({t: 0, y: random() * 2 - 1}); }
        q.be = q.be.filter(p => (p.t += e / 1.1) < 1.5);
        q.v = mix(q.v || 0, q.be.some(p => p.t > 1) ? 1.7 : .5, min(1, e * 2));
        q.a = (q.a || 0) + q.v * e;
        return;
      }
      const G = plateGeo(m), L = lampsOf(m, G);
      L.forEach((o, i) => {
        q.ac[i] = (q.ac[i] || 0) + o.v * e;
        while (q.ac[i] >= 1) { q.ac[i]--; const half = L.length > 1, n = half ? floor(G.N / 2) : G.N, j = floor(random() * n) + (half && i ? G.N - n : 0); q.ph.push({i, j, t: 0}); }
      });
      q.ph = q.ph.filter(p => {
        p.t += e / .8;
        if (p.t < 1) return true;
        const E = L[min(p.i, L.length - 1)].E;
        if (E >= NA) { const a = -PI * (.34 + .3 * random()); q.el.push({x: G.b0 + p.j * G.gap, y: G.ye, a, t: 0}); q.up[p.j] = {t: 0, E, out: 1}; } else if (!q.up[p.j]) q.up[p.j] = {t: 0, E};
        return false;
      });
      for (const j in q.up) if ((q.up[j].t += e) > .9) delete q.up[j];
      q.el = q.el.filter(p => (p.t += e) < 2.4);
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, q = m.mem, fs = m.fs, t = q.t || 0;
      ground(g, w, h);
      if (ui.board) { board(g, w, h, m, ui.board === 2); return; }
      if (!s.w) {
        const G = table(m);
        slits(g, m, G, {k: floor(q.n || 0), one: 0, at: () => 1, hit: q.n < 3000 ? .8 : 0, c: s.q ? ec : gc, e: s.q});
        if (!small) { pen.text(g, s.q ? '전자총' : '초록빛', G.lx - 14, G.cy + 52, 15, {c: s.q ? C.blue : LEAF[1], w: 600}); pen.text(g, '스크린(앞에서 본 모습)', G.sx + G.sw / 2, h - 17, 15, {halo: 0, c: C.soft}); }
        return;
      }
      if (s.q) {
        const A = m.A, X = A.x0 + (small ? 10 : 24), x1 = w - (small ? 12 : 40), R = small ? 46 : min(104, (h - A.y0) * .27), cx = mix(X, x1, .62), cy = A.y0 + (h - A.y0) * .56, by = cy - R * .72, gx = X + (small ? 44 : 78), th = cy + R + (small ? 10 : 18), tp = by - R * .72;
        /* 유리관과 레일 */
        pen.box(g, X, tp, x1 - X, th - tp + (small ? 12 : 22), (th - tp) / 2, 'rgba(206,226,238,.55)');
        g.strokeStyle = '#9db4c3';
        g.lineWidth = small ? 1.6 : 2.4;
        g.stroke();
        pen.line(g, [[X + (th - tp) * .32, th], [x1 - (th - tp) * .32, th]], '#8b98a3', small ? 3 : 5);
        gun(g, gx, by, small ? .55 : .85);
        for (let i = 0; i < 8; i++) {
          const a = (q.a || 0) + i * PI / 4, c = cos(a), n = sin(a);
          pen.line(g, [[cx, cy], [cx + c * R * .72, cy + n * R * .72]], '#9a7a55', small ? 2 : 3);
          pen.line(g, [[cx + c * R * .62, cy + n * R * .62], [cx + c * R, cy + n * R]], ['#e0a23a', '#cf7f3c'][i % 2], small ? 7 : 13);
        }
        pen.dot(g, cx, cy, small ? 6 : 10, '#5d6a76');
        for (const p of q.be || []) {
          const hx = cx - R * .28, y0 = by + p.y * R * .16;
          if (p.t < 1) { const x = mix(gx + 6, hx, p.t); pen.line(g, [[x - (small ? 12 : 22), y0], [x, y0]], ec(.3), small ? 6 : 10); pen.ball(g, x, y0, small ? 5 : 8, C.blue); } else { const z = (p.t - 1) / .5; pen.ball(g, hx - z * R * .5, y0 - R * .4 * z + R * .9 * z * z, small ? 5 : 8, C.blue, 1 - z); }
        }
        if (!small) { pen.text(g, '전자총', gx - 26, by + 40, 15, {c: C.blue, w: 600}); pen.text(g, '바람개비', cx, th + 38, 15, {halo: 0, c: C.soft}); }
        return;
      }
      /* 금속판과 광자 */
      const G = plateGeo(m), {X, x1, ys, ye, gap, N, ly, b0} = G, L = lampsOf(m, G), r = small ? 5 : 8;
      for (const o of L) { const c = light.rgb(o.E), W = ui.pair ? (x1 - X) * .24 : (x1 - X) * .44, k = g.createLinearGradient(0, ly, 0, ys); k.addColorStop(0, light.css(c, .06 + o.v * .035)); k.addColorStop(1, light.css(c, .03 + o.v * .018)); pen.area(g, [[o.x - 12, ly], [o.x + 12, ly], [o.x + W, ys], [o.x - W, ys]], k); }
      pen.fade(g, 0, ys, w, h - ys, '#c6d0d8', '#adbac4', '#93a2af');
      g.fillStyle = '#eef2f5';
      g.fillRect(0, ys, w, small ? 2 : 3);
      if (!small) pen.text(g, '나트륨', 24, h - 16, 15, {al: 'left', halo: 0, c: '#36444f'});
      for (let j = 0; j < N; j++) {
        const x = b0 + j * gap, u = (q.up || {})[j];
        if (u && u.out) { if (u.t > .5) pen.ball(g, x, ye, r, C.blue, (u.t - .5) / .4); continue; }
        pen.ball(g, x, ye - (u ? sin(min(1, u.t / .7) * PI) * (ye - ys) * .75 : 0) + sin(t * 5 + j * 1.9), r, C.blue);
      }
      for (const p of q.ph || []) { const o = L[min(p.i, L.length - 1)], tx = b0 + p.j * gap, z = p.t; light.packet(g, mix(o.x, tx, z), mix(ly, ye, z), atan2(ye - ly, tx - o.x), o.E, t, small); }
      for (const p of q.el || []) { const v = (small ? 95 : 175) * p.t, x = p.x + cos(p.a) * v, y = p.y + sin(p.a) * v, al = clamp((y - m.A.y0 * .7) / 40, 0, 1); if (al && y < ys + r) { pen.line(g, [[x - cos(p.a) * r * 2.4, y - sin(p.a) * r * 2.4], [x, y]], ec(.32 * al), r * 1.2); pen.ball(g, x, y, r, C.blue, al); } }
      L.forEach((o, i) => { light.lamp(g, o.x, ly, PI / 2, light.css(light.rgb(o.E)), small ? .62 : 1); pen.chip(g, o.t || '보랏빛', o.x + (small ? 22 : 40), ly - (small ? 12 : 22), small ? 13 : 15, {al: 'left', c: light.dark(o.E), W: ui.pair && !i ? L[1].x - (small ? 20 : 36) : x1 + 40}); });
      if (ui.bar) {
        /* 광자 한 알의 에너지와 떼어 내는 데 드는 에너지 */
        const bx = x1 + (small ? 12 : 34), y0 = ys - (small ? 14 : 26), k = (y0 - m.A.y0 - (small ? 34 : 60)) / 3.4, bw = small ? 28 : 48;
        pen.box(g, bx - (small ? 6 : 14), m.A.y0 + (small ? 2 : 14), w - bx - (small ? 0 : 6), y0 - m.A.y0 + (small ? 6 : 4), 12, 'rgba(255,255,255,.9)');
        [[RED, '빨강'], [VIO, '보라']].forEach(([E, n], i) => { const x = bx + (small ? 6 : 12) + i * (bw + (small ? 16 : 30)); pen.box(g, x, y0 - 4 - E * k, bw, E * k, 3, light.css(light.rgb(E))); pen.text(g, num(E, 1), x + bw / 2, y0 - 4 - E * k - (small ? 9 : 13), small ? 13 : 16, {c: light.dark(E), w: 600}); });
        const y = y0 - 4 - NA * k;
        pen.line(g, [[bx - 2, y], [bx + bw * 2 + (small ? 28 : 54), y]], C.ink, small ? 2 : 2.6, [6, 5]);
        pen.text(g, small ? '2.3 필요' : '2.3 eV 필요', bx, y - (small ? 10 : 13), small ? 12.5 : 14.5, {al: 'left', w: 600});
        pen.text(g, small ? '한 알(eV)' : '한 알의 에너지 (eV)', bx, m.A.y0 + (small ? 14 : 34), small ? 12.5 : 14.5, {al: 'left', halo: 0, c: C.soft});
      }
    },
  };

  Flow.add('III2-01', {parts: [single, crash, sort]});
})();
