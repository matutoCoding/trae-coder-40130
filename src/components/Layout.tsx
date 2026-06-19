import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { useEffect } from 'react';

export function Layout() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 min-w-0">
        <div className="h-full px-8 py-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
