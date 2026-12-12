/** The rules the host picked, so everyone knows what they're playing. */
export function SettingsSummary({
  categoryName,
  questionCount,
  questionDurationSec,
  revealDurationSec,
}: {
  /** null means Mixed Bag (all categories). */
  categoryName: string | null;
  questionCount: number;
  questionDurationSec: number;
  revealDurationSec: number;
}) {
  const rows: [string, string][] = [
    ["Category", categoryName ?? "Mixed Bag"],
    ["Questions", String(questionCount)],
    ["Time per question", `${questionDurationSec} sec`],
    ["Answer shown for", `${revealDurationSec} sec`],
  ];

  return (
    <section aria-labelledby="settings-heading" className="flex flex-col gap-3">
      <h2
        id="settings-heading"
        className="font-mono text-xs tracking-widest text-muted-foreground uppercase"
      >
        Settings
      </h2>
      {/* One column on very narrow screens (a small phone zoomed in). */}
      <dl className="grid grid-cols-2 gap-2 max-[20rem]:grid-cols-1">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex min-w-0 flex-col gap-0.5 rounded-md border-2 border-border bg-card px-4 py-2"
          >
            <dt className="text-xs text-muted-foreground">{label}</dt>
            {/* Plain text only: never rendered as HTML. */}
            <dd className="font-semibold wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
