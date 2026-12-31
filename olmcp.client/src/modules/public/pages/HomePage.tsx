import { useRef } from 'react';

import { homePage } from '@/core/routes/pageList';
import { useArrival } from '@/hooks/useArrival';

import { WelcomeArea } from '../components/WelcomeArea';

// D-249: the other parts of the home page belong to later phases.
export default function HomePage() {
  const heading = useRef<HTMLHeadingElement>(null);
  useArrival(homePage.title, heading);
  return <WelcomeArea headingRef={heading} />;
}
