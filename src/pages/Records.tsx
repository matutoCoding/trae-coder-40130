import { useState, useEffect } from 'react';
import {
  FileText,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Eye,
  User,
  Package,
  Clock,
  FileCheck,
  XCircle,
  History,
  Calendar,
  DollarSign,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useRecordStore } from '@/store/useRecordStore';
import { useQuotaStore } from '@/store/useQuotaStore';
import { formatDateTime, formatMoney } from '@/utils/date';
import { StatusBadge } from '@/components/StatusBadge';
import { Modal } from '@/components/Modal';
import type { DistributionRecord, RecordStatus, ApprovalLog } from '@/types';
import { STATUS_LABELS, NODE_LABELS } from '@/types';

const statusOptions: { value: RecordStatus | 'all'; label: string }[] = [
  { value: 'all', label: '全部状态' },
  { value: 'draft', label: '草稿' },
  { value: 'pending_review', label: '待复核' },
  { value: 'pending_approval', label: '待审批' },
  { value: 'approved', label: '已通过' },
  { value: 'distributed', label: '已发放' },
  { value: 'rejected_by_reviewer', label: '复核驳回' },
  { value: 'rejected_by_manager', label: '主管驳回' },
];

export default function Records() {
  const initRecords = useRecordStore((s) => s.initData);
  const initQuota = useQuotaStore((s) => s.initData);
  const checkAndRollover = useQuotaStore((s) => s.checkAndRollover);
  const records = useRecordStore((s) => s.records);
  const distributionPoints = useQuotaStore((s) => s.distributionPoints);
  const getApprovalLogsByRecordId = useRecordStore((s) => s.getApprovalLogsByRecordId);
  const getRecipientProfile = useRecordStore((s) => s.getRecipientProfile);

  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<RecordStatus | 'all'>('all');
  const [pointFilter, setPointFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRecord, setSelectedRecord] = useState<DistributionRecord | null>(null);
  const [approvalLogs, setApprovalLogs] = useState<ApprovalLog[]>([]);
  const [showDetail, setShowDetail] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [profileIdCard, setProfileIdCard] = useState('');
  const [profilePointId, setProfilePointId] = useState<string | undefined>(undefined);

  const pageSize = 10;

  useEffect(() => {
    initRecords();
    initQuota();
    checkAndRollover();
  }, [initRecords, initQuota, checkAndRollover]);

  const filteredRecords = records.filter((r) => {
    const matchKeyword =
      searchKeyword === '' ||
      r.recipientName.includes(searchKeyword) ||
      r.recipientIdCard.includes(searchKeyword) ||
      r.materialName.includes(searchKeyword);
    const matchStatus = statusFilter === 'all' || r.status === statusFilter;
    const matchPoint = pointFilter === 'all' || r.distributionPointId === pointFilter;
    return matchKeyword && matchStatus && matchPoint;
  });

  const sortedRecords = [...filteredRecords].sort(
    (a, b) => new Date(b.applyTime).getTime() - new Date(a.applyTime).getTime()
  );

  const totalPages = Math.ceil(sortedRecords.length / pageSize);
  const paginatedRecords = sortedRecords.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleViewDetail = (record: DistributionRecord) => {
    setSelectedRecord(record);
    setApprovalLogs(getApprovalLogsByRecordId(record.id));
    setShowDetail(true);
  };

  const handleViewProfile = (idCard: string, pointId?: string) => {
    setProfileIdCard(idCard);
    setProfilePointId(pointId);
    setShowProfile(true);
  };

  const profile = showProfile ? getRecipientProfile(profileIdCard, profilePointId) : null;

  const totalAmount = filteredRecords.reduce((sum, r) => sum + r.totalAmount, 0);
  const selfPayAmount = filteredRecords.reduce((sum, r) => sum + r.selfPayAmount, 0);

  const getApprovalIcon = (action: string) => {
    switch (action) {
      case 'submit':
        return <FileText className="w-4 h-4" />;
      case 'approve':
        return <FileCheck className="w-4 h-4" />;
      case 'reject':
        return <XCircle className="w-4 h-4" />;
      case 'confirm':
        return <Package className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getApprovalColor = (action: string) => {
    switch (action) {
      case 'approve':
      case 'confirm':
        return 'bg-green-100 text-green-600 border-green-200';
      case 'reject':
        return 'bg-red-100 text-red-600 border-red-200';
      case 'submit':
        return 'bg-blue-100 text-blue-600 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-600 border-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">消费明细</h1>
          <p className="text-gray-500 mt-1">查看所有发放记录和审批流程</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center">
              <FileText className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">记录总数</p>
              <p className="text-xl font-bold text-gray-900">{filteredRecords.length}</p>
            </div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-secondary-50 flex items-center justify-center">
              <Package className="w-5 h-5 text-secondary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">发放总金额</p>
              <p className="text-xl font-bold text-gray-900">{formatMoney(totalAmount)}</p>
            </div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
              <User className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">自费金额</p>
              <p className="text-xl font-bold text-gray-900">{formatMoney(selfPayAmount)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="px-6 py-4 border-b border-gray-100">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="搜索领取人、身份证号、物资名称..."
                value={searchKeyword}
                onChange={(e) => {
                  setSearchKeyword(e.target.value);
                  setCurrentPage(1);
                }}
                className="input pl-9"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as RecordStatus | 'all');
                  setCurrentPage(1);
                }}
                className="input-sm w-36"
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <select
                value={pointFilter}
                onChange={(e) => {
                  setPointFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="input-sm w-44"
              >
                <option value="all">全部发放点</option>
                {distributionPoints.map((point) => (
                  <option key={point.id} value={point.id}>
                    {point.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  领取人
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  发放点
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  物资信息
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  金额
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  状态
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  申请时间
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-400">
                    <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>暂无记录</p>
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary-50 flex items-center justify-center">
                          <User className="w-4 h-4 text-primary-600" />
                        </div>
                        <div>
                          <button
                            onClick={() => handleViewProfile(record.recipientIdCard, record.distributionPointId)}
                            className="font-medium text-gray-900 hover:text-primary-600 hover:underline text-left"
                          >
                            {record.recipientName}
                          </button>
                          <p className="text-xs text-gray-500">
                            {record.recipientPhone}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {record.distributionPointName}
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-gray-900">
                        {record.materialName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {record.quantity} 份 · 单价 {formatMoney(record.unitValue)}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-gray-900">
                        {formatMoney(record.totalAmount)}
                      </p>
                      {record.selfPayAmount > 0 && (
                        <p className="text-xs text-amber-600">
                          自费 {formatMoney(record.selfPayAmount)}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={record.status} />
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {formatDateTime(record.applyTime)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleViewDetail(record)}
                        className="text-primary-600 hover:text-primary-700 text-sm font-medium inline-flex items-center gap-1"
                      >
                        <Eye className="w-4 h-4" />
                        详情
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              共 {filteredRecords.length} 条记录，第 {currentPage} / {totalPages} 页
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                      currentPage === pageNum
                        ? 'bg-primary-500 text-white'
                        : 'hover:bg-gray-100 text-gray-600'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={showDetail}
        onClose={() => setShowDetail(false)}
        title="发放详情"
        size="xl"
      >
        {selectedRecord && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                  <User className="w-5 h-5 text-primary-500" />
                  领取人信息
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex">
                    <span className="text-gray-500 w-20">姓名：</span>
                    <span className="text-gray-900">{selectedRecord.recipientName}</span>
                  </div>
                  <div className="flex">
                    <span className="text-gray-500 w-20">身份证：</span>
                    <span className="text-gray-900">{selectedRecord.recipientIdCard}</span>
                  </div>
                  <div className="flex">
                    <span className="text-gray-500 w-20">电话：</span>
                    <span className="text-gray-900">{selectedRecord.recipientPhone}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Package className="w-5 h-5 text-secondary-500" />
                  物资信息
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex">
                    <span className="text-gray-500 w-20">物资：</span>
                    <span className="text-gray-900">{selectedRecord.materialName}</span>
                  </div>
                  <div className="flex">
                    <span className="text-gray-500 w-20">数量：</span>
                    <span className="text-gray-900">{selectedRecord.quantity} 份</span>
                  </div>
                  <div className="flex">
                    <span className="text-gray-500 w-20">单价：</span>
                    <span className="text-gray-900">
                      {formatMoney(selectedRecord.unitValue)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">发放点</p>
                  <p className="font-medium text-gray-900">
                    {selectedRecord.distributionPointName}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">总金额</p>
                  <p className="text-xl font-bold text-primary-600">
                    {formatMoney(selectedRecord.totalAmount)}
                  </p>
                  {selectedRecord.selfPayAmount > 0 && (
                    <p className="text-xs text-amber-600">
                      其中自费 {formatMoney(selectedRecord.selfPayAmount)}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">状态</p>
                  <StatusBadge status={selectedRecord.status} />
                </div>
              </div>
            </div>

            {selectedRecord.remark && (
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">备注</h3>
                <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                  {selectedRecord.remark}
                </p>
              </div>
            )}

            <div>
              <h3 className="font-semibold text-gray-900 mb-4">审批流程</h3>
              <div className="relative">
                {approvalLogs.map((log, index) => (
                  <div key={log.id} className="flex gap-4 pb-6 last:pb-0">
                    <div className="relative flex flex-col items-center">
                      <div
                        className={`w-9 h-9 rounded-full border-2 flex items-center justify-center ${getApprovalColor(
                          log.action
                        )}`}
                      >
                        {getApprovalIcon(log.action)}
                      </div>
                      {index < approvalLogs.length - 1 && (
                        <div className="w-0.5 h-full bg-gray-200 absolute top-9" />
                      )}
                    </div>
                    <div className="flex-1 pt-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900">
                          {log.nodeName} · {log.actionName}
                        </span>
                        <span className="text-xs text-gray-400">
                          {log.operatorName}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">{log.opinion}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {formatDateTime(log.operateTime)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showProfile}
        onClose={() => setShowProfile(false)}
        title="领取人档案"
        size="lg"
      >
        {profile && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center">
              <User className="w-8 h-8 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">{profile.name}</h2>
              <p className="text-sm text-gray-500">{profile.phone}</p>
              <p className="text-sm text-gray-400">{profile.idCard}</p>
            </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-4 bg-gray-50 rounded-xl text-center">
                <p className="text-2xl font-bold text-gray-900">{profile.totalCount}</p>
                <p className="text-xs text-gray-500 mt-1">历史领取次数</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl text-center">
                <p className="text-2xl font-bold text-primary-600">{formatMoney(profile.totalAmount)}</p>
                <p className="text-xs text-gray-500 mt-1">累计领取金额</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl text-center">
                <p className="text-2xl font-bold text-amber-600">{formatMoney(profile.totalSelfPay)}</p>
                <p className="text-xs text-gray-500 mt-1">累计自费金额</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl text-center">
                <p className="text-2xl font-bold text-secondary-600">{profile.cycleCount}</p>
                <p className="text-xs text-gray-500 mt-1">本周期领取次数</p>
              </div>
            </div>

            <div className={`p-4 rounded-xl flex items-center justify-between ${profile.hasReceivedInCycle ? 'bg-red-50 border border-red-200' : 'bg-green-50 border border-green-200'}`}>
              <div className="flex items-center gap-3">
                {profile.hasReceivedInCycle ? (
                  <AlertCircle className="w-6 h-6 text-red-500" />
                ) : (
                    <CheckCircle2 className="w-6 h-6 text-green-500" />
                  )}
                <div>
                  <p className={`font-medium ${profile.hasReceivedInCycle ? 'text-red-700' : 'text-green-700'}`}>
                    {profile.hasReceivedInCycle ? '本周期内已领取' : '本周期内未领取'}
                  </p>
                  <p className={`text-sm ${profile.hasReceivedInCycle ? 'text-red-600' : 'text-green-600'}`}>
                    {profile.hasReceivedInCycle
                      ? `本周期已领取 ${profile.cycleCount} 次，金额 ${formatMoney(profile.cycleAmount)}`
                      : '可以正常申请发放'}
                  </p>
                </div>
              </div>
              {profile.lastReceiveTime && (
                <div className="text-right">
                  <p className="text-xs text-gray-500">最近领取</p>
                  <p className="text-sm font-medium text-gray-700">
                    {formatDateTime(profile.lastReceiveTime)}
                  </p>
                </div>
              )}
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <History className="w-5 h-5 text-gray-500" />
                历史领取记录
              </h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {profile.records.length === 0 ? (
                  <p className="text-center text-gray-400 py-8">暂无历史记录</p>
                ) : (
                  profile.records.map((record) => (
                    <div
                      key={record.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                      <Package className="w-5 h-5 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {record.materialName}
                        </p>
                        <p className="text-xs text-gray-500">
                          {record.distributionPointName}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">
                        {formatMoney(record.totalAmount)}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400">
                          {formatDateTime(record.applyTime)}
                        </span>
                        <StatusBadge status={record.status} size="sm" />
                      </div>
                    </div>
                  </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
