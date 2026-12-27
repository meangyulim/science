// M35-01 악기의 정상파 모형: node --test tests/M35-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/M35/01/M35-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('66 cm 줄의 정상파는 파장이 132 cm, 굵은 줄은 110 Hz', () => { near(M.lamS(0), 1.32); near(M.freqS(0, 0), 110); near(M.run(0), 145.2); });

test('열두 번째 칸은 절반(2배, 한 옥타브), 일곱째 칸은 약 ⅔(1.5배), 다섯째 칸은 약 ¾', () => {
  near(M.len(12), .33); near(M.freqS(12, 0), 220); near(M.len(7) / M.LEN, 2 / 3, .002); near(M.freqS(7, 0) / 110, 1.5, .002); near(M.len(5) / M.LEN, 3 / 4, .001);
});

test('음 이름', () => {
  assert.equal(M.note(M.freqS(0, 0)), '라'); assert.equal(M.note(M.freqS(7, 0)), '미'); assert.equal(M.note(M.freqS(3, 0)), '도'); assert.equal(M.note(M.freqS(0, 1)), '솔'); assert.equal(M.note(M.freqS(5, 1)), '도'); assert.equal(M.note(M.freqS(0, 2)), '미');
  near(M.freqS(5, 1), 261.6, .1);
});

test('같은 길이면 막힌 관은 열린 관보다 한 옥타브 낮다', () => {
  for (const L of [.1, .25, .5]) near(M.freqP(L, 0), 2 * M.freqP(L, 1));
  near(M.freqP(.25, 1), 340); near(M.freqP(.25, 0), 680); near(M.lamP(.17, 1), .68); near(M.freqP(.17, 1), 500);
});

test('막힌 끝은 마디, 열린 끝은 배', () => { near(M.sway(0, 1), 0); near(M.sway(1, 1), 1); near(Math.abs(M.sway(0, 0)), 1); near(M.sway(.5, 0), 0, 1e-12); near(Math.abs(M.sway(1, 0)), 1); });

test('500 Hz 소리굽쇠에는 17 cm 와 51 cm 관이 크게 울리고, 두 자리의 차이는 반파장', () => {
  near(M.ring(.17, 500), 1, 1e-9); near(M.ring(.51, 500), 1, 1e-9); assert.ok(M.ring(.34, 500) < .1);
  let best = []; for (let L = 10; L <= 70; L++) { const r = M.ring(L / 100, 500); if (r > M.ring((L - 1) / 100, 500) && r > M.ring((L + 1) / 100, 500)) best.push(L); }
  assert.deepEqual(best, [17, 51]); near(500 * 2 * .34, M.V);
});
