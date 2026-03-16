import ActivityLog from '../models/ActivityLog.js';

export const getActivityLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, action, user, startDate, endDate } = req.query;

    let query = {};

    if (action) {
      query.action = action;
    }

    if (user) {
      query.user = user;
    }

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) {
        query.timestamp.$gte = new Date(startDate);
      }
      if (endDate) {
        query.timestamp.$lte = new Date(endDate);
      }
    }

    const skip = (page - 1) * limit;

    const logs = await ActivityLog.find(query)
      .populate('user', 'name email')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ timestamp: -1 });

    const total = await ActivityLog.countDocuments(query);

    res.status(200).json({
      success: true,
      total,
      pages: Math.ceil(total / limit),
      currentPage: page,
      logs
    });
  } catch (error) {
    next(error);
  }
};

export const getActivityById = async (req, res, next) => {
  try {
    const log = await ActivityLog.findById(req.params.id).populate('user', 'name email');

    if (!log) {
      return res.status(404).json({
        success: false,
        message: 'Activity log not found'
      });
    }

    res.status(200).json({
      success: true,
      log
    });
  } catch (error) {
    next(error);
  }
};

export const deleteActivityLog = async (req, res, next) => {
  try {
    const log = await ActivityLog.findById(req.params.id);

    if (!log) {
      return res.status(404).json({
        success: false,
        message: 'Activity log not found'
      });
    }

    await ActivityLog.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Activity log deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
