import React, { useEffect, useState, useCallback } from 'react';
import {
  ShieldAlert,
  ScanSearch,
  CheckCircle2,
  Search,
  AlertTriangle,
  Eye,
  RefreshCw,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/common/StatCard';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ProjectDetailModal from '../../components/projects/ProjectDetailModal';
import { RiskBadge, StatusBadge } from '../../components/common/StatusBadge';
import { formatDateTime } from '../../utils/formatters';

const PlagiarismDetection = () => {
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [stats, setStats] = useState({
    totalScanned: 0,
    flaggedCount: 0,
    highRiskCount: 0,
    moderateRiskCount: 0,
    unreviewedAlerts: 0,
    thresholds: { warning: 25, high: 50 },
  });
  const [filter, setFilter] = useState('flagged');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [scanningAll, setScanningAll] = useState(false);
  const [scanningId, setScanningId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [clearTarget, setClearTarget] = useState(null);
  const [reviewNote, setReviewNote] = useState('');

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ filter });
      if (search.trim()) params.set('search', search.trim());
      const { data } = await api.get(`/plagiarism?${params.toString()}`);
      setProjects(data.projects || []);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => {
    const t = setTimeout(loadAlerts, 200);
    return () => clearTimeout(t);
  }, [loadAlerts]);

  const handleScanAll = async () => {
    setScanningAll(true);
    try {
      const { data } = await api.post('/plagiarism/scan-all');
      toast.success(data.message);
      loadAlerts();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setScanningAll(false);
    }
  };

  const handleScanSingle = async (id) => {
    setScanningId(id);
    try {
      const { data } = await api.post(`/plagiarism/scan/${id}`);
      toast.success(data.message);
      loadAlerts();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setScanningId(null);
    }
  };

  const handleMarkReviewed = async (e) => {
    e.preventDefault();
    if (!clearTarget) return;
    try {
      const { data } = await api.patch(`/plagiarism/${clearTarget._id}/review`, { reviewNote });
      toast.success(data.message);
      setClearTarget(null);
      setReviewNote('');
      loadAlerts();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Plagiarism Detection
          </h1>
          <p className="text-sm text-slate-500">
            Automated TF-IDF vectorization &amp; cosine similarity screening (Moderate ≥ {stats.thresholds.warning}%, High ≥ {stats.thresholds.high}%).
          </p>
        </div>
        <button onClick={handleScanAll} disabled={scanningAll} className="btn-primary">
          <ScanSearch className={`h-4 w-4 ${scanningAll ? 'animate-spin' : ''}`} />
          {scanningAll ? 'Scanning Corpus...' : 'Run Full Repository Scan'}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Projects Scanned" value={stats.totalScanned} icon={ScanSearch} tone="indigo" />
        <StatCard title="Flagged Alerts" value={stats.flaggedCount} icon={ShieldAlert} tone="amber" />
        <StatCard title="High Risk (≥50%)" value={stats.highRiskCount} icon={AlertTriangle} tone="rose" />
        <StatCard title="Unreviewed Alerts" value={stats.unreviewedAlerts} icon={CheckCircle2} tone="orange" />
      </div>

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            className="input-field pl-10"
            placeholder="Filter by project title or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            ['flagged', 'Flagged'],
            ['unreviewed', 'Unreviewed'],
            ['high', 'High Risk'],
            ['moderate', 'Moderate'],
            ['all', 'All Projects'],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Analyzing similarity records..." />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No plagiarism alerts in this filter"
          description="Great news! Switch to 'All Projects' or run a full repository scan to check every submission."
        />
      ) : (
        <div className="space-y-4">
          {projects.map((p) => (
            <div key={p._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <RiskBadge
                      score={p.similarity?.score || 0}
                      riskLevel={p.similarity?.riskLevel || 'low'}
                      showLabel
                    />
                    <StatusBadge status={p.status} />
                    {p.similarity?.reviewedByAdmin && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Alert Reviewed
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-slate-900">{p.title}</h3>
                  <p className="text-xs text-slate-500">
                    {p.submittedBy?.fullName || 'Unknown'} ({p.submittedBy?.usn}) • {p.department} • Last scanned{' '}
                    {formatDateTime(p.similarity?.checkedAt)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handleScanSingle(p._id)}
                    disabled={scanningId === p._id}
                    className="btn-secondary py-2 text-xs"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${scanningId === p._id ? 'animate-spin' : ''}`} />
                    Re-Scan
                  </button>
                  <button
                    onClick={() => setSelected(p)}
                    className="btn-secondary py-2 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" /> Inspect
                  </button>
                  {p.similarity?.flagged && !p.similarity?.reviewedByAdmin && (
                    <button
                      onClick={() => {
                        setClearTarget(p);
                        setReviewNote('');
                      }}
                      className="btn-primary py-2 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Reviewed
                    </button>
                  )}
                </div>
              </div>

              {p.similarity?.matches?.length > 0 && (
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {p.similarity.matches.slice(0, 2).map((m, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-amber-100 bg-amber-50/50 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-bold text-slate-900">{m.title}</span>
                        <span className="shrink-0 rounded-full bg-amber-200/70 px-2 py-0.5 font-bold text-amber-900">
                          {Number(m.score).toFixed(1)}%
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600">
                        {m.authorName} • {m.department} ({m.academicYear})
                      </p>
                      {m.matchedTerms?.length > 0 && (
                        <p className="mt-1.5 text-slate-700">
                          <span className="font-semibold">Overlap terms:</span>{' '}
                          {m.matchedTerms.join(', ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {p.similarity?.reviewNote && (
                <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">Admin Note:</span>{' '}
                  {p.similarity.reviewNote}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <ProjectDetailModal
        project={selected}
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
      />

      <Modal
        isOpen={Boolean(clearTarget)}
        onClose={() => setClearTarget(null)}
        title="Resolve Plagiarism Alert"
        subtitle={clearTarget?.title}
        size="sm"
      >
        <form onSubmit={handleMarkReviewed} className="space-y-4">
          <div>
            <label className="label-text">Resolution Note</label>
            <textarea
              rows={3}
              required
              className="input-field resize-none"
              placeholder="e.g. Verified distinct methodology and dataset; false positive cleared."
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setClearTarget(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Confirm Reviewed
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default PlagiarismDetection;
