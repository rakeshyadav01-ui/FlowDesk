
const mongoose = require('mongoose');

const leaveSchema = new mongoose.Schema(
    {
        employee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        manager: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        organization: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization',
            required: true
        },

        // Employee can enter a custom leave type
        leaveType: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 50
        },

        startDate: {
            type: Date,
            required: true
        },

        endDate: {
            type: Date,
            required: true,
            validate: {
                validator: function (value) {
                    return value >= this.startDate;
                },
                message: 'End date cannot be before start date'
            }
        },

        reason: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500
        },

        status: {
            type: String,
            enum: ['pending', 'approved', 'rejected', 'cancelled'],
            default: 'pending'
        },

        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null
        },

        reviewedAt: {
            type: Date,
            default: null
        },

        reviewReason: {
            type: String,
            trim: true,
            maxlength: 500,
            default: null
        }
    },
    {
        timestamps: true
    }
);

leaveSchema.index({ organization: 1, employee: 1, createdAt: -1 });

leaveSchema.index({ organization: 1, manager: 1, status: 1, createdAt: -1 });

leaveSchema.index({ organization: 1, startDate: 1, endDate: 1 });

const Leave = mongoose.model('Leave', leaveSchema);

module.exports = Leave;
