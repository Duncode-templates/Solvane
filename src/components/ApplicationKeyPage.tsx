import { useState } from 'react';
import { Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';

interface ApplicationKeyPageProps {
  loading: boolean;
  serverError: string;
  onSubmitKey: (appKey: string) => void;
}

export function ApplicationKeyPage({
  loading,
  serverError,
  onSubmitKey,
}: ApplicationKeyPageProps) {
  const [appKey, setAppKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    const trimmed = appKey.trim();
    if (!trimmed) {
      setLocalError('Please enter your Solvane Application Key.');
      return;
    }
    if (!trimmed.startsWith('solv_app_') || trimmed.length < 17) {
      setLocalError('Application Key must start with "solv_app_".');
      return;
    }
    setLocalError('');
    onSubmitKey(trimmed);
  };

  const activeError = localError || serverError;

  return (
    <main className="flex-1 w-full min-h-0 flex items-center justify-center p-4 sm:p-8 bg-[#FAF7F4] dark:bg-[#161311]">
      <section className="w-full max-w-md sm:max-w-lg mx-auto bg-white dark:bg-[#211C18] border-[1.5px] border-[#181411] dark:border-[#47362B] rounded-2xl p-6 sm:p-10 shadow-[0_5px_0_0_#181411] dark:shadow-[0_5px_0_0_#0A0807]">
        <div className="text-center space-y-3 mb-7">
          <div className="w-16 h-16 rounded-2xl bg-white border-[1.5px] border-[#181411] p-2 flex items-center justify-center mx-auto shadow-[0_3px_0_0_#181411]">
            <img
              src="./assets/aistudio/file_00000000f7049210b66650c4ae1bd0b4_ef1a3a95.png"
              alt="solvane logo"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#181411] dark:text-[#FAF7F4] tracking-tight">
            Add Application Key
          </h1>
          <p className="text-sm text-[#5C4F46] dark:text-[#BCAFA5] leading-relaxed max-w-sm mx-auto">
            Enter your Solvane Application Key to connect your account and start earning Oranges.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="application-key-input"
              className="block text-xs font-bold tracking-wide text-[#181411] dark:text-[#EADFD6] mb-2"
            >
              APPLICATION KEY
            </label>
            <div className="relative">
              <input
                id="application-key-input"
                type={showKey ? 'text' : 'password'}
                autoFocus
                disabled={loading}
                value={appKey}
                onChange={(e) => {
                  setAppKey(e.target.value);
                  if (localError) setLocalError('');
                }}
                placeholder="solv_app_..."
                className="w-full pl-4 pr-11 py-3 text-sm font-mono rounded-xl bg-[#FAF7F4] dark:bg-[#161311] border-[1.5px] border-[#181411] dark:border-[#47362B] text-[#181411] dark:text-[#FAF7F4] placeholder:text-[#8C7E73] focus:outline-none focus:ring-2 focus:ring-[#FF7A29] disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? 'Hide application key' : 'Show application key'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded text-[#5C4F46] dark:text-[#BCAFA5] hover:text-[#181411] dark:hover:text-white cursor-pointer"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {activeError && (
              <p className="mt-2 text-xs font-medium text-red-700 dark:text-red-400" role="alert">
                {activeError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-full bg-[#FF7A29] hover:bg-[#F26A18] disabled:opacity-60 border-[1.5px] border-[#181411] text-[#181411] text-sm font-bold flex items-center justify-center gap-2 shadow-[0_3px_0_0_#181411] active:translate-y-[1px] active:shadow-[0_2px_0_0_#181411] transition-all cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Connecting...</span>
              </>
            ) : (
              <>
                <span>Continue to Dashboard</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      </section>
    </main>
  );
}
