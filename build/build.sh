set -e
cd /home/claude/build
node gen-shim.mjs >/dev/null && node build-css.mjs >/dev/null
NODE_PATH=/opt/npm-tools/node_modules /opt/npm-tools/node_modules/.bin/esbuild entry.jsx --bundle --minify --format=iife --jsx=automatic --target=es2019 --define:process.env.NODE_ENV='"production"' --alias:lucide-react=./lucide-shim.mjs --alias:three=./three-shim.cjs --outfile=app.js --log-level=warning
node assemble.mjs
