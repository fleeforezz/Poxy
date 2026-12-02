import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Check,
  Cpu,
  CreditCard,
  Edit2,
  Eye,
  Lightbulb,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { adminApi } from '@/api/admin';
import { extractErrorMessage } from '@/api/client';
import type { PlanEntity, VmType } from '@/api/types';
import { useUiStore } from '@/stores/ui.store';
import { cn, formatVnd } from '@/lib/format';

type PlanForm = Omit<PlanEntity, 'id'>;

const EMPTY_FORM: PlanForm = {
  code: '',
  name: '',
  vmType: 'KVM',
  vcpu: 2,
  ramMb: 2048,
  diskGb: 30,
  bandwidthMbps: 100,
  priceMonthly: 90000,
  studentDiscountPct: 20,
  active: true,
};

const VM_TYPES: { type: VmType; title: string; desc: string }[] = [
  { type: 'KVM', title: 'KVM Full', desc: 'Kernel riêng, 1 IPv4 tĩnh chuẩn' },
  { type: 'NAT', title: 'NAT Shared', desc: 'Dùng chung IPv4, chia dải port' },
  { type: 'LXC', title: 'LXC Container', desc: 'Siêu nhẹ, boot nhanh, tối ưu RAM' },
];

export function AdminPlansPage() {
  const { data: plans, isLoading } = useQuery({ queryKey: ['admin', 'plans'], queryFn: adminApi.listPlans });
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const [filter, setFilter] = useState<'ALL' | VmType>('ALL');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PlanForm>(EMPTY_FORM);

  const savePlan = useMutation({
    mutationFn: () => (editingId ? adminApi.updatePlan(editingId, form) : adminApi.createPlan(form)),
    onSuccess: () => {
      pushToast('success', editingId ? 'Đã cập nhật cấu hình gói VPS' : 'Đã tạo gói VPS mới');
      setModalOpen(false);
      void qc.invalidateQueries({ queryKey: ['admin', 'plans'] });
      void qc.invalidateQueries({ queryKey: ['plans'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const toggleActive = useMutation({
    mutationFn: (p: PlanEntity) =>
      adminApi.updatePlan(p.id, {
        code: p.code,
        name: p.name,
        vmType: p.vmType,
        vcpu: p.vcpu,
        ramMb: p.ramMb,
        diskGb: p.diskGb,
        bandwidthMbps: p.bandwidthMbps,
        priceMonthly: p.priceMonthly,
        studentDiscountPct: p.studentDiscountPct,
        active: !p.active,
      }),
    onSuccess: (updated) => {
      pushToast('info', `${updated.name}: ${updated.active ? 'Đang mở bán' : 'Đã tạm đóng'}`);
      void qc.invalidateQueries({ queryKey: ['admin', 'plans'] });
      void qc.invalidateQueries({ queryKey: ['plans'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p: PlanEntity) => {
    setEditingId(p.id);
    setForm({
      code: p.code,
      name: p.name,
      vmType: p.vmType,
      vcpu: p.vcpu,
      ramMb: p.ramMb,
      diskGb: p.diskGb,
      bandwidthMbps: p.bandwidthMbps,
      priceMonthly: p.priceMonthly,
      studentDiscountPct: p.studentDiscountPct,
      active: p.active,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    savePlan.mutate();
  };

  const filtered =
    plans?.filter((p) => {
      const matchType = filter === 'ALL' || p.vmType === filter;
      const q = search.trim().toLowerCase();
      const matchQuery = !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
      return matchType && matchQuery;
    }) ?? [];

  const studentPrice = Math.floor((form.priceMonthly * (100 - form.studentDiscountPct)) / 100);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Quản lý Gói VPS</h1>
          <p className="mt-1 text-sm text-slate-500">
            Cấu hình tài nguyên, giá niêm yết, % ưu đãi sinh viên và trạng thái mở bán.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary-500 px-4 text-xs font-semibold text-white hover:bg-primary-600 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
        >
          <Plus className="h-4 w-4" /> Thêm gói VPS
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['ALL', 'KVM', 'NAT', 'LXC'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={cn(
                'h-9 rounded-full px-3.5 text-xs font-semibold active:scale-95',
                filter === t
                  ? 'bg-primary-500 text-white dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200'
                  : 'glass-hover border border-border bg-surface text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
              )}
            >
              {t === 'ALL' ? `Tất cả (${plans?.length ?? 0})` : t}
            </button>
          ))}
        </div>

        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mã hoặc tên gói..."
            className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {/* Plans Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-border bg-app/50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Mã / Tên gói</th>
              <th className="px-4 py-3">Loại</th>
              <th className="px-4 py-3">Phần cứng</th>
              <th className="px-4 py-3">Băng thông</th>
              <th className="px-4 py-3">Giá / Ưu đãi SV</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                  Đang tải danh sách gói...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                  Không có gói nào phù hợp.
                </td>
              </tr>
            ) : (
              filtered.map((p) => {
                const svPrice = Math.floor((p.priceMonthly * (100 - p.studentDiscountPct)) / 100);
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs text-primary-500">{p.code}</p>
                      <p className="font-semibold">{p.name}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold',
                          p.vmType === 'KVM' && 'bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400',
                          p.vmType === 'NAT' && 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
                          p.vmType === 'LXC' && 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400',
                        )}
                      >
                        {p.vmType}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      <p className="font-semibold">{p.vcpu} vCPU · {p.ramMb} MB RAM</p>
                      <p className="text-slate-500">{p.diskGb} GB SSD NVMe</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">{p.bandwidthMbps} Mbps</td>
                    <td className="px-4 py-3 text-xs">
                      <div className="flex items-center gap-1.5">
                        {p.studentDiscountPct > 0 && (
                          <span className="text-slate-400 line-through">{formatVnd(p.priceMonthly)}</span>
                        )}
                        {p.studentDiscountPct > 0 && (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                            −{p.studentDiscountPct}%
                          </span>
                        )}
                      </div>
                      <p className="font-bold text-slate-900 dark:text-slate-100">{formatVnd(svPrice)}/th</p>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleActive.mutate(p)}
                        className="inline-flex items-center gap-2 text-xs font-medium active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                      >
                        <span
                          className={cn(
                            'relative inline-flex h-5 w-9 items-center rounded-full transition-colors',
                            p.active ? 'bg-primary-500' : 'bg-slate-300 dark:bg-slate-700',
                          )}
                        >
                          <span
                            className={cn(
                              'inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform',
                              p.active ? 'translate-x-4' : 'translate-x-1',
                            )}
                          />
                        </span>
                        <span className={p.active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}>
                          {p.active ? 'Đang bán' : 'Đã đóng'}
                        </span>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="glass-hover inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                      >
                        <Edit2 className="h-3.5 w-3.5" /> Sửa
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 2-Column Create/Edit Modal with Live Preview */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="w-full max-w-5xl rounded-2xl border border-border bg-elevated shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-500 text-white">
                  <SlidersHorizontal className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold">
                    {editingId ? 'Chỉnh sửa cấu hình gói VPS' : 'Tạo gói VPS mới'}
                  </h2>
                  <p className="font-mono text-xs text-slate-500">
                    {form.code ? `#${form.code}` : 'Đồng bộ trực tiếp với Catalog & Proxmox'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Đóng"
                className="glass-hover rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-[background-color,box-shadow,transform] duration-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="grid gap-6 p-6 lg:grid-cols-12">
                {/* Left Column: Form */}
                <div className="space-y-5 lg:col-span-7">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold">Mã gói (code)</label>
                      <input
                        required
                        value={form.code}
                        onChange={(e) => setForm({ ...form, code: e.target.value })}
                        placeholder="sv-kvm-start"
                        className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-xs outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold">Tên hiển thị gói</label>
                      <input
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="SV-KVM START"
                        className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 text-sm outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                  </div>

                  {/* VM Type */}
                  <div>
                    <label className="block text-xs font-semibold">Loại ảo hóa &amp; Công nghệ</label>
                    <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                      {VM_TYPES.map((vt) => (
                        <button
                          key={vt.type}
                          type="button"
                          onClick={() => setForm({ ...form, vmType: vt.type })}
                          className={cn(
                            'rounded-xl border p-3 text-left transition',
                            form.vmType === vt.type
                              ? 'border-primary-500 bg-primary-50/70 dark:bg-primary-500/15'
                              : 'border-border bg-app hover:border-primary-500/40',
                          )}
                        >
                          <p className="text-xs font-bold">{vt.title}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">{vt.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hardware */}
                  <div className="rounded-xl border border-border bg-app p-4">
                    <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide">
                      <Cpu className="h-3.5 w-3.5 text-primary-500" /> Tài nguyên phần cứng
                    </h3>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] text-slate-500">vCPU Core</label>
                        <input
                          required
                          type="number"
                          min={1}
                          value={form.vcpu}
                          onChange={(e) => setForm({ ...form, vcpu: Number(e.target.value) })}
                          className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500">
                          Dung lượng RAM (MB) — ~{(form.ramMb / 1024).toFixed(1)} GB
                        </label>
                        <input
                          required
                          type="number"
                          min={128}
                          step={128}
                          value={form.ramMb}
                          onChange={(e) => setForm({ ...form, ramMb: Number(e.target.value) })}
                          className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500">Ổ cứng NVMe (GB)</label>
                        <input
                          required
                          type="number"
                          min={1}
                          value={form.diskGb}
                          onChange={(e) => setForm({ ...form, diskGb: Number(e.target.value) })}
                          className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500">Băng thông cổng (Mbps)</label>
                        <input
                          required
                          type="number"
                          min={1}
                          value={form.bandwidthMbps}
                          onChange={(e) => setForm({ ...form, bandwidthMbps: Number(e.target.value) })}
                          className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Pricing */}
                  <div className="rounded-xl border border-border bg-app p-4">
                    <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide">
                      <CreditCard className="h-3.5 w-3.5 text-primary-500" /> Định giá cước &amp; Chiết khấu Sinh viên
                    </h3>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="block text-[11px] text-slate-500">Giá niêm yết (₫/tháng)</label>
                        <input
                          required
                          type="number"
                          min={0}
                          step={1000}
                          value={form.priceMonthly}
                          onChange={(e) => setForm({ ...form, priceMonthly: Number(e.target.value) })}
                          className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500">Ưu đãi giảm SV (%)</label>
                        <input
                          required
                          type="number"
                          min={0}
                          max={100}
                          value={form.studentDiscountPct}
                          onChange={(e) => setForm({ ...form, studentDiscountPct: Number(e.target.value) })}
                          className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500">Giá thực tế Sinh viên</label>
                        <div className="mt-1 flex h-9 items-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          {formatVnd(studentPrice)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Active Checkbox */}
                  <label className="flex items-start gap-3 rounded-xl border border-border bg-app p-3.5 text-xs">
                    <input
                      type="checkbox"
                      checked={form.active}
                      onChange={(e) => setForm({ ...form, active: e.target.checked })}
                      className="mt-0.5 h-4 w-4 rounded accent-primary-500"
                    />
                    <div>
                      <p className="font-semibold">Đang mở bán công khai</p>
                      <p className="text-slate-500">Khách hàng có thể nhìn thấy và tạo đơn hàng từ `/pricing` và `/app/vps/new`.</p>
                    </div>
                  </label>
                </div>

                {/* Right Column: Live Preview */}
                <div className="space-y-4 lg:col-span-5">
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Eye className="h-3.5 w-3.5" /> Xem trước giao diện người dùng
                    </span>
                    <span className="text-primary-500">Live Preview</span>
                  </div>

                  <div className="rounded-2xl border border-primary-500 bg-surface p-5 shadow-md ring-1 ring-primary-500">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-[10px] font-semibold text-primary-600 dark:bg-primary-500/15 dark:text-primary-400">
                        {form.vmType}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">{form.code || 'plan-code'}</span>
                    </div>

                    <h4 className="mt-3 text-lg font-bold">{form.name || 'Tên gói VPS'}</h4>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-3xl font-bold text-primary-500">{formatVnd(studentPrice)}</span>
                      <span className="text-xs text-slate-500">/ tháng</span>
                    </div>
                    {form.studentDiscountPct > 0 && (
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        <span className="text-slate-400 line-through">{formatVnd(form.priceMonthly)}</span>
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
                          −{form.studentDiscountPct}% Sinh viên
                        </span>
                      </div>
                    )}

                    <ul className="mt-4 space-y-2 border-t border-border pt-4 text-xs text-slate-600 dark:text-slate-300">
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-500" /> {form.vcpu} vCPU hiệu năng cao
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-500" /> {form.ramMb} MB RAM DDR4
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-500" /> {form.diskGb} GB SSD NVMe
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-500" /> {form.bandwidthMbps} Mbps Băng thông
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-500" />{' '}
                        {form.vmType === 'NAT' ? 'Shared IPv4 + NAT Ports' : '1 IPv4 Dedicated riêng'}
                      </li>
                    </ul>

                    <div className="mt-5 flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary-500 text-xs font-semibold text-white">
                      Thuê ngay gói này <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </div>

                  <div className="rounded-xl border border-primary-500/20 bg-primary-50/70 p-4 text-xs dark:bg-primary-500/10">
                    <p className="flex items-center gap-1.5 font-semibold text-primary-700 dark:text-primary-400">
                      <Lightbulb className="h-4 w-4" /> Mẹo cấu hình tối ưu
                    </p>
                    <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                      Sinh viên dùng email <code className="font-mono">.edu.vn</code> được áp dụng tự động mức giảm
                      giá khi tạo đơn hàng. Thay đổi ở đây có hiệu lực ngay trên trang Bảng giá và Checkout.
                    </p>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="glass-hover h-9 rounded-full border border-border px-4 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-[background-color,box-shadow,transform] duration-200"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={savePlan.isPending}
                  className="h-9 rounded-full bg-primary-500 px-5 text-xs font-semibold text-white hover:bg-primary-600 disabled:opacity-50 active:scale-95 transition-[background-color,box-shadow,transform] duration-200 dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200"
                >
                  {savePlan.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
