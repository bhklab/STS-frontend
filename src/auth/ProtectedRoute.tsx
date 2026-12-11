import React from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuth } from './AuthContext';

// Wrap a page in this to require login. Logged-out users are sent to /login,
// and come back to this page after logging in.
//
//   <Route path="/datasets" element={<ProtectedRoute><Datasets /></ProtectedRoute>} />
//
// This only hides pages in the browser. Data must also be protected on the backend
// (with Depends(get_current_user)), since anyone can call the API directly.
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user, isCheckingSession } = useAuth();
    const location = useLocation();

    // Still checking a saved token: show nothing for a moment instead of bouncing to /login
    if (isCheckingSession) {
        return null;
    }

    if (user === null) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }

    return <>{children}</>;
};

export default ProtectedRoute;
