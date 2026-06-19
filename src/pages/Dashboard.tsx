import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet,
  FileText,
  ClipboardCheck,
  PackagePlus,
  TrendingUp,
  Users,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { useQuotaStore } from '@/store/useQuotaStore';
import { useRecordStore } from '@/store/useRecordStore';
import { useUserStore } from '@/store/useUserStore';
import { formatMoney } from '@/utils/date';
import { StatusBadge } from '@/components/StatusBadge';

interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  subValue?: string;
  color: string;
  bgColor: string;
}

function StatCard({
  icon: Icon,
  label,
  value,
  subValue,
  color,
  bgColor,
}: StatCardProps) {
  return (
    <div className="card p-5 card-hover">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subValue && (
            <p className="text-xs text-gray-400 mt-1">{subValue}</p>
          )}
        </div>
        <div className={`w-12 h-12 rounded-xl ${bgColor} flex items-center justify-center`}>
          <Icon className={`w-6 h-6 ${color}`} />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const initQuota = useQuotaStore((s) => s.initData);
  const checkAndRollover = useQuotaStore((s) => s.checkAndRollover);
  const initRecords = useRecordStore((s) => s.initData);
  const quotas = useQuotaStore((s) => s.quotas);
  const distributionPoints = useQuotaStore((s) => s.distributionPoints);
  const records = useRecordStore((s) => s.records);
  const getPendingRecordsByNode = useRecordStore((s) => s.getPendingRecordsByNode);
  const currentUser = useUserStore((s) => s.currentUser);
  const [isInit, setIsInit] = useState(false);

  useEffect(() => {
    initQuota();
    initRecords();
    checkAndRollover();
    setIsInit(true);
  }, [initQuota, initRecords, checkAndRollover]);

  const totalQuota = quotas.reduce((sum, q) => sum + q.totalQuota, 0);
  const usedQuota = quotas.reduce((sum, q) => sum + q.usedQuota, 0);
  const remainingQuota = quotas.reduce((sum, q) => sum + q.remainingQuota, 0);
  const usageRate = totalQuota > 0 ? ((usedQuota / totalQuota) * 100).toFixed(1) : '0';

  const pendingReview = getPendingRecordsByNode('reviewer').length;
  const pendingApproval = getPendingRecordsByNode('manager').length;

  const distributedCount = records.filter((r) => r.status === 'distributed').length;
  const totalRecords = records.length;

  const recentRecords = records.slice(0, 5);

  const myPending = currentUser
    ? getPendingRecordsByNode(currentUser.role).length
    : 0;

  const quickActions = [
    { label: '发放登记', icon: PackagePlus, to: '/distribution', color: 'text-primary-600', bg: 'bg-primary-50' },
    { label: '额度管控', icon: Wallet, to: '/quota', color: 'text-secondary-600', bg: 'bg-secondary-50' },
    { label: '待我审批', icon: ClipboardCheck, to: '/approval', color: 'text-amber-600', bg: 'bg-amber-50', badge: myPending },
    { label: '消费明细', icon: FileText, to: '/records', color: 'text-emerald-600', bg: 'bg-emerald-50' },
  ];

  if (!isInit) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            欢迎回来，{currentUser?.name}
          </h1>
          <p className="text-gray-500 mt-1">
            今天是公益物资发放管理的美好一天
          </p>
        </div>
        <button
          onClick={() => navigate('/distribution')}
          className="btn-primary gap-2"
        >
          <PackagePlus className="w-4 h-4" />
          新建发放申请
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Wallet}
          label="总配额额度"
          value={formatMoney(totalQuota)}
          subValue={`${distributionPoints.length} 个发放点`}
          color="text-primary-600"
          bgColor="bg-primary-50"
        />
        <StatCard
          icon={TrendingUp}
          label="已使用额度"
          value={formatMoney(usedQuota)}
          subValue={`使用率 ${usageRate}%`}
          color="text-secondary-600"
          bgColor="bg-secondary-50"
        />
        <StatCard
          icon={Users}
          label="已发放人次"
          value={distributedCount}
          subValue={`共 ${totalRecords} 条记录`}
          color="text-emerald-600"
          bgColor="bg-emerald-50"
        />
        <StatCard
          icon={ClipboardCheck}
          label="待审批数量"
          value={pendingReview + pendingApproval}
          subValue={`复核 ${pendingReview} · 终审 ${pendingApproval}`}
          color="text-amber-600"
          bgColor="bg-amber-50"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">额度使用概览</h2>
              <button
                onClick={() => navigate('/quota')}
                className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
              >
                查看详情 <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              {quotas.slice(0, 3).map((quota) => {
                const point = distributionPoints.find(
                  (p) => p.id === quota.distributionPointId
                );
                const rate = (quota.usedQuota / quota.totalQuota) * 100;
                return (
                  <div key={quota.id}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-medium text-gray-700">
                        {point?.name}
                      </span>
                      <span className="text-sm text-gray-500">
                        {formatMoney(quota.usedQuota)} / {formatMoney(quota.totalQuota)}
                      </span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          rate > 90
                            ? 'bg-danger-500'
                            : rate > 70
                            ? 'bg-warning-500'
                            : 'bg-primary-500'
                        }`}
                        style={{ width: `${Math.min(rate, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">最近发放记录</h2>
              <button
                onClick={() => navigate('/records')}
                className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
              >
                全部记录 <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              {recentRecords.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>暂无发放记录</p>
                </div>
              ) : (
                recentRecords.map((record) => (
                  <div
                    key={record.id}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/records?record=${record.id}`)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center">
                        <Users className="w-5 h-5 text-primary-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {record.recipientName}
                        </p>
                        <p className="text-xs text-gray-500">
                          {record.materialName} · {record.quantity}份
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-gray-900">
                        {formatMoney(record.totalAmount)}
                      </p>
                      <StatusBadge status={record.status} size="sm" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">快捷操作</h2>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.label}
                    onClick={() => navigate(action.to)}
                    className="relative flex flex-col items-center justify-center p-4 rounded-xl border border-gray-100 hover:border-gray-200 hover:shadow-sm transition-all group"
                  >
                    <div
                      className={`w-12 h-12 rounded-xl ${action.bg} flex items-center justify-center mb-2 group-hover:scale-110 transition-transform`}
                    >
                      <Icon className={`w-6 h-6 ${action.color}`} />
                    </div>
                    <span className="text-sm font-medium text-gray-700">
                      {action.label}
                    </span>
                    {action.badge !== undefined && action.badge > 0 && (
                      <span className="absolute top-2 right-2 min-w-[20px] h-5 px-1.5 bg-danger-500 text-white text-xs rounded-full flex items-center justify-center">
                        {action.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">周期提醒</h2>
              <RefreshCw className="w-5 h-5 text-gray-400" />
            </div>
            <div className="space-y-3">
              {quotas.map((quota) => {
                const point = distributionPoints.find(
                  (p) => p.id === quota.distributionPointId
                );
                const remaining = Math.ceil(
                  (new Date(quota.cycleEndDate).getTime() - Date.now()) /
                    (1000 * 60 * 60 * 24)
                );
                return (
                  <div
                    key={quota.id}
                    className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0"
                  >
                    <span className="text-sm text-gray-600">{point?.name}</span>
                    <span
                      className={`text-sm font-medium ${
                        remaining <= 3 ? 'text-danger-600' : 'text-gray-600'
                      }`}
                    >
                      剩余 {remaining} 天
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
