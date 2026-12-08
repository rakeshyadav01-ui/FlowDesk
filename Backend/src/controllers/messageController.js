
const mongoose = require('mongoose');
const Message = require('../modules/message');
const User = require('../modules/user');
const Department = require('../modules/department');

// Check whether sender is allowed to message recipient
const canSendMessage = async (sender, recipient) => {
    // Both users must be active and belong to the same organization
    if (
        !sender.isActive ||
        !recipient.isActive ||
        !sender.organization ||
        !recipient.organization ||
        sender.organization.toString() !== recipient.organization.toString()
    ) {
        return false;
    }

    // Employee -> assigned manager
    if (sender.role === 'user' && recipient.role === 'manager') {
        const department = await Department.findOne({
            _id: sender.department,
            organization: sender.organization,
            manager: recipient._id,
            status: 'active'
        });

        return Boolean(department);
    }

    // Manager -> employee in their own department
    if (sender.role === 'manager' && recipient.role === 'user') {
        const department = await Department.findOne({
            _id: sender.department,
            organization: sender.organization,
            manager: sender._id,
            status: 'active'
        });

        return Boolean(
            department &&
            recipient.department &&
            recipient.department.toString() === department._id.toString()
        );
    }

    // Manager -> selected manager in same organization
    if (sender.role === 'manager' && recipient.role === 'manager') {
        return true;
    }

    return false;
};


// Send message
const sendMessage = async (req, res) => {
    try {
        const senderId = req.result._id;
        const organizationId = req.result.organization;
        const { recipientId } = req.params;
        const { content } = req.body || {};

        // 1. Validate recipient ID
        if (!mongoose.Types.ObjectId.isValid(recipientId)) {
            return res.status(400).json({
                message: 'Invalid recipient ID'
            });
        }

        // 2. Validate message content
        if (
            typeof content !== 'string' ||
            !content.trim() ||
            content.trim().length > 2000
        ) {
            return res.status(400).json({
                message: 'Message must contain between 1 and 2000 characters'
            });
        }

        // 3. Find recipient in the same organization
        const recipient = await User.findOne({
            _id: recipientId,
            organization: organizationId,
            isActive: true
        }).select('_id role organization department isActive');

        if (!recipient) {
            return res.status(404).json({
                message: 'Recipient not found'
            });
        }

        // 4. Validate sender-recipient communication permission
        const sender = {
            _id: senderId,
            role: req.result.role,
            organization: organizationId,
            department: req.result.department,
            isActive: req.result.isActive
        };

        const allowed = await canSendMessage(sender, recipient);

        if (!allowed) {
            return res.status(403).json({
                message: 'You are not allowed to message this user'
            });
        }

        // 5. Set initial expiry to 5 days
        const expiresAt = new Date(
            Date.now() + 5 * 24 * 60 * 60 * 1000
        );

        // 6. Create message
        const message = await Message.create({
            sender: senderId,
            recipient: recipient._id,
            organization: organizationId,
            content: content.trim(),
            expiresAt
        });

        return res.status(201).json({
            message: 'Message sent successfully',
            data: message
        });

    } catch (err) {
        console.error('Send Message Error:', err);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};


// Get conversation between logged-in user and another user
const getConversation = async (req, res) => {
    try {
        const currentUserId = req.result._id;
        const { userId } = req.params;

        // 1. Validate user ID
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: 'Invalid user ID'
            });
        }

        // 2. Prevent opening a conversation with yourself
        if (currentUserId.toString() === userId) {
            return res.status(400).json({
                message: 'You cannot open a conversation with yourself'
            });
        }

        // 3. Get both users from the same organization
        const currentUser = await User.findOne({
            _id: currentUserId,
            isActive: true
        }).select('_id role organization department isActive');

        const otherUser = await User.findOne({
            _id: userId,
            organization: req.result.organization,
            isActive: true
        }).select('_id firstName lastName role organization department isActive');

        if (!currentUser || !otherUser) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        // 4. Check communication permission in either direction
        const allowed =
            await canSendMessage(currentUser, otherUser) ||
            await canSendMessage(otherUser, currentUser);

        if (!allowed) {
            return res.status(403).json({
                message: 'You are not allowed to view this conversation'
            });
        }

        // 5. Pagination
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(
            100,
            Math.max(1, parseInt(req.query.limit, 10) || 50)
        );
        const skip = (page - 1) * limit;

        // 6. Find messages in both directions
        const filter = {
            organization: currentUser.organization,
            $or: [
                {
                    sender: currentUserId,
                    recipient: userId
                },
                {
                    sender: userId,
                    recipient: currentUserId
                }
            ]
        };

        const [messages, totalMessages] = await Promise.all([
            Message.find(filter)
                .sort({ createdAt: 1 })
                .skip(skip)
                .limit(limit)
                .populate('sender', 'firstName lastName role')
                .populate('recipient', 'firstName lastName role'),

            Message.countDocuments(filter)
        ]);

        return res.status(200).json({
            message: 'Conversation fetched successfully',
            data: {
                otherUser: {
                    _id: otherUser._id,
                    firstName: otherUser.firstName,
                    lastName: otherUser.lastName,
                    role: otherUser.role
                },
                messages,
                pagination: {
                    totalMessages,
                    currentPage: page,
                    totalPages: Math.ceil(totalMessages / limit),
                    limit
                }
            }
        });

    } catch (err) {
        console.error('Get Conversation Error:', err);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};


const markMessageRead = async (req, res) => {
    try {
        const userId = req.result._id;
        const organizationId = req.result.organization;
        const { messageId } = req.params;

        // 1. Validate message ID
        if (!mongoose.Types.ObjectId.isValid(messageId)) {
            return res.status(400).json({
                message: 'Invalid message ID'
            });
        }

        // 2. Set expiry to 3 days after reading
        const expiresAt = new Date(
            Date.now() + 3 * 24 * 60 * 60 * 1000
        );

        // 3. Only the recipient can mark the message as read
        const message = await Message.findOneAndUpdate(
            {
                _id: messageId,
                recipient: userId,
                organization: organizationId,
                isRead: false
            },
            {
                $set: {
                    isRead: true,
                    readAt: new Date(),
                    expiresAt
                }
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        if (!message) {
            // Check whether the message exists and was already read
            const existingMessage = await Message.findOne({
                _id: messageId,
                recipient: userId,
                organization: organizationId
            });

            if (!existingMessage) {
                return res.status(404).json({
                    message: 'Message not found or you are not the recipient'
                });
            }

            return res.status(200).json({
                message: 'Message has already been read'
            });
        }

        return res.status(200).json({
            message: 'Message marked as read successfully',
            data: message
        });

    } catch (err) {
        console.error('Mark Message Read Error:', err);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};



const getConversations = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(
            100,
            Math.max(1, parseInt(req.query.limit, 10) || 20)
        );

        const skip = (page - 1) * limit;

        // Check whether the user belongs to an organization
        if (!req.result.organization) {
            return res.status(200).json({
                message: 'Conversations fetched successfully',
                data: {
                    conversations: [],
                    pagination: {
                        totalConversations: 0,
                        currentPage: page,
                        totalPages: 0,
                        limit
                    }
                }
            });
        }

        const currentUserId = new mongoose.Types.ObjectId(
            req.result._id.toString()
        );

        const organizationId = new mongoose.Types.ObjectId(
            req.result.organization.toString()
        );

        // Find messages involving the logged-in user
        const basePipeline = [
            {
                $match: {
                    organization: organizationId,
                    $or: [
                        { sender: currentUserId },
                        { recipient: currentUserId }
                    ]
                }
            },
            {
                $addFields: {
                    otherUserId: {
                        $cond: [
                            { $eq: ['$sender', currentUserId] },
                            '$recipient',
                            '$sender'
                        ]
                    }
                }
            },
            {
                $sort: { createdAt: -1 }
            },
            {
                $group: {
                    _id: '$otherUserId',
                    lastMessage: { $first: '$$ROOT' },
                    unreadCount: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $eq: ['$recipient', currentUserId] },
                                        { $eq: ['$isRead', false] }
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    }
                }
            }
        ];

        // Fetch conversations and total count
        const [conversations, countResult] = await Promise.all([
            Message.aggregate([
                ...basePipeline,
                {
                    $lookup: {
                        from: 'users',
                        localField: '_id',
                        foreignField: '_id',
                        as: 'otherUser'
                    }
                },
                {
                    $unwind: '$otherUser'
                },
                {
                    $match: {
                        'otherUser.organization': organizationId,
                        'otherUser.isActive': true
                    }
                },
                {
                    $sort: { 'lastMessage.createdAt': -1 }
                },
                {
                    $skip: skip
                },
                {
                    $limit: limit
                },
                {
                    $project: {
                        _id: 0,
                        otherUser: {
                            _id: '$otherUser._id',
                            firstName: '$otherUser.firstName',
                            lastName: '$otherUser.lastName',
                            role: '$otherUser.role'
                        },
                        lastMessage: 1,
                        unreadCount: 1
                    }
                }
            ]),

            Message.aggregate([
                ...basePipeline,
                {
                    $lookup: {
                        from: 'users',
                        localField: '_id',
                        foreignField: '_id',
                        as: 'otherUser'
                    }
                },
                {
                    $unwind: '$otherUser'
                },
                {
                    $match: {
                        'otherUser.organization': organizationId,
                        'otherUser.isActive': true
                    }
                },
                {
                    $count: 'total'
                }
            ])
        ]);

        const totalConversations = countResult[0]?.total || 0;

        return res.status(200).json({
            message: 'Conversations fetched successfully',
            data: {
                conversations,
                pagination: {
                    totalConversations,
                    currentPage: page,
                    totalPages: Math.ceil(totalConversations / limit),
                    limit
                }
            }
        });

    } catch (err) {
        console.error('Get Conversations Error:', err);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};



const deleteMessage = async (req, res) => {
    try {
        const userId = req.result._id;
        const organizationId = req.result.organization;
        const { messageId } = req.params;

        // 1. Validate message ID
        if (!mongoose.Types.ObjectId.isValid(messageId)) {
            return res.status(400).json({
                message: 'Invalid message ID'
            });
        }

        // 2. Only the sender can delete their own message
        const deletedMessage = await Message.findOneAndDelete({
            _id: messageId,
            sender: userId,
            organization: organizationId
        });

        if (!deletedMessage) {
            return res.status(404).json({
                message: 'Message not found or you cannot delete this message'
            });
        }

        return res.status(200).json({
            message: 'Message deleted successfully'
        });

    } catch (err) {
        console.error('Delete Message Error:', err);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};


const editMessage = async (req, res) => {
    try {
        const userId = req.result._id;
        const organizationId = req.result.organization;
        const { messageId } = req.params;
        const { content } = req.body || {};

        // 1. Validate message ID
        if (!mongoose.Types.ObjectId.isValid(messageId)) {
            return res.status(400).json({
                message: 'Invalid message ID'
            });
        }

        // 2. Validate updated content
        if (
            typeof content !== 'string' ||
            !content.trim() ||
            content.trim().length > 2000
        ) {
            return res.status(400).json({
                message: 'Message must contain between 1 and 2000 characters'
            });
        }

        // 3. Only sender can edit their own message
        const updatedMessage = await Message.findOneAndUpdate(
            {
                _id: messageId,
                sender: userId,
                organization: organizationId
            },
            {
                $set: {
                    content: content.trim(),
                    isEdited: true
                }
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        if (!updatedMessage) {
            return res.status(404).json({
                message: 'Message not found or you cannot edit this message'
            });
        }

        return res.status(200).json({
            message: 'Message updated successfully',
            data: updatedMessage
        });

    } catch (err) {
        console.error('Edit Message Error:', err);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};


module.exports = {
    sendMessage,
    getConversation,
    markMessageRead,
    getConversations,
    deleteMessage,
    editMessage
};
