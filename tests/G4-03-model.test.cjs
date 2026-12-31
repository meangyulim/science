// G4-03 상대론적 속도 덧셈 모형: node --test tests/G4-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G4/03/G4-03-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('0.8c 에 0.8c 를 더하면 1.6 ÷ 1.64 = 0.976c', () => {
  near(M.plain(.8, .8), 1.6); near(M.share(.8, .8), 1.64);
  near(M.add(.8, .8), .97561, 1e-5);
  near(M.add(.5, .5), .8);                       // 문제: 마주 오는 두 우주선
  near(M.add(.5, .4), .75);                      // 문제: 0.75c 로 맞추기
});

test('그림 셋의 숫자: 144 m, 1.67 μs, 0.64 μs', () => {
  const S = M.story(.8, .8);
  near(S.t1, 1); near(S.len, 144); near(M.gamma(.8), 5 / 3); near(S.lag, .64);
  near(S.run, 1.64); near(S.T, 2.7333, 1e-4); near(S.ship, 656, 1e-9); near(S.D, 800, 1e-9); near(S.rate, 292.68, .01);
  const F = M.flash(.8);
  near(F.back, .13333, 1e-5); near(F.front, 1.2); near(F.gap, .64);   // 빛으로 맞춘 시계가 어긋난 만큼
});

test('그림 셋을 합친 값이 언제나 속도 덧셈 식과 같다', () => {
  for (let v = 0; v < .95; v += .1) for (let u = .1; u <= 1.001; u += .1) {
    const S = M.story(v, u);
    near(S.u, M.add(v, u), 1e-12);
    near(S.run / S.t1, M.share(v, u), 1e-12);     // 나누는 값 = 앞 시계가 간 시간 ÷ 공이 건넌 시간
    near(S.lag, M.flash(v).gap, 1e-12);
    assert.ok(S.u <= 1 + 1e-12);
  }
});

test('빛을 쏘면 언제나 c, 느릴 때는 그냥 더한 것과 거의 같다', () => {
  for (const v of [0, .3, .8, .9]) near(M.add(v, 1), 1, 1e-15);
  const w = 1 / 3e8;                              // 움직이는 길 위를 1 m/s 로 걷는 사람
  const less = 2 * w * w;                         // 2 m 에서 모자란 거리(m)
  assert.ok(less > 2.1e-17 && less < 2.3e-17);
  assert.ok(less < 1.7e-15 / 50);                 // 양성자의 지름보다 훨씬 작다
});

test('물은 빛을 0.435 만큼만 끌고 간다', () => {
  near(M.drag(1.33), .4347, 1e-4);
  near(M.gain(7, 1.33), 3.043, 1e-3);
  near(M.gain(10, 1.5), 5.556, 1e-3);             // 문제: 유리 막대
  const c = M.C, n = 1.33, w = 1e5;               // 속도 덧셈 식과 바로 견준다
  near(M.gain(w, n), (c / n + w) / (1 + w / (n * c)) - c / n, 1e-6);
  near(M.C / 1.33 / 1e8, 2.254, 1e-3);
});

test('피조의 장치: 통째로 0.47칸, 속도 덧셈 0.20칸, 잰 값 0.23칸', () => {
  near(M.shift(M.FLOW, 1.33), .205, .001); near(M.whole(M.FLOW, 1.33), .471, .001);
  near(M.shift(7, 1.33), .203, .001);
  near(M.delay(7, 1.33) * 1e16, 3.56, .01);
  near(M.WAVE / M.C * 1e16, 17.55, .01);
  near(M.shift(10, 1.33), .290, .001);            // 문제: 0.29칸
  assert.ok(M.shift(7, 1.0003) < .001);           // 공기는 거의 밀리지 않는다
  assert.ok(Math.abs(M.shift(7, 1.33) - M.SEEN) < Math.abs(M.whole(7, 1.33) - M.SEEN) / 5);
});
