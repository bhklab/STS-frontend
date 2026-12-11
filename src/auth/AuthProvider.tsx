import React, { useEffect, useState } from 'react';
import axios from 'axios';
import apiClient from '../api/axiosClient';
import { AuthContext, type SignupDetails, type User } from './AuthContext';
import { clearAccessToken, getAccessToken, saveAccessToken } from './tokenStorage';

// What the backend sends back after login or signup
interface AuthResponse {
    access_token: string;
    token_type: string;
    user: User;
}

// Wrap the app in this so every page can use useAuth().
const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);

    // Only need to check the session if a token was saved from an earlier visit
    const [isCheckingSession, setIsCheckingSession] = useState(getAccessToken() !== null);

    // On page load: if a token was saved, ask the backend who it belongs to.
    // This keeps the user logged in across refreshes until the token expires.
    useEffect(() => {
        if (getAccessToken() === null) return;

        const loadSavedSession = async () => {
            try {
                const response = await apiClient.get<User>('/api/user/me');
                setUser(response.data);
            } catch {
                // The token has expired or is no longer valid, so forget it
                clearAccessToken();
                setUser(null);
            } finally {
                setIsCheckingSession(false);
            }
        };
        loadSavedSession();
    }, []);

    // If any request comes back 401 (e.g. the token expired mid-session), log out.
    // Pages that need a login will then send the user to /login.
    useEffect(() => {
        const interceptorId = apiClient.interceptors.response.use(
            response => response,
            error => {
                if (axios.isAxiosError(error) && error.response?.status === 401) {
                    clearAccessToken();
                    setUser(null);
                }
                return Promise.reject(error);
            }
        );
        // Remove the interceptor if this provider is ever unmounted
        return () => apiClient.interceptors.response.eject(interceptorId);
    }, []);

    // Save the token and user that the backend sends back after login or signup
    const startSession = (data: AuthResponse) => {
        saveAccessToken(data.access_token);
        setUser(data.user);
    };

    const login = async (email: string, password: string) => {
        const response = await apiClient.post<AuthResponse>('/api/user/login', { email, password });
        startSession(response.data);
    };

    const signup = async (details: SignupDetails) => {
        const response = await apiClient.post<AuthResponse>('/api/user/signup', details);
        startSession(response.data);
    };

    // Tokens aren't stored on the server, so logging out just means forgetting ours
    const logout = () => {
        clearAccessToken();
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, isCheckingSession, login, signup, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthProvider;
