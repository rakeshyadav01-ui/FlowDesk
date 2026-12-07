
const express = require('express');
const organizationRouter = express.Router();

const userMiddleware = require('../middleware/userMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const validateRequest = require('../middleware/validateRequest');

const {
    createOrganization,
    getAllOrganizations,
    getOrganizationById,
    updateOrganization,
    updateOrganizationStatus,
    assignOrganizationAdmin,
    removeOrganizationAdmin,
    replaceOrganizationAdmin,
    getEligibleAdmins
} = require('../controllers/organizationController');

const {
    createOrganizationValidator
} = require('../validators/organizationValidator');

// Authentication and Super Admin authorization
organizationRouter.use(userMiddleware);
organizationRouter.use(roleMiddleware('superAdmin'));
organizationRouter.delete('/:id/remove-admin', removeOrganizationAdmin);
organizationRouter.post('/:id/replace-admin', replaceOrganizationAdmin);
// Create organization
organizationRouter.post('/',createOrganizationValidator, validateRequest,createOrganization);

// Get all organizations
organizationRouter.get('/', getAllOrganizations);
// Get eligible users for Admin assignment
organizationRouter.get('/eligible-admins', getEligibleAdmins);
// Get organization by ID
organizationRouter.get('/:id', getOrganizationById);

// Update organization
organizationRouter.patch('/:id', updateOrganization);

// Activate / Deactivate organization
organizationRouter.patch('/:id/status', updateOrganizationStatus);

// Assign organization admin
organizationRouter.post('/:id/assign-admin', assignOrganizationAdmin);

module.exports = organizationRouter;
