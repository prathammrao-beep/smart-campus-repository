const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { logActivity } = require('../services/activityService');

const signToken = (user, rememberMe = false) => {
  const expiresIn = rememberMe ? '30d' : process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn });
};

const login = async (req, res, next) => {
  try {
    const { email, password, rememberMe = false, expectedRole } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email address and password.',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email address or password.',
      });
    }

    if (expectedRole && user.role !== expectedRole) {
      const portalName = expectedRole === 'admin' ? 'Admin' : 'Student';
      return res.status(403).json({
        success: false,
        message: `This account is not authorized for the ${portalName} Portal. Please use the ${
          user.role === 'admin' ? 'Admin' : 'Student'
        } login page.`,
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact the administrator.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email address or password.',
      });
    }

    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signToken(user, Boolean(rememberMe));

    await logActivity({
      actor: user,
      action: 'USER_LOGIN',
      entityType: 'auth',
      entityId: user._id,
      summary: `${user.fullName} (${user.role}) signed in.`,
    });

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toSafeObject(),
  });
};

const updateProfile = async (req, res, next) => {
  try {
    const allowedFields =
      req.user.role === 'admin'
        ? ['fullName', 'phone', 'bio', 'department', 'designation', 'avatarUrl']
        : ['fullName', 'phone', 'bio', 'avatarUrl'];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
      }
    }

    if (updates.fullName !== undefined && updates.fullName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Full name must be at least 2 characters.',
      });
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    await logActivity({
      actor: updated,
      action: 'PROFILE_UPDATED',
      entityType: 'user',
      entityId: updated._id,
      summary: `${updated.fullName} updated their profile details.`,
    });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: updated.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both current and new passwords.',
      });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.',
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    next(err);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your registered email address.',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    // Always return a generic success message to prevent email enumeration
    if (!user) {
      return res.status(200).json({
        success: true,
        message:
          'If an account matches that email, password reset instructions have been prepared.',
      });
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetTokenHash = tokenHash;
    user.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
    await user.save({ validateBeforeSave: false });

    const response = {
      success: true,
      message:
        'Password reset request recorded. Please use the reset token within 30 minutes (contact your administrator if SMTP is not configured).',
    };

    // Expose devResetToken ONLY in non-production local environments
    if (process.env.NODE_ENV !== 'production') {
      response.devResetToken = rawToken;
    }

    res.status(200).json(response);
  } catch (err) {
    next(err);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Reset token and new password are required.',
      });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.',
      });
    }

    const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');
    const user = await User.findOne({
      resetTokenHash: tokenHash,
      resetTokenExpires: { $gt: new Date() },
    }).select('+resetTokenHash +resetTokenExpires');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Reset token is invalid or has expired.',
      });
    }

    user.password = newPassword;
    user.resetTokenHash = undefined;
    user.resetTokenExpires = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Your password has been reset. You can now sign in with your new password.',
    });
  } catch (err) {
    next(err);
  }
};

const logout = async (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};

module.exports = {
  login,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  logout,
};
