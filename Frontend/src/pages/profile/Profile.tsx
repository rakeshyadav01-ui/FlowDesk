
import { useRef, useState, type FormEvent, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

import {
    updateProfile,
    updateEmail,
    uploadProfilePhoto,
    changePassword,
} from '../../services/profileService';

function Profile() {
    const { user, refreshUser, clearUser } = useAuth();
    const navigate = useNavigate();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [firstName, setFirstName] = useState(user?.firstName || '');
    const [lastName, setLastName] = useState(user?.lastName || '');
    const [newEmail, setNewEmail] = useState('');
    const [emailPassword, setEmailPassword] = useState('');
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');

    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    if (!user) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <p className="text-gray-500">Loading profile...</p>
            </div>
        );
    }

    const getErrorMessage = (err: unknown) => {
        if (
            typeof err === 'object' &&
            err !== null &&
            'response' in err
        ) {
            const response = (
                err as {
                    response?: {
                        data?: { message?: string };
                    };
                }
            ).response;

            return response?.data?.message || 'Something went wrong';
        }

        return 'Something went wrong. Please try again.';
    };

    const handleProfileUpdate = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setMessage('');
        setError('');
        setLoading(true);

        try {
            await updateProfile({
                firstName,
                lastName,
            });

            await refreshUser();

            setMessage('Profile updated successfully');
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const handlePhotoChange = async (
        e: ChangeEvent<HTMLInputElement>
    ) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setError('Please select a valid image');
            e.target.value = '';
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError('Image size must be less than 5 MB');
            e.target.value = '';
            return;
        }

        setMessage('');
        setError('');
        setUploading(true);

        try {
            await uploadProfilePhoto(file);
            await refreshUser();

            setMessage('Profile photo updated successfully');
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setUploading(false);
            e.target.value = '';
        }
    };

    const handleEmailUpdate = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setMessage('');
        setError('');
        setLoading(true);

        try {
            await updateEmail({
                newEmail,
                password: emailPassword,
            });

            await refreshUser();

            setNewEmail('');
            setEmailPassword('');
            setMessage('Email updated successfully');
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordChange = async (
        e: FormEvent<HTMLFormElement>
    ) => {
        e.preventDefault();
        setMessage('');
        setError('');

        if (currentPassword === newPassword) {
            setError('New password must be different from current password');
            return;
        }

        setLoading(true);

        try {
            await changePassword({
                currentPassword,
                newPassword,
            });

            clearUser();
            navigate('/login', { replace: true });
        } catch (err) {
            setError(getErrorMessage(err));
            setLoading(false);
        }
    };

    const roleNames: Record<string, string> = {
        superAdmin: 'Super Admin',
        admin: 'Organization Admin',
        manager: 'Manager',
        user: 'Employee',
    };

    return (
        <div className="min-h-screen bg-gray-100 px-4 py-8 md:px-8">

            {/* Header */}
            <div className="mx-auto mb-8 max-w-5xl">
                <button
                    onClick={() => navigate(-1)}
                    className="mb-4 text-sm font-medium text-blue-600 hover:text-blue-800"
                >
                    ← Back
                </button>

                <h1 className="text-3xl font-bold text-gray-800">
                    My Profile
                </h1>

                <p className="mt-2 text-gray-500">
                    Manage your personal information and account security.
                </p>
            </div>

            <div className="mx-auto max-w-5xl space-y-6">

                {/* Messages */}
                {message && (
                    <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {/* Profile Overview */}
                <div className="rounded-2xl bg-white p-6 shadow-sm md:p-8">
                    <div className="flex flex-col items-center gap-5 sm:flex-row">

                        <div className="relative">
                            {user.profilePhoto ? (
                                <img
                                    src={user.profilePhoto}
                                    alt="Profile"
                                    className="h-28 w-28 rounded-full border-4 border-gray-100 object-cover"
                                />
                            ) : (
                                <div className="flex h-28 w-28 items-center justify-center rounded-full bg-blue-100 text-4xl font-bold text-blue-700">
                                    {user.firstName.charAt(0).toUpperCase()}
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={uploading}
                                className="absolute bottom-0 right-0 rounded-full bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                                {uploading ? 'Uploading...' : 'Edit'}
                            </button>

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handlePhotoChange}
                            />
                        </div>

                        <div className="text-center sm:text-left">
                            <h2 className="text-2xl font-bold text-gray-800">
                                {user.firstName} {user.lastName || ''}
                            </h2>

                            <p className="mt-1 text-gray-500">
                                {user.emailId}
                            </p>

                            <span className="mt-3 inline-block rounded-full bg-blue-100 px-4 py-1 text-sm font-medium text-blue-700">
                                {roleNames[user.role] || user.role}
                            </span>

                            <p className="mt-2 text-xs text-gray-400">
                                Maximum photo size: 5 MB
                            </p>
                        </div>
                    </div>
                </div>

                {/* Personal Information */}
                <div className="rounded-2xl bg-white p-6 shadow-sm md:p-8">
                    <h2 className="mb-6 text-xl font-bold text-gray-800">
                        Personal Information
                    </h2>

                    <form
                        onSubmit={handleProfileUpdate}
                        className="space-y-5"
                    >
                        <div className="grid gap-5 md:grid-cols-2">

                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    First Name
                                </label>

                                <input
                                    type="text"
                                    value={firstName}
                                    onChange={(e) => setFirstName(e.target.value)}
                                    required
                                    minLength={3}
                                    maxLength={20}
                                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Last Name
                                </label>

                                <input
                                    type="text"
                                    value={lastName}
                                    onChange={(e) => setLastName(e.target.value)}
                                    maxLength={20}
                                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Email Address
                                </label>

                                <input
                                    type="email"
                                    value={user.emailId}
                                    disabled
                                    className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-100 px-4 py-3 text-gray-500"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Account Role
                                </label>

                                <input
                                    type="text"
                                    value={roleNames[user.role] || user.role}
                                    disabled
                                    className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-100 px-4 py-3 text-gray-500"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {loading ? 'Saving...' : 'Save Changes'}
                        </button>
                    </form>
                </div>

                {/* Update Email */}
                <div className="rounded-2xl bg-white p-6 shadow-sm md:p-8">
                    <h2 className="mb-2 text-xl font-bold text-gray-800">
                        Change Email Address
                    </h2>

                    <p className="mb-6 text-sm text-gray-500">
                        Confirm your current password before changing your email.
                    </p>

                    <form
                        onSubmit={handleEmailUpdate}
                        className="max-w-xl space-y-5"
                    >
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                New Email Address
                            </label>

                            <input
                                type="email"
                                value={newEmail}
                                onChange={(e) => setNewEmail(e.target.value)}
                                required
                                placeholder="Enter new email"
                                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Current Password
                            </label>

                            <input
                                type="password"
                                value={emailPassword}
                                onChange={(e) => setEmailPassword(e.target.value)}
                                required
                                placeholder="Enter current password"
                                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {loading ? 'Updating...' : 'Update Email'}
                        </button>
                    </form>
                </div>

                {/* Change Password */}
                <div className="rounded-2xl bg-white p-6 shadow-sm md:p-8">
                    <h2 className="mb-2 text-xl font-bold text-gray-800">
                        Change Password
                    </h2>

                    <p className="mb-6 text-sm text-gray-500">
                        Choose a strong password to keep your account secure.
                        You will need to log in again after changing it.
                    </p>

                    <form
                        onSubmit={handlePasswordChange}
                        className="max-w-xl space-y-5"
                    >
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Current Password
                            </label>

                            <input
                                type="password"
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                required
                                placeholder="Enter current password"
                                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                New Password
                            </label>

                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                required
                                minLength={8}
                                placeholder="Enter new password"
                                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="rounded-lg bg-red-600 px-6 py-3 font-medium text-white hover:bg-red-700 disabled:opacity-50"
                        >
                            {loading ? 'Updating...' : 'Change Password'}
                        </button>
                    </form>
                </div>

            </div>
        </div>
    );
}

export default Profile;
