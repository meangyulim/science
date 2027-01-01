/* X23-03 벡터 퍼텐셜: ① 긴 코일 둘레의 벡터 퍼텐셜 ② 두 틈 뒤에 숨긴 가는 코일이 전자의 줄무늬를 미는 것(아하로노프–봄)의 계산 모형.
   브라우저(window.X23_03)와 Node 테스트(tests/X23-03-model.test.cjs)에서 같이 쓴다.
   ① 자기장 mT(보는 사람 쪽이 +), 거리 cm, 선속 μWb, 벡터 퍼텐셜 μT·m(시계 반대 방향이 +). 끝없이 긴 코일로 본다
   ② 선속은 h/e 를 한 칸으로, 두 틈 사이 μm, 화면의 자리 μm. 전자의 파장 5 pm, 화면까지 1 m */
(function (root) {
  'use strict';
  const {PI, sin, cos, abs, min, hypot} = Math, TAU = 2 * PI;
  const RC = 2;                                                     // 코일의 반지름 cm
  const flux = (B, r, R = RC) => B * PI * min(abs(r), R) ** 2 * .1; // 반지름 r 인 고리가 둘러싼 선속
  const around = r => TAU * r;                                      // 둘레 cm
  const pot = (B, r, R = RC) => (r ? flux(B, r, R) / (around(r) * .01) : 0);
  const at = (B, x, y, R = RC) => { const r = hypot(x, y), a = r ? pot(B, r, R) / r : 0; return [-y * a, x * a]; };
  /* 가운데 (cx, cy), 반지름 r 인 고리를 시계 반대 방향으로 돌며 A·dl 을 더해 간 값(μWb). add 는 모든 자리에 똑같이 더한 화살표 */
  function sum(B, cx, cy, r, n = 180, add = [0, 0], R = RC) {
    const S = [0], dl = TAU * r / n * .01;
    for (let i = 0; i < n; i++) { const a = TAU * (i + .5) / n, A = at(B, cx + r * cos(a), cy + r * sin(a), R); S.push(S[i] + (-(A[0] + add[0]) * sin(a) + (A[1] + add[1]) * cos(a)) * dl); }
    return S;
  }
  /* A 를 물의 흐름처럼 여겼을 때: 코일 둘레를 도는 빠르기(가운데를 1 로)와 제자리에서 도는 빠르기 */
  const turn = (r, R = RC) => (r <= R ? 1 : (R / r) ** 2), own = (r, R = RC) => (r < R ? 1 : 0);
  /* 자기장이 1초에 dB(mT) 만큼 변할 때의 전기장 mV/m, 한 바퀴의 기전력 mV */
  const elec = (dB, r, R = RC) => -pot(dB, r, R) * 1e-3, emf = (dB, r, R = RC) => -flux(dB, r, R) * 1e-3;

  const H = 6.62607015e-34, E = 1.602176634e-19, HE = H / E, LAM = 5, FAR = 1;
  const phase = F => 360 * F, wb = F => F * HE;
  const gap = d => LAM * 1e-12 * FAR / (d * 1e-6) * 1e6;            // 줄 간격 μm
  const shift = (F, d) => F * gap(d);
  const WIDE = .2;                                                  // 틈 하나의 너비 μm → 전체 언덕의 폭
  const hill = y => { const u = PI * y * 1e-6 * WIDE * 1e-6 / (LAM * 1e-12 * FAR); return abs(u) < 1e-9 ? 1 : (sin(u) / u) ** 2; };
  const light = (y, d, F) => hill(y) * cos(PI * (y / gap(d) - F)) ** 2;
  /* 코일에서 본 각이 a 에서 b 로 바뀌는 동안 전자(음전하)의 바늘이 더 도는 각(°) */
  const extra = (F, a, b) => -phase(F) * (b - a) / TAU;
  /* 전자가 내려앉는 자리 n 개: 밝기에 비례해 뽑는다(늘 같은 차례) */
  function hits(n, d, F, W = 22) {
    const N = 1600, C = [0]; for (let i = 0; i < N; i++) C.push(C[i] + light(-W + 2 * W * (i + .5) / N, d, F));
    const T = C[N], P = []; let z = 20260; const rnd = () => (z = (z * 48271) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const g = rnd(); let a = 0, b = N; while (b - a > 1) { const c = (a + b) >> 1; if (C[c] / T <= g) a = c; else b = c; } P.push([-W + 2 * W * (a + (g - C[a] / T) / (C[b] / T - C[a] / T || 1)) / N, rnd()]); }
    return P;
  }
  const api = {RC, flux, around, pot, at, sum, turn, own, elec, emf, HE, LAM, FAR, WIDE, phase, wb, gap, shift, hill, light, extra, hits};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X23_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
