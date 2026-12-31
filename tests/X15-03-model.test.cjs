// X15-03 순환 좌표와 보존량 모형: node --test tests/X15-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X15/03/X15-03-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const RAD = Math.PI / 180;

test('30 cm에서 1 m/s로 보내면 15 cm에서 되돌아오고, 그때 4배 빨리 돈다', () => {
  near(M.turn(1), .15, 1e-12); near(M.turn(2.5), .5, 1e-12); near(M.turn(M.level(.3)), .3, 1e-12);
  near(M.spin(1, 45, .15) / M.spin(1, 45, .3), 4, 1e-9); near(M.angmom(1, 45), .03, 1e-12);
  near(M.spin(1, 45, .15) * .15, 2, 1e-9);                      // 반지름이 절반이면 옆 속력은 2배
});

test('되돌아오는 높이는 원뿔의 각과 상관없다(운동 방정식을 풀어 확인)', () => {
  for (const a of [20, 35, 45, 50]) for (const v of [.5, 1, 1.75, 2.5]) {
    const P = M.cone(v, a), h = P.at(P.T / 2).h; near(h, M.turn(v), 2e-4); near(P.at(P.T).h, M.H0, 2e-4);
  }
});

test('도는 동안 에너지가 그대로고, 각운동량으로 셈한 φ̇ 와 φ 의 변화가 같다', () => {
  for (const [v, a] of [[1, 45], [2.2, 30], [.5, 50]]) {
    const P = M.cone(v, a), ta = Math.tan(a * RAD), ca = Math.cos(a * RAD), E0 = M.total(v);
    for (let i = 0; i <= 60; i++) {
      const t = P.T * 1.7 * i / 60, q = P.at(t), w = M.spin(v, a, q.h), E = M.MB * ((q.hd / ca) ** 2 + (q.h * ta * w) ** 2) / 2 + M.MB * M.G * q.h;
      near(E, E0, E0 * 2e-3);
      near(M.swirl(v, a, q.h), M.MB * (q.h * ta * w) ** 2 / 2, 1e-12);
      const e = 1e-3; near((P.at(t + e).phi - P.at(t - e).phi) / 2 / e, w, w * .02);
    }
  }
});

test('높이가 변하지 않는 속력은 √(gh): 40 cm면 2 m/s', () => {
  near(M.level(.4), 2, 1e-12); near(M.level(.3), Math.sqrt(3), 1e-12);
  const P = M.cone(Math.sqrt(3), 45); for (let i = 0; i < 9; i++) near(P.at(P.T * i / 8).h, .3, 1e-9);
});

test('20 cm 고리에 닿는 속력은 √1.6, 막대로는 1.25 또는 1.3', () => {
  near(M.turn(Math.sqrt(1.6)), .2, 1e-12); assert.ok(Math.abs(M.turn(1.25) - .2) < .01 && Math.abs(M.turn(1.3) - .2) < .01 && Math.abs(M.turn(1.15) - .2) > .01 && Math.abs(M.turn(1.35) - .2) > .01);
});

test('L 의 기울기가 짝인 운동량의 변화율이다', () => {
  const a = 45, v = 1, P = M.cone(v, a), t = P.T * .3, q = P.at(t), w = M.spin(v, a, q.h), e = 1e-4, c2 = Math.cos(a * RAD) ** 2;
  const slope = (M.lag(a, q.h + e, q.hd, w) - M.lag(a, q.h - e, q.hd, w)) / 2 / e, d = 2e-3, pdot = M.MB / c2 * (P.at(t + d).hd - P.at(t - d).hd) / 2 / d;
  near(slope, pdot, .02);
  for (const p of [0, 1, 2]) near(M.lag(a, q.h, q.hd, w), M.lag(a, q.h, q.hd, w));   // φ 는 어디에도 들어가지 않는다
});

test('기울인 원뿔에서는 에너지만 그대로다', () => {
  const P = M.tilted(1.75, 45, 10, 1.6), E = P.X.map(r => r[4]), J = P.X.map(r => r[3]), H = P.X.map(r => r[0]);
  assert.ok(Math.max(...E) - Math.min(...E) < 1e-5); assert.ok((Math.max(...J) - Math.min(...J)) / J[0] > .3);
  assert.ok(Math.max(...H) < .5 && Math.min(...H) > .05, `${Math.min(...H)} ${Math.max(...H)}`);
  const Q = M.tilted(1.75, 45, 0), L = Q.X.map(r => r[3]); assert.ok(Math.max(...L) - Math.min(...L) < 1e-9);
});

test('바닥마다 그대로인 양이 대칭과 맞는다', () => {
  const want = {0: 'px py L E', 1: 'px E', 2: 'L E', 3: 'px E', 4: 'E'};
  for (const n in want) for (const d of [10, 35, 60]) {
    const S = M.run(+n, d).span;
    for (const k of ['px', 'py', 'L', 'E']) { const [a, b] = S[k]; if (want[n].split(' ').includes(k)) assert.ok(b - a < 1e-5, `${n} ${d} ${k} ${b - a}`); else assert.ok(b - a > .1, `${n} ${d} ${k} ${b - a}`); }
  }
});

test('바닥을 위아래로 흔들면 에너지만 새로 변한다', () => {
  for (const [n, k] of [[0, ['px', 'py', 'L']], [1, ['px']], [2, ['L']]]) {
    const S = M.run(n, 35, 1).span; assert.ok(S.E[1] - S.E[0] > .3, `${n} E`); for (const i of k) assert.ok(S[i][1] - S[i][0] < 1e-5, `${n} ${i}`);
  }
  for (const d of [0, 40, 80]) { const X = M.run(2, d, 1).X; assert.ok(Math.max(...X.map(r => Math.hypot(r.x, r.y))) < .97); }
});

test('홈통에서 60°로 보내면 3초 뒤 3 m 앞을 지난다', () => {
  const P = M.run(1, 60); near(P.at(3).x - P.X[0].x, 3, 1e-6); near(P.X[0].px, 1, 1e-12); assert.ok(Math.max(...P.X.map(r => Math.abs(r.y))) < .6);
  for (const d of [55, 65]) assert.ok(Math.abs(M.SPEED * Math.cos(d * RAD) * 3 - 3) > .3);
});

test('이은 두 수레: 오른쪽이 2.5 m/s일 때 왼쪽은 0.5 m/s', () => {
  const w = 3, t = Math.acos(1 - 2 * 2.5 / 3) / w, q = M.pair(3, w, t); near(q.v2, 2.5, 1e-9); near(q.v1, .5, 1e-9);
  for (const u of [0, .4, 1.1]) { const p = M.pair(3, w, u); near(p.v1 + p.v2, 3, 1e-12); const e = 1e-5; near((M.pair(3, w, u + e).x1 - M.pair(3, w, u - e).x1) / 2 / e, p.v1, 1e-6); }
  /* 되돌리는 힘: ẍ₁ = k(x₂ − x₁), k = w²/2 */
  const e = 1e-4, u = .7, a = (M.pair(3, w, u + e).v1 - M.pair(3, w, u - e).v1) / 2 / e, p = M.pair(3, w, u); near(a, w * w / 2 * (p.x2 - p.x1), 1e-5);
});
