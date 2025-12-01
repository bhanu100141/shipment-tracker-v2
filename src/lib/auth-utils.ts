import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

type UserRole = 'loader' | 'unloader' | 'admin';

interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export const getUser = (): User | null => {
  if (typeof window === 'undefined') return null;
  const userStr = localStorage.getItem('user');
  if (!userStr) return null;
  try {
    return JSON.parse(userStr);
  } catch (e) {
    console.error('Failed to parse user data:', e);
    return null;
  }
};

export const getToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('authToken');
};

export const isAuthenticated = (): boolean => {
  return !!getToken();
};

export const hasRole = (requiredRole: UserRole): boolean => {
  const user = getUser();
  return user?.role === requiredRole;
};

export const useRequireAuth = (requiredRole?: UserRole, redirectTo = '/login') => {
  const router = useRouter();
  const user = getUser();
  const token = getToken();

  useEffect(() => {
    if (!token) {
      router.push(redirectTo);
      return;
    }

    if (requiredRole && user?.role !== requiredRole) {
      router.push('/unauthorized');
    }
  }, [token, user, requiredRole, router, redirectTo]);

  return { user, token };
};

export const logout = (): void => {
  if (typeof window === 'undefined') return;
  
  // Clear local storage
  localStorage.removeItem('user');
  localStorage.removeItem('authToken');
  
  // Clear cookies by setting expiration to the past
  document.cookie = 'authToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  
  // Force a full page reload to clear any state
  window.location.href = '/';
};
