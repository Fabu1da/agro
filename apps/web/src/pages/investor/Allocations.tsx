import { useEffect, useState } from 'react';
import { investor } from '../../lib/api';
import {
  Loader2,
  Search,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  ArrowUpRight,
  Filter,
  ChevronDown,
  ChevronUp,
  Receipt,
  Trash2,
  AlertTriangle,
} from 'lucide-react';

interface Allocation {
  id: string;
  amount: number;
  purpose: string;
  status: string;
  expectedROI?: number;
  notes?: string;
  createdAt: string;
  disbursedAt?: string;
  farmer: {
    region: string;
    district: string;
    user: { email?: string; phone?: string };
  };
  expenses: any[];
}

const statusConfig: Record<string, { icon: any; color: string; bg: string }> = {
  PENDING: { icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
  APPROVED: { icon: CheckCircle, color: 'text-blue-600', bg: 'bg-blue-50' },
  DISBURSED: {
    icon: ArrowUpRight,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
  },
  COMPLETED: { icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50' },
  CANCELLED: { icon: XCircle, color: 'text-red-600', bg: 'bg-red-50' },
};

export default function InvestorAllocations() {
  const [loading, setLoading] = useState(true);
  const [allocations, setAllocations] = useState<Allocation[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const res = await investor.allocations.list();
      setAllocations(res.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load allocations');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      await investor.allocations.updateStatus(id, status);
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update status');
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      await investor.allocations.delete(id);
      setDeleteConfirm(null);
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete allocation');
    } finally {
      setDeleting(false);
    }
  };

  const canDelete = (alloc: Allocation) => {
    return (
      (alloc.status === 'PENDING' || alloc.status === 'APPROVED') &&
      alloc.expenses.length === 0
    );
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const statuses = ['PENDING', 'APPROVED', 'DISBURSED', 'COMPLETED'];

  const filteredAllocations = allocations.filter((a) => {
    const matchesSearch =
      a.purpose.toLowerCase().includes(search.toLowerCase()) ||
      a.farmer.user?.email?.toLowerCase().includes(search.toLowerCase()) ||
      a.farmer.district.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !statusFilter || a.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalAllocated = allocations.reduce((sum, a) => sum + a.amount, 0);
  const totalDisbursed = allocations
    .filter((a) => a.status === 'DISBURSED' || a.status === 'COMPLETED')
    .reduce((sum, a) => sum + a.amount, 0);
  const totalExpenses = allocations.reduce(
    (sum, a) => sum + a.expenses.reduce((s: number, e: any) => s + e.amount, 0),
    0
  );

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
          <h1 className='text-2xl font-bold text-gray-900'>Fund Allocations</h1>
          <p className='text-gray-600 mt-1'>
            Track and manage your investments
          </p>
        </div>
      </div>

      {error && (
        <div className='bg-red-50 text-red-700 p-3 rounded-lg text-sm'>
          {error}
        </div>
      )}

      {/* Stats */}
      <div className='grid grid-cols-1 sm:grid-cols-4 gap-4'>
        <div className='bg-white rounded-xl p-4 border border-gray-100'>
          <p className='text-sm text-gray-500'>Total Allocated</p>
          <p className='text-2xl font-bold text-gray-900'>
            {formatCurrency(totalAllocated)}
          </p>
        </div>
        <div className='bg-white rounded-xl p-4 border border-gray-100'>
          <p className='text-sm text-gray-500'>Disbursed</p>
          <p className='text-2xl font-bold text-emerald-600'>
            {formatCurrency(totalDisbursed)}
          </p>
        </div>
        <div className='bg-white rounded-xl p-4 border border-gray-100'>
          <p className='text-sm text-gray-500'>Total Expenses</p>
          <p className='text-2xl font-bold text-rose-600'>
            {formatCurrency(totalExpenses)}
          </p>
        </div>
        <div className='bg-white rounded-xl p-4 border border-gray-100'>
          <p className='text-sm text-gray-500'>Active Allocations</p>
          <p className='text-2xl font-bold text-indigo-600'>
            {allocations.length}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className='flex flex-col sm:flex-row gap-4'>
        <div className='flex-1 relative'>
          <Search className='absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400' />
          <input
            type='text'
            placeholder='Search by purpose, farmer, district...'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className='w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500'
          />
        </div>
        <div className='relative'>
          <Filter className='absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400' />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className='pl-10 pr-8 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 appearance-none bg-white'
          >
            <option value=''>All Status</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Allocations List */}
      <div className='space-y-4'>
        {filteredAllocations.map((alloc) => {
          const expenseTotal = alloc.expenses.reduce(
            (s: number, e: any) => s + e.amount,
            0
          );
          const usagePercent =
            alloc.amount > 0 ? (expenseTotal / alloc.amount) * 100 : 0;
          const isExpanded = expandedId === alloc.id;

          return (
            <div
              key={alloc.id}
              className='bg-white rounded-xl border border-gray-100 overflow-hidden'
            >
              {/* Main Row */}
              <div
                className='p-5 cursor-pointer hover:bg-gray-50'
                onClick={() => setExpandedId(isExpanded ? null : alloc.id)}
              >
                <div className='flex items-center gap-4'>
                  <div
                    className={`p-3 rounded-xl ${
                      statusConfig[alloc.status]?.bg || 'bg-gray-50'
                    }`}
                  >
                    <DollarSign
                      className={`w-6 h-6 ${
                        statusConfig[alloc.status]?.color || 'text-gray-600'
                      }`}
                    />
                  </div>

                  <div className='flex-1 min-w-0'>
                    <div className='flex items-center gap-2 mb-1'>
                      <h3 className='font-semibold text-gray-900 truncate'>
                        {alloc.purpose}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          statusConfig[alloc.status]?.bg
                        } ${statusConfig[alloc.status]?.color}`}
                      >
                        {alloc.status}
                      </span>
                    </div>
                    <p className='text-sm text-gray-500'>
                      {alloc.farmer.user?.email ||
                        alloc.farmer.user?.phone ||
                        'Farmer'}{' '}
                      • {alloc.farmer.district}, {alloc.farmer.region}
                    </p>
                  </div>

                  <div className='text-right'>
                    <p className='text-xl font-bold text-gray-900'>
                      {formatCurrency(alloc.amount)}
                    </p>
                    <p className='text-sm text-gray-500'>
                      {formatDate(alloc.createdAt)}
                    </p>
                  </div>

                  {isExpanded ? (
                    <ChevronUp className='w-5 h-5 text-gray-400' />
                  ) : (
                    <ChevronDown className='w-5 h-5 text-gray-400' />
                  )}
                </div>

                {/* Usage Bar */}
                <div className='mt-4'>
                  <div className='flex items-center justify-between text-sm mb-1'>
                    <span className='text-gray-500'>Fund Usage</span>
                    <span className='font-medium'>
                      {usagePercent.toFixed(1)}% used
                    </span>
                  </div>
                  <div className='h-2 bg-gray-100 rounded-full overflow-hidden'>
                    <div
                      className='h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full transition-all'
                      style={{ width: `${Math.min(usagePercent, 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Expanded Details */}
              {isExpanded && (
                <div className='border-t px-5 py-4 bg-gray-50 space-y-4'>
                  {/* Actions */}
                  <div className='flex items-center justify-between flex-wrap gap-3'>
                    <div className='flex items-center gap-3'>
                      <span className='text-sm font-medium text-gray-700'>
                        Update Status:
                      </span>
                      <div className='flex gap-2'>
                        {statuses.map((s) => (
                          <button
                            key={s}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStatusUpdate(alloc.id, s);
                            }}
                            disabled={alloc.status === s}
                            className={`px-3 py-1 text-xs font-medium rounded-lg border transition-colors ${
                              alloc.status === s
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-white text-gray-600 border-gray-300 hover:border-indigo-300'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Delete Button */}
                    {canDelete(alloc) && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteConfirm(alloc.id);
                        }}
                        className='flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors'
                      >
                        <Trash2 className='w-4 h-4' />
                        Delete
                      </button>
                    )}
                  </div>

                  {/* Info Grid */}
                  <div className='grid grid-cols-2 sm:grid-cols-4 gap-4'>
                    <div>
                      <p className='text-xs text-gray-500'>Expected ROI</p>
                      <p className='font-medium text-gray-900'>
                        {alloc.expectedROI ? `${alloc.expectedROI}%` : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className='text-xs text-gray-500'>Disbursed Date</p>
                      <p className='font-medium text-gray-900'>
                        {alloc.disbursedAt
                          ? formatDate(alloc.disbursedAt)
                          : 'Not disbursed'}
                      </p>
                    </div>
                    <div>
                      <p className='text-xs text-gray-500'>Total Spent</p>
                      <p className='font-medium text-rose-600'>
                        {formatCurrency(expenseTotal)}
                      </p>
                    </div>
                    <div>
                      <p className='text-xs text-gray-500'>Remaining</p>
                      <p className='font-medium text-emerald-600'>
                        {formatCurrency(alloc.amount - expenseTotal)}
                      </p>
                    </div>
                  </div>

                  {alloc.notes && (
                    <div>
                      <p className='text-xs text-gray-500 mb-1'>Notes</p>
                      <p className='text-sm text-gray-700'>{alloc.notes}</p>
                    </div>
                  )}

                  {/* Expenses */}
                  {alloc.expenses.length > 0 && (
                    <div>
                      <p className='text-sm font-medium text-gray-700 mb-2 flex items-center gap-2'>
                        <Receipt className='w-4 h-4' />
                        Expenses ({alloc.expenses.length})
                      </p>
                      <div className='space-y-2'>
                        {alloc.expenses.map((exp: any) => (
                          <div
                            key={exp.id}
                            className='flex items-center justify-between bg-white rounded-lg p-3 border border-gray-200'
                          >
                            <div>
                              <p className='font-medium text-gray-900'>
                                {exp.description}
                              </p>
                              <p className='text-xs text-gray-500'>
                                {exp.category} • {formatDate(exp.date)}
                              </p>
                            </div>
                            <p className='font-semibold text-rose-600'>
                              {formatCurrency(exp.amount)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filteredAllocations.length === 0 && (
        <div className='text-center py-12'>
          <DollarSign className='w-12 h-12 text-gray-300 mx-auto mb-3' />
          <p className='text-gray-500'>No allocations found</p>
          <p className='text-sm text-gray-400 mt-1'>
            Go to Farmers page to allocate funds
          </p>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50'>
          <div className='bg-white rounded-xl p-6 max-w-md w-full mx-4 shadow-xl'>
            <div className='flex items-center gap-3 mb-4'>
              <div className='p-3 bg-red-100 rounded-full'>
                <AlertTriangle className='w-6 h-6 text-red-600' />
              </div>
              <div>
                <h3 className='text-lg font-semibold text-gray-900'>
                  Delete Allocation?
                </h3>
                <p className='text-sm text-gray-500'>
                  This action cannot be undone
                </p>
              </div>
            </div>

            <p className='text-gray-600 mb-6'>
              Are you sure you want to delete this fund allocation? The farmer
              will be notified about the cancellation.
            </p>

            <div className='flex gap-3 justify-end'>
              <button
                onClick={() => setDeleteConfirm(null)}
                disabled={deleting}
                className='px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors'
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                disabled={deleting}
                className='px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2'
              >
                {deleting ? (
                  <>
                    <Loader2 className='w-4 h-4 animate-spin' />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className='w-4 h-4' />
                    Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
