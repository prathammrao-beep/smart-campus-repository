import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  FolderKanban,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Archive,
  ShieldAlert,
  Activity,
  UserPlus,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/common/StatCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { StatusBadge, RiskBadge } from '../../components/common/StatusBadge';
import { formatDate, timeAgo } from '../../utils/formatters';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.get('/analytics/admin/dashboard');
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
    return () => window.removeEventListener('app:refresh', onRefresh);
  }, [loadDashboard]);

  if (loading || !data) {
    return <LoadingSpinner label="Loading campus analytics..." />;
  }

  const { stats, charts, recentSubmissions, recentStudents, approvalActivity, recentActivities } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Admin Command Center
          </h1>
          <p className="text-sm text-slate-500">
            Real-time overview of students, project submissions, reviews, and plagiarism governance.
          </p>
        </div>
        <button onClick={loadDashboard} className="btn-secondary">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Registered Students"
          value={stats.totalStudents}
          subtitle={`${stats.activeStudents} active accounts`}
          icon={Users}
          tone="indigo"
          onClick={() => navigate('/admin/students')}
        />
        <StatCard
          title="Submitted Projects"
          value={stats.totalProjects}
          subtitle="All cohorts combined"
          icon={FolderKanban}
          tone="sky"
          onClick={() => navigate('/admin/projects')}
        />
        <StatCard
          title="Pending Reviews"
          value={stats.pendingReviews}
          subtitle="Awaiting decision"
          icon={Clock}
          tone="amber"
          onClick={() => navigate('/admin/pending')}
        />
        <StatCard
          title="Approved Projects"
          value={stats.approvedProjects}
          subtitle="Live in repository"
          icon={CheckCircle2}
          tone="emerald"
          onClick={() => navigate('/admin/approved')}
        />
        <StatCard
          title="Rejected Projects"
          value={stats.rejectedProjects}
          subtitle="Declined submissions"
          icon={XCircle}
          tone="rose"
          onClick={() => navigate('/admin/rejected')}
        />
        <StatCard
          title="Revision Required"
          value={stats.revisionRequired}
          subtitle="Returned to students"
          icon={AlertCircle}
          tone="orange"
          onClick={() => navigate('/admin/projects?status=revision_required')}
        />
        <StatCard
          title="Archived Projects"
          value={stats.archivedProjects}
          subtitle="Long-term preserved"
          icon={Archive}
          tone="slate"
          onClick={() => navigate('/admin/archive')}
        />
        <StatCard
          title="Plagiarism Alerts"
          value={stats.plagiarismAlerts}
          subtitle="Above similarity threshold"
          icon={ShieldAlert}
          tone="violet"
          onClick={() => navigate('/admin/plagiarism')}
        />
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-4 font-display text-base font-bold text-slate-900">
            Department-Wise Project Statistics
          </h3>
          <div className="h-72">
            {charts.departmentStats.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.departmentStats} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="shortName" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(val, name) => [val, name]}
                    labelFormatter={(label, payload) => payload?.[0]?.payload?.department || label}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="total" name="Total" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="approved" name="Approved" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="pending" name="Pending" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No department project data yet.
              </div>
            )}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="mb-4 font-display text-base font-bold text-slate-900">
            Academic Year-Wise Project Statistics
          </h3>
          <div className="h-72">
            {charts.yearStats.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.yearStats} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="total" name="Submitted" stroke="#4f46e5" fill="#c7d2fe" strokeWidth={2} />
                  <Area type="monotone" dataKey="approved" name="Approved" stroke="#0ea5e9" fill="#bae6fd" strokeWidth={2} />
                  <Area type="monotone" dataKey="archived" name="Archived" stroke="#64748b" fill="#e2e8f0" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No year-wise project data yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Submissions & Students */}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="card overflow-hidden xl:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="font-display text-base font-bold text-slate-900">
              Recent Project Submissions
            </h3>
            <button
              onClick={() => navigate('/admin/projects')}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              View All
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Similarity</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentSubmissions.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <p className="line-clamp-1 font-semibold text-slate-900">{p.title}</p>
                      <p className="text-xs text-slate-500">{p.department} • {p.academicYear}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-slate-800">{p.submittedBy?.fullName || '—'}</p>
                      <p className="text-slate-400">{p.submittedBy?.usn}</p>
                    </td>
                    <td className="px-4 py-3">
                      <RiskBadge score={p.similarity?.score || 0} riskLevel={p.similarity?.riskLevel || 'low'} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.status} />
                    </td>
                  </tr>
                ))}
                {recentSubmissions.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-sm text-slate-400">
                      No submissions yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card xl:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
              <UserPlus className="h-4 w-4 text-indigo-600" /> Recent Student Registrations
            </h3>
            <button
              onClick={() => navigate('/admin/students')}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Manage
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentStudents.map((s) => (
              <div key={s._id} className="flex items-center justify-between px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{s.fullName}</p>
                  <p className="truncate text-xs text-slate-500">
                    {s.usn} • {s.department}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-slate-400">{formatDate(s.createdAt)}</span>
              </div>
            ))}
            {recentStudents.length === 0 && (
              <p className="px-5 py-8 text-center text-sm text-slate-400">No students registered yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Activity Logs Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <div className="border-b border-slate-100 px-5 py-4">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Project Approval Activity
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {approvalActivity.map((a) => (
              <div key={a._id} className="flex items-start justify-between gap-3 px-5 py-3 text-sm">
                <p className="text-slate-700">{a.summary}</p>
                <span className="shrink-0 text-xs text-slate-400">{timeAgo(a.createdAt)}</span>
              </div>
            ))}
            {approvalActivity.length === 0 && (
              <p className="px-5 py-8 text-center text-sm text-slate-400">No review decisions logged yet.</p>
            )}
          </div>
        </div>

        <div className="card">
          <div className="border-b border-slate-100 px-5 py-4">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
              <Activity className="h-4 w-4 text-indigo-600" /> Recent Admin &amp; System Activity
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {recentActivities.slice(0, 6).map((a) => (
              <div key={a._id} className="flex items-start justify-between gap-3 px-5 py-3 text-sm">
                <div className="min-w-0">
                  <p className="text-slate-700">{a.summary}</p>
                  <p className="text-[11px] font-medium uppercase text-slate-400">{a.action}</p>
                </div>
                <span className="shrink-0 text-xs text-slate-400">{timeAgo(a.createdAt)}</span>
              </div>
            ))}
            {recentActivities.length === 0 && (
              <p className="px-5 py-8 text-center text-sm text-slate-400">No recent activity.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
