import type { Metadata } from "next";
import Link from "next/link";

import { primaryAction, secondaryAction } from "@/components/game-styles";

export const metadata: Metadata = {
  title: "Not found · QuickDraw",
};

/**
 * Shown for any address that doesn't exist, and whenever a page calls
 * notFound() (e.g. a room link with a badly formed code).
 */
export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col px-6 py-10">
      <div className="mx-auto flex min-h-[calc(100svh-5rem)] w-full max-w-md flex-col items-center justify-center gap-10 text-center">
        <Link
          href="/"
          className="font-heading text-xl tracking-tight text-muted-foreground hover:text-foreground"
        >
          Quick<span className="text-primary">Draw</span>
        </Link>

        <div className="flex flex-col items-center gap-4">
          <p className="rounded-sm border border-border px-2 py-1 font-mono text-xs tracking-widest text-muted-foreground uppercase">
            Error 404
          </p>
          <h1 className="font-heading text-4xl leading-tight text-balance">
            Missed the <span className="text-primary">target</span>
          </h1>
          <p className="text-muted-foreground">
            There&apos;s nothing at this address. If someone sent you a room
            link, check the code or ask them for a new one.
          </p>
        </div>

        <div className="flex w-full flex-col gap-3">
          <Link href="/" className={primaryAction}>
            Home
          </Link>
          <Link href="/join" className={secondaryAction}>
            Join a room
          </Link>
        </div>
      </div>
    </main>
  );
}
