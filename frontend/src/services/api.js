import axios from 'axios';

// Dynamically determine the backend baseURL:
// 1. If running on port 8080 (embedded inside Spring Boot) or default port (80/443), relative URLs ('') work directly.
// 2. If running via any local dev server (port 5173, 5174, 3000, 4173, etc.), route to Spring Boot backend on port 8080.
const getBaseURL = () => {
  if (typeof window === 'undefined') return 'http://localhost:8080';
  const port = window.location.port;
  if (port === '8080' || port === '') {
    return '';
  }
  const host = window.location.hostname || 'localhost';
  return `http://${host}:8080`;
};

const API = axios.create({
  baseURL: getBaseURL(),
});

// Automatically attach JWT token to every outgoing request if available
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle expired/invalid sessions cleanly without trapping the UI in 401 loops
API.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/forgot-password') || url.includes('/auth/reset-password') || url.includes('/users');

    if (status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    }
    return Promise.reject(error);
  }
);

export default API;
