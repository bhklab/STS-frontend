import axios from 'axios';
import { getAccessToken } from '../auth/tokenStorage';

// local development: the proxy in vite.config.ts forwards /api to the backend
// production: nginx.conf forwards /api to the backend Cloud Run service
const apiClient = axios.create({
    headers: {
        'Content-Type': 'application/json',
    },
});

// Attach the login token (if there is one) to every request, so the backend knows who is asking.
apiClient.interceptors.request.use(config => {
    const token = getAccessToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default apiClient;
