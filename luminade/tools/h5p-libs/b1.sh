d=$1; cp -r legacy/$d bld/$d; cd bld/$d; export NODE_OPTIONS=--openssl-legacy-provider
(npm ci --ignore-scripts --no-audit --no-fund --legacy-peer-deps || npm i --ignore-scripts --no-audit --no-fund --legacy-peer-deps) >n.log 2>&1
NODE_ENV=production npx webpack --mode=production >w.log 2>&1; echo "$d exit $? $(ls dist 2>/dev/null | tr '\n' ' ')"
