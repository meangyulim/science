/* X41-02 분산과 군속도. 브라우저(window.X41_02)와 Node 테스트(tests/X41-02-model.test.cjs)에서 같이 쓴다.
   ① 물결: 표면 장력을 뺀 물결 ω² = gk tanh(kh). 두 물결의 길이 a, b (m), 물의 깊이 h (m)
   ② 광섬유의 펄스: 밝기가 exp(−t²/T²) 인 종 모양. T (ps), 분산의 세기 β (ps²/km), 거리 z (km) */
(function (root) {
  'use strict';
  const {PI, sqrt, tanh, exp, abs, cos, sin} = Math, G = 9.8, KM = 20;
  const K = L => 2 * PI / L;
  const omega = (k, h = 1e9) => sqrt(G * k * tanh(k * h));
  /* 두 물결을 겹친 것: 물마루의 빠르기 c, 무리의 빠르기 u, 무리의 길이 L */
  const pair = (k1, w1, k2, w2) => ({k1, w1, k2, w2, c: (w1 + w2) / (k1 + k2), u: (w1 - w2) / (k1 - k2), L: 2 * PI / abs(k1 - k2), lam: 4 * PI / (k1 + k2)});
  const two = (a, b, h) => pair(K(a), omega(K(a), h), K(b), omega(K(b), h));
  const eta = (p, x, t) => (cos(p.k1 * x - p.w1 * t) + cos(p.k2 * x - p.w2 * t)) / 2;
  const env = (p, x, t) => abs(cos((p.k1 - p.k2) / 2 * (x - p.u * t)));
  /* 한 물결 둘레의 좁은 무리: dω/dk */
  const group = (k, h = 1e9) => { const q = k * h; return omega(k, h) / k / 2 * (1 + (q > 300 ? 0 : 2 * q / Math.sinh(2 * q))); };
  /* 돌이 눌러 만든 물결: 여러 파의 합. 파마다 회전을 이어 곱해 빨리 더한다 */
  const DK = .07, NK = 120, A0 = .38;
  const splash = (t, X, n) => {
    const out = new Float64Array(n + 1), d = X / n;
    for (let j = 0; j < NK; j++) {
      const k = (j + .5) * DK, a = exp(-k * k * A0 * A0 / 2) * cos(omega(k) * t), c = cos(k * d), s = sin(k * d);
      let p = 1, q = 0;
      for (let i = 0; i <= n; i++) { out[i] -= a * p; const r = p * c - q * s; q = p * s + q * c; p = r; }
    }
    for (let i = 0; i <= n; i++) out[i] *= DK * A0 / sqrt(PI / 2);
    return out;
  };
  /* 펄스 */
  const slip = (T, B, z = KM) => B * z / T;                     // 색마다 벌어진 시간
  const width = (T, B, z = KM) => sqrt(T * T + slip(T, B, z) ** 2);
  const bright = (x, T, B, z) => { const w = width(T, B, z); return T / w * exp(-x * x / w / w); };
  const tint = (x, T, B, z) => B * z * x / (T * width(T, B, z) ** 2);   // 그 자리 색의 치우침 (1/T 로 나눈 값)
  const api = {G, KM, K, omega, pair, two, eta, env, group, splash, slip, width, bright, tint};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X41_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
