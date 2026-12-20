import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Eye,
  Edit3,
  Trash2,
  FolderKanban,
  Download,
} from 'lucide-react';
import api, { getDownloadUrl, extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ProjectDetailModal from '../../components/projects/ProjectDetailModal';
import { StatusBadge, RiskBadge } from '../../components/common/StatusBadge';
import { formatDate } from '../../utils/formatters';

const MyProjects = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState(null);

  const loadMyProjects = useCallback(async () => {
    setLoading(true);
    try {
      const url = statusFilter ? `/projects/my?status=${statusFilter}` : '/projects/my';
      const { data } = await api.get(url);
      setProjects(data.projects || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadMyProjects();
    const onRefresh = () => loadMyProjects();
    window.addEventListener('app:refresh', onRefresh);
    return () => window.removeEventListener('app:refresh', onRefresh);
  }, [loadMyProjects]);

  const handleWithdraw = async (p) => {
    if (!window.confirm(`Withdraw and delete "${p.title}"?`)) return;
    try {
      const { data } = await api.delete(`/projects/${p._id}`);
      toast.success(data.message);
      setSelected(null);
      loadMyProjects();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">My Projects</h1>
          <p className="text-sm text-slate-500">
            View all your academic submissions, check similarity scores, read faculty feedback, and resubmit revisions.
          </p>
        </div>
        <button onClick={() => navigate('/student/submit')} className="btn-primary">
          <Plus className="h-4 w-4" /> Submit New Project
        </button>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        {[
          ['', 'All'],
          ['pending', 'Pending'],
          ['under_review', 'Under Review'],
          ['revision_required', 'Revision Required'],
          ['approved', 'Approved'],
          ['rejected', 'Rejected'],
          ['archived', 'Archived'],
        ].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setStatusFilter(val)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              statusFilter === val
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No submissions in this view"
          description="Submit your academic project report to begin automated screening and faculty review."
          action={
            <button onClick={() => navigate('/student/submit')} className="btn-primary">
              <Plus className="h-4 w-4" /> Submit New Project
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((p) => {
            const canEdit = ['pending', 'revision_required'].includes(p.status);
            const canDelete = p.status === 'pending';
            return (
              <div key={p._id} className="card flex flex-col p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge status={p.status} />
                  <RiskBadge score={p.similarity?.score || 0} riskLevel={p.similarity?.riskLevel || 'low'} />
                </div>
                <h3 className="mt-3 font-display text-lg font-bold text-slate-900">{p.title}</h3>
                <p className="mt-1.5 line-clamp-2 flex-1 text-sm text-slate-600">{p.abstract}</p>

                {p.review?.feedback && (
                  <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 text-xs text-indigo-900">
                    <span className="font-bold">Admin Feedback:</span> {p.review.feedback}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>
                    {p.academicYear} • {formatDate(p.submittedAt || p.createdAt)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setSelected(p)}
                      className="btn-secondary px-2.5 py-1.5 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" /> Details
                    </button>
                    {p.document?.storageProvider && p.document.storageProvider !== 'none' && (
                      <a
                        href={getDownloadUrl(p._id)}
                        className="btn-secondary px-2.5 py-1.5 text-xs"
                        title="Download my file"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {canEdit && (
                      <button
                        onClick={() => navigate('/student/submit', { state: { editProject: p } })}
                        className="btn-primary px-2.5 py-1.5 text-xs"
                      >
                        <Edit3 className="h-3.5 w-3.5" />{' '}
                        {p.status === 'revision_required' ? 'Resubmit' : 'Edit'}
                      </button>
                    )}
                    {canDelete && (
                      <button
                        onClick={() => handleWithdraw(p)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Withdraw pending submission"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ProjectDetailModal
        project={selected}
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        actions={
          selected && ['pending', 'revision_required'].includes(selected.status) ? (
            <button
              onClick={() => navigate('/student/submit', { state: { editProject: selected } })}
              className="btn-primary"
            >
              <Edit3 className="h-4 w-4" />
              {selected.status === 'revision_required' ? 'Revise & Resubmit' : 'Edit Project'}
            </button>
          ) : null
        }
      />
    </div>
  );
};

export default MyProjects;
