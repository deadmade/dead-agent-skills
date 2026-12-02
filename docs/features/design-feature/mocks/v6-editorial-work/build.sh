#!/bin/sh
# usage: build.sh <round>  -> writes r<round>-large.html and r<round>.html next to this script
d=$(dirname "$0"); r=$1
{ cat "$d/head.html"; echo '<script>'; echo '{'; cat "$d/data-large.js"; cat "$d/code.js"; echo '}'; echo '</script></body></html>'; } | sed 's/__TITLE__/Gate 1 · Flows compose/' > "$d/r$r-large.html"
{ cat "$d/head.html"; echo '<script>'; echo '{'; cat "$d/data-small.js"; cat "$d/code.js"; echo '}'; echo '</script></body></html>'; } | sed 's#__TITLE__#Gate 1 · /design-feature#' > "$d/r$r.html"
