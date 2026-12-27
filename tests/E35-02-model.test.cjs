// E35-02 별빛의 스펙트럼: node --test tests/E35-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E35/02/E35-02-model.js');
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const [H, HE, NA, MG, CA, FE] = [0, 1, 2, 3, 4, 5];

test('수소의 선은 보어의 계단 차이와 맞고, 나트륨은 노란빛 2.10 eV 를 삼킨다', () => {
  M.EL[H].L.forEach((L, i) => near(M.photon(L), 13.6 * (1 / 4 - 1 / (i + 3) ** 2), .01));
  near(M.photon(589.3), 2.1, .01); assert.equal(M.name(589.3), '노란빛'); assert.equal(M.name(393.4), '보랏빛'); assert.equal(M.name(656.3), '빨간빛');
});

test('기체 층을 하나 지날 때마다 그 색의 빛이 절반이 된다', () => {
  assert.equal(M.left(0), 1); assert.equal(M.left(1), .5); assert.equal(M.left(3), .125);
});

test('수소가 눈에 보이는 색을 삼킬 준비는 약 1만 K 에서 가장 잘 된다', () => {
  let at = 0, best = 0; for (let T = 4000; T <= 25000; T += 50) if (M.ready(H, T) > best) { best = M.ready(H, T); at = T; }
  assert.ok(at > 9400 && at < 10400, `${at}`); assert.ok(best < 1e-4);
});

test('태양에서는 칼슘이 훨씬 적은데도 칼슘 선이 수소 선보다 진하다', () => {
  assert.ok(M.EL[H].many / M.EL[CA].many > 4e5);
  assert.ok(M.count(CA, 5800) / M.count(H, 5800) > 200);
  assert.ok(M.deep(CA, 5800) > M.deep(H, 5800));
});

test('태양 같은 별에서는 헬륨 선이 안 보이고, 2만 K 별에서는 헬륨만 새로 보이고 금속 선이 사라진다', () => {
  assert.deepEqual([H, HE, NA, MG, CA, FE].map(e => M.seen(e, 5800)), [true, false, true, true, true, true]);
  assert.deepEqual([H, HE, NA, MG, CA, FE].map(e => M.seen(e, 20000)), [true, true, false, false, false, false]);
  for (let e = 0; e < 6; e++) for (let T = 4000; T <= 20000; T += 500) { const d = M.deep(e, T); assert.ok(d >= 0 && d <= 1); assert.ok(M.ready(e, T) >= 0 && M.ready(e, T) <= 1); }
});
