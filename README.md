# react-mobile-devtools

Mobile React debug sheet with copy-link, hard reload, and entry toggle.

在连不上电脑、开不了 vConsole 的手机真机或内嵌 WebView 里，右下角悬浮一个虫子按钮，点开底部面板即可：

- **复制当前页面 URL**：原样复制 `location.href`，含 hash 与全部参数
- **复制干净链接**：删掉 `devtools` 触发参数，其余参数与 hash 保留，适合对外分享
- **刷新页面**：`location.reload()` 清掉页面内存态重新挂载
- **隐藏入口**：移除 `localStorage` 标记并收起入口，刷新或重新带参数即恢复

入口由 URL 参数与 `localStorage` 控制，接入方不需要改路由；面板用 Portal 渲染到 `body`，不受父级 `transform` 与堆叠上下文影响；操作项图标直接写 emoji（悬浮入口仍用内置线稿 SVG），文案内置中文，样式全部走 CSS 变量。

文档站：<https://afeiship.github.io/react-mobile-devtools/>

## 安装

```bash
pnpm add @jswork/react-mobile-devtools
```

样式是独立产物，需要显式引入：

```tsx
import { MobileDevtools } from '@jswork/react-mobile-devtools';
import '@jswork/react-mobile-devtools/style.css';

export default function App() {
  return (
    <>
      <YourApp />
      <MobileDevtools />
    </>
  );
}
```

在手机或 WebView 里打开 `https://your.site/?devtools=1`，右下角出现悬浮入口并记住到本机；之后不带参数访问也会保留。

## 入口规则

| 条件 | 行为 |
| --- | --- |
| URL 带 `?devtools` / `?devtools=1` / `?devtools=true` | 显示入口，`localStorage.devtools = '1'` |
| URL 带 `?devtools=0` / `?devtools=false` | 不开启，不写存储 |
| URL 无参数且 `localStorage.devtools === '1'` | 显示入口 |
| 点击「隐藏入口」 | 移除 `localStorage.devtools` 并隐藏；带参数的页面刷新即恢复 |
| 传入 `enabled` | 跳过以上判断，按 `enabled` 直接显示 / 隐藏 |

## Props

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `string` | `'DEBUG TOOLS'` | 面板标题 |
| `enabled` | `boolean` | — | 强制指定入口是否可见；不传则自动判断 |
| `triggerParam` | `string` | `'devtools'` | 触发入口的 URL 参数名 |
| `storageKey` | `string` | `'devtools'` | `localStorage` 存储键，头部徽标同步显示 |
| `items` | `MobileDevtoolsItem[]` | 内置三项 | 传入后整体替换内置操作 |
| `showStorageKey` | `boolean` | `true` | 是否显示头部 `localStorage.xxx` 徽标 |
| `draggable` | `boolean` | `true` | 面板顶部把手是否可下拉关闭 |
| `defaultOpen` | `boolean` | `false` | 入口可见时是否默认展开面板 |
| `portal` | `boolean` | `true` | 是否渲染到 `document.body` |
| `zIndex` | `number` | `1000` | 层级，写入 `--rmd-z-index` |
| `lockScroll` | `boolean` | `true` | 面板打开时是否锁定页面滚动 |
| `onCopy` | `(text: string) => void` | — | 复制成功后的回调 |
| `onHide` | `() => void` | — | 点击「隐藏入口」后的回调 |
| `reload` | `() => void` | `location.reload()` | 自定义刷新行为 |
| `className` / `style` | — | — | 透传到根节点 |

`items` 每一项支持 `id`、`label`、`description`、`icon`（直接写 emoji）、`danger`、`closeOnClick`、`onClick`（可为异步）。完整说明与可交互示例见文档站。

## 样式变量

公开变量只有 7 个，改三个色值就能换肤（浅色主题同样成立）：

```css
.react-mobile-devtools {
  --rmd-bg: #12161f;      /* 面板底色，卡片/描边/入口底色由它派生 */
  --rmd-text: #f2f5fa;    /* 主文字色，次要文字与描边按它做透明叠加 */
  --rmd-accent: #8db0ff;  /* 链接与焦点描边 */
  --rmd-radius: 26px;     /* 面板顶部圆角 */
  --rmd-fab-bottom: 28px; /* 入口距底部，自动叠加安全区 */
  --rmd-duration: 480ms;  /* 进出时长，列表错峰也按它换算 */
  --rmd-z-index: 1000;    /* 也可用 zIndex prop */
}
```

内部 4 个派生变量（`--rmd-surface`、`--rmd-muted`、`--rmd-line`、`--rmd-ease`）一般不用动。完整说明见文档站「样式」一节。

## 本地开发

```bash
pnpm install
pnpm dev          # Rspress 文档站（改 src 即时热更新，默认 http://localhost:4321/）
pnpm test         # Rstest + Testing Library
pnpm typecheck    # tsc --noEmit
pnpm build        # rslib 构建 dist/（ESM + CJS + d.ts + css）
pnpm docs:build   # 静态文档站到 doc_build/，并注入构建戳
pnpm docs:preview # 本地预览 doc_build/
```

文档里的 `` ```jsx preview `` 代码块会被实时编译成组件预览 —— 不需要单独的 example 工程，也不用 iframe 套壳。demo 用 Tailwind CSS v4 写布局（`__sites__/tailwind.css` 引入 Tailwind 并带入 `src/style.css`，由 `rspress.config.ts` 的 `globalStyles` 与 `pluginTailwindcss()` 接入）。

## 目录

```text
├── src/
│   ├── mobile-devtools.tsx      组件本体 + props / item 类型（含图标与中文文案）
│   ├── url.ts                   触发参数判断与干净链接生成
│   ├── clipboard.ts             剪贴板复制与降级
│   ├── style.css                组件样式（独立产物）
│   └── index.tsx                对外出口
├── __sites__/                   Rspress 文档站（mdx + demo + PWA）
│   ├── index.mdx                介绍（hero 里是真组件）
│   ├── getting-started.mdx      安装 · 接入 · 真机验证 · 检查清单
│   ├── examples.mdx             浅色列表页 / 深色阅读页 / 自定义 items
│   ├── api.mdx                  props、item、工具函数 playground
│   ├── styling.mdx              7 个变量、深浅配色、旧变量映射
│   ├── faq.mdx                  对比、坑位、升级说明、更新日志
│   ├── _pwa-update.tsx          SW 注册 + 新版本提示（@jswork/react-pwa-promotion/native）
│   ├── tailwind.css             文档站全局样式（Tailwind + 组件样式）
│   └── public/                  sw.js、manifest.webmanifest、icon-{192,512}.png
├── __tests__/mobile-devtools.test.tsx
├── docs/                        AI 协作产出的 markdown，不参与构建
├── scripts/stamp.mjs            给文档站 html 与 sw.js 打构建戳
├── rslib.config.ts              库构建配置
└── rspress.config.ts            文档站配置
```

## 约定

- 单组件库：组件在 `src/mobile-devtools.tsx`，样式固定 `src/style.css`，由 `src/index.tsx` 具名导出。
- 产物：`lib` 拆成 esm / cjs 两项，`dist/index.js` + `dist/index.cjs`，`exports` 用 `import` / `require` 条件区分；`"type": "module"` 下 CJS 必须是 `.cjs` 后缀。d.ts 只在 esm 项生成。
- 样式不随 JS 注入：构建时 `output.copy` 产出 `dist/style.css`，用 `exports["./style.css"]` 暴露，使用方显式 `import '@jswork/react-mobile-devtools/style.css'`。
- props 的 JSDoc（中文说明 + `@default`）会被 `@rspress/plugin-api-docgen` 抽成文档站 API 表格；改动 props 时同步维护注释与 README 的 Props 表。
- 类名统一以 `react-mobile-devtools` 为前缀并落到根节点 `data-component` 上；BEM 风格 `__element` 与 `--modifier`。
- 文档站源码在 `__sites__/`；`docs/` 只放 AI 生成的 markdown。
- 文档站是 PWA：`__sites__/public/` 下的 `manifest.webmanifest`、图标与 `sw.js` 原样发布；`docs:build` 末尾 `scripts/stamp.mjs` 用 `node:crypto` 对 `doc_build/` 内容算指纹，给每个 html 打构建戳并把同一个 `build_hash` 写进 `sw.js`。**SW 里不要调 `skipWaiting()`**，新版本提示由 `@jswork/react-pwa-promotion/native` 负责。
- CI（`.github/workflows/docs.yml`）在 push 到 `main` 时依次跑 `typecheck`、`test`、`docs:build`（`DOC_BASE=/react-mobile-devtools/`）并部署 GitHub Pages。

## 发版

`package.json` 带 `"private": true`，`pnpm release` 只打 tag 与 GitHub Release，不推 npm。要发布到 npm 时删掉 `private` 字段、确认 npm 已登录且对 `@jswork` scope 有权限后再执行 `pnpm release`。

`release-it` 用的是全局安装的版本，GitHub Release 依赖 `gh` 登录态或 `GITHUB_TOKEN`。
