import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  Clock,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  BookOpen,
  Archive,
  Bell,
  BarChart3,
  UserCog,
  Settings,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { useSocket } from '../../context/SocketContext';
import AdminDashboard from './AdminDashboard';
import StudentManagement from './StudentManagement';
import ProjectsManagement from './ProjectsManagement';
import PlagiarismDetection from './PlagiarismDetection';
import ArchiveManagement from './ArchiveManagement';
import ReportsAnalytics from './ReportsAnalytics';
import SettingsPage from './SettingsPage';
import RepositoryPage from '../shared/RepositoryPage';
import NotificationsPage from '../shared/NotificationsPage';
import ProfilePage from '../shared/ProfilePage';

const AdminPortal = () => {
  const { unreadCount } = useSocket();

  const navItems = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/students', label: 'Student Management', icon: Users },
    { to: '/admin/projects', label: 'All Projects', icon: FolderKanban },
    { to: '/admin/pending', label: 'Pending Reviews', icon: Clock },
    { to: '/admin/approved', label: 'Approved Projects', icon: CheckCircle2 },
    { to: '/admin/rejected', label: 'Rejected Projects', icon: XCircle },
    { to: '/admin/plagiarism', label: 'Plagiarism Detection', icon: ShieldAlert },
    { to: '/admin/repository', label: 'Project Repository', icon: BookOpen },
    { to: '/admin/archive', label: 'Archive Management', icon: Archive },
    { to: '/admin/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
    { to: '/admin/profile', label: 'Admin Profile', icon: UserCog },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <DashboardLayout
      navItems={navItems}
      roleLabel="Admin Portal"
      notificationsPath="/admin/notifications"
      profilePath="/admin/profile"
    >
      <Routes>
        <Route index element={<AdminDashboard />} />
        <Route path="students" element={<StudentManagement />} />
        <Route
          path="projects"
          element={
            <ProjectsManagement
              title="All Projects"
              subtitle="Complete inventory of student submissions across all departments and statuses."
            />
          }
        />
        <Route
          path="pending"
          element={
            <ProjectsManagement
              title="Pending Reviews"
              subtitle="Queue of newly submitted and under-review projects awaiting faculty decisions."
              presetStatus="pending,under_review"
            />
          }
        />
        <Route
          path="approved"
          element={
            <ProjectsManagement
              title="Approved Projects"
              subtitle="Verified academic projects published in the shared Smart Campus Repository."
              presetStatus="approved"
            />
          }
        />
        <Route
          path="rejected"
          element={
            <ProjectsManagement
              title="Rejected Projects"
              subtitle="Declined submissions retained for record-keeping and potential revision."
              presetStatus="rejected"
            />
          }
        />
        <Route path="plagiarism" element={<PlagiarismDetection />} />
        <Route path="repository" element={<RepositoryPage />} />
        <Route path="archive" element={<ArchiveManagement />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="reports" element={<ReportsAnalytics />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </DashboardLayout>
  );
};

export default AdminPortal;
