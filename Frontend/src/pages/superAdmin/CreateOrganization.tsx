
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';

import {
    organizationSchema,
    type OrganizationFormData,
} from '../../schemas/organizationSchema';

import { createOrganization } from '../../services/organizationService';

function CreateOrganization() {
    const navigate = useNavigate();

    const [serverError, setServerError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<OrganizationFormData>({
        resolver: zodResolver(organizationSchema),
        defaultValues: {
            name: '',
            description: '',
            email: '',
            address: '',
        },
    });

    const onSubmit = async (data: OrganizationFormData) => {
        setServerError('');
        setSuccessMessage('');

        try {
            await createOrganization({
                name: data.name,
                description: data.description || '',
                email: data.email || '',
                address: data.address || '',
            });

            setSuccessMessage('Organization created successfully!');
            reset();

        } catch (error: unknown) {
            if (axios.isAxiosError(error)) {
                setServerError(
                    error.response?.data?.message ||
                    'Unable to create organization.'
                );
            } else {
                setServerError('Something went wrong. Please try again.');
            }
        }
    };

    return (
        <div className="min-h-screen bg-base-200 p-6">

            <div className="max-w-2xl mx-auto">

                <div className="mb-6">
                    <button
                        type="button"
                        className="btn btn-ghost mb-3"
                        onClick={() => navigate('/super-admin/dashboard')}
                    >
                        ← Back to Dashboard
                    </button>

                    <h1 className="text-3xl font-bold">
                        Create Organization
                    </h1>

                    <p className="text-base-content/60 mt-2">
                        Add a new organization to FlowDesk.
                    </p>
                </div>

                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body">

                        <form
                            onSubmit={handleSubmit(onSubmit)}
                            noValidate
                        >

                            {/* Organization Name */}
                            <fieldset className="fieldset mb-4">
                                <label className="label">
                                    Organization Name *
                                </label>

                                <input
                                    type="text"
                                    placeholder="Enter organization name"
                                    className="input input-bordered w-full"
                                    {...register('name')}
                                />

                                {errors.name && (
                                    <p className="text-error text-sm">
                                        {errors.name.message}
                                    </p>
                                )}
                            </fieldset>

                            {/* Description */}
                            <fieldset className="fieldset mb-4">
                                <label className="label">
                                    Description
                                </label>

                                <textarea
                                    placeholder="Enter organization description"
                                    className="textarea textarea-bordered w-full"
                                    rows={4}
                                    {...register('description')}
                                />

                                {errors.description && (
                                    <p className="text-error text-sm">
                                        {errors.description.message}
                                    </p>
                                )}
                            </fieldset>

                            {/* Email */}
                            <fieldset className="fieldset mb-4">
                                <label className="label">
                                    Organization Email
                                </label>

                                <input
                                    type="email"
                                    placeholder="organization@example.com"
                                    className="input input-bordered w-full"
                                    {...register('email')}
                                />

                                {errors.email && (
                                    <p className="text-error text-sm">
                                        {errors.email.message}
                                    </p>
                                )}
                            </fieldset>

                            {/* Address */}
                            <fieldset className="fieldset mb-4">
                                <label className="label">
                                    Address
                                </label>

                                <textarea
                                    placeholder="Enter organization address"
                                    className="textarea textarea-bordered w-full"
                                    rows={3}
                                    {...register('address')}
                                />

                                {errors.address && (
                                    <p className="text-error text-sm">
                                        {errors.address.message}
                                    </p>
                                )}
                            </fieldset>

                            {/* Server Error */}
                            {serverError && (
                                <div className="alert alert-error mb-4">
                                    {serverError}
                                </div>
                            )}

                            {/* Success Message */}
                            {successMessage && (
                                <div className="alert alert-success mb-4">
                                    {successMessage}
                                </div>
                            )}

                            {/* Buttons */}
                            <div className="flex gap-3 justify-end mt-5">

                                <button
                                    type="button"
                                    className="btn btn-ghost"
                                    onClick={() => navigate('/super-admin/dashboard')}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting
                                        ? 'Creating...'
                                        : 'Create Organization'}
                                </button>

                            </div>

                        </form>

                    </div>
                </div>

            </div>
        </div>
    );
}

export default CreateOrganization;
