import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import type { ProxySnapshot } from '../types';
import { formatBytes, formatLatencyUs, formatTime, policyLabel, cbStateColor, cbStateLabel } from '../utils/format';

interface OverviewViewProps {
  snapshot: ProxySnapshot;
  onResetStats: () => Promise<void>;
  onQuickTraffic: (mode: 'burst' | 'spike' | 'slow_reader' | 'failover') => Promise<void>;
  busyAction: string | null;
}

export function OverviewView({ snapshot, onResetStats, onQuickTraffic, busyAction }: OverviewViewProps) {
  const [connFilter, setConnFilter] = useState<'all' | 'anomaly' | 'backpressure'>('all');

  const historyData = useMemo(
    () =>
      snapshot.history.map((pt) => ({
        time: formatTime(pt.ts_ms),
        p50: Number(pt.p50_ms.toFixed(2)),
        p99: Number(pt.p99_ms.toFixed(2)),
        ewma: Number(pt.ewma_ms.toFixed(2)),
        cusum: Number(pt.cusum.toFixed(2)),
        kbps: Number((pt.bps / 1024).toFixed(1)),
        cps: pt.cps,
      })),
    [snapshot.history]
  );

  const filteredConns = useMemo(() => {
    if (connFilter === 'anomaly') return snapshot.recent_conns.filter((c) => c.anomaly);
    if (connFilter === 'backpressure') return snapshot.recent_conns.filter((c) => c.backpressure);
    return snapshot.recent_conns;
  }, [snapshot.recent_conns, connFilter]);

  const totalBytes = snapshot.totals.bytes_in + snapshot.totals.bytes_out;
  const latestRate = snapshot.history.length > 0 ? snapshot.history[snapshot.history.length - 1].bps : 0;

  return (
    <div className="space-y-6">
      {/* Primary KPI row — clean single-elevation flat grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-line bg-surface rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-line overflow-hidden">
        <div className="p-5">
          <div className="text-xs font-medium text-ink-muted">Total Connections</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold tracking-tight font-mono tabular-nums text-ink">
              {snapshot.totals.total_conns.toLocaleString()}
            </span>
            <span className="text-xs font-mono tabular-nums text-ink-secondary">
              {snapshot.totals.active_conns} active
            </span>
          </div>
          <div className="mt-2 text-xs text-ink-muted tabular-nums">
            {snapshot.totals.retries} retries · {snapshot.totals.failed_conns} failed
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-ink-muted">Throughput & Volume</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold tracking-tight font-mono tabular-nums text-ink">
              {formatBytes(latestRate)}/s
            </span>
            <span className="text-xs font-mono tabular-nums text-ink-secondary">
              {formatBytes(totalBytes)}
            </span>
          </div>
          <div className="mt-2 text-xs text-ink-muted tabular-nums">
            In {formatBytes(snapshot.totals.bytes_in)} · Out {formatBytes(snapshot.totals.bytes_out)}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-ink-muted">TTFB Latency (HDR)</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold tracking-tight font-mono tabular-nums text-ink">
              {formatLatencyUs(snapshot.latency.ttfb.p50_us)}
            </span>
            <span className="text-xs font-mono tabular-nums text-ink-secondary">
              p99 {formatLatencyUs(snapshot.latency.ttfb.p99_us)}
            </span>
          </div>
          <div className="mt-2 text-xs text-ink-muted tabular-nums">
            p95 {formatLatencyUs(snapshot.latency.ttfb.p95_us)} · max {formatLatencyUs(snapshot.latency.ttfb.max_us)}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-ink-muted">CUSUM Drift & Backpressure</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span
              className={`text-2xl font-semibold tracking-tight font-mono tabular-nums ${
                snapshot.anomaly.in_anomaly ? 'text-fault' : 'text-ink'
              }`}
            >
              {snapshot.anomaly.cusum_pos.toFixed(2)}
            </span>
            <span
              className={`text-xs font-medium ${
                snapshot.anomaly.in_anomaly ? 'text-fault' : 'text-nominal'
              }`}
            >
              {snapshot.anomaly.in_anomaly ? 'Drift Alarm' : 'Nominal'}
            </span>
          </div>
          <div className="mt-2 text-xs text-ink-muted tabular-nums">
            {snapshot.anomaly.anomaly_count} alarms · {snapshot.totals.backpressure_events} pauses
          </div>
        </div>
      </div>

      {/* Live Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section className="xl:col-span-7 bg-surface border border-line rounded-lg p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-line">
            <div>
              <h2 className="text-sm font-semibold text-ink">Latency Percentiles & EWMA Baseline</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Live rolling 60s window from C11 proxy · Policy: {policyLabel(snapshot.policy)}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-ink-secondary">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-teal-700 inline-block" /> p50 (ms)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-amber-600 inline-block" /> EWMA
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-red-600 inline-block" /> p99 (ms)
              </span>
            </div>
          </div>

          <div className="h-64 mt-4 w-full">
            {historyData.length < 2 ? (
              <div className="h-full flex items-center justify-center text-xs text-ink-muted">
                Collecting live one-second samples from the C proxy event loop...
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={historyData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="ms" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #CBD5E1',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontFamily: 'IBM Plex Mono, monospace',
                    }}
                  />
                  <Area type="monotone" dataKey="p99" stroke="#DC2626" strokeWidth={1.75} fill="#DC2626" fillOpacity={0.07} name="p99 ms" isAnimationActive={false} />
                  <Area type="monotone" dataKey="ewma" stroke="#D97706" strokeWidth={1.75} fill="#D97706" fillOpacity={0.04} name="EWMA ms" isAnimationActive={false} />
                  <Area type="monotone" dataKey="p50" stroke="#0F766E" strokeWidth={2} fill="#0F766E" fillOpacity={0.12} name="p50 ms" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="xl:col-span-5 bg-surface border border-line rounded-lg p-5 flex flex-col">
          <div className="flex items-start justify-between gap-2 pb-4 border-b border-line">
            <div>
              <h2 className="text-sm font-semibold text-ink">HDR Log-Linear Histogram</h2>
              <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                {snapshot.latency.ttfb.count.toLocaleString()} samples · {snapshot.latency.hdr_memory_bytes} B fixed RAM
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-ink-secondary">
              {snapshot.latency.hdr_buckets} buckets
            </span>
          </div>

          <div className="h-64 mt-4 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={snapshot.latency.histogram_bands} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                />
                <Bar dataKey="count" fill="#0F766E" radius={[3, 3, 0, 0]} name="Requests" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* CUSUM + Backend Summary strip */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-5 bg-surface border border-line rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
            <div>
              <h2 className="text-sm font-semibold text-ink">Page CUSUM Drift Monitor</h2>
              <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                Threshold h = {snapshot.anomaly.cusum_h.toFixed(1)} · Slack k = {snapshot.anomaly.cusum_k.toFixed(2)} · Last z = {snapshot.anomaly.last_z.toFixed(2)}
              </p>
            </div>
            <button
              onClick={() => void onQuickTraffic('spike')}
              disabled={busyAction !== null}
              className="px-3 py-1.5 text-xs font-medium text-ink bg-surface-muted hover:bg-line rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {busyAction === 'spike' ? 'Injecting...' : 'Inject Spike'}
            </button>
          </div>
          <div className="h-44 mt-4 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historyData} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, Math.max(snapshot.anomaly.cusum_h + 2, 7)]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <ReferenceLine y={snapshot.anomaly.cusum_h} stroke="#DC2626" strokeDasharray="4 4" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                />
                <Area type="monotone" dataKey="cusum" stroke="#B45309" strokeWidth={2} fill="#F59E0B" fillOpacity={0.14} name="CUSUM S_t" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="xl:col-span-7 bg-surface border border-line rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
            <div>
              <h2 className="text-sm font-semibold text-ink">Upstream Backend Pool</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Live Peak-EWMA RTT & Circuit Breaker state per upstream TCP node
              </p>
            </div>
            <button
              onClick={() => void onResetStats()}
              disabled={busyAction !== null}
              className="px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink bg-surface-muted hover:bg-line rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              Reset Counters
            </button>
          </div>

          <div className="overflow-x-auto mt-2">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-muted border-b border-line">
                  <th className="py-2.5 font-medium">Backend</th>
                  <th className="py-2.5 font-medium">Listener</th>
                  <th className="py-2.5 font-medium">Breaker</th>
                  <th className="py-2.5 font-medium text-right">Requests</th>
                  <th className="py-2.5 font-medium text-right">Peak-EWMA</th>
                  <th className="py-2.5 font-medium text-right">P2C Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {snapshot.backends.map((bk) => (
                  <tr key={bk.index} className="hover:bg-canvas transition-colors">
                    <td className="py-2.5 font-mono text-xs font-medium text-ink">
                      {bk.name}
                      <span className="text-ink-muted font-normal ml-1.5">:{bk.port}</span>
                    </td>
                    <td className="py-2.5 text-xs">
                      <span className={bk.listener_up ? 'text-nominal font-medium' : 'text-fault font-medium'}>
                        {bk.listener_up ? 'Up' : 'Down'}
                      </span>
                      <span className="text-ink-muted ml-1.5 font-mono tabular-nums">{bk.delay_ms}ms</span>
                    </td>
                    <td className={`py-2.5 text-xs font-medium ${cbStateColor(bk.cb_state)}`}>
                      {cbStateLabel(bk.cb_state)}
                      {bk.cb_trips > 0 && (
                        <span className="text-ink-muted font-normal ml-1 font-mono tabular-nums">({bk.cb_trips})</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right font-mono text-xs tabular-nums text-ink">
                      {bk.total_conns.toLocaleString()}
                      {bk.failed_conns > 0 && (
                        <span className="text-fault ml-1.5">-{bk.failed_conns}</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right font-mono text-xs tabular-nums text-ink">
                      {formatLatencyUs(bk.ewma_rtt_us)}
                    </td>
                    <td className="py-2.5 text-right font-mono text-xs tabular-nums text-ink-secondary">
                      {Math.round(bk.score).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Recent Proxied Connections Table */}
      <section className="bg-surface border border-line rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-ink">Recent TCP Sessions</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Latest completed connections captured directly by the C11 epoll proxy loop
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-surface-muted rounded-md">
            {(
              [
                ['all', 'All'],
                ['anomaly', 'Drift Flagged'],
                ['backpressure', 'Backpressure'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setConnFilter(key)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  connFilter === key ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-ink-muted border-b border-line bg-canvas">
                <th className="py-2.5 px-5 font-medium">ID</th>
                <th className="py-2.5 px-3 font-medium">Time</th>
                <th className="py-2.5 px-3 font-medium">Backend</th>
                <th className="py-2.5 px-3 font-medium text-right">In / Out</th>
                <th className="py-2.5 px-3 font-medium text-right">Connect RTT</th>
                <th className="py-2.5 px-3 font-medium text-right">TTFB</th>
                <th className="py-2.5 px-3 font-medium text-right">Duration</th>
                <th className="py-2.5 px-5 font-medium">Signals</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line font-mono tabular-nums">
              {filteredConns.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center font-sans text-xs text-ink-muted">
                    No matching sessions yet. Send a traffic burst or trigger a latency spike to observe events.
                  </td>
                </tr>
              ) : (
                filteredConns.slice(0, 14).map((c) => (
                  <tr key={c.id} className="hover:bg-canvas transition-colors">
                    <td className="py-2.5 px-5 text-ink-muted">#{c.id}</td>
                    <td className="py-2.5 px-3 text-ink-secondary">{formatTime(c.ts_ms)}</td>
                    <td className="py-2.5 px-3 text-ink">
                      {c.backend}
                      <span className="text-ink-muted ml-1">:{c.backend_port}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-ink-secondary">
                      {formatBytes(c.bytes_in)} / {formatBytes(c.bytes_out)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-ink-secondary">
                      {formatLatencyUs(c.connect_rtt_us)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-ink font-medium">
                      {formatLatencyUs(c.ttfb_us)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-ink-secondary">
                      {formatLatencyUs(c.duration_us)}
                    </td>
                    <td className="py-2.5 px-5 font-sans">
                      <span className="text-ink-secondary">{c.reason}</span>
                      {c.zero_copy && <span className="text-accent ml-2">splice</span>}
                      {c.backpressure && <span className="text-warn ml-2">backpressure</span>}
                      {c.anomaly && <span className="text-fault ml-2">drift</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
