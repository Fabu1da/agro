import { useEffect, useState } from 'react';
import { admin } from '../../lib/api';
import { Loader2, Users, Sprout, Bell, FileText } from 'lucide-react';

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const res = await admin.stats();
      setStats(res.data.data);
    } catch (err) {
      console.error('Failed to load stats', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className='flex items-center justify-center h-64'>
        <Loader2 className='w-8 h-8 animate-spin text-primary-600' />
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Farmers',
      value: stats?.totalFarmers || 0,
      icon: Users,
      color: 'bg-blue-500',
    },
    {
      label: 'Farm Profiles',
      value: stats?.totalProfiles || 0,
      icon: Sprout,
      color: 'bg-green-500',
    },
    {
      label: 'Recommendations',
      value: stats?.totalRecommendations || 0,
      icon: FileText,
      color: 'bg-purple-500',
    },
    {
      label: 'Pending Notifications',
      value: stats?.pendingNotifications || 0,
      icon: Bell,
      color: 'bg-orange-500',
    },
  ];

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='text-2xl font-bold text-gray-900'>Admin Dashboard</h1>
        <p className='text-gray-600 mt-1'>Overview of Rwanda Farm Guide</p>
      </div>

      <div className='grid sm:grid-cols-2 lg:grid-cols-4 gap-6'>
        {statCards.map((stat, i) => (
          <div key={i} className='bg-white rounded-lg shadow p-6'>
            <div className='flex items-center gap-4'>
              <div className={`p-3 rounded-lg ${stat.color}`}>
                <stat.icon className='w-6 h-6 text-white' />
              </div>
              <div>
                <p className='text-2xl font-bold text-gray-900'>{stat.value}</p>
                <p className='text-sm text-gray-500'>{stat.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className='grid lg:grid-cols-2 gap-6'>
        <div className='bg-white rounded-lg shadow p-6'>
          <h2 className='font-semibold text-gray-900 mb-4'>Quick Actions</h2>
          <div className='space-y-3'>
            <a
              href='/admin/seasons'
              className='block p-3 bg-gray-50 rounded-lg hover:bg-gray-100'
            >
              Manage Seasons
            </a>
            <a
              href='/admin/crops'
              className='block p-3 bg-gray-50 rounded-lg hover:bg-gray-100'
            >
              Manage Crops
            </a>
            <a
              href='/admin/crop-rules'
              className='block p-3 bg-gray-50 rounded-lg hover:bg-gray-100'
            >
              Configure Crop Rules
            </a>
            <a
              href='/admin/advisories'
              className='block p-3 bg-gray-50 rounded-lg hover:bg-gray-100'
            >
              Publish Advisories
            </a>
          </div>
        </div>

        <div className='bg-white rounded-lg shadow p-6'>
          <h2 className='font-semibold text-gray-900 mb-4'>System Info</h2>
          <div className='space-y-3 text-sm'>
            <div className='flex justify-between py-2 border-b'>
              <span className='text-gray-500'>Total Advisories</span>
              <span className='font-medium'>{stats?.totalAdvisories || 0}</span>
            </div>
            <div className='flex justify-between py-2 border-b'>
              <span className='text-gray-500'>Active Farmers</span>
              <span className='font-medium'>{stats?.totalFarmers || 0}</span>
            </div>
            <div className='flex justify-between py-2'>
              <span className='text-gray-500'>Current Date</span>
              <span className='font-medium'>
                {new Date().toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
