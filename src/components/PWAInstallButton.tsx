import { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../lib/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    if (variant === 'card') {
      return (
        <button
          type="button"
          onClick={() => void install()}
          className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-full brand-gradient text-white text-xs font-semibold shadow-xs hover:opacity-95 transition-opacity"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Install DeutschMate App</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install DeutschMate App"
        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full brand-gradient text-white text-xs font-semibold shadow-xs hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">Install App</span>
        <span className="sm:hidden">Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Install DeutschMate on iOS"
          className={
            variant === 'card'
              ? 'w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-slate-100 dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] hover:border-[#2563EB]/60 transition-colors'
              : 'inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-full bg-slate-100 dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] hover:border-[#2563EB]/60 transition-colors whitespace-nowrap shrink-0'
          }
        >
          <Smartphone className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC] shrink-0" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install on iPhone or iPad"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowIOSGuide(false);
            }}
          >
            <div className="w-full sm:max-w-sm bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-t-3xl sm:rounded-3xl p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl brand-gradient text-white flex items-center justify-center shrink-0">
                    <Share className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-bold text-[#1F1F1F] dark:text-white">
                    Install on iPhone / iPad
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="p-2 rounded-full text-[#5F6368] dark:text-[#9AA0A6] hover:bg-slate-100 dark:hover:bg-[#282A2C]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-xs sm:text-sm text-[#5F6368] dark:text-[#C4C7C5] leading-relaxed list-decimal list-inside">
                <li>
                  Tap the <strong className="text-[#1F1F1F] dark:text-white">Share</strong> button in
                  Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap{' '}
                  <strong className="text-[#1F1F1F] dark:text-white">Add to Home Screen</strong>.
                </li>
                <li>
                  Launch DeutschMate directly from your Home Screen with offline vocabulary sync.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] py-2.5 rounded-full brand-gradient text-white text-xs font-semibold"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-4 lg:bottom-6 lg:left-6 z-40 flex items-center gap-2 rounded-full bg-[#1E1F20] dark:bg-[#282A2C] border border-amber-500/40 px-3.5 py-2 text-xs font-semibold text-amber-300 shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span>Offline Mode · IndexedDB cache active</span>
    </div>
  );
}
