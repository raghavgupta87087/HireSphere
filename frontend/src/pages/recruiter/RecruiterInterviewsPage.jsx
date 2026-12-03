import { useEffect, useState } from 'react';
import { Calendar, ClipboardCheck, XCircle, Download } from 'lucide-react';
import apiClient from '../../api/client';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';

const INITIAL_SCORES = {
  technicalKnowledge: 24,
  problemSolving: 20,
  communication: 16,
  practicalSkills: 12,
  confidenceApproach: 8,
};

export default function RecruiterInterviewsPage() {
  const { showToast } = useToast();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [evalTarget, setEvalTarget] = useState(null);
  const [scores, setScores] = useState(INITIAL_SCORES);
  const [recommendation, setRecommendation] = useState('hire');
  const [remarks, setRemarks] = useState('');
  const [isFinalDecision, setIsFinalDecision] = useState(false);
  const [finalStatus, setFinalStatus] = useState('Selected');

  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newTime, setNewTime] = useState('');

  const loadInterviews = () => {
    setLoading(true);
    apiClient
      .get('/interviews/mine')
      .then(({ data }) => setInterviews(data.interviews || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadInterviews();
  }, []);

  const totalScore =
    Number(scores.technicalKnowledge) +
    Number(scores.problemSolving) +
    Number(scores.communication) +
    Number(scores.practicalSkills) +
    Number(scores.confidenceApproach);

  const handleEvaluate = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post(`/interviews/${evalTarget._id}/feedback`, {
        scores,
        recommendation,
        remarks,
        isFinalDecision,
        finalStatus: isFinalDecision ? finalStatus : undefined,
      });
      showToast('Interview evaluation saved!', 'success');
      setEvalTarget(null);
      setRemarks('');
      loadInterviews();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCancel = async (id) => {
    const reason = window.prompt('Reason for cancelling (optional):') || '';
    try {
      await apiClient.patch(`/interviews/${id}/cancel`, { reason });
      showToast('Interview cancelled.', 'info');
      loadInterviews();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReschedule = async (e) => {
    e.preventDefault();
    try {
      await apiClient.put(`/interviews/${rescheduleTarget._id}`, { scheduledAt: newTime });
      showToast('Interview rescheduled.', 'success');
      setRescheduleTarget(null);
      loadInterviews();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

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
      showToast(err.message || 'Download failed', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading scheduled interviews..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Interviews & Evaluations</h1>
        <p className="text-sm text-slate-500">
          Manage interview rounds, reschedule if needed, and complete 100-point scorecards.
        </p>
      </div>

      {interviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No interviews scheduled yet. Schedule interviews from the Applicants page.
        </div>
      ) : (
        <div className="space-y-4">
          {interviews.map((iv) => (
            <div
              key={iv._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-xs font-bold text-indigo-600 uppercase">
                      Round {iv.roundNumber}
                    </span>
                    <h3 className="font-bold text-slate-900">
                      {iv.roundTitle} — {iv.candidate?.name}
                    </h3>
                    <StatusBadge status={iv.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {iv.job?.title} • {new Date(iv.scheduledAt).toLocaleString()} •{' '}
                    {iv.meetingLinkOrLocation}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => downloadIcs(iv._id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" /> .ics
                  </button>
                  {iv.status !== 'cancelled' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleTarget(iv);
                          setNewTime('');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold"
                      >
                        <Calendar className="w-3.5 h-3.5" /> Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEvalTarget(iv);
                          setScores(INITIAL_SCORES);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" /> Evaluate
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancel(iv._id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>

              {iv.feedbacks?.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-xs font-semibold text-slate-500">Submitted Scorecards:</p>
                  {iv.feedbacks.map((fb) => (
                    <div
                      key={fb._id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex flex-wrap justify-between gap-2"
                    >
                      <div>
                        <span className="font-bold text-slate-900">
                          {fb.interviewerName} — {fb.totalScore}/100
                        </span>{' '}
                        <span className="uppercase text-indigo-600 font-semibold">
                          ({fb.recommendation.replace('_', ' ')})
                        </span>
                        <p className="text-slate-600 mt-1">{fb.remarks}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Scorecard Evaluation Modal */}
      <Modal
        isOpen={Boolean(evalTarget)}
        onClose={() => setEvalTarget(null)}
        title={`Interview Scorecard — ${evalTarget?.candidate?.name || ''}`}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleEvaluate} className="space-y-4">
          <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-900">Computed Total Score</span>
            <span className="text-lg font-extrabold text-indigo-700">{totalScore} / 100</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              { key: 'technicalKnowledge', label: 'Technical Knowledge', max: 30 },
              { key: 'problemSolving', label: 'Problem Solving', max: 25 },
              { key: 'communication', label: 'Communication', max: 20 },
              { key: 'practicalSkills', label: 'Practical Skills', max: 15 },
              { key: 'confidenceApproach', label: 'Confidence & Approach', max: 10 },
            ].map((item) => (
              <div key={item.key}>
                <label className="block font-medium text-slate-700 mb-1">
                  {item.label} (0–{item.max})
                </label>
                <input
                  type="number"
                  min="0"
                  max={item.max}
                  required
                  value={scores[item.key]}
                  onChange={(e) =>
                    setScores({
                      ...scores,
                      [item.key]: Math.min(item.max, Math.max(0, Number(e.target.value))),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            ))}
            <div>
              <label className="block font-medium text-slate-700 mb-1">Recommendation</label>
              <select
                value={recommendation}
                onChange={(e) => setRecommendation(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="strong_hire">Strong Hire</option>
                <option value="hire">Hire</option>
                <option value="hold">Hold</option>
                <option value="no_hire">No Hire</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Evaluation Remarks
            </label>
            <textarea
              rows={3}
              required
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Summarize technical strengths, areas to improve, and hiring notes..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={isFinalDecision}
                onChange={(e) => setIsFinalDecision(e.target.checked)}
              />
              Record Final Hiring Decision on Application
            </label>
            {isFinalDecision && (
              <select
                value={finalStatus}
                onChange={(e) => setFinalStatus(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Selected">Selected (Extend Offer)</option>
                <option value="Rejected">Rejected</option>
              </select>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEvalTarget(null)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              Submit Evaluation
            </button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Interview"
      >
        <form onSubmit={handleReschedule} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              New Date & Time
            </label>
            <input
              type="datetime-local"
              required
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRescheduleTarget(null)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              Save New Time
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
