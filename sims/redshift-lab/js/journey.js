// 같은 적색 편이의 빛: 우리 우주(감속 → 가속)와 등속 팽창 우주 비교
// 두 우주를 같은 배율로 늘리며(= 늘 같은 파장) 빛이 지나온 길과 시간을 비교한다.
import { accelerationTransition, makeModels, sampleHistory } from './cosmology.js';

export const H0 = 70;                       // km/s/Mpc (보충 자료와 같음)
export const OMEGA_M = 0.30;
export const MPC_TO_100MLY = 3.26156e6 / 1e8; // 1 Mpc = 0.0326억 광년
const models = makeModels(OMEGA_M);
export const UNIVERSES = {
  ours: { name: '우리 우주', model: models.lcdm },
  coast: { name: '등속 팽창 우주', model: models.milne },
};

// 표에서 z 로 값 찾기 (sampleHistory 는 z 가 고른 간격)
function atZ(samples, z, key) {
  const end = samples.at(-1).z;
  if (z <= 0) return samples[0][key];
  if (z >= end) return samples.at(-1)[key];
  const k = z / end * (samples.length - 1), i = Math.floor(k), w = k - i;
  return samples[i][key] + (samples[i + 1][key] - samples[i][key]) * w;
}

// 적색 편이 z 인 초신성의 빛 여행
export function journey(key, z, intervals = 400) {
  const samples = sampleHistory(UNIVERSES[key].model, H0, z, intervals);
  return { key, z, samples, emit: samples.at(-1) };
}

// 우주 크기 a(지금 = 1)일 때의 모습. 지금 도착하는 빛은 우주 크기가 1/(1+z′)일 때
// 지금 기준 거리 χ(z′) 에 있었다. 그 순간의 실제 거리 = a × χ.
export function journeyAt(j, a) {
  const ae = 1 / (1 + j.z);
  const aa = Math.min(1, Math.max(ae, a));
  const za = 1 / aa - 1;
  return {
    a: aa,
    stretch: aa / ae,                                         // 파장이 늘어난 배율 (두 우주가 같다)
    photonMpc: aa * atZ(j.samples, za, 'comovingMpc'),        // 그 순간 빛 ↔ 지구
    sourceMpc: aa * j.emit.comovingMpc,                       // 그 순간 초신성 ↔ 지구
    elapsedGyr: j.emit.lookbackGyr - atZ(j.samples, za, 'lookbackGyr'),
  };
}

// 같은 z 의 두 빛 비교
export function compare(z) {
  const ours = journey('ours', z), coast = journey('coast', z);
  // 보충 자료처럼 밝기로 비교: 등속 팽창 기준(텅 빈 우주)은 공간이 살짝 휘어 빛이 더 넓게 퍼진다.
  // 거리 지수 차이 + 이면 예상보다 어둡다(멀게), − 이면 밝다(가깝게).
  const deltaMag = 5 * Math.log10(ours.emit.luminosityMpc / coast.emit.luminosityMpc);
  return {
    z, ours, coast,
    distanceRatio: ours.emit.properMpc / coast.emit.properMpc, // 출발할 때 거리의 비 (우리 ÷ 등속)
    extraGyr: ours.emit.lookbackGyr - coast.emit.lookbackGyr,
    deltaMag,
    fluxRatio: 10 ** (-0.4 * deltaMag),                          // 실제 밝기 ÷ 예상 밝기
  };
}

// 우리 우주의 팽창 속도 역사 (지금 = 1). 등속 팽창 우주는 늘 1.
export const OURS_HISTORY = sampleHistory(models.lcdm, H0, 12, 2400)
  .map((p) => ({ z: p.z, t: 10 * p.lookbackGyr, v: p.expansion }));   // t: 억 년 전

export function zAtTime(t) {
  const h = OURS_HISTORY;
  if (t <= 0) return 0;
  let lo = 0, hi = h.length - 1;
  if (t >= h[hi].t) return h[hi].z;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (h[m].t < t) lo = m; else hi = m; }
  const w = (t - h[lo].t) / (h[hi].t - h[lo].t);
  return h[lo].z + (h[hi].z - h[lo].z) * w;
}
export const speedAtTime = (t) => { const z = zAtTime(t); return models.lcdm.e(z) / (1 + z); };
export const timeOfZ = (z) => 10 * sampleHistory(models.lcdm, H0, z, 400).at(-1).lookbackGyr;

// 세 시점: 감속 → 가속 전환(가장 느림), 등속과 같은 빠르기, 출발한 곳이 등속과 같아지는 때
export const TRANSITION_Z = accelerationTransition(OMEGA_M);
function bisect(f, lo, hi) { for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; } return (lo + hi) / 2; }
export const EQUAL_SPEED_Z = bisect((z) => models.lcdm.e(z) / (1 + z) - 1, 1, 4);
export const EQUAL_DISTANCE_Z = bisect((z) => compare(z).distanceRatio - 1, 3, 9);
// 밝기로 비교했을 때 예상과 같아지는 때 (보충 자료의 0선, 약 86억 년 전)
export const EQUAL_BRIGHTNESS_Z = bisect((z) => compare(z).deltaMag, 0.8, 2);
