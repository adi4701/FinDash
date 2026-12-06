import { useEffect, useState, useCallback } from 'react';
import { UserPlus, X } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { formatShortDate, getInitials } from '../utils/finance';

const INITIAL_MEMBER_FORM = {
  name: '',
  email: '',
  password: '',
  role: 'analyst',
};

export default function Users() {
  const { user } = useAuth();
  const currentUserId = user?.id || user?._id;

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [busyUserId, setBusyUserId] = useState(null);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [memberForm, setMemberForm] = useState(INITIAL_MEMBER_FORM);
  const [modalError, setModalError] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/users');
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to load team members.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    if (!isAddOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsAddOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAddOpen]);

  const handleToggleStatus = async (targetUser) => {
    setBusyUserId(targetUser._id);
    setErrorMsg('');
    try {
      const nextStatus = targetUser.status === 'active' ? 'inactive' : 'active';
      await api.patch(`/users/${targetUser._id}`, { status: nextStatus });
      fetchUsers();
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to update member status.');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRoleChange = async (targetUser, nextRole) => {
    setBusyUserId(targetUser._id);
    setErrorMsg('');
    try {
      await api.patch(`/users/${targetUser._id}`, { role: nextRole });
      fetchUsers();
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to update member role.');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleCreateMember = async (e) => {
    e.preventDefault();
    setModalError('');
    setCreating(true);
    try {
      await api.post('/users', {
        name: memberForm.name.trim(),
        email: memberForm.email.trim(),
        password: memberForm.password,
        role: memberForm.role,
        status: 'active',
      });
      setIsAddOpen(false);
      setMemberForm(INITIAL_MEMBER_FORM);
      fetchUsers();
    } catch (err) {
      const firstIssue = Array.isArray(err?.errors) && err.errors[0]?.message;
      setModalError(firstIssue || err?.message || 'Unable to add team member.');
    } finally {
      setCreating(false);
    }
  };

  const activeCount = users.filter((u) => u.status === 'active').length;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Team & Access
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {loading
              ? 'Manage workspace roles and account access.'
              : `${users.length} total members · ${activeCount} active`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setModalError('');
            setMemberForm(INITIAL_MEMBER_FORM);
            setIsAddOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-medium text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md whitespace-nowrap self-start sm:self-auto transition-colors cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add member</span>
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 rounded-lg text-sm"
        >
          {errorMsg}
        </div>
      )}

      {/* Team Table */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-12 bg-zinc-100 dark:bg-zinc-800 rounded animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  <th className="py-2.5 px-6">Member</th>
                  <th className="py-2.5 px-6">Role</th>
                  <th className="py-2.5 px-6">Status</th>
                  <th className="py-2.5 px-6">Added</th>
                  <th className="py-2.5 px-6 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70 text-sm">
                {users.map((member) => {
                  const isSelf = String(currentUserId) === String(member._id);
                  const isBusy = busyUserId === member._id;
                  return (
                    <tr key={member._id} className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/50">
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-md bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-medium flex items-center justify-center shrink-0">
                            {getInitials(member.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-zinc-950 dark:text-zinc-100 truncate">
                              {member.name}
                            </p>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                              {member.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-6 whitespace-nowrap">
                        {isSelf ? (
                          <span className="text-xs font-medium text-zinc-900 dark:text-zinc-200 capitalize">
                            {member.role}
                          </span>
                        ) : (
                          <>
                            <label htmlFor={`role-${member._id}`} className="sr-only">
                              Role for {member.name}
                            </label>
                            <select
                              id={`role-${member._id}`}
                              disabled={isBusy}
                              value={member.role}
                              onChange={(e) => handleRoleChange(member, e.target.value)}
                              className="h-8 px-2.5 text-xs font-medium bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400 cursor-pointer disabled:opacity-50"
                            >
                              <option value="viewer">Viewer</option>
                              <option value="analyst">Analyst</option>
                              <option value="admin">Admin</option>
                            </select>
                          </>
                        )}
                      </td>

                      <td className="py-3.5 px-6 text-xs whitespace-nowrap">
                        <span
                          className={
                            member.status === 'active'
                              ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                              : 'text-zinc-500 dark:text-zinc-400'
                          }
                        >
                          {member.status === 'active' ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td className="py-3.5 px-6 text-xs text-zinc-500 dark:text-zinc-400 tabular-figure whitespace-nowrap">
                        {formatShortDate(member.createdAt)}
                      </td>

                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        {isSelf ? (
                          <span className="text-xs text-zinc-400 dark:text-zinc-500">
                            Current account
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleStatus(member)}
                            className={`text-xs font-medium disabled:opacity-40 ${
                              member.status === 'active'
                                ? 'text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300'
                                : 'text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-emerald-300'
                            }`}
                          >
                            {member.status === 'active' ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Member Modal */}
      {isAddOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-member-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/45 dark:bg-black/70"
        >
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg max-w-md w-full shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h2
                id="add-member-title"
                className="text-base font-semibold text-zinc-950 dark:text-zinc-50"
              >
                Add team member
              </h2>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                aria-label="Close dialog"
                className="p-1 text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateMember} className="p-6 space-y-4">
              {modalError && (
                <div
                  role="alert"
                  className="px-3 py-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-md"
                >
                  {modalError}
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="member-name"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Full name
                </label>
                <input
                  id="member-name"
                  type="text"
                  required
                  minLength={2}
                  value={memberForm.name}
                  onChange={(e) => setMemberForm((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400"
                  placeholder="Jordan Lee"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="member-email"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Work email
                </label>
                <input
                  id="member-email"
                  type="email"
                  required
                  value={memberForm.email}
                  onChange={(e) => setMemberForm((prev) => ({ ...prev, email: e.target.value }))}
                  className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400"
                  placeholder="jordan@company.com"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="member-role"
                    className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Role
                  </label>
                  <select
                    id="member-role"
                    value={memberForm.role}
                    onChange={(e) => setMemberForm((prev) => ({ ...prev, role: e.target.value }))}
                    className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400"
                  >
                    <option value="viewer">Viewer</option>
                    <option value="analyst">Analyst</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="member-password"
                    className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Initial password
                  </label>
                  <input
                    id="member-password"
                    type="password"
                    required
                    minLength={6}
                    maxLength={72}
                    value={memberForm.password}
                    onChange={(e) =>
                      setMemberForm((prev) => ({ ...prev, password: e.target.value }))
                    }
                    className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400"
                    placeholder="Min 6 chars"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="h-9 px-4 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="h-9 px-4 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md disabled:opacity-50"
                >
                  {creating ? 'Adding...' : 'Add member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
