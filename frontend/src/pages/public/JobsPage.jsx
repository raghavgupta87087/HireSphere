import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Search,
  MapPin,
  Briefcase,
  DollarSign,
  Bookmark,
  Clock,
  RotateCcw,
  Building2,
  Sparkles,
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import { fetchJobs, updateJobSavedState } from '../../store/jobsSlice';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../context/ToastContext';
import apiClient from '../../api/client';

const INITIAL_FILTERS = {
  q: '',
  location: '',
  jobType: '',
  experienceLevel: '',
  minSalary: '',
  companyId: '',
  sort: 'newest',
  page: 1,
};

export default function JobsPage() {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const { user } = useSelector((state) => state.auth);
  const { items: jobs, pagination, loading } = useSelector((state) => state.jobs);

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [companies, setCompanies] = useState([]);
  const debouncedQ = useDebounce(filters.q, 350);
  const debouncedLocation = useDebounce(filters.location, 350);

  useEffect(() => {
    apiClient
      .get('/companies')
      .then(({ data }) => setCompanies(data.companies || []))
      .catch(() => {});
  }, []);

  const loadJobs = useCallback(() => {
    dispatch(
      fetchJobs({
        ...filters,
        q: debouncedQ,
        location: debouncedLocation,
        limit: 9,
      })
    );
  }, [
    dispatch,
    debouncedQ,
    debouncedLocation,
    filters.jobType,
    filters.experienceLevel,
    filters.minSalary,
    filters.companyId,
    filters.sort,
    filters.page,
  ]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const handleFilterChange = (key, val) => {
    setFilters((prev) => ({ ...prev, [key]: val, page: 1 }));
  };

  const clearFilters = () => setFilters(INITIAL_FILTERS);

  const handleToggleSave = async (jobId) => {
    if (!user || user.role !== 'candidate') {
      showToast('Sign in as a candidate to save jobs.', 'info');
      return;
    }
    try {
      const { data } = await apiClient.post(`/jobs/${jobId}/save`);
      dispatch(updateJobSavedState({ jobId, saved: data.saved }));
      showToast(data.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PublicNavbar />

      <div className="bg-white border-b border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Find Your Next Opportunity
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Browse verified openings with transparent skill-match insights.
          </p>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={filters.q}
                onChange={(e) => handleFilterChange('q', e.target.value)}
                placeholder="Job title, skill (React, Node.js), or company..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="md:col-span-3 relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={filters.location}
                onChange={(e) => handleFilterChange('location', e.target.value)}
                placeholder="Location or Remote"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={filters.jobType}
                onChange={(e) => handleFilterChange('jobType', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All Job Types</option>
                <option value="full-time">Full-Time</option>
                <option value="part-time">Part-Time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
                <option value="remote">Remote</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={filters.sort}
                onChange={(e) => handleFilterChange('sort', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="newest">Recently Posted</option>
                <option value="salary_desc">Highest Salary</option>
                <option value="deadline">Closing Soon</option>
              </select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <select
              value={filters.experienceLevel}
              onChange={(e) => handleFilterChange('experienceLevel', e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white font-medium"
            >
              <option value="">Any Experience</option>
              <option value="entry">Entry Level</option>
              <option value="mid">Mid Level</option>
              <option value="senior">Senior Level</option>
              <option value="lead">Lead / Principal</option>
            </select>

            <select
              value={filters.companyId}
              onChange={(e) => handleFilterChange('companyId', e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white font-medium"
            >
              <option value="">All Companies</option>
              {companies.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>

            <input
              type="number"
              min="0"
              placeholder="Min Salary"
              value={filters.minSalary}
              onChange={(e) => handleFilterChange('minSalary', e.target.value)}
              className="w-32 px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
            />

            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Clear Filters
            </button>

            <span className="ml-auto text-xs text-slate-500 font-medium">
              {pagination.total} open {pagination.total === 1 ? 'role' : 'roles'} found
            </span>
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {loading ? (
          <LoadingSpinner label="Searching open roles..." />
        ) : jobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No matching jobs found"
            description="Try adjusting your search keywords, location, or salary filters."
            action={
              <button
                type="button"
                onClick={clearFilters}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
              >
                Reset Filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {jobs.map((job) => (
                <div
                  key={job._id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 overflow-hidden border border-indigo-100">
                          {job.company?.logoUrl ? (
                            <img
                              src={job.company.logoUrl}
                              alt={job.company.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Building2 className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            to={`/jobs/${job._id}`}
                            className="font-bold text-slate-900 hover:text-indigo-600 line-clamp-1"
                          >
                            {job.title}
                          </Link>
                          <p className="text-xs text-slate-500 truncate">
                            {job.company?.name}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleSave(job._id)}
                        className={`p-2 rounded-lg transition-colors ${
                          job.isSaved
                            ? 'text-indigo-600 bg-indigo-50'
                            : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                        }`}
                        title={job.isSaved ? 'Saved' : 'Save job'}
                      >
                        <Bookmark className={`w-4 h-4 ${job.isSaved ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg">
                        <MapPin className="w-3.5 h-3.5" /> {job.location}
                      </span>
                      <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg capitalize">
                        <Briefcase className="w-3.5 h-3.5" /> {job.jobType}
                      </span>
                      {job.salaryRange?.max > 0 && (
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg font-medium">
                          <DollarSign className="w-3.5 h-3.5" />
                          {job.salaryRange.min.toLocaleString()}–{job.salaryRange.max.toLocaleString()}
                        </span>
                      )}
                    </div>

                    {job.match && job.match.matchPercentage !== null && (
                      <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold">
                        <Sparkles className="w-3.5 h-3.5" />
                        {job.match.matchPercentage}% Skill Match
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(job.requiredSkills || []).slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                      {(job.requiredSkills || []).length > 4 && (
                        <span className="text-[11px] text-slate-400 self-center">
                          +{job.requiredSkills.length - 4} more
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      Due {new Date(job.deadline).toLocaleDateString()}
                    </span>

                    <div className="flex items-center gap-2">
                      {job.applicationStatus && <StatusBadge status={job.applicationStatus} />}
                      <Link
                        to={`/jobs/${job._id}`}
                        className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold transition-colors"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-sm text-slate-600 px-3">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
