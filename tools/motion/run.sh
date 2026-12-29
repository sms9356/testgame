# 그림 뽑기를 잠금 안에서: bash tools/motion/run.sh <출력 앞이름> <old|new> <장면:보기+보기,…>   (ID=mina GLB=…)
source "C:/Users/sms93/Documents/서린고_작업도구/pw/lock.sh"; HEAVY_WAIT=140 heavy_on "motion sheet" || exit 9
timeout 100 node "$(dirname "$0")/sheet.mjs" "$@"; r=$?; heavy_off; exit $r
