
const roleMiddleware = (...allowedRoles) => {
    return (req, res, next) => {
        try {
            // Check authenticated user
            if (!req.result) {
                return res.status(401).json({
                    message: "Authentication required"
                });
            }

            // Check user role
            if (!allowedRoles.includes(req.result.role)) {
                return res.status(403).json({
                    message: "Access denied. You don't have permission."
                });
            }

            next();
        } catch (err) {
            res.status(500).json({
                message: err.message
            });
        }
    };
};

module.exports = roleMiddleware;
