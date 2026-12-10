import { notFound } from "next/navigation";

import { ResultsPreview } from "./results-preview";

// TEMPORARY dev-only preview of the results screen with sample standings,
// until the live game exists (backend Phase 5). In a production build this
// page is "not found". Delete the whole src/app/dev folder when done.
export default function ResultsPreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  return (
    <main className="flex flex-1 flex-col px-6 py-10 lg:px-12">
      <ResultsPreview />
    </main>
  );
}
