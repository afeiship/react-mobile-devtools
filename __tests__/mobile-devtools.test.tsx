import { afterEach, beforeEach, expect, test } from '@rstest/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MobileDevtools, buildCleanUrl, isTriggeredBySearch } from '../src';

let copied: string[] = [];

const mockClipboard = (writeText: (text: string) => Promise<void>) => {
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  });
};

beforeEach(() => {
  copied = [];
  window.localStorage.clear();
  window.history.replaceState({}, '', '/');
  document.body.style.overflow = '';
  mockClipboard(async (text) => {
    copied.push(text);
  });
});

afterEach(() => {
  document.body.style.overflow = '';
});

const setUrl = (path: string) => {
  window.history.replaceState({}, '', path);
};

const openPanel = async () => {
  fireEvent.click(await screen.findByRole('button', { name: '打开调试工具' }));
  return screen.getByRole('dialog');
};

test('没有触发参数与存储标记时不渲染任何内容', () => {
  render(<MobileDevtools />);
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('URL 带触发参数时显示悬浮入口，并写入 localStorage', async () => {
  setUrl('/home?devtools=1');
  render(<MobileDevtools />);

  const fab = await screen.findByRole('button', { name: '打开调试工具' });
  expect(fab).toBeInTheDocument();
  expect(fab).toHaveAttribute('aria-expanded', 'false');
  expect(window.localStorage.getItem('devtools')).toBe('1');
});

test('localStorage 已是开启状态时，不带参数也显示入口', async () => {
  window.localStorage.setItem('devtools', '1');
  render(<MobileDevtools />);

  expect(await screen.findByRole('button', { name: '打开调试工具' })).toBeInTheDocument();
});

test('?devtools=0 视为关闭，不显示入口', () => {
  setUrl('/home?devtools=0');
  render(<MobileDevtools />);

  expect(screen.queryByRole('button', { name: '打开调试工具' })).toBeNull();
  expect(window.localStorage.getItem('devtools')).toBeNull();
});

test('点击悬浮入口打开面板，展示标题、徽标与内置操作', async () => {
  setUrl('/home?devtools=1');
  render(<MobileDevtools />);

  const dialog = await openPanel();
  expect(dialog).toHaveAttribute('aria-modal', 'true');
  expect(dialog).toHaveAttribute('aria-label', 'DEBUG TOOLS');
  expect(screen.getByText('DEBUG TOOLS')).toBeInTheDocument();
  expect(screen.getByText('localStorage.devtools')).toBeInTheDocument();
  expect(screen.queryAllByText('复制当前页面 URL').length).toBeGreaterThan(0);
  expect(screen.getByRole('button', { name: /复制当前页面 URL/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /复制干净链接/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /刷新页面/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '隐藏入口' })).toBeInTheDocument();
  expect(screen.getByText('刷新或重新带 devtools 参数即恢复')).toBeInTheDocument();
});

test('复制当前页面 URL：包含 hash 与全部参数，面板保持打开并提示成功', async () => {
  setUrl('/detail?devtools=1&id=42#/tab/2');
  const onCopyCalls: string[] = [];
  render(<MobileDevtools onCopy={(text) => onCopyCalls.push(text)} />);

  await openPanel();
  fireEvent.click(screen.getByRole('button', { name: /复制当前页面 URL/ }));

  await waitFor(() => expect(copied).toEqual([window.location.href]));
  expect(copied[0]).toContain('devtools=1');
  expect(copied[0]).toContain('#/tab/2');
  expect(await screen.findByRole('status')).toHaveTextContent('已复制到剪贴板');
  expect(onCopyCalls).toEqual([window.location.href]);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

test('复制干净链接：去掉触发参数，保留其余参数与 hash', async () => {
  setUrl('/detail?devtools=1&id=42#/tab/2');
  render(<MobileDevtools />);

  await openPanel();
  fireEvent.click(screen.getByRole('button', { name: /复制干净链接/ }));

  await waitFor(() => expect(copied).toEqual([`${window.location.origin}/detail?id=42#/tab/2`]));
});

test('复制失败时提示手动复制，不触发 onCopy', async () => {
  setUrl('/home?devtools=1');
  mockClipboard(async () => {
    throw new Error('denied');
  });
  document.execCommand = () => false;
  let copiedCount = 0;
  render(<MobileDevtools onCopy={() => (copiedCount += 1)} />);

  await openPanel();
  fireEvent.click(screen.getByRole('button', { name: /复制当前页面 URL/ }));

  expect(await screen.findByRole('status')).toHaveTextContent('复制失败，请手动复制');
  expect(copiedCount).toBe(0);
});

test('刷新页面：调用 reload 并关闭面板', async () => {
  setUrl('/home?devtools=1');
  let reloaded = 0;
  render(<MobileDevtools reload={() => (reloaded += 1)} />);

  await openPanel();
  fireEvent.click(screen.getByRole('button', { name: /刷新页面/ }));

  expect(reloaded).toBe(1);
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('隐藏入口：移除存储标记、隐藏悬浮入口并触发 onHide', async () => {
  setUrl('/home?devtools=1');
  let hidden = 0;
  render(<MobileDevtools onHide={() => (hidden += 1)} />);

  await openPanel();
  fireEvent.click(screen.getByRole('button', { name: '隐藏入口' }));

  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByRole('button', { name: '打开调试工具' })).toBeNull();
  expect(window.localStorage.getItem('devtools')).toBeNull();
  expect(hidden).toBe(1);
});

test('隐藏入口后重新带参数（重新挂载）可恢复', async () => {
  setUrl('/home?devtools=1');
  const { unmount } = render(<MobileDevtools />);

  await openPanel();
  fireEvent.click(screen.getByRole('button', { name: '隐藏入口' }));
  unmount();

  render(<MobileDevtools />);
  expect(await screen.findByRole('button', { name: '打开调试工具' })).toBeInTheDocument();
});

test('自定义 items 完全替换内置操作，并支持关闭面板与危险样式', async () => {
  setUrl('/home?devtools=1');
  const clicked: string[] = [];
  render(
    <MobileDevtools
      defaultOpen
      items={[
        {
          id: 'custom',
          label: '自定义操作',
          description: '点完自动关闭',
          icon: 'copy',
          danger: true,
          onClick: () => {
            clicked.push('custom');
          },
        },
        {
          id: 'keep-open',
          label: '保持打开',
          icon: 'hide',
          closeOnClick: false,
          onClick: () => {
            clicked.push('keep-open');
          },
        },
      ]}
    />,
  );

  expect(await screen.findByRole('dialog')).toBeInTheDocument();
  expect(screen.queryByText('复制当前页面 URL')).toBeNull();
  expect(screen.queryByText('刷新页面')).toBeNull();

  const customButton = screen.getByRole('button', { name: /自定义操作/ });
  expect(customButton).toHaveClass('react-mobile-devtools__item--danger');
  fireEvent.click(customButton);
  expect(clicked).toEqual(['custom']);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

  fireEvent.click(screen.getByRole('button', { name: '打开调试工具' }));
  fireEvent.click(screen.getByRole('button', { name: /保持打开/ }));
  expect(clicked).toEqual(['custom', 'keep-open']);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

test('英文文案与自定义 triggerParam / storageKey', async () => {
  setUrl('/home?debug=1');
  render(<MobileDevtools triggerParam="debug" storageKey="my.debug" locale="en-US" />);

  expect(window.localStorage.getItem('my.debug')).toBe('1');
  fireEvent.click(await screen.findByRole('button', { name: 'Open debug tools' }));
  expect(screen.getByText('localStorage.my.debug')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Copy current URL/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Copy clean link/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Reload page/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Hide entry' })).toBeInTheDocument();
  expect(screen.getByText('Reload or add ?debug again to restore')).toBeInTheDocument();
});

test('关闭按钮、遮罩与 ESC 都能关闭面板', async () => {
  setUrl('/home?devtools=1');
  render(<MobileDevtools />);

  await openPanel();
  fireEvent.click(screen.getByRole('button', { name: '关闭调试工具' }));
  expect(screen.queryByRole('dialog')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: '打开调试工具' }));
  fireEvent.click(document.querySelector('.react-mobile-devtools__backdrop')!);
  expect(screen.queryByRole('dialog')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: '打开调试工具' }));
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('面板打开时锁定页面滚动，关闭后还原', async () => {
  setUrl('/home?devtools=1');
  render(<MobileDevtools />);

  await openPanel();
  expect(document.body.style.overflow).toBe('hidden');

  fireEvent.keyDown(document, { key: 'Escape' });
  expect(document.body.style.overflow).toBe('');
});

test('className / style / zIndex / portal=false 透传到根节点', async () => {
  window.localStorage.setItem('devtools', '1');
  const { container } = render(
    <MobileDevtools portal={false} className="my-devtools" zIndex={2000} />,
  );

  await screen.findByRole('button', { name: '打开调试工具' });
  const root = container.firstElementChild as HTMLElement;
  expect(root).toHaveAttribute('data-component', 'react-mobile-devtools');
  expect(root).toHaveClass('react-mobile-devtools');
  expect(root).toHaveClass('my-devtools');
  expect(root.style.getPropertyValue('--rmd-z-index')).toBe('2000');
});

test('默认通过 Portal 渲染到 document.body', async () => {
  window.localStorage.setItem('devtools', '1');
  const { container } = render(<MobileDevtools />);

  await screen.findByRole('button', { name: '打开调试工具' });
  expect(container).toBeEmptyDOMElement();
  expect(document.body.querySelector('.react-mobile-devtools')).not.toBeNull();
});

test('enabled 显式开启时无需 URL 参数或存储标记', async () => {
  render(<MobileDevtools enabled defaultOpen />);

  expect(await screen.findByRole('dialog')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '打开调试工具' })).toBeInTheDocument();
});

test('enabled={false} 时即使 URL 带参数也不显示入口', () => {
  setUrl('/home?devtools=1');
  render(<MobileDevtools enabled={false} />);

  expect(screen.queryByRole('button', { name: '打开调试工具' })).toBeNull();
  expect(window.localStorage.getItem('devtools')).toBeNull();
});

test('buildCleanUrl 只删除指定参数', () => {
  expect(buildCleanUrl('https://example.com/a?devtools=1&id=42#/tab', 'devtools')).toBe(
    'https://example.com/a?id=42#/tab',
  );
  expect(buildCleanUrl('https://example.com/a?devtools#top', 'devtools')).toBe(
    'https://example.com/a#top',
  );
  expect(buildCleanUrl('not a url', 'devtools')).toBe('not a url');
});

test('isTriggeredBySearch 识别开关值', () => {
  expect(isTriggeredBySearch('?devtools', 'devtools')).toBe(true);
  expect(isTriggeredBySearch('?devtools=1', 'devtools')).toBe(true);
  expect(isTriggeredBySearch('?devtools=0', 'devtools')).toBe(false);
  expect(isTriggeredBySearch('?devtools=false', 'devtools')).toBe(false);
  expect(isTriggeredBySearch('?id=1', 'devtools')).toBe(false);
});
