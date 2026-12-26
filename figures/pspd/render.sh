#!/bin/sh
# Rebuild the five question assets without changing paper or solution metadata.
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
tectonic --outdir "$tmp" questions.tex
pdftoppm -r 360 -png "$tmp/questions.pdf" "$tmp/fig"
dest=../../data/assets/pspd
cp "$tmp/fig-1.png" "$dest/pspd-2023/fig_p2_1b_single_phase_line.png"
cp "$tmp/fig-2.png" "$dest/pspd-2024/fig_p2_2b_double_circuit.png"
cp "$tmp/fig-3.png" "$dest/pspd-2025/fig_p2_2b_conductor_x_y.png"
cp "$tmp/fig-4.png" "$dest/pspd-2026/fig_p2_2b_double_circuit.png"
cp "$tmp/fig-5.png" "$dest/pspd-2026/fig_p2_3b_telephone_interference.png"
mkdir -p "$dest/pspd-2027"
cp "$tmp/fig-6.png" "$dest/pspd-2027/fig_p2_2b_bundled_square.png"
