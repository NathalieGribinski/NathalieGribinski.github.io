#!/bin/bash
# Builds the site and uploads it to GitHub Pages (the gh-pages branch).
# Run:  ./publish.sh
set -euo pipefail
cd "$(dirname "$0")"
./build.sh > /dev/null
REMOTE=$(git remote get-url origin)
cd site
rm -rf .git
git init -q -b gh-pages
git config user.name  "$(git -C .. config user.name)"
git config user.email "$(git -C .. config user.email)"
git add -A
git commit -q -m "Publish site $(date '+%Y-%m-%d %H:%M')"
git push -q -f "$REMOTE" gh-pages
rm -rf .git
echo "Published. Live in about a minute."
