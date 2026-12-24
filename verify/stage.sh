#!/usr/bin/env bash
# TEMPORARY: the assembled station layout the operator tools expect, from this checkout.
set -eu
s=$1
rm -rf "$s"; mkdir -p "$s/apps/gale-web" "$s/docs/ui-review" "$s/tests"
cp -r operator/. "$s/"
git ls-files -z | grep -zv '^operator/' | xargs -0 -I{} cp --parents {} "$s/apps/gale-web/"
cp docs/ui-review/* "$s/docs/ui-review/"
cp operator/docs/ui-review/* "$s/docs/ui-review/"
cp tests/make_test_lang.py "$s/tests/"
git -C "$s" init -q && git -C "$s" add -A
# The simple-case audit cites ROADMAP.md, which lives in the Greybeard tree.
if [ -f "${ROADMAP_FILE:-}" ]; then cp "$ROADMAP_FILE" "$s/ROADMAP.md"; git -C "$s" add ROADMAP.md; fi
