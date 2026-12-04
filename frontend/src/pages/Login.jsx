import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function Login() {
  const [email, setEmail] = useState('admin@findash.local');
  const [password, setPassword] = useState('');
  const [needsSetup, setNeedsSetup] = useState(false);
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, bootstrapAdmin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api
      .get('/auth/bootstrap-status')
      .then((res) => {
        if (!active) return;
        setNeedsSetup(Boolean(res?.data?.needsSetup));
        if (res?.data?.defaultEmail) {
          setEmail(res.data.defaultEmail);
        }
      })
      .catch(() => {
        if (active) setNeedsSetup(false);
      })
      .finally(() => {
        if (active) setCheckingSetup(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (needsSetup) {
        await bootstrapAdmin({ email, password });
      } else {
        await login(email, password);
      }
      navigate('/');
    } catch (err) {
      const firstIssue = Array.isArray(err?.errors) && err.errors[0]?.message;
      const apiMsg = firstIssue || err?.message;
      setError(apiMsg || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
          {needsSetup ? 'Initialize FinDash Admin' : 'Sign in to FinDash'}
        </h2>
        {needsSetup && (
          <p className="mt-2 text-center text-sm text-gray-600">
            First-run setup: choose an admin password (at least 8 characters) to unlock the dashboard.
          </p>
        )}
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          {error && (
            <div role="alert" className="mb-4 text-red-600 text-sm font-medium">
              {error}
            </div>
          )}
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-gray-700">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                className="mt-1 appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-gray-700">
                {needsSetup ? 'New Admin Password' : 'Password'}
              </label>
              <input
                id="login-password"
                type="password"
                required
                minLength={needsSetup ? 8 : 6}
                className="mt-1 appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={loading || checkingSetup}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? 'Processing...' : needsSetup ? 'Set Password & Sign in' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
