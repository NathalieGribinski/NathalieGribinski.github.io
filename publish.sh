#!/bin/bash
# Builds the site and uploads it to GitHub Pages (the gh-pages branch).
# Run:  ./publish.sh
#
# The built site is committed from this same repository, so images that are
# already on GitHub (in main) are not uploaded again — only changes are sent.
set -euo pipefail
cd "$(dirname "$0")"
./build.sh > /dev/null

INDEX=$(mktemp)
trap 'rm -f "$INDEX"' EXIT
rm -f "$INDEX"
GIT_INDEX_FILE="$INDEX" git --work-tree=site add -A
TREE=$(GIT_INDEX_FILE="$INDEX" git write-tree)
PARENT=$(git rev-parse -q --verify origin/gh-pages || true)
COMMIT=$(git commit-tree "$TREE" ${PARENT:+-p "$PARENT"} -m "Publish site $(date '+%Y-%m-%d %H:%M')")

for try in 1 2 3; do
  git -c http.postBuffer=524288000 push -q -f origin "$COMMIT:refs/heads/gh-pages" && break
  [ "$try" = 3 ] && { echo "Upload failed. Check your internet connection and run ./publish.sh again."; exit 1; }
  echo "Upload interrupted, retrying..."; sleep 5
done
git fetch -q origin gh-pages
echo "Published. Live in about a minute."
