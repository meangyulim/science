/* 모든 실험 페이지를 열어 오류와 가로 넘침을 본다: node sweep.cjs w h */
const {chromium}=require('playwright');const fs=require('fs');const [,,w,h]=process.argv;
const L=JSON.parse(fs.readFileSync('/tmp/claude-0/s/326878375690/scratchpad/wt1/physics/data/labs.json','utf8')).labs.map(x=>x.id.split('-').join('/')+'/').concat(['','formulas/']);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;const q=[...L];
await Promise.all([...Array(6)].map(async()=>{while(q.length){const u=q.shift();const p=await b.newPage({viewport:{width:+w,height:+h},hasTouch:+w<900,isMobile:+w<900});const E=[];
p.on('pageerror',e=>E.push(e.message.slice(0,160)));p.on('console',m=>{if(m.type()=='error')E.push(m.text().slice(0,160))});p.on('response',r=>{if(r.status()>=400&&r.url().includes('localhost'))E.push(r.status()+' '+r.url())});
try{await p.goto('http://localhost:8132/physics/'+u,{waitUntil:'load',timeout:20000});await p.waitForTimeout(700);const o=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,getComputedStyle(document.querySelector('h1')||document.body).fontFamily.slice(0,14)]);if(o[0]>0)E.push('넘침 '+o[0]);}catch(e){E.push('열기 실패 '+e.message.slice(0,100))}
if(E.length){bad++;console.log(u||'첫 화면',E.join(' | '))}await p.close()}}));console.log(w,'쪽',L.length,'문제',bad);await b.close()})()
