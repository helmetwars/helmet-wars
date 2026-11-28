#!/bin/sh
# Combines the map views into one sheet. View 9 (items) is kept separate.
cd "$(dirname "$0")/../../docs/screenshots" || exit 1
# Headless Chrome pads the bottom of each capture; trim to the 1600 x 1000 canvas.
for f in scrapyard-[0-9]*-*.png; do
  ffmpeg -loglevel error -y -i "$f" -vf crop=1600:1000:0:0 -frames:v 1 "trim-$f" && mv "trim-$f" "$f"
done
ffmpeg -loglevel error -y -i scrapyard-1-aerial.png -i scrapyard-2-top-down.png -i scrapyard-3-warehouse-and-crane.png \
  -i scrapyard-4-under-the-crane.png -i scrapyard-5-walkway.png -i scrapyard-6-warehouse-inside.png -i scrapyard-7-evening-aerial.png -i scrapyard-8-evening-yard.png \
  -filter_complex "[0]scale=800:500[a];[1]scale=800:500[b];[2]scale=800:500[c];[3]scale=800:500[d];[4]scale=800:500[e];[5]scale=800:500[f];[6]scale=800:500[g];[7]scale=800:500[h];[a][b][c][d][e][f][g][h]xstack=inputs=8:layout=0_0|800_0|0_500|800_500|0_1000|800_1000|0_1500|800_1500" \
  -frames:v 1 scrapyard-all-views.png
