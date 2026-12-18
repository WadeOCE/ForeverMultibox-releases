# Checks the website in docs/: local links (href, src, srcset, CSS url()) and #anchors exist, HTML tags are
# balanced, videos.json and every JSON-LD block parse, the FAQ JSON-LD matches the visible text, no file in
# docs/assets is over 300 KB, and everything the home page can load from this site adds up to under 2.5 MB.
# Usage: py tools/check_site.py docs
import json, re, sys, pathlib, subprocess
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote

ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "docs")
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
errors = []

class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.ids, self.links, self.ld, self._ld = [], set(), [], [], None
        self.canon = None
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            if a["id"] in self.ids: errors.append(f"{self.name}: duplicate id {a['id']}")
            self.ids.add(a["id"])
        for k in ("href", "src"):
            if a.get(k) is not None: self.links.append((tag, a[k]))
        for k in ("srcset", "imagesrcset"):
            if a.get(k):
                for part in a[k].split(","):
                    if part.strip(): self.links.append((tag, part.strip().split()[0]))
        if tag == "link" and a.get("rel") == "canonical": self.canon = a.get("href")
        if tag == "script" and a.get("type") == "application/ld+json": self._ld = ""
        if tag not in VOID: self.stack.append((tag, self.getpos()))
    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID: self.stack.pop()
    def handle_endtag(self, tag):
        if tag in VOID: return
        if not self.stack or self.stack[-1][0] != tag:
            errors.append(f"{self.name}: unexpected </{tag}> at line {self.getpos()[0]} (open: {self.stack[-1] if self.stack else None})")
            if any(t == tag for t, _ in self.stack):
                while self.stack and self.stack[-1][0] != tag: self.stack.pop()
                self.stack.pop()
            return
        self.stack.pop()
        if tag == "script" and self._ld is not None:
            self.ld.append(self._ld); self._ld = None
    def handle_data(self, d):
        if self._ld is not None: self._ld += d

pages = {}
for f in sorted(ROOT.glob("*.html")):
    p = Page(); p.name = f.name
    text = f.read_text(encoding="utf-8")
    if not text.startswith("<!DOCTYPE html>"): errors.append(f"{f.name}: no doctype")
    p.feed(text); p.close()
    if p.stack: errors.append(f"{f.name}: unclosed tags {p.stack}")
    for blk in p.ld:
        try: json.loads(blk)
        except Exception as e: errors.append(f"{f.name}: JSON-LD does not parse: {e}")
    if not p.canon: errors.append(f"{f.name}: no canonical")
    for meta in ("<title>", 'name="description"', 'property="og:title"', 'property="og:image"', 'name="twitter:card"'):
        if meta not in text: errors.append(f"{f.name}: missing {meta}")
    if 'content="noindex"' in text: errors.append(f"{f.name}: still noindex")
    pages[f.name] = p

for name, p in pages.items():
    for tag, url in p.links:
        u = urlsplit(url)
        if u.scheme in ("http", "https", "mailto"): continue
        if url == "" : errors.append(f"{name}: empty link on <{tag}>"); continue
        target = unquote(u.path) or name
        if target in (".", "./") or target.endswith("/"): target = target.rstrip("./") + "/index.html" if target.rstrip("./") else "index.html"
        if not (ROOT / target).exists(): errors.append(f"{name}: missing file {target}"); continue
        if u.fragment:
            tp = pages.get(target)
            if tp is None or u.fragment not in tp.ids: errors.append(f"{name}: missing anchor {target}#{u.fragment}")

# CSS: every local url() must exist
css_refs = {}
for css in ROOT.rglob("*.css"):
    refs = []
    for u in re.findall(r"url\(\s*['\"]?([^'\")]+)", re.sub(r"url\(\"data:[^\"]*\"\)", "", css.read_text(encoding="utf-8"))):
        if u.startswith(("data:", "http:", "https:", "#")): continue
        t = (css.parent / u).resolve()
        if not t.exists(): errors.append(f"{css.relative_to(ROOT)}: missing file {u}")
        else: refs.append(t)
    css_refs[css.resolve()] = refs

# sizes: each asset under 300 KB (a muted gameplay loop, .mp4/.webm, under 1.6 MB); the home page
# (HTML + everything local it can load, every srcset size counted, videos apart) under 2.5 MB
VIDEO = (".mp4", ".webm")
for f in (ROOT / "assets").rglob("*"):
    lim = 1600 if f.suffix in VIDEO else 300
    if f.is_file() and f.stat().st_size > lim * 1024:
        errors.append(f"{f.relative_to(ROOT)}: {f.stat().st_size // 1024} KB, over the {lim} KB limit")
videos_kb = 0
home = pages.get("index.html")
if home:
    files = {(ROOT / "index.html").resolve()}
    for tag, url in home.links:
        u = urlsplit(url)
        if u.scheme or not u.path or u.path.endswith(".html"): continue
        t = (ROOT / unquote(u.path)).resolve()
        if t.exists():
            if t.suffix in VIDEO: videos_kb += t.stat().st_size // 1024; continue
            files.add(t)
            files.update(css_refs.get(t, []))
    if (ROOT / "videos.json").exists(): files.add((ROOT / "videos.json").resolve())
    total = sum(f.stat().st_size for f in files)
    if total > 2.5 * 1024 * 1024: errors.append(f"index.html: home page loads {total // 1024} KB, over 2.5 MB")
    home_kb = total // 1024

try:
    v = json.loads((ROOT / "videos.json").read_text(encoding="utf-8"))
    seen = set()
    for i, x in enumerate(v["videos"]):
        if not re.fullmatch(r"[A-Za-z0-9_-]{11}", x.get("id", "")): errors.append(f"videos.json: bad id at {i}")
        if x["id"] in seen: errors.append(f"videos.json: duplicate {x['id']}")
        seen.add(x["id"])
        if x.get("kind") not in ("short", "long"): errors.append(f"videos.json: bad kind at {i}")
        if not x.get("title"): errors.append(f"videos.json: no title at {i}")
except Exception as e:
    errors.append(f"videos.json: {e}")

for xml in ("sitemap.xml",):
    import xml.dom.minidom as md
    try:
        doc = md.parse(str(ROOT / xml))
        for loc in doc.getElementsByTagName("loc"):
            path = loc.firstChild.data.split("/", 3)[-1]
            path = path.split("/", 1)[1] if path.startswith("ForeverMultibox-releases") else path
            if path and not (ROOT / path).exists(): errors.append(f"sitemap.xml: {path} not found")
    except Exception as e:
        errors.append(f"{xml}: {e}")

# FAQ JSON-LD must equal what tools/faq_jsonld.py would build from the visible text
faq = ROOT / "faq.html"
if faq.exists():
    import importlib.util, tempfile, shutil
    tmp = pathlib.Path(tempfile.mkdtemp()) / "faq.html"
    shutil.copy(faq, tmp)
    subprocess.run([sys.executable, str(pathlib.Path(__file__).with_name("faq_jsonld.py")), str(tmp)], check=True, capture_output=True)
    if tmp.read_text(encoding="utf-8") != faq.read_text(encoding="utf-8"):
        errors.append("faq.html: FAQ JSON-LD is out of date; run py tools/faq_jsonld.py docs/faq.html")

print("\n".join(errors) if errors else f"OK: {len(pages)} pages, links, anchors, JSON and JSON-LD checked; home page {home_kb} KB from this site (every image size counted) + {videos_kb} KB of loop video (plays only on screen)")
sys.exit(1 if errors else 0)
