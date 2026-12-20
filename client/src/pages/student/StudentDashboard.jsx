import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  UploadCloud,
  Bell,
  MessageSquareText,
  BookOpen,
  ArrowRight,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/common/StatCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { StatusBadge, RiskBadge } from '../../components/common/StatusBadge';
import { formatDate, timeAgo } from '../../utils/formatters';

const StudentDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.get('/analytics/student/dashboard');
      setData(res.data);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    const onRefresh = () => loadDashboard();
    window.addEventListener('app:refresh', onRefresh);
    window.addEventListener('app:notification', onRefresh);
    return () => {
      window.removeEventListener('app:refresh', onRefresh);
      window.removeEventListener('app:notification', onRefresh);
    };
  }, [loadDashboard]);

  if (loading || !data) {
    return <LoadingSpinner label="Loading your student workspace..." />;
  }

  const { stats, recentSubmissions, feedbackItems, latestNotifications } = data;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-sky-600 p-6 text-white shadow-elevated sm:p-8">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-sky-200">
              {user?.usn} • {user?.department}
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
              Welcome back, {user?.fullName?.split(' ')[0]}!
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-indigo-100">
              Track your academic submissions, inspect faculty feedback, or explore {stats.repositoryCount} approved projects in the shared campus repository.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => navigate('/student/submit')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
            >
              <UploadCloud className="h-4 w-4" /> Submit New Project
            </button>
            <button
              onClick={() => navigate('/student/repository')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/20"
            >
              <BookOpen className="h-4 w-4" /> Browse Repository
            </button>
          </div>
        </div>
      </div>

      {/* 5 Required KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          title="Submitted"
          value={stats.totalSubmitted}
          subtitle="Total projects"
          icon={FolderKanban}
          tone="indigo"
          onClick={() => navigate('/student/my-projects')}
        />
        <StatCard
          title="Approved"
          value={stats.approvedProjects}
          subtitle="Published live"
          icon={CheckCircle2}
          tone="emerald"
          onClick={() => navigate('/student/my-projects')}
        />
        <StatCard
          title="Pending"
          value={stats.pendingProjects}
          subtitle="Under review"
          icon={Clock}
          tone="amber"
          onClick={() => navigate('/student/status')}
        />
        <StatCard
          title="Revision Req."
          value={stats.revisionRequired}
          subtitle="Action needed"
          icon={AlertCircle}
          tone="orange"
          onClick={() => navigate('/student/my-projects')}
        />
        <StatCard
          title="Rejected"
          value={stats.rejectedProjects}
          subtitle="See feedback"
          icon={XCircle}
          tone="rose"
          onClick={() => navigate('/student/my-projects')}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Recent Submissions */}
        <div className="card overflow-hidden xl:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="font-display text-base font-bold text-slate-900">Recent Submissions</h3>
            <button
              onClick={() => navigate('/student/my-projects')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {recentSubmissions.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-500">You have not submitted any projects yet.</p>
              <button onClick={() => navigate('/student/submit')} className="btn-primary mt-3 text-xs">
                <UploadCloud className="h-4 w-4" /> Submit Your First Project
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentSubmissions.map((p) => (
                <div key={p._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900">{p.title}</p>
                    <p className="text-xs text-slate-500">
                      {p.academicYear} • Updated {formatDate(p.updatedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <RiskBadge score={p.similarity?.score || 0} riskLevel={p.similarity?.riskLevel || 'low'} />
                    <StatusBadge status={p.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="card xl:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
              <Bell className="h-4 w-4 text-indigo-600" /> Latest Notifications
            </h3>
            <button
              onClick={() => navigate('/student/notifications')}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              See All
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {latestNotifications.map((n) => (
              <div key={n._id} className={`px-5 py-3.5 ${n.isRead ? '' : 'bg-indigo-50/40'}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-slate-900">{n.title}</p>
                  <span className="shrink-0 text-[11px] text-slate-400">{timeAgo(n.createdAt)}</span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{n.message}</p>
              </div>
            ))}
            {latestNotifications.length === 0 && (
              <p className="p-8 text-center text-sm text-slate-400">No notifications yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Latest Admin Feedback */}
      <div className="card">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
            <MessageSquareText className="h-4 w-4 text-indigo-600" /> Latest Admin Feedback
          </h3>
        </div>
        {feedbackItems.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            Reviewer feedback and rubric notes will appear here once faculty evaluates your projects.
          </p>
        ) : (
          <div className="grid gap-4 p-5 md:grid-cols-2">
            {feedbackItems.map((item) => (
              <div key={item._id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="line-clamp-1 font-semibold text-slate-900">{item.title}</p>
                  <StatusBadge status={item.status} />
                </div>
                <p className="mt-2 text-sm text-slate-700">{item.review?.feedback}</p>
                <p className="mt-2 text-xs text-slate-400">
                  Reviewed by {item.review?.reviewerName || 'Admin'} • {formatDate(item.review?.reviewedAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;
