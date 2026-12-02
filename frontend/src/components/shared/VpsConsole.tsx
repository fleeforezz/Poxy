import { useCallback, useEffect, useRef, useState } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { Maximize2, Radio, RefreshCw, Terminal, Trash2 } from 'lucide-react';
import { vpsApi } from '@/api/vps';
import { extractErrorMessage } from '@/api/client';
import { cn } from '@/lib/format';

interface VpsConsoleProps {
  vpsId: string;
  running: boolean;
}

type ConnState = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error';

const MAX_HISTORY_CHARS = 32_000;

export function VpsConsole({ vpsId, running }: VpsConsoleProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const termRef = useRef<XTerm | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pingRef = useRef<number | null>(null);
  const reconnectRef = useRef<number | null>(null);
  const disposedRef = useRef(false);
  const historyRef = useRef<string>('');
  const [state, setState] = useState<ConnState>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const storageKey = `poxy_console_buf_${vpsId}`;

  const cleanup = useCallback(() => {
    if (reconnectRef.current !== null) {
      window.clearTimeout(reconnectRef.current);
      reconnectRef.current = null;
    }
    if (pingRef.current !== null) {
      window.clearInterval(pingRef.current);
      pingRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }
    if (termRef.current) {
      termRef.current.dispose();
      termRef.current = null;
    }
    fitRef.current = null;
  }, []);

  const connect = useCallback(async () => {
    if (!running || !containerRef.current) return;
    cleanup();
    setState('connecting');
    setErrorMsg(null);

    const term = new XTerm({
      cursorBlink: true,
      scrollback: 5000,
      fontFamily: '"JetBrains Mono", monospace',
      fontSize: 13,
      theme: {
        background: '#0B0E0F',
        foreground: '#e6eaf5',
        cursor: '#C8A25A',
      },
    });
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(containerRef.current);
    fitAddon.fit();

    // Khôi phục lịch sử màn hình trước khi reload (nếu có)
    const saved = sessionStorage.getItem(storageKey) ?? '';
    historyRef.current = saved;
    if (saved) {
      term.write(saved);
      term.write('\r\n\x1b[90m--- Khôi phục lịch sử phiên trước ---\x1b[0m\r\n');
    }
    term.focus();

    termRef.current = term;
    fitRef.current = fitAddon;

    try {
      const ticket = await vpsApi.consoleTicket(vpsId);
      const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
      const wsBase = apiBase.replace(/^https:\/\//, 'wss://').replace(/^http:\/\//, 'ws://').replace(/\/+$/, '');
      const ws = new WebSocket(`${wsBase}${ticket.wsPath}`);
      wsRef.current = ws;

      ws.onopen = () => {
        setState('connected');
        fitAddon.fit();
        ws.send(JSON.stringify({ type: 'resize', cols: term.cols, rows: term.rows }));
        pingRef.current = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 25000);
      };

      ws.onmessage = (ev) => {
        if (typeof ev.data === 'string') {
          term.write(ev.data);
          const next = historyRef.current + ev.data;
          historyRef.current = next.length > MAX_HISTORY_CHARS ? next.slice(-MAX_HISTORY_CHARS) : next;
          sessionStorage.setItem(storageKey, historyRef.current);
        }
      };

      ws.onerror = () => {
        setState('error');
        setErrorMsg('Lỗi kết nối Terminal tới Proxmox.');
      };

      ws.onclose = (ev) => {
        if (pingRef.current !== null) {
          window.clearInterval(pingRef.current);
          pingRef.current = null;
        }
        if (disposedRef.current) return;
        setState(ev.wasClean ? 'disconnected' : 'error');
        if (!ev.wasClean && ev.reason) {
          setErrorMsg(ev.reason);
        }
        if (running && reconnectRef.current === null) {
          reconnectRef.current = window.setTimeout(() => {
            reconnectRef.current = null;
            if (!disposedRef.current && running) {
              void connect();
            }
          }, 3000);
        }
      };

      term.onData((data) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'input', data }));
        }
      });

      term.onResize(({ cols, rows }) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'resize', cols, rows }));
        }
      });
    } catch (err) {
      if (disposedRef.current) return;
      setState('error');
      setErrorMsg(extractErrorMessage(err, 'Không lấy được vé Console'));
      if (running && reconnectRef.current === null) {
        reconnectRef.current = window.setTimeout(() => {
          reconnectRef.current = null;
          if (!disposedRef.current && running) {
            void connect();
          }
        }, 3000);
      }
    }
  }, [cleanup, running, storageKey, vpsId]);

  useEffect(() => {
    disposedRef.current = false;
    if (running) {
      void connect();
    } else {
      cleanup();
      setState('idle');
    }
    return () => {
      disposedRef.current = true;
      cleanup();
    };
  }, [cleanup, connect, running]);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(() => {
      fitRef.current?.fit();
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  if (!running) {
    return (
      <div className="rounded-xl border border-border bg-surface p-10 text-center text-sm text-slate-500">
        VPS đang tắt — Hãy bật máy để sử dụng Terminal Console.
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Terminal className="h-4 w-4 text-primary-500" />
          <span className="font-medium">
            {state === 'connecting' && 'Đang kết nối Terminal...'}
            {state === 'connected' && 'Đã kết nối Serial Terminal (xterm.js)'}
            {state === 'disconnected' && 'Đang tự động kết nối lại...'}
            {state === 'error' && `${errorMsg || 'Lỗi kết nối'} (tự thử lại sau 3s)`}
            {state === 'idle' && 'Sẵn sàng'}
          </span>
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold',
              state === 'connected'
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : state === 'connecting'
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  : 'bg-red-500/15 text-red-500',
            )}
          >
            <Radio className={cn('h-3 w-3', state === 'connected' && 'animate-pulse')} />
            {state === 'connected' ? 'Live WS' : state === 'connecting' ? 'Connecting' : 'Reconnecting'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              historyRef.current = '';
              sessionStorage.removeItem(storageKey);
              termRef.current?.clear();
            }}
            className="glass-hover inline-flex h-8 items-center gap-1 rounded-full border border-slate-200/70 bg-white/60 px-3 text-xs font-semibold backdrop-blur-sm transition-[background-color,box-shadow,transform] duration-200 active:scale-95 dark:border-white/10 dark:bg-white/[0.06]"
          >
            <Trash2 className="h-3.5 w-3.5" /> Xóa lịch sử
          </button>
          <button
            type="button"
            onClick={() => void containerRef.current?.requestFullscreen()}
            className="glass-hover inline-flex h-8 items-center gap-1 rounded-full border border-slate-200/70 bg-white/60 px-3 text-xs font-semibold backdrop-blur-sm transition-[background-color,box-shadow,transform] duration-200 active:scale-95 dark:border-white/10 dark:bg-white/[0.06]"
          >
            <Maximize2 className="h-3.5 w-3.5" /> Toàn màn hình
          </button>
          <button
            type="button"
            onClick={() => void connect()}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-primary-500 px-3 text-xs font-semibold text-white shadow-sm shadow-primary-500/25 transition-[background-color,box-shadow,transform] duration-200 hover:bg-primary-600 active:scale-95 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Kết nối lại
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="h-[520px] w-full overflow-hidden rounded-lg border border-border bg-[#0B0E0F] p-2"
      />
      <p className="text-[11px] text-slate-500">
        Mẹo: Nếu chỉ thấy <code className="font-mono">starting serial terminal on interface serial0</code> mà chưa hiện{' '}
        <code className="font-mono">login:</code>, hãy nhấn <strong>Enter</strong>; nếu vẫn không hiện, hãy bật{' '}
        <code className="font-mono">serial-getty@ttyS0</code> (hoặc tham số kernel <code className="font-mono">console=ttyS0</code>) trong VM/template Proxmox.
      </p>
    </div>
  );
}
