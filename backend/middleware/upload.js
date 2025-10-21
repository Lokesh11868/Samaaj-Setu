const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cloudinary = require('cloudinary').v2;
let CloudinaryStorage = null;
try {
  ({ CloudinaryStorage } = require('multer-storage-cloudinary'));
} catch (e) {
  console.warn('[upload] multer-storage-cloudinary not installed. Falling back to disk storage.');
}

// Ensure upload directories exist
const ensureDirectoryExists = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`[upload] Created directory: ${dirPath}`);
  }
};

// Create upload directories
const uploadDirs = ['uploads/images', 'uploads/videos', 'uploads/documents', 'uploads/community'];
uploadDirs.forEach(ensureDirectoryExists);

// Configure Cloudinary if creds present
const hasCloudinaryCreds =
  !!process.env.CLOUDINARY_CLOUD_NAME &&
  !!process.env.CLOUDINARY_API_KEY &&
  !!process.env.CLOUDINARY_API_SECRET &&
  !!CloudinaryStorage;

if (hasCloudinaryCreds) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
} else {
  console.warn('[upload] Cloudinary disabled (missing creds or package). Using disk storage.');
}

// Helpers for disk storage fallback
const diskStorage = (folder) => multer.diskStorage({
  destination: (req, file, cb) => cb(null, `uploads/${folder}`),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + '-' + file.originalname);
  }
});

// Configure storage for images
const imageStorage = hasCloudinaryCreds
  ? new CloudinaryStorage({
      cloudinary: cloudinary,
      params: {
        folder: 'sih2025-civic-platform/images',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        transformation: [
          { width: 1200, height: 800, crop: 'limit', quality: 'auto' }
        ]
      }
    })
  : diskStorage('images');

// Configure storage for videos
const videoStorage = hasCloudinaryCreds
  ? new CloudinaryStorage({
      cloudinary: cloudinary,
      params: {
        folder: 'sih2025-civic-platform/videos',
        allowed_formats: ['mp4', 'mov', 'avi'],
        resource_type: 'video',
        transformation: [
          { width: 1280, height: 720, crop: 'limit', quality: 'auto' }
        ]
      }
    })
  : diskStorage('videos');

// Configure storage for documents
const documentStorage = hasCloudinaryCreds
  ? new CloudinaryStorage({
      cloudinary: cloudinary,
      params: {
        folder: 'sih2025-civic-platform/documents',
        allowed_formats: ['pdf', 'doc', 'docx'],
        resource_type: 'raw'
      }
    })
  : diskStorage('documents');

// File filter for images
const imageFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

// File filter for videos
const videoFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('video/')) {
    cb(null, true);
  } else {
    cb(new Error('Only video files are allowed!'), false);
  }
};

// File filter for documents
const documentFilter = (req, file, cb) => {
  const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF and Word documents are allowed!'), false);
  }
};

// Multer configurations
const uploadImages = multer({
  storage: imageStorage,
  fileFilter: imageFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 5 // Maximum 5 files
  }
});

const uploadVideos = multer({
  storage: videoStorage,
  fileFilter: videoFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
    files: 2 // Maximum 2 files
  }
});

const uploadDocuments = multer({
  storage: documentStorage,
  fileFilter: documentFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 3 // Maximum 3 files
  }
});

// Error handling middleware
const handleUploadError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File size too large. Please upload smaller files.'
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files. Please upload fewer files.'
      });
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Unexpected file field. Please check your upload form.'
      });
    }
  }
  
  if (error.message.includes('Only')) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }

  next(error);
};

module.exports = {
  uploadImages,
  uploadVideos,
  uploadDocuments,
  handleUploadError
};
