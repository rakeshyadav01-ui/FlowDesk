
const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
    {
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            immutable: true
        },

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

        content: {
            type: String,
            required: true,
            trim: true,
            minlength: 1,
            maxlength: 2000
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
        }, 
        isEdited: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

// Efficient conversation queries
messageSchema.index({
    organization: 1,
    sender: 1,
    recipient: 1,
    createdAt: -1
});

// Automatically delete expired messages
messageSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

const Message = mongoose.model('Message', messageSchema);

module.exports = Message;
