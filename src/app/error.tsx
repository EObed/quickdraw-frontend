"use client";

import Link from "next/link";
import { useEffect } from "react";

import { primaryAction, secondaryAction } from "@/components/game-styles";

/**
 * Shown when a page crashes. "Try again" asks the server for the page once
 * more, which fixes passing problems like a dropped connection.
 *
 * Errors from the server arrive without their real message (Next.js hides
 * it), only a short reference code that matches the server's logs.
 */
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <main className="flex flex-1 flex-col px-6 py-10">
      {/* Client components can't export metadata, so set the title here. */}
      <title>Something went wrong · QuickDraw</title>
      <div className="mx-auto flex min-h-[calc(100svh-5rem)] w-full max-w-md flex-col items-center justify-center gap-10 text-center">
        <Link
          href="/"
          className="font-heading text-xl tracking-tight text-muted-foreground hover:text-foreground"
        >
          Quick<span className="text-primary">Draw</span>
        </Link>

        <div className="flex flex-col items-center gap-4">
          <p className="rounded-sm border border-border px-2 py-1 font-mono text-xs tracking-widest text-muted-foreground uppercase">
            Error
          </p>
          <h1 className="font-heading text-4xl leading-tight text-balance">
            Something <span className="text-primary">misfired</span>
          </h1>
          <p className="text-muted-foreground">
            This page hit a problem on our side. Try again, and if it keeps
            happening, head home and start over.
          </p>
          {digest && (
            <p className="font-mono text-xs text-muted-foreground">
              Ref: {digest}
            </p>
          )}
        </div>

        <div className="flex w-full flex-col gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className={primaryAction}
          >
            Try again
          </button>
          <Link href="/" className={secondaryAction}>
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
