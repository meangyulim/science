/* E21-01 빛의 회절과 비누막: 좁은 틈을 지난 빛이 퍼지는 정도, 망원경이 두 별을 갈라 보는지, 세워 둔 비누막의 색을 셈하는 모형. 브라우저(window.E21_01)와 Node 테스트(tests/E21-01-model.test.cjs)에서 같이 쓴다.
   틈의 폭 a 는 μm, 파장 lam 은 nm, 스크린까지 L = 10 cm. 회절은 정성 개념이라 화면에는 식을 쓰지 않는다.
   비누막은 물(굴절률 1.33) 막의 앞면과 뒷면에서 되돌아온 두 빛의 간섭이다. 앞면에서 되돌아온 빛만 뒤집힌다(반 파장).
   막의 두께는 위에서 아래로 고르게 두꺼워지고(쐐기) 시간이 갈수록 얇아진다고 본 모형이다 */
(function (root) {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI, L = 10, N = 1.33, TALL = 6;
  /* ── 좁은 틈 ── */
  const ratio = (a, lam) => a * 1000 / lam;                                  // 틈은 파장의 몇 배
  const angle = (a, lam) => Math.asin(Math.min(1, 1 / ratio(a, lam)));       // 가운데 밝은 빛이 끝나는 각(라디안)
  const width = (a, lam) => 2 * L * Math.tan(angle(a, lam));                 // 스크린의 가운데 밝은 띠(cm)
  const sinc2 = b => (Math.abs(b) < 1e-6 ? 1 : (Math.sin(b) / b) ** 2);
  const bright = (y, a, lam) => sinc2(PI * ratio(a, lam) * y / Math.hypot(y, L));   // 스크린의 높이 y(cm)의 밝기 0~1
  /* 틈의 점 n 개에서 나온 물결을 각 th 쪽에서 모두 더한 높이(1 이면 모두 마루끼리) */
  const gather = (a, lam, th) => Math.sqrt(sinc2(PI * ratio(a, lam) * Math.sin(th)));
  /* 틈 뒤의 물결: 틈의 점마다 나온 둥근 물결의 합. x, y 는 파장 단위. 돌려주는 값은 [코사인 쪽, 사인 쪽] */
  function wavelet(r, x, y, n = Math.max(4, Math.ceil(r * 3))) {
    let c = 0, s = 0;
    const d = r / n;
    for (let i = 0; i < n; i++) {
      const v = y - (-r / 2 + (i + .5) * d), q = Math.sqrt(x * x + v * v) + 1e-9, k = d / Math.sqrt(q) * (1 + x / q) / 2, p = TAU * q - PI / 4;
      c += k * Math.cos(p); s += k * Math.sin(p);
    }
    return [c, s];
  }
  /* ── 두 별 ── 렌즈 구멍 D(cm), 두 별 사이 gap(각초). 별 하나가 퍼져 보이는 반지름(각초)과 갈라져 보이는지 */
  const blur = D => 1.22 * 550e-9 / (D / 100) * 206265;
  const split = (D, gap) => blur(D) < gap;

  /* ── 비누막 ── */
  const bottom = T => 9000 / (T + 6);                                        // 세워 두고 T 초 뒤 맨 아래(6 cm)의 두께(nm)
  const lag = T => Math.max(0, 1.2 - T / 10);                                // 처음 12초 동안은 맨 위에도 물이 남아 있다(cm 로 셈한 몫)
  const thick = (T, y) => bottom(T) * (y + lag(T)) / TALL;                   // 위에서 y(cm) 내려온 곳
  const path = t => 2 * N * t;                                               // 뒷면에 다녀온 길(공기 속 길이, nm)
  const late = (t, lam) => path(t) / lam + .5;                               // 두 빛이 어긋난 만큼(파장). 반 파장은 앞면에서 뒤집힌 몫
  const film = (t, lam) => Math.sin(PI * path(t) / lam) ** 2;                // 겹친 빛의 밝기 0~1
  /* 파장마다의 밝기를 눈에 보이는 색으로 (CIE 1931 등색 함수의 근사, Wyman·Sloan·Shirley 2013) */
  const gs = (x, mu, p, q) => Math.exp(-.5 * ((x - mu) / (x < mu ? p : q)) ** 2);
  const cmf = l => [1.056 * gs(l, 599.8, 37.9, 31) + .362 * gs(l, 442, 16, 26.7) - .065 * gs(l, 501.1, 20.4, 26.2), .821 * gs(l, 568.8, 46.9, 40.5) + .286 * gs(l, 530.9, 16.3, 31.1), 1.217 * gs(l, 437, 11.8, 36) + .681 * gs(l, 459, 26, 13.8)];
  const lin = ([X, Y, Z]) => [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z];
  const gam = c => (c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055);
  const WL = Array.from({length: 36}, (_, i) => 380 + i * 10), CM = WL.map(cmf), add = f => CM.reduce((s, c, i) => s.map((v, j) => v + c[j] * f(WL[i])), [0, 0, 0]), WHITE = lin(add(() => 1));
  function rgb(f) { const v = lin(add(f)).map((q, i) => Math.max(0, q / WHITE[i])), k = 1 / Math.max(1, ...v); return v.map(q => Math.round(255 * gam(q * k))); }
  const color = t => rgb(l => film(t, l));
  /* 색의 이름 */
  function name(c) {
    const a = Math.max(...c), b = Math.min(...c), d = a - b;
    if (a < 112) return '까만색';
    if (a < 175 && d < 40) return '회색';
    if (d < 20) return '흰색';
    const h = 60 * (a === c[0] ? ((c[1] - c[2]) / d + 6) % 6 : a === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4);
    if (d < 100 && (h < 30 || h > 330)) return d < 62 ? '옅은 분홍색' : '분홍색';
    if (d < 62 && h > 280) return '옅은 분홍색';
    return (d < 62 ? '옅은 ' : '') + ([[14, '빨간색'], [40, '주황색'], [68, '노란색'], [165, '초록색'], [195, '청록색'], [252, '파란색'], [288, '보라색'], [345, '자주색'], [361, '빨간색']].find(k => h < k[0])[1]);
  }
  const api = {L, N, TALL, ratio, angle, width, bright, gather, wavelet, blur, split, bottom, thick, path, late, film, rgb, color, name};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E21_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
