'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

type UserRole = 'admin' | 'loader' | 'unloader' | null;

export default function MainNav() {
  const [userRole, setUserRole] = useState<UserRole>(null);
  const pathname = usePathname();

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
  };

  useEffect(() => {
    // Get user role from localStorage
    if (typeof window !== 'undefined') {
      const user = localStorage.getItem('user');
      if (user) {
        try {
          const userData = JSON.parse(user);
          setUserRole(userData.role);
        } catch (e) {
          console.error('Error parsing user data:', e);
        }
      }
    }
  }, [pathname]);

  const isActive = (path: string) => {
    return pathname === path ? 'text-blue-600' : 'text-gray-600';
  };

  // Don't show nav on login page
  if (pathname === '/login') return null;

  const homePath = userRole === 'admin' ? '/' : userRole === 'loader' ? '/loader' : '/unloader';
  const isHomeActive = pathname === '/' || pathname === '/loader' || pathname === '/unloader';

  return (
    <>
      {/* Mobile Top Bar with Logo */}
      <div className="sm:hidden bg-white shadow-sm">
        <div className="px-4 py-3">
          <div className="flex items-center">
            <Link 
              href={homePath} 
              className="text-lg font-bold text-blue-600"
            >
              Cargo Tracker
            </Link>
          </div>
        </div>
      </div>

      {/* Desktop Navigation */}
      <nav className="hidden sm:block bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            {/* Logo */}
            <div className="flex-shrink-0 flex items-center">
              <Link href={homePath} className="text-xl font-bold text-blue-600">
                Cargo Tracker
              </Link>
            </div>

            {/* Desktop Navigation Items */}
            <div className="flex items-center space-x-8">
              {userRole === 'admin' && (
                <>
                  <Link 
                    href="/" 
                    className={`${isActive('/')} px-1 pt-1 text-sm font-medium`}
                  >
                    Dashboard
                  </Link>
                  <Link 
                    href="/planning/new" 
                    className={`${isActive('/planning/new')} px-1 pt-1 text-sm font-medium`}
                  >
                    New Planning Sheet
                  </Link>
                </>
              )}
              {userRole === 'loader' && (
                <Link 
                  href="/loader" 
                  className={`${isActive('/loader')} px-1 pt-1 text-sm font-medium`}
                >
                  Dashboard
                </Link>
              )}
              {userRole === 'unloader' && (
                <Link 
                  href="/unloader" 
                  className={`${isActive('/unloader')} px-1 pt-1 text-sm font-medium`}
                >
                  Dashboard
                </Link>
              )}
              <Link 
                href="/scan" 
                className={`${isActive('/scan')} px-1 pt-1 text-sm font-medium`}
              >
                Scan QR
              </Link>
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 text-sm font-medium text-red-600 border border-red-200 rounded-md hover:bg-red-50"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Navigation */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
        <div className="flex justify-around items-center h-16">
          {/* Dashboard Button */}
          <Link 
            href={userRole === 'admin' ? '/' : userRole === 'loader' ? '/loader' : '/unloader'}
            className={`flex flex-col items-center justify-center w-full h-full ${isHomeActive ? 'text-blue-600' : 'text-gray-600'}`}
          >
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              className="h-6 w-6" 
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" 
              />
            </svg>
            <span className="text-xs mt-1">Dashboard</span>
          </Link>

          {/* New Planning Sheet Button (Admin only) */}
          {userRole === 'admin' && (
            <Link 
              href="/planning/new"
              className={`flex flex-col items-center justify-center w-full h-full ${pathname === '/planning/new' ? 'text-blue-600' : 'text-gray-600'}`}
            >
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                className="h-6 w-6" 
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" 
                />
              </svg>
              <span className="text-xs mt-1">New Sheet</span>
            </Link>
          )}

          {/* Scan QR Button */}
          <Link 
            href="/scan"
            className={`flex flex-col items-center justify-center w-full h-full ${pathname === '/scan' ? 'text-blue-600' : 'text-gray-600'}`}
          >
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              className="h-6 w-6" 
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" 
              />
            </svg>
            <span className="text-xs mt-1">Home</span>
          </Link>

          {/* Add/Planning Button */}
          <Link 
            href="/planning/new" 
            className="flex flex-col items-center justify-center w-full h-full text-blue-600"
          >
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              className="h-6 w-6" 
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M12 6v6m0 0v6m0-6h6m-6 0H6" 
              />
            </svg>
            <span className="text-xs mt-1">New</span>
          </Link>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            className="flex flex-col items-center justify-center w-full h-full text-red-600"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H9m4 4v1a2 2 0 01-2 2H7a2 2 0 01-2-2V7a2 2 0 012-2h4a2 2 0 012 2v1"
              />
            </svg>
            <span className="text-xs mt-1">Logout</span>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div className="sm:hidden hidden" id="mobile-menu">
        <div className="pt-2 pb-3 space-y-1 bg-white">
          {userRole === 'admin' && (
            <>
              <Link
                href="/"
                className={`${isActive('/')} block pl-3 pr-4 py-2 text-base font-medium`}
              >
                Dashboard
              </Link>
              <Link
                href="/planning"
                className={`${isActive('/planning')} block pl-3 pr-4 py-2 text-base font-medium`}
              >
                Planning
              </Link>
            </>
          )}
          <Link
            href="/scan"
            className={`${isActive('/scan')} block pl-3 pr-4 py-2 text-base font-medium`}
          >
            Scan QR
          </Link>
        </div>
      </div>
    </>
  );
}
