#!/bin/sh
# Build only question illustrations. The two repeated diagrams share a source.
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
tectonic --outdir "$tmp" questions.tex
pdftoppm -r 360 -png "$tmp/questions.pdf" "$tmp/fig"
dest=../../data/assets
cp "$tmp/fig-1.png" "$dest/lcs/lcs-2023/fig_p3.png"
cp "$tmp/fig-1.png" "$dest/lcs/lcs-2026/fig_p2.png"
cp "$tmp/fig-2.png" "$dest/lcs/lcs-2024/fig_1.png"
cp "$tmp/fig-2.png" "$dest/lcs/lcs-2024s/fig_1.png"
cp "$tmp/fig-3.png" "$dest/lcs/lcs-2024/fig_p2.png"
cp "$tmp/fig-4.png" "$dest/lcs/lcs-2024s/fig_2.png"
cp "$tmp/fig-5.png" "$dest/lcs/lcs-2026/fig_3.png"
cp "$tmp/fig-6.png" "$dest/plm/plm-2027/p1-4b-figA.png"
