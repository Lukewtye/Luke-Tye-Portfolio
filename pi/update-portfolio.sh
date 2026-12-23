#!/bin/sh
# Refresh the served copy of luketye.dev from GitHub main.
#
# The webroot holds exactly the files named in deploy.list, plus status.json, which
# pi-status.service writes there. Each file is staged then renamed, so a reader never sees a
# half-written one. The directory itself is never swapped: the nginx container bind-mounts
# it read-only, and a renamed directory would leave the container serving the old one.
set -eu

SRC="$HOME/src/Luke-Tye-Portfolio"
SITE="$SRC/site"                     # where the deployable files live in the repo
LIST="$SITE/deploy.list"
WEB="$HOME/sites/luketye.dev"
ORIGIN="http://127.0.0.1:8081"

git -C "$SRC" fetch --quiet origin
git -C "$SRC" reset --hard --quiet origin/main

files=$(grep -v '^[[:space:]]*#' "$LIST" | grep -v '^[[:space:]]*$')

# refuse anything that could escape the site directory
for f in $files; do
    case "$f" in /*|*..*) echo "update-portfolio: refusing path $f" >&2; exit 1;; esac
    [ -f "$SITE/$f" ] || { echo "update-portfolio: missing $f" >&2; exit 1; }
done

for f in $files; do
    mkdir -p "$WEB/$(dirname "$f")"
    cp "$SITE/$f" "$WEB/$f.new"
    chmod 644 "$WEB/$f.new"
    mv "$WEB/$f.new" "$WEB/$f"
done

# remove what is no longer listed (status.json and its temp file are pi-status.sh's)
find "$WEB" -type f | while read -r p; do
    rel=${p#"$WEB"/}
    case "$rel" in status.json|.status.json.new) continue;; esac
    echo "$files" | grep -qxF "$rel" || { rm -f "$p"; echo "removed $rel"; }
done
find "$WEB" -mindepth 1 -type d -empty -delete

printf 'deployed %s\n' "$(git -C "$SRC" rev-parse --short HEAD)"
for f in "" $files status.json; do
    code=$(curl -fsS -o /dev/null -w '%{http_code}' "$ORIGIN/$f" || true)
    printf '  %s /%s\n' "$code" "$f"
done
