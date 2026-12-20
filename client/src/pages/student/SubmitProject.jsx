import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  UploadCloud,
  ScanSearch,
  Plus,
  Trash2,
  FileText,
  Send,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { RiskBadge } from '../../components/common/StatusBadge';
import {
  DEFAULT_DEPARTMENTS,
  DEFAULT_ACADEMIC_YEARS,
  DEFAULT_CATEGORIES,
  formatFileSize,
} from '../../utils/formatters';

const SubmitProject = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const editingProject = location.state?.editProject || null;

  const [form, setForm] = useState({
    title: editingProject?.title || '',
    abstract: editingProject?.abstract || '',
    keywords: editingProject?.keywords?.join(', ') || '',
    department: editingProject?.department || user?.department || DEFAULT_DEPARTMENTS[0],
    course: editingProject?.course || user?.course || 'B.E.',
    academicYear: editingProject?.academicYear || user?.academicYear || '2025-26',
    semester: editingProject?.semester || user?.semester || 8,
    category: editingProject?.category || DEFAULT_CATEGORIES[0],
    techStack: editingProject?.techStack?.join(', ') || '',
    supervisorName: editingProject?.supervisorName || '',
    repoUrl: editingProject?.repoUrl || '',
    demoUrl: editingProject?.demoUrl || '',
    resubmitNote: '',
  });
  const [teamMembers, setTeamMembers] = useState(
    editingProject?.teamMembers?.length > 0
      ? editingProject.teamMembers
      : [{ name: user?.fullName || '', usn: user?.usn || '', role: 'Project Lead' }]
  );
  const [file, setFile] = useState(null);
  const [precheckResult, setPrecheckResult] = useState(null);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingProject) {
      setPrecheckResult(null);
    }
  }, [editingProject]);

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    const name = selected.name.toLowerCase();
    if (!name.endsWith('.pdf') && !name.endsWith('.docx')) {
      toast.error('Please upload a PDF (.pdf) or Word (.docx) document.');
      return;
    }
    if (selected.size > 20 * 1024 * 1024) {
      toast.error('File exceeds the 20 MB maximum limit.');
      return;
    }
    setFile(selected);
    setPrecheckResult(null);
  };

  const buildFormData = () => {
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    fd.append('teamMembers', JSON.stringify(teamMembers.filter((m) => m.name.trim())));
    if (file) fd.append('document', file);
    if (editingProject?._id) fd.append('excludeId', editingProject._id);
    return fd;
  };

  const handlePrecheck = async () => {
    if (!form.title.trim() && !form.abstract.trim() && !file) {
      toast.error('Enter a title, abstract, or attach a document first.');
      return;
    }
    setChecking(true);
    try {
      const { data } = await api.post('/projects/precheck', buildFormData(), {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setPrecheckResult({ ...data.similarity, wordCount: data.wordCount, warning: data.extractionWarning });
      toast.info(`Similarity check finished: ${data.similarity.score}%`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setChecking(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.abstract.trim()) {
      toast.error('Project title and abstract are required.');
      return;
    }
    setSubmitting(true);
    try {
      const fd = buildFormData();
      if (editingProject) {
        const { data } = await api.put(`/projects/${editingProject._id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(data.message);
      } else {
        const { data } = await api.post('/projects', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(data.message);
      }
      navigate('/student/my-projects');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const updateMember = (idx, key, val) => {
    setTeamMembers((prev) => prev.map((m, i) => (i === idx ? { ...m, [key]: val } : m)));
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          {editingProject ? 'Edit / Resubmit Project' : 'Submit New Project'}
        </h1>
        <p className="text-sm text-slate-500">
          {editingProject
            ? 'Update your project metadata or attach a revised manuscript to resubmit for faculty review.'
            : 'Attach your PDF or DOCX project report. Text is extracted automatically for TF-IDF similarity screening.'}
        </p>
      </div>

      {editingProject?.status === 'revision_required' && editingProject?.review?.feedback && (
        <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">
          <p className="font-bold">Requested Revision Notes:</p>
          <p className="mt-1">{editingProject.review.feedback}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card space-y-4 p-6">
          <h2 className="font-display text-base font-bold text-slate-900">Project Details</h2>

          <div>
            <label className="label-text">Project Title *</label>
            <input
              required
              maxLength={200}
              className="input-field"
              placeholder="e.g. AI-Driven Smart Grid Energy Forecasting System"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div>
            <label className="label-text">Project Abstract *</label>
            <textarea
              required
              rows={5}
              maxLength={4000}
              className="input-field resize-y"
              placeholder="Summarize the problem statement, methodology, dataset/tools, and key outcomes..."
              value={form.abstract}
              onChange={(e) => setForm({ ...form, abstract: e.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Category / Domain *</label>
              <select
                className="input-field"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {DEFAULT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Department</label>
              <select
                className="input-field"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              >
                {DEFAULT_DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Academic Year</label>
              <select
                className="input-field"
                value={form.academicYear}
                onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
              >
                {DEFAULT_ACADEMIC_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-text">Course</label>
                <input
                  className="input-field"
                  value={form.course}
                  onChange={(e) => setForm({ ...form, course: e.target.value })}
                />
              </div>
              <div>
                <label className="label-text">Semester</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  className="input-field"
                  value={form.semester}
                  onChange={(e) => setForm({ ...form, semester: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="label-text">Keywords (comma separated)</label>
              <input
                className="input-field"
                placeholder="machine learning, iot, prediction"
                value={form.keywords}
                onChange={(e) => setForm({ ...form, keywords: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Technology Stack (comma separated)</label>
              <input
                className="input-field"
                placeholder="React, Node.js, MongoDB, Python"
                value={form.techStack}
                onChange={(e) => setForm({ ...form, techStack: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Guide / Supervisor Name</label>
              <input
                className="input-field"
                placeholder="e.g. Prof. Vikram Joshi"
                value={form.supervisorName}
                onChange={(e) => setForm({ ...form, supervisorName: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">GitHub / Repo URL (optional)</label>
              <input
                type="url"
                className="input-field"
                placeholder="https://github.com/..."
                value={form.repoUrl}
                onChange={(e) => setForm({ ...form, repoUrl: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Live Demo URL (optional)</label>
              <input
                type="url"
                className="input-field"
                placeholder="https://your-project-demo.vercel.app"
                value={form.demoUrl}
                onChange={(e) => setForm({ ...form, demoUrl: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Team Members */}
        <div className="card space-y-3 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900">Team Members</h2>
            <button
              type="button"
              onClick={() => setTeamMembers([...teamMembers, { name: '', usn: '', role: 'Contributor' }])}
              className="btn-secondary py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add Member
            </button>
          </div>
          {teamMembers.map((m, idx) => (
            <div key={idx} className="grid gap-2.5 sm:grid-cols-12">
              <input
                className="input-field sm:col-span-4"
                placeholder="Full Name"
                value={m.name}
                onChange={(e) => updateMember(idx, 'name', e.target.value)}
              />
              <input
                className="input-field uppercase sm:col-span-3"
                placeholder="USN"
                value={m.usn}
                onChange={(e) => updateMember(idx, 'usn', e.target.value)}
              />
              <input
                className="input-field sm:col-span-4"
                placeholder="Role"
                value={m.role}
                onChange={(e) => updateMember(idx, 'role', e.target.value)}
              />
              {teamMembers.length > 1 && (
                <button
                  type="button"
                  onClick={() => setTeamMembers(teamMembers.filter((_, i) => i !== idx))}
                  className="flex items-center justify-center rounded-xl border border-slate-200 text-rose-500 hover:bg-rose-50 sm:col-span-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Document Upload */}
        <div className="card space-y-4 p-6">
          <h2 className="font-display text-base font-bold text-slate-900">
            Project Report Document (PDF / DOCX)
          </h2>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 p-8 text-center transition hover:border-indigo-400 hover:bg-indigo-50/70">
            <UploadCloud className="h-9 w-9 text-indigo-600" />
            <p className="mt-2 text-sm font-semibold text-slate-900">
              {file ? file.name : 'Click to upload your PDF or DOCX manuscript'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {file
                ? `${formatFileSize(file.size)} selected • Ready for text extraction`
                : editingProject?.document?.originalName
                ? `Current file: ${editingProject.document.originalName} (upload new file to replace)`
                : 'Accepted formats: .pdf, .docx • Maximum size: 20 MB'}
            </p>
            <input
              type="file"
              accept=".pdf,.docx"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {file && (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm">
              <span className="flex items-center gap-2 font-medium text-slate-800">
                <FileText className="h-4 w-4 text-indigo-600" />
                {file.name} ({formatFileSize(file.size)})
              </span>
              <button
                type="button"
                onClick={() => setFile(null)}
                className="text-xs font-semibold text-rose-600 hover:underline"
              >
                Remove
              </button>
            </div>
          )}

          {editingProject && (
            <div>
              <label className="label-text">Revision Summary Note (optional)</label>
              <input
                className="input-field"
                placeholder="Briefly describe what changed in this revision..."
                value={form.resubmitNote}
                onChange={(e) => setForm({ ...form, resubmitNote: e.target.value })}
              />
            </div>
          )}
        </div>

        {/* Pre-Check Similarity Panel */}
        {precheckResult && (
          <div
            className={`rounded-2xl border p-5 ${
              precheckResult.riskLevel === 'high'
                ? 'border-rose-200 bg-rose-50'
                : precheckResult.riskLevel === 'moderate'
                ? 'border-amber-200 bg-amber-50'
                : 'border-emerald-200 bg-emerald-50'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {precheckResult.riskLevel === 'low' ? (
                  <ShieldCheck className="h-5 w-5 text-emerald-600" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                )}
                <h3 className="font-display text-base font-bold text-slate-900">
                  Pre-Submission TF-IDF Similarity Result
                </h3>
              </div>
              <RiskBadge
                score={precheckResult.score}
                riskLevel={precheckResult.riskLevel}
                showLabel
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              Compared against {precheckResult.comparedAgainst} repository project(s)
              {precheckResult.wordCount ? ` • Extracted ${precheckResult.wordCount} words` : ''}.
            </p>
            {precheckResult.warning && (
              <p className="mt-1 text-xs font-semibold text-amber-700">{precheckResult.warning}</p>
            )}
            {precheckResult.matches?.length > 0 && (
              <div className="mt-3 space-y-2">
                {precheckResult.matches.map((m, i) => (
                  <div key={i} className="rounded-xl bg-white/80 p-3 text-xs">
                    <div className="flex justify-between font-bold text-slate-800">
                      <span>{m.title}</span>
                      <span>{m.score}%</span>
                    </div>
                    {m.matchedTerms?.length > 0 && (
                      <p className="mt-1 text-slate-500">
                        Shared keywords: {m.matchedTerms.join(', ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handlePrecheck}
            disabled={checking}
            className="btn-secondary"
          >
            <ScanSearch className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
            {checking ? 'Checking Similarity...' : 'Run Pre-Check Similarity'}
          </button>
          <div className="flex gap-2.5">
            <button type="button" onClick={() => navigate('/student/my-projects')} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              <Send className="h-4 w-4" />
              {submitting
                ? 'Submitting...'
                : editingProject
                ? 'Save & Resubmit'
                : 'Submit Project'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default SubmitProject;
