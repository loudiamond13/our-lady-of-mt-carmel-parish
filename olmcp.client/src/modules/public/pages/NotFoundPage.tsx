import { useRef } from 'react';

import { MessagePage } from '@/components/MessagePage';
import { PageLink } from '@/core/routes/PageLink';
import { notFoundTitle } from '@/core/routes/pageList';
import { useArrival } from '@/hooks/useArrival';
import { buttonClasses } from '@/ui/buttonClasses';

const link =
  'inline-flex min-h-11 min-w-11 items-center font-semibold text-primary underline hover:text-navy active:text-navy';

// Words from D-265. The typed address is never shown.
export default function NotFoundPage() {
  const heading = useRef<HTMLHeadingElement>(null);
  useArrival(notFoundTitle, heading);
  return (
    <MessagePage
      heading="We could not find that page."
      headingRef={heading}
      text="It may have moved, or the address may be mistyped."
      action={
        <PageLink to="/" className={`${buttonClasses('main')} w-full md:w-auto`}>
          Go to the home page
        </PageLink>
      }
      links={
        <>
          <PageLink to="/mass-times" className={link}>
            Mass Times
          </PageLink>
          <PageLink to="/news" className={link}>
            News
          </PageLink>
        </>
      }
    />
  );
}
