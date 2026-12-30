// B1-12 축전기의 연결 모형: node --test tests/B1-12-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/B1/12/B1-12-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('6 μF 하나는 12 V 에서 72 μC. 똑같은 둘은 병렬 144, 직렬 36 μC', () => { near(M.C1 * M.V0, 72); near(M.total(0, 6), 12); near(M.charge(0, 6), 144); near(M.total(1, 6), 3); near(M.charge(1, 6), 36); });

test('6 μF 과 3 μF 직렬: 2 μF, 24 μC, 4 V + 8 V', () => { near(M.total(1, 3), 2); near(M.charge(1, 3), 24); const [a, b] = M.volts(1, 3); near(a, 4); near(b, 8); assert.deepEqual(M.volts(0, 3), [12, 12]); near(M.charge(0, 3), 108); });

test('직렬이면 언제나 가장 작은 것보다 작고, 병렬이면 가장 큰 것보다 크다', () => {
  for (let c = 2; c <= 12; c++) { assert.ok(M.total(1, c) < Math.min(6, c)); assert.ok(M.total(0, c) > Math.max(6, c)); const [a, b] = M.volts(1, c); near(a + b, 12); near(1 / M.total(1, c), M.gap(6) + M.gap(c)); near(a / b, M.gap(6) / M.gap(c)); }
});

test('문제: 6 μF 과 12 μF 직렬이면 4 μF, 48 μC. 12 μF 에는 4 V, 6 μF 에는 8 V', () => { near(M.total(1, 12), 4); near(M.charge(1, 12), 48); const [a, b] = M.volts(1, 12); near(a, 8); near(b, 4); });

test('문제: 6 μF 셋은 모두 병렬 18, 모두 직렬 2, 둘은 직렬로 하나는 병렬로 9', () => { near(M.total(0, M.total(0, 6)), 18); near(M.total(1, M.total(1, 6)), 2); near(M.total(0, M.total(1, 6)), 9); });

test('문제: 전체 2 μF 은 직렬에 3 μF 일 때뿐', () => { const ok = []; for (const w of [0, 1]) for (let c = 2; c <= 12; c++) if (Math.abs(M.total(w, c) - 2) < 1e-6) ok.push([w, c]); assert.deepEqual(ok, [[1, 3]]); });

test('6 V 로 충전한 2 μF 을 빈 1 μF 에 이으면 4 V, 8 + 4 μC, 36 → 24 μJ', () => { const s = M.share(2, 1); near(s.q, 12); near(s.t, 3); near(s.V, 4); near(s.q1, 8); near(s.q2, 4); near(s.u0, 36); near(s.u, 24); near(s.lost, 12); });

test('똑같은 빈 축전기에 이으면 에너지는 절반', () => { const s = M.share(2, 2); near(s.V, 3); near(s.u, 18); near(s.u0, 36); });

test('잃는 에너지는 저항과 상관없이 같다', () => { for (const r of [.2, 1, 5]) near(M.heat(2, 1, 6, r), 12, 1e-3); });

test('이은 직후에는 6 V 와 0 V, 오래 지나면 둘 다 4 V', () => { const a = M.during(2, 1, 6, 1, 0), b = M.during(2, 1, 6, 1, 20); near(a[0], 6); near(a[1], 0); near(b[0], 4, 1e-6); near(b[1], 4, 1e-6); const c = M.during(2, 1, 6, 1, .5); near(2 * c[0] + c[1], 12); });

test('문제: 10 V 로 충전한 3 μF 과 빈 2 μF 은 6 V', () => { const s = M.share(3, 2, 10); near(s.q, 30); near(s.V, 6); near(s.u / s.u0, .6); });

test('문제: 6 V 인 2 μF 과 1 μF 을 거꾸로 이으면 2 V, 54 → 6 μJ', () => { const s = M.flip(2, 1, 6); near(s.q, 6); near(s.V, 2); near(s.u0, 54); near(s.u, 6); });

test('문제: 같아진 전압이 2 V 가 되는 둘째 축전기는 4 μF', () => { const ok = [1, 2, 3, 4, 5, 6].filter(b => Math.abs(M.share(2, b).V - 2) < 1e-6); assert.deepEqual(ok, [4]); });
