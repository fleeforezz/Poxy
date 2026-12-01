import { apiClient } from '@/api/client';
import type { CreateOrderRequest, OrderResponse } from '@/api/types';

export const ordersApi = {
  create: (payload: CreateOrderRequest) =>
    apiClient.post<OrderResponse>('/orders', payload).then((r) => r.data),

  list: () => apiClient.get<OrderResponse[]>('/orders').then((r) => r.data),

  get: (id: string) => apiClient.get<OrderResponse>(`/orders/${id}`).then((r) => r.data),

  cancel: (id: string) => apiClient.post<OrderResponse>(`/orders/${id}/cancel`).then((r) => r.data),

  simulatePayment: (id: string) =>
    apiClient.post<{ success: boolean; result: string }>(`/dev/orders/${id}/simulate-payment`).then((r) => r.data),
};
