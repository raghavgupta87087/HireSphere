import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Building2, Briefcase, Flag, Award } from 'lucide-react';
import apiClient from '../../api/client';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/analytics/admin')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading platform analytics..." />;

  const { summary, applicationsByStatus = [] } = data || {};
  const maxStage = Math.max(1, ...applicationsByStatus.map((s) => s.count));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Analytics</h1>
        <p className="text-sm text-slate-500">
          Monitor platform-wide registrations, verifications, hiring funnel, and reports.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          {
            label: 'Total Users',
            value: summary?.totalUsers || 0,
            sub: `${summary?.candidates || 0} cand • ${summary?.recruiters || 0} rec`,
            icon: Users,
            to: '/admin/users',
          },
          {
            label: 'Companies',
            value: summary?.totalCompanies || 0,
            sub: `${summary?.pendingCompanies || 0} pending approval`,
            icon: Building2,
            to: '/admin/companies',
          },
          {
            label: 'Job Postings',
            value: summary?.totalJobs || 0,
            sub: `${summary?.openJobs || 0} currently open`,
            icon: Briefcase,
            to: '/admin/jobs',
          },
          {
            label: 'Selection Rate',
            value: `${summary?.selectionRate || 0}%`,
            sub: `${summary?.selectedCount || 0} / ${summary?.totalApplications || 0} apps`,
            icon: Award,
            to: '/admin',
          },
          {
            label: 'Open Reports',
            value: summary?.openReports || 0,
            sub: 'Needs moderation review',
            icon: Flag,
            to: '/admin/reports',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-indigo-300 transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>{card.label}</span>
                <Icon className="w-4 h-4 text-indigo-600" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900 mt-2">{card.value}</p>
              <p className="text-[11px] text-slate-500 mt-1">{card.sub}</p>
            </Link>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="font-bold text-slate-900">Platform-Wide Application Pipeline</h2>
        <div className="space-y-3">
          {applicationsByStatus.map((stage) => (
            <div key={stage.status} className="space-y-1">
              <div className="flex justify-between text-xs font-medium">
                <span>{stage.status}</span>
                <span className="font-bold">{stage.count}</span>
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
    </div>
  );
}
