# Builds the website's images in docs/assets/ from their sources (needs Pillow: py -m pip install pillow).
# Usage: py tools/make_images.py   (run from the repo folder; safe to run again, it overwrites)
#
# Sources (on the owner's PC, not in this repo):
#   ART    the painted backgrounds + share picture (bg-ridge/forge/road/tavern slots, og.jpg)
#   CREST  the brand crest PNGs
#   CLIPS  1080p gameplay clips of our own five-druid team (stills are grabbed with ffmpeg)
# If a painting is missing, its slot is built from a blurred gameplay still instead, so the page
# never points at a missing file. Replace a painting later by running this again.
#
# Rules for stills: no login screen or account email, no chat lines with other players' names
# (crop them out), no Blizzard logos. Never use clip 12 (another player's nameplate).
import pathlib, subprocess, sys, tempfile
from PIL import Image, ImageFilter, ImageEnhance

ART = pathlib.Path("F:/Dev/ForeverMultibox/docs/studio/site-art/2026-12-19")
CREST = pathlib.Path("F:/Dev/ForeverMultibox/docs/studio/brand")
CLIPS = pathlib.Path("E:/PCTMoveData/Videos/FMB-scrub-2026-12-18/clips")
OUT = pathlib.Path("docs/assets")
LIMIT = 300 * 1024

def frame(clip, t, crop=(124, 48, 1796, 986)):
    """One frame of a clip, cropped inside the video's border (x0, y0, x1, y1 in the 1920x1080 frame)."""
    src = next(CLIPS.glob(clip + "_*.mp4"))
    tmp = pathlib.Path(tempfile.mkdtemp()) / "f.png"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", str(src), "-frames:v", "1", str(tmp)], check=True)
    return Image.open(tmp).convert("RGB").crop(crop)

def save(im, name, width, q, method=6):
    im = im.convert("RGB")
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    path = OUT / name
    path.parent.mkdir(parents=True, exist_ok=True)
    while True:
        if name.endswith(".jpg"):
            im.save(path, "JPEG", quality=q, optimize=True, progressive=True)
        else:
            im.save(path, "WEBP", quality=q, method=method)
        if path.stat().st_size <= 250 * 1024 or q <= 40:
            break
        q -= 5
    print(f"{name:32} {im.width}x{im.height}  {path.stat().st_size // 1024} KB  q{q}")

def blurred(im):
    im = im.filter(ImageFilter.GaussianBlur(14))
    return ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(.8)).enhance(.7)

# --- background slots: painting if present, else blurred gameplay ---
slots = {
    "bg-ridge": ("ridge.png", ("13", 3, (124, 48, 1796, 986))),
    "bg-forge": ("forge.png", ("15", 3, (124, 48, 1796, 986))),
    "bg-road": ("road.png", ("15", 8, (124, 48, 1796, 986))),
    "bg-tavern": ("tavern.png", ("20", 6, (960, 48, 1796, 520))),
}
for slot, (paint, (clip, t, crop)) in slots.items():
    p = ART / paint
    im = Image.open(p).convert("RGB") if p.exists() else blurred(frame(clip, t, crop))
    save(im, f"art/{slot}.webp", 1920, 74)
    save(im, f"art/{slot}-800.webp", 800, 68)

share = ART / "forever-multibox-share.png"
if share.exists():
    save(Image.open(share).convert("RGB").resize((1200, 630), Image.LANCZOS), "art/og.jpg", 1200, 82)

# --- crest ---
crest = Image.open(CREST / "crest-384.png").convert("RGBA")
for size in (384, 192):
    c = crest.resize((size, size), Image.LANCZOS)
    c.save(OUT / f"img/crest-{size}.webp", "WEBP", quality=82, method=6)
    print(f"img/crest-{size}.webp  {(OUT / f'img/crest-{size}.webp').stat().st_size // 1024} KB")

# --- proof still: our own five windows (leader on top, four followers below) ---
five = frame("13", 3)
save(five, "img/five-windows.webp", 1200, 72)
save(five, "img/five-windows-720.webp", 720, 70)

# --- gallery (all five windows, or the leader's window cropped right of its chat box) ---
gallery = {
    "g-wrath": ("09", 6, (124, 48, 1796, 986)),
    "g-dusk": ("15", 6, (124, 48, 1796, 986)),
    "g-target": ("10", 6, (124, 48, 1796, 986)),
    "g-trainer": ("20", 6, (124, 48, 1796, 986)),
    "g-ding": ("01", 6, (124 + 330, 48, 1796, 48 + 627)),
    "g-ghosts": ("04", 6, (124 + 330, 48, 1796, 48 + 627)),
}
for name, (clip, t, crop) in gallery.items():
    save(frame(clip, t, crop), f"img/{name}.webp", 960, 66)
    save(frame(clip, t, crop), f"img/{name}-480.webp", 480, 64)

# --- guide figure: leader + one follower (clip 09 at 6 s) ---
save(frame("09", 6, (124, 48, 1796, 675)), "img/leader-window.webp", 960, 68)
save(frame("09", 6, (124, 675, 540, 986)), "img/follower-window.webp", 480, 70)
# home page story: the other three followers from the same frame (follower 1 is follower-window.webp)
for n, x0 in ((2, 542), (3, 961), (4, 1380)):
    save(frame("09", 6, (x0, 675, x0 + 416, 986)), f"img/follower-{n}.webp", 480, 70)

big = [p for p in OUT.rglob("*") if p.is_file() and p.stat().st_size > LIMIT]
if big:
    sys.exit("Over 300 KB: " + ", ".join(str(p) for p in big))
