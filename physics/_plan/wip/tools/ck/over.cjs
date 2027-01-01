/* 작은 그래프 위로 노선이 지나가는 곳을 센다: node over.cjs <w> <h> [ID…] */
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
const [w, h, ...ids] = process.argv.slice(2);
const root = '/tmp/claude-0/s/326878375690/scratchpad/wt1/physics';
const all = JSON.parse(fs.readFileSync(root + '/data/labs.json', 'utf8'));
const list = (function f(o) { return Array.isArray(o) ? o.flatMap(f) : o && typeof o === 'object' ? (o.id && /-\d\d$/.test(o.id) ? [o.id] : Object.values(o).flatMap(f)) : []; })(all)
  .filter(id => fs.existsSync(`${root}/${id.replace('-', '/')}/${id}-scene.js`) && (!ids.length || ids.includes(id)));
(async () => {
  const b = await chromium.launch(); const q = [...list]; let sum = 0; const out = [];
  await Promise.all([1, 2, 3, 4].map(async () => {
    const p = await b.newPage({viewport: {width: +w, height: +h}});
    while (q.length) {
      const id = q.shift();
      try {
        await p.goto(`http://localhost:8132/physics/${id.replace('-', '/')}/`, {waitUntil: 'load'});
        await p.waitForSelector('.sp button', {timeout: 8000});
        const n = await p.evaluate(() => Math.max(1, document.querySelectorAll('.pt button').length));
        for (let t = 0; t < n; t++) {
          await p.evaluate(t => { document.querySelectorAll('.pt button')[t]?.click(); const s = [...document.querySelectorAll('.sp button')], k = s.find(x => /바꿔 보기/.test(x.textContent)); (k || s[0]).click(); }, t);
          await p.waitForTimeout(450);
          const r = await p.evaluate(() => {
            const o = [];
            for (const c of document.querySelectorAll('canvas.mg')) {
              const a = c.getBoundingClientRect(); if (a.width < 60 || getComputedStyle(c).visibility === 'hidden') continue;
              for (const l of document.querySelectorAll('path.ln')) {
                const L = l.getTotalLength(), s = l.ownerSVGElement.getBoundingClientRect(); let k = 0;
                for (let i = 0; i <= L; i += 3) { const P = l.getPointAtLength(i), x = P.x + s.left, y = P.y + s.top; if (x > a.left + 3 && x < a.right - 5 && y > a.top + 3 && y < a.bottom - 5) k++; }
                if (k > 2) o.push(`${c.parentElement.querySelector('.nm').textContent}:${k * 3}px`);
              }
            }
            return o;
          });
          if (r.length) { sum += r.length; out.push(`${id} ${t + 1}부 ${r.join(', ')}`); }
        }
      } catch (e) { out.push(id + ' 오류 ' + e.message.split('\n')[0]); }
    }
  }));
  await b.close();
  console.log(`${w}: 실험 ${list.length}편, 겹침 ${sum}곳\n` + out.sort().join('\n'));
})();
