# starui · `@star/ui`

Star 系列应用共用的界面组件、应用外壳与样式令牌。技术栈：React 19、TypeScript、Tailwind CSS 4、Radix、motion。

本库以**源码形态**分发：不预编译，由使用方的 Vite 与 Tailwind 直接编译，这样每个应用都按自己的构建目标编译，改起来也方便。

## 包含什么

| 分类              | 内容                                                                                                                                                             |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 基础组件 `ui/`    | Button、Badge、Card、Input / Textarea、Label / Field、Select、Switch、Popover、Tooltip / TruncateText、Dialog、ConfirmPrompt / useConfirm、ContextMenu、Skeleton |
| 应用外壳 `shell/` | AppShell（侧栏导航 + 顶栏 + 手机抽屉）、SidebarAccount、TopBar、Logo、ThemeToggle、AccentPicker、MobileDrawer、ErrorBoundary                                     |
| 图表 `charts/`    | LineChart（无依赖折线图）                                                                                                                                        |
| 工具 `lib/`       | cn、motion 动效参数、主题与主题色、favicon、copyText、formatSize / formatTime / formatDuration                                                                   |
| 样式              | `styles.css`：设计令牌（亮/暗主题、6 种主题色）、基础样式、`glass` / `bg-brand` 等工具类                                                                         |
| 规则检查          | `test-guards`：禁止原生对话框、禁止原生 `title` 提示                                                                                                             |
| 旧浏览器补丁      | `polyfills`：AbortSignal.any、Array.at、crypto.randomUUID 等                                                                                                     |

## 在应用中使用

1. 依赖（按 tag 固定版本，私有仓库需本机 git 已能访问 GitHub）：

   ```json
   "dependencies": { "@star/ui": "github:huanfeng/starui#v0.1.0" }
   ```

   同时安装 `package.json` 中 `peerDependencies` 列出的库。本地同时修改 starui 时，可临时用 `pnpm link ../starui`。

2. 入口：

   ```ts
   import '@star/ui/polyfills'
   import '@star/ui/styles.css'
   import { configureTheme, initAccent, initTheme } from '@star/ui'

   configureTheme({ storagePrefix: 'myapp' }) // 本地存储 key 的前缀，避免同域名下多个应用互相覆盖
   initTheme()
   initAccent()
   ```

   首帧前的主题脚本（避免深色模式闪白）可用 `themeInitScript('myapp')` 生成，放进 `public/theme-init.js`，再在 `index.html` 里引用。

3. 外壳：

   ```tsx
   <AppShell
     brand={<Logo name="MyApp" />}
     nav={[{ items: [{ to: '/', label: '概览', icon: Gauge, end: true }] }]}
     sidebarFooter={<SidebarAccount username={user} onLogout={logout} />}
   />
   ```

   页面用 `<TopBar title="…" actions={…} />` 把标题和操作放进顶栏。

4. 规则检查（应用的 `src/test-guards.test.ts`）：

   ```ts
   import { findNativeDialogs, findNativeTitles } from '@star/ui/test-guards'
   const files = import.meta.glob('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
   it('界面规则', () => {
     expect(findNativeDialogs(files)).toEqual([])
     expect(findNativeTitles(files)).toEqual([])
   })
   ```

## 开发

```bash
pnpm install
pnpm test        # 组件与规则检查测试
pnpm typecheck
pnpm format
scripts/install-hooks.sh   # 安装 pre-commit / pre-push 钩子（个人信息与格式检查）
```

发布：更新 `package.json` 的 `version`，提交后打 tag `vX.Y.Z` 并推送；使用方改依赖里的 tag。

## 界面约定

- 不使用浏览器自带的 `confirm` / `alert` / `prompt`，一律用 `useConfirm` / `Dialog`。
- 悬停提示用 `Tooltip`、`Button` 的 `tooltip` 属性或 `TruncateText`，不用原生 `title`；图标按钮需要 `aria-label`。
- 有未保存修改的 `Dialog`：点外部或按 Esc 不直接关闭，点「X」/「取消」先确认是否放弃修改。
- 界面文案用中文；布局需在手机宽度（360/390/430）下无横向溢出。

## 许可证

[MIT](LICENSE)
