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

export const newsletterApi = {
  subscribe: email => api.post('/newsletter', { email }),
};

export default api;
