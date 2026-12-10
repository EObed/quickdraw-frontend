import { notFound } from "next/navigation";

import { ScreenPreview } from "./screen-preview";

// TEMPORARY dev-only preview of a spectating host's big screen with sample
// questions, until the live game exists (backend Phase 5). In a production
// build this page is "not found". Delete the whole src/app/dev folder when
// done.
export default function ScreenPreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  return (
    <main className="flex flex-1 flex-col px-6 py-8 lg:px-12">
      <ScreenPreview />
    </main>
  );
}
