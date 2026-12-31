import { useRef } from 'react';

import { notReadyText } from '@/core/routes/pageList';
import { useArrival } from '@/hooks/useArrival';

import { AdminMessage } from '../components/AdminMessage';
import { adminPage } from './adminPageList';

// Not built yet. It holds no names, numbers or data (D-253, D-254).
export default function DashboardPage() {
  const { heading, title } = adminPage('/admin');
  const headingRef = useRef<HTMLHeadingElement>(null);
  useArrival(title, headingRef);
  return <AdminMessage heading={heading} headingRef={headingRef} text={notReadyText} />;
}
