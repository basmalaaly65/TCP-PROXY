import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Printer,
  Download,
  MessageSquareText,
} from 'lucide-react';
import {
  PROJECT_META,
  TEAM_MEMBERS,
  BENCHMARK_ROWS,
  HDR_THROUGHPUT,
  DEFECTS_RESOLVED,
  TEST_MATRIX,
} from '../data/projectDocs';
import { ArchitectureDiagram, CircuitBreakerDiagram, BenchmarkBarChartSvg } from './DocDiagrams';

interface SlideDef {
  id: number;
  kicker: string;
  title: string;
  dark?: boolean;
  notes: string;
  render: () => ReactNode;
}

const SLIDES: SlideDef[] = [
  {
    id: 1,
    dark: true,
    kicker: 'Systems Programming · Project #31 · Team 23',
    title: 'TraceGate: TCP Proxy with Observability',
    notes: 'Welcome everyone. We are Team 23 presenting Project #31, TraceGate — a pure C11 non-blocking TCP proxy with real-time observability and four applied systems algorithms.',
    render: () => (
      <div className="h-full flex flex-col justify-between p-10 sm:p-14 bg-[#0F172A] text-white">
        <div className="flex items-center justify-between text-xs font-mono tracking-wider uppercase text-teal-300">
          <span>Systems Programming · Project #31</span>
          <span>Team 23 · Sun, 20 Dec · 10:15</span>
        </div>
        <div className="max-w-3xl">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-balance">
            TraceGate: TCP Proxy with Observability
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
            A zero-dependency C11 <code className="font-mono text-teal-300">epoll</code> forwarding engine with O(1) HDR latency histograms, CUSUM drift detection, and P2C-EWMA load balancing.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-700/80 pt-5 text-xs font-mono text-slate-400">
          <span>Pure C11 · POSIX / Linux epoll · Zero external libraries</span>
          <span>-std=c11 -O2 -Wall -Wextra -Werror · ASan/UBSan Clean</span>
        </div>
      </div>
    ),
  },
  {
    id: 2,
    kicker: '01 · Team Roster & Ownership',
    title: 'Eight Engineers, Clear Module Boundaries',
    notes: 'Each team member owns a dedicated C module and can walk through every line and system call during Q&A.',
    render: () => (
      <div className="h-full flex flex-col p-8 sm:p-11 bg-white">
        <div className="text-[11px] font-mono uppercase tracking-widest text-accent font-semibold">01 · Team 23 Roster</div>
        <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">Module Ownership Across Eight Members</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mt-7 flex-1 content-start">
          {TEAM_MEMBERS.map((m) => (
            <div key={m.id} className="border border-line rounded-md p-3.5 bg-canvas flex flex-col justify-between">
              <div>
                <div className="text-[11px] font-mono text-ink-muted tabular-nums">ID {m.id}</div>
                <div className="text-sm font-bold text-ink mt-1 leading-snug">{m.name}</div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-line">
                <div className="text-[11.5px] font-medium text-accent">{m.role}</div>
                <div className="text-[10px] font-mono text-ink-muted mt-0.5 truncate">{m.modules}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="text-[11px] font-mono text-ink-muted mt-4 pt-3 border-t border-line flex justify-between">
          <span>Defense Slot: {PROJECT_META.defenseSlot}</span>
          <span>Slide 2 / 14</span>
        </div>
      </div>
    ),
  },
  {
    id: 3,
    kicker: '02 · Problem Statement',
    title: 'Why Naive TCP Proxies Fail Under Scale & Drift',
    notes: 'Explain two distinct failure classes: systems bottlenecks (thread-per-connection RAM, naive close dropping trailing bytes) and observability bottlenecks (sorting arrays for p99, static threshold alert fatigue).',
    render: () => (
      <div className="h-full flex flex-col p-8 sm:p-11 bg-white">
        <div className="text-[11px] font-mono uppercase tracking-widest text-accent font-semibold">02 · Problem &amp; Goals</div>
        <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">Bridging OS Correctness with O(1) Observability</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-7 flex-1">
          <div className="border border-line rounded-md p-5 bg-canvas">
            <h3 className="text-sm font-bold text-ink uppercase tracking-wide mb-3">Naive Proxy Limitations</h3>
            <ul className="space-y-2.5 text-sm text-ink-secondary leading-relaxed">
              <li><strong className="text-ink">Thread-per-connection:</strong> 8 MB default stacks exhaust RAM at a few thousand concurrent clients.</li>
              <li><strong className="text-ink">Broken half-close:</strong> Calling <code className="font-mono text-xs">close()</code> on first <code className="font-mono text-xs">EOF</code> drops trailing upstream bytes.</li>
              <li><strong className="text-ink">Unbounded buffers:</strong> Slow readers cause OOM when <code className="font-mono text-xs">EPOLLIN</code> is never paused.</li>
              <li><strong className="text-ink">Blind routing:</strong> Round-Robin sends 25% of traffic to a degraded node, ruining p99.</li>
            </ul>
          </div>
          <div className="border border-accent/40 rounded-md p-5 bg-accent-soft/50">
            <h3 className="text-sm font-bold text-accent uppercase tracking-wide mb-3">TraceGate Engineering Goals</h3>
            <ul className="space-y-2.5 text-sm text-ink leading-relaxed">
              <li><strong>Single-thread epoll:</strong> Multiplex up to 4,096 sockets with bounded 128 KiB/connection buffers.</li>
              <li><strong>Lossless SHUT_WR:</strong> Drain ring buffers fully before forwarding half-close FIN.</li>
              <li><strong>Algorithmic Bonus:</strong> HDR Histogram, Welford/CUSUM, P2C-EWMA, Circuit Breaker, <code className="font-mono text-xs">splice(2)</code>.</li>
              <li><strong>Zero Dependencies:</strong> Strict C11 compiled with <code className="font-mono text-xs">-Wall -Wextra -Werror</code>.</li>
            </ul>
          </div>
        </div>
        <div className="text-[11px] font-mono text-ink-muted mt-4 pt-3 border-t border-line flex justify-between">
          <span>Project #31 · Part I, Advanced</span>
          <span>Slide 3 / 14</span>
        </div>
      </div>
    ),
  },
  {
    id: 4,
    kicker: '03 · Architecture',
    title: 'Separated Data Plane & Control Plane',
    notes: 'Walk left to right: clients connect on 8080, epoll forwards via 64 KiB ring buffers or splice pipes, P2C-EWMA picks healthy backends, and a separate pthread serves JSON/Prometheus on 9090.',
    render: () => (
      <div className="h-full flex flex-col p-8 sm:p-11 bg-white">
        <div className="text-[11px] font-mono uppercase tracking-widest text-accent font-semibold">03 · System Architecture</div>
        <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">Event-Driven C11 Architecture &amp; Data Flow</h2>
        <div className="flex-1 flex items-center justify-center mt-4 border border-line rounded-md p-4 bg-white">
          <ArchitectureDiagram />
        </div>
        <div className="text-[11px] font-mono text-ink-muted mt-4 pt-3 border-t border-line flex justify-between">
          <span>Data Plane: single epoll thread · Admin Plane: dedicated pthread (:9090)</span>
          <span>Slide 4 / 14</span>
        </div>
      </div>
    ),
  },
  {
    id: 5,
    kicker: '04 · Event Loop Mechanics',
    title: 'Non-Blocking epoll & LSB Pointer Tagging',
    notes: 'Highlight why accept4 loops until EAGAIN, why SIGPIPE is ignored, and how pointer LSB tagging avoids allocating a separate lookup table.',
    render: () => (
      <div className="h-full flex flex-col p-8 sm:p-11 bg-white">
        <div className="text-[11px] font-mono uppercase tracking-widest text-accent font-semibold">04 · Core Systems Design</div>
        <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">Zero-Overhead Socket Demultiplexing</h2>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mt-6 flex-1 items-center">
          <div className="md:col-span-6 space-y-3 text-sm text-ink-secondary leading-relaxed">
            <div className="border-b border-line pb-2.5">
              <div className="font-semibold text-ink">accept4(..., SOCK_NONBLOCK | SOCK_CLOEXEC)</div>
              <div className="text-xs mt-0.5">Atomic non-blocking socket creation drained in a loop until <code className="font-mono">EAGAIN</code>.</div>
            </div>
            <div className="border-b border-line pb-2.5">
              <div className="font-semibold text-ink">LSB Pointer Tagging (zero extra RAM)</div>
              <div className="text-xs mt-0.5">Heap alignment guarantees bit 0 is zero; bit 0 distinguishes client vs. upstream fd.</div>
            </div>
            <div className="border-b border-line pb-2.5">
              <div className="font-semibold text-ink">CLOCK_MONOTONIC &amp; SIGPIPE Immunity</div>
              <div className="text-xs mt-0.5">Prevents negative NTP latency jumps and abrupt peer-reset process crashes.</div>
            </div>
            <div>
              <div className="font-semibold text-ink">Non-Blocking Upstream Connect</div>
              <div className="text-xs mt-0.5"><code className="font-mono">EINPROGRESS</code> completes asynchronously via <code className="font-mono">EPOLLOUT</code> + <code className="font-mono">SO_ERROR</code>.</div>
            </div>
          </div>
          <div className="md:col-span-6">
            <pre className="bg-[#0F172A] text-slate-100 rounded-md p-5 font-mono text-xs leading-relaxed overflow-x-auto">{`/* 8-byte aligned pointer: LSB marks direction */
#define TG_EV_TAG_LISTEN       ((void *)0x1)
#define TG_EV_ENCODE(c, is_up) \\
  ((void *)(((uintptr_t)(c)) | (is_up ? 1 : 0)))
#define TG_EV_CONN(ptr) \\
  ((tg_conn_t *)(((uintptr_t)(ptr)) & ~(uintptr_t)1))
#define TG_EV_IS_UP(ptr) \\
  ((((uintptr_t)(ptr)) & 1U) != 0)

/* Drain batch safely with O(1) deferred free */
for (int i = 0; i < nfds; i++) {
  if (c->closed) continue;
  ...
}
flush_deferred_frees(p);`}</pre>
          </div>
        </div>
        <div className="text-[11px] font-mono text-ink-muted mt-4 pt-3 border-t border-line flex justify-between">
          <span>src/proxy.c · Lines 10–14, 710–738</span>
          <span>Slide 5 / 14</span>
        </div>
      </div>
    ),
  },
  {
    id: 6,
    kicker: '05 · Full-Duplex Correctness',
    title: 'Half-Close (SHUT_WR) & Circular Ring Backpressure',
    notes: 'Explain the exact difference between client_eof and upstream_shut_wr, and how removing EPOLLIN + EPOLLRDHUP pauses fast senders via TCP window flow control.',
    render: () => (
      <div className="h-full flex flex-col p-8 sm:p-11 bg-white">
        <div className="text-[11px] font-mono uppercase tracking-widest text-accent font-semibold">05 · Correctness &amp; Flow Control</div>
        <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">Lossless Half-Close &amp; Bounded Ring Buffers</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-7 flex-1">
          <div className="border border-line rounded-md p-5 bg-canvas flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-ink mb-3">O(1) Circular FIFO Buffer (src/ringbuf.c)</h3>
              <p className="text-sm text-ink-secondary leading-relaxed">
                Two 64 KiB buffers (<code className="font-mono text-xs">c2u</code>, <code className="font-mono text-xs">u2c</code>) handle partial <code className="font-mono text-xs">read()/write()</code> with wrap-around indices <code className="font-mono text-xs">head</code> and <code className="font-mono text-xs">tail</code> — eliminating costly <code className="font-mono text-xs">memmove()</code> shifts.
              </p>
              <p className="text-sm text-ink-secondary leading-relaxed mt-3">
                When a buffer fills, TraceGate disarms <strong>both <code className="font-mono text-xs">EPOLLIN</code> and <code className="font-mono text-xs">EPOLLRDHUP</code></strong> on the producer socket, letting TCP receive-window backpressure slow the sender naturally.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-line font-mono text-xs text-accent">
              Memory ceiling: 128 KiB / active session (max 4,096)
            </div>
          </div>

          <div className="border border-line rounded-md p-5 bg-canvas flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-ink mb-3">RFC 9293 Half-Close State Rules</h3>
              <ol className="space-y-2.5 text-sm text-ink-secondary list-decimal pl-5 leading-relaxed">
                <li>Peer sends FIN &rarr; <code className="font-mono text-xs">read() == 0</code> sets <code className="font-mono text-xs">client_eof = true</code>.</li>
                <li>Proxy keeps flushing queued bytes in <code className="font-mono text-xs">c2u</code> to upstream.</li>
                <li>Only when <code className="font-mono text-xs">c2u</code> is empty: <code className="font-mono text-xs">shutdown(upstream_fd, SHUT_WR)</code>.</li>
                <li>Proxy closes both fds only after <strong>both</strong> directions complete <code className="font-mono text-xs">SHUT_WR</code>.</li>
              </ol>
            </div>
            <div className="mt-4 pt-3 border-t border-line font-mono text-xs text-nominal">
              Verified: 6 × 4,096 B echo integrity with immediate client SHUT_WR
            </div>
          </div>
        </div>
        <div className="text-[11px] font-mono text-ink-muted mt-4 pt-3 border-t border-line flex justify-between">
          <span>src/ringbuf.c · src/proxy.c</span>
          <span>Slide 6 / 14</span>
        </div>
      </div>
    ),
  },
  {
    id: 7,
    kicker: '06 · Bonus Algorithm I',
    title: 'HDR-Style Log-Linear Latency Histogram',
    notes: 'Highlight the huge memory and CPU win: 3,744 bytes fixed, 8.2 ns/op (121.35 M ops/sec), lock-free atomic increments, covering 1 microsecond to >35 minutes.',
    render: () => (
      <div className="h-full flex flex-col p-8 sm:p-11 bg-white">
        <div className="text-[11px] font-mono uppercase tracking-widest text-accent font-semibold">06 · Bonus Research Algorithm I</div>
        <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">HDR Log-Linear Histogram (Gil Tene Principle)</h2>
        <div className="grid grid-cols-3 gap-4 mt-6">
          <div className="border border-line rounded-md p-4 bg-canvas">
            <div className="text-xs text-ink-muted">Record Throughput</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-accent mt-1">121.35M/s</div>
            <div className="text-[11px] font-mono text-ink-secondary mt-0.5">{HDR_THROUGHPUT.nsPerOp}</div>
          </div>
          <div className="border border-line rounded-md p-4 bg-canvas">
            <div className="text-xs text-ink-muted">Fixed Memory Footprint</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-ink mt-1">3,744 B</div>
            <div className="text-[11px] font-mono text-ink-secondary mt-0.5">{HDR_THROUGHPUT.buckets} atomic buckets</div>
          </div>
          <div className="border border-line rounded-md p-4 bg-canvas">
            <div className="text-xs text-ink-muted">Relative Error Bound</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-ink mt-1">&le; 3.1%</div>
            <div className="text-[11px] font-mono text-ink-secondary mt-0.5">~1.6% at midpoint</div>
          </div>
        </div>
        <div className="mt-6 bg-[#0F172A] text-slate-100 rounded-md p-5 font-mono text-xs sm:text-sm text-center">
          msb = 63 − __builtin_clzll(v) &nbsp;·&nbsp; octave = msb − 4 &nbsp;·&nbsp; sub = (v ≫ octave) &amp; 0xF
        </div>
        <ul className="mt-5 space-y-2 text-sm text-ink-secondary list-disc pl-5 flex-1">
          <li>Covers <strong>1 &micro;s to &gt;35 minutes</strong> (28 octaves &times; 16 linear sub-buckets each).</li>
          <li><strong>O(1) lock-free recording</strong> via <code className="font-mono text-xs">atomic_fetch_add_explicit</code> and CAS loops for min/max.</li>
          <li>Tracks three independent distributions: <strong>Connect RTT</strong>, <strong>TTFB</strong>, and <strong>End-to-End Duration</strong>.</li>
        </ul>
        <div className="text-[11px] font-mono text-ink-muted mt-4 pt-3 border-t border-line flex justify-between">
          <span>src/hdr_histogram.c · Ref: Gil Tene, HdrHistogram</span>
          <span>Slide 7 / 14</span>
        </div>
      </div>
    ),
  },
  {
    id: 8,
    kicker: '07 · Bonus Algorithm II',
    title: 'Online Drift Detection: Welford + EWMA + CUSUM',
    notes: 'Point out why CUSUM beats static thresholds: one transient spike decays to zero, while a sustained 1ms -> 2.5ms shift accumulates until S_t crosses h = 5.0.',
    render: () => (
      <div className="h-full flex flex-col p-8 sm:p-11 bg-white">
        <div className="text-[11px] font-mono uppercase tracking-widest text-accent font-semibold">07 · Bonus Research Algorithm II</div>
        <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">Welford Variance + EWMA + Page&apos;s CUSUM (1954)</h2>
        <div className="mt-6 bg-canvas border border-line rounded-md p-5 font-mono text-sm text-center text-ink">
          z<sub>t</sub> = (x<sub>t</sub> &minus; &mu;<sub>0</sub>) / max(&sigma;<sub>0</sub>, floor)
          &nbsp;&nbsp;|&nbsp;&nbsp;
          S<sub>t</sub> = max(0, S<sub>t&minus;1</sub> + (z<sub>t</sub> &minus; k))
          &nbsp;&nbsp;|&nbsp;&nbsp;
          Alarm iff S<sub>t</sub> &ge; h
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6 flex-1">
          <div className="border border-line rounded-md p-4">
            <div className="text-xs font-mono text-accent font-semibold">Step 1 · Welford (1962)</div>
            <p className="text-sm text-ink-secondary mt-2 leading-relaxed">
              Builds baseline mean &mu;<sub>0</sub> and std dev &sigma;<sub>0</sub> over 20 warmup samples in O(1) space without catastrophic cancellation.
            </p>
          </div>
          <div className="border border-line rounded-md p-4">
            <div className="text-xs font-mono text-warn font-semibold">Step 2 · Jitter Immunity</div>
            <p className="text-sm text-ink-secondary mt-2 leading-relaxed">
              A single 2&times; outlier raises S<sub>t</sub> only briefly; slack parameter <code className="font-mono text-xs">k = 0.5</code> returns S<sub>t</sub> smoothly to 0.
            </p>
          </div>
          <div className="border border-line rounded-md p-4">
            <div className="text-xs font-mono text-fault font-semibold">Step 3 · Drift Alarm</div>
            <p className="text-sm text-ink-secondary mt-2 leading-relaxed">
              Sustained regression (e.g. 1.0 ms &rarr; 2.5 ms) accumulates linearly past <code className="font-mono text-xs">h = 5.0</code> and flags affected sessions.
            </p>
          </div>
        </div>
        <div className="text-[11px] font-mono text-ink-muted mt-4 pt-3 border-t border-line flex justify-between">
          <span>src/anomaly.c · Refs: Welford (1962), Page (1954)</span>
          <span>Slide 8 / 14</span>
        </div>
      </div>
    ),
  },
  {
    id: 9,
    kicker: '08 · Bonus Algorithm III',
    title: 'P2C-EWMA Load Balancing & Circuit Breaker',
    notes: 'Explain Mitzenmacher (2001) power of two choices combined with Finagle Peak-EWMA asymmetric latency tracking and the 3-state circuit breaker.',
    render: () => (
      <div className="h-full flex flex-col p-8 sm:p-11 bg-white">
        <div className="text-[11px] font-mono uppercase tracking-widest text-accent font-semibold">08 · Bonus Research Algorithm III</div>
        <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">Adaptive P2C-EWMA Routing &amp; Fault Isolation</h2>
        <div className="mt-4 bg-canvas border border-line rounded-md py-3 px-4 font-mono text-xs sm:text-sm text-center text-ink">
          Sample 2 eligible nodes via <span className="text-accent font-semibold">xorshift64*</span> &rarr; pick min: &nbsp;
          <strong>cost = (active_conns + 1) &times; PeakEWMA_RTT</strong>
        </div>
        <div className="mt-5 flex-1 flex items-center justify-center border border-line rounded-md p-4 bg-white">
          <CircuitBreakerDiagram />
        </div>
        <div className="text-xs text-ink-secondary mt-3">
          <strong>Asymmetric Peak-EWMA:</strong> reacts <em>instantly</em> when RTT spikes above EWMA; decays exponentially (<code className="font-mono">exp(-dt/&tau;)</code>) once recovered. Retries exclude already-failed nodes via <code className="font-mono">tried_mask</code>.
        </div>
        <div className="text-[11px] font-mono text-ink-muted mt-4 pt-3 border-t border-line flex justify-between">
          <span>src/balancer.c · Refs: Mitzenmacher (2001), Finagle Peak-EWMA</span>
          <span>Slide 9 / 14</span>
        </div>
      </div>
    ),
  },
  {
    id: 10,
    kicker: '09 · Bonus Algorithm IV',
    title: 'Token-Bucket Shaping & splice(2) Zero-Copy',
    notes: 'Mention the graceful fallback on gVisor / restricted kernels where splice returns EINVAL or ENOSYS — zero dropped bytes, tracked via zero_copy_fallbacks.',
    render: () => (
      <div className="h-full flex flex-col p-8 sm:p-11 bg-white">
        <div className="text-[11px] font-mono uppercase tracking-widest text-accent font-semibold">09 · Bonus Systems Optimization IV</div>
        <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">Kernel Zero-Copy Path &amp; Exact Quota Shaping</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-7 flex-1">
          <div className="border border-line rounded-md p-5 bg-canvas">
            <h3 className="text-sm font-bold text-ink mb-2.5">Linux <code className="font-mono text-accent">splice(2)</code> Fast Path</h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Moves socket payload pages directly into a non-blocking kernel <code className="font-mono text-xs">pipe2()</code> and out to the destination socket — avoiding user-space copies when rate limiting is disabled.
            </p>
            <div className="mt-4 p-3 bg-white border border-line rounded text-xs text-ink-secondary">
              <strong className="text-ink">Graceful Runtime Fallback:</strong> If a kernel (e.g. gVisor) returns <code className="font-mono">EINVAL</code> or <code className="font-mono">ENOSYS</code>, the session switches seamlessly to ring buffers mid-flight and increments <code className="font-mono">zero_copy_fallbacks</code>.
            </div>
          </div>
          <div className="border border-line rounded-md p-5 bg-canvas">
            <h3 className="text-sm font-bold text-ink mb-2.5">Monotonic Token Bucket Limiter</h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Refills continuously using <code className="font-mono text-xs">CLOCK_MONOTONIC</code> with a burst window of 250 ms (minimum 16 KiB).
            </p>
            <div className="mt-4 p-3 bg-white border border-line rounded text-xs text-ink-secondary">
              <strong className="text-ink">Strict Clamping:</strong> Calls <code className="font-mono">tg_ringbuf_write_fd_max(rb, fd, allow)</code> so outbound writes never exceed the exact token quota returned.
            </div>
          </div>
        </div>
        <div className="text-[11px] font-mono text-ink-muted mt-4 pt-3 border-t border-line flex justify-between">
          <span>src/ratelimit.c · src/proxy.c</span>
          <span>Slide 10 / 14</span>
        </div>
      </div>
    ),
  },
  {
    id: 11,
    kicker: '10 · Engineering Audit',
    title: 'Five Real Defects Found & Remediated',
    notes: 'Professors love hearing about real bugs you discovered and fixed! Walk through the rate-limiter clamp, EPOLLRDHUP busy loop, deferred free UAF fix, and pure-C GUI.',
    render: () => (
      <div className="h-full flex flex-col p-8 sm:p-11 bg-white">
        <div className="text-[11px] font-mono uppercase tracking-widest text-accent font-semibold">10 · Code Audit &amp; Hardening</div>
        <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">Defects Identified &amp; Fixed Before Submission</h2>
        <div className="mt-5 overflow-hidden border border-line rounded-md flex-1">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-canvas border-b border-line text-left text-ink-secondary">
                <th className="py-2.5 px-3 font-semibold w-18">ID</th>
                <th className="py-2.5 px-3 font-semibold w-24">Severity</th>
                <th className="py-2.5 px-3 font-semibold">Root Cause &amp; Fix Applied</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {DEFECTS_RESOLVED.map((d) => (
                <tr key={d.id}>
                  <td className="py-2.5 px-3 font-mono text-ink-muted align-top">{d.id}</td>
                  <td className="py-2.5 px-3 font-semibold text-ink align-top">{d.severity}</td>
                  <td className="py-2.5 px-3 text-ink-secondary">
                    <span className="font-semibold text-ink">{d.issue}</span>{' '}
                    <span>&rarr; {d.fix}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="text-[11px] font-mono text-ink-muted mt-4 pt-3 border-t border-line flex justify-between">
          <span>Verified under -Wall -Wextra -Werror + ASan/UBSan</span>
          <span>Slide 11 / 14</span>
        </div>
      </div>
    ),
  },
  {
    id: 12,
    kicker: '11 · Empirical Benchmarks',
    title: 'P2C-EWMA Cuts p99 Tail Latency by 12.6×',
    notes: 'Highlight exact measured output from bin/bench_proxy: 20,000 requests with 1 degraded node at 14ms. Round-Robin and Least-Conn send 25% of traffic to it; P2C-EWMA routes around it cleanly.',
    render: () => (
      <div className="h-full flex flex-col p-8 sm:p-11 bg-white">
        <div className="text-[11px] font-mono uppercase tracking-widest text-accent font-semibold">11 · Benchmark Results</div>
        <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">20,000 Requests · 1 Degraded Node (14 ms RTT)</h2>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-5 flex-1 items-center">
          <div className="lg:col-span-7 border border-line rounded-md p-3 bg-white">
            <BenchmarkBarChartSvg />
          </div>
          <div className="lg:col-span-5 space-y-3">
            <div className="border border-accent/40 bg-accent-soft/50 rounded-md p-4">
              <div className="text-xs text-ink-secondary">p99 Tail Latency Reduction</div>
              <div className="text-3xl font-bold font-mono tabular-nums text-accent mt-1">12.6&times;</div>
              <div className="text-xs font-mono text-ink-secondary mt-1">14,080 &micro;s &rarr; 1,120 &micro;s</div>
            </div>
            <div className="border border-line bg-canvas rounded-md p-4">
              <div className="text-xs text-ink-secondary">Mean Latency Reduction</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-ink mt-1">4.5&times;</div>
              <div className="text-xs font-mono text-ink-secondary mt-1">4,249.5 &micro;s &rarr; 942.9 &micro;s</div>
            </div>
            <table className="w-full text-[11px] font-mono tabular-nums border border-line rounded overflow-hidden">
              <thead className="bg-canvas text-ink-muted">
                <tr>
                  <th className="py-1.5 px-2 text-left font-sans">Policy</th>
                  <th className="py-1.5 px-2 text-right">p99</th>
                  <th className="py-1.5 px-2 text-right">Slow %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {BENCHMARK_ROWS.map((r) => (
                  <tr key={r.policy} className={r.policy === 'P2C-EWMA' ? 'font-bold text-accent' : ''}>
                    <td className="py-1.5 px-2 font-sans">{r.policy}</td>
                    <td className="py-1.5 px-2 text-right">{r.p99.toLocaleString()} &micro;s</td>
                    <td className="py-1.5 px-2 text-right">{r.slowShare.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="text-[11px] font-mono text-ink-muted mt-4 pt-3 border-t border-line flex justify-between">
          <span>Reproducible command: make bench (bin/bench_proxy)</span>
          <span>Slide 12 / 14</span>
        </div>
      </div>
    ),
  },
  {
    id: 13,
    kicker: '12 · Verification',
    title: 'Tests & Sanitizer Verification Matrix',
    notes: 'Confirm every unit test, integration test, and AddressSanitizer/UndefinedBehaviorSanitizer run passes cleanly with zero leaks or memory errors.',
    render: () => (
      <div className="h-full flex flex-col p-8 sm:p-11 bg-white">
        <div className="text-[11px] font-mono uppercase tracking-widest text-accent font-semibold">12 · Quality Assurance</div>
        <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">Automated Tests &amp; Sanitizer Results</h2>
        <div className="mt-5 overflow-hidden border border-line rounded-md flex-1">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-canvas border-b border-line text-left text-ink-secondary">
                <th className="py-2 px-3 font-semibold">Suite</th>
                <th className="py-2 px-3 font-semibold">Test Case</th>
                <th className="py-2 px-3 font-semibold">Type</th>
                <th className="py-2 px-3 font-semibold">Status</th>
                <th className="py-2 px-3 font-semibold">Verification Scope</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {TEST_MATRIX.map((t) => (
                <tr key={t.name}>
                  <td className="py-2 px-3 font-mono text-[11px] text-ink-muted">{t.suite}</td>
                  <td className="py-2 px-3 font-mono text-[11px] text-ink">{t.name}</td>
                  <td className="py-2 px-3 text-ink-secondary">{t.type}</td>
                  <td className="py-2 px-3 font-semibold text-nominal">{t.result}</td>
                  <td className="py-2 px-3 text-ink-secondary">{t.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="text-[11px] font-mono text-ink-muted mt-4 pt-3 border-t border-line flex justify-between">
          <span>Zero warnings under gcc 12.2 -std=c11 -O2 -Wall -Wextra -Werror</span>
          <span>Slide 13 / 14</span>
        </div>
      </div>
    ),
  },
  {
    id: 14,
    dark: true,
    kicker: '13 · Conclusion & Live Demo',
    title: 'Limitations, Future Work & Q&A',
    notes: 'Summarize deliverables, state known limitations honestly (plaintext IPv4, gVisor splice fallback), then invite live demo and questions!',
    render: () => (
      <div className="h-full flex flex-col justify-between p-10 sm:p-14 bg-[#0F172A] text-white">
        <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-teal-300">
          <span>13 · Summary &amp; Next Steps</span>
          <span>Team 23 · Project #31</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-start my-auto">
          <div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
              Thank You — Questions &amp; Live Demo
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed mt-4">
              Every core forwarding primitive and bonus algorithm is built in pure C11, tested under sanitizers, and connected to live observability endpoints (<code className="font-mono text-teal-300">/metrics</code> &amp; <code className="font-mono text-teal-300">/api/snapshot</code>).
            </p>
          </div>
          <div className="space-y-4 text-xs sm:text-sm text-slate-300 border-l border-slate-700 pl-6">
            <div>
              <div className="text-white font-semibold mb-1">Known Limitations</div>
              <p>Plaintext IPv4 TCP; single-threaded data plane; <code className="font-mono text-xs">splice(2)</code> falls back cleanly on restricted kernels.</p>
            </div>
            <div>
              <div className="text-white font-semibold mb-1">Future Roadmap</div>
              <p>Multi-worker <code className="font-mono text-xs">SO_REUSEPORT</code>, Linux <code className="font-mono text-xs">io_uring</code>, TLS termination, and eBPF socket telemetry.</p>
            </div>
          </div>
        </div>
        <div className="border-t border-slate-700/80 pt-4 text-xs font-mono text-slate-400 flex flex-wrap justify-between gap-2">
          <span>Team 23 · Systems Programming · Project #31</span>
          <span>Slide 14 / 14</span>
        </div>
      </div>
    ),
  },
];

export function PresentationView() {
  const [idx, setIdx] = useState(0);
  const [showNotes, setShowNotes] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const printRef = useRef<HTMLDivElement>(null);

  const slide = SLIDES[idx];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setIdx((i) => Math.min(SLIDES.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement && stageRef.current) {
      await stageRef.current.requestFullscreen().catch(() => {});
    } else if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadDeck = () => {
    const printContainer = printRef.current;
    if (!printContainer) return;
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${PROJECT_META.title} — Presentation Deck (Team 23)</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet" />
<script src="https://cdn.tailwindcss.com"></script>
<script>
tailwind.config = {
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'monospace'],
        serif: ['Source Serif 4', 'Georgia', 'serif']
      },
      colors: {
        canvas: '#F8FAFC',
        surface: '#FFFFFF',
        'surface-muted': '#F1F5F9',
        line: '#E2E8F0',
        'line-strong': '#CBD5E1',
        ink: '#0F172A',
        'ink-secondary': '#475569',
        'ink-muted': '#64748B',
        accent: '#0F766E',
        'accent-hover': '#115E59',
        'accent-soft': '#F0FDFA',
        nominal: '#15803D',
        warn: '#B45309',
        fault: '#B91C1C'
      }
    }
  }
};
</script>
<style>
  body{margin:0;background:#0F172A;font-family:'Manrope',system-ui,sans-serif;color:#0F172A}
  .deck{max-width:1120px;margin:24px auto;padding:0 16px}
  .slide-wrap{aspect-ratio:16/9;overflow:hidden;border-radius:8px;box-shadow:0 20px 50px rgba(0,0,0,.35);background:#fff;margin-bottom:28px}
  .controls{position:fixed;bottom:16px;right:16px;display:flex;gap:8px;z-index:50}
  .controls button{background:#0F766E;color:#fff;border:none;padding:8px 14px;border-radius:6px;font-weight:600;font-size:12px;cursor:pointer}
  @media print{
    body{background:#fff}
    .controls{display:none}
    .deck{margin:0;padding:0;max-width:100%}
    .slide-wrap{margin:0;border-radius:0;box-shadow:none;break-after:page;page-break-after:always}
    @page{size:landscape;margin:0}
  }
</style>
</head>
<body>
<div class="controls"><button onclick="window.print()">Print / Save PDF</button></div>
<div class="deck">${printContainer.innerHTML}</div>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'TraceGate_Project31_Presentation_Team23.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2000);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="no-print bg-surface border border-line rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Presentation Deck (14 Slides · 16:9 English)</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Use arrow keys or Space to navigate · Toggle Speaker Notes · Print landscape to PDF or download standalone HTML.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => setShowNotes((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showNotes ? 'bg-accent-soft text-accent' : 'bg-surface-muted text-ink hover:bg-line'
            }`}
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            Speaker Notes
          </button>
          <button
            onClick={() => void toggleFullscreen()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-ink bg-surface-muted hover:bg-line rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {isFullscreen ? 'Exit' : 'Present'}
          </button>
          <button
            onClick={handleDownloadDeck}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-ink bg-surface-muted hover:bg-line rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {downloaded ? 'Saved HTML' : 'Download HTML'}
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-accent hover:bg-accent-hover rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print PDF
          </button>
        </div>
      </div>

      {/* Interactive Stage */}
      <div
        ref={stageRef}
        className={`no-print ${
          isFullscreen ? 'bg-[#020617] flex flex-col items-center justify-center p-6' : ''
        }`}
      >
        <div
          className={`w-full mx-auto aspect-video border border-line rounded-lg overflow-hidden shadow-xs bg-white ${
            isFullscreen ? 'max-w-[1280px]' : 'max-w-[1060px]'
          }`}
        >
          {slide.render()}
        </div>

        {/* Nav Bar */}
        <div className="max-w-[1060px] mx-auto mt-3 flex items-center justify-between gap-3">
          <button
            onClick={() => setIdx((i) => Math.max(0, i - 1))}
            disabled={idx === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink bg-surface border border-line rounded-md hover:bg-surface-muted transition-colors cursor-pointer disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          <div className="text-xs font-mono tabular-nums text-ink-secondary">
            Slide <strong className="text-ink">{idx + 1}</strong> / {SLIDES.length} — {slide.kicker}
          </div>

          <button
            onClick={() => setIdx((i) => Math.min(SLIDES.length - 1, i + 1))}
            disabled={idx === SLIDES.length - 1}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-accent hover:bg-accent-hover rounded-md transition-colors cursor-pointer disabled:opacity-40"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Speaker Notes */}
      {showNotes && (
        <section className="no-print max-w-[1060px] mx-auto bg-surface border border-line rounded-lg p-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-ink-muted mb-1">
            Speaker Notes · Slide {idx + 1}
          </div>
          <p className="text-sm text-ink-secondary leading-relaxed">{slide.notes}</p>
        </section>
      )}

      {/* Slide Jump Strip */}
      <div className="no-print max-w-[1060px] mx-auto flex gap-1.5 overflow-x-auto pb-2">
        {SLIDES.map((s, i) => (
          <button
            key={s.id}
            onClick={() => setIdx(i)}
            className={`px-3 py-1.5 text-xs font-mono rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              i === idx
                ? 'bg-accent text-white border-accent'
                : 'bg-surface text-ink-secondary border-line hover:text-ink hover:bg-surface-muted'
            }`}
          >
            {String(s.id).padStart(2, '0')}
          </button>
        ))}
      </div>

      {/* Hidden full deck used for Print-to-PDF and Standalone HTML Export */}
      <div ref={printRef} className="hidden print-slide-sheet">
        {SLIDES.map((s) => (
          <div key={s.id} className="slide-wrap print-slide">
            {s.render()}
          </div>
        ))}
      </div>
    </div>
  );
}
