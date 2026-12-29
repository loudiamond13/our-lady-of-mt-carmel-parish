import { Menu, X } from 'lucide-react';

import { LogoMark } from '@/components/LogoMark';
import { PageLink } from '@/core/routes/PageLink';
import { useMenu } from '@/hooks/useMenu';
import { IconButton } from '@/ui/IconButton';

import { adminBottom, adminMenu } from './adminMenu';

// D-271: on a very low screen the open menu fits below the row and scrolls inside itself. The room at the
// sides and on top keeps the focus ring whole.
const lowMenu =
  'low:-mx-1.5 low:max-h-[calc(100dvh-4.5rem)] low:overflow-y-auto low:overscroll-contain low:px-1.5 low:pb-1.5';

/** The navy header of a phone. The page heading stands below it, on the same navy. */
export function AdminPhoneHeader() {
  const { open, buttonProps, panelProps } = useMenu();
  const icon = { size: 22, strokeWidth: 1.9 };

  return (
    // The focused control is drawn above what follows, so the navy below does not paint over its ring.
    <header className="surface-navy bg-navy px-[20px] pt-3.5 text-surface [&_:focus-visible]:relative">
      {/* The spaces and the mark are in px, so that with large text the name gets the room and wraps by words. */}
      <div className="flex items-center justify-between gap-[12px]">
        <div className="flex min-w-0 items-center gap-[12px]">
          <LogoMark surface="navy" size="size-[40px]" />
          <div className="min-w-0 wrap-break-word">
            <p className="font-display text-brand-admin font-bold">OLMC Admin</p>
            <p className="text-small leading-tight text-on-navy-small">Parish website</p>
          </div>
        </div>
        <IconButton label="Menu" {...buttonProps} icon={open ? <X {...icon} /> : <Menu {...icon} />} />
      </div>
      <nav {...panelProps} aria-label="Admin" className={`pt-2.5 ${lowMenu}`}>
        <ul>
          {[...adminMenu, ...adminBottom].map(({ name, address }) => (
            <li key={address} className="border-b border-divider-navy">
              <PageLink
                to={address}
                className="flex min-h-11.5 items-center text-base font-semibold hover:text-gold active:text-gold"
              >
                {name}
              </PageLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
