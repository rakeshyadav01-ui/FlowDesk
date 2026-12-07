
const { body, param } = require('express-validator');

// Create organization validation
const createOrganizationValidator = [
    body('name')
        .isString()
        .trim()
        .notEmpty()
        .withMessage('Organization name is required')
        .bail()
        .isLength({ min: 3, max: 100 })
        .withMessage('Organization name must be between 3 and 100 characters'),

    body('description')
        .optional()
        .isString()
        .withMessage('Description must be a string')
        .trim(),

    body('email')
        .optional()
        .isEmail()
        .withMessage('Enter a valid organization email')
        .normalizeEmail(),

    body('address')
        .optional()
        .isString()
        .withMessage('Address must be a string')
        .trim()
];

module.exports = {
    createOrganizationValidator
};
