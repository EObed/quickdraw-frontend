import { ArrowDown } from "lucide-react";
import { Suspense } from "react";

import { HomeActions } from "@/components/home/home-actions";
import { HowToPlay } from "@/components/home/how-to-play";
import { ServerStatus } from "@/components/home/server-status";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col px-6 py-10">
      <section className="mx-auto flex min-h-[calc(100svh-5rem)] w-full max-w-2xl flex-col items-center justify-center gap-10 text-center">
        <div className="flex flex-col items-center gap-4">
          <p className="rounded-sm border border-border px-2 py-1 font-mono text-xs tracking-widest text-muted-foreground uppercase">
            Multiplayer trivia
          </p>
          {/* On very narrow screens (a small phone zoomed in) the title gets
              smaller and may break into QUICK / DRAW at the <wbr />. */}
          <h1 className="font-heading text-5xl leading-none tracking-tight max-[20rem]:text-3xl sm:text-7xl">
            Quick
            <wbr />
            <span className="text-primary">Draw</span>
          </h1>
          <p className="max-w-md text-lg text-muted-foreground">
            Fastest finger wins. Create a room, share the code, and race your
            friends to the right answer.
          </p>
        </div>

        <Suspense fallback={<HomeActions state="waking" />}>
          <ServerStatus />
        </Suspense>

        {/* Jumps down to the rules below the first screen. */}
        <a
          href="#how-to-play"
          className="flex items-center gap-1 text-sm font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          How to play
          <ArrowDown
            aria-hidden
            className="size-4 motion-safe:animate-bounce"
          />
        </a>
      </section>

      <HowToPlay />

      <footer className="mx-auto mt-10 max-w-md text-center text-xs text-muted-foreground">
        We only store the display name you choose. Game data is deleted after 7
        days.
      </footer>
    </main>
  );
}
