import { useEffect, useState } from 'react';
import { admin } from '../../lib/api';
import { Loader2, Plus, Pencil, Trash2, X } from 'lucide-react';

export default function CropRules() {
  const [loading, setLoading] = useState(true);
  const [cropRules, setCropRules] = useState<any[]>([]);
  const [crops, setCrops] = useState<any[]>([]);
  const [seasons, setSeasons] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({
    seasonId: '',
    cropId: '',
    region: '',
    recommendedPlantingWindow: '',
    riskLevel: 'MEDIUM',
    notes: '',
  });
  const [error, setError] = useState('');

  const regions = ['KIGALI', 'EASTERN', 'WESTERN', 'NORTHERN', 'SOUTHERN'];
  const riskLevels = ['LOW', 'MEDIUM', 'HIGH'];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [rulesRes, cropsRes, seasonsRes] = await Promise.all([
        admin.cropRules.list(),
        admin.crops.list(),
        admin.seasons.list(),
      ]);
      setCropRules(rulesRes.data.data || []);
      setCrops(cropsRes.data.data || []);
      setSeasons(seasonsRes.data.data || []);
    } catch (err) {
      console.error('Failed to load data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const data = {
        seasonId: form.seasonId,
        cropId: form.cropId,
        region: form.region,
        recommendedPlantingWindow: form.recommendedPlantingWindow,
        riskLevel: form.riskLevel,
        notes: form.notes || undefined,
      };

      if (editing) {
        await admin.cropRules.update(editing.id, data);
      } else {
        await admin.cropRules.create(data);
      }
      setShowModal(false);
      setEditing(null);
      resetForm();
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to save');
    }
  };

  const resetForm = () => {
    setForm({
      seasonId: '',
      cropId: '',
      region: '',
      recommendedPlantingWindow: '',
      riskLevel: 'MEDIUM',
      notes: '',
    });
  };

  const handleEdit = (rule: any) => {
    setEditing(rule);
    setForm({
      seasonId: rule.seasonId,
      cropId: rule.cropId,
      region: rule.region,
      recommendedPlantingWindow: rule.recommendedPlantingWindow,
      riskLevel: rule.riskLevel,
      notes: rule.notes || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this crop rule?')) return;
    try {
      await admin.cropRules.delete(id);
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete');
    }
  };

  const getCropName = (id: string) =>
    crops.find((c) => c.id === id)?.name || '-';
  const getSeasonName = (id: string) =>
    seasons.find((s) => s.id === id)?.name || '-';

  const getRiskBadge = (level: string) => {
    const colors: Record<string, string> = {
      LOW: 'bg-green-100 text-green-800',
      MEDIUM: 'bg-yellow-100 text-yellow-800',
      HIGH: 'bg-red-100 text-red-800',
    };
    return colors[level] || 'bg-gray-100 text-gray-800';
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
        <h1 className='text-2xl font-bold text-gray-900'>Crop Rules</h1>
        <button
          onClick={() => {
            setEditing(null);
            resetForm();
            setShowModal(true);
          }}
          className='flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700'
        >
          <Plus className='w-4 h-4' />
          Add Rule
        </button>
      </div>

      {error && (
        <div className='bg-red-50 text-red-700 p-3 rounded-lg text-sm'>
          {error}
        </div>
      )}

      <div className='bg-white rounded-lg shadow overflow-hidden'>
        <table className='w-full'>
          <thead className='bg-gray-50'>
            <tr>
              <th className='px-4 py-3 text-left text-sm font-medium text-gray-700'>
                Season
              </th>
              <th className='px-4 py-3 text-left text-sm font-medium text-gray-700'>
                Crop
              </th>
              <th className='px-4 py-3 text-left text-sm font-medium text-gray-700'>
                Region
              </th>
              <th className='px-4 py-3 text-left text-sm font-medium text-gray-700'>
                Planting Window
              </th>
              <th className='px-4 py-3 text-left text-sm font-medium text-gray-700'>
                Risk
              </th>
              <th className='px-4 py-3 text-right text-sm font-medium text-gray-700'>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className='divide-y'>
            {cropRules.map((rule: any) => (
              <tr key={rule.id} className='hover:bg-gray-50'>
                <td className='px-4 py-3'>{getSeasonName(rule.seasonId)}</td>
                <td className='px-4 py-3 font-medium'>
                  {getCropName(rule.cropId)}
                </td>
                <td className='px-4 py-3'>{rule.region}</td>
                <td className='px-4 py-3'>{rule.recommendedPlantingWindow}</td>
                <td className='px-4 py-3'>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${getRiskBadge(
                      rule.riskLevel
                    )}`}
                  >
                    {rule.riskLevel}
                  </span>
                </td>
                <td className='px-4 py-3 text-right'>
                  <button
                    onClick={() => handleEdit(rule)}
                    className='p-1 text-gray-500 hover:text-primary-600'
                  >
                    <Pencil className='w-4 h-4' />
                  </button>
                  <button
                    onClick={() => handleDelete(rule.id)}
                    className='p-1 text-gray-500 hover:text-red-600 ml-2'
                  >
                    <Trash2 className='w-4 h-4' />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
          <div className='bg-white rounded-lg shadow-xl w-full max-w-lg p-6'>
            <div className='flex items-center justify-between mb-4'>
              <h2 className='text-lg font-semibold'>
                {editing ? 'Edit Crop Rule' : 'Add Crop Rule'}
              </h2>
              <button onClick={() => setShowModal(false)}>
                <X className='w-5 h-5 text-gray-500' />
              </button>
            </div>
            <form onSubmit={handleSubmit} className='space-y-4'>
              <div className='grid grid-cols-2 gap-4'>
                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-1'>
                    Season
                  </label>
                  <select
                    value={form.seasonId}
                    onChange={(e) =>
                      setForm({ ...form, seasonId: e.target.value })
                    }
                    className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                    required
                  >
                    <option value=''>Select season</option>
                    {seasons.map((s: any) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-1'>
                    Crop
                  </label>
                  <select
                    value={form.cropId}
                    onChange={(e) =>
                      setForm({ ...form, cropId: e.target.value })
                    }
                    className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                    required
                  >
                    <option value=''>Select crop</option>
                    {crops.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className='grid grid-cols-2 gap-4'>
                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-1'>
                    Region
                  </label>
                  <select
                    value={form.region}
                    onChange={(e) =>
                      setForm({ ...form, region: e.target.value })
                    }
                    className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                    required
                  >
                    <option value=''>Select region</option>
                    {regions.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-1'>
                    Risk Level
                  </label>
                  <select
                    value={form.riskLevel}
                    onChange={(e) =>
                      setForm({ ...form, riskLevel: e.target.value })
                    }
                    className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                  >
                    {riskLevels.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Planting Window
                </label>
                <input
                  type='text'
                  placeholder='e.g., Sept 1 - Sept 15'
                  value={form.recommendedPlantingWindow}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      recommendedPlantingWindow: e.target.value,
                    })
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                  required
                />
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Notes (optional)
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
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
                  className='flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700'
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
