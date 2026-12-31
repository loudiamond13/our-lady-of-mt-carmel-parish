import { useRef } from 'react';

import type { AdminAddress } from '@/core/routes/pageFiles';
import { notReadyText } from '@/core/routes/pageList';
import { useArrival } from '@/hooks/useArrival';

import { AdminMessage } from '../components/AdminMessage';
import { adminPage } from './adminPageList';

// An admin page that is not built yet (D-285).
export default function AdminNotReadyPage({ address }: { address: AdminAddress }) {
  const { heading, title } = adminPage(address);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useArrival(title, headingRef);
  return <AdminMessage heading={heading} headingRef={headingRef} text={notReadyText} />;
}
