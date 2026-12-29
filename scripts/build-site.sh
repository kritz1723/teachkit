#!/usr/bin/env bash
# Makes the deployable copy of ChalkLab in _site/. Used by GitHub Pages (.github/workflows/pages.yml)
# and by Cloudflare Pages (build command: bash scripts/build-site.sh, output folder: _site).
# OFFLINE_DAYS (optional): on a site limited to approved teachers, how many days the offline copy
# keeps opening without the site being reached.
set -euo pipefail
cd "$(dirname "$0")/.."
sha="${GITHUB_SHA:-${CF_PAGES_COMMIT_SHA:-$(git rev-parse HEAD)}}"
v="${sha::8}"
number="${GITHUB_RUN_NUMBER:-$(date -u +%y%m%d%H%M)}" # must only ever go up on one site (js/shell/update.js)

rm -rf _site && mkdir -p _site
cp -r index.html css js icons manifest.webmanifest sw.js vendor _site/
rm -rf _site/icons/source   # original logo files stay in the repo only
touch _site/.nojekyll

# Browsers may cache each file for 10 minutes, so right after a deploy a phone could mix old
# and new modules. Tag every module and stylesheet link with this commit so a deploy is all
# new files at once. The source stays build-free; this only touches the deployed copy.
find _site/js -name '*.js' -exec sed -i -E "s#(from '\.{1,2}/[^']+\.js)'#\1?v=$v'#g" {} +
sed -i -E "s#(src=\"js/main\.js)\"#\1?v=$v\"#; s#(href=\"css/app\.css)\"#\1?v=$v\"#" _site/index.html
if grep -rqE "from '\.{1,2}/[^']+\.js'" _site/js; then echo 'unversioned import left'; exit 1; fi
grep -q "main.js?v=$v" _site/index.html

# Which build this is, shown in Settings and Home and sent with feedback.
built=$(date -u +%Y-%m-%dT%H:%M:%SZ)
sed -i "s#number: '', commit: 'dev', built: ''#number: '$number', commit: '$v', built: '$built'#" _site/js/build.js
grep -q "commit: '$v'" _site/js/build.js

# Offline: give the service worker this version and the full file list to store on install.
files=$(cd _site && { echo index.html; echo manifest.webmanifest; find css js icons -type f | sort; } | sed -E "s#^(js/.*\.js|css/app\.css)\$#\1?v=$v#; s#.*#'&'#" | paste -sd, -)
sed -i "s#^const VERSION = 'dev';#const VERSION = '$v';#; s#^const PRECACHE = \[\];#const PRECACHE = [$files];#; s#^const OFFLINE_DAYS = 0;#const OFFLINE_DAYS = $(( ${OFFLINE_DAYS:-0} ));#" _site/sw.js
grep -q "const VERSION = '$v'" _site/sw.js && grep -q "main.js?v=$v" _site/sw.js
echo "Built $v (build $number) in _site"
