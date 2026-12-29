import { useLocation, useNavigation } from 'react-router';

import { LoadingLine, plainAddress } from '@/components/PageArea';
import { mainId } from '@/components/SkipLink';
import { keepFocus } from '@/hooks/keptFocus';
import { hiddenShapes, useWaited } from '@/hooks/useWaited';
import AdminFirstLoad from '@/layouts/AdminFirstLoad';
import { PublicFrame } from '@/layouts/PublicLayout';
import { publicSkeleton } from '@/modules/public/components/PublicSkeletons';

import { isAdminAddress } from './pageFiles';

// The real header and footer, with the shapes of the page between them.
function PublicFirstLoad({ address }: { address: string }) {
  const waited = useWaited(true);
  return (
    <>
      <PublicFrame ref={keepFocus}>
        <main id={mainId} tabIndex={-1} aria-busy="true" className={`grow ${waited ? '' : hiddenShapes}`}>
          <div aria-hidden="true">{publicSkeleton(address)}</div>
        </main>
      </PublicFrame>
      <LoadingLine waited={waited} />
    </>
  );
}

/** Shown while the first page and its files load. */
export default function FirstLoad() {
  const location = useLocation();
  // A link chosen meanwhile moves the shapes to its page.
  const address = plainAddress((useNavigation().location ?? location).pathname);
  return isAdminAddress(address) ? <AdminFirstLoad /> : <PublicFirstLoad address={address} />;
}
