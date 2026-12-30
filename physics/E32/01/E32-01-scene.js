/* E32-01 중첩과 측정: 광자 하나의 편광을 재 보고, 그 성질로 엿듣는 사람을 찾아낸다.
   방향은 세로(↕)가 0°이고 오른쪽으로 기울수록 커진다. 재는 방향과 나란하면 0, 수직이면 1. 계산은 E32-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.E32_01;
  const {min, max, abs, round, floor, PI, sin, cos, atan2} = Math, RAD = PI / 180;
  const PH = C.orange, PHT = C.orangeT, DEV = C.blue, GAP = '#46596a', ZERO = C.green, ONE = C.plum, SPY = '#5b4a78', BAD = C.red;
  const ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
  const bitc = b => (b ? ONE : ZERO);
  const room = (g, w, h, m) => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, '#f1f0fb', '#fcfcff');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(253,252,255,1)'); s.addColorStop(1, 'rgba(253,252,255,0)'); g.fillStyle = '#fdfcff'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.96)') => { g.save(); g.shadowColor = 'rgba(50,45,100,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  /* 양쪽 화살표: 방향 a° */
  const both = (g, x, y, a, r, c, wd) => { const u = sin(a * RAD) * r, v = -cos(a * RAD) * r; pen.arrow(g, x, y, x + u, y + v, c, wd); pen.arrow(g, x, y, x - u, y - v, c, wd); };
  /* 광자 하나: 빛나는 동그라미에 편광 방향 */
  const photon = (g, x, y, a, r, al = 1, c = PHT) => {
    g.save(); g.globalAlpha *= al;
    const s = g.createRadialGradient(x, y, r * .3, x, y, r * 1.8); s.addColorStop(0, 'rgba(255,205,90,.75)'); s.addColorStop(1, 'rgba(255,205,90,0)'); g.fillStyle = s; g.fillRect(x - r * 1.8, y - r * 1.8, r * 3.6, r * 3.6);
    pen.dot(g, x, y, r, '#fff8df'); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = '#efb53c'; g.lineWidth = max(1.4, r * .1); g.setLineDash([]); g.stroke();
    both(g, x, y, a, r * .82, c, max(2, r * .15));
    g.restore();
  };
  /* 광자를 하나씩 내보내는 등. 앞 끝이 (x, y) */
  const source = (g, x, y, z) => {
    const s = g.createLinearGradient(0, y - 20 * z, 0, y + 20 * z); s.addColorStop(0, '#6f7f8d'); s.addColorStop(.4, '#dfe6ec'); s.addColorStop(1, '#6a7a88');
    pen.box(g, x - 74 * z, y - 19 * z, 62 * z, 38 * z, 7 * z, s); pen.box(g, x - 14 * z, y - 12 * z, 14 * z, 24 * z, 3 * z, '#4d5b67'); pen.box(g, x - 62 * z, y - 19 * z, 8 * z, 38 * z, 1, '#efb53c');
    pen.box(g, x - 58 * z, y + 19 * z, 8 * z, 16 * z, 1, '#8a97a3'); pen.box(g, x - 34 * z, y + 19 * z, 8 * z, 16 * z, 1, '#8a97a3');
  };
  /* 측정기: 재는 방향으로 홈이 난 둥근 판 */
  const meter = (g, x, y, r, a, o = {}) => {
    g.save(); g.shadowColor = 'rgba(40,40,90,.28)'; g.shadowBlur = r * .22; g.shadowOffsetY = r * .06; pen.dot(g, x, y, r * 1.16, '#5a6977'); g.restore();
    pen.dot(g, x, y, r * 1.02, '#e8f0fb');
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.translate(x, y); g.rotate(a * RAD);
    for (let i = -3; i <= 3; i++) pen.box(g, i * r * .27 - r * .035, -r, r * .07, r * 2, 0, i ? 'rgba(35,96,196,.28)' : 'rgba(35,96,196,0)');
    g.restore();
    both(g, x, y, a, r * .95, o.c || DEV, max(2.4, r * .09));
    if (o.flash) { g.beginPath(); g.arc(x, y, r * 1.16, 0, 7); g.strokeStyle = `rgba(255,196,60,${o.flash})`; g.lineWidth = r * .16; g.setLineDash([]); g.stroke(); }
  };
  const lamp = (g, x, y, r, b, on) => {
    if (on) { const s = g.createRadialGradient(x, y, r * .4, x, y, r * 2.2), c = b ? '160,58,148' : '31,127,76'; s.addColorStop(0, `rgba(${c},${.5 * on})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4); }
    pen.dot(g, x, y, r, '#5a6977'); pen.dot(g, x, y, r * .84, on ? bitc(b) : '#eef2f6'); pen.text(g, `${b}`, x, y + 1, r * 1.15, {halo: 0, w: 700, c: on ? '#fff' : bitc(b)});
  };
  const strip = (g, x, y, list, z, gap, o = {}) => list.forEach((b, i) => { pen.box(g, x + i * (z + gap), y, z, z, z * .22, b == null ? '#e6eaf0' : bitc(b)); if (b != null) pen.text(g, `${b}`, x + i * (z + gap) + z / 2, y + z / 2 + .5, max(13, z * .62), {halo: 0, w: 600, c: '#fff'}); else if (o.q && i === o.q - 1) pen.text(g, '?', x + i * (z + gap) + z / 2, y + z / 2 + .5, max(13, z * .62), {halo: 0, c: C.soft}); });

  /* 미리 뽑은 난수 */
  let luck = null;
  const roll = i => { if (!luck) { const d = M.dice(857); luck = Array.from({length: 2000}, d); } return luck[((i % 2000) + 2000) % 2000]; };

  /* ── 1. 재 보기 ── */
  const zero = s => M.zero(s.a, s.b) * 100, T1 = 1.7;
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 8 : 16), x1 = w - (small ? 8 : 28), W = x1 - x0, H = h - A.y0, y = A.y0 + H * (small ? .38 : .39), r = small ? 34 : clamp(H * .17, 54, 72), z = small ? .56 : 1.05;
    return {x0, x1, W, H, y, r, z, sx: x0 + 78 * z, ph: small ? 14 : 25, mx: x0 + W * (small ? .56 : .56), lx: x1 - (small ? 40 : 96), ly: [y - r * .66, y + r * .66], lr: small ? 14 : 24};
  };
  /* 광자 하나가 지나가는 한 판. u 0~1: 날아오기 → 재기 → 결과 */
  const bench = (g, m, G, a, b, u, bit, o = {}) => {
    const {small} = m, {y, r, z, sx, mx, lx, ly, lr, ph} = G, hit = .52, to = bit ? b + 90 : b;
    pen.line(g, [[sx, y], [mx - r * 1.16, y]], 'rgba(239,181,60,.35)', small ? 2 : 3, [6, 6]);
    for (const k of [0, 1]) pen.line(g, [[mx + r, y + (k ? 1 : -1) * r * .3], [lx - lr, ly[k]]], 'rgba(130,140,170,.4)', small ? 2 : 3, [6, 6]);
    source(g, sx, y, z);
    const fl = u > hit && u < hit + .16 ? 1 - (u - hit) / .16 : 0, on = u > .8 ? clamp((u - .8) / .06, 0, 1) : 0;
    meter(g, mx, y, r, b, {flash: fl});
    lamp(g, lx, ly[0], lr, 0, bit === 0 ? on : 0); lamp(g, lx, ly[1], lr, 1, bit === 1 ? on : 0);
    if (u >= 0) {
      if (u < hit) { const k = u / hit; if (k < .97) photon(g, mix(sx + ph, mx - r * 1.16 - ph, min(1, k * 1.15)), y, a, ph); }
      else if (u < .84) { const k = clamp((u - hit) / .3, 0, 1); photon(g, mix(mx + r * 1.16 + ph * .6, lx - lr - ph * .8, k), mix(y + (bit ? 1 : -1) * r * .34, ly[bit], k), to, ph); }
    }
    if (!small && !o.bare) { pen.text(g, '광자를 하나씩', sx - 40 * z, y + 52 * z, 15, {halo: 0, c: C.soft}); }
  };
  const tellAngles = (g, m, G) => {
    const {s, small, w} = m, {mx, y, r, sx, x0} = G, px = small ? 13 : 16;
    pen.chip(g, `재는 방향 ${num(s.b)}°`, mx, y - r * 1.16 - (small ? 13 : 20) - (m.ui.k ? (small ? 14 : 19) : 0), px, {c: DEV, W: w});
    pen.chip(g, `광자 ${num(s.a)}°`, small ? x0 : sx + (mx - sx) * .3, y - r * (small ? .98 : .74), px, {al: small ? 'left' : 'center', c: PHT, W: w});
  };
  /* 결과 모음: 최근 결과와 0 의 몫 */
  const results = (g, m, G, a, b, n, o = {}) => {
    const {small, w, h} = m, {x0, x1, W} = G, y = G.y + G.r * 1.16 + (small ? 9 : 34), H = h - y - (small ? 5 : 16), px = small ? 13 : 16;
    card(g, x0, y, W, H, small ? 8 : 12);
    const N = small ? 10 : 20, gap = small ? 4 : 6, z = small ? min(30, (W - 16 + gap) / N - gap) : min(30, (W - 60) / N - 6), list = [];
    let k = 0; for (let i = 0; i < n; i++) if (M.measure(a, b, roll(i)).bit === 0) k++;
    for (let i = max(0, n - N); i < max(N, n); i++) list.push(i < n ? M.measure(a, b, roll(i)).bit : null);
    const lx = x0 + (small ? 8 : 20), tw = N * (z + gap) - gap, c = small ? lx : (x0 + x1 - tw) / 2;
    if (small) {
      strip(g, c, y + 7, list, z, gap);
      const bx = lx, by = y + 7 + z + 7, bw = W - 16, bh = clamp(H - z - 20, 8, 30), q = n ? k / n : .5;
      pen.box(g, bx, by, bw, bh, 4, n ? ONE : '#e6eaf0'); if (n && k) pen.box(g, bx, by, bw * q, bh, 4, ZERO);
      if (n) { pen.text(g, `0이 ${k}번`, bx + 6, by + bh / 2, 13, {al: 'left', halo: 3, hc: 'rgba(0,60,30,.45)', c: '#fff', w: 600}); pen.text(g, `1이 ${n - k}번`, bx + bw - 6, by + bh / 2, 13, {al: 'right', halo: 3, hc: 'rgba(80,10,70,.45)', c: '#fff', w: 600}); }
      return;
    }
    pen.text(g, n ? `똑같은 광자 ${n}개를 잰 결과` : '아직 재지 않았어요', lx, y + 20, 15, {al: 'left', halo: 0, c: C.soft});
    strip(g, c, y + 36, list, z, gap);
    const by = y + 36 + z + 14, bh = min(30, H - z - 62), q = n ? k / n : 0;
    if (bh > 12) {
      pen.box(g, c, by, tw, bh, 6, n ? ONE : '#e6eaf0'); if (n && k) pen.box(g, c, by, tw * q, bh, 6, ZERO);
      if (n) { pen.text(g, `0이 ${k}번`, c + 12, by + bh / 2 + 1, px, {al: 'left', halo: 3, hc: 'rgba(0,60,30,.45)', c: '#fff', w: 600}); pen.text(g, `1이 ${n - k}번`, c + tw - 12, by + bh / 2 + 1, px, {al: 'right', halo: 3, hc: 'rgba(80,10,70,.45)', c: '#fff', w: 600}); }
    }
  };
  /* 여러 번 이어서 재기. dirs: 재는 방향들. want: 앞의 결과를 정해 두기 */
  const chain = (g, m, dirs, a0, yc, r, o) => {
    const {small, w, A} = m, x0 = A.x0 + (small ? 8 : 16), x1 = w - (small ? 8 : 28), n = dirs.length, z = small ? .5 : .92, ph = small ? 11 : 20, sx = x0 + 78 * z, step = (x1 - sx - (small ? 18 : 40)) / n, X = i => sx + step * (i + .62);
    const T = .9 * n + 1.3, t = still ? T - .01 : m.t % T, k = still ? 7 : floor(m.t / T), px = small ? 13 : 15;
    pen.line(g, [[sx, yc], [x1 - (small ? 20 : 40), yc]], 'rgba(239,181,60,.35)', small ? 2 : 3, [6, 6]);
    source(g, sx, yc, z);
    let a = a0;
    const got = dirs.map((b, i) => { const q = i < (o.set || []).length ? {bit: o.set[i], to: b + o.set[i] * 90} : M.measure(a, b, roll(k * 7 + i + 31)); const from = a; a = q.to; return {b, from, ...q}; });
    dirs.forEach((b, i) => {
      const at = .9 * (i + 1), fl = t > at && t < at + .25 ? 1 - (t - at) / .25 : 0;
      meter(g, X(i), yc, r, b, {flash: fl});
      pen.chip(g, `${b}°로 재기`, X(i), yc - r * 1.16 - (small ? 11 : 17), px, {c: DEV, W: w});
      if (t > at) { const q = got[i]; pen.box(g, X(i) - (small ? 11 : 17), yc + r * 1.16 + (small ? 4 : 8), small ? 22 : 34, small ? 20 : 30, small ? 5 : 7, bitc(q.bit)); pen.text(g, `${q.bit}`, X(i), yc + r * 1.16 + (small ? 14.5 : 23.5), small ? 14 : 20, {halo: 0, w: 700, c: '#fff'}); }
    });
    /* 지나온 자리마다 방향을 남긴다 */
    for (let i = 0; i <= n; i++) {
      const L = i ? X(i - 1) + r * 1.16 : sx, R = i < n ? X(i) - r * 1.16 : x1, t0 = i ? .9 * i + .12 : 0, t1 = .9 * (i + 1), d = i ? got[i - 1].to : a0, home = (L + R) / 2;
      if (t < t0) continue;
      if (t < t1) photon(g, mix(L + ph * .8, i < n ? R - ph * .8 : home, clamp((t - t0) / (t1 - t0) * 1.1, 0, 1)), yc, d % 180, ph);
      else photon(g, home, yc, d % 180, ph, i < n ? .5 : 1);
    }
    return got;
  };
  const cupcoin = (g, m, x, y, z, t) => {
    /* 컵으로 덮은 동전: 열 때마다 앞면 */
    const u = still ? .6 : t % 2.6 / 2.6, up = u < .35 ? 0 : u < .5 ? ease((u - .35) / .15) : u < .85 ? 1 : 1 - ease((u - .85) / .15);
    pen.box(g, x - 62 * z, y, 124 * z, 7 * z, 3 * z, '#c9b08a');
    g.beginPath(); g.ellipse(x, y - 5 * z, 24 * z, 8 * z, 0, 0, 7); g.fillStyle = '#c99526'; g.fill(); g.beginPath(); g.ellipse(x, y - 8 * z, 24 * z, 8 * z, 0, 0, 7); g.fillStyle = '#f3c74c'; g.fill();
    pen.text(g, '앞', x, y - 8 * z, 13 * z, {halo: 0, w: 700, c: '#7a5200'});
    const cy = y - up * 46 * z; pen.area(g, [[x - 34 * z, cy], [x + 34 * z, cy], [x + 24 * z, cy - 56 * z], [x - 24 * z, cy - 56 * z]], '#7f92b8'); pen.area(g, [[x - 34 * z, cy], [x - 14 * z, cy], [x - 9 * z, cy - 56 * z], [x - 24 * z, cy - 56 * z]], 'rgba(255,255,255,.22)'); pen.box(g, x - 37 * z, cy - 7 * z, 74 * z, 7 * z, 3 * z, '#65789e');
  };

  const look = {
    k: '재 보기', nick: '광자 하나 재 보기', s: {a: 30, b: 0}, b: {a: 30, b: 0}, act: 'b', cols: '1.1fr 1.1fr 1.1fr', fork: 'd',
    n: {
      a: {i: 1, at: [0, 0], n: '광자의 방향', u: '°', min: 0, max: 90, step: 5, x0: 0, c: PH, t: PHT, tag: () => ''},
      b: {i: 1, at: [0, 1], n: '재는 방향', u: '°', min: 0, max: 90, step: 5, x0: 0, c: DEV, tag: () => ''},
      d: {at: [1, .5], n: '두 방향 사이', u: '°', c: GAP, f: s => M.between(s.a, s.b), tag: s => (abs(s.a - s.b) < 1 ? '나란해요' : abs(s.a - s.b) > 89 ? '수직이에요' : '비스듬해요'), hi: () => 95, e: s => `${tint(PHT, num(s.a) + '°')}와 ${tint(DEV, num(s.b) + '°')} 사이`},
      z: {at: [2, 0], n: '0이 나올 확률', u: '%', c: ZERO, f: zero, tag: () => '', hi: () => 104, e: s => `100번 재면 ${num(zero(s))}번쯤`},
      o: {at: [2, 1], n: '1이 나올 확률', u: '%', c: ONE, f: s => 100 - zero(s), tag: () => '', hi: () => 104, e: s => `100번 재면 ${num(100 - +num(zero(s)))}번쯤`},
    },
    l: [['a', 'd'], ['b', 'd'], ['d', 'z', '나란할수록'], ['d', 'o']],
    steps: [
      {
        k: '예상', h: '비스듬한 광자 하나를<br>세로로 재면 어떻게 될까요?', p: '빛알 하나인 광자는 떨리는 방향을 갖고 있어요. 측정기는 재는 방향과 나란하면 0, 수직이면 1에 불을 켜요. 45°로 기운 광자를 하나 보내요.',
        s: {a: 45, b: 0}, show: [], lit: [], fix: 1, ui: {first: 1}, ask: ['0과 1에 반씩 켜진다', '0이나 1 하나만 켜진다', '아무것도 안 켜진다'],
        a: {h: '언제나 하나만 켜지는데<br>어느 쪽일지 매번 달라요', show: [], ui: {run: 1}, p: ['광자는 반으로 쪼개지지 않아요. 똑같은 광자를 보내도 결과가 매번 달라요.', '맞아요. 그런데 똑같은 광자를 보내도 어떤 때는 0, 어떤 때는 1이에요.', '광자는 사라지지 않고 0이나 1 하나에 꼭 나타나요. 그런데 결과가 매번 달라요.']},
        go: '늘 제멋대로일까요?',
      },
      {
        k: '확실', h: '나란하면 늘 0,<br>수직이면 늘 1이에요', p: '방향이 딱 맞을 때는 몇 번을 재도 결과가 같아요. 그러니 측정기가 고장 난 것도, 아무렇게나 켜지는 것도 아니에요.',
        s: {a: 0, b: 0}, show: ['d'], lit: ['a', 'b', 'd'], fix: 1, ui: {pair: 1},
      },
      {
        k: '비스듬', h: '비스듬하면 결과가 아니라<br>확률만 정해져 있어요', p: '30° 기운 광자는 넷에 셋꼴로 0이 나와요. 다음 광자가 무엇일지는 아무도 몰라요. 0일 수도 1일 수도 있는 이런 상태를 <b>중첩</b>이라고 해요.',
        s: {a: 30, b: 0}, show: ['d', 'z', 'o'], lit: ['d', 'z', 'o'], fix: 1, ui: {run: 1, fast: 1},
      },
      {
        k: '바뀜', h: '한 번 재고 나면 광자가<br>나온 결과대로 바뀌어요', p: '30°이던 광자가 0이 나온 뒤에는 0°가 돼요. 그래서 바로 다시 재면 언제나 같은 결과예요. 재는 일은 구경이 아니라 상태를 바꾸는 일이에요.',
        s: {a: 30, b: 0}, show: ['d', 'z', 'o'], lit: ['a', 'b'], fix: 1, ui: {again: 1},
      },
      {
        k: '동전', h: '덮어 둔 동전과 달리<br>처음 결과가 지워지기도 해요', p: '컵 속의 동전은 이미 정해져 있어서 언제 열어도 앞면이에요. 광자는 45°로 한 번 재고 나면 처음의 0이 지워져서, 다시 세로로 재면 0과 1이 반반이에요.',
        s: {a: 0, b: 0}, show: ['d', 'z', 'o'], lit: ['a', 'b'], fix: 1, ui: {coin: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const z = round(zero(s)); return z === 100 ? '나란하니<br>언제나 0이 나와요' : z === 0 ? '수직이니<br>언제나 1이 나와요' : `${num(M.between(s.a, s.b))}° 벌어지면<br>100번에 ${z}번쯤 0이 나와요`; }, p: '측정기의 손잡이를 돌려 보세요. 광자의 방향도 바꿀 수 있어요. 두 방향이 얼마나 벌어졌는지만 확률을 정해요.',
        s: {a: 30, b: 0}, ui: {run: 1, fast: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '0과 1이 똑같이 나오게<br>재는 방향을 맞추세요', p: '광자는 20° 기울어 있어요. 측정기를 돌리고 확인을 눌러 보세요.',
            s: {a: 20, b: 20}, b: {a: 20, b: 20}, show: [], fix: ['a'], ui: {k: 1, wait: 1}, after: {run: 1, fast: 1, wait: 0}, then: m => { m.t = 0; }, btn: '확인', ok: ({s}) => abs(M.between(s.a, s.b) - 45) < 3,
            yes: '맞았어요.<br>65°예요', yp: '두 방향이 45° 벌어지면 어느 쪽에도 치우치지 않아서 반반이에요. 20°에 45°를 더한 65°지요.',
            no: ({s}) => `100번 재면 0이 ${num(zero(s))}번쯤 나와요. ${zero(s) > 50 ? '두 방향을 더 벌려 보세요.' : '너무 많이 벌어졌어요.'}`,
          },
          {
            h: '방금 45°로 재서 0이 나왔어요<br>바로 또 45°로 재면?', p: '처음 광자는 세로 방향이었어요. 첫 측정기를 지나면서 0에 불이 켜졌어요.',
            s: {a: 0, b: 45}, b: {a: 0, b: 45}, show: [], lit: [], fix: 1, keep: 1, ui: {twice: 1}, after: {twice: 2}, then: m => { m.t = 0; }, ask: ['언제나 0', '0과 1이 반반', '언제나 1'], ok: 0,
            yes: '맞았어요.<br>언제나 0이에요', yp: '첫 측정에서 0이 나온 순간 광자는 45°가 되었어요. 재는 방향과 나란하니 몇 번을 다시 재도 0이에요.',
            why: ['', '처음 방향이라면 반반이 맞아요. 한 번 재고 난 지금 광자는 어느 방향일까요?', '1은 재는 방향과 수직일 때 나와요. 지금 광자는 재는 방향과 어떤 사이일까요?'],
          },
          {
            h: '재기 전의 비스듬한 광자를<br>바르게 말한 것은?', p: '30° 기운 광자를 아직 세로로 재지 않았어요.',
            s: {a: 30, b: 0}, b: {a: 30, b: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {first: 1}, ask: ['0이나 1인데 우리가 모를 뿐이다', '확률만 정해져 있고 결과는 없다', '0인 광자와 1인 광자로 나뉘어 있다'], ok: 1,
            yes: '맞았어요.<br>아직 답이 없어요', yp: '덮어 둔 동전이라면 첫 번째 말이 맞아요. 그런데 다른 방향으로 재면 처음 결과가 지워졌지요. 숨은 답이 있었다면 그럴 수 없어요.',
            why: ['그건 컵으로 덮은 동전이에요. 광자는 다른 방향으로 재면 어떻게 되었나요?', '', '광자는 하나이고 반으로 나뉘지 않아요. 불은 언제나 하나만 켜졌어요.'],
          },
        ],
      },
    ],
    touch(m) { m.t = 0; },
    knobs(m) { if (!m.ui.k) return []; const G = geo(m), a = m.s.b * RAD, R = G.r * 1.16 + (m.small ? 4 : 6); return [{id: 'b', x: G.mx + sin(a) * R, y: G.y - cos(a) * R, r: 40}]; },
    pull(m, id, x, y) { const G = geo(m), v = clamp(round(atan2(x - G.mx, G.y - y) / RAD / 5) * 5, 0, 90); if (v !== m.s.b) { m.set({b: v}, 'b'); m.t = 0; } },
    draw(g, w, h, m) {
      const {s, ui, small, A} = m, G = geo(m), px = small ? 13 : 16;
      room(g, w, h, m);
      if (ui.pair) {
        /* 나란한 것과 수직인 것을 위아래로 */
        const H = (h - A.y0) / 2, N = small ? 5 : 6, T = 1.5;
        [0, 90].forEach((a, i) => {
          const y = A.y0 + H * (i + .5) + (small ? 4 : 6), r = small ? 30 : clamp(H * .27, 42, 58), z = small ? .46 : .84, Q = {...G, y, r, z, sx: G.x0 + 78 * z, mx: G.x0 + G.W * (small ? .43 : .42), lx: G.x0 + G.W * (small ? .63 : .62), ly: [y - r * .66, y + r * .66], lr: small ? 13 : 21, ph: small ? 12 : 21}, t = still ? 5.9 * T : m.t + i * .4, k = floor(t / T), u = still ? .95 : t / T % 1, d = N + 1;
          bench(g, m, Q, a, 0, u, i, {bare: 1});
          const n = min(N, k % d + (u > .82 ? 1 : 0)), zz = small ? 20 : 30, gx = G.x1 - N * (zz + 4);
          strip(g, gx, y - zz / 2 + (small ? 7 : 8), Array.from({length: N}, (_, j) => (j < n ? i : null)), zz, 4);
          pen.text(g, i ? '늘 1' : '늘 0', gx, y - zz / 2 - (small ? 7 : 12), px, {al: 'left', halo: 0, w: 600, c: bitc(i)});
          pen.chip(g, i ? '수직' : '나란함', mix(Q.sx, Q.mx - r * 1.16, .5), y - (small ? 24 : 40), px, {c: PHT, W: w});
        });
        pen.line(g, [[G.x0, A.y0 + H + 2], [G.x1, A.y0 + H + 2]], '#dedcef', 1.5);
        return;
      }
      if (ui.again || ui.twice) {
        const H = h - A.y0, r = small ? 32 : 58, yc = A.y0 + H * (small ? .43 : .42), one = ui.twice === 1;
        const got = one ? null : chain(g, m, ui.again ? [0, 0] : [45, 45], ui.again ? 30 : 0, yc, r, {set: ui.twice ? [0, 0] : []});
        if (one) { chain(g, {...m, t: still ? 0 : min(m.t % 2.4, .9 * 2 - .05)}, [45, 45], 0, yc, r, {set: [0, 0]}); if (!still || 1) { const x1 = w - (small ? 8 : 28), z = small ? .5 : .92, sx = G.x0 + 78 * z, step = (x1 - sx - (small ? 18 : 40)) / 2; pen.text(g, '?', sx + step * 1.62, yc + r * 1.16 + (small ? 15 : 26), small ? 22 : 34, {halo: 0, w: 600, c: C.soft}); } }
        if (!small) pen.chip(g, ui.again ? '첫 측정기를 지나며 광자의 방향이 바뀌어요' : one ? '두 번째 측정기에는 무엇이 켜질까요?' : '첫 측정 뒤로는 줄곧 45°예요', (G.x0 + G.x1) / 2, h - 34, 16, {c: C.ink, W: w});
        else pen.chip(g, ui.again ? '재고 나면 방향이 바뀌어요' : one ? '두 번째 결과는?' : '이제 줄곧 45°예요', w / 2, h - 17, 13, {c: C.ink, W: w});
        return got;
      }
      if (ui.coin) {
        const H = h - A.y0, y1 = A.y0 + H * (small ? .33 : .32), n = small ? 5 : 8, z = small ? 20 : 30, r = small ? 27 : 46;
        card(g, G.x0, A.y0 + (small ? 0 : 8), G.W, y1 - A.y0 + (small ? 1 : 4), small ? 8 : 12);
        cupcoin(g, m, G.x0 + (small ? 52 : 110), y1 - (small ? 10 : 16), small ? .62 : 1, m.t);
        const k = still ? n : min(n, floor(m.t % ((n + 2) * 1.3) / 1.3)), gx = G.x0 + (small ? 118 : 250);
        pen.text(g, small ? '열 때마다 앞면' : '컵을 열 때마다 언제나 앞면', gx, y1 - (small ? 46 : 74), px, {al: 'left', halo: 0, w: 600});
        for (let i = 0; i < n; i++) { const x = gx + i * (z + (small ? 6 : 10)) + z / 2, y = y1 - (small ? 21 : 36); pen.dot(g, x, y, z / 2, i < k ? '#f3c74c' : '#e6eaf0'); if (i < k) pen.text(g, '앞', x, y + .5, small ? 13 : 15, {halo: 0, w: 600, c: '#7a5200'}); }
        chain(g, m, [0, 45, 0], 0, y1 + (h - y1) * (small ? .52 : .5), r, {set: still ? [0, 0, 1] : [0]});
        return;
      }
      /* 한 판 */
      if (ui.first) {
        bench(g, m, G, s.a, s.b, -1, 0);
        photon(g, mix(G.sx, G.mx - G.r, .42) + (still ? 0 : sin(m.t * 2) * 5), G.y, s.a, G.ph);
        pen.text(g, '?', G.lx, G.y + 1, small ? 24 : 40, {halo: 0, w: 600, c: C.soft});
        tellAngles(g, m, G); results(g, m, G, s.a, s.b, 0);
        return;
      }
      if (ui.wait) { bench(g, m, G, s.a, s.b, still ? .3 : (m.t / T1 % 1) * .5, 0); pen.text(g, '?', G.lx, G.y + 1, small ? 24 : 40, {halo: 0, w: 600, c: C.soft}); tellAngles(g, m, G); results(g, m, G, s.a, s.b, 0); }
      else {
        const a = round(s.a), b = round(s.b), slow = m.t / T1, k = floor(slow), u = still ? .95 : slow % 1;
        /* 처음 셋은 하나씩, 그 뒤는 빠르게 쌓는다 */
        const cap = ui.fast ? 1000 : 10, n = still ? (ui.fast ? 200 : 10) : ui.fast ? min(cap, k + (u > .82 ? 1 : 0) + (m.t > 4 ? floor((m.t - 4) * 24) : 0)) : (k + (u > .82 ? 1 : 0)) % (cap + 3), q = min(n, cap);
        const i = ui.fast ? max(0, n - (u > .82 ? 1 : 0)) : k % (cap + 3), bit = M.measure(a, b, roll(i)).bit;
        bench(g, m, G, a, b, !ui.fast && i >= cap ? -1 : u, bit);
        tellAngles(g, m, G); results(g, m, G, a, b, q);
      }
      for (const k of look.knobs(m)) pen.knob(g, k.x, k.y, DEV, s.b * RAD, m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };

  /* ── 2. 양자 암호 ── */
  const SKIN = '#f0c39c';
  const person = (g, x, gy, s, o) => {
    const bx = (a, b, c, d, r, col) => pen.box(g, x + a * s, gy - b * s, c * s, d * s, r * s, col);
    bx(-30, 62, 60, 62, 16, o.c); bx(-7, 74, 14, 16, 4, SKIN);
    pen.dot(g, x, gy - 88 * s, 20 * s, SKIN);
    if (o.hood) { g.beginPath(); g.arc(x, gy - 88 * s, 25 * s, PI * .86, PI * 2.14); g.lineTo(x + 26 * s, gy - 60 * s); g.lineTo(x - 26 * s, gy - 60 * s); g.closePath(); g.fillStyle = '#3f3357'; g.fill(); g.beginPath(); g.ellipse(x, gy - 86 * s, 15 * s, 17 * s, 0, 0, 7); g.fillStyle = SKIN; g.fill(); pen.box(g, x - 15 * s, gy - 95 * s, 30 * s, 9 * s, 3 * s, '#2a2240'); for (const q of [-1, 1]) pen.dot(g, x + q * 6.5 * s, gy - 90.5 * s, 2.4 * s, '#fff'); }
    else { g.beginPath(); g.arc(x, gy - 92 * s, 21 * s, PI * .98, PI * 2.02); g.fillStyle = o.hair; g.fill(); if (o.long) for (const q of [-1, 1]) pen.box(g, x + (q < 0 ? -22 : 14) * s, gy - 96 * s, 8 * s, 34 * s, 4 * s, o.hair); for (const q of [-1, 1]) pen.dot(g, x + q * 7 * s, gy - 87 * s, 2.2 * s, '#3a2c22'); g.beginPath(); g.arc(x, gy - 82 * s, 5 * s, .3, PI - .3); g.strokeStyle = '#a3563f'; g.lineWidth = 1.6 * s; g.setLineDash([]); g.stroke(); }
  };
  const G2 = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 8 : 16), x1 = w - (small ? 8 : 28), H = h - A.y0, z = small ? .6 : clamp(H / 420, .84, 1.08), gy = A.y0 + (small ? 72 : 150 * z);
    return {x0, x1, W: x1 - x0, cx: (x0 + x1) / 2, z, gy, sx: x0 + (small ? 26 : 56), rx: x1 - (small ? 26 : 56), fy: gy - 30 * z, ty: gy + (small ? 12 : 26), h};
  };
  /* 두 사람과 광섬유. spy 0 없음, 1 있음 */
  const people = (g, m, G, spy, flow) => {
    const {small, w} = m, {x0, x1, cx, z, gy, sx, rx, fy} = G, a = sx + 40 * z, b = rx - 40 * z, px = small ? 13 : 15;
    pen.box(g, x0, gy, G.W, small ? 4 : 7, 3, '#cbc7e2');
    person(g, sx, gy, z, {c: '#4a86c9', hair: '#4b3526'}); person(g, rx, gy, z, {c: '#2f8f7a', hair: '#7a4a24', long: 1});
    pen.line(g, [[a, fy], [b, fy]], '#c9cfe3', small ? 9 : 15); pen.line(g, [[a, fy], [b, fy]], '#eef1fb', small ? 5 : 9);
    if (spy) { person(g, cx, gy, z * .98, {hood: 1, c: SPY}); }
    pen.text(g, '보내는 이', sx + (small ? 24 : 42), gy - 96 * z, px, {al: 'left', halo: 0, w: 600, c: '#2f659f'}); pen.text(g, '받는 이', rx - (small ? 24 : 42), gy - 96 * z, px, {al: 'right', halo: 0, w: 600, c: '#1f7260'});
    if (spy) pen.text(g, '엿듣는 이', cx + (small ? 24 : 42), gy - 96 * z, px, {al: 'left', halo: 0, w: 600, c: SPY});
    if (flow) {
      const ph = small ? 11 : 19, t = still ? .75 : m.t * .42 % 1, d = flow.from, e = flow.to, x = mix(a + ph, b - ph, t), hid = spy && abs(x - cx) < 32 * z;
      if (!hid) photon(g, x, fy, x < cx ? d : e, ph, 1, x < cx || d === e ? PHT : BAD);
      if (!small && spy && still) photon(g, mix(a, cx, .5), fy, d, ph, .6);
    }
  };
  /* 장부: 광자마다 한 칸. show 1 보내기, 2 같은 방향만, 3 엿들었을 때 */
  let books = null;
  const book = spy => { if (!books) { const mk = (seed, sp) => { const d = M.dice(seed); return Array.from({length: 100}, () => M.send(d, sp)); }; books = [mk(164, 0), mk(60, 1)]; } return books[spy ? 1 : 0]; };
  const plus = (g, x, y, r, b, c, wd) => { both(g, x, y, b ? 45 : 0, r, c, wd); both(g, x, y, b ? 135 : 90, r, c, wd); };
  const ledger = (g, m, G, how) => {
    const {small} = m, {x0, W, ty, h} = G, N = small ? 8 : 14, H = h - ty - (small ? 4 : 12), lab = small ? 58 : 104, cw = (W - lab - (small ? 6 : 14)) / N, rows = small ? 4 : 4, rh = (H - (small ? 4 : 12)) / rows, px = small ? 13 : 15, L = book(how === 3), T = .55;
    card(g, x0, ty, W, H, small ? 8 : 12);
    const Y = i => ty + (small ? 2 : 6) + rh * (i + .5), names = small ? ['보낸 글자', '방향', '잰 방향', '읽은 글자'] : ['보낸 글자', '보낸 방향', '재는 방향', '읽은 글자'];
    const n = how === 1 ? (still ? N : min(N, 1 + floor(m.t % (N * T + 3) / T))) : N, X = i => x0 + lab + cw * (i + .5);
    for (let i = 0; i < n; i++) {
      const q = L[i], dim = how > 1 && !q.keep, bad = how === 3 && q.wrong, a = dim ? .22 : 1;
      g.save();
      if (how > 1 && q.keep) pen.box(g, X(i) - cw / 2 + 2, ty + (small ? 3 : 6), cw - 4, H - (small ? 6 : 12), 6, bad ? 'rgba(194,58,43,.16)' : 'rgba(31,127,76,.12)');
      g.globalAlpha = a;
      pen.text(g, `${q.bit}`, X(i), Y(0), small ? 15 : 19, {halo: 0, w: 600, c: '#2f659f'});
      both(g, X(i), Y(1), M.BASE[q.a] + q.bit * 90, min(rh * .38, cw * .36), PHT, small ? 2 : 3);
      plus(g, X(i), Y(2), min(rh * .36, cw * .34), q.b, DEV, small ? 1.6 : 2.2);
      pen.text(g, `${q.got}`, X(i), Y(3), small ? 15 : 19, {halo: 0, w: 600, c: bad ? BAD : '#1f7260'});
      if (bad) { g.beginPath(); g.arc(X(i), Y(3), min(rh * .46, 15), 0, 7); g.strokeStyle = BAD; g.lineWidth = small ? 1.8 : 2.6; g.setLineDash([]); g.stroke(); }
      g.restore();
    }
    names.forEach((t, i) => { pen.text(g, t, x0 + (small ? 6 : 16), Y(i), small ? 13 : px, {al: 'left', halo: 0, c: i % 3 ? C.soft : C.ink}); if (i) pen.line(g, [[x0 + 8, ty + (small ? 2 : 6) + rh * i], [x0 + W - 8, ty + (small ? 2 : 6) + rh * i]], '#e8e6f2', 1); });
  };
  /* 남긴 열쇠 글자 40개: 앞의 n 개를 견준다 */
  let keys = null;
  const keyRow = () => { if (!keys) { const d = M.dice(1866); keys = Array.from({length: 40}, () => ({bit: floor(d() * 2), r: d()})); } return keys; };
  const compare = (g, m, G, s, open) => {
    const {small, w} = m, {x0, W, ty, h} = G, N = 40, col = small ? 10 : 14, rw = Math.ceil(N / col), H = h - ty - (small ? 4 : 12), top = small ? 26 : 46, cw = (W - (small ? 12 : 36)) / col, rh = min((H - top - (small ? 4 : 12)) / rw, cw * 1.05), n = round(s.n), e = M.wrong(s.x / 100), px = small ? 13 : 16, K = keyRow();
    card(g, x0, ty, W, H, small ? 8 : 12);
    let bad = 0;
    K.forEach((q, i) => {
      const x = x0 + (small ? 6 : 18) + cw * (i % col + .5), y = ty + top + rh * (floor(i / col) + .5), z = min(cw, rh) * .86, on = i < n, no = q.r < e;
      if (on && no) bad++;
      pen.box(g, x - z / 2, y - z / 2, z, z, z * .2, on ? (open ? (no ? BAD : ZERO) : '#8e9dbb') : '#e9ebf3');
      if (on && open && z > 12) pen.text(g, no ? '×' : '○', x, y + 1, max(13, z * .6), {halo: 0, w: 700, c: '#fff'});
      else if (!on && z > 14) pen.text(g, `${q.bit}`, x, y + 1, max(13, z * .5), {halo: 0, c: '#aab2c4'});
    });
    pen.text(g, open ? `견준 ${n}개 가운데 ${bad}개가 어긋났어요` : `열쇠 글자 ${n}개를 서로 견주어요`, x0 + (small ? 8 : 20), ty + top / 2 + 1, px, {al: 'left', halo: 0, w: 600, c: open && bad ? BAD : C.ink});
    if (open) pen.text(g, small ? (bad ? '들켰어요' : '모두 같아요') : bad ? '누가 엿들었어요' : '아직은 모두 같아요', x0 + W - (small ? 8 : 20), ty + top / 2 + 1, px, {al: 'right', halo: 0, w: 600, c: bad ? BAD : C.soft});
  };
  /* 큐비트 셋: 여덟 가지가 겹쳐 있다가 재면 하나 */
  const qubits = (g, m, only) => {
    const {small, w, h, A} = m, x0 = A.x0 + (small ? 8 : 16), x1 = w - (small ? 8 : 28), W = x1 - x0, H = h - A.y0, T = 5.2, t = still ? (only ? 1 : 4) : m.t % T, k = still ? 2 : floor(m.t / T), meas = only === 1 ? 0 : clamp((t - 2.7) / .3, 0, 1), pick = floor(roll(k * 3 + 6) * 8), px = small ? 13 : 16;
    const qy = A.y0 + H * (small ? .2 : .2), r = small ? 19 : 36, gap = small ? 58 : 118, cx = (x0 + x1) / 2;
    for (let i = 0; i < 3; i++) {
      const x = cx + (i - 1) * gap, bit = pick >> (2 - i) & 1;
      g.save(); g.shadowColor = 'rgba(60,50,130,.3)'; g.shadowBlur = 10; pen.ball(g, x, qy, r, meas > .5 ? bitc(bit) : '#8f86d8'); g.restore();
      if (meas > .5) pen.text(g, `${bit}`, x, qy + 1, r * 1.1, {halo: 0, w: 700, c: '#fff'});
      else { const f = still ? .5 : .5 + .5 * sin(t * 6 + i * 2); g.save(); g.globalAlpha *= .35 + .6 * f; pen.text(g, '0', x - r * .28, qy + 1, r * .95, {halo: 0, w: 700, c: '#fff'}); g.restore(); g.save(); g.globalAlpha *= .95 - .6 * f; pen.text(g, '1', x + r * .28, qy + 1, r * .95, {halo: 0, w: 700, c: '#fff'}); g.restore(); }
    }
    if (!small) pen.text(g, '큐비트 세 개', cx - gap * 1.5 - 22, qy, 16, {al: 'right', halo: 0, c: C.soft});
    const cw = min(small ? 84 : 150, (W - 20) / 4), ch = small ? 32 : 58, y1 = qy + r + (small ? 14 : 34), gy = small ? 8 : 16;
    for (let i = 0; i < 8; i++) {
      const x = cx + (i % 4 - 1.5) * (cw + (small ? 6 : 14)), y = y1 + floor(i / 4) * (ch + gy), me = i === pick, a = meas ? (me ? 1 : mix(1, .16, meas)) : still ? 1 : .72 + .28 * sin(t * 3 + i * 1.7);
      g.save(); g.globalAlpha *= a; card(g, x - cw / 2, y, cw, ch, small ? 6 : 10, meas && me ? '#5e52c4' : 'rgba(255,255,255,.98)'); pen.text(g, i.toString(2).padStart(3, '0'), x, y + ch / 2 + 1, small ? 17 : 28, {halo: 0, w: 600, c: meas && me ? '#fff' : '#5e52c4'}); g.restore();
    }
    pen.chip(g, meas > .5 ? '재면 하나만 나와요' : only === 1 ? '재면 무엇이 나올까요?' : '여덟 가지가 겹쳐 있어요', cx, min(h - (small ? 14 : 28), y1 + (ch + gy) * 2 + (small ? 10 : 20)), px, {c: meas > .5 ? '#5e52c4' : C.ink, W: w});
  };
  /* 우리 생활: 은행, 메신저, 병원과 연구소 */
  const town = (g, m, open) => {
    const {small, w, h, A} = m, x0 = A.x0 + (small ? 8 : 16), x1 = w - (small ? 8 : 28), W = x1 - x0, n = 3, cw = W / n, yb = h - (small ? 34 : 56), z = min(cw / 146, (yb - A.y0 - 8) / 130);
    pen.box(g, x0, yb, W, small ? 4 : 7, 3, '#cbc7e2');
    const lock = (x, y, s, c, up) => { g.beginPath(); g.arc(x + (up ? 5 * s : 0), y - 9 * s - (up ? 4 * s : 0), 8 * s, PI, 2 * PI); g.strokeStyle = c; g.lineWidth = 4 * s; g.setLineDash([]); g.stroke(); pen.box(g, x - 13 * s, y - 9 * s, 26 * s, 21 * s, 4 * s, c); pen.dot(g, x, y, 3 * s, '#fff'); };
    const X = i => x0 + cw * (i + .5), b = (i, a, c, d, e, r, col) => pen.box(g, X(i) + a * z, yb - c * z, d * z, e * z, r * z, col);
    /* 은행 */
    pen.area(g, [[X(0) - 62 * z, yb - 84 * z], [X(0) + 62 * z, yb - 84 * z], [X(0), yb - 124 * z]], '#8fa5cf'); b(0, -58, 84, 116, 10, 1, '#b8c7e6'); for (const q of [-46, -18, 10, 38]) b(0, q, 74, 11, 66, 2, '#dfe7f6'); b(0, -62, 8, 124, 8, 1, '#a9badb');
    /* 휴대폰 */
    b(1, -34, 128, 68, 126, 10, '#37434e'); b(1, -29, 120, 58, 108, 4, '#f4f6ff'); b(1, -24, 112, 34, 16, 6, '#cfe0fb'); b(1, -8, 90, 32, 16, 6, '#cdebd6'); b(1, -24, 68, 40, 16, 6, '#cfe0fb');
    /* 연구소: 약병과 분자 */
    b(2, -56, 66, 112, 66, 5, '#e6e1f6'); b(2, -56, 74, 112, 12, 3, '#b9aee0'); for (const q of [-42, -10, 22]) b(2, q, 52, 20, 22, 3, '#fbf8ff');
    const M0 = [[-20, 98], [4, 108], [24, 94], [10, 86]]; M0.forEach((p, i) => { const q = M0[(i + 1) % 4]; pen.line(g, [[X(2) + p[0] * z, yb - p[1] * z], [X(2) + q[0] * z, yb - q[1] * z]], '#7a8a97', 2.6 * z); }); M0.forEach((p, i) => pen.ball(g, X(2) + p[0] * z, yb - p[1] * z, (i % 2 ? 7 : 9) * z, ['#c23a2b', '#46596a', '#2360c4', '#46596a'][i]));
    lock(X(0), yb - 38 * z, 1.3 * z, open ? BAD : '#5a6977', open); lock(X(1), yb - 30 * z, 1.05 * z, open ? BAD : '#5a6977', open);
    ['은행 거래', '메신저', '약과 재료 연구'].forEach((t, i) => pen.text(g, t, X(i), yb + (small ? 18 : 30), small ? 13 : 17, {halo: 0, w: 600}));
  };

  const D = s => M.caught(s.x / 100, round(s.n)) * 100;
  const code = {
    k: '양자 암호', nick: '양자 암호', s: {x: 100, n: 10}, b: {x: 100, n: 10}, act: 'n', cols: '1.1fr 1.15fr 1.15fr',
    n: {
      x: {i: 1, at: [0, 0], n: '엿들은 광자', u: '%', min: 0, max: 100, step: 10, c: SPY, tag: () => ''},
      n: {i: 1, at: [0, 1], n: '견주어 본 글자', u: '개', min: 1, max: 40, step: 1, x0: 0, c: DEV, tag: () => ''},
      E: {at: [1, 0], n: '어긋난 글자', u: '%', d: 1, fmt: v => trim(v, 1), c: BAD, f: s => M.wrong(s.x / 100) * 100, tag: () => '', hi: () => 30, e: s => (s.x < 1 ? '엿듣지 않으면 모두 같아요' : `엿들은 ${tint(SPY, num(s.x) + ' %')}의 넷에 하나`)},
      D: {at: [2, .5], n: '들킬 확률', u: '%', d: 1, fmt: v => trim(v, 1), c: ONE, f: D, tag: () => '', hi: () => 106, e: () => '하나라도 어긋나면 들켜요'},
    },
    l: [['x', 'E', '재는 순간 바뀌니까'], ['E', 'D'], ['n', 'D', '많이 볼수록']],
    steps: [
      {
        k: '예상', h: '광자로 보낸 비밀을 누군가<br>몰래 재면 들킬까요?', p: '광자 하나하나의 방향에 0과 1을 담아 보내요. 가운데에서 누군가 광자를 재어 읽고, 다시 받는 이에게 보내 줬어요.',
        s: {x: 100, n: 10}, show: [], lit: [], fix: 1, ui: {tap: 1}, ask: ['감쪽같아서 안 들킨다', '흔적이 남아서 들킨다', '비밀이 저절로 지워진다'],
        a: {h: '재는 순간 광자가 바뀌어<br>흔적이 남아요', show: [], ui: {tap: 2}, p: ['편지라면 몰래 읽고 다시 봉할 수 있어요. 광자는 재면 방향이 바뀌어서 그럴 수 없어요.', '맞아요. 방향을 모르고 재면 광자가 다른 방향으로 바뀐 채 도착해요.', '지워지지는 않아요. 그 대신 방향이 바뀐 채 도착해요.']},
        go: '어떻게 알아챌까요?',
      },
      {
        k: '보내기', h: '보내는 이도 받는 이도<br>방향을 아무렇게나 골라요', p: '＋로 고르면 세로가 0, 가로가 1이에요. ×로 고르면 비스듬한 두 방향이 0과 1이에요. 받는 이는 무엇을 골랐는지 모른 채 자기 마음대로 재요.',
        s: {x: 0, n: 10}, show: [], lit: [], fix: 1, ui: {tab: 1},
      },
      {
        k: '열쇠', h: '고른 방향이 같았던 것만<br>남기면 똑같은 열쇠예요', p: '나중에 전화로 ＋와 ×만 서로 알려 줘요. 0인지 1인지는 말하지 않아요. 방향이 달랐던 절반쯤은 버리고, 남은 글자를 비밀 열쇠로 써요.',
        s: {x: 0, n: 10}, show: [], lit: [], fix: 1, ui: {tab: 2},
      },
      {
        k: '엿듣기', h: '누가 엿들으면 남긴 글자의<br>넷에 하나가 어긋나요', p: '엿듣는 이도 ＋인지 ×인지 몰라서 절반은 틀리게 재요. 그때 광자가 바뀌고, 바뀐 것의 절반이 다른 글자로 읽혀요. 그래서 4분의 1이에요.',
        s: {x: 100, n: 10}, show: ['E'], lit: ['x', 'E'], act: 'x', fix: 1, ui: {tab: 3},
      },
      {
        k: '들킴', h: '열 개만 견주어 봐도<br>거의 들켜요', p: '열쇠의 일부를 서로 읽어 보고 하나라도 다르면 누가 엿들은 거예요. 10개면 94%, 20개면 99.7%로 들켜요. 견준 글자는 버리고 나머지만 써요.',
        s: {x: 100, n: 10}, lit: ['n', 'E', 'D'], fix: 1, ui: {cmp: 1},
      },
      {
        k: '큐비트', h: '양자컴퓨터는 여러 상태를<br>겹쳐 놓고 계산해요', p: '중첩된 0과 1을 <b>큐비트</b>라고 해요. 셋이면 8가지, 열이면 1024가지가 겹쳐요. 하지만 재면 하나만 나와요. 맞는 답이 나올 확률을 키우는 것이 양자컴퓨터의 일이에요.',
        s: {x: 100, n: 10}, show: [], lit: [], fix: 1, ui: {bits: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.x < 1 ? '아무도 엿듣지 않으면<br>글자가 모두 같아요' : `${num(s.n)}개를 견주면<br>${trim(D(s), 1)} % 확률로 들켜요`), p: '몇 개만 골라 엿들으면 덜 어긋나요. 그래도 많이 견주면 들켜요. 엿듣는 비율과 견주는 수를 함께 바꿔 보세요.',
        s: {x: 50, n: 10}, b: {x: 100, n: 10}, ui: {cmp: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '95%를 넘게 들키게 할<br>가장 적은 수를 찾으세요', p: '모든 광자를 엿듣고 있어요. 몇 개를 견주어야 할까요? 10개일 때는 94.4%였어요.',
            s: {x: 100, n: 1}, b: {x: 100, n: 1}, show: ['E'], fix: ['x'], ui: {cmp: 1, hush: 1}, after: {hush: 0}, btn: '확인', ok: ({s}) => s.n === 11,
            yes: '맞았어요.<br>11개예요', yp: '하나를 견줄 때마다 안 들킬 확률이 4분의 3씩 줄어요. 11번 곱하면 4.2%라서 들킬 확률은 95.8%예요.',
            no: ({s}) => (s.n < 11 ? `들킬 확률이 ${trim(D(s), 1)}%예요. 조금 더 많이 견주어 보세요.` : `${trim(D(s), 1)}%로 충분해요. 더 적은 수로도 95%를 넘길 수 있어요.`),
          },
          {
            h: '광자를 똑같이 베껴 두고<br>천천히 재면 안 들킬까요?', p: '하나는 그대로 보내고, 베낀 것은 나중에 재겠다는 계획이에요.',
            s: {x: 100, n: 10}, b: {x: 100, n: 10}, show: [], lit: [], fix: 1, keep: 1, ui: {tap: 1, copy: 1}, after: {tap: 2}, ask: ['베끼면 안 들킨다', '모르는 상태는 베낄 수 없다', '베낀 것이 더 정확하다'], ok: 1,
            yes: '맞았어요.<br>베낄 수가 없어요', yp: '모르는 양자 상태를 똑같이 복사하는 기계는 만들 수 없다는 것이 밝혀져 있어요. 그래서 파일이나 편지와는 다른 새로운 암호가 돼요.',
            why: ['방향을 모르는 광자를 똑같이 만들려면 먼저 방향을 알아야 해요. 알려고 재면 어떻게 되었나요?', '', '베끼려면 먼저 재어야 해요. 재는 순간 무슨 일이 있었나요?'],
          },
          {
            h: '겹쳐 놓은 큐비트 세 개를<br>재면 무엇이 나올까요?', p: '000부터 111까지 여덟 가지가 겹쳐 있어요.',
            s: {x: 100, n: 10}, b: {x: 100, n: 10}, show: [], lit: [], fix: 1, keep: 1, ui: {bits: 2}, after: {bits: 1}, then: m => { m.t = 2.4; }, ask: ['여덟 가지가 한꺼번에', '여덟 가지 가운데 하나', '여덟 가지의 평균'], ok: 1,
            yes: '맞았어요.<br>하나만 나와요', yp: '그래서 양자컴퓨터가 모든 답을 한꺼번에 알려 주는 것은 아니에요. 큰 수의 소인수분해나 분자 계산처럼 잘 맞는 문제에서만 훨씬 빨라요.',
            why: ['광자 하나를 쟀을 때 0과 1에 함께 불이 켜졌나요?', '', '재면 언제나 0이나 1이에요. 0.5 같은 결과는 나온 적이 없어요.'],
          },
          {
            h: '양자컴퓨터가 널리 쓰이기 전에<br>먼저 바꿔 두어야 할 것은?', p: '충분히 큰 양자컴퓨터는 지금의 컴퓨터로는 어려운 큰 수의 소인수분해를 해낼 수 있어요. 아직 그만큼 크지는 않아요.',
            s: {x: 100, n: 10}, b: {x: 100, n: 10}, show: [], lit: [], fix: 1, ui: {town: 1}, keep: 1, after: {town: 2}, ask: ['은행과 메신저의 암호', '문서를 쓰는 프로그램', '휴대폰의 화면 크기'], ok: 0,
            yes: '맞았어요.<br>지금 쓰는 암호예요', yp: '지금의 인터넷 암호는 큰 수를 소인수분해하기 어렵다는 데 기대고 있어요. 그래서 2024년에 양자컴퓨터도 풀기 어려운 새 암호의 표준이 나왔어요. 새 약과 재료를 찾는 일에는 도움이 될 거예요.',
            why: ['', '문서를 쓰는 일은 지금 컴퓨터로도 충분해요. 큰 수의 소인수분해가 쉬워지면 무엇이 위험할까요?', '양자컴퓨터는 계산하는 방법이 달라요. 큰 수의 소인수분해가 쉬워지면 무엇이 위험할까요?'],
          },
        ],
      },
    ],
    touch() {},
    draw(g, w, h, m) {
      const {s, ui, small} = m;
      room(g, w, h, m);
      if (ui.bits) return qubits(g, m, ui.bits === 2 ? 1 : 0);
      if (ui.town) return town(g, m, ui.town === 2);
      const G = G2(m), px = small ? 13 : 16;
      if (ui.tap) {
        const Q = {...G, gy: m.A.y0 + (h - m.A.y0) * (small ? .52 : .55)}; Q.fy = Q.gy - 30 * G.z;
        people(g, m, Q, 1, ui.tap === 2 ? {from: 0, to: 45} : {from: 0, to: 0});
        /* 가운데 가려진 곳에서 무슨 일이 있었는지 */
        const y = Q.gy + (small ? 40 : 82), r = small ? 24 : 44, d = small ? 74 : 170, open = ui.tap === 2;
        photon(g, G.cx - d, y, 0, r * .72); pen.arrow(g, G.cx - d + r * .9, y, G.cx - r * 1.35, y, '#b9b4d6', small ? 3 : 5);
        meter(g, G.cx, y, r * .86, 45, {c: SPY}); pen.arrow(g, G.cx + r * 1.2, y, G.cx + d - r * .95, y, '#b9b4d6', small ? 3 : 5);
        if (open) photon(g, G.cx + d, y, 45, r * .72, 1, BAD); else { pen.dot(g, G.cx + d, y, r * .72, '#eceaf6'); pen.text(g, '?', G.cx + d, y + 1, r * .9, {halo: 0, w: 600, c: C.soft}); }
        const ly = min(h - (small ? 9 : 16), y + r + (small ? 11 : 20)); pen.text(g, '보낸 광자', G.cx - d, ly, px, {halo: 0, c: C.soft}); pen.text(g, small ? '몰래 재기' : ui.copy && !open ? '베끼기' : '몰래 재기', G.cx, ly + (small ? 2 : 4), px, {halo: 0, c: SPY, w: 600}); pen.text(g, '도착한 광자', G.cx + d, ly, px, {halo: 0, c: open ? BAD : C.soft, w: open ? 600 : 500});
        return;
      }
      const L = book(ui.tab === 3), i = still ? 0 : floor(m.t * .42) % 10, q = L[i], from = M.BASE[q.a] + q.bit * 90;
      const spy = ui.tab === 3 || (ui.cmp && s.x > 0);
      people(g, m, G, spy, {from, to: spy && ui.tab === 3 && q.e !== q.a ? M.BASE[q.e] + q.peek * 90 : from});
      if (ui.tab) ledger(g, m, G, ui.tab);
      else compare(g, m, G, s, !ui.hush);
    },
  };
  Flow.add('E32-01', {parts: [look, code]});
})();
