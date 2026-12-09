import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { RoomCodeShare } from "@/components/room/room-code-share";
import { roomCodeSchema } from "@/lib/room-code";

export const metadata: Metadata = {
  title: "Room · QuickDraw",
};

// TEMPORARY: a simple room page with the code and share buttons, so Create and
// Join have somewhere to land. The real Lobby/Question/Results views come in
// checklist step 6.3, when the backend's live connection is ready.
export default function RoomPage({ params }: PageProps<"/room/[code]">) {
  return (
    <main className="flex flex-1 flex-col px-6 py-10 md:justify-center md:pb-32">
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-10 text-center">
        <Link
          href="/"
          className="font-heading text-xl tracking-tight text-muted-foreground hover:text-foreground"
        >
          Quick<span className="text-primary">Draw</span>
        </Link>

        {/* The code comes from the URL, so it loads in its own Suspense
            boundary and the rest of the page shows straight away. */}
        <Suspense
          fallback={
            <p
              role="status"
              className="text-muted-foreground motion-safe:animate-pulse"
            >
              Loading room...
            </p>
          }
        >
          <RoomCode params={params} />
        </Suspense>

        <p className="text-sm text-muted-foreground">
          Share the code with your friends. The lobby is coming soon.
        </p>
      </div>
    </main>
  );
}

async function RoomCode({
  params,
}: {
  params: PageProps<"/room/[code]">["params"];
}) {
  const parsed = roomCodeSchema.safeParse((await params).code);
  if (!parsed.success) notFound();
  return <RoomCodeShare code={parsed.data} />;
}
