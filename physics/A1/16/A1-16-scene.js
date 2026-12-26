/* A1-16 등가 원리: 창문 없는 방, 로켓 속의 빛, 은하가 만든 고리, 블랙홀 곁의 시계. 계산은 A1-16-model.js (g = 10 m/s²)
   방 안의 공 · 체중계 · 빛은 중력과 가속을 구별하지 못한다. 그래서 중력도 빛을 휘게 한다 */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, still} = Flow, M = window.A1_16;
  const {min, max, abs, round, floor, sqrt, PI, cos, sin, sign, atan2, hypot} = Math;
  const ACC = C.orange, ACCT = C.orangeT, FEEL = C.plum, PUSH = C.blue, BALL = C.green, WT = '#46596a', MASS = '#7b5a2e', RAY = '#d8412c', GREY = '#76838f';
  const one = k => abs(k - 1) < .005, be = t => t + (/반$/.test(t) ? '이에요' : '예요');
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w = 2, dash, a = 0, b = 6.3) => {
    g.beginPath(); g.arc(x, y, r, a, b); g.strokeStyle = c; g.lineWidth = w; g.lineCap = dash ? 'butt' : 'round'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]);
  };
  const clip = (g, x, y, w, h, r, f) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); f(); g.restore(); };
  const rnd = i => abs(sin(i * 12.99 + 1) * 4375.85 % 1);
  const sky = (g, x, y, w, h, off, n = 60, c = ['#bcc7ec', '#e3dff4']) => {
    pen.fade(g, x, y, w, h, ...c);
    for (let i = 0; i < n; i++) { const X = x + rnd(i) * w, Y = y + ((rnd(i + 200) * h + off) % h + h) % h, r = i % 6 ? 1.2 : 2; pen.dot(g, X, Y, r, '#fff'); }
  };

  /* ── 방 안의 사람. 발이 (x, y), 키 1.65 m ── */
  const human = (g, x, y, k, o = {}) => {
    const L = (p, q, w) => pen.line(g, p, q, w), top = '#5f86bd', low = '#3f5f92', skin = '#eec39c';
    g.save();
    g.translate(x, y);
    g.rotate(o.lean || 0);
    g.scale(k, k);
    for (const s of [-1, 1]) { L([[s * .085, -.8], [s * .095, -.08]], low, .15); L([[s * .1, -.035], [s * .15, -.03]], '#2b343c', .075); }
    for (const s of [-1, 1]) { const f = o.float ? .14 : 0; L([[s * .235, -1.05], [s * (.235 + f), -.8 - f]], skin, .07); L([[s * .19, -1.25], [s * (.235 + f * .6), -1.03]], '#527ab2', .105); }
    L([[0, -1.3], [0, -1.4]], skin, .1);
    pen.area(g, [[-.13, -1.31], [.13, -1.31], [.19, -1.22], [.155, -.8], [-.155, -.8], [-.19, -1.22]], top);
    L([[-.13, -1.27], [.13, -1.27]], top, .08);
    pen.box(g, -.1, -1.16, .2, .1, .02, '#f2f5f8');
    pen.dot(g, 0, -1.5, .13, skin);
    g.beginPath();
    g.arc(0, -1.52, .14, PI * .95, PI * 2.05);
    g.fillStyle = '#4a3527';
    g.fill();
    if (k > 52) { for (const s of [-1, 1]) pen.dot(g, s * .045, -1.485, .013, '#4a3a30'); g.beginPath(); g.arc(0, -1.46, .035, .4, PI - .4); g.strokeStyle = '#a8694a'; g.lineWidth = .012; g.stroke(); }
    g.restore();
  };
  const scale = (g, x, y, k, t, px, up) => {
    pen.box(g, x - k * .3, y - k * .07, k * .6, k * .07, k * .025, '#dfe5ea');
    pen.box(g, x - k * .3, y - k * .026, k * .6, k * .028, k * .012, '#9aa8b4');
    const w = pen.wide(g, t, px) + px * 1.1;
    pen.box(g, x - w / 2, y + up, w, px * 1.6, px * .35, '#24323d');
    pen.text(g, t, x, y + up + px * .83, px, {c: '#ffe08a', halo: 0, w: 600});
  };

  /* ══ 1. 창문 없는 방 ══ */
  const RW = 3.4, RH = 2.6, KG = 50, U0 = 3.2, Y0 = 1.95, X0 = .3, PG = [M.g, 0], TS = .4;
  const feel = s => max(0, M.gEff(PG[s.p], s.a)), fallen = s => .5 * feel(s) * TS * TS, flight = G => (G > .2 ? min(M.fallTime(Y0 - .1, G), (RW - X0 - .12) / U0) : (RW - X0 - .12) / U0);
  const geo1 = m => {
    const {w, h, A, small} = m, W = w - A.x0, H = h - A.y0, k = min(W / 2 * (small ? .8 : .66) / RW, H * (small ? .54 : .53) / RH);
    return {W, H, k, x: [A.x0 + W * .25, A.x0 + W * .75], yf: A.y0 + H * (small ? .77 : .755)};
  };
  /* 방 바깥: S.p 0 지구, 1 빈 우주 */
  const outside = (g, m, G, S, i, x0, x1) => {
    const {h, small, A, mem} = m, {k, yf} = G, cx = G.x[i], W = x1 - x0, hw = (RW / 2 + .26) * k, top = yf - RH * k - .2 * k, fall = !S.p && S.a < -.4, up = !S.p && S.a > .4, t = mem.off;
    if (S.p) sky(g, x0, 0, W, h, t * S.a * 9, small ? 34 : 70);
    else {
      pen.fade(g, x0, 0, W, h, '#bfdcf5', '#f0f8fd');
      for (let q = 0; q < 5; q++) { const Y = ((rnd(q + 5) * h * 1.3 - t * S.a * -11) % (h * 1.3) + h * 1.3) % (h * 1.3) - h * .15, X = (i ? x0 : max(x0, A.x0 + 10)) + rnd(q + 40) * (x1 - (i ? x0 : max(x0, A.x0 + 10))), z = small ? 11 : 24; for (const [a, b, r] of [[-1, 0, .7], [0, -.3, 1], [1, 0, .75]]) pen.dot(g, X + a * z, (fall || up ? Y : h * .1 + q * h * .07) + b * z, r * z, 'rgba(255,255,255,.75)'); }
      if (!fall && !up) {
        const gy = yf + k * (small ? .5 : .62);
        g.fillStyle = '#cfe4a6';
        g.fillRect(x0, gy, W, h - gy);
        g.fillStyle = '#b3d184';
        g.fillRect(x0, gy, W, 3);
        for (const q of [.06, .93]) { const X = x0 + W * q, z = small ? 11 : 26; if (X < A.x0) continue; pen.line(g, [[X, gy], [X, gy - z * 1.3]], '#b08a62', z * .22); pen.dot(g, X, gy - z * 2, z, '#a9cf86'); }
        pen.box(g, cx - hw * 1.12, gy - k * .06, hw * 2.24, k * .16, 3, '#aab4bc');
      } else if (fall) { const r = W * 1.1; oval(g, cx, h + r - (small ? 22 : 40), r, r, '#a9d08a'); }
    }
    /* 로켓 겉모습 */
    const body = '#f6f8fb', edge = '#a9b5c1';
    if (S.a > .4) {
      const f = (S.a / 10) ** .6 * k * (.75 + .1 * sin(t * 40)), y = yf + k * .46;
      for (const [z, c, q] of [[.42, 'rgba(240,140,40,.55)', 1], [.28, 'rgba(250,190,70,.85)', .72], [.14, '#fff6d8', .42]]) { g.beginPath(); g.moveTo(cx - k * z, y); g.quadraticCurveTo(cx - k * z * 1.1, y + f * q * .6, cx, y + f * q); g.quadraticCurveTo(cx + k * z * 1.1, y + f * q * .6, cx + k * z, y); g.fillStyle = c; g.fill(); }
    }
    pen.area(g, [[cx - k * .3, yf + k * .2], [cx + k * .3, yf + k * .2], [cx + k * .46, yf + k * .48], [cx - k * .46, yf + k * .48]], '#7b8896');
    for (const s of [-1, 1]) pen.area(g, [[cx + s * hw, yf - k * .7], [cx + s * (hw + k * .42), yf + k * .34], [cx + s * (hw + k * .42), yf + k * .5], [cx + s * hw * .8, yf + k * .24]], '#e2674c');
    const nh = min(k * 1.5, top - A.y0 + (small ? 4 : -4)), nose = (a, c) => { g.beginPath(); g.moveTo(cx - hw, top + 2); g.bezierCurveTo(cx - hw, top - nh * .42, cx - hw * .3, top - nh * .74, cx, top - nh); g.bezierCurveTo(cx + hw * .3, top - nh * .74, cx + hw, top - nh * .42, cx + hw, top + 2); g.closePath(); g.save(); g.clip(); g.fillStyle = c; g.fillRect(cx + hw * a, top - nh, hw * 2, nh + 4); g.restore(); };
    nose(-1, '#e2674c');
    nose(.45, '#cf563d');
    pen.box(g, cx - hw, top, hw * 2, yf - top + k * .26, k * .1, body);
    pen.box(g, cx - hw, top, hw * .16, yf - top + k * .26, k * .1, '#fff');
    pen.box(g, cx + hw * .86, top, hw * .14, yf - top + k * .26, k * .1, edge);
  };
  /* 방 안. (cx, yf) 는 바닥 가운데 */
  const room = (g, m, G, S, i, o) => {
    const {small, mem, ui} = m, fs = m.fs, {k, yf} = G, cx = G.x[i], x = cx - RW * k / 2, y = yf - RH * k, W = RW * k, H = RH * k, GF = feel(S), X = u => x + u * k, Y = v => yf - v * k;
    pen.box(g, x - k * .09, y - k * .09, W + k * .18, H + k * .18, k * .12, '#8b9aa9');
    pen.fade(g, x, y, W, H, '#fbfcfd', '#eef2f6');
    for (let q = 1; q < 5; q++) pen.line(g, [[X(q * RW / 5), y], [X(q * RW / 5), yf]], '#e0e6ec', 1.4);
    pen.box(g, X(RW * .35), y, RW * .3 * k, k * .07, 2, '#ffd76a');
    g.fillStyle = '#b9c4ce';
    g.fillRect(x, yf - k * .05, W, k * .05);
    /* 공을 옆으로 던지는 기계 */
    if (!ui.two) { pen.box(g, X(0), Y(Y0 + .16), k * .2, k * .32, k * .04, '#5c6b78'); pen.box(g, X(.12), Y(Y0 + .1), k * .14, k * .2, k * .03, '#7f8d99'); }
    const px = 2.82, fl = GF < .2 ? .1 + .03 * sin(mem.off * 1.4 + i) : 0;
    scale(g, X(px), yf - k * .05, k, `${num(KG * GF)} N`, small ? 13 : 19, small ? k * .13 : k * .12);
    human(g, X(px), yf - k * (.115 + fl), k * .98, {float: GF < .2, lean: GF < .2 ? .06 * sin(mem.off + i * 2) : 0});
    if (o.empty) return;
    if (ui.two) {
      const T = M.fallTime(Y0 - .2, GF), t = o.t(T);
      for (const [u, z, c, n] of [[.75, .2, '#5b6570', small ? '5 kg' : '무거운 공'], [1.75, .09, '#e9a13a', small ? '1 kg' : '가벼운 공']]) {
        const y = q => Y(Y0 - .5 * GF * q * q - (.2 - z));
        pen.line(g, [[X(u), y(0)], [X(u), Y(z + .05)]], 'rgba(80,96,112,.35)', small ? 1.6 : 2, [4, 5]);
        for (let q = 0; q < t - .06; q += .15) pen.ball(g, X(u), y(q), k * z * .9, c, .28);
        pen.ball(g, X(u), y(t), k * z, c);
        pen.text(g, n, X(u), Y(2.36), small ? 13 : fs - 1, {c: C.soft, w: 600});
      }
      return;
    }
    /* 공 */
    const T = flight(GF), t = o.t(T), at = q => { const [bx, by] = M.ballAt(U0, Y0, GF, q); return [X(X0 + bx), Y(by)]; }, r = k * (small ? .1 : .09);
    if (o.ref != null && abs(o.ref - GF) > .05) { const T2 = flight(o.ref), a2 = q => { const [bx, by] = M.ballAt(U0, Y0, o.ref, q); return [X(X0 + bx), Y(by)]; }; pen.line(g, Array.from({length: 21}, (_, j) => a2(T2 * j / 20)), 'rgba(80,96,112,.6)', small ? 1.8 : 2.4, [6, 5]); }
    pen.line(g, Array.from({length: 21}, (_, j) => at(T * j / 20)), 'rgba(31,127,76,.22)', small ? 2.4 : 3.6);
    pen.line(g, Array.from({length: 21}, (_, j) => at(t * j / 20)), BALL, small ? 2.4 : 3.6);
    for (let q = .1; q < t - .01; q += .1) pen.ball(g, ...at(q), r * .8, BALL, .45);
    pen.ball(g, ...at(t), r, BALL);
    /* 공이 떨어지는 까닭 */
    if (ui.why) {
      const z = small ? 4 : 6, f = small ? 13 : fs - 1;
      for (const u of [.4, .85, 1.3]) if (S.p) pen.arrow(g, X(u), Y(.06), X(u), Y(.52), ACC, z); else pen.arrow(g, X(u), Y(1), X(u), Y(.54), WT, z);
      if (S.p) pen.text(g, '바닥이 올라와요', X(.85), Y(.74), f, {c: ACCT, w: 600}); else pen.text(g, '중력이 당겨요', X(.85), Y(.32), f, {c: WT, w: 600});
    }
  };
  const spot = S => (S.p ? (S.a > .4 ? '빈 우주에서 가속하는 로켓' : '빈 우주에 떠 있는 로켓') : S.a < -.4 ? '지구로 떨어지는 로켓' : S.a > .4 ? '지구에서 떠오르는 로켓' : '지구 땅 위의 로켓');
  const spotS = S => (S.p ? (S.a > .4 ? '빈 우주, 가속' : '빈 우주, 둥둥') : S.a < -.4 ? '지구, 떨어짐' : S.a > .4 ? '지구, 떠오름' : '지구 땅 위');
  const same = {
    k: '방', nick: '창문 없는 방',
    s: {p: 1, a: 10}, b: {p: 0, a: 0}, act: 'a', cols: '1.1fr 1.1fr 1.2fr',
    n: {
      p: {i: 1, at: [0, 0], n: '로켓이 있는 곳', opts: ['지구', '빈 우주'], c: WT},
      a: {i: 1, at: [0, 1], n: '로켓의 가속도', u: 'm/s²', min: -10, max: 20, step: 1, x0: -10, c: ACC, t: ACCT},
      G: {at: [1, .5], n: '방 안에서 느끼는 중력', u: 'm/s²', c: FEEL, f: feel, e: s => `중력 ${tint(WT, num(PG[s.p]))} ${s.a < 0 ? '−' : '+'} 가속 ${tint(ACCT, num(abs(s.a)))}`, tag: s => (one(feel(s) / 10) ? '지구와 같음' : feel(s) < .05 ? '무중력' : `지구의 ${times(feel(s) / 10)}`)},
      N: {at: [2, 0], n: '체중계 눈금 (50 kg)', u: 'N', c: PUSH, f: s => KG * feel(s), e: s => `50 kg × ${tint(FEEL, num(feel(s)))}`, tag: () => ''},
      d: {at: [2, 1], n: '공이 0.4초 동안 떨어진 거리', u: 'm', d: 2, c: BALL, f: fallen, e: s => `½ × ${tint(FEEL, num(feel(s)))} × 0.4²`, tag: () => ''},
    },
    l: [['p', 'G', '아래로 당겨요'], ['a', 'G', '바닥이 올라와요'], ['G', 'N'], ['G', 'd']],
    claim(m) {
      const G = feel(m.s);
      return one(G / 10) ? '이 방은 지구 땅 위의 방과<br>구별할 수 없어요' : G < .05 ? '이 방 안에서는<br>모든 것이 둥둥 떠요' : `이 방 안에서는 지구보다<br>${times(G / 10)}${G > 10 ? ' 무겁게' : '로 가볍게'} 느껴요`;
    },
    steps: [
      {
        k: '예상', h: '창문 없는 방이 두 개 있어요.<br>어느 쪽이 지구에 있을까요?', p: '하나는 땅 위에 서 있고, 하나는 빈 우주에서 위로 빨라지는 로켓 속에 있어요. 공과 체중계를 보고 골라 보세요.',
        s: {p: 1, a: 10}, show: [], fix: 1, ui: {cover: 1}, ask: ['왼쪽 방', '오른쪽 방', '알 수 없다'],
        a: {
          h: '공도 체중계도 똑같아서<br>알아낼 수가 없어요', p: ['왼쪽이 지구인 것은 맞아요. 그런데 방 안만 봐서는 근거가 없어요. 공도 체중계도 오른쪽과 똑같으니까요.', '밖을 열어 보니 지구에 있는 것은 왼쪽이었어요. 공도 체중계도 똑같으니 틀릴 수밖에 없어요.', '맞아요. 밖을 열어 봐야 알 수 있어요. 왼쪽이 지구, 오른쪽이 우주였어요.'],
          show: [], ui: {},
        },
        go: '왜 똑같을까요?',
      },
      {
        k: '까닭', h: '지구에서는 공이 떨어지고<br>우주에서는 바닥이 올라와요', p: '지구에서는 중력이 공을 아래로 당겨요. 우주에서는 아무도 당기지 않지만 방이 위로 빨라지며 공에게 다가와요. 방 안에서 보면 둘 다 1초에 10 m/s씩 빨라지며 떨어져요.',
        s: {p: 1, a: 10}, lit: ['p', 'a', 'G'], show: ['G'], ui: {why: 1},
      },
      {
        k: '두 공', h: '무거운 공도 가벼운 공도<br>함께 바닥에 닿아요', p: '우주에서는 바닥이 올라오는 것이니 당연해요. 지구에서도 똑같은 까닭은, 중력이 당기는 정도를 정하는 질량과 움직이기 어려운 정도를 정하는 질량이 같기 때문이에요. <b>중력 질량 = 관성 질량</b>',
        s: {p: 1, a: 10}, lit: ['G', 'd'], ui: {two: 1},
      },
      {
        k: '구별', h: '꼭 10 m/s²일 때만<br>지구와 똑같아요', p: '15 m/s²로 빨라지면 공이 더 빨리 떨어지고 눈금도 750 N이 돼요. 꼭 g만큼 빨라지면 방 안에서 무슨 실험을 해도 중력과 가속을 구별할 수 없어요. 이것이 <b>등가 원리</b>예요.',
        s: {p: 1, a: 15}, act: 'a', ui: {ref: 1},
      },
      {
        k: '무중력', h: '떨어지는 방 안은<br>우주에 떠 있는 방과 같아요', p: '왼쪽 로켓은 엔진이 꺼져 지구로 떨어지고 있어요. 방도 사람도 공도 똑같이 떨어지니 서로 누르지 않아요. 던진 공은 곧게 날아가고 눈금은 0이에요.',
        s: {p: 1, a: 0}, b: {p: 0, a: -10}, ui: {},
      },
      {
        k: '바꿔 보기', free: 1, h: m => same.claim(m), p: '왼쪽은 지구 땅 위의 방이에요. 오른쪽 방의 장소와 가속도를 바꿔서, 똑같은 방과 다른 방을 만들어 보세요. 가속도는 위쪽이 +이고, 점선은 왼쪽 방의 공이에요.',
        s: {p: 1, a: 6}, ui: {ref: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '지구에 있는 이 방을<br>달처럼 느끼게 만들어 보세요', p: '달의 중력은 2 m/s²로 어림해요. 로켓의 가속도를 정하고 공을 던져 보세요. 위쪽이 +예요. (g = 10 m/s²)',
            s: {p: 0, a: 0}, b: {p: 0, a: 0}, act: 'a', show: [], fix: ['p'], ui: {ref: 1, wait: 1}, btn: '공 던지기', throw: () => 2.3, ok: m => abs(feel(m.s) - 2) < .1, yes: '맞았어요. 아래로 8 m/s²예요', yp: '중력 10에서 8을 빼면 2 m/s²만 남아요. 비행기가 이렇게 떨어지며 날면 안에서 달의 무게를 연습할 수 있어요.',
            no: m => `느끼는 중력이 ${num(feel(m.s))} m/s²이에요. ${feel(m.s) > 2 ? '더 가벼워지려면 아래로 더 빨리 떨어져야 해요.' : '너무 가벼워요. 조금 천천히 떨어져야 해요.'}`,
          },
          {
            h: '엔진이 꺼져 떨어지는 로켓에서<br>공과 빛을 옆으로 쏘면요?', p: '로켓은 지구로 자유 낙하하고 있어요. 방 안의 사람이 보는 모습을 골라 보세요.',
            s: {p: 0, a: -10}, b: {p: 0, a: 0}, show: [], fix: 1, ui: {wait: 1, one: 1, hide: 1}, after: {wait: 0, light: 1, hide: 0}, ask: ['둘 다 곧게 간다', '공만 아래로 휜다', '둘 다 아래로 휜다'], ok: 0, yes: '맞았어요. 둘 다 곧게 가요',
            yp: '중력 10에서 떨어지는 가속도 10을 빼면 0이에요. 빈 우주에 떠 있는 방과 똑같아서 공도 빛도 곧게 가요.',
            why: ['', '공은 방과 똑같이 떨어지고 있어요. 방 안에서 보면 아래로 처질 까닭이 없어요.', '땅 위에 서 있는 방이라면 그래요. 지금은 방도 함께 떨어지고 있어요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {off: 0, open: m.ui.cover ? 0 : 1, k: ''}; },
    tick(m, e) {
      const {mem, s, ui} = m;
      if (mem.off == null) return;
      if (s.p && s.a < 0) s.a = 0;
      mem.off = (mem.off + e) % 600;
      mem.open += ((ui.cover ? 0 : 1) - mem.open) * (still ? 1 : min(1, e * 4));
      const k = `${s.p},${num(s.a, 1)}`;
      if (k !== mem.k || ui.wait) { mem.k = k; m.t = 0; }
    },
    draw(g, w, h, m) {
      const {s, b, ui, small, A, mem} = m, fs = m.fs, G = geo1(m), mid = A.x0 + G.W / 2, o1 = ui.one;
      if (o1) G.x = [A.x0 + G.W * .5, A.x0 + G.W * .5];
      const list = o1 ? [[s, 1, 0, w]] : [[b, 0, 0, mid], [s, 1, mid, w]], time = T => (ui.wait ? 0 : still ? T * .85 : clamp(m.t * .4 % (T + .5) - .1, 0, T));
      const T2 = max(...list.map(q => flight(feel(q[0]))));
      for (const [S, i, x0, x1] of list) clip(g, x0, 0, x1 - x0, h, 0, () => {
        if (mem.open < .99) { pen.fade(g, x0, 0, x1 - x0, h, '#e9ecf1', '#f5f6f8'); }
        if (mem.open > .01) { g.save(); g.globalAlpha = mem.open; outside(g, m, G, S, i, x0, x1); g.restore(); }
        const lone = ui.wait || still ? time : T => min(T, clamp(m.t * .4 % (T2 + .5) - .1, 0, T2));
        room(g, m, G, S, i, {t: lone, ref: ui.ref && i ? feel(b) : null, empty: ui.hide});
        if (ui.light) { const y = G.yf - 1.6 * G.k, x = G.x[i] - RW * G.k / 2; pen.line(g, [[x, y], [x + RW * G.k, y]], RAY, small ? 2.4 : 3.6); pen.dot(g, x + RW * G.k * (m.t * .5 % 1), y, small ? 4 : 6, RAY); pen.text(g, '빛', x + (small ? 16 : 24), y + (small ? 11 : 16), fs, {c: RAY, w: 600}); pen.text(g, '공', x + (small ? 34 : 60), G.yf - Y0 * G.k - (small ? 11 : 17), fs, {c: BALL, w: 600}); }
        const label = ui.cover ? (i ? '오른쪽 방' : '왼쪽 방') : small ? spotS(S) : spot(S);
        pen.chip(g, label, G.x[i], h - (small ? 12 : 22), small ? 13 : fs, {c: INK(S, ui)});
      });
      if (!o1) { g.fillStyle = '#fff'; g.fillRect(mid - (small ? 1.5 : 2.5), small ? 0 : A.y0 - 8, small ? 3 : 5, h); }
      if (ui.cover) pen.text(g, '바깥은 가려 두었어요', mid, A.y0 + (small ? 12 : 22), small ? 13 : 15, {c: C.soft});
    },
  };
  const INK = (S, ui) => (ui.cover ? C.ink : S.p ? '#4b56a0' : '#2f7048');

  /* ══ 2. 로켓 속의 빛 ══ */
  const CP = 10, HH = 2.4, HL = 1.95;                                               /* 화면의 빛은 1초에 10 m 로 아주 느리게 */
  const tL = s => s.L / CP, dL = s => M.lightDrop(s.L, CP, s.a);
  const geo2 = m => {
    const {w, h, A, small, ui} = m, W = w - A.x0, H = h - A.y0, n = ui.one ? 1 : 2, k = min((H - (small ? 26 : 60)) / (ui.one ? 4.3 : 5), W / n / (small ? 4.7 : 5.1));
    return {W, H, n, k, yb: h - (small ? 16 : 34), x: n === 2 ? [A.x0 + W * .25, A.x0 + W * .75] : [A.x0 + W * .5, A.x0 + W * .5]};
  };
  /* 방 하나: (cx, yf) 바닥 가운데, ghost 이면 테두리만 */
  const cabin = (g, cx, yf, L, k, ghost, flame, off = 0) => {
    const x = cx - L * k / 2, y = yf - HH * k;
    if (ghost) { g.save(); g.globalAlpha = ghost; g.beginPath(); g.roundRect(x - k * .06, y - k * .06, L * k + k * .12, HH * k + k * .12, k * .08); g.strokeStyle = '#7d8b9a'; g.lineWidth = 2; g.stroke(); g.restore(); return; }
    if (flame) for (const [z, c, q] of [[.34, 'rgba(240,140,40,.6)', 1], [.2, 'rgba(252,205,90,.95)', .62]]) { const f = k * q * (.25 + flame * .035) * (1 + .12 * sin(off * 40)); pen.area(g, [[cx - k * z, yf + k * .2], [cx + k * z, yf + k * .2], [cx, yf + k * .2 + f]], c); }
    pen.area(g, [[cx - k * .3, yf], [cx + k * .3, yf], [cx + k * .4, yf + k * .22], [cx - k * .4, yf + k * .22]], '#7b8896');
    for (const s of [-1, 1]) pen.area(g, [[cx + s * (L * k / 2 + k * .1), yf - k * .75], [cx + s * (L * k / 2 + k * .36), yf + k * .1], [cx + s * (L * k / 2 + k * .36), yf + k * .3], [cx + s * (L * k / 2 - k * .1), yf + k * .1]], '#e2674c');
    { const hw = L * k / 2 + k * .13, y0 = y - k * .1, nh = k * .62; g.beginPath(); g.moveTo(cx - hw + k * .08, y0); g.bezierCurveTo(cx - hw * .8, y0 - nh * .7, cx - hw * .25, y0 - nh * .8, cx, y0 - nh); g.bezierCurveTo(cx + hw * .25, y0 - nh * .8, cx + hw * .8, y0 - nh * .7, cx + hw - k * .08, y0); g.closePath(); g.fillStyle = '#cf563d'; g.fill(); }
    pen.box(g, x - k * .13, y - k * .13, L * k + k * .26, HH * k + k * .26, k * .16, '#e2674c');
    pen.box(g, x - k * .08, y - k * .08, L * k + k * .16, HH * k + k * .16, k * .1, '#f6f8fb');
    pen.fade(g, x, y, L * k, HH * k, 'rgba(252,253,254,1)', 'rgba(238,242,246,1)');
    for (let q = 1; q < 5; q++) pen.line(g, [[x + L * k * q / 5, y], [x + L * k * q / 5, yf]], '#e2e8ed', 1.3);
    g.fillStyle = '#b9c4ce';
    g.fillRect(x, yf - k * .05, L * k, k * .05);
  };
  const torch = (g, x, y, k) => { pen.box(g, x - k * .02, y - k * .09, k * .3, k * .18, k * .04, '#4a5764'); pen.box(g, x + k * .24, y - k * .12, k * .1, k * .24, k * .03, '#6b7a88'); pen.dot(g, x + k * .35, y, k * .045, '#ffd9cf'); };
  const beam = {
    k: '빛', nick: '로켓 속의 빛',
    s: {a: 10, L: 4, hit: 0}, b: {a: 10, L: 4}, act: 'a', cols: '1.1fr 1fr 1.25fr',
    n: {
      a: {i: 1, at: [0, 0], n: '로켓의 가속도', u: 'm/s²', min: 0, max: 20, step: 1, c: ACC, t: ACCT},
      L: {i: 1, at: [0, 1], n: '방의 폭', u: 'm', d: 1, min: 2, max: 4, step: .5, c: MASS},
      t: {at: [1, 1], n: '빛이 건너는 시간', u: '초', d: 2, c: WT, f: tL, e: s => `${tint(MASS, num(s.L, 1) + ' m')} ÷ ${CP} m/s`},
      d: {at: [2, .5], n: '빛이 휜 거리', u: 'm', d: 2, c: RAY, t: '#b9341f', f: dL, e: s => `½ × ${tint(ACCT, num(s.a))} × ${tint(WT, num(tL(s), 2))}²`},
    },
    l: [['a', 'd', '방이 빨리 달아날수록'], ['L', 't', '멀수록 오래'], ['t', 'd', '그동안 방이 올라가요']],
    claim(m) {
      const {s, b} = m, q = dL(s) / dL(b);
      return s.a < .5 ? '가속하지 않으면<br>빛은 곧게 가요' : one(q) ? '빛은 언제나 가속도의<br>반대쪽으로 휘어 보여요' : `빛이 처지는 거리가<br>처음의 ${be(times(q))}`;
    },
    steps: [
      {
        k: '예상', h: '위로 빨라지는 로켓 안에서<br>빛을 옆으로 쏘면요?', p: '로켓에 탄 사람에게는 빛이 어떻게 보일까요? 먼저 골라 보세요. 빛은 1초에 10 m만 가는 것처럼 아주 느리게 그렸어요.',
        s: {a: 10, L: 4}, show: [], fix: 1, ui: {one: 1, wait: 1, inn: 1}, ask: ['곧게 간다', '위로 휜다', '아래로 휜다'],
        a: {
          h: '아래로 휘어 보여요.<br>가속도의 반대쪽이에요', p: ['로켓이 빨라지지 않으면 그래요. 빨라지는 동안에는 빛이 벽의 더 낮은 곳에 닿아요.', '로켓이 위로 가니 빛도 따라갈 것 같지요. 그런데 빛은 로켓을 따라 빨라지지 않아요. 자주 하는 실수예요.', '맞아요. 공이 아래로 떨어지는 것과 똑같은 쪽이에요.'],
          show: ['d'], ui: {one: 1, inn: 1},
        },
        go: '밖에서 보기',
      },
      {
        k: '밖에서', h: '밖에서 보면 빛은 곧게 가고<br>방이 위로 달아나요', p: '왼쪽은 우주에 가만히 떠 있는 사람이 본 모습이에요. 빛이 방을 건너는 0.4초 동안 방이 0.8 m 올라가요. 그래서 빛은 건너편 벽의 0.8 m 낮은 곳에 닿아요.',
        s: {a: 10, L: 4}, ui: {},
      },
      {
        k: '세게', h: '더 세게 빨라질수록<br>빛이 더 많이 휘어요', p: '가속도가 2배면 그동안 방이 올라가는 거리도 2배예요. 빛이 휘는 정도로는 로켓의 가속도를 잴 수 있어요.',
        s: {a: 20, L: 4}, b: {a: 10, L: 4}, act: 'a', lit: ['a', 'd'], ui: {ref: 1},
      },
      {
        k: '중력', h: '중력이 있는 곳에서도<br>빛은 똑같이 휘어야 해요', p: '방 안에서는 중력과 가속을 구별할 수 없으니까요. 지구의 방에서는 실제로 10⁻¹⁵ m쯤만 처져서 볼 수 없어요. 아인슈타인은 무거운 공이 고무판을 누르듯 질량이 <b>시공간</b>을 휘게 한다고 설명했어요.',
        s: {a: 10, L: 4}, ui: {earth: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => beam.claim(m), p: '막대를 움직여 보세요. 빛의 빠르기는 1초에 10 m로 아주 느리게 그렸어요. 진짜 빛은 3000만 배 빨라서 거의 휘지 않아요.',
        s: {a: 15, L: 4}, ui: {ref: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '빛이 닿을 자리에<br>과녁을 옮겨 보세요', p: '로켓은 위로 16 m/s²로 빨라지고 방의 폭은 2.5 m예요. 빛은 1초에 10 m를 간다고 해요. 회색 점선에서 얼마나 처질까요?',
            s: {a: 16, L: 2.5, hit: 0}, b: {a: 16, L: 2.5}, show: [], fix: 1, ui: {one: 1, inn: 1, wait: 1, hit: 1}, btn: '빛 쏘기', throw: () => .25 / .2 + .5, ok: m => abs(m.s.hit - .5) < .08, yes: '맞았어요. 0.5 m 아래예요', yp: '2.5 m를 건너는 데 0.25초 걸려요. 그동안 방이 ½ × 16 × 0.25² = 0.5 m 올라가요.',
            no: m => (m.s.hit < 0 ? '빛은 가속도의 반대쪽, 곧 아래쪽으로 처져요.' : m.s.hit < .5 ? '빛이 과녁보다 아래에 닿았어요. 건너는 시간 동안 방이 얼마나 올라가는지 구해 보세요.' : '빛이 과녁보다 위에 닿았어요. 건너는 시간 동안 방이 얼마나 올라가는지 구해 보세요.'),
          },
          {
            h: '로켓이 아래로 빨라진다면<br>빛은 어느 쪽으로 휠까요?', p: '이번에는 로켓을 거꾸로 돌려 화면 아래쪽으로 점점 빠르게 가요. 방 안의 카메라로 본 모습을 골라 보세요. 중력이 없는 빈 우주예요.',
            s: {a: 10, L: 4}, show: [], fix: 1, ui: {one: 1, inn: 1, wait: 1, flip: 1}, after: {wait: 0}, ask: ['화면 아래로 휜다', '화면 위로 휜다', '곧게 간다'], ok: 1, yes: '맞았어요. 언제나 가속도의 반대쪽이에요', yp: '밖에서 보면 빛은 곧게 가고 방이 아래로 달아나요. 그래서 안의 사람은 천장에 발을 딛게 되고, 빛은 이번에도 발 쪽으로 휘어 보여요.',
            why: ['로켓이 위로 빨라질 때의 모습이에요. 이번에는 방이 어느 쪽으로 달아나는지 보세요.', '', '빠르기가 일정할 때의 모습이에요. 지금은 점점 빨라지고 있어요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {off: 0, k: ''}; },
    tick(m, e) {
      const {mem, s, ui} = m, k = `${num(s.a, 1)},${num(s.L, 1)}`;
      if (mem.off == null) return;
      mem.off = (mem.off + e) % 600;
      if (k !== mem.k || ui.wait) { mem.k = k; m.t = 0; }
    },
    knobs(m) { if (!m.ui.hit) return []; const G = geo2(m); return [{id: 'hit', x: G.x[1] + m.s.L * G.k / 2, y: beam.base(m, G) - (HL - m.s.hit) * G.k, r: 44}]; },
    pull(m, id, x, y) { const G = geo2(m); m.set({hit: clamp(round((HL - (beam.base(m, G) - y) / G.k) * 20) / 20, -.35, 1.8)}); },
    base: (m, G) => (m.ui.one ? m.A.y0 + G.H * .5 + HH * G.k * .5 : G.yb - G.k * (m.small ? .35 : .4) - 0),
    draw(g, w, h, m) {
      const {s, b, ui, small, A, mem} = m, fs = m.fs, G = geo2(m), {k, n} = G, T = tL(s), t = ui.wait ? 0 : still ? T : clamp(m.t * .2 % (T + .28) - .04, 0, T), mid = A.x0 + G.W / 2, fl = ui.flip ? -1 : 1;
      const rise = q => M.shipRise(s.a, q), yf0 = beam.base(m, G);
      const outer = (cx, x0, x1) => clip(g, x0, 0, x1 - x0, h, 0, () => {
        sky(g, x0, 0, x1 - x0, h, 0, small ? 34 : 80);
        const X = q => cx - s.L * k / 2 + q * k, yL = yf0 - HL * k;
        for (const q of [0, .5, 1]) if (t > T * q + .001 || q === 0) cabin(g, cx, yf0 - rise(T * q) * k, s.L, k, .5);
        cabin(g, cx, yf0 - rise(t) * k, s.L, k, 0, s.a, mem.off);
        pen.line(g, [[X(0) - k * .3, yL], [X(s.L) + k * .3, yL]], 'rgba(60,75,90,.45)', 1.6, [5, 5]);
        torch(g, X(0), yf0 - rise(t) * k - HL * k, k);
        pen.line(g, [[X(0), yL], [X(CP * t), yL]], RAY, small ? 3 : 5);
        pen.dot(g, X(CP * t), yL, small ? 5 : 8, RAY);
        if (rise(t) > .12) { const x = X(s.L) + k * .34; pen.span(g, x, yL, x, yL - rise(t) * k, ACC, small ? 2 : 3, small ? 4 : 6); if (!small && rise(t) > .3) pen.chip(g, `${num(rise(t), 2)} m`, x - k * .42, yL - rise(t) * k / 2, fs - 1, {al: 'right', c: ACCT}); }
      });
      const inner = (cx, x0, x1, ground) => clip(g, x0, 0, x1 - x0, h, 0, () => {
        if (ground) {
          pen.fade(g, x0, 0, x1 - x0, h, '#bfdcf5', '#f0f8fd');
          const gy = yf0 + k * .2;
          g.fillStyle = '#cfe4a6';
          g.fillRect(x0, gy, x1 - x0, h - gy);
          g.fillStyle = '#b3d184';
          g.fillRect(x0, gy, x1 - x0, 3);
        } else sky(g, x0, 0, x1 - x0, h, fl * mem.off * s.a * 9, small ? 34 : ui.one ? 110 : 80);
        if (ui.flip) { g.save(); g.translate(cx, yf0 - HH * k / 2); g.rotate(PI); g.translate(-cx, -(yf0 - HH * k / 2)); cabin(g, cx, yf0, s.L, k, 0, s.a, mem.off); g.restore(); g.fillStyle = '#b9c4ce'; } else cabin(g, cx, yf0, s.L, k, 0, ground ? 0 : s.a, mem.off);
        const X = q => cx - s.L * k / 2 + q * k, yL = yf0 - HL * k, y0 = ui.flip ? yf0 - .6 * k : yL, Y = (q, S = s) => y0 + fl * M.lightDrop(CP * q, CP, S.a) * k;
        const path = (S, to, c, W, dash) => pen.line(g, Array.from({length: 31}, (_, j) => [X(CP * to * j / 30), Y(to * j / 30, S)]), c, W, dash);
        pen.line(g, [[X(0), y0], [X(s.L), y0]], 'rgba(60,75,90,.45)', 1.6, [5, 5]);
        if (!ui.flip) human(g, X(.72), yf0 - k * .05, k * .98); else if (!ui.wait) { g.save(); g.translate(X(.72), yf0 - (HH - .05) * k); g.rotate(PI); human(g, 0, 0, k * .98); g.restore(); }
        torch(g, X(0), y0, k);
        if (ui.ref && s.a !== b.a && s.L === b.L) path(b, T, 'rgba(80,96,112,.65)', small ? 2 : 3, [7, 6]);
        if (!ui.wait) { if (!ui.hit) path(s, T, 'rgba(216,65,44,.2)', small ? 3 : 5); path(s, t, RAY, small ? 3 : 5); }
        pen.dot(g, X(CP * t), Y(t), small ? 5 : 8, RAY);
        if (t >= T - .001 && dL(s) > .1 && !ui.wait) { const x = X(s.L) + k * (ui.hit ? .42 : .26); pen.span(g, x, y0, x, Y(T), RAY, small ? 2 : 3, small ? 4 : 6); if (!small || ui.one) pen.chip(g, `${num(dL(s), 2)} m`, x + 6, (y0 + Y(T)) / 2, fs - (small ? 0 : 1), {al: 'left', c: '#b9341f', W: x1}); }
        if (ui.hit) { const x = X(s.L), y = yf0 - (HL - s.hit) * k, r = small ? 11 : 20; for (const [q, c] of [[1, '#fff'], [.82, C.blue], [.52, '#fff'], [.26, C.blue]]) pen.dot(g, x, y, r * q, c); pen.chip(g, `${num(max(0, s.hit), 2)} m`, x - r - 6, y, fs, {al: 'right', c: C.blue}); }
      });
      if (n === 1) { inner(G.x[0], 0, w); if (!ui.hit) pen.chip(g, ui.flip ? '아래로 빨라지는 로켓 안' : '위로 빨라지는 로켓 안', G.x[0], small ? A.y0 + 10 : h - 22, small ? 13 : fs, {c: FEEL, W: w}); }
      else {
        if (ui.earth) { inner(G.x[0], 0, mid); inner(G.x[1], mid, w, 1); } else { outer(G.x[0], 0, mid); inner(G.x[1], mid, w); }
        g.fillStyle = '#fff';
        g.fillRect(mid - (small ? 1.5 : 2.5), small ? 0 : A.y0 - 8, small ? 3 : 5, h);
        const L = ui.earth ? ['빈 우주에서 가속하는 방', '지구 땅 위의 방'] : ['밖에서 본 모습', '안에서 본 모습'], K = ui.earth ? ['가속하는 방', '지구의 방'] : L;
        L.forEach((q, i) => pen.chip(g, small ? K[i] : q, G.x[i], A.y0 + (small ? 8 : 12), small ? 13 : fs, {c: ui.earth ? (i ? '#2f7048' : '#4b56a0') : i ? FEEL : C.blue, W: w}));
      }
      if (ui.hit) for (const q of beam.knobs(m)) pen.knob(g, q.x + (small ? 24 : 38), q.y, C.blue, 'y', m.hot === 'hit' || m.hold === 'hit', small ? 10 : 13);
    },
  };

  /* ══ 3. 은하가 만든 고리 ══ */
  const thE = s => M.einsteinR(s.M), RHO = .2, kind = s => M.lensKind(s.b, thE(s), RHO);
  const geo3 = m => {
    const {w, h, A, small} = m, W = w - A.x0, H = h - A.y0, Re = min(W * (small ? .195 : .185), H * .42), ex = w - Re - (small ? 8 : 30), cy = A.y0 + H * (small ? .5 : .5), x1 = ex - Re - (small ? 20 : 48), x0 = A.x0 + (small ? 24 : 46);
    return {W, H, Re, ex, cy, xs: x0, xl: x0 + (x1 - x0) * .53, xo: x1, py: min(H * .088, (x1 - x0) * .1), q: Re * .34};
  };
  /* 은하: 기울어진 타원 빛무리 */
  const galaxy = (g, x, y, r, c, tilt = -.5, sq = .42) => {
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    g.scale(1, sq);
    const s = g.createRadialGradient(0, 0, 0, 0, 0, r);
    s.addColorStop(0, '#fffdf2');
    s.addColorStop(.22, c[0]);
    s.addColorStop(.6, c[1]);
    s.addColorStop(1, c[2]);
    pen.dot(g, 0, 0, r, s);
    for (const a of [0, PI]) { g.beginPath(); for (let i = 0; i <= 20; i++) { const q = a + i * .17, z = r * (.18 + i * .036); const X = z * cos(q), Y = z * sin(q); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = r * .07; g.stroke(); }
    g.restore();
  };
  const HEAVY = ['#ffe9ac', 'rgba(240,176,80,.75)', 'rgba(240,176,80,0)'], FARG = ['#d5e8ff', 'rgba(90,150,235,.85)', 'rgba(90,150,235,0)'];
  /* 휘어 보이는 상: 광원의 테두리를 렌즈 식으로 옮겨 그린다. (x, y) 가운데, q 는 각 1 의 크기 */
  const images = (g, x, y, q, s, lo) => {
    const E = thE(s);
    for (const [r, c] of [[RHO, 'rgba(110,170,255,.45)'], [RHO * .72, 'rgba(150,200,255,.75)'], [RHO * .4, '#f2f8ff']]) {
      const out = [], inn = [], N = lo ? 40 : 90;
      for (let i = 0; i <= N; i++) {
        const a = i / N * 2 * PI, ux = s.b + r * cos(a), uy = r * sin(a), u = max(1e-4, hypot(ux, uy)), im = M.lensImages(u, E);
        out.push([x + uy / u * im.plus * q, y - ux / u * im.plus * q]);
        inn.push([x + uy / u * im.minus * q, y - ux / u * im.minus * q]);
      }
      g.fillStyle = c;
      g.beginPath();
      out.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
      g.closePath();
      if (abs(s.b) < r) { inn.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill('evenodd'); } else { g.fill(); g.beginPath(); inn.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill(); }
    }
  };
  const eye = (g, x, y, R, f, lo) => {
    pen.dot(g, x, y, R * 1.07, '#5d6b8a');
    pen.dot(g, x, y, R * 1.03, '#e9edf4');
    g.save();
    g.beginPath();
    g.arc(x, y, R, 0, 7);
    g.clip();
    pen.dot(g, x, y, R, '#141c38');
    for (let i = 0; i < (lo ? 10 : 34); i++) { const a = rnd(i + 7) * 2 * PI, r = sqrt(rnd(i + 90)) * R; pen.dot(g, x + r * cos(a), y + r * sin(a), i % 5 ? .9 : 1.6, 'rgba(255,255,255,.75)'); }
    f();
    g.restore();
  };
  const lens = {
    k: '별빛', nick: '은하가 만든 고리',
    s: {M: 1, b: 0}, b: {M: 1, b: 0}, act: 'b', cols: '1.1fr 1fr 1.25fr',
    n: {
      M: {i: 1, at: [0, 0], n: '가운데 은하의 질량', u: '배', d: 2, min: .25, max: 4, step: .25, c: MASS},
      b: {i: 1, at: [0, 1], n: '벗어난 정도', d: 1, min: -1.5, max: 1.5, step: .1, x0: -1.5, c: PUSH, tag: () => ''},
      R: {at: [1, 0], n: '고리의 크기', u: '배', d: 2, c: ACC, t: ACCT, f: thE, e: s => `√${num(s.M, 2)}`, tag: () => ''},
      K: {at: [2, .5], n: '뒤에 있는 은하의 모습', c: FEEL, f: s => (kind(s) === 'ring' ? 0 : 1), fmt: x => (x ? '둘로 갈라짐' : '고리'), e: s => { const q = M.lensImages(abs(s.b), thE(s)); return kind(s) === 'ring' ? `반지름 ${tint(ACCT, num(thE(s), 2))}` : `가운데에서 ${num(q.plus, 2)}와 ${num(-q.minus, 2)}인 곳`; }, tag: () => '', pic: (g, w, h, m) => { const R = min(w / 2, h / 2) - 5; if (R < 12) return; eye(g, w / 2, h / 2, R / 1.07, () => { galaxy(g, w / 2, h / 2, R * .22 * m.s.M ** .25, HEAVY); images(g, w / 2, h / 2, R * .32, m.s, 1); }, 1); }},
    },
    l: [['M', 'R', '무거울수록 많이 휘어요'], ['R', 'K'], ['b', 'K', '조금만 어긋나도 갈라져요']],
    claim(m) {
      const {s, b} = m;
      if (kind(s) !== 'ring') return '일직선에서 벗어나면<br>한 은하가 둘로 보여요';
      return one(s.M / b.M) ? '일직선이면 뒤의 은하가<br>고리로 보여요' : `질량이 ${times(s.M / b.M)}면<br>고리의 크기는 ${be(times(thE(s)))}`;
    },
    steps: [
      {
        k: '예상', h: '은하 바로 뒤에 숨은 은하는<br>망원경에 어떻게 보일까요?', p: '왼쪽의 푸른 은하에서 나온 빛이 무거운 은하 곁을 지나 망원경으로 와요. 셋은 일직선에 있어요. 먼저 골라 보세요.',
        s: {M: 1, b: 0}, show: [], fix: 1, ui: {blind: 1}, ask: ['가려서 안 보인다', '점으로 보인다', '고리로 보인다'],
        a: {
          h: '둥근 고리로 보여요.<br>빛이 사방에서 휘어 와요', p: ['곧게만 간다면 가려질 거예요. 그런데 옆으로 지나가던 빛이 휘어서 망원경에 들어와요.', '빛이 위, 아래, 옆 모든 쪽에서 똑같이 휘어 들어와요. 그래서 한 점이 아니라 둥글게 퍼져 보여요.', '맞아요. 이것을 <b>아인슈타인의 고리</b>라고 해요.'],
          show: ['K'], ui: {},
        },
        go: '왜 고리일까요?',
      },
      {
        k: '방향', h: '빛이 들어온 방향에<br>은하가 있는 것처럼 보여요', p: '무거운 은하는 볼록 렌즈처럼 빛을 안쪽으로 휘게 해요. 우리 눈은 빛이 곧게 왔다고 여겨서, 점선 끝의 바깥쪽에 은하가 있다고 봐요. 이렇게 빛이 휘어 생기는 일이 <b>중력 렌즈</b>예요.',
        s: {M: 1, b: 0}, show: ['K'], lit: ['K'], ui: {ext: 1},
      },
      {
        k: '어긋남', h: '조금 어긋나면 고리가 끊어져<br>둘로 보여요', p: '위로 돌아온 빛과 아래로 돌아온 빛이 휘는 정도가 달라져요. 가운데 은하가 찌그러져 있으면 네 개로도 보여요. 이것은 아인슈타인의 십자가라고 해요.',
        s: {M: 1, b: .6}, act: 'b', show: ['K'], lit: ['b', 'K'], ui: {ext: 1},
      },
      {
        k: '질량', h: '4배 무거우면<br>고리가 2배로 커져요', p: '무거울수록 빛을 많이 휘게 해요. 그래서 고리의 크기를 재면 보이지 않는 것까지 합친 질량을 알 수 있어요. 빛을 내지 않는 암흑 물질도 이렇게 찾아내요.',
        s: {M: 4, b: 0}, b: {M: 1, b: 0}, act: 'M', lit: ['M', 'R', 'K'], ui: {ref: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => lens.claim(m), p: '막대를 움직이거나 왼쪽의 푸른 은하를 위아래로 끌어 보세요. 실제로 휘는 각은 아주 작아서 크게 그렸어요.',
        s: {M: 1, b: .3}, act: 'b', ui: {ext: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '1919년 일식 때 태양 곁의 별은<br>어디에 보였을까요?', p: '에딩턴은 해가 가려진 순간에 별을 찍어 밤하늘 사진과 견주었어요. 회색 동그라미가 밤에 보이던 자리예요.',
            s: {M: 1, b: 0}, show: [], fix: 1, ui: {sun: 1}, after: {sun: 2}, keep: 1, ask: ['태양에 더 가까운 곳', '태양에서 조금 먼 곳', '원래 자리 그대로'], ok: 1, yes: '맞았어요. 약 1.75″ 먼 쪽이었어요',
            yp: '별빛이 태양 쪽으로 휘어 들어와요. 우리는 들어온 방향을 곧게 늘린 곳, 곧 태양에서 더 먼 곳에 별이 있다고 봐요. 일반 상대성 이론의 첫 증거가 됐어요.',
            why: ['빛은 태양 쪽으로 휘어요. 그런데 눈은 빛이 들어온 방향을 거꾸로 늘려서 봐요. 점선을 그어 보세요.', '', '태양이 아무 일도 하지 않으면 그래요. 무거운 태양 곁에서는 빛이 휘어요.'],
          },
          {
            h: '고리의 크기가 1.5배가 되게<br>질량을 맞춰 보세요', p: '점선이 1.5배 크기예요. 질량을 정하고 망원경으로 보세요.',
            s: {M: 1, b: 0}, b: {M: 1, b: 0}, act: 'M', show: [], fix: ['b'], ui: {goal: 1.5, blind: 1}, after: {blind: 0}, btn: '망원경으로 보기', ok: m => abs(m.s.M - 2.25) < .1, yes: '맞았어요. 2.25배예요', yp: '고리의 크기는 질량의 제곱근을 따라가요. 1.5 × 1.5 = 2.25배 무거우면 √2.25 = 1.5배가 돼요.',
            no: m => `고리가 ${num(thE(m.s), 2)}배예요. ${thE(m.s) < 1.5 ? '더 무거워야' : '더 가벼워야'} 해요. 질량이 4배일 때 고리가 2배였어요.`,
          },
        ],
      },
    ],
    enter(m) { m.mem = {t: 0}; },
    tick(m, e) { if (m.mem.t != null) m.mem.t = (m.mem.t + e) % 1000; },
    knobs(m) { if (!m.ui.k) return []; const G = geo3(m); return [{id: 'src', x: G.xs, y: G.cy - m.s.b * G.py * 2.13, r: m.small ? 36 : 50}]; },
    pull(m, id, x, y) { const G = geo3(m); m.set({b: clamp(round((G.cy - y) / G.py / 2.13 * 10) / 10, -1.5, 1.5)}, 'b'); },
    draw(g, w, h, m) {
      const {s, b, ui, small, A, mem} = m, fs = m.fs, G = geo3(m), {Re, ex, cy, xs, xl, xo, py, q} = G, D = (xo - xs) / (xo - xl), W = small ? 2 : 3.2;
      sky(g, 0, 0, w, h, 0, small ? 50 : 130, ['#bccbf0', '#fbe9e4']);
      const hr = G.W * 1.5;
      oval(g, xo + Re * .5, cy + Re * .4 + hr, hr, hr, '#cfdcae');
      oval(g, xo + Re * .9, cy + Re * .72 + hr * .8, hr, hr * .8, '#bfd096');
      /* 망원경 */
      const scope = () => { g.save(); g.translate(xo, cy); pen.area(g, [[-Re * .16, -Re * .16], [Re * .2, -Re * .1], [Re * .2, Re * .1], [-Re * .16, Re * .16]], '#5d6b8a'); pen.box(g, -Re * .19, -Re * .18, Re * .06, Re * .36, 2, '#3f4b68'); pen.line(g, [[Re * .03, Re * .1], [-Re * .1, Re * .46]], '#7b88a4', small ? 2 : 4); pen.line(g, [[Re * .03, Re * .1], [Re * .17, Re * .46]], '#7b88a4', small ? 2 : 4); g.restore(); };
      pen.area(g, [[xo + Re * .2, cy], [ex - Re * .5, cy - Re * .86], [ex - Re * .5, cy + Re * .86]], 'rgba(255,255,255,.4)');
      /* 렌즈 자리에서 부드럽게 꺾이는 빛 */
      const turn = (a, c, d) => { const e = .16, p = [c[0] + (a[0] - c[0]) * e, c[1] + (a[1] - c[1]) * e], r = [c[0] + (d[0] - c[0]) * e, c[1] + (d[1] - c[1]) * e], P = [a, p]; for (let i = 1; i < 10; i++) { const z = i / 10; P.push([(1 - z) ** 2 * p[0] + 2 * z * (1 - z) * c[0] + z * z * r[0], (1 - z) ** 2 * p[1] + 2 * z * (1 - z) * c[1] + z * z * r[1]]); } P.push(r, d); return P; };
      if (ui.sun) {
        /* 일식: 별빛이 태양 곁을 스친다 */
        const r = small ? 14 : 34, hs = r * 1.35, ys = cy - hs * 1.8, on = ui.sun === 2, star = (x, y, z, c) => { for (let i = 0; i < 4; i++) pen.line(g, [[x - z * cos(i * PI / 4), y - z * sin(i * PI / 4)], [x + z * cos(i * PI / 4), y + z * sin(i * PI / 4)]], c, i % 2 ? 1.2 : 2); pen.dot(g, x, y, z * .45, c); };
        const f = g.createRadialGradient(xl, cy, r * .5, xl, cy, r * 1.9);
        f.addColorStop(0, 'rgba(255,220,120,.95)');
        f.addColorStop(1, 'rgba(255,220,120,0)');
        pen.dot(g, xl, cy, r * 1.9, f);
        pen.dot(g, xl, cy, r, '#ffcf55');
        pen.text(g, '태양', xl, cy + r + (small ? 13 : 24), fs, {c: '#8a5c10', w: 600});
        pen.line(g, [[xs, ys], [xo - Re * .16, cy]], 'rgba(80,96,130,.5)', 1.8, [5, 5]);
        if (on) {
          const top = -hs * 1.28, n = top * (xo - Re * .16 - xs) / (xo - Re * .16 - xl);
          pen.line(g, turn([xs, ys], [xl, cy + top], [xo - Re * .16, cy]), '#e0951f', W);
          pen.line(g, [[xl, cy + top], [xs, cy + n]], RAY, W * .7, [6, 5]);
          star(xs, cy + n, small ? 6 : 10, RAY);
          pen.text(g, small ? '보이는 별' : '보이는 자리', xs + (small ? 10 : 18), cy + n - (small ? 2 : 4), small ? 13 : fs, {al: 'left', c: '#b9341f', w: 600});
        }
        star(xs, ys, small ? 6 : 10, '#5d6b8a');
        pen.text(g, small ? '진짜 별' : '진짜 별의 자리', xs - (small ? 14 : 24), ys + (small ? 15 : 24), small ? 13 : fs, {al: 'left', c: '#46536f', w: 600});
        scope();
        eye(g, ex, cy, Re, () => {
          const f2 = g.createRadialGradient(ex, cy + Re * .25, Re * .2, ex, cy + Re * .25, Re * .75);
          f2.addColorStop(0, 'rgba(255,244,214,.95)');
          f2.addColorStop(.4, 'rgba(255,240,205,.35)');
          f2.addColorStop(1, 'rgba(255,240,205,0)');
          pen.dot(g, ex, cy + Re * .25, Re * .75, f2);
          pen.dot(g, ex, cy + Re * .25, Re * .3, '#0c1228');
          const p1 = [ex + Re * .1, cy - Re * .3], p2 = [ex + Re * .16, cy - Re * .58];
          ring(g, ...p1, Re * .07, '#a9b6cf', 1.8, [3, 3]);
          if (on) { pen.arrow(g, p1[0] + Re * .012, p1[1] - Re * .05, p2[0] - Re * .012, p2[1] + Re * .09, RAY, small ? 2 : 3); star(...p2, small ? 6 : 10, '#fff'); } else pen.text(g, '?', p1[0] + Re * .18, p1[1], fs + 2, {c: '#fff', halo: 0, w: 600});
        });
        pen.chip(g, '일식 사진', ex, cy + Re * 1.07 + (small ? 14 : 24), small ? 13 : fs, {c: INKN, W: w});
        if (!small) pen.text(g, '휘는 각은 아주 크게 그렸어요', A.x0 + 20, h - 22, 14, {al: 'left', c: C.soft});
        return;
      }
      const E = thE(s), im = M.lensImages(s.b, E), ysrc = cy - s.b * py * D, L = [im.plus, im.minus], eyeX = xo - Re * .18;
      const curve = th => turn([xs, ysrc], [xl, cy - th * py], [eyeX, cy]);
      if (!ui.blind || !ui.goal) {
        if (ui.blind) pen.line(g, [[xs, ysrc], [xl - (small ? 14 : 30), cy]], 'rgba(224,149,31,.8)', W, [7, 6]);
        else L.forEach(th => {
          const P = curve(th), S = []; let sum = 0;
          pen.line(g, P, 'rgba(224,149,31,.9)', W);
          P.forEach((p, i) => { if (i) sum += hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); S.push(sum); });
          if (!still) for (let j = 0; j < 4; j++) { const z = ((mem.t * .22 + j / 4) % 1) * sum; let i = 1; while (i < S.length - 1 && S[i] < z) i++; const f = (z - S[i - 1]) / max(1e-6, S[i] - S[i - 1]); pen.dot(g, P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f, small ? 2.6 : 4.4, '#fff3cf'); }
          if (ui.ext) { const y2 = cy - th * py * D * .98; pen.line(g, [[xl, cy - th * py], [xs, y2]], 'rgba(160,58,148,.8)', W * .6, [6, 5]); galaxy(g, xs, y2, small ? 9 : 17, ['#f3d9f0', 'rgba(170,90,170,.6)', 'rgba(170,90,170,0)']); }
        });
      }
      galaxy(g, xl, cy, (small ? 17 : 36) * s.M ** .28, HEAVY);
      galaxy(g, xs, ysrc, small ? 13 : 25, FARG, .4, .5);
      scope();
      if (!small) {
        pen.text(g, '무거운 은하', xl, cy + max(36 * s.M ** .28 * .6, ui.blind ? 0 : -im.minus * py) + 20, fs, {c: '#8a5c10', w: 600});
        pen.text(g, '뒤의 은하', xs, ysrc + 30, fs, {c: PUSH, w: 600});
        if (ui.ext) pen.text(g, '보이는 곳', xs + 24, cy - im.plus * py * D * .98 - 4, fs - 1, {al: 'left', c: FEEL, w: 600});
        if (!ui.blind) pen.text(g, '휘는 각은 아주 크게 그렸어요', A.x0 + 20, h - 22, 14, {al: 'left', c: C.soft});
      } else pen.text(g, '무거운 은하', xl, cy + max(17 * s.M ** .28 * .6, ui.blind ? 0 : -im.minus * py) + 12, 13, {c: '#8a5c10', w: 600});
      eye(g, ex, cy, Re, () => {
        if (!(ui.blind && ui.goal)) galaxy(g, ex, cy, Re * .2 * s.M ** .25, HEAVY);
        if (!ui.blind) images(g, ex, cy, q, s);
        if (ui.ref) ring(g, ex, cy, q * thE(b), 'rgba(200,212,230,.8)', 2, [5, 5]);
        if (ui.goal) ring(g, ex, cy, q * ui.goal, '#8fe0a8', 2.4, [6, 5]);
        if (ui.blind) pen.text(g, '?', ex + (ui.goal ? 0 : Re * .45), cy - (ui.goal ? 0 : Re * .35), small ? 22 : 40, {c: '#fff', halo: 0, w: 600});
      });
      pen.chip(g, small ? '망원경' : '망원경으로 본 모습', ex, cy + Re * 1.07 + (small ? 14 : 24), small ? 13 : fs, {c: INKN, W: w});
      if (ui.k) for (const z of lens.knobs(m)) pen.knob(g, z.x, z.y, PUSH, 'y', m.hot === 'src' || m.hold === 'src', small ? 10 : 13);
    },
  };
  const INKN = '#2f3b5c';

  /* ══ 4. 블랙홀 곁의 시계 ══ */
  const KM = s => M.remnantRadius(s.m) / 1000, RS = s => M.horizonR(s.m * M.MSUN) / 1000, far = s => max(RS(s), KM(s)) + s.H;
  const VE = s => min(1, sqrt(RS(s) / far(s))), RATE = s => M.clockRate(far(s) + 1e-9, RS(s)), WHAT = s => M.remnant(s.m);
  const geo4 = m => {
    const {w, h, A, small} = m, W = w - A.x0, H = h - A.y0;
    return {W, H, cx: A.x0 + W * (small ? .2 : .235), cy: A.y0 + H * (small ? .5 : .52), px: H * (small ? .2 : .2), span: W * (small ? .27 : .3), dx: A.x0 + W * (small ? .85 : .85), r: min(H * .17, W * .12)};
  };
  const dial = (g, x, y, r, sec, name, c, fs, small, below) => {
    pen.dot(g, x + r * .05, y + r * .09, r * 1.1, 'rgba(40,40,80,.16)');
    pen.dot(g, x, y, r * 1.1, c);
    pen.dot(g, x, y, r * .97, '#fffef9');
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; pen.line(g, [[x + r * .78 * sin(a), y - r * .78 * cos(a)], [x + r * .9 * sin(a), y - r * .9 * cos(a)]], '#6b7683', i % 3 ? 1.2 : 2.4); }
    const a = sec * PI / 6;
    pen.line(g, [[x, y], [x + r * .7 * sin(a), y - r * .7 * cos(a)]], c, small ? 2.4 : 4);
    pen.dot(g, x, y, small ? 2.6 : 5, c);
    if (name) pen.text(g, name, x, y + (below || r * 1.1 + (small ? 11 : 18)), small ? 13 : fs, {c, w: 600});
  };
  const probe = (g, x, y, k) => {
    for (const s of [-1, 1]) { pen.box(g, x - k * .28, y + (s > 0 ? k * .34 : -k * 1.14), k * .56, k * .8, 2, '#4f7fc4'); pen.line(g, [[x - k * .28, y + s * k * .74], [x + k * .28, y + s * k * .74]], 'rgba(255,255,255,.6)', 1); }
    pen.box(g, x - k * .36, y - k * .34, k * .72, k * .68, k * .12, '#f3f5f8');
    pen.box(g, x - k * .36, y + k * .12, k * .72, k * .22, k * .08, '#d9b96b');
    pen.dot(g, x + k * .02, y - k * .1, k * .13, '#5d6b8a');
  };
  /* 남은 천체. 크기는 실제 비율이 아니다 */
  const relic = (g, x, y, R, what, t, small, bare) => {
    if (what === 'wd') {
      const f = g.createRadialGradient(x, y, R * .8, x, y, R * 1.5);
      f.addColorStop(0, 'rgba(200,225,255,.9)');
      f.addColorStop(1, 'rgba(200,225,255,0)');
      pen.dot(g, x, y, R * 1.5, f);
      pen.ball(g, x, y, R, '#a9cdf5');
      for (const [a, b, r] of [[-.4, .3, .16], [.3, .45, .11], [.42, -.28, .13]]) pen.dot(g, x + a * R, y + b * R, r * R, 'rgba(255,255,255,.4)');
    } else if (what === 'ns') {
      const a = -.5 + .06 * sin(t * 6);
      for (const s of [0, PI]) { g.save(); g.translate(x, y); g.rotate(a + s - PI / 2); const f = g.createLinearGradient(0, 0, R * 2.6, 0); f.addColorStop(0, 'rgba(120,150,255,.65)'); f.addColorStop(1, 'rgba(120,150,255,0)'); pen.area(g, [[0, -R * .1], [R * 2.6, -R * .5], [R * 2.6, R * .5], [0, R * .1]], f); g.restore(); }
      pen.ball(g, x, y, R * .62, '#7d8df0');
      ring(g, x, y, R * .62, '#fff', small ? 1.4 : 2.4);
    } else {
      const f = g.createRadialGradient(x, y, R * .9, x, y, R * 1.9);
      f.addColorStop(0, 'rgba(255,176,84,.95)');
      f.addColorStop(.28, 'rgba(255,190,110,.55)');
      f.addColorStop(1, 'rgba(255,200,140,0)');
      pen.dot(g, x, y, R * 1.9, f);
      const band = (sq, a, b, w) => { g.save(); g.translate(x, y); g.rotate(-.13); g.scale(1, sq); const q = g.createLinearGradient(-R * 2.3, 0, R * 2.3, 0); q.addColorStop(0, 'rgba(240,120,50,0)'); q.addColorStop(.2, 'rgba(244,140,60,.95)'); q.addColorStop(.5, '#fff0c4'); q.addColorStop(.8, 'rgba(244,140,60,.95)'); q.addColorStop(1, 'rgba(240,120,50,0)'); g.beginPath(); g.arc(0, 0, R * 1.75, a, b); g.strokeStyle = q; g.lineWidth = w; g.lineCap = 'butt'; g.stroke(); g.restore(); };
      band(.13, PI, 2 * PI, R * .95);
      pen.dot(g, x, y, R * 1.09, '#ffe6b0');
      pen.dot(g, x, y, R, '#0d1020');
      if (!bare) band(.13, 0, PI, R * .95);
    }
  };
  const hole = {
    k: '블랙홀', nick: '블랙홀 곁의 시계',
    s: {m: 10, H: 60}, b: {m: 10, H: 60}, act: 'H', cols: '1.05fr 1fr 1fr 1.1fr',
    n: {
      m: {i: 1, at: [0, 0], n: '남은 별의 질량', u: '× 태양', d: 1, min: .6, max: 10, step: .2, c: MASS, tag: () => ''},
      H: {i: 1, at: [0, 1], n: '탐사선의 높이', u: 'km', min: 0, max: 100, step: 5, c: PUSH, tag: () => ''},
      K: {at: [1, 0], n: '남은 천체의 반지름', u: 'km', c: '#8a6100', f: KM, e: s => ({wd: '백색 왜성 (1.4배까지)', ns: '중성자별 (3배까지)', bh: '블랙홀의 지평선 (3배 초과)'}[WHAT(s)]), tag: () => '', plain: 1},
      V: {at: [2, .5], n: '벗어날 때 필요한 속력', u: '% (빛 = 100)', c: ACC, t: ACCT, f: s => VE(s) * 100, e: () => '√(2GM/r) ÷ 빛의 속력', tag: () => '', lo: () => 0, hi: () => 110},
      T: {at: [3, .5], n: '탐사선 시계의 빠르기', u: '배', d: 2, c: FEEL, f: RATE, e: s => `√(1 − ${tint(ACCT, num(VE(s), 2))}²)`, tag: s => (RATE(s) < .02 ? '멈춘 듯' : ''), lo: () => 0, hi: () => 1.1},
    },
    l: [['m', 'K', '무거울수록 뭉쳐요'], ['K', 'V', '작게 뭉칠수록'], ['H', 'V', '가까울수록'], ['V', 'T']],
    claim(m) {
      const {s} = m, q = RATE(s);
      return WHAT(s) === 'wd' ? '백색 왜성 곁에서는<br>시계가 거의 느려지지 않아요' : q < .02 ? '지평선에서는 시계가<br>멈춘 것처럼 보여요' : `${WHAT(s) === 'ns' ? '중성자별' : '블랙홀'} 곁의 시계는<br>${num(q, 2)}배로 느리게 가요`;
    },
    steps: [
      {
        k: '예상', h: '탑 위와 땅 위의 시계 중<br>어느 쪽이 더 빨리 갈까요?', p: '똑같이 만든 정확한 시계예요. 중력의 효과만 생각해서 골라 보세요.',
        s: {m: 10, H: 60}, show: [], fix: 1, ui: {earth: 1}, ask: ['탑 위의 시계', '땅 위의 시계', '똑같다'],
        a: {
          h: '탑 위의 시계가<br>아주 조금 더 빨리 가요', p: ['맞아요. 중력이 강한 곳일수록 시간이 느리게 가요. 더 높은 GPS 위성의 시계는 더 빨리 가서 늘 고쳐 줘야 해요.', '반대예요. 중력이 강한 땅 가까이일수록 시간이 느리게 가요. GPS 위성의 시계는 더 빨리 가서 늘 고쳐 줘야 해요.', '너무 작은 차이라 느끼지 못할 뿐이에요. 중력이 강한 땅 가까이일수록 느리게 가요. GPS 위성의 시계는 늘 고쳐 줘야 해요.'],
          show: [], ui: {earth: 2},
        },
        go: '더 강한 중력으로',
      },
      {
        k: '뭉친 별', h: '작게 뭉친 별일수록<br>벗어나기가 어려워요', p: '빛나기를 마친 별은 제 무게로 쪼그라들어요. 태양의 1.4배까지는 지구만 한 백색 왜성, 3배쯤까지는 반지름 12 km의 중성자별이 돼요. 그 곁을 벗어나려면 빛의 70% 속력이 필요해요.',
        s: {m: 2, H: 0}, b: {m: 2, H: 0}, act: 'm', show: ['K', 'V'], lit: ['m', 'K', 'V'], ui: {rays: 1},
      },
      {
        k: '지평선', h: '더 무거우면 끝없이 무너져서<br>빛도 나오지 못해요', p: '태양의 3배가 넘으면 <b>블랙홀</b>이 돼요. 벗어날 때 필요한 속력이 꼭 빛의 속력이 되는 경계를 <b>사건의 지평선</b>이라고 해요. 빨려 드는 물질이 뜨거워지며 내는 X선으로 블랙홀을 찾아요.',
        s: {m: 10, H: 0}, b: {m: 10, H: 0}, act: 'm', show: ['K', 'V'], lit: ['m', 'K', 'V'], ui: {rays: 1},
      },
      {
        k: '시계', h: '블랙홀에 다가갈수록<br>탐사선의 시계가 느려져요', p: '오른쪽은 멀리 있는 우리의 시계예요. 탐사선이 지평선에 가까워질수록 시계가 느려지고, 지평선에서는 멈춘 것처럼 보여요. 탐사선을 끌어 보세요.',
        s: {m: 10, H: 10}, b: {m: 10, H: 60}, act: 'H', lit: ['H', 'V', 'T'], ui: {clock: 1, k: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => hole.claim(m), p: '질량을 바꾸면 남는 천체가 달라져요. 탐사선은 끌어서 옮길 수도 있어요. 천체의 크기는 실제 비율이 아니에요.',
        s: {m: 5, H: 20}, ui: {clock: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '남은 별의 질량이 태양의 2배면<br>무엇이 될까요?', p: '핵융합을 마친 별의 중심부가 쪼그라들고 있어요.',
            s: {m: 2, H: 100}, show: [], fix: 1, ui: {core: 1}, after: {core: 2}, ask: ['백색 왜성', '중성자별', '블랙홀'], ok: 1, yes: '맞았어요. 중성자별이 돼요', yp: '1.4배보다 무겁고 3배보다 가벼우니까요. 약 3배를 넘어야 빛도 못 나오는 블랙홀이 돼요. 기준은 책에 따라 3~4배로 조금 달라요.',
            why: ['백색 왜성으로 버틸 수 있는 것은 태양의 1.4배까지예요.', '', '블랙홀이 되려면 태양의 3배쯤을 넘어야 해요.'],
          },
          {
            h: '일반 상대성 이론의 증거가<br>아닌 것은 어느 것일까요?', p: '중력을 질량이 휘게 한 시공간으로 설명하는 이론이에요.',
            s: {m: 10, H: 60}, show: [], fix: 1, ui: {clock: 1}, ask: ['수성의 궤도가 조금씩 더 돌아간다', '블랙홀이 합쳐질 때 시공간이 출렁인다', '떨어뜨린 공이 점점 빨라진다'], ok: 2, yes: '맞았어요. 뉴턴의 법칙으로도 설명돼요', yp: '수성의 궤도는 100년에 574″ 돌아가는데 뉴턴의 계산은 531″라서 43″가 남았어요. 시공간의 출렁임인 중력파는 LIGO가 4 km 길이의 레이저 장치로 찾아냈어요.',
            why: ['뉴턴의 계산으로는 100년에 43″가 모자랐어요. 일반 상대성 이론이 그 차이를 맞혔어요.', '중력파예요. 일반 상대성 이론이 예측했고 LIGO가 찾아냈어요.', ''],
          },
          {
            h: '옳은 것만을 모두<br>고른 것은 어느 것일까요?', p: 'ㄱ. 위로 빨라지는 로켓 안에서 옆으로 쏜 빛은 위로 휘어 보인다.<br>ㄴ. 은하단 뒤의 은하가 고리로 보이는 것은 중력 렌즈다.<br>ㄷ. 땅 위의 시계는 탑 위의 시계보다 느리다.',
            s: {m: 10, H: 60}, show: [], fix: 1, ui: {earth: 1}, after: {earth: 2}, ask: ['ㄱ, ㄴ', 'ㄴ, ㄷ', 'ㄱ, ㄷ'], ok: 1, yes: '맞았어요. ㄴ과 ㄷ이에요', yp: 'ㄱ은 반대예요. 빛은 가속도의 반대쪽, 곧 아래로 휘어 보여요. ㄷ은 중력이 강한 땅 가까이일수록 시간이 느리게 가기 때문이에요.',
            why: ['로켓 안에서 빛이 어느 쪽 벽에 닿았는지 떠올려 보세요. 탑 위의 시계도 다시 생각해 보세요.', '', '로켓 안에서 빛이 어느 쪽 벽에 닿았는지, 뒤에 숨은 은하가 어떻게 보였는지 떠올려 보세요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {t: 0, a: 0, b: 0, H: m.s.H, c: m.ui.core ? 0 : 1}; },
    tick(m, e) {
      const {mem, s, ui} = m;
      if (mem.t == null) return;
      mem.t += e;
      mem.a += e;
      mem.b += e * RATE(s);
      if (ui.core === 2) mem.c = min(1, mem.c + e * (still ? 9 : .9));
    },
    knobs(m) { if (!m.ui.k) return []; const G = geo4(m); return [{id: 'H', x: hole.pos(m, G), y: G.cy, r: 44}]; },
    pos: (m, G) => G.cx + G.px * (WHAT(m.s) === 'ns' ? .72 : 1.06) + (m.small ? 12 : 24) + m.s.H / 100 * (G.span - (WHAT(m.s) === 'ns' ? 0 : G.px * .3)),
    pull(m, id, x) { const G = geo4(m), x0 = hole.pos({...m, s: {...m.s, H: 0}}, G), x1 = hole.pos({...m, s: {...m.s, H: 100}}, G); m.set({H: clamp(round((x - x0) / (x1 - x0) * 20) * 5, 0, 100)}, 'H'); },
    draw(g, w, h, m) {
      const {s, ui, small, A, mem} = m, fs = m.fs, G = geo4(m), {cx, cy, px, r} = G, X = q => A.x0 + G.W * q, Y = q => A.y0 + G.H * q;
      if (ui.earth) {
        /* 땅, 탑, 위성. 시계의 차이는 아주 크게 그렸다 */
        const on = ui.earth === 2, gy = Y(.86), R = small ? 17 : 34, tx = X(small ? .45 : .43), ty = Y(small ? .3 : .3);
        pen.fade(g, 0, 0, w, h, '#a9b9e6', '#eef4fb');
        for (let i = 0; i < 50; i++) pen.dot(g, rnd(i) * w, rnd(i + 300) * h * .4, i % 6 ? 1 : 1.7, '#fff');
        oval(g, X(.45), gy + G.W * 1.4, G.W * 1.9, G.W * 1.4, '#cfe4a6');
        g.save(); g.beginPath(); g.ellipse(X(.45), gy + G.W * 1.4, G.W * 1.9, G.W * 1.4, 0, 0, 7); g.strokeStyle = '#a9cb78'; g.lineWidth = 4; g.stroke(); g.restore();
        const tw = small ? 13 : 28;
        pen.line(g, [[tx - tw, gy + 3], [tx - tw * .3, ty + R]], '#7f8ea3', small ? 3 : 5);
        pen.line(g, [[tx + tw, gy + 3], [tx + tw * .3, ty + R]], '#7f8ea3', small ? 3 : 5);
        for (let i = 0; i < 5; i++) { const q = i / 5, z = (i + 1) / 5, a = tw * (1 - q * .7), b = tw * (1 - z * .7), y1 = gy + (ty + R - gy) * q, y2 = gy + (ty + R - gy) * z; pen.line(g, [[tx - a, y1], [tx + b, y2]], '#9aa8ba', small ? 1.4 : 2.4); pen.line(g, [[tx + a, y1], [tx - b, y2]], '#9aa8ba', small ? 1.4 : 2.4); }
        pen.box(g, tx - tw * .9, ty + R * .95, tw * 1.8, small ? 4 : 8, 2, '#6d7c92');
        const v = on ? [1, 1.22, 1.55] : [1, 1, 1], x1 = X(small ? .17 : .17), sx = X(small ? .8 : .78), sy = Y(small ? .25 : .25);
        human(g, x1 + R * 1.75, gy + (small ? 4 : 8), small ? 26 : 56);
        pen.line(g, [[x1, gy + 4], [x1, gy - R * .8]], '#7f8ea3', small ? 3 : 6);
        dial(g, x1, gy - R * 1.9, R, on ? mem.t * v[0] : 0, '', '#2f7048', fs, small);
        dial(g, tx, ty, R, on ? mem.t * v[1] : 0, '', PUSH, fs, small);
        pen.text(g, '땅 위', x1, gy - R * 3.35, small ? 13 : fs, {c: '#2f7048', w: 600});
        pen.text(g, '탑 위', tx, ty - R * 1.45, small ? 13 : fs, {c: PUSH, w: 600});
        if (on) {
          const k = small ? 16 : 30;
          for (const q of [-1, 1]) { pen.box(g, sx + (q > 0 ? R * 1.25 : -R * 1.25 - k * 1.5), sy - k * .4, k * 1.5, k * .8, 2, '#4f7fc4'); pen.line(g, [[sx + q * R * 1.05, sy], [sx + q * R * 1.3, sy]], '#7f8ea3', 3); }
          dial(g, sx, sy, R, mem.t * v[2], '', FEEL, fs, small);
          pen.text(g, 'GPS 위성', sx, sy - R * 1.45, small ? 13 : fs, {c: FEEL, w: 600});
          pen.text(g, small ? '차이는 크게 그렸어요' : '시계의 차이는 아주 크게 그렸어요', small ? X(.97) : X(.62), small ? h - 11 : h - 20, small ? 13 : 14, {al: small ? 'right' : 'left', c: C.soft});
        }
        return;
      }
      sky(g, 0, 0, w, h, 0, small ? 50 : 130);
      const what = ui.core === 1 ? 'core' : WHAT(s), R = px;
      if (ui.core) {
        /* 쪼그라드는 별의 중심부 */
        const c = X(.45), z = 1 - mem.c, q = R * (1.35 + .03 * sin(mem.t * 5));
        if (z > .02) {
          g.save();
          g.globalAlpha = z;
          const f = g.createRadialGradient(c, cy, q * .5, c, cy, q * 1.7);
          f.addColorStop(0, 'rgba(250,150,70,.9)');
          f.addColorStop(1, 'rgba(250,150,70,0)');
          pen.dot(g, c, cy, q * 1.7, f);
          pen.ball(g, c, cy, max(1, q * (.35 + .65 * z)), '#f29a4a');
          for (let i = 0; i < 6; i++) { const a = i * PI / 3, u = q * 1.72, v2 = q * 1.25; pen.arrow(g, c + u * cos(a), cy + u * sin(a), c + v2 * cos(a), cy + v2 * sin(a), '#b3522a', small ? 4 : 7); }
          g.restore();
        }
        if (z < .98) { g.save(); g.globalAlpha = 1 - z; relic(g, c, cy, R * 1.25, 'ns', mem.t, small); g.restore(); pen.chip(g, '중성자별, 반지름 약 12 km', c, cy + R * 1.35 + (small ? 14 : 26), small ? 13 : fs, {c: '#8a6100', W: w}); }
        else pen.chip(g, '태양의 2배', c, cy + q * 1.05 + (small ? 14 : 34), small ? 13 : fs, {c: MASS, W: w});
        return;
      }
      const bx = ui.rays ? X(small ? .38 : .4) : cx, RR = ui.rays ? R * 1.2 : R, R1 = what === 'ns' ? RR * .62 : RR;
      relic(g, bx, cy, RR, what, mem.t, small, ui.rays);
      const name = {wd: '백색 왜성', ns: '중성자별', bh: '블랙홀'}[what];
      pen.chip(g, name, bx, cy + RR * (what === 'ns' ? 1.15 : 1.25) + (small ? 12 : 24), small ? 13 : fs, {c: '#8a6100', W: w});
      if (ui.rays) {
        /* 겉에서 쏜 빛: 블랙홀에서는 다시 돌아온다 */
        const bend = what === 'bh' ? 1 : what === 'ns' ? .45 : .04;
        [-.62, -.2, .24, .62].forEach((a, i) => {
          const u = (mem.t * .45 + i * .23) % 1, L = G.W * (small ? .36 : .34), P = [];
          for (let j = 0; j <= 30; j++) {
            const z = j / 30;
            if (bend === 1) { const q = i * PI / 2 + .5 + z * 1.5, rr = R1 * (.16 + .74 * sin(PI * (.06 + z * .88))); P.push([bx + rr * cos(q), cy + rr * sin(q)]); }
            else { const q = a + bend * z * a * .9, rr = R1 + L * z; P.push([bx + rr * cos(q), cy + rr * sin(q)]); }
          }
          pen.line(g, P.slice(0, max(2, round(u * 30) + 1)), 'rgba(224,149,31,.95)', small ? 2.4 : 4);
          const e = P[min(30, round(u * 30))];
          pen.dot(g, ...e, small ? 3.6 : 6, '#ffb938');
        });
        if (bend === 1) { ring(g, bx, cy, R1 * 1.2, '#7a4a10', small ? 1.6 : 2.4, [6, 5]); pen.text(g, '사건의 지평선', bx, cy - R1 * 1.2 - (small ? 9 : 16), small ? 13 : fs, {c: '#7a4a10', w: 600}); }
        if (!small) pen.text(g, '천체의 크기는 실제 비율이 아니에요', A.x0 + 20, h - 20, 14, {al: 'left', c: C.soft});
        /* 필요한 속력을 빛의 속력과 견준다 */
        const gx = X(small ? .8 : .82), y0 = Y(small ? .84 : .82), H = G.H * (small ? .6 : .58), v = VE(s), bw = small ? 22 : 40;
        pen.box(g, gx - bw / 2, y0 - H, bw, H, 6, 'rgba(255,255,255,.75)');
        pen.box(g, gx - bw / 2, y0 - H * v, bw, H * v, min(6, H * v / 2), ACC);
        pen.line(g, [[gx - bw * .95, y0 - H], [gx + bw * .95, y0 - H]], '#8a5c10', small ? 2 : 3);
        pen.text(g, small ? '빛' : '빛의 속력', gx, y0 - H - (small ? 10 : 16), small ? 13 : fs, {c: '#8a5c10', w: 600});
        pen.text(g, small ? '필요 속력' : '벗어날 때 필요한 속력', gx, y0 + (small ? 12 : 20), small ? 13 : fs, {c: ACCT, w: 600});
        pen.text(g, `${num(v * 100)}%`, gx + bw * .75, y0 - H * v + (v > .9 ? (small ? 14 : 22) : 0), fs, {al: 'left', c: ACCT, w: 600});
        return;
      }
      if (what === 'bh') ring(g, cx, cy, R * 1.16, 'rgba(255,255,255,.9)', small ? 1.4 : 2.2, [5, 5]);
      /* 탐사선과 시계 */
      const qx = hole.pos(m, G), k = small ? 13 : 30, dy = G.H * (small ? .27 : .25);
      pen.line(g, [[cx + R1, cy], [qx, cy]], 'rgba(90,100,140,.6)', 1.8, [5, 5]);
      if (ui.k || ui.clock) pen.line(g, [[qx, cy - k * .4], [G.dx - r * 1.2, Y(.26)]], 'rgba(160,58,148,.5)', 2, [3, 5]);
      probe(g, qx, cy, k);
      pen.chip(g, `${num(s.H)} km`, qx, cy + k * 1.3 + (small ? 12 : 18), small ? 13 : fs, {c: PUSH, W: w});
      dial(g, G.dx, Y(.26), r, mem.b, small ? '탐사선' : '탐사선의 시계', FEEL, fs, small);
      dial(g, G.dx, Y(.72), r, mem.a, small ? '멀리' : '멀리 있는 시계', WT, fs, small);
      if (ui.k) for (const q of hole.knobs(m)) pen.knob(g, q.x, q.y, PUSH, 'x', m.hot === 'H' || m.hold === 'H', small ? 9 : 12);
    },
  };

  Flow.add('A1-16', {parts: [same, beam, lens, hole]});
})();
