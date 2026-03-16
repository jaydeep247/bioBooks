import Book from '../models/Book.js';
import Category from '../models/Category.js';
import ActivityLog from '../models/ActivityLog.js';
import User from '../models/User.js';

export const createBook = async (req, res, next) => {
  try {
    const { title, author, description, category, isbn, publisher, publicationDate, pages, language, tags } = req.body;

    if (!title || !author || !description || !category) {
      return res.status(400).json({
        success: false,
        message: 'Title, author, description, and category are required'
      });
    }

    // Check if category exists
    const categoryExists = await Category.findById(category);
    if (!categoryExists) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // Handle file uploads
    let coverImage = 'https://via.placeholder.com/300x400?text=Book+Cover';
    let pdfFile = 'uploads/default.pdf';

    if (req.files) {
      if (req.files.coverImage && req.files.coverImage[0]) {
        coverImage = req.files.coverImage[0].path;
      }
      if (req.files.pdfFile && req.files.pdfFile[0]) {
        pdfFile = req.files.pdfFile[0].path;
      }
    }

    const book = new Book({
      title,
      author,
      description,
      category,
      isbn,
      publisher,
      publicationDate,
      pages,
      language,
      coverImage,
      pdfFile,
      tags: tags ? (Array.isArray(tags) ? tags : JSON.parse(tags)) : [],
      addedBy: req.userId,
      status: 'published'
    });

    await book.save();
    await book.populate('category');

    // Update category book count
    await Category.findByIdAndUpdate(category, {
      $inc: { bookCount: 1 }
    });

    // Log activity
    await ActivityLog.create({
      user: req.userId,
      action: 'book_added',
      resource: 'book',
      resourceId: book._id,
      details: `Added book: ${title}`,
      status: 'success'
    });

    res.status(201).json({
      success: true,
      message: 'Book added successfully',
      book
    });
  } catch (error) {
    next(error);
  }
};

export const getBooks = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, category, search, status = 'published' } = req.query;

    let query = { status };

    if (category) {
      query.category = category;
    }

    if (search) {
      query.$text = { $search: search };
    }

    const skip = (page - 1) * limit;

    const books = await Book.find(query)
      .populate('category')
      .populate('addedBy', 'name email')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Book.countDocuments(query);

    res.status(200).json({
      success: true,
      total,
      pages: Math.ceil(total / limit),
      currentPage: page,
      books
    });
  } catch (error) {
    next(error);
  }
};

export const getBookById = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id)
      .populate('category')
      .populate('addedBy', 'name email');

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found'
      });
    }

    // Increment views
    book.views += 1;
    await book.save();

    // Log activity
    if (req.userId) {
      await ActivityLog.create({
        user: req.userId,
        action: 'book_viewed',
        resource: 'book',
        resourceId: book._id,
        status: 'success'
      });
    }

    res.status(200).json({
      success: true,
      book
    });
  } catch (error) {
    next(error);
  }
};

export const updateBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found'
      });
    }

    const { title, author, description, category, isbn, publisher, publicationDate, pages, language, tags, status } = req.body;

    if (category && category !== book.category.toString()) {
      const categoryExists = await Category.findById(category);
      if (!categoryExists) {
        return res.status(404).json({
          success: false,
          message: 'Category not found'
        });
      }

      // Update old category count
      await Category.findByIdAndUpdate(book.category, {
        $inc: { bookCount: -1 }
      });

      // Update new category count
      await Category.findByIdAndUpdate(category, {
        $inc: { bookCount: 1 }
      });
    }

    Object.assign(book, {
      title: title || book.title,
      author: author || book.author,
      description: description || book.description,
      category: category || book.category,
      isbn: isbn || book.isbn,
      publisher: publisher || book.publisher,
      publicationDate: publicationDate || book.publicationDate,
      pages: pages || book.pages,
      language: language || book.language,
      tags: tags || book.tags,
      status: status || book.status
    });

    await book.save();
    await book.populate('category');

    // Log activity
    await ActivityLog.create({
      user: req.userId,
      action: 'book_updated',
      resource: 'book',
      resourceId: book._id,
      details: `Updated book: ${book.title}`,
      status: 'success'
    });

    res.status(200).json({
      success: true,
      message: 'Book updated successfully',
      book
    });
  } catch (error) {
    next(error);
  }
};

export const deleteBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found'
      });
    }

    const bookTitle = book.title;

    // Update category count
    await Category.findByIdAndUpdate(book.category, {
      $inc: { bookCount: -1 }
    });

    await Book.findByIdAndDelete(req.params.id);

    // Log activity
    await ActivityLog.create({
      user: req.userId,
      action: 'book_deleted',
      resource: 'book',
      resourceId: book._id,
      details: `Deleted book: ${bookTitle}`,
      status: 'success'
    });

    res.status(200).json({
      success: true,
      message: 'Book deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const downloadBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found'
      });
    }

    // Increment downloads
    book.downloads += 1;
    await book.save();

    // Log activity
    if (req.userId) {
      await ActivityLog.create({
        user: req.userId,
        action: 'book_downloaded',
        resource: 'book',
        resourceId: book._id,
        status: 'success'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Download recorded',
      downloadUrl: book.pdfFile
    });
  } catch (error) {
    next(error);
  }
};

export const getAnalytics = async (req, res, next) => {
  try {
    const totalBooks = await Book.countDocuments({ status: 'published' });
    const totalCategories = await Category.countDocuments();
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalAdmins = await User.countDocuments({ role: 'admin' });

    const totalViews = await Book.aggregate([
      { $group: { _id: null, totalViews: { $sum: '$views' } } }
    ]);

    const totalDownloads = await Book.aggregate([
      { $group: { _id: null, totalDownloads: { $sum: '$downloads' } } }
    ]);

    const topBooks = await Book.find({ status: 'published' })
      .sort({ views: -1 })
      .limit(5)
      .select('title views downloads');

    const topCategories = await Category.find()
      .sort({ bookCount: -1 })
      .limit(5)
      .select('name bookCount');

    res.status(200).json({
      success: true,
      analytics: {
        totalBooks,
        totalCategories,
        totalUsers,
        totalAdmins,
        totalViews: totalViews[0]?.totalViews || 0,
        totalDownloads: totalDownloads[0]?.totalDownloads || 0,
        topBooks,
        topCategories
      }
    });
  } catch (error) {
    next(error);
  }
};
