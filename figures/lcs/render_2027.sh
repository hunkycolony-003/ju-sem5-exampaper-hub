#!/bin/sh
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
tectonic --outdir "$tmp" 2027.tex

qdest=../../data/assets/lcs/lcs-2027
sdest=../../data/assets/lcs/solutions
mkdir -p "$qdest" "$sdest"

# Question figures (pages 1-3) at 360 dpi
pdftoppm -png -r 360 -f 1 -l 3 "$tmp/2027.pdf" "$tmp/qfig"
cp "$tmp/qfig-1.png" "$qdest/fig_p1_1c.png"
cp "$tmp/qfig-2.png" "$qdest/fig_p1_4.png"
cp "$tmp/qfig-3.png" "$qdest/fig_p2_2.png"

# Solution figures (pages 4-8) at 250 dpi
pdftoppm -png -r 250 -f 4 -l 8 "$tmp/2027.pdf" "$tmp/sfig"
cp "$tmp/sfig-4.png" "$sdest/p1_step_2027_q3.png"
cp "$tmp/sfig-5.png" "$sdest/p1_bode_2027_q5.png"
cp "$tmp/sfig-6.png" "$sdest/p2_bdr_steps_2027.png"
cp "$tmp/sfig-7.png" "$sdest/p2_nyquist_2027.png"
cp "$tmp/sfig-8.png" "$sdest/p2_locus_2027.png"
