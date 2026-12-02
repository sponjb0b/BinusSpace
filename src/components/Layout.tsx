import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Toasts } from './Toasts';
import { loadSidebarMinimized, saveSidebarMinimized } from '../lib/storage';

export function Layout() {
  const [minimized, setMinimized] = useState(() => loadSidebarMinimized());

  const toggle = () => {
    setMinimized((m) => {
      const next = !m;
      saveSidebarMinimized(next);
      return next;
    });
  };

  return (
    <div className={`app${minimized ? ' app--min' : ''}`}>
      <Sidebar minimized={minimized} onToggle={toggle} />
      <main className="main">
        <div className="main__inner">
          <Outlet />
        </div>
      </main>
      <Toasts />
    </div>
  );
}
