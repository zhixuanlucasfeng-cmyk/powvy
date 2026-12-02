"""Validate one day's fetched inputs and inference output before building."""
import argparse
from datetime import date, datetime, timezone, timedelta
import io
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
REPO = re.compile(r"[\w.-]+/[\w.-]+", re.ASCII)
GITHUB = {"github.com", "raw.githubusercontent.com"}
DIMS = ("popularity", "maintenance", "usability", "virality")
CATS = set("agent claude coding memory llm media data infra security app".split())
NEWS_DIMS = ("sig", "nov", "cred", "reson", "act")
NEWS_WEIGHTS = {
    "model_release": (3, 2, 2, 2, 1), "product_launch": (2, 2, 1, 2, 3),
    "tool_or_prompt": (1, 2, 1, 2, 4), "research_paper": (5, 3, 1, 0, 1),
    "industry_event": (3, 1, 2, 4, 0), "opinion_analysis": (1, 3, 1, 4, 1),
    "tutorial_explainer": (1, 1, 1, 3, 4),
}
REASONS = {
    "collection": ("不推荐：README 主要是资源合集。", "Not recommended: the README is primarily a resource collection."),
    "tutorial": ("不推荐：README 主要是教程。", "Not recommended: the README primarily presents a tutorial."),
    "translation": ("不推荐：README 将项目描述为翻译。", "Not recommended: the README describes a translation."),
    "library": ("不推荐：README 介绍的是底层库。", "Not recommended: the README describes a low-level library."),
    "missing_evidence": ("不推荐：README 未提供足够的使用说明。", "Not recommended: the README lacks enough usage details."),
    "unsafe_install": ("不推荐：README 将远程下载直接交给 shell 执行。", "Not recommended: the README pipes a remote download directly to a shell."),
    "archived": ("不推荐：仓库已归档。", "Not recommended: the repository is archived."),
    "stale": ("不推荐：仓库已超过一年未更新。", "Not recommended: the repository has not been updated for over a year."),
    "outside_top": ("不推荐：今日新增星数未进入可收录范围。", "Not recommended: today's stars are outside the selection cutoff."),
}
EDITORIAL = {"collection", "tutorial", "translation", "library", "missing_evidence"}
INSTALL_PIPE = re.compile(
    r"\b(?:curl|wget)\b[^\n|]{0,4000}\|\s*(?:(?:sudo|env)\s+)*(?:[\w./-]*/)?(?:ba|da|z|k|fi)?sh\b", re.I
)
URL_TEXT = re.compile(r"(?:[a-z][a-z0-9+.-]*://|\bwww\.)[^\s<>\"'`]+", re.I)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_json(path):
    def unique(pairs):
        result = {}
        for key, value in pairs:
            require(key not in result, "Duplicate JSON key")
            result[key] = value
        return result

    def invalid_constant(_):
        raise ValueError("Invalid JSON number")

    require(path.stat().st_size <= 4_000_000, "JSON file too large")
    return json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=unique, parse_constant=invalid_constant)


def today():
    return datetime.now(timezone(timedelta(hours=4))).date().isoformat()


def valid_date(value):
    require(type(value) is str and date.fromisoformat(value).isoformat() == value, "Invalid date")
    return value


def keys(value, expected, label):
    require(type(value) is dict and set(value) == set(expected), f"{label}: invalid keys")


def url_host(value):
    require(type(value) is str and len(value) <= 2048 and not re.search(r"[\s\\\x00-\x1f\x7f]", value), "Invalid URL")
    parsed = urlsplit(value)
    require(parsed.scheme == "https" and parsed.hostname and parsed.netloc.lower() == parsed.hostname,
            "Invalid URL authority")
    return parsed.hostname


def text(value, length, hosts=GITHUB):
    require(type(value) is str and 0 < len(value) <= length and value.strip()
            and not re.search(r"[\x00-\x1f\x7f-\x9f\ud800-\udfff]", value), "Invalid plain text")
    require(not re.search(r"\b(?:star[- ]farm\w*|marketing shell|scam\w*)\b|刷星|营销壳|诈骗|骗局", value, re.I),
            "Public project accusations are prohibited")
    for match in URL_TEXT.findall(value):
        require(url_host(match.rstrip(".,);]，。；）】")) in hosts, "Text contains an unapproved URL")


def localized(value, length, hosts):
    keys(value, ("zh", "en"), "Translation")
    for wording in value.values():
        text(wording, length, hosts)


def scores(value, dimensions):
    keys(value, dimensions, "Scores")
    require(all(type(n) is int and 1 <= n <= 10 for n in value.values()), "Scores must be integers from 1 to 10")


def news_score(item):
    return sum(item["scores"][key] * weight for key, weight in zip(NEWS_DIMS, NEWS_WEIGHTS[item["type"]]))


def sources():
    return {feed["name"]: feed for feed in read_json(ROOT / "news_sources.json")}


def feed_link(item, feeds):
    feed = feeds.get(item["source"])
    require(feed is not None and item["tier"] == feed["tier"], "Unknown news feed")
    host = url_host(item["url"])
    require(host in GITHUB | {url_host(feed["url"])}, "News URL is outside its own feed")
    return host


def pinned_release(command):
    urls = URL_TEXT.findall(command.partition("|")[0])
    if len(urls) != 1:
        return False
    url = urls[0]
    try:
        if url_host(url) != "github.com":
            return False
    except ValueError:
        return False
    return bool(re.fullmatch(r"/[\w.-]+/[\w.-]+/releases/download/[\w.+-]+/[^/]+", urlsplit(url).path, re.ASCII))


def load(directory, day):
    valid_date(day)
    for name in ("date.txt", "raw.json", "news.json", "raw.status.json", "news.status.json", "readme"):
        require(not (directory / name).is_symlink(), "Fetched input must not be a symlink")
    require((directory / "date.txt").read_text().strip() == day, "Fetch date does not match requested day")
    statuses = [read_json(directory / (name + ".status.json")) for name in ("raw", "news")]
    require(all(type(s) is dict and set(s) == {"partial"} and type(s["partial"]) is bool for s in statuses),
            "Missing or invalid fetch status")
    raw, news = (read_json(directory / file) for file in ("raw.json", "news.json"))
    require(type(raw) is list and type(news) is list and raw, "Missing fetched input")
    feeds = sources()
    repos, skipped, readmes = {}, {}, {}
    cutoff = date.fromisoformat(day) - timedelta(days=365)
    readme_names = set()
    for row in raw:
        name = row["name"]
        require(type(name) is str and len(name) <= 140 and REPO.fullmatch(name)
                and all(part not in {".", ".."} for part in name.split("/")), "Invalid repository name")
        require(name not in repos and row["url"] == "https://github.com/" + name, "Invalid repository URL or duplicate name")
        require(type(row["stars_today"]) is int and row["stars_today"] >= 0, "Invalid star count")
        repos[name] = row
        if row["stars_today"] < 50:
            continue
        filename = name.replace("/", "__") + ".md"
        require(filename.casefold() not in readme_names, "Ambiguous README filename")
        readme_names.add(filename.casefold())
        path = directory / "readme" / filename
        require(not path.is_symlink(), "README must not be a symlink")
        with path.open(encoding="utf-8", errors="replace") if path.is_file() else io.StringIO() as file:
            readme = file.read(1_000_001)
        if row.get("archived"):
            skipped[name] = "archived"
        elif row.get("pushed_at") and date.fromisoformat(row["pushed_at"][:10]) < cutoff:
            skipped[name] = "stale"
        elif any(not pinned_release(match.group()) for match in INSTALL_PIPE.finditer(
                re.sub(r"\\\r?\n", "", readme))):
            skipped[name] = "unsafe_install"
        elif not readme.strip() or len(readme) > 1_000_000:
            skipped[name] = "missing_evidence"
        else:
            readmes[name] = "\n".join(readme.splitlines()[:150])[:9000]
    for item in news:
        feed_link(item, feeds)
    return repos, news, skipped, readmes, any(s["partial"] for s in statuses) or any(
        reason == "missing_evidence" for reason in skipped.values())


def validate(analysis, day, repos, news, readmes):
    keys(analysis, ("date", "passed", "excluded", "news"), "Analysis")
    require(analysis["date"] == day, "Analysis date does not match")
    passed, excluded = analysis["passed"], analysis["excluded"]
    require(type(passed) is dict and len(passed) <= 50 and type(excluded) is dict, "Invalid project lists")
    require(not (passed.keys() & excluded.keys()) and passed.keys() | excluded.keys() == readmes.keys(),
            "Every eligible repository must appear once")
    for name in passed.keys() | excluded.keys():
        require(REPO.fullmatch(name) and name in repos, "Unknown repository")
    for result in passed.values():
        fields = ("stack", "type", "usage", "highlights", "cautions")
        keys(result, (*fields, "en", "scores", "cats"), "Project")
        keys(result["en"], fields, "English project")
        scores(result["scores"], DIMS)
        cats = result["cats"]
        require(type(cats) is list and 1 <= len(cats) <= 3 and all(type(c) is str and c in CATS for c in cats)
                and len(set(cats)) == len(cats), "Invalid categories")
        for copy in (result, result["en"]):
            for field, limit in (("stack", 200), ("type", 100), ("usage", 600)):
                text(copy[field], limit)
            for field in ("highlights", "cautions"):
                require(type(copy[field]) is list and len(copy[field]) <= 5, "Invalid project details")
                for line in copy[field]:
                    text(line, 300)
    require(all(type(reason) is str and reason in EDITORIAL | {"outside_top"} for reason in excluded.values()),
            "Invalid exclusion reason")
    require(not any(reason == "outside_top" and (len(passed) != 50 or repos[name]["stars_today"] >
                min(repos[p]["stars_today"] for p in passed)) for name, reason in excluded.items()), "Invalid cutoff")
    events = analysis["news"]
    require(type(events) is list and len(events) <= 20, "Invalid news list")
    hosts_by_url = {}
    feeds = sources()
    for item in news:
        hosts_by_url.setdefault(item["url"], set()).add(feed_link(item, feeds))
    used = set()
    for event in events:
        keys(event, ("urls", "scores", "type", "title", "summary", "why"), "News event")
        kind, urls = event["type"], event["urls"]
        require(type(kind) is str and kind in NEWS_WEIGHTS, "Invalid news type")
        scores(event["scores"], NEWS_DIMS)
        require(news_score(event) >= 60, "News score is below 60")
        require(type(urls) is list and 1 <= len(urls) <= 18, "Invalid news links")
        hosts = set(GITHUB)
        for url in urls:
            require(type(url) is str and url in hosts_by_url and url not in used, "Unknown or repeated news link")
            hosts.update(hosts_by_url[url])
            used.add(url)
        for field, limit in (("title", 160), ("summary", 600), ("why", 300)):
            localized(event[field], limit, hosts)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("raw_dir", type=Path)
    parser.add_argument("analysis", type=Path)
    args = parser.parse_args()
    try:
        day = today()
        repos, news, _, readmes, _ = load(args.raw_dir, day)
        validate(read_json(args.analysis), day, repos, news, readmes)
    except (ValueError, KeyError, TypeError, OSError) as exc:
        parser.exit(1, f"Rejected analysis: {exc}\n")
