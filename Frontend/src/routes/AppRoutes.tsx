
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import ForgotPassword from '../pages/auth/ForgotPassword';
import SuperAdminDashboard from '../pages/superAdmin/SuperAdminDashboard';
import CreateOrganization from '../pages/superAdmin/CreateOrganization';
import Organizations from '../pages/superAdmin/Organizations';

import OrganizationAdminDashboard from '../pages/organizationAdmin/OrganizationAdminDashboard';
import ManagerDashboard from '../pages/manager/ManagerDashboard';
import EmployeeDashboard from '../pages/employee/EmployeeDashboard';
import Profile from '../pages/profile/Profile';

import ProtectedRoute from './ProtectedRoute';

function AppRoutes() {
    return (
        <BrowserRouter>
            <Routes>
                {/* Public Routes */}
                <Route path="/" element={<Navigate to="/login" replace />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                {/* Super Admin Protected Routes */}
                <Route element={<ProtectedRoute allowedRoles={['superAdmin']} />}>
                    <Route
                        path="/super-admin/dashboard"
                        element={<SuperAdminDashboard />}
                    />
                    <Route
                        path="/super-admin/organizations/create"
                        element={<CreateOrganization />}
                    />
                    <Route
                        path="/super-admin/organizations"
                        element={<Organizations />}
                    />
                    <Route
                        path="/super-admin/profile"
                        element={<Profile />}
                    />
                </Route>

                {/* Organization Admin Protected Routes */}
                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                    <Route
                        path="/admin/dashboard"
                        element={<OrganizationAdminDashboard />}
                    />
                    <Route
                        path="/admin/profile"
                        element={<Profile />}
                    />
                </Route>

                {/* Manager Protected Routes */}
                <Route element={<ProtectedRoute allowedRoles={['manager']} />}>
                    <Route
                        path="/manager/dashboard"
                        element={<ManagerDashboard />}
                    />
                    <Route
                        path="/manager/profile"
                        element={<Profile />}
                    />
                </Route>

                {/* Employee Protected Routes */}
                <Route element={<ProtectedRoute allowedRoles={['user']} />}>
                    <Route
                        path="/employee/dashboard"
                        element={<EmployeeDashboard />}
                    />
                    <Route
                        path="/employee/profile"
                        element={<Profile />}
                    />
                </Route>

                {/* Unknown Routes */}
                <Route
                    path="*"
                    element={<Navigate to="/login" replace />}
                />
            </Routes>
        </BrowserRouter>
    );
}

export default AppRoutes;
