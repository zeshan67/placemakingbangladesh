"""Builds the Placemaking Bangladesh website into dist/.

    python build.py

Content lives in content/*.json, page layouts in templates/*.html, and styles, scripts
and images in src/. Nothing but Python's standard library is needed. GitHub runs this
same script on every push (see .github/workflows/deploy.yml).
"""
import html, json, os, re, shutil, time

ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(ROOT, "dist")
read = lambda *p: open(os.path.join(ROOT, *p), encoding="utf-8").read()
data = lambda name: json.loads(read("content", name + ".json"))
esc = lambda s: html.escape(str(s), quote=True)

site, stories, posts, people = data("site"), data("stories"), data("posts"), data("people")
projects = sorted(data("projects"), key=lambda p: p.get("ended", ""), reverse=True)   # latest first

# slug, template, menu label, title, description
PAGES = [
    ("", "home", "Home", "Placemaking Bangladesh · Public space, shaped by its people",
     "A growing network of Bangladeshi individuals working for public spaces that are inclusive, accessible and alive with possibilities, for everyone."),
    ("stories", "stories", "Stories", "Stories · Placemaking Bangladesh",
     "Films and conversations from Placemaking Bangladesh: rickshaws, schools, displacement and what makes placemaking in South Asia its own."),
    ("projects", "projects", "Projects", "Projects · Placemaking Bangladesh",
     "Outreach campaigns that brought a younger audience to placemaking: Stories on Three Wheels, The Healing Space and a public talk on urban placemaking."),
    ("blog", "blog", "Blog", "Blog · Placemaking Bangladesh",
     "Essays on placemaking in Bangladesh: vernacular architecture, local craft, tea stalls, ghats and the future of public life."),
    ("about-us", "about", "About Us", "About Us · Placemaking Bangladesh",
     "Placemaking Bangladesh is a collective movement carried forward by the people who shape space through daily life. Meet the initiators, advisors and advocates."),
    ("get-involved", "get-involved", None, "Get Involved · Placemaking Bangladesh",
     "Join Placemaking Bangladesh as a student, researcher, artist, architect, tea stall regular or curious passerby, or write to the team about a collaboration."),
]

ICON_PREV = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 3 5 9l6 6"/></svg>'
ICON_NEXT = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 3 6 6-6 6"/></svg>'
ICON_PLAY = '<svg width="18" height="18" viewBox="0 0 18 18" fill="#FBF7F0" aria-hidden="true"><path d="M5 2.5v13l11-6.5z"/></svg>'


def video_id(url):
    m = re.search(r"(?:youtu\.be/|[?&]v=|/shorts/|/embed/|/live/)([A-Za-z0-9_-]{11})", url)
    if not m: raise SystemExit(f"content/stories.json: not a YouTube link: {url}")
    return m.group(1)


def story(s, level="h3", eager=False):
    vid, short = video_id(s["url"]), "/shorts/" in s["url"]
    return f"""<article class="story">
  <button class="play" data-video="{vid}" aria-label="Play: {esc(s['heading'])}">
    <img src="https://i.ytimg.com/vi/{vid}/hqdefault.jpg" alt="" width="480" height="360" loading="{'eager' if eager else 'lazy'}">
    {'<span class="kind">Short</span>' if short else ''}<span class="disc">{ICON_PLAY}</span>
  </button>
  <{level}>{esc(s['heading'])}</{level}>
  <p>{esc(s['excerpt'])}</p>
</article>"""


def person(p, root):
    links = "".join(f'<a href="{esc(u)}" target="_blank" rel="noopener">{esc(t)}</a>' for t, u in p["links"])
    return f"""<article class="person">
  <div class="face"><img src="{root}img/{p['image']}" alt="Portrait of {esc(p['name'])}" width="520" height="520" loading="lazy"></div>
  <h3>{esc(p['name'])}</h3>
  <p>{esc(p['role'])}</p>
  <p class="study">{esc(p['study'])}</p>
  <div class="links">{links}</div>
</article>"""


def post(p, root, feature=False):
    cls, level = ("post feature", "h2") if feature else ("post", "h3")
    return f"""<article class="{cls}">
  <a class="thumb" href="{esc(p['url'])}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img src="{root}img/{p['image']}" alt="{esc(p['alt'])}" width="1000" height="750" loading="{'eager' if feature else 'lazy'}"></a>
  <div class="post-copy">
    <{level}><a href="{esc(p['url'])}" target="_blank" rel="noopener">{esc(p['title'])}</a></{level}>
    <p class="by">{esc(p['author'])} · {esc(p['date'])}</p>
    <p>{esc(p['excerpt'])}</p>
    <a class="arrow-link" href="{esc(p['url'])}" target="_blank" rel="noopener">Read the essay<span class="sr">: {esc(p['title'])}</span></a>
  </div>
</article>"""


def partner(p, root):
    inner = f"""<span class="logo"><img src="{root}img/{p['image']}" alt="" width="400" height="400" loading="lazy"></span>
  <span class="partner-text"><strong>{esc(p['name'])}</strong><span>{esc(p['role'])}</span></span>"""
    if p["url"]:
        return f'<a class="partner" href="{esc(p["url"])}" target="_blank" rel="noopener">{inner}</a>'
    return f'<div class="partner">{inner}</div>'


ICON_DOWN = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.5 4.5 3.5 3.5 3.5-3.5"/></svg>'


def project_card(p, root, level="h2", poster=False):
    pic = (f'<span class="shot poster"><img src="{root}img/{p["poster"][0]}" alt="" width="{p["poster"][2]}" height="{p["poster"][3]}" loading="lazy"></span>'
           if poster and p.get("poster") else
           f'<span class="shot"><img src="{root}img/{p["hero"]}" alt="" width="2000" height="1334" loading="lazy"></span>')
    return f"""<a class="project-card" href="{root}projects/{p['id']}/">
  {pic}
  <span class="project-card-text">
    <span class="when">{esc(p['year'])}</span>
    <{level}>{esc(p['name'])}</{level}>
    <span class="ask">{esc(p['question'])}</span>
    <span class="sum">{esc(p['summary'])}</span>
  </span>
</a>"""


def project_body(p, root):
    """The sections of one project page, in reading order. A project only gets the
    sections it has content for."""
    out = []
    img = lambda f, alt, w=960, h=640: f'<img src="{root}img/{f}" alt="{esc(alt)}" width="{w}" height="{h}" loading="lazy">'

    if p.get("numbers"):
        out.append('<section class="p-numbers deep"><div class="wrap"><dl>' + "".join(
            f'<div><dt data-count>{esc(n)}</dt><dd>{esc(t)}</dd></div>' for n, t in p["numbers"]) + '</dl></div></section>')

    poster = f'<div class="p-poster">{img(*p["poster"])}</div>' if p.get("poster") else ""
    out.append(f'<section class="p-why"><div class="wrap grid"><div class="p-why-head"><h2>{esc(p["why_heading"])}</h2>{poster}</div><div class="p-why-text">'
               + f'<p class="lede">{esc(p["why"][0])}</p>' + "".join(f"<p>{esc(t)}</p>" for t in p["why"][1:]) + '</div></div></section>')

    if p.get("route"):
        out.append(f'<section class="p-route sand"><div class="wrap"><h2>{esc(p["route_heading"])}</h2><ol class="route">' + "".join(
            f'<li><b>{esc(a)}</b><span>{esc(b)}</span></li>' for a, b in p["route"]) + '</ol></div></section>')

    if p.get("lenses"):
        out.append(f'<section class="p-lenses sand"><div class="wrap"><h2>{esc(p.get("lenses_heading", "Three ways a place can heal"))}</h2><div class="lenses">' + "".join(
            f'<div><h3>{esc(a)}</h3><p>{esc(b)}</p></div>' for a, b in p["lenses"]) + '</div></div></section>')

    if p.get("recording") or p.get("recording_note"):
        if p.get("recording"):
            vid = video_id(p["recording"])
            inner = f'<button class="play" data-video="{vid}" aria-label="Play: {esc(p["name"])}"><img src="https://i.ytimg.com/vi/{vid}/hqdefault.jpg" alt="" width="480" height="360" loading="lazy"><span class="disc">{ICON_PLAY}</span></button>'
        else:
            inner = f'<p class="soon">{esc(p["recording_note"])}</p>'
        out.append(f'<section class="p-recording deep"><div class="wrap"><h2>Watch the talk</h2>{inner}</div></section>')

    if p.get("works"):
        cards = "".join(f'<figure class="work">{img(w["image"], w["title"] + " by " + w["by"], 960, 1358)}<figcaption><b>{esc(w["title"])}</b><span>{esc(w["by"])}</span><i>{esc(w["note"])}</i></figcaption></figure>' for w in p["works"])
        out.append(f'<section class="p-works"><div class="wrap p-works-head"><div><h2>{esc(p["work_heading"])}</h2><p>{esc(p["work_intro"])}</p></div>'
                   f'<div class="rail-nav dark"><button data-rail-prev aria-label="Earlier works">{ICON_PREV}</button><button data-rail-next aria-label="More works">{ICON_NEXT}</button></div></div>'
                   f'<div class="rail works-rail" data-rail tabindex="0" aria-label="Works">{cards}</div>'
                   f'<div class="wrap"><div class="rail-bar dark" aria-hidden="true"><i data-rail-bar></i></div>'
                   f'<a class="arrow-link" href="{esc(p["record"][1])}" target="_blank" rel="noopener">{esc(p["record"][0])}</a></div></section>')

    if p.get("highlight"):
        h = p["highlight"]
        out.append(f'<section class="p-highlight"><div class="wrap grid"><div class="p-highlight-art">{img(h["image"], h["alt"], 900, 1100)}</div>'
                   f'<div class="p-highlight-text"><h2>{esc(h["heading"])}</h2><p class="lede">{esc(h["text"][0])}</p>'
                   + "".join(f"<p>{esc(t)}</p>" for t in h["text"][1:]) + f'<p class="by">{esc(h["by"])}</p></div></div></section>')

    if p.get("photos"):
        shots = "".join(f'<div class="shot">{img(f, alt)}</div>' for f, alt in p["photos"])
        text = f'<p>{esc(p["room_text"])}</p>' if p.get("room_text") else ""
        out.append(f'<section class="p-room sand"><div class="wrap"><h2>{esc(p["room_heading"])}</h2>{text}<div class="room">{shots}</div></div></section>')

    def expert(e):
        face = f'<span class="face">{img(e["image"], "Portrait of " + e["name"], 400, 400)}</span>' if e.get("image") else ""
        name = f'<a href="{esc(e["url"])}" target="_blank" rel="noopener">{esc(e["name"])}</a>' if e.get("url") else esc(e["name"])
        about = f'<span class="about">{esc(e["about"])}</span>' if e.get("about") else ""
        return f'<li>{face}<b>{name}</b><span class="role">{esc(e["role"])}</span><span class="place">{esc(e["place"])}</span>{about}</li>'
    intro = f'<p>{esc(p["experts_intro"])}</p>' if p.get("experts_intro") else ""
    kind = " faces" if p["experts"][0].get("image") else ""
    out.append(f'<section class="p-experts"><div class="wrap grid"><div class="p-experts-head"><h2>{esc(p["experts_heading"])}</h2>{intro}</div><ul class="experts{kind}">' + "".join(expert(e) for e in p["experts"]) + '</ul></div></section>')

    if p.get("voices_lead"):
        lead = "".join(f'<li{" class=chief" if tag else ""}>{("<i>" + esc(tag) + "</i>") if tag else ""}<b>{esc(n)}</b>' + "".join(f"<span>{esc(line)}</span>" for line in r) + "</li>" for n, r, tag in p["voices_lead"])
        rest = "".join(f"<li><b>{esc(a)}</b><span>{esc(b)}</span></li>" for a, b in p.get("voices", []))
        out.append(f'<section class="p-voices sand"><div class="wrap"><h2>{esc(p["voices_heading"])}</h2><ol class="voices-lead">{lead}</ol>'
                   f'<h3 class="voices-more">{esc(p["voices_more_heading"])}</h3><ul class="voices-rest">{rest}</ul></div></section>')

    if not p.get("works"):
        out.append(f'<section class="p-record"><div class="wrap"><a class="arrow-link" href="{esc(p["record"][1])}" target="_blank" rel="noopener">{esc(p["record"][0])}</a></div></section>')
    return "\n".join(out)


def fill(template, values):
    def sub(m):
        key = m.group(1)
        if key not in values: raise SystemExit(f"Unknown placeholder {{{{{key}}}}}")
        return str(values[key])
    return re.sub(r"\{\{(\w+)\}\}", sub, template)


def render(slug, template, title, description, root, is_404=False, extra=None):
    places = site["places"]
    current = ' aria-current="page"'
    def nav_item(s, label):
        here = current if (s == slug or (s == "projects" and slug.startswith("projects/"))) and not is_404 else ""
        link = f'<a href="{root}{s + "/" if s else ""}"{here}>{label}</a>'
        if s != "projects": return link
        subs = "".join(f'<a href="{root}projects/{p["id"]}/"{current if slug == "projects/" + p["id"] else ""}>{esc(p["name"])}</a>' for p in projects)
        return (f'<div class="nav-group">{link}<button class="nav-more" aria-expanded="false" aria-controls="nav-projects" aria-label="Show projects">{ICON_DOWN}</button>'
                f'<div class="nav-sub" id="nav-projects">{subs}</div></div>')
    nav = "".join(nav_item(s, label) for s, _, label, _, _ in PAGES if label)
    foot_nav = "".join(f'<a href="{root}{s + "/" if s else ""}">{label}</a>' for s, _, label, _, _ in PAGES if label)
    common = {
        "root": root, "slug": (slug or "home").replace("/", " page-"), "title": esc(title), "description": esc(description),
        "site_url": site["url"], "canonical": f'{site["url"]}/{slug + "/" if slug else ""}',
        "email": site["email"], "address": esc(site["address"]), "form": site["form"],
        "more_videos": site["more_videos"], "version": VERSION, "nav": nav, "foot_nav": foot_nav,
        "social": "".join(f'<a href="{esc(u)}" target="_blank" rel="noopener">{esc(t)}</a>' for t, u in site["social"]),
        "same_as": ",".join(json.dumps(u) for _, u in site["social"]),
        "icon_prev": ICON_PREV, "icon_next": ICON_NEXT,
        "head_extra": '<link href="https://fonts.googleapis.com/css2?family=Anek+Bangla:wght@700&display=swap" rel="stylesheet">' if template == "home" else "",
    }
    page = {
        "place_first": esc(places[0][0]), "place_first_gloss": esc(places[0][1]),
        "place_sentence": "A place can be " + ", ".join(esc(g) for _, g in places[:-1]) + " or " + esc(places[-1][1]) + ".",
        "places_json": json.dumps(places, ensure_ascii=False),
        "place_count": len(places),
        "place_ticks": "".join(f'<button type="button" data-place-i="{i}" aria-label="{esc(g)}" title="{esc(g)}"{" aria-current=\'true\'" if i == 0 else ""}></button>' for i, (_, g) in enumerate(places)),
        "stories_rail": "\n".join(story(s, eager=i < 3) for i, s in enumerate(stories[:6])),
        "stories_feature": story(stories[0], "h2", eager=True) if stories else "",
        "stories_grid": "\n".join(story(s) for s in stories[1:]),
        "partners": "\n".join(partner(p, root) for p in site["partners"]),
        "post_feature": post(posts[0], root, True) if posts else "",
        "posts": "\n".join(post(p, root) for p in posts[1:]),
        "initiators": "\n".join(person(p, root) for p in people["initiators"]),
        "advisors": "\n".join(person(p, root) for p in people["advisors"]),
        "advocates": "\n".join(f"<li><b>{esc(n)}</b><span>{esc(r)}</span></li>" for n, r in people["advocates"]),
        "project_cards": "\n".join(project_card(p, root) for p in projects),
        "project_cards_home": "\n".join(project_card(p, root, "h3", poster=True) for p in projects),
        **(extra or {}),
    }
    content = fill(read("templates", template + ".html"), {**common, **page})
    return fill(read("templates", "base.html"), {**common, "content": content})


def write(rel, text):
    path = os.path.join(DIST, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f: f.write(text)


VERSION = time.strftime("%Y%m%d%H%M")
# Written over the previous build in place: a running preview server or a syncing
# folder can hold dist/ open, which makes deleting it first fail on Windows.
shutil.copytree(os.path.join(ROOT, "src"), DIST, dirs_exist_ok=True)

for slug, template, _, title, description in PAGES:
    write(os.path.join(slug, "index.html"), render(slug, template, title, description, "../" if slug else ""))

# One page per project, from content/projects.json.
for i, p in enumerate(projects):
    nxt = projects[(i + 1) % len(projects)]
    write(os.path.join("projects", p["id"], "index.html"), render(
        "projects/" + p["id"], "project", p["name"] + " · Placemaking Bangladesh", p["summary"], "../../", extra={
            "p_name": esc(p["name"]), "p_question": esc(p["question"]), "p_summary": esc(p["summary"]),
            "p_hero": p["hero"], "p_hero_alt": esc(p["hero_alt"]),
            "p_facts": "".join(f"<div><dt>{esc(a)}</dt><dd>{esc(b)}</dd></div>" for a, b in p["facts"]),
            "p_body": project_body(p, "../../"),
            "p_next_name": esc(nxt["name"]), "p_next_question": esc(nxt["question"]), "p_next_href": "../" + nxt["id"] + "/",
            "p_next_img": nxt["hero"],
        }))

# GitHub Pages serves 404.html for any missing address, at any depth, so it uses absolute links.
write("404.html", render("404", "404", "Page not found · Placemaking Bangladesh", "This page has moved or never existed.", "/", True))

# The old Google Sites home address was /home; send it to the new home page.
write(os.path.join("home", "index.html"),
      f'<!doctype html><meta charset="utf-8"><title>Placemaking Bangladesh</title><link rel="canonical" href="{site["url"]}/"><meta http-equiv="refresh" content="0; url=../"><a href="../">Placemaking Bangladesh</a>')

today = time.strftime("%Y-%m-%d")
write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(
    f'  <url><loc>{site["url"]}/{s + "/" if s else ""}</loc><lastmod>{today}</lastmod></url>\n' for s in [x[0] for x in PAGES] + ["projects/" + p["id"] for p in projects]) + "</urlset>\n")
write("robots.txt", f'User-agent: *\nAllow: /\nSitemap: {site["url"]}/sitemap.xml\n')
write(".nojekyll", "")
if os.path.exists(os.path.join(ROOT, "CNAME")): shutil.copy(os.path.join(ROOT, "CNAME"), DIST)

print(f"Built {len(PAGES) + len(projects)} pages, {len(stories)} stories, {len(posts)} posts into dist/")
