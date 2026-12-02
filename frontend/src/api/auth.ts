import { apiClient } from '@/api/client';
import type { AuthResponse, UserInfo } from '@/api/types';

export const authApi = {
  register: (payload: { email: string; password: string; fullName: string }) =>
    apiClient.post<AuthResponse>('/auth/register', payload).then((r) => r.data),

  login: (payload: { email: string; password: string }) =>
    apiClient.post<AuthResponse>('/auth/login', payload).then((r) => r.data),

  me: () => apiClient.get<UserInfo>('/auth/me').then((r) => r.data),

  updateMe: (payload: { fullName?: string; avatarUrl?: string | null }) =>
    apiClient.patch<UserInfo>('/auth/me', payload).then((r) => r.data),
};
