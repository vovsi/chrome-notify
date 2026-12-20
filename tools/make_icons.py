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
    cx = S // 2
    # arrow shaft
    shaft = int(S * 0.11)
    d.rounded_rectangle([cx - shaft // 2, int(S * 0.18), cx + shaft // 2, int(S * 0.52)], radius=shaft // 2, fill=w)
    # arrow head
    head_w, head_top, head_tip = int(S * 0.27), int(S * 0.42), int(S * 0.66)
    d.polygon([(cx - head_w, head_top), (cx + head_w, head_top), (cx, head_tip)], fill=w)
    # tray
    t = int(S * 0.085)
    left, right, top, bottom = int(S * 0.20), int(S * 0.80), int(S * 0.62), int(S * 0.82)
    d.rounded_rectangle([left, bottom - t, right, bottom], radius=t // 2, fill=w)
    d.rounded_rectangle([left, top, left + t, bottom], radius=t // 2, fill=w)
    d.rounded_rectangle([right - t, top, right, bottom], radius=t // 2, fill=w)


def main():
    OUT.mkdir(exist_ok=True)
    img = base()
    draw_glyph(img)
    for size in (16, 32, 48, 128):
        img.resize((size, size), Image.LANCZOS).save(OUT / f"icon{size}.png")


if __name__ == "__main__":
    main()
