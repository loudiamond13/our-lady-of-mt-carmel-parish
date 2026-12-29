import type { ReactNode, Ref } from 'react';

import { PageArea } from '@/components/PageArea';
import { SkipLink } from '@/components/SkipLink';
import { takeFocus } from '@/hooks/keptFocus';
import { useScreenRange } from '@/hooks/useScreenRange';
import { BottomMenu } from '@/modules/public/components/BottomMenu';
import { PublicFooter } from '@/modules/public/components/PublicFooter';
import { PublicHeader } from '@/modules/public/components/PublicHeader';
import { publicSkeleton } from '@/modules/public/components/PublicSkeletons';

/** What stands around a public page: the skip link, header, footer and menus. */
export function PublicFrame({ children, ref }: { children: ReactNode; ref: Ref<HTMLDivElement> }) {
  const range = useScreenRange();

  return (
    // A short page keeps the footer at the bottom of the screen.
    <div ref={ref} className="flex min-h-dvh flex-col">
      <SkipLink className="surface-navy" />
      <PublicHeader />
      {children}
      {/* D-273: the room is part of the footer, so it is navy down to the bottom menu. */}
      <PublicFooter className="max-md:pb-menu-room" />
      {range === 'phone' && <BottomMenu />}
    </div>
  );
}

export default function PublicLayout() {
  return (
    <PublicFrame ref={takeFocus}>
      <PageArea className="grow" skeletonFor={publicSkeleton} />
    </PublicFrame>
  );
}
