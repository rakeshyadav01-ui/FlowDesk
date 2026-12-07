
const Task = require('../modules/task');
const User = require('../modules/user');
const Department = require('../modules/department');


const getEmployeeTasks = async (req, res) => {
    try {
        const employeeId = req.result._id;

        // Search validation
        const search = req.query.search?.trim();

        if (search && search.length > 100) {
            return res.status(400).json({
                message: "Search cannot exceed 100 characters"
            });
        }

        // Pagination
        const page = req.query.page === undefined ? 1 : Number(req.query.page);
        const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);

        if (!Number.isInteger(page) || page < 1) {
            return res.status(400).json({
                message: "Invalid page number"
            });
        }

        if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
            return res.status(400).json({
                message: "Limit must be between 1 and 100"
            });
        }

        const skip = (page - 1) * limit;

        // Only fetch tasks assigned to this employee
        const filter = {
            assignedTo: employeeId,
            organization: req.result.organization
        };

        // Search tasks by title
        if (search) {
            const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

            filter.title = {
                $regex: escapedSearch,
                $options: 'i'
            };
        }

        const [tasks, totalTasks] = await Promise.all([
            Task.find(filter)
                .populate('assignedBy', 'firstName lastName emailId')
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit),

            Task.countDocuments(filter)
        ]);

        return res.status(200).json({
            message: "Tasks fetched successfully",
            pagination: {
                currentPage: page,
                limit,
                totalTasks,
                totalPages: Math.ceil(totalTasks / limit)
            },
            tasks
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};



const updateTaskStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            'pending',
            'in-progress',
            'completed'
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid task status"
            });
        }

        const task = await Task.findOneAndUpdate(
            {
                _id: id,
                assignedTo: req.result._id,
                organization: req.result.organization
            },
            {
                status
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        return res.status(200).json({
            message: "Task status updated successfully",
            task
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};

const getEmployeeManager = async (req, res) => {
    try {
        const employee = req.result;

        if (!employee.department) {
            return res.status(400).json({
                message: 'You are not assigned to any department'
            });
        }

        const department = await Department.findOne({
            _id: employee.department,
            organization: employee.organization,
            status: 'active'
        }).select('name manager');

        if (!department || !department.manager) {
            return res.status(404).json({
                message: 'No manager is assigned to your department'
            });
        }

        const manager = await User.findOne({
            _id: department.manager,
            organization: employee.organization,
            department: department._id,
            role: 'manager',
            isActive: true
        }).select('_id firstName lastName emailId');

        if (!manager) {
            return res.status(404).json({
                message: 'Assigned manager not found'
            });
        }

        return res.status(200).json({
            message: 'Assigned manager fetched successfully',
            manager
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};

module.exports = {
    getEmployeeTasks,
    updateTaskStatus,
    getEmployeeManager
};
