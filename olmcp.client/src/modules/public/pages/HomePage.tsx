import { useRef } from 'react';

import { PageHeading } from '@/components/PageHeading';
import { homePage } from '@/core/routes/pageList';
import { useArrival } from '@/hooks/useArrival';

// The welcome area arrives with the public design.
export default function HomePage() {
  const heading = useRef<HTMLHeadingElement>(null);
  useArrival(homePage.title, heading);
  return <PageHeading ref={heading}>{homePage.heading}</PageHeading>;
}
