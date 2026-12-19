export type NavTab = 'overview' | 'traffic' | 'algorithms' | 'tests' | 'code' | 'report' | 'presentation';

export interface LatencySummary {
  count: number;
  min_us: number;
  max_us: number;
  mean_us: number;
  p50_us: number;
  p90_us: number;
  p95_us: number;
  p99_us: number;
  p999_us: number;
}

export interface HistogramBand {
  label: string;
  le_us: number;
  count: number;
}

export interface AnomalyState {
  count: number;
  warmup_samples: number;
  mean_us: number;
  stddev_us: number;
  ewma_us: number;
  baseline_mean_us: number;
  baseline_std_us: number;
  cusum_pos: number;
  cusum_k: number;
  cusum_h: number;
  last_z: number;
  last_sample_us: number;
  anomaly_count: number;
  spike_count: number;
  in_anomaly: boolean;
}

export interface BackendState {
  index: number;
  name: string;
  host: string;
  port: number;
  enabled: boolean;
  total_conns: number;
  active_conns: number;
  failed_conns: number;
  bytes_in: number;
  bytes_out: number;
  ewma_rtt_us: number;
  last_rtt_us: number;
  score: number;
  cb_state: 'closed' | 'open' | 'half_open' | string;
  consecutive_failures: number;
  cb_trips: number;
  cooldown_ms: number;
  delay_ms: number;
  listener_up: boolean;
}

export interface HistoryPoint {
  ts_ms: number;
  bps: number;
  cps: number;
  p50_ms: number;
  p99_ms: number;
  ewma_ms: number;
  cusum: number;
  active: number;
  ringbuf_pct: number;
}

export interface RecentConn {
  id: number;
  ts_ms: number;
  client: string;
  backend: string;
  backend_port: number;
  bytes_in: number;
  bytes_out: number;
  connect_rtt_us: number;
  ttfb_us: number;
  duration_us: number;
  zero_copy: boolean;
  backpressure: boolean;
  anomaly: boolean;
  reason: string;
}

export interface ProxySnapshot {
  uptime_s: number;
  listen: string;
  admin: string;
  policy: 'round_robin' | 'least_conn' | 'p2c_ewma' | string;
  zero_copy_enabled: boolean;
  rate_limit_bps: number;
  throttled_hits: number;
  throttled_bytes: number;
  totals: {
    total_conns: number;
    active_conns: number;
    failed_conns: number;
    retries: number;
    rejected_no_backend: number;
    bytes_in: number;
    bytes_out: number;
    backpressure_events: number;
    peak_ringbuf_bytes: number;
    current_ringbuf_bytes: number;
    zero_copy_conns: number;
    zero_copy_bytes: number;
    zero_copy_fallbacks: number;
    p2c_picks: number;
  };
  latency: {
    connect: LatencySummary;
    ttfb: LatencySummary;
    e2e: LatencySummary;
    histogram_bands: HistogramBand[];
    hdr_memory_bytes: number;
    hdr_buckets: number;
  };
  anomaly: AnomalyState;
  backends: BackendState[];
  history: HistoryPoint[];
  recent_conns: RecentConn[];
  process?: {
    running: boolean;
    pid: number | null;
    continuous_traffic: boolean;
    logs: string[];
  };
}

export interface TrafficResult {
  mode: string;
  completed: number;
  failed: number;
  totalBytes: number;
  elapsedMs: number;
  p50Ms: number;
  p99Ms: number;
  note?: string;
}

export interface TestSuiteOutput {
  name: string;
  ok: boolean;
  stdout: string;
  stderr: string;
  durationMs: number;
  code: number;
}

export interface TestRunResult {
  ok: boolean;
  durationMs: number;
  suites: TestSuiteOutput[];
}

export interface BenchResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  durationMs: number;
  code: number;
}
