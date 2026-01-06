import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import {
  Home,
  User,
  Sprout,
  ClipboardList,
  Bell,
  LogOut,
  Menu,
  X,
  Wallet,
  FileText,
  BarChart3,
} from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: Home },
  { path: '/profile', label: 'Farm Profile', icon: User },
  { path: '/recommendations', label: 'Recommendations', icon: Sprout },
  { path: '/tasks', label: 'Task Plans', icon: ClipboardList },
  { path: '/budget-planning', label: 'Budget Planning', icon: FileText },
  { path: '/progress', label: 'Progress', icon: BarChart3 },
  { path: '/investments', label: 'Investments', icon: Wallet },
  { path: '/notifications', label: 'Notifications', icon: Bell },
];

export default function FarmerLayout() {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className='min-h-screen bg-gray-50'>
      {/* Header */}
      <header className='bg-primary-700 text-white shadow-lg'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
          <div className='flex justify-between items-center h-16'>
            <div className='flex items-center gap-3'>
              <Sprout className='w-8 h-8' />
              <h1 className='text-xl font-bold'>Rwanda Farm Guide</h1>
            </div>

            {/* Mobile menu button */}
            <button
              className='md:hidden p-2'
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X /> : <Menu />}
            </button>

            {/* Desktop nav */}
            <nav className='hidden md:flex items-center gap-6'>
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md transition-colors ${
                    location.pathname === item.path
                      ? 'bg-primary-800 text-white'
                      : 'text-primary-100 hover:bg-primary-600'
                  }`}
                >
                  <item.icon className='w-4 h-4' />
                  <span className='text-sm'>{item.label}</span>
                </Link>
              ))}
            </nav>

            <div className='hidden md:flex items-center gap-4'>
              <span className='text-sm text-primary-200'>
                {user?.email || user?.phone}
              </span>
              <button
                onClick={logout}
                className='flex items-center gap-2 px-3 py-2 rounded-md bg-primary-800 hover:bg-primary-900 transition-colors'
              >
                <LogOut className='w-4 h-4' />
                <span className='text-sm'>Logout</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile nav */}
        {mobileMenuOpen && (
          <nav className='md:hidden px-4 pb-4 space-y-2'>
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2 px-3 py-2 rounded-md transition-colors ${
                  location.pathname === item.path
                    ? 'bg-primary-800 text-white'
                    : 'text-primary-100 hover:bg-primary-600'
                }`}
              >
                <item.icon className='w-4 h-4' />
                <span>{item.label}</span>
              </Link>
            ))}
            <button
              onClick={logout}
              className='flex items-center gap-2 px-3 py-2 rounded-md bg-primary-800 hover:bg-primary-900 transition-colors w-full'
            >
              <LogOut className='w-4 h-4' />
              <span>Logout</span>
            </button>
          </nav>
        )}
      </header>

      {/* Main content */}
      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        <Outlet />
      </main>
    </div>
  );
}
