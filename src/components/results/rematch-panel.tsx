"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

import {
  disabledAction,
  primaryAction,
  secondaryAction,
} from "@/components/game-styles";
import { friendlyError } from "@/lib/errors";
import { cn } from "@/lib/utils";
import type { ApiResponse, CategoriesData } from "@/shared/api";
import type { GameSettings } from "@/shared/events";
import {
  MAX_PLAYERS,
  QUESTION_COUNTS,
  QUESTION_DURATION_SEC,
  REVEAL_DURATION_SEC,
  type QuestionCount,
} from "@/shared/game";
import type { RematchSettings } from "@/shared/rooms";

const MIXED_BAG = "mixed";

/**
 * Under the results (rematch). The host plays again in the same room, with
 * the same rules or new ones; everyone else waits for them. On success the
 * new lobby arrives as room:state and replaces this screen.
 */
export function RematchPanel({
  isHost,
  hostName,
  settings,
  categories,
  playersInRoom,
  onRematch,
}: {
  isHost: boolean;
  hostName: string;
  /** The game that just finished, the starting point for new rules. */
  settings: GameSettings;
  /** null if they couldn't be loaded: then only "same rules" is offered. */
  categories: CategoriesData | null;
  /** Answering players still in the room: the fewest seats allowed. */
  playersInRoom: number;
  onRematch: (changes: RematchSettings) => Promise<ApiResponse<null>>;
}) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isHost) {
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-3 text-center">
        {/* Plain text only: never rendered as HTML. */}
        <p role="status" className="wrap-anywhere text-muted-foreground">
          Waiting for {hostName} to start another game...
        </p>
        <Link href="/" className={secondaryAction}>
          Home
        </Link>
      </div>
    );
  }

  async function playAgain(changes: RematchSettings) {
    setBusy(true);
    setError(null);
    const reply = await onRematch(changes);
    // gameNotFinished: our first try got through; the lobby is on its way.
    if (reply.ok || reply.code === "gameNotFinished") return;
    setBusy(false);
    setError(
      // The server says how many questions there are, or that there are too
      // many players for the seats.
      reply.code === "notEnoughQuestions" || reply.code === "validationError"
        ? reply.message
        : friendlyError(reply.code),
    );
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      {editing && categories ? (
        <RematchRulesForm
          current={settings}
          categories={categories}
          minPlayers={Math.max(MAX_PLAYERS.min, playersInRoom)}
          busy={busy}
          onSubmit={playAgain}
          onCancel={() => {
            setEditing(false);
            setError(null);
          }}
        />
      ) : (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() => playAgain({})}
            className={cn(primaryAction, busy && disabledAction)}
          >
            {busy ? "Starting..." : "Play again"}
          </button>
          {categories && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setEditing(true)}
              className={cn(secondaryAction, busy && disabledAction)}
            >
              Change rules
            </button>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="text-center text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** The rules for the next game, starting from the last game's. */
function RematchRulesForm({
  current,
  categories,
  minPlayers,
  busy,
  onSubmit,
  onCancel,
}: {
  current: GameSettings;
  categories: CategoriesData;
  minPlayers: number;
  busy: boolean;
  onSubmit: (settings: RematchSettings) => void;
  onCancel: () => void;
}) {
  const [category, setCategory] = useState(current.categoryId ?? MIXED_BAG);
  const [questionCount, setQuestionCount] = useState(
    current.questionCount as QuestionCount,
  );
  const [questionDurationSec, setQuestionDuration] = useState(
    current.questionDurationSec,
  );
  const [revealDurationSec, setRevealDuration] = useState(
    current.revealDurationSec,
  );
  const [chosenMaxPlayers, setMaxPlayers] = useState(current.maxPlayers);
  // Never below the players still in the room.
  const maxPlayers = Math.max(chosenMaxPlayers, minPlayers);

  const allowedFor = (id: string) =>
    id === MIXED_BAG
      ? categories.mixedBag.allowedQuestionCounts
      : (categories.categories.find((c) => c.id === id)
          ?.allowedQuestionCounts ?? []);
  const allowed = allowedFor(category);

  function chooseCategory(id: string) {
    setCategory(id);
    const next = allowedFor(id);
    // Keep the chosen count if the new category supports it.
    if (!next.includes(questionCount) && next.length > 0) {
      setQuestionCount(next[next.length - 1]);
    }
  }

  const cantStart = busy || !allowed.includes(questionCount);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          categoryId: category === MIXED_BAG ? null : category,
          questionCount,
          questionDurationSec,
          revealDurationSec,
          maxPlayers,
        });
      }}
    >
      <SelectField label="Category" value={category} onChange={chooseCategory}>
        <option value={MIXED_BAG}>Mixed Bag</option>
        {categories.categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </SelectField>

      <SelectField
        label="Questions"
        value={questionCount}
        onChange={(v) => setQuestionCount(Number(v) as QuestionCount)}
      >
        {QUESTION_COUNTS.map((n) => (
          <option key={n} value={n} disabled={!allowed.includes(n)}>
            {n}
          </option>
        ))}
      </SelectField>

      <SelectField
        label="Time per question"
        value={questionDurationSec}
        onChange={(v) => setQuestionDuration(Number(v))}
      >
        {range(QUESTION_DURATION_SEC.min, QUESTION_DURATION_SEC.max, 5).map(
          (s) => (
            <option key={s} value={s}>
              {s} sec
            </option>
          ),
        )}
      </SelectField>

      <SelectField
        label="Answer shown for"
        value={revealDurationSec}
        onChange={(v) => setRevealDuration(Number(v))}
      >
        {range(REVEAL_DURATION_SEC.min, REVEAL_DURATION_SEC.max, 1).map((s) => (
          <option key={s} value={s}>
            {s} sec
          </option>
        ))}
      </SelectField>

      <SelectField
        label="Max players"
        value={maxPlayers}
        onChange={(v) => setMaxPlayers(Number(v))}
      >
        {range(minPlayers, MAX_PLAYERS.max, 1).map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </SelectField>

      <button
        type="submit"
        disabled={cantStart}
        className={cn(
          primaryAction,
          // Longer than the other buttons: may take two lines on a phone.
          "h-auto min-h-14 px-3 py-2",
          cantStart && disabledAction,
        )}
      >
        {busy ? "Starting..." : "Play again with these rules"}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={onCancel}
        className={cn(secondaryAction, busy && disabledAction)}
      >
        Back
      </button>
    </form>
  );
}

function SelectField({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 rounded-md border-2 border-border bg-card px-3 text-base outline-none focus-visible:border-primary"
      >
        {children}
      </select>
    </label>
  );
}

// 10, 15, 20 ... from min up to max.
function range(min: number, max: number, step: number) {
  return Array.from(
    { length: Math.floor((max - min) / step) + 1 },
    (_, i) => min + i * step,
  );
}
