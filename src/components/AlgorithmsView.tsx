import { useState } from 'react';
import { Play, CheckCircle2 } from 'lucide-react';
import type { BenchResult, ProxySnapshot } from '../types';
import { formatLatencyUs, cbStateColor, cbStateLabel } from '../utils/format';

interface AlgorithmsViewProps {
  snapshot: ProxySnapshot;
}

export function AlgorithmsView({ snapshot }: AlgorithmsViewProps) {
  const [bench, setBench] = useState<BenchResult | null>(null);
  const [running, setRunning] = useState(false);

  const runBench = async () => {
    setRunning(true);
    try {
      const r = await fetch('/api/proxy/run-bench', { method: 'POST' });
      const data = (await r.json()) as BenchResult;
      setBench(data);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Intro & Live Benchmark Trigger */}
      <section className="bg-surface border border-line rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-ink">Applied Systems Algorithms (Bonus Scope)</h2>
          <p className="text-xs text-ink-secondary mt-1 max-w-2xl leading-relaxed">
            All four algorithms are implemented directly in pure C11 (<span className="font-mono">proxy/src/</span>) with O(1) hot-path complexity, zero dynamic allocation during packet forwarding, and deterministic unit tests.
          </p>
        </div>
        <button
          onClick={() => void runBench()}
          disabled={running}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-accent hover:bg-accent-hover rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Play className="w-3.5 h-3.5" />
          {running ? 'Running C Benchmark...' : 'Run C Benchmark'}
        </button>
      </section>

      {bench && (
        <section className="bg-surface border border-line rounded-lg overflow-hidden">
          <div className="px-5 py-3 border-b border-line flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <CheckCircle2 className="w-4 h-4 text-nominal" />
              Live Output: <span className="font-mono">./proxy/bin/bench_proxy</span>
            </div>
            <span className="text-xs font-mono tabular-nums text-ink-muted">{bench.durationMs}ms</span>
          </div>
          <pre className="p-4 text-xs font-mono leading-relaxed text-ink bg-canvas overflow-x-auto whitespace-pre">
            {bench.stdout || bench.stderr}
          </pre>
        </section>
      )}

      {/* 2x2 Algorithm Breakdown Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* 1. HDR Log-Linear Histogram */}
        <article className="bg-surface border border-line rounded-lg p-5 flex flex-col">
          <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-line">
            <h3 className="text-sm font-semibold text-ink">01. HDR-Style Log-Linear Histogram</h3>
            <span className="text-xs font-mono text-ink-muted">src/hdr_histogram.c</span>
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed mt-3">
            Based on Gil Tene&apos;s HdrHistogram design. Maps microsecond latencies to exponent octaves via hardware <span className="font-mono">__builtin_clzll()</span> with 16 linear sub-buckets per octave (<span className="font-mono">SUB_BITS = 4</span>), giving bounded relative error (&lt;3.1% worst-case) across 9 orders of magnitude using lock-free atomic increments.
          </p>
          <div className="mt-4 pt-3 border-t border-line grid grid-cols-3 gap-3 font-mono text-xs tabular-nums">
            <div>
              <div className="text-ink-muted font-sans">Memory Footprint</div>
              <div className="text-ink font-semibold mt-0.5">{snapshot.latency.hdr_memory_bytes} bytes</div>
            </div>
            <div>
              <div className="text-ink-muted font-sans">Buckets / Ops</div>
              <div className="text-ink font-semibold mt-0.5">{snapshot.latency.hdr_buckets} · O(1)</div>
            </div>
            <div>
              <div className="text-ink-muted font-sans">Live p99 / p99.9</div>
              <div className="text-ink font-semibold mt-0.5">
                {formatLatencyUs(snapshot.latency.ttfb.p99_us)} / {formatLatencyUs(snapshot.latency.ttfb.p999_us)}
              </div>
            </div>
          </div>
        </article>

        {/* 2. Welford + EWMA + Page CUSUM */}
        <article className="bg-surface border border-line rounded-lg p-5 flex flex-col">
          <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-line">
            <h3 className="text-sm font-semibold text-ink">02. Welford + EWMA + Page CUSUM</h3>
            <span className="text-xs font-mono text-ink-muted">src/anomaly.c</span>
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed mt-3">
            Combines Welford&apos;s (1962) numerically stable online variance with an EWMA baseline and Page&apos;s (1954) one-sided CUSUM change-point test: <span className="font-mono">S_t = max(0, S_{'{t-1}'} + (z_t − k))</span>. Ignores isolated single-packet jitter while reliably flagging sustained latency regressions.
          </p>
          <div className="mt-4 pt-3 border-t border-line grid grid-cols-3 gap-3 font-mono text-xs tabular-nums">
            <div>
              <div className="text-ink-muted font-sans">Baseline Mean / σ</div>
              <div className="text-ink font-semibold mt-0.5">
                {formatLatencyUs(snapshot.anomaly.baseline_mean_us)} / {formatLatencyUs(snapshot.anomaly.baseline_std_us)}
              </div>
            </div>
            <div>
              <div className="text-ink-muted font-sans">Current S_t / h</div>
              <div className={`font-semibold mt-0.5 ${snapshot.anomaly.in_anomaly ? 'text-fault' : 'text-ink'}`}>
                {snapshot.anomaly.cusum_pos.toFixed(2)} / {snapshot.anomaly.cusum_h.toFixed(1)}
              </div>
            </div>
            <div>
              <div className="text-ink-muted font-sans">Alarms / Spikes</div>
              <div className="text-ink font-semibold mt-0.5">
                {snapshot.anomaly.anomaly_count} / {snapshot.anomaly.spike_count}
              </div>
            </div>
          </div>
        </article>

        {/* 3. P2C-EWMA + Circuit Breaker */}
        <article className="bg-surface border border-line rounded-lg p-5 flex flex-col">
          <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-line">
            <h3 className="text-sm font-semibold text-ink">03. P2C-EWMA & Circuit Breaker</h3>
            <span className="text-xs font-mono text-ink-muted">src/balancer.c</span>
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed mt-3">
            Implements Mitzenmacher&apos;s (2001) Power-of-Two-Choices randomized sampling paired with Finagle/Envoy Peak-EWMA scoring: <span className="font-mono">cost = (active + 1) × PeakEWMA_RTT</span>. Upward latency spikes update instantly while recovery decays exponentially. Paired with a 3-state Circuit Breaker with exponential cooldown backoff.
          </p>
          <div className="mt-4 pt-3 border-t border-line grid grid-cols-3 gap-3 text-xs">
            {snapshot.backends.map((bk) => (
              <div key={bk.index}>
                <div className="text-ink-muted font-mono">{bk.name}</div>
                <div className={`font-medium mt-0.5 ${cbStateColor(bk.cb_state)}`}>
                  {cbStateLabel(bk.cb_state)}
                </div>
                <div className="text-ink-secondary font-mono tabular-nums text-[11px]">
                  {formatLatencyUs(bk.ewma_rtt_us)}
                </div>
              </div>
            ))}
          </div>
        </article>

        {/* 4. Ring Buffer Backpressure & splice() Zero-Copy */}
        <article className="bg-surface border border-line rounded-lg p-5 flex flex-col">
          <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-line">
            <h3 className="text-sm font-semibold text-ink">04. Ring Buffer, Token Bucket & splice()</h3>
            <span className="text-xs font-mono text-ink-muted">src/ringbuf.c · proxy.c</span>
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed mt-3">
            Each direction owns a fixed 64 KiB O(1) circular FIFO buffer. When a slow consumer fills its buffer, <span className="font-mono">EPOLLIN</span> is disarmed on the producer socket to apply real TCP window backpressure without unbounded RAM growth. Optional Linux <span className="font-mono">splice(2)</span> pipe forwarding automatically falls back if a kernel returns <span className="font-mono">EINVAL/ENOSYS</span>.
          </p>
          <div className="mt-4 pt-3 border-t border-line grid grid-cols-3 gap-3 font-mono text-xs tabular-nums">
            <div>
              <div className="text-ink-muted font-sans">Backpressure Pauses</div>
              <div className="text-ink font-semibold mt-0.5">{snapshot.totals.backpressure_events}</div>
            </div>
            <div>
              <div className="text-ink-muted font-sans">Peak Ring Buffer</div>
              <div className="text-ink font-semibold mt-0.5">{(snapshot.totals.peak_ringbuf_bytes / 1024).toFixed(1)} KiB</div>
            </div>
            <div>
              <div className="text-ink-muted font-sans">splice() Fallbacks</div>
              <div className="text-ink font-semibold mt-0.5">{snapshot.totals.zero_copy_fallbacks}</div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
