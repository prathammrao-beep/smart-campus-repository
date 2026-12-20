import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  UploadCloud,
  FolderKanban,
  BookOpen,
  GitBranch,
  Bell,
  User,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { useSocket } from '../../context/SocketContext';
import StudentDashboard from './StudentDashboard';
import SubmitProject from './SubmitProject';
import MyProjects from './MyProjects';
import ProjectStatus from './ProjectStatus';
import RepositoryPage from '../shared/RepositoryPage';
import NotificationsPage from '../shared/NotificationsPage';
import ProfilePage from '../shared/ProfilePage';

const StudentPortal = () => {
  const { unreadCount } = useSocket();

  const navItems = [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/submit', label: 'Submit New Project', icon: UploadCloud },
    { to: '/student/my-projects', label: 'My Projects', icon: FolderKanban },
    { to: '/student/repository', label: 'Project Repository', icon: BookOpen },
    { to: '/student/status', label: 'Project Status', icon: GitBranch },
    { to: '/student/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/student/profile', label: 'My Profile', icon: User },
  ];

  return (
    <DashboardLayout
      navItems={navItems}
      roleLabel="Student Portal"
      notificationsPath="/student/notifications"
      profilePath="/student/profile"
    >
      <Routes>
        <Route index element={<StudentDashboard />} />
        <Route path="submit" element={<SubmitProject />} />
        <Route path="my-projects" element={<MyProjects />} />
        <Route path="repository" element={<RepositoryPage />} />
        <Route path="status" element={<ProjectStatus />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/student" replace />} />
      </Routes>
    </DashboardLayout>
  );
};

export default StudentPortal;
