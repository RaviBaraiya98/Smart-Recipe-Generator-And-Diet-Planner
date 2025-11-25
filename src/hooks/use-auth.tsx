
'use client';

import { getCurrentUserAction, logoutAction } from '@/lib/actions';
import { useRouter } from 'next/navigation';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

interface User {
  id: string;
  name: string;
  email: string;
}

interface AuthContextType {
  loggedIn: boolean;
  user: User | null;
  loading: boolean; // Add loading state
  logout: () => Promise<void>;
  setLoggedIn: (value: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper function to get cookie by name
const getCookie = (name: string): string | undefined => {
  if (typeof document === 'undefined') return undefined;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(';').shift();
};


export const AuthProvider = ({
  children,
  initiallyLoggedIn = false,
}: {
  children: ReactNode;
  initiallyLoggedIn: boolean;
}) => {
  const [loggedInState, setLoggedInState] = useState(initiallyLoggedIn);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true); // Start with loading as true
  const router = useRouter();

  useEffect(() => {
    let isMounted = true;
    (async () => {
      // If server said we're logged in but we don't have a user yet,
      // fetch it via server action (works with httpOnly cookies)
      if (loggedInState && !user) {
        const current = await getCurrentUserAction();
        if (!isMounted) return;
        if (current) {
          setUser(current);
        } else {
          setLoggedInState(false);
        }
      }
      setLoading(false);
    })();
    return () => { isMounted = false; };
  }, [loggedInState, user]);

  const logout = async () => {
    await logoutAction();
    setUser(null);
    setLoggedInState(false);
    router.push('/signin');
    router.refresh();
  };

  return (
    <AuthContext.Provider value={{ loggedIn: loggedInState, user, loading, logout, setLoggedIn: setLoggedInState }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
