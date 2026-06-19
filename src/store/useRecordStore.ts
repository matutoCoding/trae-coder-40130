import { create } from 'zustand';
import type {
  DistributionRecord,
  ApprovalLog,
  ApprovalNode,
  RecordStatus,
  ApprovalAction,
} from '@/types';
import { NODE_LABELS } from '@/types';
import { storage } from '@/utils/storage';
import { generateId, formatDateTime } from '@/utils/date';
import {
  createInitialRecords,
  createInitialApprovalLogs,
} from '@/data/mockData';
import { useQuotaStore } from './useQuotaStore';
import { useUserStore } from './useUserStore';

interface CreateRecordInput {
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
  remark: string;
}

interface RecordState {
  records: DistributionRecord[];
  approvalLogs: ApprovalLog[];
  isInitialized: boolean;
  initData: () => void;
  createRecord: (record: CreateRecordInput) => DistributionRecord;
  submitForReview: (recordId: string, opinion?: string) => void;
  approveReview: (recordId: string, opinion?: string) => void;
  rejectReview: (recordId: string, reason: string) => void;
  approveApproval: (recordId: string, opinion?: string) => void;
  rejectApproval: (recordId: string, reason: string) => void;
  confirmDistribution: (recordId: string) => void;
  getRecordById: (recordId: string) => DistributionRecord | undefined;
  getApprovalLogsByRecordId: (recordId: string) => ApprovalLog[];
  getPendingRecordsByNode: (node: ApprovalNode) => DistributionRecord[];
  getProcessedRecordsByUser: (userId: string) => DistributionRecord[];
  checkDuplicateRecipient: (idCard: string, pointId: string) => boolean;
  getRecordsByPointId: (pointId: string) => DistributionRecord[];
}

export const useRecordStore = create<RecordState>((set, get) => ({
  records: [],
  approvalLogs: [],
  isInitialized: false,

  initData: () => {
    if (get().isInitialized) return;

    const records = storage.get<DistributionRecord[]>('records', null);
    const logs = storage.get<ApprovalLog[]>('approvalLogs', null);

    if (!records || records.length === 0) {
      const initialRecords = createInitialRecords();
      const initialLogs = createInitialApprovalLogs();
      set({
        records: initialRecords,
        approvalLogs: initialLogs,
        isInitialized: true,
      });
      storage.set('records', initialRecords);
      storage.set('approvalLogs', initialLogs);
    } else {
      set({ records, approvalLogs: logs || [], isInitialized: true });
    }
  },

  createRecord: (recordData) => {
    const user = useUserStore.getState().currentUser;
    const newRecord: DistributionRecord = {
      ...recordData,
      id: generateId(),
      status: 'draft',
      currentNode: 'operator',
      applicantId: user?.id || '',
      applicantName: user?.name || '',
      applyTime: new Date().toISOString(),
    };

    const records = [...get().records, newRecord];
    storage.set('records', records);
    set({ records });

    return newRecord;
  },

  submitForReview: (recordId: string, opinion = '提交复核') => {
    const user = useUserStore.getState().currentUser;
    const record = get().records.find((r) => r.id === recordId);
    if (!record || !user) return;

    const quotaStore = useQuotaStore.getState();
    const effectiveAmount = record.totalAmount - record.selfPayAmount;
    const quota = quotaStore.getQuotaByPointId(record.distributionPointId);

    if (quota && quota.remainingQuota < effectiveAmount) {
      throw new Error('额度不足，请调整数量或选择自费超额部分');
    }

    const records = get().records.map((r) =>
      r.id === recordId
        ? { ...r, status: 'pending_review' as RecordStatus, currentNode: 'reviewer' as ApprovalNode }
        : r
    );

    const log: ApprovalLog = {
      id: generateId(),
      recordId,
      node: 'operator',
      nodeName: NODE_LABELS.operator,
      operatorId: user.id,
      operatorName: user.name,
      action: 'submit' as ApprovalAction,
      actionName: '提交复核',
      opinion,
      operateTime: new Date().toISOString(),
    };

    const logs = [...get().approvalLogs, log];
    storage.set('records', records);
    storage.set('approvalLogs', logs);
    set({ records, approvalLogs: logs });
  },

  approveReview: (recordId: string, opinion = '复核通过') => {
    const user = useUserStore.getState().currentUser;
    const record = get().records.find((r) => r.id === recordId);
    if (!record || !user || record.status !== 'pending_review') return;

    const records = get().records.map((r) =>
      r.id === recordId
        ? {
            ...r,
            status: 'pending_approval' as RecordStatus,
            currentNode: 'manager' as ApprovalNode,
            rejectionReason: undefined,
          }
        : r
    );

    const log: ApprovalLog = {
      id: generateId(),
      recordId,
      node: 'reviewer',
      nodeName: NODE_LABELS.reviewer,
      operatorId: user.id,
      operatorName: user.name,
      action: 'approve' as ApprovalAction,
      actionName: '复核通过',
      opinion,
      operateTime: new Date().toISOString(),
    };

    const logs = [...get().approvalLogs, log];
    storage.set('records', records);
    storage.set('approvalLogs', logs);
    set({ records, approvalLogs: logs });
  },

  rejectReview: (recordId: string, reason: string) => {
    const user = useUserStore.getState().currentUser;
    const record = get().records.find((r) => r.id === recordId);
    if (!record || !user || record.status !== 'pending_review') return;

    const records = get().records.map((r) =>
      r.id === recordId
        ? {
            ...r,
            status: 'rejected_by_reviewer' as RecordStatus,
            currentNode: 'operator' as ApprovalNode,
            rejectionReason: reason,
          }
        : r
    );

    const log: ApprovalLog = {
      id: generateId(),
      recordId,
      node: 'reviewer',
      nodeName: NODE_LABELS.reviewer,
      operatorId: user.id,
      operatorName: user.name,
      action: 'reject' as ApprovalAction,
      actionName: '驳回',
      opinion: reason,
      operateTime: new Date().toISOString(),
    };

    const logs = [...get().approvalLogs, log];
    storage.set('records', records);
    storage.set('approvalLogs', logs);
    set({ records, approvalLogs: logs });
  },

  approveApproval: (recordId: string, opinion = '审批通过') => {
    const user = useUserStore.getState().currentUser;
    const record = get().records.find((r) => r.id === recordId);
    if (!record || !user || record.status !== 'pending_approval') return;

    const quotaStore = useQuotaStore.getState();
    const effectiveAmount = record.totalAmount - record.selfPayAmount;
    const success = quotaStore.deductQuota(record.distributionPointId, effectiveAmount);

    if (!success) {
      throw new Error('额度扣减失败，请检查额度');
    }

    const records = get().records.map((r) =>
      r.id === recordId
        ? {
            ...r,
            status: 'approved' as RecordStatus,
            currentNode: null,
            rejectionReason: undefined,
          }
        : r
    );

    const log: ApprovalLog = {
      id: generateId(),
      recordId,
      node: 'manager',
      nodeName: NODE_LABELS.manager,
      operatorId: user.id,
      operatorName: user.name,
      action: 'approve' as ApprovalAction,
      actionName: '审批通过',
      opinion,
      operateTime: new Date().toISOString(),
    };

    const logs = [...get().approvalLogs, log];
    storage.set('records', records);
    storage.set('approvalLogs', logs);
    set({ records, approvalLogs: logs });
  },

  rejectApproval: (recordId: string, reason: string) => {
    const user = useUserStore.getState().currentUser;
    const record = get().records.find((r) => r.id === recordId);
    if (!record || !user || record.status !== 'pending_approval') return;

    const records = get().records.map((r) =>
      r.id === recordId
        ? {
            ...r,
            status: 'rejected_by_manager' as RecordStatus,
            currentNode: 'reviewer' as ApprovalNode,
            rejectionReason: reason,
          }
        : r
    );

    const log: ApprovalLog = {
      id: generateId(),
      recordId,
      node: 'manager',
      nodeName: NODE_LABELS.manager,
      operatorId: user.id,
      operatorName: user.name,
      action: 'reject' as ApprovalAction,
      actionName: '驳回',
      opinion: reason,
      operateTime: new Date().toISOString(),
    };

    const logs = [...get().approvalLogs, log];
    storage.set('records', records);
    storage.set('approvalLogs', logs);
    set({ records, approvalLogs: logs });
  },

  confirmDistribution: (recordId: string) => {
    const user = useUserStore.getState().currentUser;
    const record = get().records.find((r) => r.id === recordId);
    if (!record || !user || record.status !== 'approved') return;

    const records = get().records.map((r) =>
      r.id === recordId
        ? {
            ...r,
            status: 'distributed' as RecordStatus,
            confirmTime: new Date().toISOString(),
          }
        : r
    );

    const log: ApprovalLog = {
      id: generateId(),
      recordId,
      node: 'operator',
      nodeName: NODE_LABELS.operator,
      operatorId: user.id,
      operatorName: user.name,
      action: 'confirm' as ApprovalAction,
      actionName: '发放确认',
      opinion: '领取人已签字确认领取',
      operateTime: new Date().toISOString(),
    };

    const logs = [...get().approvalLogs, log];
    storage.set('records', records);
    storage.set('approvalLogs', logs);
    set({ records, approvalLogs: logs });
  },

  getRecordById: (recordId: string) => {
    return get().records.find((r) => r.id === recordId);
  },

  getApprovalLogsByRecordId: (recordId: string) => {
    return get()
      .approvalLogs.filter((l) => l.recordId === recordId)
      .sort((a, b) => new Date(a.operateTime).getTime() - new Date(b.operateTime).getTime());
  },

  getPendingRecordsByNode: (node: ApprovalNode) => {
    return get()
      .records.filter((r) => r.currentNode === node)
      .sort((a, b) => new Date(b.applyTime).getTime() - new Date(a.applyTime).getTime());
  },

  getProcessedRecordsByUser: (userId: string) => {
    const processedRecordIds = new Set(
      get()
        .approvalLogs.filter((l) => l.operatorId === userId)
        .map((l) => l.recordId)
    );
    return get()
      .records.filter((r) => processedRecordIds.has(r.id))
      .sort((a, b) => new Date(b.applyTime).getTime() - new Date(a.applyTime).getTime());
  },

  checkDuplicateRecipient: (idCard: string, pointId: string): boolean => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    return get().records.some(
      (r) =>
        r.recipientIdCard === idCard &&
        r.distributionPointId === pointId &&
        (r.status === 'distributed' ||
          r.status === 'approved' ||
          r.status === 'pending_approval' ||
          r.status === 'pending_review') &&
        new Date(r.applyTime) >= monthStart
    );
  },

  getRecordsByPointId: (pointId: string) => {
    return get()
      .records.filter((r) => r.distributionPointId === pointId)
      .sort((a, b) => new Date(b.applyTime).getTime() - new Date(a.applyTime).getTime());
  },
}));
