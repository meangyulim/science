#!/bin/bash
# vp.sh <ID> <부분0> [시각들] [칸너비]: 폰 그림을 찍어 옆으로 세 토막 이어 붙인다 → now/film/<ID>-<부분>-ph.png
cd /tmp/claude-0/s/326878375690/scratchpad
timeout 110 node film.cjs $1 $2 390 844 ${4:-300} ${3:-1.6,5.5} 8131
python3 - "$1-$2" <<'P'
import sys
from PIL import Image
n=sys.argv[1]; i=Image.open(f'now/film/{n}-390.png'); k=3; h=-(-i.height//k)
S=Image.new('RGB',(i.width*k+20,h),(255,0,255))
for a in range(k): S.paste(i.crop((0,h*a,i.width,min(i.height,h*(a+1)))),(a*(i.width+10),0))
S.save(f'now/film/{n}-ph.png'); print(S.size)
P
