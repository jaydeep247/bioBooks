import Category from '../models/Category.js';
import ActivityLog from '../models/ActivityLog.js';

export const createCategory = async (req, res, next) => {
  try {
    const { name, description, icon, color } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required'
      });
    }

    const category = new Category({
      name,
      description,
      icon: icon || '📚',
      color: color || '#10B981'
    });

    await category.save();

    // Log activity
    await ActivityLog.create({
      user: req.userId,
      action: 'category_added',
      resource: 'category',
      resourceId: category._id,
      details: `Added category: ${name}`,
      status: 'success'
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      category
    });
  } catch (error) {
    next(error);
  }
};

export const getCategories = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const skip = (page - 1) * limit;

    const categories = await Category.find()
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ name: 1 });

    const total = await Category.countDocuments();

    res.status(200).json({
      success: true,
      total,
      pages: Math.ceil(total / limit),
      currentPage: page,
      categories
    });
  } catch (error) {
    next(error);
  }
};

export const getCategoryById = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    res.status(200).json({
      success: true,
      category
    });
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    const { name, description, icon, color } = req.body;

    Object.assign(category, {
      name: name || category.name,
      description: description || category.description,
      icon: icon || category.icon,
      color: color || category.color
    });

    await category.save();

    // Log activity
    await ActivityLog.create({
      user: req.userId,
      action: 'category_updated',
      resource: 'category',
      resourceId: category._id,
      details: `Updated category: ${category.name}`,
      status: 'success'
    });

    res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      category
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    const categoryName = category.name;

    await Category.findByIdAndDelete(req.params.id);

    // Log activity
    await ActivityLog.create({
      user: req.userId,
      action: 'category_deleted',
      resource: 'category',
      resourceId: category._id,
      details: `Deleted category: ${categoryName}`,
      status: 'success'
    });

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
