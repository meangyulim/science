/* X42-01 여러 겹의 막: 얇은 막을 겹겹이 쌓았을 때의 반사율. 브라우저(window.X42_01)와 Node 테스트(tests/X42-01-model.test.cjs)에서 같이 쓴다.
   전달 행렬로 셈한다. 막 속을 여러 번 오간 빛이 모두 들어 있다. 빛을 흡수하지 않고, 굴절률은 색에 따라 달라지지 않는다고 본다. 길이는 nm */
(function (root) {
  'use strict';
  const {PI, sin, cos, sqrt, exp, log, ceil, max, pow} = Math;
  const NS = 1.5, NL = 1.45, LAM = 550;                           // 유리, 낮은 쪽 막(실리카), 기준이 되는 초록빛
  const r = (a, b) => (a - b) / (a + b);                          // 경계 한 곳에서 되돌아온 진폭 (−면 뒤집혔다)
  /* L = [[굴절률, 두께], …] 바깥부터. a 바깥 물질, b 바닥 물질, sn = a × sin(들어온 각), p = 1 이면 p 편광.
     되돌아온 진폭 [실수, 허수] 와 R, T */
  function stack(L, a, b, lam, sn = 0, p = 0) {
    const cs = n => sqrt(1 - (sn / n) ** 2), eta = n => (p ? n / cs(n) : n * cs(n));
    /* 바닥에서 E = 1, H = η_b 로 두고 위로 올라온다 */
    let Er = 1, Ei = 0, Hr = eta(b), Hi = 0;
    for (let k = L.length - 1; k >= 0; k--) {
      const [n, d] = L[k], f = 2 * PI * n * cs(n) * d / lam, c = cos(f), s = sin(f), e = eta(n);
      const er = c * Er - s * Hi / e, ei = c * Ei + s * Hr / e, hr = c * Hr - s * e * Ei, hi = c * Hi + s * e * Er;
      Er = er; Ei = ei; Hr = hr; Hi = hi;
    }
    const e0 = eta(a), ur = e0 * Er - Hr, ui = e0 * Ei - Hi, vr = e0 * Er + Hr, vi = e0 * Ei + Hi, D = vr * vr + vi * vi;
    return {r: [(ur * vr + ui * vi) / D, (ui * vr - ur * vi) / D], R: (ur * ur + ui * ui) / D, T: 4 * e0 * eta(b) / D, t: [2 * e0 * vr / D, -2 * e0 * vi / D]};
  }
  /* ── 한 겹 ── */
  const filmR = (n, d, lam, b = NS) => stack([[n, d]], 1, b, lam).R;
  const turn = (n, d, lam) => 720 * n * d / lam;                  // 아랫면 화살표가 더 돈 각(도): 360° × 2nd/λ
  const quarter = (n, lam) => lam / 4 / n;
  /* 화살표 둘: 윗면 [x, y], 아랫면 [x, y]. 아랫면의 것은 윗면을 두 번 지나며 줄어든다 */
  const two = (n, d, lam, b = NS) => { const p = r(1, n), q = (1 - p * p) * r(n, b), w = turn(n, d, lam) * PI / 180; return [[p, 0], [q * cos(w), -q * sin(w)]]; };
  /* ── 여러 겹: 바깥 | (높은 것, 낮은 것) × N | 유리. 모두 λ/4 ── */
  const pairs = (N, nh, lam = LAM, nl = NL) => Array.from({length: 2 * N}, (_, i) => { const n = i % 2 ? nl : nh; return [n, lam / 4 / n]; });
  const mirR = (N, nh, lam = LAM) => stack(pairs(N, nh), 1, NS, lam).R;
  const mirT = (N, nh, lam = LAM) => stack(pairs(N, nh), 1, NS, lam).T;
  /* 기준 색에서의 닫힌 식: Y = n_s (n_H/n_L)^2N, R = ((1 − Y)/(1 + Y))² */
  const load = (N, nh, nl = NL, b = NS) => b * pow(nh / nl, 2 * N);
  const closed = (N, nh, nl = NL, b = NS) => ((1 - load(N, nh, nl, b)) / (1 + load(N, nh, nl, b))) ** 2;
  const need = (q, nh) => { let N = 0; while (closed(N, nh) < q && N < 999) N++; return N; };
  /* 경계마다 되돌아온 화살표(한 번 되돌아온 것만). 지나오며 줄어든 몫을 곱한다 */
  function chain(N, nh, lam = LAM) {
    const L = pairs(N, nh), n = [1, ...L.map(q => q[0]), NS], A = []; let f = 0, k = 1;
    for (let i = 0; i < n.length - 1; i++) { const a = r(n[i], n[i + 1]); A.push([k * a * cos(f), -k * a * sin(f)]); k *= 1 - a * a; if (i < L.length) f += 4 * PI * L[i][0] * L[i][1] / lam; }
    return A;
  }
  /* 막 더미 속의 전기장. z 는 맨 윗면에서 잰 깊이(nm). 복소 진폭 [실수, 허수]. 들어온 빛의 진폭은 1 */
  function field(L, a, b, lam, z) {
    const o = stack(L, a, b, lam), k = 2 * PI / lam;
    if (z <= 0) { const c = cos(k * a * z), s = sin(k * a * z); return [c + o.r[0] * c - o.r[1] * s, -s + o.r[0] * s + o.r[1] * c]; }
    let Z = 0; for (const q of L) Z += q[1];
    if (z >= Z) { const c = cos(k * b * (z - Z)), s = sin(k * b * (z - Z)); return [o.t[0] * c + o.t[1] * s, o.t[1] * c - o.t[0] * s]; }
    let E = o.t.slice(), H = [b * o.t[0], b * o.t[1]];
    for (let i = L.length - 1; i >= 0; i--) {
      const [n, d] = L[i], top = Z - d, x = z > top ? Z - z : d, f = k * n * x, c = cos(f), s = sin(f), e = [c * E[0] - s * H[1] / n, c * E[1] + s * H[0] / n];
      if (z > top) return e;
      H = [c * H[0] - s * n * E[1], c * H[1] + s * n * E[0]]; E = e; Z = top;
    }
    return E;
  }
  /* ── 색: 눈의 세 감도(가우스 맞춤, Wyman 등 2013)로 센 sRGB ── */
  const lobe = (x, m, a, b) => exp(-.5 * ((x - m) * (x < m ? a : b)) ** 2);
  const eye = l => [1.056 * lobe(l, 599.8, .0264, .0323) + .362 * lobe(l, 442, .0624, .0374) - .065 * lobe(l, 501.1, .049, .0382), .821 * lobe(l, 568.8, .0213, .0247) + .286 * lobe(l, 530.9, .0613, .0322), 1.217 * lobe(l, 437, .0845, .0278) + .681 * lobe(l, 459, .0385, .0725)];
  const lin = ([X, Y, Z]) => [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z];
  const WL = Array.from({length: 65}, (_, i) => 390 + 5 * i), EYE = WL.map(eye), SUM = EYE.reduce((a, q) => a.map((v, i) => v + q[i]), [0, 0, 0]), WP = [.9505, 1, 1.089];
  /* f(λ) 만큼 되돌리는(지나가게 하는) 물체를 흰빛으로 본 색. top 을 주면 가장 밝은 칸이 그만큼 되게 키운다 */
  function tone(f, top) {
    const S = [0, 0, 0]; WL.forEach((l, i) => { const v = f(l); for (let j = 0; j < 3; j++) S[j] += v * EYE[i][j]; });
    const c = lin(S.map((v, j) => v / SUM[j] * WP[j])).map(v => max(0, v)), k = top ? top / max(1e-9, ...c) : 1;
    return c.map(v => { v = Math.min(1, v * k); return Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)); });
  }
  /* 한 파장의 빛을 화면에 나타내는 색 */
  const hue = l => { const c = lin(eye(l)), lo = Math.min(...c), k = c.map(v => v - Math.min(0, lo)), M = max(...k); return k.map(v => Math.round(255 * (v / M * .92) ** (1 / 2.2))); };
  /* ── 딱정벌레의 겉날개: 굴절률 두 가지의 얇은 층. 각도에 따라 색이 달라진다 ── */
  const BUG = {nh: 1.68, nl: 1.55, N: 8, lam: 560};
  const bugR = (lam, deg) => { const L = Array.from({length: 2 * BUG.N}, (_, i) => { const n = i % 2 ? BUG.nl : BUG.nh; return [n, BUG.lam / 4 / n]; }), s = sin(deg * PI / 180); return (stack(L, 1, BUG.nl, lam, s, 0).R + stack(L, 1, BUG.nl, lam, s, 1).R) / 2; };
  const api = {NS, NL, LAM, BUG, r, stack, filmR, turn, quarter, two, pairs, mirR, mirT, load, closed, need, chain, field, eye, tone, hue, bugR};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X42_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
