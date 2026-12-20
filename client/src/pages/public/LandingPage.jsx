import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Database,
  Search,
  BellRing,
  Archive,
  FileSearch,
  CheckCircle2,
  Users,
  GraduationCap,
  BookOpen,
  Building2,
  Download,
  Mail,
  Phone,
  MapPin,
  Send,
  Sparkles,
  Lock,
  UploadCloud,
  BarChart3,
} from 'lucide-react';
import Logo from '../../components/common/Logo';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const FEATURES = [
  {
    icon: FileSearch,
    title: 'PDF & DOCX Plagiarism Screening',
    desc: 'Automatic document text extraction paired with TF-IDF vectorization and cosine similarity detects overlapping submissions before approval.',
  },
  {
    icon: Database,
    title: 'Single Centralized Cloud Repository',
    desc: 'All departments, students, and faculty stay synced on one persistent MongoDB database accessible from any campus device.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Access Governance',
    desc: 'Separate Admin and Student portals protected by bcrypt-hashed credentials, JWT sessions, and backend RBAC enforcement.',
  },
  {
    icon: BellRing,
    title: 'Real-Time Socket.IO Updates',
    desc: 'Instant alerts when projects are submitted, flagged, reviewed, approved, or sent back for revision—zero manual page refreshes.',
  },
  {
    icon: Archive,
    title: 'Long-Term Archive Preservation',
    desc: 'Preserve graduating cohorts with batch academic-year archiving, restoration controls, and complete audit history timelines.',
  },
  {
    icon: BarChart3,
    title: 'Institutional Analytics & Exports',
    desc: 'Department-wise and year-wise charts, similarity risk tracking, and one-click CSV exports for accreditation and audits.',
  },
];

const STEPS = [
  {
    num: '01',
    icon: Lock,
    title: 'Role-Verified Sign In',
    desc: 'Administrators activate student accounts. Students and faculty sign into dedicated portals securely.',
  },
  {
    num: '02',
    icon: UploadCloud,
    title: 'Submit & Pre-Screen',
    desc: 'Students attach PDF/DOCX reports, metadata, and team info. Instant TF-IDF checks catch duplicate topics early.',
  },
  {
    num: '03',
    icon: CheckCircle2,
    title: 'Faculty Review & Feedback',
    desc: 'Admins score submissions, inspect similarity matches, and approve, reject, or request targeted revisions.',
  },
  {
    num: '04',
    icon: BookOpen,
    title: 'Publish & Preserve',
    desc: 'Approved projects go live in the shared repository and are archived permanently by academic year.',
  },
];

const LandingPage = () => {
  const toast = useToast();
  const [stats, setStats] = useState({
    totalProjects: 0,
    approvedProjects: 0,
    archivedProjects: 0,
    totalStudents: 0,
    departmentsActive: 1,
    totalDownloads: 0,
  });
  const [previewProjects, setPreviewProjects] = useState([]);
  const [settings, setSettings] = useState({
    institutionName: "IT'S TIME – Smart Campus Repository",
    tagline: 'A Smarter Way to Store, Review, Share and Preserve Academic Projects.',
    contactEmail: 'repository@itstime.edu',
    contactPhone: '+91 80 2678 9000',
    address: 'Academic Innovation Block, Smart Campus Avenue, Bengaluru - 560001',
  });
  const [contact, setContact] = useState({ name: '', email: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const loadPublicData = async () => {
      try {
        const [statsRes, repoRes, settingsRes] = await Promise.all([
          api.get('/public/stats'),
          api.get('/public/repository?limit=6'),
          api.get('/public/settings'),
        ]);
        if (statsRes.data?.stats) setStats(statsRes.data.stats);
        if (repoRes.data?.projects) setPreviewProjects(repoRes.data.projects);
        if (settingsRes.data?.settings) {
          setSettings((prev) => ({ ...prev, ...settingsRes.data.settings }));
        }
      } catch {
        // Gracefully render landing page even before DB is populated
      }
    };
    loadPublicData();
  }, []);

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const { data } = await api.post('/public/contact', contact);
      toast.success(data.message || 'Message sent successfully!');
      setContact({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a href="#home">
            <Logo size="md" />
          </a>
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="transition hover:text-indigo-600">Features</a>
            <a href="#how-it-works" className="transition hover:text-indigo-600">How It Works</a>
            <a href="#repository" className="transition hover:text-indigo-600">Repository</a>
            <a href="#benefits" className="transition hover:text-indigo-600">Benefits</a>
            <a href="#contact" className="transition hover:text-indigo-600">Contact</a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link to="/student/login" className="btn-secondary hidden px-3.5 py-2 sm:inline-flex">
              Student Login
            </Link>
            <Link to="/login" className="btn-primary px-4 py-2">
              Login
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        id="home"
        className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, #38bdf8 0%, transparent 40%), radial-gradient(circle at 80% 70%, #6366f1 0%, transparent 45%)',
          }}
        />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-28 lg:px-8">
          <div className="lg:col-span-7">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3.5 py-1.5 text-xs font-semibold text-sky-300">
              <Sparkles className="h-3.5 w-3.5" />
              Next-Generation Academic Preservation Platform
            </div>
            <h1 className="font-display text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
              IT&apos;S TIME –{' '}
              <span className="bg-gradient-to-r from-sky-300 via-indigo-300 to-cyan-200 bg-clip-text text-transparent">
                Smart Campus Repository
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-lg font-medium text-indigo-100/95">
              {settings.tagline}
            </p>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
              Collect student capstones, extract PDF &amp; DOCX manuscripts, detect duplicate work with TF-IDF similarity scoring, conduct faculty reviews in real time, and preserve institutional knowledge permanently in the cloud.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/student/login"
                className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-sky-500/25 transition hover:bg-sky-400"
              >
                <GraduationCap className="h-4 w-4" />
                Student Portal
              </Link>
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Portal
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-lg">
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                  Live Campus Snapshot
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Synced
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3.5">
                {[
                  { label: 'Total Projects', value: stats.totalProjects, icon: BookOpen },
                  { label: 'Approved Works', value: stats.approvedProjects, icon: CheckCircle2 },
                  { label: 'Active Students', value: stats.totalStudents, icon: Users },
                  { label: 'Archived Records', value: stats.archivedProjects, icon: Archive },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-white/10 bg-slate-950/40 p-4"
                    >
                      <Icon className="h-4 w-4 text-sky-400" />
                      <p className="mt-2 font-display text-2xl font-bold text-white">
                        {item.value}
                      </p>
                      <p className="text-xs text-slate-300">{item.label}</p>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex items-center justify-between rounded-2xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
                <span className="font-semibold">TF-IDF Plagiarism Engine</span>
                <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 font-bold">ACTIVE</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-10 sm:px-6 md:grid-cols-4 lg:px-8">
          {[
            { label: 'Published Projects', value: stats.approvedProjects, icon: BookOpen },
            { label: 'Registered Students', value: stats.totalStudents, icon: Users },
            { label: 'Active Departments', value: stats.departmentsActive, icon: Building2 },
            { label: 'Document Downloads', value: stats.totalDownloads, icon: Download },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-display text-2xl font-extrabold text-slate-900">{s.value}</p>
                  <p className="text-xs font-medium text-slate-500">{s.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
            Platform Capabilities
          </span>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Built for Modern Universities
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Every workflow—from manuscript upload and similarity checking to multi-year archiving—is engineered for security, transparency, and scale.
          </p>
        </div>
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="card group p-6 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-elevated"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-sky-50 text-indigo-600 ring-1 ring-indigo-100 transition group-hover:scale-105">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              End-to-End Workflow
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              How It Works
            </h2>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((st) => {
              const Icon = st.icon;
              return (
                <div key={st.num} className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
                  <span className="font-display text-3xl font-extrabold text-indigo-100">
                    {st.num}
                  </span>
                  <div className="mt-2 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                    {st.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{st.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Repository Preview */}
      <section id="repository" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Shared Knowledge Archive
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900">
              Featured Approved Projects
            </h2>
          </div>
          <Link to="/student/login" className="btn-secondary">
            <Search className="h-4 w-4" />
            Explore Full Repository
          </Link>
        </div>
        {previewProjects.length > 0 ? (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {previewProjects.map((p) => (
              <div key={p._id} className="card flex flex-col p-5 transition hover:border-indigo-200 hover:shadow-elevated">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
                    {p.category}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">{p.academicYear}</span>
                </div>
                <h3 className="mt-3 line-clamp-2 font-display text-base font-bold text-slate-900">
                  {p.title}
                </h3>
                <p className="mt-2 line-clamp-3 flex-1 text-sm text-slate-600">{p.abstract}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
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
                    {p.submittedBy?.fullName || 'Student'}
                  </span>
                  <span className="shrink-0">{p.department?.split(' ')[0]}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-500">
            Approved student projects will appear here automatically once published by faculty administrators.
          </div>
        )}
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="bg-slate-950 py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-sky-400">
              Designed For Everyone
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Benefits for Students &amp; Administrators
            </h2>
          </div>
          <div className="mt-12 grid gap-8 lg:grid-cols-2">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-8">
              <div className="mb-4 inline-flex items-center gap-2 rounded-xl bg-sky-500/15 px-3 py-1.5 text-sm font-bold text-sky-300">
                <GraduationCap className="h-4 w-4" /> For Students
              </div>
              <ul className="space-y-3.5 text-sm text-slate-200">
                {[
                  'Submit PDF and DOCX project reports effortlessly from any device.',
                  'Run pre-submission similarity checks to ensure original academic work.',
                  'Track live review timelines with transparent faculty feedback and rubrics.',
                  'Revise and resubmit updated manuscripts without losing history.',
                  'Search approved projects from senior cohorts for inspiration and citation.',
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/5 p-8">
              <div className="mb-4 inline-flex items-center gap-2 rounded-xl bg-indigo-500/20 px-3 py-1.5 text-sm font-bold text-indigo-300">
                <ShieldCheck className="h-4 w-4" /> For Administrators &amp; Faculty
              </div>
              <ul className="space-y-3.5 text-sm text-slate-200">
                {[
                  'Manage student accounts with USN search, activation toggles, and history.',
                  'Review submissions quickly with structured rubrics and real-time notifications.',
                  'Detect duplicate topics across cohorts via automated TF-IDF cosine similarity.',
                  'Archive completed academic years in bulk for permanent digital preservation.',
                  'Export department, project, student, and plagiarism reports as CSV.',
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Get In Touch
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900">
              Contact Repository Office
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Need student account activation, department onboarding, or assistance with project archiving? Reach out to the academic repository team.
            </p>
            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Mail className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">Email</p>
                  <p className="text-sm font-semibold text-slate-800">{settings.contactEmail}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Phone className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">Phone</p>
                  <p className="text-sm font-semibold text-slate-800">{settings.contactPhone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">Campus Location</p>
                  <p className="text-sm font-semibold text-slate-800">{settings.address}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form onSubmit={handleContactSubmit} className="card space-y-4 p-6 sm:p-8">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Your Name</label>
                  <input
                    required
                    className="input-field"
                    placeholder="e.g. Aisha Khan"
                    value={contact.name}
                    onChange={(e) => setContact({ ...contact, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-text">Email Address</label>
                  <input
                    required
                    type="email"
                    className="input-field"
                    placeholder="you@university.edu"
                    value={contact.email}
                    onChange={(e) => setContact({ ...contact, email: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="label-text">Subject</label>
                <input
                  required
                  className="input-field"
                  placeholder="Account activation, archive inquiry..."
                  value={contact.subject}
                  onChange={(e) => setContact({ ...contact, subject: e.target.value })}
                />
              </div>
              <div>
                <label className="label-text">Message</label>
                <textarea
                  required
                  rows={4}
                  className="input-field resize-none"
                  placeholder="Write your inquiry..."
                  value={contact.message}
                  onChange={(e) => setContact({ ...contact, message: e.target.value })}
                />
              </div>
              <button type="submit" disabled={sending} className="btn-primary w-full sm:w-auto">
                <Send className="h-4 w-4" />
                {sending ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
          <Logo size="sm" />
          <p className="text-center text-xs text-slate-500">
            © {new Date().getFullYear()} {settings.institutionName}. All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
            <Link to="/student/login" className="hover:text-indigo-600">Student Login</Link>
            <Link to="/admin/login" className="hover:text-indigo-600">Admin Login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
