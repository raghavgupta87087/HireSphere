import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  FileText,
  CalendarPlus,
  MessageSquarePlus,
  Download,
  User,
  Sparkles,
} from 'lucide-react';
import apiClient from '../../api/client';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';

const STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
];

export default function RecruiterApplicantsPage() {
  const { jobId } = useParams();
  const { showToast } = useToast();

  const [applications, setApplications] = useState([]);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', skill: '', minExperience: '', q: '' });

  const [selectedApp, setSelectedApp] = useState(null);
  const [appDetail, setAppDetail] = useState(null);
  const [noteText, setNoteText] = useState('');

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    applicationId: '',
    roundTitle: 'Technical Round 1',
    scheduledAt: '',
    durationMinutes: 45,
    interviewType: 'video',
    meetingLinkOrLocation: '',
    notes: '',
  });

  const [offerOpen, setOfferOpen] = useState(false);
  const [offerForm, setOfferForm] = useState({ applicationId: '', salary: '', startDate: '', notes: '' });

  const loadApplications = useCallback(() => {
    setLoading(true);
    const endpoint = jobId ? `/applications/job/${jobId}` : '/applications/company';
    const cleanParams = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== '')
    );
    apiClient
      .get(endpoint, { params: cleanParams })
      .then(({ data }) => {
        setApplications(data.applications || []);
        if (data.job) setJob(data.job);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [jobId, filters, showToast]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleStatusChange = async (appId, status) => {
    try {
      await apiClient.patch(`/applications/${appId}/status`, { status });
      showToast(`Moved candidate to ${status}`, 'success');
      loadApplications();
      if (selectedApp === appId) openDetail(appId);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const openDetail = async (appId) => {
    setSelectedApp(appId);
    try {
      const { data } = await apiClient.get(`/applications/${appId}`);
      setAppDetail(data);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    try {
      const { data } = await apiClient.post(`/applications/${selectedApp}/notes`, {
        text: noteText,
      });
      setAppDetail((prev) => ({
        ...prev,
        application: { ...prev.application, recruiterNotes: data.recruiterNotes },
      }));
      setNoteText('');
      showToast('Note added.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSchedule = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/interviews', scheduleForm);
      showToast('Interview scheduled!', 'success');
      setScheduleOpen(false);
      loadApplications();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleGenerateOffer = async (e) => {
    e.preventDefault();
    try {
      const response = await apiClient.post(
        `/applications/${offerForm.applicationId}/offer-letter`,
        {
          salary: offerForm.salary,
          startDate: offerForm.startDate,
          notes: offerForm.notes,
        },
        { responseType: 'blob' }
      );
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Offer_Letter_${offerForm.applicationId}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      setOfferOpen(false);
      showToast('Offer letter generated and downloaded.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to generate offer letter.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {job ? `Applicants — ${job.title}` : 'All Company Applicants'}
        </h1>
        <p className="text-sm text-slate-500">
          Filter candidates, review resumes, shortlist, and schedule interview rounds.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shadow-xs">
        <input
          type="text"
          placeholder="Search candidate or job..."
          value={filters.q}
          onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Filter by skill (e.g. React)"
          value={filters.skill}
          onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <input
          type="number"
          min="0"
          placeholder="Min years experience"
          value={filters.minExperience}
          onChange={(e) => setFilters({ ...filters, minExperience: e.target.value })}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
      </div>

      {loading ? (
        <LoadingSpinner label="Loading applicants..." />
      ) : applications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No applicants match the current filters.
        </div>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <div
              key={app._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="font-bold text-slate-900">{app.candidate?.name}</h3>
                  <StatusBadge status={app.status} />
                  {app.match?.matchPercentage !== null && app.match?.matchPercentage !== undefined && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-semibold">
                      <Sparkles className="w-3 h-3" /> {app.match.matchPercentage}% skill match
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  {app.candidate?.email} • Role: <strong>{app.job?.title}</strong> • Exp:{' '}
                  {app.candidateProfile?.totalExperienceYears || 0} yrs
                </p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {(app.candidateProfile?.skills || []).slice(0, 6).map((s) => (
                    <span
                      key={s}
                      className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={app.status}
                  onChange={(e) => handleStatusChange(app._id, e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => openDetail(app._id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                >
                  <User className="w-3.5 h-3.5" /> Profile & Notes
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setScheduleForm({
                      applicationId: app._id,
                      roundTitle: 'Technical Round 1',
                      scheduledAt: '',
                      durationMinutes: 45,
                      interviewType: 'video',
                      meetingLinkOrLocation: '',
                      notes: '',
                    });
                    setScheduleOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                >
                  <CalendarPlus className="w-3.5 h-3.5" /> Schedule Interview
                </button>

                {app.status === 'Selected' && (
                  <button
                    type="button"
                    onClick={() => {
                      setOfferForm({
                        applicationId: app._id,
                        salary: '',
                        startDate: '',
                        notes: '',
                      });
                      setOfferOpen(true);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" /> Offer PDF
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Candidate Detail & Notes Modal */}
      <Modal
        isOpen={Boolean(selectedApp && appDetail)}
        onClose={() => {
          setSelectedApp(null);
          setAppDetail(null);
        }}
        title={appDetail?.application?.candidate?.name || 'Candidate Details'}
        maxWidth="max-w-2xl"
      >
        {appDetail && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <p className="font-bold text-slate-900">
                  {appDetail.candidateProfile?.headline || appDetail.application.candidate.email}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {appDetail.candidateProfile?.location || 'Location not specified'} •{' '}
                  {appDetail.candidateProfile?.totalExperienceYears || 0} yrs experience
                </p>
              </div>
              <a
                href={appDetail.application.resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
              >
                <FileText className="w-3.5 h-3.5" /> View Resume PDF
              </a>
            </div>

            {appDetail.application.coverLetter && (
              <div>
                <p className="font-semibold text-xs text-slate-500 uppercase mb-1">Cover Letter</p>
                <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl">
                  {appDetail.application.coverLetter}
                </p>
              </div>
            )}

            <div>
              <p className="font-semibold text-xs text-slate-500 uppercase mb-1.5">
                Internal Recruiter Notes
              </p>
              <form onSubmit={handleAddNote} className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Add an internal evaluation note..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" /> Add
                </button>
              </form>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {(appDetail.application.recruiterNotes || []).map((n, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-amber-50 border border-amber-100 text-xs">
                    <p className="text-slate-800">{n.text}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {n.author?.name || 'Recruiter'} • {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Schedule Interview Modal */}
      <Modal
        isOpen={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title="Schedule Interview Round"
      >
        <form onSubmit={handleSchedule} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Round Title</label>
            <input
              type="text"
              required
              value={scheduleForm.roundTitle}
              onChange={(e) => setScheduleForm({ ...scheduleForm, roundTitle: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Date & Time
              </label>
              <input
                type="datetime-local"
                required
                value={scheduleForm.scheduledAt}
                onChange={(e) => setScheduleForm({ ...scheduleForm, scheduledAt: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Interview Type
              </label>
              <select
                value={scheduleForm.interviewType}
                onChange={(e) => setScheduleForm({ ...scheduleForm, interviewType: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="video">Video Call</option>
                <option value="technical">Technical</option>
                <option value="phone">Phone Screen</option>
                <option value="onsite">Onsite</option>
                <option value="hr">HR Round</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Meeting Link or Physical Location
            </label>
            <input
              type="text"
              required
              placeholder="https://meet.google.com/... or Office Room 4B"
              value={scheduleForm.meetingLinkOrLocation}
              onChange={(e) =>
                setScheduleForm({ ...scheduleForm, meetingLinkOrLocation: e.target.value })
              }
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
            <textarea
              rows={2}
              value={scheduleForm.notes}
              onChange={(e) => setScheduleForm({ ...scheduleForm, notes: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setScheduleOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              Confirm Schedule
            </button>
          </div>
        </form>
      </Modal>

      {/* Offer Letter Modal */}
      <Modal isOpen={offerOpen} onClose={() => setOfferOpen(false)} title="Generate Offer Letter">
        <form onSubmit={handleGenerateOffer} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Compensation Package
            </label>
            <input
              type="text"
              placeholder="e.g. USD 140,000 / year"
              value={offerForm.salary}
              onChange={(e) => setOfferForm({ ...offerForm, salary: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
            <input
              type="date"
              value={offerForm.startDate}
              onChange={(e) => setOfferForm({ ...offerForm, startDate: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Additional Notes
            </label>
            <textarea
              rows={2}
              value={offerForm.notes}
              onChange={(e) => setOfferForm({ ...offerForm, notes: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOfferOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
            >
              Generate & Download PDF
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
