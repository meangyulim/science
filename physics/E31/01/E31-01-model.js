/* E31-01 확률 파동: 두 틈에 하나씩 보낸 전자의 계산 모형. 브라우저(window.E31_01)와 Node 테스트(tests/E31-01-model.test.cjs)에서 같이 쓴다.
   스크린의 자리 x 는 mm(크게 확대한 화면). 밝은 줄 사이 10 mm, 스크린은 −40 ~ 40 mm.
   틈 하나를 지난 확률 파동의 진폭은 sin(x)/x 꼴이고 열린 틈 쪽으로 4 mm 치우친다.
   확률은 스크린에 닿은 전자만 세어 정한다(판에 막힌 전자는 세지 않는다) */
(function (root) {
  'use strict';
  const GAP = 10, HALF = 40, BIN = 4, {sin, cos, PI, abs, sqrt, floor, max, min} = Math;
  const sinc = v => (abs(v) < 1e-9 ? 1 : sin(PI * v) / (PI * v));
  const left = x => sinc((x + 4) / 40), right = x => sinc((x - 4) / 40);              // 왼쪽 · 오른쪽 틈에서 온 진폭
  /* 열린 틈. 0 둘 다, 1 왼쪽만, 2 둘 다 열렸지만 어느 틈인지 알 때(진폭이 아니라 확률끼리 더한다) */
  const raw = [
    x => left(x) ** 2 + right(x) ** 2 + 2 * left(x) * right(x) * cos(2 * PI * x / GAP),
    x => left(x) ** 2,
    x => left(x) ** 2 + right(x) ** 2,
    x => right(x) ** 2,
  ];
  const area = (f, a, b, n = 400) => { let s = 0; const d = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + d * (i + .5)); return s * d; };
  const all = raw.map(f => area(f, -HALF, HALF, 1600));
  const dens = (x, w = 0) => raw[w](x) / all[w];                                        // 1 mm 에 찍힐 확률
  const PEAK = dens(0, 0);
  const power = (x, w = 0) => dens(x, w) / PEAK * 100;                                  // 두 틈일 때 한가운데를 100 으로
  const prob = (x, w = 0, bin = BIN) => area(q => dens(q, w), max(-HALF, x - bin / 2), min(HALF, x + bin / 2), 80);
  /* 누적 확률표를 거꾸로 읽어 0~1 의 수를 자리로 바꾼다 */
  const cdf = raw.map((_, w) => { const c = [0], n = 1600; for (let i = 0; i < n; i++) c.push(c[i] + dens(-HALF + 80 * (i + .5) / n, w) * 80 / n); return c; });
  const place = (r, w = 0) => {
    const c = cdf[w], t = r * c[c.length - 1];
    let a = 0, b = c.length - 1;
    while (b - a > 1) { const k = (a + b) >> 1; if (c[k] <= t) a = k; else b = k; }
    return -HALF + 80 * (a + (t - c[a]) / (c[b] - c[a] || 1)) / (c.length - 1);
  };
  /* 늘 같은 차례로 나오는 난수 */
  const dice = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const count = q => [1, 2, 5][((q % 3) + 3) % 3] * 10 ** floor(q / 3);                 // 막대의 눈금 → 1, 2, 5, 10 … 10000
  /* 지켜보기: 등을 한 단계 밝힐 때마다 놓치는 전자가 0.7배 */
  const missed = x => .7 ** x, seen = x => 1 - missed(x);
  const watched = (x, b) => seen(b) * dens(x, 2) + missed(b) * dens(x, 0);
  const dark = b => 100 * (1 - missed(b)) / (1 + missed(b));                            // 밝은 줄에 100개일 때 어두운 줄에
  const api = {GAP, HALF, BIN, left, right, dens, power, prob, place, dice, count, missed, seen, watched, dark};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E31_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
