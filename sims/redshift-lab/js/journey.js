// 같은 적색 편이의 빛: 우리 우주(감속 → 가속)와 등속 팽창 우주 비교
// 오늘 같은 파장으로 도착하는 빛의 방출 시각과 이동 경로를 비교한다.
import { accelerationTransition, compareBrightness, makeModels, sampleHistory } from './cosmology.js';

export const H0 = 70;                       // km/s/Mpc (보충 자료와 같음)
export const OMEGA_M = 0.30;
export const MPC_TO_100MLY = 3.26156e6 / 1e8; // 1 Mpc = 0.0326억 광년
const models = makeModels(OMEGA_M);
export const UNIVERSES = {
  ours: { name: '우리 우주', model: models.lcdm },
  // 보충 자료의 기준: 늘 지금 빠르기로 커지는, 물질이 없는 텅 빈 우주(열린 등속 팽창)
  coast: { name: '등속 팽창', model: models.milne },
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
  const brightness = compareBrightness(ours.emit.luminosityMpc, coast.emit.luminosityMpc);
  return {
    z, ours, coast,
    distanceRatio: z === 0 ? 1 : ours.emit.properMpc / coast.emit.properMpc,
    extraGyr: ours.emit.lookbackGyr - coast.emit.lookbackGyr,
    deltaMag: brightness.deltaModulus,
    distanceMag: 5 * Math.log10(z === 0 ? 1 : ours.emit.properMpc / coast.emit.properMpc),  // 출발한 곳의 차이만 따진 등급 차이
    fluxRatio: brightness.relativeFlux,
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
// 보충 자료 그래프의 0선: 등속 팽창으로 예상한 밝기와 같아지는 때 (약 86억 년 전)
export const EQUAL_BRIGHTNESS_Z = bisect((z) => compare(z).deltaMag, 0.8, 2);

// ── 같은 시계(우주의 시간)로 보기 ─────────────────────────
// T: 지금으로부터 몇 Gyr 전. 두 우주의 빛은 출발 시각이 다르고(팽창이 느린 우주가 먼저),
// 오늘(T = 0) 같은 파장으로 동시에 도착한다.
const HUBBLE_GYR = 3.0856775814913673e19 / (H0 * 1e9 * 365.25 * 86400); // 1/H₀ (Gyr), cosmology.js 와 같은 값
export function aAtTime(key, T) {
  if (T <= 0) return 1;
  if (key === 'coast') return Math.max(1e-6, 1 - T / HUBBLE_GYR);   // 등속: a = 1 − H₀t
  return 1 / (1 + zAtTime(10 * T));
}
export function journeyAtTime(j, T) {
  const te = j.emit.lookbackGyr, s = j.samples;
  if (T > te + 1e-9) {                        // 아직 출발 전: 초신성은 공간과 함께 멀어지는 중 (T = te 는 방출 순간)
    const a = aAtTime(j.key, T);
    return { phase: 'waiting', a, stretch: 1, photonMpc: a * j.emit.comovingMpc, sourceMpc: a * j.emit.comovingMpc, elapsedGyr: 0 };
  }
  if (T <= 0) return { phase: 'arrived', a: 1, stretch: 1 + j.z, photonMpc: 0, sourceMpc: j.emit.comovingMpc, elapsedGyr: te };
  let lo = 0, hi = s.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s[m].lookbackGyr < T) lo = m; else hi = m; }
  const w = (T - s[lo].lookbackGyr) / (s[hi].lookbackGyr - s[lo].lookbackGyr);
  const zT = s[lo].z + (s[hi].z - s[lo].z) * w, chiT = s[lo].comovingMpc + (s[hi].comovingMpc - s[lo].comovingMpc) * w;
  const a = 1 / (1 + zT);
  return { phase: 'travel', a, stretch: (1 + j.z) * a, photonMpc: a * chiT, sourceMpc: a * j.emit.comovingMpc, elapsedGyr: te - T };
}

// ── 같은 비율로 커지는 단계 ─────────────────────────────
// 2장면의 1.5배를 4단계로 나눈 크기(한 단계에 약 11%씩 커짐)로 과거를 자른다.
// 단계마다 우리 우주가 등속 팽창보다 더 걸린 시간(extra)을 잰다. 그 단계 동안 두 우주의 크기가 같으므로
// 더 오래 걸린 만큼 빛이 더 멀리 간다. 그래서 지금부터 그 단계까지의 평균(average)이
// 출발한 곳이 더 먼 정도(compare(z).distanceRatio − 1)와 같다.
export const STEP_LOG = Math.log(1.5) / 4;
export function stretchSteps(count, samples = 200) {
  const steps = [];
  let sum = 0;
  for (let n = 1; n <= count; n++) {
    let slow = 0;
    for (let k = 0; k < samples; k++) {
      const z = Math.exp((n - 1 + (k + 0.5) / samples) * STEP_LOG) - 1;
      slow += (1 + z) / models.lcdm.e(z);                // 1 / (등속에 대한 빠르기)
    }
    slow /= samples;
    sum += slow;
    const z = Math.exp(n * STEP_LOG) - 1;
    steps.push({
      n, z, time: timeOfZ(z), extra: slow - 1, average: sum / n - 1,
      accel: Math.exp((n - 0.5) * STEP_LOG) - 1 < TRANSITION_Z,
    });
  }
  return steps;
}
