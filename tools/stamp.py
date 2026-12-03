"""Gives every script and style link a version made from the file's own content (e.g. rnx-edit.js?v=3fa9c2d1),
so a phone downloads a file again only when that file really changed (everything else stays cached).
Run before each push:  python3 tools/stamp.py"""
import hashlib, pathlib, re

DOCS = pathlib.Path(__file__).resolve().parent.parent / "docs"
REF = re.compile(r'((?:src|href|data-src)=")((?:\.\./)?)((?:config|fan|brand|rnx-[a-z-]+)\.(?:js|css))(?:\?v=[0-9a-z-]+)?(")')
_cache = {}


def ver(name):
    if name not in _cache:
        f = DOCS / name
        _cache[name] = hashlib.sha1(f.read_bytes()).hexdigest()[:8] if f.exists() else None
    return _cache[name]


def stamp(page):
    s = page.read_text(encoding="utf-8")
    s2 = REF.sub(lambda m: f"{m.group(1)}{m.group(2)}{m.group(3)}?v={ver(m.group(3))}{m.group(4)}" if ver(m.group(3)) else m.group(0), s)
    if s2 != s:
        page.write_text(s2, encoding="utf-8")
        return 1
    return 0


pages = [DOCS / "404.html", DOCS / "app.html", DOCS / "index.html", *DOCS.glob("*/index.html")]
n = sum(stamp(p) for p in pages if p.exists())
print("stamped", n, "pages")
