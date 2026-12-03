import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Download, Clock } from 'lucide-react';
import apiClient from '../../api/client';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';

export default function CandidateApplicationsPage() {
  const { showToast } = useToast();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/applications/mine')
      .then(({ data }) => setApplications(data.applications || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  const downloadOfferLetter = async (appId) => {
    try {
      const response = await apiClient.get(`/applications/${appId}/offer-letter`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Offer_Letter_${appId}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      showToast(err.message || 'Could not download offer letter.', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading your applications..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Applications</h1>
        <p className="text-sm text-slate-500">
          Track status transitions, interview stages, and final outcomes.
        </p>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="You haven't applied to any jobs yet"
          description="Explore open roles and submit your application with your saved resume."
          action={
            <Link
              to="/jobs"
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              Find Jobs
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <Link
                    to={`/jobs/${app.job?._id}`}
                    className="text-lg font-bold text-slate-900 hover:text-indigo-600"
                  >
                    {app.job?.title}
                  </Link>
                  <p className="text-sm text-slate-500">
                    {app.company?.name} • {app.job?.location} • Applied{' '}
                    {new Date(app.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <StatusBadge status={app.status} />
                  {app.status === 'Selected' && (
                    <button
                      type="button"
                      onClick={() => downloadOfferLetter(app._id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" /> Offer Letter
                    </button>
                  )}
                </div>
              </div>

              {app.finalFeedback && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <p className="font-semibold text-slate-800">
                    Recruiter Evaluation Feedback (Score: {app.finalFeedback.totalScore}/100)
                  </p>
                  <p className="text-slate-600 mt-1">{app.finalFeedback.remarks}</p>
                </div>
              )}

              {app.statusHistory?.length > 0 && (
                <div className="pt-3 border-t border-slate-100">
                  <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Status Timeline
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {app.statusHistory.map((h, idx) => (
                      <div
                        key={idx}
                        className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      >
                        <span className="font-semibold text-slate-800">{h.status}</span>
                        <span className="text-slate-400 ml-1.5">
                          {new Date(h.changedAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
