export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GiB`;
}

export function formatLatencyUs(us: number): string {
  if (!Number.isFinite(us) || us <= 0) return '0 µs';
  if (us < 1000) return `${Math.round(us)} µs`;
  if (us < 1_000_000) return `${(us / 1000).toFixed(2)} ms`;
  return `${(us / 1_000_000).toFixed(2)} s`;
}

export function formatUptime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}h ${m}m ${rem}s`;
  if (m > 0) return `${m}m ${rem}s`;
  return `${rem}s`;
}

export function formatTime(tsMs: number): string {
  const d = new Date(tsMs);
  return d.toTimeString().slice(0, 8);
}

export function policyLabel(policy: string): string {
  switch (policy) {
    case 'p2c_ewma':
      return 'P2C-EWMA';
    case 'least_conn':
      return 'Least Conn';
    case 'round_robin':
      return 'Round Robin';
    default:
      return policy;
  }
}

export function cbStateColor(state: string): string {
  if (state === 'open') return 'text-red-700';
  if (state === 'half_open') return 'text-amber-700';
  return 'text-emerald-700';
}

export function cbStateLabel(state: string): string {
  if (state === 'open') return 'Open';
  if (state === 'half_open') return 'Half-Open';
  return 'Closed';
}
