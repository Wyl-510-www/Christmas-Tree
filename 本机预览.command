#!/bin/zsh
set -eu
cd "${0:A:h}"
runtime="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node"
if [[ -x "$runtime/bin/node" ]]; then
  export PATH="$runtime/bin:$PATH"
  export NODE_PATH="$runtime/node_modules${NODE_PATH:+:$NODE_PATH}"
fi
if ! command -v node >/dev/null; then
  echo "需要 Node.js 20 或更新版本"
  exit 1
fi
exec node tools/preview.cjs
