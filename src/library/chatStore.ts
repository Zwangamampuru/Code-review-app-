/* eslint-disable @typescript-eslint/no-unused-vars */
/**chatStore */
import { create } from 'zustand';
import { useUserStore } from './userStore';

interface User {
  id: string;
  email?: string;
  avatar?: string;
  username?: string;
  blocked: string[];
  role?: 'admin' | 'user';
}

interface ChatStore {
  chatId: string | null;
  user: User | null;
  isCurrentUserBlocked: boolean;
  isReceiverBlocked: boolean;
  isAdmin: boolean;
  changeChat: (chatId: string, user: User | null) => void;
  changeBlock: () => void;
  setAdminMode: (isAdmin: boolean) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  chatId: null,
  user: null,
  isCurrentUserBlocked: false,
  isReceiverBlocked: false,
  isAdmin: false,

  setAdminMode: (isAdmin: boolean) => {
    set({ isAdmin });
  },

  changeChat: (chatId, user) => {
    const currentUser = useUserStore.getState().currentUser;

    if (!currentUser || !user) return;

    // Check if current user is admin
    const isCurrentUserAdmin = currentUser.role === 'admin';
    
    // Check if target user is admin
    const isTargetUserAdmin = user.role === 'admin';

    // current user is blocked by receiver
    if (user.blocked?.includes(currentUser.id)) {
      set({
        chatId,
        user,
        isCurrentUserBlocked: true,
        isReceiverBlocked: false,
        isAdmin: isCurrentUserAdmin
      });
      return;
    }

    // receiver is blocked by current user
    if (currentUser.blocked?.includes(user.id)) {
      set({
        chatId,
        user,
        isCurrentUserBlocked: false,
        isReceiverBlocked: true,
        isAdmin: isCurrentUserAdmin
      });
      return;
    }

    // no one is blocked
    set({
      chatId,
      user,
      isCurrentUserBlocked: false,
      isReceiverBlocked: false,
      isAdmin: isCurrentUserAdmin
    });
  },

  changeBlock: () => {
    set((state) => ({
      ...state,
      isReceiverBlocked: !state.isReceiverBlocked,
    }));
  },
}));