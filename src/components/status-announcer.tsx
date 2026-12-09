"use client";

import { useEffect, useState } from "react";

// Screen readers often skip a message that arrives with a brand-new part of
// the page, but they do read text that changes inside a message area that
// was already there. So this area starts empty and the text is put in a
// moment later.
const ANNOUNCE_DELAY_MS = 250;

/** Hidden on screen; reads `message` out to screen-reader users. */
export function StatusAnnouncer({ message }: { message: string }) {
  const [text, setText] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setText(message), ANNOUNCE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <p role="status" aria-live="polite" className="sr-only">
      {text}
    </p>
  );
}
