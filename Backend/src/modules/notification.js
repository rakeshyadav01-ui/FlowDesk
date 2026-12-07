
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
    {
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            immutable: true
        },

        organization: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization',
            required: true,
            immutable: true
        },

        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null,
            immutable: true
        },

        type: {
            type: String,
            enum: [
                'new_message',
                'leave_applied',
                'leave_approved',
                'leave_rejected',
                'task_assigned',
                'task_status_updated'
            ],
            required: true
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 300
        },

        relatedId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null
        },

        isRead: {
            type: Boolean,
            default: false
        },

        readAt: {
            type: Date,
            default: null
        },

        expiresAt: {
            type: Date,
            required: true
        }
    },
    {
        timestamps: true
    }
);

// Efficient notification listing
notificationSchema.index({
    recipient: 1,
    organization: 1,
    createdAt: -1
});

// Automatically delete expired notifications
notificationSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

const Notification = mongoose.model(
    'Notification',
    notificationSchema
);

module.exports = Notification;

