#!/usr/bin/env bash
# Rebuilds site/js/vendor/wink.js: wink-nlp + its English web model as one ES module
# (both MIT), used by the tokenizer worker and the Node tests. The output is
# committed; run this only to change the pinned versions below.
#
#   tools/wink/bundle.sh
set -euo pipefail

WINK_NLP=2.4.0
WINK_MODEL=1.8.1
ESBUILD=0.25

root=$(cd "$(dirname "$0")/../.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cd "$work"
npm init -y >/dev/null
npm i --no-audit --no-fund "wink-nlp@$WINK_NLP" "wink-eng-lite-web-model@$WINK_MODEL" "esbuild@$ESBUILD" >/dev/null
printf "import winkNLP from 'wink-nlp';\nimport model from 'wink-eng-lite-web-model';\nexport { winkNLP, model };\n" > entry.mjs
{
  printf '// wink-nlp %s + wink-eng-lite-web-model %s (MIT, GRAYPE Systems). Bundled by tools/wink/bundle.sh.\n' "$WINK_NLP" "$WINK_MODEL"
  npx esbuild entry.mjs --bundle --format=esm --minify --legal-comments=none
} > "$root/site/js/vendor/wink.js"
cp node_modules/wink-nlp/LICENSE "$root/site/js/vendor/wink-LICENSE.txt"
sha256sum "$root/site/js/vendor/wink.js"
