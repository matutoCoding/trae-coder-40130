import {
  LayoutDashboard,
  Wallet,
  FileText,
  ClipboardCheck,
  PackagePlus,
  Settings,
  ChevronRight,
  User,
} from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { useUserStore } from '@/store/useUserStore';
import { ROLE_LABELS } from '@/types';
import { useState } from 'react';
import { Modal } from './Modal';
import type { UserRole } from '@/types';

const navItems = [
  { to: '/', label: '仪表盘', icon: LayoutDashboard },
  { to: '/quota', label: '额度管控', icon: Wallet },
  { to: '/records', label: '消费明细', icon: FileText },
  { to: '/approval', label: '多级审批', icon: ClipboardCheck },
  { to: '/distribution', label: '发放登记', icon: PackagePlus },
];

export function Sidebar() {
  const location = useLocation();
  const currentUser = useUserStore((state) => state.currentUser);
  const switchRole = useUserStore((state) => state.switchRole);
  const [showRoleModal, setShowRoleModal] = useState(false);

  const roles: UserRole[] = ['operator', 'reviewer', 'manager'];

  return (
    <>
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col h-screen sticky top-0">
        <div className="px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/30">
              <PackagePlus className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">公益物资发放</h1>
              <p className="text-xs text-gray-500">管理系统</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.to;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary-50 text-primary-600'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
                {isActive && <ChevronRight className="w-4 h-4 ml-auto" />}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-gray-100">
          <button
            onClick={() => setShowRoleModal(true)}
            className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-secondary-400 to-secondary-600 flex items-center justify-center">
              <User className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-medium text-gray-900">
                {currentUser?.name || '未登录'}
              </p>
              <p className="text-xs text-gray-500">
                {currentUser ? ROLE_LABELS[currentUser.role] : ''}
              </p>
            </div>
            <Settings className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      </aside>

      <Modal
        isOpen={showRoleModal}
        onClose={() => setShowRoleModal(false)}
        title="切换角色"
        size="sm"
      >
        <div className="space-y-2">
          <p className="text-sm text-gray-500 mb-4">
            切换当前登录角色以体验不同权限
          </p>
          {roles.map((role) => (
            <button
              key={role}
              onClick={() => {
                switchRole(role);
                setShowRoleModal(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border transition-all ${
                currentUser?.role === role
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
              }`}
            >
              <User
                className={`w-5 h-5 ${
                  currentUser?.role === role ? 'text-primary-600' : 'text-gray-400'
                }`}
              />
              <span
                className={`font-medium ${
                  currentUser?.role === role ? 'text-primary-700' : 'text-gray-700'
                }`}
              >
                {ROLE_LABELS[role]}
              </span>
              {currentUser?.role === role && (
                <span className="ml-auto text-xs text-primary-600">当前</span>
              )}
            </button>
          ))}
        </div>
      </Modal>
    </>
  );
}
