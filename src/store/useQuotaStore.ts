import { create } from 'zustand';
import type { DistributionPoint, Quota, CycleType } from '@/types';
import { storage } from '@/utils/storage';
import { generateId, getCycleRangeByType } from '@/utils/date';
import {
  mockDistributionPoints,
  createInitialQuotas,
} from '@/data/mockData';

interface QuotaState {
  distributionPoints: DistributionPoint[];
  quotas: Quota[];
  isInitialized: boolean;
  initData: () => void;
  checkAndRollover: () => boolean;
  resetQuota: (pointId: string) => void;
  resetAllQuotas: () => void;
  updateQuotaConfig: (pointId: string, resetAmount: number, cycleType: CycleType) => void;
  addDistributionPoint: (point: Omit<DistributionPoint, 'id' | 'createdAt'>) => void;
  togglePointStatus: (pointId: string) => void;
  deductQuota: (pointId: string, amount: number) => boolean;
  refundQuota: (pointId: string, amount: number) => void;
  getQuotaByPointId: (pointId: string) => Quota | undefined;
}

const getCycleRange = (cycleType: CycleType) => getCycleRangeByType(cycleType);

const isQuotaExpired = (quota: Quota): boolean => {
  const now = new Date().getTime();
  const cycleEnd = new Date(quota.cycleEndDate).getTime();
  return now > cycleEnd;
};

const rolloverQuotaIfNeeded = (quota: Quota): Quota => {
  if (!isQuotaExpired(quota)) return quota;

  const { start, end } = getCycleRange(quota.cycleType);
  return {
    ...quota,
    totalQuota: quota.resetAmount,
    usedQuota: 0,
    remainingQuota: quota.resetAmount,
    cycleStartDate: start,
    cycleEndDate: end,
  };
};

export const useQuotaStore = create<QuotaState>((set, get) => ({
  distributionPoints: [],
  quotas: [],
  isInitialized: false,

  initData: () => {
    if (get().isInitialized) {
      const quotas = get().quotas.map(rolloverQuotaIfNeeded);
      const hasChanged = quotas.some((q, i) => q.cycleEndDate !== get().quotas[i]?.cycleEndDate);
      if (hasChanged) {
        storage.set('quotas', quotas);
        set({ quotas });
      }
      return;
    }

    const points = storage.get<DistributionPoint[]>(
      'distributionPoints',
      mockDistributionPoints
    );
    const storedQuotas = storage.get<Quota[]>('quotas', null);

    let quotas: Quota[];
    if (!storedQuotas || storedQuotas.length === 0) {
      quotas = createInitialQuotas();
    } else {
      quotas = storedQuotas.map(rolloverQuotaIfNeeded);
    }

    set({ distributionPoints: points, quotas, isInitialized: true });
    storage.set('distributionPoints', points);
    storage.set('quotas', quotas);
  },

  checkAndRollover: () => {
    const quotas = get().quotas.map(rolloverQuotaIfNeeded);
    const hasChanged = quotas.some((q, i) => q.cycleEndDate !== get().quotas[i]?.cycleEndDate);
    if (hasChanged) {
      storage.set('quotas', quotas);
      set({ quotas });
    }
    return hasChanged;
  },

  resetQuota: (pointId: string) => {
    const quotas = get().quotas.map((q) => {
      if (q.distributionPointId === pointId) {
        const { start, end } = getCycleRange(q.cycleType);
        return {
          ...q,
          usedQuota: 0,
          remainingQuota: q.resetAmount,
          cycleStartDate: start,
          cycleEndDate: end,
        };
      }
      return q;
    });
    storage.set('quotas', quotas);
    set({ quotas });
  },

  resetAllQuotas: () => {
    const quotas = get().quotas.map((q) => {
      const { start, end } = getCycleRange(q.cycleType);
      return {
        ...q,
        usedQuota: 0,
        remainingQuota: q.resetAmount,
        cycleStartDate: start,
        cycleEndDate: end,
      };
    });
    storage.set('quotas', quotas);
    set({ quotas });
  },

  updateQuotaConfig: (pointId: string, resetAmount: number, cycleType: CycleType) => {
    const { start, end } = getCycleRange(cycleType);
    const quotas = get().quotas.map((q) => {
      if (q.distributionPointId === pointId) {
        return {
          ...q,
          resetAmount,
          cycleType,
          totalQuota: resetAmount,
          usedQuota: 0,
          remainingQuota: resetAmount,
          cycleStartDate: start,
          cycleEndDate: end,
        };
      }
      return q;
    });

    let newQuotas = quotas;
    if (!quotas.find((q) => q.distributionPointId === pointId)) {
      const newQuota: Quota = {
        id: generateId(),
        distributionPointId: pointId,
        cycleType,
        totalQuota: resetAmount,
        usedQuota: 0,
        remainingQuota: resetAmount,
        cycleStartDate: start,
        cycleEndDate: end,
        resetAmount,
      };
      newQuotas = [...quotas, newQuota];
    }

    storage.set('quotas', newQuotas);
    set({ quotas: newQuotas });
  },

  addDistributionPoint: (point) => {
    const newPoint: DistributionPoint = {
      ...point,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    const points = [...get().distributionPoints, newPoint];
    storage.set('distributionPoints', points);
    set({ distributionPoints: points });

    const { start, end } = getCycleRange('monthly');
    const defaultQuota: Quota = {
      id: generateId(),
      distributionPointId: newPoint.id,
      cycleType: 'monthly',
      totalQuota: 30000,
      usedQuota: 0,
      remainingQuota: 30000,
      cycleStartDate: start,
      cycleEndDate: end,
      resetAmount: 30000,
    };
    const quotas = [...get().quotas, defaultQuota];
    storage.set('quotas', quotas);
    set({ quotas });
  },

  togglePointStatus: (pointId: string) => {
    const points = get().distributionPoints.map((p) =>
      p.id === pointId ? { ...p, isActive: !p.isActive } : p
    );
    storage.set('distributionPoints', points);
    set({ distributionPoints: points });
  },

  deductQuota: (pointId: string, amount: number): boolean => {
    const quota = get().quotas.find((q) => q.distributionPointId === pointId);
    if (!quota || quota.remainingQuota < amount) {
      return false;
    }

    const quotas = get().quotas.map((q) => {
      if (q.distributionPointId === pointId) {
        return {
          ...q,
          usedQuota: q.usedQuota + amount,
          remainingQuota: q.remainingQuota - amount,
        };
      }
      return q;
    });
    storage.set('quotas', quotas);
    set({ quotas });
    return true;
  },

  refundQuota: (pointId: string, amount: number) => {
    const quotas = get().quotas.map((q) => {
      if (q.distributionPointId === pointId) {
        return {
          ...q,
          usedQuota: Math.max(0, q.usedQuota - amount),
          remainingQuota: q.totalQuota - Math.max(0, q.usedQuota - amount),
        };
      }
      return q;
    });
    storage.set('quotas', quotas);
    set({ quotas });
  },

  getQuotaByPointId: (pointId: string) => {
    return get().quotas.find((q) => q.distributionPointId === pointId);
  },
}));
