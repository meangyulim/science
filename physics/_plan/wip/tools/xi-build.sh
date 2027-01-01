#!/bin/bash
# xi-build.sh 2|3|4 : 조각을 이어 장면 파일을 만들고 문법과 labs 테스트를 돌린다
S=/tmp/claude-0/s/326878375690/scratchpad; n=$1; id=X33-0$n; out=/home/user/science/physics/X33/0$n/$id-scene.js
python3 - $S/X/xi-${n}a.js $S/X/xi-head.js $S/X/xi-${n}b.js $S/X/xi-${n}c.js $out <<'P'
import sys
a,h,b,c,o=sys.argv[1:]
r=lambda f:open(f,encoding='utf-8').read()
t=r(a).replace('//HEAD\n',r(h))+r(b)+r(c)
open(o,'w',encoding='utf-8').write(t)
P
node --check $out && cd /home/user/science && (ID=$id timeout 58 node --test --test-name-pattern "$id" $S/X/xe-labs.test.cjs 2>&1 | grep -E "not ok|# (pass|fail)|rror|≠|X3" | grep -v duration | head -${2:-14})
