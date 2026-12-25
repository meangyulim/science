/* 빛의 색과 광자 그림. 현대 물리 실험들이 같이 쓴다. 에너지는 eV
   Flow.light.rgb(E) 색 [r,g,b] · css(rgb, 투명도) · dark(E) 흰 바탕에서 읽히는 글자색 · name(E) 빛의 이름
   Flow.light.packet(g, x, y, 방향, E, t, small) 물결 묶음으로 그린 광자 하나 */
(() => {
  'use strict';
  const {round, sin, cos, exp, PI} = Math, {pen, clamp, mix} = Flow;
  const RAMP = [[1.6, 170, 24, 30], [1.9, 222, 44, 38], [2.06, 238, 122, 30], [2.16, 236, 180, 30], [2.32, 92, 172, 58], [2.5, 28, 150, 160], [2.7, 38, 112, 220], [2.95, 88, 72, 212], [3.12, 118, 66, 200], [4.6, 150, 128, 196]];
  const NAMES = [[1.97, '빨간빛'], [2.1, '주황빛'], [2.19, '노란빛'], [2.45, '초록빛'], [2.55, '청록빛'], [2.9, '파란빛'], [3.1, '보랏빛']];
  const rgb = E => {
    let i = 0;
    while (i < RAMP.length - 2 && E > RAMP[i + 1][0]) i++;
    const a = RAMP[i], b = RAMP[i + 1], k = clamp((E - a[0]) / (b[0] - a[0]), 0, 1);
    return [1, 2, 3].map(j => round(mix(a[j], b[j], k)));
  };
  const css = (c, a = 1) => `rgba(${c.join()},${a})`;
  const lum = c => { const f = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const dark = E => {
    let c = rgb(E), n = 0;
    while (1.05 / (lum(c) + .05) < 4.8 && n++ < 30) c = c.map(v => round(v * .93));
    return `rgb(${c.join()})`;
  };
  const name = E => (NAMES.find(k => E < k[0]) || [0, E < 3.1 ? '보랏빛' : '자외선'])[1];
  const packet = (g, x, y, a, E, t, small) => {
    const L = small ? 30 : 50, wl = (small ? 7 : 11.5) * 2.8 / E, p = [];
    for (let i = 0; i <= 44; i++) {
      const u = (i / 44 - .5) * L, d = sin(u / wl * 2 * PI - t * 14) * (small ? 4 : 7) * exp(-((u / L * 3.1) ** 2));
      p.push([x + cos(a) * u - sin(a) * d, y + sin(a) * u + cos(a) * d]);
    }
    pen.line(g, p, 'rgba(255,255,255,.75)', small ? 4.5 : 6.5);
    pen.line(g, p, css(rgb(E).map(v => round(v * .86))), small ? 2.2 : 3.2);
  };
  /* 등: (x, y) 는 빛이 나오는 쪽 가운데, a 는 비추는 방향 */
  const lamp = (g, x, y, a, c, z = 1) => {
    g.save();
    g.translate(x, y);
    g.rotate(a - PI / 2);
    g.scale(z, z);
    pen.box(g, -27, -39, 60, 34, 8, 'rgba(60,60,60,.16)');
    pen.box(g, -30, -43, 60, 34, 8, '#4a5763');
    pen.box(g, -18, -13, 36, 11, 3, '#37434e');
    pen.box(g, -14, -5, 28, 5, 2, c);
    g.restore();
  };
  Flow.light = {rgb, css, dark, name, packet, lamp};
})();
