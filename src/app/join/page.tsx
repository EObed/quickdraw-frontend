import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { JoinRoomForm } from "@/components/join/join-room-form";
import { normalizeRoomCode, ROOM_CODE_LENGTH } from "@/lib/room-code";

export const metadata: Metadata = {
  title: "Join a room · QuickDraw",
};

export default function JoinPage({ searchParams }: PageProps<"/join">) {
  return (
    <main className="flex flex-1 flex-col px-6 py-10 md:justify-center">
      <div className="mx-auto flex w-full max-w-md flex-col gap-8">
        <header className="flex flex-col gap-3 md:items-center md:text-center">
          <Link
            href="/"
            className="font-heading text-xl tracking-tight text-muted-foreground hover:text-foreground"
          >
            Quick<span className="text-primary">Draw</span>
          </Link>
          <h1 className="font-heading text-4xl leading-none sm:text-5xl">
            Join a room
          </h1>
          <p className="text-muted-foreground">
            Enter the code your host shared and pick a name.
          </p>
        </header>

        {/* The form reads ?code= from the URL, so it sits in its own
            Suspense boundary and the rest of the page can load straight away. */}
        <Suspense fallback={<JoinRoomForm initialCode="" />}>
          <JoinFormWithCode searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function JoinFormWithCode({
  searchParams,
}: {
  searchParams: PageProps<"/join">["searchParams"];
}) {
  const { code } = await searchParams;
  const raw = typeof code === "string" ? code : "";
  const initialCode = normalizeRoomCode(raw).slice(0, ROOM_CODE_LENGTH);
  return <JoinRoomForm initialCode={initialCode} />;
}
