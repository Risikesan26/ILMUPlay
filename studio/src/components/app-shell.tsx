"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { Gamepad2, Star, Settings, Link2, Terminal } from "lucide-react";
import { Logo, StudentAvatar, XpCoin } from "./artwork";
import { useProgress } from "@/lib/progress-store";
import { useGoConnection } from "@/lib/go-connection";

// ---------------------------------------------------------------------------
// Kid-simple navigation. The laptop is the coding workspace: games are
// played on ILMUplay Go, so navigation is about missions, connection and
// progress. The avatar in the header is the permanent "this is me" spot and
// opens My Stuff, so it is not a nav item.
// ---------------------------------------------------------------------------

const NAV_ITEMS = [
  { href: "/home", label: "Studio", icon: Terminal },
  { href: "/connect", label: "Connect Go", icon: Link2 },
  { href: "/games", label: "Games", icon: Gamepad2 },
  { href: "/my-stuff", label: "My Stuff", icon: Star },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-2">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-4 py-3.5 text-base font-bold transition-colors ${
              active
                ? "bg-tangerine text-white shadow-[0_6px_16px_rgba(244,113,28,0.45)]"
                : "text-white/60 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon size={22} strokeWidth={2.4} aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { student, levelInfo } = useProgress();
  const pathname = usePathname();
  const goStatus = useGoConnection();

  return (
    <div className="min-h-screen bg-cream-paper">
      {/* Desktop sidebar — the console's side panel */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-adventure-navy px-4 py-6 lg:flex">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2" aria-label="ILMUplay Studio — back to landing page">
          <Logo size={38} />
          <div>
            <span className="font-display text-base font-black text-white">
              ILMUplay <span className="text-[#FFC93C]">Studio</span>
            </span>
            <p className="-mt-0.5 text-[10px] font-bold uppercase tracking-wider text-turquoise">
              Debugging Platform
            </p>
          </div>
        </Link>
        <NavLinks />

        {/* Go connection status — visible from every studio page */}
        <Link
          href="/connect"
          aria-label={`ILMUplay Go is ${
            goStatus === "connected" ? "connected" : goStatus === "connecting" ? "connecting" : "not connected"
          }`}
          className="mt-4 flex items-center gap-2.5 rounded-xl bg-white/10 px-4 py-3 text-sm font-bold transition-colors hover:bg-white/15"
        >
          <GoStatusLight status={goStatus} />
          <span className={goStatus === "connected" ? "text-turquoise" : goStatus === "connecting" ? "text-white/60" : "text-white/40"}>
            {goStatus === "connected" ? "Go connected" : goStatus === "connecting" ? "Go connecting…" : "Go disconnected"}
          </span>
        </Link>

        {/* Settings tucked at the bottom — rarely visited, still reachable */}
        <div className="mt-auto">
          <Link
            href="/settings"
            aria-current={isActive(pathname, "/settings") ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
              isActive(pathname, "/settings")
                ? "bg-white/15 text-white"
                : "text-white/40 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Settings size={18} strokeWidth={2.2} aria-hidden="true" />
            Settings
          </Link>

          {/* "This is me" spot in the sidebar too */}
          <Link
            href="/my-stuff"
            className="mt-3 flex items-center gap-3 rounded-xl bg-white/10 p-3 transition-colors hover:bg-white/15"
          >
            <StudentAvatar avatar={student.avatar} size={40} ring={false} />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-extrabold text-white">
                {student.name}
              </p>
              <p className="text-[11px] font-bold text-white/50">
                Lv. {levelInfo.current}
              </p>
            </div>
            <XpCoin size={16} />
            <span className="text-xs font-extrabold text-sunshine">
              {student.xp}
            </span>
          </Link>
        </div>
      </aside>

      <div className="lg:pl-60">
        {/* Header — the game's top HUD */}
        <header className="sticky top-0 z-20 border-b-2 border-adventure-navy/10 bg-cream-paper/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-base font-extrabold text-navy sm:text-lg">
                ILMUplay Studio · {student.name}
              </p>
              <p className="hidden text-xs font-bold text-navy/50 sm:block">
                Interactive Debugging Platform · {levelInfo.current}
              </p>
            </div>

            {/* XP indicator — permanent */}
            <div
              className="flex items-center gap-1.5 rounded-lg bg-sunshine-soft px-3.5 py-1.5"
              title="Total experience points"
            >
              <XpCoin size={16} />
              <span className="text-sm font-extrabold text-tangerine-deep">
                {student.xp}
              </span>
              <span className="hidden text-xs font-bold text-tangerine-deep/70 sm:inline">
                XP
              </span>
            </div>

            {/* Go connection — the game only runs on the phone */}
            <Link
              href="/connect"
              className="flex items-center gap-2 rounded-full border-2 border-adventure-navy/10 bg-white px-3.5 py-1.5 text-xs font-bold hover:border-tangerine/40"
              title="Open the connection page"
            >
              <GoStatusLight status={goStatus} />
              <span className="hidden sm:inline text-navy/70">
                {goStatus === "connected" ? "Go connected" : goStatus === "connecting" ? "Go connecting…" : "Go not connected"}
              </span>
            </Link>

            {/* Avatar opens My Stuff — "this is me" */}
            <Link
              href="/my-stuff"
              aria-label="Open my stuff — badges, progress and profile"
              className="shrink-0 rounded-full transition-transform hover:scale-105 active:scale-95"
            >
              <StudentAvatar avatar={student.avatar} size={40} />
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>

      {/* Mobile: bottom tab bar (no side drawer for kids) */}
      <BottomTabBar />
      <div className="h-20 lg:hidden" />
    </div>
  );
}

// Bottom tab bar: big icons, two-word-max labels, clear current page.
function BottomTabBar() {
  const pathname = usePathname();
  const items = [...NAV_ITEMS, { href: "/settings", label: "Settings", icon: Settings }];
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-20 flex justify-around bg-adventure-navy py-2 lg:hidden"
    >
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-w-16 flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${
              active ? "text-tangerine" : "text-white/45"
            }`}
          >
            <Icon size={24} strokeWidth={2.4} aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

// Connection status light for the ILMUplay Go phone session.
function GoStatusLight({ status }: { status: "disconnected" | "connecting" | "connected" }) {
  const colour =
    status === "connected"
      ? "bg-turquoise"
      : status === "connecting"
        ? "bg-sunshine animate-pulse"
        : "bg-white/25";
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${colour}`}
    />
  );
}
