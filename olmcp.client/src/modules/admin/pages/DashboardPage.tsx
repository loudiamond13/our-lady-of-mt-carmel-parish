import { useRef } from 'react';

import { PageHeading } from '@/components/PageHeading';
import { useArrival } from '@/hooks/useArrival';
import { Panel } from '@/ui/Panel';

// Not built yet. It holds no names, numbers or data (D-253, D-254).
export default function DashboardPage() {
  const heading = useRef<HTMLHeadingElement>(null);
  useArrival('Dashboard | OLMC Admin', heading);

  return (
    <>
      {/* On a phone the heading stands on the navy of the header above it. */}
      <div className="surface-navy bg-navy px-5 pt-6.5 pb-5 md:surface-light md:bg-transparent md:p-0">
        <PageHeading
          ref={heading}
          className="font-display text-admin-title font-bold wrap-break-word text-surface md:text-ink"
        >
          Dashboard
        </PageHeading>
      </div>
      <div className="px-5 py-7 md:mt-6.5 md:p-0">
        <Panel>
          <p>This page is not ready yet.</p>
        </Panel>
      </div>
    </>
  );
}
