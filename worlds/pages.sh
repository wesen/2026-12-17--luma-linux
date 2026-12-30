#!/bin/sh
# Puts the single web page online, for everybody: builds it and pushes it as the first page of the branch gh-pages, which GitHub Pages shows.
# The working copy and the present branch stay as they are.
set -eu
cd "$(dirname "$0")"
node build.mjs --page dist/the-long-waking.html 2>/dev/null
page=$(git hash-object -w dist/the-long-waking.html)
plain=$(git hash-object -w --stdin </dev/null)          # .nojekyll: GitHub shows the files as they are
git fetch -q origin gh-pages 2>/dev/null && last=$(git rev-parse FETCH_HEAD) || last=
# Other pages have folders of their own there, such as ninety-nine/ (nine/online.sh). They stay as they are.
others=; [ -z "$last" ] || others=$(git ls-tree --full-tree "$last" | grep -v "$(printf '\t')\(\.nojekyll\|index\.html\)$" || true)
tree=$({ printf '100644 blob %s\t.nojekyll\n100644 blob %s\tindex.html\n' "$plain" "$page"; [ -z "$others" ] || printf '%s\n' "$others"; } | git mktree)
if [ -n "$last" ] && [ "$(git rev-parse "$last^{tree}")" = "$tree" ]; then echo 'The page online is already this one.'; exit; fi
commit=$(git commit-tree "$tree" ${last:+-p "$last"} -m "The web page, built from $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"
