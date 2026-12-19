import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { TerminalTitleBar } from './components/TerminalTitleBar';
import { TerminalDashboardCards } from './components/TerminalDashboardCards';
import { ApplicationKeyPage } from './components/ApplicationKeyPage';
import {
  fetchActiveLinks,
  fetchAppKeyAndWallet,
  recordCompletedSurf,
  SolvaneKeyError,
} from './services/solvaneApi';
import {
  acquireOrRenewIpLock,
  fetchNetworkIdentity,
  getOrCreateTabSessionId,
  getTodayDateKey,
  loadSurfedTodayIds,
  markSiteSurfedToday,
  releaseIpLock,
  subscribeIpLockMessages,
  type IpSurfLockRecord,
} from './services/surfRules';
import type { ActiveLinkItem, SolvaneAccount } from './types/solvane';

const THEME_STORAGE_KEY = 'solvane.canvasDark.v1';
const APP_KEY_STORAGE_KEY = 'solvane.appKey.v1';
const SURF_CYCLE_SECONDS = 20;
const PAGE_LOAD_TIMEOUT_MS = 25000;

export default function App() {
  const [isDarkCanvas, setIsDarkCanvas] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(THEME_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as boolean) : false;
    } catch {
      return false;
    }
  });

  const [applicationKey, setApplicationKey] = useState<string>(() => {
    try {
      return localStorage.getItem(APP_KEY_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [account, setAccount] = useState<SolvaneAccount | null>(null);
  const [activeLinks, setActiveLinks] = useState<ActiveLinkItem[]>([]);
  const [linkCursor, setLinkCursor] = useState(0);

  const [bootChecking, setBootChecking] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(APP_KEY_STORAGE_KEY));
    } catch {
      return false;
    }
  });
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [isActive, setIsActive] = useState(true);
  const [ipSuspended, setIpSuspended] = useState(false);
  const [publicIp, setPublicIp] = useState<string | null>(null);
  const [countryCode, setCountryCode] = useState<string | null>(null);
  const [countryName, setCountryName] = useState<string | null>(null);
  const [surfedTodayIds, setSurfedTodayIds] = useState<Set<string>>(() => new Set());
  const [todayDateKey, setTodayDateKey] = useState<string>(() => getTodayDateKey());
  const [countdownSeconds, setCountdownSeconds] = useState(SURF_CYCLE_SECONDS);
  const [activityText, setActivityText] = useState('Connected');
  const [crediting, setCrediting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [surfWindowVisible, setSurfWindowVisible] = useState(false);

  const isDesktopEngine = Boolean(window.electronAPI?.isElectron);
  const [pageReady, setPageReady] = useState<boolean>(!isDesktopEngine);
  const [surfCycleSeq, setSurfCycleSeq] = useState(0);
  const creditingRef = useRef(false);
  const activeSiteIdRef = useRef<string | null>(null);
  const sessionIdRef = useRef<string>(getOrCreateTabSessionId());
  const startedAtRef = useRef<number>(Date.now());
  const activeLeaseRef = useRef<IpSurfLockRecord | null>(null);
  const ipKey = publicIp || 'local-device';

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDarkCanvas) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(isDarkCanvas));
    } catch {
      // ignore
    }
  }, [isDarkCanvas]);

  const handleDisconnectKey = useCallback(
    (reason = '') => {
      activeLeaseRef.current = null;
      void releaseIpLock(ipKey, sessionIdRef.current);
      setApplicationKey('');
      setAccount(null);
      setActiveLinks([]);
      setSurfedTodayIds(new Set());
      setLinkCursor(0);
      setIpSuspended(false);
      setCountdownSeconds(SURF_CYCLE_SECONDS);
      setAuthError(reason);
      try {
        localStorage.removeItem(APP_KEY_STORAGE_KEY);
      } catch {
        // ignore
      }
    },
    [ipKey]
  );

  // Detect public IP address and country on mount and refresh every 60s
  useEffect(() => {
    let active = true;
    const syncNetwork = async () => {
      const detected = await fetchNetworkIdentity();
      if (!active || !detected) return;
      setPublicIp(detected.ip);
      if (detected.countryCode) setCountryCode(detected.countryCode);
      if (detected.countryName) setCountryName(detected.countryName);
    };
    void syncNetwork();
    const timer = window.setInterval(() => {
      void syncNetwork();
    }, 60000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  // Reset daily surfed list automatically if local date changes past midnight
  useEffect(() => {
    const timer = window.setInterval(() => {
      const latestKey = getTodayDateKey();
      if (latestKey !== todayDateKey) {
        setTodayDateKey(latestKey);
        setSurfedTodayIds(account ? loadSurfedTodayIds(account.uid) : new Set());
      }
    }, 30000);
    return () => window.clearInterval(timer);
  }, [todayDateKey, account]);

  const loadAccountAndLinks = useCallback(async (keyToUse: string) => {
    const verified = await fetchAppKeyAndWallet(keyToUse);
    const links = await fetchActiveLinks(verified.uid);
    const surfedToday = loadSurfedTodayIds(verified.uid);
    return { verified, links, surfedToday };
  }, []);

  // On startup, verify saved Application Key & load wallet + activeLinks
  useEffect(() => {
    let cancelled = false;
    if (!applicationKey) {
      setBootChecking(false);
      return;
    }

    (async () => {
      try {
        const { verified, links, surfedToday } = await loadAccountAndLinks(
          applicationKey
        );
        if (cancelled) return;
        const readyLinks = links.filter((item) => !surfedToday.has(item.siteId));
        setAccount(verified);
        setActiveLinks(links);
        setSurfedTodayIds(surfedToday);
        setLinkCursor(0);
        setActivityText(
          readyLinks.length > 0
            ? `Surfing · ${readyLinks[0].title}`
            : 'No external links ready'
        );
      } catch (err) {
        if (cancelled) return;
        if (
          err instanceof SolvaneKeyError &&
          (err.code === 'INVALID_KEY' ||
            err.code === 'INACTIVE_KEY' ||
            err.code === 'INVALID_FORMAT')
        ) {
          handleDisconnectKey(err.message);
        } else {
          handleDisconnectKey(
            'Could not verify your saved Application Key. Please sign in again.'
          );
        }
      } finally {
        if (!cancelled) {
          setBootChecking(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // Run once on startup for initial saved key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const authenticateWithKey = useCallback(
    async (keyToUse: string) => {
      setAuthLoading(true);
      setAuthError('');
      try {
        const { verified, links, surfedToday } = await loadAccountAndLinks(keyToUse);
        const trimmed = keyToUse.trim();
        setApplicationKey(trimmed);
        try {
          localStorage.setItem(APP_KEY_STORAGE_KEY, trimmed);
        } catch {
          // ignore
        }
        const readyLinks = links.filter((item) => !surfedToday.has(item.siteId));
        startedAtRef.current = Date.now();
        setAccount(verified);
        setActiveLinks(links);
        setSurfedTodayIds(surfedToday);
        setLinkCursor(0);
        setCountdownSeconds(SURF_CYCLE_SECONDS);
        setIpSuspended(false);
        setIsActive(true);
        setActivityText(
          readyLinks.length > 0
            ? `Surfing · ${readyLinks[0].title}`
            : 'No external links ready'
        );
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Failed to verify Application Key.'
        );
      } finally {
        setAuthLoading(false);
      }
    },
    [loadAccountAndLinks]
  );

  const handleRefreshAll = useCallback(async () => {
    if (!applicationKey || syncing) return;
    setSyncing(true);
    try {
      const [{ verified, links, surfedToday }, detected] = await Promise.all([
        loadAccountAndLinks(applicationKey),
        fetchNetworkIdentity(),
      ]);
      if (detected) {
        setPublicIp(detected.ip);
        if (detected.countryCode) setCountryCode(detected.countryCode);
        if (detected.countryName) setCountryName(detected.countryName);
      }
      const readyLinks = links.filter((item) => !surfedToday.has(item.siteId));
      setAccount(verified);
      setActiveLinks(links);
      setSurfedTodayIds(surfedToday);
      setLinkCursor((prev) => (readyLinks.length > 0 ? prev % readyLinks.length : 0));
      setActivityText(
        readyLinks.length > 0
          ? `Synced · ${readyLinks.length} links`
          : 'Synced · 0 links'
      );
    } catch (err) {
      if (
        err instanceof SolvaneKeyError &&
        (err.code === 'INVALID_KEY' || err.code === 'INACTIVE_KEY')
      ) {
        handleDisconnectKey(err.message);
        return;
      }
      setActivityText(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setSyncing(false);
    }
  }, [applicationKey, syncing, loadAccountAndLinks, handleDisconnectKey]);

  const eligibleLinks = activeLinks.filter((item) => !surfedTodayIds.has(item.siteId));
  const currentLink =
    eligibleLinks.length > 0 ? eligibleLinks[linkCursor % eligibleLinks.length] : null;

  const handleCompleteSurf = useCallback(async () => {
    if (!applicationKey || !account || !currentLink || creditingRef.current) return;
    if (surfedTodayIds.has(currentLink.siteId)) return;
    creditingRef.current = true;
    setCrediting(true);
    try {
      const { account: updatedAccount, autoPaused } = await recordCompletedSurf(
        applicationKey,
        account.uid,
        currentLink
      );
      setAccount(updatedAccount);

      const updatedSurfedToday = markSiteSurfedToday(account.uid, currentLink.siteId);
      setSurfedTodayIds(updatedSurfedToday);

      let nextLinks = activeLinks;
      if (autoPaused) {
        nextLinks = activeLinks.filter((item) => item.siteId !== currentLink.siteId);
        setActiveLinks(nextLinks);
      } else {
        nextLinks = activeLinks.map((item) =>
          item.siteId === currentLink.siteId
            ? {
                ...item,
                visitsTotal: item.visitsTotal + 1,
                visits30d: item.visits30d + 1,
              }
            : item
        );
        setActiveLinks(nextLinks);
      }

      const nextEligible = nextLinks.filter(
        (item) => !updatedSurfedToday.has(item.siteId)
      );
      const nextIdx =
        nextEligible.length > 0 ? linkCursor % nextEligible.length : 0;
      setLinkCursor(nextIdx);
      setActivityText(
        autoPaused
          ? `+20 Oranges · Auto-paused ${currentLink.title}`
          : `+20 Oranges · ${currentLink.title}`
      );
    } catch (err) {
      if (err instanceof SolvaneKeyError) {
        if (err.code === 'INVALID_KEY' || err.code === 'INACTIVE_KEY') {
          handleDisconnectKey(err.message);
          return;
        }
        if (err.code === 'CONFLICT') {
          setActivityText(err.message);
          void handleRefreshAll();
          return;
        }
      }
      setActivityText(err instanceof Error ? err.message : 'Commit failed');
    } finally {
      creditingRef.current = false;
      setCrediting(false);
      if (isDesktopEngine) {
        setPageReady(false);
      }
      setCountdownSeconds(SURF_CYCLE_SECONDS);
      setSurfCycleSeq((seq) => seq + 1);
    }
  }, [
    applicationKey,
    account,
    currentLink,
    activeLinks,
    surfedTodayIds,
    linkCursor,
    isDesktopEngine,
    handleDisconnectKey,
    handleRefreshAll,
  ]);

  useEffect(() => {
    activeSiteIdRef.current = currentLink?.siteId ?? null;
  }, [currentLink]);

  const advancePastUnreachableLink = useCallback(() => {
    setCountdownSeconds(SURF_CYCLE_SECONDS);
    if (eligibleLinks.length > 1) {
      setLinkCursor((prev) => (prev + 1) % eligibleLinks.length);
    }
    setSurfCycleSeq((seq) => seq + 1);
  }, [eligibleLinks.length]);

  // Enforce only 1 active surf session per IP address (auto-pause/suspend duplicates)
  useEffect(() => {
    if (!account) {
      activeLeaseRef.current = null;
      return;
    }

    const suspendAsDuplicate = () => {
      activeLeaseRef.current = null;
      setIsActive(false);
      setIpSuspended(true);
      setActivityText(`Suspended · Another surf active on ${publicIp ?? 'this IP'}`);
    };

    const unsubBroadcast = subscribeIpLockMessages(
      sessionIdRef.current,
      () => activeLeaseRef.current,
      (record) => {
        if (record.ip !== ipKey) return;
        const otherSenior =
          record.startedAt < startedAtRef.current ||
          (record.startedAt === startedAtRef.current &&
            record.sessionId < sessionIdRef.current);
        if (otherSenior && isActive) {
          suspendAsDuplicate();
        }
      }
    );

    if (!isActive) {
      activeLeaseRef.current = null;
      void releaseIpLock(ipKey, sessionIdRef.current);
      return () => {
        unsubBroadcast();
      };
    }

    let cancelled = false;
    const syncLease = async () => {
      if (publicIp) {
        void releaseIpLock('local-device', sessionIdRef.current);
      }
      const result = await acquireOrRenewIpLock(
        ipKey,
        sessionIdRef.current,
        startedAtRef.current
      );
      if (cancelled) return;
      if (!result.acquired) {
        suspendAsDuplicate();
      } else {
        activeLeaseRef.current = result.holder;
        setIpSuspended(false);
      }
    };

    void syncLease();
    const heartbeat = window.setInterval(() => {
      void syncLease();
    }, 3000);

    const handleUnload = () => {
      activeLeaseRef.current = null;
      void releaseIpLock(ipKey, sessionIdRef.current);
    };
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);

    return () => {
      cancelled = true;
      window.clearInterval(heartbeat);
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
      unsubBroadcast();
    };
  }, [account, isActive, ipKey, publicIp]);

  // Subscribe to Electron native surf engine status
  useEffect(() => {
    const api = window.electronAPI;
    if (!api?.onSurfStatus) return;

    let skipTimer: number | undefined;
    const unsubscribe = api.onSurfStatus((status) => {
      if (typeof status.visible === 'boolean') {
        setSurfWindowVisible(status.visible);
      }

      if (!status.siteId || status.siteId !== activeSiteIdRef.current) {
        return;
      }

      if (status.state === 'loading') {
        setPageReady(false);
        setActivityText((prev) =>
          prev.startsWith('+20 Oranges')
            ? prev
            : status.message || `Page loading · ${status.url ?? ''}`
        );
      } else if (status.state === 'loaded') {
        if (skipTimer) {
          window.clearTimeout(skipTimer);
          skipTimer = undefined;
        }
        setPageReady(true);
        setCountdownSeconds(SURF_CYCLE_SECONDS);
        setActivityText(
          status.message ||
            (status.title ? `Page loaded · ${status.title}` : 'Page loaded')
        );
      } else if (status.state === 'action') {
        if (status.message) {
          setActivityText(status.message);
        }
      } else if (status.state === 'error') {
        setPageReady(false);
        setActivityText(`Load failed · Skipping (${status.error || 'Unreachable'})`);
        if (skipTimer) window.clearTimeout(skipTimer);
        skipTimer = window.setTimeout(() => {
          advancePastUnreachableLink();
        }, 1500);
      }
    });

    return () => {
      if (skipTimer) window.clearTimeout(skipTimer);
      unsubscribe();
    };
  }, [advancePastUnreachableLink]);

  // Load current active link silently in isolated Electron BrowserWindow
  const accountUid = account?.uid ?? null;
  const activeSiteId = currentLink?.siteId ?? null;
  const activeSiteUrl = currentLink?.url ?? null;

  useEffect(() => {
    const api = window.electronAPI;
    if (!api?.isElectron) {
      setPageReady(true);
      return;
    }

    if (!accountUid || !isActive || ipSuspended || !activeSiteId || !activeSiteUrl) {
      setPageReady(false);
      setSurfWindowVisible(false);
      void api.stopSurf();
      return;
    }

    setPageReady(false);
    setCountdownSeconds(SURF_CYCLE_SECONDS);
    void api.loadSurfUrl({
      url: activeSiteUrl,
      siteId: activeSiteId,
    });
  }, [accountUid, isActive, ipSuspended, activeSiteId, activeSiteUrl, surfCycleSeq]);

  // Guard against hung pages that never finish loading in Electron
  useEffect(() => {
    if (
      !isDesktopEngine ||
      !account ||
      !isActive ||
      ipSuspended ||
      !currentLink ||
      pageReady
    ) {
      return;
    }
    const timeout = window.setTimeout(() => {
      setActivityText(`Timed out · Skipping ${currentLink.title}`);
      advancePastUnreachableLink();
    }, PAGE_LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timeout);
  }, [
    isDesktopEngine,
    account,
    isActive,
    ipSuspended,
    currentLink,
    pageReady,
    surfCycleSeq,
    advancePastUnreachableLink,
  ]);

  // 20-second countdown tick only after page is loaded
  useEffect(() => {
    if (!account || !isActive || ipSuspended || !currentLink || !pageReady) return;
    const timer = window.setInterval(() => {
      setCountdownSeconds((prev) => {
        if (prev <= 1) {
          void handleCompleteSurf();
          return SURF_CYCLE_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [account, isActive, ipSuspended, currentLink, pageReady, handleCompleteSurf]);

  const handleToggleSurfWindow = async () => {
    const api = window.electronAPI;
    if (!api?.setSurfWindowVisible) return;
    const nextVisible = await api.setSurfWindowVisible(!surfWindowVisible);
    setSurfWindowVisible(nextVisible);
  };

  const handleToggleActive = async () => {
    if (isActive) {
      activeLeaseRef.current = null;
      await releaseIpLock(ipKey, sessionIdRef.current);
      setIpSuspended(false);
      setIsActive(false);
      setActivityText('Surfing paused');
      return;
    }

    const attemptStartAt = Date.now();
    const lockResult = await acquireOrRenewIpLock(
      ipKey,
      sessionIdRef.current,
      attemptStartAt
    );
    if (!lockResult.acquired) {
      activeLeaseRef.current = null;
      setIpSuspended(true);
      setIsActive(false);
      setActivityText(`Suspended · Another surf active on ${publicIp ?? 'this IP'}`);
      return;
    }

    startedAtRef.current = attemptStartAt;
    activeLeaseRef.current = lockResult.holder;
    setIpSuspended(false);
    setIsActive(true);
    setActivityText(
      currentLink ? `Surfing · ${currentLink.title}` : 'No external links ready'
    );
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#FAF7F4] dark:bg-[#161311]">
      <TerminalTitleBar
        displayName={account?.displayName ?? ''}
        isDarkCanvas={isDarkCanvas}
        isAuthenticated={Boolean(account)}
        onToggleCanvasTheme={() => setIsDarkCanvas((prev) => !prev)}
        onRefreshStats={handleRefreshAll}
        onDisconnectKey={() => handleDisconnectKey('')}
      />

      {bootChecking ? (
        <main className="flex-1 w-full flex items-center justify-center p-8">
          <div className="bg-white dark:bg-[#211C18] border-[1.5px] border-[#181411] dark:border-[#47362B] rounded-2xl px-8 py-7 shadow-[0_4px_0_0_#181411] flex items-center gap-3 text-sm font-semibold text-[#181411] dark:text-[#FAF7F4]">
            <Loader2 className="w-4 h-4 animate-spin text-[#FF7A29]" />
            <span>Loading Solvane wallet & surf queue...</span>
          </div>
        </main>
      ) : !account ? (
        <ApplicationKeyPage
          loading={authLoading}
          serverError={authError}
          onSubmitKey={authenticateWithKey}
        />
      ) : (
        <div className="flex-1 flex min-h-0">
          <main className="flex-1 min-w-0 overflow-y-auto win-scroll p-6 sm:p-8 flex items-center justify-center">
            <div className="max-w-4xl w-full mx-auto my-auto">
              <TerminalDashboardCards
                isActive={isActive}
                ipSuspended={ipSuspended}
                publicIp={publicIp}
                countryCode={countryCode}
                countryName={countryName}
                countdownSeconds={countdownSeconds}
                oranges={account.oranges}
                pagesSurfed={account.pagesSurfed}
                queueCount={eligibleLinks.length}
                currentLink={currentLink}
                activityText={activityText}
                bannerMessage={
                  ipSuspended
                    ? `Suspended — another surf is active on IP ${publicIp ?? 'this network'}.`
                    : !isActive
                    ? 'solvane paused — click Resume to continue surfing.'
                    : currentLink
                    ? `solvane active — surfing ${currentLink.title} for ${account.displayName}`
                    : `Connected as ${account.displayName} — waiting for external activeLinks`
                }
                crediting={crediting}
                pageReady={pageReady}
                isDesktopEngine={isDesktopEngine}
                surfWindowVisible={surfWindowVisible}
                onToggleSurfWindow={() => {
                  void handleToggleSurfWindow();
                }}
                onToggleActive={() => {
                  void handleToggleActive();
                }}
                onCompleteSurfNow={handleCompleteSurf}
                onRefreshQueue={handleRefreshAll}
              />
            </div>
          </main>
        </div>
      )}
    </div>
  );
}
