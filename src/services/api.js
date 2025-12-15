import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Her istekte token'ı header'a ekle
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// 401 Hatası (Yetkisiz) durumunda login'e yönlendir
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        if (error.response && error.response.status === 403 && error.response.data.code === 'LICENSE_REQUIRED') {
            window.location.href = '/activate-license';
        }
        return Promise.reject(error);
    }
);

export default api;
