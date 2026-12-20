import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('itstime_token') || sessionStorage.getItem('itstime_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthRoute = error.config?.url?.includes('/auth/login');
    if (error.response?.status === 401 && !isAuthRoute) {
      localStorage.removeItem('itstime_token');
      sessionStorage.removeItem('itstime_token');
      localStorage.removeItem('itstime_user');
      sessionStorage.removeItem('itstime_user');
      window.dispatchEvent(new CustomEvent('auth:expired'));
    }
    return Promise.reject(error);
  }
);

export const getStoredToken = () =>
  localStorage.getItem('itstime_token') || sessionStorage.getItem('itstime_token') || '';

export const getDownloadUrl = (projectId) => {
  const token = getStoredToken();
  return `${API_BASE_URL}/projects/${projectId}/download?token=${encodeURIComponent(token)}`;
};

export const getReportExportUrl = (type = 'projects') => {
  const token = getStoredToken();
  return `${API_BASE_URL}/analytics/reports/export?type=${encodeURIComponent(type)}&token=${encodeURIComponent(token)}`;
};

export const extractErrorMessage = (err, fallback = 'Something went wrong. Please try again.') =>
  err?.response?.data?.message || err?.message || fallback;

export default api;
