import type {
  ActiveLinkItem,
  FirestoreValue,
  SolvaneAccount,
} from '../types/solvane';

const FIREBASE_PROJECT_ID =
  import.meta.env.VITE_FIREBASE_PROJECT_ID || 'extreme-reserve-cc43l';
const FIREBASE_DATABASE_ID =
  import.meta.env.VITE_FIREBASE_DATABASE_ID ||
  'ai-studio-trafficboost-44f43a31-b4bb-4aa9-acbd-eb9e0c5cf1b1';
const FIREBASE_WEB_API_KEY =
  import.meta.env.VITE_FIREBASE_API_KEY ||
  'AIzaSyBmm83TRIEg7gw1aVRlKhOyKa6Mrk8adcA';

const DOCS_BASE = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIREBASE_DATABASE_ID}/documents`;
const DOC_RESOURCE_PREFIX = `projects/${FIREBASE_PROJECT_ID}/databases/${FIREBASE_DATABASE_ID}/documents`;

const APP_KEY_REGEX = /^solv_app_[A-Za-z0-9_-]{8,128}$/;

export class SolvaneKeyError extends Error {
  code: 'INVALID_FORMAT' | 'INVALID_KEY' | 'INACTIVE_KEY' | 'NETWORK_ERROR' | 'CONFLICT';

  constructor(
    code: 'INVALID_FORMAT' | 'INVALID_KEY' | 'INACTIVE_KEY' | 'NETWORK_ERROR' | 'CONFLICT',
    message: string
  ) {
    super(message);
    this.code = code;
  }
}

interface FirestoreDocResponse {
  name?: string;
  fields?: Record<string, FirestoreValue>;
}

interface RunQueryRow {
  document?: FirestoreDocResponse;
}

function parseFirestoreInt(field?: FirestoreValue): number {
  if (!field) return 0;
  if (typeof field.integerValue === 'string') {
    const parsed = Number.parseInt(field.integerValue, 10);
    return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
  }
  if (typeof field.doubleValue === 'number' && Number.isFinite(field.doubleValue)) {
    return Math.max(0, Math.floor(field.doubleValue));
  }
  return 0;
}

function sanitizeSafeHttpUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function validateApplicationKeyFormat(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (!APP_KEY_REGEX.test(trimmed)) {
    throw new SolvaneKeyError(
      'INVALID_FORMAT',
      'Application Key must start with "solv_app_".'
    );
  }
  return trimmed;
}

async function fetchDocument(path: string): Promise<FirestoreDocResponse> {
  const url = `${DOCS_BASE}/${path}?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`;
  let res: Response;
  try {
    res = await fetch(url, { method: 'GET' });
  } catch {
    throw new SolvaneKeyError(
      'NETWORK_ERROR',
      'Unable to reach Solvane. Check your internet connection.'
    );
  }

  if (res.status === 404 || res.status === 403) {
    throw new SolvaneKeyError(
      'INVALID_KEY',
      'Invalid or regenerated Application Key. Please check your Solvane Key tab.'
    );
  }

  if (!res.ok) {
    throw new SolvaneKeyError(
      'NETWORK_ERROR',
      `Solvane returned status ${res.status}.`
    );
  }

  return (await res.json()) as FirestoreDocResponse;
}

export async function fetchAppKeyAndWallet(
  rawKey: string
): Promise<SolvaneAccount> {
  const appKey = validateApplicationKeyFormat(rawKey);
  const keyDoc = await fetchDocument(`appKeys/${encodeURIComponent(appKey)}`);
  const keyFields = keyDoc.fields;

  if (!keyFields || keyFields.active?.booleanValue === false) {
    throw new SolvaneKeyError(
      'INACTIVE_KEY',
      'This Application Key is inactive or has been revoked.'
    );
  }

  const surferUid = keyFields.uid?.stringValue?.trim();
  if (!surferUid) {
    throw new SolvaneKeyError(
      'INVALID_KEY',
      'Application Key is missing a linked user ID.'
    );
  }

  const displayName = keyFields.displayName?.stringValue?.trim() || 'Member';
  const walletDoc = await fetchDocument(`wallets/${encodeURIComponent(surferUid)}`);
  const walletFields = walletDoc.fields || {};

  return {
    uid: surferUid,
    displayName,
    oranges: parseFirestoreInt(walletFields.oranges),
    pagesSurfed: parseFirestoreInt(walletFields.pagesSurfed),
    visitsReceived30d: parseFirestoreInt(walletFields.visitsReceived30d),
  };
}

export async function fetchActiveLinks(
  surferUid: string
): Promise<ActiveLinkItem[]> {
  const url = `${DOCS_BASE}:runQuery?key=${encodeURIComponent(
    FIREBASE_WEB_API_KEY
  )}`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'activeLinks' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'active' },
            },
          },
          limit: 50,
        },
      }),
    });
  } catch {
    throw new SolvaneKeyError(
      'NETWORK_ERROR',
      'Unable to fetch active links from Solvane.'
    );
  }

  if (!res.ok) {
    throw new SolvaneKeyError(
      'NETWORK_ERROR',
      `Failed to load active links (status ${res.status}).`
    );
  }

  const rows = (await res.json()) as RunQueryRow[];
  const items: ActiveLinkItem[] = [];

  for (const row of rows) {
    const doc = row.document;
    if (!doc?.name || !doc.fields) continue;

    const ownerUid = doc.fields.uid?.stringValue?.trim() || '';
    if (!ownerUid || ownerUid === surferUid) {
      continue;
    }

    const safeUrl = sanitizeSafeHttpUrl(doc.fields.url?.stringValue);
    if (!safeUrl) continue;

    const siteId = doc.name.split('/').pop() || '';
    if (!siteId) continue;

    items.push({
      siteId,
      ownerUid,
      title: doc.fields.title?.stringValue?.trim() || safeUrl,
      url: safeUrl,
      status: doc.fields.status?.stringValue || 'active',
      visitsTotal: parseFirestoreInt(doc.fields.visitsTotal),
      visits30d: parseFirestoreInt(doc.fields.visits30d),
      rawFields: doc.fields,
    });
  }

  return items;
}

export async function recordCompletedSurf(
  rawKey: string,
  surferUid: string,
  link: ActiveLinkItem
): Promise<{
  account: SolvaneAccount;
  autoPaused: boolean;
}> {
  if (link.ownerUid === surferUid) {
    throw new SolvaneKeyError('CONFLICT', 'Cannot surf your own link.');
  }

  // Verify key is still active & unrotated before committing
  const verifiedAccount = await fetchAppKeyAndWallet(rawKey);

  // Read fresh owner wallet, surfer wallet, and activeLink before atomic commit
  const [ownerWalletDoc, surferWalletDoc, freshLinkDoc] = await Promise.all([
    fetchDocument(`wallets/${encodeURIComponent(link.ownerUid)}`),
    fetchDocument(`wallets/${encodeURIComponent(surferUid)}`),
    fetchDocument(`activeLinks/${encodeURIComponent(link.siteId)}`).catch(() => null),
  ]);

  if (!freshLinkDoc?.fields) {
    throw new SolvaneKeyError(
      'CONFLICT',
      'Selected link is no longer active. Refreshing queue...'
    );
  }

  const ownerFields = ownerWalletDoc.fields || {};
  const surferFields = surferWalletDoc.fields || {};
  const linkFields = freshLinkDoc.fields;

  const ownerOranges = parseFirestoreInt(ownerFields.oranges);
  const ownerVisits30d = parseFirestoreInt(ownerFields.visitsReceived30d);
  const ownerPagesSurfed = parseFirestoreInt(ownerFields.pagesSurfed);

  const surferOranges = parseFirestoreInt(surferFields.oranges);
  const surferPagesSurfed = parseFirestoreInt(surferFields.pagesSurfed);
  const surferVisits30d = parseFirestoreInt(surferFields.visitsReceived30d);

  const nextOwnerOranges = Math.max(0, ownerOranges - 30);
  const nextSurferOranges = surferOranges + 20;
  const nextSurferPages = surferPagesSurfed + 1;

  const nextVisitsTotal = parseFirestoreInt(linkFields.visitsTotal) + 1;
  const nextVisits30d = parseFirestoreInt(linkFields.visits30d) + 1;
  const shouldAutoPause = ownerOranges - 30 < 30;

  // Build owner wallet document keeping uid, pagesSurfed, createdAt
  const nextOwnerFields: Record<string, FirestoreValue> = {
    ...ownerFields,
    uid: { stringValue: link.ownerUid },
    oranges: { integerValue: String(nextOwnerOranges) },
    pagesSurfed: { integerValue: String(ownerPagesSurfed) },
    visitsReceived30d: { integerValue: String(ownerVisits30d + 1) },
    lastSiteId: { stringValue: link.siteId },
  };
  delete nextOwnerFields.updatedAt;

  // Build surfer wallet document keeping uid, visitsReceived30d, createdAt
  const nextSurferFields: Record<string, FirestoreValue> = {
    ...surferFields,
    uid: { stringValue: surferUid },
    oranges: { integerValue: String(nextSurferOranges) },
    pagesSurfed: { integerValue: String(nextSurferPages) },
    visitsReceived30d: { integerValue: String(surferVisits30d) },
    lastSiteId: { stringValue: link.siteId },
  };
  delete nextSurferFields.updatedAt;

  const writes: Record<string, unknown>[] = [
    {
      update: {
        name: `${DOC_RESOURCE_PREFIX}/wallets/${encodeURIComponent(link.ownerUid)}`,
        fields: nextOwnerFields,
      },
      updateTransforms: [
        { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
      ],
    },
    {
      update: {
        name: `${DOC_RESOURCE_PREFIX}/wallets/${encodeURIComponent(surferUid)}`,
        fields: nextSurferFields,
      },
      updateTransforms: [
        { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
      ],
    },
  ];

  if (!shouldAutoPause) {
    const nextLinkFields: Record<string, FirestoreValue> = {
      ...linkFields,
      visitsTotal: { integerValue: String(nextVisitsTotal) },
      visits30d: { integerValue: String(nextVisits30d) },
    };
    delete nextLinkFields.updatedAt;

    writes.push({
      currentDocument: { exists: true },
      update: {
        name: `${DOC_RESOURCE_PREFIX}/activeLinks/${encodeURIComponent(link.siteId)}`,
        fields: nextLinkFields,
      },
      updateTransforms: [
        { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
      ],
    });
  } else {
    const pausedFields: Record<string, FirestoreValue> = {
      ...linkFields,
      status: { stringValue: 'paused' },
      pauseReason: { stringValue: 'low_oranges' },
      visitsTotal: { integerValue: String(nextVisitsTotal) },
      visits30d: { integerValue: String(nextVisits30d) },
    };
    delete pausedFields.updatedAt;

    writes.push({
      currentDocument: { exists: true },
      delete: `${DOC_RESOURCE_PREFIX}/activeLinks/${encodeURIComponent(link.siteId)}`,
    });
    writes.push({
      update: {
        name: `${DOC_RESOURCE_PREFIX}/pausedLinks/${encodeURIComponent(link.siteId)}`,
        fields: pausedFields,
      },
      updateTransforms: [
        { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
      ],
    });
  }

  const commitUrl = `${DOCS_BASE}:commit?key=${encodeURIComponent(
    FIREBASE_WEB_API_KEY
  )}`;

  let commitRes: Response;
  try {
    commitRes = await fetch(commitUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes }),
    });
  } catch {
    throw new SolvaneKeyError(
      'NETWORK_ERROR',
      'Network error while recording completed surf.'
    );
  }

  if (commitRes.status === 404 || commitRes.status === 409) {
    throw new SolvaneKeyError(
      'CONFLICT',
      'Surf target changed before commit. Refreshing queue...'
    );
  }

  if (commitRes.status === 403) {
    throw new SolvaneKeyError(
      'INVALID_KEY',
      'Permission denied by Solvane database rules when committing surf.'
    );
  }

  if (!commitRes.ok) {
    throw new SolvaneKeyError(
      'NETWORK_ERROR',
      `Failed to commit surf (status ${commitRes.status}).`
    );
  }

  return {
    account: {
      ...verifiedAccount,
      oranges: nextSurferOranges,
      pagesSurfed: nextSurferPages,
    },
    autoPaused: shouldAutoPause,
  };
}
