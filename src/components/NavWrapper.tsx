'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import MainNav from './MainNav';

export default function NavWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Don't show nav on login or register pages
  const hideNav = pathname === '/login' || pathname === '/register';

  if (!isClient) {
    return <div className="min-h-screen bg-white">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-white">
      {!hideNav && <MainNav />}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
