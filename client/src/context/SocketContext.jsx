import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { connectSocket, disconnectSocket } from '../services/socket';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth();
  const toast = useToast();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    try {
      const { data } = await api.get('/notifications?unreadOnly=true');
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore silent background failure
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      disconnectSocket();
      setSocket(null);
      setConnected(false);
      setUnreadCount(0);
      return;
    }

    refreshUnreadCount();
    const s = connectSocket(token);
    setSocket(s);

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onNewNotification = (notif) => {
      setUnreadCount((c) => c + 1);
      toast.info(notif.title || 'New update received', 4500);
      window.dispatchEvent(new CustomEvent('app:notification', { detail: notif }));
    };

    const onRefresh = (event) => {
      window.dispatchEvent(new CustomEvent('app:refresh', { detail: event }));
    };

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);
    s.on('notification:new', onNewNotification);
    s.on('project:created', onRefresh);
    s.on('project:updated', onRefresh);
    s.on('project:status_changed', onRefresh);
    s.on('project:deleted', onRefresh);
    s.on('repository:updated', onRefresh);
    s.on('student:updated', onRefresh);
    s.on('dashboard:refresh', onRefresh);
    s.on('activity:new', onRefresh);

    return () => {
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
      s.off('notification:new', onNewNotification);
      s.off('project:created', onRefresh);
      s.off('project:updated', onRefresh);
      s.off('project:status_changed', onRefresh);
      s.off('project:deleted', onRefresh);
      s.off('repository:updated', onRefresh);
      s.off('student:updated', onRefresh);
      s.off('dashboard:refresh', onRefresh);
      s.off('activity:new', onRefresh);
    };
  }, [isAuthenticated, token, refreshUnreadCount]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        unreadCount,
        setUnreadCount,
        refreshUnreadCount,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
};
