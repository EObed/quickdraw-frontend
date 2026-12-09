import { notFound } from "next/navigation";

import { AnswersPreview } from "./answers-preview";

// TEMPORARY dev-only preview of the answer buttons with sample data, until
// the real question screen exists (checklist 6.4/6.6). In a production build
// this page is "not found". Delete the whole src/app/dev folder when done.
export default function AnswersPreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  return (
    <main className="flex flex-1 flex-col px-6 py-10">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
        <header className="flex flex-col gap-2">
          <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
            Dev preview
          </p>
          <h1 className="font-heading text-3xl leading-none">Answer buttons</h1>
        </header>
        <AnswersPreview />
      </div>
    </main>
  );
}
