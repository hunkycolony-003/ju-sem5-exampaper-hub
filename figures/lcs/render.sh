#!/bin/sh
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
tectonic --outdir "$tmp" 2025.tex
pdftoppm -png -r 250 "$tmp/2025.pdf" "$tmp/fig"
dest=../../data/assets/lcs/solutions
cp "$tmp/fig-1.png" "$dest/p2_graph_2025.png"
cp "$tmp/fig-2.png" "$dest/p2_nyquist_2025.png"
cp "$tmp/fig-3.png" "$dest/p2_locus_2025.png"
cp "$tmp/fig-4.png" "$dest/p1_bode_2025_q6.png"
