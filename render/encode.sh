#!/bin/sh
# Writes the renders as WebP: render/encode.sh <folder with the PNGs from phones.py>
# Browsers keep them for a day: when the frames of the unfolding change, change "unfold" here and in Mobile.tsx.
# They are laid on the page's background (--background, light and dark), because soft shadows band or double the size
# when they are kept as transparency. If that colour changes, change it here and run this again.
out="$(dirname "$0")/../public/mobile"; mkdir -p "$out"; export out
printf '%s\n' "$1"/*.png | xargs -P 4 -I {} sh -c '
  n=$(basename "$1" .png); q=88
  case $n in pair-*-47) ;; pair-*) q=80 ;; esac
  case $n in *dark*) bg=0x141414 ;; *) bg=0xffffff ;; esac
  case $n in pair-*) t=${n#pair-}; n="unfold-${t#*-}-${t%-*}" ;; esac
  cwebp -quiet -q $q -m 5 -blend_alpha $bg "$1" -o "$out/$n.webp"
' sh {}
