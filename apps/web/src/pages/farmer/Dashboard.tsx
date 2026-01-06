import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  farmProfile,
  recommendations,
  taskPlans,
  seasons,
  farmerInvestments,
} from '../../lib/api';
import {
  Sprout,
  ClipboardList,
  Bell,
  MapPin,
  Loader2,
  AlertCircle,
  Wallet,
} from 'lucide-react';
import { format } from 'date-fns';

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [latestRec, setLatestRec] = useState<any>(null);
  const [upcomingTasks, setUpcomingTasks] = useState<any[]>([]);
  const [currentSeason, setCurrentSeason] = useState<any>(null);
  const [investmentStats, setInvestmentStats] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [profileRes, recRes, tasksRes, seasonRes, investmentsRes] =
        await Promise.all([
          farmProfile.get().catch(() => null),
          recommendations.latest().catch(() => null),
          taskPlans.upcoming().catch(() => null),
          seasons.current().catch(() => null),
          farmerInvestments.list().catch(() => null),
        ]);

      setProfile(profileRes?.data?.data);
      setLatestRec(recRes?.data?.data);
      setUpcomingTasks(tasksRes?.data?.data || []);
      setCurrentSeason(seasonRes?.data?.data);
      setInvestmentStats(investmentsRes?.data?.data?.stats || null);
    } catch (err) {
      console.error('Failed to load data', err);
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

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='text-2xl font-bold text-gray-900'>
          Welcome to Rwanda Farm Guide
        </h1>
        <p className='text-gray-600 mt-1'>Your seasonal farming companion</p>
      </div>

      {/* Current Season Banner */}
      {currentSeason && (
        <div className='bg-primary-50 border border-primary-200 rounded-lg p-4'>
          <div className='flex items-center gap-3'>
            <Sprout className='w-6 h-6 text-primary-600' />
            <div>
              <p className='font-medium text-primary-900'>
                Current Season: {currentSeason.name}
              </p>
              <p className='text-sm text-primary-700'>
                {currentSeason.startMonthDay} to {currentSeason.endMonthDay}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Profile Status */}
      {!profile ? (
        <div className='bg-yellow-50 border border-yellow-200 rounded-lg p-4'>
          <div className='flex items-start gap-3'>
            <AlertCircle className='w-6 h-6 text-yellow-600 mt-0.5' />
            <div>
              <p className='font-medium text-yellow-900'>
                Complete Your Farm Profile
              </p>
              <p className='text-sm text-yellow-700 mt-1'>
                To get personalized crop recommendations, please set up your
                farm profile first.
              </p>
              <Link
                to='/profile'
                className='inline-block mt-3 px-4 py-2 bg-yellow-600 text-white rounded-lg text-sm font-medium hover:bg-yellow-700'
              >
                Set Up Profile
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className='grid md:grid-cols-2 gap-6'>
          {/* Farm Info Card */}
          <div className='bg-white rounded-lg shadow p-6'>
            <div className='flex items-center gap-3 mb-4'>
              <MapPin className='w-5 h-5 text-primary-600' />
              <h2 className='font-semibold text-gray-900'>Your Farm</h2>
            </div>
            <div className='space-y-2 text-sm'>
              <p>
                <span className='text-gray-500'>Region:</span> {profile.region}
              </p>
              <p>
                <span className='text-gray-500'>District:</span>{' '}
                {profile.district}
              </p>
              <p>
                <span className='text-gray-500'>Sector:</span> {profile.sector}
              </p>
              <p>
                <span className='text-gray-500'>Farm Size:</span>{' '}
                {profile.farmSizeHa} ha
              </p>
              <p>
                <span className='text-gray-500'>Irrigation:</span>{' '}
                {profile.irrigationType}
              </p>
            </div>
            <Link
              to='/profile'
              className='inline-block mt-4 text-primary-600 text-sm font-medium hover:underline'
            >
              Edit Profile →
            </Link>
          </div>

          {/* Latest Recommendation Card */}
          <div className='bg-white rounded-lg shadow p-6'>
            <div className='flex items-center gap-3 mb-4'>
              <Sprout className='w-5 h-5 text-primary-600' />
              <h2 className='font-semibold text-gray-900'>
                Latest Recommendations
              </h2>
            </div>
            {latestRec ? (
              <div>
                <p className='text-sm text-gray-500 mb-3'>
                  Generated on {format(new Date(latestRec.createdAt), 'PPP')}
                </p>
                <div className='space-y-2'>
                  {latestRec.topCrops
                    ?.slice(0, 3)
                    .map((crop: any, i: number) => (
                      <div
                        key={i}
                        className='flex items-center justify-between text-sm'
                      >
                        <span>
                          {crop.cropName} {crop.variety && `(${crop.variety})`}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-medium ${
                            crop.riskLevel === 'LOW'
                              ? 'bg-green-100 text-green-700'
                              : crop.riskLevel === 'MEDIUM'
                              ? 'bg-yellow-100 text-yellow-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {crop.riskLevel} Risk
                        </span>
                      </div>
                    ))}
                </div>
                <Link
                  to='/recommendations'
                  className='inline-block mt-4 text-primary-600 text-sm font-medium hover:underline'
                >
                  View All Recommendations →
                </Link>
              </div>
            ) : (
              <div>
                <p className='text-gray-500 text-sm mb-4'>
                  No recommendations yet. Generate your first seasonal plan!
                </p>
                <Link
                  to='/recommendations'
                  className='inline-block px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700'
                >
                  Generate Season Plan
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Investment Stats */}
      {investmentStats && investmentStats.totalReceived > 0 && (
        <div className='bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-6'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-3'>
              <div className='p-2 bg-green-100 rounded-lg'>
                <Wallet className='w-6 h-6 text-green-600' />
              </div>
              <div>
                <h3 className='font-semibold text-gray-900'>
                  Investment Funds
                </h3>
                <p className='text-sm text-gray-600'>
                  From {investmentStats.investmentCount} investor(s)
                </p>
              </div>
            </div>
            <div className='text-right'>
              <p className='text-2xl font-bold text-green-700'>
                ${investmentStats.remaining.toLocaleString()} USD
              </p>
              <p className='text-sm text-gray-500'>
                Available of ${investmentStats.totalReceived.toLocaleString()}{' '}
                USD
              </p>
            </div>
          </div>
          <div className='mt-4 flex items-center justify-between'>
            <div className='flex gap-6 text-sm'>
              <span className='text-gray-600'>
                Spent:{' '}
                <span className='font-medium text-gray-900'>
                  ${investmentStats.totalSpent.toLocaleString()} USD
                </span>
              </span>
            </div>
            <Link
              to='/investments'
              className='text-green-700 text-sm font-medium hover:underline'
            >
              Manage Investments →
            </Link>
          </div>
        </div>
      )}

      {/* Upcoming Tasks */}
      {upcomingTasks.length > 0 && (
        <div className='bg-white rounded-lg shadow p-6'>
          <div className='flex items-center justify-between mb-4'>
            <div className='flex items-center gap-3'>
              <ClipboardList className='w-5 h-5 text-primary-600' />
              <h2 className='font-semibold text-gray-900'>
                Upcoming Tasks (Next 7 Days)
              </h2>
            </div>
            <Link
              to='/tasks'
              className='text-primary-600 text-sm font-medium hover:underline'
            >
              View All →
            </Link>
          </div>
          <div className='space-y-3'>
            {upcomingTasks.slice(0, 5).map((task: any) => (
              <div
                key={task.id}
                className='flex items-center justify-between p-3 bg-gray-50 rounded-lg'
              >
                <div>
                  <p className='font-medium text-gray-900'>{task.taskName}</p>
                  <p className='text-sm text-gray-500'>{task.crop?.name}</p>
                </div>
                <div className='text-right'>
                  <p className='text-sm font-medium text-primary-600'>
                    {format(new Date(task.dueDate), 'MMM d')}
                  </p>
                  <p className='text-xs text-gray-500'>
                    Week {task.weekNumber}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className='grid md:grid-cols-4 gap-4'>
        <Link
          to='/recommendations'
          className='flex items-center gap-3 p-4 bg-white rounded-lg shadow hover:shadow-md transition-shadow'
        >
          <div className='p-2 bg-primary-100 rounded-lg'>
            <Sprout className='w-6 h-6 text-primary-600' />
          </div>
          <div>
            <p className='font-medium text-gray-900'>Recommendations</p>
            <p className='text-sm text-gray-500'>View crop suggestions</p>
          </div>
        </Link>
        <Link
          to='/tasks'
          className='flex items-center gap-3 p-4 bg-white rounded-lg shadow hover:shadow-md transition-shadow'
        >
          <div className='p-2 bg-blue-100 rounded-lg'>
            <ClipboardList className='w-6 h-6 text-blue-600' />
          </div>
          <div>
            <p className='font-medium text-gray-900'>Task Plans</p>
            <p className='text-sm text-gray-500'>Weekly farming tasks</p>
          </div>
        </Link>
        <Link
          to='/investments'
          className='flex items-center gap-3 p-4 bg-white rounded-lg shadow hover:shadow-md transition-shadow'
        >
          <div className='p-2 bg-green-100 rounded-lg'>
            <Wallet className='w-6 h-6 text-green-600' />
          </div>
          <div>
            <p className='font-medium text-gray-900'>Investments</p>
            <p className='text-sm text-gray-500'>Track fund usage</p>
          </div>
        </Link>
        <Link
          to='/notifications'
          className='flex items-center gap-3 p-4 bg-white rounded-lg shadow hover:shadow-md transition-shadow'
        >
          <div className='p-2 bg-orange-100 rounded-lg'>
            <Bell className='w-6 h-6 text-orange-600' />
          </div>
          <div>
            <p className='font-medium text-gray-900'>Notifications</p>
            <p className='text-sm text-gray-500'>Alerts & reminders</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
