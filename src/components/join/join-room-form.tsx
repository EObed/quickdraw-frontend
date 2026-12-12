"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";

import { joinRoom, type JoinRoomState } from "@/app/join/actions";
import { disabledAction, primaryAction } from "@/components/game-styles";
import { DISPLAY_NAME_INPUT_MAX } from "@/lib/names";
import { normalizeRoomCode, ROOM_CODE_LENGTH } from "@/lib/room-code";
import { cn } from "@/lib/utils";

const fieldLabel =
  "font-mono text-xs tracking-widest text-muted-foreground uppercase";

const textInput =
  "h-12 rounded-md border-2 border-border bg-card px-4 text-lg outline-none focus-visible:border-primary aria-invalid:border-destructive";

export function JoinRoomForm({ initialCode }: { initialCode: string }) {
  const [state, formAction, pending] = useActionState<JoinRoomState, FormData>(
    joinRoom,
    {},
  );

  const [roomCode, setRoomCode] = useState(initialCode);
  const [displayName, setDisplayName] = useState("");

  const roomCodeRef = useRef<HTMLInputElement>(null);
  const displayNameRef = useRef<HTMLInputElement>(null);

  // After a failed submit, move the cursor to the first field with a mistake.
  // Screen readers then read that field and its error, which they wouldn't
  // do just because the error text appeared.
  useEffect(() => {
    if (state.codeError) roomCodeRef.current?.focus();
    else if (state.nameError) displayNameRef.current?.focus();
  }, [state]);

  return (
    <form
      // Submitted by hand instead of action={formAction}: React clears a
      // form after its action runs, which would wipe what the player typed
      // whenever the server sends back a mistake to fix.
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className="flex flex-col gap-8"
      noValidate
    >
      {/* Room code */}
      <div className="flex flex-col gap-2">
        <label htmlFor="roomCode" className={fieldLabel}>
          Room code
        </label>
        <input
          ref={roomCodeRef}
          id="roomCode"
          name="roomCode"
          value={roomCode}
          onChange={(e) => setRoomCode(normalizeRoomCode(e.target.value))}
          maxLength={ROOM_CODE_LENGTH}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          required
          aria-invalid={state.codeError ? true : undefined}
          aria-describedby={state.codeError ? "roomCode-error" : undefined}
          className={cn(
            textInput,
            "h-16 text-center font-mono text-3xl tracking-[0.4em]",
          )}
        />
        {state.codeError && (
          <p id="roomCode-error" className="text-sm text-destructive">
            {state.codeError}
          </p>
        )}
      </div>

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
          // The code is already filled in from a share link: start on the name.
          autoFocus={initialCode.length === ROOM_CODE_LENGTH}
          required
          aria-invalid={state.nameError ? true : undefined}
          aria-describedby={state.nameError ? "displayName-error" : undefined}
          className={textInput}
          placeholder="e.g. Kofi"
        />
        {state.nameError && (
          <p id="displayName-error" className="text-sm text-destructive">
            {state.nameError}
          </p>
        )}
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className={cn(primaryAction, pending && disabledAction)}
      >
        {pending ? "Joining..." : "Join room"}
      </button>
    </form>
  );
}
