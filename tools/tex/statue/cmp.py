# 도면(위) + 낮 여섯 쪽 + 밤 여섯 쪽 → 한 장: python cmp.py <도면 폴더> <작업 폴더> <결과 폴더>
import sys; from PIL import Image
R, W, O = sys.argv[1:4]
for n in ('girl', 'sejong', 'admiral'):
    L = [Image.open(p).convert('RGB') for p in (f'{R}/od_{n}_sheet.webp', f'{W}/gg_six_{n}_day.jpg', f'{W}/gg_six_{n}_night.jpg')]; w = 2100; L = [i.resize((w, round(i.height * w / i.width)), 1) for i in L]; L[0] = L[0].resize((round(L[0].width * .72), round(L[0].height * .72)), 1); H = sum(i.height for i in L); c = Image.new('RGB', (w, H), (128, 128, 128)); y = 0
    for i in L: c.paste(i, ((w - i.width) // 2, y)); y += i.height
    c.save(f'{O}/st_{n}_compare.jpg', quality=88)
