import { useEffect, useState } from 'react';
import apiClient from '../../api/client';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import DataTable from '../../components/common/DataTable';

export default function AdminLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/admin/logs')
      .then(({ data }) => setLogs(data.logs || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading activity logs..." />;

  const columns = [
    {
      key: 'action',
      label: 'Action',
      render: (l) => (
        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-mono">
          {l.action}
        </span>
      ),
    },
    {
      key: 'summary',
      label: 'Summary',
      render: (l) => <span className="text-xs text-slate-800">{l.summary}</span>,
    },
    {
      key: 'actor',
      label: 'Actor',
      render: (l) => <span className="text-xs text-slate-600">{l.actor?.name || 'System'}</span>,
    },
    {
      key: 'createdAt',
      label: 'Timestamp',
      render: (l) => (
        <span className="text-xs text-slate-400">{new Date(l.createdAt).toLocaleString()}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Activity Logs</h1>
        <p className="text-sm text-slate-500">Recent platform audit trail.</p>
      </div>
      <DataTable columns={columns} data={logs} emptyMessage="No activity logs recorded yet." />
    </div>
  );
}
