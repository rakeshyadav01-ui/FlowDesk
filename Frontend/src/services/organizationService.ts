
import api from './api';

export interface CreateOrganizationData {
    name: string;
    description?: string;
    email?: string;
    address?: string;
}

export const createOrganization = async (
    data: CreateOrganizationData
) => {
    const response = await api.post('/organization', data);
    return response.data;
};

export const getOrganizations = async () => {
    const response = await api.get('/organization');
    return response.data;
};

export const updateOrganization = async (
    id: string,
    data: {
        name: string;
        description?: string;
        email?: string;
        address?: string;
    }
) => {
    const response = await api.patch(`/organization/${id}`, data);
    return response.data;
};

export const updateOrganizationStatus = async (
    id: string,
    status: 'active' | 'inactive'
) => {
    const response = await api.patch(`/organization/${id}/status`, {
        status,
    });

    return response.data;
};

export const getEligibleAdmins = async () => {
    const response = await api.get('/organization/eligible-admins');
    return response.data;
};

export const assignOrganizationAdmin = async (
    organizationId: string,
    userId: string
) => {
    const response = await api.post(
        `/organization/${organizationId}/assign-admin`,
        { userId }
    );

    return response.data;
};

export const replaceOrganizationAdmin = async (
    organizationId: string,
    userId: string
) => {
    const response = await api.post(
        `/organization/${organizationId}/replace-admin`,
        { userId }
    );

    return response.data;
};

export const removeOrganizationAdmin = async (
    organizationId: string
) => {
    const response = await api.delete(
        `/organization/${organizationId}/remove-admin`
    );

    return response.data;
};
