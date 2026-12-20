import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  Eye,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Archive,
  Trash2,
  Star,
  FolderKanban,
  RefreshCw,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ProjectDetailModal from '../../components/projects/ProjectDetailModal';
import { StatusBadge, RiskBadge } from '../../components/common/StatusBadge';
import {
  DEFAULT_DEPARTMENTS,
  DEFAULT_ACADEMIC_YEARS,
  formatDate,
} from '../../utils/formatters';

const ProjectsManagement = ({
  title = 'All Projects',
  subtitle = 'Browse, review, approve, revise, or archive academic project submissions.',
  presetStatus = '',
}) => {
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    status: presetStatus,
    department: '',
    academicYear: '',
    riskLevel: '',
  });
  const [selected, setSelected] = useState(null);

  // Review modal state
  const [reviewTarget, setReviewTarget] = useState(null);
  const [decision, setDecision] = useState('approved');
  const [feedback, setFeedback] = useState('');
  const [rubric, setRubric] = useState({
    originality: 8,
    technicalDepth: 8,
    documentation: 8,
    impact: 8,
  });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setFilters((f) => ({ ...f, status: presetStatus }));
  }, [presetStatus]);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: 50 });
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params.set(k, v);
      });
      const { data } = await api.get(`/projects?${params.toString()}`);
      setProjects(data.projects || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(loadProjects, 200);
    return () => clearTimeout(t);
  }, [loadProjects]);

  useEffect(() => {
    const onRefresh = () => loadProjects();
    window.addEventListener('app:refresh', onRefresh);
    return () => window.removeEventListener('app:refresh', onRefresh);
  }, [loadProjects]);

  const openDetails = async (id) => {
    try {
      const { data } = await api.get(`/projects/${id}`);
      setSelected(data.project);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const openReview = (project, defaultDecision = 'approved') => {
    setReviewTarget(project);
    setDecision(defaultDecision);
    setFeedback(project.review?.feedback || '');
    setRubric(
      project.review?.rubricScores || {
        originality: 8,
        technicalDepth: 8,
        documentation: 8,
        impact: 8,
      }
    );
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSubmittingReview(true);
    try {
      const { data } = await api.patch(`/projects/${reviewTarget._id}/review`, {
        decision,
        feedback,
        rubricScores: rubric,
      });
      toast.success(data.message);
      setReviewTarget(null);
      setSelected(null);
      loadProjects();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleArchive = async (project) => {
    const reason = window.prompt('Archive reason (optional):', 'Archived for long-term preservation');
    if (reason === null) return;
    try {
      const { data } = await api.patch(`/projects/${project._id}/archive`, { reason });
      toast.success(data.message);
      setSelected(null);
      loadProjects();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleToggleFeature = async (project) => {
    try {
      const { data } = await api.patch(`/projects/${project._id}/feature`);
      toast.success(data.message);
      loadProjects();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async (project) => {
    if (!window.confirm(`Permanently delete "${project.title}" and its attached file?`)) return;
    try {
      const { data } = await api.delete(`/projects/${project._id}`);
      toast.success(data.message);
      setSelected(null);
      loadProjects();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
        <button onClick={loadProjects} className="btn-secondary">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            className="input-field pl-10"
            placeholder="Search title, abstract, tech, supervisor..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        {!presetStatus && (
          <select
            className="input-field"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending Review</option>
            <option value="under_review">Under Review</option>
            <option value="revision_required">Revision Required</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="archived">Archived</option>
          </select>
        )}
        <select
          className="input-field"
          value={filters.department}
          onChange={(e) => setFilters({ ...filters, department: e.target.value })}
        >
          <option value="">All Departments</option>
          {DEFAULT_DEPARTMENTS.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select
          className="input-field"
          value={filters.academicYear}
          onChange={(e) => setFilters({ ...filters, academicYear: e.target.value })}
        >
          <option value="">All Years</option>
          {DEFAULT_ACADEMIC_YEARS.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        {presetStatus && (
          <select
            className="input-field"
            value={filters.riskLevel}
            onChange={(e) => setFilters({ ...filters, riskLevel: e.target.value })}
          >
            <option value="">All Similarity Risks</option>
            <option value="low">Low Similarity</option>
            <option value="moderate">Moderate Overlap</option>
            <option value="high">High Risk Alert</option>
          </select>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading projects..." />
        ) : projects.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={FolderKanban}
              title="No projects match this view"
              description="Submitted academic projects matching the active status and filters will appear here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-4 py-3">Submitted By</th>
                  <th className="px-4 py-3">Year / Date</th>
                  <th className="px-4 py-3">Similarity</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projects.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="max-w-xs px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        {p.isFeatured && (
                          <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" />
                        )}
                        <p className="truncate font-semibold text-slate-900">{p.title}</p>
                      </div>
                      <p className="truncate text-xs text-slate-500">
                        {p.category} • {p.department}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-semibold text-slate-800">{p.submittedBy?.fullName || '—'}</p>
                      <p className="text-slate-400">{p.submittedBy?.usn}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-medium text-slate-700">{p.academicYear}</p>
                      <p className="text-slate-400">{formatDate(p.submittedAt || p.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <RiskBadge
                        score={p.similarity?.score || 0}
                        riskLevel={p.similarity?.riskLevel || 'low'}
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openDetails(p._id)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                          title="Inspect Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openReview(p, 'approved')}
                          className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                          title="Review / Decide"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                        {p.status === 'approved' && (
                          <button
                            onClick={() => handleToggleFeature(p)}
                            className="rounded-lg p-1.5 text-amber-500 hover:bg-amber-50"
                            title="Toggle Featured"
                          >
                            <Star className={`h-4 w-4 ${p.isFeatured ? 'fill-amber-400' : ''}`} />
                          </button>
                        )}
                        {!p.isArchived && (
                          <button
                            onClick={() => handleArchive(p)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                            title="Archive Project"
                          >
                            <Archive className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(p)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete Project"
                        >
                          <Trash2 className="h-4 w-4" />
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

      {/* Details Modal */}
      <ProjectDetailModal
        project={selected}
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        actions={
          selected && (
            <>
              <button
                onClick={() => openReview(selected, 'revision_required')}
                className="btn-secondary"
              >
                <AlertCircle className="h-4 w-4 text-orange-500" /> Request Revision
              </button>
              <button
                onClick={() => openReview(selected, 'rejected')}
                className="btn-danger"
              >
                <XCircle className="h-4 w-4" /> Reject
              </button>
              <button
                onClick={() => openReview(selected, 'approved')}
                className="btn-primary bg-emerald-600 hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" /> Approve
              </button>
            </>
          )
        }
      />

      {/* Review Modal */}
      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title="Faculty Review & Decision"
        subtitle={reviewTarget?.title}
        size="md"
      >
        <form onSubmit={submitReview} className="space-y-4">
          <div>
            <label className="label-text">Decision *</label>
            <select
              className="input-field"
              value={decision}
              onChange={(e) => setDecision(e.target.value)}
            >
              <option value="approved">Approve &amp; Publish to Repository</option>
              <option value="under_review">Mark Under Review</option>
              <option value="revision_required">Request Revision</option>
              <option value="rejected">Reject Submission</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['originality', 'Originality'],
              ['technicalDepth', 'Technical'],
              ['documentation', 'Docs'],
              ['impact', 'Impact'],
            ].map(([key, label]) => (
              <div key={key}>
                <label className="label-text text-[10px]">{label} (0-10)</label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  className="input-field py-2 text-center font-bold"
                  value={rubric[key] ?? 8}
                  onChange={(e) => setRubric({ ...rubric, [key]: Number(e.target.value) })}
                />
              </div>
            ))}
          </div>

          <div>
            <label className="label-text">
              Reviewer Feedback {['rejected', 'revision_required'].includes(decision) ? '*' : '(optional)'}
            </label>
            <textarea
              rows={4}
              required={['rejected', 'revision_required'].includes(decision)}
              className="input-field resize-none"
              placeholder="Provide constructive evaluation notes, strengths, or required revisions..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setReviewTarget(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submittingReview} className="btn-primary">
              {submittingReview ? 'Submitting...' : 'Save Review Decision'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProjectsManagement;
