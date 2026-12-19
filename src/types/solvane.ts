export interface FirestoreValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
  nullValue?: null;
  [key: string]: unknown;
}

export interface ActiveLinkItem {
  siteId: string;
  ownerUid: string;
  title: string;
  url: string;
  status: string;
  visitsTotal: number;
  visits30d: number;
  rawFields: Record<string, FirestoreValue>;
}

export interface SolvaneAccount {
  uid: string;
  displayName: string;
  oranges: number;
  pagesSurfed: number;
  visitsReceived30d: number;
}

export interface SurfEngineStatus {
  siteId: string;
  state: 'idle' | 'loading' | 'loaded' | 'action' | 'error' | 'visibility';
  url?: string;
  title?: string;
  message?: string;
  error?: string;
  visible?: boolean;
}

export interface SolvaneElectronAPI {
  isElectron: boolean;
  platform: string;
  minimize: () => void;
  toggleMaximize: () => void;
  close: () => void;
  isMaximized: () => Promise<boolean>;
  onMaximizedChange: (callback: (isMax: boolean) => void) => () => void;
  loadSurfUrl: (payload: {
    url: string;
    siteId: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  stopSurf: () => Promise<void>;
  setSurfWindowVisible: (visible: boolean) => Promise<boolean>;
  onSurfStatus: (callback: (status: SurfEngineStatus) => void) => () => void;
  acquireIpLock: (payload: {
    ip: string;
    sessionId: string;
    startedAt: number;
    ttlMs: number;
  }) => Promise<{
    acquired: boolean;
    holder?: {
      ip: string;
      sessionId: string;
      startedAt: number;
      expiresAt: number;
    };
  }>;
  releaseIpLock: (payload: { ip: string; sessionId: string }) => Promise<void>;
  saveFile: (
    defaultName: string,
    content: string
  ) => Promise<{ canceled: boolean; filePath?: string }>;
}

declare global {
  interface Window {
    electronAPI?: SolvaneElectronAPI;
  }
}
