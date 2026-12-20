import React, { useEffect, useState, useCallback } from 'react';
import {
  UserPlus,
  Search,
  Edit3,
  Trash2,
  Power,
  History,
  Users,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { StatusBadge, RiskBadge } from '../../components/common/StatusBadge';
import {
  DEFAULT_DEPARTMENTS,
  DEFAULT_ACADEMIC_YEARS,
  formatDate,
} from '../../utils/formatters';

const INITIAL_FORM = {
  fullName: '',
  usn: '',
  email: '',
  password: '',
  department: DEFAULT_DEPARTMENTS[0],
  course: 'B.E.',
  semester: 6,
  academicYear: '2025-26',
  phone: '',
  bio: '',
};

const StudentManagement = () => {
  const toast = useToast();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', department: '', academicYear: '', status: '' });
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const [historyStudent, setHistoryStudent] = useState(null);
  const [historyProjects, setHistoryProjects] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: 50 });
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params.set(k, v);
      });
      const { data } = await api.get(`/students?${params.toString()}`);
      setStudents(data.students || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(loadStudents, 220);
    return () => clearTimeout(t);
  }, [loadStudents]);

  const openCreate = () => {
    setEditing(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditing(s);
    setForm({
      fullName: s.fullName || '',
      usn: s.usn || '',
      email: s.email || '',
      password: '',
      department: s.department || DEFAULT_DEPARTMENTS[0],
      course: s.course || 'B.E.',
      semester: s.semester || 6,
      academicYear: s.academicYear || '2025-26',
      phone: s.phone || '',
      bio: s.bio || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        const { data } = await api.put(`/students/${editing._id}`, payload);
        toast.success(data.message);
      } else {
        const { data } = await api.post('/students', form);
        toast.success(data.message);
      }
      setModalOpen(false);
      loadStudents();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (s) => {
    try {
      const { data } = await api.patch(`/students/${s._id}/status`, { isActive: !s.isActive });
      toast.success(data.message);
      loadStudents();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async (s) => {
    const ok = window.confirm(
      `Remove student account for ${s.fullName} (${s.usn})? If they have submitted projects, you can deactivate instead.`
    );
    if (!ok) return;
    try {
      const { data } = await api.delete(`/students/${s._id}`);
      toast.success(data.message);
      loadStudents();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const viewHistory = async (s) => {
    setHistoryStudent(s);
    setHistoryLoading(true);
    try {
      const { data } = await api.get(`/students/${s._id}`);
      setHistoryProjects(data.projects || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setHistoryLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Student Management
          </h1>
          <p className="text-sm text-slate-500">
            Create and activate student accounts, manage academic records, and review submission history.
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <UserPlus className="h-4 w-4" /> Add Student Account
        </button>
      </div>

      {/* Search & Filters */}
      <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            className="input-field pl-10"
            placeholder="Search name, USN, email..."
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
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Deactivated Only</option>
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading student directory..." />
        ) : students.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No students found"
              description="Try adjusting your filters or create a new student account."
              action={
                <button onClick={openCreate} className="btn-primary">
                  <UserPlus className="h-4 w-4" /> Add Student
                </button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-4 py-3">USN</th>
                  <th className="px-4 py-3">Department / Course</th>
                  <th className="px-4 py-3">Projects</th>
                  <th className="px-4 py-3">Account</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{s.fullName}</p>
                      <p className="text-xs text-slate-500">{s.email}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-indigo-700">
                      {s.usn}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-medium text-slate-800">{s.department}</p>
                      <p className="text-slate-500">
                        {s.course} • Sem {s.semester} • {s.academicYear}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="font-bold text-slate-900">{s.totalProjects || 0}</span> total
                      <span className="ml-1.5 text-emerald-600">({s.approvedProjects || 0} approved)</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          s.isActive
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-slate-100 text-slate-500'
                        }`}
                      >
                        {s.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => viewHistory(s)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                          title="Submission History"
                        >
                          <History className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openEdit(s)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          title="Edit Student"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => toggleStatus(s)}
                          className={`rounded-lg p-1.5 ${
                            s.isActive
                              ? 'text-amber-500 hover:bg-amber-50'
                              : 'text-emerald-600 hover:bg-emerald-50'
                          }`}
                          title={s.isActive ? 'Deactivate Account' : 'Activate Account'}
                        >
                          <Power className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(s)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete Account"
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

      {/* Create/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Student: ${editing.fullName}` : 'Create Student Account'}
        subtitle="Students use their registered email and password to sign into the Student Portal."
        size="lg"
      >
        <form id="student-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Full Name *</label>
              <input
                required
                className="input-field"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">USN / Student ID *</label>
              <input
                required
                className="input-field uppercase"
                placeholder="e.g. 1CS22CS045"
                value={form.usn}
                onChange={(e) => setForm({ ...form, usn: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Email Address *</label>
              <input
                required
                type="email"
                className="input-field"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">
                {editing ? 'Reset Password (optional)' : 'Temporary Password *'}
              </label>
              <input
                required={!editing}
                type="password"
                minLength={8}
                className="input-field"
                placeholder={editing ? 'Leave blank to keep current' : 'Min 8 characters'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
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
              <label className="label-text">Course</label>
              <input
                className="input-field"
                placeholder="B.E. / B.Tech. / MCA"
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
            <div className="sm:col-span-2">
              <label className="label-text">Contact Phone</label>
              <input
                className="input-field"
                placeholder="+91 ..."
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Update Student' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Submission History Modal */}
      <Modal
        isOpen={Boolean(historyStudent)}
        onClose={() => setHistoryStudent(null)}
        title={`Submission History — ${historyStudent?.fullName || ''}`}
        subtitle={`${historyStudent?.usn || ''} • ${historyStudent?.department || ''}`}
        size="lg"
      >
        {historyLoading ? (
          <LoadingSpinner label="Loading history..." />
        ) : historyProjects.length === 0 ? (
          <EmptyState
            title="No project submissions yet"
            description="This student has not uploaded any academic projects to the repository."
          />
        ) : (
          <div className="space-y-3">
            {historyProjects.map((p) => (
              <div key={p._id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">{p.title}</p>
                  <div className="flex items-center gap-2">
                    <RiskBadge score={p.similarity?.score || 0} riskLevel={p.similarity?.riskLevel || 'low'} />
                    <StatusBadge status={p.status} />
                  </div>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {p.category} • {p.academicYear} • Submitted {formatDate(p.submittedAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default StudentManagement;
