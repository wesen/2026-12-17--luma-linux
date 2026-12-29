#!/bin/sh
# Puts Ninety-Nine online, in the folder ninety-nine/ next to the first game (the branch gh-pages, which GitHub Pages shows). From worlds/:
#   nine/online.sh             makes the page and says what would change online. Nothing leaves this computer
#   nine/online.sh --push      does the same and then pushes it. Only when the owner has said yes
# The first game and everything else that is online stay as they are, and so do the working copy and the present branch.
set -eu
cd "$(dirname "$0")/.."
FOLDER=ninety-nine; push=; [ "${1:-}" = --push ] && push=1
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT; mkdir "$work/site"
nine/ship.sh "$work/site"
# Whoever is sent the link sees a picture beside it. That needs a whole address, and only here one knows it.
where=$(git remote get-url origin | sed -E 's#^(git@github\.com:|https://github\.com/)([^/]+)/(.+)$#https://\2.github.io/\3#; s#\.git$##')/$FOLDER
cp nine/share.jpg "$work/site/pictures/share.jpg"
node -e 'const fs = require("fs"), [f, at] = process.argv.slice(1), page = fs.readFileSync(f, "utf8"), before = `<meta name="theme-color"`; if (page.split(before).length !== 2) throw new Error("the page has another head than expected"); fs.writeFileSync(f, page.replace(before, `<meta property="og:type" content="website">\n<meta property="og:url" content="${at}/">\n<meta property="og:image" content="${at}/pictures/share.jpg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="A black mountain with one yellow light. Beside it somebody with hair down to the ground sits on a stool, in a ring of red flowers">\n<meta name="twitter:card" content="summary_large_image">\n${before}`))' "$work/site/index.html" "$where"
cd "$(git rev-parse --show-toplevel)"; git fetch -q origin gh-pages; last=$(git rev-parse FETCH_HEAD); repo=$(git rev-parse --absolute-git-dir)
site=$(cd "$work/site" && export GIT_DIR="$repo" GIT_WORK_TREE="$work/site" GIT_INDEX_FILE="$work/page" && git add -A -f . && git write-tree)
tree=$(export GIT_INDEX_FILE="$work/all" && git read-tree "$last" && git ls-files -z "$FOLDER/" | git update-index -z --force-remove --stdin && git read-tree --prefix="$FOLDER/" "$site" && git write-tree)
if [ "$(git rev-parse "$last^{tree}")" = "$tree" ]; then echo 'What is online is already this page.'; exit; fi
commit=$(git commit-tree "$tree" -p "$last" -m "Ninety-Nine, built from $(git rev-parse --short HEAD)")
# Nothing outside of the folder may be different afterwards.
others=$(git diff --name-only "$last" "$commit" | grep -v "^$FOLDER/" || true); [ -z "$others" ] || { echo "This would also change: $others"; exit 1; }
echo "Online now: $(git ls-tree --name-only "$last" | tr '\n' ' ')"; echo "Afterwards: $(git ls-tree --name-only "$commit" | tr '\n' ' ')"; git diff --shortstat "$last" "$commit"
if [ -n "$push" ]; then git push origin "$commit:refs/heads/gh-pages"; echo "In a minute or two it is at $where/"; else echo "Nothing has been pushed. With --push it goes online, at $where/"; fi
