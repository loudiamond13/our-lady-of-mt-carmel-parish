import { useEffect, useRef, useState, type ComponentType } from 'react';
import { useLocation, useOutletContext, useRevalidator, useRouteError } from 'react-router';

import { announce } from '@/components/Announcer';
import { MessagePage, type MessagePageProps } from '@/components/MessagePage';
import { useArrival } from '@/hooks/useArrival';
import { Button } from '@/ui/Button';

import { openFresh } from './openFresh';

const text = 'Check your connection and try again.';

// The last press of "Try again", until the next failure or a page that is drawn. It is kept outside the part,
// which the router can draw anew. In memory only, so a fresh page starts clean.
let press: { key: string; failure: unknown; drawn: Promise<void>; draw: () => void } | undefined;

export function forgetTry() {
  press = undefined;
}

/** A page file can come at once. The router takes the message away only after it has drawn it as loading. */
export const untilTryIsDrawn = () => press?.drawn;

type Look = ComponentType<MessagePageProps>;

// The layout's look comes as a prop, so that no part is made while another one is drawn.
function InLayoutLook({ look, ...props }: MessagePageProps & { look: Look | null | undefined }) {
  const Message = look ?? MessagePage;
  return <Message {...props} />;
}

/**
 * In the page area, when the page's file cannot load or the page breaks while it is drawn (D-266).
 * The tab keeps the `title` of the page that failed, or the one it has when none is given.
 * A layout with a message look of its own hands it down as the outlet context.
 */
export default function LoadError({ title }: { title?: string }) {
  const failure = useRouteError();
  const look = useOutletContext<Look | null | undefined>();
  const { key } = useLocation();
  const heading = useRef<HTMLHeadingElement>(null);
  const { revalidate, state } = useRevalidator();
  // The failure that was on screen at the last press.
  const [triedOn, setTriedOn] = useState<unknown>();

  useArrival(title, heading, failure);

  useEffect(() => {
    // D-307: the one more try failed too. Without a connection that would only show the browser's own page (D-366).
    if (press?.key === key && press.failure !== failure && navigator.onLine) openFresh();
    // The heading is read when it takes focus, so only the rest is said here.
    else announce(text);
    forgetTry();
  }, [failure, key]);

  useEffect(() => {
    if (state === 'loading') press?.draw();
  }, [state]);

  const tryAgain = () => {
    let done: (() => void) | undefined;
    const drawn = new Promise<void>((resolve) => (done = resolve));
    press = { key, failure, drawn, draw: () => done?.() };
    setTriedOn(() => failure);
    void revalidate();
  };

  return (
    <InLayoutLook
      look={look}
      heading="This page could not load."
      headingRef={heading}
      text={text}
      action={
        <Button look="main" busy={triedOn === failure} onClick={tryAgain} className="w-full md:w-auto">
          Try again
        </Button>
      }
    />
  );
}
