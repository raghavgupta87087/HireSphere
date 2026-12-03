import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Briefcase, FileText, Calendar, Bookmark, ArrowRight } from 'lucide-react';
import apiClient from '../../api/client';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';

export default function CandidateOverviewPage() {
  const { user } = useSelector((state) => state.auth);
  const [profile, setProfile] = useState(null);
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [savedCount, setSavedCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiClient.get('/candidates/profile'),
      apiClient.get('/applications/mine'),
      apiClient.get('/interviews/mine'),
      apiClient.get('/jobs/saved'),
    ])
      .then(([profRes, appRes, ivRes, savedRes]) => {
        setProfile(profRes.data.profile);
        setApplications(appRes.data.applications || []);
        setInterviews(ivRes.data.interviews || []);
        setSavedCount((savedRes.data.savedJobs || []).length);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading candidate overview..." />;

  const completion = profile?.profileCompletion || 0;
  const upcomingInterviews = interviews.filter(
    (iv) => ['scheduled', 'rescheduled'].includes(iv.status) && new Date(iv.scheduledAt) >= new Date()
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.name}</h1>
          <p className="text-sm text-slate-500">
            Track your applications, interviews, and profile readiness.
          </p>
        </div>
        <Link
          to="/jobs"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold self-start"
        >
          Browse Open Roles <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Profile completion banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Profile Completion</h2>
            <p className="text-xs text-slate-500">
              Complete your skills, experience, and resume to improve job match visibility.
            </p>
          </div>
          <span className="text-lg font-extrabold text-indigo-600">{completion}%</span>
        </div>
        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-600 rounded-full transition-all"
            style={{ width: `${completion}%` }}
          />
        </div>
        <div className="mt-3">
          <Link
            to="/candidate/profile"
            className="text-xs font-semibold text-indigo-600 hover:underline"
          >
            Update Profile & Resume →
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Applications Sent', value: applications.length, icon: FileText, to: '/candidate/applications' },
          {
            label: 'Shortlisted / Interview',
            value: applications.filter((a) =>
              ['Shortlisted', 'Interview Scheduled', 'Selected'].includes(a.status)
            ).length,
            icon: Briefcase,
            to: '/candidate/applications',
          },
          { label: 'Upcoming Interviews', value: upcomingInterviews.length, icon: Calendar, to: '/candidate/interviews' },
          { label: 'Saved Jobs', value: savedCount, icon: Bookmark, to: '/candidate/saved' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-indigo-300 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{card.label}</span>
                <Icon className="w-4 h-4 text-indigo-600" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900 mt-2">{card.value}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900">Recent Applications</h3>
            <Link to="/candidate/applications" className="text-xs font-semibold text-indigo-600">
              View All
            </Link>
          </div>
          {applications.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">No applications yet.</p>
          ) : (
            <div className="space-y-3">
              {applications.slice(0, 4).map((app) => (
                <div
                  key={app._id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {app.job?.title}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{app.company?.name}</p>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900">Upcoming Interviews</h3>
            <Link to="/candidate/interviews" className="text-xs font-semibold text-indigo-600">
              Calendar
            </Link>
          </div>
          {upcomingInterviews.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">No upcoming interviews scheduled.</p>
          ) : (
            <div className="space-y-3">
              {upcomingInterviews.slice(0, 4).map((iv) => (
                <div
                  key={iv._id}
                  className="p-3 rounded-xl bg-violet-50/50 border border-violet-100 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {iv.roundTitle} — {iv.job?.title}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {new Date(iv.scheduledAt).toLocaleString()} • {iv.company?.name}
                    </p>
                  </div>
                  <StatusBadge status={iv.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
