import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Users, Calendar, Award, Building2, ArrowRight } from 'lucide-react';
import apiClient from '../../api/client';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';

export default function RecruiterOverviewPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/analytics/recruiter')
      .then(({ data }) => setAnalytics(data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading recruitment analytics..." />;

  if (!analytics?.hasCompany) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center max-w-xl mx-auto mt-8">
        <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
          <Building2 className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Register Your Company Profile</h2>
        <p className="text-sm text-slate-600 mt-1 mb-5">
          Set up your company profile first so you can post jobs and manage applicants.
        </p>
        <Link
          to="/recruiter/company"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
        >
          Create Company Profile <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const { summary, company, applicationsByStatus, applicationsPerJob } = analytics;
  const maxStage = Math.max(1, ...applicationsByStatus.map((s) => s.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">{company.name}</h1>
            <StatusBadge status={company.verificationStatus} />
          </div>
          <p className="text-sm text-slate-500">Recruitment pipeline and hiring metrics.</p>
        </div>
        <Link
          to="/recruiter/jobs"
          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold self-start"
        >
          + Manage Job Postings
        </Link>
      </div>

      {company.verificationStatus !== 'approved' && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
          Your company verification status is <strong>{company.verificationStatus}</strong>. Jobs
          will appear publicly on the job board once approved by an Admin.
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Jobs', value: `${summary.activeJobs} / ${summary.totalJobs}`, icon: Briefcase },
          { label: 'Total Applications', value: summary.totalApplications, icon: Users },
          { label: 'Upcoming Interviews', value: summary.upcomingInterviews, icon: Calendar },
          { label: 'Selection Rate', value: `${summary.selectionRate}% (${summary.selectedCount})`, icon: Award },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>{card.label}</span>
                <Icon className="w-4 h-4 text-indigo-600" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900 mt-2">{card.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-900">Hiring Funnel by Stage</h2>
          <div className="space-y-3">
            {applicationsByStatus.map((stage) => (
              <div key={stage.status} className="space-y-1">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-slate-700">{stage.status}</span>
                  <span className="font-bold text-slate-900">{stage.count}</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full"
                    style={{ width: `${(stage.count / maxStage) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-900">Applications per Job</h2>
          {applicationsPerJob.length === 0 ? (
            <p className="text-sm text-slate-500">No applications received yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {applicationsPerJob.map((item) => (
                <div key={item.jobId} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/recruiter/jobs/${item.jobId}/applicants`}
                      className="text-sm font-semibold text-slate-900 hover:text-indigo-600 truncate block"
                    >
                      {item.title}
                    </Link>
                    <span className="text-xs text-slate-500">
                      Shortlisted: {item.shortlisted} • Selected: {item.selected}
                    </span>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold shrink-0">
                    {item.total} applicants
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
