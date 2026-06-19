import { create } from 'zustand';
import type { User, UserRole } from '@/types';
import { storage } from '@/utils/storage';
import { mockUsers } from '@/data/mockData';

interface UserState {
  currentUser: User | null;
  users: User[];
  setCurrentUser: (user: User) => void;
  switchRole: (role: UserRole) => void;
  logout: () => void;
}

const getInitialUser = (): User | null => {
  const stored = storage.get<User | null>('currentUser', null);
  if (stored) return stored;
  return mockUsers[0];
};

export const useUserStore = create<UserState>((set, get) => ({
  currentUser: getInitialUser(),
  users: mockUsers,

  setCurrentUser: (user: User) => {
    storage.set('currentUser', user);
    set({ currentUser: user });
  },

  switchRole: (role: UserRole) => {
    const user = get().users.find((u) => u.role === role);
    if (user) {
      storage.set('currentUser', user);
      set({ currentUser: user });
    }
  },

  logout: () => {
    storage.remove('currentUser');
    set({ currentUser: null });
  },
}));
