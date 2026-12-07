
const express = require('express');
const app = express();

require('dotenv').config();

const main = require('./config/db');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const redisClient = require('./config/redis');
const helmet = require('helmet');
const profileRouter = require('./routes/profileRoutes');
// Routes
const authRouter = require('./routes/userAuth');
const organizationRouter = require('./routes/organizationRoutes');
const organizationAdminRouter = require('./routes/organizationAdminRoutes');
const managerRouter = require('./routes/managerRoutes');
const employeeRouter = require('./routes/employeeRoutes');
const leaveRouter = require('./routes/leaveRoutes');
const messageRouter = require('./routes/messageRoutes');

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true
}));

// Body and cookie middleware
app.use(express.json());
app.use(cookieParser());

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
const InitalizeConnection = async () => {
    try {
        await Promise.all([
            main(),
            redisClient.connect()
        ]);

        console.log('DB Connected');

        app.listen(process.env.PORT, () => {
            console.log('Server listening at port number: ' + process.env.PORT);
        });

    } catch (err) {
        console.log('Error:', err);
    }
};

InitalizeConnection();
