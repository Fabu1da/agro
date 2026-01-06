import { useEffect, useState } from 'react';
import { budgetPlans } from '../../lib/api';
import {
  Loader2,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Target,
  AlertTriangle,
  CheckCircle,
  BarChart3,
  PieChart,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  ChevronDown,
  ChevronUp,
  Wallet,
  FileText,
} from 'lucide-react';
import { format } from 'date-fns';

interface CategoryBreakdown {
  category: string;
  planned: number;
  actual: number;
  variance: number;
  percentUsed: number;
  status: 'over' | 'on-track' | 'under';
}

interface Expense {
  id: string;
  category: string;
  description: string;
  amount: number;
  expenseDate: string;
  allocationPurpose?: string;
}

interface MonthlyTrend {
  month: string;
  amount: number;
}

interface BudgetItem {
  id: string;
  category: string;
  description: string;
  quantity: number;
  amount: number;
  totalCost: number;
}

interface BudgetPlanDetail {
  id: string;
  title: string;
  season: string;
  totalAmount: number;
  status: string;
  totalCommitted: number;
  totalDisbursed: number;
  totalSpent: number;
  fundingPercent: number;
  spendingPercent: number;
  items: BudgetItem[];
}

interface ProgressData {
  summary: {
    totalPlanned: number;
    totalActual: number;
    totalVariance: number;
    overallPercentUsed: number;
    totalFunded: number;
    totalReceived: number;
    budgetPlansCount: number;
    allocationsCount: number;
  };
  categoryBreakdown: CategoryBreakdown[];
  recentExpenses: Expense[];
  monthlyTrend: MonthlyTrend[];
  budgetPlans: BudgetPlanDetail[];
}

const categoryConfig: Record<
  string,
  { label: string; icon: string; color: string }
> = {
  SEEDS: { label: 'Seeds', icon: '🌱', color: 'bg-green-500' },
  FERTILIZER: { label: 'Fertilizer', icon: '🧪', color: 'bg-purple-500' },
  PESTICIDES: { label: 'Pesticides', icon: '🐛', color: 'bg-red-500' },
  LABOR: { label: 'Labor', icon: '👷', color: 'bg-blue-500' },
  EQUIPMENT: { label: 'Equipment', icon: '🔧', color: 'bg-gray-500' },
  IRRIGATION: { label: 'Irrigation', icon: '💧', color: 'bg-cyan-500' },
  TRANSPORT: { label: 'Transport', icon: '🚚', color: 'bg-amber-500' },
  OTHER: { label: 'Other', icon: '📦', color: 'bg-slate-500' },
};

export default function ProgressTracking() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ProgressData | null>(null);
  const [error, setError] = useState('');
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const res = await budgetPlans.getProgressTracking();
      setData(res.data.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load progress data');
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

  if (error) {
    return (
      <div className='bg-red-50 text-red-700 p-6 rounded-xl'>
        <AlertTriangle className='w-6 h-6 mb-2' />
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className='bg-gray-50 rounded-lg p-8 text-center'>
        <BarChart3 className='w-12 h-12 text-gray-400 mx-auto mb-4' />
        <h3 className='font-medium text-gray-900'>No Progress Data</h3>
        <p className='text-gray-600 mt-2'>
          Create budget plans and record expenses to see your progress tracking.
        </p>
      </div>
    );
  }

  const { summary, categoryBreakdown, recentExpenses, monthlyTrend } = data;

  // Calculate max for chart scaling
  const maxCategoryValue = Math.max(
    ...categoryBreakdown.flatMap((c) => [c.planned, c.actual]),
    1
  );

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div>
        <h1 className='text-2xl font-bold text-gray-900'>Progress Tracking</h1>
        <p className='text-gray-600 mt-1'>
          Visual comparison of planned vs actual spending
        </p>
      </div>

      {/* Summary Cards */}
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4'>
        <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-sm text-gray-600'>Total Planned</p>
              <p className='text-2xl font-bold text-gray-900'>
                ${summary.totalPlanned.toLocaleString()}
              </p>
            </div>
            <div className='w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center'>
              <Target className='w-6 h-6 text-blue-600' />
            </div>
          </div>
          <p className='text-xs text-gray-500 mt-2'>
            {summary.budgetPlansCount} budget plan
            {summary.budgetPlansCount !== 1 ? 's' : ''}
          </p>
        </div>

        <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-sm text-gray-600'>Total Spent</p>
              <p className='text-2xl font-bold text-gray-900'>
                ${summary.totalActual.toLocaleString()}
              </p>
            </div>
            <div className='w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center'>
              <DollarSign className='w-6 h-6 text-green-600' />
            </div>
          </div>
          <div className='flex items-center gap-1 mt-2'>
            <span className='text-xs text-gray-500'>
              {summary.overallPercentUsed.toFixed(1)}% of planned
            </span>
          </div>
        </div>

        <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-sm text-gray-600'>Variance</p>
              <p
                className={`text-2xl font-bold ${
                  summary.totalVariance >= 0 ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {summary.totalVariance >= 0 ? '+' : ''}$
                {summary.totalVariance.toLocaleString()}
              </p>
            </div>
            <div
              className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                summary.totalVariance >= 0 ? 'bg-green-100' : 'bg-red-100'
              }`}
            >
              {summary.totalVariance >= 0 ? (
                <TrendingDown className='w-6 h-6 text-green-600' />
              ) : (
                <TrendingUp className='w-6 h-6 text-red-600' />
              )}
            </div>
          </div>
          <p className='text-xs text-gray-500 mt-2'>
            {summary.totalVariance >= 0 ? 'Under budget' : 'Over budget'}
          </p>
        </div>

        <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-sm text-gray-600'>Funds Received</p>
              <p className='text-2xl font-bold text-gray-900'>
                ${summary.totalReceived.toLocaleString()}
              </p>
            </div>
            <div className='w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center'>
              <CheckCircle className='w-6 h-6 text-amber-600' />
            </div>
          </div>
          <p className='text-xs text-gray-500 mt-2'>
            {summary.allocationsCount} allocation
            {summary.allocationsCount !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {/* Overall Progress Bar */}
      <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
        <div className='flex items-center justify-between mb-4'>
          <h3 className='font-semibold text-gray-900'>
            Overall Budget Utilization
          </h3>
          <span
            className={`px-3 py-1 rounded-full text-sm font-medium ${
              summary.overallPercentUsed > 100
                ? 'bg-red-100 text-red-700'
                : summary.overallPercentUsed > 80
                ? 'bg-amber-100 text-amber-700'
                : 'bg-green-100 text-green-700'
            }`}
          >
            {summary.overallPercentUsed.toFixed(1)}% used
          </span>
        </div>
        <div className='h-6 bg-gray-100 rounded-full overflow-hidden'>
          <div
            className={`h-full rounded-full transition-all ${
              summary.overallPercentUsed > 100
                ? 'bg-red-500'
                : summary.overallPercentUsed > 80
                ? 'bg-amber-500'
                : 'bg-green-500'
            }`}
            style={{ width: `${Math.min(summary.overallPercentUsed, 100)}%` }}
          />
        </div>
        <div className='flex justify-between text-sm text-gray-500 mt-2'>
          <span>$0</span>
          <span>${summary.totalPlanned.toLocaleString()} planned</span>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
        <div className='flex items-center gap-2 mb-6'>
          <PieChart className='w-5 h-5 text-gray-600' />
          <h3 className='font-semibold text-gray-900'>Spending by Category</h3>
        </div>

        {categoryBreakdown.length === 0 ? (
          <div className='text-center py-8 text-gray-500'>
            No spending data yet. Create budget plans and record expenses.
          </div>
        ) : (
          <div className='space-y-4'>
            {categoryBreakdown.map((cat) => {
              const config =
                categoryConfig[cat.category] || categoryConfig.OTHER;
              const plannedWidth = (cat.planned / maxCategoryValue) * 100;
              const actualWidth = (cat.actual / maxCategoryValue) * 100;

              return (
                <div key={cat.category} className='space-y-2'>
                  <div className='flex items-center justify-between'>
                    <div className='flex items-center gap-2'>
                      <span className='text-xl'>{config.icon}</span>
                      <span className='font-medium text-gray-900'>
                        {config.label}
                      </span>
                    </div>
                    <div className='flex items-center gap-3'>
                      <div className='text-right'>
                        <span className='text-sm text-gray-500'>Planned: </span>
                        <span className='font-medium'>
                          ${cat.planned.toLocaleString()}
                        </span>
                      </div>
                      <div className='text-right'>
                        <span className='text-sm text-gray-500'>Actual: </span>
                        <span className='font-medium'>
                          ${cat.actual.toLocaleString()}
                        </span>
                      </div>
                      <div
                        className={`flex items-center gap-1 min-w-[80px] justify-end ${
                          cat.status === 'over'
                            ? 'text-red-600'
                            : cat.status === 'on-track'
                            ? 'text-green-600'
                            : 'text-blue-600'
                        }`}
                      >
                        {cat.status === 'over' ? (
                          <ArrowUpRight className='w-4 h-4' />
                        ) : cat.status === 'on-track' ? (
                          <Minus className='w-4 h-4' />
                        ) : (
                          <ArrowDownRight className='w-4 h-4' />
                        )}
                        <span className='text-sm font-medium'>
                          {cat.percentUsed.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Dual bar chart */}
                  <div className='space-y-1'>
                    <div className='flex items-center gap-2'>
                      <span className='text-xs text-gray-400 w-16'>
                        Planned
                      </span>
                      <div className='flex-1 h-4 bg-gray-100 rounded-full overflow-hidden'>
                        <div
                          className='h-full bg-blue-300 rounded-full'
                          style={{ width: `${plannedWidth}%` }}
                        />
                      </div>
                    </div>
                    <div className='flex items-center gap-2'>
                      <span className='text-xs text-gray-400 w-16'>Actual</span>
                      <div className='flex-1 h-4 bg-gray-100 rounded-full overflow-hidden'>
                        <div
                          className={`h-full rounded-full ${
                            cat.status === 'over'
                              ? 'bg-red-500'
                              : cat.status === 'on-track'
                              ? 'bg-green-500'
                              : 'bg-green-400'
                          }`}
                          style={{ width: `${actualWidth}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Legend */}
        <div className='flex items-center gap-6 mt-6 pt-4 border-t border-gray-100'>
          <div className='flex items-center gap-2'>
            <div className='w-3 h-3 bg-blue-300 rounded-full' />
            <span className='text-sm text-gray-600'>Planned</span>
          </div>
          <div className='flex items-center gap-2'>
            <div className='w-3 h-3 bg-green-500 rounded-full' />
            <span className='text-sm text-gray-600'>Actual (on track)</span>
          </div>
          <div className='flex items-center gap-2'>
            <div className='w-3 h-3 bg-red-500 rounded-full' />
            <span className='text-sm text-gray-600'>Actual (over budget)</span>
          </div>
        </div>
      </div>

      <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
        {/* Monthly Trend */}
        <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center gap-2 mb-6'>
            <BarChart3 className='w-5 h-5 text-gray-600' />
            <h3 className='font-semibold text-gray-900'>
              Monthly Spending Trend
            </h3>
          </div>

          {monthlyTrend.length === 0 ? (
            <div className='text-center py-8 text-gray-500'>
              No monthly data available yet.
            </div>
          ) : (
            <div className='space-y-3'>
              {(() => {
                const maxMonth = Math.max(
                  ...monthlyTrend.map((m) => m.amount),
                  1
                );
                return monthlyTrend.map((m) => (
                  <div key={m.month} className='flex items-center gap-3'>
                    <span className='text-sm text-gray-600 w-20'>
                      {format(new Date(m.month + '-01'), 'MMM yyyy')}
                    </span>
                    <div className='flex-1 h-6 bg-gray-100 rounded-full overflow-hidden'>
                      <div
                        className='h-full bg-gradient-to-r from-primary-500 to-primary-600 rounded-full'
                        style={{ width: `${(m.amount / maxMonth) * 100}%` }}
                      />
                    </div>
                    <span className='text-sm font-medium text-gray-900 w-24 text-right'>
                      ${m.amount.toLocaleString()}
                    </span>
                  </div>
                ));
              })()}
            </div>
          )}
        </div>

        {/* Recent Expenses */}
        <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center gap-2 mb-6'>
            <Calendar className='w-5 h-5 text-gray-600' />
            <h3 className='font-semibold text-gray-900'>Recent Expenses</h3>
          </div>

          {recentExpenses.length === 0 ? (
            <div className='text-center py-8 text-gray-500'>
              No expenses recorded yet.
            </div>
          ) : (
            <div className='space-y-3 max-h-80 overflow-y-auto'>
              {recentExpenses.map((expense) => {
                const config =
                  categoryConfig[expense.category] || categoryConfig.OTHER;
                return (
                  <div
                    key={expense.id}
                    className='flex items-center gap-3 p-3 bg-gray-50 rounded-lg'
                  >
                    <span className='text-xl'>{config.icon}</span>
                    <div className='flex-1 min-w-0'>
                      <p className='font-medium text-gray-900 truncate'>
                        {expense.description}
                      </p>
                      <p className='text-sm text-gray-500'>
                        {format(new Date(expense.expenseDate), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <span className='font-semibold text-gray-900'>
                      ${expense.amount.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Category Summary Table */}
      <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100 overflow-x-auto'>
        <h3 className='font-semibold text-gray-900 mb-4'>
          Detailed Category Summary
        </h3>
        <table className='w-full'>
          <thead>
            <tr className='text-left text-sm text-gray-500 border-b'>
              <th className='pb-3 font-medium'>Category</th>
              <th className='pb-3 font-medium text-right'>Planned</th>
              <th className='pb-3 font-medium text-right'>Actual</th>
              <th className='pb-3 font-medium text-right'>Variance</th>
              <th className='pb-3 font-medium text-right'>% Used</th>
              <th className='pb-3 font-medium text-center'>Status</th>
            </tr>
          </thead>
          <tbody>
            {categoryBreakdown.map((cat) => {
              const config =
                categoryConfig[cat.category] || categoryConfig.OTHER;
              return (
                <tr key={cat.category} className='border-b last:border-0'>
                  <td className='py-3'>
                    <div className='flex items-center gap-2'>
                      <span className='text-lg'>{config.icon}</span>
                      <span className='font-medium'>{config.label}</span>
                    </div>
                  </td>
                  <td className='py-3 text-right'>
                    ${cat.planned.toLocaleString()}
                  </td>
                  <td className='py-3 text-right'>
                    ${cat.actual.toLocaleString()}
                  </td>
                  <td
                    className={`py-3 text-right font-medium ${
                      cat.variance >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}
                  >
                    {cat.variance >= 0 ? '+' : ''}$
                    {cat.variance.toLocaleString()}
                  </td>
                  <td className='py-3 text-right'>
                    {cat.percentUsed.toFixed(1)}%
                  </td>
                  <td className='py-3 text-center'>
                    <span
                      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        cat.status === 'over'
                          ? 'bg-red-100 text-red-700'
                          : cat.status === 'on-track'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {cat.status === 'over'
                        ? 'Over'
                        : cat.status === 'on-track'
                        ? 'On Track'
                        : 'Under'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className='bg-gray-50 font-semibold'>
              <td className='py-3 rounded-l-lg'>Total</td>
              <td className='py-3 text-right'>
                ${summary.totalPlanned.toLocaleString()}
              </td>
              <td className='py-3 text-right'>
                ${summary.totalActual.toLocaleString()}
              </td>
              <td
                className={`py-3 text-right ${
                  summary.totalVariance >= 0 ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {summary.totalVariance >= 0 ? '+' : ''}$
                {summary.totalVariance.toLocaleString()}
              </td>
              <td className='py-3 text-right'>
                {summary.overallPercentUsed.toFixed(1)}%
              </td>
              <td className='py-3 text-center rounded-r-lg'>
                <span
                  className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    summary.overallPercentUsed > 100
                      ? 'bg-red-100 text-red-700'
                      : 'bg-green-100 text-green-700'
                  }`}
                >
                  {summary.overallPercentUsed > 100
                    ? 'Over Budget'
                    : 'On Track'}
                </span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Budget Plan Utilization */}
      <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
        <div className='flex items-center gap-2 mb-6'>
          <Wallet className='w-5 h-5 text-gray-600' />
          <h3 className='font-semibold text-gray-900'>
            Budget Plan Utilization
          </h3>
        </div>

        {data.budgetPlans.length === 0 ? (
          <div className='text-center py-8 text-gray-500'>
            <FileText className='w-8 h-8 mx-auto mb-2 opacity-50' />
            <p>No budget plans available</p>
            <p className='text-sm mt-1'>
              Create a budget plan to track your fund utilization
            </p>
          </div>
        ) : (
          <div className='space-y-4'>
            {data.budgetPlans.map((plan) => {
              const isExpanded = expandedPlanId === plan.id;
              const remaining = plan.totalDisbursed - plan.totalSpent;

              return (
                <div
                  key={plan.id}
                  className='border border-gray-200 rounded-xl overflow-hidden'
                >
                  {/* Plan Header */}
                  <div
                    className='p-4 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors'
                    onClick={() =>
                      setExpandedPlanId(isExpanded ? null : plan.id)
                    }
                  >
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center gap-3'>
                        <div className='p-2 bg-white rounded-lg shadow-sm'>
                          <FileText className='w-5 h-5 text-primary-600' />
                        </div>
                        <div>
                          <h4 className='font-semibold text-gray-900'>
                            {plan.title}
                          </h4>
                          <p className='text-sm text-gray-500'>{plan.season}</p>
                        </div>
                      </div>
                      <div className='flex items-center gap-4'>
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            plan.status === 'FULLY_FUNDED'
                              ? 'bg-green-100 text-green-700'
                              : plan.status === 'PARTIALLY_FUNDED'
                              ? 'bg-amber-100 text-amber-700'
                              : plan.status === 'ACTIVE'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {plan.status.replace('_', ' ')}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className='w-5 h-5 text-gray-400' />
                        ) : (
                          <ChevronDown className='w-5 h-5 text-gray-400' />
                        )}
                      </div>
                    </div>

                    {/* Summary Stats */}
                    <div className='grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4'>
                      <div className='bg-white rounded-lg p-3'>
                        <p className='text-xs text-gray-500'>Budget</p>
                        <p className='text-lg font-bold text-gray-900'>
                          ${plan.totalAmount.toLocaleString()}
                        </p>
                      </div>
                      <div className='bg-white rounded-lg p-3'>
                        <p className='text-xs text-gray-500'>Committed</p>
                        <p className='text-lg font-bold text-blue-600'>
                          ${plan.totalCommitted.toLocaleString()}
                        </p>
                        <p className='text-xs text-gray-400'>
                          {plan.fundingPercent.toFixed(0)}% funded
                        </p>
                      </div>
                      <div className='bg-white rounded-lg p-3'>
                        <p className='text-xs text-gray-500'>Disbursed</p>
                        <p className='text-lg font-bold text-emerald-600'>
                          ${plan.totalDisbursed.toLocaleString()}
                        </p>
                      </div>
                      <div className='bg-white rounded-lg p-3'>
                        <p className='text-xs text-gray-500'>Spent</p>
                        <p className='text-lg font-bold text-rose-600'>
                          ${plan.totalSpent.toLocaleString()}
                        </p>
                        <p className='text-xs text-gray-400'>
                          {plan.spendingPercent.toFixed(0)}% used
                        </p>
                      </div>
                    </div>

                    {/* Progress Bars */}
                    <div className='mt-4 space-y-2'>
                      <div>
                        <div className='flex items-center justify-between text-xs text-gray-500 mb-1'>
                          <span>Funding Progress</span>
                          <span>{plan.fundingPercent.toFixed(0)}%</span>
                        </div>
                        <div className='h-2 bg-gray-200 rounded-full overflow-hidden'>
                          <div
                            className='h-full bg-blue-500 rounded-full'
                            style={{
                              width: `${Math.min(plan.fundingPercent, 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                      {plan.totalDisbursed > 0 && (
                        <div>
                          <div className='flex items-center justify-between text-xs text-gray-500 mb-1'>
                            <span>Spending Progress</span>
                            <span>{plan.spendingPercent.toFixed(0)}%</span>
                          </div>
                          <div className='h-2 bg-gray-200 rounded-full overflow-hidden'>
                            <div
                              className={`h-full rounded-full ${
                                plan.spendingPercent > 100
                                  ? 'bg-red-500'
                                  : 'bg-emerald-500'
                              }`}
                              style={{
                                width: `${Math.min(
                                  plan.spendingPercent,
                                  100
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Expanded Budget Items */}
                  {isExpanded && plan.items.length > 0 && (
                    <div className='p-4 border-t border-gray-200'>
                      <h5 className='font-medium text-gray-700 mb-3'>
                        Budget Items
                      </h5>
                      <div className='overflow-x-auto'>
                        <table className='w-full text-sm'>
                          <thead>
                            <tr className='text-left text-gray-500 border-b'>
                              <th className='pb-2 font-medium'>Category</th>
                              <th className='pb-2 font-medium'>Description</th>
                              <th className='pb-2 font-medium text-right'>
                                Qty
                              </th>
                              <th className='pb-2 font-medium text-right'>
                                Unit Price
                              </th>
                              <th className='pb-2 font-medium text-right'>
                                Total
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {plan.items.map((item) => {
                              const config =
                                categoryConfig[item.category] ||
                                categoryConfig.OTHER;
                              return (
                                <tr
                                  key={item.id}
                                  className='border-b last:border-0'
                                >
                                  <td className='py-2'>
                                    <div className='flex items-center gap-2'>
                                      <span>{config.icon}</span>
                                      <span>{config.label}</span>
                                    </div>
                                  </td>
                                  <td className='py-2 text-gray-600'>
                                    {item.description}
                                  </td>
                                  <td className='py-2 text-right'>
                                    {item.quantity}
                                  </td>
                                  <td className='py-2 text-right'>
                                    ${item.amount.toLocaleString()}
                                  </td>
                                  <td className='py-2 text-right font-medium'>
                                    ${item.totalCost.toLocaleString()}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                          <tfoot>
                            <tr className='bg-gray-50 font-semibold'>
                              <td colSpan={4} className='py-2 rounded-l-lg'>
                                Total Budget
                              </td>
                              <td className='py-2 text-right rounded-r-lg'>
                                ${plan.totalAmount.toLocaleString()}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>

                      {/* Remaining Funds Alert */}
                      {plan.totalDisbursed > 0 && (
                        <div
                          className={`mt-4 p-3 rounded-lg ${
                            remaining >= 0
                              ? 'bg-green-50 border border-green-200'
                              : 'bg-red-50 border border-red-200'
                          }`}
                        >
                          <div className='flex items-center gap-2'>
                            {remaining >= 0 ? (
                              <CheckCircle className='w-5 h-5 text-green-600' />
                            ) : (
                              <AlertTriangle className='w-5 h-5 text-red-600' />
                            )}
                            <span
                              className={`font-medium ${
                                remaining >= 0
                                  ? 'text-green-700'
                                  : 'text-red-700'
                              }`}
                            >
                              {remaining >= 0
                                ? `$${remaining.toLocaleString()} remaining from disbursed funds`
                                : `$${Math.abs(
                                    remaining
                                  ).toLocaleString()} over spent`}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
