import { createContext, useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../services/firebase';
import { syncSession, fetchMe, fetchCostConfig } from '../services/authService';
import { setUnauthorizedHandler } from '../services/api';
import { DEFAULT_COSTS } from '../types';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [dbUser, setDbUser] = useState(null);
  const [costs, setCosts] = useState(DEFAULT_COSTS);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const clearState = useCallback(() => {
    setFirebaseUser(null);
    setDbUser(null);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    clearState();
  }, [clearState]);

  useEffect(() => {
    setUnauthorizedHandler(async () => {
      await signOut(auth);
      clearState();
    });
  }, [clearState]);

  useEffect(() => {
    fetchCostConfig()
      .then((cfg) => {
        if (cfg?.costs) setCosts(cfg.costs);
      })
      .catch(() => {
        // Fallback to DEFAULT_COSTS if backend is unreachable on initial mount
      });
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        clearState();
        setLoading(false);
        return;
      }

      setFirebaseUser(fbUser);
      try {
        const { user } = await syncSession();
        setDbUser(user);
        setAuthError('');
      } catch (err) {
        setAuthError(err.response?.data?.error?.message || 'Failed to verify session with server.');
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [clearState]);

  const signInWithGoogle = async () => {
    setAuthError('');
    const result = await signInWithPopup(auth, googleProvider);
    setFirebaseUser(result.user);
    const { user } = await syncSession();
    setDbUser(user);
    return user;
  };

  const refreshUser = useCallback(async () => {
    if (!auth.currentUser) return null;
    const user = await fetchMe();
    setDbUser(user);
    return user;
  }, []);

  const updateTokens = useCallback((newBalance) => {
    setDbUser((prev) => (prev ? { ...prev, tokens: newBalance } : prev));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        user: dbUser,
        tokens: dbUser?.tokens ?? 0,
        costs,
        loading,
        authError,
        isAuthenticated: Boolean(firebaseUser && dbUser),
        signInWithGoogle,
        logout,
        refreshUser,
        updateTokens,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
