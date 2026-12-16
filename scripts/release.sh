#!/usr/bin/env bash
# Bump the patch version, copy the integration to Home Assistant and publish the same version on GitHub.
# Usage: scripts/release.sh "what changed"
set -euo pipefail
cd "$(dirname "$0")/.."

notes="${1:?Usage: scripts/release.sh \"what changed\"}"
host="${HA_HOST:-root@homeassistant.local}"
dir=custom_components/gym_tracker

for file in "$dir"/www/*.js; do node --check "$file"; done
python3 -c 'import ast,pathlib,sys; [ast.parse(p.read_text(), str(p)) for p in pathlib.Path(sys.argv[1]).glob("*.py")]' "$dir"

version=$(python3 - "$dir/manifest.json" "$notes" <<'PY'
import json, pathlib, re, sys
path = pathlib.Path(sys.argv[1])
manifest = json.loads(path.read_text())
log = pathlib.Path("CHANGELOG.md")
text = log.read_text()
current = manifest["version"]
# Use the number already written at the top of the changelog, else bump the patch.
top = re.search(r"^## (\d+\.\d+\.\d+)", text, re.M).group(1)
if top != current:
    version = top
else:
    major, minor, patch = current.split(".")
    version = f"{major}.{minor}.{int(patch) + 1}"
    log.write_text(text.replace("# Changelog\n\n", f"# Changelog\n\n## {version}\n\n- {sys.argv[2]}\n\n"))
manifest["version"] = version
path.write_text(json.dumps(manifest, indent=2) + "\n")
print(version)
PY
)

# Python or manifest changes are only picked up after a restart (version number aside).
restart=no
for file in "$dir"/*.py "$dir"/services.yaml; do
  ssh "$host" "cat /config/$file 2>/dev/null" | cmp -s - "$file" || restart=yes
done

COPYFILE_DISABLE=1 tar cf - --exclude='._*' --exclude='__pycache__' "$dir" | ssh "$host" 'cd /config && tar xf -'
ssh "$host" 'ha core check'

git add -A
git commit -q -m "v$version: $notes"
git tag "v$version"
git push -q origin main "v$version"
gh release create "v$version" --verify-tag --title "v$version" --notes "$notes"

echo "Deployed v$version. Restart needed: $restart"
