// X33-01 페르미 분포와 보스 분포 모형: node --test tests/X33-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X33/01/X33-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`), rel = (a, b, e) => near(a / b, 1, e);

test('알갱이 둘과 칸 셋: 9, 6, 3 가지. 같은 칸에서 만나는 비율 1/3, 1/2, 0', () => { assert.deepEqual([2, 1, 0].map(k => M.ways(k).length), [9, 6, 3]); near(M.meet(2), 1 / 3); near(M.meet(1), .5); assert.equal(M.meet(0), 0); });
test('가중치를 더해 얻은 평균이 분포 식과 같다', () => { for (const w of [.1, .5, .8]) { const x = -Math.log(w); near(M.ledger(w, 1), M.fill(x, 0), 1e-12); near(M.ledger(w, 400), M.fill(x, 1), 1e-9); } near(M.fill(Math.LN2, 0), 1 / 3, 1e-12); near(M.fill(Math.LN2, 1), 1, 1e-12); });
test('전자: μ 에서는 온도와 상관없이 ½, 위와 아래가 대칭, 0 K 에 가까우면 계단', () => { for (const T of [100, 300, 1500]) { near(M.mean(0, T, 0), .5); for (const e of [30, 120]) near(M.mean(e, T, 0) + M.mean(-e, T, 0), 1, 1e-12); } assert.ok(M.mean(-20, 5, 0) > .999999 && M.mean(20, 5, 0) < 1e-6); });
test('칸이 드물게 차면 셋이 같아진다(x = 3 에서 0.047, 0.050, 0.052)', () => { near(M.fill(3, 0), .0474, 1e-4); near(M.fill(3, 2), .0498, 1e-4); near(M.fill(3, 1), .0524, 1e-4); rel(M.fill(8, 0), M.fill(8, 1), .001); });
test('문제: 190 meV 위의 칸이 10% 차는 온도는 눈금 50 K 에서 1000 K 하나', () => { const ok = []; for (let T = 100; T <= 1500; T += 50) if (Math.round(M.mean(190, T, 0) * 100) === 10) ok.push(T); assert.deepEqual(ok, [1000]); });
test('문제: 보손 둘이 모두 바닥에 있을 확률 4/7, 이름표가 있으면 4/9', () => { near(M.pair(.5)[0], 4 / 7); let Z = 0, a = 0; for (const i of [0, 1]) for (const j of [0, 1]) { const w = .5 ** (i + j); Z += w; if (!i && !j) a += w; } near(a / Z, 4 / 9); });
test('보손과 고전 입자는 μ 아래의 칸을 재지 않아 값이 늘 유한하다', () => { for (const k of [1, 2]) for (let e = -200; e <= 400; e += 50) { const v = M.mean(e, 1500, k); assert.ok(v > 0 && v < 10, `${v}`); } });
test('g_{3/2}: 급수로 그대로 더한 값과 같다', () => { for (const a of [.05, .3, .79, .81, 2]) { let s = 0; for (let l = 1; l < 4000; l++) s += Math.exp(-a * l) / l ** 1.5; near(M.poly(a), s, 2e-4); } });
test('루비듐 1 cm³에 2.8×10¹³개면 170 nK, 위 칸의 정원과 전체가 같다', () => { near(M.crit(2.8), 170, .6); rel(M.room(M.crit(2.8)), 2.8, 1e-9); });
test('문제: 바닥 칸 65% 는 눈금 5 nK 에서 85 nK 하나', () => { const ok = []; for (let T = 10; T <= 400; T += 5) if (Math.round(M.ground(T, 2.8) * 100) === 65) ok.push(T); assert.deepEqual(ok, [85]); });
test('문제: 밀도 8배면 T_c 는 4배', () => rel(M.crit(8 * .4) / M.crit(.4), 4, 1e-9));
test('문제: 10 μm 상자의 칸 간격은 170 nK 의 200분의 1', () => near(170 / M.gap(1e-5), 205, 3));
test('위 칸의 정원: 상자의 칸을 하나씩 세어도 상자가 크면 2.612 V/λ³ 에 다가간다', () => { const count = L => { let s = 0; const N = Math.ceil(3.2 * L); for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) for (let k = -N; k <= N; k++) { const q = i * i + j * j + k * k; if (q) s += 1 / (Math.exp(Math.PI * q / L / L) - 1); } return s / L ** 3; }; const a = count(8), b = count(16); assert.ok(Math.abs(b - M.Z32) < Math.abs(a - M.Z32)); near(2 * b - a, M.Z32, .03); });
test('μ: T_c 까지 올라와 그 아래에서는 바닥에 멈춘다. 뜨거우면 고전 값', () => { assert.equal(M.depth(.7), 0); assert.ok(M.depth(1.2) > 0 && M.depth(2) > M.depth(1.2)); rel(Math.exp(-M.depth(20)), M.Z32 / 20 ** 1.5, .02); });
test('위 칸 입자의 에너지: 평균이 적분과 같다(바닥에 몰린 뒤 0.770 kT)', () => { let s = 0; for (let i = 0; i < 4000; i++) s += M.energy((i + .5) / 4000, 0); near(s / 4000, 1.5 * 1.3415 / 2.6124, .01); });
