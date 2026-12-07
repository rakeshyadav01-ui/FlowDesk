
const redisClient = require('../config/redis');
const crypto = require('crypto');

const otpRateLimiter = async (req, res, next) => {
    try {
        const ip = req.ip || req.socket.remoteAddress;

        // Hash IP address before storing it in Redis
        const hashedIP = crypto
            .createHash('sha256')
            .update(ip)
            .digest('hex');

        const key = `otp:ip:${hashedIP}`;

        // Atomically increment counter and set expiry
        const requestCount = await redisClient.eval(`local count = redis.call('INCR', KEYS[1])if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end return count`,
            {
                keys: [key],
                arguments: ['3600']
            }
        );

        // Maximum 50 requests per IP per hour
        if (requestCount > 50) {
            return res.status(429).json({
                message: "Too many requests from this network. Please try again later."
            });
        }

        next();

    } catch (err) {
        console.error("OTP rate limiter error:", err);

        return res.status(503).json({
            message: "Unable to process request right now"
        });
    }
};

module.exports = otpRateLimiter;
