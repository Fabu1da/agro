import { useEffect, useState } from 'react';
import { notifications } from '../../lib/api';
import { Loader2, Bell, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

export default function Notifications() {
  const [loading, setLoading] = useState(true);
  const [notificationList, setNotificationList] = useState<any[]>([]);
  const [filter, setFilter] = useState<'all' | 'queued' | 'sent'>('all');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const res = await notifications.list();
      setNotificationList(res?.data?.data || []);
    } catch (err) {
      console.error('Failed to load notifications', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkSent = async (id: string) => {
    try {
      await notifications.markSent(id);
      loadData();
    } catch (err) {
      console.error('Failed to mark as sent', err);
    }
  };

  const filteredNotifications = notificationList.filter((n: any) => {
    if (filter === 'queued') return n.status === 'QUEUED';
    if (filter === 'sent') return n.status === 'SENT';
    return true;
  });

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
        <h1 className='text-2xl font-bold text-gray-900'>Notifications</h1>
        <p className='text-gray-600 mt-1'>Alerts and reminders for your farm</p>
      </div>

      {/* Filters */}
      <div className='flex gap-2'>
        {(['all', 'queued', 'sent'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === f
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {filteredNotifications.length === 0 ? (
        <div className='bg-gray-50 rounded-lg p-8 text-center'>
          <Bell className='w-12 h-12 text-gray-400 mx-auto mb-4' />
          <h3 className='font-medium text-gray-900'>No Notifications</h3>
          <p className='text-gray-600 mt-2'>
            You'll receive reminders for your farming tasks here.
          </p>
        </div>
      ) : (
        <div className='bg-white rounded-lg shadow divide-y'>
          {filteredNotifications.map((notification: any) => (
            <div key={notification.id} className='p-4'>
              <div className='flex items-start gap-4'>
                <div
                  className={`p-2 rounded-full ${
                    notification.status === 'SENT'
                      ? 'bg-green-100'
                      : notification.status === 'FAILED'
                      ? 'bg-red-100'
                      : notification.type === 'FUND_DISBURSED'
                      ? 'bg-blue-100'
                      : notification.type === 'EXPENSE_RECORDED'
                      ? 'bg-purple-100'
                      : 'bg-yellow-100'
                  }`}
                >
                  {notification.status === 'SENT' ? (
                    <CheckCircle className='w-5 h-5 text-green-600' />
                  ) : notification.status === 'FAILED' ? (
                    <AlertCircle className='w-5 h-5 text-red-600' />
                  ) : (
                    <Clock className='w-5 h-5 text-yellow-600' />
                  )}
                </div>
                <div className='flex-1'>
                  {notification.title && (
                    <h4 className='font-medium text-gray-900 mb-1'>
                      {notification.title}
                    </h4>
                  )}
                  <p className='text-gray-700'>{notification.message}</p>
                  <div className='flex items-center gap-4 mt-2 text-sm text-gray-500'>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium ${
                        notification.type === 'FUND_DISBURSED'
                          ? 'bg-green-100 text-green-700'
                          : notification.type === 'EXPENSE_RECORDED'
                          ? 'bg-purple-100 text-purple-700'
                          : notification.channel === 'SMS'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {notification.type === 'FUND_DISBURSED'
                        ? '💰 Investment'
                        : notification.type === 'EXPENSE_RECORDED'
                        ? '📝 Expense'
                        : notification.channel}
                    </span>
                    <span>
                      {format(
                        new Date(notification.scheduledFor),
                        'MMM d, yyyy'
                      )}
                    </span>
                    {notification.readAt && (
                      <span className='text-green-600'>✓ Read</span>
                    )}
                  </div>
                </div>
                {notification.status === 'QUEUED' && !notification.readAt && (
                  <button
                    onClick={() => handleMarkSent(notification.id)}
                    className='px-3 py-1 text-sm bg-primary-100 text-primary-700 rounded-lg hover:bg-primary-200'
                  >
                    Mark Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
