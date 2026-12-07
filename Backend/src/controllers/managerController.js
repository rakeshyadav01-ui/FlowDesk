
const mongoose = require('mongoose');

const Organization = require('../modules/organization');
const User = require('../modules/user');
const Task = require('../modules/task');
const Department = require('../modules/department');

// Verify that the logged-in Manager is assigned to an active department
const getManagerDepartment = async (req) => {
    const organizationId = req.result.organization;
    const managerId = req.result._id;
    const departmentId = req.result.department;
    if (!organizationId) {
        const error = new Error('You are not assigned to an organization');
        error.statusCode = 400;
        throw error;
    }

    if (!departmentId) {
        const error = new Error('You are not assigned to a department');
        error.statusCode = 403;
        throw error;
    }

    const department = await Department.findOne({
        _id: departmentId,
        organization: organizationId,
        manager: managerId,
        status: 'active'
    });

    if (!department) {
        const error = new Error(
            'You do not have access to an active department'
        );
        error.statusCode = 403;
        throw error;
    }

    return department;
};


// 1. Get Manager Organization
const getManagerOrganization = async (req, res) => {
    try {
        const organizationId = req.result.organization;

        if (!organizationId) {
            return res.status(400).json({
                message: 'You are not assigned to an organization'
            });
        }

        const organization = await Organization.findById(organizationId);

        if (!organization) {
            return res.status(404).json({
                message: 'Organization not found'
            });
        }

        return res.status(200).json({
            organization
        });

    } catch (err) {
        return res.status(err.statusCode || 500).json({
            message: err.message
        });
    }
};


// 2. Get Manager Team Members
const getManagerTeamMembers = async (req, res) => {
    try {
        const department = await getManagerDepartment(req);

        // Pagination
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

        // Search
        const search = req.query.search?.trim();

        if (search && search.length > 100) {
            return res.status(400).json({
                message: 'Search cannot exceed 100 characters'
            });
        }

        const skip = (page - 1) * limit;

        const filter = {
            organization: req.result.organization,
            department: department._id,
            role: 'user'
        };

        if (search) {
            const escapedSearch = search.replace(
                /[.*+?^${}()|[\]\\]/g,
                '\\$&'
            );

            filter.$or = [
                { firstName: { $regex: escapedSearch, $options: 'i' } },
                { lastName: { $regex: escapedSearch, $options: 'i' } },
                { emailId: { $regex: escapedSearch, $options: 'i' } }
            ];
        }

        const [employees, totalEmployees] = await Promise.all([
            User.find(filter)
                .select(
                    '-password ' +
                    '-resetPasswordOTP ' +
                    '-resetPasswordOTPExpiry ' +
                    '-resetPasswordOTPAttempts ' +
                    '-resetPasswordToken ' +
                    '-resetPasswordTokenExpiry ' +
                    '-tokenVersion ' +
                    '-resetPasswordOTPLastSentAt ' +
                    '-resetPasswordOTPRequestCount ' +
                    '-resetPasswordOTPRequestWindow'
                )
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit),

            User.countDocuments(filter)
        ]);

        return res.status(200).json({
            message: 'Team members fetched successfully',
            pagination: {
                currentPage: page,
                limit,
                totalEmployees,
                totalPages: Math.ceil(totalEmployees / limit)
            },
            employees
        });

    } catch (err) {
        return res.status(err.statusCode || 500).json({
            message: err.message
        });
    }
};


// 3. Get Manager Dashboard
const getManagerDashboard = async (req, res) => {
    try {
        const department = await getManagerDepartment(req);

        const organization = await Organization.findById(
            req.result.organization
        );

        if (!organization) {
            return res.status(404).json({
                message: 'Organization not found'
            });
        }

        const employeeFilter = {
            organization: req.result.organization,
            department: department._id,
            role: 'user'
        };

        const [
            totalEmployees,
            activeEmployees,
            inactiveEmployees
        ] = await Promise.all([
            User.countDocuments(employeeFilter),

            User.countDocuments({
                ...employeeFilter,
                isActive: true
            }),

            User.countDocuments({
                ...employeeFilter,
                isActive: false
            })
        ]);

        return res.status(200).json({
            organization: organization.name,
            department: department.name,
            totalEmployees,
            activeEmployees,
            inactiveEmployees
        });

    } catch (err) {
        return res.status(err.statusCode || 500).json({
            message: err.message
        });
    }
};


// 4. Get Manager Tasks
const getManagerTasks = async (req, res) => {
    try {
        const department = await getManagerDepartment(req);

        const { status, priority, assignedTo } = req.query;

        // Search validation
        const search = req.query.search?.trim();

        if (search && search.length > 100) {
            return res.status(400).json({
                message: 'Search cannot exceed 100 characters'
            });
        }

        // Pagination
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

        const skip = (page - 1) * limit;

        // Find employees belonging to this Manager's department
        const employeeIds = await User.distinct('_id', {
            organization: req.result.organization,
            department: department._id,
            role: 'user'
        });

        const filter = {
            organization: req.result.organization,
            assignedTo: { $in: employeeIds }
        };

        // Search tasks by title
        if (search) {
            const escapedSearch = search.replace(
                /[.*+?^${}()|[\]\\]/g,
                '\\$&'
            );

            filter.title = {
                $regex: escapedSearch,
                $options: 'i'
            };
        }

        // Filter by task status
        if (status) {
            if (!['pending', 'in-progress', 'completed'].includes(status)) {
                return res.status(400).json({
                    message: 'Invalid task status'
                });
            }

            filter.status = status;
        }

        // Filter by task priority
        if (priority) {
            if (!['low', 'medium', 'high'].includes(priority)) {
                return res.status(400).json({
                    message: 'Invalid task priority'
                });
            }

            filter.priority = priority;
        }

        // Filter by assigned employee
        if (assignedTo) {
            if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
                return res.status(400).json({
                    message: 'Invalid employee ID'
                });
            }

            const employee = await User.findOne({
                _id: assignedTo,
                organization: req.result.organization,
                department: department._id,
                role: 'user'
            });

            if (!employee) {
                return res.status(404).json({
                    message: 'Employee not found in your department'
                });
            }

            filter.assignedTo = assignedTo;
        }

        const [tasks, totalTasks] = await Promise.all([
            Task.find(filter)
                .populate('assignedTo', 'firstName lastName emailId')
                .populate('assignedBy', 'firstName lastName emailId')
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit),

            Task.countDocuments(filter)
        ]);

        return res.status(200).json({
            message: 'Tasks fetched successfully',
            pagination: {
                currentPage: page,
                limit,
                totalTasks,
                totalPages: Math.ceil(totalTasks / limit)
            },
            tasks
        });

    } catch (err) {
        return res.status(err.statusCode || 500).json({
            message: err.message
        });
    }
};


// 5. Update Manager Task
const updateManagerTask = async (req, res) => {
    try {
        const department = await getManagerDepartment(req);

        const { id } = req.params;
        const { title, description, priority, dueDate, assignedTo } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid task ID'
            });
        }

        const updates = {};

        if (title !== undefined) {
            if (typeof title !== 'string' || !title.trim()) {
                return res.status(400).json({
                    message: 'Title cannot be empty'
                });
            }

            updates.title = title.trim();
        }

        if (description !== undefined) {
            if (typeof description !== 'string') {
                return res.status(400).json({
                    message: 'Invalid description'
                });
            }

            updates.description = description.trim();
        }

        if (priority !== undefined) {
            if (!['low', 'medium', 'high'].includes(priority)) {
                return res.status(400).json({
                    message: 'Invalid priority'
                });
            }

            updates.priority = priority;
        }

        if (dueDate !== undefined) {
            const parsedDate = new Date(dueDate);

            if (
                Number.isNaN(parsedDate.getTime()) ||
                parsedDate <= new Date()
            ) {
                return res.status(400).json({
                    message: 'Due date must be a valid future date'
                });
            }

            updates.dueDate = parsedDate;
        }

        if (assignedTo !== undefined) {
            if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
                return res.status(400).json({
                    message: 'Invalid employee ID'
                });
            }

            const employee = await User.findOne({
                _id: assignedTo,
                organization: req.result.organization,
                department: department._id,
                role: 'user',
                isActive: true
            });

            if (!employee) {
                return res.status(404).json({
                    message: 'Active employee not found in your department'
                });
            }

            updates.assignedTo = assignedTo;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: 'No valid fields provided for update'
            });
        }

        // Only update tasks assigned to employees in this department
        const employeeIds = await User.distinct('_id', {
            organization: req.result.organization,
            department: department._id,
            role: 'user'
        });

        const task = await Task.findOneAndUpdate(
            {
                _id: id,
                organization: req.result.organization,
                assignedTo: { $in: employeeIds }
            },
            updates,
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        if (!task) {
            return res.status(404).json({
                message: 'Task not found in your department'
            });
        }

        return res.status(200).json({
            message: 'Task updated successfully',
            task
        });

    } catch (err) {
        return res.status(err.statusCode || 500).json({
            message: err.message
        });
    }
};


// 6. Delete Manager Task
const deleteManagerTask = async (req, res) => {
    try {
        const department = await getManagerDepartment(req);

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid task ID'
            });
        }

        const employeeIds = await User.distinct('_id', {
            organization: req.result.organization,
            department: department._id,
            role: 'user'
        });

        const task = await Task.findOneAndDelete({
            _id: id,
            organization: req.result.organization,
            assignedTo: { $in: employeeIds }
        });

        if (!task) {
            return res.status(404).json({
                message: 'Task not found in your department'
            });
        }

        return res.status(200).json({
            message: 'Task deleted successfully'
        });

    } catch (err) {
        return res.status(err.statusCode || 500).json({
            message: err.message
        });
    }
};

// Get other managers in the same organization
const getOrganizationManagers = async (req, res) => {
    try {
        const managers = await User.find({
            organization: req.result.organization,
            role: 'manager',
            isActive: true,
            _id: { $ne: req.result._id }
        })
            .select('_id firstName lastName emailId department')
            .populate('department', 'name')
            .sort({ firstName: 1, lastName: 1 });

        return res.status(200).json({
            message: 'Managers fetched successfully',
            managers
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};

// 7. Get Overdue Tasks
const getOverdueTasks = async (req, res) => {
    try {
        const department = await getManagerDepartment(req);

        const employeeIds = await User.distinct('_id', {
            organization: req.result.organization,
            department: department._id,
            role: 'user'
        });

        const overdueTasks = await Task.find({
            organization: req.result.organization,
            assignedTo: { $in: employeeIds },
            dueDate: { $lt: new Date() },
            status: { $ne: 'completed' }
        })
            .populate('assignedTo', 'firstName lastName emailId')
            .populate('assignedBy', 'firstName lastName emailId')
            .sort({ dueDate: 1 });

        return res.status(200).json({
            count: overdueTasks.length,
            overdueTasks
        });

    } catch (err) {
        return res.status(err.statusCode || 500).json({
            message: err.message
        });
    }
};


module.exports = {
    getManagerOrganization,
    getManagerTeamMembers,
    getManagerDashboard,
    getManagerTasks,
    updateManagerTask,
    deleteManagerTask,
    getOverdueTasks,
    getOrganizationManagers 
};
