import { useEffect, useRef, useState } from 'react';
import {
  User,
  ChevronDown,
  Moon,
  Sun,
  RefreshCw,
  LogOut,
} from 'lucide-react';

interface TerminalTitleBarProps {
  displayName: string;
  isDarkCanvas: boolean;
  isAuthenticated: boolean;
  onToggleCanvasTheme: () => void;
  onRefreshStats: () => void;
  onDisconnectKey: () => void;
}

export function TerminalTitleBar({
  displayName,
  isDarkCanvas,
  isAuthenticated,
  onToggleCanvasTheme,
  onRefreshStats,
  onDisconnectKey,
}: TerminalTitleBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  return (
    <header className="h-16 shrink-0 select-none bg-white dark:bg-[#1B1714] text-[#181411] dark:text-[#FAF7F4] border-b-[1.5px] border-[#181411] dark:border-[#3D3128] px-6 flex items-center justify-between gap-6">
      <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
        <div className="w-9 h-9 rounded-xl bg-white border-[1.5px] border-[#181411] p-1 flex items-center justify-center overflow-hidden shadow-[0_2px_0_0_#181411]">
          <img
            src="./assets/aistudio/file_00000000f7049210b66650c4ae1bd0b4_ef1a3a95.png"
            alt="solvane logo"
            className="w-full h-full object-contain"
          />
        </div>
        <span className="font-display text-xl font-bold tracking-tight">
          solvane
        </span>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onToggleCanvasTheme}
          title={isDarkCanvas ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={isDarkCanvas ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="w-9 h-9 rounded-full bg-[#2E2824] dark:bg-[#FF7A29] text-white dark:text-[#181411] border-[1.5px] border-[#181411] flex items-center justify-center hover:opacity-90 transition-opacity cursor-pointer"
        >
          {isDarkCanvas ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {isAuthenticated && (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FFE8D1] dark:bg-[#2E2017] border-[1.5px] border-[#181411] dark:border-[#4F3B2D] text-[#181411] dark:text-[#FAF7F4] hover:bg-[#FFD9B3] dark:hover:bg-[#3A281D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="w-5 h-5 rounded-full bg-[#FF7A29] border border-[#181411] flex items-center justify-center text-[#181411]">
                <User className="w-3 h-3" aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold max-w-[140px] truncate">{displayName}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl bg-white dark:bg-[#211C18] border-[1.5px] border-[#181411] dark:border-[#4F3B2D] shadow-[0_4px_0_0_#181411] py-1.5 z-50 text-xs text-[#181411] dark:text-[#FAF7F4]">
                <button
                  type="button"
                  onClick={() => {
                    onRefreshStats();
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-[#FFE8D1] dark:hover:bg-[#2E2017] flex items-center gap-2.5 font-medium cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sync Balance</span>
                </button>
                <div className="my-1 border-t border-slate-200 dark:border-[#3D3128]" />
                <button
                  type="button"
                  onClick={() => {
                    onDisconnectKey();
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-[#FFE8D1] dark:hover:bg-[#2E2017] flex items-center gap-2.5 font-medium cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Change Application Key</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
