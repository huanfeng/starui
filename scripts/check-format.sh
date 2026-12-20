#!/usr/bin/env bash
# 检查代码格式:Prettier(配置见 .prettierrc.json)。
#
# 用法:
#   scripts/check-format.sh            检查暂存区里新增/修改的文件(pre-commit 钩子调用)
#   scripts/check-format.sh --all      检查整个仓库
# 不通过时列出文件并以 1 退出。修复:pnpm format
set -euo pipefail
root=$(git rev-parse --show-toplevel)
cd "$root"

if [ "${1:-}" = "--all" ]; then
  mapfile -t files < <(git ls-files)
else
  mapfile -t files < <(git diff --cached --name-only --diff-filter=ACMR)
fi
existing=()
for f in "${files[@]}"; do [ -f "$f" ] && existing+=("$f"); done
[ ${#existing[@]} -gt 0 ] || exit 0

prettier="$root/node_modules/.bin/prettier"
if [ ! -x "$prettier" ]; then
  echo "check-format: 未安装依赖(pnpm install),跳过 Prettier 检查" >&2
  exit 0
fi
if ! out=$("$prettier" --list-different --ignore-unknown "${existing[@]}"); then
  echo "check-format: 以下文件未按 Prettier 格式化(修复:pnpm format):" >&2
  printf '  %s\n' $out >&2
  exit 1
fi
