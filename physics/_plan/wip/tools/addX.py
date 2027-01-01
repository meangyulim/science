# 임용 물리 한 영역의 plan 을 labs 로 옮긴다: python3 addX.py X1 [단원…]
import json,re,sys
R='/home/user/science/physics/data/'; area=sys.argv[1]; only=set(sys.argv[2:])
p=R+'concepts_exam.json'; s=open(p,encoding='utf-8').read(); E=json.loads(s); rows=[]
def dump(o): return json.dumps(o,ensure_ascii=False)
for a in E['subject']['areas']:
    for u in a['units']:
        if a['id']==area and (not only or u['code'] in only):
            rows+=u['plan']; u['labs']+=[x['id'] for x in u['plan']]; u['plan']=[]
S=E['subject']; A=[]
for a in S['areas']:
    U=['   {"code": %s, "name": %s, "labs": %s, "also": %s, "plan": [%s]}'%(dump(u['code']),dump(u['name']),dump(u['labs']),dump(u['also']),''.join('\n      '+dump(x)+',' for x in u['plan'])[:-1]) for u in a['units']]
    A.append('  {"id": %s, "name": %s, "units": [\n%s]}'%(dump(a['id']),dump(a['name']),',\n'.join(U)))
s='{\n "meta": %s,\n "subject": {"id": "X", "name": %s, "kind": %s, "color": %d, "areas": [\n%s\n ]}\n}\n'%(dump(E['meta']),dump(S['name']),dump(S['kind']),S['color'],',\n'.join(A))
assert json.loads(s)==E; open(p,'w',encoding='utf-8').write(s)
p=R+'labs.json'; t=open(p,encoding='utf-8').read(); L=t.split('\n')
for f in dict.fromkeys(x['f'] for x in rows):
    k=max(i for i,l in enumerate(L) if l.startswith('  {"id": "') and '"f": "%s"'%f in l)
    # 여러 줄에 걸친 항목은 없다고 본다
    xs=['  '+dump({k2:x[k2] for k2 in ['id','f','name','from','to','ask','use','formulas'] if k2 in x}) for x in rows if x['f']==f]
    tail=',' if L[k].rstrip().endswith(',') else ''
    L[k]=L[k].rstrip().rstrip(',')+','; L[k+1:k+1]=[x+',' for x in xs[:-1]]+[xs[-1]+tail]
t='\n'.join(L); d=json.loads(t); open(p,'w',encoding='utf-8').write(t); print(len(rows),'개 더함',len(d['labs']))
