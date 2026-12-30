import { PageLink } from '@/core/routes/PageLink';

import { footerLinks } from './publicMenus';

// D-290: the year of the parish, not of the visitor's device.
const yearInPhilippines = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Manila', year: 'numeric' });

/** The footer of every public page. A test gives its own `now`. */
export function PublicFooter({ now = () => new Date(), className }: { now?: () => Date; className?: string }) {
  return (
    <footer className={`surface-navy to-edges bg-navy text-control text-on-navy ${className ?? ''}`}>
      <div className="mx-auto flex max-w-310 flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-6 md:px-8 xl:px-6 xl:py-7">
        <p>© {yearInPhilippines.format(now())} Our Lady of Mt. Carmel Parish</p>
        <ul aria-label="Footer" className="flex flex-wrap gap-x-7">
          {footerLinks.map(({ name, address }) => (
            <li key={address}>
              <PageLink
                to={address}
                className="flex min-h-11 items-center py-2.5 text-surface underline hover:text-gold active:text-gold"
              >
                {name}
              </PageLink>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
