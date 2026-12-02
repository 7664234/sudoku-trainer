#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_DIR"

# 1. Rebuild self-contained single-file HTML bundle & update Service Worker cache hash
python3 - <<'PY'
import hashlib, re, pathlib

root = pathlib.Path(".")
html = (root / "index.html").read_text(encoding="utf-8")
css = (root / "src/styles.css").read_text(encoding="utf-8")
modules = [
    "techniques_tips.js",
    "techniques_meta.js",
    "puzzles_data.js",
    "symmetry.js",
    "thumbnail_renderer.js",
    "board_renderer.js",
    "app.js",
]

js_parts = ["(function() {\n'use strict';\n"]
for m in modules:
    code = (root / "src" / m).read_text(encoding="utf-8")
    code = re.sub(r'^\s*import\s+.*?from\s+["\'].*?["\'];?\s*$', '', code, flags=re.M)
    code = re.sub(r'^\s*export\s+(const|let|var|function|class)\b', r'\1', code, flags=re.M)
    js_parts.append(f"// === {m} ===\n{code}\n")
js_parts.append("})();\n")

out_html = html.replace(
    '  <link rel="manifest" href="./manifest.webmanifest" />\n', ''
).replace(
    '  <link rel="apple-touch-icon" sizes="180x180" href="./icons/apple-touch-icon.png" />\n', ''
).replace(
    '<link rel="stylesheet" href="./src/styles.css" />',
    f"<style>\n{css}\n</style>"
).replace(
    '<script type="module" src="./src/app.js"></script>',
    f"<script>\n{''.join(js_parts)}\n</script>"
)

(root / "sudoku_technique_trainer.html").write_text(out_html, encoding="utf-8")
print("Bundled sudoku_technique_trainer.html:", len(out_html.encode("utf-8")), "bytes")

sw_path = root / "sw.js"
if sw_path.exists():
    digest = hashlib.sha256()
    for rel in ["index.html", "manifest.webmanifest", "src/styles.css"] + [f"src/{m}" for m in modules]:
        p = root / rel
        if p.exists():
            digest.update(p.read_bytes())
    for icon in sorted((root / "icons").glob("*.png")):
        digest.update(icon.read_bytes())
    version = digest.hexdigest()[:10]
    sw_text = sw_path.read_text(encoding="utf-8")
    sw_next = re.sub(
        r'const CACHE_NAME = "sudoku-trainer-[^"]+";',
        f'const CACHE_NAME = "sudoku-trainer-{version}";',
        sw_text,
        count=1,
    )
    if sw_next != sw_text:
        sw_path.write_text(sw_next, encoding="utf-8")
    print("Service worker cache version:", f"sudoku-trainer-{version}")
PY

# 2. Stage, commit (if changed), and push to GitHub (triggers GitHub Pages update)
git add -A
if git diff --cached --quiet; then
  echo "No new file changes to commit; pushing branch state..."
else
  MSG="${1:-Update Sudoku Technique Trainer}"
  git commit -m "$MSG"
fi

git push -u origin main
echo "Synced to https://github.com/7664234/sudoku-trainer (Live: https://7664234.github.io/sudoku-trainer/)"
