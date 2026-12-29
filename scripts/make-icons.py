"""Generate the extension icons.

Neo-brutalist to match the popup: yellow square, heavy black border, a thick
tick. A tick survives being shrunk to 16px; a letterform does not.
"""
from PIL import Image, ImageDraw

YELLOW = (227, 194, 122, 255)
INK = (34, 34, 34, 255)


def icon(size: int) -> Image.Image:
    s = 128  # draw big, downscale once — keeps the edges clean
    img = Image.new("RGBA", (s, s), YELLOW)
    d = ImageDraw.Draw(img)

    border = 9
    d.rectangle([0, 0, s - 1, s - 1], outline=INK, width=border)

    # Tick: two strokes, butt-joined at the elbow.
    w = 15
    d.line([(32, 66), (54, 88)], fill=INK, width=w)
    d.line([(54, 88), (97, 42)], fill=INK, width=w)
    d.ellipse([32 - w // 2, 66 - w // 2, 32 + w // 2, 66 + w // 2], fill=INK)
    d.ellipse([54 - w // 2, 88 - w // 2, 54 + w // 2, 88 + w // 2], fill=INK)
    d.ellipse([97 - w // 2, 42 - w // 2, 97 + w // 2, 42 + w // 2], fill=INK)

    if size != s:
        img = img.resize((size, size), Image.LANCZOS)
    return img


for size in (16, 48, 128):
    icon(size).save(f"public/icons/{size}.png")
    print(f"public/icons/{size}.png")
