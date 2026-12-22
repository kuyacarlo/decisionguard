from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path('/home/kaoru/projects/codegeist-2026/projects/decisionguard')
SHOTS = ROOT / 'demo/shots'
OUT = ROOT / 'assets/gallery'
OUT.mkdir(parents=True, exist_ok=True)

FONT_BOLD = '/usr/share/fonts/liberation-sans-fonts/LiberationSans-Bold.ttf'
FONT_REG = '/usr/share/fonts/liberation-sans-fonts/LiberationSans-Regular.ttf'

W, H = 1500, 1000
BAR_H = 82
BG = (13, 14, 18, 255)          # #0d0e12
BAR_BG = (16, 17, 22, 255)      # #101116
AMBER = (251, 191, 36, 255)     # #fbbf24
AMBER_BG = (42, 33, 16, 255)
AMBER_BORDER = (138, 102, 22, 255)
WHITE = (244, 245, 247, 255)
MUTED = (156, 163, 175, 255)
HAIRLINE = (255, 255, 255, 32)
IMG_BORDER = (255, 255, 255, 42)


def make_card(src_name: str, dst_name: str, pill: str, caption: str):
    canvas = Image.new('RGBA', (W, H), BG)
    draw = ImageDraw.Draw(canvas)

    # Subtle ambient top-right warm glow matching 01-cover aesthetic
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r, a in [(520, 6), (380, 7), (240, 8)]:
        gd.ellipse((W - 220 - r, -160 - r // 2, W - 220 + r, -160 + r), fill=(251, 191, 36, a))
    canvas = Image.alpha_composite(canvas, glow)
    draw = ImageDraw.Draw(canvas)

    # Fit entire unclipped 1920x1080 shot cleanly inside 1444 x 868 upper zone
    src = Image.open(SHOTS / src_name).convert('RGBA')
    max_w = W - 56
    max_h = H - BAR_H - 52
    scale = min(max_w / src.width, max_h / src.height)
    nw, nh = round(src.width * scale), round(src.height * scale)
    shot = src.resize((nw, nh), Image.Resampling.LANCZOS)

    sx = (W - nw) // 2
    sy = (H - BAR_H - nh) // 2 + 2

    # Rounded mask for screenshot
    radius = 14
    mask = Image.new('L', (nw, nh), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle((0, 0, nw - 1, nh - 1), radius=radius, fill=255)

    # Soft shadow behind screenshot
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle((sx - 2, sy + 6, sx + nw + 2, sy + nh + 14), radius=radius + 2, fill=(0, 0, 0, 110))
    canvas = Image.alpha_composite(canvas, shadow)

    # Paste unclipped shot
    canvas.paste(shot, (sx, sy), mask)
    draw = ImageDraw.Draw(canvas)
    draw.rounded_rectangle((sx, sy, sx + nw - 1, sy + nh - 1), radius=radius, outline=IMG_BORDER, width=1)

    # Bottom caption bar
    bar_y = H - BAR_H
    draw.rectangle((0, bar_y, W, H), fill=BAR_BG)
    draw.line((0, bar_y, W, bar_y), fill=HAIRLINE, width=1)

    f_pill = ImageFont.truetype(FONT_BOLD, 19)
    f_cap = ImageFont.truetype(FONT_BOLD, 24)
    f_meta = ImageFont.truetype(FONT_REG, 19)

    # Pill
    px = 36
    pb = draw.textbbox((0, 0), pill, font=f_pill)
    pw = pb[2] - pb[0]
    ph = pb[3] - pb[1]
    pill_w = pw + 34
    pill_h = 38
    pill_y = bar_y + (BAR_H - pill_h) // 2
    draw.rounded_rectangle((px, pill_y, px + pill_w, pill_y + pill_h), radius=19, fill=AMBER_BG, outline=AMBER_BORDER, width=1)
    draw.text((px + 17, pill_y + (pill_h - ph) // 2 - pb[1]), pill, font=f_pill, fill=AMBER)

    # Caption
    cx = px + pill_w + 20
    cb = draw.textbbox((0, 0), caption, font=f_cap)
    ch = cb[3] - cb[1]
    draw.text((cx, bar_y + (BAR_H - ch) // 2 - cb[1]), caption, font=f_cap, fill=WHITE)

    # Right metadata
    meta = 'DecisionGuard · Apps for Software Teams'
    mb = draw.textbbox((0, 0), meta, font=f_meta)
    mw = mb[2] - mb[0]
    mh = mb[3] - mb[1]
    draw.text((W - 36 - mw, bar_y + (BAR_H - mh) // 2 - mb[1]), meta, font=f_meta, fill=MUTED)

    canvas.convert('RGB').save(OUT / dst_name, 'PNG', optimize=True)
    print(f'Wrote {OUT / dst_name} ({nw}x{nh} unclipped)')


make_card(
    'v8-gallery-flagged-full.png',
    '02-panel-flagged.png',
    'Flagged',
    'Decision Ledger flagging MOBL-59 vs ADR-001 (via Teamwork Graph)',
)
make_card(
    'v8-mobl58-clean.png',
    '03-panel-clean.png',
    'Clean State',
    'Aligned ticket MOBL-58 — green Supports verdict with source links',
)
make_card(
    'v8-gallery-rovo-full.png',
    '04-rovo-agent.png',
    'Rovo Agent',
    'Decision Archaeologist answering live in Rovo Chat with citations',
)
