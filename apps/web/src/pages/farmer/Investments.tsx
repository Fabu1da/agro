import { useEffect, useState } from 'react';
import { farmerInvestments } from '../../lib/api';
import {
  Loader2,
  Wallet,
  Plus,
  X,
  TrendingUp,
  Receipt,
  Calendar,
  Building2,
  ChevronDown,
  ChevronUp,
  Check,
  AlertCircle,
} from 'lucide-react';
import { format } from 'date-fns';

interface Expense {
  id: string;
  category: string;
  description: string;
  amount: number;
  receiptUrl?: string;
  expenseDate: string;
  verifiedAt?: string;
}

interface Investment {
  id: string;
  amount: number;
  purpose: string;
  status: string;
  allocatedAt: string;
  disbursedAt?: string;
  expectedROI?: number;
  notes?: string;
  investor: {
    companyName?: string;
    contactPerson: string;
    user: {
      name?: string;
      email?: string;
    };
  };
  expenses: Expense[];
  source?: 'DIRECT' | 'BUDGET_PLAN';
  planId?: string | null;
  sharePercent?: number | null;
}

interface Stats {
  totalReceived: number;
  totalSpent: number;
  remaining: number;
  investmentCount: number;
  totalCommittedPending?: number;
  directInvestments?: number;
  budgetCommitments?: number;
}

interface ExpenseCategory {
  value: string;
  label: string;
  icon: string;
}

export default function Investments() {
  const [loading, setLoading] = useState(true);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAddExpense, setShowAddExpense] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    category: 'SEEDS',
    description: '',
    amount: '',
    receiptUrl: '',
    expenseDate: format(new Date(), 'yyyy-MM-dd'),
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [investmentsRes, categoriesRes] = await Promise.all([
        farmerInvestments.list(),
        farmerInvestments.getCategories(),
      ]);
      setInvestments(investmentsRes?.data?.data?.investments || []);
      setStats(investmentsRes?.data?.data?.stats || null);
      setCategories(categoriesRes?.data?.data || []);
    } catch (err) {
      console.error('Failed to load investments', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddExpense = async (investmentId: string) => {
    if (!expenseForm.description || !expenseForm.amount) {
      alert('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      await farmerInvestments.addExpense(investmentId, {
        category: expenseForm.category,
        description: expenseForm.description,
        amount: parseFloat(expenseForm.amount),
        receiptUrl: expenseForm.receiptUrl || undefined,
        expenseDate: expenseForm.expenseDate,
      });
      setShowAddExpense(null);
      setExpenseForm({
        category: 'SEEDS',
        description: '',
        amount: '',
        receiptUrl: '',
        expenseDate: format(new Date(), 'yyyy-MM-dd'),
      });
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to add expense');
    } finally {
      setSubmitting(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    const cat = categories.find((c) => c.value === category);
    return cat?.icon || '📦';
  };

  const getCategoryLabel = (category: string) => {
    const cat = categories.find((c) => c.value === category);
    return cat?.label || category;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DISBURSED':
        return 'bg-green-100 text-green-800';
      case 'APPROVED':
        return 'bg-blue-100 text-blue-800';
      case 'COMPLETED':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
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
        <h1 className='text-2xl font-bold text-gray-900'>My Investments</h1>
        <p className='text-gray-600 mt-1'>
          View received investments and track your expenses
        </p>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
          <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
            <div className='flex items-center gap-4'>
              <div className='w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center'>
                <Wallet className='w-6 h-6 text-green-600' />
              </div>
              <div>
                <p className='text-sm text-gray-600'>Total Received</p>
                <p className='text-xl font-bold text-gray-900'>
                  ${stats.totalReceived.toLocaleString()} USD
                </p>
              </div>
            </div>
          </div>

          <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
            <div className='flex items-center gap-4'>
              <div className='w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center'>
                <Receipt className='w-6 h-6 text-red-600' />
              </div>
              <div>
                <p className='text-sm text-gray-600'>Total Spent</p>
                <p className='text-xl font-bold text-gray-900'>
                  ${stats.totalSpent.toLocaleString()} USD
                </p>
              </div>
            </div>
          </div>

          <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
            <div className='flex items-center gap-4'>
              <div className='w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center'>
                <TrendingUp className='w-6 h-6 text-blue-600' />
              </div>
              <div>
                <p className='text-sm text-gray-600'>Remaining</p>
                <p className='text-xl font-bold text-gray-900'>
                  ${stats.remaining.toLocaleString()} USD
                </p>
              </div>
            </div>
          </div>

          <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
            <div className='flex items-center gap-4'>
              <div className='w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center'>
                <Building2 className='w-6 h-6 text-purple-600' />
              </div>
              <div>
                <p className='text-sm text-gray-600'>Investors</p>
                <p className='text-xl font-bold text-gray-900'>
                  {stats.investmentCount}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pending Commitments Notice */}
      {stats &&
        stats.totalCommittedPending &&
        stats.totalCommittedPending > 0 && (
          <div className='bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3'>
            <AlertCircle className='w-5 h-5 text-amber-600 flex-shrink-0' />
            <div>
              <p className='font-medium text-amber-800'>
                ${stats.totalCommittedPending.toLocaleString()} USD pending
                disbursement
              </p>
              <p className='text-sm text-amber-600'>
                Investors have confirmed commitments that are waiting to be
                disbursed.
              </p>
            </div>
          </div>
        )}

      {/* Investment List */}
      {investments.length === 0 ? (
        <div className='bg-gray-50 rounded-lg p-8 text-center'>
          <Wallet className='w-12 h-12 text-gray-400 mx-auto mb-4' />
          <h3 className='font-medium text-gray-900'>No Investments Yet</h3>
          <p className='text-gray-600 mt-2'>
            When investors fund your farm, you'll see it here and can track
            expenses.
          </p>
        </div>
      ) : (
        <div className='space-y-4'>
          {investments.map((investment) => {
            const spent = investment.expenses.reduce(
              (sum, e) => sum + e.amount,
              0
            );
            const remaining = investment.amount - spent;
            const progress = (spent / investment.amount) * 100;
            const isExpanded = expandedId === investment.id;

            return (
              <div
                key={investment.id}
                className='bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden'
              >
                {/* Investment Header */}
                <div
                  className='p-6 cursor-pointer'
                  onClick={() =>
                    setExpandedId(isExpanded ? null : investment.id)
                  }
                >
                  <div className='flex items-start justify-between'>
                    <div className='flex-1'>
                      <div className='flex items-center gap-3 mb-2'>
                        <h3 className='text-lg font-semibold text-gray-900'>
                          {investment.investor.companyName ||
                            investment.investor.contactPerson}
                        </h3>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            investment.status
                          )}`}
                        >
                          {investment.status}
                        </span>
                        {investment.source === 'BUDGET_PLAN' && (
                          <span className='px-2 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800'>
                            Budget Plan
                          </span>
                        )}
                        {investment.sharePercent && (
                          <span className='text-xs text-gray-500'>
                            {investment.sharePercent.toFixed(1)}% share
                          </span>
                        )}
                      </div>
                      <p className='text-gray-600 text-sm mb-3'>
                        {investment.purpose}
                      </p>
                      <div className='flex items-center gap-6 text-sm'>
                        <div className='flex items-center gap-1 text-gray-500'>
                          <Calendar className='w-4 h-4' />
                          <span>
                            {format(
                              new Date(investment.allocatedAt),
                              'MMM d, yyyy'
                            )}
                          </span>
                        </div>
                        <div className='text-gray-900 font-medium'>
                          ${investment.amount.toLocaleString()} USD
                        </div>
                      </div>
                    </div>
                    <div className='flex items-center gap-4'>
                      <div className='text-right'>
                        <p className='text-sm text-gray-500'>Spent</p>
                        <p className='font-semibold text-gray-900'>
                          ${spent.toLocaleString()} USD
                        </p>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className='w-5 h-5 text-gray-400' />
                      ) : (
                        <ChevronDown className='w-5 h-5 text-gray-400' />
                      )}
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className='mt-4'>
                    <div className='flex justify-between text-xs text-gray-500 mb-1'>
                      <span>{progress.toFixed(0)}% used</span>
                      <span>${remaining.toLocaleString()} USD remaining</span>
                    </div>
                    <div className='h-2 bg-gray-100 rounded-full overflow-hidden'>
                      <div
                        className={`h-full rounded-full transition-all ${
                          progress > 90
                            ? 'bg-red-500'
                            : progress > 70
                            ? 'bg-yellow-500'
                            : 'bg-green-500'
                        }`}
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Expanded Content */}
                {isExpanded && (
                  <div className='border-t border-gray-100 bg-gray-50 p-6'>
                    <div className='flex items-center justify-between mb-4'>
                      <h4 className='font-semibold text-gray-900'>
                        Expense History
                      </h4>
                      {investment.status === 'DISBURSED' && remaining > 0 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowAddExpense(investment.id);
                          }}
                          className='flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors'
                        >
                          <Plus className='w-4 h-4' />
                          Add Expense
                        </button>
                      )}
                    </div>

                    {investment.expenses.length === 0 ? (
                      <div className='text-center py-8 text-gray-500'>
                        <Receipt className='w-8 h-8 mx-auto mb-2 opacity-50' />
                        <p>No expenses recorded yet</p>
                        {investment.status === 'DISBURSED' && (
                          <p className='text-sm mt-1'>
                            Add expenses to track how you use this investment
                          </p>
                        )}
                        {investment.status === 'APPROVED' && (
                          <p className='text-sm mt-1'>
                            Waiting for investor to disburse funds
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className='space-y-3'>
                        {investment.expenses.map((expense) => (
                          <div
                            key={expense.id}
                            className='bg-white rounded-lg p-4 border border-gray-200 flex items-start gap-4'
                          >
                            <div className='text-2xl'>
                              {getCategoryIcon(expense.category)}
                            </div>
                            <div className='flex-1'>
                              <div className='flex items-start justify-between'>
                                <div>
                                  <p className='font-medium text-gray-900'>
                                    {expense.description}
                                  </p>
                                  <p className='text-sm text-gray-500'>
                                    {getCategoryLabel(expense.category)} •{' '}
                                    {format(
                                      new Date(expense.expenseDate),
                                      'MMM d, yyyy'
                                    )}
                                  </p>
                                </div>
                                <div className='text-right'>
                                  <p className='font-semibold text-gray-900'>
                                    ${expense.amount.toLocaleString()} USD
                                  </p>
                                  {expense.verifiedAt && (
                                    <span className='flex items-center gap-1 text-xs text-green-600'>
                                      <Check className='w-3 h-3' />
                                      Verified
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Warning if over budget */}
                    {remaining <= 0 && (
                      <div className='mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center gap-2 text-yellow-800'>
                        <AlertCircle className='w-5 h-5' />
                        <span className='text-sm'>
                          You have used all allocated funds for this investment
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Expense Modal */}
      {showAddExpense && (
        <div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
          <div className='bg-white rounded-xl max-w-md w-full p-6'>
            <div className='flex items-center justify-between mb-6'>
              <h3 className='text-lg font-semibold'>Add Expense</h3>
              <button
                onClick={() => setShowAddExpense(null)}
                className='p-2 hover:bg-gray-100 rounded-lg'
              >
                <X className='w-5 h-5' />
              </button>
            </div>

            <div className='space-y-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Category *
                </label>
                <select
                  value={expenseForm.category}
                  onChange={(e) =>
                    setExpenseForm({ ...expenseForm, category: e.target.value })
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
                >
                  {categories.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.icon} {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Description *
                </label>
                <input
                  type='text'
                  value={expenseForm.description}
                  onChange={(e) =>
                    setExpenseForm({
                      ...expenseForm,
                      description: e.target.value,
                    })
                  }
                  placeholder='e.g., Purchased maize seeds from supplier'
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
                />
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Amount (USD) *
                </label>
                <input
                  type='number'
                  value={expenseForm.amount}
                  onChange={(e) =>
                    setExpenseForm({ ...expenseForm, amount: e.target.value })
                  }
                  placeholder='Enter amount'
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
                />
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Date
                </label>
                <input
                  type='date'
                  value={expenseForm.expenseDate}
                  onChange={(e) =>
                    setExpenseForm({
                      ...expenseForm,
                      expenseDate: e.target.value,
                    })
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
                />
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Receipt URL (optional)
                </label>
                <input
                  type='url'
                  value={expenseForm.receiptUrl}
                  onChange={(e) =>
                    setExpenseForm({
                      ...expenseForm,
                      receiptUrl: e.target.value,
                    })
                  }
                  placeholder='Link to receipt image'
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
                />
              </div>

              <div className='p-3 bg-blue-50 rounded-lg text-sm text-blue-800'>
                💡 Both the investor and admin will be notified when you record
                this expense.
              </div>

              <div className='flex gap-3 pt-4'>
                <button
                  onClick={() => setShowAddExpense(null)}
                  className='flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50'
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleAddExpense(showAddExpense)}
                  disabled={submitting}
                  className='flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 flex items-center justify-center gap-2'
                >
                  {submitting ? (
                    <>
                      <Loader2 className='w-4 h-4 animate-spin' />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check className='w-4 h-4' />
                      Save Expense
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
