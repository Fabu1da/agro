import { useEffect, useState } from 'react';
import { admin } from '../../lib/api';
import { Loader2, Plus, Pencil, Trash2, X } from 'lucide-react';

export default function Seasons() {
  const [loading, setLoading] = useState(true);
  const [seasons, setSeasons] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({
    name: '',
    startMonthDay: '',
    endMonthDay: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const res = await admin.seasons.list();
      setSeasons(res.data.data || []);
    } catch (err) {
      console.error('Failed to load seasons', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (editing) {
        await admin.seasons.update(editing.id, form);
      } else {
        await admin.seasons.create(form);
      }
      setShowModal(false);
      setEditing(null);
      setForm({ name: '', startMonthDay: '', endMonthDay: '' });
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to save');
    }
  };

  const handleEdit = (season: any) => {
    setEditing(season);
    setForm({
      name: season.name,
      startMonthDay: season.startMonthDay,
      endMonthDay: season.endMonthDay,
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this season?')) return;
    try {
      await admin.seasons.delete(id);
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
        <h1 className='text-2xl font-bold text-gray-900'>Seasons</h1>
        <button
          onClick={() => {
            setEditing(null);
            setForm({ name: '', startMonthDay: '', endMonthDay: '' });
            setShowModal(true);
          }}
          className='flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700'
        >
          <Plus className='w-4 h-4' />
          Add Season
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
                Start (MM-DD)
              </th>
              <th className='px-4 py-3 text-left text-sm font-medium text-gray-700'>
                End (MM-DD)
              </th>
              <th className='px-4 py-3 text-right text-sm font-medium text-gray-700'>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className='divide-y'>
            {seasons.map((season: any) => (
              <tr key={season.id} className='hover:bg-gray-50'>
                <td className='px-4 py-3 font-medium'>{season.name}</td>
                <td className='px-4 py-3'>{season.startMonthDay}</td>
                <td className='px-4 py-3'>{season.endMonthDay}</td>
                <td className='px-4 py-3 text-right'>
                  <button
                    onClick={() => handleEdit(season)}
                    className='p-1 text-gray-500 hover:text-primary-600'
                  >
                    <Pencil className='w-4 h-4' />
                  </button>
                  <button
                    onClick={() => handleDelete(season.id)}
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
                {editing ? 'Edit Season' : 'Add Season'}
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
                  Start (MM-DD)
                </label>
                <input
                  type='text'
                  value={form.startMonthDay}
                  onChange={(e) =>
                    setForm({ ...form, startMonthDay: e.target.value })
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                  placeholder='09-15'
                  pattern='\d{2}-\d{2}'
                  required
                />
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  End (MM-DD)
                </label>
                <input
                  type='text'
                  value={form.endMonthDay}
                  onChange={(e) =>
                    setForm({ ...form, endMonthDay: e.target.value })
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                  placeholder='01-31'
                  pattern='\d{2}-\d{2}'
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
