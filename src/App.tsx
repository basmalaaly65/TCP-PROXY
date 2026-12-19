import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  SlidersHorizontal,
  Cpu,
  CheckSquare,
  FileCode2,
  FileText,
  Presentation,
  Pause,
  Play,
  Send,
  Menu,
  X,
} from 'lucide-react';
import type { NavTab, ProxySnapshot, TrafficResult } from './types';
import { formatUptime } from './utils/format';
import { OverviewView } from './components/OverviewView';
import { TrafficView } from './components/TrafficView';
import { AlgorithmsView } from './components/AlgorithmsView';
import { TestsView } from './components/TestsView';
import { CodeExplorerView } from './components/CodeExplorerView';
import { ReportView } from './components/ReportView';
import { PresentationView } from './components/PresentationView';

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Activity }[] = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'traffic', label: 'Traffic & Faults', icon: SlidersHorizontal },
  { id: 'algorithms', label: 'Algorithms', icon: Cpu },
  { id: 'tests', label: 'Tests & Verify', icon: CheckSquare },
  { id: 'code', label: 'Code & Viva', icon: FileCode2 },
  { id: 'report', label: 'Report', icon: FileText },
  { id: 'presentation', label: 'Presentation', icon: Presentation },
];

const VIEW_TITLES: Record<NavTab, string> = {
  overview: 'Overview',
  traffic: 'Traffic & Faults',
  algorithms: 'Algorithms',
  tests: 'Tests & Verification',
  code: 'Code & Viva Guide',
  report: 'Technical Report',
  presentation: 'Presentation Deck',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [snapshot, setSnapshot] = useState<ProxySnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const fetchSnapshot = useCallback(async () => {
    try {
      const r = await fetch('/api/proxy/snapshot', { cache: 'no-store' });
      const data = await r.json();
      if (!r.ok) {
        setError(data?.error || 'Unable to reach C proxy admin port.');
        return;
      }
      setSnapshot(data as ProxySnapshot);
      setError(null);
    } catch {
      setError('Connection to local proxy bridge failed.');
    }
  }, []);

  useEffect(() => {
    void fetchSnapshot();
    const timer = setInterval(() => {
      void fetchSnapshot();
    }, 1200);
    return () => clearInterval(timer);
  }, [fetchSnapshot]);

  const handleConfigChange = async (patch: Record<string, unknown>) => {
    await fetch('/api/proxy/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    await fetchSnapshot();
  };

  const handleBackendChange = async (patch: Record<string, unknown>) => {
    await fetch('/api/proxy/backend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    await fetchSnapshot();
  };

  const handleRunTraffic = async (
    mode: 'burst' | 'spike' | 'slow_reader' | 'failover',
    count = 24,
    concurrency = 6,
    payloadBytes = 8192
  ): Promise<TrafficResult | null> => {
    setBusyAction(mode);
    try {
      const r = await fetch('/api/proxy/traffic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, count, concurrency, payload_bytes: payloadBytes }),
      });
      const data = (await r.json()) as TrafficResult;
      await fetchSnapshot();
      return data;
    } finally {
      setBusyAction(null);
    }
  };

  const continuousOn = snapshot?.process?.continuous_traffic ?? false;

  return (
    <div className="min-h-screen bg-canvas text-ink flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-ink/30 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Navigation Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-60 bg-surface border-r border-line flex flex-col justify-between transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="h-16 px-5 border-b border-line flex items-center justify-between">
            <div>
              <div className="text-base font-bold tracking-tight text-ink whitespace-nowrap">
                TraceGate
              </div>
              <div className="text-[11px] text-ink-muted whitespace-nowrap">
                Project 31 · C11 epoll
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 text-ink-secondary hover:text-ink cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-accent-soft text-accent font-semibold'
                      : 'text-ink-secondary hover:bg-canvas hover:text-ink font-medium'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quiet footer runtime metadata (real C process facts) */}
        <div className="p-4 border-t border-line text-xs text-ink-muted space-y-1.5 font-mono tabular-nums">
          <div className="flex items-center justify-between">
            <span className="font-sans">C Proxy</span>
            <span className={snapshot?.process?.running ? 'text-nominal font-medium font-sans' : 'text-fault font-medium font-sans'}>
              {snapshot?.process?.running ? `PID ${snapshot.process.pid}` : 'Stopped'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-sans">Listen</span>
            <span className="text-ink-secondary">{snapshot?.listen ?? '127.0.0.1:8080'}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-sans">Uptime</span>
            <span className="text-ink-secondary">{snapshot ? formatUptime(snapshot.uptime_s) : '—'}</span>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-surface/95 backdrop-blur border-b border-line px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-ink-secondary hover:text-ink cursor-pointer shrink-0"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-ink-muted hidden sm:inline whitespace-nowrap">TCP Proxy</span>
              <span className="text-line-strong hidden sm:inline">/</span>
              <h1 className="font-semibold text-ink whitespace-nowrap truncate">
                {VIEW_TITLES[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => void handleConfigChange({ continuous_traffic: !continuousOn })}
              disabled={!snapshot}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink bg-surface-muted hover:bg-line rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {continuousOn ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{continuousOn ? 'Pause Load' : 'Resume Load'}</span>
            </button>

            <button
              onClick={() => void handleRunTraffic('burst', 28, 6, 4096)}
              disabled={!snapshot || busyAction !== null}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-accent hover:bg-accent-hover rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{busyAction === 'burst' ? 'Sending...' : 'Send Burst'}</span>
            </button>
          </div>
        </header>

        {/* Main Scroll Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          {error && activeTab !== 'report' && activeTab !== 'presentation' && (
            <div className="mb-5 bg-red-50 border border-red-200 text-fault text-xs px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {activeTab === 'report' ? (
            <ReportView />
          ) : activeTab === 'presentation' ? (
            <PresentationView />
          ) : !snapshot && !error ? (
            <div className="bg-surface border border-line rounded-lg p-12 text-center text-sm text-ink-muted">
              Starting compiled C11 TCP proxy and connecting to admin telemetry...
            </div>
          ) : snapshot ? (
            <>
              {activeTab === 'overview' && (
                <OverviewView
                  snapshot={snapshot}
                  onResetStats={() => handleConfigChange({ reset: true })}
                  onQuickTraffic={async (mode) => {
                    await handleRunTraffic(mode, 28, 6, 4096);
                  }}
                  busyAction={busyAction}
                />
              )}
              {activeTab === 'traffic' && (
                <TrafficView
                  snapshot={snapshot}
                  onConfigChange={handleConfigChange}
                  onBackendChange={handleBackendChange}
                  onRunTraffic={handleRunTraffic}
                  busyAction={busyAction}
                />
              )}
              {activeTab === 'algorithms' && <AlgorithmsView snapshot={snapshot} />}
              {activeTab === 'tests' && <TestsView />}
              {activeTab === 'code' && <CodeExplorerView />}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}
