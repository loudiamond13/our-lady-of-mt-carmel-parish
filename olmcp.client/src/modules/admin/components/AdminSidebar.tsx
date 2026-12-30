import { LogoMark } from '@/components/LogoMark';
import { PageLink } from '@/core/routes/PageLink';

import { adminBottom, adminMenu, type AdminMenuItem } from './adminMenu';

// High contrast takes the fill away, so there a line marks the current page (D-381).
const states =
  'forced-colors:border forced-colors:border-[Canvas] forced-colors:aria-[current=page]:border-[CanvasText] text-text-nav-admin hover:bg-page-admin active:bg-pale-blue aria-[current=page]:bg-pale-blue aria-[current=page]:font-semibold aria-[current=page]:text-primary-small';
const wideLink = `flex min-h-11.5 items-center gap-3 rounded-control px-3.5 py-1 text-control font-medium ${states}`;
const stripLink = `flex min-h-15.5 flex-col items-center justify-center gap-1 rounded-control-large py-1 text-center text-strip font-medium ${states}`;

function Item({ item, strip }: { item: AdminMenuItem; strip: boolean }) {
  const { name, short, spoken, address, icon: Icon } = item;
  return (
    <li>
      <PageLink to={address} aria-label={strip ? (spoken ?? name) : undefined} className={strip ? stripLink : wideLink}>
        <Icon size={strip ? 23 : 20} strokeWidth={1.9} className="shrink-0" />
        {strip ? <span>{short}</span> : name}
      </PageLink>
    </li>
  );
}

// In px: it does not grow with the text, so the words beside it have room (D-341, D-379).
const mark = <LogoMark surface="white" size="size-[40px]" />;

/** The mark and the two lines beside it, on white. */
export function AdminBrand() {
  return (
    <div className="flex items-center gap-[12px] px-[8px]">
      {mark}
      <div>
        <p className="font-display text-brand-admin font-bold text-ink">OLMC Admin</p>
        <p className="text-small leading-tight text-text-secondary">Parish website</p>
      </div>
    </div>
  );
}

/** The seven pages of the menu. */
export function AdminPages({ strip = false }: { strip?: boolean }) {
  return (
    <ul className={`flex flex-col ${strip ? 'gap-1.5' : 'gap-1'}`}>
      {adminMenu.map((item) => (
        <Item key={item.address} item={item} strip={strip} />
      ))}
    </ul>
  );
}

/** "View public site" and "Sign out", at the bottom. */
export function AdminBottom({ strip = false }: { strip?: boolean }) {
  return (
    <ul className={`mt-auto flex flex-col border-t border-divider ${strip ? 'gap-1 pt-2.5' : 'pt-3'}`}>
      {adminBottom.map((item) => (
        <Item key={item.address} item={item} strip={strip} />
      ))}
    </ul>
  );
}

/** The menu at the left: the sidebar of a desktop, or the icon strip of a tablet. */
export function AdminSidebar({ strip }: { strip: boolean }) {
  return (
    // D-276: it stays in view, and scrolls inside itself on a low screen.
    <header
      className={`surface-light to-left-edge sticky top-0 flex h-dvh shrink-0 flex-col self-start overflow-y-auto overscroll-contain border-r border-border-panel bg-surface ${strip ? 'w-24 gap-5.5 px-2 pt-5 pb-4' : 'w-70 gap-7 px-4 py-6'}`}
    >
      {strip ? (
        <div className="flex justify-center">
          {mark}
          <span className="sr-only">OLMC Admin</span>
        </div>
      ) : (
        <AdminBrand />
      )}
      <nav aria-label="Admin">
        <AdminPages strip={strip} />
      </nav>
      <AdminBottom strip={strip} />
    </header>
  );
}
