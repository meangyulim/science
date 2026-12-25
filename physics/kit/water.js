/* 물결 한 장: 점 두 곳에서 퍼지는 물결을 위에서 본 그림. 그래픽 카드(WebGL2)로 그려서 장면 캔버스에 옮긴다.
   Flow.water(g, w, h, {k, cx, cy, A, B, L, T, F, G})
     k 1 m(또는 1 cm)가 몇 px 인지 · cx, cy 원점의 자리 · A, B 두 점 [x, y] · L 파장 · T 지난 주기 수 · F 두 번째 점이 어긋난 각(라디안) · G 진하기
   WebGL2 를 못 쓰는 기기에서는 작은 그림으로 계산해서 늘려 그린다. */
(() => {
  'use strict';
  const {max, min, round, sin, sqrt, hypot} = Math;
  const RAMP = ['#7fb5da', '#b0d5ec', '#eaf6fc'], rgb = RAMP.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAG = `#version 300 es
precision highp float;out vec4 o;
uniform vec2 R,O,A,B;uniform float Z,L,T,F,G;uniform vec3 c0,c1,c2;
float w(vec2 p,vec2 s,float f){float r=length(p-s);return sin(6.28318*(T-r/L)+f)/sqrt(1.+r/6.);}
float ht(vec2 p){return w(p,A,0.)+w(p,B,F);}
void main(){
  vec2 p=(vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)-O)/Z;
  float k=1.-smoothstep(.16,.5,1./(Z*L)),e=L*.02,h=ht(p),sx=ht(p+vec2(e,0.))-h,sy=ht(p+vec2(0.,e))-h;
  float t=clamp(.5+h*.27*G*k,0.,1.);
  vec3 c=t<.5?mix(c0,c1,t*2.):mix(c1,c2,t*2.-1.);
  float s=.6*(sx-sy)/e*L/6.28318*G*k;
  c+=s*.045+pow(max(s,0.)/1.6,3.)*.1;
  o=vec4(min(c,1.),1.);
}`;
  const cv = document.createElement('canvas');
  let gl = null, loc = {};
  const build = () => {
    gl = cv.getContext('webgl2', {alpha: false, antialias: false});
    if (!gl) return;
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl = null; return; }
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    loc = Object.fromEntries(['R', 'O', 'A', 'B', 'Z', 'L', 'T', 'F', 'G', 'c0', 'c1', 'c2'].map(n => [n, gl.getUniformLocation(p, n)]));
    rgb.forEach((c, i) => gl.uniform3f(loc['c' + i], ...c.map(v => v / 255)));
  };
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; });
  cv.addEventListener('webglcontextrestored', build);
  build();

  /* 그래픽 카드를 못 쓸 때: 8 px 마다 한 점씩 계산한다 */
  let low = null;
  const plain = (g, w, h, o) => {
    const S = 8, W = Math.ceil(w / S), H = Math.ceil(h / S);
    low = low || document.createElement('canvas');
    if (low.width !== W || low.height !== H) { low.width = W; low.height = H; }
    const c = low.getContext('2d'), im = c.createImageData(W, H);
    for (let j = 0, n = 0; j < H; j++) for (let i = 0; i < W; i++, n += 4) {
      const x = (i * S - o.cx) / o.k, y = (j * S - o.cy) / o.k, f = ([a, b], q) => { const r = hypot(x - a, y - b); return sin(6.28318 * (o.T - r / o.L) + q) / sqrt(1 + r / 6); };
      const t = min(1, max(0, .5 + (f(o.A, 0) + f(o.B, o.F || 0)) * .27)) * 2, a = t < 1 ? 0 : 1;
      for (let q = 0; q < 3; q++) im.data[n + q] = rgb[a][q] + (rgb[a + 1][q] - rgb[a][q]) * (t - a);
      im.data[n + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    g.drawImage(low, 0, 0, W * S, H * S);
  };

  Flow.water = (g, w, h, o) => {
    if (!gl) return plain(g, w, h, o);
    const q = .7, pw = max(1, round(w * q)), ph = max(1, round(h * q));
    if (cv.width < pw || cv.height < ph) { cv.width = max(cv.width, pw); cv.height = max(cv.height, ph); }
    gl.viewport(0, 0, pw, ph);
    gl.uniform2f(loc.R, pw, ph);
    gl.uniform2f(loc.O, o.cx * q, o.cy * q);
    gl.uniform2f(loc.A, ...o.A);
    gl.uniform2f(loc.B, ...o.B);
    gl.uniform1f(loc.Z, o.k * q);
    gl.uniform1f(loc.L, o.L);
    gl.uniform1f(loc.T, o.T);
    gl.uniform1f(loc.F, o.F || 0);
    gl.uniform1f(loc.G, o.G ?? 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    g.drawImage(cv, 0, cv.height - ph, pw, ph, 0, 0, w, h);
  };
})();
