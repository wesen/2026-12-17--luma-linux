#!/bin/sh
S=/tmp/claude-1000/s/742251361650/scratchpad; cd $S; A=$S/alt/scenes/walk
three() { for a in "$@"; do IFS='|' read n o s m <<X
$a
X
./look.sh "$n" "$o" "$s" "$m" & done; wait; }
three "sleeper|at=3650 turn=-50|20|13 18" "others|at=3640 turn=0|20|13 18" "hearth|at=3620 turn=-55|20|13 18"
three "moths|at=1124 turn=35|20|13 18" "garden|at=1166 turn=-50|20|13 18" "ferry|at=1476 turn=45|30|14 21 28"
three "wickf|at=800|20|13 18" "tall|at=2636 turn=-25|22|14 20" "lodgers|at=890 turn=-45|20|13 18"
three "meet1|at=964 turn=89 forward=2 living=0|20|6 10 18" "meet2|at=456 turn=-87 forward=4|26|14 17 20 24" "lampout|at=3390 turn=0|22|14 20"
three "wake|at=2710.7 forward=-2 living=0|14|6 8 10 12" "snow|at=1905 forward=-2 living=0|14|8 12" "off3|at=2920 turn=90 forward=4 living=0|16|9 14"
three "off1|at=500 turn=-90 forward=4 living=0|24|10 22" "off4|at=1480 turn=-90 forward=4 living=0|22|10 20" "tree3|at=880 turn=80 forward=3 living=0|22|8 14 20"
./tours.sh "t1|20|1220|60|" "t2|1280|2420|60|" "t3|2480|3660|60|"
(SCENE=$A ./tour2.sh b1 680 800 60 ""; SCENE=$A ./tour2.sh b2 1820 1880 60 "") & (SCENE=$A ./tour2.sh b3 2420 2540 60 "") & (SCENE=$A ./tour2.sh b4 2720 2780 60 "") & wait
echo finished; for d in live/*/; do echo -n "$(basename $d):$(ls $d/out/*.ppm 2>/dev/null | wc -l) "; done
