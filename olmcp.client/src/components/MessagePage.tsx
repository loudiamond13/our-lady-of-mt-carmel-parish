import type { ReactNode, Ref } from 'react';

import { PageHeading } from './PageHeading';

export type MessagePageProps = {
  /** Words, or the shapes of a skeleton over the same words. */
  heading: ReactNode;
  headingRef: Ref<HTMLHeadingElement>;
  text: ReactNode;
  action?: ReactNode;
  links?: ReactNode;
};

/** A page that is only a message: not ready, not found, or a load error. */
export function MessagePage({ heading, headingRef, text, action, links }: MessagePageProps) {
  return (
    <div className="mx-auto max-w-310 px-5 pt-7 pb-10 md:px-8 md:pt-10 md:pb-14 xl:px-6 xl:pt-12 xl:pb-16">
      <PageHeading
        ref={headingRef}
        className="font-display text-title-phone font-bold wrap-break-word text-ink md:text-title-tablet xl:text-title"
      >
        {heading}
      </PageHeading>
      <p className="mt-3 max-w-160 text-base md:text-page">{text}</p>
      {action && <div className="mt-6 flex">{action}</div>}
      {links && <div className="mt-4 flex flex-wrap gap-6">{links}</div>}
    </div>
  );
}
