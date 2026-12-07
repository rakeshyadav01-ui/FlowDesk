
const express = require('express');
const organizationAdminRouter = express.Router();

const userMiddleware = require('../middleware/userMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const {
    getOwnOrganization,
    assignManager,
    registerEmployee,
    assignExistingEmployee,
    getOrganizationEmployees,
    updateEmployee,
    deleteEmployee,
    getOrganizationManagers,
    updateManager,
    removeManager,
    updateMemberStatus,
    getOrganizationTasks,
    getOrganizationTaskSummary,
    getOrganizationOverdueTasks
} = require('../controllers/organizationController');

const {
    createDepartment,
    getDepartments,
    assignDepartmentManager,
    replaceDepartmentManager,
    assignEmployeeToDepartment
} = require('../controllers/departmentController');

// Authentication and role authorization
organizationAdminRouter.use(userMiddleware);
organizationAdminRouter.use(roleMiddleware('admin'));

// Organization Management
organizationAdminRouter.get('/my-organization', getOwnOrganization);

// Employee Management
organizationAdminRouter.patch('/assign-manager', assignManager);
organizationAdminRouter.post('/register-employee', registerEmployee);
organizationAdminRouter.post('/assign-existing-employee', assignExistingEmployee);
organizationAdminRouter.get('/employees', getOrganizationEmployees);
organizationAdminRouter.patch('/employees/:id', updateEmployee);
organizationAdminRouter.delete('/employees/:id', deleteEmployee);

// Manager Management
organizationAdminRouter.get('/managers', getOrganizationManagers);
organizationAdminRouter.patch('/managers/:id', updateManager);
organizationAdminRouter.delete('/managers/:id', removeManager);

// Member Status Management
organizationAdminRouter.patch('/members/:id/status', updateMemberStatus);

// Department Management
organizationAdminRouter.post('/departments', createDepartment);
organizationAdminRouter.get('/departments', getDepartments);

organizationAdminRouter.patch(
    '/departments/assign-manager',
    assignDepartmentManager
);

organizationAdminRouter.patch(
    '/departments/replace-manager',
    replaceDepartmentManager
);

organizationAdminRouter.patch(
    '/departments/assign-employee',
    assignEmployeeToDepartment
);

// Organization Task Management
organizationAdminRouter.get('/tasks', getOrganizationTasks);
organizationAdminRouter.get('/task-summary', getOrganizationTaskSummary);
organizationAdminRouter.get('/overdue-tasks', getOrganizationOverdueTasks);

module.exports = organizationAdminRouter;
