"""Install the six approved upstream skills using Codex's standard installer.

Run from a normal terminal with GitHub access. No generated/downloaded skill
scripts are executed. The game and global Codex configuration are unchanged.
"""
from __future__ import annotations

import argparse
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
DEST = ROOT / "skills"
DEFAULT_HELPER = Path("E:/CodexData/skills/.system/skill-installer/scripts/install-skill-from-github.py")
ENTRIES = [
    ("webapp-testing", "anthropics/skills", "skills/webapp-testing"),
    ("performance", "addyosmani/web-quality-skills", "skills/performance"),
    ("color-expert", "meodai/skill.color-expert", "."),
    ("webapp-to-capacitor", "Cap-go/capgo-skills", "skills/webapp-to-capacitor"),
    ("capacitor-performance", "Cap-go/capgo-skills", "skills/capacitor-performance"),
    ("capacitor-app-store", "Cap-go/capgo-skills", "skills/capacitor-app-store"),
]
GUIDANCE = """

<!-- afterlight-installed-skills -->
## Project-local skills

Read the relevant SKILL.md before using a project-local skill. Load supporting references only as needed. User instructions and current environment permissions take precedence.

- Browser playtests and screenshots: [webapp-testing](skills/webapp-testing/SKILL.md).
- Measured loading/runtime optimization: [performance](skills/performance/SKILL.md). Supplement page metrics with game frame-time and device measurements.
- Palette and character/obstacle readability: [color-expert](skills/color-expert/SKILL.md).
- Packaging the game for Android with Capacitor: [webapp-to-capacitor](skills/webapp-to-capacitor/SKILL.md).
- Android WebView startup, jank and memory profiling: [capacitor-performance](skills/capacitor-performance/SKILL.md).
- Capacitor Google Play release preparation: [capacitor-app-store](skills/capacitor-app-store/SKILL.md).

These are instructions and supporting files. Install tools or services only when needed for an authorized task. Reverify time-sensitive SDK and store requirements against official documentation.
"""


def installed(name: str) -> bool:
    return (DEST / name / "SKILL.md").is_file()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--installer", type=Path, default=DEFAULT_HELPER)
    parser.add_argument("--check-only", action="store_true")
    args = parser.parse_args()
    if args.check_only:
        for name, _, _ in ENTRIES:
            print(f"{'Installed' if installed(name) else 'Missing'}: {name}")
        return 0 if all(installed(name) for name, _, _ in ENTRIES) else 2
    if not args.installer.is_file():
        parser.error("Codex helper not found; supply its path with --installer")
    for repo in dict.fromkeys(repo for _, repo, _ in ENTRIES):
        pending = [(name, path) for name, source, path in ENTRIES
                   if source == repo and not installed(name)]
        if not pending:
            continue
        for name, _ in pending:
            if (DEST / name).exists():
                parser.error(f"Incomplete directory exists: {DEST / name}; inspect before retrying")
        command = [sys.executable, "-B", str(args.installer), "--repo", repo,
                   "--dest", str(DEST), "--method", "download", "--path"]
        command.extend(path for _, path in pending)
        if len(pending) == 1 and pending[0][1] == ".":
            command.extend(["--name", pending[0][0]])
        result = subprocess.run(command, check=False)
        if result.returncode:
            print(f"Installation stopped for {repo}. Existing skills retained; rerun to continue.", file=sys.stderr)
            return result.returncode
    for name, _, _ in ENTRIES:
        skill_file = DEST / name / "SKILL.md"
        if not skill_file.is_file() or "name:" not in skill_file.read_text(encoding="utf-8-sig"):
            parser.error(f"Skill verification failed: {skill_file}")
    agents = ROOT / "AGENTS.md"
    if "<!-- afterlight-installed-skills -->" not in agents.read_text(encoding="utf-8-sig"):
        with agents.open("a", encoding="utf-8") as target:
            target.write(GUIDANCE)
    print(f"Verified all six skills in {DEST}.")
    print("Linked from AGENTS.md; available for this project on your next turn.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
