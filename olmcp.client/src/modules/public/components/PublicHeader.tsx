import { Menu } from 'lucide-react';

import { LogoMark } from '@/components/LogoMark';
import { PageLink } from '@/core/routes/PageLink';
import { homePage } from '@/core/routes/pageList';
import { useMenu } from '@/hooks/useMenu';
import { useScreenRange } from '@/hooks/useScreenRange';
import { buttonClasses } from '@/ui/buttonClasses';
import { IconButton } from '@/ui/IconButton';

import { giveOnline, mainMenu, massTimes, phoneMenu } from './publicMenus';

const onNavy = 'hover:text-gold active:text-gold';

// The current page, on desktop and tablet (D-294, D-398).
const marked = 'aria-[current=page]:text-gold aria-[current=page]:underline aria-[current=page]:decoration-2';

// The wider hit area moves no word.
const desktopLink = `-mx-1 flex min-h-11 items-center px-1 py-2.75 ${onNavy} ${marked}`;

// D-271: on a very low screen an open menu fits it and scrolls inside itself. The limit is the screen less
// what stands above the menu, and on a phone the bottom menu. The added room keeps the focus ring whole.
const menu = 'menu-slide low:-mx-1.5 low:-mt-1.5 low:min-h-24 low:overflow-y-auto low:px-1.5 low:pt-1.5';

function Strip() {
  return (
    <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-divider-navy py-3 text-small text-on-navy-small">
      {/* D-250: these stay until staff can enter the real ones. */}
      <p>Parish office: [OFFICE HOURS]</p>
      <p>[PARISH PHONE] · [PARISH EMAIL]</p>
    </div>
  );
}

function Identity({ phone }: { phone: boolean }) {
  return (
    <PageLink to={homePage.address} className={`flex min-h-11 min-w-0 flex-wrap items-center gap-3 ${onNavy}`}>
      <LogoMark surface="navy" size="size-10 md:size-11" />
      {phone ? (
        <span className="font-display text-brand-phone font-bold">
          <span className="block">Our Lady of</span> <span className="block">Mt. Carmel</span>
        </span>
      ) : (
        <span>
          <span className="block font-display text-brand font-bold">Our Lady of Mt. Carmel</span>{' '}
          <span className="block text-small leading-[1.2] text-on-navy-small">Parish</span>
        </span>
      )}
    </PageLink>
  );
}

function DesktopMenu() {
  return (
    <nav aria-label="Main">
      <ul className="flex flex-wrap items-center gap-x-6.5 text-control font-medium">
        {mainMenu.map(({ name, address }) => (
          <li key={address}>
            <PageLink to={address} className={desktopLink}>
              {name}
            </PageLink>
          </li>
        ))}
        <li>
          <PageLink to={giveOnline.address} className={buttonClasses('white')}>
            {giveOnline.name}
          </PageLink>
        </li>
      </ul>
    </nav>
  );
}

/** The header in its three forms. Only the form of the present screen range is on the page. */
export function PublicHeader() {
  const range = useScreenRange();
  const { buttonProps, panelProps } = useMenu();

  return (
    <header className="surface-navy to-edges bg-navy text-surface">
      <div className="mx-auto max-w-310 px-5 md:px-8 xl:px-6">
        {range !== 'phone' && <Strip />}
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-3.5 md:py-5">
          <Identity phone={range === 'phone'} />
          {range === 'desktop' ? (
            <DesktopMenu />
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              {range === 'tablet' && (
                <>
                  <PageLink
                    to={massTimes.address}
                    className={`flex min-h-11 items-center px-3 py-2.75 text-base font-semibold ${onNavy} ${marked}`}
                  >
                    {massTimes.name}
                  </PageLink>
                  <PageLink to={giveOnline.address} className={buttonClasses('white')}>
                    {giveOnline.name}
                  </PageLink>
                </>
              )}
              <IconButton
                label="Menu"
                {...buttonProps}
                icon={<Menu size={22} strokeWidth={1.9} className="menu-lines" />}
              />
            </div>
          )}
        </div>
        {range === 'phone' && (
          <nav
            {...panelProps}
            aria-label="Menu"
            className={`${menu} low:max-h-[calc(100dvh-4.5rem-var(--spacing-menu-room))]`}
          >
            <ul className="pt-1 pb-4">
              {phoneMenu.map(({ name, address }) => (
                <li key={address} className="border-b border-divider-navy">
                  <PageLink to={address} className={`flex min-h-12 items-center text-base font-semibold ${onNavy}`}>
                    {name}
                  </PageLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {range === 'tablet' && (
          <nav {...panelProps} aria-label="Main" className={`${menu} low:max-h-[calc(100dvh-8.25rem)]`}>
            <ul className="grid grid-cols-[repeat(3,minmax(min-content,1fr))] gap-x-6 border-b border-divider-navy pb-3">
              {mainMenu.map(({ name, address }) => (
                <li key={address} className="border-t border-divider-navy">
                  <PageLink to={address} className={`block py-3.5 text-base font-semibold ${onNavy} ${marked}`}>
                    {name}
                  </PageLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
}
