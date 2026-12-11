import { createContext, useContext } from 'react';
import axios from 'axios';

// The logged-in user, as returned by the backend (/api/user/login, /signup and /me)
export interface User {
    email: string;
    firstName: string;
    lastName: string;
}

export interface SignupDetails {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
}

// Everything the rest of the app can read or do about login, via useAuth()
export interface AuthContextValue {
    user: User | null; // null when nobody is logged in
    isCheckingSession: boolean; // true while we check a saved token on page load
    login: (email: string, password: string) => Promise<void>;
    signup: (details: SignupDetails) => Promise<void>;
    logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

// Use this in any component to get the current user and the login/logout actions.
export const useAuth = (): AuthContextValue => {
    const auth = useContext(AuthContext);
    if (auth === null) {
        throw new Error('useAuth must be used inside <AuthProvider>');
    }
    return auth;
};

// Turn a failed request into a message we can show the user.
export const getErrorMessage = (error: unknown): string => {
    if (axios.isAxiosError(error)) {
        const detail = error.response?.data?.detail;

        // Most backend errors send a plain message, e.g. "Incorrect email or password."
        if (typeof detail === 'string') {
            return detail;
        }

        // Validation errors (422) send a list; show the first one.
        if (Array.isArray(detail) && detail.length > 0 && typeof detail[0].msg === 'string') {
            return detail[0].msg;
        }

        if (!error.response) {
            return 'Could not reach the server. Please check your connection and try again.';
        }
    }
    return 'Something went wrong. Please try again.';
};
