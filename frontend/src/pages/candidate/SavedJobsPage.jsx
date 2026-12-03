import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, MapPin, Trash2 } from 'lucide-react';
import apiClient from '../../api/client';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';

export default function SavedJobsPage() {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadSaved = () => {
    setLoading(true);
    apiClient
      .get('/jobs/saved')
      .then(({ data }) => setJobs(data.savedJobs || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSaved();
  }, []);

  const handleRemove = async (jobId) => {
    try {
      await apiClient.post(`/jobs/${jobId}/save`);
      setJobs((prev) => prev.filter((j) => j._id !== jobId));
      showToast('Removed from saved jobs.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading saved jobs..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Saved Jobs</h1>
        <p className="text-sm text-slate-500">Your bookmarked openings to review or apply later.</p>
      </div>

      {jobs.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs yet"
          description="Bookmark interesting jobs while browsing to keep track of them here."
          action={
            <Link
              to="/jobs"
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              Browse Jobs
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {jobs.map((job) => (
            <div
              key={job._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex items-start justify-between gap-4 shadow-xs"
            >
              <div>
                <Link
                  to={`/jobs/${job._id}`}
                  className="font-bold text-slate-900 hover:text-indigo-600"
                >
                  {job.title}
                </Link>
                <p className="text-xs text-slate-500 mt-0.5">{job.company?.name}</p>
                <p className="text-xs text-slate-600 mt-2 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {job.location} • {job.jobType}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to={`/jobs/${job._id}`}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
                >
                  View
                </Link>
                <button
                  type="button"
                  onClick={() => handleRemove(job._id)}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
