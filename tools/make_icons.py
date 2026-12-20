"""Generate extension icons (icons/icon{16,32,48,128}.png). Run: python3 tools/make_icons.py"""
from pathlib import Path
from PIL import Image, ImageDraw

S = 1024  # draw large, downscale for antialiasing
OUT = Path(__file__).resolve().parent.parent / "icons"
TOP, BOTTOM = (0x37, 0xAE, 0xE2), (0x1E, 0x88, 0xC8)  # Telegram-like blue gradient


def gradient():
    g = Image.new("RGB", (S, S))
    d = ImageDraw.Draw(g)
    for y in range(S):
        t = y / (S - 1)
        d.line([(0, y), (S, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(TOP, BOTTOM)))
    return g


def base():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.23), fill=255)
    img.paste(gradient(), (0, 0), mask)
    return img


def draw_glyph(img):
    d = ImageDraw.Draw(img)
    w = (255, 255, 255, 255)
    fold = (0xC8, 0xE6, 0xF5, 255)
    blue = BOTTOM + (255,)

    def pts(*xy, dx=-0.06, dy=-0.06):
        return [(int((x + dx) * S), int((y + dy) * S)) for x, y in xy]

    # Telegram paper plane, shifted up-left to make room for the badge
    d.polygon(pts((0.17, 0.48), (0.82, 0.22), (0.71, 0.78), (0.50, 0.62), (0.41, 0.72),
                  (0.39, 0.57), (0.66, 0.33), (0.35, 0.53)), fill=w)
    d.polygon(pts((0.39, 0.57), (0.41, 0.72), (0.50, 0.62)), fill=fold)

    # download badge: white circle with blue ring and blue arrow
    cx, cy, r = int(S * 0.72), int(S * 0.72), int(S * 0.20)
    ring = int(S * 0.035)
    d.ellipse([cx - r - ring, cy - r - ring, cx + r + ring, cy + r + ring], fill=blue)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=w)
    shaft = int(S * 0.07)
    d.rounded_rectangle([cx - shaft // 2, cy - int(r * 0.62), cx + shaft // 2, cy + int(r * 0.10)],
                        radius=shaft // 2, fill=blue)
    hw = int(r * 0.48)
    d.polygon([(cx - hw, cy - int(r * 0.05)), (cx + hw, cy - int(r * 0.05)), (cx, cy + int(r * 0.50))], fill=blue)
    bar = int(S * 0.045)
    d.rounded_rectangle([cx - int(r * 0.55), cy + int(r * 0.60), cx + int(r * 0.55), cy + int(r * 0.60) + bar],
                        radius=bar // 2, fill=blue)


def main():
    OUT.mkdir(exist_ok=True)
    img = base()
    draw_glyph(img)
    for size in (16, 32, 48, 128):
        img.resize((size, size), Image.LANCZOS).save(OUT / f"icon{size}.png")


if __name__ == "__main__":
    main()
