/* X16-01 베르누이 방정식: 굵기가 바뀌는 관과 피토관의 계산 모형. 브라우저(window.X16_01)와 Node 테스트(tests/X16-01-model.test.cjs)에서 같이 쓴다.
   g = 10 m/s², 물 1000 kg/m³, 땅 가까이의 공기 1.2 kg/m³. 점성과 소용돌이가 없고 줄어들지 않는 고른 흐름으로 본다.
   압력은 대기압보다 높은 몫(Pa), 넓이는 cm², 관의 길이와 높이는 cm, 속력은 m/s */
(function (root) {
  'use strict';
  const {sqrt, max, min, hypot} = Math;
  const G = 10, RHO = 1000, AIR = 1.2, A1 = 160, P1 = 4000;
  const speed2 = (a, v) => A1 * v / a;                                   // 연속 방정식 A₁v₁ = A₂v₂
  const head = (v, rho = RHO) => rho * v * v / 2;                        // ½ρv²
  const press = (a, v, z = 0) => P1 + head(v) - head(speed2(a, v)) - RHO * G * z / 100;   // 베르누이 방정식
  const cm = p => p / (RHO * G) * 100;                                   // 압력을 물기둥의 높이로
  const litre = v => A1 * 1e-4 * v * 1000;                               // 1초에 지나가는 물(L)
  /* 물 V(L)가 지나가는 동안: 뒤에서 밀어 준 일, 앞을 밀어내느라 쓴 일, 높이에 쓴 일, 앞뒤의 운동 에너지 (J) */
  const work = (a, v, V, z = 0) => ({into: P1 * V / 1000, out: press(a, v, z) * V / 1000, lift: RHO * G * z / 100 * V / 1000, k1: head(v) * V / 1000, k2: head(speed2(a, v)) * V / 1000});
  const venturi = (dh, a) => sqrt(2 * G * dh / 100 / ((A1 / a) ** 2 - 1));   // 물기둥의 차(cm) → 들어오는 속력
  /* 관의 모양: 0~28 넓은 곳, 28~40 좁아지고, 40~66 좁은 곳, 66~80 넓어진다 (cm) */
  const sm = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };
  const neck = x => sm((x - 28) / 12) * (1 - sm((x - 66) / 14));
  const area = (x, a) => A1 + (a - A1) * neck(x);
  const radius = (x, a) => sqrt(area(x, a) / Math.PI);
  const at = (x, a, v, z = 0) => { const u = speed2(area(x, a), v), h = z * neck(x); return {u, h, p: P1 + head(v) - head(u) - RHO * G * h / 100}; };
  /* xa~xb 사이의 물을 부피로 센 표. pos(q) 는 앞에서부터 q(0~1)만큼의 부피가 놓인 자리 */
  const lane = (a, xa, xb, n = 240) => {
    const d = (xb - xa) / n, S = [0];
    for (let i = 0; i < n; i++) S.push(S[i] + area(xa + (i + .5) * d, a) * d);
    const V = S[n];
    return {V, pos(q) { const t = q * V; if (t <= 0) return xa + t / A1; if (t >= V) return xb + (t - V) / A1; let lo = 0, hi = n; while (hi - lo > 1) { const c = (lo + hi) >> 1; if (S[c] > t) hi = c; else lo = c; } return xa + (lo + (t - S[lo]) / (S[hi] - S[lo])) * d; }, vol(x) { const u = (x - xa) / d, i = max(0, min(n - 1, Math.floor(u))); return (S[i] + (S[i + 1] - S[i]) * (u - i)) / V; }};
  };
  /* 피토관 */
  const dyn = (rho, v) => head(v, rho);                                  // 맞서는 구멍과 옆 구멍의 압력 차
  const back = (rho, dp) => sqrt(max(0, 2 * dp / rho));                  // 압력 차 → 속력
  const dial = (rho, v) => back(AIR, dyn(rho, v));                       // 1.2 kg/m³ 로 눈금을 매긴 속력계
  /* 앞 구멍이 막힌 채 dh(m) 올라가면: 갇힌 압력은 그대로인데 옆 구멍의 바깥 압력은 ρg·dh 만큼 낮아진다 */
  const iced = (rho, v, dh) => back(AIR, dyn(rho, v) + rho * G * dh);
  /* 표준 대기에서 공기의 밀도가 rho 인 높이(m). 11 km 아래에서 맞다 */
  const alt = rho => max(0, (1 - (rho / 1.225) ** (1 / 4.2559)) / 2.25577e-5);
  /* 끝이 둥근 관 둘레의 흐름: 고른 흐름(속력 1)에 원점의 원천을 더한 정확한 해. 멀리 뒤에서 관의 반지름이 1, 멈추는 점은 x = −½ */
  const Q = .25;
  const flow = (x, y) => { const r = hypot(x, y) || 1e-9, k = Q / (r * r * r); return [1 + k * x, k * y]; };
  const cp = (x, y) => { const [u, v] = flow(x, y); return 1 - u * u - v * v; };   // (압력 − 바깥 압력) ÷ ½ρv²
  /* 멀리 앞에서 축까지의 거리가 b 였던 공기가 지나는 길의 높이. b = 0 이면 관의 겉면 */
  const skin = (x, b = 0) => { let lo = 0, hi = 1.05 + b; for (let i = 0; i < 40; i++) { const y = (lo + hi) / 2; if (y * y > b * b + 2 * Q * (1 + x / hypot(x, y))) hi = y; else lo = y; } return (lo + hi) / 2; };
  /* 그 길을 따라가는 공기의 시간표 [x, y] 를 dt 마다 */
  const path = (b, x0, x1, dt = .05) => {
    let x = x0, y = skin(x0, b);
    const L = [[x, y]];
    for (let i = 0; i < 4000 && x < x1; i++) {
      const [a, c] = flow(x, y), [p, q] = flow(x + a * dt / 2, y + c * dt / 2);
      x += p * dt; y += q * dt;
      L.push([x, y]);
    }
    return L;
  };
  const api = {G, RHO, AIR, A1, P1, speed2, head, press, cm, litre, work, venturi, neck, area, radius, at, lane, dyn, back, dial, iced, alt, flow, cp, skin, path};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X16_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
