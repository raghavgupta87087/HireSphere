import { Link } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  CalendarClock,
  BarChart3,
  ShieldCheck,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';

export default function HomePage() {
  const features = [
    {
      icon: Briefcase,
      title: 'Structured Job Discovery',
      desc: 'Advanced filtering by skills, salary, work mode, experience, and transparent skill-match insights.',
    },
    {
      icon: CalendarClock,
      title: 'Multi-Round Interviews',
      desc: 'Schedule video, phone, or onsite rounds with .ics calendar export and real-time updates.',
    },
    {
      icon: CheckCircle2,
      title: '100-Point Evaluation Scorecards',
      desc: 'Standardized rubric across technical knowledge, problem-solving, communication, and practical skills.',
    },
    {
      icon: BarChart3,
      title: 'Recruitment Funnel Analytics',
      desc: 'MongoDB aggregation pipelines tracking stage-wise conversion, selection rates, and pipeline health.',
    },
    {
      icon: Sparkles,
      title: 'Resume Parsing & Offer Letters',
      desc: 'Extract skills for candidate review and generate downloadable PDF offer letters for selected hires.',
    },
    {
      icon: ShieldCheck,
      title: 'Verified Companies & Moderation',
      desc: 'Admin verification workflow for employers, job moderation, and platform-wide audit logging.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />

      <main className="flex-1">
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white py-20 sm:py-28">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold mb-6">
                End-to-End Applicant Tracking System
              </span>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
                Hire Smarter. Track Every Stage.{' '}
                <span className="text-indigo-400">Land Your Next Role.</span>
              </h1>
              <p className="mt-6 text-lg text-slate-300 leading-relaxed max-w-2xl">
                HireSphere connects candidates, recruiters, and platform administrators inside one
                unified ATS—supporting job discovery, resume parsing, multi-round interviews,
                scorecards, and offer letter generation.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  to="/jobs"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold transition-colors shadow-lg"
                >
                  Explore Open Jobs <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold transition-colors"
                >
                  Create Free Account
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-bold text-slate-900">
              Built for Every Stage of Recruitment
            </h2>
            <p className="mt-3 text-slate-600">
              Dedicated workspaces for Candidates, Recruiters, and Admins powered by role-based
              access control and real-time notifications.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-shadow"
                >
                  <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900">{f.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <p>© {new Date().getFullYear()} HireSphere ATS. Built with MongoDB, Express, React & Node.js.</p>
          <div className="flex gap-6">
            <Link to="/jobs" className="hover:text-indigo-600">Jobs</Link>
            <Link to="/login" className="hover:text-indigo-600">Sign In</Link>
            <Link to="/register" className="hover:text-indigo-600">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
