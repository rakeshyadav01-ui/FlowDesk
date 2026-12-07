
import api from './api';

// Get logged-in Admin's organization
export const getMyOrganization = async () => {
    const response = await api.get('/organization-admin/my-organization');
    return response.data;
};

// Get all employees
export const getOrganizationEmployees = async () => {
    const response = await api.get('/organization-admin/employees');
    return response.data;
};

// Register a new employee
export const registerEmployee = async (data: {
    firstName: string;
    lastName?: string;
    emailId: string;
    password: string;
}) => {
    const response = await api.post(
        '/organization-admin/register-employee',
        data
    );
    return response.data;
};

// Update employee details
export const updateEmployee = async (
    id: string,
    data: Record<string, unknown>
) => {
    const response = await api.patch(
        `/organization-admin/employees/${id}`,
        data
    );
    return response.data;
};

// Delete employee
export const deleteEmployee = async (id: string) => {
    const response = await api.delete(
        `/organization-admin/employees/${id}`
    );
    return response.data;
};

// Get all managers
export const getOrganizationManagers = async () => {
    const response = await api.get('/organization-admin/managers');
    return response.data;
};

// Assign an employee as Manager and assign a department
export const assignManager = async (
    userId: string,
    departmentId: string
) => {
    const response = await api.patch(
        '/organization-admin/assign-manager',
        { userId, departmentId }
    );
    return response.data;
};

// Get all departments
export const getDepartments = async () => {
    const response = await api.get('/organization-admin/departments');
    return response.data;
};

// Create a department
export const createDepartment = async (data: {
    name: string;
    description?: string;
}) => {
    const response = await api.post(
        '/organization-admin/departments',
        data
    );
    return response.data;
};

// Update Manager details
export const updateManager = async (
    id: string,
    data: Record<string, unknown>
) => {
    const response = await api.patch(
        `/organization-admin/managers/${id}`,
        data
    );
    return response.data;
};

// Remove Manager
export const removeManager = async (id: string) => {
    const response = await api.delete(
        `/organization-admin/managers/${id}`
    );
    return response.data;
};

// Activate or deactivate a member
export const updateMemberStatus = async (
    id: string,
    isActive: boolean
) => {
    const response = await api.patch(
        `/organization-admin/members/${id}/status`,
        { isActive }
    );
    return response.data;
};

// Get all organization tasks
export const getOrganizationTasks = async () => {
    const response = await api.get('/organization-admin/tasks');
    return response.data;
};

// Get task summary
export const getOrganizationTaskSummary = async () => {
    const response = await api.get('/organization-admin/task-summary');
    return response.data;
};

// Get overdue tasks
export const getOrganizationOverdueTasks = async () => {
    const response = await api.get('/organization-admin/overdue-tasks');
    return response.data;
};

// Assign an existing employee to the organization
export const assignExistingEmployee = async (emailId: string) => {
    const response = await api.post(
        '/organization-admin/assign-existing-employee',
        { emailId }
    );

    return response.data;
};
