import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import rawSnapshot from './data/butcherData.json';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FilterBar } from './components/FilterBar';
import { LoginPage } from './components/LoginPage';
import { Sidebar } from './components/Sidebar';
import type { CustomerOption } from './components/CustomerFilter';
import { Analytics3DView } from './components/views/Analytics3DView';
import { CustomersView } from './components/views/CustomersView';
import { DataTableView } from './components/views/DataTableView';
import { InputRecordView } from './components/views/InputRecordView';
import { OverviewView } from './components/views/OverviewView';
import { SyncView, type DataSourceMode } from './components/views/SyncView';
import type {
  ButcherCategory,
  ButcherDataset,
  FilterState,
  NavSection,
  ThemeMode,
} from './types';
import {
  appendRecordToAppsScript,
  createLocalButcherRecord,
  datasetSignature,
  fetchDatasetFromAppsScript,
  loadSyncSettings,
  saveSyncSettings,
  type NewButcherRecordInput,
  type SyncSettings,
} from './utils/sheetsApi';

const SNAPSHOT_DATA = rawSnapshot as ButcherDataset;
const CUSTOM_DATASET_KEY = 'bw_custom_dataset_v1';
const DATA_MODE_KEY = 'bw_data_mode_v1';
const THEME_STORAGE_KEY = 'bw_theme_v2';

function loadInitialDataset(): { data: ButcherDataset; mode: DataSourceMode } {
  try {
    const raw = localStorage.getItem(CUSTOM_DATASET_KEY);
    if (!raw) return { data: SNAPSHOT_DATA, mode: 'snapshot' };
    const parsed = JSON.parse(raw) as ButcherDataset;
    if (Array.isArray(parsed.records) && parsed.records.length > 0) {
      const savedMode = localStorage.getItem(DATA_MODE_KEY);
      const mode: DataSourceMode = savedMode === 'live' ? 'live' : 'custom';
      return { data: parsed, mode };
    }
  } catch {
    // fallback to snapshot
  }
  return { data: SNAPSHOT_DATA, mode: 'snapshot' };
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

const DashboardShell: React.FC = () => {
  const { user } = useAuth();
  const initial = useMemo(loadInitialDataset, []);
  const [dataset, setDataset] = useState<ButcherDataset>(initial.data);
  const [dataSourceMode, setDataSourceMode] = useState<DataSourceMode>(initial.mode);

  const [syncSettings, setSyncSettings] = useState<SyncSettings>(loadSyncSettings);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const datasetRef = useRef<ButcherDataset>(dataset);
  datasetRef.current = dataset;
  const isSyncingRef = useRef(false);

  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [filters, setFilters] = useState<FilterState>(() => ({
    customers: [],
    categories: [],
    dateRange: {
      start: initial.data.meta.minDate,
      end: initial.data.meta.maxDate,
    },
  }));

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const handleApplyDataset = useCallback(
    (
      next: ButcherDataset,
      mode: DataSourceMode = 'custom',
      options?: { preserveDateFilter?: boolean }
    ) => {
      const prevMeta = datasetRef.current.meta;
      setDataset(next);
      setDataSourceMode(mode);
      localStorage.setItem(CUSTOM_DATASET_KEY, JSON.stringify(next));
      localStorage.setItem(DATA_MODE_KEY, mode);
      setFilters((prev) => {
        if (options?.preserveDateFilter) {
          const nextStart =
            prev.dateRange.start <= prevMeta.minDate ? next.meta.minDate : prev.dateRange.start;
          const nextEnd =
            prev.dateRange.end >= prevMeta.maxDate ? next.meta.maxDate : prev.dateRange.end;
          return {
            ...prev,
            dateRange: {
              start: nextStart,
              end: nextEnd < nextStart ? nextStart : nextEnd,
            },
          };
        }
        return {
          ...prev,
          dateRange: { start: next.meta.minDate, end: next.meta.maxDate },
        };
      });
    },
    []
  );

  const handleSyncFromSheet = useCallback(
    async (overrideUrl?: string, silent = false) => {
      const targetUrl = (overrideUrl ?? syncSettings.appsScriptUrl).trim();
      if (!targetUrl) {
        if (!silent) setSyncError('URL Web App Apps Script belum diisi.');
        return;
      }
      if (isSyncingRef.current) return;
      isSyncingRef.current = true;
      if (!silent) {
        setIsSyncing(true);
        setSyncError(null);
        setSyncNotice(null);
      }
      try {
        const current = datasetRef.current;
        const fetched = await fetchDatasetFromAppsScript(targetUrl, current.meta);
        const changed = datasetSignature(fetched) !== datasetSignature(current);
        if (changed) {
          handleApplyDataset(fetched, 'live', { preserveDateFilter: silent });
          setSyncNotice(
            `Data terbaru disinkronkan: ${fetched.meta.totalRecords.toLocaleString('id-ID')} baris dari Google Sheet.`
          );
        } else if (!silent) {
          setDataSourceMode('live');
          localStorage.setItem(DATA_MODE_KEY, 'live');
          setSyncNotice(
            `Data sudah paling baru (${fetched.meta.totalRecords.toLocaleString('id-ID')} baris).`
          );
        }
      } catch (err) {
        if (!silent) {
          setSyncError(err instanceof Error ? err.message : 'Gagal sinkronisasi dengan Google Sheet.');
        }
      } finally {
        isSyncingRef.current = false;
        if (!silent) setIsSyncing(false);
      }
    },
    [syncSettings.appsScriptUrl, handleApplyDataset]
  );

  // Real-time auto-sync: immediate, every 30s while visible, and on tab focus
  useEffect(() => {
    const url = syncSettings.appsScriptUrl.trim();
    if (!user || !syncSettings.autoSync || !url) return;

    void handleSyncFromSheet(url, true);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void handleSyncFromSheet(url, true);
      }
    }, 30_000);

    const handleResume = () => {
      if (document.visibilityState === 'visible') {
        void handleSyncFromSheet(url, true);
      }
    };

    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', handleResume);
    };
  }, [user, syncSettings.autoSync, syncSettings.appsScriptUrl, handleSyncFromSheet]);

  const handleUpdateSyncSettings = (next: SyncSettings) => {
    setSyncSettings(next);
    saveSyncSettings(next);
    setSyncError(null);
  };

  const handleAddRecord = async (
    input: NewButcherRecordInput
  ): Promise<{ ok: boolean; message?: string; error?: string }> => {
    const url = syncSettings.appsScriptUrl.trim();
    if (url) {
      try {
        const remoteRes = await appendRecordToAppsScript(url, input);
        // Pull fresh data from sheet so IDs and values match sheet 100%
        try {
          const refreshed = await fetchDatasetFromAppsScript(url, dataset.meta);
          handleApplyDataset(refreshed, 'live');
        } catch {
          // Fallback: also append locally if immediate refresh fails
          const localRec = createLocalButcherRecord(input, dataset.records.length + 1);
          const nextRecords = [...dataset.records, localRec];
          const minDate = localRec.date < dataset.meta.minDate ? localRec.date : dataset.meta.minDate;
          const maxDate = localRec.date > dataset.meta.maxDate ? localRec.date : dataset.meta.maxDate;
          handleApplyDataset(
            {
              meta: {
                ...dataset.meta,
                syncedAt: new Date().toISOString(),
                totalRecords: nextRecords.length,
                totalKg: Math.round((dataset.meta.totalKg + localRec.totalKg) * 100) / 100,
                minDate,
                maxDate,
              },
              records: nextRecords,
            },
            'live'
          );
        }
        return { ok: true, message: remoteRes.message };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Gagal mengirim data ke Google Sheet.',
        };
      }
    }

    // Local fallback mode when Apps Script URL is not yet configured
    const localRec = createLocalButcherRecord(input, dataset.records.length + 1);
    const nextRecords = [...dataset.records, localRec];
    const minDate = localRec.date < dataset.meta.minDate ? localRec.date : dataset.meta.minDate;
    const maxDate = localRec.date > dataset.meta.maxDate ? localRec.date : dataset.meta.maxDate;
    handleApplyDataset(
      {
        meta: {
          ...dataset.meta,
          syncedAt: new Date().toISOString(),
          totalRecords: nextRecords.length,
          totalKg: Math.round((dataset.meta.totalKg + localRec.totalKg) * 100) / 100,
          minDate,
          maxDate,
        },
        records: nextRecords,
      },
      'custom'
    );
    return {
      ok: true,
      message: `Data "${localRec.itemName}" (${localRec.totalKg} kg) ditambahkan ke dashboard lokal.`,
    };
  };

  const handleResetSnapshot = () => {
    localStorage.removeItem(CUSTOM_DATASET_KEY);
    localStorage.removeItem(DATA_MODE_KEY);
    setDataset(SNAPSHOT_DATA);
    setDataSourceMode('snapshot');
    setSyncError(null);
    setSyncNotice('Data dikembalikan ke snapshot Google Sheet awal.');
    setFilters({
      customers: [],
      categories: [],
      dateRange: { start: SNAPSHOT_DATA.meta.minDate, end: SNAPSHOT_DATA.meta.maxDate },
    });
  };

  const { activeDates, customerOptions } = useMemo(() => {
    const dates = new Set<string>();
    const custMap = new Map<string, { name: string; totalKg: number; count: number }>();

    for (const r of dataset.records) {
      dates.add(r.date);
      const prev = custMap.get(r.customer);
      if (!prev) {
        custMap.set(r.customer, { name: r.customer, totalKg: r.totalKg, count: 1 });
      } else {
        prev.totalKg += r.totalKg;
        prev.count += 1;
      }
    }

    const opts: CustomerOption[] = [...custMap.values()].sort((a, b) => b.totalKg - a.totalKg);
    return {
      activeDates: dates,
      customerOptions: opts,
    };
  }, [dataset.records]);

  const { scopedRecords, filteredRecords } = useMemo(() => {
    const custSet = filters.customers.length > 0 ? new Set(filters.customers) : null;
    const catSet = filters.categories.length > 0 ? new Set(filters.categories) : null;
    const { start, end } = filters.dateRange;

    const scoped: ButcherDataset['records'] = [];
    const filtered: ButcherDataset['records'] = [];

    for (const r of dataset.records) {
      if (custSet && !custSet.has(r.customer)) continue;
      if (catSet && !catSet.has(r.category)) continue;
      scoped.push(r);
      if (r.date >= start && r.date <= end) {
        filtered.push(r);
      }
    }

    return { scopedRecords: scoped, filteredRecords: filtered };
  }, [dataset.records, filters]);

  const handleToggleCategory = (cat: ButcherCategory) => {
    setFilters((prev) => {
      const exists = prev.categories.includes(cat);
      return {
        ...prev,
        categories: exists
          ? prev.categories.filter((c) => c !== cat)
          : [...prev.categories, cat],
      };
    });
  };

  const handleSelectSingleCustomer = (customer: string) => {
    setFilters((prev) => {
      const alreadyOnly = prev.customers.length === 1 && prev.customers[0] === customer;
      return {
        ...prev,
        customers: alreadyOnly ? [] : [customer],
      };
    });
  };

  const handleResetAllFilters = () => {
    setFilters({
      customers: [],
      categories: [],
      dateRange: {
        start: dataset.meta.minDate,
        end: dataset.meta.maxDate,
      },
    });
  };

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen flex bg-[#F7F7F8] dark:bg-[#111315] text-zinc-900 dark:text-zinc-100 transition-colors">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        dateRange={filters.dateRange}
        minDate={dataset.meta.minDate}
        maxDate={dataset.meta.maxDate}
        activeDates={activeDates}
        onChangeDateRange={(dateRange) => setFilters((prev) => ({ ...prev, dateRange }))}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <FilterBar
          activeSection={activeSection}
          filters={filters}
          minDate={dataset.meta.minDate}
          maxDate={dataset.meta.maxDate}
          activeDates={activeDates}
          customerOptions={customerOptions}
          filteredCount={filteredRecords.length}
          totalCount={dataset.records.length}
          onUpdateFilters={setFilters}
          onResetAll={handleResetAllFilters}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          hasAppsScriptUrl={Boolean(syncSettings.appsScriptUrl.trim())}
          isSyncing={isSyncing}
          onQuickSync={() => void handleSyncFromSheet()}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {activeSection === 'overview' && (
            <OverviewView
              records={filteredRecords}
              scopedRecords={scopedRecords}
              referenceEndDate={filters.dateRange.end}
              activeCategories={filters.categories}
              theme={theme}
              onToggleCategory={handleToggleCategory}
              onSelectCustomer={handleSelectSingleCustomer}
            />
          )}

          {activeSection === 'analytics3d' && (
            <Analytics3DView
              records={filteredRecords}
              theme={theme}
              onToggleCategory={handleToggleCategory}
            />
          )}

          {activeSection === 'customers' && (
            <CustomersView
              records={filteredRecords}
              onFilterToCustomer={(customer) => {
                setFilters((prev) => ({ ...prev, customers: [customer] }));
                setActiveSection('overview');
              }}
            />
          )}

          {activeSection === 'table' && <DataTableView records={filteredRecords} />}

          {activeSection === 'input' && (
            <InputRecordView
              dataset={dataset}
              hasAppsScript={Boolean(syncSettings.appsScriptUrl.trim())}
              onAddRecord={handleAddRecord}
              onGoToSync={() => setActiveSection('sync')}
            />
          )}

          {activeSection === 'sync' && (
            <SyncView
              dataset={dataset}
              dataSourceMode={dataSourceMode}
              syncSettings={syncSettings}
              isSyncing={isSyncing}
              syncError={syncError}
              syncNotice={syncNotice}
              onUpdateSyncSettings={handleUpdateSyncSettings}
              onSyncFromSheet={handleSyncFromSheet}
              onApplyDataset={handleApplyDataset}
              onResetSnapshot={handleResetSnapshot}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export function App() {
  return (
    <AuthProvider>
      <DashboardShell />
    </AuthProvider>
  );
}

export default App;
