#!/bin/sh
set -eu
cd "$(dirname "$0")"
if command -v node >/dev/null 2>&1; then
  exec node mcp.mjs
fi
for node_path in /opt/homebrew/bin/node /usr/local/bin/node; do
  if [ -x "$node_path" ]; then exec "$node_path" mcp.mjs; fi
done
echo 'Jensen Codex requires Node.js 22+.' >&2
exit 127
