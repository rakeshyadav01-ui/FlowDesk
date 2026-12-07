
import api from './api';

// Get tasks assigned to the logged-in employee
export const getEmployeeTasks = async () => {
    const response = await api.get('/employee/tasks');
    return response.data;
};

// Update the status of an assigned task
export const updateEmployeeTaskStatus = async (
    taskId: string,
    status: 'pending' | 'in-progress' | 'completed'
) => {
    const response = await api.patch(
        `/employee/tasks/${taskId}/status`,
        { status }
    );

    return response.data;
};
