import { useState, useEffect } from 'react';
import {
  Wallet,
  RefreshCw,
  Settings,
  Plus,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Edit3,
  RotateCcw,
} from 'lucide-react';
import { useQuotaStore } from '@/store/useQuotaStore';
import { useUserStore } from '@/store/useUserStore';
import { formatMoney, formatDate } from '@/utils/date';
import { Modal } from '@/components/Modal';
import type { CycleType } from '@/types';
import { CYCLE_LABELS } from '@/types';

export default function Quota() {
  const initData = useQuotaStore((s) => s.initData);
  const checkAndRollover = useQuotaStore((s) => s.checkAndRollover);
  const distributionPoints = useQuotaStore((s) => s.distributionPoints);
  const quotas = useQuotaStore((s) => s.quotas);
  const resetQuota = useQuotaStore((s) => s.resetQuota);
  const resetAllQuotas = useQuotaStore((s) => s.resetAllQuotas);
  const updateQuotaConfig = useQuotaStore((s) => s.updateQuotaConfig);
  const currentUser = useUserStore((s) => s.currentUser);

  const [selectedPoint, setSelectedPoint] = useState<string | null>(null);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [configForm, setConfigForm] = useState({
    resetAmount: 0,
    cycleType: 'monthly' as CycleType,
  });
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetAll, setResetAll] = useState(false);

  useEffect(() => {
    initData();
    checkAndRollover();
  }, [initData, checkAndRollover]);

  const isManager = currentUser?.role === 'manager';

  const handleOpenConfig = (pointId: string) => {
    const quota = quotas.find((q) => q.distributionPointId === pointId);
    if (quota) {
      setConfigForm({
        resetAmount: quota.resetAmount,
        cycleType: quota.cycleType,
      });
    }
    setSelectedPoint(pointId);
    setShowConfigModal(true);
  };

  const handleSaveConfig = () => {
    if (selectedPoint) {
      updateQuotaConfig(selectedPoint, configForm.resetAmount, configForm.cycleType);
      setShowConfigModal(false);
    }
  };

  const handleResetQuota = (pointId: string) => {
    setSelectedPoint(pointId);
    setResetAll(false);
    setShowResetConfirm(true);
  };

  const handleResetAll = () => {
    setResetAll(true);
    setShowResetConfirm(true);
  };

  const confirmReset = () => {
    if (resetAll) {
      resetAllQuotas();
    } else if (selectedPoint) {
      resetQuota(selectedPoint);
    }
    setShowResetConfirm(false);
  };

  const totalQuota = quotas.reduce((sum, q) => sum + q.totalQuota, 0);
  const totalUsed = quotas.reduce((sum, q) => sum + q.usedQuota, 0);
  const totalRemaining = quotas.reduce((sum, q) => sum + q.remainingQuota, 0);
  const overallUsage = totalQuota > 0 ? ((totalUsed / totalQuota) * 100).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">额度管控</h1>
          <p className="text-gray-500 mt-1">管理各发放点的周期额度和使用情况</p>
        </div>
        {isManager && (
          <div className="flex gap-2">
            <button
              onClick={handleResetAll}
              className="btn-outline gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              全部重置
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center">
              <Wallet className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">总额度</p>
              <p className="text-xl font-bold text-gray-900">{formatMoney(totalQuota)}</p>
            </div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-secondary-50 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-secondary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">已使用</p>
              <p className="text-xl font-bold text-gray-900">{formatMoney(totalUsed)}</p>
            </div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
              <TrendingDown className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">剩余额度</p>
              <p className="text-xl font-bold text-gray-900">{formatMoney(totalRemaining)}</p>
            </div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center">
              <Settings className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">使用率</p>
              <p className="text-xl font-bold text-gray-900">{overallUsage}%</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">发放点额度列表</h2>
        </div>
        <div className="divide-y divide-gray-50">
          {distributionPoints.map((point) => {
            const quota = quotas.find((q) => q.distributionPointId === point.id);
            const usageRate = quota
              ? ((quota.usedQuota / quota.totalQuota) * 100).toFixed(1)
              : '0';
            const isLow = quota && quota.remainingQuota < quota.totalQuota * 0.1;

            return (
              <div key={point.id} className="p-5 hover:bg-gray-50/50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-gray-900">{point.name}</h3>
                      {point.isActive ? (
                        <span className="flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                          <CheckCircle className="w-3 h-3" />
                          启用中
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                          已停用
                        </span>
                      )}
                      {isLow && (
                        <span className="flex items-center gap-1 text-xs text-danger-600 bg-danger-50 px-2 py-0.5 rounded-full">
                          <AlertTriangle className="w-3 h-3" />
                          额度不足
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mb-4">{point.location}</p>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">使用进度</span>
                        <span className="font-medium text-gray-700">
                          {formatMoney(quota?.usedQuota || 0)} / {formatMoney(quota?.totalQuota || 0)}
                        </span>
                      </div>
                      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isLow ? 'bg-danger-500' : Number(usageRate) > 70
                            ? 'bg-warning-500'
                            : 'bg-primary-500'
                          }`}
                          style={{ width: `${Math.min(Number(usageRate), 100)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <span>
                          周期类型：{quota ? CYCLE_LABELS[quota.cycleType] : '-'}
                        </span>
                        <span>
                          重置额度：{quota ? formatMoney(quota.resetAmount) : '-'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isManager && (
                    <div className="flex gap-2 ml-6">
                      <button
                        onClick={() => handleOpenConfig(point.id)}
                        className="btn-outline gap-1.5 text-sm"
                      >
                        <Edit3 className="w-4 h-4" />
                        配置
                      </button>
                      <button
                        onClick={() => handleResetQuota(point.id)}
                        className="btn-ghost gap-1.5 text-sm"
                      >
                        <RefreshCw className="w-4 h-4" />
                        重置
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-gray-50 grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatMoney(quota?.remainingQuota || 0)}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">剩余额度</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-primary-600">
                      {usageRate}%
                    </p>
                    <p className="text-xs text-gray-500 mt-1">使用率</p>
                  </div>
                  <div>
                    <p className="text-lg font-medium text-gray-700">
                      {quota ? formatDate(quota.cycleEndDate, 'MM月DD日') : '-'}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">周期结束</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Modal
        isOpen={showConfigModal}
        onClose={() => setShowConfigModal(false)}
        title="额度配置"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setShowConfigModal(false)}
              className="btn-outline"
            >
              取消
            </button>
            <button onClick={handleSaveConfig} className="btn-primary">
              保存
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">周期类型</label>
            <select
              value={configForm.cycleType}
              onChange={(e) =>
                setConfigForm({ ...configForm, cycleType: e.target.value as CycleType })
              }
              className="input"
            >
              <option value="monthly">月度</option>
              <option value="quarterly">季度</option>
              <option value="yearly">年度</option>
            </select>
          </div>
          <div>
            <label className="label">周期重置额度（元）</label>
            <input
              type="number"
              value={configForm.resetAmount}
              onChange={(e) =>
                setConfigForm({ ...configForm, resetAmount: Number(e.target.value) })
              }
              className="input"
              min="0"
              step="100"
            />
          </div>
          <div className="p-3 bg-amber-50 rounded-lg">
            <p className="text-sm text-amber-700">
              <AlertTriangle className="w-4 h-4 inline mr-1.5" />
              修改配置后当前周期额度将被重置为新额度
            </p>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        title="确认重置"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setShowResetConfirm(false)}
              className="btn-outline"
            >
              取消
            </button>
            <button onClick={confirmReset} className="btn-primary">
              确认重置
            </button>
          </div>
        }
      >
        <div className="text-center py-4">
          <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-4">
            <RefreshCw className="w-8 h-8 text-amber-600" />
          </div>
          <p className="text-gray-700 mb-2">
            确定要{resetAll ? '重置所有发放点' : '重置该发放点'}的额度吗？
          </p>
          <p className="text-sm text-gray-500">
            重置后当前周期已使用额度将清零，恢复为全额度
          </p>
        </div>
      </Modal>
    </div>
  );
}
