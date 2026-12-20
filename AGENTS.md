# AGENTS.md — starui 约定（面向 AI agent）

- 这是 Star 系列（StarPanel、StarBox 等）共用的界面库，以源码形态分发。改动会影响所有使用方：保持导出的接口兼容，破坏性改动要升主版本号并在提交说明里写清迁移方式。
- 组件不得包含任何应用的业务逻辑（登录状态、接口请求、应用名称）；需要的内容由应用通过 props 或插槽传入。
- 包管理器用 **pnpm**；测试 `pnpm test`，类型检查 `pnpm typecheck`，格式 `pnpm format`（Prettier：单引号、无分号、行宽 160）。换行统一 LF。
- 界面规则（有测试扫描本库源码）：不使用原生 `confirm` / `alert` / `prompt`；不使用原生 `title` 提示；未保存修改的对话框不能点外部直接关闭。
- **不得提交个人信息**：真实域名、IP、用户名、本机路径、私有项目名。举例用 `example.com`、`192.168.1.x`。钩子由 `scripts/install-hooks.sh` 安装，敏感词清单在不提交的 `.local/private-patterns.txt`；被拦下时改内容，不得用 `--no-verify` 绕过。
- 发布：改 `package.json` 版本号，打 tag `vX.Y.Z` 推送。
