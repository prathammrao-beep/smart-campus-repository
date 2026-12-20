import React, { useEffect, useState } from 'react';
import { Save, Database, HardDrive, ShieldAlert, Mail } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatDateTime } from '../../utils/formatters';

const SettingsPage = () => {
  const toast = useToast();
  const [settings, setSettings] = useState(null);
  const [system, setSystem] = useState(null);
  const [inquiries, setInquiries] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [setRes, inqRes] = await Promise.all([
          api.get('/settings'),
          api.get('/settings/inquiries'),
        ]);
        setSettings(setRes.data.settings);
        setSystem(setRes.data.system);
        setInquiries(inqRes.data.inquiries || []);
      } catch (err) {
        toast.error(extractErrorMessage(err));
      }
    };
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/settings', settings);
      setSettings(data.settings);
      toast.success(data.message);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return <LoadingSpinner label="Loading platform settings..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Repository Settings
        </h1>
        <p className="text-sm text-slate-500">
          Configure institution branding, plagiarism thresholds, upload policies, and inspect cloud status.
        </p>
      </div>

      {/* Infrastructure Status */}
      {system && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Central Database</p>
              <p className="text-sm font-bold text-slate-900">
                MongoDB ({system.database?.mode?.toUpperCase()}) —{' '}
                <span className="text-emerald-600">
                  {system.database?.connected ? 'Connected' : 'Disconnected'}
                </span>
              </p>
              <p className="text-xs text-slate-500">{system.database?.name}</p>
            </div>
          </div>

          <div className="card flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <HardDrive className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">File Storage Engine</p>
              <p className="text-sm font-bold capitalize text-slate-900">
                {system.storageProvider === 'cloudinary'
                  ? 'Cloudinary Cloud Storage'
                  : 'Local Disk Fallback (uploads/)'}
              </p>
              <p className="text-xs text-slate-500">
                {system.cloudinaryConfigured
                  ? 'Cloud credentials detected'
                  : 'Add Cloudinary env vars to switch to cloud storage'}
              </p>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="card space-y-4 p-6">
          <h3 className="font-display text-base font-bold text-slate-900">
            Institution Information
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Institution / App Name</label>
              <input
                className="input-field"
                value={settings.institutionName}
                onChange={(e) => setSettings({ ...settings, institutionName: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Contact Email</label>
              <input
                type="email"
                className="input-field"
                value={settings.contactEmail}
                onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Platform Tagline</label>
              <input
                className="input-field"
                value={settings.tagline}
                onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Contact Phone</label>
              <input
                className="input-field"
                value={settings.contactPhone}
                onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Campus Address</label>
              <input
                className="input-field"
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="card space-y-4 p-6">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
            <ShieldAlert className="h-4 w-4 text-amber-500" />
            Plagiarism &amp; Repository Governance
          </h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label-text">Moderate Warning Threshold (%)</label>
              <input
                type="number"
                min={5}
                max={90}
                className="input-field"
                value={settings.plagiarismWarningThreshold}
                onChange={(e) =>
                  setSettings({ ...settings, plagiarismWarningThreshold: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="label-text">High Risk Alert Threshold (%)</label>
              <input
                type="number"
                min={10}
                max={100}
                className="input-field"
                value={settings.plagiarismHighThreshold}
                onChange={(e) =>
                  setSettings({ ...settings, plagiarismHighThreshold: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="label-text">Max Upload Size (MB)</label>
              <input
                type="number"
                min={1}
                max={50}
                className="input-field"
                value={settings.maxFileSizeMb}
                onChange={(e) =>
                  setSettings({ ...settings, maxFileSizeMb: Number(e.target.value) })
                }
              />
            </div>
          </div>

          <div className="grid gap-3 pt-2 sm:grid-cols-2">
            {[
              ['autoFlagDuplicates', 'Automatically flag projects above threshold'],
              ['allowStudentDownloads', 'Allow students to download approved repository PDFs'],
              ['realtimeNotificationsEnabled', 'Enable real-time Socket.IO alerts'],
            ].map(([key, label]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={Boolean(settings[key])}
                  onChange={(e) => setSettings({ ...settings, [key]: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                {label}
              </label>
            ))}
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving Settings...' : 'Save Configuration'}
          </button>
        </div>
      </form>

      {/* Contact Inquiries */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
            <Mail className="h-4 w-4 text-indigo-600" /> Landing Page Inquiries ({inquiries.length})
          </h3>
        </div>
        {inquiries.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No contact form submissions yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {inquiries.map((inq) => (
              <div key={inq._id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">{inq.subject}</p>
                  <span className="text-xs text-slate-400">{formatDateTime(inq.createdAt)}</span>
                </div>
                <p className="text-xs font-medium text-indigo-600">
                  {inq.name} ({inq.email})
                </p>
                <p className="mt-1.5 text-sm text-slate-600">{inq.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsPage;
