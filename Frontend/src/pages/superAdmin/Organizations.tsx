
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    Building2,
    Plus,
    RefreshCw,
    Users,
    CheckCircle2,
    XCircle,
    Pencil,
    X,
    Power,
} from 'lucide-react';

import {
    getOrganizations,
    updateOrganization,
    updateOrganizationStatus,
} from '../../services/organizationService';

interface Admin {
    _id: string;
    firstName: string;
    emailId: string;
}


interface Organization {
    _id: string;
    name: string;
    description?: string;
    email?: string;
    address?: string;
    admin: Admin | null;
    status: 'active' | 'inactive';
    createdAt: string;
}

interface OrganizationForm {
    name: string;
    description: string;
    email: string;
    address: string;
}

const initialForm: OrganizationForm = {
    name: '',
    description: '',
    email: '',
    address: '',
};

function Organizations() {
    const navigate = useNavigate();

    const [organizations, setOrganizations] = useState<Organization[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [pageSuccess, setPageSuccess] = useState('');

    const [selectedOrganization, setSelectedOrganization] =
        useState<Organization | null>(null);

    const [formData, setFormData] =
        useState<OrganizationForm>(initialForm);

    const [saving, setSaving] = useState(false);
    const [modalSuccess, setModalSuccess] = useState('');

    const [statusUpdatingId, setStatusUpdatingId] =
        useState<string | null>(null);

    // Fetch organizations
    const fetchOrganizations = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await getOrganizations();
            setOrganizations(response.organizations || []);
        } catch (err: any) {
            setError(
                err.response?.data?.message ||
                'Unable to load organizations.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrganizations();
    }, []);

    // Automatically remove success message after 2 seconds
    useEffect(() => {
        if (!pageSuccess) return;

        const timer = setTimeout(() => {
            setPageSuccess('');
        }, 2000);

        return () => clearTimeout(timer);
    }, [pageSuccess]);

    // Organization statistics
    const activeCount = organizations.filter(
        (org) => org.status === 'active'
    ).length;

    const inactiveCount = organizations.filter(
        (org) => org.status === 'inactive'
    ).length;

    const assignedCount = organizations.filter(
        (org) => org.admin !== null
    ).length;

    // Open edit modal
    const handleEdit = (org: Organization) => {
        setSelectedOrganization(org);

        setFormData({
            name: org.name,
            description: org.description || '',
            email: org.email || '',
            address: org.address || '',
        });

        setError('');
        setModalSuccess('');
    };

    // Handle form inputs
    const handleChange = (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    // Update organization details
    const handleUpdate = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (!selectedOrganization) return;

        if (formData.name.trim().length < 3) {
            setError(
                'Organization name must contain at least 3 characters.'
            );
            return;
        }

        if (
            formData.email.trim() &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())
        ) {
            setError('Please enter a valid email address.');
            return;
        }

        try {
            setSaving(true);
            setError('');
            setModalSuccess('');

            await updateOrganization(selectedOrganization._id, {
                name: formData.name.trim(),
                description: formData.description.trim(),
                email: formData.email.trim(),
                address: formData.address.trim(),
            });

            await fetchOrganizations();

            setModalSuccess('Organization updated successfully.');
        } catch (err: any) {
            setError(
                err.response?.data?.message ||
                'Unable to update organization.'
            );
        } finally {
            setSaving(false);
        }
    };

    // Activate or deactivate organization
    const handleStatusToggle = async (org: Organization) => {
        const newStatus =
            org.status === 'active' ? 'inactive' : 'active';

        const action =
            newStatus === 'active' ? 'activate' : 'deactivate';

        const confirmed = window.confirm(
            `Are you sure you want to ${action} "${org.name}"?`
        );

        if (!confirmed) return;

        try {
            setStatusUpdatingId(org._id);
            setError('');
            setPageSuccess('');

            await updateOrganizationStatus(org._id, newStatus);

            await fetchOrganizations();

            setPageSuccess(
                `Organization ${newStatus} successfully.`
            );
        } catch (err: any) {
            setError(
                err.response?.data?.message ||
                `Unable to ${action} organization.`
            );
        } finally {
            setStatusUpdatingId(null);
        }
    };

    // Close edit modal
    const closeModal = () => {
        if (saving) return;

        setSelectedOrganization(null);
        setFormData(initialForm);
        setError('');
        setModalSuccess('');
    };

    return (
        <div className="min-h-screen bg-base-200 p-5 md:p-8">

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">

                <div>
                    <div className="flex items-center gap-2 text-sm text-base-content/50 mb-2">
                        <button
                            onClick={() =>
                                navigate('/super-admin/dashboard')
                            }
                            className="hover:text-primary"
                        >
                            Dashboard
                        </button>

                        <span>/</span>
                        <span>Organizations</span>
                    </div>

                    <h1 className="text-3xl font-bold">
                        Organizations
                    </h1>

                    <p className="text-base-content/60 mt-1">
                        Manage and monitor all platform organizations.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        className="btn btn-outline"
                        onClick={fetchOrganizations}
                        disabled={loading}
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>

                    <button
                        className="btn btn-primary"
                        onClick={() =>
                            navigate('/super-admin/organizations/create')
                        }
                    >
                        <Plus size={18} />
                        Create Organization
                    </button>
                </div>
            </div>

            {/* Page Success */}
            {pageSuccess && (
                <div className="alert alert-success mb-6">
                    <CheckCircle2 size={20} />
                    <span>{pageSuccess}</span>
                </div>
            )}

            {/* Page Error */}
            {error && !selectedOrganization && (
                <div className="alert alert-error mb-6">
                    <span>{error}</span>

                    <button
                        className="btn btn-sm"
                        onClick={fetchOrganizations}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">

                <div className="card bg-base-100 shadow-sm border border-base-300">
                    <div className="card-body p-5">
                        <div className="flex justify-between items-center">
                            <p className="text-sm text-base-content/60">
                                Total Organizations
                            </p>
                            <Building2 className="text-primary" size={25} />
                        </div>

                        <h2 className="text-3xl font-bold">
                            {organizations.length}
                        </h2>
                    </div>
                </div>

                <div className="card bg-base-100 shadow-sm border border-base-300">
                    <div className="card-body p-5">
                        <div className="flex justify-between items-center">
                            <p className="text-sm text-base-content/60">
                                Active Organizations
                            </p>
                            <CheckCircle2 className="text-success" size={25} />
                        </div>

                        <h2 className="text-3xl font-bold text-success">
                            {activeCount}
                        </h2>
                    </div>
                </div>

                <div className="card bg-base-100 shadow-sm border border-base-300">
                    <div className="card-body p-5">
                        <div className="flex justify-between items-center">
                            <p className="text-sm text-base-content/60">
                                Inactive Organizations
                            </p>
                            <XCircle className="text-error" size={25} />
                        </div>

                        <h2 className="text-3xl font-bold text-error">
                            {inactiveCount}
                        </h2>
                    </div>
                </div>

                <div className="card bg-base-100 shadow-sm border border-base-300">
                    <div className="card-body p-5">
                        <div className="flex justify-between items-center">
                            <p className="text-sm text-base-content/60">
                                Admin Assigned
                            </p>
                            <Users className="text-info" size={25} />
                        </div>

                        <h2 className="text-3xl font-bold text-info">
                            {assignedCount}
                        </h2>
                    </div>
                </div>

            </div>

            {/* Organization Table */}
            <div className="card bg-base-100 shadow-sm border border-base-300">

                <div className="p-5 md:p-6 border-b border-base-300">
                    <h2 className="text-xl font-bold">
                        All Organizations
                    </h2>

                    <p className="text-sm text-base-content/60 mt-1">
                        A list of organizations registered on FlowDesk.
                    </p>
                </div>

                {loading ? (
                    <div className="flex justify-center items-center py-20">
                        <span className="loading loading-spinner loading-lg text-primary"></span>
                    </div>
                ) : organizations.length === 0 ? (
                    <div className="text-center py-20">
                        <Building2
                            size={45}
                            className="mx-auto text-base-content/30 mb-4"
                        />

                        <h3 className="font-semibold text-lg">
                            No organizations yet
                        </h3>

                        <p className="text-base-content/60 mb-5">
                            Create your first organization to get started.
                        </p>

                        <button
                            className="btn btn-primary"
                            onClick={() =>
                                navigate('/super-admin/organizations/create')
                            }
                        >
                            <Plus size={18} />
                            Create Organization
                        </button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="table table-zebra">
                            <thead>
                                <tr className="bg-base-200 text-base-content/70">
                                    <th>Organization</th>
                                    <th>Contact</th>
                                    <th>Admin</th>
                                    <th>Status</th>
                                    <th>Created Date</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {organizations.map((org) => (
                                    <tr key={org._id} className="hover">

                                        <td>
                                            <div className="font-semibold">
                                                {org.name}
                                            </div>

                                            <div className="text-xs text-base-content/50 mt-1">
                                                {org.description || 'No description'}
                                            </div>
                                        </td>

                                        <td>
                                            <div className="text-sm">
                                                {org.email || 'No email'}
                                            </div>

                                            <div className="text-xs text-base-content/50 mt-1">
                                                {org.address || 'No address'}
                                            </div>
                                        </td>

                                        <td>
                                            {org.admin ? (
                                                <>
                                                    <div className="font-medium">
                                                        {org.admin.firstName}
                                                    </div>

                                                    <div className="text-xs text-base-content/50 mt-1">
                                                        {org.admin.emailId}
                                                    </div>
                                                </>
                                            ) : (
                                                <span className="text-base-content/50 text-sm">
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
                                                {org.status === 'active'
                                                    ? 'Active'
                                                    : 'Inactive'}
                                            </span>
                                        </td>

                                        <td className="text-sm">
                                            {new Date(
                                                org.createdAt
                                            ).toLocaleDateString('en-IN', {
                                                day: '2-digit',
                                                month: 'short',
                                                year: 'numeric',
                                            })}
                                        </td>

                                        <td>
                                            <div className="flex items-center gap-2">

                                                {/* Edit Button */}
                                                <button
                                                    className="btn btn-sm btn-outline btn-primary"
                                                    onClick={() => handleEdit(org)}
                                                    disabled={statusUpdatingId === org._id}
                                                >
                                                    <Pencil size={15} />
                                                    Edit
                                                </button>

                                                {/* Activate / Deactivate Button */}
                                                <button
                                                    className={`btn btn-sm ${
                                                        org.status === 'active'
                                                            ? 'btn-outline btn-error'
                                                            : 'btn-outline btn-success'
                                                    }`}
                                                    onClick={() =>
                                                        handleStatusToggle(org)
                                                    }
                                                    disabled={
                                                        statusUpdatingId === org._id
                                                    }
                                                >
                                                    {statusUpdatingId === org._id ? (
                                                        <span className="loading loading-spinner loading-xs"></span>
                                                    ) : (
                                                        <Power size={15} />
                                                    )}

                                                    {org.status === 'active'
                                                        ? 'Deactivate'
                                                        : 'Activate'}
                                                </button>

                                            </div>
                                        </td>

                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {!loading && organizations.length > 0 && (
                    <div className="border-t border-base-300 px-5 py-4 text-sm text-base-content/60">
                        Showing {organizations.length} organizations
                    </div>
                )}
            </div>

            {/* Edit Organization Modal */}
            {selectedOrganization && (
                <div className="modal modal-open">
                    <div className="modal-box max-w-2xl">

                        {/* Modal Header */}
                        <div className="flex items-center justify-between mb-5">
                            <div>
                                <h3 className="text-xl font-bold">
                                    Edit Organization
                                </h3>

                                <p className="text-sm text-base-content/60 mt-1">
                                    Update organization information.
                                </p>
                            </div>

                            <button
                                className="btn btn-sm btn-circle btn-ghost"
                                onClick={closeModal}
                                disabled={saving}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Modal Success Message */}
                        {modalSuccess && (
                            <div className="alert alert-success mb-4">
                                <CheckCircle2 size={20} />
                                <span>{modalSuccess}</span>
                            </div>
                        )}

                        {/* Modal Error Message */}
                        {error && selectedOrganization && (
                            <div className="alert alert-error mb-4">
                                <span>{error}</span>
                            </div>
                        )}

                        {/* Edit Form */}
                        <form onSubmit={handleUpdate}>

                            <div className="space-y-4">

                                <div>
                                    <label className="label">
                                        Organization Name
                                    </label>

                                    <input
                                        type="text"
                                        name="name"
                                        className="input input-bordered w-full"
                                        value={formData.name}
                                        onChange={handleChange}
                                        minLength={3}
                                        maxLength={100}
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="label">
                                        Official Email
                                    </label>

                                    <input
                                        type="email"
                                        name="email"
                                        className="input input-bordered w-full"
                                        value={formData.email}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div>
                                    <label className="label">
                                        Address
                                    </label>

                                    <input
                                        type="text"
                                        name="address"
                                        className="input input-bordered w-full"
                                        value={formData.address}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div>
                                    <label className="label">
                                        Description
                                    </label>

                                    <textarea
                                        name="description"
                                        className="textarea textarea-bordered w-full"
                                        rows={3}
                                        maxLength={500}
                                        value={formData.description}
                                        onChange={handleChange}
                                    />
                                </div>

                            </div>

                            {/* Modal Actions */}
                            <div className="modal-action">

                                <button
                                    type="button"
                                    className="btn btn-ghost"
                                    onClick={closeModal}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={saving}
                                >
                                    {saving ? (
                                        <>
                                            <span className="loading loading-spinner loading-sm"></span>
                                            Saving...
                                        </>
                                    ) : (
                                        'Save Changes'
                                    )}
                                </button>

                            </div>

                        </form>
                    </div>

                    <div className="modal-backdrop">
                        <button
                            type="button"
                            onClick={closeModal}
                            disabled={saving}
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}

            {/* Back Button */}
            <button
                className="btn btn-ghost mt-6"
                onClick={() => navigate('/super-admin/dashboard')}
            >
                <ArrowLeft size={17} />
                Back to Dashboard
            </button>

        </div>
    );
}

export default Organizations;


