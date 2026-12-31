# AGENTS.md

## Commands

- `pnpm run build` — 构建库（rslib：ESM + d.ts + css，产出到 `dist/`）
- `pnpm run dev` — 监听模式构建库
- `pnpm run test` — Rstest + Testing Library
- `pnpm run typecheck` — `tsc --noEmit`
- `pnpm run doc` — Rspress 文档站开发服务器（默认 5190 端口）
- `pnpm run doc:build` — 构建静态文档站到 `doc_build/`
- `pnpm run release` — release-it 发版（全局安装，配置在 `.release-it.json`）

## 组件约定

- 组件名 `MobileDevtools`，源文件 `src/mobile-devtools.tsx`，样式固定 `src/style.css`，由 `src/index.tsx` 具名导出（组件 + props/item 类型 + `buildCleanUrl` / `isTriggeredBySearch` 工具函数），不加 default export。
- 组件内**不要** `import './style.css'`：样式由 rslib `output.copy` 拷成 `dist/style.css`，文档站用 `globalStyles` 挂载。
- 类名前缀统一 `react-mobile-devtools`，根节点带 `data-component="react-mobile-devtools"`；元素用 `__header`、`__item` 这类 BEM 写法，修饰符用 `--danger`。
- 主题全部走 `.react-mobile-devtools` 上的 CSS 变量（`--rmd-*`），新增颜色/尺寸先加变量再引用，不要在规则里写死。
- props 的 JSDoc 会被 `@rspress/plugin-api-docgen` 抽成 API 表格，必须写中文说明，默认值用 `@default`；新增或改动 props 同步更新 `README.md` 的 Props 表。
- 入口可见性逻辑集中在 `src/mobile-devtools.tsx` 的 effect 里：`enabled` 显式指定优先，否则 URL 参数优先于 `localStorage`；SSR / 首帧返回 `null`，状态只在 effect 里计算。
- 文案统一放 `src/i18n.ts`，`zh-CN` 与 `en-US` 两份要同步增删字段（`MobileDevtoolsMessages` 会约束）。
- 内置操作清单在 `builtinItems`：复制当前 URL（`closeOnClick: false`）、复制干净链接（`closeOnClick: false`）、刷新页面；`items` 传入时整体替换。
- 测试放 `__tests__/`，用 `@rstest/core` 的 `expect/test`，不要引 vitest；`__tests__/rstest.setup.ts` 里已显式 `afterEach(cleanup)`，别删。组件测试用 `history.replaceState` 设置 URL、用 `Object.defineProperty(navigator, 'clipboard', ...)` 模拟剪贴板，并在 `beforeEach` 清空 `localStorage`。
- 文档站源码在 `__sites__/`，`docs/` 只放 AI 产出的 markdown，不参与构建。
- 文档用 mdx，demo 写在 ```` ```jsx preview ```` 代码块里，`export default` 一个无 props 的组件；预览里用 `enabled` 让入口直接可见，并给每个 demo 单独设 `storageKey`，避免同源 demo 互相影响。
- 文档站是 PWA：`manifest.webmanifest`、图标与 `sw.js` 在 `__sites__/public/`，`doc:build` 会用 `scripts/stamp.mjs` 给 html 打构建戳并把同一个 `build_hash` 写进 `sw.js`；升级提示组件在 `__sites__/_pwa-update.tsx`（下划线前缀，避免被当成页面）。SW 不要 `skipWaiting()`。
- 文档站部署在 GitHub Pages 项目页，CI 里 `DOC_BASE=/react-mobile-devtools/`，`rspress.config.ts` 的 `base` 读这个环境变量；本地开发保持默认 `/`。

## Docs

- Rslib: https://rslib.rs/llms.txt
- Rsbuild: https://rsbuild.rs/llms.txt
- Rspress: https://rspress.rs/llms.txt
- Rstest: https://rstest.rs/llms.txt
