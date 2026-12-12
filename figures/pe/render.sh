#!/bin/sh
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
tectonic --outdir "$tmp" solutions.tex
pdftoppm -r 260 -png "$tmp/solutions.pdf" "$tmp/fig"
dest=../../data/assets/pe/solutions
i=0
for name in $(sed -n 's/^% \(p[12]_.*\)$/\1/p' solutions.tex); do
  i=$((i+1))
  cp "$tmp/fig-$(printf '%02d' "$i").png" "$dest/$name.png"
done
test "$i" -eq "$(pdfinfo "$tmp/solutions.pdf" | awk '/^Pages:/ {print $2}')"
