import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  checkIsAdmin,
  ensureUserProfile,
  recordActiveDuration,
  recordLoginSession,
} from '../services/firestoreService';
import type { PublicProfile } from '../types';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  isVerified: boolean;
  isAdmin: boolean;
  profile: PublicProfile | null;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string, username: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  sendResetEmail: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  reloadProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const activeStartRef = useRef<number | null>(null);
  const activeUidRef = useRef<string | null>(null);

  const flushActiveDuration = useCallback(async () => {
    const uid = activeUidRef.current;
    const start = activeStartRef.current;
    if (!uid || start === null) return;
    const elapsedSec = Math.round((Date.now() - start) / 1000);
    activeStartRef.current = document.visibilityState === 'visible' ? Date.now() : null;
    if (elapsedSec >= 5) {
      await recordActiveDuration(uid, elapsedSec);
    }
  }, []);

  const hydrateUserData = useCallback(async (firebaseUser: User, preferredName?: string) => {
    if (!firebaseUser.emailVerified) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }
    const [prof, adminFlag] = await Promise.all([
      ensureUserProfile(firebaseUser, preferredName),
      checkIsAdmin(firebaseUser),
    ]);
    setProfile(prof);
    setIsAdmin(adminFlag);

    const sessionKey = `3bt1_session_logged_${firebaseUser.uid}`;
    if (!sessionStorage.getItem(sessionKey)) {
      sessionStorage.setItem(sessionKey, '1');
      void recordLoginSession(firebaseUser.uid);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser && firebaseUser.emailVerified) {
        activeUidRef.current = firebaseUser.uid;
        activeStartRef.current =
          document.visibilityState === 'visible' ? Date.now() : null;
        try {
          await hydrateUserData(firebaseUser);
        } catch (err) {
          console.error('Fehler beim Laden des Profils:', err);
        }
      } else {
        activeUidRef.current = null;
        activeStartRef.current = null;
        setProfile(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [hydrateUserData]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        void flushActiveDuration();
      } else if (activeUidRef.current) {
        activeStartRef.current = Date.now();
      }
    };

    const handlePageHide = () => {
      void flushActiveDuration();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [flushActiveDuration]);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (cred.user.emailVerified) {
      await hydrateUserData(cred.user);
    }
  }, [hydrateUserData]);

  const registerWithEmail = useCallback(
    async (email: string, password: string, username: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const cleanName = username.trim();
      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName });
      }
      await sendEmailVerification(cred.user);
    },
    []
  );

  const loginWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    await hydrateUserData(cred.user);
  }, [hydrateUserData]);

  const resendVerificationEmail = useCallback(async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshVerificationStatus = useCallback(async () => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const updatedUser = auth.currentUser;
    setUser(updatedUser);
    if (updatedUser.emailVerified) {
      await hydrateUserData(updatedUser, updatedUser.displayName || undefined);
      return true;
    }
    return false;
  }, [hydrateUserData]);

  const sendResetEmail = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const logout = useCallback(async () => {
    await flushActiveDuration();
    if (activeUidRef.current) {
      sessionStorage.removeItem(`3bt1_session_logged_${activeUidRef.current}`);
    }
    activeUidRef.current = null;
    activeStartRef.current = null;
    await signOut(auth);
    setProfile(null);
    setIsAdmin(false);
  }, [flushActiveDuration]);

  const reloadProfile = useCallback(async () => {
    if (auth.currentUser && auth.currentUser.emailVerified) {
      await hydrateUserData(auth.currentUser);
    }
  }, [hydrateUserData]);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        isVerified: Boolean(user?.emailVerified),
        isAdmin,
        profile,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        resendVerificationEmail,
        refreshVerificationStatus,
        sendResetEmail,
        logout,
        reloadProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth muss innerhalb eines AuthProvider verwendet werden.');
  }
  return ctx;
}
