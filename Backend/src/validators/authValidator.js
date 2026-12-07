
const { body } = require('express-validator');

// Register validation
const registerValidator = [
    body('firstName')
        .trim()
        .notEmpty()
        .withMessage('First name is required'),

    body('emailId')
        .trim()
        .isEmail()
        .withMessage('Enter a valid email address')
        .normalizeEmail(),

    body('password')
        .isString()
        .isStrongPassword()
        .withMessage('Password must be strong')
];

// Login validation
const loginValidator = [
    body('emailId')
        .trim()
        .isEmail()
        .withMessage('Enter a valid email address')
        .normalizeEmail(),

    body('password')
        .isString()
        .notEmpty()
        .withMessage('Password is required')
];

// Forgot password validation
const forgotPasswordValidator = [
    body('emailId')
        .trim()
        .isEmail()
        .withMessage('Enter a valid email address')
        .normalizeEmail()
];

// Verify OTP validation
const verifyOTPValidator = [
    body('emailId')
        .trim()
        .isEmail()
        .withMessage('Enter a valid email address')
        .normalizeEmail(),

    body('otp')
        .isString()
        .matches(/^\d{6}$/)
        .withMessage('OTP must contain exactly 6 digits')
];

// Reset password validation
const resetPasswordValidator = [
    body('resetToken')
        .isString()
        .notEmpty()
        .withMessage('Reset token is required'),

    body('newPassword')
        .isString()
        .isStrongPassword()
        .withMessage('Password must be strong')
];

// Update email validation
const updateEmailValidator = [
    body('newEmail')
        .trim()
        .isEmail()
        .withMessage('Enter a valid email address')
        .normalizeEmail(),

    body('password')
        .isString()
        .notEmpty()
        .withMessage('Password is required')
];

module.exports = {
    registerValidator,
    loginValidator,
    forgotPasswordValidator,
    verifyOTPValidator,
    resetPasswordValidator,
    updateEmailValidator
};
