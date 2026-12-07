
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
    allowedRoles: string[];
}

function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
    const { user, loading, isAuthenticated } = useAuth();

    // Wait until authentication check finishes
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <span className="loading loading-spinner loading-lg text-primary"></span>
            </div>
        );
    }

    // Redirect users who are not logged in
    if (!isAuthenticated || !user) {
        return <Navigate to="/login" replace />;
    }

    // Redirect users who don't have permission
    if (!allowedRoles.includes(user.role)) {
        switch (user.role) {
            case 'superAdmin':
                return <Navigate to="/super-admin/dashboard" replace />;

            case 'admin':
                return <Navigate to="/admin/dashboard" replace />;

            case 'manager':
                return <Navigate to="/manager/dashboard" replace />;

            case 'user':
                return <Navigate to="/employee/dashboard" replace />;

            default:
                return <Navigate to="/login" replace />;
        }
    }

    // User is authenticated and has the required role
    return <Outlet />;
}

export default ProtectedRoute;
