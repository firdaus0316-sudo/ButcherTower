import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { WEEKDAYS_SHORT_MON_FIRST, formatDateShortID } from '../utils/formatters';

interface SingleDatePickerProps {
  id?: string;
  value: string; // YYYY-MM-DD
  onChange: (nextIso: string) => void;
}

const MONTHS_LONG_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayIso(): string {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoParts(iso: string): { year: number; month0: number; day: number } {
  const m = String(iso || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) {
    const now = new Date();
    return { year: now.getFullYear(), month0: now.getMonth(), day: now.getDate() };
  }
  return {
    year: Number(m[1]),
    month0: Number(m[2]) - 1,
    day: Number(m[3]),
  };
}

function toIso(year: number, month0: number, day: number): string {
  return `${year}-${String(month0 + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatDisplayWithWeekday(iso: string): string {
  const { year, month0, day } = parseIsoParts(iso);
  const dt = new Date(Date.UTC(year, month0, day));
  const monFirstIdx = (dt.getUTCDay() + 6) % 7;
  const weekday = WEEKDAYS_SHORT_MON_FIRST[monFirstIdx];
  return `${weekday}, ${formatDateShortID(iso)}`;
}

export const SingleDatePicker: React.FC<SingleDatePickerProps> = ({
  id,
  value,
  onChange,
}) => {
  const selectedParts = parseIsoParts(value);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(selectedParts.year);
  const [viewMonth0, setViewMonth0] = useState(selectedParts.month0);
  const containerRef = useRef<HTMLDivElement>(null);

  const todayIso = useMemo(getTodayIso, []);
  const yesterdayIso = useMemo(getYesterdayIso, []);

  useEffect(() => {
    const p = parseIsoParts(value);
    setViewYear(p.year);
    setViewMonth0(p.month0);
  }, [value]);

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

  const yearOptions = useMemo(() => {
    const baseYear = new Date().getFullYear();
    const list: number[] = [];
    for (let y = baseYear - 2; y <= baseYear + 2; y++) {
      list.push(y);
    }
    if (!list.includes(viewYear)) list.push(viewYear);
    return list.sort((a, b) => a - b);
  }, [viewYear]);

  const calendarCells = useMemo(() => {
    const firstDayUtc = new Date(Date.UTC(viewYear, viewMonth0, 1));
    const startOffset = (firstDayUtc.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth0 + 1, 0)).getUTCDate();
    const cells: ({ iso: string; day: number } | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ iso: toIso(viewYear, viewMonth0, d), day: d });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewYear, viewMonth0]);

  const handlePrevMonth = () => {
    if (viewMonth0 === 0) {
      setViewYear((y) => y - 1);
      setViewMonth0(11);
    } else {
      setViewMonth0((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth0 === 11) {
      setViewYear((y) => y + 1);
      setViewMonth0(0);
    } else {
      setViewMonth0((m) => m + 1);
    }
  };

  const handlePick = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="w-full rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 flex items-center justify-between gap-2 transition-colors focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
      >
        <span className="font-medium tabular-nums truncate">
          {formatDisplayWithWeekday(value)}
        </span>
        <CalendarIcon className="h-4 w-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Pilih tanggal"
          className="absolute left-0 mt-2 z-50 w-[290px] rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-lg p-3.5 select-none"
        >
          {/* Month / Year Navigation Header */}
          <div className="flex items-center justify-between gap-1 mb-2.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Bulan sebelumnya"
              className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1">
              <select
                aria-label="Pilih bulan"
                value={viewMonth0}
                onChange={(e) => setViewMonth0(Number(e.target.value))}
                className="bg-transparent text-xs font-semibold text-zinc-900 dark:text-zinc-100 rounded-md px-1.5 py-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 focus:outline-none cursor-pointer"
              >
                {MONTHS_LONG_ID.map((label, idx) => (
                  <option
                    key={label}
                    value={idx}
                    className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100"
                  >
                    {label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Pilih tahun"
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="bg-transparent text-xs font-semibold text-zinc-900 dark:text-zinc-100 rounded-md px-1.5 py-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 focus:outline-none cursor-pointer tabular-nums"
              >
                {yearOptions.map((y) => (
                  <option
                    key={y}
                    value={y}
                    className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100"
                  >
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Bulan berikutnya"
              className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-0.5 mb-1">
            {WEEKDAYS_SHORT_MON_FIRST.map((wd) => (
              <div
                key={wd}
                className="text-center text-[11px] font-medium text-zinc-400 py-1"
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Day Grid */}
          <div className="grid grid-cols-7 gap-0.5">
            {calendarCells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} className="h-8" />;
              const isSelected = cell.iso === value;
              const isToday = cell.iso === todayIso;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => handlePick(cell.iso)}
                  title={formatDisplayWithWeekday(cell.iso)}
                  className={`h-8 rounded-md text-xs tabular-nums flex items-center justify-center transition-colors ${
                    isSelected
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-semibold'
                      : isToday
                      ? 'ring-1 ring-[#B91C1C]/70 text-zinc-900 dark:text-zinc-100 font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Quick Shortcuts Footer */}
          <div className="mt-3 pt-2.5 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
            <span className="text-[11px] text-zinc-400 truncate tabular-nums">
              {formatDateShortID(value)}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handlePick(yesterdayIso)}
                className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                  value === yesterdayIso
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                }`}
              >
                Kemarin
              </button>
              <button
                type="button"
                onClick={() => handlePick(todayIso)}
                className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                  value === todayIso
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                }`}
              >
                Hari Ini
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
