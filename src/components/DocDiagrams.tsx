import { BENCHMARK_ROWS } from '../data/projectDocs';

export function ArchitectureDiagram({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 920 340"
      className={`w-full h-auto ${compact ? 'max-h-[300px]' : ''}`}
      role="img"
      aria-label="TraceGate C11 TCP Proxy Architecture Diagram"
    >
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
        </marker>
        <marker id="arrow-teal" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#0F766E" />
        </marker>
      </defs>

      {/* Outer proxy boundary */}
      <rect x="195" y="18" width="525" height="304" rx="8" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.25" strokeDasharray="5 4" />
      <text x="212" y="40" fontFamily="Manrope, sans-serif" fontSize="11" fontWeight="700" fill="#0F172A">
        TRACEGATE C11 PROCESS (bin/tcp_proxy)
      </text>
      <text x="703" y="40" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="10" fill="#64748B">
        127.0.0.1:8080
      </text>

      {/* Clients */}
      <rect x="18" y="88" width="132" height="104" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.25" />
      <text x="84" y="118" textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="12" fontWeight="700" fill="#0F172A">TCP Clients</text>
      <text x="84" y="138" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="10" fill="#475569">Concurrent</text>
      <text x="84" y="154" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="10" fill="#475569">SHUT_WR / EOF</text>
      <text x="84" y="170" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="10" fill="#475569">up to 4,096 fds</text>

      {/* epoll Event Loop */}
      <rect x="216" y="58" width="218" height="162" rx="6" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.5" />
      <text x="325" y="79" textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="11.5" fontWeight="700" fill="#0F766E">
        Single-Thread epoll Event Loop
      </text>
      <text x="325" y="96" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#64748B">
        accept4(NONBLOCK) · LSB ptr tag
      </text>

      <rect x="230" y="109" width="190" height="32" rx="4" fill="#F0FDFA" stroke="#99F6E4" />
      <text x="325" y="129" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="10" fill="#0F172A">
        c2u RingBuf (64 KiB FIFO)
      </text>
      <rect x="230" y="148" width="190" height="32" rx="4" fill="#F0FDFA" stroke="#99F6E4" />
      <text x="325" y="168" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="10" fill="#0F172A">
        u2c RingBuf (64 KiB FIFO)
      </text>
      <text x="325" y="200" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#475569">
        or splice(2) pipe · deferred free
      </text>

      {/* Policy / Balancer / Limiter */}
      <rect x="466" y="58" width="234" height="106" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.25" />
      <text x="583" y="79" textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="11.5" fontWeight="700" fill="#0F172A">
        Routing &amp; Protection Plane
      </text>
      <text x="583" y="100" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="10" fill="#0F766E">
        P2C-EWMA Load Balancer
      </text>
      <text x="583" y="118" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="10" fill="#475569">
        3-State Circuit Breaker
      </text>
      <text x="583" y="136" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="10" fill="#475569">
        Token Bucket Rate Limiter
      </text>
      <text x="583" y="153" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#64748B">
        tried_mask retry failover
      </text>

      {/* Observability Plane */}
      <rect x="216" y="238" width="250" height="68" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.25" />
      <text x="341" y="258" textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="11" fontWeight="700" fill="#0F172A">
        O(1) Observability Engines
      </text>
      <text x="341" y="276" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#475569">
        HDR Histogram (3,744 B, lock-free)
      </text>
      <text x="341" y="293" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#B45309">
        Welford + EWMA + Page CUSUM
      </text>

      {/* Embedded Admin Thread */}
      <rect x="494" y="238" width="206" height="68" rx="6" fill="#0F172A" />
      <text x="597" y="258" textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="11" fontWeight="700" fill="#FFFFFF">
        Admin HTTP/1.1 Thread
      </text>
      <text x="597" y="276" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#94A3B8">
        127.0.0.1:9090 (pthread)
      </text>
      <text x="597" y="293" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#5EEAD4">
        /metrics · /api/snapshot
      </text>

      {/* Backends */}
      <rect x="768" y="42" width="134" height="58" rx="6" fill="#FFFFFF" stroke="#15803D" strokeWidth="1.25" />
      <text x="835" y="67" textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="11.5" fontWeight="700" fill="#0F172A">Backend Alpha</text>
      <text x="835" y="85" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#15803D">:9101 · Closed</text>

      <rect x="768" y="114" width="134" height="58" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.25" />
      <text x="835" y="139" textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="11.5" fontWeight="700" fill="#0F172A">Backend Beta</text>
      <text x="835" y="157" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#475569">:9102 · Closed</text>

      <rect x="768" y="186" width="134" height="58" rx="6" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.25" />
      <text x="835" y="211" textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="11.5" fontWeight="700" fill="#0F172A">Backend Gamma</text>
      <text x="835" y="229" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#B45309">:9103 · Fault Sim</text>

      {/* Arrows */}
      <line x1="150" y1="125" x2="214" y2="125" stroke="#0F766E" strokeWidth="1.5" markerEnd="url(#arrow-teal)" />
      <line x1="214" y1="164" x2="150" y2="164" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrow)" />

      <line x1="434" y1="112" x2="464" y2="112" stroke="#0F766E" strokeWidth="1.5" markerEnd="url(#arrow-teal)" />
      <line x1="325" y1="220" x2="325" y2="236" stroke="#475569" strokeWidth="1.25" markerEnd="url(#arrow)" />
      <line x1="466" y1="272" x2="492" y2="272" stroke="#475569" strokeWidth="1.25" markerEnd="url(#arrow)" />
      <line x1="597" y1="238" x2="597" y2="166" stroke="#475569" strokeWidth="1.25" strokeDasharray="3 3" markerEnd="url(#arrow)" />

      <line x1="700" y1="90" x2="766" y2="71" stroke="#0F766E" strokeWidth="1.5" markerEnd="url(#arrow-teal)" />
      <line x1="700" y1="116" x2="766" y2="142" stroke="#475569" strokeWidth="1.25" markerEnd="url(#arrow)" />
      <line x1="700" y1="142" x2="766" y2="212" stroke="#B45309" strokeWidth="1.25" strokeDasharray="4 3" markerEnd="url(#arrow)" />

      {/* External GUI */}
      <rect x="768" y="258" width="134" height="48" rx="6" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.25" />
      <text x="835" y="279" textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="11" fontWeight="700" fill="#0F766E">Control GUI</text>
      <text x="835" y="295" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#475569">HTTP / JSON / Prom</text>
      <line x1="700" y1="282" x2="766" y2="282" stroke="#0F766E" strokeWidth="1.25" markerEnd="url(#arrow-teal)" />
    </svg>
  );
}

export function CircuitBreakerDiagram() {
  return (
    <svg
      viewBox="0 0 760 190"
      className="w-full h-auto max-h-[190px]"
      role="img"
      aria-label="Three-State Circuit Breaker Diagram"
    >
      <defs>
        <marker id="cb-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
        </marker>
      </defs>

      {/* CLOSED */}
      <rect x="30" y="64" width="170" height="68" rx="6" fill="#FFFFFF" stroke="#15803D" strokeWidth="1.75" />
      <text x="115" y="92" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="13" fontWeight="600" fill="#15803D">CLOSED</text>
      <text x="115" y="112" textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="10.5" fill="#475569">Normal traffic allowed</text>

      {/* OPEN */}
      <rect x="295" y="64" width="170" height="68" rx="6" fill="#FFFFFF" stroke="#B91C1C" strokeWidth="1.75" />
      <text x="380" y="92" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="13" fontWeight="600" fill="#B91C1C">OPEN</text>
      <text x="380" y="112" textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="10.5" fill="#475569">Isolated (skip routing)</text>

      {/* HALF_OPEN */}
      <rect x="560" y="64" width="170" height="68" rx="6" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.75" />
      <text x="645" y="92" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="13" fontWeight="600" fill="#B45309">HALF_OPEN</text>
      <text x="645" y="112" textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="10.5" fill="#475569">Single probe allowed</text>

      {/* CLOSED -> OPEN */}
      <line x1="200" y1="98" x2="293" y2="98" stroke="#475569" strokeWidth="1.4" markerEnd="url(#cb-arrow)" />
      <text x="247" y="88" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#B91C1C">failures ≥ 3</text>

      {/* OPEN -> HALF_OPEN */}
      <line x1="465" y1="98" x2="558" y2="98" stroke="#475569" strokeWidth="1.4" markerEnd="url(#cb-arrow)" />
      <text x="512" y="88" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#475569">cooldown elapsed</text>

      {/* HALF_OPEN -> CLOSED (top arc) */}
      <path d="M 645 64 L 645 28 L 115 28 L 115 62" fill="none" stroke="#15803D" strokeWidth="1.4" markerEnd="url(#cb-arrow)" />
      <text x="380" y="20" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="10" fill="#15803D">probe succeeds (reset cooldown = 3s)</text>

      {/* HALF_OPEN -> OPEN (bottom arc) */}
      <path d="M 645 132 L 645 166 L 380 166 L 380 134" fill="none" stroke="#B91C1C" strokeWidth="1.4" strokeDasharray="4 3" markerEnd="url(#cb-arrow)" />
      <text x="512" y="182" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="10" fill="#B91C1C">probe fails (backoff × 2, cap 30s)</text>
    </svg>
  );
}

export function BenchmarkBarChartSvg() {
  const maxVal = 15000;
  const chartW = 640;
  const chartH = 210;
  const padL = 56;
  const padT = 22;
  const groupW = 180;

  return (
    <svg viewBox="0 0 740 275" className="w-full h-auto" role="img" aria-label="Load Balancing Tail Latency Benchmark Chart">
      {/* Y grid */}
      {[0, 5000, 10000, 15000].map((v) => {
        const y = padT + chartH - (v / maxVal) * chartH;
        return (
          <g key={v}>
            <line x1={padL} y1={y} x2={padL + chartW} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
            <text x={padL - 8} y={y + 4} textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="10" fill="#64748B">
              {v === 0 ? '0' : `${v / 1000}ms`}
            </text>
          </g>
        );
      })}

      {/* Grouped bars */}
      {BENCHMARK_ROWS.map((row, gi) => {
        const gx = padL + 44 + gi * groupW;
        const bars = [
          { label: 'p50', val: row.p50, color: '#0F766E' },
          { label: 'mean', val: row.mean, color: '#B45309' },
          { label: 'p99', val: row.p99, color: '#B91C1C' },
        ];
        return (
          <g key={row.policy}>
            {bars.map((b, bi) => {
              const bh = Math.max(3, (b.val / maxVal) * chartH);
              const bx = gx + bi * 34;
              const by = padT + chartH - bh;
              return (
                <g key={b.label}>
                  <rect x={bx} y={by} width={26} height={bh} rx="2" fill={b.color} />
                  <text x={bx + 13} y={by - 5} textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fill="#334155">
                    {b.val >= 1000 ? `${(b.val / 1000).toFixed(1)}m` : `${Math.round(b.val)}u`}
                  </text>
                </g>
              );
            })}
            <text x={gx + 46} y={padT + chartH + 20} textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="11.5" fontWeight="700" fill="#0F172A">
              {row.policy}
            </text>
            <text x={gx + 46} y={padT + chartH + 34} textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#64748B">
              slow share: {row.slowShare.toFixed(1)}%
            </text>
          </g>
        );
      })}

      {/* Legend */}
      <g transform="translate(515, 8)">
        <rect x="0" y="0" width="10" height="10" rx="2" fill="#0F766E" />
        <text x="15" y="9" fontFamily="Manrope, sans-serif" fontSize="10" fill="#334155">p50</text>
        <rect x="52" y="0" width="10" height="10" rx="2" fill="#B45309" />
        <text x="67" y="9" fontFamily="Manrope, sans-serif" fontSize="10" fill="#334155">mean</text>
        <rect x="112" y="0" width="10" height="10" rx="2" fill="#B91C1C" />
        <text x="127" y="9" fontFamily="Manrope, sans-serif" fontSize="10" fill="#334155">p99</text>
      </g>
    </svg>
  );
}
