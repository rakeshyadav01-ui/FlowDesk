const cloudinary = require('../config/cloudinary');
const User = require('../modules/user');
const bcrypt = require('bcrypt');
const validator = require('validator');

const uploadProfilePhoto = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                message: 'Please select an image',
            });
        }

        const result = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    folder: 'flowdesk/profile-photos',
                    resource_type: 'image',
                },
                (error, result) => {
                    if (error) return reject(error);
                    resolve(result);
                }
            );

            stream.end(req.file.buffer);
        });

        const user = await User.findByIdAndUpdate(
            req.result._id,
            { profilePhoto: result.secure_url },
            { returnDocument: 'after', runValidators: true }
        ).select('-password');

        if (!user) {
            await cloudinary.uploader.destroy(result.public_id);
            return res.status(404).json({
                message: 'User not found',
            });
        }

        return res.status(200).json({
            message: 'Profile photo updated successfully',
            profilePhoto: user.profilePhoto,
        });

    } catch (error) {
        console.error('Profile photo upload error:', error);

        return res.status(500).json({
            message: 'Unable to upload profile photo',
        });
    }
};

const updateProfile = async (req, res) => {
    try {
        const { firstName, lastName } = req.body;

        if (typeof firstName !== 'string' || firstName.trim().length < 3 || firstName.trim().length > 20) {
            return res.status(400).json({
                message: 'First name must be between 3 and 20 characters',
            });
        }

        if (
            lastName !== undefined &&
            lastName !== null &&
            lastName.trim() !== '' &&
            (lastName.trim().length < 3 || lastName.trim().length > 20)
        ) {
            return res.status(400).json({
                message: 'Last name must be between 3 and 20 characters',
            });
        }

        const updatedData = {
            firstName: firstName.trim(),
            lastName: lastName?.trim() || null,
        };

        const user = await User.findByIdAndUpdate(
            req.result._id,
            { $set: updatedData },
            {
                returnDocument: 'after',
                runValidators: true,
            }
        ).select('-password');

        if (!user) {
            return res.status(404).json({
                message: 'User not found',
            });
        }

        return res.status(200).json({
            message: 'Profile updated successfully',
            user: {
                firstName: user.firstName,
                lastName: user.lastName,
                emailId: user.emailId,
                profilePhoto: user.profilePhoto,
            },
        });

    } catch (error) {
        console.error('Profile update error:', error);

        return res.status(500).json({
            message: 'Unable to update profile',
        });
    }
};

const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: 'Current password and new password are required',
            });
        }

        if (!validator.isStrongPassword(newPassword)) {
            return res.status(400).json({
                message: 'Please enter a strong new password',
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                message: 'New password must be different from current password',
            });
        }

        const user = await User.findById(req.result._id);

        if (!user) {
            return res.status(404).json({
                message: 'User not found',
            });
        }

        const isPasswordValid = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: 'Current password is incorrect',
            });
        }

        user.password = await bcrypt.hash(newPassword, 10);

        user.tokenVersion += 1;

        await user.save();

        return res.status(200).json({
            message: 'Password changed successfully. Please login again.',
        });

    } catch (error) {
        console.error('Change password error:', error);

        return res.status(500).json({
            message: 'Unable to change password',
        });
    }
};

module.exports = { uploadProfilePhoto,updateProfile,changePassword,};