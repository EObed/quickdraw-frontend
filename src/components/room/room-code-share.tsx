"use client";

import { Check, Copy, Share2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { secondaryAction } from "@/components/game-styles";
import { cn } from "@/lib/utils";

const FEEDBACK_MS = 2_000;

/**
 * Shows the room code big, with a "Copy code" button and a "Share link"
 * button. On phones and tablets, Share opens the device's share menu; on
 * computers it copies the invite message and the join link (/join?code=...).
 *
 * size="screen" is for a spectating host's big screen (a laptop on a TV):
 * a huge code plus the join address, readable from across the room, and a
 * QR code that opens /join?code=... so people can join by scanning the TV.
 */
export function RoomCodeShare({
  code,
  size = "normal",
}: {
  code: string;
  size?: "normal" | "screen";
}) {
  const origin = useSyncExternalStore(
    noSubscribe,
    () => window.location.origin,
    () => "",
  );
  const host = origin.replace(/^https?:\/\//, "");
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function showMessage(text: string) {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), FEEDBACK_MS);
  }

  async function copyCode() {
    const copied = await copyText(code);
    showMessage(
      copied ? "Code copied!" : "Couldn't copy. Write it down instead.",
    );
  }

  async function shareLink() {
    // Built on click, so it always matches the address the app is served from.
    const url = `${window.location.origin}/join?code=${code}`;
    const text = `Join my QuickDraw game with code ${code}`;

    if (deviceCanShare()) {
      try {
        await navigator.share({ title: "Join my QuickDraw game", text, url });
        return;
      } catch (error) {
        // The player closed the share menu: nothing to do.
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        // Any other failure: fall back to copying the link below.
      }
    }

    // Computers: copy the same message and link, ready to paste anywhere.
    const copied = await copyText(`${text}: ${url}`);
    showMessage(copied ? "Invite link copied!" : "Couldn't copy the link.");
  }

  const codeBlock = (
    <div className="flex min-w-0 flex-col items-center gap-5">
      <div className="flex flex-col items-center gap-1">
        <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
          Room code
        </p>
        <p
          // Smaller on very narrow screens (a small phone zoomed in).
          className={cn(
            "-mr-[0.3em] font-mono font-bold tracking-[0.3em] max-[20rem]:text-2xl",
            size === "screen"
              ? "text-6xl sm:text-8xl lg:text-9xl"
              : "text-5xl sm:text-6xl",
          )}
          aria-label={`Room code ${code.split("").join(" ")}`}
        >
          {code}
        </p>
      </div>

      {size === "screen" && host && (
        <p className="text-center text-xl wrap-anywhere text-muted-foreground sm:text-3xl">
          Join at <span className="font-mono text-foreground">{host}/join</span>
        </p>
      )}
    </div>
  );

  return (
    <div className="flex w-full flex-col items-center gap-5">
      {size === "screen" && origin ? (
        <div className="flex w-full flex-col items-center justify-center gap-8 lg:flex-row lg:gap-16">
          {codeBlock}
          <figure className="flex flex-col items-center gap-2">
            {/* Black on white with a quiet border: what phone cameras read
                best, whatever the theme. */}
            <div className="w-full max-w-40 rounded-md bg-white p-3 sm:max-w-48 lg:max-w-56">
              <QRCodeSVG
                role="img"
                aria-label={`QR code to join room ${code.split("").join(" ")}`}
                value={`${origin}/join?code=${code}`}
                size={224}
                level="M"
                bgColor="#ffffff"
                fgColor="#000000"
                className="h-auto w-full"
              />
            </div>
            <figcaption className="font-mono text-sm tracking-widest text-muted-foreground uppercase lg:text-base">
              Scan to join
            </figcaption>
          </figure>
        </div>
      ) : (
        codeBlock
      )}

      <div className="flex w-full flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={copyCode}
          className={cn(secondaryAction, "gap-2")}
        >
          <Copy aria-hidden className="size-5" />
          Copy code
        </button>
        <button
          type="button"
          onClick={shareLink}
          className={cn(secondaryAction, "gap-2")}
        >
          <Share2 aria-hidden className="size-5" />
          Share link
        </button>
      </div>

      {/* Always in the page so screen readers announce each new message. */}
      <p
        role="status"
        aria-live="polite"
        className="flex min-h-5 items-center gap-2 text-sm text-muted-foreground"
      >
        {message && <Check aria-hidden className="size-4 text-primary" />}
        {message}
      </p>
    </div>
  );
}

// The page's address never changes while it's open.
function noSubscribe() {
  return () => {};
}

/**
 * True on phones and tablets that have a share menu. Computers are left out
 * even if their browser has one (they copy instead), because a touch screen
 * ("coarse" pointer) is required.
 */
function deviceCanShare(): boolean {
  return (
    typeof navigator.share === "function" &&
    window.matchMedia("(pointer: coarse)").matches
  );
}

/**
 * Copies text to the clipboard. The modern clipboard API only works on HTTPS
 * or localhost, so on a phone testing over your Wi-Fi (plain http) this falls
 * back to the older copy command.
 */
async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the older method.
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}
