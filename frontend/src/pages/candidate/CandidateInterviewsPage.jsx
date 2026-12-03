import { useEffect, useState } from 'react';
import { Calendar, Download, MapPin, Video } from 'lucide-react';
import apiClient from '../../api/client';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';

export default function CandidateInterviewsPage() {
  const { showToast } = useToast();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/interviews/mine')
      .then(({ data }) => setInterviews(data.interviews || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  const downloadIcs = async (id) => {
    try {
      const response = await apiClient.get(`/interviews/${id}/ics`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'text/calendar' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `interview-${id}.ics`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      showToast(err.message || 'Failed to download calendar file.', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading interviews..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Interview Schedule</h1>
        <p className="text-sm text-slate-500">
          View your scheduled interview rounds, meeting links, and calendar exports.
        </p>
      </div>

      {interviews.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No interviews scheduled yet"
          description="When recruiters schedule an interview round for your applications, details will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {interviews.map((iv) => (
            <div
              key={iv._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-indigo-600 uppercase">
                    Round {iv.roundNumber} • {iv.interviewType}
                  </span>
                  <h3 className="font-bold text-slate-900 mt-0.5">{iv.roundTitle}</h3>
                  <p className="text-sm text-slate-600">
                    {iv.job?.title} at {iv.company?.name}
                  </p>
                </div>
                <StatusBadge status={iv.status} />
              </div>

              <div className="text-xs text-slate-600 space-y-1.5 pt-2 border-t border-slate-100">
                <p className="flex items-center gap-1.5 font-medium text-slate-800">
                  <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                  {new Date(iv.scheduledAt).toLocaleString()} ({iv.durationMinutes} min)
                </p>
                <p className="flex items-center gap-1.5 break-all">
                  {iv.interviewType === 'onsite' ? (
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  ) : (
                    <Video className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  {iv.meetingLinkOrLocation}
                </p>
                {iv.notes && <p className="text-slate-500 italic">Note: {iv.notes}</p>}
              </div>

              {iv.status !== 'cancelled' && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => downloadIcs(iv._id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" /> Add to Calendar (.ics)
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
