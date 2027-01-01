/* X54-01 각운동량의 양자화: ① 크기 √(l(l+1))ħ 와 한 방향 성분 mħ, 구면 조화 함수 ② 도는 두 원자 분자의 에너지 칸과 전파 선의 계산 모형.
   브라우저(window.X54_01)와 Node 테스트(tests/X54-01-model.test.cjs)에서 같이 쓴다.
   각운동량은 ħ 의 몇 배, 각은 도, 원자 사이의 거리는 nm, 관성 모멘트는 10⁻⁴⁶ kg·m², 진동수는 GHz, 온도는 K.
   ② 는 원자 사이의 거리가 변하지 않는 단단한 회전자로 본다(빨리 돌 때 조금 늘어나는 것은 무시) */
(function (root) {
  'use strict';
  const {PI, abs, round, cos, sin, sqrt, exp, acos, max, min} = Math, TAU = 2 * PI;
  const H = 6.62607015e-34, HB = H / TAU, KB = 1.380649e-23, U = 1.66053906660e-27;
  const fit = (l, m) => max(-round(l), min(round(l), round(m)));     // m 은 −l 부터 l 까지의 정수
  const len = l => sqrt(l * (l + 1));                                // 크기 ÷ ħ
  const side = (l, m) => sqrt(max(0, l * (l + 1) - m * m));          // z 에 수직인 성분의 크기 ÷ ħ
  const tilt = (l, m) => (l > 0 ? acos(max(-1, min(1, m / len(l)))) * 180 / PI : 90);
  const list = l => Array.from({length: 2 * l + 1}, (_, i) => i - l);
  const fact = n => { let v = 1; for (let i = 2; i <= n; i++) v *= i; return v; };
  /* 버금 르장드르 함수 P_l^m(x), m ≥ 0 (부호 (−1)^m 은 뺐다) */
  const leg = (l, m, x) => {
    let a = 1; const q = sqrt(max(0, 1 - x * x));
    for (let i = 1; i <= m; i++) a *= (2 * i - 1) * q;
    if (l === m) return a;
    let b = x * (2 * m + 1) * a;
    for (let k = m + 2; k <= l; k++) { const c = ((2 * k - 1) * x * b - (k + m - 1) * a) / (k - m); a = b; b = c; }
    return b;
  };
  const norm = (l, m) => sqrt((2 * l + 1) / (4 * PI) * fact(l - abs(m)) / fact(l + abs(m)));
  const theta = (l, m, x) => norm(l, m) * leg(l, abs(m), x);          // |Y_lm|, x = cos θ. φ 쪽은 e^{imφ}
  const real = (l, m, x, f) => theta(l, m, x) * (m ? sqrt(2) * (m > 0 ? cos(m * f) : sin(-m * f)) : 1); // 실수로 나타낸 꼴
  /* 마디: 위도의 원뿔 l − |m| 개(평평한 적도 포함)와 세로로 자른 면 |m| 개 */
  const cones = (l, m) => {
    const a = [], N = 2000, f = x => leg(l, abs(m), x);
    for (let i = 1; i < N; i++) { let p = -1 + 2 * (i - .5) / N, q = p + 2 / N; if (f(p) * f(q) < 0) { for (let k = 0; k < 40; k++) { const c = (p + q) / 2; if (f(p) * f(c) <= 0) q = c; else p = c; } a.push((p + q) / 2); } }
    return a;
  };
  /* Lz = m 인 상태에서 Lx 를 재어 k 가 나올 확률: 90° 돌리는 위그너 d 행렬의 제곱 */
  const across = (l, m, k) => {
    let s = 0;
    for (let i = 0; i <= 2 * l; i++) { const a = l + m - i, b = k - m + i, c = l - k - i; if (a < 0 || b < 0 || c < 0) continue; s += (b % 2 ? -1 : 1) / (fact(a) * fact(i) * fact(b) * fact(c)); }
    return (s * sqrt(fact(l + k) * fact(l - k) * fact(l + m) * fact(l - m)) / 2 ** l) ** 2;
  };
  /* ── ② 도는 분자 ── */
  const C12 = 12, C13 = 13.00335483507, O16 = 15.99491461957;
  const mu = (a = C12, b = O16) => a * b / (a + b) * U;              // 환산 질량 kg
  const inertia = (r, a, b) => mu(a, b) * (r * 1e-9) ** 2 * 1e46;
  const first = I => HB / (TAU * I * 1e-46) * 1e-9;                  // l = 0 → 1 선의 진동수 GHz = ħ/2πI
  const line = (l, I) => (l + 1) * first(I);                         // l → l + 1
  const energy = (l, I) => l * (l + 1) * HB * HB / (2 * I * 1e-46);  // J
  const dist = (f, a, b) => sqrt(HB / (TAU * f * 1e9) / mu(a, b)) * 1e9; // 첫 선의 진동수 GHz 에서 거리 nm
  const weight = (l, I, T) => (2 * l + 1) * exp(-energy(l, I) / (KB * T));
  const share = (I, T, N = 60) => { const w = Array.from({length: N}, (_, l) => weight(l, I, T)), z = w.reduce((a, b) => a + b, 0); return w.map(v => v / z); };
  const best = (I, T) => { let b = 0; for (let l = 1; l < 60; l++) if (weight(l, I, T) > weight(b, I, T)) b = l; return b; };
  const top = (I, T) => sqrt(KB * T * I * 1e-46 / (HB * HB)) - .5;   // 가장 많은 칸을 이어진 수로 보았을 때
  const api = {H, HB, KB, U, fit, len, side, tilt, list, leg, theta, real, cones, across, mu, inertia, first, line, energy, dist, weight, share, best, top, C12, C13, O16};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X54_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
