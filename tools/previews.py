"""Link previews for shared Race Hub pages (WhatsApp, iMessage, X...).

Apps that show a preview read the page's HTML without running its scripts, so each
published athlete gets a real page at docs/<slug>/index.html (the fan page with its own
title, description and picture) and a 1200x630 picture at docs/<slug>/og.jpg:
the athlete's photo, their logo and "<FIRST> RACE HUB".

  python3 tools/previews.py           build pages for every published athlete (GitHub Action)
  python3 tools/previews.py refresh   re-copy the fan page into the existing pages (after port_fan.py)
"""
import hashlib, html, io, json, os, pathlib, re, shutil, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
SITE = os.environ.get("RNX_SITE", "https://louisdeletraz.app").rstrip("/")
MARK_A, MARK_B = "<!--rnx-og-->", "<!--/rnx-og-->"
ACCENT = (255, 90, 31)
W, H = 1200, 630


def name_h1(first, last, team):
    """the page title, same layout as the page (rnxNameHtml): small label, first name, surname; teams: label + name"""
    e = html.escape
    if team:
        return f'<span class="nm-t team"><span class="nm-k">Team</span><span class="nm-l">{e(first)}</span></span>'
    if not last:
        w = first.split()
        first, last = (" ".join(w[:-1]), w[-1]) if len(w) > 1 else ("", first)
    f = f'<span class="nm-f">{e(first)}</span>' if first else ""
    return f'<span class="nm-t"><span class="nm-k">Race Hub</span>{f}<span class="nm-l">{e(last)}</span></span>'


def page_with(meta, first="", team=False, last=""):
    """the fan page (404.html) with this athlete's title and preview tags"""
    s = (DOCS / "404.html").read_text(encoding="utf-8")
    s = re.sub(r"<title>.*?</title>\n?", "", s, count=1)
    # the athlete's own name in the title from the first moment (no other name while the page loads)
    h1 = name_h1(first, last, team) if first or last else ""
    s = s.replace('<h1 data-i18n-html="title"></h1>', f'<h1 data-i18n-html="title"{" class=\"team-title\"" if team else ""}>{h1}</h1>', 1)
    return s.replace('<base href="/">', '<base href="/">\n' + MARK_A + "\n" + meta + "\n" + MARK_B, 1)


def pages():
    for d in DOCS.iterdir():
        f = d / "index.html"
        if d.is_dir() and f.exists() and MARK_A in f.read_text(encoding="utf-8"):
            yield d, f


def refresh():
    n = 0
    for d, f in pages():
        s = f.read_text(encoding="utf-8")
        meta = s[s.index(MARK_A) + len(MARK_A):s.index(MARK_B)].strip()
        # the name parts, saved with the preview tags (older pages: the title)
        nm = re.search(r'<meta name="rnx:name" content="([^"]*)">', meta)
        if nm:
            first, last, kind = (html.unescape(nm.group(1)).split("|") + ["", "", ""])[:3]
            new = page_with(meta, first, kind == "team", last)
        else:
            m = re.search(r"<title>(.*?)(?: · Race Hub| Race Hub)?</title>", meta)
            new = page_with(meta, html.unescape(m.group(1)) if m else "")
        if new != s:
            f.write_text(new, encoding="utf-8"); n += 1
    print("previews refreshed:", n)


# ---------- picture ----------
def font(kind, size):
    from PIL import ImageFont
    names = {"bold": ["BarlowCondensed-Bold.ttf", "LiberationSansNarrow-Bold.ttf", "DejaVuSansCondensed-Bold.ttf"],
             "med": ["BarlowCondensed-Medium.ttf", "LiberationSansNarrow-Regular.ttf", "DejaVuSansCondensed.ttf"]}[kind]
    dirs = [os.environ.get("RNX_FONTS", "/tmp/fonts"), str(ROOT / "tools" / "fonts"), "/usr/share/fonts/truetype/liberation", "/usr/share/fonts/truetype/dejavu"]
    for n in names:
        for d in dirs:
            p = os.path.join(d, n)
            if os.path.exists(p):
                return ImageFont.truetype(p, size)
    return ImageFont.load_default(size)


def brand_font(size):
    """whatsthelink's own letters (Space Grotesk bold); falls back to the condensed font"""
    from PIL import ImageFont
    for d in [os.environ.get("RNX_FONTS", "/tmp/fonts"), str(ROOT / "tools" / "fonts")]:
        p = os.path.join(d, "SpaceGrotesk.ttf")
        if os.path.exists(p):
            f = ImageFont.truetype(p, size)
            try:
                f.set_variation_by_axes([700])
            except Exception:
                pass
            return f
    return font("bold", size)


def brand_mark(d, right, base, size=30):
    """small whats[the]link, bottom right: the only place the brand shows on a shared picture"""
    fb, fm = brand_font(size), brand_font(size)
    try:
        fm.set_variation_by_axes([400])
    except Exception:
        pass
    parts = [("whats", fb, (233, 233, 230)), ("[", fm, ACCENT), ("the", fb, ACCENT), ("]", fm, ACCENT), ("link", fb, (233, 233, 230))]   # logo C
    tight = -round(size * 0.035)
    w = sum(d.textlength(t, font=f) for t, f, _ in parts) + tight * (len(parts) - 1)
    x = right - w
    for t, f, c in parts:
        d.text((x, base), t, font=f, fill=c, anchor="ls")
        x += d.textlength(t, font=f) + tight


def icons():
    """the app icon (small logo D): whats / [the] / link on black, [the] in orange. Written to docs/img/."""
    from PIL import Image, ImageDraw
    S = 1024
    fs = round(S * .25)
    fb, fr = brand_font(fs), brand_font(fs)
    try:
        fr.set_variation_by_axes([400])
    except Exception:
        pass
    ink = (244, 244, 242)
    lines = [[("whats", fb, ink)], [("[", fr, ACCENT), ("the", fb, ACCENT), ("]", fr, ACCENT)], [("link", fb, ink)]]
    track = -0.05 * fs
    def run(d, x, y, parts, draw=True):
        for t, f, c in parts:
            for ch in t:
                if draw:
                    d.text((x, y), ch, font=f, fill=c, anchor="ls")
                x += d.textlength(ch, font=f) + track
        return x - track
    pitch = round(fs * .89)
    probe = ImageDraw.Draw(Image.new("RGB", (8, 8)))
    width = max(run(probe, 0, 0, l, False) for l in lines)
    asc = fs * .70   # x/cap height above the first baseline (Space Grotesk), descender of "link" none
    block_h = asc + pitch * 2
    x0, y0 = (S - width) / 2, (S - block_h) / 2 + asc
    def make(rounded):
        img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        if rounded:
            d.rounded_rectangle((0, 0, S - 1, S - 1), radius=round(S * .225), fill=(11, 12, 15, 255))
        else:
            d.rectangle((0, 0, S, S), fill=(11, 12, 15, 255))
        for i, l in enumerate(lines):
            run(d, x0, y0 + i * pitch, l)
        return img
    out = DOCS / "img"
    out.mkdir(exist_ok=True)
    full, round_ = make(False), make(True)
    for name, img, size in [("icon-512.png", full, 512), ("icon-192.png", round_, 192), ("apple-touch-icon.png", full.convert("RGB"), 180), ("favicon-32.png", round_, 32)]:
        b = io.BytesIO()
        img.resize((size, size), Image.LANCZOS).save(b, "PNG", optimize=True)
        f = out / name
        if not f.exists() or f.read_bytes() != b.getvalue():
            f.write_bytes(b.getvalue())


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "racenxt-previews"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def picture(p, season):
    from PIL import Image, ImageDraw
    img = Image.new("RGB", (W, H), (13, 14, 17))
    photo = p.get("hero_url") or p.get("photo_url")
    if photo:
        try:
            ph = Image.open(io.BytesIO(fetch(photo))).convert("RGB")
            pos = p.get("photo_pos") or {}
            x, y, z = float(pos.get("x", 50)), float(pos.get("y", 35)), float(pos.get("z", 1) or 1)
            # same framing as the page: cover, focal point x/y %, zoom z around that point
            k = max(W / ph.width, H / ph.height)
            sw, sh = ph.width * k, ph.height * k
            left, top = (W - sw) * x / 100, (H - sh) * y / 100
            ox, oy = W * x / 100, H * y / 100
            left, top, sw, sh = ox + (left - ox) * z, oy + (top - oy) * z, sw * z, sh * z
            ph = ph.resize((max(1, round(sw)), max(1, round(sh))), Image.LANCZOS)
            img.paste(ph, (round(left), round(top)))
        except Exception as e:
            print("photo skipped for", p["slug"], e)
    # dark fade on the left and bottom so the title reads on any photo
    shade = Image.new("L", (W, H))
    px = shade.load()
    for i in range(W):
        a = max(0.0, 1 - i / (W * 0.68)) ** 1.4 * 235
        for j in range(H):
            b = max(0.0, (j - H * 0.55) / (H * 0.45)) * 150
            px[i, j] = int(min(245, a + b))
    img = Image.composite(Image.new("RGB", (W, H), (11, 12, 15)), img, shade)
    d = ImageDraw.Draw(img)
    # logo, top left
    if p.get("logo_url"):
        try:
            lg = Image.open(io.BytesIO(fetch(p["logo_url"]))).convert("RGBA")
            lg.thumbnail((280, 110), Image.LANCZOS)
            img.paste(lg, (64, 56), lg)
        except Exception as e:
            print("logo skipped for", p["slug"], e)
    # same layout as the page: small orange label, first name, surname in bold (teams: label + name on up to 2 lines)
    team = p.get("kind") == "team"
    label = "TEAM" if team else "RACE HUB"
    if team:
        w = (p.get("display_name") or "").upper().split()
        lines = [" ".join(w)]
        size = 130
        while size > 56 and d.textlength(lines[0], font=font("bold", size)) > 720:
            size -= 6
        if d.textlength(lines[0], font=font("bold", size)) > 720 and len(w) > 1:
            best = min(range(1, len(w)), key=lambda i: abs(len(" ".join(w[:i])) - len(" ".join(w[i:]))))
            lines = [" ".join(w[:best]), " ".join(w[best:])]
            size = 130
            while size > 50 and max(d.textlength(l, font=font("bold", size)) for l in lines) > 720:
                size -= 6
        first = ""
    else:
        first = (p.get("first_name") or "").upper()
        last = (p.get("last_name") or "").upper()
        if not last:
            w = (p.get("display_name") or first).upper().split()
            first, last = (" ".join(w[:-1]), w[-1]) if len(w) > 1 else ("", (w or [""])[0])
        lines = [last]
        size = 150
        while size > 56 and d.textlength(last, font=font("bold", size)) > 720:
            size -= 6
    fb = font("bold", size)
    base = 486  # baseline of the last line
    for i, l in enumerate(reversed(lines)):
        d.text((62, base - i * round(size * 0.92)), l, font=fb, fill=(244, 244, 242), anchor="ls")
    top = base - (len(lines) - 1) * round(size * 0.92) - round(size * 0.86)
    if first:
        fm = font("med", round(size * 0.5))
        d.text((64, top - 6), first, font=fm, fill=(244, 244, 242), anchor="ls")
        top -= round(size * 0.5) + 6
    lf = font("bold", 30)
    x = 65
    for ch in label:   # letter-spaced label
        d.text((x, top - 14), ch, font=lf, fill=ACCENT, anchor="ls")
        x += d.textlength(ch, font=lf) + 9
    sub = f"{season} season · schedules · live · where to watch" if season else "Race calendar · schedules · live · where to watch"
    d.text((65, 552), sub, font=font("med", 34), fill=(233, 233, 230), anchor="ls")
    brand_mark(d, W - 64, 552)
    out = io.BytesIO()
    img.save(out, "JPEG", quality=86, optimize=True, progressive=True)
    return out.getvalue()


def build():
    cfg = (DOCS / "config.js").read_text(encoding="utf-8")
    url = re.search(r'url:\s*"([^"]+)"', cfg).group(1)
    key = re.search(r'key:\s*"([^"]+)"', cfg).group(1)

    def get(path):
        req = urllib.request.Request(f"{url}/rest/v1/{path}", headers={"apikey": key, "Authorization": f"Bearer {key}"})
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read())

    icons()
    profs = get("profiles?published=eq.true&select=id,slug,first_name,last_name,display_name,photo_url,hero_url,photo_pos,logo_url,kind")
    import datetime
    this_year = datetime.date.today().year
    keep = set()
    for p in profs:
        slug = (p.get("slug") or "").lower()
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,60}", slug):
            continue
        keep.add(slug)
        years = [e["year"] for e in get(f"entries?profile_id=eq.{p['id']}&select=year") if e.get("year")]
        years = [y for y in years if y <= this_year + 1] or years
        season = max(years) if years else None
        jpg = picture(p, season)
        d = DOCS / slug
        d.mkdir(exist_ok=True)
        f = d / "og.jpg"
        if not f.exists() or f.read_bytes() != jpg:
            f.write_bytes(jpg)
        v = hashlib.sha1(jpg).hexdigest()[:8]
        first = p.get("first_name") or (p.get("display_name") or "").split(" ")[0]
        name = p.get("display_name") or first
        team = p.get("kind") == "team"
        title = name if team else f"{name} · Race Hub"
        last = "" if team else (p.get("last_name") or "")
        first_n = name if team else (p.get("first_name") or "")
        desc = f"Follow {name}’s {season} season: race dates, schedules in your time zone, live sessions and where to watch." if season else f"Follow {name}: race dates, schedules in your time zone, live sessions and where to watch."
        e = lambda s: html.escape(s, quote=True)
        page = f"{SITE}/{slug}/"
        meta = "\n".join([
            f"<title>{e(title)}</title>",
            f'<meta name="rnx:name" content="{e(first_n + "|" + last + "|" + ("team" if team else "athlete"))}">',
            f'<meta name="description" content="{e(desc)}">',
            '<meta property="og:type" content="website">',
            f'<meta property="og:site_name" content="{e(title)}">',
            f'<meta property="og:title" content="{e(title)}">',
            f'<meta property="og:description" content="{e(desc)}">',
            f'<meta property="og:url" content="{page}">',
            f'<meta property="og:image" content="{page}og.jpg?v={v}">',
            '<meta property="og:image:width" content="1200">',
            '<meta property="og:image:height" content="630">',
            '<meta name="twitter:card" content="summary_large_image">',
            f'<meta name="twitter:title" content="{e(title)}">',
            f'<meta name="twitter:description" content="{e(desc)}">',
            f'<meta name="twitter:image" content="{page}og.jpg?v={v}">',
        ])
        new = page_with(meta, name if team else first, team)
        idx = d / "index.html"
        if not idx.exists() or idx.read_text(encoding="utf-8") != new:
            idx.write_text(new, encoding="utf-8")
    # pages no longer published go away
    for d, f in list(pages()):
        if d.name not in keep:
            shutil.rmtree(d)
            print("removed", d.name)
    print("previews:", sorted(keep))


if __name__ == "__main__":
    refresh() if sys.argv[1:] == ["refresh"] else build()
