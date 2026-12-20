import React, { useEffect, useState } from 'react';
import { Download, Printer, BarChart3, Users, Eye, ShieldAlert } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import api, { getReportExportUrl, extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/common/StatCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const PIE_COLORS = ['#10b981', '#f59e0b', '#ef4444'];

const ReportsAnalytics = () => {
  const toast = useToast();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/analytics/reports');
        setReport(data);
      } catch (err) {
        toast.error(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading || !report) {
    return <LoadingSpinner label="Generating institutional reports..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Reports &amp; Analytics
          </h1>
          <p className="text-sm text-slate-500">
            Institutional trends, similarity risk analysis, and downloadable accreditation exports.
          </p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <a href={getReportExportUrl('projects')} className="btn-secondary text-xs">
            <Download className="h-4 w-4" /> Projects CSV
          </a>
          <a href={getReportExportUrl('students')} className="btn-secondary text-xs">
            <Download className="h-4 w-4" /> Students CSV
          </a>
          <a href={getReportExportUrl('plagiarism')} className="btn-secondary text-xs">
            <Download className="h-4 w-4" /> Plagiarism CSV
          </a>
          <button onClick={() => window.print()} className="btn-primary text-xs">
            <Printer className="h-4 w-4" /> Print Summary
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Projects" value={report.summary.totalProjects} icon={BarChart3} tone="indigo" />
        <StatCard title="Total Students" value={report.summary.totalStudents} icon={Users} tone="sky" />
        <StatCard title="Repository Views" value={report.summary.totalViews} icon={Eye} tone="emerald" />
        <StatCard
          title="Avg. Similarity"
          value={`${report.summary.avgSimilarity}%`}
          subtitle={`${report.summary.totalDownloads} total downloads`}
          icon={ShieldAlert}
          tone="amber"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-4 font-display text-base font-bold text-slate-900">
            Projects by Domain / Category
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={report.byCategory}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="category" width={140} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" name="Projects" fill="#4f46e5" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="mb-4 font-display text-base font-bold text-slate-900">
            Similarity Risk Distribution
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={report.byRisk}
                  dataKey="count"
                  nameKey="riskLevel"
                  cx="50%"
                  cy="50%"
                  outerRadius={95}
                  label={({ riskLevel, count }) => `${riskLevel.toUpperCase()}: ${count}`}
                >
                  {report.byRisk.map((entry, idx) => (
                    <Cell
                      key={entry.riskLevel}
                      fill={
                        entry.riskLevel === 'high'
                          ? PIE_COLORS[2]
                          : entry.riskLevel === 'moderate'
                          ? PIE_COLORS[1]
                          : PIE_COLORS[0]
                      }
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5 lg:col-span-2">
          <h3 className="mb-4 font-display text-base font-bold text-slate-900">
            Monthly Submission Velocity
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={report.monthlySubmissions}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="count" name="Submissions" stroke="#0ea5e9" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Department Summary Table */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="font-display text-base font-bold text-slate-900">
            Department Breakdown Table
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Department</th>
                <th className="px-4 py-3 text-center">Total</th>
                <th className="px-4 py-3 text-center">Approved</th>
                <th className="px-4 py-3 text-center">Pending</th>
                <th className="px-4 py-3 text-center">Rejected</th>
                <th className="px-4 py-3 text-center">Archived</th>
                <th className="px-5 py-3 text-right">Avg Similarity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.byDepartment.map((d) => (
                <tr key={d.department}>
                  <td className="px-5 py-3 font-semibold text-slate-900">{d.department}</td>
                  <td className="px-4 py-3 text-center font-bold">{d.total}</td>
                  <td className="px-4 py-3 text-center text-emerald-700">{d.approved}</td>
                  <td className="px-4 py-3 text-center text-amber-700">{d.pending}</td>
                  <td className="px-4 py-3 text-center text-rose-700">{d.rejected}</td>
                  <td className="px-4 py-3 text-center text-slate-600">{d.archived}</td>
                  <td className="px-5 py-3 text-right font-semibold">{d.avgSimilarity}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ReportsAnalytics;
