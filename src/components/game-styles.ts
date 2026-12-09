import { cn } from "@/lib/utils";

// Shared arcade-style button classes, used by links and buttons alike.
const actionBase =
  "flex h-14 w-full items-center justify-center rounded-md border-2 font-heading text-lg tracking-wide uppercase transition-transform outline-none focus-visible:ring-3 focus-visible:ring-ring/60";

export const primaryAction = cn(
  actionBase,
  // Keyboard focus: a yellow ring would vanish against the yellow button, so
  // use a white ring with a dark gap between it and the button.
  "focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  "border-primary bg-primary text-primary-foreground shadow-[4px_4px_0_0_var(--color-foreground)] motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0.5 motion-safe:active:shadow-none",
);

export const secondaryAction = cn(
  actionBase,
  "border-foreground bg-transparent text-foreground motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0.5",
);

export const disabledAction =
  "cursor-not-allowed opacity-40 shadow-none motion-safe:hover:translate-y-0";
