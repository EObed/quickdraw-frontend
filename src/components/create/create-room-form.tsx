"use client";

import { Check } from "lucide-react";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";

import { createRoom, type CreateRoomState } from "@/app/create/actions";
import { disabledAction, primaryAction } from "@/components/game-styles";
import { DISPLAY_NAME_INPUT_MAX } from "@/lib/names";
import { cn } from "@/lib/utils";
import type { CategoriesData } from "@/shared/api";
import type { PlayerRole } from "@/shared/events";
import {
  QUESTION_COUNTS,
  QUESTION_DURATION_SEC,
  REVEAL_DURATION_SEC,
  type QuestionCount,
} from "@/shared/game";

const MIXED_BAG = "mixed";

const fieldLabel =
  "font-mono text-xs tracking-widest text-muted-foreground uppercase";

// The host either plays along or runs the game on a big screen (a laptop
// on a TV) without answering.
const HOST_ROLE_OPTIONS: { role: PlayerRole; name: string; detail: string }[] =
  [
    {
      role: "player",
      name: "I'll play",
      detail: "Run the game and answer along with everyone.",
    },
    {
      role: "spectator",
      name: "I'll host on a big screen",
      detail:
        "You'll run the game and show it to everyone, but you won't answer.",
    },
  ];

const tile =
  "flex cursor-pointer flex-col gap-1 rounded-md border-2 border-border bg-card px-4 py-3 text-left transition-colors peer-checked:border-primary peer-checked:bg-primary/10 peer-focus-visible:ring-3 peer-focus-visible:ring-foreground peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background hover:border-foreground/40";

export function CreateRoomForm({ data }: { data: CategoriesData }) {
  const [state, formAction, pending] = useActionState<
    CreateRoomState,
    FormData
  >(createRoom, {});

  const [displayName, setDisplayName] = useState("");
  const [hostRole, setHostRole] = useState<PlayerRole>("player");
  const [category, setCategory] = useState(MIXED_BAG);
  const [questionCount, setQuestionCount] = useState<QuestionCount>(10);
  const [questionDuration, setQuestionDuration] = useState<number>(
    QUESTION_DURATION_SEC.default,
  );
  const [revealDuration, setRevealDuration] = useState<number>(
    REVEAL_DURATION_SEC.default,
  );

  const displayNameRef = useRef<HTMLInputElement>(null);

  // After a failed submit, move the cursor to the name box so screen readers
  // read its error. (The Create button is turned off while waiting, which
  // would otherwise leave the cursor nowhere.)
  useEffect(() => {
    if (state.nameError) displayNameRef.current?.focus();
  }, [state]);

  const allowedCounts =
    category === MIXED_BAG
      ? data.mixedBag.allowedQuestionCounts
      : (data.categories.find((c) => c.id === category)
          ?.allowedQuestionCounts ?? []);

  function chooseCategory(id: string) {
    setCategory(id);
    const allowed =
      id === MIXED_BAG
        ? data.mixedBag.allowedQuestionCounts
        : (data.categories.find((c) => c.id === id)?.allowedQuestionCounts ??
          []);
    // Keep the chosen count if the new category supports it.
    if (!allowed.includes(questionCount) && allowed.length > 0) {
      setQuestionCount(allowed[allowed.length - 1]);
    }
  }

  const categoryOptions: { id: string; name: string; detail?: string }[] = [
    { id: MIXED_BAG, name: "Mixed Bag", detail: "All categories" },
    ...data.categories.map((c) => ({ id: c.id, name: c.name })),
  ];

  // Why some counts are greyed out, e.g. "Music doesn't have enough
  // questions for more than 10." Empty when every count is allowed.
  const categoryName =
    categoryOptions.find((option) => option.id === category)?.name ?? "";
  const countNote =
    allowedCounts.length === QUESTION_COUNTS.length
      ? ""
      : allowedCounts.length === 0
        ? `${categoryName} doesn't have enough questions yet.`
        : `${categoryName} doesn't have enough questions for more than ${allowedCounts[allowedCounts.length - 1]}.`;

  return (
    <form
      // Submitted by hand instead of action={formAction}: React clears a
      // form after its action runs, which would wipe the host's choices
      // whenever the server sends back a mistake to fix.
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className="flex flex-col gap-8"
      noValidate
    >
      {/* Display name */}
      <div className="flex flex-col gap-2">
        <label htmlFor="displayName" className={fieldLabel}>
          Your name
        </label>
        <input
          ref={displayNameRef}
          id="displayName"
          name="displayName"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={DISPLAY_NAME_INPUT_MAX}
          autoComplete="nickname"
          required
          aria-invalid={state.nameError ? true : undefined}
          aria-describedby={state.nameError ? "displayName-error" : undefined}
          className="h-12 rounded-md border-2 border-border bg-card px-4 text-lg outline-none focus-visible:border-primary aria-invalid:border-destructive"
          // A spectating host's name is what the lobby shows for the screen.
          placeholder={
            hostRole === "spectator" ? "e.g. Big Screen" : "e.g. Ama"
          }
        />
        {state.nameError && (
          <p
            id="displayName-error"
            className="text-sm text-destructive md:text-center"
          >
            {state.nameError}
          </p>
        )}
      </div>

      {/* Play or spectate */}
      <fieldset className="flex flex-col gap-2">
        <legend className={cn(fieldLabel, "mb-2")}>
          How will you take part?
        </legend>
        {/* One per row on very narrow screens (a small phone zoomed in). */}
        <div className="grid auto-rows-fr grid-cols-2 gap-2 max-[20rem]:grid-cols-1">
          {HOST_ROLE_OPTIONS.map((option) => (
            <div key={option.role}>
              <input
                type="radio"
                id={`hostRole-${option.role}`}
                name="hostRole"
                value={option.role}
                checked={hostRole === option.role}
                onChange={() => setHostRole(option.role)}
                className="peer sr-only"
              />
              <label
                htmlFor={`hostRole-${option.role}`}
                className={cn(tile, "h-full")}
              >
                <span className="flex items-start justify-between gap-2 font-semibold">
                  {option.name}
                  {hostRole === option.role && (
                    <Check
                      aria-hidden
                      className="size-5 shrink-0 text-primary"
                    />
                  )}
                </span>
                <span className="text-xs text-muted-foreground">
                  {option.detail}
                </span>
              </label>
            </div>
          ))}
        </div>
      </fieldset>

      {/* Category */}
      <fieldset className="flex flex-col gap-2">
        <legend className={cn(fieldLabel, "mb-2")}>Category</legend>
        {/* One per row on very narrow screens (a small phone zoomed in). */}
        <div className="grid auto-rows-fr grid-cols-2 gap-2 max-[20rem]:grid-cols-1 sm:grid-cols-4">
          {categoryOptions.map((option) => (
            <div key={option.id}>
              <input
                type="radio"
                id={`category-${option.id}`}
                name="category"
                value={option.id}
                checked={category === option.id}
                onChange={() => chooseCategory(option.id)}
                className="peer sr-only"
              />
              <label
                htmlFor={`category-${option.id}`}
                className={cn(tile, "h-full")}
              >
                <span className="flex items-start justify-between gap-2 font-semibold">
                  {option.name}
                  {category === option.id && (
                    <Check
                      aria-hidden
                      className="size-5 shrink-0 text-primary"
                    />
                  )}
                </span>
                {option.detail && (
                  <span className="text-xs text-muted-foreground">
                    {option.detail}
                  </span>
                )}
              </label>
            </div>
          ))}
        </div>
      </fieldset>

      {/* Question count */}
      <fieldset
        className="flex flex-col gap-2"
        aria-describedby={countNote ? "count-note" : undefined}
      >
        <legend className={cn(fieldLabel, "mb-2")}>Questions</legend>
        {/* Five in a row normally; wraps onto more rows when zoomed in. */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(3rem,1fr))] gap-2">
          {QUESTION_COUNTS.map((count) => {
            const allowed = allowedCounts.includes(count);
            return (
              <div key={count}>
                <input
                  type="radio"
                  id={`count-${count}`}
                  name="questionCount"
                  value={count}
                  checked={questionCount === count}
                  disabled={!allowed}
                  onChange={() => setQuestionCount(count)}
                  className="peer sr-only"
                />
                <label
                  htmlFor={`count-${count}`}
                  className={cn(
                    tile,
                    "items-center px-0 font-heading text-lg peer-checked:bg-primary peer-checked:text-primary-foreground",
                    !allowed && "cursor-not-allowed opacity-30",
                  )}
                >
                  {count}
                </label>
              </div>
            );
          })}
        </div>
        {/* Always in the page so a new note is read out when the category
            changes. */}
        <p
          id="count-note"
          aria-live="polite"
          className="min-h-5 text-sm text-muted-foreground md:text-center"
        >
          {countNote}
        </p>
      </fieldset>

      {/* Timers */}
      <div className="grid gap-6 sm:grid-cols-2">
        <Slider
          id="questionDurationSec"
          label="Time per question"
          min={QUESTION_DURATION_SEC.min}
          max={QUESTION_DURATION_SEC.max}
          step={5}
          value={questionDuration}
          onChange={setQuestionDuration}
        />
        <Slider
          id="revealDurationSec"
          label="Answer shown for"
          min={REVEAL_DURATION_SEC.min}
          max={REVEAL_DURATION_SEC.max}
          step={1}
          value={revealDuration}
          onChange={setRevealDuration}
        />
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-destructive md:text-center">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className={cn(primaryAction, pending && disabledAction)}
      >
        {pending ? "Creating room..." : "Create room"}
      </button>
    </form>
  );
}

function Slider({
  id,
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className={fieldLabel}>
          {label}
        </label>
        <span className="font-mono text-sm">{value} sec</span>
      </div>
      <input
        type="range"
        id={id}
        name={id}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={`${value} seconds`}
        className="h-2 w-full cursor-pointer accent-primary"
      />
    </div>
  );
}
