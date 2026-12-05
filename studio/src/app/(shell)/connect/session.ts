// Shared session helpers for the connect pages (not a route module, so it
// can export freely — Next.js page files must only export the component).

export type Pair = { token: string; code: string; expiresAt?: number };

export type BugBrief = {
  id: string; mission: string; title: string; concept: string;
  objective: string; observed: string; expected: string; starter: string;
};

export type Result = {
  draftId: string;
  passed: boolean;
  passedTests: number;
  totalTests: number;
  feedback: string;
};

export type SessionState = {
  connected: boolean;
  paired: boolean;
  bug: BugBrief | null;
  pending: boolean;
  result: Result | null;
  resetSignal?: string;
  codeExpiresIn?: number;
  device?: { deviceId: string; name: string; lastConnectedAt: number; revoked: boolean };
};

export const storageKey = "ilmuplay-studio-session";
export const draftKey = (id: string) => `${storageKey}:draft:${id}`;

export class PairingError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function exchange<T>(data: object): Promise<T> {
  const response = await fetch("/api/go-session", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data), signal: AbortSignal.timeout(10_000),
  });
  const payload = await response.json();
  if (!response.ok) throw new PairingError(payload.error, response.status);
  return payload;
}
