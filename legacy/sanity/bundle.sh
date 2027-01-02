set -eu
./node_modules/.bin/esbuild worker.js --bundle --platform=browser --target=chrome109 --minify-whitespace --minify-syntax --keep-names --metafile=meta-bundle.json --outfile=sanity36.js
