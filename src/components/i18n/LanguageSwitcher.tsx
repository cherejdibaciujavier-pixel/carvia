import { Check, Globe, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

export function LanguageSwitcher({
  className,
  align = 'right',
}: {
  className?: string;
  align?: 'left' | 'right';
}) {
  const { locale, t, setLocale, languages } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const needle = query.trim().toLowerCase();
  const matches = needle
    ? languages.filter(
        (language) =>
          language.name.toLowerCase().includes(needle) ||
          language.code.startsWith(needle),
      )
    : languages;

  return (
    <div ref={rootRef} className={cn('relative', className)} translate="no">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t.language.label}
        className="focus-ring flex h-9 items-center gap-1.5 rounded-full border border-white/[0.09] bg-white/[0.02] px-3 text-[11.5px] font-medium text-[#ECEEF2] transition-colors hover:border-white/20"
      >
        <Globe className="h-3.5 w-3.5 text-[#949BA8]" />
        {locale.toUpperCase()}
      </button>

      {open ? (
        <div
          className={cn(
            'absolute top-full z-[130] mt-2 w-60 rounded-xl border border-white/[0.08] bg-[#0F1116] p-2 shadow-none',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#68707E]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.language.search}
              aria-label={t.language.search}
              autoFocus
              className="h-9 w-full rounded-lg border border-white/[0.08] bg-black/40 pl-8 pr-2 text-[12px] text-porcelain placeholder:text-[#5A6170] focus:border-white/20 focus:outline-none"
            />
          </div>

          <ul role="listbox" aria-label={t.language.label} className="mt-1.5 max-h-64 overflow-y-auto">
            {matches.map((language) => {
              const active = language.code === locale;
              return (
                <li key={language.code}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setLocale(language.code);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] transition-colors',
                      active
                        ? 'bg-white/[0.06] text-porcelain'
                        : 'text-[#949BA8] hover:bg-white/[0.04] hover:text-porcelain',
                    )}
                  >
                    <span>{language.name}</span>
                    <span className="flex items-center gap-1.5 font-num text-[10px] uppercase text-[#68707E]">
                      {language.code}
                      {active ? <Check className="h-3 w-3" /> : null}
                    </span>
                  </button>
                </li>
              );
            })}
            {!matches.length ? (
              <li className="px-2.5 py-3 text-[11.5px] text-[#68707E]">{t.language.noResults}</li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
