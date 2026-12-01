import { apiClient } from '@/api/client';
import type { OsTemplate, PlanView } from '@/api/types';

export const catalogApi = {
  plans: () => apiClient.get<PlanView[]>('/plans').then((r) => r.data),
  osTemplates: () => apiClient.get<OsTemplate[]>('/os-templates').then((r) => r.data),
};
