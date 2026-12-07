
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

import {
    forgotPassword,
    verifyResetOTP,
    resetPassword,
} from '../../services/authService';

type ResetStep = 'email' | 'otp' | 'password';

function ForgotPassword() {
    const [step, setStep] = useState<ResetStep>('email');

    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [resetToken, setResetToken] = useState('');

    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [serverError, setServerError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    const getErrorMessage = (error: unknown) => {
        if (axios.isAxiosError(error)) {
            return error.response?.data?.message ||
                'Something went wrong. Please try again.';
        }

        return 'Something went wrong. Please try again.';
    };

    // Step 1: Send OTP
    const handleSendOTP = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setServerError('');
        setSuccessMessage('');

        if (!email.trim()) {
            setServerError('Please enter your email address.');
            return;
        }

        setLoading(true);

        try {
            const response = await forgotPassword(email.trim());

            setSuccessMessage(
                response.message || 'If the account exists, an OTP has been sent.'
            );

            setStep('otp');
        } catch (error: unknown) {
            setServerError(getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    };

    // Step 2: Verify OTP
    const handleVerifyOTP = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setServerError('');
        setSuccessMessage('');

        if (!/^\d{6}$/.test(otp)) {
            setServerError('Please enter a valid 6-digit OTP.');
            return;
        }

        setLoading(true);

        try {
            const response = await verifyResetOTP(email.trim(), otp);

            setResetToken(response.resetToken);
            setSuccessMessage('OTP verified successfully.');
            setStep('password');
        } catch (error: unknown) {
            setServerError(getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    };

    // Step 3: Reset password
    const handleResetPassword = async (
        e: React.FormEvent<HTMLFormElement>
    ) => {
        e.preventDefault();
        setServerError('');
        setSuccessMessage('');

        if (newPassword !== confirmPassword) {
            setServerError('Passwords do not match.');
            return;
        }

        if (
            newPassword.length < 8 ||
            !/[A-Z]/.test(newPassword) ||
            !/[a-z]/.test(newPassword) ||
            !/[0-9]/.test(newPassword) ||
            !/[^A-Za-z0-9]/.test(newPassword)
        ) {
            setServerError(
                'Password must contain at least 8 characters, uppercase, lowercase, number and special character.'
            );
            return;
        }

        setLoading(true);

        try {
            const response = await resetPassword(
                resetToken,
                newPassword
            );

            setSuccessMessage(
                response.message || 'Password reset successfully.'
            );

            setTimeout(() => {
                navigate('/login', { replace: true });
            }, 1500);
        } catch (error: unknown) {
            setServerError(getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-base-200 p-4">
            <div className="card w-full max-w-md bg-base-100 shadow-xl">
                <div className="card-body">

                    <h1 className="text-3xl font-bold text-center text-primary">
                        FlowDesk
                    </h1>

                    <h2 className="text-xl font-semibold text-center mt-3">
                        {step === 'email' && 'Forgot Password?'}
                        {step === 'otp' && 'Verify OTP'}
                        {step === 'password' && 'Create New Password'}
                    </h2>

                    <p className="text-center text-base-content/60 text-sm mb-4">
                        {step === 'email' &&
                            'Enter your registered email to receive a password reset OTP.'}

                        {step === 'otp' &&
                            `Enter the 6-digit OTP sent to ${email}.`}

                        {step === 'password' &&
                            'Create a new password for your account.'}
                    </p>

                    {step === 'email' && (
                        <form onSubmit={handleSendOTP}>
                            <label className="label">
                                Email Address
                            </label>

                            <input
                                type="email"
                                className="input input-bordered w-full"
                                placeholder="Enter your registered email"
                                autoComplete="off"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />

                            <button
                                type="submit"
                                disabled={loading}
                                className="btn btn-primary w-full mt-5"
                            >
                                {loading ? 'Sending OTP...' : 'Send OTP'}
                            </button>
                        </form>
                    )}

                    {step === 'otp' && (
                        <form onSubmit={handleVerifyOTP}>
                            <label className="label">
                                Enter OTP
                            </label>

                            <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                autoComplete="one-time-code"
                                className="input input-bordered w-full text-center tracking-widest text-lg"
                                placeholder="000000"
                                value={otp}
                                onChange={(e) =>
                                    setOtp(e.target.value.replace(/\D/g, ''))
                                }
                                required
                            />

                            <button
                                type="submit"
                                disabled={loading}
                                className="btn btn-primary w-full mt-5"
                            >
                                {loading ? 'Verifying...' : 'Verify OTP'}
                            </button>

                            <button
                                type="button"
                                className="btn btn-ghost w-full mt-2"
                                onClick={() => {
                                    setStep('email');
                                    setOtp('');
                                    setServerError('');
                                    setSuccessMessage('');
                                }}
                            >
                                Change Email
                            </button>
                        </form>
                    )}

                    {step === 'password' && (
                        <form onSubmit={handleResetPassword}>
                            <label className="label">
                                New Password
                            </label>

                            <input
                                type="password"
                                className="input input-bordered w-full"
                                placeholder="Enter new password"
                                autoComplete="new-password"
                                value={newPassword}
                                onChange={(e) =>
                                    setNewPassword(e.target.value)
                                }
                                required
                            />

                            <label className="label mt-3">
                                Confirm New Password
                            </label>

                            <input
                                type="password"
                                className="input input-bordered w-full"
                                placeholder="Confirm new password"
                                autoComplete="new-password"
                                value={confirmPassword}
                                onChange={(e) =>
                                    setConfirmPassword(e.target.value)
                                }
                                required
                            />

                            <button
                                type="submit"
                                disabled={loading}
                                className="btn btn-primary w-full mt-5"
                            >
                                {loading ? 'Updating Password...' : 'Reset Password'}
                            </button>
                        </form>
                    )}

                    {serverError && (
                        <p className="text-error text-sm mt-3">
                            {serverError}
                        </p>
                    )}

                    {successMessage && (
                        <p className="text-success text-sm mt-3">
                            {successMessage}
                        </p>
                    )}

                    <p className="text-center mt-5 text-sm">
                        Remember your password?{' '}
                        <Link to="/login" className="link link-primary">
                            Back to Login
                        </Link>
                    </p>

                </div>
            </div>
        </div>
    );
}

export default ForgotPassword;
