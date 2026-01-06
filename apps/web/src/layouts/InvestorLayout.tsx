import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Wallet,
  PieChart,
  LogOut,
  TrendingUp,
  Building2,
  FileText,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';

const navItems = [
  { to: '/investor', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/investor/budget-plans', icon: FileText, label: 'Budget Plans' },
  { to: '/investor/farmers', icon: Users, label: 'Farmers' },
  { to: '/investor/allocations', icon: Wallet, label: 'Allocations' },
  { to: '/investor/reports', icon: PieChart, label: 'Reports' },
];

export default function InvestorLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className='min-h-screen bg-gray-50 flex'>
      {/* Sidebar */}
      <aside className='w-64 bg-gradient-to-b from-indigo-900 to-indigo-800 text-white flex flex-col'>
        <div className='p-6 border-b border-indigo-700'>
          <div className='flex items-center gap-3'>
            <div className='p-2 bg-indigo-700 rounded-xl'>
              <TrendingUp className='w-6 h-6' />
            </div>
            <div>
              <h1 className='font-bold text-lg'>Investor Portal</h1>
              <p className='text-xs text-indigo-300'>Rwanda Farm Guide</p>
            </div>
          </div>
        </div>

        <nav className='flex-1 p-4 space-y-1'>
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isActive
                    ? 'bg-white text-indigo-900 font-semibold shadow-lg'
                    : 'text-indigo-100 hover:bg-indigo-700/50'
                }`
              }
            >
              <Icon className='w-5 h-5' />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className='p-4 border-t border-indigo-700'>
          <div className='flex items-center gap-3 px-4 py-2 mb-2'>
            <div className='p-2 bg-indigo-700 rounded-full'>
              <Building2 className='w-4 h-4' />
            </div>
            <div className='flex-1 min-w-0'>
              <p className='text-sm font-medium truncate'>
                {user?.email || 'Investor'}
              </p>
              <p className='text-xs text-indigo-300'>Investor Account</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className='flex items-center gap-3 px-4 py-2 w-full text-indigo-200 hover:text-white hover:bg-indigo-700/50 rounded-lg transition-colors'
          >
            <LogOut className='w-5 h-5' />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className='flex-1 overflow-auto'>
        <div className='p-8'>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
