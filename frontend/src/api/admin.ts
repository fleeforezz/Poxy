import { apiClient } from '@/api/client';
import type {
  IpPool,
  IpStatus,
  IpType,
  NodeResponse,
  OsTemplate,
  PaymentTransaction,
  PlanEntity,
  ProvisioningJob,
  VmType,
  VpsResponse,
} from '@/api/types';

export const adminApi = {
  listNodes: () => apiClient.get<NodeResponse[]>('/admin/nodes').then((r) => r.data),
  createNode: (payload: {
    name: string;
    apiBaseUrl: string;
    tokenId: string;
    tokenSecret: string;
    consolePassword?: string;
    defaultStorage: string;
    publicBridge: string;
    natBridge?: string;
    maxVcpu: number;
    maxRamMb: number;
  }) => apiClient.post<NodeResponse>('/admin/nodes', payload).then((r) => r.data),
  testNode: (id: string) =>
    apiClient.post<{ ok: boolean; version?: string; error?: string }>(`/admin/nodes/${id}/test-connection`).then((r) => r.data),
  setNodeConsolePassword: (id: string, consolePassword: string) =>
    apiClient.patch<NodeResponse>(`/admin/nodes/${id}/console-password`, { consolePassword }).then((r) => r.data),

  listPlans: () => apiClient.get<PlanEntity[]>('/admin/plans').then((r) => r.data),
  createPlan: (payload: Omit<PlanEntity, 'id'>) =>
    apiClient.post<PlanEntity>('/admin/plans', payload).then((r) => r.data),
  updatePlan: (id: string, payload: Omit<PlanEntity, 'id'>) =>
    apiClient.put<PlanEntity>(`/admin/plans/${id}`, payload).then((r) => r.data),

  listTemplates: () => apiClient.get<OsTemplate[]>('/admin/os-templates').then((r) => r.data),
  createTemplate: (payload: {
    nodeId: string;
    name: string;
    slug: string;
    vmType: VmType;
    proxmoxTemplateVmid: number;
    defaultUser: string;
    active?: boolean;
  }) => apiClient.post<OsTemplate>('/admin/os-templates', payload).then((r) => r.data),

  listIps: (status?: IpStatus) =>
    apiClient.get<IpPool[]>('/admin/ip-pools', { params: status ? { status } : undefined }).then((r) => r.data),
  addIps: (payload: { nodeId: string; ipType: IpType; ips: string[]; cidrPrefix: number; gateway: string }) =>
    apiClient.post<{ added: number; skipped: number }>('/admin/ip-pools', payload).then((r) => r.data),

  listOrders: () => apiClient.get<Record<string, unknown>[]>('/admin/orders').then((r) => r.data),
  listPayments: () => apiClient.get<PaymentTransaction[]>('/admin/payments').then((r) => r.data),
  listVps: () => apiClient.get<Record<string, unknown>[]>('/admin/vps').then((r) => r.data),
  suspendVps: (id: string) => apiClient.post<VpsResponse>(`/admin/vps/${id}/suspend`).then((r) => r.data),
  listJobs: () => apiClient.get<ProvisioningJob[]>('/admin/provisioning-jobs').then((r) => r.data),
  retryJob: (id: string) => apiClient.post<ProvisioningJob>(`/admin/provisioning-jobs/${id}/retry`).then((r) => r.data),
};
