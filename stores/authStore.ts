import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import { Session, User } from '@supabase/supabase-js';

export interface Profile {
  id: string;
  display_name: string | null;
  username: string;
  avatar_url: string | null;
  role: 'user' | 'admin';
  created_at: string;
  updated_at: string;
}

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  setSession: (session: Session | null) => Promise<void>;
  fetchProfile: (userId: string) => Promise<Profile | null>;
  updateProfile: (updates: Partial<Profile>) => Promise<boolean>;
  signOut: () => Promise<void>;
  initialize: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  profile: null,
  isLoading: true,

  setSession: async (session) => {
    const user = session?.user ?? null;
    set({ session, user, isLoading: true });

    if (user) {
      const profile = await get().fetchProfile(user.id);
      set({ profile, isLoading: false });
    } else {
      set({ profile: null, isLoading: false });
    }
  },

  fetchProfile: async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.warn('Error fetching profile:', error.message);
        return null;
      }
      return data as Profile;
    } catch (e) {
      console.error('Unexpected error fetching profile:', e);
      return null;
    }
  },

  updateProfile: async (updates) => {
    const user = get().user;
    if (!user) return false;

    try {
      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id);

      if (error) {
        console.error('Error updating profile:', error.message);
        return false;
      }

      // Fetch fresh profile after update
      const updatedProfile = await get().fetchProfile(user.id);
      set({ profile: updatedProfile });
      return true;
    } catch (e) {
      console.error('Unexpected error updating profile:', e);
      return false;
    }
  },

  signOut: async () => {
    set({ isLoading: true });
    await supabase.auth.signOut();
    set({ session: null, user: null, profile: null, isLoading: false });
  },

  initialize: async () => {
    set({ isLoading: true });
    
    // Get initial session
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session) {
      const user = session.user;
      const profile = await get().fetchProfile(user.id);
      set({ session, user, profile, isLoading: false });
    } else {
      set({ session: null, user: null, profile: null, isLoading: false });
    }

    // Listen for auth changes
    supabase.auth.onAuthStateChange(async (_event, session) => {
      const currentSession = get().session;
      if (session?.access_token !== currentSession?.access_token) {
        await get().setSession(session);
      }
    });
  },
}));
