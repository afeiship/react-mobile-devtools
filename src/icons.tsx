import type { ReactElement, ReactNode } from 'react';

export type MobileDevtoolsIconName = 'bug' | 'copy' | 'link' | 'refresh' | 'hide' | 'tool' | 'close';

const renderIcon = (children: ReactNode): ReactElement => (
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
    {children}
  </svg>
);

export const BugIcon = () =>
  renderIcon(
    <>
      <path d="M9 7V6a3 3 0 0 1 6 0v1" />
      <rect x="7" y="7" width="10" height="12.5" rx="5" />
      <path d="M12 7v12.5" />
      <path d="M3.5 11H7M3.5 15H7M17 11h3.5M17 15h3.5M5 19.5l2.3-2M19 19.5l-2.3-2" />
    </>,
  );

export const CopyIcon = () =>
  renderIcon(
    <>
      <rect x="8" y="8" width="13" height="13" rx="2.5" />
      <path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" />
    </>,
  );

export const LinkIcon = () =>
  renderIcon(
    <>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </>,
  );

export const RefreshIcon = () =>
  renderIcon(
    <>
      <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
    </>,
  );

export const HideIcon = () =>
  renderIcon(
    <>
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <path d="m2 2 20 20" />
    </>,
  );

export const ToolIcon = () =>
  renderIcon(
    <>
      <path d="m4 17 6-6-6-6" />
      <path d="M12 19h8" />
    </>,
  );

export const CloseIcon = () =>
  renderIcon(
    <>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </>,
  );

export const ICON_MAP: Record<MobileDevtoolsIconName, () => ReactElement> = {
  bug: BugIcon,
  copy: CopyIcon,
  link: LinkIcon,
  refresh: RefreshIcon,
  hide: HideIcon,
  tool: ToolIcon,
  close: CloseIcon,
};
