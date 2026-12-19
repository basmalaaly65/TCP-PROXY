import { useEffect, useState } from 'react';
import { Copy, Check, FileCode2, BookOpen, Download } from 'lucide-react';

interface RepoFileContent {
  path: string;
  content: string;
  lines: number;
}

export function CodeExplorerView() {
  const [files, setFiles] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>('docs/VIVA_GUIDE_AR.md');
  const [fileData, setFileData] = useState<RepoFileContent | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState<'proxy' | 'full' | null>(null);
  const [downloadErr, setDownloadErr] = useState<string | null>(null);

  useEffect(() => {
    void fetch('/api/repo/files')
      .then((r) => r.json())
      .then((d: { files: string[] }) => {
        setFiles(d.files || []);
        if (d.files && d.files.length > 0 && !d.files.includes('docs/VIVA_GUIDE_AR.md')) {
          setSelected(d.files[0]);
        }
      });
  }, []);

  useEffect(() => {
    if (!selected) return;
    setLoading(true);
    void fetch(`/api/repo/file?path=${encodeURIComponent(selected)}`)
      .then((r) => r.json())
      .then((d: RepoFileContent) => setFileData(d))
      .finally(() => setLoading(false));
  }, [selected]);

  const handleCopy = async () => {
    if (!fileData) return;
    await navigator.clipboard.writeText(fileData.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDownload = async (scope: 'proxy' | 'full') => {
    setDownloading(scope);
    setDownloadErr(null);
    try {
      const r = await fetch(`/api/repo/download?scope=${scope}`);
      if (!r.ok) {
        throw new Error('Could not generate ZIP archive.');
      }
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = scope === 'full' ? 'tracegate-full-project.zip' : 'tracegate-tcp-proxy-c11.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setDownloadErr((e as Error).message);
    } finally {
      setDownloading(null);
    }
  };

  const isArabicDoc = selected.endsWith('_AR.md');
  const isDoc = selected.endsWith('.md');

  return (
    <div className="space-y-4">
      <section className="bg-surface border border-line rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Download Project as ZIP</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Clean GitHub-ready archives (excludes compiled build artifacts and node_modules).
          </p>
          {downloadErr && <p className="text-xs text-fault mt-1">{downloadErr}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => void handleDownload('proxy')}
            disabled={downloading !== null}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-accent hover:bg-accent-hover rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading === 'proxy' ? 'Preparing...' : 'Download C11 Proxy (.zip)'}
          </button>
          <button
            onClick={() => void handleDownload('full')}
            disabled={downloading !== null}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink bg-surface-muted hover:bg-line rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading === 'full' ? 'Preparing...' : 'Download Full App + GUI (.zip)'}
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* File Tree */}
      <aside className="lg:col-span-3 bg-surface border border-line rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-line">
          <h2 className="text-xs font-semibold text-ink">Repository: proxy/</h2>
          <p className="text-[11px] text-ink-muted mt-0.5 tabular-nums">{files.length} source & doc files</p>
        </div>
        <div className="divide-y divide-line max-h-[620px] overflow-y-auto">
          {files.map((fp) => {
            const active = fp === selected;
            const doc = fp.endsWith('.md');
            return (
              <button
                key={fp}
                onClick={() => setSelected(fp)}
                className={`w-full flex items-center gap-2 px-4 py-2 text-left text-xs transition-colors cursor-pointer ${
                  active
                    ? 'bg-accent-soft text-accent font-medium'
                    : 'text-ink-secondary hover:bg-canvas hover:text-ink'
                }`}
              >
                {doc ? (
                  <BookOpen className="w-3.5 h-3.5 shrink-0 opacity-75" />
                ) : (
                  <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-75" />
                )}
                <span className="truncate font-mono">{fp}</span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* File Viewer */}
      <section className="lg:col-span-9 bg-surface border border-line rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-line flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono text-xs font-semibold text-ink truncate">proxy/{selected}</div>
            {fileData && (
              <div className="text-[11px] text-ink-muted tabular-nums mt-0.5">
                {fileData.lines} lines {isArabicDoc ? '· Arabic + English Viva Guide' : ''}
              </div>
            )}
          </div>
          <button
            onClick={() => void handleCopy()}
            disabled={!fileData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink bg-surface-muted hover:bg-line rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-nominal" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-xs text-ink-muted">Loading file content...</div>
        ) : !fileData ? (
          <div className="p-8 text-xs text-ink-muted">Select a file from the left panel to inspect.</div>
        ) : isDoc ? (
          <pre
            dir={isArabicDoc ? 'rtl' : 'ltr'}
            className={`p-5 text-sm leading-7 whitespace-pre-wrap break-words bg-surface text-ink max-h-[620px] overflow-y-auto ${
              isArabicDoc ? 'text-right font-sans' : 'font-mono text-xs leading-6'
            }`}
          >
            {fileData.content}
          </pre>
        ) : (
          <div className="overflow-auto max-h-[620px] bg-canvas">
            <table className="w-full text-xs font-mono leading-5">
              <tbody>
                {fileData.content.split('\n').map((line, i) => (
                  <tr key={i} className="hover:bg-surface-muted/70">
                    <td className="select-none text-right pr-4 pl-4 text-ink-muted align-top w-12 tabular-nums">
                      {i + 1}
                    </td>
                    <td className="pr-5 text-ink whitespace-pre">{line || ' '}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      </div>
    </div>
  );
}
