import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  getAccessToken,
  googleSignIn,
  initAuth,
  logoutWorkspace,
} from '../lib/firebase';

interface WorkspaceContextValue {
  user: User | null;
  accessToken: string | null;
  isConnected: boolean;
  isSigningIn: boolean;
  authError: string | null;
  connectWorkspace: () => Promise<string | null>;
  disconnectWorkspace: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(getAccessToken());
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = initAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setAccessToken(token);
      },
      (maybeUser) => {
        setUser(maybeUser);
        setAccessToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  const connectWorkspace = async (): Promise<string | null> => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const { user: signedUser, accessToken: token } = await googleSignIn();
      setUser(signedUser);
      setAccessToken(token);
      return token;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Google Workspace sign-in was cancelled or failed.';
      setAuthError(msg);
      return null;
    } finally {
      setIsSigningIn(false);
    }
  };

  const disconnectWorkspace = async () => {
    await logoutWorkspace();
    setUser(null);
    setAccessToken(null);
    setAuthError(null);
  };

  return (
    <WorkspaceContext.Provider
      value={{
        user,
        accessToken,
        isConnected: Boolean(user && accessToken),
        isSigningIn,
        authError,
        connectWorkspace,
        disconnectWorkspace,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within WorkspaceProvider');
  }
  return ctx;
}
