# 한 동상을 줄이기 → 굽기 → 모으기: bash all.sh <이름> "<보기>" [day|night]
n=$1; U=$(echo $n | tr a-z A-Z)
bash go.sh "$n 줄이기" "timeout 110 \"\$BL\" -b --factory-startup -P bake.py -- \$W $n low 2>&1 | grep -i '→\|삼각\|error\|line'" || exit 9
bash go.sh "$n 굽기" "timeout 115 \"\$BL\" -b --factory-startup -P bake.py -- \$W $n bake 2>&1 | grep -i 'error\|line\|POS'; \$P tex.py \$W $n; timeout 100 \"\$BL\" -b --factory-startup -P asm.py -- \$W $n \$K/outdoor_src/out \$K/outdoor_src/tex 2>&1 | grep -i 'error\|line\|저장'; cat \$W/${n}_asm.txt; echo"
bash shot.sh $n "$2" ${3:-day}
