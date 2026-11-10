import { useEffect } from "react";

/* ---------------------------------------------------------------------------
   DUNST

   The notification daemon. A desktop tells you when something happened
   somewhere you were not looking, and this interface had nowhere to say so:
   `theme` changed six things at once with no word about what it had done,
   and a window you focused with the keyboard gave no sign it had moved.

   One stack, bottom right, newest at the bottom, each card gone after a few
   seconds. Not an alert: these are confirmations of things the visitor just
   did, so they are announced politely and never steal focus.
   --------------------------------------------------------------------------- */

const LIFE_MS = 3600;

function Notice({ notice, onDone }) {
  useEffect(() => {
    const id = window.setTimeout(() => onDone(notice.id), LIFE_MS);
    return () => window.clearTimeout(id);
  }, [notice.id, onDone]);

  return (
    <li className="notice window glass-bar flex min-w-[220px] max-w-[320px] flex-col gap-25 rounded-lg border border-line px-200 py-100">
      <span className="font-mono caption-3 text-accent">{notice.title}</span>
      {notice.body ? (
        <span className="font-mono caption-5 text-ink-muted">{notice.body}</span>
      ) : null}
    </li>
  );
}

export default function Notifications({ notices, onDismiss }) {
  if (!notices.length) return null;

  return (
    /* aria-live rather than role="alert": these confirm something the
       visitor just asked for, so they are read after whatever the action
       itself announced rather than cutting across it. */
    <ul
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed bottom-500 right-300 z-50 m-0 flex list-none flex-col gap-100 p-0"
    >
      {notices.map((n) => (
        <Notice key={n.id} notice={n} onDone={onDismiss} />
      ))}
    </ul>
  );
}
