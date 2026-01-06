import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { auth } from '../../lib/api';
import { Sprout, Loader2 } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    email: '',
    password: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await auth.login({
        email: form.email || undefined,
        password: form.password,
      });

      const { token, user } = res.data.data;
      setAuth(user, token);
      navigate(user.role === 'ADMIN' ? '/admin' : '/');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='min-h-screen bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center p-4'>
      <div className='bg-white rounded-xl shadow-2xl w-full max-w-md p-8'>
        <div className='text-center mb-8'>
          <div className='inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4'>
            <Sprout className='w-8 h-8 text-primary-600' />
          </div>
          <h1 className='text-2xl font-bold text-gray-900'>
            Rwanda Farm Guide
          </h1>
          <p className='text-gray-600 mt-2'>Sign in to your account</p>
        </div>

        {error && (
          <div className='bg-red-50 text-red-700 p-3 rounded-lg mb-4 text-sm'>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className='space-y-4'>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>
              Email
            </label>
            <input
              type='email'
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
              placeholder='you@example.com'
              required
            />
          </div>

          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>
              Password
            </label>
            <input
              type='password'
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
              placeholder='••••••••'
              required
            />
          </div>

          <button
            type='submit'
            disabled={loading}
            className='w-full bg-primary-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-primary-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 flex items-center justify-center gap-2'
          >
            {loading && <Loader2 className='w-4 h-4 animate-spin' />}
            Sign In
          </button>
        </form>

        <p className='mt-6 text-center text-gray-600'>
          Don't have an account?{' '}
          <Link
            to='/register'
            className='text-primary-600 font-medium hover:underline'
          >
            Register
          </Link>
        </p>

        <div className='mt-6 p-4 bg-gray-50 rounded-lg text-sm text-gray-600'>
          <p className='font-medium mb-2'>Test Credentials:</p>
          <p>Admin: admin@rwandafarm.rw / admin123</p>
          <p>Farmer: farmer@test.rw / farmer123</p>
        </div>
      </div>
    </div>
  );
}
