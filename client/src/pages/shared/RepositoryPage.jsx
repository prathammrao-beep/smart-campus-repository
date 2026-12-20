import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  Filter,
  Download,
  Eye,
  Star,
  BookOpen,
  Archive,
  RefreshCw,
} from 'lucide-react';
import api, { getDownloadUrl, extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ProjectDetailModal from '../../components/projects/ProjectDetailModal';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  DEFAULT_DEPARTMENTS,
  DEFAULT_ACADEMIC_YEARS,
  DEFAULT_CATEGORIES,
} from '../../utils/formatters';

const RepositoryPage = () => {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    department: '',
    academicYear: '',
    category: '',
    sort: 'newest',
  });
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });

  const fetchRepository = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 12 });
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params.set(k, v);
      });
      const { data } = await api.get(`/projects/repository?${params.toString()}`);
      setProjects(data.projects || []);
      setPagination(data.pagination || { total: 0, page: 1, pages: 1 });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(() => fetchRepository(1), 220);
    return () => clearTimeout(t);
  }, [fetchRepository]);

  useEffect(() => {
    const onRefresh = () => fetchRepository(pagination.page);
    window.addEventListener('app:refresh', onRefresh);
    return () => window.removeEventListener('app:refresh', onRefresh);
  }, [fetchRepository, pagination.page]);

  const openDetails = async (id) => {
    try {
      const { data } = await api.get(`/projects/${id}`);
      setSelected(data.project);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleToggleFeature = async (project) => {
    try {
      const { data } = await api.patch(`/projects/${project._id}/feature`);
      toast.success(data.message);
      fetchRepository(pagination.page);
      setSelected((prev) => (prev ? { ...prev, isFeatured: data.isFeatured } : null));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleArchive = async (project) => {
    try {
      const { data } = await api.patch(`/projects/${project._id}/archive`, {
        reason: 'Archived from repository view',
      });
      toast.success(data.message);
      setSelected(null);
      fetchRepository(pagination.page);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Project Repository
          </h1>
          <p className="text-sm text-slate-500">
            Discover approved academic projects, research papers, and implementations across campus.
          </p>
        </div>
        <button onClick={() => fetchRepository(pagination.page)} className="btn-secondary">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            className="input-field pl-10"
            placeholder="Search title, abstract, tech stack, keywords..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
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
          <option value="">All Academic Years</option>
          {DEFAULT_ACADEMIC_YEARS.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        <select
          className="input-field"
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
        >
          <option value="">All Domains</option>
          {DEFAULT_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Filter className="h-3.5 w-3.5" /> Showing {projects.length} of {pagination.total} approved projects
        </span>
        <select
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
          value={filters.sort}
          onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
        >
          <option value="newest">Sort: Featured &amp; Newest</option>
          <option value="downloads">Sort: Most Downloaded</option>
          <option value="views">Sort: Most Viewed</option>
          <option value="title">Sort: Alphabetical</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Searching repository..." />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No matching repository projects"
          description="Try broadening your search keywords or clearing department and academic year filters."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <div
              key={p._id}
              className="card flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-elevated"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
                  {p.category}
                </span>
                <div className="flex items-center gap-1.5">
                  {p.isFeatured && (
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" title="Featured Project" />
                  )}
                  <StatusBadge status={p.status} />
                </div>
              </div>
              <h3 className="mt-3 line-clamp-2 font-display text-base font-bold text-slate-900">
                {p.title}
              </h3>
              <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">
                {p.abstract}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(p.techStack || []).slice(0, 4).map((t) => (
                  <span
                    key={t}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                  >
                    {t}
                  </span>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="truncate font-medium text-slate-700">
                  {p.submittedBy?.fullName || 'Student'} • {p.academicYear}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" /> {p.viewsCount || 0}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Download className="h-3.5 w-3.5" /> {p.downloadsCount || 0}
                  </span>
                </span>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button
                  onClick={() => openDetails(p._id)}
                  className="btn-primary flex-1 py-2 text-xs"
                >
                  View Details
                </button>
                {p.document?.storageProvider && p.document.storageProvider !== 'none' && (
                  <a
                    href={getDownloadUrl(p._id)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary px-3 py-2 text-xs"
                    title="Download Document"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            disabled={pagination.page <= 1}
            onClick={() => fetchRepository(pagination.page - 1)}
            className="btn-secondary py-1.5 text-xs"
          >
            Previous
          </button>
          <span className="px-3 text-xs font-semibold text-slate-600">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            disabled={pagination.page >= pagination.pages}
            onClick={() => fetchRepository(pagination.page + 1)}
            className="btn-secondary py-1.5 text-xs"
          >
            Next
          </button>
        </div>
      )}

      <ProjectDetailModal
        project={selected}
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        showSimilarityDetails={isAdmin}
        actions={
          isAdmin && selected ? (
            <>
              <button
                onClick={() => handleToggleFeature(selected)}
                className="btn-secondary"
              >
                <Star className={`h-4 w-4 ${selected.isFeatured ? 'fill-amber-400 text-amber-500' : ''}`} />
                {selected.isFeatured ? 'Unfeature' : 'Feature'}
              </button>
              {!selected.isArchived && (
                <button onClick={() => handleArchive(selected)} className="btn-secondary">
                  <Archive className="h-4 w-4" /> Archive
                </button>
              )}
            </>
          ) : null
        }
      />
    </div>
  );
};

export default RepositoryPage;
