import { useRef, useState } from 'react';
import { Printer, Download } from 'lucide-react';
import {
  PROJECT_META,
  TEAM_MEMBERS,
  BENCHMARK_ROWS,
  HDR_THROUGHPUT,
  DEFECTS_RESOLVED,
  TEST_MATRIX,
  REFERENCES,
} from '../data/projectDocs';
import { ArchitectureDiagram, CircuitBreakerDiagram, BenchmarkBarChartSvg } from './DocDiagrams';

export function ReportView() {
  const reportRef = useRef<HTMLDivElement>(null);
  const [downloaded, setDownloaded] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleExportHtml = () => {
    const el = reportRef.current;
    if (!el) return;
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${PROJECT_META.title} — Technical Report (Team 23)</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Manrope:wght@400;500;600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,400&display=swap" rel="stylesheet" />
<style>
  *{box-sizing:border-box}
  body{margin:0;padding:32px;background:#F8FAFC;color:#0F172A;font-family:'Source Serif 4',Georgia,serif;line-height:1.68;font-size:14.5px}
  .doc{max-width:900px;margin:0 auto;background:#fff;padding:56px 64px;border:1px solid #E2E8F0;border-radius:6px}
  h1,h2,h3,h4,th,.sans{font-family:'Manrope',system-ui,sans-serif}
  h1{font-size:32px;line-height:1.2;margin:8px 0}
  h2{font-size:19px;margin:34px 0 12px;padding-bottom:6px;border-bottom:1px solid #CBD5E1;color:#0F172A}
  h3{font-size:14.5px;margin:20px 0 8px;color:#0F766E}
  p{margin:0 0 12px;color:#1E293B}
  ul,ol{margin:0 0 12px;padding-left:22px;color:#1E293B}
  li{margin:4px 0}
  table{width:100%;border-collapse:collapse;margin:14px 0;font-family:'Manrope',sans-serif;font-size:12px}
  th,td{padding:8px 10px;border-bottom:1px solid #E2E8F0;text-align:left;vertical-align:top}
  th{background:#F8FAFC;font-weight:600;color:#334155}
  code,pre,.mono{font-family:'IBM Plex Mono',monospace}
  pre{background:#F8FAFC;border:1px solid #E2E8F0;padding:12px 14px;border-radius:4px;overflow-x:auto;font-size:11.5px;line-height:1.5}
  .eq{background:#F8FAFC;border:1px solid #E2E8F0;padding:10px 16px;text-align:center;font-family:'IBM Plex Mono',monospace;font-size:12.5px;margin:12px 0;border-radius:4px}
  .meta-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;font-family:'Manrope',sans-serif;font-size:12.5px;margin:18px 0}
  .meta-label{color:#64748B}
  .caption{font-family:'Manrope',sans-serif;font-size:11.5px;color:#64748B;text-align:center;margin-top:6px;font-style:italic}
  .cover{border-bottom:2px solid #0F172A;padding-bottom:28px;margin-bottom:28px}
  .kicker{font-family:'Manrope',sans-serif;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#0F766E}
  .text-right{text-align:right}
  .ok{color:#15803D;font-weight:600}
  @media print{
    body{padding:0;background:#fff}
    .doc{border:none;padding:0;max-width:100%}
    .print-break-before{break-before:page;page-break-before:always}
    .print-avoid-break{break-inside:avoid;page-break-inside:avoid}
  }
</style>
</head>
<body><div class="doc">${el.innerHTML}</div></body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'TraceGate_Project31_Technical_Report_Team23.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="no-print bg-surface border border-line rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Technical Report (English · Publication Format)</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Covers all sections required by Catalog Chapter 1.2.1 · Team 23 · Print directly to A4/Letter PDF or export standalone HTML.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleExportHtml}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink bg-surface-muted hover:bg-line rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {downloaded ? 'Saved HTML' : 'Download HTML Report'}
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-accent hover:bg-accent-hover rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Report Sheet */}
      <article
        ref={reportRef}
        className="bg-surface border border-line rounded-lg mx-auto max-w-[920px] px-6 sm:px-14 py-10 sm:py-14 text-ink font-serif leading-[1.72] text-[15px]"
      >
        {/* Title Page / Cover */}
        <header className="cover border-b-2 border-ink pb-8 mb-8">
          <div className="kicker font-sans text-[11px] font-bold tracking-[0.14em] uppercase text-accent">
            {PROJECT_META.course} · Project #{PROJECT_META.number} · {PROJECT_META.teamNumber}
          </div>
          <h1 className="font-sans text-3xl sm:text-4xl font-bold tracking-tight text-ink mt-3 leading-tight text-balance">
            {PROJECT_META.title}
          </h1>
          <p className="font-serif text-base sm:text-lg text-ink-secondary mt-3 leading-relaxed">
            {PROJECT_META.subtitle}
          </p>

          <dl className="meta-grid grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 mt-7 font-sans text-xs">
            <div className="flex justify-between gap-2 border-b border-line py-1.5">
              <dt className="text-ink-muted">Catalog Classification</dt>
              <dd className="font-medium text-ink text-right">{PROJECT_META.level}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-line py-1.5">
              <dt className="text-ink-muted">Defense Schedule</dt>
              <dd className="font-medium text-ink text-right">{PROJECT_META.defenseSlot}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-line py-1.5">
              <dt className="text-ink-muted">Implementation Language</dt>
              <dd className="font-medium text-ink text-right">Pure C11 (POSIX / Linux epoll)</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-line py-1.5">
              <dt className="text-ink-muted">Verification Target</dt>
              <dd className="font-medium text-nominal text-right">ASan / UBSan · -Werror Clean</dd>
            </div>
          </dl>

          {/* Team Table */}
          <div className="mt-7 print-avoid-break">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-2.5">
              Team 23 Roster &amp; Module Ownership
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full font-sans text-xs border-collapse">
                <thead>
                  <tr className="bg-canvas border-y border-line text-left text-ink-secondary">
                    <th className="py-2 px-2.5 font-semibold">#</th>
                    <th className="py-2 px-2.5 font-semibold">Student Name</th>
                    <th className="py-2 px-2.5 font-semibold">Student ID</th>
                    <th className="py-2 px-2.5 font-semibold">Primary Engineering Responsibility</th>
                    <th className="py-2 px-2.5 font-semibold">Modules</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {TEAM_MEMBERS.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2 px-2.5 font-mono text-ink-muted">{m.index}</td>
                      <td className="py-2 px-2.5 font-semibold text-ink">{m.name}</td>
                      <td className="py-2 px-2.5 font-mono tabular-nums text-ink-secondary">{m.id}</td>
                      <td className="py-2 px-2.5 text-ink-secondary">{m.role}</td>
                      <td className="py-2 px-2.5 font-mono text-[11px] text-ink-muted">{m.modules}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </header>

        {/* Abstract */}
        <section className="print-avoid-break mb-8">
          <h2 className="font-sans text-lg font-bold text-ink border-b border-line-strong pb-1.5 mb-3">
            Abstract
          </h2>
          <p className="text-ink-secondary">
            Modern distributed services rely on Layer-4 TCP proxies to decouple clients from heterogeneous upstream pools while maintaining real-time visibility into latency, throughput, and fault modes. Naive thread-per-connection proxies suffer severe memory amplification and context-switching overhead, whereas naive monitoring stores unbounded latency samples or relies on static thresholds that fail under subtle drift. This report presents <strong>TraceGate</strong> (Systems Programming Project #31), a zero-dependency <strong>C11 TCP proxy</strong> built directly on Linux <code className="font-mono text-[13px]">epoll(7)</code> non-blocking sockets. Beyond RFC-compliant half-close (<code className="font-mono text-[13px]">SHUT_WR</code>) forwarding and explicit TCP backpressure, TraceGate integrates four applied systems algorithms: (1) an <strong>O(1) lock-free log-linear HDR histogram</strong> covering nine orders of magnitude in 3,744 bytes, (2) a streaming <strong>Welford + EWMA + Page CUSUM</strong> latency drift detector, (3) <strong>Power-of-Two-Choices with Peak-EWMA</strong> latency-aware load balancing paired with an exponential-backoff Circuit Breaker, and (4) an optional Linux <strong><code className="font-mono text-[13px]">splice(2)</code> zero-copy fast path</strong> with transparent runtime fallback. Empirical evaluation demonstrates <strong>121.35 million histogram updates per second</strong> (8.2 ns/op) and a <strong>12.6&times; reduction in p99 tail latency</strong> (14.08 ms &rarr; 1.12 ms) under a single degraded backend node.
          </p>
        </section>

        {/* 1. Overview & Scope */}
        <section className="mb-8">
          <h2 className="font-sans text-lg font-bold text-ink border-b border-line-strong pb-1.5 mb-3">
            1. Project Overview, Problem Statement &amp; Scope
          </h2>
          <p className="mb-3">
            A TCP proxy operates as a transparent byte-stream intermediary between downstream clients and upstream target servers. Unlike stateless packet forwarders, a production-grade Layer-4 proxy must preserve full-duplex transport semantics (partial reads/writes, <code className="font-mono text-[13px]">EAGAIN</code> pacing, and unidirectional <code className="font-mono text-[13px]">FIN</code> propagation) while simultaneously measuring operational health with negligible latency overhead.
          </p>
          <p className="mb-3">
            <strong>Purpose &amp; Intended Users:</strong> TraceGate targets systems engineers, SRE teams, and course evaluators requiring a lightweight, inspectable, self-contained C11 proxy that demonstrates OS-level I/O multiplexing, deterministic memory bounds, algorithmic observability, and reproducible fault-injection testing.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-sans text-xs mt-4 print-avoid-break">
            <div className="border border-line rounded-md p-4 bg-canvas">
              <h3 className="font-semibold text-ink mb-2">In Scope (Implemented)</h3>
              <ul className="space-y-1.5 text-ink-secondary list-disc pl-4">
                <li>Single-threaded non-blocking <code className="font-mono">epoll</code> TCP proxy (IPv4).</li>
                <li>Multi-backend routing with automatic retry failover (<code className="font-mono">tried_mask</code>).</li>
                <li>Fixed 64 KiB circular ring buffers &amp; <code className="font-mono">EPOLLIN/EPOLLRDHUP</code> backpressure.</li>
                <li>HDR histogram, Welford + EWMA + CUSUM, P2C-EWMA, Circuit Breaker.</li>
                <li>Monotonic token-bucket rate limiter &amp; <code className="font-mono">splice(2)</code> fallback path.</li>
                <li>Embedded HTTP/1.1 admin server exposing JSON &amp; Prometheus metrics.</li>
              </ul>
            </div>
            <div className="border border-line rounded-md p-4 bg-canvas">
              <h3 className="font-semibold text-ink mb-2">Out of Scope (Intentional)</h3>
              <ul className="space-y-1.5 text-ink-secondary list-disc pl-4">
                <li>TLS/SSL termination (requires external OpenSSL/BoringSSL).</li>
                <li>Layer-7 protocol parsing (HTTP/2 multiplexing, gRPC frames).</li>
                <li>Kernel-space eBPF / XDP packet redirection.</li>
                <li>Distributed consensus across multiple proxy replicas.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* 2. Requirements & Use Cases */}
        <section className="mb-8 print-avoid-break">
          <h2 className="font-sans text-lg font-bold text-ink border-b border-line-strong pb-1.5 mb-3">
            2. Requirements &amp; Representative Use Cases
          </h2>
          <table className="w-full font-sans text-xs border-collapse">
            <thead>
              <tr className="bg-canvas border-y border-line text-left text-ink-secondary">
                <th className="py-2 px-2.5 font-semibold w-20">ID</th>
                <th className="py-2 px-2.5 font-semibold w-28">Category</th>
                <th className="py-2 px-2.5 font-semibold">Requirement Specification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr><td className="py-2 px-2.5 font-mono">FR-01</td><td className="py-2 px-2.5">Forwarding</td><td className="py-2 px-2.5">Accept concurrent TCP clients and transparently relay bytes bidirectionally with exact preservation of payload order and length.</td></tr>
              <tr><td className="py-2 px-2.5 font-mono">FR-02</td><td className="py-2 px-2.5">Half-Close</td><td className="py-2 px-2.5">Propagate <code className="font-mono">shutdown(fd, SHUT_WR)</code> only after the corresponding direction&apos;s buffer is completely drained.</td></tr>
              <tr><td className="py-2 px-2.5 font-mono">FR-03</td><td className="py-2 px-2.5">Routing</td><td className="py-2 px-2.5">Support runtime switching across <code className="font-mono">round_robin</code>, <code className="font-mono">least_conn</code>, and <code className="font-mono">p2c_ewma</code> with per-connection failover exclusion.</td></tr>
              <tr><td className="py-2 px-2.5 font-mono">FR-04</td><td className="py-2 px-2.5">Telemetry</td><td className="py-2 px-2.5">Record connection counts, bytes in/out, connect RTT, TTFB, and e2e latency; expose <code className="font-mono">/api/snapshot</code> and Prometheus <code className="font-mono">/metrics</code>.</td></tr>
              <tr><td className="py-2 px-2.5 font-mono">FR-05</td><td className="py-2 px-2.5">Shaping</td><td className="py-2 px-2.5">Enforce configurable global bandwidth limits via monotonic-clock token bucket without exceeding granted quota.</td></tr>
              <tr><td className="py-2 px-2.5 font-mono">NFR-01</td><td className="py-2 px-2.5">Memory</td><td className="py-2 px-2.5">O(1) memory per observability subsystem and bounded 128 KiB buffer ceiling per active connection (<code className="font-mono">TG_MAX_CONNECTIONS = 4096</code>).</td></tr>
              <tr><td className="py-2 px-2.5 font-mono">NFR-02</td><td className="py-2 px-2.5">Safety</td><td className="py-2 px-2.5">Compile cleanly under <code className="font-mono">-Wall -Wextra -Werror</code> and pass AddressSanitizer / UndefinedBehaviorSanitizer with zero findings.</td></tr>
              <tr><td className="py-2 px-2.5 font-mono">NFR-03</td><td className="py-2 px-2.5">Resilience</td><td className="py-2 px-2.5">Ignore <code className="font-mono">SIGPIPE</code>, guard against NTP jumps via <code className="font-mono">CLOCK_MONOTONIC</code>, and isolate failing backends via Circuit Breaker.</td></tr>
            </tbody>
          </table>
          <p className="text-sm text-ink-secondary mt-3">
            <strong>Representative Use Cases:</strong> (a) Transparent sidecar proxy measuring upstream p99 latency regressions; (b) Protecting healthy pool replicas during a single-node GC pause or noisy-neighbor spike; (c) Safe traffic shaping and slow-consumer isolation preventing out-of-memory failures; (d) Live Prometheus scraping into observability stacks.
          </p>
        </section>

        {/* 3. Design & Architecture */}
        <section className="mb-8 print-break-before">
          <h2 className="font-sans text-lg font-bold text-ink border-b border-line-strong pb-1.5 mb-3">
            3. System Design &amp; Architecture
          </h2>
          <p className="mb-4">
            TraceGate separates its <strong>data plane</strong> (a single-threaded non-blocking <code className="font-mono text-[13px]">epoll</code> event loop handling thousands of multiplexed sockets without thread-per-connection stack overhead) from its <strong>control/observability plane</strong> (a dedicated POSIX thread serving HTTP/1.1 JSON and Prometheus scrapes on <code className="font-mono text-[13px]">127.0.0.1:9090</code>). Shared metrics snapshots are synchronized via a coarse-grained <code className="font-mono text-[13px]">pthread_mutex_t</code>, while HDR histogram hot-path updates use lock-free C11 atomics (<code className="font-mono text-[13px]">_Atomic uint64_t</code>).
          </p>
          <div className="border border-line rounded-md p-4 bg-white print-avoid-break">
            <ArchitectureDiagram />
            <div className="caption font-sans text-xs text-ink-muted italic text-center mt-2">
              Fig. 1 — TraceGate C11 process architecture separating the single-threaded epoll data plane from the embedded HTTP/1.1 admin thread and upstream pool.
            </div>
          </div>

          <h3 className="font-sans text-sm font-bold text-accent mt-6 mb-2">
            3.1 Component Responsibilities
          </h3>
          <ul className="space-y-1.5 text-sm text-ink-secondary list-disc pl-5">
            <li><code className="font-mono text-[12.5px] text-ink">proxy.c</code> — Non-blocking <code className="font-mono text-[12.5px]">accept4</code> loop, LSB pointer tagging, bidirectional ring-buffer / <code className="font-mono text-[12.5px]">splice(2)</code> forwarding, half-close propagation, timeout sweeps, and deferred connection teardown.</li>
            <li><code className="font-mono text-[12.5px] text-ink">ringbuf.c</code> — Fixed 64 KiB circular FIFO buffer performing O(1) wrap-around reads/writes directly against socket descriptors with quota clamping (<code className="font-mono text-[12.5px]">tg_ringbuf_write_fd_max</code>).</li>
            <li><code className="font-mono text-[12.5px] text-ink">hdr_histogram.c</code> — Log-linear sub-bucket latency tracker for connect RTT, TTFB, and end-to-end session duration.</li>
            <li><code className="font-mono text-[12.5px] text-ink">anomaly.c</code> — Online statistical drift detector combining Welford variance, EWMA baseline, and Page&apos;s one-sided CUSUM test.</li>
            <li><code className="font-mono text-[12.5px] text-ink">balancer.c</code> — Runtime-selectable Round-Robin, Least-Connections, and P2C-EWMA router with per-backend 3-state Circuit Breaker.</li>
            <li><code className="font-mono text-[12.5px] text-ink">ratelimit.c</code> — Monotonic-clock token bucket supporting configurable burst capacity (250 ms window, min 16 KiB).</li>
            <li><code className="font-mono text-[12.5px] text-ink">metrics.c / metrics_http.c</code> — Rolling 60 s time-series ring buffer, last-32 connection log, Prometheus text exposition, and JSON control API.</li>
          </ul>
        </section>

        {/* 4. Core Systems Implementation Details */}
        <section className="mb-8">
          <h2 className="font-sans text-lg font-bold text-ink border-b border-line-strong pb-1.5 mb-3">
            4. Core Systems Implementation &amp; Defect Remediation
          </h2>

          <h3 className="font-sans text-sm font-bold text-accent mt-4 mb-2">
            4.1 Zero-Overhead Event Demultiplexing (LSB Pointer Tagging)
          </h3>
          <p className="text-sm mb-2">
            Because heap-allocated <code className="font-mono text-[12.5px]">tg_conn_t</code> structs are at least 8-byte aligned, their least-significant bit is guaranteed zero. TraceGate encodes the socket direction directly inside <code className="font-mono text-[12.5px]">epoll_event.data.ptr</code> (0 = client socket, 1 = upstream socket), eliminating per-fd lookup tables or wrapper allocations:
          </p>
          <pre className="font-mono text-[11.5px] leading-relaxed bg-canvas border border-line rounded p-3.5 overflow-x-auto mb-4 print-avoid-break">{`#define TG_EV_TAG_LISTEN        ((void *)0x1)
#define TG_EV_ENCODE(c, is_up)  ((void *)(((uintptr_t)(c)) | ((uintptr_t)((is_up) ? 1 : 0))))
#define TG_EV_CONN(ptr)         ((tg_conn_t *)(((uintptr_t)(ptr)) & ~(uintptr_t)1))
#define TG_EV_IS_UP(ptr)        ((((uintptr_t)(ptr)) & 1U) != 0)`}</pre>

          <h3 className="font-sans text-sm font-bold text-accent mt-4 mb-2">
            4.2 Critical Engineering Defects Identified &amp; Resolved
          </h3>
          <p className="text-sm text-ink-secondary mb-3">
            Systematic code review and stress testing uncovered five real systems and compliance defects. Table 2 documents each defect, root cause, and implemented remediation.
          </p>
          <table className="w-full font-sans text-xs border-collapse print-avoid-break">
            <thead>
              <tr className="bg-canvas border-y border-line text-left text-ink-secondary">
                <th className="py-2 px-2.5 font-semibold w-18">ID</th>
                <th className="py-2 px-2.5 font-semibold w-22">Severity</th>
                <th className="py-2 px-2.5 font-semibold w-40">Component</th>
                <th className="py-2 px-2.5 font-semibold">Defect &amp; Remediation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {DEFECTS_RESOLVED.map((d) => (
                <tr key={d.id}>
                  <td className="py-2.5 px-2.5 font-mono text-ink-muted">{d.id}</td>
                  <td className="py-2.5 px-2.5 font-semibold text-ink">{d.severity}</td>
                  <td className="py-2.5 px-2.5 font-mono text-[11px] text-ink-secondary">{d.component}</td>
                  <td className="py-2.5 px-2.5 text-ink-secondary">
                    <div className="text-ink font-medium">{d.issue}</div>
                    <div className="mt-1"><strong>Fix:</strong> {d.fix}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* 5. Bonus Research Algorithms */}
        <section className="mb-8 print-break-before">
          <h2 className="font-sans text-lg font-bold text-ink border-b border-line-strong pb-1.5 mb-3">
            5. Applied Research &amp; Bonus Algorithms
          </h2>
          <p className="mb-4 text-sm text-ink-secondary">
            To satisfy the bonus criterion with genuine algorithmic rigor rather than superficial UI features, TraceGate implements four textbook/research-grade algorithms directly in C11, each operating in <strong>O(1) time on the hot path</strong> and bounded memory.
          </p>

          <h3 className="font-sans text-sm font-bold text-accent mt-4 mb-1.5">
            5.1 HDR-Style Log-Linear Latency Histogram (Gil Tene Principle) [1]
          </h3>
          <p className="text-sm mb-2">
            Storing raw latency samples consumes O(N) memory and sorting requires O(N log N) time. Instead, each microsecond observation <code className="font-mono text-[12.5px]">v</code> is mapped in a single CPU instruction (<code className="font-mono text-[12.5px]">__builtin_clzll</code>) into an exponential octave subdivided into 2<sup>4</sup> = 16 linear sub-buckets:
          </p>
          <div className="eq font-mono text-xs bg-canvas border border-line rounded py-2.5 px-4 text-center my-2.5">
            msb = 63 − clz(v), &nbsp; octave = msb − 4, &nbsp; sub = (v ≫ octave) &amp; 0xF, &nbsp; idx = (octave + 1)·16 + sub
          </div>
          <p className="text-sm text-ink-secondary">
            This spans <strong>1 &micro;s to &gt;35 minutes</strong> inside <strong>464 atomic buckets (3,744 bytes total)</strong> with bounded worst-case relative error &le;3.1% (~1.6% using bucket midpoints) and lock-free CAS loops for exact <code className="font-mono text-[12.5px]">min_us</code> and <code className="font-mono text-[12.5px]">max_us</code>.
          </p>

          <h3 className="font-sans text-sm font-bold text-accent mt-5 mb-1.5">
            5.2 Online Drift &amp; Anomaly Detection: Welford + EWMA + Page CUSUM [2][3]
          </h3>
          <p className="text-sm mb-2">
            During warmup (20 samples), Welford&apos;s recurrence computes numerically stable running mean and variance without catastrophic cancellation. Subsequent observations update a fast EWMA (&alpha; = 0.20) and feed Page&apos;s one-sided CUSUM accumulator with slack k = 0.5&sigma; and alarm threshold h = 5.0&sigma;:
          </p>
          <div className="eq font-mono text-xs bg-canvas border border-line rounded py-2.5 px-4 text-center my-2.5">
            zₜ = (xₜ − &mu;₀) / max(&sigma;₀, floor) &nbsp;&nbsp;|&nbsp;&nbsp; Sₜ = max(0, Sₜ₋₁ + (zₜ − k)) &nbsp;&nbsp;|&nbsp;&nbsp; Alarm iff Sₜ &ge; h
          </div>
          <p className="text-sm text-ink-secondary">
            A single isolated spike fails to push Sₜ past h, preventing false alarms, while a sustained latency regression (e.g., 1.0 ms &rarr; 2.5 ms) accumulates linearly and triggers an alert reliably.
          </p>

          <h3 className="font-sans text-sm font-bold text-accent mt-5 mb-1.5">
            5.3 Adaptive P2C-EWMA Load Balancing &amp; Circuit Breaker [4][5]
          </h3>
          <p className="text-sm mb-2">
            By Mitzenmacher&apos;s Power-of-Two-Choices theorem, sampling two eligible backends uniformly at random via <code className="font-mono text-[12.5px]">xorshift64*</code> and choosing the lower load score cuts maximum queue length exponentially. Each backend tracks an asymmetric <strong>Peak-EWMA</strong> RTT (instant upward jump on spikes, exponential decay <code className="font-mono text-[12.5px]">exp(-dt / &tau;)</code> on recovery):
          </p>
          <div className="eq font-mono text-xs bg-canvas border border-line rounded py-2.5 px-4 text-center my-2.5">
            score(b) = (active_conns(b) + 1) &times; max(PeakEWMA_RTT(b), 100 &micro;s)
          </div>
          <div className="border border-line rounded-md p-4 bg-white my-4 print-avoid-break">
            <CircuitBreakerDiagram />
            <div className="caption font-sans text-xs text-ink-muted italic text-center mt-1">
              Fig. 2 — Per-backend 3-state Circuit Breaker with exponential cooldown backoff (3 s &rarr; 6 s &rarr; 12 s &hellip; capped at 30 s).
            </div>
          </div>

          <h3 className="font-sans text-sm font-bold text-accent mt-5 mb-1.5">
            5.4 Linux <code className="font-mono text-[13px]">splice(2)</code> Zero-Copy Fast Path with Graceful Fallback
          </h3>
          <p className="text-sm text-ink-secondary">
            When enabled without active rate limiting, TraceGate allocates non-blocking kernel pipe pairs (<code className="font-mono text-[12.5px]">pipe2</code>) and invokes <code className="font-mono text-[12.5px]">splice(2)</code> with <code className="font-mono text-[12.5px]">SPLICE_F_MOVE | SPLICE_F_NONBLOCK</code> to transfer pages directly between socket buffers inside the kernel. If a restricted container kernel (e.g., gVisor) returns <code className="font-mono text-[12.5px]">EINVAL</code> or <code className="font-mono text-[12.5px]">ENOSYS</code>, the connection transparently falls back to user-space ring buffers mid-flight without losing a byte while incrementing <code className="font-mono text-[12.5px]">zero_copy_fallbacks</code>.
          </p>

          <table className="w-full font-sans text-xs border-collapse mt-4 print-avoid-break">
            <thead>
              <tr className="bg-canvas border-y border-line text-left text-ink-secondary">
                <th className="py-2 px-2.5 font-semibold">Algorithm</th>
                <th className="py-2 px-2.5 font-semibold">Hot-Path Time</th>
                <th className="py-2 px-2.5 font-semibold">Space Complexity</th>
                <th className="py-2 px-2.5 font-semibold">Concurrency Model</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr><td className="py-2 px-2.5 font-medium">HDR Log-Linear Histogram</td><td className="py-2 px-2.5 font-mono">O(1)</td><td className="py-2 px-2.5 font-mono">3,744 B fixed</td><td className="py-2 px-2.5">Lock-free atomics / CAS</td></tr>
              <tr><td className="py-2 px-2.5 font-medium">Welford + EWMA + CUSUM</td><td className="py-2 px-2.5 font-mono">O(1)</td><td className="py-2 px-2.5 font-mono">O(1) (~144 B)</td><td className="py-2 px-2.5">Snapshot mutex</td></tr>
              <tr><td className="py-2 px-2.5 font-medium">P2C-EWMA Balancer</td><td className="py-2 px-2.5 font-mono">O(1)</td><td className="py-2 px-2.5 font-mono">O(B) backends</td><td className="py-2 px-2.5">Snapshot mutex</td></tr>
              <tr><td className="py-2 px-2.5 font-medium">Circular Ring Buffer</td><td className="py-2 px-2.5 font-mono">O(1)</td><td className="py-2 px-2.5 font-mono">64 KiB / dir</td><td className="py-2 px-2.5">Single-thread event loop</td></tr>
              <tr><td className="py-2 px-2.5 font-medium">Token Bucket Limiter</td><td className="py-2 px-2.5 font-mono">O(1)</td><td className="py-2 px-2.5 font-mono">O(1) (~48 B)</td><td className="py-2 px-2.5">Snapshot mutex</td></tr>
            </tbody>
          </table>
        </section>

        {/* 6. GUI Design & Operation */}
        <section className="mb-8 print-avoid-break">
          <h2 className="font-sans text-lg font-bold text-ink border-b border-line-strong pb-1.5 mb-3">
            6. Graphical User Interface (GUI) Design &amp; Communication
          </h2>
          <p className="text-sm text-ink-secondary mb-2">
            To satisfy both Catalog Deliverable 3 (a real connected GUI) and the strict C/Rust/Go language requirement, the control architecture decouples the C11 proxy daemon from the visualization layer through a clean local HTTP/1.1 contract on <code className="font-mono text-[12.5px]">127.0.0.1:9090</code>. In the hardened repository submission, a standalone pure-C launcher (<code className="font-mono text-[12.5px]">tools/tg_gui.c</code>, started via <code className="font-mono text-[12.5px]">make gui</code>) spawns the proxy and local echo backends and serves the single-file dashboard (<code className="font-mono text-[12.5px]">gui/dashboard.html</code>) at <code className="font-mono text-[12.5px]">http://127.0.0.1:3000</code> with zero external runtime frameworks.
          </p>
          <p className="text-sm text-ink-secondary">
            Evaluators can inspect live HDR percentiles, CUSUM drift alerts, active/completed session traces, and Prometheus scrapes, while interactively switching load-balancing policies, toggling <code className="font-mono text-[12.5px]">splice(2)</code> mode, injecting backend latency spikes, throttling bandwidth, triggering slow-reader backpressure, and executing the C test suites directly.
          </p>
        </section>

        {/* 7. Testing & Empirical Results */}
        <section className="mb-8 print-break-before">
          <h2 className="font-sans text-lg font-bold text-ink border-b border-line-strong pb-1.5 mb-3">
            7. Testing, Sanitizer Verification &amp; Benchmark Results
          </h2>
          <p className="text-sm text-ink-secondary mb-3">
            <strong>Test Environment:</strong> Linux x86_64 container kernel 4.19.0 (gVisor), <code className="font-mono text-[12.5px]">gcc 12.2.0</code>, flags <code className="font-mono text-[12.5px]">-std=c11 -O2 -Wall -Wextra -Werror -pthread -lm</code>. All core unit and integration suites also passed under <code className="font-mono text-[12.5px]">-fsanitize=address,undefined</code> with zero memory leaks, zero use-after-free, and zero undefined behavior.
          </p>

          <table className="w-full font-sans text-xs border-collapse mb-6 print-avoid-break">
            <thead>
              <tr className="bg-canvas border-y border-line text-left text-ink-secondary">
                <th className="py-2 px-2.5 font-semibold">Suite</th>
                <th className="py-2 px-2.5 font-semibold">Test Case</th>
                <th className="py-2 px-2.5 font-semibold">Type</th>
                <th className="py-2 px-2.5 font-semibold">Status</th>
                <th className="py-2 px-2.5 font-semibold">Coverage / Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {TEST_MATRIX.map((t) => (
                <tr key={t.name}>
                  <td className="py-2 px-2.5 font-mono text-[11px] text-ink-muted">{t.suite}</td>
                  <td className="py-2 px-2.5 font-mono text-[11px] text-ink">{t.name}</td>
                  <td className="py-2 px-2.5 text-ink-secondary">{t.type}</td>
                  <td className="py-2 px-2.5 font-semibold text-nominal">{t.result}</td>
                  <td className="py-2 px-2.5 text-ink-secondary">{t.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3 className="font-sans text-sm font-bold text-accent mt-4 mb-2">
            7.1 Empirical Load-Balancing Benchmark (20,000 Requests, 1 Degraded Node @ 14 ms)
          </h3>
          <div className="border border-line rounded-md p-4 bg-white print-avoid-break">
            <BenchmarkBarChartSvg />
            <div className="caption font-sans text-xs text-ink-muted italic text-center mt-1">
              Fig. 3 — Tail latency comparison measured by bin/bench_proxy across 20,000 requests on a 4-node cluster where node-d exhibits 14 ms RTT vs. 0.8–1.0 ms healthy nodes.
            </div>
          </div>

          <table className="w-full font-sans text-xs border-collapse mt-4 print-avoid-break">
            <thead>
              <tr className="bg-canvas border-y border-line text-left text-ink-secondary">
                <th className="py-2 px-2.5 font-semibold">Policy</th>
                <th className="py-2 px-2.5 font-semibold text-right">p50 (&micro;s)</th>
                <th className="py-2 px-2.5 font-semibold text-right">p95 (&micro;s)</th>
                <th className="py-2 px-2.5 font-semibold text-right">p99 (&micro;s)</th>
                <th className="py-2 px-2.5 font-semibold text-right">Mean (&micro;s)</th>
                <th className="py-2 px-2.5 font-semibold text-right">Degraded Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line font-mono tabular-nums">
              {BENCHMARK_ROWS.map((r) => (
                <tr key={r.policy} className={r.policy === 'P2C-EWMA' ? 'bg-accent-soft font-semibold' : ''}>
                  <td className="py-2 px-2.5 font-sans text-ink">{r.policy}</td>
                  <td className="py-2 px-2.5 text-right">{r.p50.toLocaleString()}</td>
                  <td className="py-2 px-2.5 text-right">{r.p95.toLocaleString()}</td>
                  <td className="py-2 px-2.5 text-right">{r.p99.toLocaleString()}</td>
                  <td className="py-2 px-2.5 text-right">{r.mean.toFixed(1)}</td>
                  <td className="py-2 px-2.5 text-right">{r.slowShare.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>

          <p className="text-sm text-ink-secondary mt-3">
            <strong>Key Quantitative Findings:</strong> P2C-EWMA reduced <strong>p99 tail latency by 12.6&times;</strong> (14,080 &micro;s &rarr; 1,120 &micro;s) and mean latency by <strong>4.5&times;</strong> (4,249.5 &micro;s &rarr; 942.9 &micro;s) by steering traffic away from the degraded node (0.0% share vs. 25.0%). Standalone HDR histogram throughput reached <strong>{HDR_THROUGHPUT.mops}</strong> ({HDR_THROUGHPUT.nsPerOp}) in a fixed struct size of <strong>{HDR_THROUGHPUT.structBytes}</strong>.
          </p>
        </section>

        {/* 8. Build & Run Instructions */}
        <section className="mb-8 print-avoid-break">
          <h2 className="font-sans text-lg font-bold text-ink border-b border-line-strong pb-1.5 mb-3">
            8. Build, Run &amp; Reproducible Evaluation
          </h2>
          <pre className="font-mono text-[11.5px] leading-relaxed bg-canvas border border-line rounded p-3.5 overflow-x-auto">{`# 1. Build proxy, unit tests, integration tests, and benchmark (-Wall -Wextra -Werror)
make

# 2. Run automated tests and benchmark
make test
make bench

# 3. Launch proxy manually (example 3-backend cluster)
./bin/tcp_proxy \\
  --listen 127.0.0.1:8080 \\
  --admin  127.0.0.1:9090 \\
  --backend alpha=127.0.0.1:9101 \\
  --backend beta=127.0.0.1:9102 \\
  --backend gamma=127.0.0.1:9103 \\
  --policy p2c_ewma

# 4. Query observability endpoints
curl http://127.0.0.1:9090/health
curl http://127.0.0.1:9090/metrics
curl http://127.0.0.1:9090/api/snapshot`}</pre>
        </section>

        {/* 9. Conclusion & Future Work */}
        <section className="mb-8 print-avoid-break">
          <h2 className="font-sans text-lg font-bold text-ink border-b border-line-strong pb-1.5 mb-3">
            9. Conclusion, Limitations &amp; Future Work
          </h2>
          <p className="text-sm text-ink-secondary mb-3">
            TraceGate demonstrates that disciplined C11 systems programming can deliver both wire-level TCP correctness and research-grade statistical observability within a tiny, auditable footprint. Resolving the rate-limiter clamping, <code className="font-mono text-[12.5px]">EPOLLRDHUP</code> backpressure spin, and deferred-free lifetime bugs reinforced rigorous reasoning about OS kernel contracts and memory safety.
          </p>
          <p className="text-sm text-ink-secondary">
            <strong>Known Limitations:</strong> Plaintext IPv4 TCP only; single-threaded data plane; restricted container kernels (e.g., gVisor) fall back from <code className="font-mono text-[12.5px]">splice(2)</code> to user-space ring buffers. <strong>Future Work:</strong> Multi-worker scaling with <code className="font-mono text-[12.5px]">SO_REUSEPORT</code>, asynchronous <code className="font-mono text-[12.5px]">io_uring</code> submission rings, TLS termination via OpenSSL, and IPv6 dual-stack support.
          </p>
        </section>

        {/* 10. References */}
        <section className="print-avoid-break">
          <h2 className="font-sans text-lg font-bold text-ink border-b border-line-strong pb-1.5 mb-3">
            10. References
          </h2>
          <ol className="space-y-1.5 text-xs font-sans text-ink-secondary list-none pl-0">
            {REFERENCES.map((r) => (
              <li key={r.key} className="flex gap-2.5">
                <span className="font-mono text-ink-muted shrink-0">{r.key}</span>
                <span>{r.cite}</span>
              </li>
            ))}
          </ol>
        </section>
      </article>
    </div>
  );
}
