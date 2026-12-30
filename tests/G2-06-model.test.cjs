// G2-06 유전체와 전기 용량 모형: node --test tests/G2-06-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G2/06/G2-06-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('비었을 때 100 pF, 120 V, 12 nC, 120 kV/m', () => { near(M.cap(0), 100); near(M.charge(0, 0), 12); near(M.inside(0, 0), 120); near(M.bound(0, 0), 0); });

test('전원을 떼고 종이를 끼우면 전하는 그대로, 전압은 30 V, 겉의 전하는 9 nC', () => { near(M.charge(1, 0), 12); near(M.volt(1, 0), 30); near(M.inside(1, 0), 30); near(M.bound(1, 0), 9); near(M.charge(1, 0) - M.bound(1, 0), 3); });

test('전원을 이어 두면 전압은 그대로, 전하는 48 nC', () => { near(M.volt(1, 1), 120); near(M.charge(1, 1), 48); near(M.bound(1, 1), 36); near(M.inside(1, 1), 120); });

test('어느 쪽이든 전기 용량은 유전 상수배', () => { for (let m = 0; m < 3; m++) for (const s of [0, 1]) near(M.charge(m, s) / M.volt(m, s) * 1000, M.cap(m)); near(M.cap(1), 400); });

test('겉의 전하가 가린 나머지가 속의 전기장을 만든다', () => { for (let m = 0; m < 3; m++) for (const s of [0, 1]) near((M.charge(m, s) - M.bound(m, s)) / M.Q0 * 120, M.inside(m, s), 1e-9); });

test('문제: 유리를 끼우고 120 V 에 이으면 600 pF, 72 nC', () => { near(M.cap(2), 600); near(M.charge(2, 1), 72); });

test('문제: 전압이 20 V 가 되는 것은 유리를 끼우고 전원을 떼었을 때뿐', () => { const ok = []; for (let m = 0; m < 3; m++) for (const s of [0, 1]) if (M.volt(m, s) === 20) ok.push([m, s]); assert.deepEqual(ok, [[2, 0]]); });

test('넓이의 절반: 200 + 50 = 250 pF', () => { assert.deepEqual(M.parts(0, 50), [200, 50]); near(M.half(0, 50), 250); });

test('틈의 절반: 800 과 200 을 한 줄로 이은 160 pF. 전압은 24 V 와 96 V', () => { assert.deepEqual(M.parts(1, 50), [800, 200]); near(M.half(1, 50), 160); const [a, b] = M.split(50); near(a, 24); near(b, 96); });

test('조금 채우면 100 pF, 꽉 채우면 400 pF 에 가까워진다', () => { for (const w of [0, 1]) { near(M.half(w, 1e-6), 100, 1e-4); near(M.half(w, 100 - 1e-6), 400, 1e-3); for (let x = 10; x < 90; x += 10) assert.ok(M.half(w, x + 10) > M.half(w, x)); } });

test('가운데에 띄워도 같다: 빈 틈 둘을 한 줄로 이어도 용량은 그대로', () => { const g = .25, a = 100 / g; near(1 / (1 / a + 1 / a + 1 / 800), 160); });

test('종이가 들어갈수록 에너지가 줄어든다: 720 → 288 → 180 nJ', () => { near(M.pull(0), 720); near(M.pull(50), 288); near(M.pull(100), 180); near(M.energy(0, 0), 720); near(M.energy(1, 0), 180); });

test('문제: 220 pF 이 되는 것은 40% 넣었을 때', () => { const ok = []; for (let x = 10; x <= 90; x += 10) if (Math.abs(M.half(0, x) - 220) < .01) ok.push(x); assert.deepEqual(ok, [40]); });

test('문제: 0.1 mm 종이는 1600 V 까지 견딘다. 연료가 가득 차면 용량은 2배', () => { near(M.limit(.1), 1600); near(M.fuel(100), 200); near(M.fuel(30), 130); });
