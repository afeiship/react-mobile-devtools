import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { copyToClipboard } from './clipboard';
import { buildCleanUrl, isTriggeredBySearch } from './url';

/**
 * 面板里的一个操作项。
 */
export interface MobileDevtoolsItem {
  /**
   * 唯一标识，同时用作 React key
   */
  id: string;
  /**
   * 主标题
   */
  label: string;
  /**
   * 副标题说明
   */
  description?: string;
  /**
   * 左侧图标，直接写 emoji
   * @default '🔧'
   */
  icon?: string;
  /**
   * 是否用危险色（红色）高亮
   * @default false
   */
  danger?: boolean;
  /**
   * 点击后是否自动关闭面板；复制类操作可设为 false 以保留面板并展示提示
   * @default true
   */
  closeOnClick?: boolean;
  /**
   * 点击回调，支持异步
   */
  onClick?: () => void | Promise<void>;
}

export interface MobileDevtoolsProps {
  /**
   * 面板标题
   * @default 'DEBUG TOOLS'
   */
  title?: string;
  /**
   * 强制指定入口是否可见；不传时按 URL 参数与 localStorage 自动判断
   */
  enabled?: boolean;
  /**
   * 触发入口的 URL 参数名：地址带上 `?devtools` 即开启入口并写入 localStorage
   * @default 'devtools'
   */
  triggerParam?: string;
  /**
   * localStorage 存储键：入口开启后写为 `'1'`，点击“隐藏入口”时移除
   * @default 'devtools'
   */
  storageKey?: string;
  /**
   * 自定义面板操作项；传入后完全替换内置的“复制 URL / 复制干净链接 / 刷新页面”三项
   */
  items?: MobileDevtoolsItem[];
  /**
   * 是否在面板头部展示 localStorage 键名徽标
   * @default true
   */
  showStorageKey?: boolean;
  /**
   * 入口可见时是否默认展开面板
   * @default false
   */
  defaultOpen?: boolean;
  /**
   * 是否通过 Portal 渲染到 document.body，避免被父级堆叠上下文或 transform 影响
   * @default true
   */
  portal?: boolean;
  /**
   * 层级（z-index）
   * @default 1000
   */
  zIndex?: number;
  /**
   * 面板打开时是否锁定页面滚动
   * @default true
   */
  lockScroll?: boolean;
  /**
   * 是否允许在面板把手上向下拖动关闭
   * @default true
   */
  draggable?: boolean;
  /**
   * 复制成功后的回调，参数为实际复制进剪贴板的文本
   */
  onCopy?: (text: string) => void;
  /**
   * 点击“隐藏入口”后的回调
   */
  onHide?: () => void;
  /**
   * 自定义刷新行为，默认调用 `window.location.reload()`
   */
  reload?: () => void;
  /**
   * 根节点类名
   */
  className?: string;
  /**
   * 根节点样式；可配合 CSS 变量覆盖主题，如 `--rmd-z-index`、`--rmd-fab-bottom`
   */
  style?: CSSProperties;
}

const CLASS_NAME = 'react-mobile-devtools';

/** 操作项与关闭按钮直接用 emoji，不引第三方图标库 */
const ICON = {
  copy: '📋',
  link: '🔗',
  refresh: '🔄',
  tool: '🔧',
  close: '✕',
};

/** 悬浮入口的主图标仍用线稿 SVG：emoji 的虫子在这套深色面板里太花 */
const FabIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M9 7V6a3 3 0 0 1 6 0v1" />
    <rect x="7" y="7" width="10" height="12.5" rx="5" />
    <path d="M12 7v12.5" />
    <path d="M3.5 11H7M3.5 15H7M17 11h3.5M17 15h3.5M5 19.5l2.3-2M19 19.5l-2.3-2" />
  </svg>
);

const TEXT = {
  fab: '打开调试工具',
  close: '关闭调试工具',
  copyUrl: { label: '复制当前页面 URL', description: '含 hash 参数' },
  copyClean: { label: '复制干净链接', description: (param: string) => `去掉 ${param}` },
  reload: { label: '刷新页面', description: '重新挂载' },
  hide: '隐藏入口',
  hideHint: (param: string) => `刷新或重新带 ${param} 参数即恢复`,
  copied: '已复制到剪贴板',
  copyFailed: '复制失败，请手动复制',
};

/** 面板退场动画结束后再清掉拖拽留下的内联位移 */
const CLEAR_TRANSFORM_DELAY = 700;
/** 提示条淡出后再卸载 */
const TOAST_EXIT_DELAY = 240;

const defaultReload = () => window.location.reload();

export const MobileDevtools = ({
  title = 'DEBUG TOOLS',
  enabled,
  triggerParam = 'devtools',
  storageKey = 'devtools',
  items,
  showStorageKey = true,
  defaultOpen = false,
  portal = true,
  zIndex = 1000,
  lockScroll = true,
  draggable = true,
  onCopy,
  onHide,
  reload,
  className,
  style,
}: MobileDevtoolsProps) => {
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastExitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const transformTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const dragRef = useRef({ active: false, startY: 0, dy: 0, startTime: 0, height: 0 });

  // 入口可见性：enabled 显式指定时直接生效；否则 URL 参数优先（带参数即开启并写入
  // localStorage），不带走 localStorage 里的标记
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (enabled !== undefined) {
      setVisible(enabled);
      if (enabled && defaultOpen) setOpen(true);
      return;
    }

    let visibleByConfig = false;
    const triggeredByUrl = isTriggeredBySearch(window.location.search, triggerParam);

    try {
      if (triggeredByUrl) {
        window.localStorage.setItem(storageKey, '1');
      }
      visibleByConfig = triggeredByUrl || window.localStorage.getItem(storageKey) === '1';
    } catch {
      // 隐私模式或 WebView 禁用 localStorage 时，仍按 URL 参数决定当前会话
      visibleByConfig = triggeredByUrl;
    }

    setVisible(visibleByConfig);
    if (visibleByConfig && defaultOpen) setOpen(true);
  }, [enabled, triggerParam, storageKey, defaultOpen]);

  // 面板打开时锁定页面滚动，关闭或卸载时还原
  useEffect(() => {
    if (!open || !lockScroll || typeof document === 'undefined') return;

    const { body } = document;
    const previous = body.style.overflow;
    body.style.overflow = 'hidden';
    return () => {
      body.style.overflow = previous;
    };
  }, [open, lockScroll]);

  // ESC 关闭
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  // 面板每次打开都从干净的 transform 起步（上一次可能是拖拽留下的内联位移）
  useEffect(() => {
    if (!open) return;
    const sheet = sheetRef.current;
    if (!sheet) return;
    sheet.style.transform = '';
  }, [open]);

  // 卸载时清掉所有定时器
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (toastExitTimer.current) clearTimeout(toastExitTimer.current);
      if (transformTimer.current) clearTimeout(transformTimer.current);
    },
    [],
  );

  const showToast = useCallback((message: string) => {
    if (toastExitTimer.current) clearTimeout(toastExitTimer.current);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    // 先插入节点再翻到可见态，保证淡入有过渡而不是直接出现
    requestAnimationFrame(() => setToastVisible(true));
    toastTimer.current = setTimeout(() => {
      setToastVisible(false);
      toastExitTimer.current = setTimeout(() => setToast(null), TOAST_EXIT_DELAY);
    }, 1600);
  }, []);

  const handleCopy = useCallback(
    async (text: string) => {
      // http://localhost 等非安全上下文里 navigator.clipboard 不存在，需要兜底
      const ok = await copyToClipboard(text);
      showToast(ok ? TEXT.copied : TEXT.copyFailed);
      if (ok) onCopy?.(text);
    },
    [onCopy, showToast],
  );

  const builtinItems = useMemo<MobileDevtoolsItem[]>(
    () => [
      {
        id: 'copy-url',
        label: TEXT.copyUrl.label,
        description: TEXT.copyUrl.description,
        icon: ICON.copy,
        closeOnClick: false,
        onClick: () => handleCopy(window.location.href),
      },
      {
        id: 'copy-clean-url',
        label: TEXT.copyClean.label,
        description: TEXT.copyClean.description(triggerParam),
        icon: ICON.link,
        closeOnClick: false,
        onClick: () => handleCopy(buildCleanUrl(window.location.href, triggerParam)),
      },
      {
        id: 'reload',
        label: TEXT.reload.label,
        description: TEXT.reload.description,
        icon: ICON.refresh,
        onClick: () => {
          setOpen(false);
          (reload ?? defaultReload)();
        },
      },
    ],
    [handleCopy, reload, triggerParam],
  );

  const resolvedItems = items ?? builtinItems;

  const handleItemClick = useCallback(async (item: MobileDevtoolsItem) => {
    try {
      await item.onClick?.();
    } catch (error) {
      console.error('[react-mobile-devtools] action failed:', error);
      return;
    }
    if (item.closeOnClick !== false) setOpen(false);
  }, []);

  const handleHide = useCallback(() => {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // localStorage 不可用时仅隐藏当前内存态，刷新后按 URL 参数恢复
    }
    setOpen(false);
    setVisible(false);
    onHide?.();
  }, [onHide, storageKey]);

  // ---------- 把手下拉关闭：跟手 1:1，超出面板高度后加阻尼 ----------
  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!open || !draggable) return;
      const sheet = sheetRef.current;
      if (!sheet) return;

      dragRef.current = {
        active: true,
        startY: event.clientY,
        dy: 0,
        startTime: performance.now(),
        height: sheet.offsetHeight,
      };
      rootRef.current?.classList.add(`${CLASS_NAME}--dragging`);
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    [draggable, open],
  );

  const handlePointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active) return;
    const sheet = sheetRef.current;
    if (!sheet) return;

    const raw = event.clientY - drag.startY;
    const limit = drag.height || 1;
    // 往上拖基本不动，往下超过自身高度后阻尼，避免拖出屏幕外
    drag.dy = raw <= 0 ? raw * 0.2 : raw <= limit ? raw : limit + (raw - limit) * 0.3;
    sheet.style.transform = `translateY(${drag.dy}px)`;
  }, []);

  const endDrag = useCallback(() => {
    const drag = dragRef.current;
    if (!drag.active) return;
    drag.active = false;

    const sheet = sheetRef.current;
    const velocity = drag.dy / Math.max(1, performance.now() - drag.startTime);
    const shouldClose = drag.dy > (drag.height || 1) * 0.28 || velocity > 0.5;

    rootRef.current?.classList.remove(`${CLASS_NAME}--dragging`);

    // 等一帧把 transition 打开，再改 transform，避免松手瞬移
    requestAnimationFrame(() => {
      if (!sheet) return;
      if (shouldClose) {
        setOpen(false);
        sheet.style.transform = 'translateY(100%)';
        transformTimer.current = setTimeout(() => {
          sheet.style.transform = '';
        }, CLEAR_TRANSFORM_DELAY);
      } else {
        sheet.style.transform = '';
      }
    });
  }, []);

  if (!visible) return null;

  const rootStyle = { '--rmd-z-index': zIndex, ...style } as CSSProperties;
  const rootClassName = [CLASS_NAME, className].filter(Boolean).join(' ');

  const content = (
    <div
      ref={rootRef}
      className={rootClassName}
      style={rootStyle}
      data-component={CLASS_NAME}
      data-state={open ? 'open' : 'closed'}
    >
      <button
        type="button"
        className={`${CLASS_NAME}__fab`}
        aria-label={TEXT.fab}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <FabIcon />
      </button>

      <div className={`${CLASS_NAME}__backdrop`} aria-hidden="true" onClick={() => setOpen(false)} />

      <section
        ref={sheetRef}
        className={`${CLASS_NAME}__sheet`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        aria-hidden={!open}
      >
        <div
          className={`${CLASS_NAME}__handle`}
          aria-hidden="true"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />
        <header className={`${CLASS_NAME}__header`}>
          <span className={`${CLASS_NAME}__title`}>{title}</span>
          {showStorageKey && (
            <span className={`${CLASS_NAME}__badge`} title={`localStorage.${storageKey}`}>
              localStorage.{storageKey}
            </span>
          )}
          <button
            type="button"
            className={`${CLASS_NAME}__close`}
            aria-label={TEXT.close}
            onClick={() => setOpen(false)}
          >
            {ICON.close}
          </button>
        </header>

        <div className={`${CLASS_NAME}__list`}>
          {resolvedItems.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className={[`${CLASS_NAME}__item`, item.danger ? `${CLASS_NAME}__item--danger` : '']
                .filter(Boolean)
                .join(' ')}
              style={{ '--rmd-index': index } as CSSProperties}
              title={item.description}
              onClick={() => void handleItemClick(item)}
            >
              <span className={`${CLASS_NAME}__item-icon`}>{item.icon ?? ICON.tool}</span>
              <span className={`${CLASS_NAME}__item-content`}>
                <span className={`${CLASS_NAME}__item-label`}>{item.label}</span>
                {item.description && (
                  <span className={`${CLASS_NAME}__item-desc`}>{item.description}</span>
                )}
              </span>
            </button>
          ))}
        </div>

        <footer className={`${CLASS_NAME}__footer`}>
          <button type="button" className={`${CLASS_NAME}__hide`} onClick={handleHide}>
            {TEXT.hide}
          </button>
          <span className={`${CLASS_NAME}__hint`}>{TEXT.hideHint(triggerParam)}</span>
        </footer>
      </section>

      {toast && (
        <div
          className={[
            `${CLASS_NAME}__toast`,
            toastVisible ? `${CLASS_NAME}__toast--visible` : '',
          ]
            .filter(Boolean)
            .join(' ')}
          role="status"
          aria-live="polite"
        >
          {toast}
        </div>
      )}
    </div>
  );

  return portal && typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
