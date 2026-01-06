import { useEffect, useState } from 'react';
import { investor } from '../../lib/api';
import {
  Loader2,
  Search,
  FileText,
  MapPin,
  DollarSign,
  Users,
  Check,
  Clock,
  ChevronDown,
  ChevronUp,
  X,
  Send,
} from 'lucide-react';

interface BudgetItem {
  category: string;
  description: string;
  amount: number;
  quantity: number;
}

interface Commitment {
  id: string;
  amount: number;
  sharePercent: number;
  status: string;
  message?: string;
  committedAt: string;
  investor: {
    id: string;
    companyName?: string;
    user: { name?: string };
  };
}

interface BudgetPlan {
  id: string;
  title: string;
  description?: string;
  totalAmount: number;
  status: string;
  submittedAt?: string;
  season: { name: string };
  farmer: {
    region: string;
    district: string;
    sector: string;
    farmSizeHa: number;
    user: { name?: string; email?: string };
  };
  items: BudgetItem[];
  commitments: Commitment[];
  totalCommitted: number;
  fundingPercent: number;
  remainingAmount: number;
  myCommitment?: Commitment;
}

const statusConfig: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  SUBMITTED: {
    label: 'Open for Funding',
    color: 'text-blue-600',
    bg: 'bg-blue-100',
  },
  PARTIALLY_FUNDED: {
    label: 'Partially Funded',
    color: 'text-amber-600',
    bg: 'bg-amber-100',
  },
  FULLY_FUNDED: {
    label: 'Fully Funded',
    color: 'text-green-600',
    bg: 'bg-green-100',
  },
  ACTIVE: { label: 'Active', color: 'text-emerald-600', bg: 'bg-emerald-100' },
};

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

export default function InvestorBudgetPlans() {
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<BudgetPlan[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showCommitModal, setShowCommitModal] = useState<BudgetPlan | null>(
    null
  );
  const [commitAmount, setCommitAmount] = useState('');
  const [commitMessage, setCommitMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const loadData = async () => {
    try {
      const res = await investor.budgetPlans.list(statusFilter || undefined);
      setPlans(res.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load budget plans');
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = async () => {
    if (!showCommitModal || !commitAmount) {
      alert('Please enter an amount');
      return;
    }

    const amount = parseFloat(commitAmount);
    if (amount <= 0) {
      alert('Amount must be greater than 0');
      return;
    }

    if (amount > showCommitModal.remainingAmount) {
      alert(
        `Amount exceeds remaining funding needed ($${showCommitModal.remainingAmount.toLocaleString()})`
      );
      return;
    }

    setSubmitting(true);
    try {
      await investor.budgetPlans.commit(showCommitModal.id, {
        amount,
        message: commitMessage || undefined,
      });
      setShowCommitModal(null);
      setCommitAmount('');
      setCommitMessage('');
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to commit');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async (commitmentId: string) => {
    if (!confirm('Confirm this commitment? This will reserve the funds.')) {
      return;
    }

    setActionLoading(commitmentId);
    try {
      await investor.commitments.confirm(commitmentId);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to confirm commitment');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDisburse = async (commitmentId: string) => {
    if (
      !confirm(
        'Disburse these funds to the farmer? The farmer will be able to start using the investment.'
      )
    ) {
      return;
    }

    setActionLoading(commitmentId);
    try {
      await investor.commitments.disburse(commitmentId);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to disburse funds');
    } finally {
      setActionLoading(null);
    }
  };

  const filteredPlans = plans.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.farmer.user.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.farmer.district.toLowerCase().includes(search.toLowerCase()) ||
      p.farmer.region.toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  // Stats
  const totalPlans = plans.length;
  const openPlans = plans.filter((p) =>
    ['SUBMITTED', 'PARTIALLY_FUNDED'].includes(p.status)
  ).length;
  const myCommitments = plans.filter((p) => p.myCommitment).length;
  const totalCommittedByMe = plans.reduce(
    (sum, p) => sum + (p.myCommitment?.amount || 0),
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
      <div>
        <h1 className='text-2xl font-bold text-gray-900'>
          Farmer Budget Plans
        </h1>
        <p className='text-gray-600 mt-1'>
          Review and invest in farmer budget plans
        </p>
      </div>

      {error && (
        <div className='bg-red-50 text-red-700 p-4 rounded-xl'>{error}</div>
      )}

      {/* Stats */}
      <div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
        <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center gap-4'>
            <div className='w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center'>
              <FileText className='w-6 h-6 text-blue-600' />
            </div>
            <div>
              <p className='text-sm text-gray-600'>Total Plans</p>
              <p className='text-xl font-bold text-gray-900'>{totalPlans}</p>
            </div>
          </div>
        </div>

        <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center gap-4'>
            <div className='w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center'>
              <Clock className='w-6 h-6 text-amber-600' />
            </div>
            <div>
              <p className='text-sm text-gray-600'>Open for Funding</p>
              <p className='text-xl font-bold text-gray-900'>{openPlans}</p>
            </div>
          </div>
        </div>

        <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center gap-4'>
            <div className='w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center'>
              <Check className='w-6 h-6 text-green-600' />
            </div>
            <div>
              <p className='text-sm text-gray-600'>My Commitments</p>
              <p className='text-xl font-bold text-gray-900'>{myCommitments}</p>
            </div>
          </div>
        </div>

        <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center gap-4'>
            <div className='w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center'>
              <DollarSign className='w-6 h-6 text-indigo-600' />
            </div>
            <div>
              <p className='text-sm text-gray-600'>Total Committed</p>
              <p className='text-xl font-bold text-gray-900'>
                ${totalCommittedByMe.toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className='flex flex-col sm:flex-row gap-4'>
        <div className='relative flex-1'>
          <Search className='absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400' />
          <input
            type='text'
            placeholder='Search by farmer, region, or plan title...'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className='w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500'
          />
        </div>
        <div className='flex gap-2'>
          <button
            onClick={() => setStatusFilter('')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              !statusFilter
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setStatusFilter('SUBMITTED')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              statusFilter === 'SUBMITTED'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            Open
          </button>
          <button
            onClick={() => setStatusFilter('PARTIALLY_FUNDED')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              statusFilter === 'PARTIALLY_FUNDED'
                ? 'bg-amber-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            Partial
          </button>
        </div>
      </div>

      {/* Plans List */}
      {filteredPlans.length === 0 ? (
        <div className='bg-gray-50 rounded-lg p-8 text-center'>
          <FileText className='w-12 h-12 text-gray-400 mx-auto mb-4' />
          <h3 className='font-medium text-gray-900'>No Budget Plans Found</h3>
          <p className='text-gray-600 mt-2'>
            {search || statusFilter
              ? 'Try adjusting your filters'
              : 'No farmers have submitted budget plans yet'}
          </p>
        </div>
      ) : (
        <div className='space-y-4'>
          {filteredPlans.map((plan) => {
            const isExpanded = expandedId === plan.id;
            const status = statusConfig[plan.status] || statusConfig.SUBMITTED;
            const canCommit =
              ['SUBMITTED', 'PARTIALLY_FUNDED'].includes(plan.status) &&
              !plan.myCommitment;

            return (
              <div
                key={plan.id}
                className='bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden'
              >
                {/* Plan Header */}
                <div
                  className='p-6 cursor-pointer'
                  onClick={() => setExpandedId(isExpanded ? null : plan.id)}
                >
                  <div className='flex items-start justify-between'>
                    <div className='flex-1'>
                      <div className='flex items-center gap-3 mb-2'>
                        <h3 className='text-lg font-semibold text-gray-900'>
                          {plan.title}
                        </h3>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${status.bg} ${status.color}`}
                        >
                          {status.label}
                        </span>
                        {plan.myCommitment && (
                          <span className='px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700'>
                            ✓ You Committed
                          </span>
                        )}
                      </div>
                      <div className='flex items-center gap-4 text-sm text-gray-600'>
                        <span className='flex items-center gap-1'>
                          <Users className='w-4 h-4' />
                          {plan.farmer.user.name || 'Farmer'}
                        </span>
                        <span className='flex items-center gap-1'>
                          <MapPin className='w-4 h-4' />
                          {plan.farmer.district}, {plan.farmer.region}
                        </span>
                        <span>{plan.farmer.farmSizeHa} ha</span>
                        <span>{plan.season.name}</span>
                      </div>
                    </div>
                    <div className='flex items-center gap-4'>
                      <div className='text-right'>
                        <p className='text-sm text-gray-500'>Budget</p>
                        <p className='text-xl font-bold text-gray-900'>
                          ${plan.totalAmount.toLocaleString()}
                        </p>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className='w-5 h-5 text-gray-400' />
                      ) : (
                        <ChevronDown className='w-5 h-5 text-gray-400' />
                      )}
                    </div>
                  </div>

                  {/* Funding Progress */}
                  <div className='mt-4'>
                    <div className='flex justify-between text-xs text-gray-500 mb-1'>
                      <span>
                        {plan.fundingPercent.toFixed(0)}% funded (
                        {
                          plan.commitments.filter(
                            (c) => c.status !== 'CANCELLED'
                          ).length
                        }{' '}
                        investor{plan.commitments.length !== 1 ? 's' : ''})
                      </span>
                      <span>
                        ${plan.remainingAmount.toLocaleString()} remaining
                      </span>
                    </div>
                    <div className='h-2 bg-gray-100 rounded-full overflow-hidden'>
                      <div
                        className={`h-full rounded-full transition-all ${
                          plan.fundingPercent >= 100
                            ? 'bg-green-500'
                            : plan.fundingPercent > 50
                            ? 'bg-blue-500'
                            : 'bg-amber-500'
                        }`}
                        style={{ width: `${plan.fundingPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Expanded Content */}
                {isExpanded && (
                  <div className='border-t border-gray-100 bg-gray-50 p-6'>
                    {plan.description && (
                      <p className='text-gray-700 mb-4'>{plan.description}</p>
                    )}

                    {/* Budget Breakdown */}
                    <h4 className='font-semibold text-gray-900 mb-3'>
                      Budget Breakdown
                    </h4>
                    <div className='grid grid-cols-2 md:grid-cols-4 gap-3 mb-6'>
                      {Object.entries(
                        plan.items.reduce((acc, item) => {
                          const cat = item.category;
                          acc[cat] =
                            (acc[cat] || 0) + item.amount * item.quantity;
                          return acc;
                        }, {} as Record<string, number>)
                      ).map(([category, total]) => (
                        <div
                          key={category}
                          className='bg-white rounded-lg p-3 border border-gray-200'
                        >
                          <div className='flex items-center gap-2 mb-1'>
                            <span className='text-xl'>
                              {categoryIcons[category] || '📦'}
                            </span>
                            <span className='text-sm text-gray-600'>
                              {category}
                            </span>
                          </div>
                          <p className='font-semibold text-gray-900'>
                            ${total.toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Items Detail */}
                    <h4 className='font-semibold text-gray-900 mb-3'>
                      Item Details
                    </h4>
                    <div className='bg-white rounded-lg border border-gray-200 divide-y mb-6'>
                      {plan.items.map((item, i) => (
                        <div
                          key={i}
                          className='p-3 flex items-center justify-between'
                        >
                          <div className='flex items-center gap-3'>
                            <span className='text-xl'>
                              {categoryIcons[item.category] || '📦'}
                            </span>
                            <div>
                              <p className='font-medium text-gray-900'>
                                {item.description}
                              </p>
                              <p className='text-sm text-gray-500'>
                                Qty: {item.quantity}
                              </p>
                            </div>
                          </div>
                          <p className='font-semibold text-gray-900'>
                            ${(item.amount * item.quantity).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Other Commitments */}
                    {plan.commitments.length > 0 && (
                      <>
                        <h4 className='font-semibold text-gray-900 mb-3'>
                          Current Commitments
                        </h4>
                        <div className='space-y-2 mb-6'>
                          {plan.commitments.map((c) => (
                            <div
                              key={c.id}
                              className='bg-white rounded-lg p-3 border border-gray-200 flex items-center justify-between'
                            >
                              <div className='flex items-center gap-3'>
                                <div
                                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                    c.status === 'CONFIRMED' ||
                                    c.status === 'DISBURSED'
                                      ? 'bg-green-100'
                                      : 'bg-amber-100'
                                  }`}
                                >
                                  {c.status === 'CONFIRMED' ||
                                  c.status === 'DISBURSED' ? (
                                    <Check className='w-4 h-4 text-green-600' />
                                  ) : (
                                    <Clock className='w-4 h-4 text-amber-600' />
                                  )}
                                </div>
                                <div>
                                  <p className='font-medium text-gray-900'>
                                    {c.investor.companyName ||
                                      c.investor.user.name ||
                                      'Investor'}
                                  </p>
                                  <p className='text-sm text-gray-500'>
                                    {c.status}
                                  </p>
                                </div>
                              </div>
                              <div className='text-right'>
                                <p className='font-semibold text-gray-900'>
                                  ${c.amount.toLocaleString()}
                                </p>
                                <p className='text-sm text-gray-500'>
                                  {c.sharePercent.toFixed(1)}%
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* Action Buttons */}
                    <div className='flex gap-3'>
                      {canCommit && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowCommitModal(plan);
                            setCommitAmount('');
                            setCommitMessage('');
                          }}
                          className='flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700'
                        >
                          <DollarSign className='w-5 h-5' />
                          Commit to Fund
                        </button>
                      )}
                      {plan.myCommitment && (
                        <div className='flex items-center gap-3'>
                          <div
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                              plan.myCommitment.status === 'DISBURSED'
                                ? 'bg-green-50 text-green-700'
                                : plan.myCommitment.status === 'CONFIRMED'
                                ? 'bg-blue-50 text-blue-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {plan.myCommitment.status === 'DISBURSED' ? (
                              <Check className='w-5 h-5' />
                            ) : plan.myCommitment.status === 'CONFIRMED' ? (
                              <DollarSign className='w-5 h-5' />
                            ) : (
                              <Clock className='w-5 h-5' />
                            )}
                            <span>
                              ${plan.myCommitment.amount.toLocaleString()} (
                              {plan.myCommitment.sharePercent.toFixed(1)}%)
                              {' - '}
                              {plan.myCommitment.status === 'DISBURSED'
                                ? 'Disbursed'
                                : plan.myCommitment.status === 'CONFIRMED'
                                ? 'Confirmed'
                                : 'Pending'}
                            </span>
                          </div>

                          {/* Action buttons based on status */}
                          {plan.myCommitment.status === 'PENDING' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleConfirm(plan.myCommitment!.id);
                              }}
                              disabled={actionLoading === plan.myCommitment.id}
                              className='flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50'
                            >
                              {actionLoading === plan.myCommitment.id ? (
                                <Loader2 className='w-4 h-4 animate-spin' />
                              ) : (
                                <Check className='w-4 h-4' />
                              )}
                              Confirm
                            </button>
                          )}

                          {plan.myCommitment.status === 'CONFIRMED' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDisburse(plan.myCommitment!.id);
                              }}
                              disabled={actionLoading === plan.myCommitment.id}
                              className='flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50'
                            >
                              {actionLoading === plan.myCommitment.id ? (
                                <Loader2 className='w-4 h-4 animate-spin' />
                              ) : (
                                <Send className='w-4 h-4' />
                              )}
                              Disburse Funds
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Commit Modal */}
      {showCommitModal && (
        <div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
          <div className='bg-white rounded-xl max-w-md w-full p-6'>
            <div className='flex items-center justify-between mb-6'>
              <h3 className='text-lg font-semibold'>Commit to Budget Plan</h3>
              <button
                onClick={() => setShowCommitModal(null)}
                className='p-2 hover:bg-gray-100 rounded-lg'
              >
                <X className='w-5 h-5' />
              </button>
            </div>

            <div className='space-y-4'>
              <div className='bg-gray-50 rounded-lg p-4'>
                <h4 className='font-medium text-gray-900'>
                  {showCommitModal.title}
                </h4>
                <p className='text-sm text-gray-600'>
                  {showCommitModal.farmer.user.name} •{' '}
                  {showCommitModal.farmer.district}
                </p>
                <div className='mt-2 flex justify-between text-sm'>
                  <span>Total Budget:</span>
                  <span className='font-semibold'>
                    ${showCommitModal.totalAmount.toLocaleString()}
                  </span>
                </div>
                <div className='flex justify-between text-sm text-green-700'>
                  <span>Remaining:</span>
                  <span className='font-semibold'>
                    ${showCommitModal.remainingAmount.toLocaleString()}
                  </span>
                </div>
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Amount to Commit (USD) *
                </label>
                <input
                  type='number'
                  value={commitAmount}
                  onChange={(e) => setCommitAmount(e.target.value)}
                  placeholder={`Max: ${showCommitModal.remainingAmount.toLocaleString()}`}
                  max={showCommitModal.remainingAmount}
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500'
                />
                {commitAmount && (
                  <p className='text-sm text-gray-500 mt-1'>
                    This is{' '}
                    {(
                      (parseFloat(commitAmount) / showCommitModal.totalAmount) *
                      100
                    ).toFixed(1)}
                    % of the total budget
                  </p>
                )}
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Message to Farmer (optional)
                </label>
                <textarea
                  value={commitMessage}
                  onChange={(e) => setCommitMessage(e.target.value)}
                  placeholder='Add a note to the farmer...'
                  rows={2}
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500'
                />
              </div>

              <div className='p-3 bg-amber-50 rounded-lg text-sm text-amber-800'>
                💡 Your commitment will be pending until you confirm and
                disburse the funds.
              </div>

              <div className='flex gap-3 pt-4'>
                <button
                  onClick={() => setShowCommitModal(null)}
                  className='flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50'
                >
                  Cancel
                </button>
                <button
                  onClick={handleCommit}
                  disabled={submitting || !commitAmount}
                  className='flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2'
                >
                  {submitting ? (
                    <>
                      <Loader2 className='w-4 h-4 animate-spin' />
                      Committing...
                    </>
                  ) : (
                    <>
                      <Send className='w-4 h-4' />
                      Commit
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
