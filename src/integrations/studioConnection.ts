import { Capacitor, CapacitorHttp } from '@capacitor/core';

export type StudioBug = {
  id: string;
  mission: string;
  title: string;
  concept: string;
  objective: string;
  observed: string;
  expected: string;
  starter: string;
};

export type StudioDraft = { id: string; source: string };
export type StudioResult = { passed: boolean; passedTests: number; totalTests: number; feedback: string };
export type StudioLearningEvent = {
  type: 'conceptCheck' | 'prediction' | 'hintUsed' | 'debugAttempt' | 'resetProgress';
  mission: string;
  correct?: boolean;
  detail?: string;
};

export type PairSuccess = {
  sessionToken: string;
  deviceToken: string;
  studioName: string;
  pairedAt: number;
};

/**
 * Trusted pairing kept on the console. The device token is the long-lived
 * credential: it survives app restarts, console restarts and Wi-Fi drops,
 * and lets Go reconnect without ever showing the six-digit screen again.
 */
type TrustedDevice = {
  baseUrl: string;
  sessionToken: string;
  deviceToken: string;
  deviceName: string;
  studioName: string;
  pairedAt: number;
};


const STUDIO_STORAGE_KEY = 'ilmuplay-go-studio';
const DEFAULT_HOSTED_STUDIO_URL = 'https://ilmuplay.vercel.app';
const env = (import.meta as ImportMeta & { env?: { VITE_STUDIO_URL?: string } }).env;
export const studioDefault = env?.VITE_STUDIO_URL
  ?? (Capacitor.isNativePlatform() ? DEFAULT_HOSTED_STUDIO_URL : `${location.protocol}//${location.hostname}:3100`);

export class StudioConnectionError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

/**
 * Connection quality for the UI. Transient network hiccups keep the trusted
 * pairing and move to "reconnecting" — only a revoked credential is terminal.
 */
export type ConnectionPhase = 'connected' | 'reconnecting' | 'disconnected' | 'unpaired';

/**
 * Keeps the phone's link to Studio alive. Poll failures never erase the saved
 * credential: the supervisor retries with exponential backoff, and recovers
 * the session automatically once Studio answers again (Wi-Fi blip, laptop
 * restart, console reopen). StudioConnection stays a dumb request wrapper;
 * this class owns the lifecycle.
 */
export class StudioLink {
  private phase: ConnectionPhase = 'connected';
  private failures = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly link = new AbortController();
  private pollTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private connection: StudioConnection,
    private readonly trusted: TrustedDevice,
    private readonly onChange: (phase: ConnectionPhase, connection: StudioConnection) => void,
    private readonly onState: (state: {
      draft: StudioDraft | null;
      result: StudioResult | null;
      learningEvents: StudioLearningEvent[];
    }) => void,
  ) {
    this.poll();
  }

  get current(): StudioConnection {
    return this.connection;
  }

  /** Focused request used by mission flow (open/report/learning). */
  request<T>(message: object): Promise<T> {
    return this.connection.request<T>(message);
  }

  /**
   * Ask the supervisor to re-authenticate now (used when a mission-poll
   * call got a stale-session 401). No-op if a recovery is already running.
   */
  requestRecovery(): void {
    if (this.recovering) return;
    void this.recover();
  }

  private recovering = false;

  stop(): void {
    this.link.abort();
    if (this.retryTimer !== null) clearTimeout(this.retryTimer);
    if (this.pollTimer !== null) clearTimeout(this.pollTimer);
    this.retryTimer = null;
    this.pollTimer = null;
  }

  private poll(): void {
    if (this.link.signal.aborted) return;
    if (typeof document !== 'undefined' && document.hidden) {
      this.pollTimer = setTimeout(() => this.poll(), 3000);
      return;
    }
    void this.connection.state().then((state) => {
      if (this.link.signal.aborted) return;
      this.failures = 0;
      if (this.phase !== 'connected') this.setPhase('connected');
      this.onState(state);
      this.pollTimer = setTimeout(() => this.poll(), 2500);
    }).catch((error: unknown) => {
      if (this.link.signal.aborted) return;
      if (error instanceof StudioConnectionError && error.status === 401) {
        // Session token went stale (e.g. Studio restarted) — recover it via
        // the trusted device credential instead of dropping the pairing.
        void this.recover();
        return;
      }
      this.failures += 1;
      this.setPhase(this.failures >= 2 ? 'disconnected' : 'reconnecting');
      this.scheduleRetry();
    });
  }

  private scheduleRetry(): void {
    if (this.retryTimer !== null) return;
    // Exponential backoff, capped: 1s, 2s, 4s, 8s, 10s…
    const delay = Math.min(1000 * 2 ** Math.min(this.failures - 1, 4), 10_000);
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.poll();
    }, delay);
  }

  private async recover(): Promise<void> {
    if (this.recovering) return;
    this.recovering = true;
    this.setPhase('reconnecting');
    try {
      this.connection = await StudioConnection.reconnect(this.trusted);
      this.failures = 0;
      this.setPhase('connected');
      this.poll();
    } catch (error: unknown) {
      if (error instanceof StudioConnectionError && error.status === 403) {
        // Pairing revoked: nothing automatic can fix this.
        this.setPhase('unpaired');
        return;
      }
      this.failures += 1;
      this.setPhase('disconnected');
      this.scheduleRetry();
    } finally {
      this.recovering = false;
    }
  }

  private setPhase(phase: ConnectionPhase): void {
    if (this.phase === phase) return;
    this.phase = phase;
    this.onChange(phase, this.connection);
  }
}

export class StudioConnection {
  constructor(readonly baseUrl: string, private readonly token: string, readonly deviceName = '') {}

  static restore(): StudioConnection | null {
    try {
      const saved = JSON.parse(localStorage.getItem(STUDIO_STORAGE_KEY) ?? 'null') as Partial<TrustedDevice> | null;
      if (typeof saved?.baseUrl === 'string' && typeof saved?.sessionToken === 'string') {
        return new StudioConnection(studioOrigin(saved.baseUrl), saved.sessionToken, saved.deviceName ?? '');
      }
    } catch { /* A missing or unreadable pairing can be paired again. */ }
    return null;
  }

  /** The long-lived credential, for reconnect flows. */
  static restoreTrusted(): TrustedDevice | null {
    try {
      const saved = JSON.parse(localStorage.getItem(STUDIO_STORAGE_KEY) ?? 'null') as Partial<TrustedDevice> | null;
      if (typeof saved?.baseUrl === 'string' && typeof saved?.deviceToken === 'string') {
        return {
          baseUrl: studioOrigin(saved.baseUrl),
          sessionToken: typeof saved.sessionToken === 'string' ? saved.sessionToken : '',
          deviceToken: saved.deviceToken,
          deviceName: typeof saved.deviceName === 'string' ? saved.deviceName : '',
          studioName: typeof saved.studioName === 'string' ? saved.studioName : 'ILMUplay Studio',
          pairedAt: typeof saved.pairedAt === 'number' ? saved.pairedAt : 0,
        };
      }
    } catch { /* fall through to pairing */ }
    return null;
  }

  static async pair(baseUrl: string, code: string): Promise<StudioConnection> {
    const origin = studioOrigin(baseUrl);
    const result = await exchange<PairSuccess>(origin, { action: 'pair', code });
    return StudioConnection.saveTrusted(origin, {
      baseUrl: origin,
      sessionToken: result.sessionToken,
      deviceToken: result.deviceToken,
      deviceName: 'My console',
      studioName: result.studioName,
      pairedAt: result.pairedAt,
    });
  }

  /**
   * Reconnect using the saved trusted credential. Throws a
   * StudioConnectionError with status 403 when the pairing was revoked —
   * only then should Go fall back to the six-digit screen.
   */
  static async reconnect(trusted: TrustedDevice): Promise<StudioConnection> {
    const result = await exchange<{ token: string; deviceName: string }>(trusted.baseUrl, {
      action: 'reconnect', deviceToken: trusted.deviceToken,
    });
    return StudioConnection.saveTrusted(trusted.baseUrl, { ...trusted, sessionToken: result.token });
  }

  private static saveTrusted(origin: string, trusted: TrustedDevice): StudioConnection {
    localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify({
      baseUrl: origin,
      sessionToken: trusted.sessionToken,
      deviceToken: trusted.deviceToken,
      deviceName: trusted.deviceName,
      studioName: trusted.studioName,
      pairedAt: trusted.pairedAt,
    }));
    return new StudioConnection(origin, trusted.sessionToken, trusted.deviceName);
  }

  static forget(): void {
    localStorage.removeItem(STUDIO_STORAGE_KEY);
  }

  open(bug: StudioBug): Promise<unknown> {
    return this.send({ action: 'open', bug });
  }

  state(): Promise<{
    draft: StudioDraft | null;
    result: StudioResult | null;
    learningEvents: StudioLearningEvent[];
  }> {
    return this.send({ action: 'state' });
  }

  report(bugId: string, draftId: string, result: StudioResult): Promise<unknown> {
    return this.send({ action: 'result', bugId, draftId, ...result });
  }

  // -- learning cycle -------------------------------------------------------

  /**
   * Studio tells Go a learning event happened (hint used, debug attempt).
   * Go mirrors the event into its learning analytics.
   */
  reportLearning(event: StudioLearningEvent): Promise<unknown> {
    return this.send({ action: 'learning', event });
  }

  /** Tell Studio to reset all mission progress in sync with Go. */
  resetProgress(): Promise<unknown> {
    return this.send({ action: 'resetProgress' });
  }

  /**
   * Temporary disconnect: the trusted pairing stays saved, so the console
   * can reconnect later without a new code.
   */
  disconnect(): Promise<unknown> {
    return this.send({ action: 'disconnect' });
  }

  /** Mission-flow requests (open/result/learning) routed through the link. */
  request<T>(message: object): Promise<T> {
    return this.send<T>(message);
  }

  private send<T>(message: object): Promise<T> {
    return exchange<T>(this.baseUrl, { ...message, token: this.token });
  }
}

/**
 * Search the local network for a Studio. Studio announces itself on the
 * go-session endpoint, so a probe sweep finds it without the student ever
 * typing an address. Candidates are probed in parallel batches; the first
 * origin that answers wins.
 */
export async function discoverStudio(onProgress?: (searched: number, total: number) => void): Promise<string | null> {
  const candidates = studioCandidates();
  const batchSize = 64;
  for (let i = 0; i < candidates.length; i += batchSize) {
    const batch = candidates.slice(i, i + batchSize);
    const found = await Promise.any(
      batch.map(async (origin) => {
        const probe = await exchangeWithTimeout<{ studio: boolean }>(origin, { action: 'probe' }, 1500);
        if (!probe.studio) throw new Error('not a studio');
        return origin;
      }),
    ).catch(() => null);
    if (found) return found;
    onProgress?.(Math.min(i + batchSize, candidates.length), candidates.length);
  }
  return null;
}

/**
 * Addresses to probe, most likely first. On a native console the app itself
 * is served from the device, so we sweep the local /24 subnet; in a desktop
 * browser the Studio usually runs on the same host (port 3100).
 */
function studioCandidates(): string[] {
  const candidates = new Set<string>();
  if (studioDefault) candidates.add(studioOrigin(studioDefault));
  candidates.add(studioOrigin(DEFAULT_HOSTED_STUDIO_URL));
  if (!Capacitor.isNativePlatform()) return [...candidates];
  for (const ip of candidateIps()) {
    candidates.add(`http://${ip}:3100`);
  }
  return [...candidates];
}

/**
 * The device's own subnet is unknown without a network-info plugin, so sweep
 * the two common home ranges across their full /24 host space. The scan runs
 * in parallel batches, so covering ~500 addresses still completes quickly.
 */
function candidateIps(): string[] {
  return [
    ...range('192.168.1.'),
    ...range('192.168.0.'),
    ...range('192.168.18.'),
    ...range('10.0.0.'),
  ];
}

function range(prefix: string): string[] {
  const addresses: string[] = [];
  for (let host = 1; host <= 254; host += 1) addresses.push(`${prefix}${host}`);
  return addresses;
}

function studioOrigin(address: string): string {
  let url: URL;
  try { url = new URL(address.trim()); } catch {
    throw new Error('Enter the full Studio address, starting with https:// or http://.');
  }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Use an HTTP or HTTPS Studio address.');
  }
  if (url.protocol === 'http:' && !/^(localhost|[a-z0-9-]+\.local|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/i.test(url.hostname)) {
    throw new Error('Use HTTPS for an online Studio or a local Wi-Fi address.');
  }
  return url.origin;
}

async function exchange<T>(origin: string, message: object): Promise<T> {
  return exchangeWithTimeout<T>(origin, message, 10_000);
}

/** Discovery probes fail fast; real pairing/reconnect calls stay patient. */
async function exchangeWithTimeout<T>(origin: string, message: object, timeoutMs: number): Promise<T> {
  const url = `${origin}/api/go-session`;
  const headers = { 'Content-Type': 'application/json' };
  let status: number;
  let data: unknown;
  try {
    if (Capacitor.isNativePlatform()) {
      const response = await CapacitorHttp.post({ url, headers, data: message, connectTimeout: timeoutMs, readTimeout: timeoutMs, responseType: 'json' });
      status = response.status;
      data = response.data;
    } else {
      const response = await fetch(url, {
        method: 'POST', headers, body: JSON.stringify(message), signal: AbortSignal.timeout(timeoutMs),
      });
      status = response.status;
      data = await response.json();
    }
  } catch {
    throw new StudioConnectionError('Can’t reach Studio. Make sure both devices are on the same Wi-Fi.', 0);
  }
  if (status < 200 || status >= 300) {
    const error = data && typeof data === 'object' && 'error' in data ? String((data as { error: unknown }).error) : 'Studio could not process this request.';
    throw new StudioConnectionError(error, status);
  }
  return data as T;
}
