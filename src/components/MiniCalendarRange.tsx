import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import type { DateRange } from '../types';
import {
  WEEKDAYS_SHORT_MON_FIRST,
  formatDateShortID,
  formatMonthLongID,
} from '../utils/formatters';

interface MiniCalendarRangeProps {
  dateRange: DateRange;
  minDate: string;
  maxDate: string;
  activeDates: Set<string>;
  onChange: (next: DateRange) => void;
  variant?: 'popover' | 'compact';
}

function toIso(year: number, month0: number, day: number): string {
  return `${year}-${String(month0 + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseIsoParts(iso: string): { year: number; month0: number; day: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { year: y || 2026, month0: (m || 1) - 1, day: d || 1 };
}

function addDaysIso(iso: string, delta: number): string {
  const { year, month0, day } = parseIsoParts(iso);
  const dt = new Date(Date.UTC(year, month0, day + delta));
  return toIso(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate());
}

export const MiniCalendarRange: React.FC<MiniCalendarRangeProps> = ({
  dateRange,
  minDate,
  maxDate,
  activeDates,
  onChange,
  variant = 'popover',
}) => {
  const endParts = parseIsoParts(dateRange.end || maxDate);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(endParts.year);
  const [viewMonth0, setViewMonth0] = useState(endParts.month0);
  const [draftStart, setDraftStart] = useState<string | null>(null);
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const p = parseIsoParts(dateRange.end || maxDate);
    setViewYear(p.year);
    setViewMonth0(p.month0);
  }, [dateRange.end, maxDate]);

  useEffect(() => {
    if (variant !== 'popover' || !open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setDraftStart(null);
        setHoverDate(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open, variant]);

  const monthOptions = useMemo(() => {
    const startP = parseIsoParts(minDate);
    const endP = parseIsoParts(maxDate);
    const list: { year: number; month0: number; label: string }[] = [];
    let y = startP.year;
    let m = startP.month0;
    while (y < endP.year || (y === endP.year && m <= endP.month0)) {
      list.push({ year: y, month0: m, label: formatMonthLongID(y, m) });
      m++;
      if (m > 11) {
        m = 0;
        y++;
      }
    }
    return list;
  }, [minDate, maxDate]);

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

  const handleDayClick = (iso: string) => {
    if (!draftStart) {
      setDraftStart(iso);
      setHoverDate(iso);
      return;
    }
    const start = draftStart <= iso ? draftStart : iso;
    const end = draftStart <= iso ? iso : draftStart;
    onChange({ start, end });
    setDraftStart(null);
    setHoverDate(null);
    if (variant === 'popover') setOpen(false);
  };

  const previewRange = useMemo(() => {
    if (draftStart) {
      const target = hoverDate ?? draftStart;
      return draftStart <= target
        ? { start: draftStart, end: target }
        : { start: target, end: draftStart };
    }
    return dateRange;
  }, [draftStart, hoverDate, dateRange]);

  const presets = useMemo(() => {
    const last7Start = addDaysIso(maxDate, -6) < minDate ? minDate : addDaysIso(maxDate, -6);
    const last30Start = addDaysIso(maxDate, -29) < minDate ? minDate : addDaysIso(maxDate, -29);
    return [
      { label: 'Semua Periode', start: minDate, end: maxDate },
      { label: '7 Hari Terakhir', start: last7Start, end: maxDate },
      { label: '30 Hari Terakhir', start: last30Start, end: maxDate },
      { label: 'Bulan Des', start: '2026-12-01', end: maxDate },
      { label: 'Bulan Puncak (Okt)', start: '2026-10-01', end: '2026-10-31' },
      { label: 'Q2 (Apr–Jun)', start: minDate, end: '2026-06-30' },
      { label: 'Q3 (Jul–Sep)', start: '2026-07-01', end: '2026-09-30' },
      { label: 'Q4 (Okt–Des)', start: '2026-10-01', end: maxDate },
    ];
  }, [minDate, maxDate]);

  const isCompact = variant === 'compact';

  const calendarGrid = (
    <div className="select-none">
      {/* Month Header */}
      <div className="flex items-center justify-between gap-1 mb-2">
        <button
          type="button"
          onClick={handlePrevMonth}
          aria-label="Bulan sebelumnya"
          className="p-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <select
          aria-label="Pilih bulan"
          value={`${viewYear}-${viewMonth0}`}
          onChange={(e) => {
            const [y, m] = e.target.value.split('-').map(Number);
            setViewYear(y);
            setViewMonth0(m);
          }}
          className={`bg-transparent font-semibold text-center rounded-md px-1.5 py-1 focus:outline-none cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800 ${
            isCompact ? 'text-xs text-zinc-800 dark:text-zinc-100' : 'text-sm text-zinc-900 dark:text-zinc-100'
          }`}
        >
          {!monthOptions.some((o) => o.year === viewYear && o.month0 === viewMonth0) && (
            <option value={`${viewYear}-${viewMonth0}`} className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100">
              {formatMonthLongID(viewYear, viewMonth0)}
            </option>
          )}
          {monthOptions.map((opt) => (
            <option
              key={`${opt.year}-${opt.month0}`}
              value={`${opt.year}-${opt.month0}`}
              className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100"
            >
              {opt.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleNextMonth}
          aria-label="Bulan berikutnya"
          className="p-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 transition-colors"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-0.5 mb-1">
        {WEEKDAYS_SHORT_MON_FIRST.map((wd) => (
          <div
            key={wd}
            className={`text-center font-medium ${
              isCompact ? 'text-[10px] text-zinc-400 py-0.5' : 'text-[11px] text-zinc-400 py-1'
            }`}
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Day Grid */}
      <div className="grid grid-cols-7 gap-0.5">
        {calendarCells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} className={isCompact ? 'h-6' : 'h-8'} />;
          const isStart = cell.iso === previewRange.start;
          const isEnd = cell.iso === previewRange.end;
          const inRange = cell.iso > previewRange.start && cell.iso < previewRange.end;
          const hasData = activeDates.has(cell.iso);
          const outOfBounds = cell.iso < minDate || cell.iso > maxDate;

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => handleDayClick(cell.iso)}
              onMouseEnter={() => {
                if (draftStart) setHoverDate(cell.iso);
              }}
              title={cell.iso}
              className={`relative flex flex-col items-center justify-center rounded-md tabular-nums transition-colors ${
                isCompact ? 'h-6 text-[11px]' : 'h-8 text-xs'
              } ${
                isStart || isEnd
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-semibold'
                  : inRange
                  ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100 rounded-none'
                  : outOfBounds
                  ? 'text-zinc-300 dark:text-zinc-600 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/50'
                  : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <span>{cell.day}</span>
              {hasData && (
                <span
                  className={`h-1 w-1 rounded-full ${
                    isStart || isEnd ? 'bg-[#B91C1C] dark:bg-[#B91C1C]' : 'bg-[#B91C1C]/70 dark:bg-rose-400/70'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Draft selection helper */}
      <div className="mt-2.5 pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-[11px]">
        <span className="text-zinc-500 dark:text-zinc-400 truncate">
          {draftStart
            ? `Mulai: ${formatDateShortID(draftStart)}`
            : `${formatDateShortID(dateRange.start)} – ${formatDateShortID(dateRange.end)}`}
        </span>
        {(dateRange.start !== minDate || dateRange.end !== maxDate || draftStart) && (
          <button
            type="button"
            onClick={() => {
              setDraftStart(null);
              setHoverDate(null);
              onChange({ start: minDate, end: maxDate });
            }}
            className="inline-flex items-center gap-1 text-[#B91C1C] dark:text-rose-400 hover:underline font-medium shrink-0 ml-2"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        )}
      </div>
    </div>
  );

  if (isCompact) {
    return (
      <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 p-2.5">
        <div className="flex items-center justify-between mb-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
            <CalendarIcon className="h-3.5 w-3.5 text-zinc-400" />
            Mini Kalender
          </span>
          <span className="text-[10px] text-zinc-400">Pilih 2 tgl</span>
        </div>
        {calendarGrid}
      </div>
    );
  }

  const isCustomRange = dateRange.start !== minDate || dateRange.end !== maxDate;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
          isCustomRange
            ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100'
            : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700'
        }`}
      >
        <CalendarIcon className="h-3.5 w-3.5 opacity-70 shrink-0" />
        <span className="whitespace-nowrap tabular-nums">
          {formatDateShortID(dateRange.start)} – {formatDateShortID(dateRange.end)}
        </span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 z-50 w-[330px] sm:w-[470px] rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-lg p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Quick Presets */}
            <div className="sm:w-40 sm:border-r border-zinc-200 dark:border-zinc-800 sm:pr-3 flex sm:flex-col flex-wrap gap-1">
              <div className="w-full text-[11px] font-medium text-zinc-400 mb-1">
                Rentang Cepat
              </div>
              {presets.map((p) => {
                const active = dateRange.start === p.start && dateRange.end === p.end;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setDraftStart(null);
                      setHoverDate(null);
                      onChange({ start: p.start, end: p.end });
                      setOpen(false);
                    }}
                    className={`text-left px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      active
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                        : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* Interactive Mini Calendar */}
            <div className="flex-1">{calendarGrid}</div>
          </div>
        </div>
      )}
    </div>
  );
};
