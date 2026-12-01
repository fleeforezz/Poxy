import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, RefreshCw, Search } from 'lucide-react';
import { useVpsList } from '@/hooks/useQueries';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatDateTime } from '@/lib/format';

export function VpsListPage() {
  const { data, isLoading, isError, refetch } = useVpsList();
  const [search, setSearch] = useState('');

  const filtered =
    data?.filter(
      (v) =>
        v.hostname.toLowerCase().includes(search.toLowerCase()) ||
        (v.ipAddress ?? '').includes(search),
    ) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">VPS của tôi</h1>
        <Link
          to="/app/vps/new"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary-500 px-4 text-sm font-medium text-white hover:bg-primary-600"
        >
          <PlusCircle className="h-4 w-4" /> Thuê VPS mới
        </Link>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo hostname hoặc IP..."
          className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary-500"
        />
      </div>

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-xl bg-surface" />
      ) : isError ? (
        <div className="rounded-xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-red-500">Không tải được danh sách VPS.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-primary-500 px-4 py-2 text-xs text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Thử lại
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">
          <p className="text-sm text-slate-500">Chưa có VPS phù hợp.</p>
          <Link
            to="/app/vps/new"
            className="mt-3 inline-flex h-9 items-center rounded-lg bg-primary-500 px-4 text-xs font-medium text-white"
          >
            Thuê VPS đầu tiên
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3">Hostname / OS</th>
                <th className="px-4 py-3">Địa chỉ IP</th>
                <th className="px-4 py-3">Gói</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Hết hạn</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <Link to={`/app/vps/${v.id}`} className="font-semibold hover:text-primary-500">
                      {v.hostname}
                    </Link>
                    <p className="text-xs text-slate-500">{v.osName}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{v.ipAddress ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span>{v.planName}</span>
                    <span className="ml-1.5 text-xs text-slate-500">({v.planType})</span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={v.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(v.expiresAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/app/vps/${v.id}`}
                      className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Quản lý
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
