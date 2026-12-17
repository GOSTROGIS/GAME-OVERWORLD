#!/usr/bin/env bash
# Copy the 3D version (3d/) from this repository into overworld/3d/ of
# GOSTROGIS/HOLLOW-MARCH as one commit on main. Run when a batch is ready,
# not after every change: each push to the main repository restarts its
# site build, which other work there depends on.
#
# Usage: tools/funnel-to-main.sh /path/to/HOLLOW-MARCH-clone ["commit message"]
set -euo pipefail

here="$(cd "$(dirname "$0")/.." && pwd)"
main="${1:?path to a clone of GOSTROGIS/HOLLOW-MARCH}"
msg="${2:-3D version: bring over the latest from the overworld repository}"

cd "$main"
git fetch -q origin main
git rebase -q origin/main
if git sparse-checkout list >/dev/null 2>&1; then
  git sparse-checkout add /overworld/3d/
fi
mkdir -p overworld/3d
cp "$here/3d/index.html" overworld/3d/index.html

# The main copy points readers at the working copy instead of describing itself.
cat > overworld/3d/README.md <<'EOF'
# 3D version

Copied from GOSTROGIS/HOLLOW-MARCH-OVERWORLD (folder `3d/`) by
`tools/funnel-to-main.sh` in that repository. Do not edit this copy:
change the page there and funnel it again.
EOF

git add overworld/3d
if git diff --cached --quiet; then
  echo "Nothing to funnel: the main copy already matches."
  exit 0
fi
git commit -qm "$msg"
git fetch -q origin main
git rebase -q origin/main
git -c push.negotiate=true push -q origin HEAD:main
git log --oneline -1
