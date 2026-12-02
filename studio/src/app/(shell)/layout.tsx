import { AppShell } from "@/components/app-shell";
import { ProgressProvider } from "@/lib/progress-store";

export default function ShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProgressProvider>
      <AppShell>{children}</AppShell>
    </ProgressProvider>
  );
}
