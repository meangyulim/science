/* P35-02 p-n 접합 다이오드: 불순물이 내놓는 전자와 양공, 한쪽으로만 흐르는 까닭, 빛을 내는 다이오드.
   격자에는 규소 원자를 수십 개만 그렸다. 실제 불순물은 1억 개에 몇 개뿐이다. 다이오드의 문턱 전압은 대략값. 계산은 P35-02-model.js, 빛의 색은 kit/photon.js */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still, light} = Flow, M = window.P35_02;
  const {min, max, abs, round, floor, PI, sin, cos, exp, log10} = Math;
  const ELEC = C.blue, HOLE = '#c23b22', VIO = '#6350b4', PC = '#d9791b', BC = '#7a56c2', PB = '#fbe2da', NB = '#d8e5fb';
  const ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2), wob = (i, t, a) => (still ? 0 : a * sin(t * (5 + i % 4) + i * 2.1));
  const sup = e => String(e).replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
  const sci = v => { let e = floor(log10(v) + 1e-9), a = +(v / 10 ** e).toPrecision(2); if (a >= 10) { a = 1; e++; } return `${a === 1 ? '' : a + '×'}10${sup(e)}`; };

  const room = (g, w, h, m, a = '#f1f1fb', b = '#fdfdff') => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, a, b);
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(253,253,255,1)'); s.addColorStop(1, 'rgba(253,253,255,0)'); g.fillStyle = '#fdfdff'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const elec = (g, x, y, r) => { pen.ball(g, x, y, r, ELEC); if (r > 5) pen.text(g, '−', x, y + .5, r * 1.7, {halo: 0, c: '#fff', w: 700}); };
  const hole = (g, x, y, r, plus = 1) => { pen.dot(g, x, y, r, '#fff'); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = HOLE; g.lineWidth = max(1.4, r * .24); g.setLineDash([r * .55, r * .36]); g.stroke(); g.setLineDash([]); if (plus && r > 5) pen.text(g, '+', x, y + .5, r * 1.6, {halo: 0, c: HOLE, w: 700}); };
  const outline = (g, x, y, w, h, r, c, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.strokeStyle = c; g.lineWidth = lw; g.setLineDash([]); g.stroke(); };
  const lamp = (g, x, y, z, lit) => {
    if (lit > .02) { const s = g.createRadialGradient(x, y, 3, x, y, 74 * z); s.addColorStop(0, `rgba(255,214,92,${.85 * lit})`); s.addColorStop(1, 'rgba(255,214,92,0)'); g.fillStyle = s; g.fillRect(x - 74 * z, y - 74 * z, 148 * z, 148 * z); }
    const f = lit > .02 ? `rgba(255,${round(mix(243, 236, lit))},${round(mix(222, 160, lit))},.96)` : 'rgba(228,235,243,.95)';
    pen.area(g, [[x - 13 * z, y + 15 * z], [x + 13 * z, y + 15 * z], [x + 9 * z, y + 30 * z], [x - 9 * z, y + 30 * z]], f); pen.dot(g, x, y, 23 * z, f);
    g.beginPath(); g.arc(x, y, 23 * z, PI * .7, PI * 2.3); g.strokeStyle = lit > .02 ? '#c99a35' : '#9fb0c0'; g.lineWidth = max(1.2, 1.8 * z); g.setLineDash([]); g.stroke();
    pen.line(g, [[x - 5 * z, y + 26 * z], [x - 8 * z, y + 2 * z], [x - 3 * z, y - 6 * z], [x, y + 1 * z], [x + 3 * z, y - 6 * z], [x + 8 * z, y + 2 * z], [x + 5 * z, y + 26 * z]], lit > .02 ? '#ee7d12' : '#8a97a5', max(1.1, 1.8 * z));
    for (let i = 0; i < 3; i++) pen.box(g, x - 10 * z, y + (30 + i * 5) * z, 20 * z, 4.2 * z, 1.6 * z, i % 2 ? '#8d99a6' : '#aab4bf');
  };
  /* 전지. side 1 이면 (+)극이 오른쪽 */
  const cell = (g, x, y, z, side = 1) => { pen.box(g, x - 40 * z, y - 16 * z, 80 * z, 32 * z, 5 * z, '#33414f'); pen.box(g, side > 0 ? x + 14 * z : x - 40 * z, y - 16 * z, 26 * z, 32 * z, 5 * z, '#e08a2b'); pen.box(g, side > 0 ? x + 40 * z : x - 46 * z, y - 7 * z, 6 * z, 14 * z, 2 * z, '#aab4bf'); pen.text(g, '+', x + side * 27 * z, y + .5, max(13, 20 * z), {halo: 0, c: '#fff', w: 700}); pen.text(g, '−', x - side * 26 * z, y, max(13, 20 * z), {halo: 0, c: '#fff', w: 700}); };
  /* 진짜 다이오드: 검은 통에 은색 띠. 띠가 있는 쪽이 n형. dir 1 이면 왼쪽이 p형 */
  const part = (g, x, y, z, dir = 1) => { pen.line(g, [[x - 46 * z, y], [x + 46 * z, y]], '#a6b0bb', 4 * z); const s = g.createLinearGradient(0, y - 14 * z, 0, y + 14 * z); s.addColorStop(0, '#5a636e'); s.addColorStop(.4, '#2b323a'); s.addColorStop(1, '#1d2329'); pen.box(g, x - 30 * z, y - 14 * z, 60 * z, 28 * z, 5 * z, s); pen.box(g, dir > 0 ? x + 14 * z : x - 22 * z, y - 14 * z, 8 * z, 28 * z, 1, '#cfd6dd'); };
  const flowDots = (g, P, t, v, r, gap) => {
    /* 닫힌 도선을 따라 P 의 차례대로 흐르는 전자 */
    const seg = P.map((p, i) => { const q = P[(i + 1) % P.length]; return abs(q[0] - p[0]) + abs(q[1] - p[1]); }), all = seg.reduce((a, b) => a + b), n = round(all / gap);
    for (let k = 0; k < n; k++) { let q = ((k / n) * all + (still ? 0 : t * v)) % all, j = 0; while (j < P.length - 1 && q > seg[j]) { q -= seg[j]; j++; } const u = clamp(q / seg[j], 0, 1), a = P[j], b = P[(j + 1) % P.length]; elec(g, mix(a[0], b[0], u), mix(a[1], b[1], u), r); }
  };

  /* ── 1. n형과 p형 ── */
  const KIND = ['순수한 규소', 'n형 반도체', 'p형 반도체'], kd = s => (s.q > 0 ? clamp(round(s.d), 0, 2) : 0), qq = s => (round(s.d) ? s.q : 0);
  const lattice = (g, w, h, m) => {
    const {A, small, ui, s} = m, d = kd(s), q = round(s.q), field = ui.field, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 4 : 8), y1 = h - (small ? 6 : 16), e = field ? (small ? 16 : 30) : 0, a = x0 + e, b = x1 - e, cols = small ? 6 : 7, rows = small ? 3 : 4, SX = (b - a) / cols, SY = (y1 - y0) / rows, S = min(SX, SY), r = S * .225, re = max(small ? 4.2 : 5, S * .068), X = c => a + SX * (c + .5), Y = k => y0 + SY * (k + .5), off = S * .1;
    pen.box(g, a, y0, b - a, y1 - y0, field ? 0 : small ? 8 : 14, '#ffffff'); outline(g, a, y0, b - a, y1 - y0, field ? 0 : small ? 8 : 14, '#d5d9e8', small ? 1.4 : 2);
    if (field) for (const [x, c, t] of [[x0, '#33414f', '−'], [b, '#e08a2b', '+']]) { pen.box(g, x, y0, e, y1 - y0, small ? 4 : 7, c); pen.text(g, t, x + e / 2, (y0 + y1) / 2, small ? 18 : 30, {halo: 0, c: '#fff', w: 700}); }
    g.save(); g.beginPath(); g.rect(a, y0, b - a, y1 - y0); g.clip();
    for (let k = 0; k < rows; k++) pen.line(g, [[a, Y(k)], [b, Y(k)]], '#dfe3ee', S * .17);
    for (let c = 0; c < cols; c++) pen.line(g, [[X(c), y0], [X(c), y1]], '#dfe3ee', S * .17);
    const D = (d ? (q < 4 ? 1 : q < 8 ? 2 : 3) : 0), at = (small ? [[2, 1], [4, 0], [1, 2]] : [[3, 1], [5, 2], [1, 3]]).slice(0, D), J = 2 * (cols + 1), sx = j => a + SX * floor(j / 2) + (j % 2 ? off : -off);
    /* 붕소의 빈자리: 옆 전자가 하나씩 건너와 메운다 */
    const H = d === 2 ? at.map(([c, k]) => { const T = small ? 1 : .95, n = field && !still ? floor(m.t / T) : 0, f = field && !still ? (m.t % T) / T : 0; let j = (2 * c + 1 - n) % (J - 2); if (j < 1) j += J - 2; return {k, j, u: ease(clamp((f - .3) / .5, 0, 1))}; }) : [];
    for (let k = 0; k < rows; k++) for (let j = 0; j < J; j++) { if (H.some(o => o.k === k && (o.j === j || (o.u > 0 && o.j - 1 === j)))) continue; elec(g, sx(j) + wob(j + k, m.t, small ? .3 : .7), Y(k), re); }
    for (let c = 0; c < cols; c++) for (let k = 0; k <= rows; k++) for (const o of [-off, off]) elec(g, X(c), y0 + SY * k + o + wob(c + k * 2, m.t, small ? .3 : .7), re);
    for (let c = 0; c < cols; c++) for (let k = 0; k < rows; k++) {
      const hit = at.some(([p, z]) => p === c && z === k), col = hit ? (d === 1 ? PC : BC) : '#8b98ab';
      if (hit) pen.dot(g, X(c), Y(k), r * 1.36, light.css(d === 1 ? [217, 121, 27] : [122, 86, 194], .2));
      pen.ball(g, X(c), Y(k), r, col); pen.text(g, hit ? (ui.as ? 'As' : d === 1 ? 'P' : 'B') : 'Si', X(c), Y(k) + .5, max(13, r * .86), {halo: 0, c: '#fff', w: 600});
    }
    const px = small ? 13 : 16;
    for (const o of H) {
      const xa = sx(o.j), xb = sx(o.j - 1), cross = o.j % 2 === 0, x = mix(xb, xa, o.u), y = Y(o.k) - (cross ? sin(PI * o.u) * S * .34 : 0), hx = o.u > .5 ? xb : xa;
      hole(g, hx, Y(o.k), re * 1.45, 0); if (o.u > 0) elec(g, x, y, re * 1.12);
      if (ui.follow) { const yy = Y(o.k) + S * .34; pen.arrow(g, hx + S * .12, yy, hx - S * .3, yy, HOLE, small ? 2.2 : 3.4); pen.chip(g, '양공', hx + S * (small ? .52 : .4), yy, px, {c: HOLE, W: w}); pen.arrow(g, hx - S * .3, Y(o.k) - S * .42, hx + S * .12, Y(o.k) - S * .42, ELEC, small ? 2.2 : 3.4); pen.chip(g, '전자', hx + S * (small ? .52 : .4), Y(o.k) - S * .42, px, {c: ELEC, W: w}); }
      else if (ui.tell) pen.chip(g, '빈자리(양공)', hx - S * .3, Y(o.k) - S * .36, px, {c: HOLE, W: w});
    }
    if (d === 1) at.forEach(([c, k], i) => {
      let x, y; if (field && !still) { x = a + ((X(c) - a) + S * .3 + m.t * S * .55) % (b - a); y = Y(k) + S * .31 + sin(m.t * 3 + i) * S * .035; } else { x = X(c) + S * .32 + cos(m.t * 2.2) * S * .035; y = Y(k) + S * .31 + sin(m.t * 2.2) * S * .035; }
      g.beginPath(); g.arc(x, y, re * 2, 0, 7); g.fillStyle = 'rgba(37,99,205,.2)'; g.fill(); elec(g, x, y, re * 1.3);
      if (ui.tell) pen.chip(g, '남는 전자', x + S * (small ? .62 : .5), y + (small ? 2 : 6), px, {c: ELEC, W: w});
    });
    g.restore();
  };
  const dope = {
    k: 'n형·p형', nick: '불순물 넣기', s: {d: 0, q: 0}, b: {d: 0, q: 0}, act: 'd', cols: '1.05fr 1.2fr 1.2fr',
    n: {
      d: {i: 1, at: [0, 0], n: '섞는 원자', opts: ['없음', '인', '붕소'], c: PC},
      q: {i: 1, at: [0, 1], n: '규소 1억 개마다', u: '개', min: 0, max: 10, step: 1, x0: 0, c: C.ink, t: C.ink, tag: () => ''},
      c: {at: [1, .5], n: s => ['전류를 나르는 것', '남는 전자', '양공'][kd(s)], u: '개', c: C.blue, col: s => (kd(s) === 2 ? HOLE : ELEC), f: s => M.carriers(qq(s)), fmt: v => sci(v), tag: () => '', e: s => (kd(s) ? `1 cm³에. 섞은 원자마다 ${kd(s) === 1 ? '전자' : '빈자리'} 하나` : '1 cm³에. 띠 간격을 넘은 전자와 양공')},
      I: {at: [2, .5], n: '전류', u: '배', c: C.green, f: s => M.more(qq(s)), fmt: v => num(v), tag: () => '', e: () => '순수한 규소를 1이라 할 때'},
    },
    l: [['d', 'c', '인은 전자, 붕소는 빈자리'], ['q', 'c'], ['c', 'I', '나르는 것이 많을수록']],
    steps: [
      {
        k: '예상', h: '규소 1억 개에 인 하나를 섞으면<br>전류는 몇 배가 될까요?', p: '순수한 규소는 전기를 거의 통하지 않아요. 바깥 전자를 모두 이웃 원자와 나눠 쓰느라 돌아다닐 전자가 없거든요.',
        s: {d: 0, q: 0}, show: [], lit: [], fix: 1, ui: {}, ask: ['거의 그대로', '2배쯤', '2만 배 넘게'],
        a: {h: '2만 배가<br>넘게 흘러요', s: {d: 1, q: 1}, show: ['c', 'I'], ui: {tell: 1}, p: ['1억 개에 하나는 아주 적어 보여요. 하지만 1 cm³에 원자가 5×10²²개나 있어서, 인도 5×10¹⁴개나 들어가요.', '2배보다 훨씬 커요. 1 cm³에 원자가 5×10²²개나 있어서, 1억 개에 하나만 섞어도 인이 5×10¹⁴개예요.', '맞아요. 1 cm³에 원자가 5×10²²개나 있어서, 1억 개에 하나만 섞어도 인이 5×10¹⁴개예요.']},
      },
      {
        k: 'n형', h: '인은 바깥 전자가 다섯이라<br>하나가 남아요', p: '규소는 바깥 전자가 넷이라 이웃 넷과 꼭 맞게 짝을 지어요. 인은 짝을 다 짓고도 하나가 남아 돌아다녀요. 이렇게 만든 것이 <b>n형 반도체</b>예요.',
        s: {d: 1, q: 1}, b: {d: 0, q: 0}, show: ['c', 'I'], lit: ['d', 'c', 'I'], fix: 1, ui: {tell: 1},
      },
      {
        k: 'p형', h: '붕소는 바깥 전자가 셋이라<br>한 자리가 비어요', p: '이웃 하나와는 전자 하나가 모자란 채로 이어져요. 이 빈자리를 <b>양공</b>이라 하고, 이렇게 만든 것이 <b>p형 반도체</b>예요.',
        s: {d: 2, q: 1}, b: {d: 0, q: 0}, show: ['c', 'I'], lit: ['d', 'c', 'I'], fix: 1, ui: {tell: 1},
      },
      {
        k: '양공', h: '옆의 전자가 빈자리를 메우면<br>빈자리가 옮겨 가요', p: '전자는 (+)극 쪽으로 한 칸씩 건너와요. 그러면 빈자리는 반대쪽인 (−)극으로 옮겨 가요. 마치 (+)전기를 띤 알갱이가 움직이는 것 같아서 양공이라고 불러요.',
        s: {d: 2, q: 1}, b: {d: 2, q: 1}, show: ['c', 'I'], lit: [], fix: 1, ui: {field: 1, follow: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (kd(s) ? `${KIND[kd(s)]}예요.<br>${num(M.more(qq(s)))}배 잘 흘러요` : '순수한 규소예요.<br>거의 흐르지 않아요'), p: '섞는 원자와 양을 바꿔 보세요. 그림은 원자를 몇십 개만 크게 그려서 불순물이 많아 보여요. 실제로는 규소 1억 개에 몇 개뿐이에요.',
        s: {d: 1, q: 3}, b: {d: 1, q: 3}, ui: {field: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '순수한 규소보다 10만 배<br>잘 흐르게 만들어 보세요', p: '1억 개마다 하나를 섞으면 25000배였어요. 인과 붕소 가운데 무엇을 써도 좋아요.',
            s: {d: 0, q: 0}, b: {d: 0, q: 0}, show: [], ui: {field: 1}, btn: '전류 재기', ok: ({s}) => round(s.d) > 0 && s.q === 4,
            yes: '맞았어요.<br>1억 개마다 4개예요', yp: '섞은 원자의 수만큼 전류를 나르는 것이 늘어서, 4개면 25000배의 네 배예요.',
            no: ({s}) => (!kd(s) ? '아직 아무것도 섞지 않았어요.' : `${num(M.more(s.q))}배가 됐어요. ${s.q < 4 ? '더' : '덜'} 섞어 보세요.`),
          },
          {
            h: '비소는 바깥 전자가 다섯이에요.<br>규소에 섞으면 무엇이 될까요?', p: '규소의 바깥 전자는 넷이에요.',
            s: {d: 0, q: 0}, b: {d: 0, q: 0}, show: [], lit: [], fix: 1, ui: {}, after: {as: 1, tell: 1}, then: m => m.set({d: 1, q: 1}), ask: ['n형 반도체', 'p형 반도체', '바뀌지 않는다'], ok: 0,
            yes: '맞았어요. n형이에요', yp: '인처럼 짝을 짓고도 전자 하나가 남아요. 바깥 전자가 셋인 갈륨이나 인듐을 넣으면 p형이 돼요.',
            why: ['', 'p형은 빈자리가 생길 때예요. 다섯에서 넷을 쓰면 남을까요, 모자랄까요?', '넷만 짝을 지으니 전자 하나가 자유로워져요.'],
          },
          {
            h: '빈자리가 왼쪽으로 세 칸<br>옮겨 갔어요. 전자는요?', p: '빈자리 하나만 따라가 보았어요.',
            s: {d: 2, q: 1}, b: {d: 2, q: 1}, show: [], lit: [], fix: 1, keep: 1, ui: {field: 1}, after: {follow: 1}, ask: ['전자 하나가 왼쪽으로 세 칸', '전자 셋이 오른쪽으로 한 칸씩', '전자는 움직이지 않는다'], ok: 1,
            yes: '맞았어요.<br>셋이 한 칸씩 건너왔어요', yp: '빈자리가 한 칸 옮길 때마다 다른 전자가 반대쪽으로 한 칸 건너와요.',
            why: ['전자가 왼쪽으로 가면 빈자리는 오른쪽으로 옮겨 가요.', '', '빈자리는 옆의 전자가 건너와야 옮겨 가요.'],
          },
          {
            h: 'n형 반도체 한 덩이는<br>어떤 전기를 띨까요?', p: '남는 전자가 아주 많이 들어 있어요.',
            s: {d: 1, q: 9}, b: {d: 1, q: 9}, show: [], lit: [], fix: 1, keep: 1, ui: {}, ask: ['(−)전기', '(+)전기', '띠지 않는다'], ok: 2,
            yes: '맞았어요.<br>전체로는 중성이에요', yp: '인은 전자가 하나 많은 만큼 원자핵의 (+)전기도 하나 많아요. 남는 전자는 돌아다닐 뿐, 밖에서 더 들어온 것이 아니에요.',
            why: ['전자는 인 원자가 가지고 들어온 거예요. 인의 원자핵은 어떨까요?', '전자가 밖으로 나가지 않았으니 (+)전기를 띨 까닭이 없어요.', ''],
          },
        ],
      },
    ],
    touch(m, id) { if (id === 'd') { if (!m.s.d) m.set({q: 0}, id); else if (!m.s.q) m.set({q: 1}, id); } else if (!m.s.q) m.set({d: 0}, id); else if (!m.s.d) m.set({d: 1}, id); },
    draw(g, w, h, m) { room(g, w, h, m); lattice(g, w, h, m); },
  };

  /* ── 2. 다이오드 ── */
  const vv = s => (round(s.dir) ? -1 : 1) * s.V, amp = v => (v < .005 ? '0' : v < 1 ? num(v, 2) : num(v, 1));
  const junction = (g, m, o) => {
    /* p-n 접합 토막. dw 는 빈 층 반쪽의 두께, run 은 0~1 로 흐르는 정도 */
    const {x0, x1, y0, y1, V, small} = o, cx = (x0 + x1) / 2, H = y1 - y0, half = (x1 - x0) / 2, dw = half * .17 * M.empty(V), run = clamp(M.current(V) / 12, 0, 1), re = small ? 4 : 8, t = still ? 0 : m.t, rr = small ? 5 : 9;
    pen.box(g, x0, y0, half, H, [rr, 0, 0, rr], PB); pen.box(g, cx, y0, half, H, [0, rr, rr, 0], NB);
    if (dw > 1) {
      pen.box(g, cx - dw, y0, dw * 2, H, 0, 'rgba(255,255,255,.82)');
      const nr = 3, nc = max(1, round(dw / (small ? 13 : 26)));
      for (let k = 0; k < nr; k++) for (let c = 0; c < nc; c++) for (const q of [-1, 1]) { const x = cx + q * dw * (c + .5) / nc, y = y0 + H * (k + .5) / nr; pen.text(g, q < 0 ? '−' : '+', x, y, small ? 13 : 20, {halo: 0, c: q < 0 ? '#7f9fd8' : '#dd8f7d', w: 700}); }
      for (const q of [-1, 1]) pen.line(g, [[cx + q * dw, y0], [cx + q * dw, y1]], '#9aa5b8', small ? 1.2 : 1.8, [5, 4]);
    }
    pen.line(g, [[cx, y0], [cx, y1]], '#8793a6', small ? 1.4 : 2); outline(g, x0, y0, x1 - x0, H, rr, '#8793a6', small ? 1.6 : 2.4);
    const N = small ? 11 : 15, pad = re + 3;
    g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, H); g.clip();
    for (let i = 0; i < N; i++) for (const q of [-1, 1]) {
      const u0 = (i * .5698 + .1) % 1, y = y0 + pad + (H - pad * 2) * ((i * .7549 + (q > 0 ? .3 : 0)) % 1), sp = run > .02 ? .06 + .16 * run : 0, u = (u0 + t * sp) % 1, inner = run > .02 ? 0 : dw + re + 2, d = mix(half - pad, inner, u), x = cx + q * d + (sp ? 0 : wob(i, m.t, small ? 1 : 2)), a = sp ? clamp((1 - u) / .07, 0, 1) : 1;
      if (a < 1 && a > 0 && !still) { g.beginPath(); g.arc(cx, y, re * (2.4 - 1.4 * a), 0, 7); g.fillStyle = `rgba(255,196,60,${.6 * (1 - a) * a * 4})`; g.fill(); }
      g.globalAlpha = a; if (q < 0) hole(g, x, y, re); else elec(g, x, y, re); g.globalAlpha = 1;
    }
    g.restore();
    return {cx, dw, run, half};
  };
  const hill = (g, m, o) => {
    /* 전자가 넘어야 할 턱: 오른쪽(n형) 바닥에서 왼쪽(p형)으로 */
    const {x0, x1, y0, y1, V, small, dw, run} = o, cx = (x0 + x1) / 2, B = M.wall(V), k = (y1 - y0 - (small ? 12 : 26)) / (o.open ? 1.05 : 1.95), base = y1 - (small ? 8 : 16), top = base - B * k, P = [], re = small ? 4 : 8, d = max(dw, 3), f = x => { const u = clamp((x - (cx - d)) / (2 * d), 0, 1); return mix(top, base, ease(u)); };
    for (let i = 0; i <= 80; i++) { const x = mix(x0, x1, i / 80); P.push([x, f(x)]); }
    pen.area(g, [...P, [x1, y1], [x0, y1]], '#e3e6f3'); pen.line(g, P, '#8f97bd', small ? 2 : 3.4);
    const n = small ? 7 : 11, t = still ? 0 : m.t;
    for (let i = 0; i < n; i++) { let x; if (run > .02) x = x1 - re - ((i / n + t * (.03 + .08 * run)) % 1) * (x1 - x0 - re * 2); else x = mix(cx + d + re + 4, x1 - re - 3, (i + .5) / n) + wob(i, m.t, small ? 1.4 : 3); elec(g, x, f(x) - re - 1, re); }
    if (B > .12) { const x = cx - d - (small ? 10 : 20); pen.line(g, [[cx + d, base], [x - 6, base]], VIO, 1.4, [4, 4]); pen.span(g, x, top + 1, x, base, VIO, small ? 2.2 : 3.2, small ? 3 : 6); pen.chip(g, `${num(B, 2)} eV`, x - (small ? 6 : 10), max((top + base) / 2, top + (small ? 9 : 14)), small ? 13 : 16, {al: 'right', c: VIO, W: 9999}); }
    pen.text(g, small ? '전자의 턱' : '전자가 넘어야 할 턱', x1 - (small ? 2 : 6), y0 + (small ? 6 : 8), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft});
  };
  const circuit2 = (g, w, h, m) => {
    const {A, small, s, ui} = m, V = vv(s), open = ui.open, x0 = A.x0 + (small ? 6 : 18), x1 = w - (small ? 6 : 26), z = small ? .56 : 1.02, bx0 = x0 + (small ? 26 : 66), bx1 = x1 - (small ? 26 : 66), by0 = A.y0 + (small ? 20 : 34), by1 = by0 + (small ? 44 : 100), yb = h - (small ? 16 : 34), I = M.current(V), lit = clamp(I / 24, 0, 1) ** .7;
    if (!open) {
      const L = x0 + 6, R = x1 - 6, y = (by0 + by1) / 2, P = [[L, y], [L, yb], [R, yb], [R, y]];
      pen.line(g, [[bx0, y], ...P, [bx1, y]], '#6f7d8c', small ? 2.4 : 4);
      if (I > .05) flowDots(g, P, m.t, (small ? 22 : 44) * (.3 + .7 * lit), small ? 2.6 : 4.6, small ? 18 : 36);
      const xc = mix(L, R, .36), xl = mix(L, R, .68), side = round(s.dir) ? 1 : -1;
      cell(g, xc, yb, z, side); pen.chip(g, `${num(s.V, 1)} V`, xc, yb - (small ? 21 : 34), small ? 13 : 16, {c: C.ink, W: w});
      lamp(g, xl, yb - 46 * z, z, I > .05 ? lit : 0);
    }
    const J = junction(g, m, {x0: bx0, x1: bx1, y0: by0, y1: by1, V, small}), px = small ? 13 : 17;
    pen.text(g, 'p형', bx0 + 2, by0 - (small ? 9 : 15), px, {al: 'left', halo: 0, w: 600, c: HOLE}); pen.text(g, 'n형', bx1 - 2, by0 - (small ? 9 : 15), px, {al: 'right', halo: 0, w: 600, c: ELEC});
    if (J.dw > 4) pen.text(g, small ? '빈 층' : '전자도 양공도 없는 층', J.cx, by0 - (small ? 9 : 15), small ? 13 : 15, {halo: 0, c: C.soft});
    hill(g, m, {x0: bx0, x1: bx1, y0: by1 + (small ? 10 : 24), y1: open ? h - (small ? 8 : 26) : yb - (small ? 40 : 82), V, small, open, dw: J.dw, run: J.run});
  };
  /* 전지를 바로, 거꾸로 이은 두 회로 */
  const duo = (g, w, h, m) => {
    const {A, small, ui} = m, x0 = A.x0 + (small ? 4 : 12), W = (w - (small ? 4 : 22) - x0) / 2, z = small ? .74 : 1.35, yt = A.y0 + (small ? 78 : 150), yb = h - (small ? 58 : 108);
    [0, 1].forEach(i => {
      const L = x0 + W * i + (small ? 14 : 36), R = x0 + W * (i + 1) - (small ? 14 : 36), cx = (L + R) / 2, lit = i ? 0 : .9;
      pen.line(g, [[L, yt], [R, yt], [R, yb], [L, yb], [L, yt]], '#6f7d8c', small ? 2.4 : 4);
      if (!i) flowDots(g, [[L, yt], [L, yb], [R, yb], [R, yt]], m.t, small ? 24 : 46, small ? 2.6 : 4.6, small ? 18 : 34);
      lamp(g, mix(L, R, .74), yt - 46 * z, z, lit); if (i && !ui.shut) pen.text(g, '?', mix(L, R, .74), yt - 46 * z, small ? 19 : 32, {halo: 0, w: 700, c: VIO});
      part(g, mix(L, R, .3), yt, z * .9, 1); cell(g, cx, yb, z, i ? 1 : -1);
      pen.text(g, i ? '전지를 거꾸로' : '전지를 바로', cx, yb + (small ? 32 : 54), small ? 13.5 : 17, {halo: 0, w: 600});
    });
  };
  /* 두 갈래에 다이오드를 서로 반대로 */
  const fork = (g, w, h, m) => {
    const {A, small, ui} = m, L = A.x0 + (small ? 44 : 100), R = w - (small ? 24 : 80), z = small ? .66 : 1.12, y1 = A.y0 + (small ? 56 : 112), y2 = y1 + (small ? 72 : 140), yb = h - (small ? 24 : 50);
    pen.line(g, [[L, y1], [R, y1], [R, yb], [L, yb], [L, y1]], '#6f7d8c', small ? 2.4 : 4); pen.line(g, [[L, y2], [R, y2]], '#6f7d8c', small ? 2.4 : 4);
    if (ui.shut) flowDots(g, [[L, y1], [L, yb], [R, yb], [R, y1]], m.t, small ? 24 : 46, small ? 2.6 : 4.6, small ? 18 : 34);
    for (const y of [y2, yb, y1]) for (const x of [L, R]) if (y === y2) pen.dot(g, x, y, small ? 3.5 : 6, '#6f7d8c');
    [[y1, 1], [y2, -1]].forEach(([y, d], i) => {
      const xd = mix(L, R, .3), xl = mix(L, R, .72), zz = z * .95; part(g, xd, y, zz, d); lamp(g, xl, y - 46 * z, z, ui.shut && !i ? .9 : 0);
      for (const [o, t] of [[-1, d > 0 ? 'p' : 'n'], [1, d > 0 ? 'n' : 'p']]) pen.text(g, t, xd + o * 40 * zz, y - (small ? 12 : 19), small ? 14 : 18, {halo: 0, w: 600, c: t === 'p' ? HOLE : ELEC});
      pen.text(g, i ? '아래' : '위', L - (small ? 20 : 42), y, small ? 13.5 : 17, {halo: 0, w: 600});
    });
    cell(g, (L + R) / 2, yb, z, -1);
  };
  const graph = (g, w, h, m) => {
    const {A, small, s} = m, x0 = A.x0 + (small ? 14 : 34), x1 = w - (small ? 14 : 40), y0 = A.y0 + (small ? 22 : 40), yb = h - (small ? 34 : 62), X = V => mix(x0, x1, (V + 1.2) / 2.45), Y = I => yb - (yb - y0) * I / 40, px = small ? 13 : 15, V = vv(s), I = max(0, M.current(V));
    pen.box(g, X(0), y0, X(1.2) - X(0), yb - y0, 0, 'rgba(255,255,255,.75)'); 
    for (const q of [10, 20, 30, 40]) { pen.line(g, [[X(-1.2), Y(q)], [X(1.2), Y(q)]], '#dfe3ee', 1.4); pen.text(g, `${q}`, X(0) - (small ? 5 : 9), Y(q), px, {al: 'right', halo: 3, c: C.soft}); }
    pen.arrow(g, X(-1.22), yb, X(1.24), yb, '#7c8798', small ? 1.8 : 2.4); pen.arrow(g, X(0), yb, X(0), y0 - (small ? 8 : 18), '#7c8798', small ? 1.8 : 2.4);
    for (const q of [-1, -.5, .5, .7, 1]) if (!(small && q === .5)) { pen.line(g, [[X(q), yb], [X(q), yb + 5]], '#7c8798', 1.5); pen.text(g, q === .7 ? '0.7' : num(q, 1), X(q), yb + (small ? 14 : 19), px, {halo: 0, c: q === .7 ? VIO : C.soft, w: q === .7 ? 600 : 400}); }
    pen.text(g, '전류 (mA)', X(0) + (small ? 7 : 12), y0 - (small ? 10 : 18), px, {al: 'left', halo: 0, w: 600}); pen.text(g, '거꾸로 이은 전압', X(-.62), yb - (small ? 14 : 20), px, {halo: 0, c: C.soft}); pen.text(g, small ? '전압 (V)' : '바로 이은 전압 (V)', X(1.2), yb + (small ? 27 : 42), px, {al: 'right', halo: 0, w: 600});
    const P = []; for (let i = 0; i <= 160; i++) { const v = -1.2 + 2.4 * i / 160; P.push([X(v), Y(max(0, M.current(v)))]); }
    pen.line(g, [[X(.7), yb], [X(.7), y0]], VIO, 1.6, [5, 5]); pen.line(g, P, C.green, small ? 3 : 4.5);
    pen.dot(g, X(V), Y(I), small ? 6 : 9, '#fff'); pen.dot(g, X(V), Y(I), small ? 4.2 : 6.5, C.green); pen.chip(g, `${num(abs(V), 1)} V, ${amp(I)} mA`, X(V) - (small ? 10 : 16), Y(I) - (small ? 15 : 22), small ? 13 : 16, {al: V > .3 ? 'right' : 'center', c: C.green, W: w});
  };
  const mains = (g, w, h, m) => {
    /* 교류가 다이오드를 지나면 한쪽만 남는다 */
    const {A, small} = m, x0 = A.x0 + (small ? 92 : 190), x1 = w - (small ? 10 : 34), H = h - A.y0, amp1 = H * (small ? .17 : .16), ya = A.y0 + H * .26, yc = A.y0 + H * .78, px = small ? 13 : 16, T = 2.6, X = u => mix(x0, x1, u), now = still ? .62 : (m.t / (T * 2.5)) % 1, wave = u => 5 * sin(u * 2.5 * 2 * PI), lx = A.x0 + (small ? 44 : 92);
    pen.line(g, [[lx, ya], [lx, yc]], '#6f7d8c', small ? 2.6 : 4.5);
    const v = wave(now), on = v > .7;
    if (on && !still) for (let i = 0; i < 6; i++) { const u = (i / 6 + 1 - (m.t * .5) % 1) % 1; elec(g, lx, mix(ya + (small ? 24 : 44), yc - (small ? 14 : 30), u), small ? 2.8 : 5); }
    /* 콘센트, 다이오드, 전화기 */
    const z = small ? .62 : 1.15, Z = small ? 20 : 38; pen.box(g, lx - Z, ya - Z, Z * 2, Z * 2, small ? 7 : 12, '#fff'); outline(g, lx - Z, ya - Z, Z * 2, Z * 2, small ? 7 : 12, '#aeb8c6', small ? 1.6 : 2.4); pen.dot(g, lx, ya, Z * .68, '#e9edf3'); for (const q of [-1, 1]) pen.dot(g, lx + q * Z * .3, ya, Z * .12, '#4a5562');
    g.save(); g.translate(lx, (ya + yc) / 2); g.rotate(PI / 2); part(g, 0, 0, z, 1); g.restore();
    const pw = Z * 1.05, ph = Z * 1.8; pen.box(g, lx - pw / 2, yc - ph / 2, pw, ph, small ? 4 : 7, '#33414f'); pen.box(g, lx - pw / 2 + 2.5, yc - ph / 2 + (small ? 4 : 7), pw - 5, ph - (small ? 8 : 14), 2, '#dff1e3'); const f = small ? .5 : 1; pen.box(g, lx - 9 * f, yc - 5 * f, 16 * f, 10 * f, 2 * f, C.green); pen.box(g, lx + 7 * f, yc - 2 * f, 3 * f, 4 * f, 1, C.green);
    [[ya, u => wave(u), '콘센트의 교류'], [yc, u => M.half(wave(u)), '다이오드를 지난 뒤']].forEach(([y, fn, t], i) => {
      pen.line(g, [[x0, y], [x1, y]], '#a9b3c4', small ? 1.4 : 2);
      const P = [], Q = []; for (let k = 0; k <= 200; k++) { const u = k / 200, q = fn(u); (u <= now ? P : Q).push([X(u), y - q / 5 * amp1]); }
      const up = P.map(([x, yy]) => [x, min(yy, y)]), dn = P.map(([x, yy]) => [x, max(yy, y)]);
      if (P.length > 1) { pen.area(g, [[x0, y], ...up, [P[P.length - 1][0], y]], 'rgba(46,160,92,.24)'); if (!i) pen.area(g, [[x0, y], ...dn, [P[P.length - 1][0], y]], 'rgba(194,59,34,.16)'); }
      pen.line(g, [...(P.length ? [P[P.length - 1]] : []), ...Q], '#c4ccd8', small ? 1.8 : 2.6); if (P.length > 1) pen.line(g, P, i ? C.green : '#3e4c5a', small ? 2.6 : 4);
      pen.dot(g, X(now), y - fn(now) / 5 * amp1, small ? 4.5 : 7, i ? C.green : '#3e4c5a');
      pen.text(g, t, x0, y - amp1 - (small ? 11 : 20), px, {al: 'left', halo: 0, w: 600});
    });
    pen.chip(g, on ? '흘러요' : '막혀요', small ? lx : lx + 30, (ya + yc) / 2 + (small ? 31 : 0), small ? 13 : 16, {c: on ? C.green : HOLE, W: w, ...(small ? {} : {al: 'left'})});
  };
  const diode = {
    k: '다이오드', nick: '한쪽으로만 흐르는 까닭', s: {dir: 0, V: 0}, b: {dir: 0, V: 0}, act: 'V', cols: '1.05fr 1.15fr 1.2fr',
    n: {
      dir: {i: 1, at: [0, 0], n: '전지를 잇는 방향', opts: ['순방향', '역방향'], c: C.ink, t: C.ink},
      V: {i: 1, at: [0, 1], n: '전지의 전압', u: 'V', d: 1, min: 0, max: 1.2, step: .1, x0: 0, c: PC, tag: () => ''},
      B: {at: [1, .5], n: '넘어야 할 턱', u: 'eV', d: 2, c: VIO, f: s => M.wall(vv(s)), tag: () => '', e: s => (round(s.dir) ? `0.7 + ${tint(PC, num(s.V, 1))}` : s.V > .7 ? '0.7보다 큰 전압이면 사라져요' : `0.7 − ${tint(PC, num(s.V, 1))}`)},
      W: {at: [2, 0], n: '빈 층의 두께', u: '배', d: 2, c: C.sky || '#2f7fb8', f: s => M.empty(vv(s)), tag: () => '', e: () => '전지가 없을 때를 1이라 할 때'},
      I: {at: [2, 1], n: '전류', u: 'mA', c: C.green, f: s => max(0, M.current(vv(s))), fmt: amp, tag: () => '', e: s => (M.current(vv(s)) < .005 ? '거의 흐르지 않아요' : '턱이 낮을수록 많이 흘러요')},
    },
    l: [['dir', 'B', '낮추거나 높이거나'], ['V', 'B'], ['B', 'W'], ['B', 'I', '넘어야 흘러요']],
    steps: [
      {
        k: '예상', h: '전지를 거꾸로 이으면<br>전구는 어떻게 될까요?', p: 'p형과 n형을 붙인 부품이 <b>다이오드</b>예요. 은색 띠가 있는 쪽이 n형이에요. 왼쪽 회로에서는 전구가 켜졌어요.',
        s: {dir: 0, V: 0}, show: [], lit: [], fix: 1, ui: {duo: 1}, ask: ['똑같이 켜진다', '조금 어둡게 켜진다', '켜지지 않는다'],
        a: {h: '거꾸로 이으면<br>켜지지 않아요', show: [], ui: {duo: 1, shut: 1}, p: ['전구만 있다면 방향을 바꿔도 켜져요. 하지만 다이오드는 전류를 한쪽으로만 보내요.', '어두워지는 정도가 아니라 아예 켜지지 않아요. 다이오드는 전류를 한쪽으로만 보내요.', '맞아요. 다이오드는 전류를 한쪽으로만 보내요.']},
        go: '왜 한쪽으로만 흐를까요?',
      },
      {
        k: '빈 층', h: 'p형과 n형이 만나면<br>경계에 턱이 생겨요', p: '경계 가까이의 전자가 건너가 양공을 메우면 둘 다 사라져요. 뒤에 남은 불순물 원자들이 전기를 띠어서 다음 전자를 밀어내요. 이 빈 층을 <b>공핍층</b>이라고 해요.',
        s: {dir: 0, V: 0}, show: ['B', 'W'], lit: ['B', 'W'], fix: 1, ui: {open: 1},
      },
      {
        k: '순방향', h: 'p형에 (+)극을 이으면<br>턱이 낮아져 흘러요', p: '전지가 전자와 양공을 경계 쪽으로 밀어요. 빈 층이 얇아지고 턱이 사라져서, 전자와 양공이 계속 만나며 전류가 흘러요.',
        s: {dir: 0, V: 1}, b: {dir: 0, V: 0}, act: 'V', lit: ['V', 'B', 'W', 'I'], fix: 1, ui: {},
      },
      {
        k: '문턱', h: '전류는 0.7 V쯤부터<br>눈에 띄게 늘어나요', p: '0.5 V에서는 0.07 mA도 안 되는데 1 V에서는 21 mA예요. 0.7 V는 규소 다이오드의 대략값이고, 제품과 온도에 따라 조금씩 달라요.',
        s: {dir: 0, V: .7}, b: {dir: 0, V: .5}, act: 'V', show: ['B', 'I'], lit: ['V', 'B', 'I'], fix: ['dir'], ui: {graph: 1},
      },
      {
        k: '역방향', h: '거꾸로 이으면 턱이<br>더 높아져 막혀요', p: '전지가 전자와 양공을 경계에서 멀리 끌어당겨요. 빈 층이 1.56배로 두꺼워지고 턱도 1.7 eV로 높아져요. 전류는 거의 0이에요.',
        s: {dir: 1, V: 1}, b: {dir: 1, V: 0}, act: 'V', lit: ['dir', 'V', 'B', 'W', 'I'], fix: 1, ui: {},
      },
      {
        k: '충전기', h: '충전기 속 다이오드가<br>교류를 한 방향으로 바꿔요', p: '콘센트의 전류는 방향이 계속 바뀌어요. 다이오드를 지나면 한쪽만 남아요. 진짜 충전기는 다이오드 넷을 써서 반대쪽 반도 뒤집어 쓰고, 축전기로 고르게 다듬어요.',
        s: {dir: 0, V: 0}, show: [], lit: [], fix: 1, ui: {ac: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const I = M.current(vv(s)); return round(s.dir) ? '역방향이에요.<br>전류가 막혀요' : I < .005 ? '턱이 높아서<br>아직 흐르지 않아요' : `순방향 ${num(s.V, 1)} V에서<br>${amp(I)} mA가 흘러요`; }, p: '방향과 전압을 바꿔 보세요. 턱의 높이와 빈 층의 두께가 함께 달라져요.',
        s: {dir: 0, V: .8}, b: {dir: 0, V: .8}, ui: {},
      },
      {
        k: '문제', tasks: [
          {
            h: '전구에 10 mA가 넘게 흐르는<br>가장 낮은 전압은?', p: '방향도 바꿔야 할지 몰라요.',
            s: {dir: 1, V: .5}, b: {dir: 1, V: .5}, show: ['B'], ui: {hush: 1}, btn: '전류 재기', ok: ({s}) => !round(s.dir) && abs(s.V - .9) < .01,
            yes: '맞았어요.<br>순방향 0.9 V예요', yp: '0.8 V에서는 6.8 mA, 0.9 V에서는 13.4 mA가 흘러요. 문턱을 넘으면 조금만 올려도 전류가 크게 늘어요.',
            no: ({s}) => (round(s.dir) ? '역방향이라 막혀 있어요. 턱이 어느 쪽에서 낮아지나요?' : M.current(s.V) < 10 ? `아직 ${amp(M.current(s.V))} mA예요.` : `${amp(M.current(s.V))} mA가 흘러요. 더 낮은 전압에서도 10 mA가 넘어요.`),
          },
          {
            h: '두 갈래에 다이오드를<br>서로 반대로 이었어요', p: '전지의 왼쪽이 (+)극이에요. 어느 전구가 켜질까요?',
            s: {dir: 0, V: 0}, b: {dir: 0, V: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {fork: 1}, after: {shut: 1}, ask: ['위 전구만', '아래 전구만', '둘 다'], ok: 0,
            yes: '맞았어요.<br>위 전구만 켜져요', yp: '위 갈래는 p형이 (+)극 쪽이라 순방향이에요. 아래 갈래는 n형이 (+)극 쪽이라 막혀요.',
            why: ['', '아래 갈래는 (+)극 쪽에 n형이 있어요. 턱이 낮아질까요, 높아질까요?', '다이오드의 방향이 서로 달라요. p형이 (+)극 쪽인 갈래를 찾아 보세요.'],
          },
          {
            h: '역방향으로 이으면 빈 층이<br>두꺼워지는 까닭은?', p: '빈 층은 전자도 양공도 없는 곳이에요.',
            s: {dir: 1, V: 1.2}, b: {dir: 1, V: 1.2}, show: [], lit: [], fix: 1, keep: 1, ui: {}, ask: ['전자와 양공이 양 끝으로 끌려가서', '전자와 양공이 가운데로 모여서', '규소가 늘어나서'], ok: 0,
            yes: '맞았어요.<br>양 끝으로 끌려가요', yp: 'n형에 이은 (+)극이 전자를, p형에 이은 (−)극이 양공을 끌어당겨요. 가운데가 더 넓게 비어요.',
            why: ['', '가운데로 모이는 것은 순방향일 때예요. 그때는 빈 층이 얇아져요.', '토막의 크기는 그대로예요. 움직이는 것은 전자와 양공이에요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      room(g, w, h, m);
      if (ui.duo) return duo(g, w, h, m);
      if (ui.graph) return graph(g, w, h, m);
      if (ui.ac) return mains(g, w, h, m);
      if (ui.fork) return fork(g, w, h, m);
      circuit2(g, w, h, m);
    },
  };

  /* ── 3. 빛을 내는 다이오드 ── */
  const colr = s => light.dark(s.g), bright = E => light.rgb(clamp(E, 1.72, 3.12));
  const led = (g, x, y, z, E, lit, t = 0) => {
    /* (x, y) 는 둥근 머리의 바닥 가운데 */
    const c = bright(E), k = lit * (still ? 1 : .96 + .04 * sin(t * 9)), R = 30 * z, H = 46 * z;
    if (lit > .02) { const s = g.createRadialGradient(x, y - H * .8, 4, x, y - H * .8, 118 * z); s.addColorStop(0, light.css(c, .5 * k)); s.addColorStop(.5, light.css(c, .16 * k)); s.addColorStop(1, light.css(c, 0)); g.fillStyle = s; g.fillRect(x - 118 * z, y - H * .8 - 118 * z, 236 * z, 236 * z); }
    for (const [o, l] of [[-12, 62], [12, 48]]) pen.line(g, [[x + o * z, y + 6 * z], [x + o * z, y + l * z]], '#9aa6b2', 4.4 * z);
    g.beginPath(); g.moveTo(x - R, y); g.lineTo(x - R, y - H); g.arc(x, y - H, R, PI, 0); g.lineTo(x + R, y); g.closePath();
    const s = g.createLinearGradient(x - R, 0, x + R, 0), q = a => light.css(c.map(v => round(mix(236, mix(v, 255, .3), .25 + .75 * lit))), a); s.addColorStop(0, q(.78)); s.addColorStop(.4, q(.5)); s.addColorStop(1, q(.82)); g.fillStyle = s; g.fill(); g.strokeStyle = light.css(c.map(v => round(v * .8)), .75); g.lineWidth = 2 * z; g.setLineDash([]); g.stroke();
    pen.area(g, [[x - 17 * z, y], [x - 17 * z, y - 26 * z], [x - 24 * z, y - 40 * z], [x + 1 * z, y - 40 * z], [x - 6 * z, y - 26 * z], [x - 6 * z, y]], '#7f8b98'); pen.area(g, [[x + 8 * z, y], [x + 8 * z, y - 40 * z], [x + 16 * z, y - 40 * z], [x + 16 * z, y]], '#8f9ba8');
    pen.line(g, [[x - 11 * z, y - 43 * z], [x - 1 * z, y - 55 * z], [x + 12 * z, y - 41 * z]], '#d9b35a', 1.6 * z);
    if (lit > .02) pen.dot(g, x - 11 * z, y - 43 * z, 15 * z, light.css(c.map(v => round(mix(v, 255, .5))), .5 * k)); pen.box(g, x - 16 * z, y - 46 * z, 10 * z, 7 * z, 1, lit > .02 ? '#fff' : light.css(c, 1));
    pen.box(g, x - 36 * z, y - 2 * z, 72 * z, 9 * z, 3 * z, q(.95)); outline(g, x - 36 * z, y - 2 * z, 72 * z, 9 * z, 3 * z, light.css(c.map(v => round(v * .8)), .7), 1.6 * z);
    pen.line(g, [[x + R * .74, y - 12 * z], [x + R * .74, y - H - 2 * z]], 'rgba(255,255,255,.7)', 4 * z);
  };
  const drop = (g, m, o) => {
    /* 전도띠의 전자가 원자가 띠의 빈자리로 떨어지며 빛을 낸다 */
    const {x0, x1, y0, y1, E, small, on, full} = o, H = y1 - y0, bh = H * .2, k = H * .54 / 3.1, yv = y1 - bh, yc = yv - E * k, W = x1 - x0, n = small ? 4 : 6, re = small ? 5 : 9, rr = small ? 5 : 9;
    pen.box(g, x0, yc - bh, W, bh, rr, '#fff'); outline(g, x0, yc - bh, W, bh, rr, '#b8560f', small ? 1.7 : 2.6); pen.box(g, x0, yv, W, bh, rr, '#c9dafa'); outline(g, x0, yv, W, bh, rr, '#2459c4', small ? 1.7 : 2.6);
    const X = i => x0 + W * (i + .5) / n, ye = yc - bh * .42, yh = yv + bh * .45;
    if (full) for (let j = 0; j < 2; j++) for (let i = 0; i < n + 2; i++) elec(g, x0 + W * (i + .5) / (n + 2) + wob(i + j, m.t, small ? .5 : 1), yv + bh * (j ? .74 : .28), re * .9);
    else for (let i = 0; i < n; i++) {
      const f = !on ? 0 : still ? (i % 2 ? .3 : .8) : (m.t / 3.4 + i * .382) % 1, u = clamp((f - .5) / .12, 0, 1), a = f > .62 ? 0 : f < .1 && on && !still ? f / .1 : 1;
      if (a > 0) { g.globalAlpha = a; hole(g, X(i), yh, re); if (u > 0) pen.line(g, [[X(i), ye], [X(i), mix(ye, yh, u * u)]], light.css(bright(E), .6), small ? 1.6 : 2.6, [4, 4]); elec(g, X(i) + (u ? 0 : wob(i, m.t, small ? 1 : 2.4)), mix(ye, yh, u * u), re); g.globalAlpha = 1; }
      if (f > .6) { const v = (f - .6) / .4; g.save(); g.globalAlpha = clamp((1 - v) * 4, 0, 1); light.packet(g, X(i) + v * W * .28 * (i < n / 2 ? -1 : 1), mix((yc + yv) / 2, yc - bh * 1.6, v), i < n / 2 ? -PI * .64 : -PI * .36, clamp(E, 1.7, 3.2), m.t, small); g.restore(); }
    }
    const px = small ? 13 : 16, xr = x1 + (small ? 7 : 16);
    pen.text(g, '전도띠', xr, yc - bh / 2, px, {al: 'left', halo: 0, w: 600, c: '#b8560f'}); pen.text(g, '원자가 띠', xr, yv + bh / 2, px, {al: 'left', halo: 0, w: 600, c: '#2459c4'});
    pen.span(g, xr + 4, yc + 2, xr + 4, yv - 2, light.dark(E), small ? 2 : 3, small ? 3 : 6); pen.text(g, `${num(E, 1)} eV`, xr + (small ? 11 : 18), (yc + yv) / 2, px, {al: 'left', halo: 0, w: 600, c: light.dark(E)});
  };
  const pic3 = (g, w, h, m) => {
    const L = M.wave(m.s.g), x0 = 6, x1 = w - 6, y = h * .3, H = h * .4, X = v => mix(x0, x1, (v - 385) / 340), s = g.createLinearGradient(x0, 0, x1, 0);
    for (let i = 0; i <= 16; i++) s.addColorStop(i / 16, light.css(light.rgb(M.photon(390 + 330 * i / 16)), .75)); pen.box(g, x0, y, x1 - x0, H, 3, s); const x = X(L); pen.line(g, [[x, y - 6], [x, y + H + 6]], '#fff', 5); pen.line(g, [[x, y - 6], [x, y + H + 6]], colr(m.s), 3);
  };
  const LED = {
    k: 'LED', nick: 'LED의 색', s: {g: 1.9}, b: {g: 1.9}, act: 'g', cols: '1fr 1.15fr 1.2fr',
    n: {
      g: {i: 1, at: [0, .5], n: '반도체의 띠 간격', u: 'eV', d: 1, min: 1.8, max: 3.1, step: .1, x0: 0, c: VIO, tag: () => ''},
      E: {at: [1, .5], n: '광자 하나의 에너지', u: 'eV', d: 1, c: C.plum, col: colr, f: s => s.g, tag: () => '', e: () => '띠 간격만큼 떨어지니까요', plain: 1},
      L: {at: [2, 0], n: '나오는 빛의 파장', u: 'nm', c: C.plum, col: colr, f: s => M.wave(s.g), tag: s => M.name(s.g), e: s => `1240 ÷ ${tint(colr(s), num(s.g, 1) + ' eV')}`, pic: pic3},
      V: {at: [2, 1], n: '켜지는 전압', d: 1, c: PC, un: () => 'V쯤', f: s => s.g, tag: () => '', e: () => '전자에 이만큼은 주어야 해요'},
    },
    l: [['g', 'E', '간격만큼 떨어져요'], ['E', 'L', '클수록 짧은 파장'], ['E', 'V']],
    steps: [
      {
        k: '예상', h: '빨간 LED와 파란 LED는<br>무엇이 다를까요?', p: 'LED는 빛을 내는 다이오드예요. 순방향으로 전류를 흘리면 켜져요.',
        s: {g: 1.9}, show: [], lit: [], fix: 1, ui: {pair: 1}, ask: ['겉 플라스틱의 색', '반도체의 띠 간격', '흐르는 전류의 세기'],
        a: {h: '반도체의<br>띠 간격이 달라요', show: [], ui: {pair: 2}, p: ['겉이 투명한 LED도 저마다 다른 색을 내요. 색은 안에 든 반도체의 띠 간격이 정해요.', '맞아요. 겉이 투명해도 저마다 다른 색을 내요. 색은 안에 든 반도체의 띠 간격이 정해요.', '전류를 늘리면 밝아질 뿐 색은 거의 그대로예요. 색은 안에 든 반도체의 띠 간격이 정해요.']},
      },
      {
        k: '만나면 빛', h: '전자가 양공을 메우면<br>빛이 나와요', p: '전도띠의 전자가 원자가 띠의 빈자리로 떨어지면서 띠 간격만큼의 에너지를 광자 하나로 내놓아요. 규소에서는 이 에너지가 거의 열이 돼서, LED에는 갈륨이 든 반도체를 써요.',
        s: {g: 1.9}, show: ['E', 'L'], lit: ['g', 'E', 'L'], fix: 1, ui: {},
      },
      {
        k: '파란빛', h: '띠 간격이 큰 반도체에서는<br>파란빛이 나와요', p: '띠 간격이 1.9 eV에서 2.7 eV로 커지면 653 nm 빨간빛이 459 nm 파란빛으로 바뀌어요.',
        s: {g: 2.7}, b: {g: 1.9}, show: ['E', 'L'], lit: ['g', 'E', 'L'], fix: 1, ui: {},
      },
      {
        k: '켜지는 전압', h: '파란 LED는<br>더 높은 전압이 필요해요', p: '전자를 띠 간격만큼 올려 주어야 하니까, 켜지는 전압도 대략 띠 간격을 따라가요. 빨간 LED는 2 V 가까이, 파란 LED는 3 V 가까이 필요해요. 제품마다 조금씩 달라요.',
        s: {g: 2.7}, b: {g: 2.7}, lit: ['g', 'E', 'V'], fix: 1, ui: {cells: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `띠 간격이 ${num(s.g, 1)} eV면<br>${M.name(s.g)}이 나와요`, p: '띠 간격을 바꿔 보세요. 흰빛 LED는 파란 LED에 노란빛을 내는 형광 물질을 입혀서 만들어요.',
        s: {g: 2.4}, b: {g: 2.4}, ui: {},
      },
      {
        k: '문제', tasks: [
          {
            h: '신호등에 쓸 초록 LED를<br>만들어 보세요', p: '파장이 517 nm쯤인 빛이 필요해요.',
            s: {g: 1.8}, b: {g: 1.8}, show: [], ui: {dark: 1}, btn: '켜 보기', after: {dark: 0}, ok: ({s}) => abs(s.g - 2.4) < .01,
            yes: '맞았어요.<br>2.4 eV예요', yp: '1240 ÷ 517은 약 2.4예요. 띠 간격이 2.4 eV인 반도체를 고르면 돼요.',
            no: ({s}) => `${num(M.wave(s.g))} nm ${M.name(s.g)}이에요. 띠 간격을 ${s.g < 2.4 ? '키워' : '줄여'} 보세요.`,
          },
          {
            h: '1.5 V 건전지 하나로<br>켤 수 있는 LED는?', p: '빨간 LED는 띠 간격이 1.9 eV, 파란 LED는 2.7 eV예요.',
            s: {g: 1.9}, b: {g: 1.9}, show: [], lit: [], fix: 1, keep: 1, ui: {pair: 3}, ask: ['빨간 LED', '파란 LED', '둘 다 켜지지 않는다'], ok: 2,
            yes: '맞았어요.<br>둘 다 켜지지 않아요', yp: '1.5 V로는 전자를 1.9 eV만큼 올려 주기에도 모자라요. 그래서 LED 손전등에는 보통 건전지가 두 개 이상 들어가요.',
            why: ['1.9 V 가까이는 되어야 켜져요. 건전지 하나는 몇 V인가요?', '파란 LED는 빨간 LED보다 더 높은 전압이 필요해요.', ''],
          },
          {
            h: '띠 간격이 1.9 eV인 반도체에<br>1.5 eV 광자를 비추면?', p: 'LED와 반대로, 빛을 받아 전자를 올리는 것이 태양 전지예요.',
            s: {g: 1.9}, b: {g: 1.9}, show: [], lit: [], fix: 1, keep: 1, ui: {sun: 1}, after: {sun: 2}, ask: ['전자가 전도띠로 올라간다', '전자가 올라가지 못한다', '띠 간격 가운데까지 올라간다'], ok: 1,
            yes: '맞았어요.<br>올라가지 못해요', yp: '광자 하나의 에너지가 띠 간격보다 작으면 전자를 올릴 수 없어요. 그래서 태양 전지는 띠 간격이 알맞은 반도체로 만들어요.',
            why: ['1.9 eV가 필요한데 1.5 eV뿐이에요.', '', '띠 간격에는 전자가 머물 계단이 없어요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {s, ui, small, A} = m, x0 = A.x0 + (small ? 4 : 10);
      room(g, w, h, m, '#eeeffa');
      if (ui.pair) {
        const two = ui.pair;
        [1.9, 2.7].forEach((E, i) => {
          const W = (w - x0 - (small ? 4 : 20)) / 2, cx = x0 + W * (i + .5), z = small ? .95 : 1.75, y = A.y0 + (small ? 92 : 178);
          led(g, cx, y, z, E, two > 2 ? 0 : 1, m.t + i);
          const px = small ? 13.5 : 17;
          if (two > 2) { const yb = y + (small ? 88 : 158), q = 12 * z; pen.line(g, [[cx - q, y + 60 * z], [cx - q, y + 66 * z], [cx - q - (small ? 34 : 60), y + 66 * z], [cx - q - (small ? 34 : 60), yb], [cx + q + (small ? 34 : 60), yb], [cx + q + (small ? 34 : 60), y + 66 * z], [cx + q, y + 66 * z], [cx + q, y + 46 * z]], '#6f7d8c', small ? 2.2 : 4); cell(g, cx, yb, small ? .62 : 1.05, -1); pen.text(g, i ? '파란 LED' : '빨간 LED', cx, y - (small ? 82 : 150), px, {halo: 0, w: 600}); pen.text(g, '1.5 V', cx, yb + (small ? 20 : 32), px, {halo: 0, c: C.soft}); return; }
          pen.text(g, i ? '파란 LED' : '빨간 LED', cx, y + (small ? 76 : 136), px, {halo: 0, w: 600});
          if (two > 1) pen.chip(g, `띠 간격 ${num(E, 1)} eV`, cx, y + (small ? 104 : 178), px, {c: light.dark(E), W: w});
        });
        return;
      }
      const E = s.g, on = !ui.dark && !ui.sun, xm = small ? 128 : mix(A.x0, w, .36), cx = (x0 + xm) / 2, z = small ? .92 : 1.6, y = A.y0 + (h - A.y0) * (ui.cells ? .42 : .55);
      if (ui.sun) {
        drop(g, m, {x0: x0 + (small ? 90 : 210), x1: w - (small ? 76 : 150), y0: A.y0 + (small ? 6 : 16), y1: h - (small ? 8 : 28), E, small, on: 0, full: 1});
        /* 답하기 전에는 앞까지만, 답한 뒤에는 그대로 지나간다 */
        const go = ui.sun > 1, f = still ? .4 : (m.t % 2.8) / 2.8, H = h - A.y0, y = h - (small ? 8 : 28) - (H - (small ? 14 : 44)) * (.2 + .54 / 3.1 * E * .5), xa = x0 + 12, xb = go ? w - (small ? 90 : 170) : x0 + (small ? 74 : 186);
        light.packet(g, mix(xa, xb, f), y, 0, 1.66, m.t, small); pen.chip(g, '1.5 eV', x0 + (small ? 34 : 74), y - (small ? 24 : 42), small ? 13 : 16, {c: '#a04436', W: w});
        return;
      }
      if (ui.cells) {
        /* 1.5 V 건전지 둘로 켜기 */
        const zc = small ? .56 : .95, q = 12 * z, yw = y + 70 * z, yb = h - (small ? 26 : 52), W = small ? 54 : 124; pen.line(g, [[cx - q, y + 58 * z], [cx - q, yw], [cx - W, yw], [cx - W, yb], [cx + W, yb], [cx + W, yw], [cx + q, yw], [cx + q, y + 44 * z]], '#6f7d8c', small ? 2.2 : 4);
        for (const o of [-1, 1]) cell(g, cx + o * 45 * zc, yb, zc, -1); pen.text(g, '1.5 V + 1.5 V', cx, yb + (small ? 17 : 32), small ? 13 : 15, {halo: 0, c: C.soft});
      }
      led(g, cx, y, z, E, on ? 1 : 0, m.t);
      if (!ui.cells && on) pen.chip(g, `${num(M.wave(E))} nm`, cx, min(h - (small ? 16 : 34), y + (small ? 84 : 150)), small ? 13 : 17, {c: light.dark(E), W: w});
      drop(g, m, {x0: xm + (small ? 10 : 40), x1: w - (small ? 76 : 150), y0: A.y0 + (small ? 6 : 16), y1: h - (small ? 8 : 28), E, small, on});
    },
  };
  Flow.add('P35-02', {parts: [dope, diode, LED]});
})();
