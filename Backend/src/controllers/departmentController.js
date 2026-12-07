
const mongoose = require('mongoose');

const Department = require('../modules/department');
const User = require('../modules/user');

// 1. Create Department
const createDepartment = async (req, res) => {
    try {
        const { name, description } = req.body;
        const organizationId = req.result.organization;

        if (!organizationId) {
            return res.status(400).json({
                message: 'You are not assigned to an organization'
            });
        }

        if (!name || typeof name !== 'string' || name.trim().length < 2) {
            return res.status(400).json({
                message: 'Department name must contain at least 2 characters'
            });
        }

        const department = await Department.create({
            name: name.trim(),
            description,
            organization: organizationId,
            createdBy: req.result._id
        });

        return res.status(201).json({
            message: 'Department created successfully',
            department
        });

    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({
                message: 'Department already exists in this organization'
            });
        }

        return res.status(500).json({
            message: err.message
        });
    }
};


// 2. Get All Departments
const getDepartments = async (req, res) => {
    try {
        const organizationId = req.result.organization;

        const departments = await Department.find({
            organization: organizationId
        })
            .populate('manager', 'firstName lastName emailId')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: 'Departments fetched successfully',
            count: departments.length,
            departments
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};


// 3. Assign Manager to Department
const assignDepartmentManager = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { departmentId, managerId } = req.body;
        const organizationId = req.result.organization;

        if (
            !mongoose.Types.ObjectId.isValid(departmentId) ||
            !mongoose.Types.ObjectId.isValid(managerId)
        ) {
            return res.status(400).json({
                message: 'Invalid department or manager ID'
            });
        }

        await session.withTransaction(async () => {

            const department = await Department.findOne({
                _id: departmentId,
                organization: organizationId,
                status: 'active',
                manager: null
            }).session(session);

            if (!department) {
                const existingDepartment = await Department.findOne({
                    _id: departmentId,
                    organization: organizationId
                }).session(session);

                if (!existingDepartment) {
                    const error = new Error('Department not found');
                    error.statusCode = 404;
                    throw error;
                }

                if (existingDepartment.status !== 'active') {
                    const error = new Error('Department is inactive');
                    error.statusCode = 400;
                    throw error;
                }

                const error = new Error(
                    'This department already has a Manager'
                );
                error.statusCode = 409;
                throw error;
            }

            const manager = await User.findOne({
                _id: managerId,
                organization: organizationId,
                role: 'manager',
                isActive: true,
                department: null
            }).session(session);

            if (!manager) {
                const error = new Error(
                    'Available Manager not found in your organization'
                );
                error.statusCode = 404;
                throw error;
            }

            // Assign department to Manager
            const managerUpdate = await User.updateOne(
                {
                    _id: managerId,
                    organization: organizationId,
                    role: 'manager',
                    isActive: true,
                    department: null
                },
                {
                    $set: { department: department._id }
                },
                { session }
            );

            if (managerUpdate.modifiedCount !== 1) {
                const error = new Error(
                    'Manager is no longer available for assignment'
                );
                error.statusCode = 409;
                throw error;
            }

            // Assign Manager to Department
            const departmentUpdate = await Department.updateOne(
                {
                    _id: department._id,
                    organization: organizationId,
                    status: 'active',
                    manager: null
                },
                {
                    $set: { manager: managerId }
                },
                { session }
            );

            if (departmentUpdate.modifiedCount !== 1) {
                const error = new Error(
                    'Department assignment could not be completed'
                );
                error.statusCode = 409;
                throw error;
            }
        });

        return res.status(200).json({
            message: 'Manager assigned to department successfully'
        });

    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({
                message: 'This Manager is already assigned to another department'
            });
        }

        return res.status(err.statusCode || 500).json({
            message: err.message
        });

    } finally {
        await session.endSession();
    }
};


// 4. Replace Department Manager
const replaceDepartmentManager = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { departmentId, newManagerId } = req.body;
        const organizationId = req.result.organization;

        if (
            !mongoose.Types.ObjectId.isValid(departmentId) ||
            !mongoose.Types.ObjectId.isValid(newManagerId)
        ) {
            return res.status(400).json({
                message: 'Invalid department or Manager ID'
            });
        }

        await session.withTransaction(async () => {

            const department = await Department.findOne({
                _id: departmentId,
                organization: organizationId
            }).session(session);

            if (!department) {
                const error = new Error('Department not found');
                error.statusCode = 404;
                throw error;
            }

            if (!department.manager) {
                const error = new Error(
                    'This department does not have an assigned Manager'
                );
                error.statusCode = 400;
                throw error;
            }

            if (department.manager.toString() === newManagerId) {
                const error = new Error(
                    'This Manager is already assigned to the department'
                );
                error.statusCode = 400;
                throw error;
            }

            const oldManagerId = department.manager;

            const oldManager = await User.findOne({
                _id: oldManagerId,
                organization: organizationId,
                role: 'manager',
                department: department._id
            }).session(session);

            if (!oldManager) {
                const error = new Error(
                    'Current Manager assignment is inconsistent'
                );
                error.statusCode = 409;
                throw error;
            }

            const newManager = await User.findOne({
                _id: newManagerId,
                organization: organizationId,
                role: 'manager',
                isActive: true,
                department: null
            }).session(session);

            if (!newManager) {
                const error = new Error(
                    'Available Manager not found in your organization'
                );
                error.statusCode = 404;
                throw error;
            }

            // Release the old Manager
            const oldManagerUpdate = await User.updateOne(
                {
                    _id: oldManagerId,
                    organization: organizationId,
                    role: 'manager',
                    department: department._id
                },
                {
                    $set: { department: null }
                },
                { session }
            );

            if (oldManagerUpdate.modifiedCount !== 1) {
                const error = new Error(
                    'Could not release the current Manager'
                );
                error.statusCode = 409;
                throw error;
            }

            // Assign the new Manager
            const newManagerUpdate = await User.updateOne(
                {
                    _id: newManagerId,
                    organization: organizationId,
                    role: 'manager',
                    isActive: true,
                    department: null
                },
                {
                    $set: { department: department._id }
                },
                { session }
            );

            if (newManagerUpdate.modifiedCount !== 1) {
                const error = new Error(
                    'New Manager is no longer available'
                );
                error.statusCode = 409;
                throw error;
            }

            // Update Department
            const departmentUpdate = await Department.updateOne(
                {
                    _id: department._id,
                    organization: organizationId,
                    manager: oldManagerId
                },
                {
                    $set: { manager: newManagerId }
                },
                { session }
            );

            if (departmentUpdate.modifiedCount !== 1) {
                const error = new Error(
                    'Department Manager replacement could not be completed'
                );
                error.statusCode = 409;
                throw error;
            }
        });

        return res.status(200).json({
            message: 'Department Manager replaced successfully'
        });

    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({
                message: 'This Manager is already assigned to another department'
            });
        }

        return res.status(err.statusCode || 500).json({
            message: err.message
        });

    } finally {
        await session.endSession();
    }
};


// 5. Assign Employee to Department
const assignEmployeeToDepartment = async (req, res) => {
    try {
        const { employeeId, departmentId } = req.body;
        const organizationId = req.result.organization;

        if (
            !mongoose.Types.ObjectId.isValid(employeeId) ||
            !mongoose.Types.ObjectId.isValid(departmentId)
        ) {
            return res.status(400).json({
                message: 'Invalid employee or department ID'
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

        const employee = await User.findOne({
            _id: employeeId,
            organization: organizationId,
            role: 'user',
            isActive: true
        });

        if (!employee) {
            return res.status(404).json({
                message: 'Active employee not found in your organization'
            });
        }

        if (employee.department) {
            return res.status(409).json({
                message: 'Employee is already assigned to a department'
            });
        }

        const result = await User.updateOne(
            {
                _id: employeeId,
                organization: organizationId,
                role: 'user',
                isActive: true,
                department: null
            },
            {
                $set: { department: department._id }
            }
        );

        if (result.modifiedCount !== 1) {
            return res.status(409).json({
                message: 'Employee assignment could not be completed'
            });
        }

        return res.status(200).json({
            message: 'Employee assigned to department successfully'
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};


module.exports = {
    createDepartment,
    getDepartments,
    assignDepartmentManager,
    replaceDepartmentManager,
    assignEmployeeToDepartment
};
