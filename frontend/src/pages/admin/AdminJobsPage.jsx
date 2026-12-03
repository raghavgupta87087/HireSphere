import { useEffect, useState } from 'react';
import apiClient from '../../api/client';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';

export default function AdminJobsPage() {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadJobs = () => {
    setLoading(true);
    apiClient
      .get('/admin/jobs')
      .then(({ data }) => setJobs(data.jobs || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleModerate = async (id, moderationStatus, status) => {
    try {
      await apiClient.patch(`/admin/jobs/${id}/moderate`, { moderationStatus, status });
      showToast('Job moderation updated.', 'success');
      loadJobs();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading jobs for moderation..." />;

  const columns = [
    {
      key: 'title',
      label: 'Job Posting',
      render: (j) => (
        <div>
          <p className="font-semibold text-slate-900">{j.title}</p>
          <p className="text-xs text-slate-500">
            {j.company?.name} • {j.location}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Job Status',
      render: (j) => <StatusBadge status={j.status} />,
    },
    {
      key: 'moderationStatus',
      label: 'Moderation',
      render: (j) => <StatusBadge status={j.moderationStatus} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (j) => (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handleModerate(j._id, 'approved', 'open')}
            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
          >
            Approve
          </button>
          <button
            type="button"
            onClick={() => handleModerate(j._id, 'rejected', 'removed')}
            className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold"
          >
            Remove
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Job Moderation</h1>
        <p className="text-sm text-slate-500">Monitor, approve, or remove job postings.</p>
      </div>
      <DataTable columns={columns} data={jobs} />
    </div>
  );
}
