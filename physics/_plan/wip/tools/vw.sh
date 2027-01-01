#!/bin/bash
# vw.sh <ID> <부분0> <w> <h> <칸너비> <시각들> <조각 수> [볼 단계들]: 찍어서 세로로 나눈다
cd /tmp/claude-0/s/326878375690/scratchpad
timeout 110 node film.cjs $1 $2 $3 $4 $5 $6 8131 ${8:+"$8"}
python3 - "$1-$2-$3" $7 <<'P'
import sys
from PIL import Image
n,k=sys.argv[1],int(sys.argv[2]); i=Image.open(f'now/film/{n}.png'); h=i.height
for a in range(k): i.crop((0,h*a//k,i.width,h*(a+1)//k)).save(f'now/film/{n}.{a}.png')
print(i.size)
P
