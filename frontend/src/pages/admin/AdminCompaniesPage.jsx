import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import apiClient from '../../api/client';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import DataTable from '../../components/common/DataTable';

export default function AdminCompaniesPage() {
  const { showToast } = useToast();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadCompanies = () => {
    setLoading(true);
    apiClient
      .get('/admin/companies')
      .then(({ data }) => setCompanies(data.companies || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCompanies();
  }, []);

  const handleVerify = async (id, verificationStatus) => {
    const rejectionReason =
      verificationStatus === 'rejected'
        ? window.prompt('Enter rejection reason (optional):') || ''
        : '';
    try {
      await apiClient.patch(`/admin/companies/${id}/verify`, {
        verificationStatus,
        rejectionReason,
      });
      showToast(`Company ${verificationStatus}.`, 'success');
      loadCompanies();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading companies..." />;

  const columns = [
    {
      key: 'name',
      label: 'Company',
      render: (c) => (
        <div>
          <p className="font-semibold text-slate-900">{c.name}</p>
          <p className="text-xs text-slate-500">
            {c.industry} • {c.location}
          </p>
        </div>
      ),
    },
    {
      key: 'owner',
      label: 'Recruiter',
      render: (c) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{c.owner?.name}</p>
          <p className="text-slate-500">{c.owner?.email}</p>
        </div>
      ),
    },
    {
      key: 'verificationStatus',
      label: 'Status',
      render: (c) => <StatusBadge status={c.verificationStatus} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (c) => (
        <div className="flex gap-2">
          {c.verificationStatus !== 'approved' && (
            <button
              type="button"
              onClick={() => handleVerify(c._id, 'approved')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              <Check className="w-3.5 h-3.5" /> Approve
            </button>
          )}
          {c.verificationStatus !== 'rejected' && (
            <button
              type="button"
              onClick={() => handleVerify(c._id, 'rejected')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
            >
              <X className="w-3.5 h-3.5" /> Reject
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Company Verification</h1>
        <p className="text-sm text-slate-500">Approve or reject employer registrations.</p>
      </div>
      <DataTable columns={columns} data={companies} emptyMessage="No companies registered yet." />
    </div>
  );
}
