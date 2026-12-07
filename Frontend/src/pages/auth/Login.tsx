
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';

import {
    loginSchema,
    type LoginFormData
} from '../../schemas/authSchema';

import { loginUser } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';

function Login() {
    const [showPassword, setShowPassword] = useState(false);
    const [serverError, setServerError] = useState('');

    const navigate = useNavigate();
    const { refreshUser } = useAuth();

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
    });

    const onSubmit = async (data: LoginFormData) => {
        setServerError('');

        try {
            const response = await loginUser(data);

            // Update AuthContext with the logged-in user's details
            await refreshUser();

            const role = response.user?.role || response.role;

            switch (role) {
                case 'superAdmin':
                    navigate('/super-admin/dashboard', { replace: true });
                    break;

                case 'admin':
                    navigate('/admin/dashboard', { replace: true });
                    break;

                case 'manager':
                    navigate('/manager/dashboard', { replace: true });
                    break;

                case 'user':
                    navigate('/employee/dashboard', { replace: true });
                    break;

                default:
                    setServerError(
                        'Unable to sign in. Please try again later.'
                    );
            }

        } catch (error: unknown) {
            if (axios.isAxiosError(error)) {
                setServerError(
                    'Unable to sign in. Please check your credentials and try again.'
                );
            } else {
                setServerError(
                    'Something went wrong. Please try again later.'
                );
            }
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-base-200 p-4">

            <div className="card w-full max-w-md bg-base-100 shadow-xl">
                <div className="card-body">

                    <h1 className="text-3xl font-bold text-center text-primary">
                        FlowDesk
                    </h1>

                    <p className="text-center text-base-content/60 mb-4">
                        Welcome back! Please login to your account.
                    </p>

                    <form onSubmit={handleSubmit(onSubmit)} noValidate>

                        <fieldset className="fieldset">

                            <label className="label">
                                Email Address
                            </label>

                            <input
                                type="email"
                                className="input input-bordered w-full"
                                placeholder="john@gmail.com"
                                autoComplete="email"
                                {...register('email')}
                            />

                            {errors.email && (
                                <p className="text-error text-sm">
                                    {errors.email.message}
                                </p>
                            )}

                            <label className="label mt-3">
                                Password
                            </label>

                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    className="input input-bordered w-full pr-12"
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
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

                            <div className="text-right mt-2">
                                <Link
                                    to="/forgot-password"
                                    className="link link-primary text-sm"
                                >
                                    Forgot Password?
                                </Link>
                            </div>

                            {serverError && (
                                <p className="text-error text-sm mt-3">
                                    {serverError}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="btn btn-primary w-full mt-5"
                            >
                                {isSubmitting
                                    ? 'Logging in...'
                                    : 'Login'
                                }
                            </button>

                        </fieldset>
                    </form>

                    <p className="text-center mt-4 text-sm">
                        Don't have an account?{' '}
                        <Link
                            to="/register"
                            className="link link-primary"
                        >
                            Register
                        </Link>
                    </p>

                </div>
            </div>
        </div>
    );
}

export default Login;
