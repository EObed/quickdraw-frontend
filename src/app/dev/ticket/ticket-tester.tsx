"use client";

import { useState } from "react";

import {
  getSocketTicket,
  type SocketTicketResult,
} from "@/app/room/[code]/actions";

/**
 * Asks for a socket ticket for a room you've joined in this browser and
 * shows exactly what the browser receives (never the token).
 */
export function TicketTester() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<SocketTicketResult | null>(null);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <h1 className="font-heading text-2xl">Socket ticket test</h1>
      <label className="flex flex-col gap-2 text-sm">
        Room code (one you&apos;ve joined in this browser)
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          className="rounded-md border-2 border-border bg-card px-3 py-2 font-mono text-lg"
        />
      </label>
      <button
        type="button"
        onClick={async () => setResult(await getSocketTicket(code))}
        className="rounded-md border-2 border-dashed border-border px-3 py-2 font-mono text-sm uppercase"
      >
        Dev: get ticket
      </button>
      <pre
        data-testid="result"
        className="overflow-x-auto rounded-md bg-card p-3 text-xs"
      >
        {result ? JSON.stringify(result, null, 2) : "(nothing yet)"}
      </pre>
    </div>
  );
}
