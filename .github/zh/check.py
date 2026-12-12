"""Reject incomplete translations, mismatched versions and unreviewed conflicts."""
import json
import os
import subprocess
import sys

from sync import BASE, REPO, UPSTREAM, api, git, manifest, result, version


def check(ref="HEAD"):
    m = manifest(ref)
    tag = m["tag"]
    # The upstream npm lockfile carries a historical package version. npm ci
    # verifies its dependency graph, while the following files set app versions.
    versions = [json.loads(git("show", f"{ref}:launcher/{name}"))["version"]
                for name in ("package.json", "src-tauri/tauri.conf.json")]
    if versions != [tag[1:]] * 2:
        raise ValueError("Launcher version does not match upstream")
    cargo = git("show", ref + ":launcher/src-tauri/Cargo.toml")
    if f'version = "{tag[1:]}"' not in cargo.split("[lib]")[0]:
        raise ValueError("Cargo version mismatch")
    required = {
        "index.html": ['lang="zh-CN"'],
        "src/screens/Play.tsx": ["启动游戏", "编译着色器"],
        "src/screens/Settings.tsx": ["画质预设", "帧生成", "分享与备份"],
        "src/components/SideRail.tsx": ["游戏库", "设置"],
        "src-tauri/src/launch.rs": ["正在编译管线"],
    }
    for name, phrases in required.items():
        text = git("show", f"{ref}:launcher/{name}")
        if not all(p in text for p in phrases):
            raise ValueError("Missing Chinese labels in " + name)
    r = subprocess.run(["git", "grep", "-I", "-q", "-E", "^(<<<<<<< |>>>>>>> |=======$)",
                        ref, "--", "launcher", "README.md", "engine", "scripts"])
    if r.returncode != 1:
        raise ValueError("Check for unresolved merge markers")
    return m


def reviewed(pr, sha, tag):
    return bool(pr.get("merged_at") and pr["merge_commit_sha"] == sha
                and pr["base"]["ref"] == BASE
                and pr["base"]["repo"]["full_name"] == REPO
                and pr["head"]["ref"] == "sync/zh-cn-" + tag
                and pr["head"]["repo"] and pr["head"]["repo"]["full_name"] == REPO
                and pr["merged_by"]["login"].lower() == REPO.split("/")[0].lower())


def validated(statuses):
    last = next((s for s in statuses if s["context"] == "Leila / zh-CN"), None)
    return bool(last and last["state"] == "success"
                and last["creator"]["login"] == "github-actions[bot]")


if __name__ == "__main__":
    m = check()
    if "--online" in sys.argv:
        release = api(UPSTREAM + "/releases/tags/" + m["tag"])
        if release["draft"] or release["prerelease"] or api(
                UPSTREAM + "/commits/" + m["tag"])["sha"] != m["commit"]:
            raise ValueError("Cannot verify upstream release")
    if "--merged" in sys.argv:
        number = int(os.environ["PR_NUMBER"])
        pr = api(f"{REPO}/pulls/{number}")
        if not reviewed(pr, git("rev-parse", "HEAD"), m["tag"]):
            raise ValueError("Only the owner's merge of a same-fork update can publish")
        previous = manifest(git("rev-parse", "HEAD^1"))
        if version(m["tag"]) <= version(previous["tag"]):
            raise ValueError("Not a version upgrade")
        status = api(f"{REPO}/commits/{pr['head']['sha']}/statuses?per_page=100")
        if not validated(status):
            raise ValueError("Missing successful validation of this PR revision")
    result("verified", tag=m["tag"], commit=m["commit"])
