const RULES = [
  {
    title: "Make a room.",
    text: "The host picks a category and the number of questions, then shares the room code.",
  },
  {
    title: "Join.",
    text: "Friends enter the code and a name. The host starts when everyone's in.",
  },
  {
    title: "Answer fast.",
    text: "Each question has 4 options and a timer. The first correct answer wins the point.",
  },
  {
    title: "One try only.",
    text: "A wrong answer locks you out of that question, so be quick but careful.",
  },
  {
    title: "Keep it secret.",
    text: "When someone gets it, everyone sees the right answer, but only the winner knows it was them.",
  },
  {
    title: "Scores stay hidden.",
    text: "You only see your own score until the final results.",
  },
  {
    title: "Ties go to a shootout.",
    text: "If players tie for first, they play a sudden-death round: first to 2 correct answers wins (5 questions max).",
  },
  {
    title: "Who was first?",
    text: "The game server decides, by the order it receives answers. A slow connection can cost you a close race.",
  },
];

/** The game rules in plain words, shown on the Home page. */
export function HowToPlay() {
  return (
    <section
      aria-labelledby="how-to-play"
      className="mx-auto mt-16 flex w-full max-w-2xl flex-col gap-6"
    >
      <h2
        id="how-to-play"
        // Lets the "How to play" link move the keyboard cursor here, not just
        // scroll, so screen readers read the heading.
        tabIndex={-1}
        className="scroll-mt-10 text-center font-heading text-3xl leading-none sm:text-4xl"
      >
        How to play
      </h2>

      <ol className="grid gap-3 sm:grid-cols-2">
        {RULES.map((rule, index) => (
          <li
            key={rule.title}
            // Very narrow screens (a small phone zoomed in): number above the
            // text, so long words still fit.
            className="flex gap-4 rounded-md border-2 border-border bg-card px-4 py-3 max-[20rem]:flex-col max-[20rem]:gap-2"
          >
            <span
              aria-hidden
              className="font-heading text-2xl leading-none text-primary"
            >
              {index + 1}
            </span>
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">
                {rule.title}
              </span>{" "}
              {rule.text}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
