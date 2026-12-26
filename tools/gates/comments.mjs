// Takes HTML and XML comments out of a text, with nothing in their place.
// A start with no end behind it stays, with all that follows it.
export function withoutComments(text) {
  const kept = [];
  let at = 0;
  for (;;) {
    const start = text.indexOf('<!--', at);
    const end = start === -1 ? -1 : text.indexOf('-->', start + 4);
    if (end === -1) break;
    kept.push(text.slice(at, start));
    at = end + 3;
  }
  kept.push(text.slice(at));
  return kept.join('');
}
