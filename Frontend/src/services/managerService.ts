
import api from './api';

// Get Manager's organization
export const getManagerOrganization = async () => {
    const response = await api.get('/manager/my-organization');
    return response.data;
};

// Get Manager's team members
export const getTeamMembers = async () => {
    const response = await api.get('/manager/team-members');
    return response.data;
};

// Get Manager dashboard statistics
export const getManagerDashboard = async () => {
    const response = await api.get('/manager/dashboard');
    return response.data;
};

// Get all tasks assigned by the Manager
export const getManagerTasks = async () => {
    const response = await api.get('/manager/tasks');
    return response.data;
};

// Create a new task
export const createTask = async (taskData: Record<string, unknown>) => {
    const response = await api.post('/manager/tasks', taskData);
    return response.data;
};

// Update an existing task
export const updateTask = async (
    taskId: string,
    taskData: Record<string, unknown>
) => {
    const response = await api.patch(`/manager/tasks/${taskId}`, taskData);
    return response.data;
};

// Delete a task
export const deleteTask = async (taskId: string) => {
    const response = await api.delete(`/manager/tasks/${taskId}`);
    return response.data;
};

// Get overdue tasks
export const getManagerOverdueTasks = async () => {
    const response = await api.get('/manager/overdue-tasks');
    return response.data;
};

// Get department leave requests
export const getTeamLeaves = async (params?: {
    page?: number;
    limit?: number;
    status?: string;
}) => {
    const response = await api.get('/leave/team', { params });
    return response.data;
};

// Approve or reject a leave request
export const reviewLeave = async (
    leaveId: string,
    data: {
        status: 'approved' | 'rejected';
        reviewReason?: string;
    }
) => {
    const response = await api.patch(`/leave/${leaveId}/review`, data);
    return response.data;
};

// Get other managers in the same organization
export const getOrganizationManagers = async () => {
  const response = await api.get('/manager/other-managers');
  return response.data;
};
