"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Gamepad2, Link2, Radio, RefreshCw, Smartphone, Trash2, Unplug } from "lucide-react";
import { MissionWorkbench } from "./mission-workbench";
import {
  exchange, draftKey, storageKey,
  type Pair, type SessionState,
} from "./session";

const CODE_LIFETIME_MS = 2 * 60_000;

type DeviceInfo = { deviceId: string; name: string; lastConnectedAt: number; revoked: boolean };

export default function ConnectPage() {
  const [pair, setPair] = useState<Pair | null>(null);
  const [state, setState] = useState<SessionState | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [notices, setNotices] = useState<string[]>([]);
  const pairedAtRef = useRef(Date.now());

  useEffect(() => {
    const stored = sessionStorage.getItem(storageKey);
    if (stored) {
      try { setPair(JSON.parse(stored)); } catch { sessionStorage.removeItem(storageKey); }
    }
  }, []);

  useEffect(() => {
    if (!pair) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const next = await exchange<SessionState>({ action: "state", token: pair.token });
        if (active) {
          setState(next);
          setError("");
          if (next.device) setDevice(next.device);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Studio lost the connection. Retrying…");
          if (err instanceof Error && "status" in err && (err as { status: number }).status === 401) {
            sessionStorage.removeItem(storageKey);
            setPair(null);
            setState(null);
            return;
          }
        }
      }
      if (active) timer = setTimeout(poll, 900);
    };
    void poll();
    return () => { active = false; clearTimeout(timer); };
  }, [pair]);

  // Countdown for the pairing code validity. It only matters while no
  // console has paired yet; once paired the mission poll drives the UI.
  const waiting = pair !== null && state !== null && !state.paired;
  useEffect(() => {
    if (!waiting) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [waiting]);

  const pushNotice = useCallback((text: string) => {
    setNotices((prev) => [...prev.slice(-2), text]);
  }, []);

  async function start() {
    setBusy(true);
    setError("");
    try {
      const next = await exchange<Pair & { expiresIn: number }>({ action: "create" });
      pairedAtRef.current = Date.now();
      sessionStorage.setItem(storageKey, JSON.stringify(next));
      setNow(Date.now());
      setPair(next);
    } catch {
      setError("Couldn’t make a connection code. Try again.");
    } finally { setBusy(false); }
  }

  async function disconnect() {
    if (!pair) return;
    setBusy(true);
    try {
      await exchange({ action: "disconnect", token: pair.token });
      sessionStorage.removeItem(storageKey);
      if (state?.bug) sessionStorage.removeItem(draftKey(state.bug.id));
      setPair(null);
      setState(null);
      setError("");
      pushNotice("Console disconnected. Your pairing is saved — the console can reconnect on its own.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t disconnect.");
    } finally { setBusy(false); }
  }

  async function unpair() {
    if (!pair || !device) return;
    setBusy(true);
    setError("");
    try {
      await exchange({ action: "unpairDevice", token: pair.token, deviceId: device.deviceId });
      sessionStorage.removeItem(storageKey);
      if (state?.bug) sessionStorage.removeItem(draftKey(state.bug.id));
      setPair(null);
      setState(null);
      setDevice(null);
      pushNotice("Console unpaired. It will need a new code to connect again.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t unpair the console.");
    } finally { setBusy(false); }
  }

  // Anchor the countdown to when this pairing code was created, not to the
  // page's mount time (a session restored from storage would otherwise look
  // expired the instant it renders).
  const secondsLeft = waiting
    ? Math.max(0, Math.ceil((pairedAtRef.current + CODE_LIFETIME_MS - now) / 1000))
    : 0;
  const codeExpired = waiting && secondsLeft <= 0;
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;

  return (
    <main className="mx-auto max-w-6xl space-y-5">
      <header className="card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-7">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary"><Radio size={16} /> Go + Studio</p>
          <h1 className="mt-1 text-3xl sm:text-4xl">Connected Studio</h1>
          <p className="mt-1 text-sm text-navy/65">The game runs on your console. You learn and fix the code here.</p>
        </div>
        {pair && state?.connected && (
          <button className="btn-ghost px-4 py-2 text-sm" disabled={busy} onClick={disconnect}><Unplug size={16} /> Disconnect</button>
        )}
      </header>
      {error && <p role="alert" className="card border-amber-300 p-4 text-sm">{error}</p>}
      {notices.map((text) => (
        <p key={text} role="status" className="card border-emerald-300 bg-emerald-50/50 p-4 text-sm">{text}</p>
      ))}
      {!pair && (
        <section className="card p-7">
          <h2 className="text-xl">Connect your console</h2>
          <p className="my-3 text-sm text-navy/70">
            Open ILMUplay Go on your console and tap Connect Studio. Then enter the six-digit
            code you&apos;ll see here.
          </p>
          <button className="btn-primary px-5 py-3" disabled={busy} onClick={start}><Link2 size={18} /> Connect Console</button>
        </section>
      )}
      {pair && (!state ? (
        <section className="card p-7" role="status">
          <h2 className="text-xl">Connecting…</h2>
          <p className="mt-2 text-sm text-navy/70">Checking the session.</p>
        </section>
      ) : !state.paired ? (
        <section className="card p-7">
          <h2 className="text-xl">Enter this code on your console</h2>
          <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#C77A1D]" role="status">
            <Smartphone size={16} /> Waiting for console…
          </p>
          {codeExpired ? (
            <>
              <p className="mt-3 text-sm text-navy/70">This code has expired.</p>
              <button className="btn-primary mt-3 px-5 py-3" disabled={busy} onClick={start}><RefreshCw size={18} /> Generate New Code</button>
            </>
          ) : (
            <>
              <div className="my-6 flex flex-wrap items-center justify-center gap-3" aria-label={`Pairing code ${pair.code}`}>
                {pair.code.split("").map((digit, i) => (
                  <output
                    key={`${digit}-${i}`}
                    className="rounded-2xl border-2 border-primary/25 bg-primary/10 px-6 py-4 font-mono text-6xl font-bold tabular-nums text-primary sm:px-8 sm:text-7xl"
                  >
                    {digit}
                  </output>
                ))}
              </div>
              <p className="text-center text-sm text-navy/70">
                Valid for <strong className="tabular-nums">{minutes}:{String(seconds).padStart(2, "0")}</strong> · pairs one console
              </p>
            </>
          )}
        </section>
      ) : !state.connected ? (
        state.result?.passed ? (
          <section className="card border-emerald-300 bg-emerald-50/50 p-7" role="status">
            <Gamepad2 className="mb-3 text-success" />
            <h2 className="text-xl">Mission fixed — keep playing on Go!</h2>
            <p className="mt-2 text-sm text-navy/70">
              The console applied your fix and moved on. The connection looks quiet because Go
              is busy flying — it will check in here again when the next bug appears.
            </p>
          </section>
        ) : (
          <section className="card border-amber-300 p-7" role="status">
            <Gamepad2 className="mb-3 text-[#C77A1D]" />
            <h2 className="text-xl">Go is not responding</h2>
            <p className="mt-2 text-sm text-navy/70">
              Your console paired with this session but stopped answering. Reopen ILMUplay Go —
              it reconnects automatically and your code and mission stay open. Nothing has been run.
            </p>
          </section>
        )
      ) : !state.bug ? (
        <section className="card p-7" role="status">
          <Gamepad2 className="mb-3 text-success" />
          <h2 className="text-xl">Console connected{device?.name ? `: ${device.name}` : ""}</h2>
          <p className="mt-2 text-sm text-navy/70">Start Wau Adventure on Go. When you find a bug, its mission will open here.</p>
          {device && (
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-navy/10 pt-4 text-sm">
              <span className="inline-flex items-center gap-1.5 font-semibold"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Connected</span>
              <span className="text-navy/60">Last connected {new Date(device.lastConnectedAt).toLocaleTimeString()}</span>
              <button className="btn-ghost ml-auto px-3 py-1.5 text-xs text-red-600" disabled={busy} onClick={unpair}>
                <Trash2 size={14} /> Unpair console
              </button>
            </div>
          )}
        </section>
      ) : (
        <MissionWorkbench key={state.bug.id} pair={pair} state={state} bug={state.bug} />
      ))}
    </main>
  );
}
