
const express = require('express');
const authRouter =  express.Router();
const roleMiddleware = require("../middleware/roleMiddleware");

const {register, login,logout,updateEmail,forgotPassword,verifyOTP,resetPassword} = require('../controllers/userAuthent')
const userMiddleware = require("../middleware/userMiddleware");
const otpRateLimiter = require('../middleware/otpRateLimiter');
const validateRequest = require('../middleware/validateRequest');

const {registerValidator,loginValidator,forgotPasswordValidator,verifyOTPValidator,resetPasswordValidator,updateEmailValidator} = require('../validators/authValidator');

// Register
authRouter.post('/register',registerValidator,validateRequest,register);
authRouter.post('/login',loginValidator,validateRequest,login);
authRouter.post('/logout', userMiddleware, logout);
authRouter.patch('/update-email', userMiddleware, updateEmailValidator, validateRequest, updateEmail);
authRouter.post('/forgot-password',otpRateLimiter,forgotPasswordValidator,validateRequest,forgotPassword);
authRouter.post('/verify-otp',verifyOTPValidator,validateRequest,verifyOTP);
authRouter.post('/reset-password', resetPasswordValidator,validateRequest,resetPassword);

authRouter.get('/check',userMiddleware,(req,res)=>{

    const reply = {
        firstName: req.result.firstName,
        lastName: req.result.lastName,
        emailId: req.result.emailId,
        _id:req.result._id,
        role:req.result.role,
        profilePhoto: req.result.profilePhoto,
    }

    res.status(200).json({
        user:reply,
        message:"Valid User"
    });
})

authRouter.get('/admin-check',userMiddleware,roleMiddleware('admin', 'superAdmin'),(req, res) => {
        res.status(200).json({
            message: "Welcome Admin",
            role: req.result.role
        });
    }
);

module.exports = authRouter;