
const mongoose = require('mongoose');

const Task = require('../modules/task');
const User = require('../modules/user');
const Department = require('../modules/department');

const createTask = async (req, res) => {
    try {
        const {
            title,
            description,
            assignedTo,
            priority,
            dueDate
        } = req.body;

        // Validate required fields
        if (!title || !assignedTo || !dueDate) {
            return res.status(400).json({
                message: 'Title, assigned employee and due date are required'
            });
        }

        if (typeof title !== 'string' || !title.trim()) {
            return res.status(400).json({
                message: 'Title cannot be empty'
            });
        }

        // Validate employee ID
        if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
            return res.status(400).json({
                message: 'Invalid employee ID'
            });
        }

        const organizationId = req.result.organization;
        const managerId = req.result._id;
        const departmentId = req.result.department;

        if (!organizationId) {
            return res.status(400).json({
                message: 'You are not assigned to an organization'
            });
        }

        if (!departmentId) {
            return res.status(403).json({
                message: 'You are not assigned to a department'
            });
        }

        // Verify Manager's department assignment
        const department = await Department.findOne({
            _id: departmentId,
            organization: organizationId,
            manager: managerId,
            status: 'active'
        });

        if (!department) {
            return res.status(403).json({
                message: 'You do not have access to an active department'
            });
        }

        // Employee must belong to Manager's own department
        const employee = await User.findOne({
            _id: assignedTo,
            organization: organizationId,
            department: department._id,
            role: 'user',
            isActive: true
        });

        if (!employee) {
            return res.status(404).json({
                message: 'Active employee not found in your department'
            });
        }

        // Validate due date
        const parsedDueDate = new Date(dueDate);

        if (
            Number.isNaN(parsedDueDate.getTime()) ||
            parsedDueDate <= new Date()
        ) {
            return res.status(400).json({
                message: 'Due date must be a valid future date'
            });
        }

        // Validate priority
        const allowedPriorities = ['low', 'medium', 'high'];

        if (priority && !allowedPriorities.includes(priority)) {
            return res.status(400).json({
                message: 'Invalid priority'
            });
        }

        // Create task
        const task = await Task.create({
            title: title.trim(),
            description,
            assignedTo: employee._id,
            assignedBy: managerId,
            organization: organizationId,
            priority,
            dueDate: parsedDueDate
        });

        return res.status(201).json({
            message: 'Task created successfully',
            task
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
};

module.exports = {
    createTask
};
