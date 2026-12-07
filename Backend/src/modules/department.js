
const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        description: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ''
        },

        organization: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization',
            required: true
        },

        manager: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        status: {
            type: String,
            enum: ['active', 'inactive'],
            default: 'active'
        }
    },
    {
        timestamps: true
    }
);

// Department names must be unique within an organization.
departmentSchema.index(
    { organization: 1, name: 1 },
    { unique: true }
);

// A Manager can manage only one department.
departmentSchema.index(
    { manager: 1 },
    {
        unique: true,
        partialFilterExpression: {
            manager: { $type: 'objectId' }
        }
    }
);

const Department = mongoose.model('Department', departmentSchema);

module.exports = Department;
