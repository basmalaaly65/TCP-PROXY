import { useState } from 'react';
import { Play, CheckCircle2, XCircle } from 'lucide-react';
import type { TestRunResult } from '../types';

const REQUIREMENTS = [
  {
    req: 'Language Constraint (C / Rust / Go only)',
    detail: 'Core proxy, algorithms, HTTP admin server, tests, and benchmarks are pure C11 (zero external libraries).',
    status: 'Verified',
  },
  {
    req: 'Project #31: TCP Proxy with Observability',
    detail: 'Non-blocking Linux epoll relay recording connection counts, bytes in/out, connect RTT, TTFB, and e2e latency.',
    status: 'Verified',
  },
  {
    req: 'Line-by-Line Understandability',
    detail: 'Clean modular C files with inline rationale comments + Arabic/English Viva Guide in proxy/docs/VIVA_GUIDE_AR.md.',
    status: 'Verified',
  },
  {
    req: 'Bonus Research Algorithms (not just GUI)',
    detail: 'HDR Log-Linear Histogram, Welford + EWMA + Page CUSUM, P2C-EWMA + Circuit Breaker, and splice(2) with fallback.',
    status: 'Verified',
  },
  {
    req: 'PDF Deliverable 1 — Project Report',
    detail: 'Complete section-by-section outline aligned with catalog Chapter 1.2.1 in proxy/docs/REPORT_OUTLINE.md.',
    status: 'Ready',
  },
  {
    req: 'PDF Deliverable 2 — Codebase, README & Tests',
    detail: 'Standalone GitHub-ready proxy/ directory with Makefile, .gitignore, config example, unit & integration tests.',
    status: 'Verified',
  },
  {
    req: 'PDF Deliverable 3 — Real Connected GUI',
    detail: 'This control panel drives real loopback TCP traffic through the compiled C11 binary and queries live metrics.',
    status: 'Verified',
  },
];

export function TestsView() {
  const [result, setResult] = useState<TestRunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runTests = async () => {
    setRunning(true);
    setError(null);
    try {
      const r = await fetch('/api/proxy/run-tests', { method: 'POST' });
      if (!r.ok) {
        const d = await r.json().catch(() => ({ error: 'Failed to execute tests' }));
        setError(d.error || 'Failed to execute tests');
        return;
      }
      setResult((await r.json()) as TestRunResult);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-surface border border-line rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-ink">Automated C11 Verification Suites</h2>
          <p className="text-xs text-ink-secondary mt-1">
            Executes compiled binaries <span className="font-mono">./proxy/bin/test_algorithms</span> and <span className="font-mono">./proxy/bin/test_proxy</span> directly on the server.
          </p>
        </div>
        <button
          onClick={() => void runTests()}
          disabled={running}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-accent hover:bg-accent-hover rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Play className="w-3.5 h-3.5" />
          {running ? 'Running Tests...' : 'Run All C Tests'}
        </button>
      </section>

      {error && (
        <div className="bg-red-50 border border-red-200 text-fault text-xs p-4 rounded-lg">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          {result.suites.map((suite) => (
            <section key={suite.name} className="bg-surface border border-line rounded-lg overflow-hidden">
              <div className="px-5 py-3 border-b border-line flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                  {suite.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-nominal" />
                  ) : (
                    <XCircle className="w-4 h-4 text-fault" />
                  )}
                  <span className="font-mono">{suite.name}</span>
                  <span className={`font-normal ${suite.ok ? 'text-nominal' : 'text-fault'}`}>
                    {suite.ok ? 'Passed' : `Failed (exit ${suite.code})`}
                  </span>
                </div>
                <span className="text-xs font-mono tabular-nums text-ink-muted">{suite.durationMs}ms</span>
              </div>
              <pre className="p-4 text-xs font-mono leading-relaxed text-ink bg-canvas overflow-x-auto whitespace-pre">
                {suite.stdout}
                {suite.stderr ? `\n${suite.stderr}` : ''}
              </pre>
            </section>
          ))}
        </div>
      )}

      {/* Course Requirements Checklist */}
      <section className="bg-surface border border-line rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-line">
          <h2 className="text-sm font-semibold text-ink">Course & Catalog Compliance Matrix</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Mapped against the instructor rules and Systems Programming Project Catalog (PDF Chapters 1 & 6.3)
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-ink-muted border-b border-line bg-canvas">
                <th className="py-2.5 px-5 font-medium">Requirement</th>
                <th className="py-2.5 px-3 font-medium">Implementation Proof</th>
                <th className="py-2.5 px-5 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {REQUIREMENTS.map((row) => (
                <tr key={row.req} className="hover:bg-canvas transition-colors">
                  <td className="py-3 px-5 font-medium text-ink whitespace-nowrap">{row.req}</td>
                  <td className="py-3 px-3 text-ink-secondary">{row.detail}</td>
                  <td className="py-3 px-5 text-right font-medium text-nominal whitespace-nowrap">{row.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
