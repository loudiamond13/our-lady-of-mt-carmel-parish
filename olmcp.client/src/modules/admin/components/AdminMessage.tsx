import { useEffect } from 'react';
import { useLocation } from 'react-router';

import type { MessagePageProps } from '@/components/MessagePage';
import { PageHeading } from '@/components/PageHeading';
import { Panel } from '@/ui/Panel';

import { adminTitleAt } from '../pages/adminPageList';

type AdminMessageProps = Omit<MessagePageProps, 'links'>;

/** An admin page that is only a heading and a panel: not ready, not found, or a load error. */
export function AdminMessage({ heading, headingRef, text, action }: AdminMessageProps) {
  return (
    <>
      {/* On a phone the heading stands on the navy of the header above it. */}
      <div className="surface-navy max-md:to-edges bg-navy pt-6.5 [--edge-room:1.25rem] pb-5 md:surface-light md:bg-transparent md:p-0">
        <PageHeading
          ref={headingRef}
          className="font-display text-admin-title font-bold wrap-break-word text-surface md:text-ink"
        >
          {heading}
        </PageHeading>
      </div>
      {/* On a phone the spaces at the sides do not grow with the text, so a long word fits at 200%. */}
      <div className="px-[20px] py-7 md:mt-6.5 md:p-0">
        <Panel className="max-md:p-[24px]">
          <p>{text}</p>
          {action && <div className="mt-6 flex *:max-md:px-[20px]">{action}</div>}
        </Panel>
      </div>
    </>
  );
}

/** The load error in the admin layout. The tab takes the name of the page that could not load. */
export function AdminLoadMessage(props: AdminMessageProps) {
  const title = adminTitleAt(useLocation().pathname);
  useEffect(() => {
    document.title = title;
  }, [title]);
  return <AdminMessage {...props} />;
}
