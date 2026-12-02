export type UserRole = 'USER' | 'ADMIN';
export type VmType = 'KVM' | 'LXC' | 'NAT';
export type IpType = 'PUBLIC_V4' | 'INTERNAL_NAT';
export type IpStatus = 'AVAILABLE' | 'RESERVED' | 'ASSIGNED';
export type OrderType = 'NEW_VPS' | 'RENEW_VPS';
export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PROVISIONING'
  | 'COMPLETED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'FAILED';
export type PaymentStatus = 'SUCCESS' | 'MISMATCH_AMOUNT' | 'NEEDS_REVIEW';
export type VpsStatus = 'PROVISIONING' | 'RUNNING' | 'STOPPED' | 'SUSPENDED' | 'TERMINATED' | 'ERROR';
export type JobAction = 'CREATE_VPS' | 'REINSTALL_OS' | 'SUSPEND_VPS' | 'UNSUSPEND_VPS' | 'TERMINATE_VPS';
export type JobStatus = 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED';

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  message: string;
  fieldErrors?: Record<string, string> | null;
}

export interface UserInfo {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  studentVerified: boolean;
  avatarUrl?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  user: UserInfo;
}

export interface PlanView {
  id: string;
  code: string;
  name: string;
  vmType: VmType;
  vcpu: number;
  ramMb: number;
  diskGb: number;
  bandwidthMbps: number;
  priceMonthly: number;
  studentDiscountPct: number;
  availableStock: number;
}

export interface PlanEntity {
  id: string;
  code: string;
  name: string;
  vmType: VmType;
  vcpu: number;
  ramMb: number;
  diskGb: number;
  bandwidthMbps: number;
  priceMonthly: number;
  studentDiscountPct: number;
  active: boolean;
}

export interface OsTemplate {
  id: string;
  nodeId: string;
  name: string;
  slug: string;
  vmType: VmType;
  proxmoxTemplateVmid: number;
  defaultUser: string;
  active: boolean;
}

export interface CreateOrderRequest {
  orderType: OrderType;
  planId?: string;
  osTemplateId?: string;
  targetVpsId?: string;
  hostname?: string;
  sshPublicKey?: string;
  months: number;
}

export interface PaymentInfo {
  bankId: string;
  accountNo: string;
  accountName: string;
  amount: number;
  transferContent: string;
  qrUrl: string;
}

export interface OrderResponse {
  id: string;
  orderCode: string;
  orderType: OrderType;
  status: OrderStatus;
  planId: string;
  targetVpsId: string | null;
  months: number;
  totalAmount: number;
  paymentExpiresAt: string;
  paidAt: string | null;
  createdAt: string;
  payment: PaymentInfo;
}

export interface VpsResponse {
  id: string;
  hostname: string;
  status: VpsStatus;
  planId: string;
  planName: string;
  osName: string;
  planType: VmType;
  ipAddress: string | null;
  cidrPrefix: number | null;
  gateway: string | null;
  username: string;
  vmid: number | null;
  expiresAt: string | null;
  createdAt: string;
  rootPassword?: string;
}

export interface VmMetrics {
  status: string;
  cpuPercent: number;
  memUsedBytes: number;
  memTotalBytes: number;
  uptimeSeconds: number;
  netInBytes: number;
  netOutBytes: number;
}

export interface ConsoleTicketResponse {
  ticket: string;
  expiresInSeconds: number;
  wsPath: string;
}

export interface NodeResponse {
  id: string;
  name: string;
  apiBaseUrl: string;
  tokenId: string;
  defaultStorage: string;
  publicBridge: string;
  natBridge: string | null;
  maxVcpu: number;
  maxRamMb: number;
  active: boolean;
}

export interface IpPool {
  id: string;
  nodeId: string;
  ipType: IpType;
  ipAddress: string;
  cidrPrefix: number;
  gateway: string;
  status: IpStatus;
  reservedOrderId: string | null;
  reservedUntil: string | null;
  vpsId: string | null;
}

export interface PaymentTransaction {
  id: string;
  orderId: string;
  provider: string;
  gatewayTxId: string;
  amount: number;
  rawPayload: string;
  status: PaymentStatus;
  createdAt: string;
}

export interface ProvisioningJob {
  id: string;
  vpsId: string;
  orderId: string | null;
  action: JobAction;
  payload: Record<string, string>;
  status: JobStatus;
  attempts: number;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}
