import { useEffect, useState } from 'react';
import apiClient from '../../api/client';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';

export default function AdminReportsPage() {
  const { showToast } = useToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadReports = () => {
    setLoading(true);
    apiClient
      .get('/admin/reports')
      .then(({ data }) => setReports(data.reports || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleResolve = async (id, status) => {
    const adminNotes = window.prompt('Admin resolution notes (optional):') || '';
    try {
      await apiClient.patch(`/admin/reports/${id}`, { status, adminNotes });
      showToast(`Report ${status}.`, 'success');
      loadReports();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading reports..." />;

  const columns = [
    {
      key: 'targetType',
      label: 'Target',
      render: (r) => (
        <div className="text-xs">
          <span className="uppercase font-bold text-indigo-600">{r.targetType}</span>
          <p className="text-slate-500 font-mono">{r.targetId}</p>
        </div>
      ),
    },
    {
      key: 'reason',
      label: 'Reason & Reporter',
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900 text-xs">{r.reason}</p>
          <p className="text-xs text-slate-500">{r.details}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Reported by {r.reporter?.name}</p>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) =>
        r.status === 'open' && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleResolve(r._id, 'resolved')}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
            >
              Resolve
            </button>
            <button
              type="button"
              onClick={() => handleResolve(r._id, 'dismissed')}
              className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700 text-xs font-semibold"
            >
              Dismiss
            </button>
          </div>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reported Jobs & Users</h1>
        <p className="text-sm text-slate-500">Review and resolve user-submitted reports.</p>
      </div>
      <DataTable columns={columns} data={reports} emptyMessage="No reports filed." />
    </div>
  );
}
