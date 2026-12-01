import { apiClient } from '@/api/client';
import type { ConsoleTicketResponse, VmMetrics, VpsResponse } from '@/api/types';

export const vpsApi = {
  list: () => apiClient.get<VpsResponse[]>('/vps').then((r) => r.data),

  get: (id: string) => apiClient.get<VpsResponse>(`/vps/${id}`).then((r) => r.data),

  metrics: (id: string) => apiClient.get<VmMetrics>(`/vps/${id}/metrics`).then((r) => r.data),

  power: (id: string, action: 'start' | 'stop' | 'shutdown' | 'reboot') =>
    apiClient.post<VpsResponse>(`/vps/${id}/power`, { action }).then((r) => r.data),

  reinstall: (id: string, osTemplateId: string) =>
    apiClient.post<VpsResponse>(`/vps/${id}/reinstall`, { osTemplateId }).then((r) => r.data),

  resetPassword: (id: string) =>
    apiClient.post<{ password: string }>(`/vps/${id}/reset-password`).then((r) => r.data),

  consoleTicket: (id: string) =>
    apiClient.post<ConsoleTicketResponse>(`/vps/${id}/console-ticket`).then((r) => r.data),
};
