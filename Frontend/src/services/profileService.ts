
import api from './api';

export interface UserProfile {
    _id: string;
    firstName: string;
    lastName?: string;
    emailId: string;
    role: string;
    profilePhoto: string | null;
}

// Get logged-in user's profile
export const getCurrentUser = async (): Promise<UserProfile> => {
    const response = await api.get('/user/check');
    return response.data.user;
};

// Update first name and last name
export const updateProfile = async (profileData: {
    firstName: string;
    lastName?: string;
}) => {
    const response = await api.patch('/profile', profileData);
    return response.data;
};

// Update email
export const updateEmail = async (emailData: {
    newEmail: string;
    password: string;
}) => {
    const response = await api.patch('/user/update-email', emailData);
    return response.data;
};

// Upload profile photo
export const uploadProfilePhoto = async (file: File) => {
    const formData = new FormData();
    formData.append('profilePhoto', file);

    const response = await api.patch('/profile/photo', formData);
    return response.data;
};

// Change password
export const changePassword = async (passwordData: {
    currentPassword: string;
    newPassword: string;
}) => {
    const response = await api.patch(
        '/profile/change-password',
        passwordData
    );
    return response.data;
};
