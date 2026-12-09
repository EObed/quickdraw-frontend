import Link from "next/link";
import { connection } from "next/server";

import { CreateRoomForm } from "@/components/create/create-room-form";
import type { CategoriesData } from "@/lib/contract";
import { apiRequest } from "@/lib/server/api";

/**
 * Server component: loads the categories from the game server, then renders
 * the form. Streams in under the page's <Suspense> fallback.
 */
export async function CreateRoomLoader() {
  await connection();
  const result = await apiRequest<CategoriesData>("/api/categories");

  if (!result.ok) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 md:items-center md:text-center"
      >
        <p className="text-muted-foreground">
          We couldn&apos;t load the categories. The game server may still be
          waking up.
        </p>
        {/* A full page reload runs the server-side fetch again. */}
        <a
          href="/create"
          className="font-semibold underline underline-offset-4"
        >
          Try again
        </a>
        <Link href="/" className="text-sm text-muted-foreground underline">
          Back to home
        </Link>
      </div>
    );
  }

  return <CreateRoomForm data={result.data} />;
}
