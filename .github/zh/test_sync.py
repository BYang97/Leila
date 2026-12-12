"""Offline regression tests. Never access the real fork or its files."""
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import sync
from check import reviewed, validated
from sync import git, prepare, MARK, manifest, version


class Snapshot(unittest.TestCase):
    def setUp(self):
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.addCleanup(os.chdir, os.getcwd())
        os.chdir(d.name)
        git("init", "-q", "--initial-branch=fixture")
        git("config", "user.name", "Fixture")
        git("config", "user.email", "fixture@example.invalid")
        git("config", "core.autocrlf", "false")
        Path("title").write_bytes(b"Play\n")
        self.old = self.snapshot()
        Path("title").write_bytes("启动\n".encode())
        Path(MARK).parent.mkdir(parents=True)
        Path(MARK).write_text(json.dumps({"tag": "v2.1.0", "commit": self.old, "conflicts": []}))
        self.zh = self.snapshot()
        Path(MARK).unlink()
        Path("title").write_bytes(b"Play\n")

    def snapshot(self):
        git("add", "--all")
        return git("commit-tree", git("write-tree"), "-m", "snapshot")

    def test_unrelated_history(self):
        Path("file").write_bytes(b"new\n")
        new = self.snapshot()
        tree, bad = prepare(self.zh, self.old, new, "v2.2.0")
        self.assertFalse(bad)
        self.assertEqual(git("show", tree + ":title"), "启动")
        self.assertEqual(git("show", tree + ":file"), "new")
        self.assertEqual(manifest(tree)["commit"], new)
        self.assertFalse(Path(MARK).exists())

    def test_conflict_blocks_publish(self):
        Path("title").write_bytes(b"Launch\n")
        tree, bad = prepare(self.zh, self.old, self.snapshot(), "v2.2.0")
        self.assertEqual(bad, ["title"])
        self.assertIn("<<<<<<<", git("show", tree + ":title"))
        with self.assertRaises(ValueError):
            manifest(tree)

    def test_untrusted_workflow(self):
        Path(".github/bad").write_bytes(b"new")
        with self.assertRaises(ValueError):
            prepare(self.zh, self.old, self.snapshot(), "v2.2.0")

    def test_versions(self):
        self.assertGreater(version("v2.10.0"), version("v2.9.1"))
        for name in ["v2.2.0-rc.1", "v3.0.0\n", "v2.1.0;echo", "v2.1.01"]:
            with self.assertRaises(ValueError):
                version(name)

    def test_no_duplicate_and_current(self):
        git("remote", "add", "origin", sync.URL + sync.REPO + ".git")
        real = git
        def local(*args, **kwargs):
            if args[0] == "fetch":
                return ""
            if args == ("rev-parse", "FETCH_HEAD"):
                return self.zh
            return real(*args, **kwargs)
        rel = {"draft": False, "prerelease": False, "tag_name": "v2.1.0"}
        with patch.object(sync, "git", local), patch.object(sync, "result") as result:
            with patch.object(sync, "api", side_effect=[rel, {"sha": self.old}]):
                sync.sync(True)
                result.assert_called_with("current", tag="v2.1.0")
            with patch.object(sync, "api", side_effect=[dict(rel, tag_name="v2.2.0"), [{"number": 7}]]):
                sync.sync(True)
                result.assert_called_with("existing", tag="v2.2.0", pr=7)

class Release(unittest.TestCase):
    def test_only_owner_merged_approved_update(self):
        repo = {"full_name": sync.REPO}
        pr = {"merged_at": "2026-12-12", "merged_by": {"login": "BYang97"},
              "merge_commit_sha": "abc", "base": {"repo": repo, "ref": sync.BASE},
              "head": {"repo": repo, "ref": "sync/zh-cn-v2.2.0"}}
        self.assertTrue(reviewed(pr, "abc", "v2.2.0"))
        for change in [{"merged_at": None}, {"merged_by": {"login": "other"}},
                       {"merge_commit_sha": "def"}, {"head": dict(pr["head"], repo=None)}]:
            self.assertFalse(reviewed(dict(pr, **change), "abc", "v2.2.0"))
        self.assertFalse(reviewed(pr, "abc", "v2.3.0"))

    def test_only_latest_bot_success(self):
        ok = {"context": "Leila / zh-CN", "state": "success",
              "creator": {"login": "github-actions[bot]"}}
        self.assertTrue(validated([ok]))
        self.assertFalse(validated([]))
        self.assertFalse(validated([dict(ok, state="failure"), ok]))
        self.assertFalse(validated([dict(ok, creator={"login": "other"})]))


if __name__ == "__main__":
    unittest.main()
