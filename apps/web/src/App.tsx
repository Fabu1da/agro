import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';

// Auth pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Farmer pages
import FarmerLayout from './layouts/FarmerLayout';
import Dashboard from './pages/farmer/Dashboard';
import Profile from './pages/farmer/Profile';
import Recommendations from './pages/farmer/Recommendations';
import TaskPlans from './pages/farmer/TaskPlans';
import Notifications from './pages/farmer/Notifications';
import FarmerInvestments from './pages/farmer/Investments';
import BudgetPlanning from './pages/farmer/BudgetPlanning';
import ProgressTracking from './pages/farmer/ProgressTracking';

// Admin pages
import AdminLayout from './layouts/AdminLayout';
import AdminDashboard from './pages/admin/Dashboard';
import Seasons from './pages/admin/Seasons';
import Crops from './pages/admin/Crops';
import CropRules from './pages/admin/CropRules';
import Advisories from './pages/admin/Advisories';

// Investor pages
import InvestorLayout from './layouts/InvestorLayout';
import InvestorDashboard from './pages/investor/Dashboard';
import InvestorFarmers from './pages/investor/Farmers';
import InvestorAllocations from './pages/investor/Allocations';
import InvestorReports from './pages/investor/Reports';
import InvestorBudgetPlans from './pages/investor/BudgetPlans';

function ProtectedRoute({
  children,
  role,
}: {
  children: React.ReactNode;
  role?: 'FARMER' | 'ADMIN' | 'INVESTOR';
}) {
  const { user, token } = useAuthStore();

  if (!token || !user) {
    return <Navigate to='/login' replace />;
  }

  if (role && user.role !== role) {
    const defaultPath =
      user.role === 'ADMIN'
        ? '/admin'
        : user.role === 'INVESTOR'
        ? '/investor'
        : '/';
    return <Navigate to={defaultPath} replace />;
  }

  return <>{children}</>;
}

export default function App() {
  const { user, token } = useAuthStore();

  const getDefaultPath = (role?: string) => {
    if (role === 'ADMIN') return '/admin';
    if (role === 'INVESTOR') return '/investor';
    return '/';
  };

  return (
    <Routes>
      {/* Public routes */}
      <Route
        path='/login'
        element={
          token ? <Navigate to={getDefaultPath(user?.role)} /> : <Login />
        }
      />
      <Route
        path='/register'
        element={token ? <Navigate to='/' /> : <Register />}
      />

      {/* Farmer routes */}
      <Route
        path='/'
        element={
          <ProtectedRoute role='FARMER'>
            <FarmerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path='profile' element={<Profile />} />
        <Route path='recommendations' element={<Recommendations />} />
        <Route path='tasks' element={<TaskPlans />} />
        <Route path='budget-planning' element={<BudgetPlanning />} />
        <Route path='progress' element={<ProgressTracking />} />
        <Route path='investments' element={<FarmerInvestments />} />
        <Route path='notifications' element={<Notifications />} />
      </Route>

      {/* Admin routes */}
      <Route
        path='/admin'
        element={
          <ProtectedRoute role='ADMIN'>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path='seasons' element={<Seasons />} />
        <Route path='crops' element={<Crops />} />
        <Route path='crop-rules' element={<CropRules />} />
        <Route path='advisories' element={<Advisories />} />
      </Route>

      {/* Investor routes */}
      <Route
        path='/investor'
        element={
          <ProtectedRoute role='INVESTOR'>
            <InvestorLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<InvestorDashboard />} />
        <Route path='budget-plans' element={<InvestorBudgetPlans />} />
        <Route path='farmers' element={<InvestorFarmers />} />
        <Route path='allocations' element={<InvestorAllocations />} />
        <Route path='reports' element={<InvestorReports />} />
      </Route>

      {/* Fallback */}
      <Route path='*' element={<Navigate to='/' replace />} />
    </Routes>
  );
}
