import { useRef } from 'react';

import { PageLink } from '@/core/routes/PageLink';
import { notFoundHeading, notFoundText } from '@/core/routes/pageList';
import { useArrival } from '@/hooks/useArrival';
import { buttonClasses } from '@/ui/buttonClasses';

import { AdminMessage } from '../components/AdminMessage';
import { adminNotFoundTitle, adminPage } from './adminPageList';

// The words of D-265 in the admin layout (D-285). The typed address is never shown.
export default function AdminNotFoundPage() {
  const heading = useRef<HTMLHeadingElement>(null);
  useArrival(adminNotFoundTitle, heading);
  return (
    <AdminMessage
      heading={notFoundHeading}
      headingRef={heading}
      text={notFoundText}
      action={
        <PageLink to={adminPage('/admin').address} className={`${buttonClasses('main')} w-full md:w-auto`}>
          Go to the dashboard
        </PageLink>
      }
    />
  );
}
