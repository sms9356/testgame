# 여섯 쪽에서 본 그림 + 도면과 나란히: bash six.sh <이름> "<가운데 높이:화면 높이:거리:비>" [day|night]
n=$1; IFS=: read cy sp di as <<< "$2"; V=""; for a in 0 40 90 180 270 320; do V="$V,$a:0:$cy:$sp:$di:1.6:$as:760"; done
bash shot.sh $n "${V#,}" $3 six_${n}_$3 "" 12
