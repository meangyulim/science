// X32-05 이상 기체의 분배 함수 모형: node --test tests/X32-05-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X32/05/X32-05-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`), rel = (a, b, e) => near(a / b, 1, e);

test('눈금: 번호와 온도 · 밀도가 서로 되돌아간다', () => { rel(M.temp(15), 300, 1e-9); rel(M.temp(-80), 1e-7, 1e-9); rel(M.dens(74), 2.5e25, 1e-9); for (const T of [3e-7, .02, 300]) near(M.temp(M.index(T)) / T, 1, 1e-6); near(M.dindex(2.5e19), 14, 1e-6); });
test('방 안의 공기: λ 19 pm, 사이 3.4 nm, 180분의 1, 분자마다 약 580만 칸', () => { rel(M.lam(300, 0), 1.906e-11, .002); rel(M.gap(2.5e25), 3.42e-9, .001); near(M.gap(2.5e25) / M.lam(300, 0), 180, 1); rel(1 / M.over(300, 2.5e25, 0), 5.8e6, .01); });
test('100배 식히면 λ 가 10배, 전자는 질소보다 226배', () => { rel(M.lam(3, 0) / M.lam(300, 0), 10, 1e-9); near(M.lam(300, 2) / M.lam(300, 0), 226, .5); });
test('문제: 루비듐 2.5×10¹⁹/m³ 는 300 nK 에서 겹침이 1', () => { const ok = []; for (let i = -80; i <= 20; i++) if (Math.abs(Math.log(M.over(M.temp(i), 2.5e19, 1))) < .1) ok.push(M.temp(i)); assert.equal(ok.length, 1); rel(ok[0], 3e-7, 1e-9); rel(M.touch(2.5e19, 1), 3e-7, .01); });
test('문제: 온도 ¼, 부피 ⅛ 이면 겹침은 64배', () => rel(M.over(75, 8e25, 0) / M.over(300, 1e25, 0), 64, 1e-9));
test('문제: 구리 속 전자는 상온에서도 심하게 겹친다', () => { rel(M.lam(300, 2), 4.30e-9, .002); rel(M.gap(8.5e28), 2.27e-10, .005); assert.ok(M.over(300, 8.5e28, 2) > 5000); });
test('물결을 모두 더하면 e^(−πx²/λ²) 의 구름', () => { for (const s of [1, 3]) for (const x of [0, .3, .8]) near(M.pile(x, s, 6 * s, 200), Math.exp(-s * s * x * x / 2), 1e-3); });
test('F 의 기울기가 압력이고 PV = RT', () => { for (const [V, T] of [[10, 400], [25, 300], [60, 150]]) { const P = -(M.free(V + .01, T) - M.free(V - .01, T)) / .02 * 1000; rel(P, M.press(V, T), 1e-5); } near(M.press(24.9, 300), 100, .3); near(M.cells(25, 300) / 1e5, 3.24, .02); near(M.free(25, 300), -34.1, .1); });
test('세어서 얻은 엔트로피가 표 값 · 잰 값과 같다', () => { M.NOBLE.forEach((g, i) => near(M.counted(i), g.S, .1)); near(M.NEON.S, 96.45, .02); near(M.NEON.S, M.NEON.got, .1); near(M.NEON.q, 8960, 30); });
test('같은 기체끼리는 칸막이를 빼도 그대로, 다른 기체는 2R ln 2', () => { near(2 * 2 * M.R * Math.log(M.cells(50, 300, M.HE, 2 * M.NA) / M.cells(25, 300)), 0, 1e-9); near(2 * (M.entropy(50, 300) - M.entropy(25, 300)), 11.5, .05); near(M.mix, 11.5, .05); });
test('문제: 단열로 400 K 10 L → 100 K 는 80 L', () => { rel(M.cells(80, 100), M.cells(10, 400), 1e-9); rel(M.entropy(80, 100), M.entropy(10, 400), 1e-9); });
test('문제: 칸의 수가 T 의 a 제곱에 비례하면 평균 에너지는 a·kT (3/2, 3)', () => { const U = a => { const f = T => a * Math.log(T), T = 300; return T * T * (f(T + .1) - f(T - .1)) / .2 / T; }; near(U(1.5), 1.5, 1e-6); near(U(3), 3, 1e-6); });
test('속력 분포: 다 더하면 1, 가장 흔한 속력은 √(2kT/m)', () => { let a = 0; for (let i = 0; i < 6000; i++) a += M.maxwell((i + .5) / 1000) / 1000; near(a, 1, 1e-6); assert.ok(M.maxwell(1) > M.maxwell(.98) && M.maxwell(1) > M.maxwell(1.02)); assert.equal(M.maxwell(0), 0); });
