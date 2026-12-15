#!/usr/bin/env python3
"""
Fetch Prof. LEI Zhongfang's Google Scholar profile and write data/scholar.js.

- No third-party dependencies (stdlib only).
- Run locally:  python scripts/update_scholar.py
- Runs daily in GitHub Actions (.github/workflows/update-scholar.yml).
- If Google Scholar blocks the request, the previous data is kept untouched,
  so the website never shows broken numbers.
- Optional: set env SERPAPI_KEY to use SerpAPI as a fallback source
  (more reliable from cloud servers).
"""
import html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone

USER_ID = "VLVoKUsAAAAJ"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_JS = os.path.join(ROOT, "data", "scholar.js")
OUT_JSON = os.path.join(ROOT, "data", "scholar.json")
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0 Safari/537.36")


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "en-US,en;q=0.9"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", "replace")


def text(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()


def parse_page(page):
    rows = re.findall(r'<tr class="gsc_a_tr">(.*?)</tr>', page, re.S)
    pubs = []
    for r in rows:
        title_m = re.search(r'class="gsc_a_at"[^>]*>(.*?)</a>', r, re.S)
        link_m = re.search(r'href="(/citations\?view_op=view_citation[^"]+)"', r)
        grays = re.findall(r'<div class="gs_gray">(.*?)</div>', r, re.S)
        cite_m = re.search(r'class="gsc_a_ac[^"]*"[^>]*>(.*?)</a>', r, re.S)
        year_m = re.search(r'class="gsc_a_h gsc_a_hc gs_ibl">(\d{4})<', r)
        venue = text(grays[1]) if len(grays) > 1 else ""
        venue = re.sub(r",\s*\d{4}$", "", venue)
        c = text(cite_m.group(1)) if cite_m else ""
        pubs.append({
            "title": text(title_m.group(1)) if title_m else "",
            "authors": text(grays[0]) if grays else "",
            "venue": venue,
            "citations": int(c) if c.isdigit() else 0,
            "year": int(year_m.group(1)) if year_m else None,
            "link": "https://scholar.google.com" + html.unescape(link_m.group(1)) if link_m else "",
        })
    return pubs


def from_scholar():
    base = f"https://scholar.google.com/citations?user={USER_ID}&hl=en&pagesize=100"
    first = get(base + "&cstart=0&sortby=pubdate")
    if "gsc_rsb_std" not in first:
        raise RuntimeError("Scholar returned no profile data (probably blocked / captcha).")
    stats = [int(x) for x in re.findall(r'class="gsc_rsb_std">(\d+)<', first)]
    years = [int(y) for y in re.findall(r'class="gsc_g_t"[^>]*>(\d{4})<', first)]
    # bars: z-index N counts from the right (1 = latest year); missing bars = 0
    bars = {int(z): int(v) for z, v in re.findall(
        r'class="gsc_g_a"[^>]*z-index:(\d+)[^>]*><span class="gsc_g_al">(\d+)<', first)}
    n = len(years)
    per_year = [{"year": y, "citations": bars.get(n - i, 0)} for i, y in enumerate(years)]
    name = text((re.search(r'id="gsc_prf_in">(.*?)<', first) or [None, ""])[1])
    interests = [text(x) for x in re.findall(r'class="gsc_prf_inta[^"]*"[^>]*>(.*?)</a>', first)]

    pubs = parse_page(first)
    start = 100
    while True:
        time.sleep(3)
        page = get(base + f"&cstart={start}&sortby=pubdate")
        more = parse_page(page)
        if not more:
            break
        pubs += more
        if len(more) < 100 or start > 1500:
            break
        start += 100

    return {
        "name": name,
        "interests": interests,
        "citations": stats[0], "citations5y": stats[1],
        "hindex": stats[2], "hindex5y": stats[3],
        "i10": stats[4], "i105y": stats[5],
        "perYear": per_year,
        "publications": pubs,
    }


def from_serpapi(key):
    # SerpAPI returns at most 100 papers per call: page through all of them
    # (~4 calls a day for ~400 papers ≈ 120 of the free 250 searches a month)
    def page(start):
        q = urllib.parse.urlencode({"engine": "google_scholar_author", "author_id": USER_ID,
                                    "hl": "en", "num": 100, "start": start, "sort": "pubdate", "api_key": key})
        return json.loads(get("https://serpapi.com/search.json?" + q))
    d = page(0)
    t = d["cited_by"]["table"]
    arts = list(d.get("articles", []))
    start = 100
    while len(arts) == start and start < 800:
        more = page(start).get("articles", [])
        arts += more
        if len(more) < 100:
            break
        start += 100
    pubs = [{
        "title": a.get("title", ""), "authors": a.get("authors", ""),
        "venue": a.get("publication", ""),
        "citations": (a.get("cited_by") or {}).get("value") or 0,
        "year": int(a["year"]) if str(a.get("year", "")).isdigit() else None,
        "link": a.get("link", ""),
    } for a in arts]
    return {
        "name": d["author"]["name"],
        "interests": [i["title"] for i in d["author"].get("interests", [])],
        "citations": t[0]["citations"]["all"], "citations5y": t[0]["citations"].get("since_2021", 0),
        "hindex": t[1]["h_index"]["all"], "hindex5y": list(t[1]["h_index"].values())[1],
        "i10": t[2]["i10_index"]["all"], "i105y": list(t[2]["i10_index"].values())[1],
        "perYear": [{"year": g["year"], "citations": g["citations"]} for g in d["cited_by"].get("graph", [])],
        "publications": pubs,
    }


def load_old():
    try:
        with open(OUT_JSON, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def main():
    old = load_old()
    data = None
    try:
        data = from_scholar()
        data["source"] = "scholar"
    except Exception as e:
        print("Scholar fetch failed:", e, file=sys.stderr)
        key = os.environ.get("SERPAPI_KEY")
        if key:
            try:
                data = from_serpapi(key)
                data["source"] = "serpapi"
            except Exception as e2:
                print("SerpAPI fetch failed:", e2, file=sys.stderr)
    if not data:
        print("No new data; keeping previous file.")
        return 0

    # never let the paper list shrink: keep earlier papers the new fetch did not return
    seen = {p["title"].strip().lower() for p in data["publications"]}
    data["publications"] += [p for p in old.get("publications", []) if p.get("title", "").strip().lower() not in seen]

    now = datetime.now(timezone.utc)
    data["updated"] = now.strftime("%Y-%m-%dT%H:%M:%SZ")
    data["profileUrl"] = f"https://scholar.google.com/citations?user={USER_ID}"
    # keep a daily history of total citations -> "growth" chart on the site
    hist = [h for h in old.get("history", []) if h["date"] != now.strftime("%Y-%m-%d")]
    hist.append({"date": now.strftime("%Y-%m-%d"), "citations": data["citations"], "hindex": data["hindex"]})
    data["history"] = hist[-730:]

    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    with open(OUT_JS, "w", encoding="utf-8") as f:
        f.write("/* auto-generated by scripts/update_scholar.py — do not edit */\n")
        f.write("window.SCHOLAR = " + json.dumps(data, ensure_ascii=False) + ";\n")
    print(f"OK: {data['citations']} citations, h={data['hindex']}, {len(data['publications'])} papers ({data['source']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
