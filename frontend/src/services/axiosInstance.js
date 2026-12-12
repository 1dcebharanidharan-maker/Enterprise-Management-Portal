import axios from 'axios';
import { API_BASE_URL } from '../utils/constants';

// Module-level token storage (memory only — not localStorage)
let _accessToken = null;
let _isRefreshing = false;
let _refreshQueue = [];

export function setAccessToken(token) { _accessToken = token; }
export function getAccessToken()      { return _accessToken; }

const axiosInstance = axios.create({
  baseURL:         API_BASE_URL,
  withCredentials: true, // send cookies (refresh token)
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — attach access token
axiosInstance.interceptors.request.use((config) => {
  if (_accessToken) {
    config.headers.Authorization = `Bearer ${_accessToken}`;
  }
  return config;
});

// Response interceptor — handle 401 with token refresh
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    // 401 and not already retried and not the refresh endpoint itself
    if (
      error.response?.status === 401 &&
      !original._retry &&
      !original.url?.includes('/auth/refresh') &&
      !original.url?.includes('/auth/login')
    ) {
      original._retry = true;

      if (_isRefreshing) {
        // Queue this request until refresh completes
        return new Promise((resolve, reject) => {
          _refreshQueue.push({ resolve, reject });
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return axiosInstance(original);
        });
      }

      _isRefreshing = true;

      try {
        const res = await axiosInstance.post('/auth/refresh');
        const newToken = res.data.data.accessToken;
        _accessToken = newToken;

        // Drain queue
        _refreshQueue.forEach(({ resolve }) => resolve(newToken));
        _refreshQueue = [];

        original.headers.Authorization = `Bearer ${newToken}`;
        return axiosInstance(original);
      } catch (refreshError) {
        _refreshQueue.forEach(({ reject }) => reject(refreshError));
        _refreshQueue = [];
        _accessToken  = null;
        // Redirect to login
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        _isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
