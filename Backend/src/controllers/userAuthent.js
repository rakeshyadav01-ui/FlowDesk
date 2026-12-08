
const redisClient = require("../config/redis");
const User = require('../modules/user');
const validate = require('../utils/validator');
const bcrypt = require('bcrypt');
const validator = require('validator');
const jwt = require('jsonwebtoken');
const generateOTP = require('../utils/otpGenerator');
const transporter = require('../config/email');
const crypto = require('crypto');

const register = async (req, res) => {
    try {
        const { firstName, lastName, emailId, password } = req.body;

        // Validate only the permitted registration fields
        validate({ firstName, emailId, password });

        // Check whether email already exists
        const existingUser = await User.findOne({ emailId });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create a normal, unassigned Employee
        const user = await User.create({
            firstName,
            lastName,
            emailId,
            password: hashedPassword,
            role: 'user',
            organization: null
        });

        const token = jwt.sign(
            {
                _id: user._id,
                emailId: user.emailId,
                role: user.role
            },
            process.env.JWT_KEY,
            { expiresIn: 60 * 60 }
        );

        const reply = {
            firstName: user.firstName,
            emailId: user.emailId,
            _id: user._id,
            role: user.role
        };

        res.cookie('token', token, {
            httpOnly: true,
            secure: true,
            sameSite: 'none',
            path: '/',
            maxAge: 60 * 60 * 1000
        });

        return res.status(201).json({
            user: reply,
            message: "Register Successfully"
        });

    } catch (err) {
        return res.status(400).json({
            message: err.message
        });
    }
};


const login = async (req, res) => {
    try {
        const { emailId, password } = req.body;

        if (!emailId || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const normalizedEmail = emailId.trim().toLowerCase();

        // Create a hashed Redis key for this email
        const hashedEmail = crypto
            .createHash('sha256')
            .update(normalizedEmail)
            .digest('hex');

        const loginKey = `login:failed:${hashedEmail}`;

        // Check failed login attempts
        const attempts = Number(
            await redisClient.get(loginKey) || 0
        );

        if (attempts >= 5) {
            return res.status(429).json({
                message: "Too many failed login attempts. Try again after 15 minutes."
            });
        }

        const user = await User.findOne({
            emailId: normalizedEmail
        });

        // Check whether account exists and is active
        if (!user) {
            // Handle unknown email as a failed attempt
            const count = await redisClient.eval(
                `
                local count = redis.call('INCR', KEYS[1])

                if count == 1 then
                    redis.call('EXPIRE', KEYS[1], ARGV[1])
                end

                return count
                `,
                {
                    keys: [loginKey],
                    arguments: ['900']
                }
            );

            return res.status(count >= 5 ? 429 : 401).json({
                message: count >= 5
                    ? "Too many failed login attempts. Try again after 15 minutes."
                    : "Invalid Credentials"
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                message: "Your account has been deactivated"
            });
        }

        const match = await bcrypt.compare(
            password,
            user.password
        );

        if (!match) {
            // Atomically increment failed attempts
            const count = await redisClient.eval(
                `
                local count = redis.call('INCR', KEYS[1])

                if count == 1 then
                    redis.call('EXPIRE', KEYS[1], ARGV[1])
                end

                return count
                `,
                {
                    keys: [loginKey],
                    arguments: ['900']
                }
            );

            return res.status(count >= 5 ? 429 : 401).json({
                message: count >= 5
                    ? "Too many failed login attempts. Try again after 15 minutes."
                    : "Invalid Credentials"
            });
        }

        // Clear failed attempts after successful login
        await redisClient.del(loginKey);

        const reply = {
            firstName: user.firstName,
            emailId: user.emailId,
            _id: user._id,
            role: user.role
        };

        const token = jwt.sign(
            {
                _id: user._id,
                emailId: user.emailId,
                role: user.role,
                tokenVersion: user.tokenVersion
            },
            process.env.JWT_KEY,
            {
                expiresIn: 60 * 60
            }
        );

        res.cookie('token', token, {
            httpOnly: true,
            secure: true,
            sameSite: 'none',
            path: '/',
            maxAge: 60 * 60 * 1000
        });

        return res.status(200).json({
            user: reply,
            message: "Login Successfully"
        });

    } catch (err) {
        console.error("Login error:", err);

        return res.status(500).json({
            message: "Unable to process login"
        });
    }
};

// logOut feature


const logout = async (req, res) => {
    try {
        const { token } = req.cookies;

        if (!token) {
            return res.status(400).json({
                message: "Token is not present"
            });
        }

        // Verify JWT before blocking it
        const payload = jwt.verify(token, process.env.JWT_KEY);

        // Calculate remaining token lifetime
        const remainingTime = payload.exp - Math.floor(Date.now() / 1000);

        if (remainingTime > 0) {
            // Block token in Redis until it expires
            await redisClient.set(
                `token:${token}`,
                'Blocked',
                {
                    EX: remainingTime
                }
            );
        }

        // Clear authentication cookie
        res.clearCookie('token', {
            httpOnly: true,
            secure: true,
            sameSite: 'none',
            path: '/'});

        return res.status(200).json({
            message: "Logged out successfully"
        });

    } catch (err) {
        res.clearCookie('token');

        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};


const updateEmail = async (req, res) => {
    try {
        const { newEmail, password } = req.body;

        // Validate required fields
        if (!newEmail || !password) {
            return res.status(400).json({
                message: "New email and password are required"
            });
        }

        // Validate email format
        if (!validator.isEmail(newEmail)) {
            return res.status(400).json({
                message: "Invalid email format"
            });
        }

        // Find logged-in user
        const user = await User.findById(req.result._id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // Verify current password
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                message: "Incorrect password"
            });
        }

        // Normalize new email
        const normalizedEmail = newEmail.trim().toLowerCase();

        // Check whether email is already registered
        const existingUser = await User.findOne({
            emailId: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        // Update email
        user.emailId = normalizedEmail;
        await user.save();

        return res.status(200).json({
            message: "Email updated successfully"
        });

    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        return res.status(500).json({
            message: err.message
        });
    }
};


const forgotPassword = async (req, res) => {
    try {
        const { emailId } = req.body;

        if (!emailId) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        if (!validator.isEmail(emailId)) {
            return res.status(400).json({
                message: "Invalid email format"
            });
        }

        const normalizedEmail = emailId.trim().toLowerCase();

        const user = await User.findOne({
            emailId: normalizedEmail
        });

        if (!user) {
            return res.status(200).json({
                message: "If the account exists, an OTP has been sent"
            });
        }

        const now = new Date();

        const cooldownBefore = new Date(now.getTime() - 60 * 1000);
        const hourBefore = new Date(now.getTime() - 60 * 60 * 1000);

        const otp = generateOTP();

        const hashedOTP = crypto
            .createHash('sha256')
            .update(otp)
            .digest('hex');

        // Check cooldown and hourly limit atomically
    const updatedUser = await User.findOneAndUpdate(
    {
        _id: user._id,

        $expr: {
            $and: [
                // Check 60-second cooldown
                {
                    $or: [
                        {
                            $eq: [
                                { $ifNull: ["$resetPasswordOTPLastSentAt", null] },
                                null
                            ]
                        },
                        {
                            $lte: [
                                "$resetPasswordOTPLastSentAt",
                                cooldownBefore
                            ]
                        }
                    ]
                },

                // Check hourly request limit
                {
                    $or: [
                        {
                            $eq: [
                                { $ifNull: ["$resetPasswordOTPRequestWindow", null] },
                                null
                            ]
                        },
                        {
                            $lte: [
                                "$resetPasswordOTPRequestWindow",
                                hourBefore
                            ]
                        },
                        {
                            $lt: [
                                { $ifNull: ["$resetPasswordOTPRequestCount", 0] },
                                5
                            ]
                        }
                    ]
                }
            ]
        }
    },

    [
        {
            $set: {
                resetPasswordOTP: hashedOTP,

                resetPasswordOTPExpiry:
                    new Date(now.getTime() + 5 * 60 * 1000),

                resetPasswordOTPAttempts: 0,

                resetPasswordOTPLastSentAt: now,

                resetPasswordOTPRequestWindow: {
                    $cond: [
                        {
                            $or: [
                                {
                                    $eq: [
                                        { $ifNull: ["$resetPasswordOTPRequestWindow", null] },
                                        null
                                    ]
                                },
                                {
                                    $lte: [
                                        "$resetPasswordOTPRequestWindow",
                                        hourBefore
                                    ]
                                }
                            ]
                        },
                        now,
                        "$resetPasswordOTPRequestWindow"
                    ]
                },

                resetPasswordOTPRequestCount: {
                    $cond: [
                        {
                            $or: [
                                {
                                    $eq: [
                                        { $ifNull: ["$resetPasswordOTPRequestWindow", null] },
                                        null
                                    ]
                                },
                                {
                                    $lte: [
                                        "$resetPasswordOTPRequestWindow",
                                        hourBefore
                                    ]
                                }
                            ]
                        },
                        1,
                        {
                            $add: [
                                { $ifNull: ["$resetPasswordOTPRequestCount", 0] },
                                1
                            ]
                        }
                    ]
                }
            }
        }
    ],

    {
        returnDocument: 'after',
        updatePipeline: true
    }
);

        if (!updatedUser) {
            return res.status(429).json({
                message: "OTP request limit reached or cooldown active. Please try again later"
            });
        }

        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: updatedUser.emailId,
            subject: "FlowDesk Password Reset OTP",
            text: `Your FlowDesk password reset OTP is ${otp}. It expires in 5 minutes. Do not share this OTP with anyone.`
        });

        return res.status(200).json({
            message: "If the account exists, an OTP has been sent"
        });

    } catch (err) {
        console.error("Forgot password error:", err);

        return res.status(500).json({
            message: "Unable to process password reset request"
        });
    }
};



const verifyOTP = async (req, res) => {
    try {
        const { emailId, otp } = req.body;

        if (!emailId || !otp) {
            return res.status(400).json({
                message: "Email and OTP are required"
            });
        }

        if (!/^\d{6}$/.test(otp)) {
            return res.status(400).json({
                message: "Invalid OTP format"
            });
        }

        const normalizedEmail = emailId.trim().toLowerCase();

        const hashedOTP = crypto
            .createHash('sha256')
            .update(otp)
            .digest('hex');

        // Find user with a valid, unexpired OTP
        const user = await User.findOne({
            emailId: normalizedEmail,
            resetPasswordOTP: { $ne: null },
            resetPasswordOTPExpiry: { $gt: new Date() },
            resetPasswordOTPAttempts: { $lt: 5 }
        });

        if (!user) {
            return res.status(400).json({
                message: "Invalid or expired OTP"
            });
        }

        // Incorrect OTP: atomically increment attempts
        if (hashedOTP !== user.resetPasswordOTP) {

            const updatedUser = await User.findOneAndUpdate(
                {
                    _id: user._id,
                    resetPasswordOTP: user.resetPasswordOTP,
                    resetPasswordOTPExpiry: { $gt: new Date() },
                    resetPasswordOTPAttempts: { $lt: 5 }
                },
                {
                    $inc: {
                        resetPasswordOTPAttempts: 1
                    }
                },
                {
                    returnDocument: 'after'
                }
            );

            if (!updatedUser) {
                return res.status(429).json({
                    message: "Too many incorrect attempts. Request a new OTP"
                });
            }

            return res.status(400).json({
                message: "Incorrect OTP"
            });
        }

        // Correct OTP: generate a reset token
        const resetToken = crypto.randomBytes(32).toString('hex');

        const hashedToken = crypto
            .createHash('sha256')
            .update(resetToken)
            .digest('hex');

        // Atomically consume OTP and create reset token
        const verifiedUser = await User.findOneAndUpdate(
            {
                _id: user._id,
                resetPasswordOTP: hashedOTP,
                resetPasswordOTPExpiry: { $gt: new Date() },
                resetPasswordOTPAttempts: { $lt: 5 }
            },
            {
                $set: {
                    resetPasswordToken: hashedToken,
                    resetPasswordTokenExpiry:
                        new Date(Date.now() + 10 * 60 * 1000),

                    resetPasswordOTP: null,
                    resetPasswordOTPExpiry: null,
                    resetPasswordOTPAttempts: 0
                }
            },
            {
                returnDocument: 'after'
            }
        );

        if (!verifiedUser) {
            return res.status(400).json({
                message: "Invalid or expired OTP"
            });
        }

        return res.status(200).json({
            message: "OTP verified successfully",
            resetToken
        });

    } catch (err) {
        console.error("Verify OTP error:", err);

        return res.status(500).json({
            message: "Unable to verify OTP"
        });
    }
};



const resetPassword = async (req, res) => {
    try {
        const { resetToken, newPassword } = req.body;

        if (!resetToken || !newPassword) {
            return res.status(400).json({
                message: "Reset token and new password are required"
            });
        }

        if (!validator.isStrongPassword(newPassword)) {
            return res.status(400).json({
                message: "Weak password"
            });
        }

        // Hash the reset token
        const hashedToken = crypto
            .createHash('sha256')
            .update(resetToken)
            .digest('hex');

        // Hash the new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Atomically consume the reset token and update password
        const user = await User.findOneAndUpdate(
            {
                resetPasswordToken: hashedToken,
                resetPasswordTokenExpiry: { $gt: new Date() }
            },
            {
                $set: {
                    password: hashedPassword,
                    resetPasswordToken: null,
                    resetPasswordTokenExpiry: null,
                    resetPasswordOTP: null,
                    resetPasswordOTPExpiry: null,
                    resetPasswordOTPAttempts: 0
                },
                $inc: {
                    tokenVersion: 1
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!user) {
            return res.status(400).json({
                message: "Invalid or expired reset token"
            });
        }

        return res.status(200).json({
            message: "Password reset successfully"
        });

    } catch (err) {
        console.error("Reset password error:", err);

        return res.status(500).json({
            message: "Unable to reset password"
        });
    }
};



module.exports = { register, login,logout, updateEmail, forgotPassword,verifyOTP, resetPassword};
