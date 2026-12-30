import { LoadingLine } from '@/components/PageArea';
import { mainId } from '@/components/SkipLink';
import { useScreenRange } from '@/hooks/useScreenRange';
import { hiddenShapes, useWaited } from '@/hooks/useWaited';
import { SkeletonBlock } from '@/ui/Skeleton';

// The menu has nine items. The last two stand in a group at the bottom.
const items = 9;
const bottomItems = 2;

function Items({ count, strip }: { count: number; strip: boolean }) {
  return Array.from({ length: count }, (_, at) => (
    <li key={at}>
      <SkeletonBlock
        surface="panel"
        size={strip ? 'h-15.5' : 'h-11.5'}
        radius={strip ? 'rounded-control-large' : 'rounded-control'}
      />
    </li>
  ));
}

// The place of the logo and the two lines beside it. The lines give way where the screen is narrow.
function Brand({ surface }: { surface: 'panel' | 'navy' }) {
  // In the header of a phone they are in px, as there.
  const phone = surface === 'navy';
  return (
    <div className={`flex min-w-0 items-center ${phone ? 'gap-[12px]' : 'gap-3'}`}>
      <SkeletonBlock surface={surface} size={`${phone ? 'size-[40px]' : 'size-10'} shrink-0`} radius="rounded-full" />
      <div className="flex min-w-0 flex-col gap-1.5">
        <SkeletonBlock surface={surface} size="h-4.5 w-28 max-w-full" radius="rounded-line" />
        <SkeletonBlock surface={surface} size="h-3.5 w-24 max-w-full" radius="rounded-line" />
      </div>
    </div>
  );
}

// The sizes are those of the sidebar, the strip and the phone header.
function Sidebar({ strip }: { strip: boolean }) {
  return (
    <header
      aria-hidden="true"
      className={`to-left-edge sticky top-0 flex h-dvh shrink-0 flex-col self-start overflow-hidden border-r border-border-panel bg-surface ${strip ? 'w-24 gap-5.5 px-2 pt-5 pb-4' : 'w-70 gap-7 px-4 py-6'}`}
    >
      <div className={strip ? 'flex justify-center' : 'px-2'}>
        {strip ? <SkeletonBlock surface="panel" size="size-10" radius="rounded-full" /> : <Brand surface="panel" />}
      </div>
      <ul className={`flex flex-col ${strip ? 'gap-1.5' : 'gap-1'}`}>
        <Items count={items - bottomItems} strip={strip} />
      </ul>
      <ul className={`mt-auto flex flex-col border-t border-divider ${strip ? 'gap-1 pt-2.5' : 'pt-3'}`}>
        <Items count={bottomItems} strip={strip} />
      </ul>
    </header>
  );
}

function PhoneHeader() {
  return (
    <header
      aria-hidden="true"
      className="to-edges flex items-center justify-between gap-[12px] bg-navy pt-3.5 [--edge-room:20px]"
    >
      <Brand surface="navy" />
      <SkeletonBlock surface="navy" size="size-11 shrink-0" radius="rounded-control-large" />
    </header>
  );
}

/**
 * The portal before its files are here: shapes of the menu, and an empty page area that is busy. This file is
 * public, so it holds no admin word and imports nothing of the admin portal (NET-04).
 */
export function AdminShell({ shown }: { shown: boolean }) {
  const range = useScreenRange();

  return (
    <div className={`to-edges flex min-h-dvh flex-col bg-page-admin md:flex-row ${shown ? '' : hiddenShapes}`}>
      {range === 'phone' ? <PhoneHeader /> : <Sidebar strip={range === 'tablet'} />}
      <main id={mainId} tabIndex={-1} aria-busy="true" className="min-w-0 grow" />
    </div>
  );
}

/** The first load of an admin address. */
export default function AdminFirstLoad() {
  const waited = useWaited(true);
  return (
    <>
      <AdminShell shown={waited} />
      <LoadingLine waited={waited} />
    </>
  );
}
