import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Cpu,
  HardDrive,
  Info,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Server,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { adminApi } from '@/api/admin';
import { extractErrorMessage } from '@/api/client';
import type { VmType } from '@/api/types';
import { useUiStore } from '@/stores/ui.store';
import { cn } from '@/lib/format';

type FilterTab = 'ALL' | 'KVM' | 'LXC' | 'ACTIVE' | 'INACTIVE';

function toSlug(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function AdminTemplatesPage() {
  const { data: templates, isLoading, isFetching } = useQuery({
    queryKey: ['admin', 'templates'],
    queryFn: adminApi.listTemplates,
  });
  const { data: nodes } = useQuery({ queryKey: ['admin', 'nodes'], queryFn: adminApi.listNodes });
  const { data: vpsList } = useQuery({ queryKey: ['admin', 'vps'], queryFn: adminApi.listVps });

  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const [tab, setTab] = useState<FilterTab>('ALL');
  const [nodeFilter, setNodeFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  // Create Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [nodeId, setNodeId] = useState('');
  const [name, setName] = useState('Ubuntu 24.04 LTS');
  const [slug, setSlug] = useState('ubuntu-24.04');
  const [slugTouched, setSlugTouched] = useState(false);
  const [vmType, setVmType] = useState<VmType>('KVM');
  const [vmid, setVmid] = useState(5000);
  const [defaultUser, setDefaultUser] = useState('ubuntu');
  const [active, setActive] = useState(true);

  const effectiveNodeId = nodeId || nodes?.[0]?.id || '';

  const createTpl = useMutation({
    mutationFn: () =>
      adminApi.createTemplate({
        nodeId: effectiveNodeId,
        name: name.trim(),
        slug: slug.trim(),
        vmType,
        proxmoxTemplateVmid: vmid,
        defaultUser: defaultUser.trim(),
        active,
      }),
    onSuccess: () => {
      pushToast('success', 'Đã thêm OS Template mới');
      setModalOpen(false);
      void qc.invalidateQueries({ queryKey: ['admin', 'templates'] });
      void qc.invalidateQueries({ queryKey: ['os-templates'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const nodeMap = useMemo(() => new Map((nodes ?? []).map((n) => [n.id, n.name])), [nodes]);

  const usageByTemplate = useMemo(() => {
    const m = new Map<string, number>();
    for (const v of vpsList ?? []) {
      const tid = String(v.osTemplateId ?? '');
      m.set(tid, (m.get(tid) ?? 0) + 1);
    }
    return m;
  }, [vpsList]);

  const all = templates ?? [];
  const kvmCount = all.filter((t) => t.vmType === 'KVM').length;
  const lxcCount = all.filter((t) => t.vmType === 'LXC').length;
  const activeCount = all.filter((t) => t.active).length;
  const inactiveCount = all.length - activeCount;
  const activePct = all.length > 0 ? Math.round((activeCount / all.length) * 100) : 0;

  const topTemplate = all.reduce<(typeof all)[number] | undefined>((best, cur) => {
    if (!best) return cur;
    return (usageByTemplate.get(cur.id) ?? 0) > (usageByTemplate.get(best.id) ?? 0) ? cur : best;
  }, undefined);

  const filtered = all.filter((t) => {
    if (nodeFilter !== 'ALL' && t.nodeId !== nodeFilter) return false;
    if (tab === 'KVM' && t.vmType !== 'KVM') return false;
    if (tab === 'LXC' && t.vmType !== 'LXC') return false;
    if (tab === 'ACTIVE' && !t.active) return false;
    if (tab === 'INACTIVE' && t.active) return false;

    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      t.slug.toLowerCase().includes(q) ||
      String(t.proxmoxTemplateVmid).includes(q)
    );
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    createTpl.mutate();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">Kiro Admin / Quản lý Máy chủ &amp; IP / Hệ điều hành &amp; OS Templates</p>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="playfair-display text-3xl tracking-tight text-slate-900 dark:text-white">
              Quản lý Hệ điều hành &amp; OS Templates
            </h1>
            <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
              Proxmox VE Templates
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Quản lý các bản mẫu Cloud-Init KVM và LXC Container trên cụm Proxmox VE để cấp phát tự động cho sinh viên.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void qc.invalidateQueries({ queryKey: ['admin', 'templates'] })}
            className="glass-hover inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} /> Làm mới
          </button>
          <button
            type="button"
            onClick={() => {
              setSlugTouched(false);
              setModalOpen(true);
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary-500 px-4 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
          >
            <Plus className="h-4 w-4" /> Thêm hệ điều hành
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Tổng số Templates</span>
            <Layers className="h-4 w-4 text-primary-500" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            {all.length} <span className="text-xs font-normal text-slate-500">bản mẫu</span>
          </p>
          <p className="mt-2 text-xs text-slate-500">
            KVM: {kvmCount} · LXC: {lxcCount}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Đang kích hoạt</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {activeCount} <span className="text-xs font-normal text-slate-500">sẵn sàng</span>
          </p>
          <p className="mt-2 text-xs text-slate-500">Hiển thị tại trang Thuê VPS mới</p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Phổ biến nhất</span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 truncate text-base font-bold">{topTemplate?.name ?? '—'}</p>
          <p className="mt-2 text-xs text-slate-500">
            {topTemplate ? `${usageByTemplate.get(topTemplate.id) ?? 0} VPS đang dùng` : 'Chưa có dữ liệu'}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Tỉ lệ sẵn sàng</span>
            <HardDrive className="h-4 w-4 text-primary-500" />
          </div>
          <p className="mt-2 text-2xl font-bold">{activePct}%</p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${activePct}%` }} />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên OS, slug hoặc VMID..."
              className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <select
            value={nodeFilter}
            onChange={(e) => setNodeFilter(e.target.value)}
            className="h-9 rounded-lg border border-border bg-surface px-3 text-xs outline-none"
          >
            <option value="ALL">Tất cả Node</option>
            {nodes?.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['ALL', `Tất cả (${all.length})`],
              ['KVM', `KVM QEMU (${kvmCount})`],
              ['LXC', `LXC Container (${lxcCount})`],
              ['ACTIVE', `Đang bật (${activeCount})`],
              ['INACTIVE', `Tạm ẩn (${inactiveCount})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                'h-8 rounded-full px-3.5 text-xs font-semibold transition active:scale-95',
                tab === key
                  ? 'bg-primary-500 text-white'
                  : 'glass-hover border border-border bg-surface text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Templates Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-border bg-app/50 text-[11px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Hệ điều hành</th>
              <th className="px-4 py-3">Slug định danh</th>
              <th className="px-4 py-3">Loại</th>
              <th className="px-4 py-3">Node lưu trữ</th>
              <th className="px-4 py-3">VMID Proxmox</th>
              <th className="px-4 py-3">User mặc định</th>
              <th className="px-4 py-3">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                  Đang tải danh sách hệ điều hành...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                  Không có OS Template nào phù hợp.
                </td>
              </tr>
            ) : (
              filtered.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-xs font-bold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                        {t.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <p className="font-semibold">{t.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {usageByTemplate.get(t.id) ?? 0} VPS đang sử dụng
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <code className="rounded bg-app px-2 py-0.5 font-mono text-xs">{t.slug}</code>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                        t.vmType === 'KVM'
                          ? 'bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400'
                          : 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-400',
                      )}
                    >
                      {t.vmType}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Server className="h-3.5 w-3.5 text-slate-400" />
                      {nodeMap.get(t.nodeId) ?? t.nodeId.slice(0, 8)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs font-bold text-primary-600 dark:text-primary-400">
                    #{t.proxmoxTemplateVmid}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex items-center gap-1 font-mono text-xs">
                      <User className="h-3 w-3 text-slate-400" /> {t.defaultUser}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={cn(
                        'inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                        t.active
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-slate-500/15 text-slate-500',
                      )}
                    >
                      {t.active ? '● Hoạt động' : 'Tạm ẩn'}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-app/40 px-4 py-2.5 text-[11px] text-slate-500">
          <span>
            Mẹo: Template KVM cần cài sẵn <code className="font-mono">cloud-init</code> và{' '}
            <code className="font-mono">qemu-guest-agent</code> để cấp IP và đổi mật khẩu tự động.
          </span>
          <span>
            Hiển thị {filtered.length} / {all.length} Templates
          </span>
        </div>
      </div>

      {/* Add OS Template Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-border bg-elevated shadow-2xl">
            <div className="flex items-start justify-between border-b border-border px-6 py-4">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold">
                  <span className="h-2 w-2 rounded-full bg-primary-500" />
                  Thêm OS Template mới từ Proxmox VE
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Nhập thông tin VMID Cloud-Init template hoặc Proxmox LXC template đã chuẩn bị sẵn trên cụm PVE.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Đóng"
                className="glass-hover rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-[background-color,box-shadow,transform] duration-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold">Tên hiển thị OS *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setName(val);
                      if (!slugTouched) setSlug(toSlug(val));
                    }}
                    placeholder="Ubuntu 24.04 LTS"
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 text-sm outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Slug định danh API *</label>
                  <input
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(e.target.value);
                    }}
                    placeholder="ubuntu-24.04"
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-xs outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold">Loại ảo hóa trên Proxmox</label>
                <div className="mt-1.5 grid grid-cols-2 gap-3">
                  {(
                    [
                      ['KVM', 'KVM QEMU (Cloud-Init)'],
                      ['LXC', 'LXC Container'],
                    ] as const
                  ).map(([t, label]) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setVmType(t)}
                      className={cn(
                        'flex h-10 items-center justify-center gap-2 rounded-full border text-xs font-semibold transition active:scale-95',
                        vmType === t
                          ? 'border-primary-500 bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400'
                          : 'glass-hover border-border bg-app text-slate-500',
                      )}
                    >
                      <Cpu className="h-4 w-4" /> {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold">Proxmox Target Node *</label>
                  <select
                    value={effectiveNodeId}
                    onChange={(e) => setNodeId(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-2.5 text-sm"
                  >
                    {nodes?.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold">Template VMID *</label>
                  <input
                    required
                    type="number"
                    min={100}
                    value={vmid}
                    onChange={(e) => setVmid(Number(e.target.value))}
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">User mặc định *</label>
                  <input
                    required
                    value={defaultUser}
                    onChange={(e) => setDefaultUser(e.target.value)}
                    placeholder="ubuntu"
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-primary-500/20 bg-primary-50/70 p-3.5 text-xs dark:bg-primary-500/10">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-500" />
                <p className="text-slate-600 dark:text-slate-300">
                  Tự động cấu hình SSH Key &amp; Password reset qua Cloud-Init khi clone từ VMID này (yêu cầu template
                  đã bật Cloud-Init Drive và <code className="font-mono">serial0</code> cho xterm.js).
                </p>
              </div>

              <label className="flex items-center justify-between rounded-xl border border-border bg-app p-3.5 text-xs">
                <div>
                  <p className="font-semibold">Kích hoạt ngay cho sinh viên lựa chọn</p>
                  <p className="text-slate-500">Sau khi lưu, template sẽ hiển thị tại trang Thuê VPS mới.</p>
                </div>
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 rounded accent-primary-500"
                />
              </label>

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="glass-hover h-9 rounded-full border border-border px-4 text-xs font-medium active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={!effectiveNodeId || createTpl.isPending}
                  className="h-9 rounded-full bg-primary-500 px-5 text-xs font-semibold text-white hover:bg-primary-600 disabled:opacity-50 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                >
                  {createTpl.isPending ? 'Đang lưu...' : 'Lưu OS Template'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}