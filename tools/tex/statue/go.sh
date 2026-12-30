# 잠금 안에서 한 단계씩: bash go.sh "<이름>" "<명령>"
K=C:/Users/sms93/Documents/서린고_작업도구/keep/v574b; export W=$K/outdoor_src/work PYTHONIOENCODING=utf8 P=C:/Users/sms93/seorin_face_venv/Scripts/python.exe BL="C:/Program Files/Blender Foundation/Blender 5.3/blender.exe"; cd $K/outdoor/tools/tex/statue
source $K/../../pw/lock.sh; PRIO=1 HEAVY_WAIT=140 heavy_on "$1" || exit 9; eval "$2"; heavy_off
