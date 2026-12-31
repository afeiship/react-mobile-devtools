# AGENTS.md

## Commands

- `pnpm run build` — 构建库（rslib：ESM + CJS + d.ts + css）
- `pnpm run dev` — Rspress 文档站开发服务器（不是库的 watch 构建），默认端口 4321
- `pnpm run test` — Rstest + Testing Library，单次运行
- `pnpm run test:watch` — Rstest 监听模式
- `pnpm run typecheck` — `tsc --noEmit`
- `pnpm run docs:build` — 构建静态文档站到 `doc_build/`，再执行 `scripts/stamp.mjs` 注入构建戳
- `pnpm run docs:preview` — 本地预览 `doc_build/`（同样使用 4321 端口）
- `pnpm run release` — release-it 发版（需全局 release-it 与 `GITHUB_TOKEN`，配置在 `.release-it.json`）

## 脚手架约定（来自 react-rslib-library 模板）

- `__sites__/` 是 Rspress 文档站源码，`docs/` 只放 AI 产出的 markdown，不参与构建。
- 文档站是 PWA：manifest 与 `sw.js` 在 `__sites__/public/`，`docs:build` 会用 `scripts/stamp.mjs` 给 html 打构建戳并把同一个 `build_hash` 写进 `sw.js`；升级提示组件在 `__sites__/_pwa-update.tsx`（下划线前缀，避免被当成页面）。
- PWA 更新提示依赖 SW 字节变化：`scripts/stamp.mjs` 用 `node:crypto` 对 `doc_build/` 的内容算指纹（排除 `sw.js`、HTML 先剥旧戳再计入）。**不要用 `@jswork/build-stamp` 的 `computeBuildHash`**——它只认 `name-hash.ext`（连字符），而 Rspress 产物是 `name.hash.ext`（点号），会导致指纹恒定、`sw.js` 永不更新、线上提示不弹出。
- 部署到 GitHub Pages 项目页时必须设 `DOC_BASE=/<repo-name>/`：`rspress.config.ts` 用它设置 base 并注入 `__DOC_BASE__`，PWA 的 manifest / icon 绝对路径也依赖它。
- CI：`.github/workflows/docs.yml` 在 push `main` 时依次执行 `pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm test`、`pnpm docs:build`、上传 `doc_build/` 并部署 Pages。脚本名是 `docs:build`，不要写成 `doc:build`。
- 发版：`.release-it.json` 里 `github.releaseNotes` 用 `${latestTag ? latestTag + '...main' : 'HEAD'}` 兼容仓库无 tag 的首次发版；`after:init` 的 `t2k` 会同步 GitHub topics 到 npm keywords，`after:bump` 会跑 `pnpm run build`。
- 命名：文件名 kebab-case，组件名 PascalCase，两者都由 `project_name` 推导，不手工改（`react-mobile-devtools` → `mobile-devtools.tsx` + `MobileDevtools`）。
- 产物：`lib` 拆成 esm / cjs 两项，`dist/index.js` + `dist/index.cjs`，`exports` 用 `import` / `require` 条件区分；`"type": "module"` 下 CJS 必须是 `.cjs` 后缀。d.ts 只在 esm 项生成（两种格式共用同一批文件，避免并发写）。
- 样式：`src/style.css` 是独立产物，组件里**不要** `import './style.css'`；由 rslib `output.copy` 拷到 `dist/style.css`（只挂在 esm 项），文档站通过 `__sites__/tailwind.css` 里的 `@import` 引入，再由 `globalStyles` 挂载。
- props 的 JSDoc 会被 `@rspress/plugin-api-docgen` 抽成 API 表格，必须写中文说明，默认值用 `@default`。
- 文档根目录是 `__sites__`（不是 `docs/`）。demo 写在 ```` ```jsx preview ```` 代码块里，`export default` 一个无 props 的组件；文档里的包名 import 通过 Rspress 别名指向 `src/`，改源码即时生效。
- 文档 demo 使用 Tailwind CSS class 写布局。Tailwind v4 在 `__sites__/tailwind.css` 引入（同时引入 `src/style.css`），`rspress.config.ts` 通过 `globalStyles` 与 `pluginTailwindcss()` 接入。Tailwind 会直接扫描 `.mdx` 文本，因此 class 要写成完整静态字符串，不要拼接。
- 文档站开发/预览端口在 `rspress.config.ts` 的 `builderConfig.server.port` 固定为 4321，避免占用常见的 3000；命令行仍可用 `--port` 临时覆盖。
- 类名前缀统一用包名，并同步写到 `data-component` 上。
- 测试放 `__tests__/`，用 `@rstest/core` 的 `expect/test`，不要引 vitest；`__tests__/rstest.setup.ts` 里已显式 `afterEach(cleanup)`，别删。配置见 `rstest.config.ts`。

## 组件约定（MobileDevtools）

- 组件名 `MobileDevtools`，源文件 `src/mobile-devtools.tsx`，样式固定 `src/style.css`，由 `src/index.tsx` 具名导出（组件 + props/item/icon/locale 类型 + `buildCleanUrl` / `isTriggeredBySearch` 工具函数），不加 default export。
- 类名前缀统一 `react-mobile-devtools`，根节点带 `data-component="react-mobile-devtools"`；元素用 `__fab`、`__sheet`、`__item` 这类 BEM 写法，修饰符用 `--danger`。
- 主题全部走 `.react-mobile-devtools` 上的 CSS 变量（`--rmd-*`），新增颜色/尺寸先加变量再引用，不要在规则里写死；文档站「样式」一节与 README 的变量表要同步。
- 入口可见性逻辑集中在 `src/mobile-devtools.tsx` 的 effect 里：`enabled` 显式指定优先，否则 URL 参数优先于 `localStorage`；SSR / 首帧返回 `null`，状态只在 effect 里计算。
- 文案统一放 `src/i18n.ts`，`zh-CN` 与 `en-US` 两份要同步增删字段（`MobileDevtoolsMessages` 会约束）。
- 内置操作清单在 `builtinItems`：复制当前 URL（`closeOnClick: false`）、复制干净链接（`closeOnClick: false`）、刷新页面；`items` 传入时整体替换。
- 组件测试用 `history.replaceState` 设置 URL、用 `Object.defineProperty(navigator, 'clipboard', ...)` 模拟剪贴板，并在 `beforeEach` 清空 `localStorage`。
- 文档 demo 预览里用 `enabled` 让入口直接可见、`portal={false}` + `lockScroll={false}` 让 fixed 元素相对模拟手机框定位，并给每个 demo 单独设 `storageKey`，避免同源 demo 互相影响。

## Docs

- Rslib: https://rslib.rs/llms.txt
- Rsbuild: https://rsbuild.rs/llms.txt
- Rspress: https://rspress.rs/llms.txt
- Rstest: https://rstest.rs/llms.txt
- Tailwind CSS: https://tailwindcss.com/docs
- Rspress + Tailwind CSS: https://rspress.rs/ui/tailwindcss
