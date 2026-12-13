#!/bin/sh
# Supply the local lecture-notes directory as the first argument.
set -eu
notes=$(cd "${1:-../5. Power Electronics/notes}" && pwd)
cd "$(dirname "$0")/../../data/assets/pe/solutions"
# Coordinates refer to a page rendered with a long edge of 3320 px.
extract() {
  pdftoppm -f "$2" -l "$2" -singlefile -scale-to 3320 -png \
    -x "$(($3*4))" -y "$(($4*4))" -W "$(($5*4))" -H "$(($6*4))" "$notes/$1.pdf" "$7"
}
extract 'SR_Power Electronics' 2 30 16 280 121 p1_buck_resistive
extract 'SR_Power Electronics' 14 70 62 190 134 p1_full_bridge_inverter
extract 'PowElectronics Part1 Shivani' 3 68 677 165 56 p1_core
extract 'PowElectronics Part1 Shivani' 3 76 26 281 74 p1_controller
extract 'PowElectronics Part1 Shivani' 9 17 356 524 443 p1_blocking_n_minus_layer
extract 'SR_Power Electronics' 11 0 148 487 520 p1_push_pull_inverter
