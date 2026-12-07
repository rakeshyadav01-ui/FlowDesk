
const express = require('express');
const leaveRouter = express.Router();

const userMiddleware = require('../middleware/userMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const {
    applyLeave,
    getMyLeaves,
    cancelLeave,
    getTeamLeaves,
    reviewLeave
} = require('../controllers/leaveController');

// Authentication for all leave routes
leaveRouter.use(userMiddleware);

// Employee routes
leaveRouter.post(
    '/apply',
    roleMiddleware('user'),
    applyLeave
);

leaveRouter.get(
    '/my',
    roleMiddleware('user'),
    getMyLeaves
);

leaveRouter.patch(
    '/:id/cancel',
    roleMiddleware('user'),
    cancelLeave
);

// Manager route
leaveRouter.get(
    '/team',
    roleMiddleware('manager'),
    getTeamLeaves
);
leaveRouter.patch(
    '/:id/review',
    roleMiddleware('manager'),
    reviewLeave
);

module.exports = leaveRouter;
