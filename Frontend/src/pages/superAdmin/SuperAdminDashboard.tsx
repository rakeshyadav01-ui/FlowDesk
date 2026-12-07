
import { useEffect, useRef, useState, type ChangeEvent } from 'react';

import {
    Building2,
    Users,
    CheckCircle,
    XCircle,
    Camera,
    UserRound,
    Settings,
    Lock,
    LogOut,
    ChevronDown,
    ArrowRight,
    UserPlus,
    UserMinus,
    ShieldCheck,
    Search,
    X,
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';

import api from '../../services/api';

import {
    uploadProfilePhoto,
} from '../../services/profileService';

import {
    getOrganizations,
    getEligibleAdmins,
    assignOrganizationAdmin,
    replaceOrganizationAdmin,
    removeOrganizationAdmin,
} from '../../services/organizationService';

import { useAuth } from '../../context/AuthContext';

interface Admin {
    _id: string;
    firstName: string;
    emailId: string;
}

interface Organization {
    _id: string;
    name: string;
    description?: string;
    admin: Admin | null;
    status: 'active' | 'inactive';
    createdAt: string;
}

interface EligibleAdmin {
    _id: string;
    firstName: string;
    lastName?: string;
    emailId: string;
    createdAt: string;
}

function SuperAdminDashboard() {
    const navigate = useNavigate();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const { user, loading, refreshUser, clearUser } = useAuth();

    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');

    const [organizations, setOrganizations] = useState<Organization[]>([]);
    const [organizationsLoading, setOrganizationsLoading] = useState(true);

    // Organization Admin management
    const [assignOrganization, setAssignOrganization] =
        useState<Organization | null>(null);
    const [adminModalMode, setAdminModalMode] = useState<'assign' | 'replace'>('assign');
    const [eligibleAdmins, setEligibleAdmins] = useState<EligibleAdmin[]>([]);
    const [selectedAdminId, setSelectedAdminId] = useState('');
    const [adminSearch, setAdminSearch] = useState('');
    const [loadingAdmins, setLoadingAdmins] = useState(false);
    const [assigningAdmin, setAssigningAdmin] = useState(false);
    const [removingAdminId, setRemovingAdminId] = useState<string | null>(null);
    const [adminError, setAdminError] = useState('');
    const [adminSuccess, setAdminSuccess] = useState('');

    // Fetch organizations
    const fetchOrganizations = async () => {
        try {
            setOrganizationsLoading(true);

            const response = await getOrganizations();

            setOrganizations(response.organizations || []);
        } catch (err) {
            console.error('Failed to load organizations:', err);
        } finally {
            setOrganizationsLoading(false);
        }
    };

    useEffect(() => {
        fetchOrganizations();
    }, []);

    // Open the Assign/Replace Admin modal and load eligible users
    const handleOpenAdminModal = async (
        org: Organization,
        mode: 'assign' | 'replace'
    ) => {
        if (org.status !== 'active') {
            setError(`Activate this organization before ${mode === 'assign' ? 'assigning' : 'replacing'} an Admin.`);
            return;
        }

        setError('');
        setAdminError('');
        setAdminModalMode(mode);
        setAssignOrganization(org);
        setEligibleAdmins([]);
        setSelectedAdminId('');
        setAdminSearch('');
        setLoadingAdmins(true);

        try {
            const response = await getEligibleAdmins();
            setEligibleAdmins(response.users || []);
        } catch (err: any) {
            setAdminError(
                err.response?.data?.message || 'Unable to fetch eligible users.'
            );
        } finally {
            setLoadingAdmins(false);
        }
    };

    // Assign or replace the Organization Admin
    const handleAssignAdmin = async () => {
        if (!assignOrganization || !selectedAdminId) {
            setAdminError('Please select a user first.');
            return;
        }

        try {
            setAssigningAdmin(true);
            setAdminError('');

            if (adminModalMode === 'assign') {
                await assignOrganizationAdmin(
                    assignOrganization._id,
                    selectedAdminId
                );
            } else {
                await replaceOrganizationAdmin(
                    assignOrganization._id,
                    selectedAdminId
                );
            }

            const organizationName = assignOrganization.name;
            const successMessage = adminModalMode === 'assign'
                ? `Admin assigned to ${organizationName} successfully.`
                : `Admin replaced for ${organizationName} successfully.`;

            setAssignOrganization(null);
            setSelectedAdminId('');
            setEligibleAdmins([]);
            setAdminSearch('');

            await fetchOrganizations();
            setAdminSuccess(successMessage);
        } catch (err: any) {
            setAdminError(
                err.response?.data?.message || 'Unable to update Admin.'
            );
        } finally {
            setAssigningAdmin(false);
        }
    };

    // Remove Admin without deleting the user's account
    const handleRemoveAdmin = async (org: Organization) => {
        if (!org.admin) return;

        const confirmed = window.confirm(
            `Remove ${org.admin.firstName} as Admin of "${org.name}"? Their account will remain and return to the normal User role.`
        );
        if (!confirmed) return;

        try {
            setRemovingAdminId(org._id);
            setError('');
            await removeOrganizationAdmin(org._id);
            await fetchOrganizations();
            setAdminSuccess(`Admin removed from ${org.name}. The account remains as a normal User.`);
        } catch (err: any) {
            setError(
                err.response?.data?.message || 'Unable to remove organization Admin.'
            );
        } finally {
            setRemovingAdminId(null);
        }
    };

    const closeAssignModal = () => {
        if (assigningAdmin) return;
        setAssignOrganization(null);
        setAdminModalMode('assign');
        setEligibleAdmins([]);
        setSelectedAdminId('');
        setAdminSearch('');
        setAdminError('');
    };

    const filteredEligibleAdmins = eligibleAdmins.filter((admin) => {
        const search = adminSearch.trim().toLowerCase();
        const fullName = `${admin.firstName} ${admin.lastName || ''}`.toLowerCase();
        return fullName.includes(search) || admin.emailId.toLowerCase().includes(search);
    });

    // Organization statistics
    const totalOrganizations = organizations.length;

    const activeOrganizations = organizations.filter(
        (org) => org.status === 'active'
    ).length;

    const inactiveOrganizations = organizations.filter(
        (org) => org.status === 'inactive'
    ).length;

    // Upload profile photo
    const handlePhotoChange = async (
        event: ChangeEvent<HTMLInputElement>
    ) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setError('Please select a valid image.');
            event.target.value = '';
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError('Image size must be less than 5 MB.');
            event.target.value = '';
            return;
        }

        try {
            setUploading(true);
            setError('');

            await uploadProfilePhoto(file);

            await refreshUser();

        } catch (err) {
            console.error('Photo upload failed:', err);
            setError('Unable to upload profile photo.');
        } finally {
            setUploading(false);
            event.target.value = '';
        }
    };

    // Logout
    const handleLogout = async () => {
        try {
            await api.post('/user/logout');

            clearUser();

            navigate('/login', { replace: true });

        } catch (err) {
            console.error('Logout failed:', err);
            setError('Unable to logout. Please try again.');
        }
    };

    // Generate user initials
    const initials = user?.firstName
        ?.split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'SA';

    return (
        <div className="min-h-screen bg-base-200">

            {/* Navbar */}
            <div className="navbar bg-base-100 shadow-sm px-6">

                <div className="flex-1">
                    <h1 className="text-2xl font-bold text-primary">
                        FlowDesk
                    </h1>
                </div>

                {/* Profile Dropdown */}
                <div className="flex-none">

                    <div className="dropdown dropdown-end">

                        <div
                            tabIndex={0}
                            role="button"
                            className="btn btn-ghost flex items-center gap-2 rounded-full px-2"
                        >
                            <div className="avatar">
                                <div className="w-10 rounded-full">
                                    {user?.profilePhoto ? (
                                        <img
                                            src={user.profilePhoto}
                                            alt="Profile"
                                        />
                                    ) : (
                                        <div className="bg-primary text-primary-content flex items-center justify-center w-full h-full font-bold">
                                            {initials}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <span className="hidden sm:block font-medium">
                                {loading
                                    ? 'Loading...'
                                    : user?.firstName || 'Super Admin'}
                            </span>

                            <ChevronDown size={16} />
                        </div>

                        <ul
                            tabIndex={0}
                            className="dropdown-content menu bg-base-100 rounded-box z-50 mt-3 w-64 p-3 shadow-lg"
                        >

                            {/* User Information */}
                            <li className="menu-title">
                                <span>My Account</span>
                            </li>

                            <li className="px-3 py-2 pointer-events-none">
                                <div className="flex items-center gap-3">
                                    <div className="avatar">
                                        <div className="w-12 rounded-full">
                                            {user?.profilePhoto ? (
                                                <img
                                                    src={user.profilePhoto}
                                                    alt="Profile"
                                                />
                                            ) : (
                                                <div className="bg-primary text-primary-content flex items-center justify-center w-full h-full font-bold">
                                                    {initials}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="min-w-0">
                                        <p className="font-semibold truncate">
                                            {user?.firstName || 'Super Admin'}
                                        </p>

                                        <p className="text-xs text-base-content/60 truncate">
                                            {user?.emailId || ''}
                                        </p>

                                        <span className="badge badge-primary badge-sm mt-1">
                                            Super Admin
                                        </span>
                                    </div>
                                </div>
                            </li>

                            <div className="divider my-1"></div>

                            {/* Change Photo */}
                            <li>
                                <button
                                    type="button"
                                    disabled={uploading}
                                    onClick={() => {
                                        fileInputRef.current?.click();
                                    }}
                                >
                                    <Camera size={17} />
                                    {uploading
                                        ? 'Uploading...'
                                        : 'Change Profile Photo'}
                                </button>
                            </li>

                            {/* My Profile */}
                            <li>
                                <button
                                    type="button"
                                    onClick={() => navigate('/super-admin/profile')}
                                >
                                    <UserRound size={17} />
                                    My Profile
                                </button>
                            </li>

                            {/* Account Settings */}
                            <li>
                                <button
                                    type="button"
                                    onClick={() => navigate('/super-admin/profile')}
                                >
                                    <Settings size={17} />
                                    Account Settings
                                </button>
                            </li>

                            {/* Change Password */}
                            <li>
                                <button
                                    type="button"
                                    onClick={() => navigate('/super-admin/profile')}
                                >
                                    <Lock size={17} />
                                    Change Password
                                </button>
                            </li>

                            <div className="divider my-1"></div>

                            {/* Logout */}
                            <li>
                                <button
                                    type="button"
                                    className="text-error"
                                    onClick={handleLogout}
                                >
                                    <LogOut size={17} />
                                    Logout
                                </button>
                            </li>

                        </ul>
                    </div>

                    {/* Hidden File Input */}
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handlePhotoChange}
                    />

                </div>
            </div>

            {/* Dashboard Content */}
            <main className="p-6">

                <h2 className="text-2xl font-bold mb-2">
                    Super Admin Dashboard
                </h2>

                <p className="text-base-content/60 mb-6">
                    Welcome to FlowDesk administration.
                </p>

                {/* Error Message */}
                {error && (
                    <div className="alert alert-error mb-5">
                        <span>{error}</span>

                        <button
                            className="btn btn-sm btn-ghost"
                            onClick={() => setError('')}
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                {/* Statistics */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">

                    <div className="stat bg-base-100 shadow rounded-box">
                        <div className="stat-figure text-primary">
                            <Building2 size={30} />
                        </div>
                        <div className="stat-title">
                            Total Organizations
                        </div>
                        <div className="stat-value">
                            {organizationsLoading ? '...' : totalOrganizations}
                        </div>
                    </div>

                    <div className="stat bg-base-100 shadow rounded-box">
                        <div className="stat-figure text-info">
                            <Users size={30} />
                        </div>
                        <div className="stat-title">
                            Total Users
                        </div>
                        <div className="stat-value">—</div>
                        <div className="stat-desc">
                            Not connected yet
                        </div>
                    </div>

                    <div className="stat bg-base-100 shadow rounded-box">
                        <div className="stat-figure text-success">
                            <CheckCircle size={30} />
                        </div>
                        <div className="stat-title">
                            Active Organizations
                        </div>
                        <div className="stat-value">
                            {organizationsLoading ? '...' : activeOrganizations}
                        </div>
                    </div>

                    <div className="stat bg-base-100 shadow rounded-box">
                        <div className="stat-figure text-error">
                            <XCircle size={30} />
                        </div>
                        <div className="stat-title">
                            Inactive Organizations
                        </div>
                        <div className="stat-value">
                            {organizationsLoading ? '...' : inactiveOrganizations}
                        </div>
                    </div>

                </div>

                {/* Organization Admin Management */}
                <section className="bg-base-100 rounded-box shadow mt-8 p-5 md:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                        <div>
                            <div className="flex items-center gap-2">
                                <ShieldCheck className="text-primary" size={23} />
                                <h3 className="text-xl font-bold">Organization Administrators</h3>
                            </div>
                            <p className="text-sm text-base-content/60 mt-1">
                                Assign an Admin to an active organization or remove its current Admin.
                            </p>
                        </div>
                        <div className="flex gap-2 text-sm">
                            <span className="badge badge-success badge-outline">{organizations.filter((org) => org.admin).length} assigned</span>
                            <span className="badge badge-warning badge-outline">{organizations.filter((org) => !org.admin).length} unassigned</span>
                        </div>
                    </div>

                    {adminSuccess && (
                        <div className="alert alert-success mb-4">
                            <CheckCircle size={18} />
                            <span>{adminSuccess}</span>
                            <button className="btn btn-ghost btn-sm" onClick={() => setAdminSuccess('')}>Dismiss</button>
                        </div>
                    )}

                    {organizationsLoading ? (
                        <div className="flex justify-center py-8">
                            <span className="loading loading-spinner loading-lg text-primary"></span>
                        </div>
                    ) : organizations.length === 0 ? (
                        <div className="text-center py-8 text-base-content/50">
                            <Building2 size={36} className="mx-auto mb-2" />
                            <p>No organizations available yet.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {organizations.map((org) => (
                                <div key={org._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-base-300 rounded-xl p-4 hover:border-primary/40 transition-colors">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="bg-primary/10 text-primary rounded-lg p-3 shrink-0">
                                            <Building2 size={22} />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-semibold truncate">{org.name}</p>
                                            {org.admin ? (
                                                <p className="text-sm text-base-content/60 truncate">
                                                    {org.admin.firstName} · {org.admin.emailId}
                                                </p>
                                            ) : (
                                                <p className="text-sm text-warning">No Admin assigned</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 sm:justify-end">
                                        <span className={`badge badge-outline ${org.status === 'active' ? 'badge-success' : 'badge-error'}`}>
                                            {org.status}
                                        </span>
                                        {org.admin ? (
                                            <>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline btn-primary"
                                                    onClick={() => handleOpenAdminModal(org, 'replace')}
                                                    disabled={org.status !== 'active' || removingAdminId === org._id}
                                                    title={org.status !== 'active' ? 'Activate organization first' : 'Replace current Admin'}
                                                >
                                                    <UserPlus size={15} />
                                                    Replace Admin
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline btn-error"
                                                    onClick={() => handleRemoveAdmin(org)}
                                                    disabled={removingAdminId === org._id}
                                                >
                                                    {removingAdminId === org._id ? (
                                                        <span className="loading loading-spinner loading-xs"></span>
                                                    ) : (
                                                        <UserMinus size={15} />
                                                    )}
                                                    {removingAdminId === org._id ? 'Removing...' : 'Remove Admin'}
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-primary"
                                                onClick={() => handleOpenAdminModal(org, 'assign')}
                                                disabled={org.status !== 'active'}
                                                title={org.status !== 'active' ? 'Activate organization first' : 'Assign Admin'}
                                            >
                                                <UserPlus size={15} />
                                                Assign Admin
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Organizations Section */}
                <div className="bg-base-100 rounded-box shadow mt-8 p-6">

                    <div className="flex justify-between items-center flex-wrap gap-3 mb-6">

                        <div>
                            <h3 className="text-xl font-bold">
                                Organizations
                            </h3>

                            <p className="text-sm text-base-content/60 mt-1">
                                Manage all organizations on FlowDesk.
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-3">

                            <button
                                className="btn btn-outline btn-primary"
                                onClick={() =>
                                    navigate('/super-admin/organizations')
                                }
                            >
                                View All Organizations
                                <ArrowRight size={17} />
                            </button>

                            <button
                                className="btn btn-primary"
                                onClick={() =>
                                    navigate('/super-admin/organizations/create')
                                }
                            >
                                Create Organization
                            </button>

                        </div>
                    </div>

                    {/* Recent Organizations */}
                    {organizationsLoading ? (
                        <div className="flex justify-center py-10">
                            <span className="loading loading-spinner loading-lg text-primary"></span>
                        </div>
                    ) : organizations.length === 0 ? (
                        <div className="text-center py-12 text-base-content/50">
                            <Building2
                                size={40}
                                className="mx-auto mb-3"
                            />
                            <p>No organizations available yet.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="table table-zebra">
                                <thead>
                                    <tr>
                                        <th>Organization</th>
                                        <th>Admin</th>
                                        <th>Status</th>
                                        <th>Created</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {organizations.slice(0, 3).map((org) => (
                                        <tr key={org._id}>
                                            <td>
                                                <div className="font-semibold">
                                                    {org.name}
                                                </div>
                                                <div className="text-xs text-base-content/50">
                                                    {org.description || 'No description'}
                                                </div>
                                            </td>

                                            <td>
                                                {org.admin ? (
                                                    <>
                                                        <div className="font-medium">
                                                            {org.admin.firstName}
                                                        </div>
                                                        <div className="text-xs text-base-content/50">
                                                            {org.admin.emailId}
                                                        </div>
                                                    </>
                                                ) : (
                                                    <span className="text-base-content/50">
                                                        Not Assigned
                                                    </span>
                                                )}
                                            </td>

                                            <td>
                                                <span
                                                    className={`badge ${
                                                        org.status === 'active'
                                                            ? 'badge-success'
                                                            : 'badge-error'
                                                    } badge-outline`}
                                                >
                                                    {org.status}
                                                </span>
                                            </td>

                                            <td>
                                                {new Date(
                                                    org.createdAt
                                                ).toLocaleDateString('en-IN')}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            {organizations.length > 3 && (
                                <div className="flex justify-end mt-4">
                                    <button
                                        className="btn btn-ghost btn-sm text-primary"
                                        onClick={() =>
                                            navigate('/super-admin/organizations')
                                        }
                                    >
                                        View all {organizations.length} organizations
                                        <ArrowRight size={16} />
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                </div>

                {/* Assign / Replace Organization Admin Modal */}
                {assignOrganization && (
                    <div className="modal modal-open">
                        <div className="modal-box max-w-xl">
                            <div className="flex items-center justify-between mb-5">
                                <div>
                                    <h3 className="text-xl font-bold">
                                        {adminModalMode === 'assign'
                                            ? 'Assign Organization Admin'
                                            : 'Replace Organization Admin'}
                                    </h3>
                                    <p className="text-sm text-base-content/60 mt-1">
                                        {adminModalMode === 'assign'
                                            ? `Select an eligible user for ${assignOrganization.name}.`
                                            : `Choose a new Admin for ${assignOrganization.name}. The current Admin will be replaced.`}
                                    </p>
                                </div>
                                <button type="button" className="btn btn-sm btn-circle btn-ghost" onClick={closeAssignModal} disabled={assigningAdmin}>
                                    <X size={19} />
                                </button>
                            </div>

                            <div className="bg-base-200 rounded-lg p-3 mb-4 text-sm text-base-content/70">
                                Only active users who are not assigned to another organization are listed.
                            </div>

                            {adminError && (
                                <div className="alert alert-error mb-4">
                                    <span>{adminError}</span>
                                </div>
                            )}

                            {loadingAdmins ? (
                                <div className="flex justify-center py-10">
                                    <span className="loading loading-spinner loading-lg text-primary"></span>
                                </div>
                            ) : eligibleAdmins.length === 0 ? (
                                <div className="text-center py-8">
                                    <Users size={38} className="mx-auto text-base-content/40 mb-3" />
                                    <p className="font-semibold">No eligible users found</p>
                                    <p className="text-sm text-base-content/60 mt-1">There are no active, unassigned users available.</p>
                                </div>
                            ) : (
                                <>
                                    <label className="input input-bordered w-full flex items-center gap-2 mb-3">
                                        <Search size={17} className="text-base-content/50" />
                                        <input
                                            type="text"
                                            className="grow"
                                            placeholder="Search by name or email..."
                                            value={adminSearch}
                                            onChange={(event) => setAdminSearch(event.target.value)}
                                            disabled={assigningAdmin}
                                        />
                                    </label>

                                    <div className="border border-base-300 rounded-lg max-h-64 overflow-y-auto">
                                        {filteredEligibleAdmins.length === 0 ? (
                                            <p className="text-sm text-center text-base-content/60 py-6">No users match your search.</p>
                                        ) : (
                                            filteredEligibleAdmins.map((admin) => (
                                                <button
                                                    type="button"
                                                    key={admin._id}
                                                    onClick={() => {
                                                        setSelectedAdminId(admin._id);
                                                        setAdminError('');
                                                    }}
                                                    disabled={assigningAdmin}
                                                    className={`w-full text-left flex items-center justify-between gap-3 p-3 border-b border-base-300 last:border-b-0 hover:bg-base-200 transition-colors ${selectedAdminId === admin._id ? 'bg-primary/10' : ''}`}
                                                >
                                                    <div className="min-w-0">
                                                        <p className="font-medium truncate">{admin.firstName} {admin.lastName || ''}</p>
                                                        <p className="text-sm text-base-content/60 truncate">{admin.emailId}</p>
                                                    </div>
                                                    <span className={`radio radio-primary radio-sm shrink-0 ${selectedAdminId === admin._id ? 'radio-checked' : ''}`}></span>
                                                </button>
                                            ))
                                        )}
                                    </div>
                                </>
                            )}

                            <div className="modal-action">
                                <button type="button" className="btn btn-ghost" onClick={closeAssignModal} disabled={assigningAdmin}>Cancel</button>
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={handleAssignAdmin}
                                    disabled={assigningAdmin || loadingAdmins || !selectedAdminId}
                                >
                                    {assigningAdmin ? (
                                        <>
                                            <span className="loading loading-spinner loading-sm"></span>
                                            {adminModalMode === 'assign' ? 'Assigning...' : 'Replacing...'}
                                        </>
                                    ) : (
                                        <>
                                            <UserPlus size={17} />
                                            {adminModalMode === 'assign' ? 'Assign Admin' : 'Replace Admin'}
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                        <div className="modal-backdrop">
                            <button type="button" onClick={closeAssignModal} disabled={assigningAdmin}>Close</button>
                        </div>
                    </div>
                )}

            </main>
        </div>
    );
}

export default SuperAdminDashboard;
