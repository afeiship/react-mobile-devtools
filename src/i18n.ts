export type MobileDevtoolsLocale = 'zh-CN' | 'en-US';

export interface MobileDevtoolsMessages {
  fabLabel: string;
  closeLabel: string;
  copyUrl: { label: string; description: string };
  copyClean: { label: string; description: (param: string) => string };
  reload: { label: string; description: string };
  hide: { label: string; hint: (param: string) => string };
  copySuccess: string;
  copyFailed: string;
}

const zhCN: MobileDevtoolsMessages = {
  fabLabel: '打开调试工具',
  closeLabel: '关闭调试工具',
  copyUrl: { label: '复制当前页面 URL', description: '含 hash 全部参数' },
  copyClean: { label: '复制干净链接', description: (param) => `去掉 ${param}，对外分享用` },
  reload: { label: '刷新页面', description: '清空内存态重新挂载' },
  hide: { label: '隐藏入口', hint: (param) => `刷新或重新带 ${param} 参数即恢复` },
  copySuccess: '已复制到剪贴板',
  copyFailed: '复制失败，请手动复制',
};

const enUS: MobileDevtoolsMessages = {
  fabLabel: 'Open debug tools',
  closeLabel: 'Close debug tools',
  copyUrl: { label: 'Copy current URL', description: 'Includes hash and all query params' },
  copyClean: { label: 'Copy clean link', description: (param) => `Removes ${param}, safe to share` },
  reload: { label: 'Reload page', description: 'Clears in-memory state and remounts' },
  hide: { label: 'Hide entry', hint: (param) => `Reload or add ?${param} again to restore` },
  copySuccess: 'Copied to clipboard',
  copyFailed: 'Copy failed, please copy manually',
};

export const getMessages = (locale: MobileDevtoolsLocale): MobileDevtoolsMessages =>
  locale === 'en-US' ? enUS : zhCN;
