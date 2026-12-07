
const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema(
    {
        // Organization name
        name: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            minlength: 3,
            maxlength: 100
        },

        // Organization description
        description: {
            type: String,
            trim: true,
            maxlength: 500
        },

        // Official email
        email: {
            type: String,
            lowercase: true,
            trim: true
        },

        // Organization address
        address: {
            type: String,
            trim: true
        },

        // Assigned Organization Admin
        admin: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null
        },

        // Super Admin who created the organization
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        // Organization status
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

const Organization = mongoose.model(
    'Organization',
    organizationSchema
);

module.exports = Organization;
