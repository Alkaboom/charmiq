/**
 * Mobile phone preview frame (390px). UI inside the shell must NOT use
 * viewport `fixed` — use in-flow / `absolute` within a `relative` frame parent.
 */

/** AppShell mobile column — single source for max width + height. */
export const MOBILE_FRAME_CLASS =
  'relative mx-auto flex h-[100dvh] w-full max-w-[390px] flex-col overflow-hidden bg-background';

/** Full-bleed overlay inside a `relative` page (modals, analytics). */
export const MOBILE_FRAME_OVERLAY_CLASS = 'absolute inset-0 z-[60] flex flex-col bg-background';

/** Inner bottom nav row height — keep in sync with `BottomNav` (`h-14`). */
export const BOTTOM_NAV_BAR_REM = '3.5rem';

export const APP_BOTTOM_NAV_OFFSET = 'var(--app-bottom-nav-offset)';
