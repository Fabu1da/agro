import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import {
  LayoutDashboard,
  Calendar,
  Wheat,
  FileCheck,
  Megaphone,
  LogOut,
  Menu,
  X,
  Sprout,
} from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { path: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/admin/seasons', label: 'Seasons', icon: Calendar },
  { path: '/admin/crops', label: 'Crops', icon: Wheat },
  { path: '/admin/crop-rules', label: 'Crop Rules', icon: FileCheck },
  { path: '/admin/advisories', label: 'Advisories', icon: Megaphone },
];

export default function AdminLayout() {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className='min-h-screen bg-gray-100 flex'>
      {/* Sidebar */}
      <aside
        className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-gray-900 text-white transform transition-transform duration-200 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        md:relative md:translate-x-0
      `}
      >
        <div className='p-4 flex items-center gap-3 border-b border-gray-700'>
          <Sprout className='w-8 h-8 text-primary-400' />
          <div>
            <h1 className='font-bold text-lg'>Rwanda Farm Guide</h1>
            <p className='text-xs text-gray-400'>Admin Panel</p>
          </div>
        </div>

        <nav className='p-4 space-y-1'>
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                location.pathname === item.path
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <item.icon className='w-5 h-5' />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className='absolute bottom-0 left-0 right-0 p-4 border-t border-gray-700'>
          <div className='text-sm text-gray-400 mb-2'>
            {user?.email || user?.phone}
          </div>
          <button
            onClick={logout}
            className='flex items-center gap-2 px-3 py-2 rounded-md bg-gray-800 hover:bg-gray-700 transition-colors w-full'
          >
            <LogOut className='w-4 h-4' />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && (
        <div
          className='fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden'
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className='flex-1 flex flex-col'>
        {/* Top bar */}
        <header className='bg-white shadow-sm h-16 flex items-center px-4 md:px-6'>
          <button
            className='md:hidden p-2 mr-2'
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X /> : <Menu />}
          </button>
          <h2 className='font-semibold text-gray-800'>
            {navItems.find((item) => item.path === location.pathname)?.label ||
              'Admin'}
          </h2>
        </header>

        <main className='flex-1 p-4 md:p-6 overflow-auto'>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
