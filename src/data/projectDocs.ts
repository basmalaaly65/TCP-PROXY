export const PROJECT_META = {
  number: '31',
  title: 'TraceGate: TCP Proxy with Observability',
  subtitle: 'Non-Blocking C11 epoll Forwarding Engine with O(1) Latency Histograms, CUSUM Drift Detection, and P2C-EWMA Load Balancing',
  course: 'Systems Programming',
  teamNumber: 'Team 23',
  defenseSlot: 'Sunday, 20 December 2026 · 10:15',
  level: 'Advanced (Part I, Section 6.3)',
  language: 'Pure C11 (POSIX / Linux epoll, zero external libraries)',
  compilerFlags: 'gcc -std=c11 -O2 -Wall -Wextra -Werror -D_GNU_SOURCE -pthread -lm',
};

export interface TeamMember {
  index: number;
  name: string;
  id: string;
  role: string;
  modules: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    index: 1,
    name: 'Basmala Aly Radwan',
    id: '692501191',
    role: 'Team Lead · P2C-EWMA Load Balancer, Circuit Breaker & Integration',
    modules: 'src/balancer.c, src/balancer.h, src/main.c',
  },
  {
    index: 2,
    name: 'Johnathan Kamel Moures',
    id: '692400731',
    role: 'Core epoll Event Loop, Socket Lifecycle & Memory Safety',
    modules: 'src/proxy.c, src/proxy.h',
  },
  {
    index: 3,
    name: 'Ahmed Wael Mohammed',
    id: '692500243',
    role: 'Observability Pipeline, HDR Histogram & HTTP/Prometheus Server',
    modules: 'src/hdr_histogram.c, src/metrics.c, src/metrics_http.c',
  },
  {
    index: 4,
    name: 'Adham Alaa Hosny',
    id: '692500447',
    role: 'Token-Bucket Limiter, Ring Buffer Flow Control & Zero-Copy Splice',
    modules: 'src/ratelimit.c, src/ringbuf.c, splice(2) path',
  },
  {
    index: 5,
    name: 'Hamza Shreif Mahmoud',
    id: '692400679',
    role: 'Ring Buffer Tests & Sanitizer Verification',
    modules: 'tests/test_algorithms.c, tests/test_proxy.c',
  },
  {
    index: 6,
    name: 'Mahmoud Eldesouky',
    id: '692400706',
    role: 'Latency Benchmarking & Results Collection',
    modules: 'benchmarks/bench_proxy.c',
  },
  {
    index: 7,
    name: 'Zakaria Ahmed Zakaria',
    id: '692400745',
    role: 'CUSUM & Welford Drift Detection Module',
    modules: 'src/anomaly.c, src/anomaly.h',
  },
  {
    index: 8,
    name: 'Mariam Ehab',
    id: '692501199',
    role: 'Dashboard Interface & Technical Documentation',
    modules: 'gui/dashboard.html, README.md',
  },
];

export const BENCHMARK_ROWS = [
  { policy: 'Round-Robin', p50: 1056, p95: 14080, p99: 14080, mean: 4249.5, slowShare: 25.0 },
  { policy: 'Least-Conn',  p50: 1056, p95: 14080, p99: 14080, mean: 4249.5, slowShare: 25.0 },
  { policy: 'P2C-EWMA',    p50: 944,  p95: 1120,  p99: 1120,  mean: 942.9,  slowShare: 0.0  },
];

export const HDR_THROUGHPUT = {
  mops: '121.35 M ops/sec',
  nsPerOp: '8.2 ns/op',
  structBytes: '3,744 bytes',
  buckets: 464,
};

export const DEFECTS_RESOLVED = [
  {
    id: 'DEF-01',
    severity: 'Critical',
    component: 'src/proxy.c & src/ringbuf.c',
    issue: 'Token-bucket rate limiter over-wrote entire ring buffer even when the returned byte quota was smaller than the buffered payload.',
    fix: 'Introduced tg_ringbuf_write_fd_max(rb, fd, max_bytes) to strictly clamp write(2) length to the granted token allowance and added unit verification.',
  },
  {
    id: 'DEF-02',
    severity: 'High',
    component: 'src/proxy.c (conn_update_events)',
    issue: 'Level-triggered EPOLLRDHUP stayed armed when the ring buffer was full, causing epoll_wait() to busy-spin at 100% CPU.',
    fix: 'Disarmed EPOLLRDHUP alongside EPOLLIN whenever the destination ring buffer reaches capacity; re-armed only after downstream drainage frees space.',
  },
  {
    id: 'DEF-03',
    severity: 'Critical',
    component: 'src/proxy.c (tg_proxy_run)',
    issue: 'Immediate free(c) inside the epoll_wait batch combined with an O(n) pointer-equality scan risked use-after-free and ABA pointer reuse.',
    fix: 'Replaced with a closed flag and an intrusive deferred-free list flushed in O(1) at the end of every epoll_wait batch and timeout sweep.',
  },
  {
    id: 'DEF-04',
    severity: 'Medium',
    component: 'src/proxy.c & src/metrics.c',
    issue: 'TG_MAX_CONNECTIONS cap was defined but unenforced on accept4(), and retry logic could re-select a backend that had just failed.',
    fix: 'Enforced active_conns >= TG_MAX_CONNECTIONS rejection, added per-connection tried_mask exclusion in tg_balancer_pick_excluding(), and sanitized JSON strings.',
  },
  {
    id: 'DEF-05',
    severity: 'Compliance',
    component: 'GUI Architecture (tools/tg_gui.c)',
    issue: 'Initial prototype web bridge used Node/TypeScript/React, conflicting with the strict C/Go/Rust-only course rule.',
    fix: 'Implemented a pure-C GUI launcher and HTTP bridge (tools/tg_gui.c serving gui/dashboard.html via make gui on 127.0.0.1:3000) with zero non-C runtime dependencies.',
  },
];

export const TEST_MATRIX = [
  { suite: 'test_algorithms', name: 'test_ringbuf_wraparound', type: 'Unit', result: 'PASS', notes: 'Verifies FIFO ordering across wrap-around index and full-buffer rejection.' },
  { suite: 'test_algorithms', name: 'test_hdr_histogram_accuracy', type: 'Unit', result: 'PASS', notes: '10,000 samples (1..10,000 us); p50/p95/p99 error < 5%; 10 s dynamic range.' },
  { suite: 'test_algorithms', name: 'test_anomaly_cusum_drift_vs_jitter', type: 'Unit', result: 'PASS', notes: 'Single 2x spike ignored; sustained 1.0 ms -> 2.5 ms shift triggers CUSUM alarm.' },
  { suite: 'test_algorithms', name: 'test_balancer_p2c_ewma_and_cb', type: 'Unit', result: 'PASS', notes: 'P2C steers off 25 ms degraded node; verifies CLOSED -> OPEN -> HALF_OPEN -> CLOSED.' },
  { suite: 'test_algorithms', name: 'test_ratelimit_token_bucket', type: 'Unit', result: 'PASS', notes: 'Validates burst cap, zero-quota depletion, and monotonic 100 ms refill.' },
  { suite: 'test_proxy', name: 'test_half_close_and_failover', type: 'Integration', result: 'PASS', notes: '6x 4,096 B echoes with immediate SHUT_WR + dead-backend retry failover.' },
  { suite: 'test_proxy', name: 'test_metrics_http_endpoints', type: 'Integration', result: 'PASS', notes: 'Verifies HTTP 200 JSON /api/snapshot and Prometheus /metrics exposition.' },
  { suite: 'ASan + UBSan', name: '-fsanitize=address,undefined', type: 'Sanitizer', result: 'PASS', notes: 'Zero leaks, zero use-after-free, zero out-of-bounds or undefined behavior.' },
];

export const REFERENCES = [
  { key: '[1]', cite: 'Tene, G. (2015). HdrHistogram: A High Dynamic Range Histogram. Azul Systems Engineering. https://hdrhistogram.org/' },
  { key: '[2]', cite: 'Welford, B. P. (1962). Note on a Method for Calculating Corrected Sums of Squares and Products. Technometrics, 4(3), 419–420.' },
  { key: '[3]', cite: 'Page, E. S. (1954). Continuous Inspection Schemes. Biometrika, 41(1/2), 100–115. (CUSUM change-point detection).' },
  { key: '[4]', cite: 'Mitzenmacher, M. (2001). The Power of Two Choices in Randomized Load Balancing. IEEE Trans. Parallel and Distributed Systems, 12(10), 1094–1104.' },
  { key: '[5]', cite: 'Twitter Finagle & Envoy Proxy Engineering. Peak-EWMA Load Balancing Algorithm Documentation.' },
  { key: '[6]', cite: 'Linux Programmer\'s Manual: epoll(7), accept4(2), splice(2), pipe2(2), shutdown(2), clock_gettime(2).' },
  { key: '[7]', cite: 'Eddy, W. (2022). RFC 9293: Transmission Control Protocol (TCP) — Half-Close State Transitions.' },
];
