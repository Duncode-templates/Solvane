const DAILY_SURFED_STORAGE_KEY = 'solvane.dailySurfed.v1';
const IP_LOCK_STORAGE_KEY = 'solvane.ipSurfLock.v1';
const TAB_SESSION_STORAGE_KEY = 'solvane.tabSessionId.v1';
const IP_LOCK_CHANNEL_NAME = 'solvane-ip-surf-lock';
const IP_LOCK_TTL_MS = 10000;

interface DailySurfedStore {
  dateKey: string;
  byUid: Record<string, string[]>;
}

export interface NetworkIdentity {
  ip: string;
  countryCode: string | null;
  countryName: string | null;
}

export interface IpSurfLockRecord {
  ip: string;
  sessionId: string;
  startedAt: number;
  expiresAt: number;
}

export type IpLockResult =
  | { acquired: true; holder: IpSurfLockRecord }
  | { acquired: false; holder: IpSurfLockRecord };

export function getOrCreateTabSessionId(): string {
  try {
    const existing = sessionStorage.getItem(TAB_SESSION_STORAGE_KEY);
    if (existing) return existing;
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(TAB_SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function getTodayDateKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function readDailyStore(): DailySurfedStore {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(DAILY_SURFED_STORAGE_KEY);
    if (!raw) return { dateKey: today, byUid: {} };
    const parsed = JSON.parse(raw) as Partial<DailySurfedStore>;
    if (parsed.dateKey !== today || !parsed.byUid || typeof parsed.byUid !== 'object') {
      return { dateKey: today, byUid: {} };
    }
    return { dateKey: today, byUid: parsed.byUid };
  } catch {
    return { dateKey: today, byUid: {} };
  }
}

export function loadSurfedTodayIds(uid: string): Set<string> {
  if (!uid) return new Set();
  const store = readDailyStore();
  const list = store.byUid[uid];
  return Array.isArray(list) ? new Set(list) : new Set();
}

export function markSiteSurfedToday(uid: string, siteId: string): Set<string> {
  const store = readDailyStore();
  const existing = Array.isArray(store.byUid[uid]) ? store.byUid[uid] : [];
  const nextSet = new Set(existing);
  nextSet.add(siteId);
  store.byUid[uid] = Array.from(nextSet);
  try {
    localStorage.setItem(DAILY_SURFED_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
  return nextSet;
}

export async function fetchNetworkIdentity(): Promise<NetworkIdentity | null> {
  // 1. ipwho.is (returns IP + country_code + country)
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch('https://ipwho.is/', { signal: controller.signal });
    window.clearTimeout(timeout);
    if (res.ok) {
      const data = (await res.json()) as {
        success?: boolean;
        ip?: unknown;
        country_code?: unknown;
        country?: unknown;
      };
      if (data.success !== false && typeof data.ip === 'string' && data.ip.trim()) {
        const code =
          typeof data.country_code === 'string' && /^[A-Za-z]{2}$/.test(data.country_code)
            ? data.country_code.toUpperCase()
            : null;
        const name =
          typeof data.country === 'string' && data.country.trim()
            ? data.country.trim()
            : null;
        return { ip: data.ip.trim(), countryCode: code, countryName: name };
      }
    }
  } catch {
    // try next provider
  }

  // 2. ipapi.co fallback
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch('https://ipapi.co/json/', { signal: controller.signal });
    window.clearTimeout(timeout);
    if (res.ok) {
      const data = (await res.json()) as {
        ip?: unknown;
        country_code?: unknown;
        country_name?: unknown;
      };
      if (typeof data.ip === 'string' && data.ip.trim()) {
        const code =
          typeof data.country_code === 'string' && /^[A-Za-z]{2}$/.test(data.country_code)
            ? data.country_code.toUpperCase()
            : null;
        const name =
          typeof data.country_name === 'string' && data.country_name.trim()
            ? data.country_name.trim()
            : null;
        return { ip: data.ip.trim(), countryCode: code, countryName: name };
      }
    }
  } catch {
    // try next provider
  }

  // 3. ipify fallback (IP only)
  for (const endpoint of [
    'https://api.ipify.org?format=json',
    'https://api64.ipify.org?format=json',
  ]) {
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      const res = await fetch(endpoint, { signal: controller.signal });
      window.clearTimeout(timeout);
      if (!res.ok) continue;
      const data = (await res.json()) as { ip?: unknown };
      if (typeof data.ip === 'string' && data.ip.trim()) {
        return { ip: data.ip.trim(), countryCode: null, countryName: null };
      }
    } catch {
      // try next
    }
  }

  return null;
}

function readLocalIpLocks(): Record<string, IpSurfLockRecord> {
  try {
    const raw = localStorage.getItem(IP_LOCK_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, IpSurfLockRecord>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalIpLocks(locks: Record<string, IpSurfLockRecord>): void {
  try {
    localStorage.setItem(IP_LOCK_STORAGE_KEY, JSON.stringify(locks));
  } catch {
    // ignore
  }
}

function isOtherHolderSenior(
  holder: IpSurfLockRecord,
  mySessionId: string,
  myStartedAt: number
): boolean {
  if (holder.sessionId === mySessionId) return false;
  if (holder.startedAt < myStartedAt) return true;
  if (holder.startedAt > myStartedAt) return false;
  return holder.sessionId < mySessionId;
}

async function isOtherBrowserTabAlive(
  ipKey: string,
  targetSessionId: string,
  mySessionId: string
): Promise<boolean> {
  if (typeof BroadcastChannel === 'undefined') return false;

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const channel = new BroadcastChannel(IP_LOCK_CHANNEL_NAME);

    const done = (alive: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      channel.close();
      resolve(alive);
    };

    const timer = window.setTimeout(() => done(false), 160);

    channel.onmessage = (event: MessageEvent) => {
      const data = event.data as {
        type?: string;
        record?: IpSurfLockRecord;
      } | null;
      if (
        data?.type === 'PONG' &&
        data.record?.ip === ipKey &&
        data.record.sessionId === targetSessionId
      ) {
        done(true);
      }
    };

    channel.postMessage({
      type: 'PING',
      record: {
        ip: ipKey,
        sessionId: mySessionId,
        targetSessionId,
      },
    });
  });
}

export function broadcastIpLockMessage(
  type: 'CLAIM' | 'RELEASE' | 'PONG',
  record: IpSurfLockRecord
): void {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const channel = new BroadcastChannel(IP_LOCK_CHANNEL_NAME);
    channel.postMessage({ type, record });
    channel.close();
  } catch {
    // ignore
  }
}

export function subscribeIpLockMessages(
  mySessionId: string,
  getMyActiveRecord: () => IpSurfLockRecord | null,
  onSeniorClaim: (record: IpSurfLockRecord) => void
): () => void {
  if (typeof BroadcastChannel === 'undefined') {
    return () => {};
  }
  const channel = new BroadcastChannel(IP_LOCK_CHANNEL_NAME);
  channel.onmessage = (event: MessageEvent) => {
    const data = event.data as {
      type?: string;
      record?: IpSurfLockRecord & { targetSessionId?: string };
    } | null;
    if (!data || !data.record) return;

    if (data.type === 'PING') {
      const activeRecord = getMyActiveRecord();
      if (
        activeRecord &&
        activeRecord.ip === data.record.ip &&
        data.record.sessionId !== mySessionId
      ) {
        channel.postMessage({ type: 'PONG', record: activeRecord });
      }
      return;
    }

    if (data.type === 'CLAIM' && data.record.sessionId !== mySessionId) {
      onSeniorClaim(data.record);
    }
  };
  return () => channel.close();
}

export async function acquireOrRenewIpLock(
  ipKey: string,
  sessionId: string,
  startedAt: number
): Promise<IpLockResult> {
  const now = Date.now();

  if (window.electronAPI?.acquireIpLock) {
    const nativeResult = await window.electronAPI.acquireIpLock({
      ip: ipKey,
      sessionId,
      startedAt,
      ttlMs: IP_LOCK_TTL_MS,
    });
    if (!nativeResult.acquired && nativeResult.holder) {
      return { acquired: false, holder: nativeResult.holder };
    }
  }

  const locks = readLocalIpLocks();
  const existing = locks[ipKey];

  if (
    existing &&
    existing.expiresAt > now &&
    existing.sessionId !== sessionId &&
    isOtherHolderSenior(existing, sessionId, startedAt)
  ) {
    const reallyAlive = await isOtherBrowserTabAlive(ipKey, existing.sessionId, sessionId);
    if (reallyAlive) {
      return { acquired: false, holder: existing };
    }
  }

  const nextRecord: IpSurfLockRecord = {
    ip: ipKey,
    sessionId,
    startedAt,
    expiresAt: now + IP_LOCK_TTL_MS,
  };
  locks[ipKey] = nextRecord;
  writeLocalIpLocks(locks);
  broadcastIpLockMessage('CLAIM', nextRecord);

  return { acquired: true, holder: nextRecord };
}

export async function releaseIpLock(ipKey: string, sessionId: string): Promise<void> {
  const locks = readLocalIpLocks();
  const existing = locks[ipKey];
  if (existing && existing.sessionId === sessionId) {
    delete locks[ipKey];
    writeLocalIpLocks(locks);
    broadcastIpLockMessage('RELEASE', existing);
  }

  if (window.electronAPI?.releaseIpLock) {
    await window.electronAPI.releaseIpLock({ ip: ipKey, sessionId });
  }
}
