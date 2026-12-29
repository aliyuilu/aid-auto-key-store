import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Package,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { applySeo } from '../lib/seo';

export function AdminLayout() {
  const { signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setSidebarOpen(false);
    applySeo({
      title: 'Admin Dashboard | A.I.D AUTO KEY STORE',
      description: 'Store administration console.',
      robots: 'noindex, nofollow',
    });
  }, [location.pathname]);

  const handleSignOut = () => {
    signOut();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="admin-shell">
      <div
        className={`admin-sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Admin navigation">
        <div className="admin-sidebar-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <b>A.I.D</b>
            <small>Admin Console</small>
          </div>
          {sidebarOpen && (
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              style={{ color: 'var(--white)' }}
            >
              <X size={20} />
            </button>
          )}
        </div>

        <nav className="admin-nav">
          <NavLink to="/admin" end className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={17} /> Overview
          </NavLink>
          <NavLink to="/admin/products" className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}>
            <Package size={17} /> Products
          </NavLink>
          <NavLink to="/admin/categories" className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}>
            <FolderKanban size={17} /> Categories
          </NavLink>
          <NavLink to="/admin/enquiries" className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}>
            <MessageSquareText size={17} /> Enquiries &amp; Orders
          </NavLink>
          <NavLink to="/admin/settings" className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}>
            <Settings size={17} /> Business Settings
          </NavLink>
        </nav>

        <div className="admin-sidebar-foot">
          <div className="admin-user-email">Admin session</div>
          <span className="pill pill-blue" style={{ alignSelf: 'flex-start' }}>
            Admin
          </span>
          <button
            type="button"
            className="btn btn-outline-light btn-sm btn-full"
            onClick={handleSignOut}
            style={{ marginTop: 4 }}
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-menu-toggle"
              onClick={() => setSidebarOpen((o) => !o)}
              aria-label="Toggle admin sidebar"
            >
              <Menu size={18} />
            </button>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.8rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--ink-muted)' }}>
              A.I.D Auto Key Store
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link to="/" target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
              <ExternalLink size={14} /> View Storefront
            </Link>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
