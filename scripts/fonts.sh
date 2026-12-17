#!/bin/sh
# アプリで使う文字だけを取り出して、同梱フォントを作り直す。文言を変えたら実行する。
# 使い方: sh scripts/fonts.sh <DotGothic16.ttf> <BIZUDPGothic-Regular.ttf> <BIZUDPGothic-Bold.ttf>
set -e
cat $(find src -name '*.ts' -o -name '*.tsx') index.html > /tmp/chars.txt
sub() { pyftsubset "$1" --text-file=/tmp/chars.txt --unicodes="U+0020-007E,U+3000-30FF,U+FF01-FF5E,U+00D7,U+00F7" --layout-features='*' --flavor=woff2 --output-file="src/assets/$2"; }
sub "$1" dot.woff2; sub "$2" ud.woff2; sub "$3" ud-bold.woff2
