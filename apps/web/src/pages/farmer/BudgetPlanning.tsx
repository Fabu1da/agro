import { useEffect, useState } from 'react';
import { budgetPlans, seasons } from '../../lib/api';
import {
  Loader2,
  Plus,
  X,
  FileText,
  Send,
  Trash2,
  ChevronDown,
  ChevronUp,
  DollarSign,
  Users,
  Check,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { format } from 'date-fns';

interface BudgetItem {
  id?: string;
  category: string;
  description: string;
  amount: number;
  quantity: number;
  unitPrice?: number;
  notes?: string;
}

interface Commitment {
  id: string;
  amount: number;
  sharePercent: number;
  status: string;
  message?: string;
  committedAt: string;
  investor: {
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
  createdAt: string;
  season: { id: string; name: string };
  items: BudgetItem[];
  commitments: Commitment[];
  totalCommitted: number;
  fundingPercent: number;
  remainingAmount: number;
}

interface Season {
  id: string;
  name: string;
}

interface Category {
  value: string;
  label: string;
  icon: string;
}

const statusConfig: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  DRAFT: { label: 'Draft', color: 'text-gray-600', bg: 'bg-gray-100' },
  SUBMITTED: {
    label: 'Awaiting Investors',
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
  COMPLETED: { label: 'Completed', color: 'text-gray-600', bg: 'bg-gray-100' },
  CANCELLED: { label: 'Cancelled', color: 'text-red-600', bg: 'bg-red-100' },
};

export default function BudgetPlanning() {
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<BudgetPlan[]>([]);
  const [seasonList, setSeasonList] = useState<Season[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    seasonId: '',
    title: '',
    description: '',
  });
  const [formItems, setFormItems] = useState<BudgetItem[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [plansRes, seasonsRes, categoriesRes] = await Promise.all([
        budgetPlans.list(),
        seasons.list(),
        budgetPlans.getCategories(),
      ]);
      setPlans(plansRes?.data?.data || []);
      setSeasonList(seasonsRes?.data?.data || []);
      setCategories(categoriesRes?.data?.data || []);
    } catch (err) {
      console.error('Failed to load data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddItem = () => {
    setFormItems([
      ...formItems,
      { category: 'SEEDS', description: '', amount: 0, quantity: 1 },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setFormItems(formItems.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const updated = [...formItems];
    updated[index] = { ...updated[index], [field]: value };
    setFormItems(updated);
  };

  const calculateTotal = () => {
    return formItems.reduce(
      (sum, item) => sum + item.amount * item.quantity,
      0
    );
  };

  const handleCreate = async () => {
    if (!formData.seasonId || !formData.title || formItems.length === 0) {
      alert('Please fill in all required fields and add at least one item');
      return;
    }

    setSubmitting(true);
    try {
      await budgetPlans.create({
        seasonId: formData.seasonId,
        title: formData.title,
        description: formData.description || undefined,
        items: formItems,
      });
      setShowCreateModal(false);
      setFormData({ seasonId: '', title: '', description: '' });
      setFormItems([]);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to create budget plan');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (id: string) => {
    if (
      !confirm(
        'Submit this plan to investors? You cannot edit it after submission.'
      )
    ) {
      return;
    }

    try {
      await budgetPlans.submit(id);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to submit plan');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this budget plan?')) {
      return;
    }

    try {
      await budgetPlans.delete(id);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to delete plan');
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

  if (loading) {
    return (
      <div className='flex items-center justify-center h-64'>
        <Loader2 className='w-8 h-8 animate-spin text-primary-600' />
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Budget Planning</h1>
          <p className='text-gray-600 mt-1'>
            Create budget plans and submit them to investors for funding
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className='flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700'
        >
          <Plus className='w-5 h-5' />
          New Budget Plan
        </button>
      </div>

      {/* Stats */}
      <div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
        <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center gap-4'>
            <div className='w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center'>
              <FileText className='w-6 h-6 text-blue-600' />
            </div>
            <div>
              <p className='text-sm text-gray-600'>Total Plans</p>
              <p className='text-xl font-bold text-gray-900'>{plans.length}</p>
            </div>
          </div>
        </div>

        <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center gap-4'>
            <div className='w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center'>
              <Clock className='w-6 h-6 text-amber-600' />
            </div>
            <div>
              <p className='text-sm text-gray-600'>Awaiting Funding</p>
              <p className='text-xl font-bold text-gray-900'>
                {
                  plans.filter((p) =>
                    ['SUBMITTED', 'PARTIALLY_FUNDED'].includes(p.status)
                  ).length
                }
              </p>
            </div>
          </div>
        </div>

        <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center gap-4'>
            <div className='w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center'>
              <DollarSign className='w-6 h-6 text-green-600' />
            </div>
            <div>
              <p className='text-sm text-gray-600'>Total Committed</p>
              <p className='text-xl font-bold text-gray-900'>
                $
                {plans
                  .reduce((sum, p) => sum + p.totalCommitted, 0)
                  .toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className='bg-white rounded-xl p-6 shadow-sm border border-gray-100'>
          <div className='flex items-center gap-4'>
            <div className='w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center'>
              <Users className='w-6 h-6 text-purple-600' />
            </div>
            <div>
              <p className='text-sm text-gray-600'>Active Investors</p>
              <p className='text-xl font-bold text-gray-900'>
                {
                  new Set(
                    plans.flatMap((p) =>
                      p.commitments.map((c) => c.investor.user.name)
                    )
                  ).size
                }
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Plans List */}
      {plans.length === 0 ? (
        <div className='bg-gray-50 rounded-lg p-8 text-center'>
          <FileText className='w-12 h-12 text-gray-400 mx-auto mb-4' />
          <h3 className='font-medium text-gray-900'>No Budget Plans Yet</h3>
          <p className='text-gray-600 mt-2'>
            Create your first budget plan to start receiving investment from
            investors.
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className='mt-4 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700'
          >
            Create Budget Plan
          </button>
        </div>
      ) : (
        <div className='space-y-4'>
          {plans.map((plan) => {
            const isExpanded = expandedId === plan.id;
            const status = statusConfig[plan.status] || statusConfig.DRAFT;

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
                      </div>
                      <p className='text-gray-600 text-sm mb-2'>
                        {plan.season.name} • {plan.items.length} items
                      </p>
                      {plan.description && (
                        <p className='text-gray-500 text-sm'>
                          {plan.description}
                        </p>
                      )}
                    </div>
                    <div className='flex items-center gap-4'>
                      <div className='text-right'>
                        <p className='text-sm text-gray-500'>Total Budget</p>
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
                  {plan.status !== 'DRAFT' && (
                    <div className='mt-4'>
                      <div className='flex justify-between text-xs text-gray-500 mb-1'>
                        <span>{plan.fundingPercent.toFixed(0)}% funded</span>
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
                  )}
                </div>

                {/* Expanded Content */}
                {isExpanded && (
                  <div className='border-t border-gray-100 bg-gray-50 p-6'>
                    {/* Budget Items */}
                    <h4 className='font-semibold text-gray-900 mb-4'>
                      Budget Items
                    </h4>
                    <div className='space-y-2 mb-6'>
                      {plan.items.map((item, i) => (
                        <div
                          key={i}
                          className='bg-white rounded-lg p-3 border border-gray-200 flex items-center gap-4'
                        >
                          <span className='text-2xl'>
                            {getCategoryIcon(item.category)}
                          </span>
                          <div className='flex-1'>
                            <p className='font-medium text-gray-900'>
                              {item.description}
                            </p>
                            <p className='text-sm text-gray-500'>
                              {getCategoryLabel(item.category)} • Qty:{' '}
                              {item.quantity}
                            </p>
                          </div>
                          <p className='font-semibold text-gray-900'>
                            ${(item.amount * item.quantity).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Investor Commitments */}
                    {plan.commitments.length > 0 && (
                      <>
                        <h4 className='font-semibold text-gray-900 mb-4'>
                          Investor Commitments ({plan.commitments.length})
                        </h4>
                        <div className='space-y-2 mb-6'>
                          {plan.commitments.map((commitment) => (
                            <div
                              key={commitment.id}
                              className='bg-white rounded-lg p-3 border border-gray-200 flex items-center gap-4'
                            >
                              <div
                                className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                  commitment.status === 'CONFIRMED' ||
                                  commitment.status === 'DISBURSED'
                                    ? 'bg-green-100'
                                    : commitment.status === 'CANCELLED'
                                    ? 'bg-red-100'
                                    : 'bg-amber-100'
                                }`}
                              >
                                {commitment.status === 'CONFIRMED' ||
                                commitment.status === 'DISBURSED' ? (
                                  <Check className='w-5 h-5 text-green-600' />
                                ) : commitment.status === 'CANCELLED' ? (
                                  <X className='w-5 h-5 text-red-600' />
                                ) : (
                                  <Clock className='w-5 h-5 text-amber-600' />
                                )}
                              </div>
                              <div className='flex-1'>
                                <p className='font-medium text-gray-900'>
                                  {commitment.investor.companyName ||
                                    commitment.investor.user.name ||
                                    'Anonymous Investor'}
                                </p>
                                <p className='text-sm text-gray-500'>
                                  {format(
                                    new Date(commitment.committedAt),
                                    'MMM d, yyyy'
                                  )}
                                  {commitment.message &&
                                    ` • "${commitment.message}"`}
                                </p>
                              </div>
                              <div className='text-right'>
                                <p className='font-semibold text-gray-900'>
                                  ${commitment.amount.toLocaleString()}
                                </p>
                                <p className='text-sm text-gray-500'>
                                  {commitment.sharePercent.toFixed(1)}%
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* Actions */}
                    <div className='flex items-center gap-3'>
                      {plan.status === 'DRAFT' && (
                        <>
                          <button
                            onClick={() => handleSubmit(plan.id)}
                            className='flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700'
                          >
                            <Send className='w-4 h-4' />
                            Submit to Investors
                          </button>
                          <button
                            onClick={() => handleDelete(plan.id)}
                            className='flex items-center gap-2 px-4 py-2 text-red-600 border border-red-200 rounded-lg hover:bg-red-50'
                          >
                            <Trash2 className='w-4 h-4' />
                            Delete
                          </button>
                        </>
                      )}
                      {plan.status === 'SUBMITTED' &&
                        plan.commitments.length === 0 && (
                          <div className='flex items-center gap-2 text-amber-600'>
                            <AlertCircle className='w-5 h-5' />
                            <span className='text-sm'>
                              Waiting for investor commitments...
                            </span>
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

      {/* Create Modal */}
      {showCreateModal && (
        <div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
          <div className='bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto'>
            <div className='sticky top-0 bg-white border-b p-6 flex items-center justify-between'>
              <h3 className='text-lg font-semibold'>Create Budget Plan</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className='p-2 hover:bg-gray-100 rounded-lg'
              >
                <X className='w-5 h-5' />
              </button>
            </div>

            <div className='p-6 space-y-6'>
              {/* Basic Info */}
              <div className='grid grid-cols-2 gap-4'>
                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-1'>
                    Season *
                  </label>
                  <select
                    value={formData.seasonId}
                    onChange={(e) =>
                      setFormData({ ...formData, seasonId: e.target.value })
                    }
                    className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                  >
                    <option value=''>Select season</option>
                    {seasonList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-1'>
                    Plan Title *
                  </label>
                  <input
                    type='text'
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    placeholder='e.g., Season A Maize Production'
                    className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                  />
                </div>
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder='Briefly describe your farming plan...'
                  rows={2}
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                />
              </div>

              {/* Budget Items */}
              <div>
                <div className='flex items-center justify-between mb-3'>
                  <label className='block text-sm font-medium text-gray-700'>
                    Budget Items
                  </label>
                  <button
                    onClick={handleAddItem}
                    className='text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1'
                  >
                    <Plus className='w-4 h-4' />
                    Add Item
                  </button>
                </div>

                {formItems.length === 0 ? (
                  <div className='bg-gray-50 rounded-lg p-4 text-center text-gray-500'>
                    No items added. Click "Add Item" to start building your
                    budget.
                  </div>
                ) : (
                  <div className='space-y-3'>
                    {formItems.map((item, index) => (
                      <div key={index} className='bg-gray-50 rounded-lg p-4'>
                        <div className='grid grid-cols-12 gap-3'>
                          <div className='col-span-3'>
                            <select
                              value={item.category}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  'category',
                                  e.target.value
                                )
                              }
                              className='w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg'
                            >
                              {categories.map((c) => (
                                <option key={c.value} value={c.value}>
                                  {c.icon} {c.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className='col-span-4'>
                            <input
                              type='text'
                              value={item.description}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  'description',
                                  e.target.value
                                )
                              }
                              placeholder='Description'
                              className='w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg'
                            />
                          </div>
                          <div className='col-span-2'>
                            <input
                              type='number'
                              value={item.amount || ''}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  'amount',
                                  parseFloat(e.target.value) || 0
                                )
                              }
                              placeholder='Amount'
                              className='w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg'
                            />
                          </div>
                          <div className='col-span-2'>
                            <input
                              type='number'
                              value={item.quantity}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  'quantity',
                                  parseInt(e.target.value) || 1
                                )
                              }
                              placeholder='Qty'
                              min={1}
                              className='w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg'
                            />
                          </div>
                          <div className='col-span-1 flex items-center'>
                            <button
                              onClick={() => handleRemoveItem(index)}
                              className='p-1.5 text-red-500 hover:bg-red-50 rounded'
                            >
                              <Trash2 className='w-4 h-4' />
                            </button>
                          </div>
                        </div>
                        <p className='text-right text-sm text-gray-500 mt-2'>
                          Subtotal: $
                          {(item.amount * item.quantity).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Total */}
              <div className='bg-primary-50 rounded-lg p-4 flex items-center justify-between'>
                <span className='font-medium text-primary-900'>
                  Total Budget
                </span>
                <span className='text-2xl font-bold text-primary-900'>
                  ${calculateTotal().toLocaleString()} USD
                </span>
              </div>

              {/* Actions */}
              <div className='flex gap-3 pt-4 border-t'>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className='flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50'
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreate}
                  disabled={submitting}
                  className='flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 flex items-center justify-center gap-2'
                >
                  {submitting ? (
                    <>
                      <Loader2 className='w-4 h-4 animate-spin' />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Check className='w-4 h-4' />
                      Create Plan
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
