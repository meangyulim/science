/* A1-02 돌림힘과 평형: 문 밀기(위에서 본 모습), 두 사람이 나눠 드는 막대, 우물의 축바퀴. 계산은 A1-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.A1_02;
  const {min, max, abs, round, floor, PI, sin, cos, asin, hypot, atan2, sqrt, exp} = Math, RAD = PI / 180;
  const FORCE = C.orange, FORCET = C.orangeT, ARM = C.green, TURN = C.plum, INK = '#3a4a58', GREY = '#76838f';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  /* k 가 처음 불린 뒤로 지난 시간. 답을 맞힌 뒤나 값을 바꾼 뒤에 처음부터 보여 줄 때 쓴다 */
  const since = (m, k) => { const z = m.mem; if (z[k] == null || z[k] > m.t) z[k] = m.t; return m.t - z[k]; };
  /* 비기는 힘보다 조금 약하게(1초), 세게(2초), 다시 약하게(1초) 받칠 때 막대가 내려갔다가 제자리에 서는 정도. 가속도가 일정한 운동 */
  const sag = z => (z <= 0 || z >= 4 ? 0 : z < 1 ? z * z / 2 : z < 3 ? .5 + (z - 1) - (z - 1) ** 2 / 2 : (4 - z) ** 2 / 2);
  const at = (g, x, y, a, s, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const curl = (g, x, y, r, a0, a1, c, w) => {
    /* 휘어진 화살표: a0 에서 a1 로 (캔버스 각) */
    const d = a1 > a0 ? 1 : -1, e = a1 - d * min(abs(a1 - a0) * .5, w * 2.2 / r);
    g.beginPath();
    g.arc(x, y, r, a0, e, d < 0);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.stroke();
    const p = [x + cos(a1) * r, y + sin(a1) * r], q = [x + cos(e) * r, y + sin(e) * r], n = [cos(e), sin(e)];
    pen.area(g, [p, [q[0] + n[0] * w * 1.7, q[1] + n[1] * w * 1.7], [q[0] - n[0] * w * 1.7, q[1] - n[1] * w * 1.7]], c);
  };

  /* ── 1. 문 밀기 ── */
  const DOOR = 1, PUSH = 1.5, INERTIA = 25.8;   // 18 N·m 로 1.5초 밀면 45° 열리는 문
  const T1 = s => M.torque(s.r, s.F, s.th), D1 = s => M.arm(s.r, s.th);
  const wide1 = s => min(100, M.swing(T1(s), INERTIA, PUSH) / RAD);
  const geo1 = m => {
    const {w, h, A, small} = m, y0 = small ? 6 : A.y0 - 4, k = min((h - y0) * .68, (w - A.x0) * .56), x = A.x0 + (w - A.x0) * (small ? .2 : .2), y = h - (small ? 62 : 112);
    return {k, x, y, a: small ? 1.9 : 3.6, wall: small ? 13 : 24};
  };
  const planks = (g, w, h, m, G) => {
    /* 위: 밖(돌바닥), 아래: 방 안(마루) */
    const {small} = m, y = G.y;
    g.fillStyle = '#eef1ee';
    g.fillRect(0, 0, w, y);
    const c = small ? 34 : 64;
    for (let j = 0, v = y - c; v > -c; v -= c, j++) for (let i = -1; i * c * 1.6 < w + c; i++) pen.box(g, i * c * 1.6 + (j % 2 ? c * .8 : 0) + 1.5, v + 1.5, c * 1.6 - 3, c - 3, 5, (i * 7 + j * 5) % 3 ? '#f6f8f5' : '#f1f4f0');
    g.fillStyle = '#efd9b4';
    g.fillRect(0, y, w, h - y);
    const p = small ? 15 : 27;
    for (let v = y + p, j = 0; v < h + p; v += p, j++) {
      pen.line(g, [[0, v], [w, v]], 'rgba(150,105,55,.22)', 1.4);
      for (let i = 0; i * 190 < w + 200; i++) { const X = i * 190 + (j % 3) * 63; pen.line(g, [[X, v - p], [X, v]], 'rgba(150,105,55,.2)', 1.4); }
    }
  };
  const hand1 = (g, x, y, a, z) => at(g, x, y, a, z, () => {
    /* 오른쪽(+x)으로 미는 손: 소매와 손등 */
    pen.line(g, [[-150, 0], [-52, 0]], 'rgba(70,50,30,.13)', 40);
    pen.line(g, [[-150, -3], [-56, -3]], '#3f78b5', 36);
    pen.box(g, -62, -23, 14, 40, 5, '#dbe8f5');
    pen.box(g, -50, -19, 36, 32, 13, '#f0c7a0');
    for (let i = 0; i < 4; i++) pen.line(g, [[-20, -15 + i * 8.2], [-6, -15 + i * 8.2]], '#f0c7a0', 8.2);
    for (let i = 1; i < 4; i++) pen.line(g, [[-20, -19 + i * 8.2], [-6, -19 + i * 8.2]], 'rgba(170,110,70,.35)', 1.2);
    pen.line(g, [[-40, 13], [-20, 19]], '#eabd94', 9);
  });
  const leaf = (g, G, a, c, edge) => at(g, G.x, G.y, -a * RAD, 1, () => {
    const t = G.wall * .62;
    pen.box(g, 0, -t / 2, G.k * DOOR, t, 3, c);
    if (!edge) {
      pen.box(g, 0, -t / 2, G.k * DOOR, t * .3, 3, 'rgba(255,255,255,.3)');
      for (const z of [-1, 1]) { pen.line(g, [[G.k * .93, z * t / 2], [G.k * .93, z * t]], '#6b7680', t * .3); pen.line(g, [[G.k * .93, z * t], [G.k * .84, z * t]], '#8894a0', t * .3); }
    }
  });
  const door = {
    k: '돌리기', nick: '문 밀기',
    s: {r: .9, th: 90, F: 20}, b: {r: .9, th: 90, F: 20}, act: 'r', cols: '1.1fr 1fr 1.3fr',
    n: {
      r: {i: 1, at: [0, 0], n: '경첩에서 미는 곳까지', u: 'm', d: 1, min: .1, max: .9, step: .1, x0: 0, c: INK},
      th: {i: 1, at: [0, 1], n: '문과 힘이 이루는 각', u: '°', min: 0, max: 90, step: 5, c: C.blue},
      d: {at: [1, 0], n: '팔 길이', u: 'm', d: 2, c: ARM, f: D1, e: s => `${num(s.r, 1)} m × sin ${tint(C.blue, num(s.th) + '°')}`, lo: () => 0, hi: () => 1},
      F: {i: 1, at: [1, 1], n: '미는 힘', u: 'N', min: 5, max: 40, step: 5, x0: 0, c: FORCE, t: FORCET},
      T: {at: [2, .5], n: '문을 돌리는 효과, 돌림힘', u: 'N·m', c: TURN, f: T1, fmt: x => trim(x, 1), e: s => `${tint(FORCET, num(s.F) + ' N')} × ${tint(ARM, num(D1(s), 2) + ' m')}`, lo: () => 0},
    },
    l: [['r', 'd', '멀수록 길어요'], ['th', 'd'], ['d', 'T', '길수록 크게 돌려요'], ['F', 'T']],
    claim(m) {
      const {s, b} = m, k = T1(s) / T1(b);
      if (T1(s) < .05) return '문과 나란히 밀면<br>전혀 돌지 않아요';
      return abs(k - 1) < .005 ? '손잡이를 수직으로 밀면<br>18 N·m로 돌아가요' : `돌림힘이 ${times(k)}라서<br>문이 ${num(wide1(s))}° 열려요`;
    },
    steps: [
      {
        k: '예상', h: '손잡이 말고 경첩 가까이를 밀면<br>문은 얼마나 열릴까요?', p: '문을 위에서 내려다본 모습이에요. 같은 힘으로 같은 시간 동안 밀어요. 회색은 손잡이 자리를 밀었을 때예요.',
        s: {r: .3, th: 90, F: 20}, show: [], fix: 1, ui: {wait: 1, ghost: 1}, ask: ['똑같이 열린다', '덜 열린다', '더 열린다'], ok: 1,
        a: {h: '3분의 1만 열려요', p: ['힘은 20 N으로 똑같은데 문은 덜 돌아갔어요. 무엇이 달랐을까요?', '맞아요. 힘은 20 N으로 똑같은데 문은 덜 돌아갔어요. 무엇이 달랐을까요?', '경첩 가까이를 밀면 손은 조금만 움직이지만 문이 잘 돌지 않아요. 무엇이 달랐을까요?'], show: ['T'], ui: {ghost: 1}},
        go: '왜 그럴까요?',
      },
      {
        k: '거리', h: '3배 멀리서 밀면<br>3배 세게 돌아가요', p: '문을 돌리는 효과는 힘과 거리를 곱한 값이에요. 이것이 <b>돌림힘</b>이고 단위는 N·m예요. 문 손잡이를 경첩에서 가장 먼 쪽에 다는 까닭이에요.',
        s: {r: .9, th: 90, F: 20}, b: {r: .3}, fix: ['th', 'F'], ui: {ghost: 1, arm: 1},
      },
      {
        k: '비스듬히', h: '비스듬히 밀면<br>절반만 돌아가요', p: '힘이 향하는 선을 길게 그어 보세요. 경첩에서 그 선까지 곧게 잰 거리가 <b>팔 길이</b>예요. 손은 0.9 m 자리에 있어도 팔 길이는 0.45 m예요.',
        s: {r: .9, th: 30, F: 20}, act: 'th', fix: ['r', 'F'], ui: {ghost: 1, arm: 1, line: 1},
      },
      {
        k: '수직인 몫', h: '문에 수직인 몫만<br>문을 돌려요', p: '20 N 가운데 문에 수직인 몫은 10 N이에요. 10 N × 0.9 m = 9 N·m, 팔 길이로 구한 값과 같아요. 나란한 몫은 경첩을 잡아당길 뿐이에요.',
        s: {r: .9, th: 30, F: 20}, act: 'th', fix: 1, ui: {part: 1},
      },
      {
        k: '나란히', h: '문과 나란히 밀면<br>아무리 세도 돌지 않아요', p: '힘이 향하는 선이 경첩을 지나가요. 팔 길이가 0이라 40 N으로 밀어도 돌림힘은 0이에요.',
        s: {r: .9, th: 0, F: 40}, act: 'th', fix: ['r', 'th'], ui: {arm: 1, line: 1, flat: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => door.claim(m), p: '손을 끌어 미는 자리를 바꾸고, 화살표 끝을 돌려 보세요. 문은 1.5초 동안 밀어요. <b>돌림힘 = 힘 × 팔 길이 = rF sin θ</b>', ui: {ghost: 1, arm: 1, line: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '이렇게 밀 때<br>돌림힘은 얼마일까요?', p: '경첩에서 0.5 m 떨어진 곳을 40 N으로, 문과 30°를 이루게 밀어요. sin 30° = 0.5, cos 30°는 약 0.87이에요.',
            s: {r: .5, th: 30, F: 40}, b: {r: .5, th: 30, F: 40}, act: 'th', show: [], fix: 1, ui: {still: 1, mark: 1}, after: {arm: 1, line: 1, still: 0, mark: 0}, ask: ['10 N·m', '약 17.3 N·m', '20 N·m'], ok: 0,
            yes: '맞았어요. 10 N·m예요', yp: '팔 길이는 0.5 × 0.5 = 0.25 m이고, 40 N × 0.25 m = 10 N·m예요.',
            why: ['', '문과 나란한 몫을 곱한 값이에요. 그 몫은 문을 돌리지 못해요.', '0.5 m는 손을 댄 자리까지의 거리예요. 힘이 향하는 선까지 곧게 재면 얼마일까요?'],
          },
          {
            h: '9 N·m로 돌아가게<br>미는 자리를 정해 보세요', p: '30 N으로 밀고, 문과 이루는 각은 30°로 정해져 있어요. 손을 끌어 옮겨 보세요.',
            s: {r: .3, th: 30, F: 30}, b: {r: .3, th: 30, F: 30}, show: [], fix: ['th', 'F'], ui: {still: 1, mark: 1, k: 2}, btn: '밀어 보기', throw: () => 1.9, after: {arm: 1, line: 1, still: 0, k: 0, mark: 0},
            ok: m => abs(T1(m.s) - 9) < .1, yes: '맞았어요. 0.6 m 자리예요', yp: '30 N의 수직인 몫은 15 N이에요. 15 N × 0.6 m = 9 N·m예요.',
            no: ({s}) => `${trim(T1(s), 2)} N·m였어요. ${T1(s) < 9 ? '경첩에서 더 멀리' : '경첩에 더 가까이'} 밀어 보세요.`,
          },
          {
            h: '물고기가 낚싯대를 돌리는<br>팔 길이는 얼마일까요?', p: '길이 2 m인 낚싯대를 60°로 세웠어요. 물고기의 무게는 똑바로 아래를 향해요.',
            s: {r: .9, th: 90, F: 20}, show: [], lit: [], fix: 1, keep: 1, ui: {rod: 1}, after: {rod: 2}, ask: ['2 m', '1 m', '약 1.7 m'], ok: 1,
            yes: '맞았어요. 1 m예요', yp: '아래로 향하는 힘의 선까지 곧게 재면 옆으로 잰 거리예요. 2 m × cos 60° = 1 m예요. 낚싯대를 눕힐수록 팔 길이가 길어져서 더 무겁게 느껴져요.',
            why: ['손에서 힘이 걸린 곳까지의 거리예요. 팔 길이는 힘이 향하는 선까지 재야 해요.', '', '낚싯대 끝의 높이예요. 힘은 아래로 향하는데 위아래로 잰 거리일까요?'],
          },
        ],
      },
    ],
    knobs(m) {
      const {ui, s} = m;
      if (!ui.k) return [];
      const G = geo1(m), a = (m.mem.a || 0) * RAD, x = G.x + cos(a) * s.r * G.k, y = G.y - sin(a) * s.r * G.k, z = a + s.th * RAD, L = s.F * G.a + (m.small ? 12 : 22);
      return [{id: 'r', x: x + sin(a) * 0, y, r: m.small ? 30 : 40}, ...(ui.k === 1 ? [{id: 'th', x: x + cos(z) * L, y: y - sin(z) * L, r: 34}] : [])];
    },
    grab(m) { m.mem.z = null; m.mem.a = 0; },
    drop(m) { m.mem.z = null; },
    pull(m, id, x, y) {
      const G = geo1(m), {s} = m;
      if (id === 'r') m.set({r: clamp(round((x - G.x) / G.k * 10) / 10, .1, .9)}, 'r');
      else m.set({th: clamp(round(atan2(G.y - y, x - G.x - s.r * G.k) / RAD / 5) * 5, 0, 90)}, 'th');
    },
    touch(m) { m.mem.z = null; },
    enter(m) { m.mem = {p: 0, a: 0, b: 0, z: null, lead: null}; },
    /* 한 바퀴: 재거나 나누어 보는 시간(lead) → 1.5초 밀기 → 머물기 → 천천히 닫기 */
    tick(m, e) {
      const q = m.mem, {ui, s} = m, go = ui.wait === 0 && ui.k === 2, off = !go && ((ui.wait && !ui.arm) || ui.still || m.hold), zero = !!ui.flat;
      const lead = still || go || off ? .5 : zero ? 3.4 : ui.arm && ui.line && !ui.k ? 2.6 : ui.part ? 1.9 : .5, end = lead + PUSH + (zero ? 3 : 2.9);
      if (off) q.z = null;
      else if (q.z != null && q.lead != null && q.lead !== lead) q.z -= lead - q.lead;
      q.lead = off ? null : lead;
      const all = since(m, 'z');
      q.p = off ? 0 : still ? PUSH + 1 : go ? min(all, PUSH + .3) : all % (end + .9);
      q.end = end;
      const t = clamp(q.p - lead, 0, PUSH), shut = still || go ? 1 : 1 - ease((q.p - end) / .8), f = S => min(100, M.swing(T1(S), INERTIA, t) / RAD) * shut;
      q.a = f(s);
      q.b = f({...s, ...m.b});
      /* 손과 힘은 문이 닫히는 동안 물러난다 */
      q.on = off || still || go ? 1 : q.p > end ? 1 - clamp((q.p - end) / .25, 0, 1) : all > end + .9 ? clamp(q.p / .3, 0, 1) : 1;
      /* 예상: 손이 손잡이 자리에서 경첩 가까이로 옮겨 간다. 나란히: 힘의 선이 돌아 경첩을 지난다 */
      q.r = ui.wait && ui.ghost && !still ? key(m.t, [[0, .9], [.9, .9], [2.5, s.r], [7.2, s.r], [8.2, .9]]) : null;
      q.th = zero && !still && !off ? key(q.p, [[0, 30], [.7, 30], [2.3, 0], [end, 0], [end + .9, 30]]) : null;
    },
    draw(g, w, h, m) {
      const {ui, small, mem} = m, fs = m.fs;
      if (ui.rod) return rod(g, w, h, m);
      const s = mem.r != null ? {...m.s, r: mem.r} : mem.th != null ? {...m.s, th: mem.th} : m.s, G = geo1(m), {x, y, k, wall} = G, a = (mem.a || 0) * RAD, aw = small ? 5 : 8;
      /* 재는 차례: 힘이 향하는 선이 길어지고(ln), 경첩에서 잰 선분이 손 자리에서 수직인 곳까지 옮겨 간다(ms). 나누는 차례는 dn */
      const p = mem.p || 0, slow = !still && (mem.lead || 0) > 1 && !ui.part, back = 1 - ease((p - (mem.end || 99)) / .5), ln = slow ? ease(p / .7) * back : 1, ms = slow && mem.th == null ? ease((p - .8) / 1.3) : 1, dn = ui.part && !still ? ease((p - .4) / 1.1) * back : 1;
      const moved = mem.r != null && min(abs(s.r - m.s.r), abs(s.r - .9)) > .004 ? 1 : 0, on = mem.on ?? 1, wake = mem.th != null ? ease((p - 2.4) / .9) : slow && p < mem.lead ? 0 : 1;
      planks(g, w, h, m, G);
      /* 벽과 문틀 */
      const W = (x0, x1) => { pen.box(g, x0, y - wall / 2, x1 - x0, wall, 2, '#aab4bd'); pen.box(g, x0, y - wall / 2, x1 - x0, wall * .3, 2, '#c3cbd2'); };
      W(-10, x - 4);
      W(x + k * DOOR + 5, w + 10);
      /* 문이 도는 자리 */
      g.beginPath();
      g.arc(x, y, k * DOOR, -100 * RAD, 0);
      g.strokeStyle = 'rgba(110,125,140,.35)';
      g.lineWidth = 1.8;
      g.setLineDash([5, 7]);
      g.stroke();
      g.setLineDash([]);
      const gh = ui.ghost && (m.s.r !== m.b.r || s.th !== m.b.th || s.F !== m.b.F);
      if (gh) {
        const B = {...s, ...m.b}, q = (mem.b || 0) * RAD, bx = x + cos(q) * B.r * k, by = y - sin(q) * B.r * k, z = q + B.th * RAD;
        leaf(g, G, mem.b || 0, 'rgba(120,132,144,.45)', 1);
        pen.arrow(g, bx, by, bx + cos(z) * B.F * G.a, by - sin(z) * B.F * G.a, 'rgba(110,122,134,.75)', aw - 2);
        /* 두 문이 거의 겹치는 동안과 소매에 가리는 자리를 피해 적는다 */
        if ((mem.b || 0) > 6 && (mem.a > mem.b || mem.b - mem.a > 11)) { const r = k * DOOR + (small ? 15 : 24) * (mem.a > mem.b ? 2 : 1); pen.text(g, `${num(mem.b)}°`, x + cos(q) * r, y - sin(q) * r, fs, {c: '#5b6873', w: 600}); }
      }
      const px = x + cos(a) * s.r * k, py = y - sin(a) * s.r * k, z = a + s.th * RAD, d = [cos(z), -sin(z)], V = s.F * G.a * (ui.part ? 1.75 : 1);
      const lift = moved * sin(clamp((.9 - s.r) / (.9 - m.s.r || 1), 0, 1) * PI) * (small ? 12 : 26) + wall * .3;
      g.save();
      g.globalAlpha = on;
      hand1(g, px - d[0] * lift, py - d[1] * lift, -z, small ? .5 : .92);
      g.restore();
      leaf(g, G, mem.a || 0, '#b9793f');
      pen.dot(g, x, y, wall * .48, '#5b6873');
      pen.dot(g, x, y, wall * .2, '#dfe5ea');
      /* 힘이 향하는 선과 팔 길이 */
      if (ui.line) {
        const L = max(w, h) * ln;
        if (ln > .01) pen.line(g, [[px - d[0] * L, py - d[1] * L], [px + d[0] * L, py + d[1] * L]], 'rgba(217,100,12,.7)', 2, [8, 7]);
      }
      if (ui.arm) {
        const q = s.r * cos(s.th * RAD) * k * ms, f = [px - d[0] * q, py - d[1] * q], D = hypot(f[0] - x, f[1] - y), len = ms > .99 ? D1(s) : hypot(D1(s), s.r * cos(s.th * RAD) * (1 - ms));
        if (slow && (p < .75 || ln < .98)) { /* 아직 재지 않는다 */ }
        else if (D > 5) {
          const off = s.th > 80 ? (small ? 15 : 27) : 0, n = [sin(a) * off, cos(a) * off];
          pen.line(g, [[x + n[0], y + n[1]], [f[0] + n[0], f[1] + n[1]]], ARM, small ? 4 : 6);
          if (off) pen.span(g, x + n[0], y + n[1], f[0] + n[0], f[1] + n[1], ARM, small ? 3 : 4, small ? 5 : 8);
          else if (ms > .99) {
            const u = [(f[0] - x) / D, (f[1] - y) / D], b = small ? 7 : 12;
            pen.line(g, [[f[0] - u[0] * b, f[1] - u[1] * b], [f[0] - u[0] * b + d[0] * b, f[1] - u[1] * b + d[1] * b], [f[0] + d[0] * b, f[1] + d[1] * b]], ARM, 2);
          }
          const c = [(x + f[0]) / 2 + n[0], (y + f[1]) / 2 + n[1]];
          pen.chip(g, ms > .99 ? `팔 길이 ${num(len, 2)} m` : `${num(len, 2)} m`, c[0] + (off ? n[0] / off * (small ? 13 : 22) : small ? -12 : -30), c[1] + (off ? n[1] / off * (small ? 13 : 22) : small ? 8 : 14), fs, {c: ARM, W: w});
        } else pen.chip(g, '팔 길이 0', x + (small ? 18 : 30), y + (small ? 24 : 42), fs, {c: ARM, W: w});
      }
      if (ui.mark) {
        pen.span(g, x, y - (small ? 17 : 30), x + s.r * k, y - (small ? 17 : 30), INK, small ? 2.4 : 3, small ? 4 : 7);
        pen.chip(g, `${num(s.r, 1)} m`, x + s.r * k * .42, y - (small ? 17 : 30), fs, {c: INK});
        g.beginPath();
        g.arc(px, py, small ? 34 : 58, -z, -a);
        g.strokeStyle = C.blue;
        g.lineWidth = 2.2;
        g.stroke();
        const r = small ? 50 : 82, v = a + s.th * RAD / 2;
        pen.text(g, `${num(s.th)}°`, px + cos(v) * r, py - sin(v) * r, fs, {c: C.blue, w: 600});
      }
      if (ui.part) {
        const e = [px + d[0] * V, py + d[1] * V], u = [cos(a), -sin(a)], n = [-sin(a), -cos(a)], c = V * cos(s.th * RAD), v = V * sin(s.th * RAD);
        const fall = p => [mix(e[0], p[0], dn), mix(e[1], p[1], dn)];
        g.save();
        g.globalAlpha = on;
        pen.line(g, [[px + u[0] * c, py + u[1] * c], e], 'rgba(70,88,106,.5)', 1.8, [5, 5]);
        pen.line(g, [[px + n[0] * v, py + n[1] * v], e], 'rgba(70,88,106,.5)', 1.8, [5, 5]);
        if (dn > 0) pen.arrow(g, px, py, ...fall([px + u[0] * c, py + u[1] * c]), GREY, aw - 1);
        pen.arrow(g, px, py, ...e, `rgba(217,100,12,${mix(1, .45, dn)})`, aw);
        if (dn > 0) pen.arrow(g, px, py, ...fall([px + n[0] * v, py + n[1] * v]), FORCE, aw + 1);
        if (dn < .1) pen.chip(g, '20 N', e[0] + d[0] * (small ? 20 : 34), e[1] + d[1] * (small ? 20 : 34), fs, {c: FORCET, W: w});
        g.restore();
        if (dn > .97) pen.chip(g, '수직인 몫 10 N', px + n[0] * v - (small ? 40 : 64), py + n[1] * v - (small ? 8 : 14), fs, {c: FORCET, W: w});
        if (dn > .97) pen.chip(g, '나란한 몫 17.3 N', px + u[0] * c + (small ? 14 : 60), py + u[1] * c + (small ? 18 : 28), fs, {c: '#4c5a66', W: w});
      } else if (!moved && !(mem.r != null && s.r > m.s.r + .1) && !(mem.th != null && wake < .03)) {
        /* 재는 동안은 아직 밀지 않는다. 나란히 밀 때는 힘을 40 N까지 키워 본다 */
        const zf = mem.th != null ? wake : 1, V1 = V * zf, L = V1 + (ui.k === 1 ? (small ? 38 : 62) : small ? 22 : 34);
        g.save();
        g.globalAlpha = on * (mem.th == null ? mix(.4, 1, wake) : 1);
        pen.arrow(g, px, py, px + d[0] * V1, py + d[1] * V1, FORCE, aw);
        g.restore();
        if (on > .5) pen.chip(g, `${num(s.F * zf)} N`, px + d[0] * L, py + d[1] * L * (s.th < 20 ? 1 : 1) - (s.th < 20 && ui.k ? (small ? 16 : 26) : 0), fs, {c: FORCET, W: w});
      }
      if (!ui.still && !ui.part && (mem.a || 0) > 3) {
        const r = k * DOOR * (small ? .62 : .5);
        g.beginPath();
        g.arc(x, y, r, -a, 0);
        g.strokeStyle = 'rgba(160,58,148,.6)';
        g.lineWidth = small ? 2.4 : 3.4;
        g.stroke();
        const e = k * DOOR + (small ? 16 : 26);
        pen.chip(g, `${num(mem.a)}°`, x + cos(a) * e + (small ? 4 : 6), y - sin(a) * e, fs + 1, {c: TURN, W: w});
      }
      if (ui.k) for (const q of door.knobs(m)) if (!mem.a || q.id !== 'th' || 1) pen.knob(g, q.x, q.y, q.id === 'r' ? INK : FORCE, q.id === 'r' ? 'x' : PI / 2 - z, m.hot === q.id || m.hold === q.id, small ? 10 : 13);
    },
  };
  /* 낚싯대 */
  function rod(g, w, h, m) {
    const {A, small, ui, fs} = m, yb = h - (small ? 34 : 66), L = min((yb - A.y0 - 10) / sin(60 * RAD), (w - A.x0) * .8), x = A.x0 + (w - A.x0) * (small ? .3 : .28), y = yb - (small ? 32 : 62), k = min(L, (y - A.y0 - 6) / sin(60 * RAD)), z = small ? .5 : .95;
    /* 답을 맞힌 뒤: 낚싯대를 조금 눕혔다 세우며 팔 길이가 달라지는 것을 보여 준다 */
    const deg = ui.rod === 2 && !still ? key(since(m, 'rod'), [[0, 60], [1.6, 60], [3.4, 45], [4.8, 45], [6.6, 60], [9, 60]]) : 60, q = deg * RAD, e = [x + k * cos(q), y - k * sin(q)];
    pen.fade(g, 0, 0, w, h, '#cfe6f8', '#eef7fc');
    const wx = x + (small ? 50 : 96);
    g.fillStyle = '#7fb8dc';
    g.fillRect(wx, yb + 2, w - wx, h - yb);
    pen.line(g, [[wx, yb + 3], [w, yb + 3]], '#a9d3ec', 4);
    pen.area(g, [[0, yb], [wx - 6, yb], [wx + 14, h], [0, h]], '#cdb487');
    pen.line(g, [[0, yb], [wx - 6, yb]], '#8fb573', small ? 6 : 11);
    /* 사람: 두 손으로 낚싯대를 쥔다 */
    at(g, x, y, 0, z, () => {
      pen.line(g, [[-46, 6], [-40, 38], [-44, 66]], '#40566c', 15);
      pen.line(g, [[-40, 6], [-22, 36], [-24, 66]], '#4d6780', 15);
      pen.line(g, [[-52, 66], [-36, 66]], '#4a3b30', 9);
      pen.line(g, [[-26, 66], [-10, 66]], '#4a3b30', 9);
      pen.line(g, [[-43, 0], [-40, -48]], '#5b9a6b', 30);
      pen.dot(g, -36, -82, 17, '#f2c9a4');
      g.beginPath();
      g.arc(-37, -86, 18, PI, 0);
      g.fillStyle = '#d7a645';
      g.fill();
      pen.line(g, [[-62, -86], [-8, -86]], '#d7a645', 5);
      pen.line(g, [[-38, -46], [-20, -18], [0, 0]], '#4c8a5c', 12);
    });
    pen.line(g, [[x - cos(q) * k * .1, y + sin(q) * k * .1], e], '#7a4f26', small ? 3.4 : 6);
    pen.line(g, [[mix(x, e[0], .5), mix(y, e[1], .5)], e], '#a8743c', small ? 2.2 : 4);
    pen.dot(g, x, y, small ? 5.5 : 10, '#f2c9a4');
    const fy = y - (small ? 24 : 40) + (sin(60 * RAD) - sin(q)) * k;
    pen.line(g, [e, [e[0], fy - (small ? 12 : 24)]], '#6f7d88', 1.6);
    at(g, e[0], fy, PI / 2, small ? .55 : 1, () => {
      g.beginPath();
      g.moveTo(-26, 0);
      g.quadraticCurveTo(0, -20, 28, 0);
      g.quadraticCurveTo(0, 20, -26, 0);
      g.fillStyle = '#6fa3b8';
      g.fill();
      pen.area(g, [[24, 0], [42, -13], [38, 0], [42, 13]], '#5c8ea3');
      pen.dot(g, -15, -4, 3, '#fff');
      pen.dot(g, -15, -4, 1.6, '#23303b');
    });
    const wy = fy + (small ? 26 : 46);
    pen.arrow(g, e[0], wy, e[0], wy + (small ? 32 : 58), FORCE, small ? 5 : 8);
    pen.text(g, '2 m', mix(x, e[0], .6) - (small ? 18 : 30), mix(y, e[1], .6) - 6, fs + 1, {w: 600});
    g.beginPath();
    g.arc(x, y, small ? 26 : 46, -q, 0);
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.stroke();
    pen.line(g, [[x, y], [x + (small ? 40 : 74), y]], 'rgba(58,74,88,.6)', 1.8, [5, 5]);
    pen.text(g, `${num(deg)}°`, x + (small ? 36 : 62), y - (small ? 14 : 24), fs, {w: 600, c: '#33424f'});
    if (ui.rod === 2) {
      pen.line(g, [[e[0], A.y0], [e[0], h]], 'rgba(217,100,12,.7)', 2, [8, 7]);
      pen.span(g, x, y + (small ? 13 : 22), e[0], y + (small ? 13 : 22), ARM, small ? 4 : 6, small ? 5 : 8);
      pen.chip(g, `팔 길이 ${trim(2 * cos(q), 1)} m`, (x + e[0]) / 2, y + (small ? 27 : 48), fs, {c: ARM, W: w});
    }
  }

  /* ── 2. 둘이 나눠 드는 막대 ── */
  const POLE = 20, CP = 2, XB = 4, ANN = '#1f7f4c', BNN = C.blue;
  const S2 = s => M.plank(POLE, CP, s.w, s.x, 0, XB), up = s => S2(s).NA < -1e-9;
  const NB = s => min(S2(s).NB, POLE + s.w), NA = s => max(0, S2(s).NA), Tq = s => POLE * CP + s.w * s.x;
  const geo2 = m => {
    const {w, h, A, small} = m, k = min((w - A.x0 - (small ? 20 : 46)) / 6.4, small ? 60 : 124), yb = h - (small ? 14 : 34), x0 = A.x0 + (w - A.x0 - 6 * k) / 2 + k, H = small ? 98 : 178;
    return {k, x0, yb, H, y: yb - H, f: small ? 1.75 : 3.3, X: x => x0 + x * k};
  };
  const field = (g, w, h, yb) => {
    pen.fade(g, 0, 0, w, h, '#cfe5f6', '#fdf6e6');
    g.fillStyle = '#d9e6c3';
    g.beginPath();
    g.moveTo(0, yb - h * .12);
    g.bezierCurveTo(w * .25, yb - h * .27, w * .5, yb - h * .08, w * .72, yb - h * .2);
    g.bezierCurveTo(w * .85, yb - h * .26, w * .95, yb - h * .18, w, yb - h * .22);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    g.fillStyle = '#c4d7a4';
    g.fillRect(0, yb - h * .05, w, h);
    g.fillStyle = '#e8d5ab';
    g.fillRect(0, yb - 5, w, h);
    pen.line(g, [[0, yb - 5], [w, yb - 5]], '#d6bd88', 2);
  };
  const porter = (g, x, yb, z, coat, dark, cap, name, wow, dip = 0) => at(g, x, yb, 0, z, () => {
    /* 어깨 높이 178. 오른쪽을 보고 선다. dip 만큼 무릎을 굽힌다 */
    oval(g, 0, 2, 40, 6, 'rgba(90,70,30,.16)');
    pen.line(g, [[-6, 86 - dip], [-13 + dip * .8, 44 - dip * .3], [-15, 6]].map(p => [p[0], -p[1]]), '#3f5267', 18);
    pen.line(g, [[4, 86 - dip], [13 + dip * .8, 46 - dip * .3], [11, 6]].map(p => [p[0], -p[1]]), '#4e657d', 18);
    pen.line(g, [[-18, -4], [-4, -4]], '#54402f', 11);
    pen.line(g, [[8, -4], [23, -4]], '#54402f', 11);
    g.translate(0, dip);
    pen.line(g, [[-14, -152], [-6, -112], [6, -96]], dark, 14);
    pen.box(g, -21, -168, 42, 88, 15, coat);
    pen.dot(g, 7, -200, 20, '#f2c9a4');
    g.beginPath();
    g.arc(6, -204, 21, PI, 0);
    g.fillStyle = cap;
    g.fill();
    pen.line(g, [[9, -204], [37, -203]], cap, 6);
    pen.dot(g, 18, -196, 2.4, '#3b2f28');
    pen.line(g, wow ? [[18, -187], [18, -185]] : [[13, -188], [19, -188]], '#a0563c', wow ? 6 : 2.4);
    pen.text(g, name, 0, -124, 21, {halo: 0, c: '#fff', w: 600});
  });
  const basket = (g, x, y, z) => at(g, x, y, 0, z, () => {
    for (const [a, b, r, c] of [[-20, 0, 12, '#f09a3e'], [2, -5, 13, '#e5822a'], [22, 0, 12, '#f3ab55'], [-8, -13, 11, '#f3ab55'], [13, -14, 10, '#ef9238']]) pen.ball(g, a, b, r, c);
    pen.area(g, [[-38, 2], [38, 2], [29, 46], [-29, 46]], '#b9824a');
    for (let i = 0; i < 4; i++) pen.line(g, [[-37 + i * 2.2, 10 + i * 10], [37 - i * 2.2, 10 + i * 10]], '#94632f', 2);
    for (let i = -3; i <= 3; i++) pen.line(g, [[i * 10.5, 3], [i * 8.2, 45]], 'rgba(255,240,210,.35)', 2);
    pen.box(g, -41, -3, 82, 9, 4, '#a5713b');
  });
  const share = {
    k: '나눠 들기', nick: '둘이 나눠 드는 막대', say: 'l',
    s: {x: 3.6, w: 10}, b: {x: 3.6, w: 10}, act: 'x', cols: '1.05fr 1fr .9fr 1.15fr',
    n: {
      x: {i: 1, at: [0, 0], n: 'A에서 짐까지', u: 'm', d: 1, min: 0, max: 5, step: .1, c: FORCE, t: FORCET},
      w: {i: 1, at: [0, 1], n: '짐의 무게', u: 'N', min: 5, max: 50, step: 5, x0: 0, c: '#46596a'},
      T: {at: [1, 0], n: 'A에서 본 돌림힘', u: 'N·m', c: TURN, f: Tq, fmt: x => trim(x, 1), e: s => `20 × 2 + ${num(s.w)} × ${tint(FORCET, num(s.x, 1))}`, lo: () => 0},
      B: {at: [2, 0], n: 'B가 드는 힘', u: 'N', c: BNN, f: NB, fmt: x => trim(x, 1), e: s => (up(s) ? 'B 혼자 받쳐요' : `${tint(TURN, trim(Tq(s), 1))} ÷ 4 m`), lo: () => 0},
      A: {at: [3, .5], n: 'A가 드는 힘', u: 'N', c: ANN, f: NA, fmt: x => trim(x, 1), e: s => (up(s) ? '막대가 B 쪽으로 넘어가요' : `${num(POLE + s.w)} − ${tint(BNN, trim(NB(s), 1))}`), lo: () => 0},
    },
    l: [['x', 'T', '멀수록 세게 눌러요'], ['w', 'T'], ['T', 'B', '되돌려야 해요'], ['B', 'A', '나머지는 A가'], ['w', 'A']],
    claim(m) {
      const {s} = m, a = NA(s), b = NB(s);
      if (up(s)) return 'A의 어깨에서 막대가 떨어져<br>B 쪽으로 넘어가요';
      if (abs(a - b) < .05) return `짐이 한가운데라서<br>${trim(a, 1)} N씩 똑같이 들어요`;
      return `짐에 가까운 ${a > b ? 'A' : 'B'}가<br>${trim(max(a, b), 1)} N으로 더 많이 들어요`;
    },
    steps: [
      {
        k: '예상', h: '짐이 B 쪽에 치우쳐 있어요.<br>누가 더 무거울까요?', p: '무게 20 N인 막대를 어깨에 메고, 10 N인 바구니를 걸었어요. 두 사람은 4 m 떨어져 있어요.',
        s: {x: 3.6, w: 10}, show: [], fix: 1, ui: {hide: 1}, ask: ['A가 더 무겁다', 'B가 더 무겁다', '똑같다'], ok: 1,
        a: {h: 'B가 19 N, A가 11 N이에요', p: ['짐은 A에서 멀리 있어요. 가까운 B가 더 많이 들어요. 왜 하필 19 N과 11 N일까요?', '맞아요. 그런데 왜 하필 19 N과 11 N일까요?', '막대의 무게는 똑같이 나눠 들지만, 짐은 가까운 B가 더 많이 들어요. 왜 하필 19 N과 11 N일까요?'], show: ['A', 'B'], ui: {N: 1}},
        go: '하나씩 따져 보기',
      },
      {
        k: '누르는 쪽', h: 'A의 어깨를 축으로 보면<br>무게는 B 쪽을 내리눌러요', p: '축에서 먼 무게일수록 세게 돌려요. 막대는 가운데에 모인 것으로 보고 20 N × 2 m, 짐은 10 N × 3.6 m예요. 더하면 시계 방향으로 76 N·m예요. 움직임은 느리게 보여 줘요.',
        s: {x: 3.6, w: 10}, show: ['T'], lit: ['x', 'w', 'T'], fix: 1, ui: {W: 1, arms: 1},
      },
      {
        k: '되돌리기', h: 'B가 19 N으로 받쳐야<br>막대가 돌지 않아요', p: 'B는 시계 반대 방향으로 돌려요. 4 m 떨어져 있으니 19 N × 4 m = 76 N·m로 똑같아져요. A가 드는 힘은 축에 있어서 막대를 돌리지 못해요. 움직임은 느리게 보여 줘요.',
        s: {x: 3.6, w: 10}, show: ['T', 'B'], lit: ['T', 'B'], fix: 1, ui: {W: 1, arms: 2, NB: 1},
      },
      {
        k: '나머지', h: '나머지 11 N은<br>A가 들어요', p: '돌지 않는 것만으로는 모자라요. 내려앉지도 않으려면 위로 받치는 힘이 무게 20 + 10 = 30 N과 같아야 해요. 그래서 30 − 19 = 11 N이에요.',
        s: {x: 3.6, w: 10}, fix: 1, ui: {N: 1, W: 1},
      },
      {
        k: '다른 축', h: 'B의 어깨를 축으로 잡아도<br>답은 같아요', p: '20 × 2 + 10 × 0.4 = 44 N·m를 A가 4 m 떨어져서 되돌리니 11 N이에요. 축은 어디든 좋아요. 모르는 힘이 걸린 곳을 축으로 잡으면 그 힘이 식에서 빠져요.',
        s: {x: 3.6, w: 10}, show: ['A'], lit: ['A'], fix: 1, ui: {N: 1, W: 1, arms: 3},
      },
      {k: '바꿔 보기', free: 1, h: m => share.claim(m), p: '바구니를 끌어 옮기거나 무게를 바꿔 보세요. 돌지도 움직이지도 않으려면 <b>두 방향의 돌림힘이 같고</b>, <b>위아래 힘도 같아야</b> 해요.', ui: {N: 1, W: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: 'B가 17 N을 들도록<br>바구니를 옮겨 보세요', p: '막대는 20 N, 바구니는 10 N이에요. 바구니를 끌어 옮기고 확인을 눌러 보세요.',
            s: {x: 1, w: 10}, b: {x: 1, w: 10}, show: [], fix: ['w'], ui: {hide: 1, k: 1}, btn: '확인', after: {hide: 0, N: 1, k: 0},
            ok: m => abs(m.s.x - 2.8) < .06, yes: '맞았어요. A에서 2.8 m예요', yp: 'B가 되돌리는 효과는 17 × 4 = 68 N·m예요. 막대가 40을 차지하니 짐은 28 N·m, 10 N으로는 2.8 m예요.',
            no: ({s}) => `B가 ${trim(NB(s), 2)} N을 들게 돼요. ${NB(s) < 17 ? 'B 쪽으로' : 'A 쪽으로'} 옮겨 보세요.`,
          },
          {
            h: '오른쪽 줄 B는<br>몇 N으로 당길까요?', p: '길이 3 m, 무게 60 N인 고른 막대를 양 끝에서 줄로 매달고, 왼쪽 끝 A에서 1 m인 곳에 30 N인 화분을 올렸어요.',
            s: {x: 1, w: 30}, show: [], lit: [], fix: 1, keep: 1, ui: {bar: 1}, after: {bar: 2}, ask: ['40 N', '45 N', '50 N'], ok: 0,
            yes: '맞았어요. 40 N이에요', yp: 'A를 축으로 60 × 1.5 + 30 × 1 = 120 N·m, 3 m로 나누면 40 N이에요. 왼쪽 줄은 90 − 40 = 50 N이고요.',
            why: ['', '막대와 화분을 반씩 나눈 값이에요. 화분은 한가운데에 있지 않아요.', '그것은 화분에 가까운 왼쪽 줄의 힘이에요.'],
          },
          {
            h: 'A의 어깨가 들리지 않는<br>가장 무거운 짐은?', p: '바구니를 B에서 1 m 더 나간 끝에 걸었어요. 짐의 무게를 정하고 놓아 보세요.',
            s: {x: 5, w: 20}, b: {x: 5, w: 20}, act: 'w', show: [], fix: ['x'], ui: {hide: 1, prop: 1}, btn: '놓아 보기', after: {hide: 0, N: 1, prop: 0}, throw: () => 1.4,
            ok: m => abs(m.s.w - 40) < 1, yes: '맞았어요. 40 N이에요', yp: 'B를 축으로 막대 20 N × 2 m = 짐 40 N × 1 m예요. 이때 A가 드는 힘은 딱 0이에요. 식에서 A의 힘이 음수로 나오면 이미 넘어갔다는 뜻이에요.',
            no: ({s}) => (s.w > 40 ? 'A의 어깨에서 막대가 떨어졌어요. 막대의 무게는 B에서 2 m, 짐은 1 m 떨어져 있어요.' : `A가 아직 ${trim(NA(s), 1)} N을 들고 있어요. 더 무거운 짐도 걸 수 있어요.`),
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo2(m); return [{id: 'x', x: G.X(m.s.x), y: G.y + (m.small ? 56 : 104), r: m.small ? 36 : 56}]; },
    pull(m, id, x) { const G = geo2(m); m.set({x: clamp(round((x - G.x0) / G.k * 10) / 10, 0, 5)}, 'x'); },
    enter(m) { m.mem = {q: 0, x: m.task ? null : m.mem.x, a: 0, o: 0}; },
    touch(m) { m.mem.z = null; },
    drop(m) { m.mem.z = null; },
    tick(m, e) {
      const {s, ui, mem: q} = m, go = up(s) && !ui.bar && !(ui.prop && ui.wait !== 0) && !(ui.hide && !ui.prop);
      q.q = still ? (go ? 1 : 0) : clamp((q.q || 0) + (go ? e * 1.6 : -e * 3), 0, 1);
      /* 예상과 그 답에서는 바구니가 막대 가운데에서 지금 자리까지 옮겨 간다 */
      const run = !still && !m.task && !ui.k && !ui.arms && (ui.hide || (ui.N && !ui.W)), to = run ? key(m.t, [[0, CP], [1, CP], [3, s.x], [7.4, s.x], [8.5, CP]]) : s.x, x0 = q.x ?? to;
      q.x = still || ui.k || (!run && abs(to - x0) < .01) ? to : to + (x0 - to) * exp(-e * 10);
      /* 바구니는 매단 곳이 움직이는 만큼 흔들리다가 멎는다: 길이 0.8 m 인 흔들이 */
      if (still || ui.bar) { q.a = q.o = 0; return; }
      q.a = clamp((q.a || 0) + (q.x - x0) / .8, -.4, .4);
      q.o = ((q.o || 0) - 12.5 * q.a * e) * exp(-e * 1.6);
      q.a += q.o * e;
    },
    draw(g, w, h, m) {
      const {ui, small, mem} = m, s = !ui.k && mem.x != null ? {...m.s, x: mem.x} : m.s, fs = m.fs, G = geo2(m), {X, k, yb, H, y, f} = G, z = H / 178, aw = small ? 5 : 8;
      field(g, w, h, yb);
      if (ui.bar) return beam(g, w, h, m);
      const bw = small ? 7 : 12, sc = (small ? .5 : .86) * (.72 + .3 * sqrt(s.w / 20)), rope = small ? 34 : 66;
      /* 축에서 본 돌림힘: 받치는 힘이 없거나 모자라면 실제로 돈다. 서너 배 느리게 보여 준다
         1 B가 없을 때 76 N·m 로 돌아 바구니가 땅에 닿기까지, 2 B가 14 · 24 · 19 N, 3 A가 7 · 15 · 11 N 으로 받칠 때 */
      const act = still ? 0 : ui.arms || 0, zt = m.t % 9, low = asin(min(.3, (H - rope - 47 * sc) / (s.x * k)));
      const gone = act === 1 ? key(m.t, [[0, 0], [1.1, 0], [1.6, 1], [6.6, 1], [7.1, 0], [9, 0]]) : 0;
      const drop = act === 1 && zt > 1.6 ? min(low, 1.39 * ((zt - 1.6) / 3) ** 2) * (1 - ease((zt - 5.2) / 1.3)) : 0;
      const dz = zt - 1, now = act < 2 ? null : (act === 2 ? 19 : 11) + (dz <= 0 || dz >= 4 ? 0 : (dz < 1 || dz > 3 ? -1 : 1) * (act === 2 ? 5 : 4));
      const o = act === 1 || act === 2 ? 0 : XB, tip = act === 3 ? -sag(dz) * 3.2 * RAD : act ? drop + (act === 2 ? sag(dz) * 3.2 * RAD : 0) : ease(mem.q || 0) * 7 * RAD, P = x => [X(o) + (x - o) * k * cos(tip), y + (x - o) * k * sin(tip)];
      const A = P(0), B = P(XB), L = P(s.x), dipA = act ? max(0, A[1] - y) / z : 0, dipB = act === 2 ? max(0, B[1] - y) / z : 0;
      porter(g, X(0) + 21 * z, yb, z, ANN, '#17613a', '#d98a1d', 'A', !act && tip > .03, dipA);
      g.save();
      g.globalAlpha = 1 - .84 * gone;
      porter(g, X(XB) + 21 * z, yb, z, BNN, '#1a4a99', '#c23a2b', 'B', !act && tip > .03, dipB);
      g.restore();
      if (gone > .9) pen.chip(g, 'B가 없으면', w - 6, yb - (small ? 12 : 24), fs, {al: 'right', c: BNN, W: w});
      /* 막대, 어깨에 올린 손 */
      if (ui.prop && ui.wait !== 0) {
        const p = X(5.06);
        pen.line(g, [[p, y + bw / 2 + 1], [p, yb]], '#7f8c97', small ? 5 : 9);
        pen.line(g, [[p - 9, yb], [p + 9, yb]], '#7f8c97', small ? 5 : 8);
        pen.chip(g, '받침대', p - (small ? 6 : 10), yb - (small ? 9 : 16), fs - 1, {c: '#4c5a66', W: w});
      }
      pen.line(g, [P(-1.1), P(5.1)], '#8a5a2c', bw);
      pen.line(g, [[P(-1.1)[0], P(-1.1)[1] - bw * .22], [P(5.1)[0], P(5.1)[1] - bw * .22]], '#b98350', bw * .35);
      for (const [q, c, dip] of [[0, '#17613a', dipA], [XB, '#1a4a99', dipB]]) {
        if (q && gone > .02) continue;
        const hx = X(q) + 47 * z, hy = y + (hx - X(o)) * sin(tip) + 1;
        pen.line(g, [[X(q) + 33 * z, yb - (150 - dip) * z], [hx + 12 * z, yb - (142 - dip) * z], [hx, act ? hy : y + (hx - P(q)[0]) * sin(tip)]], c, 12 * z);
        pen.dot(g, hx, hy, 7.5 * z, '#f2c9a4');
      }
      /* 짐 */
      const bob = mem.a || 0, by = L[1] + rope;
      at(g, L[0], L[1], bob, 1, () => { pen.line(g, [[0, 0], [-24 * sc, rope - 2]], '#8a7a62', small ? 1.8 : 2.6); pen.line(g, [[0, 0], [24 * sc, rope - 2]], '#8a7a62', small ? 1.8 : 2.6); basket(g, 0, rope, sc); pen.text(g, `${num(s.w)} N`, 0, rope + 26 * sc, small ? 13 : 17, {halo: 0, c: '#fff', w: 600}); });
      if (ui.k) pen.knob(g, L[0], by + 58 * sc + (small ? 4 : 10), FORCE, 'x', m.hot === 'x' || m.hold === 'x', small ? 10 : 13);
      if (ui.hide) { pen.chip(g, 'A ? N', A[0], y - (small ? 58 : 100), fs + 1, {c: ANN, W: w}); pen.chip(g, 'B ? N', B[0], y - (small ? 58 : 100), fs + 1, {c: BNN, W: w}); }
      const F = (p, v, c, t) => { const L1 = min(v * f, p[1] - (small ? 36 : 90)), y0 = p[1] - bw / 2; if (v > .4) pen.arrow(g, p[0], y0, p[0], y0 - L1, c, aw + 1); pen.chip(g, t, p[0], y0 - (v > .4 ? L1 + (small ? 14 : 20) : small ? 56 : 96), fs + 1, {c, W: w}); };
      if (ui.W) {
        const c = P(CP);
        pen.arrow(g, c[0], c[1] + bw / 2, c[0], c[1] + bw / 2 + POLE * f, '#46596a', aw);
        pen.text(g, '막대 20 N', c[0] + (small ? 6 : 12), c[1] + POLE * f * (small ? .72 : .6), fs, {al: 'left', c: '#33424f', w: 600});
      }
      if (ui.N || ui.NB) {
        if (ui.arms === 2) {
          const y0 = B[1] - bw / 2;
          pen.arrow(g, B[0], y0, B[0], y0 - (now ?? 19) * f * (small ? .6 : 1), BNN, aw + 1);
        } else {
          if (ui.N && !(ui.arms === 3)) F(A, NA(s), ANN, tip > .02 ? '떨어짐' : `${trim(NA(s), 1)} N`);
          if (ui.arms !== 3) F(B, NB(s), BNN, `${trim(NB(s), 1)} N`);
          else { const y0 = A[1] - bw / 2; pen.arrow(g, A[0], y0, A[0], y0 - (now ?? 11) * f * (small ? .7 : 1), ANN, aw + 1); }
        }
      }
      if (ui.N && ui.W && !ui.arms && !m.task && !still && !m.hold && !m.tw && !up(s)) stack(g, m, G, s, L, rope + 24 * sc);
      /* 축에서 힘까지의 거리와 돌리는 효과 */
      if (ui.arms) {
        const o = ui.arms === 3 ? XB : 0, d = o ? -1 : 1, gap = small ? 23 : 38, base = y - (small ? 37 : 62);
        const R = [[abs(CP - o), '#46596a', `20 N × ${num(abs(CP - o))} m = ${num(POLE * abs(CP - o))}`], [abs(s.x - o), FORCET, `${num(s.w)} N × ${num(abs(s.x - o), 1)} m = ${trim(s.w * abs(s.x - o), 1)}`]];
        if (ui.arms > 1) R.push([4, o ? ANN : BNN, `${now ?? (o ? 11 : 19)} N × 4 m = ${(now ?? (o ? 11 : 19)) * 4}`]);
        if (ui.arms === 1) curl(g, X(0), y, small ? 30 : 56, -.45, .85, TURN, small ? 4 : 6);
        R.forEach(([L1, c, t], i) => { const Y = base - gap * i, x1 = X(o), x2 = X(o + d * L1); pen.span(g, x1, Y, x2, Y, c, small ? 2.6 : 4, small ? 5 : 8); pen.chip(g, t, L1 < 1 ? x2 + d * (small ? 52 : 84) : (x1 + x2) / 2, Y - (L1 < 1 ? 0 : 1), fs - (small ? .5 : 0), {c, W: w}); });
        pen.dot(g, X(o), y, small ? 7 : 12, '#fff');
        pen.dot(g, X(o), y, small ? 5 : 8.5, '#23303b');
        pen.text(g, '축', X(o) - (small ? 13 : 20), y + (small ? 15 : 25), fs + 1, {w: 600});
      }
    },
  };
  /* 네 힘의 화살표를 옮겨 쌓는다: 왼쪽에는 아래로 향한 힘, 오른쪽에는 위로 받치는 힘. 두 줄의 길이가 같다 */
  function stack(g, m, G, s, L, down) {
    const {small, fs, w, A} = m, {X, y, f} = G, zz = m.ui.k ? since(m, 'z') : m.t, W = POLE + s.w, y1 = y - (small ? 15 : 30), k = min(small ? 2.3 : 4.2, (y1 - A.y0 - (small ? 4 : 12)) / W), y0 = y1 - W * k, cx = X(CP), q = small ? 13 : 22, aw = small ? 5 : 8;
    const u = [.6, 1.3, 2.4, 3.6].map(a => key(zz, [[0, 0], [a, 0], [a + 1, 1], [8.3, 1], [9, 0]])), a = NA(s), b = NB(s);
    if (u[1] > .02) { g.save(); g.globalAlpha = u[1]; for (const v of [y0, y1]) pen.line(g, [[cx - q * 1.9, v], [cx + q * 1.9, v]], 'rgba(70,89,106,.6)', 1.6, [5, 4]); g.restore(); }
    /* [옮긴 정도, 처음 자리, 놓을 자리, 크기(아래 +), 색] */
    for (const [z, p, t, v, c] of [
      [u[0], [cx, y], [cx - q, y0], POLE, '#46596a'], [u[1], [L[0], L[1] + down], [cx - q, y0 + POLE * k], s.w, FORCE],
      [u[2], [X(XB), y], [cx + q, y1], -b, BNN], [u[3], [X(0), y], [cx + q, y1 - b * k], -a, ANN]]) {
      if (z < .01) continue;
      const x = mix(p[0], t[0], z), Y = mix(p[1], t[1], z), n = v * mix(f, k, z);
      pen.arrow(g, x, Y, x, Y + n, c, aw);
    }
    /* 폰에서는 어깨 위의 글자표와 겹치지 않는 높이를 고른다 */
    const mid = (y0 + y1) / 2, row = v => { const c = y - 18 - min(v * f, y - 36), up = max(14, min(y0 + 8, c - 27)); return !small ? mid : c - up > 25 ? up : y1 - 6; };
    if (u[1] > .97) pen.chip(g, `무게 ${num(W)} N`, cx - q - (small ? 9 : 16), row(a), fs, {al: 'right', c: '#33424f'});
    if (u[2] > .97) pen.chip(g, u[3] > .97 ? `${trim(b, 1)}${small ? '+' : ' + '}${trim(a, 1)} N` : `${trim(b, 1)} N`, cx + q + (small ? 9 : 16), row(b), fs, {al: 'left', c: BNN});
  }
  /* 줄로 매단 3 m 막대 */
  function beam(g, w, h, m) {
    const {A, small, ui, fs} = m, k = min((w - A.x0 - 80) / 3, small ? 92 : 190), x0 = A.x0 + (w - A.x0 - 3 * k) / 2, y0 = A.y0 + (small ? 4 : 14), y = h - (small ? 66 : 130), t = small ? 9 : 16, f = small ? .85 : 1.9, aw = small ? 5 : 8;
    pen.box(g, x0 - k * .4, y0, k * 3.8, t, 4, '#8b97a2');
    for (const q of [0, 3]) { pen.line(g, [[x0 + q * k, y0 + t], [x0 + q * k, y]], '#8a7a62', small ? 2.6 : 4); pen.text(g, q ? 'B' : 'A', x0 + q * k + (q ? 1 : -1) * (small ? 15 : 24), y - (small ? 8 : 14), fs + 2, {w: 600}); }
    pen.box(g, x0 - 8, y, 3 * k + 16, t, 4, '#a87242');
    pen.box(g, x0 - 8, y, 3 * k + 16, t * .35, 3, 'rgba(255,255,255,.28)');
    const px = x0 + k, z = small ? .5 : .9;
    at(g, px, y, 0, z, () => {
      for (let i = 0; i < 7; i++) { const a = -PI / 2 + (i - 3) * .36; oval(g, cos(a) * 24, -46 + sin(a) * 24, 17, 6.5, i % 2 ? '#5d9a58' : '#79b26b', a); }
      pen.area(g, [[-26, -46], [26, -46], [18, 0], [-18, 0]], '#cd6f43');
      pen.box(g, -30, -52, 60, 11, 4, '#dc8357');
    });
    pen.arrow(g, px, y + t, px, y + t + 30 * f, FORCE, aw);
    pen.text(g, '30 N', px + (small ? 9 : 16), y + t + 30 * f * .6, fs, {al: 'left', c: FORCET, w: 600});
    pen.arrow(g, x0 + 1.5 * k, y + t, x0 + 1.5 * k, y + t + 60 * f * (small ? .8 : .8), '#46596a', aw);
    pen.text(g, '막대 60 N', x0 + 1.5 * k + (small ? 9 : 16), y + t + 60 * f * .42, fs, {al: 'left', c: '#33424f', w: 600});
    if (ui.bar === 1) pen.chip(g, '? N', x0 + 3 * k, (y0 + y) / 2, fs + 2, {c: BNN, W: w});
    else {
      const u = still ? 1 : ease(since(m, 'bar') / 1.1);
      pen.arrow(g, x0 + 3 * k, y, x0 + 3 * k, y - 40 * f * u, BNN, aw + 1);
      pen.chip(g, '40 N', x0 + 3 * k, y - 40 * f - (small ? 14 : 20), fs + 1, {c: BNN, W: w});
      pen.arrow(g, x0, y, x0, y - 50 * f * u, ANN, aw + 1);
      pen.chip(g, '50 N', x0, y - 50 * f - (small ? 14 : 20), fs + 1, {c: ANN, W: w});
    }
  }

  /* ── 3. 우물의 축바퀴 ── */
  const P3 = s => M.wheelForce(s.w, 1, s.k), L3 = s => M.wheelPull(20, 1, s.k), J3 = s => P3(s) * L3(s) / 100;
  const geo3 = m => {
    const {w, h, A, small} = m, y0 = small ? 6 : A.y0 - 2, r = min(small ? 20 : 36, (h - y0 - (small ? 46 : 100)) / 8.5), cx = A.x0 + (w - A.x0) * (m.ui.rect ? (small ? .3 : .34) : .42), cy = y0 + r * 4.1 + 4, gy = cy + r * 4.35;
    return {r, cx, cy, gy, s: small ? 26 : 44, y0};
  };
  const well = {
    k: '축바퀴', nick: '우물의 축바퀴',
    s: {k: 3, w: 30}, b: {k: 3, w: 30}, act: 'k', cols: '1.1fr 1fr 1.1fr',
    n: {
      k: {i: 1, at: [0, 0], n: '큰 바퀴의 반지름', u: '배', d: 1, min: 1, max: 4, step: .5, x0: 1, c: C.green, fmt: x => trim(x, 1)},
      w: {i: 1, at: [0, 1], n: '두레박의 무게', u: 'N', min: 10, max: 60, step: 10, x0: 0, c: '#46596a'},
      P: {at: [1, 0], n: '줄을 당기는 힘', u: 'N', c: FORCE, t: FORCET, f: P3, fmt: x => trim(x, 1), e: s => `${num(s.w)} N ÷ ${tint(C.green, trim(s.k, 1))}`, lo: () => 0},
      L: {at: [1, 1], n: '당겨야 하는 줄', u: 'cm', c: C.blue, f: L3, e: s => `20 cm × ${tint(C.green, trim(s.k, 1))}`, lo: () => 0},
      J: {at: [2, .5], n: '두레박을 올리는 데 한 일', u: 'J', c: TURN, f: J3, fmt: x => trim(x, 1), e: s => `${tint(FORCET, trim(P3(s), 1) + ' N')} × ${tint(C.blue, num(L3(s) / 100, 1) + ' m')}`, lo: () => 0},
    },
    l: [['k', 'P', '클수록 힘이 줄어요'], ['k', 'L'], ['w', 'P'], ['P', 'J'], ['L', 'J']],
    claim(m) {
      const {s} = m;
      return s.k === 1 ? '두 바퀴가 같으면<br>힘도 거리도 그대로예요' : `${trim(P3(s), 1)} N으로 되지만<br>${num(L3(s))} cm나 당겨야 해요`;
    },
    steps: [
      {
        k: '예상', h: '30 N인 두레박을 올리려면<br>줄을 몇 N으로 당길까요?', p: '두레박 줄은 작은 바퀴에, 손에 쥔 줄은 3배 큰 바퀴에 감겨 있어요. 두 바퀴는 한 축에 붙어서 함께 돌아요.',
        s: {k: 3, w: 30}, show: [], fix: 1, ui: {hide: 1, stop: 1}, ask: ['10 N', '30 N', '90 N'], ok: 0,
        a: {h: '10 N이면 돼요', p: ['맞아요. 무게의 3분의 1로 두레박이 올라와요.', '바퀴가 없을 때의 힘이에요. 축바퀴를 쓰면 3분의 1로 줄어요.', '반대예요. 큰 바퀴를 돌리면 힘이 3분의 1로 줄어요.'], show: ['P'], ui: {}},
        go: '왜 그럴까요?',
      },
      {
        k: '돌림힘', h: '두 줄의 돌림힘이<br>똑같아지는 힘이에요', p: '30 N은 축에서 작은 바퀴만큼, 10 N은 그 3배만큼 떨어져 있어요. 30 × 1과 10 × 3이 같아서 어느 쪽으로도 돌지 않아요. 조금만 더 당기면 올라가요. 움직임은 느리게 보여 줘요.',
        s: {k: 3, w: 30}, show: ['P'], lit: ['k', 'w', 'P'], fix: 1, ui: {arm: 1, stop: 1},
      },
      {
        k: '줄의 길이', h: '대신 3배 길게<br>당겨야 해요', p: '두레박이 20 cm 오르는 동안 줄은 60 cm를 당겨요. 힘에 거리를 곱한 <b>일</b>은 양쪽 모두 6 J이에요. 힘은 줄일 수 있어도 일은 줄지 않아요.',
        s: {k: 3, w: 30}, fix: 1, ui: {rect: 1, len: 1},
      },
      {k: '바꿔 보기', free: 1, h: m => well.claim(m), p: '큰 바퀴의 테두리를 끌어 크기를 바꿔 보세요. <b>작은 반지름 × 무게 = 큰 반지름 × 당기는 힘</b>', ui: {len: 1, k: 1}},
      {
        k: '문제', tasks: [
          {
            h: '60 N인 두레박을<br>15 N으로 올려 보세요', p: '큰 바퀴의 테두리를 끌어 크기를 정하고 확인을 눌러 보세요.',
            s: {k: 2, w: 60}, b: {k: 2, w: 60}, show: [], fix: ['w'], ui: {hide: 1, stop: 1, k: 1}, btn: '확인', after: {hide: 0, stop: 0, k: 0, len: 1},
            ok: m => abs(P3(m.s) - 15) < .1, yes: '맞았어요. 4배 큰 바퀴예요', yp: '60 ÷ 15 = 4예요. 대신 두레박을 20 cm 올릴 때마다 줄을 80 cm씩 당겨야 해요.',
            no: ({s}) => `${trim(P3(s), 1)} N이 들어요. ${P3(s) > 15 ? '바퀴를 더 키워' : '바퀴를 더 줄여'} 보세요.`,
          },
          {
            h: '줄을 60 cm 당기면<br>두레박은 몇 cm 오를까요?', p: '이번에는 큰 바퀴가 작은 바퀴의 4배예요.',
            s: {k: 4, w: 30}, show: [], fix: 1, ui: {hide: 1, stop: 1}, after: {hide: 0, stop: 0, len: 1}, ask: ['15 cm', '60 cm', '240 cm'], ok: 0,
            yes: '맞았어요. 15 cm예요', yp: '함께 한 바퀴를 돌 때 작은 바퀴는 큰 바퀴의 4분의 1만큼만 줄을 감아요. 60 ÷ 4 = 15 cm예요.',
            why: ['', '두 바퀴의 크기가 같을 때의 값이에요. 작은 바퀴는 둘레도 짧아요.', '두레박이 그렇게 많이 오르면 힘도 거리도 모두 벌게 돼요. 그럴 수 있을까요?'],
          },
          {
            h: '꽉 조인 나사를<br>돌리기 쉬운 드라이버는?', p: '손으로 쥐고 돌리는 힘은 똑같아요. 나사에 닿는 쇠막대의 굵기도 같아요.',
            s: {k: 3, w: 30}, show: [], lit: [], fix: 1, keep: 1, ui: {tool: 1}, after: {tool: 2}, ask: ['손잡이가 굵은 것', '손잡이가 가는 것', '쇠막대가 긴 것'], ok: 0,
            yes: '맞았어요.<br>손잡이가 굵은 것이에요', yp: '손잡이가 큰 바퀴, 쇠막대가 작은 바퀴인 축바퀴예요. 손이 축에서 멀수록 같은 힘으로 더 세게 돌려요. 수도꼭지와 자동차 핸들도 마찬가지예요.',
            why: ['', '손이 축에 가까워져서 돌리는 효과가 작아져요.', '길이는 축을 따라가는 방향이에요. 손이 축에서 멀어졌을까요?'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo3(m); return [{id: 'k', x: G.cx - G.r * m.s.k * .72, y: G.cy - G.r * m.s.k * .7, r: 40}]; },
    pull(m, id, x, y) { const G = geo3(m); m.set({k: clamp(round(hypot(x - G.cx, y - G.cy) / G.r * 2) / 2, 1, 4)}, 'k'); },
    touch(m) { m.mem.z = null; },
    enter(m) { m.mem = {}; },
    /* u 두레박이 20 cm 가운데 올라온 몫, P 지금 당기는 힘 */
    tick(m) {
      const q = m.mem, {ui, s} = m, off = ui.stop || ui.tool || m.hold;
      q.P = null;
      if (still) { q.u = off ? 0 : 1; return; }
      if (off) q.z = null;
      if (!off) q.u = key(since(m, 'z'), [[0, 0], [.5, 0], [2.4, 1], [5.4, 1], [6.6, 0]]);
      else if (ui.arm) {
        /* 비기는 10 N이면 어디서든 멈춰 있고, 12 N이면 점점 빨리 올라가고, 8 N이면 느려진다 */
        const t = m.t % 9.4, rise = z => (z <= 0 ? 0 : z < 1 ? z * z / 2 : z < 2 ? 1 - (2 - z) ** 2 / 2 : 1), i = [1.5, 2.5, 3.5, 6.6, 7.6, 8.6].filter(v => t >= v).length;
        q.u = .72 * (rise(t - 1.5) - rise(t - 6.6));
        q.P = [10, 12, 8, 10, 8, 12, 10][i];
      } else q.u = ui.hide && !m.task && !m.hold ? key(m.t, [[0, 0], [.8, 0], [2.6, .6], [4.8, .6], [6.4, 0], [7, 0]]) : 0;
    },
    draw(g, w, h, m) {
      const {s, ui, small, A, mem} = m, fs = m.fs, G = geo3(m), {r, cx, cy, gy} = G, R = r * s.k, aw = small ? 5 : 8, u = mem.u || 0, up1 = u * G.s, turn = up1 / r, pull = mem.P ?? P3(s);
      pen.fade(g, 0, 0, w, h, '#d3e8f8', '#f6f8ee');
      if (ui.tool) return tools(g, w, h, m);
      g.fillStyle = '#d7e4be';
      g.beginPath();
      g.moveTo(0, gy - h * .04);
      g.bezierCurveTo(w * .3, gy - h * .13, w * .6, gy + h * .02, w, gy - h * .1);
      g.lineTo(w, h);
      g.lineTo(0, h);
      g.fill();
      g.fillStyle = '#bfa67c';
      g.fillRect(0, gy, w, h - gy);
      pen.line(g, [[0, gy], [w, gy]], '#94b577', small ? 6 : 10);
      /* 우물: 잘라 본 속 */
      const bx = cx - r, W = small ? 62 : 112, wl = max(A.x0 + 4, bx - W / 2), wr = wl + W, sy = gy - (small ? 20 : 38);
      g.fillStyle = '#5b7184';
      g.fillRect(wl, gy - 4, W, h - gy + 4);
      g.fillStyle = '#4f9bc9';
      g.fillRect(wl, h - (small ? 9 : 16), W, small ? 9 : 16);
      const t = small ? 10 : 18;
      for (const x of [wl - t, wr]) for (let q = 0; sy + q * t * .8 < h; q++) pen.box(g, x, sy + q * t * .8, t, t * .8 - 1.4, 2, q % 2 ? '#aab3ba' : '#c1c8ce');
      /* 기둥 */
      for (const d of [-1, 1]) pen.line(g, [[cx + d * r * .35, cy], [cx + d * r * 2.1, gy]], '#8a5a2c', small ? 6 : 11);
      /* 줄: 두레박은 작은 바퀴 왼쪽, 손은 큰 바퀴 오른쪽 */
      const by = gy + (small ? 10 : 26) - up1 + (small ? 0 : 4), hy = cy + R * .2 + (small ? 18 : 30) + min(up1 * s.k, gy - cy - R * .2 - (small ? 30 : 52));
      pen.line(g, [[cx - r, cy], [cx - r, by]], '#7d6a4c', small ? 2.2 : 3.4);
      pen.line(g, [[cx + R, cy], [cx + R, hy]], '#7d6a4c', small ? 2.2 : 3.4);
      /* 바퀴 */
      at(g, cx, cy, turn, 1, () => {
        g.beginPath();
        g.arc(0, 0, R, 0, 7);
        g.fillStyle = 'rgba(214,166,104,.35)';
        g.fill();
        for (let i = 0; i < 8; i++) pen.line(g, [[0, 0], [cos(i * PI / 4) * R * .96, sin(i * PI / 4) * R * .96]], '#a87242', small ? 3 : 5.5);
        g.beginPath();
        g.arc(0, 0, R, 0, 7);
        g.strokeStyle = '#8a5a2c';
        g.lineWidth = small ? 5 : 9;
        g.stroke();
        pen.dot(g, 0, 0, r, '#b98350');
        g.beginPath();
        g.arc(0, 0, r, 0, 7);
        g.strokeStyle = '#7d6a4c';
        g.lineWidth = small ? 3 : 5;
        g.stroke();
        pen.line(g, [[0, 0], [r * .8, 0]], '#8a5a2c', small ? 2 : 3);
      });
      pen.dot(g, cx, cy, small ? 4 : 7, '#46586a');
      /* 두레박 */
      const q = (small ? .5 : .95) * (.8 + s.w / 150);
      at(g, cx - r, by, 0, q, () => {
        g.beginPath();
        g.arc(0, 18, 21, PI, 0);
        g.strokeStyle = '#6b7680';
        g.lineWidth = 3;
        g.stroke();
        pen.area(g, [[-25, 18], [25, 18], [20, 58], [-20, 58]], '#b47a42');
        pen.line(g, [[-24, 28], [24, 28]], '#7b8791', 4);
        pen.line(g, [[-21, 49], [21, 49]], '#7b8791', 4);
        oval(g, 0, 18, 25, 5, '#8fc4e2');
      });
      pen.chip(g, `${num(s.w)} N`, cx - r + (small ? 30 : 48) * (.8 + s.w / 300), min(by + 42 * q, h - 14), fs, {c: '#33424f', W: w});
      /* 손 */
      at(g, cx + R, hy, 0, small ? .55 : 1, () => {
        pen.line(g, [[6, 6], [64, 44]], '#3f78b5', 24);
        pen.box(g, -12, -16, 26, 30, 11, '#f0c7a0');
        for (let i = 0; i < 4; i++) pen.line(g, [[-10, -11 + i * 7], [5, -11 + i * 7]], '#e6b88e', 5.6);
      });
      const f = small ? 1.5 : 3;
      if (!ui.hide) { const x = cx + R + (small ? 16 : 26); pen.arrow(g, x, hy - 24 * (small ? .5 : 1), x, hy - 24 * (small ? .5 : 1) + pull * f, FORCE, small ? 3 : 5); }
      pen.chip(g, ui.hide ? '? N' : `${trim(pull, 1)} N`, cx + R + (small ? 44 : 72), hy - (small ? 14 : 26), fs + 1, {c: FORCET, W: w});
      if (ui.arm) {
        const y = cy;
        pen.line(g, [[cx, y], [cx - r, y]], '#46596a', small ? 4 : 7);
        pen.line(g, [[cx, y], [cx + R, y]], C.green, small ? 4 : 7);
        pen.dot(g, cx, y, small ? 5 : 8, '#23303b');
        pen.chip(g, '1', cx - r / 2, y - (small ? 15 : 24), fs, {c: '#33424f'});
        pen.chip(g, '3', cx + R / 2, y - (small ? 15 : 24), fs, {c: C.green});
        pen.chip(g, '30 N × 1', cx - r - (small ? 38 : 64), cy + (small ? 22 : 40), fs, {c: '#33424f', W: w});
        pen.chip(g, `${pull} N × 3`, cx + R + (small ? 42 : 66), cy - (small ? 13 : 8), fs, {c: C.green, W: w});
      }
      if (ui.len && u > .02) {
        const x1 = wl + (small ? 7 : 12), y1 = gy + (small ? 10 : 30) + (small ? 9 : 17);
        pen.line(g, [[x1, y1], [x1, y1 - up1]], '#fff', small ? 3 : 5);
        pen.chip(g, `${num(20 * u)} cm`, x1 - (small ? 18 : 28), y1 - up1 / 2 - (small ? 14 : 20), fs, {c: '#33424f', W: w});
        const x2 = cx + R + (small ? 70 : 118), y2 = hy + (small ? 14 : 26), H = min(up1 * s.k, gy - cy - R * .2 - (small ? 30 : 52));
        if (!(ui.rect && small)) pen.chip(g, `당긴 줄 ${num(L3(s) * u)} cm`, x2, y2, fs, {c: C.blue, W: w});
        pen.line(g, [[cx + R - (small ? 7 : 12), hy], [cx + R - (small ? 7 : 12), hy - H]], C.blue, small ? 3 : 5);
      }
      if (ui.rect) {
        /* 힘 × 거리의 넓이가 같다 */
        const x0 = A.x0 + (w - A.x0) * (small ? .66 : .68), W0 = w - x0 - (small ? 8 : 34), y0 = A.y0 + (small ? 4 : 14), H = (small ? h - 16 : 250), px = W0 * .8 / 60, py = (H - (small ? 52 : 90)) / 2 / 30;
        pen.box(g, x0, y0, W0, H, 12, 'rgba(255,255,255,.93)');
        const z = x0 + W0 * .1, m1 = y0 + (small ? 22 : 34) + 30 * py, m2 = m1 + (small ? 24 : 42) + 10 * py + (small ? 6 : 10);
        pen.box(g, z, m1 - 30 * py, 20 * px * max(u, .02), 30 * py, 2, 'rgba(70,89,106,.75)');
        pen.box(g, z, m2 - 10 * py, 60 * px * max(u, .02), 10 * py, 2, 'rgba(217,100,12,.75)');
        pen.text(g, small ? '30 N × 20 cm' : '두레박 30 N × 20 cm', z, y0 + (small ? 11 : 17), fs - 1, {al: 'left', halo: 0, c: '#33424f', w: 600});
        pen.text(g, small ? '10 N × 60 cm' : '손 10 N × 60 cm', z, m2 - 10 * py - (small ? 9 : 14), fs - 1, {al: 'left', halo: 0, c: FORCET, w: 600});
        pen.text(g, '넓이가 같아요: 6 J', z, m2 + (small ? 12 : 22), fs - (small ? 1.5 : 0), {al: 'left', halo: 0, c: TURN, w: 600});
      }
      if (ui.k) { const n = well.knobs(m)[0]; pen.knob(g, n.x, n.y, C.green, PI / 4, m.hot === 'k' || m.hold === 'k', small ? 11 : 14); }
    },
  };
  /* 드라이버 셋 */
  function tools(g, w, h, m) {
    const {A, small, ui, fs} = m, W = w - A.x0, z = small ? .74 : 1.5, y0 = small ? 20 : A.y0 + 30, H = h - y0 - (small ? 18 : 30);
    g.fillStyle = '#efdcbb';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i * 74 < h; i++) { pen.line(g, [[0, i * 74], [w, i * 74]], 'rgba(150,105,55,.25)', 1.6); pen.line(g, [[(i * 367) % w, i * 74], [(i * 367) % w, i * 74 + 74]], 'rgba(150,105,55,.25)', 1.6); }
    [['굵은 손잡이', 26, 78], ['가는 손잡이', 12, 78], ['긴 쇠막대', 12, 138]].forEach(([t, r, L], i) => {
      const y = y0 + H * (i + .5) / 3, x = A.x0 + W * (small ? .12 : .16), on = ui.tool === 2 && i === 0;
      if (on) pen.box(g, x - 26 * z, y - 40 * z, W * .8, 80 * z, 14, 'rgba(255,255,255,.75)');
      at(g, x, y, 0, z, () => {
        pen.box(g, 0, -r, 104, r * 2, min(r, 15), ['#d9582f', '#3f78b5', '#3f8f5c'][i]);
        /* 같은 힘으로 비틀 때 꽉 조인 나사가 돌아가는 것은 굵은 손잡이뿐이다. 손잡이의 줄무늬가 따라 돈다 */
        const z = on && !still ? since(m, 'tool') / 1.7 : 0, a = (floor(z) + ease((z - floor(z)) * 1.5)) * PI * .55;
        if (z) for (let q = 0; q < 9; q++) { const v = a + q * PI * 2 / 9, c = cos(v); if (c > .05) { const Y = -sin(v) * r * .92; pen.line(g, [[12, Y], [84, Y]], `rgba(255,255,255,${.42 * min(1, c * 2)})`, 2.2); } }
        else for (let q = -2; q <= 2; q++) pen.line(g, [[12, q * r * .36], [84, q * r * .36]], 'rgba(255,255,255,.35)', 2.2);
        pen.box(g, 104, -4.5, L, 9, 2, '#9aa5ae');
        pen.area(g, [[104 + L, -4.5], [104 + L + 13, -2], [104 + L + 13, 2], [104 + L, 4.5]], '#7b8791');
        pen.line(g, [[-14, 0], [118 + L, 0]], 'rgba(58,74,88,.45)', 1.4);
        if (ui.tool === 2) pen.line(g, [[52, 0], [52, -r]], '#fff', 5);
      });
      pen.text(g, t, x + (130 + L) * z, y, fs, {al: 'left', w: 600, c: '#33424f'});
    });
  }
  Flow.add('A1-02', {parts: [door, share, well]});
})();
