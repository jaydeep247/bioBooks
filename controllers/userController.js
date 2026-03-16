import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';

export const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, status } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required'
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists'
      });
    }

    const user = new User({
      name,
      email,
      password,
      role: role || 'user',
      status: status || 'active'
    });

    await user.save();

    // Log activity
    await ActivityLog.create({
      user: req.userId,
      action: 'user_created',
      resource: 'user',
      resourceId: user._id,
      details: `Created user: ${name}`,
      status: 'success'
    });

    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: userResponse
    });
  } catch (error) {
    next(error);
  }
};

export const getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, role, status } = req.query;

    let query = {};

    if (role) {
      query.role = role;
    }

    if (status) {
      query.status = status;
    }

    const skip = (page - 1) * limit;

    const users = await User.find(query)
      .skip(skip)
      .limit(parseInt(limit))
      .select('-password')
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      total,
      pages: Math.ceil(total / limit),
      currentPage: page,
      users
    });
  } catch (error) {
    next(error);
  }
};

export const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const { name, email, role, status, profileImage } = req.body;

    if (email && email !== user.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Email already exists'
        });
      }
    }

    const oldRole = user.role;

    Object.assign(user, {
      name: name || user.name,
      email: email || user.email,
      role: role || user.role,
      status: status || user.status,
      profileImage: profileImage || user.profileImage
    });

    await user.save();

    // Log activity
    if (oldRole !== user.role) {
      await ActivityLog.create({
        user: req.userId,
        action: 'user_role_changed',
        resource: 'user',
        resourceId: user._id,
        details: `Changed role from ${oldRole} to ${user.role}`,
        status: 'success'
      });
    } else {
      await ActivityLog.create({
        user: req.userId,
        action: 'user_updated',
        resource: 'user',
        resourceId: user._id,
        details: `Updated user: ${user.name}`,
        status: 'success'
      });
    }

    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      user: userResponse
    });
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const userName = user.name;

    await User.findByIdAndDelete(req.params.id);

    // Log activity
    await ActivityLog.create({
      user: req.userId,
      action: 'user_deleted',
      resource: 'user',
      resourceId: user._id,
      details: `Deleted user: ${userName}`,
      status: 'success'
    });

    res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
