import { notFound } from "next/navigation";

import { ShootoutPreview } from "./shootout-preview";

// TEMPORARY dev-only preview of the shootout with sample players, until the
// live game exists (backend Phase 5). In a production build this page is
// "not found". Delete the whole src/app/dev folder when done.
export default function ShootoutPreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  return (
    <main className="flex flex-1 flex-col px-6 py-10 lg:px-12">
      <ShootoutPreview />
    </main>
  );
}
