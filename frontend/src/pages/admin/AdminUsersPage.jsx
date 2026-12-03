import { useEffect, useState, useCallback } from 'react';
import apiClient from '../../api/client';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');

  const loadUsers = useCallback(() => {
    setLoading(true);
    apiClient
      .get('/admin/users', { params: { ...(role ? { role } : {}), ...(q ? { q } : {}) } })
      .then(({ data }) => setUsers(data.users || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [role, q, showToast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const toggleSuspend = async (user) => {
    const nextSuspended = !user.isSuspended;
    const reason = nextSuspended ? window.prompt('Suspension reason (optional):') || '' : '';
    try {
      await apiClient.patch(`/admin/users/${user._id}/status`, {
        isSuspended: nextSuspended,
        suspensionReason: reason,
      });
      showToast(nextSuspended ? 'User suspended.' : 'User unsuspended.', 'success');
      loadUsers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleActive = async (user) => {
    try {
      await apiClient.patch(`/admin/users/${user._id}/status`, {
        isActive: !user.isActive,
      });
      showToast('Account status updated.', 'success');
      loadUsers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'User',
      render: (u) => (
        <div>
          <p className="font-semibold text-slate-900">{u.name}</p>
          <p className="text-xs text-slate-500">{u.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (u) => <span className="capitalize text-xs font-semibold">{u.role}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (u) => (
        <div className="flex gap-1.5">
          <StatusBadge status={u.isActive ? 'open' : 'closed'} />
          {u.isSuspended && <StatusBadge status="rejected" />}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (u) =>
        u.role !== 'admin' && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => toggleSuspend(u)}
              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
            >
              {u.isSuspended ? 'Unsuspend' : 'Suspend'}
            </button>
            <button
              type="button"
              onClick={() => toggleActive(u)}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
            >
              {u.isActive ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
        <p className="text-sm text-slate-500">Manage candidates, recruiters, and account states.</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name or email..."
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Roles</option>
          <option value="candidate">Candidate</option>
          <option value="recruiter">Recruiter</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      {loading ? <LoadingSpinner label="Loading users..." /> : <DataTable columns={columns} data={users} />}
    </div>
  );
}
