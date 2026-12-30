// G3-02 이중 슬릿 무늬의 밝기 모형: node --test tests/G3-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G3/02/G3-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('파장 600 nm, 간격 0.2 mm, 2 m 앞이면 밝은 줄은 6 mm마다, 1 mm마다 60°씩 어긋난다', () => {
  near(M.gap(.2), 6); near(M.phase(1), 60); near(M.phase(3), 180); near(M.phase(6), 360);
});

test('똑같은 두 빛을 합치면 어긋난 각에 따라 4, 3, 2, 1, 0배', () => {
  for (const [f, I] of [[0, 4], [60, 3], [90, 2], [120, 1], [180, 0], [360, 4]]) { near(M.bright(1, f), I); near(M.bright(1, f), 4 * Math.cos(f * Math.PI / 360) ** 2); }
  near(M.arrow(1, 90), Math.SQRT2);
});

test('스크린 전체로 평균하면 언제나 두 빛을 따로 비춘 밝기의 합이다', () => {
  for (const r of [0, .3, .5, 1]) near(M.mean(r), 1 + r * r, 1e-9);
});

test('한쪽 빛의 밝기를 4분의 1로 줄이면 밝은 줄 2.25배, 어두운 줄 0.25배', () => {
  const r = Math.sqrt(1 / 4);
  near(M.bright(r, 0), 2.25); near(M.bright(r, 180), .25);
});

test('폭 0.1 mm, 간격 0.3 mm: 덮개는 12 mm까지, 줄은 4 mm마다, 세 번째 줄이 빠져 5줄', () => {
  near(M.cover(.1), 12); near(M.gap(.3), 4);
  assert.equal(M.missing(.1, .3), 3); assert.equal(M.lines(.1, .3), 5);
  near(M.real(12, .1, .3), 0, 1e-12); near(M.comb(12, .3), 1, 1e-12); assert.ok(M.real(8, .1, .3) > .1);
});

test('폭을 넓히면 줄 사이는 그대로인데 덮개가 좁아져 보이는 줄이 준다', () => {
  assert.equal(M.lines(.06, .3), 9); assert.equal(M.lines(.12, .3), 5);
  assert.equal(M.missing(.1, .4), 4); assert.equal(M.lines(.1, .4), 7);
  assert.equal(M.missing(.08, .4), 5); near(M.gap(.4), 3); near(M.cover(.08), 15);
});

test('조각 화살표를 이은 길이가 회절 무늬의 식과 같고, 첫 어둠에서 한 바퀴 말려 0이 된다', () => {
  const len = (x, n) => { const P = M.chain(x, .1, n), e = P[n]; return Math.hypot(e[0], e[1]); };
  near(len(0, 12), 1); near(len(12, 12), 0, 1e-12);
  for (const x of [2, 5, 9, 15, 18]) near(len(x, 4000) ** 2, M.env(x, .1), 1e-5);
});
