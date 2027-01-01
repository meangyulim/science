/* 막대를 끝으로 옮긴 뒤 단계로 바로 갔을 때, 처음부터 차례로 왔을 때와 값이 다른 단계를 찾는다: node keep.cjs <포트> [ID…] */
const {chromium}=require('playwright'),fs=require('fs');const port=process.argv[2];let ids=process.argv.slice(3);
const root=port==='8132'?__dirname+'/../wt1/physics':'/home/user/science/physics';
if(!ids.length)ids=JSON.parse(fs.readFileSync(root+'/data/built.json')).built;
(async()=>{const b=await chromium.launch(),out={};const Q=[...ids];let n=0;
await Promise.all([0,1,2].map(async()=>{const p=await b.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
while(Q.length){const id=Q.shift();try{await p.goto(`http://127.0.0.1:${port}/physics/${id.replace('-','/')}/`);await p.waitForFunction(()=>window.Flow&&Flow.now,null,{timeout:8000});
const r=await p.evaluate(async id=>{const out=[],w=ms=>new Promise(r=>setTimeout(r,ms)),P=Flow.lab[id].parts,F=Flow.now;
const snap=()=>{const s={};for(const k in P[F.part].n)if(P[F.part].n[k].i)s[k]=F.m.s[k];return s};
for(let k=0;k<P.length;k++){F.open(k);await w(20);const N=P[k].n,inp=Object.keys(N).filter(q=>N[q].i),base={};
const L=[];P[k].steps.forEach((s,i)=>(s.tasks||[s]).forEach((t,j)=>L.push([i,j,s,t])));
for(const [i,j] of L){F.go(i,j);await w(4);base[i+'.'+j]=snap()}
for(const [i,j,s,t] of L){const diff=new Set;for(const e of ['max','min']){F.go(P[k].steps.length-1,0);F.m.fix=0;const v={};for(const q of inp){const x=N[q];if(x.opts||x.vals)v[q]=e==='max'?(x.opts||x.vals).length-1:0;else v[q]=x[e]}F.m.set(v);await w(4);F.go(i,j);await w(4);const z=snap();for(const q of inp)if(Math.abs(z[q]-base[i+'.'+j][q])>1e-9)diff.add(q)}
if(diff.size)out.push({at:`${k+1}-${i+1}${s.tasks?'.'+(j+1):''}`,k:s.k,free:!!s.free,task:!!s.tasks,ask:!!t.ask,show:F.m.show,q:[...diff].join(','),fn:typeof t.h==='function',h:String(t.h).replace(/<br>/g,' ').slice(0,60),p:String(t.p).replace(/<[^>]+>/g,'').slice(0,160)})}}
return out},id);out[id]=r;n++}catch(e){out[id]=[{at:'오류',h:e.message.slice(0,80)}]}}}));
fs.writeFileSync(__dirname+'/keep.json',JSON.stringify(out,null,1));const A=Object.entries(out);console.log(n,'편',A.filter(([,r])=>r.length).length,'편에',A.reduce((s,[,r])=>s+r.length,0),'곳, 자유 단계 빼고',A.reduce((s,[,r])=>s+r.filter(x=>!x.free).length,0));await b.close()})()
