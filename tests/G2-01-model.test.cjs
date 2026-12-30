// G2-01 전기 선속과 가우스 법칙 모형: node --test tests/G2-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G2/01/G2-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('0.2 m² 틀을 200 N/C 에 똑바로 세우면 40, 60° 돌리면 20, 90° 는 0, 뒤집으면 −40', () => {
  near(M.through(200, 0), 40); near(M.through(200, 60), 20); near(M.through(200, 90), 0, 1e-12); near(M.through(200, 180), -40);
  near(M.facing(60), .1);
});

test('그려진 선의 수도 cosθ 를 따른다', () => {
  for (const E of [100, 200, 300, 400]) { assert.equal(M.hits(E, 0), 8 * E / 100); assert.equal(M.hits(E, 60), 4 * E / 100); assert.equal(M.hits(E, 120), 4 * E / 100); assert.equal(M.hits(E, 90), 0); }
});

test('문제: 300 N/C 에서 60° 면 30, 400 N/C 에서 −40 이 되는 각은 120°', () => { near(M.through(300, 60), 30); near(M.through(400, 120), -40); near(300 * .2 * Math.sin(Math.PI / 3), 52, .05); });

test('구를 2배로 키우면 전기장 ¼, 넓이 4배, 곱은 그대로 q/ε₀', () => {
  near(M.field(1, 10), 900); near(M.field(1, 20), 225); near(M.ball(10), .1257, 1e-4); near(M.ball(20), .5027, 1e-4);
  for (const r of [5, 10, 20, 37]) near(M.field(1, r) * M.ball(r), M.gauss(1), .2);
  near(M.gauss(1), 113, .01); near(M.gauss(3), 339, .02); near(M.gauss(6) / 6, 113, .01);
});

test('같은 뿔이 자른 세 조각의 선속은 모두 0.9', () => {
  near(900 * 10e-4, .9); near(225 * 40e-4, .9); near(M.field(1, 30) * 180e-4 * Math.cos(Math.PI / 3), .9);
  near(40 / 10, (20 / 10) ** 2); near(180 * Math.cos(Math.PI / 3) / 10, (30 / 10) ** 2);
});

test('면의 모양이 달라도 나간 선에서 들어온 선을 빼면 1 nC 에 12개', () => {
  for (const q of [1, 2, -1, 3]) for (const P of M.SHAPE) for (const at of [[0, 0], [-4, 3], [3, 2]]) { const c = M.count(P, M.lines([{q, x: at[0], y: at[1]}])); assert.equal(c.net, 12 * q); }
  assert.ok(M.count(M.SHAPE[2], M.lines([{q: 1, x: 0, y: 0}])).into >= 1);     // 봉지는 접힌 곳이 있다
});

test('전하가 바깥에 있으면 들어온 만큼 나간다', () => {
  for (const P of M.SHAPE) for (const [x, y] of [[30, 6], [-34, 4], [0, 27]]) { const c = M.count(P, M.lines([{q: 2, x, y}])); assert.equal(c.net, 0); assert.ok(c.out > 0); }
});

test('전하가 여럿이어도 속에 든 전하만 센다', () => {
  /* 전기장이 0 인 자리를 아슬아슬하게 스치는 선 하나는 어느 쪽으로든 갈 수 있다. 100번 가운데 그런 때가 드물고 차이도 하나뿐인지 본다 */
  let k = 7, miss = 0, all = 0; const rnd = () => (k = k * 16807 % 2147483647) / 2147483647;
  for (let n = 0; n < 100; n++) {
    const cs = [1, 2, 3].map(() => ({q: Math.round(rnd() * 6 - 3), x: rnd() * 56 - 28, y: rnd() * 36 - 18}));
    if (cs.some((a, i) => cs.some((b, j) => i < j && Math.hypot(a.x - b.x, a.y - b.y) < 4))) continue;
    for (const P of M.SHAPE) { if (cs.some(c => P.some(p => Math.hypot(p[0] - c.x, p[1] - c.y) < 1))) continue; const d = Math.abs(M.count(P, M.lines(cs)).net - 12 * M.held(P, cs)); all++; if (d) miss++; assert.ok(d <= 1, JSON.stringify(cs)); }
  }
  assert.ok(all > 200 && miss < all * .005, `${miss}/${all}`);
});

test('문제: +3 과 −2 를 함께 싸면 +1 nC, 선속 113', () => { near(M.gauss(3 - 2), 113, .01); near(339 * M.EPS * 1e9, 3, .001); });
