import { useState, useEffect } from 'react';
import {
  ClipboardCheck,
  CheckCircle,
  XCircle,
  Clock,
  User,
  Package,
  FileText,
  MessageSquare,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { useRecordStore } from '@/store/useRecordStore';
import { useUserStore } from '@/store/useUserStore';
import { useQuotaStore } from '@/store/useQuotaStore';
import { formatDateTime, formatMoney } from '@/utils/date';
import { StatusBadge } from '@/components/StatusBadge';
import { Modal } from '@/components/Modal';
import type { DistributionRecord, ApprovalLog, ApprovalNode } from '@/types';
import { NODE_LABELS } from '@/types';

type TabType = 'pending' | 'processed';

export default function Approval() {
  const initRecords = useRecordStore((s) => s.initData);
  const initQuota = useQuotaStore((s) => s.initData);
  const currentUser = useUserStore((s) => s.currentUser);
  const getPendingRecordsByNode = useRecordStore((s) => s.getPendingRecordsByNode);
  const getProcessedRecordsByUser = useRecordStore((s) => s.getProcessedRecordsByUser);
  const getApprovalLogsByRecordId = useRecordStore((s) => s.getApprovalLogsByRecordId);
  const approveReview = useRecordStore((s) => s.approveReview);
  const rejectReview = useRecordStore((s) => s.rejectReview);
  const resubmitForReview = useRecordStore((s) => s.resubmitForReview);
  const approveApproval = useRecordStore((s) => s.approveApproval);
  const rejectApproval = useRecordStore((s) => s.rejectApproval);
  const resubmitForApproval = useRecordStore((s) => s.resubmitForApproval);
  const confirmDistribution = useRecordStore((s) => s.confirmDistribution);
  const submitForReview = useRecordStore((s) => s.submitForReview);

  const [activeTab, setActiveTab] = useState<TabType>('pending');
  const [selectedRecord, setSelectedRecord] = useState<DistributionRecord | null>(null);
  const [approvalLogs, setApprovalLogs] = useState<ApprovalLog[]>([]);
  const [showDetail, setShowDetail] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'confirm' | 'resubmit_review' | 'resubmit_approval'>('approve');
  const [submitOpinion, setSubmitOpinion] = useState('');

  useEffect(() => {
    initRecords();
    initQuota();
  }, [initRecords, initQuota]);

  const currentNode = currentUser?.role as ApprovalNode | undefined;
  const pendingRecords = currentNode ? getPendingRecordsByNode(currentNode) : [];
  const processedRecords = currentUser?.id
    ? getProcessedRecordsByUser(currentUser.id)
    : [];

  const displayRecords = activeTab === 'pending' ? pendingRecords : processedRecords;

  const handleViewDetail = (record: DistributionRecord) => {
    setSelectedRecord(record);
    setApprovalLogs(getApprovalLogsByRecordId(record.id));
    setShowDetail(true);
  };

  const handleApprove = (record: DistributionRecord) => {
    setSelectedRecord(record);
    setActionType('approve');
    setSubmitOpinion('');
    setShowDetail(false);
    setShowRejectModal(true);
  };

  const handleReject = (record: DistributionRecord) => {
    setSelectedRecord(record);
    setActionType('reject');
    setRejectReason('');
    setShowDetail(false);
    setShowRejectModal(true);
  };

  const handleConfirm = (record: DistributionRecord) => {
    setSelectedRecord(record);
    setActionType('confirm');
    setShowDetail(false);
    setShowRejectModal(true);
  };

  const handleResubmitReview = (record: DistributionRecord) => {
    setSelectedRecord(record);
    setActionType('resubmit_review');
    setSubmitOpinion('');
    setShowDetail(false);
    setShowRejectModal(true);
  };

  const handleResubmitApproval = (record: DistributionRecord) => {
    setSelectedRecord(record);
    setActionType('resubmit_approval');
    setSubmitOpinion('');
    setShowDetail(false);
    setShowRejectModal(true);
  };

  const confirmAction = () => {
    if (!selectedRecord) return;

    try {
      switch (actionType) {
        case 'approve':
          if (currentUser?.role === 'reviewer') {
            approveReview(selectedRecord.id, submitOpinion || '审核通过');
          } else if (currentUser?.role === 'manager') {
            approveApproval(selectedRecord.id, submitOpinion || '审批通过');
          }
          break;
        case 'reject':
          if (!rejectReason.trim()) {
            alert('请填写驳回理由');
            return;
          }
          if (currentUser?.role === 'reviewer') {
            rejectReview(selectedRecord.id, rejectReason);
          } else if (currentUser?.role === 'manager') {
            rejectApproval(selectedRecord.id, rejectReason);
          }
          break;
        case 'confirm':
          confirmDistribution(selectedRecord.id);
          break;
        case 'resubmit_review':
          resubmitForReview(selectedRecord.id, submitOpinion || '修改后重新提交');
          break;
        case 'resubmit_approval':
          resubmitForApproval(selectedRecord.id, submitOpinion || '补充后重新提交');
          break;
      }
      setShowRejectModal(false);
      setSelectedRecord(null);
    } catch (error) {
      alert(error instanceof Error ? error.message : '操作失败');
    }
  };

  const canApprove = (record: DistributionRecord) => {
    if (!currentUser) return false;
    if (currentUser.role === 'reviewer' && record.status === 'pending_review') return true;
    if (currentUser.role === 'manager' && record.status === 'pending_approval') return true;
    return false;
  };

  const canReject = (record: DistributionRecord) => {
    if (!currentUser) return false;
    if (currentUser.role === 'reviewer' && record.status === 'pending_review') return true;
    if (currentUser.role === 'manager' && record.status === 'pending_approval') return true;
    return false;
  };

  const canConfirm = (record: DistributionRecord) => {
    return record.status === 'approved';
  };

  const canResubmitReview = (record: DistributionRecord) => {
    if (!currentUser) return false;
    return currentUser.role === 'operator' && record.status === 'rejected_by_reviewer';
  };

  const canResubmitApproval = (record: DistributionRecord) => {
    if (!currentUser) return false;
    return currentUser.role === 'reviewer' && record.status === 'rejected_by_manager';
  };

  const getActionTitle = () => {
    switch (actionType) {
      case 'approve':
        return '确认通过';
      case 'reject':
        return '驳回申请';
      case 'confirm':
        return '发放确认';
      case 'resubmit_review':
        return '重新提交复核';
      case 'resubmit_approval':
        return '重新提交审批';
    }
  };

  const getActionButtonText = () => {
    switch (actionType) {
      case 'approve':
        return '确认通过';
      case 'reject':
        return '确认驳回';
      case 'confirm':
        return '确认发放';
      case 'resubmit_review':
      case 'resubmit_approval':
        return '提交';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">多级审批</h1>
          <p className="text-gray-500 mt-1">
            当前角色：{currentUser ? NODE_LABELS[currentUser.role] : '-'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center">
              <Clock className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">待我审批</p>
              <p className="text-2xl font-bold text-gray-900">{pendingRecords.length}</p>
            </div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">我已处理</p>
              <p className="text-2xl font-bold text-gray-900">{processedRecords.length}</p>
            </div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-secondary-50 flex items-center justify-center">
              <ClipboardCheck className="w-6 h-6 text-secondary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">审批节点</p>
              <p className="text-2xl font-bold text-gray-900">3 级</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="px-6 py-4 border-b border-gray-100">
          <div className="flex gap-6">
            <button
              onClick={() => setActiveTab('pending')}
              className={`pb-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'pending'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              待办事项
              {pendingRecords.length > 0 && (
                <span className="ml-2 px-2 py-0.5 text-xs bg-primary-100 text-primary-600 rounded-full">
                  {pendingRecords.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('processed')}
              className={`pb-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'processed'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              已办事项
            </button>
          </div>
        </div>

        <div className="divide-y divide-gray-50">
          {displayRecords.length === 0 ? (
            <div className="px-6 py-16 text-center text-gray-400">
              <ClipboardCheck className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>{activeTab === 'pending' ? '暂无待办事项' : '暂无已办记录'}</p>
            </div>
          ) : (
            displayRecords.map((record) => (
              <div key={record.id} className="p-5 hover:bg-gray-50/50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center">
                        <User className="w-5 h-5 text-primary-600" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-gray-900">
                            {record.recipientName}
                          </h3>
                          <StatusBadge status={record.status} size="sm" />
                        </div>
                        <p className="text-sm text-gray-500">
                          {record.materialName} · {record.quantity}份
                        </p>
                      </div>
                    </div>

                    <div className="ml-13 grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-gray-400">发放点：</span>
                        <span className="text-gray-600">{record.distributionPointName}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">申请金额：</span>
                        <span className="text-gray-900 font-medium">
                          {formatMoney(record.totalAmount)}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400">申请时间：</span>
                        <span className="text-gray-600">{formatDateTime(record.applyTime)}</span>
                      </div>
                    </div>

                    {record.rejectionReason && (
                      <div className="mt-3 ml-13 p-3 bg-red-50 rounded-lg">
                        <p className="text-sm text-red-600 flex items-center gap-2">
                          <MessageSquare className="w-4 h-4" />
                          驳回理由：{record.rejectionReason}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 ml-6">
                    <button
                      onClick={() => handleViewDetail(record)}
                      className="btn-ghost text-sm gap-1"
                    >
                      <FileText className="w-4 h-4" />
                      详情
                    </button>
                    {canApprove(record) && (
                      <button
                        onClick={() => handleApprove(record)}
                        className="btn-primary text-sm gap-1"
                      >
                        <CheckCircle className="w-4 h-4" />
                        通过
                      </button>
                    )}
                    {canReject(record) && (
                      <button
                        onClick={() => handleReject(record)}
                        className="btn-outline text-sm gap-1 text-red-600 border-red-200 hover:bg-red-50"
                      >
                        <XCircle className="w-4 h-4" />
                        驳回
                      </button>
                    )}
                    {canConfirm(record) && (
                      <button
                        onClick={() => handleConfirm(record)}
                        className="btn-secondary text-sm gap-1"
                      >
                        <Package className="w-4 h-4" />
                        发放确认
                      </button>
                    )}
                    {canResubmitReview(record) && (
                      <button
                        onClick={() => handleResubmitReview(record)}
                        className="btn-primary text-sm gap-1"
                      >
                        <RotateCcw className="w-4 h-4" />
                        重新提交
                      </button>
                    )}
                    {canResubmitApproval(record) && (
                      <button
                        onClick={() => handleResubmitApproval(record)}
                        className="btn-secondary text-sm gap-1"
                      >
                        <RotateCcw className="w-4 h-4" />
                        重新送审
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-gray-900 mb-4">审批流程说明</h3>
        <div className="flex items-center justify-center gap-4">
          {['operator', 'reviewer', 'manager'].map((node, index) => (
            <div key={node} className="flex items-center">
              <div className="text-center">
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-2 ${
                    currentUser?.role === node
                      ? 'bg-primary-500 text-white'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {index === 0 && <FileText className="w-7 h-7" />}
                  {index === 1 && <ClipboardCheck className="w-7 h-7" />}
                  {index === 2 && <CheckCircle className="w-7 h-7" />}
                </div>
                <p className="font-medium text-gray-900">{NODE_LABELS[node as ApprovalNode]}</p>
                <p className="text-xs text-gray-500">
                  {index === 0 && '发起申请'}
                  {index === 1 && '复核审核'}
                  {index === 2 && '终审通过'}
                </p>
              </div>
              {index < 2 && (
                <ArrowRight className="w-6 h-6 text-gray-300 mx-4" />
              )}
            </div>
          ))}
        </div>
        <p className="text-center text-sm text-gray-500 mt-4">
          审批逐级流转，任一节点可驳回退回上一步
        </p>
      </div>

      <Modal
        isOpen={showDetail}
        onClose={() => setShowDetail(false)}
        title="审批详情"
        size="xl"
      >
        {selectedRecord && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-700 mb-2">领取人信息</h4>
                <div className="space-y-1 text-sm">
                  <p>姓名：{selectedRecord.recipientName}</p>
                  <p>身份证：{selectedRecord.recipientIdCard}</p>
                  <p>电话：{selectedRecord.recipientPhone}</p>
                </div>
              </div>
              <div>
                <h4 className="font-medium text-gray-700 mb-2">物资信息</h4>
                <div className="space-y-1 text-sm">
                  <p>物资：{selectedRecord.materialName}</p>
                  <p>数量：{selectedRecord.quantity} 份</p>
                  <p>单价：{formatMoney(selectedRecord.unitValue)}</p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-xl">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">发放点：{selectedRecord.distributionPointName}</span>
                <StatusBadge status={selectedRecord.status} />
              </div>
              <div className="text-right mt-2">
                <span className="text-xl font-bold text-primary-600">
                  {formatMoney(selectedRecord.totalAmount)}
                </span>
                {selectedRecord.selfPayAmount > 0 && (
                  <span className="text-sm text-amber-600 ml-2">
                    (自费 {formatMoney(selectedRecord.selfPayAmount)})
                  </span>
                )}
              </div>
            </div>

            <div>
              <h4 className="font-medium text-gray-700 mb-3">审批流程</h4>
              <div className="space-y-3">
                {approvalLogs.map((log) => (
                  <div key={log.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        log.action === 'reject'
                          ? 'bg-red-100 text-red-600'
                          : log.action === 'approve' || log.action === 'confirm'
                          ? 'bg-green-100 text-green-600'
                          : 'bg-blue-100 text-blue-600'
                      }`}
                    >
                      {log.action === 'reject' && <XCircle className="w-4 h-4" />}
                      {log.action === 'approve' && <CheckCircle className="w-4 h-4" />}
                      {log.action === 'submit' && <FileText className="w-4 h-4" />}
                      {log.action === 'confirm' && <Package className="w-4 h-4" />}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-gray-900">
                          {log.nodeName} · {log.actionName}
                        </span>
                        <span className="text-xs text-gray-400">
                          {formatDateTime(log.operateTime)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">{log.opinion}</p>
                      <p className="text-xs text-gray-400 mt-1">操作人：{log.operatorName}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        title={getActionTitle()}
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setShowRejectModal(false)}
              className="btn-outline"
            >
              取消
            </button>
            <button
              onClick={confirmAction}
              className={
                actionType === 'reject' ? 'btn-danger' : 'btn-primary'
              }
            >
              {getActionButtonText()}
            </button>
          </div>
        }
      >
        {selectedRecord && (
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-600">{selectedRecord.recipientName}</span>
                <StatusBadge status={selectedRecord.status} size="sm" />
              </div>
              <p className="text-sm text-gray-500">
                {selectedRecord.materialName} · {selectedRecord.quantity}份
              </p>
              <p className="text-lg font-bold text-primary-600 mt-2">
                {formatMoney(selectedRecord.totalAmount)}
              </p>
            </div>

            {actionType === 'reject' && (
              <div>
                <label className="label">驳回理由 <span className="text-red-500">*</span></label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="请填写驳回理由..."
                  className="input h-24 resize-none"
                />
              </div>
            )}

            {(actionType === 'approve' || actionType === 'resubmit_review' || actionType === 'resubmit_approval') && (
              <div>
                <label className="label">
                  {actionType.startsWith('resubmit') ? '补充说明' : '审批意见'}
                </label>
                <textarea
                  value={submitOpinion}
                  onChange={(e) => setSubmitOpinion(e.target.value)}
                  placeholder={
                    actionType.startsWith('resubmit')
                      ? '请填写补充说明（选填）...'
                      : '请填写审批意见（选填）...'
                  }
                  className="input h-20 resize-none"
                />
              </div>
            )}

            {actionType === 'confirm' && (
              <div className="p-3 bg-green-50 rounded-lg text-green-700 text-sm">
                <CheckCircle className="w-4 h-4 inline mr-2" />
                确认物资已发放给领取人，领取人已签字确认
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
