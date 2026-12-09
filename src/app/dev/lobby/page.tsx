import { notFound } from "next/navigation";

import { LobbyPreview } from "./lobby-preview";

// TEMPORARY dev-only preview of the lobby pieces with sample players, until
// the real lobby exists (checklist 6.4/6.5). In a production build this
// page is "not found". Delete the whole src/app/dev folder when done.
export default function LobbyPreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  return (
    <main className="flex flex-1 flex-col px-6 py-10">
      <div className="mx-auto flex w-full max-w-md flex-col gap-10">
        <LobbyPreview />
      </div>
    </main>
  );
}
