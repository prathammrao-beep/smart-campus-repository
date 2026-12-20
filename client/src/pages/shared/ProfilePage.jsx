import React, { useState } from 'react';
import { User, Lock, Save, ShieldCheck, GraduationCap } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const ProfilePage = () => {
  const { user, updateUser, isAdmin } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
    department: user?.department || '',
    designation: user?.designation || '',
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/auth/profile', profile);
      updateUser(data.user);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    setSavingPass(true);
    try {
      const { data } = await api.put('/auth/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      toast.success(data.message);
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          {isAdmin ? 'Admin Profile' : 'My Profile'}
        </h1>
        <p className="text-sm text-slate-500">Manage your account information and security credentials.</p>
      </div>

      {/* Header Summary Card */}
      <div className="card flex flex-wrap items-center gap-5 p-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-500 font-display text-2xl font-extrabold text-white shadow-md">
          {(user?.fullName || 'U').slice(0, 2).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-bold text-slate-900">{user?.fullName}</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold uppercase text-indigo-700">
              {isAdmin ? <ShieldCheck className="h-3.5 w-3.5" /> : <GraduationCap className="h-3.5 w-3.5" />}
              {user?.role}
            </span>
          </div>
          <p className="text-sm text-slate-500">{user?.email}</p>
          {!isAdmin && (
            <p className="mt-1 text-xs font-medium text-slate-600">
              USN: <span className="font-bold">{user?.usn}</span> • {user?.department} • {user?.course} (Sem {user?.semester}, {user?.academicYear})
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleSaveProfile} className="card space-y-4 p-6">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
            <User className="h-4 w-4 text-indigo-600" /> Personal Details
          </h3>
          <div>
            <label className="label-text">Full Name</label>
            <input
              required
              className="input-field"
              value={profile.fullName}
              onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Contact Phone</label>
            <input
              className="input-field"
              placeholder="+91 ..."
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
            />
          </div>
          {isAdmin && (
            <>
              <div>
                <label className="label-text">Designation</label>
                <input
                  className="input-field"
                  value={profile.designation}
                  onChange={(e) => setProfile({ ...profile, designation: e.target.value })}
                />
              </div>
              <div>
                <label className="label-text">Department / Office</label>
                <input
                  className="input-field"
                  value={profile.department}
                  onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                />
              </div>
            </>
          )}
          <div>
            <label className="label-text">Bio / Research Interests</label>
            <textarea
              rows={3}
              className="input-field resize-none"
              value={profile.bio}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            />
          </div>
          <button type="submit" disabled={savingProfile} className="btn-primary">
            <Save className="h-4 w-4" />
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="card space-y-4 p-6">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
            <Lock className="h-4 w-4 text-indigo-600" /> Change Password
          </h3>
          <div>
            <label className="label-text">Current Password</label>
            <input
              required
              type="password"
              className="input-field"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">New Password</label>
            <input
              required
              type="password"
              minLength={8}
              className="input-field"
              placeholder="Minimum 8 characters"
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Confirm New Password</label>
            <input
              required
              type="password"
              minLength={8}
              className="input-field"
              value={passwords.confirmPassword}
              onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
            />
          </div>
          <button type="submit" disabled={savingPass} className="btn-primary">
            <Lock className="h-4 w-4" />
            {savingPass ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ProfilePage;
