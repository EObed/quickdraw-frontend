"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { forgetRoom } from "@/app/room/[code]/actions";
import { primaryAction, secondaryAction } from "@/components/game-styles";
import { LobbyView } from "@/components/lobby/lobby-view";
import { RematchPanel } from "@/components/results/rematch-panel";
import { ResultsScreen } from "@/components/results/results-screen";
import { LeaveRoomControl } from "@/components/room/leave-room-control";
import { QuestionStage } from "@/components/room/question-stage";
import { ReconnectingBanner } from "@/components/room/reconnecting-banner";
import { SessionReplaced } from "@/components/room/session-replaced";
import { ShootoutIntro } from "@/components/shootout/shootout-intro";
import { EndGameControl } from "@/components/spectator/end-game-control";
import { FullscreenButton } from "@/components/spectator/fullscreen-button";
import { friendlyError } from "@/lib/errors";
import type { RoomView } from "@/lib/room-store/room-reducer";
import {
  useRoomStore,
  type SimpleEvent,
} from "@/lib/room-store/use-room-store";
import { useKeepAwake } from "@/lib/use-keep-awake";
import { cn } from "@/lib/utils";
import type { ApiResponse, CategoriesData } from "@/shared/api";
import type { OptionId } from "@/shared/events";
import type { RematchSettings } from "@/shared/rooms";

// The tie-break intro lasts this long on the server (shootout:started's
// firstQuestionAt), used for the intro's bar.
const SHOOTOUT_INTRO_MS = 3_000;

/**
 * The live room (T5): one socket and store for the page, and the screen
 * for the room's stage (lobby, question, reveal, shootout intro, results).
 * Spectating hosts get the big-screen versions. When the connection can't
 * carry on by itself (another tab took over, the server dropped it, the
 * player is gone, the room closed) the matching screen takes over; while
 * Socket.IO reconnects, a banner sits on top.
 */
export function LiveRoom({
  roomCode,
  categoryName,
  categories,
}: {
  roomCode: string;
  /** The category's name when the page loaded: the room state only has its id. */
  categoryName: string | null;
  /** For the host's Change rules form; null if they couldn't be loaded. */
  categories: CategoriesData | null;
}) {
  // Every screen in the room stays on (players and a spectating host).
  useKeepAwake();
  const { view, status, reconnect, send, submitAnswer, leave, rematch } =
    useRoomStore(roomCode);
  const router = useRouter();

  // The current category's name: the rules can change at a rematch.
  const categoryId = view?.room.settings.categoryId ?? null;
  const currentCategoryName =
    categoryId === null
      ? null
      : (categories?.categories.find((c) => c.id === categoryId)?.name ??
        categoryName);

  // Leaving is for good: forget this room's cookie, then go home.
  async function leaveRoom() {
    const reply = await leave();
    if (reply.ok) {
      await forgetRoom(roomCode);
      router.replace("/");
    }
    return reply;
  }
  // Keeps the "another tab" screen up while Take over connects.
  const [takingOver, setTakingOver] = useState(false);

  if (status === "replaced" || (takingOver && status === "connecting")) {
    return (
      <SessionReplaced
        takingOver={status === "connecting"}
        onTakeOver={() => {
          setTakingOver(true);
          reconnect();
        }}
      />
    );
  }
  if (status === "dropped") {
    return (
      <ConnectionMessage
        title="Disconnected"
        body="The game server closed this connection."
        action={
          <button
            type="button"
            onClick={() => {
              setTakingOver(false);
              reconnect();
            }}
            className={primaryAction}
          >
            Reconnect
          </button>
        }
      />
    );
  }
  if (status === "removed") {
    return (
      <ConnectionMessage
        title="You're no longer in this game"
        body="You may have left the room, or this link is from an old game."
        action={
          <Link href={`/join?code=${roomCode}`} className={primaryAction}>
            Join again
          </Link>
        }
      />
    );
  }
  if (status === "left") {
    // Shown only for the moment before the page goes home.
    return (
      <ConnectionMessage title="You left the room" body="Thanks for playing!" />
    );
  }
  if (status === "roomClosed") {
    return (
      <ConnectionMessage
        title="This room has closed"
        body="Start a new game from the home page."
      />
    );
  }

  return (
    <>
      {status === "reconnecting" && <ReconnectingBanner />}
      {view && (
        <RoomBar
          view={view}
          onEnd={() => send("game:end")}
          onLeave={leaveRoom}
        />
      )}
      {view ? (
        <Stage
          view={view}
          categoryName={currentCategoryName}
          categories={categories}
          send={send}
          submitAnswer={submitAnswer}
          rematch={rematch}
        />
      ) : (
        <p
          role="status"
          className="text-muted-foreground motion-safe:animate-pulse"
        >
          Joining the room...
        </p>
      )}
    </>
  );
}

function Stage({
  view,
  categoryName,
  categories,
  send,
  submitAnswer,
  rematch,
}: {
  view: RoomView;
  categoryName: string | null;
  categories: CategoriesData | null;
  send: (event: SimpleEvent) => Promise<ApiResponse<null>>;
  submitAnswer: (
    questionId: string,
    optionId: OptionId,
  ) => Promise<ApiResponse<null>>;
  rematch: (settings: RematchSettings) => Promise<ApiResponse<null>>;
}) {
  const { room } = view;
  const bigScreen = room.me.role === "spectator";

  switch (room.stage) {
    case "lobby":
      return (
        <LobbyView
          room={room}
          categoryName={categoryName}
          onStart={() => send("game:start")}
        />
      );
    case "question":
    case "reveal":
      return <QuestionStage view={view} onAnswer={submitAnswer} />;
    case "shootoutIntro": {
      const shootout = room.shootout;
      // A contender's own score is the tied score; after a refresh,
      // nobody else is told it until the results.
      const tiedScore =
        view.tiedScore ??
        (room.me.shootoutStatus === "contender" ? room.me.score : null);
      if (!shootout || room.nextQuestionAt === null) return null;
      return (
        <div className={bigScreen ? "w-full max-w-6xl" : "w-full max-w-md"}>
          <ShootoutIntro
            contenders={room.players.filter((p) =>
              shootout.contenderIds.includes(p.id),
            )}
            tiedScore={tiedScore}
            winsNeeded={shootout.winsNeeded}
            firstQuestionAt={room.nextQuestionAt}
            offset={view.clockOffset}
            introMs={SHOOTOUT_INTRO_MS}
            youId={bigScreen ? null : room.me.playerId}
            size={bigScreen ? "screen" : "normal"}
          />
        </div>
      );
    }
    case "results": {
      if (!room.results) return null;
      const host = room.players.find((p) => p.id === room.hostPlayerId);
      return (
        <div className={bigScreen ? "w-full max-w-6xl" : "w-full max-w-md"}>
          <ResultsScreen
            results={room.results}
            youId={bigScreen ? null : room.me.playerId}
            gameNumber={room.gameNumber}
            size={bigScreen ? "screen" : "normal"}
            actions={
              <RematchPanel
                isHost={room.hostPlayerId === room.me.playerId}
                hostName={host?.displayName ?? "the host"}
                settings={room.settings}
                categories={categories}
                playersInRoom={
                  room.players.filter(
                    (p) => p.status === "active" && p.role === "player",
                  ).length
                }
                onRematch={rematch}
              />
            }
          />
        </div>
      );
    }
  }
}

function ConnectionMessage({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-6 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-2xl leading-tight text-balance">
          {title}
        </h1>
        <p className="text-muted-foreground">{body}</p>
      </div>
      <div className="flex w-full flex-col gap-3">
        {action}
        <Link href="/" className={action ? secondaryAction : primaryAction}>
          Home
        </Link>
      </div>
    </div>
  );
}

/**
 * The bar above the room's screens: Leave room for everyone (T11, also on
 * the results, where players stay for a rematch), and during a game End
 * game for any host and Fullscreen for a spectating host's big screen
 * (T10). Ending goes to the results, or to a shootout if the top players
 * are tied.
 */
function RoomBar({
  view,
  onEnd,
  onLeave,
}: {
  view: RoomView;
  onEnd: () => Promise<ApiResponse<null>>;
  onLeave: () => Promise<ApiResponse<null>>;
}) {
  const [busy, setBusy] = useState<"ending" | "leaving" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { room } = view;
  const isHost = room.hostPlayerId === room.me.playerId;
  const bigScreen = room.me.role === "spectator";
  const playing = room.status === "inProgress" && room.stage !== "lobby";

  async function run(
    kind: "ending" | "leaving",
    action: () => Promise<ApiResponse<null>>,
  ) {
    setBusy(kind);
    setError(null);
    const reply = await action();
    if (!reply.ok) {
      setBusy(null);
      setError(friendlyError(reply.code));
    } else if (kind === "ending") {
      setBusy(null);
    }
    // After leaving, stay "Leaving..." while the page goes home.
  }

  return (
    <div
      className={cn(
        "flex w-full flex-col items-end gap-1",
        bigScreen ? "max-w-6xl" : "max-w-md",
      )}
    >
      {/* Wraps on very narrow screens so nothing sticks out. */}
      <div className="flex flex-wrap items-start justify-end gap-2">
        {playing && bigScreen && <FullscreenButton />}
        {playing && isHost && (
          <EndGameControl
            // Starts fresh in a shootout: ending at a tie leads to one, and
            // the confirm step shouldn't still be open there.
            key={room.phase}
            ending={busy === "ending"}
            onEnd={() => run("ending", onEnd)}
          />
        )}
        <LeaveRoomControl
          leaving={busy === "leaving"}
          onLeave={() => run("leaving", onLeave)}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
