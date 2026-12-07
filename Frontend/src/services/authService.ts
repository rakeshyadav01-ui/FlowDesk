
import api from './api';
import type { LoginFormData, RegisterFormData } from '../schemas/authSchema';

export const registerUser = async (data: RegisterFormData) => {
    const response = await api.post('/user/register', {
        firstName: data.name,
        emailId: data.email,
        password: data.password,
    });

    return response.data;
};

export const loginUser = async (data: LoginFormData) => {
    const response = await api.post('/user/login', {
        emailId: data.email,
        password: data.password,
    });

    return response.data;
};


export const forgotPassword = async (email: string) => {
    const response = await api.post('/user/forgot-password', {
        emailId: email,
    });

    return response.data;
};

export const verifyResetOTP = async (email: string, otp: string) => {
    const response = await api.post('/user/verify-otp', {
        emailId: email,
        otp,
    });

    return response.data;
};

export const resetPassword = async (
    resetToken: string,
    newPassword: string
) => {
    const response = await api.post('/user/reset-password', {
        resetToken,
        newPassword,
    });

    return response.data;
};
