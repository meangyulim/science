/* 차례로 눌러 갈 때 단계마다 들어간 직후의 값이 두 서버에서 같은지: node same.cjs */
const {chromium}=require('playwright'),fs=require('fs');const ids=JSON.parse(fs.readFileSync(__dirname+'/../wt1/physics/data/built.json')).built;
(async()=>{const b=await chromium.launch();const Q=[...ids];let d=0,n=0,won=0;
await Promise.all([0,1,2].map(async()=>{const p=await b.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
while(Q.length){const id=Q.shift();const R=[];for(const port of [8132,8131]){await p.goto(`http://127.0.0.1:${port}/physics/${id.replace('-','/')}/`);await p.waitForFunction(()=>window.Flow&&Flow.now,null,{timeout:9000});
R.push(await p.evaluate(async id=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),out=[],F=Flow.now;const ps=Flow.lab[id].parts;for(let k=0;k<ps.length;k++){F.open(k);await w(15);const S=ps[k].steps;
for(let i=0;i<S.length;i++){const T=S[i].tasks||[S[i]];for(let j=0;j<T.length;j++){const t=T[j];F.go(i,j);await w(4);let pre=0;if(t.btn&&!t.throw)try{pre=!!t.ok(F.m)}catch(e){}out.push([`${k+1}-${i+1}.${j+1} ${S[i].k}`,JSON.stringify(Object.fromEntries(Object.entries(F.m.s).filter(([,v])=>typeof v!=='object'))),pre]);if(t.ask){const bt=[...document.querySelectorAll('#op button')];(bt[t.ok]||bt[0])?.click();await w(4)}}}}return out},id))}
n+=R[0].length;R[0].forEach((x,i)=>{if(x[1]!==R[1][i][1]){d++;console.log(id,x[0],'\n  전',x[1].slice(0,200),'\n  후',R[1][i][1].slice(0,200))}if(R[1][i][2]&&!x[2]){won++;console.log('시작부터 맞은 문제',id,x[0])}})}}));
console.log('단계',n,'다른 곳',d,'시작부터 맞은 문제',won);await b.close()})()
