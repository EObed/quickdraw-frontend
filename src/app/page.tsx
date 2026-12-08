import { Suspense } from "react";

import { HomeActions } from "@/components/home/home-actions";
import { ServerStatus } from "@/components/home/server-status";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col px-6 py-10">
      <section className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-10 text-center">
        <div className="flex flex-col items-center gap-4">
          <p className="rounded-sm border border-border px-2 py-1 font-mono text-xs tracking-widest text-muted-foreground uppercase">
            Multiplayer trivia
          </p>
          <h1 className="font-heading text-5xl leading-none tracking-tight sm:text-7xl">
            Quick<span className="text-primary">Draw</span>
          </h1>
          <p className="max-w-md text-lg text-muted-foreground">
            Fastest finger wins. Create a room, share the code, and race your
            friends to the right answer.
          </p>
        </div>

        <Suspense fallback={<HomeActions state="waking" />}>
          <ServerStatus />
        </Suspense>
      </section>

      <footer className="mx-auto mt-10 max-w-md text-center text-xs text-muted-foreground">
        We only store the display name you choose. Game data is deleted after 7
        days.
      </footer>
    </main>
  );
}
