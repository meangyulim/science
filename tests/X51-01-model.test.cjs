// X51-01 상대론적 도플러 효과 모형: node --test tests/X51-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X51/01/X51-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('빛의 60% 로 다가오면 1초 깜박임이 0.5초마다, 멀어지면 2초마다 보인다', () => {
  near(M.gamma(.6), 1.25); near(M.squeeze(.6), .4); near(M.gap(.6), .5); near(M.gap(-.6), 2);
  near(M.ratio(.6), 2); near(M.ratio(.8), 3); near(M.gap(-.8), 3);
  for (const b of [.1, .35, .6, .9]) { near(M.ratio(b), Math.sqrt((1 + b) / (1 - b))); near(M.ratio(b) * M.ratio(-b), 1); }
});

test('깜박임이 닿는 때를 하나씩 세어도 같은 간격이다', () => {
  for (const b of [.2, .6, .8]) {
    near(M.blink(-2, b).at - M.blink(-3, b).at, M.gap(b)); near(M.blink(3, b).at - M.blink(2, b).at, M.gap(-b));
  }
});

test('누가 움직여도 같다: 소리 식에 시계를 고치면 둘이 같아진다', () => {
  const b = .6;
  near(M.sound.source(b), 2.5); near(M.sound.ear(b), 1.6);
  near(M.sound.source(b) / M.gamma(b), 2); near(M.sound.ear(b) * M.gamma(b), 2);
});

test('옆으로 지날 때는 시계가 느려진 만큼만 붉어진다: 520 nm → 650 nm', () => {
  near(M.ratio(.6, Math.PI / 2), .8); near(M.z(.6, Math.PI / 2), .25); near(520 * (1 + M.z(.6, Math.PI / 2)), 650);
  // 멀리서 낸 빛의 닿는 때를 직접 셈해 확인: 거리 h = 1e6, 바로 옆에서 이어 낸 두 빛
  const h = 1e6, b = .6, at = t => t + Math.hypot(h, b * t), P = M.gamma(b);
  near(at(P / 2) - at(-P / 2), 1.25, 1e-6);
});

test('80% 에서는 60° 에서, 60% 에서는 약 70.5° 에서 원래 색 그대로다', () => {
  near(M.same(.8) * 180 / Math.PI, 60, 1e-9); near(M.ratio(.8, Math.PI / 3), 1); near(M.same(.6) * 180 / Math.PI, 70.53, .01);
});

test('붉은 이동에서 속력: 3C 273 은 14.6%, z = 2 면 80%', () => {
  near(M.speedOf(M.Q), .146, 5e-4); near(M.speedOf(2), .8); near(M.speedOf(1), .6); near(M.z(-.6), 1); near(M.speedOf(M.z(-.37)), .37);
  near(M.LINES.a * (1 + M.Q), 760, .1);
});

test('나트륨 노란빛 589 nm 는 20% 로 다가오면 약 481 nm', () => near(589 / M.ratio(.2), 481, .1));

test('레이더: 30 m/s, 24 GHz 면 차이가 약 4,800 Hz 이고 정확한 식과 거의 같다', () => {
  near(2 * 30 / 3e8 * 24e9, 4800); near(M.radar(30, 24e9), 2 * 30 / M.C * 24e9, 1); near(M.radar(30, 24e9), 4800, 5);
});
