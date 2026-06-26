import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  res => res.data,
  err => {
    const message = err.response?.data?.message || 'Something went wrong. Please try again.';
    return Promise.reject(new Error(message));
  }
);

export const coursesApi = {
  getAll: (params = {}) => api.get('/courses', { params }),
  getBySlug: slug => api.get(`/courses/${slug}`),
};

export const contactApi = {
  submit: data => api.post('/contact', data),
};

export const franchiseApi = {
  submit: data => api.post('/franchise', data),
};

export const careersApi = {
  submit: (data) => {
    const fd = new FormData();
    Object.entries(data).forEach(([k, v]) => {
      if (v !== null && v !== undefined) fd.append(k, v);
    });
    // Remove Content-Type so the browser sets multipart/form-data with the correct boundary.
    // Increase timeout to 60 s to accommodate large CV file uploads.
    return api.post('/careers', fd, {
      headers: { 'Content-Type': undefined },
      timeout: 60000,
    });
  },
};

export const newsletterApi = {
  subscribe: email => api.post('/newsletter', { email }),
};

export default api;
