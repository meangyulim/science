/* E12-01 정전기 유도와 유전분극
   ① 도체: 문지른 플라스틱 막대와 대전되지 않은 알루미늄 캔(옆에서 본 동그란 바닥), 검전기.
   ② 부도체: 문지른 풍선과 벽. 벽의 단면에서 분자마다 전자가 조금씩 치우친다.
   계산은 E12-01-model.js (힘의 크기는 모형 값) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.E12_01;
  const {min, max, abs, round, PI, sin, cos, exp, hypot} = Math;
  const POS = C.red, NEG = '#2a6fb0', DIST = C.green, MOVE = C.plum, FO = C.orange, FOT = C.orangeT, GREY = '#76838f';
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const ease = k => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };
  const tone = q => (q > 0 ? POS : NEG);
  const veil = (g, m, h, c = '250,249,254') => {
    const {A} = m;
    if (!A.x0) return;
    const s = g.createLinearGradient(A.x0 - 76, 0, A.x0 + 8, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, A.x0 - 75, h);
    g.fillStyle = s; g.fillRect(A.x0 - 76, 0, 84, h);
  };
  const sgn = (g, x, y, r, neg, c, wd) => { const w = wd || max(1.8, r * .42); pen.line(g, [[x - r, y], [x + r, y]], c, w); if (!neg) pen.line(g, [[x, y - r], [x, y + r]], c, w); };
  const ion = (g, x, y, r, a = 1) => { g.save(); g.globalAlpha *= a; pen.dot(g, x, y, r, 'rgba(194,58,43,.16)'); sgn(g, x, y, r * .5, 0, POS); g.restore(); };
  const elec = (g, x, y, r, a = 1) => { g.save(); g.globalAlpha *= a; pen.dot(g, x, y, r, '#fff'); pen.dot(g, x, y, r * .9, '#3f82c6'); sgn(g, x, y, r * .5, 1, '#fff', max(1.6, r * .28)); g.restore(); };
  const room = (g, w, h, yb, sm) => {
    pen.fade(g, 0, 0, w, yb, '#e8e1f7', '#faf8fe');
    pen.fade(g, 0, yb, w, h - yb, '#e6d3b6', '#d5bd98');
    g.fillStyle = '#c3a67c'; g.fillRect(0, yb, w, sm ? 2 : 3);
  };
  /* 주먹 쥔 손. (x, y) 는 손의 가운데, 팔은 왼쪽으로 */
  const fist = (g, x, y, s, flip = 1) => {
    pen.box(g, x - (flip > 0 ? 3.2 : -.7) * s, y - .62 * s, 2.5 * s, 1.24 * s, .2 * s, '#6a7fb5');
    pen.box(g, x - (flip > 0 ? .95 : -.55) * s, y - .7 * s, .4 * s, 1.4 * s, .15 * s, '#53659a');
    pen.box(g, x - .62 * s, y - .72 * s, 1.24 * s, 1.44 * s, .42 * s, '#f0c39c');
    for (let i = 0; i < 4; i++) { pen.box(g, x - .46 * s + i * .25 * s * flip - (flip < 0 ? -.68 * s : 0), y - .82 * s, .24 * s, 1.1 * s, .12 * s, i % 2 ? '#edba90' : '#f3cba8'); }
  };
  const finger = (g, x, y, s) => {
    /* 오른쪽에서 뻗은 손가락. (x, y) 는 손끝 */
    pen.box(g, x + 2.2 * s, y - .75 * s, 4 * s, 1.7 * s, .5 * s, '#6a7fb5');
    pen.box(g, x + 1.25 * s, y - .6 * s, 1.5 * s, 1.4 * s, .45 * s, '#f0c39c');
    pen.box(g, x, y - .28 * s, 1.9 * s, .5 * s, .25 * s, '#f3cba8');
    for (const k of [.12, .44]) pen.box(g, x + 1.1 * s, y + k * s, .75 * s, .32 * s, .16 * s, '#edba90');
    pen.box(g, x + .04 * s, y - .22 * s, .26 * s, .24 * s, .1 * s, '#fbe3cf');
  };
  /* 문지른 플라스틱 막대. x 는 오른쪽 끝 */
  const rod = (g, x, y, q, L, r, sm) => {
    const s = g.createLinearGradient(0, y - r, 0, y + r);
    s.addColorStop(0, '#ffffff'); s.addColorStop(.35, '#e9edf3'); s.addColorStop(1, '#b7c1cd');
    pen.box(g, x - L, y - r, L, r * 2, r * .35, s);
    oval(g, x, y, r * .34, r, '#cdd6e0'); oval(g, x, y, r * .2, r * .66, '#8894a2');
    const n = round(abs(q) / 100 * 8);
    for (let i = 0; i < n; i++) { const X = x - r * .75 - (i >> 1) * r * 1.35, Y = y + (i % 2 ? .5 : -.5) * r; if (q < 0) elec(g, X, Y, r * .4); else { pen.dot(g, X, Y, r * .4, '#fff'); pen.dot(g, X, Y, r * .36, '#d2503f'); sgn(g, X, Y, r * .2, 0, '#fff', max(1.6, r * .12)); } }
    fist(g, x - L + r * .3, y, r * (sm ? 1.5 : 1.55));
  };
  /* 알루미늄 캔의 바닥. k 는 쏠린 정도(−1~1, +면 전자가 오른쪽으로), turn 굴러간 각 */
  const can = (g, x, y, R, k, o = {}) => {
    g.save();
    oval(g, x, y + R + 2, R * .8, R * .07, 'rgba(70,50,40,.22)');
    const s = g.createLinearGradient(x - R, y - R, x + R, y + R);
    s.addColorStop(0, '#f6f8fb'); s.addColorStop(.45, '#c9d2dc'); s.addColorStop(1, '#93a0ae');
    pen.dot(g, x, y, R, s);
    pen.dot(g, x, y, R * .8, '#e3e9ef');
    const q = g.createRadialGradient(x - R * .2, y - R * .2, R * .1, x, y, R * .76);
    q.addColorStop(0, '#fbfcfe'); q.addColorStop(1, '#cfd8e1');
    pen.dot(g, x, y, R * .74, q);
    g.translate(x, y); g.rotate(o.turn || 0);
    if (!o.plain) { oval(g, 0, -R * .06, R * .17, R * .3, '#9aa8b7'); oval(g, 0, -R * .2, R * .09, R * .1, '#e3e9ef'); oval(g, 0, R * .1, R * .08, R * .08, '#7f8d9c'); pen.line(g, [[-R * .28, R * .3], [0, R * .42], [R * .28, R * .3]], '#aab6c3', max(1.2, R * .02)); }
    g.restore();
    if (o.bare) return;
    const N = o.n || 24, r = R * (o.small ? .15 : .115);
    for (let i = 0; i < N; i++) { const a = 2 * PI * (i + .5) / N; ion(g, x + cos(a) * R * .9, y + sin(a) * R * .9, r * 1.1, 1); }
    for (let i = 0; i < N; i++) { const a = 2 * PI * (i + .5) / N, b = a - k * sin(a), wob = still ? 0 : sin(o.t * 3 + i * 1.7) * .02; elec(g, x + cos(b + wob) * R * .9, y + sin(b + wob) * R * .9, r); }
  };
  const lean = (q, d) => -Math.sign(q) * .86 * min(1, M.moved(q, d) / 62);

  /* ═══ ① 도체 ═══ */
  const geo = m => {
    const {w, h, A, small} = m, W = w - A.x0, z = small ? W / 28 : clamp(W / 27, 20, 31), yb = h - (small ? 24 : 96), R = M.R * z, cy = yb - R;
    return {z, yb, R, cx: A.x0 + W * (small ? .76 : .74), cy, r: small ? 9 : 17, L: small ? 82 : 170};
  };
  const px = (m, F) => clamp(F * (m.small ? 2.3 : 5), 5, m.small ? 80 : 180);
  const forces = (g, m, G, q, d, x) => {
    const {small, fs, w} = m, a = M.pull(q, d), b = M.push(q, d), wd = small ? 4.5 : 8, y = G.cy;
    const L1 = px(m, a), L2 = min(px(m, b), w - (x + G.R) - 12);
    pen.line(g, [[x - G.R * .9, y], [x - G.R * .9 - L1 + 10, y]], 'rgba(255,255,255,.85)', wd + 4); pen.arrow(g, x - G.R * .9, y, x - G.R * .9 - L1, y, FO, wd);
    pen.line(g, [[x + G.R * .9, y], [x + G.R * .9 + L2 - 10, y]], 'rgba(255,255,255,.85)', wd + 4); pen.arrow(g, x + G.R * .9, y, x + G.R * .9 + L2, y, GREY, wd);
    pen.chip(g, `당김 ${num(a, 1)}`, x - G.R * .9 - L1 / 2, y + (small ? 20 : 32), small ? 13 : fs, {c: FOT, W: w});
    pen.chip(g, `밀림 ${num(b, 1)}`, x + G.R * .9 + L2 / 2, y + (small ? 20 : 32), small ? 13 : fs, {c: C.soft, W: w});
  };
  const P0 = {q: -80, d: 3};
  const metal = {
    k: '도체', nick: '금속 캔', s: P0, b: P0, act: 'd', cols: '1.1fr 1fr 1.25fr',
    n: {
      q: {i: 1, at: [0, 0], n: '막대의 전하', u: 'nC', min: -100, max: 100, step: 20, x0: -100, c: NEG, col: s => (s.q > 0 ? POS : s.q < 0 ? NEG : GREY), fmt: v => (v > 0 ? '+' : '') + num(v)},
      d: {i: 1, at: [0, 1], n: '막대까지의 거리', u: 'cm', min: 2, max: 9, step: 1, x0: 1.7, c: DIST},
      S: {at: [1, .5], n: '쏠린 전하', u: 'nC', c: MOVE, f: s => M.moved(s.q, s.d), e: s => `막대 전하의 ${num(M.share(s.d) * 100)}%`},
      F: {at: [2, .5], n: '끌려가는 힘', u: 'mN', d: 1, c: FO, t: FOT, f: s => M.net(s.q, s.d), e: s => `당김 ${tint(FOT, num(M.pull(s.q, s.d), 1))} − 밀림 ${num(M.push(s.q, s.d), 1)}`},
    },
    l: [['q', 'S', '셀수록 많이 쏠려요'], ['d', 'S', '가까울수록 많이 쏠려요'], ['S', 'F', '가까운 쪽이 이겨요']],
    steps: [
      {
        k: '예상', h: '대전되지 않은 금속 캔에<br>대전된 막대를 대면?', p: '털가죽으로 문질러 −로 대전시킨 막대를 빈 알루미늄 캔 가까이 가져가요. 캔에는 닿지 않아요.',
        s: {q: -80, d: 6}, b: {q: -80, d: 6}, show: [], lit: [], fix: 1, ui: {bare: 1}, ask: ['막대 쪽으로 굴러와요', '밀려나요', '꿈쩍도 않아요'],
        a: {h: '닿지도 않았는데<br>캔이 막대를 따라와요', show: [], ui: {bare: 1, roll: 1}, p: ['맞아요. 캔은 대전되어 있지도 않은데 왜 끌려올까요? 캔 속의 전자를 들여다볼게요.', '−가 −를 밀어낼 것 같지요. 그런데 캔에는 +도 똑같이 들어 있어요.', '전하의 합이 0이니 힘도 0일 것 같지요. 그런데 합이 0이어도 끌려와요.']},
        go: '왜 끌려올까요?',
      },
      {
        k: '쏠림', h: '캔 속의 전자가<br>막대에서 먼 쪽으로 밀려요', p: '금속에는 자유롭게 돌아다니는 전자가 있어요. 전자가 밀려 간 자리에는 +가 드러나요. 전자의 수는 그대로라서 캔 전체는 여전히 0이에요. 이것을 <b>정전기 유도</b>라고 해요.',
        s: P0, b: P0, show: ['S'], lit: ['q', 'd', 'S'], fix: 1, ui: {come: 1, tell: 1},
      },
      {
        k: '힘', h: '가까운 +를 당기는 힘이<br>먼 −를 미는 힘보다 커요', p: '드러난 +와 모인 −는 양이 똑같아요. 하지만 전기력은 가까울수록 세서, 가까운 +를 당기는 힘 14.2 mN이 먼 −를 미는 힘 8.0 mN을 이겨요. 힘의 크기는 모형 값이에요.',
        s: P0, b: P0, show: ['S', 'F'], lit: ['S', 'F'], fix: 1, ui: {force: 1},
      },
      {
        k: '부호', h: '+막대를 대도<br>캔은 끌려와요', p: '이번에는 전자가 막대 쪽으로 몰려와서 가까운 쪽이 −가 돼요. 언제나 가까운 쪽에 <b>다른 부호</b>가 모이니 끌리기만 해요. 힘 그래프도 양쪽이 똑같지요.',
        s: {q: 80, d: 3}, b: P0, act: 'q', show: ['S', 'F'], lit: ['q', 'S', 'F'], fix: 1, ui: {force: 1, nt: 1},
      },
      {
        k: '검전기', h: '가까이 대기만 해도<br>금속박이 벌어져요', p: '금속판의 전자가 아래로 밀려 내려가 두 장의 금속박에 모여요. 같은 −끼리 밀어내니 벌어지지요. 막대를 끌어서 멀리 하면 다시 오므라들어요.',
        s: P0, b: P0, show: ['S'], lit: ['q', 'd', 'S'], fix: ['q'], ui: {scope: 1, grab: 1},
      },
      {
        k: '접지', h: '손을 대면 전자가 빠져나가<br>검전기가 대전돼요', p: '막대에 밀린 전자가 손을 타고 몸과 땅으로 나가요. 손을 먼저 떼고 막대를 치우면 전자가 모자란 채로 남아요. 닿지 않고도 +로 대전된 거예요.',
        s: P0, b: P0, show: ['S'], lit: [], fix: 1, ui: {scope: 1, ground: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.q ? `${num(s.d)} cm까지 대면<br>${num(M.net(s.q, s.d), 1)} mN으로 끌려와요` : '대전되지 않은 막대로는<br>아무 일도 없어요'), p: '막대를 끌어 보세요. 가까이 갈수록 쏠리는 전하도 많아지고 두 힘의 차이도 커져서 힘이 아주 빠르게 세져요. 캔을 반지름 3 cm 금속 공으로 본 모형 값이에요.',
        s: {q: -80, d: 4}, b: {q: -80, d: 6}, ui: {force: 1, grab: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '막대에 끌려온 은박지 공은<br>반드시 반대로 대전돼 있을까요?', p: '−막대를 가까이 했더니 가벼운 은박지 공이 끌려왔어요.',
            s: P0, b: P0, show: [], lit: [], keep: 1, fix: 1, ui: {foil: 1}, after: {foil: 2}, ask: ['반드시 +로 대전', '반드시 −로 대전', '중성일 수도 있음'], ok: 2,
            yes: '맞았어요. 중성이어도 끌려와요', yp: '중성인 금속도 정전기 유도로 끌려와요. 그래서 끌린다는 것만으로는 대전되었는지 알 수 없어요. 밀려나야 같은 부호로 대전되었다고 말할 수 있어요.',
            why: ['+로 대전된 공도 끌려와요. 하지만 캔은 대전되지 않았는데도 끌려왔지요.', '같은 부호라면 밀려나요.', ''],
          },
          {
            h: '검전기에 +막대를 대면<br>금속박은 어떻게 될까요?', p: '검전기는 대전되지 않은 상태예요. 막대는 금속판에 닿지 않아요.',
            s: {q: 80, d: 3}, b: {q: 80, d: 3}, act: 'q', show: [], lit: [], keep: 1, fix: 1, ui: {scope: 1, shut: 1}, after: {shut: 0}, ask: ['+로 벌어져요', '−로 벌어져요', '오므라든 채예요'], ok: 0,
            yes: '맞았어요. +로 벌어져요', yp: '전자가 금속판 쪽으로 끌려 올라가니 금속박에는 +만 남아요. 두 장 모두 +라서 서로 밀어내요.',
            why: ['', '−가 내려가는 것은 막대가 −일 때예요. +막대는 전자를 끌어올려요.', '금속박에서 전자가 빠져나가면 무엇이 남을까요?'],
          },
          {
            h: '주유소에서 기름을 넣기 전에<br>금속 패드를 만지는 까닭은?', p: '겨울에 자동차에서 내리면 몸에 전하가 쌓여 있을 때가 많아요.',
            s: P0, b: P0, show: [], lit: [], keep: 1, fix: 1, ui: {pad: 1}, after: {pad: 2}, ask: ['몸의 전하를 땅으로 보내려고', '몸에 전하를 채우려고', '손을 따뜻하게 하려고'], ok: 0,
            yes: '맞았어요. 전하를 미리 흘려보내요', yp: '패드는 땅에 이어진 도체예요. 전하가 패드를 지나 땅으로 빠져나가서, 주유구 가까이에서 불꽃이 튀는 일을 막아요.',
            why: ['', '전하가 쌓여 있으면 금속에 가까이 갈 때 불꽃이 튈 수 있어요.', '차가운 금속이라 손은 오히려 시려요. 금속이 땅에 이어져 있다는 데 주목하세요.'],
          },
          {
            h: '−100 nC 막대로 3 mN보다<br>세게 당기는 가장 먼 거리는?', p: '막대를 끌어 거리를 정하고 확인을 눌러 보세요. 9 cm에서는 0.2 mN이에요.',
            s: {q: -100, d: 9}, b: {q: -100, d: 9}, show: ['S'], fix: ['q'], ui: {grab: 1}, after: {force: 1}, btn: '확인', ok: m => m.s.d === 4,
            yes: '맞았어요. 4 cm예요', yp: '4 cm에서 3.9 mN, 5 cm에서는 1.9 mN이에요. 거리가 조금만 달라져도 힘은 크게 달라져요.',
            no: ({s}) => (s.d > 4 ? `${num(s.d)} cm에서는 ${num(M.net(s.q, s.d), 1)} mN이에요. 더 가까이 대 보세요.` : `${num(s.d)} cm에서는 ${num(M.net(s.q, s.d), 1)} mN이라 충분해요. 조금 더 멀어도 될까요?`),
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.grab) return [];
      if (m.ui.scope) { const S = scopeGeo(m); return [{id: 'd', x: S.px - (m.s.d - 1) * S.z - S.pw - S.r * 1.5, y: S.py, r: 46}]; }
      const G = geo(m); return [{id: 'd', x: G.cx - G.R - m.s.d * G.z - (m.small ? 30 : 58), y: G.cy, r: 48}];
    },
    pull(m, id, x) {
      let d;
      if (m.ui.scope) { const S = scopeGeo(m); d = (S.px - S.pw - S.r * 1.5 - x) / S.z + 1; } else { const G = geo(m); d = (G.cx - G.R - (m.small ? 30 : 58) - x) / G.z; }
      m.set({d: clamp(round(d), 2, 9)}, 'd');
    },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs} = m;
      if (ui.scope) return scope(g, w, h, m);
      if (ui.pad) return pump(g, w, h, m);
      const G = geo(m), {z, R, cy, r, L} = G;
      room(g, w, h, G.yb, small);
      let x = G.cx, d = s.d, turn = 0;
      if (ui.roll) { const t = still ? 9 : m.t % 6, D = (still ? .55 : ease((t - .6) / 2.6)) * 4.8 * z; x -= D; turn = -D / R; d = s.d - D / z; }
      if (ui.come && !still) { const t = m.t % 8; d = t < 7.2 ? mix(11, s.d, ease((t - .5) / 1.9)) : mix(s.d, 11, ease((t - 7.2) / .8)); }
      const tip = G.cx - R - (ui.roll ? s.d : d) * z;
      if (ui.foil) return foil(g, w, h, m, G);
      /* 거리 */
      const yd = cy - R - (small ? 10 : 24);
      rod(g, tip, cy, s.q, L, r, small);
      if (!ui.bare) can(g, x, cy, R, lean(s.q, d), {t: m.t, small, plain: 1, n: small ? 18 : 24}); else can(g, x, cy, R, 0, {bare: 1, turn});
      if (!ui.roll && !ui.come && !ui.force) { const Y = cy + R * .78; pen.span(g, tip, Y, x - R, Y, DIST, small ? 2.4 : 3.6, small ? 4 : 7); pen.chip(g, `${num(s.d)} cm`, (tip + x - R) / 2, Y + (small ? 16 : 24), fs, {c: DIST, W: w}); }
      if (ui.tell && d < s.d + 1.5) {
        pen.chip(g, '+가 드러나요', x - R * (small ? .2 : .75), cy - R - (small ? 14 : 26), small ? 13 : fs, {c: POS, W: w, al: small ? 'right' : 'center'});
        pen.chip(g, '−가 모여요', x + R * (small ? .2 : .95), cy - R - (small ? 14 : 26), small ? 13 : fs, {c: NEG, W: w, al: small ? 'left' : 'center'});
        pen.chip(g, '전체는 0', x, cy, small ? 13 : fs, {c: C.soft, W: w});
      }
      if (ui.force && s.q) {
        forces(g, m, G, s.q, s.d, x);
        const F = M.net(s.q, s.d), LF = px(m, F), Y = cy - R - (small ? 14 : 28);
        pen.arrow(g, x + LF / 2, Y, x - LF / 2, Y, FO, small ? 6 : 11);
        pen.chip(g, `${num(F, 1)} mN`, x + LF / 2 + (small ? 8 : 14), Y, fs + (small ? 0 : 1), {al: 'left', c: FOT, W: w});
      }
      if (ui.grab) for (const k of metal.knobs(m)) pen.knob(g, k.x, k.y, DIST, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
      if (ui.bare && !ui.roll) pen.chip(g, '전하의 합 0', x, cy - R - (small ? 14 : 26), fs, {c: C.soft, W: w});
      veil(g, m, h);
    },
  };
  /* 검전기 */
  const scopeGeo = m => {
    const {w, h, A, small} = m, W = w - A.x0, H = h - A.y0, x = A.x0 + W * (small ? .6 : .58), yb = h - (small ? 10 : 30), py = A.y0 + H * (small ? .17 : .2);
    return {px: x, py, yb, pw: small ? 34 : 62, z: small ? 11 : 24, r: small ? 9 : 17, L: small ? 80 : 160, fl: small ? 44 : 82, top: A.y0 + H * .42, lv: A.y0 + H * (small ? .52 : .54), ll: H * (small ? .3 : .29)};
  };
  const scope = (g, w, h, m) => {
    const {s, ui, small, fs} = m, S = scopeGeo(m), {px: X, py, yb} = S, r = small ? 5.4 : 9.5;
    room(g, w, h, yb - (small ? 4 : 10), small);
    let d = s.d, open = ui.shut ? 0 : M.moved(s.q, s.d) / 62, leaf = -Math.sign(s.q) * -1, plate = 1, ph = 0, t = 0;
    leaf = Math.sign(s.q);                                             // 금속박에는 막대와 같은 부호가 모인다
    if (ui.ground) {
      t = still ? 9.5 : m.t % 11;
      ph = t < 2.4 ? 0 : t < 5.4 ? 1 : t < 7 ? 2 : 3;
      if (ph === 1) open *= 1 - ease((t - 3) / 1.4);
      if (ph === 2) open = 0;
      if (ph === 3) { const k = ease((t - 7.2) / 1.4); d = mix(s.d, 13, k); open = .5 * k; leaf = 1; plate = mix(1, .4, k); }
    }
    const tip = X - S.pw - (d - 1) * S.z, th = .82 * clamp(open, 0, 1);
    /* 유리병 */
    g.save();
    const gx = S.fl, y0 = S.top, y1 = yb - (small ? 4 : 10);
    const glass = () => { g.beginPath(); g.moveTo(X - gx * .34, y0 - (small ? 9 : 18)); g.lineTo(X - gx * .34, y0 + 4); g.bezierCurveTo(X - gx * .4, y0 + (y1 - y0) * .2, X - gx, y0 + (y1 - y0) * .2, X - gx, y0 + (y1 - y0) * .55); g.lineTo(X - gx, y1 - 8); g.quadraticCurveTo(X - gx, y1, X - gx + 10, y1); g.lineTo(X + gx - 10, y1); g.quadraticCurveTo(X + gx, y1, X + gx, y1 - 8); g.lineTo(X + gx, y0 + (y1 - y0) * .55); g.bezierCurveTo(X + gx, y0 + (y1 - y0) * .2, X + gx * .4, y0 + (y1 - y0) * .2, X + gx * .34, y0 + 4); g.lineTo(X + gx * .34, y0 - (small ? 9 : 18)); g.closePath(); };
    glass(); g.fillStyle = 'rgba(214,232,246,.55)'; g.fill(); g.strokeStyle = '#9dbbd2'; g.lineWidth = small ? 1.8 : 3; g.stroke();
    g.restore();
    /* 금속 막대, 마개, 금속박 */
    pen.line(g, [[X, py], [X, S.lv]], '#8894a2', small ? 4.5 : 8); pen.line(g, [[X - 1, py], [X - 1, S.lv]], '#dfe6ed', small ? 1.4 : 2.4);
    pen.box(g, X - gx * .4, y0 - (small ? 13 : 25), gx * .8, small ? 11 : 20, 4, '#a4794a');
    for (const q of [-1, 1]) {
      const a = th * q, ex = X + q * 2 + sin(a) * S.ll, ey = S.lv + cos(a) * S.ll, nx = cos(a), ny = -sin(a), b = small ? 6 : 11;
      pen.area(g, [[X + q * 2, S.lv - 3], [X + q * 2 + nx * b * q, S.lv - 3 + ny * b * q], [ex + nx * b * q, ey + ny * b * q], [ex, ey]], q > 0 ? '#e3b84a' : '#efcb66');
      const k = min(3, round(open * 4.2));
      for (let i = 0; i < k; i++) { const u = .42 + i * .24, x = X + q * (small ? 5 : 8) + sin(a) * S.ll * u + nx * b * .2 * q, y = S.lv + cos(a) * S.ll * u; if (leaf < 0) elec(g, x, y, r * .8); else { pen.dot(g, x, y, r * .8, '#fff'); ion(g, x, y, r * .95); } }
    }
    /* 금속판과 드러난 전하 */
    oval(g, X, py + (small ? 3 : 5), S.pw, small ? 8 : 14, '#7d8a98'); oval(g, X, py, S.pw, small ? 8 : 14, '#dbe2ea'); oval(g, X, py - 1, S.pw * .86, small ? 5.6 : 10, '#eef2f6');
    if (!ui.shut) { const n = ph === 3 ? 3 : 5; for (let i = 0; i < n; i++) { const x = X + S.pw * .72 * (n === 3 ? (i - 1) * .8 : (i - 2) / 2.2), y = py - (small ? 1 : 2); if (leaf < 0 || ui.ground) { pen.dot(g, x, y, r * .8, '#fff'); ion(g, x, y, r); } else elec(g, x, y, r * .85); } }
    rod(g, tip, py, s.q, S.L, S.r, small);
    if (ui.ground) {
      const near = ph === 1 ? 1 : ph === 0 ? ease((t - 1.6) / .8) : ph === 2 ? 1 - ease((t - 5.7) / .8) : 0, fx = X + S.pw * .7 + (1 - near) * (small ? 40 : 110), sz = small ? 17 : 30;
      if (near > .02) {
        g.save(); g.globalAlpha = min(1, near * 2); finger(g, fx, py - (small ? 6 : 11), sz); g.restore();
        if (ph === 1) for (let i = 0; i < 6; i++) { const u = clamp((t - 2.7 - i * .3) / 1.5, 0, 1); if (u <= 0 || u >= 1) continue; const p = [[X, S.lv + S.ll * .6], [X, py], [fx + sz * .3, py - (small ? 6 : 11)], [fx + sz * 4.4, py - 2]], k = u * 3, j = min(2, k | 0); elec(g, mix(p[j][0], p[j + 1][0], k - j), mix(p[j][1], p[j + 1][1], k - j), r * .85); }
      }
      const cap = [['① 막대를 가까이 대요', C.ink], ['② 손을 대면 전자가 나가요', NEG], ['③ 손을 먼저 떼요', C.ink], ['④ 막대를 치우면 +로 대전', POS]][ph];
      pen.chip(g, cap[0], small ? w * .5 : X, small ? h - 15 : yb - (small ? 14 : 4), small ? 13 : fs, {c: cap[1], W: w});
    } else {
      if (!small || !ui.grab) pen.chip(g, '금속박', X + S.fl + (small ? 6 : 14), S.lv + S.ll * .7, small ? 13 : 15, {al: 'left', c: C.soft, W: w});
      pen.chip(g, '금속판', X + S.pw + (small ? 6 : 14), py, small ? 13 : 15, {al: 'left', c: C.soft, W: w});
    }
    if (ui.grab) for (const k of metal.knobs(m)) pen.knob(g, k.x, k.y, DIST, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    veil(g, m, h);
  };
  /* 실에 매단 은박지 공 */
  const foil = (g, w, h, m, G) => {
    const {small, fs, ui, s} = m, X = G.cx - (small ? 6 : 30), y0 = m.A.y0 + (small ? 2 : -10), L = (G.yb - y0) * .62, th = still ? .3 : .3 + .02 * sin(m.t * 2), R = small ? 19 : 38, x = X - sin(th) * L, y = y0 + cos(th) * L;
    pen.box(g, X - (small ? 34 : 70), y0 - 5, small ? 68 : 140, small ? 6 : 10, 3, '#9a8a78');
    pen.line(g, [[X, y0], [X, y0 + L]], 'rgba(120,130,150,.45)', 1.5, [4, 5]);
    pen.line(g, [[X, y0], [x, y]], '#6d7a88', small ? 1.4 : 2);
    rod(g, x - R - (small ? 24 : 58), y, s.q, G.L, G.r, small);
    const p = Array.from({length: 13}, (_, i) => { const a = i * 2 * PI / 13, k = R * (.9 + .12 * sin(i * 5.3)); return [x + cos(a) * k, y + sin(a) * k]; });
    pen.area(g, p, '#cbd3dc'); for (let i = 0; i < 13; i++) pen.line(g, [p[i], [x + sin(i * 9) * R * .3, y + cos(i * 7) * R * .3]], i % 2 ? '#eef2f6' : '#a3afbc', small ? 1.2 : 2);
    if (ui.foil === 2) {
      for (let i = 0; i < 5; i++) { const a = (i - 2) * .38; ion(g, x - cos(a) * R * .98, y + sin(a) * R * .98, small ? 6 : 10); elec(g, x + cos(a) * R * .98, y + sin(a) * R * .98, small ? 4.6 : 8); }
      pen.chip(g, '합은 0', x + R + (small ? 24 : 48), y, fs, {c: C.soft, W: w});
    }
    veil(g, m, h);
  };
  /* 주유소의 정전기 방지 패드 */
  const pump = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, yb = h - (small ? 18 : 48), X = k => A.x0 + W * k, H = yb - A.y0, bx = X(small ? .62 : .6), bw = small ? 82 : 170, by = A.y0 + H * .06;
    pen.fade(g, 0, 0, w, yb, '#dfe9f7', '#f8fafe'); pen.fade(g, 0, yb, w, h - yb, '#cfd3d8', '#b9bfc6');
    pen.box(g, bx, by, bw, yb - by, small ? 6 : 12, '#e9edf2'); pen.box(g, bx, by, bw, H * .15, small ? 6 : 12, '#2f7fc0'); pen.box(g, bx + bw * .12, by + H * .2, bw * .76, H * .2, 4, '#22313f');
    pen.text(g, '20.0 L', bx + bw / 2, by + H * .3, small ? 13 : 20, {halo: 0, c: '#bfe6ff', w: 600});
    /* 패드 */
    const px0 = bx + bw * .28, py0 = by + H * .58, pr = small ? 15 : 30;
    pen.dot(g, px0, py0, pr * 1.25, '#f4c542'); pen.dot(g, px0, py0, pr, '#8f9ba8'); pen.dot(g, px0 - pr * .2, py0 - pr * .2, pr * .7, '#c3ccd5');
    (small ? ['패드'] : ['정전기', '방지 패드']).forEach((t, i, L) => pen.text(g, t, px0 + pr * 1.5, py0 + (i - (L.length - 1) / 2) * 19, small ? 13 : 15, {al: 'left', c: C.soft, w: 600, halo: 3}));
    /* 땅으로 이은 선 */
    const wire = [[px0, py0 + pr], [px0, yb + (small ? 6 : 16)]];
    pen.line(g, wire, '#2f8a57', small ? 2.6 : 4.5); for (let i = 0; i < 3; i++) pen.line(g, [[px0 - (3 - i) * (small ? 4 : 8), yb + (small ? 6 : 16) + i * (small ? 4 : 8)], [px0 + (3 - i) * (small ? 4 : 8), yb + (small ? 6 : 16) + i * (small ? 4 : 8)]], '#2f8a57', small ? 1.8 : 3);
    /* 사람 */
    const s = H * .92, x = X(small ? .3 : .34), gy = yb, hx = px0 - pr * .9, hy = py0;
    const L = (a, b, c, wd) => pen.line(g, [a, b], c, wd * s);
    L([x - .07 * s, gy], [x - .04 * s, gy - .42 * s], '#3d4b63', .095); L([x + .08 * s, gy], [x + .04 * s, gy - .42 * s], '#34415a', .095);
    pen.box(g, x - .13 * s, gy - .8 * s, .26 * s, .42 * s, .07 * s, '#c8624f');
    L([x + .06 * s, gy - .72 * s], [mix(x, hx, .55), hy - .06 * s], '#b9533f', .075); L([mix(x, hx, .55), hy - .06 * s], [hx, hy], '#b9533f', .065); pen.dot(g, hx, hy, .04 * s, '#f0c39c');
    L([x - .08 * s, gy - .72 * s], [x - .15 * s, gy - .42 * s], '#b9533f', .07);
    pen.dot(g, x, gy - .9 * s, .085 * s, '#f0c39c'); g.beginPath(); g.arc(x, gy - .915 * s, .09 * s, PI, 0); g.fillStyle = '#4b3526'; g.fill();
    const r = small ? 5 : 9, home = [[0, .62], [-.06, .52], [.07, .55], [.02, .72], [-.04, .84], [.05, .44], [-.05, .3], [.06, .24]];
    const path = [[x, gy - .7 * s], [mix(x, hx, .55), hy - .06 * s], [hx, hy], [px0, py0], [px0, yb + 10]];
    home.forEach(([a, b], i) => {
      let q = [x + a * s, gy - b * s];
      if (ui.pad === 2) { const u = still ? (i % 5) / 5 + .1 : ((m.t * .45 + i / 8) % 1), k = u * (path.length - 1), j = min(path.length - 2, k | 0); q = [mix(path[j][0], path[j + 1][0], k - j), mix(path[j][1], path[j + 1][1], k - j)]; }
      elec(g, q[0], q[1], r);
    });
    if (ui.pad === 2) pen.chip(g, '전하가 땅으로', px0 + (small ? 20 : 34), yb - (small ? 12 : 22), small ? 13 : fs, {al: 'left', c: '#1f7f4c', W: w});
    veil(g, m, h, '248,250,254');
  };

  /* ═══ ② 부도체 ═══ */
  const geo2 = m => {
    const {w, h, A, small} = m, W = w - A.x0, wx = A.x0 + W * (small ? .5 : .52), R = small ? 46 : clamp(W * .12, 82, 98), H = h - A.y0;
    return {wx, R, z: small ? 13 : 31, cy: A.y0 + H * (small ? .44 : .43), x1: w - (small ? 0 : 0), H, st: small ? 40 : clamp((w - wx - 20) / 4.4, 74, 92)};
  };
  const balloon = (g, x, y, R, q, o = {}) => {
    /* 끈과 매듭 */
    pen.line(g, Array.from({length: 14}, (_, i) => [x + sin(i * .9) * R * .05, y + R * 1.2 + i * R * .06]), '#a9b3bf', max(1.2, R * .018));
    pen.area(g, [[x - R * .1, y + R * 1.22], [x + R * .1, y + R * 1.22], [x, y + R * 1.06]], '#b9405a');
    g.save(); g.translate(x, y);
    const s = g.createRadialGradient(-R * .35, -R * .4, R * .08, 0, 0, R * 1.2);
    s.addColorStop(0, '#ffd9df'); s.addColorStop(.3, '#f08a9b'); s.addColorStop(1, '#cf5068');
    g.beginPath(); g.ellipse(0, 0, R * .96, R * 1.1, 0, 0, 7); g.fillStyle = s; g.fill();
    g.beginPath(); g.ellipse(-R * .4, -R * .5, R * .13, R * .24, .6, 0, 7); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill();
    g.restore();
    const n = o.n ?? round(abs(q) / 100 * 11);
    for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * (o.gapA || .24), u = o.off ? o.off(i, a) : null; if (u === null) elec(g, x + cos(a) * R * .84, y + sin(a) * R * .98, R * .092); else if (u) elec(g, u[0], u[1], R * .092); }
  };
  /* 벽의 단면. 분자마다 전자 구름이 k 만큼 오른쪽으로 치우친다 */
  const wall = (g, m, G, k, o = {}) => {
    const {w, h, small, A} = m, {wx, st} = G, top = A.y0 - (small ? 8 : 0), t = small ? 7 : 14;
    pen.fade(g, wx, top, w - wx, h - top, '#f4ecdf', '#eadfcd');
    g.fillStyle = '#c8b18c'; g.fillRect(wx, top, t, h - top);
    for (let y = top; y < h; y += small ? 14 : 26) pen.dot(g, wx + t / 2, y + 6, small ? 1.6 : 3, '#e8d6b6');
    const cols = small ? 4 : 4, rows = Math.ceil((h - top) / (st * .74)), r = st * .27, dx = 1 - exp(-k / 2.2);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x = wx + t + st * (i + .5) + (small ? 1 : 4), y = top + st * .74 * (j + .5) + (small ? 2 : 4), d = r * .62 * dx * (1 - i * .1);
      if (x - r > w) continue;
      const fade = o.edge ? (i === 0 ? 1 : .42) : 1;
      g.save(); g.globalAlpha = fade;
      g.beginPath(); g.ellipse(x + d, y, r * (1 + dx * .16), r * .86, 0, 0, 7); g.fillStyle = 'rgba(75,143,208,.36)'; g.fill(); g.strokeStyle = 'rgba(42,111,176,.55)'; g.lineWidth = small ? 1.1 : 1.8; g.stroke();
      sgn(g, x + d + r * .55, y, r * .2, 1, NEG, max(1.8, r * .12));
      pen.dot(g, x, y, r * .3, '#d2503f'); sgn(g, x, y, r * .17, 0, '#fff', max(1.4, r * .085));
      g.restore();
    }
    if (o.edge) {
      /* 겉면에만 남는 전하 */
      const n = small ? 6 : 8;
      for (let j = 0; j < n; j++) { const y = top + (h - top) * (j + .5) / n; pen.dot(g, wx + t / 2, y, small ? 7 : 12, '#fff'); ion(g, wx + t / 2, y, small ? 7.4 : 12.5); }
      g.save(); g.globalAlpha = .8;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols - 1; i++) { const x = wx + t + st * (i + 1) + (small ? 1 : 4), y = top + st * .74 * (j + .5) + (small ? 2 : 4); if ((i + j) % 2) continue; g.beginPath(); g.ellipse(x, y, st * .3, st * .2, 0, 0, 7); g.strokeStyle = GREY; g.lineWidth = small ? 1.2 : 1.8; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); }
      g.restore();
    }
  };
  const Q0 = {q: 60, d: 2};
  const insul = {
    k: '부도체', nick: '벽에 붙는 풍선', s: Q0, b: Q0, act: 'd', cols: '1.1fr 1fr 1.2fr',
    n: {
      q: {i: 1, at: [0, 0], n: '풍선의 −전하', u: 'nC', min: 20, max: 100, step: 20, x0: 0, c: NEG},
      d: {i: 1, at: [0, 1], n: '전하와 벽 사이', u: 'cm', min: 1, max: 5, step: 1, x0: .5, c: DIST},
      P: {at: [1, 1], n: '분자가 치우친 정도', u: '배', d: 2, fmt: v => trim(v, 2), tag: () => '', c: MOVE, f: s => M.lean(s.q, s.d), e: s => `${tint(NEG, trim(s.q / 60, 2))} ÷ (${tint(DIST, trim(s.d / 2, 1))})²`},
      F: {at: [2, .5], n: '벽이 당기는 힘', u: 'mN', d: 1, c: FO, t: FOT, f: s => M.stick(s.q, s.d), e: s => `10.1 × ${tint(NEG, trim(s.q / 60, 2))} × ${tint(MOVE, trim(M.lean(s.q, s.d), 2))}`},
    },
    l: [['q', 'F', '풍선의 전하도 당겨져요'], ['d', 'P', '가까울수록 크게'], ['q', 'P'], ['P', 'F', '치우친 만큼 당겨요']],
    steps: [
      {
        k: '예상', h: '벽에는 돌아다니는 전자가<br>없는데 풍선이 왜 붙을까요?', p: '벽지와 시멘트는 전류가 흐르지 않는 부도체예요. 벽은 대전되어 있지도 않아요.',
        s: {q: 80, d: 1}, b: {q: 80, d: 1}, show: [], lit: [], fix: 1, ui: {plain: 1}, ask: ['벽이 +로 대전되어 있어서', '벽 속 분자가 조금씩 치우쳐서', '풍선의 고무가 끈적해서'],
        a: {h: '벽 속의 분자마다<br>전자가 조금 치우쳐요', show: [], ui: {}, p: ['벽 전체의 전하는 0이에요. 그런데도 풍선 쪽 겉면에는 +가 드러나요.', '맞아요. 전자가 분자를 떠나지는 못하지만, 분자 안에서 풍선의 반대쪽으로 조금 밀려요.', '문지르지 않은 풍선은 붙지 않아요. 벽 속을 들여다보면 분자가 달라져 있어요.']},
        go: '얼마나 치우칠까요?',
      },
      {
        k: '분자', h: '가까이 댈수록<br>분자가 크게 치우쳐요', p: '전자는 원자핵에 붙잡혀 있어서 분자 밖으로는 못 나가요. 그 안에서만 밀려요. 이것을 <b>유전분극</b>이라 하고, 잘 치우치는 물질일수록 <b>유전 상수</b>가 커요. 치우침은 크게 부풀려 그렸어요.',
        s: {q: 60, d: 2}, b: {q: 60, d: 4}, show: ['P'], lit: ['d', 'P'], fix: ['q'], ui: {grab: 1, sway: 1},
      },
      {
        k: '겉면', h: '속에서는 서로 지워지고<br>겉면에만 전하가 드러나요', p: '이웃한 분자의 −와 +가 바로 옆에 있어서 벽 속에서는 서로 지워져요. 짝이 없는 맨 앞줄의 +만 풍선 쪽 겉면에 남아요.',
        s: {q: 60, d: 2}, b: Q0, show: ['P'], lit: ['P'], fix: 1, ui: {edge: 1},
      },
      {
        k: '힘', h: '벽에 붙이면 가까워져서<br>4배 세게 당겨요', p: '겉면의 +가 풍선의 −를 당겨요. 거리가 절반이면 분자는 4배 치우치고 힘도 4배예요. 붙였을 때 전하에서 벽까지를 평균 1 cm로 본 모형 값이에요.',
        s: {q: 60, d: 1}, b: {q: 60, d: 2}, show: ['P', 'F'], lit: ['d', 'P', 'F'], fix: 1, ui: {edge: 1, force: 1, hang: 1},
      },
      {
        k: '손대기', h: '손을 대면 금속은 비워지고<br>고무는 그대로예요', p: '금속 공의 전자는 어디에 있든 손으로 몰려와 빠져나가요. 고무풍선에서는 전자가 돌아다니지 못해서 손이 닿은 자리의 전자만 나가요. 이것이 도체와 부도체의 차이예요.',
        s: Q0, b: Q0, show: ['P', 'F'], lit: [], fix: 1, ui: {touch: 1},
      },
      {
        k: '마스크', h: '마스크의 섬유는<br>먼지를 유전분극으로 잡아요', p: '보건용 마스크의 필터는 섬유에 전하를 심어 둔 부도체예요. 대전되지 않은 먼지도 섬유 가까이에서 치우쳐 끌려가 붙어요. 그래서 틈이 먼지보다 커도 걸러져요.',
        s: Q0, b: Q0, show: ['P', 'F'], lit: [], fix: 1, ui: {mask: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.d > 1 ? `벽에서 ${num(s.d)} cm일 때는<br>${num(M.stick(s.q, s.d), 1)} mN으로 당겨요` : M.holds(s.q, 1) ? `${num(M.stick(s.q, 1), 1)} mN으로 당겨서<br>풍선이 붙어 있어요` : `${num(M.stick(s.q, 1), 1)} mN으로는 모자라<br>풍선이 미끄러져요`), p: '풍선을 끌어 벽에 붙여 보세요. 2 g 풍선이 미끄러지지 않으려면 40 mN으로 눌려야 한다고 보았어요. 전하가 2배면 치우침도 2배라서 힘은 4배가 돼요.',
        s: {q: 60, d: 1}, b: {q: 60, d: 2}, ui: {force: 1, grab: 1, hang: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '풍선이 미끄러지지 않을<br>가장 적은 전하를 찾아보세요', p: '벽에 붙인 2 g 풍선이에요. 40 mN보다 세게 당겨져야 해요. 전하를 정하고 확인을 눌러 보세요.',
            s: {q: 20, d: 1}, b: {q: 20, d: 1}, act: 'q', show: ['P'], fix: ['d'], ui: {wait: 1}, after: {force: 1, hang: 1, wait: 0}, btn: '확인', throw: () => .9, ok: m => m.s.q === 60,
            yes: '맞았어요. 60 nC이에요', yp: '40 nC은 18 mN, 60 nC은 40.5 mN이에요. 전하가 1.5배면 힘은 1.5 × 1.5 = 2.25배가 돼요.',
            no: ({s}) => (s.q < 60 ? `${num(M.stick(s.q, 1), 1)} mN밖에 안 돼서 미끄러져요. 더 문질러 보세요.` : `${num(M.stick(s.q, 1), 1)} mN이라 넉넉해요. 더 적은 전하로도 될까요?`),
          },
          {
            h: '풍선을 떼어 내면<br>벽은 어떻게 될까요?', p: '풍선의 전하는 벽으로 옮겨 가지 않았다고 해요.',
            s: {q: 60, d: 2}, b: {q: 60, d: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {edge: 1}, after: {edge: 0, gone: 1}, ask: ['+로 대전된 채예요', '처음처럼 돌아가요', '−로 대전된 채예요'], ok: 1,
            yes: '맞았어요. 처음으로 돌아가요', yp: '전자가 분자를 떠난 적이 없어요. 밀던 풍선이 사라지면 제자리로 돌아와서 겉면의 +도 없어져요.',
            why: ['겉면에 +가 보였던 것은 맞아요. 그런데 벽에서 전자가 빠져나간 적이 있을까요?', '', '풍선의 전자가 벽으로 옮겨 가지 않았다고 했어요.'],
          },
          {
            h: '두꺼운 털장갑을 끼면 왜<br>휴대폰 화면이 안 눌릴까요?', p: '휴대폰 화면은 손가락의 전하가 화면 쪽으로 쏠려 오는 것을 알아채요.',
            s: Q0, b: Q0, show: [], lit: [], keep: 1, fix: 1, ui: {phone: 1}, after: {phone: 2}, ask: ['장갑이 차가워서', '장갑이 무거워서', '장갑 속 전하는 못 돌아다녀서'], ok: 2,
            yes: '맞았어요. 장갑은 부도체예요', yp: '손가락은 도체라서 전하가 화면 가까이로 몰려와요. 털장갑은 전하가 돌아다니지 못하는 데다 두꺼워서 손가락의 전하를 멀리 떼어 놓아요. 터치 장갑은 손끝에 도체 실을 넣은 거예요.',
            why: ['차가운 손가락으로도 화면은 눌려요.', '누르는 힘이 아니라 전하로 알아채는 화면이에요.', ''],
          },
        ],
      },
    ],
    touch(m) { m.mem.y = 0; m.mem.v = 0; },
    enter(m) { m.mem.y = 0; m.mem.v = 0; m.t = 0; },
    tick(m, e) {
      const {s, ui, mem} = m;
      mem.g = ui.gone ? min(1, (mem.g || 0) + e / 1.6) : 0;
      if (ui.hang && s.d === 1 && !M.holds(s.q, 1)) { const lim = m.h ? (m.h - (m.A ? m.A.y0 : 0)) * .3 : 90; mem.v = min(150, (mem.v || 0) + 120 * e); mem.y = min(lim, (mem.y || 0) + mem.v * e); if (still) mem.y = lim; if (mem.y >= lim) { mem.w = (mem.w || 0) + e; if (mem.w > 1.4) { mem.w = 0; mem.y = 0; mem.v = 0; } } } else { mem.y = 0; mem.v = 0; }
    },
    knobs(m) { if (!m.ui.grab) return []; const G = geo2(m); return [{id: 'd', x: G.wx - (m.s.d - 1) * G.z - G.R - (m.small ? 8 : 16), y: G.cy + (m.mem.y || 0), r: G.R}]; },
    pull(m, id, x) { const G = geo2(m); m.set({d: clamp(round((G.wx - G.R - (m.small ? 8 : 16) - x) / G.z + 1), 1, 5)}, 'd'); m.mem.y = 0; },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs, mem} = m;
      if (ui.touch) return handOn(g, w, h, m);
      if (ui.mask) return mask(g, w, h, m);
      if (ui.phone) return screen(g, w, h, m);
      const G = geo2(m), {wx, R, z, cy} = G;
      pen.fade(g, 0, 0, w, h, '#e8e1f7', '#faf8fe');
      let d = s.d;
      if (ui.sway && !still && !m.used && m.act === 'd' && abs(s.d - 2) < .01 && !m.hold) d = 3 + cos(m.t * 1.1) * 1;
      const gone = ui.gone ? (still ? 1 : ease(mem.g || 0)) : 0;
      const k = M.lean(s.q, d) * (1 - gone), x = wx - (d - 1) * z - R - (small ? 1 : 2) - gone * (small ? 70 : 180), y = cy + (mem.y || 0) + (still || s.d === 1 ? 0 : sin(m.t * 1.6) * 3);
      if (ui.plain) {
        pen.fade(g, wx, m.A.y0 - 8, w - wx, h, '#e9dcc4', '#dccaab');
        for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const X = wx + (small ? 22 : 46) * (i + .6), Y = m.A.y0 + (small ? 26 : 52) * (j + (i % 2) * .5); if (X < w - 6) { pen.dot(g, X, Y, small ? 2.4 : 5, '#cdb68f'); for (let q = 0; q < 5; q++) pen.dot(g, X + cos(q * 1.257) * (small ? 4 : 8), Y + sin(q * 1.257) * (small ? 4 : 8), small ? 2 : 4, 'rgba(226,170,150,.8)'); } }
        g.fillStyle = '#c8b18c'; g.fillRect(wx, m.A.y0 - 8, small ? 5 : 9, h);
        pen.chip(g, '벽: 전하의 합 0', (wx + w) / 2 + 6, h - (small ? 18 : 34), fs, {c: C.soft, W: w});
      } else wall(g, m, G, k, {edge: ui.edge && gone < .5});
      balloon(g, x, y, R, s.q);
      if (!ui.plain && !ui.force && !ui.wait && !gone) {
        const Y = cy + R * (small ? 1.06 : 1.22), a = x + R * .84; pen.span(g, a, Y, wx, Y, DIST, small ? 2.4 : 3.6, small ? 4 : 7); pen.chip(g, `${trim(d, d === s.d ? 0 : 1)} cm`, (a + wx) / 2, Y + (small ? 16 : 24), fs, {c: DIST, W: w});
      }
      if (ui.edge && gone < .5 && !ui.force) { pen.chip(g, '서로 지워져요', wx + (w - wx) * .56, h - (small ? 15 : 34), small ? 13 : fs, {c: C.soft, W: w}); }
      if (ui.force) {
        const F = M.stick(s.q, s.d), L = clamp(F * (small ? .9 : 1.9), 6, small ? 76 : 165), Y = y - R * (small ? .52 : .5), X = x + R * .3;
        pen.line(g, [[X, Y], [X + L - 10, Y]], 'rgba(255,255,255,.85)', small ? 8 : 13); pen.arrow(g, X, Y, X + L, Y, FO, small ? 5 : 9);
        pen.chip(g, `${num(F, 1)} mN`, X + L + (small ? 6 : 12), Y, fs + (small ? 0 : 1), {al: 'left', c: FOT, W: w});
        if (ui.hang && s.d === 1) { const ok = M.holds(s.q, 1); pen.chip(g, ok ? '붙어 있어요' : '미끄러져요', small ? x : x - R * .2, small ? h - 15 : min(h - 24, y + R * 1.62 + 12), fs, {c: ok ? '#1f7f4c' : C.red, W: w}); }
      }
      if (gone > .6) pen.chip(g, '전하의 합 0', (wx + w) / 2, h - (small ? 16 : 34), fs, {c: C.soft, W: w});
      for (const p of insul.knobs(m)) pen.knob(g, p.x, p.y, DIST, 'x', m.hot === p.id || m.hold === p.id, small ? 11 : 14);
      veil(g, m, h);
    },
  };
  /* 도체와 부도체에 손을 대기 */
  const handOn = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 26), gap = small ? 8 : 18, W = (x1 - x0 - gap) / 2, y0 = A.y0 + (small ? 0 : 4), H = h - y0 - (small ? 8 : 20), t = still ? 5 : m.t % 7, near = ease((t - .8) / .7), out = clamp((t - 1.7) / 2.2, 0, 1);
    pen.fade(g, 0, 0, w, h, '#e8e1f7', '#faf8fe');
    ['금속 공', '고무풍선'].forEach((name, i) => {
      const x = x0 + i * (W + gap), cx = x + W * .4, cy = y0 + H * .46, R = min(W * .26, H * .27), N = 12, sz = small ? 13 : 24, fx = cx + R * (i ? .93 : 1) + (1 - near) * W * .2;
      card(g, x, y0, W, H);
      g.save(); g.beginPath(); g.roundRect(x, y0, W, H, 12); g.clip();
      if (i) balloon(g, cx, cy, R, 0, {n: 0}); else {
        pen.box(g, cx - R * .12, cy + R * .9, R * .24, H * .2, 2, 'rgba(150,190,220,.7)'); pen.box(g, cx - R * .6, cy + R * .9 + H * .2, R * 1.2, small ? 5 : 9, 3, '#7b5a45');
        const s = g.createRadialGradient(cx - R * .35, cy - R * .4, R * .06, cx, cy, R); s.addColorStop(0, '#fff'); s.addColorStop(.4, '#cfd8e1'); s.addColorStop(1, '#8f9dab'); pen.dot(g, cx, cy, R, s);
      }
      finger(g, fx, cy, sz);
      for (let j = 0; j < N; j++) {
        const a = 2 * PI * (j + .5) / N, d = abs(((a + PI) % (2 * PI)) - PI), rx = R * (i ? .86 : .88), ry = R * (i ? 1 : .88), go = i ? (d < .3 ? 1 : 0) : 1, u = go ? clamp(out * 1.9 - (i ? 0 : d / PI * .9), 0, 1) : 0;
        if (u >= 1) continue;
        let X = cx + cos(a) * rx, Y = cy + sin(a) * ry;
        if (u > 0) { const a2 = (a > PI ? a - 2 * PI : a) * (1 - min(1, u / .6)); X = cx + cos(a2) * rx; Y = cy + sin(a2) * ry; if (u > .6) { const k = (u - .6) / .4; X = mix(X, fx + sz * 4, k); Y = mix(Y, cy, k); } }
        elec(g, X, Y, small ? 5 : 9);
      }
      g.restore();
      pen.text(g, name, x + W / 2, y0 + (small ? 15 : 28), small ? 14 : 18, {halo: 0, w: 600});
      const done = out > .7;
      pen.chip(g, done ? (i ? '거의 그대로' : '모두 빠져나감') : (i ? '부도체' : '도체'), x + W / 2, y0 + H - (small ? 14 : 28), small ? 13 : fs, {c: done ? (i ? NEG : '#1f7f4c') : C.soft, W: w});
    });
    veil(g, m, h);
  };
  /* 마스크 필터의 섬유와 먼지 */
  const FIB = [[[-.1, .22], [.35, .34], [.7, .12], [1.1, .3]], [[-.1, .74], [.3, .5], [.65, .72], [1.1, .52]], [[.12, -.1], [.3, .4], [.2, .75], [.42, 1.1]], [[.78, -.1], [.6, .35], [.86, .7], [.7, 1.1]]];
  const bez = (p, u) => { const v = 1 - u; return [0, 1].map(i => v ** 3 * p[0][i] + 3 * v * v * u * p[1][i] + 3 * v * u * u * p[2][i] + u ** 3 * p[3][i]); };
  const DUST = [[0, .3, -.13], [1, .42, .12], [0, .66, .15], [1, .72, -.13], [2, .5, .1], [3, .4, -.11], [0, .86, -.12], [1, .2, -.14], [3, .74, .1], [2, .25, -.1]];
  const mask = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0;
    pen.fade(g, 0, 0, w, h, '#e8e1f7', '#faf8fe');
    const mx = A.x0 + W * (small ? .17 : .17), my = A.y0 + H * .5, s = small ? 48 : 104;
    /* 보건용 마스크 */
    for (const q of [-1, 1]) { g.beginPath(); g.ellipse(mx + q * s * .92, my, s * .3, s * .42, 0, 0, 7); g.strokeStyle = '#c3ccd6'; g.lineWidth = small ? 2 : 4; g.stroke(); }
    g.save(); g.shadowColor = 'rgba(60,45,110,.2)'; g.shadowBlur = 10; g.beginPath(); g.moveTo(mx - s * .92, my - s * .3); g.quadraticCurveTo(mx, my - s * .92, mx + s * .92, my - s * .3); g.lineTo(mx + s * .86, my + s * .28); g.quadraticCurveTo(mx, my + s * .95, mx - s * .86, my + s * .28); g.closePath(); g.fillStyle = '#fdfdff'; g.fill(); g.restore();
    pen.line(g, [[mx - s * .9, my - s * .02], [mx, my + s * .06], [mx + s * .9, my - s * .02]], '#dbe1e8', small ? 1.4 : 2.4); pen.line(g, [[mx - s * .28, my - s * .52], [mx + s * .28, my - s * .52]], '#c9d1da', small ? 2.4 : 5);
    /* 크게 본 섬유 */
    const cx = A.x0 + W * (small ? .67 : .64), cy = A.y0 + H * .5, R = min(H * .5 - (small ? 3 : 14), W * .34), lx = mx + s * .35, X = u => cx - R + u * 2 * R, Y = v => cy - R + v * 2 * R;
    pen.area(g, [[lx, my - 4], [cx - R * .55, cy - R * .83], [cx - R * .55, cy + R * .83], [lx, my + 4]], 'rgba(160,140,200,.16)');
    pen.dot(g, lx, my, small ? 5 : 9, 'rgba(120,90,170,.35)');
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.fillStyle = '#f2f6fc'; g.fillRect(cx - R, cy - R, R * 2, R * 2);
    FIB.forEach((p, f) => {
      const L = Array.from({length: 31}, (_, i) => { const q = bez(p, i / 30); return [X(q[0]), Y(q[1])]; }), wd = small ? 13 : 28;
      pen.line(g, L, '#9fb8d6', wd); pen.line(g, L, '#d8e5f4', wd * .74);
      for (let i = 1; i < 9; i++) { const q = bez(p, i / 9.4), neg = (i + f) % 2; if (neg) elec(g, X(q[0]), Y(q[1]), wd * .24); else { pen.dot(g, X(q[0]), Y(q[1]), wd * .26, '#fff'); ion(g, X(q[0]), Y(q[1]), wd * .3); } }
    });
    DUST.forEach(([f, u, off], i) => {
      const a = bez(FIB[f], u - .02), b = bez(FIB[f], u + .02), q = bez(FIB[f], u), L = hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, sd = Math.sign(off), t = still ? .8 : ((m.t * .16 + i * .137) % 1.25), k = clamp(t, 0, 1), go = k < .55 ? 0 : ease((k - .55) / .4), stick = (small ? .075 : .068) * sd;
      const ex = q[0] + nx * stick, ey = q[1] + ny * stick, sx = ex - .5 + nx * off * 1.4, sy = ey + ny * off * 1.4, x0 = mix(sx, ex + nx * off, k), y0 = mix(sy, ey + ny * off, k), x = mix(x0, ex, go), y = mix(y0, ey, go), r = small ? 6 : 12, pol = clamp((k - .4) / .3, 0, 1);
      pen.ball(g, X(x), Y(y), r, '#a7a39b');
      if (pol > .3) { g.save(); g.globalAlpha = pol; const near = Math.floor(u * 9.4 + .5) % 2 === (f % 2) ? 1 : 0, dx = -nx * sd * r * .5, dy = -ny * sd * r * .5; sgn(g, X(x) + dx, Y(y) + dy, r * .24, !near, near ? '#fff' : '#dff0ff', small ? 1.6 : 2.6); sgn(g, X(x) - dx, Y(y) - dy, r * .24, near, near ? '#dff0ff' : '#fff', small ? 1.6 : 2.6); g.restore(); }
    });
    g.restore();
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#8f7fb8'; g.lineWidth = small ? 2.4 : 5; g.stroke();
    if (!small) pen.chip(g, '아주 크게 본 섬유', cx + R * .72, cy + R * .92, 15, {al: 'left', c: C.soft, W: w});
    pen.chip(g, small ? '마스크' : '보건용 마스크', mx, my + s * (small ? 1.02 : 1.05), small ? 13 : fs, {c: C.soft, W: w});
    const ly = my + s * (small ? 1.6 : 1.55); pen.ball(g, mx - (small ? 18 : 28), ly, small ? 6 : 12, '#a7a39b'); pen.text(g, '먼지', mx - (small ? 7 : 8), ly, small ? 13 : 16, {al: 'left', w: 600, c: '#6f6a60'});
    veil(g, m, h);
  };
  /* 손가락과 장갑으로 누른 화면 */
  const screen = (g, w, h, m) => {
    const {A, small, fs, ui} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 26), gap = small ? 8 : 18, W = (x1 - x0 - gap) / 2, y0 = A.y0 + (small ? 0 : 4), H = h - y0 - (small ? 8 : 20);
    pen.fade(g, 0, 0, w, h, '#e8e1f7', '#faf8fe');
    ['맨손', '털장갑'].forEach((name, i) => {
      const x = x0 + i * (W + gap), cx = x + W / 2, yg = y0 + H * .74, fw = min(W * .36, small ? 58 : 118), gl = i ? (small ? 13 : 27) : 0, tip = yg - gl;
      card(g, x, y0, W, H);
      g.save(); g.beginPath(); g.roundRect(x, y0, W, H, 12); g.clip();
      if (i) { pen.box(g, cx - fw / 2 - gl, y0 - 60, fw + gl * 2, yg - y0 + 60, fw * .55, '#8f5b78'); for (let j = 0; j < 60; j++) { const a = j * 2.4, X = cx + sin(a * 3.1) * (fw / 2 + gl * .7), Y = y0 + ((j * 37) % 100) / 100 * (yg - y0 - 6); pen.line(g, [[X, Y], [X + sin(a) * 6, Y + cos(a) * 6]], '#b98aa4', small ? 1.4 : 2.4); } }
      pen.box(g, cx - fw / 2, y0 - 60, fw, tip - y0 + 60, fw * .48, '#f2c7a2'); pen.box(g, cx - fw * .27, tip - fw * .62, fw * .54, fw * .42, fw * .16, '#fbe3cf');
      /* 화면 */
      pen.box(g, x + W * .06, yg, W * .88, small ? 9 : 17, 3, 'rgba(150,200,232,.85)'); pen.box(g, x + W * .06, yg + (small ? 9 : 17), W * .88, small ? 10 : 20, 3, '#33424f');
      const r = small ? 5 : 9, on = ui.phone === 2;
      for (let j = 0; j < 5; j++) pen.box(g, x + W * (.13 + j * .155), yg + (small ? 11 : 21), W * .1, small ? 5 : 10, 2, '#e0a33a');
      for (let j = 0; j < 6; j++) {
        const ux = cx + (j - 2.5) * fw * .15, uy = tip - (on ? fw * .12 : 0) - (on ? 0 : fw * (.35 + (j % 3) * .42));
        if (on && !i) elec(g, ux, uy + 2, r); else if (on) elec(g, cx + (j % 3 - 1) * fw * .26, tip - fw * (.2 + (j > 2 ? .34 : 0)), r); else elec(g, cx + (j % 3 - 1) * fw * .27, tip - fw * (.95 + (j > 2 ? .5 : 0)), r);
      }
      g.restore();
      pen.chip(g, name, x + (small ? 8 : 14), y0 + (small ? 15 : 26), fs, {al: 'left', W: w});
      if (on) pen.chip(g, i ? '멀어서 몰라요' : '알아채요', cx, y0 + H - (small ? 10 : 24), small ? 13 : fs, {c: i ? C.red : '#1f7f4c', W: w});
    });
    veil(g, m, h);
  };
  Flow.add('E12-01', {parts: [metal, insul]});
})();
