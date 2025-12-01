import { useRouter } from 'next/navigation';
import React, { ComponentType, FC, useEffect, useState } from 'react';

export const isAuthenticated = (): boolean => {
  if (typeof window === 'undefined') return false;
  return !!localStorage.getItem('authToken');
};

export const login = async (email: string, password: string): Promise<boolean> => {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    if (response.ok) {
      const data = await response.json();
      localStorage.setItem('authToken', data.token);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Login error:', error);
    return false;
  }
};

export const logout = (): void => {
  localStorage.removeItem('authToken');
  window.location.href = '/login';
};

export function withAuth<P extends Record<string, unknown>>(
  WrappedComponent: ComponentType<P>
): FC<P> {
  const Wrapper: FC<P> = (props) => {
    const router = useRouter();
    const [isAuth, setIsAuth] = useState(false);
    
    useEffect(() => {
      const checkAuth = async () => {
        const authStatus = isAuthenticated();
        if (!authStatus) {
          router.push('/login');
        } else {
          setIsAuth(true);
        }
      };
      
      checkAuth();
    }, [router]);

    if (!isAuth) {
      return null;
    }

    return React.createElement(WrappedComponent, props);
  };

  return Wrapper;
}
