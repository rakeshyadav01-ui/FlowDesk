
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
        // First name (required)
        firstName: {
            type: String,
            required: true,            
            minlength: 3,
            maxlength: 20
        },

        // Last name (optional)
        lastName: {
            type: String,
            minLength:3,
            maxlength: 20
        },

        // Email address
        emailId: {
            type: String,
            required: true,
            unique: true,            
            lowercase: true,
            trim: true
        },

        // Password (will store hashed password)
        password: {
            type: String,
            required: true,
            minlength: 8
        },

        // User role
        role: {
            type: String,
            enum: ['superAdmin', 'admin', 'manager', 'user'],
            default: 'user'
        },

        // Account status
        isActive: {
            type: Boolean,
            default: true
        },
        organization: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization',
            default: null
        },
        department: {
             type: mongoose.Schema.Types.ObjectId,
             ref: 'Department',
             default: null
        },

         resetPasswordOTP: {
             type: String,
             default: null
         },
        resetPasswordOTPExpiry: {
              type: Date,
              default: null
        },
        resetPasswordOTPAttempts: {
              type: Number,
              default: 0
        },
       resetPasswordToken: {
             type: String,
             default: null
        },
       resetPasswordTokenExpiry: {
            type: Date,
            default: null
       },

       tokenVersion: {
             type: Number,
             default: 0
       }, 
       
       resetPasswordOTPLastSentAt: {
             type: Date,
             default: null
        },

        resetPasswordOTPRequestCount: {
             type: Number,
             default: 0
        },

        resetPasswordOTPRequestWindow: {
             type: Date,
             default: null
        },
        profilePhoto: {
            type: String,
            default: null,
        },
        manager: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null
        }

    },

       {
        timestamps: true
       }

);

userSchema.index({ organization: 1, role: 1, createdAt: -1, _id: -1 });
// Create User model
const User = mongoose.model('User', userSchema);

// Export model
module.exports = User;
