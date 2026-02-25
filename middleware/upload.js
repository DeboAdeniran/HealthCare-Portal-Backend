const multer = require('multer');
const path = require('path');
const cloudinary = require('cloudinary').v2;

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Multer memory storage (files stored in memory before uploading to Cloudinary)
const storage = multer.memoryStorage();

// File filter function
const fileFilter = (req, file, cb) => {
  // Allowed file types
  const allowedTypes = (process.env.ALLOWED_FILE_TYPES || 'image/jpeg,image/jpg,image/png,application/pdf').split(',');
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} is not allowed. Allowed types: ${allowedTypes.join(', ')}`), false);
  }
};

// Multer upload configuration
const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 // 5MB default
  },
  fileFilter: fileFilter
});

// Upload single file to Cloudinary
exports.uploadToCloudinary = async (file, folder = 'healthcare-portal') => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: folder,
        resource_type: 'auto',
        transformation: file.mimetype.startsWith('image/') ? [
          { quality: 'auto' },
          { fetch_format: 'auto' }
        ] : undefined
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            fileName: file.originalname,
            fileType: file.mimetype,
            fileSize: file.size
          });
        }
      }
    );
    
    uploadStream.end(file.buffer);
  });
};

// Delete file from Cloudinary
exports.deleteFromCloudinary = async (publicId) => {
  try {
    await cloudinary.uploader.destroy(publicId);
    return true;
  } catch (error) {
    console.error('Cloudinary deletion error:', error);
    return false;
  }
};

// Middleware exports
exports.uploadSingle = upload.single('file');
exports.uploadMultiple = upload.array('files', 5); // Max 5 files
exports.uploadFields = upload.fields([
  { name: 'profileImage', maxCount: 1 },
  { name: 'documents', maxCount: 5 }
]);

// Image-specific upload
exports.uploadImage = upload.single('image');

// Profile image upload
exports.uploadProfileImage = upload.single('profileImage');

// Document upload
exports.uploadDocument = upload.single('document');

// Multiple documents upload
exports.uploadDocuments = upload.array('documents', 10);

module.exports.cloudinary = cloudinary;
