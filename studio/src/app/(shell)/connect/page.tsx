"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Gamepad2,
  Link2,
  Radio,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Sparkles,
  Trash2,
  Trophy,
  Unplug,
  Wifi,
  X,
} from "lucide-react";
import { MissionWorkbench } from "./mission-workbench";
import { notifyGoSessionChanged } from "@/lib/go-connection";
import { useProgress } from "@/lib/progress-store";
import {
  exchange,
  draftKey,
  storageKey,
  type Pair,
  type SessionState,
} from "./session";

const CODE_LIFETIME_MS = 2 * 60_000;
const NOTICE_DURATION_MS = 4500;

type ToastNotice = {
  id: number;
  text: string;
};

type DeviceInfo = {
  deviceId: string;
  name: string;
  lastConnectedAt: number;
  revoked: boolean;
};

export default function ConnectPage() {
  const { completedCount, resetAllProgress } = useProgress();
  const [pair, setPair] = useState<Pair | null>(null);
  const [state, setState] = useState<SessionState | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [notices, setNotices] = useState<ToastNotice[]>([]);
  const noticeIdRef = useRef(0);
  const noticeTimersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismissNotice = useCallback((id: number) => {
    const timer = noticeTimersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      noticeTimersRef.current.delete(id);
    }
    setNotices((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushNotice = useCallback((text: string) => {
    const id = ++noticeIdRef.current;
    setNotices((prev) => {
      // Avoid stacking duplicate messages
      const deduped = prev.filter((item) => item.text !== text);
      return [...deduped.slice(-1), { id, text }];
    });
    const timer = setTimeout(() => {
      noticeTimersRef.current.delete(id);
      setNotices((prev) => prev.filter((item) => item.id !== id));
    }, NOTICE_DURATION_MS);
    noticeTimersRef.current.set(id, timer);
  }, []);

  useEffect(() => {
    const timers = noticeTimersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  useEffect(() => {
    const stored = sessionStorage.getItem(storageKey);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as Pair;
        setPair(parsed);
        if (typeof parsed.expiresAt === "number") {
          setExpiresAt(parsed.expiresAt);
        }
      } catch {
        sessionStorage.removeItem(storageKey);
      }
    }
  }, []);

  const clearLocalMissionDrafts = useCallback(() => {
    try {
      const toRemove: string[] = [];
      for (let i = 0; i < sessionStorage.length; i += 1) {
        const key = sessionStorage.key(i);
        if (key && (key.startsWith(`${storageKey}:draft:`) || key.startsWith(`${storageKey}:lesson:`))) {
          toRemove.push(key);
        }
      }
      toRemove.forEach((k) => sessionStorage.removeItem(k));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!pair) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let consecutive401s = 0;
    const poll = async () => {
      let nextDelay = 900;
      try {
        const next = await exchange<SessionState>({
          action: "state",
          token: pair.token,
        });
        if (active) {
          consecutive401s = 0;
          if (next.resetSignal) {
            resetAllProgress();
            clearLocalMissionDrafts();
            pushNotice(
              "Progress reset on ILMUplay Go — Studio is synced and ready from Mission 1!"
            );
          }
          setState(next);
          setError("");
          notifyGoSessionChanged(next.connected ? "connected" : "connecting");
          if (typeof next.codeExpiresIn === "number") {
            setExpiresAt(Date.now() + next.codeExpiresIn);
          }
          if (next.device) setDevice(next.device);
          nextDelay = next.pending ? 350 : next.bug ? 550 : 1100;
        }
      } catch (err) {
        if (active) {
          const is401 =
            err instanceof Error &&
            "status" in err &&
            (err as { status: number }).status === 401;
          if (is401) {
            consecutive401s += 1;
            if (consecutive401s >= 3) {
              setError(err.message);
              sessionStorage.removeItem(storageKey);
              setPair(null);
              setState(null);
              notifyGoSessionChanged("disconnected");
              return;
            }
            setError("Reconnecting to Studio session…");
            notifyGoSessionChanged("connecting");
          } else {
            consecutive401s = 0;
            setError(
              err instanceof Error
                ? err.message
                : "Studio lost the connection. Retrying…"
            );
            notifyGoSessionChanged("connecting");
          }
        }
      }
      if (active) timer = setTimeout(poll, nextDelay);
    };
    void poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [pair, resetAllProgress, clearLocalMissionDrafts, pushNotice]);

  // Countdown for the pairing code validity. It only matters while no
  // console has paired yet; once paired the mission poll drives the UI.
  const waiting = pair !== null && state !== null && !state.paired;
  useEffect(() => {
    if (!waiting) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [waiting]);

  async function start() {
    setBusy(true);
    setError("");
    try {
      const next = await exchange<Pair & { expiresIn: number }>({
        action: "create",
      });
      const nextExpiresAt = Date.now() + next.expiresIn;
      const storedPair: Pair = {
        token: next.token,
        code: next.code,
        expiresAt: nextExpiresAt,
      };
      sessionStorage.setItem(storageKey, JSON.stringify(storedPair));
      setNow(Date.now());
      setExpiresAt(nextExpiresAt);
      setPair(storedPair);
      notifyGoSessionChanged("connecting");
    } catch {
      setError("Couldn’t make a connection code. Try again.");
    } finally {
      setBusy(false);
    }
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
      notifyGoSessionChanged("disconnected");
      pushNotice(
        "Console disconnected. Your pairing is saved — the console can reconnect on its own."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t disconnect.");
    } finally {
      setBusy(false);
    }
  }

  async function redoAllTasks() {
    setBusy(true);
    setError("");
    try {
      if (pair) {
        await exchange({ action: "resetProgress", token: pair.token });
      }
      resetAllProgress();
      clearLocalMissionDrafts();
      setState((prev) => (prev ? { ...prev, bug: null, result: null, pending: false } : prev));
      pushNotice("All tasks reset on Studio and ILMUplay Go! Start Mission 1 on your phone to play again.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t reset progress.");
    } finally {
      setBusy(false);
    }
  }

  async function unpair() {
    if (!pair || !device) return;
    setBusy(true);
    setError("");
    try {
      await exchange({
        action: "unpairDevice",
        token: pair.token,
        deviceId: device.deviceId,
      });
      sessionStorage.removeItem(storageKey);
      if (state?.bug) sessionStorage.removeItem(draftKey(state.bug.id));
      setPair(null);
      setState(null);
      setDevice(null);
      notifyGoSessionChanged("disconnected");
      pushNotice(
        "Console unpaired. It will need a new code to connect again."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn’t unpair the console."
      );
    } finally {
      setBusy(false);
    }
  }

  const secondsLeft =
    waiting && expiresAt !== null
      ? Math.max(0, Math.ceil((expiresAt - now) / 1000))
      : 0;
  const codeExpired = waiting && expiresAt !== null && secondsLeft <= 0;
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const countdownPercent = Math.max(
    0,
    Math.min(100, (secondsLeft / (CODE_LIFETIME_MS / 1000)) * 100)
  );

  const isConnected = Boolean(pair && state?.connected);
  const hasActiveMission = Boolean(pair && state?.paired && state?.bug);

  return (
    <main className="mx-auto max-w-6xl space-y-5 pb-8">
      {/* ===== Hero Header (compact HUD bar while debugging a mission) ===== */}
      {hasActiveMission ? (
        <header className="animate-rise relative flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-2xl border-2 border-white/10 bg-adventure-navy px-5 py-3 text-white shadow-[0_12px_28px_rgba(27,36,64,0.22)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{
              background:
                "radial-gradient(65% 120% at 95% 0%, rgba(43,191,163,0.32) 0%, transparent 60%), radial-gradient(60% 120% at 5% 100%, rgba(109,74,255,0.3) 0%, transparent 60%)",
            }}
          />
          <div className="relative flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-turquoise/20 text-turquoise">
              <Radio size={16} aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-base font-black leading-tight text-white sm:text-lg">
                ILMUplay Studio
              </h1>
              <p className="text-[11px] font-semibold text-white/65">
                Live Debugging Workspace · Block Coding &amp; JavaScript patch your console in real time
              </p>
            </div>
          </div>

          <div className="relative flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider ${
                isConnected
                  ? "border-turquoise/40 bg-turquoise/20 text-turquoise"
                  : "border-sunshine/40 bg-sunshine/20 text-sunshine"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isConnected ? "animate-pulse bg-turquoise" : "animate-pulse bg-sunshine"
                }`}
              />
              {isConnected ? "Console Connected" : "Reconnecting…"}
            </span>
            <button
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-white/20 disabled:opacity-50"
              disabled={busy}
              onClick={disconnect}
            >
              <Unplug size={14} aria-hidden="true" />
              Disconnect
            </button>
          </div>
        </header>
      ) : (
        <header className="animate-rise relative overflow-hidden rounded-[2rem] border-2 border-white/10 bg-adventure-navy p-6 text-white shadow-[var(--shadow-game)] sm:p-7">
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-75"
            style={{
              background:
                "radial-gradient(85% 85% at 95% -15%, rgba(43,191,163,0.35) 0%, transparent 55%), radial-gradient(75% 75% at 5% 110%, rgba(45,107,255,0.35) 0%, transparent 60%)",
            }}
          />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-turquoise/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[.22em] text-turquoise">
                <Radio size={14} aria-hidden="true" />
                Live Debugging Link
              </p>
              <h1 className="mt-2 font-display text-3xl text-white sm:text-4xl">
                ILMUplay Studio
              </h1>
              <p className="mt-1 text-sm font-semibold text-white/75">
                Pair your ILMUplay Go console — inspect live game bugs and patch
                them in Block Coding or JavaScript right here.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-extrabold uppercase tracking-wider ${
                  isConnected
                    ? "border-turquoise/40 bg-turquoise/20 text-turquoise"
                    : waiting
                      ? "border-sunshine/40 bg-sunshine/20 text-sunshine"
                      : "border-white/15 bg-white/10 text-white/70"
                }`}
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    isConnected
                      ? "animate-pulse bg-turquoise"
                      : waiting
                        ? "animate-pulse bg-sunshine"
                        : "bg-white/40"
                  }`}
                />
                {isConnected
                  ? "Console Connected"
                  : waiting
                    ? "Waiting for Console"
                    : "Ready to Pair"}
              </span>

              {isConnected && (
                <button
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-white/20 disabled:opacity-50"
                  disabled={busy}
                  onClick={disconnect}
                >
                  <Unplug size={15} aria-hidden="true" />
                  Disconnect
                </button>
              )}
            </div>
          </div>
        </header>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-900 shadow-sm"
        >
          {error}
        </p>
      )}

      {/* Auto-dismissing floating toast notifications */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 top-20 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:right-6"
      >
        <AnimatePresence initial={false}>
          {notices.map((notice) => (
            <motion.div
              key={notice.id}
              initial={{ opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              role="status"
              className="pointer-events-auto relative overflow-hidden rounded-2xl border border-emerald-400/35 bg-[#161B3E]/95 px-4 py-3.5 text-white shadow-[0_16px_40px_rgba(11,14,36,0.42)] backdrop-blur-md"
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
                  <CheckCircle2 size={15} aria-hidden="true" />
                </span>
                <p className="flex-1 text-xs font-bold leading-snug text-white/95 sm:text-sm">
                  {notice.text}
                </p>
                <button
                  type="button"
                  onClick={() => dismissNotice(notice.id)}
                  aria-label="Dismiss notification"
                  className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/55 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
              <motion.div
                aria-hidden="true"
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: NOTICE_DURATION_MS / 1000, ease: "linear" }}
                className="absolute inset-x-0 bottom-0 h-1 origin-left bg-gradient-to-r from-emerald-400 to-turquoise"
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* ===== State 1: Not Paired ===== */}
      {!pair && (
        <section className="animate-rise grid items-center gap-6 overflow-hidden rounded-[2rem] border-2 border-navy/10 bg-white p-6 shadow-[var(--shadow-soft)] sm:p-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-primary">
              <Wifi size={14} aria-hidden="true" />
              6-Digit Quick Pair
            </span>
            <h2 className="mt-3 font-display text-2xl text-navy sm:text-3xl">
              Connect your console
            </h2>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-navy/70">
              No IP addresses or tricky setup. Just generate a 6-digit code and
              type it into ILMUplay Go on your phone or tablet.
            </p>

            <ol className="mt-5 space-y-3">
              {[
                {
                  num: "1",
                  text: "Open ILMUplay Go on your phone or console.",
                },
                {
                  num: "2",
                  text: "Tap Connect Studio on the start screen.",
                },
                {
                  num: "3",
                  text: "Click below to get your 6-digit pairing code.",
                },
              ].map((step) => (
                <li key={step.num} className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-tangerine/15 font-display text-xs font-black text-tangerine-deep">
                    {step.num}
                  </span>
                  <span className="text-sm font-bold text-navy/80">
                    {step.text}
                  </span>
                </li>
              ))}
            </ol>

            <div className="mt-7">
              <button
                className="btn-adventure px-7 py-4 text-base"
                disabled={busy}
                onClick={start}
              >
                <Link2 size={19} aria-hidden="true" />
                Connect Console
              </button>
            </div>
          </div>

          {/* Illustrated Console + Studio Link Graphic */}
          <div className="relative overflow-hidden rounded-3xl border-2 border-navy/10 bg-gradient-to-br from-[#1B2440] via-[#232A54] to-[#191936] p-6 text-white shadow-inner">
            <PairingDiagramSVG />
            <p className="mt-3 text-center text-xs font-bold text-white/65">
              Trusted pairing stays saved even if Wi-Fi blinks
            </p>
          </div>
        </section>
      )}

      {/* ===== State 2: Checking session ===== */}
      {pair &&
        (!state ? (
          <section
            className="card flex items-center gap-4 p-7"
            role="status"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-light text-primary">
              <RefreshCw className="animate-spin" size={22} />
            </div>
            <div>
              <h2 className="font-display text-xl text-navy">Connecting…</h2>
              <p className="mt-0.5 text-sm font-semibold text-navy/65">
                Checking your Studio session.
              </p>
            </div>
          </section>
        ) : !state.paired ? (
          /* ===== State 3: Waiting for 6-digit code entry ===== */
          <section className="animate-rise overflow-hidden rounded-[2rem] border-2 border-navy/10 bg-white p-6 shadow-[var(--shadow-soft)] sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl text-navy">
                  Enter this code on your console
                </h2>
                <p
                  className="mt-1.5 inline-flex items-center gap-2 rounded-full bg-orange-light px-3.5 py-1 text-xs font-extrabold text-tangerine-deep"
                  role="status"
                >
                  <Smartphone size={14} aria-hidden="true" />
                  Waiting for console…
                </p>
              </div>
              {!codeExpired && (
                <div className="rounded-2xl bg-cream-paper px-4 py-2 text-right">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-navy/50">
                    Expires in
                  </p>
                  <p className="font-display text-xl tabular-nums text-navy">
                    {minutes}:{String(seconds).padStart(2, "0")}
                  </p>
                </div>
              )}
            </div>

            {codeExpired ? (
              <div className="mt-6 rounded-2xl border-2 border-amber-200 bg-amber-50 p-6 text-center">
                <p className="text-sm font-bold text-amber-900">
                  This pairing code has expired.
                </p>
                <button
                  className="btn-adventure mt-4 px-6 py-3 text-sm"
                  disabled={busy}
                  onClick={start}
                >
                  <RefreshCw size={17} aria-hidden="true" />
                  Generate New Code
                </button>
              </div>
            ) : (
              <>
                <div
                  className="my-7 flex flex-wrap items-center justify-center gap-3 sm:gap-4"
                  aria-label={`Pairing code ${pair.code}`}
                >
                  {pair.code.split("").map((digit, i) => (
                    <output
                      key={`${digit}-${i}`}
                      className="flex h-20 w-16 items-center justify-center rounded-2xl border-b-4 border-adventure-navy-deep bg-adventure-navy font-mono text-5xl font-black tabular-nums text-sunshine shadow-[0_10px_24px_rgba(27,36,64,0.28)] sm:h-24 sm:w-20 sm:text-6xl"
                    >
                      {digit}
                    </output>
                  ))}
                </div>

                {/* Countdown bar */}
                <div className="mx-auto max-w-md">
                  <div className="h-2 overflow-hidden rounded-full bg-cream-deep">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-turquoise to-electric transition-all duration-1000"
                      style={{ width: `${countdownPercent}%` }}
                    />
                  </div>
                  <p className="mt-2 text-center text-xs font-bold text-navy/60">
                    Pairs one console · Type these 6 digits in ILMUplay Go
                  </p>
                  <div className="mt-4 text-center">
                    <button
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-navy/15 bg-cream-paper px-4 py-2 text-xs font-extrabold text-navy/80 transition-colors hover:bg-cream-deep disabled:opacity-50"
                      disabled={busy}
                      onClick={start}
                    >
                      <RefreshCw size={14} aria-hidden="true" />
                      Generate New Code
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        ) : !state.connected ? (
          state.result?.passed ? (
            <section
              className="card border-2 border-emerald-300 bg-emerald-50/70 p-7"
              role="status"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-success text-white shadow-md">
                  <CheckCircle2 size={24} aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-2xl text-navy">
                    Mission fixed — keep playing on Go!
                  </h2>
                  <p className="mt-1.5 text-sm font-semibold leading-relaxed text-navy/75">
                    The console applied your fix and moved on. Go is busy flying
                    — it will check back in here automatically when the next bug
                    appears.
                  </p>
                </div>
              </div>
            </section>
          ) : (
            <section
              className="card border-2 border-amber-300 bg-amber-50/60 p-7"
              role="status"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-tangerine text-white shadow-md">
                  <Gamepad2 size={24} aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-2xl text-navy">
                    Go is not responding
                  </h2>
                  <p className="mt-1.5 text-sm font-semibold leading-relaxed text-navy/75">
                    Your console paired with this session but stopped answering.
                    Reopen ILMUplay Go — it reconnects automatically and your
                    code and mission stay open.
                  </p>
                </div>
              </div>
            </section>
          )
        ) : !state.bug ? (
          /* ===== State 4: Connected & ready (or all 5 missions completed!) ===== */
          completedCount >= 5 ? (
            <section
              className="animate-rise relative overflow-hidden rounded-[2rem] border-2 border-emerald-300 bg-gradient-to-br from-[#1B1F47] via-[#242A60] to-[#171A3D] p-6 text-white shadow-[0_24px_60px_rgba(27,36,64,0.28)] sm:p-8"
              role="status"
            >
              <div className="flex flex-wrap items-start justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFE58F] to-[#F4711C] text-[#1B1F47] shadow-lg">
                    <Trophy size={32} aria-hidden="true" />
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                      <Sparkles size={13} aria-hidden="true" />
                      5 / 5 Missions Completed
                    </span>
                    <h2 className="mt-2 font-display text-3xl font-black text-white">
                      You&apos;ve Completed All of Wau Adventure!
                    </h2>
                    <p className="mt-1.5 max-w-xl text-sm font-semibold text-white/75">
                      Amazing debugging! Every bug in Wau Adventure is fixed and synced with your phone. Continue to explore the next game or redo all tasks from Mission 1.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link href="/games" className="btn-adventure px-6 py-3.5 text-sm font-extrabold">
                  Continue to Next Game
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  disabled={busy}
                  onClick={redoAllTasks}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-white/20 bg-white/10 px-5 py-3 text-sm font-extrabold text-white transition-colors hover:bg-white/20 disabled:opacity-50"
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  Redo All Tasks
                </button>
                <Link
                  href="/my-stuff"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-bold text-white/85 transition-colors hover:bg-white/15"
                >
                  View Achievements
                </Link>
              </div>

              {device && (
                <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/15 pt-4 text-sm">
                  <span className="inline-flex items-center gap-2 rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-extrabold text-emerald-300">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                    Connected to Go
                  </span>
                  <button
                    className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-white/10"
                    disabled={busy}
                    onClick={unpair}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Unpair console
                  </button>
                </div>
              )}
            </section>
          ) : (
            <section
              className="animate-rise rounded-[2rem] border-2 border-turquoise/40 bg-white p-6 shadow-[var(--shadow-soft)] sm:p-8"
              role="status"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-turquoise-soft text-turquoise shadow-sm">
                    <Gamepad2 size={28} aria-hidden="true" />
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-turquoise-soft px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#15846F]">
                      <Sparkles size={12} aria-hidden="true" />
                      Live Link Active
                    </span>
                    <h2 className="mt-1.5 font-display text-2xl text-navy">
                      Console connected{device?.name ? `: ${device.name}` : ""}
                    </h2>
                    <p className="mt-1 text-sm font-semibold text-navy/70">
                      Start any game on <strong>ILMUplay Go</strong>. When you hit a
                      bug, its debugging workspace will open right here!
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-navy/10 pt-4 text-sm">
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  Connected
                </span>
                {device && (
                  <span className="text-xs font-semibold text-navy/55">
                    Last connected{" "}
                    {new Date(device.lastConnectedAt).toLocaleTimeString()}
                  </span>
                )}
                {completedCount > 0 && (
                  <button
                    type="button"
                    className="btn-ghost px-3 py-1.5 text-xs font-bold text-navy/70 hover:bg-navy/5"
                    disabled={busy}
                    onClick={redoAllTasks}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    Redo All Tasks ({completedCount}/5 done)
                  </button>
                )}
                {device && (
                  <button
                    className="btn-ghost ml-auto px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 hover:text-red-700"
                    disabled={busy}
                    onClick={unpair}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Unpair console
                  </button>
                )}
              </div>
            </section>
          )
        ) : (
          /* ===== State 5: Active Bug Mission Workbench ===== */
          <MissionWorkbench
            key={state.bug.id}
            pair={pair}
            state={state}
            bug={state.bug}
            onRedoAll={redoAllTasks}
          />
        ))}
    </main>
  );
}

/** Crisp illustrated SVG showing the phone console linking to Studio. */
function PairingDiagramSVG() {
  return (
    <svg
      viewBox="0 0 320 190"
      className="mx-auto w-full max-w-[300px]"
      role="img"
      aria-label="Illustration of ILMUplay Go console linking to Connected Studio"
    >
      {/* Phone Console (left) */}
      <rect
        x="18"
        y="30"
        width="74"
        height="130"
        rx="14"
        fill="#121636"
        stroke="#A78BFA"
        strokeWidth="2.5"
      />
      <rect x="26" y="46" width="58" height="92" rx="8" fill="#23295E" />
      {/* Mini Wau on phone */}
      <path d="M55 68 L70 78 L55 102 L40 78 Z" fill="#F4711C" />
      <path d="M55 68 L70 78 L55 86 L40 78 Z" fill="#FFC93C" />
      <circle cx="55" cy="148" r="4" fill="#A78BFA" fillOpacity="0.6" />

      {/* Wireless beam */}
      <path
        d="M104 95 H192"
        stroke="#2BBFA3"
        strokeWidth="3"
        strokeDasharray="6 6"
        strokeLinecap="round"
      />
      <rect x="122" y="79" width="54" height="30" rx="8" fill="#2BBFA3" />
      <text
        x="149"
        y="99"
        textAnchor="middle"
        fill="#121636"
        fontSize="12"
        fontWeight="900"
        fontFamily="monospace"
      >
        123456
      </text>

      {/* Laptop Studio (right) */}
      <rect
        x="202"
        y="40"
        width="102"
        height="76"
        rx="10"
        fill="#121636"
        stroke="#2BBFA3"
        strokeWidth="2.5"
      />
      <rect x="210" y="48" width="86" height="58" rx="5" fill="#1E2554" />
      {/* Code lines on laptop */}
      <rect x="218" y="58" width="38" height="5" rx="2.5" fill="#A78BFA" />
      <rect x="226" y="70" width="48" height="5" rx="2.5" fill="#34D399" />
      <rect x="218" y="82" width="32" height="5" rx="2.5" fill="#FFC93C" />
      {/* Laptop base */}
      <path d="M192 120 H314 L306 132 H200 Z" fill="#3B4278" />
    </svg>
  );
}
