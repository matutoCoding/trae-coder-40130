export type UserRole = 'operator' | 'reviewer' | 'manager';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  avatar?: string;
}

export type CycleType = 'monthly' | 'quarterly' | 'yearly';

export interface DistributionPoint {
  id: string;
  name: string;
  location: string;
  manager: string;
  isActive: boolean;
  createdAt: string;
}

export interface Quota {
  id: string;
  distributionPointId: string;
  cycleType: CycleType;
  totalQuota: number;
  usedQuota: number;
  remainingQuota: number;
  cycleStartDate: string;
  cycleEndDate: string;
  resetAmount: number;
}

export type RecordStatus =
  | 'draft'
  | 'pending_review'
  | 'reviewing'
  | 'rejected_by_reviewer'
  | 'pending_approval'
  | 'approving'
  | 'rejected_by_manager'
  | 'approved'
  | 'distributed'
  | 'cancelled';

export type ApprovalNode = 'operator' | 'reviewer' | 'manager';

export interface DistributionRecord {
  id: string;
  distributionPointId: string;
  distributionPointName: string;
  recipientName: string;
  recipientIdCard: string;
  recipientPhone: string;
  materialName: string;
  quantity: number;
  unitValue: number;
  totalAmount: number;
  selfPayAmount: number;
  status: RecordStatus;
  currentNode: ApprovalNode | null;
  applicantId: string;
  applicantName: string;
  applyTime: string;
  confirmTime?: string;
  remark: string;
  rejectionReason?: string;
}

export type ApprovalAction = 'submit' | 'approve' | 'reject' | 'confirm';

export interface ApprovalLog {
  id: string;
  recordId: string;
  node: ApprovalNode;
  nodeName: string;
  operatorId: string;
  operatorName: string;
  action: ApprovalAction;
  actionName: string;
  opinion: string;
  operateTime: string;
}

export interface Recipient {
  id: string;
  name: string;
  idCard: string;
  phone: string;
  address: string;
  createdAt: string;
}

export const STATUS_LABELS: Record<RecordStatus, string> = {
  draft: '草稿',
  pending_review: '待复核',
  reviewing: '复核中',
  rejected_by_reviewer: '复核驳回',
  pending_approval: '待主管审批',
  approving: '主管审批中',
  rejected_by_manager: '主管驳回',
  approved: '审批通过',
  distributed: '已发放',
  cancelled: '已取消',
};

export const NODE_LABELS: Record<ApprovalNode, string> = {
  operator: '经办',
  reviewer: '复核',
  manager: '主管',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  operator: '经办人员',
  reviewer: '复核人员',
  manager: '主管人员',
};

export const CYCLE_LABELS: Record<CycleType, string> = {
  monthly: '月度',
  quarterly: '季度',
  yearly: '年度',
};
