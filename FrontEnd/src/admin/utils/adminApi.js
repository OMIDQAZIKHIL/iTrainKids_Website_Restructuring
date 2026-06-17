import axios from 'axios';

const BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const adminApi = axios.create({
  baseURL: `${BASE}/admin`,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Attach access token to every request
adminApi.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('adminToken') || localStorage.getItem('adminToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  // Let the browser set Content-Type for FormData (includes the multipart boundary)
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

let isRefreshing = false;
let queue = [];

const processQueue = (error, token = null) => {
  queue.forEach(({ resolve, reject }) => (error ? reject(error) : resolve(token)));
  queue = [];
};

// Auto-refresh on 401 TOKEN_EXPIRED
adminApi.interceptors.response.use(
  (res) => res.data,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && err.response?.data?.code === 'TOKEN_EXPIRED' && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => queue.push({ resolve, reject }))
          .then((token) => { original.headers.Authorization = `Bearer ${token}`; return adminApi(original); });
      }
      original._retry = true;
      isRefreshing = true;
      try {
        const data = await axios.post(`${BASE}/admin/auth/refresh`, {}, { withCredentials: true });
        const token = data.data.data.accessToken;
        sessionStorage.setItem('adminToken', token);
        processQueue(null, token);
        original.headers.Authorization = `Bearer ${token}`;
        return adminApi(original);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        sessionStorage.removeItem('adminToken');
        localStorage.removeItem('adminToken');
        window.dispatchEvent(new Event('admin:sessionExpired'));
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(err.response?.data || err);
  }
);

export default adminApi;
