import React, { useEffect, useState, useCallback } from 'react';
import { Archive, RotateCcw, Eye, Layers, Search } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ProjectDetailModal from '../../components/projects/ProjectDetailModal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DEFAULT_ACADEMIC_YEARS, formatDate } from '../../utils/formatters';

const ArchiveManagement = () => {
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [year, setYear] = useState('');
  const [batchYear, setBatchYear] = useState('2023-24');
  const [batchReason, setBatchReason] = useState('Completed academic cohort archival');
  const [archiving, setArchiving] = useState(false);
  const [selected, setSelected] = useState(null);

  const loadArchived = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ archived: 'true', limit: 100 });
      if (search.trim()) params.set('search', search.trim());
      if (year) params.set('academicYear', year);
      const { data } = await api.get(`/projects?${params.toString()}`);
      setProjects(data.projects || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, year]);

  useEffect(() => {
    const t = setTimeout(loadArchived, 200);
    return () => clearTimeout(t);
  }, [loadArchived]);

  const handleBatchArchive = async (e) => {
    e.preventDefault();
    if (!window.confirm(`Archive all currently approved projects from ${batchYear}?`)) return;
    setArchiving(true);
    try {
      const { data } = await api.post('/projects/archive/batch', {
        academicYear: batchYear,
        reason: batchReason,
      });
      toast.success(data.message);
      loadArchived();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setArchiving(false);
    }
  };

  const handleRestore = async (p) => {
    try {
      const { data } = await api.patch(`/projects/${p._id}/restore`);
      toast.success(data.message);
      setSelected(null);
      loadArchived();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Archive Management
        </h1>
        <p className="text-sm text-slate-500">
          Preserve historical academic cohorts permanently and restore archived submissions whenever needed.
        </p>
      </div>

      {/* Batch Archive Card */}
      <form onSubmit={handleBatchArchive} className="card grid gap-4 p-5 md:grid-cols-12 md:items-end">
        <div className="md:col-span-3">
          <label className="label-text">Academic Year Cohort</label>
          <select
            className="input-field"
            value={batchYear}
            onChange={(e) => setBatchYear(e.target.value)}
          >
            {DEFAULT_ACADEMIC_YEARS.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-6">
          <label className="label-text">Archival Reason / Note</label>
          <input
            className="input-field"
            value={batchReason}
            onChange={(e) => setBatchReason(e.target.value)}
            placeholder="Reason for cohort preservation"
          />
        </div>
        <div className="md:col-span-3">
          <button type="submit" disabled={archiving} className="btn-primary w-full">
            <Layers className="h-4 w-4" />
            {archiving ? 'Archiving...' : 'Batch Archive Year'}
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="card flex flex-wrap gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            className="input-field pl-10"
            placeholder="Search archived projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input-field w-full sm:w-48"
          value={year}
          onChange={(e) => setYear(e.target.value)}
        >
          <option value="">All Archived Years</option>
          {DEFAULT_ACADEMIC_YEARS.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {/* Archived List */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading archive..." />
        ) : projects.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Archive}
              title="No archived projects found"
              description="Projects moved to the long-term institutional archive will appear here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-4 py-3">Cohort</th>
                  <th className="px-4 py-3">Archive Reason</th>
                  <th className="px-4 py-3">Archived On</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projects.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{p.title}</p>
                      <p className="text-xs text-slate-500">
                        {p.submittedBy?.fullName || '—'} • {p.department}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status="archived" />
                      <p className="mt-1 text-xs font-medium text-slate-500">{p.academicYear}</p>
                    </td>
                    <td className="max-w-xs px-4 py-3.5 text-xs text-slate-600">
                      {p.archiveReason || 'Long-term preservation'}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatDate(p.archivedAt || p.updatedAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelected(p)}
                          className="btn-secondary px-2.5 py-1.5 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </button>
                        <button
                          onClick={() => handleRestore(p)}
                          className="btn-primary px-2.5 py-1.5 text-xs"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Restore
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ProjectDetailModal
        project={selected}
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        actions={
          selected && (
            <button onClick={() => handleRestore(selected)} className="btn-primary">
              <RotateCcw className="h-4 w-4" /> Restore to Active Status
            </button>
          )
        }
      />
    </div>
  );
};

export default ArchiveManagement;
