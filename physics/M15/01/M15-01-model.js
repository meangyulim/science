/* M15-01 탈출 속도: 천체의 탈출 속도와 대기의 계산 모형. 브라우저(window.M15_01)와 Node 테스트(tests/M15-01-model.test.cjs)에서 같이 쓴다.
   속력 km/s, 에너지는 1 kg 에 대한 값 MJ (1 MJ/kg = 1 (km/s)²). 천체의 질량(10²⁴ kg)과 반지름(km)은 NASA 행성 자료.
   T 는 공기가 새어 나가는 높은 하늘의 대략 온도(K). 달은 공기가 없어서 한낮 땅의 온도를 쓴다 */
(function (root) {
  'use strict';
  const G = 6.674e-11, RG = 8.314;
  const BODY = [
    {n: '달', M: .0735, R: 1737, ve: 2.4, T: 390},
    {n: '타이탄', M: .1345, R: 2575, ve: 2.6, T: 155},
    {n: '화성', M: .642, R: 3390, ve: 5, T: 200},
    {n: '지구', M: 5.97, R: 6371, ve: 11.2, T: 1000},
    {n: '목성', M: 1898, R: 71492, ve: 59.5, T: 900},
  ];
  const GAS = [{n: '수소', f: 'H₂', w: 2}, {n: '헬륨', f: 'He', w: 4}, {n: '수증기', f: 'H₂O', w: 18}, {n: '질소', f: 'N₂', w: 28}, {n: '이산화탄소', f: 'CO₂', w: 44}];
  const escape = (M, R) => Math.sqrt(2 * G * M * 1e24 / (R * 1e3)) / 1e3;      // ½v² = GM/R
  const cost = ve => ve * ve / 2;                                             // 1 kg 을 아주 멀리 꺼내는 데 드는 에너지 = GM/R
  const kin = v => v * v / 2;
  /* 곧장 위로 쏘면 올라가는 높이(km). ½v² = GM/R − GM/(R+h) → h = R·k/(1−k), k = (v/ve)² */
  const top = (v, b) => { const k = (v / b.ve) ** 2; return k >= 1 - 1e-9 ? Infinity : b.R * k / (1 - k); };
  const left = (v, b) => Math.sqrt(Math.max(0, v * v - b.ve * b.ve));          // 아주 멀리 간 뒤에 남는 속력
  const speedAt = (v, b, h) => Math.sqrt(Math.max(0, v * v - b.ve * b.ve * h / (b.R + h)));
  /* 쏜 뒤의 시간표: 높이(km)를 n 칸으로. 되돌아오면 땅까지, 빠져나가면 far(km) 까지 */
  function climb(v, b, far) {
    const h0 = top(v, b), out = !Number.isFinite(h0), g0 = b.ve * b.ve / (2 * b.R), P = [[0, 0]];
    if (!out) {                                                               // r = a(1+cosθ) 꼴의 사이클로이드
      const a = (b.R + h0) / 2, mu = b.ve * b.ve * b.R / 2, w = Math.sqrt(a ** 3 / mu), s = Math.acos(Math.max(-1, Math.min(1, b.R / a - 1)));
      for (let i = 1; i <= 60; i++) { const th = -s + 2 * s * i / 60; P.push([w * (th + Math.sin(th) + s + Math.sin(s)), a * (1 + Math.cos(th)) - b.R]); }
      return {out, h0, T: P[60][0], P};
    }
    let t = 0, h = 0; const d = far / 240;
    while (h < far) { t += d / Math.max(.02, speedAt(v, b, h + d / 2)); h += d; P.push([t, h]); }
    return {out, h0, T: t, P, g0};
  }
  const at = (c, t) => { const P = c.P; if (t <= 0) return 0; if (t >= c.T) return P[P.length - 1][1]; let i = 1; while (P[i][0] < t) i++; const [a, x] = P[i - 1], [b, y] = P[i]; return x + (y - x) * (t - a) / (b - a || 1); };
  /* 기체 분자의 평균 속력(제곱 평균 제곱근): ½mu² = (3/2)kT → u = √(3RT/M) */
  const molecule = (w, T) => Math.sqrt(3 * RG * T / (w / 1e3)) / 1e3;
  const hold = (b, g) => b.ve / molecule(g.w, b.T);                           // 탈출 속도가 분자 속력의 몇 배
  const KEEP = 6;                                                            // 어림 규칙: 6배가 넘으면 오래 붙잡는다
  const keeps = (b, g) => hold(b, g) > KEEP;
  const PETROL = 32;                                                         // 휘발유 1 L 의 열 MJ (약)
  const api = {G, BODY, GAS, escape, cost, kin, top, left, speedAt, climb, at, molecule, hold, KEEP, keeps, PETROL};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.M15_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
