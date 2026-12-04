#!/bin/sh
set -eu
cd "$(dirname "$0")"
entry=mcp.mjs
if [ "${1:-}" = capture-model ]; then entry=capture-model.mjs; fi
if command -v node >/dev/null 2>&1; then
  exec node "$entry"
fi
for node_path in /opt/homebrew/bin/node /usr/local/bin/node; do
  if [ -x "$node_path" ]; then exec "$node_path" "$entry"; fi
done
echo 'Jensen Codex requires Node.js 22+.' >&2
exit 127
