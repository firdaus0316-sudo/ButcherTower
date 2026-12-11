import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, Users, X } from 'lucide-react';
import { formatInt, formatKg } from '../utils/formatters';

export interface CustomerOption {
  name: string;
  totalKg: number;
  count: number;
}

interface CustomerFilterProps {
  options: CustomerOption[];
  selected: string[];
  onChange: (next: string[]) => void;
}

export const CustomerFilter: React.FC<CustomerFilterProps> = ({
  options,
  selected,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.name.toLowerCase().includes(q));
  }, [options, query]);

  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const toggleCustomer = (name: string) => {
    if (selectedSet.has(name)) {
      onChange(selected.filter((c) => c !== name));
    } else {
      onChange([...selected, name]);
    }
  };

  const buttonLabel =
    selected.length === 0
      ? `Semua Customer (${options.length})`
      : selected.length === 1
      ? selected[0]
      : `${selected.length} Customer dipilih`;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors max-w-[260px] ${
          selected.length > 0
            ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100'
            : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700'
        }`}
      >
        <Users className="h-3.5 w-3.5 opacity-70 shrink-0" />
        <span className="truncate">{buttonLabel}</span>
        {selected.length > 0 ? (
          <span
            role="button"
            tabIndex={0}
            aria-label="Hapus filter customer"
            onClick={(e) => {
              e.stopPropagation();
              onChange([]);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.stopPropagation();
                onChange([]);
              }
            }}
            className="ml-0.5 rounded p-0.5 hover:bg-white/15 dark:hover:bg-black/10"
          >
            <X className="h-3.5 w-3.5" />
          </span>
        ) : (
          <ChevronDown className="h-3.5 w-3.5 opacity-50 shrink-0" />
        )}
      </button>

      {open && (
        <div className="absolute left-0 sm:right-0 sm:left-auto mt-2 z-50 w-80 sm:w-96 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-lg overflow-hidden">
          {/* Search Header */}
          <div className="p-3 border-b border-zinc-200 dark:border-zinc-800 space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama customer..."
                autoFocus
                className="w-full rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 pl-8 pr-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
              />
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <span className="text-zinc-500 dark:text-zinc-400">
                {filteredOptions.length} dari {options.length} customer
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onChange(filteredOptions.map((o) => o.name))}
                  className="font-medium text-zinc-700 dark:text-zinc-200 hover:underline"
                >
                  Pilih Terlihat
                </button>
                <button
                  type="button"
                  onClick={() => onChange([])}
                  className="font-medium text-[#B91C1C] dark:text-rose-400 hover:underline"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

          {/* Customer List */}
          <div className="max-h-72 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/70">
            {filteredOptions.length === 0 ? (
              <div className="py-8 text-center text-xs text-zinc-400">
                Customer tidak ditemukan.
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = selectedSet.has(opt.name);
                return (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => toggleCustomer(opt.name)}
                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-zinc-100 dark:bg-zinc-800/80'
                        : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`h-4 w-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-zinc-100 dark:border-zinc-100 dark:text-zinc-900'
                            : 'border-zinc-300 dark:border-zinc-600'
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                          {opt.name}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                          {formatInt(opt.count)} pekerjaan
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 shrink-0 tabular-nums">
                      {formatKg(opt.totalKg, 1)} kg
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
