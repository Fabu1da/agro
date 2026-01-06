import { useEffect, useState } from 'react';
import { admin } from '../../lib/api';
import { Loader2, Plus, Pencil, Trash2, X } from 'lucide-react';

export default function Crops() {
  const [loading, setLoading] = useState(true);
  const [crops, setCrops] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({
    name: '',
    variety: '',
    daysToMaturity: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const res = await admin.crops.list();
      setCrops(res.data.data || []);
    } catch (err) {
      console.error('Failed to load crops', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const data = {
        name: form.name,
        variety: form.variety || undefined,
        daysToMaturity: parseInt(form.daysToMaturity),
      };

      if (editing) {
        await admin.crops.update(editing.id, data);
      } else {
        await admin.crops.create(data);
      }
      setShowModal(false);
      setEditing(null);
      setForm({ name: '', variety: '', daysToMaturity: '' });
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to save');
    }
  };

  const handleEdit = (crop: any) => {
    setEditing(crop);
    setForm({
      name: crop.name,
      variety: crop.variety || '',
      daysToMaturity: crop.daysToMaturity.toString(),
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this crop?')) return;
    try {
      await admin.crops.delete(id);
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete');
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
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold text-gray-900'>Crops</h1>
        <button
          onClick={() => {
            setEditing(null);
            setForm({ name: '', variety: '', daysToMaturity: '' });
            setShowModal(true);
          }}
          className='flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700'
        >
          <Plus className='w-4 h-4' />
          Add Crop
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
                Name
              </th>
              <th className='px-4 py-3 text-left text-sm font-medium text-gray-700'>
                Variety
              </th>
              <th className='px-4 py-3 text-left text-sm font-medium text-gray-700'>
                Days to Maturity
              </th>
              <th className='px-4 py-3 text-right text-sm font-medium text-gray-700'>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className='divide-y'>
            {crops.map((crop: any) => (
              <tr key={crop.id} className='hover:bg-gray-50'>
                <td className='px-4 py-3 font-medium'>{crop.name}</td>
                <td className='px-4 py-3'>{crop.variety || '-'}</td>
                <td className='px-4 py-3'>{crop.daysToMaturity} days</td>
                <td className='px-4 py-3 text-right'>
                  <button
                    onClick={() => handleEdit(crop)}
                    className='p-1 text-gray-500 hover:text-primary-600'
                  >
                    <Pencil className='w-4 h-4' />
                  </button>
                  <button
                    onClick={() => handleDelete(crop.id)}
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
          <div className='bg-white rounded-lg shadow-xl w-full max-w-md p-6'>
            <div className='flex items-center justify-between mb-4'>
              <h2 className='text-lg font-semibold'>
                {editing ? 'Edit Crop' : 'Add Crop'}
              </h2>
              <button onClick={() => setShowModal(false)}>
                <X className='w-5 h-5 text-gray-500' />
              </button>
            </div>
            <form onSubmit={handleSubmit} className='space-y-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Name
                </label>
                <input
                  type='text'
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                  required
                />
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Variety (optional)
                </label>
                <input
                  type='text'
                  value={form.variety}
                  onChange={(e) =>
                    setForm({ ...form, variety: e.target.value })
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                />
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Days to Maturity
                </label>
                <input
                  type='number'
                  min='1'
                  max='365'
                  value={form.daysToMaturity}
                  onChange={(e) =>
                    setForm({ ...form, daysToMaturity: e.target.value })
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                  required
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
