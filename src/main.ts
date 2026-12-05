/**
 * Entry point: boots the standalone ILMUplay Go app.
 * Web / iOS share this same bundle via Capacitor's WebView.
 */

import { AppShell } from './ui/appShell';

function boot(): void {
  const mount = document.getElementById('app');
  if (!mount) return;

  // The AppShell creates the Phaser game lazily when the console screen opens.
  const shell = new AppShell(mount);

  // expose the engine integration API for external host pages (Risikesan)
  (window as unknown as { ILMUplayGo?: { shell: AppShell } }).ILMUplayGo = { shell };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
