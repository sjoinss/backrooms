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

# ───────── 하운드 (층 3) ─────────
# 자료: backrooms-wiki entity-8 — 네 발로 기도록 생긴 사람형, 병든 듯 마른 몸, 얼굴과 입을 가리는 긴 검은 머리,
# 날카로운 발톱, 머리카락에 가려진 아주 큰 입과 이빨. 으르렁거림이 경고.
class Scaled:
    """좌표를 (cx, 바닥) 기준으로 k배 키워 그린다 — 같은 도안을 더 가까이 보이게"""
    def __init__(self, s, cx, foot, k): self.s, self.cx, self.foot, self.k = s, cx, foot, k
    def t(self, x, y): return (round(self.cx + (x - self.cx) * self.k), round(self.foot + (y - self.foot) * self.k))
    def line(self, pts, mat, w=1): self.s.line([self.t(*p) for p in pts], mat, max(1, round(w * self.k)))
    def poly(self, pts, mat): self.s.poly([self.t(*p) for p in pts], mat)
    def ell(self, box, mat): a = self.t(box[0], box[1]); b = self.t(box[2], box[3]); self.s.ell((a[0], a[1], b[0], b[1]), mat)

def hound():
    base = Sprite(); K, Hr = 1, 2   # K: 피부, Hr: 머리카락
    cx = 68
    s = Scaled(base, cx, 55, 1.5)
    # 뒷다리: 무릎이 어깨보다 높게 솟아 있다 (원근으로 작게)
    s.line([(cx - 9, 46), (cx - 13, 38), (cx - 15, 45), (cx - 16, 50)], K, 2)
    s.line([(cx + 9, 46), (cx + 13, 38), (cx + 15, 45), (cx + 16, 50)], K, 2)
    # 몸통: 굽은 등, 앞으로 쏠린 어깨
    s.poly([(cx - 10, 40), (cx - 6, 35), (cx, 34), (cx + 6, 35), (cx + 10, 40), (cx + 9, 46), (cx - 9, 46)], K)
    s.ell((cx - 13, 36, cx - 5, 43), K); s.ell((cx + 5, 36, cx + 13, 43), K)   # 솟은 어깨뼈
    # 앞다리(팔): 팔꿈치가 바깥으로 꺾인다
    s.line([(cx - 11, 40), (cx - 18, 45), (cx - 16, 52)], K, 2)
    s.line([(cx + 11, 40), (cx + 18, 45), (cx + 16, 52)], K, 2)
    for dx in (-3, -1, 1):   # 발톱 달린 손
        s.line([(cx - 16, 52), (cx - 16 + dx, 54)], K); s.line([(cx + 16, 52), (cx + 16 - dx, 54)], K)
    # 머리: 어깨 사이로 낮게. 긴 머리카락이 바닥까지 늘어진다
    s.ell((cx - 6, 37, cx + 6, 46), Hr)
    s.poly([(cx - 7, 41), (cx + 7, 41), (cx + 8, 52), (cx + 5, 53), (cx + 3, 51), (cx + 1, 54), (cx - 1, 52), (cx - 3, 54), (cx - 5, 51), (cx - 8, 53)], Hr)
    s.line([(cx - 8, 44), (cx - 10, 51)], Hr); s.line([(cx + 8, 44), (cx + 10, 50)], Hr)
    ramp = {K: ['#4E4A42', '#8C877A', '#ABA594', '#C4BEAC'], Hr: ['#050404', '#0B0A09', '#1C1A16', '#2E2A24']}
    img = base.render(ramp, light=(-0.3, -1.0))
    T = s.t
    # 머리카락 사이로 보이는 이빨, 갈비뼈·척추 마디
    for x, y in ((cx - 3, 49), (cx - 1, 50), (cx + 1, 50), (cx + 3, 49), (cx - 2, 51), (cx, 51), (cx + 2, 51)):
        img.putpixel(T(x, y), rgb('#E6E0D0') + (255,))   # 머리카락 사이 이빨
    for x, y in ((cx - 4, 38), (cx + 4, 38), (cx - 6, 42), (cx + 6, 42), (cx - 3, 44), (cx + 3, 44), (cx, 36), (cx, 39)):
        img.putpixel(T(x, y), rgb('#6E6A5E') + (255,))   # 뼈 마디
    for x in (cx - 19, cx - 17, cx - 15, cx + 15, cx + 17, cx + 19):
        img.putpixel(T(x, 54), rgb('#2A2620') + (255,))   # 발톱 끝
    return img

# ───────── 스마일러 스파이더 (층 3 들어오는 길) ─────────
# 게임 가이드의 "smiler spider" 언급만 있다 → 스마일러의 웃음 + 거미 다리로 새로 구성, 천장 파이프에 거꾸로 매달림.
def smiler_spider(img):
    d = ImageDraw.Draw(img)
    cx, cy = 68, 15
    leg = (14, 14, 16, 255); hi = (58, 58, 54, 255)
    legs = [((-4, -2), (-16, -10), (-30, -14)), ((-5, 0), (-20, -2), (-34, 4)), ((-5, 2), (-18, 12), (-28, 26)), ((-3, 4), (-10, 18), (-12, 32)),
            ((4, -2), (16, -10), (30, -14)), ((5, 0), (20, -2), (34, 4)), ((5, 2), (18, 12), (28, 26)), ((3, 4), (10, 18), (12, 32))]
    for a, b, c in legs:
        pts = [(cx + a[0], cy + a[1]), (cx + b[0], cy + b[1]), (cx + c[0], cy + c[1])]
        d.line(pts, fill=leg, width=1)
        d.point(pts[1], fill=hi); d.point((pts[1][0], pts[1][1] - 1), fill=hi)   # 관절
    d.ellipse((cx - 6, cy - 5, cx + 6, cy + 6), fill=(12, 12, 14, 255))
    d.line([(cx, 0), (cx, cy - 5)], fill=(30, 30, 30, 255))                          # 천장에 매단 실
    # 거꾸로 된 웃음: 따로 그려 위아래를 뒤집는다
    face = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    base = Image.new('RGBA', (W, H), (0, 0, 0, 255))
    smiler_face(base, cx, H - (cy + 16), 0.8)
    flipped = base.transpose(Image.FLIP_TOP_BOTTOM)
    px = flipped.load(); out = face.load()
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            if r + g + b > 30: out[x, y] = (r, g, b, 255)
    img.alpha_composite(face)

# ───────── 나방 떼 (층 5) ─────────
# 하얀 가루를 날리는 나방 수백 마리: 크기가 다른 날개 쌍(1~3px)을 구름 모양으로 흩뿌린다. 가까운 것은 크고 진하다.
def moths(img):
    import random
    rnd = random.Random(55)
    d = ImageDraw.Draw(img)
    for _ in range(420):
        # 화면 가운데를 향해 몰려드는 구름 (가우스 분포)
        x = int(rnd.gauss(68, 26)); y = int(rnd.gauss(28, 11))
        if not (0 <= x < W - 3 and 0 <= y < H - 2): continue
        near = rnd.random()
        c = (226, 218, 196, 255) if near > 0.6 else (176, 168, 150, 255) if near > 0.3 else (120, 112, 100, 255)
        if near > 0.85:   # 가까운 나방: 날개 두 장 + 몸
            d.point([(x, y), (x + 2, y)], fill=c); d.point([(x - 1, y - 1), (x + 3, y - 1)], fill=c); d.point((x + 1, y + 1), fill=(90, 80, 70, 255))
        elif near > 0.4: d.point([(x, y), (x + 1, y)], fill=c)
        else: d.point((x, y), fill=c)
    for _ in range(160):   # 가루
        x = rnd.randrange(W); y = rnd.randrange(H)
        p = img.getpixel((x, y)); img.putpixel((x, y), tuple(min(255, v + 30) for v in p[:3]) + (255,))

# ───────── 데스모스 (층 6) ─────────
# 공개 자료로 외형을 확인하지 못했다 → 새로 구성: 몸이 보이지 않고, 사람 모양으로 공기가 일렁이며 뒤의 장면이 비틀려 보인다.
def desmos(img):
    m = Sprite()
    cx = 68
    m.ell((cx - 5, 6, cx + 5, 17), 1)                       # 머리
    m.poly([(cx - 10, 19), (cx + 10, 19), (cx + 8, 36), (cx - 8, 36)], 1)   # 몸통
    m.line([(cx - 10, 20), (cx - 15, 32), (cx - 17, 44)], 1, 3)   # 길게 늘어진 팔
    m.line([(cx + 10, 20), (cx + 15, 32), (cx + 17, 44)], 1, 3)
    m.line([(cx - 4, 36), (cx - 6, 54)], 1, 4); m.line([(cx + 4, 36), (cx + 6, 54)], 1, 4)
    src = img.copy(); px = img.load(); sp = src.load()
    for y in range(H):
        for x in range(W):
            if not m.get(x, y): continue
            dx = int(round(2 * math.sin(y * 0.9)))       # 열기 일렁임: 줄마다 옆으로 밀린다
            sx = max(0, min(W - 1, x + dx))
            r, g, b, a = sp[sx, max(0, y - 1)]
            px[x, y] = (min(255, r + 38), min(255, g + 16), b, 255)
            edge = not (m.get(x - 1, y) and m.get(x + 1, y) and m.get(x, y - 1))
            if edge and (x + y) % 2 == 0: px[x, y] = (min(255, r + 70), min(255, g + 40), min(255, b + 10), 255)

# ───────── 파티고어 (층 7) ─────────
# 자료: backrooms-wiki "Partygoers =)" — 웃는 얼굴이 그려진 노란 사람형. 고깔모자와 풍선을 든 모습으로 새로 그림.
def partygoer():
    s = Sprite(); Y, Hat = 1, 2
    cx = 76
    s.ell((cx - 7, 8, cx + 7, 23), Y)                                   # 둥근 머리
    s.poly([(cx - 4, 9), (cx, -2), (cx + 4, 9)], Hat)                   # 고깔모자
    s.poly([(cx - 8, 24), (cx + 8, 24), (cx + 7, 40), (cx - 7, 40)], Y)  # 몸
    s.line([(cx - 8, 26), (cx - 14, 34), (cx - 17, 30)], Y, 3)          # 손 흔드는 팔
    s.line([(cx + 8, 26), (cx + 12, 36), (cx + 13, 42)], Y, 3)
    s.line([(cx - 4, 40), (cx - 5, 54)], Y, 4); s.line([(cx + 4, 40), (cx + 5, 54)], Y, 4)
    ramp = {Y: ['#8A7020', '#D8B830', '#F0D850', '#FFF090'], Hat: ['#6A2050', '#C04090', '#E060B0', '#F090D0']}
    img = s.render(ramp, light=(-0.5, -1.0))
    d = ImageDraw.Draw(img)
    # 그려 넣은 듯한 얼굴: 점 두 개와 아주 넓은 웃음 =)
    d.point([(cx - 3, 13), (cx + 3, 13)], fill=(20, 16, 8, 255))
    d.line([(cx - 5, 17), (cx - 3, 19), (cx + 3, 19), (cx + 5, 17)], fill=(20, 16, 8, 255))
    # 풍선 (끈은 올린 손에서)
    d.line([(cx - 17, 30), (cx - 19, 18)], fill=(220, 220, 210, 255))
    d.ellipse((cx - 24, 8, cx - 15, 19), fill=(216, 64, 64, 255)); d.point((cx - 21, 10), fill=(255, 180, 180, 255))
    return img

# ───────── 사서 (도서관) ─────────
# 지침의 "사서"는 원작 묘사를 확인하지 못해 새로 구성: 책장보다 큰 키, 허리를 숙인 마른 몸, 긴 손가락, 안경 같은 둥근 두 불빛.
def librarian():
    s = Sprite(); C = 1
    cx = 66
    s.poly([(cx - 6, 8), (cx + 8, 6), (cx + 12, 14), (cx + 9, 40), (cx + 6, 54), (cx - 7, 54), (cx - 9, 40), (cx - 8, 16)], C)   # 긴 외투
    s.ell((cx + 4, 0, cx + 16, 10), C)                                   # 앞으로 숙인 머리
    s.line([(cx - 7, 14), (cx - 13, 28), (cx - 14, 44)], C, 2)            # 늘어진 긴 팔
    s.line([(cx + 10, 14), (cx + 18, 24), (cx + 24, 30)], C, 2)           # 책등을 훑는 팔
    for dx, dy in ((4, -2), (5, 1), (4, 3)): s.line([(cx + 24, 30), (cx + 24 + dx, 30 + dy)], C)
    for dx in (-2, 0, 2): s.line([(cx - 14, 44), (cx - 14 + dx, 49)], C)
    img = s.render({C: ['#0A0806', '#16120E', '#2A2218', '#3E3224']}, light=(-0.3, -1.0))
    d = ImageDraw.Draw(img)
    for x in (cx + 8, cx + 13):   # 안경 같은 둥근 불빛
        d.ellipse((x - 2, 4, x + 1, 7), outline=(255, 236, 170, 255)); d.point((x, 5), fill=(255, 250, 220, 255))
    return img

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
    res.append(comp('f3_hound', [lambda im: shadow(im, 68, 54, 28, 2, 120), hound()], 'f3_hound', dark=0.9))
    res.append(comp('f3_spider', [smiler_spider], 'f3_spider', dark=0.8))
    res.append(comp('f5_moths', [moths], 'f5_moths', dark=0.9))
    res.append(comp('f5_skinstealer', [lambda im: shadow(im, 70, 54, 11, 2, 90), skinstealer()], 'f5_skinstealer', dark=0.85))
    res.append(comp('f5_hound', [lambda im: shadow(im, 68, 54, 28, 2, 120), hound()], 'f5_hound', dark=0.9))
    res.append(comp('f6_desmos', [desmos], 'f6_desmos'))
    res.append(comp('f7_partygoer', [lambda im: shadow(im, 76, 54, 10, 2, 90), partygoer()], 'f7_partygoer'))
    res.append(comp('f8_librarian', [lambda im: shadow(im, 66, 54, 12, 2, 100), librarian()], 'f8_librarian'))
    # 미리보기 (×4)
    pv = Image.new('RGB', (W * 4 * 2 + 8, (H * 4 + 8) * ((len(res) + 1) // 2)), (0, 0, 0))
    for i, im in enumerate(res):
        pv.paste(im.convert('RGB').resize((W * 4, H * 4), Image.NEAREST), ((i % 2) * (W * 4 + 8), (i // 2) * (H * 4 + 8)))
    pv.save(os.path.join(HERE, 'entity-preview.png'))
    print('entities: %d scenes' % len(res))

if __name__ == '__main__':
    main()
