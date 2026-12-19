import { useState, useEffect } from 'react';
import {
  Check,
  Pause,
  Clock,
  Citrus,
  Globe,
  Activity,
  RefreshCw,
  Wifi,
  ShieldAlert,
} from 'lucide-react';
import type { ActiveLinkItem } from '../types/solvane';

interface TerminalDashboardCardsProps {
  isActive: boolean;
  ipSuspended: boolean;
  publicIp: string | null;
  countryCode: string | null;
  countryName: string | null;
  countdownSeconds: number;
  oranges: number;
  pagesSurfed: number;
  queueCount: number;
  currentLink: ActiveLinkItem | null;
  activityText: string;
  bannerMessage: string;
  crediting: boolean;
  pageReady: boolean;
  isDesktopEngine: boolean;
  surfWindowVisible: boolean;
  onToggleSurfWindow: () => void;
  onToggleActive: () => void;
  onCompleteSurfNow: () => void;
  onRefreshQueue: () => void;
}

export function TerminalDashboardCards({
  isActive,
  ipSuspended,
  publicIp,
  countryCode,
  countryName,
  countdownSeconds,
  oranges,
  pagesSurfed,
  queueCount,
  currentLink,
  activityText,
  bannerMessage,
  crediting,
  pageReady,
  isDesktopEngine,
  surfWindowVisible,
  onToggleSurfWindow,
  onToggleActive,
  onCompleteSurfNow,
  onRefreshQueue,
}: TerminalDashboardCardsProps) {
  const hasLinks = queueCount > 0 && currentLink !== null;
  const [flagFailed, setFlagFailed] = useState(false);

  useEffect(() => {
    setFlagFailed(false);
  }, [countryCode]);

  return (
    <div className="space-y-5">
      {/* Top Highlight Banner */}
      <div
        className={`px-5 py-4 rounded-2xl border-[1.5px] border-[#181411] dark:border-[#47362B] shadow-[0_4px_0_0_#181411] dark:shadow-[0_4px_0_0_#0A0807] flex items-center justify-between gap-4 ${
          ipSuspended
            ? 'bg-amber-100 dark:bg-[#332417] text-[#181411] dark:text-[#FAF7F4]'
            : isActive
            ? 'bg-[#FFE8D1] dark:bg-[#2E2017] text-[#181411] dark:text-[#FAF7F4]'
            : 'bg-stone-200 dark:bg-stone-800 text-[#181411] dark:text-stone-100'
        }`}
      >
        <div className="flex items-center gap-3 text-sm font-medium min-w-0">
          <span
            className={`w-7 h-7 rounded-full border-[1.5px] border-[#181411] flex items-center justify-center shrink-0 ${
              ipSuspended
                ? 'bg-amber-400 text-[#181411]'
                : isActive
                ? 'bg-[#FF7A29] text-[#181411]'
                : 'bg-stone-300 text-[#181411]'
            }`}
          >
            {ipSuspended ? (
              <ShieldAlert className="w-4 h-4" strokeWidth={2.4} aria-hidden="true" />
            ) : isActive ? (
              <Check className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
            ) : (
              <Pause className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
            )}
          </span>
          <span className="truncate">{bannerMessage}</span>
        </div>

        <button
          type="button"
          onClick={onToggleActive}
          className="px-4 py-1.5 rounded-full bg-[#FF7A29] hover:bg-[#F26A18] border-[1.5px] border-[#181411] text-[#181411] text-xs font-bold shadow-[0_2px_0_0_#181411] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          {isActive ? 'Pause' : 'Resume'}
        </button>
      </div>

      {/* 2x2 Solvane Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Next Visit Countdown */}
        <div className="bg-white dark:bg-[#211C18] border-[1.5px] border-[#181411] dark:border-[#47362B] rounded-2xl px-6 py-6 shadow-[0_4px_0_0_#181411] dark:shadow-[0_4px_0_0_#0A0807] flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 min-w-0">
            <div className="w-12 h-12 rounded-full bg-[#FFE8D1] dark:bg-[#2E2017] border-[1.5px] border-[#181411] dark:border-[#5C4435] text-[#181411] dark:text-[#FF8C42] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold tracking-wide text-[#5C4F46] dark:text-[#BCAFA5]">
                NEXT VISIT IN
              </div>
              <div className="font-display text-2xl font-bold text-[#181411] dark:text-[#FAF7F4] tabular-nums mt-0.5">
                {ipSuspended
                  ? 'Suspended'
                  : !isActive
                  ? 'Paused'
                  : !hasLinks
                  ? 'No Links'
                  : !pageReady
                  ? 'Loading...'
                  : `${countdownSeconds} s`}
              </div>
            </div>
          </div>

          {hasLinks && isActive && !ipSuspended ? (
            <button
              type="button"
              disabled={crediting || !pageReady}
              onClick={onCompleteSurfNow}
              className="px-3 py-1.5 rounded-full bg-[#FFE8D1] hover:bg-[#FFD9B3] dark:bg-[#2E2017] dark:hover:bg-[#3A281D] border-[1.5px] border-[#181411] dark:border-[#5C4435] text-[#181411] dark:text-[#FAF7F4] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {crediting ? 'Saving...' : !pageReady ? 'Loading...' : 'Surf +20'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onRefreshQueue}
              className="px-3 py-1.5 rounded-full bg-[#FFE8D1] hover:bg-[#FFD9B3] dark:bg-[#2E2017] dark:hover:bg-[#3A281D] border-[1.5px] border-[#181411] dark:border-[#5C4435] text-[#181411] dark:text-[#FAF7F4] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" aria-hidden="true" />
              <span>Refresh</span>
            </button>
          )}
        </div>

        {/* Card 2: Oranges Balance */}
        <div className="bg-white dark:bg-[#211C18] border-[1.5px] border-[#181411] dark:border-[#47362B] rounded-2xl px-6 py-6 shadow-[0_4px_0_0_#181411] dark:shadow-[0_4px_0_0_#0A0807] flex items-center gap-5">
          <div className="w-12 h-12 rounded-full bg-[#FF7A29] border-[1.5px] border-[#181411] text-[#181411] flex items-center justify-center shrink-0">
            <Citrus className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold tracking-wide text-[#5C4F46] dark:text-[#BCAFA5]">
              ORANGES
            </div>
            <div className="font-display text-2xl font-bold text-[#181411] dark:text-[#FAF7F4] tabular-nums mt-0.5">
              {oranges.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Card 3: Pages Surfed */}
        <div className="bg-white dark:bg-[#211C18] border-[1.5px] border-[#181411] dark:border-[#47362B] rounded-2xl px-6 py-6 shadow-[0_4px_0_0_#181411] dark:shadow-[0_4px_0_0_#0A0807] flex items-center gap-5">
          <div className="w-12 h-12 rounded-full bg-[#FAF7F4] dark:bg-[#2E2017] border-[1.5px] border-[#181411] dark:border-[#5C4435] text-[#181411] dark:text-[#EADFD6] flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold tracking-wide text-[#5C4F46] dark:text-[#BCAFA5]">
              PAGES SURFED
            </div>
            <div className="font-display text-2xl font-bold text-[#181411] dark:text-[#FAF7F4] tabular-nums mt-0.5">
              {pagesSurfed.toLocaleString()}
            </div>
            <div className="text-xs text-[#5C4F46] dark:text-[#BCAFA5] mt-0.5 tabular-nums">
              {queueCount} {queueCount === 1 ? 'link' : 'links'} in queue
            </div>
          </div>
        </div>

        {/* Card 4: Activity */}
        <div className="bg-white dark:bg-[#211C18] border-[1.5px] border-[#181411] dark:border-[#47362B] rounded-2xl px-6 py-6 shadow-[0_4px_0_0_#181411] dark:shadow-[0_4px_0_0_#0A0807] flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 min-w-0">
            <div className="w-12 h-12 rounded-full bg-[#FFE8D1] dark:bg-[#2E2017] border-[1.5px] border-[#181411] dark:border-[#5C4435] text-[#181411] dark:text-[#FF8C42] flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold tracking-wide text-[#5C4F46] dark:text-[#BCAFA5]">
                ACTIVITY
              </div>
              <div className="font-display text-lg font-bold text-[#181411] dark:text-[#FAF7F4] truncate mt-0.5">
                {activityText}
              </div>
              {currentLink && (
                <div className="text-xs font-mono text-[#5C4F46] dark:text-[#BCAFA5] truncate mt-0.5">
                  {currentLink.url}
                </div>
              )}
            </div>
          </div>

          {isDesktopEngine && hasLinks && isActive && !ipSuspended && (
            <button
              type="button"
              onClick={onToggleSurfWindow}
              className="px-3 py-1.5 rounded-full bg-[#FFE8D1] hover:bg-[#FFD9B3] dark:bg-[#2E2017] dark:hover:bg-[#3A281D] border-[1.5px] border-[#181411] dark:border-[#5C4435] text-[#181411] dark:text-[#FAF7F4] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {surfWindowVisible ? 'Hide Page' : 'View Page'}
            </button>
          )}
        </div>
      </div>

      {/* Bottom Network & IP Session Card */}
      <div className="bg-white dark:bg-[#211C18] border-[1.5px] border-[#181411] dark:border-[#47362B] rounded-2xl px-6 py-5 shadow-[0_4px_0_0_#181411] dark:shadow-[0_4px_0_0_#0A0807] flex flex-col items-center text-center gap-2.5">
        <div className="flex flex-wrap items-center justify-center gap-3 w-full">
          <Wifi
            className={`w-5 h-5 shrink-0 ${
              ipSuspended
                ? 'text-amber-500'
                : isActive
                ? 'text-[#FF7A29]'
                : 'text-stone-400'
            }`}
            aria-hidden="true"
          />
          <div
            className={`px-5 py-1.5 rounded-full border-[1.5px] border-[#181411] dark:border-[#5C4435] text-xs font-bold flex items-center gap-2 ${
              ipSuspended
                ? 'bg-amber-100 dark:bg-[#332417] text-[#181411] dark:text-amber-200'
                : isActive
                ? 'bg-[#FFE8D1] dark:bg-[#2E2017] text-[#181411] dark:text-[#FAF7F4]'
                : 'bg-stone-200 dark:bg-stone-800 text-[#181411] dark:text-stone-200'
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full border border-[#181411] ${
                ipSuspended
                  ? 'bg-amber-400'
                  : isActive
                  ? 'bg-[#FF7A29]'
                  : 'bg-stone-400'
              }`}
            />
            <span>
              {ipSuspended
                ? 'Suspended — Duplicate IP Session'
                : isActive
                ? 'Connected'
                : 'Paused'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-mono font-semibold text-[#181411] dark:text-[#FAF7F4] tracking-wide">
          {countryCode && !flagFailed ? (
            <img
              src={`https://flagcdn.com/24x18/${countryCode.toLowerCase()}.png`}
              srcSet={`https://flagcdn.com/48x36/${countryCode.toLowerCase()}.png 2x`}
              alt={countryName ?? countryCode}
              title={countryName ?? countryCode}
              onError={() => setFlagFailed(true)}
              className="w-6 h-[18px] rounded-[3px] border border-[#181411]/40 dark:border-[#5C4435] object-cover shrink-0"
            />
          ) : countryCode ? (
            <span className="px-1.5 py-0.5 rounded bg-[#FFE8D1] dark:bg-[#2E2017] border border-[#181411]/30 text-[10px] font-bold">
              {countryCode}
            </span>
          ) : null}
          <span>IP: {publicIp ?? 'Detecting...'}</span>
          {countryName && (
            <span className="font-sans text-[#5C4F46] dark:text-[#BCAFA5] font-medium">
              ({countryName})
            </span>
          )}
        </div>

        <p className="text-xs text-[#5C4F46] dark:text-[#BCAFA5]">
          Only 1 active surf is allowed per IP address
        </p>
      </div>
    </div>
  );
}
