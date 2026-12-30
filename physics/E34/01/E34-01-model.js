/* E34-01 불확정성과 원자모형: 위치를 좁힌 전자의 속력 퍼짐과 수소 원자의 크기. 브라우저(window.E34_01)와 Node 테스트(tests/E34-01-model.test.cjs)에서 같이 쓴다.
   위치의 폭 Δx 는 nm, 운동량의 퍼짐은 10⁻²⁵ kg·m/s, 속력은 km/s, 시간은 fs(10⁻¹⁵초), 에너지는 eV.
   Δp 는 불확정성 원리가 허락하는 가장 작은 값 h/4πΔx 로 잡는다. 원자의 크기는 가둔 전자의 운동량을 h/2πr 로 어림한 셈이다 */
(function (root) {
  'use strict';
  const H = 6.626e-34, ME = 9.109e-31, BALL = .145, A0 = .0529, RY = 13.6;
  const dp = dx => H / (4 * Math.PI * dx * 1e-9) / 1e-25;                     // 위치의 폭 → 운동량의 퍼짐
  const dv = (dx, m = ME) => dp(dx) * 1e-25 / m / 1000;                       // → 속력의 퍼짐
  const later = (dx, t) => Math.hypot(dx, dv(dx) * t * 1e-3);                 // t fs 뒤의 폭. 1 km/s 로 1 fs 가면 0.001 nm
  const ballDrift = (dx, sec) => dv(dx, BALL) * 1000 * sec;                   // 야구공(145 g)이 sec 초 동안 어긋나는 거리(m)
  /* 수소 원자: 반지름 r(nm) 안에 가둔 전자 */
  const kin = r => RY * (A0 / r) ** 2;                                        // 좁힐수록 커지는 운동 에너지
  const pot = r => -2 * RY * A0 / r;                                          // 원자핵에서 멀수록 높아지는 전기 에너지
  const sum = r => kin(r) + pot(r);
  /* 전자를 거리 r 안에서 찾을 확률과, 거리마다의 확률(가장 큰 값을 1 로) */
  const inside = r => { const x = r / A0; return 1 - (1 + 2 * x + 2 * x * x) * Math.exp(-2 * x); };
  const often = r => { const x = r / A0; return x * x * Math.exp(2 - 2 * x); };
  /* 확률 u 에 맞는 거리 */
  const pick = u => { let a = 0, b = A0 * 12; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (inside(c) < u) a = c; else b = c; } return (a + b) / 2; };
  /* 늘 같은 순서로 나오는 0~1 의 수 */
  const dice = n => { let s = n; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
  /* 똑같이 준비한 원자에서 전자를 n 번 찾은 자리(nm). r 은 거리, x · y 는 앞에서 본 자리 */
  const finds = (n, seed = 20) => { const d = dice(seed); return Array.from({length: n}, () => { const r = pick(d()), c = 2 * d() - 1, f = 2 * Math.PI * d(), s = Math.sqrt(1 - c * c); return {r, x: r * s * Math.cos(f), y: r * c}; }); };
  /* 종 모양으로 퍼진 두 수(위치와 속도에 하나씩) */
  const bells = (n, seed = 7) => { const d = dice(seed); return Array.from({length: n}, () => { const u = Math.sqrt(-2 * Math.log(1 - d())), f = 2 * Math.PI * d(); return [u * Math.cos(f), u * Math.sin(f)]; }); };
  const api = {H, ME, BALL, A0, RY, dp, dv, later, ballDrift, kin, pot, sum, inside, often, pick, finds, bells};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E34_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
