// X33-04 광자 기체 모형: node --test tests/X33-04-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X33/04/X33-04-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`), rel = (a, b, e = 1e-9) => near(a / b, 1, e);

test('복사 상수: 4σ/c 가 플랑크 식을 모두 더한 값과 같다', () => { let s = 0; for (let i = 0; i < 4000; i++) { const x = (i + .5) / 100; s += x ** 3 / (Math.exp(x) - 1) / 100; } rel(8 * Math.PI * s * (1.380649e-23) ** 4 / (6.62607015e-34 * 299792458) ** 3, M.A, 1e-4); rel(M.A, 7.5657e-16, 1e-4); });
test('온도 2배: 광자 수 8배, 에너지와 압력 16배, 한 광자의 평균 에너지 2배(2.70 kT)', () => { rel(M.count(2000, 1), 8 * M.count(1000, 1)); rel(M.dens(2000), 16 * M.dens(1000)); rel(M.press(2000), 16 * M.press(1000)); rel(M.dens(1000) * 1e-6 / M.count(1000, 1) / (1.380649e-23 * 1000), 2.701, 1e-3); });
test('부피만 키우면 압력은 그대로, 에너지는 부피만큼. P = U/3V', () => { rel(M.energy(1400, 4), 4 * M.energy(1400, 1)); for (const T of [1000, 1700]) for (const V of [.5, 3]) rel(M.press(T), M.energy(T, V) / 3 / V); });
test('⅓: 모든 방향의 cos² 평균', () => { let s = 0; const N = 20000; for (let i = 0; i < N; i++) { const c = -1 + 2 * (i + .5) / N; s += c * c; } near(s / N, 1 / 3, 1e-6); });
test('문제: 압력 16배, 에너지 8배는 눈금에서 2000 K, 0.5 L 하나', () => { const ok = []; for (let T = 1000; T <= 2000; T += 50) for (let V = .5; V <= 4; V += .5) if (Math.abs(M.press(T) / M.press(1000) - 16) < .1 && Math.abs(M.energy(T, V) / M.energy(1000, 1) - 8) < .05) ok.push([T, V]); assert.deepEqual(ok, [[2000, .5]]); });
test('문제: 온도를 그대로 두고 부피 2배, 3 μJ 의 빛이면 벽이 4 μJ 을 준다(TΔS 로도 같다)', () => { near(M.heat(3, 2), 4); near(1500 * (M.entropy(6, 1500) - M.entropy(3, 1500)), 4); });
test('태양 한가운데: 빛의 압력은 전체의 약 2000분의 1, 온도 2배면 비율은 8배', () => { rel(1 / M.share(1.5e7), 2075, .01); rel(M.share(3e7) / M.share(1.5e7), 8); rel(M.lightP(M.tie), M.gasP(M.tie), 1e-9); near(M.tie / 1e8, 1.91, .02); });
test('우주: 3000 K 이 1100배 늘어나면 2.73 K, 1 cm³ 에 약 410개, 봉우리 1.06 mm', () => { near(M.temp(1100), 2.727, .001); near(M.count(2.7255, .001), 411, 1); near(M.peak(M.temp(1100)) / 1000, 1.0625, .001); near(M.peak(3000), .966, .001); });
test('VT³ 이 그대로: 광자 수와 엔트로피가 지켜진다', () => { for (const a of M.AS) { rel(M.many(a), M.many(1)); rel(M.entropy(M.energy(M.temp(a), a ** 3), M.temp(a)), M.entropy(M.energy(3000, 1), 3000)); } });
test('일과 에너지: 늘어나며 한 일만큼 에너지가 준다(작은 걸음으로 적분)', () => { let U = 1, V = 1; const n = 20000; for (let i = 0; i < n; i++) { const d = 7 / n, k = U - U / (3 * V) * d / 2; U -= k / (3 * (V + d / 2)) * d; V += d; } rel(U, .5, 1e-6); });
test('문제: γ = 4/3 인 기체와 같은 식, 단원자 기체는 더 빨리 식는다', () => { rel(M.gasT(7, 4 / 3), M.temp(7)); rel(M.gasT(7, 5 / 3), 3000 / 49); for (const a of [2, 9]) rel(M.press(M.temp(a)) * (a ** 3) ** (4 / 3), M.press(3000)); });
test('문제: 30 K 은 눈금 100배 하나, 2배 늘면 에너지 밀도는 16분의 1', () => { assert.deepEqual(M.AS.filter(a => Math.abs(M.temp(a) - 30) < .5), [100]); rel(M.dens(M.temp(2)) / M.dens(3000), 1 / 16); });
test('늘어난 배수 막대는 눈금에서 꼭 맞고 늘 커진다', () => { M.AS.forEach((a, k) => rel(M.grow(k), a, 1e-12)); for (let k = 0; k < M.KM; k += .1) assert.ok(M.grow(k + .1) > M.grow(k)); });
test('광자를 고르는 표: 평균이 2.70', () => { let s = 0; for (let i = 0; i < 2000; i++) s += M.pick((i + .5) / 2000); near(s / 2000, 2.701, .01); });
