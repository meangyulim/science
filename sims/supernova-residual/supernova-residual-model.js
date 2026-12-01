/* Ia형 초신성 거리 지수 그래프 다시 읽기 — 계산 모형
 *
 * 보충 자료 「가까운 초신성은 왜 '멀게', 먼 초신성은 왜 '가깝게' 찍힐까?」의 그래프를 그대로 계산한다.
 *   세로축 Δμ = (그 우주에서 Ia형 초신성의 거리 지수) − (등속 팽창 우주의 거리 지수)
 *   '등속 팽창 우주'는 물질도 암흑 에너지도 없는 텅 빈 우주(밀른 우주, a ∝ t)다.
 *   Δμ 는 허블 상수와 상관없다(두 거리 지수에 같은 값이 더해졌다 빠진다).
 *
 * 시간(억 년 전)은 보충 자료와 같이 H0 = 70 km/s/Mpc, 우리 우주 Ωm = 0.3, ΩΛ = 0.7 로 계산한다.
 *   → 감속 → 가속 전환 약 61억 년 전(z ≈ 0.67), 0선을 지나는 곳 약 86억 년 전(z ≈ 1.26)
 * 활동지 관측 자료(SN_DATA)는 변광성 실험실과 같은 값이고 H0 = 68 에 맞춰져 있으므로
 * 자료를 곡선과 견줄 때만 그 값(H0_DATA)을 쓴다.
 */
(function (root) {
  'use strict';
  const log10 = Math.log10;
  const C_KMS = 299792.458;
  const H0 = 70, H0_DATA = 68;            // km/s/Mpc
  const HUBBLE_TIME = 9777.8 / H0;        // 1/H0 를 억 년으로 (약 139.7억 년)
  const MPC_TO_100MLY = 3.2616e6 / 1e8;   // 1 Mpc = 326만 광년 = 0.0326억 광년

  // 비교할 우주들. 모두 지금의 팽창 속도(H0)는 같다.
  const MODELS = {
    ours:  {name: '우리 우주',  short: '감속 → 가속', om: 0.3, ol: 0.7},
    coast: {name: '등속 팽창',  short: '텅 빈 우주',  om: 0,   ol: 0},
    decel: {name: '감속만 한 우주', short: '물질만',   om: 1,   ol: 0},
    accel: {name: '가속만 한 우주', short: '암흑 에너지만', om: 0, ol: 1}
  };

  // 활동지 5쪽 Ia형 초신성 관측 자료: [적색 편이, 거리 지수] (변광성 실험실과 같다)
  const SN_DATA = [
    [0.054, 36.95], [0.039, 36.33], [0.078, 37.68], [0.165, 39.42], [0.130, 38.86],
    [0.116, 38.70], [0.206, 40.03], [0.267, 40.52], [0.213, 39.99], [0.304, 41.04],
    [0.331, 41.07], [0.357, 41.45], [0.430, 42.20], [0.440, 42.01], [0.415, 41.87],
    [0.557, 42.58], [0.582, 42.70], [0.504, 42.37], [0.610, 42.90], [0.688, 43.07],
    [0.780, 43.61], [0.735, 43.10], [0.860, 43.94], [0.975, 44.27], [1.030, 44.25],
    [1.124, 44.58], [1.230, 44.94], [1.300, 44.87], [1.370, 45.03], [1.390, 44.84]
  ];

  // H(z)/H0
  const E = (z, om, ol) => Math.sqrt(om * (1 + z) ** 3 + (1 - om - ol) * (1 + z) ** 2 + ol);

  // 심프슨 적분
  function simpson(f, a, b, n = 400) {
    if (b <= a) return 0;
    const h = (b - a) / n;
    let s = f(a) + f(b);
    for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
    return s * h / 3;
  }

  // 빛이 지나온 공동 거리 (c/H0 단위)
  const comoving = (z, om, ol) => simpson(x => 1 / E(x, om, ol), 0, z);
  // 공간이 휜 우주까지 다루는 횡단 거리 (c/H0 단위). 텅 빈 우주는 열린 우주라 sinh 가 된다.
  function transverse(z, om, ol) {
    const dc = comoving(z, om, ol), ok = 1 - om - ol;
    if (Math.abs(ok) < 1e-9) return dc;
    const s = Math.sqrt(Math.abs(ok));
    return ok > 0 ? Math.sinh(s * dc) / s : Math.sin(s * dc) / s;
  }
  // 광도 거리 (Mpc)
  const lumDistance = (z, om, ol, h0 = H0) => z <= 0 ? 0 : (1 + z) * transverse(z, om, ol) * C_KMS / h0;
  // 거리 지수 m − M
  const distModulus = (z, om, ol, h0 = H0) => 5 * log10(lumDistance(z, om, ol, h0)) + 25;
  // 등속 팽창으로 예상한 거리 지수와의 차이 (+ 면 예상보다 어둡다 = 멀다)
  const dmu = (z, om, ol) => z <= 0 ? 0 : 5 * log10(transverse(z, om, ol) / transverse(z, 0, 0));
  // 등급 차이를 밝기·거리의 비로
  const brightnessFraction = d => 10 ** (-0.4 * d); // 예상 밝기의 몇 배인지
  const distanceRatio = d => 10 ** (d / 5);         // 예상 거리의 몇 배인지

  // 빛이 출발한 때 (억 년 전)
  const lookback = (z, om, ol) => simpson(x => 1 / ((1 + x) * E(x, om, ol)), 0, z) * HUBBLE_TIME;
  // 팽창 속도(우주 크기가 늘어나는 빠르기)를 지금 = 1 로. ȧ/ȧ₀ = H(z) / (H0 (1+z))
  const speed = (z, om, ol) => E(z, om, ol) / (1 + z);

  // z = 0 에서 zMax 까지 한 번에 적분한 표: 시간축 그래프와 '몇 억 년 전 → z' 변환에 쓴다.
  function history(om, ol, zMax = 4, n = 800) {
    const rows = [{z: 0, a: 1, t: 0, speed: 1}];
    let t = 0;
    const f = x => 1 / ((1 + x) * E(x, om, ol));
    for (let i = 1; i <= n; i++) {
      const z0 = zMax * ((i - 1) / n) ** 1.5, z1 = zMax * (i / n) ** 1.5;
      t += (z1 - z0) / 6 * (f(z0) + 4 * f((z0 + z1) / 2) + f(z1)) * HUBBLE_TIME;
      rows.push({z: z1, a: 1 / (1 + z1), t, speed: speed(z1, om, ol)});
    }
    return rows;
  }
  // 표에서 t 억 년 전의 z 를 찾는다 (표 밖이면 null)
  function zAtLookback(rows, t) {
    if (t <= 0) return 0;
    if (t > rows[rows.length - 1].t) return null;
    let lo = 0, hi = rows.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (rows[m].t < t) lo = m; else hi = m; }
    const k = (t - rows[lo].t) / (rows[hi].t - rows[lo].t);
    return rows[lo].z + k * (rows[hi].z - rows[lo].z);
  }
  // 텅 빈(등속) 우주: a = 1 − t/(1/H0). 빛이 출발한 때 = (1/H0) · z/(1+z)
  const coastLookback = z => HUBBLE_TIME * z / (1 + z);

  // 감속 → 가속 전환 (감속 계수 q = Ωm(1+z)³/2 − ΩΛ = 0 인 z)
  //   null: 가속한 적이 없다 / Infinity: 늘 가속했다
  function accelZ(om, ol) {
    if (ol <= 0) return null;
    if (om <= 0) return Infinity;
    return Math.cbrt(2 * ol / om) - 1;
  }
  // Δμ 가 가장 큰 곳 (곡선의 꼭대기). 범위 끝이면 꼭대기가 없는 것.
  function peakZ(om, ol, zMax = 3) {
    let best = 0, bv = -Infinity;
    const n = 600;
    for (let i = 1; i <= n; i++) { const z = zMax * i / n, v = dmu(z, om, ol); if (v > bv) { bv = v; best = z; } }
    let lo = Math.max(1e-4, best - zMax / n), hi = Math.min(zMax, best + zMax / n);
    for (let k = 0; k < 60; k++) {
      const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
      if (dmu(m1, om, ol) < dmu(m2, om, ol)) lo = m1; else hi = m2;
    }
    const z = (lo + hi) / 2;
    return {z, value: dmu(z, om, ol), atEdge: z > zMax * 0.995};
  }
  // 곡선이 위(+)에서 0선 아래(−)로 내려가는 곳. 없으면 null.
  function crossZ(om, ol, zMax = 3) {
    const n = 300;
    let prevZ = 0.02, prev = dmu(prevZ, om, ol);
    for (let i = 1; i <= n; i++) {
      const z = 0.02 + (zMax - 0.02) * i / n, v = dmu(z, om, ol);
      if (prev > 0 && v <= 0) {
        let lo = prevZ, hi = z;
        for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (dmu(m, om, ol) > 0) lo = m; else hi = m; }
        return (lo + hi) / 2;
      }
      prevZ = z; prev = v;
    }
    return null;
  }
  // 한 우주의 세 지점: 꼭대기 · 전환 · 0선
  function landmarks(om, ol) {
    const peak = peakZ(om, ol), acc = accelZ(om, ol), cross = crossZ(om, ol);
    const t = z => (z === null || !isFinite(z)) ? null : lookback(z, om, ol);
    // 꼭대기가 범위 끝에 있거나(계속 올라감) 처음부터 내려가면(감속만) 꼭대기가 없는 것
    const hasPeak = !peak.atEdge && peak.value > 0.002;
    return {peak: {...peak, exists: hasPeak, t: hasPeak ? t(peak.z) : null},
            accel: {z: acc, t: t(acc)}, cross: {z: cross, t: t(cross)}};
  }

  // ── 빛의 여행 (시각화용) ───────────────────────────────────
  // z 인 초신성의 빛이 지구에 올 때까지, 우주 크기 a 가 1/(1+z) → 1 로 늘어나는 동안의 기록.
  //   chi: 그때까지 빛이 지나온 길 (지금 눈금, c/H0 단위) · t: 출발 뒤 흐른 시간 (억 년)
  // 두 우주를 같은 a 에 맞춰 나란히 보여 주면 '같은 만큼 늘어나는 동안' 무엇이 다른지 보인다.
  function journey(z, om, ol, n = 400) {
    const ae = 1 / (1 + z), la0 = Math.log(ae), rows = [{a: ae, chi: 0, t: 0}];
    let chi = 0, t = 0;
    // ln a 로 나눠 적분: dchi = d(ln a) / (a·E), dt = d(ln a) / E
    const f = la => { const a = Math.exp(la), e = E(1 / a - 1, om, ol); return [1 / (a * e), 1 / e]; };
    for (let i = 0; i < n; i++) {
      const l0 = la0 * (1 - i / n), l1 = la0 * (1 - (i + 1) / n), h = l1 - l0;
      const p0 = f(l0), pm = f((l0 + l1) / 2), p1 = f(l1);
      chi += h / 6 * (p0[0] + 4 * pm[0] + p1[0]);
      t += h / 6 * (p0[1] + 4 * pm[1] + p1[1]) * HUBBLE_TIME;
      rows.push({a: Math.exp(l1), chi, t});
    }
    return {z, ae, rows, chi, t, om, ol};
  }
  // 여행 기록에서 우주 크기 a 일 때의 상태
  function journeyAt(j, a) {
    const r = j.rows;
    if (a <= r[0].a) return r[0];
    if (a >= 1) return r[r.length - 1];
    const k = (Math.log(a) - Math.log(r[0].a)) / -Math.log(r[0].a) * (r.length - 1), i = Math.min(r.length - 2, Math.floor(k)), w = k - i;
    return {a, chi: r[i].chi + w * (r[i + 1].chi - r[i].chi), t: r[i].t + w * (r[i + 1].t - r[i].t)};
  }
  // 보충 자료 그래프(Δμ)를 두 효과로 나눈다. 기준은 텅 빈 등속 우주.
  //   path   : 빛이 지나온 길이 더 길어서 생기는 차이 (+ = 더 어둡다)
  //   spread : 텅 빈 우주는 공간이 휘어(열린 우주) 같은 길이여도 빛이 더 넓게 퍼진다.
  //            그만큼 기준이 어두워지므로 상대적으로 밝아 보이는 몫 (− 쪽)
  //   total = path + spread = dmu
  function effects(z, om, ol) {
    const dc = comoving(z, om, ol), dM = Math.log(1 + z);
    const path = 5 * log10(dc / dM);
    const own = 5 * log10(transverse(z, om, ol) / dc);          // 평탄한 우주면 0
    const spreadRatio = Math.sinh(dM) / dM;                      // 텅 빈 우주에서 더 퍼지는 정도 (반지름 기준)
    const spread = own - 5 * log10(spreadRatio);
    return {path, spread, total: path + spread, chi: dc, chiCoast: dM, spreadRatio};
  }

  // 관측 자료를 등속 팽창 예상과 견준 차이
  const dataResiduals = () => SN_DATA.map(([z, mu]) => ({z, mu, d: mu - distModulus(z, 0, 0, H0_DATA)}));
  // 모형이 관측 자료와 얼마나 맞는지 (등급 차이의 제곱평균제곱근)
  function fit(om, ol) {
    const r = SN_DATA.map(([z, mu]) => mu - distModulus(z, om, ol, H0_DATA));
    const mean = r.reduce((a, b) => a + b, 0) / r.length;
    return {mean, rms: Math.sqrt(r.reduce((a, b) => a + b * b, 0) / r.length)};
  }

  const api = {C_KMS, H0, H0_DATA, HUBBLE_TIME, MPC_TO_100MLY, MODELS, SN_DATA, E, comoving, transverse,
    lumDistance, distModulus, dmu, brightnessFraction, distanceRatio, lookback, speed, history, zAtLookback,
    coastLookback, accelZ, peakZ, crossZ, landmarks, dataResiduals, fit, journey, journeyAt, effects};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SNResidualModel = api;
})(typeof window !== 'undefined' ? window : this);
