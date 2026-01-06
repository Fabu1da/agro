import { useEffect, useState } from 'react';
import { investor } from '../../lib/api';
import {
  Loader2,
  Search,
  MapPin,
  Sprout,
  Plus,
  X,
  ChevronRight,
  DollarSign,
} from 'lucide-react';

interface CropConfirmation {
  id: string;
  allocatedHa: number;
  crop: { id: string; name: string; variety?: string };
}

interface Recommendation {
  id: string;
  seasonId: string;
  createdAt: string;
  topCrops: Array<{
    cropId: string;
    cropName: string;
    variety?: string;
    riskLevel: string;
  }>;
  season?: { name: string };
  cropConfirmations?: CropConfirmation[];
}

interface Farmer {
  id: string;
  region: string;
  district: string;
  sector: string;
  farmSizeHa: number;
  irrigationType: string;
  user: { email: string; phone?: string; createdAt: string };
  plots: any[];
  recommendations: Recommendation[];
  fundAllocations: any[];
}

export default function InvestorFarmers() {
  const [loading, setLoading] = useState(true);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [search, setSearch] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('');
  const [showWithRecommendations, setShowWithRecommendations] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [selectedFarmer, setSelectedFarmer] = useState<Farmer | null>(null);
  const [allocForm, setAllocForm] = useState({
    amount: '',
    purpose: '',
    expectedROI: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showConfirmedOnly, setShowConfirmedOnly] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const res = await investor.farmers();
      setFarmers(res.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load farmers');
    } finally {
      setLoading(false);
    }
  };

  const regions = [...new Set(farmers.map((f) => f.region))];

  // Helper to check if farmer has confirmed crops
  const hasConfirmedCrops = (farmer: Farmer) => {
    return farmer.recommendations.some(
      (rec) => rec.cropConfirmations && rec.cropConfirmations.length > 0
    );
  };

  const filteredFarmers = farmers.filter((farmer) => {
    const matchesSearch =
      farmer.user.email?.toLowerCase().includes(search.toLowerCase()) ||
      farmer.district.toLowerCase().includes(search.toLowerCase()) ||
      farmer.sector.toLowerCase().includes(search.toLowerCase());
    const matchesRegion = !selectedRegion || farmer.region === selectedRegion;
    const matchesRecommendations =
      !showWithRecommendations || farmer.recommendations.length > 0;
    const matchesConfirmed = !showConfirmedOnly || hasConfirmedCrops(farmer);
    return (
      matchesSearch &&
      matchesRegion &&
      matchesRecommendations &&
      matchesConfirmed
    );
  });

  const handleAllocate = (farmer: Farmer) => {
    setSelectedFarmer(farmer);
    setAllocForm({ amount: '', purpose: '', expectedROI: '', notes: '' });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFarmer) return;

    setSubmitting(true);
    setError('');

    try {
      await investor.allocations.create({
        farmerId: selectedFarmer.id,
        amount: parseFloat(allocForm.amount),
        purpose: allocForm.purpose,
        expectedROI: allocForm.expectedROI
          ? parseFloat(allocForm.expectedROI)
          : undefined,
        notes: allocForm.notes || undefined,
      });
      setShowModal(false);
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create allocation');
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getTotalFunding = (farmer: Farmer) => {
    return farmer.fundAllocations.reduce(
      (sum: number, a: any) => sum + a.amount,
      0
    );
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
      <div>
        <h1 className='text-2xl font-bold text-gray-900'>Farmers</h1>
        <p className='text-gray-600 mt-1'>Browse and fund farmers in Rwanda</p>
      </div>

      {error && (
        <div className='bg-red-50 text-red-700 p-3 rounded-lg text-sm'>
          {error}
        </div>
      )}

      {/* Filters */}
      <div className='flex flex-col sm:flex-row gap-4'>
        <div className='flex-1 relative'>
          <Search className='absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400' />
          <input
            type='text'
            placeholder='Search by email, district, sector...'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className='w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500'
          />
        </div>
        <select
          value={selectedRegion}
          onChange={(e) => setSelectedRegion(e.target.value)}
          className='px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500'
        >
          <option value=''>All Regions</option>
          {regions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <button
          onClick={() => setShowWithRecommendations(!showWithRecommendations)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-colors ${
            showWithRecommendations
              ? 'bg-emerald-600 text-white'
              : 'bg-white border border-gray-300 text-gray-700 hover:border-emerald-300'
          }`}
        >
          <Sprout className='w-4 h-4' />
          With Crops
        </button>
        <button
          onClick={() => setShowConfirmedOnly(!showConfirmedOnly)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-colors ${
            showConfirmedOnly
              ? 'bg-green-600 text-white'
              : 'bg-white border border-gray-300 text-gray-700 hover:border-green-300'
          }`}
        >
          ✓ Confirmed
        </button>
      </div>

      {/* Stats */}
      <div className='grid grid-cols-2 sm:grid-cols-5 gap-4'>
        <div className='bg-white rounded-xl p-4 border border-gray-100'>
          <p className='text-sm text-gray-500'>Total Farmers</p>
          <p className='text-2xl font-bold text-gray-900'>{farmers.length}</p>
        </div>
        <div className='bg-white rounded-xl p-4 border border-gray-100'>
          <p className='text-sm text-gray-500'>With Recommendations</p>
          <p className='text-2xl font-bold text-amber-600'>
            {farmers.filter((f) => f.recommendations.length > 0).length}
          </p>
        </div>
        <div className='bg-white rounded-xl p-4 border border-gray-100'>
          <p className='text-sm text-gray-500'>Crops Confirmed</p>
          <p className='text-2xl font-bold text-green-600'>
            {farmers.filter((f) => hasConfirmedCrops(f)).length}
          </p>
        </div>
        <div className='bg-white rounded-xl p-4 border border-gray-100'>
          <p className='text-sm text-gray-500'>Already Funded</p>
          <p className='text-2xl font-bold text-indigo-600'>
            {farmers.filter((f) => f.fundAllocations.length > 0).length}
          </p>
        </div>
        <div className='bg-white rounded-xl p-4 border border-gray-100'>
          <p className='text-sm text-gray-500'>Awaiting Funding</p>
          <p className='text-2xl font-bold text-gray-400'>
            {farmers.filter((f) => f.fundAllocations.length === 0).length}
          </p>
        </div>
      </div>

      {/* Farmer List */}
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
        {filteredFarmers.map((farmer) => (
          <div
            key={farmer.id}
            className='bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-lg transition-shadow'
          >
            <div className='p-5'>
              <div className='flex items-start justify-between mb-3'>
                <div>
                  <h3 className='font-semibold text-gray-900'>
                    {farmer.user.email || farmer.user.phone || 'Unknown'}
                  </h3>
                  <div className='flex items-center gap-1 text-sm text-gray-500 mt-1'>
                    <MapPin className='w-3.5 h-3.5' />
                    {farmer.district}, {farmer.region}
                  </div>
                </div>
                {farmer.fundAllocations.length > 0 && (
                  <span className='px-2 py-1 bg-emerald-100 text-emerald-700 text-xs font-medium rounded-full'>
                    Funded
                  </span>
                )}
              </div>

              <div className='grid grid-cols-2 gap-3 text-sm'>
                <div className='bg-gray-50 rounded-lg p-2'>
                  <p className='text-gray-500 text-xs'>Farm Size</p>
                  <p className='font-medium'>{farmer.farmSizeHa} ha</p>
                </div>
                <div className='bg-gray-50 rounded-lg p-2'>
                  <p className='text-gray-500 text-xs'>Plots</p>
                  <p className='font-medium'>{farmer.plots.length}</p>
                </div>
                <div className='bg-gray-50 rounded-lg p-2'>
                  <p className='text-gray-500 text-xs'>Irrigation</p>
                  <p className='font-medium'>{farmer.irrigationType}</p>
                </div>
                <div className='bg-gray-50 rounded-lg p-2'>
                  <p className='text-gray-500 text-xs'>Total Funded</p>
                  <p className='font-medium text-emerald-600'>
                    {formatCurrency(getTotalFunding(farmer))}
                  </p>
                </div>
              </div>

              {/* Active Crop Recommendations */}
              {farmer.recommendations.length > 0 && (
                <div className='mt-4 space-y-3'>
                  {farmer.recommendations.slice(0, 2).map((rec) => {
                    const hasConfirmations =
                      rec.cropConfirmations && rec.cropConfirmations.length > 0;

                    return (
                      <div
                        key={rec.id}
                        className={`p-3 rounded-xl border ${
                          hasConfirmations
                            ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200'
                            : 'bg-gradient-to-r from-amber-50 to-yellow-50 border-amber-200'
                        }`}
                      >
                        <div className='flex items-center justify-between mb-2'>
                          <p
                            className={`text-xs font-medium ${
                              hasConfirmations
                                ? 'text-green-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {rec.season?.name || 'Current Season'}
                          </p>
                          {hasConfirmations ? (
                            <span className='inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-700 text-xs font-medium rounded-full'>
                              ✓ Confirmed
                            </span>
                          ) : (
                            <span className='inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-medium rounded-full'>
                              Pending Confirmation
                            </span>
                          )}
                        </div>

                        {/* Show confirmed crops if any */}
                        {hasConfirmations && (
                          <div className='mb-2'>
                            <p className='text-xs text-green-600 mb-1'>
                              Farmer will grow:
                            </p>
                            <div className='flex flex-wrap gap-1'>
                              {rec.cropConfirmations!.map((conf) => (
                                <span
                                  key={conf.id}
                                  className='inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 rounded-lg text-xs font-medium border border-green-200'
                                >
                                  <Sprout className='w-3 h-3' />
                                  {conf.crop.name}
                                  {conf.crop.variety && (
                                    <span className='opacity-70'>
                                      ({conf.crop.variety})
                                    </span>
                                  )}
                                  <span className='text-green-600 font-bold'>
                                    {conf.allocatedHa}ha
                                  </span>
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Show recommended crops */}
                        <div>
                          <p className='text-xs text-gray-500 mb-1'>
                            {hasConfirmations
                              ? 'Other recommended options:'
                              : 'Recommended crops:'}
                          </p>
                          <div className='flex flex-wrap gap-1'>
                            {rec.topCrops
                              ?.slice(0, hasConfirmations ? 2 : 3)
                              .map((crop, idx) => {
                                const isConfirmed = rec.cropConfirmations?.some(
                                  (c) => c.crop.name === crop.cropName
                                );
                                if (isConfirmed) return null;

                                return (
                                  <span
                                    key={idx}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                                      crop.riskLevel === 'LOW'
                                        ? 'bg-green-100 text-green-700'
                                        : crop.riskLevel === 'MEDIUM'
                                        ? 'bg-amber-100 text-amber-700'
                                        : 'bg-red-100 text-red-700'
                                    }`}
                                  >
                                    {crop.cropName}
                                    {crop.variety && (
                                      <span className='opacity-70'>
                                        ({crop.variety})
                                      </span>
                                    )}
                                  </span>
                                );
                              })}
                            {!hasConfirmations && rec.topCrops?.length > 3 && (
                              <span className='px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600'>
                                +{rec.topCrops.length - 3} more
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {farmer.recommendations.length === 0 && (
                <div className='mt-3 flex items-center gap-2 text-sm text-gray-400'>
                  <Sprout className='w-4 h-4' />
                  <span>No active recommendations yet</span>
                </div>
              )}
            </div>

            <div className='border-t px-5 py-3 bg-gray-50 flex items-center justify-between'>
              <button
                onClick={() => handleAllocate(farmer)}
                className='flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors'
              >
                <Plus className='w-4 h-4' />
                Allocate Funds
              </button>
              <button className='p-2 text-gray-400 hover:text-indigo-600'>
                <ChevronRight className='w-5 h-5' />
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredFarmers.length === 0 && (
        <div className='text-center py-12 text-gray-500'>
          No farmers found matching your criteria
        </div>
      )}

      {/* Allocation Modal */}
      {showModal && selectedFarmer && (
        <div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
          <div className='bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden'>
            <div className='p-6 bg-gradient-to-r from-indigo-500 to-indigo-600'>
              <div className='flex items-center justify-between'>
                <div className='flex items-center gap-3'>
                  <div className='p-2 bg-white/20 rounded-xl'>
                    <DollarSign className='w-6 h-6 text-white' />
                  </div>
                  <div>
                    <h3 className='text-lg font-semibold text-white'>
                      Allocate Funds
                    </h3>
                    <p className='text-indigo-100 text-sm'>
                      {selectedFarmer.user.email || 'Farmer'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className='p-1 hover:bg-white/20 rounded-lg'
                >
                  <X className='w-5 h-5 text-white' />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className='p-6 space-y-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Amount (USD) *
                </label>
                <input
                  type='number'
                  min='1'
                  step='0.01'
                  value={allocForm.amount}
                  onChange={(e) =>
                    setAllocForm({ ...allocForm, amount: e.target.value })
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500'
                  placeholder='10000'
                  required
                />
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Purpose *
                </label>
                <input
                  type='text'
                  value={allocForm.purpose}
                  onChange={(e) =>
                    setAllocForm({ ...allocForm, purpose: e.target.value })
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500'
                  placeholder='e.g., Maize production Season A 2026'
                  required
                />
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Expected ROI (%)
                </label>
                <input
                  type='number'
                  step='0.1'
                  value={allocForm.expectedROI}
                  onChange={(e) =>
                    setAllocForm({ ...allocForm, expectedROI: e.target.value })
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500'
                  placeholder='15'
                />
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={allocForm.notes}
                  onChange={(e) =>
                    setAllocForm({ ...allocForm, notes: e.target.value })
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500'
                  placeholder='Additional notes...'
                />
              </div>

              <div className='flex gap-3 pt-4'>
                <button
                  type='button'
                  onClick={() => setShowModal(false)}
                  className='flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50'
                >
                  Cancel
                </button>
                <button
                  type='submit'
                  disabled={submitting}
                  className='flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50'
                >
                  {submitting ? (
                    <Loader2 className='w-5 h-5 animate-spin mx-auto' />
                  ) : (
                    'Allocate'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
