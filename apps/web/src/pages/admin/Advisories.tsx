import { useEffect, useState } from 'react';
import { admin } from '../../lib/api';
import { Loader2, Plus, Pencil, Trash2, X, Send } from 'lucide-react';

export default function Advisories() {
  const [loading, setLoading] = useState(true);
  const [advisories, setAdvisories] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({
    type: 'INFO',
    title: '',
    message: '',
    targetRegion: '',
    validFrom: '',
    validTo: '',
  });
  const [error, setError] = useState('');

  const types = ['INFO', 'WEATHER', 'PEST', 'MARKET', 'URGENT'];
  const regions = ['', 'KIGALI', 'EASTERN', 'WESTERN', 'NORTHERN', 'SOUTHERN'];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const res = await admin.advisories.list();
      setAdvisories(res.data.data || []);
    } catch (err) {
      console.error('Failed to load advisories', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const data = {
        type: form.type,
        title: form.title,
        message: form.message,
        targetRegion: form.targetRegion || undefined,
        validFrom: form.validFrom
          ? new Date(form.validFrom).toISOString()
          : undefined,
        validTo: form.validTo
          ? new Date(form.validTo).toISOString()
          : undefined,
      };

      if (editing) {
        await admin.advisories.update(editing.id, data);
      } else {
        await admin.advisories.create(data);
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
      type: 'INFO',
      title: '',
      message: '',
      targetRegion: '',
      validFrom: '',
      validTo: '',
    });
  };

  const handleEdit = (advisory: any) => {
    setEditing(advisory);
    setForm({
      type: advisory.type,
      title: advisory.title,
      message: advisory.message,
      targetRegion: advisory.targetRegion || '',
      validFrom: advisory.validFrom ? advisory.validFrom.split('T')[0] : '',
      validTo: advisory.validTo ? advisory.validTo.split('T')[0] : '',
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this advisory?')) return;
    try {
      await admin.advisories.delete(id);
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete');
    }
  };

  const handlePublish = async (id: string) => {
    if (!confirm('Publish this advisory to all matching farmers?')) return;
    try {
      await admin.advisories.publish(id);
      alert('Advisory published successfully!');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to publish');
    }
  };

  const getTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      INFO: 'bg-blue-100 text-blue-800',
      WEATHER: 'bg-sky-100 text-sky-800',
      PEST: 'bg-orange-100 text-orange-800',
      MARKET: 'bg-purple-100 text-purple-800',
      URGENT: 'bg-red-100 text-red-800',
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString();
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
        <h1 className='text-2xl font-bold text-gray-900'>Advisories</h1>
        <button
          onClick={() => {
            setEditing(null);
            resetForm();
            setShowModal(true);
          }}
          className='flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700'
        >
          <Plus className='w-4 h-4' />
          Add Advisory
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
                Type
              </th>
              <th className='px-4 py-3 text-left text-sm font-medium text-gray-700'>
                Title
              </th>
              <th className='px-4 py-3 text-left text-sm font-medium text-gray-700'>
                Region
              </th>
              <th className='px-4 py-3 text-left text-sm font-medium text-gray-700'>
                Valid From
              </th>
              <th className='px-4 py-3 text-left text-sm font-medium text-gray-700'>
                Valid To
              </th>
              <th className='px-4 py-3 text-right text-sm font-medium text-gray-700'>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className='divide-y'>
            {advisories.map((advisory: any) => (
              <tr key={advisory.id} className='hover:bg-gray-50'>
                <td className='px-4 py-3'>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${getTypeBadge(
                      advisory.type
                    )}`}
                  >
                    {advisory.type}
                  </span>
                </td>
                <td className='px-4 py-3 font-medium'>{advisory.title}</td>
                <td className='px-4 py-3'>{advisory.targetRegion || 'All'}</td>
                <td className='px-4 py-3'>{formatDate(advisory.validFrom)}</td>
                <td className='px-4 py-3'>{formatDate(advisory.validTo)}</td>
                <td className='px-4 py-3 text-right'>
                  <button
                    onClick={() => handlePublish(advisory.id)}
                    className='p-1 text-gray-500 hover:text-green-600'
                    title='Publish'
                  >
                    <Send className='w-4 h-4' />
                  </button>
                  <button
                    onClick={() => handleEdit(advisory)}
                    className='p-1 text-gray-500 hover:text-primary-600 ml-2'
                  >
                    <Pencil className='w-4 h-4' />
                  </button>
                  <button
                    onClick={() => handleDelete(advisory.id)}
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
                {editing ? 'Edit Advisory' : 'Add Advisory'}
              </h2>
              <button onClick={() => setShowModal(false)}>
                <X className='w-5 h-5 text-gray-500' />
              </button>
            </div>
            <form onSubmit={handleSubmit} className='space-y-4'>
              <div className='grid grid-cols-2 gap-4'>
                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-1'>
                    Type
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                  >
                    {types.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-1'>
                    Target Region
                  </label>
                  <select
                    value={form.targetRegion}
                    onChange={(e) =>
                      setForm({ ...form, targetRegion: e.target.value })
                    }
                    className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                  >
                    <option value=''>All Regions</option>
                    {regions
                      .filter((r) => r)
                      .map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Title
                </label>
                <input
                  type='text'
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                  required
                />
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Message
                </label>
                <textarea
                  rows={3}
                  value={form.message}
                  onChange={(e) =>
                    setForm({ ...form, message: e.target.value })
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                  required
                />
              </div>
              <div className='grid grid-cols-2 gap-4'>
                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-1'>
                    Valid From
                  </label>
                  <input
                    type='date'
                    value={form.validFrom}
                    onChange={(e) =>
                      setForm({ ...form, validFrom: e.target.value })
                    }
                    className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                  />
                </div>
                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-1'>
                    Valid To
                  </label>
                  <input
                    type='date'
                    value={form.validTo}
                    onChange={(e) =>
                      setForm({ ...form, validTo: e.target.value })
                    }
                    className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
                  />
                </div>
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
