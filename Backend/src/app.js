
const express = require('express');
const app = express();

require('dotenv').config();

const main = require('./config/db');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const redisClient = require('./config/redis');
const helmet = require('helmet');

const profileRouter = require('./routes/profileRoutes');
const authRouter = require('./routes/userAuth');
const organizationRouter = require('./routes/organizationRoutes');
const organizationAdminRouter = require('./routes/organizationAdminRoutes');
const managerRouter = require('./routes/managerRoutes');
const employeeRouter = require('./routes/employeeRoutes');
const leaveRouter = require('./routes/leaveRoutes');
const messageRouter = require('./routes/messageRoutes');

// Port configuration
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
    origin: [
        'http://localhost:5173',
        process.env.FRONTEND_URL
    ].filter(Boolean),
    credentials: true
}));

// Body and cookie middleware
app.use(express.json());
app.use(cookieParser());

// Health check
app.get('/', (req, res) => {
    res.status(200).json({
        message: 'FlowDesk Backend is running'
    });
});

// API routes
app.use('/user', authRouter);
app.use('/organization', organizationRouter);
app.use('/organization-admin', organizationAdminRouter);
app.use('/manager', managerRouter);
app.use('/employee', employeeRouter);
app.use('/profile', profileRouter);
app.use('/leave', leaveRouter);
app.use('/messages', messageRouter);

// Database and Redis connection
const initializeConnection = async () => {
    try {
        await Promise.all([
            main(),
            redisClient.connect()
        ]);

        console.log('Database and Redis connected');

        app.listen(PORT, () => {
            console.log(`Server listening on port ${PORT}`);
        });

    } catch (err) {
        console.error('Server initialization failed:', err);
        process.exit(1);
    }
};

initializeConnection();
