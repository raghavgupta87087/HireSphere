import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ArrowLeft,
  MapPin,
  Briefcase,
  DollarSign,
  Calendar,
  Building2,
  Bookmark,
  CheckCircle2,
  AlertTriangle,
  Flag,
  Sparkles,
  Upload,
} from 'lucide-react';
import apiClient from '../../api/client';
import PublicNavbar from '../../components/layout/PublicNavbar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { useToast } from '../../context/ToastContext';

export default function JobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user, profile } = useSelector((state) => state.auth);

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applyOpen, setApplyOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [reportForm, setReportForm] = useState({ reason: '', details: '' });

  const loadJob = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get(`/jobs/${id}`);
      setJob(data.job);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJob();
  }, [id]);

  const handleToggleSave = async () => {
    if (!user || user.role !== 'candidate') {
      showToast('Please sign in as a candidate to save jobs.', 'info');
      return;
    }
    try {
      const { data } = await apiClient.post(`/jobs/${id}/save`);
      setJob((prev) => ({ ...prev, isSaved: data.saved }));
      showToast(data.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleApply = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('coverLetter', coverLetter);
      if (resumeFile) {
        formData.append('resume', resumeFile);
      }

      const { data } = await apiClient.post(`/applications/job/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast(data.message, 'success');
      setApplyOpen(false);
      loadJob();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    try {
      const { data } = await apiClient.post('/admin/reports', {
        targetType: 'job',
        targetId: id,
        ...reportForm,
      });
      showToast(data.message, 'success');
      setReportOpen(false);
      setReportForm({ reason: '', details: '' });
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <PublicNavbar />
        <LoadingSpinner label="Loading job details..." />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-slate-50">
        <PublicNavbar />
        <div className="max-w-3xl mx-auto p-8 text-center">
          <p className="text-slate-600">Job not found.</p>
          <Link to="/jobs" className="text-indigo-600 font-semibold mt-2 inline-block">
            Back to Jobs
          </Link>
        </div>
      </div>
    );
  }

  const isExpired = new Date(job.deadline) < new Date() || job.status !== 'open';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PublicNavbar />

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <Link
          to="/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Job Board
        </Link>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 overflow-hidden border border-indigo-100">
                {job.company?.logoUrl ? (
                  <img
                    src={job.company.logoUrl}
                    alt={job.company.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Building2 className="w-7 h-7" />
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">{job.title}</h1>
                <p className="text-sm text-slate-600 font-medium mt-0.5">
                  {job.company?.name} • {job.company?.industry}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg">
                    <MapPin className="w-3.5 h-3.5" /> {job.location} ({job.workMode})
                  </span>
                  <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg capitalize">
                    <Briefcase className="w-3.5 h-3.5" /> {job.jobType} • {job.experienceLevel}
                  </span>
                  {job.salaryRange?.max > 0 && (
                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg font-semibold">
                      <DollarSign className="w-3.5 h-3.5" />
                      {job.salaryRange.currency} {job.salaryRange.min.toLocaleString()} –{' '}
                      {job.salaryRange.max.toLocaleString()} / {job.salaryRange.period}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg">
                    <Calendar className="w-3.5 h-3.5" />
                    Deadline: {new Date(job.deadline).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {user && (
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                  title="Report this job"
                >
                  <Flag className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleSave}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors ${
                  job.isSaved
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${job.isSaved ? 'fill-current' : ''}`} />
                {job.isSaved ? 'Saved' : 'Save'}
              </button>

              {job.myApplication ? (
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <span className="text-xs font-semibold text-emerald-800">Applied:</span>
                  <StatusBadge status={job.myApplication.status} />
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isExpired}
                  onClick={() => {
                    if (!user) return navigate('/login');
                    if (user.role !== 'candidate') {
                      return showToast('Only candidates can apply for jobs.', 'info');
                    }
                    setApplyOpen(true);
                  }}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-sm font-semibold transition-colors"
                >
                  {isExpired ? 'Applications Closed' : 'Apply Now'}
                </button>
              )}
            </div>
          </div>

          {job.match && job.match.matchPercentage !== null && (
            <div className="mt-6 p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-indigo-900 text-sm">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  Skill Match Indicator: {job.match.matchPercentage}%
                </div>
                <span className="text-[11px] text-indigo-700">
                  Transparent comparison — not an automated hiring decision
                </span>
              </div>
              <div className="mt-3 grid sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="font-semibold text-emerald-800 mb-1.5 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Matched Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {job.match.matchedSkills.length > 0 ? (
                      job.match.matchedSkills.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-medium"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-500">None matched yet</span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="font-semibold text-amber-800 mb-1.5 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Missing Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {job.match.missingSkills.length > 0 ? (
                      job.match.missingSkills.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-medium"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-emerald-700 font-medium">All required skills matched!</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <section>
                <h2 className="text-lg font-bold text-slate-900 mb-2">Role Overview</h2>
                <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {job.description}
                </p>
              </section>

              {job.responsibilities?.length > 0 && (
                <section>
                  <h2 className="text-lg font-bold text-slate-900 mb-2">Responsibilities</h2>
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
                    {job.responsibilities.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </section>
              )}

              {job.qualifications?.length > 0 && (
                <section>
                  <h2 className="text-lg font-bold text-slate-900 mb-2">Qualifications</h2>
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
                    {job.qualifications.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            <div className="space-y-5">
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-3">
                <h3 className="font-bold text-slate-900 text-sm">Required Skills</h3>
                <div className="flex flex-wrap gap-1.5">
                  {(job.requiredSkills || []).map((skill) => (
                    <span
                      key={skill}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
                <div className="pt-3 border-t border-slate-200 text-xs text-slate-600 space-y-1.5">
                  <p>
                    <span className="font-semibold">Openings:</span> {job.vacancyCount}
                  </p>
                  <p>
                    <span className="font-semibold">Experience:</span> {job.minExperienceYears}–
                    {job.maxExperienceYears} years
                  </p>
                  <p>
                    <span className="font-semibold">Applicants:</span> {job.applicantCount}
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2">
                <h3 className="font-bold text-slate-900 text-sm">About {job.company?.name}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {job.company?.description || 'Verified HireSphere employer.'}
                </p>
                {job.company?.website && (
                  <a
                    href={job.company.website}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-indigo-600 hover:underline inline-block pt-1"
                  >
                    Visit Company Website →
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Modal isOpen={applyOpen} onClose={() => setApplyOpen(false)} title={`Apply for ${job.title}`}>
        <form onSubmit={handleApply} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
            {profile?.resume?.url ? (
              <p>
                Saved resume on file:{' '}
                <span className="font-semibold">{profile.resume.originalName}</span>. You can
                submit using your saved resume or upload a new PDF below.
              </p>
            ) : (
              <p className="text-amber-700 font-medium">
                No saved resume found in your profile. Please upload a PDF resume below.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Upload Resume (PDF, optional if saved)
            </label>
            <label className="flex items-center gap-2 px-4 py-3 rounded-xl border border-dashed border-slate-300 hover:border-indigo-400 cursor-pointer text-sm text-slate-600">
              <Upload className="w-4 h-4 text-indigo-600" />
              <span>{resumeFile ? resumeFile.name : 'Choose PDF file (max 5MB)'}</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Cover Letter / Pitch
            </label>
            <textarea
              rows={4}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Briefly highlight why you are a strong fit for this role..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setApplyOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={reportOpen} onClose={() => setReportOpen(false)} title="Report Job Posting">
        <form onSubmit={handleReport} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Reason</label>
            <input
              type="text"
              required
              value={reportForm.reason}
              onChange={(e) => setReportForm({ ...reportForm, reason: e.target.value })}
              placeholder="e.g. Misleading compensation, spam, inappropriate content"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Details</label>
            <textarea
              rows={3}
              value={reportForm.details}
              onChange={(e) => setReportForm({ ...reportForm, details: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold"
            >
              Submit Report
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
