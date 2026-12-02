"""Publish a validated daily report from a clean main checkout."""
import argparse
import os
from pathlib import Path
import subprocess

from build_page import build
from validate import require, today


def git(repo, *args):
    return subprocess.check_output(["git", "-C", str(repo), *args])


def changed(repo):
    paths = set()
    for args in (("diff", "--no-renames", "--name-only", "-z"),
                 ("diff", "--cached", "--no-renames", "--name-only", "-z"),
                 ("ls-files", "--others", "--exclude-standard", "-z")):
        paths.update(os.fsdecode(path) for path in git(repo, *args).split(b"\0") if path)
    require(not git(repo, "ls-files", "--unmerged", "-z"), "Unresolved Git entries")
    return paths


def publish(repo, raw_dir, analysis, day):
    require(git(repo, "branch", "--show-current").strip() == b"main", "Publish requires a main checkout")
    require(not changed(repo), "Publish requires a clean checkout and index")
    trusted = Path(__file__).resolve().parents[4]
    require(repo.resolve() == trusted, "Publisher must run from the target checkout")
    # Refuse local-only commits and stale checkouts before touching generated files.
    local = git(repo, "rev-parse", "HEAD").strip()
    remote = git(repo, "ls-remote", "--exit-code", "origin", "refs/heads/main").split()[0]
    require(local == remote, "Local main differs from origin main")
    root = repo / "trending"
    require(not root.is_symlink() and not (root / "data").is_symlink(), "Unexpected symlink")
    outputs = build(raw_dir, analysis, root / "data", day)
    paths = sorted("trending/" + name for name in outputs)
    for name in paths:
        require(not (repo / name).is_symlink(), "Unexpected output symlink")
    for name, content in outputs.items():
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("x" if name.startswith("data/") else "w", encoding="utf-8") as file:
            file.write(content)
    require(changed(repo) == set(paths), "Unexpected publication diff")
    git(repo, "add", "--", *paths)
    staged = {os.fsdecode(path) for path in git(repo, "diff", "--cached", "--no-renames", "--name-only", "-z").split(b"\0") if path}
    require(staged == set(paths) and changed(repo) == set(paths)
            and not git(repo, "diff", "--no-renames", "--name-only", "-z"), "Unexpected staged or unstaged changes")
    git(repo, "-c", "user.name=zhixuanlucasfeng-cmyk", "-c", "user.email=zhixuanlucasfeng@gmail.com",
        "commit", "--only", "-m", f"trending: {day}", "--", *paths)
    require(git(repo, "rev-parse", "HEAD^").strip() == local and changed(repo) == set(), "Unexpected local commit state")
    commit = git(repo, "rev-parse", "HEAD").strip().decode()
    committed = {os.fsdecode(path) for path in git(repo, "diff-tree", "--no-commit-id", "--no-renames", "--name-only", "-r", "-z", commit).split(b"\0") if path}
    require(committed == set(paths), "Unexpected commit diff")
    git(repo, "push", "origin", f"{commit}:refs/heads/main")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("raw_dir", type=Path)
    parser.add_argument("analysis", type=Path)
    args = parser.parse_args()
    try:
        repo = Path(__file__).resolve().parents[4]
        publish(repo, args.raw_dir, args.analysis, today())
    except (ValueError, KeyError, TypeError, OSError, subprocess.CalledProcessError) as exc:
        parser.exit(1, f"Publication stopped: {exc}\n")
