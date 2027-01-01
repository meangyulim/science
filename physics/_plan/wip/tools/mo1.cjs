/* node mo1.cjs <ID…>: 고친 실험만 움직임을 다시 잰다. motion2 와 같은 방법, 단계마다 멈춤이면 ● */
const {execFileSync}=require('child_process');const fs=require('fs');
let s=fs.readFileSync(__dirname+'/motion2.cjs','utf8').replace("now/mo/'","now/mo1/'").replace(/\.filter\(\(_,i\)=>i%\+of===\+part\)\.filter\(id=>!fs\.existsSync\(D\+id\+'\.json'\)\)/,".filter(id=>process.env.IDS.split(' ').includes(id))");
fs.writeFileSync(__dirname+'/_mo1-'+process.pid+'.cjs',s);process.env.IDS=process.argv.slice(2).join(' ');execFileSync('node',[__dirname+'/_mo1-'+process.pid+'.cjs','0','1','55'],{stdio:'inherit',env:process.env});fs.unlinkSync(__dirname+'/_mo1-'+process.pid+'.cjs');
for(const id of process.argv.slice(2)){const r=JSON.parse(fs.readFileSync(__dirname+'/now/mo1/'+id+'.json'));console.log(id,'멈춤',r.filter(x=>x[4]<1).length+'/'+r.length,r.map(x=>x[0]+'-'+x[1]+x[2]+(x[3]?'?':'')+(x[4]<1?'●':':'+x[4])).join(' '))}
