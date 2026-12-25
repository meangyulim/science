import assert from 'node:assert/strict';
import test from 'node:test';
import {
  compare, journeyAt, speedAtTime, timeOfZ, TRANSITION_Z, EQUAL_SPEED_Z, EQUAL_DISTANCE_Z, EQUAL_BRIGHTNESS_Z,
} from '../sims/redshift-lab/js/journey.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);

test('세 시점: 전환 약 61억 년 전, 등속과 같은 빠르기 약 104억 년 전, 출발한 곳이 같아지는 때 약 124억 년 전', () => {
  near(TRANSITION_Z, 0.671, 0.002); near(timeOfZ(TRANSITION_Z), 61.4, 0.3);
  near(EQUAL_SPEED_Z, 2.09, 0.02); near(timeOfZ(EQUAL_SPEED_Z), 104, 0.6);
  near(EQUAL_DISTANCE_Z, 5.5, 0.1); near(timeOfZ(EQUAL_DISTANCE_Z), 124.4, 0.6);
});

test('팽창 속도: 전환 때 가장 느리고(약 0.87), 104억 년 전까지는 등속(1)보다 느리다', () => {
  near(speedAtTime(0), 1, 1e-9);
  near(speedAtTime(timeOfZ(TRANSITION_Z)), 0.867, 0.002);
  for (const t of [10, 30, 61, 80, 95, 103]) assert.ok(speedAtTime(t) < 1);
  for (const t of [106, 115, 125]) assert.ok(speedAtTime(t) > 1);
});

test('같은 적색 편이: 가까운·먼 초신성은 더 멀리서, 아주 먼 초신성은 더 가까이서 출발', () => {
  near(compare(0.5).distanceRatio, 1.088, 0.002);
  near(compare(1.5).distanceRatio, 1.112, 0.002);
  assert.ok(compare(1.2).distanceRatio > compare(3).distanceRatio);   // 차이가 다시 줄어든다
  assert.ok(compare(7).distanceRatio < 1);
  for (const z of [0.5, 1.5, 7]) assert.ok(compare(z).extraGyr > 0);  // 걸린 시간은 우리 우주가 더 길다
});

test('같은 배율로 늘리면 두 빛은 늘 같은 파장이고, 함께 지구에 도착한다', () => {
  for (const z of [0.5, 1.5, 7]) {
    const { ours, coast } = compare(z), ae = 1 / (1 + z);
    for (const a of [ae, 0.5 * (ae + 1), 1]) {
      const o = journeyAt(ours, a), c = journeyAt(coast, a);
      near(o.stretch, c.stretch, 1e-12);
      assert.ok(o.photonMpc <= o.sourceMpc + 1e-6 && c.photonMpc <= c.sourceMpc + 1e-6);
    }
    near(journeyAt(ours, 1).photonMpc, 0, 1e-6);
    near(journeyAt(coast, 1).photonMpc, 0, 1e-6);
    near(journeyAt(ours, ae).photonMpc, journeyAt(ours, ae).sourceMpc, 1e-6);
    near(journeyAt(ours, 1).elapsedGyr, ours.emit.lookbackGyr, 1e-9);
  }
});

test('보충 자료 기준(텅 빈 등속 팽창): 가까운 초신성은 어둡고(+0.12등급), 약 86억 년 전에 0선을 지나 먼 초신성은 밝다', () => {
  for (const [z, mag, flux] of [[0.5, 0.123, 0.893], [1.0, 0.061, 0.945], [1.5, -0.065, 1.062]]) {
    const { deltaMag, fluxRatio } = compare(z);
    near(deltaMag, mag, 0.002);
    near(fluxRatio, flux, 0.002);
    near(fluxRatio, 10 ** (-0.4 * deltaMag), 1e-12);
  }
  // 곡선의 꼭대기는 가까운 초신성(z ≈ 0.5) 부근이고, 0선을 지나는 곳은 가속이 시작된 때(약 61억 년 전)와 다르다
  assert.ok(compare(0.5).deltaMag > compare(0.3).deltaMag && compare(0.5).deltaMag > compare(0.7).deltaMag);
  near(EQUAL_BRIGHTNESS_Z, 1.259, 0.002);
  near(timeOfZ(EQUAL_BRIGHTNESS_Z), 86.1, 0.3);
  near(compare(EQUAL_BRIGHTNESS_Z).deltaMag, 0, 1e-9);
  assert.ok(EQUAL_BRIGHTNESS_Z > TRANSITION_Z + 0.5);
  // 빛을 낸 곳은 86억 ~ 124억 년 전 사이에서 여전히 더 멀지만, 기준 우주가 빛을 더 넓게 퍼뜨려 더 밝게 보인다
  assert.ok(compare(1.5).distanceRatio > 1 && compare(1.5).fluxRatio > 1);
  assert.ok(EQUAL_DISTANCE_Z > EQUAL_BRIGHTNESS_Z);
});

import { journeyAtTime, aAtTime } from '../sims/redshift-lab/js/journey.js';
test('같은 시계로 보면: 우리 우주의 빛이 먼저 출발하고, 오늘 두 빛이 같은 파장으로 동시에 도착한다', () => {
  for (const z of [0.5, 1.5, 7]) {
    const { ours, coast } = compare(z);
    const tO = ours.emit.lookbackGyr, tC = coast.emit.lookbackGyr;
    assert.ok(tO > tC);                                   // 팽창이 느린 우리 우주가 먼저 출발
    assert.equal(journeyAtTime(coast, (tO + tC) / 2).phase, 'waiting');
    assert.equal(journeyAtTime(ours, (tO + tC) / 2).phase, 'travel');
    const o = journeyAtTime(ours, 0), c = journeyAtTime(coast, 0);
    near(o.stretch, c.stretch, 1e-12); near(o.photonMpc, 0, 1e-9); near(c.photonMpc, 0, 1e-9);
    // 출발 순간 빛은 초신성에 있고, 그때 거리는 '출발할 때 거리'
    const oe = journeyAtTime(ours, tO - 1e-9);
    near(oe.photonMpc, ours.emit.properMpc, 0.5); near(oe.stretch, 1, 1e-6);
    // 등속 우주의 크기: a = 1 − H₀t
    near(aAtTime('coast', tC), 1 / (1 + z), 1e-6);
    near(aAtTime('ours', tO), 1 / (1 + z), 2e-3);
  }
});

test('방출 순간(T = 출발 시각): 빛은 초신성에 있고, 그때 지구까지 거리 = 출발할 때 거리', () => {
  for (const z of [0.5, 1.5, 7]) {
    for (const j of Object.values(compare(z)).filter((v) => v && v.emit)) {
      const e = journeyAtTime(j, j.emit.lookbackGyr);
      assert.equal(e.phase, 'travel');
      near(e.photonMpc, e.sourceMpc, 1e-6);
      near(e.sourceMpc, j.emit.properMpc, 0.5);
      near(e.stretch, 1, 1e-6);
    }
  }
});

test('단계 막대: 평균 = 출발한 곳이 더 먼 정도, 가속 시기엔 막대가 길어지고 감속 시기엔 짧아진다', async () => {
  const { stretchSteps } = await import('../sims/redshift-lab/js/journey.js');
  const steps = stretchSteps(11);
  for (const s of steps) near(s.average, compare(s.z).distanceRatio - 1, 0.002);
  near(steps[3].average, 0.088, 0.002);                       // 4단계 = 1.5배 = 3장면의 8.8%
  assert.deepEqual(steps.map((s) => s.accel), [true, true, true, true, true, false, false, false, false, false, false]);
  const longest = steps.reduce((a, b) => (b.extra > a.extra ? b : a));
  assert.ok(longest.n === 5 || longest.n === 6, `가장 긴 막대 ${longest.n}`);
  const peak = steps.reduce((a, b) => (b.average > a.average ? b : a));
  assert.equal(peak.n, 8); near(peak.time, 86, 1.5);
  near(steps[10].time, 103, 1.5); near(steps[10].extra, 0.024, 0.004);
});

test('출발한 곳 차이만 따진 등급(점선)은 z 1.26에서 +0.23등급: 0선과의 차이는 기준 우주 효과', () => {
  near(compare(EQUAL_BRIGHTNESS_Z).distanceMag, 0.235, 0.01);
  near(compare(EQUAL_BRIGHTNESS_Z).deltaMag, 0, 0.002);
});
