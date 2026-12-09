# 엔티티 도트: pixelcore로 만든 배경(엔티티 없는 장면) 위에 픽셀 단위로 그려 합성한다.
# 사용: python art/entities.py  (assets/scenes/<장면>.png 를 덮어씀, 미리보기는 art/entity-preview.png)
#
# 자료 (2026-12-09 조사, art-notes 참고)
# - 박테리아: 키 크고 마른 검은 몸, 철사처럼 뻣뻣하고 가는 팔다리, 긴 손가락, 몸에 케이블 같은 것이 감김. 머리는 작고 둥글다.
# - 스킨스틸러: 키 큰 옅은 누런 사람형, 움푹 꺼진 흰 눈, 피 묻은 몸. 사람인 척한다 → 기획: 목이 꺾여 머리가 기울어 있음.
# - 스마일러: 어둠 속에 떠 있는 빛나는 흰 눈 두 개와 날카로운 이빨이 여럿인 긴 웃음. 몸은 거의 보이지 않음(뒤틀린 팔다리 소문).
# 얼굴 디테일은 그리지 않는다(지침 7-2). 실루엣·자세·재질로 읽히게 한다.
import math, os, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
SCENES = os.path.join(HERE, '..', 'assets', 'scenes')
BASES = os.path.join(HERE, 'scenes', 'bases')
W, H = 136, 56

def rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

class Sprite:
    """레이어 하나: 마스크(재질 번호)에 그린 뒤 재질별 램프로 명암을 입힌다."""
    def __init__(self):
        self.m = Image.new('L', (W, H), 0)   # 0 = 비어 있음, 그 외 재질 번호
        self.d = ImageDraw.Draw(self.m)
        self.over = {}                        # (x,y) -> 색 (명암 뒤에 덮는 점: 눈, 피, 이빨)
    def line(self, pts, mat, w=1): self.d.line(pts, fill=mat, width=w)
    def poly(self, pts, mat): self.d.polygon(pts, fill=mat)
    def ell(self, box, mat): self.d.ellipse(box, fill=mat)
    def px(self, x, y, mat): self.d.point((x, y), fill=mat)
    def dot(self, x, y, col): self.over[(int(x), int(y))] = rgb(col) if isinstance(col, str) else col
    def get(self, x, y): return self.m.getpixel((x, y)) if 0 <= x < W and 0 <= y < H else 0

    def render(self, ramps, light=(-0.4, -1.0)):
        """ramps[mat] = [어두움, 중간, 밝음, 가장자리 빛]. 위·왼쪽에서 빛이 온다고 보고 가장자리를 칠한다."""
        out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        lx, ly = light
        for y in range(H):
            for x in range(W):
                mat = self.get(x, y)
                if not mat: continue
                r = ramps[mat]
                up, left, right, down = self.get(x, y - 1), self.get(x - 1, y), self.get(x + 1, y), self.get(x, y + 1)
                lit = (not up) * -ly + (not left) * -lx + (not right) * lx * 0.6
                dark = (not right) * 0.7 + (not down) * 0.5
                if lit >= 0.9 and len(r) > 3: c = r[3]
                elif lit >= 0.35: c = r[2]
                elif dark >= 0.5: c = r[0]
                else: c = r[1]
                out.putpixel((x, y), rgb(c) + (255,))
        for (x, y), c in self.over.items():
            if 0 <= x < W and 0 <= y < H: out.putpixel((x, y), c + (255,) if len(c) == 3 else c)
        return out

def shadow(img, cx, cy, rx, ry, alpha=110):
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(sh)
    d.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=(0, 0, 0, alpha))
    d.ellipse((cx - rx + 4, cy - ry + 1, cx + rx - 4, cy + ry - 1), fill=(0, 0, 0, min(255, alpha + 50)))
    img.alpha_composite(sh)

def darken(img, k):
    """장면 전체를 어둡게 (마주침 순간 불빛이 죽는다)"""
    px = img.load()
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            px[x, y] = (int(r * k), int(g * k), int(b * k), a)

# ───────── 박테리아 ─────────
def bacteria():
    s = Sprite(); B, C = 1, 2   # B: 몸(검은 철사), C: 감긴 케이블
    cx = 68
    # 머리: 작고 둥근데 앞으로 숙였다
    s.ell((cx - 3, 2, cx + 3, 9), B); s.px(cx + 3, 8, B); s.px(cx + 4, 9, B)
    # 목: 철사 두 가닥
    s.line([(cx - 1, 8), (cx - 1, 14)], B); s.line([(cx + 1, 8), (cx + 2, 14)], B); s.px(cx, 10, B); s.px(cx, 12, B)
    # 어깨: 넓고 뼈만 남은 가로대, 한쪽이 처짐
    s.line([(cx - 11, 16), (cx - 3, 14), (cx + 4, 14), (cx + 11, 15)], B)
    s.line([(cx - 10, 17), (cx + 10, 16)], B)
    # 몸통: 철사가 얽힌 새장. 위는 넓고 허리는 가늘다
    for i, (top, bot) in enumerate([(-8, -3), (-5, -2), (-2, 0), (1, 1), (4, 2), (7, 3)]):
        mid = (top + bot) / 2 + (1 if i % 2 else -1)
        s.line([(cx + top, 16), (cx + mid, 23), (cx + bot, 31)], B)
    for y in (19, 22, 25, 28): s.line([(cx - 7 + (y - 16) // 3, y), (cx + 7 - (y - 16) // 3, y + 1)], C)
    # 골반
    s.line([(cx - 4, 31), (cx + 4, 31)], B, 2)
    # 다리: 아주 길고 가늘다. 무릎이 바깥으로 꺾임
    s.line([(cx - 3, 32), (cx - 7, 42), (cx - 6, 50), (cx - 9, 54)], B)
    s.line([(cx - 2, 32), (cx - 6, 42), (cx - 5, 50)], B)
    s.line([(cx + 3, 32), (cx + 8, 41), (cx + 7, 49), (cx + 10, 54)], B)
    s.line([(cx + 2, 32), (cx + 7, 41), (cx + 6, 49)], B)
    s.line([(cx - 11, 54), (cx - 7, 54)], B); s.line([(cx + 9, 54), (cx + 13, 54)], B)
    for y in (36, 40, 45): s.line([(cx - 7, y), (cx - 4, y + 2)], C); s.line([(cx + 5, y + 1), (cx + 8, y - 1)], C)
    # 왼팔: 축 늘어져 무릎 아래까지
    s.line([(cx - 11, 16), (cx - 15, 25), (cx - 17, 33), (cx - 18, 40)], B)
    s.line([(cx - 10, 17), (cx - 14, 26), (cx - 16, 34)], B)
    for dx, ln in ((-3, 7), (-1, 8), (1, 7), (2, 5)):       # 긴 손가락 네 개
        s.line([(cx - 18, 40), (cx - 18 + dx, 40 + ln)], B)
    # 오른팔: 앞으로 뻗어 무언가를 더듬는다
    s.line([(cx + 11, 15), (cx + 17, 22), (cx + 22, 28), (cx + 26, 31)], B)
    s.line([(cx + 10, 16), (cx + 16, 23), (cx + 21, 29)], B)
    for ex, ey in ((6, -2), (7, 1), (6, 4), (4, 6)):
        s.line([(cx + 26, 31), (cx + 26 + ex, 31 + ey)], B)
    # 몸에서 늘어진 케이블 끝
    s.line([(cx + 2, 28), (cx + 4, 35), (cx + 3, 40)], C)
    s.line([(cx - 3, 22), (cx - 8, 27), (cx - 9, 31)], C)
    ramp = {B: ['#030302', '#080706', '#151209', '#2C2614'], C: ['#0B0A07', '#100E0A', '#141109', '#1A160D']}
    return s.render(ramp, light=(-0.2, -1.0))

# ───────── 스킨스틸러 ─────────
def skinstealer():
    s = Sprite(); K, R = 1, 2   # K: 피부, R: 갈비뼈 그늘
    cx = 70
    # 다리: 가늘고 무릎뼈가 튀어나옴
    s.poly([(cx - 5, 31), (cx - 1, 31), (cx - 2, 41), (cx - 3, 52), (cx - 5, 52), (cx - 5, 41)], K)
    s.poly([(cx + 1, 31), (cx + 5, 31), (cx + 5, 41), (cx + 5, 52), (cx + 3, 52), (cx + 2, 41)], K)
    s.ell((cx - 6, 39, cx - 2, 42), K); s.ell((cx + 2, 39, cx + 6, 42), K)
    s.line([(cx - 7, 53), (cx - 3, 53)], K, 2); s.line([(cx + 3, 53), (cx + 7, 53)], K, 2)
    # 몸통: 어깨는 넓고 허리는 움푹
    s.poly([(cx - 9, 15), (cx + 9, 15), (cx + 8, 20), (cx + 5, 26), (cx + 5, 32), (cx - 5, 32), (cx - 5, 26), (cx - 8, 20)], K)
    # 목: 길게 늘어나 왼쪽으로 꺾였다
    s.line([(cx - 1, 15), (cx - 3, 11), (cx - 6, 8)], K, 3)
    # 머리: 옆으로 누운 달걀 모양
    s.poly([(cx - 14, 4), (cx - 9, 2), (cx - 5, 4), (cx - 4, 8), (cx - 7, 11), (cx - 12, 11), (cx - 15, 8)], K)
    # 팔: 아주 길다. 무릎 아래까지 늘어짐
    s.line([(cx - 9, 16), (cx - 12, 24), (cx - 13, 32), (cx - 13, 40)], K, 2)
    s.line([(cx + 9, 16), (cx + 12, 23), (cx + 14, 31), (cx + 15, 39)], K, 2)
    for i, (dx, ln) in enumerate(((-2, 6), (-1, 7), (0, 7), (1, 6))):
        s.line([(cx - 13, 40), (cx - 13 + dx, 40 + ln)], K)
        s.line([(cx + 15, 39), (cx + 15 + dx + 1, 39 + ln)], K)
    # 갈비뼈와 명치
    for y in (18, 20, 22, 24):
        half = 7 - (y - 18) // 2
        s.line([(cx - half, y), (cx - 1, y + 1)], R); s.line([(cx + 1, y + 1), (cx + half, y)], R)
    s.line([(cx, 17), (cx, 25)], R)
    s.line([(cx - 3, 27), (cx + 3, 27)], R)
    ramp = {K: ['#6E6244', '#B8A878', '#D8CA9A', '#EEE3BE'], R: ['#6E6244', '#857650', '#9C8C62', '#9C8C62']}
    img = s.render(ramp, light=(-0.6, -0.9))
    # 움푹 꺼진 눈 (어두운 구멍 + 흰 점), 피
    for x, y in ((cx - 12, 6), (cx - 9, 5)):
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)): img.putpixel((x + dx, y + dy), rgb('#2A2216') + (255,))
        img.putpixel((x + 1, y), rgb('#F4F2E6') + (255,))
    for x, y in ((cx - 9, 9), (cx - 8, 10), (cx - 3, 18), (cx - 3, 19), (cx - 2, 21), (cx + 2, 28), (cx + 3, 29),
                 (cx - 13, 44), (cx - 14, 45), (cx - 12, 46), (cx + 15, 43), (cx + 16, 44), (cx + 16, 45), (cx - 4, 47), (cx + 4, 46)):
        img.putpixel((x, y), rgb('#7A1C14' if (x + y) % 2 else '#9E2C1E') + (255,))
    return img

# ───────── 스마일러 ─────────
def smiler_face(img, cx, cy, k=1.0, alpha=255):
    """눈 두 개 + 이빨 많은 웃음. k = 크기 배율"""
    d = ImageDraw.Draw(img)
    gw = int(19 * k)                      # 웃음 반폭
    ey = cy - int(10 * k); ex = int(8 * k)
    def glow(x, y, r, a):
        for yy in range(y - r, y + r + 1):
            for xx in range(x - r, x + r + 1):
                if 0 <= xx < W and 0 <= yy < H and (xx - x) ** 2 + (yy - y) ** 2 <= r * r and (xx + yy) % 2 == 0:
                    p = img.getpixel((xx, yy)); img.putpixel((xx, yy), tuple(min(255, c + a) for c in p[:3]) + (255,))
    # 희미한 빛 번짐 (디더 한 단계)
    glow(cx - ex, ey, max(2, int(5 * k)), int(18 * alpha / 255)); glow(cx + ex, ey, max(2, int(5 * k)), int(18 * alpha / 255))
    for x in range(cx - gw + 2, cx + gw - 1, 4): glow(x, cy - int(4 * k), max(1, int(2 * k)), int(7 * alpha / 255))
    # 눈: 가운데로 기운 아몬드꼴
    for side in (-1, 1):
        x0 = cx + side * ex
        if k < 0.6:   # 작으면 가늘게 찢어진 눈
            d.line([(x0 - 1, ey + side * 0), (x0 + 1, ey - 0)], fill=(250, 250, 244, alpha)); continue
        w = max(2, int(3 * k)); h = max(1, int(1.5 * k))
        pts = [(x0 - w, ey + side), (x0, ey - h), (x0 + w, ey - side), (x0, ey + h)]
        d.polygon(pts, fill=(250, 250, 244, alpha))
        d.point((x0, ey), fill=(255, 255, 255, alpha))
    # 입: 양끝이 위로 말려 올라간 긴 곡선
    top, bot = [], []
    for i in range(-gw, gw + 1):
        t = i / gw
        yc = cy - int(round((t * t) * 5 * k))
        th = max(1, int(round((1 - t * t) * 3.2 * k)))
        top.append((cx + i, yc - th)); bot.append((cx + i, yc + th))
    d.polygon(top + bot[::-1], fill=(20, 6, 6, alpha))
    # 이빨: 위는 아래로, 아래는 위로 뾰족
    for j, ((xt, yt), (xb, yb)) in enumerate(zip(top, bot)):
        h = yb - yt
        if h < 2: continue
        phase = j % 3
        if phase == 0:
            d.line([(xt, yt + 1), (xt, yt + max(1, h // 2))], fill=(240, 238, 228, alpha))
        elif phase == 1:
            d.point((xt, yt + 1), fill=(200, 196, 184, alpha))
        if (j + 1) % 3 == 0:
            d.line([(xb, yb - 1), (xb, yb - max(1, h // 2))], fill=(232, 230, 218, alpha))
        elif (j + 2) % 3 == 0:
            d.point((xb, yb - 1), fill=(190, 186, 174, alpha))
    # 입술선 (희미한 흰 테)
    for x, y in top[::2]: d.point((x, y), fill=(120, 118, 110, alpha))
    for x, y in bot[1::2]: d.point((x, y), fill=(90, 88, 82, alpha))

def smiler_body(img, cx, cy):
    """뒤틀린 팔다리: 배경보다 아주 조금 밝은 그림자"""
    d = ImageDraw.Draw(img); c = (16, 16, 22, 255)
    d.ellipse((cx - 9, cy - 16, cx + 9, cy + 6), fill=c)
    for pts in ([(cx - 8, cy - 4), (cx - 18, cy - 12), (cx - 26, cy - 6), (cx - 30, cy + 8)],
                [(cx + 8, cy - 4), (cx + 17, cy + 2), (cx + 24, cy - 10), (cx + 32, cy - 14)],
                [(cx - 4, cy + 5), (cx - 10, cy + 14), (cx - 6, cy + 22)],
                [(cx + 4, cy + 5), (cx + 12, cy + 12), (cx + 20, cy + 22)]):
        d.line(pts, fill=c, width=2)

# ───────── 합성 ─────────
def comp(base, layers, out, dark=None):
    img = Image.open(os.path.join(BASES, base + '.png')).convert('RGBA')
    if dark: darken(img, dark)
    for l in layers:
        if callable(l): l(img)
        else: img.alpha_composite(l)
    img.convert('RGB').save(os.path.join(SCENES, out + '.png'))
    return img

def main():
    os.makedirs(SCENES, exist_ok=True)
    res = []
    # 박테리아: 깜박이는 복도, 불빛이 약해진 순간
    res.append(comp('f0_bacteria', [lambda im: shadow(im, 68, 54, 14, 2), bacteria()], 'f0_bacteria', dark=0.85))
    # 스킨스틸러: 주차장 기둥 사이
    res.append(comp('f1_skinstealer', [lambda im: shadow(im, 70, 54, 11, 2, 90), skinstealer()], 'f1_skinstealer'))
    # 스마일러: 정전된 복도
    def sm(im): smiler_body(im, 68, 34); smiler_face(im, 68, 34, 1.0)
    res.append(comp('f2_smiler', [sm], 'f2_smiler'))
    def many(im):
        smiler_body(im, 68, 34); smiler_face(im, 68, 34, 1.0)
        for x, y, k in ((24, 18, .45), (112, 22, .5), (14, 44, .35), (122, 46, .4), (92, 10, .3), (40, 50, .3)):
            smiler_face(im, x, y, k, 200)
    res.append(comp('f2_smiler', [many], 'f2_smiler_many'))
    # 미리보기 (×4)
    pv = Image.new('RGB', (W * 4 * 2 + 8, H * 4 * 2 + 8), (0, 0, 0))
    for i, im in enumerate(res):
        pv.paste(im.convert('RGB').resize((W * 4, H * 4), Image.NEAREST), ((i % 2) * (W * 4 + 8), (i // 2) * (H * 4 + 8)))
    pv.save(os.path.join(HERE, 'entity-preview.png'))
    print('entities: 4 scenes')

if __name__ == '__main__':
    main()
