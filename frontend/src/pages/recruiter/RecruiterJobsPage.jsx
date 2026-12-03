import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Users, Edit3, Trash2, Lock, Unlock } from 'lucide-react';
import apiClient from '../../api/client';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';

const EMPTY_JOB = {
  title: '',
  description: '',
  jobType: 'full-time',
  workMode: 'hybrid',
  location: '',
  experienceLevel: 'mid',
  minExperienceYears: 1,
  maxExperienceYears: 5,
  salaryMin: 60000,
  salaryMax: 100000,
  requiredSkills: '',
  responsibilities: '',
  qualifications: '',
  deadline: '',
  vacancyCount: 1,
};

export default function RecruiterJobsPage() {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_JOB);

  const loadJobs = () => {
    setLoading(true);
    apiClient
      .get('/jobs/recruiter/mine')
      .then(({ data }) => {
        setJobs(data.jobs || []);
        setCompany(data.company || null);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    const defaultDeadline = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    setForm({ ...EMPTY_JOB, deadline: defaultDeadline });
    setModalOpen(true);
  };

  const openEdit = (job) => {
    setEditingId(job._id);
    setForm({
      title: job.title,
      description: job.description,
      jobType: job.jobType,
      workMode: job.workMode || 'onsite',
      location: job.location,
      experienceLevel: job.experienceLevel || 'mid',
      minExperienceYears: job.minExperienceYears || 0,
      maxExperienceYears: job.maxExperienceYears || 5,
      salaryMin: job.salaryRange?.min || 0,
      salaryMax: job.salaryRange?.max || 0,
      requiredSkills: (job.requiredSkills || []).join(', '),
      responsibilities: (job.responsibilities || []).join('\n'),
      qualifications: (job.qualifications || []).join('\n'),
      deadline: job.deadline ? new Date(job.deadline).toISOString().slice(0, 10) : '',
      vacancyCount: job.vacancyCount || 1,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      title: form.title,
      description: form.description,
      jobType: form.jobType,
      workMode: form.workMode,
      location: form.location,
      experienceLevel: form.experienceLevel,
      minExperienceYears: Number(form.minExperienceYears),
      maxExperienceYears: Number(form.maxExperienceYears),
      salaryRange: {
        min: Number(form.salaryMin),
        max: Number(form.salaryMax),
        currency: 'USD',
        period: 'yearly',
      },
      requiredSkills: form.requiredSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      responsibilities: form.responsibilities
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      qualifications: form.qualifications
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      deadline: form.deadline,
      vacancyCount: Number(form.vacancyCount),
    };

    try {
      if (editingId) {
        await apiClient.put(`/jobs/${editingId}`, payload);
        showToast('Job posting updated.', 'success');
      } else {
        await apiClient.post('/jobs', payload);
        showToast('Job posting created!', 'success');
      }
      setModalOpen(false);
      loadJobs();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleStatus = async (job) => {
    const nextStatus = job.status === 'open' ? 'closed' : 'open';
    try {
      await apiClient.put(`/jobs/${job._id}`, { status: nextStatus });
      showToast(`Job ${nextStatus}.`, 'success');
      loadJobs();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this job posting?')) return;
    try {
      await apiClient.delete(`/jobs/${id}`);
      showToast('Job deleted.', 'info');
      loadJobs();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading your job postings..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Job Postings</h1>
          <p className="text-sm text-slate-500">
            Create, update, close, and review applicants per role.
          </p>
        </div>
        {company ? (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold self-start"
          >
            <Plus className="w-4 h-4" /> Post New Job
          </button>
        ) : (
          <Link
            to="/recruiter/company"
            className="px-4 py-2.5 rounded-xl bg-amber-600 text-white text-sm font-semibold"
          >
            Create Company First
          </Link>
        )}
      </div>

      <div className="space-y-3">
        {jobs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            No job postings created yet.
          </div>
        ) : (
          jobs.map((job) => (
            <div
              key={job._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs"
            >
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="font-bold text-slate-900">{job.title}</h3>
                  <StatusBadge status={job.status} />
                  {job.moderationStatus !== 'approved' && (
                    <StatusBadge status={job.moderationStatus} />
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {job.location} • {job.jobType} • Vacancies: {job.vacancyCount} • Deadline:{' '}
                  {new Date(job.deadline).toLocaleDateString()}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/recruiter/jobs/${job._id}/applicants`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold"
                >
                  <Users className="w-3.5 h-3.5" /> {job.applicantCount} Applicants
                </Link>
                <button
                  type="button"
                  onClick={() => openEdit(job)}
                  className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                  title="Edit job"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleStatus(job)}
                  className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                  title={job.status === 'open' ? 'Close job' : 'Reopen job'}
                >
                  {job.status === 'open' ? (
                    <Lock className="w-4 h-4" />
                  ) : (
                    <Unlock className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(job._id)}
                  className="p-2 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50"
                  title="Delete job"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Job Posting' : 'Create Job Posting'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Job Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Job Type</label>
              <select
                value={form.jobType}
                onChange={(e) => setForm({ ...form, jobType: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="full-time">Full-Time</option>
                <option value="part-time">Part-Time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
                <option value="remote">Remote</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Work Mode</label>
              <select
                value={form.workMode}
                onChange={(e) => setForm({ ...form, workMode: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="onsite">Onsite</option>
                <option value="hybrid">Hybrid</option>
                <option value="remote">Remote</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Experience Level
              </label>
              <select
                value={form.experienceLevel}
                onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="entry">Entry</option>
                <option value="mid">Mid</option>
                <option value="senior">Senior</option>
                <option value="lead">Lead</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Min Salary (USD)</label>
              <input
                type="number"
                value={form.salaryMin}
                onChange={(e) => setForm({ ...form, salaryMin: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Max Salary (USD)</label>
              <input
                type="number"
                value={form.salaryMax}
                onChange={(e) => setForm({ ...form, salaryMax: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Deadline</label>
              <input
                type="date"
                required
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Vacancies</label>
              <input
                type="number"
                min="1"
                value={form.vacancyCount}
                onChange={(e) => setForm({ ...form, vacancyCount: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Required Skills (comma-separated)
              </label>
              <input
                type="text"
                value={form.requiredSkills}
                onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })}
                placeholder="React, Node.js, MongoDB, TypeScript"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Responsibilities (one per line)
              </label>
              <textarea
                rows={2}
                value={form.responsibilities}
                onChange={(e) => setForm({ ...form, responsibilities: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Qualifications (one per line)
              </label>
              <textarea
                rows={2}
                value={form.qualifications}
                onChange={(e) => setForm({ ...form, qualifications: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              {editingId ? 'Save Changes' : 'Publish Job'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
