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

const STUDIO_STORAGE_KEY = 'ilmuplay-go-studio';
const env = (import.meta as ImportMeta & { env?: { VITE_STUDIO_URL?: string } }).env;
export const studioDefault = env?.VITE_STUDIO_URL
  ?? (Capacitor.isNativePlatform() ? '' : `${location.protocol}//${location.hostname}:3100`);

export class StudioConnectionError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export class StudioConnection {
  constructor(readonly baseUrl: string, private readonly token: string) {}

  static restore(): StudioConnection | null {
    try {
      const saved = JSON.parse(localStorage.getItem(STUDIO_STORAGE_KEY) ?? 'null');
      if (typeof saved?.baseUrl === 'string' && typeof saved?.token === 'string') {
        return new StudioConnection(studioOrigin(saved.baseUrl), saved.token);
      }
    } catch { /* A missing or unreadable session can be paired again. */ }
    return null;
  }

  static async pair(address: string, code: string): Promise<StudioConnection> {
    const baseUrl = studioOrigin(address);
    const { token } = await exchange<{ token: string }>(baseUrl, { action: 'pair', code });
    const connection = new StudioConnection(baseUrl, token);
    localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify({ baseUrl, token }));
    return connection;
  }

  static forget(): void {
    localStorage.removeItem(STUDIO_STORAGE_KEY);
  }

  open(bug: StudioBug): Promise<unknown> {
    return this.send({ action: 'open', bug });
  }

  state(): Promise<{ draft: StudioDraft | null; result: StudioResult | null }> {
    return this.send({ action: 'state' });
  }

  report(bugId: string, draftId: string, result: StudioResult): Promise<unknown> {
    return this.send({ action: 'result', bugId, draftId, ...result });
  }

  disconnect(): Promise<unknown> {
    return this.send({ action: 'disconnect' });
  }

  private send<T>(message: object): Promise<T> {
    return exchange<T>(this.baseUrl, { ...message, token: this.token });
  }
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
  const url = `${origin}/api/go-session`;
  const headers = { 'Content-Type': 'application/json' };
  let status: number;
  let data: unknown;
  try {
    if (Capacitor.isNativePlatform()) {
      const response = await CapacitorHttp.post({ url, headers, data: message, connectTimeout: 6000, readTimeout: 8000, responseType: 'json' });
      status = response.status;
      data = response.data;
    } else {
      const response = await fetch(url, {
        method: 'POST', headers, body: JSON.stringify(message), signal: AbortSignal.timeout(8000),
      });
      status = response.status;
      data = await response.json();
    }
  } catch {
    throw new Error('Can’t reach Studio. Check its address and make sure both devices are on the same Wi-Fi.');
  }
  if (status < 200 || status >= 300) {
    const error = data && typeof data === 'object' && 'error' in data ? String(data.error) : 'Studio could not process this request.';
    throw new StudioConnectionError(error, status);
  }
  return data as T;
}
