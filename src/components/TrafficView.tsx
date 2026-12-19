import { useEffect, useState } from 'react';
import { Play, RefreshCw, Power, Zap, Activity, ShieldAlert } from 'lucide-react';
import type { ProxySnapshot, TrafficResult } from '../types';
import { formatBytes, formatLatencyUs, cbStateColor, cbStateLabel } from '../utils/format';

interface TrafficViewProps {
  snapshot: ProxySnapshot;
  onConfigChange: (patch: Record<string, unknown>) => Promise<void>;
  onBackendChange: (patch: Record<string, unknown>) => Promise<void>;
  onRunTraffic: (mode: 'burst' | 'spike' | 'slow_reader' | 'failover', count?: number, concurrency?: number, payloadBytes?: number) => Promise<TrafficResult | null>;
  busyAction: string | null;
}

export function TrafficView({
  snapshot,
  onConfigChange,
  onBackendChange,
  onRunTraffic,
  busyAction,
}: TrafficViewProps) {
  const [burstCount, setBurstCount] = useState(32);
  const [concurrency, setConcurrency] = useState(6);
  const [payloadKB, setPayloadKB] = useState(8);
  const [lastResult, setLastResult] = useState<TrafficResult | null>(null);
  const [promText, setPromText] = useState<string>('');
  const [loadingProm, setLoadingProm] = useState(false);

  const loadPrometheus = async () => {
    setLoadingProm(true);
    try {
      const r = await fetch('/api/proxy/metrics');
      setPromText(await r.text());
    } finally {
      setLoadingProm(false);
    }
  };

  useEffect(() => {
    void loadPrometheus();
  }, []);

  const trigger = async (mode: 'burst' | 'spike' | 'slow_reader' | 'failover') => {
    const res = await onRunTraffic(mode, burstCount, concurrency, payloadKB * 1024);
    if (res) {
      setLastResult(res);
      void loadPrometheus();
    }
  };

  return (
    <div className="space-y-6">
      {/* Runtime Proxy Controls */}
      <section className="bg-surface border border-line rounded-lg p-5">
        <div className="pb-4 border-b border-line">
          <h2 className="text-sm font-semibold text-ink">Runtime Proxy Configuration</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Sent directly to the running C11 proxy admin endpoint (<span className="font-mono">POST http://{snapshot.admin}/api/config</span>)
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-5">
          {/* Load Balancing Policy */}
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-2">
              Load-Balancing Policy
            </label>
            <div className="flex items-center gap-1 p-1 bg-surface-muted rounded-md">
              {(
                [
                  ['p2c_ewma', 'P2C-EWMA'],
                  ['least_conn', 'Least Conn'],
                  ['round_robin', 'Round Robin'],
                ] as const
              ).map(([policy, label]) => (
                <button
                  key={policy}
                  onClick={() => void onConfigChange({ policy })}
                  className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    snapshot.policy === policy ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-xs text-ink-muted mt-2">
              Switch policies live and run a latency spike to compare p99 tail latency.
            </p>
          </div>

          {/* Data Plane Relay Path */}
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-2">
              Data-Plane Relay Mode
            </label>
            <div className="flex items-center gap-1 p-1 bg-surface-muted rounded-md">
              <button
                onClick={() => void onConfigChange({ zero_copy: false })}
                className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  !snapshot.zero_copy_enabled ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Ring Buffer
              </button>
              <button
                onClick={() => void onConfigChange({ zero_copy: true })}
                className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  snapshot.zero_copy_enabled ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                splice() Zero-Copy
              </button>
            </div>
            <p className="text-xs text-ink-muted mt-2 tabular-nums">
              Zero-copy bytes: {formatBytes(snapshot.totals.zero_copy_bytes)} · Fallbacks: {snapshot.totals.zero_copy_fallbacks}
            </p>
          </div>

          {/* Token Bucket Rate Limiter */}
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-2">
              Global Token Bucket Limit
            </label>
            <div className="flex items-center gap-1 p-1 bg-surface-muted rounded-md">
              {(
                [
                  [0, 'Unlimited'],
                  [65536, '64 KiB/s'],
                  [262144, '256 KiB/s'],
                ] as const
              ).map(([bps, label]) => (
                <button
                  key={bps}
                  onClick={() => void onConfigChange({ rate_limit_bps: bps })}
                  className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    snapshot.rate_limit_bps === bps ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-xs text-ink-muted mt-2 tabular-nums">
              Throttled hits: {snapshot.throttled_hits} · Delayed: {formatBytes(snapshot.throttled_bytes)}
            </p>
          </div>
        </div>
      </section>

      {/* Real TCP Load & Fault Scenarios */}
      <section className="bg-surface border border-line rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-line">
          <div>
            <h2 className="text-sm font-semibold text-ink">Live TCP Workload & Fault Scenarios</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Opens real loopback TCP sockets through <span className="font-mono">{snapshot.listen}</span> into the C11 binary
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-ink-secondary">
            <label className="flex items-center gap-2">
              <span>Requests</span>
              <input
                type="number"
                min={1}
                max={200}
                value={burstCount}
                onChange={(e) => setBurstCount(Math.max(1, Math.min(200, Number(e.target.value) || 1)))}
                className="w-16 px-2 py-1 border border-line-strong rounded font-mono tabular-nums text-ink bg-surface"
              />
            </label>
            <label className="flex items-center gap-2">
              <span>Concurrency</span>
              <input
                type="number"
                min={1}
                max={32}
                value={concurrency}
                onChange={(e) => setConcurrency(Math.max(1, Math.min(32, Number(e.target.value) || 1)))}
                className="w-14 px-2 py-1 border border-line-strong rounded font-mono tabular-nums text-ink bg-surface"
              />
            </label>
            <label className="flex items-center gap-2">
              <span>Payload (KiB)</span>
              <input
                type="number"
                min={1}
                max={128}
                value={payloadKB}
                onChange={(e) => setPayloadKB(Math.max(1, Math.min(128, Number(e.target.value) || 1)))}
                className="w-16 px-2 py-1 border border-line-strong rounded font-mono tabular-nums text-ink bg-surface"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 pt-4">
          <button
            onClick={() => void trigger('burst')}
            disabled={busyAction !== null}
            className="flex items-start gap-3 p-3.5 text-left border border-line rounded-md hover:border-accent hover:bg-accent-soft transition-colors cursor-pointer disabled:opacity-50"
          >
            <Play className="w-4 h-4 text-accent mt-0.5 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-ink">Run Normal Burst</div>
              <div className="text-xs text-ink-muted mt-0.5">Concurrent echo traffic with SHUT_WR half-close</div>
            </div>
          </button>

          <button
            onClick={() => void trigger('spike')}
            disabled={busyAction !== null}
            className="flex items-start gap-3 p-3.5 text-left border border-line rounded-md hover:border-amber-500 hover:bg-amber-50/50 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Zap className="w-4 h-4 text-warn mt-0.5 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-ink">Inject Latency Spike</div>
              <div className="text-xs text-ink-muted mt-0.5">Adds 140ms to gamma to trigger CUSUM & P2C</div>
            </div>
          </button>

          <button
            onClick={() => void trigger('slow_reader')}
            disabled={busyAction !== null}
            className="flex items-start gap-3 p-3.5 text-left border border-line rounded-md hover:border-teal-600 hover:bg-teal-50/40 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Activity className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-ink">Slow-Reader Backpressure</div>
              <div className="text-xs text-ink-muted mt-0.5">Streams 192 KiB with paused reads to fill ringbuf</div>
            </div>
          </button>

          <button
            onClick={() => void trigger('failover')}
            disabled={busyAction !== null}
            className="flex items-start gap-3 p-3.5 text-left border border-line rounded-md hover:border-red-500 hover:bg-red-50/50 transition-colors cursor-pointer disabled:opacity-50"
          >
            <ShieldAlert className="w-4 h-4 text-fault mt-0.5 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-ink">Trip Circuit Breaker</div>
              <div className="text-xs text-ink-muted mt-0.5">Drops beta TCP listener briefly to verify failover</div>
            </div>
          </button>
        </div>

        {lastResult && (
          <div className="mt-4 pt-4 border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
            <div className="text-ink">
              Last run ({lastResult.mode}): <strong>{lastResult.completed}</strong> ok ·{' '}
              <span className={lastResult.failed > 0 ? 'text-fault' : 'text-ink-muted'}>{lastResult.failed} failed</span> ·{' '}
              {formatBytes(lastResult.totalBytes)} in {lastResult.elapsedMs}ms · p50 {lastResult.p50Ms}ms · p99 {lastResult.p99Ms}ms
            </div>
            {lastResult.note && <div className="font-sans text-ink-muted">{lastResult.note}</div>}
          </div>
        )}
      </section>

      {/* Per-backend Chaos & Health Controls */}
      <section className="bg-surface border border-line rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-line">
          <h2 className="text-sm font-semibold text-ink">Backend Fault Injection & Health</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Adjust real upstream socket delays or shut down a listener to verify automatic failover and Circuit Breaker recovery.
          </p>
        </div>
        <div className="divide-y divide-line">
          {snapshot.backends.map((bk) => (
            <div key={bk.index} className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="min-w-[180px]">
                <div className="font-mono text-sm font-medium text-ink">
                  {bk.name}
                  <span className="text-xs text-ink-muted ml-2">{bk.host}:{bk.port}</span>
                </div>
                <div className="text-xs mt-1 flex items-center gap-2 text-ink-secondary tabular-nums">
                  <span className={bk.listener_up ? 'text-nominal font-medium' : 'text-fault font-medium'}>
                    Socket {bk.listener_up ? 'Up' : 'Down'}
                  </span>
                  <span>·</span>
                  <span className={cbStateColor(bk.cb_state)}>CB {cbStateLabel(bk.cb_state)}</span>
                  <span>·</span>
                  <span>EWMA {formatLatencyUs(bk.ewma_rtt_us)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-3 text-xs text-ink-secondary">
                  <span className="whitespace-nowrap">Delay</span>
                  <input
                    type="range"
                    min={0}
                    max={250}
                    step={5}
                    value={bk.delay_ms}
                    onChange={(e) => void onBackendChange({ index: bk.index, delay_ms: Number(e.target.value) })}
                    className="w-36 accent-teal-700 cursor-pointer"
                  />
                  <span className="font-mono tabular-nums w-12 text-right text-ink">{bk.delay_ms}ms</span>
                </label>

                <button
                  onClick={() => void onBackendChange({ index: bk.index, listener_up: !bk.listener_up })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    bk.listener_up
                      ? 'border-line text-ink hover:border-red-400 hover:text-fault'
                      : 'border-emerald-600 text-nominal bg-emerald-50/50 hover:bg-emerald-50'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  {bk.listener_up ? 'Drop Socket' : 'Start Socket'}
                </button>

                <button
                  onClick={() => void onBackendChange({ index: bk.index, enabled: !bk.enabled })}
                  className="px-3 py-1.5 text-xs font-medium rounded-md bg-surface-muted hover:bg-line text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {bk.enabled ? 'Drain' : 'Enable'}
                </button>

                <button
                  onClick={() => void onBackendChange({ index: bk.index, reset_cb: true })}
                  className="px-3 py-1.5 text-xs font-medium rounded-md bg-surface-muted hover:bg-line text-ink-secondary hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Reset CB
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Raw Prometheus /metrics preview */}
      <section className="bg-surface border border-line rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">Prometheus Exposition Output</h2>
            <p className="text-xs text-ink-muted mt-0.5 font-mono">GET http://{snapshot.admin}/metrics</p>
          </div>
          <button
            onClick={() => void loadPrometheus()}
            disabled={loadingProm}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink bg-surface-muted hover:bg-line rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingProm ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
        <pre className="p-4 text-xs font-mono leading-relaxed text-ink-secondary bg-canvas overflow-x-auto max-h-64">
          {promText || 'Loading /metrics output...'}
        </pre>
      </section>
    </div>
  );
}
