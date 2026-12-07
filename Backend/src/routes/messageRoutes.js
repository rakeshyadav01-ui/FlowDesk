
const express = require('express');
const messageRouter = express.Router();

const userMiddleware = require('../middleware/userMiddleware');

const {
    sendMessage,
    getConversation,
    markMessageRead,
    getConversations,
    deleteMessage,
    editMessage
} = require('../controllers/messageController');

// Authentication
messageRouter.use(userMiddleware);

// Send message
messageRouter.post('/send/:recipientId', sendMessage);

// Get all conversations
messageRouter.get('/conversations', getConversations);

// Mark message as read
messageRouter.patch('/:messageId/read', markMessageRead);


// Get single conversation
messageRouter.get('/:userId', getConversation);

// Delete individual message
messageRouter.delete('/:messageId', deleteMessage);
// Edit individual message
messageRouter.patch('/:messageId/edit', editMessage);

module.exports = messageRouter;
