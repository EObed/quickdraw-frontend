import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { CreateRoomLoader } from "@/components/create/create-room-loader";

export const metadata: Metadata = {
  title: "Create a room · QuickDraw",
};

export default function CreatePage() {
  return (
    <main className="flex flex-1 flex-col px-6 py-10 md:justify-center md:pb-32">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
        <header className="flex flex-col gap-3 md:items-center md:text-center">
          <Link
            href="/"
            className="font-heading text-xl tracking-tight text-muted-foreground hover:text-foreground"
          >
            Quick<span className="text-primary">Draw</span>
          </Link>
          {/* Smaller on very narrow screens (e.g. a small phone zoomed to
              200%), where "CREATE" would stick out past the edge. */}
          <h1 className="font-heading text-4xl leading-none max-[20rem]:text-2xl sm:text-5xl">
            Create a room
          </h1>
          <p className="text-muted-foreground">
            Pick the rules, then share the room code with your friends.
          </p>
        </header>

        <Suspense
          fallback={
            <p
              role="status"
              className="text-muted-foreground motion-safe:animate-pulse md:text-center"
            >
              Loading categories...
            </p>
          }
        >
          <CreateRoomLoader />
        </Suspense>
      </div>
    </main>
  );
}
