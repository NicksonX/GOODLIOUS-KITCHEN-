"""Generate the Goodlicious logo SVGs from simple geometry.

Everything is built from stroked centre-lines with round caps, so the files stay
small, editable and free of any third-party font outlines.
"""
import math
import os
import sys

# Usage: python3 tools/logo.py public/brand
OUT = sys.argv[1] if len(sys.argv) > 1 else "public/brand"
os.makedirs(OUT, exist_ok=True)

RED = "#B8261E"
YELLOW = "#F6B135"
INK = "#2A1A14"
WHITE = "#FFFFFF"

W = 14  # stroke weight
XT, BASE = 44, 100  # x-height top / baseline (outer edges)
R = (BASE - XT - W) / 2  # ring radius (centre-line) = 21
CY = XT + (BASE - XT) / 2  # ring centre y = 72
STEM_TOP = XT + W / 2  # 51
STEM_BOT = BASE - W / 2  # 93
ASC = W / 2  # ascender centre-line top (outer top at 0)
GAP = 6  # space between letters (outer edge to outer edge)


def f(v):
    return ("%.2f" % v).rstrip("0").rstrip(".")


def ring(cx):
    return f"M{f(cx - R)},{f(CY)} A{f(R)},{f(R)} 0 1 0 {f(cx + R)},{f(CY)} A{f(R)},{f(R)} 0 1 0 {f(cx - R)},{f(CY)}"


def letter(ch, x):
    """Return (stroke_paths, yellow_dots, advance) for a glyph whose outer left edge is x."""
    h = W / 2
    if ch == "o":
        cx = x + h + R
        return [ring(cx)], [], 2 * R + W
    if ch == "d":
        cx = x + h + R
        sx = cx + R
        return [ring(cx), f"M{f(sx)},{f(ASC)} V{f(STEM_BOT)}"], [], 2 * R + W
    if ch == "l":
        sx = x + h
        return [f"M{f(sx)},{f(ASC)} V{f(STEM_BOT)}"], [], W
    if ch == "i":
        sx = x + h
        return [f"M{f(sx)},{f(STEM_TOP)} V{f(STEM_BOT)}"], [(sx, 22, 8.5)], W
    if ch == "c":
        cx = x + h + R
        a = math.radians(48)
        x1, y1 = cx + R * math.cos(-a), CY + R * math.sin(-a)
        x2, y2 = cx + R * math.cos(a), CY + R * math.sin(a)
        path = f"M{f(x1)},{f(y1)} A{f(R)},{f(R)} 0 1 0 {f(x2)},{f(y2)}"
        return [path], [], (x1 - x) + h
    if ch == "u":
        lx = x + h
        rx = lx + 2 * R
        path = f"M{f(lx)},{f(STEM_TOP)} V{f(CY)} A{f(R)},{f(R)} 0 0 0 {f(rx)},{f(CY)} M{f(rx)},{f(STEM_TOP)} V{f(STEM_BOT)}"
        return [path], [], 2 * R + W
    if ch == "s":
        rx_, ry_ = 13.5, (STEM_BOT - STEM_TOP) / 4  # 10.5
        cx = x + h + rx_
        top_c, bot_c = STEM_TOP + ry_, STEM_BOT - ry_
        # start on the upper right, sweep over the top to the left, down to the spine
        sx1 = cx + rx_ * math.cos(math.radians(-38))
        sy1 = top_c + ry_ * math.sin(math.radians(-38))
        ex = cx - rx_ * math.cos(math.radians(-38))
        ey = bot_c - ry_ * math.sin(math.radians(-38))
        path = (
            f"M{f(sx1)},{f(sy1)} "
            f"A{f(rx_)},{f(ry_)} 0 0 0 {f(cx - rx_)},{f(top_c)} "
            f"A{f(rx_)},{f(ry_)} 0 0 0 {f(cx)},{f(top_c + ry_)} "
            f"A{f(rx_)},{f(ry_)} 0 0 1 {f(cx + rx_)},{f(bot_c)} "
            f"A{f(rx_)},{f(ry_)} 0 0 1 {f(ex)},{f(ey)}"
        )
        return [path], [], 2 * rx_ + W
    if ch == "g":
        cx = x + h + R
        sx = cx + R
        tail_y = 124
        path = f"M{f(sx)},{f(STEM_TOP)} V{f(tail_y - 14)} A{f(R - 6)},{f(14)} 0 0 1 {f(cx + 4)},{f(tail_y)}"
        return [ring(cx), path], [(cx - 17, tail_y, 8.5)], 2 * R + W
    raise ValueError(ch)


def wordmark(text="goodlicious"):
    x = 0.0
    strokes, dots = [], []
    for i, ch in enumerate(text):
        p, d, adv = letter(ch, x)
        strokes += p
        dots += d
        x += adv + GAP
    return strokes, dots, x - GAP


def svg_wordmark(color, dot_color, title, pad=4):
    strokes, dots, width = wordmark()
    vb_w, vb_h = width + pad * 2, 140 + pad * 2
    body = []
    body.append(f'<g transform="translate({pad},{pad})">')
    body.append(
        f'<path d="{" ".join(strokes)}" fill="none" stroke="{color}" stroke-width="{W}" stroke-linecap="round" stroke-linejoin="round"/>'
    )
    for (cx, cy, r) in dots:
        body.append(f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{r}" fill="{dot_color}"/>')
    body.append("</g>")
    return vb_w, vb_h, "\n  ".join(body)


def icon_mark(size=128, bg=RED, fg=WHITE, dot=YELLOW, radius=30):
    """Compact icon: the 'g' with its yellow seed, centred on a rounded square."""
    strokes, dots, adv = letter("g", 0)
    # glyph box: x 0..56, y 44..138 -> centre it
    gw, gh = adv, (133 - 44)
    scale = 0.84 * size / 100 * 100 / gh * 0.62 * 1.0
    scale = (size * 0.64) / gh
    tx = (size - gw * scale) / 2 + 1 * scale
    ty = (size - gh * scale) / 2 - 44 * scale + 1 * scale
    inner = (
        f'<g transform="translate({f(tx)},{f(ty)}) scale({f(scale)})">'
        f'<path d="{" ".join(strokes)}" fill="none" stroke="{fg}" stroke-width="{W * 1.15}" stroke-linecap="round" stroke-linejoin="round"/>'
        + "".join(f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{r * 1.15}" fill="{dot}"/>' for cx, cy, r in dots)
        + "</g>"
    )
    rect = f'<rect width="{size}" height="{size}" rx="{radius}" fill="{bg}"/>' if bg else ""
    return rect + inner


def write(name, w, h, body, title):
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {f(w)} {f(h)}" role="img" aria-labelledby="t">\n'
        f'  <title id="t">{title}</title>\n  {body}\n</svg>\n'
    )
    with open(os.path.join(OUT, name), "w") as fh:
        fh.write(svg)
    return svg


# 1. wordmark variants
w, h, body = svg_wordmark(RED, YELLOW, "Goodlicious")
write("goodlicious-wordmark.svg", w, h, body, "Goodlicious")
w, h, body = svg_wordmark(WHITE, YELLOW, "Goodlicious")
write("goodlicious-wordmark-reverse.svg", w, h, body, "Goodlicious")
w, h, body = svg_wordmark(INK, INK, "Goodlicious")
write("goodlicious-wordmark-mono.svg", w, h, body, "Goodlicious")

# 2. icon
write("goodlicious-icon.svg", 128, 128, icon_mark(), "Goodlicious")
write("goodlicious-icon-mono.svg", 128, 128, icon_mark(bg=INK, fg=WHITE, dot=WHITE), "Goodlicious")

# 3. horizontal lockup: icon + wordmark
strokes, dots, ww = wordmark()
icon_size = 112
gap = 26
lock_w = icon_size + gap + ww + 8
lock_h = 148


def lockup(color, dot_color, bg, fg, dot):
    parts = [f'<g transform="translate(0,{f((lock_h - icon_size) / 2 - 8)})">{icon_mark(icon_size, bg, fg, dot, 26)}</g>']
    parts.append(f'<g transform="translate({icon_size + gap},4)">')
    parts.append(
        f'<path d="{" ".join(strokes)}" fill="none" stroke="{color}" stroke-width="{W}" stroke-linecap="round" stroke-linejoin="round"/>'
    )
    for (cx, cy, r) in dots:
        parts.append(f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{r}" fill="{dot_color}"/>')
    parts.append("</g>")
    return "\n  ".join(parts)


write("goodlicious-logo.svg", lock_w, lock_h, lockup(RED, YELLOW, RED, WHITE, YELLOW), "Goodlicious")
write("goodlicious-logo-mono.svg", lock_w, lock_h, lockup(INK, INK, INK, WHITE, WHITE), "Goodlicious")
write("goodlicious-logo-reverse.svg", lock_w, lock_h, lockup(WHITE, YELLOW, WHITE, RED, YELLOW), "Goodlicious")

print("wordmark width", f(ww), "lockup", f(lock_w), "x", lock_h)
