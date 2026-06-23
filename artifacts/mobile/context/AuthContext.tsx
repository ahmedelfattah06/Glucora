import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserProfile } from '@/types';
import { supabase } from '../utils/supabase';

interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: UserProfile | null;
  login: (email: string, password: string) => Promise<boolean>;
  register: (data: Omit<UserProfile, 'id'>) => Promise<boolean>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapProfile(row: any): UserProfile {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    diabetesType: row.diabetes_type,
    targetMin: row.target_min,
    targetMax: row.target_max,
    age: row.age ?? undefined,
    weight: row.weight ?? undefined,
    height: row.height ?? undefined,
    insulinType: row.insulin_type ?? undefined,
    emergencyContactName: row.emergency_contact_name ?? undefined,
    emergencyContactPhone: row.emergency_contact_phone ?? undefined,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);

  async function loadProfile(userId: string) {
    try {
      const res = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId);

      console.log('Supabase loadProfile raw', { userId, res });

      if (res.error) {
        console.error('Error fetching profile', { userId, message: res.error.message, code: res.error.code, details: res.error.details });
        return;
      }

      const rows = res.data ?? [];

      if (!Array.isArray(rows)) {
        // unexpected shape, try to map directly
        console.warn('Unexpected profile response shape', { userId, rows });
        setUser(mapProfile(rows as any));
        setIsAuthenticated(true);
        return;
      }

      if (rows.length === 1) {
        setUser(mapProfile(rows[0]));
        setIsAuthenticated(true);
        return;
      }

      if (rows.length > 1) {
        console.warn('Multiple profiles found for userId; using first', { userId, count: rows.length });
        setUser(mapProfile(rows[0]));
        setIsAuthenticated(true);
        return;
      }

      // No profile found — create a default profile
      console.warn('No profile found for userId, creating default profile', userId);
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) {
        console.error('Failed to get authenticated user for default profile', userError);
      }

      const defaultProfile = {
        id: userId,
        email: userData?.user?.email ?? '',
        name: userData?.user?.user_metadata?.full_name ?? '',
        diabetes_type: 'type2',
        target_min: 70,
        target_max: 180,
      } as any;

      const { data: upsertData, error: upsertError } = await supabase
        .from('profiles')
        .upsert(defaultProfile, { onConflict: 'id' })
        .select()
        .maybeSingle();

      console.log('Created default profile', { upsertData, upsertError });

      if (!upsertError && upsertData) {
        const row = Array.isArray(upsertData) ? upsertData[0] : upsertData;
        setUser(mapProfile(row as any));
        setIsAuthenticated(true);
      }
    } catch (e) {
      console.error('Unexpected error in loadProfile', e);
    }
  }

  useEffect(() => {
    let subscription: { subscription: { unsubscribe: () => void } } | null = null;
    async function init() {
      // Session restore diagnostics
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      const session = sessionData?.session;
      console.log('Supabase getSession', { session, sessionError });

      if (session?.user?.id) {
        await loadProfile(session.user.id);
      }

      const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
        console.log('Supabase onAuthStateChange', { event, session });
        if (session?.user?.id) {
          await loadProfile(session.user.id);
        } else {
          setUser(null);
          setIsAuthenticated(false);
        }
      });

      subscription = authListener;
      setIsLoading(false);
    }

    init();

    return () => {
      subscription?.subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    const normalizedEmail = email.toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });

    console.log('Supabase signInWithPassword result', {
      email: normalizedEmail,
      sessionUserId: data?.session?.user?.id,
      errorMessage: error?.message,
      errorCode: (error as any)?.code,
      errorDetails: error,
      data,
    });

    if (error || !data.session?.user?.id) {
      return false;
    }

    await loadProfile(data.session.user.id);
    return !!data.session.user.id;
  };

  const register = async (data: Omit<UserProfile, 'id'>): Promise<boolean> => {
    const normalizedEmail = data.email.toLowerCase();
    console.log('REGISTER START', {
      email: normalizedEmail,
      passwordLength: data.password?.length,
    });

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({ email: normalizedEmail, password: data.password ?? '' });
    console.log('REGISTER SIGNUP RESULT', {
      user: signUpData?.user,
      session: signUpData?.session,
      error: signUpError,
      errorMessage: signUpError?.message,
      errorCode: signUpError?.code,
    });
    if (signUpError || !signUpData?.user?.id) {
      return false;
    }

    const userId = signUpData.user.id;
    const profilePayload = {
      id: userId,
      email: normalizedEmail,
      name: data.name,
      diabetes_type: data.diabetesType,
      target_min: data.targetMin,
      target_max: data.targetMax,
      age: data.age ?? null,
      weight: data.weight ?? null,
      height: data.height ?? null,
      insulin_type: data.insulinType ?? null,
      emergency_contact_name: data.emergencyContactName ?? null,
      emergency_contact_phone: data.emergencyContactPhone ?? null,
    } as any;

    console.log('REGISTER PROFILE PAYLOAD', profilePayload);

    // Use upsert so existing profiles won't cause failure
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .upsert(profilePayload, { onConflict: 'id' })
      .select()
      .maybeSingle();

    console.log('REGISTER PROFILE RESULT', {
      data: profileData,
      error: profileError,
      errorMessage: profileError?.message,
    });

    if (profileError) {
      console.error('Failed to create/upsert profile', profileError);
      return false;
    }

    setUser({ id: userId, ...data });
    setIsAuthenticated(true);
    console.log('REGISTER SUCCESS');
    return true;
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setIsAuthenticated(false);
    setUser(null);
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;
    const updates: any = {
      name: data.name ?? user.name,
      diabetes_type: data.diabetesType ?? user.diabetesType,
      target_min: data.targetMin ?? user.targetMin,
      target_max: data.targetMax ?? user.targetMax,
      age: data.age ?? user.age ?? null,
      weight: data.weight ?? user.weight ?? null,
      height: data.height ?? user.height ?? null,
      insulin_type: data.insulinType ?? user.insulinType ?? null,
      emergency_contact_name: data.emergencyContactName ?? user.emergencyContactName ?? null,
      emergency_contact_phone: data.emergencyContactPhone ?? user.emergencyContactPhone ?? null,
    };

    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id);

    if (!error) {
      setUser({ ...user, ...data });
    }
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, user, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
