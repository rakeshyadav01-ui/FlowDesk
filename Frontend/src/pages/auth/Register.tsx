
import { useState } from 'react';
import { Eye, EyeOff, CheckCircle2, Circle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';

import {
    registerSchema,
    type RegisterFormData
} from '../../schemas/authSchema';

import { registerUser } from '../../services/authService';

function Register() {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [serverError, setServerError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    const {
        register,
        handleSubmit,
        control,
        formState: { errors, isSubmitting },
    } = useForm<RegisterFormData>({
        resolver: zodResolver(registerSchema),
        mode: 'onChange',
    });

    const password = useWatch({
        control,
        name: 'password',
        defaultValue: '',
    });

    // Password requirements
    const passwordRules = [
        {
            label: 'At least 8 characters',
            valid: password.length >= 8,
        },
        {
            label: 'One uppercase letter (A-Z)',
            valid: /[A-Z]/.test(password),
        },
        {
            label: 'One lowercase letter (a-z)',
            valid: /[a-z]/.test(password),
        },
        {
            label: 'One number (0-9)',
            valid: /[0-9]/.test(password),
        },
        {
            label: 'One special character (@, #, $)',
            valid: /[^A-Za-z0-9]/.test(password),
        },
    ];

    const hasInvalidPassword = passwordRules.some(
        (rule) => !rule.valid
    );

    // Register API
    const onSubmit = async (data: RegisterFormData) => {
        setServerError('');
        setSuccessMessage('');

        try {
            const response = await registerUser(data);

            setSuccessMessage(
                response.message || 'Registration successful!'
            );

        } catch (error: unknown) {
            if (axios.isAxiosError(error)) {
                const validationErrors = error.response?.data?.errors;

                if (
                    Array.isArray(validationErrors) &&
                    validationErrors.length > 0
                ) {
                    setServerError(
                        validationErrors
                            .map((err: { msg?: string; message?: string }) =>
                                err.msg || err.message || 'Invalid input'
                            )
                            .join(', ')
                    );
                } else {
                    setServerError(
                        error.response?.data?.message ||
                        'Registration failed. Please try again.'
                    );
                }
            } else {
                setServerError('Something went wrong.');
            }
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-base-200 p-4">

            <div className="card w-full max-w-md bg-base-100 shadow-xl">
                <div className="card-body">

                    {/* Heading */}
                    <h1 className="text-3xl font-bold text-center text-primary">
                        FlowDesk
                    </h1>

                    <p className="text-center text-base-content/60 mb-4">
                        Create your account to get started.
                    </p>

                    <form onSubmit={handleSubmit(onSubmit)} noValidate>

                        <fieldset className="fieldset">

                            {/* Full Name */}
                            <label className="label">
                                Full Name
                            </label>

                            <input
                                type="text"
                                className="input input-bordered w-full"
                                placeholder="John Doe"
                                autoComplete="name"
                                {...register('name')}
                            />

                            {errors.name && (
                                <p className="text-error text-sm">
                                    {errors.name.message}
                                </p>
                            )}

                            {/* Email */}
                            <label className="label mt-3">
                                Email Address
                            </label>

                            <input
                                type="email"
                                className="input input-bordered w-full"
                                placeholder="john@gmail.com"
                                autoComplete="off"
                                {...register('email')}
                            />

                            {errors.email && (
                                <p className="text-error text-sm">
                                    {errors.email.message}
                                </p>
                            )}

                            {/* Password */}
                            <label className="label mt-3">
                                Password
                            </label>

                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    className="input input-bordered w-full pr-12"
                                    placeholder="Create a password"
                                    autoComplete="new-password"
                                    {...register('password')}
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-primary"
                                    aria-label={
                                        showPassword
                                            ? 'Hide password'
                                            : 'Show password'
                                    }
                                >
                                    {showPassword
                                        ? <EyeOff size={20} />
                                        : <Eye size={20} />
                                    }
                                </button>
                            </div>

                            {errors.password && (
                                <p className="text-error text-sm">
                                    {errors.password.message}
                                </p>
                            )}

                            {/* Confirm Password */}
                            <label className="label mt-3">
                                Confirm Password
                            </label>

                            <div className="relative">
                                <input
                                    type={
                                        showConfirmPassword
                                            ? 'text'
                                            : 'password'
                                    }
                                    className="input input-bordered w-full pr-12"
                                    placeholder="Confirm your password"
                                    autoComplete="new-password"
                                    onPaste={(e) => e.preventDefault()}
                                    onDrop={(e) => e.preventDefault()}
                                    {...register('confirmPassword')}
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowConfirmPassword(
                                            !showConfirmPassword
                                        )
                                    }
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-primary"
                                    aria-label={
                                        showConfirmPassword
                                            ? 'Hide password'
                                            : 'Show password'
                                    }
                                >
                                    {showConfirmPassword
                                        ? <EyeOff size={20} />
                                        : <Eye size={20} />
                                    }
                                </button>
                            </div>

                            {errors.confirmPassword && (
                                <p className="text-error text-sm">
                                    {errors.confirmPassword.message}
                                </p>
                            )}

                            {/* Password Requirements */}
                            {password.length > 0 && hasInvalidPassword && (
                                <div className="mt-3 space-y-2">

                                    <p className="text-sm font-medium text-error">
                                        Please fix your password:
                                    </p>

                                    {passwordRules
                                        .filter((rule) => !rule.valid)
                                        .map((rule, index) => (
                                            <div
                                                key={index}
                                                className="flex items-center gap-2 text-xs text-error"
                                            >
                                                <Circle size={14} />
                                                <span>{rule.label}</span>
                                            </div>
                                        ))}

                                </div>
                            )}

                            {/* Server Error */}
                            {serverError && (
                                <p className="text-error text-sm mt-3">
                                    {serverError}
                                </p>
                            )}

                            {/* Success Message */}
                            {successMessage && (
                                <p className="text-success text-sm mt-3">
                                    {successMessage}
                                </p>
                            )}

                            {/* Register Button */}
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="btn btn-primary w-full mt-6"
                            >
                                {isSubmitting
                                    ? 'Creating Account...'
                                    : 'Create Account'
                                }
                            </button>

                        </fieldset>
                    </form>

                    {/* Login Link */}
                    <p className="text-center mt-4 text-sm">
                        Already have an account?{' '}
                        <Link
                            to="/login"
                            className="link link-primary"
                        >
                            Login
                        </Link>
                    </p>

                </div>
            </div>
        </div>
    );
}

export default Register;
