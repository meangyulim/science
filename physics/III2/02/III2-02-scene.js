/* III2-02 광전 효과: 금속에 비춘 빛, 아연판을 얹은 검전기. 계산은 III2-02-model.js, 빛의 색과 광자 그림은 kit/photon.js
   색(진동수)이 전자가 나오는지와 얼마나 빠른지를, 밝기가 몇 개인지를 정한다 */
(() => {
  'use strict';
  const {C, pen, num, times, tint, clamp, mix, light} = Flow, M = window.III2_02;
  const {min, max, abs, round, sqrt, PI, cos, sin, hypot, floor, random, atan2} = Math;
  const GOLD = '#b98a00', GOLDT = '#7d5600', NA = M.METALS.Na.W, ZN = M.METALS.Zn.W, H15 = M.h / M.e * 1e14;

  /* ── 1. 금속: 나트륨에 비춘 빛 ── */
  const out = s => s.E >= s.W - 1e-9, rest = s => max(0, s.E - s.W);
  const geo = m => {
    const {w, h, A, small} = m, kE = small ? 21 : min(43, (h - A.y0) * .096), ye = h - (small ? 20 : 36), ys = ye - m.s.W * kE, b0 = A.x0 + (small ? 18 : 34), b1 = w - (small ? 108 : 206);
    return {kE, ye, ys, b0, b1, lx: (b0 + b1) / 2 + (small ? 0 : 30), ly: A.y0 + (small ? 20 : 40), xr: w - (small ? 92 : 172), gap: small ? 25 : 42};
  };
  const lamps = (m, G) => { const d = m.small ? 44 : 84; return m.ui.two ? [{E: m.s.E, x: G.lx - d}, {E: m.ui.two, x: G.lx + d}] : [{E: m.s.E, x: G.lx}]; };
  const metal = {
    k: '금속', nick: '금속에 비춘 빛', s: {E: 2.8, n: 30, W: NA}, b: {E: 2.8, n: 30, W: NA}, act: 'E', cols: '1.05fr 1fr 1.15fr',
    n: {
      E: {i: 1, at: [0, 0], n: '빛의 색', min: 1.6, max: 5, step: .1, c: C.blue, col: s => light.dark(s.E), fmt: light.name, tag: () => '', track: `linear-gradient(90deg,${Array.from({length: 13}, (_, i) => light.css(light.rgb(1.6 + 3.4 * i / 12))).join()})`},
      n: {i: 1, at: [0, 1], n: '빛의 밝기', u: '%', min: 10, max: 100, step: 10, c: GOLD, t: GOLDT},
      hf: {at: [1, 0], n: '광자 하나의 에너지', u: 'eV', d: 1, c: C.blue, col: s => light.dark(s.E), f: s => s.E, e: s => `h × ${num(s.E / H15, 1)}×10<sup>14</sup> Hz`},
      K: {at: [2, 0], n: '전자가 갖고 나가는 에너지', u: 'eV', d: 1, c: C.blue, f: rest, e: s => (out(s) ? `${tint(light.dark(s.E), num(s.E, 1) + ' eV')} − ${num(s.W, 1)} eV` : `${num(s.W, 1)} eV보다 작아서 못 나와요`)},
      m: {at: [1, 1], n: '1초에 오는 광자', u: '개', c: GOLD, t: GOLDT, f: s => s.n / 10, e: () => '밝기에 비례해요'},
      N: {at: [2, 1], n: '1초에 나오는 전자', u: '개', c: C.plum, f: s => (out(s) ? s.n / 10 : 0), e: s => (out(s) ? '광자 하나에 전자 하나' : '한 알씩 모자라서 0')},
    },
    l: [['E', 'hf', '색이 정해요'], ['hf', 'K', '떼어 내는 데 쓰고 남은 만큼'], ['n', 'm', '밝을수록 많이'], ['m', 'N', '하나가 하나씩']],
    claim({s, b, act}) {
      if (!out(s)) return `${light.name(s.E)}은 ${num(s.E, 1)} eV,<br>아무리 밝아도 0개예요`;
      if (act === 'n' && s.n !== b.n && s.E === b.E) return `밝기를 ${times(s.n / b.n)}로 하면<br>전자의 수만 ${times(s.n / b.n)}예요`;
      return `${num(s.E, 1)} eV를 받아 ${num(s.W, 1)} eV를 쓰고<br>${num(rest(s), 1)} eV를 갖고 나가요`;
    },
    enter(m) { Object.assign(m.mem, {ph: [], el: [], up: {}, ac: .6, wt: 0}); },
    steps: [
      {
        k: '예상', h: '빨간빛을 아주 밝게 비추면<br>전자가 튀어나올까요?', p: '금속 속에 전자들이 들어 있어요. 빛의 에너지를 받으면 밖으로 나올 수 있어요.',
        s: {E: 1.8, n: 100, W: NA}, b: {E: 1.8, n: 100}, show: [], ui: {off: 1}, ask: ['많이 튀어나온다', '조금 튀어나온다', '하나도 안 나온다'], ok: 2,
        a: {
          h: '하나도 안 나와요.<br>약한 파란빛은 바로 나와요', show: ['N'], ui: {}, try: [['밝은 빨간빛', {E: 1.8, n: 100}], ['약한 파란빛', {E: 2.8, n: 20}]],
          p: ['에너지가 쌓여서 나올 것 같지만 아니에요. 두 빛을 번갈아 비춰 보세요.', '조금은 나올 것 같지만 아니에요. 두 빛을 번갈아 비춰 보세요.', '맞아요. 두 빛을 번갈아 비춰 보세요.'],
        },
        go: '무엇이 이상할까요?',
      },
      {
        k: '물결이라면', h: '빛이 물결이기만 하다면<br>기다리면 나와야 해요', p: '물결은 에너지를 끊임없이 실어 날라요. 밝은 빨간빛이면 전자에 에너지가 쌓여 곧 튀어나와야 하지요. 그런데 실제로는 아무리 오래 비춰도 안 나와요.',
        s: {E: 1.8, n: 100, W: NA}, b: {E: 1.8, n: 100}, show: [], lit: [], ui: {wave: 1}, go: '실제로는 어떨까요?',
      },
      {
        k: '광자', h: '빛은 알갱이로 와요.<br>색이 한 알의 에너지를 정해요', p: '이 알갱이를 광자라고 해요. 빨간빛 한 알은 1.8 eV, 파란빛 한 알은 2.8 eV예요. 파랄수록 한 알이 세요.',
        s: {E: 2.8, n: 30, W: NA}, show: ['hf'], lit: ['E', 'hf'], ui: {bar: 1},
      },
      {
        k: '문턱', h: '전자를 떼어 내려면<br>2.3 eV가 필요해요', p: '전자 하나는 광자 하나만 받아요. 1.8 eV짜리는 아무리 많이 와도, 전자가 조금 떠올랐다가 도로 떨어져요.',
        s: {E: 1.8, n: 80, W: NA}, b: {E: 1.8, n: 80}, jump: 1, show: ['hf', 'm', 'N'], lit: ['hf', 'm', 'N'], ui: {bar: 1, wall: 1},
      },
      {
        k: '남는 몫', h: '쓰고 남은 에너지로<br>날아가요', p: m => `${num(m.s.E, 1)} eV를 받아 ${num(m.s.W, 1)} eV를 쓰면 ${num(rest(m.s), 1)} eV가 남아요. 많이 남을수록 전자가 빨라요.`,
        s: {E: 3.3, n: 30, W: NA}, lit: ['E', 'hf', 'K'], ui: {bar: 1, wall: 1, rest: 1},
      },
      {
        k: '밝기', h: '밝기를 3배로 하면<br>전자의 수만 3배예요', p: '광자가 많이 올 뿐, 한 알의 에너지는 그대로예요. 그래서 전자의 빠르기는 조금도 변하지 않아요.',
        s: {E: 2.8, n: 90, W: NA}, act: 'n', ui: {bar: 1, wall: 1, rest: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => metal.claim(m), p: '색을 바꾸면 위쪽 길이, 밝기를 바꾸면 아래쪽 길이 켜져요. <b>E = hf − W</b>', s: {E: 3.1}, ui: {bar: 1, wall: 1, rest: 1}},
      {
        k: '문제', tasks: [
          {
            h: '전자가 1초에 5개씩,<br>1.0 eV를 갖고 나가게 해 보세요', p: '이 금속은 전자를 떼어 내는 데 2.3 eV가 들어요. 색과 밝기를 맞추고 확인을 눌러 보세요.',
            s: {E: 2.5, n: 30, W: NA}, show: ['hf', 'm'], ui: {wall: 1}, btn: '확인', ok: ({s}) => abs(s.E - 3.3) < .04 && s.n === 50, after: {bar: 1, rest: 1},
            yes: '맞았어요.<br>3.3 eV짜리가 1초에 5개예요', yp: '3.3 − 2.3 = 1.0 eV예요. 빠르기는 색으로, 수는 밝기로 따로 맞춰요.',
            no: ({s}) => (abs(s.E - 3.3) < .04 ? `에너지는 맞았어요. 지금은 1초에 ${s.n / 10}개씩 나와요.` : `지금 광자 하나는 ${num(s.E, 1)} eV예요. 2.3 eV를 쓰고 나면 얼마가 남는지 계산해 보세요.`),
          },
          {
            h: '빨간빛과 노란빛을 함께 비추면<br>전자가 나올까요?', p: '한 알에 1.8 eV인 빨간빛과 2.1 eV인 노란빛이에요. 전자를 떼어 내는 데는 2.3 eV가 들어요.',
            s: {E: 1.8, n: 100, W: NA}, b: {E: 1.8, n: 100}, show: [], lit: [], fix: 1, ui: {two: 2.1, off: 1}, after: {off: 0, wall: 1}, ask: ['나온다', '안 나온다'], ok: 1,
            yes: '맞았어요.<br>한 알씩 따로 모자라요', yp: '전자 하나는 광자 하나만 받아요. 두 알을 더한 3.9 eV를 받을 수는 없으니, 둘 다 아무리 밝아도 못 나와요.',
            why: ['둘을 더하면 3.9 eV지만, 전자 하나가 광자를 몇 개나 받을 수 있었는지 떠올려 보세요.', ''],
          },
          {
            h: '나오는 전자를 2배로 늘리려면<br>어느 빛을 밝게 해야 할까요?', p: '밝은 빨간빛과 약한 파란빛을 함께 비추고 있어요. 지금도 전자가 조금씩 나와요.',
            s: {E: 1.8, n: 60, W: NA}, b: {E: 1.8, n: 60}, show: [], lit: [], fix: 1, ui: {two: 2.8, wall: 1}, ask: ['빨간빛을 2배로', '파란빛을 2배로', '어느 쪽이든 된다'], ok: 1,
            yes: '맞았어요.<br>전자는 파란빛만 떼어 내요', yp: '빛마다 따로 따져야 해요. 빨간빛은 한 알이 1.8 eV라 하나도 못 떼어 내니, 아무리 밝게 해도 전자의 수가 늘지 않아요.',
            why: ['빨간빛 한 알은 1.8 eV예요. 이 빛이 떼어 낸 전자가 하나라도 있을까요?', '', '두 빛을 하나씩 따로 비춘다고 생각해 보세요. 어느 빛에서 전자가 나오나요?'],
          },
        ],
      },
    ],
    tick(m, e) {
      const q = m.mem, G = q.G, s = m.s;
      if (!G || !e) return;
      q.T = (q.T || 0) + e;
      if (m.ui.wave) { q.wt = (q.wt || 0) + e; return; }
      q.ac = (q.ac || 0) + (m.ui.off ? 0 : s.n / 10 * e);
      const n = floor((G.b1 - G.b0) / G.gap), from = lamps(m, G);
      while (q.ac >= 1) {
        q.ac--;
        let i, c = 0;
        do i = floor(random() * (n + 1)); while ((q.up[i] || q.ph.some(p => p.i === i)) && c++ < 14);
        const x = G.b0 + i * G.gap, o = from[from.length > 1 && random() < (from[1].E > s.W ? .25 : .5) ? 1 : 0];
        q.ph.push({i, x, x0: o.x, E: o.E, d: 0, L: hypot(x - o.x, G.ye - G.ly)});
      }
      q.ph = q.ph.filter(p => {
        p.d += (m.small ? 250 : 430) * e;
        if (p.d < p.L) return true;
        q.up[p.i] = {t: 0, E: p.E};
        return false;
      });
      for (const i in q.up) {
        const u = q.up[i], free = u.E >= s.W - 1e-9;
        u.t += e;
        if (free && u.t >= .3 && !u.gone) {
          u.gone = 1;
          const a = -PI * (.27 + .2 * random()), v = (m.small ? .55 : 1) * (46 + 300 * sqrt(max(0, u.E - s.W)));
          q.el.push({x: G.b0 + i * G.gap, y: G.ye - u.E * G.kE, vx: cos(a) * v, vy: sin(a) * v, v, t: 0});
        }
        if (u.t > (free ? 1.5 : .78)) delete q.up[i];
      }
      q.el = q.el.filter(p => { p.x += p.vx * e; p.y += p.vy * e; p.t += e; return p.x < m.w + 60 && p.y > -60 && p.t < 9; });
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, q = m.mem, G = q.G = geo(m), {kE, ye, ys, b0, b1, lx, ly, xr, gap} = G, fs = m.fs, r = small ? 5 : 8, t = q.T || 0, W0 = s.W, from = lamps(m, G);
      q.ph = q.ph || [];
      q.el = q.el || [];
      q.up = q.up || {};
      pen.fade(g, 0, 0, w, ys, '#fbf0cd', '#fffbee');
      /* 빛줄기 */
      if (!ui.off) for (const o of from) {
        const c = light.rgb(o.E), al = (.07 + .0023 * s.n) / from.length ** .5, k = g.createLinearGradient(0, ly, 0, ys);
        k.addColorStop(0, light.css(c, al * 2.2));
        k.addColorStop(1, light.css(c, al));
        pen.area(g, [[o.x - 14, ly], [o.x + 14, ly], [b1 + gap * .4, ys], [b0 - gap * .4, ys]], k);
      }
      /* 금속: 두께가 곧 떼어 내는 데 드는 에너지 */
      pen.fade(g, 0, ys, w, h - ys, '#c6d0d8', '#adbac4', '#93a2af');
      g.fillStyle = '#eef2f5';
      g.fillRect(0, ys, w, small ? 2 : 3);
      if (!small) pen.text(g, W0 === NA ? '금속(나트륨)' : '금속', 24, h - 12, 14, {al: 'left', halo: 0, c: '#36444f'});
      const n = floor((b1 - b0) / gap), stem = (x, H) => { pen.line(g, [[x, ye], [x, ye - H]], 'rgba(35,96,196,.28)', small ? 3 : 5); pen.ball(g, x, ye - H, r, C.blue); };
      /* 물결이라면: 끊임없이 오는 물결에서 에너지가 조금씩 쌓인다 (실제로는 일어나지 않는다) */
      if (ui.wave) {
        const T = q.wt || 0, P = s.n / 100, wait = M.waveTheory([{I: P, on: true}], W0).delay, c = light.css(light.rgb(s.E).map(v => round(v * .86)), .8);
        for (let j = 0; j < 6; j++) {
          const x = mix(b0, b1, (j + .5) / 6), a = atan2(ys - ly, x - lx), L = hypot(x - lx, ys - ly);
          pen.line(g, Array.from({length: 81}, (_, i) => { const u = L * i / 80, d = sin(u / (small ? 9 : 14) - T * 9) * (small ? 3 : 5) * min(1, u / 40); return [lx + cos(a) * u - sin(a) * d, ly + sin(a) * u + cos(a) * d]; }), c, small ? 1.8 : 2.6);
        }
        for (let i = 0; i <= n; i++) {
          const x = b0 + i * gap, z = (T + i * .618 % 1 * .8) % (wait + 1.5) - wait;
          if (z < 0) stem(x, M.waveStored(P, z + wait) * kE);
          else { g.save(); g.globalAlpha = clamp(1.4 - z, 0, 1); pen.ball(g, x + z * 26, ys - r - z * (small ? 70 : 120), r, C.blue); g.restore(); }
        }
        pen.chip(g, '물결이기만 하다면 이래야 해요', small ? w / 2 : (b0 + b1) / 2, ys - (small ? 22 : 30), fs, {c: C.red, W: w});
      } else for (let i = -floor(b0 / gap); b0 + i * gap < w + 10; i++) {
        /* 전자: 광자를 받으면 떠오르고, 모자라면 도로 떨어진다 */
        const x = b0 + i * gap, u = q.up[i];
        if (!u) { pen.ball(g, x + sin(t * 5 + i * 1.9) * 1.1, ye + cos(t * 4.3 + i * 2.7) * 1.1, r, C.blue, i >= 0 && i <= n ? 1 : .5); continue; }
        const free = u.E >= W0 - 1e-9, k = min(1, u.t / .3), up = 1 - (1 - k) ** 2, H = u.E * kE;
        if (!free) stem(x, H * (u.t < .3 ? up : max(0, 1 - ((u.t - .3) / .45) ** 2)));
        else if (!u.gone) stem(x, H * up);
        else if (u.t > 1.1) pen.ball(g, x, ye, r, C.blue, min(1, (u.t - 1.1) / .4));
        else { g.beginPath(); g.arc(x, ye, r - 1, 0, 7); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.6; g.stroke(); }
      }
      if (!ui.wave) {
        for (const p of q.ph) {
          const f = p.d / p.L;
          if (p.d > (small ? 12 : 20)) light.packet(g, mix(p.x0, p.x, f), mix(ly, ye, f), atan2(ye - ly, p.x - p.x0), p.E, t, small);
        }
        for (const p of q.el) {
          const L = p.v * (small ? .13 : .17), a = clamp((p.y - m.A.y0 * .62) / 34, 0, 1);
          if (!a) continue;
          g.save();
          g.globalAlpha = a;
          pen.line(g, [[p.x, p.y], [p.x - p.vx / p.v * L, p.y - p.vy / p.v * L]], 'rgba(35,96,196,.34)', r * 1.2);
          pen.ball(g, p.x, p.y, r, C.blue);
          g.restore();
        }
      }
      from.forEach((o, i) => {
        light.lamp(g, o.x, ly, PI / 2, ui.off ? '#9aa6b0' : light.css(light.rgb(o.E)), small ? .62 : 1);
        if (ui.two) pen.chip(g, `${small ? '' : light.name(o.E) + ' '}${num(o.E, 1)} eV`, o.x + (i ? 1 : -1) * (small ? 24 : 42), ly - (small ? 14 : 24), small ? 13 : 15, {al: i ? 'left' : 'right', c: light.dark(o.E), W: w});
        else if (!small) pen.chip(g, ui.off ? '빨간빛 100 %' : `${light.name(s.E)}${s.E >= 3.1 ? ' (눈에 안 보여요)' : ''} ${num(s.n)} %`, o.x + 44, ly - 24, 15, {al: 'left', c: light.dark(s.E), W: w});
      });
      /* 에너지 막대: 전자가 있는 바닥에서 잰 높이 */
      const bw = small ? 14 : 26, top = ye - s.E * kE, over = s.E > W0 + .04, side = ui.wall && s.E < W0 + .5;
      if (ui.bar) {
        pen.box(g, xr - 3, top - 3, bw + 6, ye - top + 6, 5, '#fff');
        pen.box(g, xr, top, bw, ye - top, 3, light.css(light.rgb(s.E)));
        if (ui.rest && over) { pen.box(g, xr, top, bw, ys - top, 3, C.blue); pen.line(g, [[xr - 3, ys], [xr + bw + 3, ys]], '#fff', 2.5); }
        pen.chip(g, ui.rest && over ? `${num(rest(s), 1)} eV 남음` : `한 알 ${num(s.E, 1)} eV`, side ? xr - 8 : xr + bw / 2, side ? (top + ye) / 2 : top - (small ? 14 : 20), small ? 13 : 15, {al: side ? 'right' : 'center', c: ui.rest && over ? C.blue : light.dark(s.E), W: w});
      }
      if (ui.wall) {
        const x = xr + bw + (small ? 10 : 20), y = (ys + ye) / 2;
        pen.span(g, x, ys + 2, x, ye - 1, '#fff', small ? 6 : 8, small ? 5 : 8);
        pen.span(g, x, ys + 2, x, ye - 1, '#2f3d49', small ? 2.4 : 3.2, small ? 4 : 7);
        pen.text(g, `${num(W0, 1)} eV`, x + (small ? 8 : 14), y - (small ? 0 : 8), small ? 13 : 16, {al: 'left', w: 600, halo: 4, hc: 'rgba(255,255,255,.85)'});
        if (!small) pen.text(g, '떼어 내는 값', x + 14, y + 13, 14, {al: 'left', halo: 4, hc: 'rgba(255,255,255,.85)'});
      }
    },
  };

  /* ── 2. 검전기: 아연판을 얹고 빛을 켠 뒤 4초를 되풀이해서 본다 ── */
  const SEC = 4, WAIT = 1.6, EV = [3.1, 4.9], Q0 = [-1, 0, .2], SIGN = ['(−)', '중성', '(+)'], UV = '#6c4fb0', SCOPE = '#a35a12';
  const beam = s => ({r: EV[s.L] / ZN, I: s.n / 100, on: true}), charge = (s, t) => M.scopeCharge(Q0[s.q], beam(s), t), angle = (s, t) => M.leafAngle(charge(s, t)), turn = s => angle(s, SEC) - angle(s, 0);
  const lay = m => {
    const {w, h, A, small} = m, y0 = A.y0 + (small ? 14 : 0), k = min((h - y0 - 10) / 322, (w - A.x0) / 470), cx = A.x0 + (w - A.x0) * (small ? .4 : .42);
    return {k, cx, X: x => cx + x * k, Y: y => y0 + y * k};
  };
  const scope = {
    k: '검전기', nick: '검전기', s: {L: 0, n: 100, q: 0}, b: {L: 0, n: 100, q: 0}, act: 'L', cols: '1fr 1fr 1fr 1.15fr',
    n: {
      L: {i: 1, at: [0, 0], n: '비추는 등', opts: ['형광등', '자외선등'], c: UV},
      n: {i: 1, at: [0, 1], n: '빛의 밝기', u: '%', min: 10, max: 100, step: 10, c: GOLD, t: GOLDT},
      hf: {at: [1, 0], n: s => (s.L ? '광자 하나의 에너지' : '가장 센 광자의 에너지'), u: 'eV', d: 1, plain: 1, c: UV, f: s => EV[s.L], e: s => (s.L ? '4.3 eV보다 커요' : '4.3 eV보다 작아요')},
      N: {at: [2, 0], n: '1초에 빠져나가는 전자', u: '개', plain: 1, c: C.blue, f: s => (M.one(beam(s), ZN).rate * 10), e: s => (s.L ? '광자 하나에 전자 하나' : '아연은 4.3 eV가 들어요')},
      q: {i: 1, at: [2, 1], n: '검전기의 처음 전하', opts: SIGN, c: SCOPE},
      a: {at: [3, .5], n: '4초 뒤 금속박의 각', fmt: v => num(v) + '°', c: C.plum, f: s => angle(s, SEC), hi: () => 42, tag: s => (abs(turn(s)) < .5 ? '그대로' : turn(s) > 0 ? '벌어짐' : '오므라듦'), e: s => `처음에는 ${num(angle(s, 0))}°`},
    },
    l: [['L', 'hf'], ['hf', 'N'], ['n', 'N'], ['N', 'a', '전하가 바뀌어요'], ['q', 'a']],
    claim({s}) {
      const d = turn(s);
      if (!s.L) return '형광등은 아무리 밝아도<br>금속박을 못 움직여요';
      return d < -.5 ? '음전하를 잃어서<br>금속박이 오므라들어요' : '(+)끼리 서로 밀어서<br>금속박이 벌어져요';
    },
    enter(m) { m.mem.ck = 0; m.mem.key = ''; },
    steps: [
      {
        k: '예상', h: '밝은 형광등을 비추면<br>벌어진 금속박이 오므라들까요?', p: '전자를 잔뜩 묻혀서 금속박 두 장이 벌어져 있어요. 위에 얹은 판은 아연이에요.',
        s: {L: 0, n: 100, q: 0}, show: [], ui: {off: 1}, ask: ['오므라든다', '그대로다'], ok: 1,
        a: {
          h: '그대로예요. 약한 자외선등에는<br>바로 오므라들어요', show: ['a'], ui: {}, try: [['밝은 형광등', {L: 0, n: 100}], ['약한 자외선등', {L: 1, n: 40}]],
          p: ['밝으면 전자를 떼어 낼 것 같지만 아니에요. 두 등을 번갈아 비춰 보세요.', '맞아요. 두 등을 번갈아 비춰 보세요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '한 알', h: '아연은 4.3 eV짜리<br>광자가 와야 전자를 놓아줘요', p: '형광등 빛은 가장 센 알갱이도 3.1 eV예요. 자외선은 한 알이 4.9 eV라서, 약해도 전자가 하나씩 빠져나가요.',
        s: {L: 1, n: 40, q: 0}, show: ['hf', 'N'], lit: ['L', 'hf', 'n', 'N'], ui: {},
      },
      {
        k: '금속박', h: '전자가 줄면<br>서로 미는 힘이 약해져요', p: '금속박 두 장에 모인 전자끼리 밀어서 벌어져 있던 거예요. 전자가 빠져나가면 미는 힘이 줄어 오므라들어요.',
        s: {L: 1, n: 80, q: 0}, lit: ['N', 'q', 'a'], ui: {},
      },
      {
        k: '중성', h: '중성이던 금속박은<br>거꾸로 벌어져요', p: '전자를 잃으면 (+)가 남아서, 이번에는 (+)끼리 밀어요. (+)가 커지면 나온 전자를 도로 끌어당겨서 어느 만큼에서 멈춰요.',
        s: {L: 1, n: 80, q: 1}, b: {L: 1, n: 80}, act: 'q', ui: {},
      },
      {k: '바꿔 보기', free: 1, h: m => scope.claim(m), p: '등과 밝기, 처음 전하를 바꿔 보세요. 장면은 빛을 켠 뒤 4초를 되풀이해요.', s: {L: 1, n: 60, q: 0}, ui: {}},
      {
        k: '문제', tasks: [
          {
            h: '4초 만에 금속박의 각을<br>20°보다 작게 만들어 보세요', p: '지금은 전자가 많아서 38°로 벌어져 있어요. 등과 밝기를 고르고 확인을 눌러 보세요.',
            s: {L: 0, n: 40, q: 0}, show: ['hf'], fix: ['q'], ui: {off: 1}, btn: '확인', throw: m => { m.ui.off = 0; m.mem.ck = 0; m.mem.once = 1; return SEC + .4; }, ok: m => angle(m.s, SEC) < 20,
            yes: '성공했어요', yp: m => `자외선이 전자를 떼어 내서 4초 뒤 ${num(angle(m.s, SEC))}°가 됐어요. 자외선은 밝을수록 전자를 더 빨리 떼어 내요.`,
            no: m => (m.s.L ? `${num(angle(m.s, SEC))}°까지 오므라들었어요. 1초에 빠져나가는 전자를 더 늘려 보세요.` : '형광등으로는 전자가 하나도 안 나와요. 한 알의 에너지가 4.3 eV보다 큰 빛을 찾아보세요.'),
          },
          {
            h: '(+)로 대전된 검전기에<br>자외선을 비추면 어떻게 될까요?', p: '처음에는 금속박이 조금 벌어져 있어요.',
            s: {L: 1, n: 80, q: 2}, b: {L: 1, n: 80, q: 2}, show: [], fix: 1, ui: {off: 1}, after: {off: 0}, then: m => { m.mem.ck = 0; }, ask: ['오므라든다', '그대로다', '더 벌어진다'], ok: 2,
            yes: '맞았어요. 더 벌어져요', yp: '빛은 언제나 전자를 떼어 내요. (+)인 검전기가 전자를 잃으면 (+)가 더 커져서 금속박이 더 벌어져요.',
            why: ['(−)로 대전되어 있을 때의 이야기예요. (+)인 검전기에서 전자가 빠져나가면 전하가 어떻게 될까요?', '자외선은 아연에서 전자를 떼어 낼 수 있어요.', ''],
          },
        ],
      },
    ],
    tick(m, e) {
      const q = m.mem, key = `${m.s.L}${m.s.n}${m.s.q}`;
      q.T = (q.T || 0) + e;
      if (q.key !== key) { q.key = key; q.ck = 0; q.ph = []; q.el = []; }
      if (m.ui.off) { q.ck = 0; return; }
      const t0 = q.ck;
      q.ck += e;
      if (q.ck > SEC + WAIT && !m.task) { q.ck = 0; q.ph = []; }
      q.ph = q.ph || [];
      q.el = q.el || [];
      q.ac = (q.ac || 0) + (q.ck < SEC ? m.s.n / 10 * e : 0);
      while (q.ac >= 1) { q.ac--; q.ph.push({t: 0, z: random() * 2 - 1, E: m.s.L ? EV[1] : [1.9, 2.1, 2.35, 2.75, 3.1][floor(random() * 5)]}); }
      const more = charge(m.s, q.ck) - charge(m.s, t0) > 1e-9;
      q.ph = q.ph.filter(p => {
        p.t += e / .55;
        if (p.t < 1) return true;
        if (p.E > ZN && more) q.el.push({z: p.z, t: 0, a: -PI * (.62 + random() * .24)});
        return false;
      });
      q.el = q.el.filter(p => (p.t += e) < 1.6);
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, q = m.mem, {k, X, Y} = lay(m), T = q.T || 0, ck = min(q.ck || 0, SEC), Q = charge(s, ck), a = M.leafAngle(Q) * PI / 180, fs = m.fs, r = small ? 5 : 8, sc = small ? .8 : 1;
      pen.fade(g, 0, 0, w, h, '#f8ecc6', '#fffbee');
      const lx = X(168), ly = Y(20), tx = X(18), ty = Y(82), dir = atan2(ty - ly, tx - lx), c = s.L ? light.rgb(4.9) : [250, 226, 130];
      if (!ui.off) pen.area(g, [[lx - 9 * k, ly + 12 * k], [lx + 9 * k, ly - 6 * k], [X(74), Y(84)], [X(-68), Y(84)]], light.css(c, .12 + .0035 * s.n));
      /* 유리병과 마개 */
      g.beginPath();
      g.moveTo(X(-19), Y(140));
      g.lineTo(X(-19), Y(172));
      g.bezierCurveTo(X(-112), Y(192), X(-104), Y(316), X(-52), Y(316));
      g.lineTo(X(52), Y(316));
      g.bezierCurveTo(X(104), Y(316), X(112), Y(192), X(19), Y(172));
      g.lineTo(X(19), Y(140));
      g.fillStyle = 'rgba(214,231,240,.6)';
      g.fill();
      g.strokeStyle = '#8fa6b5';
      g.lineWidth = small ? 2 : 3;
      g.lineJoin = 'round';
      g.stroke();
      pen.line(g, [[X(-74), Y(226)], [X(-80), Y(262)]], 'rgba(255,255,255,.9)', small ? 3 : 6);
      pen.box(g, X(-22), Y(128), 44 * k, 24 * k, 5, '#c58a56');
      /* 막대, 금속박, 아연판 */
      const mx = '#8996a1', top = Y(218), L = 78 * k, tip = z => [X(0) + z * sin(a) * L, top + cos(a) * L];
      pen.line(g, [[X(0), Y(92)], [X(0), top]], mx, 9 * k);
      for (const z of [-1, 1]) pen.line(g, [[X(0) + z * 2, top], tip(z)], '#d2a520', 7 * k);
      pen.box(g, X(-82), Y(82), 164 * k, 13 * k, 4 * k, '#9eabb5');
      pen.box(g, X(-82), Y(82), 164 * k, 4 * k, 3 * k, '#d7dee3');
      /* 남아 있는 전하 */
      const no = round(abs(Q) * 14), plus = Q > 0, spots = [[-62, 88], [-26, 88], [26, 88], [62, 88], [0, 118], [0, 196]];
      for (const z of [.95, .7, .45, .2]) for (const y of [-1, 1]) spots.push(['leaf', z, y]);
      const order = [6, 7, 1, 8, 9, 2, 10, 11, 0, 5, 12, 13, 3, 4];
      for (const i of order.slice(0, no)) {
        const p = spots[i], [x, y] = p[0] === 'leaf' ? [X(0) + p[2] * (sin(a) * L * p[1] + (small ? 6 : 11)), top + cos(a) * L * p[1]] : [X(p[0]), Y(p[1])];
        pen.dot(g, x, y, r, '#fff');
        pen.dot(g, x, y, r - 1.4, plus ? C.red : C.blue);
        const u = r * .48;
        pen.line(g, [[x - u, y], [x + u, y]], '#fff', small ? 1.5 : 2.2);
        if (plus) pen.line(g, [[x, y - u], [x, y + u]], '#fff', small ? 1.5 : 2.2);
      }
      for (const p of q.ph || []) { const px = X(18 + p.z * 58), x0 = lx + (px - tx) * .1; light.packet(g, mix(x0, px, p.t), mix(ly, Y(80), p.t), atan2(Y(80) - ly, px - x0), p.E, T, small); }
      for (const p of q.el || []) {
        const v = (small ? 110 : 190) * p.t, x = X(18 + p.z * 58) + cos(p.a) * v, y = Y(76) + sin(p.a) * v, al = clamp(min(1.6 - p.t, (y - m.A.y0 * .6) / 30), 0, 1);
        if (al) { pen.line(g, [[x, y], [x - cos(p.a) * 18 * sc, y - sin(p.a) * 18 * sc]], `rgba(35,96,196,${.34 * al})`, r * 1.2); pen.ball(g, x, y, r, C.blue, al); }
      }
      light.lamp(g, lx, ly, dir, ui.off ? '#9aa6b0' : light.css(c), small ? .62 : 1);
      pen.chip(g, ui.off ? '꺼짐' : `${s.L ? '자외선등' : '형광등'} ${num(s.n)} %`, X(190), Y(64), fs, {al: 'left', c: s.L && !ui.off ? UV : GOLDT, W: w});
      pen.text(g, '아연판', X(-92), Y(88), fs, {al: 'right'});
      pen.text(g, '금속박', X(-112), Y(268), fs, {al: 'right'});
      if (!ui.off) {
        const x = X(132), y = Y(232), W = small ? 104 : 158;
        pen.text(g, '빛을 켠 뒤', x, y, small ? 13 : 15, {al: 'left', c: C.soft});
        pen.text(g, `${num(ck, 1)}초`, x, y + (small ? 20 : 27), small ? 18 : 24, {al: 'left', w: 600});
        pen.box(g, x, y + (small ? 34 : 46), W, small ? 5 : 7, 4, 'rgba(120,140,155,.28)');
        pen.box(g, x, y + (small ? 34 : 46), W * ck / SEC, small ? 5 : 7, 4, C.ink);
      }
    },
  };

  Flow.add('III2-02', {parts: [metal, scope]});
})();
