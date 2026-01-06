import { useEffect, useState } from 'react';
import { investor } from '../../lib/api';
import {
  Loader2,
  DollarSign,
  Users,
  TrendingUp,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  PieChart,
} from 'lucide-react';

interface DashboardData {
  totalInvested: number;
  totalAllocated: number;
  totalDisbursed: number;
  totalExpenses: number;
  remainingFunds: number;
  farmersFunded: number;
  allocationsByStatus: {
    pending: number;
    approved: number;
    disbursed: number;
    completed: number;
  };
  expensesByCategory: Record<string, number>;
  recentExpenses: any[];
}

export default function InvestorDashboard() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const res = await investor.dashboard();
      setData(res.data.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const categoryColors: Record<string, string> = {
    SEEDS: 'bg-emerald-500',
    FERTILIZER: 'bg-blue-500',
    PESTICIDES: 'bg-amber-500',
    LABOR: 'bg-purple-500',
    EQUIPMENT: 'bg-rose-500',
    IRRIGATION: 'bg-cyan-500',
    TRANSPORT: 'bg-orange-500',
    OTHER: 'bg-gray-500',
  };

  if (loading) {
    return (
      <div className='flex items-center justify-center h-64'>
        <Loader2 className='w-8 h-8 animate-spin text-indigo-600' />
      </div>
    );
  }

  if (error) {
    return <div className='bg-red-50 text-red-700 p-4 rounded-xl'>{error}</div>;
  }

  if (!data) {
    return (
      <div className='text-center py-12'>
        <p className='text-gray-500'>
          No data available. Set up your investor profile first.
        </p>
      </div>
    );
  }

  const utilizationRate =
    data.totalDisbursed > 0
      ? ((data.totalExpenses / data.totalDisbursed) * 100).toFixed(1)
      : '0';

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div>
        <h1 className='text-2xl font-bold text-gray-900'>
          Investment Dashboard
        </h1>
        <p className='text-gray-600 mt-1'>
          Track your agricultural investments in real-time
        </p>
      </div>

      {/* Main Stats */}
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6'>
        <div className='bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl p-6 text-white'>
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-indigo-100 text-sm'>Total Invested</p>
              <p className='text-3xl font-bold mt-1'>
                {formatCurrency(data.totalInvested)}
              </p>
            </div>
            <div className='p-3 bg-white/20 rounded-xl'>
              <DollarSign className='w-6 h-6' />
            </div>
          </div>
          <div className='mt-4 flex items-center gap-1 text-indigo-100 text-sm'>
            <TrendingUp className='w-4 h-4' />
            <span>Your total investment commitment</span>
          </div>
        </div>

        <div className='bg-white rounded-2xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-gray-500 text-sm'>Disbursed to Farmers</p>
              <p className='text-3xl font-bold text-gray-900 mt-1'>
                {formatCurrency(data.totalDisbursed)}
              </p>
            </div>
            <div className='p-3 bg-emerald-100 rounded-xl'>
              <ArrowUpRight className='w-6 h-6 text-emerald-600' />
            </div>
          </div>
          <div className='mt-4'>
            <div className='flex items-center justify-between text-sm mb-1'>
              <span className='text-gray-500'>of allocated</span>
              <span className='font-medium'>
                {(
                  (data.totalDisbursed / (data.totalAllocated || 1)) *
                  100
                ).toFixed(0)}
                %
              </span>
            </div>
            <div className='h-2 bg-gray-100 rounded-full overflow-hidden'>
              <div
                className='h-full bg-emerald-500 rounded-full transition-all'
                style={{
                  width: `${
                    (data.totalDisbursed / (data.totalAllocated || 1)) * 100
                  }%`,
                }}
              />
            </div>
          </div>
        </div>

        <div className='bg-white rounded-2xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-gray-500 text-sm'>Total Expenses</p>
              <p className='text-3xl font-bold text-gray-900 mt-1'>
                {formatCurrency(data.totalExpenses)}
              </p>
            </div>
            <div className='p-3 bg-amber-100 rounded-xl'>
              <ArrowDownRight className='w-6 h-6 text-amber-600' />
            </div>
          </div>
          <div className='mt-4 flex items-center gap-2 text-sm'>
            <span className='text-gray-500'>Utilization rate:</span>
            <span
              className={`font-semibold ${
                parseFloat(utilizationRate) > 80
                  ? 'text-amber-600'
                  : 'text-emerald-600'
              }`}
            >
              {utilizationRate}%
            </span>
          </div>
        </div>

        <div className='bg-white rounded-2xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-gray-500 text-sm'>Farmers Funded</p>
              <p className='text-3xl font-bold text-gray-900 mt-1'>
                {data.farmersFunded}
              </p>
            </div>
            <div className='p-3 bg-blue-100 rounded-xl'>
              <Users className='w-6 h-6 text-blue-600' />
            </div>
          </div>
          <div className='mt-4 text-sm text-gray-500'>
            Active farming partnerships
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
        {/* Allocation Status */}
        <div className='bg-white rounded-2xl p-6 shadow-sm border border-gray-100'>
          <h3 className='font-semibold text-gray-900 mb-4 flex items-center gap-2'>
            <Wallet className='w-5 h-5 text-indigo-600' />
            Allocation Status
          </h3>
          <div className='grid grid-cols-2 gap-4'>
            {[
              {
                label: 'Pending',
                value: data.allocationsByStatus.pending,
                color: 'bg-gray-400',
              },
              {
                label: 'Approved',
                value: data.allocationsByStatus.approved,
                color: 'bg-blue-500',
              },
              {
                label: 'Disbursed',
                value: data.allocationsByStatus.disbursed,
                color: 'bg-emerald-500',
              },
              {
                label: 'Completed',
                value: data.allocationsByStatus.completed,
                color: 'bg-indigo-500',
              },
            ].map((item) => (
              <div key={item.label} className='bg-gray-50 rounded-xl p-4'>
                <div className='flex items-center gap-2 mb-2'>
                  <div className={`w-3 h-3 rounded-full ${item.color}`} />
                  <span className='text-sm text-gray-600'>{item.label}</span>
                </div>
                <p className='text-2xl font-bold text-gray-900'>{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Expenses by Category */}
        <div className='bg-white rounded-2xl p-6 shadow-sm border border-gray-100'>
          <h3 className='font-semibold text-gray-900 mb-4 flex items-center gap-2'>
            <PieChart className='w-5 h-5 text-indigo-600' />
            Expenses by Category
          </h3>
          {Object.keys(data.expensesByCategory).length === 0 ? (
            <div className='text-center py-8 text-gray-500'>
              No expenses recorded yet
            </div>
          ) : (
            <div className='space-y-3'>
              {Object.entries(data.expensesByCategory)
                .sort(([, a], [, b]) => b - a)
                .map(([category, amount]) => {
                  const total = Object.values(data.expensesByCategory).reduce(
                    (s, v) => s + v,
                    0
                  );
                  const percentage = ((amount / total) * 100).toFixed(1);
                  return (
                    <div key={category}>
                      <div className='flex items-center justify-between text-sm mb-1'>
                        <div className='flex items-center gap-2'>
                          <div
                            className={`w-3 h-3 rounded-full ${
                              categoryColors[category] || 'bg-gray-400'
                            }`}
                          />
                          <span className='text-gray-700'>{category}</span>
                        </div>
                        <span className='font-medium'>
                          {formatCurrency(amount)}
                        </span>
                      </div>
                      <div className='h-2 bg-gray-100 rounded-full overflow-hidden'>
                        <div
                          className={`h-full rounded-full transition-all ${
                            categoryColors[category] || 'bg-gray-400'
                          }`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Expenses */}
      <div className='bg-white rounded-2xl p-6 shadow-sm border border-gray-100'>
        <h3 className='font-semibold text-gray-900 mb-4'>Recent Expenses</h3>
        {data.recentExpenses.length === 0 ? (
          <div className='text-center py-8 text-gray-500'>
            No expenses recorded yet
          </div>
        ) : (
          <div className='overflow-x-auto'>
            <table className='w-full'>
              <thead>
                <tr className='text-left text-sm text-gray-500 border-b'>
                  <th className='pb-3 font-medium'>Date</th>
                  <th className='pb-3 font-medium'>Farmer</th>
                  <th className='pb-3 font-medium'>Category</th>
                  <th className='pb-3 font-medium'>Description</th>
                  <th className='pb-3 font-medium text-right'>Amount</th>
                </tr>
              </thead>
              <tbody className='divide-y'>
                {data.recentExpenses.map((expense: any) => (
                  <tr key={expense.id} className='hover:bg-gray-50'>
                    <td className='py-3 text-sm'>
                      {new Date(expense.expenseDate).toLocaleDateString()}
                    </td>
                    <td className='py-3 text-sm'>
                      {expense.allocation?.farmer?.user?.email || 'Unknown'}
                    </td>
                    <td className='py-3'>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium ${
                          categoryColors[expense.category]
                            ?.replace('bg-', 'bg-opacity-20 text-')
                            .replace('-500', '-700') ||
                          'bg-gray-100 text-gray-700'
                        }`}
                      >
                        <div
                          className={`w-2 h-2 rounded-full ${
                            categoryColors[expense.category] || 'bg-gray-400'
                          }`}
                        />
                        {expense.category}
                      </span>
                    </td>
                    <td className='py-3 text-sm text-gray-600'>
                      {expense.description}
                    </td>
                    <td className='py-3 text-sm font-medium text-right'>
                      {formatCurrency(expense.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
