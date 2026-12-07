const mongoose = require('mongoose');
const Leave = require('../modules/leave');
const Department = require('../modules/department');
const User = require('../modules/user');

const applyLeave = async (req, res) => {
    try {
        const employeeId = req.result._id;
        const organizationId = req.result.organization;
        const departmentId = req.result.department;

        const { leaveType, startDate, endDate, reason } = req.body;

        // 1. Validate required fields
        if (!leaveType || !startDate || !endDate || !reason) {
            return res.status(400).json({
                message: 'Leave type, start date, end date and reason are required'
            });
        }

        // 2. Validate leave type
        if (
            typeof leaveType !== 'string' ||
            leaveType.trim().length < 2 ||
            leaveType.trim().length > 50
        ) {
            return res.status(400).json({
                message: 'Leave type must be between 2 and 50 characters'
            });
        }

        // 3. Validate reason
        if (
            typeof reason !== 'string' ||
            !reason.trim() ||
            reason.trim().length > 500
        ) {
            return res.status(400).json({
                message: 'Reason must be between 1 and 500 characters'
            });
        }

        // 4. Validate dates
        const leaveStartDate = new Date(startDate);
        const leaveEndDate = new Date(endDate);

        if (
            Number.isNaN(leaveStartDate.getTime()) ||
            Number.isNaN(leaveEndDate.getTime())
        ) {
            return res.status(400).json({
                message: 'Invalid leave dates'
            });
        }

        if (leaveEndDate < leaveStartDate) {
            return res.status(400).json({
                message: 'End date cannot be before start date'
            });
        }

        // 5. Find employee's department
        if (!departmentId) {
            return res.status(400).json({
                message: 'You are not assigned to any department'
            });
        }

        const department = await Department.findOne({
            _id: departmentId,
            organization: organizationId,
            status: 'active'
        });

        if (!department) {
            return res.status(404).json({
                message: 'Active department not found'
            });
        }

        // 6. Find department manager
        if (!department.manager) {
            return res.status(400).json({
                message: 'No manager is assigned to your department'
            });
        }

        const manager = await User.findOne({
            _id: department.manager,
            organization: organizationId,
            department: department._id,
            role: 'manager',
            isActive: true
        }).select('_id');

        if (!manager) {
            return res.status(400).json({
                message: 'Assigned department manager is not valid'
            });
        }

        // 7. Check overlapping leave requests
        const overlappingLeave = await Leave.findOne({
            employee: employeeId,
            organization: organizationId,
            status: { $in: ['pending', 'approved'] },
            startDate: { $lte: leaveEndDate },
            endDate: { $gte: leaveStartDate }
        });

        if (overlappingLeave) {
            return res.status(409).json({
                message: 'You already have a pending or approved leave request for these dates'
            });
        }

        // 8. Create leave request
        const leave = await Leave.create({
            employee: employeeId,
            manager: manager._id,
            organization: organizationId,
            leaveType: leaveType.trim(),
            startDate: leaveStartDate,
            endDate: leaveEndDate,
            reason: reason.trim()
        });

        // 9. Send response
        return res.status(201).json({
            message: 'Leave request submitted successfully',
            leave
        });

    } catch (err) {
        console.error('Apply Leave Error:', err);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};


const getMyLeaves = async (req, res) => {
    try {
        const employeeId = req.result._id;
        const organizationId = req.result.organization;

        // 1. Pagination
        const page = req.query.page === undefined
            ? 1
            : Number(req.query.page);

        const limit = req.query.limit === undefined
            ? 10
            : Number(req.query.limit);

        if (!Number.isInteger(page) || page < 1) {
            return res.status(400).json({
                message: 'Invalid page number'
            });
        }

        if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
            return res.status(400).json({
                message: 'Limit must be between 1 and 100'
            });
        }

        // 2. Status filter
        const allowedStatuses = [
            'pending',
            'approved',
            'rejected',
            'cancelled'
        ];

        const filter = {
            employee: employeeId,
            organization: organizationId
        };

        if (req.query.status !== undefined) {
            const status = req.query.status.trim().toLowerCase();

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: 'Invalid leave status'
                });
            }

            filter.status = status;
        }

        // 3. Pagination calculation
        const skip = (page - 1) * limit;

        // 4. Fetch employee leave history
        const [leaves, totalLeaves] = await Promise.all([
            Leave.find(filter)
                .populate('manager', 'firstName lastName emailId')
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit),

            Leave.countDocuments(filter)
        ]);

        // 5. Response
        return res.status(200).json({
            message: 'Leave history fetched successfully',
            pagination: {
                currentPage: page,
                limit,
                totalLeaves,
                totalPages: Math.ceil(totalLeaves / limit)
            },
            leaves
        });

    } catch (err) {
        console.error('Get My Leaves Error:', err);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};


const cancelLeave = async (req, res) => {
    try {
        const employeeId = req.result._id;
        const organizationId = req.result.organization;
        const { id } = req.params;

        // Validate MongoDB ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid leave ID'
            });
        }

        // Find and cancel only the employee's pending leave
        const leave = await Leave.findOneAndUpdate(
            {
                _id: id,
                employee: employeeId,
                organization: organizationId,
                status: 'pending'
            },
            {
                $set: {
                    status: 'cancelled'
                }
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        if (!leave) {
            return res.status(404).json({
                message: 'Pending leave request not found'
            });
        }

        return res.status(200).json({
            message: 'Leave request cancelled successfully',
            leave
        });

    } catch (err) {
        console.error('Cancel Leave Error:', err);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};



const getTeamLeaves = async (req, res) => {
    try {
        const managerId = req.result._id;
        const organizationId = req.result.organization;
        const departmentId = req.result.department;

        // DEBUG 1: Check manager details from login token
        console.log('Logged-in Manager ID:', managerId);
        console.log('Manager Organization ID:', organizationId);
        console.log('Manager Department ID:', departmentId);

        if (!departmentId) {
            return res.status(400).json({
                message: 'You are not assigned to any department'
            });
        }

        // Verify that this manager manages this department
        const department = await Department.findOne({
            _id: departmentId,
            organization: organizationId,
            manager: managerId,
            status: 'active'
        });

        if (!department) {
            return res.status(403).json({
                message: 'You are not authorized to view this department leaves'
            });
        }

        const page = req.query.page === undefined
            ? 1
            : Number(req.query.page);

        const limit = req.query.limit === undefined
            ? 10
            : Number(req.query.limit);

        if (!Number.isInteger(page) || page < 1) {
            return res.status(400).json({
                message: 'Invalid page number'
            });
        }

        if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
            return res.status(400).json({
                message: 'Limit must be between 1 and 100'
            });
        }

        const allowedStatuses = [
            'pending',
            'approved',
            'rejected',
            'cancelled'
        ];

        const filter = {
            manager: managerId,
            organization: organizationId
        };

        // DEBUG 2: Check the actual MongoDB search filter
        console.log('Leave Query Filter:', filter);

        if (req.query.status !== undefined) {
            const status = req.query.status.trim().toLowerCase();

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: 'Invalid leave status'
                });
            }

            filter.status = status;
        }

        const skip = (page - 1) * limit;

        const [leaves, totalLeaves] = await Promise.all([
            Leave.find(filter)
                .populate('employee', 'firstName lastName emailId department')
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit),

            Leave.countDocuments(filter)
        ]);

        return res.status(200).json({
            message: 'Department leave requests fetched successfully',
            pagination: {
                currentPage: page,
                limit,
                totalLeaves,
                totalPages: Math.ceil(totalLeaves / limit)
            },
            leaves
        });

    } catch (err) {
        console.error('Get Team Leaves Error:', err);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};


const reviewLeave = async (req, res) => {
    try {
        const managerId = req.result._id;
        const organizationId = req.result.organization;
        const departmentId = req.result.department;
        const { id } = req.params;
        const { status, reviewReason } = req.body || {};

        // 1. Validate leave ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid leave ID'
            });
        }

        // 2. Validate review status
        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                message: 'Status must be approved or rejected'
            });
        }

        // 3. Validate review reason
        if (
            reviewReason !== undefined &&
            (
                typeof reviewReason !== 'string' ||
                reviewReason.trim().length > 500
            )
        ) {
            return res.status(400).json({
                message: 'Review reason cannot exceed 500 characters'
            });
        }

        if (status === 'rejected' && !reviewReason?.trim()) {
            return res.status(400).json({
                message: 'Review reason is required when rejecting leave'
            });
        }

        // 4. Verify manager's department
        if (!departmentId) {
            return res.status(400).json({
                message: 'You are not assigned to any department'
            });
        }

        const department = await Department.findOne({
            _id: departmentId,
            organization: organizationId,
            manager: managerId,
            status: 'active'
        });

        if (!department) {
            return res.status(403).json({
                message: 'You are not authorized to review this leave'
            });
        }

        // 5. Review only the manager's own pending leave requests
        const leave = await Leave.findOneAndUpdate(
            {
                _id: id,
                manager: managerId,
                organization: organizationId,
                status: 'pending'
            },
            {
                $set: {
                    status,
                    reviewedBy: managerId,
                    reviewedAt: new Date(),
                    reviewReason: reviewReason?.trim() || null
                }
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        ).populate('employee', 'firstName lastName emailId');

        if (!leave) {
            return res.status(404).json({
                message: 'Pending leave request not found or you are not authorized to review it'
            });
        }

        // 6. Send response
        return res.status(200).json({
            message: `Leave request ${status} successfully`,
            leave
        });

    } catch (err) {
        console.error('Review Leave Error:', err);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};




module.exports = {
    applyLeave,
    getMyLeaves,
    cancelLeave,
    getTeamLeaves,
    reviewLeave
};
