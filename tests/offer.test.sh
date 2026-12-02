#!/bin/sh
set -eu
page=${1:-index.html}
# Current contact design: bilingual AI and private message entry points.
grep -Fq '问 Powvy AI' "$page"
grep -Fq 'Ask Powvy AI' "$page"
grep -Fq '给 Lucas 留言' "$page"
grep -Fq 'Leave Lucas a message' "$page"
grep -Fq 'data-chat-note' "$page"
grep -Fq 'data-chat-open' "$page"
grep -Fq '<meta property="og:image" content="https://powvy.org/assets/social/powvy.png">' "$page"
test -s assets/social/powvy.png
