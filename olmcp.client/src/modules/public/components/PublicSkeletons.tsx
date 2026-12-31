import type { ReactNode } from 'react';

import { MessagePage } from '@/components/MessagePage';
import { isAdminAddress } from '@/core/routes/pageFiles';
import { homePage, innerPages, notFoundHeading, notFoundText, notReadyText } from '@/core/routes/pageList';
import { SkeletonLine } from '@/ui/Skeleton';

import { WelcomeArea } from './WelcomeArea';

const line = (words: string) => <SkeletonLine surface="page">{words}</SkeletonLine>;

/** The shapes of the public page at an address. None for the admin portal, whose shapes are its own. */
export function publicSkeleton(address: string): ReactNode {
  if (isAdminAddress(address)) return null;
  if (address === homePage.address) return <WelcomeArea skeleton />;
  const page = innerPages.find((known) => known.address === address);
  return (
    <MessagePage
      heading={line(page?.heading ?? notFoundHeading)}
      headingRef={null}
      text={line(page ? notReadyText : notFoundText)}
    />
  );
}
