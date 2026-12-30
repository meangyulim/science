/* G1-11 궤도 옮기기: 브라우저(window.G1_11)와 Node 테스트(tests/G1-11-model.test.cjs)에서 같이 쓴다. 단위 km · km/s · 초, 에너지는 1 kg 에 MJ.
   GM = 4.0 × 10⁵ km³/s², 지구 반지름 6400 km. 엔진은 아주 잠깐만 켠다고 본다(그 자리에서 속력만 바뀐다). 두 궤도는 같은 평면에 있다.
   ① 낮은 궤도: 고도 300 km(반지름 6700 km) → 정지 궤도(반지름 42,200 km)   ② 우주정거장: 고도 400 km(반지름 6800 km) */
(function (root) {
  'use strict';
  const {sqrt, sin, cos, atan2, PI, abs} = Math, TAU = 2 * PI, GM = 4.0e5, R = 6400, LOW = 6700, HIGH = 42200, ST = 6800;
  const circ = r => sqrt(GM / r), speed = (r, a) => sqrt(GM * (2 / r - 1 / a)), period = a => TAU * sqrt(a * a * a / GM), axisOf = (r, v) => 1 / (2 / r - v * v / GM);
  const kin = v => v * v / 2, pot = r => -GM / r;
  /* 반지름 r0 인 원 궤도에서 앞으로 u km/s 를 더하면: a 긴반지름, far 먼 점, va 먼 점에서의 속력, need 그 높이를 원으로 도는 속력, second 더 필요한 속력, time 올라가는 시간 */
  function raise(u, r0 = LOW) { const v = circ(r0) + u, a = axisOf(r0, v), far = 2 * a - r0, va = v * r0 / far, need = circ(far); return {v, a, far, va, need, second: need - va, time: period(a) / 2}; }
  const first = (far, r0 = LOW) => speed(r0, (r0 + far) / 2) - circ(r0);      // 먼 점을 far 로 만들려면
  /* 가까운 점에서 떠난 뒤 t 초: 각 f(시계 반대 방향)와 거리 r. 긴반지름이 r0 보다 작으면 떠난 자리가 먼 점이다 */
  function fly(r0, a, t) {
    const up = a >= r0, e = abs(1 - r0 / a), n = TAU / period(a), M = n * t + (up ? 0 : PI), m = atan2(sin(M), cos(M)); let A = m;
    for (let i = 0; i < 40; i++) { const d = (A - e * sin(A) - m) / (1 - e * cos(A)); A -= d; if (abs(d) < 1e-13) break; }
    const nu = atan2(sqrt(1 - e * e) * sin(A), cos(A) - e), r = a * (1 - e * cos(A)), f = nu - (up ? 0 : PI), k = Math.round((M - m) / TAU) * TAU;
    return {f: f + k, r, v: speed(r, a)};
  }
  /* ② 정거장과 같은 원에서 앞으로 u m/s(뒤로 줄이면 −)를 바꾼 우주선 */
  function chase(u) { const v = circ(ST) + u / 1000, a = axisOf(ST, v), T = period(a), T0 = period(ST); return {v, a, T, T0, dt: T0 - T, gain: circ(ST) * (T0 - T), other: 2 * a - ST}; }
  /* t 초 뒤, 처음에 gap km 앞에 있던 정거장에서 본 우주선: x 앞뒤(km, 앞이 +), y 높이 차 */
  function seen(u, t, gap = 0) { const c = chase(u), q = fly(ST, c.a, t), w = TAU / c.T0 * t; return {x: (q.f - w) * ST - gap, y: q.r - ST}; }
  /* 공기에 스쳐 조금씩 낮아지는 원 궤도: 전체 에너지는 줄고 운동 에너지는 는다 */
  const energyCirc = r => ({K: GM / (2 * r), U: -GM / r, E: -GM / (2 * r)});
  const api = {GM, R, LOW, HIGH, ST, circ, speed, period, axisOf, kin, pot, raise, first, fly, chase, seen, energyCirc};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G1_11 = api;
})(typeof window !== 'undefined' ? window : globalThis);
