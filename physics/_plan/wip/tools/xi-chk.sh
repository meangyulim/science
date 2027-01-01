#!/bin/bash
# xi-chk.sh <ID> <번호…>: 검사를 하나씩
cd /tmp/claude-0/s/326878375690/scratchpad; id=$1; shift
for n in $*; do case $n in
1) timeout 58 node walk.cjs 1280 800 $id;; 2) timeout 58 node walk.cjs 1180 820 $id;; 3) timeout 58 node walk.cjs 820 1180 $id;; 4) timeout 58 node walk.cjs 390 844 $id;;
5) timeout 40 node over.cjs 1280 800 $id;; 6) timeout 40 node over.cjs 390 844 $id;; 7) timeout 58 node chk.cjs $id;; 8) timeout 58 node still.cjs 1280 800 $id;; 9) timeout 58 node mo1.cjs $id;;
esac; done
