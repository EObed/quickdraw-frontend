import { notFound } from "next/navigation";

import { TicketTester } from "./ticket-tester";

// TEMPORARY dev-only page to try getSocketTicket against a backend. In a
// production build this page is "not found". Delete with src/app/dev.
export default function TicketTestPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  return (
    <main className="flex flex-1 flex-col px-6 py-10">
      <TicketTester />
    </main>
  );
}
