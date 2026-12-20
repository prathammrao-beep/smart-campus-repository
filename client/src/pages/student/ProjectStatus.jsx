import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, Clock, AlertCircle, XCircle, Archive, ShieldCheck } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { StatusBadge, RiskBadge } from '../../components/common/StatusBadge';
import { formatDateTime } from '../../utils/formatters';

const buildStages = (status) => {
  const isRejected = status === 'rejected';
  const isRevision = status === 'revision_required';
  const isApproved = status === 'approved' || status === 'archived';
  const isArchived = status === 'archived';
  const isReview = ['under_review', 'revision_required', 'approved', 'rejected', 'archived'].includes(status);

  return [
    { label: 'Submitted', done: true, icon: Clock },
    { label: 'Plagiarism Screened', done: true, icon: ShieldCheck },
    { label: 'Faculty Review', done: isReview, active: status === 'pending', icon: Clock },
    isRejected
      ? { label: 'Rejected', done: true, error: true, icon: XCircle }
      : isRevision
      ? { label: 'Revision Needed', done: true, warn: true, icon: AlertCircle }
      : { label: 'Approved', done: isApproved, icon: CheckCircle2 },
    { label: 'Archived', done: isArchived, icon: Archive },
  ];
};

const ProjectStatus = () => {
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/projects/my');
      setProjects(data.projects || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const onRefresh = () => load();
    window.addEventListener('app:refresh', onRefresh);
    return () => window.removeEventListener('app:refresh', onRefresh);
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Project Status Tracker
        </h1>
        <p className="text-sm text-slate-500">
          Live progress across submission, TF-IDF screening, faculty review, approval, and archiving.
        </p>
      </div>

      {loading ? (
        <LoadingSpinner label="Tracking project milestones..." />
      ) : projects.length === 0 ? (
        <EmptyState
          title="Nothing to track yet"
          description="Submit a project to follow its real-time review lifecycle here."
        />
      ) : (
        <div className="space-y-5">
          {projects.map((p) => {
            const stages = buildStages(p.status);
            return (
              <div key={p._id} className="card p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900">{p.title}</h3>
                    <p className="text-xs text-slate-500">
                      {p.department} • {p.academicYear} • Last updated {formatDateTime(p.updatedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <RiskBadge score={p.similarity?.score || 0} riskLevel={p.similarity?.riskLevel || 'low'} />
                    <StatusBadge status={p.status} />
                  </div>
                </div>

                {/* Progress Stepper */}
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {stages.map((st) => {
                    const Icon = st.icon;
                    const color = st.error
                      ? 'border-rose-200 bg-rose-50 text-rose-700'
                      : st.warn
                      ? 'border-orange-200 bg-orange-50 text-orange-700'
                      : st.done
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : st.active
                      ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-slate-50 text-slate-400';

                    return (
                      <div
                        key={st.label}
                        className={`flex flex-col items-center rounded-xl border p-3 text-center ${color}`}
                      >
                        <Icon className="h-5 w-5" />
                        <span className="mt-1.5 text-xs font-bold">{st.label}</span>
                      </div>
                    );
                  })}
                </div>

                {p.review?.feedback && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
                    <span className="font-bold text-slate-900">Reviewer Notes:</span>{' '}
                    {p.review.feedback}
                  </div>
                )}

                {p.history?.length > 0 && (
                  <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      Recent Events
                    </p>
                    {[...p.history].reverse().slice(0, 3).map((h, i) => (
                      <div key={i} className="flex flex-wrap justify-between gap-2 text-xs text-slate-600">
                        <span>
                          <span className="font-semibold text-slate-800">{h.action}</span>
                          {h.note ? ` — ${h.note}` : ''}
                        </span>
                        <span className="text-slate-400">{formatDateTime(h.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ProjectStatus;
