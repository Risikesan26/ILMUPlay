"use client";

import { useEffect, useState } from "react";

// ---------------------------------------------------------------------------
// Phone connection indicator state. Reuses the Connected Studio session:
// listens for live session updates from /connect AND polls /api/go-session
// when on other pages so the sidebar, header, and /connect banner always
// show the exact same status.
// ---------------------------------------------------------------------------

export type GoConnection = "disconnected" | "connecting" | "connected";

const SESSION_EVENT = "ilmuplay:go-session";

/** Broadcast an immediate connection status update to AppShell indicators. */
export function notifyGoSessionChanged(status?: GoConnection): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<GoConnection | undefined>(SESSION_EVENT, { detail: status }));
}

export function useGoConnection(pollMs = 2000): GoConnection {
  const [status, setStatus] = useState<GoConnection>("disconnected");

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let consecutive401s = 0;

    const schedule = (delay = pollMs) => {
      if (!active) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void poll(), delay);
    };

    const poll = async () => {
      if (!active) return;
      const pair = readPair();
      if (!pair) {
        consecutive401s = 0;
        setStatus("disconnected");
        return;
      }

      let next: GoConnection = "connecting";
      try {
        const response = await fetch("/api/go-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "state", token: pair.token }),
          signal: AbortSignal.timeout(8000),
        });
        if (response.status === 401) {
          consecutive401s += 1;
          if (consecutive401s >= 3) {
            sessionStorage.removeItem("ilmuplay-studio-session");
            next = "disconnected";
          } else {
            next = "connecting";
          }
        } else if (response.ok) {
          consecutive401s = 0;
          const state = (await response.json()) as { connected?: boolean };
          next = state.connected ? "connected" : "connecting";
        }
      } catch {
        next = "connecting";
      }

      if (!active) return;
      setStatus(next);
      if (next !== "disconnected") schedule(pollMs);
    };

    const onSessionEvent = (event: Event) => {
      const custom = event as CustomEvent<GoConnection | undefined>;
      if (custom.detail) {
        setStatus(custom.detail);
        if (custom.detail === "disconnected") {
          consecutive401s = 0;
          if (timer) clearTimeout(timer);
          return;
        }
      }
      schedule(custom.detail ? pollMs : 0);
    };

    window.addEventListener(SESSION_EVENT, onSessionEvent);
    void poll();

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
      window.removeEventListener(SESSION_EVENT, onSessionEvent);
    };
  }, [pollMs]);

  return status;
}

function readPair(): { token: string } | null {
  try {
    const stored = sessionStorage.getItem("ilmuplay-studio-session");
    if (!stored) return null;
    const pair = JSON.parse(stored);
    return typeof pair?.token === "string" ? { token: pair.token } : null;
  } catch {
    return null;
  }
}
