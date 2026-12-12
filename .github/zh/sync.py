"""Prepare a zh-CN PR from a stable upstream release, including orphan snapshots."""
import argparse
import json
import os
import re
import subprocess
import tempfile
from pathlib import Path

REPO = "BYang97/Leila"
UPSTREAM = "tshadofr/Leila"
BASE = "feat/zh-cn"
MARK = ".github/zh/base.json"
URL = "https://github.com/"

def run(*args, env=None):
    return subprocess.check_output(args, encoding="utf-8", env=env).strip()

def git(*args, env=None):
    return run("git", *args, env=env)

def api(path):
    return json.loads(run("gh", "api", "repos/" + path))

def version(tag):
    if not re.fullmatch(r"v(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})", tag, re.ASCII):
        raise ValueError("Expected a stable vX.Y.Z tag")
    return tuple(map(int, tag[1:].split(".")))

def manifest(ref):
    m = json.loads(git("show", f"{ref}:{MARK}"))
    version(m["tag"])
    if not re.fullmatch("[a-f0-9]{40}", m["commit"]) or m["conflicts"] != []:
        raise ValueError("Resolve the previous update and check its baseline first")
    return m

def fetch(tag):
    version(tag)
    git("fetch", "--no-tags", URL + UPSTREAM + ".git", "refs/tags/" + tag)
    return git("rev-parse", "FETCH_HEAD^{commit}")

def prepare(current, old, new, tag):
    # Never check out or run upstream files while holding the PR writer's credentials.
    version(tag)
    if git("diff", "--name-only", old, new, "--", ".github", ".gitmodules", ".gitattributes"):
        raise ValueError("Review changes to automation or repository metadata manually")
    if re.search(r"^(120000|160000) ", git("ls-tree", "-r", new), re.M):
        raise ValueError("Review new symlinks or submodules manually")
    r = subprocess.run(["git", "merge-tree", "--write-tree", "--name-only", "-z",
                        "--merge-base=" + old, current, new], stdout=subprocess.PIPE)
    if r.returncode not in (0, 1):
        raise RuntimeError("Three-way merge failed")
    files = r.stdout.decode().split("\0")
    tree = files.pop(0)
    conflicts = files[:files.index("")] if r.returncode == 1 else []
    if r.returncode and not conflicts:
        raise RuntimeError("Unable to classify merge conflict")
    if git("diff", "--name-only", current, tree, "--", ".github"):
        raise ValueError("Refusing changes to automation")
    data = {"tag": tag, "commit": new, "conflicts": conflicts}
    blob = subprocess.check_output(["git", "hash-object", "-w", "--stdin"],
                                   input=(json.dumps(data, indent=2) + "\n").encode()).decode().strip()
    with tempfile.TemporaryDirectory() as d:
        env = dict(os.environ, GIT_INDEX_FILE=str(Path(d) / "index"))
        git("read-tree", tree, env=env)
        git("update-index", "--add", "--cacheinfo", f"100644,{blob},{MARK}", env=env)
        tree = git("write-tree", env=env)
    return tree, conflicts

def result(state, **fields):
    print(json.dumps(dict(state=state, **fields)))
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as f:
            for k, v in dict(state=state, **fields).items():
                if not re.fullmatch(r"[a-zA-Z0-9./_-]+", str(v)):
                    raise ValueError("Unexpected output")
                print(f"{k}={v}", file=f)

def sync(apply):
    if git("remote", "get-url", "--push", "origin").removesuffix(".git") != URL + REPO:
        raise ValueError("Wrong fork")
    git("fetch", "--no-tags", "origin", "refs/heads/" + BASE)
    current = git("rev-parse", "FETCH_HEAD")
    base = manifest(current)
    rel = api(UPSTREAM + "/releases/latest")
    tag = rel["tag_name"]
    if rel["draft"] or rel["prerelease"]:
        raise ValueError("Unexpected non-stable release")
    if version(tag) <= version(base["tag"]):
        if tag == base["tag"] and api(UPSTREAM + "/commits/" + tag)["sha"] != base["commit"]:
            raise ValueError("Upstream has moved the recorded tag")
        return result("current", tag=base["tag"])
    branch = "sync/zh-cn-" + tag
    prs = api(REPO + "/pulls?state=all&base=feat%2Fzh-cn&head=BYang97:" + branch)
    if prs:
        return result("existing", tag=tag, pr=int(prs[0]["number"]))
    if any(p["head"]["ref"].startswith("sync/zh-cn-") and p["head"]["repo"] and
           p["head"]["repo"]["full_name"] == REPO
           for p in api(REPO + "/pulls?state=open&base=feat%2Fzh-cn&per_page=100")):
        return result("pending", tag=tag)
    old = fetch(base["tag"])
    new = fetch(tag)
    if old != base["commit"] or new != api(UPSTREAM + "/commits/" + tag)["sha"]:
        raise ValueError("Release identity mismatch")
    tree, conflicts = prepare(current, old, new, tag)
    if not apply:
        return result("preview", tag=tag, conflicts=len(conflicts))
    ref = "refs/heads/" + branch
    if git("ls-remote", "--heads", "origin", ref):
        git("fetch", "--no-tags", "origin", ref)
        head = git("rev-parse", "FETCH_HEAD")
        if git("rev-parse", head + "^{tree}") != tree or git("show", "-s", "--format=%P", head) != current:
            raise ValueError("Update branch already exists with different content")
    else:
        head = git("-c", "user.name=github-actions[bot]", "-c",
                   "user.email=41898282+github-actions[bot]@users.noreply.github.com",
                   "commit-tree", tree, "-p", current, "-m", "chore: 同步 Leila " + tag)
        git("push", "origin", head + ":" + ref)
    body = (f"上游版本 [{tag}](https://github.com/{UPSTREAM}/releases/tag/{tag}) · 代码 {new}\n\n"
            f"从 {base['tag']} 做三方比较。请检查本 PR 的文件差异、中文界面、构建脚本与依赖。"
            "确认验证成功后再合并到中文分支。合并即批准公开发布，合并后的代码会重新验证。")
    args = ["gh", "pr", "create", "--repo", REPO, "--base", BASE, "--head", branch,
            "--title", "更新 Leila 简体中文版至 " + tag]
    if conflicts:
        args.append("--draft")
        body += (f"\n\n有 {len(conflicts)} 个冲突。按 .github/zh/base.json 中的清单解决，"
                 "确认译文后将 conflicts 清空，再转为可评审状态。")
    url = run(*args, "--body", body)
    pr = int(url.rstrip("/").split("/")[-1])
    result("draft" if conflicts else "created", tag=tag, head=head, pr=pr)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true")
    sync(parser.parse_args().apply)
