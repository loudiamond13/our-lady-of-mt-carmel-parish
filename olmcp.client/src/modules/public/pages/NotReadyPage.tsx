import { useRef } from 'react';

import { MessagePage } from '@/components/MessagePage';
import type { PageEntry } from '@/core/routes/pageList';
import { useArrival } from '@/hooks/useArrival';

// A page that is not built yet (D-248).
export default function NotReadyPage({ page }: { page: PageEntry }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useArrival(page.title, heading);
  return <MessagePage heading={page.heading} headingRef={heading} text="This page is not ready yet." />;
}
