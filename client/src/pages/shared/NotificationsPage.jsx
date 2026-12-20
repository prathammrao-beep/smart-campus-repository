import React, { useEffect, useState, useCallback } from 'react';
import {
  Bell,
  CheckCheck,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Archive,
  UploadCloud,
  Info,
  XCircle,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { timeAgo } from '../../utils/formatters';

const ICON_MAP = {
  approval: { icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-600' },
  rejection: { icon: XCircle, cls: 'bg-rose-50 text-rose-600' },
  revision: { icon: AlertTriangle, cls: 'bg-orange-50 text-orange-600' },
  plagiarism_alert: { icon: AlertTriangle, cls: 'bg-amber-50 text-amber-600' },
  submission: { icon: UploadCloud, cls: 'bg-indigo-50 text-indigo-600' },
  archive: { icon: Archive, cls: 'bg-slate-100 text-slate-600' },
  restore: { icon: Archive, cls: 'bg-sky-50 text-sky-600' },
};

const NotificationsPage = () => {
  const { setUnreadCount } = useSocket();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/notifications${unreadOnly ? '?unreadOnly=true' : ''}`);
      setItems(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [unreadOnly, setUnreadCount]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const onNotif = () => loadNotifications();
    window.addEventListener('app:notification', onNotif);
    return () => window.removeEventListener('app:notification', onNotif);
  }, [loadNotifications]);

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const removeItem = async (id) => {
    try {
      const target = items.find((i) => i._id === id);
      await api.delete(`/notifications/${id}`);
      setItems((prev) => prev.filter((n) => n._id !== id));
      if (target && !target.isRead) setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-500">
            Real-time alerts for submissions, reviews, plagiarism flags, and account updates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setUnreadOnly((v) => !v)}
            className={`btn-secondary text-xs ${unreadOnly ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : ''}`}
          >
            {unreadOnly ? 'Showing Unread' : 'Filter Unread'}
          </button>
          <button onClick={markAllRead} className="btn-primary text-xs">
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading notifications..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={unreadOnly ? 'No unread notifications' : 'You are all caught up'}
          description="Real-time updates will appear here automatically as activity occurs across the campus repository."
        />
      ) : (
        <div className="card divide-y divide-slate-100">
          {items.map((n) => {
            const cfg = ICON_MAP[n.type] || { icon: Info, cls: 'bg-sky-50 text-sky-600' };
            const Icon = cfg.icon;
            return (
              <div
                key={n._id}
                className={`flex items-start gap-4 p-4 transition sm:p-5 ${
                  n.isRead ? 'bg-white' : 'bg-indigo-50/40'
                }`}
              >
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${cfg.cls}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">
                      {!n.isRead && (
                        <span className="mr-2 inline-block h-2 w-2 rounded-full bg-indigo-600" />
                      )}
                      {n.title}
                    </p>
                    <span className="text-xs text-slate-400">{timeAgo(n.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {!n.isRead && (
                    <button
                      onClick={() => markRead(n._id)}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                    >
                      Mark Read
                    </button>
                  )}
                  <button
                    onClick={() => removeItem(n._id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete notification"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;
