import React from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Users,
  Calendar,
  Building2,
  UserCheck,
  ShieldAlert,
  Clock,
  Eye,
  Star,
} from 'lucide-react';
import Modal from '../common/Modal';
import { StatusBadge, RiskBadge } from '../common/StatusBadge';
import { getDownloadUrl } from '../../services/api';
import { formatDate, formatDateTime, formatFileSize } from '../../utils/formatters';

const ProjectDetailModal = ({ project, isOpen, onClose, actions, showSimilarityDetails = true }) => {
  if (!project) return null;

  const hasDoc = project.document && project.document.storageProvider !== 'none';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={project.title}
      subtitle={`${project.department} • Academic Year ${project.academicYear}`}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {hasDoc && (
              <a
                href={getDownloadUrl(project._id)}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
              >
                <Download className="h-4 w-4" />
                Download Document ({formatFileSize(project.document.size)})
              </a>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {actions}
            <button onClick={onClose} className="btn-secondary">
              Close
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Status & Meta Strip */}
        <div className="flex flex-wrap items-center gap-2.5">
          <StatusBadge status={project.status} />
          {project.isFeatured && (
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              <Star className="h-3 w-3 fill-indigo-500" /> Featured
            </span>
          )}
          {showSimilarityDetails && (
            <RiskBadge
              score={project.similarity?.score || 0}
              riskLevel={project.similarity?.riskLevel || 'low'}
              showLabel
            />
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            <Eye className="h-3.5 w-3.5" /> {project.viewsCount || 0} views
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            <Download className="h-3.5 w-3.5" /> {project.downloadsCount || 0} downloads
          </span>
        </div>

        {/* Metadata Grid */}
        <div className="grid gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-start gap-2.5">
            <UserCheck className="mt-0.5 h-4 w-4 text-indigo-500" />
            <div>
              <p className="text-[11px] font-semibold uppercase text-slate-400">Submitted By</p>
              <p className="text-sm font-semibold text-slate-800">
                {project.submittedBy?.fullName || 'Unknown'}
              </p>
              {project.submittedBy?.usn && (
                <p className="text-xs text-slate-500">{project.submittedBy.usn}</p>
              )}
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Building2 className="mt-0.5 h-4 w-4 text-indigo-500" />
            <div>
              <p className="text-[11px] font-semibold uppercase text-slate-400">Domain / Dept</p>
              <p className="text-sm font-semibold text-slate-800">{project.category}</p>
              <p className="text-xs text-slate-500">{project.department}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Calendar className="mt-0.5 h-4 w-4 text-indigo-500" />
            <div>
              <p className="text-[11px] font-semibold uppercase text-slate-400">Academic Info</p>
              <p className="text-sm font-semibold text-slate-800">
                {project.academicYear} • Sem {project.semester || '—'}
              </p>
              <p className="text-xs text-slate-500">Submitted {formatDate(project.submittedAt || project.createdAt)}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <FileText className="mt-0.5 h-4 w-4 text-indigo-500" />
            <div>
              <p className="text-[11px] font-semibold uppercase text-slate-400">Guide & File</p>
              <p className="text-sm font-semibold text-slate-800">
                {project.supervisorName || 'Not specified'}
              </p>
              <p className="truncate text-xs text-slate-500">
                {hasDoc ? `${project.document.originalName} (${project.document.storageProvider})` : 'No file attached'}
              </p>
            </div>
          </div>
        </div>

        {/* Abstract */}
        <div>
          <h4 className="mb-1.5 font-display text-sm font-bold text-slate-900">Abstract</h4>
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {project.abstract}
          </p>
        </div>

        {/* Keywords & Tech Stack */}
        <div className="grid gap-4 sm:grid-cols-2">
          {project.keywords?.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Keywords
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {project.keywords.map((kw, i) => (
                  <span
                    key={i}
                    className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700"
                  >
                    #{kw}
                  </span>
                ))}
              </div>
            </div>
          )}
          {project.techStack?.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Technology Stack
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {project.techStack.map((tech, i) => (
                  <span
                    key={i}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* External Links & Team */}
        {(project.repoUrl || project.demoUrl || project.teamMembers?.length > 0) && (
          <div className="grid gap-4 sm:grid-cols-2">
            {project.teamMembers?.length > 0 && (
              <div className="rounded-xl border border-slate-100 p-4">
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <Users className="h-3.5 w-3.5" /> Team Members
                </h4>
                <ul className="space-y-1.5">
                  {project.teamMembers.map((m, i) => (
                    <li key={i} className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-800">{m.name}</span>
                      <span className="text-xs text-slate-500">
                        {m.usn ? `${m.usn} • ` : ''}
                        {m.role}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {(project.repoUrl || project.demoUrl) && (
              <div className="rounded-xl border border-slate-100 p-4">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  External Resources
                </h4>
                <div className="space-y-2">
                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 text-sm font-medium text-indigo-600 hover:underline"
                    >
                      <ExternalLink className="h-4 w-4" /> Source Code Repository
                    </a>
                  )}
                  {project.demoUrl && (
                    <a
                      href={project.demoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 text-sm font-medium text-sky-600 hover:underline"
                    >
                      <ExternalLink className="h-4 w-4" /> Live Demo / Deployment
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Review Feedback */}
        {project.review?.feedback && (
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-sm font-bold text-indigo-950">Reviewer Feedback</h4>
              <span className="text-xs text-indigo-700">
                {project.review.reviewerName || 'Admin'} • {formatDateTime(project.review.reviewedAt)}
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-indigo-900/90">
              {project.review.feedback}
            </p>
            {project.review.rubricScores && (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {Object.entries({
                  Originality: project.review.rubricScores.originality,
                  'Technical Depth': project.review.rubricScores.technicalDepth,
                  Documentation: project.review.rubricScores.documentation,
                  Impact: project.review.rubricScores.impact,
                }).map(([label, val]) =>
                  val !== undefined && val !== null ? (
                    <div key={label} className="rounded-lg bg-white px-3 py-2 text-center shadow-sm">
                      <p className="text-[10px] font-semibold uppercase text-slate-400">{label}</p>
                      <p className="font-display text-base font-bold text-indigo-700">{val}/10</p>
                    </div>
                  ) : null
                )}
              </div>
            )}
          </div>
        )}

        {/* TF-IDF Similarity Report */}
        {showSimilarityDetails && project.similarity?.checkedAt && (
          <div className="rounded-2xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
                <ShieldAlert className="h-4 w-4 text-amber-500" />
                TF-IDF Plagiarism Screening Report
              </h4>
              <span className="text-xs text-slate-500">
                Checked {formatDateTime(project.similarity.checkedAt)}
              </span>
            </div>
            {project.similarity.matches?.length > 0 ? (
              <div className="mt-3 space-y-2.5">
                {project.similarity.matches.map((m, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900">{m.title}</p>
                        <p className="text-xs text-slate-500">
                          {m.authorName} {m.authorUsn ? `(${m.authorUsn})` : ''} • {m.department} ({m.academicYear})
                        </p>
                      </div>
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                        {Number(m.score).toFixed(1)}% match
                      </span>
                    </div>
                    {m.matchedTerms?.length > 0 && (
                      <p className="mt-2 text-xs text-slate-600">
                        <span className="font-semibold">Shared terms:</span>{' '}
                        {m.matchedTerms.join(', ')}
                      </p>
                    )}
                    {m.snippet && (
                      <p className="mt-1 rounded-lg bg-white p-2 text-xs italic text-slate-500">
                        &ldquo;{m.snippet}&rdquo;
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-emerald-700">
                No significant textual overlap detected against existing repository submissions.
              </p>
            )}
          </div>
        )}

        {/* Audit History Timeline */}
        {project.history?.length > 0 && (
          <div>
            <h4 className="mb-3 flex items-center gap-1.5 font-display text-sm font-bold text-slate-900">
              <Clock className="h-4 w-4 text-slate-400" /> Project Timeline
            </h4>
            <div className="relative space-y-3 border-l-2 border-indigo-100 pl-4">
              {[...project.history].reverse().map((h, i) => (
                <div key={i} className="relative">
                  <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-500" />
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <p className="text-sm font-semibold text-slate-800">{h.action}</p>
                    <span className="text-xs text-slate-400">{formatDateTime(h.createdAt)}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {h.actorName} ({h.actorRole}) {h.note ? `— ${h.note}` : ''}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default ProjectDetailModal;
