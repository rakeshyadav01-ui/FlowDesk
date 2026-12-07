const mongoose = require('mongoose');
const Organization = require('../modules/organization');
const User = require('../modules/user');
const bcrypt = require('bcrypt');
const Task = require('../modules/task');
const Department = require('../modules/department');
// 1. Create Organization
const createOrganization = async (req, res) => {
    try {
        const { name, description, email, address } = req.body;

        if (!name || name.trim().length < 3) {
            return res.status(400).json({
                message: "Organization name must be at least 3 characters"
            });
        }

        const organization = await Organization.create({
            name,
            description,
            email,
            address,
            createdBy: req.result._id
        });

        res.status(201).json({
            message: "Organization created successfully",
            organization
        });

    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({
                message: "Organization already exists"
            });
        }

        res.status(500).json({
            message: err.message
        });
    }
};


// 2. Get All Organizations
const getAllOrganizations = async (req, res) => {
    try {
        const organizations = await Organization.find()
            .populate('admin', 'firstName emailId')
            .sort({ createdAt: -1 });

        res.status(200).json({
            count: organizations.length,
            organizations
        });

    } catch (err) {
        res.status(500).json({
            message: err.message
        });
    }
};

// Get eligible users for Organization Admin assignment
const getEligibleAdmins = async (req, res) => {
    try {
        const users = await User.find({
            role: 'user',
            organization: null,
            isActive: true
        })
            .select('firstName lastName emailId createdAt')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: 'Eligible users fetched successfully',
            count: users.length,
            users
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};

// 3. Get Organization By ID
const getOrganizationById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid organization ID"
            });
        }

        const organization = await Organization.findById(id)
            .populate('admin', 'firstName emailId');

        if (!organization) {
            return res.status(404).json({
                message: "Organization not found"
            });
        }

        res.status(200).json({
            organization
        });

    } catch (err) {
        res.status(500).json({
            message: err.message
        });
    }
};

// Get Own Organization Details (Organization Admin)
const getOwnOrganization = async (req, res) => {
    try {
        const organizationId = req.result.organization;

        if (!organizationId) {
            return res.status(400).json({
                message: "You are not assigned to an organization"
            });
        }

        const organization = await Organization.findById(organizationId)
            .populate('admin', 'firstName emailId');

        if (!organization) {
            return res.status(404).json({
                message: "Organization not found"
            });
        }

        return res.status(200).json({
            organization
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};

// 4. Update Organization

const updateOrganization = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, email, address } = req.body;

        // Validate organization ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid organization ID"
            });
        }

        // Prepare allowed fields for update
        const updateData = {};

        if (name !== undefined) updateData.name = name;
        if (description !== undefined) updateData.description = description;
        if (email !== undefined) updateData.email = email;
        if (address !== undefined) updateData.address = address;

        // Check whether any fields were provided
        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "No fields provided for update"
            });
        }

        // Update organization
        const organization = await Organization.findByIdAndUpdate(
            id,
            updateData,
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        // Check whether organization exists
        if (!organization) {
            return res.status(404).json({
                message: "Organization not found"
            });
        }

        return res.status(200).json({
            message: "Organization updated successfully"
        });

    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({
                message: "Organization name already exists"
            });
        }

        return res.status(500).json({
            message: err.message
        });
    }
};

// 5. Activate / Deactivate Organization

const updateOrganizationStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        // Validate organization ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid organization ID"
            });
        }

        // Validate status
        if (!['active', 'inactive'].includes(status)) {
            return res.status(400).json({
                message: "Status must be active or inactive"
            });
        }

        // Update organization status
        const organization = await Organization.findByIdAndUpdate(
            id,
            { status },
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        // Check whether organization exists
        if (!organization) {
            return res.status(404).json({
                message: "Organization not found"
            });
        }

        return res.status(200).json({
            message: `Organization ${status} successfully`
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};

const assignOrganizationAdmin = async (req, res) => {
    let session;

    try {
        const { id } = req.params;
        const { userId } = req.body;

        // Validate organization ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid organization ID"
            });
        }

        // Validate user ID
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        // Start MongoDB session
        session = await mongoose.startSession();

        // Execute both updates in one transaction
        await session.withTransaction(async () => {

            // Find organization
            const organization = await Organization.findById(id)
                .session(session);

            if (!organization) {
                const error = new Error("Organization not found");
                error.statusCode = 404;
                throw error;
            }

            // Check organization status
            if (organization.status !== 'active') {
                const error = new Error(
                    "Cannot assign admin to an inactive organization"
                );
                error.statusCode = 400;
                throw error;
            }

            // Check whether organization already has an admin
            if (organization.admin) {
                const error = new Error(
                    "Organization already has an admin"
                );
                error.statusCode = 400;
                throw error;
            }

            // Find user
            const user = await User.findById(userId).session(session);

            if (!user) {
                const error = new Error("User not found");
                error.statusCode = 404;
                throw error;
            }

            // Check user eligibility
            if (user.role !== 'user' || user.organization) {
                const error = new Error(
                    "Only unassigned employees can be assigned as admin"
                );
                error.statusCode = 400;
                throw error;
            }

            // Assign organization to user
            user.role = 'admin';
            user.organization = organization._id;

            // Assign user as organization's admin
            organization.admin = user._id;

            // Save both documents within the transaction
            await user.save({ session });
            await organization.save({ session });
        });

        return res.status(200).json({
            message: "Organization admin assigned successfully"
        });

    } catch (err) {
        return res.status(err.statusCode || 500).json({
            message: err.message
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};


const removeOrganizationAdmin = async (req, res) => {
    let session;

    try {
        const { id } = req.params;

        // Validate organization ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid organization ID"
            });
        }

        // Start MongoDB session
        session = await mongoose.startSession();

        await session.withTransaction(async () => {

            // Find organization
            const organization = await Organization.findById(id)
                .session(session);

            if (!organization) {
                const error = new Error("Organization not found");
                error.statusCode = 404;
                throw error;
            }

            // Check whether an admin is assigned
            if (!organization.admin) {
                const error = new Error(
                    "This organization does not have an assigned admin"
                );
                error.statusCode = 400;
                throw error;
            }

            // Find the assigned admin
            const user = await User.findOne({
                _id: organization.admin,
                role: 'admin',
                organization: organization._id
            }).session(session);

            if (!user) {
                const error = new Error(
                    "Assigned admin not found or organization assignment is inconsistent"
                );
                error.statusCode = 404;
                throw error;
            }

            // Change admin back to an unassigned user
            user.role = 'user';
            user.organization = null;

            // Remove admin from organization
            organization.admin = null;

            // Save both documents
            await user.save({ session });
            await organization.save({ session });
        });

        return res.status(200).json({
            message: "Organization admin removed successfully"
        });

    } catch (err) {
        return res.status(err.statusCode || 500).json({
            message: err.message
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};


const replaceOrganizationAdmin = async (req, res) => {
    let session;

    try {
        const { id } = req.params;
        const { userId } = req.body;

        // Validate organization ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid organization ID"
            });
        }

        // Validate new admin ID
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        session = await mongoose.startSession();

        await session.withTransaction(async () => {

            // Find organization
            const organization = await Organization.findById(id)
                .session(session);

            if (!organization) {
                const error = new Error("Organization not found");
                error.statusCode = 404;
                throw error;
            }

            // Organization must be active
            if (organization.status !== 'active') {
                const error = new Error(
                    "Cannot replace admin of an inactive organization"
                );
                error.statusCode = 400;
                throw error;
            }

            // Check existing admin
            if (!organization.admin) {
                const error = new Error(
                    "This organization does not have an assigned admin"
                );
                error.statusCode = 400;
                throw error;
            }

            // Find current admin
            const currentAdmin = await User.findOne({
                _id: organization.admin,
                role: 'admin',
                organization: organization._id
            }).session(session);

            if (!currentAdmin) {
                const error = new Error(
                    "Current admin not found or organization assignment is inconsistent"
                );
                error.statusCode = 404;
                throw error;
            }

            // Prevent replacing admin with the same account
            if (currentAdmin._id.toString() === userId) {
                const error = new Error(
                    "This user is already the organization's admin"
                );
                error.statusCode = 400;
                throw error;
            }

            // Find new admin
            const newAdmin = await User.findById(userId)
                .session(session);

            if (!newAdmin) {
                const error = new Error("New admin user not found");
                error.statusCode = 404;
                throw error;
            }

            // New admin must be active and unassigned
            if (
                newAdmin.role !== 'user' ||
                newAdmin.organization ||
                !newAdmin.isActive
            ) {
                const error = new Error(
                    "Only active, unassigned users can become organization admins"
                );
                error.statusCode = 400;
                throw error;
            }

            // Make old admin a normal unassigned user
            currentAdmin.role = 'user';
            currentAdmin.organization = null;

            // Assign new admin
            newAdmin.role = 'admin';
            newAdmin.organization = organization._id;

            // Update organization admin
            organization.admin = newAdmin._id;

            // Save all changes in the same transaction
            await currentAdmin.save({ session });
            await newAdmin.save({ session });
            await organization.save({ session });
        });

        return res.status(200).json({
            message: "Organization admin replaced successfully"
        });

    } catch (err) {
        return res.status(err.statusCode || 500).json({
            message: err.message
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};



const assignManager = async (req, res) => {
    let session;

    try {
        const { userId, departmentId } = req.body;
        const organizationId = req.result.organization;

        if (
            !mongoose.Types.ObjectId.isValid(userId) ||
            !mongoose.Types.ObjectId.isValid(departmentId)
        ) {
            return res.status(400).json({
                message: 'Invalid employee or department ID'
            });
        }

        if (!organizationId) {
            return res.status(400).json({
                message: 'You are not assigned to an organization'
            });
        }

        session = await mongoose.startSession();

        await session.withTransaction(async () => {
            // Find an active employee in this organization
            const employee = await User.findOne({
                _id: userId,
                organization: organizationId,
                role: 'user',
                isActive: true,
                department: null
            }).session(session);

            if (!employee) {
                const error = new Error(
                    'Active employee not found or already assigned to a department'
                );
                error.statusCode = 404;
                throw error;
            }

            // Find an active department without a manager
            const department = await Department.findOne({
                _id: departmentId,
                organization: organizationId,
                status: 'active',
                manager: null
            }).session(session);

            if (!department) {
                const error = new Error(
                    'Active department not found or already has a Manager'
                );
                error.statusCode = 404;
                throw error;
            }

            // Promote employee and assign department
            employee.role = 'manager';
            employee.department = department._id;

            // Assign manager to department
            department.manager = employee._id;

            await employee.save({ session });
            await department.save({ session });
        });

        return res.status(200).json({
            message: 'Employee promoted and assigned as department Manager successfully'
        });

    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({
                message: 'This employee or department already has an assignment'
            });
        }

        return res.status(err.statusCode || 500).json({
            message: err.message
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};


const registerEmployee = async (req, res) => {
    try {
        const { firstName, lastName, emailId, password } = req.body;

        // Validate required fields
        if (!firstName || !emailId || !password) {
            return res.status(400).json({
                message: "First name, email and password are required"
            });
        }

        // Get the Organization Admin's organization
        const organizationId = req.result.organization;

        // Check whether admin is assigned to an organization
        if (!organizationId) {
            return res.status(400).json({
                message: "You are not assigned to an organization"
            });
        }

        // Check whether email already exists
        const existingUser = await User.findOne({ emailId });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create employee inside Admin's organization
        await User.create({
            firstName,
            lastName,
            emailId,
            password: hashedPassword,
            role: 'user',
            organization: organizationId
        });

        return res.status(201).json({
            message: "Employee registered successfully"
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};



const getOrganizationEmployees = async (req, res) => {
    try {
        const organizationId = req.result.organization;

        if (!organizationId) {
            return res.status(400).json({
                message: "You are not assigned to an organization"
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

        // Search
        const search = req.query.search?.trim();

        if (search && search.length > 100) {
            return res.status(400).json({
                message: "Search cannot exceed 100 characters"
            });
        }

        const skip = (page - 1) * limit;

        const filter = {
            organization: organizationId,
            role: 'user'
        };

        // Search by first name, last name, or email
        if (search) {
            const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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
            message: "Employees fetched successfully",
            pagination: {
                currentPage: page,
                limit,
                totalEmployees,
                totalPages: Math.ceil(totalEmployees / limit)
            },
            employees
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};






const updateEmployee = async (req, res) => {
    try {
        const { id } = req.params;
        const { firstName, lastName, emailId } = req.body;

        // Validate employee ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid employee ID"
            });
        }

        // Build update object
        const updateData = {};

        if (firstName !== undefined) updateData.firstName = firstName;
        if (lastName !== undefined) updateData.lastName = lastName;
        if (emailId !== undefined) updateData.emailId = emailId;

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "No fields provided for update"
            });
        }

        // Update only an employee belonging to this organization
        const employee = await User.findOneAndUpdate(
            {
                _id: id,
                organization: req.result.organization,
                role: 'user'
            },
            updateData,
            {
                returnDocument: 'after',
                runValidators: true
            }
        ).select('-password');

        if (!employee) {
            return res.status(404).json({
                message: "Employee not found in your organization"
            });
        }

        return res.status(200).json({
            message: "Employee updated successfully"
        });

    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        return res.status(500).json({
            message: err.message
        });
    }
};

const deleteEmployee = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid employee ID"
            });
        }

        const employee = await User.findOneAndDelete({
            _id: id,
            organization: req.result.organization,
            role: 'user'
        });

        if (!employee) {
            return res.status(404).json({
                message: "Employee not found in your organization"
            });
        }

        return res.status(200).json({
            message: "Employee deleted successfully"
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};





const getOrganizationManagers = async (req, res) => {
    try {
        const organizationId = req.result.organization;

        if (!organizationId) {
            return res.status(400).json({
                message: "You are not assigned to an organization"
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

        // Search
        const search = req.query.search?.trim();

        if (search && search.length > 100) {
            return res.status(400).json({
                message: "Search cannot exceed 100 characters"
            });
        }

        const skip = (page - 1) * limit;

        const filter = {
            organization: organizationId,
            role: 'manager'
        };

        // Search by first name, last name, or email
        if (search) {
            const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

            filter.$or = [
                { firstName: { $regex: escapedSearch, $options: 'i' } },
                { lastName: { $regex: escapedSearch, $options: 'i' } },
                { emailId: { $regex: escapedSearch, $options: 'i' } }
            ];
        }

        const [managers, totalManagers] = await Promise.all([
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
                .populate('department', 'name')
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit),

            User.countDocuments(filter)
        ]);

        return res.status(200).json({
            message: "Managers fetched successfully",
            pagination: {
                currentPage: page,
                limit,
                totalManagers,
                totalPages: Math.ceil(totalManagers / limit)
            },
            managers
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};






const updateManager = async (req, res) => {
    try {
        const { id } = req.params;
        const { firstName, lastName, emailId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid manager ID"
            });
        }

        const updateData = {};

        if (firstName !== undefined) updateData.firstName = firstName;
        if (lastName !== undefined) updateData.lastName = lastName;
        if (emailId !== undefined) updateData.emailId = emailId;

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "No fields provided for update"
            });
        }

        const manager = await User.findOneAndUpdate(
            {
                _id: id,
                organization: req.result.organization,
                role: 'manager'
            },
            updateData,
            {
                returnDocument: 'after',
                runValidators: true
            }
        ).select('-password');

        if (!manager) {
            return res.status(404).json({
                message: "Manager not found in your organization"
            });
        }

        return res.status(200).json({
            message: "Manager updated successfully"
        });

    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        return res.status(500).json({
            message: err.message
        });
    }
};


const removeManager = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid manager ID"
            });
        }

        const manager = await User.findOneAndUpdate(
            {
                _id: id,
                organization: req.result.organization,
                role: 'manager'
            },
            {
                role: 'user'
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        if (!manager) {
            return res.status(404).json({
                message: "Manager not found in your organization"
            });
        }

        return res.status(200).json({
            message: "Manager removed successfully and changed to Employee"
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};


const updateMemberStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body;

        // Validate user ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        // Validate status
        if (typeof isActive !== 'boolean') {
            return res.status(400).json({
                message: "isActive must be true or false"
            });
        }

        // Update only members of this organization
        const member = await User.findOneAndUpdate(
            {
                _id: id,
                organization: req.result.organization,
                role: { $in: ['user', 'manager'] }
            },
            { isActive },
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        if (!member) {
            return res.status(404).json({
                message: "Employee or Manager not found in your organization"
            });
        }

        return res.status(200).json({
            message: `Account ${isActive ? 'activated' : 'deactivated'} successfully`
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};




const getOrganizationTasks = async (req, res) => {
    try {
        const organizationId = req.result.organization;

        if (!organizationId) {
            return res.status(400).json({
                message: "You are not assigned to an organization"
            });
        }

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

        const filter = {
            organization: organizationId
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
                .populate('assignedTo', 'firstName lastName emailId')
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




const getOrganizationTaskSummary = async (req, res) => {
    try {
        const organizationId = req.result.organization;

        if (!organizationId) {
            return res.status(400).json({
                message: "You are not assigned to an organization"
            });
        }

        const totalTasks = await Task.countDocuments({
            organization: organizationId
        });

        const pendingTasks = await Task.countDocuments({
            organization: organizationId,
            status: 'pending'
        });

        const inProgressTasks = await Task.countDocuments({
            organization: organizationId,
            status: 'in-progress'
        });

        const completedTasks = await Task.countDocuments({
            organization: organizationId,
            status: 'completed'
        });

        return res.status(200).json({
            totalTasks,
            pendingTasks,
            inProgressTasks,
            completedTasks
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};


const getOrganizationOverdueTasks = async (req, res) => {
    try {
        const organizationId = req.result.organization;

        if (!organizationId) {
            return res.status(400).json({
                message: "You are not assigned to an organization"
            });
        }

        const overdueTasks = await Task.find({
            organization: organizationId,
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
        return res.status(500).json({
            message: err.message
        });
    }
};


const assignExistingEmployee = async (req, res) => {
    try {
        const { emailId } = req.body;

        // Validate email
        if (!emailId || typeof emailId !== 'string') {
            return res.status(400).json({
                message: 'Employee email is required'
            });
        }

        const normalizedEmail = emailId.trim().toLowerCase();

        // Get Organization Admin's organization
        const organizationId = req.result.organization;

        if (!organizationId) {
            return res.status(400).json({
                message: 'You are not assigned to an organization'
            });
        }

        // Find existing account
        const employee = await User.findOne({
            emailId: normalizedEmail
        });

        if (!employee) {
            return res.status(404).json({
                message: 'No account found with this email. Please add a new employee instead.'
            });
        }

        // Only normal employees can be assigned
        if (employee.role !== 'user') {
            return res.status(400).json({
                message: 'Only normal employee accounts can be assigned'
            });
        }

        // Check account status
        if (!employee.isActive) {
            return res.status(400).json({
                message: 'This employee account is inactive'
            });
        }

        // Prevent assigning an employee already in an organization
        if (employee.organization) {
            return res.status(409).json({
                message: 'This employee already belongs to an organization'
            });
        }

        // Atomically assign employee to this organization
        const updatedEmployee = await User.findOneAndUpdate(
            {
                _id: employee._id,
                role: 'user',
                organization: null,
                isActive: true
            },
            {
                $set: {
                    organization: organizationId
                }
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        ).select('firstName lastName emailId role organization');

        if (!updatedEmployee) {
            return res.status(409).json({
                message: 'Employee assignment could not be completed. Please refresh and try again.'
            });
        }

        return res.status(200).json({
            message: 'Existing employee assigned successfully'
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};



module.exports = {
    createOrganization,
    getAllOrganizations,
    getOrganizationById,
    getOwnOrganization,
    updateOrganization,
    updateOrganizationStatus,
    assignOrganizationAdmin,
    removeOrganizationAdmin,
    replaceOrganizationAdmin,
    getEligibleAdmins,
    assignManager,
    registerEmployee,
    assignExistingEmployee,
    getOrganizationEmployees,
    updateEmployee,
    deleteEmployee,
    getOrganizationManagers,
    updateManager,
    removeManager,
    updateMemberStatus,
    getOrganizationTasks,
    getOrganizationTaskSummary,
    getOrganizationOverdueTasks
};
