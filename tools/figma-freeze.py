"""Freezes a built page at one screen width into a single self-contained HTML file,
for importing into Figma as editable layers.

    python tools/figma-freeze.py <page under dist, e.g. index.html> <width> <out.html>

Figma's importer does not run scripts or fetch files, and it does not know which screen
size is meant. So this resolves the responsive rules for the given width (media queries,
vw and svh units), inlines the stylesheet and embeds every picture.
"""
import base64, mimetypes, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, "dist")
page, W, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
H = {390: 844, 820: 1180}.get(W, 900)          # the screen height that svh / dvh stand for
here = os.path.dirname(os.path.join(DIST, page))


def media_matches(q):
    if "prefers-reduced-motion" in q: return True      # the still state is the one to draw
    ok = True
    for kind, px in re.findall(r"\((max|min)-width:\s*(\d+)px\)", q):
        ok &= W <= int(px) if kind == "max" else W >= int(px)
    return ok


def resolve_media(css):
    res, i = [], 0
    while True:
        m = re.search(r"@media([^{]+)\{", css[i:])
        if not m: res.append(css[i:]); break
        res.append(css[i:i + m.start()])
        j = i + m.end(); depth = 1; k = j
        while depth:
            depth += {"{": 1, "}": -1}.get(css[k], 0); k += 1
        if media_matches(m.group(1)): res.append(resolve_media(css[j:k - 1]))
        i = k
    return "".join(res)


def units(css):
    css = re.sub(r"(-?[\d.]+)vw", lambda m: f"{float(m.group(1)) * W / 100:.2f}px", css)
    css = re.sub(r"(-?[\d.]+)(?:svh|dvh|vh)", lambda m: f"{float(m.group(1)) * H / 100:.2f}px", css)
    return css


def data_uri(path):
    path = os.path.normpath(path)
    if not os.path.isfile(path): return ""
    mime = mimetypes.guess_type(path)[0] or "image/webp"
    with open(path, "rb") as f: return f"data:{mime};base64," + base64.b64encode(f.read()).decode()


local = lambda ref, base: data_uri(os.path.join(base, ref.split("?")[0]))
html = open(os.path.join(DIST, page), encoding="utf-8").read()
css_ref = re.search(r'<link rel="stylesheet" href="([^"]+site\.css)[^"]*">', html).group(1)
css_path = os.path.join(here, css_ref)
css = open(css_path, encoding="utf-8").read()
css = re.sub(r"@view-transition\{[^}]*\}", "", css)
css = units(resolve_media(css))
css = re.sub(r"url\((?!['\"]?data:)['\"]?([^)'\"]+)['\"]?\)", lambda m: f"url({local(m.group(1), os.path.dirname(css_path))})", css)
css += f"\nhtml,body{{width:{W}px;margin:0}}*{{animation:none!important;transition:none!important}}.site-head{{position:relative}}"

html = re.sub(r"<script\b(?![^>]*application/(?:ld\+)?json)[^>]*>.*?</script>", "", html, flags=re.S)
html = re.sub(r'<link rel="stylesheet" href="[^"]+site\.css[^"]*">', lambda m: "<style>\n" + css + "\n</style>", html)
# <picture>: keep the one source that fits this width
def picture(m):
    for media, src in re.findall(r'<source media="([^"]+)" srcset="([^"]+)">', m.group(0)):
        if media_matches(media): return re.sub(r'(<img[^>]*\ssrc=")[^"]+', lambda i: i.group(1) + src, re.sub(r"<source[^>]*>", "", m.group(0)))
    return re.sub(r"<source[^>]*>", "", m.group(0))
html = re.sub(r"<picture.*?</picture>", picture, html, flags=re.S)
html = re.sub(r'(<img[^>]*\ssrc=")(?!data:|https?:)([^"]+)"', lambda m: m.group(1) + local(m.group(2), here) + '"', html)
html = re.sub(r'style="([^"]*)url\((?!data:)([^)]+)\)', lambda m: f'style="{m.group(1)}url({local(m.group(2), here)})', html)
html = re.sub(r'\sloading="lazy"', "", html)
html = units(html) if "vw" in html.split("</style>")[-1] else html

with open(out, "w", encoding="utf-8", newline="\n") as f: f.write(html)
print(f"{out}  {os.path.getsize(out) / 1024:.0f} KB  ({W}px)")
