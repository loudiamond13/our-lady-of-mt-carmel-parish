import { Menu } from 'lucide-react';

import { LogoMark } from '@/components/LogoMark';
import { useMenu } from '@/hooks/useMenu';
import { IconButton } from '@/ui/IconButton';

import { AdminBottom, AdminBrand, AdminPages } from './AdminSidebar';

// D-354: a white panel at the left, as wide as the sidebar. It leaves room for the button at the right, which
// closes it, and scrolls inside itself on a low screen (D-271). Its spaces are in px, so that large words fit.
const panel =
  'side-panel surface-light fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[calc(100vw-76px)] flex-col gap-7 overflow-y-auto overscroll-contain bg-surface forced-colors:border-r pt-[max(1.5rem,env(safe-area-inset-top))] pr-[min(16px,4.2vw)] pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[max(min(16px,4.2vw),env(safe-area-inset-left))] wrap-anywhere [&_a]:gap-[12px] [&_a]:px-[min(14px,3.6vw)]';

/** The navy header of a phone, with the menu as a side panel. The page heading stands below it, on the same navy. */
export function AdminPhoneHeader() {
  const { open, buttonProps, panelProps } = useMenu();

  return (
    // The focused control is drawn above what follows, so the navy below does not paint over its ring.
    <header className="surface-navy to-edges bg-navy [--edge-room:20px] pt-3.5 text-surface [&_:focus-visible]:relative">
      {/* The spaces and the mark are in px, so that with large text the name gets the room and wraps by words. */}
      <div className="flex items-center justify-between gap-[12px]">
        <div className="flex min-w-0 items-center gap-[12px]">
          <LogoMark surface="navy" size="size-[40px]" />
          <div className="min-w-0 wrap-break-word">
            <p className="font-display text-brand-admin font-bold">OLMC Admin</p>
            <p className="text-small leading-tight text-on-navy-small">Parish website</p>
          </div>
        </div>
        <IconButton
          label="Menu"
          {...buttonProps}
          // In px, so that the open panel never covers it (D-380).
          size="size-[44px]"
          className="relative z-50"
          icon={<Menu size={22} strokeWidth={1.9} className="menu-lines" />}
        />
      </div>
      <div data-dark="" hidden={!open} className="side-dark fixed inset-0 z-40 bg-ink/55" />
      <nav {...panelProps} aria-label="Admin" className={panel}>
        {/* The header says the same words. */}
        <div aria-hidden="true">
          <AdminBrand />
        </div>
        <AdminPages />
        <AdminBottom />
      </nav>
    </header>
  );
}
