"use client";

import { ReactNode } from "react";

// ---------------------------------------------------------------------------
// Small shared UI primitives.
// ---------------------------------------------------------------------------

export function ProgressBar({
  percent,
  label,
  color = "primary",
  className = "",
}: {
  percent: number;
  label?: string;
  color?: "primary" | "success" | "lavender" | "orange";
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const barColor = {
    primary: "bg-primary",
    success: "bg-success",
    lavender: "bg-lavender",
    orange: "bg-orange",
  }[color];
  return (
    <div className={className}>
      {label && (
        <div className="mb-1.5 flex justify-between text-xs font-semibold text-navy/60">
          <span>{label}</span>
          <span>{clamped}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "progress"}
        className="h-2.5 w-full overflow-hidden rounded-full bg-navy/8"
      >
        <div
          className={`h-full rounded-full ${barColor} transition-all duration-500`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function ConceptChip({ concept }: { concept: string }) {
  return (
    <span className="rounded-full bg-lavender-light px-3 py-1 text-xs font-bold text-primary">
      {concept}
    </span>
  );
}

export function DifficultyBadge({
  difficulty,
}: {
  difficulty: "beginner" | "intermediate" | "advanced";
}) {
  const styles = {
    beginner: "bg-success-light text-success",
    intermediate: "bg-orange-light text-[#C77A1D]",
    advanced: "bg-error-light text-error",
  }[difficulty];
  const labels = {
    beginner: "Beginner",
    intermediate: "Intermediate",
    advanced: "Advanced",
  }[difficulty];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${styles}`}
    >
      {labels}
    </span>
  );
}

export function XpBadge({ xp }: { xp: number }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-orange-light px-2.5 py-1 text-xs font-bold text-[#C77A1D]">
      +{xp} XP
    </span>
  );
}

export function MockBadge({
  visible,
  className = "",
}: {
  visible: boolean;
  className?: string;
}) {
  if (!visible) return null;
  return (
    <span
      title="Simulated response — development mock adapter"
      className={`inline-flex items-center gap-1 rounded-full border border-dashed border-orange/70 bg-orange-light px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#C77A1D] ${className}`}
    >
      Simulated
    </span>
  );
}

export function SectionTitle({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-lg text-navy">{children}</h2>
      {action}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-navy/10 bg-white/60 px-6 py-10 text-center">
      {icon && <div className="mb-3 opacity-60">{icon}</div>}
      <p className="font-display text-base text-navy">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-navy/60">{description}</p>
    </div>
  );
}
