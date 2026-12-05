"use client";

import { useEffect, useState } from "react";

// ---------------------------------------------------------------------------
// Phone connection indicator state. Reuses the Connected Studio session:
// if a studio token exists in this tab's sessionStorage, poll the same
// /api/go-session state action the /connect page uses. No new endpoints.
// ---------------------------------------------------------------------------

export type GoConnection = "disconnected" | "connecting" | "connected";

export function useGoConnection(pollMs = 2000): GoConnection {
  const [status, setStatus] = useState<GoConnection>("connecting");

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const pair = readPair();
    if (!pair) {
      setStatus("disconnected");
      return;
    }
    const poll = async () => {
      let next: GoConnection = "connecting";
      try {
        const response = await fetch("/api/go-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "state", token: pair.token }),
          signal: AbortSignal.timeout(8000),
        });
        if (response.status === 401) {
          sessionStorage.removeItem("ilmuplay-studio-session");
          next = "disconnected";
        } else {
          const state = (await response.json()) as { connected?: boolean };
          next = state.connected ? "connected" : "connecting";
        }
      } catch {
        next = "connecting";
      }
      if (!active) return;
      setStatus(next);
      timer = setTimeout(poll, pollMs);
    };
    void poll();
    return () => {
      active = false;
      clearTimeout(timer);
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
