#!/bin/sh
# Provide the 1280x682 class recordings as 6.mp4, 7.mp4 and 8.mp4 in $1.
set -eu
dir=$(cd "$1" && pwd)
cd "$(dirname "$0")/../../data/assets/pe/solutions"
frame() {
  ffmpeg -loglevel error -y -ss "$2" -i "$dir/$1.mp4" -frames:v 1 \
    -vf "crop=$3" "p1_class_$4.png"
}
# Power Electronics VI (HVIajJKTjSI), VII (_xGvtleiiuQ), VIII (IavGz28H8b0).
frame 6 3060 638:318:176:44 push_wave
frame 7 420 1010:514:254:60,drawbox=x=808:y=0:w=202:h=76:color=white:t=fill push_states
frame 8 1860 634:556:118:48 bridge_square
frame 8 2400 552:600:172:48 bridge_shift
