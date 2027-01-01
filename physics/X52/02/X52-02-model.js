/* X52-02 교환 관계와 불확정성의 계산 모형. 브라우저(window.X52_02)와 Node 테스트(tests/X52-02-model.test.cjs)에서 같이 쓴다.
   1부: 파동 함수의 모양에 「x 곱하기」와 「기울기 재기」를 차례를 바꿔 해 본다. 운동량 연산자는 −iħ × 기울기다.
   2부: 위치의 퍼짐이 1 이 되게 맞춘 네 모양과 그 운동량 모양(푸리에 변환). 길이 nm, 운동량은 ħ/nm */
(function (root) {
  'use strict';
  const {sqrt, exp, cos, sin, PI, abs, round, min, max, log} = Math;
  /* ── 1부 ── 모양 f: 0 종, 1 두 봉우리(왼쪽이 낮다), 2 물결. 높이는 가장 큰 곳이 1 쯤 */
  const hill = (x, c, a, w) => { const u = (x - c) / w, e = a * exp(-u * u / 2); return [e, -u / w * e, (u * u - 1) / (w * w) * e]; };
  const jet = (f, x) => {   // [ψ, ψ′, ψ″]
    f = round(f);
    if (f === 1) { const a = hill(x, -1.4, .65, .6), b = hill(x, 1.2, 1, .6); return a.map((v, i) => v + b[i]); }
    if (f === 2) { const [e, d, q] = hill(x, 0, 1, 1.2), k = 2.4, c = cos(k * x), s = sin(k * x); return [e * c, d * c - k * e * s, q * c - 2 * k * d * s - k * k * e * c]; }
    return hill(x, 0, 1, 1);
  };
  const psi = (f, x) => jet(f, x)[0], slope = (f, x) => jet(f, x)[1];
  const mul = (f, x) => x * psi(f, x);                        // x 를 곱한 모양
  const ab = (f, x) => { const [p, d] = jet(f, x); return p + x * d; };   // 곱한 뒤 기울기 (xψ)′
  const ba = (f, x) => x * slope(f, x);                       // 기울기 뒤 곱하기 xψ′
  const gap = (f, x) => ab(f, x) - ba(f, x);                  // 언제나 ψ
  /* 굽은 정도(기울기의 기울기)로 한 번 더: (xψ)″ − xψ″ = 2ψ′ */
  const ab2 = (f, x) => { const [, d, q] = jet(f, x); return 2 * d + x * q; }, ba2 = (f, x) => x * jet(f, x)[2];

  /* ── 2부 ── */
  const NAMES = ['종 모양', '세모', '상자 바닥', '두 봉우리'], R = 3;
  const LBOX = 1 / sqrt(1 / 12 - 1 / (2 * PI * PI)), TRI = sqrt(10);   // 퍼짐이 1 일 때 상자의 길이, 세모의 반폭
  const split = r => { const S = exp(-r * r / 2), s = 1 / sqrt(1 + r * r / (1 + S)); return {S, s, d: r * s}; };   // 종 둘이 ±d 로 갈라진 모양(퍼짐 1)
  const twoX = (x, r) => { const {S, s, d} = split(r), n = (2 * PI * s * s) ** -.25 / sqrt(2 * (1 + S)); return n * (exp(-((x - d) ** 2) / (4 * s * s)) + exp(-((x + d) ** 2) / (4 * s * s))); };
  const twoK = (k, r) => { const {S, s, d} = split(r); return 2 * cos(k * d) * (2 * s * s / PI) ** .25 * exp(-s * s * k * k) / sqrt(2 * (1 + S)); };
  const twoP = r => { const {S, s} = split(r); return sqrt((1 + S * (1 - r * r)) / (1 + S)) / (2 * s); };
  const sinc = u => (abs(u) < 1e-6 ? 1 : sin(u) / u), W2 = sqrt(2 * PI);
  /* 퍼짐 1 로 맞춘 파동 함수와 운동량 쪽 파동 함수. 모두 좌우 대칭이라 실수다 */
  const ux = (f, x) => (f === 3 ? twoX(x, R) : f === 2 ? (abs(x) < LBOX / 2 ? sqrt(2 / LBOX) * cos(PI * x / LBOX) : 0) : f === 1 ? sqrt(1.5 / TRI) * max(0, 1 - abs(x) / TRI) : (2 * PI) ** -.25 * exp(-x * x / 4));
  const uk = (f, k) => {
    if (f === 3) return twoK(k, R);
    if (f === 2) { const q = PI / LBOX, z = q * q - k * k; return sqrt(2 / LBOX) / W2 * (abs(z) < 1e-5 ? LBOX / 2 : 2 * q * cos(k * LBOX / 2) / z); }
    if (f === 1) return sqrt(1.5 / TRI) * TRI * sinc(k * TRI / 2) ** 2 / W2;
    return (2 / PI) ** .25 * exp(-k * k);
  };
  const ud = (f, x) => (f === 3 ? (twoX(x + 1e-4, R) - twoX(x - 1e-4, R)) / 2e-4 : f === 2 ? (abs(x) < LBOX / 2 ? -sqrt(2 / LBOX) * PI / LBOX * sin(PI * x / LBOX) : 0) : f === 1 ? (abs(x) < TRI ? -Math.sign(x) * sqrt(1.5 / TRI) / TRI : 0) : -x / 2 * ux(0, x));
  const PROD = [.5, sqrt(.3), PI / LBOX, twoP(R)];            // σx·σp (ħ)
  const prod = f => PROD[round(f)], sp = (f, w) => prod(f) / w;
  const px = (f, x, w) => ux(f, x / w) ** 2 / w, pk = (f, k, w) => uk(f, k * w) ** 2 * w;   // 확률 밀도. 넓이가 1
  /* 모서리가 비탈 e 로 내려오는 네모(반폭 b). e 가 0 으로 가면 운동량의 퍼짐이 끝없이 커진다 */
  const slab = (b, e) => {
    const n2 = 2 * b + 2 * e / 3, sx = sqrt((2 * b ** 3 / 3 + 2 * e * (b * b / 3 + b * e / 6 + e * e / 30)) / n2), s = sqrt(2 / e / n2);
    return {sx, sp: s, prod: sx * s, x: x => { const a = abs(x); return (a < b ? 1 : a < b + e ? 1 - (a - b) / e : 0) / sqrt(n2); }, k: k => (abs(k) < 1e-4 ? 2 * b + e : 2 * (cos(k * b) - cos(k * (b + e))) / (k * k * e)) / sqrt(n2) / W2};
  };
  const HBAR = 1.0546e-34, ME = 9.109e-31, speed = p => p * HBAR * 1e9 / ME / 1000;   // 전자의 속도의 퍼짐(km/s). p 는 ħ/nm
  const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const bells = (n, seed) => { const d = dice(seed); return Array.from({length: n}, () => sqrt(-2 * log(1 - d())) * cos(2 * PI * d())); };   // 퍼짐 1 인 종 모양에서 뽑은 값
  const api = {jet, psi, slope, mul, ab, ba, gap, ab2, ba2, NAMES, R, LBOX, TRI, split, twoX, twoK, twoP, ux, uk, ud, prod, sp, px, pk, slab, speed, dice, bells};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X52_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
