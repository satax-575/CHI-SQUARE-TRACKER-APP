import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { getProfileById } from '../services/profileService';

const INACTIVE_ACCOUNT_MESSAGE = 'Your account is inactive. Contact an admin.';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [authNotice, setAuthNotice] = useState(null);
  const [restoreError, setRestoreError] = useState(null);
  const signingInRef = useRef(false);

  const verifyActiveProfile = useCallback(async (nextSession) => {
    const profileData = await getProfileById(nextSession.user.id);
    if (!profileData || !profileData.is_active) {
      await supabase.auth.signOut();
      return { activeProfile: null, inactive: true };
    }
    return { activeProfile: profileData, inactive: false };
  }, []);

  const restoreSession = useCallback(async () => {
    setInitializing(true);
    setRestoreError(null);

    if (!isSupabaseConfigured) {
      setSession(null);
      setProfile(null);
      setInitializing(false);
      return;
    }

    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        throw error;
      }

      const currentSession = data?.session ?? null;
      if (!currentSession) {
        setSession(null);
        setProfile(null);
        return;
      }

      const { activeProfile, inactive } = await verifyActiveProfile(currentSession);
      if (inactive) {
        setSession(null);
        setProfile(null);
        setAuthNotice(INACTIVE_ACCOUNT_MESSAGE);
        return;
      }

      setSession(currentSession);
      setProfile(activeProfile);
    } catch {
      setRestoreError('Could not restore your session. Check your connection and try again.');
    } finally {
      setInitializing(false);
    }
  }, [verifyActiveProfile]);

  useEffect(() => {
    restoreSession();

    if (!isSupabaseConfigured) {
      return undefined;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (event === 'SIGNED_OUT' || !nextSession) {
        setSession(null);
        setProfile(null);
        return;
      }

      if (signingInRef.current) {
        return;
      }

      if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        setSession(nextSession);
        try {
          const { activeProfile, inactive } = await verifyActiveProfile(nextSession);
          if (inactive) {
            setSession(null);
            setProfile(null);
            setAuthNotice(INACTIVE_ACCOUNT_MESSAGE);
          } else {
            setProfile(activeProfile);
          }
        } catch {
          // Keep existing verified session if background profile check hits a transient network issue.
        }
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [restoreSession, verifyActiveProfile]);

  const signIn = useCallback(
    async (rawEmail, password) => {
      if (!isSupabaseConfigured) {
        return {
          error:
            'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY to .env.',
        };
      }

      const email = rawEmail.trim().toLowerCase();
      setAuthNotice(null);
      signingInRef.current = true;

      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error || !data?.session) {
          const isNetworkError =
            error?.status === 0 || error?.message?.toLowerCase().includes('network');
          return {
            error: isNetworkError
              ? 'Network error. Please check your connection and try again.'
              : 'Invalid email or password.',
          };
        }

        const { activeProfile, inactive } = await verifyActiveProfile(data.session);
        if (inactive) {
          setSession(null);
          setProfile(null);
          return { error: INACTIVE_ACCOUNT_MESSAGE };
        }

        setSession(data.session);
        setProfile(activeProfile);
        return { error: null };
      } catch {
        await supabase.auth.signOut().catch(() => {});
        setSession(null);
        setProfile(null);
        return { error: 'Unable to sign in right now. Please try again.' };
      } finally {
        signingInRef.current = false;
      }
    },
    [verifyActiveProfile]
  );

  const signOut = useCallback(async () => {
    setAuthNotice(null);
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { error: 'Unable to sign out. Please try again.' };
    }
    setSession(null);
    setProfile(null);
    return { error: null };
  }, []);

  const clearAuthNotice = useCallback(() => {
    setAuthNotice(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        initializing,
        authNotice,
        restoreError,
        retryRestore: restoreSession,
        clearAuthNotice,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
