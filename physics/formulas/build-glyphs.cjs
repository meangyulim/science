/* 공식 지도: 크기와 자리를 미리 재어 두는 도구(개발용). 공식을 더하거나 고친 뒤 한 번 돌린다:  node physics/formulas/build-glyphs.cjs   (크기만: … sizes, 「전체」 배치만: … whole)
   만드는 것
     physics/formulas/sizes.json                    이름 글자의 폭과 수식의 크기. 노선 배치(nets.js · whole.js)가 쓴다
     physics/formulas/whole.json, whole-exam.json   「전체」 노선도의 배치(고교만, 임용까지)
     physics/data/formulas.glyphs.json, formulas-exam.glyphs.json   「전체」는 캔버스에 그리므로 KaTeX 가 만든 글자 · 선 · 근호의 자리를 재어 둔다
       fonts[글꼴], paths[SVG 길], items{공식 id: {k: tex 지문, t: 글자[글꼴,크기,x,y,글자], r: 선[x,y,w,h], p: 길[번호,자를 칸 x,y,w,h, 배율 x,y, 옮김 x,y]}}. 크기는 모두 수식 왼쪽 위에서 잰 em
       (w, h, n, s, tw, th 가 남아 있는 파일은 예전 카드의 크기까지 적힌 것이다. 이제 쓰지 않는다)
   필요한 것: npm install 한 katex, Playwright(크로미움), 구글 글꼴에 닿는 인터넷 */
'use strict';
const fs = require('fs'), path = require('path');
const FG = require('./formulas-graph.js'), FN = require('./nets.js'), FW = require('./whole.js');
const DATA = path.join(__dirname, '../data');

async function main() {
  if (process.argv.includes('whole')) return whole();
  const KATEX = path.dirname(require.resolve('katex/dist/katex.min.js', {paths: [path.join(__dirname, '../..')]}));
  const {chromium} = require('playwright');
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file://' + path.join(KATEX, 'README.md')).catch(() => {});
  await p.setContent(`<!doctype html><html lang="ko"><head><meta charset="utf-8">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;600;700&display=swap">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@${require(path.join(KATEX, '../package.json')).version}/dist/katex.min.css">
    <style>body{margin:0;font-family:"Noto Sans KR",sans-serif}.k{position:absolute;left:0;top:0;font-size:100px;white-space:nowrap}.k .katex{font-size:1em}.k .katex-display{margin:0}
    .katex .hangul_fallback{font-family:"Noto Sans KR",sans-serif}</style></head><body></body></html>`, {waitUntil: 'networkidle'});
  await p.addScriptTag({path: path.join(KATEX, 'katex.min.js')});
  await sizes(p);
  if (!process.argv.includes('sizes')) for (const f of ['formulas', 'formulas-exam']) {
    const D = JSON.parse(fs.readFileSync(path.join(DATA, f + '.json')));
    const list = D.nodes.map(n => ({id: n.id, name: n.name, tex: n.tex, k: FG.texKey(n)}));
    const out = await p.evaluate(extract, list);
    if (out.fallback.length) throw new Error('글꼴을 불러오지 못했다: ' + out.fallback.join(', '));
    const head = JSON.stringify({about: 'physics/formulas/build-glyphs.cjs 가 만든 파일. 손으로 고치지 않는다', fonts: out.fonts, paths: out.paths});
    fs.writeFileSync(path.join(DATA, f + '.glyphs.json'), head.slice(0, -1) + ',"items":{\n' + Object.entries(out.items).map(([id, v]) => JSON.stringify(id) + ':' + JSON.stringify(v)).join(',\n') + '\n}}\n');
    console.log(f, Object.keys(out.items).length, '개');
  }
  await b.close();
  whole();
}

/* 노선 지도(nets.js)가 쓰는 크기: 이름 글자의 폭과, 수식을 줄로 나누는 방법마다의 크기(모두 1em 기준) → physics/formulas/sizes.json */
async function sizes(p) {
  const nodes = ['formulas', 'formulas-exam'].flatMap(f => JSON.parse(fs.readFileSync(path.join(DATA, f + '.json'))).nodes);
  const chars = [...new Set(nodes.map(n => n.name).join(''))].filter(c => !/[가-힣]/.test(c)).sort().join('') + '가';
  const out = await p.evaluate(measure, {chars, list: nodes.map(n => ({id: n.id, k: FG.texKey(n), o: FN.pieces(n.tex)}))});
  const rows = o => Object.entries(o).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n');
  fs.writeFileSync(path.join(__dirname, 'sizes.json'), `{"about":"physics/formulas/build-glyphs.cjs 가 만든 파일. 손으로 고치지 않는다. adv = 이름 글자의 폭(굵기 600, 400), tex = 공식마다 [지문, [나누는 방법, 폭, 줄마다 높이], …]","adv":${JSON.stringify(out.adv)},"tex":{\n${rows(out.tex)}\n}}\n`);
  console.log('sizes', nodes.length, '개');
}

/* 「전체」 노선도의 배치(whole.js)를 미리 해 둔다 → physics/formulas/whole.json(고교), whole-exam.json(임용까지) */
function whole() {
  const [H, X] = ['formulas', 'formulas-exam'].map(f => JSON.parse(fs.readFileSync(path.join(DATA, f + '.json')))), sizes = JSON.parse(fs.readFileSync(path.join(__dirname, 'sizes.json')));
  for (const [f, x] of [['whole', null], ['whole-exam', X]]) {
    const D = FG.compose(H, x), J = FW.pack(D, FW.layout(D, sizes, FW.COLS)), rows = (o, q) => (Array.isArray(o) ? o.map(v => JSON.stringify(v)) : Object.entries(o).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v))).join(q);
    fs.writeFileSync(path.join(__dirname, f + '.json'), `{"about":"physics/formulas/build-glyphs.cjs 가 만든 파일. 손으로 고치지 않는다. 모양은 whole.js 의 pack()","w":${J.w},"h":${J.h},"bands":${JSON.stringify(J.bands)},"nodes":{\n${rows(J.nodes, ',\n')}\n},"lines":[\n${rows(J.lines, ',\n')}\n]}\n`);
    console.log(f, D.nodes.length, '개', J.w + '×' + J.h);
  }
}

/* 브라우저 안에서 돈다 */
async function measure({chars, list}) {
  await Promise.all(['400', '600'].map(w => document.fonts.load(w + ' 20px "Noto Sans KR"', chars)));
  const cx = document.createElement('canvas').getContext('2d'), adv = {}, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
  for (const c of chars) adv[c] = [600, 400].map(w => { cx.font = w + ' 100px "Noto Sans KR"'; return r3(cx.measureText(c).width / 100); });
  const seen = new Map();
  for (const t of new Set(list.flatMap(x => x.o.flat()))) {
    const d = document.createElement('div');
    d.className = 'k';
    d.innerHTML = katex.renderToString(t, {displayMode: true, output: 'html', strict: 'ignore', throwOnError: true});
    document.body.appendChild(d);
    seen.set(t, d);
  }
  void document.body.offsetWidth;
  await document.fonts.ready;
  for (const [t, d] of seen) { const q = [...d.querySelectorAll('.katex-html > .base')].map(e => e.getBoundingClientRect()); seen.set(t, [(Math.max(...q.map(r => r.right)) - Math.min(...q.map(r => r.left))) / 100, (Math.max(...q.map(r => r.bottom)) - Math.min(...q.map(r => r.top))) / 100]); d.remove(); }
  const tex = {};
  for (const x of list) {
    const O = [];
    x.o.forEach((parts, i) => {
      const m = parts.map(t => seen.get(t)), w = Math.max(...m.map(q => q[0]));
      /* 나누는 보람이 없거나 (폭이 거의 그대로) 「T」 처럼 한 글자만 남는 줄이 생기면 쓰지 않는다 */
      if (O.length && (w > O[O.length - 1][1] * .86 || parts.some((t, j) => j < parts.length - 1 && /^=|^\\/.test(parts[j + 1]) && m[j][0] < 2.4))) return;
      O.push([i, r2(w + .01), m.map(q => r2(q[1] + .005))]);
    });
    tex[x.id] = [x.k, ...O];
  }
  return {adv, tex};
}

async function extract(list) {
  const cx = document.createElement('canvas').getContext('2d');
  await Promise.all(['400', '600', '700'].map(w => document.fonts.load(w + ' 20px "Noto Sans KR"', list.map(x => x.name + x.tex).join(''))));
  const els = list.map(x => { const d = document.createElement('div'); d.className = 'k'; d.innerHTML = katex.renderToString(x.tex, {displayMode: true, output: 'html', strict: 'ignore', throwOnError: true}); document.body.appendChild(d); return d; });
  void document.body.offsetWidth;
  await document.fonts.ready;
  const fonts = [], paths = [], items = {}, asc = {}, fallback = new Set();
  const idx = (a, v) => { let i = a.indexOf(v); if (i < 0) { i = a.length; a.push(v); } return i; };
  const r3 = v => { const q = Math.round(v * 1000) / 1000; return q === 0 ? 0 : q; };
  list.forEach((x, li) => {
    const el = els[li], bases = [...el.querySelectorAll('.katex-html > .base, .katex-html .newline, .katex-html > .tag')].map(e => e.getBoundingClientRect());
    const x0 = Math.min(...bases.map(r => r.left)), y0 = Math.min(...bases.map(r => r.top));
    const X = v => r3((v - x0) / 100), Y = v => r3((v - y0) / 100), S = v => r3(v / 100);
    const t = [], r = [], pt = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (n.nodeType === 3) {
        const s = n.data.replace(/[\u200b\u00a0 ]+$/g, '').replace(/^[\u200b]+/, '');
        if (!s.trim()) continue;
        const cs = getComputedStyle(n.parentElement), size = parseFloat(cs.fontSize);
        const fam = cs.fontFamily.split(',')[0].replace(/"/g, ''), key = `${cs.fontStyle === 'italic' ? 'italic ' : ''}${+cs.fontWeight >= 600 ? 'bold ' : ''}|${fam}`;
        if (!(key in asc)) { cx.font = `${key.split('|')[0]}100px "${fam}"`; asc[key] = cx.measureText('x').fontBoundingBoxAscent / 100; if (!document.fonts.check(cx.font)) fallback.add(fam); }
        const rg = document.createRange(); rg.setStart(n, n.data.indexOf(s)); rg.setEnd(n, n.data.indexOf(s) + s.length);
        const q = rg.getClientRects()[0];
        t.push([idx(fonts, key), S(size), X(q.left), Y(q.top + asc[key] * size), s]);
      } else if (n.tagName === 'svg') {
        const q = n.getBoundingClientRect(), vb = n.viewBox.baseVal, par = (n.getAttribute('preserveAspectRatio') || 'xMidYMid meet').split(' ');
        let c = {left: -1e9, top: -1e9, right: 1e9, bottom: 1e9};
        for (let a = n; a && a !== el; a = a.parentElement) if (a === n || getComputedStyle(a).overflow === 'hidden') { const z = a.getBoundingClientRect(); c = {left: Math.max(c.left, z.left), top: Math.max(c.top, z.top), right: Math.min(c.right, z.right), bottom: Math.min(c.bottom, z.bottom)}; }
        let sx = q.width / vb.width, sy = q.height / vb.height;
        if (par[0] !== 'none') sx = sy = par[1] === 'slice' ? Math.max(sx, sy) : Math.min(sx, sy);
        const fx = /xMid/.test(par[0]) ? .5 : /xMax/.test(par[0]) ? 1 : 0, fy = /YMid/.test(par[0]) ? .5 : /YMax/.test(par[0]) ? 1 : 0;
        const ox = q.left + (q.width - vb.width * sx) * fx - vb.x * sx, oy = q.top + (q.height - vb.height * sy) * fy - vb.y * sy;
        for (const pa of n.querySelectorAll('path')) pt.push([idx(paths, pa.getAttribute('d')), X(c.left), Y(c.top), S(c.right - c.left), S(c.bottom - c.top), +(sx / 100).toFixed(7), +(sy / 100).toFixed(7), X(ox), Y(oy)]);
      } else if (n.namespaceURI !== 'http://www.w3.org/2000/svg') {
        const cs = getComputedStyle(n), bw = parseFloat(cs.borderBottomWidth);
        if (bw && cs.borderBottomStyle !== 'none') { const q = n.getBoundingClientRect(); r.push([X(q.left), Y(q.bottom - bw), S(q.width), S(bw)]); }
      }
    }
    items[x.id] = {k: x.k, t, r, p: pt};
  });
  els.forEach(e => e.remove());
  return {fonts, paths, items, fallback: [...fallback]};
}

main().catch(e => { console.error(e); process.exit(1); });
