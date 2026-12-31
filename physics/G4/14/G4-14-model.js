/* G4-14 핵분열과 연쇄 반응: 세대마다 k배로 번지는 핵분열과, 원자로에서 k 를 1에 맞추는 법. 브라우저(window.G4_14)와 Node 테스트(tests/G4-14-model.test.cjs)에서 같이 쓴다.
   에너지는 MeV, 온도는 °C, 시간은 초. 원자로의 제어봉 · 물의 효과와 되먹임은 뜻을 보이려고 정한 모형 값이고, 지발 중성자와 물의 밀도는 자료 값이다 */
(function (root) {
  'use strict';
  const NU = 2.43, EF = 200, MEV = 1.602e-13;                                 // 분열 한 번에 나오는 중성자 수(평균) · 에너지(MeV)
  const start = 100;                                                         // 첫 세대의 분열 수
  const fissions = (k, n) => start * k ** n;
  const energy = (k, n) => fissions(k, n) * EF;                              // 그 세대가 낸 에너지(MeV)
  /* 분열 한 번의 에너지가 나뉘는 곳(MeV): 날아가는 두 조각 · 곧바로 나온 중성자와 감마선 · 조각이 나중에 내는 방사선(중성미자까지) */
  const SHARE = [169.1, 4.8 + 7.0, 6.5 + 6.3 + 8.8];
  const COAL = 2.93e10;                                                      // 석탄 1톤을 태운 열(J). 석탄 환산톤
  const gram = () => 6.022e23 / 235 * EF * MEV;                              // 우라늄 235 1 g 이 모두 분열한 에너지(J)
  const coal = () => gram() / COAL;

  /* 늘 같은 난수 */
  const dice = seed => { let x = (seed * 48271 + 11) % 2147483647; return () => (x = x * 16807 % 2147483647) / 2147483647; };
  /* 확률로 뽑은 연쇄 반응: 분열마다 중성자가 2개나 3개(평균 2.43개) 나오고, 하나하나가 k / 2.43 의 확률로 다시 분열을 일으킨다 */
  function chain(k, gens, seed, n0 = start) {
    const d = dice(seed), out = [n0], p = k / NU;
    for (let g = 0; g < gens; g++) {
      let next = 0;
      for (let i = 0; i < out[g]; i++) { const m = d() < NU - 2 ? 3 : 2; for (let j = 0; j < m; j++) if (d() < p) next++; }
      out.push(next);
    }
    return out;
  }
  /* 덩어리 속에서 떠도는 중성자. r 은 덩어리의 반지름(한 번에 가는 거리 = 1). 밖으로 새거나, 부딪힌 핵에 잡힌다 */
  function wander(r, n, seed, eat = .16) {
    const d = dice(seed), out = [];
    for (let i = 0; i < n; i++) {
      const a = d() * 6.2832, q = Math.sqrt(d()) * r * .86;
      let x = q * Math.cos(a), y = q * Math.sin(a), end = '';
      const p = [[x, y]];
      while (!end) {
        const b = d() * 6.2832, L = Math.min(2.4, -Math.log(1 - d()) * .8 + .2);
        const nx = x + L * Math.cos(b), ny = y + L * Math.sin(b);
        if (nx * nx + ny * ny > r * r) { p.push([nx, ny]); end = 'out'; } else { x = nx; y = ny; p.push([x, y]); if (d() < eat) end = 'hit'; }
      }
      out.push({p, end});
    }
    return out;
  }
  /* 물의 수소와 부딪혀 느려지기: 한 번 부딪히면 에너지는 0 에서 처음 값 사이의 아무 값이나 고르게 된다 */
  const FAST = 2e6, SLOW = .025;                                             // eV
  function slowing(seed) { const d = dice(seed), out = [FAST]; while (out[out.length - 1] > SLOW * 1.6 && out.length < 60) out.push(out[out.length - 1] * Math.max(1e-6, d())); return out; }
  const bumps = Math.log(FAST / SLOW);                                       // 평균 몇 번 부딪혀야 하나
  const nspeed = E => Math.sqrt(2 * E * 1.602e-19 / 1.675e-27) / 1000;       // eV → km/s

  /* ── 원자로 ── */
  /* 155기압 물의 밀도(g/cm³). 280~330 °C 의 자료(IAPWS-97)를 잇는 식 */
  const density = T => { const u = (T - 310) / 10; return .70476 - .02310 * u - .00150 * u * u; };
  const ROD = 3e-5, WATER = 9e-4 / (density(310) - density(320));
  /* 제어봉 50%, 물 310 °C 에서 꼭 1 이 되게 맞춘 모형 */
  const mult = (d, T) => 1 + ROD * (50 - d) + WATER * (density(T) - density(310));
  /* 지발 중성자 여섯 무리(우라늄 235): [몫, 붕괴 상수(1/s)] */
  const LATE = [[.000215, .0124], [.001424, .0305], [.001274, .111], [.002568, .301], [.000748, 1.14], [.000273, 3.01]];
  const BETA = LATE.reduce((a, q) => a + q[0], 0);
  /* k 가 바뀐 뒤 t 초가 지난 출력(처음 = 1). 곧바로 나온 중성자는 순식간에 제자리를 찾는다고 보고, 지발 중성자만 좇는다 */
  const memo = new Map();
  function power(k, t) {
    const key = Math.round(k * 1e6) + '|' + t;
    if (memo.has(key)) return memo.get(key);
    const r = Math.min((k - 1) / k, BETA * .93), c = LATE.map(q => q[0] / q[1]), n = Math.max(1, Math.ceil(t / .05)), h = t / n;
    const P = a => LATE.reduce((s, q, i) => s + q[1] * a[i], 0) / (BETA - r), D = a => { const p = P(a); return LATE.map((q, i) => q[0] * p - q[1] * a[i]); }, go = (a, b, z) => a.map((v, i) => v + b[i] * z);
    let a = c;
    for (let i = 0; i < n; i++) { const k1 = D(a), k2 = D(go(a, k1, h / 2)), k3 = D(go(a, k2, h / 2)), k4 = D(go(a, k3, h)); a = a.map((v, j) => v + h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j])); }
    const v = P(a);
    if (memo.size > 4000) memo.clear();
    memo.set(key, v);
    return v;
  }
  const LIFE = .001;                                                         // 중성자 한 세대(초). 견주어 보려고 넉넉히 잡은 값
  const prompt = (k, t) => Math.exp((k - 1) / LIFE * t);                     // 지발 중성자가 없다면
  /* 제어봉을 뽑은 뒤 물이 스스로 되돌리는 과정. 물은 출력과 식히는 양에 따라 천천히 데워진다. [시간, 출력, 물 온도, k] */
  function feedback(d1, T0 = 310, span = 60, h = .05) {
    let c = LATE.map(q => q[0] / q[1]), T = T0;
    const out = [], W = 34, TAU = 5;                                         // 출력이 1 이면 들어온 물보다 W 도 높아진다
    for (let i = 0; i <= span / h; i++) {
      const k = mult(i * h < 5 ? 50 : d1, T), r = (k - 1) / k, p = LATE.reduce((s, q, j) => s + q[1] * c[j], 0) / (BETA - r);
      out.push([i * h, p, T, k]);
      c = c.map((v, j) => v + h * (LATE[j][0] * p - LATE[j][1] * v));
      T += h * ((T0 - W + W * p) - T) / TAU;
    }
    return out;
  }
  /* 멈춘 뒤의 붕괴열(멈추기 전 출력의 몫). 시간은 초 */
  const DECAY = [[1, .065], [3600, .015], [86400, .004], [604800, .002]];
  function decay(t) {
    const x = Math.log(Math.max(1, t)); let i = 0;
    while (i < DECAY.length - 2 && t > DECAY[i + 1][0]) i++;
    const [a, p] = DECAY[i], [b, q] = DECAY[i + 1], u = Math.min(1, (x - Math.log(a)) / (Math.log(b) - Math.log(a)));
    return Math.exp(Math.log(p) + (Math.log(q) - Math.log(p)) * u);
  }
  const FULL = 3000, BOIL = 2.257e6 + 4186 * 75;                             // 열출력(MW), 25 °C 물 1 kg 을 끓여 없애는 열(J)
  const litres = t => FULL * 1e6 * decay(t) / BOIL;                          // 붕괴열이 1초마다 끓여 없애는 물(L)
  const api = {FULL, litres, NU, EF, SHARE, start, fissions, energy, gram, coal, dice, chain, wander, FAST, SLOW, slowing, bumps, nspeed, density, mult, LATE, BETA, power, prompt, LIFE, feedback, DECAY, decay};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G4_14 = api;
})(typeof window !== 'undefined' ? window : globalThis);
