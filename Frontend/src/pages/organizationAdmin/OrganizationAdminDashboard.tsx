
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Building2, Users, UserCog, ClipboardList, Clock, LayoutDashboard,
    LogOut, Menu, X, Plus, Search, Trash2, ArrowUpCircle, RefreshCw, UserPlus,
    ChevronDown, UserCircle, Settings, LockKeyhole, Camera,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import {
    getMyOrganization,
    getOrganizationEmployees,
    getOrganizationManagers,
    registerEmployee,
    assignExistingEmployee,
    assignManager,
    deleteEmployee,
    removeManager,
    updateMemberStatus,
    getOrganizationTasks,
    getOrganizationTaskSummary,
    getOrganizationOverdueTasks,
    getDepartments,
    createDepartment,
} from '../../services/organizationAdminService';

interface Organization {
    name?: string;
    description?: string;
    email?: string;
    address?: string;
    status?: string;
}

interface Department {
    _id: string;
    name: string;
    description?: string;
    status?: string;
    manager?: { _id: string; firstName?: string; lastName?: string; emailId?: string } | null;
}

interface Member {
    _id: string;
    firstName?: string;
    lastName?: string;
    emailId?: string;
    isActive?: boolean;
    department?: Department | string | null;
}

type RecordData = Record<string, unknown>;

const asArray = (data: unknown, keys: string[]): RecordData[] => {
    if (Array.isArray(data)) return data as RecordData[];

    if (data && typeof data === 'object') {
        const obj = data as RecordData;

        for (const key of keys) {
            if (Array.isArray(obj[key])) return obj[key] as RecordData[];
        }

        if (Array.isArray(obj.data)) return obj.data as RecordData[];
    }

    return [];
};

const memberName = (m: Member) =>
    [m.firstName, m.lastName].filter(Boolean).join(' ') || 'Unnamed member';

function OrganizationAdminDashboard() {
    const { user, clearUser } = useAuth();
    const navigate = useNavigate();

    const [organization, setOrganization] = useState<Organization | null>(null);
    const [employees, setEmployees] = useState<Member[]>([]);
    const [managers, setManagers] = useState<Member[]>([]);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [tasks, setTasks] = useState<RecordData[]>([]);
    const [overdueTasks, setOverdueTasks] = useState<RecordData[]>([]);
    const [summary, setSummary] = useState<RecordData | null>(null);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const [activePage, setActivePage] = useState('Dashboard');

    const [showEmployeeModal, setShowEmployeeModal] = useState(false);
    const [showManagerModal, setShowManagerModal] = useState(false);
    const [showAssignExistingModal, setShowAssignExistingModal] = useState(false);
    const [showAssignDepartmentModal, setShowAssignDepartmentModal] = useState(false);
    const [showDepartmentModal, setShowDepartmentModal] = useState(false);
    const [existingEmployeeEmail, setExistingEmployeeEmail] = useState('');
    const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
    const [selectedDepartmentId, setSelectedDepartmentId] = useState('');
    const [selectedDepartmentEmployeeId, setSelectedDepartmentEmployeeId] = useState('');
    const [employeeDepartmentId, setEmployeeDepartmentId] = useState('');
    const [departmentForm, setDepartmentForm] = useState({ name: '', description: '' });

    const [searchTerm, setSearchTerm] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');

    const [employeeForm, setEmployeeForm] = useState({
        firstName: '',
        lastName: '',
        emailId: '',
        password: '',
    });

    const loadDashboard = useCallback(async (refresh = false) => {
        if (refresh) setRefreshing(true);

        const results = await Promise.allSettled([
            getMyOrganization(),
            getOrganizationEmployees(),
            getOrganizationManagers(),
            getOrganizationTaskSummary(),
            getOrganizationTasks(),
            getOrganizationOverdueTasks(),
            getDepartments(),
        ]);

        const [org, emp, mgr, sum, taskData, overdueData, departmentData] = results;

        if (org.status === 'fulfilled') {
            const data = org.value;
            setOrganization(data.organization ?? data);
        }

        if (emp.status === 'fulfilled') {
            setEmployees(
                asArray(emp.value, ['employees', 'users']) as unknown as Member[]
            );
        }

        if (mgr.status === 'fulfilled') {
            setManagers(
                asArray(mgr.value, ['managers', 'users']) as unknown as Member[]
            );
        }

        if (departmentData.status === 'fulfilled') {
            setDepartments(asArray(departmentData.value, ['departments']) as unknown as Department[]);
        }

        if (sum.status === 'fulfilled') {
            const data = sum.value;
            setSummary((data.summary ?? data) as RecordData);
        }

        if (taskData.status === 'fulfilled') {
            setTasks(asArray(taskData.value, ['tasks']));
        }

        if (overdueData.status === 'fulfilled') {
            setOverdueTasks(asArray(overdueData.value, ['overdueTasks', 'tasks']));
        }

        const failed = results.some((r) => r.status === 'rejected');

        setErrorMessage(
            failed
                ? 'Some dashboard information could not be loaded. Please refresh.'
                : ''
        );

        setLoading(false);
        setRefreshing(false);
    }, []);

    useEffect(() => {
        void loadDashboard();
    }, [loadDashboard]);

    const logout = async () => {
        try {
            await api.post('/user/logout');
        } catch (error) {
            console.error('Logout failed:', error);
        } finally {
            clearUser();
            window.location.href = '/login';
        }
    };

    const addEmployee = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        setSubmitting(true);
        setMessage('');
        setErrorMessage('');

        try {
            await registerEmployee({
                firstName: employeeForm.firstName.trim(),
                lastName: employeeForm.lastName.trim() || undefined,
                emailId: employeeForm.emailId.trim(),
                password: employeeForm.password,
            });

            setShowEmployeeModal(false);

            setEmployeeForm({
                firstName: '',
                lastName: '',
                emailId: '',
                password: '',
            });

            setMessage('Employee registered successfully.');
            await loadDashboard(true);
        } catch (error: any) {
            setErrorMessage(
                error?.response?.data?.message ||
                'Unable to register employee.'
            );
        } finally {
            setSubmitting(false);
        }
    };

    const assignExisting = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        setSubmitting(true);
        setMessage('');
        setErrorMessage('');

        try {
            await assignExistingEmployee(existingEmployeeEmail.trim().toLowerCase());

            setShowAssignExistingModal(false);
            setExistingEmployeeEmail('');

            setMessage('Existing employee assigned successfully.');
            await loadDashboard(true);
        } catch (error: any) {
            setErrorMessage(
                error?.response?.data?.message ||
                'Unable to assign existing employee.'
            );
        } finally {
            setSubmitting(false);
        }
    };

    const assignEmployeeDepartment = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (!selectedDepartmentEmployeeId || !employeeDepartmentId) {
            setErrorMessage('Please select a department.');
            return;
        }

        setSubmitting(true);
        setMessage('');
        setErrorMessage('');

        try {
            await api.patch('/organization-admin/departments/assign-employee', {
                employeeId: selectedDepartmentEmployeeId,
                departmentId: employeeDepartmentId,
            });

            setShowAssignDepartmentModal(false);
            setSelectedDepartmentEmployeeId('');
            setEmployeeDepartmentId('');
            setMessage('Employee assigned to department successfully.');
            await loadDashboard(true);
        } catch (error: any) {
            setErrorMessage(
                error?.response?.data?.message ||
                'Unable to assign employee to department.'
            );
        } finally {
            setSubmitting(false);
        }
    };

    const addManager = async () => {
        if (!selectedEmployeeId || !selectedDepartmentId) {
            setErrorMessage('Please select both an employee and a department.');
            return;
        }

        setSubmitting(true);
        setErrorMessage('');

        try {
            await assignManager(selectedEmployeeId, selectedDepartmentId);

            setShowManagerModal(false);
            setSelectedEmployeeId('');
            setSelectedDepartmentId('');

            setMessage('Employee promoted and assigned as department Manager successfully.');
            await loadDashboard(true);
        } catch (error: any) {
            setErrorMessage(
                error?.response?.data?.message ||
                'Unable to promote employee.'
            );
        } finally {
            setSubmitting(false);
        }
    };

    const addDepartment = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSubmitting(true);
        setMessage('');
        setErrorMessage('');
        try {
            await createDepartment({ name: departmentForm.name.trim(), description: departmentForm.description.trim() || undefined });
            setShowDepartmentModal(false);
            setDepartmentForm({ name: '', description: '' });
            setMessage('Department created successfully.');
            await loadDashboard(true);
        } catch (error: any) {
            setErrorMessage(error?.response?.data?.message || 'Unable to create department.');
        } finally {
            setSubmitting(false);
        }
    };

    const changeStatus = async (member: Member) => {
        try {
            await updateMemberStatus(member._id, !member.isActive);

            setMessage(`${memberName(member)} status updated.`);
            await loadDashboard(true);
        } catch (error: any) {
            setErrorMessage(
                error?.response?.data?.message ||
                'Unable to update status.'
            );
        }
    };

    const deleteAnEmployee = async (id: string) => {
        if (!window.confirm('Are you sure you want to delete this employee?')) {
            return;
        }

        try {
            await deleteEmployee(id);

            setMessage('Employee deleted successfully.');
            await loadDashboard(true);
        } catch (error: any) {
            setErrorMessage(
                error?.response?.data?.message ||
                'Unable to delete employee.'
            );
        }
    };

    const removeAManager = async (id: string) => {
        if (!window.confirm('Remove this Manager? They will become an Employee.')) {
            return;
        }

        try {
            await removeManager(id);

            setMessage('Manager removed and converted to Employee.');
            await loadDashboard(true);
        } catch (error: any) {
            setErrorMessage(
                error?.response?.data?.message ||
                'Unable to remove Manager.'
            );
        }
    };

    const summaryValue = (keys: string[]) => {
        for (const key of keys) {
            if (typeof summary?.[key] === 'number') {
                return summary[key] as number;
            }
        }

        return 0;
    };

    const menu = [
        { name: 'Dashboard', icon: LayoutDashboard },
        { name: 'Employees', icon: Users },
        { name: 'Managers', icon: UserCog },
        { name: 'Departments', icon: Building2 },
        { name: 'Tasks', icon: ClipboardList },
        { name: 'Overdue Tasks', icon: Clock },
    ];

    const filtered = (items: Member[]) =>
        items.filter((m) =>
            `${m.firstName ?? ''} ${m.lastName ?? ''} ${m.emailId ?? ''}`
                .toLowerCase()
                .includes(searchTerm.toLowerCase())
        );

    const closeModals = () => {
        setShowEmployeeModal(false);
        setShowManagerModal(false);
        setShowAssignExistingModal(false);
        setShowAssignDepartmentModal(false);
        setShowDepartmentModal(false);
        setErrorMessage('');
    };

    const memberTable = (
        items: Member[],
        kind: 'employee' | 'manager'
    ) => (
        <div className="overflow-x-auto">
            <table className="table w-full">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Department</th>
                        <th>Status</th>
                        <th className="text-right">Actions</th>
                    </tr>
                </thead>

                <tbody>
                    {items.map((m) => (
                        <tr key={m._id}>
                            <td className="font-medium">{memberName(m)}</td>
                            <td>{m.emailId ?? '—'}</td>
                            <td>
                                {m.department && typeof m.department === 'object'
                                    ? m.department.name
                                    : typeof m.department === 'string' && m.department
                                        ? departments.find((department) => department._id === m.department)?.name ?? 'Assigned'
                                        : 'Unassigned'}
                            </td>

                            <td>
                                <span
                                    className={`badge ${
                                        m.isActive === false
                                            ? 'badge-error'
                                            : 'badge-success'
                                    }`}
                                >
                                    {m.isActive === false ? 'Inactive' : 'Active'}
                                </span>
                            </td>

                            <td>
                                <div className="flex justify-end gap-2">
                                    <button
                                        className="btn btn-xs btn-outline"
                                        onClick={() => void changeStatus(m)}
                                    >
                                        {m.isActive === false
                                            ? 'Activate'
                                            : 'Deactivate'}
                                    </button>

                                    {kind === 'employee' ? (
                                        <>
                                            {!m.department ? (
                                                <button
                                                    className="btn btn-xs btn-outline btn-primary"
                                                    onClick={() => {
                                                        setSelectedDepartmentEmployeeId(m._id);
                                                        setEmployeeDepartmentId('');
                                                        setErrorMessage('');
                                                        setShowAssignDepartmentModal(true);
                                                    }}
                                                >
                                                    Assign Department
                                                </button>
                                            ) : (
                                                <span className="badge badge-outline badge-success">
                                                    Assigned
                                                </span>
                                            )}
                                            <button
                                                className="btn btn-xs btn-primary"
                                                onClick={() => {
                                                    setSelectedEmployeeId(m._id);
                                                    setSelectedDepartmentId('');
                                                    setShowManagerModal(true);
                                                }}
                                            >
                                                <ArrowUpCircle size={14} />
                                                Promote
                                            </button>

                                            <button
                                                className="btn btn-xs btn-error btn-outline"
                                                onClick={() =>
                                                    void deleteAnEmployee(m._id)
                                                }
                                                aria-label="Delete employee"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </>
                                    ) : (
                                        <button
                                            className="btn btn-xs btn-error btn-outline"
                                            onClick={() =>
                                                void removeAManager(m._id)
                                            }
                                        >
                                            Remove Manager
                                        </button>
                                    )}
                                </div>
                            </td>
                        </tr>
                    ))}

                    {items.length === 0 && (
                        <tr>
                            <td
                                colSpan={5}
                                className="text-center text-slate-500 py-8"
                            >
                                No {kind === 'employee' ? 'employees' : 'managers'} found.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <span className="loading loading-spinner loading-lg text-primary" />
            </div>
        );
    }

    const stats = [
        {
            title: 'Total Employees',
            value: employees.length,
            icon: Users,
            color: 'bg-blue-100 text-blue-600',
        },
        {
            title: 'Total Managers',
            value: managers.length,
            icon: UserCog,
            color: 'bg-purple-100 text-purple-600',
        },
        {
            title: 'Total Tasks',
            value: summaryValue(['totalTasks', 'total']),
            icon: ClipboardList,
            color: 'bg-green-100 text-green-600',
        },
        {
            title: 'Overdue Tasks',
            value: overdueTasks.length,
            icon: Clock,
            color: 'bg-red-100 text-red-600',
        },
    ];

    return (
        <div className="min-h-screen bg-slate-100 flex">
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/40 z-40 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            <aside
                className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-slate-950 text-white flex flex-col transition-transform duration-300 ${
                    sidebarOpen
                        ? 'translate-x-0'
                        : '-translate-x-full lg:translate-x-0'
                }`}
            >
                <div className="h-20 px-6 flex items-center justify-between border-b border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="bg-blue-600 p-2 rounded-lg">
                            <Building2 size={22} />
                        </div>
                        <span className="text-xl font-bold">FlowDesk</span>
                    </div>

                    <button
                        className="lg:hidden"
                        onClick={() => setSidebarOpen(false)}
                    >
                        <X size={22} />
                    </button>
                </div>

                <div className="px-5 py-6">
                    <p className="text-xs uppercase tracking-wider text-slate-400 mb-4">
                        Organization Admin
                    </p>

                    <nav className="space-y-2">
                        {menu.map((item) => {
                            const Icon = item.icon;

                            return (
                                <button
                                    key={item.name}
                                    onClick={() => {
                                        setActivePage(item.name);
                                        setSearchTerm('');
                                        setMessage('');
                                        setErrorMessage('');
                                        setSidebarOpen(false);
                                    }}
                                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition ${
                                        activePage === item.name
                                            ? 'bg-blue-600 text-white'
                                            : 'text-slate-300 hover:bg-slate-800'
                                    }`}
                                >
                                    <Icon size={19} />
                                    {item.name}
                                </button>
                            );
                        })}
                    </nav>
                </div>

                <div className="mt-auto p-5 border-t border-slate-800">
                    <button
                        onClick={logout}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-300 hover:bg-red-500/20 hover:text-red-400 transition"
                    >
                        <LogOut size={19} />
                        Logout
                    </button>
                </div>
            </aside>

            <main className="flex-1 min-w-0">
                <header className="min-h-20 bg-white border-b border-slate-200 px-5 lg:px-8 flex items-center justify-between">
                    <div className="flex items-center gap-4 py-4">
                        <button
                            className="lg:hidden text-slate-700"
                            onClick={() => setSidebarOpen(true)}
                        >
                            <Menu size={24} />
                        </button>

                        <div>
                            <h1 className="text-xl font-bold text-slate-800">
                                {activePage}
                            </h1>
                            <p className="text-xs text-slate-500">
                                FlowDesk / Organization Admin
                            </p>
                        </div>
                    </div>

                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setProfileMenuOpen((open) => !open)}
                            className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-slate-100 transition"
                            aria-expanded={profileMenuOpen}
                            aria-label="Open profile menu"
                        >
                            <div className="text-right hidden sm:block">
                                <p className="text-sm font-semibold text-slate-800">
                                    {user?.firstName ?? 'Admin'} {user?.lastName ?? ''}
                                </p>
                                <p className="text-xs text-slate-500">
                                    Organization Admin
                                </p>
                            </div>

                            {user?.profilePhoto ? (
                                <img
                                    src={user.profilePhoto}
                                    alt="Profile"
                                    className="w-10 h-10 rounded-full object-cover border border-slate-200"
                                />
                            ) : (
                                <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                                    {user?.firstName?.charAt(0)?.toUpperCase() ?? 'A'}
                                </div>
                            )}

                            <ChevronDown
                                size={16}
                                className={`text-slate-500 transition-transform ${profileMenuOpen ? 'rotate-180' : ''}`}
                            />
                        </button>

                        {profileMenuOpen && (
                            <>
                                <button
                                    type="button"
                                    aria-label="Close profile menu"
                                    className="fixed inset-0 z-40 cursor-default"
                                    onClick={() => setProfileMenuOpen(false)}
                                />

                                <div className="absolute right-0 top-full z-50 mt-3 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                                    <div className="border-b border-slate-100 px-3 py-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                            My Account
                                        </p>
                                        <div className="mt-3 flex items-center gap-3">
                                            {user?.profilePhoto ? (
                                                <img
                                                    src={user.profilePhoto}
                                                    alt="Profile"
                                                    className="h-11 w-11 rounded-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
                                                    {user?.firstName?.charAt(0)?.toUpperCase() ?? 'A'}
                                                </div>
                                            )}
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold text-slate-800">
                                                    {user?.firstName ?? 'Admin'} {user?.lastName ?? ''}
                                                </p>
                                                <p className="truncate text-xs text-slate-500">
                                                    {user?.emailId ?? ''}
                                                </p>
                                                <span className="mt-1 inline-block rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                                                    Organization Admin
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-1 py-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setProfileMenuOpen(false);
                                                navigate('/admin/profile');
                                            }}
                                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-100"
                                        >
                                            <UserCircle size={18} />
                                            My Profile
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setProfileMenuOpen(false);
                                                navigate('/admin/profile');
                                            }}
                                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-100"
                                        >
                                            <Camera size={18} />
                                            Change Profile Photo
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setProfileMenuOpen(false);
                                                navigate('/admin/profile');
                                            }}
                                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-100"
                                        >
                                            <Settings size={18} />
                                            Account Settings
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setProfileMenuOpen(false);
                                                navigate('/admin/profile');
                                            }}
                                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-100"
                                        >
                                            <LockKeyhole size={18} />
                                            Change Password
                                        </button>
                                    </div>

                                    <div className="border-t border-slate-100 pt-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setProfileMenuOpen(false);
                                                void logout();
                                            }}
                                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                                        >
                                            <LogOut size={18} />
                                            Logout
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </header>

                <div className="p-5 lg:p-8">
                    {message && (
                        <div className="alert alert-success mb-5">
                            <span>{message}</span>
                            <button
                                className="btn btn-ghost btn-xs"
                                onClick={() => setMessage('')}
                            >
                                <X size={16} />
                            </button>
                        </div>
                    )}

                    {errorMessage && (
                        <div className="alert alert-error mb-5">
                            <span>{errorMessage}</span>
                            <button
                                className="btn btn-ghost btn-xs"
                                onClick={() => setErrorMessage('')}
                            >
                                <X size={16} />
                            </button>
                        </div>
                    )}

                    {activePage === 'Dashboard' && (
                        <>
                            <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-7">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="bg-blue-100 text-blue-600 p-3 rounded-xl">
                                        <Building2 size={24} />
                                    </div>

                                    <div>
                                        <h2 className="text-lg font-bold text-slate-800">
                                            {organization?.name ?? 'My Organization'}
                                        </h2>
                                        <p className="text-sm text-slate-500">
                                            Organization Overview
                                        </p>
                                    </div>
                                </div>

                                <p className="text-sm text-slate-600">
                                    {organization?.description ??
                                        'Manage your organization, members and tasks from one place.'}
                                </p>

                                <div className="flex flex-wrap gap-5 mt-4 text-sm text-slate-500">
                                    {organization?.email && <span>{organization.email}</span>}
                                    {organization?.address && <span>{organization.address}</span>}
                                    {organization?.status && (
                                        <span className="badge badge-success badge-outline">
                                            {organization.status}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex justify-end mb-4">
                                <button
                                    className="btn btn-outline btn-sm"
                                    onClick={() => void loadDashboard(true)}
                                    disabled={refreshing}
                                >
                                    <RefreshCw
                                        size={15}
                                        className={refreshing ? 'animate-spin' : ''}
                                    />
                                    Refresh
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-7">
                                {stats.map((s) => {
                                    const Icon = s.icon;

                                    return (
                                        <div
                                            key={s.title}
                                            className="bg-white rounded-2xl border border-slate-200 p-5"
                                        >
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="text-sm text-slate-500">
                                                        {s.title}
                                                    </p>
                                                    <h3 className="text-3xl font-bold text-slate-800 mt-2">
                                                        {s.value}
                                                    </h3>
                                                </div>

                                                <div className={`p-3 rounded-xl ${s.color}`}>
                                                    <Icon size={23} />
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="bg-white rounded-2xl border border-slate-200 p-6">
                                <div className="flex items-center gap-2 mb-5">
                                    <ClipboardList className="text-blue-600" />
                                    <h2 className="text-lg font-bold text-slate-800">
                                        Task Overview
                                    </h2>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <div className="bg-slate-50 p-5 rounded-xl">
                                        <p className="text-sm text-slate-500">Pending Tasks</p>
                                        <p className="text-2xl font-bold mt-2">
                                            {summaryValue(['pendingTasks', 'pending'])}
                                        </p>
                                    </div>

                                    <div className="bg-slate-50 p-5 rounded-xl">
                                        <p className="text-sm text-slate-500">In Progress</p>
                                        <p className="text-2xl font-bold mt-2">
                                            {summaryValue(['inProgressTasks', 'inProgress'])}
                                        </p>
                                    </div>

                                    <div className="bg-slate-50 p-5 rounded-xl">
                                        <p className="text-sm text-slate-500">Completed Tasks</p>
                                        <p className="text-2xl font-bold mt-2">
                                            {summaryValue(['completedTasks', 'completed'])}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    {activePage === 'Employees' && (
                        <section className="bg-white rounded-2xl border border-slate-200">
                            <div className="p-5 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                <div>
                                    <h2 className="text-lg font-bold">Employee Management</h2>
                                    <p className="text-sm text-slate-500">
                                        Register and manage employees in your organization.
                                    </p>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    <button
                                        className="btn btn-primary"
                                        onClick={() => {
                                            setErrorMessage('');
                                            setShowEmployeeModal(true);
                                        }}
                                    >
                                        <Plus size={18} />
                                        Add New Employee
                                    </button>

                                    <button
                                        className="btn btn-outline btn-primary"
                                        onClick={() => {
                                            setExistingEmployeeEmail('');
                                            setErrorMessage('');
                                            setShowAssignExistingModal(true);
                                        }}
                                    >
                                        <UserPlus size={18} />
                                        Assign Existing Employee
                                    </button>
                                </div>
                            </div>

                            <div className="p-5">
                                <div className="relative max-w-sm mb-4">
                                    <Search
                                        size={17}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                    />
                                    <input
                                        className="input input-bordered w-full pl-10"
                                        placeholder="Search employees..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>

                                {memberTable(filtered(employees), 'employee')}
                            </div>
                        </section>
                    )}

                    {activePage === 'Managers' && (
                        <section className="bg-white rounded-2xl border border-slate-200">
                            <div className="p-5 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                <div>
                                    <h2 className="text-lg font-bold">Manager Management</h2>
                                    <p className="text-sm text-slate-500">
                                        Promote an existing employee and manage your managers.
                                    </p>
                                </div>

                                <button
                                    className="btn btn-primary"
                                    onClick={() => {
                                        setSelectedEmployeeId('');
                                        setSelectedDepartmentId('');
                                        setShowManagerModal(true);
                                    }}
                                >
                                    <Plus size={18} />
                                    Add Manager
                                </button>
                            </div>

                            <div className="p-5">
                                <div className="relative max-w-sm mb-4">
                                    <Search
                                        size={17}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                    />
                                    <input
                                        className="input input-bordered w-full pl-10"
                                        placeholder="Search managers..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>

                                {memberTable(filtered(managers), 'manager')}
                            </div>
                        </section>
                    )}

                    {activePage === 'Departments' && (
                        <section className="bg-white rounded-2xl border border-slate-200">
                            <div className="p-5 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                <div>
                                    <h2 className="text-lg font-bold">Department Management</h2>
                                    <p className="text-sm text-slate-500">Create and view departments in your organization.</p>
                                </div>
                                <button className="btn btn-primary" onClick={() => {
                                    setDepartmentForm({ name: '', description: '' });
                                    setErrorMessage('');
                                    setShowDepartmentModal(true);
                                }}>
                                    <Plus size={18} /> Create Department
                                </button>
                            </div>
                            <div className="p-5">
                                {departments.length === 0 ? (
                                    <p className="text-center text-slate-500 py-8">No departments found. Create your first department.</p>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="table w-full">
                                            <thead><tr><th>Department</th><th>Description</th><th>Manager</th><th>Status</th></tr></thead>
                                            <tbody>
                                                {departments.map((department) => (
                                                    <tr key={department._id}>
                                                        <td className="font-medium">{department.name}</td>
                                                        <td className="max-w-xs whitespace-normal">{department.description || '—'}</td>
                                                        <td>{department.manager
                                                            ? `${department.manager.firstName ?? ''} ${department.manager.lastName ?? ''}`.trim() || department.manager.emailId || 'Assigned'
                                                            : 'Not assigned'}</td>
                                                        <td><span className={`badge ${department.status === 'inactive' ? 'badge-error' : 'badge-success'}`}>
                                                            {department.status ?? 'active'}
                                                        </span></td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </section>
                    )}

                    {(activePage === 'Tasks' || activePage === 'Overdue Tasks') && (
                        <section className="bg-white rounded-2xl border border-slate-200">
                            <div className="p-5 border-b">
                                <h2 className="text-lg font-bold">{activePage}</h2>
                                <p className="text-sm text-slate-500">
                                    {activePage === 'Tasks'
                                        ? 'Tasks across your organization.'
                                        : 'Tasks past their due date.'}
                                </p>
                            </div>

                            <div className="overflow-x-auto p-5">
                                {(activePage === 'Tasks' ? tasks : overdueTasks).length === 0 ? (
                                    <p className="text-center text-slate-500 py-8">
                                        No {activePage.toLowerCase()} found.
                                    </p>
                                ) : (
                                    <table className="table w-full">
                                        <thead>
                                            <tr>
                                                <th>Task</th>
                                                <th>Description</th>
                                                <th>Assigned To</th>
                                                <th>Assigned By</th>
                                                <th>Priority</th>
                                                <th>Status</th>
                                                <th>Due Date</th>
                                                <th>Created Date</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {(activePage === 'Tasks' ? tasks : overdueTasks).map((t, i) => {
                                                const assignedTo =
                                                    t.assignedTo && typeof t.assignedTo === 'object'
                                                        ? t.assignedTo as RecordData
                                                        : null;

                                                const assignedBy =
                                                    t.assignedBy && typeof t.assignedBy === 'object'
                                                        ? t.assignedBy as RecordData
                                                        : null;

                                                const displayPerson = (person: RecordData | null) =>
                                                    person
                                                        ? `${String(person.firstName ?? '')} ${String(person.lastName ?? '')}`.trim() || '—'
                                                        : '—';

                                                return (
                                                    <tr key={String(t._id ?? i)}>
                                                        <td className="font-medium">
                                                            {String(t.title ?? 'Untitled task')}
                                                        </td>

                                                        <td className="max-w-xs whitespace-normal">
                                                            {String(t.description ?? '—')}
                                                        </td>

                                                        <td>
                                                            <div>{displayPerson(assignedTo)}</div>
                                                            {typeof assignedTo?.emailId === 'string' && (
                                                                <div className="text-xs text-slate-500">
                                                                    {assignedTo.emailId}
                                                                </div>
                                                            )}
                                                        </td>

                                                        <td>
                                                            <div>{displayPerson(assignedBy)}</div>
                                                            {typeof assignedBy?.emailId === 'string' && (
                                                                <div className="text-xs text-slate-500">
                                                                    {assignedBy.emailId}
                                                                </div>
                                                            )}
                                                        </td>

                                                        <td>
                                                            <span
                                                                className={`badge ${
                                                                    t.priority === 'high'
                                                                        ? 'badge-error'
                                                                        : t.priority === 'medium'
                                                                          ? 'badge-warning'
                                                                          : t.priority === 'low'
                                                                            ? 'badge-info'
                                                                            : 'badge-ghost'
                                                                }`}
                                                            >
                                                                {String(t.priority ?? '—')}
                                                            </span>
                                                        </td>

                                                        <td>
                                                            <span
                                                                className={`badge ${
                                                                    t.status === 'completed'
                                                                        ? 'badge-success'
                                                                        : t.status === 'in-progress' ||
                                                                            t.status === 'inProgress'
                                                                          ? 'badge-info'
                                                                          : t.status === 'pending'
                                                                            ? 'badge-warning'
                                                                            : 'badge-ghost'
                                                                }`}
                                                            >
                                                                {String(t.status ?? '—')}
                                                            </span>
                                                        </td>

                                                        <td>
                                                            {t.dueDate
                                                                ? new Date(String(t.dueDate)).toLocaleDateString()
                                                                : '—'}
                                                        </td>

                                                        <td>
                                                            {t.createdAt
                                                                ? new Date(String(t.createdAt)).toLocaleDateString()
                                                                : '—'}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </section>
                    )}
                </div>
            </main>

            {showEmployeeModal && (
                <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
                        <div className="p-5 border-b flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-bold">Add Employee</h2>
                                <p className="text-sm text-slate-500">
                                    Create an employee account in your organization.
                                </p>
                            </div>

                            <button
                                className="btn btn-ghost btn-sm btn-circle"
                                onClick={closeModals}
                            >
                                <X />
                            </button>
                        </div>

                        <form onSubmit={addEmployee} className="p-5 space-y-3">
                            <div>
                                <label className="label">First name</label>
                                <input
                                    className="input input-bordered w-full"
                                    required
                                    value={employeeForm.firstName}
                                    onChange={(e) =>
                                        setEmployeeForm({
                                            ...employeeForm,
                                            firstName: e.target.value,
                                        })
                                    }
                                />
                            </div>

                            <div>
                                <label className="label">Last name</label>
                                <input
                                    className="input input-bordered w-full"
                                    value={employeeForm.lastName}
                                    onChange={(e) =>
                                        setEmployeeForm({
                                            ...employeeForm,
                                            lastName: e.target.value,
                                        })
                                    }
                                />
                            </div>

                            <div>
                                <label className="label">Email address</label>
                                <input
                                    type="email"
                                    className="input input-bordered w-full"
                                    required
                                    value={employeeForm.emailId}
                                    onChange={(e) =>
                                        setEmployeeForm({
                                            ...employeeForm,
                                            emailId: e.target.value,
                                        })
                                    }
                                />
                            </div>

                            <div>
                                <label className="label">Temporary password</label>
                                <input
                                    type="password"
                                    minLength={8}
                                    className="input input-bordered w-full"
                                    required
                                    value={employeeForm.password}
                                    onChange={(e) =>
                                        setEmployeeForm({
                                            ...employeeForm,
                                            password: e.target.value,
                                        })
                                    }
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    className="btn btn-ghost"
                                    onClick={closeModals}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={submitting}
                                >
                                    {submitting ? 'Adding...' : 'Add Employee'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showAssignExistingModal && (
                <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
                        <div className="p-5 border-b flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-bold">Assign Existing Employee</h2>
                                <p className="text-sm text-slate-500">
                                    Add an existing registered employee to your organization.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="btn btn-ghost btn-sm btn-circle"
                                onClick={closeModals}
                            >
                                <X />
                            </button>
                        </div>

                        <form onSubmit={assignExisting} className="p-5 space-y-4">
                            <div>
                                <label className="label" htmlFor="existing-employee-email">
                                    Registered email address
                                </label>
                                <input
                                    id="existing-employee-email"
                                    type="email"
                                    className="input input-bordered w-full"
                                    placeholder="employee@example.com"
                                    required
                                    value={existingEmployeeEmail}
                                    onChange={(event) => setExistingEmployeeEmail(event.target.value)}
                                />
                                <p className="text-xs text-slate-500 mt-2">
                                    The account must exist, be active, have the Employee role, and not already belong to an organization.
                                </p>
                            </div>

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    className="btn btn-ghost"
                                    onClick={closeModals}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={submitting || !existingEmployeeEmail.trim()}
                                >
                                    {submitting ? 'Assigning...' : 'Assign Employee'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showDepartmentModal && (
                <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
                        <div className="p-5 border-b flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-bold">Create Department</h2>
                                <p className="text-sm text-slate-500">Add a new department to your organization.</p>
                            </div>
                            <button type="button" className="btn btn-ghost btn-sm btn-circle" onClick={closeModals}><X /></button>
                        </div>
                        <form onSubmit={addDepartment} className="p-5 space-y-4">
                            <div>
                                <label className="label" htmlFor="department-name">Department name</label>
                                <input id="department-name" className="input input-bordered w-full" required minLength={2} maxLength={100}
                                    value={departmentForm.name}
                                    onChange={(event) => setDepartmentForm({ ...departmentForm, name: event.target.value })}
                                    placeholder="e.g. Quality Assurance" />
                            </div>
                            <div>
                                <label className="label" htmlFor="department-description">Description</label>
                                <textarea id="department-description" className="textarea textarea-bordered w-full" maxLength={500}
                                    value={departmentForm.description}
                                    onChange={(event) => setDepartmentForm({ ...departmentForm, description: event.target.value })}
                                    placeholder="Briefly describe this department" />
                            </div>
                            <div className="flex justify-end gap-3 pt-2">
                                <button type="button" className="btn btn-ghost" onClick={closeModals}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={submitting || !departmentForm.name.trim()}>
                                    {submitting ? 'Creating...' : 'Create Department'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showAssignDepartmentModal && (
                <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
                        <div className="p-5 border-b flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-bold">Assign Employee to Department</h2>
                                <p className="text-sm text-slate-500">
                                    Choose the department this employee will work in.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm btn-circle"
                                onClick={closeModals}
                            >
                                <X />
                            </button>
                        </div>

                        <form onSubmit={assignEmployeeDepartment} className="p-5 space-y-4">
                            <div>
                                <label className="label">Employee</label>
                                <div className="input input-bordered w-full flex items-center bg-slate-50">
                                    {memberName(employees.find((employee) => employee._id === selectedDepartmentEmployeeId) ?? { _id: '' })}
                                </div>
                            </div>

                            <div>
                                <label className="label" htmlFor="employee-department">
                                    Select department
                                </label>
                                <select
                                    id="employee-department"
                                    className="select select-bordered w-full"
                                    value={employeeDepartmentId}
                                    onChange={(event) => setEmployeeDepartmentId(event.target.value)}
                                    required
                                >
                                    <option value="">Choose a department</option>
                                    {departments
                                        .filter((department) => department.status !== 'inactive')
                                        .map((department) => (
                                            <option key={department._id} value={department._id}>
                                                {department.name}
                                            </option>
                                        ))}
                                </select>
                                <p className="text-xs text-slate-500 mt-2">
                                    Only active departments are available. Assigning a department does not change the employee's role.
                                </p>
                            </div>

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    className="btn btn-ghost"
                                    onClick={closeModals}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={submitting || !employeeDepartmentId}
                                >
                                    {submitting ? 'Assigning...' : 'Assign Department'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showManagerModal && (
                <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
                        <div className="p-5 border-b flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-bold">Add Manager</h2>
                                <p className="text-sm text-slate-500">
                                    Select an existing employee to promote.
                                </p>
                            </div>

                            <button
                                className="btn btn-ghost btn-sm btn-circle"
                                onClick={closeModals}
                            >
                                <X />
                            </button>
                        </div>

                        <div className="p-5 space-y-4">
                            {employees.length === 0 ? (
                                <p className="text-sm text-slate-500">
                                    No employees are available. Add an employee first.
                                </p>
                            ) : (
                                <>
                                    <label className="label">Select employee</label>
                                    <select
                                        className="select select-bordered w-full"
                                        value={selectedEmployeeId}
                                        onChange={(e) =>
                                            setSelectedEmployeeId(e.target.value)
                                        }
                                    >
                                        <option value="">Choose an employee</option>
                                        {employees.map((m) => (
                                            <option key={m._id} value={m._id}>
                                                {memberName(m)} — {m.emailId}
                                            </option>
                                        ))}
                                    </select>

                                    <div>
                                        <label className="label">Select department</label>
                                        <select className="select select-bordered w-full" value={selectedDepartmentId}
                                            onChange={(e) => setSelectedDepartmentId(e.target.value)}>
                                            <option value="">Choose a department</option>
                                            {departments.filter((department) =>
                                                department.status !== 'inactive' && !department.manager
                                            ).map((department) => (
                                                <option key={department._id} value={department._id}>{department.name}</option>
                                            ))}
                                        </select>
                                        <p className="text-xs text-slate-500 mt-2">
                                            Only active departments without an assigned manager are available.
                                        </p>
                                    </div>
                                </>
                            )}

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    className="btn btn-ghost"
                                    onClick={closeModals}
                                >
                                    Cancel
                                </button>

                                <button
                                    className="btn btn-primary"
                                    onClick={() => void addManager()}
                                    disabled={submitting || !selectedEmployeeId || !selectedDepartmentId}
                                >
                                    {submitting ? 'Promoting...' : 'Promote to Manager'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}


export default OrganizationAdminDashboard;
