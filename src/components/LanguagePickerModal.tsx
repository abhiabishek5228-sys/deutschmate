import { useEffect, useMemo, useState } from 'react';
import { Check, Globe, Search, X } from 'lucide-react';
import { searchLanguages, type LanguageOption } from '../lib/languages';

interface LanguagePickerModalProps {
  open: boolean;
  selectedCode: string;
  onSelect: (lang: LanguageOption) => void;
  onClose: () => void;
}

export function LanguagePickerModal({
  open,
  selectedCode,
  onSelect,
  onClose,
}: LanguagePickerModalProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const filtered = useMemo(() => searchLanguages(query), [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Select native explanation language"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-t-3xl sm:rounded-3xl shadow-xl overflow-hidden flex flex-col max-h-[85dvh] sm:max-h-[82vh] pb-[env(safe-area-inset-bottom)]">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#39393A] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Globe className="w-5 h-5 text-[#2563EB] dark:text-[#7DD3FC] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-base font-bold text-[#1F1F1F] dark:text-white truncate">
                Choose Native Language
              </h3>
              <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] truncate">
                English always stays visible alongside your native language.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close language picker"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#1F1F1F] dark:hover:text-white hover:bg-[#F1F3F4] dark:hover:bg-[#282A2C] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-200 dark:border-[#39393A]">
          <div className="relative">
            <Search className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search language, native script, or region (e.g. Malayalam, Spanish, தமிழ்)..."
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-sm rounded-full border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] text-[#1F1F1F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
            />
          </div>
        </div>

        <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-[#39393A] flex-1">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5F6368] dark:text-[#9AA0A6]">
              No matching languages found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((lang) => {
              const isSelected = lang.code.toLowerCase() === selectedCode.toLowerCase();
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    onSelect(lang);
                    onClose();
                  }}
                  className={`w-full min-h-[52px] px-5 py-3 flex items-center justify-between text-left transition-colors ${
                    isSelected
                      ? 'bg-[#2563EB]/10 dark:bg-[#2563EB]/15'
                      : 'hover:bg-[#F1F3F4] dark:hover:bg-[#282A2C]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xl leading-none shrink-0" aria-hidden="true">
                      {lang.flag}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#1F1F1F] dark:text-white truncate">
                        {lang.name}{' '}
                        <span className="font-normal text-[#5F6368] dark:text-[#9AA0A6]">
                          · {lang.nativeName}
                        </span>
                      </div>
                      <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                        {lang.region} · {lang.code}
                      </div>
                    </div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC] shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
