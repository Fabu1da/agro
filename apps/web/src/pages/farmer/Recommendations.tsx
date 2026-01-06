import { useEffect, useState } from 'react';
import { recommendations, farmProfile } from '../../lib/api';
import {
  Loader2,
  Sprout,
  RefreshCw,
  AlertTriangle,
  Trash2,
  CheckCircle,
  AlertCircle,
  Info,
} from 'lucide-react';
import { format } from 'date-fns';

interface CropSelection {
  cropId: string;
  cropName: string;
  variety?: string;
  allocatedHa: number;
  riskLevel: string;
  selected: boolean;
}

interface FarmLimits {
  farmSizeHa: number;
  maxCrops: number;
  recommendation: string;
  requiresCompatibilityCheck: boolean;
}

interface CropCompatibility {
  id: string;
  primaryCrop: { id: string; name: string; variety?: string };
  companionCrop: { id: string; name: string; variety?: string };
  benefit: string;
}

export default function Recommendations() {
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [recList, setRecList] = useState<any[]>([]);
  const [selectedRec, setSelectedRec] = useState<any>(null);
  const [error, setError] = useState('');

  // Crop confirmation state
  const [farmLimits, setFarmLimits] = useState<FarmLimits | null>(null);
  const [compatibilities, setCompatibilities] = useState<CropCompatibility[]>(
    []
  );
  const [cropSelections, setCropSelections] = useState<CropSelection[]>([]);
  const [confirmations, setConfirmations] = useState<any[]>([]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  useEffect(() => {
    loadData();
    loadFarmLimits();
  }, []);

  const loadData = async () => {
    try {
      const [profileRes, recsRes] = await Promise.all([
        farmProfile.get().catch(() => null),
        recommendations.list().catch(() => null),
      ]);

      setProfile(profileRes?.data?.data);
      setRecList(recsRes?.data?.data || []);

      // Load latest recommendation details
      if (recsRes?.data?.data?.length > 0) {
        const latestRes = await recommendations.latest();
        setSelectedRec(latestRes?.data?.data);

        // Load confirmations for the latest recommendation
        if (latestRes?.data?.data?.id) {
          const confirmRes = await recommendations.getConfirmations(
            latestRes.data.data.id
          );
          setConfirmations(confirmRes?.data?.data || []);
        }
      } else {
        setSelectedRec(null);
      }
    } catch (err) {
      console.error('Failed to load data', err);
    } finally {
      setLoading(false);
    }
  };

  const loadFarmLimits = async () => {
    try {
      const [limitsRes, compatRes] = await Promise.all([
        recommendations.getFarmLimits().catch(() => null),
        recommendations.getCropCompatibility().catch(() => null),
      ]);
      setFarmLimits(limitsRes?.data?.data);
      setCompatibilities(compatRes?.data?.data || []);
    } catch (err) {
      console.error('Failed to load farm limits', err);
    }
  };

  const openConfirmModal = () => {
    if (!selectedRec?.topCrops) return;

    // Initialize crop selections from recommendation
    const initialSelections: CropSelection[] = (
      selectedRec.topCrops as any[]
    ).map((crop: any) => ({
      cropId: crop.cropId,
      cropName: crop.cropName,
      variety: crop.variety,
      allocatedHa: 0,
      riskLevel: crop.riskLevel,
      selected: false,
    }));

    // Pre-select if already confirmed
    if (confirmations.length > 0) {
      confirmations.forEach((conf: any) => {
        const selection = initialSelections.find(
          (s) => s.cropId === conf.cropId
        );
        if (selection) {
          selection.selected = true;
          selection.allocatedHa = conf.allocatedHa;
        }
      });
    }

    setCropSelections(initialSelections);
    setShowConfirmModal(true);
  };

  const toggleCropSelection = (cropId: string) => {
    setCropSelections((prev) => {
      const selectedCount = prev.filter(
        (c) => c.selected && c.cropId !== cropId
      ).length;
      const crop = prev.find((c) => c.cropId === cropId);
      const willBeSelected = !crop?.selected;

      // Check max crops limit
      if (willBeSelected && selectedCount >= (farmLimits?.maxCrops || 1)) {
        setError(
          `You can only select up to ${
            farmLimits?.maxCrops || 1
          } crop(s) for your farm size`
        );
        return prev;
      }

      setError('');
      return prev.map((c) =>
        c.cropId === cropId
          ? { ...c, selected: !c.selected, allocatedHa: !c.selected ? 0.25 : 0 }
          : c
      );
    });
  };

  const updateAllocatedHa = (cropId: string, value: number) => {
    setCropSelections((prev) =>
      prev.map((c) => (c.cropId === cropId ? { ...c, allocatedHa: value } : c))
    );
  };

  const getCompatibleCrops = (cropId: string): string[] => {
    return compatibilities
      .filter(
        (c) => c.primaryCrop.id === cropId || c.companionCrop.id === cropId
      )
      .map((c) =>
        c.primaryCrop.id === cropId ? c.companionCrop.name : c.primaryCrop.name
      );
  };

  const handleConfirmCrops = async () => {
    const selectedCrops = cropSelections.filter((c) => c.selected);

    if (selectedCrops.length === 0) {
      setError('Please select at least one crop');
      return;
    }

    // Validate total hectares
    const totalHa = selectedCrops.reduce((sum, c) => sum + c.allocatedHa, 0);
    if (farmLimits && totalHa > farmLimits.farmSizeHa) {
      setError(
        `Total allocated area (${totalHa} ha) exceeds your farm size (${farmLimits.farmSizeHa} ha)`
      );
      return;
    }

    setConfirming(true);
    setError('');

    try {
      await recommendations.confirmCrops(
        selectedRec.id,
        selectedCrops.map((c) => ({
          cropId: c.cropId,
          allocatedHa: c.allocatedHa,
        }))
      );

      setShowConfirmModal(false);
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to confirm crops');
    } finally {
      setConfirming(false);
    }
  };

  const handleGenerate = async () => {
    setError('');
    setGenerating(true);

    try {
      const res = await recommendations.generate();
      setSelectedRec(res.data.data);
      setConfirmations([]); // Reset confirmations for new recommendation
      loadData();
    } catch (err: any) {
      setError(
        err.response?.data?.error || 'Failed to generate recommendations'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (
      !confirm(
        'Delete this recommendation? This will also remove all associated task plans.'
      )
    )
      return;

    setDeleting(id);
    setError('');

    try {
      await recommendations.delete(id);
      if (selectedRec?.id === id) {
        setSelectedRec(null);
      }
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete recommendation');
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div className='flex items-center justify-center h-64'>
        <Loader2 className='w-8 h-8 animate-spin text-primary-600' />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className='bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center'>
        <AlertTriangle className='w-12 h-12 text-yellow-500 mx-auto mb-4' />
        <h2 className='text-lg font-semibold text-yellow-900'>
          Profile Required
        </h2>
        <p className='text-yellow-700 mt-2'>
          Please set up your farm profile before generating recommendations.
        </p>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>
            Seasonal Recommendations
          </h1>
          <p className='text-gray-600 mt-1'>
            AI-powered crop recommendations for your farm
          </p>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className='flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 disabled:opacity-50'
        >
          {generating ? (
            <Loader2 className='w-4 h-4 animate-spin' />
          ) : (
            <RefreshCw className='w-4 h-4' />
          )}
          Generate New Plan
        </button>
      </div>

      {error && (
        <div className='bg-red-50 text-red-700 p-3 rounded-lg text-sm'>
          {error}
        </div>
      )}

      {/* Past Recommendations */}
      {recList.length > 0 && (
        <div className='bg-white rounded-lg shadow'>
          <div className='p-4 border-b flex items-center justify-between'>
            <h2 className='font-semibold text-gray-900'>
              Recommendation History
            </h2>
            <span className='text-sm text-gray-500'>
              {recList.length} plan{recList.length !== 1 ? 's' : ''}
            </span>
          </div>
          <div className='divide-y'>
            {recList.map((rec: any) => (
              <div
                key={rec.id}
                className={`flex items-center justify-between p-4 hover:bg-gray-50 ${
                  selectedRec?.id === rec.id ? 'bg-primary-50' : ''
                }`}
              >
                <button
                  onClick={() => {
                    recommendations.latest().then((res) => {
                      setSelectedRec(res.data.data);
                    });
                  }}
                  className='flex-1 text-left'
                >
                  <div className='flex items-center justify-between'>
                    <div>
                      <p className='font-medium'>
                        {rec.season?.name || 'Season Plan'}
                      </p>
                      <p className='text-sm text-gray-500'>
                        {format(new Date(rec.createdAt), 'PPP')}
                      </p>
                    </div>
                    <span className='text-sm text-primary-600'>
                      {(rec.topCrops as any[])?.length || 0} crops
                    </span>
                  </div>
                </button>
                <button
                  onClick={(e) => handleDelete(rec.id, e)}
                  disabled={deleting === rec.id}
                  className='ml-4 p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50'
                  title='Delete recommendation'
                >
                  {deleting === rec.id ? (
                    <Loader2 className='w-4 h-4 animate-spin' />
                  ) : (
                    <Trash2 className='w-4 h-4' />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Selected Recommendation Details */}
      {selectedRec && (
        <div className='space-y-6'>
          {/* Farm Size Info & Confirm Button */}
          {farmLimits && (
            <div className='bg-gradient-to-r from-primary-50 to-green-50 rounded-xl p-4 border border-primary-100'>
              <div className='flex items-center justify-between flex-wrap gap-4'>
                <div className='flex items-center gap-3'>
                  <Info className='w-5 h-5 text-primary-600' />
                  <div>
                    <p className='font-medium text-gray-900'>
                      Farm Size: {farmLimits.farmSizeHa} hectares
                    </p>
                    <p className='text-sm text-gray-600'>
                      You can grow up to {farmLimits.maxCrops} crop(s) -{' '}
                      {farmLimits.recommendation}
                    </p>
                  </div>
                </div>
                <button
                  onClick={openConfirmModal}
                  className='flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700'
                >
                  <CheckCircle className='w-4 h-4' />
                  Confirm My Crops
                </button>
              </div>

              {/* Show current confirmations */}
              {confirmations.length > 0 && (
                <div className='mt-4 pt-4 border-t border-primary-200'>
                  <p className='text-sm font-medium text-gray-700 mb-2'>
                    ✓ Confirmed crops for this season:
                  </p>
                  <div className='flex flex-wrap gap-2'>
                    {confirmations.map((conf: any) => (
                      <span
                        key={conf.id}
                        className='inline-flex items-center gap-2 px-3 py-1.5 bg-white rounded-full border border-green-200 text-sm'
                      >
                        <CheckCircle className='w-4 h-4 text-green-600' />
                        <span className='font-medium'>{conf.crop?.name}</span>
                        {conf.crop?.variety && (
                          <span className='text-gray-500'>
                            ({conf.crop.variety})
                          </span>
                        )}
                        <span className='text-green-600 font-medium'>
                          {conf.allocatedHa} ha
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Recommended Crops */}
          <div className='bg-white rounded-lg shadow'>
            <div className='p-4 border-b flex items-center gap-3'>
              <Sprout className='w-5 h-5 text-primary-600' />
              <h2 className='font-semibold text-gray-900'>Recommended Crops</h2>
            </div>
            <div className='p-4 space-y-3'>
              {(selectedRec.topCrops as any[])?.map((crop: any, i: number) => {
                const isConfirmed = confirmations.some(
                  (c: any) => c.cropId === crop.cropId
                );
                const compatible = getCompatibleCrops(crop.cropId);

                return (
                  <div
                    key={i}
                    className={`p-4 rounded-lg ${
                      isConfirmed
                        ? 'bg-green-50 border-2 border-green-200'
                        : 'bg-gray-50'
                    }`}
                  >
                    <div className='flex items-start justify-between'>
                      <div>
                        <div className='flex items-center gap-2'>
                          {isConfirmed && (
                            <CheckCircle className='w-5 h-5 text-green-600' />
                          )}
                          <h3 className='font-medium text-gray-900'>
                            {i + 1}. {crop.cropName}
                            {crop.variety && (
                              <span className='text-gray-500'>
                                {' '}
                                ({crop.variety})
                              </span>
                            )}
                          </h3>
                        </div>
                        <p className='text-sm text-gray-600 mt-1'>
                          Days to maturity: {crop.daysToMaturity}
                        </p>
                        {crop.notes && (
                          <p className='text-sm text-gray-600 mt-1'>
                            {crop.notes}
                          </p>
                        )}
                        {compatible.length > 0 && (
                          <p className='text-sm text-primary-600 mt-2'>
                            🌱 Can be intercropped with: {compatible.join(', ')}
                          </p>
                        )}
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-medium ${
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
                  </div>
                );
              })}
            </div>
          </div>

          {/* Crop Confirmation Modal */}
          {showConfirmModal && (
            <div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
              <div className='bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-hidden'>
                <div className='p-6 bg-gradient-to-r from-primary-500 to-primary-600'>
                  <h3 className='text-xl font-semibold text-white'>
                    Confirm Your Crops
                  </h3>
                  <p className='text-primary-100 mt-1'>
                    Select which crops you will farm this season
                  </p>
                </div>

                <div className='p-6 space-y-4 max-h-96 overflow-y-auto'>
                  {farmLimits && (
                    <div className='bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm'>
                      <p className='font-medium text-blue-800'>
                        <Info className='w-4 h-4 inline mr-1' />
                        Farm: {farmLimits.farmSizeHa} ha • Max{' '}
                        {farmLimits.maxCrops} crop(s)
                      </p>
                      {farmLimits.requiresCompatibilityCheck && (
                        <p className='text-blue-700 mt-1'>
                          <AlertCircle className='w-4 h-4 inline mr-1' />
                          Multiple crops must be compatible for intercropping
                        </p>
                      )}
                    </div>
                  )}

                  {cropSelections.map((crop) => {
                    const compatible = getCompatibleCrops(crop.cropId);
                    return (
                      <div
                        key={crop.cropId}
                        className={`p-4 rounded-xl border-2 transition-all ${
                          crop.selected
                            ? 'border-primary-500 bg-primary-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className='flex items-center gap-3'>
                          <input
                            type='checkbox'
                            checked={crop.selected}
                            onChange={() => toggleCropSelection(crop.cropId)}
                            className='w-5 h-5 text-primary-600 rounded border-gray-300'
                          />
                          <div className='flex-1'>
                            <p className='font-medium text-gray-900'>
                              {crop.cropName}
                              {crop.variety && (
                                <span className='text-gray-500'>
                                  {' '}
                                  ({crop.variety})
                                </span>
                              )}
                            </p>
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full ${
                                crop.riskLevel === 'LOW'
                                  ? 'bg-green-100 text-green-700'
                                  : crop.riskLevel === 'MEDIUM'
                                  ? 'bg-yellow-100 text-yellow-700'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {crop.riskLevel} Risk
                            </span>
                            {compatible.length > 0 && (
                              <p className='text-xs text-primary-600 mt-1'>
                                Compatible with: {compatible.join(', ')}
                              </p>
                            )}
                          </div>
                        </div>

                        {crop.selected && (
                          <div className='mt-3 pl-8'>
                            <label className='text-sm text-gray-600'>
                              Allocate hectares:
                            </label>
                            <div className='flex items-center gap-2 mt-1'>
                              <input
                                type='number'
                                min='0.1'
                                max={farmLimits?.farmSizeHa || 10}
                                step='0.1'
                                value={crop.allocatedHa}
                                onChange={(e) =>
                                  updateAllocatedHa(
                                    crop.cropId,
                                    parseFloat(e.target.value) || 0
                                  )
                                }
                                className='w-24 px-3 py-1.5 border border-gray-300 rounded-lg text-sm'
                              />
                              <span className='text-sm text-gray-500'>ha</span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className='p-4 border-t bg-gray-50 flex items-center justify-between'>
                  <div className='text-sm text-gray-600'>
                    Selected: {cropSelections.filter((c) => c.selected).length}{' '}
                    crop(s)
                    {' • '}
                    Total:{' '}
                    {cropSelections
                      .filter((c) => c.selected)
                      .reduce((s, c) => s + c.allocatedHa, 0)
                      .toFixed(1)}{' '}
                    ha
                  </div>
                  <div className='flex gap-3'>
                    <button
                      onClick={() => setShowConfirmModal(false)}
                      className='px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg'
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleConfirmCrops}
                      disabled={confirming}
                      className='px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 disabled:opacity-50'
                    >
                      {confirming ? (
                        <Loader2 className='w-5 h-5 animate-spin' />
                      ) : (
                        'Confirm Selection'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Task Plans */}
          {selectedRec.taskPlans && selectedRec.taskPlans.length > 0 && (
            <div className='bg-white rounded-lg shadow'>
              <div className='p-4 border-b'>
                <h2 className='font-semibold text-gray-900'>Task Plans</h2>
              </div>
              <div className='overflow-x-auto'>
                <table className='w-full'>
                  <thead className='bg-gray-50'>
                    <tr>
                      <th className='px-4 py-3 text-left text-sm font-medium text-gray-700'>
                        Crop
                      </th>
                      <th className='px-4 py-3 text-left text-sm font-medium text-gray-700'>
                        Week
                      </th>
                      <th className='px-4 py-3 text-left text-sm font-medium text-gray-700'>
                        Task
                      </th>
                      <th className='px-4 py-3 text-left text-sm font-medium text-gray-700'>
                        Due Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className='divide-y'>
                    {selectedRec.taskPlans.map((task: any) => (
                      <tr key={task.id} className='hover:bg-gray-50'>
                        <td className='px-4 py-3 text-sm'>{task.crop?.name}</td>
                        <td className='px-4 py-3 text-sm'>
                          Week {task.weekNumber}
                        </td>
                        <td className='px-4 py-3'>
                          <p className='text-sm font-medium'>{task.taskName}</p>
                          <p className='text-xs text-gray-500'>
                            {task.instructions}
                          </p>
                        </td>
                        <td className='px-4 py-3 text-sm'>
                          {format(new Date(task.dueDate), 'MMM d, yyyy')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {!selectedRec && recList.length === 0 && (
        <div className='bg-gray-50 rounded-lg p-8 text-center'>
          <Sprout className='w-12 h-12 text-gray-400 mx-auto mb-4' />
          <h3 className='font-medium text-gray-900'>No Recommendations Yet</h3>
          <p className='text-gray-600 mt-2'>
            Click "Generate New Plan" to get personalized crop recommendations
            for your farm.
          </p>
        </div>
      )}
    </div>
  );
}
