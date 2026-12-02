"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { Gamepad2, Star, Settings, Zap, Link2 } from "lucide-react";
import { Logo, StudentAvatar } from "./artwork";
import { useProgress } from "@/lib/progress-store";

// ---------------------------------------------------------------------------
// Kid-simple navigation: three destinations. The avatar in the header is the
// permanent "this is me" spot and opens My Stuff, so it is not a nav item.
// ---------------------------------------------------------------------------

const NAV_ITEMS = [
  { href: "/home", label: "Play", icon: Gamepad2 },
  { href: "/connect", label: "Connect Go", icon: Link2 },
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
            className={`flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base font-bold transition-colors ${
              active
                ? "bg-primary text-white shadow-[0_4px_14px_rgba(40,85,232,0.35)]"
                : "text-navy/55 hover:bg-lavender-light hover:text-primary"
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

  // Deep mission routes (studio/play screens) get a quiet shell so the
  // game stays the focus; nav is still reachable.
  const inGame =
    pathname.startsWith("/play/") || pathname.startsWith("/studio/");

  return (
    <div className="min-h-screen bg-cream">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-navy/5 bg-white px-4 py-6 lg:flex">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2" aria-label="ILMUplay — back to landing page">
          <Logo size={38} />
          <div>
            <span className="font-display text-lg font-black text-navy">
              ILMUplay
            </span>
            <p className="-mt-1 text-[10px] font-semibold uppercase tracking-wider text-primary/70">
              Play and learn!
            </p>
          </div>
        </Link>
        <NavLinks />

        {/* Settings tucked at the bottom — rarely visited, still reachable */}
        <div className="mt-auto">
          <Link
            href="/settings"
            aria-current={isActive(pathname, "/settings") ? "page" : undefined}
            className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-colors ${
              isActive(pathname, "/settings")
                ? "bg-navy/5 text-navy"
                : "text-navy/40 hover:bg-lavender-light hover:text-primary"
            }`}
          >
            <Settings size={18} strokeWidth={2.2} aria-hidden="true" />
            Settings
          </Link>

          {/* "This is me" spot in the sidebar too */}
          <Link
            href="/my-stuff"
            className="mt-3 flex items-center gap-3 rounded-2xl bg-lavender-light p-3 transition-colors hover:bg-[#E4DCFF]"
          >
            <StudentAvatar avatar={student.avatar} size={40} ring={false} />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-extrabold text-navy">
                {student.name}
              </p>
              <p className="text-[11px] font-bold text-navy/50">
                {levelInfo.current}
              </p>
            </div>
            <Zap size={14} className="ml-auto shrink-0 text-[#C77A1D]" fill="#C77A1D" aria-hidden="true" />
            <span className="text-xs font-extrabold text-[#C77A1D]">
              {student.xp}
            </span>
          </Link>
        </div>
      </aside>

      <div className="lg:pl-60">
        {/* Header */}
        <header className="sticky top-0 z-20 border-b border-navy/5 bg-cream/85 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-base font-extrabold text-navy sm:text-lg">
                Welcome back, {student.name}!
              </p>
              <p className="hidden text-xs font-semibold text-navy/50 sm:block">
                {levelInfo.current}
              </p>
            </div>

            {/* XP indicator — permanent */}
            <div
              className="flex items-center gap-1.5 rounded-full bg-orange-light px-3 py-1.5"
              title="Total experience points"
            >
              <Zap size={15} className="text-[#C77A1D]" fill="#C77A1D" aria-hidden="true" />
              <span className="text-sm font-extrabold text-[#C77A1D]">
                {student.xp}
              </span>
              <span className="hidden text-xs font-bold text-[#C77A1D]/70 sm:inline">
                XP
              </span>
            </div>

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
      {!inGame && (
        <>
          <BottomTabBar />
          <div className="h-20 lg:hidden" />
        </>
      )}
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
      className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-navy/5 bg-white/95 py-2 backdrop-blur lg:hidden"
    >
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-w-16 flex-col items-center gap-1 rounded-2xl px-3 py-1.5 text-xs font-bold ${
              active ? "text-primary" : "text-navy/45"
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
