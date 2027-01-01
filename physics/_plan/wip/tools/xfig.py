import sys,glob,re,os
S='/tmp/claude-0/s/326878375690/scratchpad'
p='/home/user/science/physics/kit/fig.js'
s=open(p).read()
for i in sys.argv[1:]:
    if f"'{i}'(p" in s: print('이미 있음',i); continue
    b=open(f'{S}/figs/{i}.js').read().rstrip()
    if not b.endswith(','): b+=','
    assert b.lstrip().startswith(f"'{i}'"),i
    k=s.index('\n  };\n', s.index("'G4-15'"))
    s=s[:k]+'\n'+b+s[k:]
    print('넣음',i)
open(p,'w').write(s)
