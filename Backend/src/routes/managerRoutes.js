
const express = require('express');
const managerRouter = express.Router();

const userMiddleware = require('../middleware/userMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const {
    getManagerOrganization,
    getManagerTeamMembers,
    getManagerDashboard,
    getManagerTasks,
    updateManagerTask,
    deleteManagerTask,
    getOverdueTasks,
     getOrganizationManagers
} = require('../controllers/managerController');

const {
    createTask
} = require('../controllers/taskController');

// Authentication and Manager authorization
managerRouter.use(userMiddleware);
managerRouter.use(roleMiddleware('manager'));

// Manager organization
managerRouter.get('/my-organization', getManagerOrganization);

// Manager team members
managerRouter.get('/team-members', getManagerTeamMembers);

// Manager dashboard
managerRouter.get('/dashboard', getManagerDashboard);
// Get all tasks in Manager's organization
managerRouter.get('/tasks', getManagerTasks);

// Create task
managerRouter.post('/tasks', createTask);
// Update task details
managerRouter.patch('/tasks/:id', updateManagerTask);
// Delete task
managerRouter.delete('/tasks/:id', deleteManagerTask);
// Get overdue tasks
managerRouter.get('/overdue-tasks', getOverdueTasks);
managerRouter.get('/other-managers', getOrganizationManagers);

module.exports = managerRouter;
