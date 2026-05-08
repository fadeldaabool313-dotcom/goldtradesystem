import { useState } from 'react';
import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Store,
  Warehouse,
  BookOpen,
  LogOut,
  Menu,
  X,
  Shield,
  ChevronLeft,
  User,
  Bell
} from 'lucide-react';
import toast from 'react-hot-toast';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Trading Desk', end: true },
  { to: '/dashboard/marketplace', icon: Store, label: 'Marketplace' },
  { to: '/dashboard/inventory', icon: Warehouse, label: 'Inventory' },
  { to: '/dashboard/journal', icon: BookOpen, label: 'Journal' },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-navy-950">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50
          flex flex-col
          bg-navy-900 border-r border-gold-500/10
          transition-all duration-300 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          ${collapsed ? 'w-[72px]' : 'w-64'}
        `}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-4 h-16 border-b border-gold-500/10">
          {!collapsed && (
            <span className="text-xl font-extrabold bg-gradient-to-r from-gold-400 to-gold-600 bg-clip-text text-transparent">
              Gold-Lock
            </span>
          )}
          {collapsed && (
            <span className="text-xl font-extrabold text-gold-500 mx-auto">GL</span>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex items-center justify-center w-7 h-7 rounded-md hover:bg-navy-700 text-slate-400 transition-colors"
          >
            <ChevronLeft className={`w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
          </button>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav links */}
        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                ${isActive
                    ? 'bg-gold-500/10 text-gold-400 shadow-[inset_0_0_0_1px_rgba(234,179,8,0.15)]'
                    : 'text-slate-400 hover:text-white hover:bg-navy-700/50'
                }
                ${collapsed ? 'justify-center px-0' : ''}
                `
              }
            >
              <item.icon className="w-5 h-5 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}

          {user?.role === 'ADMIN' && (
            <NavLink
              to="/admin"
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-amber-400 hover:bg-amber-500/10 transition-all ${collapsed ? 'justify-center px-0' : ''}`}
            >
              <Shield className="w-5 h-5 shrink-0" />
              {!collapsed && <span>Admin Panel</span>}
            </NavLink>
          )}
        </nav>

        {/* User section */}
        <div className="p-3 border-t border-gold-500/10">
          <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-gold-500 to-gold-600 flex items-center justify-center text-navy-950 font-bold text-sm shrink-0">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-slate-500 truncate">{user?.email}</p>
              </div>
            )}
            {!collapsed && (
              <button
                onClick={handleLogout}
                className="p-1.5 rounded-lg hover:bg-navy-700 text-slate-400 hover:text-red-400 transition-colors"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-16 border-b border-gold-500/10 bg-navy-900/80 backdrop-blur-xl flex items-center justify-between px-4 lg:px-6 shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-navy-700 text-slate-400"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-4 ml-auto">
            <div className="hidden sm:flex items-center gap-6 text-sm mr-2">
              <div>
                <span className="text-slate-500">Role </span>
                <span className={`font-semibold ${user?.role === 'ADMIN' ? 'text-amber-400' : user?.role === 'PARTNER' ? 'text-gold-400' : 'text-white'}`}>
                  {user?.role || 'TRADER'}
                </span>
              </div>
              <Link to="/dashboard/kyc" className="hover:opacity-80 transition-opacity">
                <span className="text-slate-500">KYC </span>
                <span className={`font-semibold ${user?.kycStatus === 'APPROVED' ? 'text-profit' : user?.kycStatus === 'PENDING' ? 'text-gold-400' : 'text-slate-400'}`}>
                  {user?.kycStatus || 'NONE'}
                </span>
              </Link>
            </div>
            
            <button 
              onClick={() => toast('No new notifications', { icon: '🔔' })}
              className="relative p-2 rounded-xl hover:bg-navy-700 text-slate-400 hover:text-white transition-colors"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-gold-400 shadow-[0_0_8px_rgba(250,204,21,0.8)]" />
            </button>

            <button 
              onClick={() => toast.success(`Logged in as ${user?.firstName} ${user?.lastName}`)}
              className="w-9 h-9 rounded-full bg-gradient-to-br from-gold-500 to-gold-600 flex items-center justify-center text-navy-950 font-bold text-sm transition-transform hover:scale-105"
            >
              <User className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
