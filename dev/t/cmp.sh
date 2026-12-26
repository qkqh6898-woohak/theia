# usage: cmp.sh  -> leads (4 seeds) and trait balance (4 seeds) in parallel
cd "$(dirname "$0")"
for s in 100 300 500 700; do timeout 100 node leads.js $s 3 .45 & done
for s in 1 2 3 4; do timeout 100 node bal.js $s 14 > /tmp/bal$s.txt & done
wait; tail -n 3 /tmp/bal1.txt | cut -c1-1200
