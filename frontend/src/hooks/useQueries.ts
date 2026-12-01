import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { catalogApi } from '@/api/catalog';
import { ordersApi } from '@/api/orders';
import { vpsApi } from '@/api/vps';
import { extractErrorMessage } from '@/api/client';
import { useUiStore } from '@/stores/ui.store';
import type { CreateOrderRequest } from '@/api/types';

export function usePlans() {
  return useQuery({ queryKey: ['plans'], queryFn: catalogApi.plans });
}

export function useOsTemplates() {
  return useQuery({ queryKey: ['os-templates'], queryFn: catalogApi.osTemplates });
}

export function useOrders() {
  return useQuery({ queryKey: ['orders'], queryFn: ordersApi.list });
}

export function useOrder(id: string | undefined, pollPending = false) {
  return useQuery({
    queryKey: ['orders', id],
    queryFn: () => ordersApi.get(id!),
    enabled: Boolean(id),
    refetchInterval: (query) => {
      if (!pollPending) return false;
      const st = query.state.data?.status;
      return st === 'PENDING_PAYMENT' || st === 'PAID' || st === 'PROVISIONING' ? 3000 : false;
    },
  });
}

export function useCreateOrder() {
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);
  return useMutation({
    mutationFn: (req: CreateOrderRequest) => ordersApi.create(req),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['orders'] });
      void qc.invalidateQueries({ queryKey: ['plans'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);
  return useMutation({
    mutationFn: (id: string) => ordersApi.cancel(id),
    onSuccess: (_, id) => {
      pushToast('info', 'Đã hủy đơn hàng');
      void qc.invalidateQueries({ queryKey: ['orders'] });
      void qc.invalidateQueries({ queryKey: ['orders', id] });
      void qc.invalidateQueries({ queryKey: ['plans'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });
}

export function useSimulatePayment() {
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);
  return useMutation({
    mutationFn: (id: string) => ordersApi.simulatePayment(id),
    onSuccess: (_, id) => {
      pushToast('success', 'Đã giả lập thanh toán thành công');
      void qc.invalidateQueries({ queryKey: ['orders', id] });
      void qc.invalidateQueries({ queryKey: ['orders'] });
      void qc.invalidateQueries({ queryKey: ['vps'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });
}

export function useVpsList() {
  return useQuery({
    queryKey: ['vps'],
    queryFn: vpsApi.list,
    refetchInterval: (query) =>
      query.state.data?.some((v) => v.status === 'PROVISIONING') ? 3000 : false,
  });
}

export function useVps(id: string | undefined) {
  return useQuery({
    queryKey: ['vps', id],
    queryFn: () => vpsApi.get(id!),
    enabled: Boolean(id),
    refetchInterval: (query) => (query.state.data?.status === 'PROVISIONING' ? 3000 : false),
  });
}

export function useVpsMetrics(id: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['vps', id, 'metrics'],
    queryFn: () => vpsApi.metrics(id!),
    enabled: Boolean(id) && enabled,
    refetchInterval: 10000,
  });
}

export function useVpsPower(id: string) {
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);
  return useMutation({
    mutationFn: (action: 'start' | 'stop' | 'shutdown' | 'reboot') => vpsApi.power(id, action),
    onSuccess: (data) => {
      pushToast('success', `Đã gửi lệnh, trạng thái: ${data.status}`);
      void qc.invalidateQueries({ queryKey: ['vps', id] });
      void qc.invalidateQueries({ queryKey: ['vps'] });
    },
    onError: (err) => pushToast('error', extractErrorMessage(err)),
  });
}
