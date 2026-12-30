// G2-03 전위와 전기장 모형: node --test tests/G2-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G2/03/G2-03-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('100 nC 에서 30 cm 는 3 kV · 10 kV/m, 60 cm 는 1.5 kV · 2.5 kV/m', () => {
  near(M.V(100, .3), 3); near(M.E(100, .3), 10); near(M.V(100, .6), 1.5); near(M.E(100, .6), 2.5);
  near(M.V(100, .3) / .3, 10);
});

test('두 자리를 좁히면 평균 기울기 5, 6.7, 8.6, 9.7 이 접선의 기울기 10 으로 다가간다', () => {
  const L = [.6, .45, .35, .31].map(b => M.chord(100, .3, b));
  [5, 6.667, 8.571, 9.677].forEach((v, i) => near(L[i], v, 1e-3));
  for (const b of [.6, .45, .35, .31]) near(M.chord(100, .3, b), .9 / (.3 * b), 1e-9);
  near(M.chord(100, .3, .3 + 1e-6), 10, 1e-4); near(M.slope(100, .3), -10);
});

test('전기장 그래프의 넓이를 모으면 전위차: 30 cm 에서 60 cm 까지 1.5 kV', () => {
  near(M.total(M.strips(100, .3, .6, 3)), 1.477, 1e-3); near(M.total(M.strips(100, .3, .6, 6)), 1.494, 1e-3);
  near(M.total(M.strips(100, .3, .6, 400)), M.drop(100, .3, .6), 1e-5);
});

test('상자 속은 전위가 높지만 평평해서 0, 벽과의 틈은 15 kV/m', () => {
  near(M.step(.2), 6); near(M.stepE(.2), 0); near(M.step(.6), 3); near(M.stepE(.6), 15); near(M.step(1), 0); near(M.stepE(1), 0);
  near(M.lean(10) * 180 / Math.PI, 45); near(1e-9 * 1e4 / (1e-6 * 10), 1);
});

test('문제: 8 kV 와 6 kV 가 5 cm 떨어져 있으면 40 kV/m', () => near((8 - 6) / .05, 40));

test('문제: 2배 먼 60 cm 에서 같은 기울기를 만들려면 30 nC 의 4배인 120 nC', () => {
  near(M.E(30, .3), 3); near(M.E(120, .6), 3); near(M.V(60, .6), M.V(30, .3)); near(M.E(60, .6), 1.5);
});

test('+ 와 − 의 가운데는 전위만 0, + 둘의 가운데는 전기장만 0', () => {
  const d = M.at(M.pair(100, -100), 0); near(d.V, 0); near(d.Ex, 20);
  const s = M.at(M.pair(100, 100), 0); near(s.V, 6); near(s.E, 0);
  const h = M.at(M.pair(100, -50), 0); near(h.V, 1.5); near(h.Ex, 15);
});

test('위로 40 cm 인 곳: 전위 3.6 kV, 전기장은 7.2 가 아니라 5.76 kV/m', () => {
  const p = M.at(M.pair(100, 100), 0, .4); near(p.V, 3.6); near(p.parts[0].E, 3.6); near(p.Ey, 5.76); near(p.Ex, 0);
});

test('전기장은 전위가 떨어지는 쪽이고 크기는 기울기와 같다', () => {
  const cs = M.pair(100, -50), h = 1e-5;
  for (const [x, y] of [[0, 0], [.1, .2], [-.5, .1]]) { const p = M.at(cs, x, y); near(p.Ex, -(M.at(cs, x + h, y).V - M.at(cs, x - h, y).V) / 2 / h, 1e-3); near(p.Ey, -(M.at(cs, x, y + h).V - M.at(cs, x, y - h).V) / 2 / h, 1e-3); }
});

test('1 nC 을 3.6 kV 에서 6 kV 로 옮기는 일은 어느 길로 가도 2.4 μJ', () => {
  const cs = M.pair(100, 100), go = L => { const p = []; for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < 60; k++) p.push([L[i][0] + (L[i + 1][0] - L[i][0]) * k / 60, L[i][1] + (L[i + 1][1] - L[i][1]) * k / 60]); p.push(L[L.length - 1]); return M.along(cs, p).at(-1); };
  near(M.work(1, 6 - 3.6), 2.4); near(go([[0, .4], [0, 0]]), 2.4, 1e-3); near(go([[0, .4], [-.45, .35], [-.6, 0], [-.45, -.3], [0, -.35], [0, 0]]), 2.4, 1e-2);
});

test('문제: +80 nC 이 40 cm, −60 nC 이 30 cm 에 직각으로 있으면 전위 0, 전기장 7.5 kV/m', () => {
  const p = M.at([{q: 80, x: -.4, y: 0}, {q: -60, x: 0, y: -.3}], 0, 0);
  near(p.V, 0, 1e-9); near(p.parts[0].E, 4.5); near(p.parts[1].E, 6); near(p.E, 7.5);
});

test('문제: 100 nC 을 반지름 30 cm 고리에 펴도 가운데의 전위는 3 kV, 전기장은 0', () => { const p = M.at(M.ring(100, .3), 0, 0); near(p.V, 3, 1e-9); near(p.E, 0, 1e-9); });

test('문제: A 에서 40 cm, B 에서 20 cm 인 곳의 전위를 0 으로 만들려면 B 는 −50 nC', () => { near(M.at(M.pair(100, -50), .1).V, 0, 1e-9); near(M.at(M.pair(100, -50), .1).Ex, 16.875, 1e-9); });
