"""Build the three publishable files from validated daily input."""
import argparse
import json
from pathlib import Path

from validate import REASONS, ROOT, load, news_score, read_json, require, sources, today, url_host, valid_date, validate

W = {"popularity": .3, "maintenance": .25, "usability": .25, "virality": .2}
MIN_TODAY = 50
SCRIPT_ESCAPES = str.maketrans({c: f"\\u{ord(c):04x}" for c in "<>&\u2028\u2029"})


def news_events(analysis, items):
    by_url = {item["url"]: item for item in items}
    events = []
    for event in analysis["news"]:
        src = [by_url[url] for url in event["urls"]]
        events.append({**{k: event[k] for k in ("type", "title", "summary", "why")},
                       "score": news_score(event), "heat": len({item["source"] for item in src}),
                       "published": max(item["published"] for item in src),
                       "sources": [{k: item[k] for k in ("source", "tier", "url", "title", "published")} for item in src]})
    return sorted(events, key=lambda e: (-e["score"], -e["heat"]))


def build(raw_dir, analysis_path, archive_dir, day):
    repos, news, skipped, readmes, partial = load(raw_dir, day)
    analysis = read_json(analysis_path)
    validate(analysis, day, repos, news, readmes)
    require(not (archive_dir / f"{day}.json").exists(), "Day is already archived")
    projects = []
    for name, result in analysis["passed"].items():
        fields = ("name", "url", "description", "language", "stars", "stars_today", "boards", "license", "pushed_at")
        project = {key: repos[name].get(key) for key in fields} | result
        project["overall"] = round(sum(result["scores"][k] * w for k, w in W.items()), 1)
        projects.append(project)
    projects.sort(key=lambda p: (-p["overall"], -p["stars_today"]))
    excluded = [{"name": name, "reason": dict(zip(("zh", "en"), REASONS[reason])),
                 "stars_today": repos[name]["stars_today"], "url": repos[name]["url"]}
                for name, reason in (skipped | analysis["excluded"]).items()]
    report = {"date": day, "partial": partial, "weights": W, "min_today": MIN_TODAY,
              "total_fetched": len(repos), "projects": projects, "excluded": excluded,
              "news": news_events(analysis, news), "news_scanned": len(news)}
    days = sorted({day, *(valid_date(p.stem) for p in archive_dir.glob("*.json"))}, reverse=True)
    template = (ROOT / "template.html").read_text()
    require(template.count("/*__DATA__*/null") == 1, "Invalid data slot")
    embedded = json.dumps(report | {"days": days, "feed_hosts": {name: url_host(feed["url"]) for name, feed in sources().items()}}, ensure_ascii=False, allow_nan=False).translate(SCRIPT_ESCAPES)
    page = template.replace("/*__DATA__*/null", embedded)
    return {
        "index.html": '<!doctype html>\n<html lang="zh-CN">\n' + page + "\n</html>\n",
        "report.json": json.dumps(report, indent=1, ensure_ascii=False, allow_nan=False),
        f"data/{day}.json": json.dumps(report, ensure_ascii=False, allow_nan=False),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("raw_dir", "analysis", "output"):
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    try:
        outputs = build(args.raw_dir, args.analysis, args.output / "data", today())
        for name, content in outputs.items():
            path = args.output / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding="utf-8")
    except (ValueError, KeyError, TypeError, OSError) as exc:
        parser.exit(1, f"Build rejected: {exc}\n")
