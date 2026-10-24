"""Check generated bilingual pages: python docs/check_bilingual.py [_site] [baseurl]."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import sys


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.nodes = []
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        self.nodes.append((tag, dict(attrs)))


root = Path(sys.argv[1] if len(sys.argv) > 1 else "_site")
base = sys.argv[2].rstrip("/") if len(sys.argv) > 2 else ""
for route, language in [("index.html", "en"), ("zh/index.html", "zh-Hans")]:
    path = root / route
    assert path.is_file(), f"Missing page: {route}"
    page = Page(path)
    assert next(a for t, a in page.nodes if t == "html")["lang"] == language
    switches = [a for t, a in page.nodes if t == "a" and "language-switch__link" in a.get("class", "")]
    assert {a["href"] for a in switches} == {base + "/", base + "/zh/"}
    assert all(a.get("target") == "_self" for a in switches)
    assert sum(a.get("aria-current") == "page" for a in switches) == 1
    alternates = [a for t, a in page.nodes if t == "link" and a.get("rel") == "alternate" and a.get("hreflang")]
    assert {a["hreflang"] for a in alternates} == {"en", "zh-Hans", "x-default"}
    assert all(a["href"].startswith("https://1juary.github.io" + base + "/") for a in alternates)
    downloads = [a for t, a in page.nodes if t == "a" and "download" in a]
    assert len(downloads) == 2, f"Expected resume and PMP downloads on {route}"
    for a in downloads:
        relative = unquote(urlsplit(a["href"]).path)[len(base):].lstrip("/")
        assert (root / relative).read_bytes() == Path(relative).read_bytes()
        assert a.get("target") == "_self"
    for tag, attrs in page.nodes:
        asset = attrs.get("src") or (attrs.get("href") if tag == "link" and attrs.get("rel") in ("stylesheet", "icon", "apple-touch-icon", "manifest") else None)
        if not asset or urlsplit(asset).scheme or asset.startswith("//"):
            continue
        assert asset.startswith(base + "/"), f"Non-root asset URL on {route}: {asset}"
        assert (root / unquote(urlsplit(asset).path)[len(base):].lstrip("/")).is_file(), asset
    assert len([a for t, a in page.nodes if t == "h1"]) == 7
print("PASS: bilingual routes, languages, switches, sections, assets and both PDF downloads")
