# react-mobile-devtools

Mobile React debug sheet with copy-link, hard reload, and entry toggle.

在连不上电脑、开不了 vConsole 的手机真机或内嵌 WebView 里，右下角悬浮一个虫子按钮，点开底部面板即可：

- **复制当前页面 URL**：原样复制 `location.href`，含 hash 与全部参数
- **复制干净链接**：删掉 `devtools` 触发参数，其余参数与 hash 保留，适合对外分享
- **刷新页面**：`location.reload()` 清掉页面内存态重新挂载
- **隐藏入口**：移除 `localStorage` 标记并收起入口，刷新或重新带参数即恢复

入口由 URL 参数与 `localStorage` 控制，接入方不需要改路由；面板用 Portal 渲染到 `body`，不受父级 `transform` 与堆叠上下文影响；文案内置中英文，样式全部走 CSS 变量。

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
| `locale` | `'zh-CN' \| 'en-US'` | `'zh-CN'` | 内置文案语言 |
| `items` | `MobileDevtoolsItem[]` | 内置三项 | 传入后整体替换内置操作 |
| `showStorageKey` | `boolean` | `true` | 是否显示头部 `localStorage.xxx` 徽标 |
| `defaultOpen` | `boolean` | `false` | 入口可见时是否默认展开面板 |
| `portal` | `boolean` | `true` | 是否渲染到 `document.body` |
| `zIndex` | `number` | `1000` | 层级，写入 `--rmd-z-index` |
| `lockScroll` | `boolean` | `true` | 面板打开时是否锁定页面滚动 |
| `onCopy` | `(text: string) => void` | — | 复制成功后的回调 |
| `onHide` | `() => void` | — | 点击「隐藏入口」后的回调 |
| `reload` | `() => void` | `location.reload()` | 自定义刷新行为 |
| `className` / `style` | — | — | 透传到根节点 |

`items` 每一项支持 `id`、`label`、`description`、`icon`（内置名或 React 元素）、`danger`、`closeOnClick`、`onClick`（可为异步）。完整说明与可交互示例见文档站。

## 样式变量

所有外观由 `.react-mobile-devtools` 上的 CSS 变量控制，覆盖变量即可换肤，例如：

```css
.react-mobile-devtools {
  --rmd-sheet-bg: #10131a;
  --rmd-accent: #7aa2ff;
  --rmd-fab-bg: #2a303c;
  --rmd-fab-bottom: 28px;
  --rmd-z-index: 1000;
}
```

完整变量表（底色、边框、文字、图标、安全区偏移、圆角、最大宽度等）见文档站「样式」一节。

## 本地开发

```bash
pnpm install
pnpm doc        # 文档站，http://localhost:5190/mobile-devtools
pnpm test       # Rstest + Testing Library
pnpm typecheck  # tsc --noEmit
pnpm build      # rslib 构建 dist/
pnpm doc:build  # 静态文档站到 doc_build/
```

## 目录

```text
├── src/
│   ├── mobile-devtools.tsx      组件本体 + props / item 类型
│   ├── icons.tsx                内置 SVG 图标
│   ├── i18n.ts                  中英文案
│   ├── url.ts                   触发参数判断与干净链接生成
│   ├── clipboard.ts             剪贴板复制与降级
│   ├── style.css                组件样式（独立产物）
│   └── index.tsx                对外出口
├── __sites__/                   Rspress 文档站（__sites__/mobile-devtools.mdx）
├── __tests__/mobile-devtools.test.tsx
├── docs/                        AI 协作产出的 markdown，不参与构建
├── scripts/stamp.mjs            给文档站 html 与 sw.js 打构建戳
├── rslib.config.ts              库构建配置
└── rspress.config.ts            文档站配置
```

## 约定

- 单组件库：组件在 `src/mobile-devtools.tsx`，样式固定 `src/style.css`，由 `src/index.tsx` 具名导出。
- 样式不随 JS 注入：`output.copy` 产出 `dist/style.css`，通过 `exports["./style.css"]` 暴露，使用方显式 `import '@jswork/react-mobile-devtools/style.css'`。
- props 的 JSDoc 会被 `@rspress/plugin-api-docgen` 抽成文档站 API 表格，改动 props 时同步维护注释与 `@default`。
- 类名统一以 `react-mobile-devtools` 为前缀并落到根节点 `data-component` 上；BEM 风格 `__element` 与 `--modifier`。
- 文档站源码在 `__sites__/`；`docs/` 只放 AI 生成的 markdown。
- 文档站是 PWA：`__sites__/public/` 下的 `manifest.webmanifest`、图标与 `sw.js` 原样发布；`doc:build` 末尾 `scripts/stamp.mjs` 给 html 打构建戳并把同一个 `build_hash` 写进 `sw.js`。**SW 里不要调 `skipWaiting()`**，新版本提示由 `@jswork/react-pwa-promotion/native` 负责。
- CI（`.github/workflows/docs.yml`）在 push 到 `main` 时跑 `typecheck`、`test`、`doc:build` 并部署 GitHub Pages，`DOC_BASE=/react-mobile-devtools/`；`pnpm/action-setup@v4` 不写 `version`，交给 `packageManager` 字段。

## 发版

`package.json` 带 `"private": true`，`pnpm release` 只打 tag 与 GitHub Release，不推 npm。要发布到 npm 时删掉 `private` 字段、确认 npm 已登录且对 `@jswork` scope 有权限后再执行 `pnpm release`。

`release-it` 用的是全局安装的版本，GitHub Release 依赖 `gh` 登录态或 `GITHUB_TOKEN`。
