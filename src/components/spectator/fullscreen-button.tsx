"use client";

import { Maximize, Minimize } from "lucide-react";
import { useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

/**
 * A small "Fullscreen" / "Exit fullscreen" button for the big screen. Esc
 * also exits. Hidden where fullscreen isn't possible (e.g. iPhone Safari).
 */
export function FullscreenButton({ className }: { className?: string }) {
  const supported = useSyncExternalStore(
    noSubscribe,
    () => document.fullscreenEnabled,
    () => false,
  );
  const isFullscreen = useSyncExternalStore(
    subscribeFullscreen,
    () => document.fullscreenElement !== null,
    () => false,
  );

  if (!supported) return null;

  function toggle() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen().catch(() => {});
  }

  const Icon = isFullscreen ? Minimize : Maximize;

  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        "flex items-center gap-1.5 rounded-md border-2 border-border px-3 py-1.5 font-mono text-xs tracking-wider text-muted-foreground uppercase hover:border-foreground/40 hover:text-foreground",
        className,
      )}
    >
      <Icon aria-hidden className="size-4" />
      {isFullscreen ? "Exit fullscreen" : "Fullscreen"}
    </button>
  );
}

function noSubscribe() {
  return () => {};
}

function subscribeFullscreen(onChange: () => void) {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
}
