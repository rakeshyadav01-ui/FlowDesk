const express = require('express');
const router = express.Router();

const userMiddleware = require('../middleware/userMiddleware');
const upload = require('../middleware/upload');

const {uploadProfilePhoto,updateProfile,changePassword} = require('../controllers/profileController');

router.patch('/photo', userMiddleware, upload.single('profilePhoto'), uploadProfilePhoto);
router.patch('/',userMiddleware,updateProfile);
// Change password
router.patch('/change-password', userMiddleware, changePassword);

module.exports = router;