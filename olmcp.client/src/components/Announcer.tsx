import { useEffect, useSyncExternalStore } from 'react';

type Message = { id: number; text: string };

let messages: readonly Message[] = [];
let newest = 0;
// The newest message that has reached the page.
let shown = 0;
const readers = new Set<() => void>();

function show(next: readonly Message[]) {
  messages = next;
  for (const changed of readers) changed();
}

/** Says a short message, politely. An empty one clears the line. Gives back a way to take only this one off. */
export function announce(text: string): () => void {
  const id = ++newest;
  // Messages that the page has not shown yet stay ahead of the new one.
  show(text === '' ? [] : [...messages.filter((message) => message.id > shown), { id, text }]);
  return () => {
    if (messages.some((message) => message.id === id)) show(messages.filter((message) => message.id !== id));
  };
}

function subscribe(changed: () => void) {
  readers.add(changed);
  return () => {
    readers.delete(changed);
  };
}

/** The one polite line of the site. It is on the page before there is anything to say. */
export function Announcer() {
  const now = useSyncExternalStore(subscribe, () => messages);

  useEffect(() => {
    shown = now.at(-1)?.id ?? shown;
  }, [now]);

  return (
    <output className="sr-only">
      {now.map((message) => (
        // A new part each time, so the same words are read again.
        <span key={message.id} className="block">
          {message.text}
        </span>
      ))}
    </output>
  );
}
