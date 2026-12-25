/* 공식 지도 — 카드 그림 미리 계산(개발용). 공식을 더하거나 고친 뒤 한 번 돌린다:  node physics/formulas/build-glyphs.cjs
   지도는 캔버스에 그리므로 KaTeX 가 만든 글자·선·근호의 자리를 여기서 재어 둔다(화면에서는 KaTeX 를 돌리지 않아 빠르다).
   data/formulas.json → data/formulas.glyphs.json,  data/formulas-exam.json → data/formulas-exam.glyphs.json
   나오는 것: fonts[글꼴], paths[SVG 길], items{공식 id: {k: tex 지문, w,h: 카드 크기, n: 이름 줄, s: 수식 1em 의 px, tw,th: 수식 크기(em), t: 글자[글꼴,크기,x,y,글자], r: 선[x,y,w,h], p: 길[번호,자를 칸 x,y,w,h, 배율 x,y, 옮김 x,y]}}
   크기는 모두 수식 왼쪽 위에서 잰 em. 필요한 것: npm install 한 katex, Playwright(크로미움), 구글 글꼴에 닿는 인터넷 */
'use strict';
const fs = require('fs'), path = require('path');
const FG = require('./formulas-graph.js');
const DATA = path.join(__dirname, '../data');
const KATEX = path.dirname(require.resolve('katex/dist/katex.min.js', {paths: [path.join(__dirname, '../..')]}));

async function main() {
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
  for (const f of ['formulas', 'formulas-exam']) {
    const D = JSON.parse(fs.readFileSync(path.join(DATA, f + '.json')));
    const list = D.nodes.map(n => ({id: n.id, name: n.name, tex: n.tex, k: FG.texKey(n)}));
    const out = await p.evaluate(extract, list);
    if (out.fallback.length) throw new Error('글꼴을 불러오지 못했다: ' + out.fallback.join(', '));
    const head = JSON.stringify({about: 'physics/formulas/build-glyphs.cjs 가 만든 파일. 손으로 고치지 않는다', fonts: out.fonts, paths: out.paths});
    fs.writeFileSync(path.join(DATA, f + '.glyphs.json'), head.slice(0, -1) + ',"items":{\n' + Object.entries(out.items).map(([id, v]) => JSON.stringify(id) + ':' + JSON.stringify(v)).join(',\n') + '\n}}\n');
    console.log(f, Object.keys(out.items).length, '개');
  }
  await b.close();
}

/* 브라우저 안에서 돈다 */
async function extract(list) {
  const NAME = '600 14.5px "Noto Sans KR"', EM = 17.3;           // 카드 이름 글꼴, 수식 1em(px)
  const PAD = 15, W_MIN = 190, W_MAX = 400, NAME_MAX = 250, H_MAX = 130;
  const cx = document.createElement('canvas').getContext('2d');
  await Promise.all(['400', '600', '700'].map(w => document.fonts.load(w + ' 20px "Noto Sans KR"', list.map(x => x.name + x.tex).join(''))));
  const els = list.map(x => { const d = document.createElement('div'); d.className = 'k'; d.innerHTML = katex.renderToString(x.tex, {displayMode: true, output: 'html', strict: 'ignore', throwOnError: true}); document.body.appendChild(d); return d; });
  void document.body.offsetWidth;
  await document.fonts.ready;
  const fonts = [], paths = [], items = {}, asc = {}, fallback = new Set();
  const idx = (a, v) => { let i = a.indexOf(v); if (i < 0) { i = a.length; a.push(v); } return i; };
  const r3 = v => { const q = Math.round(v * 1000) / 1000; return q === 0 ? 0 : q; };
  const nameLines = (name, w) => {          // 낱말 단위로, 안 되면 글자 단위로 줄을 바꾼다
    cx.font = NAME;
    const out = []; let cur = '';
    for (const word of name.split(' ')) {
      const t = cur ? cur + ' ' + word : word;
      if (cx.measureText(t).width <= w || !cur) cur = t; else { out.push(cur); cur = word; }
    }
    out.push(cur);
    return out;
  };
  list.forEach((x, li) => {
    const el = els[li], bases = [...el.querySelectorAll('.katex-html > .base, .katex-html .newline, .katex-html > .tag')].map(e => e.getBoundingClientRect());
    const x0 = Math.min(...bases.map(r => r.left)), y0 = Math.min(...bases.map(r => r.top)), x1 = Math.max(...bases.map(r => r.right)), y1 = Math.max(...bases.map(r => r.bottom));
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
    // 카드 크기: 수식·이름 폭에 맞추고(190~400), 넘치면 수식을 줄인다
    const tw = (x1 - x0) / 100, th = (y1 - y0) / 100;
    cx.font = NAME;
    const w = Math.round(Math.max(W_MIN, Math.min(W_MAX, Math.max(tw * EM, Math.min(cx.measureText(x.name).width + 1, NAME_MAX)) + 2 * PAD)));
    const n = nameLines(x.name, w - 2 * PAD);
    const top = 10 + 16 + 5 + n.length * 19.5 + 6, room = H_MAX - top - 11;
    const s = Math.min(EM, (w - 2 * PAD) / tw, room / th);
    items[x.id] = {k: x.k, w, h: Math.round(top + th * s + 11), n, s: +s.toFixed(2), tw: r3(tw), th: r3(th), t, r, p: pt};
  });
  els.forEach(e => e.remove());
  return {fonts, paths, items, fallback: [...fallback]};
}

main().catch(e => { console.error(e); process.exit(1); });
