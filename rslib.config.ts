import { readFileSync } from 'node:fs';
import * as path from 'node:path';
import { pluginReact } from '@rsbuild/plugin-react';
import { defineConfig } from '@rslib/core';

const pkg = JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf8'));

// rslib 内置的 lib 级 banner，不需要额外插件。
// 只注入 js/dts：CSS 的 banner 会和压缩阶段抢同一个 dist/style.css，约一半概率把文件写成
// 「没有 banner + 尾部重复一段」的坏样式（`}}__toast,…` 这种残片），消费方按严格 CSS 解析
// 会直接报 `Missing opening {`；1.0.2 就是这样发出去的。
const meta = [pkg.name, `v${pkg.version}`, pkg.license, pkg.homepage || pkg.repository?.url]
  .filter(Boolean)
  .join(' | ');
const BANNER = `/*! ${meta} */`;

export default defineConfig({
  // bundle: false 表示只做语法降级与转译，保留模块结构，产物更贴近源码、便于 tree-shaking
  bundle: false,
  banner: { js: BANNER, dts: BANNER },
  output: {
    target: 'web',
    // js 不压，保持可读便于排查
    minify: false,
  },
  plugins: [pluginReact()],
  lib: [
    {
      format: 'esm',
      // 声明文件两种格式共用同一批 .d.ts，只在 esm 这一项生成，避免两个 lib 并发写同一个文件
      dts: true,
      output: {
        filename: { js: '[name].js' },
        // CSS 单独产出成 dist/style.css，不通过 JS side-effect import 注入；
        // 使用方自己 `import '<pkg>/style.css'`。copy 只挂在 esm 项里，避免重复拷贝。
        // 压缩阶段仍然要开：copy 是文件级拷贝，只有进了压缩阶段才有产物层的 CSS 优化。
        minify: { js: false, css: true },
        copy: [{ from: 'src/style.css', to: 'style.css' }],
      },
    },
    {
      format: 'cjs',
      dts: false,
      // 包是 "type": "module"，cjs 产物必须用 .cjs 后缀，否则会被当成 ESM 解析
      output: { filename: { js: '[name].cjs' } },
    },
  ],
});
