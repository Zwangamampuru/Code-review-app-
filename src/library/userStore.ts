import { create } from 'zustand';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

export interface User {
  id: string;
  email?: string;
  avatar?: string;
  username: string;
  blocked: string[];
  role?: 'admin' | 'user';
  phone?: string;
  address?: string;
}

interface UserStore {
  currentUser: User | null;
  isLoading: boolean;
  fetchUserInfo: (uid: string | null) => Promise<void>;
  updateUserProfile: (userId: string, data: Partial<User>) => Promise<void>;
  createUserDocument: (userData: User) => Promise<void>;
}

export const useUserStore = create<UserStore>((set, get) => ({
  currentUser: null,
  isLoading: true,

  fetchUserInfo: async (uid) => {
    if (!uid) {
      set({ currentUser: null, isLoading: false });
      return;
    }

    try {
      const docRef = doc(db, 'users', uid);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const userData = docSnap.data();
        set({
          currentUser: {
            id: uid,
            email: userData.email || '',
            avatar: userData.avatar || '/default-avatar.png',
            username: userData.username || userData.name || 'User',
            blocked: userData.blocked || [],
            role: userData.role || 'user',
            phone: userData.phone || '',
            address: userData.address || ''
          },
          isLoading: false,
        });
      } else {
        // Create a new user document if it doesn't exist
        const newUser: User = {
          id: uid,
          email: auth.currentUser?.email || '',
          username: auth.currentUser?.displayName || 'User',
          avatar: auth.currentUser?.photoURL || '/default-avatar.png',
          blocked: [],
          role: 'user'
        };
        
        await get().createUserDocument(newUser);
        set({ currentUser: newUser, isLoading: false });
      }
    } catch (err) {
      console.error(err);
      set({ currentUser: null, isLoading: false });
    }
  },

  createUserDocument: async (userData: User) => {
    try {
      await setDoc(doc(db, 'users', userData.id), {
        email: userData.email || '',
        username: userData.username || '',
        avatar: userData.avatar || '/default-avatar.png',
        blocked: userData.blocked || [],
        role: userData.role || 'user',
        createdAt: new Date().toISOString(),
        phone: userData.phone || '',
        address: userData.address || ''
      });
    } catch (error) {
      console.error('Error creating user document:', error);
    }
  },

  updateUserProfile: async (userId: string, data: Partial<User>) => {
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, data);
      
      // Update local state
      set(state => ({
        currentUser: state.currentUser ? { ...state.currentUser, ...data } : null
      }));
    } catch (error) {
      console.error('Error updating user profile:', error);
    }
  },
}));