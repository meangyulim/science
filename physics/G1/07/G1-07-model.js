/* G1-07 회전 운동 방정식: 질량이 있는 도르래에 걸린 두 추, 한쪽 끝을 바닥에 대고 넘어지는 막대의 계산 모형.
   브라우저(window.G1_07)와 Node 테스트(tests/G1-07-model.test.cjs)에서 같이 쓴다. 단위 m·kg·s·N·rad, g = 10 m/s²
   도르래는 속이 고르게 찬 원판(½MR²), 반지름 0.2 m. 가벼운 쪽 추는 늘 1 kg. 줄은 가볍고 도르래에서 미끄러지지 않는다. 축의 마찰은 없다
   막대는 고르고(⅓ML²) 3 kg, 바닥에 닿은 끝은 미끄러지지 않는다. 각은 바닥에서 잰다 */
(function (root) {
  'use strict';
  const G = 10, R = .2, LIGHT = 1, RAD = Math.PI / 180;
  /* ── 도르래: M 도르래의 질량, m 무거운 쪽 추 ── */
  const inertia = M => M * R * R / 2;
  const extra = m => (m - LIGHT) * G;                            // 두 추의 무게의 차
  const total = (M, m) => m + LIGHT + M / 2;                     // 도르래는 제 질량의 절반만큼 보탠다: I/R² = ½M
  const acc = (M, m) => extra(m) / total(M, m);
  const heavy = (M, m) => m * (G - acc(M, m));                   // 내려가는 쪽 줄의 장력: mg − T = ma
  const light = (M, m) => LIGHT * (G + acc(M, m));               // 올라가는 쪽 줄의 장력: T − mg = ma
  const torque = (M, m) => (heavy(M, m) - light(M, m)) * R;      // 장력의 차 × 반지름
  const spin = (M, m) => acc(M, m) / R;                          // 각가속도 a = Rα
  const drop = (a, t) => a * t * t / 2;
  /* 무게의 차를 셋이 나눠 가진 몫: 무거운 추, 가벼운 추, 도르래 */
  const share = (M, m) => { const a = acc(M, m); return {heavy: m * a, light: LIGHT * a, pulley: M / 2 * a}; };

  /* ── 막대: L 길이, th 바닥과 이루는 각(°) ── */
  const ROD = 3;
  const rodI = L => ROD * L * L / 3;
  const rodArm = (L, th) => L / 2 * Math.cos(th * RAD);          // 무게가 작용하는 선까지의 거리
  const rodTorque = (L, th) => ROD * G * rodArm(L, th);
  const rodSpin = (L, th) => rodTorque(L, th) / rodI(L);         // (3g/2L)cosθ
  const rodAt = (L, th, x) => x * rodSpin(L, th);                // 바닥에 닿은 끝에서 x 떨어진 자리의 가속도
  const tip = (L, th) => rodAt(L, th, L);                        // 1.5 g cosθ
  const stay = L => 2 * L / 3;                                   // 수평에서 놓을 때 이 자리까지는 g 이하
  /* 넘어지는 시간표. 놓은 뒤 각(°)을 조금씩 나눠 더해 구한다 */
  function fall(L, th0) {
    const dt = .0005, k = 1.5 * G / L, th = [th0 * RAD], f = a => -k * Math.cos(a);
    let a = th0 * RAD, w = 0;
    while (a > 0 && th.length < 2e4) {
      const m = a + w * dt / 2, v = w + f(a) * dt / 2;
      a += v * dt; w += f(m) * dt; th.push(a);
    }
    const n = th.length - 1, p = th[n - 1], T = n ? (n - 1 + p / (p - th[n])) * dt : 0;
    return {T, at: t => { if (t >= T) return 0; const i = Math.max(0, t / dt), j = Math.floor(i); return Math.max(0, th[j] + (th[Math.min(n, j + 1)] - th[j]) * (i - j)) / RAD; }};
  }
  /* 수평에서 놓은 막대가 t 초 뒤 수평 아래로 내려간 각(°) */
  function swing(L, t) {
    const n = 60, d = t / n, k = 1.5 * G / L;
    let a = 0, w = 0;
    for (let i = 0; i < n; i++) { const m = a + w * d / 2, v = w + k * Math.cos(a) * d / 2; a += v * d; w += k * Math.cos(m) * d; }
    return a / RAD;
  }
  const ball = h => Math.sqrt(2 * h / G);                        // 높이 h 에서 떨어지는 공이 걸리는 시간
  const api = {G, R, LIGHT, ROD, inertia, extra, total, acc, heavy, light, torque, spin, drop, share, rodI, rodArm, rodTorque, rodSpin, rodAt, tip, stay, fall, swing, ball};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G1_07 = api;
})(typeof window !== 'undefined' ? window : globalThis);
