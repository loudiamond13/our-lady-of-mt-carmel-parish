import { Clock, Ellipsis, File, House, Newspaper } from 'lucide-react';

import { PageLink } from '@/core/routes/PageLink';
import { useMenu } from '@/hooks/useMenu';

import { MoreSheet } from './MoreSheet';
import { bulletin, home, mass, news } from './publicMenus';

const links = [
  { ...home, Icon: House },
  { ...mass, Icon: Clock },
  { ...news, Icon: Newspaper },
  { ...bulletin, Icon: File },
];

const icon = { size: 22, strokeWidth: 1.9 };

// The height is in px, as is the space above and below the menu, so that two rows fit the room below the
// content at every text size. The 2 px at each side keep enlarged words apart, and are no wider, so that one row lasts.
// High contrast takes the colors away, so there a line marks the current page and the open "More" (D-381).
const item =
  'forced-colors:rounded-control forced-colors:border forced-colors:border-[Canvas] forced-colors:aria-[current=page]:border-[CanvasText] forced-colors:px-[1px] flex min-h-[60px] grow flex-col items-center justify-center gap-0.75 px-[2px] py-0.5 text-tab font-medium text-text-tab hover:text-primary active:text-primary aria-[current=page]:font-bold aria-[current=page]:text-primary';

// D-347: yellow while the sheet is open. The words stay dark, because yellow words on white cannot be read.
const openItem =
  'rounded-control aria-expanded:bg-gold aria-expanded:text-ink aria-expanded:hover:text-ink aria-expanded:active:text-ink forced-colors:aria-expanded:border-[CanvasText]';

// Five equal places. Where a word does not fit its place, as with enlarged text, the places wrap to a new row.
const place = 'flex grow basis-0';

/** The fixed menu of a phone, with the More sheet above it (D-271, D-275). */
export function BottomMenu() {
  const { buttonProps, panelProps } = useMenu();

  return (
    // The sheet stands above the menu and comes after it in reading order. Together they never exceed the screen.
    <div className="surface-light fixed inset-x-0 bottom-0 z-40 flex max-h-dvh flex-col-reverse">
      <nav
        aria-label="Sections"
        className="shrink-0 border-t border-border-panel bg-surface pt-[4px] pr-[max(0.375rem,env(safe-area-inset-right))] pb-[calc(8px+env(safe-area-inset-bottom))] pl-[max(0.375rem,env(safe-area-inset-left))]"
      >
        <ul className="flex flex-wrap">
          {links.map(({ name, address, Icon }) => (
            <li key={address} className={place}>
              <PageLink to={address} className={item}>
                <Icon {...icon} />
                <span>{name}</span>
              </PageLink>
            </li>
          ))}
          <li className={place}>
            <button type="button" {...buttonProps} className={`${item} ${openItem}`}>
              <Ellipsis {...icon} strokeWidth={3.4} />
              <span>More</span>
            </button>
          </li>
        </ul>
      </nav>
      <MoreSheet {...panelProps} />
    </div>
  );
}
