import { useEffect, useState } from 'react';
import { investor } from '../../lib/api';
import {
  Loader2,
  MapPin,
  TrendingUp,
  Users,
  DollarSign,
  BarChart3,
  PieChart,
  Download,
  Wallet,
  Receipt,
  CheckCircle2,
  Clock,
  FileText,
  ChevronDown,
  ChevronUp,
  User,
} from 'lucide-react';

interface RegionReport {
  region: string;
  farmers: number;
  totalAllocated: number;
  totalDisbursed: number;
  totalExpenses: number;
  remaining: number;
  utilizationPercent: string | number;
  allocations: any[];
}

interface ExpenseBreakdown {
  category: string;
  amount: number;
  percent: string | number;
}

interface BudgetUtilization {
  id: string;
  planId: string;
  planTitle: string;
  season: string;
  farmerName: string;
  farmerRegion: string;
  planTotalBudget: number;
  myCommitment: number;
  sharePercent: number;
  status: string;
  disbursedAmount: number;
  spentAmount: number;
  remainingAmount: number;
  utilizationPercent: number;
  committedAt: string;
  items: Array<{
    category: string;
    description: string;
    amount: number;
  }>;
}

interface Summary {
  investments: {
    totalAllocated: number;
    totalDisbursed: number;
    totalExpenses: number;
    remaining: number;
    utilizationPercent: string | number;
  };
  farmers: {
    total: number;
    regions: number;
  };
  budgetPlans: {
    totalCommitted: number;
    pending: number;
    confirmed: number;
    disbursed: number;
  };
  budgetUtilization: BudgetUtilization[];
  allocations: {
    total: number;
    byStatus: {
      pending: number;
      approved: number;
      disbursed: number;
      completed: number;
    };
  };
}

const categoryIcons: Record<string, string> = {
  SEEDS: '🌱',
  FERTILIZER: '🧪',
  PESTICIDES: '🐛',
  LABOR: '👷',
  EQUIPMENT: '🔧',
  IRRIGATION: '💧',
  TRANSPORT: '🚚',
  OTHER: '📦',
};

const categoryColors: Record<string, string> = {
  SEEDS: 'bg-green-500',
  FERTILIZER: 'bg-purple-500',
  PESTICIDES: 'bg-red-500',
  LABOR: 'bg-amber-500',
  EQUIPMENT: 'bg-blue-500',
  IRRIGATION: 'bg-cyan-500',
  TRANSPORT: 'bg-orange-500',
  OTHER: 'bg-gray-500',
};

export default function InvestorReports() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    'overview' | 'regions' | 'expenses'
  >('overview');
  const [reports, setReports] = useState<RegionReport[]>([]);
  const [expenseBreakdown, setExpenseBreakdown] = useState<ExpenseBreakdown[]>(
    []
  );
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState('');
  const [expandedBudget, setExpandedBudget] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [regionRes, expenseRes, summaryRes] = await Promise.all([
        investor.reports.byRegion(),
        investor.reports.expenseBreakdown(),
        investor.reports.summary(),
      ]);
      setReports(regionRes.data.data || []);
      setExpenseBreakdown(expenseRes.data.data?.breakdown || []);
      setTotalExpenses(expenseRes.data.data?.totalExpenses || 0);
      setSummary(summaryRes.data.data || null);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Aggregate totals from regions
  const totals = reports.reduce(
    (acc, r) => ({
      farmers: acc.farmers + r.farmers,
      allocated: acc.allocated + r.totalAllocated,
      disbursed: acc.disbursed + r.totalDisbursed,
      expenses: acc.expenses + r.totalExpenses,
    }),
    { farmers: 0, allocated: 0, disbursed: 0, expenses: 0 }
  );

  const maxAllocated = Math.max(...reports.map((r) => r.totalAllocated), 1);
  const maxExpense = Math.max(...expenseBreakdown.map((e) => e.amount), 1);

  // Colors for regions
  const colors = [
    'bg-indigo-500',
    'bg-emerald-500',
    'bg-amber-500',
    'bg-rose-500',
    'bg-blue-500',
    'bg-purple-500',
    'bg-cyan-500',
    'bg-orange-500',
  ];

  const handleExport = () => {
    const headers = [
      'Region',
      'Farmers',
      'Total Allocated',
      'Disbursed',
      'Expenses',
      'Utilization %',
    ];
    const rows = reports.map((r) => [
      r.region,
      r.farmers,
      r.totalAllocated,
      r.totalDisbursed,
      r.totalExpenses,
      r.utilizationPercent,
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `investment-report-${
      new Date().toISOString().split('T')[0]
    }.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className='flex items-center justify-center h-64'>
        <Loader2 className='w-8 h-8 animate-spin text-indigo-600' />
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>
            Investment Reports
          </h1>
          <p className='text-gray-600 mt-1'>
            Comprehensive analytics of your investments
          </p>
        </div>
        <button
          onClick={handleExport}
          className='flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors'
        >
          <Download className='w-4 h-4' />
          Export CSV
        </button>
      </div>

      {error && (
        <div className='bg-red-50 text-red-700 p-3 rounded-lg text-sm'>
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className='flex gap-2 border-b border-gray-200'>
        {[
          { id: 'overview', label: 'Overview', icon: BarChart3 },
          { id: 'regions', label: 'By Region', icon: MapPin },
          { id: 'expenses', label: 'Expense Breakdown', icon: Receipt },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-3 border-b-2 font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <tab.icon className='w-4 h-4' />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && summary && (
        <div className='space-y-6'>
          {/* Summary Cards */}
          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
            <div className='bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl p-5 text-white'>
              <div className='flex items-center gap-3 mb-3'>
                <div className='p-2 bg-white/20 rounded-xl'>
                  <DollarSign className='w-5 h-5' />
                </div>
                <span className='text-indigo-100'>Total Invested</span>
              </div>
              <p className='text-3xl font-bold'>
                {formatCurrency(summary.investments.totalAllocated)}
              </p>
            </div>

            <div className='bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-5 text-white'>
              <div className='flex items-center gap-3 mb-3'>
                <div className='p-2 bg-white/20 rounded-xl'>
                  <TrendingUp className='w-5 h-5' />
                </div>
                <span className='text-emerald-100'>Disbursed</span>
              </div>
              <p className='text-3xl font-bold'>
                {formatCurrency(summary.investments.totalDisbursed)}
              </p>
            </div>

            <div className='bg-gradient-to-br from-rose-500 to-rose-600 rounded-2xl p-5 text-white'>
              <div className='flex items-center gap-3 mb-3'>
                <div className='p-2 bg-white/20 rounded-xl'>
                  <Receipt className='w-5 h-5' />
                </div>
                <span className='text-rose-100'>Farmer Expenses</span>
              </div>
              <p className='text-3xl font-bold'>
                {formatCurrency(summary.investments.totalExpenses)}
              </p>
            </div>

            <div className='bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl p-5 text-white'>
              <div className='flex items-center gap-3 mb-3'>
                <div className='p-2 bg-white/20 rounded-xl'>
                  <Users className='w-5 h-5' />
                </div>
                <span className='text-amber-100'>Farmers Funded</span>
              </div>
              <p className='text-3xl font-bold'>{summary.farmers.total}</p>
              <p className='text-sm text-amber-200 mt-1'>
                across {summary.farmers.regions} regions
              </p>
            </div>
          </div>

          {/* Budget Plans & Allocation Status */}
          <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
            {/* Budget Plans Card */}
            <div className='bg-white rounded-2xl p-6 border border-gray-100'>
              <h3 className='text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2'>
                <FileText className='w-5 h-5 text-indigo-600' />
                Budget Plan Commitments
              </h3>
              <div className='space-y-4'>
                <div className='flex items-center justify-between p-4 bg-amber-50 rounded-xl'>
                  <div className='flex items-center gap-3'>
                    <Clock className='w-5 h-5 text-amber-600' />
                    <span className='font-medium text-gray-900'>Pending</span>
                  </div>
                  <span className='text-lg font-bold text-amber-600'>
                    {summary.budgetPlans.pending}
                  </span>
                </div>
                <div className='flex items-center justify-between p-4 bg-blue-50 rounded-xl'>
                  <div className='flex items-center gap-3'>
                    <CheckCircle2 className='w-5 h-5 text-blue-600' />
                    <span className='font-medium text-gray-900'>Confirmed</span>
                  </div>
                  <span className='text-lg font-bold text-blue-600'>
                    {summary.budgetPlans.confirmed}
                  </span>
                </div>
                <div className='flex items-center justify-between p-4 bg-green-50 rounded-xl'>
                  <div className='flex items-center gap-3'>
                    <Wallet className='w-5 h-5 text-green-600' />
                    <span className='font-medium text-gray-900'>Disbursed</span>
                  </div>
                  <span className='text-lg font-bold text-green-600'>
                    {summary.budgetPlans.disbursed}
                  </span>
                </div>
                <div className='pt-4 border-t border-gray-100'>
                  <div className='flex items-center justify-between'>
                    <span className='text-gray-600'>Total Committed</span>
                    <span className='text-xl font-bold text-gray-900'>
                      {formatCurrency(summary.budgetPlans.totalCommitted)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Utilization Card */}
            <div className='bg-white rounded-2xl p-6 border border-gray-100'>
              <h3 className='text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2'>
                <PieChart className='w-5 h-5 text-indigo-600' />
                Overall Fund Utilization
              </h3>
              <div className='flex items-center justify-center py-4'>
                <div className='relative'>
                  <svg className='w-32 h-32' viewBox='0 0 100 100'>
                    <circle
                      cx='50'
                      cy='50'
                      r='40'
                      fill='none'
                      stroke='#e5e7eb'
                      strokeWidth='12'
                    />
                    <circle
                      cx='50'
                      cy='50'
                      r='40'
                      fill='none'
                      stroke='#10b981'
                      strokeWidth='12'
                      strokeLinecap='round'
                      strokeDasharray={`${
                        Number(summary.investments.utilizationPercent) * 2.51
                      } 251`}
                      transform='rotate(-90 50 50)'
                    />
                  </svg>
                  <div className='absolute inset-0 flex flex-col items-center justify-center'>
                    <span className='text-2xl font-bold text-gray-900'>
                      {summary.investments.utilizationPercent}%
                    </span>
                    <span className='text-xs text-gray-500'>utilized</span>
                  </div>
                </div>
              </div>
              <div className='grid grid-cols-2 gap-3 mt-2'>
                <div className='text-center p-2 bg-gray-50 rounded-lg'>
                  <p className='text-xs text-gray-500'>Remaining</p>
                  <p className='text-sm font-bold text-gray-900'>
                    {formatCurrency(summary.investments.remaining)}
                  </p>
                </div>
                <div className='text-center p-2 bg-gray-50 rounded-lg'>
                  <p className='text-xs text-gray-500'>Allocations</p>
                  <p className='text-sm font-bold text-gray-900'>
                    {summary.allocations.total}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Budget Utilization */}
          <div className='bg-white rounded-2xl p-6 border border-gray-100'>
            <h3 className='text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2'>
              <Wallet className='w-5 h-5 text-indigo-600' />
              Fund Utilization by Budget Plan
            </h3>

            {!summary.budgetUtilization ||
            summary.budgetUtilization.length === 0 ? (
              <div className='text-center py-8 text-gray-500'>
                <FileText className='w-10 h-10 mx-auto mb-2 opacity-50' />
                <p>No budget plan commitments yet</p>
              </div>
            ) : (
              <div className='space-y-4'>
                {summary.budgetUtilization.map((budget) => {
                  const isExpanded = expandedBudget === budget.id;
                  const statusColor =
                    budget.status === 'DISBURSED'
                      ? 'bg-green-100 text-green-700'
                      : budget.status === 'CONFIRMED'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-amber-100 text-amber-700';

                  return (
                    <div
                      key={budget.id}
                      className='border border-gray-200 rounded-xl overflow-hidden'
                    >
                      {/* Budget Header */}
                      <div
                        className='p-4 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors'
                        onClick={() =>
                          setExpandedBudget(isExpanded ? null : budget.id)
                        }
                      >
                        <div className='flex items-center justify-between'>
                          <div className='flex items-center gap-3'>
                            <div className='p-2 bg-white rounded-lg shadow-sm'>
                              <FileText className='w-5 h-5 text-indigo-600' />
                            </div>
                            <div>
                              <h4 className='font-semibold text-gray-900'>
                                {budget.planTitle}
                              </h4>
                              <div className='flex items-center gap-2 text-sm text-gray-500'>
                                <User className='w-3 h-3' />
                                <span>{budget.farmerName}</span>
                                <span>•</span>
                                <MapPin className='w-3 h-3' />
                                <span>{budget.farmerRegion}</span>
                                <span>•</span>
                                <span>{budget.season}</span>
                              </div>
                            </div>
                          </div>
                          <div className='flex items-center gap-3'>
                            <span
                              className={`px-2 py-1 text-xs font-medium rounded-full ${statusColor}`}
                            >
                              {budget.status}
                            </span>
                            {isExpanded ? (
                              <ChevronUp className='w-5 h-5 text-gray-400' />
                            ) : (
                              <ChevronDown className='w-5 h-5 text-gray-400' />
                            )}
                          </div>
                        </div>

                        {/* Summary Stats */}
                        <div className='grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4'>
                          <div className='bg-white rounded-lg p-2 text-center'>
                            <p className='text-xs text-gray-500'>Plan Budget</p>
                            <p className='text-sm font-bold text-gray-900'>
                              {formatCurrency(budget.planTotalBudget)}
                            </p>
                          </div>
                          <div className='bg-white rounded-lg p-2 text-center'>
                            <p className='text-xs text-gray-500'>
                              My Share ({budget.sharePercent}%)
                            </p>
                            <p className='text-sm font-bold text-indigo-600'>
                              {formatCurrency(budget.myCommitment)}
                            </p>
                          </div>
                          <div className='bg-white rounded-lg p-2 text-center'>
                            <p className='text-xs text-gray-500'>Disbursed</p>
                            <p className='text-sm font-bold text-emerald-600'>
                              {formatCurrency(budget.disbursedAmount)}
                            </p>
                          </div>
                          <div className='bg-white rounded-lg p-2 text-center'>
                            <p className='text-xs text-gray-500'>Spent</p>
                            <p className='text-sm font-bold text-rose-600'>
                              {formatCurrency(budget.spentAmount)}
                            </p>
                          </div>
                          <div className='bg-white rounded-lg p-2 text-center'>
                            <p className='text-xs text-gray-500'>Remaining</p>
                            <p
                              className={`text-sm font-bold ${
                                budget.remainingAmount >= 0
                                  ? 'text-green-600'
                                  : 'text-red-600'
                              }`}
                            >
                              {formatCurrency(budget.remainingAmount)}
                            </p>
                          </div>
                        </div>

                        {/* Utilization Progress Bar */}
                        {budget.disbursedAmount > 0 && (
                          <div className='mt-3'>
                            <div className='flex items-center justify-between text-xs text-gray-500 mb-1'>
                              <span>Utilization</span>
                              <span>{budget.utilizationPercent}% spent</span>
                            </div>
                            <div className='h-2 bg-gray-200 rounded-full overflow-hidden'>
                              <div
                                className={`h-full rounded-full ${
                                  budget.utilizationPercent > 100
                                    ? 'bg-red-500'
                                    : budget.utilizationPercent > 75
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                                }`}
                                style={{
                                  width: `${Math.min(
                                    budget.utilizationPercent,
                                    100
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Expanded Budget Items */}
                      {isExpanded && budget.items.length > 0 && (
                        <div className='p-4 border-t border-gray-200 bg-white'>
                          <h5 className='font-medium text-gray-700 mb-3'>
                            Budget Items
                          </h5>
                          <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
                            {budget.items.map((item, idx) => {
                              const icon = categoryIcons[item.category] || '📦';
                              return (
                                <div
                                  key={idx}
                                  className='flex items-center justify-between p-2 bg-gray-50 rounded-lg'
                                >
                                  <div className='flex items-center gap-2'>
                                    <span>{icon}</span>
                                    <span className='text-sm text-gray-700'>
                                      {item.description}
                                    </span>
                                  </div>
                                  <span className='text-sm font-medium text-gray-900'>
                                    {formatCurrency(item.amount)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Regions Tab */}
      {activeTab === 'regions' && (
        <div className='space-y-6'>
          {/* Summary Cards */}
          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
            <div className='bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl p-5 text-white'>
              <div className='flex items-center gap-3 mb-3'>
                <div className='p-2 bg-white/20 rounded-xl'>
                  <DollarSign className='w-5 h-5' />
                </div>
                <span className='text-indigo-100'>Total Allocated</span>
              </div>
              <p className='text-3xl font-bold'>
                {formatCurrency(totals.allocated)}
              </p>
            </div>

            <div className='bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-5 text-white'>
              <div className='flex items-center gap-3 mb-3'>
                <div className='p-2 bg-white/20 rounded-xl'>
                  <TrendingUp className='w-5 h-5' />
                </div>
                <span className='text-emerald-100'>Disbursed</span>
              </div>
              <p className='text-3xl font-bold'>
                {formatCurrency(totals.disbursed)}
              </p>
            </div>

            <div className='bg-gradient-to-br from-rose-500 to-rose-600 rounded-2xl p-5 text-white'>
              <div className='flex items-center gap-3 mb-3'>
                <div className='p-2 bg-white/20 rounded-xl'>
                  <BarChart3 className='w-5 h-5' />
                </div>
                <span className='text-rose-100'>Total Expenses</span>
              </div>
              <p className='text-3xl font-bold'>
                {formatCurrency(totals.expenses)}
              </p>
            </div>

            <div className='bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl p-5 text-white'>
              <div className='flex items-center gap-3 mb-3'>
                <div className='p-2 bg-white/20 rounded-xl'>
                  <Users className='w-5 h-5' />
                </div>
                <span className='text-amber-100'>Farmers Funded</span>
              </div>
              <p className='text-3xl font-bold'>{totals.farmers}</p>
            </div>
          </div>

          {/* Regional Breakdown */}
          <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
            {/* Bar Chart */}
            <div className='bg-white rounded-2xl p-6 border border-gray-100'>
              <h3 className='text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2'>
                <BarChart3 className='w-5 h-5 text-indigo-600' />
                Allocation by Region
              </h3>
              <div className='space-y-4'>
                {reports.map((region, idx) => (
                  <div key={region.region}>
                    <div className='flex items-center justify-between mb-1'>
                      <span className='text-sm font-medium text-gray-700'>
                        {region.region}
                      </span>
                      <span className='text-sm text-gray-500'>
                        {formatCurrency(region.totalAllocated)}
                      </span>
                    </div>
                    <div className='h-4 bg-gray-100 rounded-full overflow-hidden'>
                      <div
                        className={`h-full ${
                          colors[idx % colors.length]
                        } rounded-full transition-all duration-500`}
                        style={{
                          width: `${
                            (region.totalAllocated / maxAllocated) * 100
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
                {reports.length === 0 && (
                  <p className='text-gray-500 text-center py-4'>
                    No regional data
                  </p>
                )}
              </div>
            </div>

            {/* Distribution */}
            <div className='bg-white rounded-2xl p-6 border border-gray-100'>
              <h3 className='text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2'>
                <PieChart className='w-5 h-5 text-indigo-600' />
                Distribution Overview
              </h3>
              <div className='grid grid-cols-2 gap-4'>
                {reports.map((region, idx) => {
                  const percent =
                    totals.allocated > 0
                      ? (
                          (region.totalAllocated / totals.allocated) *
                          100
                        ).toFixed(1)
                      : 0;
                  return (
                    <div
                      key={region.region}
                      className='bg-gray-50 rounded-xl p-4 flex items-center gap-3'
                    >
                      <div
                        className={`w-4 h-4 rounded-full ${
                          colors[idx % colors.length]
                        }`}
                      />
                      <div>
                        <p className='font-medium text-gray-900'>
                          {region.region}
                        </p>
                        <p className='text-sm text-gray-500'>
                          {percent}% of total
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Detailed Table */}
          <div className='bg-white rounded-2xl border border-gray-100 overflow-hidden'>
            <div className='p-5 border-b'>
              <h3 className='text-lg font-semibold text-gray-900'>
                Detailed Regional Data
              </h3>
            </div>
            <div className='overflow-x-auto'>
              <table className='w-full'>
                <thead className='bg-gray-50'>
                  <tr>
                    <th className='px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase'>
                      Region
                    </th>
                    <th className='px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase'>
                      Farmers
                    </th>
                    <th className='px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase'>
                      Allocated
                    </th>
                    <th className='px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase'>
                      Disbursed
                    </th>
                    <th className='px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase'>
                      Expenses
                    </th>
                    <th className='px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase'>
                      Utilization
                    </th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-gray-100'>
                  {reports.map((region, idx) => (
                    <tr key={region.region} className='hover:bg-gray-50'>
                      <td className='px-5 py-4'>
                        <div className='flex items-center gap-3'>
                          <div
                            className={`w-3 h-3 rounded-full ${
                              colors[idx % colors.length]
                            }`}
                          />
                          <div className='flex items-center gap-2'>
                            <MapPin className='w-4 h-4 text-gray-400' />
                            <span className='font-medium text-gray-900'>
                              {region.region}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className='px-5 py-4 text-right text-gray-900 font-medium'>
                        {region.farmers}
                      </td>
                      <td className='px-5 py-4 text-right text-gray-900 font-medium'>
                        {formatCurrency(region.totalAllocated)}
                      </td>
                      <td className='px-5 py-4 text-right text-emerald-600 font-medium'>
                        {formatCurrency(region.totalDisbursed)}
                      </td>
                      <td className='px-5 py-4 text-right text-rose-600 font-medium'>
                        {formatCurrency(region.totalExpenses)}
                      </td>
                      <td className='px-5 py-4 text-right'>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            Number(region.utilizationPercent) >= 70
                              ? 'bg-emerald-100 text-emerald-700'
                              : Number(region.utilizationPercent) >= 30
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {region.utilizationPercent}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                {reports.length > 0 && (
                  <tfoot className='bg-gray-50 font-semibold'>
                    <tr>
                      <td className='px-5 py-4 text-gray-900'>Total</td>
                      <td className='px-5 py-4 text-right text-gray-900'>
                        {totals.farmers}
                      </td>
                      <td className='px-5 py-4 text-right text-gray-900'>
                        {formatCurrency(totals.allocated)}
                      </td>
                      <td className='px-5 py-4 text-right text-emerald-600'>
                        {formatCurrency(totals.disbursed)}
                      </td>
                      <td className='px-5 py-4 text-right text-rose-600'>
                        {formatCurrency(totals.expenses)}
                      </td>
                      <td className='px-5 py-4 text-right'>
                        <span className='px-2 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-700'>
                          {totals.disbursed > 0
                            ? (
                                (totals.expenses / totals.disbursed) *
                                100
                              ).toFixed(1)
                            : 0}
                          %
                        </span>
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Expenses Tab */}
      {activeTab === 'expenses' && (
        <div className='space-y-6'>
          {/* Total Expenses Card */}
          <div className='bg-gradient-to-br from-rose-500 to-rose-600 rounded-2xl p-6 text-white'>
            <div className='flex items-center justify-between'>
              <div>
                <p className='text-rose-100'>Total Farmer Expenses</p>
                <p className='text-4xl font-bold mt-2'>
                  {formatCurrency(totalExpenses)}
                </p>
              </div>
              <div className='p-4 bg-white/20 rounded-2xl'>
                <Receipt className='w-8 h-8' />
              </div>
            </div>
          </div>

          {/* Expense Breakdown */}
          <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
            {/* Bar Chart */}
            <div className='bg-white rounded-2xl p-6 border border-gray-100'>
              <h3 className='text-lg font-semibold text-gray-900 mb-4'>
                Expenses by Category
              </h3>
              <div className='space-y-4'>
                {expenseBreakdown.map((item) => (
                  <div key={item.category}>
                    <div className='flex items-center justify-between mb-1'>
                      <span className='text-sm font-medium text-gray-700 flex items-center gap-2'>
                        <span>{categoryIcons[item.category] || '📦'}</span>
                        {item.category}
                      </span>
                      <span className='text-sm text-gray-500'>
                        {formatCurrency(item.amount)}
                      </span>
                    </div>
                    <div className='h-4 bg-gray-100 rounded-full overflow-hidden'>
                      <div
                        className={`h-full ${
                          categoryColors[item.category] || 'bg-gray-500'
                        } rounded-full transition-all duration-500`}
                        style={{
                          width: `${(item.amount / maxExpense) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
                {expenseBreakdown.length === 0 && (
                  <p className='text-gray-500 text-center py-8'>
                    No expenses recorded yet
                  </p>
                )}
              </div>
            </div>

            {/* Category Cards */}
            <div className='bg-white rounded-2xl p-6 border border-gray-100'>
              <h3 className='text-lg font-semibold text-gray-900 mb-4'>
                Category Distribution
              </h3>
              <div className='grid grid-cols-2 gap-3'>
                {expenseBreakdown.map((item) => (
                  <div
                    key={item.category}
                    className='p-4 bg-gray-50 rounded-xl flex items-center gap-3'
                  >
                    <div className='w-10 h-10 rounded-lg flex items-center justify-center text-xl bg-gray-200'>
                      {categoryIcons[item.category] || '📦'}
                    </div>
                    <div>
                      <p className='text-sm text-gray-500'>{item.category}</p>
                      <p className='font-bold text-gray-900'>{item.percent}%</p>
                    </div>
                  </div>
                ))}
              </div>
              {expenseBreakdown.length === 0 && (
                <p className='text-gray-500 text-center py-8'>
                  No expense data
                </p>
              )}
            </div>
          </div>

          {/* Expense Table */}
          {expenseBreakdown.length > 0 && (
            <div className='bg-white rounded-2xl border border-gray-100 overflow-hidden'>
              <div className='p-5 border-b'>
                <h3 className='text-lg font-semibold text-gray-900'>
                  Expense Summary Table
                </h3>
              </div>
              <div className='overflow-x-auto'>
                <table className='w-full'>
                  <thead className='bg-gray-50'>
                    <tr>
                      <th className='px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase'>
                        Category
                      </th>
                      <th className='px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase'>
                        Amount
                      </th>
                      <th className='px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase'>
                        Percentage
                      </th>
                    </tr>
                  </thead>
                  <tbody className='divide-y divide-gray-100'>
                    {expenseBreakdown.map((item) => (
                      <tr key={item.category} className='hover:bg-gray-50'>
                        <td className='px-5 py-4'>
                          <div className='flex items-center gap-3'>
                            <span className='text-xl'>
                              {categoryIcons[item.category] || '📦'}
                            </span>
                            <span className='font-medium text-gray-900'>
                              {item.category}
                            </span>
                          </div>
                        </td>
                        <td className='px-5 py-4 text-right text-gray-900 font-medium'>
                          {formatCurrency(item.amount)}
                        </td>
                        <td className='px-5 py-4 text-right'>
                          <span className='px-2 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-700'>
                            {item.percent}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className='bg-gray-50 font-semibold'>
                    <tr>
                      <td className='px-5 py-4 text-gray-900'>Total</td>
                      <td className='px-5 py-4 text-right text-gray-900'>
                        {formatCurrency(totalExpenses)}
                      </td>
                      <td className='px-5 py-4 text-right'>
                        <span className='px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700'>
                          100%
                        </span>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {reports.length === 0 && activeTab !== 'overview' && (
        <div className='text-center py-12'>
          <BarChart3 className='w-12 h-12 text-gray-300 mx-auto mb-3' />
          <p className='text-gray-500'>No investment data available</p>
          <p className='text-sm text-gray-400 mt-1'>
            Start by allocating funds to farmers
          </p>
        </div>
      )}
    </div>
  );
}
