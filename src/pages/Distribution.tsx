import { useState, useEffect } from 'react';
import {
  PackagePlus,
  User,
  Package,
  AlertTriangle,
  CheckCircle,
  XCircle,
  DollarSign,
  ShieldAlert,
  Info,
  ChevronRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRecordStore } from '@/store/useRecordStore';
import { useQuotaStore } from '@/store/useQuotaStore';
import { useUserStore } from '@/store/useUserStore';
import { formatMoney } from '@/utils/date';
import { StatusBadge } from '@/components/StatusBadge';
import type { DistributionRecord } from '@/types';

interface FormData {
  distributionPointId: string;
  recipientName: string;
  recipientIdCard: string;
  recipientPhone: string;
  materialName: string;
  quantity: number;
  unitValue: number;
  remark: string;
}

const materialOptions = [
  { name: '大米', unitValue: 150 },
  { name: '食用油', unitValue: 200 },
  { name: '米面油套装', unitValue: 500 },
  { name: '棉被', unitValue: 800 },
  { name: '牛奶', unitValue: 120 },
  { name: '保暖内衣', unitValue: 300 },
  { name: '大米+食用油', unitValue: 350 },
];

const initialFormData: FormData = {
  distributionPointId: '',
  recipientName: '',
  recipientIdCard: '',
  recipientPhone: '',
  materialName: '',
  quantity: 1,
  unitValue: 0,
  remark: '',
};

export default function Distribution() {
  const navigate = useNavigate();
  const initRecords = useRecordStore((s) => s.initData);
  const initQuota = useQuotaStore((s) => s.initData);
  const distributionPoints = useQuotaStore((s) => s.distributionPoints);
  const getQuotaByPointId = useQuotaStore((s) => s.getQuotaByPointId);
  const checkDuplicateRecipient = useRecordStore((s) => s.checkDuplicateRecipient);
  const createRecord = useRecordStore((s) => s.createRecord);
  const submitForReview = useRecordStore((s) => s.submitForReview);
  const records = useRecordStore((s) => s.records);
  const currentUser = useUserStore((s) => s.currentUser);

  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [step, setStep] = useState<'form' | 'confirm' | 'success'>('form');
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [duplicateChecked, setDuplicateChecked] = useState(false);
  const [selectedQuota, setSelectedQuota] = useState<ReturnType<typeof getQuotaByPointId> | null>(null);
  const [isOverQuota, setIsOverQuota] = useState(false);
  const [selfPayAmount, setSelfPayAmount] = useState(0);
  const [overQuotaAmount, setOverQuotaAmount] = useState(0);
  const [newRecordId, setNewRecordId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    initRecords();
    initQuota();
  }, [initRecords, initQuota]);

  useEffect(() => {
    if (formData.distributionPointId) {
      const quota = getQuotaByPointId(formData.distributionPointId);
      setSelectedQuota(quota || null);
    } else {
      setSelectedQuota(null);
    }
  }, [formData.distributionPointId, getQuotaByPointId]);

  useEffect(() => {
    if (duplicateChecked && formData.recipientIdCard && formData.distributionPointId) {
      const duplicate = checkDuplicateRecipient(formData.recipientIdCard, formData.distributionPointId);
      setIsDuplicate(duplicate);
    }
  }, [formData.recipientIdCard, formData.distributionPointId, duplicateChecked, checkDuplicateRecipient]);

  useEffect(() => {
    if (selectedQuota && formData.unitValue > 0 && formData.quantity > 0) {
      const totalAmount = formData.unitValue * formData.quantity;
      const remaining = selectedQuota.remainingQuota;
      
      if (totalAmount > remaining) {
        setIsOverQuota(true);
        setOverQuotaAmount(totalAmount - remaining);
        setSelfPayAmount(totalAmount - remaining);
      } else {
        setIsOverQuota(false);
        setOverQuotaAmount(0);
        setSelfPayAmount(0);
      }
    } else {
      setIsOverQuota(false);
      setOverQuotaAmount(0);
      setSelfPayAmount(0);
    }
  }, [selectedQuota, formData.unitValue, formData.quantity]);

  const handleMaterialSelect = (name: string, unitValue: number) => {
    setFormData({ ...formData, materialName: name, unitValue });
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.distributionPointId) {
      newErrors.distributionPointId = '请选择发放点';
    }
    if (!formData.recipientName.trim()) {
      newErrors.recipientName = '请输入领取人姓名';
    }
    if (!formData.recipientIdCard.trim()) {
      newErrors.recipientIdCard = '请输入身份证号';
    } else if (formData.recipientIdCard.length !== 18) {
      newErrors.recipientIdCard = '身份证号格式不正确';
    }
    if (!formData.recipientPhone.trim()) {
      newErrors.recipientPhone = '请输入联系电话';
    } else if (!/^1\d{10}$/.test(formData.recipientPhone)) {
      newErrors.recipientPhone = '手机号格式不正确';
    }
    if (!formData.materialName) {
      newErrors.materialName = '请选择物资';
    }
    if (formData.quantity <= 0) {
      newErrors.quantity = '数量必须大于0';
    }
    if (isDuplicate) {
      newErrors.recipientIdCard = '该领取人本月已领取过物资';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleIdCardBlur = () => {
    if (formData.recipientIdCard && formData.distributionPointId) {
      setDuplicateChecked(true);
    }
  };

  const handleNextStep = () => {
    if (!validateForm()) return;
    if (isDuplicate) return;
    setStep('confirm');
  };

  const handleSubmit = () => {
    try {
      const totalAmount = formData.unitValue * formData.quantity;
      const point = distributionPoints.find((p) => p.id === formData.distributionPointId);

      const newRecord = createRecord({
        distributionPointId: formData.distributionPointId,
        distributionPointName: point?.name || '',
        recipientName: formData.recipientName.trim(),
        recipientIdCard: formData.recipientIdCard.trim(),
        recipientPhone: formData.recipientPhone.trim(),
        materialName: formData.materialName,
        quantity: formData.quantity,
        unitValue: formData.unitValue,
        totalAmount,
        selfPayAmount,
        remark: formData.remark.trim(),
      });

      submitForReview(newRecord.id, formData.remark.trim() || '提交审批');
      setNewRecordId(newRecord.id);
      setStep('success');
    } catch (error) {
      alert(error instanceof Error ? error.message : '提交失败');
    }
  };

  const handleReset = () => {
    setFormData(initialFormData);
    setStep('form');
    setDuplicateChecked(false);
    setIsDuplicate(false);
    setSelfPayAmount(0);
    setOverQuotaAmount(0);
    setErrors({});
    setNewRecordId(null);
  };

  const totalAmount = formData.unitValue * formData.quantity;
  const quotaAmount = Math.min(totalAmount, selectedQuota?.remainingQuota || 0);
  const effectiveQuota = totalAmount - selfPayAmount;

  const myRecords = records
    .filter((r) => r.applicantId === currentUser?.id)
    .sort((a, b) => new Date(b.applyTime).getTime() - new Date(a.applyTime).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">发放登记</h1>
          <p className="text-gray-500 mt-1">新建发放申请并提交审批</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="card p-6">
            {step === 'form' && (
              <>
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-8 h-8 rounded-full bg-primary-500 text-white flex items-center justify-center text-sm font-medium">
                    1
                  </div>
                  <h2 className="text-lg font-semibold text-gray-900">填写申请信息</h2>
                </div>

                <div className="space-y-5">
                  <div>
                    <label className="label">
                      发放点 <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.distributionPointId}
                      onChange={(e) => {
                        setFormData({ ...formData, distributionPointId: e.target.value });
                        setDuplicateChecked(false);
                      }}
                      className={`input ${errors.distributionPointId ? 'border-red-300' : ''}`}
                    >
                      <option value="">请选择发放点</option>
                      {distributionPoints.map((point) => (
                        <option key={point.id} value={point.id}>
                          {point.name}
                        </option>
                      ))}
                    </select>
                    {errors.distributionPointId && (
                      <p className="text-red-500 text-xs mt-1">{errors.distributionPointId}</p>
                    )}
                    {selectedQuota && (
                      <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-500">当前剩余额度</span>
                          <span className="font-semibold text-primary-600">
                            {formatMoney(selectedQuota.remainingQuota)}
                          </span>
                        </div>
                        <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary-500 rounded-full"
                            style={{
                              width: `${(selectedQuota.usedQuota / selectedQuota.totalQuota) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-gray-100 pt-5">
                    <h3 className="font-medium text-gray-900 mb-4 flex items-center gap-2">
                      <User className="w-5 h-5 text-primary-500" />
                      领取人信息
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="label">
                          姓名 <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.recipientName}
                          onChange={(e) =>
                            setFormData({ ...formData, recipientName: e.target.value })
                          }
                          className={`input ${errors.recipientName ? 'border-red-300' : ''}`}
                          placeholder="请输入姓名"
                        />
                        {errors.recipientName && (
                          <p className="text-red-500 text-xs mt-1">{errors.recipientName}</p>
                        )}
                      </div>
                      <div>
                        <label className="label">
                          联系电话 <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="tel"
                          value={formData.recipientPhone}
                          onChange={(e) =>
                            setFormData({ ...formData, recipientPhone: e.target.value })
                          }
                          className={`input ${errors.recipientPhone ? 'border-red-300' : ''}`}
                          placeholder="请输入手机号"
                        />
                        {errors.recipientPhone && (
                          <p className="text-red-500 text-xs mt-1">{errors.recipientPhone}</p>
                        )}
                      </div>
                    </div>
                    <div className="mt-4">
                      <label className="label">
                        身份证号 <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={formData.recipientIdCard}
                          onChange={(e) => {
                            setFormData({ ...formData, recipientIdCard: e.target.value });
                            setDuplicateChecked(false);
                          }}
                          onBlur={handleIdCardBlur}
                          className={`input pr-10 ${
                            errors.recipientIdCard ? 'border-red-300' : ''
                          }`}
                          placeholder="请输入18位身份证号"
                        />
                        {duplicateChecked && formData.recipientIdCard.length === 18 && (
                          <div className="absolute right-3 top-1/2 -translate-y-1/2">
                            {isDuplicate ? (
                              <XCircle className="w-5 h-5 text-red-500" />
                            ) : (
                              <CheckCircle className="w-5 h-5 text-green-500" />
                            )}
                          </div>
                        )}
                      </div>
                      {errors.recipientIdCard && (
                        <p className="text-red-500 text-xs mt-1">{errors.recipientIdCard}</p>
                      )}
                      {duplicateChecked && isDuplicate && (
                        <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                          <ShieldAlert className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-red-700">重复领取警告</p>
                            <p className="text-xs text-red-600 mt-1">
                              该领取人本月已在本发放点领取过物资，不可重复领取
                            </p>
                          </div>
                        </div>
                      )}
                      {duplicateChecked && !isDuplicate && formData.recipientIdCard.length === 18 && (
                        <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <p className="text-sm text-green-700">该领取人本月未领取，可以申请</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-gray-100 pt-5">
                    <h3 className="font-medium text-gray-900 mb-4 flex items-center gap-2">
                      <Package className="w-5 h-5 text-secondary-500" />
                      物资信息
                    </h3>

                    <div>
                      <label className="label">
                        物资类型 <span className="text-red-500">*</span>
                      </label>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {materialOptions.map((material) => (
                          <button
                            key={material.name}
                            type="button"
                            onClick={() => handleMaterialSelect(material.name, material.unitValue)}
                            className={`p-3 rounded-lg border-2 text-left transition-all ${
                              formData.materialName === material.name
                                ? 'border-primary-500 bg-primary-50'
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            <p className="font-medium text-gray-900 text-sm">{material.name}</p>
                            <p className="text-primary-600 text-sm mt-1">
                              {formatMoney(material.unitValue)}/份
                            </p>
                          </button>
                        ))}
                      </div>
                      {errors.materialName && (
                        <p className="text-red-500 text-xs mt-1">{errors.materialName}</p>
                      )}
                    </div>

                    <div className="mt-4">
                      <label className="label">
                        数量 <span className="text-red-500">*</span>
                      </label>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              quantity: Math.max(1, formData.quantity - 1),
                            })
                          }
                          className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          value={formData.quantity}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              quantity: Math.max(1, parseInt(e.target.value) || 1),
                            })
                          }
                          className="input w-20 text-center"
                          min="1"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({ ...formData, quantity: formData.quantity + 1 })
                          }
                          className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                        >
                          +
                        </button>
                        <span className="text-sm text-gray-500">份</span>
                      </div>
                      {errors.quantity && (
                        <p className="text-red-500 text-xs mt-1">{errors.quantity}</p>
                      )}
                    </div>

                    {isOverQuota && (
                      <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                        <div className="flex items-start gap-3">
                          <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <p className="font-medium text-amber-700">额度不足提示</p>
                            <p className="text-sm text-amber-600 mt-1">
                              本次申请金额 {formatMoney(totalAmount)}，超出剩余额度{' '}
                              {formatMoney(overQuotaAmount)}
                            </p>
                            <div className="mt-3 p-3 bg-white rounded-lg">
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-600">额度支付</span>
                                <span className="text-primary-600 font-medium">
                                  {formatMoney(selectedQuota?.remainingQuota || 0)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-sm mt-2">
                                <span className="text-gray-600">需自费部分</span>
                                <span className="text-amber-600 font-medium">
                                  {formatMoney(selfPayAmount)}
                                </span>
                              </div>
                            </div>
                            <p className="text-xs text-amber-500 mt-2">
                              <Info className="w-3 h-3 inline mr-1" />
                              超额部分需由领取人自费支付，确认后可继续提交
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-gray-100 pt-5">
                    <label className="label">备注</label>
                    <textarea
                      value={formData.remark}
                      onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
                      className="input h-24 resize-none"
                      placeholder="请填写申请备注（选填）"
                    />
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-gray-100 flex justify-end gap-3">
                  <button onClick={handleReset} className="btn-outline">
                    重置
                  </button>
                  <button
                    onClick={handleNextStep}
                    disabled={isDuplicate}
                    className="btn-primary gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    下一步
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}

            {step === 'confirm' && (
              <>
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-8 h-8 rounded-full bg-primary-500 text-white flex items-center justify-center text-sm font-medium">
                    2
                  </div>
                  <h2 className="text-lg font-semibold text-gray-900">确认申请信息</h2>
                </div>

                <div className="space-y-5">
                  <div className="p-4 bg-gray-50 rounded-xl">
                    <h3 className="font-medium text-gray-900 mb-3">基本信息</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">发放点：</span>
                        <span className="text-gray-900">
                          {distributionPoints.find((p) => p.id === formData.distributionPointId)?.name}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500">申请人：</span>
                        <span className="text-gray-900">{currentUser?.name}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-gray-50 rounded-xl">
                    <h3 className="font-medium text-gray-900 mb-3">领取人信息</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">姓名：</span>
                        <span className="text-gray-900">{formData.recipientName}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">电话：</span>
                        <span className="text-gray-900">{formData.recipientPhone}</span>
                      </div>
                      <div className="col-span-2">
                        <span className="text-gray-500">身份证号：</span>
                        <span className="text-gray-900">{formData.recipientIdCard}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-gray-50 rounded-xl">
                    <h3 className="font-medium text-gray-900 mb-3">物资信息</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">物资名称：</span>
                        <span className="text-gray-900">{formData.materialName}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">数量：</span>
                        <span className="text-gray-900">{formData.quantity} 份</span>
                      </div>
                      <div>
                        <span className="text-gray-500">单价：</span>
                        <span className="text-gray-900">{formatMoney(formData.unitValue)}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">总金额：</span>
                        <span className="text-primary-600 font-semibold">
                          {formatMoney(totalAmount)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isOverQuota && (
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
                      <div className="flex items-center gap-2 mb-3">
                        <DollarSign className="w-5 h-5 text-amber-600" />
                        <h3 className="font-medium text-amber-700">费用拆分</h3>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-amber-700">额度支付</span>
                          <span className="text-amber-700 font-medium">
                            {formatMoney(quotaAmount)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-amber-700">自费部分</span>
                          <span className="text-amber-700 font-medium">
                            {formatMoney(selfPayAmount)}
                          </span>
                        </div>
                        <div className="border-t border-amber-200 pt-2 flex items-center justify-between">
                          <span className="text-amber-800 font-medium">合计</span>
                          <span className="text-amber-800 font-bold text-lg">
                            {formatMoney(totalAmount)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {formData.remark && (
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <h3 className="font-medium text-gray-900 mb-2">备注</h3>
                      <p className="text-sm text-gray-600">{formData.remark}</p>
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-6 border-t border-gray-100 flex justify-between">
                  <button
                    onClick={() => setStep('form')}
                    className="btn-outline"
                  >
                    返回修改
                  </button>
                  <button onClick={handleSubmit} className="btn-primary gap-2">
                    提交审批
                    <CheckCircle className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}

            {step === 'success' && (
              <div className="py-12 text-center">
                <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-10 h-10 text-green-500" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">申请提交成功</h2>
                <p className="text-gray-500 mb-6">
                  您的发放申请已提交，请等待审批流程
                </p>

                <div className="max-w-md mx-auto p-6 bg-gray-50 rounded-2xl text-left">
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">申请编号</span>
                      <span className="text-gray-900 font-medium">{newRecordId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">领取人</span>
                      <span className="text-gray-900">{formData.recipientName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">物资</span>
                      <span className="text-gray-900">
                        {formData.materialName} × {formData.quantity}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">申请金额</span>
                      <span className="text-primary-600 font-semibold">
                        {formatMoney(totalAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">当前状态</span>
                      <StatusBadge status="pending_review" />
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex justify-center gap-3">
                  <button onClick={handleReset} className="btn-outline">
                    继续新建
                  </button>
                  <button
                    onClick={() => navigate('/approval')}
                    className="btn-primary"
                  >
                    查看审批
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-4">我发起的申请</h3>
            <div className="space-y-3">
              {myRecords.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">暂无记录</p>
              ) : (
                myRecords.map((record) => (
                  <div
                    key={record.id}
                    className="p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => navigate(`/records?record=${record.id}`)}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-900">
                        {record.recipientName}
                      </span>
                      <StatusBadge status={record.status} size="sm" />
                    </div>
                    <p className="text-xs text-gray-500">
                      {record.materialName} · {formatMoney(record.totalAmount)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-4">操作说明</h3>
            <div className="space-y-3 text-sm text-gray-600">
              <div className="flex items-start gap-2">
                <div className="w-5 h-5 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center flex-shrink-0 text-xs">
                  1
                </div>
                <p>选择发放点和物资，填写领取人信息</p>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-5 h-5 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center flex-shrink-0 text-xs">
                  2
                </div>
                <p>系统自动校验防重复领取，超额度需自费</p>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-5 h-5 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center flex-shrink-0 text-xs">
                  3
                </div>
                <p>提交后进入审批流程，经办→复核→主管</p>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-5 h-5 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center flex-shrink-0 text-xs">
                  4
                </div>
                <p>审批通过后，由经办人员确认发放</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
