#!/bin/sh
# Run on trusted standalone TeX. Keep build products outside the project.
set -eu
src=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
name=$(basename "$src" .tex)
out=$(mktemp -d)
echo "Build directory $out"
cd "$(dirname "$src")"
if command -v tectonic >/dev/null; then
  tectonic --keep-logs --outdir "$out" "$src"
else
  pdflatex -no-shell-escape -halt-on-error -interaction=nonstopmode -output-directory="$out" "$src"
fi
grep -E 'Overfull|Missing character|undefined references' "$out/$name.log" || true
if command -v pdftoppm >/dev/null; then
  pdftoppm -png -r 160 "$out/$name.pdf" "$out/preview"
fi
