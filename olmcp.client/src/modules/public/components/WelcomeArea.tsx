import type { Ref } from 'react';

import { PageHeading } from '@/components/PageHeading';
import { Ridgeline } from '@/components/Ridgeline';
import { PageLink } from '@/core/routes/PageLink';
import { homePage, type PageAddress } from '@/core/routes/pageList';
import { useScreenRange } from '@/hooks/useScreenRange';
import { buttonClasses, type ButtonLook } from '@/ui/buttonClasses';
import { SkeletonBlock, SkeletonLine } from '@/ui/Skeleton';

import { ArchPicture } from './ArchPicture';
import { massTimes } from './publicMenus';

const welcome = 'A Catholic community gathered in faith, prayer and service.';

// D-269: the column of the header. The desktop columns wrap to one when enlarged text leaves no room for two.
const column =
  'mx-auto flex max-w-310 flex-col px-5 pt-7 md:flex-row md:flex-wrap md:items-end md:gap-x-9 md:gap-y-10 md:px-8 md:pt-9 xl:grid xl:grid-cols-[repeat(auto-fit,minmax(min(27.5rem,100%),1fr))] xl:gap-x-18 xl:px-6 xl:pt-14';

type ActionProps = { to: PageAddress; name: string; look: ButtonLook; skeleton: boolean };

// In a skeleton the shape takes the size of the button from its hidden words.
function Action({ to, name, look, skeleton }: ActionProps) {
  if (!skeleton) {
    return (
      <PageLink to={to} className={buttonClasses(look)}>
        {name}
      </PageLink>
    );
  }
  return (
    <div className="relative flex">
      <span className={`invisible ${buttonClasses(look)}`}>{name}</span>
      <SkeletonBlock surface="navy" size="absolute inset-0" radius="rounded-control-large" />
    </div>
  );
}

type WelcomeAreaProps = {
  headingRef?: Ref<HTMLHeadingElement>;
  /** Covers the words, the buttons and the picture with shapes of the same size. */
  skeleton?: boolean;
};

/** The first thing on the home page: one navy block with the header, closed by the ridgeline. */
export function WelcomeArea({ headingRef, skeleton = false }: WelcomeAreaProps) {
  const phone = useScreenRange() === 'phone';
  const words = (text: string) => (skeleton ? <SkeletonLine surface="navy">{text}</SkeletonLine> : text);

  return (
    <div className="surface-navy to-edges relative overflow-hidden bg-navy text-surface">
      {/* The block ends in the page color, so that no thin navy line shows under the ridgeline. */}
      <div data-strip aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2.5 bg-page-public md:h-3" />
      <div className={column}>
        {/* Above the ridgeline. The room below the text is where the hills stand. */}
        <div className="relative z-20 flex min-w-0 flex-col gap-3.5 md:flex-[1_1_22rem] md:gap-6 md:pb-[196px] xl:pb-[236px]">
          {!phone && <p className="text-eyebrow font-medium text-gold">{words('Welcome home')}</p>}
          <PageHeading
            ref={headingRef}
            className="font-display text-hero-phone font-bold text-balance wrap-break-word md:text-hero-tablet xl:text-hero"
          >
            {words(homePage.heading)}
          </PageHeading>
          <p className="text-page text-on-navy md:max-w-105 md:text-welcome-tablet md:text-balance xl:max-w-120 xl:text-welcome xl:text-wrap">
            {words(phone ? welcome : `${welcome} Join us for Mass, the sacraments and parish life.`)}
          </p>
          {/* D-290: a phone has these in its menus. */}
          {!phone && (
            <div className="mt-2 flex flex-wrap gap-3">
              <Action to={massTimes.address} name="See Mass Times" look="gold" skeleton={skeleton} />
              <Action to="/plan-a-visit" name="Plan a Visit" look="outlined" skeleton={skeleton} />
            </div>
          )}
        </div>
        <div className="relative mt-8 md:mx-auto md:mt-0 md:flex-[0_1_18.75rem] xl:mx-0">
          <ArchPicture skeleton={skeleton} />
        </div>
      </div>
      {/* In front of the arch. */}
      <Ridgeline className="absolute inset-x-0 -bottom-0.5 z-10" />
    </div>
  );
}
