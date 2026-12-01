import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/api/admin';
import { extractErrorMessage } from '@/api/client';
import type { IpType, VmType } from '@/api/types';
import { useUiStore } from '@/stores/ui.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatDateTime, formatVnd } from '@/lib/format';

export function AdminNodesPage() {
  const { data: nodes } = useQuery({ queryKey: ['admin', 'nodes'], queryFn: adminApi.listNodes });
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('pve');
  const [apiBaseUrl, setApiBaseUrl] = useState('https://proxmox.fleeforezz.casa/api2/json');
  const [tokenId, setTokenId] = useState('poxy-api@pve!backend');
  const [tokenSecret, setTokenSecret] = useState('');
  const [defaultStorage, setDefaultStorage] = useState('local-lvm');
  const [publicBridge, setPublicBridge] = useState('vmbr0');
  const [natBridge, setNatBridge] = useState('vmbr1');
  const [maxVcpu, setMaxVcpu] = useState(16);
  const [maxRamMb, setMaxRamMb] = useState(32768);

  const createNode = useMutation({
    mutationFn: () =>
      adminApi.createNode({
        name,
        apiBaseUrl,
        tokenId,
        tokenSecret,
        defaultStorage,
        publicBridge,
        natBridge: natBridge.trim() || undefined,
        maxVcpu,
        maxRamMb,
      }),
    onSuccess: () => {
      pushToast('success', 'Đã thêm Node Proxmox');
      setShowForm(false);
      setTokenSecret('');
      void qc.invalidateQueries({ queryKey: ['admin', 'nodes'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const testConn = useMutation({
    mutationFn: (id: string) => adminApi.testNode(id),
    onSuccess: (res) => {
      if (res.ok) pushToast('success', `Kết nối OK — Proxmox ${res.version}`);
      else pushToast('error', `Lỗi kết nối: ${res.error}`);
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const setConsolePw = useMutation({
    mutationFn: ({ id, pw }: { id: string; pw: string }) => adminApi.setNodeConsolePassword(id, pw),
    onSuccess: () => pushToast('success', 'Đã lưu mật khẩu Console cho node'),
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    createNode.mutate();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Node Proxmox</h1>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="h-9 rounded-lg bg-primary-500 px-4 text-xs font-semibold text-white hover:bg-primary-600"
        >
          {showForm ? 'Đóng form' : '+ Thêm Node'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="grid gap-3 rounded-xl border border-border bg-surface p-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-500">Tên Node trên Proxmox</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="pve"
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">API Base URL</label>
            <input
              required
              value={apiBaseUrl}
              onChange={(e) => setApiBaseUrl(e.target.value)}
              placeholder="https://proxmox.fleeforezz.casa/api2/json"
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Token ID</label>
            <input
              required
              value={tokenId}
              onChange={(e) => setTokenId(e.target.value)}
              placeholder="poxy-api@pve!backend"
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Token Secret</label>
            <input
              required
              type="password"
              value={tokenSecret}
              onChange={(e) => setTokenSecret(e.target.value)}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Storage mặc định</label>
            <input
              required
              value={defaultStorage}
              onChange={(e) => setDefaultStorage(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Public Bridge / NAT Bridge</label>
            <div className="mt-1 flex gap-2">
              <input
                required
                value={publicBridge}
                onChange={(e) => setPublicBridge(e.target.value)}
                placeholder="vmbr0"
                className="h-9 w-full rounded-lg border border-border bg-app px-3 text-sm"
              />
              <input
                value={natBridge}
                onChange={(e) => setNatBridge(e.target.value)}
                placeholder="vmbr1"
                className="h-9 w-full rounded-lg border border-border bg-app px-3 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Max vCPU</label>
            <input
              type="number"
              min={1}
              value={maxVcpu}
              onChange={(e) => setMaxVcpu(Number(e.target.value))}
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Max RAM (MB)</label>
            <input
              type="number"
              min={512}
              value={maxRamMb}
              onChange={(e) => setMaxRamMb(Number(e.target.value))}
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={createNode.isPending}
              className="h-9 rounded-lg bg-primary-500 px-5 text-xs font-semibold text-white hover:bg-primary-600 disabled:opacity-50"
            >
              {createNode.isPending ? 'Đang lưu...' : 'Lưu Node'}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Tên node</th>
              <th className="px-4 py-3">API URL</th>
              <th className="px-4 py-3">Storage / Bridge</th>
              <th className="px-4 py-3 text-right">Kiểm tra</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {nodes?.map((n) => (
              <tr key={n.id}>
                <td className="px-4 py-3 font-semibold">{n.name}</td>
                <td className="px-4 py-3 font-mono text-xs">{n.apiBaseUrl}</td>
                <td className="px-4 py-3 text-xs">{n.defaultStorage} / {n.publicBridge}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      const pw = window.prompt(`Nhập mật khẩu của user Proxmox (${n.tokenId.split('!')[0]}) để mở Serial Terminal:`);
                      if (pw && pw.trim()) setConsolePw.mutate({ id: n.id, pw: pw.trim() });
                    }}
                    className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Mật khẩu Console
                  </button>
                  <button
                    type="button"
                    onClick={() => testConn.mutate(n.id)}
                    className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Test kết nối
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminPlansPage() {
  const { data: plans } = useQuery({ queryKey: ['admin', 'plans'], queryFn: adminApi.listPlans });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Gói VPS</h1>
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Mã / Tên</th>
              <th className="px-4 py-3">Loại</th>
              <th className="px-4 py-3">Cấu hình</th>
              <th className="px-4 py-3">Giá/tháng</th>
              <th className="px-4 py-3">Giảm SV</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {plans?.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold">{p.name}</p>
                  <p className="font-mono text-xs text-slate-500">{p.code}</p>
                </td>
                <td className="px-4 py-3">{p.vmType}</td>
                <td className="px-4 py-3 text-xs">{p.vcpu} vCPU / {p.ramMb}MB / {p.diskGb}GB</td>
                <td className="px-4 py-3 font-medium">{formatVnd(p.priceMonthly)}</td>
                <td className="px-4 py-3">{p.studentDiscountPct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminTemplatesPage() {
  const { data } = useQuery({ queryKey: ['admin', 'templates'], queryFn: adminApi.listTemplates });
  const { data: nodes } = useQuery({ queryKey: ['admin', 'nodes'], queryFn: adminApi.listNodes });
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const [showForm, setShowForm] = useState(false);
  const [nodeId, setNodeId] = useState('');
  const [name, setName] = useState('Ubuntu 22.04 LTS');
  const [slug, setSlug] = useState('ubuntu-22.04');
  const [vmType, setVmType] = useState<VmType>('KVM');
  const [vmid, setVmid] = useState(9000);
  const [defaultUser, setDefaultUser] = useState('ubuntu');

  const effectiveNodeId = nodeId || nodes?.[0]?.id || '';

  const createTpl = useMutation({
    mutationFn: () =>
      adminApi.createTemplate({
        nodeId: effectiveNodeId,
        name,
        slug,
        vmType,
        proxmoxTemplateVmid: vmid,
        defaultUser,
        active: true,
      }),
    onSuccess: () => {
      pushToast('success', 'Đã thêm OS Template');
      setShowForm(false);
      void qc.invalidateQueries({ queryKey: ['admin', 'templates'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Hệ điều hành (OS Templates)</h1>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="h-9 rounded-lg bg-primary-500 px-4 text-xs font-semibold text-white"
        >
          {showForm ? 'Đóng form' : '+ Thêm Template'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createTpl.mutate();
          }}
          className="grid gap-3 rounded-xl border border-border bg-surface p-5 sm:grid-cols-3"
        >
          <div>
            <label className="block text-xs font-medium text-slate-500">Node</label>
            <select
              value={effectiveNodeId}
              onChange={(e) => setNodeId(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-2 text-sm"
            >
              {nodes?.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Tên hiển thị</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Slug</label>
            <input
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Loại</label>
            <select
              value={vmType}
              onChange={(e) => setVmType(e.target.value as VmType)}
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-2 text-sm"
            >
              <option value="KVM">KVM</option>
              <option value="LXC">LXC</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">VMID Template trên Proxmox</label>
            <input
              required
              type="number"
              value={vmid}
              onChange={(e) => setVmid(Number(e.target.value))}
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">User mặc định</label>
            <input
              required
              value={defaultUser}
              onChange={(e) => setDefaultUser(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-xs"
            />
          </div>
          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={!effectiveNodeId || createTpl.isPending}
              className="h-9 rounded-lg bg-primary-500 px-5 text-xs font-semibold text-white disabled:opacity-50"
            >
              Lưu Template
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Tên</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Loại</th>
              <th className="px-4 py-3">VMID mẫu</th>
              <th className="px-4 py-3">User</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data?.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3 font-semibold">{t.name}</td>
                <td className="px-4 py-3 font-mono text-xs">{t.slug}</td>
                <td className="px-4 py-3">{t.vmType}</td>
                <td className="px-4 py-3 font-mono">{t.proxmoxTemplateVmid}</td>
                <td className="px-4 py-3 font-mono text-xs">{t.defaultUser}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminIpsPage() {
  const { data } = useQuery({ queryKey: ['admin', 'ips'], queryFn: () => adminApi.listIps() });
  const { data: nodes } = useQuery({ queryKey: ['admin', 'nodes'], queryFn: adminApi.listNodes });
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const [showForm, setShowForm] = useState(false);
  const [nodeId, setNodeId] = useState('');
  const [ipType, setIpType] = useState<IpType>('PUBLIC_V4');
  const [ipsText, setIpsText] = useState('');
  const [cidrPrefix, setCidrPrefix] = useState(24);
  const [gateway, setGateway] = useState('');

  const effectiveNodeId = nodeId || nodes?.[0]?.id || '';

  const addIps = useMutation({
    mutationFn: () =>
      adminApi.addIps({
        nodeId: effectiveNodeId,
        ipType,
        ips: ipsText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
        cidrPrefix,
        gateway: gateway.trim(),
      }),
    onSuccess: (res) => {
      pushToast('success', `Đã thêm ${res.added} IP (bỏ qua ${res.skipped})`);
      setShowForm(false);
      setIpsText('');
      void qc.invalidateQueries({ queryKey: ['admin', 'ips'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Pool IP</h1>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="h-9 rounded-lg bg-primary-500 px-4 text-xs font-semibold text-white"
        >
          {showForm ? 'Đóng form' : '+ Thêm IP'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addIps.mutate();
          }}
          className="grid gap-3 rounded-xl border border-border bg-surface p-5 sm:grid-cols-2"
        >
          <div>
            <label className="block text-xs font-medium text-slate-500">Node</label>
            <select
              value={effectiveNodeId}
              onChange={(e) => setNodeId(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-2 text-sm"
            >
              {nodes?.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Loại IP</label>
            <select
              value={ipType}
              onChange={(e) => setIpType(e.target.value as IpType)}
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-2 text-sm"
            >
              <option value="PUBLIC_V4">PUBLIC_V4 (KVM)</option>
              <option value="INTERNAL_NAT">INTERNAL_NAT (NAT)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Gateway</label>
            <input
              required
              value={gateway}
              onChange={(e) => setGateway(e.target.value)}
              placeholder="192.168.1.1"
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">CIDR Prefix</label>
            <input
              required
              type="number"
              min={1}
              max={32}
              value={cidrPrefix}
              onChange={(e) => setCidrPrefix(Number(e.target.value))}
              className="mt-1 h-9 w-full rounded-lg border border-border bg-app px-3 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-500">Danh sách IP (mỗi dòng 1 IP)</label>
            <textarea
              required
              rows={3}
              value={ipsText}
              onChange={(e) => setIpsText(e.target.value)}
              placeholder={'192.168.1.201\n192.168.1.202'}
              className="mt-1 w-full rounded-lg border border-border bg-app p-3 font-mono text-xs"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={!effectiveNodeId || addIps.isPending}
              className="h-9 rounded-lg bg-primary-500 px-5 text-xs font-semibold text-white disabled:opacity-50"
            >
              Lưu IP Pool
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Địa chỉ IP</th>
              <th className="px-4 py-3">Loại</th>
              <th className="px-4 py-3">Gateway</th>
              <th className="px-4 py-3">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data?.map((ip) => (
              <tr key={ip.id}>
                <td className="px-4 py-3 font-mono text-xs">{ip.ipAddress}/{ip.cidrPrefix}</td>
                <td className="px-4 py-3 text-xs">{ip.ipType}</td>
                <td className="px-4 py-3 font-mono text-xs">{ip.gateway}</td>
                <td className="px-4 py-3 text-xs font-semibold">{ip.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminOrdersPage() {
  const { data } = useQuery({ queryKey: ['admin', 'orders'], queryFn: adminApi.listOrders });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Đơn hàng hệ thống</h1>
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Mã đơn</th>
              <th className="px-4 py-3">Loại</th>
              <th className="px-4 py-3">Số tiền</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">Ngày tạo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data?.map((o) => (
              <tr key={String(o.id)}>
                <td className="px-4 py-3 font-mono text-xs">{String(o.orderCode)}</td>
                <td className="px-4 py-3 text-xs">{String(o.orderType)}</td>
                <td className="px-4 py-3 font-medium">{formatVnd(Number(o.totalAmount ?? 0))}</td>
                <td className="px-4 py-3"><StatusBadge status={String(o.status)} /></td>
                <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(String(o.createdAt))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminPaymentsPage() {
  const { data } = useQuery({ queryKey: ['admin', 'payments'], queryFn: adminApi.listPayments });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Giao dịch thanh toán</h1>
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Mã GD cổng</th>
              <th className="px-4 py-3">Nhà cung cấp</th>
              <th className="px-4 py-3">Số tiền</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">Thời gian</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data?.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-mono text-xs">{p.gatewayTxId}</td>
                <td className="px-4 py-3 text-xs">{p.provider}</td>
                <td className="px-4 py-3 font-medium">{formatVnd(p.amount)}</td>
                <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(p.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminVpsPage() {
  const { data } = useQuery({ queryKey: ['admin', 'vps'], queryFn: adminApi.listVps });
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const suspend = useMutation({
    mutationFn: (id: string) => adminApi.suspendVps(id),
    onSuccess: () => {
      pushToast('info', 'Đã tạm khóa VPS');
      void qc.invalidateQueries({ queryKey: ['admin', 'vps'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Quản lý VPS toàn hệ thống</h1>
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Hostname</th>
              <th className="px-4 py-3">VMID</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">Hết hạn</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data?.map((v) => {
              const id = String(v.id);
              const status = String(v.status);
              return (
                <tr key={id}>
                  <td className="px-4 py-3 font-semibold">{String(v.hostname)}</td>
                  <td className="px-4 py-3 font-mono text-xs">{v.vmid ? String(v.vmid) : '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={status} /></td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {formatDateTime(v.expiresAt ? String(v.expiresAt) : null)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {(status === 'RUNNING' || status === 'STOPPED') && (
                      <button
                        type="button"
                        onClick={() => suspend.mutate(id)}
                        className="rounded-lg bg-red-500 px-3 py-1 text-xs font-medium text-white"
                      >
                        Khóa
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminJobsPage() {
  const { data } = useQuery({
    queryKey: ['admin', 'jobs'],
    queryFn: adminApi.listJobs,
    refetchInterval: 5000,
  });
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const retry = useMutation({
    mutationFn: (id: string) => adminApi.retryJob(id),
    onSuccess: () => {
      pushToast('success', 'Đã đưa job vào hàng đợi');
      void qc.invalidateQueries({ queryKey: ['admin', 'jobs'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Tác vụ Proxmox (Jobs)</h1>
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Hành động</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">Thử lại</th>
              <th className="px-4 py-3">Lỗi</th>
              <th className="px-4 py-3">Cập nhật</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data?.map((j) => (
              <tr key={j.id}>
                <td className="px-4 py-3 font-mono text-xs font-semibold">{j.action}</td>
                <td className="px-4 py-3"><StatusBadge status={j.status} /></td>
                <td className="px-4 py-3 text-xs">{j.attempts}</td>
                <td className="max-w-xs truncate px-4 py-3 text-xs text-red-500">{j.errorMessage ?? '—'}</td>
                <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(j.updatedAt)}</td>
                <td className="px-4 py-3 text-right">
                  {j.status === 'FAILED' && (
                    <button
                      type="button"
                      onClick={() => retry.mutate(j.id)}
                      className="rounded-lg bg-primary-500 px-3 py-1 text-xs font-medium text-white"
                    >
                      Chạy lại
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
