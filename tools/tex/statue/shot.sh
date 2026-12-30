# 완성 모형 미리보기 한 장: bash shot.sh <이름> "<보기,…>" [day|night] [결과] [노드 끝] [표본]
n=$1; U=$(echo $n | tr a-z A-Z); O=${4:-$n}
bash go.sh "$n 미리보기" "rm -f \$W/gg_*.png; timeout 115 \"\$BL\" -b --factory-startup -P glbshot.py -- \$K/outdoor_src/out/SM_OUT_$U.glb SM_OUT_$U$5 \$W/gg \"$2\" $3 ${6:-16} 2>&1 | grep -i 'error\|line'; \$P sheetcat.py \$W/gg_$O.jpg \$W/gg_[0-9].png"
