
import api from './api';

export type LeaveStatus =
    | 'pending'
    | 'approved'
    | 'rejected'
    | 'cancelled';

export interface LeaveEmployee {
    _id: string;
    firstName: string;
    lastName?: string;
    emailId: string;
}

export interface LeaveRequest {
    _id: string;
    employee: LeaveEmployee;
    leaveType: string;
    startDate: string;
    endDate: string;
    reason: string;
    status: LeaveStatus;
    reviewReason?: string | null;
    reviewedAt?: string | null;
    createdAt: string;
}

export interface LeavePagination {
    currentPage: number;
    limit: number;
    totalLeaves: number;
    totalPages: number;
}

export interface TeamLeavesResponse {
    message: string;
    pagination: LeavePagination;
    leaves: LeaveRequest[];
}

// Get manager's department leave requests
export const getTeamLeaves = async (
    page = 1,
    limit = 10,
    status?: LeaveStatus
): Promise<TeamLeavesResponse> => {
    const response = await api.get('/leave/team', {
        params: { page, limit, ...(status ? { status } : {}) },
    });

    return response.data;
};

// Approve or reject a leave request
export const reviewLeave = async (
    leaveId: string,
    status: 'approved' | 'rejected',
    reviewReason?: string
) => {
    const response = await api.patch(`/leave/${leaveId}/review`, {
        status,
        ...(reviewReason ? { reviewReason } : {}),
    });

    return response.data;
};
