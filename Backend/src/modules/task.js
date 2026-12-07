const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },

    description: {
        type: String,
        trim: true
    },

    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    assignedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    organization: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization',
        required: true
    },

    priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium'
    },

    status: {
        type: String,
        enum: ['pending', 'in-progress', 'completed'],
        default: 'pending'
    },

    dueDate: {
        type: Date,
        required: true
    }

}, { timestamps: true });

taskSchema.index({ organization: 1, assignedTo: 1 });
taskSchema.index({ organization: 1, createdAt: -1, _id: -1 });
taskSchema.index({ organization: 1, dueDate: 1 });

const Task = mongoose.model('Task', taskSchema);

module.exports = Task;