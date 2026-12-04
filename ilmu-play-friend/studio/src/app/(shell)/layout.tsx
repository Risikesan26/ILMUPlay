import { AppShell } from "@/components/app-shell";
import { ProgressProvider } from "@/lib/progress-store";
import { LearningProvider } from "@/lib/learning-analytics";

export default function ShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProgressProvider>
      <LearningProvider>
        <AppShell>{children}</AppShell>
      </LearningProvider>
    </ProgressProvider>
  );
}
