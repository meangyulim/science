/* G4-15 플라스마와 핵융합로: 자기장에 감아 가두는 플라스마와, 새는 열보다 많이 얻는 조건. 브라우저(window.G4_15)와 Node 테스트(tests/G4-15-model.test.cjs)에서 같이 쓴다.
   온도는 억 도(K 와 °C 를 가리지 않는다), 자기장은 T, 길이는 cm, 시간은 초, 전력은 1 m³ 에서 MW */
(function (root) {
  'use strict';
  const KB = 1.381e-23, QE = 1.602e-19, MD = 3.3436e-27, ME = 9.109e-31;
  const WALL = 50;                                                           // 플라스마 한가운데에서 벽까지(cm). KSTAR 의 작은반지름
  const speed = (T, m = MD) => Math.sqrt(3 * KB * T * 1e8 / m) / 1000;       // 가장 흔한 빠르기쯤(제곱평균제곱근, km/s)
  const radius = (B, T, m = MD) => m * speed(T, m) * 1000 / (QE * B) * 100;  // 자기장에 수직으로 달릴 때 감도는 반지름(cm). r = mv/qB
  const turns = (B, T) => WALL / radius(B, T);                               // 벽까지가 감도는 반지름의 몇 배인가
  const hz = B => QE * B / (2 * Math.PI * MD);                               // 1초에 도는 횟수
  const cross = T => WALL / 100 / (speed(T) * 1000);                         // 자기장이 없다면 벽까지 가는 시간(초)
  /* 도넛에서의 쏠림: 자기장이 가운데(R0)에서 멀수록 약하다(B = B0 R0 / R). 자기장이 화면으로 들어갈 때 이온의 길을 조금씩 이어 그린다 */
  function drift(sign, n = 5, R0 = 6, r = 1, h = .01) {
    let x = 0, y = 0, a = Math.PI, t = 0; const out = [[0, 0]], T = 2 * Math.PI * n;
    /* 빠르기 1, 가운데에서 반지름이 r. a 는 달리는 방향 */
    while (t < T) { const w = sign / r * R0 / (R0 + x), b = a + w * h / 2; x += Math.cos(b) * h; y += Math.sin(b) * h; a += w * h; t += h / r; out.push([x, y]); }
    return out;
  }
  /* ── 불붙이기 ── */
  const kev = T => T * 1e8 * KB / QE / 1000;                                 // 억 도 → keV
  /* 중수소 · 삼중수소의 반응 빠르기 <σv> (m³/s). Bosch 와 Hale 의 식 */
  function rate(T) {
    const k = Math.max(.2, kev(T)), c = [1.17302e-9, 1.51361e-2, 7.51886e-2, 4.60643e-3, 1.35e-2, -1.0675e-4, 1.366e-5];
    const th = k / (1 - k * (c[1] + k * (c[3] + k * c[5])) / (1 + k * (c[2] + k * (c[4] + k * c[6])))), xi = Math.cbrt(34.3827 ** 2 / (4 * th));
    return c[0] * th * Math.sqrt(xi / (1124656 * k ** 3)) * Math.exp(-3 * xi) * 1e-6;
  }
  const EF = 17.6, EA = EF / 5, EN = EF * 4 / 5;                             // 한 번에 나오는 에너지(MeV): 헬륨 3.5 · 중성자 14.1. 운동량이 같으니 질량에 거꾸로 나뉜다
  const N = 1e20;                                                            // 이온의 밀도(1/m³). ITER 가 쓰려는 값쯤
  const fusion = (T, n = N) => n * n / 4 * rate(T) * EF * QE;                // MeV → MW 로 1e6 이 서로 지워진다
  const brems = (T, n = N) => 5.35e-37 * n * n * Math.sqrt(kev(T)) / 1e6;    // 빛(X선)으로 새는 열
  const heatOf = (T, n = N) => 3 * n * kev(T) * 1000 * QE / 1e6;             // 이온과 전자가 가진 열(MJ/m³)
  const leak = (T, tau, n = N) => heatOf(T, n) / tau + brems(T, n);
  /* 이득 Q = 융합으로 나온 열 ÷ 밖에서 넣은 열. 헬륨이 주는 열만으로 버티면 불이 붙은 것(끝없이 큼). 1000 에서 자른다 */
  const TOP = 1000;
  function gain(T, tau, n = N) { const f = fusion(T, n), need = leak(T, tau, n) - f / 5; return need <= f / TOP ? TOP : f / need; }
  /* 이득 Q 를 내는 데 필요한 세 수의 곱 nTτ (keV·s/m³) */
  function triple(T, Q) { const k = kev(T), d = (.2 + (Q === Infinity ? 0 : 1 / Q)) * rate(T) * EF * 1000 / 4 - 5.35e-37 / (QE * 1000) * Math.sqrt(k); return d > 0 ? 3 * k * k / d : Infinity; }
  const product = (T, tau, n = N) => n * kev(T) * tau;
  /* 막대의 칸 → 가두는 시간(초). 1 · 2 · 5 로 올라간다 */
  const STEP = [.01, .02, .05, .1, .2, .5, 1, 2, 5, 10];
  function tau(i) { const a = Math.max(0, Math.min(9, i)), k = Math.min(8, Math.floor(a)), u = a - k; return Math.exp(Math.log(STEP[k]) + (Math.log(STEP[k + 1]) - Math.log(STEP[k])) * u); }
  const cool = (T0, t, tau) => T0 * Math.exp(-t / tau);                      // 가열을 끈 뒤의 온도
  /* 장치: 큰반지름 · 작은반지름(m) · 세로로 늘어난 정도, 이득과 그 해. 세 수의 곱은 논문 표의 가운데 값(온도는 keV) */
  const DEV = [
    {n: 'KSTAR', R: 1.8, a: .5, k: 2, tau: .1},
    {n: 'JET', R: 2.96, a: 1.25, k: 1.7, tau: .5, Q: .67, y: 1997},
    {n: 'ITER', R: 6.2, a: 2, k: 1.85, tau: 3.7, Q: 10},
  ];
  const SPOT = [['T-3', 1969, .3, 2e16], ['PLT', 1976, 1.54, 3.2e18], ['KSTAR', 2014, 2, 9.6e18], ['JET', 1997, 28, 4.7e20], ['ITER', 0, 20, 7.4e21]];
  const LONG = [[2018, 1.5], [2019, 8], [2020, 20], [2021, 30], [2024, 48]]; // KSTAR 가 이온 1억 도를 지킨 시간(초)
  const mass = (R, a, k, n) => 2 * Math.PI ** 2 * R * a * a * k * n * MD * 1e6; // 도넛 속 중수소의 질량(mg)
  const api = {mass, WALL, MD, ME, speed, radius, turns, hz, cross, drift, kev, rate, EF, EA, EN, N, fusion, brems, heatOf, leak, TOP, gain, triple, product, STEP, tau, cool, DEV, SPOT, LONG};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G4_15 = api;
})(typeof window !== 'undefined' ? window : globalThis);
