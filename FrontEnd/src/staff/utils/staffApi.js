import axios from 'axios';

const BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const staffApi = axios.create({
  baseURL:     `${BASE}/staff`,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

staffApi.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('staffToken') || localStorage.getItem('staffToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (config.data instanceof FormData) delete config.headers['Content-Type'];
  return config;
});

let isRefreshing = false;
let queue = [];

const processQueue = (error, token = null) => {
  queue.forEach(({ resolve, reject }) => (error ? reject(error) : resolve(token)));
  queue = [];
};

staffApi.interceptors.response.use(
  (res) => res.data,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && err.response?.data?.code === 'TOKEN_EXPIRED' && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => queue.push({ resolve, reject }))
          .then((token) => { original.headers.Authorization = `Bearer ${token}`; return staffApi(original); });
      }
      original._retry = true;
      isRefreshing = true;
      try {
        const data = await axios.post(`${BASE}/staff/auth/refresh`, {}, { withCredentials: true });
        const token = data.data.data.accessToken;
        sessionStorage.setItem('staffToken', token);
        processQueue(null, token);
        original.headers.Authorization = `Bearer ${token}`;
        return staffApi(original);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        sessionStorage.removeItem('staffToken');
        localStorage.removeItem('staffToken');
        window.dispatchEvent(new Event('staff:sessionExpired'));
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(err.response?.data || err);
  }
);

export default staffApi;
