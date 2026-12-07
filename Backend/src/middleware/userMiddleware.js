
const User = require("../modules/user");
const Organization = require("../modules/organization");
const jwt = require('jsonwebtoken');
const redisClient = require('../config/redis');

const userMiddleware = async (req, res, next) => {
    try {
        const { token } = req.cookies;

        if (!token) {
            return res.status(401).json({
                message: "Token is not present"
            });
        }

        const payload = jwt.verify(token, process.env.JWT_KEY);
        const { _id } = payload;

        if (!_id) {
            return res.status(401).json({
                message: "Invalid token"
            });
        }

        const result = await User.findById(_id);

        if (!result) {
            return res.status(401).json({
                message: "User doesn't exist"
            });
        }

        // Check token version
        if (payload.tokenVersion !== result.tokenVersion) {
            return res.status(401).json({
                message: "Session expired. Please login again"
            });
        }

        // Check whether user account is active
        if (!result.isActive) {
            return res.status(403).json({
                message: "Your account has been deactivated"
            });
        }

        // Check whether user's organization is active
        if (result.organization) {
            const organization = await Organization.findById(
                result.organization
            );

            if (!organization) {
                return res.status(403).json({
                    message: "Your organization does not exist"
                });
            }

            if (organization.status !== 'active') {
                return res.status(403).json({
                    message: "Your organization has been deactivated"
                });
            }
        }

        // Check Redis blocked token
        const isBlocked = await redisClient.exists(`token:${token}`);

        if (isBlocked) {
            return res.status(401).json({
                message: "Invalid token"
            });
        }

        req.result = result;
        next();

    } catch (err) {
        return res.status(401).json({
            message: err.message
        });
    }
};

module.exports = userMiddleware;
