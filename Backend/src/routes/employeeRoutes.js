const express = require('express');
const employeeRouter = express.Router();

const userMiddleware = require('../middleware/userMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const {getEmployeeTasks,updateTaskStatus, getEmployeeManager} = require('../controllers/employeeController');

// Authentication and Employee authorization
employeeRouter.use(userMiddleware);
employeeRouter.use(roleMiddleware('user'));

// Get tasks assigned to the logged-in employee
employeeRouter.get('/tasks', getEmployeeTasks);
employeeRouter.patch('/tasks/:id/status', updateTaskStatus);
employeeRouter.get('/manager', getEmployeeManager);

module.exports = employeeRouter;
