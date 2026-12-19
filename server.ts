import express from 'express';
import net from 'net';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawn, execFile, type ChildProcess } from 'child_process';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT || 3000);
const PROXY_HOST = '127.0.0.1';
const PROXY_PORT = 8080;
const ADMIN_HOST = '127.0.0.1';
const ADMIN_PORT = 9090;
const PROXY_DIR = path.resolve(process.cwd(), 'proxy');
const PROXY_BIN = path.join(PROXY_DIR, 'bin', 'tcp_proxy');
const TEST_ALG_BIN = path.join(PROXY_DIR, 'bin', 'test_algorithms');
const TEST_PRX_BIN = path.join(PROXY_DIR, 'bin', 'test_proxy');
const BENCH_BIN = path.join(PROXY_DIR, 'bin', 'bench_proxy');

const ALLOWED_POLICIES = new Set(['round_robin', 'least_conn', 'p2c_ewma']);
const ALLOWED_EXTS = new Set(['.c', '.h', '.md', '.conf']);
const ALLOWED_FILENAMES = new Set(['Makefile', '.gitignore']);

interface SimBackend {
  index: number;
  name: string;
  host: string;
  port: number;
  baseDelayMs: number;
  delayMs: number;
  listenerUp: boolean;
  server: net.Server | null;
}

const backends: SimBackend[] = [
  { index: 0, name: 'alpha', host: '127.0.0.1', port: 9101, baseDelayMs: 2, delayMs: 2, listenerUp: false, server: null },
  { index: 1, name: 'beta',  host: '127.0.0.1', port: 9102, baseDelayMs: 5, delayMs: 5, listenerUp: false, server: null },
  { index: 2, name: 'gamma', host: '127.0.0.1', port: 9103, baseDelayMs: 8, delayMs: 8, listenerUp: false, server: null },
];

let proxyProc: ChildProcess | null = null;
let proxyLogs: string[] = [];
let continuousTrafficTimer: NodeJS.Timeout | null = null;
let continuousTrafficOn = false;

function pushProxyLog(line: string) {
  const clean = line.trim();
  if (!clean) return;
  proxyLogs.push(`[${new Date().toISOString().slice(11, 19)}] ${clean}`);
  if (proxyLogs.length > 60) {
    proxyLogs = proxyLogs.slice(-60);
  }
}

function startBackendListener(bk: SimBackend): Promise<void> {
  return new Promise((resolve) => {
    if (bk.server && bk.listenerUp) {
      resolve();
      return;
    }
    const srv = net.createServer({ allowHalfOpen: true }, (socket) => {
      socket.setNoDelay(true);
      socket.on('error', () => {
        /* ignore abrupt client disconnect */
      });
      let pending = 0;
      let sawEnd = false;
      const maybeEnd = () => {
        if (sawEnd && pending === 0 && !socket.destroyed) {
          socket.end();
        }
      };
      socket.on('data', (chunk) => {
        const d = bk.delayMs;
        if (d > 0) {
          pending++;
          setTimeout(() => {
            if (!socket.destroyed && socket.writable) {
              socket.write(chunk);
            }
            pending--;
            maybeEnd();
          }, d);
        } else if (!socket.destroyed && socket.writable) {
          socket.write(chunk);
        }
      });
      socket.on('end', () => {
        sawEnd = true;
        maybeEnd();
      });
    });

    srv.on('error', (err) => {
      pushProxyLog(`Backend ${bk.name} (${bk.port}) error: ${err.message}`);
      bk.listenerUp = false;
      resolve();
    });

    srv.listen(bk.port, bk.host, () => {
      bk.server = srv;
      bk.listenerUp = true;
      pushProxyLog(`Backend ${bk.name} listening on ${bk.host}:${bk.port} (delay=${bk.delayMs}ms)`);
      resolve();
    });
  });
}

function stopBackendListener(bk: SimBackend): Promise<void> {
  return new Promise((resolve) => {
    if (!bk.server) {
      bk.listenerUp = false;
      resolve();
      return;
    }
    const srv = bk.server;
    bk.server = null;
    bk.listenerUp = false;
    srv.close(() => {
      pushProxyLog(`Backend ${bk.name} (${bk.port}) listener stopped (simulating outage)`);
      resolve();
    });
  });
}

function adminRequest(method: string, reqPath: string, body?: unknown): Promise<{ status: number; data: string }> {
  return new Promise((resolve, reject) => {
    const payload = body !== undefined ? JSON.stringify(body) : undefined;
    const req = http.request(
      {
        hostname: ADMIN_HOST,
        port: ADMIN_PORT,
        path: reqPath,
        method,
        timeout: 2500,
        headers: payload
          ? {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(payload),
            }
          : {},
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c) => chunks.push(Buffer.from(c)));
        res.on('end', () => {
          resolve({ status: res.statusCode || 200, data: Buffer.concat(chunks).toString('utf8') });
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('Admin request timeout'));
    });
    if (payload) req.write(payload);
    req.end();
  });
}

function waitForAdmin(timeoutMs = 5000): Promise<boolean> {
  const start = Date.now();
  return new Promise((resolve) => {
    const poll = () => {
      adminRequest('GET', '/health')
        .then((r) => {
          if (r.status === 200) resolve(true);
          else retry();
        })
        .catch(() => retry());
    };
    const retry = () => {
      if (Date.now() - start > timeoutMs) {
        resolve(false);
      } else {
        setTimeout(poll, 120);
      }
    };
    poll();
  });
}

async function ensureCompiled(): Promise<boolean> {
  if (fs.existsSync(PROXY_BIN) && fs.existsSync(TEST_ALG_BIN) && fs.existsSync(TEST_PRX_BIN) && fs.existsSync(BENCH_BIN)) {
    return true;
  }
  return new Promise((resolve) => {
    execFile('make', ['-C', PROXY_DIR], { timeout: 30000 }, (err, _stdout, stderr) => {
      if (err) {
        pushProxyLog(`make failed: ${stderr || err.message}`);
        resolve(false);
      } else {
        pushProxyLog('Compiled C11 proxy binaries successfully.');
        resolve(true);
      }
    });
  });
}

async function startProxyProcess(): Promise<void> {
  if (proxyProc) return;
  const ok = await ensureCompiled();
  if (!ok) return;

  const args = [
    '--listen', `${PROXY_HOST}:${PROXY_PORT}`,
    '--admin', `${ADMIN_HOST}:${ADMIN_PORT}`,
    '--backend', `alpha=127.0.0.1:9101`,
    '--backend', `beta=127.0.0.1:9102`,
    '--backend', `gamma=127.0.0.1:9103`,
    '--policy', 'p2c_ewma',
  ];

  const child = spawn(PROXY_BIN, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  proxyProc = child;

  child.stdout?.on('data', (d) => pushProxyLog(d.toString()));
  child.stderr?.on('data', (d) => pushProxyLog(d.toString()));
  child.on('exit', (code, signal) => {
    pushProxyLog(`C proxy exited (code=${code}, signal=${signal})`);
    proxyProc = null;
  });

  await waitForAdmin(5000);
}

function sendSingleTcpEcho(payloadSize: number, slowReadMs = 0): Promise<{ ok: boolean; bytes: number; rttMs: number; error?: string }> {
  return new Promise((resolve) => {
    const start = performance.now();
    const payload = Buffer.alloc(payloadSize, 0x54); // 'T'
    let received = 0;
    let settled = false;

    const done = (ok: boolean, error?: string) => {
      if (settled) return;
      settled = true;
      resolve({ ok, bytes: received, rttMs: Math.round((performance.now() - start) * 100) / 100, error });
    };

    const sock = net.createConnection({ host: PROXY_HOST, port: PROXY_PORT });
    sock.setTimeout(5000);
    sock.setNoDelay(true);

    sock.on('connect', () => {
      sock.write(payload);
      sock.end(); // Triggers RFC half-close SHUT_WR through proxy!
    });

    sock.on('data', (chunk) => {
      received += chunk.length;
      if (slowReadMs > 0) {
        sock.pause();
        setTimeout(() => {
          if (!sock.destroyed) sock.resume();
        }, slowReadMs);
      }
    });

    sock.on('end', () => done(received > 0));
    sock.on('timeout', () => {
      sock.destroy();
      done(false, 'timeout');
    });
    sock.on('error', (err) => done(false, err.message));
  });
}

async function runLoadBurst(count: number, concurrency: number, payloadBytes: number, slowReadMs = 0) {
  let completed = 0;
  let failed = 0;
  let totalBytes = 0;
  const rtts: number[] = [];
  let cursor = 0;

  const workers = Array.from({ length: Math.max(1, Math.min(concurrency, count)) }, async () => {
    while (cursor < count) {
      cursor++;
      const res = await sendSingleTcpEcho(payloadBytes, slowReadMs);
      if (res.ok) {
        completed++;
        totalBytes += res.bytes;
        rtts.push(res.rttMs);
      } else {
        failed++;
      }
    }
  });

  const t0 = performance.now();
  await Promise.all(workers);
  const elapsedMs = Math.max(1, performance.now() - t0);
  rtts.sort((a, b) => a - b);
  const p50 = rtts.length ? rtts[Math.floor(rtts.length * 0.5)] : 0;
  const p99 = rtts.length ? rtts[Math.min(rtts.length - 1, Math.floor(rtts.length * 0.99))] : 0;

  return { completed, failed, totalBytes, elapsedMs: Math.round(elapsedMs), p50Ms: p50, p99Ms: p99 };
}

function listRepoFiles(dir: string, relBase = ''): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const ent of entries) {
    if (ent.name === 'build' || ent.name === 'bin') continue;
    const full = path.join(dir, ent.name);
    const rel = relBase ? `${relBase}/${ent.name}` : ent.name;
    if (ent.isDirectory()) {
      out.push(...listRepoFiles(full, rel));
    } else if (ALLOWED_FILENAMES.has(ent.name) || ALLOWED_EXTS.has(path.extname(ent.name))) {
      out.push(rel);
    }
  }
  return out;
}

function runExecFile(bin: string, args: string[] = [], timeout = 15000): Promise<{ ok: boolean; stdout: string; stderr: string; durationMs: number; code: number }> {
  const t0 = performance.now();
  return new Promise((resolve) => {
    execFile(bin, args, { timeout, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
      const code = err && typeof (err as NodeJS.ErrnoException).code === 'number'
        ? Number((err as NodeJS.ErrnoException).code)
        : err ? 1 : 0;
      resolve({
        ok: !err,
        stdout: stdout.toString(),
        stderr: stderr.toString(),
        durationMs: Math.round(performance.now() - t0),
        code,
      });
    });
  });
}

function startContinuousTraffic() {
  if (continuousTrafficTimer) return;
  continuousTrafficOn = true;
  continuousTrafficTimer = setInterval(() => {
    void runLoadBurst(3, 2, 1024, 0);
  }, 1500);
}

function stopContinuousTraffic() {
  continuousTrafficOn = false;
  if (continuousTrafficTimer) {
    clearInterval(continuousTrafficTimer);
    continuousTrafficTimer = null;
  }
}

async function cleanup() {
  stopContinuousTraffic();
  if (proxyProc) {
    proxyProc.kill('SIGTERM');
    proxyProc = null;
  }
  for (const bk of backends) {
    await stopBackendListener(bk);
  }
}

async function main() {
  for (const bk of backends) {
    await startBackendListener(bk);
  }
  await startProxyProcess();

  // Warm up with a real burst of loopback TCP traffic through the C binary so
  // the dashboard immediately reflects live HDR histograms and EWMA baselines.
  setTimeout(() => {
    void runLoadBurst(28, 4, 2048, 0).then(() => {
      startContinuousTraffic();
    });
  }, 400);

  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/proxy/snapshot', async (_req, res) => {
    try {
      const r = await adminRequest('GET', '/api/snapshot');
      if (r.status !== 200) {
        res.status(502).json({ error: 'Proxy admin returned non-200 status' });
        return;
      }
      const snapshot = JSON.parse(r.data);
      snapshot.backends = (snapshot.backends || []).map((b: Record<string, unknown>, idx: number) => ({
        ...b,
        delay_ms: backends[idx]?.delayMs ?? 0,
        listener_up: backends[idx]?.listenerUp ?? false,
      }));
      snapshot.process = {
        running: proxyProc !== null,
        pid: proxyProc?.pid ?? null,
        continuous_traffic: continuousTrafficOn,
        logs: proxyLogs.slice(-15),
      };
      res.json(snapshot);
    } catch {
      res.status(503).json({
        error: 'C proxy process is not reachable on admin port 9090',
        process: { running: proxyProc !== null, pid: proxyProc?.pid ?? null, continuous_traffic: continuousTrafficOn, logs: proxyLogs.slice(-15) },
      });
    }
  });

  app.get('/api/proxy/metrics', async (_req, res) => {
    try {
      const r = await adminRequest('GET', '/metrics');
      res.type('text/plain; version=0.0.4').send(r.data);
    } catch {
      res.status(503).type('text/plain').send('# proxy unreachable\n');
    }
  });

  app.post('/api/proxy/config', async (req, res) => {
    const body = req.body ?? {};
    const forward: Record<string, unknown> = {};

    if (typeof body.policy === 'string') {
      if (!ALLOWED_POLICIES.has(body.policy)) {
        res.status(400).json({ error: 'Invalid policy. Use round_robin, least_conn, or p2c_ewma.' });
        return;
      }
      forward.policy = body.policy;
    }
    if (typeof body.zero_copy === 'boolean') {
      forward.zero_copy = body.zero_copy;
    }
    if (body.rate_limit_bps !== undefined) {
      const rate = Number(body.rate_limit_bps);
      if (!Number.isFinite(rate) || rate < 0 || rate > 1_000_000_000) {
        res.status(400).json({ error: 'Invalid rate_limit_bps value.' });
        return;
      }
      forward.rate_limit_bps = Math.floor(rate);
    }
    if (body.reset === true) {
      forward.reset = true;
    }
    if (typeof body.continuous_traffic === 'boolean') {
      if (body.continuous_traffic) startContinuousTraffic();
      else stopContinuousTraffic();
    }

    try {
      if (Object.keys(forward).length > 0) {
        await adminRequest('POST', '/api/config', forward);
      }
      res.json({ ok: true, continuous_traffic: continuousTrafficOn });
    } catch {
      res.status(503).json({ error: 'Failed to reach C proxy admin port' });
    }
  });

  app.post('/api/proxy/backend', async (req, res) => {
    const body = req.body ?? {};
    const idx = Number(body.index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= backends.length) {
      res.status(400).json({ error: 'Invalid backend index' });
      return;
    }
    const bk = backends[idx];

    if (body.delay_ms !== undefined) {
      const d = Number(body.delay_ms);
      if (!Number.isFinite(d) || d < 0 || d > 500) {
        res.status(400).json({ error: 'delay_ms must be between 0 and 500' });
        return;
      }
      bk.delayMs = Math.floor(d);
    }

    if (typeof body.listener_up === 'boolean') {
      if (body.listener_up) await startBackendListener(bk);
      else await stopBackendListener(bk);
    }

    const adminPayload: Record<string, unknown> = { index: idx };
    let callAdmin = false;
    if (typeof body.enabled === 'boolean') {
      adminPayload.enabled = body.enabled;
      callAdmin = true;
    }
    if (body.reset_cb === true) {
      adminPayload.reset_cb = true;
      callAdmin = true;
    }

    if (callAdmin) {
      try {
        await adminRequest('POST', '/api/backend', adminPayload);
      } catch {
        res.status(503).json({ error: 'Failed to reach C proxy admin port' });
        return;
      }
    }

    res.json({ ok: true, backend: { index: bk.index, name: bk.name, delay_ms: bk.delayMs, listener_up: bk.listenerUp } });
  });

  app.post('/api/proxy/traffic', async (req, res) => {
    const mode = typeof req.body?.mode === 'string' ? req.body.mode : 'burst';
    const rawCount = Number(req.body?.count ?? 24);
    const rawConc = Number(req.body?.concurrency ?? 6);
    const rawPayload = Number(req.body?.payload_bytes ?? 4096);

    const count = Math.max(1, Math.min(200, Number.isFinite(rawCount) ? Math.floor(rawCount) : 24));
    const concurrency = Math.max(1, Math.min(32, Number.isFinite(rawConc) ? Math.floor(rawConc) : 6));
    const payloadBytes = Math.max(64, Math.min(262144, Number.isFinite(rawPayload) ? Math.floor(rawPayload) : 4096));

    try {
      if (mode === 'spike') {
        const prev = backends[2].delayMs;
        backends[2].delayMs = 140;
        const result = await runLoadBurst(count, concurrency, payloadBytes, 0);
        backends[2].delayMs = prev;
        res.json({ mode, ...result, note: 'Temporarily injected 140ms latency on backend gamma.' });
        return;
      }
      if (mode === 'slow_reader') {
        // Large 192 KiB payload + 35ms delayed consumer reads triggers ring buffer EPOLLIN pause
        const result = await runLoadBurst(Math.min(count, 8), Math.min(concurrency, 4), 196608, 35);
        res.json({ mode, ...result, note: 'Streamed 192 KiB payloads with delayed reads to trigger backpressure.' });
        return;
      }
      if (mode === 'failover') {
        const bk = backends[1];
        const wasUp = bk.listenerUp;
        if (wasUp) await stopBackendListener(bk);
        const result = await runLoadBurst(Math.max(12, Math.min(count, 30)), 4, 2048, 0);
        if (wasUp) {
          setTimeout(() => {
            void startBackendListener(bk);
          }, 4000);
        }
        res.json({ mode, ...result, note: 'Stopped beta TCP listener briefly to trigger proxy retries and Circuit Breaker.' });
        return;
      }
      const result = await runLoadBurst(count, concurrency, payloadBytes, 0);
      res.json({ mode: 'burst', ...result });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/proxy/run-tests', async (_req, res) => {
    const ok = await ensureCompiled();
    if (!ok) {
      res.status(500).json({ error: 'C binaries failed to compile' });
      return;
    }
    const r1 = await runExecFile(TEST_ALG_BIN);
    const r2 = await runExecFile(TEST_PRX_BIN);
    res.json({
      ok: r1.ok && r2.ok,
      durationMs: r1.durationMs + r2.durationMs,
      suites: [
        { name: 'test_algorithms', ...r1 },
        { name: 'test_proxy', ...r2 },
      ],
    });
  });

  app.post('/api/proxy/run-bench', async (_req, res) => {
    const ok = await ensureCompiled();
    if (!ok) {
      res.status(500).json({ error: 'C binaries failed to compile' });
      return;
    }
    const r = await runExecFile(BENCH_BIN, [], 20000);
    res.json(r);
  });

  app.get('/api/repo/files', (_req, res) => {
    res.json({ files: listRepoFiles(PROXY_DIR) });
  });

  app.get('/api/repo/file', (req, res) => {
    const reqRel = typeof req.query.path === 'string' ? req.query.path : '';
    if (!reqRel || reqRel.includes('\0')) {
      res.status(400).json({ error: 'Invalid file path' });
      return;
    }
    const resolved = path.resolve(PROXY_DIR, reqRel);
    if (!resolved.startsWith(PROXY_DIR + path.sep)) {
      res.status(403).json({ error: 'Access outside proxy/ is forbidden' });
      return;
    }
    const base = path.basename(resolved);
    if (!ALLOWED_FILENAMES.has(base) && !ALLOWED_EXTS.has(path.extname(resolved))) {
      res.status(403).json({ error: 'File type not permitted' });
      return;
    }
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    const content = fs.readFileSync(resolved, 'utf8');
    res.json({ path: reqRel, content, lines: content.split('\n').length });
  });

  app.get('/api/repo/download', (req, res) => {
    const scope = req.query.scope === 'full' ? 'full' : 'proxy';
    const rootDir = scope === 'full' ? process.cwd() : PROXY_DIR;
    const filename = scope === 'full' ? 'tracegate-full-project.zip' : 'tracegate-tcp-proxy-c11.zip';

    const pyScript = [
      'import os, sys, zipfile',
      'root = os.path.abspath(sys.argv[1])',
      'mode = sys.argv[2]',
      'skip_dirs = {"node_modules", "dist", ".git", "build", "bin", "aistudio"}',
      'skip_files = {".env", ".env.local"}',
      'with zipfile.ZipFile(sys.stdout.buffer, "w", zipfile.ZIP_DEFLATED) as zf:',
      '    for dirpath, dirnames, filenames in os.walk(root):',
      '        dirnames[:] = sorted(d for d in dirnames if d not in skip_dirs)',
      '        for fn in sorted(filenames):',
      '            if fn in skip_files or fn.endswith((".o", ".log")):',
      '                continue',
      '            full = os.path.join(dirpath, fn)',
      '            rel = os.path.relpath(full, root)',
      '            if mode == "full" and rel.startswith("public" + os.sep + "assets"):',
      '                continue',
      '            zf.write(full, arcname=os.path.join("tracegate" if mode == "full" else "proxy", rel))',
    ].join('\n');

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-store');

    const child = spawn('python3', ['-c', pyScript, rootDir, scope], { stdio: ['ignore', 'pipe', 'pipe'] });
    let errBuf = '';
    child.stderr.on('data', (d) => {
      errBuf += d.toString();
    });
    child.stdout.pipe(res);
    child.on('error', () => {
      if (!res.headersSent) res.status(500).json({ error: 'Failed to create archive' });
      else res.end();
    });
    child.on('close', (code) => {
      if (code !== 0) {
        pushProxyLog(`ZIP archive failed (code=${code}): ${errBuf}`);
        if (!res.headersSent) res.status(500).json({ error: 'Failed to create archive' });
        else res.end();
      }
    });
  });

  // Mount Vite middleware in dev or serve dist/ in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TraceGate GUI & C Proxy Bridge running at http://localhost:${PORT}`);
  });

  process.on('SIGINT', () => {
    void cleanup().then(() => process.exit(0));
  });
  process.on('SIGTERM', () => {
    void cleanup().then(() => process.exit(0));
  });
}

void main();
